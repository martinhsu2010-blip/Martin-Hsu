// T-040: the heavy work of the city as named jobs with plain arrays as results, for worker.js; without a worker index.js runs
// the same jobs in slices of the frame.
import { loadPlan, bright } from './plan.js';
import { ground, boxOf, cellOf, forget, relax, used, CELLS } from './ground.js';
import { groundY, setBasins, BOX, PIERS, pierAt, pierY } from './land.js';
import { CURB } from './net.js';
import { home } from './homes.js';
import { store } from './shops.js';
import { tower } from './tower.js';
import { skyline } from './sky.js';
import { units, wheelTurns, carousel, FOUNTAINS } from './landmarks.js';
import { props, layout, dropLayout, poolsOf, BASINS } from './props.js';
import { colliders, floors } from './solids.js';
import { KITS } from './kits.js';
import { Kit } from './geo.js';
import { paintLayers, paintSigns } from './paint.js';
import { prepare } from '../fountains.js';

let plan = null, G = null, LEAF = null, byCell = null;
const city = () => plan || (plan = loadPlan()), up = (x, z) => groundY(x, z) + CURB;
export function forgetCity() { plan = byCell = null; G = LEAF = null; forget(); relax(); dropLayout(); setBasins([]); }
// Both kits are kept and emptied: their arrays grow once.
function kits() { if (!G) { G = new Kit(30000); LEAF = new Kit(8000); LEAF.of = G; } G.count = G.n = LEAF.count = LEAF.n = 0; return [G, LEAF]; }
// lod -1: on the horizon; 0 far, 1 middle, 2 near.
export const build = (g, l, h, lod) => { g.push(h.x, h.y, h.z, h.ry); if (h.f === 'tower') tower(g, l, h, Math.max(0, lod), up); else if (lod < 0) skyline(g, l, h, up); else (h.f === 'shop' || h.f === 'ware' || h.f === 'mid' ? store : home)(g, l, h, lod, up); g.pop(); };
// One block of bytes for the buffers of arena.js: 32 bytes a vertex (position, normal, colour, uv, material), then the indices.
function bytes(k) {
    const n = k.count, out = new ArrayBuffer(n * 32 + k.n * 4), u = new Uint32Array(out), of = (a, w) => new Uint32Array(a.buffer, a.byteOffset, n * w), pos = of(k.pos, 3), tex = of(k.tex, 2), nor = of(k.nor, 1), col = of(k.col, 1), mat = of(k.mat, 1);
    for (let i = 0, q = 0; i < n; i++, q += 8) { u[q] = pos[i * 3]; u[q + 1] = pos[i * 3 + 1]; u[q + 2] = pos[i * 3 + 2]; u[q + 3] = nor[i]; u[q + 4] = col[i]; u[q + 5] = tex[i * 2]; u[q + 6] = tex[i * 2 + 1]; u[q + 7] = mat[i]; }
    u.set(k.i.subarray(0, k.n), n * 8);
    return { n, m: k.n, data: out };
}
const pair = (g, l) => { const a = bytes(g), b = bytes(l); return [a, b]; };
const features = () => [...FOUNTAINS(city()), ...poolsOf(city()).map((p, i) => ({ id: 'pool ' + i, kind: 'pool', x: p.x, z: p.z, y: p.y, ry: p.ry, hx: p.hx, hz: p.hz, basin: -0.12, near: 60 }))];
const mid = h => { const s = Math.sin(h.ry), c = Math.cos(h.ry); return [h.x - s * h.d / 2, h.z - c * h.d / 2]; };
const homesIn = id => { if (!byCell) { byCell = Array.from({ length: CELLS }, () => []); for (const h of city().houses) byCell[cellOf(...mid(h))].push(h); } return byCell[id]; };
export const JOBS = {
    *plan() {
        const t0 = performance.now(), p = city(), U = units(p); yield; layout(p); yield; const { spots, shields } = colliders(p), n = p.houses.length, H = new Float32Array(n * 7), low = new Float32Array(CELLS).fill(99), hill = new Float32Array(CELLS).fill(-9), top = new Float32Array(CELLS), home = new Uint16Array(n), cells = []; yield;
        for (let i = 0; i < CELLS; i++) { if (!used(i)) continue; cells.push(i); const [x0, z0, x1, z1] = boxOf(i); for (let a = x0 - 8; a <= x1 + 8; a += 8) for (let b = z0 - 8; b <= z1 + 8; b += 8) { const y = groundY(a, b); low[i] = Math.min(low[i], y); hill[i] = Math.max(hill[i], y); } top[i] = hill[i] + 13; }
        p.houses.forEach((h, i) => { const [x, z] = mid(h), k = cellOf(x, z); H.set([x, z, h.w / 2, h.d / 2, h.ry, h.y, h.h], i * 7); home[i] = k; top[k] = Math.max(top[k], h.y + h.h + 6); });
        const f = floors(p), F = FOUNTAINS(p)[0], basins = [{ x: F.x, z: F.z, r: F.r, floor: F.y, level: F.y + 0.44 * F.r / 5.8 }, ...BASINS(p)];
        const value = { spots, shields, houses: H, home, cells, low, hill, top, floors: f, basins, features: features(), units: U.map(u => ({ id: u.name, x: u.cx, z: u.cz, y: u.y + Math.min(0, u.low), r: u.r, h: u.h - Math.min(0, u.low), far: u.far, deck: u.y })), planMs: performance.now() - t0 };
        return { value, transfer: [H.buffer, home.buffer, low.buffer, hill.buffer, top.buffer, f.buffer, shields.buffer, ...spots.map(s => s.items.buffer)] };
    },
    // T-041: what stands on the pavements, for the pedestrians: rows [x, y, z, ry, radius], by kind.
    *people() { const out = {}; for (const list of layout(city()).cells.values()) for (const p of list) (out[p.k] ||= []).push(p.x, p.y, p.z, p.ry, p.w ? Math.hypot(p.w, p.d || p.len || p.w) / 2 : 0); for (const k in out) out[k] = Float32Array.from(out[k]); return { value: out, transfer: Object.values(out).map(a => a.buffer) }; },
    *layers({ size }) { const v = yield* paintLayers(size); return { value: v, transfer: [v.buffer] }; },
    *signs({ size }) { const v = yield* paintSigns(size); return { value: v, transfer: [v.buffer] }; },
    *water({ low }) { const v = yield* prepare(features(), low), out = []; const walk = o => { if (!o || typeof o !== 'object') return; if (ArrayBuffer.isView(o)) { if (!out.includes(o.buffer)) out.push(o.buffer); return; } for (const k in o) walk(o[k]); }; walk(v); return { value: v, transfer: out }; },
    // Light on the ground at night: what lamps, shop windows, neon and porches throw on it (square roots of red, green, blue), and
    // the height of the ground, or of the pier over it, in alpha (64 m = 255).
    *glow({ size }) {
        const p = city(), x0 = BOX[0] - 40, z0 = BOX[1] - 40, w = BOX[2] - BOX[0] + 80, d = BOX[3] - BOX[1] + 80, sx = size / w, sz = size / d, A = new Float32Array(size * size * 3), out = new Uint8Array(size * size * 4), W = [1, 0.74, 0.44];
        const spot = (x, z, r, k, c = W) => { const i0 = Math.max(0, Math.floor((x - r * 2.4 - x0) * sx)), i1 = Math.min(size - 1, Math.ceil((x + r * 2.4 - x0) * sx)), j0 = Math.max(0, Math.floor((z - r * 2.4 - z0) * sz)), j1 = Math.min(size - 1, Math.ceil((z + r * 2.4 - z0) * sz)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = (i + 0.5) / sx + x0 - x, Z = (j + 0.5) / sz + z0 - z, q = (X * X + Z * Z) / (r * r), f = k * Math.max(0, 1 / (1 + q * q) - 0.03), n = (j * size + i) * 3; if (f > 0) { A[n] += f * c[0]; A[n + 1] += f * c[1]; A[n + 2] += f * c[2]; } } };
        const at = (o, u, v) => { const s = Math.sin(o.ry), c = Math.cos(o.ry); return [o.x + u * c + v * s, o.z - u * s + v * c]; }, NEON = [[1, 0.25, 0.35], [0.2, 0.75, 0.95], [1, 0.6, 0.2], [0.75, 0.35, 1], [0.35, 1, 0.65]];
        for (const list of layout(p).cells.values()) for (const q of list) { if (q.k === 'lamp') spot(...at(q, 0, 2), q.h > 7 ? 12.5 : 10, 0.5); else if (q.k === 'globe') spot(q.x, q.z, 8.5, 0.42, [1, 0.8, 0.54]); else if (q.k === 'stop') spot(q.x, q.z, 3.6, 0.3, [0.9, 0.95, 1]); else if (q.k === 'pole' && q.v % 2) spot(...at(q, 0, 1.3), 8.5, 0.4); else if (q.k === 'pool') spot(q.x, q.z, 5, 0.12, [0.3, 0.9, 1]); } yield;
        for (const h of p.houses) { const f = h.f; if (f === 'shop' || f === 'mid') { const n = Math.max(1, Math.round(h.w / 7)), c = NEON[h.seed % 5], t = f === 'shop' ? 0.55 : 0.25; for (let i = 0; i < n; i++) spot(...at(h, -h.w / 2 + h.w * (i + 0.5) / n, 2.4), 4.8, 0.3, W.map((v, k) => v * (1 - t) + c[k] * t)); } else if (f === 'tower') for (const s of [-0.3, 0.3]) spot(...at(h, s * h.w, 4), 9, 0.3, [1, 0.86, 0.66]); else if (f === 'apts' && KITS[h.kit].p.sign) spot(...at(h, h.side * h.w * 0.35, 3), 6, 0.34, NEON[h.seed % 5]); else spot(...at(h, h.entry.door || 0, 1.6), 3.4, 0.16); } yield;
        for (const l of p.lots) for (const u of [-0.27, 0.27]) spot(...at(l, u * l.w, -l.d * 0.4), 8.5, l.kind === 1 || l.kind === 2 ? 0.7 : 0.45, l.kind === 2 ? [1, 0.55, 0.5] : [1, 0.86, 0.62]);
        { const m = p.marks; for (const u of [-14, 0, 14]) spot(...at(m.market, u, 1), 9, 0.5); for (let i = 0; i < 6; i++) spot(...at(m.fountain, Math.sin(i * 1.047) * 9, -13 + Math.cos(i * 1.047) * 9), 7, 0.32); for (const [u, v] of [[-20, 3], [0, 4], [20, 3], [-24, -26], [24, -26]]) spot(...at(m.observatory, u, v), 9, 0.4); for (let u = -34; u < 36; u += 8) spot(...at(m.letters, u, 3), 6, 0.3, [1, 0.95, 0.85]); }
        for (const q of PIERS) for (let u = 5; u < q.len; u += q.id === 'end' ? 9 : 11) for (const v of q.id === 'end' ? [-14, 0, 14] : [0]) spot(q.a[0] + q.t[0] * u - q.t[1] * v, q.a[1] + q.t[1] * u + q.t[0] * v, 8, q.id === 'end' ? 0.42 : 0.34, q.id === 'end' ? NEON[(u + v + 20 | 0) % 3].map(v2 => v2 * 0.4 + 0.5) : W); yield;
        for (let j = 0; j < size; j++) { for (let i = 0; i < size; i++) { const n = j * size + i, x = (i + 0.5) / sx + x0, z = (j + 0.5) / sz + z0, b = 0.014 * bright(x, z), q = pierAt(x, z, 1.5), c = [1, 0.8, 0.6]; for (let k = 0; k < 3; k++) out[n * 4 + k] = Math.min(255, Math.round(255 * Math.sqrt(Math.min(1, A[n * 3 + k] + b * c[k])))); out[n * 4 + 3] = Math.max(0, Math.min(255, Math.round((q ? pierY(q) : groundY(x, z)) * 255 / 64))); } if (j % 32 === 31) yield; }
        return { value: { data: out, at: [x0, z0, 1 / w, 1 / d] }, transfer: [out.buffer] };
    },
    // A square of the city with all its houses in one block: on the horizon (lod -1) or far (0). runs = [house, first index, first
    // index of the cut-outs]..., after the ground.
    *far({ id, lod }) {
        const p = city(), [g, l] = kits(); ground(g, l, id, lod, p); props(g, l, p, id, lod); yield; const runs = [];
        for (const h of homesIn(id)) { runs.push(h.id, g.n, l.n); build(g, l, h, lod); }
        const [a, b] = pair(g, l); return { value: { a, b, runs }, transfer: [a.data, b.data] };
    },
    *cell({ id, lod }) { const p = city(), [g, l] = kits(); ground(g, l, id, lod, p); yield; props(g, l, p, id, lod); const [a, b] = pair(g, l); return { value: { a, b }, transfer: [a.data, b.data] }; },
    *house({ id, lod }) { const [g, l] = kits(); build(g, l, city().houses[id], lod); const [a, b] = pair(g, l); return { value: { a, b }, transfer: [a.data, b.data] }; },
    *unit({ id, lod }) { const [g, l] = kits(), u = units(city())[id]; g.push(u.x, u.y, u.z, u.ry); u.draw(g, l, lod); g.pop(); const [a, b] = pair(g, l); return { value: { a, b }, transfer: [a.data, b.data] }; },
    // The turning part of the wheel; the number of the cabin goes into the alpha of the colour. The carousel turns about z too, in a
    // mesh that lies on its side: (x, y, z) becomes (x, -z, y).
    *wheel({ near, ride }) {
        let kit; if (ride) { kit = carousel(near); const { pos, nor, col } = kit; for (let i = 0; i < kit.count; i++) { const y = pos[i * 3 + 1], v = nor[i * 4 + 1]; pos[i * 3 + 1] = -pos[i * 3 + 2]; pos[i * 3 + 2] = y; nor[i * 4 + 1] = -nor[i * 4 + 2]; nor[i * 4 + 2] = v; col[i * 4 + 3] = 255; } }
        else { const { kit: k, spans } = wheelTurns(near); kit = k; let a = 0; for (const [b, n] of spans) { for (let i = a; i < b; i++) kit.col[i * 4 + 3] = n; a = b; } }
        const v = kit.pack(); return { value: v, transfer: [v.pos.buffer, v.nor.buffer, v.col.buffer, v.tex.buffer, v.mat.buffer, v.index.buffer] };
    }
};
