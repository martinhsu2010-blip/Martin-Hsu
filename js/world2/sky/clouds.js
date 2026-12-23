// T-034: the only texture of the sky, 512 x 256 RGBA, baked when World 2 loads (about 25 ms, no file).
// R, G, B: a strip of cumulus clouds seen from the ground, a quarter of the way round (u) and from the
// horizon to 30 degrees up (v): cover, then the puffs' normal (right, up) to light them from any side.
// A: noise that tiles both ways, for the high clouds, the storm, the frayed edges and the moon.
export const WIDTH = 512, HEIGHT = 256;
const TILES = 4, UP = 30;   // tiles round the horizon, degrees of v

function random(seed) {
    return () => {
        seed = seed + 0x6d2b79f5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

// Periodic noise in octaves, each upsampled along its rows, then between them: smooth value noise, and
// billows (the same lattices folded, so ridges become round lumps) for the cumulus. The inner loops are
// functions of their own: the bake runs once, and small functions are compiled first.
function line(grid, j, cells, to) {
    for (let x = 0; x < WIDTH; x++) {
        const p = x * cells / WIDTH, i = p | 0, f = p - i, a = grid[j * cells + i];
        to[x] = a + (grid[j * cells + (i + 1) % cells] - a) * f * f * (3 - 2 * f);
    }
}
function between(r0, r1, s, amp, smooth, lumps, k) {
    for (let x = 0; x < WIDTH; x++, k++) {
        const a = r0[x], v = a + (r1[x] - a) * s, l = 2 * v - 1;
        smooth[k] += amp * v;
        lumps[k] += amp * (1 - 2.2 * l * l);
    }
}
function noise(rnd) {
    const smooth = new Float32Array(WIDTH * HEIGHT), lumps = new Float32Array(WIDTH * HEIGHT), grid = new Float32Array(192 * 192);
    let r0 = new Float32Array(WIDTH), r1 = new Float32Array(WIDTH), total = 0;
    for (let amp = 0.5, c = 6; c <= 192; c *= 2, amp *= 0.55) total += amp;
    for (let cells = 6, amp = 0.5 / total; cells <= 192; cells *= 2, amp *= 0.55) {
        for (let i = 0; i < cells * cells; i++) grid[i] = rnd();
        line(grid, 0, cells, r1);
        for (let y = 0, at = -1; y < HEIGHT; y++) {
            const p = y * cells / HEIGHT, j = p | 0, f = p - j;
            if (j !== at) { at = j; [r0, r1] = [r1, r0]; line(grid, (j + 1) % cells, cells, r1); }
            between(r0, r1, f * f * (3 - 2 * f), amp, smooth, lumps, y * WIDTH);
        }
    }
    return { smooth, lumps };
}

// Two box blurs of a w x h field along x and y, in place (tmp: scratch).
function pass(from, to, n, m, step, jump, r) {
    const f = 1 / (2 * r + 1);
    for (let j = 0; j < m; j++) {
        const o = j * jump, first = from[o], last = from[o + (n - 1) * step];
        let s = first * (r + 1);
        for (let i = 0; i < r; i++) s += from[o + Math.min(n - 1, i) * step];
        for (let i = 0; i < n; i++) {
            s += (i + r < n ? from[o + (i + r) * step] : last) - (i > r ? from[o + (i - r - 1) * step] : first);
            to[o + i * step] = s * f;
        }
    }
}
function blur(a, tmp, w, h, rx, ry) {
    for (let k = 0; k < 2; k++) { pass(a, tmp, w, h, 1, w, rx); pass(tmp, a, h, w, w, 1, ry); }
}

// Texels per degree. Below, a cloud has its centre cx in texels; base by, height h and half width w in degrees.
const sx = WIDTH / (360 / TILES), sy = HEIGHT / UP;
// Thickness of one column: an outline of a few towers over a flat base, broken up by the lumps.
function column(sum, soft, lumps, x, W, H, y0, X, u, by, h, fine, p1, p2) {
    const outline = Math.pow(Math.max(0, 1 - u * u), 0.7) * (0.62 + 0.24 * Math.sin(u * 3.1 + p1) + 0.16 * Math.sin(u * 7.3 + p2)) + 0.02, side = Math.min(1, outline * 3);
    for (let y = 0; y < H; y++) {
        const v = ((y + y0) / sy - by) / h, l = lumps[((y + y0) * fine & HEIGHT - 1) * WIDTH + X] - 0.42, over = v / outline;
        const under = v < 0.15 ? (0.15 - v) * (0.15 - v) * 14 : 0;
        const z = (1 - under - (v > 0 ? over * over : 0) * 0.85) * side + (over < 0.6 && l < -0.1 ? -0.1 : l) * (0.55 + 0.5 * Math.min(1, Math.max(0, over)));
        sum[y * W + x] = z;
        soft[y * W + x] = Math.max(-0.1, z);   // the light follows the lumps, not their finest detail: the edge keeps that
    }
}
// The slope of the lumps and the roundness of the whole cloud, one row.
function shade(data, cover, sum, soft, y, W, y0, x0, cx, w, by, h, relief, present) {
    const v = 0.9 * (((y + y0) / sy - by) / h - 0.36), kx = h * sx * relief, ky = h * sy * relief;
    for (let x = 1; x < W - 1; x++) {
        const q = y * W + x, z = sum[q];
        if (z <= 0) continue;
        const k = (y + y0) * WIDTH + (x + x0 & WIDTH - 1), a = present * Math.min(1, z * 1.7);
        const gx = (soft[q - 1] - soft[q + 1]) * kx + 0.45 * (x + x0 - cx) / (w * sx), gy = (soft[q - W] - soft[q + W]) * ky + v;
        const f = 126 / Math.max(1, Math.sqrt(gx * gx + gy * gy) * 1.05), t = cover[k] > 0 ? Math.min(1, a * 1.6) : 1;   // near clouds cover the far ones
        data[k * 4 + 1] += (128 + gx * f - data[k * 4 + 1]) * t;
        data[k * 4 + 2] += (128 + gy * f - data[k * 4 + 2]) * t;
        if (a > cover[k]) cover[k] = a;
    }
}
function pack(data, cover, smooth) {
    for (let k = 0, i = 0; k < cover.length; k++, i += 4) {
        data[i] = 255 * cover[k] + 0.5;
        data[i + 3] = 255 * Math.min(1, Math.max(0, (smooth[k] - 0.5) * 1.9 + 0.5)) + 0.5;
    }
}

// Rows of clouds, far to near: [count, base above the horizon, height, half width] in degrees, scale of the lumps, their depth.
const ROWS = [[9, 1.4, 1.9, 5.0, 2, 0.16], [6, 3.6, 4.2, 9.0, 2, 0.2], [3, 8.5, 7.5, 15.0, 1, 0.26]];

export function bake() {
    const all = WIDTH * HEIGHT, rnd = random(3407), { smooth, lumps } = noise(rnd), data = new Uint8Array(all * 4).fill(128), cover = new Float32Array(all);
    const sum = new Float32Array(all), soft = new Float32Array(all), scratch = new Float32Array(all);
    ROWS.forEach(([count, base, height, half, fine, relief], r) => {
        for (let c = 0; c < count; c++) {
            const size = 0.55 + 0.75 * rnd(), cx = ((c + 0.2 + 0.6 * rnd()) / count + r * 0.17) * WIDTH, by = base * (0.85 + 0.35 * rnd());
            const w = half * size, h = height * (0.35 + 0.65 * size), present = 0.7 + 0.3 * rnd(), p1 = rnd() * 6, p2 = rnd() * 6;
            const x0 = Math.floor(cx - w * 1.15 * sx), W = Math.ceil(w * 2.3 * sx) + 1, y0 = Math.max(1, Math.floor((by - 0.25 * h) * sy)), H = Math.min(HEIGHT - 2, Math.ceil((by + 1.35 * h) * sy)) - y0 + 1;
            for (let x = 0; x < W; x++) column(sum, soft, lumps, x, W, H, y0, (x + x0) * 3 * fine & WIDTH - 1, (x + x0 - cx) / (w * sx), by, h, fine, p1, p2);
            blur(soft, scratch, W, H, Math.max(1, Math.round(h * 0.06 * sx)), Math.max(1, Math.round(h * 0.06 * sy)));
            for (let y = 1; y < H - 1; y++) shade(data, cover, sum, soft, y, W, y0, x0, cx, w, by, h, relief, present);
        }
    });
    pack(data, cover, smooth);
    return data;
}
