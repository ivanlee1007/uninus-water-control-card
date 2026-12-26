// UNiNUS Water Control Card — card element.
//
// Phase 1 (skeleton + static display): zone header, per-tank glass-cylinder
// vessels with refill-threshold markers, level readouts, relation text,
// observed switch-state lines, light/dark via the data-dark attribute.
//
// Phase 2 (threshold gauges + writeback): the collapsible 共用門檻 panel
// ports the old card's dual-grip gauge layer — pointer capture drags,
// keyboard (arrows ±0.05 m, PageUp/Down ±0.5 m, Home/End), 0.05 m
// quantization on on-grid endpoints, structural lo≤hi clamp, chips that
// scale while dragging. Dragging ONLY moves the draft; the save button
// writes the bound threshold entities via number.set_value /
// input_number.set_value and confirms by readback polling (frozen
// decision #3: draft → save → write → readback; zero writes on drag).
//
// Animation keys off OBSERVED entity states only: refill switch on → water
// flow; alarm switch on → vessel red pulse. Engine hit records (Phase 4)
// will be badges, never animation sources.
//
// Update discipline (family rule): structure is built once per config
// change; hass pushes and gauge drags mutate text/classes/attributes in
// place (targeted updates), never a full re-render.
//
// innerHTML usage is safe: the only dynamic values interpolated go through
// esc(); everything else uses textContent.

import { STYLE } from "./style.js";
import {
  draftValueFor,
  fmtBadge,
  gaugeChipValue,
  gaugeDisplayValue,
  gaugeMaxFor,
  gaugeOnGrid,
  gaugePct,
  getStubConfig,
  normalizeCardConfig,
  readbackTolerance,
  resolveTankView,
  scaleText,
  summarizeZone,
  switchLabel,
  thresholdSavePlan,
  thresholdView,
} from "./model.js";

const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

const element = (tag, className) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
};

const setText = (node, value) => {
  if (node.textContent !== value) node.textContent = value;
};

const DROP_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#08B4EE" d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>';

const VERSION = typeof __CARD_VERSION__ !== "undefined" ? __CARD_VERSION__ : "dev";

// Gauge group descriptors — ported from the old card's threshold panel
// (makeGauge/makeGroup/legendRow). Grips stay `div role="slider"`, never
// buttons; dataset values carry colons and are never used in selectors.
const GAUGE_GROUPS = [
  {
    key: "refill",
    title: "補水門檻（m）",
    sides: [
      { side: "lo", label: "補水下限", draftKey: "refillLo", unit: "下限" },
      { side: "hi", label: "補水上限", draftKey: "refillHi", unit: "上限" },
    ],
    legend: [["zr", "低於下限·需補水"], ["za", "帶內·維持"], ["zr", "高於上限·過補"]],
  },
  {
    key: "alarm",
    title: "告警門檻（m）",
    sides: [
      { side: "lo", label: "低告警門檻", draftKey: "alarmLo", unit: "低" },
      { side: "hi", label: "高告警門檻", draftKey: "alarmHi", unit: "高" },
    ],
    legend: [["zr", "低於低告警"], ["zg", "安全區間"], ["zr", "高於高告警"]],
  },
];

export class UninusWaterControlCard extends HTMLElement {
  // Phase 2 has NO visual editor yet: configuration is YAML (frozen plan;
  // the editor with entity pickers is a backlog item). Returning an
  // unregistered editor element stalls the picker's add flow (family
  // pitfall, rules-card v0.19.1), so getConfigElement is deliberately
  // absent.
  static getStubConfig() {
    return getStubConfig();
  }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `<style>${STYLE}</style><div class="shell"></div>`;
    this._shell = this._root.querySelector(".shell");
    this._config = null;
    this._errors = [];
    this._hass = null;
    this._slots = [];
    this._built = false;
    this._refs = null;
    // Threshold gauge state (Phase 2).
    this._thr = null;
    this._thrDraft = null; // {refillLo?, refillHi?, alarmLo?, alarmHi?}
    this._thrBusy = false;
    this._thrNotice = "";
    this._gaugeDrag = null;
  }

  setConfig(config) {
    const { config: normalized, errors } = normalizeCardConfig(config);
    this._config = normalized;
    this._errors = errors;
    // A config change is an explicit action: reset draft/flight state and
    // rebuild (family rule — full re-render only on explicit actions).
    this._thrDraft = null;
    this._thrBusy = false;
    this._thrNotice = "";
    this._gaugeDrag = null;
    this._build();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  connectedCallback() {
    if (this._config && !this._built) this._build();
    else this._update();
  }

  // ---- structure (rebuilt only on config change) --------------------------

  _build() {
    this._built = true;
    const shell = this._shell;
    shell.innerHTML = "";

    const head = element("div", "pagehead");
    const brand = element("span", "brand");
    brand.textContent = "UNiNUS WATER CONTROL";
    const version = element("span", "dim");
    version.textContent = `v${VERSION}`;
    head.append(brand, version);
    shell.append(head);

    const zoneHead = element("header", "zone-head");
    const zoneTitle = element("h2");
    const pills = element("div", "zone-pills");
    const pillTanks = element("span", "pill");
    const pillRefill = element("span", "pill run");
    pillRefill.hidden = true;
    const pillAlarm = element("span", "pill high");
    pillAlarm.hidden = true;
    const pillShared = element("span", "pill high");
    pillShared.hidden = true;
    pills.append(pillTanks, pillRefill, pillAlarm, pillShared);
    zoneHead.append(zoneTitle, pills);
    shell.append(zoneHead);

    const notice = element("div", "notice");
    notice.hidden = true;
    shell.append(notice);

    const meta = element("p", "zone-meta");
    shell.append(meta);

    this._thr = this._buildThresholds();
    shell.append(this._thr.details);

    const grid = element("div", "tanks");
    shell.append(grid);

    this._refs = { zoneTitle, pillTanks, pillRefill, pillAlarm, pillShared, notice, meta, grid };
    this._slots = this._config.tanks.map((tank) => this._newTank(tank, grid));
    this._update();
  }

  _buildThresholds() {
    const zoneName = this._config.zone_name;
    const details = element("details", "zone-thresholds");
    const summary = element("summary");
    summary.setAttribute("aria-label", "共用門檻，展開或收折");
    const summaryLabel = element("span", "summary-label");
    setText(summaryLabel, "共用門檻");
    const makeSummaryChip = (key) => {
      const chip = element("span", "chip");
      const chipKey = element("span", "chip-k");
      setText(chipKey, key);
      const chipValue = element("span");
      setText(chipValue, "—");
      chip.append(chipKey, chipValue);
      return { chip, chipValue };
    };
    const chipRefill = makeSummaryChip("補水");
    const chipAlarmLo = makeSummaryChip("低告警");
    const chipAlarmHi = makeSummaryChip("高告警");
    const caret = element("span", "caret");
    caret.setAttribute("aria-hidden", "true");
    setText(caret, "▾");
    summary.append(summaryLabel, chipRefill.chip, chipAlarmLo.chip, chipAlarmHi.chip, caret);

    const panel = element("div", "zone-thresholds-panel");
    const gauges = {};
    const pills = {};
    for (const group of GAUGE_GROUPS) {
      const section = element("section", "tg-group");
      section.dataset.group = group.key;
      const heading = element("h3");
      setText(heading, group.title);
      const pill = element("span", "dirty-pill");
      setText(pill, "未儲存");
      pill.hidden = true;
      heading.append(pill);

      const wrap = element("div", "gauge-wrap");
      wrap.dataset.gauge = group.key;
      const band = element("div", "gauge");
      band.setAttribute("aria-hidden", "true");
      wrap.append(band);

      const chips = {};
      const grips = {};
      for (const { side, label, draftKey, unit } of group.sides) {
        const chip = element("span", "gchip");
        chip.dataset.chip = `${group.key}:${side}`;
        chip.setAttribute("aria-hidden", "true");
        setText(chip, "—");
        wrap.append(chip);
        chips[side] = { node: chip, unit };
        // Grip contract (old card): div role=slider, never <button>.
        const grip = element("div", "grip");
        grip.dataset.grip = `${group.key}:${side}`;
        grip.setAttribute("role", "slider");
        grip.setAttribute("tabindex", "-1");
        grip.setAttribute("aria-disabled", "true");
        grip.setAttribute("aria-label", `${zoneName} · ${label}`);
        grip.setAttribute("aria-valuemin", "0");
        grip.setAttribute("aria-valuemax", "0");
        grip.setAttribute("aria-valuenow", "0");
        grip.setAttribute("aria-orientation", "horizontal");
        wrap.append(grip);
        grips[side] = { node: grip, draftKey };
        this._attachGaugeGestures(group.key, side, draftKey, grip, chip, band);
      }

      const edgeMin = element("span", "g-edge");
      setText(edgeMin, "0");
      const edgeMax = element("span", "g-edge max");
      wrap.append(edgeMin, edgeMax);

      const legend = element("p", "zone-legend");
      const caption = element("span");
      setText(caption, "色帶：");
      legend.append(caption);
      for (const [dot, label] of group.legend) {
        const marker = element("i", dot);
        marker.setAttribute("aria-hidden", "true");
        const span = element("span");
        setText(span, label);
        legend.append(marker, span);
      }

      section.append(heading, wrap, legend);
      panel.append(section);
      gauges[group.key] = { band, chips, grips, edgeMax };
      pills[group.key] = pill;
    }

    const help = element("p", "zone-thresholds-help");
    setText(
      help,
      "門檻實體是單一真相來源：拖曳或鍵盤調整只改草稿，按「儲存門檻」才寫入實體並讀回確認。" +
        "告警方向僅在綁定實體時可編輯；實體無法讀取時握把停用。",
    );

    const actions = element("div", "zone-thresholds-actions");
    const notice = element("span", "zone-thresholds-notice");
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");
    const cancel = element("button");
    cancel.type = "button";
    setText(cancel, "取消修改");
    const save = element("button", "save");
    save.type = "button";
    setText(save, "儲存門檻");
    cancel.addEventListener("click", () => this._cancelThresholdDraft());
    save.addEventListener("click", () => void this._saveThresholds());
    actions.append(notice, cancel, save);
    panel.append(help, actions);
    details.append(summary, panel);

    return {
      details, summaryLabel, gauges, pills,
      chipRefill: chipRefill.chipValue,
      chipAlarmLo: chipAlarmLo.chipValue,
      chipAlarmHi: chipAlarmHi.chipValue,
      notice, cancel, save,
    };
  }

  _newTank(tank, grid) {
    const host = element("article", "tank");
    host.dataset.tankId = tank.id;

    const top = element("header", "tank-top");
    const drop = element("span", "dropicon");
    drop.innerHTML = DROP_SVG; // static constant — safe
    const titleBox = element("div", "tank-title");
    const title = element("h3");
    const note = element("p", "dim note");
    note.hidden = true;
    titleBox.append(title, note);
    const pillWrap = element("div", "tank-pills");
    const pillRun = element("span", "pill run");
    pillRun.textContent = "補水中";
    pillRun.hidden = true;
    const pillAlarm = element("span", "pill high");
    pillAlarm.textContent = "告警中";
    pillAlarm.hidden = true;
    pillWrap.append(pillRun, pillAlarm);
    top.append(drop, titleBox, pillWrap);
    host.append(top);

    const readout = element("div", "readout");
    // Glass-cylinder gauge (old proposal B). Layer order inside the vessel:
    // vclip (cylinder clip) holds water and its surface; sheen, rim and the
    // pour stream sit above the clip; threshold markers are appended after.
    // `.ripple` stays the surface element so its animation contract holds.
    const vessel = element("span", "vessel");
    vessel.setAttribute("role", "meter");
    vessel.setAttribute("aria-valuemin", "0");
    const vclip = element("span", "vclip");
    const water = element("span", "water");
    const ripple = element("span", "ripple");
    ripple.append(
      element("span", "vortex"),
      element("span", "sr"),
      element("span", "sr s2"),
    );
    water.append(element("span", "bub b1"), element("span", "bub b2"), ripple);
    vclip.append(water);
    vessel.append(vclip, element("span", "sheen"), element("span", "stream"), element("span", "rim"));
    const markers = ["low", "high"].map((kind) => {
      const line = element("span", `vessel-marker ${kind}`);
      line.setAttribute("aria-hidden", "true");
      const connector = element("span", `marker-connector ${kind}`);
      connector.setAttribute("aria-hidden", "true");
      const label = element("span", `marker-label ${kind}`);
      label.setAttribute("aria-hidden", "true");
      vessel.append(line, connector, label);
      return { kind, line, connector, label };
    });
    const reading = element("button", "reading");
    reading.type = "button";
    const value = element("span", "value");
    const unit = element("small");
    unit.textContent = " m";
    const relation = element("span", "relation");
    reading.append(value, unit, relation);
    reading.addEventListener("click", () => this._moreInfo(tank.level));
    readout.append(vessel, reading);
    host.append(readout);

    const switchLines = element("p", "switch-lines");
    host.append(switchLines);
    grid.append(host);

    return {
      host, title, note, pillRun, pillAlarm,
      vessel, water, markers, value, unit, relation, switchLines,
    };
  }

  // ---- targeted updates (every hass push) ---------------------------------

  _update() {
    if (!this._built || !this._config || !this._hass) return;
    const shell = this._shell;
    const refs = this._refs;
    const config = this._config;
    const states = this._hass.states ?? {};

    shell.toggleAttribute("data-dark", this._hass.themes?.darkMode === true);
    setText(refs.zoneTitle, config.zone_name);

    const views = config.tanks.map((tank) => resolveTankView(config, tank, states));
    const summary = summarizeZone(config, views, states);

    setText(refs.pillTanks, `${summary.tankCount} 桶`);
    refs.pillRefill.hidden = summary.refilling === 0;
    setText(refs.pillRefill, `補水中 ${summary.refilling}`);
    refs.pillAlarm.hidden = summary.alarming === 0;
    setText(refs.pillAlarm, `告警中 ${summary.alarming}`);
    refs.pillShared.hidden = !summary.sharedAlarmOn;
    setText(refs.pillShared, "共用告警中");

    this._updateNotice();
    setText(refs.meta, this._metaText(summary));
    views.forEach((view, index) => this._paintTank(this._slots[index], view));
    this._paintThresholds();
  }

  _updateNotice() {
    const notice = this._refs.notice;
    const problems = this._errors;
    if (problems.length) {
      notice.hidden = false;
      notice.innerHTML =
        `<strong>卡片設定有問題（${problems.length}）：</strong>` +
        `<ul>${problems.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`;
    } else if (!this._config.tanks.length) {
      notice.hidden = false;
      notice.innerHTML =
        "尚未設定水桶：在卡片設定的 <code>tanks</code> 加入水桶（<code>name</code>、" +
        "<code>level</code> 必填），按「儲存」後顯示。";
    } else {
      notice.hidden = true;
      notice.innerHTML = "";
    }
  }

  _metaText(summary) {
    const parts = [];
    const pair = (label, low, high) => {
      if (Number.isFinite(low) && Number.isFinite(high)) {
        parts.push(`${label}：下 ${fmtBadge(low)} m ・ 上 ${fmtBadge(high)} m`);
      }
    };
    pair("補水門檻", summary.refillLow, summary.refillHigh);
    pair("告警門檻", summary.alarmLow, summary.alarmHigh);
    if (summary.sharedAlarm !== null) {
      parts.push(`共用告警開關：${switchLabel(summary.sharedAlarm)}`);
    }
    return parts.length ? parts.join("｜") : "門檻與共用開關尚未綁定（見 README 設定說明）";
  }

  // Per-tank paint — ported update logic from the old card's helpers:
  // marker positions/badges, water color classes, dry/running/alarm states,
  // aria attributes and the switch-state line.
  _paintTank(slot, view) {
    setText(slot.title, view.name);
    slot.note.hidden = !view.note;
    setText(slot.note, view.note);
    slot.pillRun.hidden = !view.refillOn;
    slot.pillAlarm.hidden = !view.alarmOn;

    const vessel = slot.vessel;
    vessel.style.setProperty("--level", `${view.percent}%`);
    slot.water.style.height = `${view.percent}%`;
    slot.water.classList.toggle("full", view.full);
    slot.water.classList.toggle("alert", view.alert);
    slot.water.classList.toggle("running", view.waterRunning);
    vessel.classList.toggle("alert", view.alert);
    vessel.classList.toggle("running", view.waterRunning);
    vessel.classList.toggle("alarm", view.alarmOn);
    vessel.classList.toggle("dry", view.dry);
    slot.host.classList.toggle("refilling", view.refillOn);

    vessel.setAttribute("aria-valuemax", String(view.scaleMax));
    vessel.setAttribute("aria-valuenow", String(Number(view.clamped.toFixed(2))));
    vessel.setAttribute("aria-label", `${view.name}，${scaleText(view.scaleMax)}`);

    // Markers show only when the level is measurable (old card contract).
    const descriptions = [];
    slot.markers.forEach((markerSlot, index) => {
      const marker = view.markers[index];
      const shown = view.measurable && marker;
      markerSlot.line.hidden = markerSlot.connector.hidden = markerSlot.label.hidden = !shown;
      if (!shown) return;
      // Only the badge is displaced to avoid overlap; the line stays calibrated.
      vessel.style.setProperty(
        `--${markerSlot.kind}-mark`,
        `${(marker.value / view.scaleMax) * 100}%`,
      );
      const badge = fmtBadge(marker.value);
      markerSlot.label.dataset.valueLength = String(badge.length);
      setText(markerSlot.label, `${markerSlot.kind === "low" ? "下" : "上"} ${badge}`);
      markerSlot.label.title = `${marker.caption} ${marker.value} m`;
      descriptions.push(markerSlot.label.title);
    });
    vessel.toggleAttribute("data-both-markers", descriptions.length === 2);
    if (descriptions.length) vessel.setAttribute("aria-description", descriptions.join("，"));
    else vessel.removeAttribute("aria-description");

    setText(slot.value, view.measurable ? fmtBadge(view.level) : "--");
    slot.unit.hidden = !view.measurable;
    setText(slot.relation, view.relation.text);
    if (view.relation.tone) slot.relation.dataset.tone = view.relation.tone;
    else delete slot.relation.dataset.tone;

    setText(
      slot.switchLines,
      `補水開關：${switchLabel(view.refillSwitch)} ・ 告警開關：${switchLabel(view.alarmSwitch)}`,
    );
  }

  // ---- Phase 2: threshold gauge paint + gestures ---------------------------

  _thresholdContext() {
    const states = this._hass?.states ?? {};
    const view = thresholdView(this._config, states);
    const changes = thresholdSavePlan(this._config, view, this._thrDraft);
    const serviceReady =
      typeof this._hass?.callService === "function" && this._hass.connected !== false;
    return { view, changes, serviceReady };
  }

  _paintThresholds() {
    const thr = this._thr;
    if (!thr || !this._config) return;
    const { view, changes, serviceReady } = this._thresholdContext();
    const max = gaugeMaxFor(this._config);
    const dirtySides = new Set(changes.map((c) => c.side));

    setText(thr.summaryLabel, changes.length ? "共用門檻（草稿）" : "共用門檻");

    const summaryText = (loKey, hiKey, loBound, hiBound) => {
      if (!loBound && !hiBound) return "未綁定";
      const fmt = (v) => (v === null ? "—" : gaugeChipValue(v));
      return `${fmt(gaugeDisplayValue(view, this._thrDraft, loKey))}–${fmt(gaugeDisplayValue(view, this._thrDraft, hiKey))}`;
    };
    setText(thr.chipRefill, summaryText("refillLo", "refillHi", view.bound.refillLo, view.bound.refillHi));
    setText(thr.chipAlarmLo, this._alarmChipText("alarmLo", view));
    setText(thr.chipAlarmHi, this._alarmChipText("alarmHi", view));

    for (const group of GAUGE_GROUPS) {
      const gauge = thr.gauges[group.key];
      const values = {};
      for (const { side, draftKey } of group.sides) values[side] = gaugeDisplayValue(view, this._thrDraft, draftKey);
      const bound = {};
      const readable = {};
      for (const { side, draftKey } of group.sides) {
        bound[side] = view.bound[draftKey];
        readable[side] = view.readable[draftKey];
      }

      const loPct = gaugePct(values.lo, max);
      const hiPct = gaugePct(values.hi, max);
      const danger = "color-mix(in srgb,var(--band-danger) var(--band-a),transparent)";
      const middle = group.key === "refill"
        ? "color-mix(in srgb,var(--band-hold) var(--band-a2),transparent)"
        : "color-mix(in srgb,var(--band-safe) var(--band-a),transparent)";
      gauge.band.style.background =
        `linear-gradient(90deg,${danger} 0%,${danger} ${loPct}%,` +
        `${middle} ${loPct}%,${middle} ${hiPct}%,${danger} ${hiPct}%,${danger} 100%)`;
      setText(gauge.edgeMax, `${max}m`);

      const equal =
        Number.isFinite(values.lo) && Number.isFinite(values.hi) && values.lo === values.hi;
      for (const { side, draftKey, unit } of group.sides) {
        const value = values[side];
        const active = bound[side] && readable[side] && !this._thrBusy;
        const pct = gaugePct(value, max);
        const grip = gauge.grips[side].node;
        grip.style.left = `${pct}%`;
        grip.setAttribute("aria-valuemax", String(max));
        grip.setAttribute("aria-valuenow", String(Number.isFinite(value) ? value : 0));
        grip.setAttribute(
          "aria-valuetext",
          !bound[side] ? "未綁定" : value === null ? "無法取得" : `${gaugeChipValue(value)} m`,
        );
        grip.setAttribute("aria-disabled", active ? "false" : "true");
        grip.setAttribute("tabindex", active ? "0" : "-1");
        grip.classList.toggle("draggable", active);
        grip.classList.toggle("unset", !bound[side] || value === null);

        const chip = gauge.chips[side].node;
        chip.style.setProperty("--chip-shift", pct < 12 ? "0%" : pct > 88 ? "-100%" : "-50%");
        chip.style.left = equal ? `calc(${pct}% ${side === "lo" ? "-" : "+"} 34px)` : `${pct}%`;
        chip.classList.toggle("unset", !bound[side] || value === null);
        setText(
          chip,
          !bound[side] ? "未綁定"
            : value === null ? "無法取得"
            : `${gaugeChipValue(value)} ${unit}`,
        );
      }

      thr.pills[group.key].hidden = !group.sides.some(({ draftKey }) => dirtySides.has(draftKey));
    }

    setText(thr.notice, this._thrNotice);
    thr.save.disabled = this._thrBusy || !changes.length || !serviceReady;
    thr.cancel.disabled = this._thrBusy || !this._thrDraft;
  }

  _alarmChipText(draftKey, view) {
    if (!view.bound[draftKey]) return "未綁定";
    const value = gaugeDisplayValue(view, this._thrDraft, draftKey);
    return value === null ? "無法取得" : gaugeChipValue(value);
  }

  _setGaugeDraft(groupKey, side, draftKey, raw) {
    if (this._thrBusy || !this._config) return;
    const { view } = this._thresholdContext();
    const group = GAUGE_GROUPS.find((g) => g.key === groupKey);
    const otherSide = group.sides.find((s) => s.side !== side);
    const other = gaugeDisplayValue(view, this._thrDraft, otherSide.draftKey);
    const max = gaugeMaxFor(this._config);
    const value = draftValueFor(side, raw, max, other, gaugeOnGrid(max));
    this._thrDraft = { ...(this._thrDraft ?? {}), [draftKey]: value };
    this._paintThresholds();
  }

  // Gesture layer ported from the old card (#attachGaugeGestures): pointer
  // capture + focus + chip.live while dragging; drag maps clientX over the
  // band rect to a ratio of the zone max. Zero writes during interaction.
  _attachGaugeGestures(groupKey, side, draftKey, grip, chip, band) {
    grip.addEventListener("pointerdown", (event) => {
      if (this._thrBusy || grip.getAttribute("aria-disabled") === "true") return;
      event.preventDefault();
      this._gaugeDrag = { grip, chip, band, groupKey, side, draftKey };
      try { grip.setPointerCapture(event.pointerId); } catch { /* synthetic pointer */ }
      grip.focus({ preventScroll: true });
      chip.classList.add("live");
      this._dragGaugeTo(event);
    });
    grip.addEventListener("pointermove", (event) => {
      if (this._gaugeDrag?.grip !== grip) return;
      event.preventDefault();
      this._dragGaugeTo(event);
    });
    const end = (event) => {
      if (this._gaugeDrag?.grip !== grip) return;
      chip.classList.remove("live");
      try { grip.releasePointerCapture(event.pointerId); } catch { /* already released */ }
      this._gaugeDrag = null;
    };
    grip.addEventListener("pointerup", end);
    grip.addEventListener("pointercancel", end);
    grip.addEventListener("keydown", (event) => this._keyGauge(groupKey, side, draftKey, grip, event));
  }

  _dragGaugeTo(event) {
    const drag = this._gaugeDrag;
    if (!drag) return;
    if (!drag.grip.isConnected) { this._gaugeDrag = null; return; }
    const rect = drag.band.getBoundingClientRect();
    if (!rect.width) return;
    const max = gaugeMaxFor(this._config);
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    this._setGaugeDraft(drag.groupKey, drag.side, drag.draftKey, ratio * max);
  }

  // Keyboard contract ported from the old card (#keyGauge): arrows ±0.05 m,
  // PageUp/Down ±0.5 m, Home 0, End max — all draft-only.
  _keyGauge(groupKey, side, draftKey, grip, event) {
    if (this._thrBusy || grip.getAttribute("aria-disabled") === "true") return;
    const { view } = this._thresholdContext();
    const max = gaugeMaxFor(this._config);
    const current = gaugeDisplayValue(view, this._thrDraft, draftKey);
    const base = Number.isFinite(current) ? current : 0;
    let next = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = base + 0.05;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = base - 0.05;
    else if (event.key === "PageUp") next = base + 0.5;
    else if (event.key === "PageDown") next = base - 0.5;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = max;
    else return;
    event.preventDefault();
    this._setGaugeDraft(groupKey, side, draftKey, next);
  }

  _cancelThresholdDraft() {
    if (this._thrBusy) return;
    this._thrDraft = null;
    this._thrNotice = "";
    this._paintThresholds();
  }

  // Save flow (frozen decision #3): write each changed entity with its own
  // service, then poll hass.states until every write reads back within the
  // entity's step tolerance. Success clears the draft; timeout/failure
  // keeps the draft and says so honestly (never claims unconfirmed success).
  async _saveThresholds() {
    if (this._thrBusy) return;
    const config = this._config;
    const { view, serviceReady } = this._thresholdContext();
    const plan = thresholdSavePlan(config, view, this._thrDraft);
    if (!plan.length) return;
    if (!serviceReady) {
      this._thrNotice = "無法連線 Home Assistant，未寫入任何門檻。";
      this._paintThresholds();
      return;
    }
    this._thrBusy = true;
    this._thrNotice = "正在寫入門檻並讀回確認…";
    this._paintThresholds();
    const states = () => this._hass?.states ?? {};
    try {
      for (const item of plan) {
        await this._hass.callService(item.domain, item.service, {
          entity_id: item.entityId,
          value: item.value,
        });
      }
      const deadline = Date.now() + 4000;
      let confirmed = false;
      while (Date.now() < deadline) {
        const now = thresholdView(config, states());
        confirmed = plan.every((item) => {
          const live = now[item.side];
          return live !== null && Math.abs(live - item.value) <= readbackTolerance(states(), item.entityId);
        });
        if (confirmed) break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (config !== this._config) return; // config changed mid-flight — stale
      if (confirmed) {
        this._thrDraft = null;
        this._thrNotice = "已儲存並讀回確認。";
      } else {
        this._thrNotice = "讀回超時：無法確認門檻已套用，請核對實體狀態後重試。";
      }
    } catch {
      if (config !== this._config) return;
      this._thrNotice = "寫入失敗：無法確認門檻已套用，請核對實體狀態後重試。";
    } finally {
      if (config === this._config) {
        this._thrBusy = false;
        this._paintThresholds();
      }
    }
  }

  _moreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", {
      bubbles: true,
      composed: true,
      detail: { entityId },
    }));
  }
}
