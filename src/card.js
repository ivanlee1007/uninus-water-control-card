// UNiNUS Water Control Card — card element (Phase 1: skeleton + static display).
//
// Renders the zone header (name, summary pills, threshold meta line), the
// per-tank glass-cylinder vessels with refill threshold markers, level
// readouts, relation text and observed switch-state lines.
//
// Animation keys off OBSERVED entity states only: refill switch on → water
// flow (stream/vortex/bubbles/rim glow); alarm switch on → vessel red pulse.
// Engine hit records (Phase 4) will be badges, never animation sources — a
// record proves a rule fired, not that a device moved.
//
// Update discipline (family rule): the structure is built once per config
// change; hass updates mutate text/classes/CSS variables in place (targeted
// updates), never a full re-render — the water-height transition and the
// vessel animations survive state churn.
//
// innerHTML usage is safe: the only dynamic values interpolated go through
// esc(); everything else uses textContent.

import { STYLE } from "./style.js";
import {
  CARD_TYPE,
  fmtBadge,
  getStubConfig,
  normalizeCardConfig,
  resolveTankView,
  scaleText,
  summarizeZone,
  switchLabel,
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

export class UninusWaterControlCard extends HTMLElement {
  // Phase 1 has NO visual editor yet: configuration is YAML (frozen plan;
  // the editor with entity pickers is a backlog item). Returning an
  // unregistered editor element stalls the picker's add flow (family pitfall,
  // rules-card v0.19.1), so getConfigElement is deliberately absent.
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
  }

  setConfig(config) {
    const { config: normalized, errors } = normalizeCardConfig(config);
    this._config = normalized;
    this._errors = errors;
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

    const grid = element("div", "tanks");
    shell.append(grid);

    this._refs = { zoneTitle, pillTanks, pillRefill, pillAlarm, pillShared, notice, meta, grid };
    this._slots = this._config.tanks.map((tank) => this._newTank(tank, grid));
    this._update();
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

  _moreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", {
      bubbles: true,
      composed: true,
      detail: { entityId },
    }));
  }
}

export { CARD_TYPE };
