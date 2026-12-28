// T-057 stage A: gates of the autumn mountain (?hill=1) that need no browser. Usage: node tools/world2/hill_check.mjs
// HI1 determinism, list of files; HI2 what the cliff town and the uptown quarter repeat of its line; HI3 one road without a dead end:
// joins, grades, bends; HI4 its floor without steps, both ways; HI5 a rail or wall at every drop; HI6 nothing stands in the paving;
// HI7 the island's terrain keeps below it and is untouched elsewhere; HI8 the falls and the bridge;
// HI9 the map's navigation knows the road; HI10 the seams with the streets of the cliff town and of the vineyards. Exit code 1 if a gate fails.
import { readdirSync, readFileSync } from 'node:fs';
import { hillGround } from '../world_preview/hill_ground.js';

const { hill: L, terrain: T, before, resort, uptown } = await hillGround(), P = await import('../../js/world2/hill/plan.js'), W = await import('../../js/world2/hill/line.js'), U = await import('../../js/world2/uptown/map.js'), { unpackHouses, HOUSES } = await import('../../js/world2/resort/codec.js').then(async c => ({ ...c, ...await import('../../js/world2/resort/data.js') }));
const out = [], gate = (id, ok, rows) => { out.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`); for (const [k, v] of Object.entries(rows)) console.log(`   ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`); };
const hyp = Math.hypot, r2 = v => +v.toFixed(2), run = g => { let r; while (!(r = g.next()).done); return r.value; }, hash = A => { let h = 2166136261; const b = new Uint8Array(A.buffer, A.byteOffset, A.byteLength); for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
const trees = run(P.trees()), solids = run(P.solids(trees.list)), sum = () => [hash(L.land.H), hash(L.land.mask), hash(Float32Array.from(run(P.trees()).list)), hash(T.heights)], [up, loop, down] = ['up', 'loop', 'down'].map(id => L.roads.find(r => r.id === id));

{   // The same plan twice; every file of the folder is in the list the service worker's test reads.
    const a = sum(), H = T.heights.slice(); T.heights.set(before); P.forget(); L.dig(T); const b = sum(), dir = new URL('../../js/world2/hill/', import.meta.url), have = readdirSync(dir).filter(f => f.endsWith('.js')), text = have.map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n'), listed = L.FILES.filter(f => f.startsWith('hill/')).map(f => f.slice(5));
    const missing = have.filter(f => !listed.includes(f)), extra = listed.filter(f => !have.includes(f)), chance = (text.match(/Math\.random|Date\.now/g) || []).length, third = (text.match(/https?:\/\//g) || []).length;
    gate('HI1', a.join() === b.join() && !missing.length && !extra.length && !chance && !third, { hashes: a, again: b, files: have.length, missing, extra, chance, third, same: hash(H) === a[3] });
}
{   // Copies of the line in files that load without ?hill=1 as well.
    const near = (p, q) => p.length === q.length && p.every((a, i) => a.every((v, k) => Math.abs(v - q[i][k]) < 0.02)), h = unpackHouses(HOUSES).find(h => h.id === resort.HILL.house), g = U.OPEN.find(o => o[0] === 'hill-gate'); let lip = 0; for (let x = -960; x < -870; x += 7) for (let z = 940; z < 1100; z += 7) lip = Math.max(lip, Math.abs(L.lip(x, z) - U.lip(x, z)));
    gate('HI2', near(resort.HILL.street.p, W.IN_TOWN.p) && resort.HILL.street.w === W.IN_TOWN.w && hyp(h.cx - W.HOUSE[0], h.cz - W.HOUSE[1]) < 3 && near(g[2], W.IN_VINES[2]) && g[3].h === W.IN_VINES[3].h && !lip, { town: resort.HILL.street.p.length, house: [h.id, r2(h.cx), r2(h.cz)], vines: g[2], lip });
}
{   // One way through: town, up, loop, down, vineyards.
    const rows = {}, end = (r, e) => { const p = L.along(r, e ? r.len : 0); return [p.x, p.z, p.y]; }, off = ([x, z, y], r) => { const [q, d] = L.nearestOn(r, x, z); return [r2(d), r2(Math.abs(L.heightOn(r, q) - y))]; };
    const T0 = resort.HILL.street.p, V0 = uptown.STREETS.concat(uptown.ROADS || [], uptown.ALL).find(s => s.id === 'hill-gate'), a = end(up, 0), z = end(down, 1), toTown = [r2(hyp(T0.at(-1)[0] - a[0], T0.at(-1)[2] - a[1])), r2(Math.abs(T0.at(-1)[1] - a[2]))], toVines = [r2(hyp(V0.line[0][0] - z[0], V0.line[0][1] - z[1])), r2(Math.abs(uptown.levelAt('hill-gate', 0) - 0.12 /* its carriageway lies a kerb below the land */ - z[2]))];
    const others = resort.streets.filter(s => s.n !== 'hillS'), first = T0[0], town = Math.min(...others.flatMap(s => { const p = s.p || s.line || []; return p.slice(1).map((b, i) => { const a = p[i], u = b[0] - a[0], v = b.at(-1) - a.at(-1), t = Math.max(0, Math.min(1, ((first[0] - a[0]) * u + (first[2] - a.at(-1)) * v) / (u * u + v * v || 1))); return hyp(first[0] - a[0] - t * u, first[2] - a.at(-1) - t * v); }); }));
    const villa = uptown.ALL.find(s => s.id === 'villa-road'), last = V0.line.at(-1), vines = Math.min(...villa.line.map(p => hyp(p[0] - last[0], p[1] - last[1]))), ends = { upOnLoop: off(end(up, 1), loop), downOnLoop: off(end(down, 0), loop), loopCloses: r2(hyp(end(loop, 0)[0] - end(loop, 1)[0], end(loop, 0)[1] - end(loop, 1)[1])), toTown, townStreet: r2(town), toVines, villaRoad: r2(vines) };
    let steep = 0, tight = 1e9; for (const r of L.roads) { let g = 0, R = 1e9; for (let q = 0; q + 10 <= r.len; q += 1) g = Math.max(g, Math.abs(L.heightOn(r, q + 10) - L.heightOn(r, q)) / 10); for (let q = 8; q + 8 < r.len; q += 2) { const p = L.along(r, q - 8), o = L.along(r, q + 8), k = Math.abs(p.tx * o.tz - p.tz * o.tx) / 16; if (k > 1e-6) R = Math.min(R, 1 / k); } rows[r.id] = { metres: Math.round(r.len), from: r2(L.heightOn(r, 0)), to: r2(L.heightOn(r, r.len)), gradePct: r2(g * 100), radius: r2(R) }; steep = Math.max(steep, g); tight = Math.min(tight, R); }
    gate('HI3', steep <= 0.1 && tight > 15 && ends.upOnLoop[0] < 6 && ends.downOnLoop[0] < 6 && ends.upOnLoop[1] < 0.15 && ends.downOnLoop[1] < 0.15 && ends.loopCloses < 0.1 && toTown[0] < 0.1 && toTown[1] < 0.1 && toVines[0] < 0.1 && toVines[1] < 0.1 && town < 1 && vines < 6 && L.LOOKOUTS.length === 3, { ...rows, ends, lookouts: L.LOOKOUTS.map(l => [l.r.id, Math.round(l.q)]) });
}
{   // What wheels stand on, in both lanes.
    let worst = 0, at = null, holes = 0, n = 0; for (const r of L.roads) for (const o of [-4.5, -2.5, 0, 2.5, 4.5]) { let y = null; for (let q = 0.5; q < r.len - 0.5; q += 0.5) { const p = L.along(r, q), v = L.floorAt(p.x + p.nx * o, p.z + p.nz * o, p.y + 1); n++; if (v === null) { holes++; continue; } if (y !== null && Math.abs(v - y) > worst) { worst = Math.abs(v - y); at = [r.id, q, o]; } y = v; } }
    gate('HI4', !holes && worst < 0.1, { places: n, holes, worstStepIn50cm: +worst.toFixed(3), at });
}
{   // Ground more than 2.6 m lower within 8 m of the paving asks for a rail, a lookout's wall or the parapet of a deck.
    const F = P.furniture(), walls = P.walls(), open = []; let n = 0; for (const r of L.roads) for (let q = 2; q < r.len - 2; q += 2) for (const s of [-1, 1]) { const p = L.along(r, q), e = L.halfAt(r, q) + L.extra(r, q, s), y = Math.min(...[5, 8].map(d => { const x = p.x + p.nx * s * (e + d), z = p.z + p.nz * s * (e + d); return L.floorAt(x, z, -1e6) ?? L.groundAt(x, z); })); if (p.y - y < 2.6 || L.spanAt(r, q)) continue; n++; const x = p.x + p.nx * s * e, z = p.z + p.nz * s * e; if (!F.rails.some(l => l.r === r && l.side === s && q >= l.a - 1 && q <= l.b + 1) && !walls.some(w => hyp((w[0] + w[2]) / 2 - x, (w[1] + w[3]) / 2 - z) < 3.5)) open.push([r.id, q, s]); }
    const pier = L.SPANS.filter(s => s.kind === 'viaduct').map(s => P.piers(s).map(p => r2(p.top - p.foot))); gate('HI5', !open.length && F.rails.length > 5 && pier.every(p => p.length >= 2), { drops: n, open: open.slice(0, 8), rails: F.rails.length, railMetres: Math.round(F.rails.reduce((s, l) => s + l.b - l.a, 0)), piers: pier, chevrons: F.chevrons.length, posts: F.posts.length, lamps: F.lamps.length });
}
{   // Trees with their trunks, and everything that collides, off the paving; none over the rim.
    const n = trees.list.length / 8; let nearest = 1e9, outside = 0; for (let i = 0; i < n; i++) { const x = trees.list[i * 8], z = trees.list[i * 8 + 2]; nearest = Math.min(nearest, P.offRoad(x, z)); if (L.maskAt(x, z) <= 0) outside++; } gate('HI6', n > 6000 && nearest > 2 && !outside, { trees: n, nearestToPaving: r2(nearest), outside, solids: solids.length / 6 });
}
{   // Every node of the island's terrain under the mountain lies below it; none beyond the rim has moved, but for the old crest at the vineyards.
    const { GRID: I } = T, G = L.G; let above = 0, worst = 0, moved = 0, crest = 0; for (let j = 0; j < I.nz; j++) for (let i = 0; i < I.nx; i++) { const k = j * I.nx + i, x = I.x0 + i * I.step, z = I.z0 + j * I.step, m = L.maskAt(x, z); if (m > 0.5) { const d = T.offset + T.quantum * T.heights[k] - L.groundAt(x, z); if (d > 0.05) { above++; worst = Math.max(worst, d); } } else if (T.heights[k] !== before[k]) { if (m > -14 && m <= 0 && x > -950 && x < -880 && z > 950 && z < 1090 && T.heights[k] < before[k]) crest++; else if (m <= 0) moved++; } }
    void G; gate('HI7', !above && !moved, { above, worst: r2(worst), movedOutside: moved, crestTrimmed: crest });
}
{   const s = L.SPANS.find(s => s.kind === 'arch'), c = L.along(s.r, (s.a + s.b) / 2), [d, i] = L.toStream(c.x, c.z), under = r2(c.y - L.streamY(i)), top = L.streamY(L.flow.length - 1); let last = 1e9, uphill = 0; for (let k = 0; k < L.flow.length; k++) { const y = L.streamY(k); if (y > last + 1e-3) uphill++; last = y; }
    const foot = L.groundAt(L.FALL.x + L.FALL.tx * 48, L.FALL.z + L.FALL.tz * 48); gate('HI8', d < 1 && under > 4 && top > 150 && foot < 0 && !uphill, { bridgeOverStream: under, streamBesideMiddle: r2(d), lip: r2(top), seabedAtFoot: r2(foot), uphill }); }
{   // The navigation of the map (?map2=1) goes over the mountain: from the street of the town to the villas.
    const { buildGraph } = await import('../../js/map2/route.js'), { mapLayer } = await import('../../js/world2/hill/index.js'), T0 = resort.HILL.street.p.map(p => [p[0], p[2]]), town = resort.streets.filter(s => s.n !== 'hillS').map(s => [s.p.map(p => [p[0], p.at(-1)]), 4]), quarter = uptown.ALL.map(s => [s.line, s.h, s.loop]), nav = run(buildGraph({ roads: [], layers: [['oldTown', { streets: [...town, [T0, 5]] }], ['oldTown', { streets: quarter }], ['hill', mapLayer()]] }));
    const v = uptown.ALL.find(s => s.id === 'villa-road').line[4], go = (a, b) => { const r = nav.path({ x: a[0], z: a[1] }, { x: b[0], z: b[1] }); return [!r.length, Math.round(r.reduce((s, p, i) => s + (i ? hyp(p.x - r[i - 1].x, p.z - r[i - 1].z) : 0), 0))]; }, there = go(T0[0], v), back = go(v, T0[0]);
    gate('HI9', !there[0] && !back[0] && there[1] > 4000 && there[1] < 5600 && Math.abs(there[1] - back[1]) < 5, { there, back });
}
{   // Over both seams, from the street of a town onto the road, in tracks half a metre apart: no step, no grass on the paving, the paving no wider or
    // narrower than the street's. cityFloor of index.js: the higher of both floors.
    const floor = (x, z) => { const l = [resort.floorAt(x, z), uptown.floorAt(x, z), L.floorAt(x, z)].filter(v => v !== null && v !== undefined); return l.length ? Math.max(...l) : null; }, rows = {}; let ok = true;
    for (const [id, r, e] of [['town', up, 0], ['vines', down, 1]]) {
        const a = L.along(r, e ? r.len : 0), s = e ? -1 : 1; let worst = 0, at = null, holes = 0; for (let o = -3.5; o <= 3.5; o += 0.5) { let last = null; for (let d = -5; d < 40; d += 0.25) { const p = d < 0 ? { x: a.x + a.tx * s * d, z: a.z + a.tz * s * d, nx: a.nx, nz: a.nz } : L.along(r, e ? r.len - d : d), y = floor(p.x + p.nx * o, p.z + p.nz * o); if (y === null) { holes++; continue; } if (last !== null && Math.abs(y - last) > worst) { worst = Math.abs(y - last); at = [d, o]; } last = y; } }
        let jump = 0; for (let d = 0.25; d < 60; d += 0.25) { const w = d => { const q = e ? r.len - d : d; return L.halfAt(r, q); }; jump = Math.max(jump, Math.abs(w(d) - w(d - 0.25))); }
        const street = e ? uptown.ALL.find(s => s.id === 'hill-gate').h : resort.HILL.street.w / 2 - 0.45, seam = Math.abs(L.halfAt(r, e ? r.len : 0) - street); rows[id] = { worstStepIn25cm: +worst.toFixed(3), at, holes, widthAtSeam: r2(seam), widthChangeIn25cm: +jump.toFixed(3) }; ok &&= worst < 0.06 && !holes && seam < 0.06 && jump < 0.02;
    }
    gate('HI10', ok, rows);
}
console.log(out.every(Boolean) ? 'ALL PASS' : 'FAILED'); process.exit(out.every(Boolean) ? 0 : 1);
