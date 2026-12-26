// UNiNUS Water Control Card — rule-engine fingerprint layer (Phase 4).
//
// States-only by design: engine sensors are detected by attribute
// fingerprint (no config binding, no WebSocket — engine WS commands are
// admin-only and need an entry_id the card has no picker for), matched to
// the card's bound switches by action target, and the per-zone rule-group
// template is generated from the card config itself so rule targets and
// card sliders share ONE source of truth (the threshold entities).
//
// Honesty rules (family):
// - engine records prove a rule FIRED, not that a device moved; badges are
//   labeled 引擎 (engine-hit info) and never drive the water animation,
//   which keys off observed switch states only;
// - engine sensors are should_poll (~30 s self-heal), never real-time —
//   UI copy says so;
// - absence of engine sensors = silent degradation to pure display;
// - epoch floats (not ISO strings) are the engine timestamp contract.

export const ENGINE_FORMAT = "uninus_greenhouse_rule_engine.rules";
export const ENGINE_VERSION = 1;

// Old-card parity: the 3 h refill runtime cap (MAX_RUNTIME_SECONDS.refill).
export const REFILL_MAX_RUNTIME_SECONDS = 10800;

// Engine action kinds that drive a switch-like entity (the card's world is
// device/shared-demand kinds; cover kinds never appear in this card).
export const SWITCH_ACTION_KINDS = Object.freeze([
  "device_turn_on", "device_turn_off", "device_toggle",
  "shared_demand_on", "shared_demand_off",
]);

const SWITCH_KIND_SET = new Set(SWITCH_ACTION_KINDS);
const GROUP_ID_RE = /^[a-z0-9_]{1,64}$/;

// ---- fingerprint detection (ported shape contract, engine v0.8.1) ---------

// Buckets: rule-result sensors (actions+conditions+actuation_enabled),
// group summaries (rules+enabled_count), engine feed (recent+record_count+
// actuation_enabled+semantics), fault binary sensors (group_id+faults),
// shared-demand sensors (target+demand_on+armed+members).
export function detectEngine(states) {
  const results = [];
  const summaries = [];
  const feeds = [];
  const faults = [];
  const demands = [];
  for (const eid of Object.keys(states || {})) {
    const s = states[eid];
    const a = s && s.attributes;
    if (!a || typeof a !== "object") continue;
    if (Array.isArray(a.actions) && Array.isArray(a.conditions) && a.actuation_enabled !== undefined) {
      results.push({ id: eid, st: typeof s.state === "string" ? s.state : "", a });
    } else if (Array.isArray(a.rules) && a.enabled_count !== undefined) {
      summaries.push({ id: eid, st: typeof s.state === "string" ? s.state : "", a });
    } else if (Array.isArray(a.recent) && a.record_count !== undefined
      && a.actuation_enabled !== undefined && a.semantics !== undefined) {
      feeds.push({ id: eid, a });
    } else if (eid.startsWith("binary_sensor.") && Array.isArray(a.faults)) {
      faults.push({ id: eid, st: typeof s.state === "string" ? s.state : "", a });
    } else if (a.target && typeof a.demand_on === "boolean"
      && typeof a.armed === "boolean" && Array.isArray(a.members)) {
      demands.push({ id: eid, st: typeof s.state === "string" ? s.state : "", a });
    }
  }
  return { results, summaries, feeds, faults, demands };
}

// Engine timestamps are epoch floats (time.time()), never ISO strings.
export function fmtEpochTime(ts) {
  if (ts === null || ts === undefined || ts === "") return "";
  const n = typeof ts === "number" ? ts : Number(ts);
  if (!Number.isFinite(n)) return "";
  const d = new Date(n * 1000);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (x) => String(x).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---- card matching ---------------------------------------------------------

// entityId → where it belongs in the card config.
export function cardTargets(config) {
  const map = new Map();
  for (const tank of config?.tanks ?? []) {
    if (tank.refill_switch) {
      map.set(tank.refill_switch, { tankId: tank.id, role: "refill" });
    }
    if (tank.alarm_switch) {
      map.set(tank.alarm_switch, { tankId: tank.id, role: "alarm" });
    }
  }
  if (config?.shared_alarm_switch) {
    map.set(config.shared_alarm_switch, { tankId: null, role: "shared" });
  }
  return map;
}

// Match engine sensors to the card. Returns a null-free view:
// {present, d5, groups, faultCount, tanks: {tankId: {...}}, shared: {...}|null}
// present=false → the card degrades to pure display (no engine badges).
export function matchEngine(config, engine) {
  const empty = {
    present: false, d5: null, groups: 0, faultCount: 0,
    tanks: {}, shared: null,
  };
  if (!engine) return empty;
  const targets = cardTargets(config);
  const hasAny = engine.results.length || engine.summaries.length
    || engine.demands.length || engine.faults.length;
  if (!hasAny) return empty;

  const out = {
    present: true,
    d5: null,
    groups: 0,
    faultCount: 0,
    tanks: {},
    shared: null,
  };

  // Group summaries: faults + actuation per group.
  const summaryByGroup = new Map();
  for (const s of engine.summaries) {
    const gid = s.a.group_id ? String(s.a.group_id) : "";
    if (gid) summaryByGroup.set(gid, s.a);
  }
  const faultSensorsByGroup = new Map();
  for (const f of engine.faults) {
    const gid = f.a.group_id ? String(f.a.group_id) : "";
    if (gid && Array.isArray(f.a.faults)) {
      faultSensorsByGroup.set(gid, (faultSensorsByGroup.get(gid) || 0) + f.a.faults.length);
    }
  }

  // Rule results → associate with the card's bound entities via action target.
  const perTank = new Map();   // tankId → {rules, groups:Set}
  const touchedGroups = new Set();
  for (const r of engine.results) {
    const a = r.a;
    const actions = Array.isArray(a.actions) ? a.actions : [];
    let hit = null;
    for (const act of actions) {
      if (!act || !SWITCH_KIND_SET.has(act.kind)) continue;
      const where = targets.get(String(act.target || ""));
      if (where) { hit = where; break; }
    }
    if (!hit) continue;
    const gid = a.group_id ? String(a.group_id) : "";
    // Empty group ids still count as one bucket so a matched rule without
    // metadata never hides the engine row behind a zero group count.
    touchedGroups.add(gid || "(ungrouped)");
    const rule = {
      id: a.rule_id ? String(a.rule_id) : r.id,
      name: (a.rule && a.rule.name) || a.group || String(a.rule_id || r.id),
      matched: typeof a.matched === "boolean" ? a.matched : r.st === "match",
      state: r.st,
      // Number(null) === 0 — an explicit null guard is required or epoch
      // 0 (1970 + timezone) would render as a real "last fired" time.
      lastFired: a.last_fired === null || a.last_fired === undefined
        || !Number.isFinite(Number(a.last_fired)) ? null : Number(a.last_fired),
      firedCount: Number.isFinite(Number(a.fired_count)) ? Number(a.fired_count) : 0,
      gid,
    };
    if (hit.tankId) {
      if (!perTank.has(hit.tankId)) perTank.set(hit.tankId, { rules: [], groups: new Set() });
      const bucket = perTank.get(hit.tankId);
      bucket.rules.push(rule);
      if (gid) bucket.groups.add(gid);
    } else if (hit.role === "shared") {
      // Shared-role rule results feed the shared demand display context.
      out.sharedRules = out.sharedRules || [];
      out.sharedRules.push(rule);
    }
  }

  // Shared-demand aggregate for the bound shared alarm switch (runs before
  // the scoping gate below — a bound demand sensor keeps the engine row even
  // when no rule result matches yet).
  const sharedId = config?.shared_alarm_switch;
  if (sharedId) {
    const d = engine.demands.find((x) => String(x.a.target || "") === String(sharedId));
    if (d) {
      out.shared = {
        on: d.a.demand_on === true || d.st === "on",
        armed: d.a.armed === true,
        gated: d.a.gated === true,
        members: Array.isArray(d.a.members) ? d.a.members : [],
        entityId: d.id,
      };
    }
  }

  // Multi-entry scoping (verified on the .223 test box, which runs four
  // engine entries): the card reports ONLY the groups whose rules drive its
  // bound entities — never another entry's group count, faults or D5 state.
  // A demand sensor bound to the card's shared switch also keeps the row.
  out.groups = touchedGroups.size;
  const d5Sources = [
    ...engine.results.filter((r) => touchedGroups.has(String(r.a.group_id || "") || "(ungrouped)")),
    ...engine.summaries.filter((s) => touchedGroups.has(String(s.a.group_id || "") || "(ungrouped)")),
  ];
  for (const s of d5Sources) {
    if (typeof s.a.actuation_enabled === "boolean") { out.d5 = s.a.actuation_enabled; break; }
  }
  if (!touchedGroups.size && !out.shared) return empty;

  // Per-tank aggregation (faults come from the groups their rules belong to).
  for (const [tankId, bucket] of perTank) {
    const faults = [];
    for (const gid of bucket.groups) {
      const sum = summaryByGroup.get(gid);
      if (sum && Array.isArray(sum.faults)) faults.push(...sum.faults);
      const extra = faultSensorsByGroup.get(gid) || 0;
      if (extra && !(sum && Array.isArray(sum.faults))) faults.push({ kind: "fault_sensor", count: extra });
    }
    const lastFired = bucket.rules.reduce(
      (max, r) => (r.lastFired !== null && (max === null || r.lastFired > max) ? r.lastFired : max), null);
    out.tanks[tankId] = {
      rules: bucket.rules,
      matchedCount: bucket.rules.filter((r) => r.matched).length,
      ruleCount: bucket.rules.length,
      lastFired,
      firedCount: bucket.rules.reduce((n, r) => n + r.firedCount, 0),
      faults,
    };
  }

  // Zone-level fault count across the groups this card touched (plus any
  // fault sensors for those groups not already covered by a summary).
  const seen = new Set();
  for (const gid of touchedGroups) {
    const sum = summaryByGroup.get(gid);
    if (sum && Array.isArray(sum.faults)) {
      for (const f of sum.faults) { seen.add(JSON.stringify(f)); }
      out.faultCount += sum.faults.length;
    }
  }
  return out;
}

// ---- per-zone rule-group template ------------------------------------------

function sanitizeIdPart(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9_]/g, "_")
    .replace(/^_+/, "").replace(/_+$/, "").slice(0, 60);
}

function objectId(entityId) {
  const dot = String(entityId || "").indexOf(".");
  return dot >= 0 ? String(entityId).slice(dot + 1) : String(entityId || "");
}

// Stable group id: explicit template_id wins; otherwise derive from the
// first bound switch entity (deterministic, meaningful, ASCII-safe).
export function templateGroupId(config) {
  if (config?.template_id && GROUP_ID_RE.test(config.template_id)) return config.template_id;
  const candidates = [
    config?.shared_alarm_switch,
    ...(config?.tanks ?? []).map((t) => t.refill_switch),
    ...(config?.tanks ?? []).map((t) => t.alarm_switch),
  ];
  for (const c of candidates) {
    if (c) {
      const part = sanitizeIdPart(objectId(c));
      if (part) return (`wc_${part}`).slice(0, 64);
    }
  }
  return null;
}

// The engine's validate_rule REQUIRES a condition GROUP (rules.py:
// "rule.conditions must be a condition group") — bare conditions are
// rejected at the group boundary even though validate_node tolerates them.
// Wrap single conditions in an all-group; pass groups through as-is.
const asGroup = (conditions) => (Array.isArray(conditions.children)
  ? conditions
  : { logic: "all", children: [conditions] });

const mkRule = (id, name, conditions, actions, extra) => ({
  id, name, enabled: true, trigger: "level",
  conditions: asGroup(conditions), actions, ...extra,
});

// Build the paste-ready import envelope for this card's zone. Returns null
// when nothing is actionable (no bound switches + thresholds) — the card
// then hides the template button instead of offering an empty group.
//
// Rule shapes mirror the engine's validators (rules.py, v0.8.1):
// - conditions: bare condition or {logic, children} group; compare/band
//   targets are {entity: ...} pointing at the CARD's threshold entities
//   (one source of truth — card sliders write them, engine rules read them);
// - actions: device_turn_on/off on the tank switch and/or shared_demand_on
//   on the shared switch (the aggregate releases OFF by itself when the
//   last member stops matching — no explicit off action is correct there);
// - refill-on carries max_runtime_seconds (engine parity with the old
//   card's 3 h cap); the engine only cuts runs IT started.
export function buildRuleTemplate(config) {
  const gid = templateGroupId(config);
  if (!gid) return null;
  const th = config.thresholds ?? {};
  const rules = [];
  (config.tanks ?? []).forEach((tank, i) => {
    if (!tank.level) return;
    // Refill hysteresis pair: on below refill_low, off above refill_high,
    // hold in between (episode latch makes each fire once per episode).
    if (tank.refill_switch && th.refill_low && th.refill_high) {
      rules.push(mkRule(
        `${gid}_t${i}_refill_on`, `${tank.name} 補水啟動`,
        { kind: "compare", sensor: tank.level, op: "lt", target: { entity: th.refill_low } },
        [{ kind: "device_turn_on", target: tank.refill_switch }],
        { max_runtime_seconds: REFILL_MAX_RUNTIME_SECONDS },
      ));
      rules.push(mkRule(
        `${gid}_t${i}_refill_off`, `${tank.name} 補水停止`,
        { kind: "compare", sensor: tank.level, op: "gt", target: { entity: th.refill_high } },
        [{ kind: "device_turn_off", target: tank.refill_switch }],
      ));
    }
    // Alarm rules: per direction; actions go to the tank switch and/or the
    // shared-demand aggregate, whichever are bound.
    const lo = th.alarm_low;
    const hi = th.alarm_high;
    const alarmActions = [];
    if (tank.alarm_switch) alarmActions.push({ kind: "device_turn_on", target: tank.alarm_switch });
    if (config.shared_alarm_switch) {
      alarmActions.push({ kind: "shared_demand_on", target: config.shared_alarm_switch });
    }
    if ((lo || hi) && alarmActions.length) {
      if (lo) {
        rules.push(mkRule(
          `${gid}_t${i}_alarm_lo`, `${tank.name} 低液位警報`,
          { kind: "compare", sensor: tank.level, op: "lt", target: { entity: lo } },
          alarmActions,
        ));
      }
      if (hi) {
        rules.push(mkRule(
          `${gid}_t${i}_alarm_hi`, `${tank.name} 高液位警報`,
          { kind: "compare", sensor: tank.level, op: "gt", target: { entity: hi } },
          alarmActions,
        ));
      }
      // Clear rule for a per-tank alarm switch only: band "in" = back
      // between the two thresholds (engine band: cur<lo below, cur>hi
      // above, else in). Shared demand needs no clear action — members
      // release by not matching.
      if (tank.alarm_switch) {
        if (lo && hi) {
          rules.push(mkRule(
            `${gid}_t${i}_alarm_clear`, `${tank.name} 警報解除`,
            { kind: "band", sensor: tank.level, zone: "in", low: { entity: lo }, high: { entity: hi } },
            [{ kind: "device_turn_off", target: tank.alarm_switch }],
          ));
        } else if (lo) {
          rules.push(mkRule(
            `${gid}_t${i}_alarm_clear`, `${tank.name} 警報解除`,
            { kind: "compare", sensor: tank.level, op: "ge", target: { entity: lo } },
            [{ kind: "device_turn_off", target: tank.alarm_switch }],
          ));
        } else {
          rules.push(mkRule(
            `${gid}_t${i}_alarm_clear`, `${tank.name} 警報解除`,
            { kind: "compare", sensor: tank.level, op: "le", target: { entity: hi } },
            [{ kind: "device_turn_off", target: tank.alarm_switch }],
          ));
        }
      }
    }
  });
  if (!rules.length) return null;
  return {
    format: ENGINE_FORMAT,
    version: ENGINE_VERSION,
    groups: [{
      id: gid,
      name: `${config.zone_name} 補水控制`,
      enabled: true,
      auto_master: true,
      locked: false,
      rules,
    }],
    thresholds: [],
  };
}
