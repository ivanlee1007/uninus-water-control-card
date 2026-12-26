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
import { EDITOR_TAG } from "./editor.js";
import {
  buildRuleTemplate,
  detectEngine,
  fmtEpochTime,
  matchEngine,
} from "./engine.js";
import {
  MODE,
  MODE_LABEL,
  canOperate,
  commandServiceCall,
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
  modeToggleCall,
  resolveMode,
  tankCommands,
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

const CMD_ICON_SVG = {
  "refill-on": '<svg class="cmd-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m8 5 11 7-11 7Z"/></svg>',
  "refill-off": '<svg class="cmd-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>',
  "alarm-off": '<svg class="cmd-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>',
};


const VERSION = typeof __CARD_VERSION__ !== "undefined" ? __CARD_VERSION__ : "dev";

// Phase 3 timing contracts.
const CMD_TIMEOUT_MS = 4000;   // observed-state confirmation window
const ARM_MS = 5000;           // two-step arm window for refill START
const POLL_MS = 100;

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
  // v1.1.0: the visual config editor (src/editor.js) registers its element
  // at bundle load; getConfigElement hands it to the Lovelace dialog. The
  // registration check guards the family pitfall (rules-card v0.19.1): an
  // UNREGISTERED editor element stalls the picker's add flow, so a missing
  // registration degrades to null = the YAML editor fallback.
  static getConfigElement() {
    return typeof customElements !== "undefined" && customElements.get(EDITOR_TAG)
      ? document.createElement(EDITOR_TAG)
      : null;
  }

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
    // Phase 3 state (manual buttons + mode).
    this._mode = null;          // resolved mode label cache for paint
    this._modeFlight = null;    // {target} while the mode toggle is in flight
    this._cmdFlights = new Map(); // tankId -> action (busy lock)
    this._cmdNotice = new Map();  // tankId -> {text, tone}
    this._armed = null;         // {tankId, action, timer} two-step arm
    this._modeConfirm = null;   // dialog open state
    // Phase 4 state (engine fingerprint layer — display only).
    this._engine = null;        // matchEngine view (null = no engine)
    this._tplOpen = false;      // rule-template dialog open state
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
    this._disarm();
    this._modeFlight = null;
    this._cmdFlights = new Map();
    this._cmdNotice = new Map();
    this._closeModeConfirm(false);
    this._closeTemplate();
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
    // v1.4.0: subtitle line under the title (optional, user-editable).
    const subtitle = element("p", "zone-subtitle");
    subtitle.hidden = true;
    const titleBox = element("div", "zone-titles");
    titleBox.append(zoneTitle, subtitle);
    const pills = element("div", "zone-pills");
    const pillTanks = element("span", "pill");
    const pillRefill = element("span", "pill run");
    pillRefill.hidden = true;
    const pillAlarm = element("span", "pill high");
    pillAlarm.hidden = true;
    const pillShared = element("span", "pill high");
    pillShared.hidden = true;
    pills.append(pillTanks, pillRefill, pillAlarm, pillShared);
    zoneHead.append(titleBox, pills);
    shell.append(zoneHead);

    // Phase 3: mode pill row (button when auto_master is bound, static
    // manual label when unbound) + honest confirmation dialog for the
    // auto→manual switch (shade-card precedent: turn_off confirms first,
    // turn_on is immediate).
    // v1.2.0: the mode pill joins the zone-pills cluster (top right, next to
    // the status pills, same metrics); the old standalone row now carries only
    // the honest mode-status sentence and hides itself while empty.
    const modePill = element("button", "mode-pill");
    modePill.type = "button";
    const modeStatus = element("span", "mode-status");
    modePill.addEventListener("click", () => this._onModePillClick());
    const modeRow = element("div", "mode-row");
    modeRow.hidden = true;
    modeRow.append(modeStatus);
    shell.append(modeRow);
    pills.insertBefore(modePill, pills.firstChild);
    const confirm = this._buildModeConfirm();
    shell.append(confirm.overlay);

    // Phase 4: engine status row (visible ONLY when engine sensors are
    // detected — silent degradation to pure display otherwise) + the
    // rule-template button (generated from the card config itself).
    const engineRow = element("div", "engine-row");
    engineRow.hidden = true;
    const engineChips = element("span", "engine-chips");
    const tplBtn = element("button", "tpl-btn");
    tplBtn.type = "button";
    setText(tplBtn, "規則模板");
    tplBtn.hidden = true;
    tplBtn.addEventListener("click", () => this._openTemplate());
    engineRow.append(engineChips, tplBtn);
    shell.append(engineRow);
    const tpl = this._buildTemplateDialog();

    const notice = element("div", "notice");
    notice.hidden = true;
    shell.append(notice);

    this._thr = this._buildThresholds();
    shell.append(this._thr.details);

    const grid = element("div", "tanks");
    shell.append(grid);

    shell.append(tpl.overlay);
    this._tplJson = buildRuleTemplate(this._config);
    tplBtn.hidden = !this._tplJson;
    this._refs = {
      zoneTitle, subtitle, pillTanks, pillRefill, pillAlarm, pillShared, notice, grid,
      modePill, modeStatus, modeRow, engineRow, engineChips, tplBtn,
      tplOverlay: tpl.overlay, area: tpl.area, copyBtn: tpl.copyBtn,
      tplNotice: this._tplNotice, ...confirm,
    };
    this._slots = this._config.tanks.map((tank) => this._newTank(tank, grid));
    this._update();
  }

  // Confirmation dialog for switching auto→manual. Ported from the
  // shade-card overlay pattern (backdrop + dialog + scope note).
  _buildModeConfirm() {
    const overlay = element("div", "confirm-overlay");
    overlay.hidden = true;
    const backdrop = element("div", "confirm-backdrop");
    const dialog = element("div", "confirm-dialog");
    dialog.setAttribute("role", "alertdialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", "切換為手動模式確認");
    const title = element("h3");
    setText(title, "切換為手動模式？");
    const body = element("p");
    setText(
      body,
      "引擎將停止新的自動派工，共用告警需求凍結在當前狀態" +
        "（既有告警輸出維持原狀，直到成員解除）。引擎先前啟動、尚未結束的補水" +
        "仍受運轉上限保護；但切換後由卡片啟動的補水沒有運轉上限——請自行留意。",
    );
    const scope = element("p", "scope");
    const cancel = element("button");
    cancel.type = "button";
    setText(cancel, "取消");
    const ok = element("button", "confirm-manual");
    ok.type = "button";
    setText(ok, "確認切換");
    const actions = element("div", "confirm-actions");
    actions.append(cancel, ok);
    dialog.append(title, body, scope, actions);
    overlay.append(backdrop, dialog);
    backdrop.addEventListener("click", () => this._closeModeConfirm(false));
    cancel.addEventListener("click", () => this._closeModeConfirm(false));
    ok.addEventListener("click", () => this._closeModeConfirm(true));
    return { overlay, dialog, scope, okBtn: ok, cancelBtn: cancel };
  }

  _openModeConfirm() {
    const entityId = this._config?.auto_master_switch;
    if (!entityId) return;
    setText(this._refs.scope, `自動模式開關：${entityId}`);
    this._modeConfirm = true;
    this._refs.overlay.hidden = false;
    this._refs.okBtn?.focus?.();
  }

  _closeModeConfirm(commit) {
    const was = this._modeConfirm;
    this._modeConfirm = null;
    if (this._refs?.overlay) this._refs.overlay.hidden = true;
    if (was && commit) void this._runModeCall(MODE.MANUAL);
    else if (was) this._refs.modePill?.focus?.();
  }

  // Mode toggle click: manual→auto is immediate; auto→manual opens the
  // confirmation dialog; unknown mode cannot be toggled (undecidable).
  _onModePillClick() {
    if (this._modeFlight || this._modeConfirm) return;
    if (this._mode === MODE.AUTO) this._openModeConfirm();
    else if (this._mode === MODE.MANUAL) void this._runModeCall(MODE.AUTO);
  }

  async _runModeCall(target) {
    const call = modeToggleCall(this._config, target);
    if (!call) return;
    const states = () => this._hass?.states ?? {};
    const expected = target === MODE.AUTO ? "on" : "off";
    if (typeof this._hass?.callService !== "function" || this._hass.connected === false) {
      this._setModeStatus("無法連線 Home Assistant，未切換模式。", "warn");
      return;
    }
    this._modeFlight = { target };
    this._paintMode();
    this._setModeStatus(target === MODE.AUTO ? "正在切換為自動模式…" : "正在切換為手動模式…");
    try {
      await this._hass.callService(call.domain, call.service, call.data);
      const ok = await this._waitForObserved(call.data.entity_id, expected);
      if (this._modeFlight?.target !== target) return; // superseded by config change
      this._setModeStatus(
        ok
          ? target === MODE.AUTO ? "已切換為自動模式（讀回確認）。" : "已切換為手動模式（讀回確認）。"
          : "已呼叫模式切換，但無法在期限內確認開關狀態，請核對。",
        ok ? "" : "warn",
      );
    } catch {
      if (this._modeFlight?.target !== target) return;
      this._setModeStatus("模式切換失敗：服務呼叫發生錯誤，請核對開關狀態。", "warn");
    } finally {
      if (this._modeFlight?.target === target) this._modeFlight = null;
      this._paintMode();
      this._paintCommands(this._hass?.states ?? {});
    }
  }

  _setModeStatus(text, tone = "") {
    this._modeStatusText = { text, tone };
    if (this._refs?.modeRow) this._refs.modeRow.hidden = !text;
    if (this._refs?.modeStatus) {
      setText(this._refs.modeStatus, text);
      if (tone) this._refs.modeStatus.dataset.tone = tone;
      else delete this._refs.modeStatus.dataset.tone;
    }
    // v1.3.0: transient success/failure toasts self-clear after 6 s so a
    // stale "已切換為…" line can never be misread as the current state;
    // warnings (mode unknown, disconnect) stay until resolved.
    if (this._modeToastTimer) clearTimeout(this._modeToastTimer);
    this._modeToastTimer = null;
    if (text && !tone) {
      this._modeToastTimer = setTimeout(() => {
        this._modeToastTimer = null;
        if (this._modeStatusText && this._modeStatusText.text === text) {
          this._setModeStatus("");
        }
      }, 6000);
    }
  }

  // Poll observed states until entityId reads `expected` (or timeout).
  async _waitForObserved(entityId, expected) {
    const deadline = Date.now() + CMD_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const state = this._hass?.states?.[entityId]?.state;
      if (state === expected) return true;
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    }
    return this._hass?.states?.[entityId]?.state === expected;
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

    // v1.5.0 (design 006): state pills sit inline next to the tank name;
    // the drop icon is gone.
    const top = element("header", "tank-top");
    const titleBox = element("div", "tank-title");
    const title = element("h3");
    const note = element("p", "dim note");
    note.hidden = true;
    const pillWrap = element("div", "tank-pills");
    const pillRun = element("span", "pill run");
    pillRun.textContent = "補水中";
    pillRun.hidden = true;
    const pillAlarm = element("span", "pill high");
    pillAlarm.textContent = "告警中";
    pillAlarm.hidden = true;
    pillWrap.append(pillRun, pillAlarm);
    titleBox.append(title, note, pillWrap);
    top.append(titleBox);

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
    vessel.append(vclip, element("span", "sheen"), element("span", "stream"));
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
    reading.append(value, unit);
    reading.addEventListener("click", () => this._moreInfo(tank.level));

    // v1.5.0 (design 006): chips + switch-state row replace the old
    // relation tail text and the switch-lines paragraph.
    // v1.5.3 (design fidelity): one wrapping meta row — level/scale chips
    // plus refill/alarm switch states side by side (mock density).
    const chips = element("p", "chips");
    const chipLevel = element("span", "chip");
    const chipScale = element("span", "chip");
    const swRefill = element("span", "sw");
    const swAlarm = element("span", "sw");
    chips.append(chipLevel, chipScale, swRefill, swAlarm);

    // Phase 4: per-tank engine badge row (engine-hit info only — the water
    // animation keys off observed switch states, never off these).
    const engineLine = element("p", "engine-line");
    engineLine.hidden = true;

    // Phase 3: manual command row (per-tank switches; MODE is per-card).
    // Buttons are always built for bound switches; paint decides enabled /
    // hidden / armed state. START (refill-on) is two-step confirm: the card
    // has no engine max-runtime protection for runs it starts itself.
    const cmds = element("div", "cmd-row");
    const status = element("p", "cmd-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const mkBtn = (key, label, cls) => {
      const btn = element("button", `cmd-btn ${cls}`);
      btn.type = "button";
      btn.dataset.cmd = key;
      btn.hidden = true;
      btn.innerHTML = CMD_ICON_SVG[key]; // static constant — safe
      const span = element("span");
      span.textContent = label;
      btn.append(span);
      btn.addEventListener("click", () => this._onCommandClick(tank.id, key));
      cmds.append(btn);
      return btn;
    };
    const buttons = {
      refillOn: mkBtn("refill-on", "啟動", "cmd-start"),
      refillOff: mkBtn("refill-off", "停止", "cmd-stop"),
      alarmOff: mkBtn("alarm-off", "解除警報", "cmd-stop cmd-alarm"),
    };
    cmds.hidden = true;
    // v1.5.0 (design 006): vessel column + info column body.
    const body = element("div", "tank-body");
    const vesselCol = element("div", "vessel-col");
    vesselCol.append(vessel);
    const info = element("div", "tank-info");
    info.append(top, reading, chips, engineLine, cmds, status);
    body.append(vesselCol, info);
    host.append(body);
    grid.append(host);

    return {
      host, title, note, pillRun, pillAlarm,
      vessel, water, markers, value, unit,
      chipLevel, chipScale, swRefill, swAlarm,
      cmds, buttons, status, engineLine, tank,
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

    setText(refs.subtitle, this._config.subtitle || "");
    refs.subtitle.hidden = !this._config.subtitle;
    setText(refs.pillTanks, `${summary.tankCount} 桶`);
    refs.pillRefill.hidden = summary.refilling === 0;
    setText(refs.pillRefill, `補水中 ${summary.refilling}`);
    refs.pillAlarm.hidden = summary.alarming === 0;
    setText(refs.pillAlarm, `告警中 ${summary.alarming}`);
    refs.pillShared.hidden = !summary.sharedAlarmOn;
    setText(refs.pillShared, "共用告警中");

    this._updateNotice();
    views.forEach((view, index) => this._paintTank(this._slots[index], view));
    this._paintThresholds();
    this._paintMode(states);
    this._paintCommands(states);
    this._paintEngine(states);
  }

  // ---- Phase 4: engine fingerprint paint (display only) -------------------

  _paintEngine(states) {
    const refs = this._refs;
    if (!refs) return;
    const engine = matchEngine(this._config, detectEngine(states));
    this._engine = engine.present ? engine : null;
    refs.engineRow.hidden = !engine.present;
    if (!engine.present) {
      for (const slot of this._slots) {
        slot.engineLine.hidden = true;
        setText(slot.engineLine, "");
      }
      return;
    }
    // Zone chips: D5, groups, faults, shared demand (armed/gated).
    const chips = [];
    if (engine.d5 === false) chips.push({ text: "引擎暫停（D5 關）", tone: "warn" });
    // should_poll sensors (~30 s self-heal): never claim real-time.
    chips.push({ text: `規則群組 ${engine.groups}・約 30 秒更新`, tone: "" });
    if (engine.faultCount > 0) chips.push({ text: `故障 ${engine.faultCount}`, tone: "warn" });
    if (engine.shared) {
      const s = engine.shared;
      chips.push({
        text: `共用需求 ${s.on ? "開" : "關"}${s.gated ? "・凍結" : s.armed ? "・已武裝" : "・未武裝"}`,
        tone: s.gated ? "warn" : "",
      });
    }
    refs.engineChips.innerHTML = "";
    for (const c of chips) {
      const chip = element("span", `engine-chip${c.tone === "warn" ? " warn" : ""}`);
      setText(chip, c.text);
      refs.engineChips.append(chip);
    }
    // Per-tank badges.
    for (const slot of this._slots) {
      const info = engine.tanks[slot.tank.id];
      if (!info || !info.ruleCount) {
        slot.engineLine.hidden = true;
        setText(slot.engineLine, "");
        continue;
      }
      const parts = [`引擎 ${info.matchedCount}/${info.ruleCount} 規則命中`];
      if (info.lastFired !== null) {
        const t = fmtEpochTime(info.lastFired);
        if (t) parts.push(`最後觸發 ${t}`);
      }
      if (info.firedCount > 0) parts.push(`累計 ${info.firedCount} 次`);
      if (info.faults.length) parts.push(`故障 ${info.faults.length}`);
      parts.push("（引擎記錄僅證明規則觸發）");
      setText(slot.engineLine, parts.join(" ・ "));
      slot.engineLine.hidden = false;
    }
  }

  // ---- Phase 4: rule-template dialog --------------------------------------

  _buildTemplateDialog() {
    const overlay = element("div", "confirm-overlay tpl-overlay");
    overlay.hidden = true;
    const backdrop = element("div", "confirm-backdrop");
    const dialog = element("div", "confirm-dialog tpl-dialog");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", "規則模板");
    const title = element("h3");
    setText(title, "規則模板（每區一個規則群組）");
    const help = element("p");
    setText(
      help,
      "規則直接參照本卡片綁定的同一批實體（門檻實體是單一真相來源）。" +
        "使用方式：複製下方 JSON → 規則引擎卡「資料」分頁的匯入區貼上 → 預覽匯入。" +
        "匯入後請將新群組的自動控制開關綁定到本卡片設定的 auto_master_switch。",
    );
    const area = element("textarea");
    area.readOnly = true;
    area.spellcheck = false;
    area.setAttribute("aria-label", "規則模板 JSON");
    const actions = element("div", "confirm-actions");
    const copy = element("button", "tpl-copy");
    copy.type = "button";
    setText(copy, "複製 JSON");
    const close = element("button");
    close.type = "button";
    setText(close, "關閉");
    const notice = element("span", "tpl-notice");
    notice.setAttribute("role", "status");
    this._tplNotice = notice;
    copy.addEventListener("click", () => this._copyTemplate(notice));
    close.addEventListener("click", () => this._closeTemplate());
    backdrop.addEventListener("click", () => this._closeTemplate());
    actions.append(notice, copy, close);
    dialog.append(title, help, area, actions);
    overlay.append(backdrop, dialog);
    return { overlay, area, copyBtn: copy };
  }

  _openTemplate() {
    if (!this._tplJson || !this._refs?.area) return;
    this._tplOpen = true;
    setText(this._refs.area, JSON.stringify(this._tplJson, null, 2));
    setText(this._refs.tplNotice, "");
    delete this._refs.tplNotice.dataset.tone;
    // NOTE: _refs.overlay is the MODE-CONFIRM overlay; the template dialog
    // has its own ref (tplOverlay) — mixing them up opens the wrong dialog.
    this._refs.tplOverlay.hidden = false;
    this._refs.copyBtn?.focus?.();
  }

  _closeTemplate() {
    this._tplOpen = false;
    if (this._refs?.tplOverlay) this._refs.tplOverlay.hidden = true;
  }

  async _copyTemplate(notice) {
    const text = this._refs?.area?.value ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setText(notice, "已複製。");
    } catch {
      // Clipboard API unavailable (http contexts / permissions): select the
      // text so Ctrl+C still works — honest fallback, no fake success.
      this._refs.area.focus();
      this._refs.area.select();
      setText(notice, "無法自動複製——已全選，請按 Ctrl+C。", "warn");
      notice.dataset.tone = "warn";
    }
  }

  // ---- Phase 3: mode pill + manual command paint ---------------------------

  _serviceReady() {
    return typeof this._hass?.callService === "function" && this._hass.connected !== false;
  }

  _paintMode(states = this._hass?.states ?? {}) {
    const refs = this._refs;
    if (!refs) return;
    const mode = resolveMode(this._config, states);
    this._mode = mode;
    const bound = Boolean(this._config.auto_master_switch);
    const pill = refs.modePill;
    setText(pill, this._modeFlight
      ? (this._modeFlight.target === MODE.AUTO ? "切換為自動模式…" : "切換為手動模式…")
      : MODE_LABEL[mode]);
    pill.dataset.mode = mode;
    pill.hidden = false;
    const toggleable = bound && mode !== MODE.UNKNOWN && !this._modeFlight && this._serviceReady();
    pill.disabled = !toggleable;
    pill.classList.toggle("toggleable", toggleable);
    pill.setAttribute("aria-label", bound
      ? `目前${MODE_LABEL[mode]}；點擊切換${mode === MODE.AUTO ? "為手動模式" : "為自動模式"}`
      : "未綁定自動模式開關，卡片為純手動模式");
    // Honesty: a stale "已切換為手動模式" status must never sit next to a
    // 模式未知 pill — when the mode is undecidable, say so (unless a toggle
    // is in flight, whose own status is the live feedback).
    const UNKNOWN_MSG = "自動模式開關無法讀取，無法判定模式。";
    if (mode === MODE.UNKNOWN && !this._modeFlight) {
      this._setModeStatus(UNKNOWN_MSG, "warn");
    } else if (mode !== MODE.UNKNOWN && this._modeStatusText?.text === UNKNOWN_MSG) {
      // The switch became readable again — the unknown warning is stale.
      this._setModeStatus("");
    } else if (!this._modeStatusText) {
      this._setModeStatus(bound ? "" : "未綁定自動模式開關：純手動卡片。");
    }
  }

  _paintCommands(states) {
    const mode = this._mode;
    const ready = this._serviceReady();
    for (const slot of this._slots) {
      const cmds = tankCommands(this._config, slot.tank, mode, states);
      const flight = this._cmdFlights.get(slot.tank.id);
      const notice = this._cmdNotice.get(slot.tank.id);
      const anyBound = Boolean(cmds.refillOn || cmds.refillOff || cmds.alarmOff);
      slot.cmds.hidden = !anyBound;
      if (!anyBound) { setText(slot.status, ""); continue; }
      const paintOne = (key, cmd) => {
        const btn = slot.buttons[key];
        if (!cmd) { btn.hidden = true; return; }
        btn.hidden = false;
        const busy = flight === cmd.action;
        const armed = this._armed?.tankId === slot.tank.id && this._armed?.action === cmd.action;
        btn.disabled = !cmd.enabled || flight !== undefined;
        btn.classList.toggle("armed", Boolean(armed));
        btn.classList.toggle("busy", busy);
        setText(btn.querySelector("span"), armed ? "再按一次確認啟動" : cmd.label);
        btn.title = !cmd.enabled
          ? (mode === MODE.AUTO ? "自動模式下由引擎控制，手動按鈕停用"
            : mode === MODE.UNKNOWN ? "模式未知：無法證明引擎未在驅動"
            : "開關狀態無法讀取")
          : busy ? "指令已送出，等待開關狀態確認…"
          : armed ? "手動啟動的補水沒有引擎運轉上限，再按一次確認"
          : cmd.confirm ? "按兩下確認啟動（手動啟動無運轉上限保護）"
          : cmd.label;
      };
      paintOne("refillOn", cmds.refillOn);
      paintOne("refillOff", cmds.refillOff);
      paintOne("alarmOff", cmds.alarmOff);
      if (flight) {
        setText(slot.status, flight === "refill-on" ? "正在啟動補水…"
          : flight === "refill-off" ? "正在停止補水…" : "正在解除警報…");
        delete slot.status.dataset.tone;
      } else if (notice) {
        setText(slot.status, notice.text);
        if (notice.tone) slot.status.dataset.tone = notice.tone;
        else delete slot.status.dataset.tone;
      } else {
        setText(slot.status, "");
        delete slot.status.dataset.tone;
      }
    }
  }

  // ---- Phase 3: command handlers -------------------------------------------

  _onCommandClick(tankId, action) {
    if (this._cmdFlights.has(tankId)) return; // busy lock (per tank)
    const slot = this._slots.find((s) => s.tank.id === tankId);
    if (!slot) return;
    const states = this._hass?.states ?? {};
    const cmds = tankCommands(this._config, slot.tank, this._mode, states);
    const cmd = cmds[action === "refill-on" ? "refillOn" : action === "refill-off" ? "refillOff" : "alarmOff"];
    if (!cmd || !cmd.enabled) return;
    if (cmd.confirm && this._armed?.tankId !== tankId) {
      // Two-step arm: first click only arms (no write).
      this._disarm();
      const timer = setTimeout(() => { this._disarm(); this._paintCommands(states); }, ARM_MS);
      this._armed = { tankId, action, timer };
      this._cmdNotice.set(tankId, { text: "再按一次確認啟動補水。", tone: "warn" });
      this._paintCommands(states);
      return;
    }
    this._disarm();
    void this._runCommand(slot, cmd);
  }

  _disarm() {
    if (this._armed?.timer) clearTimeout(this._armed.timer);
    this._armed = null;
  }

  async _runCommand(slot, cmd) {
    const call = commandServiceCall(cmd);
    if (!call) return;
    if (typeof this._hass?.callService !== "function" || this._hass.connected === false) {
      this._cmdNotice.set(slot.tank.id, { text: "無法連線 Home Assistant，未送出指令。", tone: "warn" });
      this._paintCommands(this._hass?.states ?? {});
      return;
    }
    this._cmdFlights.set(slot.tank.id, cmd.action);
    this._cmdNotice.delete(slot.tank.id);
    this._paintCommands(this._hass?.states ?? {});
    const expected = cmd.action === "refill-on" ? "on" : "off";
    try {
      await this._hass.callService(call.domain, call.service, call.data);
      const ok = await this._waitForObserved(cmd.entityId, expected);
      this._cmdNotice.set(slot.tank.id, ok
        ? { text: cmd.action === "refill-on" ? "補水已啟動（開關觀測為開）。"
          : cmd.action === "refill-off" ? "補水已停止（開關觀測為關）。"
          : "警報已解除（開關觀測為關）。", tone: "" }
        : { text: "已呼叫服務，但無法在期限內確認開關狀態，請核對。", tone: "warn" });
    } catch {
      this._cmdNotice.set(slot.tank.id, { text: "指令失敗：服務呼叫發生錯誤，請核對開關狀態。", tone: "warn" });
    } finally {
      this._cmdFlights.delete(slot.tank.id);
      this._paintCommands(this._hass?.states ?? {});
    }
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
    // v1.5.0 (design 006): the relation tone lives on the value's own color.
    if (view.relation.tone) slot.value.dataset.tone = view.relation.tone;
    else delete slot.value.dataset.tone;

    setText(slot.chipLevel, view.measurable ? "液位感測 綁定" : "液位感測 缺值");
    setText(slot.chipScale, `刻度上限 ${view.scaleMax}`);
    setText(slot.swRefill, `補水輸出 ${view.refillOn ? "on" : "off"}`);
    slot.swRefill.classList.toggle("on", view.refillOn);
    setText(
      slot.swAlarm,
      view.alarmSwitch ? (view.alarmOn ? "告警 使用中" : "告警 待命") : "告警 未綁定",
    );
    slot.swAlarm.classList.toggle("alarm", view.alarmOn);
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
