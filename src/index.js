// UNiNUS Water Control Card — entry point.
//
// Registers the card element with the UNPREFIXED tag name. HA's card picker
// prepends `custom:` itself (family pitfall, rule-engine card v0.3.1: a
// prefixed registry type double-prefixes and the picker preview spins
// forever). YAML configs must use `type: custom:uninus-water-control-card`.
//
// NO getConfigElement() yet: Phase 1 configures via YAML (frozen plan); the
// visual editor (entity pickers, tank list) is a backlog item — see
// docs/DEVELOPMENT-PLAN.zh-hant.md § 待辦與後緩.

import { UninusWaterControlCard } from "./card.js";
import { CARD_TYPE } from "./model.js";

const TAG = CARD_TYPE;
const VERSION = typeof __CARD_VERSION__ !== "undefined" ? __CARD_VERSION__ : "dev";

if (!customElements.get(TAG)) {
  customElements.define(TAG, UninusWaterControlCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === TAG)) {
  window.customCards.push({
    type: TAG,
    name: "UNiNUS Water Control Card",
    description:
      "溫室補水控制卡片：水桶動畫、液位與門檻顯示；控制邏輯由溫室規則引擎處理。",
    documentationURL: "https://github.com/ivanlee1007/uninus-water-control-card",
  });
}

console.info(
  `%c UNiNUS WATER CONTROL CARD %c v${VERSION} `,
  "color:#0d3446;background:#7fd4f7;font-weight:800;padding:3px 6px",
  "color:#fff;background:#14536b;padding:3px 6px",
);
