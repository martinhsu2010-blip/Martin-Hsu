// T-045: what World 2 needs of the forest before the forest itself is loaded: the island's roads without the pieces it
// replaces, the ridges, the reservoir and the beds of the new roads, the floors wheels and feet use, the water. Pure numbers,
// no three.js; only with ?forest=1.
//
// The ground has one height field H on the 4 m grid of the island (its own copy, so that nothing outside changes). Where the
// forest draws the ground (`mask` > 0) the island's terrain, which the distant view uses, lies a little lower.
import { heightFn } from '../terrain.js';
import { REGION, GONE, STUBS, TOWNS_GONE, LAKE, DAM, RIDGES, VERGE, BANK } from './data.js';
import { build, along, halfAt, nearest, near, paved, inRing, toRing, clamp, ss, mix } from './net.js';

export const REPLACES = TOWNS_GONE;
export const FILES = ['data', 'net', 'land', 'random', 'index', 'jobs', 'worker', 'plan', 'ground', 'trees', 'paint', 'signs', 'material'].map(f => 'forest/' + f + '.js').concat('tokyo/arena.js');
export const SPAWN = [1040, -14.4], BOX = [344, -664, 1960, 424];
export const G = { x0: BOX[0], z0: BOX[1], step: 4, nx: (BOX[2] - BOX[0]) / 4 + 1, nz: (BOX[3] - BOX[1]) / 4 + 1 };
// Downtown: the point its streets are level with, and its country road, whose last metres `downtown-east` lifts to the level of the East Gate.
const DOWNTOWN = [-60, 20], COUNTRY = [[360, -280], [420, -282], [470, -290], [500, -298]];
const hyp = Math.hypot, RAD = Math.PI / 180;
export const land = { flags: {}, net: null, H: null, mask: null, city: null, over: null };      // city: metres to the next city (0: in one), at most 255

// ---- roads: whole ones that go, others end where the forest begins
export function cut(net, flags) {
    const gone = new Set(GONE), out = [];
    for (const r of net.roads) {
        if (gone.has(r.id)) continue; const s = STUBS.find(s => s[0] === r.id); if (!s) { out.push(r); continue; } if (flags[s[1]]) { gone.add(r.id); continue; }
        const o = { ...r, pts: r.pts.slice(0, s[2] + 1), to: null }; for (const k of ['context', 'offset', 'exit', 'exitInset', 'rim']) delete o[k]; out.push(o);
    }
    const have = new Set(out.map(r => r.id));
    return { roads: out, junctions: net.junctions.map(j => ({ ...j, roads: j.roads.filter(id => have.has(id)) })).filter(j => j.roads.length), decks: net.decks.filter(d => !gone.has(d.id)) };
}

// ---- heights
const lakeOut = (x, z) => { const dx = x - LAKE.x, dz = z - LAKE.z, a = dx / LAKE.rx, b = dz / LAKE.rz, f = a * a + b * b - 1, g = 2 * hyp(a / LAKE.rx, b / LAKE.rz); return f / Math.max(g, 0.012); };
// Metres from the shore line, negative over the water: a true distance near it.
export const toShore = lakeOut;
export const shoreAt = a => [LAKE.x + LAKE.rx * Math.cos(a), LAKE.z + LAKE.rz * Math.sin(a)];
const angleOf = (x, z) => Math.atan2((z - LAKE.z) / LAKE.rz, (x - LAKE.x) / LAKE.rx) / RAD;
export const dammed = (x, z, m = 0) => { const a = angleOf(x, z); return a > DAM.a0 - m && a < DAM.a1 + m; };
const byDam = (x, z) => { const a = angleOf(x, z); return ss((a - DAM.a0 + 1) / 6) * ss((DAM.a1 + 1 - a) / 6); };
const dist = (P, x, z) => { let b = Infinity; for (let i = 1; i < P.length; i++) { const a = P[i - 1], u = P[i][0] - a[0], v = P[i][1] - a[1], t = clamp(((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1), 0, 1); b = Math.min(b, hyp(x - a[0] - t * u, z - a[1] - t * v)); } return b; };

// Height along a road: the ground smoothed, never steeper than its class, exact at its ends, level at its junctions.
function profile(net, r, base, fixed) {
    const n = r.n, d = r.d, lo = new Float64Array(n + 1).fill(-1e9), hi = new Float64Array(n + 1).fill(1e9), t = new Float64Array(n + 1), W = Math.round(r.soft / d), reach = 2 * W;
    for (let i = 0; i <= n; i++) t[i] = base(r.x[i], r.z[i]);
    { const raw = Float64Array.from(t), m = Math.round(26 / d); for (let i = 0; i <= n; i++) { let s = 0, c = 0; for (let k = -m; k <= m; k++) { const j = clamp(i + k, 0, n); s += raw[j]; c++; } t[i] = s / c; } }
    if (r.wave) for (let i = 0; i <= n; i++) { const q = i * d, w = r.wave, f = ss((q - w.from + 330) / 90) * ss((w.to - 330 - q) / 90); t[i] += w.high * Math.cos(2 * Math.PI * (q - w.crest) / w.long) * f; }
    const pins = fixed.map(f => ({ a: Math.round(f.q0 / d) - (f.end ? 0 : reach), b: Math.round(f.q1 / d) + (f.end ? 0 : reach), y: f.y, m: f.m || 0, at: f.at ?? f.q0, min: f.min }));
    for (const p of pins) for (let i = 0; i <= n; i++) { const e = i < p.a ? p.a - i : i > p.b ? i - p.b : 0, y = p.y + p.m * (clamp(i, p.a, p.b) * d - p.at), g = r.grade * d * e; lo[i] = Math.max(lo[i], y - g); if (!p.min) hi[i] = Math.min(hi[i], y + g); }
    let bad = 0; for (let i = 0; i <= n; i++) { if (lo[i] > hi[i]) { bad = Math.max(bad, lo[i] - hi[i]); lo[i] = hi[i] = (lo[i] + hi[i]) / 2; } t[i] = clamp(t[i], lo[i], hi[i]); }
    const cap = r.grade * d, up = Float64Array.from(t), dn = Float64Array.from(t);
    for (let i = 1; i <= n; i++) { up[i] = Math.min(up[i], up[i - 1] + cap); dn[i] = Math.max(dn[i], dn[i - 1] - cap); } for (let i = n - 1; i >= 0; i--) { up[i] = Math.min(up[i], up[i + 1] + cap); dn[i] = Math.max(dn[i], dn[i + 1] - cap); }
    let y = up.map((v, i) => clamp((v + dn[i]) / 2, lo[i], hi[i]));
    const start = pins.find(p => p.a <= 0), stop = pins.find(p => p.b >= n), get = (v, i) => i < 0 ? start && start.m ? start.y + start.m * (i * d - start.at) : v[0] : i > n ? stop && stop.m ? stop.y + stop.m * (i * d - stop.at) : v[n] : v[i];
    for (let pass = 0; pass < 2; pass++) { const o = new Float64Array(n + 1); let s = 0; for (let k = -W; k <= W; k++) s += get(y, k); for (let i = 0; i <= n; i++) { o[i] = s / (2 * W + 1); s += get(y, i + W + 1) - get(y, i - W); } y = o; }
    // What is left at the ends goes into the first metres.
    for (const [p, i0, s] of [[start, 0, 1], [stop, n, -1]]) if (p) { const e = p.y + p.m * (i0 * d - p.at) - y[i0], k = Math.max(4, Math.round((20 + 40 * Math.abs(e)) / d)); for (let i = 0; i <= k && i <= n; i++) y[i0 + s * i] += e * (1 - ss(i / k)); }
    r.bad = bad; return Float32Array.from(y);
}
export const heightOn = (r, q) => { const u = clamp(q / r.d, 0, r.n), i = Math.min(r.n - 1, Math.floor(u)); return r.y[i] + (r.y[i + 1] - r.y[i]) * (u - i); };
const cellOf = (x, z) => { const u = (x - G.x0) / 4, v = (z - G.z0) / 4; if (!(u >= 0 && v >= 0 && u < G.nx - 1 && v < G.nz - 1)) return -1; return Math.floor(v) * G.nx + Math.floor(u); };
const read = (A, x, z) => { const u = (x - G.x0) / 4, v = (z - G.z0) / 4, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * G.nx + i; return (1 - b) * ((1 - a) * A[k] + a * A[k + 1]) + b * ((1 - a) * A[k + G.nx] + a * A[k + G.nx + 1]); };
export const groundAt = (x, z) => read(land.H, x, z), maskAt = (x, z) => cellOf(x, z) < 0 ? -99 : read(land.mask, x, z), cityAt = (x, z) => cellOf(x, z) < 0 ? 0 : read(land.city, x, z);

// terrain: the island's, after everything else has been dug; TOKYO, WEST: land.js of those cities, when they are on; net: the
// island's roads before cut().
export function dig(terrain, { flags, TOKYO = null, WEST = null, net: before, decks }) {
    const old = before.roads.filter(r => GONE.includes(r.id) || STUBS.some(s => s[0] === r.id)), cities = [], streetY = flags.cbd ? terrain.heightAt(...DOWNTOWN) + 0.04 : null; land.decks = decks;
    if (flags.tokyo) cities.push((x, z) => z < -250 ? (TOKYO.inside(x, z) ? -1 : 1) * TOKYO.toEdge(x, z) : 255); if (flags.west) cities.push((x, z) => z > 0 ? -WEST.depthIn(x, z) : 255); if (flags.cbd) cities.push((x, z) => x < 580 && z < -200 ? dist(COUNTRY, x, z) - 8 : 255);
    const t0 = performance.now(), net = build(flags), { heights, quantum, offset, GRID: I } = terrain, K = G.nx * G.nz, H = new Float32Array(K), M = new Float32Array(K), City = new Uint8Array(K), Base = new Float32Array(K);
    Object.assign(land, { flags, net, links: [], H, mask: M, city: City });
    const node = (i, j) => (j + (G.z0 - I.z0) / 4) * I.nx + i + (G.x0 - I.x0) / 4;
    // Where a street of a city comes out to meet a road of the forest the ground stays as it is.
    const links = net.roads.flatMap(r => [r.from && ['Midvale–I12#0', 'Midvale–Solar Fields#0', 'Sol Village–East Gate#0'].includes(r.from.join) && [r.x[0], r.z[0], -r.tx[0], -r.tz[0]], r.to?.join === 'Farmgate–Solar Fields#11' && [r.x[r.n], r.z[r.n], r.tx[r.n], r.tz[r.n]]]).filter(Boolean);
    if (flags.tokyo) { const r = net.byId['tokyo-gate']; links.push([r.x[0], r.z[0], -r.tx[0], -r.tz[0], 380]); }
    land.links = links;
    const kept = (x, z) => { let d = 1e9; for (const [a, b, u, v, far = 90] of links) { const s = clamp((x - a) * u + (z - b) * v, 0, far); d = Math.min(d, hyp(x - a - u * s, z - b - v * s)); } return d; };
    const scar = new Map(); for (const P of old) for (let n = 1; n < P.pts.length; n++) { const a = P.pts[n - 1], b = P.pts[n], m = P.half + 30; for (let i = Math.floor((Math.min(a[0], b[0]) - m - G.x0) / 32); i <= (Math.max(a[0], b[0]) + m - G.x0) / 32; i++) for (let j = Math.floor((Math.min(a[1], b[1]) - m - G.z0) / 32); j <= (Math.max(a[1], b[1]) + m - G.z0) / 32; j++) { const k = i * 4096 + j; (scar.get(k) || scar.set(k, []).get(k)).push([a, b, P.half]); } }
    const RB = [Math.min(...REGION.map(p => p[0])), Math.min(...REGION.map(p => p[1])), Math.max(...REGION.map(p => p[0])), Math.max(...REGION.map(p => p[1]))];
    for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) {
        const k = j * G.nx + i, x = G.x0 + i * 4, z = G.z0 + j * 4, now = offset + quantum * heights[node(i, j)]; let c = 255; for (const f of cities) c = Math.min(c, f(x, z)); City[k] = clamp(c, 0, 255);
        const box = x > RB[0] - 1 && x < RB[2] + 1 && z > RB[1] - 1 && z < RB[3] + 1, inside = box && inRing(REGION, x, z), d = box ? (inside ? 1 : -1) * toRing(REGION, x, z) : -99;
        let y = now; M[k] = Math.min(d, c - 2);
        if (inside && c > 0) {
            const free = ss((c - 14) / 45) * ss((kept(x, z) - 14) / 40) * ss(d / 40);
            if (free > 0) {
                let e = 1e9; for (const [a, b, h] of scar.get(Math.floor(i / 8) * 4096 + Math.floor(j / 8)) || []) e = Math.min(e, dist([a, b], x, z) - h); if (e < 30) y = mix(now, heightFn(x, z), free * ss((30 - e) / 8));
                const f = ss((c - 14) / 60) * ss((kept(x, z) - 14) / 60) * ss(d / 70); for (const [a, b, u, v, add] of RIDGES) { const q = 1 - ((x - a) / u) ** 2 - ((z - b) / v) ** 2; if (q > 0) y += add * q * q * (3 - 2 * q) * f; }
                // The shore, the banks that hold the reservoir, its bed; beyond the dam the valley stays as it was.
                const s = lakeOut(x, z); if (s < 110) { const dam = byDam(x, z); if (s > 0) { const low = mix(LAKE.level + Math.min(1.9, 0.12 * s), LAKE.level - 2.6, dam), out = low - Math.max(0, s - 24) * 0.085; y = Math.max(y, mix(out, s < 3 ? low : -9, dam)); if (s < 22) y = mix(low, y, mix(ss((s - 6) / 16), ss((s - 1) / 2), dam)); } else { const w = -s; y = LAKE.level - Math.min(LAKE.deep, mix(w < 9 ? 0.13 * w : 1.17 + 0.3 * (w - 9), 0.9 * w + 1.5, dam)); } }
            }
        }
        Base[k] = y; H[k] = y;
    }
    // ---- profiles
    const base = (x, z) => cellOf(x, z) < 0 ? terrain.heightAt(x, z) : read(Base, x, z), P = terrain.profiles;
    const endY = (join, x, z) => {      // height and slope of what is there
        if (join === 'downtown') return [streetY ?? terrain.heightAt(x, z) + 0.04, 0]; if (join === 'tokyo street') return [TOKYO.floorAt(x, z) + 0.02, 0]; if (join === 'downtown country road') return [terrain.heightAt(x, z) + 0.05, (terrain.heightAt(x, z) - terrain.heightAt(x - 5.8, z + 1.55)) / 6];
        const bridge = land.decks?.find(d => d.id === join); if (bridge) { const q = bridge.pts.at(-1); return [hyp(q[0] - x, q[1] - z) < 5 ? bridge.y.at(-1) : bridge.y[0], 0]; } const p = P.get(join), o = old.find(r => r.id === join); if (!p || !o) return [terrain.heightAt(x, z) + 0.045, 0];
        let k = 0; o.pts.forEach((q, i) => { if (hyp(q[0] - x, q[1] - z) < hyp(o.pts[k][0] - x, o.pts[k][1] - z)) k = i; }); return [p[k] + 0.042, 0];
    };
    const J = id => net.junctions.find(j => j.id === id);
    if (flags.tokyo || !flags.tokyo) { const e = J('eastGate'), g = old.find(r => r.id === 'East Gate–I12#0'), p = g && P.get(g.id); if (p) e.y = p[0] + (flags.tokyo ? 0.08 : 0.04); }
    for (const r of net.roads) {
        const fixed = []; for (const j of net.junctions) { const mine = j.arms.filter(a => a.r === r); if (mine.length) fixed.push({ q0: Math.min(...mine.map(a => a.s > 0 ? a.q0 : a.q0 - a.level)), q1: Math.max(...mine.map(a => a.s > 0 ? a.q0 + a.level : a.q0)), y: j.y }); }
        if (r.from?.join) { const [y, m] = endY(r.from.join, r.x[0], r.z[0]); fixed.push({ q0: 0, q1: r.id === 'highway' && flags.cbd ? 14 : 0, y, m, at: 0, end: true }); }
        if (r.to?.join) { const [y, m] = endY(r.to.join, r.x[r.n], r.z[r.n]); fixed.push({ q0: r.len, q1: r.len, y, m, at: r.len, end: true }); }
        if (r.bridge) { // over the highway: room for a truck under the beams
            const h = net.byId.highway; let b = { d: 1e9 }, at = 0; for (let i = 0; i <= r.n; i++) { const n = nearest(h, r.x[i], r.z[i]); if (n.d < b.d) { b = n; at = i * r.d; } } r.span = { q: at, a: at - 19, b: at + 19, hq: b.q, top: heightOn(h, b.q) + 6.3 };
            fixed.push({ q0: at - 14, q1: at + 14, y: r.span.top });
        }
        if (r.wave) { const s = net.byId['river-west'], j = J('I12').arms.find(a => a.r === r); let q = 0, b = 1e9; for (let i = 0; i <= s.n; i++) { const n = nearest(r, s.x[i], s.z[i]); if (n.d < b) { b = n.d; q = n.q; } } r.wave = { ...r.wave, crest: q + r.wave.long / 2, from: j.q0 + 330 - 20, to: r.len + 230 }; }
        r.y = profile(net, r, base, fixed);
    }
    // ---- beds and banks: the road's level under it, then a slope as long as it is high. Several roads share the ground
    // between them by their nearness.
    const W = new Float32Array(K), S = new Float32Array(K), L = new Float32Array(K).fill(1), E = new Float32Array(K).fill(1e9), Q = new Float32Array(K).fill(99);
    for (const r of net.roads) {
        const B = new Map(); for (let i = 0; i <= r.n; i++) { const reach = 13 + BANK + 62, x = r.x[i], z = r.z[i], step = 1; for (let b = Math.max(0, Math.ceil((z - reach - G.z0) / 4)); b <= Math.min(G.nz - 1, (z + reach - G.z0) / 4); b += step) for (let a = Math.max(0, Math.ceil((x - reach - G.x0) / 4)); a <= Math.min(G.nx - 1, (x + reach - G.x0) / 4); a += step) { const k = b * G.nx + a, d = (G.x0 + a * 4 - x) ** 2 + (G.z0 + b * 4 - z) ** 2, o = B.get(k); if (o === undefined || d < o[0]) B.set(k, [d, i]); } if (i < r.n) i++; }
        for (const [k, [, i]] of B) {
            const x = G.x0 + (k % G.nx) * 4, z = G.z0 + Math.floor(k / G.nx) * 4, n = nearest(r, x, z, Math.max(0, i - 3), Math.min(r.n, i + 3)), y = heightOn(r, n.q);
            if (r.from?.join && n.q <= 0 || r.to?.join && n.q >= r.len) continue; if (r.span && n.q > r.span.a && n.q < r.span.b) continue;
            const e = n.d - halfAt(r, n.q) - VERGE, rise = Math.abs(Base[k] - y), c = City[k], f = e <= 0 ? 1 : 1 - ss(e / clamp(9 + 2.3 * rise, 9, 62)); if (c <= 0) continue;
            M[k] = Math.max(M[k], Math.min(c - 2, 13 + VERGE + BANK + 2 - n.d)); E[k] = Math.min(E[k], e); Q[k] = Math.min(Q[k], r.from?.join ? n.q : 99, r.to?.join ? r.len - n.q : 99); const w = f / Math.max(0.35, e + 0.35) ** 2; if (f <= 0) continue; const far = c < 30 && e > 0 ? ss(c / 30) : 1, g = f * far; W[k] += w; S[k] += w * y; L[k] *= 1 - g;
        }
    }
    for (let k = 0; k < K; k++) { if (W[k] > 0) H[k] = mix(S[k] / W[k], Base[k], L[k]); if (E[k] < 8) H[k] -= mix(0.05, 0.62, ss((Q[k] - 6) / 6)) * (1 - ss((E[k] - 0.5) / 7.5)); }      // at a join the bed is as high as the old one: they share a square
    // Under the bridge the highway's own bed counts, which the loop above has laid.
    for (const j of net.junctions) for (let b = Math.floor((j.box[1] - 8 - G.z0) / 4); b <= (j.box[3] + 8 - G.z0) / 4; b++) for (let a = Math.floor((j.box[0] - 8 - G.x0) / 4); a <= (j.box[2] + 8 - G.x0) / 4; a++) { const k = b * G.nx + a, x = G.x0 + a * 4, z = G.z0 + b * 4; if (k < 0 || k >= K || City[k] <= 0) continue; const e = paved(j, x, z) ? 0 : toRing(j.ring, x, z); if (e < 9) { const y = j.y - 0.62; H[k] = e < 4 ? Math.min(y, H[k]) : H[k] > y ? mix(y, H[k], ss((e - 4) / 5)) : H[k]; } }
    // An old road that goes on beyond a join keeps the island's ground, with a strip on both sides.
    for (let k = 0; k < K; k++) if (M[k] > 0) { const x = G.x0 + (k % G.nx) * 4, z = G.z0 + Math.floor(k / G.nx) * 4; for (const [a, b, u, v, far] of links) { const s = (x - a) * u + (z - b) * v; if (!far && s > 0 && s < 90) M[k] = Math.min(M[k], Math.abs((x - a) * v - (z - b) * u) - 11); } }
    land.sides = net.roads.map(r => outer(r));
    // The island's own terrain lies lower where the forest draws the ground.
    for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const k = j * G.nx + i, m = M[k]; if (m <= 0) continue; const low = Math.min(5.5, 0.42 * m), y = Math.min(H[k], offset + quantum * heights[node(i, j)]) - low; heights[node(i, j)] = clamp(Math.round((Math.max(y, 0.35) - offset) / quantum), -32768, 32767); }
    land.digMs = performance.now() - t0; return land;
}
// Heights where the bank strips end, per row and side.
function outer(r) { const o = [new Float32Array(r.n + 1), new Float32Array(r.n + 1)]; for (let i = 0; i <= r.n; i++) { const h = halfAt(r, i * r.d) + VERGE + BANK; [-1, 1].forEach((s, k) => { const x = r.x[i] - r.tz[i] * h * s, z = r.z[i] + r.tx[i] * h * s; o[k][i] = cellOf(x, z) < 0 ? r.y[i] - 0.3 : groundAt(x, z); }); } return o; }

// The worker works on a copy.
export const state = () => ({ flags: land.flags, H: land.H, mask: land.mask, city: land.city, y: land.net.roads.map(r => r.y), spans: land.net.roads.map(r => r.span || null), levels: land.net.junctions.map(j => j.y), sides: land.sides });
export function restore(s) { const net = build(s.flags); net.roads.forEach((r, i) => { r.y = s.y[i]; if (s.spans[i]) r.span = s.spans[i]; }); net.junctions.forEach((j, i) => { j.y = s.levels[i]; }); Object.assign(land, { flags: s.flags, net, H: s.H, mask: s.mask, city: s.city, sides: s.sides }); return land; }

// ---- floors: paving and verge of any road, then the banks beside them. yRef: height of the body that asks.
export const DECK = { half: 7.1 };
export function floorAt(x, z, yRef = NaN) {
    if (!land.net || x < BOX[0] || x > BOX[2] || z < BOX[1] || z > BOX[3]) return null;
    const list = near(land.net, x, z), top = yRef === yRef ? yRef + 0.7 : Infinity; let y = null, low = null, strip = null;
    const give = h => { if (h <= top && (y === null || h > y)) y = h; if (low === null || h < low) low = h; };
    for (const n of list) {
        const r = n.r, h = halfAt(r, n.q); if ((n.q <= 0 || n.q >= r.len) && n.d > Math.abs(n.o) + 0.01) continue; if ((n.q <= 0 && r.from?.join || n.q >= r.len && r.to?.join) && beyond(r, n, x, z)) continue;
        const e = n.d - h, deck = r.span && n.q > r.span.a && n.q < r.span.b;
        if (deck) { if (n.d < DECK.half) give(heightOn(r, n.q)); continue; } if (e <= VERGE) give(heightOn(r, n.q)); else if (e <= VERGE + BANK) { const u = n.q / r.d, i = Math.min(r.n - 1, Math.floor(u)), a = land.sides[r.i][n.o < 0 ? 0 : 1], g = mix(mix(r.y[i], r.y[i + 1], u - i), mix(a[i], a[i + 1], u - i), (e - VERGE) / BANK); strip = strip === null ? g : Math.max(strip, g); }
    }
    for (const j of land.net.junctions) if (Math.abs(x - j.x) < 75 && Math.abs(z - j.z) < 75) { if (paved(j, x, z)) give(j.y); else if (toFillet(j, x, z)) give(j.y); }
    if (y !== null) return y; if (low !== null) return low; const d = damAt(x, z); if (d !== null && d <= top) return d; if (strip === null) return null; const g = groundAt(x, z); return Math.max(strip, g);
}
const beyond = (r, n, x, z) => { const i = n.q <= 0 ? 0 : r.n, s = (x - r.x[i]) * r.tx[i] + (z - r.z[i]) * r.tz[i]; return i ? s > 0.02 : s < -0.02; };
// The gravel round a corner of a junction.
export const toFillet = (j, x, z) => { for (const c of j.corners) { if (!c.R) continue; const d = hyp(x - c.c[0], z - c.c[1]); if (d > c.R || d < c.R - VERGE) continue; const a = Math.atan2(z - c.c[1], x - c.c[0]), A = c.arc, m = (A[0] + A.at(-1)) / 2; let e = a - m; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI; if (Math.abs(e) <= Math.abs(A.at(-1) - A[0]) / 2) return true; } return false; };
// The crest of the dam.
export const damLine = n => Array.from({ length: n + 1 }, (_, i) => { const a = mix(DAM.a0, DAM.a1, i / n) * RAD, c = Math.cos(a), s = Math.sin(a), l = hyp(c / LAKE.rx, s / LAKE.rz); return [LAKE.x + LAKE.rx * c + 1.5 * (c / LAKE.rx) / l, LAKE.z + LAKE.rz * s + 1.5 * (s / LAKE.rz) / l]; });
export const DAM_TOP = LAKE.level + DAM.over;
export function damAt(x, z, m = 0) { const s = lakeOut(x, z); if (s < -12 || s > 14 || !dammed(x, z, 1)) return null; return dist(DAMP, x, z) <= DAM.half + m ? DAM_TOP : null; }
const DAMP = damLine(40);
export const surfaceAt = (x, z) => floorAt(x, z);
export const withTown = heightAt => (x, z) => { if (!land.H || cellOf(x, z) < 0) return heightAt(x, z); const y = floorAt(x, z, -1e6); return y === null ? damAt(x, z) ?? groundAt(x, z) : y; };      // the lowest: under a bridge the road below it
export const terrainAt = heightAt => (x, z) => !land.H || cellOf(x, z) < 0 ? heightAt(x, z) : groundAt(x, z);

// ---- water
export function joinWater(water) {
    const sea = water.waterAt;
    water.waterAt = function (x, z, out) {
        const s = Math.abs(x - LAKE.x) < LAKE.rx + 12 && Math.abs(z - LAKE.z) < LAKE.rz + 12 ? lakeOut(x, z) : 99; if (s > 6) return cellOf(x, z) >= 0 && maskAt(x, z) > 0 && groundAt(x, z) > 0 ? null : sea(x, z, out);
        const bed = damAt(x, z) ?? groundAt(x, z); if (bed >= LAKE.level) return null;
        const o = out || { flow: [0, 0] }; if (!o.flow) o.flow = [0, 0]; o.level = LAKE.level; o.depth = LAKE.level - bed; o.kind = 'pool'; o.flow[0] = o.flow[1] = 0; return o;
    };
}
// Where a towed car or a swimmer who gives up goes: the nearest place on the road round the reservoir.
export function landing(x, z) { if (!land.net || lakeOut(x, z) > 12) return null; let b = null; for (const id of ['lake', 'river-west']) { const n = nearest(land.net.byId[id], x, z); if (!b || n.d < b.d) b = n; } const a = along(b.r, b.q); return { x: a.x + a.nx * 2, z: a.z + a.nz * 2, y: heightOn(b.r, b.q), yaw: Math.atan2(a.tx, a.tz) }; }
