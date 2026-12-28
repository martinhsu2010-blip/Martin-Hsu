// T-057 stage A: the autumn mountain of ?hill=1 for island.js, from the game's own plan. A worker: its ground takes seconds, and the
// switch __HILL must not reach the resort and the uptown quarter of the page.
import { hillGround } from './hill_ground.js';

const { hill: L, uptown, resort } = await hillGround(), P = await import('../../js/world2/hill/plan.js'), { IN_VINES } = await import('../../js/world2/hill/line.js');
const pos = [], cs = []; let c = [1, 1, 1];
const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, col = (hex, k = 1) => { c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => lin(v) * k); };
const tri = (...T) => { for (const p of T) { pos.push(...p); cs.push(...c); } }, quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); }, run = g => { let r; while (!(r = g.next()).done); return r.value; };
// Ground: gold where one walks, rock where it is steep.
const S = 8; for (let x = L.BOX[0]; x < L.BOX[2]; x += S) for (let z = L.BOX[1]; z < L.BOX[3]; z += S) {
    if (L.maskAt(x + S / 2, z + S / 2) <= 0) continue; const p = [[x, z], [x, z + S], [x + S, z + S], [x + S, z]].map(([u, v]) => [u, (L.holds(u, v) ? L.groundAt(u, v) : L.groundAt(x + S / 2, z + S / 2)) + 0.4, v]); if (p.every(q => q[1] < 0.6)) continue;
    const steep = Math.hypot(p[2][1] - p[0][1], p[3][1] - p[1][1]) / (S * 1.41); steep > 0.95 ? col(0x9a8264, 0.75 + 0.25 * ((x + z) / S & 1)) : col(0xb88a35, 0.9); quad(...p);
}
// Roads, a little above it; decks where they are.
let km = 0; for (const r of L.roads) { km += r.len / 1000; for (let q = 0; q < r.len; q += 5) { const e = Math.min(r.len, q + 5), at = (s, o, h) => { const p = L.along(r, s); return [p.x + p.nx * o, p.y + h, p.z + p.nz * o]; }; const g = L.gateAt(r, (q + e) / 2), a = L.halfAt(r, q), b = L.halfAt(r, e), setts = g && g[1] < g[0].setts + 2; col(setts ? 0x8f7f63 : 0x33353a); quad(at(q, -a, 1.4), at(q, a, 1.4), at(e, b, 1.4), at(e, -b, 1.4)); if (setts) continue; col(0xe0a820); quad(at(q, -0.5, 1.7), at(q, 0.5, 1.7), at(e, 0.5, 1.7), at(e, -0.5, 1.7)); } }
for (const s of L.SPANS) if (s.kind === 'viaduct') for (const p of P.piers(s)) { col(0xa8a49a); const w = 1.2; quad([p.x - w, p.foot, p.z], [p.x + w, p.foot, p.z], [p.x + w, p.top, p.z], [p.x - w, p.top, p.z]); quad([p.x, p.foot, p.z - w], [p.x, p.foot, p.z + w], [p.x, p.top, p.z + w], [p.x, p.top, p.z - w]); }
// The streets of the cliff town and of the vineyards it goes over into: their districts draw them only with ?hill=1.
for (const [line, half, hex] of [[resort.HILL.street.p, resort.HILL.street.w / 2, 0x8f7f63], [IN_VINES[2].map(([x, z]) => [x, uptown.base(x, z), z]), IN_VINES[3].b, 0x5c606a]]) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = [-(b[2] - a[2]) / l * half, (b[0] - a[0]) / l * half], at = (p, s) => [p[0] + n[0] * s, p[1] + 1.4, p[2] + n[1] * s]; col(hex); quad(at(a, -1), at(a, 1), at(b, 1), at(b, -1)); }
// The gates at both ends: a pillar with its lantern at each side.
for (const p of P.pillars()) for (const [w, a, b, hex] of [[0.7, 0, 4.4, 0xb8ab92], [0.4, 4.4, 5.4, 0xfff0c0]]) { col(hex); const c = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([u, v]) => [p.x + u, p.z + v]); for (let k = 0; k < 4; k++) { const m = c[k], n = c[(k + 1) % 4]; quad([m[0], p.y + a, m[1]], [n[0], p.y + a, n[1]], [n[0], p.y + b, n[1]], [m[0], p.y + b, m[1]]); } quad(...c.map(m => [m[0], p.y + b, m[1]])); }
// The red bridge.
for (const s of L.SPANS) if (s.kind === 'arch') for (const o of [-6, 6]) for (let k = 0; k < 16; k++) { col(0xb02a22); const at = (t, d) => { const p = L.along(s.r, s.a + (s.b - s.a) * t); return [p.x + p.nx * o, p.y + 1 + 36 * t * (1 - t) + d, p.z + p.nz * o]; }; quad(at(k / 16, 0), at((k + 1) / 16, 0), at((k + 1) / 16, 1.6), at(k / 16, 1.6)); }
// Stream and waterfall.
col(0xe8f2f6); for (let i = 1; i < L.flow.length; i++) { const a = L.flow[i - 1], b = L.flow[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l * 3.5, (b[0] - a[0]) / l * 3.5], ya = L.streamY(i - 1) + 2.4, yb = L.streamY(i) + 2.4; quad([a[0] - n[0], ya, a[1] - n[1]], [a[0] + n[0], ya, a[1] + n[1]], [b[0] + n[0], yb, b[1] + n[1]], [b[0] - n[0], yb, b[1] - n[1]]); }
{ const F = L.FALL, top = L.streamY(L.flow.length - 1) + 2.4, out = t => [F.x + F.tx * (16 + 42 * Math.sqrt(t)), F.z + F.tz * (16 + 42 * Math.sqrt(t))]; for (let k = 0; k < 12; k++) { const p = out(k / 12), q = out((k + 1) / 12), w = 4 + 3 * k / 12, y0 = top * (1 - k / 12), y1 = top * (1 - (k + 1) / 12), n = [-F.tz, F.tx]; quad([p[0] - n[0] * w, y0, p[1] - n[1] * w], [p[0] + n[0] * w, y0, p[1] + n[1] * w], [q[0] + n[0] * w, y1, q[1] + n[1] * w], [q[0] - n[0] * w, y1, q[1] - n[1] * w]); } }
// Every second tree, as a cone.
const T = run(P.trees()).list, n = T.length / 8, HUE = [0xc8541c, 0xd98a22, 0xa83018, 0xe0a63a, 0x9a8a30]; for (let i = 0; i < n; i += 2) { const o = i * 8, x = T[o], z = T[o + 2], y = L.groundAt(x, z), dark = [0, 1, 2, 6, 7].includes(T[o + 7]), r = dark ? 2.2 : 3.6, h = dark ? 13 : 9; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, b = (k + 1) / 5 * 6.283; col(dark ? 0x23412c : HUE[(i * 7 >> 1) % 5], 0.7 + 0.3 * Math.max(0, Math.cos(a - 2))); tri([x + r * Math.cos(a), y + 2, z + r * Math.sin(a)], [x, y + h, z], [x + r * Math.cos(b), y + 2, z + r * Math.sin(b)]); } }
const A = new Float32Array(pos), C = new Float32Array(cs); postMessage({ pos: A, cs: C, km, trees: n }, [A.buffer, C.buffer]);
