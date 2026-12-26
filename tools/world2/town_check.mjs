// T-032 L3-0 Capeside gates that need no browser: TD1 layout, TD2 determinism, TD3 kit,
// TD4 floating / poke-through, TD9 locked files. Run at the repository root:
//   node tools/world2/town_check.mjs [--base SHA] [--pr-base SHA]
// T-032 L3-1: TE1 (every town in js/world2/towns/maps.js: the TD1 rules of tools/world2/town_rules.mjs
// by template, other towns included, TD2 determinism and stored maps, TD3 kit limits, TD4) and TE5
// (index.html, terrain.js, roads.js, base.js, water.js unchanged against the PR base; H-W2 lock).
// T-032 L3-2: TP0 (Northgate and Knoll placed; the stored files and minimap layers of the PR base's
// towns byte-identical) and TP1 (geometry of the 650 m unload radii: worst spot, closest hubs).
// Geometry here is independent of js/world2/town.js (own distances, own footprint corners).
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as THREE from '../../libs/three/build/three.module.js';
import {bakeTerrain} from '../../js/world2/terrain.js';
import {createWaterData} from '../../js/world2/water.js';
import {ROADS2, JUNCTIONS} from '../../js/world2/roads.js';

const args = process.argv.slice(2), baseArg = args.indexOf('--base');
// T-038 (the new world is the default), T-042 (the player's cars) and T-043 (game controller) changed index.html, in the hunks listed in tools/world2/hw2_hunks.json: this is it.
const INDEX_HTML = '073080ee51a0d72783b444dfe8aad15d596e53bc03a5f7ef79441f475ca36384';
let failed = 0;
function gate(id, fn) {
    try { const info = fn(); console.log(id, 'PASS', info === undefined ? '' : JSON.stringify(info)); }
    catch (e) { failed++; console.error(id, 'FAIL', e.message); }
}
if (!existsSync('js/world2/town.js') || !existsSync('js/world2/towns/capeside.js')) {
    for (const id of ['TD1', 'TD2', 'TD3', 'TD4']) console.error(id, 'FAIL js/world2/town.js or towns/capeside.js missing (no town on this build)');
    process.exit(1);
}
const town = await import('../../js/world2/town.js');
const {CAPESIDE} = await import('../../js/world2/towns/capeside.js');
const terrain = bakeTerrain({roads: ROADS2, junctions: JUNCTIONS}), H = terrain.heightAt, waterAt = createWaterData(terrain).waterAt;
const ctx = {roads: ROADS2, heightAt: H, waterAt};
const t0 = performance.now(), plan = town.planTown(CAPESIDE, ctx), planMs = performance.now() - t0;
if (args.includes('--write-map')) {
    const file = 'js/world2/towns/capeside.js', src = readFileSync(file, 'utf8'), line = '    map: ' + JSON.stringify(town.mapOf(plan)) + '\n';
    writeFileSync(file, src.replace(/^    map: .*\n/m, line));
    console.log('wrote', file, line.length, 'bytes');
    process.exit(0);
}

// Independent geometry.
const segd = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l)) : 0; return Math.hypot(x - a - t * dx, z - b - t * dz); };
const live = ROADS2.filter(r => !(r.needsDeck && !r.deck) && r.pts.some(([x, z]) => Math.hypot(x - CAPESIDE.node[0], z - CAPESIDE.node[1]) < 900));
const edge = (x, z, r) => { let d = Infinity; for (let i = 1; i < r.pts.length; i++) d = Math.min(d, segd(x, z, ...r.pts[i - 1], ...r.pts[i])); return d - r.half; };
// Footprint corners from (x, z, ry, w, d): local x -> (cos ry, -sin ry), local z -> (sin ry, cos ry).
const cornersOf = b => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => [
    b.x + a * b.w / 2 * Math.cos(b.ry) + c * b.d / 2 * Math.sin(b.ry), b.z - a * b.w / 2 * Math.sin(b.ry) + c * b.d / 2 * Math.cos(b.ry)]);
const ring = (pts, step) => { const out = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
        for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; };
const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
// Distance between two convex polygons (0 when they overlap).
const polyDist = (P, Q) => {
    if (P.some(([x, z]) => inPoly(x, z, Q)) || Q.some(([x, z]) => inPoly(x, z, P))) return 0;
    const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let i = 0; i < P.length; i++) for (let j = 0; j < Q.length; j++) {
        const a = P[i], b = P[(i + 1) % P.length], c = Q[j], d = Q[(j + 1) % Q.length];
        if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return 0;
    }
    let d = Infinity;
    for (const [A, B] of [[P, Q], [Q, P]]) for (const [x, z] of A) for (let i = 0; i < B.length; i++) d = Math.min(d, segd(x, z, ...B[i], ...B[(i + 1) % B.length]));
    return d;
};
const streetPoly = s => { const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), ux = (s.b[0] - s.a[0]) / L, uz = (s.b[1] - s.a[1]) / L, w = s.half + s.walk;
    return [[s.a[0] - uz * w, s.a[1] + ux * w], [s.b[0] - uz * w, s.b[1] + ux * w], [s.b[0] + uz * w, s.b[1] - ux * w], [s.a[0] + uz * w, s.a[1] - ux * w]]; };
const solid = plan.buildings;

gate('TD1', () => {
    const c = plan.counts, info = {planMs: Math.round(planMs), buildings: c.buildings, shops: c.shops, church: c.church, market: c.market,
        streets: plan.streets.length, props: plan.props.length};
    assert(c.buildings >= 70 && c.buildings <= 90, 'buildings ' + c.buildings);
    assert.equal(solid.filter(b => b.kind === 'shop').length, 12, 'shops');
    assert.equal(solid.filter(b => b.kind === 'church').length, 1, 'church');
    assert.equal(solid.filter(b => b.kind === 'market').length, 1, 'market');
    assert.equal(c.buildings, solid.filter(b => b.kind !== 'tower').length);
    // Ends: joined to a lane road (within 3 m of its edge) or closed by a bulb.
    const joints = [];
    for (const s of plan.streets) for (const e of [0, 1]) {
        const p = e ? s.b : s.a;
        if (s.bulb[e]) { assert(!s.join[e], s.id + ' bulb and join'); continue; }
        const r = ROADS2.find(r => r.id === s.join[e]);
        assert(r && r.cls === 'lane', s.id + ' end ' + e + ' neither joined nor bulb');
        assert(edge(...p, r) <= 3, s.id + ' joint ' + edge(...p, r).toFixed(2) + ' m from the lane edge');
        joints.push({s, e, r});
    }
    // Connectivity: streets meet (polygons touch), joints reach lane roads; lane roads are one network.
    const n = plan.streets.length, adj = plan.streets.map(() => new Set()), polys = plan.streets.map(streetPoly);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (polyDist(polys[i], polys[j]) < 0.5) { adj[i].add(j); adj[j].add(i); }
    const seen = new Set(joints.map(j => plan.streets.indexOf(j.s))), queue = [...seen];
    assert(queue.length, 'no street joins a lane road');
    while (queue.length) for (const j of adj[queue.pop()]) if (!seen.has(j)) { seen.add(j); queue.push(j); }
    assert.equal(seen.size, n, 'streets not in one component with the lane roads');
    const incident = ROADS2.filter(r => r.cls === 'lane' && [r.pts[0], r.pts.at(-1)].some(p => Math.hypot(p[0] - CAPESIDE.node[0], p[1] - CAPESIDE.node[1]) < 1));
    assert.equal(incident.length, 3, 'three lane roads at the Capeside node');
    // Grades and clearances along every street (4 m stations; joint exempt within w + 8 m of its end).
    let grade = 0, minClear = Infinity;
    for (const s of plan.streets) {
        const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), w = s.half + s.walk;
        for (let t = 0; t <= L; t += 4) {
            const x = s.a[0] + (s.b[0] - s.a[0]) * t / L, z = s.a[1] + (s.b[1] - s.a[1]) * t / L;
            if (t + 4 <= L) grade = Math.max(grade, Math.abs(H(s.a[0] + (s.b[0] - s.a[0]) * (t + 4) / L, s.a[1] + (s.b[1] - s.a[1]) * (t + 4) / L) - H(x, z)) / 4);
            for (const r of live) {
                const exempt = (s.join[0] === r.id && t < w + 8) || (s.join[1] === r.id && t > L - w - 8);
                if (exempt) continue;
                const d = edge(x, z, r) - w;
                minClear = Math.min(minClear, d);
                assert(d >= 3, `${s.id} at ${t} m is ${d.toFixed(2)} m from ${r.id}`);
            }
        }
    }
    assert(grade <= 0.08, 'street grade ' + grade);
    // Lots: dry, slope <= 8 %, 3 m from streets, bulbs and every road edge, 2 m apart.
    let minGap = Infinity, maxSlope = 0, minStreet = Infinity, minRoad = Infinity;
    const bulbs = plan.streets.flatMap(s => s.bulb.map((b, e) => b && (e ? s.b : s.a)).filter(Boolean));
    solid.forEach((b, i) => {
        const P = cornersOf(b), per = ring(P, 1);
        for (const [x, z] of [[b.x, b.z], ...per.filter((_, k) => k % 3 === 0)]) for (let k = 0; k < 9; k++) {
            const R = k ? 12 : 0;
            assert(!waterAt(x + R * Math.cos(k * Math.PI / 4), z + R * Math.sin(k * Math.PI / 4)), b.kind + ' ' + i + ' within 12 m of water');
        }
        const hs = P.map(p => H(...p)), slope = (Math.max(...hs) - Math.min(...hs)) / Math.hypot(b.w, b.d);
        maxSlope = Math.max(maxSlope, slope);
        assert(slope <= 0.08, b.kind + ' ' + i + ' slope ' + slope);
        for (const s of plan.streets) { const d = polyDist(P, streetPoly(s)); minStreet = Math.min(minStreet, d); assert(d >= 3 - 1e-6, b.kind + ' ' + i + ' ' + d.toFixed(2) + ' m from ' + s.id); }
        for (const p of bulbs) for (const [x, z] of per) assert(Math.hypot(x - p[0], z - p[1]) >= plan.bulbR + 3 - 1e-6, b.kind + ' ' + i + ' bulb');
        for (const [x, z] of per) for (const r of live) { const d = edge(x, z, r); minRoad = Math.min(minRoad, d); assert(d >= 3, b.kind + ' ' + i + ' ' + d.toFixed(2) + ' m from ' + r.id); }
        for (let j = i + 1; j < solid.length; j++) {
            const o = solid[j];
            if ((b.kind === 'church' && o.kind === 'tower') || (b.kind === 'tower' && o.kind === 'church')) continue;
            const d = polyDist(P, cornersOf(o));
            minGap = Math.min(minGap, d);
            assert(d >= 2 - 1e-6, `${b.kind} ${i} and ${o.kind} ${j} ${d.toFixed(2)} m apart`);
        }
    });
    Object.assign(info, {maxGrade: +grade.toFixed(4), streetLaneClear: +minClear.toFixed(2), lotStreetClear: +minStreet.toFixed(2),
        lotRoadClear: +minRoad.toFixed(2), lotGap: +minGap.toFixed(2), lotSlope: +maxSlope.toFixed(4),
        joints: joints.map(j => j.s.id + '>' + j.r.id), bulbs: bulbs.length});
    return info;
});

gate('TD2', () => {
    const a = JSON.stringify(town.planTown(CAPESIDE, ctx)), b = JSON.stringify(town.planTown(CAPESIDE, ctx)), c = JSON.stringify(plan);
    assert.equal(a, b);
    assert.equal(a, c);
    // The sliced generator gives the same plan as the one-shot call.
    const it = town.planSteps(CAPESIDE, ctx);
    let r, steps = 0;
    while (!(r = it.next()).done) steps++;
    assert.equal(JSON.stringify(r.value), a);
    // The stored minimap layer is the generator's output (startup draws it without planning).
    assert.equal(JSON.stringify(CAPESIDE.map), JSON.stringify(town.mapOf(plan)), 'CAPESIDE.map is stale: node tools/world2/town_check.mjs --write-map');
    return {bytes: a.length, sha256: createHash('sha256').update(a).digest('hex').slice(0, 16), slices: steps};
});

gate('TD3', () => {
    const arch = town.ARCH;
    // L3-1: <= 18 archetypes (the L3-0 limit was 10-14; the L3-1 spec adds 4 shared ones).
    assert(arch.length >= 10 && arch.length <= 18, 'archetypes ' + arch.length);
    const used = new Set([...plan.buildings, ...plan.props].map(b => b.arch));
    assert(used.size <= 16, 'instanced meshes ' + used.size);
    const tris = {};
    // makeArchetype is internal: count via the kit's exported geometry builder when present.
    if (town.archetypeGeometry) for (let i = 0; i < arch.length; i++) {
        const g = town.archetypeGeometry(THREE, i, CAPESIDE.palette);
        tris[arch[i].id] = g.index.count / 3;
        const y = g.attributes.position.array;
        let lo = Infinity; for (let k = 1; k < y.length; k += 3) lo = Math.min(lo, y[k]);
        if (arch[i].kind !== 'prop') assert(Math.abs(lo + town.SKIRT) < 1e-6, arch[i].id + ' skirt bottom ' + lo);
    }
    const perInstance = [...plan.buildings, ...plan.props].reduce((s, b) => s + (tris[arch[b.arch].id] || 0), 0);
    // ry is arbitrary: the main axis and the buildings are off the cardinal directions.
    const off = solid.filter(b => { const m = ((b.ry % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2); return m > 0.05 && m < Math.PI / 2 - 0.05; }).length;
    assert(off >= solid.length * 0.9, 'cardinal footprints ' + (solid.length - off));
    return {archetypes: arch.length, instancedMeshes: used.size, trianglesPerArchetype: tris, townTriangles: perInstance, offCardinal: off,
        mainAxisDeg: +(Math.atan2(plan.u[1], plan.u[0]) * 180 / Math.PI).toFixed(2)};
});

gate('TD4', () => {
    let worstGap = 0, worstInside = -Infinity, worstSkirt = Infinity, n = 0;
    for (const b of solid) {
        const P = cornersOf(b);
        // 12 perimeter points (3 per side, at 1/6, 1/2, 5/6).
        for (let i = 0; i < 4; i++) for (const f of [1 / 6, 1 / 2, 5 / 6]) {
            const a = P[i], c = P[(i + 1) % 4], x = a[0] + (c[0] - a[0]) * f, z = a[1] + (c[1] - a[1]) * f, g = H(x, z);
            const gap = b.baseY - g; // wall bottom above ground (m)
            // The wall bottom sits within 0.05 m of the ground or the skirt (down to baseY - SKIRT) covers the gap.
            assert(gap <= 0.05 || b.baseY - town.SKIRT <= g - 0.05, b.kind + ' floats ' + gap.toFixed(2));
            assert(g <= b.baseY + 0.1, b.kind + ' wall bottom buried ' + (g - b.baseY).toFixed(2));
            worstGap = Math.max(worstGap, gap); worstSkirt = Math.min(worstSkirt, g - (b.baseY - town.SKIRT)); n++;
        }
        for (let u = 0; u <= 8; u++) for (let v = 0; v <= 8; v++) {
            const x = b.x + (u / 8 - 0.5) * b.w * Math.cos(b.ry) + (v / 8 - 0.5) * b.d * Math.sin(b.ry);
            const z = b.z - (u / 8 - 0.5) * b.w * Math.sin(b.ry) + (v / 8 - 0.5) * b.d * Math.cos(b.ry);
            const over = H(x, z) - b.baseY;
            worstInside = Math.max(worstInside, over);
            assert(over <= 0.1, b.kind + ' ground pokes through the floor by ' + over.toFixed(3));
        }
    }
    return {perimeterPoints: n, maxWallGapAboveGround: +worstGap.toFixed(3), minSkirtBelowGround: +worstSkirt.toFixed(3), maxGroundAboveFloor: +worstInside.toFixed(3)};
});

gate('TD9', () => {
    // T-032 MD: the lock follows main at the MD start (8a6cddd: the vh-2026-12-21-03 release changed
    // sw.js after the L3-0 base 8c35537). terrain.js and water.js leave the list: the MD spec lets it
    // change them (Int16 terrain levels, ring-0 heights from them). The other four stay locked.
    // sw.js is not locked: every release bumps its CACHE (Claude only), which broke TD9 from vh-2026-12-21-04 on.
    const base = baseArg >= 0 ? args[baseArg + 1] : '8a6cddd4524c95bffe012a7bc157c0299236a86d';
    const hash = s => createHash('sha256').update(s).digest('hex');
    const out = {base: base.slice(0, 12)};
    for (const f of ['index.html', 'js/world2/base.js', 'js/world2/roads.js']) {
        const a = hash(readFileSync(f)), b = f === 'index.html' ? INDEX_HTML : hash(execFileSync('git', ['show', base + ':' + f], {maxBuffer: 1e8}));
        assert.equal(a, b, f + ' changed');
        out[f] = a.slice(0, 12);
    }
    execFileSync('node', ['tools/test/hw2_lock_check.mjs'], {stdio: 'ignore'});
    out.hw2Lock = 'PASS';
    return out;
});
// ------------------------------------------------------------------------------- L3-1
const {MAPS} = await import('../../js/world2/towns/maps.js');
const rules = await import('./town_rules.mjs');
const env = rules.roadEnv(ROADS2, H, waterAt);
const defs = {}, plans = {};
for (const id of Object.keys(MAPS)) {
    const m = await import('../../js/world2/towns/' + id + '.js');
    defs[id] = m.TOWN || m.CAPESIDE;
    plans[id] = town.planTown(defs[id], ctx);
}
const table = [];
gate('TE1', () => {
    const bad = [];
    assert(Object.keys(MAPS).length >= 2, 'towns ' + Object.keys(MAPS).length);
    for (const [id, def] of Object.entries(defs)) {
        const plan = plans[id], others = Object.keys(plans).filter(o => o !== id).map(o => ({id: o, polys: rules.townPolys(plans[o])}));
        const r = rules.checkTown(plan, def, {...env, others});
        // TD2: deterministic, sliced = one-shot, stored map and hub equal the generator's.
        const a = JSON.stringify(plan), b = JSON.stringify(town.planTown(def, ctx));
        const it = town.planSteps(def, ctx); let x; while (!(x = it.next()).done);
        if (a !== b || JSON.stringify(x.value) !== a) r.errors.push('TD2 not deterministic');
        if (JSON.stringify(MAPS[id].map) !== JSON.stringify(town.mapOf(plan))) r.errors.push('TD2 stored map stale (node tools/world2/town_place.mjs)');
        if (JSON.stringify(MAPS[id].hub) !== JSON.stringify(plan.origin.map(v => Math.round(v * 100) / 100))) r.errors.push('TD2 stored hub stale');
        if (id !== 'capeside' && def.seed !== [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0, 0x811c9dc5)) r.errors.push('seed is not the hash of the id');
        // TD3: archetypes per town (one InstancedMesh each) <= 16, ry off the cardinal directions.
        const used = new Set([...plan.buildings, ...plan.props].map(b => b.arch));
        if (used.size > 16) r.errors.push('TD3 instanced meshes ' + used.size);
        // TD4: 12 perimeter points per building, skirt covers the gap, ground never above the floor + 0.1.
        let worstGap = 0, worstInside = -Infinity;
        for (const b of plan.buildings) {
            const P = rules.cornersOf(b);
            for (let i = 0; i < 4; i++) for (const f of [1 / 6, 1 / 2, 5 / 6]) {
                const a2 = P[i], c = P[(i + 1) % 4], g = H(a2[0] + (c[0] - a2[0]) * f, a2[1] + (c[1] - a2[1]) * f), gap = b.baseY - g;
                if (!(gap <= 0.05 || b.baseY - town.SKIRT <= g - 0.05)) r.errors.push('TD4 floats ' + b.kind + ' ' + gap.toFixed(2));
                if (g > b.baseY + 0.1) r.errors.push('TD4 buried ' + b.kind);
                worstGap = Math.max(worstGap, gap);
            }
            for (let u = 0; u <= 8; u++) for (let v = 0; v <= 8; v++) {
                const px = b.x + (u / 8 - 0.5) * b.w * Math.cos(b.ry) + (v / 8 - 0.5) * b.d * Math.sin(b.ry);
                const pz = b.z - (u / 8 - 0.5) * b.w * Math.sin(b.ry) + (v / 8 - 0.5) * b.d * Math.cos(b.ry);
                worstInside = Math.max(worstInside, H(px, pz) - b.baseY);
            }
        }
        if (worstInside > 0.1) r.errors.push('TD4 ground through the floor ' + worstInside.toFixed(3));
        const row = {id, template: def.template || 'full (L3-0)', offset: def.offset, fromNode: +Math.hypot(...def.offset).toFixed(1), axis: def.axis || 0,
            ...plan.counts, instanced: used.size, ...r.info, maxWallGap: +worstGap.toFixed(3), maxGroundAboveFloor: +worstInside.toFixed(3), errors: r.errors.slice(0, 3)};
        delete row.joints;
        table.push(row);
        console.log('TE1 town', JSON.stringify(row));
        if (r.errors.length) bad.push(id + ': ' + r.errors.slice(0, 3).join('; '));
    }
    // Hubs: the stream centre; two hubs closer than 1.3 km can be resident together (index.js keeps <= 2).
    const ids = Object.keys(MAPS), pairs = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const d = Math.hypot(MAPS[ids[i]].hub[0] - MAPS[ids[j]].hub[0], MAPS[ids[i]].hub[1] - MAPS[ids[j]].hub[1]);
        if (d < 1300) pairs.push(ids[i] + '-' + ids[j] + ' ' + Math.round(d));
    }
    assert(!bad.length, bad.join(' | '));
    return {towns: ids.length, closePairs: pairs};
});

function prBase() {
    const i = args.indexOf('--pr-base');
    if (i >= 0) return args[i + 1];
    const parents = execFileSync('git', ['rev-list', '--parents', '-n', '1', 'HEAD']).toString().trim().split(' ');
    return parents.length > 2 ? parents[1] : execFileSync('git', ['merge-base', 'HEAD', 'origin/main']).toString().trim();
}
// ------------------------------------------------------------------------------- L3-2
gate('TP0', () => {
    const base = prBase(), show = f => execFileSync('git', ['show', base + ':' + f], {maxBuffer: 1e8}).toString();
    const layers = src => Object.fromEntries(src.split('\n').map(l => l.match(/^ {4}"([a-z-]+)": (.*?),?$/)).filter(Boolean).map(m => [m[1], m[2]]));
    const was = layers(show('js/world2/towns/maps.js')), now = layers(readFileSync('js/world2/towns/maps.js', 'utf8'));
    assert(Object.keys(was).length >= 12, 'base towns ' + Object.keys(was).length);
    // Order kept too: the loader walks the registry in order.
    assert.deepEqual(Object.keys(now).slice(0, Object.keys(was).length), Object.keys(was), 'registry order');
    for (const id of Object.keys(was)) {
        assert(now[id] === was[id], id + ' minimap layer changed');
        const f = 'js/world2/towns/' + id + '.js';
        assert(readFileSync(f, 'utf8') === show(f), f + ' changed');
    }
    for (const id of ['northgate', 'knoll']) assert(now[id], id + ' not placed');
    return {base: base.slice(0, 12), unchanged: Object.keys(was).length, added: Object.keys(now).filter(id => !was[id])};
});

gate('TP1', () => {
    // How many unload radii (650 m) overlap, on a 10 m land grid. More than 2 is not avoidable with
    // the stored L3-1 hubs (5 at the worst spot of the L3-2 base), so `atMostTwoInReach` is reported,
    // not gated. Gated: no new hub is closer to another than the base's closest pair, and in the
    // browser the loader's cap (<= 2 resident) at every crowded spot (town_check.py TP1).
    const src = execFileSync('git', ['show', prBase() + ':js/world2/towns/maps.js'], {maxBuffer: 1e8}).toString();
    const was = Object.keys(JSON.parse(src.slice(src.indexOf('{', src.indexOf('MAPS')), src.lastIndexOf('}') + 1)));
    const hubs = Object.entries(MAPS).map(([id, m]) => ({id, x: m.hub[0], z: m.hub[1], old: was.includes(id)}));
    for (const id of ['northgate', 'knoll']) assert(MAPS[id], id + ' not placed');
    const worst = {n: 0}, worstNew = {n: 0};
    let land = 0, over = 0, oldWorst = 0, overOld = 0;
    for (let x = -2800; x <= 2800; x += 10) for (let z = -2800; z <= 2800; z += 10) {
        const near = hubs.filter(h => Math.hypot(h.x - x, h.z - z) < 650);
        if (near.length < 2 || H(x, z) <= 0) continue;
        land++;
        const old = near.filter(h => h.old).length;
        oldWorst = Math.max(oldWorst, old);
        over += near.length > 2; overOld += old > 2;
        const at = {n: near.length, at: [x, z], towns: near.map(h => h.id)};
        if (at.n > worst.n) Object.assign(worst, at);
        if (near.length > old && at.n > worstNew.n) Object.assign(worstNew, at);
    }
    const pairs = [];
    hubs.forEach((a, i) => hubs.slice(i + 1).forEach(b => pairs.push([Math.round(Math.hypot(a.x - b.x, a.z - b.z)), a.id, b.id, a.old && b.old])));
    pairs.sort((a, b) => a[0] - b[0]);
    const newPair = pairs.find(p => !p[3]), oldPair = pairs.find(p => p[3]);
    assert(!newPair || newPair[0] >= oldPair[0], 'new closest pair ' + newPair);
    return {atMostTwoInReach: worst.n <= 2, worst, worstWithNewTown: worstNew, prBaseWorst: oldWorst, over2Km2: +(over * 1e-4).toFixed(2), over2Km2PrBase: +(overOld * 1e-4).toFixed(2),
        closestHubs: pairs[0].slice(0, 3), closestWithNewTown: (newPair || []).slice(0, 3)};
});

gate('TE5', () => {
    // index.html, terrain.js, roads.js, base.js and water.js are byte-identical to the PR base.
    const base = prBase();
    const hash = s => createHash('sha256').update(s).digest('hex');
    const out = {base: base.slice(0, 12)};
    for (const f of ['index.html', 'js/world2/terrain.js', 'js/world2/roads.js', 'js/world2/base.js', 'js/world2/water.js']) {
        const a = hash(readFileSync(f)), b = f === 'index.html' ? INDEX_HTML : hash(execFileSync('git', ['show', base + ':' + f], {maxBuffer: 1e8}));
        assert.equal(a, b, f + ' changed');
        out[f] = a.slice(0, 12);
    }
    return out;
});
console.log('RESULT:', failed ? 'FAIL' : 'PASS');
process.exitCode = failed ? 1 : 0;
