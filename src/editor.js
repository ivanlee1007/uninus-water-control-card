// UNiNUS Water Control Card — visual config editor (getConfigElement).
//
// v1.1.0 closes the frozen plan's backlog item「視覺設定編輯器」: complete
// YAML-free editing — zone name, template id, auto_master / shared alarm
// switches, the four threshold entity pickers, and a dynamic tank list
// (add / patch / remove). Contract verified against apexcharts-card and
// bubble-card running on this HA version (2026.12): the dialog calls
// setConfig(config), assigns hass, and expects a "config-changed"
// CustomEvent with detail:{ config } after every user edit; save/cancel
// belong to the dialog. The editor never writes entities itself.
//
// Update discipline (family rule): fields are built once per setConfig;
// edits flow through the pure helpers in model.js and only the error list /
// tank list re-render — text inputs keep focus while typing.

import {
  addTank,
  normalizeCardConfig,
  patchTank,
  removeTank,
  setConfigField,
} from "./model.js";

export const EDITOR_TAG = "uninus-water-control-card-editor";

const clone = (v) => JSON.parse(JSON.stringify(v));

const EDITOR_STYLE = `
:host { display: block; }
.ed { padding: 2px 2px 8px; color: var(--primary-text-color, #202735); font: 14px/1.5 system-ui, "Microsoft JhengHei", sans-serif; }
.ed-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--divider-color, #dce3ef); margin: 0 0 10px; }
.ed-tab { border: 0; background: transparent; padding: 8px 12px; font: inherit; font-size: 12.5px; font-weight: 650; color: var(--secondary-text-color, #6b7a8d); cursor: pointer; border-bottom: 2px solid transparent; }
.ed-tab[aria-selected="true"] { color: var(--primary-color, #03a9f4); border-bottom-color: var(--primary-color, #03a9f4); }
.ed-pane[hidden] { display: none; }
.ed-pane h4 { margin: 2px 0 6px; font-size: 13px; font-weight: 700; color: var(--secondary-text-color, #6b7a8d); }
.ed-note { margin: 2px 0 8px; font-size: 12px; color: var(--secondary-text-color, #6b7a8d); }
/* v1.4.1: self-drawn controls — the Lovelace dialog realm does NOT
   guarantee ha-textfield/ha-entity-picker are registered (HA registers
   components lazily per imported module), so the editor must not depend on
   them. Inputs are self-styled with HA theme vars; pickers use
   ha-entity-picker ONLY when already registered, else degrade to a text
   input for the entity id. */
.ed-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ed-field-label { font-size: 12px; font-weight: 650; color: var(--secondary-text-color, #6b7a8d); }
.ed-input { font: inherit; font-size: 13px; padding: 8px 10px; border: 1px solid var(--divider-color, #dce3ef); border-radius: 8px; background: var(--card-background-color, var(--panel, #fff)); color: var(--primary-text-color, #202735); min-width: 0; }
.ed-input:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
.ed-help { font-size: 11px; color: var(--secondary-text-color, #6b7a8d); }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px 12px; margin-bottom: 10px; }
.ed-tank { border: 1px solid var(--divider-color, #dce3ef); border-radius: 10px; padding: 8px 10px 2px; margin-bottom: 10px; }
.ed-tank-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.ed-tank-title { font-size: 12px; font-weight: 700; color: var(--secondary-text-color, #6b7a8d); }
.ed-del { border: 1px solid var(--divider-color, #dce3ef); background: transparent; color: var(--error-color, #b3261e); border-radius: 8px; padding: 3px 10px; font-size: 12px; cursor: pointer; }
.ed-add { border: 1px dashed var(--primary-color, #03a9f4); color: var(--primary-color, #03a9f4); background: transparent; border-radius: 10px; padding: 6px 14px; font-size: 13px; cursor: pointer; width: 100%; }
.ed-errors { margin-top: 12px; border: 1px solid var(--error-color, #b3261e); border-radius: 10px; padding: 8px 10px; }
.ed-errors[hidden] { display: none; }
.ed-errors-title { font-size: 12px; font-weight: 700; color: var(--error-color, #b3261e); margin-bottom: 4px; }
.ed-errors-item { font-size: 12px; color: var(--error-color, #b3261e); margin: 2px 0; }
`;

export class UninusWaterControlCardEditor extends HTMLElement {
  constructor() {
    super();
    this._config = {};
    this._hass = null;
    this._pickers = [];
    this._tankBox = null;
    this.attachShadow({ mode: "open" });
  }

  set hass(value) {
    this._hass = value;
    for (const p of this._pickers) p.hass = value;
  }

  get hass() {
    return this._hass;
  }

  setConfig(config) {
    // v1.4.2 guard (family lesson): the Lovelace card-editor dialog re-pushes
    // setConfig/hass on EVERY state tick; rebuilding identical content would
    // destroy the input the user is typing into (focus lost mid-edit). Skip
    // reloads whose content is identical to what is already built; a genuinely
    // different config (e.g. YAML edited elsewhere) still rebuilds.
    const next = clone(config && typeof config === "object" ? config : {});
    const json = JSON.stringify(next);
    if (this._built && this._configJson === json) return;
    this._config = next;
    this._configJson = json;
    this._built = true;
    this._build();
  }

  _apply(next) {
    this._config = next;
    this._configJson = JSON.stringify(next);
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: clone(this._config) },
        bubbles: true,
        composed: true,
      }),
    );
    this._paintErrors();
  }

  _paintErrors() {
    const box = this.shadowRoot.querySelector(".ed-errors");
    if (!box) return;
    const { errors } = normalizeCardConfig(this._config);
    box.hidden = errors.length === 0;
    box.textContent = "";
    if (!errors.length) return;
    const title = document.createElement("div");
    title.className = "ed-errors-title";
    title.textContent = "設定錯誤（儲存前請修正）";
    box.append(title);
    for (const text of errors) {
      const item = document.createElement("div");
      item.className = "ed-errors-item";
      item.textContent = text;
      box.append(item);
    }
  }

  _field(label, value, onValue, opts = {}) {
    const wrap = document.createElement("label");
    wrap.className = "ed-field";
    const lab = document.createElement("span");
    lab.className = "ed-field-label";
    lab.textContent = label;
    const inp = document.createElement("input");
    inp.className = "ed-input";
    inp.type = opts.type || "text";
    inp.value = value == null ? "" : String(value);
    inp.addEventListener("input", () => onValue(inp.value));
    wrap.append(lab, inp);
    if (opts.helper) {
      const help = document.createElement("small");
      help.className = "ed-help";
      help.textContent = opts.helper;
      wrap.append(help);
    }
    return wrap;
  }

  _picker(label, value, domains, onValue) {
    const registered =
      typeof customElements !== "undefined" &&
      Boolean(customElements.get("ha-entity-picker"));
    if (registered) {
      const p = document.createElement("ha-entity-picker");
      p.label = label;
      p.includeDomains = domains;
      p.value = value == null ? "" : String(value);
      p.hass = this._hass;
      p.addEventListener("value-changed", (ev) => {
        onValue(ev.detail && "value" in ev.detail ? ev.detail.value : p.value);
      });
      this._pickers.push(p);
      return p;
    }
    // Fallback: plain text input for the entity id (honest degradation —
    // the dialog realm may not have registered the picker component).
    const wrap = document.createElement("label");
    wrap.className = "ed-field";
    const lab = document.createElement("span");
    lab.className = "ed-field-label";
    lab.textContent = label;
    const inp = document.createElement("input");
    inp.className = "ed-input";
    inp.value = value == null ? "" : String(value);
    inp.placeholder = domains.join("／");
    inp.addEventListener("input", () => onValue(inp.value));
    wrap.append(lab, inp);
    const help = document.createElement("small");
    help.className = "ed-help";
    help.textContent = `Entity id（${domains.join("／")}）`;
    wrap.append(help);
    return wrap;
  }

  _setTab(id) {
    this._tab = id;
    for (const b of this.shadowRoot.querySelectorAll(".ed-tab")) {
      b.setAttribute("aria-selected", b.dataset.tab === id ? "true" : "false");
    }
    for (const [pid, pane] of Object.entries(this._panes || {})) {
      pane.hidden = pid !== id;
    }
  }

  _build() {
    this._pickers = [];
    const root = this.shadowRoot;
    root.innerHTML = "";
    const style = document.createElement("style");
    style.textContent = EDITOR_STYLE;
    root.append(style);
    const ed = document.createElement("div");
    ed.className = "ed";
    root.append(ed);

    // v1.4.0: tabbed layout (基本 / 門檻 / 水桶). The error list and footer
    // are appended AFTER the panes so config problems stay visible on every
    // tab; the active tab survives setConfig re-renders.
    const TABS = [
      ["basic", "基本"],
      ["thresholds", "門檻"],
      ["tanks", "水桶"],
    ];
    if (!TABS.some(([id]) => id === this._tab)) this._tab = "basic";
    const tabbar = document.createElement("div");
    tabbar.className = "ed-tabs";
    tabbar.setAttribute("role", "tablist");
    const panes = {};
    for (const [id, label] of TABS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ed-tab";
      b.textContent = label;
      b.setAttribute("role", "tab");
      b.dataset.tab = id;
      b.addEventListener("click", () => this._setTab(id));
      tabbar.append(b);
      const pane = document.createElement("div");
      pane.className = "ed-pane";
      pane.dataset.tab = id;
      panes[id] = pane;
    }
    ed.append(tabbar);
    this._panes = panes;

    const gridOf = (pane) => {
      const g = document.createElement("div");
      g.className = "grid";
      pane.append(g);
      return g;
    };

    const g1 = gridOf(panes.basic);
    g1.append(this._field("卡片標題", this._config.zone_name,
      (v) => this._apply(setConfigField(this._config, ["zone_name"], v))));
    g1.append(this._field("副標題", this._config.subtitle,
      (v) => this._apply(setConfigField(this._config, ["subtitle"], v)),
      { helper: "顯示在卡片標題下方；留空則不顯示" }));
    g1.append(this._field("規則群組 ID（template_id，選填）", this._config.template_id,
      (v) => this._apply(setConfigField(this._config, ["template_id"], v)),
      { helper: "留空時由綁定實體自動推導；限小寫英數與底線，1–64 字元" }));
    g1.append(this._picker("自動模式開關（auto_master，選填）", this._config.auto_master_switch,
      ["switch", "input_boolean"],
      (v) => this._apply(setConfigField(this._config, ["auto_master_switch"], v))));
    g1.append(this._picker("共用告警開關（選填）", this._config.shared_alarm_switch,
      ["switch", "input_boolean"],
      (v) => this._apply(setConfigField(this._config, ["shared_alarm_switch"], v))));

    const thNote = document.createElement("p");
    thNote.className = "ed-note";
    thNote.textContent = "門檻實體是單一真相來源：卡片滑桿寫入、引擎規則讀取；補水門檻需成對綁定。";
    panes.thresholds.append(thNote);
    const g2 = gridOf(panes.thresholds);
    const th = this._config.thresholds || {};
    for (const [key, label] of [
      ["refill_low", "補水下限"],
      ["refill_high", "補水上限"],
      ["alarm_low", "警報下限"],
      ["alarm_high", "警報上限"],
    ]) {
      g2.append(this._picker(`${label}（${key}）`, th[key], ["input_number", "number"],
        (v) => this._apply(setConfigField(this._config, ["thresholds", key], v))));
    }

    const tankHead = document.createElement("h4");
    tankHead.textContent = "水桶清單";
    panes.tanks.append(tankHead);
    this._tankBox = document.createElement("div");
    panes.tanks.append(this._tankBox);
    const add = document.createElement("button");
    add.type = "button";
    add.className = "ed-add";
    add.textContent = "＋ 新增水桶";
    add.addEventListener("click", () => {
      this._apply(addTank(this._config));
      this._renderTanks();
    });
    panes.tanks.append(add);

    for (const [id] of TABS) ed.append(panes[id]);
    this._renderTanks();
    this._setTab(this._tab);

    const errBox = document.createElement("div");
    errBox.className = "ed-errors";
    ed.append(errBox);
    const foot = document.createElement("p");
    foot.className = "ed-note";
    foot.textContent = "本編輯器只產生設定內容；儲存由對話框執行，寫入實體發生在卡片執行時期。";
    ed.append(foot);

    this._paintErrors();
  }

  _renderTanks() {
    const box = this._tankBox;
    box.textContent = "";
    const tanks = Array.isArray(this._config.tanks) ? this._config.tanks : [];
    tanks.forEach((tank, index) => {
      const row = document.createElement("div");
      row.className = "ed-tank";
      const head = document.createElement("div");
      head.className = "ed-tank-head";
      const title = document.createElement("span");
      title.className = "ed-tank-title";
      title.textContent = `水桶 ${index + 1}`;
      const del = document.createElement("button");
      del.type = "button";
      del.className = "ed-del";
      del.textContent = "刪除";
      del.addEventListener("click", () => {
        this._apply(removeTank(this._config, index));
        this._renderTanks();
      });
      head.append(title, del);
      row.append(head);
      const grid = document.createElement("div");
      grid.className = "grid";
      const patch = (key) => (v) => this._apply(patchTank(this._config, index, { [key]: v }));
      grid.append(this._field("名稱", tank.name, patch("name")));
      grid.append(this._field("備註", tank.note, patch("note")));
      grid.append(this._picker("液位感測器（必要）", tank.level,
        ["sensor", "input_number", "number"], patch("level")));
      grid.append(this._picker("補水開關（選填）", tank.refill_switch,
        ["switch", "input_boolean"], patch("refill_switch")));
      grid.append(this._picker("警報開關（選填）", tank.alarm_switch,
        ["switch", "input_boolean"], patch("alarm_switch")));
      grid.append(this._field("刻度上限 m（選填）", tank.scale_max, (v) => {
        const n = Number(v);
        this._apply(patchTank(this._config, index, {
          scale_max: v === "" || !Number.isFinite(n) ? "" : n,
        }));
      }, { type: "number" }));
      row.append(grid);
      box.append(row);
    });
    if (!tanks.length) {
      const empty = document.createElement("p");
      empty.className = "ed-note";
      empty.textContent = "尚未設定水桶——按「＋ 新增水桶」加入。";
      box.append(empty);
    }
  }
}

if (typeof customElements !== "undefined" && !customElements.get(EDITOR_TAG)) {
  customElements.define(EDITOR_TAG, UninusWaterControlCardEditor);
}
