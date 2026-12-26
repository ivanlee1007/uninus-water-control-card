import test from "node:test";
import assert from "node:assert/strict";
import {
  addTank,
  normalizeCardConfig,
  patchTank,
  removeTank,
  setConfigField,
} from "../src/model.js";

test("setConfigField sets scalar and nested keys without mutating input", () => {
  const base = { type: "custom:uninus-water-control-card", zone_name: "舊" };
  const next = setConfigField(base, ["zone_name"], "新");
  assert.equal(next.zone_name, "新");
  assert.equal(base.zone_name, "舊");
  const nested = setConfigField({}, ["thresholds", "refill_low"], "input_number.a");
  assert.deepEqual(nested.thresholds, { refill_low: "input_number.a" });
});

test("setConfigField deletes the key on empty values", () => {
  const base = { zone_name: "X", template_id: "abc" };
  assert.equal(setConfigField(base, ["zone_name"], "").zone_name, undefined);
  assert.equal(setConfigField(base, ["template_id"], null).template_id, undefined);
  const noKey = setConfigField(base, ["template_id"], undefined);
  assert.equal("template_id" in noKey, false);
});

test("addTank appends a named row and keeps existing tanks", () => {
  const base = { tanks: [{ name: "桶一", level: "sensor.a" }] };
  const next = addTank(base);
  assert.equal(next.tanks.length, 2);
  assert.equal(next.tanks[0].name, "桶一");
  assert.match(next.tanks[1].name, /水桶 2/);
  assert.equal(base.tanks.length, 1);
  const fresh = addTank({});
  assert.equal(fresh.tanks.length, 1);
});

test("removeTank drops the row by index", () => {
  const base = { tanks: [{ name: "a" }, { name: "b" }, { name: "c" }] };
  assert.deepEqual(removeTank(base, 1).tanks.map((t) => t.name), ["a", "c"]);
  assert.equal(base.tanks.length, 3);
  assert.deepEqual(removeTank({}, 0).tanks, []);
});

test("patchTank merges defined keys and deletes empties", () => {
  const base = { tanks: [{ name: "a", level: "sensor.a", refill_switch: "switch.r" }] };
  const next = patchTank(base, 0, { note: "備註", refill_switch: "" });
  assert.equal(next.tanks[0].note, "備註");
  assert.equal(next.tanks[0].refill_switch, undefined);
  assert.equal(next.tanks[0].level, "sensor.a");
  assert.equal(base.tanks[0].refill_switch, "switch.r");
  const noOp = patchTank(base, 9, { name: "x" });
  assert.deepEqual(noOp.tanks, base.tanks);
  assert.notEqual(noOp, base);
});

test("editor helpers keep the type field intact", () => {
  let cfg = { type: "custom:uninus-water-control-card" };
  cfg = setConfigField(cfg, ["zone_name"], "Z");
  cfg = addTank(cfg);
  cfg = patchTank(cfg, 0, { level: "sensor.x" });
  cfg = removeTank(cfg, -1);
  assert.equal(cfg.type, "custom:uninus-water-control-card");
});

test("added tank without level surfaces the required-level error", () => {
  const { errors } = normalizeCardConfig(addTank({ zone_name: "Z" }));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /缺少液位感測器/);
});

test("editor-built full config normalizes without errors", () => {
  let cfg = { type: "custom:uninus-water-control-card", zone_name: "水控區" };
  cfg = setConfigField(cfg, ["thresholds", "refill_low"], "input_number.lo");
  cfg = setConfigField(cfg, ["thresholds", "refill_high"], "input_number.hi");
  cfg = addTank(cfg);
  cfg = patchTank(cfg, 0, { name: "桶A", level: "sensor.lvl", scale_max: 3 });
  const { config, errors } = normalizeCardConfig(cfg);
  assert.deepEqual(errors, []);
  assert.equal(config.tanks.length, 1);
  assert.equal(config.tanks[0].level, "sensor.lvl");
});
