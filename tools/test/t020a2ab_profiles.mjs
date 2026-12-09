// T-020A2a + T-020A2b combined verification runner (D-198, Spec v1.4, Manifest v1.1).
// Runs actual production code in index.html (or --base <sha>) sequentially across proc1..3 / base1..3.
import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto'; import fs from 'node:fs'; import vm from 'node:vm'; import zlib from 'node:zlib';
import { harness, html as workHtml } from './traffic_harness.mjs';

const args = process.argv.slice(2), OUT_DIR = args[0], TRACES = args.includes('--traces');
const bi = args.indexOf('--base'), BASE_SHA = bi >= 0 ? args[bi + 1] : null;
assert.ok(OUT_DIR, 'usage: <outDir> [--base <sha>] [--traces]');
const EXP_BASE = 'd1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082';
const src = BASE_SHA ? execFileSync('git', ['show', BASE_SHA + ':index.html'], { encoding: 'utf8', maxBuffer: 6e6 }) : workHtml;
const srcSha = crypto.createHash('sha256').update(src).digest('hex');
if (BASE_SHA) assert.equal(srcSha, EXP_BASE, 'BASE hash mismatch'); else assert.notEqual(srcSha, EXP_BASE, 'HEAD unchanged');
const cacheVer = /const CACHE = '([^']+)'/.exec(fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8'))[1];
assert.equal(cacheVer, 'vh-2026-12-02-02', 'CACHE mismatch');

// ---- BEGIN copied helpers from t020a2_s0c_profiles.mjs & t020a2_s0d_profiles.mjs ----
const LAYOUTS = JSON.parse(fs.readFileSync(new URL('./t020a1_s0_results/lc_check.json', import.meta.url), 'utf8')).layouts;
const S0 = new URL('./t020a2_s0_results/proc1/', import.meta.url);
const TOP = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('p0_replication.json', S0), 'utf8')).top_speed.map(t => [t.archetype, Math.floor(t.max_kmh)]));
const DTS = [1 / 60, 1 / 30, 0.05], SEEDS = [1, 2, 3], LANE = { x: 1500, z0: -2350, z1: 2350 };
const CLASS = { recW: 0.05, recLat: 2, lockW: 0.15 }, PITCH_UP = 0.1;
const ARCH = [
    { id: 'SUPER_ferrari_default', cfg: { archetype: 'SUPER' } }, { id: 'MUSCLE', cfg: { archetype: 'MUSCLE' } }, { id: 'MONSTER', cfg: { archetype: 'MONSTER' } },
    { id: 'POLICE_fordcop_player', cfg: { archetype: 'POLICE', model: 'fordcop' } }, { id: 'SUPER_porsche911', cfg: { archetype: 'SUPER', model: 'porsche911' } },
    { id: 'SUPER_lexuslc500', cfg: { archetype: 'SUPER', model: 'lexuslc500' } }
];
const CASES = {
    dig_L: { rel: 0.8, at: t => t < 0.8 ? { left: true } : {} }, dig_R: { rel: 0.8, at: t => t < 0.8 ? { right: true } : {} },
    joy_full_release: { rel: 0.8, at: t => t < 0.8 ? { joyActive: true, joyX: -1 } : {} },
    joy_full_deadzone: { rel: 0.8, at: t => ({ joyActive: true, joyX: t < 0.8 ? -1 : -0.03 }) },
    joy_part_release: { rel: 0.8, at: t => t < 0.8 ? { joyActive: true, joyX: -0.5 } : {} },
    reversal: { rel: 1.0, from: 0.5, at: t => t < 0.5 ? { left: true } : t < 1.0 ? { right: true } : {} }
};
const neutral = h => { h.INPUT = { forward: false, backward: false, left: false, right: false, space: false, shift: false, joyActive: false, joyX: 0, joyY: 0 }; };
function car(h, arch, x = LANE.x, z = LANE.z0, extra = {}) {
    const v = new h.Vehicle({ name: arch.id, ...arch.cfg, x, z, heading: 0, ...extra }), L = arch.cfg.model && LAYOUTS[arch.cfg.model];
    v.flameGroup = new h.THREE.Group();
    if (L) { v.vehicle.wheelInfos.forEach((wi, i) => { wi.chassisConnectionPointLocal.set(...L.points[i]); wi.radius = L.radius; });
        const s = v.chassisBody.shapes[0]; s.halfExtents.set(...L.halfExtents); s.updateConvexPolyhedronRepresentation(); s.updateBoundingSphereRadius(); v.chassisBody.updateBoundingRadius(); }
    h.WORLD.vehicles.push(v); return v;
}
const enter = (h, v) => { h.STATE.mode = 'CAR'; h.STATE.currentVehicle = v; v.isAI = false; };
const drop = (h, v) => { v.vehicle.removeFromWorld(h.physicsWorld); h.WORLD.vehicles.splice(h.WORLD.vehicles.indexOf(v), 1); };
const fwd = v => { const q = v.chassisBody.quaternion, f = q.vmult(new v.chassisBody.velocity.constructor(0, 0, 1)); return v.chassisBody.velocity.dot(f); };
const yawOf = v => { const q = v.chassisBody.quaternion; return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)); };
const frame = (h, dt) => { h.STATE.time += dt; h.physicsWorld.step(1 / 60, dt, 3); for (const v of h.WORLD.vehicles) v.update(dt); };
async function world2(seed) {
    const h = await harness(src, 'DESKTOP_HIGH', seed), a = src.indexOf('        const GEAR_RATIOS'), b = src.indexOf('        // 車身姿態', a);
    vm.runInContext(src.slice(a, b), h);
    for (const v of h.WORLD.vehicles) v.vehicle.removeFromWorld(h.physicsWorld);
    h.WORLD.vehicles.length = 0; h.STATE.upgradeLevel = 1; h.STATE.wantedStars = 0;
    Object.assign(h, { AUDIO: { updateEngineSound() {}, playSFX() {} }, STUNT: { active: false }, MISSION: { active: false, mode: 'RACE', score: 0 }, claimReward: () => 0, showBanner() {} });
    const W = h.physicsWorld, step = W.step.bind(W), inner = W.internalStep.bind(W); let n = 0; W.internalStep = d => { n++; return inner(d); };
    h.mm = { frames: 0, mismatch: 0 };
    W.step = (d, since, max) => { let acc = W.accumulator + since, ideal = 0; while (acc >= d && ideal < max) { acc -= d; ideal++; }
        const n0 = n; step(d, since, max); h.mm.frames++; if (n - n0 < ideal) h.mm.mismatch++; };
    h.ground = W.bodies.find(b => (b.updateAABB(), b.mass === 0 && b.aabb.lowerBound.x < LANE.x && b.aabb.upperBound.x > LANE.x && b.aabb.lowerBound.z < LANE.z0 && b.aabb.upperBound.y <= 0));
    assert.ok(h.ground, 'ground body not found'); return h;
}
const r4 = (x, n = 4) => x == null ? null : +x.toFixed(n), K = x => +x.toFixed(5), clp = x => Math.max(-1, Math.min(1, x));
const lat = v => v.chassisBody.quaternion.conjugate().vmult(v.chassisBody.velocity).x * 3.6;
const upY = v => v.chassisBody.quaternion.vmult(new v.chassisBody.velocity.constructor(0, 1, 0)).y;
const sha = s => crypto.createHash('sha1').update(JSON.stringify(s)).digest('hex').slice(0, 16);
const ld = (dir, part) => { const m = JSON.parse(fs.readFileSync(new URL('manifest.json', dir), 'utf8')); return m.files.filter(f => f.startsWith(part)).flatMap(f => JSON.parse(fs.readFileSync(new URL(f + '.json', dir), 'utf8')).rows || []); };
function write(name, obj) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const put = (f, o) => { const gz = zlib.gzipSync(Buffer.from(JSON.stringify(o))); return gz.length < 850000 ? (fs.writeFileSync(`${OUT_DIR}/${f}.json.gz`, gz), [`${f}.json.gz`]) : [null, gz.length]; };
    const [one, gzLen] = put(name, obj); if (one) return [one];
    for (let n = Math.max(2, Math.ceil(gzLen / 500000)); ; n = Math.ceil(n * 1.5)) {
        const per = Math.ceil(obj.rows.length / n), bufs = [], names = []; let ok = true;
        for (let k = 0; k < n; k++) { const f = `${name}_${k + 1}.json.gz`, gz = zlib.gzipSync(Buffer.from(JSON.stringify({ ...obj, rows: obj.rows.slice(k * per, (k + 1) * per), chunk: [k + 1, n] })));
            if (gz.length >= 850000) { ok = false; break; } bufs.push([f, gz]); names.push(f); }
        if (ok) { for (const [f, gz] of bufs) fs.writeFileSync(`${OUT_DIR}/${f}`, gz); return names; }
    }
}
const slipCap = () => ({ arr: [], rec(W, u) { if (u > 2) this.arr.push([W[2].sliding ? 1 : 0, r4(W[2].skidInfo), W[3].sliding ? 1 : 0, r4(W[3].skidInfo)]); },
    sum() { const a = this.arr; return { rl: a.some(x => x[0] || x[1] < 1), rr: a.some(x => x[2] || x[3] < 1), rl_n: a.filter(x => x[0] || x[1] < 1).length, rr_n: a.filter(x => x[2] || x[3] < 1).length,
        rl_min: a.length ? Math.min(...a.map(x => x[1])) : 1, rr_min: a.length ? Math.min(...a.map(x => x[3])) : 1 }; } });
// ---- END copied helpers ----
const AR = id => ARCH.find(a => a.id === id), files = [], log = [], t0 = Date.now();
const meta = { task: 'T-020A2ab', mode: BASE_SHA ? 'BASE' : 'HEAD', index_sha256: srcSha, cache: cacheVer, node: process.version, headless: true, seeds: SEEDS, traces: TRACES, class: CLASS, started: new Date().toISOString() };
const done = (name, rows, extra = {}) => { files.push(...write(name, { meta: { ...meta, part: name }, ...extra, rows })); log.push(`${name} rows ${rows.length} t=${(Date.now() - t0) / 1000}s`); console.log(log.at(-1)); };

function met(tr, tR) {
    const at = x => tr.find(p => p[0] >= x - 1e-9), e8 = at(tR + 0.8), e22 = at(tR + 2.2), atR = tr.filter(p => p[0] <= tR + 1e-9).at(-1) || tr[0];
    const win = tr.filter(p => p[0] >= tR + 2.0 - 1e-9 && p[0] <= e22[0] + 1e-9); let iz = tr.length; while (iz > 0 && tr[iz - 1][5] <= 1e-6) iz--;
    const maxW = Math.max(...win.map(p => Math.abs(p[1]))), meanW = win.reduce((s, p) => s + Math.abs(p[1]), 0) / win.length, maxLat = Math.max(...win.map(p => Math.abs(p[2])));
    const cls = maxW <= CLASS.recW && maxLat <= CLASS.recLat ? 'RECOVERED' : meanW > CLASS.lockW ? 'LOCKED' : 'MARGINAL';
    return { tZ: iz < tr.length ? tr[iz][0] : null, w08: e8[1], w22: e22[1], lat22: e22[2], kmh_tR: atR[3], kmh08: e8[3], kmh22: e22[3], yaw_rel: r4(e22[4] - atR[4], 5), maxW: r4(maxW, 5), meanW: r4(meanW, 5), maxLat: r4(maxLat, 3), cls };
}
function runX(h, arch, dt, o) {
    neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, arch), W = v.vehicle.wheelInfos, foreign = new Set(), sc = slipCap(); enter(h, v);
    v.chassisBody.addEventListener('collide', e => { if (e.body !== h.ground) foreign.add(e.body.id); });
    for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
    let tApp = 0, capped = false;
    if (o.drive) for (; fwd(v) * 3.6 < o.kmh - 0.5; tApp += dt) { if (tApp > 60) { capped = true; break; } neutral(h); h.INPUT.forward = true; frame(h, dt); if (o.hook) o.hook(v, h); }
    else { v.chassisBody.velocity.set(0, 0, (o.kmh + (o.dv || 0)) / 3.6); v.chassisBody.angularVelocity.set(0, 0, 0); v.steerSmooth = 0; }
    const c = CASES[o.cs], sh = o.shift || 0, tR = K(c.rel + sh * dt), T = tR + 2.2, tr = []; let yp = yawOf(v), yaw = 0, air = 0, airMax = 0, upMin = 1, exit = false;
    for (let i = 0; ; i++) {
        const t = i * dt; neutral(h); if (i >= sh) Object.assign(h.INPUT, c.at((i - sh) * dt));
        if (o.thr === 'gas') h.INPUT.forward = true; if (o.thr === 'brake' && t >= tR - 1e-9) h.INPUT.backward = true;
        frame(h, dt); if (o.hook) o.hook(v, h); sc.rec(W, fwd(v));
        const y1 = yawOf(v), p = v.chassisBody.position, tt = K(t + dt); let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yaw += d; yp = y1;
        const hits = W.filter(w => w.raycastResult.hasHit).length, up = upY(v);
        for (const w of W) if (w.raycastResult.hasHit && w.raycastResult.body !== h.ground) foreign.add(w.raycastResult.body.id);
        air = hits ? 0 : air + dt; airMax = Math.max(airMax, air); upMin = Math.min(upMin, up); if (!(p.x > 0 && p.x <= 2390 && Math.abs(p.z) <= 2390)) exit = true;
        tr.push([tt, r4(v.chassisBody.angularVelocity.y, 5), r4(lat(v), 3), r4(fwd(v) * 3.6, 3), r4(yaw, 5), Math.max(Math.abs(W[0].steering), Math.abs(W[1].steering)), hits, r4(up)]);
        if (tt >= T - 1e-9) break;
    }
    const m = met(tr, tR), mm = h.mm.mismatch;
    const res = { ...m, tR, cap: capped, val: [r4(airMax, 5), r4(upMin), foreign.size, exit], ok: airMax <= 0.05 && upMin >= 0.25 && !foreign.size && !exit,
        mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr), slip: sc.sum() };
    if (TRACES && o.seed === 1) { const e8 = tr.findIndex(p => p[0] >= tR + 0.8 - 1e-9);
        res.trace = tr.filter((p, i) => i === e8 || (p[0] >= tR - 0.05 && p[0] <= (m.tZ ?? tR) + dt + 1e-9) || p[0] >= tR + 2.0 - 1e-9 || (tr[i + 1]?.[0] > tR + 1e-9 && p[0] <= tR + 1e-9));
        if (arch.id === 'MONSTER' && o.thr === 'brake') res.slip_tr = sc.arr; }
    drop(h, v); return res;
}

const NN = Object.keys(CASES), P2IN = ['dig_L', 'dig_R', 'reversal', 'joy_part_release'], THR = ['neutral', 'gas', 'brake'];
const spd = a => [['140', 140], ['p90', Math.round(0.9 * TOP[a.id])], ['top', TOP[a.id]]], LISTS = { P1: [], P2: [], P3a: [], P3b: [] };
for (const a of ARCH) for (const dt of DTS) for (const cs of NN) LISTS.P1.push({ part: 'P1', a, dt, speed: 'top', kmh: TOP[a.id], cs });
for (const r of ld(S0, 'p1').filter(r => r.seed === 1 && r.speed === '140')) LISTS.P1.push({ part: 'P1', a: AR(r.archetype), dt: DTS.find(d => K(d) === r.dt), speed: '140', kmh: 140, cs: r.case });
for (const a of ARCH) for (const dt of DTS) for (const [sl, kmh] of spd(a)) for (const cs of P2IN) for (const thr of THR) {
    LISTS.P2.push({ part: 'P2', a, dt, speed: sl, kmh, cs, thr }); LISTS.P3a.push({ part: 'P3', a, dt, speed: sl, kmh, cs, thr, variant: 'driven', o: { drive: true } }); }
for (const [id, cs] of [['MONSTER', 'dig_L'], ['SUPER_ferrari_default', 'joy_part_release'], ['MUSCLE', 'joy_part_release']]) for (const dt of DTS)
    for (const [vr, o] of [['ref', {}], ['dv-1', { dv: -1 }], ['dv-0.5', { dv: -0.5 }], ['dv+0.5', { dv: 0.5 }], ['dv+1', { dv: 1 }], ['shift1', { shift: 1 }]]) LISTS.P3b.push({ part: 'P3', a: AR(id), dt, speed: 'top', kmh: TOP[id], cs, variant: vr, o });
const hs = await Promise.all(SEEDS.map(world2));
for (const [k, list] of Object.entries(LISTS)) {
    const out = [];
    for (const L of list) for (const [si, seed] of SEEDS.entries())
        out.push({ part: L.part, archetype: L.a.id, dt: K(L.dt), speed: L.speed, case: L.cs, thr: L.thr || 'neutral', variant: L.variant || 'imposed', seed, ...runX(hs[si], L.a, L.dt, { cs: L.cs, thr: L.thr, kmh: L.kmh, seed, ...L.o }) });
    done('q1_' + k.toLowerCase(), out);
}

async function collateral() {
    const h = hs[0], C = h.CANNON, q2 = [], q3 = [], q4 = [], q5 = [], q6 = [];
    for (const g of [2, 5, 8, 12, 16]) for (const dir of ['uphill', 'downhill']) for (const a of ARCH) for (const dt of DTS) {
        const th = g * Math.PI / 180, rot = new C.Quaternion().setFromAxisAngle(new C.Vec3(1, 0, 0), -th), c0 = new C.Vec3(500, 100, 0);
        const fix = new C.Body({ mass: 0, material: h.ground.material, position: c0, quaternion: rot }); fix.addShape(new C.Box(new C.Vec3(30, 1, 400))); h.physicsWorld.addBody(fix);
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), b = v.chassisBody, foreign = new Set(); enter(h, v);
        b.position.copy(c0.vadd(rot.vmult(new C.Vec3(0, 1 + 1.15, 0)))); b.quaternion.copy(rot.mult(new C.Quaternion().setFromAxisAngle(new C.Vec3(0, 1, 0), dir === 'uphill' ? 0 : Math.PI)));
        b.addEventListener('collide', e => { if (e.body !== fix) foreign.add(e.body.id); });
        const along = () => rot.conjugate().vmult(b.position.vsub(c0)).z;
        for (let i = Math.round(1 / dt); i > 0; i--) { neutral(h); frame(h, dt); }
        const s0 = along(), tr = []; let k = 0;
        for (let i = 1; K(i * dt) <= 10 + 1e-9; i++) { neutral(h); frame(h, dt);
            if (++k === Math.round(0.5 / dt)) { k = 0; tr.push([K(i * dt), r4(along() - s0, 4), r4(b.velocity.length(), 4), r4(fwd(v), 4)]); } }
        const e = tr.at(-1), mm = h.mm.mismatch;
        q2.push({ part: 'Q2', grade: g, dir, archetype: a.id, dt: K(dt), cls: Math.abs(e[1]) <= 0.5 && e[2] <= 0.1 ? 'HOLD' : e[2] > 1 ? 'ROLL' : 'CREEP',
            disp_m: e[1], speed_ms: e[2], foreign: foreign.size, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr), trace: TRACES ? tr : undefined });
        drop(h, v); h.physicsWorld.removeBody(fix);
    }
    for (const a of ARCH) for (const dt of DTS) for (const [sl, kmh] of [['60', 60], ['100', 100], ['140', 140], ['top', TOP[a.id]]]) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), b = v.chassisBody; enter(h, v); for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        b.velocity.set(0, 0, kmh / 3.6); b.angularVelocity.set(0, 0, 0); v.steerSmooth = 0; const z0 = b.position.z, tr = [], n = Math.round(0.1 / dt);
        for (let i = 1; K(i * dt) <= 40 + 1e-9; i++) { neutral(h); frame(h, dt); if (i % n === 0) tr.push([K(i * dt), r4(fwd(v) * 3.6, 3), r4(b.position.z - z0, 2)]); }
        const half = tr.find(p => p[1] <= kmh / 2), five = tr.find(p => p[1] <= 5), mm = h.mm.mismatch;
        q3.push({ part: 'Q3', archetype: a.id, dt: K(dt), speed: sl, kmh, t_half: half?.[0] ?? null, d_half: half?.[2] ?? null, kmh_40: tr.at(-1)[1], d_40: tr.at(-1)[2], t_5kmh: five?.[0] ?? null,
            mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr), trace: TRACES ? tr : undefined });
        drop(h, v);
    }
    for (const a of ARCH) for (const dt of DTS) for (const kmh of [60, 100, 140]) for (const thr of ['gas', 'neutral', 'handbrake']) for (const dir of ['L', 'R']) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), b = v.chassisBody, W = v.vehicle.wheelInfos; enter(h, v); for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        b.velocity.set(0, 0, kmh / 3.6); b.angularVelocity.set(0, 0, 0); v.steerSmooth = 0; const tr = []; let hbOk = true;
        for (let i = 1; K(i * dt) <= 3 + 1e-9; i++) { neutral(h); h.INPUT[dir === 'L' ? 'left' : 'right'] = true; h.INPUT.forward = thr === 'gas'; h.INPUT.space = thr === 'handbrake'; frame(h, dt);
            if (thr === 'handbrake' && (W[2].frictionSlip !== 0.85 || W[3].frictionSlip !== 0.85 || W[0].brake !== 0 || W[1].brake !== 0 || W[2].brake !== 65 || W[3].brake !== 65)) hbOk = false;
            tr.push([K(i * dt), r4(b.angularVelocity.y, 5), r4(fwd(v), 4)]); }
        const last = tr.filter(p => p[0] > 2 + 1e-9), w = last.reduce((s, p) => s + p[1], 0) / last.length, u = last.reduce((s, p) => s + p[2], 0) / last.length, rv = u * 3.6 > 5 && Math.abs(w) > 0.02, mm = h.mm.mismatch;
        q4.push({ part: 'Q4', archetype: a.id, dt: K(dt), kmh, thr, dir, yaw_rate: r4(w, 5), lat_acc: r4(u * w, 3), radius_valid: rv, radius_m: rv ? r4(u / Math.abs(w), 2) : null,
            speed_loss_kmh: r4(kmh - tr.at(-1)[2] * 3.6, 3), hb_ok: thr === 'handbrake' ? hbOk : null, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr),
            trace: TRACES ? tr.filter((p, i) => i % Math.round(0.1 / dt) === 0 || p[0] > 2 + 1e-9) : undefined });
        drop(h, v);
    }
    const q5L = []; for (const a of ARCH) for (const dt of DTS) { for (const [sl, kmh] of [['100', 100], ['140', 140], ['top', TOP[a.id]]]) q5L.push({ a, dt, sl, kmh, cs: null });
        for (const [sl, kmh] of spd(a).slice(1)) for (const cs of P2IN) q5L.push({ a, dt, sl, kmh, cs }); }
    for (const { a, dt, sl, kmh, cs } of q5L) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), b = v.chassisBody, W = v.vehicle.wheelInfos, sc = slipCap(); enter(h, v); for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        b.velocity.set(0, 0, kmh / 3.6); b.angularVelocity.set(0, 0, 0); v.steerSmooth = 0; const tR = cs ? CASES[cs].rel : 0, z0 = b.position.z, tr = []; let yp = yawOf(v), tStop = null, dStop = null;
        for (let i = 0; i * dt < 25 - 1e-9; i++) { const t = i * dt, tt = K(t + dt); neutral(h); if (cs) Object.assign(h.INPUT, CASES[cs].at(t)); if (t >= tR - 1e-9) h.INPUT.backward = true;
            frame(h, dt); sc.rec(W, fwd(v)); const f = b.quaternion.vmult(new C.Vec3(0, 0, 1)), r = b.quaternion.vmult(new C.Vec3(1, 0, 0)), y1 = yawOf(v), u = r4(fwd(v), 3), dz = r4(b.position.z - z0, 2);
            let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yp = y1; if (tStop == null && u <= 0.05) { tStop = tt; dStop = dz; }
            tr.push([tt, r4(upY(v)), r4(Math.asin(clp(f.y))), r4(Math.asin(clp(r.y))), W.filter(w => w.raycastResult.hasHit).length, r4(d), u, dz]);
            if (cs ? tt >= tR + 2.2 - 1e-9 : tStop != null && tt >= tStop + 0.5 - 1e-9) break; }
        const upMin = Math.min(...tr.map(p => p[1])), hMin = Math.min(...tr.map(p => p[4])), jump = Math.max(...tr.map(p => Math.abs(p[5]))), pitch = Math.max(...tr.map(p => Math.abs(p[2]))), mm = h.mm.mismatch;
        q5.push({ part: 'Q5', archetype: a.id, dt: K(dt), speed: sl, kmh, case: cs || 'straight_stop', tR, cls: upMin < 0 || (hMin === 0 && jump > 3) ? 'FLIP' : hMin < 4 || pitch >= PITCH_UP ? 'PITCH_UP' : 'STABLE',
            up_min: upMin, contact_min: hMin, max_heading_jump: jump, max_pitch: pitch, max_roll: Math.max(...tr.map(p => Math.abs(p[3]))), stop_t: tStop, stop_d: dStop, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr),
            slip: sc.sum(), trace: TRACES ? tr : undefined });
        drop(h, v);
    }
    for (const id of ['MONSTER', 'SUPER_ferrari_default', 'MUSCLE']) for (const dt of DTS) for (const kmh of [60, 100, 140]) for (const seq of ['a', 'b', 'c', 'd', 'e']) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const a = AR(id), v = car(h, a), b = v.chassisBody, W = v.vehicle.wheelInfos; enter(h, v); for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        for (let tA = 0; fwd(v) * 3.6 < kmh - 0.5 && tA < 60; tA += dt) { neutral(h); h.INPUT.forward = true; frame(h, dt); }
        const tr = []; let yp = yawOf(v), tStop = null, jump = 0;
        for (let i = 0; i * dt < 25 - 1e-9; i++) { const t = i * dt, tt = K(t + dt); neutral(h);
            if (seq === 'a') h.INPUT.forward = t < 0.5 - 1e-9 || t >= 1.0 - 1e-9;
            else if (seq === 'b') { h.INPUT.left = true; h.INPUT.forward = t < 0.6 - 1e-9 || t >= 1.4 - 1e-9; }
            else if (seq === 'c') { h.INPUT.forward = true; h.INPUT.backward = t >= 0.5 - 1e-9 && t < 1.5 - 1e-9; }
            else if (seq === 'd') h.INPUT.space = t >= 0.5 - 1e-9 && t < 1.0 - 1e-9; else h.INPUT.backward = true;
            frame(h, dt); const u = fwd(v), y1 = yawOf(v), hits = W.filter(w => w.raycastResult.hasHit).length, up = r4(upY(v));
            let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yp = y1; jump = Math.max(jump, Math.abs(d)); if (seq === 'e' && tStop == null && u <= 0.05) tStop = tt;
            tr.push([tt, r4(b.angularVelocity.y, 5), r4(u * 3.6, 3), up, hits, r4(W[2].frictionSlip, 4), W[0].brake, W[2].brake]);
            if (seq === 'a' || seq === 'c' || seq === 'd' ? tt >= 2.0 - 1e-9 : seq === 'b' ? tt >= 2.4 - 1e-9 : tStop != null && tt >= tStop + 1.5 - 1e-9) break; }
        const ws = tr.map(p => p[1]), upMin = Math.min(...tr.map(p => p[3])), hMin = Math.min(...tr.map(p => p[4])), mm = h.mm.mismatch;
        q6.push({ part: 'Q6', archetype: id, dt: K(dt), kmh, seq, peak_w: r4(Math.max(...ws.map(Math.abs)), 5), rms_w: r4(Math.sqrt(ws.reduce((s, w) => s + w * w, 0) / ws.length), 5),
            up_min: upMin, contact_min: hMin, max_heading_jump: r4(jump), flip: upMin < 0 || (hMin === 0 && jump > 3), t_stop: tStop, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr), trace: TRACES ? tr : undefined });
        drop(h, v);
    }
    done('q2_slope', q2); done('q3_coast', q3); done('q4_corner', q4); done('q5_orient', q5); done('q6_trans', q6);
}
await collateral();

// S0d driven straight stops (all 6 archetypes x 3 dt x 4 speeds x 3 seeds = 216 rows)
{
    const out = [];
    for (const a of ARCH) for (const dt of DTS) for (const [sl, kmh] of [['60', 60], ['100', 100], ['140', 140], ['top', TOP[a.id]]]) for (const [si, seed] of SEEDS.entries()) {
        const h = hs[si], sc = slipCap(); neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), b = v.chassisBody, W = v.vehicle.wheelInfos; enter(h, v);
        for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        let tA = 0, reached = false; for (; tA < 60; tA += dt) { if (fwd(v) * 3.6 >= kmh - 0.5) { reached = true; break; } neutral(h); h.INPUT.forward = true; frame(h, dt); }
        if (reached) for (let i = 0; i < Math.round(0.5 / dt); i++) { neutral(h); h.INPUT.forward = fwd(v) * 3.6 < kmh; frame(h, dt); }
        const v0 = r4(fwd(v) * 3.6, 2), z0 = b.position.z, tr = []; let yp = yawOf(v), tStop = null, dStop = null;
        for (let i = 0; i * dt < 25 - 1e-9; i++) {
            const t = i * dt, tt = K(t + dt); neutral(h); h.INPUT.backward = true; frame(h, dt); sc.rec(W, fwd(v));
            const f = b.quaternion.vmult(new h.CANNON.Vec3(0, 0, 1)), r = b.quaternion.vmult(new h.CANNON.Vec3(1, 0, 0)), y1 = yawOf(v), u = r4(fwd(v), 3), dz = r4(b.position.z - z0, 2);
            let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yp = y1; if (tStop == null && u <= 0.05) { tStop = tt; dStop = dz; }
            tr.push([tt, r4(upY(v)), r4(Math.asin(clp(f.y))), r4(Math.asin(clp(r.y))), W.filter(w => w.raycastResult.hasHit).length, r4(d), u, dz, r4(W[0].brake, 2), r4(W[2].brake, 2)]);
            if (tStop != null && tt >= tStop + 0.5 - 1e-9) break;
        }
        const upMin = Math.min(...tr.map(p => p[1])), hMin = Math.min(...tr.map(p => p[4])), jump = Math.max(...tr.map(p => Math.abs(p[5]))), pitch = Math.max(...tr.map(p => Math.abs(p[2]))), mm = h.mm.mismatch;
        out.push({ part: 'S0D', archetype: a.id, dt: K(dt), speed: sl, kmh, seed, reached, t_app: r4(tA, 3), v0_kmh: v0, cls: !reached ? 'NOT_REACHED' : upMin < 0 || (hMin === 0 && jump > 3) ? 'FLIP' : hMin < 4 || pitch >= PITCH_UP ? 'PITCH_UP' : 'STABLE',
            up_min: upMin, contact_min: hMin, max_heading_jump: jump, max_pitch: pitch, max_roll: Math.max(...tr.map(p => Math.abs(p[3]))), stop_t: tStop, stop_d: dStop, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr),
            slip: sc.sum(), trace: TRACES && seed === 1 ? tr : undefined, slip_tr: TRACES && seed === 1 && a.id === 'MONSTER' ? sc.arr : undefined });
        drop(h, v);
    }
    done('s0d_driven', out);
}

// Command-trace suite (branch_unit + driving_trace, Spec §4.4) + rejected SCALE_075 negative control (§4.8)
if (!BASE_SHA) {
    const h = hs[0], cases = [];
    const snap = (v, inp, dt, tCum, uExact = null) => {
        const W = v.vehicle.wheelInfos; h.STATE.time += dt;
        if (uExact != null) { v.chassisBody.quaternion.set(0, 0, 0, 1); v.chassisBody.velocity.set(0, 0, uExact); }
        h.physicsWorld.step(1 / 60, dt, 3); if (uExact != null) { v.chassisBody.quaternion.set(0, 0, 0, 1); v.chassisBody.velocity.set(0, 0, uExact); }
        const uPre = fwd(v); v.update(dt);
        return { dt: K(dt), t_cum: r4(tCum, 5), gas: !!inp.forward, brk: !!inp.backward, hb: !!inp.space, u_pre: uExact ?? uPre,
            brakes: W.map(w => w.brake), slip: [W[2].frictionSlip, W[3].frictionSlip], eng: W[0].engineForce, owned: !!v._a2RearGripOwned, rampT: v._rampT, hasRampProp: '_rampT' in v };
    };
    const mk = (id, dt, u0 = 28) => { neutral(h); const v = car(h, AR(id)); enter(h, v); for (let i = 0; i < 60; i++) frame(h, 1 / 60);
        v.chassisBody.quaternion.set(0, 0, 0, 1); v.chassisBody.velocity.set(0, 0, u0); v.chassisBody.angularVelocity.set(0, 0, 0); return v; };
    const runSeq = (name, kind, arch, steps) => {
        const v = mk(arch, steps[0][0], steps[0][3] ?? 28), rows = []; let tc = 0;
        for (const [dt, inp, uEx] of steps) { neutral(h); Object.assign(h.INPUT, inp); tc += dt; rows.push(snap(v, inp, dt, tc, uEx)); }
        cases.push({ name, kind, archetype: arch, hasRampEnd: '_rampT' in v, rows }); drop(h, v);
    };
    for (const dt of DTS) {
        const nSat = Math.ceil(0.30 / dt);
        runSeq('ramp_full_' + K(dt), 'branch_unit', 'MONSTER', Array.from({ length: nSat + 4 }, () => [dt, { backward: true }]));
        runSeq('rel_mid_' + K(dt), 'branch_unit', 'MONSTER', [[dt, { backward: true }], [dt, { backward: true }], [dt, { backward: true }], [dt, {}], [dt, { backward: true }], [dt, { backward: true }]]);
        runSeq('rel_sat_' + K(dt), 'branch_unit', 'MONSTER', [...Array.from({ length: nSat + 1 }, () => [dt, { backward: true }]), [dt, {}], [dt, { backward: true }], [dt, { backward: true }]]);
        runSeq('gas_int_' + K(dt), 'branch_unit', 'MONSTER', [[dt, { backward: true }], [dt, { backward: true }], [dt, { backward: true }], [dt, { forward: true, backward: true }], [dt, { forward: true }, -3.0], [dt, { backward: true }], [dt, { backward: true }]]);
        runSeq('hb_int_' + K(dt), 'branch_unit', 'MONSTER', [[dt, { backward: true }], [dt, { backward: true }], [dt, { backward: true }], [dt, { space: true, backward: true }], [dt, { space: true, forward: true }], [dt, { backward: true }], [dt, { backward: true }]]);
        runSeq('bounds_' + K(dt), 'branch_unit', 'MONSTER', [[dt, { backward: true }, 2.01], [dt, { backward: true }, 2.0], [dt, { backward: true }, 1.99], [dt, { backward: true }, -5.0], [dt, { backward: true }, -25], [dt, { backward: true }, 2.5], [dt, { forward: true }, 70], [dt, { forward: true }, -1.5], [dt, { forward: true }, -1.51], [dt, { backward: true }, 10]]);
        runSeq('non_mon_' + K(dt), 'branch_unit', 'SUPER_ferrari_default', [[dt, { backward: true }], [dt, { backward: true }], [dt, {}], [dt, { forward: true }]]);
        runSeq('police_p_' + K(dt), 'branch_unit', 'POLICE_fordcop_player', [[dt, { backward: true }], [dt, {}], [dt, { space: true }]]);
    }
    runSeq('mixed_dt', 'branch_unit', 'MONSTER', [1 / 60, 0.05, 1 / 30, 0.05, 1 / 60, 0.05, 0.05, 0.05, 1 / 30].map(dt => [dt, { backward: true }]));
    { // multi-car isolation, non-player update, DRIFT score & on-foot parity
        const m1 = mk('MONSTER', 1 / 60), m2 = car(h, AR('MONSTER'), LANE.x + 15, LANE.z0), dt = 1 / 60; neutral(h); h.INPUT.backward = true;
        const s1 = snap(m1, h.INPUT, dt, dt), m2Before = [m2._rampT, m2.vehicle.wheelInfos[2].frictionSlip];
        h.STATE.mode = 'FOOT'; h.STATE.currentVehicle = null; m1.update(dt);
        const sAfterFoot = { rampT: m1._rampT, brk0: m1.vehicle.wheelInfos[0].brake };
        h.STATE.mode = 'CAR'; h.STATE.currentVehicle = m1; h.MISSION = { active: true, mode: 'DRIFT', score: 0 }; neutral(h); h.INPUT.space = true; h.INPUT.left = true;
        const sDr = snap(m1, h.INPUT, dt, dt * 2, 10), driftScore = h.MISSION.score; h.MISSION = { active: false, mode: 'RACE', score: 0 };
        cases.push({ name: 'isolation_and_drift', kind: 'branch_unit', archetype: 'MONSTER', s1, m2Before, m2After: [m2._rampT, m2.vehicle.wheelInfos[2].frictionSlip], sAfterFoot, sDr, driftScore, dt });
        drop(h, m1); drop(h, m2);
    }
    { // real driving_trace: accelerate MONSTER to 100 km/h then brake past standstill to reverse (no velocity overwrite)
        neutral(h); const v = car(h, AR('MONSTER')), rows = []; enter(h, v); for (let i = 0; i < 60; i++) frame(h, 1 / 60);
        for (let tA = 0; tA < 60 && fwd(v) * 3.6 < 99.5; tA += 1 / 60) { neutral(h); h.INPUT.forward = true; frame(h, 1 / 60); }
        let tc = 0; for (let i = 0; i < 160; i++) { neutral(h); h.INPUT.backward = true; tc += 1 / 60; rows.push(snap(v, h.INPUT, 1 / 60, tc)); }
        cases.push({ name: 'driving_monster_100', kind: 'driving_trace', archetype: 'MONSTER', rows }); drop(h, v);
    }
    done('cmd_trace', cases);
    const negHook = (v, hx) => { if (hx.INPUT.backward && fwd(v) > 2) for (let i = 0; i < 4; i++) v.vehicle.wheelInfos[i].brake = 75; };
    done('neg_scale075', [{ part: 'NEG_SCALE075', archetype: 'MONSTER', dt: 0.01667, speed: '140', case: 'dig_L', thr: 'brake', seed: 1,
        ...runX(h, AR('MONSTER'), 1 / 60, { cs: 'dig_L', thr: 'brake', kmh: 140, seed: 1, hook: negHook }) }]);
}
meta.runtime_s = (Date.now() - t0) / 1000;
fs.writeFileSync(`${OUT_DIR}/manifest.json`, JSON.stringify({ meta, files, log }, null, 1));
console.log('FILES', files.length, 'RUNTIME_S', meta.runtime_s);
console.log('RESULT: DONE');
