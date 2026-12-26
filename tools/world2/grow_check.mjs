// T-050 stage 1: checks of the new quarter's plan, roads, land and shapes without a browser. node tools/world2/grow_check.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bakeTerrain } from '../../js/world2/terrain.js';
import { ROADS2, JUNCTIONS, DECKS } from '../../js/world2/roads.js';
import * as river from '../../js/world2/river/world.js';
import * as old from '../../js/world2/oldtown/land.js';
import * as bay from '../../js/world2/bay/land.js';
import * as resort from '../../js/world2/resort/land.js';
import * as tokyo from '../../js/world2/tokyo/land.js';
import * as west from '../../js/world2/westcoast/land.js';
import * as LAND from '../../js/world2/grow/land.js';
import { planCity, colliders } from '../../js/world2/cbd/city.js';
import { grow } from '../../js/world2/grow/index.js';
import { shell, detail, Geo } from '../../js/world2/cbd/geometry.js';
import { structure } from '../../js/world2/cbd/pieces.js';
import { groundSteps, skylineSteps } from '../../js/world2/cbd/far.js';
import { laneGraph } from '../../js/world2/cbd/signals.js';
import * as X from '../../js/world2/cbd/index.js';
import * as SHOP from '../../js/world2/shops.js';
import { CENTRE } from '../../js/world2/grow/stadium.js';

let bad = 0; const say = (ok, name, text = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${text !== '' ? '  ' + text : ''}`); };
// The island as js/world2/index.js makes it with the default cities.
function land(on) {
    const n = west.cut(tokyo.cut(ROADS2, JUNCTIONS, DECKS)), t = bakeTerrain({ roads: n.roads, junctions: n.junctions });
    river.dig(t); old.dig(t, n.roads); bay.dig(t); resort.dig(t); tokyo.dig(t, n.roads); west.dig(t, n.roads); if (on) LAND.dig(t); return t;
}
const T0 = land(false), T1 = land(true), A = planCity(T0.heightAt), B = planCity(T1.heightAt, grow), ground = T1.heightAt;
const sha = c => createHash('sha256').update(JSON.stringify([c.cells, c.lines, c.asphalt, c.roads, c.signals, c.crossings, Object.values(c.props).map(p => Buffer.from(p.data.buffer).toString('base64')), colliders(c).map(s => [...s.items, s.prisms])])).digest('hex');
if (process.argv[2] === 'hash') { console.log(sha(planCity(land(true).heightAt, grow))); process.exit(0); }

// 1. Without the flag downtown is planned as before this branch: against the files of the merge base with main, where git has them.
try {
    const root = fileURLToPath(new URL('../../', import.meta.url)), git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'buffer', maxBuffer: 1 << 28 }), base = git('merge-base', 'HEAD', 'origin/main').toString().trim(), dir = fs.mkdtempSync('/tmp/grow-base-');
    try {
        for (const f of git('ls-tree', '-r', '--name-only', base, 'js/world2').toString().trim().split('\n')) if (/\.js$/.test(f)) { const p = dir + '/' + f; fs.mkdirSync(p.slice(0, p.lastIndexOf('/')), { recursive: true }); fs.writeFileSync(p, git('show', base + ':' + f)); }
        fs.writeFileSync(dir + '/package.json', '{"type":"module"}'); const was = await import(dir + '/js/world2/cbd/city.js'), h = (x, z) => 2.2 + Math.max(0, (-600 - x) * 0.01 + (z - 60) * 0.005);
        say([T0.heightAt, h, null].every(f => sha(was.planCity(f)) === sha(planCity(f))), 'flag off: the plan of downtown is byte for byte that of main', base.slice(0, 7));
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
} catch (e) { if (/merge-base|origin\/main/.test(String(e.message))) console.log('SKIP  no origin/main here to compare with'); else throw e; }

// 2. The same plan every time, and nothing in it by chance or clock.
say(sha(B) === execFileSync(process.execPath, [fileURLToPath(import.meta.url), 'hash'], { encoding: 'utf8' }).trim(), 'determinism', sha(B).slice(0, 16));
const DIR = new URL('../../js/world2/grow/', import.meta.url), files = fs.readdirSync(DIR);
{ const found = files.filter(f => /Math\.random|Date\.now|performance\.now/.test(fs.readFileSync(new URL(f, DIR), 'utf8'))); say(!found.length, 'no Math.random or clock in js/world2/grow', found.join()); }
say(files.sort().join() === LAND.FILES.map(f => f.replace('grow/', '')).sort().join(), 'FILES names every file', files.join(' '));
{ const n = files.reduce((s, f) => s + fs.statSync(new URL(f, DIR)).size, 0); say(n <= 600000, 'size of the new files', `${(n / 1000).toFixed(1)} kB of 600`); }

// 3. The land: only the quarter and the foot of its slope change, never the resort; the ground under it is as flat as streets need.
{ const { heights: H, quantum: q, GRID: G } = T1, K = T0.heights, S = G.step; let west = 0, raised = 0, n = 0, out = 0; for (let k = 0; k < H.length; k++) if (H[k] !== K[k]) { const x = G.x0 + k % G.nx * S, z = G.z0 + Math.floor(k / G.nx) * S; n++; if (x <= LAND.REGION.x0) west++; if (x > -700 || z < -640 || z > 340) out++; raised = Math.max(raised, (H[k] - K[k]) * q); }
    say(!west && !out && n > 1000, 'land of the resort (x <= -1170) and outside the quarter untouched', `${n} nodes lowered, most raised between two nodes ${raised.toFixed(2)} m`); }
const own = B.cells.filter(c => c.ownIndex || grow.type(c.i, c.j)), types = {}; for (const c of own) types[c.type] = (types[c.type] || 0) + 1;
{ const bit = B.buildings.filter(b => b.r[0] < -1170).length + B.cells.flatMap(c => c.extras).filter(e => e.x < -1170).length; const there = c => Object.entries(c.props).flatMap(([k, p]) => { const l = []; for (let i = 0; i < p.data.length; i += p.width || 5) if (p.data[i] < -1170 && p.data[i + 2] > -700) l.push([k, p.data[i], p.data[i + 1], p.data[i + 2]].join()); return l; }).sort().join(' '); say(!bit && there(A) === there(B), 'the region of the resort is as it was', `${there(B).split(' ').length} trees; new cells ${JSON.stringify(types)}`); }

// 4. Streets: nothing solid on them, no two buildings in one place, grades.
const streets = B.streets.filter(s => Math.min(s.a[0], s.b[0]) <= -700 && Math.min(s.a[1], s.b[1]) <= 210 && Math.max(s.a[1], s.b[1]) >= -650), drives = B.roads.filter(r => r.id.startsWith('park-') || r.id === 'south-west');
const seg = (x, z, a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); return Math.hypot(x - a[0] - t * u, z - a[1] - t * v); }, road = (x, z) => { let d = Infinity; for (const s of streets) { const X = s.a[0] === s.b[0], u = X ? z : x, k = X ? 1 : 0; if (u > Math.min(s.a[k], s.b[k]) - 0.1 && u < Math.max(s.a[k], s.b[k]) + 0.1) d = Math.min(d, seg(x, z, s.a, s.b) - s.half); } for (const r of drives) for (let i = 1; i < r.path.length; i++) d = Math.min(d, seg(x, z, r.path[i - 1], r.path[i]) - (r.half || 4)); return d; };
{ const hit = []; for (const b of B.buildings) if (b.r[0] < -720) for (const r of b.tiers[0].runs) for (let k = 0; k <= 8; k++) { const d = road(r.a[0] + (r.b[0] - r.a[0]) * k / 8, r.a[1] + (r.b[1] - r.a[1]) * k / 8); if (d < 1.5) hit.push(b.id); } for (const c of own) for (const e of c.extras) if (road(e.x, e.z) < 0.3) hit.push(e.kind + ' ' + e.x.toFixed(0) + ',' + e.z.toFixed(0));
    for (const k of ['tree', 'lamp', 'bench', 'bin', 'bollard', 'signal']) { const p = B.props[k]; if (p) for (let i = 0; i < p.data.length; i += p.width || 5) if (p.data[i] < -780 && p.data[i + 2] > -650 && p.data[i + 2] < 210 && road(p.data[i], p.data[i + 2]) < 0.1) hit.push(`${k} ${p.data[i].toFixed(1)},${p.data[i + 2].toFixed(1)}`); }
    say(!hit.length, 'no building, structure, tree or post on a road', [...new Set(hit)].slice(0, 8).join(' | ')); }
{ const L = B.buildings.filter(b => b.r[0] < -700), hit = []; for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const a = L[i].r, b = L[j].r; if (Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.03 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.03 && L[i].type === 'works' && L[j].type === 'works') hit.push(L[i].id + ' ' + L[j].id); }
    say(!hit.length, 'no building in another', `${L.length} looked at ${hit.slice(0, 5)}`); }
{ let worst = 0, at = ''; const look = (id, P) => { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), n = Math.ceil(l / 6); let was = null; for (let k = 0; k <= n; k++) { const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / n, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / n, y = B.floorAt(x, z) ?? Math.max(0, ground(x, z) - B.base); if (was !== null) { const g = Math.abs(y - was) / (l / n); if (g > worst) { worst = g; at = `${id} at ${x.toFixed(0)}, ${z.toFixed(0)}`; } } was = y; } } };
    for (const s of streets) look(s.id, [s.a, s.b]); for (const r of drives) look(r.id, r.path); say(worst <= 0.08, 'steepest grade', `${(worst * 100).toFixed(1)} % (limit 8 %) ${at}`); }

// 5. No dead end, and every lane of the new streets can be reached by car from the middle of downtown and leads back there.
const graph = laneGraph(B), out = new Map(), into = new Map(); for (const l of graph.lanes) { (out.get(l.from) || out.set(l.from, []).get(l.from)).push(l); (into.get(l.to) || into.set(l.to, []).get(l.to)).push(l); }
{ const mine = graph.lanes.filter(l => l.pts.some(p => p[0] < -725 && p[1] > -650 && p[1] < 225)), start = graph.lanes.reduce((a, l) => { const d = l => Math.hypot(l.pts[0][0] + 120, l.pts[0][1] + 40); return d(l) < d(a) ? l : a; });
    const reach = (from, map, end) => { const seen = new Set([from.id]), list = [from]; while (list.length) { const l = list.pop(); for (const m of map.get(l[end]) || []) if (!seen.has(m.id)) { seen.add(m.id); list.push(m); } } return seen; }, there = reach(start, out, 'to'), back = reach(start, into, 'from'), lost = mine.filter(l => !there.has(l.id) || !back.has(l.id));
    say(mine.length > 100 && !lost.length, 'every new lane reached from downtown, and back', `${mine.length} lanes ${[...new Set(lost.map(l => l.street))].slice(0, 6)}`);
    const turn = mine.filter(l => l.way === 'back'); say(!turn.length, 'no dead end (a lane that only turns round)', [...new Set(turn.map(l => l.pts[0].map(v => v.toFixed(0)).join()))].slice(0, 6).join(' | ')); }
{ const far = drives.filter(r => [r.path[0], r.path.at(-1)].some(p => !B.streets.some(s => seg(p[0], p[1], s.a, s.b) < 0.6) )); say(!far.length && !B.roads.some(r => r.id === 'west'), 'the drive and the road in the south-west end on streets of the grid; the old road west is gone', far.map(r => r.id + ' ' + r.path[0] + ' ' + r.path.at(-1)).join(' | ')); }

// 6. Character: no two fronts alike side by side, four to nine storeys, the stadium's size and what is in it.
const works = B.buildings.filter(b => b.type === 'works');
{ const key = b => [b.wall, b.floors, b.trim, b.bw ?? '', b.roof ?? '', b.arch ?? '', b.cornice].join(), alike = []; for (const c of own) for (let i = 1; i < c.buildings.length; i++) if (key(c.buildings[i]) === key(c.buildings[i - 1])) alike.push(c.buildings[i].id); const f = works.map(b => b.floors + 1);
    say(!alike.length && Math.min(...f) >= 3 && Math.max(...f) <= 9, 'warehouses', `${works.length} buildings, ${Math.min(...f)} to ${Math.max(...f)} storeys, alike neighbours: ${alike.length}`); }
{ const c = B.cells.find(c => c.type === 'Y'), s = c.extras.filter(e => e.kind === 'stands').length, m = c.extras.filter(e => e.kind === 'mast').length; say(s === 8 && m === 4 && c.extras.some(e => e.kind === 'pitch') && c.extras.some(e => e.kind === 'booth'), 'stadium', `${s} sectors, ${m} masts, centre ${CENTRE}`); }

// 7. Shapes: no broken numbers, no triangle without area, triangles of a block, the longest step.
{ let nan = 0, flat = 0, most = 0, what = '', slice = 0, at = '', was = 0; const tick = n => { const t = performance.now(); if (t - was > slice && n) { slice = t - was; at = n; } was = performance.now(); }, look = (g, id) => { for (let i = 0; i < g.count * 3; i++) if (!Number.isFinite(g.pos[i])) nan++; for (let k = 0; k < g.n; k += 3) { const [a, b, c] = [g.i[k] * 3, g.i[k + 1] * 3, g.i[k + 2] * 3], p = g.pos, u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]; if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 1e-7) flat++; } if (g.triangles > most) { most = g.triangles; what = id; } };
    for (const round of [0, 1]) { slice = 0; for (const fine of [true, false]) for (const c of own) { if (c.type === 'G') continue; const g = new Geo(60000); tick(''); for (const _ of shell(g, c.buildings, B.base, fine)) tick('walls ' + c.id); tick('walls ' + c.id); for (const _ of detail(g, c.buildings, B.base, null)) tick('detail ' + c.id); tick('detail ' + c.id); let n = 0; for (const e of c.extras) { structure(g, e, B.base, fine); if (++n % 12 === 0 || c.type === 'Y') tick('structures ' + c.id); } tick('structures ' + c.id); if (round) look(g, 'block ' + c.id); } }
    const run = it => { let r; do { r = it.next(); } while (!r.done); return r.value; }, g = run(groundSteps(B)), s = run(skylineSteps(B)), g0 = run(groundSteps(A)), s0 = run(skylineSteps(A)); most = Math.max(most, 0); for (const q of [g, s]) { for (let i = 0; i < q.count * 3; i++) if (!Number.isFinite(q.pos[i])) nan++; }
    say(!nan && flat < 50, 'shapes', `not a number: ${nan}, without area: ${flat}`); say(most <= 40000, 'triangles of the largest block', `${most} (${what})`); say(g.triangles + s.triangles - g0.triangles - s0.triangles < 25000, 'triangles that are always drawn', `ground ${g0.triangles} -> ${g.triangles}, skyline ${s0.triangles} -> ${s.triangles}`); say(slice <= 8, 'longest slice of work', `${slice.toFixed(1)} ms of 8 (${at})`); }

// 8. Street furniture round the player: the pools of cbd/index.js hold what stands about any place of the quarter.
{ const pools = {}, over = []; for (const [id, [kind, radius, cap, variant]] of Object.entries(X.PROPS)) { const { data, width = 5 } = B.props[kind], n = data.length / width, P = []; for (let i = 0; i < n; i++) if ((kind === 'set' ? SHOP.poolsOf(SHOP.SET_KINDS[data[i * width + 4]]).includes(id) : !variant || data[i * width + 4] === variant) && data[i * width] < -700 + radius) P.push([data[i * width], data[i * width + 2]]);
    let top = 0; for (let x = -1160; x <= -700; x += 10) for (let z = -640; z <= 210; z += 10) { let m = 0; for (const p of P) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < radius * radius) m++; top = Math.max(top, m); } pools[id] = top + '/' + cap; if (top > cap) over.push(id); }
    say(!over.length, 'pools of street furniture', over.length ? 'too small: ' + over.map(k => k + ' ' + pools[k]).join(', ') : JSON.stringify(pools).replace(/"/g, '')); }

// 9. Names, English and Chinese, no Chinese on the signs.
{ const zh = /[\u3400-\u9fff]/, art = files.filter(f => f !== 'land.js' && zh.test(fs.readFileSync(new URL(f, DIR), 'utf8'))); say(!art.length && Object.values(LAND.NAMES).every(([e, z]) => /^[A-Z]/.test(e) && zh.test(z)), 'names on the HUD in two languages, signs in English only', art.join()); }
console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exit(bad ? 1 : 0);
