// T-060: the heavy work of the park as named jobs with plain arrays as results, for worker.js; without a worker index.js runs the
// same jobs in slices of the frame. A part of the picture has a box, a class (how far away it is still drawn fine) and three forms.
import { placesOf } from './plays.js';
import { land, restore, groundAt } from './land.js';
import { Kit, Coarse, hex } from './kit.js';
import { layout, forgetLayout, floors } from './layout.js';
import * as M from './machines.js';
import * as H from './houses.js';
import { MAKE, bed, strip, oval, BLOOMS } from './things.js';
import { chart, lightOf, tile, tiles, WATERS, waterBox, marks, mark } from './ground.js';
import { water, bank, banks } from './shore.js';
import { trees, shapes, FORMS } from './leaves.js';
import { createMotion, WHEEL } from './motion.js';
import { solids } from './solids.js';
import { quays, placeOf } from './stations.js';
import { heart } from './show.js';
import { castleParts, beds } from './castle.js';
import { landmarkParts } from './landmarks.js';
import { paintHill, paintNoise } from '../hill/paint.js';
import { paintFar } from '../forest/paint.js';
import { BOX, TAU, PLAZA } from './plan.js';
import { tracks } from './tracks.js';
import { paintSigns } from './signs.js';
import { DECKS, addDeck, clearDecks } from './decks.js';
import { folk } from './folk.js';
// GROVE: trees come in smaller squares than things; the fine form of 48 m of wood (93,000 vertices) found no room between the others (PK11).
export const CLASS = { GROUND: 0, RIDE: 1, THINGS: 2, TREES: 3, FLAT: 4 }, SQUARE = 48, GROVE = 24;
let P = null, lit = null, table = null; export function forgetPark(all = true) { if (!all) { lit = null; return; } P = null; lit = null; table = null; forgetLayout(); }
const HEIGHT = { lotus: 0.6, queue: 6.5, umbrella: 3, shop: 17, saloon: 10, watertower: 12.5, mushroom: 7, cottage: 8, garage: 6, pod: 8.5, prism: 8, gazebo: 8, tiki: 7, court: 7, stall: 7, spin: 7.5, arch: 9, garland: 6, lamp: 7.5, garden: 5.5, topiary: 5.5, playground: 7, balloons: 6 };
// The list of all parts. Each: { box, kind, build(K, lod) }.
function* parts() {
    if (table) return table; const out = [], L = layout(); yield; for (const t of tiles()) out.push({ kind: CLASS.GROUND, box: t.box, build: (K, lod) => tile(K, t.id, lod) }); for (const id of WATERS) out.push({ kind: CLASS.GROUND, box: waterBox(id), build: (K, lod) => water(K, id, lod) }); for (const m of marks()) out.push({ kind: CLASS.FLAT, box: m.box, build: (K, lod) => mark(K, m, lod) }); for (const b of banks()) out.push({ kind: CLASS.RIDE, box: b.box, build: (K, lod) => bank(K, b, lod) }); yield;
    for (const p of M.parts()) out.push({ kind: CLASS.RIDE, box: p.box, build: p.build }); for (const p of [...castleParts(), ...landmarkParts()]) out.push({ kind: CLASS.RIDE, box: p.box, build: p.build }); yield;
    const squares = new Map(), put = (map, x, z, v, m = SQUARE) => { const k = Math.floor((x - BOX[0]) / m) + 1000 * Math.floor((z - BOX[1]) / m); let s = map.get(k); if (!s) map.set(k, s = []); s.push(v); }, grow = (B, x, y, z, r, h) => { B[0] = Math.min(B[0], x - r); B[1] = Math.min(B[1], y - 3); B[2] = Math.min(B[2], z - r); B[3] = Math.max(B[3], x + r); B[4] = Math.max(B[4], y + h); B[5] = Math.max(B[5], z + r); }, none = () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const i of L.items) { const [type, x, y, z, a, args] = i; if (type[0] !== '@') { put(squares, x, z, i); continue; } const id = type.slice(1), box = none(), r = { gate: 38, hotel: 47, mansion: 26, grandstand: 28, theatre: 28, maze: 38, heart: 14, beds: 14 }[id], h = { gate: 32, hotel: 48, mansion: 34, grandstand: 15, theatre: 15, maze: 10, heart: 16, beds: 6 }[id]; grow(box, x, y, z, r, h); const f = id === 'heart' ? heart : id === 'beds' ? beds : H[id]; out.push({ kind: CLASS.RIDE, box, build(K, lod) { K.push(x, y, z, a); f(K, lod, args, local(x, y, z, a)); K.pop(); } }); }
    for (const list of squares.values()) { const box = none(); for (const [type, x, y, z, , a] of list) grow(box, x, y, z, type === 'shop' ? 7 : type === 'arch' || type === 'garland' ? a.w + 1.5 : Math.hypot(MAKE[type].hx, MAKE[type].hz), HEIGHT[type] || 4); out.push({ kind: CLASS.THINGS, box, build(K, lod) { for (const [type, x, y, z, a, args] of list) { K.push(x, y, z, a); MAKE[type].build(K, lod, args, local(x, y, z, a)); K.pop(); } } }); }
    const groves = new Map(); for (const t of L.trees) put(groves, t[0], t[2], t, GROVE); const { boxes } = shapes(); for (const l of groves.values()) for (let k = 0, m = Math.ceil(l.length / 7); k < m; k++) { const list = l.filter((_, i) => Math.floor(i * m / l.length) === k), box = none(); for (const t of list) grow(box, t[0], t[1], t[2], boxes[t[3]][0] * t[4] * 1.42, boxes[t[3]][1] * t[4]); out.push({ kind: CLASS.TREES, box, build: (K, lod) => trees(K, list, lod, lit) }); }
    return table = out;
}
const local = (x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return (u, v) => groundAt(x + u * c + v * s, z - u * s + v * c) - y; };
const rgb = h => hex(h);
// Floors one can stand on that belong to rides: platforms of stations, the round floors.
const platforms = () => { const V = land.level, out = Object.values(M.STATION_AT).map(q => ({ x: q.x, z: q.z, a: q.a, hx: 18, hz: 2.4, y: q.y, ends: 1.6 })), disc = (p, r, y) => out.push({ x: p.x, z: p.z, hx: r, hz: r, r, a: 0, y }); disc(PLAZA.carousel, 15, V.carousel + 0.34); disc(PLAZA.tower, 7, V.tower + 0.2); disc(PLAZA.swing, 15, V.swing + 0.15); disc(PLAZA.teacups, 13, V.teacups + 0.3); { const p = PLAZA.bumper; out.push({ x: p.x, z: p.z, a: 0, hx: 23, hz: 14.4, y: V.bumper + 0.3 }); } { const p = PLAZA.ferris; out.push({ x: p.x, z: p.z, a: WHEEL.turn, hx: 13, hz: 4.6, y: V.ferris + 0.55, ends: 1.5 }); }
    for (const q of quays()) { for (const s of q.sides) { const [x, z] = placeOf(q, 0, s * q.off); out.push({ x, z, a: q.a, hx: q.hx, hz: q.half, y: q.y }); } for (const u of q.stairs) { const [x, z] = placeOf(q, u, -q.off - q.half - q.h); out.push({ x, z, a: q.a, hx: q.wide / 2, hz: q.h, y: q.y, stairs: q.h }); } } return out; };
// Where one gets on (posts.js): lines, decks of the stations, platforms of the railway; and the lines of the slides.
const posts = L => ({ queues: L.items.filter(i => i[0] === 'queue').map(([, x, y, z, a, g]) => [g.ride, x, y, z, a]), quays: Object.fromEntries(quays().map(q => [q.id, q.sides.map(s => { const [x, z] = placeOf(q, 0, s * q.off); return { x, z, y: q.y, a: q.a, hx: q.hx, hz: q.half }; })])), halts: Object.values(M.STATION_AT).map(q => ({ x: q.x, z: q.z, a: q.a, y: q.y })), slides: M.SLIDES.L.map(M.slideLine), ...placesOf(L) });
export const JOBS = {
    *start({ state }) { if (state) restore(state); return { value: true }; },
    // Everything the page needs to know: boxes, bodies, small rides, floors, lights, the ground as the layout left it.
    *plan() {
        const L = layout(); yield; const list = yield* parts(); yield; const lights = [], K = new Kit(20000); K.lights = lights; for (const p of list) { if (p.kind === CLASS.GROUND || p.kind === CLASS.FLAT || p.kind === CLASS.TREES) continue; K.count = 0; K.m = 0; p.build(K, 2); if (lights.length % 5 === 0) yield; }
        const motion = createMotion(L.spins); for (const r of motion.list) { K.count = 0; K.m = 0; M.model(K, r, 2); yield; }
        // Lights: x, y, z, size | r, g, b, mode | bone. Modes 8 and 9: lamps that also light the ground.
        const n = lights.length, D = new Float32Array(n * 9), lamps = []; lights.forEach(([x, y, z, size, c, mode, bone], i) => { const [r, g, b] = rgb(c); D.set([x, y, z, size, r * r, g * g, b * b, mode, bone], i * 9); if (bone < 0 && mode >= 8) { const h = Math.max(1.5, Math.min(9, y - groundAt(x, z))), k = mode === 8 ? 1.15 : 0.55 + 0.3 * Math.min(size, 1.6); lamps.push([x, h, z, r * r * k, g * g * k, b * b * k, mode === 8 ? 17 : 8 + 5 * size]); } });
        for (const r of motion.list) if (r.count) { const k = { wheel: 1.5, carousel: 1.2, swing: 1, cups: 0.8, drop: 0.7, ship: 0.5 }[r.id]; if (k) lamps.push([r.x, 6, r.z, k, k * 0.75, k * 0.85, r.id === 'wheel' ? 48 : 26]); }
        const C = yield* chart(lamps); yield; const B = new Float32Array(list.length * 7); list.forEach((p, i) => { B.set(p.box, i * 7); B[i * 7 + 6] = p.kind; }); const S = solids(L);
        return { value: { boxes: B, solids: S, spins: L.spins, decks: [...floors(L), ...M.bridges(), ...platforms()], lights: D, chart: C, H: land.H, tracks: { ...tracks(), H: null }, counts: { items: L.items.length, trees: L.trees.length }, posts: posts(L) }, transfer: [B.buffer, D.buffer, S.buffer] };
    },
    // For the people of the park (folk.js). In the worker the floors are not known yet: for as long as it takes.
    *folk() { const L = layout(), own = !DECKS.length; if (own) for (const d of [...floors(L), ...M.bridges(), ...platforms()]) addDeck({ ...d }); let value; try { value = yield* folk(L, solids(L)); } finally { if (own) clearDecks(); } return { value, transfer: [value.mask.buffer] }; },
    *light({ B }) { lit = lightOf(B); yield* parts(); return { value: true }; },
    *many({ ids, lod }) { const all = yield* parts(), out = [], fine = new Kit(4000), rough = new Coarse(4000); fine.lit = rough.lit = lit; for (const i of ids) { const K = lod === 2 && all[i].kind === CLASS.THINGS ? rough : fine; K.count = 0; K.m = 0; all[i].build(K, lod); out.push(K.block()); if (out.length % 8 === 7) yield; } return { value: out, transfer: out.map(b => b.data) }; },
    *part({ i, lod }) { const p = (yield* parts())[i], K = lod === 2 && p.kind === CLASS.THINGS ? new Coarse(1500) : new Kit(lod === 2 ? 1500 : 12000); K.lit = lit; p.build(K, lod); const b = K.block(); return { value: b, transfer: [b.data] }; },
    *model({ i, lod }) { const L = layout(), r = createMotion(L.spins).list[i], K = new Kit(6000); K.light = 0.55; M.model(K, r, lod); const b = K.block(); return { value: b, transfer: [b.data] }; },
    // The pictures: sprays of leaves, whole trees from afar, the grain.
    *leaves() { const sheet = yield* paintHill(); yield; const { near, boxes } = shapes(); yield; const far = yield* paintFar(near, sheet, boxes); return { value: { sheet: { size: sheet.size, levels: sheet.levels }, far: { size: far.size, levels: far.levels } }, transfer: [...sheet.levels.map(l => l.buffer), ...far.levels.map(l => l.buffer)] }; },
    // null: this worker has no canvas, the page paints them itself.
    *signs({ scale }) { if (typeof OffscreenCanvas === 'undefined') return { value: null }; let c = null; try { c = yield* paintSigns(scale); } catch (_) { return { value: null }; } if (!c.transferToImageBitmap) return { value: c }; const b = c.transferToImageBitmap(); return { value: b, transfer: [b] }; },
    *noise() { const v = yield* paintNoise(); return { value: v, transfer: [v.buffer] }; }
};
export { parts }; void FORMS; void bed; void strip; void oval; void BLOOMS; void TAU;
