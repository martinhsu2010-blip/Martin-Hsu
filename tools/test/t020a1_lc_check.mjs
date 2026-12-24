// T-020A1-S0 LC-01..LC-04 browser check (D-174, S0 method addendum v1.0): real DOM release handlers on BASE,
// with the game loop frozen (rAF 'animate' captured, never run) and the real player update driven with a controlled dt.
// Also reads the post-load physics wheel layout of the GLB car models for the Node baseline. Headless; not device FPS.
// Usage: node tools/test/t020a1_lc_check.mjs [out.json]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(new URL('../../', import.meta.url).pathname), OUT = process.argv[2] || null;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 900, height: 500 }, hasTouch: true, serviceWorkers: 'block' });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = fn => fn.name === 'animate' ? (window.__frozenFrame = fn, 0) : raf(fn);
});
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?world=1`);
await page.waitForFunction('window.__VH && __VH.WORLD.vehicles.length > 2', null, { timeout: 120000 });
await page.evaluate(() => {
    const V = window.__VH;
    window.T = {
        tick(dt, n) { for (let i = 0; i < n; i++) { V.STATE.time += dt; V.physicsWorld.step(1 / 60, dt, 3); for (const v of V.WORLD.vehicles) if (!v.isAI || v === V.STATE.currentVehicle) v.update(dt); } },
        input: () => ({ ...V.INPUT }),
        ss: () => V.STATE.currentVehicle ? +(V.STATE.currentVehicle.steerSmooth || 0).toFixed(5) : null,
        shown: id => getComputedStyle(document.getElementById(id)).display !== 'none' && !document.getElementById(id).closest('.hidden'),
        // time (s) for steerSmooth to come within 5% of `to`, ticking the real player update at dt
        settle(to, dt, from) { const s0 = from ?? (V.STATE.currentVehicle.steerSmooth || 0); for (let i = 1; i <= 120; i++) { this.tick(dt, 1); if (Math.abs(V.STATE.currentVehicle.steerSmooth - to) <= 0.05 * Math.max(1, Math.abs(s0))) return +(i * dt).toFixed(4); } return null; }
    };
});
const E = (fn, arg) => page.evaluate(fn, arg);
const R = { base: { cache: /const CACHE = '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'))[1] }, checks: [] };
const check = (id, name, pass, data) => { R.checks.push({ id, name, verdict: pass ? 'PASS' : 'FAIL', data }); console.log(pass ? 'PASS' : 'FAIL', id, name); };
const DT = 1 / 30;

// Mode UI: on foot the joystick is shown; in the car it is hidden and the steer buttons are shown.
await page.mouse.click(5, 5); // focus the page (keyboard events)
const foot = await E(() => ({ joy: T.shown('joystick-zone'), steer: T.shown('steer-cluster') }));
await page.keyboard.press('KeyF');
const car = await E(() => ({ mode: __VH.STATE.mode, joy: T.shown('joystick-zone'), steer: T.shown('steer-cluster'), name: __VH.STATE.currentVehicle?.name }));
check('UI', 'joystick hidden in CAR mode, steer buttons shown', foot.joy && !car.joy && car.steer && car.mode === 'CAR', { foot, car });

// LC-02 digital release: keyboard and steer button (pointer and touch paths) clear INPUT and steering returns at the digital rate.
await page.keyboard.down('KeyA');
const kDown = await E(() => { T.tick(1 / 30, 9); return { left: __VH.INPUT.left, ss: T.ss() }; });
await page.keyboard.up('KeyA');
const kUp = await E(dt => ({ left: __VH.INPUT.left, t_return: T.settle(0, dt) }), DT);
const btn = await E(() => {
    const b = document.getElementById('btn-steer-left'), out = {}, fire = (t, ev) => b.dispatchEvent(ev || new PointerEvent(t, { bubbles: true, cancelable: true, pointerType: 'touch' }));
    for (const [down, up] of [['pointerdown', 'pointerup'], ['pointerdown', 'pointercancel'], ['pointerdown', 'pointerleave'], ['touchstart', 'touchend'], ['touchstart', 'touchcancel']]) {
        fire(down, down === 'touchstart' ? new Event('touchstart', { bubbles: true, cancelable: true }) : null); const on = __VH.INPUT.left;
        fire(up, up.startsWith('touch') ? new Event(up, { bubbles: true, cancelable: true }) : null); out[down + '>' + up] = { on, off: !__VH.INPUT.left };
    }
    return out;
});
check('LC-02', 'digital key/button release clears input; return time at 6/s', kDown.left && !kUp.left && kUp.t_return > 0 && Object.values(btn).every(x => x.on && x.off), { kDown, kUp, btn });

// LC-01 joystick: only reachable in CAR mode as carry-over (held on foot, then enter). Release paths and rates.
const joyPos = await E(() => { const r = document.getElementById('joystick-zone').getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, R: r.width * 0.36 }; });
async function carryOver(dx) { // exit, hold joystick on foot, re-enter the same car
    await E(() => { __VH.STATE.currentVehicle.steerSmooth = 0; });
    await page.keyboard.press('KeyF');
    const j = await E(() => { const r = document.getElementById('joystick-zone').getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, R: r.width * 0.36 }; });
    await page.mouse.move(j.cx, j.cy); await page.mouse.down(); await page.mouse.move(j.cx + dx * j.R, j.cy);
    await E(() => { __VH.STATE.nearestVehicle = __VH.WORLD.vehicles.find(v => v.steerSmooth !== undefined && !v.isAI) || null; }); // loop is frozen: set what it would compute
    await page.keyboard.press('KeyF');
    return j;
}
const j = await carryOver(1);
const joyCar = await E(dt => { const i = T.input(); T.tick(dt, 3); return { mode: __VH.STATE.mode, joyActive: i.joyActive, joyX: +i.joyX.toFixed(3), joyShown: T.shown('joystick-zone'), ss_after_0p1s: T.ss() }; }, DT);
await page.mouse.move(j.cx + 0.03 * j.R, j.cy); // still active, inside the 0.06 deadzone
// The zone is hidden in CAR mode (width 0), so any pointer move there gives joyX = 0/0 = NaN (BASE finding, recorded).
const dz = await E(dt => ({ joyActive: __VH.INPUT.joyActive, joyX: String(__VH.INPUT.joyX), t_return: T.settle(0, dt) }), DT);
await E(() => { __VH.STATE.currentVehicle.steerSmooth = -1; });
await page.mouse.up(); // window pointerup -> resetKnob
const rel = await E(dt => ({ joyActive: __VH.INPUT.joyActive, joyX: __VH.INPUT.joyX, t_return: T.settle(0, dt) }), DT);
const tc = await E(() => { const z = document.getElementById('joystick-zone'); __VH.INPUT.joyActive = true; __VH.INPUT.joyX = 0.8; z.dispatchEvent(new Event('touchcancel')); return { joyActive: __VH.INPUT.joyActive, joyX: __VH.INPUT.joyX }; });
check('LC-01', 'joystick carry-over into CAR, deadzone (rate 20) and release (rate 6) and touchcancel reset',
    joyCar.mode === 'CAR' && joyCar.joyActive && !joyCar.joyShown && dz.joyActive && rel.joyActive === false && rel.joyX === 0 && !tc.joyActive && tc.joyX === 0 && dz.joyX === 'NaN' && dz.t_return < rel.t_return, { joyCar, deadzone: dz, release: rel, touchcancel: tc });

// LC-03 analogue -> digital: joystick held (full right) + KeyA; joystick to deadzone (A wins at rate 20); joystick released (A at rate 4).
await carryOver(1); await page.keyboard.down('KeyA');
const a1 = await E(dt => { T.tick(dt, 6); return { joyActive: __VH.INPUT.joyActive, left: __VH.INPUT.left, ss: T.ss() }; }, DT);
await page.mouse.move(j.cx + 0.03 * j.R, j.cy);
const a2 = await E(dt => ({ t_to_left: T.settle(1, dt, -1) }), DT);
await E(() => { __VH.STATE.currentVehicle.steerSmooth = -1; });
await page.mouse.up(); // lands on btn-steer-left (same screen spot as the hidden joystick): its pointerup clears INPUT.left
const upSide = await E(() => ({ left_after_pointerup: __VH.INPUT.left }));
await page.keyboard.up('KeyA'); await page.keyboard.down('KeyA');
const a3 = await E(dt => ({ joyActive: __VH.INPUT.joyActive, left: __VH.INPUT.left, t_to_left: T.settle(1, dt, -1) }), DT);
await page.keyboard.up('KeyA'); await E(dt => T.tick(dt, 12), DT);
check('LC-03', 'joystick dominates outside deadzone; deadzone+key uses rate 20; after release key uses rate 4',
    a1.joyActive && a1.left && a1.ss < -0.9 && a2.t_to_left < a3.t_to_left && !a3.joyActive && a3.left, { joystick_and_key: a1, deadzone_and_key: a2, pointerup_side_effect: upSide, released_and_key: a3 });

// LC-04 blur / hidden / orientationchange / resize clear every steering input (releaseHudControls).
const lc4 = {};
for (const ev of ['blur', 'visibilitychange', 'orientationchange', 'resize']) {
    await carryOver(1); await page.keyboard.down('KeyA');
    lc4[ev] = await E(([ev, dt]) => {
        const before = T.input(); T.tick(dt, 3);
        if (ev === 'visibilitychange') { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event(ev)); delete document.hidden; }
        else window.dispatchEvent(new Event(ev));
        const after = T.input(), ss = T.ss();
        return { before: { left: before.left, joyActive: before.joyActive }, after: { left: after.left, right: after.right, joyActive: after.joyActive, joyX: after.joyX }, ss_at_event: ss, t_return: T.settle(0, dt) };
    }, [ev, DT]);
    await page.keyboard.up('KeyA'); await page.mouse.up();
}
check('LC-04', 'blur, hidden, orientationchange and resize clear held steering inputs',
    Object.values(lc4).every(r => r.before.left && r.before.joyActive && !r.after.left && !r.after.right && !r.after.joyActive && r.after.joyX === 0 && r.t_return > 0), lc4);

// LC-05 / G05 on the real enter/exit path: steering state left behind on exit and replayed on re-entry.
const g5 = await E(async dt => {
    const V = __VH, v = V.STATE.currentVehicle; V.INPUT.left = true; T.tick(dt, 15); V.INPUT.left = false;
    const atExit = v.steerSmooth; V.toggleEnterExitCar(); T.tick(dt, 30);
    const parked = { steerSmooth: v.steerSmooth, wheel_steering: +v.vehicle.wheelInfos[0].steering.toFixed(5) };
    V.STATE.nearestVehicle = v; V.toggleEnterExitCar(); const same = V.STATE.currentVehicle === v;
    return { atExit, parked_after_1s: parked, reentered_same_car: same, reentry_t_return_neutral: T.settle(0, dt) };
}, DT);
check('LC-05', 'real exit/re-entry: steerSmooth is kept while parked and decays only after re-entry (G05 evidence)', g5.reentered_same_car && g5.parked_after_1s.steerSmooth === g5.atExit, g5);

// Physics layout of the GLB models after the real applyCustomModel (consumed by t020a1_steer_baseline.mjs).
R.layouts = await E(async () => {
    const V = __VH, out = {};
    for (const [k, a] of [['fordcop', 'POLICE'], ['porsche911', 'SUPER'], ['lexuslc500', 'SUPER']]) {
        const v = new V.RealisticRaycastVehicle({ name: k, archetype: a, model: k, x: 1500, z: 0 });
        await V.loadCarModel(k); for (let i = 0; i < 200 && !v.customApplied; i++) await new Promise(r => setTimeout(r, 10));
        const w = v.vehicle.wheelInfos;
        out[k] = { applied: !!v.customApplied, radius: +w[0].radius.toFixed(5), points: w.map(x => ['x', 'y', 'z'].map(c => +x.chassisConnectionPointLocal[c].toFixed(5))), halfExtents: ['x', 'y', 'z'].map(c => +v.chassisBody.shapes[0].halfExtents[c].toFixed(5)) };
        v.vehicle.removeFromWorld(V.physicsWorld); V.scene.remove(v.chassisGroup);
    }
    return out;
});
check('MODELS', 'GLB wheel layouts read after real applyCustomModel', Object.values(R.layouts).every(l => l.applied), R.layouts);
R.page_errors = errors;
check('ERR', 'no page errors', errors.length === 0, errors);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(R, null, 1));
await browser.close(); server.close();
const ok = R.checks.every(c => c.verdict === 'PASS');
console.log('RESULT:', ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
