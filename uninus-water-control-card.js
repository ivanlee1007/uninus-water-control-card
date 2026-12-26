/* UNiNUS Water Control Card v0.1.0 | MIT */
var H=`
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
    background:var(--bg); color:var(--ink); font:14px/1.45 system-ui,'Microsoft JhengHei',sans-serif;
  }
  .shell[data-dark] {
    box-shadow:0 14px 35px rgba(0,0,0,.45);
    --bg:#17232e; --card:#243442; --ink:#e3eff9; --muted:#b5c7d8; --muted-line:#a3b7c9;
    --line:#496173; --panel:#233648; --panel-line:#39566e;
    --accent:#15638d; --cyan-bg:#25435c; --good:#b3efdc; --good-bg:#274c47;
    --high:#ffd1ca; --high-bg:#623635; --high-border:#8c4a4a; --low:#c3deff;
    --neutral:#d2e3f0; --neutral-bg:#354859; --wait:#ffe0aa; --wait-bg:#574127;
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
     line counts per card (harness visual-review defect, 2026-12-26). */
  .readout { display:flex; align-items:center; gap:12px; flex-wrap:nowrap; margin:auto 0 6px; }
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
`;var D="uninus-water-control-card";var I="\u88DC\u6C34\u63A7\u5236",X=new Set(["input_number","number"]),j=new Set(["switch","input_boolean"]),G=new Set(["sensor","input_number","number"]),q=/^[a-z0-9_]+\.[a-z0-9_]+$/,Z=new Set(["","unknown","unavailable","none"]),k=Object.freeze({unavailable:"\u6DB2\u4F4D\u8B80\u503C\u7121\u6CD5\u53D6\u5F97",alarm:"\u544A\u8B66\u4E2D",above:"\u2191 \u9AD8\u65BC\u88DC\u6C34\u9580\u6ABB",below:"\u2193 \u4F4E\u65BC\u88DC\u6C34\u9580\u6ABB",inside:"\u6C34\u4F4D\u5728\u88DC\u6C34\u9580\u6ABB\u5167",unconfigured:"\u88DC\u6C34\u9580\u6ABB\u672A\u8A2D\u5B9A"}),U=Object.freeze({on:"\u958B",off:"\u95DC",unknown:"\u7121\u6CD5\u53D6\u5F97"});function L(a){return a==null?"\u672A\u7D81\u5B9A":U[a]??U.unknown}function B(a){return`\u6C34\u4F4D\u91CF\u7A0B\uFF1A0\u2013${a} m`}function V(){return{}}function A(a,e,t){if(typeof a!="string"||!q.test(a))return`${t}\u4E0D\u662F\u6709\u6548\u7684 entity id\uFF1A${String(a)}`;let n=a.split(".")[0];return e.has(n)?null:`${t}\u5FC5\u9808\u662F ${[...e].join("\uFF0F")} \u7DB2\u57DF\uFF1A${a}`}function Y(a){let e=[],t={zone_name:I,thresholds:{},shared_alarm_switch:null,tanks:[]},n=a&&typeof a=="object"?a:{};t.zone_name=typeof n.zone_name=="string"&&n.zone_name.trim()?n.zone_name.trim():I;let i=n.thresholds&&typeof n.thresholds=="object"?n.thresholds:{};for(let d of["refill_low","refill_high","alarm_low","alarm_high"]){let h=i[d];if(h==null||h==="")continue;let l=A(h,X,`\u9580\u6ABB entity\uFF08${d}\uFF09`);l?e.push(l):t.thresholds[d]=h}let o=i.refill_low!==void 0&&i.refill_low!==null&&i.refill_low!=="",p=i.refill_high!==void 0&&i.refill_high!==null&&i.refill_high!=="";o!==p&&e.push("\u88DC\u6C34\u9580\u6ABB\u9700\u6210\u5C0D\u8A2D\u5B9A\uFF1Arefill_low \u8207 refill_high \u5FC5\u9808\u540C\u6642\u7D81\u5B9A\u6216\u540C\u6642\u7559\u7A7A");let s=n.shared_alarm_switch;if(s!=null&&s!==""){let d=A(s,j,"\u5171\u7528\u544A\u8B66\u958B\u95DC");d?e.push(d):t.shared_alarm_switch=s}return(Array.isArray(n.tanks)?n.tanks:[]).forEach((d,h)=>{let l=d&&typeof d=="object"?d:{},f=typeof l.name=="string"&&l.name.trim()?l.name.trim():`\u6C34\u6876 ${h+1}`,u=typeof l.note=="string"?l.note.trim():"",m={id:`tank-${h}`,name:f,note:u,level:null,refill_switch:null,alarm_switch:null,scale_max:3};if(!l.level)e.push(`${f}\uFF1A\u7F3A\u5C11\u6DB2\u4F4D\u611F\u6E2C\u5668\uFF08level\uFF0C\u5FC5\u9808\uFF09`);else{let g=A(l.level,G,`${f} \u6DB2\u4F4D\u611F\u6E2C\u5668`);g?e.push(g):m.level=l.level}for(let g of["refill_switch","alarm_switch"]){let x=l[g];if(x==null||x==="")continue;let v=A(x,j,`${f} ${g==="refill_switch"?"\u88DC\u6C34\u958B\u95DC":"\u544A\u8B66\u958B\u95DC"}`);v?e.push(v):m[g]=x}if(l.scale_max!==void 0&&l.scale_max!==null&&l.scale_max!==""){let g=Number(l.scale_max);!Number.isFinite(g)||g<=0?e.push(`${f}\uFF1Ascale_max \u5FC5\u9808\u662F\u6B63\u6578`):m.scale_max=g}t.tanks.push(m)}),{config:t,errors:e}}function _(a,e){if(!e)return null;let t=a?.[e];if(!t)return null;let n=String(t.state??"").trim();if(!n||Z.has(n.toLowerCase()))return null;let i=Number(n);return Number.isFinite(i)?i:null}function S(a,e){if(!e)return null;let t=a?.[e];return t?t.state==="on"?"on":t.state==="off"?"off":"unknown":"unknown"}function y(a){if(!Number.isFinite(a))return"--";let e=a.toFixed(2);return e.length<=6?e:a.toExponential(1).replace("e+","e")}function P(a,e,t){let n=Number.isFinite(e.scale_max)&&e.scale_max>0?e.scale_max:3,i=_(t,e.level),o=i!==null,p=o?Math.min(n,Math.max(0,i)):0,s=_(t,a.thresholds.refill_low),c=_(t,a.thresholds.refill_high),d=S(t,e.refill_switch),h=S(t,e.alarm_switch),l=d==="on",f=h==="on",u=s!==null&&c!==null,m=o&&u&&i>=c,g=o&&u&&i<s,x=l&&!g,E=o&&p<=.01,v=[s!==null&&s>=0&&s<=n?{kind:"low",value:s,caption:"\u88DC\u6C34\u4F4E\u9580\u6ABB"}:null,c!==null&&c>=0&&c<=n?{kind:"high",value:c,caption:"\u88DC\u6C34\u9AD8\u9580\u6ABB"}:null],w;return f?w={text:k.alarm,tone:"alarm"}:o?u&&i>c?w={text:k.above,tone:"limit"}:u&&i<s?w={text:k.below,tone:"limit"}:u?w={text:k.inside,tone:""}:w={text:k.unconfigured,tone:"unknown"}:w={text:k.unavailable,tone:"unknown"},{id:e.id,name:e.name,note:e.note,levelEntity:e.level,refillSwitchEntity:e.refill_switch,alarmSwitchEntity:e.alarm_switch,scaleMax:n,level:i,measurable:o,clamped:p,percent:p/n*100,refillLow:s,refillHigh:c,markers:v,full:m,alert:g,refillOn:l,alarmOn:f,waterRunning:x,dry:E,relation:w,refillSwitch:d,alarmSwitch:h}}function W(a,e,t){let n=S(t,a.shared_alarm_switch),i=o=>e.filter(o).length;return{tankCount:e.length,refilling:i(o=>o.refillOn),alarming:i(o=>o.alarmOn),sharedAlarm:n,sharedAlarmOn:n==="on",refillLow:_(t,a.thresholds.refill_low),refillHigh:_(t,a.thresholds.refill_high),alarmLow:_(t,a.thresholds.alarm_low),alarmHigh:_(t,a.thresholds.alarm_high)}}var J=a=>String(a??"").replace(/[&<>"']/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[e]),r=(a,e)=>{let t=document.createElement(a);return e&&(t.className=e),t},b=(a,e)=>{a.textContent!==e&&(a.textContent=e)},K='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#08B4EE" d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',Q="0.1.0",C=class extends HTMLElement{static getStubConfig(){return V()}constructor(){super(),this._root=this.attachShadow({mode:"open"}),this._root.innerHTML=`<style>${H}</style><div class="shell"></div>`,this._shell=this._root.querySelector(".shell"),this._config=null,this._errors=[],this._hass=null,this._slots=[],this._built=!1,this._refs=null}setConfig(e){let{config:t,errors:n}=Y(e);this._config=t,this._errors=n,this._build()}set hass(e){this._hass=e,this._update()}connectedCallback(){this._config&&!this._built?this._build():this._update()}_build(){this._built=!0;let e=this._shell;e.innerHTML="";let t=r("div","pagehead"),n=r("span","brand");n.textContent="UNiNUS WATER CONTROL";let i=r("span","dim");i.textContent=`v${Q}`,t.append(n,i),e.append(t);let o=r("header","zone-head"),p=r("h2"),s=r("div","zone-pills"),c=r("span","pill"),d=r("span","pill run");d.hidden=!0;let h=r("span","pill high");h.hidden=!0;let l=r("span","pill high");l.hidden=!0,s.append(c,d,h,l),o.append(p,s),e.append(o);let f=r("div","notice");f.hidden=!0,e.append(f);let u=r("p","zone-meta");e.append(u);let m=r("div","tanks");e.append(m),this._refs={zoneTitle:p,pillTanks:c,pillRefill:d,pillAlarm:h,pillShared:l,notice:f,meta:u,grid:m},this._slots=this._config.tanks.map(g=>this._newTank(g,m)),this._update()}_newTank(e,t){let n=r("article","tank");n.dataset.tankId=e.id;let i=r("header","tank-top"),o=r("span","dropicon");o.innerHTML=K;let p=r("div","tank-title"),s=r("h3"),c=r("p","dim note");c.hidden=!0,p.append(s,c);let d=r("div","tank-pills"),h=r("span","pill run");h.textContent="\u88DC\u6C34\u4E2D",h.hidden=!0;let l=r("span","pill high");l.textContent="\u544A\u8B66\u4E2D",l.hidden=!0,d.append(h,l),i.append(o,p,d),n.append(i);let f=r("div","readout"),u=r("span","vessel");u.setAttribute("role","meter"),u.setAttribute("aria-valuemin","0");let m=r("span","vclip"),g=r("span","water"),x=r("span","ripple");x.append(r("span","vortex"),r("span","sr"),r("span","sr s2")),g.append(r("span","bub b1"),r("span","bub b2"),x),m.append(g),u.append(m,r("span","sheen"),r("span","stream"),r("span","rim"));let E=["low","high"].map(z=>{let F=r("span",`vessel-marker ${z}`);F.setAttribute("aria-hidden","true");let N=r("span",`marker-connector ${z}`);N.setAttribute("aria-hidden","true");let R=r("span",`marker-label ${z}`);return R.setAttribute("aria-hidden","true"),u.append(F,N,R),{kind:z,line:F,connector:N,label:R}}),v=r("button","reading");v.type="button";let w=r("span","value"),$=r("small");$.textContent=" m";let O=r("span","relation");v.append(w,$,O),v.addEventListener("click",()=>this._moreInfo(e.level)),f.append(u,v),n.append(f);let M=r("p","switch-lines");return n.append(M),t.append(n),{host:n,title:s,note:c,pillRun:h,pillAlarm:l,vessel:u,water:g,markers:E,value:w,unit:$,relation:O,switchLines:M}}_update(){if(!this._built||!this._config||!this._hass)return;let e=this._shell,t=this._refs,n=this._config,i=this._hass.states??{};e.toggleAttribute("data-dark",this._hass.themes?.darkMode===!0),b(t.zoneTitle,n.zone_name);let o=n.tanks.map(s=>P(n,s,i)),p=W(n,o,i);b(t.pillTanks,`${p.tankCount} \u6876`),t.pillRefill.hidden=p.refilling===0,b(t.pillRefill,`\u88DC\u6C34\u4E2D ${p.refilling}`),t.pillAlarm.hidden=p.alarming===0,b(t.pillAlarm,`\u544A\u8B66\u4E2D ${p.alarming}`),t.pillShared.hidden=!p.sharedAlarmOn,b(t.pillShared,"\u5171\u7528\u544A\u8B66\u4E2D"),this._updateNotice(),b(t.meta,this._metaText(p)),o.forEach((s,c)=>this._paintTank(this._slots[c],s))}_updateNotice(){let e=this._refs.notice,t=this._errors;t.length?(e.hidden=!1,e.innerHTML=`<strong>\u5361\u7247\u8A2D\u5B9A\u6709\u554F\u984C\uFF08${t.length}\uFF09\uFF1A</strong><ul>${t.map(n=>`<li>${J(n)}</li>`).join("")}</ul>`):this._config.tanks.length?(e.hidden=!0,e.innerHTML=""):(e.hidden=!1,e.innerHTML="\u5C1A\u672A\u8A2D\u5B9A\u6C34\u6876\uFF1A\u5728\u5361\u7247\u8A2D\u5B9A\u7684 <code>tanks</code> \u52A0\u5165\u6C34\u6876\uFF08<code>name</code>\u3001<code>level</code> \u5FC5\u586B\uFF09\uFF0C\u6309\u300C\u5132\u5B58\u300D\u5F8C\u986F\u793A\u3002")}_metaText(e){let t=[],n=(i,o,p)=>{Number.isFinite(o)&&Number.isFinite(p)&&t.push(`${i}\uFF1A\u4E0B ${y(o)} m \u30FB \u4E0A ${y(p)} m`)};return n("\u88DC\u6C34\u9580\u6ABB",e.refillLow,e.refillHigh),n("\u544A\u8B66\u9580\u6ABB",e.alarmLow,e.alarmHigh),e.sharedAlarm!==null&&t.push(`\u5171\u7528\u544A\u8B66\u958B\u95DC\uFF1A${L(e.sharedAlarm)}`),t.length?t.join("\uFF5C"):"\u9580\u6ABB\u8207\u5171\u7528\u958B\u95DC\u5C1A\u672A\u7D81\u5B9A\uFF08\u898B README \u8A2D\u5B9A\u8AAA\u660E\uFF09"}_paintTank(e,t){b(e.title,t.name),e.note.hidden=!t.note,b(e.note,t.note),e.pillRun.hidden=!t.refillOn,e.pillAlarm.hidden=!t.alarmOn;let n=e.vessel;n.style.setProperty("--level",`${t.percent}%`),e.water.style.height=`${t.percent}%`,e.water.classList.toggle("full",t.full),e.water.classList.toggle("alert",t.alert),e.water.classList.toggle("running",t.waterRunning),n.classList.toggle("alert",t.alert),n.classList.toggle("running",t.waterRunning),n.classList.toggle("alarm",t.alarmOn),n.classList.toggle("dry",t.dry),e.host.classList.toggle("refilling",t.refillOn),n.setAttribute("aria-valuemax",String(t.scaleMax)),n.setAttribute("aria-valuenow",String(Number(t.clamped.toFixed(2)))),n.setAttribute("aria-label",`${t.name}\uFF0C${B(t.scaleMax)}`);let i=[];e.markers.forEach((o,p)=>{let s=t.markers[p],c=t.measurable&&s;if(o.line.hidden=o.connector.hidden=o.label.hidden=!c,!c)return;n.style.setProperty(`--${o.kind}-mark`,`${s.value/t.scaleMax*100}%`);let d=y(s.value);o.label.dataset.valueLength=String(d.length),b(o.label,`${o.kind==="low"?"\u4E0B":"\u4E0A"} ${d}`),o.label.title=`${s.caption} ${s.value} m`,i.push(o.label.title)}),n.toggleAttribute("data-both-markers",i.length===2),i.length?n.setAttribute("aria-description",i.join("\uFF0C")):n.removeAttribute("aria-description"),b(e.value,t.measurable?y(t.level):"--"),e.unit.hidden=!t.measurable,b(e.relation,t.relation.text),t.relation.tone?e.relation.dataset.tone=t.relation.tone:delete e.relation.dataset.tone,b(e.switchLines,`\u88DC\u6C34\u958B\u95DC\uFF1A${L(t.refillSwitch)} \u30FB \u544A\u8B66\u958B\u95DC\uFF1A${L(t.alarmSwitch)}`)}_moreInfo(e){e&&this.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:e}}))}};var T=D,ee="0.1.0";customElements.get(T)||customElements.define(T,C);window.customCards=window.customCards||[];window.customCards.some(a=>a.type===T)||window.customCards.push({type:T,name:"UNiNUS Water Control Card",description:"\u6EAB\u5BA4\u88DC\u6C34\u63A7\u5236\u5361\u7247\uFF1A\u6C34\u6876\u52D5\u756B\u3001\u6DB2\u4F4D\u8207\u9580\u6ABB\u986F\u793A\uFF1B\u63A7\u5236\u908F\u8F2F\u7531\u6EAB\u5BA4\u898F\u5247\u5F15\u64CE\u8655\u7406\u3002",documentationURL:"https://github.com/ivanlee1007/uninus-water-control-card"});console.info(`%c UNiNUS WATER CONTROL CARD %c v${ee} `,"color:#0d3446;background:#7fd4f7;font-weight:800;padding:3px 6px","color:#fff;background:#14536b;padding:3px 6px");
