// Model-layer unit tests — run with `npm test` (node --test). No DOM, no hass.
import test from "node:test";
import assert from "node:assert/strict";

import {
  CARD_TYPE, DEFAULT_SCALE_M, RELATION_LABEL, getStubConfig,
  normalizeCardConfig, readNumber, readSwitch, resolveTankView,
  summarizeZone, fmtBadge, scaleText, switchLabel,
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
