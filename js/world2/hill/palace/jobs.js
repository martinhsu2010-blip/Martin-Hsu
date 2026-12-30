// T-057 stage C: what is built for the halls, as named jobs with plain arrays as results: for worker.js, or without one on the page.
import { part, halls } from '../castle.js';
import { carve } from './carve.js';
import { outside } from './outside.js';
import { plain } from './shell.js';
import { furnish } from './rooms.js';
import { relief, pictures, clouds } from './relief.js';
halls.open = true;
// Each attribute by itself, one after the other: places, uv, normals, colours, kinds, then the faces. Mixed they would go to the graphics card
// once for each type of number.
function apart(b) {
    const n = b.n, data = new ArrayBuffer(n * 32 + b.m * 4), f = new Float32Array(b.data, 0, n * 8), w = new Uint32Array(b.data, 0, n * 8), P = new Float32Array(data, 0, n * 3), Q = new Float32Array(data, n * 12, n * 2), R = new Uint32Array(data, n * 20, n * 3);
    for (let i = 0; i < n; i++) { const q = i * 8; P[i * 3] = f[q]; P[i * 3 + 1] = f[q + 1]; P[i * 3 + 2] = f[q + 2]; Q[i * 2] = f[q + 5]; Q[i * 2 + 1] = f[q + 6]; R[i] = w[q + 3]; R[n + i] = w[q + 4]; R[2 * n + i] = w[q + 7]; }
    new Uint32Array(data, n * 32).set(new Uint32Array(b.data, n * 32, b.m)); return { ...b, data };
}
export const JOBS = {
    part: ({ i, lod }) => carve(part(i, lod)),
    outside: ({ i, lod }) => outside(i, lod),
    room: ({ id, lod, bare }) => bare ? plain(id, lod) : apart(furnish(id, lod)),
    relief: ({ size }) => relief(size), pictures: ({ size }) => pictures(size), clouds: ({ size }) => clouds(size)
};
