// T-045: what stands where: guardrails, posts, signs, lamps, kerbs, the trees and what grows under them. Pure numbers from the
// network and the ground (land.js), the same on every machine.
import { LAKE, VERGE, BANK, PLACES, SUMMIT } from './data.js';
import { along, halfAt, nearest, near, paved, inRing, clamp, ss, mix } from './net.js';
import { land, G, BOX, groundAt, maskAt, cityAt, floorAt, heightOn, toShore, dammed, damLine, DAM_TOP, toFillet } from './land.js';
import { hash, noise } from './random.js';
import { VARIANTS, CONIFERS, LOW } from './trees.js';

const hyp = Math.hypot, TAU = 2 * Math.PI;
export const CELL = 64, COLS = Math.ceil((BOX[2] - BOX[0]) / CELL), ROWS = Math.ceil((BOX[3] - BOX[1]) / CELL), CELLS = COLS * ROWS;
export const cellOf = (x, z) => clamp(Math.floor((z - BOX[1]) / CELL), 0, ROWS - 1) * COLS + clamp(Math.floor((x - BOX[0]) / CELL), 0, COLS - 1);
export const boxOfCell = i => { const a = BOX[0] + i % COLS * CELL, b = BOX[1] + Math.floor(i / COLS) * CELL; return [a, b, Math.min(BOX[2], a + CELL), Math.min(BOX[3], b + CELL)]; };

// The 40 m along both arms of a corner that a driver must see across.
export const SIGHT = 40;
export function sight(J) { return J.triangles ||= J.corners.filter(c => c.R).map(c => { const p = (a, side) => { const u = Math.min(a.len, SIGHT + 2); return J.at(a, u, side * halfAt(a.r, a.q0 + a.s * u)); }; return [[J.x, J.z], p(c.a, 1), p(c.b, -1)]; }); }
export const inSight = (x, z) => land.net.junctions.some(j => hyp(x - j.x, z - j.z) < 75 && (inRing(j.ring, x, z) || sight(j).some(t => inRing(t, x, z))));
// Metres from the outer edge of the nearest verge (negative on it), and that road.
export function offRoad(x, z) { let e = 1e9, b = null; for (const n of near(land.net, x, z)) { const d = n.d - halfAt(n.r, n.q) - VERGE; if (d < e) { e = d; b = n; } } for (const j of land.net.junctions) if (hyp(x - j.x, z - j.z) < 80 && (paved(j, x, z) || toFillet(j, x, z))) e = Math.min(e, -1); return [e, b]; }
const inMouth = (r, q, m = 0) => land.net.junctions.some(j => j.arms.some(a => a.r === r && (q - a.q0) * a.s > -a.mouth - m && (q - a.q0) * a.s < a.mouth + m));
const place = (r, q, o) => { const p = along(r, q); return [p.x + p.nx * o, p.z + p.nz * o, p]; };

// ---- where the arms of a junction lead: the nearest way to each place
function ways() {
    const N = land.net, goal = { centre: [['highway', 0]], i15: [['highway', 1], ['river-east', 1]], tokyo: [['tokyo-gate', 0], ['tokyo-lane', 0]], west: [['shore-west', 0], ['shore-link', 0], ['shore-east', 1]], summit: [['touge', nearest(N.byId.touge, SUMMIT.x, SUMMIT.z).q / N.byId.touge.len]], lake: [['lake', 0.72]] };
    // Straight to it along an arm, if no other junction lies between.
    const direct = (j, a, k) => { let d = 1e9; for (const [id, t] of goal[k]) { const r = N.byId[id], q = t * r.len, u = (q - a.q0) * a.s; if (a.r !== r || u < 2 || N.junctions.some(o => o !== j && o.arms.some(b => b.r === r && (b.q0 - a.q0) * a.s > 1 && u - (b.q0 - a.q0) * a.s > 1))) continue; d = Math.min(d, u); } return d; };
    const D = new Map(); for (const k in goal) { const d = new Map(N.junctions.map(j => [j, 1e9])); for (let pass = 0; pass < 8; pass++) for (const j of N.junctions) for (const a of j.arms) { const o = next(j, a); d.set(j, Math.min(d.get(j), direct(j, a, k), o ? o[1] + d.get(o[0]) : 1e9)); } D.set(k, d); }
    const out = new Map(); for (const j of N.junctions) out.set(j, j.arms.map(a => { const list = [], o = next(j, a); for (const k in goal) { const d = Math.min(direct(j, a, k), o && o[0] !== j ? o[1] + D.get(k).get(o[0]) : 1e9); if (d < 9e8) list.push([k, d]); } return list; }));
    return { out, D };
}
// The next junction along an arm.
export function next(j, a) { let b = null; for (const o of land.net.junctions) for (const c of o.arms) if (c.r === a.r && (c.q0 - a.q0) * a.s > 1) { const d = (c.q0 - a.q0) * a.s; if (!b || d < b[1]) b = [o, d]; } return b; }

// ---- things along the roads
let things = null;
export const forget = () => { things = squares.of = squares.map = null; };
export function furniture() {
    if (things) return things; const N = land.net, O = { rails: [], posts: [], boards: [], chevrons: [], km: [], lamps: [], kerbs: [], spans: [] }, clear = (x, z, m = 0.2) => { const [e] = offRoad(x, z); return e > m && !inSight(x, z); };
    for (const r of N.roads) {
        // Guardrail: ground that falls away more than 3 m within 20 m of the paving.
        for (const s of [-1, 1]) {
            const need = new Uint8Array(r.n + 1); for (let i = 0; i <= r.n; i++) { const q = i * r.d, h = halfAt(r, q), y = r.y[i]; let low = 0; for (let e = VERGE + 1; e <= 20; e += 2) { const x = r.x[i] - r.tz[i] * (h + e) * s, z = r.z[i] + r.tx[i] * (h + e) * s; if (x < G.x0 + 4 || z < G.z0 + 4 || x > BOX[2] - 4 || z > BOX[3] - 4) break; const o = near(N, x, z).some(n => n.r !== r && n.d < halfAt(n.r, n.q) + VERGE); if (o) break; low = Math.max(low, y - groundAt(x, z), toShore(x, z) < 1 ? 4 : 0); } if (low > 2.9) need[i] = 1; }
            if (r.span) for (let i = 0; i <= r.n; i++) if (i * r.d > r.span.a - 26 && i * r.d < r.span.b + 26) need[i] = 1;
            const grow = Math.round(8 / r.d), fill = Math.round(18 / r.d), A = need.slice(); for (let i = 0; i <= r.n; i++) if (need[i]) for (let k = -grow; k <= grow; k++) if (A[i + k] === 0) A[i + k] = 1; for (let i = 0, last = -99; i <= r.n; i++) if (A[i]) { if (i - last > 1 && i - last < fill) A.fill(1, last, i); last = i; }
            const ok = i => { const q = i * r.d; if (inMouth(r, q, 1.5) || r.span && q > r.span.a - 0.5 && q < r.span.b + 0.5) return false; const [x, z] = place(r, q, s * (halfAt(r, q) + VERGE + 0.35)); return cityAt(x, z) > 4 && !inSight(x, z) && !near(N, x, z).some(n => n.r !== r && n.d < halfAt(n.r, n.q) + VERGE + 0.2); };
            let from = -1; for (let i = 0; i <= r.n + 1; i++) { const on = i <= r.n && A[i] && ok(i); if (on && from < 0) from = i; if (!on && from >= 0) { if ((i - 1 - from) * r.d > 10) O.rails.push({ r, s, a: from * r.d, b: (i - 1) * r.d }); from = -1; } }
        }
        const railed = (q, s) => O.rails.some(l => l.r === r && l.s === s && q > l.a - 1 && q < l.b + 1), bend = q => { const a = along(r, q - 6), b = along(r, q + 6); return Math.asin(clamp(a.tx * b.tz - a.tz * b.tx, -1, 1)) / 12; };      // > 0: to the right
        for (let q = 12; q < r.len - 8; ) {
            const k = Math.abs(bend(q)), step = k > 0.018 ? 10 : k > 0.006 ? 20 : 40; for (const s of [-1, 1]) { const h = halfAt(r, q), [x, z] = place(r, q, s * (h + VERGE + 0.4)); if (inMouth(r, q, 2) || r.span && q > r.span.a - 1 && q < r.span.b + 1 || !clear(x, z) || cityAt(x, z) < 6) continue; O.posts.push({ x, z, r, q, s, on: railed(q, s) }); } q += step;
        }
        // Chevrons on the outer side of tight bends, for both directions.
        for (let q = 16; q < r.len - 12; q += 11) { const k = bend(q); if (Math.abs(k) < 1 / 62 || inMouth(r, q, 10)) continue; const s = k > 0 ? -1 : 1, [x, z, p] = place(r, q, s * (halfAt(r, q) + VERGE + 1.5)); if (!clear(x, z, 0.8)) continue; O.chevrons.push({ r, q, x, z, tx: p.tx, tz: p.tz, s }); }
        // Kilometre posts every 500 m, alternately.
        for (let q = 250, n = 1; q < r.len - 40; q += 500, n++) { const [x, z, p] = place(r, q, halfAt(r, q) + VERGE + 0.9); if (!inMouth(r, q, 6) && clear(x, z) && !(r.span && Math.abs(q - r.span.q) < 30)) O.km.push({ x, z, tx: p.tx, tz: p.tz, n: q / 1000 }); }
        // Where a city street becomes a forest road: kerbs that sink into the verge, lamps farther and farther apart.
        for (const end of [0, 1]) { const o = end ? r.to : r.from; if (!o || /^I1|East–I12|Riverside–I15|country|tokyo street/.test(o.join || '')) continue; const Q = u => end ? r.len - u : u, first = r.id === 'highway' ? 13 : 0, reach = Math.min(r.len * 0.6, 118); O.kerbs.push({ r, Q, a: first, b: Math.min(reach, 84), end });
            for (const [i, u] of [8, 30, 56, 86, 116].entries()) { if (u + first > reach) break; for (const s of i % 2 ? [1] : i ? [-1] : [-1, 1]) { const q = Q(u + first), [x, z, p] = place(r, q, s * (halfAt(r, q) + VERGE + 0.6)); if (inMouth(r, q, 1) || inSight(x, z) || offRoad(x, z)[0] < 0.2) continue; O.lamps.push({ x, z, dx: -p.nx * s, dz: -p.nz * s, far: i }); } }
            const name = r.id === 'highway' ? 'centre' : r.id.startsWith('tokyo') ? 'tokyo' : 'west'; for (const [u, into, k] of [[74, 1, name], [96, 0, 'forest']]) for (const v of [u, u - 14, u - 28, u + 14]) { const q = Q(Math.min(v + first, reach + 20)), dir = into ? (end ? 1 : -1) : end ? -1 : 1, [x, z, p] = place(r, q, dir * (halfAt(r, q) + VERGE + 2.6)); if (inMouth(r, q, 4) || !clear(x, z, 1.8) || cityAt(x, z) < 3) continue; O.boards.push({ x, z, tx: p.tx * dir, tz: p.tz * dir, entry: k }); break; } }
        if (r.span) O.spans.push({ r, ...r.span });
    }
    // Direction boards: 150 m before each junction and at it, on the right, for each way in.
    const W = ways(); for (const j of N.junctions) for (const [k, a] of j.arms.entries()) {
        const rows = [], th = i => { let d = j.arms[i].th - a.th - Math.PI; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };      // 0 straight on, > 0 to the right
        const lists = W.out.get(j).map((l, i) => i === k ? [] : l.filter(([p, d]) => !W.out.get(j).some((m, o) => o !== i && m.some(([q, e]) => q === p && e < d - 1))));
        const back = new Set(W.out.get(j)[k].filter(([p, d]) => !W.out.get(j).some((m, o) => o !== k && m.some(([q, e]) => q === p && e < d))).map(p => p[0]));
        lists.forEach((l, i) => { for (const [p, d] of l.filter(([p]) => !back.has(p)).sort((x, y) => x[1] - y[1]).slice(0, 2)) { const t = th(i); rows.push({ p, d, t: Math.abs(t) < 0.5 ? 0 : clamp(Math.round(t / 0.785) || Math.sign(t), -3, 3) }); } }); if (!rows.length) continue;
        rows.sort((x, y) => Math.abs(x.t) - Math.abs(y.t) || x.t - y.t || x.d - y.d); const seen = new Set(), list = rows.filter(x => !seen.has(x.p) && seen.add(x.p)).slice(0, 5);
        for (const [n, tries] of [[0, [150, 140, 160, 130, 170, 120, 110, 100, 90]], [1, [46, 50, 54, 58, 63, 68, 74]]]) for (const u of tries) {
            if (u > a.len - 6) continue; const q = a.q0 + a.s * u, o = next(j, a); if (o && u > o[1] - 50 || inMouth(a.r, q, 5) || a.r.span && q > a.r.span.a - 6 && q < a.r.span.b + 6) continue; const [x, z, p] = place(a.r, q, -a.s * (halfAt(a.r, q) + VERGE + 2.3)); if (!clear(x, z, 1.4) || cityAt(x, z) < 3 || O.boards.some(b => hyp(b.x - x, b.z - z) < 9)) continue; O.boards.push({ x, z, tx: -p.tx * a.s, tz: -p.tz * a.s, rows: list, j: j.id, u, n }); break;
        }
    }
    // Street lamps all along, on alternate sides, clear of whatever else stands by the road, of bridges and of the water.
    const spans = N.roads.filter(r => r.span).map(r => ({ ...along(r, r.span.q), reach: (r.span.b - r.span.a) / 2 + 9 })), apart_ = (x, z, list, m) => list.every(o => (o.x - x) ** 2 + (o.z - z) ** 2 > m * m);
    for (const r of N.roads) { const every = r.cls === 'highway' ? 46 : 52; let side = 1;
        for (let q0 = 24; q0 < r.len - 10; q0 += every) { let done = false; for (const v of [0, 5, -5, 10, -10]) { for (const s of [side, -side]) { const q = q0 + v, [x, z, p] = place(r, q, s * (halfAt(r, q) + VERGE + 1));
            if (q < 6 || q > r.len - 6 || inMouth(r, q, 1) || inSight(x, z) || offRoad(x, z)[0] < 0.4 || toShore(x, z) < 3 || cityAt(x, z) < 3 || spans.some(b => hyp(b.x - x, b.z - z) < b.reach) || !apart_(x, z, O.lamps, every * 0.6) || !apart_(x, z, O.boards, 5) || !apart_(x, z, O.chevrons, 2.6) || !apart_(x, z, O.km, 3)) continue;
            O.lamps.push({ x, z, dx: -p.nx * s, dz: -p.nz * s, far: 9 }); side = -s; done = true; break; } if (done) break; } } }
    // Install last, so warnings cannot displace any existing furniture.
    O.curves = []; O.skipped = [];
    const occupied = [...O.chevrons, ...O.lamps, ...O.km, ...O.posts];
    for (let i = 0; i < O.chevrons.length;) {
        const first = O.chevrons[i++], { r, s } = first;
        let last = first;
        while (i < O.chevrons.length) {
            const b = O.chevrons[i];
            if (b.r !== r || b.s !== s || b.q !== last.q + 11) break;
            last = b; i++;
        }
        for (const dir of [1, -1]) {
            const start = (dir > 0 ? first : last).q, reasons = new Set();
            let placed = false;
            for (let step = 0; step <= 30; step++) {
                const lead = 75 + (step % 2 ? 1 : -1) * Math.ceil(step / 2), q = start - dir * lead;
                if (q < 2 || q > r.len - 2) { reasons.add('road end'); continue; }
                const [x, z, p] = place(r, q, dir * (halfAt(r, q) + VERGE + 1.5));
                if (inMouth(r, q, 2)) { reasons.add('junction'); continue; }
                if (spans.some(b => hyp(b.x - x, b.z - z) < b.reach)) { reasons.add('bridge'); continue; }
                if (cityAt(x, z) < 4) { reasons.add('city edge'); continue; }
                if (!clear(x, z, 0.9) || ![-0.7, 0.7].every(u => clear(x + u * p.nx, z + u * p.nz))) {
                    reasons.add('verge or sight'); continue;
                }
                if (!apart_(x, z, O.boards, 5) || !apart_(x, z, occupied, 2)) { reasons.add('furniture'); continue; }
                const b = { r, start, dir, q, x, z, tx: p.tx * dir, tz: p.tz * dir, right: s * dir < 0 };
                O.curves.push(b); occupied.push(b); placed = true; break;
            }
            if (!placed) O.skipped.push({ r, start, dir, reason: [...reasons].join(', ') });
        }
    }
    return things = O;
}
// Light of the lamps at a point, 0 to 1.
const REACH = 35, squares = { of: null, map: null }, square = (x, z) => Math.floor(x / REACH) * 4096 + Math.floor(z / REACH);
export function lampLight(x, z) {
    const { lamps } = furniture(); if (squares.of !== lamps) { squares.of = lamps; squares.map = new Map(); for (const p of lamps) { const a = p.x + p.dx * 2.2, b = p.z + p.dz * 2.2; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = square(a + i * REACH, b + j * REACH); if (!squares.map.has(k)) squares.map.set(k, []); squares.map.get(k).push(a, b); } } }
    const l = squares.map.get(square(x, z)); let sum = 0; if (l) for (let i = 0; i < l.length; i += 2) { const d = (l[i] - x) ** 2 + (l[i + 1] - z) ** 2; if (d < 1200) sum += 1 / (1 + d * d / 60000) * (1 - d / 1200); } return Math.min(1, sum);
}
export const PLACE_KEYS = Object.keys(PLACES);

// ---- trees: one in each square of a grid, moved about in it, where a tree can stand
export const GAP = 5.5, TREE = 8;      // numbers of a tree: x, y, z, scale, yaw, lean, tint, variant
const SPECIES_AT = { spruce: 0, tall: 3, fir: 6, pine: 9, aspen: 12, birch: 14 };
const ROUND = [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]], foot = (x, z) => { const y = floorAt(x, z); return y === null ? groundAt(x, z) : y; };
// Metres to the nearest of some streets [{ half, pts }].
const apart = (list, x, z) => { let d = 1e9; for (const P of list) for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], u = P.pts[i][0] - a[0], v = P.pts[i][1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1), 0, 1); d = Math.min(d, hyp(x - a[0] - t * u, z - a[1] - t * v) - P.half); } return d; };
export function* trees({ others = [], links = [] } = {}) {
    const nx = Math.floor((BOX[2] - BOX[0]) / GAP), nz = Math.floor((BOX[3] - BOX[1]) / GAP), out = [], grid = new Map(), O = furniture(), boards = [...O.boards, ...O.lamps, ...O.km, ...O.chevrons];
    for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
            const x = BOX[0] + (i + 0.08 + 0.84 * hash(i, j, 1)) * GAP, z = BOX[1] + (j + 0.08 + 0.84 * hash(i, j, 2)) * GAP; if (maskAt(x, z) < 3) continue;
            const [e, n] = offRoad(x, z), rag = noise(x / 13, z / 13, 5), rim = 1.3 + 4.2 * rag * rag; if (e < rim) continue; const y = groundAt(x, z); if (y < 1.1) continue; const c = cityAt(x, z); if (c < 7) continue;
            const s = toShore(x, z); if (s < 4.5 + 5 * rag || s < 26 && dammed(x, z, 3)) continue; const slope = hyp(groundAt(x + 3, z) - groundAt(x - 3, z), groundAt(x, z + 3) - groundAt(x, z - 3)) / 6; if (slope > 1.15) continue;
            // Clearings, and thinner woods towards the cities; at the road the forest is closed.
            const open = noise(x / 46, z / 46, 9), near_ = ss((34 - e) / 20); if (hash(i, j, 3) < ss((open - 0.70) / 0.14) * (1 - near_) * 0.9 + (1 - ss((c - 6) / 55)) * 0.55 + 0.05) continue;
            let low = foot(x, z), high = low; if (slope > 0.12 || e < 9 || s < 45) for (const [a, b] of ROUND) { const v = foot(x + a, z + b); low = Math.min(low, v); high = Math.max(high, v); } if (high - low > 0.8) continue;
            if (land.flags.cbd && hyp(x - 356, z + 160) < 40) continue; if (inSight(x, z) || others.length && apart(others, x, z) < 13 || links.length && apart(links, x, z) < 11) continue; if (boards.some(b => (b.x - x) ** 2 + (b.z - z) ** 2 < 1300 && (hyp(b.x - x, b.z - z) < 3 || (b.tx !== undefined && b.rows || b.entry) && (x - b.x) * b.tx + (z - b.z) * b.tz < 3 && (x - b.x) * b.tx + (z - b.z) * b.tz > -34 && Math.abs((x - b.x) * -b.tz + (z - b.z) * b.tx) < 3.6))) continue;
            // Gold along the western highway, pine along its straight middle, spruce elsewhere, all mixed at their edges.
            const h = land.net.byId.highway, dh = n && n.r === h ? n.d : nearest(h, x, z, 0, h.n).d, grove = noise(x / 38, z / 38, 21), gold = clamp(ss((1090 - x) / 330) * ss((150 - dh) / 90) * (0.20 + 0.95 * ss((grove - 0.34) / 0.3)) + 0.05 * ss((grove - 0.72) / 0.1), 0, 0.86), stand = noise(x / 105, z / 105, 33) + 0.42 * ss((x - 930) / 120) * ss((1640 - x) / 90) * ss((130 - dh) / 60), p = hash(i, j, 4), k = hash(i, j, 5);
            let kind = p < gold ? k < 0.66 ? 'aspen' : 'birch' : e < rim + 2.5 && k < 0.34 ? 'fir' : stand > 0.66 ? k < 0.80 ? 'pine' : k < 0.9 ? 'tall' : 'fir' : k < 0.40 ? 'tall' : k < 0.66 ? 'spruce' : k < 0.80 ? 'pine' : 'fir'; if (kind === 'spruce' && e < 3.4) kind = 'tall';
            // Never the shape of the nearest neighbours.
            const count = CONIFERS[kind] ? 3 : 2; let v = Math.floor(hash(i, j, 6) * count), best = -1; for (let t = 0; t < count; t++) { const w = SPECIES_AT[kind] + (v + t) % count; let d = 99; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const o = grid.get((j + b) * nx + i + a); if (o !== undefined && out[o * TREE + 7] === w) d = Math.min(d, hyp(out[o * TREE] - x, out[o * TREE + 2] - z)); } if (d > best + 0.01) { best = d; if (t) v = (Math.floor(hash(i, j, 6) * count) + t) % count; } if (d === 99) break; }
            const q = hash(i, j, 7), scale = 0.75 + 0.5 * (e < 9 ? 0.15 + 0.7 * q : 0.2 + 0.8 * Math.sqrt(q)); grid.set(j * nx + i, out.length / TREE); out.push(x, low - 0.12 - 0.08 * slope, z, scale, hash(i, j, 8) * TAU, 0.052 * hash(i, j, 10), hash(i, j, 11), SPECIES_AT[kind] + v);
        }
        if (j % 4 === 3) yield;
    }
    // Cull only after choosing variants so a missing tree cannot change its neighbours.
    let keep = 0;
    for (let i = 0; i < out.length; i += TREE) {
        const x = out[i], z = out[i + 2];
        if (O.curves.some(b => {
            const dx = x - b.x, dz = z - b.z, ahead = dx * b.tx + dz * b.tz;
            return ahead > -22 && ahead < 2 && Math.abs(dz * b.tx - dx * b.tz - Math.min(0, ahead) * 0.24) < 2.2;
        })) continue;
        if (keep !== i) out.copyWithin(keep, i, i + TREE);
        keep += TREE;
    }
    out.length = keep;
    // In the order of the squares, so that each draws its own.
    const n = out.length / TREE, id = new Uint16Array(n), first = new Uint32Array(CELLS + 1); for (let i = 0; i < n; i++) { id[i] = cellOf(out[i * TREE], out[i * TREE + 2]); first[id[i] + 1]++; } for (let i = 0; i < CELLS; i++) first[i + 1] += first[i]; yield; const at = first.slice(), list = new Float32Array(n * TREE); for (let i = 0; i < n; i++) { const k = at[id[i]]++; for (let e = 0; e < TREE; e++) list[k * TREE + e] = out[i * TREE + e]; }
    return { list, first };
}
// Radius of a trunk at breast height.
export const TRUNK = VARIANTS.map(([k]) => ({ spruce: 0.42, tall: 0.44, fir: 0.24, pine: 0.36, aspen: 0.22, birch: 0.24 })[k]);

// ---- under the trees: bushes, saplings, grass, ferns, wood, stones of a 32 m square, found when somebody comes near
export const PATCH = 32, PW = Math.ceil((BOX[2] - BOX[0]) / PATCH);
const KIND = Object.fromEntries(LOW.map((k, i) => [k, i]));
export function under(id, thin = 1, streets = []) {
    const X = BOX[0] + id % PW * PATCH, Z = BOX[1] + Math.floor(id / PW) * PATCH, out = [], g = 1.28, n = Math.floor(PATCH / g); if (maskAt(X + 16, Z + 16) < -30) return new Float32Array(0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const I = id * 64 + i, J = j + 1000, x = X + (i + hash(I, J, 1)) * g, z = Z + (j + hash(I, J, 2)) * g; if (x > BOX[2] - 4 || z > BOX[3] - 4 || maskAt(x, z) < 1) continue; const p = hash(I, J, 3), [e] = offRoad(x, z); if (e < 0.35 || cityAt(x, z) < 2 || streets.length && apart(streets, x, z) < 3) continue; const s = toShore(x, z); if (s < 0.7 || s < 24 && dammed(x, z, 2)) continue; const y = foot(x, z); if (y < 0.6) continue;
        const wet = s < 9, patch = noise(x / 9, z / 9, 40), sun = ss((9 - e) / 7), k = hash(I, J, 4); let kind = null, size = 0.8 + 0.5 * hash(I, J, 5);
        if (p < (0.50 * sun * (0.4 + patch) + 0.03 + (wet ? 0.2 : 0)) * thin) kind = wet && k < 0.6 ? 'reed' : k < 0.6 ? 'grass' : 'grass2'; else if (e > 1.2) { const q = hash(I, J, 6); if (q < 0.030 * thin * (0.4 + 1.3 * patch)) kind = 'fern'; else if (q < 0.045 * thin) kind = k < 0.5 ? 'bush' : 'bush2'; else if (q < 0.063 * thin) kind = e > 2.5 ? k < 0.5 ? 'sapling' : 'sapling2' : 'bush2'; else if (e > 3 && q < 0.0665) kind = 'log'; else if (e > 3 && q < 0.0695) kind = 'stump'; else if (q < (s < 6 ? 0.12 : 0.0755)) kind = e > 3 && k < 0.45 ? 'rock' : 'rock2'; }
        if (!kind) continue; if (/sapling|bush|rock|log|stump|fern/.test(kind) && inSight(x, z)) continue; if (/grass|reed/.test(kind) && e < 0.35) continue; out.push(x, y - 0.03, z, size * (kind === 'rock' ? 0.7 + 0.9 * k : 1), hash(I, J, 7) * TAU, 0, hash(I, J, 8), KIND[kind]);
    }
    return Float32Array.from(out);
}

// ---- what a car or a person cannot pass: upright boxes [x, y, z, half x, half y, half z, yaw], in classes of one size each
export const SOLID = 6;      // class, x, y, z, yaw, pitch
export const CLASSES = [[0.20, 3, 0.20], [0.31, 3, 0.31], [0.41, 3, 0.41], [2, 0.42, 0.09], [2.05, 0.55, 0.16], [6, 9, 2.6], [0.12, 1.6, 0.12], [0.8, 0.9, 0.8], [7.6, 4, 0.5]];
export function* solids(T) {
    const out = [], O = furniture(), add = (c, x, y, z, yaw = 0, pitch = 0) => out.push(c, x, y, z, yaw, pitch);
    for (let i = 0; i < T.length; i += TREE) { const r = TRUNK[T[i + 7]] * T[i + 3]; add(r < 0.24 ? 0 : r < 0.36 ? 1 : 2, T[i], T[i + 1] + 2.9, T[i + 2]); } yield;
    for (const l of O.rails) { const n = Math.ceil((l.b - l.a) / 4); for (let k = 0; k < n; k++) { const q0 = l.a + (l.b - l.a) * k / n, q1 = l.a + (l.b - l.a) * (k + 1) / n, h = q => l.s * (halfAt(l.r, q) + VERGE + 0.35), a = place(l.r, q0, h(q0)), b = place(l.r, q1, h(q1)), y = (heightOn(l.r, q0) + heightOn(l.r, q1)) / 2; add(3, (a[0] + b[0]) / 2, y + 0.42, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(heightOn(l.r, q1) - heightOn(l.r, q0), q1 - q0)); } } yield;
    for (const p of O.spans) { const n = Math.ceil((p.b - p.a) / 4); for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const q0 = p.a + (p.b - p.a) * k / n, q1 = p.a + (p.b - p.a) * (k + 1) / n, a = place(p.r, q0, s * 7.3), b = place(p.r, q1, s * 7.3); add(4, (a[0] + b[0]) / 2, (heightOn(p.r, q0) + heightOn(p.r, q1)) / 2 + 0.5, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])); } for (const [q, e] of [[p.a, 1], [p.b, -1]]) { const a = along(p.r, q); add(8, a.x - a.tx * e * 0.5, heightOn(p.r, q) - 5.2, a.z - a.tz * e * 0.5, -Math.atan2(a.nz, a.nx)); } }
    { const L = damLine(14); for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; add(5, (a[0] + b[0]) / 2, DAM_TOP - 9.02, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])); } }
    for (const b of O.boards) for (const s of [-1, 1]) add(6, b.x + b.tz * s * 1.25, foot(b.x, b.z) + 1.5, b.z - b.tx * s * 1.25); for (const b of O.lamps) add(6, b.x, foot(b.x, b.z) + 1.6, b.z);
    return Float32Array.from(out);
}
// Four numbers a tree or bush; `out` at place k. deep: 0 at the road, 1 inside the wood; lamp: light of the street lamps.
export function packPlace(out, k, x, y, z, scale, yaw, lean, tint, v, deep, lamp = 0) {
    const c = (q, m) => Math.max(0, Math.min(m, Math.round(q))); out[k] = (c((x - BOX[0]) / (BOX[2] - BOX[0]) * 65535, 65535) | c((z - BOX[1]) / (BOX[3] - BOX[1]) * 65535, 65535) << 16) >>> 0;
    out[k + 1] = (c((y + 10) * 500, 65535) | c((scale - 0.25) / 1.5 * 255, 255) << 16 | (c(yaw / (2 * Math.PI) * 256, 256) & 255) << 24) >>> 0; out[k + 2] = (c(tint * 255, 255) | c(lean / 0.0525 * 255, 255) << 8 | c(deep * 255, 255) << 16 | v << 24) >>> 0; out[k + 3] = c(lamp * 255, 255);
}
export const reader = P => ({ x: k => BOX[0] + (BOX[2] - BOX[0]) * (P[k * 4] & 0xffff) / 65535, z: k => BOX[1] + (BOX[3] - BOX[1]) * (P[k * 4] >>> 16) / 65535 });

// The cards of the far trees, cell by cell, once for each of some directions of view, the nearest first: what is hidden is not painted.
export const WAYS = 4, WAY = Math.PI * 2 / WAYS;
export function* cardsInOrder(places, first) {
    const { x, z } = reader(places), n = places.length / 4, X = Float32Array.from({ length: n }, (_, i) => x(i)), Z = Float32Array.from({ length: n }, (_, i) => z(i)), out = new Uint32Array(n * 6 * WAYS);
    for (let w = 0, k = 0; w < WAYS; w++) { const u = Math.cos(w * WAY), v = Math.sin(w * WAY); for (let c = 0; c < CELLS; c++) { const o = Uint32Array.from({ length: first[c + 1] - first[c] }, (_, i) => first[c] + i).sort((i, j) => (X[i] - X[j]) * u + (Z[i] - Z[j]) * v); for (const i of o) for (const e of [0, 1, 2, 0, 2, 3]) out[k++] = i * 4 + e; if (c % 32 === 31) yield; } }
    return out;
}

export { foot, BANK, LAKE, mix };
