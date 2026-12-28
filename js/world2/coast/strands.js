// T-052 stage 2: the beaches of the island outside Golden Shore, all by one rule from the line of ring.js: the net of each beach
// (the ground for the picture, the water on it, wheels and feet), and what stands on it. In the frame of frame.js: s metres seaward,
// a metres along. Pure numbers; ground() needs the world and runs in the page, everything else runs in shoreworker.js.
import { A, B, C, COLS, WATER, noise, reader } from './shore.js';
import { STRANDS, place, toSea, wideAt, surfAt, finder, iOf } from './frame.js';

const ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, hyp = Math.hypot;
export const GOLDEN = [864, 1528];      // here the sea of Golden Shore begins and ends: rows that lie due east, where its waterline is still that of the land
const LAP = 8;      // so far the sand of the next beach lies over the end of Golden Shore's, down from the edge of the city's lawn
export const SEED = 5, SWASH = 22, MORE = 24;      // metres of net under water; rows that a net knows of its neighbours
// How each beach is furnished: towers every so many metres, share of the places taken by camps, bars and courts (share of the way
// along), a scale for the waves. A beach without a city is emptier; the coves are small.
const STYLE = {
    bay: { towers: 118, camps: 0.72, bar: [0.42], nets: [0.2, 0.75], racks: [0.33, 0.62], calm: 1 }, coveSouth: { towers: 60, camps: 1.05, bar: [], nets: [], racks: [0.8], calm: 0.72 }, coveNorth: { towers: 0, camps: 1.05, bar: [], nets: [], racks: [], calm: 0.72 },
    northEast: { towers: 165, camps: 0.34, bar: [], nets: [0.6], racks: [0.25], calm: 1 }, east: { towers: 170, camps: 0.32, bar: [], nets: [0.35], racks: [0.7], calm: 1 }, eastSouth: { towers: 150, camps: 0.36, bar: [], nets: [0.5], racks: [0.8], calm: 1 },
    south: { towers: 175, camps: 0.30, bar: [], nets: [0.4], racks: [0.65], calm: 1 }, northWest: { towers: 175, camps: 0.18, bar: [], nets: [0.55], racks: [0.3], calm: 1 }, palm: { towers: 0, camps: 0, bar: [], nets: [], racks: [], calm: 1 }
};
export const styleOf = s => STYLE[s.beach];
// Along the foot of the steps of the bay city the sand goes on under the steps.
export const walled = (s, a) => !!s.wall && a >= s.wall[0] && a <= s.wall[1];
export const plain = s => s.beach === 'palm';      // rocks: sea alone, no sand
export const rangeOf = s => [s.open[0] === 2 ? s.a0 - MORE : s.a0, s.open[1] === 2 ? s.a1 + MORE : s.open[1] === 1 ? s.a1 + LAP : s.a1];
const ownOf = s => [s.a0, s.open[1] === 1 ? s.a1 + LAP : s.a1];
export const reachOf = s => { let w = 0; for (let a = s.a0 - 8; a <= s.a1 + 8; a += 8) w = Math.max(w, wideAt(a)); return w + 4; };

// ---- the plain ground under a beach: heights at rows of 4 m, columns of 2 m near the shore, 10 m out at sea; free: 1 where things may stand.
export function* ground(strand, at, free) {
    const [r0, r1] = rangeOf(strand), inland = Math.ceil(reachOf(strand) / 2) * 2, S = [], n = Math.ceil((r1 - r0) / 4) + 1, p = [0, 0]; for (let s = -inland; s < 60 && s <= strand.out; s += 2) S.push(s); for (let s = S.at(-1) + 10; s < strand.out + 10; s += 10) S.push(s);
    const H = new Float32Array(n * S.length), F = new Uint8Array(n * S.length); for (let j = 0; j < n; j++) { const a = r0 + (r1 - r0) * j / (n - 1), lap = strand.open[1] === 1 && a > strand.a1 - 20; for (let i = 0; i < S.length; i++) { place(S[i], a, p); H[j * S.length + i] = lap && a < strand.a1 + 4 ? Math.max(at(p[0], p[1]), at(p[0], p[1] - 2), at(p[0], p[1] - 1), at(p[0], p[1] + 1), at(p[0], p[1] + 2)) + 0.05 : at(p[0], p[1]) - (lap ? 0.04 : 0); F[j * S.length + i] = S[i] < 4 && free(p[0], p[1]) ? 1 : 0; } if (j % 12 === 11) yield; }
    return { r0, r1, n, S: Float32Array.from(S), H, F };
}
function sampler({ r0, r1, n, S, H, F }) {
    const m = S.length, near = S.findIndex((v, i) => i && v - S[i - 1] > 3), dense = near < 0 ? m : near, find = s => s <= S[0] ? 0 : s >= S[m - 1] ? m - 2 : s < S[dense - 1] ? Math.min(dense - 2, Math.floor((s - S[0]) / 2)) : Math.min(m - 2, dense - 1 + Math.floor((s - S[dense - 1]) / 10));
    return { base(s, a) { const q = clamp((a - r0) / (r1 - r0) * (n - 1), 0, n - 1.0001), j = Math.floor(q), v = q - j, i = find(s), u = clamp((s - S[i]) / (S[i + 1] - S[i]), 0, 1), k = j * m + i; return (H[k] + (H[k + 1] - H[k]) * u) * (1 - v) + (H[k + m] + (H[k + m + 1] - H[k + m]) * u) * v; }, free(s, a) { const j = Math.round(clamp((a - r0) / (r1 - r0) * (n - 1), 0, n - 1)), i = clamp(Math.round((s - S[0]) / 2), 0, dense - 1); return !!F[j * m + i]; } };
}

// ---- the net: X (s) and Y (height) of COLS columns for rows zs (a), W the waterline; the first and last rows are the line where the neighbour begins.
export function net(strand, G) {
    const [r0, r1] = [G.r0, G.r1], [o0, o1] = ownOf(strand), { base, free } = sampler(G), zs = [...new Set([r0, r1, o0, o1, ...Array.from({ length: Math.floor((r1 - r0) / 2) }, (_, i) => Math.ceil(r0 / 2) * 2 + i * 2)])].filter(z => z >= r0 && z <= r1).sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > 0.05), R = zs.length, bare = plain(strand);
    const X = new Float64Array(R * COLS), Y = new Float32Array(R * COLS), W = new Float64Array(R), ends = a => (strand.open[0] === 2 ? 1 : ss((a - o0) / 16)) * (strand.open[1] === 2 ? 1 : ss((strand.a1 - a) / 16));
    const raw = zs.map(a => { let lo = -16, hi = 16; for (let s = -14; s <= 16; s += 1) if (base(s, a) < 0) { hi = s; lo = s - 1; break; } if (base(-14, a) < 0) return -14; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (base(m, a) > 0) lo = m; else hi = m; } return (lo + hi) / 2; });
    // Evened out along the coast and never landward of the land's own edge, then bent seaward: bays and points, small cusps.
    const cap = raw.map((_, i) => { let m = -1e9; for (let j = Math.max(0, i - 3); j <= Math.min(R - 1, i + 3); j++) m = Math.max(m, raw[j]); return m; }), even = zs.map((a, i) => { let s = 0, w = 0; for (let j = Math.max(0, i - 12); j <= Math.min(R - 1, i + 12); j++) { const g = Math.exp(-(((zs[j] - a) / 5) ** 2)); s += cap[j] * g; w += g; } return s / w; });
    const bend = a => 2.2 + 1.5 * Math.sin(a / 15.3 + 1.2 * Math.sin(a / 41) + SEED) + 1.1 * Math.sin(a / 33.7 + SEED * 2.1) + 0.4 * Math.sin(a / 4.1 + 2 * Math.sin(a / 17));
    zs.forEach((a, j) => {
        const e = ends(a), join = strand.open[1] === 1 ? ss((a - strand.a1 + 7) / 7) : 0, wide = wideAt(join ? Math.min(a, strand.a1 - 8) : a), rise = clamp((wide - 6) / 26, 0.15, 1), w = W[j] = bare ? strand.open[0] === 1 && a < o0 + 30 ? Math.max(raw[j], even[j]) * ss((a - o0) / 14) : raw[j] : (strand.open[1] === 1 ? 1 - ss((a - strand.a1 + 14) / 14) : 1) * mix(raw[j], Math.max(raw[j], even[j]) + bend(a) * rise, e), inner = Math.min(-wide, w - 6), total = w - inner, r = Math.min(14, total * 0.72), out = 10, o = w + SWASH, room = clamp(total / 45, 0.25, 1);
        for (let i = 0; i < COLS; i++) {
            const s = i <= A ? mix(inner, w - r, i / A) : i <= WATER ? w - r + r * (i - A) / (WATER - A) : i <= A + B ? w + (i - WATER) : mix(w + out, o, (i - A - B) / C), l = w - s, d = s - inner, k = j * COLS + i, g = base(s, a); let y = g; X[k] = s;
            if (!bare) {
                if (l > 0) {
                    y = Math.max(g, mix(base(s - (w - raw[j]) * ss(1 - l / Math.max(12, total * 0.8)), a), g, 0.5)) + 0.10 * ss(d / 3) - 0.05 * (1 - ss(d / 1.5)); const q = e * ss(d / 3) * (free(s, a) ? 1 : 0.35), h = l - 10.5 - 1.8 * Math.sin(a / 23 + 1);
                    y += q * room * (0.18 + 0.13 * noise(a / 19, 3, SEED)) * (h < 0 ? ss(1 + h / 4.2) : ss(1 - h / 7)) * ss((total - 10) / 8);
                    const dry = ss((l - 15) / 6); y += q * dry * (0.08 * noise(s / 7, a / 9, SEED + 1) + 0.06 * noise(s / 3.1, a / 3.7, SEED + 2)); y += q * dry * dune(d, a, total); y = Math.max(y, 0.045 * Math.min(l, 9));
                } else y = Math.min(-0.012 * -l, Math.max(g + 0.03, Math.min(base(s - (w - raw[j]) * (1 - ss(-l / SWASH)), a), 0.06 * l)));
            }
            Y[k] = join ? mix(y, g, join) : y;
        }
        if (!bare && !join) Y[j * COLS + WATER] = 0;
    });
    function dune(d, a, total) { if (total < 30) return 0; const n = noise(a / 13, 7, SEED + 3), band = ss((d - 1.5) / 5) * ss((17 + 5 * noise(a / 21, 5, SEED + 5) - d) / 7), gap = ss((n - 0.34) / 0.22); return band * gap * (0.22 + 0.55 * noise(d / 6 + 3, a / 8, SEED + 4)); }
    // Slopes from the whole net, so that the light is the same on both sides of a row where one beach ends and the next begins.
    const V = new Int8Array(R * COLS * 4), n = [0, 0]; for (let j = 0; j < R; j++) { toSea(zs[j], n); const c = Math.max(0, j - 1), d = Math.min(R - 1, j + 1); for (let i = 0; i < COLS; i++) { const k = j * COLS + i, p = j * COLS + Math.max(0, i - 1), q = j * COLS + Math.min(COLS - 1, i + 1), dx = (Y[q] - Y[p]) / (X[q] - X[p]), u = Y[c * COLS + i] - dx * (X[c * COLS + i] - X[k]), v = Y[d * COLS + i] - dx * (X[d * COLS + i] - X[k]), dz = (v - u) / (zs[d] - zs[c]), l = hyp(dx, 1, dz) / 127; V[k * 4] = (-dx * n[0] + dz * n[1]) / l; V[k * 4 + 1] = 1 / l; V[k * 4 + 2] = (-dx * n[1] - dz * n[0]) / l; } }
    const first = zs.findIndex(z => z >= o0 - 0.01), last = zs.findLastIndex(z => z <= o1 + 0.01), cut = (T, n) => T.slice(first * n, (last + 1) * n);
    return { zs: Float64Array.from(zs.slice(first, last + 1)), X: cut(X, COLS), Y: cut(Y, COLS), W: cut(W, 1), V: cut(V, COLS * 4) };
}

// ---- a beach as everybody asks about it: heights and distances at places of the world. n: the arrays of net().
export function shoreOf(strand, n) {
    const [a0, a1] = ownOf(strand), inland = reachOf(strand), F = finder(a0, a1, inland, strand.out), { yAt, waterline } = reader(n.zs, n.X, n.Y, n.W), r = [0, 0], bare = plain(strand), S = { strand, ...n, R: n.zs.length, a0, a1, box: F.box, away: F.away, find: F.find, bare, inFrame: yAt, waterline, innerAt: a => { const z = n.zs; let i = 0, b = z.length - 1; while (b - i > 1) { const m = (i + b) >> 1; if (z[m] <= a) i = m; else b = m; } const t = clamp((a - z[i]) / (z[b] - z[i]), 0, 1); return n.X[i * COLS] * (1 - t) + n.X[b * COLS] * t; },
        // Height of the sand at (x, z), null beside it; `where`: [s from the waterline, a, metres from the inner edge] of the last hit.
        where: [0, 0, 0], at(x, z) { if (!F.find(x, z, r)) return null; const w = waterline(r[1]), i = S.innerAt(r[1]); S.where[0] = r[0] - w; S.where[1] = r[1]; S.where[2] = r[0] - i; return r[0] < i || r[0] > w + SWASH ? null : yAt(r[0], r[1]); },
        yAt(x, z) { const y = S.at(x, z); return y === null ? F.find(x, z, r) ? yAt(r[0], r[1]) : 0 : y; }, full: a => strand.full.some(f => a >= f[0] - 1 && a <= f[1] + 1), index: a => iOf(a) };
    return S;
}

// Where things may stand: not on or under a road, nor on the stairs, moles and roads of the two cities.
export function freeOf(roads, BAY, RESORT) {
    const near = new Set(), key = (i, j) => i * 4096 + j; for (const r of roads) for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], n = Math.max(1, Math.ceil(hyp(bx - ax, bz - az) / 6)); for (let k = 0; k <= n; k++) near.add(key(Math.round((ax + (bx - ax) * k / n) / 8), Math.round((az + (bz - az) * k / n) / 8))); }
    return (x, z) => { const i = Math.round(x / 8), j = Math.round(z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (near.has(key(i + a, j + b))) return false; return !(BAY && BAY.onCoastRoad(x, z, 4)) && !(RESORT && x < RESORT.REGION.x1 && RESORT.net.depth(x, z) > -1.4); };
}

// ---- what stands on it, as in golden.js: heavy things (built into one mesh, they stop a car), light ones, groups of people.
export function layout(S, G) {
    const { strand } = S, st = styleOf(strand), { free: open } = sampler(G), heavy = [], light = [], groups = [], taken = [], p = [0, 0], n = [0, 0], small = strand.city === 'resort';
    const room = (s, a, r) => S.full(a) && a > S.a0 + r + 1 && a < S.a1 - r - 1 && open(s, a) && open(s - r, a) && open(s + r, a) && open(s, a - r) && open(s, a + r) && (place(s, a, p), taken.every(t => hyp(t[0] - p[0], t[1] - p[1]) > t[2] + r)), take = (s, a, r) => { place(s, a, p); taken.push([p[0], p[1], r]); }, W = S.waterline, I = S.innerAt;
    // turn: 0 looks to the sea
    // by: metres from there, seaward and along, in the plane and not in the bent frame, where the inner side of a bay is narrow.
    const put = (list, k, s, a, turn, r, { by = null, ...o } = {}) => { place(s, a, p); toSea(a, n); if (by) { p[0] += by[0] * n[0] - by[1] * n[1]; p[1] += by[0] * n[1] + by[1] * n[0]; } const q = { k, x: p[0], z: p[1], ry: Math.atan2(n[0], n[1]) + turn, y: by ? S.yAt(p[0], p[1]) : S.inFrame(s, a), r, a: a + (by ? by[1] : 0), i: Math.floor(noise(s + 50, a, 21) * 1000), ...o }; list.push(q); if (r) take(s, a, r); return q; };
    for (const [f0, f1] of strand.full) {
        const l = f1 - f0, A0 = Math.max(f0, S.a0), A1 = Math.min(f1, S.a1); void l;
        for (const q of st.bar) { const a = A0 + (A1 - A0) * q; for (const d of [0, 14, -14, 28]) { const s = I(a + d) + 13; if (W(a + d) - s > 14 && room(s, a + d, 8)) { put(heavy, 'bar', s, a + d, 0, 8.5); break; } } }
        if (st.towers) for (let a = A0 + Math.min(st.towers, A1 - A0) / 2, i = 0; a < A1 - 14; a += st.towers, i++) { const s = W(a) - 13; if (s - I(a) > 5 && room(s, a, 5)) put(heavy, 'tower', s, a, 0, 5.2, { i }); }
        for (const q of st.nets) { const a = A0 + (A1 - A0) * q, s = (I(a) + W(a)) / 2 - 3; if (W(a) - I(a) > 26 && room(s, a, 9)) { put(heavy, 'net', s, a, -Math.PI / 2, 0); take(s - 4.5, a, 5.5); take(s + 4.5, a, 5.5); place(s, a, p); groups.push({ k: 'play', x: p[0], z: p[1], r: 5 }); } }
        for (const q of st.racks) { const a = A0 + (A1 - A0) * q, s = I(a) + 6; if (W(a) - s > 9 && room(s, a, 2.4)) put(heavy, 'rack', s, a, 0, 2.4); }
        for (let a = A0 + 24; a < A1 - 8; a += small ? 40 : 90) { const s = I(a) + 3.2; if (W(a) - s > 7 && room(s, a, 1)) put(heavy, 'shower', s, a, 0, 1.1); } for (let a = A0 + 12, i = 0; a < A1 - 6; a += small ? 26 : 58, i++) { const s = I(a) + 2.7; if (W(a) - s > 6 && room(s, a, 0.6)) put(heavy, 'bin', s, a, 0, 0.6, { i }); }
        const thin = small ? 1 : 2.35;      // grass where there are dunes, else a few tufts along the inner edge
        for (let a = A0 + 4; a < A1 - 4; a += thin) for (let d = 0.8; d < 19 && I(a) + d < W(a) - 12; d += thin) { const s = I(a) + d + 1.4 * noise(d, a, 31), b = a + 1.4 * noise(a, d, 32), h = S.inFrame(s, b) - 0.5 * (S.inFrame(s - 3, b) + S.inFrame(s + 3, b)); if ((h > 0.05 || d < 5 && noise(s, b, 36) < 0.22) && !(d < 4.5 && walled(strand, b)) && noise(s / 3, b / 3, 33) < 0.52 && room(s, b, 0.5)) put(heavy, 'grass', s, b, 6 * noise(s, b, 34), 0, { s: 0.7 + 0.5 * noise(s, b, 35) }); }
        for (let a = A0 + 6; a < A1 - 6; a += 3.4) { const s = W(a) - 5.1 - 1.7 * noise(a / 6, 1, 41); if (s - I(a) > 2 && open(s, a) && open(s, a + 4) && open(s, a - 4)) put(heavy, 'shells', s, a, 6 * noise(s, a, 42), 0); }
        const [along, deep, edge] = small ? [5.4, 5.6, 6] : [6.6, 7.2, 7.4];      // the coves are narrow: closer together
        for (let a = A0 + (small ? 6 : 9), j = 0; a < A1 - (small ? 5 : 8); a += along, j++) {
            const total = W(a) - I(a), first = Math.min(13.5, Math.max(edge, total * (small ? 0.4 : 0.45))), rows = Math.floor((total - first - (small ? 3 : 4)) / deep); for (let i = 0; i <= rows; i++) {
                const s = W(a) - first - i * deep - (total > 22 ? 2.6 : 0.8) * noise(i, j, 51), b = a + 3 * (noise(i, j, 52) - 0.5), v = noise(i, j + Math.round(A0), 53), full = st.camps * (0.86 - 0.12 * i); if (v > full || !room(s, b, 2.7)) continue; take(s, b, 2.7);
                const kind = Math.floor(noise(i, j, 54) * 4), t0 = 0.7 * (noise(i, j, 55) - 0.5), c = Math.cos(t0), z = Math.sin(t0), add = (k, u, q, t, o = {}) => put(light, k, s, b, t0 + t, 0, { by: [q * c - u * z, -(u * c + q * z)], hue: Math.floor(noise(s + u, b + q, 56) * 97), ...o }), seats = [], tilt = q => 0.16 * (noise(i + q, j, 58) - 0.5);
                if (kind < 3 || v < 0.2 || small) add('umbrella', 0, -0.35, noise(i, j, 57) * 6);
                if (kind === 0) { seats.push(add('lounger', -0.85, 0.35, tilt(1))); if (v > 0.12) seats.push(add('lounger', 0.85, 0.35, tilt(2))); } else if (kind === 1) { seats.push(add('chair', -0.8, 0.3, 0.12 + tilt(1))); seats.push(add('chair', 0.8, 0.3, -0.12 + tilt(2))); } else { seats.push(add('towel', -0.85, 0.5, tilt(1))); if (v > 0.12) seats.push(add('towel', 0.75, 0.6, tilt(2))); if (v > 0.4) seats.push(add('towel', 2.0, 0.3, 0.2 + tilt(3))); }
                if (noise(i, j, 59) < 0.6) add('cooler', kind === 0 ? 1.75 : -1.75, -0.35, tilt(4)); if (noise(i, j, 60) < 0.7) add('bag', 0.25, -1.0, 2 * tilt(5)); groups.push({ k: 'camp', x: p[0], z: p[1], r: 3, seats });
            }
        }
    }
    return { heavy, light, groups };
}
export const FILES = ['ring', 'frame', 'strands', 'shorejobs', 'shoreworker', 'ocean', 'shores', 'crowd'].map(f => 'coast/' + f + '.js');
export { surfAt, STRANDS };
