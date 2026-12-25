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

if (want('FO1')) {
    const a = world(ALL), A = [hash(a.land.H), hash(a.land.mask), hash(run(P.trees()).list), hash(a.T.heights)], b = world(ALL), B = [hash(b.land.H), hash(b.land.mask), hash(run(P.trees()).list), hash(b.T.heights)];
    const dir = new URL('../../js/world2/forest/', import.meta.url), have = readdirSync(dir).filter(f => f.endsWith('.js')).map(f => 'forest/' + f), listed = L.FILES.filter(f => f.startsWith('forest/')), source = have.map(f => readFileSync(new URL('../../js/world2/' + f, import.meta.url), 'utf8')).join('\n');
    const missing = have.filter(f => !listed.includes(f)), extra = listed.filter(f => !have.includes(f)), random = (source.match(/Math\.random|Date\.now/g) || []).length;
    gate('FO1', A.join() === B.join() && !missing.length && !extra.length && !random, { hashes: A, again: B, missing, extra, random });
}

if (want('FO2')) {
    const rows = [], bad = []; for (let k = 0; k < 8; k++) {
        const flags = { cbd: !!(k & 1), tokyo: !!(k & 2), west: !!(k & 4) }, base = cityNet(flags), cut = L.cut(base, flags), net = N.build(flags);
        const count = (roads, decks) => { // ends that touch nothing, and the number of separate pieces; a city holds its streets together
            const near = (p, r, m) => { for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], u = r.p[i][0] - a[0], v = r.p[i][1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1))); if (hyp(p[0] - a[0] - t * u, p[1] - a[1] - t * v) < m) return true; } return false; };
            const R = roads.map(r => ({ id: r.id, p: r.pts || lineOf(r), h: r.half })), up = R.map((_, i) => i), top = i => { while (up[i] !== i) i = up[i]; return i; }, dead = []; let city = {};
            const inCity = p => flags.tokyo && p[1] < -250 && (TOKYO.inside(p[0], p[1]) || tokyoStreets.some(s => s.k === 'link' && Array.from({ length: Math.ceil(s.len / 6) + 1 }, (_, i) => Math.min(s.len, i * 6)).some(q => { const a = tokyoAlong(s, q); return hyp(a.x - p[0], a.z - p[1]) < 14; }))) ? 'tokyo' : flags.west && p[1] > 0 && (WEST.depthIn(p[0], p[1]) > 0 || westStreets.some(s => s.k === 'link' && Array.from({ length: Math.ceil(s.len / 6) + 1 }, (_, i) => Math.min(s.len, i * 6)).some(q => { const a = westAlong(s, q); return hyp(a.x - p[0], a.z - p[1]) < 14; }))) ? 'west' : flags.cbd && hyp(p[0], p[1]) < 640 && p[0] < 505 && p[0] > -560 ? 'cbd' : null;
            R.forEach((r, i) => { for (const p of [r.p[0], r.p.at(-1)]) { let on = false; R.forEach((o, j) => { if (i !== j && near(p, o, Math.max(o.h || 6, 6) + 14)) { on = true; up[top(i)] = top(j); } }); for (const d of decks) if (d.pts && [d.pts[0], d.pts.at(-1)].some(q => hyp(q[0] - p[0], q[1] - p[1]) < 30)) on = true; const c = inCity(p); if (c) { on = true; if (city[c] === undefined) city[c] = i; else up[top(i)] = top(city[c]); } if (!on) dead.push([r.id, p.map(Math.round)]); } });
            return { dead, pieces: new Set(R.map((_, i) => top(i))).size };
        };
        const a = count(base.roads, base.decks), b = count([...cut.roads, ...net.roads], cut.decks), known = new Set(a.dead.map(d => d[1].join())), fresh = b.dead.filter(d => !known.has(d[1].join())); rows.push([name(flags), 'dead ends', a.dead.length, b.dead.length, 'pieces', a.pieces, b.pieces]);
        const start = d => d[0] === 'highway' && !flags.cbd;      // today's start of the freeway, where downtown is off
        if (fresh.some(d => !start(d)) || b.pieces > a.pieces) bad.push([name(flags), fresh, b.pieces]);
    }
    gate('FO2', !bad.length, { 'cities: before, with the forest': rows, bad: few(bad) });
}

const CLIMB = { highway: 0.08, forest: 0.12 }, BENDS = { highway: 120, forest: 18 };
if (want('FO3')) for (const flags of [NONE, ALL]) {
    const w = world(flags), rows = [], joins = [], bad = []; for (const r of w.land.net.roads) {
        let g = 0, R = 1e9; for (let i = 1; i <= r.n; i++) g = Math.max(g, Math.abs(r.y[i] - r.y[i - 1]) / r.d); for (let i = 3; i < r.n - 2; i++) { const a = Math.atan2(r.x[i] - r.x[i - 3], r.z[i] - r.z[i - 3]), b = Math.atan2(r.x[i + 3] - r.x[i], r.z[i + 3] - r.z[i]), d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); R = Math.min(R, 3 * r.d / Math.max(d, 1e-6)); }
        rows.push([r.id, Math.round(r.len), 'm grade %', r2(100 * g), 'radius', Math.round(Math.min(R, 9999))]); if (g > CLIMB[r.cls] + 1e-3 || R < BENDS[r.cls]) bad.push(rows.at(-1));
        // Ends: what the older road or street has there.
        for (const e of [0, 1]) { const o = e ? r.to : r.from; if (!o?.join) continue; const i = e ? r.n : 0, x = r.x[i], z = r.z[i], tx = r.tx[i], tz = r.tz[i], old = w.net.roads.find(q => q.id === o.join) || ROADS2.find(q => q.id === o.join); let gap = 0, turn = 0, step = null;
            if (old) { let k = 0; old.pts.forEach((p, n) => { if (hyp(p[0] - x, p[1] - z) < hyp(old.pts[k][0] - x, old.pts[k][1] - z)) k = n; }); gap = hyp(old.pts[k][0] - x, old.pts[k][1] - z); const a = old.pts[Math.max(0, k - 1)], b = old.pts[Math.min(old.pts.length - 1, k + 1)], l = hyp(b[0] - a[0], b[1] - a[1]); turn = Math.acos(Math.min(1, Math.abs((b[0] - a[0]) * tx + (b[1] - a[1]) * tz) / l)) * 180 / Math.PI; const p = w.T.profiles.get(old.id); if (p) step = r.y[i] - p[k] - 0.042; }
            const deck = DECKS.find(d => d.id === o.join); if (deck) step = r.y[i] - deck.y[0];
            joins.push([r.id, o.join, 'gap', r3(gap), 'turn', r2(turn), 'step', step === null ? 'city' : r3(step)]); if (gap > 0.05 || turn > 5 || step !== null && Math.abs(step) > 0.05) bad.push(joins.at(-1)); }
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
        gate('FO4 ' + name(flags), !bad.length && n > 15000 && small > 2000, { trees: n, plantsLookedAt: small, boards: O.boards.length, lamps: O.lamps.length, kilometres: O.km.length, chevrons: O.chevrons.length, posts: O.posts.length, bad: few(bad) });
    }
    if (want('FO5')) {
        const kinds = {}, grid = new Map(), key = (x, z) => Math.floor(x / 8) * 4096 + Math.floor(z / 8); let lo = 9, hi = 0, lean = 0, float = 0, deep = 0, twins = 0; for (let i = 0; i < n; i++) { const k = i * T8, v = T[k + 7], s = M.VARIANTS[v][0]; (kinds[s] ||= [0, new Set()])[0]++; kinds[s][1].add(v); lo = Math.min(lo, T[k + 3]); hi = Math.max(hi, T[k + 3]); lean = Math.max(lean, T[k + 5]); let g = 1e9, top = -1e9; for (const [a, b] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) { const y = P.foot(T[k] + a, T[k + 2] + b); g = Math.min(g, y); top = Math.max(top, y); } if (T[k + 1] > g + 0.03) float++; if (T[k + 1] < top - 1.2) deep++; const c = key(T[k], T[k + 2]); (grid.get(c) || grid.set(c, []).get(c)).push(i); }
        for (let i = 0; i < n; i++) { const x = T[i * T8], z = T[i * T8 + 2]; let b = 1e9, w2 = -1; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const o of grid.get(key(x + a * 8, z + c * 8)) || []) { const d = hyp(T[o * T8] - x, T[o * T8 + 2] - z); if (o !== i && d < b) { b = d; w2 = o; } } if (w2 >= 0 && T[w2 * T8 + 7] === T[i * T8 + 7]) twins++; }
        // The wood beside the roads: rays from the edge outwards meet a crown within 40 m; the first trees do not stand in a line.
        let rays = 0, closed = 0; const edge = []; for (const r of w.land.net.roads) for (let q = 20; q < r.len - 20; q += 12) for (const s of [-1, 1]) { const a = N.along(r, q), h = N.halfAt(r, q) + VERGE, X = a.x + a.nx * s * h, Z = a.z + a.nz * s * h; if (L.cityAt(X, Z) < 70 || L.toShore(X, Z) < 60 || !N.inRing(REGION, X, Z) || w.land.net.junctions.some(j => hyp(j.x - X, j.z - Z) < 75) || L.maskAt(a.x + a.nx * s * (h + 45), a.z + a.nz * s * (h + 45)) < 4 || N.near(w.land.net, a.x + a.nx * s * (h + 30), a.z + a.nz * s * (h + 30)).some(o => o.r !== r)) continue; rays++; let first = 99, hit = 0; for (let u = 0; u <= 44; u += 4) for (const o of grid.get(key(X + a.nx * s * u, Z + a.nz * s * u)) || []) { const dx = T[o * T8] - X, dz = T[o * T8 + 2] - Z, along = Math.abs(dx * a.tx + dz * a.tz), off = (dx * a.nx + dz * a.nz) * s; if (along < 3.4 && off > 0 && off < 42) { hit++; first = Math.min(first, off); } } if (hit >= 1) closed++; if (first < 99) edge.push(first); }
        const mean = edge.reduce((a, b) => a + b, 0) / edge.length, sd = Math.sqrt(edge.reduce((a, b) => a + (b - mean) ** 2, 0) / edge.length), tris = form => Math.max(...M.VARIANTS.map((_, i) => M.model(i, form).n * 2)), counts = [tris(0), Math.max(...M.VARIANTS.map((_, i) => M.model(i, 1, M.boxOf(M.model(i, 0))).n * 2)), 2];
        const kindsOut = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, [v[0], v[1].size]])), enough = Object.entries(kinds).every(([k, v]) => v[1].size >= (/aspen|birch/.test(k) ? 2 : 3));
        gate('FO5 ' + name(flags), enough && Object.keys(kinds).length >= 5 && lo >= 0.74 && hi <= 1.26 && lean <= 0.0525 && !float && !deep && twins / n < 0.02 && closed / rays > 0.97 && sd > 1.5 && counts[0] <= 2500 && counts[1] <= 300, { 'kinds: trees, shapes': kindsOut, sizes: [r2(lo), r2(hi)], leanDegrees: r2(lean * 57.3), float, deep, nearestIsATwin: r3(twins / n), 'closed within 42 m of the verge': [closed, rays], 'first tree from the verge, mean and spread': [r2(mean), r2(sd)], 'triangles near, middle, far': counts });
    }
    if (want('FO6')) {
        const bad = [], arms = []; for (const j of w.land.net.junctions) for (const a of j.arms) { const near = O.boards.filter(b => b.j === j.id && b.rows && N.nearest(a.r, b.x, b.z).d < 25 && (N.nearest(a.r, b.x, b.z).q - a.q0) * a.s > 0); const at = near.filter(b => b.n === 1).map(b => b.u), far = near.filter(b => b.n === 0).map(b => b.u), o = P.next(j, a); arms.push([j.id, a.r.id, 'before', far[0] ?? '-', 'at', at[0] ?? '-']); if (!at.length && a.len > 62 && (!o || o[1] > 110)) bad.push(arms.at(-1)); if (!far.length && a.len > 170 && (!o || o[1] > 210)) bad.push(arms.at(-1)); }
        for (const b of O.boards) if (b.rows) for (const q of b.rows) if (!PLACES[q.p]?.[0] || !PLACES[q.p]?.[1]) bad.push(['no name', q.p]);
        // Rails: metres of road beside a fall of more than 3 m within 20 m that have none, outside mouths, sight and cities.
        let need = 0, open = 0; const where = []; for (const r of w.land.net.roads) for (const s of [-1, 1]) for (let q = 10; q < r.len - 10; q += 4) { const a = N.along(r, q), h = N.halfAt(r, q), y = L.heightOn(r, q); let fall = 0; for (let e = VERGE + 1; e <= 20; e += 2) { const x = a.x + a.nx * s * (h + e), z = a.z + a.nz * s * (h + e); if (L.maskAt(x, z) < 1 || N.near(w.land.net, x, z).some(o => o.r !== r && o.d < N.halfAt(o.r, o.q) + VERGE)) break; fall = Math.max(fall, y - L.groundAt(x, z)); } if (fall < 3.15) continue; const e = h + VERGE + 0.35, x = a.x + a.nx * s * e, z = a.z + a.nz * s * e; if (P.inSight(x, z) || L.cityAt(x, z) < 6 || w.land.net.junctions.some(j => j.arms.some(b => b.r === r && Math.abs(q - b.q0) < b.mouth + 5)) || r.span && q > r.span.a - 2 && q < r.span.b + 2) continue; need += 4; if (!O.rails.some(l => l.r === r && l.s === s && q > l.a - 5 && q < l.b + 5)) { open += 4; where.push([r.id, s, q]); } }
        gate('FO6 ' + name(flags), !bad.length && open <= 12 && O.km.length > 4 && O.chevrons.length > 12, { arms, entries: O.boards.filter(b => b.entry).map(b => b.entry), 'rails: metres needed, without': [need, open], where: few(where), kilometres: O.km.length, chevrons: O.chevrons.length, bad: few(bad) });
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
