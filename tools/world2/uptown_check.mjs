// T-050 stage 2: checks of the uptown quarter, the vineyards and the brook park without a browser. node tools/world2/uptown_check.mjs
// In a browser: uptown_check.py. The files of js/world2/oldtown/ serve one town per process: the comparison with main and the
// plan of the old town with its new joins run in processes of their own.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(import.meta.url), ROOT = fileURLToPath(new URL('../../', import.meta.url));
const run = it => { let r; do r = it.next(); while (!r.done); return r.value; };
const bytes = v => ArrayBuffer.isView(v) ? Buffer.from(v.buffer, v.byteOffset, v.byteLength) : Buffer.from(JSON.stringify(v));
const digest = (h, v) => { if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) for (const k of Object.keys(v).sort()) { h.update(k); digest(h, v[k]); } else if (v !== undefined && typeof v !== 'function') h.update(bytes(v)); return h; };
// Everything the worker of a town makes, as one number.
function whole(JOBS, args) {
    const h = createHash('sha256'), plan = run(JOBS.plan(args)).value; digest(h, { ...plan, planMs: 0 });
    for (const s of plan.sectors) for (const [n, a] of [['ground', {}], ['far', {}], ['mid', { fine: true }], ['mid', { fine: false }]]) digest(h, run(JOBS[n]({ id: s.id, ...a })).value);
    for (const c of plan.cells) for (const fine of [true, false]) digest(h, run(JOBS.near({ id: c.id, fine })).value);
    return h.digest('hex');
}
if (process.argv[2] === 'old') { const { JOBS } = await import(process.argv[3] + '/js/world2/oldtown/jobs.js'); console.log(whole(JOBS, {})); process.exit(0); }
if (process.argv[2] === 'hash') { const { quarter } = await import('../../js/world2/uptown/build.js'); console.log(whole(await quarter(), {})); process.exit(0); }

let bad = 0; const say = (ok, name, text = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${text !== '' ? '  ' + text : ''}`); };
if (process.argv[2] === 'joins') {
    // The old town planned with the lanes that lead into it: no house on them, the rest as before.
    const O = await import('../../js/world2/oldtown/land.js'), U = await import('../../js/world2/uptown/land.js'), { planCity, contains } = await import('../../js/world2/oldtown/plan.js'), list = U.joints(); O.join(list); const c = planCity(), hit = [];
    for (const s of list) for (let q = 0; q <= s.length; q += 0.5) { const [x, z, nx, nz] = U.walk(s, q); for (const d of [-s.h, 0, s.h]) for (const h of c.houses) if (Math.abs(h.x - x) < 40 && Math.abs(h.z - z) < 40 && contains(h.P, x + nx * d, z + nz * d)) hit.push(`${s.id} at ${q}`); for (const k in c.props) for (const p of c.props[k]) if (Math.hypot(p[0] - x, p[1] - z) < s.h) hit.push(`${s.id}: ${k}`); }
    say(!hit.length && list.length === 4, 'four streets go on into the old town, nothing stands on them', [...new Set(hit)].slice(0, 6).join(' | ')); process.exit(bad ? 1 : 0);
}

// 1. Without the flag the old town is planned and built as before this branch.
try {
    const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'buffer', maxBuffer: 1 << 28 }), base = git('merge-base', 'HEAD', 'origin/main').toString().trim(), dir = fs.mkdtempSync('/tmp/uptown-');
    try {
        for (const f of git('ls-tree', '-r', '--name-only', base, 'js').toString().trim().split('\n')) if (/\.js$/.test(f)) { const p = dir + '/' + f; fs.mkdirSync(p.slice(0, p.lastIndexOf('/')), { recursive: true }); fs.writeFileSync(p, git('show', base + ':' + f)); }
        fs.writeFileSync(dir + '/package.json', '{"type":"module"}'); const of = r => execFileSync(process.execPath, [HERE, 'old', r], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim().split('\n').at(-1), was = of(dir), is = of(ROOT.replace(/\/$/, ''));
        say(was === is && was.length === 64, 'flag off: plan, ground, houses and near pieces of the old town are byte for byte those of main', base.slice(0, 7) + ' ' + is.slice(0, 16));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
} catch (e) { if (/merge-base|origin\/main/.test(String(e.message))) console.log('SKIP  no origin/main here to compare with'); else throw e; }
{ let out = '', ok = true; try { out = execFileSync(process.execPath, [HERE, 'joins'], { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e); ok = false; } if (!ok) bad++; process.stdout.write(out); }

const U = await import('../../js/world2/uptown/land.js'), MAP = await import('../../js/world2/uptown/map.js'), { quarter } = await import('../../js/world2/uptown/build.js'), JOBS = await quarter();
const P = await import('../../js/world2/oldtown/plan.js'), { colliders } = await import('../../js/world2/oldtown/solids.js'), { buildGround } = await import('../../js/world2/oldtown/ground.js'), { Mesh } = await import('../../js/world2/oldtown/mesh.js'), plan = run(JOBS.plan({})).value, city = P.planCity(), { ALL, STREETS, ROADS, base, ground, floorAt, covers, inside, onRoad, along, walk, bridgeAt, BRIDGES, brook } = U;
const { bakeTerrain } = await import('../../js/world2/terrain.js'), { ROADS2, JUNCTIONS, DECKS } = await import('../../js/world2/roads.js'), more = await Promise.all(['river/world', 'bay/land', 'resort/land', 'tokyo/land', 'westcoast/land', 'grow/land'].map(f => import(`../../js/world2/${f}.js`)));
// The island as js/world2/index.js makes it with the default cities; the old town digs through ../oldtown/land.js, east of x -548.
function land(on) { const [river, bay, resort, tokyo, west, grow] = more, n = west.cut(tokyo.cut(ROADS2, JUNCTIONS, DECKS)), t = bakeTerrain({ roads: n.roads, junctions: n.junctions }); for (const c of [river, bay, resort]) c.dig(t); tokyo.dig(t, n.roads); west.dig(t, n.roads); grow.dig(t); if (on) U.dig(t); return t; }

// 2. The same every time, no chance or clock, the files and their size.
{ const own = whole(JOBS, {}), again = execFileSync(process.execPath, [HERE, 'hash'], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim().split('\n').at(-1); say(own === again, 'determinism', own.slice(0, 16)); }
const DIR = new URL('../../js/world2/uptown/', import.meta.url), files = fs.readdirSync(DIR);
{ const found = files.filter(f => /Math\.random|Date\.now|performance\.now/.test(fs.readFileSync(new URL(f, DIR), 'utf8'))); say(!found.length, 'no Math.random or clock in js/world2/uptown', found.join()); }
{ const own = U.FILES.filter(f => f.startsWith('uptown/')).map(f => f.replace('uptown/', '')); say(files.slice().sort().join() === own.sort().join(), 'FILES names every file', files.join(' ')); }
{ const n = files.reduce((s, f) => s + fs.statSync(new URL(f, DIR)).size, 0); say(n <= 600000, 'size of the new files', `${(n / 1000).toFixed(1)} kB of 600`); }

// 3. The land: nothing east of x -548 changes, nor the resort; the terrain stays under the ground one sees; the river and its weir stay.
{ const A = land(false), B = land(true), { heights: H, GRID: G } = B; let n = 0, out = 0, up = 0, through = 0, at = ''; for (let k = 0; k < H.length; k++) if (H[k] !== A.heights[k]) { const x = G.x0 + k % G.nx * G.step, z = G.z0 + Math.floor(k / G.nx) * G.step; n++; if (x > -540 || x < -940 || z < 190 || z > 1312) out++; if (H[k] > A.heights[k]) up++; }
    say(n > 1000 && !out, 'the terrain changes only under the quarter', `${n} nodes, ${up} of them raised under streets that lie above the old land`);
    // As it is drawn near the player: every second node, squares cut from corner to corner.
    const Y = (i, j) => B.offset + B.quantum * H[j * G.nx + i], S = 2 * G.step, drawn = (x, z) => { const u = (x - G.x0) / S, v = (z - G.z0) / S, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = Y(2 * i, 2 * j), b = Y(2 * i + 2, 2 * j), c = Y(2 * i, 2 * j + 2), d = Y(2 * i + 2, 2 * j + 2); return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g); };
    for (let x = -920; x < -549; x += 2.3) for (let z = 214; z < 1302; z += 2.7) if (covers(x, z) > 1.5) { const e = drawn(x, z) - base(x, z); if (e > -0.02) { through++; at ||= `${x.toFixed(0)},${z.toFixed(0)} ${e.toFixed(2)}`; } }
    say(through <= 2, 'the terrain does not come through the ground', at + (through ? ' ' + through : '')); }

// 4. Streets: grades, nothing solid on them, no house in another, no dead end, all reached from downtown and back.
{ const rows = ALL.map(s => { let g = 0; for (let q = 0; q + 6 <= s.length; q += 3) { const a = walk(s, q), b = walk(s, q + 6); g = Math.max(g, Math.abs(ground(a[0], a[1]) - ground(b[0], b[1])) / 6); } return [s.id, g]; }), worst = rows.reduce((a, b) => b[1] > a[1] ? b : a), villa = rows.find(r => r[0] === 'villa-road')[1]; say(villa <= 0.1005 && worst[1] <= 0.1105, 'grades over 6 m', `villa road ${(villa * 100).toFixed(1)} % (limit 10), steepest ${worst[0]} ${(worst[1] * 100).toFixed(1)} %`); }
{ const hit = [], solid = colliders(city), spots = solid.spots || solid; for (const g of spots) for (let i = 0; i < g.items.length; i += 7) { const [x, y, z, hx, hy, hz, ry] = g.items.slice(i, i + 7), kind = g.kinds[i / 7]; if (kind === 'car' || kind === 'bridge') continue; for (const [u, v] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + Math.cos(ry) * u * hx + Math.sin(ry) * v * hz, b = z - Math.sin(ry) * u * hx + Math.cos(ry) * v * hz; if (!onRoad(a, b)) continue; const s = ALL.find(s => along(s, a, b)[1] < s.h - 0.05), f = floorAt(a, b, 999); if (s && y + hy > f + 0.2 && y - hy < f + 3) hit.push(`${kind} ${a.toFixed(0)},${b.toFixed(0)}`); } }
    say(!hit.length, 'nothing solid on a carriageway but parked cars', [...new Set(hit)].slice(0, 8).join(' | ')); }
{ const hit = [], L = city.houses, deep = (h, x, z) => { let d = 1e9; h.P.forEach((a, i) => { const b = h.P[(i + 1) % h.P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); d = Math.min(d, Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / (l || 1)); }); return d; };
    for (const h of L) for (const o of L) if (o !== h && Math.hypot(h.x - o.x, h.z - o.z) < 45) for (const p of [[h.x, h.z], ...h.P]) if (P.contains(o.P, p[0], p[1]) && deep(o, p[0], p[1]) > 0.15) hit.push(`${h.id} in ${o.id}`);
    for (const o of city.special) for (const [u, v, hx, hz] of (['minster', 'villa'].includes(o.kind) ? o.boxes : [])) { const x = o.x + Math.cos(o.ry) * u + Math.sin(o.ry) * v, z = o.z - Math.sin(o.ry) * u + Math.cos(o.ry) * v; void hx; void hz; for (const h of L) if (P.contains(h.P, x, z)) hit.push(`${o.id} in ${h.id}`); }
    say(!hit.length, 'no building in another', `${L.length} houses, 8 villas, the minster ${[...new Set(hit)].slice(0, 5)}`); }
{ const src = fs.readFileSync(new URL('index.js', DIR), 'utf8').replace(/import \{ installOld \}.*\n/, '').replace("from './land.js'", `from '${new URL('land.js', DIR)}'`).replace(/export function installUptown[\s\S]*?\n\}\n/, ''), { lanes } = await import('data:text/javascript,' + encodeURIComponent(src)), { nodes, lanes: L } = lanes(), on = new Map(nodes.map(n => [n.id, [0, 0]])), out = new Map(nodes.map(n => [n.id, []]));
    for (const l of L) { on.get(l.from)[0]++; on.get(l.to)[1]++; out.get(l.from).push(l.to); }
    const ways = nodes.map(n => ({ n, streets: new Set(L.filter(l => l.from === n.id || l.to === n.id).map(l => l.id.replace(/:[^:]*$/, ''))).size })), outer = n => n.x > -549 || n.z < 215, dead = ways.filter(w => w.streets < 2 && !outer(w.n)); say(!dead.length, 'no dead end', dead.map(w => `${w.n.x.toFixed(0)},${w.n.z.toFixed(0)}`).join(' | '));
    const start = nodes.find(n => n.z < 215), go = (from, next) => { const seen = new Set([from]), list = [from]; while (list.length) for (const m of next(list.pop())) if (!seen.has(m)) { seen.add(m); list.push(m); } return seen.size; }, there = go(start.id, id => out.get(id)), back = go(start.id, id => L.filter(l => l.to === id).map(l => l.from)); say(there === nodes.length && back === nodes.length, 'every street reached from downtown over the park road, and back', `${nodes.length} junctions, ${L.length} lanes, ${there} there, ${back} back`);
    const joins = nodes.filter(n => n.x > -549); say(joins.length >= 4, 'joins with the old town', joins.map(n => `z ${n.z.toFixed(0)}`).join(', ')); 
    const { planCity } = await import('../../js/world2/cbd/city.js'), { grow } = await import('../../js/world2/grow/index.js'), c = planCity(land(true).heightAt, grow), end = walk(ROADS[0], 0), near = Math.min(...c.streets.map(s => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((end[0] - s.a[0]) * dx + (end[1] - s.a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(end[0] - s.a[0] - dx * t, end[1] - s.a[1] - dz * t) - s.half; })); say(near < 0.6, 'the park road begins on a street of downtown', `${near.toFixed(2)} m from its kerb`); }

// 5. The floor is what one sees: ground meshes against floorAt, all over the quarter.
{ const CELL = 8, B = new Map(); let nan = 0, flat = 0; for (const s of plan.sectors) { const g = new Mesh(12000); run(buildGround(g, s.id)); const p = g.pos, I = g.i; for (let i = 0; i < g.count * 3; i++) if (!Number.isFinite(p[i])) nan++;
        for (let k = 0; k < g.n; k += 3) { const v = [0, 1, 2].map(q => { const j = I[k + q] * 3; return [p[j], p[j + 1], p[j + 2]]; }), d = (v[1][2] - v[2][2]) * (v[0][0] - v[2][0]) + (v[2][0] - v[1][0]) * (v[0][2] - v[2][2]); if (Math.abs(d) < 1e-3) { flat++; continue; } const xs = v.map(q => q[0]), zs = v.map(q => q[2]); for (let a = Math.floor(Math.min(...xs) / CELL); a <= Math.max(...xs) / CELL; a++) for (let b = Math.floor(Math.min(...zs) / CELL); b <= Math.max(...zs) / CELL; b++) { const key = a * 4096 + b; if (!B.has(key)) B.set(key, []); B.get(key).push([v, d]); } } }
    const under = (x, z, f) => { let y = -1e9; for (const [[a, b, c], d] of B.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || []) { const p = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, q = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (p >= -1e-6 && q >= -1e-6 && p + q <= 1 + 1e-6) { const h = p * a[1] + q * b[1] + (1 - p - q) * c[1]; if (h < f + 2) y = Math.max(y, h); } } return y; };
    const houses = new Map(); for (const h of city.houses) for (let a = Math.floor((h.x - 24) / 24); a <= (h.x + 24) / 24; a++) for (let b = Math.floor((h.z - 24) / 24); b <= (h.z + 24) / 24; b++) { const k = a * 4096 + b; if (!houses.has(k)) houses.set(k, []); houses.get(k).push(h.P); }
    let n = 0, off = 0, none = 0, worst = 0, where = ''; const at = [], holes = []; for (let x = -920.3; x < -549; x += 1.9) for (let z = 214.1; z < 1301; z += 2.1) { if (covers(x, z) < 0.6 || (houses.get(Math.floor(x / 24) * 4096 + Math.floor(z / 24)) || []).some(q => P.contains(q, x, z))) continue; const b = bridgeAt(x, z); if (b && Math.abs(b[2]) > (b[0].street ? b[0].street.h : 0) - 0.1) continue; const f = floorAt(x, z, 999), y = under(x, z, f); if (y < -1e8) { if (!city.blocks.some(q => P.contains(q.poly, x, z) && !q.open)) { none++; if (holes.length < 6) holes.push(`${x.toFixed(0)},${z.toFixed(0)}`); } continue; } n++; const e = Math.abs(f - y); if (e > 0.12) { off++; if (process.argv[2] === 'where') console.log('W', x.toFixed(1), z.toFixed(1), (f - y).toFixed(2), inside(x, z).toFixed(1), Math.min(...ALL.map(s => along(s, x, z)[1] - s.h)).toFixed(1)); if (at.length < 8) at.push(`${x.toFixed(1)},${z.toFixed(1)} ${(f - y).toFixed(2)}`); } if (e > worst) { worst = e; where = `at ${x.toFixed(0)},${z.toFixed(0)}`; } }
    say(!nan && n > 20000 && off <= n * 0.004 && none <= 5, 'the floor under feet and wheels is the ground one sees', `${n} places, ${off} more than 0.12 m off (kerbs, the worst ${worst.toFixed(2)} m ${where}), without ground ${none} ${[...at, ...holes].join(' | ')}`); }

// 6. What stands there: the church square, villas, bridges, rows of vines, houses unlike their neighbours; nothing hangs in the air.
{ const n = {}; for (const o of city.special) n[o.kind] = (n[o.kind] || 0) + (o.items ? o.items.length : 1); const stone = BRIDGES.filter(b => b.street).length; say(n.minster === 1 && n.villa >= 6 && n.villa <= 10 && stone === 2 && n.vines > 1000 && n.terrace > 100, 'minster, villas, stone bridges, vines, terraces', JSON.stringify(n).replace(/"/g, '')); }
{ const lift = []; for (const k in city.props) for (const p of city.props[k]) { if (k === 'shrub' && (p[6] === 5 || p[6] === 3 && city.props.shrub.some(q => q !== p && q[6] === 3 && q[0] === p[0] && q[1] === p[1] && q[4] < p[4] && p[4] - q[4] < 1.3))) continue; /* wisteria on the pergola, the upper balls of clipped trees */ const f = floorAt(p[0], p[1], 999); if (f !== null && Math.abs(p[4] - f) > 0.3) lift.push(`${k} ${p[0].toFixed(0)},${p[1].toFixed(0)} ${(p[4] - f).toFixed(2)}`); } say(!lift.length, 'furniture and trees stand on the ground', `${Object.values(city.props).reduce((s, l) => s + l.length, 0)} pieces ${lift.length ? lift.length + ': ' + lift.slice(0, 8).join(' | ') : ''}`); }
{ const wet = []; for (const k in city.props) for (const p of city.props[k]) if (brook.some(b => Math.hypot(b[0] - p[0], b[1] - p[1]) < b[2])) wet.push(k); let down = true; for (let i = 1; i < brook.length; i++) if (brook[i][3] > brook[i - 1][3] + 1e-6) down = false; say(!wet.length && down, 'the brook runs downhill, nothing stands in it', `${brook[0][3].toFixed(1)} m to ${brook.at(-1)[3].toFixed(1)} m ${wet}`); }
{ const alike = []; const key = h => [h.kind, h.wall, h.style, h.floors, h.form, h.roof].join(); for (const b of city.blocks) { const l = city.houses.filter(h => h.block === b.id && h.kind === 'run'); for (let i = 1; i < l.length; i++) if (key(l[i]) === key(l[i - 1])) alike.push(l[i].id); } const f = city.houses.map(h => h.floors); say(alike.length <= city.houses.length * 0.03, 'houses', `${city.houses.length}, ${Math.min(...f)} to ${Math.max(...f)} storeys, like the one beside it: ${alike.length}`); }

// 7. Names, English and Chinese; signs in English only.
{ const zh = /[\u3400-\u9fff]/, art = files.filter(f => !['land.js', 'map.js'].includes(f) && zh.test(fs.readFileSync(new URL(f, DIR), 'utf8'))), names = [...Object.values(U.NAMES), ...ALL.filter(s => s.name).map(s => s.name)]; say(!art.length && names.every(([e, z]) => /^[A-Z]/.test(e) && zh.test(z)) && [...STREETS, ...ROADS].every(s => s.name), 'names on the HUD in two languages, signs in English only', `${names.length} names ${art}`); }
void MAP;
console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
