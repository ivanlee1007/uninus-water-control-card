// UNiNUS Water Control Card — model / pure logic.
//
// Phase 1 (skeleton + static display) turns (card config, hass.states) into a
// view model for the renderer: per-tank level readout, refill threshold
// markers, water color / animation state, relation text and a zone summary.
// Pure functions only — no DOM, no hass object — unit-testable with
// `node --test` (see tests/model.test.js).
//
// Later phases (docs/DEVELOPMENT-PLAN.zh-hant.md): threshold slider
// writeback (2), manual buttons + auto/manual mode (3), and the states-only
// rule-engine fingerprint layer (4).
//
// Honesty rules carried over from the family:
// - a threshold comparison is NOT an alarm and NOT a physical output report;
// - animation keys off OBSERVED entity states (switch on → flow), never off
//   engine hit records (a record proves a rule fired, not that a device moved);
// - "no reading" states (unknown/unavailable/empty/none) are undecidable and
//   never render as a number, a pass or a fail.

export const CARD_TYPE = "uninus-water-control-card";

// Frozen card-side scale cap (old REFILL_MAX_M decision: 補水／告警上限都是 3 m).
export const DEFAULT_SCALE_M = 3;

// A near-empty vessel hides the floating surface ellipse (.vessel.dry).
export const DRY_LEVEL_M = 0.01;

export const ZONE_DEFAULT_NAME = "補水控制";

const NUMERIC_DOMAINS = new Set(["input_number", "number"]);
const SWITCH_DOMAINS = new Set(["switch", "input_boolean"]);
const LEVEL_DOMAINS = new Set(["sensor", "input_number", "number"]);
const ENTITY_RE = /^[a-z0-9_]+\.[a-z0-9_]+$/;
const NO_READING = new Set(["", "unknown", "unavailable", "none"]);

export const RELATION_LABEL = Object.freeze({
  unavailable: "液位讀值無法取得",
  alarm: "告警中",
  above: "↑ 高於補水門檻",
  below: "↓ 低於補水門檻",
  inside: "水位在補水門檻內",
  unconfigured: "補水門檻未設定",
});

const SWITCH_TEXT = Object.freeze({ on: "開", off: "關", unknown: "無法取得" });

export function switchLabel(value) {
  if (value === null || value === undefined) return "未綁定";
  return SWITCH_TEXT[value] ?? SWITCH_TEXT.unknown;
}

export function scaleText(max) {
  return `水位量程：0–${max} m`;
}

// v0.3.2 family lesson: HA spreads the stub over {type: "custom:<tag>"} when
// the picker writes a new card config — a `type` key here would clobber the
// prefixed type. Return without type (official docs).
export function getStubConfig() {
  return {};
}

function entityProblem(id, domains, label) {
  if (typeof id !== "string" || !ENTITY_RE.test(id)) {
    return `${label}不是有效的 entity id：${String(id)}`;
  }
  const domain = id.split(".")[0];
  if (!domains.has(domain)) {
    return `${label}必須是 ${[...domains].join("／")} 網域：${id}`;
  }
  return null;
}

// Validate + normalize the YAML config. Returns {config, errors}: errors are
// zh-Hant display strings; invalid rows are kept (with null bindings) so the
// card can still render the rest and show what is wrong.
export function normalizeCardConfig(raw) {
  const errors = [];
  const config = {
    zone_name: ZONE_DEFAULT_NAME,
    thresholds: {},
    shared_alarm_switch: null,
    tanks: [],
  };
  const src = raw && typeof raw === "object" ? raw : {};

  config.zone_name =
    typeof src.zone_name === "string" && src.zone_name.trim()
      ? src.zone_name.trim()
      : ZONE_DEFAULT_NAME;

  const th = src.thresholds && typeof src.thresholds === "object" ? src.thresholds : {};
  for (const key of ["refill_low", "refill_high", "alarm_low", "alarm_high"]) {
    const id = th[key];
    if (id === undefined || id === null || id === "") continue;
    const problem = entityProblem(id, NUMERIC_DOMAINS, `門檻 entity（${key}）`);
    if (problem) errors.push(problem);
    else config.thresholds[key] = id;
  }
  // Pair check is based on RAW presence (not validity): binding one side with
  // an invalid domain already produces its own error — stacking a pair error
  // on top would be noise.
  const rawLow = th.refill_low !== undefined && th.refill_low !== null && th.refill_low !== "";
  const rawHigh = th.refill_high !== undefined && th.refill_high !== null && th.refill_high !== "";
  if (rawLow !== rawHigh) {
    errors.push("補水門檻需成對設定：refill_low 與 refill_high 必須同時綁定或同時留空");
  }

  const sas = src.shared_alarm_switch;
  if (sas !== undefined && sas !== null && sas !== "") {
    const problem = entityProblem(sas, SWITCH_DOMAINS, "共用告警開關");
    if (problem) errors.push(problem);
    else config.shared_alarm_switch = sas;
  }

  const tanks = Array.isArray(src.tanks) ? src.tanks : [];
  tanks.forEach((tank, index) => {
    const row = tank && typeof tank === "object" ? tank : {};
    const name =
      typeof row.name === "string" && row.name.trim() ? row.name.trim() : `水桶 ${index + 1}`;
    const note = typeof row.note === "string" ? row.note.trim() : "";
    const out = {
      id: `tank-${index}`,
      name,
      note,
      level: null,
      refill_switch: null,
      alarm_switch: null,
      scale_max: DEFAULT_SCALE_M,
    };
    if (!row.level) {
      errors.push(`${name}：缺少液位感測器（level，必須）`);
    } else {
      const problem = entityProblem(row.level, LEVEL_DOMAINS, `${name} 液位感測器`);
      if (problem) errors.push(problem);
      else out.level = row.level;
    }
    for (const key of ["refill_switch", "alarm_switch"]) {
      const id = row[key];
      if (id === undefined || id === null || id === "") continue;
      const label = key === "refill_switch" ? "補水開關" : "告警開關";
      const problem = entityProblem(id, SWITCH_DOMAINS, `${name} ${label}`);
      if (problem) errors.push(problem);
      else out[key] = id;
    }
    if (row.scale_max !== undefined && row.scale_max !== null && row.scale_max !== "") {
      const n = Number(row.scale_max);
      if (!Number.isFinite(n) || n <= 0) errors.push(`${name}：scale_max 必須是正數`);
      else out.scale_max = n;
    }
    config.tanks.push(out);
  });

  return { config, errors };
}

// Numeric state reader: returns null for missing entities, no-reading states
// ("unknown"/"unavailable"/""/"none") and non-numeric states ("on"/"off").
export function readNumber(states, entityId) {
  if (!entityId) return null;
  const state = states?.[entityId];
  if (!state) return null;
  const text = String(state.state ?? "").trim();
  if (!text || NO_READING.has(text.toLowerCase())) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

// Switch reader: null = unbound; "unknown" = bound but missing/unreadable.
export function readSwitch(states, entityId) {
  if (!entityId) return null;
  const state = states?.[entityId];
  if (!state) return "unknown";
  if (state.state === "on") return "on";
  if (state.state === "off") return "off";
  return "unknown";
}

// Badge text: two decimals, exponential fallback for values too long for the
// narrow marker badge (old card contract).
export function fmtBadge(value) {
  if (!Number.isFinite(value)) return "--";
  const fixed = value.toFixed(2);
  return fixed.length <= 6 ? fixed : value.toExponential(1).replace("e+", "e");
}

// Per-tank view model. `config` must be the NORMALIZED config.
export function resolveTankView(config, tank, states) {
  const scaleMax =
    Number.isFinite(tank.scale_max) && tank.scale_max > 0 ? tank.scale_max : DEFAULT_SCALE_M;
  const level = readNumber(states, tank.level);
  const measurable = level !== null;
  const clamped = measurable ? Math.min(scaleMax, Math.max(0, level)) : 0;
  const low = readNumber(states, config.thresholds.refill_low);
  const high = readNumber(states, config.thresholds.refill_high);
  const refillSwitch = readSwitch(states, tank.refill_switch);
  const alarmSwitch = readSwitch(states, tank.alarm_switch);
  const refillOn = refillSwitch === "on";
  const alarmOn = alarmSwitch === "on";
  const pairBound = low !== null && high !== null;

  // Water color rules ported from the old card:
  // full = level >= refill high; alert = level < refill low; else normal.
  const full = measurable && pairBound && level >= high;
  const alert = measurable && pairBound && level < low;
  // Flow animation only when not in alert state (old: running && !alert).
  const waterRunning = refillOn && !alert;
  const dry = measurable && clamped <= DRY_LEVEL_M;

  const markers = [
    low !== null && low >= 0 && low <= scaleMax
      ? { kind: "low", value: low, caption: "補水低門檻" }
      : null,
    high !== null && high >= 0 && high <= scaleMax
      ? { kind: "high", value: high, caption: "補水高門檻" }
      : null,
  ];

  let relation;
  if (alarmOn) relation = { text: RELATION_LABEL.alarm, tone: "alarm" };
  else if (!measurable) relation = { text: RELATION_LABEL.unavailable, tone: "unknown" };
  else if (pairBound && level > high) relation = { text: RELATION_LABEL.above, tone: "limit" };
  else if (pairBound && level < low) relation = { text: RELATION_LABEL.below, tone: "limit" };
  else if (pairBound) relation = { text: RELATION_LABEL.inside, tone: "" };
  else relation = { text: RELATION_LABEL.unconfigured, tone: "unknown" };

  return {
    id: tank.id,
    name: tank.name,
    note: tank.note,
    levelEntity: tank.level,
    refillSwitchEntity: tank.refill_switch,
    alarmSwitchEntity: tank.alarm_switch,
    scaleMax,
    level,
    measurable,
    clamped,
    percent: (clamped / scaleMax) * 100,
    refillLow: low,
    refillHigh: high,
    markers,
    full,
    alert,
    refillOn,
    alarmOn,
    waterRunning,
    dry,
    relation,
    refillSwitch,
    alarmSwitch,
  };
}

// Zone-level summary for the header pills and the meta line.
export function summarizeZone(config, tankViews, states) {
  const sharedAlarm = readSwitch(states, config.shared_alarm_switch);
  const count = (fn) => tankViews.filter(fn).length;
  return {
    tankCount: tankViews.length,
    refilling: count((t) => t.refillOn),
    alarming: count((t) => t.alarmOn),
    sharedAlarm,
    sharedAlarmOn: sharedAlarm === "on",
    refillLow: readNumber(states, config.thresholds.refill_low),
    refillHigh: readNumber(states, config.thresholds.refill_high),
    alarmLow: readNumber(states, config.thresholds.alarm_low),
    alarmHigh: readNumber(states, config.thresholds.alarm_high),
  };
}

// ---- Phase 2: threshold gauges (zone-level, entity-backed) ----------------
//
// Ported contracts from the old card's gauge layer (04_card.js):
// - zone range gate = min(strictest tank scale, 3 m card-side cap);
// - on-grid endpoints quantize to the 0.05 m step, off-grid caps stay
//   continuous (the old "any" rule);
// - structural clamp: crossed bounds stay unreachable through gestures;
// - drag only ever moves the DRAFT — zero entity writes during interaction
//   (frozen decision #3); the save button writes entities and confirms by
//   readback.

export const GAUGE_STEP_M = 0.05;

const THRESHOLD_SIDE_KEYS = ["refillLo", "refillHi", "alarmLo", "alarmHi"];
const SIDE_ENTITY_KEY = {
  refillLo: "refill_low",
  refillHi: "refill_high",
  alarmLo: "alarm_low",
  alarmHi: "alarm_high",
};

// Zone gauge endpoint: strictest tank scale, capped at the 3 m card-side
// limit, then truncated to 16 significant digits so UI rounding can never
// push the endpoint past the physical cap (old refillRangeMax contract).
export function gaugeMaxFor(config) {
  let cap = DEFAULT_SCALE_M;
  for (const tank of config.tanks ?? []) {
    if (Number.isFinite(tank.scale_max) && tank.scale_max > 0) {
      cap = Math.min(cap, tank.scale_max);
    }
  }
  const [mantissa, exponent] = cap.toExponential().split("e");
  return Number(`${mantissa.slice(0, 16)}e${exponent}`);
}

export function gaugeOnGrid(max) {
  return Math.round(max * 20) / 20 === max;
}

export function gaugeQuantize(value) {
  return Math.round(Math.round(value / GAUGE_STEP_M) * GAUGE_STEP_M * 100) / 100;
}

export function gaugePct(value, max) {
  return Number.isFinite(value) && max
    ? Math.max(0, Math.min(100, (value / max) * 100))
    : 0;
}

// Chip label: two decimals when exact, otherwise the shortest faithful form.
export function gaugeChipValue(value) {
  const two = value.toFixed(2);
  return Number(two) === value ? two : String(value);
}

// Write target for a numeric threshold entity (frozen: input_number/number).
export function thresholdService(entityId) {
  const domain = String(entityId ?? "").split(".")[0];
  if (domain === "input_number" || domain === "number") {
    return { domain, service: "set_value" };
  }
  return null;
}

// Live view of the four bound threshold entities. `bound` = configured in
// YAML; a bound entity that is missing/unavailable reads null (honest
// unknown, never a zero).
export function thresholdView(config, states) {
  const th = config?.thresholds ?? {};
  const read = (id) => (id ? readNumber(states, id) : null);
  const bound = {
    refillLo: Boolean(th.refill_low),
    refillHi: Boolean(th.refill_high),
    alarmLo: Boolean(th.alarm_low),
    alarmHi: Boolean(th.alarm_high),
  };
  const view = {
    refillLo: read(th.refill_low),
    refillHi: read(th.refill_high),
    alarmLo: read(th.alarm_low),
    alarmHi: read(th.alarm_high),
    bound,
  };
  for (const side of THRESHOLD_SIDE_KEYS) {
    view.readable = view.readable ?? {};
    view.readable[side] = bound[side] && view[side] !== null;
  }
  return view;
}

// Draft value for one grip side: quantize (on-grid only), clamp to the
// range, then structurally clamp against the other side (lo ≤ other,
// hi ≥ other) so crossed bounds stay unreachable through gestures.
export function draftValueFor(side, raw, max, other, onGrid) {
  let value = onGrid ? gaugeQuantize(raw) : raw;
  if (!Number.isFinite(value)) value = 0;
  value = Math.max(0, Math.min(max, value));
  if (side === "lo" && Number.isFinite(other)) value = Math.min(value, other);
  else if (side === "hi" && Number.isFinite(other)) value = Math.max(value, other);
  return value;
}

export function gaugeDisplayValue(view, draft, side) {
  return draft?.[side] ?? view?.[side] ?? null;
}

// Sides whose DRAFT differs from the live entity value (bound sides only).
// A side without a draft entry is untouched; a draft equal to live is a
// no-op and never appears in the plan.
export function thresholdChanges(config, view, draft) {
  const changes = [];
  for (const side of THRESHOLD_SIDE_KEYS) {
    if (!view?.bound?.[side]) continue;
    const drafted = draft?.[side];
    if (drafted === undefined || drafted === null) continue;
    const live = view[side];
    if (live !== null && Math.abs(drafted - live) <= 1e-9) continue;
    const entityId = config.thresholds[SIDE_ENTITY_KEY[side]];
    changes.push({
      side,
      entityId,
      value: Math.round(drafted * 100) / 100,
    });
  }
  return changes;
}

// Save plan = changes + their write targets. Entities outside the numeric
// domains are dropped (config validation already flags them).
export function thresholdSavePlan(config, view, draft) {
  const plan = [];
  for (const change of thresholdChanges(config, view, draft)) {
    const svc = thresholdService(change.entityId);
    if (svc) plan.push({ ...change, domain: svc.domain, service: svc.service });
  }
  return plan;
}

// Readback tolerance: half the entity's own step when known, otherwise the
// finest step the gauges can produce (0.005). An entity whose step rounds
// the write away fails readback honestly instead of pretending success.
export function readbackTolerance(states, entityId) {
  const step = Number(states?.[entityId]?.attributes?.step);
  return Number.isFinite(step) && step > 0 ? step / 2 + 1e-9 : 0.005;
}

