// Phase 4 acceptance: generate the rule template from a fixture config,
// then dual-validate it:
//  (1) engine parse — flat-import the engine repo's rules.py and run
//      validate_group/validate_engine over the generated groups (skipped
//      with a loud note when the engine repo is not adjacent);
//  (2) card paste path — replay the rule-engine-card import panel's
//      envelope contract: JSON round-trip, groups/thresholds arrays, and
//      every condition sensor / entity target present in the instance
//      states (the same walk _previewImportBundle does).
// Usage: node scripts/validate-template.mjs [engineRepoPath]
// (dev script — not shipped in the bundle; comments stay English per
// family code convention.)
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const { normalizeCardConfig } = await import("../src/model.js");
const { buildRuleTemplate } = await import("../src/engine.js");

const config = normalizeCardConfig({
  zone_name: "東區",
  shared_alarm_switch: "switch.east_shared_alarm",
  thresholds: {
    refill_low: "input_number.east_refill_low",
    refill_high: "input_number.east_refill_high",
    alarm_low: "input_number.east_alarm_low",
    alarm_high: "input_number.east_alarm_high",
  },
  tanks: [
    { name: "東一桶", level: "sensor.east_tank1_level", refill_switch: "switch.east_tank1_valve", alarm_switch: "switch.east_tank1_buzzer" },
    { name: "東二桶", level: "sensor.east_tank2_level", refill_switch: "switch.east_tank2_valve" },
  ],
}).config;

const template = buildRuleTemplate(config);
if (!template) { console.error("FAIL: template is null"); process.exit(1); }

// ---- (2) card paste path: envelope contract + entity walk ----------------
const round = JSON.parse(JSON.stringify(template)); // paste box goes through text
if (!Array.isArray(round.groups) || !Array.isArray(round.thresholds)) {
  console.error("FAIL: envelope missing groups/thresholds arrays"); process.exit(1);
}
// The instance the user would paste into has these entities (the card's own
// bindings — one source of truth):
const instanceStates = new Set([
  "sensor.east_tank1_level", "sensor.east_tank2_level",
  "switch.east_tank1_valve", "switch.east_tank2_valve",
  "switch.east_tank1_buzzer", "switch.east_shared_alarm",
  "input_number.east_refill_low", "input_number.east_refill_high",
  "input_number.east_alarm_low", "input_number.east_alarm_high",
]);
const unknown = new Set();
const walk = (n) => {
  if (!n) return;
  if (Array.isArray(n.children)) { n.children.forEach(walk); return; }
  if (n.sensor && !instanceStates.has(n.sensor)) unknown.add(n.sensor);
  const targets = n.kind === "band" ? [n.low, n.high] : n.kind === "compare" ? [n.target] : [];
  for (const t of targets || []) {
    if (t && t.entity && !instanceStates.has(t.entity)) unknown.add(t.entity);
  }
};
let ruleCount = 0;
for (const g of round.groups) for (const r of g.rules || []) { ruleCount += 1; walk(r.conditions); }
if (unknown.size) { console.error("FAIL: unknown entities in template:", [...unknown]); process.exit(1); }
// Action targets must also exist (the import panel only walks conditions,
// but a dangling action target would fail engine-side validation anyway).
for (const g of round.groups) for (const r of g.rules || []) {
  for (const a of r.actions || []) {
    if (a.target && !instanceStates.has(a.target)) {
      console.error("FAIL: dangling action target:", a.target); process.exit(1);
    }
  }
}
console.log(`paste-path OK: ${round.groups.length} group(s), ${ruleCount} rule(s), thresholds ${round.thresholds.length}`);

// ---- (1) engine parse: real validate_group/validate_engine ---------------
const engineRepo = process.argv[2]
  || join(process.cwd(), "..", "uninus-greenhouse-rule-engine");
const compDir = join(engineRepo, "custom_components", "uninus_greenhouse_rule_engine");
if (!existsSync(join(compDir, "rules.py"))) {
  console.log(`engine parse SKIPPED (rules.py not found at ${compDir}) — pass the engine repo path as argv[2]`);
  process.exit(0);
}
const py = `
import json, sys
sys.path.insert(0, ${JSON.stringify(compDir)})
import rules
bundle = json.loads(sys.stdin.read())
groups = [rules.validate_group(g) for g in bundle["groups"]]
rules.validate_engine(groups, bundle["thresholds"])
print("engine parse OK:", len(groups), "group(s),", sum(len(g.rules) for g in groups), "rule(s)")
`;
try {
  const out = execFileSync("python", ["-c", py], {
    input: JSON.stringify(round), encoding: "utf8", timeout: 60000,
  });
  console.log(out.trim());
} catch (e) {
  console.error("FAIL engine parse:", e.stderr || e.message);
  process.exit(1);
}
