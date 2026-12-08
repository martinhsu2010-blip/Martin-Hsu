// T-020A2-S0 dynamics baseline (D-177, S0 method addendum v1.0). Headless component run on the unchanged
// traffic_harness: real RealisticRaycastVehicle player branch + real Cannon world, visuals stubbed. Read-only:
// index.html is executed, never edited. P4 rows are DIAGNOSTIC (test-harness parameter writes), never BASE.
// Usage: node tools/test/t020a2_dynamics_baseline.mjs <outDir> [--traces] [--parts=P0,P1,...]
// Never interpret its timing as device FPS. One process = one results directory (fresh-process repeats).
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import { harness, html } from './traffic_harness.mjs';

const OUT_DIR = process.argv[2], TRACES = process.argv.includes('--traces');
const PARTS = (process.argv.find(a => a.startsWith('--parts=')) || '--parts=P0,P1,P2,P3,P4,P5,P6').slice(8).split(',');
const A1_JSON = new URL('./t020a1_s0_results/steer_baseline.json', import.meta.url), LC_JSON = new URL('./t020a1_s0_results/lc_check.json', import.meta.url);
assert.ok(OUT_DIR, 'usage: <outDir> [--traces] [--parts=...]');
// ---- BEGIN copied from tools/test/t020a1_steer_baseline.mjs (A2-C6: no exports there); verbatim except LAYOUTS source ----
const LAYOUTS = JSON.parse(fs.readFileSync(LC_JSON, 'utf8')).layouts;
const DTS = [1 / 60, 1 / 30, 0.05], SPEEDS = [0, 20, 40, 60, 100, 140], SEEDS = [1, 2, 3];
const LANE = { x: 1500, z0: -2350, z1: 2350 }; // flat ground box, clear of ROAD_NET.terrainRegions and all other bodies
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
async function dtCheck(ignoreDt) {
    const h = await world(1), tr = dt => run(h, ARCH[0], dt, 60, 'dig_L', { ignoreDt, full: true });
    const a = new Map(tr(1 / 60).map(p => [p.t.toFixed(4), p])), b = tr(1 / 30);
    let d = 0; for (const p of b) d = Math.max(d, Math.abs(a.get(p.t.toFixed(4)).w - p.w), Math.abs(a.get(p.t.toFixed(4)).app - p.app));
    return { max_abs_yaw_rate_diff: d, verdict: d > 1e-6 ? 'PASS' : 'FAIL' };
}
// ---- END copied block ----

// Observers added on top of the copied world(): actual vs ideal Cannon substeps per frame (wall-clock break,
// cannon-es.js World.step), and the ground body (only legal contact). Neither changes any simulated value.
async function world2(seed) {
    const h = await world(seed), W = h.physicsWorld, step = W.step.bind(W), inner = W.internalStep.bind(W);
    let n = 0; W.internalStep = d => { n++; return inner(d); };
    h.mm = { frames: 0, mismatch: 0 };
    W.step = (d, since, max) => {
        let acc = W.accumulator + since, ideal = 0; while (acc >= d && ideal < max) { acc -= d; ideal++; }
        const n0 = n; step(d, since, max); h.mm.frames++; if (n - n0 < ideal) h.mm.mismatch++;
    };
    h.ground = W.bodies.find(b => (b.updateAABB(), b.mass === 0 && b.aabb.lowerBound.x < LANE.x && b.aabb.upperBound.x > LANE.x && b.aabb.lowerBound.z < LANE.z0 && b.aabb.upperBound.y <= 0));
    assert.ok(h.ground, 'ground body not found');
    return h;
}
const r4 = (x, n = 4) => x == null ? null : +x.toFixed(n), K = x => +x.toFixed(5);
const lat = v => v.chassisBody.quaternion.conjugate().vmult(v.chassisBody.velocity).x * 3.6; // body-local x (km/h)
const upY = v => v.chassisBody.quaternion.vmult(new v.chassisBody.velocity.constructor(0, 1, 0)).y;
// Frozen outcome class (addendum section 3): terminal window [tR+2.0, tR+2.2].
const CLASS = { recW: 0.05, recLat: 2, lockW: 0.15 };
const REACH = { dig_L: 'DIGITAL', dig_R: 'DIGITAL', reversal: 'DIGITAL', joy_full_release: 'JOYSTICK_CARRYOVER', joy_full_deadzone: 'JOYSTICK_CARRYOVER', joy_part_release: 'SYNTHETIC' };
// Instrumented runner. o: { kmh, cs, thr: neutral|gas|brake|rev, drive, dv (km/h), shift (frames), F (P4 factor), full }
function runX(h, arch, dt, o) {
    neutral(h); h.mm.frames = h.mm.mismatch = 0;
    const v = car(h, arch), W = v.vehicle.wheelInfos, foreign = new Set(); enter(h, v);
    if (o.F === 'F2') W[0].frictionSlip = W[1].frictionSlip = 3.1 * 1.25; // front: constructor value, not rewritten
    if (o.F === 'F4') v.chassisBody.angularDamping = 0.6;
    if (o.F === 'F5') for (const w of W) { w.dampingCompression *= 1.5; w.dampingRelaxation *= 1.5; }
    const post = () => { // after the vehicle update, because the player branch rewrites rear grip / brakes each update
        if (o.F === 'F1') W[2].frictionSlip = W[3].frictionSlip = 3.1 * 1.25;
        if (o.F === 'F3') for (let i = 0; i < 4; i++) if (W[i].brake === 6) v.vehicle.setBrake(0, i);
    };
    v.chassisBody.addEventListener('collide', e => { if (e.body !== h.ground) foreign.add(e.body.id); });
    for (let i = Math.round(1 / dt); i > 0; i--) { frame(h, dt); post(); } // settle (A1)
    let tApp = 0, capped = false;
    if (o.drive) for (; fwd(v) * 3.6 < o.kmh - 0.5; tApp += dt) { if (tApp > 60) { capped = true; break; } neutral(h); h.INPUT.forward = true; frame(h, dt); post(); }
    else { v.chassisBody.velocity.set(0, 0, (o.kmh + (o.dv || 0)) / 3.6); v.chassisBody.angularVelocity.set(0, 0, 0); v.steerSmooth = 0; }
    const c = CASES[o.cs], sh = o.shift || 0, tR = K(c.rel + sh * dt), T = tR + 2.2, tr = [], wh = [], z0 = v.chassisBody.position.z;
    let yp = yawOf(v), yaw = 0, absYaw = 0, air = 0, airMax = 0, upMin = 1, exit = false, snap = null;
    for (let i = 0; ; i++) {
        const t = i * dt; neutral(h); if (i >= sh) Object.assign(h.INPUT, c.at((i - sh) * dt));
        if (o.thr === 'gas') h.INPUT.forward = true;
        if (o.thr === 'rev' || (o.thr === 'brake' && t >= tR - 1e-9)) h.INPUT.backward = true;
        frame(h, dt); post();
        const y1 = yawOf(v), p = v.chassisBody.position, tt = K(t + dt); let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yaw += d; yp = y1;
        if (tt > tR + 1e-9) absYaw += Math.abs(d);
        const hits = W.filter(w => w.raycastResult.hasHit).length, up = upY(v);
        for (const w of W) if (w.raycastResult.hasHit && w.raycastResult.body !== h.ground) foreign.add(w.raycastResult.body.id);
        air = hits ? 0 : air + dt; airMax = Math.max(airMax, air); upMin = Math.min(upMin, up);
        if (!(p.x > 0 && p.x <= 2390 && Math.abs(p.z) <= 2390)) exit = true;
        tr.push([tt, r4(v.chassisBody.angularVelocity.y, 5), r4(lat(v), 3), r4(fwd(v) * 3.6, 3), r4(yaw, 5), Math.max(Math.abs(W[0].steering), Math.abs(W[1].steering)), hits, r4(up)]);
        const wsnap = () => W.map(w => [r4(w.suspensionLength), Math.round(w.suspensionForce), r4(w.sideImpulse, 2), r4(w.forwardImpulse, 2), r4(w.skidInfo), w.raycastResult.hasHit ? 1 : 0]);
        if (o.full) wh.push([tt, wsnap()]);
        if (!snap && tt >= tR + 0.8 - 1e-9) snap = wsnap();
        if (tt >= T - 1e-9) break;
    }
    const m = met(tr, tR), lay = { fz: W[0].chassisConnectionPointLocal.z, rz: W[2].chassisConnectionPointLocal.z };
    const valid = { airMax: r4(airMax, 5), upMin: r4(upMin), foreign: [...foreign], exit, ok: airMax <= 0.05 && upMin >= 0.25 && !foreign.size && !exit };
    const res = { ...m, tR, kmh_set: o.kmh + (o.dv || 0), approach_s: o.drive ? r4(tApp, 3) : null, approach_capped: capped, dist_m: r4(v.chassisBody.position.z - z0, 2),
        abs_yaw_release: r4(absYaw), wheels_at_08: snap, axle_z: lay, valid, steps: { ...h.mm }, step_status: h.mm.mismatch ? 'STEP_MISMATCH' : 'OK',
        digest: crypto.createHash('sha1').update(JSON.stringify(tr)).digest('hex').slice(0, 16) };
    if (TRACES && o.seed === 1) { const keep = keepIdx(tr, tR, m.tZ, dt); res.trace = tr.filter((_, i) => keep[i]); if (o.full) res.wheels = wh.filter((_, i) => keep[i]); }
    drop(h, v);
    return res;
}
// Trace columns: t, yaw rate (rad/s), body-local lateral (km/h), forward (km/h), unwrapped yaw since start (rad), max |front steering| (rad), wheel hits, up.y
function met(tr, tR) {
    const at = x => tr.find(p => p[0] >= x - 1e-9), e8 = at(tR + 0.8), e22 = at(tR + 2.2), atR = tr.filter(p => p[0] <= tR + 1e-9).at(-1) || tr[0];
    const win = tr.filter(p => p[0] >= tR + 2.0 - 1e-9 && p[0] <= e22[0] + 1e-9);
    let iz = tr.length; while (iz > 0 && tr[iz - 1][5] <= 1e-6) iz--;
    const maxW = Math.max(...win.map(p => Math.abs(p[1]))), meanW = win.reduce((s, p) => s + Math.abs(p[1]), 0) / win.length, maxLat = Math.max(...win.map(p => Math.abs(p[2])));
    const cls = maxW <= CLASS.recW && maxLat <= CLASS.recLat ? 'RECOVERED' : meanW > CLASS.lockW ? 'LOCKED' : 'MARGINAL';
    const postS = tr.filter(p => p[0] > tR + 1e-9);
    return { tZ: iz < tr.length ? tr[iz][0] : null, w08: e8[1], off08: K(e8[0] - tR - 0.8), w22: e22[1], off22: K(e22[0] - tR - 2.2), lat08: e8[2], lat22: e22[2],
        kmh_tR: atR[3], kmh08: e8[3], kmh22: e22[3], yaw_release: r4(e22[4] - atR[4], 5), win_n: win.length, win_maxW: r4(maxW, 5), win_meanW: r4(meanW, 5), win_maxLat: r4(maxLat, 3),
        cls, contact_frac: r4(postS.filter(p => p[6] === 4).length / postS.length, 3) };
}
function keepIdx(tr, tR, tZ, dt) { // decimation for file size: every 0.1 s, plus tR..tZ, endpoints and terminal window at full resolution
    const k = Math.max(1, Math.round(0.1 / dt)), e8 = tr.findIndex(p => p[0] >= tR + 0.8 - 1e-9);
    return tr.map((p, i) => i % k === k - 1 || i === e8 || i === tr.length - 1 || (p[0] >= tR - 0.05 && p[0] <= (tZ ?? tR) + dt + 1e-9) || p[0] >= tR + 2.0 - 1e-9 || tr[i + 1]?.[0] > tR + 1e-9 && p[0] <= tR + 1e-9);
}
const masked = (r, base) => !!base && r.kmh08 < 0.9 * base.kmh08; // matched-speed rule (section 3)
const key = r => [r.part, r.archetype, r.dt, r.speed, r.case, r.thr, r.variant].join('|');
async function rows(part, list, fresh = false) { // list: [{ arch, dt, speed, kmh, cs, thr, variant, o }]; 3 seeds per row
    const hs = fresh ? null : await Promise.all(SEEDS.map(world2)), out = [];
    for (const L of list) for (const [si, seed] of SEEDS.entries()) {
        const h = fresh ? await world2(seed) : hs[si];
        out.push({ part, archetype: L.arch.id, dt: K(L.dt), speed: L.speed, case: L.cs, thr: L.thr || 'neutral', variant: L.variant || 'imposed', seed,
            reach: REACH[L.cs], label: part === 'P4' ? (L.o.F ? 'DIAGNOSTIC' : 'DIAGNOSTIC_REF_BASE') : 'BASE', ...runX(h, L.arch, L.dt, { cs: L.cs, thr: L.thr, kmh: L.kmh, seed, ...L.o }) });
    }
    return out;
}
function applyMask(rs, baseOf) {
    const idx = new Map(rs.map(r => [key(r) + '|' + r.seed, r]));
    for (const r of rs) { const b = baseOf(r) && idx.get(baseOf(r) + '|' + r.seed); r.speed_masked = masked(r, b); r.cls_eff = r.cls === 'RECOVERED' && r.speed_masked ? 'RECOVERED_SPEED_MASKED' : r.cls; }
    return rs;
}
function write(name, obj) { // split row arrays so every file stays under 900 KB
    const s = JSON.stringify(obj); fs.mkdirSync(OUT_DIR, { recursive: true });
    if (s.length < 880000 || !obj.rows) { fs.writeFileSync(`${OUT_DIR}/${name}.json`, s); return [name]; }
    const n = Math.ceil(s.length / 800000), per = Math.ceil(obj.rows.length / n), names = [];
    for (let k = 0; k < n; k++) { const f = `${name}_${k + 1}`; fs.writeFileSync(`${OUT_DIR}/${f}.json`, JSON.stringify({ ...obj, rows: obj.rows.slice(k * per, (k + 1) * per), chunk: [k + 1, n] })); names.push(f); }
    return names;
}

const t0 = Date.now(), files = [], log = [];
const meta = { task: 'T-020A2-S0', index_sha256: crypto.createHash('sha256').update(html).digest('hex'), cache: /const CACHE = '([^']+)'/.exec(fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8'))[1],
    node: process.version, harness: 'tools/test/traffic_harness.mjs (unchanged)', headless: true, seeds: SEEDS, traces: TRACES, class: CLASS, started: new Date().toISOString() };
assert.equal(meta.index_sha256, 'd1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082', 'BASE hash differs: STOP');
// P0 gate: re-run the whole A1 matrix (same order, so Cannon accumulator history matches) and compare with the committed JSON.
const A1 = JSON.parse(fs.readFileSync(A1_JSON, 'utf8'));
const A1_TOL = { peak_applied: 0.00029, peak_yaw_rate: 0.00012, yaw_disp_rad: 0.02197, kmh_at_release: 0.16, kmh_end: 0.16, trace: 0.00022 }; // A1 3-process spread (command_log); trace = 0.00012 + 4-dp rounding
const affected = rs => rs.map((r, i) => r.case !== 'neutral' && Math.abs(r.trace_run1.at(-1)[3]) > 0.3 && r.trace_run1.at(-1)[2] === 0 ? i : -1).filter(i => i >= 0);
const tops = [];
for (const a of ARCH) tops.push(await topSpeed(a, 1, false));
const TOP = Object.fromEntries(tops.map(t => [t.archetype, Math.floor(t.max_kmh)]));
const topParity = tops.map(t => ({ archetype: t.archetype, max_kmh: t.max_kmh, a1: A1.top_speed.find(x => x.archetype === t.archetype && x.upgradeLevel === 1).max_kmh }));
{
    const m = await matrix(Object.fromEntries(tops.map(t => [t.archetype, t.max_kmh]))), diffs = [];
    for (const [i, r] of m.entries()) {
        const o = A1.matrix[i]; let d = 0, worst = null;
        const cmp = (a, b, tol, f) => { if (a == null && b == null) return; const x = (a == null || b == null) ? Infinity : Math.abs(a - b); if (x > tol + 1e-12 && x - tol > d) { d = x - tol; worst = f; } };
        assert.equal(`${r.archetype}|${r.dt}|${r.initial_kmh}|${r.case}`, `${o.archetype}|${o.dt}|${o.initial_kmh}|${o.case}`, 'row order');
        r.runs.forEach((x, s) => { for (const f in x) cmp(x[f], o.runs[s][f], A1_TOL[f] ?? 0, f); });
        r.trace_run1.forEach((p, j) => p.forEach((x, c) => cmp(x, o.trace_run1[j]?.[c], c ? A1_TOL.trace : 0, 'trace')));
        if (d) diffs.push({ i, row: `${r.archetype}|${r.dt}|${r.initial_kmh}|${r.case}`, field: worst, excess: d });
    }
    const aOld = affected(A1.matrix), aNew = affected(m), gateRows = aOld.map(i => ({ i, row: `${m[i].archetype}|${m[i].dt}|${m[i].initial_kmh}|${m[i].case}`,
        w_a1: A1.matrix[i].trace_run1.at(-1)[3], w_new: m[i].trace_run1.at(-1)[3], kmh_end_a1: A1.matrix[i].runs.map(x => x.kmh_end), kmh_end_new: m[i].runs.map(x => x.kmh_end), within_tol: !diffs.some(d => d.i === i) }));
    const reproduced = aOld.length === 25 && JSON.stringify(aOld) === JSON.stringify(aNew) && gateRows.every(g => g.within_tol);
    const dtc = { dt_BASE: await dtCheck(false), dt_ignored_control: await dtCheck(true) };
    files.push(...write('p0_replication', { meta, tol: A1_TOL, top_speed: tops, top_parity: topParity, affected_a1: aOld, affected_new: aNew, gate_rows: gateRows,
        rows_compared: m.length, rows_outside_tol: diffs, controls: dtc, reproduced }));
    log.push(`P0 rows ${m.length} outside_tol ${diffs.length} affected a1=${aOld.length} new=${aNew.length} reproduced=${reproduced} dt_BASE=${dtc.dt_BASE.verdict} dt_ignored=${dtc.dt_ignored_control.verdict}`);
    console.log(log.at(-1));
    if (!reproduced || dtc.dt_BASE.verdict !== 'PASS' || dtc.dt_ignored_control.verdict !== 'FAIL') { console.log('RESULT: STOP (P0 not reproduced or dt control wrong)'); process.exit(2); }
    var P0ROWS = aOld.map(i => m[i]);
}
const AR = id => ARCH.find(a => a.id === id), NONNEUTRAL = Object.keys(CASES).filter(c => c !== 'neutral');
const P2IN = ['dig_L', 'dig_R', 'reversal', 'joy_part_release'], THR = ['neutral', 'gas', 'brake'];
const spd = a => [['140', 140], ['p90', Math.round(0.9 * TOP[a.id])], ['top', TOP[a.id]]];
const part = async (name, fn) => { if (!PARTS.includes(name)) return; const t = Date.now(), out = await fn(); out.meta = { ...meta, part: name, runtime_s: (Date.now() - t) / 1000 };
    files.push(...write(name.toLowerCase(), out)); log.push(`${name} rows ${out.rows?.length ?? '-'} ${out.meta.runtime_s}s`); console.log(log.at(-1)); };
await part('P1', async () => { // A1 schedule extended to tR+2.2 s: all top-speed non-neutral rows + the 25 affected keys at 140 km/h
    const L = [];
    for (const a of ARCH) for (const dt of DTS) for (const cs of NONNEUTRAL) L.push({ arch: a, dt, speed: 'top', kmh: TOP[a.id], cs, o: { full: true } });
    for (const r of P0ROWS) L.push({ arch: AR(r.archetype), dt: DTS.find(d => K(d) === K(r.dt)), speed: '140', kmh: 140, cs: r.case, o: { full: true } });
    return { affected_keys: P0ROWS.map(r => `${r.archetype}|${r.dt}|${r.case}`), rows: await rows('P1', L) };
});
await part('P2', async () => { // throttle states (A2-C1)
    const L = []; for (const a of ARCH) for (const dt of DTS) for (const [sl, kmh] of spd(a)) for (const cs of P2IN) for (const thr of THR) L.push({ arch: a, dt, speed: sl, kmh, cs, thr, o: {} });
    return { rows: applyMask(await rows('P2', L), r => r.thr === 'neutral' ? null : key({ ...r, thr: 'neutral' })) };
});
await part('P3', async () => { // (a) driven approach from rest with gas, then the P2 inputs/throttle states; (b) initial-condition sensitivity
    const L = [], S = [];
    for (const a of ARCH) for (const dt of DTS) for (const [sl, kmh] of spd(a)) for (const cs of P2IN) for (const thr of THR) L.push({ arch: a, dt, speed: sl, kmh, cs, thr, variant: 'driven', o: { drive: true } });
    for (const [id, cs] of [['MONSTER', 'dig_L'], ['SUPER_ferrari_default', 'joy_part_release'], ['MUSCLE', 'joy_part_release']]) for (const dt of DTS)
        for (const [vr, o] of [['ref', {}], ['dv-1', { dv: -1 }], ['dv-0.5', { dv: -0.5 }], ['dv+0.5', { dv: 0.5 }], ['dv+1', { dv: 1 }], ['shift1', { shift: 1 }]]) S.push({ arch: AR(id), dt, speed: 'top', kmh: TOP[id], cs, variant: vr, o });
    const a = await rows('P3', L), b = applyMask(await rows('P3', S), r => r.variant === 'ref' ? null : key({ ...r, variant: 'ref' }));
    return { rows: [...a, ...b], note: 'driven rows: speed_masked vs the P2 imposed neutral row is computed by the oracle (cross-part)' };
});
await part('P4', async () => { // DIAGNOSTIC one-factor counterfactuals, fresh world + fresh vehicle per run (section 4 P4 closed list)
    const L = [], inv = [];
    for (const [id, cs] of [['MONSTER', 'dig_L'], ['SUPER_ferrari_default', 'joy_part_release']]) for (const dt of DTS)
        for (const F of [null, 'F1', 'F2', 'F3', 'F4', 'F5']) L.push({ arch: AR(id), dt, speed: 'top', kmh: TOP[id], cs, variant: F || 'BASE_REF', o: { F } });
    const h = await world2(1); // static inventory facts: geometry load split and settled suspension forces (no parameter changes)
    for (const a of ARCH) {
        neutral(h); const v = car(h, a), W = v.vehicle.wheelInfos; enter(h, v); for (let i = 0; i < 60; i++) frame(h, 1 / 60);
        const fz = W[0].chassisConnectionPointLocal.z, rz = W[2].chassisConnectionPointLocal.z, F = W.map(w => w.suspensionForce), b = v.chassisBody;
        inv.push({ archetype: a.id, mass: b.mass, inertia: [b.inertia.x, b.inertia.y, b.inertia.z].map(x => r4(x, 1)), shape_offset_y: b.shapeOffsets[0].y, halfExtents: [...Object.values(b.shapes[0].halfExtents)].map(x => r4(x)),
            axle_fz: r4(fz), axle_rz: r4(rz), static_front_share_geometry: r4(-rz / (fz - rz)), settled_front_share_suspensionForce: r4((F[0] + F[1]) / F.reduce((s, x) => s + x, 0)),
            wheel: W.map(w => ({ radius: r4(w.radius), rest: w.suspensionRestLength, fs: w.frictionSlip, k: w.suspensionStiffness, dC: w.dampingCompression, dR: w.dampingRelaxation, roll: w.rollInfluence, track: r4(w.chassisConnectionPointLocal.x) })),
            angularDamping: b.angularDamping, linearDamping: b.linearDamping });
        drop(h, v);
    }
    return { label: 'DIAGNOSTIC (never BASE)', inventory: inv, rows: applyMask(await rows('P4', L, true), r => r.variant === 'BASE_REF' ? null : key({ ...r, variant: 'BASE_REF' })) };
});
await part('P5', async () => { // reverse travel -20 km/h (dig_L/dig_R, coast and reverse held) and steering reversal at 100 km/h: separate tests
    const L = [];
    for (const a of ARCH) for (const dt of DTS) { for (const cs of ['dig_L', 'dig_R']) for (const thr of ['neutral', 'rev']) L.push({ arch: a, dt, speed: '-20', kmh: -20, cs, thr, variant: 'reverse_travel', o: {} });
        L.push({ arch: a, dt, speed: '100', kmh: 100, cs: 'reversal', variant: 'steer_reversal', o: {} }); }
    return { rows: await rows('P5', L) };
});
await part('P6', async () => { // G02/G03 baselines, no tuning: straight service-brake and handbrake stops; drop-settle 0.5 m
    const hs = await Promise.all(SEEDS.map(world2)), out = [], settle = [];
    for (const a of ARCH) for (const dt of DTS) for (const [sl, kmh] of [['60', 60], ['100', 100], ['140', 140], ['top', TOP[a.id]]]) for (const mode of ['brake', 'hand']) for (const [si, h] of hs.entries()) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), W = v.vehicle.wheelInfos; enter(h, v); for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        v.chassisBody.velocity.set(0, 0, kmh / 3.6); v.chassisBody.angularVelocity.set(0, 0, 0); v.steerSmooth = 0;
        const z0 = v.chassisBody.position.z, y0 = yawOf(v); let t = 0, t2 = null, d2 = null, t0 = null, d0 = null, wMax = 0, hMin = 4, vMin = Infinity;
        for (; t < 25 && (t0 == null || t < t0 + 0.5); ) {
            neutral(h); h.INPUT[mode === 'brake' ? 'backward' : 'space'] = true; frame(h, dt); t = K(t + dt);
            const s = fwd(v), dz = v.chassisBody.position.z - z0; vMin = Math.min(vMin, s); wMax = Math.max(wMax, Math.abs(v.chassisBody.angularVelocity.y)); hMin = Math.min(hMin, W.filter(w => w.raycastResult.hasHit).length);
            if (t2 == null && s <= 2.0) { t2 = t; d2 = r4(dz, 2); } if (t0 == null && s <= 0.05) { t0 = t; d0 = r4(dz, 2); }
        }
        out.push({ part: 'P6', archetype: a.id, dt: K(dt), speed: sl, kmh, mode, seed: SEEDS[si], t_to_2ms: t2, dist_to_2ms: d2, t_to_stop: t0, dist_to_stop: d0, min_fwd_ms: r4(vMin, 3),
            yaw_change: r4(yawOf(v) - y0, 5), max_abs_w: r4(wMax, 5), min_hits: hMin, gear: v.currentGear, steps: { ...h.mm }, step_status: h.mm.mismatch ? 'STEP_MISMATCH' : 'OK' });
        drop(h, v);
    }
    for (const a of ARCH) for (const dt of DTS) for (const [si, h] of hs.entries()) {
        neutral(h); const v = car(h, a), W = v.vehicle.wheelInfos, b = v.chassisBody; enter(h, v); for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        const yRest = b.position.y; b.position.y += 0.5; b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0);
        const tr = []; for (let t = 0; t < 3 - 1e-9; t += dt) { neutral(h); frame(h, dt); const f = b.quaternion.vmult(new b.velocity.constructor(0, 0, 1)), r = b.quaternion.vmult(new b.velocity.constructor(1, 0, 0));
            tr.push([K(t + dt), b.position.y, Math.asin(f.y), Math.asin(r.y), Math.min(...W.map(w => w.suspensionLength)), Math.max(...W.map(w => w.suspensionLength)), W.filter(w => w.raycastResult.hasHit).length]); }
        const end = tr.filter(p => p[0] > 2.5), yEnd = end.reduce((s, p) => s + p[1], 0) / end.length; let ks = tr.length; while (ks > 0 && Math.abs(tr[ks - 1][1] - yEnd) <= 0.005) ks--;
        settle.push({ archetype: a.id, dt: K(dt), seed: SEEDS[si], y_rest: r4(yRest), y_end: r4(yEnd), settle_s_5mm: ks < tr.length ? tr[ks][0] : null, peak_pitch: r4(Math.max(...tr.map(p => Math.abs(p[2]))), 5),
            peak_roll: r4(Math.max(...tr.map(p => Math.abs(p[3]))), 5), susp_min: r4(Math.min(...tr.map(p => p[4]))), susp_max: r4(Math.max(...tr.map(p => p[5]))), min_hits_after_land: Math.min(...tr.filter(p => p[0] > 1).map(p => p[6])) });
        drop(h, v);
    }
    return { stop_rule: 'service brake: first sample fwd <= 2.0 m/s (brake cut-off, reverse logic below) and first fwd <= 0.05 m/s; handbrake: same thresholds; cap 25 s', rows: out, drop_settle: settle };
});
meta.runtime_s = (Date.now() - t0) / 1000;
fs.writeFileSync(`${OUT_DIR}/manifest.json`, JSON.stringify({ meta, files, log }, null, 1));
console.log('FILES', files.join(' '), 'RUNTIME_S', meta.runtime_s);
console.log('RESULT: DONE (P0 reproduced; parts written)');
