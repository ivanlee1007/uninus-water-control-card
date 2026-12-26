// Model-layer unit tests — run with `npm test` (node --test). No DOM, no hass.
import test from "node:test";
import assert from "node:assert/strict";

import {
  CARD_TYPE, DEFAULT_SCALE_M, RELATION_LABEL, getStubConfig,
  normalizeCardConfig, readNumber, readSwitch, resolveTankView,
  summarizeZone, fmtBadge, scaleText, switchLabel,
  // Phase 2 — threshold gauge model layer
  GAUGE_STEP_M, gaugeMaxFor, gaugeOnGrid, gaugeQuantize, gaugePct,
  gaugeChipValue, thresholdService, thresholdView, draftValueFor,
  gaugeDisplayValue, thresholdChanges, thresholdSavePlan, readbackTolerance,
  // Phase 3 — mode + manual commands
  MODE, MODE_LABEL, resolveMode, canOperate, tankCommands, commandServiceCall,
  modeToggleCall,
} from "../src/model.js";

const states = {
  "input_number.low": { state: "0.8" },
  "input_number.high": { state: "2.2" },
  "input_number.alarm_low": { state: "0.4" },
  "sensor.t1": { state: "1.5" },
  "sensor.t2": { state: "0.5" },
  "sensor.t3": { state: "2.5" },
  "sensor.t4": { state: "unavailable" },
  "sensor.t5": { state: "unknown" },
  "sensor.t6": { state: "0.005" },
  "switch.r1": { state: "on" },
  "switch.r2": { state: "off" },
  "switch.a1": { state: "on" },
  "switch.x": { state: "unavailable" },
};

function baseConfig(overrides = {}) {
  return {
    zone_name: "東區",
    thresholds: { refill_low: "input_number.low", refill_high: "input_number.high" },
    tanks: [{ name: "桶一", level: "sensor.t1" }],
    ...overrides,
  };
}

function view(tankOverrides = {}, configOverrides = {}, st = states) {
  const { config } = normalizeCardConfig(baseConfig({
    tanks: [{ name: "桶一", level: "sensor.t1", ...tankOverrides }],
    ...configOverrides,
  }));
  return resolveTankView(config, config.tanks[0], st);
}

test("CARD_TYPE matches the element tag", () => {
  assert.equal(CARD_TYPE, "uninus-water-control-card");
});

test("stub config carries no type key (picker write-side twin, v0.3.2 lesson)", () => {
  const stub = getStubConfig();
  assert.equal("type" in stub, false);
});

test("config: valid minimal normalizes with defaults", () => {
  const { config, errors } = normalizeCardConfig({ tanks: [{ level: "sensor.t1" }] });
  assert.deepEqual(errors, []);
  assert.equal(config.zone_name, "補水控制");
  assert.equal(config.tanks[0].name, "水桶 1");
  assert.equal(config.tanks[0].scale_max, DEFAULT_SCALE_M);
  assert.equal(config.tanks[0].id, "tank-0");
  assert.equal(config.shared_alarm_switch, null);
});

test("config: junk top-level keys are dropped", () => {
  const { config } = normalizeCardConfig({ ...baseConfig(), junk: 1, extra: { a: 1 } });
  assert.equal("junk" in config, false);
  assert.equal("extra" in config, false);
});

test("config: refill thresholds must be a pair", () => {
  const { errors } = normalizeCardConfig({
    thresholds: { refill_low: "input_number.low" }, tanks: [],
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /成對/);
});

test("config: threshold entity domain is validated", () => {
  const { errors } = normalizeCardConfig({
    thresholds: { refill_low: "sensor.t1", refill_high: "input_number.high" }, tanks: [],
  });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /input_number／number/);
});

test("config: shared alarm switch domain validated", () => {
  const { config, errors } = normalizeCardConfig({ shared_alarm_switch: "sensor.t1", tanks: [] });
  assert.equal(errors.length, 1);
  assert.equal(config.shared_alarm_switch, null);
});

test("config: tank without level and invalid switch domain are errors; rows kept", () => {
  const { config, errors } = normalizeCardConfig({
    tanks: [
      { name: "無液位", level: "" },
      { name: "壞開關", level: "sensor.t1", refill_switch: "light.x" },
    ],
  });
  assert.equal(errors.length, 2);
  assert.equal(config.tanks.length, 2); // kept: level null renders 無法取得
  assert.equal(config.tanks[0].level, null);
  assert.equal(config.tanks[1].refill_switch, null);
});

test("config: scale_max must be a positive number", () => {
  const { errors, config } = normalizeCardConfig({
    tanks: [{ level: "sensor.t1", scale_max: -2 }],
  });
  assert.equal(errors.length, 1);
  assert.equal(config.tanks[0].scale_max, DEFAULT_SCALE_M);
});

test("config: missing tanks array is tolerated", () => {
  const { config, errors } = normalizeCardConfig({ zone_name: "東區" });
  assert.deepEqual(errors, []);
  assert.deepEqual(config.tanks, []);
});

test("readNumber: numeric, no-reading and malformed states", () => {
  assert.equal(readNumber(states, "sensor.t1"), 1.5);
  assert.equal(readNumber(states, "sensor.t4"), null);
  assert.equal(readNumber(states, "sensor.t5"), null);
  assert.equal(readNumber(states, "switch.r1"), null); // "on" is not numeric
  assert.equal(readNumber(states, "sensor.missing"), null);
  assert.equal(readNumber(states, null), null);
});

test("readSwitch: on/off/unknown/unbound/missing", () => {
  assert.equal(readSwitch(states, "switch.r1"), "on");
  assert.equal(readSwitch(states, "switch.r2"), "off");
  assert.equal(readSwitch(states, "switch.x"), "unknown");
  assert.equal(readSwitch(states, "switch.missing"), "unknown");
  assert.equal(readSwitch(states, null), null);
});

test("switchLabel + scaleText", () => {
  assert.equal(switchLabel(null), "未綁定");
  assert.equal(switchLabel("on"), "開");
  assert.equal(switchLabel("off"), "關");
  assert.equal(switchLabel("unknown"), "無法取得");
  assert.equal(scaleText(2.5), "水位量程：0–2.5 m");
});

test("fmtBadge: two decimals, exponential fallback for long values", () => {
  assert.equal(fmtBadge(1.5), "1.50");
  assert.equal(fmtBadge(0.8), "0.80");
  assert.equal(fmtBadge(null), "--");
  assert.equal(fmtBadge(123456.789), "1.2e5");
});

test("tank view: in-band level is normal, no animation", () => {
  const v = view({});
  assert.equal(v.measurable, true);
  assert.equal(v.full, false);
  assert.equal(v.alert, false);
  assert.equal(v.refillOn, false);
  assert.equal(v.relation.text, RELATION_LABEL.inside);
  assert.equal(v.percent, 50); // 1.5 / 3
});

test("tank view: below refill low → alert; above refill high → full", () => {
  const low = view({ level: "sensor.t2" });
  assert.equal(low.alert, true);
  assert.equal(low.relation.text, RELATION_LABEL.below);
  const high = view({ level: "sensor.t3" });
  assert.equal(high.full, true);
  assert.equal(high.relation.text, RELATION_LABEL.above);
});

test("tank view: refill switch on → refillOn; alert suppresses water flow", () => {
  const on = view({ level: "sensor.t1", refill_switch: "switch.r1" });
  assert.equal(on.refillOn, true);
  assert.equal(on.waterRunning, true);
  const alertRunning = view({ level: "sensor.t2", refill_switch: "switch.r1" });
  assert.equal(alertRunning.alert, true);
  assert.equal(alertRunning.waterRunning, false); // alert wins over flow animation
});

test("tank view: alarm switch on → alarmOn + 告警中 relation (priority)", () => {
  const v = view({ level: "sensor.t1", alarm_switch: "switch.a1" });
  assert.equal(v.alarmOn, true);
  assert.equal(v.relation.text, RELATION_LABEL.alarm);
  assert.equal(v.relation.tone, "alarm");
});

test("tank view: unavailable level → 無法取得, no dry class", () => {
  const v = view({ level: "sensor.t4" });
  assert.equal(v.measurable, false);
  assert.equal(v.relation.text, RELATION_LABEL.unavailable);
  assert.equal(v.relation.tone, "unknown");
  assert.equal(v.dry, false);
});

test("tank view: dry at near-zero level", () => {
  const v = view({ level: "sensor.t6" });
  assert.equal(v.dry, true);
});

test("tank view: markers only within scale; scale_max shrinks the window", () => {
  const v = view({ level: "sensor.t3", scale_max: 2 });
  assert.deepEqual(v.markers.map((m) => (m ? m.kind : null)), ["low", null]); // high 2.2 > 2 hidden
  assert.equal(v.scaleMax, 2);
});

// ---- Phase 2 fixtures ------------------------------------------------------
const thrStates = {
  ...states,
  "input_number.low": { state: "0.8", attributes: { step: 0.1 } },
  "input_number.high": { state: "2.2", attributes: { step: 0.1 } },
  "input_number.alarm_low": { state: "0.4", attributes: { step: 0.05 } },
  "input_number.alarm_high": { state: "2.8", attributes: {} },
  "number.demo_valve": { state: "1.0", attributes: { step: 0.05 } },
  "sensor.not_numeric": { state: "on", attributes: {} },
  "input_number.gone": { state: "unavailable", attributes: {} },
};

function thrConfig(overrides = {}) {
  return {
    zone_name: "東區",
    thresholds: {
      refill_low: "input_number.low",
      refill_high: "input_number.high",
      alarm_low: "input_number.alarm_low",
      alarm_high: "input_number.alarm_high",
    },
    tanks: [{ name: "桶一", level: "sensor.t1", scale_max: 3 }],
    ...overrides,
  };
}

test("gaugeMaxFor: strictest tank scale, capped at 3 m", () => {
  const { config } = normalizeCardConfig(thrConfig());
  assert.equal(gaugeMaxFor(config), 3);
  const { config: narrow } = normalizeCardConfig(thrConfig({
    tanks: [{ name: "甲", level: "sensor.t1", scale_max: 2.5 },
            { name: "乙", level: "sensor.t2", scale_max: 1.8 }],
  }));
  assert.equal(gaugeMaxFor(narrow), 1.8);
  const { config: wide } = normalizeCardConfig(thrConfig({
    tanks: [{ name: "甲", level: "sensor.t1", scale_max: 5 }],
  }));
  assert.equal(gaugeMaxFor(wide), 3); // card-side cap wins over tank scale
});

test("gaugeOnGrid / gaugeQuantize: 0.05 m step on on-grid endpoints", () => {
  assert.equal(gaugeOnGrid(3), true);
  assert.equal(gaugeOnGrid(2.5), true);
  assert.equal(gaugeOnGrid(2.55), true);  // 2.55 = 51 × 0.05 → on-grid
  assert.equal(gaugeOnGrid(2.53), false); // off-grid endpoint stays continuous
  assert.equal(GAUGE_STEP_M, 0.05);
  assert.equal(gaugeQuantize(1.234), 1.25);
  assert.equal(gaugeQuantize(1.236), 1.25);
  assert.equal(gaugeQuantize(0.03), 0.05);
  assert.equal(gaugeQuantize(0.02), 0);
});

test("gaugePct / gaugeChipValue: display math", () => {
  assert.equal(gaugePct(1.5, 3), 50);
  assert.equal(gaugePct(null, 3), 0);
  assert.equal(gaugePct(9, 3), 100);
  assert.equal(gaugeChipValue(1.5), "1.50");
  assert.equal(gaugeChipValue(0.8), "0.80");
  assert.equal(gaugeChipValue(1.234), "1.234"); // off-grid stays faithful
});

test("thresholdService: numeric domains only", () => {
  assert.deepEqual(thresholdService("input_number.low"), { domain: "input_number", service: "set_value" });
  assert.deepEqual(thresholdService("number.demo_valve"), { domain: "number", service: "set_value" });
  assert.equal(thresholdService("sensor.t1"), null);
  assert.equal(thresholdService("switch.r1"), null);
  assert.equal(thresholdService(null), null);
});

test("thresholdView: bound/readable per side; unavailable is null, never 0", () => {
  const { config } = normalizeCardConfig(thrConfig());
  const view = thresholdView(config, thrStates);
  assert.equal(view.refillLo, 0.8);
  assert.equal(view.alarmHi, 2.8);
  assert.deepEqual(view.bound, { refillLo: true, refillHi: true, alarmLo: true, alarmHi: true });
  assert.deepEqual(view.readable, { refillLo: true, refillHi: true, alarmLo: true, alarmHi: true });
  // unavailable entity: bound but not readable, value null (honest unknown)
  const { config: gone } = normalizeCardConfig(thrConfig({
    thresholds: {
      refill_low: "input_number.gone",
      refill_high: "input_number.high",
      alarm_low: "input_number.alarm_low",
      alarm_high: "input_number.alarm_high",
    },
  }));
  const goneView = thresholdView(gone, thrStates);
  assert.equal(goneView.refillLo, null);
  assert.equal(goneView.bound.refillLo, true);
  assert.equal(goneView.readable.refillLo, false);
  // unbound side: null + not bound
  const { config: partial } = normalizeCardConfig(thrConfig({
    thresholds: { refill_low: "input_number.low", refill_high: "input_number.high" },
  }));
  const pView = thresholdView(partial, thrStates);
  assert.equal(pView.alarmLo, null);
  assert.equal(pView.bound.alarmLo, false);
});

test("draftValueFor: quantize, range clamp, structural lo<=hi clamp", () => {
  // on-grid endpoint quantizes the raw drag value
  assert.equal(draftValueFor("lo", 1.234, 3, null, true), 1.25);
  // off-grid cap stays continuous
  assert.equal(draftValueFor("lo", 1.234, 2.55, null, false), 1.234);
  // range clamps
  assert.equal(draftValueFor("lo", -1, 3, null, true), 0);
  assert.equal(draftValueFor("hi", 9, 3, null, true), 3);
  // structural clamp: lo cannot cross above the other side
  assert.equal(draftValueFor("lo", 2.5, 3, 1.0, true), 1.0);
  assert.equal(draftValueFor("hi", 0.5, 3, 1.0, true), 1.0);
  // NaN falls back to 0 rather than poisoning the draft
  assert.equal(draftValueFor("lo", NaN, 3, null, true), 0);
});

test("gaugeDisplayValue: draft wins over live; null when neither", () => {
  const view = { refillLo: 0.8 };
  assert.equal(gaugeDisplayValue(view, null, "refillLo"), 0.8);
  assert.equal(gaugeDisplayValue(view, { refillLo: 1.2 }, "refillLo"), 1.2);
  assert.equal(gaugeDisplayValue(view, {}, "refillHi"), null);
});

test("thresholdChanges: only drafted, differing, bound sides appear", () => {
  const { config } = normalizeCardConfig(thrConfig());
  const view = thresholdView(config, thrStates);
  // no draft → no changes
  assert.deepEqual(thresholdChanges(config, view, null), []);
  // draft equal to live → no-op
  assert.deepEqual(thresholdChanges(config, view, { refillLo: 0.8 }), []);
  // drafted + different → change with rounded value
  const changes = thresholdChanges(config, view, { refillLo: 1.0, alarmHi: 2.75 });
  assert.equal(changes.length, 2);
  assert.deepEqual(changes[0], { side: "refillLo", entityId: "input_number.low", value: 1 });
  assert.deepEqual(changes[1], { side: "alarmHi", entityId: "input_number.alarm_high", value: 2.75 });
  // unbound side never appears even when drafted
  const { config: partial } = normalizeCardConfig(thrConfig({
    thresholds: { refill_low: "input_number.low", refill_high: "input_number.high" },
  }));
  const pView = thresholdView(partial, thrStates);
  assert.deepEqual(thresholdChanges(partial, pView, { alarmLo: 0.5 }), []);
});

test("thresholdSavePlan: changes + write targets; bad domain dropped", () => {
  const { config } = normalizeCardConfig(thrConfig());
  const view = thresholdView(config, thrStates);
  const plan = thresholdSavePlan(config, view, { refillLo: 1.0 });
  assert.equal(plan.length, 1);
  assert.deepEqual(plan[0], {
    side: "refillLo", entityId: "input_number.low", value: 1,
    domain: "input_number", service: "set_value",
  });
  // a non-numeric entity (would have failed config validation) is dropped
  const { config: bad } = normalizeCardConfig(thrConfig({
    thresholds: {
      refill_low: "number.demo_valve",
      refill_high: "input_number.high",
      alarm_low: "sensor.not_numeric",
      alarm_high: "input_number.alarm_high",
    },
  }));
  const badView = thresholdView(bad, { ...thrStates, "sensor.not_numeric": { state: "1.5", attributes: {} } });
  const badPlan = thresholdSavePlan(bad, badView, { refillLo: 1.2, alarmLo: 0.5 });
  assert.deepEqual(badPlan.map((c) => c.side), ["refillLo"]);
});

test("readbackTolerance: half the entity step, else 0.005", () => {
  assert.ok(Math.abs(readbackTolerance(thrStates, "input_number.low") - 0.05) < 1e-8); // step 0.1
  assert.ok(Math.abs(readbackTolerance(thrStates, "input_number.alarm_low") - 0.025) < 1e-8); // step 0.05
  assert.equal(readbackTolerance(thrStates, "input_number.alarm_high"), 0.005); // no step attr
  assert.equal(readbackTolerance(thrStates, "input_number.gone"), 0.005); // missing entity
});

test("zone summary: counts + shared alarm + threshold echoes", () => {
  const { config } = normalizeCardConfig(baseConfig({
    thresholds: {
      refill_low: "input_number.low",
      refill_high: "input_number.high",
      alarm_low: "input_number.alarm_low",
    },
    shared_alarm_switch: "switch.r1",
    tanks: [
      { name: "A", level: "sensor.t1", refill_switch: "switch.r1" },
      { name: "B", level: "sensor.t2" },
      { name: "C", level: "sensor.t4" },
    ],
  }));
  const views = config.tanks.map((t) => resolveTankView(config, t, states));
  const summary = summarizeZone(config, views, states);
  assert.equal(summary.tankCount, 3);
  assert.equal(summary.refilling, 1);
  assert.equal(summary.alarming, 0);
  assert.equal(summary.sharedAlarmOn, true);
  assert.equal(summary.refillLow, 0.8);
  assert.equal(summary.alarmLow, 0.4);
  assert.equal(summary.alarmHigh, null);
});

// ---- Phase 3: mode resolution + manual commands ----------------------------
const modeStates = {
  ...thrStates,
  "switch.demo_auto_master": { state: "off", attributes: {} },
};

test("resolveMode: unbound = manual-only; observed on/off decide; unreadable = unknown", () => {
  const { config: unbound } = normalizeCardConfig(thrConfig({ tanks: [{ name: "甲", level: "sensor.t1" }] }));
  assert.equal(resolveMode(unbound, modeStates), MODE.MANUAL); // no binding → manual-only card
  const { config: bound } = normalizeCardConfig(thrConfig({
    tanks: [{ name: "甲", level: "sensor.t1" }],
    auto_master_switch: "switch.demo_auto_master",
  }));
  assert.equal(resolveMode(bound, { ...modeStates, "switch.demo_auto_master": { state: "off" } }), MODE.MANUAL);
  assert.equal(resolveMode(bound, { ...modeStates, "switch.demo_auto_master": { state: "on" } }), MODE.AUTO);
  assert.equal(resolveMode(bound, { ...modeStates, "switch.demo_auto_master": { state: "unavailable" } }), MODE.UNKNOWN);
  assert.equal(resolveMode(bound, thrStates), MODE.UNKNOWN); // entity missing
  assert.equal(resolveMode(bound, {}), MODE.UNKNOWN);
});

test("canOperate: only a PROVEN manual mode allows card operation", () => {
  assert.equal(canOperate(MODE.MANUAL), true);
  assert.equal(canOperate(MODE.AUTO), false);   // never fight the engine
  assert.equal(canOperate(MODE.UNKNOWN), false); // undecidable → conservative
});

test("config: auto_master_switch validated like other switch bindings", () => {
  const { config, errors } = normalizeCardConfig(thrConfig({
    tanks: [{ name: "甲", level: "sensor.t1" }],
    auto_master_switch: "sensor.not_numeric",
  }));
  assert.equal(config.auto_master_switch, null);
  assert.ok(errors.some((e) => e.includes("自動模式開關")));
  const ok = normalizeCardConfig(thrConfig({
    tanks: [{ name: "甲", level: "sensor.t1" }],
    auto_master_switch: "input_boolean.demo_master",
  }));
  assert.equal(ok.config.auto_master_switch, "input_boolean.demo_master");
  assert.deepEqual(ok.errors, []);
});

test("tankCommands: buttons per bound switch; gating = manual + readable", () => {
  const { config: bound } = normalizeCardConfig(thrConfig({
    tanks: [{ name: "甲", level: "sensor.t1", refill_switch: "switch.r1", alarm_switch: "switch.a1" }],
    auto_master_switch: "switch.demo_auto_master",
  }));
  const manualStates = { ...modeStates, "switch.demo_auto_master": { state: "off" } };
  const cmds = tankCommands(bound, bound.tanks[0], MODE.MANUAL, manualStates);
  assert.equal(cmds.refillOn.label, "啟動");   // v1.5.2: design 006 short labels
  assert.equal(cmds.refillOff.label, "停止");
  assert.equal(cmds.refillOn.confirm, true);   // two-step (no engine cap for card-started runs)
  assert.equal(cmds.refillOff.confirm, false); // safety actions immediate
  assert.equal(cmds.alarmOff.confirm, false);
  assert.ok(cmds.refillOn.enabled && cmds.refillOff.enabled && cmds.alarmOff.enabled);
  // AUTO mode → model-level permission off (card also ANDs its own readiness)
  const autoCmds = tankCommands(bound, bound.tanks[0], MODE.AUTO, manualStates);
  assert.ok(!autoCmds.refillOn.enabled && !autoCmds.refillOff.enabled && !autoCmds.alarmOff.enabled);
  // unknown mode → conservative disable
  const unkCmds = tankCommands(bound, bound.tanks[0], MODE.UNKNOWN, manualStates);
  assert.ok(!unkCmds.refillOn.enabled);
  // bound-but-unreadable switch → disabled (honest unknown)
  const unread = tankCommands(bound, bound.tanks[0], MODE.MANUAL,
    { ...manualStates, "switch.r1": { state: "unavailable" } });
  assert.equal(unread.refillOn.enabled, false);
  assert.equal(unread.refillOff.enabled, false);
  // unbound switch → no button at all
  const { config: noSwitch } = normalizeCardConfig(thrConfig({
    tanks: [{ name: "甲", level: "sensor.t1" }],
  }));
  const bare = tankCommands(noSwitch, noSwitch.tanks[0], MODE.MANUAL, manualStates);
  assert.equal(bare.refillOn, null);
  assert.equal(bare.refillOff, null);
  assert.equal(bare.alarmOff, null);
});

test("commandServiceCall: action → switch service mapping", () => {
  const call = commandServiceCall({ action: "refill-on", domain: "switch", entityId: "switch.r1" });
  assert.deepEqual(call, { domain: "switch", service: "turn_on", data: { entity_id: "switch.r1" } });
  assert.equal(commandServiceCall({ action: "refill-off", domain: "switch", entityId: "switch.r1" }).service, "turn_off");
  assert.equal(commandServiceCall({ action: "alarm-off", domain: "switch", entityId: "switch.a1" }).service, "turn_off");
  assert.equal(commandServiceCall(null), null);
  assert.equal(commandServiceCall({ action: "bogus", domain: "switch", entityId: "switch.r1" }), null);
});

test("modeToggleCall: writes auto_master toward the target mode; null when unbound", () => {
  const { config: bound } = normalizeCardConfig(thrConfig({
    tanks: [{ name: "甲", level: "sensor.t1" }],
    auto_master_switch: "switch.demo_auto_master",
  }));
  assert.deepEqual(modeToggleCall(bound, MODE.AUTO),
    { domain: "switch", service: "turn_on", data: { entity_id: "switch.demo_auto_master" } });
  assert.deepEqual(modeToggleCall(bound, MODE.MANUAL),
    { domain: "switch", service: "turn_off", data: { entity_id: "switch.demo_auto_master" } });
  const { config: unbound } = normalizeCardConfig(thrConfig({ tanks: [{ name: "甲", level: "sensor.t1" }] }));
  assert.equal(modeToggleCall(unbound, MODE.AUTO), null);
});

test("MODE_LABEL: zh-Hant labels for all three modes", () => {
  assert.equal(MODE_LABEL[MODE.AUTO], "自動模式");
  assert.equal(MODE_LABEL[MODE.MANUAL], "手動模式");
  assert.equal(MODE_LABEL[MODE.UNKNOWN], "模式未知");
});


test("subtitle normalizes to trimmed string or null (v1.4.0)", () => {
  const { config } = normalizeCardConfig({ subtitle: "  南區二號機  " });
  assert.equal(config.subtitle, "南區二號機");
  assert.equal(normalizeCardConfig({}).config.subtitle, null);
  assert.equal(normalizeCardConfig({ subtitle: "   " }).config.subtitle, null);
});
