// World 2 bake grid: row-major Float32 metres, node (i,j) at (x0 + i*step, z0 + j*step).
// The west edge stays where S1 put it, so the old nodes keep their x alignment.
export const GRID = Object.freeze({ x0: -1664, z0: -2820, step: 4, nx: 1122, nz: 1561 });
export const gridX = i => GRID.x0 + i * GRID.step;
export const gridZ = j => GRID.z0 + j * GRID.step;
export const gridIndex = (i, j) => j * GRID.nx + i;
