// T-060 stage B: what one reads and presses at a ride: the offer to get on, "get off" while it stands, arms up, lap times, the comfort setting, the picture
// at the exit. Plain elements over the canvas, in the look of ui2; large enough for a thumb, and never in the way of the map button.
import { say } from './land.js';
const CSS = `
#w2-ride { position:fixed; inset:0; z-index:38; pointer-events:none; font-family:inherit; --r-ink:#1c2430; --r-paper:rgba(247,248,249,.94); --r-sun:#ffb424; --r-sea:#1278b4; }
#w2-ride-fade { position:fixed; inset:0; z-index:37; background:#05070b; opacity:0; pointer-events:none; display:none; }
#w2-ride button { pointer-events:auto; touch-action:manipulation; border:0; cursor:pointer; font:700 17px/1.15 inherit; color:var(--r-ink); background:var(--r-paper); border-radius:16px; box-shadow:0 3px 14px rgba(8,16,28,.28); -webkit-tap-highlight-color:transparent; user-select:none; -webkit-user-select:none; }
#w2-ride button:focus-visible { outline:3px solid var(--r-sea); outline-offset:2px; }
#w2-ride [hidden] { display:none!important; }
#w2-ride-main { position:absolute; left:50%; bottom:calc(22px + env(safe-area-inset-bottom)); transform:translateX(-50%); min-height:60px; min-width:190px; max-width:min(74vw,420px); padding:10px 20px; display:flex; align-items:center; justify-content:center; gap:12px; background:var(--r-sun)!important; font-size:18px!important; }
#w2-ride-main small { display:block; font-weight:600; font-size:13px; opacity:.78; margin-top:2px; }
#w2-ride-main kbd { font:800 14px/1 ui-monospace,Menlo,monospace; border:2px solid currentColor; border-radius:7px; padding:5px 8px; opacity:.85; }
#w2-ride-arms { position:absolute; right:calc(20px + env(safe-area-inset-right)); bottom:calc(26px + env(safe-area-inset-bottom)); width:92px; height:92px; border-radius:50%!important; font-size:15px!important; }
#w2-ride-arms.on { background:var(--r-sun); }
#w2-ride-pedals { position:absolute; right:calc(18px + env(safe-area-inset-right)); bottom:calc(24px + env(safe-area-inset-bottom)); display:flex; gap:14px; align-items:flex-end; }
#w2-ride-pedals button { width:76px; height:76px; border-radius:20px; font-size:15px; } #w2-ride-pedals button:last-child { height:112px; background:#8fd694; } #w2-ride-pedals button.on { filter:brightness(.82); }
#w2-ride-side { position:absolute; right:calc(14px + env(safe-area-inset-right)); top:calc(112px + env(safe-area-inset-top)); display:flex; flex-direction:column; gap:10px; align-items:flex-end; }
#w2-ride-side button { min-height:44px; padding:8px 13px; font-size:13.5px; font-weight:650; border-radius:12px; background:rgba(247,248,249,.86); } #w2-ride-side button[aria-pressed=true] { background:#cfe9d4; }
#w2-ride-line { position:absolute; left:50%; top:calc(74px + env(safe-area-inset-top)); transform:translateX(-50%); padding:9px 18px; border-radius:14px; background:rgba(14,20,30,.72); color:#fff; font:700 17px/1.25 inherit; font-variant-numeric:tabular-nums; text-align:center; white-space:pre; }
#w2-ride-count { position:absolute; left:50%; top:34%; transform:translate(-50%,-50%); font:900 120px/1 inherit; color:#fff; text-shadow:0 4px 30px rgba(0,0,0,.55); }
#w2-ride-photo { position:absolute; left:50%; top:46%; transform:translate(-50%,-50%) rotate(-1.5deg); background:#fdfcf8; padding:12px 12px 10px; border-radius:6px; box-shadow:0 18px 50px rgba(0,0,0,.5); pointer-events:auto; width:min(72vw,62vh,520px); text-align:center; color:#232a35; font:700 16px/1.3 inherit; }
#w2-ride-photo canvas { width:100%; display:block; border-radius:3px; } #w2-ride-photo p { margin:9px 0 8px; } #w2-ride-photo button { min-height:44px; padding:8px 18px; box-shadow:none; background:#e8ebef; }
body.w2-riding :is(#foot-controls-cluster,#context-controls,#drive-controls-cluster,#steer-cluster,#drive-secondary) { visibility:hidden!important; pointer-events:none!important; } body.w2-riding #context-controls *, body.w2-riding #foot-controls-cluster * { pointer-events:none!important; }
body.w2-riding:not(.w2-driving) #joystick-zone { visibility:hidden!important; pointer-events:none!important; }
@media (max-height:460px) { #w2-ride-main { min-height:54px; bottom:calc(12px + env(safe-area-inset-bottom)); } #w2-ride-line { top:calc(52px + env(safe-area-inset-top)); font-size:15px; } #w2-ride-photo { width:min(60vw,74vh); top:48%; } #w2-ride-count { font-size:84px; } }
@media (hover:hover) and (pointer:fine) { #w2-ride:not(.touch) :is(#w2-ride-arms,#w2-ride-pedals) { display:none; } }`;
export const TEXT = { board: ['Ride', '搭乘'], off: ['Get off', '下車'], again: ['or stay for another round', '不下車就再坐一趟'], ready: ['Ready when you are', '到站，可以下車'], arms: ['Arms up', '舉雙手'], comfort: ['Comfort: steady view', '舒適：畫面穩定'], skip: ['Skip to the end', '直接到終點'], keep: ['Close', '關閉'], photo: ['Your ride photo', '您的乘坐照片'], lap: ['Lap', '圈'], place: ['Place', '名次'], last: ['last', '上圈'], best: ['best', '最佳'], go: ['GO', '出發'], won: ['Finished: place', '完賽：第'], gas: ['Go', '油門'], brake: ['Brake', '煞車'], left: ['Time left', '剩餘時間'], steer: ['Steer', '轉方向'], soon: ['Starting soon', '即將出發'], join: ['Join the line · 25 s at most', '排隊，最多等 25 秒'], pass: ['Express pass', '快速通關'], now: ['skip the line, ride now', '不用排隊，馬上搭乘'], leave: ['Leave the line', '離開隊伍'], ahead: ['In line · ahead of you:', '排隊中 · 前面還有'], next: ['You are next', '下一位就是您'], about: ['about', '大約'], turn: ['Left and right turn the cup', '左右鍵轉動杯子'] };
export const clockText = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

export function createHud({ act, skip, comfort, closePhoto }) {
    if (typeof document === 'undefined') return null; const E = {}, held = { arms: false, gas: false, brake: false }, shown = {}; let built = false;
    function build() {
        built = true; const style = document.createElement('style'); style.textContent = CSS; document.head.append(style); const root = E.root = document.createElement('div'); root.id = 'w2-ride';
        root.innerHTML = '<div id="w2-ride-line" role="status" hidden></div><div id="w2-ride-count" aria-live="assertive" hidden></div><div id="w2-ride-side" hidden><button type="button" id="w2-ride-comfort" aria-pressed="false"></button><button type="button" id="w2-ride-skip"></button></div><button type="button" id="w2-ride-arms" hidden></button><div id="w2-ride-pedals" hidden><button type="button" id="w2-ride-brake"></button><button type="button" id="w2-ride-gas"></button></div><button type="button" id="w2-ride-main" hidden><kbd aria-hidden="true">F</kbd><span><b></b><small></small></span></button><div id="w2-ride-photo" role="dialog" hidden><canvas></canvas><p></p><button type="button"></button></div>';
        E.fade = document.createElement('div'); E.fade.id = 'w2-ride-fade'; document.body.append(E.fade, root); const id = n => root.querySelector('#w2-ride-' + n); for (const n of ['line', 'count', 'side', 'comfort', 'skip', 'arms', 'pedals', 'brake', 'gas', 'main', 'photo']) E[n] = id(n); E.big = E.main.querySelector('b'); E.small = E.main.querySelector('small'); E.key = E.main.querySelector('kbd');
        // The world behind hears nothing of these.
        for (const t of ['pointerdown', 'touchstart', 'mousedown', 'wheel']) root.addEventListener(t, e => e.stopPropagation(), { passive: true }); const press = (el, f) => el.addEventListener('click', e => { e.stopPropagation(); el.blur(); f(); }); press(E.main, act); press(E.skip, skip); press(E.comfort, comfort); press(E.photo.querySelector('button'), closePhoto);
        for (const n of ['arms', 'gas', 'brake']) { const el = E[n], set = on => { held[n] = on; el.classList.toggle('on', on); }; el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) { /* made by a script */ } set(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => set(false)); el.addEventListener('contextmenu', e => e.preventDefault()); }
        if (('ontouchstart' in window) || navigator.maxTouchPoints > 0) root.classList.add('touch');
    }
    const text = (el, s) => { if (el.textContent !== s) el.textContent = s; }, show = (el, on) => { if (el.hidden === on) el.hidden = !on; };
    return {
        held, E, get built() { return built; },
        fade(k) { if (!built) { if (!k) return; build(); } const o = k <= 0 ? 0 : k; if (shown.fade === o) return; shown.fade = o; E.fade.style.display = o ? 'block' : 'none'; E.fade.style.opacity = o.toFixed(3); },
        // main: null or [large, small, key]; state of the ride or null.
        draw({ main = null, riding = false, driving = false, spinning = false, arms = false, skip = false, calm = false, line = '', count = '', queue = false, quiet = false, skipText = '', calmText = '' }) {
            if (!built) { if (!main && !riding) return; build(); } show(E.main, !!main); if (main) { text(E.big, main[0]); text(E.small, main[1] || ''); text(E.key, main[2] || 'F'); show(E.key, !E.root.classList.contains('touch') || main[2] === 'Y'); E.main.setAttribute('aria-label', main[0] + (main[1] ? '. ' + main[1] : '')); }
            show(E.side, riding || queue); show(E.comfort, riding && !quiet); show(E.skip, skip || queue); if (queue) text(E.skip, say(TEXT.leave)); show(E.arms, riding && arms); show(E.pedals, riding && driving); show(E.line, !!line); text(E.line, line); show(E.count, !!count); text(E.count, count); if (riding) { text(E.comfort, calmText || say(TEXT.comfort)); E.comfort.setAttribute('aria-pressed', calm); text(E.skip, skipText || say(TEXT.skip)); text(E.arms, say(TEXT.arms)); text(E.gas, say(TEXT.gas)); text(E.brake, say(TEXT.brake)); }
            if (shown.riding !== riding) { shown.riding = riding; document.body.classList.toggle('w2-riding', riding); } const stick = driving || spinning; if (shown.stick !== stick) { shown.stick = stick; document.body.classList.toggle('w2-driving', stick); E.root.classList.toggle('drive', stick); } if (!riding) held.arms = held.gas = held.brake = false;
        },
        photo(image, name) { if (!built) build(); show(E.photo, !!image); if (!image) return; const c = E.photo.querySelector('canvas'); c.width = image.width; c.height = image.height; c.getContext('2d').drawImage(image, 0, 0); text(E.photo.querySelector('p'), say(TEXT.photo) + ' · ' + name); text(E.photo.querySelector('button'), say(TEXT.keep)); }, get photoOpen() { return built && !E.photo.hidden; }
    };
}
