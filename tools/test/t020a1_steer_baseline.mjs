// T-020A1-S0 player steering baseline (D-174, S0 method addendum v1.0). Headless component run on the
// unchanged traffic_harness: real RealisticRaycastVehicle player branch + real Cannon world, visuals stubbed.
// Never interpret its timing as device FPS. Usage: node tools/test/t020a1_steer_baseline.mjs [out.json] [layouts.json]
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import { harness, html } from './traffic_harness.mjs';

const OUT = process.argv[2] || null;
const LAYOUTS = process.argv[3] && fs.existsSync(process.argv[3]) ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')).layouts : null;
const DTS = [1 / 60, 1 / 30, 0.05], SPEEDS = [0, 20, 40, 60, 100, 140], SEEDS = [1, 2, 3];
const LANE = { x: 1500, z0: -2350, z1: 2350 }; // flat ground box, clear of ROAD_NET.terrainRegions and all other bodies
const lineOf = s => { const i = html.indexOf(s); assert.ok(i >= 0, 'source evidence missing: ' + s); return html.slice(0, i).split('\n').length; };
const ARCH = [
    { id: 'SUPER_ferrari_default', cfg: { archetype: 'SUPER' }, ev: '<button data-car="SUPER" type="button"' },
    { id: 'MUSCLE', cfg: { archetype: 'MUSCLE' }, ev: 'data-car="MUSCLE"' },
    { id: 'MONSTER', cfg: { archetype: 'MONSTER' }, ev: 'data-car="MONSTER"' },
    { id: 'POLICE_fordcop_player', cfg: { archetype: 'POLICE', model: 'fordcop' }, ev: 'data-car="POLICE" data-model="fordcop"' },
    { id: 'SUPER_porsche911', cfg: { archetype: 'SUPER', model: 'porsche911' }, ev: 'data-car="SUPER" data-model="porsche911"' },
    { id: 'SUPER_lexuslc500', cfg: { archetype: 'SUPER', model: 'lexuslc500' }, ev: 'data-car="SUPER" data-model="lexuslc500"' }
];

async function world(seed) {
    const h = await harness(html, 'DESKTOP_HIGH', seed);
    const a = html.indexOf('        const GEAR_RATIOS'), b = html.indexOf('        // 車身姿態', a);
    vm.runInContext(html.slice(a, b), h); // real gear tables (they sit just before the harness's vehicle slice)
    for (const v of h.WORLD.vehicles) v.vehicle.removeFromWorld(h.physicsWorld); // isolate: test car + ground only
    h.WORLD.vehicles.length = 0;
    Object.assign(h, { AUDIO: { updateEngineSound() {}, playSFX() {} }, STUNT: { active: false }, MISSION: { active: false },
        claimReward: () => 0, showBanner() {} });
    h.STATE.upgradeLevel = 1; h.STATE.wantedStars = 0;
    return h;
}
function neutral(h) {
    h.INPUT = { forward: false, backward: false, left: false, right: false, space: false, shift: false, joyActive: false, joyX: 0, joyY: 0 };
}
function car(h, arch, x = LANE.x, z = LANE.z0, extra = {}) {
    const v = new h.Vehicle({ name: arch.id, ...arch.cfg, x, z, heading: 0, ...extra });
    v.flameGroup = new h.THREE.Group(); // built by buildFallbackCarMesh, which the harness stubs (visual only)
    const L = arch.cfg.model && LAYOUTS && LAYOUTS[arch.cfg.model];
    if (L) { // physics half of applyCustomModel, values read from the real browser load (t020a1_lc_check.mjs)
        v.vehicle.wheelInfos.forEach((wi, i) => { wi.chassisConnectionPointLocal.set(...L.points[i]); wi.radius = L.radius; });
        const s = v.chassisBody.shapes[0]; s.halfExtents.set(...L.halfExtents);
        s.updateConvexPolyhedronRepresentation(); s.updateBoundingSphereRadius(); v.chassisBody.updateBoundingRadius();
    }
    v.calls = [];
    const orig = v.vehicle.setSteeringValue.bind(v.vehicle); // observer only: forwards to the original
    v.vehicle.setSteeringValue = (val, i) => { v.calls.push(val); return orig(val, i); };
    h.WORLD.vehicles.push(v);
    return v;
}
function enter(h, v) { h.STATE.mode = 'CAR'; h.STATE.currentVehicle = v; v.isAI = false; } // as toggleEnterExitCar
function drop(h, v) { v.vehicle.removeFromWorld(h.physicsWorld); h.WORLD.vehicles.splice(h.WORLD.vehicles.indexOf(v), 1); }
const fwd = v => { const q = v.chassisBody.quaternion, f = q.vmult(new v.chassisBody.velocity.constructor(0, 0, 1)); return v.chassisBody.velocity.dot(f); };
const yawOf = v => { const q = v.chassisBody.quaternion; return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)); };
// One game frame as in the real loop: physicsWorld.step(FIXED, dt, 3), then update(dt). ignoreDt = negative control only.
function frame(h, dt, ignoreDt = false) {
    const d = ignoreDt ? 1 / 60 : dt, n = ignoreDt ? Math.round(dt * 60) : 1;
    for (let k = 0; k < n; k++) {
        h.STATE.time += d; h.physicsWorld.step(1 / 60, d, 3);
        for (const v of h.WORLD.vehicles) v.update(d);
    }
}
const CASES = { // input schedule; t in s from input start; rel = release time
    neutral: { rel: 0, at: () => ({}) },
    dig_L: { rel: 0.8, at: t => t < 0.8 ? { left: true } : {} },
    dig_R: { rel: 0.8, at: t => t < 0.8 ? { right: true } : {} },
    joy_full_release: { rel: 0.8, at: t => t < 0.8 ? { joyActive: true, joyX: -1 } : {} },
    joy_full_deadzone: { rel: 0.8, at: t => ({ joyActive: true, joyX: t < 0.8 ? -1 : -0.03 }) },
    joy_part_release: { rel: 0.8, at: t => t < 0.8 ? { joyActive: true, joyX: -0.5 } : {} },
    reversal: { rel: 1.0, from: 0.5, at: t => t < 0.5 ? { left: true } : t < 1.0 ? { right: true } : {} }
};
const RELEASE_KIND = { dig_L: 'digital_released', joy_full_release: 'joystick_released', joy_full_deadzone: 'joystick_active_in_deadzone' };
function run(h, arch, dt, kmh, name, opts = {}) {
    neutral(h); const v = car(h, arch); enter(h, v);
    for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt, opts.ignoreDt); // settle on suspension (1 s)
    v.chassisBody.velocity.set(0, 0, kmh / 3.6); v.chassisBody.angularVelocity.set(0, 0, 0); v.steerSmooth = 0; // initial condition, set once
    const c = CASES[name], tr = [], y0 = yawOf(v), T = c.rel + 0.8;
    for (let i = 0; Math.round(i * dt * 1e6) / 1e6 < T; i++) {
        const t = i * dt; neutral(h); Object.assign(h.INPUT, c.at(t));
        frame(h, dt, opts.ignoreDt);
        const s = fwd(v);
        tr.push({ t: +(t + dt).toFixed(5), ss: v.steerSmooth, app: v.calls.at(-1), sf: Math.max(0.42, 1 - Math.abs(s) / 78), w: v.chassisBody.angularVelocity.y, kmh: s * 3.6, yaw: yawOf(v) - y0 });
    }
    drop(h, v);
    return opts.full ? tr : metrics(tr, c, kmh);
}
function metrics(tr, c, kmh) {
    const pre = tr.filter(p => p.t <= c.rel + 1e-9), post = tr.filter(p => p.t > c.rel + 1e-9);
    const from = c.from || 0, seg = pre.filter(p => p.t > from + 1e-9), target = pre.length ? pre.at(-1).ss : 0; // reversal: timed from the flip
    const tx = f => { const p = seg.find(p => p.ss * Math.sign(target) >= f * Math.abs(target) - 1e-12); return p ? p.t - from : null; };
    const peakSs = Math.max(0, ...tr.map(p => Math.abs(p.ss))), ret = post.find(p => Math.abs(p.ss) < 0.05 * Math.max(peakSs, 1e-9));
    const r = (x, n = 5) => x == null ? null : +x.toFixed(n);
    return { initial_kmh: kmh, target_ss: r(target), t10: r(target ? tx(0.1) : null), t50: r(target ? tx(0.5) : null), t90: r(target ? tx(0.9) : null),
        t_return5: r(ret && peakSs > 0 ? ret.t - c.rel : null), overshoot: r(Math.max(0, ...pre.map(p => Math.abs(p.ss) - Math.abs(target)))),
        applied_at_release: r(pre.at(-1)?.app ?? 0), speedFactor_at_release: r(pre.at(-1)?.sf ?? 1), peak_applied: r(Math.max(0, ...tr.map(p => Math.abs(p.app ?? 0)))),
        peak_yaw_rate: r(Math.max(0, ...tr.map(p => Math.abs(p.w)))), yaw_disp_rad: r(tr.at(-1).yaw), kmh_at_release: r(pre.at(-1)?.kmh ?? kmh, 2), kmh_end: r(tr.at(-1).kmh, 2),
        trace_steer: tr.filter((p, i) => i % Math.max(1, Math.round(0.05 / (tr[0].t))) === 0).map(p => [p.t, r(p.ss, 4), r(p.app ?? 0, 4), r(p.w, 4)]) };
}
async function topSpeed(arch, upg, nitro) {
    const h = await world(1); neutral(h); const v = car(h, arch); enter(h, v); h.STATE.upgradeLevel = upg;
    let best = 0, tBest = 0, t = 0, end = 'time_cap_90s';
    for (; t < 90; t += 1 / 60) {
        neutral(h); h.INPUT.forward = true; h.INPUT.shift = nitro; frame(h, 1 / 60);
        const k = fwd(v) * 3.6; if (k > best + 0.05) { best = k; tBest = t; }
        if (v.chassisBody.position.z > LANE.z1) { end = 'lane_end'; break; }
    }
    return { archetype: arch.id, upgradeLevel: upg, nitro, vmax_param: v.vmax, power: v.power, max_kmh: +best.toFixed(2), t_at_max_s: +tBest.toFixed(2), t_end_s: +t.toFixed(2), ended: end, floor_0p42_reached: best >= 162 };
}
const spread = xs => xs.some(x => x == null) ? null : +(Math.max(...xs) - Math.min(...xs)).toFixed(6);
const KEYS = ['t10', 't50', 't90', 't_return5', 'overshoot', 'peak_applied', 'peak_yaw_rate', 'yaw_disp_rad', 'kmh_at_release'];
async function matrix(top) {
    const rows = [], hs = await Promise.all(SEEDS.map(world));
    for (const arch of ARCH) for (const dt of DTS) for (const kmh of [...SPEEDS, Math.floor(top[arch.id])]) for (const name of Object.keys(CASES)) {
        const runs = hs.map(h => run(h, arch, dt, kmh, name));
        const row = { archetype: arch.id, dt: +dt.toFixed(5), speed_label: SPEEDS.includes(kmh) ? kmh : 'top', initial_kmh: kmh, case: name,
            achievable: kmh <= top[arch.id], runs: runs.map(({ trace_steer, ...m }) => m), spread: {} };
        for (const k of KEYS) row.spread[k] = spread(runs.map(m => m[k]));
        row.trace_run1 = runs[0].trace_steer; rows.push(row);
    }
    return rows;
}
async function deadzone() { // ST-06 sweep: steady commanded steering across |joyX| = 0.06, joystick active
    const h = await world(1), out = [];
    for (const dt of DTS) for (const jx of [0.04, 0.059, 0.06, 0.0601, 0.061, 0.07, 0.1, 0.3]) for (const sgn of [-1, 1]) {
        neutral(h); const v = car(h, ARCH[0]); enter(h, v);
        for (let t = 0; t < 0.6; t += dt) { neutral(h); Object.assign(h.INPUT, { joyActive: true, joyX: sgn * jx }); frame(h, dt); }
        out.push({ dt: +dt.toFixed(5), joyX: sgn * jx, steerSmooth: +v.steerSmooth.toFixed(6), applied: +v.calls.at(-1).toFixed(6) }); drop(h, v);
    }
    return out;
}
async function g05() { // stale player steering state across exit / re-entry / vehicle switch (BASE behaviour)
    const h = await world(1), A = ARCH[0], dt = 1 / 30; neutral(h);
    const v = car(h, A), w = car(h, A, LANE.x + 30); enter(h, v);
    for (let t = 0; t < 1; t += dt) frame(h, dt);
    v.chassisBody.velocity.set(0, 0, 60 / 3.6);
    for (let t = 0; t < 0.5; t += dt) { neutral(h); h.INPUT.left = true; frame(h, dt); }
    const atExit = { steerSmooth: v.steerSmooth, wheel_steering: v.vehicle.wheelInfos[0].steering };
    h.STATE.mode = 'FOOT'; h.STATE.currentVehicle = null; neutral(h); const calls0 = v.calls.length;
    for (let t = 0; t < 2; t += dt) frame(h, dt);
    const parked = { steerSmooth: v.steerSmooth, wheel_steering: v.vehicle.wheelInfos[0].steering, steering_calls_while_out: v.calls.length - calls0, kmh: +(fwd(v) * 3.6).toFixed(2) };
    enter(h, v); let first = null, back = null;
    for (let i = 1; i <= 30; i++) { neutral(h); frame(h, dt); first ??= v.calls.at(-1); if (back == null && Math.abs(v.steerSmooth) < 0.05) back = +(i * dt).toFixed(4); }
    h.STATE.mode = 'FOOT'; enter(h, w); neutral(h); frame(h, dt);
    return { dt, atExit, parked_after_2s_FOOT: parked, reentry_neutral: { first_applied: first, t_steerSmooth_below_5pct_s: back }, switch_to_other_vehicle: { steerSmooth: w.steerSmooth, applied: w.calls.at(-1) },
        classification: 'steerSmooth is not touched outside the isPlayer block (non-player branch sets brakes only); any reset on exit/entry needs source outside the player steering block -> A1-C7/G05 STOP rule (needs revised allowance)' };
}
// LC-05/LC-08 isolation checker. predicate=null uses BASE; a substitute predicate is emulated by making the
// vehicle current only during its own update (what that predicate would select). Controls test the checker.
async function isolation(predicate) {
    const h = await world(1); neutral(h);
    const p = car(h, ARCH[0]), parked = car(h, ARCH[2], LANE.x + 30), cop = car(h, ARCH[3], LANE.x + 60, LANE.z0, { isPolice: true }), exited = car(h, ARCH[0], LANE.x + 90);
    enter(h, exited); h.STATE.mode = 'FOOT'; h.STATE.currentVehicle = null; enter(h, p); // exited keeps isAI=false, as in toggleEnterExitCar
    for (const v of h.WORLD.vehicles) v.calls.length = 0;
    for (let t = 0; t < 0.5; t += 1 / 30) {
        neutral(h); h.INPUT.left = true; h.STATE.time += 1 / 30; h.physicsWorld.step(1 / 60, 1 / 30, 3);
        for (const v of h.WORLD.vehicles) { const sel = predicate && predicate(v); if (sel) h.STATE.currentVehicle = v; v.update(1 / 30); h.STATE.currentVehicle = p; }
    }
    const others = [['parked_MONSTER', parked], ['autonomous_police', cop], ['exited_car', exited]].map(([k, v]) => ({ vehicle: k, isAI: v.isAI, isPolice: v.isPolice, steerSmooth: v.steerSmooth ?? null, steering_calls: v.calls.length }));
    const leak = others.filter(o => o.steering_calls > 0 || o.steerSmooth);
    return { player_steerSmooth: p.steerSmooth, others, verdict: leak.length || !(p.steerSmooth > 0) ? 'FAIL' : 'PASS' };
}
// dt-dependence checker: BASE traces at 1/60 and 1/30 must differ (dt honoured); identical traces => FAIL.
async function dtCheck(ignoreDt) {
    const h = await world(1), tr = dt => run(h, ARCH[0], dt, 60, 'dig_L', { ignoreDt, full: true });
    const a = new Map(tr(1 / 60).map(p => [p.t.toFixed(4), p])), b = tr(1 / 30);
    let d = 0; for (const p of b) d = Math.max(d, Math.abs(a.get(p.t.toFixed(4)).w - p.w), Math.abs(a.get(p.t.toFixed(4)).app - p.app));
    return { max_abs_yaw_rate_diff: d, verdict: d > 1e-6 ? 'PASS' : 'FAIL' };
}

const t0 = Date.now();
const step0 = await (async () => {
    const h = await world(1); neutral(h); const out = [];
    for (const arch of ARCH) {
        const v = car(h, arch); enter(h, v);
        for (let i = 0; i < 30; i++) { neutral(h); h.INPUT.forward = true; h.INPUT.left = i > 10; frame(h, 1 / 60); }
        out.push({ archetype: arch.id, isAI: v.isAI, isPolice: v.isPolice, modelKey: v.modelKey, power: v.power, vmax: v.vmax, steerSmooth: v.steerSmooth,
            last_setSteeringValue: v.calls.at(-1), yaw_rate: v.chassisBody.angularVelocity.y, forwardSpeed: fwd(v), wheelRadius: v.vehicle.wheelInfos[0].radius,
            layout: arch.cfg.model ? (LAYOUTS && LAYOUTS[arch.cfg.model] ? 'browser_layout_applied' : 'fallback_stance_GLB_not_loaded_headless') : 'source_stance' });
        drop(h, v);
    }
    return { feasible: out.every(o => o.steerSmooth > 0 && o.last_setSteeringValue > 0 && Number.isFinite(o.yaw_rate)), vehicles: out };
})();
console.log('STEP0', step0.feasible ? 'FEASIBLE' : 'NOT FEASIBLE');
if (!step0.feasible) { console.log(JSON.stringify(step0, null, 1)); process.exit(1); }
const inventory = ARCH.map(a => ({ id: a.id, cfg: a.cfg, garage_line: lineOf(a.ev) }));
inventory.push({ evidence: { CAR_STANCE: lineOf('const CAR_STANCE ='), CAR_MODELS: lineOf('const CAR_MODELS ='), constructor_power_vmax: lineOf('this.power = (md && md.power) || 1;'),
    isMonster: lineOf("const isMonster = this.archetype === 'MONSTER'"), spawnVehicles: lineOf('function spawnVehicles()'), police_units: lineOf('isPolice: true'),
    player_spawn: lineOf('archetype: STATE.selectedArchetype,'), applyCustomModel_wheels: lineOf('this.wheelRadius = radius;'), steering_block: lineOf('const steerRate = INPUT.joyActive ? 20') } });
const tops = [];
for (const a of ARCH) { tops.push(await topSpeed(a, 1, false)); tops.push(await topSpeed(a, 5, true)); }
const top = Object.fromEntries(tops.filter(t => t.upgradeLevel === 1).map(t => [t.archetype, t.max_kmh]));
const rows = await matrix(top);
const release = rows.filter(r => RELEASE_KIND[r.case]).map(r => ({ kind: RELEASE_KIND[r.case], archetype: r.archetype, dt: r.dt, initial_kmh: r.initial_kmh, t_return5: r.runs[0].t_return5, spread: r.spread.t_return5 }));
const controls = { predicate_BASE: await isolation(null), predicate_notIsAI_control: await isolation(v => !v.isAI), dt_BASE: await dtCheck(false), dt_ignored_control: await dtCheck(true) };
const result = {
    meta: { task: 'T-020A1-S0', index_sha256: crypto.createHash('sha256').update(html).digest('hex'), cache: /const CACHE = '([^']+)'/.exec(fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8'))[1],
        node: process.version, harness: 'tools/test/traffic_harness.mjs (unchanged)', headless: true, seeds: SEEDS, lane: LANE, layouts_from_browser: !!LAYOUTS, runtime_s: null },
    step0, inventory, top_speed: tops, matrix: rows, release_rate_cases: release, deadzone_sweep: await deadzone(), g05_stale_state: await g05(), controls
};
result.meta.runtime_s = (Date.now() - t0) / 1000;
const maxSpread = Math.max(...rows.flatMap(r => KEYS.map(k => r.spread[k] ?? 0)));
const ok = controls.predicate_BASE.verdict === 'PASS' && controls.predicate_notIsAI_control.verdict === 'FAIL' && controls.dt_BASE.verdict === 'PASS' && controls.dt_ignored_control.verdict === 'FAIL';
console.log('TOP', tops.map(t => `${t.archetype}/upg${t.upgradeLevel}${t.nitro ? '+N' : ''}=${t.max_kmh}`).join(' '));
console.log('ROWS', rows.length, 'MAX_RUN_SPREAD', maxSpread, 'CONTROLS', JSON.stringify(Object.fromEntries(Object.entries(controls).map(([k, v]) => [k, v.verdict]))));
if (OUT) fs.writeFileSync(OUT, JSON.stringify(result));
console.log('RESULT:', ok ? 'PASS (checker behaves as required; baseline recorded)' : 'FAIL');
process.exit(ok ? 0 : 1);
