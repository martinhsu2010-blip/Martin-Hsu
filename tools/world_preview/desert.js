// T-059 stage A: the northwest desert for island.js, from the game's own plan and in its coarse form. A worker: its ground
// takes seconds, and the switch __DESERT must not reach the west coast of the page.
import { desertGround } from './desert_ground.js';

// Stage B (?places=1): the yards of the places in the ground, and everything that stands there in its coarse form.
globalThis.__PLACES = true; await import('../../js/world2/desert/places/plan.js'); await import('../../js/world2/desert/places/yards.js');
const { desert: L } = await desertGround(), at = n => import(`../../js/world2/desert/${n}.js`), [J, R, D] = await Promise.all([at('jobs'), at('rock'), at('plan')]);
const run = g => { let r; while (!(r = g.next()).done); return r.value.value; }, pieces = run(J.JOBS.pieces({ ids: Array.from({ length: J.PIECES }, (_, i) => i), lod: 2 }));
const beds = R.bedTable(), n4 = beds.length / 4, bed = y => { const i = ((Math.floor(y / R.BEDS_M * n4) % n4) + n4) % n4 * 4; return [beds[i], beds[i + 1], beds[i + 2]]; }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const pos = [], cs = []; const SAND = [0.60, 0.385, 0.185], GREEN = [0.27, 0.39, 0.16], SALT = [0.72, 0.68, 0.61], TAR = [0.045, 0.045, 0.05];
for (const v of pieces) {
    if (!v.n) continue; const f = new Float32Array(v.data, 0, v.n * 8), b = new Uint8Array(v.data, 0, v.n * 32), s = new Int8Array(v.data, 0, v.n * 32), I = new Uint32Array(v.data, v.n * 32, v.m);
    for (let k = 0; k < I.length; k += 3) for (let e = 0; e < 3; e++) {
        const o = I[k + e], kind = b[o * 32 + 28], t = [0, 1, 2].map(c => b[o * 32 + 16 + c] / 255), light = 0.74 + 0.24 * s[o * 32 + 13] / 127 + 0.12 * s[o * 32 + 12] / 127, y = f[o * 8 + 1];
        const c = kind === 0 ? mix(bed(y), SAND, b[o * 32 + 29] / 255 * 0.7) : kind === 1 ? mix(mix(GREEN, SAND, t[0]), SALT, t[1]) : kind === 2 ? TAR : kind === 4 ? [0.05, 0.16, 0.08] : t.map(v => v ** 2.2);
        pos.push(f[o * 8], y + (kind === 2 ? 0.5 : kind === 1 ? L.oldAt(f[o * 8], f[o * 8 + 2]) < 3 ? -1.5 : 0.2 : 0.3), f[o * 8 + 2]); cs.push(...c.map(v => v * light));
    }
}
const P = await at('places/jobs'), things = [], tones = []; let count = 0; for (const it of P.items()) {
    count++; for (const K of P.draw(it, it.yard ? 1 : 0)) for (let k = 0; k < K.n; k++) { const o = K.i[k], light = 0.82 + 0.18 * K.nor[o * 4 + 1] / 127 + 0.08 * K.nor[o * 4] / 127; things.push(K.pos[o * 3], K.pos[o * 3 + 1] + 0.3, K.pos[o * 3 + 2]); for (let c = 0; c < 3; c++) tones.push((K.col[o * 4 + c] / 255) * light); }
}
const E = new Float32Array(things), F = new Float32Array(tones), A = new Float32Array(pos), C = new Float32Array(cs); postMessage({ things: E, tones: F, count, pos: A, cs: C, km: D.roads.reduce((s, r) => s + r.len, 0) / 1000 }, [A.buffer, C.buffer, E.buffer, F.buffer]);
