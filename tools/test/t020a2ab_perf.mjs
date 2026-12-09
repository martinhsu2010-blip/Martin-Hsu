// T-020A2a + T-020A2b matched perf & browser draw-call parity (Spec §4.8). Cap <= 60 lines.
import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import vm from 'node:vm'; import { performance } from 'node:perf_hooks';
import { harness, html as headHtml } from './traffic_harness.mjs';
const [, , BASE_SHA = 'ad9467d80e57b4a9e8231bbf2a56a29a30c8e190', OUT, DC_IN] = process.argv;
const PRESETS = ['PHONE_LOW', 'DESKTOP_HIGH', 'PHONE_MED', 'TABLET_MED'];
const baseHtml = execFileSync('git', ['show', BASE_SHA + ':index.html'], { encoding: 'utf8', maxBuffer: 6e6 });
const dc = JSON.parse(DC_IN ? fs.readFileSync(DC_IN, 'utf8') : execFileSync('python3', ['tools/test/t020a2ab_lifecycle.py', '--drawcalls', '--base', BASE_SHA], { encoding: 'utf8', maxBuffer: 4e6 }));
async function mkH(src, preset) {
    const h = await harness(src, preset, 1), a = src.indexOf('        const GEAR_RATIOS'); vm.runInContext(src.slice(a, src.indexOf('        // 車身姿態', a)), h);
    Object.assign(h, { INPUT: { forward: false, backward: false, left: false, right: false, space: false, shift: false, joyActive: false, joyX: 0, joyY: 0 }, AUDIO: { updateEngineSound() {}, playSFX() {} }, STUNT: { active: false }, MISSION: { active: false, mode: 'RACE', score: 0 }, claimReward: () => 0, showBanner() {} });
    h.STATE.upgradeLevel = 1; if (h.WORLD.vehicles[0]) h.WORLD.vehicles[0].flameGroup = new h.THREE.Group(); return h;
}
function stepRun(h) {
    const t = [], v0 = h.WORLD.vehicles[0];
    for (const v of h.WORLD.vehicles) { v.chassisBody.velocity.setZero(); v.chassisBody.angularVelocity.setZero(); for (let i = 0; i < 4; i++) { v.vehicle.applyEngineForce(0, i); v.vehicle.setBrake(v === v0 ? 0 : 35, i); } }
    if (v0) { v0.chassisBody.position.set(-60, 1, -300); v0.chassisBody.quaternion.set(0, 0, 0, 1); h.STATE.mode = 'CAR'; h.STATE.currentVehicle = v0; v0.isAI = false; }
    for (let i = 0; i < 200; i++) { h.physicsWorld.step(1 / 60, 1 / 60, 3); for (const v of h.WORLD.vehicles) v.update(1 / 60); }
    for (let i = 0; i < 1000; i++) { const s = performance.now(); h.physicsWorld.step(1 / 60, 1 / 60, 3); for (const v of h.WORLD.vehicles) v.update(1 / 60); t.push(performance.now() - s); }
    t.sort((a, b) => a - b); return { medianMs: +t[500].toFixed(4), p95Ms: +t[950].toFixed(4) };
}
function validate(rows) {
    const err = [];
    for (const r of rows) {
        if (!(r.medianRatio > 0 && r.medianRatio <= 1.10)) err.push(`${r.preset}: ratio ${r.medianRatio} > 1.10`);
        const d = r.drawCalls;
        if (!d?.base?.calls || !d?.head?.calls || d.base.content !== d.head.content) err.push(`${r.preset}: unmatched_inventory`);
        for (const k of ['calls', 'triangles', 'geometries', 'textures', 'meshes']) if (d?.base?.[k] !== d?.head?.[k]) err.push(`${r.preset}: ${k} ${d?.base?.[k]}!=${d?.head?.[k]}`);
    }
    return err;
}
const report = [];
for (const preset of PRESETS) {
    const bH = await mkH(baseHtml, preset), hH = await mkH(headHtml, preset), pairs = [];
    for (let r = 0; r < 5; r++) {
        const cur = r % 2 ? { head: stepRun(hH), base: stepRun(bH) } : { base: stepRun(bH), head: stepRun(hH) };
        cur.ratio = +(cur.head.medianMs / cur.base.medianMs).toFixed(4); pairs.push(cur);
    }
    const medianRatio = pairs.map(p => p.ratio).sort((a, b) => a - b)[2], d = dc.presets[preset], { calls, triangles, geometries, textures, meshes } = d.head;
    report.push({ preset, pairs, medianRatio, drawCalls: d }); console.log('PERF', preset, `medianRatio=${medianRatio}`, JSON.stringify({ calls, triangles, geometries, textures, meshes }));
}
const errs = validate(report), cl = x => JSON.parse(JSON.stringify(x));
const neg = {
    unmatched_inventory: (x => (x[0].drawCalls.head.content = 'X', validate(x).some(e => e.includes('unmatched'))))(cl(report)),
    ratio_gt_110: (x => (x[0].medianRatio = 1.15, validate(x).some(e => e.includes('ratio'))))(cl(report)),
    extra_draw_call: (x => (x[0].drawCalls.head.calls++, validate(x).some(e => e.includes('calls'))))(cl(report))
};
assert.ok(Object.values(neg).every(Boolean), 'perf neg ctrl failed: ' + JSON.stringify(neg));
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ base_sha: BASE_SHA, report, neg, errs }, null, 1));
console.log('NEG_CTRL', `${Object.values(neg).filter(Boolean).length}/${Object.keys(neg).length}`);
for (const e of errs) console.log('FAIL', e); console.log('RESULT:', errs.length ? 'FAIL' : 'PASS'); process.exit(errs.length ? 1 : 0);
