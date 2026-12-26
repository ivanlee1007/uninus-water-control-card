// Offline visual harness generator — inlines the BUILT bundle plus fake
// states into a standalone HTML file (file:// module imports are CORS-blocked,
// so the family technique inlines the bundle). Usage:
//
//   node tests/make-harness.mjs <out.html>
//
// Open <out.html> in a browser; append ?dark=1 to render dark mode.
// The fake states are DEVELOPMENT fixtures — never production entity names.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const out = process.argv[2];
if (!out) {
  console.error("usage: node tests/make-harness.mjs <out.html>");
  process.exit(1);
}

const bundle = await readFile(new URL("../uninus-water-control-card.js", import.meta.url), "utf8");

const CONFIG = {
  zone_name: "示範區",
  auto_master_switch: "switch.demo_auto_master",
  thresholds: {
    refill_low: "input_number.demo_refill_low",
    refill_high: "input_number.demo_refill_high",
    alarm_low: "input_number.demo_alarm_low",
    alarm_high: "input_number.demo_alarm_high",
  },
  shared_alarm_switch: "switch.demo_shared_alarm",
  tanks: [
    {
      name: "示範桶一",
      note: "育苗區A・正常水位＋補水中＋告警開關觀測為開",
      level: "sensor.demo_tank1_level",
      refill_switch: "switch.demo_tank1_refill",
      alarm_switch: "switch.demo_tank1_alarm",
    },
    {
      name: "示範桶二",
      note: "低液位（低於補水下限）→ 紅色警戒水色",
      level: "sensor.demo_tank2_level",
      refill_switch: "switch.demo_tank2_refill",
    },
    {
      name: "示範桶三",
      note: "滿位（高於補水上限）→ 綠色水色",
      level: "sensor.demo_tank3_level",
    },
    {
      name: "示範桶四",
      note: "液位無法取得・開關未綁定",
      level: "sensor.demo_tank4_level",
    },
  ],
};

const STATES = {
  "input_number.demo_refill_low": { state: "0.8", attributes: { step: 0.1 } },
  "input_number.demo_refill_high": { state: "2.2", attributes: { step: 0.1 } },
  "input_number.demo_alarm_low": { state: "0.4", attributes: { step: 0.05 } },
  "input_number.demo_alarm_high": { state: "2.8", attributes: {} },
  "sensor.demo_tank1_level": { state: "1.5", attributes: { unit_of_measurement: "m" } },
  "sensor.demo_tank2_level": { state: "0.5", attributes: { unit_of_measurement: "m" } },
  "sensor.demo_tank3_level": { state: "2.5", attributes: { unit_of_measurement: "m" } },
  "sensor.demo_tank4_level": { state: "unavailable", attributes: {} },
  "switch.demo_tank1_refill": { state: "on", attributes: {} },
  "switch.demo_tank1_alarm": { state: "on", attributes: {} },
  "switch.demo_tank2_refill": { state: "off", attributes: {} },
  "switch.demo_shared_alarm": { state: "off", attributes: {} },
  "switch.demo_auto_master": { state: "off", attributes: {} },
};

const html = `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>water-control-card harness（假 states・開發用）</title>
<style>
  body { margin:0; padding:18px; background:#eef1f6; font-family:system-ui,'Microsoft JhengHei',sans-serif; }
  body[data-dark] { background:#111111; }
  .wrap { max-width:860px; margin:0 auto; }
</style>
</head>
<body>
<div class="wrap"><uninus-water-control-card></uninus-water-control-card></div>
<script type="module">
${bundle}
;(function mount() {
  const params = new URLSearchParams(location.search);
  const dark = params.has("dark");
  if (dark) document.body.setAttribute("data-dark", "");
  const el = document.querySelector("uninus-water-control-card");
  // Fake HA: callService writes back into the fake states after a short
  // delay so the save → readback-confirm flow is exercisable offline.
  const states = ${JSON.stringify(STATES)};
  window.__harnessCalls = [];
  const hass = {
    states,
    themes: { darkMode: dark },
    connected: true,
    callService: (domain, service, data) => {
      window.__harnessCalls.push({ domain, service, data });
      return new Promise((resolve) => setTimeout(() => {
        const id = data?.entity_id;
        if (id && states[id]) {
          let next = String(data.value);
          if (service === "turn_on") next = "on";
          else if (service === "turn_off") next = "off";
          states[id] = { ...states[id], state: next };
        }
        resolve();
      }, 150));
    },
  };
  el.setConfig(${JSON.stringify(CONFIG)});
  el.hass = hass;
  if (params.has("open")) {
    el.shadowRoot.querySelector("details.zone-thresholds").open = true;
  }
  // ?auto=1 boots in AUTO mode; ?dialog=1 then opens the auto→manual
  // confirmation dialog (visual check only).
  if (params.has("auto")) {
    states["switch.demo_auto_master"] = { state: "on", attributes: {} };
    el.hass = { ...hass, states };
  }
  if (params.has("dialog")) {
    setTimeout(() => el.shadowRoot.querySelector(".mode-pill")?.click(), 100);
  }
})();
</script>
</body>
</html>
`;

await writeFile(out, html, "utf8");
console.log(`Harness written: ${out} (${html.length} bytes)`);
