// T-032 L3b-2: the buildings of the squares, own designs: a column over the river, a gate of three arches, a church
// with its clock tower, a market hall of iron and glass, kiosks, the pavilions of the park and the dome on the hill;
// the stone of the fountains; the strings of lights over the park. Positions come from place.js.
import { ground } from './land.js';
import { tile, plain, light, stripes, mapped, pic, shine, M, lin } from './mesh.js';
import { L } from './paint.js';
import { lights } from './houses.js';

const TAU = Math.PI * 2, COPPER = tile(L.ZINC, 0x6aa38c, 26), CREAM = tile(L.ASHLAR, 0xf0e7d4, 34), RED = 0xb23a34;
export const local = o => { const c = Math.cos(o.ry), s = Math.sin(o.ry), P = (u, y, v) => [o.x + u * c + v * s, o.y + y, o.z - u * s + v * c]; return { P, box: (g, u, y, v, hx, hy, hz, m, f = 'frblt') => { const p = P(u, y, v); g.box(p[0], p[1], p[2], hx, hy, hz, m, o.ry, f); } }; };
export const win = (hex, style, seed, top = 7) => ({ l: L.ASHLAR + 4 * style, k: 2, t: seed, p: 7 + 8 * top, c: lin(hex) });
// The four sides of a box as facades: bays along x and z, storeys v0 to v1.
export function block(g, o, u, v, hx, hz, y0, y1, m, bx, bz, v0, v1) { const { P } = local(o); for (const [a, b, n] of [[[-1, 1], [1, 1], bx], [[1, 1], [1, -1], bz], [[1, -1], [-1, -1], bx], [[-1, -1], [-1, 1], bz]]) g.quad(P(u + a[0] * hx, y0, v + a[1] * hz), P(u + b[0] * hx, y0, v + b[1] * hz), P(u + b[0] * hx, y1, v + b[1] * hz), P(u + a[0] * hx, y1, v + a[1] * hz), m, [[0, v0], [n, v0], [n, v1], [0, v1]]); }
// A wall with an arched opening of half width w and spring height s: from u0 to u1, faces +v and -v, thickness 2t.
export function archWall(g, o, u0, u1, y1, t, w, s, m, n = 8, v = 0) {
    const { P } = local(o), c = (u0 + u1) / 2, at = i => { const a = Math.PI * (1 - i / n); return [c + w * Math.cos(a), s + w * Math.sin(a)]; };
    for (const q of [1, -1]) {
        const F = (a, b, c1, d) => q > 0 ? g.panel(P(a[0], a[1], v + t), P(b[0], b[1], v + t), P(c1[0], c1[1], v + t), P(d[0], d[1], v + t), m) : g.panel(P(b[0], b[1], v - t), P(a[0], a[1], v - t), P(d[0], d[1], v - t), P(c1[0], c1[1], v - t), m);
        F([u0, 0], [c - w, 0], [c - w, y1], [u0, y1]); F([c + w, 0], [u1, 0], [u1, y1], [c + w, y1]);
        for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); F(a, b, [b[0], y1], [a[0], y1]); }
    }
    g.panel(P(c - w, 0, v + t), P(c - w, 0, v - t), P(c - w, s, v - t), P(c - w, s, v + t), m); g.panel(P(c + w, 0, v - t), P(c + w, 0, v + t), P(c + w, s, v + t), P(c + w, s, v - t), m);
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); g.panel(P(a[0], a[1], v + t), P(a[0], a[1], v - t), P(b[0], b[1], v - t), P(b[0], b[1], v + t), m); }
}
export const BUILD = {
    column(g, o, fine) {
        const { box } = local(o), n = fine ? 14 : 7; box(g, 0, 0.12, 0, 3.4, 0.42, 3.4, CREAM); box(g, 0, 0.72, 0, 2.7, 0.2, 2.7, CREAM); box(g, 0, 2.2, 0, 1.75, 1.3, 1.75, M.stone); box(g, 0, 3.7, 0, 2.05, 0.22, 2.05, CREAM, 'frbltu');
        g.turn(o.x, o.z, [[1.55, 3.9], [1.35, 4.3], [1.12, 4.7], [0.98, 18.6], [1.1, 19], [1.6, 19.9]].map(([r, y]) => [r, o.y + y]), n, CREAM); box(g, 0, 20.1, 0, 1.6, 0.22, 1.6, CREAM, 'frbltu');
        // A figure with a lantern: a draped cone, a head, two lifted arms, wings.
        const y = o.y + 20.3; g.turn(o.x, o.z, [[0.85, y], [0.6, y + 1.2], [0.34, y + 2.4], [0.42, y + 3], [0.12, y + 3.3]], 8, M.gold); g.turn(o.x, o.z, [[0, y + 3.2], [0.26, y + 3.5], [0.22, y + 3.8], [0, y + 3.95]], 6, M.gold);
        const { P } = local(o); g.tube([P(0.3, 23.2, 0), P(0.75, 24.1, 0), P(0.6, 25, 0)], 0.1, 4, M.gold); for (const q of [1, -1]) { g.panel(P(q * 0.2, 22.4, 0.25), P(q * 1.7, 23.6, 0.7), P(q * 1.5, 24.4, 0.75), P(q * 0.2, 23.2, 0.25), M.gold); g.panel(P(q * 1.7, 23.6, 0.7), P(q * 0.2, 22.4, 0.25), P(q * 0.2, 23.2, 0.25), P(q * 1.5, 24.4, 0.75), M.gold); }
        g.turn(P(0.6, 0, 0)[0], P(0.6, 0, 0)[2], [[0, o.y + 24.9], [0.24, o.y + 25.2], [0, o.y + 25.5]], 5, light(0xffd890, 130));
    },
    gate(g, o, fine) {
        const { P, box } = local(o), n = fine ? 10 : 5, t = 3.6, H = 14.5;
        archWall(g, o, -5.2, 5.2, H, t, 3.6, 7.2, CREAM, n); archWall(g, o, 5.2, 13.6, H, t, 2.1, 5.2, CREAM, n); archWall(g, o, -13.6, -5.2, H, t, 2.1, 5.2, CREAM, n);
        g.panel(P(13.6, 0, t), P(13.6, 0, -t), P(13.6, H, -t), P(13.6, H, t), CREAM); g.panel(P(-13.6, 0, -t), P(-13.6, 0, t), P(-13.6, H, t), P(-13.6, H, -t), CREAM);
        for (const q of [1, -1]) for (const u of [-13, -5.2, 5.2, 13]) { const p = P(u, 0, q * (t + 0.55)); if (fine) g.turn(p[0], p[2], [[0.62, o.y], [0.62, o.y + 1.2], [0.5, o.y + 1.4], [0.44, o.y + 10.6], [0.7, o.y + 11.4]], 8, M.stone); box(g, u, 11.7, q * (t + 0.4), 0.8, 0.35, 0.7, CREAM); }
        box(g, 0, 12.4, 0, 14.1, 0.4, t + 1, CREAM, 'frbltu'); box(g, 0, 14.6, 0, 14.3, 0.35, t + 0.7, CREAM, 'frbltu'); box(g, 0, 16.6, 0, 7.4, 1.8, t - 0.3, M.stone); box(g, 0, 18.5, 0, 7.8, 0.2, t, CREAM, 'frbltu');
        // Bronze boat with a sail on the attic: the city lives by the river.
        for (const q of [1, -1]) { const F = (a, b, c) => q > 0 ? g.facet(P(...a), P(...b), P(...c), M.bronze) : g.facet(P(...b), P(...a), P(...c), M.bronze); F([-2.6, 18.65, 0.4 * q], [2.8, 18.65, 0.4 * q], [3.6, 20.3, 0.1 * q]); F([-2.6, 18.65, 0.4 * q], [3.6, 20.3, 0.1 * q], [-3.2, 20.1, 0.1 * q]); F([-1.8, 19.8, 0.11 * q], [2, 19.8, 0.11 * q], [0.2, 24.4, 0.06 * q]); }
        for (const u of [-10.4, 10.4]) { const p = P(u, 0, 0); g.turn(p[0], p[2], [[1.1, o.y + 14.9], [0.9, o.y + 16.4], [0.35, o.y + 17], [1, o.y + 18.2], [0, o.y + 19]], 8, M.bronze); }
        if (fine) for (const u of [0, 9.4, -9.4]) { const [x, y, z] = P(u, u ? 6.4 : 9.6, 0); g.box(x, y, z, 0.22, 0.34, 0.22, M.lamp); g.box(x, y + 0.8, z, 0.02, 0.5, 0.02, M.iron, 0, 'frbl'); }
    },
    church(g, o, fine) {
        const { P, box } = local(o), m = { ...win(0xeadfc6, 1, 77, 2), p: 6 + 16 }, w = 7.4, h = 13, V = (u, y, v) => P(u, y, v);
        block(g, o, 0, 0, 16.6, w, -0.8, h, m, 6, 2, 0.9, 1.98);
        const r = tile(L.SLATE, 0x56616d, 24); g.quad(V(-17, h - 0.2, w + 0.5), V(17, h - 0.2, w + 0.5), V(17, h + 9, 0), V(-17, h + 9, 0), r); g.quad(V(17, h - 0.2, -w - 0.5), V(-17, h - 0.2, -w - 0.5), V(-17, h + 9, 0), V(17, h + 9, 0), r);
        g.facet(V(16.6, h, w), V(16.6, h, -w), V(16.6, h + 8.6, 0), CREAM); g.facet(V(-16.6, h, -w), V(-16.6, h, w), V(-16.6, h + 8.6, 0), CREAM);
        // Apse, buttresses with small caps, a round window over a deep door on the side to the square.
        const a = P(-16.6, 0, 0); g.turn(a[0], a[2], [[5, o.y - 0.8], [5, o.y + 9.5]], 10, { ...m, p: 6 + 8 }, 0.3); g.turn(a[0], a[2], [[5.3, o.y + 9.4], [0, o.y + 13]], 10, r, 0.3);
        if (fine) for (let i = 0; i < 6; i++) for (const q of [1, -1]) { const u = -13.8 + i * 5.53; if (q < 0 && Math.abs(u) < 3) continue; box(g, u, 5.2, q * (w + 0.5), 0.45, 6, 0.6, CREAM); const p = P(u, 0, q * (w + 0.5)); g.turn(p[0], p[2], [[0.7, o.y + 11.2], [0, o.y + 13.6]], 4, CREAM, Math.PI / 4 + o.ry); }
        box(g, 0, 7, -w - 0.3, 3.4, 7.8, 0.5, CREAM); g.facet(V(3.6, 14.8, -w - 0.8), V(-3.6, 14.8, -w - 0.8), V(0, 18.6, -w - 0.8), CREAM); { const R = 2.2, q = [[1, 9.4], [-1, 9.4], [-1, 13.8], [1, 13.8]].map(([u, y]) => V(u * R, y, -w - 0.83)); g.quad(...q, mapped(L.GOODS, 0xffffff, 60), pic('rose')); }
        box(g, 0, 2.2, -w - 0.55, 1.5, 3, 0.3, tile(L.WOOD, 0x6a4028, 20)); for (let i = 0; i < 3; i++) box(g, 0, 0.36 - i * 0.16 - 0.4, -w - 1 - i * 0.4, 2.6 + i * 0.4, 0.4, 0.4 + i * 0.2, CREAM);
    },
    clock(g, o, fine) {
        const { P, box } = local(o), w = 4.2, H = 33, m = { ...win(0xeadfc6, 1, 31, 7), p: 6 + 8 * 7 };
        block(g, o, 0, 0, w, w, -0.8, H, m, 1.0, 1.0, 0.92, 5.4); for (const y of [9, 18, 24.4]) box(g, 0, y, 0, w + 0.3, 0.25, w + 0.3, CREAM, 'frbltu'); box(g, 0, H + 0.3, 0, w + 0.7, 0.35, w + 0.7, CREAM, 'frbltu');
        // Four faces with the same time, a belfry, a steep copper helmet with corner spirelets.
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + o.ry, s = Math.sin(a), c = Math.cos(a), F = (u, y) => [o.x + c * u + s * (w + 0.14), o.y + y, o.z - s * u + c * (w + 0.14)]; g.box(o.x + s * (w + 0.04), o.y + 28.5, o.z + c * (w + 0.04), 2.75, 2.75, 0.09, CREAM, a, 'frltu'); g.quad(F(-2.5, 26), F(2.5, 26), F(2.5, 31), F(-2.5, 31), mapped(L.GOODS, 0xffffff, 150), pic('clock')); }
        g.turn(o.x, o.z, [[4.3, o.y + H + 0.6], [4.3, o.y + H + 5.4]], 8, { ...m, p: 6 + 8, t: 9 }, Math.PI / 8); g.turn(o.x, o.z, [[4.2, o.y + H + 5.3], [5.1, o.y + H + 5.3], [4, o.y + H + 8.6], [1.9, o.y + H + 11], [1.5, o.y + H + 13], [0, o.y + H + 21]], 8, COPPER, Math.PI / 8);
        if (fine) { for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = P(u * (w + 0.1), 0, v * (w + 0.1)); g.turn(p[0], p[2], [[0.9, o.y + H + 0.6], [0.9, o.y + H + 2.4], [0, o.y + H + 6]], 6, COPPER); } g.turn(o.x, o.z, [[0, o.y + H + 20.6], [0.35, o.y + H + 21], [0, o.y + H + 21.5]], 6, M.gold); }
        box(g, 0, 1.6, -w - 0.1, 1, 2.2, 0.2, tile(L.WOOD, 0x6a4028, 20));
    },
    hall(g, o, fine) {
        const { P, box } = local(o), hx = 21, hz = 11.5, e = 6.4, iron = plain(0x2f5a4c), V = P;
        for (const u of fine ? [-21, -14, -7, 0, 7, 14, 21] : [-21, 0, 21]) for (const v of [-hz, hz]) { box(g, u, e / 2, v, 0.24, e / 2, 0.24, iron, 'frbl'); if (fine) box(g, u, 0.45, v, 0.36, 0.45, 0.36, M.stone); }
        // Three roofs: two lower ones of zinc at the sides, a high one of glass in the middle with a lantern.
        const pane = shine(0x8fb0ae, 120), zinc = tile(L.ZINC, 0x9fb4ac, 26), slope = (v0, y0, v1, y1, m) => { const s = Math.sign(v0) || 1; if (s > 0) g.quad(V(-hx - 0.7, y0, v0), V(hx + 0.7, y0, v0), V(hx + 0.7, y1, v1), V(-hx - 0.7, y1, v1), m); else g.quad(V(hx + 0.7, y0, v0), V(-hx - 0.7, y0, v0), V(-hx - 0.7, y1, v1), V(hx + 0.7, y1, v1), m); if (s > 0) g.quad(V(hx + 0.7, y0 - 0.12, v0), V(-hx - 0.7, y0 - 0.12, v0), V(-hx - 0.7, y1 - 0.12, v1), V(hx + 0.7, y1 - 0.12, v1), M.pale); else g.quad(V(-hx - 0.7, y0 - 0.12, v0), V(hx + 0.7, y0 - 0.12, v0), V(hx + 0.7, y1 - 0.12, v1), V(-hx - 0.7, y1 - 0.12, v1), M.pale); };
        for (const q of [1, -1]) { slope(q * (hz + 0.9), e, q * 5.4, e + 2.6, zinc); g[q > 0 ? 'quad' : 'quad'](...(q > 0 ? [V(-hx, e + 2.4, 5.2), V(hx, e + 2.4, 5.2), V(hx, e + 4.4, 5.2), V(-hx, e + 4.4, 5.2)] : [V(hx, e + 2.4, -5.2), V(-hx, e + 2.4, -5.2), V(-hx, e + 4.4, -5.2), V(hx, e + 4.4, -5.2)]), pane); slope(q * 5.7, e + 4.4, 0, e + 7.4, pane); }
        for (const q of [1, -1]) { const N = fine ? 8 : 4, F = (v, y) => V(q * hx, y, v); for (let i = 0; i < N; i++) { const v0 = -5.4 + 10.8 * i / N, v1 = -5.4 + 10.8 * (i + 1) / N, h = v => e + 7.2 - Math.abs(v) / 5.4 * 2.8; const a = [F(v1, e + 0.3), F(v0, e + 0.3), F(v0, h(v0)), F(v1, h(v1))]; if (q > 0) g.quad(...a, pane); else g.quad(a[1], a[0], a[3], a[2], pane); if (fine) box(g, q * (hx + 0.05), (e + h(v0)) / 2 + 0.2, v0, 0.07, (h(v0) - e) / 2, 0.07, iron, 'frbl'); } box(g, q * hx, e + 0.15, 0, 0.16, 0.22, hz, iron, 'frbltu'); }
        for (const v of [-hz, hz]) box(g, 0, e - 0.1, v, hx, 0.24, 0.16, iron, 'frbltu');
        if (fine) { for (const u of [-14, -4.7, 4.7, 14]) for (const v of [-7, 7]) { const p = V(u, 5.2, v); g.turn(p[0], p[2], [[0, p[1] - 0.2], [0.42, p[1] - 0.2], [0.1, p[1] + 0.25]], 8, light(0xffdca8, 80)); g.box(p[0], p[1] + 1.65, p[2], 0.03, 1.5, 0.03, iron, 0, 'frbl'); } const p = V(0, e + 0.72, hz + 1.05), r = [Math.cos(o.ry), -Math.sin(o.ry)]; box(g, 0, e + 0.72, hz + 0.95, 6.4, 0.75, 0.08, iron); g.text('MARKET HALL', p[0], p[1], p[2], r, 1, 0x2f5a4c, 1); const q = V(0, e + 0.72, -hz - 1.05); box(g, 0, e + 0.72, -hz - 0.95, 6.4, 0.75, 0.08, iron); g.text('MARKET HALL', q[0], q[1], q[2], [-r[0], -r[1]], 1, 0x2f5a4c, 1); }
    },
    kiosk(g, o, fine) {
        const n = fine ? 8 : 6, y = o.y, m = plain([0x2f5a4c, 0x274a6a, 0x6a2f34][Math.abs(Math.round(o.x)) % 3]), r = 1.9, ph = o.ry + Math.PI / 8, { P, box } = local(o);
        g.turn(o.x, o.z, [[r, y - 0.3], [r, y + 1.05]], n, m, ph); if (fine) g.turn(o.x, o.z, [[r + 0.14, y + 1.0], [r + 0.14, y + 1.1], [r - 0.3, y + 1.1]], n, M.wood, ph); g.turn(o.x, o.z, [[r - 0.25, y + 1.05], [r - 0.25, y + 2.5]], n, light(0xffdfa8, 26), ph); g.turn(o.x, o.z, [[r, y + 2.5], [r, y + 3.05]], n, m, ph);
        g.turn(o.x, o.z, [[2.65, y + 2.65], [r, y + 3.05]], n, stripes(RED), ph); g.turn(o.x, o.z, [[2.1, y + 3], [1.7, y + 3.7], [0.8, y + 4.25], [0.18, y + 4.45], [0.1, y + 5]], n, COPPER, ph);
        if (fine) for (let k = 0; k < n; k++) { const a = ph + k / n * TAU; g.box(o.x + r * Math.sin(a), y + 1.75, o.z + r * Math.cos(a), 0.06, 0.75, 0.06, m, a, 'frbl'); } void P; void box;
    },
    bandstand(g, o, fine) {
        const y = o.y, n = fine ? 10 : 6, p = plain(0xf2ece0); g.turn(o.x, o.z, [[5.4, y - 0.4], [5.4, y + 0.35], [0.01, y + 0.36]], n, M.stone);
        for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU; g.box(o.x + 4.7 * Math.sin(a), y + 2.1, o.z + 4.7 * Math.cos(a), 0.09, 1.75, 0.09, p, a, 'frbl'); }
        g.turn(o.x, o.z, [[4.3, y + 3.65], [5.2, y + 3.65], [5.2, y + 4.1], [5.7, y + 4.1], [4.6, y + 5], [2.2, y + 5.9], [0.5, y + 6.3], [0.4, y + 7.1], [0, y + 7.9]], n * 2, COPPER); g.turn(o.x, o.z, [[0.01, y + 3.9], [4.4, y + 3.64]].reverse(), n, plain(0xdfe8e4)); if (fine) g.turn(o.x, o.z, [[0, y + 3.3], [0.3, y + 3.6], [0, y + 3.92]], 6, light(0xffe0b0, 120));
    },
    glasshouse(g, o, fine) {
        const { P, box } = local(o), hx = 8, hz = 4.4, pane = shine(0x7f9c98, 105), f = plain(0xf1eee4), y = 3.4, N = fine ? 6 : 3; box(g, 0, 0.1, 0, hx + 0.2, 0.55, hz + 0.2, M.stone);
        for (const [a, b] of [[[-hx, hz], [hx, hz]], [[hx, hz], [hx, -hz]], [[hx, -hz], [-hx, -hz]], [[-hx, -hz], [-hx, hz]]]) g.quad(P(a[0], 0.6, a[1]), P(b[0], 0.6, b[1]), P(b[0], y, b[1]), P(a[0], y, a[1]), pane);
        for (let i = 0; i < N; i++) { const A = k => { const t = Math.PI * k / N; return [-hz * Math.cos(t), y + 2.6 * Math.sin(t)]; }, a = A(i), b = A(i + 1); g.quad(P(-hx, a[1], -a[0]), P(hx, a[1], -a[0]), P(hx, b[1], -b[0]), P(-hx, b[1], -b[0]), pane); g.facet(P(hx, a[1], -a[0]), P(hx, y, 0), P(hx, b[1], -b[0]), pane); g.facet(P(-hx, y, 0), P(-hx, a[1], -a[0]), P(-hx, b[1], -b[0]), pane); }
        if (fine) { for (let k = 0; k <= 6; k++) for (const v of [hz + 0.02, -hz - 0.02]) box(g, -hx + k * hx / 3, 2, v, 0.06, 1.4, 0.05, f); box(g, 0, y, 0, hx + 0.12, 0.08, hz + 0.12, f, 'frbl'); for (let k = 0; k <= 4; k++) for (const u of [hx + 0.02, -hx - 0.02]) box(g, u, 2, -hz + k * hz / 2, 0.05, 1.4, 0.06, f); const s = P(0, 2.2, 0); g.box(s[0], s[1], s[2], hx - 0.6, 0.05, 0.2, light(0xffdca0, 120), o.ry, 'frbltu'); for (const u of [-5, 5]) box(g, u, 4.1, 0, 0.03, 1.95, 0.03, f, 'frbl'); }
    },
    theatre(g, o, fine) {
        const { P, box } = local(o), m = plain(0xa8323a), n = fine ? 10 : 6; box(g, 0, 0.45, 0, 5, 0.85, 3.7, tile(L.WOOD, 0x8a5a36, 22)); box(g, 0, 3, -2.9, 4.8, 1.8, 0.5, m); for (const q of [1, -1]) { box(g, q * 4.4, 3, 0, 0.5, 1.8, 3.2, m); box(g, q * 3.3, 3, 3.1, 0.65, 1.75, 0.2, stripes(0x7a1f28)); }
        box(g, 0, 4.4, 3.2, 4.9, 0.5, 0.2, plain(0xd8ac4e)); const c = [[5.3, 4.6], [3.2, 6], [0, 8]]; g.turn(o.x, o.z, c.map(([r, y]) => [r * 1.18, o.y + y]), n, stripes(RED)); g.turn(o.x, o.z, [[5.3 * 1.18, o.y + 4.2], [5.3 * 1.18, o.y + 4.62]], n, plain(0xd8ac4e)); const s = P(0, 3, -2.42); g.box(s[0], s[1], s[2], 2.6, 1.4, 0.04, light(0xffc070, 34), o.ry, 'f');
    },
    dome(g, o, fine) {
        // Phase 2 builds the hill; the dome itself is seen from the whole city.
        const y = o.y, n = fine ? 24 : 12, m = { ...win(0xeee3ca, 0, 12, 4), p: 7 + 8 * 4 };
        g.turn(o.x, o.z, [[31, y - 1.5], [31, y + 0.9], [29, y + 0.95], [29, y + 1.7], [27, y + 1.75], [20.8, y + 1.78]], n, M.stone); const q = P => g.turn(o.x, o.z, P.map(([r, h]) => [r, y + h]), n, CREAM);
        wallRing(g, o.x, o.z, 21, y + 1.2, y + 17, n, m, n, 0.95, 2); q([[21, 16.9], [22.2, 17], [22.2, 18.1], [16.4, 18.6]]); wallRing(g, o.x, o.z, 16.4, y + 18.4, y + 28, n, { ...m, t: 40 }, n, 1, 2); q([[16.4, 27.9], [17.6, 28], [17.6, 29.1], [15.9, 29.5]]);
        const D = Array.from({ length: fine ? 9 : 5 }, (_, i, a) => { const t = i / 8 * (a ? 8 / (fine ? 8 : 4) : 1); return [15.9 * Math.cos(t * 1.45), 29.4 + 18.5 * Math.sin(t * 1.45) / Math.sin(1.45)]; }); g.turn(o.x, o.z, D.map(([r, h]) => [r, y + h]), n, tile(L.ZINC, 0x64a088, 30));
        q([[2.6, 47.4], [2.6, 48.6], [2.0, 48.62]]); wallRing(g, o.x, o.z, 2.2, y + 48.6, y + 52.4, 8, light(0xffe2ac, 60), 8, 1, 2); g.turn(o.x, o.z, [[2, y + 52.3], [2.8, y + 52.3], [1.7, y + 53.8], [0.2, y + 55.2], [0.14, y + 58]], 8, M.gold);
        if (fine) for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU, x = o.x + 24.6 * Math.sin(a), z = o.z + 24.6 * Math.cos(a); g.turn(x, z, [[0.8, y + 1.7], [0.62, y + 2.4], [0.54, y + 14.6], [0.95, y + 15.6]], 7, CREAM); } if (fine) q([[23, 15.5], [26, 15.5], [26, 16.9], [21, 17.6]]);
        if (fine) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, P = D.map(([r, h]) => [o.x + (r + 0.12) * Math.sin(a), y + h, o.z + (r + 0.12) * Math.cos(a)]); g.tube(P, 0.28, 3, tile(L.ZINC, 0x7ab49c, 20)); }
    }
};
function wallRing(g, x, z, r, y0, y1, n, m, bays, v0, v1) { const P = (k, y) => [x + r * Math.sin(k / n * TAU), y, z + r * Math.cos(k / n * TAU)]; for (let k = 0; k < n; k++) g.quad(P(k, y0), P(k + 1, y0), P(k + 1, y1), P(k, y1), m, [[k * bays / n, v0], [(k + 1) * bays / n, v0], [(k + 1) * bays / n, v1], [k * bays / n, v1]]); }
export const special = (g, o, fine) => BUILD[o.kind](g, o, fine);

// ---- stone of the fountains: heights as in design() of ../fountains.js
export const RIM = { tiered: 0.72, ring: 0.52 };
export function basin(g, f, fine) {
    const n = fine ? 32 : 14, r = f.r, h = RIM[f.kind], T = (S, m) => g.turn(f.x, f.z, S.map(([a, y]) => [a, f.y + y]), n, m), k = r / 5.8;
    T([[r + 0.55, -0.4], [r + 0.55, 0.06], [r + 0.42, h - 0.14], [r + 0.55, h - 0.1], [r + 0.55, h], [r - 0.02, h], [r - 0.02, 0]], CREAM);
    if (f.kind !== 'tiered') return;
    const bowl = (y, q, d, stem) => T([[0.2 * q + 0.1, y - d - stem], [q * 0.13 + 0.08, y - d - stem * 0.4], [q * 0.18 + 0.12, y - d], [q * 0.62, y - d * 0.62], [q * 0.93, y - d * 0.2], [q, y - 0.02], [q, y + 0.015], [q * 0.955, y + 0.015], [q * 0.9, y - 0.1]].map(([a, b]) => [a * k, b * k]), CREAM);
    T([[1.5 * k, 0.3], [1.35 * k, 0.75 * k], [0.7 * k, 0.8 * k]], M.dark); bowl(2.1, 2.5, 0.62, 0.95); bowl(3.45, 1.55, 0.48, 0.9); bowl(4.5, 0.8, 0.36, 0.72);
}
// ---- strings of lights over the walks of the park with their posts
export function festoons(g, city) {
    const posts = new Set();
    for (const [a, b] of city.strings) { lights(g, a, b, 0.5, 0xffd48c, 6); for (const p of [a, b]) { const k = `${p[0].toFixed(1)},${p[2].toFixed(1)}`; if (posts.has(k)) continue; posts.add(k); const y = ground(p[0], p[2]); g.box(p[0], (y + p[1]) / 2 + 0.06, p[2], 0.045, (p[1] - y) / 2 + 0.1, 0.045, M.green, 0, 'frblt'); } }
}
export const postsOf = city => { const seen = new Set(), out = []; for (const s of city.strings) for (const p of s) { const k = `${p[0].toFixed(1)},${p[2].toFixed(1)}`; if (!seen.has(k)) { seen.add(k); out.push([p[0], p[2]]); } } return out; };
