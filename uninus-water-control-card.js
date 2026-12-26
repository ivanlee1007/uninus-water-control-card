/* UNiNUS Water Control Card v0.3.0 | MIT */
var ne=`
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
  /* ---- Phase 3: mode pill + per-tank manual commands + confirm dialog ---- */
  .mode-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin:8px 2px 0; }
  .mode-pill { display:inline-flex; align-items:center; gap:6px; min-height:32px; padding:4px 14px; border-radius:999px; border:1px solid var(--line); background:var(--panel); color:var(--ink); font-size:12.5px; font-weight:750; cursor:default; }
  .mode-pill:before { content:""; width:8px; height:8px; border-radius:50%; background:var(--neutral); flex:none; }
  .mode-pill[data-mode="auto"]:before { background:var(--good); }
  .mode-pill[data-mode="manual"]:before { background:var(--accent); }
  .mode-pill[data-mode="unknown"]:before { background:var(--wait); }
  .mode-pill.toggleable { cursor:pointer; border-color:var(--accent); }
  .mode-pill.toggleable:hover { background:var(--cyan-bg); }
  .mode-pill.toggleable:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .mode-pill:disabled { opacity:.75; }
  .mode-status { font-size:11.5px; color:var(--muted); line-height:1.4; }
  .mode-status[data-tone="warn"] { color:var(--wait); }
  .cmd-row { display:flex; gap:8px; flex-wrap:wrap; margin-top:8px; }
  .cmd-btn { min-height:34px; font-size:12px; font-weight:700; padding:5px 13px; border-radius:8px; border:1px solid var(--line); background:var(--card); color:var(--ink); cursor:pointer; }
  .cmd-btn:disabled { opacity:.5; cursor:not-allowed; }
  .cmd-btn:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
  .cmd-btn.cmd-start:not(:disabled) { border-color:var(--accent); color:var(--accent); }
  /* dark accent (#15638d) is too dim for button text on dark cards \u2014 use the
     same bright blue the dark dirty-pill uses. */
  .shell[data-dark] .cmd-btn.cmd-start:not(:disabled) { border-color:#57b8e6; color:#7fd4f7; }
  .cmd-btn.cmd-stop:not(:disabled) { border-color:var(--high-border); color:var(--high); }
  .cmd-btn.armed { background:var(--wait-bg); border-color:var(--wait); color:var(--wait); animation:arm-pulse 1s ease-in-out infinite; }
  @keyframes arm-pulse { 50% { box-shadow:0 0 0 4px color-mix(in srgb, var(--wait) 30%, transparent); } }
  .cmd-btn.busy { opacity:.6; cursor:progress; }
  .cmd-status { margin:5px 2px 0; font-size:11px; color:var(--muted); line-height:1.45; min-height:1em; }
  .cmd-status[data-tone="warn"] { color:var(--wait); }
  .shell { position:relative; }
  .confirm-overlay { position:absolute; inset:0; z-index:20; display:grid; place-items:center; border-radius:16px; }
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
`;var se="uninus-water-control-card";var ie="\u88DC\u6C34\u63A7\u5236",ve=new Set(["input_number","number"]),B=new Set(["switch","input_boolean"]),we=new Set(["sensor","input_number","number"]),ke=/^[a-z0-9_]+\.[a-z0-9_]+$/,ye=new Set(["","unknown","unavailable","none"]),R=Object.freeze({unavailable:"\u6DB2\u4F4D\u8B80\u503C\u7121\u6CD5\u53D6\u5F97",alarm:"\u544A\u8B66\u4E2D",above:"\u2191 \u9AD8\u65BC\u88DC\u6C34\u9580\u6ABB",below:"\u2193 \u4F4E\u65BC\u88DC\u6C34\u9580\u6ABB",inside:"\u6C34\u4F4D\u5728\u88DC\u6C34\u9580\u6ABB\u5167",unconfigured:"\u88DC\u6C34\u9580\u6ABB\u672A\u8A2D\u5B9A"}),re=Object.freeze({on:"\u958B",off:"\u95DC",unknown:"\u7121\u6CD5\u53D6\u5F97"});function W(r){return r==null?"\u672A\u7D81\u5B9A":re[r]??re.unknown}function le(r){return`\u6C34\u4F4D\u91CF\u7A0B\uFF1A0\u2013${r} m`}function de(){return{}}function H(r,e,t){if(typeof r!="string"||!ke.test(r))return`${t}\u4E0D\u662F\u6709\u6548\u7684 entity id\uFF1A${String(r)}`;let a=r.split(".")[0];return e.has(a)?null:`${t}\u5FC5\u9808\u662F ${[...e].join("\uFF0F")} \u7DB2\u57DF\uFF1A${r}`}function ce(r){let e=[],t={zone_name:ie,thresholds:{},shared_alarm_switch:null,auto_master_switch:null,tanks:[]},a=r&&typeof r=="object"?r:{};t.zone_name=typeof a.zone_name=="string"&&a.zone_name.trim()?a.zone_name.trim():ie;let n=a.thresholds&&typeof a.thresholds=="object"?a.thresholds:{};for(let c of["refill_low","refill_high","alarm_low","alarm_high"]){let h=n[c];if(h==null||h==="")continue;let f=H(h,ve,`\u9580\u6ABB entity\uFF08${c}\uFF09`);f?e.push(f):t.thresholds[c]=h}let i=n.refill_low!==void 0&&n.refill_low!==null&&n.refill_low!=="",d=n.refill_high!==void 0&&n.refill_high!==null&&n.refill_high!=="";i!==d&&e.push("\u88DC\u6C34\u9580\u6ABB\u9700\u6210\u5C0D\u8A2D\u5B9A\uFF1Arefill_low \u8207 refill_high \u5FC5\u9808\u540C\u6642\u7D81\u5B9A\u6216\u540C\u6642\u7559\u7A7A");let l=a.shared_alarm_switch;if(l!=null&&l!==""){let c=H(l,B,"\u5171\u7528\u544A\u8B66\u958B\u95DC");c?e.push(c):t.shared_alarm_switch=l}let s=a.auto_master_switch;if(s!=null&&s!==""){let c=H(s,B,"\u81EA\u52D5\u6A21\u5F0F\u958B\u95DC\uFF08auto_master\uFF09");c?e.push(c):t.auto_master_switch=s}return(Array.isArray(a.tanks)?a.tanks:[]).forEach((c,h)=>{let f=c&&typeof c=="object"?c:{},m=typeof f.name=="string"&&f.name.trim()?f.name.trim():`\u6C34\u6876 ${h+1}`,y=typeof f.note=="string"?f.note.trim():"",_={id:`tank-${h}`,name:m,note:y,level:null,refill_switch:null,alarm_switch:null,scale_max:3};if(!f.level)e.push(`${m}\uFF1A\u7F3A\u5C11\u6DB2\u4F4D\u611F\u6E2C\u5668\uFF08level\uFF0C\u5FC5\u9808\uFF09`);else{let b=H(f.level,we,`${m} \u6DB2\u4F4D\u611F\u6E2C\u5668`);b?e.push(b):_.level=f.level}for(let b of["refill_switch","alarm_switch"]){let k=f[b];if(k==null||k==="")continue;let x=H(k,B,`${m} ${b==="refill_switch"?"\u88DC\u6C34\u958B\u95DC":"\u544A\u8B66\u958B\u95DC"}`);x?e.push(x):_[b]=k}if(f.scale_max!==void 0&&f.scale_max!==null&&f.scale_max!==""){let b=Number(f.scale_max);!Number.isFinite(b)||b<=0?e.push(`${m}\uFF1Ascale_max \u5FC5\u9808\u662F\u6B63\u6578`):_.scale_max=b}t.tanks.push(_)}),{config:t,errors:e}}function D(r,e){if(!e)return null;let t=r?.[e];if(!t)return null;let a=String(t.state??"").trim();if(!a||ye.has(a.toLowerCase()))return null;let n=Number(a);return Number.isFinite(n)?n:null}function P(r,e){if(!e)return null;let t=r?.[e];return t?t.state==="on"?"on":t.state==="off"?"off":"unknown":"unknown"}function G(r){if(!Number.isFinite(r))return"--";let e=r.toFixed(2);return e.length<=6?e:r.toExponential(1).replace("e+","e")}function pe(r,e,t){let a=Number.isFinite(e.scale_max)&&e.scale_max>0?e.scale_max:3,n=D(t,e.level),i=n!==null,d=i?Math.min(a,Math.max(0,n)):0,l=D(t,r.thresholds.refill_low),s=D(t,r.thresholds.refill_high),p=P(t,e.refill_switch),c=P(t,e.alarm_switch),h=p==="on",f=c==="on",m=l!==null&&s!==null,y=i&&m&&n>=s,_=i&&m&&n<l,b=h&&!_,k=i&&d<=.01,g=[l!==null&&l>=0&&l<=a?{kind:"low",value:l,caption:"\u88DC\u6C34\u4F4E\u9580\u6ABB"}:null,s!==null&&s>=0&&s<=a?{kind:"high",value:s,caption:"\u88DC\u6C34\u9AD8\u9580\u6ABB"}:null],x;return f?x={text:R.alarm,tone:"alarm"}:i?m&&n>s?x={text:R.above,tone:"limit"}:m&&n<l?x={text:R.below,tone:"limit"}:m?x={text:R.inside,tone:""}:x={text:R.unconfigured,tone:"unknown"}:x={text:R.unavailable,tone:"unknown"},{id:e.id,name:e.name,note:e.note,levelEntity:e.level,refillSwitchEntity:e.refill_switch,alarmSwitchEntity:e.alarm_switch,scaleMax:a,level:n,measurable:i,clamped:d,percent:d/a*100,refillLow:l,refillHigh:s,markers:g,full:y,alert:_,refillOn:h,alarmOn:f,waterRunning:b,dry:k,relation:x,refillSwitch:p,alarmSwitch:c}}function he(r,e,t){let a=P(t,r.shared_alarm_switch),n=i=>e.filter(i).length;return{tankCount:e.length,refilling:n(i=>i.refillOn),alarming:n(i=>i.alarmOn),sharedAlarm:a,sharedAlarmOn:a==="on",refillLow:D(t,r.thresholds.refill_low),refillHigh:D(t,r.thresholds.refill_high),alarmLow:D(t,r.thresholds.alarm_low),alarmHigh:D(t,r.thresholds.alarm_high)}}var v=Object.freeze({AUTO:"auto",MANUAL:"manual",UNKNOWN:"unknown"}),J=Object.freeze({[v.AUTO]:"\u81EA\u52D5\u6A21\u5F0F",[v.MANUAL]:"\u624B\u52D5\u6A21\u5F0F",[v.UNKNOWN]:"\u6A21\u5F0F\u672A\u77E5"});function ue(r,e){let t=r?.auto_master_switch;if(!t)return v.MANUAL;let a=P(e,t);return a==="on"?v.AUTO:a==="off"?v.MANUAL:v.UNKNOWN}function Ae(r){return r===v.MANUAL}function Q(r,e,t,a){let n=Ae(t),i=(d,l,s,p)=>{if(!s)return null;let c=String(s).split(".")[0];return B.has(c)?{action:d,label:l,entityId:s,domain:c,confirm:p,enabled:n&&P(a,s)!=="unknown"}:null};return{refillOn:i("refill-on","\u555F\u52D5\u88DC\u6C34",e.refill_switch,!0),refillOff:i("refill-off","\u505C\u6B62\u88DC\u6C34",e.refill_switch,!1),alarmOff:i("alarm-off","\u89E3\u9664\u8B66\u5831",e.alarm_switch,!1)}}function fe(r){if(!r)return null;let e=r.action==="refill-on"?"turn_on":r.action==="refill-off"||r.action==="alarm-off"?"turn_off":null;return e?{domain:r.domain,service:e,data:{entity_id:r.entityId}}:null}function ge(r,e){let t=r?.auto_master_switch;if(!t)return null;let a=String(t).split(".")[0];if(!B.has(a))return null;let n=e===v.AUTO?"turn_on":"turn_off";return{domain:a,service:n,data:{entity_id:t}}}var oe=.05,me=["refillLo","refillHi","alarmLo","alarmHi"],ze={refillLo:"refill_low",refillHi:"refill_high",alarmLo:"alarm_low",alarmHi:"alarm_high"};function I(r){let e=3;for(let n of r.tanks??[])Number.isFinite(n.scale_max)&&n.scale_max>0&&(e=Math.min(e,n.scale_max));let[t,a]=e.toExponential().split("e");return+`${t.slice(0,16)}e${a}`}function be(r){return Math.round(r*20)/20===r}function Le(r){return Math.round(Math.round(r/oe)*oe*100)/100}function Y(r,e){return Number.isFinite(r)&&e?Math.max(0,Math.min(100,r/e*100)):0}function V(r){let e=r.toFixed(2);return Number(e)===r?e:String(r)}function Ce(r){let e=String(r??"").split(".")[0];return e==="input_number"||e==="number"?{domain:e,service:"set_value"}:null}function ee(r,e){let t=r?.thresholds??{},a=d=>d?D(e,d):null,n={refillLo:!!t.refill_low,refillHi:!!t.refill_high,alarmLo:!!t.alarm_low,alarmHi:!!t.alarm_high},i={refillLo:a(t.refill_low),refillHi:a(t.refill_high),alarmLo:a(t.alarm_low),alarmHi:a(t.alarm_high),bound:n};for(let d of me)i.readable=i.readable??{},i.readable[d]=n[d]&&i[d]!==null;return i}function xe(r,e,t,a,n){let i=n?Le(e):e;return Number.isFinite(i)||(i=0),i=Math.max(0,Math.min(t,i)),r==="lo"&&Number.isFinite(a)?i=Math.min(i,a):r==="hi"&&Number.isFinite(a)&&(i=Math.max(i,a)),i}function F(r,e,t){return e?.[t]??r?.[t]??null}function Ee(r,e,t){let a=[];for(let n of me){if(!e?.bound?.[n])continue;let i=t?.[n];if(i==null)continue;let d=e[n];if(d!==null&&Math.abs(i-d)<=1e-9)continue;let l=r.thresholds[ze[n]];a.push({side:n,entityId:l,value:Math.round(i*100)/100})}return a}function te(r,e,t){let a=[];for(let n of Ee(r,e,t)){let i=Ce(n.entityId);i&&a.push({...n,domain:i.domain,service:i.service})}return a}function _e(r,e){let t=Number(r?.[e]?.attributes?.step);return Number.isFinite(t)&&t>0?t/2+1e-9:.005}var Ne=r=>String(r??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),o=(r,e)=>{let t=document.createElement(r);return e&&(t.className=e),t},u=(r,e)=>{r.textContent!==e&&(r.textContent=e)},Me='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#08B4EE" d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',Te="0.3.0",Oe=4e3,Se=5e3,De=100,ae=[{key:"refill",title:"\u88DC\u6C34\u9580\u6ABB\uFF08m\uFF09",sides:[{side:"lo",label:"\u88DC\u6C34\u4E0B\u9650",draftKey:"refillLo",unit:"\u4E0B\u9650"},{side:"hi",label:"\u88DC\u6C34\u4E0A\u9650",draftKey:"refillHi",unit:"\u4E0A\u9650"}],legend:[["zr","\u4F4E\u65BC\u4E0B\u9650\xB7\u9700\u88DC\u6C34"],["za","\u5E36\u5167\xB7\u7DAD\u6301"],["zr","\u9AD8\u65BC\u4E0A\u9650\xB7\u904E\u88DC"]]},{key:"alarm",title:"\u544A\u8B66\u9580\u6ABB\uFF08m\uFF09",sides:[{side:"lo",label:"\u4F4E\u544A\u8B66\u9580\u6ABB",draftKey:"alarmLo",unit:"\u4F4E"},{side:"hi",label:"\u9AD8\u544A\u8B66\u9580\u6ABB",draftKey:"alarmHi",unit:"\u9AD8"}],legend:[["zr","\u4F4E\u65BC\u4F4E\u544A\u8B66"],["zg","\u5B89\u5168\u5340\u9593"],["zr","\u9AD8\u65BC\u9AD8\u544A\u8B66"]]}],X=class extends HTMLElement{static getStubConfig(){return de()}constructor(){super(),this._root=this.attachShadow({mode:"open"}),this._root.innerHTML=`<style>${ne}</style><div class="shell"></div>`,this._shell=this._root.querySelector(".shell"),this._config=null,this._errors=[],this._hass=null,this._slots=[],this._built=!1,this._refs=null,this._thr=null,this._thrDraft=null,this._thrBusy=!1,this._thrNotice="",this._gaugeDrag=null,this._mode=null,this._modeFlight=null,this._cmdFlights=new Map,this._cmdNotice=new Map,this._armed=null,this._modeConfirm=null}setConfig(e){let{config:t,errors:a}=ce(e);this._config=t,this._errors=a,this._thrDraft=null,this._thrBusy=!1,this._thrNotice="",this._gaugeDrag=null,this._disarm(),this._modeFlight=null,this._cmdFlights=new Map,this._cmdNotice=new Map,this._closeModeConfirm(!1),this._build()}set hass(e){this._hass=e,this._update()}connectedCallback(){this._config&&!this._built?this._build():this._update()}_build(){this._built=!0;let e=this._shell;e.innerHTML="";let t=o("div","pagehead"),a=o("span","brand");a.textContent="UNiNUS WATER CONTROL";let n=o("span","dim");n.textContent=`v${Te}`,t.append(a,n),e.append(t);let i=o("header","zone-head"),d=o("h2"),l=o("div","zone-pills"),s=o("span","pill"),p=o("span","pill run");p.hidden=!0;let c=o("span","pill high");c.hidden=!0;let h=o("span","pill high");h.hidden=!0,l.append(s,p,c,h),i.append(d,l),e.append(i);let f=o("div","mode-row"),m=o("button","mode-pill");m.type="button";let y=o("span","mode-status");m.addEventListener("click",()=>this._onModePillClick()),f.append(m,y),e.append(f);let _=this._buildModeConfirm();e.append(_.overlay);let b=o("div","notice");b.hidden=!0,e.append(b);let k=o("p","zone-meta");e.append(k),this._thr=this._buildThresholds(),e.append(this._thr.details);let g=o("div","tanks");e.append(g),this._refs={zoneTitle:d,pillTanks:s,pillRefill:p,pillAlarm:c,pillShared:h,notice:b,meta:k,grid:g,modePill:m,modeStatus:y,..._},this._slots=this._config.tanks.map(x=>this._newTank(x,g)),this._update()}_buildModeConfirm(){let e=o("div","confirm-overlay");e.hidden=!0;let t=o("div","confirm-backdrop"),a=o("div","confirm-dialog");a.setAttribute("role","alertdialog"),a.setAttribute("aria-modal","true"),a.setAttribute("aria-label","\u5207\u63DB\u70BA\u624B\u52D5\u6A21\u5F0F\u78BA\u8A8D");let n=o("h3");u(n,"\u5207\u63DB\u70BA\u624B\u52D5\u6A21\u5F0F\uFF1F");let i=o("p");u(i,"\u5F15\u64CE\u5C07\u505C\u6B62\u65B0\u7684\u81EA\u52D5\u6D3E\u5DE5\uFF0C\u5171\u7528\u544A\u8B66\u9700\u6C42\u51CD\u7D50\u5728\u7576\u524D\u72C0\u614B\uFF08\u65E2\u6709\u544A\u8B66\u8F38\u51FA\u7DAD\u6301\u539F\u72C0\uFF0C\u76F4\u5230\u6210\u54E1\u89E3\u9664\uFF09\u3002\u5F15\u64CE\u5148\u524D\u555F\u52D5\u3001\u5C1A\u672A\u7D50\u675F\u7684\u88DC\u6C34\u4ECD\u53D7\u904B\u8F49\u4E0A\u9650\u4FDD\u8B77\uFF1B\u4F46\u5207\u63DB\u5F8C\u7531\u5361\u7247\u555F\u52D5\u7684\u88DC\u6C34\u6C92\u6709\u904B\u8F49\u4E0A\u9650\u2014\u2014\u8ACB\u81EA\u884C\u7559\u610F\u3002");let d=o("p","scope"),l=o("button");l.type="button",u(l,"\u53D6\u6D88");let s=o("button","confirm-manual");s.type="button",u(s,"\u78BA\u8A8D\u5207\u63DB");let p=o("div","confirm-actions");return p.append(l,s),a.append(n,i,d,p),e.append(t,a),t.addEventListener("click",()=>this._closeModeConfirm(!1)),l.addEventListener("click",()=>this._closeModeConfirm(!1)),s.addEventListener("click",()=>this._closeModeConfirm(!0)),{overlay:e,dialog:a,scope:d,okBtn:s,cancelBtn:l}}_openModeConfirm(){let e=this._config?.auto_master_switch;e&&(u(this._refs.scope,`\u81EA\u52D5\u6A21\u5F0F\u958B\u95DC\uFF1A${e}`),this._modeConfirm=!0,this._refs.overlay.hidden=!1,this._refs.okBtn?.focus?.())}_closeModeConfirm(e){let t=this._modeConfirm;this._modeConfirm=null,this._refs?.overlay&&(this._refs.overlay.hidden=!0),t&&e?this._runModeCall(v.MANUAL):t&&this._refs.modePill?.focus?.()}_onModePillClick(){this._modeFlight||this._modeConfirm||(this._mode===v.AUTO?this._openModeConfirm():this._mode===v.MANUAL&&this._runModeCall(v.AUTO))}async _runModeCall(e){let t=ge(this._config,e);if(!t)return;let a=()=>this._hass?.states??{},n=e===v.AUTO?"on":"off";if(typeof this._hass?.callService!="function"||this._hass.connected===!1){this._setModeStatus("\u7121\u6CD5\u9023\u7DDA Home Assistant\uFF0C\u672A\u5207\u63DB\u6A21\u5F0F\u3002","warn");return}this._modeFlight={target:e},this._paintMode(),this._setModeStatus(e===v.AUTO?"\u6B63\u5728\u5207\u63DB\u70BA\u81EA\u52D5\u6A21\u5F0F\u2026":"\u6B63\u5728\u5207\u63DB\u70BA\u624B\u52D5\u6A21\u5F0F\u2026");try{await this._hass.callService(t.domain,t.service,t.data);let i=await this._waitForObserved(t.data.entity_id,n);if(this._modeFlight?.target!==e)return;this._setModeStatus(i?e===v.AUTO?"\u5DF2\u5207\u63DB\u70BA\u81EA\u52D5\u6A21\u5F0F\uFF08\u8B80\u56DE\u78BA\u8A8D\uFF09\u3002":"\u5DF2\u5207\u63DB\u70BA\u624B\u52D5\u6A21\u5F0F\uFF08\u8B80\u56DE\u78BA\u8A8D\uFF09\u3002":"\u5DF2\u547C\u53EB\u6A21\u5F0F\u5207\u63DB\uFF0C\u4F46\u7121\u6CD5\u5728\u671F\u9650\u5167\u78BA\u8A8D\u958B\u95DC\u72C0\u614B\uFF0C\u8ACB\u6838\u5C0D\u3002",i?"":"warn")}catch{if(this._modeFlight?.target!==e)return;this._setModeStatus("\u6A21\u5F0F\u5207\u63DB\u5931\u6557\uFF1A\u670D\u52D9\u547C\u53EB\u767C\u751F\u932F\u8AA4\uFF0C\u8ACB\u6838\u5C0D\u958B\u95DC\u72C0\u614B\u3002","warn")}finally{this._modeFlight?.target===e&&(this._modeFlight=null),this._paintMode(),this._paintCommands(this._hass?.states??{})}}_setModeStatus(e,t=""){this._modeStatusText={text:e,tone:t},this._refs?.modeStatus&&(u(this._refs.modeStatus,e),t?this._refs.modeStatus.dataset.tone=t:delete this._refs.modeStatus.dataset.tone)}async _waitForObserved(e,t){let a=Date.now()+Oe;for(;Date.now()<a;){if(this._hass?.states?.[e]?.state===t)return!0;await new Promise(i=>setTimeout(i,De))}return this._hass?.states?.[e]?.state===t}_buildThresholds(){let e=this._config.zone_name,t=o("details","zone-thresholds"),a=o("summary");a.setAttribute("aria-label","\u5171\u7528\u9580\u6ABB\uFF0C\u5C55\u958B\u6216\u6536\u6298");let n=o("span","summary-label");u(n,"\u5171\u7528\u9580\u6ABB");let i=g=>{let x=o("span","chip"),E=o("span","chip-k");u(E,g);let w=o("span");return u(w,"\u2014"),x.append(E,w),{chip:x,chipValue:w}},d=i("\u88DC\u6C34"),l=i("\u4F4E\u544A\u8B66"),s=i("\u9AD8\u544A\u8B66"),p=o("span","caret");p.setAttribute("aria-hidden","true"),u(p,"\u25BE"),a.append(n,d.chip,l.chip,s.chip,p);let c=o("div","zone-thresholds-panel"),h={},f={};for(let g of ae){let x=o("section","tg-group");x.dataset.group=g.key;let E=o("h3");u(E,g.title);let w=o("span","dirty-pill");u(w,"\u672A\u5132\u5B58"),w.hidden=!0,E.append(w);let C=o("div","gauge-wrap");C.dataset.gauge=g.key;let L=o("div","gauge");L.setAttribute("aria-hidden","true"),C.append(L);let z={},M={};for(let{side:A,label:Z,draftKey:U,unit:j}of g.sides){let $=o("span","gchip");$.dataset.chip=`${g.key}:${A}`,$.setAttribute("aria-hidden","true"),u($,"\u2014"),C.append($),z[A]={node:$,unit:j};let N=o("div","grip");N.dataset.grip=`${g.key}:${A}`,N.setAttribute("role","slider"),N.setAttribute("tabindex","-1"),N.setAttribute("aria-disabled","true"),N.setAttribute("aria-label",`${e} \xB7 ${Z}`),N.setAttribute("aria-valuemin","0"),N.setAttribute("aria-valuemax","0"),N.setAttribute("aria-valuenow","0"),N.setAttribute("aria-orientation","horizontal"),C.append(N),M[A]={node:N,draftKey:U},this._attachGaugeGestures(g.key,A,U,N,$,L)}let K=o("span","g-edge");u(K,"0");let T=o("span","g-edge max");C.append(K,T);let O=o("p","zone-legend"),S=o("span");u(S,"\u8272\u5E36\uFF1A"),O.append(S);for(let[A,Z]of g.legend){let U=o("i",A);U.setAttribute("aria-hidden","true");let j=o("span");u(j,Z),O.append(U,j)}x.append(E,C,O),c.append(x),h[g.key]={band:L,chips:z,grips:M,edgeMax:T},f[g.key]=w}let m=o("p","zone-thresholds-help");u(m,"\u9580\u6ABB\u5BE6\u9AD4\u662F\u55AE\u4E00\u771F\u76F8\u4F86\u6E90\uFF1A\u62D6\u66F3\u6216\u9375\u76E4\u8ABF\u6574\u53EA\u6539\u8349\u7A3F\uFF0C\u6309\u300C\u5132\u5B58\u9580\u6ABB\u300D\u624D\u5BEB\u5165\u5BE6\u9AD4\u4E26\u8B80\u56DE\u78BA\u8A8D\u3002\u544A\u8B66\u65B9\u5411\u50C5\u5728\u7D81\u5B9A\u5BE6\u9AD4\u6642\u53EF\u7DE8\u8F2F\uFF1B\u5BE6\u9AD4\u7121\u6CD5\u8B80\u53D6\u6642\u63E1\u628A\u505C\u7528\u3002");let y=o("div","zone-thresholds-actions"),_=o("span","zone-thresholds-notice");_.setAttribute("role","status"),_.setAttribute("aria-live","polite");let b=o("button");b.type="button",u(b,"\u53D6\u6D88\u4FEE\u6539");let k=o("button","save");return k.type="button",u(k,"\u5132\u5B58\u9580\u6ABB"),b.addEventListener("click",()=>this._cancelThresholdDraft()),k.addEventListener("click",()=>void this._saveThresholds()),y.append(_,b,k),c.append(m,y),t.append(a,c),{details:t,summaryLabel:n,gauges:h,pills:f,chipRefill:d.chipValue,chipAlarmLo:l.chipValue,chipAlarmHi:s.chipValue,notice:_,cancel:b,save:k}}_newTank(e,t){let a=o("article","tank");a.dataset.tankId=e.id;let n=o("header","tank-top"),i=o("span","dropicon");i.innerHTML=Me;let d=o("div","tank-title"),l=o("h3"),s=o("p","dim note");s.hidden=!0,d.append(l,s);let p=o("div","tank-pills"),c=o("span","pill run");c.textContent="\u88DC\u6C34\u4E2D",c.hidden=!0;let h=o("span","pill high");h.textContent="\u544A\u8B66\u4E2D",h.hidden=!0,p.append(c,h),n.append(i,d,p),a.append(n);let f=o("div","readout"),m=o("span","vessel");m.setAttribute("role","meter"),m.setAttribute("aria-valuemin","0");let y=o("span","vclip"),_=o("span","water"),b=o("span","ripple");b.append(o("span","vortex"),o("span","sr"),o("span","sr s2")),_.append(o("span","bub b1"),o("span","bub b2"),b),y.append(_),m.append(y,o("span","sheen"),o("span","stream"),o("span","rim"));let k=["low","high"].map(T=>{let O=o("span",`vessel-marker ${T}`);O.setAttribute("aria-hidden","true");let S=o("span",`marker-connector ${T}`);S.setAttribute("aria-hidden","true");let A=o("span",`marker-label ${T}`);return A.setAttribute("aria-hidden","true"),m.append(O,S,A),{kind:T,line:O,connector:S,label:A}}),g=o("button","reading");g.type="button";let x=o("span","value"),E=o("small");E.textContent=" m";let w=o("span","relation");g.append(x,E,w),g.addEventListener("click",()=>this._moreInfo(e.level)),f.append(m,g),a.append(f);let C=o("p","switch-lines");a.append(C);let L=o("div","cmd-row"),z=o("p","cmd-status");z.setAttribute("role","status"),z.setAttribute("aria-live","polite");let M=(T,O,S)=>{let A=o("button",`cmd-btn ${S}`);return A.type="button",A.dataset.cmd=T,A.hidden=!0,A.textContent=O,A.addEventListener("click",()=>this._onCommandClick(e.id,T)),L.append(A),A},K={refillOn:M("refill-on",(e.refill_switch,"\u555F\u52D5\u88DC\u6C34"),"cmd-start"),refillOff:M("refill-off","\u505C\u6B62\u88DC\u6C34","cmd-stop"),alarmOff:M("alarm-off","\u89E3\u9664\u8B66\u5831","cmd-stop")};return L.hidden=!0,a.append(L,z),t.append(a),{host:a,title:l,note:s,pillRun:c,pillAlarm:h,vessel:m,water:_,markers:k,value:x,unit:E,relation:w,switchLines:C,cmds:L,buttons:K,status:z,tank:e}}_update(){if(!this._built||!this._config||!this._hass)return;let e=this._shell,t=this._refs,a=this._config,n=this._hass.states??{};e.toggleAttribute("data-dark",this._hass.themes?.darkMode===!0),u(t.zoneTitle,a.zone_name);let i=a.tanks.map(l=>pe(a,l,n)),d=he(a,i,n);u(t.pillTanks,`${d.tankCount} \u6876`),t.pillRefill.hidden=d.refilling===0,u(t.pillRefill,`\u88DC\u6C34\u4E2D ${d.refilling}`),t.pillAlarm.hidden=d.alarming===0,u(t.pillAlarm,`\u544A\u8B66\u4E2D ${d.alarming}`),t.pillShared.hidden=!d.sharedAlarmOn,u(t.pillShared,"\u5171\u7528\u544A\u8B66\u4E2D"),this._updateNotice(),u(t.meta,this._metaText(d)),i.forEach((l,s)=>this._paintTank(this._slots[s],l)),this._paintThresholds(),this._paintMode(n),this._paintCommands(n)}_serviceReady(){return typeof this._hass?.callService=="function"&&this._hass.connected!==!1}_paintMode(e=this._hass?.states??{}){let t=this._refs;if(!t)return;let a=ue(this._config,e);this._mode=a;let n=!!this._config.auto_master_switch,i=t.modePill;u(i,this._modeFlight?this._modeFlight.target===v.AUTO?"\u5207\u63DB\u70BA\u81EA\u52D5\u6A21\u5F0F\u2026":"\u5207\u63DB\u70BA\u624B\u52D5\u6A21\u5F0F\u2026":J[a]),i.dataset.mode=a,i.hidden=!1;let d=n&&a!==v.UNKNOWN&&!this._modeFlight&&this._serviceReady();i.disabled=!d,i.classList.toggle("toggleable",d),i.setAttribute("aria-label",n?`\u76EE\u524D${J[a]}\uFF1B\u9EDE\u64CA\u5207\u63DB${a===v.AUTO?"\u70BA\u624B\u52D5\u6A21\u5F0F":"\u70BA\u81EA\u52D5\u6A21\u5F0F"}`:"\u672A\u7D81\u5B9A\u81EA\u52D5\u6A21\u5F0F\u958B\u95DC\uFF0C\u5361\u7247\u70BA\u7D14\u624B\u52D5\u6A21\u5F0F");let l="\u81EA\u52D5\u6A21\u5F0F\u958B\u95DC\u7121\u6CD5\u8B80\u53D6\uFF0C\u7121\u6CD5\u5224\u5B9A\u6A21\u5F0F\u3002";a===v.UNKNOWN&&!this._modeFlight?this._setModeStatus(l,"warn"):a!==v.UNKNOWN&&this._modeStatusText?.text===l?this._setModeStatus(""):this._modeStatusText||u(t.modeStatus,n?"":"\u672A\u7D81\u5B9A\u81EA\u52D5\u6A21\u5F0F\u958B\u95DC\uFF1A\u7D14\u624B\u52D5\u5361\u7247\u3002")}_paintCommands(e){let t=this._mode,a=this._serviceReady();for(let n of this._slots){let i=Q(this._config,n.tank,t,e),d=this._cmdFlights.get(n.tank.id),l=this._cmdNotice.get(n.tank.id),s=!!(i.refillOn||i.refillOff||i.alarmOff);if(n.cmds.hidden=!s,!s){u(n.status,"");continue}let p=(c,h)=>{let f=n.buttons[c];if(!h){f.hidden=!0;return}f.hidden=!1;let m=d===h.action,y=this._armed?.tankId===n.tank.id&&this._armed?.action===h.action;f.disabled=!h.enabled||d!==void 0,f.classList.toggle("armed",!!y),f.classList.toggle("busy",m),u(f,y?"\u518D\u6309\u4E00\u6B21\u78BA\u8A8D\u555F\u52D5":h.label),f.title=h.enabled?m?"\u6307\u4EE4\u5DF2\u9001\u51FA\uFF0C\u7B49\u5F85\u958B\u95DC\u72C0\u614B\u78BA\u8A8D\u2026":y?"\u624B\u52D5\u555F\u52D5\u7684\u88DC\u6C34\u6C92\u6709\u5F15\u64CE\u904B\u8F49\u4E0A\u9650\uFF0C\u518D\u6309\u4E00\u6B21\u78BA\u8A8D":h.confirm?"\u6309\u5169\u4E0B\u78BA\u8A8D\u555F\u52D5\uFF08\u624B\u52D5\u555F\u52D5\u7121\u904B\u8F49\u4E0A\u9650\u4FDD\u8B77\uFF09":h.label:t===v.AUTO?"\u81EA\u52D5\u6A21\u5F0F\u4E0B\u7531\u5F15\u64CE\u63A7\u5236\uFF0C\u624B\u52D5\u6309\u9215\u505C\u7528":t===v.UNKNOWN?"\u6A21\u5F0F\u672A\u77E5\uFF1A\u7121\u6CD5\u8B49\u660E\u5F15\u64CE\u672A\u5728\u9A45\u52D5":"\u958B\u95DC\u72C0\u614B\u7121\u6CD5\u8B80\u53D6"};p("refillOn",i.refillOn),p("refillOff",i.refillOff),p("alarmOff",i.alarmOff),d?(u(n.status,d==="refill-on"?"\u6B63\u5728\u555F\u52D5\u88DC\u6C34\u2026":d==="refill-off"?"\u6B63\u5728\u505C\u6B62\u88DC\u6C34\u2026":"\u6B63\u5728\u89E3\u9664\u8B66\u5831\u2026"),delete n.status.dataset.tone):l?(u(n.status,l.text),l.tone?n.status.dataset.tone=l.tone:delete n.status.dataset.tone):(u(n.status,""),delete n.status.dataset.tone)}}_onCommandClick(e,t){if(this._cmdFlights.has(e))return;let a=this._slots.find(l=>l.tank.id===e);if(!a)return;let n=this._hass?.states??{},d=Q(this._config,a.tank,this._mode,n)[t==="refill-on"?"refillOn":t==="refill-off"?"refillOff":"alarmOff"];if(!(!d||!d.enabled)){if(d.confirm&&this._armed?.tankId!==e){this._disarm();let l=setTimeout(()=>{this._disarm(),this._paintCommands(n)},Se);this._armed={tankId:e,action:t,timer:l},this._cmdNotice.set(e,{text:"\u518D\u6309\u4E00\u6B21\u78BA\u8A8D\u555F\u52D5\u88DC\u6C34\u3002",tone:"warn"}),this._paintCommands(n);return}this._disarm(),this._runCommand(a,d)}}_disarm(){this._armed?.timer&&clearTimeout(this._armed.timer),this._armed=null}async _runCommand(e,t){let a=fe(t);if(!a)return;if(typeof this._hass?.callService!="function"||this._hass.connected===!1){this._cmdNotice.set(e.tank.id,{text:"\u7121\u6CD5\u9023\u7DDA Home Assistant\uFF0C\u672A\u9001\u51FA\u6307\u4EE4\u3002",tone:"warn"}),this._paintCommands(this._hass?.states??{});return}this._cmdFlights.set(e.tank.id,t.action),this._cmdNotice.delete(e.tank.id),this._paintCommands(this._hass?.states??{});let n=t.action==="refill-on"?"on":"off";try{await this._hass.callService(a.domain,a.service,a.data);let i=await this._waitForObserved(t.entityId,n);this._cmdNotice.set(e.tank.id,i?{text:t.action==="refill-on"?"\u88DC\u6C34\u5DF2\u555F\u52D5\uFF08\u958B\u95DC\u89C0\u6E2C\u70BA\u958B\uFF09\u3002":t.action==="refill-off"?"\u88DC\u6C34\u5DF2\u505C\u6B62\uFF08\u958B\u95DC\u89C0\u6E2C\u70BA\u95DC\uFF09\u3002":"\u8B66\u5831\u5DF2\u89E3\u9664\uFF08\u958B\u95DC\u89C0\u6E2C\u70BA\u95DC\uFF09\u3002",tone:""}:{text:"\u5DF2\u547C\u53EB\u670D\u52D9\uFF0C\u4F46\u7121\u6CD5\u5728\u671F\u9650\u5167\u78BA\u8A8D\u958B\u95DC\u72C0\u614B\uFF0C\u8ACB\u6838\u5C0D\u3002",tone:"warn"})}catch{this._cmdNotice.set(e.tank.id,{text:"\u6307\u4EE4\u5931\u6557\uFF1A\u670D\u52D9\u547C\u53EB\u767C\u751F\u932F\u8AA4\uFF0C\u8ACB\u6838\u5C0D\u958B\u95DC\u72C0\u614B\u3002",tone:"warn"})}finally{this._cmdFlights.delete(e.tank.id),this._paintCommands(this._hass?.states??{})}}_updateNotice(){let e=this._refs.notice,t=this._errors;t.length?(e.hidden=!1,e.innerHTML=`<strong>\u5361\u7247\u8A2D\u5B9A\u6709\u554F\u984C\uFF08${t.length}\uFF09\uFF1A</strong><ul>${t.map(a=>`<li>${Ne(a)}</li>`).join("")}</ul>`):this._config.tanks.length?(e.hidden=!0,e.innerHTML=""):(e.hidden=!1,e.innerHTML="\u5C1A\u672A\u8A2D\u5B9A\u6C34\u6876\uFF1A\u5728\u5361\u7247\u8A2D\u5B9A\u7684 <code>tanks</code> \u52A0\u5165\u6C34\u6876\uFF08<code>name</code>\u3001<code>level</code> \u5FC5\u586B\uFF09\uFF0C\u6309\u300C\u5132\u5B58\u300D\u5F8C\u986F\u793A\u3002")}_metaText(e){let t=[],a=(n,i,d)=>{Number.isFinite(i)&&Number.isFinite(d)&&t.push(`${n}\uFF1A\u4E0B ${G(i)} m \u30FB \u4E0A ${G(d)} m`)};return a("\u88DC\u6C34\u9580\u6ABB",e.refillLow,e.refillHigh),a("\u544A\u8B66\u9580\u6ABB",e.alarmLow,e.alarmHigh),e.sharedAlarm!==null&&t.push(`\u5171\u7528\u544A\u8B66\u958B\u95DC\uFF1A${W(e.sharedAlarm)}`),t.length?t.join("\uFF5C"):"\u9580\u6ABB\u8207\u5171\u7528\u958B\u95DC\u5C1A\u672A\u7D81\u5B9A\uFF08\u898B README \u8A2D\u5B9A\u8AAA\u660E\uFF09"}_paintTank(e,t){u(e.title,t.name),e.note.hidden=!t.note,u(e.note,t.note),e.pillRun.hidden=!t.refillOn,e.pillAlarm.hidden=!t.alarmOn;let a=e.vessel;a.style.setProperty("--level",`${t.percent}%`),e.water.style.height=`${t.percent}%`,e.water.classList.toggle("full",t.full),e.water.classList.toggle("alert",t.alert),e.water.classList.toggle("running",t.waterRunning),a.classList.toggle("alert",t.alert),a.classList.toggle("running",t.waterRunning),a.classList.toggle("alarm",t.alarmOn),a.classList.toggle("dry",t.dry),e.host.classList.toggle("refilling",t.refillOn),a.setAttribute("aria-valuemax",String(t.scaleMax)),a.setAttribute("aria-valuenow",String(Number(t.clamped.toFixed(2)))),a.setAttribute("aria-label",`${t.name}\uFF0C${le(t.scaleMax)}`);let n=[];e.markers.forEach((i,d)=>{let l=t.markers[d],s=t.measurable&&l;if(i.line.hidden=i.connector.hidden=i.label.hidden=!s,!s)return;a.style.setProperty(`--${i.kind}-mark`,`${l.value/t.scaleMax*100}%`);let p=G(l.value);i.label.dataset.valueLength=String(p.length),u(i.label,`${i.kind==="low"?"\u4E0B":"\u4E0A"} ${p}`),i.label.title=`${l.caption} ${l.value} m`,n.push(i.label.title)}),a.toggleAttribute("data-both-markers",n.length===2),n.length?a.setAttribute("aria-description",n.join("\uFF0C")):a.removeAttribute("aria-description"),u(e.value,t.measurable?G(t.level):"--"),e.unit.hidden=!t.measurable,u(e.relation,t.relation.text),t.relation.tone?e.relation.dataset.tone=t.relation.tone:delete e.relation.dataset.tone,u(e.switchLines,`\u88DC\u6C34\u958B\u95DC\uFF1A${W(t.refillSwitch)} \u30FB \u544A\u8B66\u958B\u95DC\uFF1A${W(t.alarmSwitch)}`)}_thresholdContext(){let e=this._hass?.states??{},t=ee(this._config,e),a=te(this._config,t,this._thrDraft),n=typeof this._hass?.callService=="function"&&this._hass.connected!==!1;return{view:t,changes:a,serviceReady:n}}_paintThresholds(){let e=this._thr;if(!e||!this._config)return;let{view:t,changes:a,serviceReady:n}=this._thresholdContext(),i=I(this._config),d=new Set(a.map(s=>s.side));u(e.summaryLabel,a.length?"\u5171\u7528\u9580\u6ABB\uFF08\u8349\u7A3F\uFF09":"\u5171\u7528\u9580\u6ABB");let l=(s,p,c,h)=>{if(!c&&!h)return"\u672A\u7D81\u5B9A";let f=m=>m===null?"\u2014":V(m);return`${f(F(t,this._thrDraft,s))}\u2013${f(F(t,this._thrDraft,p))}`};u(e.chipRefill,l("refillLo","refillHi",t.bound.refillLo,t.bound.refillHi)),u(e.chipAlarmLo,this._alarmChipText("alarmLo",t)),u(e.chipAlarmHi,this._alarmChipText("alarmHi",t));for(let s of ae){let p=e.gauges[s.key],c={};for(let{side:g,draftKey:x}of s.sides)c[g]=F(t,this._thrDraft,x);let h={},f={};for(let{side:g,draftKey:x}of s.sides)h[g]=t.bound[x],f[g]=t.readable[x];let m=Y(c.lo,i),y=Y(c.hi,i),_="color-mix(in srgb,var(--band-danger) var(--band-a),transparent)",b=s.key==="refill"?"color-mix(in srgb,var(--band-hold) var(--band-a2),transparent)":"color-mix(in srgb,var(--band-safe) var(--band-a),transparent)";p.band.style.background=`linear-gradient(90deg,${_} 0%,${_} ${m}%,${b} ${m}%,${b} ${y}%,${_} ${y}%,${_} 100%)`,u(p.edgeMax,`${i}m`);let k=Number.isFinite(c.lo)&&Number.isFinite(c.hi)&&c.lo===c.hi;for(let{side:g,draftKey:x,unit:E}of s.sides){let w=c[g],C=h[g]&&f[g]&&!this._thrBusy,L=Y(w,i),z=p.grips[g].node;z.style.left=`${L}%`,z.setAttribute("aria-valuemax",String(i)),z.setAttribute("aria-valuenow",String(Number.isFinite(w)?w:0)),z.setAttribute("aria-valuetext",h[g]?w===null?"\u7121\u6CD5\u53D6\u5F97":`${V(w)} m`:"\u672A\u7D81\u5B9A"),z.setAttribute("aria-disabled",C?"false":"true"),z.setAttribute("tabindex",C?"0":"-1"),z.classList.toggle("draggable",C),z.classList.toggle("unset",!h[g]||w===null);let M=p.chips[g].node;M.style.setProperty("--chip-shift",L<12?"0%":L>88?"-100%":"-50%"),M.style.left=k?`calc(${L}% ${g==="lo"?"-":"+"} 34px)`:`${L}%`,M.classList.toggle("unset",!h[g]||w===null),u(M,h[g]?w===null?"\u7121\u6CD5\u53D6\u5F97":`${V(w)} ${E}`:"\u672A\u7D81\u5B9A")}e.pills[s.key].hidden=!s.sides.some(({draftKey:g})=>d.has(g))}u(e.notice,this._thrNotice),e.save.disabled=this._thrBusy||!a.length||!n,e.cancel.disabled=this._thrBusy||!this._thrDraft}_alarmChipText(e,t){if(!t.bound[e])return"\u672A\u7D81\u5B9A";let a=F(t,this._thrDraft,e);return a===null?"\u7121\u6CD5\u53D6\u5F97":V(a)}_setGaugeDraft(e,t,a,n){if(this._thrBusy||!this._config)return;let{view:i}=this._thresholdContext(),l=ae.find(h=>h.key===e).sides.find(h=>h.side!==t),s=F(i,this._thrDraft,l.draftKey),p=I(this._config),c=xe(t,n,p,s,be(p));this._thrDraft={...this._thrDraft??{},[a]:c},this._paintThresholds()}_attachGaugeGestures(e,t,a,n,i,d){n.addEventListener("pointerdown",s=>{if(!(this._thrBusy||n.getAttribute("aria-disabled")==="true")){s.preventDefault(),this._gaugeDrag={grip:n,chip:i,band:d,groupKey:e,side:t,draftKey:a};try{n.setPointerCapture(s.pointerId)}catch{}n.focus({preventScroll:!0}),i.classList.add("live"),this._dragGaugeTo(s)}}),n.addEventListener("pointermove",s=>{this._gaugeDrag?.grip===n&&(s.preventDefault(),this._dragGaugeTo(s))});let l=s=>{if(this._gaugeDrag?.grip===n){i.classList.remove("live");try{n.releasePointerCapture(s.pointerId)}catch{}this._gaugeDrag=null}};n.addEventListener("pointerup",l),n.addEventListener("pointercancel",l),n.addEventListener("keydown",s=>this._keyGauge(e,t,a,n,s))}_dragGaugeTo(e){let t=this._gaugeDrag;if(!t)return;if(!t.grip.isConnected){this._gaugeDrag=null;return}let a=t.band.getBoundingClientRect();if(!a.width)return;let n=I(this._config),i=Math.max(0,Math.min(1,(e.clientX-a.left)/a.width));this._setGaugeDraft(t.groupKey,t.side,t.draftKey,i*n)}_keyGauge(e,t,a,n,i){if(this._thrBusy||n.getAttribute("aria-disabled")==="true")return;let{view:d}=this._thresholdContext(),l=I(this._config),s=F(d,this._thrDraft,a),p=Number.isFinite(s)?s:0,c=null;if(i.key==="ArrowRight"||i.key==="ArrowUp")c=p+.05;else if(i.key==="ArrowLeft"||i.key==="ArrowDown")c=p-.05;else if(i.key==="PageUp")c=p+.5;else if(i.key==="PageDown")c=p-.5;else if(i.key==="Home")c=0;else if(i.key==="End")c=l;else return;i.preventDefault(),this._setGaugeDraft(e,t,a,c)}_cancelThresholdDraft(){this._thrBusy||(this._thrDraft=null,this._thrNotice="",this._paintThresholds())}async _saveThresholds(){if(this._thrBusy)return;let e=this._config,{view:t,serviceReady:a}=this._thresholdContext(),n=te(e,t,this._thrDraft);if(!n.length)return;if(!a){this._thrNotice="\u7121\u6CD5\u9023\u7DDA Home Assistant\uFF0C\u672A\u5BEB\u5165\u4EFB\u4F55\u9580\u6ABB\u3002",this._paintThresholds();return}this._thrBusy=!0,this._thrNotice="\u6B63\u5728\u5BEB\u5165\u9580\u6ABB\u4E26\u8B80\u56DE\u78BA\u8A8D\u2026",this._paintThresholds();let i=()=>this._hass?.states??{};try{for(let s of n)await this._hass.callService(s.domain,s.service,{entity_id:s.entityId,value:s.value});let d=Date.now()+4e3,l=!1;for(;Date.now()<d;){let s=ee(e,i());if(l=n.every(p=>{let c=s[p.side];return c!==null&&Math.abs(c-p.value)<=_e(i(),p.entityId)}),l)break;await new Promise(p=>setTimeout(p,100))}if(e!==this._config)return;l?(this._thrDraft=null,this._thrNotice="\u5DF2\u5132\u5B58\u4E26\u8B80\u56DE\u78BA\u8A8D\u3002"):this._thrNotice="\u8B80\u56DE\u8D85\u6642\uFF1A\u7121\u6CD5\u78BA\u8A8D\u9580\u6ABB\u5DF2\u5957\u7528\uFF0C\u8ACB\u6838\u5C0D\u5BE6\u9AD4\u72C0\u614B\u5F8C\u91CD\u8A66\u3002"}catch{if(e!==this._config)return;this._thrNotice="\u5BEB\u5165\u5931\u6557\uFF1A\u7121\u6CD5\u78BA\u8A8D\u9580\u6ABB\u5DF2\u5957\u7528\uFF0C\u8ACB\u6838\u5C0D\u5BE6\u9AD4\u72C0\u614B\u5F8C\u91CD\u8A66\u3002"}finally{e===this._config&&(this._thrBusy=!1,this._paintThresholds())}}_moreInfo(e){e&&this.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:e}}))}};var q=se,Fe="0.3.0";customElements.get(q)||customElements.define(q,X);window.customCards=window.customCards||[];window.customCards.some(r=>r.type===q)||window.customCards.push({type:q,name:"UNiNUS Water Control Card",description:"\u6EAB\u5BA4\u88DC\u6C34\u63A7\u5236\u5361\u7247\uFF1A\u6C34\u6876\u52D5\u756B\u3001\u6DB2\u4F4D\u8207\u9580\u6ABB\u986F\u793A\uFF1B\u63A7\u5236\u908F\u8F2F\u7531\u6EAB\u5BA4\u898F\u5247\u5F15\u64CE\u8655\u7406\u3002",documentationURL:"https://github.com/ivanlee1007/uninus-water-control-card"});console.info(`%c UNiNUS WATER CONTROL CARD %c v${Fe} `,"color:#0d3446;background:#7fd4f7;font-weight:800;padding:3px 6px","color:#fff;background:#14536b;padding:3px 6px");
