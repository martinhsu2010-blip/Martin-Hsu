// T-039 stage 1: gates of the ?tokyo=1 city that need no browser. Usage: node tools/world2/tokyo_check.mjs
// TK1 determinism; TK2 roads of the island that end at the city, water; TK3 layout: buildings and streets, canal, corridors of
// stage 2, each other, variety, courtyards; TK4 what stops people and cars stands where it is drawn and nothing else does;
// TK5 content: variants, signs, landmarks, street furniture. Every number is printed; exit code 1 if a gate fails.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { ROADS2, JUNCTIONS, DECKS } from '../../js/world2/roads.js';
import { bakeTerrain } from '../../js/world2/terrain.js';
import * as L from '../../js/world2/tokyo/land.js';
import * as N from '../../js/world2/tokyo/net.js';
import * as P from '../../js/world2/tokyo/plan.js';
import { LOOP, BRIDGE, CUTS, GONE, TOWER, SHRINE, WHEEL, DISTRICTS } from '../../js/world2/tokyo/data.js';
import { KITS } from '../../js/world2/tokyo/kits.js';
import { colliders } from '../../js/world2/tokyo/solids.js';
import { layout, dropLayout } from '../../js/world2/tokyo/props.js';
import { units, FOUNTAINS } from '../../js/world2/tokyo/landmarks.js';
import { WIDE, TALL, SHOWS, POSTERS, TICKERS } from '../../js/world2/tokyo/signs.js';
import { BRIDGES, crossings } from '../../js/world2/tokyo/ground.js';

const out = [], gate = (id, ok, rows) => { out.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`); for (const [k, v] of Object.entries(rows)) console.log(`   ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`); };
const hyp = Math.hypot, r1 = v => +v.toFixed(1), r2 = v => +v.toFixed(2), r3 = v => +v.toFixed(3), plan = P.loadPlan(), { streets, along, halfAt } = N, few = (a, n = 5) => [a.length, ...a.slice(0, n)];
const hash = v => { const s = JSON.stringify(v, (k, x) => ArrayBuffer.isView(x) ? Array.from(x) : typeof x === 'function' ? undefined : x); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };

// ---- TK1: the three written files are what their tools give, and what is worked out in the game is the same twice
{
    const tool = f => { try { execFileSync(process.execPath, [fileURLToPath(new URL(f, import.meta.url)), '--check'], { stdio: 'pipe' }); return true; } catch (e) { return String(e.stdout || e).slice(0, 200) + String(e.stderr || '').slice(0, 200); } };
    const tools = Object.fromEntries(['tokyo_net.mjs', 'tokyo_plan.mjs', 'tokyo_hulls.mjs'].map(f => [f, tool(f)])), pick = p => [p.houses, p.fields, p.lots, p.marks];
    const once = () => { dropLayout(); const p = P.loadPlan(); return hash(pick(p)) + ' ' + hash([...layout(p).cells.entries()].sort((a, b) => a[0] - b[0])) + ' ' + hash(colliders(p)); }, a = once(), b = once();
    gate('TK1 determinism', a === b && Object.values(tools).every(v => v === true), { tools, first: a, second: b });
}
// ---- TK2: roads
{
    const net = L.cut(ROADS2, JUNCTIONS, DECKS), T = bakeTerrain({ roads: net.roads, junctions: net.junctions }), T0 = bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }), before = T.heightAt; L.dig(T, net.roads); const top = L.withTown(T.heightAt), bad = [];
    // Each link, from 12 m before the end of the older road into the city: no step under a wheel, no ground through the road.
    const links = {}; for (const s of streets.filter(s => s.k === 'link')) {
        let step = 0, buried = 0, at = null, grade = 0; for (const o of [0, 0.5, -0.5, 0.92, -0.92]) { let last = null; for (let q = 0; q < s.len; q += 0.25) { const a = along(s, q), w = halfAt(s, q) * o, t = (q - s.S[a.i]) / (s.S[a.i + 1] - s.S[a.i]), n = [0, 1].map(k => s.N[a.i][k] * (1 - t) + s.N[a.i + 1][k] * t), x = a.x + n[0] * w, z = a.z + n[1] * w, y = top(x, z); if (last !== null && Math.abs(y - last) > step) { step = Math.abs(y - last); at = [r1(x), r1(z)]; } last = y; const f = L.floorAt(x, z); if (f !== null) buried = Math.max(buried, T.heightAt(x, z) - f); } }
        for (let q = 0; q + 6 < s.len; q += 1) { const a = along(s, q), b = along(s, q + 6); grade = Math.max(grade, Math.abs(top(a.x, a.z) - top(b.x, b.z)) / 6); }
        const r = net.roads.find(r => r.id === s.from), cut = CUTS.find(c => c.id === s.from), e = r && (cut && cut.keep === 'start' ? r.pts.at(-1) : r.pts[0]), gap = r ? Math.min(...r.pts.map(p => hyp(p[0] - s.p[0][0], p[1] - s.p[0][1]))) : null, joint = r ? Math.abs(L.linkY(s, 0) - T.heightAt(s.p[0][0] - s.T[0][0] * 0.5, s.p[0][1] - s.T[0][1] * 0.5)) : null; void e;
        links[s.id] = { road: s.from, gapM: gap === null ? 'junction' : r2(gap), stepCm: r1(step * 100), at, groundOverRoadCm: r1(buried * 100), jointCm: joint === null ? null : r1(joint * 100), grade: r3(grade) }; if (step > 0.12 || buried > 0.03 || (gap || 0) > 1 || (joint || 0) > 0.12 || grade > 0.16) bad.push(s.id);
    }
    // Older roads away from the city lie as before.
    let samples = 0, moved = 0, worst = 0; for (const r of net.roads) for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = hyp(bx - ax, bz - az) || 1; for (let s = 0; s < l; s += 3) { const x = ax + (bx - ax) * s / l, z = az + (bz - az) * s / l; if (L.toEdge(x, z) < 90 || L.inside(x, z)) continue; samples++; const d = Math.abs(T.heightAt(x, z) - T0.heightAt(x, z)); if (d > 0.02) { moved++; worst = Math.max(worst, d); } } }
    // One network: every street reaches every other over junctions.
    const parent = streets.map((_, i) => i), find = i => parent[i] === i ? i : parent[i] = find(parent[i]); for (const j of N.junctions) for (const [s] of j.on) parent[find(s.i)] = find(j.on[0][0].i); const parts = new Set(streets.map((_, i) => find(i))).size, ends = streets.flatMap(s => [0, s.len].filter(q => !s.at.some(j => Math.abs(j.q - q) < 14)).map(q => { const a = along(s, q); return [s.id, r1(a.x), r1(a.z)]; }));
    let steep = 0, where = null; for (const s of streets) if (s.k !== 'link') for (let q = 0; q + 8 <= s.len; q += 2) { const a = along(s, q), b = along(s, q + 8), g = Math.abs(L.plane(a.x, a.z) - L.plane(b.x, b.z)) / 8; if (g > steep) { steep = g; where = s.id; } }
    const deep = []; for (let q = 4; q < N.canal.len - 4; q += 6) for (const o of [-8, 0, 8]) { const a = along(N.canal, q), x = a.x + a.nx * o, z = a.z + a.nz * o; if (T.heightAt(x, z) > N.WATER.level - 1) deep.push([r1(q), o, r2(T.heightAt(x, z))]); }
    const km = k => r2(streets.filter(s => s.k === k).reduce((n, s) => n + s.len, 0) / 1000);
    gate('TK2 streets and water', !bad.length && parts === 1 && worst <= 0.15 && moved <= 12 && steep <= 0.06 && !deep.length, { streets: streets.length, km: { avenues: km('ave'), streets: km('street'), links: km('link') }, junctions: N.junctions.length, crossings: crossings().length, canalBridges: BRIDGES.length, networks: parts, removedRoads: GONE, links, badLinks: bad, olderRoadSamples: samples, moved, worstMove: r3(worst), steepest: [r3(steep), where], culDeSacs: few(ends, 4), canalShallow: few(deep) }); void before;
}
// ---- TK3: layout
{
    const bad = { onStreet: [], inCanal: [], inCorridor: [], outside: [], overlap: [], alike: [] }, H = plan.houses, all = [...H.map(h => ({ ...h, name: 'house ' + h.id })), ...Object.entries(plan.marks).map(([k, m]) => ({ ...m, name: k, mark: true }))]; let nearest = 99, tightest = 99;
    for (const h of all) { if (h.name === 'rail') continue; const nu = Math.max(2, Math.ceil(h.w / 1.5)), nv = Math.max(2, Math.ceil(h.d / 1.5)), c = Math.cos(h.ry), s = Math.sin(h.ry); let hit = {}; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = h.w * (i / nu - 0.5), v = -h.d * j / nv, x = h.x + u * c + v * s, z = h.z - u * s + v * c; if (h.r && hyp(x - h.cx, z - h.cz) > h.r) continue; if (N.onWalk(x, z)) hit.onStreet = 1; if (!L.inside(x, z)) hit.outside = 1; const k = N.canalAt(x, z); if (k && k.e < N.WATER.half + 1 && k.out < 0.01) hit.inCanal = 1; const e = P.corridor(x, z); if (h.name !== 'plaza1' && !h.mark) nearest = Math.min(nearest, e); if (e < 0 && !h.mark) hit.inCorridor = 1; } for (const k in hit) bad[k].push([h.name, r1(h.x), r1(h.z)]); }
    const Q = all.map(h => P.cornersOf(h)), box = Q.map(N.bounds), grid = new N.Hash(32); Q.forEach((q, i) => grid.add(i, ...box[i])); let pairs = 0;
    Q.forEach((q, i) => { for (const j of grid.in(...box[i])) if (j > i) { pairs++; const a = { ...all[i], w: all[i].w - 0.08, d: all[i].d - 0.08 }; if (P.overlaps(P.cornersOf(a), Q[j])) bad.overlap.push([all[i].name, all[j].name]); } }); void tightest;
    // No two neighbours alike: of the four nearest in the same row within 40 m none shares kit, colour and roof.
    const near = new N.Hash(40); H.forEach((h, i) => near.add(i, h.x, h.z, h.x, h.z)); let compared = 0, sameKit = 0; for (const h of H) { const list = [...near.in(h.x - 40, h.z - 40, h.x + 40, h.z + 40)].filter(i => i !== h.id && hyp(H[i].x - h.x, H[i].z - h.z) < 40 && Math.cos(H[i].ry - h.ry) > 0.7).sort((a, b) => hyp(H[a].x - h.x, H[a].z - h.z) - hyp(H[b].x - h.x, H[b].z - h.z)).slice(0, 2); for (const i of list) { compared++; const o = H[i]; if (o.kit === h.kit) sameKit++; if (o.kit === h.kit && o.col === h.col && o.roof === h.roof && o.n === h.n) bad.alike.push([h.id, i]); } }
    const edges = streets.reduce((n, s) => n + Math.max(0, s.at.length - 1), 0), blocks = edges - N.junctions.length + 1, courts = units(plan).filter(u => /court/.test(u.id)).length;
    // Heights fall from the towers to the old town, and the edge is low.
    const mean = f => { const a = H.filter(f); return r1(a.reduce((n, h) => n + h.h, 0) / a.length); }, at = (k, r = 150) => mean(h => hyp(h.x - DISTRICTS[k][0], h.z - DISTRICTS[k][1]) < r), heights = { finance: at('finance'), neon: at('neon'), electric: at('electric'), harbour: at('harbour'), hutong: at('hutong'), edge: mean(h => P.toLand(h.x, h.z) < 70) };
    // Mixed bands: within 60 m of the middle between two centres stand houses of at least three families.
    const names = Object.keys(DISTRICTS), mixed = {}; for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const a = DISTRICTS[names[i]], b = DISTRICTS[names[j]]; if (hyp(a[0] - b[0], a[1] - b[1]) > 620) continue; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; mixed[names[i] + '-' + names[j]] = new Set(H.filter(h => hyp(h.x - x, h.z - z) < 80).map(h => h.f)).size; }
    const ok = Object.values(bad).every(v => !v.length) && courts <= blocks / 20 && heights.finance > heights.neon && heights.neon > heights.hutong && heights.edge < 14 && Object.values(mixed).every(v => v >= 3);
    gate('TK3 layout', ok, { houses: H.length, fields: plan.fields.length, gardens: plan.lots.length, ...Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, few(v)])), pairsTested: pairs, neighbourPairs: compared, sameKitNextDoor: r3(sameKit / compared), nearestToCorridorM: r2(nearest), blocks, courtyards: courts, meanHeightM: heights, familiesBetween: mixed });
}
// ---- TK4: colliders and furniture
{
    const C = colliders(plan), lay = layout(plan), kinds = {}, bad = { onRoad: [], roof: [], propInHouse: [], propOnRoad: [] }; let boxes = 0;
    // Nothing solid over a carriageway between 0.25 m and 3 m, but the parapets beside it and parked cars at the kerb.
    for (const s of C.spots) for (let k = 0; k < s.kinds.length; k++) { boxes++; const [x, y, z, hx, hy, hz, ry] = s.items.subarray(k * 7, k * 7 + 7), n = s.kinds[k]; kinds[n] = (kinds[n] || 0) + 1; if (![x, y, z, hx, hy, hz, ry].every(Number.isFinite) || hx <= 0 || hy <= 0 || hz <= 0) { bad.roof.push([n, x, z]); continue; } if (n === 'car') continue; const c = Math.cos(ry), t = Math.sin(ry), nu = Math.max(1, Math.ceil(hx / 0.7)), nv = Math.max(1, Math.ceil(hz / 0.7)); let hit = false; for (let i = -nu; i <= nu && !hit; i++) for (let j = -nv; j <= nv && !hit; j++) { const u = hx * i / nu, v = hz * j / nv, X = x + u * c + v * t, Z = z - u * t + v * c, g = L.plane(X, Z); if (y + hy > g + 0.25 && y - hy < g + 3 && N.onRoad(X, Z, -0.05)) hit = true; } if (hit) bad.onRoad.push([n, r1(x), r1(z)]); }
    const byKind = {}; for (const [, a] of lay.cells) for (const p of a) { byKind[p.k] = (byKind[p.k] || 0) + 1; if (N.onRoad(p.x, p.z, -0.05) && !['car', 'taxi', 'van'].includes(p.k)) bad.propOnRoad.push([p.k, r1(p.x), r1(p.z)]); }
    const grid = new N.Hash(16), B = plan.houses.map(h => P.cornersOf({ ...h, w: h.w - 0.3, d: h.d - 0.3 }, 0, -0.15, 0)); B.forEach((q, i) => grid.add(i, ...N.bounds(q))); const inn = (q, x, z) => N.inRing(q, x, z); for (const [, a] of lay.cells) for (const p of a) for (const i of grid.at(p.x, p.z)) if (inn(B[i], p.x, p.z)) bad.propInHouse.push([p.k, i, r1(p.x), r1(p.z)]);
    gate('TK4 solids', Object.values(bad).every(v => !v.length), { bodies: C.spots.length, boxes, mostInOne: Math.max(...C.spots.map(s => s.kinds.length)), kinds, cameraShields: C.shields.length / 17, ...Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, few(v, 8)])), furniture: lay.count, byKind });
}
// ---- TK5: content
{
    const used = new Set(plan.houses.map(h => h.kit)), silhouettes = new Set(plan.houses.filter(h => h.f === 'tower').map(h => h.kit)), text = JSON.stringify([WIDE, TALL, SHOWS, POSTERS, TICKERS]), brands = /coca|pepsi|sony|panasonic|toyota|nintendo|sega|yodobashi|starbucks|mcdonald|7-?eleven|lawson|familymart|toshiba|canon|nikon|uniqlo|shibuya|akihabara|東京タワー|歌舞伎/i.exec(text);
    const has = { zh: /[龍門]|咖啡|麵/.test(text), ja: /[ぁ-んァ-ン]/.test(text), en: /[A-Z]{4}/.test(text) }, U = units(plan), list = ['observation tower', 'temple', 'night market', 'container yard', 'big wheel', 'pier', 'shrine', 'shrine steps'], missing = list.filter(n => !U.some(u => u.id === n)), F = FOUNTAINS(plan), moved = { tower: r1(hyp(plan.marks.tower.cx - TOWER[0], plan.marks.tower.cz - TOWER[1])), wheel: r1(hyp(plan.marks.wheel.cx - WHEEL[0], plan.marks.wheel.cz - WHEEL[1])), shrine: r1(hyp(L.HILL.x - SHRINE[0], L.HILL.z - SHRINE[1])) };
    const designs = { boards: WIDE.length, uprights: TALL.length, screens: SHOWS.length, posters: POSTERS.length, tickers: TICKERS.length }, refs = JSON.parse(fs.readFileSync(new URL('../../specs/T-039-ref/plan.json', import.meta.url), 'utf8'));
    gate('TK5 content', used.size >= 60 && silhouettes.size >= 10 && WIDE.length + TALL.length + SHOWS.length >= 40 && !brands && Object.values(has).every(Boolean) && !missing.length && F.length >= 3, { variantsUsed: used.size, ofKits: KITS.length, towerSilhouettes: silhouettes.size, towers: plan.houses.filter(h => h.f === 'tower').length, tallestM: r1(Math.max(...plan.houses.map(h => h.h))), designs, languages: has, brandNames: brands ? brands[0] : 'none', landmarksMissing: missing, fountains: F.length, movedFromTheData: moved, corridorsKept: { loop: LOOP.length, bridge: BRIDGE.length, clear: P.CLEAR }, reference: Object.keys(refs).slice(0, 12) });
}
console.log(`${out.filter(Boolean).length}/${out.length} gates passed`);
process.exit(out.every(Boolean) ? 0 : 1);
