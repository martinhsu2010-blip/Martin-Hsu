// T-052 stage 2: the shore of the whole island as one line with a place along it (a, metres) and a distance across it (s, metres,
// seaward positive). Along Golden Shore's beach a is z and s is x less the waterline, so that the waves of all beaches are one.
// Pure numbers, from ring.js.
import { STEP, A0, N, DATA, STRANDS } from './ring.js';

export { STRANDS };
const raw = (b => { const u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); })(atob(DATA));
export const PX = new Float64Array(N), PZ = new Float64Array(N), NX = new Float64Array(N), NZ = new Float64Array(N), WIDE = new Float32Array(N), SURF = new Float32Array(N);
for (let i = 0; i < N; i++) { const o = i * 5, a = raw[o + 2] / 10000; PX[i] = raw[o] / 10; PZ[i] = raw[o + 1] / 10; NX[i] = Math.cos(a); NZ[i] = Math.sin(a); WIDE[i] = raw[o + 3] / 10; SURF[i] = raw[o + 4] / 1000; }
export const COUNT = N, aOf = i => A0 + i * STEP, iOf = a => Math.max(0, Math.min(N - 1.001, (a - A0) / STEP));
const lerp = (T, a) => { const q = iOf(a), i = Math.floor(q), t = q - i; return T[i] + (T[i + 1] - T[i]) * t; };
export const wideAt = a => lerp(WIDE, a), surfAt = a => lerp(SURF, a);
// Place of (s, a) in the world, into out [x, z]; the row at a is a straight line across the shore.
export function place(s, a, out = [0, 0]) { const q = iOf(a), i = Math.floor(q), t = q - i, x = PX[i] + (PX[i + 1] - PX[i]) * t, z = PZ[i] + (PZ[i + 1] - PZ[i]) * t; out[0] = x + s * (NX[i] + (NX[i + 1] - NX[i]) * t); out[1] = z + s * (NZ[i] + (NZ[i + 1] - NZ[i]) * t); return out; }
// Direction to the sea at a, of length 1.
export function toSea(a, out = [0, 0]) { const u = lerp(NX, a), w = lerp(NZ, a), l = Math.hypot(u, w); out[0] = u / l; out[1] = w / l; return out; }
const side = (i, x, z) => NX[i] * (z - PZ[i]) - NZ[i] * (x - PX[i]);      // > 0: farther along than row i
// The row and the distance of (x, z), searched from row i on, into out [s, a]; false when it leaves rows lo .. hi.
export function solve(x, z, i, out, lo = 0, hi = N - 1) {
    i = Math.max(lo, Math.min(hi - 1, i)); let n = 0; while (side(i, x, z) < 0) { if (--i < lo || ++n > 60) return false; } while (side(i + 1, x, z) >= 0) { if (++i > hi - 1 || ++n > 60) return false; }
    let f0 = side(i, x, z), f1 = side(i + 1, x, z), t0 = 0, t1 = 1, t = f0 / (f0 - f1), u = 0, w = 0, px = 0, pz = 0;
    for (let k = 0; ; k++) { u = NX[i] + (NX[i + 1] - NX[i]) * t; w = NZ[i] + (NZ[i + 1] - NZ[i]) * t; px = PX[i] + (PX[i + 1] - PX[i]) * t; pz = PZ[i] + (PZ[i + 1] - PZ[i]) * t; if (k > 2) break; const f = u * (z - pz) - w * (x - px); if (f >= 0) { t0 = t; f0 = f; } else { t1 = t; f1 = f; } if (Math.abs(f) < 1e-5 || f0 === f1) break; t = t0 + (t1 - t0) * f0 / (f0 - f1); }
    out[0] = ((x - px) * u + (z - pz) * w) / (u * u + w * w); out[1] = A0 + (i + t) * STEP; return true;
}
// Finds (s, a) for the places round one strand: from a table of squares, each with the row to start from.
export function finder(a0, a1, inland, out) {
    const lo = Math.max(0, Math.floor((a0 - A0) / STEP)), hi = Math.min(N - 1, Math.ceil((a1 - A0) / STEP)), C = 16, p = [0, 0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = lo; i <= hi; i++) for (const s of [-inland, out]) { place(s, aOf(i), p); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    const nx = Math.ceil((x1 - x0) / C) + 1, nz = Math.ceil((z1 - z0) / C) + 1, T = new Int16Array(nx * nz).fill(-1); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * C, z = z0 + (j + 0.5) * C; let b = -1, d = (Math.max(inland, out) + 14) ** 2; for (let k = lo; k <= hi; k++) { const e = (x - PX[k]) ** 2 + (z - PZ[k]) ** 2; if (e < d) { d = e; b = k; } } T[j * nx + i] = b; }
    const find = (x, z, r) => { if (!(x >= x0 && x <= x1 && z >= z0 && z <= z1)) return false; const i = T[Math.floor((z - z0) / C) * nx + Math.floor((x - x0) / C)]; return i >= 0 && solve(x, z, i, r, lo, hi) && r[1] >= a0 && r[1] <= a1 && r[0] >= -inland && r[0] <= out; };
    return { box: [x0, z0, x1, z1], find, lo, hi, away(x, z) { let d = 1e18; for (let i = lo; i <= hi; i++) { const e = (x - PX[i]) ** 2 + (z - PZ[i]) ** 2; if (e < d) d = e; } return Math.sqrt(d); } };
}
