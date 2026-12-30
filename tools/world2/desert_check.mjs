// T-059 stage A: gates of the northwest desert (?desert=1) that need no browser. Usage: node tools/world2/desert_check.mjs
// DS1 determinism, list of files; DS2 what the desert repeats of the older roads near its joins is what those have today; DS3 every end of a road
// joined, no dead end, grades and bends; DS4 no step in any track of a road, over the seams of the older roads as well; DS5 the land outside the
// region is that of the game without the flag; DS6 nothing solid stands in the paving up to a lorry's height;
// DS7 the canyon: floor, height of its walls; DS8 the ground changes over 80 m and more at the ways in; DS9 no wall of the game stands across
// the new mouths on the coast; DS10 the map's navigation knows the roads. Exit code 1 if a gate fails.
import { readdirSync, readFileSync } from 'node:fs';

globalThis.__DESERT = {};       // resort/plan.js then opens the guard walls of the coast road, as in the game with the flag
const { hillGround } = await import('../world_preview/hill_ground.js'), at = n => import(`../../js/world2/${n}.js`), { terrain: T, resort } = await hillGround(true);
const [north, tokyo, west, roadsFile, tokyoNet] = await Promise.all(['north/land', 'tokyo/land', 'westcoast/land', 'roads', 'tokyo/net'].map(at)), before = Int16Array.from(T.heights);
const [D, L, G, J] = await Promise.all(['desert/plan', 'desert/land', 'desert/line', 'desert/jobs'].map(at)), { ROAD, roads, JOINS, older } = D, { along, nearest, heightOn } = G;
const net = L.cut(north.cut(west.cut(tokyo.cut(roadsFile.ROADS2, roadsFile.JUNCTIONS, roadsFile.DECKS)), T), T), edge = tokyoNet.streets.filter(s => s.id === 'windridge');
const others = [...net.roads.map(r => ({ id: r.id, half: r.half, pts: r.pts })), ...resort.streets.map(s => ({ id: s.n, half: s.w / 2, pts: s.p.map(p => [p[0], p[2]]), y: s.p.map(p => p[1]) })), ...edge.map(s => ({ id: s.id, half: s.half, pts: s.p }))];
const dig = () => { T.heights.set(before); J.forgetDesert(); L.dig(T, others); [...J.JOBS.start({ state: null })]; };
const out = [], gate = (id, ok, rows) => { out.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`); for (const [k, v] of Object.entries(rows)) console.log(`   ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`); };
const hyp = Math.hypot, r2 = v => +v.toFixed(2), run = g => { let r; while (!(r = g.next()).done); return r.value; }, hash = A => { let h = 2166136261; const b = new Uint8Array(A.buffer, A.byteOffset, A.byteLength); for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
const toLine = (P, x, z) => { let d = 1e9; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], u = P[i][0] - a, v = P[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); d = Math.min(d, hyp(x - a - u * t, z - b - v * t)); } return d; };
const solids = () => run(J.JOBS.solids({})).value, sum = () => [hash(L.land.H), hash(L.land.mask), hash(solids()), hash(T.heights)];
const wasAt = (x, z) => { const { GRID: I } = T, u = (x - I.x0) / I.step, v = (z - I.z0) / I.step, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = k => T.offset + T.quantum * before[k], k = j * I.nx + i; return (h(k) * (1 - a) + h(k + 1) * a) * (1 - b) + (h(k + I.nx) * (1 - a) + h(k + I.nx + 1) * a) * b; };
const oldFloor = (x, z) => { const l = [resort.floorAt(x, z), north.floorAt?.(x, z), tokyo.floorAt?.(x, z)].filter(v => v !== null && v !== undefined && Number.isFinite(v)); return l.length ? Math.max(...l) : null; };

dig();
{   const a = sum(); dig(); const b = sum(), dir = new URL('../../js/world2/desert/', import.meta.url), have = readdirSync(dir).filter(f => f.endsWith('.js')), text = have.map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n'), listed = L.FILES.filter(f => f.startsWith('desert/')).map(f => f.replace(/^.*\//, '').replace(/(\.js)?$/, '.js'));
    const missing = have.filter(f => !listed.includes(f)), extra = listed.filter(f => !have.includes(f)), chance = (text.match(/Math\.random|Date\.now/g) || []).length, third = (text.match(/https?:\/\//g) || []).length;
    gate('DS1', a.join() === b.join() && !missing.length && !extra.length && !chance && !third, { hashes: a, again: b, files: have.length, missing, extra, chance, third });
}
{   // Each point of the copies: beside which road of today it is, how far, how far its height.
    const rows = {}; let ok = true; for (const [id, r] of Object.entries(older)) { let far = 0, high = 0, name = '', wide = 0; for (let i = 0; i <= r.n; i++) { const x = r.x[i], z = r.z[i], o = others.map(o => [toLine(o.pts, x, z), o]).sort((a, b) => a[0] - b[0])[0], y = oldFloor(x, z) ?? wasAt(x, z) + 0.06; far = Math.max(far, o[0]); name = o[1].id; wide = o[1].half; high = Math.max(high, Math.abs(y - r.y[i])); } rows[id] = { road: name, metresAside: r2(far), metresInHeight: r2(high), half: [r.half, wide] }; if (far > 0.3 || high > 0.35 || Math.abs(wide - r.half) > 0.8) ok = false; }
    gate('DS2', ok, rows);
}
{   // An end is joined when it lies in the paving of a road of the game, level with it.
    const rows = {}, bad = []; for (const r of roads) for (const e of [0, 1]) {
        const p = along(r, e ? r.len : 0), j = JOINS.find(j => j.r === r && j.end === e); let to, d, dy;
        if (j) { const n = nearest(j.o, p.x, p.z); to = j.o.id; d = n.d - (j.old ? j.o.half : D.halfAt(j.o, n.q)); dy = Math.abs(heightOn(j.o, n.q) - p.y); }
        else { const o = others.map(o => [toLine(o.pts, p.x, p.z) - o.half, o]).sort((a, b) => a[0] - b[0])[0]; to = o[1].id; d = o[0]; dy = Math.abs((oldFloor(p.x, p.z) ?? wasAt(p.x, p.z)) - p.y); if (e === 1 && r.id === 'south') { const c = D.BUTTS.find(b => b[0] === 'south'); to = c[2]; d = p.z > -888 ? -1 : 9; } }
        rows[r.id + (e ? ' end' : ' start')] = `${to}, ${r2(p.x)} ${r2(p.z)}, ${r2(p.y)} m, in its paving by ${r2(-d)} m, ${r2(dy)} m in height`; if (d > 0.3 || dy > 0.3) bad.push(r.id + e);
    }
    let steep = 0, where = null, tight = 1e9; for (const r of roads) { for (let q = 0; q + 10 <= r.len; q++) { const g = Math.abs(heightOn(r, q + 10) - heightOn(r, q)) / 10; if (g > steep) { steep = g; where = [r.id, q]; } } for (let q = 8; q + 8 < r.len; q += 2) { const a = along(r, q - 8), b = along(r, q + 8), t = Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz)); tight = Math.min(tight, 16 / Math.max(t, 1e-6)); } }
    gate('DS3', !bad.length && steep <= 0.1 && tight > 15, { ...rows, bad, steepestOver10m: +steep.toFixed(3), where, tightestBend: Math.round(tight), kilometres: r2(roads.reduce((s, r) => s + r.len, 0) / 1000) });
}
{   // What wheels stand on, every 25 cm, in five tracks. Roads that go straight on in an older one: 20 m of that one too, along its own line.
    const floor = (x, z) => L.floorAt(x, z) ?? oldFloor(x, z) ?? T.heightAt(x, z); let worst = 0, where = null, n = 0; const over = [], walk = (id, P, half) => { for (const o of [-0.7, -0.35, 0, 0.35, 0.7]) { let y = null, m = 0; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], u = P[i][0] - a, v = P[i][1] - b, l = hyp(u, v), k = Math.max(1, Math.round(l / 0.25)); for (let e = 0; e < k; e++) { const h = half(i), x = a + u * e / k - v / l * o * h, z = b + v * e / k + u / l * o * h, f = floor(x, z); m += l / k; if (y !== null) { const s = Math.abs(f - y); n++; if (s > worst) { worst = s; where = [id, r2(m), o, r2(x), r2(z)]; } if (s > 0.12) over.push([id, r2(m), o, r2(s)]); } y = f; } } } };
    for (const r of roads) { const q = i => Math.min(r.len, i / 4), P = Array.from({ length: Math.floor(r.len * 4) + 1 }, (_, i) => { const p = along(r, q(i)); return [p.x, p.z]; }); walk(r.id, P, i => D.halfAt(r, q(i))); }
    for (const [id, e, to] of D.BUTTS) { const r = ROAD[id], c = along(r, e ? r.len : 0), o = others.map(o => [toLine(o.pts, c.x, c.z), o]).sort((a, b) => a[0] - b[0])[0]; if (id === 'south') { walk('seam ' + id, [[-120, -890], [-120, -870]], () => 4.5); continue; }
        const P = o[1].pts.map(p => [p[0], p[1]]), first = hyp(P[0][0] - c.x, P[0][1] - c.z) < hyp(P.at(-1)[0] - c.x, P.at(-1)[1] - c.z), Q = first ? P : P.reverse(); let l = 0, k = 1; while (k < Q.length && l < 20) l += hyp(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]), k++; const b = along(r, e ? r.len - 4 : 4); walk('seam ' + id + ' ' + to, [[b.x, b.z], ...Q.slice(0, k)], () => Math.min(D.halfAt(r, e ? r.len : 0), o[1].half)); }
    gate('DS4', worst < 0.12, { places: n, worstStepIn25cm: +worst.toFixed(3), where, over: over.slice(0, 8) });
}
{   const { GRID: I } = T; let moved = 0, inside = 0, near = 0; for (let j = 0; j < I.nz; j++) for (let i = 0; i < I.nx; i++) { const k = j * I.nx + i, x = I.x0 + i * I.step, z = I.z0 + j * I.step; if (T.heights[k] === before[k]) continue; if (G.inRing(D.REGION, x, z)) inside++; else if (G.toRing(D.REGION, x, z) < I.step * 1.5) near++; else moved++; }
    let zs = -1e9; for (const p of D.REGION) zs = Math.max(zs, p[1]); let up = 0; for (let j = 0; j < I.nz; j++) for (let i = 0; i < I.nx; i++) { const x = I.x0 + i * I.step, z = I.z0 + j * I.step; if (L.holds(x, z) && G.toRing(D.REGION, x, z) > 8 && T.heightAt(x, z) > L.groundAt(x, z) + 0.02) up++; }
    gate('DS5', !moved && !up, { nodesMovedInside: inside, atTheRim: near, movedOutside: moved, islandAboveTheDesert: up, southernmost: zs });
}
{   const S = solids(), bad = [], n = S.length / 7; let least = 1e9; for (let i = 0; i < n; i++) { const [x, z, hx, hz, yaw, y0, y1] = S.subarray(i * 7, i * 7 + 7), c = Math.cos(yaw), s = Math.sin(yaw); for (let a = -1; a <= 1; a += Math.min(1, 1 / Math.max(hx, 0.1))) for (let b = -1; b <= 1; b += Math.min(1, 1 / Math.max(hz, 0.1))) { const u = a * hx, v = b * hz, px = x + u * c + v * s, pz = z - u * s + v * c; for (const h of D.near(px, pz)) if (h.d < 1e8 && D.outside(h, px, pz) < -0.05) { const y = D.levelAt(h.r, h.q, px, pz); if (y1 > y + 0.3 && y0 < y + 4.5) bad.push([h.r.id, r2(h.q), r2(px), r2(pz), r2(D.outside(h, px, pz))]); else if (y0 >= y + 4.5) least = Math.min(least, y0 - y); } } }
    gate('DS6', !bad.length, { boxes: n, inThePaving: bad.length, first: bad.slice(0, 6), leastRoomAbove: least > 1e8 ? 'nothing solid above a road' : r2(least), tunnel: D.TUNNEL.high });
}
{   const C = ROAD.canyon, R = await at('desert/rock'), high = [], face = []; let q0 = 1e9, q1 = 0; for (let q = 0; q < C.len; q += 5) for (const s of [-1, 1]) if (L.wallAt(q, s) > 0.9) { high.push(L.capY(q, s) - along(C, q).y); face.push(R.faceAt(q, s, 1.5)); q0 = Math.min(q0, q); q1 = Math.max(q1, q); } high.sort((a, b) => a - b); face.sort((a, b) => a - b); const share = high.filter(h => h >= 30 && h <= 50).length / high.length, least = face[0];
    gate('DS7', D.HALF.canyon * 2 === 13 && share > 0.8 && high.at(-1) <= 50 && q1 - q0 > 800 && least > D.HALF.canyon + 2, { road: D.HALF.canyon * 2, wallsFrom: q0, to: q1, height: [r2(high[0]), r2(high[high.length >> 1]), r2(high.at(-1))], shareBetween30and50: r2(share), rockFromTheMiddleOfTheRoad: [r2(least), r2(face[face.length >> 1])] });
}
{   // Along the north road from where the sand is whole to where the old ground is: how far. And the salt on the north road.
    const rows = {}; let ok = true; for (const [name, r] of [['port, by the north road', ROAD.north]]) { let a = null, b = null; for (let k = 0; k <= r.len; k++) { const p = along(r, k), v = D.dry(p.x + p.nx * 14, p.z + p.nz * 14); if (v > 0.98) a = k; if (b === null && a !== null && v < 0.002 && k > a) { b = k; break; } } rows[name] = { sandWholeTo: a, oldGroundFrom: b, metres: a !== null && b !== null ? b - a : null }; if (!(a !== null && b !== null && b - a >= 80)) ok = false; }
    // The same across the whole southern rim, towards downtown.
    let least = 1e9, sum = 0, n = 0; for (let x = -1300; x < 380; x += 40) { let a = null, b = null; for (let z = -1010; z < -860; z += 1) { const v = D.dry(x, z); if (v > 0.98) a = z; if (v < 0.002 && b === null) b = z; } if (a !== null && b !== null && b > a) { least = Math.min(least, b - a); sum += b - a; n++; } } rows.southernRim = { places: n, least, mean: Math.round(sum / Math.max(1, n)) };
    let s0 = null, s1 = null; for (let q = 0; q < ROAD.north.len; q++) { const p = along(ROAD.north, q); if (D.saltAt(p.x, p.z) > 0.5) { s0 ??= q; s1 = q; } } rows.salt = { from: s0, to: s1 }; gate('DS8', ok && least >= 80 && s1 - s0 > 40, rows);
}
{   // The guard walls of the coast road: open where the roads come out, whole elsewhere.
    const rows = {}; let ok = true; const text = readFileSync(new URL('../../js/world2/resort/plan.js', import.meta.url), 'utf8'); for (const [id, r, e] of [['canyon', ROAD.canyon, 0], ['flats', ROAD.flats, 1]]) { const p = along(r, e ? r.len : 0), m = /GAPS = (\[\[.*?\]\])/.exec(text), g = JSON.parse(m[1]).map(g => hyp(g[0] - p.x, g[1] - p.z)); rows[id] = { mouth: [r2(p.x), r2(p.z)], gapAt: r2(Math.min(...g)) }; if (Math.min(...g) > 3) ok = false; } gate('DS9', ok, rows);
}
{   const { buildGraph } = await import('../../js/map2/route.js'), { mapLayer } = await at('desert/index'), lines = others.map(o => ['mountain', o.pts]), graph = l => run(buildGraph({ roads: [], layers: [['desert', { roads: l }]] })), len = (nav, a, b) => { const r = nav.path({ x: a[0], z: a[1] }, { x: b[0], z: b[1] }); return r.length ? Math.round(r.reduce((s, p, i) => s + (i ? hyp(p.x - r[i - 1].x, p.z - r[i - 1].z) : 0), 0)) : null; };
    const w = graph(lines.concat(mapLayer().roads)), o = graph(lines), rows = {}; let ok = true; for (const [k, a, b, most] of [['downtown to the west coast', [-120, -905], [-1418, -1160], 1700], ['Tokyo to the west coast', [395, -1330], [-1418, -1160], 2400], ['port to the mesa', [48, -1920], [-300, -1300], 2200]]) { const v = len(w, a, b); rows[k] = { with: v, without: len(o, a, b) }; if (!v || v > most) ok = false; }
    gate('DS10', ok, rows);
}
console.log(out.every(Boolean) ? 'ALL PASS' : 'FAILED'); process.exit(out.every(Boolean) ? 0 : 1);
