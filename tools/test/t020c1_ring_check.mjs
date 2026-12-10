// node tools/test/t020c1_ring_check.mjs [--base <commit>] — T-020C1 S1 ring lookahead (D-221).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { harness, html, root, THREE } from './traffic_harness.mjs';
const bi = process.argv.indexOf('--base'), baseRef = bi < 0 ? 'origin/main' : process.argv[bi + 1];
const baseSrc = execFileSync('git', ['show', baseRef + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
const A = await harness(html, 'DESKTOP_ULTRA'), B = await harness(baseSrc, 'DESKTOP_ULTRA');
const routes = A.ROAD_NET.routes, fail = [];
const tags = {}; routes.forEach((r, i) => { if (r.surface === 'ring') tags['R' + i] = 'ring'; else assert.ok(!r.surface || r.surface === 'suburb', 'R' + i); });
assert.deepEqual(tags, { R5: 'ring', R6: 'ring' });
assert.equal(routes.length, 11);
assert.equal(html.split('for (; k < 16; k++)').length - 1, 1); // guard 16 is part of the frozen hunk
assert.equal(html.split('if (k < 16) tgt = route[(best + k) % n];').length - 1, 1);
for (const t of ["if (route.surface === 'ring' && !tightTurn) {", 'if (want < c + sg * 0.5) break;']) assert.equal(html.split(t).length - 1, 1, t);
const g = html.indexOf("if (route.surface === 'ring' && !tightTurn) {");
assert.ok(!html.slice(g, html.indexOf('const curH', g)).includes('throw'), 'hunk must not throw');
for (const r of routes) for (const p of r) assert.ok([p.x, p.z, p.tx, p.tz].every(Number.isFinite), 'finite route sample');
const drive = (h, ri, i, v) => {
    const car = h.ordinary()[0], r = routes[ri], p = r[i];
    car.placeOnRoute(ri, i); car.trafficRecovery = false;
    car.chassisBody.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(p.tx, p.tz) + 0.15);
    car.chassisGroup.quaternion.copy(car.chassisBody.quaternion);
    car.updateRouteAI(1 / 60, v);
    const w = car.vehicle.wheelInfos;
    return { car, st: [w[0].steering, w[1].steering], out: JSON.stringify([car.routeIdx, w.map(x => [x.engineForce, x.brake]), car.stuckTime, car.trafficRecovery]) };
};
let n = 0, ringN = 0, diffN = 0;
for (let ri = 0; ri < routes.length; ri++) {
    const r = routes[ri], ring = r.surface === 'ring';
    for (let i = 0; i < r.length; i++) for (const v of [0, 5, 10, 15, 20, 25, 30, -5, -20, -30]) {
        const a = drive(A, ri, i, v), b = drive(B, ri, i, v); n++;
        const best = a.car.routeIdx, tight = r[best].tightTurn;
        if (!ring || tight) { if (a.out !== b.out || a.st + '' !== b.st + '') fail.push(`parity R${ri}:${i} v${v}`); continue; }
        ringN++; if (a.out !== b.out) fail.push(`ring non-steering R${ri}:${i} v${v}`); if (a.st + '' !== b.st + '') diffN++;
        const sp = Math.abs(v), want = 7 + sp * 0.55; let c = 0, k = 0;
        for (; k < 16; k++) { const s = r[(best + k) % r.length], e = r[(best + k + 1) % r.length]; const sg = Math.hypot(e.x - s.x, e.z - s.z); if (want < c + sg * 0.5) break; c += sg; }
        if (k >= 16) { fail.push(`fallback R${ri}:${i} v${v}`); continue; }
        const t = r[(best + k) % r.length], p = a.car.chassisBody.position;
        let d = Math.atan2(t.x - p.x, t.z - p.z) - a.car.getForwardHeading();
        while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const st = Math.max(-0.5, Math.min(0.5, d * 1.25));
        const w = a.car.vehicle.wheelInfos; if (w[0].steering !== st || w[1].steering !== st) fail.push(`ring steer R${ri}:${i} v${v}`);
    }
    if (ring) for (let i = 0; i < r.length; i++) for (let v = 0; v <= 30; v++) {
        const want = 7 + v * 0.55; let c = 0, k = 0;
        for (; k < 16; k++) { const sg = Math.hypot(r[(i + k + 1) % r.length].x - r[(i + k) % r.length].x, r[(i + k + 1) % r.length].z - r[(i + k) % r.length].z); if (want < c + sg * 0.5) break; c += sg; }
        if (k >= 16) fail.push(`guard R${ri}:${i} v${v}`);
    }
}
if (diffN < 1000) fail.push(`vacuous: only ${diffN} ring steering states differ from BASE`);
for (const f of fail.slice(0, 10)) console.log('FAIL', f);
console.log(`RESULT: ${fail.length ? 'FAIL' : 'PASS'} (base ${baseRef}; ${n} states, ${ringN} ring steering checks, ${diffN} differ from base, ${fail.length} failures)`);
process.exit(fail.length ? 1 : 0);
