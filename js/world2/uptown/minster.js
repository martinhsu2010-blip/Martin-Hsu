// T-050 stage 2: the minster of the uptown quarter: a high nave with aisles, transept and choir, a bell tower with a slate
// helm, a deep portal under a rose window that looks along Rose Lane to the old town. Own design. u: east, v: south.
import { tile, plain, mapped, pic, light, M } from '../oldtown/mesh.js';
import { L } from '../oldtown/paint.js';
import { local, win, block, archWall } from '../oldtown/squares.js';

const TAU = Math.PI * 2, STONE = tile(L.ASHLAR, 0xe6d6b8, 30), DARK = tile(L.ASHLAR, 0xc9b591, 26), SLATE = tile(L.SLATE, 0x55616e, 24), DOOR = tile(L.WOOD, 0x5a3420, 18), GOLD = M.gold;
export const SIZE = { front: 17, back: -17, nave: 5.4, aisle: 9.2, high: 17.5, low: 8.6, tower: [12.2, -13.4, 4.1, 37] };
const S = SIZE;
// What stops people, cars and the camera: [u, v, half u, half v, from, to].
export const BOXES = [[0, 0, 17, S.aisle, -1, 11], [0, 0, 17, S.nave, 0, 21], [-6, 0, 4.4, 11.8, -1, 19], [-20, 0, 3.4, 4.6, -1, 15], [S.tower[0], S.tower[1], S.tower[2] + 0.4, S.tower[2] + 0.4, -1, 40]];
const roof = (g, P, u0, u1, w, y, rise, m = SLATE) => { g.quad(P(u0, y, w), P(u1, y, w), P(u1, y + rise, 0), P(u0, y + rise, 0), m); g.quad(P(u1, y, -w), P(u0, y, -w), P(u0, y + rise, 0), P(u1, y + rise, 0), m); };
function minster(g, o, fine) {
    const { P, box } = local(o), glass = (seed, top) => ({ ...win(0xe6d6b8, 1, seed, top), p: 6 + 8 * top }), H = S.high, h = S.low;
    // Nave with its clerestory, aisles with lean-to roofs.
    block(g, o, 0, 0, 17, S.nave, h, H, glass(21, 2), 7, 1, 1, 1.98); roof(g, P, -17.4, 16.6, S.nave + 0.5, H - 0.2, 7.4);
    for (const q of [1, -1]) {
        const mid = q * (S.nave + S.aisle) / 2, w = (S.aisle - S.nave) / 2; block(g, o, 0, mid, 16.4, w, -1, h, glass(33, 2), 6, 1, 0.05, 1.98);
        const a = P(-16.7, h - 0.1, q * (S.aisle + 0.4)), b = P(16.7, h - 0.1, q * (S.aisle + 0.4)), c = P(16.7, h + 2.9, q * S.nave), d = P(-16.7, h + 2.9, q * S.nave); q > 0 ? g.quad(a, b, c, d, SLATE) : g.quad(b, a, d, c, SLATE);
        for (const u of [16.4, -16.4]) { const A = P(u, h, q * S.aisle), B = P(u, h, q * S.nave), C = P(u, h + 2.8, q * S.nave); (u > 0) === (q > 0) ? g.facet(A, B, C, STONE) : g.facet(B, A, C, STONE); }
        // Buttresses with their flying arches.
        for (let i = 0; i < 6; i++) {
            const u = -14.6 + i * 5.7; if (Math.abs(u + 6) < 5) continue;
            box(g, u, 4.6, q * (S.aisle + 0.45), 0.5, 5.6, 0.75, DARK); if (!fine) continue;
            const p = P(u, 0, q * (S.aisle + 0.45)); g.turn(p[0], p[2], [[0.78, o.y + 10.2], [0, o.y + 13.4]], 4, DARK, Math.PI / 4 + o.ry);
            const R = k => { const t = k / 5; return [u, 9.4 + 4.6 * Math.sin(t * 1.35), q * (S.aisle + 0.2 - (S.aisle - S.nave) * t)]; }; for (let k = 0; k < 5; k++) { const [x0, y0, v0] = R(k), [, y1, v1] = R(k + 1); for (const s of [0.24, -0.24]) { const F = [P(x0 + s, y0, v0), P(x0 + s, y1, v1), P(x0 + s, y1 + 0.75, v1), P(x0 + s, y0 + 0.75, v0)]; (s > 0) === (q > 0) ? g.panel(...F, DARK) : g.panel(F[1], F[0], F[3], F[2], DARK); } const T = [P(x0 - 0.24, y0 + 0.75, v0), P(x0 + 0.24, y0 + 0.75, v0), P(x0 + 0.24, y1 + 0.75, v1), P(x0 - 0.24, y1 + 0.75, v1)]; q > 0 ? g.panel(...T, DARK) : g.panel(T[1], T[0], T[3], T[2], DARK); }
        }
        box(g, 0, h - 0.05, q * (S.aisle + 0.1), 16.6, 0.22, 0.3, STONE, 'frbltu'); box(g, 0, H - 0.25, q * (S.nave + 0.12), 17.1, 0.26, 0.32, STONE, 'frbltu');
    }
    // Transept: a cross arm with gables north and south, each with a tall window and a small rose.
    block(g, o, -6, 0, 4.4, 11.8, -1, H - 0.4, glass(9, 2), 1, 3, 0.05, 1.98);
    { const y = H - 0.6, e = 6.9; for (const q of [1, -1]) { const a = P(-6 + q * 4.9, y, 12.2), b = P(-6 + q * 4.9, y, -12.2), c = P(-6, y + e, -12.2), d = P(-6, y + e, 12.2); q > 0 ? g.quad(a, b, c, d, SLATE) : g.quad(b, a, d, c, SLATE); const A = P(-6 - 4.4, y, q * 11.8), B = P(-6 + 4.4, y, q * 11.8), C = P(-6, y + e - 0.5, q * 11.8); q > 0 ? g.facet(A, B, C, STONE) : g.facet(B, A, C, STONE); const R = 2.1, F = (u, w) => P(-6 + u * R * q, w, q * 11.94); g.quad(F(-1, 10.8), F(1, 10.8), F(1, 15), F(-1, 15), mapped(L.GOODS, 0xffffff, 60), pic('rose')); box(g, -6, 9.8, q * 11.85, 4.5, 0.2, 0.25, STONE, 'frbltu'); } }
    // Choir: a round end with its own cone.
    { const a = P(-17, 0, 0); g.turn(a[0], a[2], [[6.3, o.y - 1], [6.3, o.y + 13.2]], fine ? 12 : 8, glass(5, 2), 0.26); g.turn(a[0], a[2], [[6.8, o.y + 13.1], [0, o.y + 19.6]], fine ? 12 : 8, SLATE, 0.26); g.facet(P(-17, H, -S.nave), P(-17, H, S.nave), P(-17, H + 7, 0), STONE); }
    // The front: the gable of the nave between two stair turrets, portal, gallery of small arches, the rose.
    { const u = 17.5, V = (v, y, d = 0) => P(u + d, y, v); box(g, 16.9, H / 2 - 0.5, 0, 0.62, H / 2 + 0.5, S.nave + 0.5, STONE); g.facet(V(S.nave + 0.5, H), V(-S.nave - 0.5, H), V(0, H + 8.4), STONE); g.facet(P(16.3, H, -S.nave - 0.5), P(16.3, H, S.nave + 0.5), P(16.3, H + 8.4, 0), STONE);
        for (const q of [1, -1]) { const A = P(16.3, H, q * (S.nave + 0.5)), B = V(q * (S.nave + 0.5), H), C = V(0, H + 8.4), D = P(16.3, H + 8.4, 0); q > 0 ? g.panel(A, B, C, D, STONE) : g.panel(B, A, D, C, STONE); box(g, 16.9, h / 2 + 0.6, q * (S.nave + S.aisle + 0.4) / 2, 0.55, h / 2 + 1.6, (S.aisle - S.nave) / 2, STONE); const t = P(16.8, 0, q * (S.nave + 0.6)); g.turn(t[0], t[2], [[1.25, o.y - 1], [1.25, o.y + H + 2.4], [1.45, o.y + H + 2.6], [1.45, o.y + H + 3], [0, o.y + H + 8.6]], fine ? 8 : 6, DARK, Math.PI / 8); if (fine) g.turn(t[0], t[2], [[0, o.y + H + 8.4], [0.2, o.y + H + 8.8], [0, o.y + H + 9.4]], 5, GOLD); }
        const R = 3.5, Y = 13; g.quad(V(R, Y - R, 0.24), V(-R, Y - R, 0.24), V(-R, Y + R, 0.24), V(R, Y + R, 0.24), mapped(L.GOODS, 0xffffff, 80), pic('rose'));
        if (fine) { const n = 24, ring = (r, d) => k => { const a = k / n * TAU; return V(-r * Math.cos(a), Y + r * Math.sin(a), d); }, A = ring(R - 0.12, 0.25), B = ring(R + 0.1, 0.62), C = ring(R + 0.62, 0.62), D = ring(R + 0.8, 0.02); for (let k = 0; k < n; k++) { g.panel(B(k), B(k + 1), A(k + 1), A(k), STONE); g.panel(C(k), C(k + 1), B(k + 1), B(k), STONE); g.panel(D(k), D(k + 1), C(k + 1), C(k), DARK); } }
        box(g, 17.5, 8.7, 0, 0.35, 0.25, S.nave + 0.6, STONE, 'frbltu'); box(g, 17.5, H - 0.2, 0, 0.35, 0.22, S.nave + 0.6, STONE, 'frbltu');
        // Portal: three steps of arches back to the doors, side doors into the aisles.
        const turned = { ...o, x: P(18.1, 0, 0)[0], z: P(18.1, 0, 0)[2], ry: o.ry + Math.PI / 2 }, T = local(turned); if (fine) { archWall(g, turned, -3.9, 3.9, 7.6, 0.55, 2.35, 3.5, STONE, 9); archWall(g, turned, -3.3, 3.3, 7, 0.3, 1.95, 3.5, DARK, 9, -0.75); } else T.box(g, 0, 3.7, 0, 3.9, 3.9, 0.5, STONE);
        T.box(g, 0, 7.75, 0, 4.2, 0.2, 0.75, STONE, 'frbltu'); g.facet(T.P(-4, 7.9, 0.5), T.P(4, 7.9, 0.5), T.P(0, 11, 0.5), STONE); for (const q of [1, -1]) { const A = T.P(q * 4, 7.9, 0.5), B = T.P(q * 4, 7.9, -0.6), C = T.P(0, 11, -0.6), D = T.P(0, 11, 0.5); q > 0 ? g.panel(A, B, C, D, SLATE) : g.panel(B, A, D, C, SLATE); }
        for (const q of [1, -1]) box(g, 17.55, 2.6, q * 0.98, 0.1, 2.7, 0.92, DOOR); box(g, 17.56, 5.6, 0, 0.06, 0.55, 1.8, light(0xffc878, 46)); for (const q of [1, -1]) { box(g, 17.5, 1.7, q * 7.3, 0.12, 1.9, 0.95, DOOR); box(g, 17.5, 3.8, q * 7.3, 0.3, 0.2, 1.3, STONE, 'frbltu'); }
        for (let i = 0; i < 3; i++) box(g, 18.6 + i * 0.36, 0.3 - i * 0.14 - 0.4, 0, 0.36 + (2 - i) * 0.02, 0.4, 5 - i * -0.4, STONE);
        if (fine) for (const q of [1, -1]) { const [x, y, z] = P(18.9, 4.1, q * 4.6); g.box(x, y, z, 0.16, 0.26, 0.16, M.lamp); g.box(x, y + 0.34, z, 0.2, 0.05, 0.2, M.iron); }
    }
    // Bell tower beside the front.
    const [tu, tv, w, T] = S.tower, B = (dy, e, t, m = STONE) => box(g, tu, dy, tv, w + e, t, w + e, m, 'frbltu');
    block(g, o, tu, tv, w, w, -1, T, { ...win(0xe6d6b8, 1, 61, 7), p: 6 + 8 * 7 }, 1, 1, 0.05, 5.2); for (const y of [8.4, 17, 25.6]) B(y, 0.28, 0.22); B(T + 0.2, 0.6, 0.35);
    for (const a of [1, -1]) for (const b of [1, -1]) { box(g, tu + a * w, T / 2 - 0.5, tv + b * w, 0.62, T / 2 + 0.5, 0.62, DARK, 'frbl'); if (fine) { const p = P(tu + a * w, 0, tv + b * w); g.turn(p[0], p[2], [[0.95, o.y + T + 0.5], [0.95, o.y + T + 2.4], [0, o.y + T + 6.4]], 4, DARK, Math.PI / 4 + o.ry); } }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + o.ry, s = Math.sin(a), c = Math.cos(a), m = P(tu, 0, tv), F = (u, y, d = 0.16) => [m[0] + c * u + s * (w + d), o.y + y, m[2] - s * u + c * (w + d)]; g.box(m[0] + s * (w + 0.05), o.y + 21.4, m[2] + c * (w + 0.05), 2.05, 2.05, 0.09, STONE, a, 'frltu'); g.quad(F(-1.8, 19.6), F(1.8, 19.6), F(1.8, 23.2), F(-1.8, 23.2), mapped(L.GOODS, 0xffffff, 150), pic('clock')); for (const u of [-1.25, 1.25]) { g.quad(F(u - 0.8, 27.6, 0.06), F(u + 0.8, 27.6, 0.06), F(u + 0.8, 33.6, 0.06), F(u - 0.8, 33.6, 0.06), plain(0x2a2624)); if (fine) for (let i = 0; i < 6; i++) { const p = F(u, 28 + i, 0.12); g.box(p[0], p[1], p[2], 0.8, 0.07, 0.1, DARK, a, 'futb'); } } }
    { const c = P(tu, 0, tv), n = 8; g.turn(c[0], c[2], [[w * 1.02, o.y + T + 0.4], [w * 1.02, o.y + T + 3.4], [w * 1.18, o.y + T + 3.6], [w * 0.62, o.y + T + 9], [0, o.y + T + 23]], n, SLATE, Math.PI / 8 + o.ry); g.turn(c[0], c[2], [[0, o.y + T + 22.6], [0.34, o.y + T + 23.1], [0, o.y + T + 23.6]], 6, GOLD); g.box(c[0], o.y + T + 24.6, c[2], 0.05, 1.1, 0.05, GOLD, o.ry); g.box(c[0], o.y + T + 24.8, c[2], 0.45, 0.05, 0.05, GOLD, o.ry); }
}
export const KINDS = { minster };
