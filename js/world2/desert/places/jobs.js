// T-059 stage B: the heavy work of the places as named jobs with plain arrays as results, for worker.js; without a worker index.js runs the same
// jobs in slices of the frame. A piece is one item of plan.js (a shop, a row of cars, a tower) in one of three grades.
import { restore, groundAt, floorAt, oldAt, maskAt, wallAt } from '../land.js';
import { ROAD, near, footAt } from '../plan.js';
import { ITEMS, outdoors, yardAt, levelOf, slabAt, LIFT } from './plan.js';
import { Kit, context } from './kit.js';
import { TOWN } from './town.js';
import { ROADSIDE } from './road.js';
import { OUTBACK } from './outback.js';
import { MOVING } from './movers.js';
import { paintLayers } from '../../westcoast/paint.js';
import { paintSigns } from './signs.js';
import { prepare } from '../../fountains.js';
import { lanes } from './traffic.js';

const DRAW = { ...TOWN, ...ROADSIDE, ...OUTBACK };
let all = null, G = null, LEAF = null;
export function forgetPlaces() { all = G = LEAF = null; }
// Between the walls of the canyon and in their rock.
const inCanyon = (x, z) => { for (const h of near(x, z)) if (h.r === ROAD.canyon && h.d < 74) { const s = h.o < 0 ? -1 : 1; if (wallAt(h.q, s) > 0.05 && h.d > footAt(h.q, s) - 7) return true; } return false; };
export const items = () => all || (all = [...ITEMS, ...outdoors(groundAt, (x, z) => oldAt(x, z) > 7 && maskAt(x, z) > 6 && !inCanyon(x, z))]);
// What one stands on without any house: paving, pavement, land.
export function footing(x, z) { const h = yardAt(x, z); return h.e <= 0 ? levelOf(h.y, h.q) + (slabAt(h.y, h.q, h.u) ? LIFT : 0) : groundAt(x, z); }
function kits() { if (!G) { G = new Kit(30000); LEAF = new Kit(6000); LEAF.of = G; } G.count = G.n = LEAF.count = LEAF.n = 0; return [G, LEAF]; }
export function draw(it, lod, out = null, K = kits()) { const [g, l] = K; g.push(it.x, it.y + base(it), it.z, it.ry); DRAW[it.kind](context(g, l, it, lod, footing, out)); g.pop(); return K; }
// The floor of a house lies as high as the pavement before it.
const base = it => { if (!it.yard) return 0; const h = yardAt(it.x + Math.sin(it.ry) * 0.3, it.z + Math.cos(it.ry) * 0.3); return h.e <= 0 && slabAt(h.y, h.q, h.u) ? LIFT : 0; };
// One block of bytes for the buffers of ../../tokyo/arena.js: 32 bytes a vertex (position, normal, colour, uv, material), then the indices.
function bytes(k) {
    const n = k.count, out = new ArrayBuffer(n * 32 + k.n * 4), u = new Uint32Array(out), of = (a, w) => new Uint32Array(a.buffer, a.byteOffset, n * w), pos = of(k.pos, 3), tex = of(k.tex, 2), nor = of(k.nor, 1), col = of(k.col, 1), mat = of(k.mat, 1);
    for (let i = 0, q = 0; i < n; i++, q += 8) { u[q] = pos[i * 3]; u[q + 1] = pos[i * 3 + 1]; u[q + 2] = pos[i * 3 + 2]; u[q + 3] = nor[i]; u[q + 4] = col[i]; u[q + 5] = tex[i * 2]; u[q + 6] = tex[i * 2 + 1]; u[q + 7] = mat[i]; }
    u.set(k.i.subarray(0, k.n), n * 8); return { n, m: k.n, data: out };
}
function boxOf(K) { const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const k of K) for (let i = 0; i < k.count * 3; i++) { const v = k.pos[i], e = i % 3; if (v < B[e]) B[e] = v; if (v > B[e + 3]) B[e + 3] = v; } return B; }
export const emptyOut = () => ({ solids: [], floors: [], seats: [], tables: [], doors: [], cafes: [], things: [], lamps: [], spots: [], pool: null });
let made = null;
// Everything that is not a picture, of all items; own: how many boxes each of them has.
export function* survey() { if (made) return made; const o = emptyOut(), own = []; let n = 0; for (const it of items()) { const a = o.solids.length; draw(it, 0, o); own.push((o.solids.length - a) / 7); if (++n % 6 === 0) yield; } o.own = own; return made = o; }
export const GLOW = { box: [-1360, -1700, 430, -880], w: 1024, h: 512 };
export const JOBS = {
    *start({ state }) { if (state) restore(state); return { value: true }; },
    *plan() { const o = yield* survey(), value = { count: items().length, kinds: items().map(i => i.kind), own: o.own, solids: Float32Array.from(o.solids), floors: Float32Array.from(o.floors), seats: o.seats, tables: o.tables, doors: o.doors, cafes: o.cafes, things: o.things, lamps: o.lamps, pool: o.pool, lanes: lanes((x, z) => floorAt(x, z) ?? groundAt(x, z)), mills: items().filter(i => i.kind === 'mill').map(i => [i.x, i.y, i.z, i.ry]), pumps: items().filter(i => i.kind === 'windpump').map(i => [i.x, i.y, i.z, i.ry]) }; return { value, transfer: [value.solids.buffer, value.floors.buffer] }; },
    // What has nothing to show from afar still gets a box: without one it would never be asked for when near, neither its picture nor its walls.
    *pieces({ ids, lod }) { const out = [], A = items(); for (const id of ids) { const K = draw(A[id], lod), a = bytes(K[0]), b = bytes(K[1]); const { x, y, z } = A[id], box = boxOf(K); out.push({ id, a, b, box: box[0] < 1e8 ? box : [x, y, z, x, y, z] }); yield; } return { value: out, transfer: out.flatMap(o => [o.a.data, o.b.data]) }; },
    *moving({ kind, near }) { const k = new Kit(6000), v = (MOVING[kind](k, near), k.pack()); return { value: v, transfer: [v.pos.buffer, v.nor.buffer, v.col.buffer, v.tex.buffer, v.mat.buffer, v.index.buffer] }; },
    *water({ features, low }) { const v = yield* prepare(features, low), out = []; const walk = o => { if (!o || typeof o !== 'object') return; if (ArrayBuffer.isView(o)) { if (!out.includes(o.buffer)) out.push(o.buffer); return; } for (const k in o) walk(o[k]); }; walk(v); return { value: v, transfer: out }; },
    *layers({ size }) { const v = yield* paintLayers(size); return { value: v, transfer: [v.buffer] }; },
    *signs({ size }) { const v = yield* paintSigns(size); return { value: v, transfer: [v.buffer] }; },
    // Light on the ground at night: what lamps, windows and neon throw on it (square roots of red, green, blue); alpha: height of the ground, 64 m = 255.
    *glow() {
        const { box, w: W, h: H } = GLOW, w = box[2] - box[0], d = box[3] - box[1], sx = W / w, sz = H / d, A = new Float32Array(W * H * 3), out = new Uint8Array(W * H * 4), { spots } = yield* survey(); let n = 0;
        for (let s = 0; s < spots.length; s += 7) { const [x, z, r, k, ...c] = spots.slice(s, s + 7), i0 = Math.max(0, Math.floor((x - r * 2.4 - box[0]) * sx)), i1 = Math.min(W - 1, Math.ceil((x + r * 2.4 - box[0]) * sx)), j0 = Math.max(0, Math.floor((z - r * 2.4 - box[1]) * sz)), j1 = Math.min(H - 1, Math.ceil((z + r * 2.4 - box[1]) * sz)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = (i + 0.5) / sx + box[0] - x, Z = (j + 0.5) / sz + box[1] - z, q = (X * X + Z * Z) / (r * r), f = 0.72 * k * Math.max(0, 1 / (1 + q * q) - 0.03), m = (j * W + i) * 3; if (f > 0) for (let e = 0; e < 3; e++) A[m + e] += f * c[e]; } if (++n % 60 === 0) yield; }
        for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) { const m = j * W + i, lit = A[m * 3] + A[m * 3 + 1] + A[m * 3 + 2]; for (let e = 0; e < 3; e++) out[m * 4 + e] = Math.min(255, Math.round(255 * Math.sqrt(Math.min(1, A[m * 3 + e])))); out[m * 4 + 3] = lit > 0.004 ? Math.max(0, Math.min(255, Math.round(groundAt((i + 0.5) / sx + box[0], (j + 0.5) / sz + box[1]) * 255 / 64))) : 0; } if (j % 32 === 31) yield; }
        return { value: { data: out, at: [box[0], box[1], 1 / w, 1 / d], w: W, h: H }, transfer: [out.buffer] };
    }
};
