// T-020A2-S0c conditional rear-grip profile discrimination (D-182, S0c method addendum v1.0). Test-only, runtime 0.
// Headless component run on unchanged traffic_harness (real player branch + Cannon world). Variants DIAGNOSTIC, never BASE.
// Usage: node tools/test/t020a2_s0c_profiles.mjs <outDir> [--traces]. Run proc1..3 sequentially, NEVER in parallel.
import assert from 'node:assert/strict'; import crypto from 'node:crypto'; import fs from 'node:fs'; import vm from 'node:vm'; import zlib from 'node:zlib';
import { harness, html } from './traffic_harness.mjs';

const OUT_DIR = process.argv[2], TRACES = process.argv.includes('--traces');
const S0 = new URL('./t020a2_s0_results/proc1/', import.meta.url), S0B = new URL('./t020a2_s0b_results/proc1/', import.meta.url);
assert.ok(OUT_DIR, 'usage: <outDir> [--traces]');
// ---- BEGIN copied helpers from t020a2_s0b_collateral.mjs ----
const LAYOUTS = JSON.parse(fs.readFileSync(new URL('./t020a1_s0_results/lc_check.json', import.meta.url), 'utf8')).layouts;
const DTS = [1 / 60, 1 / 30, 0.05], SEEDS = [1, 2, 3], LANE = { x: 1500, z0: -2350, z1: 2350 };
const ARCH = [
    { id: 'SUPER_ferrari_default', cfg: { archetype: 'SUPER' } }, { id: 'MUSCLE', cfg: { archetype: 'MUSCLE' } }, { id: 'MONSTER', cfg: { archetype: 'MONSTER' } },
    { id: 'POLICE_fordcop_player', cfg: { archetype: 'POLICE', model: 'fordcop' } }, { id: 'SUPER_porsche911', cfg: { archetype: 'SUPER', model: 'porsche911' } },
    { id: 'SUPER_lexuslc500', cfg: { archetype: 'SUPER', model: 'lexuslc500' } }
];
async function world(seed) {
    const h = await harness(html, 'DESKTOP_HIGH', seed), a = html.indexOf('        const GEAR_RATIOS'), b = html.indexOf('        // 車身姿態', a);
    vm.runInContext(html.slice(a, b), h);
    for (const v of h.WORLD.vehicles) v.vehicle.removeFromWorld(h.physicsWorld);
    h.WORLD.vehicles.length = 0; h.STATE.upgradeLevel = 1; h.STATE.wantedStars = 0;
    Object.assign(h, { AUDIO: { updateEngineSound() {}, playSFX() {} }, STUNT: { active: false }, MISSION: { active: false }, claimReward: () => 0, showBanner() {} });
    return h;
}
function neutral(h) { h.INPUT = { forward: false, backward: false, left: false, right: false, space: false, shift: false, joyActive: false, joyX: 0, joyY: 0 }; }
function car(h, arch, x = LANE.x, z = LANE.z0, extra = {}) {
    const v = new h.Vehicle({ name: arch.id, ...arch.cfg, x, z, heading: 0, ...extra }), L = arch.cfg.model && LAYOUTS && LAYOUTS[arch.cfg.model];
    v.flameGroup = new h.THREE.Group();
    if (L) { v.vehicle.wheelInfos.forEach((wi, i) => { wi.chassisConnectionPointLocal.set(...L.points[i]); wi.radius = L.radius; });
        const s = v.chassisBody.shapes[0]; s.halfExtents.set(...L.halfExtents); s.updateConvexPolyhedronRepresentation(); s.updateBoundingSphereRadius(); v.chassisBody.updateBoundingRadius(); }
    v.calls = []; const orig = v.vehicle.setSteeringValue.bind(v.vehicle);
    v.vehicle.setSteeringValue = (val, i) => { v.calls.push(val); return orig(val, i); }; h.WORLD.vehicles.push(v); return v;
}
const enter = (h, v) => { h.STATE.mode = 'CAR'; h.STATE.currentVehicle = v; v.isAI = false; };
const drop = (h, v) => { v.vehicle.removeFromWorld(h.physicsWorld); h.WORLD.vehicles.splice(h.WORLD.vehicles.indexOf(v), 1); };
const fwd = v => { const q = v.chassisBody.quaternion, f = q.vmult(new v.chassisBody.velocity.constructor(0, 0, 1)); return v.chassisBody.velocity.dot(f); };
const yawOf = v => { const q = v.chassisBody.quaternion; return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)); };
const frame = (h, dt) => { h.STATE.time += dt; h.physicsWorld.step(1 / 60, dt, 3); for (const v of h.WORLD.vehicles) v.update(dt); };
const CASES = {
    dig_L: { rel: 0.8, at: t => t < 0.8 ? { left: true } : {} }, dig_R: { rel: 0.8, at: t => t < 0.8 ? { right: true } : {} },
    joy_full_release: { rel: 0.8, at: t => t < 0.8 ? { joyActive: true, joyX: -1 } : {} },
    joy_full_deadzone: { rel: 0.8, at: t => ({ joyActive: true, joyX: t < 0.8 ? -1 : -0.03 }) },
    joy_part_release: { rel: 0.8, at: t => t < 0.8 ? { joyActive: true, joyX: -0.5 } : {} },
    reversal: { rel: 1.0, from: 0.5, at: t => t < 0.5 ? { left: true } : t < 1.0 ? { right: true } : {} }
};
async function world2(seed) {
    const h = await world(seed), W = h.physicsWorld, step = W.step.bind(W), inner = W.internalStep.bind(W); let n = 0; W.internalStep = d => { n++; return inner(d); };
    h.mm = { frames: 0, mismatch: 0 };
    W.step = (d, since, max) => { let acc = W.accumulator + since, ideal = 0; while (acc >= d && ideal < max) { acc -= d; ideal++; }
        const n0 = n; step(d, since, max); h.mm.frames++; if (n - n0 < ideal) h.mm.mismatch++; };
    h.ground = W.bodies.find(b => (b.updateAABB(), b.mass === 0 && b.aabb.lowerBound.x < LANE.x && b.aabb.upperBound.x > LANE.x && b.aabb.lowerBound.z < LANE.z0 && b.aabb.upperBound.y <= 0));
    assert.ok(h.ground, 'ground body not found'); return h;
}
const r4 = (x, n = 4) => x == null ? null : +x.toFixed(n), K = x => +x.toFixed(5);
const lat = v => v.chassisBody.quaternion.conjugate().vmult(v.chassisBody.velocity).x * 3.6;
const upY = v => v.chassisBody.quaternion.vmult(new v.chassisBody.velocity.constructor(0, 1, 0)).y;
const CLASS = { recW: 0.05, recLat: 2, lockW: 0.15 };
// ---- END copied helpers ----
const MULTS = ['1.05', '1.10', '1.15', '1.20', '1.25'], CANDS = [...MULTS.map(m => 'V_B0_' + m), ...MULTS.map(m => 'V_B1_' + m)];
const VARS = ['V_BASE', ...CANDS], GAS_V = ['V_BASE', 'V_B0_1.25', 'V_B1_1.25'], ALL_B = (W, x) => W[0].brake === x && W[1].brake === x && W[2].brake === x && W[3].brake === x;
function variant(V, v, h) {
    if (V === 'V_BASE' || (h && !(h.STATE.mode === 'CAR' && h.STATE.currentVehicle === v))) return;
    const W = v.vehicle.wheelInfos;
    if (W[2].frictionSlip !== 3.1 || W[3].frictionSlip !== 3.1) return; // handbrake (0.85) untouched
    if (V === 'V_F1a') { W[2].frictionSlip = W[3].frictionSlip = 3.1 * 1.25; return; }
    const m = +V.slice(5), b0 = V.startsWith('V_B0_'), b1 = V.startsWith('V_B1_');
    if ((b0 || b1) && ALL_B(W, 6) || b1 && ALL_B(W, 100)) W[2].frictionSlip = W[3].frictionSlip = 3.1 * m;
}
function runX(h, arch, dt, o) {
    neutral(h); h.mm.frames = h.mm.mismatch = 0;
    const v = car(h, arch), W = v.vehicle.wheelInfos, foreign = new Set(), post = () => variant(o.V, v, h); enter(h, v);
    v.chassisBody.addEventListener('collide', e => { if (e.body !== h.ground) foreign.add(e.body.id); });
    for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt); // settle (A1/S0), hook not armed
    let tApp = 0, capped = false;
    if (o.drive) for (; fwd(v) * 3.6 < o.kmh - 0.5; tApp += dt) { if (tApp > 60) { capped = true; break; } neutral(h); h.INPUT.forward = true; frame(h, dt); post(); }
    else { v.chassisBody.velocity.set(0, 0, (o.kmh + (o.dv || 0)) / 3.6); v.chassisBody.angularVelocity.set(0, 0, 0); v.steerSmooth = 0; }
    const c = CASES[o.cs], sh = o.shift || 0, tR = K(c.rel + sh * dt), T = tR + 2.2, tr = []; let yp = yawOf(v), yaw = 0, air = 0, airMax = 0, upMin = 1, exit = false;
    for (let i = 0; ; i++) {
        const t = i * dt; neutral(h); if (i >= sh) Object.assign(h.INPUT, c.at((i - sh) * dt));
        if (o.thr === 'gas') h.INPUT.forward = true;
        if (o.thr === 'brake' && t >= tR - 1e-9) h.INPUT.backward = true;
        frame(h, dt); post();
        const y1 = yawOf(v), p = v.chassisBody.position, tt = K(t + dt); let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yaw += d; yp = y1;
        const hits = W.filter(w => w.raycastResult.hasHit).length, up = upY(v);
        for (const w of W) if (w.raycastResult.hasHit && w.raycastResult.body !== h.ground) foreign.add(w.raycastResult.body.id);
        air = hits ? 0 : air + dt; airMax = Math.max(airMax, air); upMin = Math.min(upMin, up); if (!(p.x > 0 && p.x <= 2390 && Math.abs(p.z) <= 2390)) exit = true;
        tr.push([tt, r4(v.chassisBody.angularVelocity.y, 5), r4(lat(v), 3), r4(fwd(v) * 3.6, 3), r4(yaw, 5), Math.max(Math.abs(W[0].steering), Math.abs(W[1].steering)), hits, r4(up)]);
        if (tt >= T - 1e-9) break;
    }
    const m = met(tr, tR), mm = h.mm.mismatch;
    const res = { ...m, tR, cap: capped, val: [r4(airMax, 5), r4(upMin), foreign.size, exit], ok: airMax <= 0.05 && upMin >= 0.25 && !foreign.size && !exit,
        mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: crypto.createHash('sha1').update(JSON.stringify(tr)).digest('hex').slice(0, 16) };
    if (TRACES && o.seed === 1) { const e8 = tr.findIndex(p => p[0] >= tR + 0.8 - 1e-9);
        res.trace = tr.filter((p, i) => i === e8 || (p[0] >= tR - 0.05 && p[0] <= (m.tZ ?? tR) + dt + 1e-9) || p[0] >= tR + 2.0 - 1e-9 || (tr[i + 1]?.[0] > tR + 1e-9 && p[0] <= tR + 1e-9)); }
    drop(h, v); return res;
}
function met(tr, tR) {
    const at = x => tr.find(p => p[0] >= x - 1e-9), e8 = at(tR + 0.8), e22 = at(tR + 2.2), atR = tr.filter(p => p[0] <= tR + 1e-9).at(-1) || tr[0];
    const win = tr.filter(p => p[0] >= tR + 2.0 - 1e-9 && p[0] <= e22[0] + 1e-9); let iz = tr.length; while (iz > 0 && tr[iz - 1][5] <= 1e-6) iz--;
    const maxW = Math.max(...win.map(p => Math.abs(p[1]))), meanW = win.reduce((s, p) => s + Math.abs(p[1]), 0) / win.length, maxLat = Math.max(...win.map(p => Math.abs(p[2])));
    const cls = maxW <= CLASS.recW && maxLat <= CLASS.recLat ? 'RECOVERED' : meanW > CLASS.lockW ? 'LOCKED' : 'MARGINAL';
    return { tZ: iz < tr.length ? tr[iz][0] : null, w08: e8[1], w22: e22[1], lat22: e22[2], kmh_tR: atR[3], kmh08: e8[3], kmh22: e22[3], yaw_rel: r4(e22[4] - atR[4], 5), maxW: r4(maxW, 5), meanW: r4(meanW, 5), maxLat: r4(maxLat, 3), cls };
}
function write(name, obj) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const put = (f, o) => { const gz = zlib.gzipSync(Buffer.from(JSON.stringify(o))); return gz.length < 850000 ? (fs.writeFileSync(`${OUT_DIR}/${f}.json.gz`, gz), [`${f}.json.gz`, gz.length]) : [null, gz.length]; };
    const [one, gzLen] = put(name, obj); if (one) return [one];
    for (let n = Math.max(2, Math.ceil(gzLen / 550000)); ; n = Math.ceil(n * 1.5)) {
        const per = Math.ceil(obj.rows.length / n), bufs = [], names = []; let ok = true;
        for (let k = 0; k < n; k++) { const f = `${name}_${k + 1}.json.gz`, gz = zlib.gzipSync(Buffer.from(JSON.stringify({ ...obj, rows: obj.rows.slice(k * per, (k + 1) * per), chunk: [k + 1, n] })));
            if (gz.length >= 850000) { ok = false; break; } bufs.push([f, gz]); names.push(f); }
        if (ok) { for (const [f, gz] of bufs) fs.writeFileSync(`${OUT_DIR}/${f}`, gz); return names; }
    }
}
const AR = id => ARCH.find(a => a.id === id), files = [], log = [], t0 = Date.now(), sha = s => crypto.createHash('sha1').update(JSON.stringify(s)).digest('hex').slice(0, 16);
const meta = { task: 'T-020A2-S0c', index_sha256: crypto.createHash('sha256').update(html).digest('hex'), cache: /const CACHE = '([^']+)'/.exec(fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8'))[1],
    node: process.version, headless: true, seeds: SEEDS, traces: TRACES, class: CLASS, started: new Date().toISOString(), label: 'variants DIAGNOSTIC, never BASE' };
assert.equal(meta.index_sha256, 'd1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082', 'BASE hash differs: STOP');
assert.equal(meta.cache, 'vh-2026-12-02-02', 'CACHE differs: STOP');
const ld = (dir, part) => { const m = JSON.parse(fs.readFileSync(new URL('manifest.json', dir), 'utf8')); return m.files.filter(f => f.startsWith(part)).flatMap(f => JSON.parse(fs.readFileSync(new URL(f + '.json', dir), 'utf8')).rows || []); };
const TOP = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('p0_replication.json', S0), 'utf8')).top_speed.map(t => [t.archetype, Math.floor(t.max_kmh)]));
const done = (name, rows, extra = {}) => { files.push(...write(name, { meta: { ...meta, part: name }, ...extra, rows })); log.push(`${name} rows ${rows.length} t=${(Date.now() - t0) / 1000}s`); console.log(log.at(-1)); };
const NN = Object.keys(CASES), P2IN = ['dig_L', 'dig_R', 'reversal', 'joy_part_release'], THR = ['neutral', 'gas', 'brake'];
const spd = a => [['140', 140], ['p90', Math.round(0.9 * TOP[a.id])], ['top', TOP[a.id]]], LISTS = { P1: [], P2: [], P3a: [], P3b: [] };
for (const a of ARCH) for (const dt of DTS) for (const cs of NN) LISTS.P1.push({ part: 'P1', a, dt, speed: 'top', kmh: TOP[a.id], cs });
for (const r of ld(S0, 'p1').filter(r => r.seed === 1 && r.speed === '140')) LISTS.P1.push({ part: 'P1', a: AR(r.archetype), dt: DTS.find(d => K(d) === r.dt), speed: '140', kmh: 140, cs: r.case });
for (const a of ARCH) for (const dt of DTS) for (const [sl, kmh] of spd(a)) for (const cs of P2IN) for (const thr of THR) {
    LISTS.P2.push({ part: 'P2', a, dt, speed: sl, kmh, cs, thr }); LISTS.P3a.push({ part: 'P3', a, dt, speed: sl, kmh, cs, thr, variant: 'driven', o: { drive: true } }); }
for (const [id, cs] of [['MONSTER', 'dig_L'], ['SUPER_ferrari_default', 'joy_part_release'], ['MUSCLE', 'joy_part_release']]) for (const dt of DTS)
    for (const [vr, o] of [['ref', {}], ['dv-1', { dv: -1 }], ['dv-0.5', { dv: -0.5 }], ['dv+0.5', { dv: 0.5 }], ['dv+1', { dv: 1 }], ['shift1', { shift: 1 }]]) LISTS.P3b.push({ part: 'P3', a: AR(id), dt, speed: 'top', kmh: TOP[id], cs, variant: vr, o });
async function rows(list, V) {
    const f = list.filter(L => L.thr !== 'gas' || GAS_V.includes(V)), hs = await Promise.all(SEEDS.map(world2)), out = [];
    for (const L of f) for (const [si, seed] of SEEDS.entries())
        out.push({ part: L.part, archetype: L.a.id, dt: K(L.dt), speed: L.speed, case: L.cs, thr: L.thr || 'neutral', variant: L.variant || 'imposed', V, seed, ...runX(hs[si], L.a, L.dt, { cs: L.cs, thr: L.thr, kmh: L.kmh, seed, V, ...L.o }) });
    return out;
}
async function corner(vs = VARS, thrs = ['gas', 'neutral', 'handbrake'], dirs = ['L', 'R']) {
    const h = await world2(1), out = [];
    for (const a of ARCH) for (const dt of DTS) for (const kmh of [60, 100, 140]) for (const thr of thrs) for (const V of vs) for (const dir of dirs) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), b = v.chassisBody, W = v.vehicle.wheelInfos; enter(h, v); for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        b.velocity.set(0, 0, kmh / 3.6); b.angularVelocity.set(0, 0, 0); v.steerSmooth = 0; const tr = []; let hbOk = true;
        for (let i = 1; K(i * dt) <= 3 + 1e-9; i++) { neutral(h); h.INPUT[dir === 'L' ? 'left' : 'right'] = true; h.INPUT.forward = thr === 'gas'; h.INPUT.space = thr === 'handbrake';
            frame(h, dt); variant(V, v, h);
            if (thr === 'handbrake' && (W[2].frictionSlip !== 0.85 || W[3].frictionSlip !== 0.85 || W[0].brake !== 0 || W[1].brake !== 0 || W[2].brake !== 65 || W[3].brake !== 65)) hbOk = false;
            tr.push([K(i * dt), r4(b.angularVelocity.y, 5), r4(fwd(v), 4)]); }
        const last = tr.filter(p => p[0] > 2 + 1e-9), w = last.reduce((s, p) => s + p[1], 0) / last.length, u = last.reduce((s, p) => s + p[2], 0) / last.length, rv = u * 3.6 > 5 && Math.abs(w) > 0.02, mm = h.mm.mismatch;
        out.push({ part: 'Q4', archetype: a.id, dt: K(dt), kmh, thr, dir, V, yaw_rate: r4(w, 5), lat_acc: r4(u * w, 3), radius_valid: rv, radius_m: rv ? r4(u / Math.abs(w), 2) : null,
            speed_loss_kmh: r4(kmh - tr.at(-1)[2] * 3.6, 3), hb_ok: thr === 'handbrake' ? hbOk : null, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr),
            trace: TRACES ? tr.filter((p, i) => i % Math.round(0.1 / dt) === 0 || p[0] > 2 + 1e-9) : undefined });
        drop(h, v);
    }
    return out;
}
// R0 gate: S0 P1 anchors (75) + S0b V_F1a P1 (399) + S0b V_F1a Q4 gas/neutral (108). Any mismatch STOP.
const r0Base = await rows(LISTS.P1, 'V_BASE'), r0F1P1 = await rows(LISTS.P1, 'V_F1a'), r0F1Q4 = await corner(['V_F1a'], ['gas', 'neutral'], ['L']);
{
    const s0 = new Map(ld(S0, 'p1').map(r => [[r.archetype, r.dt, r.speed, r.case, r.seed].join('|'), r]));
    const s0bP1 = new Map(ld(S0B, 'q1_p1').filter(r => r.V === 'V_F1a').map(r => [[r.archetype, r.dt, r.speed, r.case, r.seed].join('|'), r]));
    const s0bQ4 = new Map(ld(S0B, 'q4_corner').filter(r => r.V === 'V_F1a').map(r => [[r.archetype, r.dt, r.kmh, r.thr].join('|'), r]));
    const cmpB = r0Base.map(r => { const k = [r.archetype, r.dt, r.speed, r.case, r.seed].join('|'), b = s0.get(k);
        return { k, s0_cls: b.cls, cls: r.cls, dw22: r4(Math.abs(r.w22 - b.w22), 6), dkmh08: r4(Math.abs(r.kmh08 - b.kmh08), 4), dg_eq: r.dg === b.digest, mm: r.mm }; });
    const cmpP1 = r0F1P1.map(r => { const k = [r.archetype, r.dt, r.speed, r.case, r.seed].join('|'), b = s0bP1.get(k);
        return { k, cls: r.cls, s0b_cls: b.cls, dg: r.dg, dg_eq: r.dg === b.dg, mm: r.mm }; });
    const cmpQ4 = r0F1Q4.map(r => { const k = [r.archetype, r.dt, r.kmh, r.thr].join('|'), b = s0bQ4.get(k);
        return { k, dg: r.dg, dg_eq: r.dg === b.dg, yaw_rate: r.yaw_rate, radius_m: r.radius_m, mm: r.mm }; });
    const anc = cmpB.filter(c => c.s0_cls === 'LOCKED');
    const ok = anc.length === 75 && anc.every(c => c.cls === 'LOCKED' && c.dw22 <= 1e-5 && c.dkmh08 <= 1e-3) && cmpB.every(c => c.cls === c.s0_cls)
        && cmpP1.length === 399 && cmpP1.every(c => c.dg_eq) && cmpQ4.length === 108 && cmpQ4.every(c => c.dg_eq);
    const summary = { anchors: anc.length, base_cls_eq: cmpB.filter(c => c.cls === c.s0_cls).length, base_dg_eq: cmpB.filter(c => c.dg_eq).length, f1a_p1_dg_eq: cmpP1.filter(c => c.dg_eq).length, f1a_q4_dg_eq: cmpQ4.filter(c => c.dg_eq).length, ok };
    files.push(...write('r0_gate', { meta: { ...meta, part: 'R0' }, summary, base_p1: cmpB, f1a_p1: cmpP1, f1a_q4: cmpQ4 }));
    log.push('R0 ' + JSON.stringify(summary)); console.log(log.at(-1));
    if (!ok) { console.log('RESULT: STOP (R0 not reproduced)'); process.exit(2); }
}
// R1 Q1 matrix
for (const [k, list] of Object.entries(LISTS)) {
    const out = []; for (const V of VARS) out.push(...(k === 'P1' && V === 'V_BASE' ? r0Base : await rows(list, V)));
    done('q1_' + k.toLowerCase(), out);
}
// Q2 slope hold
async function slope() {
    const h = await world2(1), C = h.CANNON, out = [];
    for (const g of [2, 5, 8, 12, 16]) for (const dir of ['uphill', 'downhill']) for (const a of ARCH) for (const dt of DTS) for (const V of VARS) {
        const th = g * Math.PI / 180, rot = new C.Quaternion().setFromAxisAngle(new C.Vec3(1, 0, 0), -th), c0 = new C.Vec3(500, 100, 0);
        const fix = new C.Body({ mass: 0, material: h.ground.material, position: c0, quaternion: rot }); fix.addShape(new C.Box(new C.Vec3(30, 1, 400))); h.physicsWorld.addBody(fix);
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), b = v.chassisBody, foreign = new Set(); enter(h, v);
        b.position.copy(c0.vadd(rot.vmult(new C.Vec3(0, 1 + 1.15, 0)))); b.quaternion.copy(rot.mult(new C.Quaternion().setFromAxisAngle(new C.Vec3(0, 1, 0), dir === 'uphill' ? 0 : Math.PI)));
        b.addEventListener('collide', e => { if (e.body !== fix) foreign.add(e.body.id); });
        const along = () => rot.conjugate().vmult(b.position.vsub(c0)).z;
        for (let i = Math.round(1 / dt); i > 0; i--) { neutral(h); frame(h, dt); variant(V, v, h); }
        const s0 = along(), tr = []; let k = 0;
        for (let i = 1; K(i * dt) <= 10 + 1e-9; i++) { neutral(h); frame(h, dt); variant(V, v, h);
            if (++k === Math.round(0.5 / dt)) { k = 0; tr.push([K(i * dt), r4(along() - s0, 4), r4(b.velocity.length(), 4), r4(fwd(v), 4)]); } }
        const e = tr.at(-1), cls = Math.abs(e[1]) <= 0.5 && e[2] <= 0.1 ? 'HOLD' : e[2] > 1 ? 'ROLL' : 'CREEP', mm = h.mm.mismatch;
        out.push({ part: 'Q2', grade: g, dir, archetype: a.id, dt: K(dt), V, cls, disp_m: e[1], speed_ms: e[2], foreign: foreign.size, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', trace: TRACES ? tr : undefined });
        drop(h, v); h.physicsWorld.removeBody(fix);
    }
    const sum = {}; for (const r of out) { const k = [r.V, r.dir, r.archetype, r.dt].join('|'); sum[k] = Math.max(sum[k] ?? 0, r.cls === 'HOLD' ? r.grade : 0); }
    let roadMax = 0;
    for (const t of h.ROAD_NET.terrainRoads || []) for (let i = 1; i < t.pts.length; i++) { const p = t.pts[i - 1], q = t.pts[i], dl = Math.hypot(q.x - p.x, q.z - p.z);
        if (dl > 0.5) roadMax = Math.max(roadMax, Math.atan(Math.abs(h.terrainHeight(q.x, q.z) - h.terrainHeight(p.x, p.z)) / dl) * 180 / Math.PI); }
    return { out, steepest_hold_deg: sum, terrain_road_max_grade_deg: h.ROAD_NET.terrainRoads ? r4(roadMax, 2) : 'UNKNOWN' };
}
// Q3 coast-down
async function coast() {
    const h = await world2(1), out = [];
    for (const a of ARCH) for (const dt of DTS) for (const [sl, kmh] of [['60', 60], ['100', 100], ['140', 140], ['top', TOP[a.id]]]) for (const V of VARS) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a); enter(h, v); for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        v.chassisBody.velocity.set(0, 0, kmh / 3.6); v.chassisBody.angularVelocity.set(0, 0, 0); v.steerSmooth = 0;
        const z0 = v.chassisBody.position.z, tr = [], n = Math.round(0.1 / dt);
        for (let i = 1; K(i * dt) <= 40 + 1e-9; i++) { neutral(h); frame(h, dt); variant(V, v, h); if (i % n === 0) tr.push([K(i * dt), r4(fwd(v) * 3.6, 3), r4(v.chassisBody.position.z - z0, 2)]); }
        const half = tr.find(p => p[1] <= kmh / 2), five = tr.find(p => p[1] <= 5), mm = h.mm.mismatch;
        out.push({ part: 'Q3', archetype: a.id, dt: K(dt), speed: sl, kmh, V, t_half: half?.[0] ?? null, d_half: half?.[2] ?? null, kmh_40: tr.at(-1)[1], d_40: tr.at(-1)[2], t_5kmh: five?.[0] ?? null, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', trace: TRACES ? tr : undefined });
        drop(h, v);
    }
    return out;
}
// Q5 orientation (all variants, straight stops + brake-on-release)
const PITCH_UP = 0.1, clp = x => Math.max(-1, Math.min(1, x));
async function orient() {
    const h = await world2(1), out = [], L = [];
    for (const a of ARCH) for (const dt of DTS) { for (const [sl, kmh] of [['100', 100], ['140', 140], ['top', TOP[a.id]]]) L.push({ a, dt, sl, kmh, cs: null });
        for (const [sl, kmh] of spd(a).slice(1)) for (const cs of P2IN) L.push({ a, dt, sl, kmh, cs }); }
    for (const { a, dt, sl, kmh, cs } of L) for (const V of VARS) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), b = v.chassisBody, W = v.vehicle.wheelInfos; enter(h, v); for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        b.velocity.set(0, 0, kmh / 3.6); b.angularVelocity.set(0, 0, 0); v.steerSmooth = 0;
        const tR = cs ? CASES[cs].rel : 0, z0 = b.position.z, tr = []; let yp = yawOf(v), tStop = null, dStop = null;
        for (let i = 0; i * dt < 25 - 1e-9; i++) {
            const t = i * dt, tt = K(t + dt); neutral(h); if (cs) Object.assign(h.INPUT, CASES[cs].at(t)); if (t >= tR - 1e-9) h.INPUT.backward = true;
            frame(h, dt); variant(V, v, h);
            const f = b.quaternion.vmult(new h.CANNON.Vec3(0, 0, 1)), r = b.quaternion.vmult(new h.CANNON.Vec3(1, 0, 0)), y1 = yawOf(v), u = r4(fwd(v), 3), dz = r4(b.position.z - z0, 2);
            let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yp = y1;
            if (tStop == null && u <= 0.05) { tStop = tt; dStop = dz; }
            tr.push([tt, r4(upY(v)), r4(Math.asin(clp(f.y))), r4(Math.asin(clp(r.y))), W.filter(w => w.raycastResult.hasHit).length, r4(d), u, dz]);
            if (cs ? tt >= tR + 2.2 - 1e-9 : tStop != null && tt >= tStop + 0.5 - 1e-9) break;
        }
        const upMin = Math.min(...tr.map(p => p[1])), hMin = Math.min(...tr.map(p => p[4])), jump = Math.max(...tr.map(p => Math.abs(p[5]))), pitch = Math.max(...tr.map(p => Math.abs(p[2]))), mm = h.mm.mismatch;
        const cls = upMin < 0 || (hMin === 0 && jump > 3) ? 'FLIP' : hMin < 4 || pitch >= PITCH_UP ? 'PITCH_UP' : 'STABLE';
        out.push({ part: 'Q5', archetype: a.id, dt: K(dt), speed: sl, kmh, case: cs || 'straight_stop', tR, V, cls, up_min: upMin, contact_min: hMin, max_heading_jump: jump,
            max_pitch: pitch, max_roll: Math.max(...tr.map(p => Math.abs(p[3]))), stop_t: tStop, stop_d: dStop, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr), trace: TRACES ? tr : undefined });
        drop(h, v);
    }
    return out;
}
// Q6 transitions (driven approach 60/100/140 on MONSTER, SUPER_ferrari_default, MUSCLE, all dt, all VARS)
async function q6() {
    const h = await world2(1), out = [];
    for (const id of ['MONSTER', 'SUPER_ferrari_default', 'MUSCLE']) for (const dt of DTS) for (const kmh of [60, 100, 140]) for (const seq of ['a', 'b', 'c', 'd', 'e']) for (const V of VARS) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const a = AR(id), v = car(h, a), b = v.chassisBody, W = v.vehicle.wheelInfos; enter(h, v);
        for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        for (let tA = 0; fwd(v) * 3.6 < kmh - 0.5 && tA < 60; tA += dt) { neutral(h); h.INPUT.forward = true; frame(h, dt); variant(V, v, h); }
        const tr = []; let yp = yawOf(v), tStop = null, jump = 0;
        for (let i = 0; i * dt < 25 - 1e-9; i++) {
            const t = i * dt, tt = K(t + dt); neutral(h);
            if (seq === 'a') h.INPUT.forward = t < 0.5 - 1e-9 || t >= 1.0 - 1e-9;
            else if (seq === 'b') { h.INPUT.left = true; h.INPUT.forward = t < 0.6 - 1e-9 || t >= 1.4 - 1e-9; }
            else if (seq === 'c') { h.INPUT.forward = true; h.INPUT.backward = t >= 0.5 - 1e-9 && t < 1.5 - 1e-9; }
            else if (seq === 'd') h.INPUT.space = t >= 0.5 - 1e-9 && t < 1.0 - 1e-9; else h.INPUT.backward = true;
            frame(h, dt); variant(V, v, h);
            const u = fwd(v), y1 = yawOf(v), hits = W.filter(w => w.raycastResult.hasHit).length, up = r4(upY(v));
            let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yp = y1; jump = Math.max(jump, Math.abs(d));
            if (seq === 'e' && tStop == null && u <= 0.05) tStop = tt;
            tr.push([tt, r4(b.angularVelocity.y, 5), r4(u * 3.6, 3), up, hits, r4(W[2].frictionSlip, 4), W[0].brake, W[2].brake]);
            if (seq === 'a' || seq === 'c' || seq === 'd' ? tt >= 2.0 - 1e-9 : seq === 'b' ? tt >= 2.4 - 1e-9 : tStop != null && tt >= tStop + 1.5 - 1e-9) break;
        }
        const ws = tr.map(p => p[1]), upMin = Math.min(...tr.map(p => p[3])), hMin = Math.min(...tr.map(p => p[4])), mm = h.mm.mismatch;
        out.push({ part: 'Q6', archetype: id, dt: K(dt), kmh, seq, V, peak_w: r4(Math.max(...ws.map(Math.abs)), 5), rms_w: r4(Math.sqrt(ws.reduce((s, w) => s + w * w, 0) / ws.length), 5),
            up_min: upMin, contact_min: hMin, max_heading_jump: r4(jump), flip: upMin < 0 || (hMin === 0 && jump > 3), t_stop: tStop, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr), trace: TRACES ? tr : undefined });
        drop(h, v);
    }
    return out;
}
// R4 component exit test (does NOT prove browser lifecycle or count as S2/lifecycle PASS)
async function r4Exit() {
    const h = await world2(1), out = [], dt = 1 / 60;
    for (const mode of ['neutral', 'handbrake']) for (const V of ['V_BASE', 'V_B0_1.25']) {
        neutral(h); const v = car(h, AR('SUPER_ferrari_default')), W = v.vehicle.wheelInfos; enter(h, v);
        for (let i = 0; i < 60; i++) frame(h, dt);
        for (let i = 0; i < 5; i++) { neutral(h); if (mode === 'handbrake') h.INPUT.space = true; frame(h, dt); variant(V, v, h); }
        const before = [r4(W[0].frictionSlip, 4), r4(W[2].frictionSlip, 4), r4(W[3].frictionSlip, 4)], snap = {};
        h.STATE.mode = 'FOOT'; h.STATE.currentVehicle = null; // emulate toggleEnterExitCar exit branch (index.html:9166-9173)
        for (let i = 1; i <= 60; i++) { neutral(h); frame(h, dt); if (i === 1 || i === 3 || i === 60) snap['f' + i] = [r4(W[2].frictionSlip, 4), r4(W[3].frictionSlip, 4)]; }
        out.push({ part: 'R4', mode, V, before_front_rl_rr: before, ...snap }); drop(h, v);
    }
    return out;
}
{ const s = await slope(); done('q2_slope', s.out, { steepest_hold_deg: s.steepest_hold_deg, terrain_road_max_grade_deg: s.terrain_road_max_grade_deg }); }
done('q3_coast', await coast()); done('q4_corner', await corner()); done('q5_orient', await orient(), { pitch_up_rad: PITCH_UP });
done('q6_trans', await q6());
done('r4_exit', await r4Exit(), { inventory: { exit_branch: 'index.html:9166-9173', rear_slip_writers: ['index.html:7889', 'index.html:8618-8619', 'index.html:8628-8629'],
    non_player_writers: [], disclaimer: 'component exit emulation only; proves nothing about browser lifecycle and counts as no S2/lifecycle PASS' } });
meta.runtime_s = (Date.now() - t0) / 1000;
fs.writeFileSync(`${OUT_DIR}/manifest.json`, JSON.stringify({ meta, files, log }, null, 1));
console.log('FILES', files.length, 'RUNTIME_S', meta.runtime_s);
console.log('RESULT: DONE (R0 reproduced; Q1-Q6 + R4 written)');
