// T-045 stage 1: gates of the forest (?forest=1) that need no browser. Usage: node tools/world2/forest_check.mjs [--only FO1,FO3]
// FO1 determinism, list of files; FO2 one connected network without new dead ends, for all eight sets of cities; FO3 joins,
// grades, curves, the wave; FO4 nothing in paving, verge or sight; FO5 trees; FO6 signs and rails; FO7 terrain and roads
// outside stay; FO8 reservoir and dam. Every number is printed; exit code 1 if a gate fails.
import { readdirSync, readFileSync } from 'node:fs';
import { ROADS2, JUNCTIONS, DECKS } from '../../js/world2/roads.js';
import { bakeTerrain } from '../../js/world2/terrain.js';
import * as TOKYO from '../../js/world2/tokyo/land.js';
import * as WEST from '../../js/world2/westcoast/land.js';
import { streets as tokyoStreets, along as tokyoAlong } from '../../js/world2/tokyo/net.js';
import { streets as westStreets, along as westAlong } from '../../js/world2/westcoast/net.js';
import { planCity } from '../../js/world2/cbd/city.js';
import * as L from '../../js/world2/forest/land.js';
import * as N from '../../js/world2/forest/net.js';
import * as P from '../../js/world2/forest/plan.js';
import * as M from '../../js/world2/forest/trees.js';
import { LAKE, DAM, VERGE, PLACES, REGION, SUMMIT, GONE } from '../../js/world2/forest/data.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, ONLY = arg('--only', '').split(',').filter(Boolean), want = id => !ONLY.length || ONLY.includes(id);
const out = [], gate = (id, ok, rows) => { out.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`); for (const [k, v] of Object.entries(rows)) console.log(`   ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`); };
const hyp = Math.hypot, r2 = v => +v.toFixed(2), r3 = v => +v.toFixed(3), few = (a, n = 5) => [a.length, ...a.slice(0, n)], run = it => { let r; while (!(r = it.next()).done); return r.value; };
const hash = A => { let h = 2166136261; const b = new Uint8Array(A.buffer, A.byteOffset, A.byteLength); for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
const ALL = { cbd: true, tokyo: true, west: true }, NONE = { cbd: false, tokyo: false, west: false }, name = f => Object.keys(f).filter(k => f[k]).join('+') || 'no city';

// The island as js/world2/index.js makes it: baked with the roads the cities leave, dug by each of them, the forest last.
const cityNet = f => { let net = { roads: ROADS2, junctions: JUNCTIONS, decks: DECKS }; if (f.tokyo) net = TOKYO.cut(net.roads, net.junctions, net.decks); if (f.west) net = WEST.cut(net); return net; };
function world(flags) {
    const net = cityNet(flags), T = bakeTerrain({ roads: net.roads, junctions: net.junctions }); if (flags.tokyo) TOKYO.dig(T, net.roads); if (flags.west) WEST.dig(T, net.roads); P.forget();
    const before = Int16Array.from(T.heights), was = (x, z) => T.heightAt(x, z), plain = T.heightAt, land = L.dig(T, { flags, TOKYO: flags.tokyo ? TOKYO : null, WEST: flags.west ? WEST : null, net, decks: net.decks }); void was; void plain;
    return { flags, net, T, before, land, cut: L.cut(net, flags) };
}
const lineOf = r => Array.from({ length: r.n + 1 }, (_, i) => [r.x[i], r.z[i]]);
// Every other line on wheels, as it is drawn: the island's roads and bridges with the heights they were baked with, the cities'
// streets. { id, p: points, half, y(k): height at point k, or null (the browser gate `ride` measures the step there), group }
const downtown = planCity(() => 0);
function others(w) {
    const f = w.flags, out = [], decks = new Map(w.cut.decks.map(d => [d.id, d])), at = (M, s, q) => { const a = M.along(s, q); return [a.x, a.z]; };
    for (const r of w.cut.roads) { const d = decks.get(r.id), h = w.T.profiles.get(r.id); out.push({ id: r.id, p: r.pts, half: r.half, y: k => d ? d.y[k] : h ? h[k] + 0.042 : null, from: r.from, to: r.to }); }
    for (const [on, M, C, n] of [[f.tokyo, { along: tokyoAlong }, tokyoStreets, 'tokyo'], [f.west, { along: westAlong }, westStreets, 'west']]) if (on) for (const s of C) { const n2 = Math.ceil(s.len / 2), p = Array.from({ length: n2 + 1 }, (_, i) => at(M, s, i / n2 * s.len)), land = n === 'tokyo' ? TOKYO : WEST; out.push({ id: n + ' ' + s.id, p, half: s.half, y: k => land.floorAt(p[k][0], p[k][1]), group: n }); }
    if (f.cbd) { for (const s of downtown.streets) out.push({ id: 'downtown ' + s.id, p: [s.a, s.b], half: s.half, y: () => null, group: 'cbd' }); for (const r of downtown.roads) out.push({ id: 'downtown road ' + r.id, p: r.path.map(q => q.length ? q : [q.x, q.z]), half: 4, y: () => null, group: 'cbd' }); }
    return out;
}
// Nearest place of a line: distance, direction in degrees, height.
function place(o, x, z) { let b = null; for (let i = 1; i < o.p.length; i++) { const a = o.p[i - 1], u = o.p[i][0] - a[0], v = o.p[i][1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))), d = hyp(x - a[0] - t * u, z - a[1] - t * v); if (!b || d < b.d - 1e-9) { const ya = o.y(i - 1), yb = o.y(i); b = { d, dir: Math.atan2(v, u) * 180 / Math.PI, y: ya === null || yb === null ? null : ya + (yb - ya) * t, end: Math.min(hyp(x - o.p[0][0], z - o.p[0][1]), hyp(x - o.p.at(-1)[0], z - o.p.at(-1)[1])) }; } } return b; }
const bend = (a, b) => { const d = (((a - b) % 180) + 180) % 180; return Math.min(d, 180 - d); };
// An end of a forest road: its direction is that of the paving drawn there (its last piece), never the one it was asked for.
const endOf = (r, e) => { const i = e ? r.n : 0, k = e ? r.n - 1 : 1, s = e ? 1 : -1; return { x: r.x[i], z: r.z[i], y: r.y[i], dir: Math.atan2(s * (r.z[i] - r.z[k]), s * (r.x[i] - r.x[k])) * 180 / Math.PI, q: e ? r.len : 0 }; };
// What an end runs on into: centre lines within 30 cm, going on in the same direction, and one paving without a gap from 12 m
// before to 12 m behind (as far as the other line goes).
function partners(w, O, r, e) {
    const a = endOf(r, e), out = []; for (const o of O) { const g = place(o, a.x, a.z); if (!g || g.d > 0.3) continue; const l = e ? 1 : -1, u = l * Math.cos(a.dir * Math.PI / 180), v = l * Math.sin(a.dir * Math.PI / 180); let paved = 0; for (let k = 0.5; k <= 12; k += 0.5) { const x = a.x + u * k, z = a.z + v * k; if (place(o, x, z).d < o.half) paved = k; else break; } out.push({ id: o.id, gap: g.d, turn: bend(a.dir, g.dir), step: g.y === null ? null : a.y - g.y, paved, o }); }
    return out.sort((p, q) => p.turn - q.turn);
}

if (want('FO1')) {
    const a = world(ALL), A = [hash(a.land.H), hash(a.land.mask), hash(run(P.trees()).list), hash(a.T.heights)], b = world(ALL), B = [hash(b.land.H), hash(b.land.mask), hash(run(P.trees()).list), hash(b.T.heights)];
    const dir = new URL('../../js/world2/forest/', import.meta.url), have = readdirSync(dir).filter(f => f.endsWith('.js')).map(f => 'forest/' + f), listed = L.FILES.filter(f => f.startsWith('forest/')), source = have.map(f => readFileSync(new URL('../../js/world2/' + f, import.meta.url), 'utf8')).join('\n');
    const missing = have.filter(f => !listed.includes(f)), extra = listed.filter(f => !have.includes(f)), random = (source.match(/Math\.random|Date\.now/g) || []).length;
    gate('FO1', A.join() === B.join() && !missing.length && !extra.length && !random, { hashes: A, again: B, missing, extra, random });
}

if (want('FO2')) {
    // The old way of counting (roughly near, cities as one piece) only guards the rest of the island. The strict part is below it.
    const rows = [], bad = [], exits = []; for (let k = 0; k < 8; k++) {
        const flags = { cbd: !!(k & 1), tokyo: !!(k & 2), west: !!(k & 4) }, w = world(flags), O = others(w), net = w.land.net, who = name(flags);
        // Union of lines. Forest ends join what `partners` finds; forest roads join in a junction when each arm is paved from the
        // middle to its mouth and lies at the level of the junction. A road passing over another joins nothing.
        const ids = [...net.roads.map(r => 'forest ' + r.id), ...O.map(o => o.id)], up = new Map(ids.map(i => [i, i])), top = i => { while (up.get(i) !== i) i = up.get(i); return i; }, join = (a, b) => up.set(top(a), top(b));
        for (const j of net.junctions) for (const a of j.arms) { let ok = Math.abs(L.heightOn(a.r, a.q0) - j.y) < 0.05; for (let u = 0; u <= a.mouth; u += 0.5) { const p = j.at(a, u); if (!N.paved(j, p[0], p[1]) || Math.abs(L.heightOn(a.r, a.q0 + a.s * u) - j.y) > 0.05) ok = false; } if (ok) join('forest ' + a.r.id, 'forest ' + j.arms[0].r.id); else bad.push([who, 'arm of a junction', j.id, a.r.id]); }
        const found = []; for (const r of net.roads) for (const e of [0, 1]) { const a = endOf(r, e), mid = net.junctions.some(j => hyp(j.x - a.x, j.z - a.z) < 0.5), P = partners(w, O, r, e).filter(p => p.paved >= 11 && p.turn < 5); if (P.length) { join('forest ' + r.id, P[0].id); found.push([r.id, P[0].id]); exits.push(P[0].id); } else if (!mid && !(r.id === 'highway' && !e && !flags.cbd)) bad.push([who, 'an end without a road', r.id, e]); }
        // The island beyond, as its own data has it: roads that share a town or interchange, pieces of one road end to end.
        const nodes = new Map(), hub = (n, o) => nodes.has(n) ? join(o.id, nodes.get(n)) : nodes.set(n, o.id); for (const o of O) if (!o.group) { if (o.from) hub(o.from, o); if (o.to) hub(o.to, o); }
        for (const o of O) for (const q of O) if (o !== q && (!o.group || o.group !== q.group || o.id < q.id)) for (const p of [o.p[0], o.p.at(-1)]) if (Math.abs(p[0] - q.p[0][0]) < 1200 && Math.abs(p[1] - q.p[0][1]) < 1200 && place(q, p[0], p[1]).d < (o.group && q.group ? q.half : 1)) { join(o.id, q.id); break; }
        // Every road the forest meets, from every other one.
        const E = [...new Set(found.map(f => f[1]))], apart = E.filter(i => top(i) !== top('forest highway')); if (apart.length) bad.push([who, 'cut off', apart]);
        const lost = net.roads.filter(r => top('forest ' + r.id) !== top('forest highway')).map(r => r.id); if (lost.length) bad.push([who, 'forest road alone', lost]);
        // What met here before still does: the ends of today's roads at the edge of the forest.
        const stays = [['I12–I15#159'], ['Riverside–I15#55'], [flags.west ? 'west north' : 'Farmgate–Solar Fields#11'], [flags.west ? 'west solar' : 'Midvale–Solar Fields#0'], [flags.west ? 'west midvale' : 'Midvale–I12#0'], [flags.tokyo ? 'tokyo sol' : 'Sol Village–East Gate#0'], ...(flags.tokyo ? [['tokyo eastgate']] : []), ...(flags.cbd ? [['downtown z6-9'], ['downtown road east']] : [])].map(q => q[0]);
        const not = stays.filter(i => !E.includes(i)); if (not.length) bad.push([who, 'not joined any more', not]); rows.push([who, 'roads met', E.length, 'of', stays.length, 'all reach each other', !apart.length]);
    }
    gate('FO2', !bad.length, { cities: rows, 'without downtown': 'the highway begins at (391.1, -172.3), where the freeway of today begins and no other road is (the spec keeps it)', bad: few(bad) });
}

const CLIMB = { highway: 0.08, forest: 0.12 }, BENDS = { highway: 120, forest: 18 };
if (want('FO3')) for (const flags of [NONE, { ...NONE, cbd: true }, { ...NONE, tokyo: true }, { ...NONE, west: true }, ALL]) {
    const w = world(flags), O = others(w), rows = [], joins = [], bad = []; for (const r of w.land.net.roads) {
        let g = 0, R = 1e9; for (let i = 1; i <= r.n; i++) g = Math.max(g, Math.abs(r.y[i] - r.y[i - 1]) / r.d); for (let i = 3; i < r.n - 2; i++) { const a = Math.atan2(r.x[i] - r.x[i - 3], r.z[i] - r.z[i - 3]), b = Math.atan2(r.x[i + 3] - r.x[i], r.z[i + 3] - r.z[i]), d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); R = Math.min(R, 3 * r.d / Math.max(d, 1e-6)); }
        rows.push([r.id, Math.round(r.len), 'm grade %', r2(100 * g), 'radius', Math.round(Math.min(R, 9999))]); if (g > CLIMB[r.cls] + 1e-3 || R < BENDS[r.cls]) bad.push(rows.at(-1));
        // Ends: what the older road or street has there.
        for (const e of [0, 1]) { const o = e ? r.to : r.from; if (!o?.join) continue; const p = partners(w, O, r, e)[0]; if (!p) { if (r.id !== 'highway' || e || flags.cbd) bad.push([r.id, e, 'nothing there']); continue; }
            joins.push([r.id, p.id, 'gap', r3(p.gap), 'turn', r2(p.turn), 'step', p.step === null ? 'see ride' : r3(p.step), 'paved on for', p.paved]); if (p.gap > 0.05 || p.turn > 5 || p.paved < 11 || p.step !== null && Math.abs(p.step) > 0.05) bad.push(joins.at(-1)); }
        // Roads that go through a junction as one: the same paving line on both sides.
        for (const j of w.land.net.junctions) for (const a of j.arms) if (a.pair && a.r === r && a.r.i < a.pair.r.i) { const t = bend(endOf(a.r, a.q0 > 3 ? 1 : 0).dir, endOf(a.pair.r, a.pair.q0 > 3 ? 1 : 0).dir); joins.push([r.id, a.pair.r.id, 'through', j.id, 'turn', r2(t)]); if (t > 5) bad.push(joins.at(-1)); }
    }
    const h = w.land.net.byId.highway, tops = [], q = h.wave; for (let i = 2; i < h.n - 1; i++) if ((h.y[i] - h.y[i - 1]) * (h.y[i + 1] - h.y[i]) <= 0 && h.y[i] !== h.y[i - 1]) tops.push([Math.round(i * h.d), r2(h.y[i])]); void q;
    const moved = []; { const ref = JSON.parse(readFileSync(new URL('../../specs/T-045-ref/plan.json', import.meta.url), 'utf8')); const list = ref.roads ? (Array.isArray(ref.roads) ? ref.roads : Object.entries(ref.roads).map(([id, v]) => ({ id, ...v }))) : []; for (const o of list) { const pts = o.pts || o.p || o.points; if (!pts) continue; for (const p of pts) { let d = 1e9; for (const r of w.land.net.roads) d = Math.min(d, N.nearest(r, p[0], p[1]).d); if (d > 15) moved.push([o.id || o.name, p, Math.round(d)]); } } }
    gate('FO3 ' + name(flags), !bad.length, { roads: rows, joins, 'highway, turning points of its height': tops, 'points of the plan more than 15 m from any road (reported)': moved, bad: few(bad) });
}

if (['FO4', 'FO5', 'FO6'].some(want)) for (const flags of [NONE, ALL]) {
    const w = world(flags), O = P.furniture(), T8 = P.TREE, streets = w.cut.roads.map(r => ({ half: r.half, pts: r.pts })), R = run(P.trees({ others: streets, links: [] })), T = R.list, n = T.length / T8;
    const inPaving = (x, z, m) => { for (const r of N.near(w.land.net, x, z)) if (r.d < N.halfAt(r.r, r.q) + m) return true; return w.land.net.junctions.some(j => N.paved(j, x, z)); };
    if (want('FO4')) {
        const bad = [], check = (k, x, z, m, see = true) => { if (inPaving(x, z, m)) bad.push([k, 'on the road', Math.round(x), Math.round(z)]); else if (see && P.inSight(x, z)) bad.push([k, 'in sight', Math.round(x), Math.round(z)]); };
        for (let i = 0; i < n; i++) check('tree', T[i * T8], T[i * T8 + 2], VERGE + 0.6); for (const b of O.boards) for (const s of [-1, 1]) check('board', b.x + b.tz * s * 1.6, b.z - b.tx * s * 1.6, VERGE); for (const k of ['lamps', 'km', 'chevrons', 'posts']) for (const b of O[k]) check(k, b.x, b.z, VERGE);
        for (const l of O.rails) for (let q = l.a; q <= l.b; q += 2) { const a = N.along(l.r, q), o = l.s * (N.halfAt(l.r, q) + VERGE + 0.35); check('rail', a.x + a.nx * o, a.z + a.nz * o, VERGE - 0.1); }
        let small = 0; for (let id = 0; id < P.PW * Math.ceil((L.BOX[3] - L.BOX[1]) / P.PATCH); id += 5) { const u = P.under(id, 1, streets); for (let i = 0; i < u.length; i += T8) { small++; const tall = /sapling|bush|rock|log|stump|fern/.test(M.LOW[u[i + 7]]); check(M.LOW[u[i + 7]], u[i], u[i + 2], VERGE, tall); } }
        // Street lamps: how much of the roads they light, and the longest dark stretch (metres), without the bridges.
        let lit = 0, all = 0, dark = [0]; for (const r of w.land.net.roads) { let run = 0; for (let q = 4; q < r.len - 4; q += 4) { if (r.span && q > r.span.a - 12 && q < r.span.b + 12) { run = 0; continue; } const p = N.along(r, q), on = P.lampLight(p.x, p.z) > 0.05; all++; if (on) { lit++; run = 0; } else { run += 4; if (run > dark[0]) dark = [run, r.id, Math.round(p.x), Math.round(p.z)]; } } }
        gate('FO4 ' + name(flags), !bad.length && n > 15000 && small > 2000 && lit / all > 0.8 && dark[0] <= 80, { roadsLit: r3(lit / all), longestDark: dark, trees: n, plantsLookedAt: small, boards: O.boards.length, lamps: O.lamps.length, kilometres: O.km.length, chevrons: O.chevrons.length, posts: O.posts.length, bad: few(bad) });
    }
    if (want('FO5')) {
        const kinds = {}, grid = new Map(), key = (x, z) => Math.floor(x / 8) * 4096 + Math.floor(z / 8); let lo = 9, hi = 0, lean = 0, float = 0, deep = 0, twins = 0; for (let i = 0; i < n; i++) { const k = i * T8, v = T[k + 7], s = M.VARIANTS[v][0]; (kinds[s] ||= [0, new Set()])[0]++; kinds[s][1].add(v); lo = Math.min(lo, T[k + 3]); hi = Math.max(hi, T[k + 3]); lean = Math.max(lean, T[k + 5]); let g = 1e9, top = -1e9; for (const [a, b] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) { const y = P.foot(T[k] + a, T[k + 2] + b); g = Math.min(g, y); top = Math.max(top, y); } if (T[k + 1] > g + 0.03) float++; if (T[k + 1] < top - 1.2) deep++; const c = key(T[k], T[k + 2]); (grid.get(c) || grid.set(c, []).get(c)).push(i); }
        for (let i = 0; i < n; i++) { const x = T[i * T8], z = T[i * T8 + 2]; let b = 1e9, w2 = -1; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const o of grid.get(key(x + a * 8, z + c * 8)) || []) { const d = hyp(T[o * T8] - x, T[o * T8 + 2] - z); if (o !== i && d < b) { b = d; w2 = o; } } if (w2 >= 0 && T[w2 * T8 + 7] === T[i * T8 + 7]) twins++; }
        // The wood beside the roads: rays from the edge outwards meet a crown within 40 m; the first trees do not stand in a line.
        let rays = 0, closed = 0; const edge = []; for (const r of w.land.net.roads) for (let q = 20; q < r.len - 20; q += 12) for (const s of [-1, 1]) { const a = N.along(r, q), h = N.halfAt(r, q) + VERGE, X = a.x + a.nx * s * h, Z = a.z + a.nz * s * h; if (L.cityAt(X, Z) < 70 || L.toShore(X, Z) < 60 || !N.inRing(REGION, X, Z) || w.land.net.junctions.some(j => hyp(j.x - X, j.z - Z) < 75) || L.maskAt(a.x + a.nx * s * (h + 45), a.z + a.nz * s * (h + 45)) < 4 || N.near(w.land.net, a.x + a.nx * s * (h + 30), a.z + a.nz * s * (h + 30)).some(o => o.r !== r)) continue; rays++; let first = 99, hit = 0; for (let u = 0; u <= 44; u += 4) for (const o of grid.get(key(X + a.nx * s * u, Z + a.nz * s * u)) || []) { const dx = T[o * T8] - X, dz = T[o * T8 + 2] - Z, along = Math.abs(dx * a.tx + dz * a.tz), off = (dx * a.nx + dz * a.nz) * s; if (along < 3.4 && off > 0 && off < 42) { hit++; first = Math.min(first, off); } } if (hit >= 1) closed++; if (first < 99) edge.push(first); }
        const mean = edge.reduce((a, b) => a + b, 0) / edge.length, sd = Math.sqrt(edge.reduce((a, b) => a + (b - mean) ** 2, 0) / edge.length), tris = form => Math.max(...M.VARIANTS.map((_, i) => M.model(i, form).n * 2)), counts = [tris(0), Math.max(...M.VARIANTS.map((_, i) => M.model(i, 1, M.boxOf(M.model(i, 0))).n * 2)), 2];
        const kindsOut = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, [v[0], v[1].size]])), enough = Object.entries(kinds).every(([k, v]) => v[1].size >= (/aspen|birch/.test(k) ? 2 : 3));
        gate('FO5 ' + name(flags), enough && Object.keys(kinds).length === 6 && lo >= 0.74 && hi <= 1.26 && lean <= 0.0525 && !float && !deep && twins / n < 0.02 && closed / rays > 0.97 && sd > 1.5 && counts[0] <= 2500 && counts[1] <= 300, { 'kinds: trees, shapes': kindsOut, sizes: [r2(lo), r2(hi)], leanDegrees: r2(lean * 57.3), float, deep, nearestIsATwin: r3(twins / n), 'closed within 42 m of the verge': [closed, rays], 'first tree from the verge, mean and spread': [r2(mean), r2(sd)], 'triangles near, middle, far': counts });
    }
    if (want('FO6')) {
        const bad = [], arms = []; for (const j of w.land.net.junctions) for (const a of j.arms) { const near = O.boards.filter(b => b.j === j.id && b.rows && N.nearest(a.r, b.x, b.z).d < 25 && (N.nearest(a.r, b.x, b.z).q - a.q0) * a.s > 0); const at = near.filter(b => b.n === 1).map(b => b.u), far = near.filter(b => b.n === 0).map(b => b.u), o = P.next(j, a); arms.push([j.id, a.r.id, 'before', far[0] ?? '-', 'at', at[0] ?? '-']); if (!at.length && a.len > 62 && (!o || o[1] > 110)) bad.push(arms.at(-1)); if (!far.length && a.len > 170 && (!o || o[1] > 210)) bad.push(arms.at(-1)); }
        for (const b of O.boards) if (b.rows) for (const q of b.rows) if (!PLACES[q.p]?.[0] || !PLACES[q.p]?.[1]) bad.push(['no name', q.p]);
        // Independently count both approaches at every break in the 11 m chevron sequence.
        let approaches = 0;
        for (const [i, b] of O.chevrons.entries()) for (const dir of [1, -1]) {
            const prev = O.chevrons[i - dir];
            if (prev?.r === b.r && prev.s === b.s && (b.q - prev.q) * dir === 11) continue;
            approaches++;
            const matches = a => a.r === b.r && a.start === b.q && a.dir === dir;
            const placed = O.curves.filter(matches), skipped = O.skipped.filter(matches);
            if (placed.length + skipped.length !== 1 || skipped.some(a => !a.reason?.trim())) bad.push(['coverage', b.r.id, b.q, dir]);
        }
        if (approaches !== O.curves.length + O.skipped.length || !O.curves.length) bad.push(['warning count', approaches]);
        for (const b of O.curves) {
            const { r, q, dir, start } = b, p = N.along(r, q), lead = (start - q) * dir;
            const a = N.along(r, start - 6), c = N.along(r, start + 6);
            if (b.right !== ((a.tx * c.tz - a.tz * c.tx) * dir > 0)) bad.push(['wrong bend', r.id, start, dir]);
            if (lead < 60 || lead > 90 || (b.tx * p.tx + b.tz * p.tz) * dir < 0.99 ||
                ((b.x - p.x) * p.nx + (b.z - p.z) * p.nz) * dir <= 0) bad.push(['approach', r.id, q, dir]);
            for (const u of [-0.7, 0, 0.7]) {
                const x = b.x + u * p.nx, z = b.z + u * p.nz;
                if (inPaving(x, z, VERGE) || P.offRoad(x, z)[0] <= 0 || P.inSight(x, z)) bad.push(['warning clearance', r.id, q, u]);
            }
            if (O.boards.some(o => hyp(o.x - b.x, o.z - b.z) < 3)) bad.push(['overlap', r.id, q]);
        }
        const skipped = O.skipped.map(b => [b.r.id, b.start, b.dir, b.reason]);
        // Rails: metres of road beside a fall of more than 3 m within 20 m that have none, outside mouths, sight and cities.
        let need = 0, open = 0; const where = []; for (const r of w.land.net.roads) for (const s of [-1, 1]) for (let q = 10; q < r.len - 10; q += 4) { const a = N.along(r, q), h = N.halfAt(r, q), y = L.heightOn(r, q); let fall = 0; for (let e = VERGE + 1; e <= 20; e += 2) { const x = a.x + a.nx * s * (h + e), z = a.z + a.nz * s * (h + e); if (L.maskAt(x, z) < 1 || N.near(w.land.net, x, z).some(o => o.r !== r && o.d < N.halfAt(o.r, o.q) + VERGE)) break; fall = Math.max(fall, y - L.groundAt(x, z)); } if (fall < 3.15) continue; const e = h + VERGE + 0.35, x = a.x + a.nx * s * e, z = a.z + a.nz * s * e; if (P.inSight(x, z) || L.cityAt(x, z) < 6 || w.land.net.junctions.some(j => j.arms.some(b => b.r === r && Math.abs(q - b.q0) < b.mouth + 5)) || r.span && q > r.span.a - 2 && q < r.span.b + 2) continue; need += 4; if (!O.rails.some(l => l.r === r && l.s === s && q > l.a - 5 && q < l.b + 5)) { open += 4; where.push([r.id, s, q]); } }
        gate('FO6 ' + name(flags), !bad.length && open <= 12 && O.km.length > 4 && O.chevrons.length > 12, { approaches, warnings: O.curves.length, skipped, arms, entries: O.boards.filter(b => b.entry).map(b => b.entry), 'rails: metres needed, without': [need, open], where: few(where), kilometres: O.km.length, chevrons: O.chevrons.length, bad: few(bad) });
    }
}

if (want('FO7')) for (const flags of [NONE, ALL]) {
    const w = world(flags), I = w.T.GRID, box = L.BOX; let changed = 0, city = 0, far = 0; for (let j = 0; j < I.nz; j++) for (let i = 0; i < I.nx; i++) { const k = j * I.nx + i; if (w.before[k] === w.T.heights[k]) continue; changed++; const x = I.x0 + i * 4, z = I.z0 + j * 4; if (x < box[0] || x > box[2] || z < box[1] || z > box[3]) far++; else if (L.cityAt(x, z) <= 0) city++; }
    const same = w.cut.roads.every(r => { const o = w.net.roads.find(q => q.id === r.id); return o === r || r.pts.every((p, i) => p === o.pts[i]); }), outside = w.net.roads.filter(r => !w.cut.roads.some(q => q.id === r.id)).map(r => r.id).filter(id => !GONE.includes(id) && !/^(Midvale|Sol Village)/.test(id));
    let steep = 0; const H = w.land.H, G = L.G; for (let j = 0; j < G.nz; j++) for (let i = 1; i < G.nx; i++) if (w.land.mask[j * G.nx + i] > 0 && w.land.mask[j * G.nx + i - 1] <= 0) steep = Math.max(steep, Math.abs(H[j * G.nx + i] - H[j * G.nx + i - 1]) / 4);
    let top = -9; for (let x = SUMMIT.x - 90; x < SUMMIT.x + 90; x += 4) for (let z = SUMMIT.z - 90; z < SUMMIT.z + 90; z += 4) top = Math.max(top, L.groundAt(x, z));
    gate('FO7 ' + name(flags), !far && !city && same && !outside.length && top > 45, { changedNodes: changed, outsideTheBox: far, inACity: city, otherRoadsAsBefore: same, removedOthers: outside, summit: r2(top), 'steepest step at the edge (rise per metre)': r2(steep) });
}

if (want('FO8')) {
    const w = world(NONE), sea = { waterAt: (x, z) => null }; L.joinWater(sea); const bad = []; let wet = 0, dry = 0, depth = 0; for (let x = LAKE.x - 200; x < LAKE.x + 200; x += 5) for (let z = LAKE.z - 120; z < LAKE.z + 120; z += 5) { const q = sea.waterAt(x, z), s = L.toShore(x, z); if (q) { wet++; depth = Math.max(depth, q.depth); if (q.level !== LAKE.level) bad.push(['level', x, z]); if (s > 6) bad.push(['too far', x, z]); } else { dry++; if (s < -4 && L.damAt(x, z) === null) bad.push(['no water', x, z]); } }
    // The banks hold the water: from any point of the shore outwards the ground or the dam stands above it.
    let low = 99; for (let a = 0; a < 360; a += 2) { const [x, z] = L.shoreAt(a * Math.PI / 180), l = hyp(x - LAKE.x, z - LAKE.z), ux = (x - LAKE.x) / l, uz = (z - LAKE.z) / l; let top = -9; for (let u = 0; u < 26; u += 1) top = Math.max(top, L.damAt(x + ux * u, z + uz * u) ?? L.groundAt(x + ux * u, z + uz * u)); low = Math.min(low, top - LAKE.level); if (top < LAKE.level + 0.3) bad.push(['leak', a, r2(top)]); }
    let road = 1e9, shore = 1e9; for (const r of w.land.net.roads) for (let i = 0; i <= r.n; i++) { shore = Math.min(shore, L.toShore(r.x[i], r.z[i]) - r.half); for (const [x, z] of L.damLine(30)) road = Math.min(road, hyp(x - r.x[i], z - r.z[i]) - r.half - DAM.half); }
    gate('FO8', !bad.length && wet > 1000 && depth > 6 && road > 2 && shore > 2, { wet, dry, deepest: r2(depth), 'lowest rim over the water': r2(low), 'paving to the dam': r2(road), 'paving to the water': r2(shore), bad: few(bad) });
}
console.log(out.every(Boolean) ? 'ALL PASS' : 'FAILED ' + out.filter(v => !v).length); process.exit(out.every(Boolean) ? 0 : 1);
