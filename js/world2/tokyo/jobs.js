// T-039: the heavy work of the city as named jobs with plain arrays as results, for worker.js; without a worker index.js runs
// the same jobs in slices of the frame.
import { loadPlan } from './plan.js';
import { ground, boxOf, cellOf, forget, SECTIONS, canalAtQ, CELLS } from './ground.js';
import { house } from './house.js';
import { old } from './old.js';
import { tower } from './tower.js';
import { units, wheelTurns, FOUNTAINS } from './landmarks.js';
import { props, layout, dropLayout } from './props.js';
import { colliders } from './solids.js';
import { Kit } from './geo.js';
import { paintLayers, paintSigns } from './paint.js';
import { prepare } from '../fountains.js';
import { WATER } from './net.js';

let plan = null, G = null, LEAF = null;
const city = () => plan || (plan = loadPlan());
export function forgetCity() { plan = null; G = LEAF = null; forget(); dropLayout(); }
// Both kits are kept and emptied: their arrays grow once.
function kits() { if (!G) { G = new Kit(30000); LEAF = new Kit(8000); LEAF.of = G; } G.count = G.n = LEAF.count = LEAF.n = 0; return [G, LEAF]; }
export const build = (g, l, h, lod, fine) => { g.push(h.x, h.y, h.z, h.ry); (h.f === 'tower' ? tower : h.f === 'old' || h.f === 'low' ? old : house)(g, l, h, lod, fine); g.pop(); };
// One block of bytes for the buffers of arena.js: 32 bytes a vertex (position, normal, colour, uv, material), then the indices.
function bytes(k) {
    const n = k.count, out = new ArrayBuffer(n * 32 + k.n * 4), u = new Uint32Array(out), of = (a, w) => new Uint32Array(a.buffer, a.byteOffset, n * w), pos = of(k.pos, 3), tex = of(k.tex, 2), nor = of(k.nor, 1), col = of(k.col, 1), mat = of(k.mat, 1);
    for (let i = 0, q = 0; i < n; i++, q += 8) { u[q] = pos[i * 3]; u[q + 1] = pos[i * 3 + 1]; u[q + 2] = pos[i * 3 + 2]; u[q + 3] = nor[i]; u[q + 4] = col[i]; u[q + 5] = tex[i * 2]; u[q + 6] = tex[i * 2 + 1]; u[q + 7] = mat[i]; }
    u.set(k.i.subarray(0, k.n), n * 8);
    return { n, m: k.n, data: out };
}
const pair = (g, l) => { const a = bytes(g), b = bytes(l); return [a, b]; };
const features = () => [...FOUNTAINS(city()).map(f => ({ kind: f.design, id: f.id, x: f.x, y: f.y, z: f.z, ry: f.ry, r: f.r, lamp: f.design === 'tiered' ? 1 : 2 })),
    ...SECTIONS.map(([a, b], i) => { const P = [canalAtQ(a, WATER.half), canalAtQ(b, WATER.half), canalAtQ(b, -WATER.half), canalAtQ(a, -WATER.half)]; return { kind: 'pond', id: 'canal ' + i, x: (P[0][0] + P[2][0]) / 2, z: (P[0][1] + P[2][1]) / 2, y: WATER.level, ring: P, depth: WATER.level - WATER.bed, bed: 2, lamp: 0 }; })];
let byCell = null;
export const JOBS = {
    *plan() {
        const t0 = performance.now(), p = city(), U = units(p); yield; const { spots, shields } = colliders(p), n = p.houses.length, H = new Float32Array(n * 7), top = new Float32Array(CELLS).fill(9), home = new Uint16Array(n); yield;
        p.houses.forEach((h, i) => { const s = Math.sin(h.ry), c = Math.cos(h.ry), x = h.x - s * h.d / 2, z = h.z - c * h.d / 2, k = cellOf(x, z); H.set([x, z, h.w / 2, h.d / 2, h.ry, h.y, h.h], i * 7); home[i] = k; top[k] = Math.max(top[k], h.h + 8); });
        const value = { spots, shields, houses: H, home, top, features: features(), units: U.map(u => ({ id: u.id, x: u.cx, z: u.cz, y: u.y, r: u.r, h: u.h, far: u.far || 0 })), planMs: performance.now() - t0 };
        return { value, transfer: [H.buffer, home.buffer, top.buffer, shields.buffer, ...spots.map(s => s.items.buffer)] };
    },
    // T-041: what stands on the pavements, for the pedestrians: rows [x, y, z, ry, radius], by kind.
    *people() { const out = {}; for (const list of layout(city()).cells.values()) for (const p of list) (out[p.k] ||= []).push(p.x, p.y, p.z, p.ry, p.w ? Math.hypot(p.w, p.d || p.len || p.w) / 2 : 0); for (const k in out) out[k] = Float32Array.from(out[k]); return { value: out, transfer: Object.values(out).map(a => a.buffer) }; },
    *layers({ size }) { const v = yield* paintLayers(size); return { value: v, transfer: [v.buffer] }; },
    *signs({ size }) { const v = yield* paintSigns(size); return { value: v, transfer: [v.buffer] }; },
    *water({ low }) { const v = yield* prepare(features(), low), out = []; const walk = o => { if (!o || typeof o !== 'object') return; if (ArrayBuffer.isView(o)) { if (!out.includes(o.buffer)) out.push(o.buffer); return; } for (const k in o) walk(o[k]); }; walk(v); return { value: v, transfer: out }; },
    // A square of the city from afar, with all its houses: runs = [house, first index, first index of the cut-outs]..., the ground first.
    *far({ id }) {
        const p = city(), [g, l] = kits(); if (!byCell) { byCell = Array.from({ length: CELLS }, () => []); p.houses.forEach(h => { const s = Math.sin(h.ry), c = Math.cos(h.ry); byCell[cellOf(h.x - s * h.d / 2, h.z - c * h.d / 2)].push(h); }); }
        ground(g, l, id, false, p); props(g, l, p, id, 0); yield; const runs = [];
        for (const h of byCell[id]) { runs.push(h.id, g.n, l.n); build(g, l, h, 0, true); }
        const [a, b] = pair(g, l); return { value: { a, b, runs }, transfer: [a.data, b.data] };
    },
    *cell({ id, lod }) { const p = city(), [g, l] = kits(); ground(g, l, id, true, p); yield; props(g, l, p, id, lod); const [a, b] = pair(g, l); return { value: { a, b }, transfer: [a.data, b.data] }; },
    *house({ id, lod, fine }) { const [g, l] = kits(); build(g, l, city().houses[id], lod, fine); const [a, b] = pair(g, l); return { value: { a, b }, transfer: [a.data, b.data] }; },
    *unit({ id, lod }) { const [g, l] = kits(), u = units(city())[id]; g.push(u.x, u.y, u.z, u.ry); u.draw(g, l, lod); g.pop(); const [a, b] = pair(g, l); return { value: { a, b }, transfer: [a.data, b.data] }; },
    // The turning part of the wheel; the number of the cabin goes into the alpha of the colour.
    *wheel({ near }) { const { kit, spans } = wheelTurns(near); let a = 0; for (const [b, k] of spans) { for (let i = a; i < b; i++) kit.col[i * 4 + 3] = k; a = b; } const v = kit.pack(); return { value: v, transfer: [v.pos.buffer, v.nor.buffer, v.col.buffer, v.tex.buffer, v.mat.buffer, v.index.buffer] }; }
};
void boxOf;
