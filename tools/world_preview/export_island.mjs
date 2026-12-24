// Regenerate the island.js 16 m grid in signed little-endian decimetres: node export_island.mjs [file]
// --river: with the great river of ?cbd=1 (js/world2/river), written to island_river.bin.
// --oldtown: with the river and the levelled slope of the old town (js/world2/oldtown), written to island_oldtown.bin.
import { readFileSync, writeFileSync } from 'node:fs';
import { bakeTerrain, heightFn, GRID } from '../../js/world2/terrain.js';
import { ROADS2, JUNCTIONS } from '../../js/world2/roads.js';

const old = process.argv.includes('--oldtown') ? await import('../../js/world2/oldtown/land.js') : null, river = old || process.argv.includes('--river') ? await import('../../js/world2/river/world.js') : null, file = process.argv.slice(2).find(a => !a.startsWith('--'));
const terrain = river ? bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }) : bakeTerrain(), { heightAt } = terrain;
if (river) river.dig(terrain);
if (old) old.dig(terrain, ROADS2);
const nx = 285, nz = 395, step = 16;
// River and old town change nothing outside their boxes: the rest is the published map, byte for byte.
const within = (x0, x1, z0, z1) => (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1, B = river?.BOX, boxes = river ? [within(B.x0, B.x1, B.z0, B.z1)] : [];
if (old) boxes.push(within(...old.BOX));
const out = river ? readFileSync(new URL('./island_s2e2.bin', import.meta.url)) : Buffer.alloc(nx * nz * 2);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = -1760 + i * step, z = -2900 + j * step;
    if (river && !boxes.some(f => f(x, z))) continue;
    const inside = x >= GRID.x0 && x <= GRID.x0 + (GRID.nx - 1) * GRID.step &&
        z >= GRID.z0 && z <= GRID.z0 + (GRID.nz - 1) * GRID.step;
    const h = inside ? heightAt(x, z) : heightFn(x, z);
    out.writeInt16LE(Math.round(h * 10), 2 * (j * nx + i));
}
writeFileSync(file ?? new URL(old ? './island_oldtown.bin' : river ? './island_river.bin' : './island_s2e2.bin', import.meta.url), out);
