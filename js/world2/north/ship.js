// T-046: the container ship and the tug. World frame for the ship (its bow to the east, the quay on its south side); the hull is
// lofted from sections. s runs 0..1 from the stern to the bow, k 0..1 from the keel line to the edge of the deck.
import { KIND, at, tiltZ, random } from './geo.js';
import { SIGN } from './paint.js';
import { PORT, SHIP as H, TUG } from './plan.js';
import { STEEL, DARK, WHITE, RED } from './cranes.js';

const NAVY = 0x17384c, BOTTOM = 0x7c2a20, BAND = 0xe6e2d6, KEEL = -2, ROPE = 0xd6cba6;
// The side is shaped on a smooth sheer line; the forecastle rises above it (k > 1), so that its step leaves no dent below.
const sheer = s => H.D + 1.3 * Math.max(0, s - 0.7) / 0.3, deckAt = s => sheer(s) + (s > 0.9 ? 3.0 * Math.min(1, (s - 0.9) / 0.012) : 0), edge = s => (deckAt(s) - KEEL) / (sheer(s) - KEEL);
function half(s, k) {
    let b = 1;
    if (s > 0.74) b *= Math.max(0, 1 - Math.pow((s - 0.74) / 0.26, 1.55 + 2.3 * k * k));
    if (s < 0.16) { const q = 1 - s / 0.16; b *= 1 - q * q * (0.72 - 0.66 * Math.min(1, k * 1.7)); }
    if (k < 0.15) b *= 0.9 + 0.1 * k / 0.15; return b * H.B;
}
const along = (s, k) => s * H.L + (s > 0.74 ? 11 * k * k * ((s - 0.74) / 0.26) ** 2 : 0) - (s < 0.1 ? 3.5 * k * (1 - s / 0.1) : 0);
const spot = (s, k, side, out = 0) => [H.x + along(s, k), KEEL + (sheer(s) - KEEL) * k, H.z + side * (half(s, k) + out)];
const station = t => t < 0.5 ? t * 1.3 : 0.65 + (1 - (1 - (t - 0.5) * 2) ** 1.6) * 0.35;
const kOf = (s, y) => (y - KEEL) / (sheer(s) - KEEL);
const normal = (s, k, side) => { const e = 0.004, a = spot(Math.max(0, s - e), k, side), b = spot(Math.min(1, s + e), k, side), c = spot(s, Math.max(0, k - e), side), d = spot(s, k + e, side), u = b.map((v, i) => v - a[i]), v = d.map((w, i) => w - c[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map(w => side * w / l); };

// part 0: stern to midships, 1: midships to bow; both together are the whole hull.
export function hull(g, from = 0, to = 1) {
    const NS = g.near ? 84 : 34, NY = g.near ? 9 : 4, rows = s => { const top = deckAt(s), r = [[KEEL, 0], [2.6, 0], [2.6, 1], [2.95, 1], [2.95, 2]]; for (let j = 1; j <= NY; j++) r.push([2.95 + (top - 2.95) * j / NY, 2]); return r; };
    g.of(KIND.HULL, () => {
        const list = []; for (let i = 0; i <= NS; i++) { const s = station(i / NS); if (s >= from - 1e-6 && s <= to + 1e-6) list.push(s); } if (to > 0.92) list.push(0.9, 0.912); list.sort((a, b) => a - b);
        if (list[0] > from) list.unshift(from); if (list[list.length - 1] < to) list.push(to);
        for (const side of [1, -1]) {
            let last = null;
            for (const s of list) {
                const now = rows(s).map(([y, c]) => { const k = kOf(s, y); return g.vertex(spot(s, k, side), normal(Math.min(s, 0.995), k, side), [BOTTOM, BAND, NAVY][c]); });
                if (last) for (let j = 0; j < now.length - 1; j++) { if (j === 1 || j === 3) continue; const a = last[j], b = now[j], c = now[j + 1], d = last[j + 1]; if (side > 0) { g.tri(a, b, c); g.tri(a, c, d); } else { g.tri(a, c, b); g.tri(a, d, c); } }
                last = now;
            }
        }
        if (from === 0) for (let j = 0, R = rows(0); j < R.length - 1; j++) { if (j === 1 || j === 3) continue; const a = kOf(0, R[j][0]), b = kOf(0, R[j + 1][0]); g.quad(spot(0, a, -1), spot(0, a, 1), spot(0, b, 1), spot(0, b, -1), [BOTTOM, BAND, NAVY][R[j][1]]); }
    });
    // Deck, and the bulwark seen from inside.
    let p = null; const D = g.near ? 60 : 20;
    for (let i = 0; i <= D; i++) {
        const s = Math.min(0.996, from + (to - from) * i / D), y = deckAt(s) - 1.1, k = kOf(s, y), a = spot(s, k, -1, -0.1), b = spot(s, k, 1, -0.1), t = [spot(s, edge(s), -1, -0.12), spot(s, edge(s), 1, -0.12)], q = { s, a, b, t };
        if (p) { g.quad(p.b, q.b, q.a, p.a, 0x7d3b2c); g.quad(p.a, q.a, q.t[0], p.t[0], 0x9aa3a6, null, [0, 0, 1]); g.quad(q.b, p.b, p.t[1], q.t[1], 0x9aa3a6, null, [0, 0, -1]); for (const side of [-1, 1]) { const u = spot(p.s, edge(p.s), side), v = spot(q.s, edge(q.s), side); g.beam(u, v, 0.34, 0.14, 0xd9d5c8); if (q.s < 0.9) g.rail(u, v, WHITE, 1.0, 2.2); } } p = q;
    }
}
// Letters and marks follow the plating.
function letters(g, uv, s0, s1, y0, y1, side, tilt = 0) {
    const n = g.near ? 10 : 3; g.of(KIND.SIGN, () => {
        for (let i = 0; i < n; i++) {
            const a = i / n, b = (i + 1) / n, S = t => side > 0 ? s0 + (s1 - s0) * t : s1 + (s0 - s1) * t, U = t => uv[0] + (uv[2] - uv[0]) * t, P = (t, y) => { const s = S(t), k = kOf(s, y + tilt * (s - s0)); return [spot(s, k, side, g.near ? 0.07 : 0.28), normal(s, k, side)]; };
            const v = [[a, y0, uv[3]], [b, y0, uv[3]], [b, y1, uv[1]], [a, y1, uv[1]]].map(([t, y, w]) => { const [q, m] = P(t, y); return g.vertex(q, m, NAVY, U(t), w); }); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]);
        }
    }, 255);
}
export function marks(g) {
    for (const side of [-1, 1]) {
        letters(g, SIGN.hull, 0.315, 0.575, 4.2, 11.6, side); letters(g, SIGN.ship, 0.868, 0.965, 11.2, 13.6, side, 9);
        if (g.near) for (const s of [0.09, 0.5, 0.86]) letters(g, SIGN.draught, s, s + 0.006, 0.6, 6.6, side);
    }
    g.push(at(H.x - 3.36, 9.6, H.z, -Math.PI / 2)); g.of(KIND.SIGN, () => { g.quad([-8, -1, 0], [8, -1, 0], [8, 1, 0], [-8, 1, 0], NAVY, SIGN.ship); g.quad([-4, -3, -0.3], [4, -3, -0.3], [4, -1.9, -0.25], [-4, -1.9, -0.25], NAVY, SIGN.home); }, 255); g.pop();
}

export function cargoDeck(g, cargo) {      // hatches and lashing bridges
    const y = H.D - 1.1; cargo.forEach(([X, n], i) => {
        g.box(X, y + 1.0, H.z, 12.4, 2.0, n * 2.5 + 0.4, 0x8a4a35, 'xXYzZ'); if (!i) return;
        const lx = X + 6.8; for (let k = 0; k <= n; k += 2) g.beam([lx, y, H.z + (k - n / 2) * 2.5], [lx, y + 8.2, H.z + (k - n / 2) * 2.5], 0.28, 0.28, 0xb9b4a6);
        for (const q of [4.9, 8.1]) { g.box(lx, y + q, H.z, 0.8, 0.1, n * 2.5 + 0.6, STEEL); g.rail([lx - 0.35, y + q, H.z - n * 1.25], [lx - 0.35, y + q, H.z + n * 1.25], WHITE, 1, 2.5); }
        if (g.near) g.small(() => { for (const s of [-1, 1]) for (const [a, b] of [[0, 4.9], [4.9, 0]]) g.beam([lx, y + a, H.z + s * (n * 1.25 - 2.5)], [lx, y + b, H.z + s * n * 1.25], 0.06, 0.06, 0xb9b4a6, 3); });
    });
}
export function house(g) {      // superstructure, funnel, lifeboat
    const y = H.D - 1.1, ax = H.x + 48, z = H.z, rnd = random(77), C = KIND.CLEAN, W = (yy, w, d, h, c = WHITE) => g.of(C, () => g.box(ax, yy + h / 2, z, w, h, d, c));
    for (let i = 0; i < 7; i++) {
        const yy = y + i * 3, w = 13 - (i > 4 ? 1.5 : 0), d = 27 - (i > 2 ? 4 : 0), dd = d / 2 + 0.7; W(yy, w, d, 2.9); W(yy + 2.86, 14.2 - (i > 4 ? 1.5 : 0), d + 1.4, 0.14, 0xc9c6bb);
        for (const s of [-1, 1]) g.rail([ax - 6.9, yy + 3, z + s * dd], [ax + 6.9, yy + 3, z + s * dd], WHITE, 1, 1.7);
        for (let k = 0; k < 9; k++) for (const s of [-1, 1]) g.pane(ax + s * (w / 2 + 0.03), yy + 1.6, z + (k - 4) * (i > 2 ? 2.4 : 2.8), 0.06, 0.85, 0.7, s > 0 ? 'X' : 'x', rnd() < 0.68 ? 230 : 0);
        for (let k = 0; k < 4; k++) for (const s of [-1, 1]) g.pane(ax - 4.2 + k * 2.8, yy + 1.6, z + s * (d / 2 + 0.03), 0.7, 0.85, 0.06, s > 0 ? 'Z' : 'z', rnd() < 0.6 ? 230 : 0);
        if (g.near && i < 6) g.small(() => { for (const s of [-1, 1]) { const e = i % 2 ? 1 : -1, zz = z + s * (dd - 0.35); g.beam([ax + 6.5 * e, yy + 3, zz], [ax + 2.6 * e, yy + 5.9, zz], 0.7, 0.1, 0xb9b6ac); } });
    }
    const b = y + 21; W(b, 10, 35, 0.3, 0xc9c6bb); W(b + 0.3, 8, 22, 3); g.pane(ax + 0.1, b + 2.1, z, 8.15, 1.15, 22.1, 'xXzZ', 90); g.of(C, () => { for (let k = -7; k <= 7; k++) g.box(ax + 4.2, b + 2.1, z + k * 1.5, 0.12, 1.2, 0.14, WHITE, 'XzZ'); }); W(b + 3.3, 9, 23, 0.3, 0xc9c6bb);
    for (const s of [-1, 1]) {
        for (const e of [-4.8, 4.8]) g.rail([ax + e, b + 0.3, z + s * 11], [ax + e, b + 0.3, z + s * 17.4], WHITE, 1.1, 1.2); g.rail([ax - 4.8, b + 0.3, z + s * 17.4], [ax + 4.8, b + 0.3, z + s * 17.4], WHITE, 1.1, 1.2); g.rail([ax - 4.4, b + 3.6, z + s * 11.4], [ax + 4.4, b + 3.6, z + s * 11.4], WHITE);
        g.beam([ax, b, z + s * 17], [ax, b - 5, z + s * 11.5], 0.3, 0.3, WHITE); g.lamp(ax + 3, b + 1, z + s * 17.5, 0.3, 0.4, 0.2, s > 0 ? 0x30ff80 : 0xff3020);
        for (const e of [-1, 1]) g.lamp(ax + e * 7.2, b - 0.1, z + s * 9, 0.5, 0.2, 0.7, 0xfff0d0, 1.2);
    }
    g.of(C, () => {
        g.beam([ax, b + 3.4, z], [ax, b + 13, z], 0.5, 0.5, WHITE, 10); for (const [h, w] of [[7, 5], [9.6, 3.4], [12, 2]]) g.beam([ax, b + h, z - w / 2], [ax, b + h, z + w / 2], 0.14, 0.14, WHITE);
        g.push(at(ax + 0.5, b + 7.6, z, 0.5)).box(0, 0, 0, 0.3, 0.25, 3.6, 0xf2f2ee); g.pop(); g.push(at(ax + 0.4, b + 10.2, z, -0.4)).box(0, 0, 0, 0.25, 0.2, 2.4, 0xf2f2ee); g.pop();
        for (const [dx, dz, r] of [[-2, 6, 0.9], [-2, -6.5, 0.7]]) g.ball(ax + dx, b + 4.4 + r, z + dz, r, WHITE, 16);
    }); g.lamp(ax, b + 13.2, z, 0.3, 0.3, 0.3, 0xffffff, 1);
    // Funnel. The space behind the first stack is the engine casing.
    const fx = H.x + 17; g.of(C, () => { g.box(fx, y + 8, z, 9, 16, 11, WHITE); g.box(fx, y + 17.4, z, 8, 6, 8.5, 0x1f4f86); g.box(fx, y + 18.2, z, 8.1, 1.5, 8.6, WHITE); g.box(fx, y + 20.6, z, 8.6, 0.5, 9.1, DARK); });
    for (const [a, c] of [[-1.6, -1.8], [1, -1], [-0.8, 1.4], [1.8, 2]]) g.cyl(fx + a, y + 21.8, z + c, 0.5, 2.6, 0x303336, 14); for (const s of [-1, 1]) g.rail([fx - 4.6, y + 16, z + s * 5.6], [fx + 4.6, y + 16, z + s * 5.6], WHITE);
    // Free-fall lifeboat on its slide, on the seaward side of the stern.
    const lz = z - 9; g.push(at(H.x + 3.5, y + 7.4, lz)).push(tiltZ(0.5)); const O = 0xe5601f;
    g.cyl(0, 0, 0, 1.35, 5.4, O, 16, 'x', 1.35, 0); for (const s of [-1, 1]) g.push([0, -s, 0, s, 0, 0, 0, 0, 1, s * 2.7, 0, 0]).ball(0, 0, 0, 1.35, O, 16, 1, 0), g.pop();
    g.box(1.6, 1.4, 0, 1.6, 0.8, 1.5, O); g.pane(1.6, 1.5, 0, 1.64, 0.4, 1.54, 'xXzZ'); for (const s of [-1, 1]) g.beam([-4.5, -1.6, s * 1.1], [4, -1.6, s * 1.1], 0.25, 0.3, WHITE, 0, true); g.pop(); g.pop();
    // Its stand: posts from the deck to the slide, tied with diagonals.
    const slide = q => y + 7.4 + Math.sin(0.5) * q - Math.cos(0.5) * 1.75, px = q => H.x + 3.5 + Math.cos(0.5) * q + Math.sin(0.5) * 1.75, foot = Math.max(H.x + 0.4, px(-3.6));
    for (const s of [-1, 1]) { const zz = lz + s * 1.1; for (const q of [-3.6, 0, 3.6]) g.beam([q < -3 ? foot : px(q), y, zz], [px(q), slide(q), zz], 0.32, 0.32, WHITE); g.beam([px(0), y + 0.4, zz], [px(3.6), slide(3.6) - 0.6, zz], 0.18, 0.18, WHITE); g.beam([foot, y + 0.4, zz], [px(0), slide(0) - 0.6, zz], 0.18, 0.18, WHITE); } for (const q of [0, 3.6]) g.beam([px(q), slide(q) - 1.4, lz - 1.1], [px(q), slide(q) - 1.4, lz + 1.1], 0.2, 0.2, WHITE);
    g.box(px(4.6), slide(4.6) - 0.1, lz, 1.6, 0.08, 3.2, STEEL); g.rail([px(4.6) + 0.8, slide(4.6), lz - 1.6], [px(4.6) + 0.8, slide(4.6), lz + 1.6], WHITE, 1.05, 1); g.beam([px(4.6) + 0.6, y, lz + 1.4], [px(4.6) + 0.6, slide(4.6), lz + 1.4], 0.2, 0.2, WHITE);
}
export function bow(g) {
    const y = deckAt(0.95) - 1.1, x = H.x + H.L * 0.945, z = H.z;
    for (const s of [-1, 1]) {
        g.box(x, y + 0.5, z + s * 3.4, 3.2, 0.3, 1.8, STEEL); g.cyl(x, y + 1.25, z + s * 3.4, 0.75, 1.5, 0x3f6e58, 18, 'z'); for (const e of [-0.8, 0.8]) g.cyl(x, y + 1.25, z + s * 3.4 + e, 1.0, 0.1, 0x3f6e58, 20, 'z'); for (const e of [-1.4, 1.4]) g.cyl(x + 3.6 + e * 0.4, y + 0.5, z + s * 5.2, 0.25, 1, DARK, 12);
        // Anchor in its pocket.
        const S = 0.952, p = spot(S, 0.72, s, 0.12); g.box(p[0], p[1], p[2], 1.5, 2.0, 0.4, 0x24282b); g.box(p[0], p[1] - 0.9, p[2] + s * 0.2, 2.2, 0.4, 0.4, 0x33383b); g.cyl(p[0], p[1] + 1.3, p[2], 0.55, 0.3, 0x1c1f21, 12, 'z');
    }
    g.beam([x - 5.5, y, z], [x - 5.5, y + 11, z], 0.45, 0.45, WHITE, 10); g.lamp(x - 5.5, y + 11.1, z, 0.3, 0.3, 0.3); g.beam([x - 5.5, y + 8, z - 1.6], [x - 5.5, y + 8, z + 1.6], 0.12, 0.12, WHITE);
    for (const [a, c] of [[-10, -4], [-10, 4], [-13, 0]]) g.of(KIND.PAINT, () => g.cyl(x + a, y + 0.9, z + c, 0.7, 1.8, 0x3f6e58, 14));
}
// Mooring lines from the bow and the stern to the bollards of the quay, and the gangway.
export function lines(g) {
    const bollard = x => { const n = Math.round((x - PORT.x0 - 12) / 24); return [PORT.x0 + 12 + 24 * n, PORT.level + 0.62, PORT.face + 1.05]; };
    const rope = (a, b, sag) => { let q = a; const n = g.near ? 10 : 5; for (let i = 1; i <= n; i++) { const t = i / n, p = a.map((v, k) => v + (b[k] - v) * t); p[1] -= sag * 4 * t * (1 - t); g.beam(q, p, 0.1, 0.1, ROPE, 4); q = p; } };
    g.small(() => { for (const [s, dx] of [[0.965, 44], [0.955, 44], [0.94, 20], [0.93, -26], [0.012, -50], [0.022, -50], [0.05, -20], [0.07, 34]]) { const p = spot(s, edge(s), 1); p[1] -= 0.35; rope(p, bollard(p[0] + dx), 0.8); } });
    const a = [H.x + 76, deckAt(0.3) - 0.8, H.z + H.B + 0.4], b = [H.x + 56, PORT.level + 0.4, H.z + H.B + 1.5]; b[2] = Math.max(b[2], PORT.face + 1.9); a[2] = H.z + H.B + 0.5;
    g.beam(a, b, 1, 0.15, 0xb9bdbd, 0, true); for (const e of [-0.45, 0.45]) g.rail([a[0], a[1], a[2] + e], [b[0], b[1], b[2] + e], WHITE);
}

export function tug(g) {
    g.push(at(TUG.x, 0, TUG.z, TUG.turn)); const O = [[-14, -4.6], [-4, -4.9], [6, -5], [10.5, -4.1], [13.6, -2.4], [15.3, 0], [13.6, 2.4], [10.5, 4.1], [6, 5], [-4, 4.9], [-14, 4.6], [-15, 2.4], [-15.2, 0], [-15, -2.4]];
    const band = (y0, y1, s, t, c, top = false) => { const n = O.length; for (let i = 0; i < n; i++) { const a = O[i], b = O[(i + 1) % n]; g.quad([b[0] * s, y0, b[1] * s], [a[0] * s, y0, a[1] * s], [a[0] * t, y1, a[1] * t], [b[0] * t, y1, b[1] * t], c); } if (top) { const j = O.map(p => g.vertex([p[0] * t, y1, p[1] * t], [0, 1, 0], c)); for (let i = 1; i < n - 1; i++) g.tri(j[0], j[i + 1], j[i]); } };
    band(-1, 0.7, 0.92, 0.97, BOTTOM); band(0.7, 2.0, 0.97, 1, 0x1c2023); g.of(KIND.RUBBER, () => band(2.0, 2.4, 1.035, 1.035, 0x141618, true)); band(2.4, 2.72, 1.0, 1.01, 0x1c2023, false); band(2.6, 2.74, 1.01, 1.01, 0xd9d5c8, true);
    // Bulwark, higher at the bow.
    for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length], h = p => 3.3 + Math.max(0, p[0]) * 0.055, c = 0x1c2023; g.quad([b[0], 2.7, b[1]], [a[0], 2.7, a[1]], [a[0], h(a), a[1]], [b[0], h(b), b[1]], c); g.quad([a[0] * 0.985, 2.7, a[1] * 0.97], [b[0] * 0.985, 2.7, b[1] * 0.97], [b[0] * 0.985, h(b), b[1] * 0.97], [a[0] * 0.985, h(a), a[1] * 0.97], 0xb9b4a6); g.beam([a[0] * 0.99, h(a), a[1] * 0.985], [b[0] * 0.99, h(b), b[1] * 0.985], 0.2, 0.1, RED); }
    g.of(KIND.CLEAN, () => { g.box(-0.5, 4.1, 0, 12, 2.9, 6.2, WHITE); g.box(-0.5, 5.6, 0, 12.8, 0.15, 7, 0xc9c6bb); g.box(1.6, 7, 0, 5.4, 2.7, 4.6, WHITE); g.box(1.6, 8.45, 0, 6.2, 0.18, 5.4, RED); g.beam([1, 8.5, 0], [1, 14, 0], 0.22, 0.22, WHITE, 8); g.beam([1, 12, -1.3], [1, 12, 1.3], 0.1, 0.1, WHITE); });
    g.pane(1.6, 7.4, 0, 5.5, 1.1, 4.7, 'xXzZ', 120); if (g.near) g.of(KIND.CLEAN, () => { for (const s of [-1, 1]) { for (const a of [-1.8, 0, 1.8]) g.box(1.6 + a, 7.4, s * 2.36, 0.12, 1.12, 0.06, WHITE); for (const b of [-1.1, 1.1]) g.box(1.6 + s * 2.76, 7.4, b, 0.06, 1.12, 0.12, WHITE); } });
    for (const s of [-1, 1]) {
        for (let k = 0; k < 4; k++) g.pane(-4.5 + k * 2.6, 4.3, s * 3.12, 0.8, 0.8, 0.06, s > 0 ? 'Z' : 'z', 210); g.rail([-6.8, 5.7, s * 3.4], [5.8, 5.7, s * 3.4], WHITE, 0.95, 1.5); g.of(KIND.CLEAN, () => g.cyl(-4.4, 7.4, s * 2, 0.55, 3.6, RED, 16)); g.cyl(-4.4, 9.1, s * 2, 0.57, 0.5, DARK, 16);
        g.of(KIND.SIGN, () => { const y0 = 1.05, y1 = 1.95, z = 4.99, q = SIGN.tug; s > 0 ? g.quad([-3, y0, z], [3, y0, z], [3, y1, z + 0.06], [-3, y1, z + 0.06], 0x1c2023, q) : g.quad([3, y0, -z], [-3, y0, -z], [-3, y1, -z - 0.06], [3, y1, -z - 0.06], 0x1c2023, q); }, 255);
        g.lamp(1.6, 8.7, s * 2.4, 0.3, 0.3, 0.3, s > 0 ? 0x30ff80 : 0xff3020, 0.7);
    }
    g.lamp(1, 14, 0, 0.25, 0.3, 0.25); g.lamp(-4.9, 5.2, 0, 0.1, 0.3, 0.6); g.box(9.5, 3.4, 0, 1.6, 1.2, 2.6, 0x3f6e58); g.cyl(9.5, 3.9, 0, 0.6, 2, 0x3f6e58, 16, 'z'); g.box(-10, 3.4, 0, 0.5, 1.4, 2.2, 0x33383b); g.cyl(-9, 3.2, 0, 0.5, 1, DARK, 12);
    // Tyres round the bow and along the sides.
    g.of(KIND.RUBBER, () => { for (let k = 0; k < 9; k++) { const a = -1.1 + k * 0.275; g.push(at(4.5 + Math.cos(a) * 11.0, 1.6, Math.sin(a) * 5.3, -a + Math.PI / 2)).ring(0.55, 0.2, 0x141618, 14, 7); g.pop(); } for (const s of [-1, 1]) for (const x of [-11, -7.5]) g.push(at(x, 1.6, s * 4.95)).ring(0.55, 0.2, 0x141618, 14, 7), g.pop(); });
    g.pop();
}
