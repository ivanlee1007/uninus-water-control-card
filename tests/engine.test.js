// Phase 4 — engine fingerprint layer + rule-template generator tests.
// Fixtures mirror the engine v0.8.1 sensor attribute shapes verified
// against custom_components/uninus_greenhouse_rule_engine/sensor.py.
import test from "node:test";
import assert from "node:assert/strict";
import {
  ENGINE_FORMAT, ENGINE_VERSION, REFILL_MAX_RUNTIME_SECONDS,
  SWITCH_ACTION_KINDS, detectEngine, fmtEpochTime, cardTargets,
  matchEngine, templateGroupId, buildRuleTemplate,
} from "../src/engine.js";
import { normalizeCardConfig } from "../src/model.js";

const states = {
  "sensor.demo_tank1_level": { state: "1.5", attributes: { unit_of_measurement: "m" } },
  "sensor.demo_tank2_level": { state: "0.5", attributes: { unit_of_measurement: "m" } },
  "switch.demo_tank1_refill": { state: "on", attributes: {} },
  "switch.demo_tank1_alarm": { state: "off", attributes: {} },
  "switch.demo_tank2_refill": { state: "off", attributes: {} },
  "switch.demo_shared_alarm": { state: "off", attributes: {} },
  "input_number.demo_refill_low": { state: "0.8", attributes: { step: 0.1 } },
  "input_number.demo_refill_high": { state: "2.2", attributes: { step: 0.1 } },
  "input_number.demo_alarm_low": { state: "0.4", attributes: { step: 0.05 } },
  "input_number.demo_alarm_high": { state: "2.8", attributes: {} },
};

function cfg(overrides = {}) {
  return normalizeCardConfig({
    zone_name: "示範區",
    auto_master_switch: "switch.demo_auto_master",
    shared_alarm_switch: "switch.demo_shared_alarm",
    thresholds: {
      refill_low: "input_number.demo_refill_low",
      refill_high: "input_number.demo_refill_high",
      alarm_low: "input_number.demo_alarm_low",
      alarm_high: "input_number.demo_alarm_high",
    },
    tanks: [
      { name: "示範桶一", level: "sensor.demo_tank1_level", refill_switch: "switch.demo_tank1_refill", alarm_switch: "switch.demo_tank1_alarm" },
      { name: "示範桶二", level: "sensor.demo_tank2_level", refill_switch: "switch.demo_tank2_refill" },
    ],
    ...overrides,
  }).config;
}

// A rule-result sensor shaped like the engine's RuleResultSensor.
const resultSensor = (over = {}) => ({
  attributes: {
    rule_id: "r1", group_id: "g1", group: "群組", lane: "control", trigger: "level",
    cooldown: 180, matched: true, conditions: [], actions: [],
    last_fired: 1798000000.5, fired_count: 3, actuation_enabled: true,
    ...over,
  },
  state: "match",
});

test("detectEngine: fingerprint buckets match engine sensor shapes", () => {
  const engine = detectEngine({
    "sensor.demo_rule": resultSensor(),
    "sensor.demo_group": {
      state: "1/2",
      attributes: { group_id: "g1", rules: [], matched: 1, enabled_count: 2, faults: [], actuation_enabled: true },
    },
    "sensor.demo_feed": {
      state: "群組·規則",
      attributes: { recent: [], record_count: 0, actuation_enabled: true, semantics: {} },
    },
    "binary_sensor.demo_fault": { state: "on", attributes: { group_id: "g1", faults: [{ code: "x" }] } },
    "sensor.demo_demand": {
      state: "on",
      attributes: { target: "switch.demo_shared_alarm", demand_on: true, armed: true, gated: false, members: [] },
    },
    "switch.demo_unrelated": { state: "off", attributes: {} },
  });
  assert.equal(engine.results.length, 1);
  assert.equal(engine.summaries.length, 1);
  assert.equal(engine.feeds.length, 1);
  assert.equal(engine.faults.length, 1);
  assert.equal(engine.demands.length, 1);
});

test("detectEngine: empty/missing states degrade to empty buckets", () => {
  for (const input of [null, undefined, {}]) {
    const engine = detectEngine(input);
    assert.equal(engine.results.length + engine.summaries.length
      + engine.feeds.length + engine.faults.length + engine.demands.length, 0);
  }
});

test("fmtEpochTime: epoch floats only (engine contract); junk → empty", () => {
  const t = fmtEpochTime(0);
  assert.match(t, /^\d{2}:\d{2}$/);
  assert.equal(fmtEpochTime(null), "");
  assert.equal(fmtEpochTime("abc"), "");
  assert.equal(fmtEpochTime(""), "");
  // epoch ms would land in 1970 — the formatter must not silently bless it
  assert.notEqual(fmtEpochTime(1798000000500), fmtEpochTime(1798000000.5));
});

test("cardTargets: bound switches map to tank roles + shared", () => {
  const targets = cardTargets(cfg());
  assert.deepEqual(targets.get("switch.demo_tank1_refill"), { tankId: "tank-0", role: "refill" });
  assert.deepEqual(targets.get("switch.demo_tank1_alarm"), { tankId: "tank-0", role: "alarm" });
  assert.deepEqual(targets.get("switch.demo_shared_alarm"), { tankId: null, role: "shared" });
  assert.equal(targets.has("sensor.demo_tank1_level"), false); // levels are not targets
});

test("matchEngine: no engine sensors → present=false (silent degradation)", () => {
  const view = matchEngine(cfg(), detectEngine(states));
  assert.equal(view.present, false);
  assert.equal(view.d5, null);
  assert.equal(view.shared, null);
  assert.deepEqual(view.tanks, {});
});

test("matchEngine: rule results attach to tanks by action target; unrelated ignored", () => {
  const engine = detectEngine({
    "sensor.demo_rule": resultSensor({
      actions: [{ kind: "device_turn_on", target: "switch.demo_tank1_refill" }],
    }),
    "sensor.demo_other": resultSensor({
      rule_id: "r9",
      actions: [{ kind: "device_turn_on", target: "switch.somewhere_else" }],
    }),
  });
  const view = matchEngine(cfg(), engine);
  assert.equal(view.present, true);
  assert.equal(view.d5, true);
  assert.equal(view.tanks["tank-0"].ruleCount, 1);
  assert.equal(view.tanks["tank-0"].matchedCount, 1);
  assert.equal(view.tanks["tank-0"].lastFired, 1798000000.5);
  assert.equal(view.tanks["tank-0"].firedCount, 3);
  assert.equal(view.tanks["tank-1"], undefined); // no rules target tank-1 switches
});

test("matchEngine: shared demand sensor binds to the shared alarm switch", () => {
  const engine = detectEngine({
    "sensor.demo_demand": {
      state: "on",
      attributes: {
        target: "switch.demo_shared_alarm", demand_on: true, armed: false, gated: true,
        members: [{ rule_id: "r1", rule: "規則", matched: true }],
      },
    },
  });
  const view = matchEngine(cfg(), engine);
  assert.equal(view.shared.on, true);
  assert.equal(view.shared.armed, false);
  assert.equal(view.shared.gated, true);
  assert.equal(view.shared.members.length, 1);
  // A demand sensor for another target must not bind.
  const other = matchEngine(cfg(), detectEngine({
    "sensor.demo_demand": {
      state: "off",
      attributes: { target: "switch.other", demand_on: false, armed: true, gated: false, members: [] },
    },
  }));
  assert.equal(other.shared, null);
});

test("matchEngine: null last_fired stays null (Number(null)===0 trap)", () => {
  const engine = detectEngine({
    "sensor.demo_rule": resultSensor({
      last_fired: null,
      actions: [{ kind: "device_turn_on", target: "switch.demo_tank1_refill" }],
    }),
  });
  const view = matchEngine(cfg(), engine);
  assert.equal(view.tanks["tank-0"].lastFired, null);
  // A real epoch still parses.
  const engine2 = detectEngine({
    "sensor.demo_rule": resultSensor({
      last_fired: 1798000000,
      actions: [{ kind: "device_turn_on", target: "switch.demo_tank1_refill" }],
    }),
  });
  assert.equal(matchEngine(cfg(), engine2).tanks["tank-0"].lastFired, 1798000000);
});

test("matchEngine: multi-entry scoping — another entry's groups/faults/D5 never leak in", () => {
  // .223 runs four engine entries; a card must report ONLY the group whose
  // rules drive its bound entities.
  const engine = detectEngine({
    // OUR group: drives tank-1's refill switch, D5 on, no faults.
    "sensor.demo_rule": resultSensor({
      group_id: "ours",
      actions: [{ kind: "device_turn_on", target: "switch.demo_tank1_refill" }],
    }),
    "sensor.demo_summary_ours": {
      state: "1/1",
      attributes: { group_id: "ours", rules: [], matched: 1, enabled_count: 1, faults: [], actuation_enabled: true },
    },
    // ANOTHER entry: same shapes, different group, faults on, D5 off.
    "sensor.other_rule": resultSensor({
      rule_id: "r9", group_id: "theirs",
      actions: [{ kind: "device_turn_on", target: "switch.not_mine" }],
    }),
    "sensor.other_summary": {
      state: "0/2",
      attributes: { group_id: "theirs", rules: [], matched: 0, enabled_count: 2, faults: [{ code: "x" }, { code: "y" }], actuation_enabled: false },
    },
    "binary_sensor.other_fault": { state: "on", attributes: { group_id: "theirs", faults: [{ code: "z" }] } },
  });
  const view = matchEngine(cfg(), engine);
  assert.equal(view.present, true);
  assert.equal(view.groups, 1);            // only our group
  assert.equal(view.d5, true);             // our group's D5, not theirs
  assert.equal(view.faultCount, 0);        // their faults stay out
  assert.equal(view.tanks["tank-0"].faults.length, 0);
});

test("matchEngine: engine present but nothing touches this card → degrades to empty", () => {
  const engine = detectEngine({
    "sensor.other_rule": resultSensor({
      rule_id: "r9", group_id: "theirs",
      actions: [{ kind: "device_turn_on", target: "switch.not_mine" }],
    }),
  });
  const view = matchEngine(cfg(), engine);
  assert.equal(view.present, false);
  assert.deepEqual(view.tanks, {});
});

test("matchEngine: bound shared-demand sensor keeps the row alive without rule hits", () => {
  const engine = detectEngine({
    "sensor.demo_demand": {
      state: "off",
      attributes: { target: "switch.demo_shared_alarm", demand_on: false, armed: true, gated: false, members: [] },
    },
  });
  const view = matchEngine(cfg(), engine);
  assert.equal(view.present, true);
  assert.equal(view.groups, 0);
  assert.equal(view.shared.on, false);
});

test("matchEngine: group-summary faults roll into the zone count", () => {
  const engine = detectEngine({
    "sensor.demo_group": {
      state: "0/2",
      attributes: {
        group_id: "g1", rules: [], matched: 0, enabled_count: 2,
        faults: [{ code: "missing_target" }, { code: "cycle" }],
        actuation_enabled: true,
      },
    },
    "sensor.demo_rule": resultSensor({
      actions: [{ kind: "device_turn_on", target: "switch.demo_tank1_refill" }],
    }),
  });
  const view = matchEngine(cfg(), engine);
  assert.equal(view.faultCount, 2);
  assert.equal(view.tanks["tank-0"].faults.length, 2);
});

test("templateGroupId: explicit template_id wins; else derived from first bound switch; else null", () => {
  assert.equal(templateGroupId(cfg({ template_id: "east_zone" })), "east_zone");
  assert.equal(templateGroupId(cfg()), "wc_demo_shared_alarm"); // shared switch is first candidate
  assert.equal(templateGroupId(normalizeCardConfig({
    tanks: [{ name: "甲", level: "sensor.t1", refill_switch: "switch.valve_a" }],
  }).config), "wc_valve_a");
  assert.equal(templateGroupId(normalizeCardConfig({
    shared_alarm_switch: "switch.shared_buzzer",
    tanks: [{ name: "甲", level: "sensor.t1", refill_switch: "switch.valve_a" }],
  }).config), "wc_shared_buzzer"); // shared beats tank refill
  assert.equal(templateGroupId(normalizeCardConfig({ tanks: [] }).config), null);
  assert.equal(templateGroupId(cfg({ template_id: "BAD ID!" })), "wc_demo_shared_alarm"); // invalid → derived
});

test("buildRuleTemplate: every rule carries a condition GROUP (engine validate_rule contract)", () => {
  const tpl = buildRuleTemplate(cfg());
  for (const r of tpl.groups[0].rules) {
    assert.ok(r.conditions && typeof r.conditions === "object", r.id);
    assert.ok(Array.isArray(r.conditions.children) && r.conditions.children.length >= 1,
      `${r.id}: conditions must be a group with children`);
    assert.ok(["all", "any"].includes(r.conditions.logic), r.id);
    assert.equal(r.trigger, "level");
    assert.equal(r.enabled, true);
  }
});

test("buildRuleTemplate: envelope shape is paste-ready for the rule-engine card import", () => {
  const tpl = buildRuleTemplate(cfg());
  assert.equal(tpl.format, ENGINE_FORMAT);
  assert.equal(tpl.version, ENGINE_VERSION);
  assert.ok(Array.isArray(tpl.groups));
  assert.ok(Array.isArray(tpl.thresholds));
  assert.equal(tpl.thresholds.length, 0); // entity targets only — one source of truth
  const group = tpl.groups[0];
  assert.match(group.id, /^[a-z0-9_]{1,64}$/);
  assert.equal(group.auto_master, true); // the card's mode toggle maps to this
  assert.equal(group.enabled, true);
});

test("buildRuleTemplate: refill hysteresis pair with max-runtime cap; targets are the card's entities", () => {
  const tpl = buildRuleTemplate(cfg());
  const rules = tpl.groups[0].rules;
  const on = rules.find((r) => r.id.endsWith("_refill_on"));
  const off = rules.find((r) => r.id.endsWith("_refill_off"));
  assert.ok(on && off);
  assert.equal(on.max_runtime_seconds, REFILL_MAX_RUNTIME_SECONDS);
  assert.equal(off.max_runtime_seconds, undefined);
  // validate_rule requires a condition GROUP (rules.py) — bare compares
  // are wrapped in an all-group by the generator.
  assert.deepEqual(on.conditions, {
    logic: "all",
    children: [{
      kind: "compare", sensor: "sensor.demo_tank1_level", op: "lt",
      target: { entity: "input_number.demo_refill_low" },
    }],
  });
  assert.deepEqual(off.conditions.children[0].target, { entity: "input_number.demo_refill_high" });
  assert.deepEqual(on.actions, [{ kind: "device_turn_on", target: "switch.demo_tank1_refill" }]);
  // Tank 2 has a refill switch and NO alarm switch, but the zone's shared
  // alarm switch is bound → it still gets alarm rules (shared_demand_on
  // only, no per-tank clear rule — nothing per-tank to release).
  const t1rules = rules.filter((r) => r.id.includes("_t1_"));
  assert.deepEqual(t1rules.map((r) => r.id.split("_t1_")[1]),
    ["refill_on", "refill_off", "alarm_lo", "alarm_hi"]);
});

test("buildRuleTemplate: alarm rules carry tank switch + shared demand actions; clear rule is band-in", () => {
  const tpl = buildRuleTemplate(cfg());
  const rules = tpl.groups[0].rules;
  const lo = rules.find((r) => r.id.endsWith("_t0_alarm_lo"));
  const hi = rules.find((r) => r.id.endsWith("_t0_alarm_hi"));
  const clear = rules.find((r) => r.id.endsWith("_t0_alarm_clear"));
  assert.deepEqual(lo.actions, [
    { kind: "device_turn_on", target: "switch.demo_tank1_alarm" },
    { kind: "shared_demand_on", target: "switch.demo_shared_alarm" },
  ]);
  assert.equal(hi.conditions.children[0].op, "gt");
  // band conditions are wrapped in a group too (only pre-grouped shapes
  // pass through as-is).
  assert.equal(clear.conditions.children[0].kind, "band");
  assert.equal(clear.conditions.children[0].zone, "in");
  assert.deepEqual(clear.actions, [{ kind: "device_turn_off", target: "switch.demo_tank1_alarm" }]);
  // Tank 2 has no alarm switch: with shared bound it still gets alarm rules
  // (shared_demand_on only) but NO clear rule (nothing per-tank to release).
  const t1alarm = rules.filter((r) => r.id.includes("_t1_alarm"));
  assert.ok(t1alarm.length >= 2);
  assert.ok(t1alarm.every((r) => r.conditions.children[0].sensor === "sensor.demo_tank2_level"));
  assert.equal(t1alarm.some((r) => r.id.endsWith("_alarm_clear")), false);
});

test("buildRuleTemplate: one-sided alarm thresholds still validate (lo-only clear is ge, hi-only is le)", () => {
  const config = cfg({
    thresholds: {
      refill_low: "input_number.demo_refill_low",
      refill_high: "input_number.demo_refill_high",
      alarm_low: "input_number.demo_alarm_low",
    },
  });
  const rules = buildRuleTemplate(config).groups[0].rules;
  const clear = rules.find((r) => r.id.endsWith("_t0_alarm_clear"));
  assert.equal(clear.conditions.children[0].op, "ge");
  assert.equal(rules.some((r) => r.id.endsWith("_t0_alarm_hi")), false);
});

test("buildRuleTemplate: nothing actionable → null (card hides the button)", () => {
  assert.equal(buildRuleTemplate(normalizeCardConfig({ tanks: [] }).config), null);
  assert.equal(buildRuleTemplate(normalizeCardConfig({
    tanks: [{ name: "甲", level: "sensor.t1" }], // level only, no switches, no thresholds
  }).config), null);
});

test("buildRuleTemplate: deterministic — same config → byte-identical JSON", () => {
  assert.equal(JSON.stringify(buildRuleTemplate(cfg())), JSON.stringify(buildRuleTemplate(cfg())));
});

test("SWITCH_ACTION_KINDS: covers every actuation kind that can drive a switch", () => {
  for (const kind of ["device_turn_on", "device_turn_off", "device_toggle", "shared_demand_on", "shared_demand_off"]) {
    assert.ok(SWITCH_ACTION_KINDS.includes(kind), kind);
  }
  assert.equal(SWITCH_ACTION_KINDS.includes("cover_open"), false);
});
