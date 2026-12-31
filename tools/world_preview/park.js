// T-060: Starlight Park of ?park=1 for island.js, built by the game's own jobs in their far form. A worker, as hill.js is one.
import { parkGround } from './park_ground.js';
const { park: L } = await parkGround(), P = await import('../../js/world2/park/plan.js'), { JOBS, CLASS } = await import('../../js/world2/park/jobs.js'), { createMotion } = await import('../../js/world2/park/motion.js'), { layout } = await import('../../js/world2/park/layout.js');
const run = g => { let r; while (!(r = g.next()).done); return r.value.value; }, plan = run(JOBS.plan({})), pos = [], cs = []; let c = [1, 1, 1];
const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, col = (hex, k = 1) => { c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => lin(v) * k); };
const tri = (...T) => { for (const p of T) { pos.push(p[0], p[1], p[2]); cs.push(c[0], c[1], c[2]); } }, quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); };
// Ground: lawns, a tint for each land, paving, roads, rails, water.
const LAWN = [0x6fae4a, 0x7ab552, 0x79a65a, 0x86b765, 0xb09a5e, 0x84b080], PAVE = [0xe6d6b4, 0xdcbfe0, 0xa8aab2, 0xe9dcb8, 0xb58e5e, 0xd3dfe8], S = 4;
for (let x = P.BOX[0]; x < P.BOX[2]; x += S) for (let z = P.BOX[1]; z < P.BOX[3]; z += S) {
    const u = x + S / 2, v = z + S / 2; if (!P.inRing(P.REGION, u, v)) continue; const wet = P.offWater(u, v) < 0, land = P.landAt(u, v), path = P.off(u, v, 'path') < 0.5, road = P.off(u, v, 'road') < 0.5, kart = P.off(u, v, 'kart') < 0.5, rail = P.off(u, v, 'rail') < 0;
    wet ? col(0x3f9fc4) : road ? col(0x3a3c42) : path ? col(PAVE[land]) : kart ? col(0x4a4c55) : rail ? col(0x7a6450) : col(LAWN[land], 0.92 + 0.08 * ((x + z) / S & 1));
    const lift = wet ? 1.6 : road || path || kart || rail ? 1.1 : 0.7; quad(...[[x, z], [x, z + S], [x + S, z + S], [x + S, z]].map(([a, b]) => [a, L.groundAt(a, b) + lift, b]));
}
// Rides, houses and things, and the cars where they start.
const add = (b, at = p => p) => { const f = new Float32Array(b.data, 0, b.n * 8), u = new Uint8Array(b.data, 0, b.n * 32), s = new Int8Array(b.data, 0, b.n * 32), I = new Uint32Array(b.data, b.n * 32, b.m); for (let k = 0; k < b.m; k += 3) { const o = I[k] * 32, light = 0.74 + 0.2 * s[o + 13] / 127 + 0.12 * s[o + 12] / 127 - 0.08 * s[o + 14] / 127, sign = u[o + 28] === 8; c = [0, 1, 2].map(e => sign ? [0.05, 0.06, 0.16][e] : lin(u[o + 16 + e]) * light); tri(...[0, 1, 2].map(e => { const i = I[k + e]; return at([f[i * 8], f[i * 8 + 1] + 0.7, f[i * 8 + 2]], u[i * 32 + 30] + 256 * u[i * 32 + 31]); })); } };
const n = plan.boxes.length / 7; for (let i = 0; i < n; i++) { const k = plan.boxes[i * 7 + 6]; if (k === CLASS.RIDE || k === CLASS.THINGS) add(run(JOBS.part({ i, lod: 2 }))); }
const motion = createMotion(layout().spins), M = motion.M; motion.parade.step(0.02, true, [], true); motion.update(40); motion.list.forEach((r, i) => add(run(JOBS.model({ i, lod: 2 })), (p, b) => { const k = b * 12; return [0, 1, 2].map(e => M[k + e * 4] * p[0] + M[k + e * 4 + 1] * p[1] + M[k + e * 4 + 2] * p[2] + M[k + e * 4 + 3]); }));
// Every tree, as a cone or a ball of leaves.
const TREES = layout().trees, HUE = [0x3f7d2c, 0x55852f, 0xf0a3c0, 0xb4ac3a, 0xa9c0a6]; for (const [x, y, z, form, size, , tint, h] of TREES) { const pine = form < 3 || form === 6 || form === 7, r = (pine ? 3 : 4.6) * size, t = (pine ? 15 : 9.5) * size; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, b = (k + 1) / 5 * 6.283; col(pine ? 0x24482c : HUE[tint] ?? 0x3f7d2c, 0.75 + 0.25 * Math.max(0, Math.cos(a - 2)) + 0.1 * h); tri([x + r * Math.cos(a), y + t * 0.3, z + r * Math.sin(a)], [x, y + t, z], [x + r * Math.cos(b), y + t * 0.3, z + r * Math.sin(b)]); } }
const A = new Float32Array(pos), C = new Float32Array(cs); postMessage({ pos: A, cs: C, items: plan.counts.items, trees: TREES.length }, [A.buffer, C.buffer]);
