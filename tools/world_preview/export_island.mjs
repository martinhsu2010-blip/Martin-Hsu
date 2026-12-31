// Regenerate the island.js 16 m grid in signed little-endian decimetres: node export_island.mjs [file]
// --resort: with the cliff town of ?resort=1 (js/world2/resort): its own ground, harbour, coves, hills and coast roads, written to island_resort.bin.
// --river: with the great river of ?cbd=1 (js/world2/river), written to island_river.bin.
// --oldtown: with the river and the levelled slope of the old town (js/world2/oldtown), written to island_oldtown.bin.
// --tokyo: with the north-east city of ?tokyo=1 (js/world2/tokyo): its levelled plain, shrine hill, canal and quays, written to island_tokyo.bin.
// --west: with the west-coast city of ?west=1 (js/world2/westcoast): its slopes, the three raised hills and the beds of its links, written to island_west.bin.
// --forest: with the forest of ?forest=1 (js/world2/forest) between the cities: ridges, reservoir, beds of its roads, written to island_forest.bin.
// --north: with the north coast of ?north=1 (js/world2/north): the port on land won from the sea, the bank behind it, the new roads, written to island_north.bin.
// --grow: with the land of downtown's western quarter (?grow=1, js/world2/grow) cut out of the hills behind it, written to island_grow.bin.
// --east: with Palm Harbour of ?east=1 (js/world2/east) between the west-coast city and the bay city: its slopes and streets, written to island_east.bin.
// --uptown: with the land of the uptown quarter, the vineyards and the brook park (?uptown=1, js/world2/uptown), written to island_uptown.bin.
// --hill: with the autumn mountain of ?hill=1 (js/world2/hill): beds of its road, gully, cliff, and the trimmed crest beside it, written to island_hill.bin.
// --desert: with the northwest desert of ?desert=1 (js/world2/desert): canyon, mesa, dunes, salt flat, beds of its roads, written to island_desert.bin.
// --park: with Starlight Park of ?park=1 (js/world2/park): its levelled squares and pads, beds of its paths and rails, lakes, written to island_park.bin.
import { readFileSync, writeFileSync } from 'node:fs';
import { bakeTerrain, heightFn, GRID } from '../../js/world2/terrain.js';
import { ROADS2, JUNCTIONS, DECKS } from '../../js/world2/roads.js';

const old = process.argv.includes('--oldtown') ? await import('../../js/world2/oldtown/land.js') : null, river = old || process.argv.includes('--river') ? await import('../../js/world2/river/world.js') : null, file = process.argv.slice(2).find(a => !a.startsWith('--'));
const resort = process.argv.includes('--resort') ? await import('../../js/world2/resort/land.js') : null;
const tokyo = process.argv.includes('--tokyo') ? await import('../../js/world2/tokyo/land.js') : null, net = tokyo?.cut(ROADS2, JUNCTIONS, DECKS);
const west = process.argv.includes('--west') ? await import('../../js/world2/westcoast/land.js') : null, wnet = west?.cut({ roads: ROADS2, junctions: JUNCTIONS, decks: DECKS });
if (process.argv.includes('--forest')) {      // the ground the forest draws, with all cities on; elsewhere the published map
    const T = await import('../../js/world2/tokyo/land.js'), W = await import('../../js/world2/westcoast/land.js'), F = await import('../../js/world2/forest/land.js'), n = W.cut(T.cut(ROADS2, JUNCTIONS, DECKS)), t = bakeTerrain({ roads: n.roads, junctions: n.junctions }), out = readFileSync(new URL('./island_s2e2.bin', import.meta.url));
    T.dig(t, n.roads); W.dig(t, n.roads); F.dig(t, { flags: { cbd: true, tokyo: true, west: true }, TOKYO: T, WEST: W, net: n, decks: n.decks });
    for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16; if (F.maskAt(x, z) > 0) out.writeInt16LE(Math.round(F.groundAt(x, z) * 10), 2 * (j * 285 + i)); }
    writeFileSync(file ?? new URL('./island_forest.bin', import.meta.url), out); process.exit(0);
}
if (process.argv.includes('--north')) {
    const N = await import('../../js/world2/north/land.js'), P = await import('../../js/world2/north/plan.js'), n = { roads: ROADS2, junctions: JUNCTIONS, decks: DECKS }, t = bakeTerrain(n), was = bakeTerrain(n), out = readFileSync(new URL('./island_s2e2.bin', import.meta.url)); N.dig(t, { net: n, flags: {} });
    for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16; if (x < GRID.x0 || z < GRID.z0 || x > GRID.x0 + (GRID.nx - 1) * GRID.step || z > GRID.z0 + (GRID.nz - 1) * GRID.step) continue; const h = N.floorAt(x, z) ?? t.heightAt(x, z); if (Math.abs(h - was.heightAt(x, z)) >= 0.05) out.writeInt16LE(Math.round((N.inPort(x, z) ? P.PORT.level : h) * 10), 2 * (j * 285 + i)); }
    writeFileSync(file ?? new URL('./island_north.bin', import.meta.url), out); process.exit(0);
}
if (process.argv.includes('--grow')) {      // what the new quarter changes in the island as it is with the default cities; elsewhere the published map
    const at = async n => import(`../../js/world2/${n}`), Q = await at('river/world.js'), [O, B, S, T, W, N] = await Promise.all(['oldtown', 'bay', 'resort', 'tokyo', 'westcoast', 'grow'].map(n => at(n + '/land.js'))), n = W.cut(T.cut(ROADS2, JUNCTIONS, DECKS)), out = readFileSync(new URL('./island_s2e2.bin', import.meta.url));
    const land = on => { const t = bakeTerrain({ roads: n.roads, junctions: n.junctions }); Q.dig(t); O.dig(t, n.roads); B.dig(t); S.dig(t); T.dig(t, n.roads); W.dig(t, n.roads); if (on) N.dig(t); return t.heightAt; }, was = land(false), now = land(true);
    for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16; if (x > -1200 && x < -640 && z > -660 && z < 360 && Math.abs(now(x, z) - was(x, z)) >= 0.05) out.writeInt16LE(Math.round(now(x, z) * 10), 2 * (j * 285 + i)); }
    writeFileSync(file ?? new URL('./island_grow.bin', import.meta.url), out); process.exit(0);
}
if (process.argv.includes('--east')) {      // what the new district changes in the island as it is with the default cities; elsewhere the published map
    globalThis.__VH_EAST = true; const at = async n => import(`../../js/world2/${n}`), Q = await at('river/world.js'), [O, B, S, T, W, E] = await Promise.all(['oldtown', 'bay', 'resort', 'tokyo', 'westcoast', 'east'].map(n => at(n + '/land.js'))), n = W.cut(T.cut(ROADS2, JUNCTIONS, DECKS)), m = E.cut(n), out = readFileSync(new URL('./island_s2e2.bin', import.meta.url));
    const land = on => { const r = on ? m : n, t = bakeTerrain({ roads: r.roads, junctions: r.junctions }); Q.dig(t); O.dig(t, r.roads); B.dig(t); S.dig(t); T.dig(t, r.roads); W.dig(t, r.roads); if (on) E.dig(t, r.roads); return t.heightAt; }, was = land(false), now = land(true);
    for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16, y = E.inside(x, z) ? E.groundY(x, z) : null; if (x > 980 && x < 2140 && z > 1600 && z < 2400 && (y !== null || Math.abs(now(x, z) - was(x, z)) >= 0.05)) out.writeInt16LE(Math.round((y ?? now(x, z)) * 10), 2 * (j * 285 + i)); }
    writeFileSync(file ?? new URL('./island_east.bin', import.meta.url), out); process.exit(0);
}
if (process.argv.includes('--uptown')) {      // the ground the quarter draws; elsewhere the published map
    const U = await import('../../js/world2/uptown/land.js'), out = readFileSync(new URL('./island_s2e2.bin', import.meta.url));
    for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16; if (U.covers(x, z) > 0) out.writeInt16LE(Math.round(U.base(x, z) * 10), 2 * (j * 285 + i)); }
    writeFileSync(file ?? new URL('./island_uptown.bin', import.meta.url), out); process.exit(0);
}
if (process.argv.includes('--hill')) {      // the ground the mountain draws; elsewhere the published map
    const { hillGround } = await import('./hill_ground.js'), { hill: H } = await hillGround(), out = readFileSync(new URL('./island_s2e2.bin', import.meta.url));
    for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16; if (H.maskAt(x, z) > 0) out.writeInt16LE(Math.round(H.groundAt(x, z) * 10), 2 * (j * 285 + i)); }
    writeFileSync(file ?? new URL('./island_hill.bin', import.meta.url), out); process.exit(0);
}
if (process.argv.includes('--desert')) {      // the ground the desert draws, with the yards of its places; elsewhere the published map
    globalThis.__PLACES = true; await import('../../js/world2/desert/places/plan.js'); await import('../../js/world2/desert/places/yards.js');
    const { desertGround } = await import('./desert_ground.js'), { desert: D } = await desertGround(), out = readFileSync(new URL('./island_s2e2.bin', import.meta.url));
    for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16; if (D.maskAt(x, z) > 0) out.writeInt16LE(Math.round(D.groundAt(x, z) * 10), 2 * (j * 285 + i)); }
    writeFileSync(file ?? new URL('./island_desert.bin', import.meta.url), out); process.exit(0);
}
if (process.argv.includes('--park')) {      // the ground the park draws; elsewhere the published map
    const { parkGround } = await import('./park_ground.js'), { park: L } = await parkGround(), { layout } = await import('../../js/world2/park/layout.js'), out = readFileSync(new URL('./island_s2e2.bin', import.meta.url)); layout();
    for (let j = 0; j < 395; j++) for (let i = 0; i < 285; i++) { const x = -1760 + i * 16, z = -2900 + j * 16; if (L.holds(x, z)) out.writeInt16LE(Math.round(L.groundAt(x, z) * 10), 2 * (j * 285 + i)); }
    writeFileSync(file ?? new URL('./island_park.bin', import.meta.url), out); process.exit(0);
}
const bake = () => river ? bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }) : bakeTerrain(), terrain = bake(), { heightAt } = terrain;
if (river) river.dig(terrain);
if (old) old.dig(terrain, ROADS2);
const before = resort || tokyo || west ? bake().heightAt : null;
if (resort) resort.dig(terrain);
if (tokyo) tokyo.dig(terrain, net.roads);
if (west) west.dig(terrain, wnet.roads);
const nx = 285, nz = 395, step = 16;
// River and old town change nothing outside their boxes: the rest is the published map, byte for byte.
const within = (x0, x1, z0, z1) => (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1, B = river?.BOX, boxes = river ? [within(B.x0, B.x1, B.z0, B.z1)] : [];
if (old) boxes.push(within(...old.BOX));
const out = river || resort || tokyo || west ? readFileSync(new URL('./island_s2e2.bin', import.meta.url)) : Buffer.alloc(nx * nz * 2);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = -1760 + i * step, z = -2900 + j * step;
    const inside = x >= GRID.x0 && x <= GRID.x0 + (GRID.nx - 1) * GRID.step &&
        z >= GRID.z0 && z <= GRID.z0 + (GRID.nz - 1) * GRID.step;
    const town = west ? west.inside(x, z) || inside && Math.abs(heightAt(x, z) - before(x, z)) >= 0.05 : tokyo ? tokyo.inside(x, z) || inside && Math.abs(heightAt(x, z) - before(x, z)) >= 0.05 : resort && (resort.inZone(x, z) || inside && Math.abs(heightAt(x, z) - before(x, z)) >= 0.05);
    if ((river || resort || tokyo || west) && !town && !boxes.some(f => f(x, z))) continue;
    const h = west && west.inside(x, z) ? west.groundY(x, z) : tokyo && tokyo.inside(x, z) ? tokyo.withTown(inside ? heightAt : heightFn)(x, z) : resort && resort.inZone(x, z) ? resort.ground.at(x, z) : inside ? heightAt(x, z) : heightFn(x, z);
    out.writeInt16LE(Math.round(h * 10), 2 * (j * nx + i));
}
writeFileSync(file ?? new URL(west ? './island_west.bin' : tokyo ? './island_tokyo.bin' : resort ? './island_resort.bin' : old ? './island_oldtown.bin' : river ? './island_river.bin' : './island_s2e2.bin', import.meta.url), out);
