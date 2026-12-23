// Regenerate the island.js 16 m grid in signed little-endian decimetres: node export_island.mjs [file]
// --river: with the great river of ?cbd=1 (js/world2/river), written to island_river.bin.
import { readFileSync, writeFileSync } from 'node:fs';
import { bakeTerrain, heightFn, GRID } from '../../js/world2/terrain.js';
import { ROADS2, JUNCTIONS } from '../../js/world2/roads.js';

const river = process.argv.includes('--river') ? await import('../../js/world2/river/world.js') : null, file = process.argv.slice(2).find(a => !a.startsWith('--'));
const terrain = river ? bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }) : bakeTerrain(), { heightAt } = terrain;
if (river) river.dig(terrain);
const nx = 285, nz = 395, step = 16;
// The river changes nothing outside its box: the rest is the published map, byte for byte.
const out = river ? readFileSync(new URL('./island_s2e2.bin', import.meta.url)) : Buffer.alloc(nx * nz * 2);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = -1760 + i * step, z = -2900 + j * step;
    if (river && (x < river.BOX.x0 || x > river.BOX.x1 || z < river.BOX.z0 || z > river.BOX.z1)) continue;
    const inside = x >= GRID.x0 && x <= GRID.x0 + (GRID.nx - 1) * GRID.step &&
        z >= GRID.z0 && z <= GRID.z0 + (GRID.nz - 1) * GRID.step;
    const h = inside ? heightAt(x, z) : heightFn(x, z);
    out.writeInt16LE(Math.round(h * 10), 2 * (j * nx + i));
}
writeFileSync(file ?? new URL(river ? './island_river.bin' : './island_s2e2.bin', import.meta.url), out);
