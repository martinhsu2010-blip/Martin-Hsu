// T-045: the heavy work of the forest as named jobs with plain arrays as results, for worker.js; without a worker index.js runs
// the same jobs in slices of the frame.
import { land, restore } from './land.js';
import { trees, solids, under, furniture, forget, offRoad, packPlace, lampLight, cardsInOrder, CELLS, TREE } from './plan.js';
import { cell, lake, forgetGround } from './ground.js';
import { paintSheet, paintFar, drawQuads } from './paint.js';
import { VARIANTS, LOW, LOWQ, model, understory, boxOf, pack } from './trees.js';
import { paintLayers } from './signs.js';

let sheet = null, around = {};
export function forgetForest() { forget(); forgetGround(); sheet = null; }
const buffers = b => [b.data];
const packed = (list, deep) => { const n = list.length / TREE, P = new Uint32Array(n * 4); for (let i = 0; i < n; i++) { const k = i * TREE; packPlace(P, i * 4, list[k], list[k + 1], list[k + 2], list[k + 3], list[k + 4], list[k + 5], list[k + 6], list[k + 7], deep(list[k], list[k + 2]), lampLight(list[k], list[k + 2])); } return P; };
export const JOBS = {
    // The state of the ground (land.js), once, before anything else; and the other roads and streets a tree keeps away from.
    *start({ state, others, links }) { if (state) restore(state); around = { others, links }; furniture(); return { value: true }; },
    *plan() { const { list, first } = yield* trees(around); yield; const S = yield* solids(list); yield; const places = packed(list, (x, z) => { const [e] = offRoad(x, z); return Math.min(1, Math.max(0, (e - 6) / 16)); }); yield; const cards = yield* cardsInOrder(places, first); return { value: { places, first, cards, solids: S, chevrons: furniture().chevrons.length }, transfer: [places.buffer, first.buffer, cards.buffer, S.buffer] }; },
    // All shapes in one block of texels, the picture of what they are made of, and the pictures of whole trees.
    *shapes() {
        sheet = yield* paintSheet(); yield; const near = []; for (let i = 0; i < VARIANTS.length; i++) { near.push(model(i, 0)); if (i % 3 === 2) yield; } const boxes = near.map(boxOf), far = yield* paintFar(near, sheet, boxes); yield;
        const mid = VARIANTS.map((_, i) => model(i, 1, boxes[i])), low = LOW.map((_, i) => understory(i)), most = L => Math.max(...L.map(q => q.n)), N = most(near), M = most(mid), W = LOWQ, a = N * 4 * near.length, b = a + M * 4 * mid.length, c = b + W * 4 * low.length, data = new Uint32Array(c * 4); near.forEach((q, i) => pack(q, data, i * N * 4, N)); mid.forEach((q, i) => pack(q, data, a + i * M * 4, M)); low.forEach((q, i) => pack(q, data, b + i * W * 4, W));
        const own = sheet; sheet = null; return { value: { data, base: [0, a, b, c], quads: [N, M, W], counts: { near: near.map(q => q.n * 2), mid: mid.map(q => q.n * 2), low: low.map(q => q.n * 2) }, boxes, sheet: { size: own.size, levels: own.levels, cover: own.cover }, far: { size: far.size, levels: far.levels, cover: far.cover } }, transfer: [data.buffer, ...own.levels.map(l => l.buffer), ...far.levels.map(l => l.buffer)] };
    },
    *layers() { const v = yield* paintLayers(); return { value: v, transfer: [v.data.buffer] }; },
    *cells({ lod, ids }) { const out = []; for (const id of ids) { out.push(cell(id, lod)); yield; } return { value: out, transfer: out.flatMap(buffers) }; },
    *lake() { const v = lake(); return { value: v, transfer: buffers(v) }; },
    *under({ id, thin }) { const l = under(id, thin, [...around.others || [], ...around.links || []]), P = packed(l, (x, z) => { const [e] = offRoad(x, z); return Math.min(1, Math.max(0, (e - 5) / 14)); }); return { value: P, transfer: [P.buffer] }; }
};
export { CELLS, drawQuads, land };
