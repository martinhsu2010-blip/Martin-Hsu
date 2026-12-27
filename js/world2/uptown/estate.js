// T-050 stage 2: Domaine Montclair, the wine estate on the spur inside the bend of the villa road: a house with two round
// towers, a cellar barn, a gate, a garden of clipped hedges round a fountain, a pergola, and a terrace on a bastion of arches
// that looks over the city. place() puts it into the plan, estate() draws it. Its own axes: +u along the terrace, +v downhill.
import { tile, plain, shine, light, mapped, pic, M, lin } from '../oldtown/mesh.js';
import { L } from '../oldtown/paint.js';
import { local, win, block, archWall } from '../oldtown/squares.js';
import { base } from './land.js';
import { ESTATE as E } from './map.js';

const TAU = Math.PI * 2, STONE = tile(L.ASHLAR, 0xf0e3c8, 34), WALL = tile(L.ASHLAR, 0xd6c7a8, 24), DARK = tile(L.ASHLAR, 0x8f846e, 22), COPE = tile(L.PLASTER, 0xf3ead6, 30), SLATE = { l: L.SLATE, k: 1, t: 0, p: 0, c: lin(0x6f8092) }, CLAY = { l: L.TILE, k: 1, t: 0, p: 0, c: lin(0xc07a50) }, OAK = tile(L.WOOD, 0x8a5a34, 12), DOOR = tile(L.WOOD, 0x7fa99a, 14), HEDGE = tile(L.GRASS, 0x8fae7a, 9), HOOP = plain(0x34383a);
const house = { u: 1, v: -7.4, hx: 10.4, hz: 4.8, h: 8.6 }, barn = { u: 18.4, v: -3.2, hx: 4.1, hz: 10.4, h: 4.7 }, fount = { u: 1, v: 8 }, arbour = { u: -16.6, v: 9.4, hx: 4.7, hz: 2.6 };
const beds = [-1, 1].flatMap(p => [[2.3, 5.5], [10.5, 13.3]].map(([a, b], k) => ({ u0: fount.u + (p > 0 ? 3.6 : -9), u1: fount.u + (p > 0 ? 9 : -3.6), v0: a, v1: b, rose: (k + (p > 0)) % 2 })));
const at = (u, v) => [E.x + u * Math.cos(E.ry) + v * Math.sin(E.ry), E.z - u * Math.sin(E.ry) + v * Math.cos(E.ry)];
// The walls round the platform: from, to, with an open side for the gate; along the front a balustrade.
const back = [[-E.hu, -E.hv, E.gate[0], -E.hv], [E.gate[1], -E.hv, E.hu, -E.hv], [E.hu, -E.hv, E.hu, 4.4], [E.hu, 8, E.hu, E.hv], [-E.hu, E.hv, -E.hu, -E.hv]], front = [-E.hu, E.hv, E.hu, E.hv];

export function place({ city, P, solid, table, water, cypress }) {
    const y = E.level, ry = E.ry, X = (kind, u, v, s = 1, hue = 0, set = 0, turn = 0) => P[kind].push([...at(u, v), ry + turn, s, y - 0.02, hue, set]), o = { id: 'estate', kind: 'estate', x: E.x, z: E.z, ry, y, tall: 19, boxes: [], prism: null };
    const B = (u, v, hx, hz, y0, y1) => o.boxes.push([u, v, hx, hz, y0, y1]);
    B(house.u, house.v, house.hx, house.hz, -1, 12.4); B(house.u, -2.2, 2.7, 1, -1, 10); for (const s of [-1, 1]) B(house.u + s * 10.6, -2.8, 2.1, 2.1, -1, 15); B(barn.u, barn.v, barn.hx, barn.hz, -1, 7);
    for (const [a, b, c, d] of [...back, front]) B((a + c) / 2, (b + d) / 2, Math.abs(c - a) / 2 + 0.3, Math.abs(d - b) / 2 + 0.3, -8, 1.3); for (const e of E.gate) B(e, -E.hv, 0.6, 0.6, -2, 5);
    for (const b of beds) B((b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2, (b.u1 - b.u0) / 2, (b.v1 - b.v0) / 2, -0.5, 0.62); for (const s of [-1, 1]) for (const v of [-1, 0, 1]) B(arbour.u + s * arbour.hx * 0.95, arbour.v + v * arbour.hz, 0.2, 0.2, -0.5, 2.8);
    B(12.7, 3.6, 0.8, 1.9, -0.5, 1.5); city.special.push(o);
    for (const [u, v, hx, hz, h] of [[house.u, house.v, house.hx, house.hz, 11.6], [barn.u, barn.v, barn.hx, barn.hz, 6.4]]) { const [x, z] = at(u, v); city.special.push({ id: 'estate-room' + u, kind: 'estateRoom', x, z, ry, y, tall: 1, boxes: [], prism: [hx, hz, h] }); }
    { const [x, z] = at(fount.u, fount.v); water({ id: 'estate', kind: 'tiered', x, z, r: 2.5, y }); }
    // Garden: lavender and roses in the beds, clipped balls at their corners.
    for (const b of beds) { for (let u = b.u0 + 0.85; u < b.u1 - 0.5; u += 0.92) for (let v = b.v0 + 0.8; v < b.v1 - 0.4; v += 0.85) X('shrub', u, v, b.rose ? 0.8 : 0.95, b.rose, b.rose ? 2 : 1, u * 2 + v); for (const u of [b.u0, b.u1]) for (const v of [b.v0, b.v1]) X('shrub', u, v, 1, 0, 3, u + v);
        // The hedge in leaf, and in the middle a clipped tree of three balls.
        for (let u = b.u0 + 0.8; u < b.u1 - 0.6; u += 0.78) for (const v of [b.v0, b.v1]) X('shrub', u, v, 0.66, 0, 3, u * 3); for (let v = b.v0 + 0.8; v < b.v1 - 0.6; v += 0.78) for (const u of [b.u0, b.u1]) X('shrub', u, v, 0.66, 0, 3, v * 3);
        for (const [t, s] of [[0.1, 1.35], [1.15, 1], [1.95, 0.7]]) P.shrub.push([...at((b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2), ry + t, s, y + t, 0, 3]); }
    for (const v of [-2.2, 0, 2.2]) for (let k = 0; k < 6; k++) P.shrub.push([...at(arbour.u - 3.9 + k * 1.56, arbour.v + v), ry, 1, y + 2.72, 0, 5]);
    for (const [u, v] of [[-18.6, 8.6], [-15.4, 8.6], [-18.6, 10.8], [-15.4, 10.8], [-13, 9.7]]) { const [x, z] = at(u, v); table(x, z, ry, 1); }
    for (const [u, v, k] of [[-8.6, -1, 0], [10.6, 0.4, 2], [-10.4, 13.2, 0], [12.2, 13.2, 2]]) { const [x, z] = at(u, v); P.planter.push([x, z, ry, k, y]); }
    for (const [u, v] of [[-13.4, -11.6], [-12.6, 3.6], [12.4, 9.6], [-21.8, 3], [21.4, 12.8]]) { const [x, z] = at(u, v); P.lamp.push([x, z, ry, 1, y]); }
    for (const [u, v] of [[-4.6, 7.2], [6.6, 7.2], [-4.6, 8.8], [6.6, 8.8]]) { const [x, z] = at(u, v); P.bench.push([x, z, ry + (u < 1 ? 1 : -1) * Math.PI / 2, 0, y]); }
    for (const [u, v] of [[-13.6, -1.6], [-21.2, -4.6]]) { const [x, z] = at(u, v); P.tree.push([x, z, u, 0.95, y - 0.1]); }
    for (const [u, v, h] of [[-15.6, -13.6, 9.6], [E.gate[1] + 3.2, -17.4, 9.4], [E.gate[1] + 7.4, -17.4, 10], [15.4, 13.4, 8.4], [21.6, 9.8, 8.8], [12.6, -13.3, 10.4], [-11.6, -13.3, 10.4]]) { const [x, z] = at(u, v); cypress(x, z, h); }
    for (let u = -9; u <= 11; u += 1.1) if (Math.abs(u - house.u) > 2.7) X('shrub', u, -1.7 + (Math.abs(u - house.u) > 8.2 ? 1.9 : 0), 0.95, 1, 2, u);
}

// ---- how it looks
// A hipped roof over a rectangle, with tiles that run down its sides; flat on top where hz0 is left.
function hip(g, P, u, v, a, b, y0, y1, m) {
    const Q = ([hx, hz], y) => [P(u - hx, y, v + hz), P(u + hx, y, v + hz), P(u + hx, y, v - hz), P(u - hx, y, v - hz)], A = Q(a, y0), B = Q(b, y1);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, w = Math.hypot(A[j][0] - A[i][0], A[j][2] - A[i][2]) / 2.6, h = Math.hypot(i % 2 ? a[0] - b[0] : a[1] - b[1], y1 - y0) / 2.6, d = (i % 2 ? a[1] - b[1] : a[0] - b[0]) / 2.6; g.panel(A[i], A[j], B[j], B[i], m, [[0, 0], [w, 0], [w - d, -h], [d, -h]]); }
}
function ring(g, x, z, r, y0, y1, n, m, bays, v0, v1) { const p = (k, y) => [x + r * Math.sin(k / n * TAU), y, z + r * Math.cos(k / n * TAU)]; for (let k = 0; k < n; k++) g.quad(p(k, y0), p(k + 1, y0), p(k + 1, y1), p(k, y1), m, [[k * bays / n, v0], [(k + 1) * bays / n, v0], [(k + 1) * bays / n, v1], [k * bays / n, v1]]); }
// A board or a door with a round head on a wall that faces (n = [du, dv]).
function arched(g, P, u, v, n, w, y0, s, m, k = 7) { const F = (a, y) => P(u + n[1] * a, y, v - n[0] * a), C = F(0, y0), R = [F(-w, y0), F(w, y0), ...Array.from({ length: k + 1 }, (_, i) => { const t = Math.PI * i / k; return F(w * Math.cos(t), s + w * Math.sin(t)); }), F(-w, y0)]; for (let i = 1; i < R.length - 1; i++) g.facet(C, R[i], R[i + 1], m); }
function barrel(g, P, u, y, v, lying, along = 0) {
    const S = [[-0.46, 0.27], [-0.3, 0.335], [0, 0.37], [0.3, 0.335], [0.46, 0.27]], n = 9, V = (i, k, more = 0) => { const [t, r] = S[i], a = -k / n * TAU, c = Math.cos(a) * (r + more), s = Math.sin(a) * (r + more); return !lying ? P(u + c, y + 0.46 + t, v + s) : along ? P(u + t, y + 0.37 + s, v + c) : P(u - c, y + 0.37 + s, v + t); };
    for (let i = 1; i < 5; i++) for (let k = 0; k < n; k++) g.panel(V(i - 1, k), V(i - 1, k + 1), V(i, k + 1), V(i, k), OAK); for (const i of [0, 4]) for (let k = 1; k < n - 1; k++) i ? g.facet(V(4, 0), V(4, k), V(4, k + 1), OAK) : g.facet(V(0, 0), V(0, k + 1), V(0, k), OAK);
    for (const i of [1, 3]) for (let k = 0; k < n; k++) { const a = V(i, k, 0.012), b = V(i, k + 1, 0.012), c = V(i === 1 ? 0 : 4, k + 1, 0.03), d = V(i === 1 ? 0 : 4, k, 0.03), m = (p, q) => p.map((e, j) => e + (q[j] - e) * 0.4); i === 1 ? g.panel(m(a, d), m(b, c), b, a, HOOP) : g.panel(a, b, m(b, c), m(a, d), HOOP); }
}
function balustrade(g, P, box, a, b, y, fine) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.round(l / 3.9)), X = Math.abs(d[0]) > 0.5, H = (s, w) => X ? [s, w] : [w, s], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const [h, t, w] of [[0.1, 0.1, 0.26], [0.98, 0.08, 0.27]]) { const [hx, hz] = H(l / 2, w); box(g, mid[0], y + h, mid[1], hx, t, hz, COPE, 'frbltu'); }
    for (let i = 0; i <= n; i++) { const s = l * i / n, u = a[0] + d[0] * s, v = a[1] + d[1] * s; box(g, u, y + 0.56, v, 0.33, 0.56, 0.33, STONE); box(g, u, y + 1.15, v, 0.39, 0.05, 0.39, COPE, 'frbltu'); if (fine) { const p = P(u, 0, v), Y = p[1] + y + 1.2; g.turn(p[0], p[2], i % 2 ? [[0.12, Y], [0.29, Y + 0.18], [0.27, Y + 0.38], [0, Y + 0.56]] : [[0.17, Y], [0.1, Y + 0.12], [0.3, Y + 0.42], [0.34, Y + 0.52], [0.22, Y + 0.52]], 7, i % 2 ? COPE : tile(L.PLASTER, 0xc88a62, 20)); } }
    const k = Math.round(l / (fine ? 0.44 : 1.3)); for (let i = 1; i < k; i++) { const s = l * i / k; if (Math.abs(s / l * n - Math.round(s / l * n)) * l / n < 0.4) continue; const p = P(a[0] + d[0] * s, 0, a[1] + d[1] * s), Y = p[1] + y; if (fine) g.turn(p[0], p[2], [[0.06, Y + 0.18], [0.115, Y + 0.38], [0.05, Y + 0.66], [0.08, Y + 0.92]], 5, COPE); else { const [hx, hz] = H(0.22, 0.09); box(g, a[0] + d[0] * s, y + 0.54, a[1] + d[1] * s, hx, 0.38, hz, COPE, 'frbl'); } }
}
export const KINDS = {
    estateRoom() { },
    estate(g, o, fine) {
        const { P, box } = local(o), n = fine ? 16 : 8, low = (u, v) => base(...at(u, v)) - o.y;
        // ---- the bastion: a wall of arches under the terrace, the name of the estate over the middle one
        const f = E.hv + 0.3, bays = 11, W = (E.hu + 0.3) * 2 / bays, foot = { ...o, y: o.y - 9.2 };
        g.quad(P(-E.hu - 0.3, -9.2, f - 0.18), P(E.hu + 0.3, -9.2, f - 0.18), P(E.hu + 0.3, 0, f - 0.18), P(-E.hu - 0.3, 0, f - 0.18), DARK);
        for (let i = 0; i < bays; i++) { const u = -E.hu - 0.3 + W * i, big = i === 5; archWall(g, foot, u, u + W, 9.2, 0.24, big ? 1.62 : 1.45, big ? 6.1 : 5.9, WALL, fine ? 8 : 4, f + 0.06); if (i % 2) arched(g, P, u + W / 2, f - 0.12, [0, 1], big ? 1.6 : 1.42, -9.2, big ? -3.1 : -3.3, i % 4 === 1 ? DOOR : tile(L.WOOD, 0xa87848, 14)); if (fine) box(g, u + W / 2, (big ? -1.36 : -1.72), f + 0.34, 0.2, 0.3, 0.1, COPE); }
        for (let i = 0; i <= bays; i++) box(g, -E.hu - 0.3 + W * i, -5, f + 0.3, 0.42, 4.3, 0.26, WALL); box(g, 0, -0.22, f + 0.2, E.hu + 0.7, 0.2, 0.5, COPE, 'frbltu');
        { const p = P(0, -0.72, f + 0.42); box(g, 0, -0.72, f + 0.34, 3.7, 0.3, 0.06, COPE, 'frbltu'); g.text('DOMAINE MONTCLAIR', p[0], p[1], p[2], [Math.cos(o.ry), -Math.sin(o.ry)], 0.52, 0xf3ead6, 1); }
        balustrade(g, P, box, [front[0], front[1]], [front[2], front[3]], 0, fine);
        // ---- the other sides: walls that hold the hill back, with a coping
        for (const [a, b, c, d] of back) { const l = Math.hypot(c - a, d - b), k = Math.max(1, Math.round(l / 3)), out = Math.abs(d - b) > 1 ? [Math.sign(a), 0] : [0, Math.sign(b)]; for (let i = 0; i < k; i++) { const u0 = a + (c - a) * i / k, u1 = a + (c - a) * (i + 1) / k, v0 = b + (d - b) * i / k, v1 = b + (d - b) * (i + 1) / k, u = (u0 + u1) / 2, v = (v0 + v1) / 2, hill = Math.max(low(u + out[0] * 1.6, v + out[1] * 1.6), low(u0 + out[0], v0 + out[1]), low(u1 + out[0], v1 + out[1])), top = Math.max(1.15, hill + 0.55), y0 = Math.min(-0.6, hill - 1.6), hx = Math.abs(u1 - u0) / 2 + (out[0] ? 0.28 : 0), hz = Math.abs(v1 - v0) / 2 + (out[1] ? 0.28 : 0); box(g, u, (top + y0) / 2, v, hx, (top - y0) / 2, hz, WALL); box(g, u, top + 0.07, v, hx + (out[0] ? 0.09 : 0), 0.08, hz + (out[1] ? 0.09 : 0), COPE, 'frbltu'); if (fine && i % 2 === 0) box(g, u0, (top + y0) / 2, v0, 0.4, (top - y0) / 2 + 0.1, 0.4, STONE); } }
        // ---- the gate: piers with urns, an arch of iron with the name
        for (const e of E.gate) { box(g, e, 1.7, -E.hv, 0.5, 2.6, 0.5, STONE); box(g, e, 4.38, -E.hv, 0.64, 0.1, 0.64, COPE, 'frbltu'); const p = P(e, 0, -E.hv), Y = p[1] + 4.48; g.turn(p[0], p[2], [[0.2, Y], [0.12, Y + 0.16], [0.4, Y + 0.6], [0.46, Y + 0.74], [0.3, Y + 0.74]], 8, COPE); g.turn(p[0], p[2], [[0.3, Y + 0.72], [0.42, Y + 1], [0, Y + 1.35]], 7, HEDGE); if (fine) for (const s of [1, -1]) { const q = P(e, 2.9, -E.hv + s * 0.66); g.box(q[0], q[1], q[2], 0.1, 0.2, 0.1, M.lamp, o.ry); } }
        { const [a, b] = E.gate, m = (a + b) / 2, w = (b - a) / 2 - 0.4, A = r => Array.from({ length: 11 }, (_, i) => { const t = Math.PI * i / 10; return P(m - w * Math.cos(t), 4 + r + (0.9) * Math.sin(t), -E.hv); }); if (fine) { g.tube(A(0), 0.035, 4, M.iron); g.tube(A(0.62), 0.035, 4, M.iron); } for (const s of [1, -1]) { const p = P(m, 4.72, -E.hv + s * 0.07); g.text('MONTCLAIR', p[0], p[1], p[2], [s * Math.cos(o.ry), -s * Math.sin(o.ry)], 0.5, 0x22282a, 1); } box(g, m, 4.72, -E.hv, 1.6, 0.27, 0.05, M.iron);
          // The wings stand open.
          for (const [e, s] of [[a + 0.5, 1], [b - 0.5, -1]]) { box(g, e, 0.3, -E.hv + 1.4, 0.03, 0.04, 1.3, M.iron); box(g, e, 2.3, -E.hv + 1.4, 0.03, 0.04, 1.3, M.iron); for (let k = 0; k < (fine ? 10 : 5); k++) box(g, e, 1.4, -E.hv + 0.15 + k * (fine ? 0.28 : 0.6), 0.018, 1.15, 0.018, M.iron, 'frbl'); void s; } }
        // ---- the house
        const h = house, face = (seed, top, style = 1) => ({ ...win(0xf3e6cc, style, seed, top), p: 1 + 8 * top });
        block(g, o, h.u, h.v, h.hx, h.hz, -0.6, h.h, face(31, 2), 7, 3, -0.13, 1.99); box(g, h.u, 4.35, h.v, h.hx + 0.1, 0.12, h.hz + 0.1, COPE, 'frbltu'); box(g, h.u, h.h, h.v, h.hx + 0.34, 0.2, h.hz + 0.34, COPE, 'frbltu');
        hip(g, P, h.u, h.v, [h.hx + 0.42, h.hz + 0.42], [h.hx - 1.5, h.hz - 1.5], h.h + 0.18, 12, SLATE); box(g, h.u, 12.02, h.v, h.hx - 1.42, 0.09, h.hz - 1.42, COPE, 'frbltu'); hip(g, P, h.u, h.v, [h.hx - 1.5, h.hz - 1.5], [h.hx - 4.2, 0.02], 12.08, 13.9, SLATE);
        const glass = shine(0x4a5c66, 120), dormer = (u, s) => { const v = h.v + s * (h.hz - 0.35); box(g, u, 10.15, v, 0.72, 0.95, 0.75, COPE, 'frbl'); const q = P(u, 10.15, v + s * 0.765); g.box(q[0], q[1], q[2], 0.44, 0.68, 0.02, glass, o.ry, 'fb'); if (fine) { box(g, u, 10.15, v + s * 0.8, 0.03, 0.68, 0.02, COPE); box(g, u, 10.3, v + s * 0.8, 0.44, 0.025, 0.02, COPE); } const R = [P(u - 0.92, 11.05, v + s * 0.95), P(u + 0.92, 11.05, v + s * 0.95), P(u, 11.95, v + s * 0.95), P(u - 0.92, 11.05, v - s * 0.9), P(u + 0.92, 11.05, v - s * 0.9), P(u, 11.95, v - s * 0.9)]; s > 0 ? g.facet(R[0], R[1], R[2], COPE) : g.facet(R[1], R[0], R[2], COPE); for (const [a, b, c, d] of [[1, 4, 5, 2], [3, 0, 2, 5]]) s > 0 ? g.panel(R[a], R[b], R[c], R[d], SLATE) : g.panel(R[b], R[a], R[d], R[c], SLATE); };
        for (const u of [-6.6, -3.9, 3.9, 6.6]) dormer(h.u + u, 1); for (const u of [-6.4, -2.2, 2.2, 6.4]) dormer(h.u + u, -1);
        // The middle: a front with a pediment, a clock, a tall door over a flight of steps.
        const c = h.v + h.hz + 0.45; block(g, o, h.u, c - 0.4, 2.7, 0.85, -0.6, 9.5, face(7, 2), 1.7, 0.5, -0.13, 2.05); box(g, h.u, 9.55, c - 0.4, 2.95, 0.17, 1.1, COPE, 'frbltu');
        { const A = P(h.u - 3, 9.7, c + 0.62), B = P(h.u + 3, 9.7, c + 0.62), C = P(h.u, 11.6, c + 0.62), D = P(h.u - 3, 9.7, c - 3), F = P(h.u + 3, 9.7, c - 3), G = P(h.u, 11.6, c - 3); g.facet(A, B, C, STONE); g.panel(B, F, G, C, SLATE); g.panel(D, A, C, G, SLATE); const z = c + 0.66; g.quad(P(h.u - 0.62, 9.85, z), P(h.u + 0.62, 9.85, z), P(h.u + 0.62, 11.05, z), P(h.u - 0.62, 11.05, z), mapped(L.GOODS, 0xffffff, 120), pic('clock')); }
        box(g, h.u, 1.75, c + 0.5, 1.3, 2.2, 0.1, COPE); arched(g, P, h.u, c + 0.62, [0, 1], 0.92, 0.36, 2.3, DOOR); for (let k = 0; k < 3; k++) box(g, h.u, 0.27 - k * 0.12, c + 0.9 + k * 0.34, 2.1 + k * 0.34, 0.12, 0.5, COPE); for (const s of [1, -1]) { const q = P(h.u + s * 1.75, 2.7, c + 0.62); g.box(q[0], q[1], q[2], 0.13, 0.24, 0.13, M.lamp, o.ry); }
        box(g, h.u, 5.02, c + 0.85, 1.7, 0.09, 0.42, COPE, 'frbltu'); if (fine) { box(g, h.u, 5.95, c + 1.22, 1.7, 0.035, 0.035, M.iron); for (let k = 0; k <= 12; k++) box(g, h.u - 1.7 + k * 0.283, 5.5, c + 1.22, 0.014, 0.45, 0.014, M.iron, 'frbl'); }
        for (const u of [-7.4, -1.8, 5.4]) { box(g, h.u + u, 13.4, h.v - 0.8, 0.42, 1.7, 0.62, tile(L.BRICK, 0xc08a6c, 20), 'frblt'); box(g, h.u + u, 15.1, h.v - 0.8, 0.52, 0.09, 0.72, COPE, 'frbltu'); }
        // Two round towers under steep caps of slate.
        for (const s of [-1, 1]) { const [x, , z] = P(h.u + s * 10.6, 0, -2.8), y = o.y; ring(g, x, z, 2.45, y - 0.7, y + 11.2, n, face(50 + s, 3), 5, -0.15, 2.7); const T = (S, m) => g.turn(x, z, S.map(([r, t]) => [r, y + t]), n, m); T([[2.45, 4.2], [2.62, 4.26], [2.62, 4.46], [2.45, 4.52]], COPE); T([[2.45, 10.8], [2.86, 11.05], [2.86, 11.36], [2.5, 11.4]], COPE); T([[2.98, 11.3], [2.2, 13], [1.3, 15.2], [0, 18.2]], SLATE); T([[0.05, 17.8], [0.17, 18.25], [0.04, 18.6], [0.02, 19.5], [0, 19.6]], M.gold); }
        // ---- the cellar barn: a tiled gable, arched doors to the court, barrels before them
        const b = barn; block(g, o, b.u, b.v, b.hx, b.hz, -0.6, b.h, STONE, 1, 1, 0, 1); for (const s of [1, -1]) { const e = 0.55, A = P(b.u + s * (b.hx + e), b.h - 0.3, b.v + s * (b.hz + e)), B = P(b.u + s * (b.hx + e), b.h - 0.3, b.v - s * (b.hz + e)), C = P(b.u, b.h + 2.7, b.v - s * (b.hz + e)), D = P(b.u, b.h + 2.7, b.v + s * (b.hz + e)); g.panel(A, B, C, D, CLAY, [[0, 0], [8, 0], [8, -2], [0, -2]]); g.panel(B, A, D, C, tile(L.WOOD, 0x9a7a56, 16)); const v = b.v + s * b.hz, F = [P(b.u - s * b.hx, b.h, v), P(b.u + s * b.hx, b.h, v), P(b.u, b.h + 2.55, v)]; g.facet(...F, STONE); }
        for (const v of [-10, -5.4, -0.8, 3.8]) { const u = b.u - b.hx; arched(g, P, u - 0.05, b.v + 3 + v, [-1, 0], 1.32, -0.1, 2.05, COPE, fine ? 9 : 5); arched(g, P, u - 0.1, b.v + 3 + v, [-1, 0], 1.06, -0.1, 2.05, DOOR, fine ? 9 : 5); }
        { const v = b.v + b.hz; arched(g, P, b.u, v + 0.05, [0, 1], 1.75, -0.1, 2.3, COPE, 9); arched(g, P, b.u, v + 0.1, [0, 1], 1.45, -0.1, 2.3, tile(L.WOOD, 0xb07a50, 14), 9); g.quad(P(b.u - 0.7, 4.7, v + 0.06), P(b.u + 0.7, 4.7, v + 0.06), P(b.u + 0.7, 6.1, v + 0.06), P(b.u - 0.7, 6.1, v + 0.06), mapped(L.GOODS, 0xffffff, 60), pic('rose')); }
        for (let k = 0; k < 3; k++) barrel(g, P, 12.7, 0, 2.5 + k * 1.06, true, 1); for (let k = 0; k < 2; k++) barrel(g, P, 12.7, 0.64, 3 + k * 1.06, true, 1); barrel(g, P, 12.7, 1.28, 3.55, true, 1); if (fine) { barrel(g, P, 13.4, 0, 0.4, false); barrel(g, P, 13.2, 0, -5.6, false); barrel(g, P, 13.3, 0, -9.6, false); }
        // ---- the pergola on the terrace: stone posts, beams; the wisteria hangs from them
        const a = arbour; for (const s of [-1, 1]) for (const v of [-1, 0, 1]) box(g, a.u + s * a.hx * 0.95, 1.3, a.v + v * a.hz, 0.19, 1.5, 0.19, STONE); for (const v of [-1, 0, 1]) box(g, a.u, 2.86, a.v + v * a.hz, a.hx + 0.35, 0.09, 0.08, OAK, 'frbltu'); for (let k = 0; k < (fine ? 11 : 5); k++) box(g, a.u - a.hx + k * 2 * a.hx / (fine ? 10 : 4), 3.02, a.v, 0.05, 0.07, a.hz + 0.5, OAK, 'frbltu'); if (fine) { const q = P(a.u, 2.55, a.v); g.box(q[0], q[1], q[2], 0.12, 0.16, 0.12, light(0xffd9a0, 110), o.ry); }
        // ---- hedges round the beds
        for (const e of beds) { const u = (e.u0 + e.u1) / 2, v = (e.v0 + e.v1) / 2, hx = (e.u1 - e.u0) / 2, hz = (e.v1 - e.v0) / 2; for (const s of [1, -1]) { box(g, u, 0.24, v + s * hz, hx, 0.3, 0.17, HEDGE); box(g, u + s * hx, 0.24, v, 0.17, 0.3, hz, HEDGE); } const p = P(u, 0, v); g.turn(p[0], p[2], [[0.06, p[1]], [0.05, p[1] + 2.6]], 4, OAK); }
    }
};
