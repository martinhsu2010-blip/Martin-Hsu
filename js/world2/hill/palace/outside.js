// T-057 stage C: what the halls add to the outside of the castle: the two small houses that join its buildings, and the stone round the doors.
// In the manner and with the tools of ../castle.js; HIGH is the ward, axes of the castle.
import { CASTLE, HIGH } from '../summit.js';
import { Mason, C, shade, frame, sides, ASHLAR, SMOOTH, GILT } from '../masonry.js';
import { light } from '../castle.js';
import { T, TOWER, ROUND_GATES, POSTS } from './plan.js';

const y = HIGH, DEG = Math.PI / 180;
// A doorway: the front with its arch where carve.js took out a square, mouldings, a stone on top. deep: how thick the front is.
function portal(K, F, hole, half, top, deep, { proud = 0.12, steps = 0 } = {}) {
    const m = SMOOTH; K.wall(F, -half, half, hole.y - 0.1, top, [hole], C.PALE, m, proud); K.reveal(F, hole, deep, shade(C.PALE, 0.94), m, proud);
    for (const e of [-1, 1]) { const a = e * half; K.poly([K.at(F, a, hole.y - 0.1, proud), K.at(F, a, hole.y - 0.1, -0.5), K.at(F, a, top, -0.5), K.at(F, a, top, proud)], K.dir(F, e, 0, 0), C.PALE, m); } K.box(F, -half - 0.1, half + 0.1, top, top + 0.16, -0.4, proud + 0.14, C.PALE, m, 'w');
    K.mould(F, hole, 0.2, 0.1, C.PALE, m, proud); if (!K.lod) { K.mould(F, { ...hole, w: hole.w + 0.44, h: hole.h + 0.22 }, 0.09, 0.05, C.PALE, m, proud); const s = hole.y + hole.h; K.box(F, -0.14, 0.14, s - 0.08, Math.min(top, s + 0.36), proud, proud + 0.2, C.PALE, m, 'w'); }
    for (let i = 0; i < steps; i++) K.box(F, -half - 0.2 * i, half + 0.2 * i, hole.y - 0.3, hole.y - 0.02 - 0.12 * i, 0, 0.5 + 0.3 * i, C.GREY, m, 'bw');
}
const PARTS = {
    // Between the palace and its west wing: two floors, a gallery of windows on both sides.
    link(K) {
        const S = sides(-9, 43.5, -3, 48.4), top = y + 17.3; for (const F of [S.N, S.S]) {
            const H = [K.window(F, 0, y + 2.2, 1.5, 2.6, 'two', { hood: 1 }), K.window(F, 0, y + 12.9, 1.3, 2.4, 'two', { hood: 1, key: 1 })].filter(Boolean); K.wall(F, -3, 3, y - 1, top, H, C.WHITE, ASHLAR);
            K.box(F, -3, 3, y - 1, y + 0.75, 0, 0.3, C.PALE, SMOOTH); if (K.lod < 2) K.poly([K.at(F, -3, y + 0.75, 0.3), K.at(F, 3, y + 0.75, 0.3), K.at(F, 3, y + 0.95, 0), K.at(F, -3, y + 0.95, 0)], K.dir(F, 0, 0.8, 0.6), C.PALE, SMOOTH);
            for (const [v, h, o] of [[6.4, 0.4, 0.24], [11.9, 0.4, 0.24]]) K.box(F, -3, 3, y + v - h, y + v, 0, o, C.PALE, SMOOTH); if (!K.lod) K.arcade(F, -2.7, 2.7, y + 7.2, 3.2, 1.8); if (K.lod < 2) for (const e of [-1, 1]) { K.box(F, e * 2.62 - 0.36, e * 2.62 + 0.36, y, y + 11.5, 0, 0.3, C.WHITE, ASHLAR, 'bw'); }
            const L = F === S.N ? [[-9, 43.5], [-3, 43.5]] : [[-3, 48.4], [-9, 48.4]]; K.corbels(L, false, top - 0.2, 0.9, 0.36, 0.8); K.battlement(L, false, top + 0.7, { d: 0.36, th: 0.45, low: 0.55, high: 0.75, w: 1.3 });
        }
        K.poly([[-9, top + 0.5, 43.5], [-3, top + 0.5, 43.5], [-3, top + 0.5, 48.4], [-9, top + 0.5, 48.4]], [0, 1, 0], C.GREY, SMOOTH);
    },
    // From the library to the great tower: a covered bridge on an arch.
    bridge(K) {
        const S = sides(-22, 22, -18, 26), top = y + 16.4, arch = { s: 0, y: y + 1, w: 3.5, h: 9.6, open: true }; for (const F of [S.W, S.E]) {
            const H = [K.window(F, 0, y + 13.2, 1.1, 2.2, 'two', { hood: 1, key: 1 })].filter(Boolean); K.wall(F, -2, 2, y + 8.85, top, [...H, arch], C.WHITE, ASHLAR); if (K.lod < 2) K.mould(F, arch, 0.32, 0.12, C.PALE, SMOOTH, 0, 0.1);
            K.box(F, -2, 2, y + 11.7, y + 12.0, 0, 0.22, C.PALE, SMOOTH); const L = F === S.W ? [[-22, 26], [-22, 22]] : [[-18, 22], [-18, 26]]; K.corbels(L, false, top - 0.4, 0.7, 0.3, 0.7); K.box(F, -2, 2, top + 0.2, top + 0.45, 0, 0.42, C.PALE, SMOOTH);
        }
        K.reveal(S.W, { ...arch, y: y + 8.85, h: 1.75, open: true }, 4, C.WHITE, ASHLAR); K.roof(-22, 22, -18, 26, 'z', top + 0.4, top + 2.9, { over: 0.35, crest: true, ends: 0 });
    },
    doors(K) {
        // The front door of the palace: its arch, less the oak; the other doors with a surround each.
        const F = frame(10, 34, 0, -1), door = { s: 0, y: y + 0.9, w: 3.2, h: 5.4 }; K.wall(F, -1.6, 1.6, y + 0.9, y + 6.3, [door], C.WHITE, ASHLAR, 0.004);
        for (const x of POSTS.x) { const f = y + POSTS.y, n = K.pick(16, 10, 6); K.lathe(x, POSTS.z, [[0.24, f - 0.3], [0.24, f + 0.16], [0.17, f + 0.24], [0.135, f + 0.74], [0.20, f + 0.80], [0.20, f + 0.87], [0.09, f + 0.91]], n, C.PALE, SMOOTH); K.lathe(x, POSTS.z, [[0.07, f + 0.90], [0.125, f + 0.96], [0.155, f + 1.05], [0.125, f + 1.14], [0.02, f + 1.20]], n, C.GILT, GILT); }
        portal(K, frame(-20, 22.05, 0, 1), { s: 0, y, w: 1.9, h: 3.4, open: true }, 1.5, y + 4.1, 1.2, { proud: 0.72 });
        for (const g of ROUND_GATES) { const a = g.a * DEG, r = g.c === TOWER ? 4.95 : 3.35, c = Math.cos(a), s = Math.sin(a), top = g.y0 === T ? 3.3 : 3.2; portal(K, frame(g.c.x + c * r, g.c.z + s * r, c, s), { s: 0, y: y + g.y0, w: 2 * g.half - 0.1, h: g.y1 - g.y0 - 0.05, open: true }, g.half + 0.45, y + g.y0 + top, g.c === TOWER ? 1.05 : 0.75); }
    }
};
export const NAMES = Object.keys(PARTS);
const BOXES = { link: [-9.6, -1, 42.9, -2.4, 19.2, 49], bridge: [-22.6, 0, 21.8, -17.4, 20.5, 26.2], doors: [-26, -0.5, 9, 31, T + 4, 40] };
export const BOUNDS = NAMES.map(k => { const b = BOXES[k]; return [b[0] + CASTLE.x, b[1] + HIGH, b[2] + CASTLE.z, b[3] + CASTLE.x, b[4] + HIGH, b[5] + CASTLE.z]; });
export function outside(i, lod) { const K = new Mason(lod, CASTLE.x, CASTLE.z, light); PARTS[NAMES[i]](K); return K.block(); }
