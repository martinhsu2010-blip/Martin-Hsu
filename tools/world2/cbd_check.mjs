// T-032 L3a gates that need no browser. Usage: node tools/world2/cbd_check.mjs [CB10,CB4]   (repository root; all gates, or the named ones)
// CB1 (part) finite attributes and unit normals of every mesh of the city: ground, skyline, the walls
//     and details of every block (both profiles), the furniture; the kit archetypes need Draco and are
//     checked in cbd_check.py.
// CB3 layout of the L3a-1 demo block, unchanged: counts by type, heights, gaps, nothing on a
//     carriageway, doors clear, colours.
// CB3 city: rings, heights, landmarks, no two footprints or ground surfaces overlap, nothing on a
//     street, doors clear, the surface under every point is the one floorAt() reports, country roads.
// CB3 parks: open edges, centrepieces, gardens, tree shapes, walks free of solid parts.
// CB3 near: the instance capacities of index.js hold for every camera position on a 15 m grid.
// CB4 determinism: two plans and two builds are byte-identical.
// CB11 traffic lights: every group of every junction runs red, green, yellow; never two groups at once, the
//     crossings only while all cars have red; a stop line and a mast on every approach, crossings from pavement to
//     pavement; the lane graph is continuous, on the road, on the right-hand side and strongly connected.
// CB12 a city to its edge: no detached house (every building people live in shares a wall with a neighbour, or
//     has at least 4 storeys on at least 300 m2), and the parks are open: along their edges no collider taller
//     than 0.3 m but trees, lamps and furniture, and a walker gets in from any side.
// CB10 nothing floats: every separate piece of every building at every level (silhouette; walls; walls and
//     details with and without the kit, PHONE_LOW; the instanced bays) touches its building or the ground.
import { createHash } from 'node:crypto';
import * as T from '../../libs/three/build/three.module.js';
import { kitParts } from './cbd_kit.mjs';
import { floating } from './cbd_float.mjs';
import { solids } from '../../js/world2/cbd/solids.js';
import * as SHOP from '../../js/world2/shops.js';

let failed = 0;
const only = (process.argv[2] || '').split(',').filter(Boolean), wanted = g => !only.length || only.includes(g);
const gate = (name, ok, detail) => { console.log(name, ok ? 'PASS' : 'FAIL', JSON.stringify(detail)); if (!ok) failed++; };
let P, G, C, R, X, S;
try { [P, G, C, R, X, S] = await Promise.all(['plan', 'geometry', 'city', 'far', 'index', 'pieces'].map(f => import(`../../js/world2/cbd/${f}.js`))); }
catch (e) { for (const g of ['CB1', 'CB3', 'CB3 city', 'CB3 near', 'CB10', 'CB11', 'CB12', 'CB4']) gate(g, false, { error: String(e.message).slice(0, 120) }); process.exit(1); }

const last = it => { let r; while (!(r = it.next()).done); return r.value; };
export function audit(g) {
    const { position: p, normal: n, uv, aMat } = g.attributes, out = { vertices: p.count, triangles: g.index.count / 3, bad: 0, maxNormalError: 0, index: 0, flat: 0 };
    for (let i = 0; i < p.count; i++) {
        if (![p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i), aMat.getX(i), aMat.getY(i)].every(Number.isFinite)) out.bad++;
        const e = Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1);
        out.maxNormalError = Math.max(out.maxNormalError, Number.isFinite(e) ? e : 9);
    }
    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    for (let i = 0; i < g.index.count; i += 3) {
        const [x, y, z] = [0, 1, 2].map(k => g.index.getX(i + k));
        if (Math.max(x, y, z) >= p.count) { out.index++; continue; }
        if (b.fromBufferAttribute(p, y).sub(a.fromBufferAttribute(p, x)).cross(c.fromBufferAttribute(p, z).sub(a)).length() < 1e-8) out.flat++;
    }
    out.maxNormalError = +out.maxNormalError.toFixed(4);
    return out;
}
import { bakeTerrain } from '../../js/world2/terrain.js';
import { ROADS2, JUNCTIONS } from '../../js/world2/roads.js';
const heightAt = bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }).heightAt, city = C.planCity(heightAt), BASE = city.base;
const plan = { ...P.planBlock(), floorAt: (x, z) => city.pavedAt(x, z) };
const blockMesh = (c, fine) => { const g = new G.Geo(20000); for (const _ of G.shell(g, c.buildings, BASE, fine)); for (const _ of G.detail(g, c.buildings, BASE, null)); for (const e of c.extras) S.structure(g, e, BASE, fine); return g; };

// ---- CB1
if (wanted('CB1')) {
    const rows = {};
    const add = (key, geo) => { const a = audit(geo.build(T)), r = rows[key]; if (!r) { rows[key] = { meshes: 1, ...a }; return; } r.meshes++; for (const k in a) r[k] = k === 'maxNormalError' ? Math.max(r[k], a[k]) : r[k] + a[k]; };
    for (const fine of [true, false]) {
        const low = fine ? '' : ' low';
        for (const c of city.cells) if (c.buildings.length || c.extras.length) add('blocks ' + c.ring + low, blockMesh(c, fine));
        for (const id of G.PROPS) add(id + low, G.prop(id, fine));
        for (const s of [1, 2, 3, 4]) add('crown ' + s + low, G.crown(fine, s)); add('far tree' + low, R.farTree(fine));
    }
    add('ground', last(R.groundSteps(city))); add('skyline', last(R.skylineSteps(city)));
    // Signed bytes: a unit vector reads back within 1 %.
    gate('CB1 static', Object.values(rows).every(r => !r.bad && !r.index && !r.flat && r.maxNormalError < 0.01), rows);
}

// ---- CB3
if (wanted('CB3')) {
    const B = plan.buildings, gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[1], b[0] - a[1]), Math.max(0, a[2] - b[3], b[2] - a[3]));
    const onRoad = (x, z, m) => plan.streets.some(s => { const along = s.a[1] === s.b[1], [t, d, t0, t1] = along ? [x, z - s.a[1], s.a[0], s.b[0]] : [z, x - s.a[0], s.a[1], s.b[1]]; return t > t0 && t < t1 && Math.abs(d) < s.half + m; });
    let minGap = Infinity, same = [];
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) {
        const g = gap(B[i].r, B[j].r);
        minGap = Math.min(minGap, g);
        if (g < 12 && (B[i].family === B[j].family || B[i].wall[1] === B[j].wall[1])) same.push([B[i].id, B[j].id]);
    }
    const bad = [];
    for (const b of B) {
        const [x0, x1, z0, z1] = b.r;
        // Footprint and every upper tier stay on the block, 2 m behind the kerb.
        for (const t of b.tiers) for (const [x, z] of t.poly) if (x < x0 - 1e-9 || x > x1 + 1e-9 || z < z0 - 1e-9 || z > z1 + 1e-9) bad.push(b.id + ' tier outside its footprint');
        for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) if (onRoad(x0 + (x1 - x0) * i / 20, z0 + (z1 - z0) * j / 20, 2 - 1e-9)) { bad.push(b.id + ' on a street'); i = 99; break; }
        for (let k = 1; k < b.tiers.length; k++) if (Math.abs(b.tiers[k].y0 - b.tiers[k - 1].y1) > 1e-9) bad.push(b.id + ' tiers do not stack');
    }
    for (const p of plan.props) {
        if (onRoad(p.x, p.z, 0.25)) bad.push(`${p.kind} on a carriageway ${p.x},${p.z}`);
        if (B.some(b => p.x > b.r[0] - 0.5 && p.x < b.r[1] + 0.5 && p.z > b.r[2] - 0.5 && p.z < b.r[3] + 0.5)) bad.push(`${p.kind} in a building ${p.x},${p.z}`);
        if (plan.floorAt(p.x, p.z) !== P.CBD.walk) bad.push(`${p.kind} off the pavement ${p.x},${p.z}`);
        for (const e of plan.entrances) if (Math.hypot(p.x - e.x - e.n[0] * 1.5, p.z - e.z - e.n[1] * 1.5) < 1.2) bad.push(`${p.kind} in front of ${B[e.building].id}`);
    }
    for (let i = 0; i < plan.props.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(plan.props[i].x - plan.props[j].x, plan.props[i].z - plan.props[j].z) < 0.7) bad.push(`${plan.props[i].kind} inside ${plan.props[j].kind} ${plan.props[i].x},${plan.props[i].z}`);
    const count = (list, k) => list.reduce((o, e) => (o[e[k]] = (o[e[k]] || 0) + 1, o), {});
    const glass = B.filter(b => b.type === 'glass'), families = new Set(B.map(b => b.family)), kinds = count(plan.props, 'kind');
    const ok = B.length >= 12 && B.length <= 16 && glass.length >= 3 && glass.every(b => b.h >= 60 && b.h <= 160 && b.tiers.length >= 2) && B.filter(b => b.type === 'landmark').length === 1
        && minGap >= 1.5 && !same.length && !bad.length && families.size >= 5 && B.filter(b => b.helipad).length === 1 && ['lamp', 'tree', 'bench', 'bin', 'bollard'].every(k => kinds[k] >= 4)
        && plan.floorAt(...plan.spawn) === P.CBD.walk;
    gate('CB3', ok, { buildings: B.length, types: count(B, 'type'), uses: count(B, 'use'), families: families.size, heights: B.map(b => +b.h.toFixed(1)), minGap: +minGap.toFixed(2), props: kinds, sameNeighbours: same, bad: bad.slice(0, 8), badCount: bad.length });
    console.log('| building | type | footprint m | height m | storeys | facade family |\n|---|---|---|---|---|---|');
    for (const b of B) console.log(`| ${b.id} | ${b.type} | ${b.w.toFixed(1)} x ${b.d.toFixed(1)} | ${b.h.toFixed(1)} | ${b.type === 'glass' ? Math.round(b.h / P.CBD.storey) : b.floors + 1} | ${b.family} |`);
}

// ---- CB3 city
if (wanted('CB3')) {
    const B = city.buildings, bad = [], note = m => { bad.push(m); }, W = P.CBD.walk, tally = (l, f) => l.reduce((o, e) => (o[f(e)] = (o[f(e)] || 0) + 1, o), {});
    const ringOf = b => city.cells[b.cell].ring, ground = b => b.tiers.filter(t => t.y0 === 0);
    // Separating axes of two convex polygons: the widest gap (negative: they overlap).
    const gapOf = (p, q) => { let g = -Infinity; for (const [a, b] of [[p, q], [q, p]]) a.forEach((u, i) => { const v = a[(i + 1) % a.length], l = Math.hypot(v[0] - u[0], v[1] - u[1]), n = [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; g = Math.max(g, Math.min(...b.map(c => (c[0] - u[0]) * n[0] + (c[1] - u[1]) * n[1]))); }); return g; };
    // Two buildings stand at least 1 m apart, or (L3a-4: the closed street fronts of the outer rings) wall to wall
    // within 2 cm; nothing in between, and they never overlap.
    let minGap = Infinity, wallToWall = 0, same = [];
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) {
        const a = B[i].r, b = B[j].r; if (a[0] > b[1] + 12 || b[0] > a[1] + 12 || a[2] > b[3] + 12 || b[2] > a[3] + 12) continue;
        const g = Math.min(...ground(B[i]).flatMap(t => ground(B[j]).map(u => gapOf(t.poly, u.poly))));
        if (Math.abs(g) < 0.02 && [B[i], B[j]].every(b => ['low', 'suburb', 'sparse'].includes(ringOf(b)))) wallToWall++;
        else { minGap = Math.min(minGap, g); if (g < 1) note(`${B[i].id} ${g.toFixed(2)} m from ${B[j].id}`); }
        if (g < 4 && B[i].family === B[j].family) same.push([B[i].id, B[j].id]);
    }
    for (const b of B) {
        const sparse = ringOf(b) === 'sparse';
        // Footprint: on the pavement (the rows of the sparse ring: on open land), 1.5 m from every street.
        for (const t of ground(b)) for (const r of t.runs) for (let k = 0; k <= 10; k++) for (const o of [0.01, 1.5]) { const x = r.a[0] + r.u[0] * r.len * k / 10 + r.n[0] * o, z = r.a[1] + r.u[1] * r.len * k / 10 + r.n[1] * o, f = city.pavedAt(x, z); if (f !== (sparse ? null : W)) { note(`${b.id} stands on ${f} at ${x.toFixed(1)},${z.toFixed(1)}`); k = 99; break; } }
        for (const t of b.tiers) { for (const [x, z] of t.poly) if (x < b.r[0] - 1e-9 || x > b.r[1] + 1e-9 || z < b.r[2] - 1e-9 || z > b.r[3] + 1e-9) note(b.id + ' tier outside its footprint'); if (t.y0 && !b.tiers.some(u => u !== t && Math.abs(u.y1 - t.y0) < 1e-9 || t.bridge)) note(b.id + ' floating tier'); if (!(t.y1 > t.y0)) note(b.id + ' empty tier'); }
        // The door opens on the pavement of its own street or square, not on a wall.
        const e = b.entrance; if (!sparse && city.pavedAt(e.x + e.n[0] * 2, e.z + e.n[1] * 2) !== W) note(b.id + ' door opens on a street');
        for (const o of B) if (o !== b && ground(o).some(t => P.within(t.runs, e.x + e.n[0] * 2.4, e.z + e.n[1] * 2.4))) note(`${b.id} door faces ${o.id}`);
    }
    const heights = {}; for (const b of B) (heights[ringOf(b)] ||= []).push(b.h);
    const range = r => [Math.min(...heights[r]), Math.max(...heights[r])].map(v => +v.toFixed(1));
    const inRing = B.filter(b => city.cells[b.cell].type !== 'D' && !b.landmark);
    // Steps down to the edge: 4-6 storeys, 3-4 at the very end; the mansion blocks of the wealthy district 6-9.
    for (const b of inRing) { const [lo, hi] = city.cells[b.cell].special === 'mansions' ? [20, 31] : b.use === 'school' ? [7, 15] : { core: [60, 230], mid: [20, 71], low: [14, 23], suburb: [11, 22], sparse: [11, 15] }[ringOf(b)]; if (b.h < lo || b.h > hi) note(`${b.id} is ${b.h.toFixed(1)} m high in ring ${ringOf(b)}`); }
    const marks = B.filter(b => b.landmark);
    // L3a-4: 15 to 25 high-rises (44 m and more) on top of the 47 of L3a-3, most of them in the mid ring, and one clear
    // peak: the tallest of the city stands in the core, nothing outside core and demo block reaches 40 % of it.
    const high = B.filter(b => b.h >= 44), more = high.length - 47, outside = Math.max(...inRing.filter(b => ringOf(b) !== 'core').map(b => b.h)), peak = Math.max(...B.map(b => b.h));
    if (more < 15 || more > 25 || high.filter(b => ringOf(b) === 'mid').length < 40 || outside > peak * 0.4 || ringOf(B.find(b => b.h === peak)) !== 'core') note(`${high.length} high-rises, ${outside.toFixed(0)} m outside the core, peak ${peak.toFixed(0)} m`);

    // Furniture: not on a carriageway, in a building or in front of a door.
    const near = new Map(), key = (x, z) => Math.floor(x / 20) + ',' + Math.floor(z / 20);
    for (const b of B) for (const t of ground(b)) for (let x = Math.floor((t.rect[0] - 1) / 20); x <= Math.floor((t.rect[1] + 1) / 20); x++) for (let z = Math.floor((t.rect[2] - 1) / 20); z <= Math.floor((t.rect[3] + 1) / 20); z++) { const k = x + ',' + z; near.set(k, (near.get(k) || []).concat([[b, t]])); }
    const props = {};
    for (const kind of C.KINDS) {
        const { data } = city.props[kind]; props[kind] = data.length / 5;
        // A set stands against its shop: every corner of its outline must be outside, not its middle 0.3 m away.
        const spots = n => { const [x, , z, ry, k] = data.slice(n * 5, n * 5 + 5), s = SHOP.SET[SHOP.SET_KINDS[k]], c = Math.cos(ry), q = Math.sin(ry); return [-1, 0, 1].flatMap(u => [-0.5, 0.5].map(v => [x + u * s.hx * c + v * s.deep * q, z - u * s.hx * q + v * s.deep * c])); };
        for (let i = 0; i < data.length; i += 5) {
            const x = data[i], z = data[i + 2], f = city.pavedAt(x, z), what = `${kind} ${x.toFixed(1)},${z.toFixed(1)}`;
            // Cars park on the road, by the kerb: their own gate below.
            if (f === P.CBD.road && kind !== 'car' && kind !== 'van') note(what + ' on a carriageway');
            for (const [b, t] of near.get(key(x, z)) || []) { if (kind === 'set' ? spots(i / 5).some(p => P.within(t.runs, ...p, 0)) : P.within(t.runs, x, z, -0.3)) note(`${what} in ${b.id}`); const e = b.entrance; if (kind !== 'rail' && Math.hypot(x - e.x - e.n[0] * 1.5, z - e.z - e.n[1] * 1.5) < 1) note(`${what} in front of ${b.id}`); }
        }
    }
    // Ground surfaces: at 160,000 fixed points at most one polygon of a level, the upper one at the height floorAt()
    // reports (asphalt runs on under the rounded kerb corners).
    const cells = new Map(), put = (poly, y) => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]); for (let x = Math.floor(Math.min(...xs) / 12); x <= Math.floor(Math.max(...xs) / 12); x++) for (let z = Math.floor(Math.min(...zs) / 12); z <= Math.floor(Math.max(...zs) / 12); z++) { const k = x * 4096 + z; if (!cells.has(k)) cells.set(k, []); cells.get(k).push([poly, y]); } };
    for (const p of [...city.asphalt, ...city.lanes]) put(p, P.CBD.road);
    for (const c of city.cells) for (const d of c.decks) put(d.poly, W);
    const cellAt = (x, z) => city.at(Math.floor((x + 840) / 120), Math.floor((z + 880) / 120));
    let points = 0, twice = 0, wrong = 0, open = 0, sample = [];
    for (let i = 0; i < 160000; i++) {
        const x = -860 + 1230 * (i * 0.7548776662 % 1), z = -890 + 1214 * (i * 0.5698402910 % 1), f = city.pavedAt(x, z), list = cells.get(Math.floor(x / 12) * 4096 + Math.floor(z / 12)) || [], under = m => list.filter(([p]) => C.contains(p, x, z, m)).map(q => q[1]), tight = under(-0.003), hit = tight.length ? tight : under(0.003);
        points++;
        if (new Set(tight).size < tight.length) { twice++; if (sample.length < 4) sample.push(['twice', +x.toFixed(2), +z.toFixed(2)]); }
        // Kerb stones (0.4 m) and the pavement ring round lawns (2.4 m) are strips of their own.
        const edge = m => [[m, 0], [-m, 0], [0, m], [0, -m], [m * 0.7, m * 0.7], [-m * 0.7, m * 0.7], [m * 0.7, -m * 0.7], [-m * 0.7, -m * 0.7]].some(([a, b]) => city.pavedAt(x + a, z + b) !== f);
        const top = Math.max(...hit);
        if (hit.length ? top !== f && !edge(f === W ? (cellAt(x, z)?.ringed ? 2.6 : 0.45) : 0.05) : f !== null && !edge(f === W ? 2.6 : 0.05) && z < C.CITY.quay.z0 - 0.1 && x < C.CITY.quay.side) { hit.length ? wrong++ : open++; if (sample.length < 8) sample.push([hit.length ? 'wrong' : 'open', +x.toFixed(2), +z.toFixed(2), f, top]); }
    }
    // Country roads end before the highway network: the eastern one 20-60 m short of the East Gate lane.
    const reach = city.roads.map(r => { const [x, z] = r.pts.at(-1); let d = Infinity; for (const q of ROADS2) for (let i = 1; i < q.pts.length; i++) { const [ax, az] = q.pts[i - 1], [bx, bz] = q.pts[i], l = (bx - ax) ** 2 + (bz - az) ** 2, t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)) : 0; d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az))); } return [r.id, +d.toFixed(1)]; });
    const demo = JSON.stringify(city.cells.find(c => c.type === 'D').buildings.map(b => ({ ...b, entrance: 0, cell: 0, lift: 0 }))) === JSON.stringify(P.planBlock().buildings.map(b => ({ ...b, entrance: 0, cell: 0, lift: 0 })));
    const ringCount = tally(B, ringOf), blocks = tally(city.cells, c => c.ring);
    const ok = !bad.length && minGap >= 1 && !same.length && marks.length >= 6 && new Set(marks.map(b => b.landmark)).size === marks.length && Math.max(...marks.map(b => b.h)) >= 200 && !twice && !wrong && !open && demo
        && ringCount.core >= 14 && ringCount.mid >= 80 && ringCount.low >= 120 && ringCount.suburb >= 200 && ringCount.sparse >= 20 && blocks.park >= 5 && city.roads.length >= 3 && reach.every(r => r[1] > 18)
        && B.length === new Set(B.map(b => b.id)).size && city.floorAt(...city.spawn) === W && city.diagonal.half > 5;
    gate('CB3 city', ok, { buildings: B.length, byRing: ringCount, blocks, highrises: { all: high.length, more, glass: high.filter(b => b.type === 'glass').length, outside: +outside.toFixed(1), peak: +peak.toFixed(1) }, heights: Object.fromEntries(Object.keys(heights).map(r => [r, range(r)])), landmarks: marks.map(b => [b.id, +b.h.toFixed(0), b.landmark]), minGap: +minGap.toFixed(2), wallToWall, sameNeighbours: same.slice(0, 5), props, surfaces: { points, twice, wrong, open, sample }, roadEnds: reach, demoUnchanged: demo, bad: bad.slice(0, 12), badCount: bad.length });
}

// ---- CB3 parks (L3a-3, L3a-4): no wall, fence, hedge wall or gate anywhere in them, a centrepiece no neighbour shares,
// four gardens each and no two parks with the same four, at least three shapes of tree, every walk paved and free of solid parts.
const boxesOf = c => c.extras.flatMap(e => solids(e).map(b => [e.kind, ...b]));
const hits = (b, x, z, m) => { const dx = x - b[1], dz = z - b[2], c = Math.cos(b[7]), s = Math.sin(b[7]); return Math.abs(dx * c - dz * s) < b[3] + m && Math.abs(dx * s + dz * c) < b[4] + m; };
if (wanted('CB3')) {
    const parks = city.cells.filter(c => c.park), bad = [], rows = [];
    for (const c of parks) {
        const boxes = boxesOf(c), props = []; for (const k of ['tree', 'lamp', 'bench', 'bin', 'bollard']) { const { data, start } = city.props[k]; for (let i = start[c.id] * 5; i < start[c.id + 1] * 5; i += 5) props.push([k, data[i], data[i + 2], data[i + 4]]); }
        let blocked = 0;
        for (const w of c.park.walks) for (let i = 1; i < w.length; i++) for (let k = 0; k < 8; k++) { const x = w[i - 1][0] + (w[i][0] - w[i - 1][0]) * k / 8, z = w[i - 1][1] + (w[i][1] - w[i - 1][1]) * k / 8, b = boxes.find(q => hits(q, x, z, 0.45)), p = props.find(q => Math.hypot(q[1] - x, q[2] - z) < 0.7); if (b || p) { blocked++; if (bad.length < 9) bad.push([c.park.name, (b || p)[0], +x.toFixed(1), +z.toFixed(1)]); } }
        // The four walks reach the pavement, one to a side or a corner; nothing but furniture stands on the old line of
        // the enclosure, 3.1 m inside the kerb, so all of it is open (L3a-3: 8 to 21 m of about 390 m).
        let open = 0; const [x0, x1, z0, z1] = c.slab, wall = boxes.filter(b => !['urn', 'table'].includes(b[0]) && b[6] > 0.3);
        const reach = c.park.walks.slice(0, 4).filter(([p]) => Math.min(p[0] - x0, x1 - p[0], p[1] - z0, z1 - p[1]) < 3).length;
        for (let k = 0; k <= 400; k++) { const x = x0 + 5 + (x1 - x0 - 10) * k / 400, z = z0 + 5 + (z1 - z0 - 10) * k / 400; for (const [px, pz] of [[x, z0 + 3.1], [x, z1 - 3.1], [x0 + 3.1, z], [x1 - 3.1, z]]) if (!wall.some(b => hits(b, px, pz, 0.02))) open++; }
        const width = open / 1604 * 2 * (x1 - x0 + z1 - z0 - 20);
        for (const [p, , y] of c.paths) for (const [x, z] of p) if (city.pavedAt(x, z) !== P.CBD.walk || !(y > 0.01 && y < 0.06)) bad.push([c.park.name, 'surface', x, z]);
        rows.push({ name: c.park.name, cell: [c.i, c.j], centre: c.park.centre, corners: c.park.corners, enclosure: c.extras.filter(e => e.kind === 'fence' || e.kind === 'gate').length, walks: reach, openShare: +(width / (2 * (x1 - x0 + z1 - z0 - 20))).toFixed(3), beds: c.extras.filter(e => ['bed', 'arc', 'border', 'parterre'].includes(e.kind)).length, trees: props.filter(p => p[0] === 'tree').length, treeShapes: new Set(props.filter(p => p[0] === 'tree').map(p => p[3])).size, benches: props.filter(p => p[0] === 'bench').length, lamps: props.filter(p => p[0] === 'lamp').length, blocked });
    }
    const alike = parks.flatMap((a, i) => parks.slice(0, i).filter(b => a.park.centre === b.park.centre && Math.hypot(a.cx - b.cx, a.cz - b.cz) < 200).map(b => [a.park.name, b.park.name]));
    gate('CB3 parks', parks.length >= 7 && !bad.length && !alike.length && new Set(rows.map(r => r.centre)).size >= 4 && new Set(rows.map(r => [...r.corners].sort().join())).size === rows.length && rows.every(r => !r.enclosure && r.walks === 4 && !r.blocked && r.openShare === 1 && r.beds >= 24 && r.trees >= 40 && r.treeShapes >= 3 && r.benches >= 14 && r.lamps >= 20), { parks: rows, alike, bad: bad.slice(0, 9) });
}

// ---- CB3 outskirts (L3a-3, L3a-4): courts and lawns are not bare, the kinds of the spec exist, driveways are free.
if (wanted('CB3')) {
    const ringOf = b => city.cells[b.cell].ring, gardens = city.cells.filter(c => c.type === 'S'), bad = []; let points = 0, bare = 0, worst = ['', 0], fences = 0;
    const holes = [];
    for (const c of gardens) {
        const boxes = c.extras.map(e => [e.x, e.z, Math.max(e.hx || 0, e.half || 0, e.r || 0, e.kind === 'fence' ? 0 : 1), e]), props = []; for (const k of ['tree', 'lamp', 'bench', 'car', 'van']) { const { data, start } = city.props[k]; for (let i = start[c.id] * 5; i < start[c.id + 1] * 5; i += 5) props.push([data[i], data[i + 2]]); }
        let own = 0, all = 0; const [x0, x1, z0, z1] = c.slab;
        fences += c.extras.filter(e => e.kind === 'fence').reduce((n, e) => n + 2 * e.hx, 0);
        // Bare: nothing (building, structure, fence, furniture, path) within 6 m of a point of the lawn. The
        // riverfront south of z 300 is L3b.
        for (let x = x0 + 4; x < x1 - 3; x += 2) for (let z = z0 + 4; z < Math.min(z1 - 3, 296); z += 2) {
            if (city.pavedAt(x, z) !== P.CBD.walk) continue;
            all++; points++;
            const R = 6, near = c.buildings.some(b => x > b.r[0] - R && x < b.r[1] + R && z > b.r[2] - R && z < b.r[3] + R) || props.some(p => Math.hypot(p[0] - x, p[1] - z) < R)
                || boxes.some(([a, b, h, e]) => { if (e.kind !== 'fence') return Math.hypot(a - x, b - z) < R + h; const u = Math.abs(e.ry ? z - b : x - a), v = Math.abs(e.ry ? x - a : z - b); return Math.max(0, u - h) < R && v < R; }) || c.paths.some(([p]) => C.contains(p, x, z, R)) || c.drives.some(d => x > d[0] - R && x < d[1] + R && z > d[2] - R && z < d[3] + R);
            if (!near) { bare++; own++; if (holes.length < 6) holes.push([c.i, c.j, x, z]); }
        }
        if (all && own / all > worst[1]) worst = [c.i + ',' + c.j, +(own / all).toFixed(4)];
        // No fence or wall across a drive or in a building.
        for (const b of c.extras.filter(e => e.kind === 'fence').flatMap(solids)) for (let k = 0; k <= 20; k++) { const u = -b[2] + b[2] * k / 10, x = b[0] + u * Math.cos(b[6]), z = b[1] - u * Math.sin(b[6]); if (city.pavedAt(x, z) !== P.CBD.walk) bad.push(['fence off its block', c.i, c.j, +x.toFixed(1), +z.toFixed(1)]); if (c.drives.some(d => x > d[0] && x < d[1] && z > d[2] && z < d[3])) bad.push(['fence on a drive', c.i, c.j, +x.toFixed(1), +z.toFixed(1)]); if (c.buildings.some(q => q.tiers.some(t => !t.y0 && P.within(t.runs, x, z, 0.15)))) bad.push(['fence in a building', c.i, c.j, +x.toFixed(1), +z.toFixed(1)]); }
    }
    for (const k of ['car', 'van']) for (const { data } of [city.props[k]]) for (let i = 0; i < data.length; i += 5) { const hz = k === 'car' ? 2.2 : 2.5, hx = 0.95, s = Math.sin(data[i + 3]), q = Math.cos(data[i + 3]); for (const [u, v] of [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [0, 0]]) { const x = data[i] + u * q + v * s, z = data[i + 2] - u * s + v * q, c = city.cells[C.cellIndex(x, z)]; if (c?.buildings.some(b => b.tiers.some(t => !t.y0 && P.within(t.runs, x, z)))) bad.push([k + ' in a building', +x.toFixed(1), +z.toFixed(1)]); const e = c?.extras.flatMap(solids).find(b => hits(['', ...b], x, z, 0)); if (e) bad.push([k + ' in a structure', c.i, c.j, +x.toFixed(1), +z.toFixed(1)]); } }
    // storeys: counted from the height, the ground floor is one.
    const B = city.buildings, count = p => B.filter(p).length, storeys = b => 1 + Math.round((b.h - P.CBD.shop) / P.CBD.floor), kind = b => city.cells[b.cell].special, range = l => [Math.min(...l), Math.max(...l)];
    const mansions = B.filter(b => kind(b) === 'mansions'), flats = B.filter(b => b.flats), courts = gardens.filter(c => c.special === 'mansions' && c.court && (c.court[1] - c.court[0]) * (c.court[3] - c.court[2]) > 1200 && c.extras.filter(e => C.contains(P.rect(...c.court), e.x, e.z)).length > 20).length;
    const row = { mansions: mansions.length, mansionStoreys: range(mansions.map(storeys)), courtGardens: courts, entrances: count(b => kind(b) === 'mansions' && ['canopy', 'portico'].includes(b.doors)), roofGardens: count(b => kind(b) === 'mansions' && b.garden), palettes: new Set(mansions.map(b => b.family)).size,
        townhouses: count(b => b.quiet && Math.min(b.w, b.d) < 9), corners: count(b => ringOf(b) === 'suburb' && b.front < 0), flats: flats.length, flatStoreys: range(flats.map(storeys)), shopParade: count(b => kind(b) === 'parade' && b.type === 'mixed'), shopFloors: count(b => ringOf(b) === 'suburb' && b.type === 'mixed'), school: count(b => b.use === 'school'), church: count(b => b.use === 'church'), sports: city.cells.filter(c => c.special === 'sports').length, houses: count(b => b.type === 'house' || b.villa) };
    gate('CB3 outskirts', !bad.length && bare / points < 0.01 && worst[1] < 0.04 && row.mansions >= 24 && row.mansionStoreys[0] >= 6 && row.mansionStoreys[1] <= 9 && row.courtGardens === 4 && row.entrances >= 20 && row.roofGardens >= 12 && row.palettes >= 4 && row.townhouses >= 40 && row.corners >= 40 && row.flats >= 6 && row.flatStoreys[0] >= 4 && row.flatStoreys[1] <= 6 && row.shopParade >= 24 && row.shopFloors >= 60 && row.school && row.church && row.sports && !row.houses, { lawnPoints: points, bare: +(bare / points).toFixed(4), worst, holes, fenceMetres: Math.round(fences), ...row, parked: city.props.car.count + city.props.van.count, bad: bad.slice(0, 10), badCount: bad.length });
}

// ---- CB3 street (L3a-3): cars parked at the kerbs stand clear of lanes, crossings, stop lines, junctions, masts and
// each other; the furniture of the pavements stands on them, off doors; Lantern Square and the signs exist.
if (wanted('CB3') && city.signals) {
    const bad = [], cars = [], L = await import('../../js/world2/cbd/signs.js').catch(() => null), corners = (x, z, ry, hx, hz) => { const s = Math.sin(ry), c = Math.cos(ry); return [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz], [0, -hz], [0, hz], [-hx, 0], [hx, 0]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); };
    for (const k of ['car', 'van']) { const { data } = city.props[k]; for (let i = 0; i < data.length; i += 5) { const c = { x: data[i], z: data[i + 2], ry: data[i + 3], hx: k === 'car' ? 0.92 : 1, hz: k === 'car' ? 2.2 : 2.5 }; c.p = corners(c.x, c.z, c.ry, c.hx, c.hz); if (city.pavedAt(c.x, c.z) === P.CBD.road) cars.push(c); } }
    const note = (why, x, z) => bad.push([why, +x.toFixed(1), +z.toFixed(1)]), { LANES } = await import('../../js/world2/cbd/signals.js');
    let nearest = 99;
    for (const c of cars) {
        if (c.p.some(p => city.pavedAt(...p) !== P.CBD.road)) note('car over the kerb', c.x, c.z);
        const s = city.streets.find(s => s.half >= 7 && !s.id.startsWith('diagonal') && (s.a[0] === s.b[0] ? Math.abs(c.x - s.a[0]) <= s.half && c.z > s.a[1] && c.z < s.b[1] : Math.abs(c.z - s.a[1]) <= s.half && c.x > s.a[0] && c.x < s.b[0]));
        if (!s) { note('car off every street', c.x, c.z); continue; }
        // The nearest lane keeps 1 m each side of its centre, a car's width.
        const v = s.a[0] === s.b[0], inner = Math.min(...c.p.map(p => Math.abs(v ? p[0] - s.a[0] : p[1] - s.a[1]))); if (inner - LANES[s.half].at(-1) < 1.2) note('car in a lane', c.x, c.z);
        const right = v ? (c.x > s.a[0] ? Math.PI : 0) : (c.z > s.a[1] ? Math.PI / 2 : -Math.PI / 2); if (Math.abs(Math.sin((c.ry - right) / 2)) > 0.01) note('car against the traffic', c.x, c.z);
        for (const q of city.signals) { if (Math.hypot(q.x - c.x, q.z - c.z) > 60) continue; for (const a of q.approaches) for (const p of c.p) { const d = -((p[0] - q.x) * a.heading[0] + (p[1] - q.z) * a.heading[1]), o = Math.abs((p[0] - q.x) * a.heading[1] - (p[1] - q.z) * a.heading[0]); if (o < a.half && d > 0 && d < a.stop + 0.7) { note('car on a stop line or crossing', c.x, c.z); break; } } for (const m of q.poles) if (Math.hypot(m.x - c.x, m.z - c.z) < 2.4 && corners(c.x, c.z, c.ry, c.hx, c.hz).some(p => Math.hypot(p[0] - m.x, p[1] - m.z) < 0.4)) note('car at a mast', c.x, c.z); }
    }
    const grid = new Map(); for (const c of cars) { const k = Math.round(c.x / 8) * 1000 + Math.round(c.z / 8); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); }
    for (const c of cars) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of grid.get((Math.round(c.x / 8) + i) * 1000 + Math.round(c.z / 8) + j) || []) if (q !== c) { const along = Math.abs((q.x - c.x) * Math.sin(c.ry) + (q.z - c.z) * Math.cos(c.ry)) - q.hz - c.hz, side = Math.abs((q.x - c.x) * Math.cos(c.ry) - (q.z - c.z) * Math.sin(c.ry)); if (side < 1.8) nearest = Math.min(nearest, along); }
    if (nearest < 0.5) note('cars bumper to bumper', nearest, 0);
    // Furniture.
    const KIND = ['hydrant', 'postbox', 'newsstand', 'busstop', 'subway', 'clock', 'kiosk', 'beacon', 'flag'], kinds = Object.fromEntries(KIND.map(k => [k, 0])), signs = {}, crowns = {};
    for (const c of city.cells) {
        const own = c.extras.filter(e => KIND.includes(e.kind) && !c.park && c.type !== 'S');
        for (const e of own) {
            kinds[e.kind]++;
            const mine = boxesOf({ extras: [e] });
            for (const b of solids(e)) { for (const [x, z] of corners(b[0], b[1], b[6], b[2], b[3])) { if (city.pavedAt(x, z) !== P.CBD.walk) note(e.kind + ' off the pavement', x, z); if (c.buildings.some(q => q.tiers.some(t => !t.y0 && P.within(t.runs, x, z)))) note(e.kind + ' in a building', x, z); if (c.type !== 'D' && c.entrances.some(q => Math.hypot(q.x + q.n[0] * 1.6 - x, q.z + q.n[1] * 1.6 - z) < 1.1)) note(e.kind + ' at a door', x, z); } }
            for (const k of ['tree', 'lamp', 'bench', 'bin', 'bollard', 'signal']) { const { data, start } = city.props[k]; for (let i = start[c.id] * 5; i < start[c.id + 1] * 5; i += 5) if (mine.some(b => hits(b, data[i], data[i + 2], k === 'bench' ? 0.35 : 0.15))) note(`${k} in ${e.kind}`, data[i], data[i + 2]); }
        }
        for (const b of c.buildings) { for (const s of b.ads || []) signs[s.k] = (signs[s.k] || 0) + 1; if (b.deco) { crowns[b.crown] = (crowns[b.crown] || 0) + 1; if (b.tiers.length < 3) note('tower without setbacks', b.x, b.z); } }
    }
    const urban = city.buildings.filter(b => ['core', 'mid'].includes(city.cells[b.cell].ring) && b.h > 40), deco = urban.filter(b => b.deco).length, glass = urban.filter(b => b.type === 'glass').length, tanks = city.buildings.filter(b => b.tank).length;
    gate('CB3 street', !!L && !bad.length && cars.length > 600 && deco > glass && Object.keys(crowns).length === 4 && signs.marquee >= 3 && signs.blade >= 25 && signs.board >= 15 && signs.screen >= 5 && KIND.every(k => kinds[k] >= (k === 'beacon' ? 1 : k === 'clock' ? 2 : 6)), { kerbCars: cars.length, closest: +nearest.toFixed(2), kinds, signs, towers: { deco, glass, landmark: urban.filter(b => b.landmark).length }, crowns, tanks, bad: bad.slice(0, 12), badCount: bad.length });
}

// ---- CB12 (L3a-4)
if (wanted('CB12')) {
    const PUBLIC = ['school', 'church', 'club', 'civic', 'theatre'], B = city.buildings, alone = [], frozen = [], tally = (l, f) => l.reduce((o, e) => (o[f(e)] = (o[f(e)] || 0) + 1, o), {});
    const storeys = b => b.type === 'house' || b.type === 'home' ? Math.max(b.floors, ...b.tiers.map(t => t.floors || 0)) : b.type === 'glass' ? Math.round(b.h / P.CBD.storey) : 1 + Math.round((b.h - P.CBD.shop) / P.CBD.floor);
    const ground = b => b.tiers.filter(t => !t.y0), size = b => ground(b).reduce((n, t) => n + Math.abs(C.area(t.poly)), 0);
    // A shared wall: two ground-floor walls back to back (within 5 cm) over at least 4 m.
    const shares = (a, b) => ground(a).some(t => t.runs.some(r => ground(b).some(u => u.runs.some(q => {
        if (r.n[0] * q.n[0] + r.n[1] * q.n[1] > -0.999 || Math.abs((q.a[0] - r.a[0]) * r.n[0] + (q.a[1] - r.a[1]) * r.n[1]) > 0.05) return false;
        const s = p => (p[0] - r.a[0]) * r.u[0] + (p[1] - r.a[1]) * r.u[1], [x, y] = [s(q.a), s(q.b)]; return Math.min(r.len, Math.max(x, y)) - Math.max(0, Math.min(x, y)) >= 4;
    }))));
    let residential = 0, walled = 0, large = 0;
    for (const b of B) {
        if (PUBLIC.includes(b.use)) continue;
        residential++;
        const wall = B.some(o => o !== b && o.r[0] < b.r[1] + 0.1 && o.r[1] > b.r[0] - 0.1 && o.r[2] < b.r[3] + 0.1 && o.r[3] > b.r[2] - 0.1 && shares(b, o)), big = storeys(b) >= 4 && size(b) >= 299.9;
        if (wall) walled++; if (big) large++;
        // The L3a-1 demo block is frozen by its own gate (CB3 demoUnchanged): its narrow houses are listed, not failed.
        if (!wall && !big) (city.cells[b.cell].type === 'D' ? frozen : alone).push([b.id, b.type, storeys(b), Math.round(size(b))]);
    }
    // Colliders in the first 6 m of a park. `y` counts from the terrain base, the kerb stands at lift().
    const boxes = C.colliders(city).flatMap(g => { const out = []; for (let i = 0; i < g.items.length; i += 7) out.push(g.items.subarray(i, i + 7)); return out; }), parks = [], walls = [];
    const FURNITURE = ['table', 'urn'];
    for (const c of city.cells.filter(c => c.park)) {
        const [x0, x1, z0, z1] = c.slab, D = 6, ok = [];
        for (const k of ['tree', 'lamp', 'bench', 'bin', 'bollard', 'signal']) { const { data, start } = city.props[k]; for (let i = start[c.id] * 5; i < start[c.id + 1] * 5; i += 5) ok.push([data[i], data[i + 2]]); }
        for (const e of c.extras) if (FURNITURE.includes(e.kind)) for (const s of solids(e)) ok.push([s[0], s[1]]);
        const tall = boxes.filter(b => { const h = b[6] ? Math.hypot(b[3], b[5]) : 0, hx = h || b[3], hz = h || b[5]; return b[0] + hx > x0 && b[0] - hx < x1 && b[2] + hz > z0 && b[2] - hz < z1 && b[1] + b[4] - city.lift(b[0], b[2]) > 0.3; });
        const inside = (b, x, z, m) => { const dx = x - b[0], dz = z - b[2], s = Math.sin(b[6]), q = Math.cos(b[6]); return Math.abs(dx * q - dz * s) < b[3] + m && Math.abs(dx * s + dz * q) < b[5] + m; };
        let n = 0;
        for (const b of tall) {
            let edge = false; const steps = Math.ceil(b[3] / 0.5);
            for (let k = -steps; k <= steps && !edge; k++) for (const w of [-b[5], b[5]]) { const u = b[3] * k / steps, x = b[0] + u * Math.cos(b[6]) + w * Math.sin(b[6]), z = b[2] - u * Math.sin(b[6]) + w * Math.cos(b[6]), d = Math.min(x - x0, x1 - x, z - z0, z1 - z); if (d > 0 && d < D) edge = true; }
            if (edge && !ok.some(p => Math.hypot(p[0] - b[0], p[1] - b[2]) < 0.02)) { n++; if (walls.length < 10) walls.push([c.park.name, +b[0].toFixed(1), +b[2].toFixed(1), +(2 * Math.max(b[3], b[5])).toFixed(1) + ' m long', +(b[1] + b[4]).toFixed(2) + ' m high']); }
        }
        // Someone 0.7 m wide walks from the kerb 8 m straight in, every half metre of all four sides.
        let free = 0, lines = 0, longest = 0;
        for (const [a, b, at] of [[x0, x1, (t, d) => [t, z0 + d]], [x0, x1, (t, d) => [t, z1 - d]], [z0, z1, (t, d) => [x0 + d, t]], [z0, z1, (t, d) => [x1 - d, t]]]) { let shut = 0; for (let t = a + 3; t <= b - 3; t += 0.5) { let hit = false; for (let d = 0.4; d < 8 && !hit; d += 0.3) { const [x, z] = at(t, d); hit = tall.some(q => inside(q, x, z, 0.35)); } lines++; if (hit) longest = Math.max(longest, ++shut * 0.5); else { free++; shut = 0; } } }
        parks.push({ name: c.park.name, walls: n, fences: c.extras.filter(e => e.kind === 'fence' && e.h > 0.3 || e.kind === 'gate').length, openShare: +(free / lines).toFixed(3), longestBlocked: longest });
    }
    gate('CB12', !alone.length && residential >= 250 && parks.length >= 7 && parks.every(p => !p.walls && !p.fences && p.openShare >= 0.8 && p.longestBlocked <= 3), { residential, sharesWall: walled, large, detached: alone.length, byType: tally(alone, a => a[1]), sample: alone.slice(0, 8), frozenDemo: frozen, parks, walls });
}

// ---- CB11
if (wanted('CB11')) {
    let L = null; try { L = await import('../../js/world2/cbd/signals.js'); } catch { /* a build without lights */ }
    if (!L || !city.signals?.length) gate('CB11', false, { signals: 0 });
    else {
        const bad = [], note = (...m) => { if (bad.length < 400) bad.push(m.join(' ')); }, walk = (x, z) => city.pavedAt(x, z) === P.CBD.walk, road = (x, z) => city.pavedAt(x, z) === P.CBD.road;
        // The cycle, every 0.25 s for two cycles from a time that is not zero.
        const cycles = new Set(); let overlaps = 0, walkConflicts = 0, longestRed = 0;
        for (const s of city.signals) {
            const seen = Object.fromEntries(s.groups.map(g => [g, ''])), red = Object.fromEntries(s.groups.map(g => [g, 0])); cycles.add(s.cycle);
            for (let t = 1000; t < 1000 + 2 * s.cycle; t += 0.25) {
                const now = L.signalState(city.signals, s.id, t), open = s.groups.filter(g => now[g] !== 'red');
                if (open.length > 1) { overlaps++; if (open.includes('walk')) walkConflicts++; }
                for (const g of s.groups) { if (!['red', 'yellow', 'green'].includes(now[g])) note(s.id, g, 'shows', now[g]); const c = now[g][0]; if (seen[g].at(-1) !== c) seen[g] += c; red[g] = c === 'r' ? red[g] + 0.25 : 0; longestRed = Math.max(longestRed, red[g]); }
                if (JSON.stringify(now) !== JSON.stringify(L.signalState(city.signals, s.id, t + s.cycle))) note(s.id, 'does not repeat');
            }
            for (const g of s.groups) if (!/^r?(gyr)*(g|gy)?$/.test(seen[g].replace(/^y/, '')) || !seen[g].includes('gyr')) note(s.id, g, 'runs', seen[g]);
            if (!s.groups.includes('walk') || s.phases.some(p => p.yellow < 3 || p.green < 7)) note(s.id, 'has too short a phase');
            for (const a of s.approaches) {
                const [x0, z0, x1, z1] = a.stopLine || [], n = [a.heading[1], -a.heading[0]], from = (x, z) => -((x - s.x) * a.heading[0] + (z - s.z) * a.heading[1]);
                if (!a.stopLine || !road((x0 + x1) / 2, (z0 + z1) / 2) || !road(x0, z0) || !road(x1, z1)) { note(s.id, a.arm, 'has no stop line on the road'); continue; }
                // To the right of the middle of the street as the driver sees it, outside the crossing.
                if (![[x0, z0], [x1, z1]].every(([x, z]) => -((x - s.x) * n[0] + (z - s.z) * n[1]) > 0.3)) note(s.id, a.arm, 'has its stop line on the wrong side');
                const c = city.crossings.find(q => q.id === a.crossing);
                if (c && from(x0, z0) < from(...c.centre) + c.width / 2 + 0.3) note(s.id, a.arm, 'stops on the crossing');
                if (!a.pole || road(...a.pole)) note(s.id, a.arm, 'has no mast off the road'); else if (!s.poles.some(p => p.group === a.group && p.x === a.pole[0])) note(s.id, a.arm, 'mast of another group');
                if (!s.groups.includes(a.group)) note(s.id, a.arm, 'has no group');
            }
        }
        for (const c of city.crossings) for (const e of [c.a, c.b]) { const l = Math.hypot(e[0] - c.centre[0], e[1] - c.centre[1]), x = e[0] + (e[0] - c.centre[0]) / l * 0.6, z = e[1] + (e[1] - c.centre[1]) / l * 0.6; if (!walk(x, z)) note(c.id, 'does not end on a pavement'); }
        const marks = city.props.signal;
        if (marks.count !== city.signals.reduce((n, s) => n + s.poles.length, 0)) note('masts drawn', marks.count);
        // The graph.
        const g = L.laneGraph(city), again = JSON.stringify(L.laneGraph(C.planCity(heightAt))) === JSON.stringify(g), out = g.nodes.map(() => []), into = g.nodes.map(() => []), country = new Set(city.roads.map(r => r.id));
        for (const l of g.lanes) { out[l.from].push(l.to); into[l.to].push(l.from); }
        const reach = a => { const q = [0], v = new Set(q); while (q.length) for (const m of a[q.pop()]) if (!v.has(m)) { v.add(m); q.push(m); } return v.size; };
        const reached = [reach(out), reach(into)];
        for (const l of g.lanes) {
            const a = g.nodes[l.from], b = g.nodes[l.to], p = l.pts[0], q = l.pts.at(-1);
            if (Math.hypot(a.x - p[0], a.z - p[1]) > 0.02 || Math.hypot(b.x - q[0], b.z - q[1]) > 0.02) note('lane', l.id, 'does not meet its nodes');
            if (l.way !== 'back' && !country.has(l.street)) for (let i = 1; i < l.pts.length; i++) for (let k = 0, n = Math.ceil(Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]) / 2); k <= n; k++) { const x = l.pts[i - 1][0] + (l.pts[i][0] - l.pts[i - 1][0]) * k / n, z = l.pts[i - 1][1] + (l.pts[i][1] - l.pts[i - 1][1]) * k / n; if (!road(x, z) && !(city.pavedAt(x, z) === null && Math.hypot(x - q[0], z - q[1]) + Math.hypot(x - p[0], z - p[1]) < 24)) { note('lane', l.id, l.way || l.street, 'leaves the road at', x.toFixed(1), z.toFixed(1)); break; } }
            if (l.signal && l.kind === 'street') { const s = city.signals.find(s => s.id === l.signal), a = s?.approaches.find(a => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return a.heading[0] * (q[0] - p[0]) / d + a.heading[1] * (q[1] - p[1]) / d > 0.97; }); if (!a || a.group !== l.group) note('lane', l.id, 'has no approach'); else { const [x0, z0, x1, z1] = a.stopLine, d = (x, z) => x * a.heading[0] + z * a.heading[1], e = d(x0, z0) - d(...q), t = ((q[0] - x0) * (x1 - x0) + (q[1] - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2); if (e < 0.2 || e > 2 || t < 0 || t > 1) note('lane', l.id, 'does not end at its stop line'); } }
        }
        const covered = city.signals.every(s => s.approaches.every(a => g.lanes.some(l => l.kind === 'street' && l.signal === s.id && l.group === a.group)));
        if (g.crossings.some(c => !c.lanes.length)) note('a crossing meets no lane');
        gate('CB11', !bad.length && !overlaps && city.signals.length >= 40 && covered && again && reached.every(n => n === g.nodes.length), { signals: city.signals.length, approaches: city.signals.reduce((n, s) => n + s.approaches.length, 0), stopLines: city.signals.reduce((n, s) => n + s.stopLines.length, 0), masts: marks.count, crossings: g.crossings.length, cycles: [...cycles], longestRed, overlaps, walkConflicts, nodes: g.nodes.length, lanes: g.lanes.length, turns: g.lanes.filter(l => l.kind === 'turn').length, reached, repeat: again, bad: bad.slice(0, 12), badCount: bad.length });
    }
}

// ---- CB3 near
if (wanted('CB3')) {
    const list = G.bands(city.buildings, BASE), most = {}, R = P.CBD.near + P.CBD.hysteresis;
    const grid = new Map(); for (const b of list) { const k = Math.floor(b.x / 60) * 4096 + Math.floor(b.z / 60); if (!grid.has(k)) grid.set(k, []); b.sum = b.items.reduce((o, i) => (o[i[0]] = (o[i[0]] || 0) + 1, o), {}); grid.get(k).push(b); }
    let views = 0;
    for (let x = -780; x <= 330; x += 15) for (let z = -700; z <= 300; z += 15) for (const h of [3, 30, 70, 120]) {
        const n = {}; views++;
        for (let i = Math.floor(x / 60) - 3; i <= Math.floor(x / 60) + 3; i++) for (let j = Math.floor(z / 60) - 3; j <= Math.floor(z / 60) + 3; j++) for (const b of grid.get(i * 4096 + j) || []) {
            const dx = x - b.x, dy = BASE + h - b.y, dz = z - b.z, face = dx * b.n[0] + dz * b.n[1];
            if (face > -2 && Math.hypot(face, Math.max(0, Math.abs(dx * b.u[0] + dz * b.u[1]) - b.hw), Math.max(0, Math.abs(dy) - b.hy)) < R) for (const k in b.sum) n[k] = (n[k] || 0) + b.sum[k];
        }
        for (const k in n) most[k] = Math.max(most[k] || 0, n[k]);
    }
    // The street furniture round the player: the pools of index.js, the same grid.
    const pools = {};
    for (const [id, [kind, r, cap, variant]] of Object.entries(X.PROPS || {})) {
        const { data, count } = city.props[kind], width = city.props[kind].width || 5, cells = new Map(), key = (i, j) => i * 4096 + j; let top = 0;
        for (let i = 0; i < count; i++) if (kind === 'set' ? SHOP.poolsOf(SHOP.SET_KINDS[data[i * width + 4]]).includes(id) : !variant || data[i * width + 4] === variant) { const k = key(Math.floor(data[i * width] / 50), Math.floor(data[i * width + 2] / 50)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(data[i * width], data[i * width + 2]); }
        for (let x = -900; x <= 420; x += 15) for (let z = -940; z <= 380; z += 15) { let n = 0; for (let i = Math.floor((x - r) / 50); i <= (x + r) / 50; i++) for (let j = Math.floor((z - r) / 50); j <= (z + r) / 50; j++) { const l = cells.get(key(i, j)); if (l) for (let q = 0; q < l.length; q += 2) if ((l[q] - x) ** 2 + (l[q + 1] - z) ** 2 < r * r) n++; } top = Math.max(top, n); }
        pools[id] = [top, cap];
    }
    gate('CB3 near', Object.entries(X.CAP).every(([k, c]) => (most[k] || 0) <= c) && Object.values(pools).length > 0 && Object.values(pools).every(([n, cap]) => n <= cap), { views, most, capacity: X.CAP, pools });
}

// ---- CB10
if (wanted('CB10')) {
    const parts = await kitParts(), levels = {
        silhouette: (g, b) => R.silhouette(g, b, BASE), walls: (g, b) => { for (const _ of G.shell(g, [b], BASE, true)); }, 'walls low': (g, b) => { for (const _ of G.shell(g, [b], BASE, false)); },
        full: (g, b) => { for (const _ of G.shell(g, [b], BASE, true)); for (const _ of G.detail(g, [b], BASE, parts)); }, 'full without kit': (g, b) => { for (const _ of G.shell(g, [b], BASE, true)); for (const _ of G.detail(g, [b], BASE, null)); },
        'full low': (g, b) => { for (const _ of G.shell(g, [b], BASE, false)); for (const _ of G.detail(g, [b], BASE, null)); } };
    const out = {}, sample = [];
    for (const [level, make] of Object.entries(levels)) {
        const r = out[level] = { buildings: 0, pieces: 0, loose: 0, inBuildings: 0, largest: 0 };
        for (const b of city.buildings) {
            const g = new G.Geo(6000), up = BASE + (b.lift || 0); make(g, b);
            const f = floating(g.pos, g.i, 0, g.n, (x, z) => Math.max(up, BASE + Math.max(city.floorAt(x, z) ?? -99, city.ground(x, z))));
            r.buildings++; r.pieces += f.pieces; r.loose += f.loose.length; if (f.loose.length) r.inBuildings++;
            for (const l of f.loose) { const size = Math.max(...l.hi.map((v, k) => v - l.lo[k])); if (size > r.largest) { r.largest = +size.toFixed(1); sample.push([level, b.id, +size.toFixed(1), l.lo, l.hi]); } }
        }
    }
    // Instanced bays: each part of an archetype hangs together with its back edge (z 0 = the wall line), and
    // every instance stands on the wall of a tier of its own building.
    const near = { archetypes: G.ARCH.length, looseParts: [], instances: 0, offWall: 0 };
    for (const id of G.PROPS) for (const fine of [true, false]) { const g = G.prop(id, fine), f = floating(g.pos, g.i, 0, g.n, () => 0.02); if (f.loose.length) near.looseParts.push([id, fine, f.loose.length, f.loose[0].lo, f.loose[0].hi]); }
    for (const id of G.ARCH) { const g = G.archetype(parts, id), at = g.pos.slice(); for (let i = 0; i < g.count; i++) { at[i * 3 + 1] = g.pos[i * 3 + 2]; at[i * 3 + 2] = -g.pos[i * 3 + 1]; } const f = floating(at, g.i, 0, g.n, () => 0.02); if (f.loose.length) near.looseParts.push([id, f.loose.length]); }
    for (const b of city.buildings) for (const l of G.bands([b], BASE)) for (const it of l.items) {
        near.instances++;
        const y = it[2] - BASE - (b.lift || 0);
        if (!b.tiers.some(t => y > t.y0 - 0.2 && y < t.y1 + 0.2 && t.runs.some(r => { const dx = it[1] - r.a[0], dz = it[3] - r.a[1], s = dx * r.u[0] + dz * r.u[1]; return Math.abs(dx * r.n[0] + dz * r.n[1]) < 0.05 && s > -0.05 && s < r.len + 0.05; }))) near.offWall++;
    }
    // Structures of the blocks (fountains, fences, kiosks ...): the same rule, one by one.
    const extras = { structures: 0, loose: 0, kinds: {} };
    for (const c of city.cells) for (const e of c.extras) for (const fine of [true, false]) { const g = new G.Geo(500); S.structure(g, e, BASE, fine); extras.structures++; const f = floating(g.pos, g.i, 0, g.n, (x, z) => BASE + (e.lift || 0) + P.CBD.walk); if (f.loose.length) { extras.loose += f.loose.length; extras.kinds[e.kind] = (extras.kinds[e.kind] || 0) + 1; } }
    gate('CB10', Object.values(out).every(r => !r.loose && r.buildings === city.buildings.length) && !near.looseParts.length && !near.offWall && !extras.loose, { reach: 0.06, levels: out, near, extras, sample: sample.slice(-4) });
}

// ---- CB4
if (wanted('CB4')) {
    const digest = () => {
        const c = C.planCity(heightAt), h = createHash('sha256').update(JSON.stringify([P.planBlock(), c.cells, c.lines, c.asphalt, c.roads, Object.values(c.props).map(p => Buffer.from(p.data.buffer).toString('base64')), C.colliders(c).map(s => [...s.items, s.prisms]), C.mapLayer(c), G.bands(c.buildings, BASE)]));
        for (const m of [last(R.groundSteps(c)), last(R.skylineSteps(c)), ...c.cells.filter(q => q.buildings.length).map(q => blockMesh(q, true))]) { const g = m.build(T); for (const a of [...Object.values(g.attributes), g.index]) h.update(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength)); }
        return h.digest('hex');
    };
    const a = digest(), b = digest();
    let random = 0;
    const { readFileSync, readdirSync } = await import('node:fs'), dir = new URL('../../js/world2/cbd/', import.meta.url);
    for (const f of readdirSync(dir)) random += (readFileSync(new URL(f, dir), 'utf8').match(/Math\.random|Date\.now|new Date/g) || []).length;
    gate('CB4', a === b && !random, { digest: a.slice(0, 16), repeat: b.slice(0, 16), randomSources: random });
}
process.exit(failed ? 1 : 0);
