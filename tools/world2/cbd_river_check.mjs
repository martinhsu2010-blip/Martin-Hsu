// T-032 L3b-1 gates of the great river that need no browser. Usage: node tools/world2/cbd_river_check.mjs [R1,R2] [--baseline]
// (repository root; all gates, or the named ones). --baseline measures the code of BASE: R1-R4 must fail there.
// R1 without the river plan the terrain grid and the water data equal BASE; with it no node outside the plan's box changes.
// R2 shape, measured from waterAt() and heightAt() alone, every 10 m for x -520..380: one level sheet 190-260 m wide at
//    level 0, 3-5 m deep in the middle, at least 1.5 m within 6 m of the walls, a walk within 3 m of the water on both
//    banks, a smooth south bank, no step or gap where the river meets the old lagoon; one source: the minimap layer, the
//    world preview and the section of the plan agree with the terrain.
// R3 no road, rail, town or building of the city is cut, submerged or left hanging: the ground under every sample of all
//    of them is unchanged and dry; no road in x -480..400, z 335..620.
// R4 (static part; the rest is in cbd_river_check.py) a swimmer is never more than 45 m from a way out along either bank
//    and the island; every way out leads up to a walk; steps, walks, decks and island are solid under every point of
//    their floors; boats, buoys and the course of the tour boats are clear of exits, piers and each other.
// R7 the furniture pools of the city hold the furniture of the banks for every camera position; two builds are identical;
//    finite geometry with unit normals; the drawn stone is where floorAt() says.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const BASE = '2311851';
const args = process.argv.slice(2), baseline = args.includes('--baseline'), only = (args.find(a => !a.startsWith('--')) || '').split(',').filter(Boolean), wanted = g => !only.length || only.includes(g);
let failed = 0;
const gate = (name, ok, detail) => { console.log(name, ok ? 'PASS' : 'FAIL', JSON.stringify(detail)); if (!ok) failed++; };
const hash = (...a) => { const h = createHash('sha256'); for (const x of a) h.update(typeof x === 'string' ? x : new Uint8Array(x.buffer, x.byteOffset, x.byteLength)); return h.digest('hex').slice(0, 16); };
const r2 = v => +v.toFixed(2);

// The code of BASE, unpacked beside the real one.
const temp = mkdtempSync(join(tmpdir(), 'river-'));
process.on('exit', () => rmSync(temp, { recursive: true, force: true }));
execFileSync('sh', ['-c', `git archive ${BASE} js/world2 | tar -x -C "${temp}"`]);
for (const d of ['libs', 'node_modules']) if (existsSync(d)) symlinkSync(resolve(d), join(temp, d));
const from = (root, f) => import(pathToFileURL(join(root, 'js/world2', f)).href);
const load = async root => { const [terrain, water, clip, roads] = await Promise.all(['terrain.js', 'water.js', 'clipmap.js', 'roads.js'].map(f => from(root, f))); return { terrain, water, clip, roads }; };
const old = await load(temp), now = baseline ? old : await load(resolve('.'));
let plan = null;
try { plan = await from(baseline ? temp : resolve('.'), 'river/world.js'); } catch (e) { plan = null; }
const roads = { roads: old.roads.ROADS2, junctions: old.roads.JUNCTIONS };
const was = old.terrain.bakeTerrain(roads), off = now.terrain.bakeTerrain(roads), on = now.terrain.bakeTerrain(roads);
if (plan) plan.dig(on);
const { GRID } = now.terrain.GRID ? now.terrain : await from(resolve('.'), 'grid.js');
const heightAt = on.heightAt, data = now.water.createWaterData(on), rec = { flow: [0, 0] };
if (plan) data.waterAt = plan.riverWaterAt(data.waterAt, heightAt);
const water = (x, z) => data.waterAt(x, z, rec);

if (wanted('R1')) {
    const sample = (mod, t) => { const d = mod.createWaterData(t), v = []; for (let x = -1500; x <= 1500; x += 11) for (let z = -1400; z <= 1400; z += 13) { const w = d.waterAt(x, z); v.push(w ? w.level : -99, w ? w.depth : -99, w ? w.flow[0] : 0, w ? w.flow[1] : 0); } return hash(Float64Array.from(v), String(d.riverEndX), String(d.river2EndX)); };
    const grids = [was, off].map(t => hash(t.grid)), waters = [sample(old.water, was), sample(now.water, off)];
    let outside = 0, changed = 0;
    if (plan) for (let k = 0; k < was.grid.length; k++) if (was.grid[k] !== on.grid[k]) { changed++; const x = GRID.x0 + (k % GRID.nx) * GRID.step, z = GRID.z0 + Math.floor(k / GRID.nx) * GRID.step; if (x < plan.BOX.x0 || x > plan.BOX.x1 || z < plan.BOX.z0 || z > plan.BOX.z1) outside++; }
    gate('R1', !!plan && grids[0] === grids[1] && waters[0] === waters[1] && !outside && changed > 10000, { base: BASE, terrain: grids, water: waters, changedNodesWithFlag: changed, outsideTheBox: outside });
}

if (wanted('R2')) {
    // The longest stretch of level water across the river at x; stone in it (piers, steps, the island) does not end it.
    const { planCity } = await from(resolve('.'), 'cbd/city.js'), city = planCity(heightAt), paved = (x, z) => { const f = city.floorAt(x, z); return f === null ? null : f + city.base; };
    const floor = (x, z) => plan ? plan.floorAt(x, z) ?? (z < 346 ? paved(x, z) : null) : null, rows = [], bad = [];
    for (let x = -520; x <= 380; x += 10) {
        let best = null, a = null, level = true, deepest = 0, last = null;
        for (let z = 300; z <= 680; z += 0.5) {
            const w = water(x, z), wetHere = w && w.kind === 'sea' && w.level === 0;
            if (w && !wetHere) level = false;
            if (wetHere) { if (a === null) a = z; last = z; deepest = Math.max(deepest, w.depth); }
            else if (a !== null && (floor(x, z) === null || heightAt(x, z) > -1 && !(plan && plan.onIsland(x, z) > -1)) && z - last > 1) { if (!best || last - a > best[1] - best[0]) best = [a, last]; a = null; }
        }
        if (a !== null && (!best || last - a > best[1] - best[0])) best = [a, last];
        const [n, s] = best || [0, 0], depths = [];
        for (let z = n + 60; z <= s - 60; z += 4) if (!(plan && plan.onIsland(x, z) > -6)) depths.push(-heightAt(x, z));
        const nearWall = [n + 1.5, n + 3, n + 6, s - 1.5, s - 3, s - 6].map(z => floor(x, z) === null ? -heightAt(x, z) : 9);
        const walk = [[n, -1], [s, 1]].map(([z, d]) => { for (let q = 0; q <= 3; q += 0.25) { const f = floor(x, z + d * q); if (f !== null && f > 0.5) return q; } return null; });
        const row = { x, north: n, south: s, width: s - n, level, middle: depths.length ? [Math.min(...depths), Math.max(...depths)].map(r2) : null, wall: r2(Math.min(...nearWall)), walk };
        rows.push(row);
        if (!(row.width >= 190 && row.width <= 260) || !level || !depths.length || row.middle[0] < 3 || row.middle[1] > 5 || row.wall < 1.5 || walk.includes(null)) bad.push(row);
    }
    // The line of the south bank without its steps and quays, which stand up to 9 m into the river.
    const south = rows.map(r => plan ? plan.section(r.x).south : r.south), stray = Math.max(...rows.map((r, i) => Math.max(south[i] - r.south - 9.5, r.south - south[i] - 0.6))), bend = Math.max(...south.slice(2).map((v, i) => Math.abs(v - 2 * south[i + 1] + south[i])));
    // The seam with the lagoon: along five lines from x 300 to 430 the water stays level and never dry.
    let seam = 0, steps = 0;
    for (const z of [380, 420, 460, 500, 540]) for (let x = 300, p = null; x <= 430; x += 2) { const w = water(x, z), d = w && w.level === 0 ? w.depth : null; seam++; if (d === null || p !== null && Math.abs(d - p) > 0.6) steps++; p = d; }
    // One source: minimap outline and world preview against the terrain.
    let map = null, preview = null;
    if (plan) {
        const W = plan.mapLayer().water, inside = (x, z) => { let c = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const a = W[j], b = W[i]; if ((a[1] > z) !== (b[1] > z) && x - a[0] < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) c = !c; } return c; };
        let n = 0, wrong = 0;
        for (let x = -560; x <= 380; x += 12) for (let z = 352; z <= 590; z += 7) { const e = Math.min(Math.abs(z - plan.section(x).south), Math.abs(z - plan.section(x).north)); if (e < 6 || x < -500 && e < 40 || floor(x, z) !== null || plan.onIsland(x, z) > -4) continue; n++; if (inside(x, z) !== heightAt(x, z) < 0) wrong++; }
        map = { points: n, wrong };
        try {
            const b = readFileSync('tools/world_preview/island_river.bin'), m = new Int16Array(b.buffer, b.byteOffset, b.length / 2);
            let off = 0, count = 0;
            for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16; if (x > -700 && x < 480 && z > 300 && z < 700) { count++; if (Math.abs(m[j * 285 + i] / 10 - heightAt(x, z)) > 0.051) off++; } }
            preview = { nodes: count, off };
        } catch (e) { preview = { error: String(e.message).slice(0, 80) }; }
    }
    const widths = rows.map(r => r.width), at = x => rows.find(r => r.x === x);
    gate('R2', !bad.length && bend < 1.6 && stray <= 0 && !steps && map && map.points > 800 && !map.wrong && preview && !preview.off && preview.nodes > 1000, { sections: rows.length, width: [Math.min(...widths), Math.max(...widths)], bad: bad.length, badSample: bad.slice(0, 2), middle: [Math.min(...rows.map(r => r.middle ? r.middle[0] : 0)), Math.max(...rows.map(r => r.middle ? r.middle[1] : 0))], wallDepth: Math.min(...rows.map(r => r.wall)), bend, seam: { samples: seam, steps }, minimap: map, preview, at: [-500, -250, 0, 200, 380].map(x => { const r = at(x); return [x, r.north, r.south, r.width, ...(r.middle || [])]; }) });
}

if (wanted('R3')) {
    const { planRails } = await from(resolve('.'), 'rails.js'), { TOWNS } = await from(resolve('.'), 'towns/index.js'), { planCity } = await from(resolve('.'), 'cbd/city.js');
    const out = { roads: 0, rails: 0, towns: 0, buildings: 0, streets: 0 }, wrong = [];
    // Unchanged ground and no water above it.
    const test = (kind, id, x, z) => { out[kind]++; const w = water(x, z), flooded = w && w.level === 0 && heightAt(x, z) < 0 && !(was.heightAt(x, z) < 0); if (Math.abs(heightAt(x, z) - was.heightAt(x, z)) > 0.011 || flooded) { if (wrong.length < 8) wrong.push([kind, id, r2(x), r2(z), r2(heightAt(x, z) - was.heightAt(x, z))]); else wrong.more = true; } };
    let inRiver = 0;
    for (const r of old.roads.ROADS2) for (let i = 1; i < r.pts.length; i++) {
        const [a, b] = [r.pts[i - 1], r.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.ceil(l / 4), ux = -(b[1] - a[1]) / l, uz = (b[0] - a[0]) / l, half = (r.half || 6) + 1;
        for (let k = 0; k <= n; k++) for (const s of [-half, 0, half]) { const x = a[0] + (b[0] - a[0]) * k / n + ux * s, z = a[1] + (b[1] - a[1]) * k / n + uz * s; test('roads', r.id, x, z); if (x > -480 && x < 400 && z > 335 && z < 620) inRiver++; }
    }
    for (const p of planRails(old.roads.DECKS, old.roads.ROADS2).pieces) for (const q of [p.a, p.b]) test('rails', '', q[0], q[2]);
    for (const t of TOWNS) { for (const [x, z, , w, d] of t.map.buildings) for (const [a, b] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) test('towns', t.id, x + a * Math.max(w, d) / 2, z + b * Math.max(w, d) / 2); for (const [x0, z0, x1, z1] of t.map.streets) for (let k = 0; k <= 10; k++) test('towns', t.id, x0 + (x1 - x0) * k / 10, z0 + (z1 - z0) * k / 10); }
    const city = planCity(was.heightAt), city2 = planCity(heightAt);
    for (const b of city.buildings) for (let u = 0; u <= 1; u += 0.25) for (let v = 0; v <= 1; v += 0.25) test('buildings', b.index, b.r[0] + (b.r[1] - b.r[0]) * u, b.r[2] + (b.r[3] - b.r[2]) * v);
    for (let x = -480; x <= 372; x += 4) for (const z of [315, 320, 325]) test('streets', 'quay street', x, z);
    const same = JSON.stringify(city.buildings.map(b => [b.r, b.h, b.lift])) === JSON.stringify(city2.buildings.map(b => [b.r, b.h, b.lift])) && city.base === city2.base;
    // On main there is no river to cross them: the gate fails there because nothing separates the two banks.
    gate('R3', !!plan && !wrong.length && !inRiver && same && Object.values(out).every(n => n > 100), { samples: out, wrong, roadSamplesInTheRiver: inRiver, cityUnchanged: same, river: !!plan });
}

if (wanted('R4') && !plan) gate('R4 static', false, { error: 'no river' });
if (wanted('R4') && plan) {
    const { EXITS, FEATURES, LANDINGS, BOATS, BUOYS, HULL, LOOP, SHORE, ISLAND, RIVER2S, floorAt, south, islandHalf } = plan, solid = plan.solids();
    // Along the water's edge, every 4 m: metres to the nearest way out. A natural shore is one where it is a beach.
    const beach = (x, z) => { for (let a = 0; a < 6.28; a += 0.39) { let ok = true, dry = false; for (let q = 0, p = heightAt(x, z); q <= 9 && ok; q += 1) { const h = heightAt(x + q * Math.cos(a), z + q * Math.sin(a)); if (h - p > 1.1) ok = false; if (h > 0.05 && floorAt(x + q * Math.cos(a), z + q * Math.sin(a), 0) === null) dry = true; p = h; } if (ok && dry) return true; } return false; };
    const natural = [...SHORE.N, ...SHORE.S].filter(([x, z]) => beach(x, z)).map(([x, z]) => ({ x, z, side: x < -470 && z < 450 ? 'N' : 'S' }));
    for (let z = 350; z < 600; z += 10) for (let x = 400; x < 445; x += 4) if (heightAt(x, z) < 0 && heightAt(x + 4, z) > 0 && beach(x, z)) natural.push({ x, z, side: 'E' });
    const ways = [...EXITS, ...natural], far = { N: 0, S: 0, I: 0 };
    for (let x = RIVER2S.west; x <= 388; x += 4) for (const [side, z] of [['N', RIVER2S.north + 1], ['S', south(x) - 1]]) far[side] = Math.max(far[side], Math.min(...ways.filter(w => w.side !== 'I').map(w => Math.hypot(Math.max(0, Math.abs(w.x - x) - (w.half || 0)), w.z - z))));
    for (let k = -60; k <= 60; k += 3) for (const s of [-1, 1]) far.I = Math.max(far.I, Math.min(...EXITS.filter(w => w.side === 'I').map(w => Math.hypot(w.x - ISLAND.x - k, w.z - ISLAND.z - s * islandHalf(k)))));
    // Every flight: walk its line from the foot up; the rise per 0.25 m stays walkable and it ends dry.
    let climbs = 0; const broken = [];
    for (const e of EXITS) {
        let y = floorAt(e.x, e.z, 0), top = -9; const l = Math.hypot(e.tx - e.x, e.tz - e.z), n = Math.ceil(l / 0.25);
        const start = y; let ok = y !== null && y < -1.2;
        for (let k = 1; k <= n && ok; k++) { const f = floorAt(e.x + (e.tx - e.x) * k / n, e.z + (e.tz - e.z) * k / n, y + 1.22); if (f === null || f - y > 0.4) ok = false; else y = f; top = y; }
        if (ok && top > 0.7) climbs++; else broken.push([e.side, e.kind, r2(e.x), r2(e.z), start === null ? null : r2(start), r2(top)]);
    }
    // Under every point of every floor a solid whose top is at most 0.9 m below it (cars and falling bodies rest on it).
    const inBox = (b, x, z) => { const dx = x - b[0], dz = z - b[2], c = Math.cos(b[6]), s = Math.sin(b[6]); return Math.abs(dx * c - dz * s) <= b[3] + 0.02 && Math.abs(dx * s + dz * c) <= b[5] + 0.02; };
    const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i]; if ((a[1] > z) !== (b[1] > z) && x - a[0] < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) c = !c; } return c; };
    let floors = 0; const hollow = [], above = [];
    for (let x = -632; x <= 404; x += 2.37) for (let z = 324; z <= 626; z += 2.11) {
        const y = floorAt(x, z); if (y === null || y < -1.5) continue;
        floors++;
        let best = Math.max(heightAt(x, z), -99);
        for (const b of solid.boxes) if (Math.abs(b[0] - x) < 31 && Math.abs(b[2] - z) < 31 && inBox(b, x, z)) { const t = b[1] + b[4]; if (t <= y + 0.02) best = Math.max(best, t); }
        for (const [P, , t] of solid.prisms) if (t <= y + 0.02 && inPoly(P, x, z)) best = Math.max(best, t);
        // Not at the very rim, where a parapet stands and the round shapes are many-sided.
        if (y - best > 0.9 && [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].every(([e, h]) => floorAt(x + e, z + h) !== null)) hollow.push([r2(x), r2(z), r2(y), r2(best)]);
        if (heightAt(x, z) > y + 0.02) above.push([r2(x), r2(z), r2(y), r2(heightAt(x, z))]);
    }
    // Boats.
    const quad = (x, z, ry, w, l) => { const c = Math.cos(ry), s = Math.sin(ry); return [[-w, -l], [w, -l], [w, l], [-w, l]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); };
    const apart = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], nx = b[1] - a[1], nz = a[0] - b[0], l = Math.hypot(nx, nz), pa = A.map(p => (p[0] * nx + p[1] * nz) / l), pb = B.map(p => (p[0] * nx + p[1] * nz) / l); if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return true; } return false; };
    const hulls = BOATS.map(([k, x, z, ry]) => quad(x, z, ry, HULL[k][1], HULL[k][0])), clash = [];
    const stone = [...FEATURES, ...LANDINGS].flatMap(f => f.floors.map(r => { const c = Math.cos(f.ry), s = Math.sin(f.ry), u = (r[0] + r[1]) / 2, v = (r[2] + r[3]) / 2; return [f, quad(f.x + u * c + v * s, f.z - u * s + v * c, f.ry, (r[1] - r[0]) / 2, (r[3] - r[2]) / 2)]; }));
    hulls.forEach((H, i) => {
        for (let j = 0; j < i; j++) if (!apart(H, hulls[j])) clash.push(['boats', i, j]);
        for (const [f, q] of stone) if (!apart(H, q)) clash.push(['stone', BOATS[i][0], f.kind, r2(f.x)]);
        for (const e of EXITS) if (!apart(H, quad(e.x, e.z, 0, 0.7, 0.7))) clash.push(['exit', BOATS[i][0], r2(e.x)]);
        for (const p of H) if (!plan.wet(...p)) clash.push(['wall', BOATS[i][0], p.map(r2)]);
    });
    // The course of the tour boats (straight between the points: the curve stays within 3 m of it): 2.75 m of hull and 3 m of water.
    let room = Infinity;
    for (let i = 0; i < LOOP.length; i++) { const a = LOOP[i], b = LOOP[(i + 1) % LOOP.length]; for (let k = 0; k < 20; k++) { const x = a[0] + (b[0] - a[0]) * k / 20, z = a[1] + (b[1] - a[1]) * k / 20; const d = Math.min(-plan.onIsland(x, z), z - RIVER2S.north, south(x) - z, ...hulls.flat().map(p => Math.hypot(p[0] - x, p[1] - z)), ...stone.flatMap(s => s[1]).map(p => Math.hypot(p[0] - x, p[1] - z)), ...BUOYS.map(p => Math.hypot(p[0] - x, p[1] - z))); room = Math.min(room, d); } }
    const designs = new Set(BOATS.map(b => b[0])).size;
    gate('R4 static', Math.max(far.N, far.S, far.I) <= 45 && !broken.length && !hollow.length && !above.length && floors > 3000 && !clash.length && room > 8.7 && BOATS.length >= 10 && BOATS.length <= 16 && designs >= 4,
        { farthestFromAWayOut: Object.fromEntries(Object.entries(far).map(([k, v]) => [k, r2(v)])), exits: EXITS.length, naturalShorePoints: natural.length, climbs, broken: broken.slice(0, 4), floorSamples: floors, hollow: [hollow.length, ...hollow.slice(0, 4)], terrainAbove: [above.length, ...above.slice(0, 4)], boats: BOATS.length, designs, clash: clash.slice(0, 6), tourBoatRoom: r2(room) });
}

if (wanted('R7') && !plan) gate('R7', false, { error: 'no river' });
if (wanted('R7') && plan) {
    const { PROPS } = await from(resolve('.'), 'cbd/index.js'), { planCity } = await from(resolve('.'), 'cbd/city.js'), { Geo } = await from(resolve('.'), 'cbd/geometry.js');
    const { bankSteps, bankChunks } = await from(resolve('.'), 'river/banks.js'), { weirSteps, weirChunks } = await from(resolve('.'), 'river/weir.js'), { lifeSteps, lifeChunks, boat } = await from(resolve('.'), 'river/life.js');
    const make = () => plan.furnish(planCity(heightAt), heightAt), city = make(), pools = {};
    for (const [id, [kind, r, cap, variant]] of Object.entries(PROPS)) {
        const { data, count, width } = city.props[kind], w = width || 5, cells = new Map(), key = (i, j) => i * 4096 + j; let top = 0;
        for (let i = 0; i < count; i++) if (!variant || data[i * w + 4] === variant) { const k = key(Math.floor(data[i * w] / 50), Math.floor(data[i * w + 2] / 50)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(data[i * w], data[i * w + 2]); }
        for (let x = -700; x <= 520; x += 10) for (let z = 180; z <= 700; z += 10) { let n = 0; for (let i = Math.floor((x - r) / 50); i <= (x + r) / 50; i++) for (let j = Math.floor((z - r) / 50); j <= (z + r) / 50; j++) { const l = cells.get(key(i, j)); if (l) for (let q = 0; q < l.length; q += 2) if ((l[q] - x) ** 2 + (l[q + 1] - z) ** 2 < r * r) n++; } top = Math.max(top, n); }
        pools[id] = [top, cap];
    }
    const build = low => {
        const g = new Geo(8000), s = new Geo(8000), c = city, chunks = new Map(), at = (k, x, z) => { if (!chunks.has(k)) chunks.set(k, { mid: [], fine: [], pts: [] }); return chunks.get(k); };
        for (const _ of bankSteps(g, s, heightAt, c.props.lamp.data, c.base, low));
        for (const _ of weirSteps(g, s, low)); for (const _ of lifeSteps(g, s, low)); bankChunks(at); weirChunks(at); lifeChunks(at);
        const out = [g, s];
        for (const k of chunks.values()) { const q = new Geo(4000); for (const f of [...k.mid, ...k.fine]) f(q, low); out.push(q); }
        const t = new Geo(2000); boat(t, 'tour', 0, 0, 0); out.push(t);
        return out;
    };
    const print = G => hash(...G.flatMap(g => [g.pos.slice(0, g.count * 3), g.nor.slice(0, g.count * 4), g.col.slice(0, g.count * 4), g.mat.slice(0, g.count * 4), g.i.slice(0, g.n)]));
    const A = build(false), L = build(true), same = print(A) === print(build(false)) && JSON.stringify([...make().props.tree.data]) === JSON.stringify([...city.props.tree.data]);
    let bad = 0, normal = 0;
    for (const g of [...A, ...L]) for (let k = 0; k < g.count; k++) { if (!Number.isFinite(g.pos[k * 3] + g.pos[k * 3 + 1] + g.pos[k * 3 + 2] + g.tex[k * 2] + g.tex[k * 2 + 1])) bad++; if (Math.abs(Math.hypot(g.nor[k * 4], g.nor[k * 4 + 1], g.nor[k * 4 + 2]) / 127 - 1) > 0.02) normal++; }
    // Paving that is drawn and the floor that is walked on: the same height within 0.12 m.
    const g = A[0], off = []; let paved = 0;
    for (let k = 0; k < g.n; k += 3) {
        const [a, b, c] = [0, 1, 2].map(i => g.i[k + i]), layer = g.mat[a * 4]; if (![3, 10, 11, 15].includes(layer)) continue;
        for (const [p, q] of [[1 / 3, 1 / 3], [0.7, 0.15], [0.15, 0.7]]) { const v = i => g.pos[a * 3 + i] * p + g.pos[b * 3 + i] * q + g.pos[c * 3 + i] * (1 - p - q), f = plan.floorAt(v(0), v(2)); if (f === null) continue; paved++; if (![[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([e, h]) => Math.abs((plan.floorAt(v(0) + e, v(2) + h) ?? 99) - v(1)) <= 0.16)) off.push([layer, r2(v(0)), r2(v(2)), r2(v(1)), r2(f)]); }
    }
    const triangles = G => G.reduce((n, q) => n + q.n / 3, 0);
    gate('R7', Object.values(pools).every(([n, cap]) => n <= cap) && same && !bad && !normal && paved > 1000 && !off.length, { pools, identicalBuilds: same, nonFinite: bad, badNormals: normal, pavingSamples: paved, pavingOff: [off.length, ...off.slice(0, 5)], triangles: { all: triangles(A), low: triangles(L) } });
}
process.exit(failed ? 1 : 0);
