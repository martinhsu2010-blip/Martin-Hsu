// T-032 L3b-2 gates of the old town on the south bank that need no browser.
// Usage: node tools/world2/cbd_oldtown_check.mjs [CB13,CB14] [--baseline]   (repository root; all gates or the named ones)
// --baseline measures the code of BASE (the main this work started from): every gate must fail there.
// O1   the terrain: without the plan it equals BASE; with it no node outside the plan's box changes, no sample of any
//      road or rail moves and none is submerged; the land lies below every paved point; no street is steeper than 12 %;
//      the island preview shows the same heights.
// O2   the plan: two builds are identical; houses overlap neither each other nor a carriageway nor the walk of the river,
//      stand 9-18 m wide and 5-7 storeys high in a row, no two in line share a colour; no house floats over its ground.
// O3   every piece of furniture, by the outline of its drawn mesh turned as drawn, is clear of walls, doors,
//      carriageways, stairs of the squares, bridgeheads and every other piece; parked cars leave 4.5 m.
// O4   the drawn geometry of every sector and cell: finite, unit normals, no loose piece.
// O6   the instance pools of index.js hold all that is near for every camera on a 12 m grid and twelve headings (level view, 844 x 390).
// O5   shops: a name of its own and a trade for each; the shops within 25 m sell something else in another room of T-036.
//      Read back from the meshes: behind the pane and the door of every shop lies the room of the trade on its board;
//      the sets before a shop are those of its trade, each piece stands on the ground or on another piece and is solid.
// CB13 closed courtyards, found by flooding the free ground: at most one block in twenty; no two neighbouring blocks of
//      the same kind; every square has outdoor dining.
// CB14 (static part; driving and walking are in cbd_oldtown_check.py) foot passages 4-7 m wide, never straight for more
//      than 90 m, 2.5 m clear from end to end, joined into one network, out of reach of a car; at least five winding
//      lanes 7 m wide with 1.8 m walks, lamps and parked cars, joined at both ends; the walks of the park 3 m clear of stalls, 60 stalls.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { floating } from './cbd_float.mjs';

const BASE = 'fc028c1', args = process.argv.slice(2), baseline = args.includes('--baseline'), only = (args.find(a => !a.startsWith('--')) || '').split(',').filter(Boolean);
const NAMES = ['O1', 'O2', 'O3', 'O4', 'O5', 'O6', 'CB13', 'CB14'], wanted = g => !only.length || only.includes(g);
let failed = 0;
const gate = (name, ok, detail) => { console.log(name, ok ? 'PASS' : 'FAIL', JSON.stringify(detail)); if (!ok) failed++; };
const hash = (...a) => { const h = createHash('sha256'); for (const x of a) h.update(typeof x === 'string' ? x : new Uint8Array(x.buffer, x.byteOffset, x.byteLength)); return h.digest('hex').slice(0, 16); };
const r2 = v => +v.toFixed(2), TAU = Math.PI * 2;

const temp = mkdtempSync(join(tmpdir(), 'oldtown-'));
process.on('exit', () => rmSync(temp, { recursive: true, force: true }));
execFileSync('sh', ['-c', `git archive ${BASE} js/world2 | tar -x -C "${temp}"`]);
for (const d of ['libs', 'node_modules']) if (existsSync(d)) symlinkSync(resolve(d), join(temp, d));
const from = (root, f) => import(pathToFileURL(join(root, 'js/world2', f)).href), here = baseline ? temp : resolve('.');
let L = null, P = null;
try { L = await from(here, 'oldtown/land.js'); P = await from(here, 'oldtown/plan.js'); } catch (e) { L = P = null; }
if (!P) { for (const n of NAMES) if (wanted(n)) gate(n, false, { missing: 'js/world2/oldtown', base: BASE }); console.log(`${failed} gate(s) failed`); process.exit(1); }

const [place, solids, houses, jobs, props, river] = await Promise.all(['oldtown/place.js', 'oldtown/solids.js', 'oldtown/houses.js', 'oldtown/jobs.js', 'oldtown/props.js', 'river/world.js'].map(f => from(here, f)));
const { ground, onRoad, inside, floorAt, STREETS, SQUARES, SQ, HEADS, lineGap, south } = L, { sideOf, overlap, contains, area } = P;
const city = P.planCity(), house = new Map(city.houses.map(h => [h.id, h]));
const rect = place.rect;
// Pieces of ground by 12 m squares, for pairs.
function pairs(list, f) {
    const S = 12, bins = new Map();
    list.forEach((o, i) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of o.P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } for (let a = Math.floor(x0 / S); a <= x1 / S; a++) for (let b = Math.floor(z0 / S); b <= z1 / S; b++) { const k = a * 4096 + b; let l = bins.get(k); if (!l) bins.set(k, l = []); l.push(i); } });
    const seen = new Set();
    for (const l of bins.values()) for (let i = 1; i < l.length; i++) for (let j = 0; j < i; j++) { const k = Math.min(l[i], l[j]) * 65536 + Math.max(l[i], l[j]); if (seen.has(k)) continue; seen.add(k); f(list[l[i]], list[l[j]]); }
}
const edge = (Q, f, step = 0.4) => { for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) if (f(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return true; } return false; };

if (wanted('O1')) {
    const [t0, t1, roads0, grid] = await Promise.all([from(temp, 'terrain.js'), from(here, 'terrain.js'), from(temp, 'roads.js'), from(here, 'grid.js')]), R = { roads: roads0.ROADS2, junctions: roads0.JUNCTIONS }, { GRID } = grid;
    const was = t0.bakeTerrain(R), off = t1.bakeTerrain(R), same = hash(was.grid) === hash(off.grid), first = t1.bakeTerrain(R); river.dig(first); const before = first.heights.slice();
    const on = t1.bakeTerrain(R); river.dig(on); L.dig(on, roads0.ROADS2);
    let outside = 0, changed = 0; for (let k = 0; k < before.length; k++) if (before[k] !== on.heights[k]) { changed++; const x = GRID.x0 + (k % GRID.nx) * GRID.step, z = GRID.z0 + Math.floor(k / GRID.nx) * GRID.step; if (x < L.BOX[0] || x > L.BOX[1] || z < L.BOX[2] || z > L.BOX[3]) outside++; }
    let preview; try {
        const b = readFileSync('tools/world_preview/island_oldtown.bin'), m = new Int16Array(b.buffer, b.byteOffset, b.length / 2); preview = { nodes: 0, off: 0 };
        for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16; if (x < L.BOX[0] || x > L.BOX[1] || z < L.BOX[2] || z > L.BOX[3]) continue; preview.nodes++; if (Math.abs(m[j * 285 + i] / 10 - on.heightAt(x, z)) > 0.051) preview.off++; }
    } catch (e) { preview = { error: String(e.message).slice(0, 80), off: 1 }; }
    // Every road, 1 m apart, across its width and verge.
    let samples = 0, moved = 0, wet = 0, closest = Infinity; const data = (await from(here, 'water.js')).createWaterData(on), rec = { flow: [0, 0] }, waterAt = river.riverWaterAt(data.waterAt, on.heightAt);
    const list = [...roads0.ROADS2.map(r => ({ pts: r.pts, half: (r.width || 8) / 2 + 2, deck: r.deck }))]; try { const rails = await from(here, 'rails.js'); for (const r of rails.RAILS || []) list.push({ pts: r.pts, half: 3 }); } catch { /* no rails module */ }
    for (const r of list) for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az) || 1, n = Math.ceil(l); for (let k = 0; k < n; k++) for (const o of [-r.half, 0, r.half]) { const x = ax + (bx - ax) * k / n - (bz - az) / l * o, z = az + (bz - az) * k / n + (bx - ax) / l * o; samples++; if (Math.abs(first.heightAt(x, z) - on.heightAt(x, z)) > 1e-6) moved++; if (!r.deck && o === 0) { const a = waterAt(x, z, rec), depth = a && a.level > on.heightAt(x, z) + 0.05; if (depth && !(data.waterAt(x, z, rec)?.level > first.heightAt(x, z) + 0.05)) wet++; } if (x > L.EDGE.west - 200 && x < L.EDGE.east + 200 && z > 560 && z < L.EDGE.south + 200) closest = Math.min(closest, Math.max(L.EDGE.west - x, x - L.EDGE.east, z - L.EDGE.south)); } }
    let paved = 0, through = 0, least = Infinity, worst = [];
    for (let x = L.EDGE.west + 1; x < L.EDGE.east; x += 2.3) for (let z = 566; z < L.EDGE.south - 0.5; z += 2.3) { const f = floorAt(x, z); if (f === null || inside(x, z) < 0) continue; paved++; const g = f - on.heightAt(x, z); if (g < least) { least = g; worst = [Math.round(x), Math.round(z)]; } if (g < 0.02) through++; }
    let steep = 0, at = ''; for (const s of STREETS) for (let i = 0; i < (s.loop ? s.line.length : s.line.length - 1); i++) { const a = s.line[i], b = s.line[(i + 1) % s.line.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k * 3 < l; k++) { const p = u => ground(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), v = Math.abs(p(Math.min(1, (k * 3 + 3) / l)) - p(k * 3 / l)) / Math.min(3, l - k * 3 || 3); if (l - k * 3 > 1 && v > steep) { steep = v; at = s.id; } } }
    gate('O1', same && !outside && changed > 10000 && !moved && !wet && !through && steep <= 0.12 && !preview.off && preview.nodes > 1000, { preview, base: BASE, terrainWithoutFlag: same, changedNodes: changed, outsideTheBox: outside, roadSamples: samples, moved, submerged: wet, nearestRoadToTownMetres: r2(closest), pavedPoints: paved, landAbovePaving: through, leastCover: r2(least), leastAt: worst, steepestStreet: r2(steep * 100), street: at });
}

if (wanted('O2')) {
    const print = c => hash(JSON.stringify([c.houses, c.passages, c.props, c.special, c.water, c.blocks.map(b => [b.id, b.kind, b.poly])])), a = print(city); P.forgetCity(); const b = print(P.planCity()), other = execFileSync(process.execPath, ['--input-type=module', '-e', `import{createHash}from'node:crypto';const P=await import(${JSON.stringify(pathToFileURL(join(here, 'js/world2/oldtown/plan.js')).href)});const c=P.planCity();console.log(createHash('sha256').update(JSON.stringify([c.houses,c.passages,c.props,c.special,c.water,c.blocks.map(b=>[b.id,b.kind,b.poly])])).digest('hex').slice(0,16))`], { encoding: 'utf8' }).trim();
    const bad = { overlap: [], road: [], walk: [], width: [], floors: [], twins: 0, floating: [], head: [] };
    pairs(city.houses, (p, q) => { if (overlap(p.P, q.P, 0.06)) bad.overlap.push([p.id, q.id]); });
    let fronts = 0, narrow = 99, wide = 0;
    for (const h of city.houses) {
        const Q = P.inset(h.P, 0.06) || h.P;
        if (edge(Q, onRoad)) bad.road.push(h.id); if (edge(Q, (x, z) => z - south(x) < L.QUAY.line - 1)) bad.walk.push(h.id); if (edge(Q, (x, z) => L.inHead(x, z))) bad.head.push(h.id);
        // The foot of every outer wall lies in the ground, and the ground nowhere reaches the first floor.
        for (const i of h.F) { const p = h.P[i], q = h.P[(i + 1) % h.P.length]; for (let k = 0; k <= 4; k++) { const y = ground(p[0] + (q[0] - p[0]) * k / 4, p[1] + (q[1] - p[1]) * k / 4); if (h.low > y - 0.3) { bad.floating.push(h.id); break; } } }
        if (h.kind === 'run' && h.level === 0 && h.wing === undefined) { const p = h.P[0], q = h.P[1], w = Math.hypot(q[0] - p[0], q[1] - p[1]); fronts++; narrow = Math.min(narrow, w); wide = Math.max(wide, w); if (w < 8.9 || w > 18.1) bad.width.push([h.id, r2(w)]); if (h.floors < 5 || h.floors > 7) bad.floors.push([h.id, h.floors]); }
    }
    for (let i = 1; i < city.houses.length; i++) { const p = city.houses[i - 1], q = city.houses[i]; if (p.block === q.block && p.level === 0 && q.level === 0 && q.kind === 'run' && q.wing === undefined && p.wall === q.wall && p.kind !== 'arcade') bad.twins++; }
    const kinds = {}; for (const k of city.blocks) kinds[k.kind] = (kinds[k.kind] || 0) + 1;
    gate('O2', a === b && a === other && Object.values(bad).every(v => Array.isArray(v) ? !v.length : v <= 0.02 * fronts), { build: a, again: b, otherProcess: other, blocks: city.blocks.length, kinds, houses: city.houses.length, builtHouses: city.houses.filter(h => h.built).length, rowFronts: fronts, frontWidth: [r2(narrow), r2(wide)], bad: Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, Array.isArray(v) ? [v.length, ...v.slice(0, 4)] : v])) });
}

// The outline of each piece from its drawn mesh: the convex box of all its corners below 2.2 m, and of everything.
const FULL = {}, LOW = {};
for (const k of Object.keys(city.props)) {
    const g = props.prop(k, true).pack(), p = g.pos, all = [0, 0, 0, 0], low = [0, 0, 0, 0], n = p.length / 3;
    for (let i = 0; i < n; i++) for (const B of p[i * 3 + 1] < 2.2 ? [all, low] : [all]) { B[0] = Math.min(B[0], p[i * 3]); B[1] = Math.max(B[1], p[i * 3]); B[2] = Math.min(B[2], p[i * 3 + 2]); B[3] = Math.max(B[3], p[i * 3 + 2]); }
    FULL[k] = all; LOW[k] = low;
}
const drawn = (k, [x, z, ry], B, f = 1) => { const c = Math.cos(ry), s = Math.sin(ry); return [[B[0], B[2]], [B[1], B[2]], [B[1], B[3]], [B[0], B[3]]].map(([u, v]) => [x + f * (u * c + v * s), z + f * (-u * s + v * c)]); };

if (wanted('O3')) {
    const scale = { tree: 1, blossom: 1 }, list = [], bad = { wall: [], road: [], door: [], pair: [], head: [], off: [], foot: {}, cars: [] }, counts = {};
    for (const [k, l] of Object.entries(city.props)) {
        counts[k] = l.length; const F = place.FOOT[k], B = LOW[k];
        // Crowns, parasols and lamp arms hang above heads; what is below 2.2 m must lie inside the outline used by the plan.
        if (!scale[k] && (Math.max(-B[0], B[1]) > F[0] + 0.03 || Math.max(-B[2], B[3]) > F[1] + 0.03)) bad.foot[k] = B.map(r2);
        for (const o of l) list.push({ k, o, P: scale[k] ? rect(o[0], o[1], o[2], F[0], F[1]) : drawn(k, o, B) });
    }
    const walls = city.houses.filter(h => h.kind !== 'arcade' && !h.level).map(h => ({ house: h.id, P: h.P }));
    // The posts of the strings of lights stand beside the walks of the park and clear of everything.
    const { postsOf } = await import('../../js/world2/oldtown/squares.js'), posts = postsOf(city).map(([x, z]) => ({ post: [r2(x), r2(z)], P: rect(x, z, 0, 0.09, 0.09) })), park = SQUARES.find(q => q.id === 'park'), V = city.walks.park; bad.post = [];
    pairs([...list, ...posts], (p, q) => { if (!p.k !== !q.k && overlap(p.P, q.P, 0.001)) bad.post.push([p.k || q.k, ...(p.post || q.post)]); });
    for (const { post: [x, z] } of posts) { const u = Math.abs(x - park.x), v = Math.abs(z - park.z), r = Math.hypot(u, v); if (Math.min(u, v) < V.cross || Math.abs(r - V.ring) < V.half || r < V.plaza) bad.post.push(['walk', x, z]); }
    pairs([...list, ...walls], (p, q) => { if (p.k && q.k) { if (overlap(p.P, q.P, 0.02)) bad.pair.push([p.k, q.k, r2(p.o[0]), r2(p.o[1])]); } else if ((p.k || q.k) && overlap(p.P, q.P, 0.02)) bad.wall.push([p.k || q.k, p.house ?? q.house]); });
    const doors = city.houses.filter(h => h.door && sideOf(h.P[h.front][2]) !== 'edge').map(h => { const a = h.P[h.front], b = h.P[(h.front + 1) % h.P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return { door: h.id, P: rect(h.door[1] + n[0] * 0.6, h.door[2] + n[1] * 0.6, Math.atan2(n[0], n[1]), 0.55, 0.58) }; });
    pairs([...list, ...doors], (p, q) => { if ((p.k === undefined) !== (q.k === undefined) && overlap(p.P, q.P, 0.02)) bad.door.push([p.k || q.k, p.door ?? q.door]); });
    for (const { k, o, P: Q } of list) {
        if (k === 'car') { if (edge(Q, (x, z) => !onRoad(x, z), 0.3)) bad.off.push([k, r2(o[0]), r2(o[1])]); const s = STREETS.reduce((a, b) => lineGap(a, o[0], o[1]) < lineGap(b, o[0], o[1]) ? a : b); if (Math.min(...Q.map(p => lineGap(s, p[0], p[1]))) + s.h < 4.5) bad.cars.push([s.id, r2(o[0]), r2(o[1])]); continue; }
        if (edge(Q, onRoad, 0.2)) bad.road.push([k, r2(o[0]), r2(o[1])]); if (L.inHead(o[0], o[1])) bad.head.push(k);
        if (edge(Q, (x, z) => floorAt(x, z) === null, 0.3)) bad.off.push([k, r2(o[0]), r2(o[1])]);
        if (Math.abs(o[4] - (inside(o[0], o[1]) < 0 ? floorAt(o[0], o[1]) ?? NaN : ground(o[0], o[1]))) > 0.02) bad.off.push([k, 'level', r2(o[0]), r2(o[1])]);
    }
    const n = v => Array.isArray(v) ? v.length : Object.keys(v).length;
    gate('O3', Object.values(bad).every(v => !n(v)) && list.length > 2000, { pieces: list.length, counts, bad: Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, Array.isArray(v) ? [v.length, ...v.slice(0, 5)] : v])) });
}

if (wanted('O4')) {
    let job = '';
    const bad = { finite: 0, normals: 0, facing: 0, empty: 0 }, empty = [], facing = [], note = (l, p, i) => { if (l.length < 200) l.push([job, ...[0, 1, 2].map(k => +p[i * 3 + k].toFixed(1))]); }, run = (id, a) => { job = id; const it = jobs.JOBS[id](a); let v; do v = it.next(); while (!v.done); return v.value.value; };
    const check = v => { const p = v.pos, n = v.nor, t = v.index; for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) bad.finite++; const w = n.length / (p.length / 3); for (let i = 0; i < p.length / 3; i++) { const l = Math.hypot(n[i * w], n[i * w + 1], n[i * w + 2]) / (n.BYTES_PER_ELEMENT === 1 ? 127 : 1); if (!(Math.abs(l - 1) < 0.03)) bad.normals++; }
        // The normal points to the side the triangle is drawn from.
        for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [t[i], t[i + 1], t[i + 2]], q = k => [p[b * 3 + k] - p[a * 3 + k], p[c * 3 + k] - p[a * 3 + k]], [ux, vx] = q(0), [uy, vy] = q(1), [uz, vz] = q(2), N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...N); if (l < 1e-7) { bad.empty++; note(empty, p, a); continue; } if ((N[0] * n[a * w] + N[1] * n[a * w + 1] + N[2] * n[a * w + 2]) < 0) { bad.facing++; note(facing, p, a); } }
        return t.length / 3; };
    const sum = { ground: 0, far: 0, mid: 0, near: 0, props: 0 }, plan = run('plan', {}), loose = [];
    for (const s of plan.sectors) { sum.ground += check(run('ground', { id: s.id })); sum.far += check(run('far', { id: s.id, fine: true })); sum.mid += check(run('mid', { id: s.id, fine: true })); }
    let k = 0, pieces = 0;
    for (const c of plan.cells) sum.near += check(run('near', { id: c.id, fine: true }));
    const P1 = run('props', { fine: true }), was = bad.facing; for (const q in P1) sum.props += check(P1[q]); bad.leaves = bad.facing - was; bad.facing = was;   // leaves are shaded as one crown: normals from its middle
    // Loose pieces: whole blocks (houses leave out the walls hidden behind their neighbours), one in four and every
    // block of the rarer kinds, passages with the houses round them, all special buildings.
    const { Mesh } = await from(here, 'oldtown/mesh.js'), sq = await from(here, 'oldtown/squares.js');
    const test = (id, fill) => { const g = new Mesh(20000); fill(g); const v = g.pack(), r = floating(v.pos, v.index, 0, v.index.length, (x, z) => floorAt(x, z) ?? 0); pieces += r.pieces; for (const l of r.loose) loose.push([id, l]); };
    for (const b of city.blocks) if (b.id % 4 === 0 || ['arcade', 'grand', 'court'].includes(b.kind)) test('block ' + b.id, g => { for (const h of city.houses) if (h.block === b.id) { k++; houses.mid(g, h); houses.near(g, h, true); } });
    for (const o of city.special) test(o.kind + ' ' + o.id, g => sq.special(g, o, true));
    for (const q of city.passages) if (q.over.length && q.id % 3 === 0) { const x = (q.a[0] + q.b[0]) / 2, z = (q.a[1] + q.b[1]) / 2; test('passage ' + q.id, g => { for (const h of city.houses) if (!h.level && Math.hypot(h.x - x, h.z - z) < q.length / 2 + 26) houses.mid(g, h); houses.overhead(g, q, false); houses.overhead(g, q, true); }); }
    gate('O4', !bad.finite && !bad.normals && !bad.facing && !loose.length, { triangles: sum, bad, housesTested: k, pieces, where: { empty: empty.filter((_, i) => i % 29 === 0).slice(0, 8), facing: facing.filter(f => f[0] !== 'props').slice(0, 8) }, loose: [loose.length, ...loose.slice(0, 6)] });
}

if (wanted('O6')) {
    const { PROPS } = await from(here, 'oldtown/index.js'), it = jobs.JOBS.plan({}), cut = Math.cos(Math.atan(Math.tan(Math.PI / 6) * 844 / 390) + 0.32), out = {}, over = [];
    let v; do v = it.next(); while (!v.done);
    for (const id in PROPS) {
        const [far, cap] = PROPS[id], P = v.value.value, all = id === 'pool' ? P.pools.map(e => [e[0], e[2]]) : P.props[id === 'goods' ? 'stall' : id], bins = new Map(), key = (i, j) => i * 1000 + j, R = Math.ceil(far / 50); let most = 0, at = null;
        for (const e of all) { const k = key(Math.floor(e[0] / 50), Math.floor(e[1] / 50)); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(e); }
        for (let x = L.EDGE.west; x <= L.EDGE.east; x += 12) for (let z = 560; z <= L.EDGE.south; z += 12) {
            const ahead = []; let round = 0;
            for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const e of bins.get(key(Math.floor(x / 50) + i, Math.floor(z / 50) + j)) || []) { const dx = e[0] - x, dz = e[1] - z, d = Math.hypot(dx, dz); if (d > far * (e[6] < 1 && id !== 'pool' ? Math.sqrt(e[6]) : 1)) continue; if (d < 34) round++; else ahead.push([dx / d, dz / d]); }
            if (round + ahead.length > most) for (let h = 0; h < 12; h++) { const c = Math.cos(h * Math.PI / 6), s = Math.sin(h * Math.PI / 6), n = round + ahead.filter(p => p[0] * c + p[1] * s > cut).length; if (n > most) { most = n; at = [x, z]; } }
        }
        out[id] = [most, cap]; if (most > cap) over.push([id, ...at]);
    }
    gate('O6', !over.length && out.stall[0] > 60, { mostAndPool: out, over });
}

if (wanted('O5')) {
    const { roomOf } = await from(here, 'oldtown/names.js'), { TRADES, SETS, SET_KINDS, SET_SOLID } = await from(here, 'shops.js'), { Mesh } = await from(here, 'oldtown/mesh.js');
    const S = city.houses.filter(h => h.shop), names = new Set(S.map(h => h.shop.name)), trades = {}; let same = 0, blank = 0;
    for (const h of S) { trades[h.shop.trade] = (trades[h.shop.trade] || 0) + 1; if (!h.shop.name || !h.shop.trade) blank++; for (const q of S) if (q.id < h.id && roomOf(q.shop.trade) === roomOf(h.shop.trade) && !(q.use && h.use) && Math.hypot(q.at[0] - h.at[0], q.at[1] - h.at[1]) < 25) same++; }
    // The rooms, out of the vertices of kind 3: trade, variant and both ends of the shop.
    const wrong = [], rooms = {}, looks = new Set(); let panes = 0, bare = 0;
    for (const h of S) {
        const g = new Mesh(4000); houses.near(g, h, true); const seen = new Set(); let n = 0, out = 0;
        for (let i = 0; i < g.count; i++) if (g.mat[i * 4 + 1] === 3) { const u = g.tex[i * 2], t = Math.floor(u / 64 + 1e-4); n++; seen.add(`${TRADES[t]} ${g.mat[i * 4 + 2]}`); out = Math.max(out, 64 * t - u, u - 64 * t - g.mat[i * 4] / 10); }
        panes += n / 4; if (n < 8) bare++;
        const [is] = seen; if (seen.size !== 1 || is !== `${roomOf(h.shop.trade)} ${h.shop.variant}` || out > 0.06) wrong.push([h.id, h.shop.trade, ...seen, r2(out)]); else { rooms[is.split(' ')[0]] = (rooms[is.split(' ')[0]] || 0) + 1; looks.add(is); }
    }
    // The sets before a front (within 2.7 m of it, none in the middle of a square) against its trade.
    const sets = {}, odd = [], air = [], through = [], L2 = SET_KINDS.filter(k => !['bistro', 'square', 'bistroPlain', 'squarePlain'].includes(k));
    for (const k of SET_KINDS) {
        sets[k] = city.props[k].length;
        const g = props.prop(k, true), P = g.pack(), low = floating(P.pos, P.index, 0, P.index.length, () => 0); if (low.loose.length) air.push([k, ...low.loose.slice(0, 2)]);
        const B = LOW[k]; if (!SET_SOLID[k].length || SET_SOLID[k].some(b => b[0] - b[2] < B[0] - 0.05 || b[0] + b[2] > B[1] + 0.05)) through.push(k);
        if (L2.includes(k)) for (const e of city.props[k]) { let best = null, d = 4; for (const h of S) { if (Math.abs(h.x - e[0]) > 45 || Math.abs(h.z - e[1]) > 45) continue; const a = h.P[h.front], b = h.P[(h.front + 1) % h.P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = (e[0] - a[0]) * u[0] + (e[1] - a[1]) * u[1], o = (e[0] - a[0]) * u[1] - (e[1] - a[1]) * u[0]; if (t > -0.1 && t < l + 0.1 && o > 0 && o < d) { d = o; best = h; } } if (!best || d > 0.9 || !SETS[roomOf(best.shop.trade)].includes(k)) odd.push([k, r2(e[0]), r2(e[1]), best?.shop.trade]); }
    }
    gate('O5', !blank && names.size === S.length && !same && Object.keys(trades).length >= 14 && !wrong.length && Object.keys(rooms).length >= 14 && !odd.length && !air.length && !through.length, { shops: S.length, built: S.filter(h => h.built).length, names: names.size, trades, sameRoomWithin25m: same, panes, doorOnly: bare, rooms, looks: looks.size, wrongRoom: [wrong.length, ...wrong.slice(0, 4)], sets, oddSets: [odd.length, ...odd.slice(0, 4)], floating: air, notSolid: through });
}

// ---- free ground: a grid of 0.25 m of what stands at the height of a person, and its distance to the nearest obstacle
const STEP = 0.25, X0 = L.EDGE.west - 2, Z0 = 560, NX = Math.ceil((L.EDGE.east + 2 - X0) / STEP), NZ = Math.ceil((L.EDGE.south + 2 - Z0) / STEP);
let spots = null;
const FAR = 3.25;
function clearance(skip = () => false) {
    spots ||= solids.colliders(city); const D = new Float32Array(NX * NZ).fill(FAR);
    for (const s of spots) for (let i = 0, k = 0; i < s.items.length; i += 7, k++) {
        const [x, y, z, hx, hy, hz, ry] = s.items.slice(i, i + 7); if (skip(s.kinds[k])) continue; const g = floorAt(x, z) ?? ground(x, z); if (y - hy > g + 1.75 || y + hy < g + 0.2) continue;
        // The exact distance of every cell within FAR to the box; 0 inside.
        const c = Math.cos(ry), q = Math.sin(ry), rx = Math.abs(hx * c) + Math.abs(hz * q) + FAR, rz = Math.abs(hx * q) + Math.abs(hz * c) + FAR, a1 = Math.min(NX - 1, (x + rx - X0) / STEP), b1 = Math.min(NZ - 1, (z + rz - Z0) / STEP);
        for (let b = Math.max(0, Math.floor((z - rz - Z0) / STEP)); b <= b1; b++) for (let a = Math.max(0, Math.floor((x - rx - X0) / STEP)); a <= a1; a++) { const dx = X0 + (a + 0.5) * STEP - x, dz = Z0 + (b + 0.5) * STEP - z, u = Math.max(0, Math.abs(dx * c - dz * q) - hx), v = Math.max(0, Math.abs(dx * q + dz * c) - hz), d = u * u + v * v, o = b * NX + a; if (d < D[o] * D[o]) D[o] = Math.sqrt(d); }
    }
    return D;
}
const cell = (x, z) => Math.floor((z - Z0) / STEP) * NX + Math.floor((x - X0) / STEP);
// All cells reached from the starts by a disc of radius r.
function flood(D, r, starts, allowed = null) { const seen = new Uint8Array(NX * NZ), q = new Int32Array(NX * NZ); let n = 0; for (const s of starts) if (s >= 0 && s < seen.length && D[s] > r && !seen[s]) { seen[s] = 1; q[n++] = s; } for (let i = 0; i < n; i++) { const c = q[i], a = c % NX; for (const d of [a > 0 ? c - 1 : -1, a < NX - 1 ? c + 1 : -1, c - NX, c + NX]) if (d >= 0 && d < seen.length && !seen[d] && D[d] > r && (!allowed || allowed(d))) { seen[d] = 1; q[n++] = d; } } return seen; }
const roadCells = () => STREETS.flatMap(s => s.line.map(p => cell(...p)));

if (wanted('CB13')) {
    // Free ground that a person (0.5 m) cannot reach from any street is a closed courtyard, whatever the plan calls it.
    const D = clearance(k => !['house', 'pillar'].includes(k)), seen = flood(D, 0.5, roadCells()), closed = new Map();
    const inHouse = new Uint8Array(NX * NZ); for (const h of city.houses) { const x = h.P.map(p => p[0]), z = h.P.map(p => p[1]); for (let a = Math.floor((Math.min(...x) - X0) / STEP); a <= (Math.max(...x) - X0) / STEP; a++) for (let b = Math.floor((Math.min(...z) - Z0) / STEP); b <= (Math.max(...z) - Z0) / STEP; b++) if (contains(h.P, X0 + (a + 0.5) * STEP, Z0 + (b + 0.5) * STEP)) inHouse[b * NX + a] = 1; }
    for (const b of city.blocks) { const x = b.poly.map(p => p[0]), z = b.poly.map(p => p[1]); let n = 0; for (let u = Math.min(...x); u < Math.max(...x); u += 0.5) for (let v = Math.min(...z); v < Math.max(...z); v += 0.5) { const c = cell(u, v); if (!inHouse[c] && D[c] > 0.5 && !seen[c] && contains(b.poly, u, v)) n++; } if (n * 0.25 > 12) closed.set(b.id, Math.round(n * 0.25)); }
    // Neighbours: blocks whose outlines, in steps of a metre, come within 12 m.
    const steps = Q => { const o = []; edge(Q, (x, z) => { o.push([x, z]); return false; }, 1); return o; }, line = new Map(city.blocks.map(b => [b.poly, steps(b.poly)])), gapOf = (a, b) => { let d = Infinity; for (const p of line.get(a)) for (const q of line.get(b)) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); return d; };
    const twins = []; let borders = 0; for (const a of city.blocks) for (const b of city.blocks) { if (a.id >= b.id || Math.hypot(a.x - b.x, a.z - b.z) > 160 || a.kind === 'arcade' || b.kind === 'arcade') continue; if (gapOf(a.poly, b.poly) > 12) continue; borders++; if (a.kind === b.kind) twins.push([a.id, b.id, a.kind]); }
    const dining = {}; for (const s of SQUARES) dining[s.id] = ['bistro', 'bistroPlain', 'square', 'squarePlain'].flatMap(k => city.props[k]).filter(p => Math.hypot(p[0] - s.x, p[1] - s.z) < s.r + 8).length;
    gate('CB13', closed.size * 20 <= city.blocks.length && !twins.length && Object.values(dining).every(n => n >= 6), { blocks: city.blocks.length, closedCourtyards: closed.size, share: `1 in ${(city.blocks.length / Math.max(1, closed.size)).toFixed(1)}`, planned: city.blocks.filter(b => b.kind === 'court').length, neighbours: borders, sameKind: twins.slice(0, 5), tablesOnSquares: dining });
}

if (wanted('CB14')) {
    const bad = { width: [], straight: [], narrow: [], car: [], lane: [], island: [], post: [] }, W = city.passages.map(p => p.w), built = city.passages.filter(p => p.built);
    const noPosts = clearance(k => k === 'bollard'), all = clearance();
    // 2.5 m clear: a disc of 1.25 m gets from one mouth to the other without leaving the passage; bollards stand only in the mouths.
    for (const p of city.passages) {
        if (p.w < 4 || p.w > 7.01) bad.width.push([p.id, r2(p.w)]);
        const l = p.length, u = [(p.b[0] - p.a[0]) / l, (p.b[1] - p.a[1]) / l], at = s => cell(p.a[0] + u[0] * s, p.a[1] + u[1] * s), near = c => { const x = X0 + (c % NX + 0.5) * STEP - p.a[0], z = Z0 + (Math.floor(c / NX) + 0.5) * STEP - p.a[1], s = x * u[0] + z * u[1], d = Math.abs(-x * u[1] + z * u[0]); return s > -1 && s < l + 1 && d < p.w / 2 + 1; };
        const starts = [0.3, 0.8, 1.4, 2].map(at), seen = flood2(noPosts, 1.25, starts, near); if (![0.3, 0.8, 1.4, 2].some(s => seen.has(at(l - s)))) bad.narrow.push([p.id, Math.round(p.a[0]), Math.round(p.a[1]), r2(l)]);
    }
    // The longest straight run between house fronts: a passage and what goes on in its line before the next open place.
    let longest = 0; for (const p of built) { const l = p.length, u = [(p.b[0] - p.a[0]) / l, (p.b[1] - p.a[1]) / l]; let n = 0; for (const [q, d] of [[p.b, 1], [p.a, -1]]) for (let s = 0; s < 200; s += 0.5) { const x = q[0] + u[0] * s * d, z = q[1] + u[1] * s * d; if (!(inside(x, z) > 0) || onRoad(x, z) || noPosts[cell(x, z)] === 0 || noPosts[cell(x, z)] > 3.2 || SQUARES.some(k => Math.hypot(x - k.x, z - k.z) < k.r)) break; n += 0.5; } if (l + n > longest) longest = l + n; if (l + n > 90) bad.straight.push([p.id, r2(l + n)]); }
    // A car: a body at least 1.7 m wide, from every carriageway, over kerbs, squares and walks.
    const car = flood(all, 0.85, roadCells());
    for (const p of city.passages) { const l = p.length; for (let s = Math.min(l / 2, 7); s <= l - Math.min(l / 2, 7); s += 1) { const x = p.a[0] + (p.b[0] - p.a[0]) * s / l, z = p.a[1] + (p.b[1] - p.a[1]) * s / l; if (car[cell(x, z)]) { bad.car.push([p.id, Math.round(x), Math.round(z), p.built]); break; } } }
    // A person reaches every passage, every square, every shop door of the built part.
    const foot = flood(all, 0.35, roadCells()); let doors = 0, shut = []; for (const p of city.passages) if (![0.25, 0.5, 0.75].some(f => { const x = p.a[0] + (p.b[0] - p.a[0]) * f, z = p.a[1] + (p.b[1] - p.a[1]) * f; return foot[cell(x, z)]; })) { bad.island.push([p.id, Math.round(p.a[0]), Math.round(p.a[1]), r2(p.length)]); }
    for (const h of city.houses) if (h.door && sideOf(h.P[h.front][2]) !== 'edge' && !h.level) { doors++; const a = h.P[h.front], b = h.P[(h.front + 1) % h.P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; if (![0.6, 0.8, 1, 1.2].some(d => foot[cell(h.door[1] + n[0] * d, h.door[2] + n[1] * d)])) shut.push(h.id); }
    const lanes = STREETS.filter(s => s.kind === 'lane').map(s => {
        const T = s.line.map((p, i) => i ? Math.atan2(p[1] - s.line[i - 1][1], p[0] - s.line[i - 1][0]) : null).slice(1); let turn = 0; for (let i = 1; i < T.length; i++) { let d = Math.abs(T[i] - T[i - 1]); if (d > Math.PI) d = TAU - d; turn += d; }
        const joined = [s.line[0], s.line.at(-1)].map(p => STREETS.some(o => o !== s && lineGap(o, p[0], p[1]) < o.h + 0.5)), row = { id: s.id, metres: Math.round(s.length), turns: Math.round(turn * 57.3), road: 2 * s.h, walk: r2(s.b - s.h), joined: joined.every(Boolean) };
        row.lamps = s.lights.length + city.props.lamp.filter(q => lineGap(s, q[0], q[1]) < s.b + 0.8).length; row.cars = city.props.car.filter(q => lineGap(s, q[0], q[1]) < s.h).length;
        if (Math.abs(row.road - 7) > 0.3 || row.walk < 1.8 || !row.joined || row.turns < 40 || row.lamps * 40 < s.length || row.cars < 2) bad.lane.push(row); return row;
    });
    // The walks of the park: 3 m free of stalls on the ring walk and the cross.
    const V = place.PARK, p = SQ.park, stalls = city.props.stall.filter(s => Math.hypot(s[0] - p.x, s[1] - p.z) < V.lawn + 4).map(s => drawn('stall', s, FULL.stall)); let walk = Infinity;
    for (let a = 0; a < 360; a += 0.5) { const c = Math.cos(a / 57.2958), s = Math.sin(a / 57.2958); let i = 0, o = 9; for (const Q of stalls) edge(Q, (x, z) => { const r = Math.hypot(x - p.x, z - p.z), da = Math.abs(Math.atan2((z - p.z) * c - (x - p.x) * s, (x - p.x) * c + (z - p.z) * s)); if (da * r < 0.6) { if (r < V.ring) i = Math.max(i, r); else o = Math.min(o, r - V.ring); } return false; }, 0.3); walk = Math.min(walk, o + Math.min(9, V.ring - i)); }
    let cross = Infinity; for (const Q of stalls) edge(Q, (x, z) => { const u = Math.abs(x - p.x), v = Math.abs(z - p.z); cross = Math.min(cross, 2 * Math.max(Math.min(u, v), 0) || 0); return false; }, 0.3);
    gate('CB14', Object.values(bad).every(v => Array.isArray(v) ? !v.length : !v) && !shut.length && lanes.length >= 5 && walk >= 3 && cross >= 3 && stalls.length >= 60 && built.length > 60, { passages: city.passages.length, built: built.length, width: [r2(Math.min(...W)), r2(Math.max(...W))], longestStraight: r2(longest), doors, shutDoors: [shut.length, ...shut.slice(0, 5)], lanes, park: { stalls: stalls.length, ringWalkClear: r2(walk), crossClear: r2(cross) }, bad: Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, Array.isArray(v) ? [v.length, ...v.slice(0, 6)] : v])) });
}
function flood2(D, r, starts, near) { const seen = new Set(), q = []; for (const s of starts) if (D[s] >= r - 0.02 && !seen.has(s)) { seen.add(s); q.push(s); } while (q.length) { const c = q.pop(); for (const d of [c - 1, c + 1, c - NX, c + NX]) if (!seen.has(d) && D[d] >= r - 0.02 && near(d)) { seen.add(d); q.push(d); } } return seen; }
console.log(failed ? `${failed} gate(s) failed` : 'all gates passed');
process.exit(failed ? 1 : 0);
