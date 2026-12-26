// T-046 stage 1: broad-leaved trees and rocks for the bank behind the port and the slopes along the coast road. One shape in three
// forms, drawn as instances: a bush is the same tree with its trunk in the ground.
import { KIND, TAU, random, lump } from './geo.js';
import { land, bankY, bankAt, HILLS, hillY } from './land.js';
import { nearest, mix } from './net.js';
import { furniture, groundColour, slopeOf } from './roads.js';

const hyp = Math.hypot;
const LEAF = [0x4b5b2a, 0x55642e, 0x445427, 0x5e6a33, 0x5a5a2c];
// Eight metres high; the crown starts at 2.4 m.
export function tree(g, form = 0) {
    const rnd = random(77 + form), near = form === 0; if (form < 2) g.of(KIND.WOOD, () => { g.beam([0, -0.6, 0], [0.12, 2.9, 0.05], near ? 0.42 : 0.4, 0.4, 0x5b4a38, near ? 7 : 3); if (near) for (const [a, b, c] of [[1.5, 4.0, 0.6], [-1.3, 4.3, -0.8], [0.2, 4.6, -1.3]]) g.beam([0.1, 2.3, 0], [a, b, c], 0.2, 0.2, 0x5b4a38, 4); });
    const C = [[0, 5.2, 0, 2.3], [1.75, 4.3, 0.7, 1.7], [-1.7, 4.5, -0.6, 1.8], [0.3, 4.2, -1.8, 1.55], [-0.5, 4.0, 1.8, 1.55], [0.5, 6.6, 0.4, 1.5], [-1.0, 5.9, 0.9, 1.3]], L = near ? C : form === 1 ? [[0.1, 5.3, 0, 2.3], [1.6, 4.3, 0.7, 1.75], [-1.5, 4.4, -0.7, 1.85], [0.1, 4.1, 1.5, 1.6]] : [[0, 4.3, 0, 3.1]];
    g.of(KIND.LEAF, () => L.forEach(([x, y, z, r], i) => lump(g, x, y, z, r, near ? 9 : form === 1 ? 7 : 6, near ? 6 : form === 1 ? 4 : 3, rnd, [LEAF[(i * 2 + form) % LEAF.length]], 0.84, near ? 0.2 : 0.16, 0.25)));
}
// Where they stand: 5 numbers each (x, y, z, size, turn) and the stones apart.
export function* woods(g) {
    const { main, old, knoll } = land.net, rnd = random(90210), T = [], R = [], roads = [main, old.coast, old.cape, old.windridge, old.northgate, knoll], F = furniture(), signs = [...F.boards, ...F.stops];
    const clear = (x, z) => roads.every(L => nearest(L, x, z).d > L.half + 5), patch = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.031 + 1.7 * Math.sin(z * 0.027)) * Math.sin(z * 0.041 + 1.3 * Math.sin(x * 0.019));
    // Free: the view over the corners of the junctions, and of the boards from the road.
    const seen = (x, z) => land.net.junctions.every(j => hyp(x - j.x, z - j.z) > 46) && signs.every(b => { const dx = x - b.x, dz = z - b.z, u = dx * Math.sin(b.ry) + dz * Math.cos(b.ry), v = dx * Math.cos(b.ry) - dz * Math.sin(b.ry); return !(u > -4 && u < 75 && Math.abs(v) < 6); });
    for (let i = 0; i < 1500; i++) { if (i % 250 === 249) yield; const x = -235 + 740 * rnd(), a = rnd(), b = rnd(), s = rnd(), t = rnd(), e = bankAt(x); if (!e || e[1] - e[0] < 9) continue; const z = mix(e[0] + 3.4, e[1] - 3.4, a), rim = Math.min(z - e[0], e[1] - z); if (patch(x, z) < 0.22 + 0.40 * b || !clear(x, z) || !seen(x, z)) continue; const n = slopeOf(bankY, x, z), y = bankY(x, z); if (n[1] < 0.93 && s < 0.1) { R.push([x, y, z, 0.4 + t * 0.8]); continue; } T.push(x, y, z, rim < 8 ? 0.34 + 0.16 * s : 0.5 + 0.42 * s, t * TAU); }
    // The slopes south of the coast road: woods with clearings.
    for (let i = 0; i < 13000 && T.length < 21000; i++) { if (i % 250 === 249) yield; const x = HILLS.x0 + 8 + rnd() * (HILLS.nx * 4 - 20), z = HILLS.z0 + 8 + rnd() * (HILLS.nz * 4 - 20), s = rnd(), t = rnd(), b = rnd(), y = hillY(x, z), n = slopeOf(hillY, x, z), steep = 1 - n[1]; if (y < 6 || nearest(old.coast, x, z).o < 0 && x > old.coast.x[0] || patch(x, z) + Math.min(0.25, steep * 2) < 0.20 + 0.42 * b || !clear(x, z) || !seen(x, z)) continue; if (s < 0.03 && steep > 0.04) { R.push([x, y, z, 0.6 + t * 1.1]); continue; } T.push(x, y - 0.1, z, 0.72 + 0.56 * s, t * TAU); }
    g.of(KIND.CONCRETE, () => { for (const [x, y, z, r] of R) lump(g, x, y + r * 0.2, z, r, 6, 4, rnd, [0x7d7869, 0x8a8474, 0x6f6b5e], 0.7, 0.2, 0.9); }); g.points = new Float32Array(T);
}
