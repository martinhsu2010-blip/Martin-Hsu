export const style = `
:root { --radar-size: min(156px,38vh,36vw); }
@media(max-width:700px) { :root { --radar-size:min(130px,34vh,36vw); } }
#radar-container { border:3px solid white; padding:0; overflow:hidden; border-radius:22px; display:block; box-shadow:0 5px 16px #0007; }
#radar-container > :not(:last-child), #world-map > :not(.m2), .m2 [hidden], .m2[hidden] { display:none!important; }
#radar-container canvas { width:100%; height:100%; }
#zone-arrival { top:calc(var(--top-edge) + var(--radar-size) + 8px); }
#quick-actions #world-map:not(.hidden) { position:fixed; inset:0; background:#3a9bbb!important; }
.m2 { color:#1f2a44; font:700 13px/1.3 system-ui,sans-serif; text-align:left; }
.m2 *, .m2 { box-sizing:border-box; }
.m2 svg { width:21px; height:21px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
.m2.glass, .m2 .glass { background:rgba(246,247,248,.95); border-radius:14px; box-shadow:0 4px 14px #0a23324d; }
#world-map .m2 button,.m2 button { min-width:0; min-height:0; display:grid; place-items:center; padding:0; margin:0; border:none; background:transparent; color:inherit; font:inherit; cursor:pointer; border-radius:9px; }
.m2 i, #world-map .m2 button.dark { display:grid; place-items:center; background:#1f2a44; color:white; }
.m2 small { display:block; color:#6b758c; font-size:10px; }
.m2.screen,.m2.screen canvas { position:absolute; inset:0; width:100%; height:100%; touch-action:none; overflow:hidden; }
.m2.screen { --l:max(12px,env(safe-area-inset-left)); --r:max(12px,env(safe-area-inset-right)); }
.m2.screen > * { position:absolute; }
.m2.screen canvas { cursor:grab; }
.m2.screen canvas:active { cursor:grabbing; }
.m2 .distance { pointer-events:none; font-size:11px; background:white; border-radius:6px; padding:2px 5px; white-space:nowrap; transform:translateX(-50%); }
.has-pad .m2.screen:after { content:'+'; position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); font-size:24px; pointer-events:none; }
.m2 .label { transform:translate(-50%,-50%); font-size:10px; letter-spacing:2px; text-shadow:0 0 3px white,0 0 3px white,0 0 3px white; white-space:nowrap; pointer-events:none; }
#world-map .m2 .pin { width:44px; height:44px; padding-top:9px; transform:translate(-50%,-100%); filter:drop-shadow(0 3px 2px #0a192873); transform-origin:50% 100%; align-items:start; }
.m2 .pin i { width:28px; height:28px; border-radius:50%; border:2px solid white; }
.m2 .pin svg { width:18px; height:18px; }
.m2 .pin:after { content:''; position:absolute; top:34px; border:5px solid transparent; border-top:8px solid #1f2a44; }
#world-map .m2 .pin.on { transform:translate(-50%,-100%) scale(1.22); z-index:1; }
.m2 .pin.on i { background:white; color:#1f2a44; border-color:#1f2a44; }
.m2 .rail,.m2 .close,.m2 .zoom,.m2 .places,.m2 .list,.m2 .card { z-index:2; }
.m2 .rail { top:12px; left:var(--l); padding:4px; display:grid; gap:2px; color:#6b758c; }
.m2 .rail button { width:44px; height:min(44px,17vh); }
#world-map .m2 .rail button:hover,.m2 .list button:hover { background:#dce3ed; color:#1f2a44; }
#world-map .m2 .close,#world-map .m2 .places { top:12px; right:var(--r); width:44px; height:44px; font-size:17px; border-radius:50%; background:#f6f7f8f5; }
#world-map .m2 .places { top:60px; }
.m2 .zoom { right:var(--r); bottom:8px; font-size:19px; }
.m2 .zoom button { width:44px; height:44px; }
.m2 .card { width:min(184px,100vw - 128px); padding:9px 10px; }
.m2 .row { display:flex; align-items:center; gap:8px; }
.m2 .row i { width:36px; height:36px; border-radius:10px; flex-shrink:0; }
.m2 .card .row:last-child { margin-top:7px; gap:6px; }
#world-map .m2 .card button { flex:1; height:44px; background:#e3e6ec; font-size:12px; }
#world-map .m2 .card button.dark { flex:1.4; background:#1f2a44; }
.m2 .list { top:8px; right:calc(var(--r) + 52px); max-height:calc(100% - 16px); overflow:auto; width:min(232px,100vw - 132px); padding:6px; touch-action:pan-y; }
#world-map .m2 .list button { display:flex; gap:9px; padding:7px; width:100%; min-height:44px; text-align:left; touch-action:pan-y; }
.m2 .list svg { flex-shrink:0; }
`;
