// T-050 stage 2: the uptown quarter, the vineyards with Domaine Montclair and the brook park of ?uptown=1 for island.js, from the
// game's own plan. A worker, because the files of js/world2/oldtown/ serve one town on a thread and the page has the old town.
import { quarter } from '../../js/world2/uptown/build.js';
import * as U from '../../js/world2/uptown/land.js';
import { ESTATE as E, PATHS } from '../../js/world2/uptown/map.js';

await quarter(); const plan = (await import('../../js/world2/oldtown/plan.js')).planCity();
const pos = [], cs = []; let c = [1, 1, 1];
const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, col = (hex, k = 1) => { c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => lin(v) * k); };
const tri = (...T) => { for (const p of T) { pos.push(...p); cs.push(...c); } }, quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); };
const side = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return 0.72 + 0.28 * Math.max(0, ((b[1] - a[1]) * -0.6 - (b[0] - a[0]) * 0.8) / l); };
const wall = (a, b, y0, y1) => quad([a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]]);
// A body on a polygon with a roof that rises to its middle.
function body(P, y0, y1, rise, hex, roof) { const m = [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length); P.forEach((a, i) => { const b = P[(i + 1) % P.length], k = side(a, b); col(hex, k); wall(a, b, y0, y1); col(roof, k); tri([a[0], y1, a[1]], [m[0], y1 + rise, m[1]], [b[0], y1, b[1]]); }); }
const box = (o, u, v, hx, hz) => [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => { const s = Math.sin(o.ry || 0), k = Math.cos(o.ry || 0); return [o.x + (u + a) * k + (v + b) * s, o.z - (u + a) * s + (v + b) * k]; });
const disc = (x, z, r, n = 8) => Array.from({ length: n }, (_, k) => [x + r * Math.cos(k / n * 2 * Math.PI), z + r * Math.sin(k / n * 2 * Math.PI)]);
const S = 8; for (let x = U.BOX[0]; x < U.EDGE.east; x += S) for (let z = U.BOX[2]; z < U.BOX[3]; z += S) if (U.covers(x + S / 2, z + S / 2) > 0) { col(U.inEstate(x + S / 2, z + S / 2) ? 0xe2d3b0 : U.inside(x + S / 2, z + S / 2) > 0 ? 0xd9ceb8 : z < 620 ? 0x86b45e : 0xa5a866); quad(...[[x, z], [x, z + S], [x + S, z + S], [x + S, z]].map(([a, b]) => [Math.min(a, U.EDGE.east), U.base(Math.min(a, U.EDGE.east), b) + 0.4, b])); }
for (const s of U.ALL) for (let i = 0; i < s.line.length - (s.loop ? 0 : 1); i++) { const j = (i + 1) % s.line.length, a = s.line[i], b = s.line[j], p = s.n[i], q = s.n[j], at = (e, n, k) => { const x = e[0] + n[0] * k, z = e[1] + n[1] * k; return [x, U.ground(...e) + 1, z]; }; col(s.kind === 'lane' ? 0xa8977e : 0x5d6066); quad(at(a, p, s.h), at(b, q, s.h), at(b, q, -s.h), at(a, p, -s.h)); }
for (const L of PATHS) for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l * 1.4, (b[0] - a[0]) / l * 1.4], at = (p, k) => [p[0] + n[0] * k, U.ground(...p) + 1, p[1] + n[1] * k]; col(0xe0cfa8); quad(at(a, 1), at(b, 1), at(b, -1), at(a, -1)); }
U.brook.forEach((p, i) => { if (!i) return; const o = U.brook[i - 1], l = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1, n = [-(p[1] - o[1]) / l, (p[0] - o[0]) / l], at = (e, k) => [e[0] + n[0] * (e[2] + 0.8) * k, U.base(e[0], e[1]) + 1.3, e[1] + n[1] * (e[2] + 0.8) * k]; col(0x3f86a8); quad(at(o, 1), at(p, 1), at(p, -1), at(o, -1)); });
for (const h of plan.houses) body(h.P, h.low, h.y + h.h, Math.max(0.01, h.rise), h.wall, h.form === 'flat' ? 0xb8ad9c : h.roof);
let vines = 0;
for (const o of plan.special) {
    if (o.kind === 'vines' || o.kind === 'terrace') for (const [a, b, y] of o.items) { vines += o.kind === 'vines'; col(o.kind === 'vines' ? 0x55842f : 0xb3a68f); wall(a, b, y - 0.3, y + (o.kind === 'vines' ? 1.7 : 0.9)); }
    else if (o.kind === 'villa') body(box(o, 0, 0, 7, 4.6), o.y - 2, o.y + 6.6, 2.4, 0xeadcc0, 0xb5563a);
    else if (o.kind === 'minster') for (const q of o.boxes) body(box(o, q[0], q[1], q[2], q[3]), o.y - 1, o.y + q[5] * 0.86, q[5] > 25 ? 12 : 4, 0xe3d6ba, 0x5f6f80);
}
{ const o = { x: E.x, z: E.z, ry: E.ry }, y = E.level; body(box(o, 0, 0, E.hu, E.hv), y - 9, y + 0.8, 0, 0xc9b998, 0xe2d3b0); body(box(o, 1, -7.4, 10.4, 4.8), y, y + 8.6, 5, 0xeadcc0, 0x5f7488); body(box(o, 18.4, -3.2, 4.1, 10.4), y, y + 4.7, 2.7, 0xe3d6ba, 0xb5563a); for (const s of [-1, 1]) { const [p] = box(o, 1 + s * 10.6, -2.8, 0, 0); body(disc(...p, 2.6, 10), y, y + 11.2, 7, 0xeadcc0, 0x5f7488); } const [f] = box(o, 1, 8, 0, 0); body(disc(...f, 2.6, 12), y + 0.8, y + 1.6, 1.6, 0xf3ead6, 0x8fd0e6); }
for (const [k, r, y0, y1, hex] of [['tree', 2.2, 1.6, 5, 0x4f8a3c], ['blossom', 3, 1.6, 6, 0x9cc552]]) for (const [x, z, , , y] of plan.props[k]) body(disc(x, z, r), y + y0, y + y1, r, hex, hex);
for (const [x, z, , s, y, , set] of plan.props.cypress) set === 1 ? body(disc(x, z, 1, 6), y + 0.5, y + s * 4, s * 5, 0x2f5a34, 0x3b6b3c) : body(disc(x, z, 1.7, 6), y + 1, y + 2.6, 1, 0x8b9c74, 0x9dae86);
const P = new Float32Array(pos), C = new Float32Array(cs); postMessage({ pos: P, cs: C, houses: plan.houses.length, villas: plan.special.filter(o => o.kind === 'villa').length, vines }, [P.buffer, C.buffer]);
