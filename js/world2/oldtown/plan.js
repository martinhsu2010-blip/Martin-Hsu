// T-032 L3b-2: the whole south city as data: blocks, houses, passages, shops. Deterministic, no THREE, no DOM.
//
// Blocks are the cells of a Voronoi diagram whose points stand in mirrored pairs on both sides of every street, so
// that the cells end at the streets; every other border between two cells is a foot passage. All blocks are convex.
// A block is one of KINDS; its houses stand in rings: a rectangle per house along each side, one at each corner.
import { KEYS, LET, roomOf, naming } from './names.js';
import { VARIANTS } from '../shops.js';
import { furnish } from './place.js';
import { STREETS, SQUARES, SQ, EDGE, quad, spans, lineGap, inside, ground, south, QUAY, TOWN, JOINS } from './land.js';

export const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const SEED = TOWN ? TOWN.seed : 20261224;

// ---- convex polygons: [x, z, label of the side that starts here], clockwise seen from above (x east, z south)
export const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
export const centre = P => { let a = 0, x = 0, z = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], w = p[0] * q[1] - q[0] * p[1]; a += w; x += (p[0] + q[0]) * w; z += (p[1] + q[1]) * w; } return [x / (3 * a), z / (3 * a)]; };
// Keep n . p >= c; the new side gets the label.
export function clip(P, nx, nz, c, label) {
    const out = [], n = P.length;
    for (let i = 0; i < n; i++) {
        const a = P[i], b = P[(i + 1) % n], da = a[0] * nx + a[1] * nz - c, db = b[0] * nx + b[1] * nz - c;
        if (da >= 0) out.push(a);
        if (da >= 0 && db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, label]); }
        else if (da < 0 && db >= 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2]]); }
    }
    return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1e-6; });
}
// Do two convex polygons overlap by more than m (separating axes)?
export function overlap(P, Q, m = 0) {
    for (const [A, B] of [[P, Q], [Q, P]]) for (let i = 0; i < A.length; i++) {
        const a = A[i], b = A[(i + 1) % A.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-9) continue;
        let nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, own = -Infinity, low = Infinity;
        for (const p of A) own = Math.max(own, p[0] * nx + p[1] * nz); const edge = a[0] * nx + a[1] * nz; if (edge < own - 1e-6) { nx = -nx; nz = -nz; own = -edge; }
        for (const p of B) low = Math.min(low, p[0] * nx + p[1] * nz);
        if (low >= own - m) return false;
    }
    return true;
}
export const contains = (P, x, z, m = 0) => { const s = Math.sign(area(P)); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / l * s < m) return false; } return true; };

// ---- points of the Voronoi diagram
function seeds(R) {
    const out = [], near = (x, z, d) => out.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < d * d);
    const clear = (x, z, own, m) => inside(x, z) > 9 && z < EDGE.south - 8 && SQUARES.every(s => Math.hypot(x - s.x, z - s.z) > (s.id === 'river' ? 104 : s.id === 'dome' ? 122 : s.r + 7)) && STREETS.every(o => o === own || lineGap(o, x, z) > o.b + m);
    for (const s of STREETS) {
        const lane = s.kind === 'lane', gap = lane ? 40 : 46, off = s.b + (lane ? 19 : 21), n = Math.max(1, Math.round(s.length / gap));
        for (let k = 0; k < n; k++) {
            const at = (k + 0.5) * s.length / n; let i = 1; while (i < s.s.length - 1 && s.s[i] < at) i++;
            const j = i % s.line.length, t = (at - s.s[i - 1]) / (s.s[i] - s.s[i - 1]), a = s.line[i - 1], b = s.line[j], p = s.n[i - 1], q = s.n[j], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, nx = p[0] + (q[0] - p[0]) * t, nz = p[1] + (q[1] - p[1]) * t;
            const pair = [1, -1].map(d => [x + nx * off * d, z + nz * off * d]).map(([u, v]) => clear(u, v, s, 9) && !near(u, v, 31) ? { x: u, z: v } : null);
            for (const e of pair) if (e) out.push(e);
        }
    }
    // The land between the streets, evenly filled.
    for (let round = 0; round < 3; round++) for (let j = 0; j < 17 + (TOWN ? 3 : 0); j++) for (let i = 0; i < 21; i++) {
        const x = (TOWN ? EDGE.west : -540) + i * 47 + (j % 2) * 23 + (R() - 0.5) * 30, z = (TOWN ? EDGE.north : 640) + j * 41 + (R() - 0.5) * 26;
        if (clear(x, z, null, 13 - round) && !near(x, z, 43 - round * 3)) out.push({ x, z });
    }
    return out;
}
const pairKey = (i, j) => i < j ? i * 4096 + j : j * 4096 + i;
// Collapse what is too short for a house front; a slight bend in a side becomes straight. Both only cut.
function simplify(P) {
    P = P.slice();
    for (let again = true; again && P.length > 3;) {
        again = false;
        for (let i = 0; i < P.length && P.length > 3; i++) {
            const n = P.length, a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]), dev = Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / (l || 1);
            if (dev < 0.9) { P.splice(i, 1); again = true; break; }
            if (Math.hypot(c[0] - b[0], c[1] - b[1]) < 7) { P.splice(i, 1, [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, c[2]]); P.splice((i + 1) % P.length, 1); again = true; break; }
        }
    }
    return P;
}
export function layout() {
    const R = random(SEED), pts = seeds(R), gaps = new Map(), gap = (i, j) => { const k = pairKey(i, j); if (!gaps.has(k)) { const r = random(SEED + k)(); gaps.set(k, 4.7 + 1.7 * r); } return gaps.get(k); };
    const frame = [[EDGE.west + 7, EDGE.north ?? 560], [EDGE.east - 7, EDGE.north ?? 560], [EDGE.east - 7, EDGE.south - 7], [EDGE.west + 7, EDGE.south - 7]].map(p => [...p, 'edge']);
    const blocks = [], borders = new Map();
    pts.forEach((a, i) => {
        let P = frame, V = frame;
        const list = pts.map((b, j) => [j, (b.x - a.x) ** 2 + (b.z - a.z) ** 2]).filter(([j, d]) => j !== i && d < 330 * 330).sort((p, q) => p[1] - q[1]);
        for (const [j, dd] of list) { const b = pts[j], d = Math.sqrt(dd), nx = (a.x - b.x) / d, nz = (a.z - b.z) / d, c = nx * (a.x + b.x) / 2 + nz * (a.z + b.z) / 2; V = clip(V, nx, nz, c, j); P = clip(P, nx, nz, c + gap(i, j) / 2, j); }
        for (let k = 0; k < V.length; k++) { const j = V[k][2]; if (j > i) borders.set(pairKey(i, j), { i, j, a: V[k], b: V[(k + 1) % V.length] }); }
        // Streets cut the cell; what lies on the other side of one stays as a block of its own.
        let parts = [P]; const reach = Math.max(...P.map(p => Math.hypot(p[0] - a.x, p[1] - a.z)));
        for (const s of STREETS) {
            if (!parts.length || lineGap(s, a.x, a.z) > reach + s.b) continue;
            for (let k = 0; k < spans(s); k++) {
                const Q = quad(s, k, 0, s.b), u = s.line[k], v = s.line[(k + 1) % s.line.length], l = Math.hypot(v[0] - u[0], v[1] - u[1]); if (l < 0.05) continue;
                const nx = -(v[1] - u[1]) / l, nz = (v[0] - u[0]) / l, c = nx * u[0] + nz * u[1], id = 's:' + s.id;
                parts = parts.flatMap(p => overlap(p, Q, 0.02) ? [clip(p, nx, nz, c + s.b, id), clip(p, -nx, -nz, s.b - c, id)].filter(q => q.length > 2 && Math.abs(area(q)) > 60) : [p]);
            }
        }
        parts.forEach((p, k) => {
            for (const s of SQUARES) { const m = centre(p), d = Math.hypot(m[0] - s.x, m[1] - s.z), r = { river: 95, dome: 112 }[s.id] || s.r * 0.8; if (d < r) return; if (d > s.r + 80 || r > s.r * 0.8) continue; const nx = (m[0] - s.x) / d, nz = (m[1] - s.z) / d; p = clip(p, nx, nz, nx * s.x + nz * s.z + s.r, 'q:' + s.id); if (p.length < 3) return; }
            p = simplify(p); const m = centre(p);
            if (inside(m[0], m[1]) < 12 || Math.abs(area(p)) < 60) return;
            blocks.push({ id: blocks.length, cell: i, part: k, poly: p, area: Math.abs(area(p)), x: m[0], z: m[1] });
        });
    });
    const whole = blocks.filter(b => b.area >= 330 && inradius(b.poly) >= 6.2); whole.forEach((b, i) => { b.id = i; });
    return { blocks: whole, borders, gap, ...infill(whole) };
}
// The land the diagram leaves over (round the squares, in the bends of the lanes) is filled up: at the point farthest
// from everything a convex block grows until it meets a street, a square or the passage in front of another block.
// What is too small for a block becomes a nook. Distances on a grid of 2.5 m.
function infill(blocks) {
    const S = 2.5, x0 = EDGE.west + 7, z0 = EDGE.north ?? 600, nx = Math.floor((EDGE.east - 7 - x0) / S), nz = Math.floor((EDGE.south - 7 - z0) / S), D = new Float32Array(nx * nz), R = random(SEED + 5), first = blocks.length, passages = [], nooks = [], things = [], FAR = 44;
    // The nearest point of a convex outline; inside it the distance is negative.
    const to = (P, x, z) => { let d = Infinity, qx = 0, qz = 0, out = false; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz; if (l2 < 1e-6) continue; if (dx * (z - a[1]) - dz * (x - a[0]) < 0) out = true; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), u = a[0] + t * dx, v = a[1] + t * dz, e = Math.hypot(x - u, z - v); if (e < d) { d = e; qx = u; qz = v; } } return [out ? d : -d, qx, qz]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const z = z0 + (j + 0.5) * S - south(x0 + (i + 0.5) * S) - QUAY.line; D[j * nx + i] = z < 0 ? 0 : Math.min(i, nx - 1 - i, nz - 1 - j) * S + S / 2; if (TOWN) D[j * nx + i] = Math.max(0, Math.min(D[j * nx + i], inside(x0 + (i + 0.5) * S, z0 + (j + 0.5) * S) - 6)); }
    const lower = o => { for (let j = Math.max(0, Math.floor((o.box[2] - FAR - z0) / S)); j < Math.min(nz, (o.box[3] + FAR - z0) / S); j++) for (let i = Math.max(0, Math.floor((o.box[0] - FAR - x0) / S)); i < Math.min(nx, (o.box[1] + FAR - x0) / S); i++) { const k = j * nx + i; if (D[k] <= 0) continue; const x = x0 + (i + 0.5) * S, z = z0 + (j + 0.5) * S, u = Math.max(o.box[0] - x, x - o.box[1], 0), v = Math.max(o.box[2] - z, z - o.box[3], 0); if (u * u + v * v > (D[k] + o.gap) ** 2) continue; D[k] = Math.min(D[k], o.near(x, z)[0] - o.gap); } };
    const add = (near, box, gap, label) => { const o = { near, box, gap, label }; things.push(o); lower(o); }, boxOf = P => { const x = P.map(p => p[0]), z = P.map(p => p[1]); return [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]; };
    const block = b => { const P = area(b.poly) > 0 ? b.poly : b.poly.slice().reverse(); add((x, z) => to(P, x, z), boxOf(P), 4.9, b.id); };
    for (const s of STREETS) for (let i = 0; i < spans(s); i++) { let Q = quad(s, i, 0, s.b); if (Math.abs(area(Q)) < 0.5) continue; if (area(Q) < 0) Q = Q.reverse(); add((x, z) => to(Q, x, z), boxOf(Q), 0, 's:' + s.id); }
    for (const q of SQUARES) { const r = { river: 101, dome: 116 }[q.id] || q.r; add((x, z) => { const d = Math.hypot(x - q.x, z - q.z) || 1; return [d - r, q.x + (x - q.x) / d * r, q.z + (z - q.z) / d * r]; }, [q.x - r, q.x + r, q.z - r, q.z + r], 0, q.id === 'river' ? 's:arc' : q.id === 'dome' ? 's:hill-ring' : 'q:' + q.id); }
    for (const b of blocks) block(b);
    for (let turn = 0; turn < 400; turn++) {
        let k = 0; for (let i = 1; i < D.length; i++) if (D[i] > D[k]) k = i;
        const d = D[k]; if (d < 3.4) break;
        const x = x0 + (k % nx + 0.5) * S, z = z0 + (Math.floor(k / nx) + 0.5) * S, seen = things.map(o => [o, ...o.near(x, z)]).filter(q => q[1] < 60).sort((a, b) => a[1] - a[0].gap - b[1] + b[0].gap);
        const an = Math.atan2(z - seen[0][3], x - seen[0][2]), c = Math.cos(an), s = Math.sin(an), h = 33 + 8 * R(); let P = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c, -1]);
        for (const [nX, nZ, m] of [[1, 0, EDGE.west + 7], [-1, 0, 7 - EDGE.east], [0, -1, 7 - EDGE.south]]) P = clip(P, nX, nZ, m, 'edge');
        for (const [o, e, u, v] of seen) { if (e <= 0) continue; const nX = (x - u) / e, nZ = (z - v) / e; P = clip(P, nX, nZ, nX * u + nZ * v + o.gap, o.label); }
        const q = simplify(P);
        if (d > 6.3 && q.length > 2 && !(TOWN && q.some(p => inside(p[0], p[1]) < 5)) && inradius(q) > 6.4 && Math.abs(area(q)) > 330) {
            const m = centre(q), b = { id: blocks.length, cell: -1, part: 0, poly: q, area: Math.abs(area(q)), x: m[0], z: m[1], fill: true };
            blocks.push(b); block(b); if (D[k] > 3) D[k] = 0;
            q.forEach((p, i) => { const r = q[(i + 1) % q.length], l = Math.hypot(r[0] - p[0], r[1] - p[1]); if (typeof p[2] !== 'number' || l < 5) return; const nX = (r[1] - p[1]) / l * 2.45, nZ = -(r[0] - p[0]) / l * 2.45; passages.push({ a: [p[0] + nX, p[1] + nZ], b: [r[0] + nX, r[1] + nZ] }); });
        } else { nooks.push({ x, z, r: d }); const o = [x, z]; for (let i = 0; i < D.length; i++) { const e = Math.hypot(x0 + (i % nx + 0.5) * S - o[0], z0 + (Math.floor(i / nx) + 0.5) * S - o[1]) - d; if (e < D[i]) D[i] = e; } }
    }
    return { infilled: blocks.length - first, lanes: passages, nooks };
}

// ---- kinds of blocks. No two neighbours are of the same kind; a closed courtyard is rare.
export const KINDS = ['solid', 'split', 'terrace', 'ell', 'yard', 'grand', 'stepped', 'tower', 'court', 'garden'];
const WEIGHT = { solid: 30, split: 26, terrace: 13, ell: 8, yard: 9, grand: 7, stepped: 6, tower: 8, court: 3 };
const GRAND = ['hotel', 'theatre', 'library', 'palazzo', 'gallery', 'baths'];
export const inset = (P, d) => { const s = Math.sign(area(P)); let Q = P; for (let i = 0; i < P.length && Q.length > 2; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; const nx = -(b[1] - a[1]) / l * s, nz = (b[0] - a[0]) / l * s; Q = clip(Q, nx, nz, nx * a[0] + nz * a[1] + d, a[2]); } return Q.length > 2 ? Q : null; };
// Metres between two convex outlines, 0 where they touch.
const toLine = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
export function apart(P, Q) { let d = Infinity; for (const [A, B] of [[P, Q], [Q, P]]) for (const p of A) for (let i = 0; i < B.length; i++) d = Math.min(d, toLine(p[0], p[1], B[i], B[(i + 1) % B.length])); return d; }
export const inradius = P => { let a = 0, b = 60; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (inset(P, m)) a = m; else b = m; } return a; };
const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
export const sideOf = label => typeof label === 'number' || label === 'split' ? 'passage' : label === 'edge' ? 'edge' : label === 'rear' ? 'rear' : label === 'yard' ? 'yard' : label.startsWith('q:') ? 'square' : label.startsWith('s:lane') ? 'lane' : 'street';

// The ring of houses along a convex outline: how deep it can be, its corners (kites) and its runs (rectangles).
export function ring(P, want) {
    const n = P.length, U = P.map((p, i) => unit(p, P[(i + 1) % n])), half = P.map((p, i) => { const a = U[(i + n - 1) % n], b = U[i]; return Math.acos(Math.max(-1, Math.min(1, -(a[0] * b[0] + a[1] * b[1])))) / 2; });
    let D = want;
    for (let i = 0; i < n; i++) D = Math.min(D, 0.998 * U[i][2] / (1 / Math.tan(half[i]) + 1 / Math.tan(half[(i + 1) % n])));
    const r = inradius(P); if (r < D * 1.12) D = Math.min(D, r * 0.93);
    const w = half.map(h => D / Math.tan(h)), Q = P.map((p, i) => [p[0] + U[i][0] * w[i] - U[i][1] * D, p[1] + U[i][1] * w[i] + U[i][0] * D]);
    return { D, U, half, w, Q, n };
}

export function planCity() { return made || (made = build()); }
let made = null;
export const forgetCity = () => { made = null; };

// Heights, walls and roofs drift with the place: four manners blend, no quarter has only one.
const manner = (x, z) => { const a = 1.0 + 0.8 * Math.sin(x * 0.0083 + 1.1) + 0.5 * Math.sin(z * 0.013), b = 0.9 + 0.8 * Math.sin(x * 0.0071 + z * 0.0096 + 3.6), c = 0.8 + 0.8 * Math.sin(z * 0.0118 - x * 0.0052 + 0.4), d = 0.9 + 0.8 * Math.sin(x * 0.0064 - z * 0.0089 + 5.2); return [a, b, c, d].map(v => Math.max(0.16, v)); };
export const WALLS = [
    [0xeee3ca, 0xe6d7b8, 0xe9dfd0, 0xdccfb4, 0xf0e9da], [0xe9c79e, 0xe6b48c, 0xcfd9c2, 0xbcd0d2, 0xecccc4, 0xf0dfa6, 0xe8d6c0], [0xa9674f, 0xb98262, 0xc4a27c, 0x95584a, 0xb27a5c], [0xe3b878, 0xd99a72, 0xe8d08e, 0xd8b4a0, 0xc9d2b2, 0xeadfc4]
];
export const ROOFS = { slate: [0x5a6470, 0x4e5862, 0x687079], zinc: [0x8b979f, 0x9aa5ab, 0x7f8b94], copper: [0x68a18a, 0x5c9582, 0x7aae95], tile: [0xb1633f, 0xa65a3c, 0xbd7449], brown: [0x7a5544, 0x86604a] };
const TRIM = [0xf4efe2, 0xe9e2d0, 0xf6f2ea, 0xd9cdb8], SHUTTER = [0x3f6a58, 0x4a6f86, 0x7d3a34, 0x6b7f5a, 0x35485c, 0x8a5a3c, 0xb7a684, 0x5f8a8a], AWNING = [0xa83a32, 0x2e6b4f, 0x274a7a, 0xd9a441, 0x7a2f3f, 0x54645c];
const pick = (R, L) => L[Math.floor(R() * L.length) % L.length];

function build() {
    const { blocks, borders, gap, lanes, nooks } = layout();
    const city = { blocks: [], houses: [], gardens: [], passages: [], yards: [], nooks };
    // ---- what each piece of land becomes
    for (const b of blocks) { b.r = inradius(b.poly); b.front = [...new Set(b.poly.map(p => sideOf(p[2])))]; if (b.r < 6.2 || b.area < 330) b.kind = 'garden'; }
    const real = blocks.filter(b => b.kind !== 'garden');
    // Neighbours: across a passage or a lane; those across a wider street count when a kind is chosen, as far as it goes.
    for (const b of real) { b.near = []; b.over = []; }
    real.forEach((b, i) => { for (let k = 0; k < i; k++) { const o = real[k]; if (Math.hypot(o.x - b.x, o.z - b.z) > 150) continue; const d = apart(b.poly, o.poly); if (d < 12.5) { b.near.push(o.id); o.near.push(b.id); } else if (d < 23) { b.over.push(o.id); o.over.push(b.id); } } });
    const by = new Map(real.map(b => [b.id, b])), R = random(SEED + 1), most = Math.floor(real.length / 24); let courts = 0; const count = Object.fromEntries(KINDS.map(k => [k, 0]));
    const fit = new Map(real.map(b => {
        const slope = b.slope = Math.hypot(ground(b.x + 12, b.z) - ground(b.x - 12, b.z), ground(b.x, b.z + 12) - ground(b.x, b.z - 12)) / 24, open = b.front.some(f => f === 'street' || f === 'square' || f === 'lane');
        return [b, { solid: 1, split: b.r > 14.5 ? 1 : 0, terrace: 1, ell: b.r > 13 && b.r < 24 && open ? 1 : 0, yard: b.r > 13.5 && open ? 1 : 0, grand: b.r > 12.5 && b.r < 27 && open ? 1 : 0, stepped: slope > 0.028 ? 3 : 0, tower: b.r > 10 ? 1 : 0, court: b.r > 19 && b.r < 27 ? 1 : 0 }];
    }));
    const free = (b, k) => fit.get(b)[k] && (k !== 'court' || courts < most) && !b.near.some(i => by.get(i).kind === k), left = b => KINDS.filter(k => free(b, k));
    // Always the block with the fewest kinds left; of these a little more of what is rare so far, and not the kind of the block across the street.
    for (const todo = new Set(real); todo.size;) {
        let b = null, few = Infinity; for (const q of todo) { const n = left(q).length * 64 - q.near.length; if (n < few) { few = n; b = q; } } todo.delete(b);
        let list = left(b); if (!list.length) throw Error('oldtown: no kind left for block ' + b.id);
        const calm = list.filter(k => !b.over.some(i => by.get(i).kind === k)); if (calm.length) list = calm;
        let total = 0; const w = list.map(k => total += WEIGHT[k] * fit.get(b)[k] / (1 + 9 * Math.max(0, count[k] / real.length - WEIGHT[k] / 104))); const v = R() * total;
        b.kind = list[w.findIndex(q => v < q)]; count[b.kind]++; if (b.kind === 'court') courts++;
    }
    // Which blocks are built out: 280 m from the wall, and round the market park with the way to it.
    const far = b => TOWN ? 0 : Math.min(...b.poly.map(p => p[1] - south(p[0]))), P = SQ.park, way = STREETS.filter(s => s.id === 'south-east' || s.id === 'lane-4');
    for (const b of blocks) b.built = far(b) < 262 || Math.min(...b.poly.map(p => Math.hypot(p[0] - P.x, p[1] - P.z))) < 134 || way.some(s => b.poly.some(p => lineGap(s, p[0], p[1]) < 24));
    // ---- foot passages: the borders between the cells where they are neither street nor square
    // Only where there are blocks on both sides: beside an open place it is part of the place.
    const cut = (a, b, w) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], N = Math.max(2, Math.ceil(l / 0.5)), out = []; let from = -1;
        const free = (x, z) => inside(x, z) > QUAY.line - QUAY.from - 0.1 && z < EDGE.south - 7 && x > EDGE.west + 7 && x < EDGE.east - 7 && SQUARES.every(s => Math.hypot(x - s.x, z - s.z) > (s.id === 'river' ? 102 : s.id === 'dome' ? 118 : s.r)) && near.every(s => lineGap(s, x, z) > s.b) && !late.some(q => contains(q.poly, x, z, -1.9)) && [1, -1].every(d => late.some(q => contains(q.poly, x - uz * d * (w / 2 + 1.5), z + ux * d * (w / 2 + 1.5))));
        const m = at(0.5), ux = (b[0] - a[0]) / (l || 1), uz = (b[1] - a[1]) / (l || 1), late = blocks.filter(q => Math.hypot(q.x - m[0], q.z - m[1]) < l / 2 + 60), near = STREETS.filter(s => lineGap(s, m[0], m[1]) < l / 2 + s.b + 1);
        for (let k = 0; k <= N; k++) { const p = at(k / N), ok = k < N + 1 && free(...p); if (ok && from < 0) from = k; if ((!ok || k === N) && from >= 0) { const to = ok ? k : k - 1; if ((to - from) * l / N > 5) out.push([at(from / N), at(to / N), from > 0, to < N]); from = -1; } }
        return out;
    };
    const touching = (x, z, w) => blocks.filter(b => Math.abs(b.x - x) < 80 && Math.abs(b.z - z) < 80 && contains(b.poly, x, z, -(w / 2 + 0.9)));
    for (const { i, j, a, b } of borders.values()) for (const [p, r, m0, m1] of cut(a, b, gap(i, j))) {
        const w = gap(i, j), m = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], beside = touching(m[0], m[1], w);
        city.passages.push({ id: city.passages.length, a: p, b: r, w, mouth: [m0, m1], beside: beside.map(q => q.id), built: beside.some(q => q.built), kind: 'border' });
    }
    for (const { a, b } of lanes) for (const [p, r, m0, m1] of cut(a, b, 4.9)) { const m = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], beside = touching(m[0], m[1], 4.9); city.passages.push({ id: city.passages.length, a: p, b: r, w: 4.9, mouth: [m0, m1], beside: beside.map(q => q.id), built: beside.some(q => q.built), kind: 'border' }); }
    // ---- houses
    for (const b of blocks) {
        const H = random(SEED + 977 * (b.id + 1));
        if (b.kind === 'garden') { city.gardens.push({ poly: inset(b.poly, 0.5) || b.poly, y: ground(b.x, b.z), built: b.built, block: b.id }); continue; }
        const base = { b, H, floors: (TOWN ? TOWN.floors : 5.2) + 1.3 * H(), man: manner(b.x, b.z) };
        if (b.kind === 'grand') { b.use = GRAND[Math.floor(H() * GRAND.length)]; grand(city, base, corners(b.poly, 5)); }
        else if (b.kind === 'split') {
            // A passage through the middle, across the longest side.
            const n = b.poly.length; let k = 0; for (let i = 1; i < n; i++) if (unit(b.poly[i], b.poly[(i + 1) % n])[2] > unit(b.poly[k], b.poly[(k + 1) % n])[2]) k = i;
            const u = unit(b.poly[k], b.poly[(k + 1) % n]), an = Math.atan2(u[1], u[0]) + (H() - 0.5) * 0.5, nx = Math.cos(an), nz = Math.sin(an), c = b.x * nx + b.z * nz + (H() - 0.5) * 5, w = 4.6 + 1.2 * H(), on = [];
            b.poly.forEach((p, i) => { const r = b.poly[(i + 1) % n], d0 = p[0] * nx + p[1] * nz - c, d1 = r[0] * nx + r[1] * nz - c; if (d0 * d1 < 0) { const s = d0 / (d0 - d1); on.push([[p[0] + (r[0] - p[0]) * s, p[1] + (r[1] - p[1]) * s], sideOf(p[2]) !== 'passage' && sideOf(p[2]) !== 'edge']); } });
            city.passages.push({ id: city.passages.length, a: on[0][0], b: on[1][0], w, mouth: [on[0][1], on[1][1]], beside: [b.id], built: b.built, kind: 'split', covered: H() < 0.3 });
            for (const s of [1, -1]) { const q = simplify(clip(b.poly, nx * s, nz * s, c * s + w / 2, 'split')); if (q.length > 2 && Math.abs(area(q)) > 90) rows(city, base, q, 0); }
        } else rows(city, base, b.poly, 0);
        city.blocks.push(b);
    }
    arcades(city);
    shops(city);
    return JOINS.length ? passable(furnish(city)) : furnish(city);
}
// Lanes that were laid through the town later (JOINS): nothing stands on them any more.
function passable(city) {
    const on = (x, z, r) => JOINS.some(s => lineGap(s, x, z) < s.h + 0.35 + r);
    for (const k in city.props) city.props[k] = city.props[k].filter(e => !on(e[0], e[1], k === 'car' ? 1.6 : k === 'bollard' ? 0.1 : k === 'tree' || k === 'blossom' || k === 'lamp' ? 0.3 : 0.8));
    return city;
}
// Corners are cut: 5 m where streets meet, 2.4 m at a passage; blunt ones stay.
export function corners(P, c) {
    const n = P.length, out = [];
    for (let i = 0; i < n; i++) {
        const a = P[(i + n - 1) % n], p = P[i], b = P[(i + 1) % n], u = unit(p, a), v = unit(p, b), th = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))), wide = [a[2], p[2]].every(l => !['passage', 'rear', 'yard'].includes(sideOf(l)));
        const d = Math.min(th > 2.7 ? 0 : wide ? c : c * 0.48, 0.3 * u[2], 0.3 * v[2]) / Math.max(0.6, Math.sin(th / 2)) * 0.72;
        if (d < 0.8) out.push(p); else out.push([p[0] + u[0] * d, p[1] + u[1] * d, 'cut'], [p[0] + v[0] * d, p[1] + v[1] * d, p[2]]);
    }
    return out;
}

// ---- a ring of houses round P, then what is behind it
function rows(city, base, C, level) {
    const { b, H } = base, open = level === 0 && ['yard', 'ell', 'court'].includes(b.kind), r = inradius(C), n = C.length, skip = new Set(); if (open) b.open = true; const want = level ? Math.min(11, r * 0.72) : open ? 9.5 + H() * 1.5 : 10.4 + H() * 1.8;
    const faces = i => sideOf(C[i][2]), len = C.map((p, i) => unit(p, C[(i + 1) % n])[2]), score = i => ({ square: 5, street: 4, lane: 3, passage: 1, yard: 0, edge: 0, rear: 0 })[faces(i)] + Math.min(2, len[i] / 25);
    if (open && b.kind === 'yard') { let k = -1; for (let i = 0; i < n; i++) if (len[i] > 24 && (k < 0 || score(i) > score(k))) k = i; if (k >= 0) skip.add(k); }
    if (open && b.kind === 'ell') { // open on the sides after the best street side; two to three sides keep their houses
        let k = 0; for (let i = 1; i < n; i++) if (score(i) > score(k)) k = i;
        const keep = n > 5 ? 3 : 2, dir = H() < 0.5 ? 1 : -1; for (let q = keep; q < n; q++) skip.add((k + dir * q + n * 4) % n);
    }
    const lone = i => skip.has(i) && skip.has((i + n - 1) % n);   // a corner between two open sides is left out
    // Fronts of 9 to 18 m: what is left of a side between two corner houses either holds a house or joins one of them.
    const divide = depth => {
        const G = ring(C, depth), { w, half } = G, run = len.map((l, i) => l - w[i] - w[(i + 1) % n]), ext = C.map(() => [0, 0]), blunt = i => half[i] * 2 > 1.5707, one = i => blunt(i) && !ext[i][0] && !ext[i][1]; let bad = 0;
        for (let i = 0; i < n; i++) {
            if (skip.has(i) || run[i] >= 9 || run[i] < 0.02) continue;
            const j = (i + 1) % n;
            if (one(i) && w[i] + run[i] < 18) { ext[i][1] = run[i]; run[i] = 0; } else if (one(j) && w[j] + run[i] < 18) { ext[j][0] = run[i]; run[i] = 0; } else bad += 9 - run[i] + (run[i] < 5 ? 20 : 0);
        }
        for (let i = 0; i < n; i++) if (one(i) && 2 * w[i] < 9.2 && !lone(i)) { const need = 9.6 - 2 * w[i], h = (i + n - 1) % n; if (!skip.has(i) && run[i] - need > 9) { ext[i][1] = need; run[i] -= need; } else if (!skip.has(h) && run[h] - need > 9) { ext[i][0] = need; run[h] -= need; } else bad += 1; }
        return { ...G, run, ext, bad: bad + Math.max(0, 9 - G.D) * 3 };
    };
    let best = divide(want); for (let d = want - 0.5; d > 6 && best.bad > 0; d -= 0.5) { const e = divide(d); if (e.bad < best.bad - 0.01) best = e; }
    const { D, U, w, Q, run, ext } = best;
    // Corners are cut: 5 m where streets meet, 2.4 m at a passage; blunt ones stay.
    const cutOf = i => {
        const h = (i + n - 1) % n, th = best.half[i] * 2; if (level || th > 2.7) return null;
        const wide = [C[h][2], C[i][2]].every(l => sideOf(l) !== 'passage' && l !== 'edge'), d = Math.min((wide ? 5 : 2.4) * 0.72 / Math.max(0.6, Math.sin(th / 2)), 0.8 * (w[i] + ext[i][0]), 0.8 * (w[i] + ext[i][1]));
        return d < 0.8 ? null : [[C[i][0] - U[h][0] * d, C[i][1] - U[h][1] * d], [C[i][0] + U[i][0] * d, C[i][1] + U[i][1] * d]];
    };
    const at = (i, s, d) => [C[i][0] + U[i][0] * s - U[i][1] * d, C[i][1] + U[i][1] * s + U[i][0] * d];
    let last = null;
    for (let i = 0; i < n; i++) {
        const h = (i + n - 1) % n, e = ext[i], label = C[i][2], before = C[h][2];
        if (!lone(i)) {
            // Corner house: from the side before, round the corner, along the side after, back over the inner point.
            const c = cutOf(i), side = k => skip.has(k) ? 'yard' : 'party', X = [];
            X.push([...at(h, len[h] - w[i] - e[0], 0), before]);
            if (c) X.push([...c[0], 'cut'], [...c[1], label]); else X.push([C[i][0], C[i][1], label]);
            if (e[1]) X.push([...at(i, w[i] + e[1], 0), side(i)], [...at(i, w[i] + e[1], D), 'rear'], [...Q[i], side(h)]);
            else if (e[0]) X.push([...at(i, w[i], 0), side(i)], [...Q[i], 'rear'], [...at(h, len[h] - w[i] - e[0], D), side(h)]);
            else X.push([...at(i, w[i], 0), side(i)], [...Q[i], side(h)]);
            last = put(city, base, X, 'corner', level, last, b.kind === 'tower' && level === 0 && !b.tower && w[i] > 6 && [label, before].some(l => sideOf(l) !== 'passage'));
        }
        if (skip.has(i) || run[i] < 0.05) { if (skip.has(i)) last = null; continue; }
        const L = run[i], lo = Math.max(1, Math.ceil(L / 18)), hi = Math.max(1, Math.floor(L / 9)), m = Math.min(hi, Math.max(lo, Math.round(L / (10.5 + 5 * H())))), mean = L / m, jitter = Math.max(0, Math.min(0.24, 1 - 9 / mean, (18 / mean - 1) * 0.5)), W = Array.from({ length: m }, () => 1 + (H() * 2 - 1) * jitter), sum = W.reduce((a, v) => a + v, 0);
        let s = w[i] + e[1];
        for (let k = 0; k < m; k++) { const g = L * W[k] / sum; last = put(city, base, [[...at(i, s, 0), label], [...at(i, s + g, 0), 'party'], [...at(i, s + g, D), 'rear'], [...at(i, s, D), 'party']], 'run', level, last, false, g < 8.9); s += g; }
    }
    // Behind the ring.
    const core = Q.map(q => [q[0], q[1], 'rear']), rc = r - D;
    if (open) { city.yards.push({ poly: b.kind === 'court' ? core : C, y: ground(b.x, b.z), kind: b.kind, block: b.id, open: [...skip].map(i => [at(i, w[i], 0), at(i, len[i] - w[(i + 1) % n], 0), sideOf(C[i][2])]), core, built: b.built }); return; }
    if (rc > 9 && level < 2) rows(city, base, core, level + 1);
    else if (rc > 0.25) put(city, base, core, 'core', level + 1, null);
}
const choose = (R, W) => { let t = 0; for (const v of W) t += v; let v = R() * t; for (let i = 0; i < W.length; i++) if ((v -= W[i]) < 0) return i; return W.length - 1; };
// Of two sides of one length the first is the front: engines differ in the last digits of sin() and hypot().
function put(city, base, P, kind, level, last, tower = false, wing = false) {
    if (level && area(P) < 1) return last;            // nothing is left between the rows
    const { b, H } = base, m = centre(P), man = base.man, F = P.map((p, i) => i).filter(i => !['party', 'rear'].includes(P[i][2])), front = F.length ? F.reduce((a, i) => unit(P[i], P[(i + 1) % P.length])[2] > unit(P[a], P[(a + 1) % P.length])[2] + 0.01 ? i : a) : 0;
    let style = choose(H, man), wall = pick(H, WALLS[style]); if (last && last.wall === wall) wall = WALLS[style][(WALLS[style].indexOf(wall) + 1 + Math.floor(H() * (WALLS[style].length - 1))) % WALLS[style].length];
    const mid = i => { const p = P[i], q = P[(i + 1) % P.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }, y = Math.max(ground(...mid(front)), ground(...m) - (TOWN ? 2.4 : 0.4)), low = Math.min(...P.map(p => ground(p[0], p[1]))) - 0.6;
    let floors = Math.round(base.floors + (H() - 0.5) * 2.2) - level * (1 + (H() < 0.5 ? 1 : 0)); floors = TOWN ? Math.max(3, Math.min(5, floors)) : Math.max(level ? 3 : 5, Math.min(7, floors)); if (kind === 'core') floors = Math.max(3, floors - 1);
    const sh = 3 + 0.35 * H(), gh = 4 + 0.6 * H(), hill = b.kind === 'stepped' && level === 0 ? 0.5 + 0.45 * H() : 0;
    // Roofs: mansards for the first manner, terraces and low tiles for the second, gables and parapets for the others.
    const flat = b.kind === 'terrace' ? 0.6 : kind === 'core' ? 0.24 : 0.1, form = tower ? 'spire' : H() < flat * (TOWN ? 0.3 : 1) ? 'flat' : kind !== 'run' ? (style === 0 && !TOWN || H() < 0.35 ? 'mansard' : 'hip') : style === 0 && !TOWN ? 'mansard' : style === 1 ? (H() < (TOWN ? 0 : 0.45) ? 'flat' : 'gable') : style === 2 ? (H() < 0.45 ? 'front' : 'gable') : (H() < 0.6 ? 'front' : 'gable');
    const tone = form === 'mansard' ? ['slate', 'zinc', 'slate', 'copper', 'zinc'] : form === 'spire' ? ['copper', 'slate', 'copper'] : style === 0 ? ['zinc', 'slate', 'zinc'] : style === 2 ? ['slate', 'slate', 'brown', 'tile'] : style === 1 ? ['tile', 'tile', 'copper', 'zinc', 'brown'] : ['tile', 'tile', 'slate', 'brown', 'copper'];
    if (TOWN && form !== 'spire') tone.splice(0, 9, ...TOWN.roofs);
    const h = { id: city.houses.length, block: b.id, kind, level, P, F, front, x: m[0], z: m[1], y, low, hill, floors, sh, gh, h: hill + gh + (floors - 1) * sh, style, wall, trim: pick(H, TRIM), accent: Math.floor(H() * SHUTTER.length), form, roof: pick(H, ROOFS[pick(H, tone)]), rise: form === 'flat' ? 0 : form === 'mansard' ? 4.4 + H() : form === 'spire' ? 15 : 3.4 + 2.4 * H(), seed: Math.floor(H() * 256), shop: null, built: b.built };
    if (b.open) h.open = true;
    // What is too narrow for a house of its own is a wing of the one before it.
    if (wing && last) { for (const k of ['floors', 'sh', 'gh', 'h', 'style', 'wall', 'trim', 'accent', 'form', 'roof', 'rise', 'y', 'hill']) h[k] = last.tower && k === 'h' ? h[k] : last[k]; if (h.form === 'spire' || h.form === 'hip') { h.form = 'gable'; h.rise = 4; } h.wing = last.wing ?? last.id; }
    if (tower) { b.tower = true; h.tower = true; h.h += 13 + 5 * H(); }
    if (level === 0) {
        const s = F.map(i => sideOf(P[i][2])), chance = s.includes('square') ? 0.96 : s.includes('street') ? 0.88 : s.includes('lane') ? 0.72 : s.includes('passage') ? 0.42 : 0;
        if (H() < chance && b.kind !== 'stepped' && !(wing && last)) h.shop = { awning: H() < 0.6 ? pick(H, AWNING) : 0, cloth: pick(H, AWNING), trade: '', name: '' };
    }
    city.houses.push(h);
    return h;
}
// A single large building on the whole block: tall storeys, a crown in the middle.
function grand(city, base, P) {
    const { b, H } = base, m = centre(P), F = P.map((_, i) => i), front = F.reduce((a, i) => { const v = k => ({ square: 40, street: 25, lane: 12 })[sideOf(P[k][2])] || 0, l = k => unit(P[k], P[(k + 1) % P.length])[2]; return v(i) + l(i) > v(a) + l(a) + 0.01 ? i : a; });
    const p = P[front], q = P[(front + 1) % P.length], y = Math.max(ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), ground(...m) - (TOWN ? 2.4 : 0.4)), floors = b.use === 'hotel' ? (TOWN ? 4 : 6) : TOWN ? 3 : 4, sh = b.use === 'hotel' ? 3.5 : 4.4, gh = 5.6;
    city.houses.push({ id: city.houses.length, block: b.id, kind: 'grand', use: b.use, level: 0, P, F, front, x: m[0], z: m[1], y, low: Math.min(...P.map(r => ground(r[0], r[1]))) - 0.6, hill: 0, floors, sh, gh, h: gh + (floors - 1) * sh, style: b.use === 'hotel' ? 0 : pick(H, [0, 1, 0]), wall: pick(H, WALLS[0]), trim: TRIM[0], accent: Math.floor(H() * SHUTTER.length), form: b.use === 'hotel' ? 'mansard' : pick(H, ['hip', 'mansard', 'flat']), roof: pick(H, ROOFS[pick(H, ['copper', 'zinc', 'slate'])]), rise: 4.6, seed: Math.floor(H() * 256), shop: b.use === 'hotel' || b.use === 'gallery' ? { awning: pick(H, AWNING), cloth: pick(H, AWNING), trade: '', name: '' } : null, built: b.built });
}
export { SHUTTER, AWNING, TRIM, unit };

// ---- the two arms of arcades round the river square: one design, front on the inner arc, back to the street behind.
export const ARCADE = TOWN ? TOWN.arcade : { r0: 72, r1: 86, deep: 3.6, arms: [[-10, 70], [110, 190]], gate: [78, 102] };
function arcades(city) {
    const c = TOWN ? SQ[TOWN.arcade.square] : SQ.river, at = (r, a) => [c.x + r * Math.cos(a * Math.PI / 180), c.z + r * Math.sin(a * Math.PI / 180)];
    ARCADE.arms.forEach(([a0, a1], k) => {
        const id = 9000 + k, n = ARCADE.count ? ARCADE.count[k] : 8, R = random(SEED + 31 * (k + 1)), b = { id, kind: 'arcade', near: [], built: true, area: 0, r: 7, front: ['square', 'street'], slope: 0, x: at(79, (a0 + a1) / 2)[0], z: at(79, (a0 + a1) / 2)[1], open: true }, W = [0xeee3ca, 0xf0e6d4, 0xe9dcc2];
        b.poly = [...Array.from({ length: n + 1 }, (_, i) => [...at(ARCADE.r1, a0 + (a1 - a0) * i / n), 's:arc']), ...Array.from({ length: n + 1 }, (_, i) => [...at(ARCADE.r0, a1 - (a1 - a0) * i / n), 'q:' + c.id])];
        for (let i = 0; i < n; i++) {
            const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n, end = i === 0 || i === n - 1, P = [[...at(ARCADE.r1, u), 's:arc'], [...at(ARCADE.r1, v), i === n - 1 ? 'yard' : 'party'], [...at(ARCADE.r0, v), 'q:' + c.id], [...at(ARCADE.r0, u), i === 0 ? 'yard' : 'party']], m = centre(P), y = ground(...m);
            city.houses.push({ id: city.houses.length, block: id, kind: 'arcade', level: 0, P, F: P.map((_, q) => q).filter(q => P[q][2] !== 'party'), front: 2, x: m[0], z: m[1], y, low: Math.min(...P.map(p => ground(p[0], p[1]))) - 0.6, hill: 0, floors: ARCADE.floors || 5, sh: 3.35, gh: 5.4, h: 5.4 + ((ARCADE.floors || 5) - 1) * 3.35 + (end ? 1.2 : 0), style: 0, wall: W[i % 3], trim: TRIM[0], accent: 7, form: 'mansard', roof: ROOFS[ARCADE.roof || (end ? 'copper' : 'zinc')][0], rise: end ? 6.4 : 4.6, seed: Math.floor(R() * 256), open: true, shop: { awning: 0, cloth: pick(R, AWNING), trade: '', name: '' }, built: true });
        }
        city.blocks.push(b);
    });
}
// Every shop has a trade and a room its neighbours do not have and a name of its own. On squares there is more to eat.
function shops(city) {
    // A shop needs a front one can stand before.
    for (const h of city.houses) if (h.shop) { const a = h.P[h.front]; if (sideOf(a[2]) === 'edge' || unit(a, h.P[(h.front + 1) % h.P.length])[2] < 2.2) h.shop = null; }
    const R = random(SEED + 7), name = naming(), S = city.houses.filter(h => h.shop), used = Object.fromEntries(KEYS.map(k => [k, 0]));
    for (const h of S) { const a = h.P[h.front], b = h.P[(h.front + 1) % h.P.length]; h.at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    // Hotels and galleries first: the building says what they are.
    const give = (h, t) => { h.shop.trade = t; h.shop.name = name(t); h.shop.variant = used[t]++ % VARIANTS; };
    for (const h of S) if (h.use) give(h, h.use);
    S.forEach((h, i) => {
        if (h.use) return;
        const taken = new Set(); S.forEach((q, k) => { if ((k < i || q.use) && Math.abs(q.at[0] - h.at[0]) < 27 && Math.hypot(q.at[0] - h.at[0], q.at[1] - h.at[1]) < 27) taken.add(roomOf(q.shop.trade)); });
        const eat = sideOf(h.P[h.front][2]) === 'square' ? 1.9 : 1; let best = '', v = Infinity;
        for (const k of LET) { if (taken.has(roomOf(k))) continue; const w = ['cafe', 'restaurant', 'icecream', 'bakery', 'bar'].includes(k) ? 1.5 * eat : k === 'gym' ? 0.3 : 1, q = (used[k] + 1) / w * (0.8 + 0.4 * R()); if (q < v) { v = q; best = k; } }
        give(h, best);
    });
}
