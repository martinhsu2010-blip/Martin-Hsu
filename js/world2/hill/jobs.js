// T-057: the heavy work of the mountain as named jobs with plain arrays as results, for worker.js; without a worker index.js runs
// the same jobs in slices of the frame.
import { land, restore } from './land.js';
import { trees, solids, under, furniture, forget, offRoad, packPlace, lampLight, cardsInOrder, CELLS, TREE, LOWQ } from './plan.js';
import { cell, forgetGround } from './ground.js';
import { paintHill, paintNoise } from './paint.js';
import { paintFar } from '../forest/paint.js';
import { COUNT, LOW, model, understory, boxOf, pack } from './trees.js';

import * as castle from './castle.js';
import * as cable from './cable.js';

let around = [];
export function forgetHill() { forget(); forgetGround(); }
const packed = (list, deep) => { const n = list.length / TREE, P = new Uint32Array(n * 4); for (let i = 0; i < n; i++) { const k = i * TREE; packPlace(P, i * 4, list[k], list[k + 1], list[k + 2], list[k + 3], list[k + 4], list[k + 5], list[k + 6], list[k + 7], deep(list[k], list[k + 2]), lampLight(list[k], list[k + 2])); } return P; };
const deep = (x, z) => Math.min(1, Math.max(0, (offRoad(x, z) - 7) / 16));
export const JOBS = {
    // The state of the ground (land.js) and the other roads a tree keeps away from, once, before anything else.
    *start({ state, others }) { if (state) restore(state); around = others || []; furniture(); return { value: true }; },
    *plan() { const { list, first } = yield* trees({ others: around }); yield; const S = yield* solids(list); yield; const places = packed(list, deep); yield; const cards = yield* cardsInOrder(places, first); return { value: { places, first, cards, solids: S }, transfer: [places.buffer, first.buffer, cards.buffer, S.buffer] }; },
    // All shapes in one block of texels, the picture of what they are made of, and the pictures of whole trees.
    *shapes() {
        const sheet = yield* paintHill(); yield; const all = Array.from({ length: COUNT }, (_, i) => i), near = []; for (const i of all) { near.push(model(i, 0)); if (i % 3 === 2) yield; } const boxes = near.map(boxOf), far = yield* paintFar(near, sheet, boxes); yield;
        const mid = all.map(i => model(i, 1, boxes[i])), low = LOW.map((_, i) => understory(i)), most = L => Math.max(...L.map(q => q.n)), N = most(near), M = most(mid), W = LOWQ, a = N * 4 * near.length, b = a + M * 4 * mid.length, c = b + W * 4 * low.length, data = new Uint32Array(c * 4); near.forEach((q, i) => pack(q, data, i * N * 4, N)); mid.forEach((q, i) => pack(q, data, a + i * M * 4, M)); low.forEach((q, i) => pack(q, data, b + i * W * 4, W));
        return { value: { data, base: [0, a, b, c], quads: [N, M, W], boxes, sheet: { size: sheet.size, levels: sheet.levels }, far: { size: far.size, levels: far.levels } }, transfer: [data.buffer, ...sheet.levels.map(l => l.buffer), ...far.levels.map(l => l.buffer)] };
    },
    *noise() { const v = yield* paintNoise(); return { value: v, transfer: [v.buffer] }; },
    *cells({ lod, ids }) { const out = []; for (const id of ids) { out.push(cell(id, lod)); yield; } return { value: out, transfer: out.map(b => b.data) }; },
    // A part of the castle (0) or of the cable car (1).
    *part({ of, i, lod }) { const b = (of ? cable : castle).part(i, lod); return { value: b, transfer: [b.data] }; },
    *under({ id, thin }) { const P = packed(under(id, thin, around), (x, z) => Math.min(1, Math.max(0, (offRoad(x, z) - 5) / 14))); return { value: P, transfer: [P.buffer] }; }
};
export { CELLS, land };
