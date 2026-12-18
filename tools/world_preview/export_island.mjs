// Regenerate the island.js 16 m grid in signed little-endian decimetres.
import { writeFileSync } from 'node:fs';
import { bakeTerrain, heightFn, GRID } from '../../js/world2/terrain.js';

const { heightAt } = bakeTerrain();
const nx = 285, nz = 395, step = 16;
const out = Buffer.alloc(nx * nz * 2);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = -1760 + i * step, z = -2900 + j * step;
    const inside = x >= GRID.x0 && x <= GRID.x0 + (GRID.nx - 1) * GRID.step &&
        z >= GRID.z0 && z <= GRID.z0 + (GRID.nz - 1) * GRID.step;
    const h = inside ? heightAt(x, z) : heightFn(x, z);
    out.writeInt16LE(Math.round(h * 10), 2 * (j * nx + i));
}
writeFileSync(process.argv[2] ?? new URL('./island_s2e2.bin', import.meta.url), out);
