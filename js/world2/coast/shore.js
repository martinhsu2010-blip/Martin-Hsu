// T-052: the surface of a beach, from the inner edge of the sand down under the water, for any beach whose sea lies towards +x of
// its own frame. Pure numbers, no three.js. One net of rows (constant z) and columns (from the inner edge over the waterline to
// the outer edge, 1 m apart where the waves run up) is the ground for the picture (sand.js), the film of water on it (sea.js),
// the wheels and the feet: yAt() reads the very triangles that are drawn, so nothing floats or sinks.
//
// def: { z0, z1 beach from, to; rows: z values that must be rows; inner(z), outer(z): x of the edges; base(x, z): the plain ground;
//        calm(x, z): 0..1, how much relief is allowed (0 at piers, huts ...); seed }
const ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const hash = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const noise = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), u = ss(x - i), v = ss(z - j); return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };

// ---- the waves, the same formulas as in the shader (sea.js): metres and seconds. s = metres seaward of the still waterline.
export const WAVE = { T: 7.5, run: 4.6, reach: 150 };
export const phaseOf = (s, z, t) => t / WAVE.T + 1.1 * (1 - Math.exp(-Math.max(s, 0) / 20)) + Math.max(s, 0) / 32 + 0.26 * Math.sin(z * 0.021) + 0.13 * Math.sin(z * 0.057 + 1.3);
export const size = (n, z) => 0.72 + 0.28 * Math.sin(n * 2.4 + z * 0.045) * Math.sin(n * 1.7 - z * 0.019 + 0.8);
// How far (m) the last wave has run up the sand at z.
export const runUp = (z, t) => { const p = phaseOf(0, z, t), n = Math.floor(p); return WAVE.run * size(n, z) * Math.sin(Math.PI * Math.pow(p - n, 0.72)); };

export const A = 22, B = 24, C = 10, COLS = A + B + C + 1, WATER = A + 14;      // columns: dry sand, run-up, under water; WATER is the still waterline
// Reads a net: zs its rows, X, Y its corners, W its waterline.
export function reader(zs, X, Y, W) {
    const R = zs.length;
    const row = z => { let a = 0, b = R - 1; while (b - a > 1) { const m = (a + b) >> 1; if (zs[m] <= z) a = m; else b = m; } return a; };
    // Height at (x, z); outside of the net that of its nearest edge.
    function yAt(x, z) {
        const j = row(z), v = clamp((z - zs[j]) / (zs[j + 1] - zs[j]), 0, 1), p = j * COLS, q = p + COLS, at = i => X[p + i] + (X[q + i] - X[p + i]) * v; let a = 0, b = COLS - 1; if (x <= at(0)) { a = 0; b = 1; } else while (b - a > 1) { const m = (a + b) >> 1; if (at(m) <= x) a = m; else b = m; }
        // Each quad is cut from (row, column) to (next row, next column).
        const l = at(a), r = at(b), m = X[p + a] + (X[q + b] - X[p + a]) * v, y00 = Y[p + a], y01 = Y[p + b], y10 = Y[q + a], y11 = Y[q + b], ym = y00 + (y11 - y00) * v; x = clamp(x, l, r);
        if (x <= m) { const yl = y00 + (y10 - y00) * v; return m - l < 1e-9 ? ym : yl + (ym - yl) * (x - l) / (m - l); }
        const yr = y01 + (y11 - y01) * v; return r - m < 1e-9 ? ym : ym + (yr - ym) * (x - m) / (r - m);
    }
    const waterline = z => { const j = row(z), v = clamp((z - zs[j]) / (zs[j + 1] - zs[j]), 0, 1); return W[j] + (W[j + 1] - W[j]) * v; };
    return { yAt, waterline };
}
export function makeShore(def) {
    const { z0, z1, inner, outer, base, calm = () => 1, seed = 1, step = 2 } = def;
    const zs = [...new Set([z0, z1, ...(def.rows || []), ...Array.from({ length: Math.floor((z1 - z0) / step) + 1 }, (_, i) => Math.ceil(z0 / step) * step + i * step)])].filter(z => z >= z0 && z <= z1).sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > 1e-3 || (def.rows || []).includes(z));
    const R = zs.length, X = new Float64Array(R * COLS), Y = new Float32Array(R * COLS), W = new Float64Array(R), ends = z => ss((z - z0) / 14) * ss((z1 - z) / 14);
    // The plain waterline, evened out along the coast, then bent: bays and points, and small cusps.
    const plain = z => { const a = inner(z), b = outer(z); let lo = a, hi = b; for (let x = a + 4; x < b; x += 2) if (base(x, z) < 0) { hi = x; lo = x - 2; break; } for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (base(m, z) > 0) lo = m; else hi = m; } return Math.min((lo + hi) / 2, b - 1); };
    const raw = zs.map(plain), even = zs.map((z, i) => { let s = 0, w = 0; for (let j = Math.max(0, i - 9); j < Math.min(R, i + 10); j++) { const g = Math.exp(-(((zs[j] - z) / 8) ** 2)); s += raw[j] * g; w += g; } return s / w; });
    const bend = z => (2.6 * Math.sin(z / 14.3 + 1.2 * Math.sin(z / 41) + seed) + 2.2 * Math.sin(z / 31.7 + seed * 2.1) + 0.55 * Math.sin(z / 3.9 + 2 * Math.sin(z / 17))) * ends(z);
    zs.forEach((z, j) => {
        const a = inner(z), o = outer(z), wide = clamp((even[j] - a - 12) / 30, 0.25, 1), w0 = mix(raw[j], even[j], ends(z)), w = W[j] = clamp(w0 + bend(z) * wide, a + 16, o - 2), shift = w - raw[j], out = Math.min(10, (o - w) * 0.6);
        for (let i = 0; i < COLS; i++) {
            const x = i <= A ? mix(a, w - 14, i / A) : i <= WATER ? w - 14 + (i - A) : i <= A + B ? w + out * (i - WATER) / 10 : mix(w + out, o, (i - A - B) / C), l = w - x, k = j * COLS + i;      // l: metres inland of the waterline
            // The slope into the water comes with the waterline where that has been moved.
            const near = l >= 0 ? ss(1 - l / Math.max(12, (w - a) * 0.8)) : ss(1 + l / Math.max(1.5, o - w)); let y = base(x - shift * near, z);
            const q = calm(x, z) * ends(z) * ss((x - a) / 2.5) * (l >= 0 ? 1 : 0), room = clamp((w - a) / 45, 0.3, 1);
            if (q > 0) {
                const crest = 10.5 + 1.8 * Math.sin(z / 23 + 1), e = l - crest;      // the berm: what the highest waves have piled up
                y += q * room * (0.20 + 0.14 * noise(z / 19, 3, seed)) * (e < 0 ? ss(1 + e / 4.2) : ss(1 - e / 7));
                const d = x - a, dry = ss((l - 15) / 6); y += q * dry * (0.10 * (noise(x / 7, z / 9, seed + 1) - 0.5) + 0.07 * (noise(x / 3.1, z / 3.7, seed + 2) - 0.5));
                y += q * dry * dune(d, z, w - a);      // low dunes behind
            }
            X[k] = x; Y[k] = y;
        }
        // The waterline is where the net meets the level of the sea: no puddle, no bank before it.
        if (base(o, z) < -0.5) { Y[j * COLS + WATER] = 0; for (let i = WATER - 1; i >= A; i--) Y[j * COLS + i] = Math.max(Y[j * COLS + i], 0.045 * (WATER - i)); for (let i = WATER + 1; i < COLS; i++) Y[j * COLS + i] = Math.min(Y[j * COLS + i], -0.05 * (X[j * COLS + i] - W[j])); }      // at the ends the city stops before the water does
    });
    function dune(d, z, width) { if (width < 34) return 0; const n = noise(z / 13, 7, seed + 3), band = ss((d - 1) / 5) * ss((17 + 5 * noise(z / 21, 5, seed + 5) - d) / 7), gap = ss((n - 0.34) / 0.22); return band * gap * (0.25 + 0.62 * noise(d / 6 + 3, z / 8, seed + 4)); }
    const { yAt, waterline } = reader(zs, X, Y, W);
    return { def, zs, R, X, Y, W, yAt, waterline, dune: (x, z) => { const a = inner(z), w = waterline(z); return dune(x - a, z, w - a) * calm(x, z) * ends(z) * ss((w - x - 15) / 6); } };
}
