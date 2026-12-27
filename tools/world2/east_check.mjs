// T-051 stage 1: gates of Palm Harbour (?east=1) that need no browser. Usage: node tools/world2/east_check.mjs [--only EC1,EC4]
// EC1 the generated files are what the plan gives, twice the same, and the list of files for offline use is complete;
// EC2 no dead end, every street reachable by car from the bay city and from Golden Shore; EC3 grades, seams, terrain below the
// ground; EC4 nothing overlaps: buildings, plots, streets, the island's kept roads, the neighbours; EC5 content;
// EC6 meshes: finite, triangles in all by form; EC7 without the flag Golden Shore is what it was.
// Every number is printed; exit code 1 if a gate fails.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

globalThis.__VH_EAST = true;
const at = p => new URL('../../js/world2/' + p, import.meta.url).href, [L, N, D, P, S, J, W, WN, WP, B, BP, R, TR, TK, RV] = await Promise.all(['east/land.js', 'east/net.js', 'east/data.js', 'east/plan.js', 'east/solids.js', 'east/jobs.js', 'westcoast/land.js', 'westcoast/net.js', 'westcoast/plan.js', 'bay/land.js', 'bay/plan.js', 'roads.js', 'terrain.js', 'tokyo/land.js', 'river/world.js'].map(p => import(at(p))));
const i = process.argv.indexOf('--only'), ONLY = i < 0 ? [] : process.argv[i + 1].split(','), want = id => !ONLY.length || ONLY.includes(id), out = [];
const gate = (id, ok, rows) => { out.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`); for (const [k, v] of Object.entries(rows)) console.log(`   ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`); };
const hyp = Math.hypot, r2 = v => +v.toFixed(2), few = a => [a.length, ...a.slice(0, 5)], plan = P.loadPlan(), H = plan.houses;
const hash = v => { const s = JSON.stringify(v, (k, x) => ArrayBuffer.isView(x) ? Array.from(x) : x instanceof Map || typeof x === 'function' ? undefined : x); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(16); };
const older = W.cut(TK.cut(R.ROADS2, R.JUNCTIONS, R.DECKS)), net = L.cut(older);

if (want('EC1')) {
    let tool = true; try { execFileSync(process.execPath, [fileURLToPath(new URL('east_plan.mjs', import.meta.url)), '--check'], { stdio: 'pipe' }); } catch (e) { tool = String(e.stdout) + String(e.stderr); }
    const there = readdirSync(new URL('../../js/world2/east/', import.meta.url)).map(f => 'east/' + f).sort(), listed = [...L.FILES].sort(), a = hash([P.loadPlan().houses, S.colliders(plan).spots]), b = hash([P.loadPlan().houses, S.colliders(plan).spots]);
    gate('EC1 generated files, determinism, files', tool === true && a === b && there.join() === listed.join(), { tool, first: a, second: b, files: there.length, missing: there.filter(f => !listed.includes(f)), gone: listed.filter(f => !there.includes(f)) });
}
if (want('EC2')) {
    // Where the ends of the streets go on: another street of the district, a street of Golden Shore, a road of the island, the avenue of the bay city.
    const ends = [], joins = { golden: [], bay: [] }, bay = (await import(at('bay/streets.js'))).STREETS;
    for (const s of N.streets) for (const q of [s.skip, s.len]) {
        const p = N.along(s, q), j = N.junctions.find(j => j.on.some(([o, k]) => o === s && Math.abs(k - q) < 12)); if (j) { ends.push([s.id, 'junction']); continue; }
        const west = WN.streets.find(o => WN.nearest(o, p.x, p.z).d < 1.5), old = net.roads.find(r => [r.pts[0], r.pts.at(-1)].some(e => hyp(e[0] - p.x, e[1] - p.z) < 1.5)), av = Object.values(bay).find(o => [o.pts[0], o.pts.at(-1)].some(e => hyp(e[0] - p.x, e[1] - p.z) < 1.5));
        if (west) joins.golden.push(s.id + ' - ' + west.id); else if (old) joins.bay.push(s.id + ' - ' + old.id); else if (av) joins.bay.push(s.id + ' - ' + av.name); else { ends.push([s.id, 'DEAD', r2(p.x), r2(p.z)]); }
    }
    const reach = from => { const seen = new Set(from); for (let more = true; more;) { more = false; for (const j of N.junctions) if (j.on.some(([s]) => seen.has(s.id))) for (const [s] of j.on) if (!seen.has(s.id)) { seen.add(s.id); more = true; } } return N.streets.filter(s => !seen.has(s.id)).map(s => s.id); };
    const dead = ends.filter(e => e[1] === 'DEAD'), cutOff = { golden: reach(joins.golden.map(j => j.split(' ')[0])), bay: reach(joins.bay.map(j => j.split(' ')[0])) };
    // The island's own roads that the district cut: none may be left with an end in nothing.
    const before = older, loose = [], tips = (n, r) => [r.pts[0], r.pts.at(-1)].map(e => [e, n.roads.some(o => o !== r && Math.min(...o.pts.map(p => hyp(p[0] - e[0], p[1] - e[1]))) < 8)]);
    for (const r of net.roads) { const was = before.roads.find(o => o.id === r.id); tips(net, r).forEach(([e, ok], k) => { if (ok || !tips(before, was)[k][1] && e === was.pts.at(k ? -1 : 0)) return; const on = N.streets.some(s => N.nearest(s, ...e).d < s.half + 9) || WN.streets.some(s => WN.nearest(s, ...e).d < s.half + 9) || Object.values(bay).some(s => Math.min(...s.pts.map(p => hyp(p[0] - e[0], p[1] - e[1]))) < 20); if (!on) loose.push([r.id, k, ...e.map(Math.round)]); }); }
    gate('EC2 no dead end, all reachable', !dead.length && !loose.length && !cutOff.golden.length && !cutOff.bay.length && joins.golden.length >= 4 && joins.bay.length >= 2, { streets: N.streets.length, metres: Math.round(N.streets.reduce((a, s) => a + s.len - s.skip, 0)), junctions: N.junctions.length, joins, dead, cutOff, looseRoads: loose });
}
if (want('EC3')) {
    const grades = {}, steps = []; let gap = 0, over = [], worst = -9;
    for (const s of N.streets) { let g = 0; for (let q = s.skip; q < s.len - 12; q += 2) { const a = N.along(s, q), b = N.along(s, q + 12); g = Math.max(g, Math.abs(L.groundY(b.x, b.z) - L.groundY(a.x, a.z)) / 12); } grades[s.id] = +(g * 100).toFixed(1); for (let q = s.skip; q < s.len - 1; q += 0.5) { const a = N.along(s, q), b = N.along(s, q + 0.5), d = Math.abs(L.groundY(b.x, b.z) - L.groundY(a.x, a.z)); if (d > 0.12) steps.push([s.id, r2(q), r2(d)]); } }
    const E = L.EDGE || D.EDGE; for (let i = 0; i < D.LINES.west - 1; i++) for (let t = 0; t < 1; t += 0.02) { const x = E[i][0] + (E[i + 1][0] - E[i][0]) * t, z = E[i][1] + (E[i + 1][1] - E[i][1]) * t; gap = Math.max(gap, Math.abs(L.groundY(x, z) - W.groundY(x, z))); }
    const T = TR.bakeTerrain({ roads: older.roads, junctions: older.junctions }); RV.dig(T); B.dig(T); W.dig(T, older.roads); L.dig(T, net.roads);
    for (let x = L.BOX[0]; x < L.BOX[2]; x += 2.7) for (let z = L.BOX[1]; z < L.BOX[3]; z += 2.9) { if (!L.inside(x, z)) continue; const e = T.heightAt(x, z) - L.surfaceAt(x, z); worst = Math.max(worst, e); if (e > 0) over.push([r2(x), r2(z), r2(e)]); }
    gate('EC3 grades, seams, terrain', Math.max(...Object.values(grades)) <= 14 && !steps.length && gap < 0.02 && !over.length, { steepestPercentOver12m: grades, above10: Object.keys(grades).filter(k => grades[k] > 10), steps: few(steps), seamToGoldenShoreMetres: +gap.toFixed(4), terrainOverGround: few(over), nearest: r2(worst) });
}
if (want('EC4')) {
    const bad = [], quads = H.map(h => P.masses(h).filter(b => b[3] > 1).map(b => { const c = Math.cos(h.ry), s = Math.sin(h.ry); return [[b[0], b[4]], [b[1], b[4]], [b[1], b[5]], [b[0], b[5]]].map(([u, v]) => [h.x + u * c + v * s, h.z - u * s + v * c]); }));
    const hit = (A, B, m = 0) => { for (const [P, Q] of [[A, B], [B, A]]) for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], l = hyp(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l, d = R => R.map(p => (p[0] - a[0]) * nx + (p[1] - a[1]) * nz), x = d(P), y = d(Q); if (Math.min(...y) > Math.max(...x) - m || Math.max(...y) < Math.min(...x) + m) return false; } return true; };
    const near = (a, b, r) => hyp(a[0][0] - b[0][0], a[0][1] - b[0][1]) < r, along = q => { const o = []; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], n = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 1.5); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
    const west = WP.loadPlan().houses.filter(h => h.z > 1650).map(h => { const c = Math.cos(h.ry), s = Math.sin(h.ry); return [[-h.w / 2, 0], [h.w / 2, 0], [h.w / 2, -h.d], [-h.w / 2, -h.d]].map(([u, v]) => [h.x + u * c + v * s, h.z - u * s + v * c]); });
    const bay = BP.planCity(), towers = [...bay.buildings, ...bay.low].map(b => b.podium).filter(Boolean), inRing = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    const plots = H.map(h => P.plotOf(h));
    for (let i = 0; i < H.length; i++) {
        for (const q of quads[i]) { for (const [x, z] of along(q)) { if (!L.inside(x, z)) bad.push(['outside', i, r2(x), r2(z)]); const s = N.streetAt(x, z); if (s && s.e < 1.5) bad.push(['street', i, s.s.id, r2(s.e)]); if (net.roads.some(r => r.pts.some((p, k) => k && (() => { const o = r.pts[k - 1], dx = p[0] - o[0], dz = p[1] - o[1], t = Math.max(0, Math.min(1, ((x - o[0]) * dx + (z - o[1]) * dz) / (dx * dx + dz * dz || 1))); return hyp(x - o[0] - dx * t, z - o[1] - dz * t) < r.half + 1; })()))) bad.push(['island road', i]); if (towers.some(t => inRing(t, x, z))) bad.push(['bay city', i]); }
            if (west.some(w => near(w, q, 90) && hit(w, q))) bad.push(['golden shore', i]); }
        for (let j = i + 1; j < H.length; j++) { if (hyp(H[i].x - H[j].x, H[i].z - H[j].z) > 130) continue; if (quads[i].some(a => quads[j].some(b => hit(a, b)))) bad.push(['buildings', i, j]); if (plots[i].length === 4 && plots[j].length === 4 && hit(plots[i], plots[j], 0.05)) bad.push(['plots', i, j]); }
    }
    // The water of a pool lies inside its own plot and in no house.
    for (const h of H) if (h.pool) { const p = h.pool, c = Math.cos(p.ry), s = Math.sin(p.ry), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [p.x + a * p.hx * c + b * p.hz * s, p.z - a * p.hx * s + b * p.hz * c]); if (quads.some(l => l.some(b => near(b, q, 60) && hit(b, q)))) bad.push(['pool in house', r2(p.x), r2(p.z)]); if (q.some(([x, z]) => !inRing(P.plotOf(h), x, z))) bad.push(['pool off plot', r2(p.x), r2(p.z)]); }
    gate('EC4 nothing overlaps', !bad.length, { buildings: H.length, neighbours: [west.length, towers.length], bad: few(bad), kinds: [...new Set(bad.map(b => b[0]))] });
}
if (want('EC5')) {
    const V = H.filter(h => h.f !== 'mid'), M = H.filter(h => h.f === 'mid'), count = (a, f) => { const o = {}; for (const h of a) { const k = f(h); o[k] = (o[k] || 0) + 1; } return o; }, kits = count(V, h => h.kit), floors = count(M, h => h.n), mean = (z0, z1) => { const a = M.filter(h => h.z >= z0 && h.z < z1); return r2(a.reduce((s, h) => s + h.n, 0) / (a.length || 1)); };
    const bare = V.filter(h => !h.pool || !P.walls(h).length || !h.entry.drive).length, storeys = M.map(h => h.n);
    // Villas and blocks change over from north to south, without a line between them.
    const vz = V.map(h => h.z).sort((a, b) => a - b), mz = M.map(h => h.z).sort((a, b) => a - b), mix = Math.round(vz.at(-1) - mz[0]);
    gate('EC5 content', V.length >= 40 && !bare && Object.keys(kits).length >= 8 && Math.min(...storeys) >= 4 && Math.max(...storeys) <= 8 && mix >= 120, { villas: V.length, designs: kits, withoutPoolWallOrDrive: bare, blocks: M.length, storeys: floors, meanStoreysNorthToSouth: [mean(0, 2030), mean(2030, 2130), mean(2130, 9999)], mixedOverMetres: mix, area: { hectares: r2(Math.abs(N.areaOf(D.EDGE)) / 1e4), box: L.BOX.map(Math.round) } });
}
if (want('EC6')) {
    const run = (n, a = {}) => { const it = J.JOBS[n](a); let r; do r = it.next(); while (!r.done); return r.value.value; }, p = run('plan'), rows = {}; let broken = 0;
    const look = r => { let t = 0; for (const b of [r.a, r.b]) { t += b.m / 3; const f = new Float32Array(b.data, 0, b.n * 8), q = new Uint32Array(b.data, b.n * 32, b.m); for (let i = 0; i < b.n; i++) for (const k of [0, 1, 2, 5, 6]) if (!Number.isFinite(f[i * 8 + k])) broken++; for (const v of q) if (v >= b.n) broken++; } return t; };
    for (const [name, job, lod] of [['horizon', 'far', -1], ['far', 'far', 0], ['middle', 'cell', 1], ['near', 'cell', 2]]) { let sum = 0, most = 0; for (const id of p.cells) { const t = look(run(job, { id, lod })); sum += t; most = Math.max(most, t); } rows[name] = { all: Math.round(sum), oneSquare: Math.round(most) }; }
    for (const lod of [1, 2]) { let most = 0; for (let id = 0; id < H.length; id++) most = Math.max(most, look(run('house', { id, lod }))); rows['house ' + lod] = { most: Math.round(most) }; }
    gate('EC6 meshes', !broken && rows.horizon.all < 60000, { broken, triangles: rows, squares: p.cells.length });
}
if (want('EC7')) {
    // The same modules in a process without the flag: no street of Golden Shore more, no file of the district asked for.
    const code = `const N = await import(${JSON.stringify(at('westcoast/net.js'))}), G = await import(${JSON.stringify(at('westcoast/ground.js'))}); console.log(JSON.stringify([N.streets.length, N.streets.some(s => ['e5', 'e80', 'e88'].includes(s.id))]))`;
    const [n, extra] = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code]).toString()), src = readFileSync(new URL('../../js/world2/index.js', import.meta.url), 'utf8'), sw = readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
    gate('EC7 flag off', !extra && WN.streets.length === n + D.JOINTS.length && /onByDefault\('east'\)/.test(src.split('\n').find(l => l.includes('EAST_ON ='))), { streetsOfGoldenShore: [n, WN.streets.length], inPrecache: sw.includes('world2/east/') });
}
console.log(out.every(Boolean) ? 'ALL PASS' : 'FAILED'); process.exitCode = out.every(Boolean) ? 0 : 1;
