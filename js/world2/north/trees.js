// T-046 stage 1, T-049: trees and rocks for the bank behind the port, the sides of the roads and the slopes along the coast road.
// Four forms with the same faces (broad, umbrella pine, cypress, low and wide), so that one call draws them all: a vertex has its place
// in each form and the instance says which one counts. A bush is a broad tree with its trunk in the ground.
import { KIND, TAU, Mesh, random, lump } from './geo.js';
import { land, bankY, bankAt, onBank, landY, inPort, walled, HILLS, hillY } from './land.js';
import { nearest, along, paved, toRing, mix, clamp } from './net.js';
import { furniture, slopeOf } from './roads.js';

const hyp = Math.hypot;
const LEAF = [0x4b5b2a, 0x55642e, 0x445427, 0x5e6a33, 0x596230];
// Lumps of leaves [x, y, z, radius, height to width], by form: from far (1), from the middle (4), near (7). Level 3 is the far one with a third of its faces. A size of 1 is about eight metres.
const CROWNS = [
    { trunk: [0.12, 2.9, 0.05, 0.42], fork: [2.3, [1.5, 4.0, 0.6], [-1.3, 4.3, -0.8], [0.2, 4.6, -1.3]], far: [[0, 4.3, 0, 3.1]], mid: [[0.1, 5.3, 0, 2.3], [1.6, 4.3, 0.7, 1.75], [-1.5, 4.4, -0.7, 1.85], [0.1, 4.1, 1.5, 1.6]],
        near: [[0, 5.2, 0, 2.3], [1.75, 4.3, 0.7, 1.7], [-1.7, 4.5, -0.6, 1.8], [0.3, 4.2, -1.8, 1.55], [-0.5, 4.0, 1.8, 1.55], [0.5, 6.6, 0.4, 1.5], [-1.0, 5.9, 0.9, 1.3]] },
    { trunk: [0.3, 6.8, 0.1, 0.36], fork: [4.9, [1.7, 6.7, 0.6], [-1.5, 6.8, -0.8], [0.3, 6.6, -1.7]], far: [[0, 7, 0, 3.1, 0.38]], mid: [[0, 7.2, 0, 2.5, 0.44], [1.7, 6.9, 0.7, 1.8, 0.42], [-1.6, 7, -0.7, 1.9, 0.42], [0.1, 6.8, 1.6, 1.7, 0.42]],
        near: [[0, 7.2, 0, 2.1, 0.44], [1.9, 6.9, 0.6, 1.7, 0.42], [-1.8, 7, -0.7, 1.8, 0.42], [0.4, 6.8, -2, 1.6, 0.42], [-0.6, 6.7, 1.9, 1.6, 0.42], [0.5, 7.7, 0.3, 1.6, 0.42], [-1, 7.4, 0.9, 1.4, 0.42]] },
    { trunk: [0, 1.7, 0, 0.3], fork: [1.2, [0.3, 2.2, 0.1], [-0.3, 2.3, -0.1], [0, 2.4, -0.3]], far: [[0, 4.9, 0, 1.2, 3.6]], mid: [[0, 2.4, 0, 1.15, 1.4], [0.05, 4.5, 0, 1.15, 1.4], [-0.05, 6.5, 0, 0.9, 1.4], [0, 8.2, 0, 0.55, 1.8]],
        near: [[0, 2, 0, 1.05, 1.15], [0.12, 3.4, 0, 1.15, 1.15], [-0.1, 4.8, 0.1, 1.1, 1.2], [0.05, 6.1, 0, 0.95, 1.25], [0, 7.3, -0.05, 0.75, 1.35], [0, 8.4, 0, 0.5, 1.7], [0.2, 2.6, 0.3, 0.95, 1.2]] },
    { trunk: [0.15, 2.4, 0, 0.38], fork: [0.9, [1.2, 2.5, 0.5], [-1.1, 2.6, -0.5], [0.2, 2.4, -1.2]], far: [[0, 2.7, 0, 2.7, 0.7]], mid: [[0, 3.2, 0, 1.9, 0.78], [1.4, 2.7, 0.6, 1.5, 0.8], [-1.4, 2.8, -0.6, 1.6, 0.8], [0.1, 2.5, 1.5, 1.4, 0.8]],
        near: [[0, 3.2, 0, 1.7, 0.8], [1.5, 2.7, 0.6, 1.4, 0.8], [-1.5, 2.9, -0.5, 1.5, 0.8], [0.2, 2.5, -1.6, 1.35, 0.8], [-0.5, 2.4, 1.6, 1.3, 0.8], [0.7, 4, 0.4, 1.2, 0.8], [-0.8, 3.7, 0.8, 1.1, 0.8]] }];
export const FORMS = CROWNS.length, REACH = [3.3, 3.4, 1.3, 3.1];      // REACH: metres from the trunk to the edge of the crown
const LEVEL = ['near', 'mid', 'far', 'far'], SIDES = [[9, 6], [7, 4], [6, 3], [5, 2]];
function crown(g, level, form) {
    const F = CROWNS[form], rnd = random(77 + level), near = !level, [x, y, z, w] = F.trunk;
    if (level < 2) g.of(KIND.WOOD, () => { g.beam([0, -0.6, 0], [x, y, z], w, w, 0x5b4a38, near ? 7 : 3); if (near) for (const p of F.fork.slice(1)) g.beam([x * 0.6, F.fork[0], z * 0.6], p, 0.2, 0.2, 0x5b4a38, 4); });
    else g.of(KIND.WOOD, () => { const P = [0, 1, 2].map(i => { const c = Math.cos(i * TAU / 3), s = Math.sin(i * TAU / 3); return g.vertex([c * w * 0.55, -0.6, s * w * 0.55], [c, 0, s], 0x5b4a38); }), top = g.vertex([x, y, z], [0, 1, 0], 0x5b4a38); for (let i = 0; i < 3; i++) g.tri(P[(i + 1) % 3], P[i], top); });      // a spike, so that no crown floats
    g.of(KIND.LEAF, () => F[LEVEL[level]].forEach(([x, y, z, r, sy = 0.84], i) => lump(g, x, y, z, r, ...SIDES[level], rnd, [LEAF[(i * 2 + Math.min(2, level)) % LEAF.length]], sy, near ? 0.2 : 0.16, 0)));
}
// The first form as a mesh, the places of its corners in the other forms beside it.
export function* tree(level) {
    let v = null; for (let f = 0; f < FORMS; f++) { const g = new Mesh(level < 2 ? 2 : 1); crown(g, level, f); const w = g.done(); if (!f) v = w; else { if (w.position.length !== v.position.length) throw new Error('tree forms'); v['form' + f] = w.position; } yield; } return v;
}

// ---- what stays free of plants: the view at the junctions and of the signs
// Corridors [ax, az, bx, bz]: from who waits at a junction to a car 42 m away on the other arms, and from a driver's place to a sign ahead.
export function views() {
    const N = land.net, F = furniture(), fans = [], sights = [];
    for (const j of N.junctions) for (const a of j.arms) if (a.yield) {
        let u = 2; while (u < 60 && j.arms.some(k => { if (k.L === a.L || k.yield) return false; const p = j.at(a, u, -2); return nearest(k.L, p[0], p[1], true).d < k.L.half + 3; })) u += 0.25; const eye = j.at(a, u + 0.5, -2);
        for (const b of j.arms) if (b !== a) { const P = [eye], room = b.s > 0 ? b.L.len - b.q0 : b.q0; for (let far = 0; far <= Math.min(room, 45); far += 5) P.push(j.at(b, far, 0)); fans.push(P); }
    }
    for (const b of [...F.boards, ...F.stops]) for (const back of [12, 19, 26, 33, 40, 47, 54, 61, 70]) { const q = b.q - b.dir * back; if (q < 0 || q > b.L.len) continue; const a = along(b.L, q), o = b.dir * 1.9; sights.push([a.x + a.nx * o, a.z + a.nz * o, b.x, b.z, back]); }
    const seg = (x, z, ax, az, bx, bz) => { const u = bx - ax, v = bz - az, t = clamp(((x - ax) * u + (z - az) * v) / (u * u + v * v || 1), 0, 1); return hyp(x - ax - t * u, z - az - t * v); };
    const tri = (x, z, a, b, c) => { const s = (p, q) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]), d = s(a, b), e = s(b, c), f = s(c, a); return d >= 0 && e >= 0 && f >= 0 || d <= 0 && e <= 0 && f <= 0; };
    // Metres to the nearest triangle of view; 0 inside. Metres to the line from a driver to a sign, seen from at most "back" metres.
    const corner = (x, z) => { let d = 99; for (const P of fans) { if (hyp(x - P[0][0], z - P[0][1]) > 110) continue; for (let i = 2; i < P.length; i++) { if (tri(x, z, P[0], P[i - 1], P[i])) return 0; d = Math.min(d, seg(x, z, ...P[i - 1], ...P[i])); } d = Math.min(d, seg(x, z, ...P[0], ...P.at(-1)), seg(x, z, ...P[0], ...P[1])); } return d; };
    const sign = (x, z, back = 99) => { let d = 99; for (const s of sights) if (s[4] <= back && Math.abs(x - s[2]) < 90 && Math.abs(z - s[3]) < 90) d = Math.min(d, seg(x, z, s[0], s[1], s[2], s[3])); return d; };
    const post = (x, z) => { let d = 99; for (const b of [...F.boards, ...F.stops]) d = Math.min(d, hyp(x - b.x, z - b.z)); return d; };
    return { corner, sign, post };
}
// Clumps and clearings: 0 to 1.
export const patch = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.031 + 1.7 * Math.sin(z * 0.027)) * Math.sin(z * 0.041 + 1.3 * Math.sin(x * 0.019));
const clump = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.083 + 1.9 * Math.sin(z * 0.061 + 1)) * Math.sin(z * 0.097 + 1.6 * Math.sin(x * 0.053));
// The ground a plant stands on, or null where none may stand: the port, the beach, walls, the sea.
export function soil(x, z) {
    if (inPort(x, z, 4)) return null; if (onBank(x, z)) return bankY; const { main } = land.net, m = nearest(main, x, z); if (m.o < 0 && m.d < 60 && m.q > 0 && m.q < main.len && walled(x)) return null;
    const y = landY(x, z); return y === null || y < 3 ? null : landY;
}
// Where they stand: 5 numbers each (x, y, z, size, turn + form * TAU); the stones as a mesh. The first so many are a fair choice of all, with
// more of those one drives past: a phone takes a part from the front.
export function* woods(g) {
    const { main, old, knoll } = land.net, rnd = random(90210), R = [], side = [], hill = [], roads = [main, old.coast, old.cape, old.windridge, old.northgate, knoll], V = views(), grid = new Map(), key = (i, j) => i * 4096 + j;
    const edge = (x, z) => { let d = 999; for (const L of roads) d = Math.min(d, nearest(L, x, z).d - L.half); for (const j of land.net.junctions) if (hyp(x - j.x, z - j.z) < 70) d = Math.min(d, paved(j, x, z) ? 0 : toRing(j.ring, x, z)); return d; };
    // Not into one another.
    const room = (x, z, r) => { const i = Math.floor(x / 4) + 1000, j = Math.floor(z / 4) + 1000; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const [u, v, q] of grid.get(key(a, b)) || []) if (hyp(u - x, v - z) < (r + q) * 0.5) return false; const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, r]); return true; };
    const plant = (T, x, z, f, s, turn, form) => { const bush = s < 0.5, r = REACH[bush ? 0 : form] * s; if (V.corner(x, z) < r + 1.2 || V.sign(x, z) < r + 2.2 || f === landY && Math.abs(landY(x, z) - landY(x, z, true)) > 0.35 || !room(x, z, Math.min(r, 3.4))) return false; T.push([x, f(x, z) - (f === bankY ? 0 : 0.1), z, s, turn * TAU * 0.999 + (bush ? 0 : form) * TAU]); return true; };
    // Pines and cypresses by the sea and on the bank, broad trees inland, each kind in groups.
    const kind = (x, z, a, sea) => { const k = 0.5 + 0.5 * Math.sin(x * 0.043 + 2.2 * Math.sin(z * 0.037 + 0.6)), v = 0.62 * k + 0.38 * a; return sea ? v < 0.42 ? 1 : v < 0.60 ? 2 : v < 0.80 ? 3 : 0 : v < 0.26 ? 1 : v < 0.38 ? 2 : v < 0.60 ? 3 : 0; };
    // Along the roads, thickest where one drives, in clumps with clearings between.
    const ways = [[main, 0, main.len, 1.7], [old.coast, 0, nearest(old.coast, 850, -1890).q, 1.5], [knoll, 0, knoll.len, 1.5], [old.cape, 0, old.cape.len, 1.1], [old.windridge, 0, 190, 1.0], [old.northgate, 0, 190, 1.0]], per = [];
    for (const [L, q0, q1, k] of ways) for (let q = q0; q < q1; q += 1 / k) for (const s of [-1, 1]) per.push([L, q, s]);
    for (let i = per.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [per[i], per[j]] = [per[j], per[i]]; }
    for (let i = 0; i < per.length; i++) {
        if (i % 120 === 119) yield; const [L, q, s] = per[i], a = along(L, q + rnd() * 2), depth = rnd() ** 1.5, small = rnd() < 0.30, o = s * (L.half + (small ? 2.6 + 9 * depth : 5.2 + 25 * depth)), x = a.x + a.nx * o + (rnd() - 0.5) * 2, z = a.z + a.nz * o + (rnd() - 0.5) * 2, b = rnd(), t = rnd(), c = rnd(), m = rnd();
        if (clump(x, z) < 0.16 + 0.34 * b) continue; const f = soil(x, z); if (!f) continue; const e = edge(x, z); if (e < (small ? 3.2 : 5)) continue; const n = slopeOf(f, x, z); if (n[1] < 0.72) continue; if (f === bankY && small && e < 2.6) continue;
        const bank = f === bankY; plant(side, x, z, f, small ? 0.26 + 0.2 * m : (bank ? 0.56 : 0.66) + (bank ? 0.42 : 0.6) * m * m, t, kind(x, z, c, bank || z < -1880));
    }
    // The rest of the bank.
    for (let i = 0; i < 1900; i++) { if (i % 200 === 199) yield; const x = -235 + 740 * rnd(), a = rnd(), b = rnd(), s = rnd(), t = rnd(), c = rnd(), e = bankAt(x); if (!e || e[1] - e[0] < 9) continue; const z = mix(e[0] + 3.4, e[1] - 3.4, a), rim = Math.min(z - e[0], e[1] - z); if (patch(x, z) < 0.12 + 0.36 * b || edge(x, z) < (rim < 8 ? 3 : 5) || !onBank(x, z)) continue; const n = slopeOf(bankY, x, z), y = bankY(x, z); if (n[1] < 0.93 && s < 0.08) { if (V.corner(x, z) > 2 && V.sign(x, z) > 2) R.push([x, y, z, 0.4 + t * 0.8]); continue; } plant(i % 2 ? side : hill, x, z, bankY, rim < 8 ? 0.32 + 0.16 * s : 0.52 + 0.48 * s, t, kind(x, z, c, true)); }
    // The slopes south of the coast road: woods with clearings.
    for (let i = 0; i < 13000 && hill.length < 3300; i++) { if (i % 250 === 249) yield; const x = HILLS.x0 + 8 + rnd() * (HILLS.nx * 4 - 20), z = -1920 + rnd() * 296, s = rnd(), t = rnd(), b = rnd(), c = rnd(), y = hillY(x, z), n = slopeOf(hillY, x, z), steep = 1 - n[1]; if (y < 6 || nearest(old.coast, x, z).o < 0 && x > old.coast.x[0] || patch(x, z) + Math.min(0.25, steep * 2) < 0.20 + 0.42 * b || edge(x, z) < 5) continue; if (s < 0.03 && steep > 0.04) { if (V.corner(x, z) > 2 && V.sign(x, z) > 2) R.push([x, y, z, 0.6 + t * 1.1]); continue; } plant(hill, x, z, hillY, 0.70 + 0.62 * s, t, kind(x, z, c, false)); }
    for (const [T, w] of [[side, 0.62], [hill, 1]]) T.forEach((p, i) => { p.push((i + 0.5) / T.length * w); }); const all = [...side, ...hill].sort((a, b) => a[5] - b[5]), out = new Float32Array(all.length * 5); all.forEach((p, i) => { for (let k = 0; k < 5; k++) out[i * 5 + k] = p[k]; });
    g.of(KIND.CONCRETE, () => { for (const [x, y, z, r] of R) lump(g, x, y + r * 0.2, z, r, 6, 4, rnd, [0x7d7869, 0x8a8474, 0x6f6b5e], 0.7, 0.2, 0.9); }); g.points = out;
}
