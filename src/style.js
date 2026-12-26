// UNiNUS Water Control Card — layout and palette.
//
// Ported (Phase 1) from the old integration card's dashboard_src/02_style.js:
// the .shell light vars + .shell[data-dark] ATTRIBUTE overrides (HA themes set
// the attribute; prefers-color-scheme does not trigger them), the glass-cylinder
// vessel stack (.vclip > .water with caustics/bubbles/ripple/vortex/splash
// rings, .sheen, .rim, .stream) and the refill threshold marker system. The
// .ripple class keeps its name and animation contract.
//
// NOT ported yet (they land with their phases — docs/DEVELOPMENT-PLAN.zh-hant.md
// § 視覺層抽取來源對照): gauge/slider CSS (Phase 2), command buttons + mode
// switch (Phase 3), dense mode (backlog), settings-editor CSS (backlog).
export const STYLE = `
  :host { display:block; min-width:0; }
  .shell {
    container: water-console / inline-size; padding:16px; border-radius:18px;
    border:1px solid var(--line);
    box-shadow:0 1px 2px rgba(35,48,68,.06), 0 24px 60px -16px rgba(35,48,68,.16);
    --bg:#EEF2F7; --card:#FFFFFF; --ink:#17202B; --muted:#6B7686; --muted-line:#5C6878;
    --line:#DDE4EE; --panel:#F4F7FA; --panel-line:#E2E8F0;
    --accent:#0288D1; --cyan-bg:#E1F5FE; --good:#0E7A5F; --good-bg:#E7F6F0;
    --high:#C23440; --high-bg:#FDECEE; --high-border:#E08A92; --low:#1F8FE0;
    --neutral:#5C6878; --neutral-bg:#F4F7FA; --wait:#9A6A12; --wait-bg:#FBF3E2;
    /* v1.5.0 (design 006): cool-white glass shell ground. */
    --shell-bg:radial-gradient(900px 420px at 85% -12%, rgba(2,136,209,.06), transparent 60%), linear-gradient(180deg,#FDFEFF,#F4F7FA);
    /* Threshold gauge bands: light derives straight from --high/--wait/--good;
       dark uses darker shades of the same hues so bands stay readable (old
       card contract). */
    --band-danger:var(--high); --band-hold:var(--wait); --band-safe:var(--good);
    --band-a:58%; --band-a2:64%;
    background:var(--shell-bg); color:var(--ink); font:14px/1.45 system-ui,'Microsoft JhengHei',sans-serif;
  }
  .shell[data-dark] {
    box-shadow:0 24px 60px -16px rgba(0,0,0,.5);
    --bg:#17232e; --card:#243442; --ink:#e3eff9; --muted:#b5c7d8; --muted-line:#a3b7c9;
    --line:#496173; --panel:#233648; --panel-line:#39566e;
    --accent:#15638d; --cyan-bg:#25435c; --good:#b3efdc; --good-bg:#274c47;
    --high:#ffd1ca; --high-bg:#623635; --high-border:#8c4a4a; --low:#c3deff;
    --neutral:#d2e3f0; --neutral-bg:#354859; --wait:#ffe0aa; --wait-bg:#574127;
    --band-danger:#b3564e; --band-hold:#c2913c; --band-safe:#3e9668; --band-a:62%; --band-a2:68%;
    --shell-bg:linear-gradient(180deg,#1A2632,#17232E);
  }
  *, *::before, *::after { box-sizing:border-box; }
  [hidden] { display:none !important; }
  h2,h3,p { margin:0; }
  h2 { font-size:16px; font-weight:750; }
  h3 { font-size:14.5px; font-weight:750; letter-spacing:-.005em; }
  button { font:inherit; color:inherit; }
  .pagehead { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:4px 10px; margin-bottom:4px; }
  .pagehead .brand { font-size:10px; font-weight:800; letter-spacing:.18em; color:var(--accent); text-transform:uppercase; }
  .dim { color:var(--muted); font-size:12px; letter-spacing:0; }
  .pill { font-size:10.5px; line-height:1.3; font-weight:700; padding:3px 10px; border-radius:999px;
    border:1px solid var(--line);
    background:var(--neutral-bg); color:var(--neutral); overflow-wrap:anywhere; white-space:nowrap; }
  .pill.good { background:var(--good-bg); color:var(--good); }
  .pill.high { background:var(--high-bg); color:var(--high); }
  .pill.wait { background:var(--wait-bg); color:var(--wait); }
  .pill.run { background:var(--cyan-bg); color:#0097d8; }
  .notice { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:9px 12px; margin-bottom:10px; }
  .notice ul { margin:4px 0 0; padding-inline-start:18px; }
  .notice code { font-size:.92em; }
  .zone-head { display:flex; align-items:baseline; gap:10px; flex-wrap:wrap; margin:2px 2px 4px; }
  .zone-head h2 { color:var(--ink); font-size:26px; line-height:1.2; font-weight:680; letter-spacing:-.01em; overflow-wrap:anywhere; }
  /* v1.4.0: optional subtitle under the card title. */
  .zone-titles { min-width:0; flex:1; }
  .zone-subtitle { margin:3px 0 0; font-size:12.5px; color:var(--muted); line-height:1.45; overflow-wrap:anywhere; }
  .zone-pills { display:flex; gap:6px; flex-wrap:wrap; margin-left:auto; }
  /* v1.5.4: fixed two columns like the approved mock; very narrow cards fall
     back to one column so nothing ever collapses or overflows. */
  .tanks { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:10px; }
  .tank {
    background:var(--card); border:1px solid var(--line); border-radius:14px; padding:14px 16px; min-width:0;
    display:flex; flex-direction:column;
    box-shadow:0 1px 2px rgba(35,48,68,.05), 0 12px 28px -16px rgba(35,48,68,.14);
  }
  .tank-top { display:flex; align-items:flex-start; gap:9px; }
  .tank-title { min-width:0; flex:1; display:flex; align-items:baseline; gap:8px; flex-wrap:wrap; }
  .tank-title .note { margin-top:2px; flex-basis:100%; }
  .tank-pills { display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-start; }
  /* margin-top:auto pins the vessel row to the card bottom so cylinders in
     one grid row stay top-aligned even when note text wraps to different
     line counts per card (harness visual-review defect, 2026-12-26).
     padding-top keeps the rim (protrudes 6.5px above the vessel box) clear
     of multi-line note text on the tallest card in a row. */
  /* v1.5.0 (design 006): tank = vessel column + info column. */
  /* v1.5.5: vessel column stretches to the info column's full height so the
     tube's top/bottom always align with the right-side stack. */
  .tank-body { display:flex; gap:14px; align-items:stretch; margin-top:10px; }
  .tank-info { flex:1; min-width:0; display:flex; flex-direction:column; gap:9px; }
  .vessel-col { flex:none; padding-top:2px; display:flex; flex-direction:column; min-height:190px; }
  button.reading {
    flex:1; display:block; min-width:0; text-align:start; padding:0; border:0; border-radius:5px;
    background:transparent; cursor:pointer; font-size:30px; font-weight:700; letter-spacing:-.02em; line-height:1.05;
    overflow-wrap:anywhere;
  }
  button.reading:hover .value { text-decoration:underline; }
  button.reading:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .value { overflow-wrap:anywhere; }
  .reading small { font-size:12.5px; letter-spacing:0; font-weight:700; color:var(--muted); margin-left:3px; }
  /* v1.5.0: threshold relation lives in the value's own color (design 006),
     not an appended status word. */
  .value[data-tone="alarm"] { color:var(--high); }
  .value[data-tone="limit"] { color:var(--wait); }
  .value[data-tone="unknown"] { color:var(--muted); }
  .chips { display:flex; gap:6px; flex-wrap:wrap; font-size:10.5px; color:var(--muted); }
  .chip { border:1px solid var(--line); border-radius:6px; padding:2px 7px; background:var(--card); }
  .sw { border:1px solid var(--line); border-radius:6px; padding:2px 7px; background:var(--card); overflow-wrap:anywhere; }
  .sw.on { color:var(--good); border-color:color-mix(in srgb, var(--good) 35%, transparent); background:var(--good-bg); }
  .sw.alarm { color:var(--high); border-color:color-mix(in srgb, var(--high) 35%, transparent); background:var(--high-bg); }
  /* ---- Phase 4: engine status row + per-tank badges + template dialog ---- */
  .engine-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin:6px 2px 0; }
  .engine-chips { display:inline-flex; gap:6px; flex-wrap:wrap; }
  .engine-chip { font-size:11px; font-weight:650; color:var(--muted); background:var(--panel); border:1px solid var(--panel-line); border-radius:999px; padding:2px 9px; white-space:nowrap; }
  .engine-chip.warn { color:var(--wait); border-color:var(--wait); background:var(--wait-bg); }
  .tpl-btn { margin-left:auto; min-height:28px; font-size:11.5px; font-weight:700; padding:3px 11px; border-radius:8px; border:1px solid var(--line); background:var(--card); color:var(--ink); cursor:pointer; }
  .tpl-btn:hover { border-color:var(--accent); color:var(--accent); }
  .tpl-btn:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .engine-line { margin-top:6px; font-size:11px; color:var(--muted); line-height:1.5; }
  .tpl-overlay { z-index:1300; }
  .tpl-dialog { width:min(560px, 92%); max-height:86%; overflow:auto; }
  .tpl-dialog textarea { width:100%; min-height:220px; margin:4px 0 10px; padding:8px; border:1px solid var(--line); border-radius:8px; background:var(--panel); color:var(--ink); font:12px/1.5 ui-monospace,Consolas,monospace; resize:vertical; }
  .tpl-notice { font-size:11px; color:var(--muted); margin-right:auto; }
  .tpl-notice[data-tone="warn"] { color:var(--wait); }
  .confirm-actions button.tpl-copy { background:var(--accent); border-color:var(--accent); color:#fff; }
  /* ---- Phase 3: mode pill + per-tank manual commands + confirm dialog ---- */
  .mode-row { display:flex; align-items:center; margin:4px 2px 0; }
  /* v1.2.0: mode pill lives in the zone-pills cluster (top right) and matches
     the status pills' metrics exactly — same font/padding/radius, no border;
     the colored dot carries the mode state. */
  .mode-pill { display:inline-flex; align-items:center; gap:5px; font-size:11px; line-height:1.3; font-weight:700; padding:3px 10px; border-radius:999px; border:1px solid var(--line); background:var(--panel); color:var(--ink); cursor:default; white-space:nowrap; }
  .mode-pill:before { content:""; width:6px; height:6px; border-radius:50%; background:var(--neutral); flex:none; }
  .mode-pill[data-mode="auto"]:before { background:var(--good); }
  .mode-pill[data-mode="manual"]:before { background:var(--accent); }
  .mode-pill[data-mode="unknown"]:before { background:var(--wait); }
  .mode-pill.toggleable { cursor:pointer; }
  .mode-pill.toggleable:hover { background:var(--cyan-bg); }
  .mode-pill.toggleable:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .mode-pill:disabled { opacity:.75; }
  .mode-status { font-size:11.5px; color:var(--muted); line-height:1.4; }
  .mode-status[data-tone="warn"] { color:var(--wait); }
  /* v1.3.0: fan-card control grid — two stretched columns, the alarm-clear
     button takes its own full-width row (fan .resume pattern). */
  .cmd-row { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; margin-top:8px; }
  .cmd-row .cmd-alarm { grid-column:1/-1; }
  /* v1.3.0: fan-card button language (uninus-greenhouse-fan card.js):
     bordered solid-surface buttons, 44px min tap height, radius 8, icon +
     label centered; emphasis = border+text color (the fan's .selected
     pattern); armed keeps the amber pulse. */
  .cmd-btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:44px; padding:7px 11px; min-width:0; border:1px solid var(--line); border-radius:10px; background:var(--panel); color:var(--ink); font-family:inherit; font-size:13px; font-weight:650; cursor:pointer; }
  .cmd-btn:disabled { opacity:.45; cursor:not-allowed; }
  .cmd-btn:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .cmd-btn .cmd-icon { width:15px; height:15px; flex:0 0 15px; }
  .cmd-btn span { white-space:nowrap; }
  .cmd-btn.cmd-start:not(:disabled) { background:var(--good-bg); border-color:color-mix(in srgb, var(--good) 45%, transparent); color:var(--good); }
  .cmd-btn.cmd-stop:not(:disabled) { background:var(--high-bg); border-color:color-mix(in srgb, var(--high) 40%, transparent); color:var(--high); }
  .cmd-btn.armed { border-color:var(--wait); color:var(--wait); background:color-mix(in srgb, var(--wait) 12%, transparent); animation:arm-pulse 1s ease-in-out infinite; }
  @container water-console (max-width:480px) {
    .cmd-btn { padding:6px 6px; font-size:11.5px; min-height:40px; }
    .cmd-btn .cmd-icon { width:14px; height:14px; flex-basis:14px; }
  }
  @keyframes arm-pulse { 50% { box-shadow:0 0 0 4px color-mix(in srgb, var(--wait) 30%, transparent); } }
  .cmd-btn.busy { opacity:.6; cursor:progress; }
  .cmd-status { margin:5px 2px 0; font-size:11px; color:var(--muted); line-height:1.45; min-height:1em; }
  .cmd-status:empty { display:none; margin:0; }
  .cmd-status[data-tone="warn"] { color:var(--wait); }
  .shell { position:relative; }
  /* v1.3.0: viewport-level modal (position:fixed) — an absolute overlay can
     be clipped or stacked under dashboard wrappers; fixed + high z-index is
     the standard dialog layer and always visible. */
  .confirm-overlay { position:fixed; inset:0; z-index:1300; display:grid; place-items:center; padding:16px; }
  .confirm-backdrop { position:absolute; inset:0; background:color-mix(in srgb, var(--ink) 45%, transparent); border-radius:16px; }
  .confirm-dialog { position:relative; z-index:1; width:min(340px, 88%); padding:14px; border-radius:12px; background:var(--card); border:1px solid var(--panel-line); box-shadow:0 10px 34px rgba(0,0,0,.32); }
  .confirm-dialog h3 { margin:0 0 6px; font-size:14px; color:var(--ink); }
  .confirm-dialog p { margin:0 0 10px; font-size:12px; color:var(--muted); line-height:1.6; }
  .confirm-dialog .scope { font-size:11px; font-weight:700; color:var(--wait); background:color-mix(in srgb, var(--wait) 12%, transparent); border-radius:7px; padding:5px 8px; }
  .confirm-actions { display:flex; gap:8px; justify-content:flex-end; }
  .confirm-actions button { min-height:32px; font-size:12px; font-weight:700; padding:5px 13px; border-radius:8px; border:1px solid var(--line); background:var(--card); color:var(--ink); cursor:pointer; }
  .confirm-actions button:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .confirm-actions .confirm-manual { background:var(--wait); border-color:var(--wait); color:#fff; }
  @media (prefers-reduced-motion:reduce) { .cmd-btn.armed { animation:none; } }
  /* ---- Threshold gauges (Phase 2, port of the old card's approved gauge
     component). Grips are div role=slider, never buttons; chips scale while
     dragging (.gchip.live). The old card referenced an undefined
     --panel-border; here it is --panel-line from the real palette. ---- */
  .zone-thresholds { margin:8px 2px 0; border:1px solid var(--line); border-radius:12px; background:#FAFCFE; overflow:hidden; }
  .zone-thresholds > summary { display:flex; align-items:center; gap:8px; flex-wrap:wrap; list-style:none; cursor:pointer; padding:9px 12px; user-select:none; -webkit-user-select:none; }
  .zone-thresholds > summary::-webkit-details-marker { display:none; }
  .zone-thresholds > summary:focus-visible { outline:2px solid var(--accent); outline-offset:2px; border-radius:12px; }
  .zone-thresholds > summary .summary-label { font-size:10.5px; font-weight:750; letter-spacing:.06em; color:#8a94a6; text-transform:uppercase; }
  .zone-thresholds > summary .caret { margin-left:auto; transition:transform .18s ease; color:var(--muted); flex:none; }
  .zone-thresholds[open] > summary .caret { transform:rotate(180deg); }
  .zone-thresholds-panel { padding:4px 12px 13px; border-top:1px solid var(--panel-line); }
  .chip { font-size:11.5px; font-weight:650; color:#3c4a5c; background:var(--panel); border:1px solid var(--panel-line); border-radius:999px; padding:3px 11px; white-space:nowrap; }
  .chip .chip-k { color:#6b7a8d; font-weight:650; margin-right:5px; }
  .shell[data-dark] .zone-thresholds { background:var(--panel); }
  .shell[data-dark] .zone-thresholds > summary .summary-label { color:var(--muted); }
  .shell[data-dark] .chip { color:var(--neutral); }
  .shell[data-dark] .chip .chip-k { color:var(--muted-line); }
  .tg-group { margin:10px 0 4px; }
  .tg-group h3 { display:flex; align-items:center; gap:6px; font-size:13px; margin:0 0 2px; color:var(--ink); }
  .dirty-pill { font-size:10px; font-weight:700; color:var(--accent); border:1px solid var(--accent); border-radius:999px; padding:0 7px; }
  .shell[data-dark] .dirty-pill { color:#7fd4f7; border-color:#7fd4f7; }
  .gauge-wrap { position:relative; height:56px; margin:6px 2px 2px; user-select:none; -webkit-user-select:none; touch-action:none; }
  .gauge { position:absolute; left:0; right:0; top:24px; height:10px; border-radius:5px; box-shadow:inset 0 1px 2px rgba(0,0,0,.25); background:color-mix(in srgb, var(--ink) 8%, transparent); }
  .gchip { position:absolute; top:0; transform:translateX(var(--chip-shift,-50%)); font-size:11px; font-weight:700; white-space:nowrap; padding:1px 8px; border-radius:999px; background:var(--card); box-shadow:0 1px 3px rgba(0,0,0,.25); pointer-events:none; z-index:4; border:1px solid var(--panel-line); transition:transform .18s cubic-bezier(.34,1.5,.64,1),box-shadow .18s; font-variant-numeric:tabular-nums; color:var(--band-danger); }
  .gchip.off,.gchip.unset { color:var(--muted); }
  .gchip.live { transform:translateX(var(--chip-shift,-50%)) scale(1.18); font-weight:800; box-shadow:0 3px 12px color-mix(in srgb, var(--band-danger) 45%, transparent); }
  .grip { position:absolute; top:7px; width:28px; height:44px; margin-left:-14px; z-index:3; touch-action:none; background:transparent; border:0; box-shadow:none; padding:0; }
  .grip:before { content:""; position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:8px; height:32px; border-radius:4px; border:1.5px solid #fff; box-shadow:0 1px 4px rgba(0,0,0,.45); background:var(--band-danger); }
  .grip:after { content:""; position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:2px; height:12px; border-radius:1px; background:rgba(255,255,255,.85); pointer-events:none; }
  .grip.draggable { cursor:grab; }
  .grip.draggable:active { cursor:grabbing; }
  .grip.draggable:active:before { filter:brightness(1.12); }
  .grip:focus-visible:before { outline:2px solid var(--accent); outline-offset:2px; }
  .grip.off:before,.grip.unset:before { background:var(--neutral); opacity:.55; }
  .grip.off:after,.grip.unset:after { opacity:.5; }
  .g-edge { position:absolute; top:40px; left:0; font-size:10px; color:var(--muted); font-variant-numeric:tabular-nums; }
  .g-edge.max { left:auto; right:0; }
  .zone-legend { font-size:11px; color:var(--muted); margin:2px 2px 0; line-height:1.9; }
  .zone-legend i { display:inline-block; width:9px; height:9px; border-radius:3px; margin:0 4px 0 10px; vertical-align:-1px; }
  .zone-legend i:first-of-type { margin-left:0; }
  .zone-legend i.zr { background:var(--band-danger); }
  .zone-legend i.za { background:var(--band-hold); }
  .zone-legend i.zg { background:var(--band-safe); }
  .zone-thresholds-help { font-size:11px; color:var(--muted); margin:6px 2px 0; line-height:1.5; }
  .zone-thresholds-actions { display:flex; align-items:center; justify-content:flex-end; gap:8px; margin-top:11px; flex-wrap:wrap; }
  .zone-thresholds-notice { font-size:11px; color:var(--muted); margin-right:auto; line-height:1.4; }
  .zone-thresholds-actions button { min-height:32px; font-size:12px; font-weight:700; padding:5px 13px; border-radius:8px; border:1px solid var(--line); background:#fff; cursor:pointer; color:var(--ink); }
  .zone-thresholds-actions button:disabled { opacity:.5; cursor:not-allowed; }
  .zone-thresholds-actions button.save { background:var(--accent); border-color:var(--accent); color:#fff; }
  .shell[data-dark] .zone-thresholds-actions button { background:var(--card); color:var(--ink); }
  .shell[data-dark] .zone-thresholds-actions button.save { background:var(--accent); border-color:var(--accent); color:#fff; }
  /* Glass cylinder (old proposal B, ported): vessel keeps the 70×88 (62×66)
     footprint. Layering: vclip (cylinder clip) > water (caustics/stripes
     pseudo-elements, bubbles, ripple = perspective surface with vortex/splash
     rings) < sheen reflection < rim < pour stream < threshold markers. The
     .ripple class keeps its name and animation contract. */
  .vessel { --level:0%;
    position:relative; display:block; width:58px; flex:1; min-height:0;
    border:1px solid #CFD8E3; border-radius:12px;
    background:linear-gradient(180deg,#EEF3F8,#E2E9F1);
    box-shadow:inset 0 2px 10px rgba(35,48,68,.16); }
  .shell[data-dark] .vessel { border-color:#39566E;
    background:linear-gradient(180deg,#233648,#1B2836);
    box-shadow:inset 0 2px 10px rgba(0,0,0,.4); }
  .vclip { position:absolute; inset:0; border-radius:inherit; overflow:hidden; z-index:1; }
  .water { --vt:#63C8F2; --vm:#1F8FE0; --vd:#1668B8;
    position:absolute; left:0; right:0; bottom:0;
    background:linear-gradient(180deg,var(--vt),var(--vm) 42%,var(--vd));
    transition:height .7s cubic-bezier(.2,.7,.25,1); }
  .water.full { --vt:#4FD8A8; --vm:#23C98A; --vd:#149A68; }
  .water.running { --vt:#4FD8A8; --vm:#23C98A; --vd:#149A68; }
  .water.alert { --vt:#E89AA0; --vm:#C23440; --vd:#8E2731; }
  .water::before { content:''; position:absolute; inset:0; mix-blend-mode:screen; opacity:.45;
    background:radial-gradient(circle 10px at 34% 42%,rgba(255,255,255,.34),transparent 66%),
               radial-gradient(circle 8px at 68% 66%,rgba(255,255,255,.26),transparent 66%),
               radial-gradient(circle 13px at 50% 88%,rgba(255,255,255,.2),transparent 66%);
    animation:caustic-drift 7s ease-in-out infinite alternate; }
  @keyframes caustic-drift { to { transform:translate(3px,-4px) scale(1.05); } }
  .water::after { content:''; position:absolute; inset:0; opacity:0; transition:opacity .3s;
    background:repeating-linear-gradient(180deg,transparent 0 9px,rgba(255,255,255,.15) 9px 12px); }
  .water.running::after { opacity:1; animation:flow-rise .75s linear infinite; }
  @keyframes flow-rise { to { background-position:0 -24px; } }
  .bub { position:absolute; left:26%; bottom:2%; width:3.6px; height:3.6px; border-radius:50%; opacity:0;
    background:radial-gradient(circle at 35% 35%,rgba(255,255,255,.95),rgba(255,255,255,.3) 65%,transparent 75%);
    animation:bub-rise 2.6s linear infinite; animation-play-state:paused; }
  .bub.b2 { left:60%; width:4.6px; height:4.6px; animation-duration:3.3s; animation-delay:-1.4s; }
  .water.running .bub { animation-play-state:running; }
  @keyframes bub-rise {
    0% { bottom:2%; transform:translateX(0); opacity:0; }
    12% { opacity:.9; }
    50% { transform:translateX(3px); }
    88% { opacity:.5; }
    100% { bottom:94%; transform:translateX(-2px); opacity:0; } }
  .ripple { position:absolute; left:0; right:0; top:-6px; height:12px; border-radius:50%; z-index:1;
    border-top:2px solid rgba(255,255,255,.65);
    background:radial-gradient(ellipse at 50% 38%,#c9f4f1,var(--vt) 74%);
    box-shadow:inset 0 -2px 3px rgba(0,0,0,.22),0 1px 0 rgba(255,255,255,.45);
    animation:surface-sheen 3s ease-in-out infinite alternate;
    transition:opacity .3s; }
  .water.full .ripple { background:radial-gradient(ellipse at 50% 38%,#d9f9e8,var(--vt) 74%); }
  .water.alert .ripple { background:radial-gradient(ellipse at 50% 38%,#ffe3e2,var(--vt) 74%); }
  /* Alarm switch observed ON: the vessel pulses red (requirement: alarm
     actuation shows a corresponding animation). Old card's group-trigger
     pulse, renamed to the new semantics. */
  .vessel.alarm { animation:alarm-pulse 1.2s ease-in-out infinite; }
  .vessel.alarm .water { --vt:#E89AA0; --vm:#C23440; --vd:#8E2731; }
  .vessel.alarm .water .ripple { background:radial-gradient(ellipse at 50% 38%,#ffe3e2,var(--vt) 74%); }
  @keyframes alarm-pulse {
    0%,100% { box-shadow:0 4px 10px rgba(30,60,70,.14),inset 0 1px 3px rgba(255,255,255,.65),0 0 0 0 rgba(238,97,102,0); }
    50% { box-shadow:0 4px 10px rgba(30,60,70,.14),inset 0 1px 3px rgba(255,255,255,.65),0 0 16px 2px rgba(238,97,102,.75); } }
  @keyframes surface-sheen { to { transform:scaleX(1.02); filter:brightness(1.07); } }
  .vortex { position:absolute; left:50%; top:50%; width:38px; height:10px; margin:-5px 0 0 -19px; border-radius:50%;
    background:conic-gradient(from 0deg,rgba(255,255,255,0) 0 35deg,rgba(255,255,255,.6) 65deg,rgba(255,255,255,0) 110deg 175deg,rgba(255,255,255,.5) 205deg,rgba(255,255,255,0) 250deg 360deg);
    -webkit-mask:radial-gradient(ellipse 62% 62% at 50% 50%,#000 32%,transparent 78%);
    mask:radial-gradient(ellipse 62% 62% at 50% 50%,#000 32%,transparent 78%);
    animation:vortex-spin 1.15s linear infinite; opacity:0; transition:opacity .3s; }
  .water.running .vortex { opacity:1; }
  @keyframes vortex-spin { to { transform:rotate(360deg); } }
  .sr { position:absolute; left:50%; top:50%; width:9px; height:3.4px; margin:-1.7px 0 0 -4.5px; border-radius:50%;
    border:1.3px solid rgba(255,255,255,.9); opacity:0; }
  .water.running .sr { animation:sr-ping .9s ease-out infinite; }
  .water.running .sr.s2 { animation-delay:.45s; }
  @keyframes sr-ping { 0% { transform:scale(.4); opacity:.95; } 100% { transform:scale(2.6); opacity:0; } }
  .sheen { position:absolute; inset:0; border-radius:inherit; z-index:3; pointer-events:none;
    background:linear-gradient(90deg,rgba(255,255,255,.5) 2%,rgba(255,255,255,.06) 16%,transparent 40%,transparent 62%,rgba(255,255,255,.05) 84%,rgba(255,255,255,.42) 98%); }
  .sheen::after { content:''; position:absolute; top:9%; bottom:12%; left:11%; width:1.8px; border-radius:2px; background:rgba(255,255,255,.65); }
  .stream { position:absolute; top:5px; left:50%; margin-left:-6px; width:12px; z-index:5; overflow:hidden;
    border-radius:0 0 3px 3px; opacity:0; transition:opacity .25s;
    background:color-mix(in srgb, var(--vm) 45%, transparent);
    height:calc(100% - var(--level) + 3px); max-height:calc(100% - 6px); }
  .vessel.running .stream { opacity:.95; }
  .stream::after { content:''; position:absolute; inset:0;
    background:repeating-linear-gradient(180deg,transparent 0 3px,rgba(255,255,255,.75) 3px 5px,transparent 5px 8px);
    animation:stream-flow .4s linear infinite; }
  @keyframes stream-flow { to { background-position:0 8px; } }
  /* An empty vessel must not show a floating surface ellipse. */
  .vessel.dry .ripple { opacity:0; }
  .vessel {
    --tick-start:0px; --stem-x:13px;
    --low-tick:clamp(1px, var(--low-mark), 100% - 1px);
    --high-tick:clamp(1px, var(--high-mark), 100% - 1px);
    --low-badge:clamp(9px, var(--low-mark), 100% - 9px);
    --high-badge-min:9px;
  }
  .vessel[data-both-markers] {
    --low-badge:clamp(9px, min(var(--low-mark), (var(--low-mark) + var(--high-mark)) / 2 - 9px), 100% - 27px);
    --high-badge-min:calc(var(--low-badge) + 18px);
  }
  .vessel .low { --ink:#C23440; --tick:var(--low-tick); --badge:var(--low-badge); }
  .vessel .high { --ink:#0E6F63; --tick:var(--high-tick); --badge:clamp(var(--high-badge-min), var(--high-mark), 100% - 9px); }
  .vessel-marker { position:absolute; left:var(--tick-start); width:calc(var(--stem-x) - var(--tick-start) + 1px);
    height:2px; z-index:6; color:var(--ink); border-top:2px solid; bottom:calc(var(--tick) - 1px); pointer-events:none; }
  .marker-connector { position:absolute; inset:0; z-index:6; pointer-events:none; }
  .marker-connector::before,.marker-connector::after { content:''; position:absolute; left:var(--stem-x); background:var(--ink); }
  .marker-connector::before { width:1px; bottom:min(var(--tick), var(--badge));
    height:calc(max(var(--tick), var(--badge)) - min(var(--tick), var(--badge)) + 1px); }
  .marker-connector::after { right:56%; height:1px; bottom:var(--badge); }
  .marker-label { position:absolute; left:44%; z-index:7; transform:translate(-50%,50%);
    font:700 10px/15px system-ui,sans-serif; font-variant-numeric:tabular-nums; color:white; padding:0 4px;
    border-radius:4px; white-space:nowrap; max-width:100%; box-sizing:border-box;
    bottom:var(--badge); background:color-mix(in srgb, var(--ink) 62%, transparent); }
  /* Longer values need room for wide fallback glyphs in the narrow gauge.
     Keep the 16px line box so badge and connector placement stay calibrated. */
  .marker-label[data-value-length="6"] { font-size:10px; }
  .marker-label[data-value-length="7"] { font-size:9px; }
  .vessel.alert { border-color:var(--high-border); animation:vessel-throb 1.35s ease-in-out infinite; }
  @keyframes vessel-throb { 0%,100% { box-shadow:0 0 0 0 rgba(255,48,56,0); } 50% { box-shadow:0 0 0 1px rgba(255,48,56,.55),0 0 14px rgba(255,48,56,.35); } }
  /* Running-state selectors are listed explicitly on purpose: .water.running::after
     and .water.running .sr outrank the plain .water::after / .sr forms, so without
     them the flow stripes and splash rings survive reduced-motion during refill. */
  @media (prefers-reduced-motion: reduce) { .water, .ripple, .water::before, .water::after, .water.running::after, .water.running .sr, .bub, .vortex, .sr, .stream, .stream::after, .sheen, .vessel.alert, .vessel.alarm { animation:none; transition:none; } }
  @container water-console (max-width:360px) {
    .zone-head h2 { font-size:17px; }
    .tanks { grid-template-columns:1fr; }
  }
  @container water-console (max-width:480px) {
    .tank { padding:10px 12px; }
    .tank-body { gap:10px; }
    .chips { gap:4px; font-size:9.5px; }
    .chip, .sw { padding:1px 5px; }
    .cmd-row { gap:4px; }
    .vessel-col { min-height:150px; }
    .vessel { width:46px; }
    .ripple { top:-5px; height:10px; }
    .vortex { width:32px; height:9px; margin:-4.5px 0 0 -16px; }
    .sr { width:8px; height:3px; margin:-1.5px 0 0 -4px; }
    .marker-label { padding-inline:2px; }
    button.reading { font-size:22px; }
    .tank h3 { font-size:13px; }
    .tank .pill { font-size:10px; }
  }
`;
