// T-035-1: streets, blocks and junctions of the bay city as data. A street is the middle line of a
// polyline with a half width; a block is the ring between the offset lines of the streets and edges
// round it, with rounded corners. The asphalt left over at a rounded corner is kept as a small fan.
import { at, curve, smooth, LANE, SOUTH, GROUND, inside, lakeEdge, onCoastRoad } from './land.js';
export { onCoastRoad };

export function offset(P, o) {
    return P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [p[0] + (b[1] - a[1]) / l * o, p[1] - (b[0] - a[0]) / l * o];       // positive: to the left of the way it runs (inland for a street that runs east)
    });
}
export const lengths = P => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return S; };
// Point and direction at distance u along a polyline.
export function along(P, S, u) {
    let i = 1;
    while (i < P.length - 1 && S[i] < u) i++;
    const t = (u - S[i - 1]) / (S[i] - S[i - 1] || 1), dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dz) || 1;
    return [P[i - 1][0] + dx * t, P[i - 1][1] + dz * t, dx / l, dz / l];
}
const lane2 = [[769, 1862.6], [724, 1874.2], [655, 1892.7], [577, 1915.2], [500, 1937.2]];
const X = (s, ...rest) => smooth([at(s, -78), at(s, -52), at(s, -24), at(s, 0), at(s, 24), at(s, 52), at(s, 76), ...rest], 7);
// half: half width of the asphalt. type of the lane marks (material.js): 1 two lanes, 2 two lanes and parking,
// 3 dual carriageway with a planted median and parking.
export const STREETS = {
    drive: { name: 'Corniche Drive', half: 7, type: 2, pts: curve(-78, -172, 300) },
    boulW: { name: 'Marina Boulevard', half: 11, type: 3, pts: [...smooth([[472, 2126], [497, 2117], [520, 2108], [545, 2104.5], [572, 2107.5], [599, 2111], at(-252, 76), at(-240, 76)], 8).filter(p => p[0] < at(-252, 76)[0] - 3), ...curve(76, -252, -172)] },
    boulE: { name: 'Marina Boulevard', half: 11, type: 3, pts: [...curve(76, 185, 392), ...smooth([at(392, 76), [1335, 2185.5], [1352, 2189.6], [1368, 2190], [1386, 2192.5], [1401, 2202], [1415, 2216], [1430, 2231]], 8).slice(1)] },
    x1: { name: 'Opera Avenue', half: 9, type: 2, pts: X(-172, [703, 2036], [709, 1986], [734, 1920], [768.6, 1863]) },
    x2: { name: 'Fountain Avenue', half: 9, type: 2, pts: X(185, [1106, 2040], [1101, 1992], [1086, 1945]) },
    x3: { name: 'Lantern Street', half: 7, type: 1, pts: X(300, at(302, 116), [1246, 2051]) },
    x0: { name: 'West Street', half: 6, type: 1, pts: smooth([[582.5, 2109], at(-290, 113), at(-290, 150), [531, 1996], [502, 1937]], 8) },
    cres: { name: 'Shell Street', half: 7, type: 2, pts: smooth([at(-290, 150), at(-262, 150), at(-232, 150), at(-202, 150), at(-184, 151), [702.6, 2009]], 8) },
    palm: { name: 'Date Street', half: 5, type: 1, pts: smooth([[540.5, 2015], [585, 1996], [632, 1980], [680, 1964], [718, 1953]], 8) },
    lane: { name: 'Crescent Avenue', half: 8, type: 2, pts: smooth(LANE.slice(1).map((p, i) => i ? p : [903, 1839.5]).concat([[1303, 2088.8]]), 8) }
};
for (const id in STREETS) { const s = STREETS[id]; s.id = id; s.S = lengths(s.pts); s.long = s.S.at(-1); }

// ---- blocks
function cross(A, B) {          // first crossing of two polylines, both lengthened at the ends
    const grow = P => { const e = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / l * 40, a[1] + (a[1] - b[1]) / l * 40]; }; return [e(P[0], P[1]), ...P, e(P.at(-1), P.at(-2))]; };
    const P = grow(A), Q = grow(B);
    let best = null, spare = null;
    for (let i = 1; i < P.length; i++) for (let j = 1; j < Q.length; j++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i], [cx, cz] = Q[j - 1], [dx, dz] = Q[j], k = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
        if (Math.abs(k) < 1e-9) continue;
        const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / k, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / k;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const hit = { i: i - 1 + t - 1, j: j - 1 + u - 1, p: [ax + (bx - ax) * t, az + (bz - az) * t] }, out = i === 1 || i === P.length - 1 || j === 1 || j === Q.length - 1;
        if (!out) { best = best || hit; } else spare = spare || hit;
    }
    if (!(best || spare)) throw Error('bay: edges do not meet ' + JSON.stringify([A[0], A.at(-1), B[0], B.at(-1)].map(p => p.map(Math.round))));
    return best || spare;
}
export const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2; };
// edges: [polyline, radius of the corner at its end]. Returns the ring (positive area) and the corner fans.
export function ring(edges) {
    const n = edges.length, hits = edges.map(([A], k) => cross(A, edges[(k + 1) % n][0])), sides = edges.map(([A], k) => {
        const from = hits[(k + n - 1) % n], to = hits[k], a = from.j, b = to.i, out = [from.p];
        if (b > a) { for (let i = Math.max(0, Math.floor(a) + 1); i < b && i < A.length; i++) out.push(A[i]); } else for (let i = Math.min(A.length - 1, Math.ceil(a) - 1); i > b && i >= 0; i--) out.push(A[i]);
        out.push(to.p);
        return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 0.05);
    });
    const cut = (P, d, end) => {    // shortens a side by d at one end; the new end point is last (first)
        const Q = end ? [...P] : [...P].reverse();
        let rest = d;
        while (Q.length > 2) { const l = Math.hypot(Q.at(-1)[0] - Q.at(-2)[0], Q.at(-1)[1] - Q.at(-2)[1]); if (l > rest) break; rest -= l; Q.pop(); }
        const a = Q.at(-2), b = Q.pop(), l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.max(0.05, 1 - rest / l);
        Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        return end ? Q : Q.reverse();
    };
    const trimmed = sides.map((P, k) => { const r1 = edges[k][1], r0 = edges[(k + n - 1) % n][1]; let Q = P; if (r1) Q = cut(Q, r1, true); if (r0) Q = cut(Q, r0, false); return Q; });
    const P = [], fans = [];
    trimmed.forEach((Q, k) => {
        P.push(...Q);
        const r = edges[k][1];
        if (!r) return;
        const a = Q.at(-1), c = hits[k].p, b = trimmed[(k + 1) % n][0], bend = [a];
        for (let i = 1; i < 6; i++) { const t = i / 6, u = 1 - t; const p = [0, 1].map(q => u * u * a[q] + 2 * u * t * c[q] + t * t * b[q]); bend.push(p); P.push(p); }
        bend.push(b);
        fans.push({ c, bend });
    });
    let R = P.filter((p, i) => Math.hypot(p[0] - P[(i + P.length - 1) % P.length][0], p[1] - P[(i + P.length - 1) % P.length][1]) > 0.05);
    if (area(R) < 0) R = R.reverse();
    return { ring: R, fans };
}
const side = (id, o) => offset(STREETS[id].pts, o), line = (...p) => p;
const north = GROUND[0].P, ground = (a, b) => { const n = north.length, find = q => { let k = 0, m = Infinity; north.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < m) { m = d; k = i; } }); return k; }, i = find(a), j = find(b), out = []; for (let k = i; ; k = (k + 1) % n) { out.push(north[k]); if (k === j) break; } return out; };
export function planBlocks() {
    const wall = (s0, s1, sign = 1) => curve(24 * sign, s0, s1), R = 8;
    const lane18 = lane2.map(([x, z]) => [x, z + 5.6]).reverse();
    const defs = {
        quayW: [[wall(-300, -181), 0], [side('x1', 9), R], [side('boulW', -11), 0], [line([541, 2112], [549.5, 2121.2], [558, 2130], [566, 2143], [573, 2158], [580, 2172], [589, 2184]), 0]],
        centre: [[wall(-163, 176), 0], [side('x2', 9), 10], [side('lane', -8), 0], [line([894, 1836], [893, 1860]), 6], [line([893, 1843.5], [874, 1842]), 0], [line([878, 1841.4], [866, 1844], [800, 1861], [760, 1871.6]), R], [side('x1', -9), 0]],
        quayM: [[wall(194, 293), 0], [side('x3', 7), R], [side('boulE', -11), R], [side('x2', -9), 0]],
        quayE: [[wall(307, 426), 0], [ground([1333, 2246], [1383, 2203]), 0], [side('boulE', -11), R], [side('x3', -7), 0]],
        shell: [[side('boulW', 11), R], [side('x1', 9), R], [side('cres', -7), R], [side('x0', -6), R]],
        date: [[side('cres', 7), R], [side('x1', 9), R], [side('palm', -5), 6], [side('x0', -6), 6]],
        upper: [[side('palm', 5), 6], [side('x1', 9), R], [lane18, 6], [side('x0', -6), 6]],
        verge: [[side('boulW', 11), 0], [side('x0', 6), 6], [lane18, 0], [ground([494, 1943], [553, 2090]), 0]],
        lantern: [[side('boulE', 11), R], [side('x3', 7), R], [side('lane', -8), R], [side('x2', -9), R]],
        east: [[side('boulE', 11), 0], [line([1356, 2196], [1350, 2164], [1322, 2122], [1300, 2088]), 0], [side('lane', -8), R], [side('x3', -7), R]],
        crest: [[side('lane', 8), 0], [line([1303, 2095], [1319, 2066]), 0], [ground([1319, 2066], [945, 1806]), 0], [line([945, 1806], [927, 1842]), 0]],
        gardens: [[curve(-24, -163, 176), 0], [side('x2', 9), R], [side('drive', 7), 14], [side('x1', -9), 0]],
        beachE: [[curve(-24, 194, 293), 0], [side('x3', 7), 14], [side('drive', 7), R], [side('x2', -9), 0]],
        corniche: [[curve(-24, SOUTH[0], -181), 0], [side('x1', 9), 16], [side('drive', -7), 16], [side('x3', -7), 0], [curve(-24, 307, SOUTH[1]), 0], [line(at(SOUTH[1], -20), at(SOUTH[1], -60), at(SOUTH[1], -98)), 0], [curve(-94, SOUTH[1], SOUTH[0]), 0], [line(at(SOUTH[0], -98), at(SOUTH[0], -60), at(SOUTH[0], -20)), 0]]
    };
    const out = [];
    for (const id in defs) {
        let r;
        try { r = ring(defs[id]); } catch (e) { e.message += ' in ' + id; throw e; }
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (const [x, z] of r.ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        out.push({ id, ...r, box: [x0, x1, z0, z1], a: Float64Array.from(r.ring.flat()), b: [x0, x1, z0, z1], holes: id === 'centre' ? [Array.from({ length: 96 }, (_, k) => lakeEdge(-k / 96 * Math.PI * 2, 0.9))] : [] });
    }
    return out;
}
export const inBlock = (b, x, z) => inside(b, x, z);

// ---- junctions: arms are [street, direction away from the junction along its points].
export const JUNCTIONS = [
    { id: 'opera', a: 'x1', b: 'boulW', arms: [['x1', 1, 'B'], ['x1', -1, 'B'], ['boulW', -1, 'A']], lit: true },
    { id: 'fountain', a: 'x2', b: 'boulE', arms: [['x2', 1, 'B'], ['x2', -1, 'B'], ['boulE', 1, 'A']], lit: true },
    { id: 'lantern', a: 'x3', b: 'boulE', arms: [['x3', 1, 'B'], ['x3', -1, 'B'], ['boulE', 1, 'A'], ['boulE', -1, 'A']], lit: true },
    { id: 'west', a: 'x0', b: 'boulW', arms: [['x0', 1, 'B'], ['boulW', 1, 'A'], ['boulW', -1, 'A']], lit: true },
    { id: 'crescent', a: 'x2', b: 'lane', arms: [['x2', -1, 'B'], ['lane', 1, 'A'], ['lane', -1, 'A']], lit: true },
    { id: 'corniche', a: 'x2', b: 'drive', arms: [['x2', 1, 'B'], ['drive', 1, 'A'], ['drive', -1, 'A']], lit: true },
    { id: 'lane-x3', a: 'x3', b: 'lane', arms: [['x3', -1, 'B'], ['lane', 1, 'A'], ['lane', -1, 'A']] },
    { id: 'shell-x1', a: 'x1', b: 'cres', arms: [['cres', -1, 'A'], ['x1', 1, 'B'], ['x1', -1, 'B']] },
    { id: 'date-x1', a: 'x1', b: 'palm', arms: [['palm', -1, 'A'], ['x1', 1, 'B'], ['x1', -1, 'B']] },
    { id: 'shell-x0', a: 'x0', b: 'cres', arms: [['cres', 1, 'A'], ['x0', 1, 'B'], ['x0', -1, 'B']] },
    { id: 'date-x0', a: 'x0', b: 'palm', arms: [['palm', 1, 'A'], ['x0', 1, 'B'], ['x0', -1, 'B']] },
    { id: 'bend-w', a: 'x1', b: 'drive', arms: [['x1', 1, 'B'], ['drive', 1, 'A']], bend: true },
    { id: 'bend-e', a: 'x3', b: 'drive', arms: [['x3', 1, 'B'], ['drive', -1, 'A']], bend: true }
];
// Distance along street P of its nearest point to (x, z).
export function project(P, S, x, z) {
    let best = Infinity, u = 0, o = 0;
    for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, l = Math.hypot(dx, dz) || 1, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (l * l))), px = x - ax - t * dx, pz = z - az - t * dz, d = Math.hypot(px, pz);
        if (d < best) { best = d; u = S[i - 1] + t * l; o = (px * dz - pz * dx) / l; }
    }
    return [u, best, o];
}
// Places every junction, and cuts each street into stretches: [from, to, kind]. kind: 'lanes', 'stop+', 'stop-'
// (the line before a junction ahead or behind), 'zebra', 'plain'.
export function planJunctions() {
    const cuts = Object.fromEntries(Object.keys(STREETS).map(k => [k, []]));
    for (const j of JUNCTIONS) {
        const A = STREETS[j.a], B = STREETS[j.b], p = cross(A.pts, B.pts).p;
        [j.x, j.z] = p;
        j.legs = j.arms.map(([id, dir, group]) => {
            const s = STREETS[id], u = project(s.pts, s.S, ...p)[0], other = id === j.a ? B : A, clear = other.half + (j.bend ? 9 : 5.5);
            const leg = { id, dir, group, u, half: s.half, zebra: j.bend ? 0 : u + dir * (clear + 2), stop: u + dir * (clear + 5) };
            const lo = Math.min(u, u + dir * (clear + 0.2)), hi = Math.max(u, u + dir * (clear + 0.2));
            if (hi > 0 && lo < s.long) cuts[id].push([Math.max(0, lo), Math.min(s.long, hi), 'plain']);
            if (!j.bend) {
                const z0 = u + dir * (clear + 0.2), z1 = u + dir * (clear + 3.8), q1 = u + dir * (clear + 5.2);
                cuts[id].push([Math.min(z0, z1), Math.max(z0, z1), 'zebra'], [Math.min(z1, q1), Math.max(z1, q1), dir > 0 ? 'stop-' : 'stop+']);
            }
            return leg;
        });
    }
    // Where a boulevard runs onto the coast road there is no median and no parking.
    for (const id in STREETS) if (STREETS[id].type === 3) {
        const s = STREETS[id]; let from = null;
        for (let u = 0; u <= s.long + 2; u += 2) { const on = u <= s.long && onCoastRoad(...along(s.pts, s.S, u).slice(0, 2), 3); if (on && from === null) from = u; if (!on && from !== null) { cuts[id].push([Math.max(0, from - 1), Math.min(s.long, u + 1), 'plain']); from = null; } }
    }
    const out = {};
    for (const id in STREETS) {
        const s = STREETS[id], list = cuts[id].sort((a, b) => a[0] - b[0]), runs = [];
        let u = 0;
        for (const [a, b, k] of list) { if (a > u + 0.05) runs.push([u, a, 'lanes']); if (b > u) { runs.push([Math.max(a, u), b, k]); u = b; } }
        if (u < s.long - 0.05) runs.push([u, s.long, 'lanes']);
        out[id] = runs;
    }
    return out;
}
