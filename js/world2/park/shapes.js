// T-060: shapes beyond the plain ones of kit.js that several builders share: skins over ribs, figures, lamps, fences, seats.
import { TAU } from './plan.js';
import { KIND, unit, cross, sub, add, hex, tint } from './kit.js';
export const C = { cream: hex(0xf6ead2), gold: hex(0xe0a93a), red: hex(0xc42832), navy: hex(0x2a2f6b), purple: hex(0x6a3fb0), pink: hex(0xf08fb8), teal: hex(0x1f9aa0), blue: hex(0x2a6fc8), sky: hex(0x8fd0ee), green: hex(0x2f8a4a), lime: hex(0x9ccc3c), orange: hex(0xee7a22), yellow: hex(0xf7c62f), white: hex(0xf4f4f0), steel: hex(0xb8bec6), dark: hex(0x26262c), black: hex(0x141418), wood: hex(0x9a6a40), plank: hex(0xb08a5c), brown: hex(0x5f3d24), stone: hex(0xbdb3a2), grey: hex(0x8a8d92), brick: hex(0xa8563c), rose: hex(0xf6d3dc), warm: hex(0xffd9a0), rock: hex(0x9a8468), sand: hex(0xe8d3a0) };
export const PAL = [C.red, C.blue, C.yellow, C.green, C.orange, C.purple, C.teal, C.pink];
// A skin over ribs: S = rows of points [x, y, z] of the same count; smooth. loop: each rib is closed; caps: ends filled.
export function loft(K, S, { loop = true, caps = false } = {}) {
    const m = S.length, n = S[0].length, at = (i, k) => S[Math.max(0, Math.min(m - 1, i))][loop ? (k + n) % n : Math.max(0, Math.min(n - 1, k))], V = []; let len = 0;
    for (let i = 0; i < m; i++) { if (i) len += Math.hypot(...sub(at(i, 0), at(i - 1, 0))); const row = []; let s = 0; for (let k = 0; k < n + (loop ? 1 : 0); k++) { if (k) s += Math.hypot(...sub(at(i, k), at(i, k - 1))); const u = sub(at(i + 1, k), at(i - 1, k)), v = sub(at(i, k + 1), at(i, k - 1)), q = cross(v, u); row.push(K.v(at(i, k), unit(q), s, len)); } V.push(row); }
    for (let i = 1; i < m; i++) for (let k = 0; k < V[0].length - 1; k++) { K.tri(V[i - 1][k], V[i][k + 1], V[i][k]); K.tri(V[i - 1][k], V[i - 1][k + 1], V[i][k + 1]); }
    if (caps) for (const [i, e] of [[0, 1], [m - 1, -1]]) { const R = S[i], c = R.reduce((a, p) => add(a, p, 1 / n), [0, 0, 0]), nn = unit(sub(S[i][0], S[i ? i - 1 : 1][0])), a = K.v(c, nn), E = R.map(p => K.v(p, nn)); for (let k = 0; k < n; k++) { const j = (k + 1) % n; e > 0 ? K.tri(a, E[j], E[k]) : K.tri(a, E[k], E[j]); } }
}
// An oval rib across z: half width w, from y0 to y1, more or less square (p > 2).
export const rib = (z, w, y0, y1, n = 10, p = 2.6, x = 0) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, c = Math.cos(a), s = Math.sin(a), q = 2 / p; return [x + Math.sign(c) * Math.pow(Math.abs(c), q) * w, (y0 + y1) / 2 + Math.sign(s) * Math.pow(Math.abs(s), q) * (y1 - y0) / 2, z]; });
// Bench, bin, lamps: at the origin of the frame, front to +z.
export function bench(K, lod) { K.pen(C.plank, KIND.WOOD, 20); if (lod) { K.box(-0.9, 0.4, -0.25, 0.9, 0.48, 0.22, 'yxXz'); K.quad([-0.9, 0.5, -0.28], [0.9, 0.5, -0.28], [0.9, 0.92, -0.34], [-0.9, 0.92, -0.34]); return; } for (const z of [-0.16, 0, 0.16]) K.cube(0, 0.45, z, 0.92, 0.022, 0.065); for (const y of [0.64, 0.82]) K.cube(0, y, -0.27 - (y - 0.64) * 0.25, 0.92, 0.06, 0.02); K.pen(C.dark, KIND.METAL, 60); for (const s of [-0.72, 0.72]) { K.bar([s, 0, 0.18], [s, 0.43, 0.16], 0.03); K.bar([s, 0, -0.2], [s, 0.9, -0.36], 0.03); K.bar([s, 0.42, -0.24], [s, 0.42, 0.2], 0.03, 0.02); K.bar([s, 0.64, -0.26], [s, 0.64, 0.14], 0.03, 0.02); } }
export function bin(K, c, lod) { K.pen(c, KIND.PAINT, 60); K.lathe(0, 0, [[0.26, 0], [0.30, 0.9]], lod ? 6 : 10); K.pen(C.dark, KIND.METAL, 60); K.lathe(0, 0, [[0.33, 0.9], [0.33, 0.98], [0.2, 1.16], [0, 1.2]], lod ? 6 : 10); }
// Lamps by land; the light itself at `top` metres (show.js draws its glow). 0 garden, 1 fairy, 2 speed, 3 water, 4 west, 5 future.
export const LAMP_TOP = [4.1, 3.6, 6.4, 3.9, 3.7, 4.6];
export function lamp(K, land, lod) {
    const n = lod ? 5 : 8, glow = c => K.pen(c, KIND.LIGHT, 200); if (land === 2) { K.pen(C.steel, KIND.METAL, 90); K.pole(0, 0, 6.6, 0, 0.09, n, 0.06); K.bar([0, 6.5, 0], [0, 6.7, 1.0], 0.05, 0.05); glow(C.white); K.cube(0, 6.62, 1.15, 0.16, 0.05, 0.34); return; }
    if (land === 5) { K.pen(C.white, KIND.PAINT, 120); K.lathe(0, 0, [[0.22, 0], [0.1, 0.8], [0.07, 4.2], [0.03, 5.1]], n); glow(hex(0x9fe8ff)); K.lathe(0, 0, [[0.34, 4.42], [0.42, 4.56], [0.34, 4.70]], lod ? 8 : 14); if (!lod) K.lathe(0, 0, [[0.34, 4.70], [0.27, 4.56], [0.34, 4.42]], 14); return; }
    if (land === 4) { K.pen(C.brown, KIND.WOOD, 10); K.bar([0, 0, 0], [0, 3.9, 0], 0.09); K.bar([0, 3.7, 0], [0, 3.7, 0.7], 0.06); K.bar([0, 3.1, 0], [0, 3.7, 0.45], 0.05); glow(C.warm); K.lathe(0, 0.6, [[0.1, 3.18], [0.14, 3.3], [0.1, 3.5]], n); K.pen(C.black, KIND.METAL, 60); K.lathe(0, 0.6, [[0.2, 3.5], [0.05, 3.66]], n); return; }
    if (land === 3) { K.pen(C.plank, KIND.WOOD, 10); K.lathe(0, 0, [[0.11, 0], [0.08, 3.5]], n); glow(C.warm); K.lathe(0, 0, [[0.16, 3.5], [0.26, 3.74], [0.26, 3.98], [0.12, 4.2]], n); K.pen(C.brown, KIND.WOOD, 10); K.lathe(0, 0, [[0.34, 4.12], [0.02, 4.42]], n); return; }
    if (land === 1) { K.pen(hex(0x8a5a9c), KIND.PAINT, 60); const P = [[0, 0, 0], [0, 1.8, 0], [0, 3.1, 0.05], [0, 3.9, 0.35], [0, 4.05, 0.8], [0, 3.85, 1.0]]; K.tube(P, 0.06, lod ? 4 : 6); K.lathe(0, 0, [[0.2, 0], [0.1, 0.3]], n); glow(hex(0xffc9e4)); K.ball(0, 3.55, 1.0, 0.24, n, lod ? 3 : 6); K.pen(C.gold, KIND.METAL, 90); K.lathe(0, 1.0, [[0.22, 3.68], [0.05, 3.9]], n); return; }
    K.pen(hex(0x1d3a30), KIND.METAL, 60); K.lathe(0, 0, [[0.24, 0], [0.2, 0.25], [0.09, 0.5], [0.07, 3.3], [0.12, 3.36], [0.05, 3.5]], n); K.bar([-0.55, 3.62, 0], [0.55, 3.62, 0], 0.03); if (!lod) for (const s of [-1, 1]) K.tube([[0, 3.2, 0], [0.3 * s, 3.3, 0], [0.5 * s, 3.6, 0]], 0.022, 4); glow(C.warm); for (const s of [-0.55, 0, 0.55]) K.ball(s, s ? 3.88 : 4.2, 0, 0.2, n, lod ? 3 : 6);
}
// A fence along points [x, y, z] of the ground; style: 0 white pickets, 1 iron, 2 split rail, 3 guard rail, 4 glass and steel.
export function fence(K, Q, style, lod, h = 1) {
    for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l < 0.05) continue; const up = (p, y) => [p[0], p[1] + y, p[2]], at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        if (lod > 1) { K.pen(style === 1 ? C.dark : style === 0 ? C.white : style === 4 ? C.steel : C.wood, KIND.NET, 2); K.sheet(up(a, 0), up(b, 0), up(b, h), up(a, h)); continue; }
        if (style === 0) { K.pen(C.white, KIND.WOOD, 20); for (const y of [0.3, 0.72]) K.strip(up(a, y * h), up(b, y * h), 0.04); const n = Math.max(1, Math.round(l / (lod ? 0.5 : 0.2))); for (let k = 0; k < n; k++) { const p = at((k + 0.5) / n), t = [(b[0] - a[0]) / l * 0.05, 0, (b[2] - a[2]) / l * 0.05]; K.sheet(add(p, t, -1), add(p, t), add(up(p, h), t), add(up(p, h), t, -1)); } }
        else if (style === 1) { K.pen(C.dark, KIND.METAL, 60); K.bar(up(a, 0), up(a, h + 0.12), 0.035); for (const y of [0.12, h]) K.bar(up(a, y), up(b, y), 0.02); const n = Math.max(1, Math.round(l / (lod ? 0.6 : 0.24))); for (let k = 1; k < n; k++) K.strip(up(at(k / n), 0.1), up(at(k / n), h), 0.011); }
        else if (style === 2) { K.pen(C.wood, KIND.WOOD, 10); K.bar(up(a, -0.1), up(a, h + 0.1), 0.07); for (const y of [0.42, 0.85]) K.bar(up(a, y * h), up(b, y * h), 0.045); }
        else if (style === 3) { K.pen(C.steel, KIND.METAL, 80); K.bar(up(a, 0), up(a, h), 0.05); K.bar(up(a, h * 0.7), up(b, h * 0.7), 0.03, 0.14); }
        else { K.pen(C.steel, KIND.METAL, 110); K.bar(up(a, 0), up(a, h), 0.03); K.bar(up(a, h), up(b, h), 0.03, 0.02); K.pen(hex(0x9fd4e4), KIND.GLASS, 0, 3); K.sheet(up(a, 0.1), up(b, 0.1), up(b, h - 0.08), up(a, h - 0.08)); }
    }
}
// A person in fibreglass or bronze: for statues and shows. Not a visitor.
export function figure(K, c, lod) { K.pen(c, KIND.METAL, 70); const n = lod ? 5 : 8; for (const s of [-0.1, 0.1]) K.tube([[s * 1.3, 0, 0.06], [s, 0.45, 0.03], [s, 0.86, 0]], q => 0.06 + 0.03 * q, n); K.lathe(0, 0, [[0.18, 0.82], [0.17, 1.05], [0.22, 1.3], [0.2, 1.42], [0.07, 1.5], [0.06, 1.56]], n); K.ball(0, 1.68, 0, 0.13, n, 6, 1.15); K.tube([[-0.2, 1.38, 0], [-0.34, 1.12, 0.05], [-0.3, 0.88, 0.16]], 0.045, n); K.tube([[0.2, 1.38, 0], [0.36, 1.62, 0.1], [0.42, 1.95, 0.14]], 0.045, n); }
export { hex, tint };
