// T-059: the heavy work of the desert as named jobs with plain arrays as results, for worker.js; without a worker index.js runs the same
// jobs in slices of the frame.
import { restore } from './land.js';
import { ground, CELLS } from './ground.js';
import { planPlants, plants, forgetPlants } from './plants.js';
import { build, solids, forgetProps } from './props.js';
import { WALLS, wall, BODIES, body, arch, noiseTile, bedTable, TILE } from './rock.js';
import { Kit } from './shapes.js';
import { paintSigns } from './material.js';

let ready = false;
export function forgetDesert() { ready = false; forgetPlants(); forgetProps(); }
const boxed = K => { const b = K.block(), f = K.f, B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < K.count; i++) for (let e = 0; e < 3; e++) { const v = f[i * 8 + e]; if (v < B[e]) B[e] = v; if (v > B[e + 3]) B[e + 3] = v; } b.box = B; return b; };
function* plan() { if (!ready) { yield* planPlants(); ready = true; } }
// All pieces: squares of ground, then pieces of wall, then bodies, then the arch.
export const PIECES = CELLS + WALLS.length + BODIES.length + 1;
export function piece(i, lod, thin) {
    const K = new Kit(lod === 2 ? 700 : 2600); if (i < CELLS) { ground(K, i, lod); plants(K, i, lod, thin); build(K, i, lod); } else if (i < CELLS + WALLS.length) wall(WALLS[i - CELLS], lod, K); else if (i < PIECES - 1) body(BODIES[i - CELLS - WALLS.length], lod, K); else arch(lod, K);
    return boxed(K);
}
export const JOBS = {
    *start({ state }) { if (state) restore(state); return { value: true }; },
    *pieces({ ids, lod, thin = 1 }) { yield* plan(); const out = []; for (const id of ids) { out.push(piece(id, lod, thin)); yield; } return { value: out, transfer: out.map(b => b.data) }; },
    *solids() { yield* plan(); yield; const L = solids(), A = new Float32Array(L.length * 7); L.forEach((b, i) => A.set(b, i * 7)); return { value: A, transfer: [A.buffer] }; },
    // null: this browser has no canvas off the page; then index.js paints the signs.
    *signs({ size }) { const c = typeof OffscreenCanvas === 'undefined' ? null : new OffscreenCanvas(size, size); if (!c || !c.getContext('2d')) return { value: null }; yield* paintSigns(c); const image = c.transferToImageBitmap(); return { value: image, transfer: [image] }; },
    *tables() { const T = Uint8Array.from(noiseTile()), B = Float32Array.from(bedTable()); return { value: { tile: T, size: TILE, beds: B }, transfer: [T.buffer, B.buffer] }; }
};
