export const style=`
body.ui2 {
    --ink:#1f2a44; --sub:#6b758c; --line:#e3e6ec; --sheet:rgba(246,247,248,.95);
    --shade:0 4px 15px #10203b33; --round:14px; --status-width:142px;
    --font:system-ui,sans-serif;
}
.ui2 :is(#game-hud,#touch-controls,#notice-area,#quick-actions,.font-vice) {
    font-family:var(--font); color:var(--ink); text-shadow:none;
}
.ui2 :is(#status-card,#zone-arrival,#center-banner,#mission-panel,#pursuit-hud-panel,#joystick-zone,
    #pwa-install-btn,#pwa-ios-hint,#u-fps,#fps-diagnostics) {
    border:0; background:var(--sheet)!important; color:var(--ink)!important; border-radius:14px;
    box-shadow:var(--shade); backdrop-filter:none; animation:none;
}
.ui2 #status-card { padding:9px 13px; font-variant-numeric:tabular-nums; }
.ui2 #status-card > div:nth-child(2),.ui2 #hud-cash { color:#218561; font:700 20px/1.3 var(--font); }
.ui2 #status-card > div:nth-child(3) { padding-top:5px; margin-top:5px; border-color:var(--line); gap:6px; }
.ui2 #status-card #hud-speed { font:700 30px/1 var(--font); color:var(--ink); }
.ui2 #hud-speed+span { color:var(--sub); font-size:11px; text-transform:lowercase; }
.ui2 #hud-gear,.ui2 #wanted-badge { color:var(--ink); background:var(--line); font-size:10px; padding:2px 4px; }
.ui2 #hud-stars .star { color:#cdd2de; }
.ui2 #hud-stars .text-rose-500 { color:var(--ink); }
.ui2 :is(#hud-rpm-wrap,#pursuit-hud-panel,#mission-panel,#zone-arrival,#explore-picks,#desktop-hints) * { color:var(--ink); text-shadow:none; }
.ui2 #hud-rpm-wrap>div:first-child { font-size:9px; }
.ui2 :is(#hud-rpm-wrap>div:last-child,#hud-nitro-wrap,#pursuit-hud-panel>div:nth-child(2)) { background:#cdd2de; height:4px; }
.ui2 :is(#hud-rpm-bar,#pursuit-meter-bar) { background:var(--ink); }
.ui2 #hud-nitro-bar { background:#218561; }
.ui2 #zone-arrival { max-width:var(--radar-size); }
.ui2 #center-banner { width:fit-content; padding:9px 14px; }
.ui2 #center-banner > div { background:none; color:var(--ink); font-style:normal; border:0; box-shadow:none; filter:none; padding:0; }
.ui2 #center-banner #banner-sub { color:var(--sub); }
.ui2 #banner-sub:empty { display:none; }
.ui2 #travel-fade { background:#f6f7f8; }
.ui2 #u-fps { position:fixed; left:calc(var(--left-edge) + var(--radar-size) + 9px); top:var(--top-edge); font:bold 11px var(--font); padding:6px; }
.ui2 #fps-diagnostics { max-width:48vw; white-space:pre-wrap!important; overflow-wrap:anywhere; }
.ui2 #joystick-zone { border-radius:50%; background:rgba(246,247,248,.72)!important; }
.ui2 #joystick-zone > :not(#joystick-knob) { border-color:#6b758c55; }
.ui2 #joystick-knob { background:var(--ink); box-shadow:var(--shade); }
.ui2 #touch-controls .vh-btn {
    background:var(--sheet)!important; color:var(--ink)!important; border:none!important; border-radius:var(--round)!important;
    text-shadow:none; box-shadow:var(--shade)!important; justify-content:center; filter:none; font:700 13px var(--font);
}
.ui2 #touch-controls #btn-drive-gas { background:var(--ink)!important; color:white!important; }
.ui2 #touch-controls .vh-btn:is(:active,.active-press) { background:#cdd2de!important; transform:translateY(2px); }
.ui2 #touch-controls #btn-drive-gas:is(:active,.active-press) { background:#394968!important; }
.ui2 #touch-controls .vh-btn :is(svg,.vh-lbl,#btn-car-action-label) { color:inherit; font:inherit; text-shadow:none; }
.ui2 #touch-controls svg { stroke:currentColor; }
.ui2 #touch-controls .vh-btn:before,.ui2 #btn-car-action svg,.ui2 #drive-secondary .vh-lbl { display:none; }
.ui2 #btn-car-action-label { color:var(--ink)!important; }
.ui2 #radar-container:focus-visible { outline-color:var(--ink); }
.ui2 #btn-horn { width:48px; }
@media(max-height:429px) {
    .ui2 #drive-controls-cluster { --gas-width:56px; --gas-height:86px; --brake-width:56px; --brake-height:82px; }
    .ui2 #action-controls,.ui2 #drive-controls-cluster:not(.hidden) { gap:10px; }
    .ui2 #context-controls,.ui2 #drive-secondary { gap:8px; }
}
@media(max-height:355px) {
    .ui2 #status-card { padding:4px 8px; }
    .ui2 #status-card #hud-speed { font-size:18px; }
    .ui2 #status-card > div:nth-child(3) { padding-top:2px; margin-top:2px; }
    .ui2 #action-controls,.ui2 #drive-controls-cluster:not(.hidden) { gap:4px; }
}
@media(max-width:599px) {
    .ui2 #u-fps { top:calc(var(--top-edge) + 146px); left:auto; right:var(--right-edge); }
    .ui2 #notice-area { top:calc(var(--top-edge) + var(--radar-size) + 95px); }
    .ui2 #fps-diagnostics { bottom:210px!important; max-width:94vw; width:max-content; }
}
body.ui2:has(#quick-actions[open]) :is(#game-hud,#touch-controls,#fps-diagnostics) { visibility:hidden; }
.ui2 #quick-actions {
    --l:max(12px,env(safe-area-inset-left)); --r:max(12px,env(safe-area-inset-right));
    --top:max(12px,env(safe-area-inset-top)); --bottom:max(12px,env(safe-area-inset-bottom));
    padding:0; background:transparent; font:500 13px/1.35 var(--font);
}
.ui2 #quick-actions::backdrop { background:#111c3626; }
.ui2 #quick-actions:has(#garage-modal.flex)::backdrop { background:transparent; }
.ui2 #quick-actions :is(header,#quick-actions-list) { position:absolute; top:var(--top); z-index:80; border:0; }
.ui2 #quick-actions header { right:var(--r); padding:0; }
.ui2 #quick-actions-title,.ui2 #world-map .m2 :is(.rail,.close),.ui2 #quick-actions :is(#settings-modal,#garage-modal,#hub-world)>:not(.u-page) { display:none; }
.ui2 #quick-actions-list,.ui2 #quick-actions-close,.ui2 .u-glass,.ui2 #quick-actions :is(#settings-modal,#hub-world) .u-page {
    border-radius:var(--round); box-shadow:var(--shade); background:var(--sheet); color:var(--ink);
}
.ui2 #quick-actions-list { left:var(--l); display:flex; flex-direction:column; gap:2px; padding:4px; }
.ui2 #quick-actions-list button { color:var(--sub); background:transparent; flex:0 0 44px; width:44px; display:grid; place-items:center; border-radius:10px; }
.ui2 #quick-actions-list span { display:none; }
.ui2 #quick-actions-list svg { width:22px; height:22px; stroke:currentColor; fill:none; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
.ui2 #quick-actions-close { border-radius:50%; font-size:18px; font-weight:bold; }
.ui2 #quick-actions #quick-actions-list [aria-selected=true],.ui2 #quick-actions .u-page :is([aria-pressed=true]:not(.u-palette button),.u-primary) {
    color:white; background:var(--ink); font-weight:700; box-shadow:none;
}
.ui2 #quick-actions :is(button,input):is(:focus-visible,.pad-focus) { outline:2px solid #4684c3; outline-offset:-2px; box-shadow:none; }
.ui2 #quick-actions #hub-world { padding:0; }
.ui2 .u-page {
    position:absolute; top:var(--top); bottom:var(--bottom); left:calc(var(--l) + 64px); right:calc(var(--r) + 56px);
    color:var(--ink); overflow:hidden; font-size:13px;
}
.ui2 .u-page h2 { font:700 17px/1.4 var(--font); margin:0; }
.ui2 .u-page :is(button,input) { font:inherit; color:inherit; border:0; cursor:pointer; padding:0; border-radius:9px; background:transparent; }
.ui2 .u-page button { touch-action:manipulation; }
.ui2 .u-page button:active { filter:brightness(.87); }
.ui2 .u-page :is(p,small) { color:var(--sub); font-size:12px; line-height:1.5; }
.ui2 .u-page p { margin:12px 0; }
.ui2 #settings-modal .u-page { display:grid; grid-template-columns:clamp(115px,17vw,170px) 1fr; }
.ui2 :is(.u-scroll,.u-categories,.u-cars,#hub-world .u-page) { overflow:auto; touch-action:pan-y; scrollbar-width:thin; }
.ui2 .u-categories { border-right:1px solid var(--line); padding:12px 10px; }
.ui2 .u-categories h2 { margin:0 6px 9px; }
.ui2 .u-categories button { width:100%; text-align:left; padding:0 14px; color:var(--sub); }
.ui2 .u-scroll { padding:6px clamp(12px,2.5vw,26px); }
.ui2 .u-row { min-height:49px; display:flex; align-items:center; gap:6px; flex-wrap:wrap; border-bottom:1px solid var(--line); padding:2px 0; }
.ui2 .u-row>span { margin-right:auto; }
.ui2 .u-options { background:var(--line); border-radius:11px; display:flex; flex-wrap:wrap; justify-content:flex-end; }
.ui2 .u-options button { position:relative; padding:0 11px; color:var(--sub); font-size:12px; }
.ui2 .u-switch { position:relative; }
.ui2 .u-switch:before,.ui2 .u-switch:after { content:''; position:absolute; top:10px; left:1px; border-radius:20px; width:42px; height:24px; background:#cdd2de; }
.ui2 .u-switch:after { top:13px; left:4px; width:18px; height:18px; background:white; }
.ui2 .u-switch[aria-checked=true]:before { background:var(--ink); }
.ui2 .u-switch[aria-checked=true]:after { left:22px; }
.ui2 .u-row input { accent-color:var(--ink); width:min(40%,190px); touch-action:pan-y; }
.ui2 #hub-world .u-page { max-width:420px; padding:14px 18px; }
.ui2 #hub-world h2 { margin-bottom:8px; }
.ui2 [data-control=sky] button { padding:0 6px; }
.ui2 [data-control=crates] { border:none; margin-top:6px; }
.ui2 progress { display:block; width:100%; height:6px; border-radius:3px; overflow:hidden; accent-color:var(--ink); }
.ui2 progress::-webkit-progress-bar { background:#cdd2de; }
.ui2 progress::-webkit-progress-value { background:var(--ink); }
.ui2 #quick-actions #explore-picks,.ui2 #quick-actions #explore-picks [data-explore-card] { background:var(--sheet); border:1px solid var(--line); box-shadow:none; }
.ui2 #quick-actions #explore-picks :is(h2,p,span) { color:var(--ink); }
.ui2 #quick-actions #explore-picks .explore-next-btn { color:white; background:var(--ink); }
.ui2 .u-page .u-primary { width:100%; font-weight:bold; }
.ui2 #garage-modal .u-page { right:var(--r); --stock:min(32vw,270px); }
.ui2 .u-glass { position:absolute; padding:10px 14px; }
.ui2 .u-title { top:0; left:0; max-width:calc(100% - var(--stock) - 10px); }
.ui2 .u-money { top:0; right:56px; font:bold 16px var(--font); color:#218561; }
.ui2 .u-stock { bottom:0; top:50px; right:0; width:var(--stock); display:flex; flex-direction:column; padding:8px; gap:6px; }
.ui2 .u-cars { min-height:0; }
.ui2 .u-cars button { padding:4px 9px; min-height:44px; width:100%; display:grid; grid-template-columns:1fr auto; text-align:left; align-items:center; border-bottom:1px solid var(--line); }
.ui2 .u-cars small { grid-row:2; font-size:10px; }
.ui2 .u-cars span { grid-area:1 / 2 / 3; font:500 11px var(--font); max-width:85px; }
.ui2 .u-cars [aria-pressed=true] small { color:var(--line); }
.ui2 .u-tools { bottom:0; left:0; width:min(336px,100% - var(--stock) - 10px); padding:9px 12px; }
.ui2 .u-palette { display:flex; flex-wrap:wrap; justify-content:space-between; }
.ui2 .u-palette button:after { content:''; display:block; background:var(--paint); margin:auto; width:27px; height:27px; border-radius:50%; }
.ui2 .u-palette button[aria-pressed=true]:after { outline:2px solid var(--ink); outline-offset:2px; }
.ui2 .u-upgrade,.ui2 .u-level { display:flex; align-items:center; justify-content:space-between; gap:5px; width:100%; }
.ui2 .u-level i { flex:1; height:5px; border-radius:4px; background:#cdd2de; }
.ui2 .u-level i.filled { background:var(--ink); }
@media(max-width:600px) {
    .ui2 #quick-actions :is(#garage-modal,#settings-modal,#hub-world) .u-page { left:var(--l); right:var(--r); top:calc(var(--top) + 62px); }
    .ui2 #quick-actions #quick-actions-list { flex-direction:row; }
    .ui2 #settings-modal .u-page { grid-template-columns:1fr; grid-template-rows:auto 1fr; }
    .ui2 .u-categories { display:flex; border-bottom:1px solid var(--line); overflow-x:auto; touch-action:pan-x; padding:6px; }
    .ui2 .u-categories h2 { display:none; }
    .ui2 .u-categories button { padding:0 5px; font-size:12px; }
    .ui2 .u-row { padding:8px 0; }
    .ui2 #garage-modal .u-page { --stock:100%; }
    .ui2 .u-title { max-width:65%; }
    .ui2 .u-money { right:0; }
    .ui2 .u-tools { width:100%; bottom:min(37vh,300px); }
    .ui2 .u-stock { top:auto; height:calc(min(37vh,300px) - 10px); }
}
`;
