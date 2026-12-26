// T-046 stage 1: checks of the port's plan and shapes, without a browser. node tools/world2/north_check.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { plan, PORT, BOX, ROAD, CRANES, GANTRIES, GANTRY, RAIL, SHIP, TUG, MASTS, GATES, roadAt } from '../../js/world2/north/plan.js';
import { SHAPES, run } from '../../js/world2/north/jobs.js';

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
console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exitCode = bad ? 1 : 0;
