// T-046 stage 1: checks of the port's plan and shapes, of the new roads and of the land they lie on, without a browser. node tools/world2/north_check.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { plan, PORT, BOX, ROAD, CRANES, GANTRIES, GANTRY, RAIL, SHIP, TUG, MASTS, GATES, roadAt } from '../../js/world2/north/plan.js';
import { SHAPES, run } from '../../js/world2/north/jobs.js';
import { ROADS2, JUNCTIONS, DECKS } from '../../js/world2/roads.js';
import { bakeTerrain } from '../../js/world2/terrain.js';
import * as LAND from '../../js/world2/north/land.js';
import * as NET from '../../js/world2/north/net.js';
import * as ROADS from '../../js/world2/north/roads.js';

// The land first: some shapes stand on it. flags: which cities are on (with Tokyo City some of the older roads are other ones).
async function world(flags = {}) {
    let net = { roads: ROADS2, junctions: JUNCTIONS, decks: DECKS }; if (flags.tokyo) net = (await import('../../js/world2/tokyo/land.js')).cut(net.roads, net.junctions, net.decks); if (flags.west) net = (await import('../../js/world2/westcoast/land.js')).cut(net); if (flags.forest) net = (await import('../../js/world2/forest/land.js')).cut(net, flags);
    const terrain = bakeTerrain(net), before = Int16Array.from(terrain.heights); LAND.dig(terrain, { net, flags }); return { net, terrain, before, cut: LAND.cut(net, terrain) };
}
const W = await world();

let bad = 0; const say = (ok, name, text = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${text ? '  ' + text : ''}`); };
const P = plan(), B = P.boxes, near = (a, b, e) => Math.abs(a - b) < e;

// 1. The same plan and the same shapes every time: a second, fresh copy of the modules gives the same bytes.
const finish = it => { let r; do r = it.next(); while (!r.done); return r.value; };
const hash = (p, r, S) => { const h = createHash('sha256').update(JSON.stringify(p)); for (const n of [...Object.keys(S), 'container0', 'container1', 'wire']) { const g = finish(r(n)); for (const k of Object.keys(g).sort()) if (ArrayBuffer.isView(g[k])) h.update(n + k).update(new Uint8Array(g[k].buffer, g[k].byteOffset, g[k].byteLength)); } return h.digest('hex').slice(0, 16); };
{ // A query on the file name does not reach the imports of that file, so the copy runs in a process of its own.
    const mine = hash(P, run, SHAPES); if (process.argv[2] === 'hash') { console.log(mine); process.exit(0); }
    const { execFileSync } = await import('node:child_process'); const other = execFileSync(process.execPath, [fileURLToPath(import.meta.url), 'hash'], { encoding: 'utf8' }).trim();
    say(mine === other, 'determinism', mine); }
{ const dir = new URL('../../js/world2/north/', import.meta.url), found = fs.readdirSync(dir).filter(f => /Math\.random|Date\.now/.test(fs.readFileSync(new URL(f, dir), 'utf8'))); say(!found.length, 'no Math.random or Date.now in the port', found.join()); }

// 2. Boxes: each stands on the ground, on a hatch or on a box; no two share the same space.
{ const deck = SHIP.D - 1.1 + 2.05; let floating = 0, inside = 0; const list = B.slice(0, P.aboard);
    list.forEach(([x, y, z], i) => { const floor = i < P.yard ? PORT.level : deck; if (!near(y, floor, 0.011) && !list.some(([a, b, c]) => a === x && c === z && near(b + BOX.tier, y, 0.011))) floating++; });
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) if (Math.abs(B[i][0] - B[j][0]) < BOX.len - 0.01 && Math.abs(B[i][2] - B[j][2]) < BOX.wide - 0.01 && Math.abs(B[i][1] - B[j][1]) < BOX.high - 0.01) inside++;
    say(!floating, 'no box floats', `${B.length} boxes, ${P.yard} on the quay, ${P.aboard - P.yard} on the ship, ${B.length - P.aboard} on hooks`); say(!inside, 'no box inside another', String(inside)); }

// 3. Nothing solid in the way of the roads, and a clear view of 40 m at the gates' junctions with the coast road.
const corners = ([x, , z, a, , c, t]) => { const o = []; for (let i = -8; i <= 8; i++) for (const s of [-1, 1]) o.push([a * i / 8, c * s], [a * s, c * i / 8]); return o.map(([u, v]) => [x + u * Math.cos(t) + v * Math.sin(t), z - u * Math.sin(t) + v * Math.cos(t)]); };
{ let least = Infinity, what = ''; const hits = {}; for (const s of P.solids) { if (s[1] - s[4] > PORT.level + 5.2) continue; for (const [x, z] of corners(s)) { const d = roadAt(x, z) - ROAD.half; if (d < least) { least = d; what = `${s[7]} at ${x.toFixed(1)}, ${z.toFixed(1)}`; } if (d < 0) hits[`${s[7]} ${s[0].toFixed(0)},${s[2].toFixed(0)}`] = +d.toFixed(2); } }
    for (const b of B.slice(P.aboard)) if (b[1] < PORT.level + 5.2 && roadAt(b[0], b[2]) - ROAD.half < 1.3) hits['hook ' + b] = 1;
    say(least >= 0, 'nothing solid on the roads', `closest ${least.toFixed(2)} m beside the lane edge: ${what} ${JSON.stringify(hits)}`); }
{ // Eye 3 m behind the give-way line on the road out, looking at a car 40 m away on the coast road.
    const blind = []; for (const g of GATES) for (const s of [-1, 1]) for (let far = 5; far <= 40; far += 2.5) { const a = [g.x - 3.2, ROAD.main - ROAD.half - 3], b = [g.x + s * far, ROAD.main + (s < 0 ? -3.2 : 3.2)]; for (const o of P.solids) { if (o[1] - o[4] > PORT.level + 1.5 || o[1] + o[4] < PORT.level + 1.0 || o[7] === 'fence') continue; for (let t = 0; t <= 1; t += 0.01) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (Math.abs(x - o[0]) < o[3] && Math.abs(z - o[2]) < o[5]) { blind.push(`${g.id} ${far} ${o[7]}`); break; } } } }
    say(!blind.length, 'clear view of 40 m at the two gates', blind.slice(0, 5).join('; ')); }

// 4. Big things clear of each other: cranes, gantries, stacks, masts, ship and quay.
{ const hit = [], S = P.solids.filter(s => !['fence', 'bollard'].includes(s[7]) && s[1] - s[4] < PORT.level + 20), over = (a, b) => { const e = 0.02; return Math.abs(a[0] - b[0]) < a[3] + b[3] - e && Math.abs(a[1] - b[1]) < a[4] + b[4] - e && Math.abs(a[2] - b[2]) < a[5] + b[5] - e; };
    S.forEach((a, i) => { for (let j = 0; j < i; j++) { const b = S[j]; if (a[7] !== b[7] && over(a, b)) hit.push(`${a[7]} ${a[0].toFixed(1)},${a[2].toFixed(1)} / ${b[7]} ${b[0].toFixed(1)},${b[2].toFixed(1)}`); } });
    say(!hit.length, 'cranes, stacks, masts and loose things do not touch', hit.slice(0, 6).join('; '));
    say(SHIP.z + SHIP.B < PORT.face, 'ship clear of the quay', `${(PORT.face - SHIP.z - SHIP.B).toFixed(1)} m`); say(TUG.z + 15 < PORT.face && TUG.x - 16 > SHIP.x + SHIP.L, 'tug clear of ship and quay');
    const runs = CRANES.map(c => c.x).sort((a, b) => a - b); say(runs.every((x, i) => !i || x - runs[i - 1] > 27), 'cranes clear of each other', runs.join(' ')); say(MASTS.every(([x, z]) => z > RAIL.land + 1 && GANTRIES.every(g => Math.abs(z - (GANTRY.z - GANTRY.half)) > 0.8)), 'masts beside the rails'); }

// 5. Shapes: whole numbers, inside bounds, normals of length one.
{ let tris = 0, wrong = []; const count = {}; for (const n of [...Object.keys(SHAPES), 'container0', 'container1']) { const g = finish(run(n)), v = g.position, m = v.length / 3; for (const q of v) if (!Number.isFinite(q)) { wrong.push(n + ' NaN'); break; } for (const i of g.index) if (i >= m) { wrong.push(n + ' index'); break; } if (g.index.length % 3) wrong.push(n + ' corners'); count[n] = g.index.length / 3; tris += count[n]; }
    say(!wrong.length, 'shapes are sound', wrong.join()); console.log('      triangles', JSON.stringify(count)); }

// 6. The net of roads: with and without the cities no end of a road is left without another road, and whatever was connected is.
const hyp = Math.hypot, ends = (net, more = []) => net.roads.flatMap(r => [[r, r.pts[0]], [r, r.pts.at(-1)]]).concat(more);
for (const [name, flags] of [['alone', {}], ['with Tokyo City', { tokyo: true }], ['with every city', { cbd: true, tokyo: true, west: true, forest: true }]]) {
    const w = name === 'alone' ? W : await world(flags), N = LAND.land.net, loose = net => { const E = ends(net); return E.filter(([r, p]) => !E.some(([o, q]) => o !== r && hyp(p[0] - q[0], p[1] - q[1]) < 14)).map(([r, p]) => `${r.id} ${p.map(Math.round)}`); };
    // The ends of the port's main road lie on the coast road, those of the yard road on the main road: a T, not an end to end.
    const was = new Set(loose(w.net)), now = loose(w.cut).filter(e => !was.has(e) && !/^knoll-west/.test(e)), T = N.roads.flatMap(L => [0, L.n].map(i => [L.id, Math.min(...[...N.roads, ...Object.values(N.old)].filter(o => o !== L).map(o => NET.nearest(o, L.x[i], L.z[i], true).d))]));
    say(!now.length && T.every(t => t[1] < 0.6), `no dead end, ${name}`, `${w.cut.roads.length} roads; ends left loose that were not: ${now.length ? now.join('; ') : 'none'}; new ends lie on another road within ${Math.max(...T.map(t => t[1])).toFixed(2)} m`);
}
await world(); const N = LAND.land.net, floor = (x, z) => LAND.floorAt(x, z) ?? W.terrain.heightAt(x, z);
{ const g = N.roads.map(L => { let m = 0; for (let i = 0; i < L.n; i++) m = Math.max(m, Math.abs(L.y[i + 1] - L.y[i]) / (L.s[i + 1] - L.s[i])); return [L.id, m]; }); say(g.every(q => q[1] <= 0.08), 'grades up to 8 %', g.map(q => `${q[0]} ${(q[1] * 100).toFixed(1)} %`).join(', ')); }
{ const r = N.roads.map(L => { let m = Infinity; for (let i = 3; i < L.n - 3; i++) { const a = Math.atan2(L.tz[i - 2], L.tx[i - 2]), b = Math.atan2(L.tz[i + 2], L.tx[i + 2]), d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); if (d > 1e-4) m = Math.min(m, (L.s[i + 2] - L.s[i - 2]) / d); } return [L.id, m]; }); say(r.every(q => q[1] >= 17.5), 'radii from 18 m', r.map(q => `${q[0]} ${q[1].toFixed(0)} m`).join(', ')); }
{ // Where one paving meets another: no step over 5 cm, no gap: along each arm of each junction across the end of its mouth, and right across the edge of the older road.
    let step = 0, at = '', gap = 0; for (const j of N.junctions) for (const a of j.arms) for (const o of [-0.8, -0.4, 0, 0.4, 0.8]) { const room = a.s > 0 ? a.L.len - a.q0 : a.q0; let last = null; for (let u = 0; u < Math.min(room, a.mouth + 12); u += 0.25) { const [x, z] = j.at(a, u, o * a.L.half), y = floor(x, z); if (last !== null) { const d = Math.abs(y - last) - 0.25 * 0.08; if (d > step) { step = d; at = `${j.id} ${a.L.id} ${x.toFixed(1)},${z.toFixed(1)}`; } } last = y; if (!(NET.paved(j, x, z) || NET.nearest(a.L, x, z, true).d <= a.L.half + 0.01)) gap++; } }
    say(step <= 0.05 && !gap, 'joins without step or gap', `largest step ${(step * 100).toFixed(1)} cm at ${at || '-'}, places without paving ${gap}`); }

// 7. Furniture and trees: nothing on a road, nothing in the way of the eye at a junction, nothing floating.
const RS = ROADS.solids(), roads = [...N.roads, ...Object.values(N.old)], over = (x, z) => Math.min(...roads.map(L => NET.nearest(L, x, z, true).d - L.half)), wood = finish(run('woods')).points;
{ const hit = RS.filter(s => s[7] !== 'rail' && corners(s).some(([x, z]) => over(x, z) < 0 || N.junctions.some(j => NET.paved(j, x, z)))).map(s => `${s[7]} ${s[0].toFixed(0)},${s[2].toFixed(0)}`), rail = RS.filter(s => s[7] === 'rail' && corners(s).some(([x, z]) => over(x, z) < -0.05)).map(s => `${s[0].toFixed(0)},${s[2].toFixed(0)}`); let trees = 0, near = 99; for (let i = 0; i < wood.length; i += 5) { const d = over(wood[i], wood[i + 2]); near = Math.min(near, d); if (d < 1.2 || N.junctions.some(j => NET.paved(j, wood[i], wood[i + 2])) || LAND.inPort(wood[i], wood[i + 2])) trees++; }
    say(!hit.length && !rail.length && !trees, 'nothing solid on the new roads and the older ones they join', `${RS.length} solids, ${wood.length / 5} trees, the nearest ${near.toFixed(1)} m from an edge; ${hit.concat(rail).slice(0, 6).join('; ')}`); }
{ const blind = [], S = [...P.solids, ...RS].filter(s => s[7] !== 'rail'); for (const j of N.junctions) for (const a of j.arms) if (a.yield) for (const b of j.arms) if (b !== a) for (let far = 6; far <= 40; far += 2) { const other = j.arms.filter(k => k.L !== a.L && !k.yield), stop = (() => { let u = 2; while (u < 60 && other.some(k => { const p = j.at(a, u, -2); return NET.nearest(k.L, p[0], p[1], true).d < k.L.half + 3; })) u += 0.25; return u; })(), eye = j.at(a, stop, -2), room = b.s > 0 ? b.L.len - b.q0 : b.q0; if (far > room) break; for (const o of [2, -2]) { const to = j.at(b, far, o), l = hyp(to[0] - eye[0], to[1] - eye[1]), y0 = floor(...eye) + 1.2, y1 = floor(...to) + 1.2; let why = '';
        for (let k = 1; k < l && !why; k += 0.5) { const t = k / l, x = eye[0] + (to[0] - eye[0]) * t, z = eye[1] + (to[1] - eye[1]) * t, y = y0 + (y1 - y0) * t; if (floor(x, z) > y) why = 'ground'; for (const s of S) if (Math.abs(x - s[0]) < 8 && Math.abs(z - s[2]) < 8 && y > s[1] - s[4] && y < s[1] + s[4]) { const c = Math.cos(s[6]), d = Math.sin(s[6]), u = x - s[0], v = z - s[2]; if (Math.abs(u * c - v * d) < s[3] && Math.abs(u * d + v * c) < s[5] && Math.max(s[3], s[5]) > 0.3) why = s[7]; } for (let i = 0; i < wood.length; i += 5) if (hyp(wood[i] - x, wood[i + 2] - z) < 0.4 + 0.9 * (wood[i + 3] < 0.5)) why = 'tree'; }
        if (why) blind.push(`${j.id} ${a.L.id} to ${b.L.id} ${far} m: ${why}`); } }
    say(!blind.length, 'clear view of 40 m at every junction', blind.slice(0, 5).join('; ')); }
{ let worst = 0, where = ''; for (let i = 0; i < wood.length; i += 5) { const y = floor(wood[i], wood[i + 2]), d = wood[i + 1] - y; if (d > 0 ? d > Math.max(worst, 0) : -d > Math.abs(worst)) { worst = d; where = `${wood[i].toFixed(0)},${wood[i + 2].toFixed(0)}`; } } say(worst < 0.5 && worst > -0.9, 'trees stand on the ground', `at most ${worst.toFixed(2)} m off, at ${where}`); }
{ const F = ROADS.furniture(), names = new Set(F.boards.flatMap(b => b.names.map(n => n[0] ?? n))); const poor = F.boards.filter(b => !N.junctions.some(j => { const d = hyp(j.x - b.x, j.z - b.z); return d > 20 && d < 130; })); say(!poor.length && F.boards.length >= 6 && F.stops.length === 4, 'direction signs before the junctions', `${F.boards.length} boards (${[...names].join(', ')}), ${F.stops.length} stop signs`); }

// 8. The land: the quay lies dry before deep water, the seabed goes down under the wall, the hills are where they were.
{ let high = -99, dry = 99; for (let x = PORT.x0 + 1; x < PORT.x1; x += 4) { high = Math.max(high, W.terrain.heightAt(x, PORT.face - 2)); for (let z = PORT.face + 1; z < PORT.back; z += 4) dry = Math.min(dry, PORT.level - W.terrain.heightAt(x, z)); } say(high < -4 && dry > 0.05, 'deep water at the wall, ground below the paving', `sea bed ${high.toFixed(1)} m or lower, paving at least ${dry.toFixed(2)} m above the ground under it`); }
{ const T = W.terrain, n = Math.sqrt(W.before.length) | 0; let changed = 0, box = [1e9, 1e9, -1e9, -1e9]; const other = bakeTerrain(W.net); for (let x = -2600; x <= 2600; x += 20) for (let z = -2600; z <= 2600; z += 20) if (Math.abs(T.heightAt(x, z) - other.heightAt(x, z)) > 0.02) { changed++; box = [Math.min(box[0], x), Math.min(box[1], z), Math.max(box[2], x), Math.max(box[3], z)]; } void n; say(box[0] >= -860 && box[2] <= 760 && box[1] >= -2260 && box[3] <= -1480, 'the island is as it was elsewhere', `changed between ${box.join(' ')}`); }
console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exitCode = bad ? 1 : 0;
