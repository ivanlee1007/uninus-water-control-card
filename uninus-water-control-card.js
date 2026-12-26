/* UNiNUS Water Control Card v0.2.0 | MIT */
var Q=`
  :host { display:block; min-width:0; }
  .shell {
    container: water-console / inline-size; padding:14px; border-radius:16px;
    border:1px solid var(--line);
    box-shadow:0 14px 35px rgba(20,40,55,.16);
    --bg:#F4F6FA; --card:#FFFFFF; --ink:#202735; --muted:#8591A6; --muted-line:#6b7a8d;
    --line:#DCE3EF; --panel:#EDF1F7; --panel-line:#E6EBF3;
    --accent:#00AEEF; --cyan-bg:#DDF6FD; --good:#086352; --good-bg:#D9F4ED;
    --high:#FF3038; --high-bg:#F4DCDD; --high-border:#FF7078; --low:#175a92;
    --neutral:#5F6E82; --neutral-bg:#EDF1F7; --wait:#b45309; --wait-bg:#fbeed9;
    /* Threshold gauge bands: light derives straight from --high/--wait/--good;
       dark uses darker shades of the same hues so bands stay readable (old
       card contract). */
    --band-danger:var(--high); --band-hold:var(--wait); --band-safe:var(--good);
    --band-a:58%; --band-a2:64%;
    background:var(--bg); color:var(--ink); font:14px/1.45 system-ui,'Microsoft JhengHei',sans-serif;
  }
  .shell[data-dark] {
    box-shadow:0 14px 35px rgba(0,0,0,.45);
    --bg:#17232e; --card:#243442; --ink:#e3eff9; --muted:#b5c7d8; --muted-line:#a3b7c9;
    --line:#496173; --panel:#233648; --panel-line:#39566e;
    --accent:#15638d; --cyan-bg:#25435c; --good:#b3efdc; --good-bg:#274c47;
    --high:#ffd1ca; --high-bg:#623635; --high-border:#8c4a4a; --low:#c3deff;
    --neutral:#d2e3f0; --neutral-bg:#354859; --wait:#ffe0aa; --wait-bg:#574127;
    --band-danger:#b3564e; --band-hold:#c2913c; --band-safe:#3e9668; --band-a:62%; --band-a2:68%;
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
  .pill { font-size:11px; line-height:1.3; font-weight:700; padding:3px 10px; border-radius:999px;
    background:var(--neutral-bg); color:var(--neutral); overflow-wrap:anywhere; white-space:nowrap; }
  .pill.good { background:var(--good-bg); color:var(--good); }
  .pill.high { background:var(--high-bg); color:var(--high); }
  .pill.wait { background:var(--wait-bg); color:var(--wait); }
  .pill.run { background:var(--cyan-bg); color:#0097d8; }
  .notice { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:9px 12px; margin-bottom:10px; }
  .notice ul { margin:4px 0 0; padding-inline-start:18px; }
  .notice code { font-size:.92em; }
  .zone-head { display:flex; align-items:baseline; gap:10px; flex-wrap:wrap; margin:2px 2px 4px; }
  .zone-head h2 { color:var(--ink); font-size:23px; line-height:1.2; font-weight:800; letter-spacing:-.01em; overflow-wrap:anywhere; }
  .zone-pills { display:flex; gap:6px; flex-wrap:wrap; margin-left:auto; }
  .zone-meta { margin:0 2px 2px; font-size:11.5px; color:var(--muted); line-height:1.6; overflow-wrap:anywhere; }
  .tanks { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); gap:12px; margin-top:10px; }
  .tank {
    background:var(--card); border:1px solid var(--line); border-radius:15px; padding:13px 14px 14px; min-width:0;
    display:flex; flex-direction:column;
    box-shadow:0 1px 3px rgba(20,40,55,.06),0 8px 24px rgba(20,40,55,.035);
  }
  .tank-top { display:flex; align-items:flex-start; gap:9px; }
  .tank-title { min-width:0; flex:1; }
  .tank-title .note { margin-top:2px; }
  .tank-pills { display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-end; }
  .dropicon { width:34px; height:34px; border-radius:50%; display:grid; place-items:center; flex:none;
    background:var(--cyan-bg); color:#08B4EE; }
  .dropicon svg { width:17px; height:21px; }
  .dropicon svg path { stroke:#202735; stroke-width:1.4; stroke-linejoin:round; fill:#08B4EE; }
  .tank.refilling .dropicon { animation:drop-pulse 1.6s ease-in-out infinite, rise-flash .9s ease-out 1; }
  @keyframes drop-pulse { 0%,100% { transform:scale(1); opacity:1; } 50% { transform:scale(.88); opacity:.8; } }
  @keyframes rise-flash { 0% { box-shadow:0 0 0 0 rgba(8,180,238,.55); } 100% { box-shadow:0 0 0 12px rgba(8,180,238,0); } }
  /* margin-top:auto pins the vessel row to the card bottom so cylinders in
     one grid row stay top-aligned even when note text wraps to different
     line counts per card (harness visual-review defect, 2026-12-26).
     padding-top keeps the rim (protrudes 6.5px above the vessel box) clear
     of multi-line note text on the tallest card in a row. */
  .readout { display:flex; align-items:center; gap:12px; flex-wrap:nowrap; margin:auto 0 6px; padding-top:8px; }
  button.reading {
    flex:1; display:block; min-width:0; text-align:start; padding:0; border:0; border-radius:5px;
    background:transparent; cursor:pointer; font-size:29px; font-weight:800; letter-spacing:-.045em; line-height:1.05;
  }
  button.reading:hover .value { text-decoration:underline; }
  button.reading:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .value { overflow-wrap:anywhere; }
  .reading small { font-size:12.5px; letter-spacing:0; font-weight:700; color:var(--muted); margin-left:3px; }
  .relation { display:block; font-weight:600; letter-spacing:0; margin-top:5px; overflow-wrap:anywhere; font-size:12px; color:#5F6E82; }
  .relation[data-tone="alarm"] { color:var(--high); font-weight:800; }
  .relation[data-tone="limit"] { color:var(--low); }
  .relation[data-tone="unknown"] { color:var(--wait); }
  .switch-lines { margin-top:2px; font-size:11.5px; color:var(--muted); line-height:1.7; overflow-wrap:anywhere; }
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
  /* Glass cylinder (old proposal B, ported): vessel keeps the 70\xD788 (62\xD766)
     footprint. Layering: vclip (cylinder clip) > water (caustics/stripes
     pseudo-elements, bubbles, ripple = perspective surface with vortex/splash
     rings) < sheen reflection < rim < pour stream < threshold markers. The
     .ripple class keeps its name and animation contract. */
  .vessel { --level:0%;
    position:relative; display:block; width:70px; height:88px; flex:none;
    border:1.6px solid #86a9af; border-radius:50%/9px;
    background:linear-gradient(180deg,#f8fcfc,#edf4f5);
    box-shadow:0 4px 10px rgba(30,60,70,.14),inset 0 1px 3px rgba(255,255,255,.65); }
  .vclip { position:absolute; inset:0; border-radius:inherit; overflow:hidden; z-index:1; }
  .water { --vt:#4abec6; --vm:#20a9b7; --vd:#0c768b;
    position:absolute; left:0; right:0; bottom:0;
    background:linear-gradient(180deg,var(--vt),var(--vm) 42%,var(--vd));
    transition:height .7s cubic-bezier(.2,.7,.25,1); }
  .water.full { --vt:#2bc793; --vm:#10ae7a; --vd:#087955; }
  .water.alert { --vt:#f8878a; --vm:#ee6166; --vd:#b53642; }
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
  .vessel.alarm .water { --vt:#f8878a; --vm:#ee6166; --vd:#b53642; }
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
  /* Rim/surface stay inside the padding box: no horizontal overflow. */
  .rim { position:absolute; left:0; right:0; top:-6.5px; height:14px; border-radius:50%; z-index:4; pointer-events:none;
    border:1.6px solid #86a9af;
    background:linear-gradient(180deg,rgba(255,255,255,.62),rgba(255,255,255,.1) 55%,rgba(140,180,188,.22));
    transition:box-shadow .3s,border-color .3s; }
  .vessel.running .rim { border-color:#5fc8ec; box-shadow:0 0 9px rgba(0,174,239,.65); }
  .stream { position:absolute; top:5px; left:50%; margin-left:-1.7px; width:3.4px; z-index:5; overflow:hidden;
    border-radius:0 0 2px 2px; opacity:0; transition:opacity .25s;
    background:linear-gradient(180deg,#bfeefc,#39b6e8);
    height:calc(100% - var(--level) + 3px); max-height:calc(100% - 6px); }
  .vessel.running .stream { opacity:.95; }
  .stream::after { content:''; position:absolute; inset:0;
    background:repeating-linear-gradient(180deg,transparent 0 3px,rgba(255,255,255,.75) 3px 5px,transparent 5px 8px);
    animation:stream-flow .4s linear infinite; }
  @keyframes stream-flow { to { background-position:0 8px; } }
  /* An empty vessel must not show a floating surface ellipse. */
  .vessel.dry .ripple { opacity:0; }
  .vessel {
    --tick-start:6px; --stem-x:13px;
    --low-tick:clamp(1px, var(--low-mark), 100% - 1px);
    --high-tick:clamp(1px, var(--high-mark), 100% - 1px);
    --low-badge:clamp(9px, var(--low-mark), 100% - 9px);
    --high-badge-min:9px;
  }
  .vessel[data-both-markers] {
    --low-badge:clamp(9px, min(var(--low-mark), (var(--low-mark) + var(--high-mark)) / 2 - 9px), 100% - 27px);
    --high-badge-min:calc(var(--low-badge) + 18px);
  }
  .vessel .low { --ink:#a32938; --tick:var(--low-tick); --badge:var(--low-badge); }
  .vessel .high { --ink:#086352; --tick:var(--high-tick); --badge:clamp(var(--high-badge-min), var(--high-mark), 100% - 9px); }
  .vessel-marker { position:absolute; left:var(--tick-start); width:calc(var(--stem-x) - var(--tick-start) + 1px);
    height:2px; z-index:6; color:var(--ink); border-top:2px solid; bottom:calc(var(--tick) - 1px); pointer-events:none; }
  .marker-connector { position:absolute; inset:0; z-index:6; pointer-events:none; }
  .marker-connector::before,.marker-connector::after { content:''; position:absolute; left:var(--stem-x); background:var(--ink); }
  .marker-connector::before { width:1px; bottom:min(var(--tick), var(--badge));
    height:calc(max(var(--tick), var(--badge)) - min(var(--tick), var(--badge)) + 1px); }
  .marker-connector::after { right:50%; height:1px; bottom:var(--badge); }
  .marker-label { position:absolute; left:50%; z-index:7; transform:translate(-50%,50%);
    font:700 11px/16px system-ui,sans-serif; font-variant-numeric:tabular-nums; color:white; padding:0 4px;
    border-radius:4px; white-space:nowrap; max-width:100%; box-sizing:border-box;
    bottom:var(--badge); background:var(--ink); }
  /* Longer values need room for wide fallback glyphs in the narrow gauge.
     Keep the 16px line box so badge and connector placement stay calibrated. */
  .marker-label[data-value-length="6"] { font-size:10px; }
  .marker-label[data-value-length="7"] { font-size:9px; }
  .vessel.alert { border-color:var(--high-border); animation:vessel-throb 1.35s ease-in-out infinite; }
  @keyframes vessel-throb { 0%,100% { box-shadow:0 0 0 0 rgba(255,48,56,0); } 50% { box-shadow:0 0 0 1px rgba(255,48,56,.55),0 0 14px rgba(255,48,56,.35); } }
  /* Running-state selectors are listed explicitly on purpose: .water.running::after
     and .water.running .sr outrank the plain .water::after / .sr forms, so without
     them the flow stripes and splash rings survive reduced-motion during refill. */
  @media (prefers-reduced-motion: reduce) { .water, .ripple, .water::before, .water::after, .water.running::after, .water.running .sr, .bub, .vortex, .sr, .stream, .stream::after, .rim, .sheen, .vessel.alert, .vessel.alarm, .tank.refilling .dropicon { animation:none; transition:none; } }
  @container water-console (max-width:370px) {
    .zone-head h2 { font-size:17px; }
  }
  @container water-console (max-width:480px) {
    .vessel { width:62px; height:66px; }
    .rim { top:-6px; height:12px; }
    .ripple { top:-5px; height:10px; }
    .vortex { width:32px; height:9px; margin:-4.5px 0 0 -16px; }
    .sr { width:8px; height:3px; margin:-1.5px 0 0 -4px; }
    .marker-label { padding-inline:2px; }
    button.reading { font-size:22px; }
    .tank h3 { font-size:13px; }
    .tank .pill { font-size:10px; }
  }
`;var re="uninus-water-control-card";var ee="\u88DC\u6C34\u63A7\u5236",ge=new Set(["input_number","number"]),te=new Set(["switch","input_boolean"]),fe=new Set(["sensor","input_number","number"]),be=/^[a-z0-9_]+\.[a-z0-9_]+$/,me=new Set(["","unknown","unavailable","none"]),F=Object.freeze({unavailable:"\u6DB2\u4F4D\u8B80\u503C\u7121\u6CD5\u53D6\u5F97",alarm:"\u544A\u8B66\u4E2D",above:"\u2191 \u9AD8\u65BC\u88DC\u6C34\u9580\u6ABB",below:"\u2193 \u4F4E\u65BC\u88DC\u6C34\u9580\u6ABB",inside:"\u6C34\u4F4D\u5728\u88DC\u6C34\u9580\u6ABB\u5167",unconfigured:"\u88DC\u6C34\u9580\u6ABB\u672A\u8A2D\u5B9A"}),ae=Object.freeze({on:"\u958B",off:"\u95DC",unknown:"\u7121\u6CD5\u53D6\u5F97"});function I(i){return i==null?"\u672A\u7D81\u5B9A":ae[i]??ae.unknown}function ie(i){return`\u6C34\u4F4D\u91CF\u7A0B\uFF1A0\u2013${i} m`}function oe(){return{}}function G(i,e,t){if(typeof i!="string"||!be.test(i))return`${t}\u4E0D\u662F\u6709\u6548\u7684 entity id\uFF1A${String(i)}`;let a=i.split(".")[0];return e.has(a)?null:`${t}\u5FC5\u9808\u662F ${[...e].join("\uFF0F")} \u7DB2\u57DF\uFF1A${i}`}function se(i){let e=[],t={zone_name:ee,thresholds:{},shared_alarm_switch:null,tanks:[]},a=i&&typeof i=="object"?i:{};t.zone_name=typeof a.zone_name=="string"&&a.zone_name.trim()?a.zone_name.trim():ee;let r=a.thresholds&&typeof a.thresholds=="object"?a.thresholds:{};for(let d of["refill_low","refill_high","alarm_low","alarm_high"]){let p=r[d];if(p==null||p==="")continue;let h=G(p,ge,`\u9580\u6ABB entity\uFF08${d}\uFF09`);h?e.push(h):t.thresholds[d]=p}let n=r.refill_low!==void 0&&r.refill_low!==null&&r.refill_low!=="",c=r.refill_high!==void 0&&r.refill_high!==null&&r.refill_high!=="";n!==c&&e.push("\u88DC\u6C34\u9580\u6ABB\u9700\u6210\u5C0D\u8A2D\u5B9A\uFF1Arefill_low \u8207 refill_high \u5FC5\u9808\u540C\u6642\u7D81\u5B9A\u6216\u540C\u6642\u7559\u7A7A");let l=a.shared_alarm_switch;if(l!=null&&l!==""){let d=G(l,te,"\u5171\u7528\u544A\u8B66\u958B\u95DC");d?e.push(d):t.shared_alarm_switch=l}return(Array.isArray(a.tanks)?a.tanks:[]).forEach((d,p)=>{let h=d&&typeof d=="object"?d:{},m=typeof h.name=="string"&&h.name.trim()?h.name.trim():`\u6C34\u6876 ${p+1}`,b=typeof h.note=="string"?h.note.trim():"",w={id:`tank-${p}`,name:m,note:b,level:null,refill_switch:null,alarm_switch:null,scale_max:3};if(!h.level)e.push(`${m}\uFF1A\u7F3A\u5C11\u6DB2\u4F4D\u611F\u6E2C\u5668\uFF08level\uFF0C\u5FC5\u9808\uFF09`);else{let f=G(h.level,fe,`${m} \u6DB2\u4F4D\u611F\u6E2C\u5668`);f?e.push(f):w.level=h.level}for(let f of["refill_switch","alarm_switch"]){let _=h[f];if(_==null||_==="")continue;let u=G(_,te,`${m} ${f==="refill_switch"?"\u88DC\u6C34\u958B\u95DC":"\u544A\u8B66\u958B\u95DC"}`);u?e.push(u):w[f]=_}if(h.scale_max!==void 0&&h.scale_max!==null&&h.scale_max!==""){let f=Number(h.scale_max);!Number.isFinite(f)||f<=0?e.push(`${m}\uFF1Ascale_max \u5FC5\u9808\u662F\u6B63\u6578`):w.scale_max=f}t.tanks.push(w)}),{config:t,errors:e}}function D(i,e){if(!e)return null;let t=i?.[e];if(!t)return null;let a=String(t.state??"").trim();if(!a||me.has(a.toLowerCase()))return null;let r=Number(a);return Number.isFinite(r)?r:null}function Y(i,e){if(!e)return null;let t=i?.[e];return t?t.state==="on"?"on":t.state==="off"?"off":"unknown":"unknown"}function R(i){if(!Number.isFinite(i))return"--";let e=i.toFixed(2);return e.length<=6?e:i.toExponential(1).replace("e+","e")}function le(i,e,t){let a=Number.isFinite(e.scale_max)&&e.scale_max>0?e.scale_max:3,r=D(t,e.level),n=r!==null,c=n?Math.min(a,Math.max(0,r)):0,l=D(t,i.thresholds.refill_low),s=D(t,i.thresholds.refill_high),d=Y(t,e.refill_switch),p=Y(t,e.alarm_switch),h=d==="on",m=p==="on",b=l!==null&&s!==null,w=n&&b&&r>=s,f=n&&b&&r<l,_=h&&!f,A=n&&c<=.01,u=[l!==null&&l>=0&&l<=a?{kind:"low",value:l,caption:"\u88DC\u6C34\u4F4E\u9580\u6ABB"}:null,s!==null&&s>=0&&s<=a?{kind:"high",value:s,caption:"\u88DC\u6C34\u9AD8\u9580\u6ABB"}:null],x;return m?x={text:F.alarm,tone:"alarm"}:n?b&&r>s?x={text:F.above,tone:"limit"}:b&&r<l?x={text:F.below,tone:"limit"}:b?x={text:F.inside,tone:""}:x={text:F.unconfigured,tone:"unknown"}:x={text:F.unavailable,tone:"unknown"},{id:e.id,name:e.name,note:e.note,levelEntity:e.level,refillSwitchEntity:e.refill_switch,alarmSwitchEntity:e.alarm_switch,scaleMax:a,level:r,measurable:n,clamped:c,percent:c/a*100,refillLow:l,refillHigh:s,markers:u,full:w,alert:f,refillOn:h,alarmOn:m,waterRunning:_,dry:A,relation:x,refillSwitch:d,alarmSwitch:p}}function de(i,e,t){let a=Y(t,i.shared_alarm_switch),r=n=>e.filter(n).length;return{tankCount:e.length,refilling:r(n=>n.refillOn),alarming:r(n=>n.alarmOn),sharedAlarm:a,sharedAlarmOn:a==="on",refillLow:D(t,i.thresholds.refill_low),refillHigh:D(t,i.thresholds.refill_high),alarmLow:D(t,i.thresholds.alarm_low),alarmHigh:D(t,i.thresholds.alarm_high)}}var ne=.05,pe=["refillLo","refillHi","alarmLo","alarmHi"],xe={refillLo:"refill_low",refillHi:"refill_high",alarmLo:"alarm_low",alarmHi:"alarm_high"};function H(i){let e=3;for(let r of i.tanks??[])Number.isFinite(r.scale_max)&&r.scale_max>0&&(e=Math.min(e,r.scale_max));let[t,a]=e.toExponential().split("e");return+`${t.slice(0,16)}e${a}`}function ce(i){return Math.round(i*20)/20===i}function ve(i){return Math.round(Math.round(i/ne)*ne*100)/100}function V(i,e){return Number.isFinite(i)&&e?Math.max(0,Math.min(100,i/e*100)):0}function O(i){let e=i.toFixed(2);return Number(e)===i?e:String(i)}function we(i){let e=String(i??"").split(".")[0];return e==="input_number"||e==="number"?{domain:e,service:"set_value"}:null}function X(i,e){let t=i?.thresholds??{},a=c=>c?D(e,c):null,r={refillLo:!!t.refill_low,refillHi:!!t.refill_high,alarmLo:!!t.alarm_low,alarmHi:!!t.alarm_high},n={refillLo:a(t.refill_low),refillHi:a(t.refill_high),alarmLo:a(t.alarm_low),alarmHi:a(t.alarm_high),bound:r};for(let c of pe)n.readable=n.readable??{},n.readable[c]=r[c]&&n[c]!==null;return n}function he(i,e,t,a,r){let n=r?ve(e):e;return Number.isFinite(n)||(n=0),n=Math.max(0,Math.min(t,n)),i==="lo"&&Number.isFinite(a)?n=Math.min(n,a):i==="hi"&&Number.isFinite(a)&&(n=Math.max(n,a)),n}function C(i,e,t){return e?.[t]??i?.[t]??null}function _e(i,e,t){let a=[];for(let r of pe){if(!e?.bound?.[r])continue;let n=t?.[r];if(n==null)continue;let c=e[r];if(c!==null&&Math.abs(n-c)<=1e-9)continue;let l=i.thresholds[xe[r]];a.push({side:r,entityId:l,value:Math.round(n*100)/100})}return a}function W(i,e,t){let a=[];for(let r of _e(i,e,t)){let n=we(r.entityId);n&&a.push({...r,domain:n.domain,service:n.service})}return a}function ue(i,e){let t=Number(i?.[e]?.attributes?.step);return Number.isFinite(t)&&t>0?t/2+1e-9:.005}var ke=i=>String(i??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),o=(i,e)=>{let t=document.createElement(i);return e&&(t.className=e),t},g=(i,e)=>{i.textContent!==e&&(i.textContent=e)},ye='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#08B4EE" d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',ze="0.2.0",q=[{key:"refill",title:"\u88DC\u6C34\u9580\u6ABB\uFF08m\uFF09",sides:[{side:"lo",label:"\u88DC\u6C34\u4E0B\u9650",draftKey:"refillLo",unit:"\u4E0B\u9650"},{side:"hi",label:"\u88DC\u6C34\u4E0A\u9650",draftKey:"refillHi",unit:"\u4E0A\u9650"}],legend:[["zr","\u4F4E\u65BC\u4E0B\u9650\xB7\u9700\u88DC\u6C34"],["za","\u5E36\u5167\xB7\u7DAD\u6301"],["zr","\u9AD8\u65BC\u4E0A\u9650\xB7\u904E\u88DC"]]},{key:"alarm",title:"\u544A\u8B66\u9580\u6ABB\uFF08m\uFF09",sides:[{side:"lo",label:"\u4F4E\u544A\u8B66\u9580\u6ABB",draftKey:"alarmLo",unit:"\u4F4E"},{side:"hi",label:"\u9AD8\u544A\u8B66\u9580\u6ABB",draftKey:"alarmHi",unit:"\u9AD8"}],legend:[["zr","\u4F4E\u65BC\u4F4E\u544A\u8B66"],["zg","\u5B89\u5168\u5340\u9593"],["zr","\u9AD8\u65BC\u9AD8\u544A\u8B66"]]}],P=class extends HTMLElement{static getStubConfig(){return oe()}constructor(){super(),this._root=this.attachShadow({mode:"open"}),this._root.innerHTML=`<style>${Q}</style><div class="shell"></div>`,this._shell=this._root.querySelector(".shell"),this._config=null,this._errors=[],this._hass=null,this._slots=[],this._built=!1,this._refs=null,this._thr=null,this._thrDraft=null,this._thrBusy=!1,this._thrNotice="",this._gaugeDrag=null}setConfig(e){let{config:t,errors:a}=se(e);this._config=t,this._errors=a,this._thrDraft=null,this._thrBusy=!1,this._thrNotice="",this._gaugeDrag=null,this._build()}set hass(e){this._hass=e,this._update()}connectedCallback(){this._config&&!this._built?this._build():this._update()}_build(){this._built=!0;let e=this._shell;e.innerHTML="";let t=o("div","pagehead"),a=o("span","brand");a.textContent="UNiNUS WATER CONTROL";let r=o("span","dim");r.textContent=`v${ze}`,t.append(a,r),e.append(t);let n=o("header","zone-head"),c=o("h2"),l=o("div","zone-pills"),s=o("span","pill"),d=o("span","pill run");d.hidden=!0;let p=o("span","pill high");p.hidden=!0;let h=o("span","pill high");h.hidden=!0,l.append(s,d,p,h),n.append(c,l),e.append(n);let m=o("div","notice");m.hidden=!0,e.append(m);let b=o("p","zone-meta");e.append(b),this._thr=this._buildThresholds(),e.append(this._thr.details);let w=o("div","tanks");e.append(w),this._refs={zoneTitle:c,pillTanks:s,pillRefill:d,pillAlarm:p,pillShared:h,notice:m,meta:b,grid:w},this._slots=this._config.tanks.map(f=>this._newTank(f,w)),this._update()}_buildThresholds(){let e=this._config.zone_name,t=o("details","zone-thresholds"),a=o("summary");a.setAttribute("aria-label","\u5171\u7528\u9580\u6ABB\uFF0C\u5C55\u958B\u6216\u6536\u6298");let r=o("span","summary-label");g(r,"\u5171\u7528\u9580\u6ABB");let n=u=>{let x=o("span","chip"),E=o("span","chip-k");g(E,u);let v=o("span");return g(v,"\u2014"),x.append(E,v),{chip:x,chipValue:v}},c=n("\u88DC\u6C34"),l=n("\u4F4E\u544A\u8B66"),s=n("\u9AD8\u544A\u8B66"),d=o("span","caret");d.setAttribute("aria-hidden","true"),g(d,"\u25BE"),a.append(r,c.chip,l.chip,s.chip,d);let p=o("div","zone-thresholds-panel"),h={},m={};for(let u of q){let x=o("section","tg-group");x.dataset.group=u.key;let E=o("h3");g(E,u.title);let v=o("span","dirty-pill");g(v,"\u672A\u5132\u5B58"),v.hidden=!0,E.append(v);let z=o("div","gauge-wrap");z.dataset.gauge=u.key;let k=o("div","gauge");k.setAttribute("aria-hidden","true"),z.append(k);let y={},T={};for(let{side:$,label:K,draftKey:M,unit:B}of u.sides){let S=o("span","gchip");S.dataset.chip=`${u.key}:${$}`,S.setAttribute("aria-hidden","true"),g(S,"\u2014"),z.append(S),y[$]={node:S,unit:B};let L=o("div","grip");L.dataset.grip=`${u.key}:${$}`,L.setAttribute("role","slider"),L.setAttribute("tabindex","-1"),L.setAttribute("aria-disabled","true"),L.setAttribute("aria-label",`${e} \xB7 ${K}`),L.setAttribute("aria-valuemin","0"),L.setAttribute("aria-valuemax","0"),L.setAttribute("aria-valuenow","0"),L.setAttribute("aria-orientation","horizontal"),z.append(L),T[$]={node:L,draftKey:M},this._attachGaugeGestures(u.key,$,M,L,S,k)}let N=o("span","g-edge");g(N,"0");let Z=o("span","g-edge max");z.append(N,Z);let j=o("p","zone-legend"),J=o("span");g(J,"\u8272\u5E36\uFF1A"),j.append(J);for(let[$,K]of u.legend){let M=o("i",$);M.setAttribute("aria-hidden","true");let B=o("span");g(B,K),j.append(M,B)}x.append(E,z,j),p.append(x),h[u.key]={band:k,chips:y,grips:T,edgeMax:Z},m[u.key]=v}let b=o("p","zone-thresholds-help");g(b,"\u9580\u6ABB\u5BE6\u9AD4\u662F\u55AE\u4E00\u771F\u76F8\u4F86\u6E90\uFF1A\u62D6\u66F3\u6216\u9375\u76E4\u8ABF\u6574\u53EA\u6539\u8349\u7A3F\uFF0C\u6309\u300C\u5132\u5B58\u9580\u6ABB\u300D\u624D\u5BEB\u5165\u5BE6\u9AD4\u4E26\u8B80\u56DE\u78BA\u8A8D\u3002\u544A\u8B66\u65B9\u5411\u50C5\u5728\u7D81\u5B9A\u5BE6\u9AD4\u6642\u53EF\u7DE8\u8F2F\uFF1B\u5BE6\u9AD4\u7121\u6CD5\u8B80\u53D6\u6642\u63E1\u628A\u505C\u7528\u3002");let w=o("div","zone-thresholds-actions"),f=o("span","zone-thresholds-notice");f.setAttribute("role","status"),f.setAttribute("aria-live","polite");let _=o("button");_.type="button",g(_,"\u53D6\u6D88\u4FEE\u6539");let A=o("button","save");return A.type="button",g(A,"\u5132\u5B58\u9580\u6ABB"),_.addEventListener("click",()=>this._cancelThresholdDraft()),A.addEventListener("click",()=>void this._saveThresholds()),w.append(f,_,A),p.append(b,w),t.append(a,p),{details:t,summaryLabel:r,gauges:h,pills:m,chipRefill:c.chipValue,chipAlarmLo:l.chipValue,chipAlarmHi:s.chipValue,notice:f,cancel:_,save:A}}_newTank(e,t){let a=o("article","tank");a.dataset.tankId=e.id;let r=o("header","tank-top"),n=o("span","dropicon");n.innerHTML=ye;let c=o("div","tank-title"),l=o("h3"),s=o("p","dim note");s.hidden=!0,c.append(l,s);let d=o("div","tank-pills"),p=o("span","pill run");p.textContent="\u88DC\u6C34\u4E2D",p.hidden=!0;let h=o("span","pill high");h.textContent="\u544A\u8B66\u4E2D",h.hidden=!0,d.append(p,h),r.append(n,c,d),a.append(r);let m=o("div","readout"),b=o("span","vessel");b.setAttribute("role","meter"),b.setAttribute("aria-valuemin","0");let w=o("span","vclip"),f=o("span","water"),_=o("span","ripple");_.append(o("span","vortex"),o("span","sr"),o("span","sr s2")),f.append(o("span","bub b1"),o("span","bub b2"),_),w.append(f),b.append(w,o("span","sheen"),o("span","stream"),o("span","rim"));let A=["low","high"].map(k=>{let y=o("span",`vessel-marker ${k}`);y.setAttribute("aria-hidden","true");let T=o("span",`marker-connector ${k}`);T.setAttribute("aria-hidden","true");let N=o("span",`marker-label ${k}`);return N.setAttribute("aria-hidden","true"),b.append(y,T,N),{kind:k,line:y,connector:T,label:N}}),u=o("button","reading");u.type="button";let x=o("span","value"),E=o("small");E.textContent=" m";let v=o("span","relation");u.append(x,E,v),u.addEventListener("click",()=>this._moreInfo(e.level)),m.append(b,u),a.append(m);let z=o("p","switch-lines");return a.append(z),t.append(a),{host:a,title:l,note:s,pillRun:p,pillAlarm:h,vessel:b,water:f,markers:A,value:x,unit:E,relation:v,switchLines:z}}_update(){if(!this._built||!this._config||!this._hass)return;let e=this._shell,t=this._refs,a=this._config,r=this._hass.states??{};e.toggleAttribute("data-dark",this._hass.themes?.darkMode===!0),g(t.zoneTitle,a.zone_name);let n=a.tanks.map(l=>le(a,l,r)),c=de(a,n,r);g(t.pillTanks,`${c.tankCount} \u6876`),t.pillRefill.hidden=c.refilling===0,g(t.pillRefill,`\u88DC\u6C34\u4E2D ${c.refilling}`),t.pillAlarm.hidden=c.alarming===0,g(t.pillAlarm,`\u544A\u8B66\u4E2D ${c.alarming}`),t.pillShared.hidden=!c.sharedAlarmOn,g(t.pillShared,"\u5171\u7528\u544A\u8B66\u4E2D"),this._updateNotice(),g(t.meta,this._metaText(c)),n.forEach((l,s)=>this._paintTank(this._slots[s],l)),this._paintThresholds()}_updateNotice(){let e=this._refs.notice,t=this._errors;t.length?(e.hidden=!1,e.innerHTML=`<strong>\u5361\u7247\u8A2D\u5B9A\u6709\u554F\u984C\uFF08${t.length}\uFF09\uFF1A</strong><ul>${t.map(a=>`<li>${ke(a)}</li>`).join("")}</ul>`):this._config.tanks.length?(e.hidden=!0,e.innerHTML=""):(e.hidden=!1,e.innerHTML="\u5C1A\u672A\u8A2D\u5B9A\u6C34\u6876\uFF1A\u5728\u5361\u7247\u8A2D\u5B9A\u7684 <code>tanks</code> \u52A0\u5165\u6C34\u6876\uFF08<code>name</code>\u3001<code>level</code> \u5FC5\u586B\uFF09\uFF0C\u6309\u300C\u5132\u5B58\u300D\u5F8C\u986F\u793A\u3002")}_metaText(e){let t=[],a=(r,n,c)=>{Number.isFinite(n)&&Number.isFinite(c)&&t.push(`${r}\uFF1A\u4E0B ${R(n)} m \u30FB \u4E0A ${R(c)} m`)};return a("\u88DC\u6C34\u9580\u6ABB",e.refillLow,e.refillHigh),a("\u544A\u8B66\u9580\u6ABB",e.alarmLow,e.alarmHigh),e.sharedAlarm!==null&&t.push(`\u5171\u7528\u544A\u8B66\u958B\u95DC\uFF1A${I(e.sharedAlarm)}`),t.length?t.join("\uFF5C"):"\u9580\u6ABB\u8207\u5171\u7528\u958B\u95DC\u5C1A\u672A\u7D81\u5B9A\uFF08\u898B README \u8A2D\u5B9A\u8AAA\u660E\uFF09"}_paintTank(e,t){g(e.title,t.name),e.note.hidden=!t.note,g(e.note,t.note),e.pillRun.hidden=!t.refillOn,e.pillAlarm.hidden=!t.alarmOn;let a=e.vessel;a.style.setProperty("--level",`${t.percent}%`),e.water.style.height=`${t.percent}%`,e.water.classList.toggle("full",t.full),e.water.classList.toggle("alert",t.alert),e.water.classList.toggle("running",t.waterRunning),a.classList.toggle("alert",t.alert),a.classList.toggle("running",t.waterRunning),a.classList.toggle("alarm",t.alarmOn),a.classList.toggle("dry",t.dry),e.host.classList.toggle("refilling",t.refillOn),a.setAttribute("aria-valuemax",String(t.scaleMax)),a.setAttribute("aria-valuenow",String(Number(t.clamped.toFixed(2)))),a.setAttribute("aria-label",`${t.name}\uFF0C${ie(t.scaleMax)}`);let r=[];e.markers.forEach((n,c)=>{let l=t.markers[c],s=t.measurable&&l;if(n.line.hidden=n.connector.hidden=n.label.hidden=!s,!s)return;a.style.setProperty(`--${n.kind}-mark`,`${l.value/t.scaleMax*100}%`);let d=R(l.value);n.label.dataset.valueLength=String(d.length),g(n.label,`${n.kind==="low"?"\u4E0B":"\u4E0A"} ${d}`),n.label.title=`${l.caption} ${l.value} m`,r.push(n.label.title)}),a.toggleAttribute("data-both-markers",r.length===2),r.length?a.setAttribute("aria-description",r.join("\uFF0C")):a.removeAttribute("aria-description"),g(e.value,t.measurable?R(t.level):"--"),e.unit.hidden=!t.measurable,g(e.relation,t.relation.text),t.relation.tone?e.relation.dataset.tone=t.relation.tone:delete e.relation.dataset.tone,g(e.switchLines,`\u88DC\u6C34\u958B\u95DC\uFF1A${I(t.refillSwitch)} \u30FB \u544A\u8B66\u958B\u95DC\uFF1A${I(t.alarmSwitch)}`)}_thresholdContext(){let e=this._hass?.states??{},t=X(this._config,e),a=W(this._config,t,this._thrDraft),r=typeof this._hass?.callService=="function"&&this._hass.connected!==!1;return{view:t,changes:a,serviceReady:r}}_paintThresholds(){let e=this._thr;if(!e||!this._config)return;let{view:t,changes:a,serviceReady:r}=this._thresholdContext(),n=H(this._config),c=new Set(a.map(s=>s.side));g(e.summaryLabel,a.length?"\u5171\u7528\u9580\u6ABB\uFF08\u8349\u7A3F\uFF09":"\u5171\u7528\u9580\u6ABB");let l=(s,d,p,h)=>{if(!p&&!h)return"\u672A\u7D81\u5B9A";let m=b=>b===null?"\u2014":O(b);return`${m(C(t,this._thrDraft,s))}\u2013${m(C(t,this._thrDraft,d))}`};g(e.chipRefill,l("refillLo","refillHi",t.bound.refillLo,t.bound.refillHi)),g(e.chipAlarmLo,this._alarmChipText("alarmLo",t)),g(e.chipAlarmHi,this._alarmChipText("alarmHi",t));for(let s of q){let d=e.gauges[s.key],p={};for(let{side:u,draftKey:x}of s.sides)p[u]=C(t,this._thrDraft,x);let h={},m={};for(let{side:u,draftKey:x}of s.sides)h[u]=t.bound[x],m[u]=t.readable[x];let b=V(p.lo,n),w=V(p.hi,n),f="color-mix(in srgb,var(--band-danger) var(--band-a),transparent)",_=s.key==="refill"?"color-mix(in srgb,var(--band-hold) var(--band-a2),transparent)":"color-mix(in srgb,var(--band-safe) var(--band-a),transparent)";d.band.style.background=`linear-gradient(90deg,${f} 0%,${f} ${b}%,${_} ${b}%,${_} ${w}%,${f} ${w}%,${f} 100%)`,g(d.edgeMax,`${n}m`);let A=Number.isFinite(p.lo)&&Number.isFinite(p.hi)&&p.lo===p.hi;for(let{side:u,draftKey:x,unit:E}of s.sides){let v=p[u],z=h[u]&&m[u]&&!this._thrBusy,k=V(v,n),y=d.grips[u].node;y.style.left=`${k}%`,y.setAttribute("aria-valuemax",String(n)),y.setAttribute("aria-valuenow",String(Number.isFinite(v)?v:0)),y.setAttribute("aria-valuetext",h[u]?v===null?"\u7121\u6CD5\u53D6\u5F97":`${O(v)} m`:"\u672A\u7D81\u5B9A"),y.setAttribute("aria-disabled",z?"false":"true"),y.setAttribute("tabindex",z?"0":"-1"),y.classList.toggle("draggable",z),y.classList.toggle("unset",!h[u]||v===null);let T=d.chips[u].node;T.style.setProperty("--chip-shift",k<12?"0%":k>88?"-100%":"-50%"),T.style.left=A?`calc(${k}% ${u==="lo"?"-":"+"} 34px)`:`${k}%`,T.classList.toggle("unset",!h[u]||v===null),g(T,h[u]?v===null?"\u7121\u6CD5\u53D6\u5F97":`${O(v)} ${E}`:"\u672A\u7D81\u5B9A")}e.pills[s.key].hidden=!s.sides.some(({draftKey:u})=>c.has(u))}g(e.notice,this._thrNotice),e.save.disabled=this._thrBusy||!a.length||!r,e.cancel.disabled=this._thrBusy||!this._thrDraft}_alarmChipText(e,t){if(!t.bound[e])return"\u672A\u7D81\u5B9A";let a=C(t,this._thrDraft,e);return a===null?"\u7121\u6CD5\u53D6\u5F97":O(a)}_setGaugeDraft(e,t,a,r){if(this._thrBusy||!this._config)return;let{view:n}=this._thresholdContext(),l=q.find(h=>h.key===e).sides.find(h=>h.side!==t),s=C(n,this._thrDraft,l.draftKey),d=H(this._config),p=he(t,r,d,s,ce(d));this._thrDraft={...this._thrDraft??{},[a]:p},this._paintThresholds()}_attachGaugeGestures(e,t,a,r,n,c){r.addEventListener("pointerdown",s=>{if(!(this._thrBusy||r.getAttribute("aria-disabled")==="true")){s.preventDefault(),this._gaugeDrag={grip:r,chip:n,band:c,groupKey:e,side:t,draftKey:a};try{r.setPointerCapture(s.pointerId)}catch{}r.focus({preventScroll:!0}),n.classList.add("live"),this._dragGaugeTo(s)}}),r.addEventListener("pointermove",s=>{this._gaugeDrag?.grip===r&&(s.preventDefault(),this._dragGaugeTo(s))});let l=s=>{if(this._gaugeDrag?.grip===r){n.classList.remove("live");try{r.releasePointerCapture(s.pointerId)}catch{}this._gaugeDrag=null}};r.addEventListener("pointerup",l),r.addEventListener("pointercancel",l),r.addEventListener("keydown",s=>this._keyGauge(e,t,a,r,s))}_dragGaugeTo(e){let t=this._gaugeDrag;if(!t)return;if(!t.grip.isConnected){this._gaugeDrag=null;return}let a=t.band.getBoundingClientRect();if(!a.width)return;let r=H(this._config),n=Math.max(0,Math.min(1,(e.clientX-a.left)/a.width));this._setGaugeDraft(t.groupKey,t.side,t.draftKey,n*r)}_keyGauge(e,t,a,r,n){if(this._thrBusy||r.getAttribute("aria-disabled")==="true")return;let{view:c}=this._thresholdContext(),l=H(this._config),s=C(c,this._thrDraft,a),d=Number.isFinite(s)?s:0,p=null;if(n.key==="ArrowRight"||n.key==="ArrowUp")p=d+.05;else if(n.key==="ArrowLeft"||n.key==="ArrowDown")p=d-.05;else if(n.key==="PageUp")p=d+.5;else if(n.key==="PageDown")p=d-.5;else if(n.key==="Home")p=0;else if(n.key==="End")p=l;else return;n.preventDefault(),this._setGaugeDraft(e,t,a,p)}_cancelThresholdDraft(){this._thrBusy||(this._thrDraft=null,this._thrNotice="",this._paintThresholds())}async _saveThresholds(){if(this._thrBusy)return;let e=this._config,{view:t,serviceReady:a}=this._thresholdContext(),r=W(e,t,this._thrDraft);if(!r.length)return;if(!a){this._thrNotice="\u7121\u6CD5\u9023\u7DDA Home Assistant\uFF0C\u672A\u5BEB\u5165\u4EFB\u4F55\u9580\u6ABB\u3002",this._paintThresholds();return}this._thrBusy=!0,this._thrNotice="\u6B63\u5728\u5BEB\u5165\u9580\u6ABB\u4E26\u8B80\u56DE\u78BA\u8A8D\u2026",this._paintThresholds();let n=()=>this._hass?.states??{};try{for(let s of r)await this._hass.callService(s.domain,s.service,{entity_id:s.entityId,value:s.value});let c=Date.now()+4e3,l=!1;for(;Date.now()<c;){let s=X(e,n());if(l=r.every(d=>{let p=s[d.side];return p!==null&&Math.abs(p-d.value)<=ue(n(),d.entityId)}),l)break;await new Promise(d=>setTimeout(d,100))}if(e!==this._config)return;l?(this._thrDraft=null,this._thrNotice="\u5DF2\u5132\u5B58\u4E26\u8B80\u56DE\u78BA\u8A8D\u3002"):this._thrNotice="\u8B80\u56DE\u8D85\u6642\uFF1A\u7121\u6CD5\u78BA\u8A8D\u9580\u6ABB\u5DF2\u5957\u7528\uFF0C\u8ACB\u6838\u5C0D\u5BE6\u9AD4\u72C0\u614B\u5F8C\u91CD\u8A66\u3002"}catch{if(e!==this._config)return;this._thrNotice="\u5BEB\u5165\u5931\u6557\uFF1A\u7121\u6CD5\u78BA\u8A8D\u9580\u6ABB\u5DF2\u5957\u7528\uFF0C\u8ACB\u6838\u5C0D\u5BE6\u9AD4\u72C0\u614B\u5F8C\u91CD\u8A66\u3002"}finally{e===this._config&&(this._thrBusy=!1,this._paintThresholds())}}_moreInfo(e){e&&this.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:e}}))}};var U=re,Ae="0.2.0";customElements.get(U)||customElements.define(U,P);window.customCards=window.customCards||[];window.customCards.some(i=>i.type===U)||window.customCards.push({type:U,name:"UNiNUS Water Control Card",description:"\u6EAB\u5BA4\u88DC\u6C34\u63A7\u5236\u5361\u7247\uFF1A\u6C34\u6876\u52D5\u756B\u3001\u6DB2\u4F4D\u8207\u9580\u6ABB\u986F\u793A\uFF1B\u63A7\u5236\u908F\u8F2F\u7531\u6EAB\u5BA4\u898F\u5247\u5F15\u64CE\u8655\u7406\u3002",documentationURL:"https://github.com/ivanlee1007/uninus-water-control-card"});console.info(`%c UNiNUS WATER CONTROL CARD %c v${Ae} `,"color:#0d3446;background:#7fd4f7;font-weight:800;padding:3px 6px","color:#fff;background:#14536b;padding:3px 6px");
