// T-020A2-S0d MONSTER straight-braking pitch-over diagnosis (D-186, S0d addendum v1.0). Test-only, runtime 0.
// Headless component run on unchanged traffic_harness (real player branch + Cannon world). Variants DIAGNOSTIC, never BASE.
// Usage: node tools/test/t020a2_s0d_profiles.mjs <outDir> [--traces]. Run proc1..3 sequentially, NEVER in parallel.
import assert from 'node:assert/strict'; import crypto from 'node:crypto'; import fs from 'node:fs'; import vm from 'node:vm'; import zlib from 'node:zlib';
import { harness, html } from './traffic_harness.mjs';

const OUT_DIR = process.argv[2], TRACES = process.argv.includes('--traces');
const S0 = new URL('./t020a2_s0_results/proc1/', import.meta.url), S0B = new URL('./t020a2_s0b_results/proc1/', import.meta.url), S0C = new URL('./t020a2_s0c_results/proc1/', import.meta.url);
assert.ok(OUT_DIR, 'usage: <outDir> [--traces]');
// ---- BEGIN copied helpers from t020a2_s0b_collateral.mjs / t020a2_s0c_profiles.mjs ----
const LAYOUTS = JSON.parse(fs.readFileSync(new URL('./t020a1_s0_results/lc_check.json', import.meta.url), 'utf8')).layouts;
const TOP = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('p0_replication.json', S0), 'utf8')).top_speed.map(t => [t.archetype, Math.floor(t.max_kmh)]));
const DTS = [1 / 60, 1 / 30, 0.05], SEEDS = [1, 2, 3], LANE = { x: 1500, z0: -2350 }, PITCH_UP = 0.1;
const ARCH = [
    { id: 'SUPER_ferrari_default', cfg: { archetype: 'SUPER' } }, { id: 'MUSCLE', cfg: { archetype: 'MUSCLE' } }, { id: 'MONSTER', cfg: { archetype: 'MONSTER' } },
    { id: 'POLICE_fordcop_player', cfg: { archetype: 'POLICE', model: 'fordcop' } }, { id: 'SUPER_porsche911', cfg: { archetype: 'SUPER', model: 'porsche911' } },
    { id: 'SUPER_lexuslc500', cfg: { archetype: 'SUPER', model: 'lexuslc500' } }
];
const neutral = h => { h.INPUT = { forward: false, backward: false, left: false, right: false, space: false, shift: false, joyActive: false, joyX: 0, joyY: 0 }; };
function car(h, arch) {
    const v = new h.Vehicle({ name: arch.id, ...arch.cfg, x: LANE.x, z: LANE.z0, heading: 0 }), L = arch.cfg.model && LAYOUTS[arch.cfg.model];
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
    const h = await harness(html, 'DESKTOP_HIGH', seed), a = html.indexOf('        const GEAR_RATIOS'), b = html.indexOf('        // 車身姿態', a);
    vm.runInContext(html.slice(a, b), h);
    for (const v of h.WORLD.vehicles) v.vehicle.removeFromWorld(h.physicsWorld);
    h.WORLD.vehicles.length = 0; h.STATE.upgradeLevel = 1; h.STATE.wantedStars = 0;
    Object.assign(h, { AUDIO: { updateEngineSound() {}, playSFX() {} }, STUNT: { active: false }, MISSION: { active: false }, claimReward: () => 0, showBanner() {} });
    const W = h.physicsWorld, step = W.step.bind(W), inner = W.internalStep.bind(W); let n = 0; W.internalStep = d => { n++; return inner(d); };
    h.mm = { frames: 0, mismatch: 0 };
    W.step = (d, since, max) => { let acc = W.accumulator + since, ideal = 0; while (acc >= d && ideal < max) { acc -= d; ideal++; }
        const n0 = n; step(d, since, max); h.mm.frames++; if (n - n0 < ideal) h.mm.mismatch++; };
    h.ground = W.bodies.find(b => (b.updateAABB(), b.mass === 0 && b.aabb.lowerBound.x < LANE.x && b.aabb.upperBound.x > LANE.x && b.aabb.lowerBound.z < LANE.z0 && b.aabb.upperBound.y <= 0));
    assert.ok(h.ground, 'ground body not found'); return h;
}
const r4 = (x, n = 4) => x == null ? null : +x.toFixed(n), K = x => +x.toFixed(5), clp = x => Math.max(-1, Math.min(1, x));
const upY = v => v.chassisBody.quaternion.vmult(new v.chassisBody.velocity.constructor(0, 1, 0)).y;
const sha = s => crypto.createHash('sha1').update(JSON.stringify(s)).digest('hex').slice(0, 16);
function write(name, obj) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const put = (f, o) => { const gz = zlib.gzipSync(Buffer.from(JSON.stringify(o))); return gz.length < 850000 ? (fs.writeFileSync(`${OUT_DIR}/${f}.json.gz`, gz), [`${f}.json.gz`]) : [null, gz.length]; };
    const [one, gzLen] = put(name, obj); if (one) return [one];
    for (let n = Math.max(2, Math.ceil(gzLen / 550000)); ; n = Math.ceil(n * 1.5)) {
        const per = Math.ceil(obj.rows.length / n), bufs = [], names = []; let ok = true;
        for (let k = 0; k < n; k++) { const f = `${name}_${k + 1}.json.gz`, gz = zlib.gzipSync(Buffer.from(JSON.stringify({ ...obj, rows: obj.rows.slice(k * per, (k + 1) * per), chunk: [k + 1, n] })));
            if (gz.length >= 850000) { ok = false; break; } bufs.push([f, gz]); names.push(f); }
        if (ok) { for (const [f, gz] of bufs) fs.writeFileSync(`${OUT_DIR}/${f}`, gz); return names; }
    }
}
// ---- END copied helpers ----
const AR = id => ARCH.find(a => a.id === id), VARS = ['V_BASE', 'V_SCALE_050', 'V_SCALE_075', 'V_FRONT_ONLY', 'V_REAR_ONLY', 'V_RAMP_015', 'V_RAMP_030'];
const ALL_B = (W, x) => W[0].brake === x && W[1].brake === x && W[2].brake === x && W[3].brake === x;
function applyV(V, v, h, dt) {
    const W = v.vehicle.wheelInfos;
    if (V === 'V_BASE' || !(h.STATE.mode === 'CAR' && h.STATE.currentVehicle === v) || W[2].frictionSlip !== 3.1 || W[3].frictionSlip !== 3.1 || !ALL_B(W, 100)) { v._bt = 0; return; }
    v._bt = (v._bt || 0) + dt;
    if (V === 'V_SCALE_050') for (let i = 0; i < 4; i++) W[i].brake = 50;
    else if (V === 'V_SCALE_075') for (let i = 0; i < 4; i++) W[i].brake = 75;
    else if (V === 'V_FRONT_ONLY') { W[0].brake = W[1].brake = 200; W[2].brake = W[3].brake = 0; }
    else if (V === 'V_REAR_ONLY') { W[0].brake = W[1].brake = 0; W[2].brake = W[3].brake = 200; }
    else { const f = Math.min(1, v._bt / (V === 'V_RAMP_015' ? 0.15 : 0.30)); for (let i = 0; i < 4; i++) W[i].brake = 100 * f; }
}
const files = [], log = [], t0 = Date.now();
const meta = { task: 'T-020A2-S0d', index_sha256: crypto.createHash('sha256').update(html).digest('hex'), cache: /const CACHE = '([^']+)'/.exec(fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8'))[1],
    node: process.version, headless: true, seeds: SEEDS, traces: TRACES, pitch_up_rad: PITCH_UP, started: new Date().toISOString(), label: 'variants DIAGNOSTIC, never BASE' };
assert.equal(meta.index_sha256, 'd1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082', 'BASE hash differs: STOP');
assert.equal(meta.cache, 'vh-2026-12-02-02', 'CACHE differs: STOP');
const ldQ5 = (dir, gz) => { const m = JSON.parse(fs.readFileSync(new URL('manifest.json', dir), 'utf8')); return m.files.filter(f => f.startsWith('q5')).flatMap(f =>
    JSON.parse(gz ? zlib.gunzipSync(fs.readFileSync(new URL(f, dir))).toString() : fs.readFileSync(new URL(f + '.json', dir), 'utf8')).rows || []); };
const done = (name, rows, extra = {}) => { files.push(...write(name, { meta: { ...meta, part: name }, ...extra, rows })); log.push(`${name} rows ${rows.length} t=${(Date.now() - t0) / 1000}s`); console.log(log.at(-1)); };
// R0 parity: V_BASE imposed-speed MONSTER Q5 rows digest-equal to merged S0b & S0c. Mismatch = STOP.
async function runR0() {
    const s0c = new Map(ldQ5(S0C, true).filter(r => r.archetype === 'MONSTER' && r.V === 'V_BASE' && r.case === 'straight_stop').map(r => [`${r.dt}|${r.speed}`, r]));
    const s0b = new Map(ldQ5(S0B, false).filter(r => r.archetype === 'MONSTER' && r.case === 'straight_stop').map(r => [`${r.dt}|${r.speed}`, r]));
    const h = await world2(1), rows = [];
    for (const dt of DTS) for (const [sl, kmh] of [['100', 100], ['140', 140], ['top', TOP.MONSTER]]) {
        neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, AR('MONSTER')), b = v.chassisBody, W = v.vehicle.wheelInfos; enter(h, v);
        for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
        b.velocity.set(0, 0, kmh / 3.6); b.angularVelocity.set(0, 0, 0); v.steerSmooth = 0;
        const z0 = b.position.z, trC = [], trB = []; let yp = yawOf(v), tStop = null, tStopB = null, doneC = false, doneB = false;
        for (let i = 0; i * dt < 25 - 1e-9; i++) {
            const t = i * dt, tt = K(t + dt); neutral(h); h.INPUT.backward = true; frame(h, dt);
            const f = b.quaternion.vmult(new h.CANNON.Vec3(0, 0, 1)), r = b.quaternion.vmult(new h.CANNON.Vec3(1, 0, 0)), y1 = yawOf(v), u = r4(fwd(v), 3), dz = r4(b.position.z - z0, 2);
            let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yp = y1;
            if (tStop == null && u <= 0.05) tStop = tt;
            if (!doneC) { trC.push([tt, r4(upY(v)), r4(Math.asin(clp(f.y))), r4(Math.asin(clp(r.y))), W.filter(w => w.raycastResult.hasHit).length, r4(d), u, dz]); if (tStop != null && tt >= tStop + 0.5 - 1e-9) doneC = true; }
            if (!doneB) { trB.push([tt, r4(upY(v)), r4(Math.asin(f.y)), r4(Math.asin(r.y)), W.filter(w => w.raycastResult.hasHit).length, r4(d), u]); if ((tStopB ??= fwd(v) <= 0.05 ? t : null) != null && t > tStopB + 0.5) doneB = true; }
            if (doneC && doneB) break;
        }
        const upMin = Math.min(...trC.map(p => p[1])), hMin = Math.min(...trC.map(p => p[4])), jump = Math.max(...trC.map(p => Math.abs(p[5]))), pitch = Math.max(...trC.map(p => Math.abs(p[2])));
        const cls = upMin < 0 || (hMin === 0 && jump > 3) ? 'FLIP' : hMin < 4 || pitch >= PITCH_UP ? 'PITCH_UP' : 'STABLE';
        const k = `${K(dt)}|${sl}`, refC = s0c.get(k), refB = s0b.get(k), dgC = sha(trC), dgB = sha(trB), dgBRef = sha(refB.trace);
        rows.push({ k, cls, s0c_cls: refC.cls, s0b_cls: refB.cls, dgC, s0c_dg: refC.dg, s0c_eq: dgC === refC.dg, dgB, s0b_dg: dgBRef, s0b_eq: dgB === dgBRef, mm: h.mm.mismatch });
        drop(h, v);
    }
    const summary = { rows: rows.length, s0c_dg_eq: rows.filter(r => r.s0c_eq).length, s0b_dg_eq: rows.filter(r => r.s0b_eq).length, cls_eq: rows.filter(r => r.cls === r.s0c_cls && r.cls === r.s0b_cls).length };
    summary.ok = summary.rows === 9 && summary.s0c_dg_eq === 9 && summary.s0b_dg_eq === 9 && summary.cls_eq === 9;
    files.push(...write('r0_gate', { meta: { ...meta, part: 'R0' }, summary, rows }));
    log.push('R0 ' + JSON.stringify(summary)); console.log(log.at(-1));
    if (!summary.ok) { console.log('RESULT: STOP (R0 parity failed)'); process.exit(2); }
}
function runDriven(h, a, dt, sl, kmh, V, seed, part) {
    neutral(h); h.mm.frames = h.mm.mismatch = 0; const v = car(h, a), b = v.chassisBody, W = v.vehicle.wheelInfos; v._bt = 0; enter(h, v);
    for (let i = Math.round(1 / dt); i > 0; i--) frame(h, dt);
    let tA = 0, reached = false;
    for (; tA < 60; tA += dt) { if (fwd(v) * 3.6 >= kmh - 0.5) { reached = true; break; } neutral(h); h.INPUT.forward = true; frame(h, dt); applyV(V, v, h, dt); }
    if (reached) for (let i = 0; i < Math.round(0.5 / dt); i++) { neutral(h); h.INPUT.forward = fwd(v) * 3.6 < kmh; frame(h, dt); applyV(V, v, h, dt); }
    const v0 = r4(fwd(v) * 3.6, 2), z0 = b.position.z, tr = []; let yp = yawOf(v), tStop = null, dStop = null;
    for (let i = 0; i * dt < 25 - 1e-9; i++) {
        const t = i * dt, tt = K(t + dt); neutral(h); h.INPUT.backward = true; frame(h, dt); applyV(V, v, h, dt);
        const f = b.quaternion.vmult(new h.CANNON.Vec3(0, 0, 1)), r = b.quaternion.vmult(new h.CANNON.Vec3(1, 0, 0)), y1 = yawOf(v), u = r4(fwd(v), 3), dz = r4(b.position.z - z0, 2);
        let d = y1 - yp; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); yp = y1;
        if (tStop == null && u <= 0.05) { tStop = tt; dStop = dz; }
        tr.push([tt, r4(upY(v)), r4(Math.asin(clp(f.y))), r4(Math.asin(clp(r.y))), W.filter(w => w.raycastResult.hasHit).length, r4(d), u, dz, r4(W[0].brake, 2), r4(W[2].brake, 2)]);
        if (tStop != null && tt >= tStop + 0.5 - 1e-9) break;
    }
    const upMin = Math.min(...tr.map(p => p[1])), hMin = Math.min(...tr.map(p => p[4])), jump = Math.max(...tr.map(p => Math.abs(p[5]))), pitch = Math.max(...tr.map(p => Math.abs(p[2]))), mm = h.mm.mismatch;
    const cls = !reached ? 'NOT_REACHED' : upMin < 0 || (hMin === 0 && jump > 3) ? 'FLIP' : hMin < 4 || pitch >= PITCH_UP ? 'PITCH_UP' : 'STABLE';
    drop(h, v);
    return { part, archetype: a.id, dt: K(dt), speed: sl, kmh, V, seed, reached, t_app: r4(tA, 3), v0_kmh: v0, cls, up_min: upMin, contact_min: hMin, max_heading_jump: jump,
        max_pitch: pitch, max_roll: Math.max(...tr.map(p => Math.abs(p[3]))), stop_t: tStop, stop_d: dStop, mm, step_status: mm ? 'STEP_MISMATCH' : 'OK', dg: sha(tr), trace: TRACES && seed === 1 ? tr : undefined };
}
await runR0();
const spd = a => [['60', 60], ['100', 100], ['140', 140], ['top', TOP[a.id]]];
const hs1 = await Promise.all(SEEDS.map(world2)), r1 = [];
for (const a of ARCH) for (const dt of DTS) for (const [sl, kmh] of spd(a)) for (const [si, seed] of SEEDS.entries()) r1.push(runDriven(hs1[si], a, dt, sl, kmh, 'V_BASE', seed, 'R1'));
done('r1_base', r1);
const r2Ids = [...new Set(['MONSTER', 'SUPER_ferrari_default', 'MUSCLE', ...r1.filter(r => r.cls === 'FLIP').map(r => r.archetype)])];
const hs2 = await Promise.all(SEEDS.map(world2)), r2 = [];
for (const id of r2Ids) for (const dt of DTS) for (const [sl, kmh] of spd(AR(id))) for (const V of VARS) for (const [si, seed] of SEEDS.entries()) r2.push(runDriven(hs2[si], AR(id), dt, sl, kmh, V, seed, 'R2'));
done('r2_variants', r2, { r2_archetypes: r2Ids });
meta.runtime_s = (Date.now() - t0) / 1000;
fs.writeFileSync(`${OUT_DIR}/manifest.json`, JSON.stringify({ meta, files, log, r2_archetypes: r2Ids }, null, 1));
console.log('FILES', files.length, 'RUNTIME_S', meta.runtime_s);
console.log('RESULT: DONE (R0 reproduced; R1-R2 written)');
