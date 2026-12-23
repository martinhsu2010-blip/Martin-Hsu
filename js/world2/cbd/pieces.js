// T-032 L3a-3: geometry of the structures in parks, gardens and streets (city.js cell.extras). They are part of
// a block's one mesh, so they cost triangles but no draw call. Every part reaches the ground or another
// part (cbd_check.mjs CB10). fine = false (PHONE_LOW) leaves out the smallest parts.
import { CBD, LAYER } from './plan.js';
import { FENCE } from './solids.js';
import { clockFace } from './signs.js';
import { axes } from './axes.js';
export { axes };
import { extra, mat, plain, lin, GLOW, STONE, DARK, STEEL, WHITE, signMat, signUv, dome, SHINGLE } from './geometry.js';

const TAU = Math.PI * 2, UV = (l, hex = 0xffffff, p = 0) => ({ l, k: 1, t: 0, p, c: lin(hex) });
const HEDGE = mat(LAYER.HEDGE, 0xffffff, 16), BLOOM = mat(LAYER.FLOWERS, 0xffffff, 20), IRONWORK = plain(0x262c2c), COPPER = plain(0x5fa08c), WOOD = mat(LAYER.LOUVRE, 0xa8743f, 5), TIMBER = mat(LAYER.PLANK, 0xb08a62, 12), ASH = mat(LAYER.ASHLAR, 0xe8e0cc, 36), KERB = mat(LAYER.GRANITE, 0xcfcac0, 30);
const POND = mat(LAYER.WATER, 0x5b9ab4, 40), SPRAY = plain(0xe2f0f3), GOLD = plain(0xc79a3f), GRASSES = [plain(0x9aa660), plain(0xc2b06a)];
const BRIGHT = [0xd6463c, 0xf0b429, 0x2f7fb5, 0x3f9a5a].map(h => plain(h));

// A profile [offset, height, material of the face that ends here] drawn along a line of [u, v]; offsets are positive
// on the outer side of a ring that runs with growing angle.
function sweep(a, line, closed, profile) {
    const n = line.length, out = line.map((p, i) => { const q = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], r = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; });
    const at = (i, [o, y]) => [line[i][0] + out[i][0] * o, y, line[i][1] + out[i][1] * o];
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; for (let k = 1; k < profile.length; k++) a.quad(at(i, profile[k - 1]), at(j, profile[k - 1]), at(j, profile[k]), at(i, profile[k]), profile[k][2]); }
}
// A pergola post on a stone foot; climb: leaves up to the beam.
function post(a, u, v, h, turn, climb) { a.box(u, 0.22, v, 0.19, 0.24, 0.19, ASH, 'frblt', turn); a.box(u, 0.46 + (h - 0.46) / 2, v, 0.09, (h - 0.46) / 2 + 0.03, 0.09, TIMBER, 'frbl', turn); a.box(u, h - 0.02, v, 0.15, 0.05, 0.15, TIMBER, 'frblu', turn); if (climb) { a.box(u, 1.1, v, 0.17, 0.66, 0.17, HEDGE, 'frblt', turn + 0.5); a.box(u, 2.1, v, 0.14, 0.4, 0.14, BLOOM, 'frbltu', turn + 0.2); } }

const PIECES = {
    fence(g, e, a, fine) {
        const { hx, h, style } = e, hz = FENCE[style].hz, n = hx * 2, sheet = (l, width) => { for (const s of [1, -1]) a.quad([-hx * s, -0.05, hz * s], [hx * s, -0.05, hz * s], [hx * s, h, hz * s], [-hx * s, h, hz * s], UV(l, e.hex), [[0, 0], [n / width, 0], [n / width, 1], [0, 1]]); };
        if (style === 'hedge') a.box(0, h / 2 - 0.03, 0, hx, h / 2 + 0.03, hz, HEDGE);
        else if (style === 'iron') { sheet(LAYER.IRON, 1.2); a.box(0, h - 0.02, 0, hx, 0.02, hz, HEDGE, 'rlt'); }
        else if (style === 'picket') { sheet(LAYER.PICKET, 0.96); a.box(0, h, 0, hx, 0.02, hz + 0.01, WHITE, 'frblt'); }
        else if (style === 'plank') { a.box(0, h / 2 - 0.03, 0, hx, h / 2 + 0.03, hz, mat(LAYER.PLANK, e.hex || 0xb08a62, 12), 'frbl'); a.box(0, h, 0, hx + 0.02, 0.04, hz + 0.03, WOOD); }
        else { const wall = mat(e.layer ?? LAYER.ASHLAR, e.hex || 0xd8cfba, 36); a.box(0, h / 2 - 0.06, 0, hx, h / 2, hz, wall, 'frbl'); a.box(0, h, 0, hx + 0.02, 0.06, hz + 0.07, STONE, 'frbltu'); }
        const step = style === 'hedge' ? 0 : style === 'high' ? 7 : 5.5, posts = step && fine ? Math.max(1, Math.round(n / step)) : 0, thin = style === 'picket' || style === 'plank';
        for (let k = 0; k <= posts && posts; k++) { const u = -hx + k * n / posts; if (thin) a.box(u, h / 2 + 0.05, 0, 0.06, h / 2 + 0.05, hz + 0.05, style === 'plank' ? WOOD : WHITE); else { a.box(u, h / 2 + 0.05, 0, 0.2, h / 2 + 0.05, hz + 0.1, e.style === 'iron' ? ASH : mat(e.layer ?? LAYER.ASHLAR, e.hex || 0xd8cfba, 36)); a.box(u, h + 0.13, 0, 0.26, 0.05, hz + 0.16, STONE, 'frbltu'); } }
    },
    statue(g, e, a, fine) {
        for (const [r, h] of [[3.2, 0.2], [2.6, 0.4]]) a.cyl(0, 0, 0, r, r, h, 12, KERB);
        a.box(0, 1.5, 0, 1.15, 1.15, 1.15, ASH); a.box(0, 2.7, 0, 1.35, 0.12, 1.35, STONE, 'frbltu'); a.box(0, 0.62, 0, 1.4, 0.25, 1.4, STONE);
        // A figure in a long coat with a hat, one arm raised with a lantern.
        const n = fine ? 8 : 6; a.cyl(0, 2.8, 0, 0.62, 0.4, 1.7, n, COPPER); a.cyl(0, 4.45, 0, 0.42, 0.52, 0.95, n, COPPER); a.cyl(0, 5.35, 0, 0.18, 0.18, 0.22, 6, COPPER); a.cyl(0, 5.55, 0, 0.12, 0.25, 0.1, n, COPPER); a.cyl(0, 5.65, 0, 0.25, 0.22, 0.32, n, COPPER); a.cyl(0, 5.92, 0, 0.44, 0.42, 0.06, n, COPPER); a.cyl(0, 5.95, 0, 0.24, 0.2, 0.32, n, COPPER);
        a.bar([0.45, 5.2, 0], [0.95, 6.3, 0.25], 0.11, COPPER); a.bar([-0.45, 5.2, 0], [-0.75, 4.1, 0.2], 0.12, COPPER); a.box(0.95, 6.5, 0.25, 0.16, 0.24, 0.16, GLOW(0xffd98a));
        if (fine) for (let k = 0; k < 4; k++) { const t = k * TAU / 4 + TAU / 8; a.box(2.1 * Math.sin(t), 0.62, 2.1 * Math.cos(t), 0.2, 0.25, 0.2, STONE); a.cyl(2.1 * Math.sin(t), 0.85, 2.1 * Math.cos(t), 0.34, 0.2, 0.35, 6, BLOOM); }
    },
    bandstand(g, e, a, fine) {
        const r = e.big ? 4.6 : 3.8, white = plain(0xf2f1ec);
        a.cyl(0, 0, 0, r + 0.7, r + 0.7, 0.25, 8, KERB); a.cyl(0, 0, 0, r, r, 0.8, 8, mat(LAYER.BRICK, 0xb4775a, 24)); a.cyl(0, 0.78, 0, r + 0.08, r + 0.08, 0.06, 8, STONE);
        for (let k = 0; k < 8; k++) { const t = k * TAU / 8, p = [(r - 0.3) * Math.sin(t), (r - 0.3) * Math.cos(t)], q = [(r - 0.3) * Math.sin(t + TAU / 8), (r - 0.3) * Math.cos(t + TAU / 8)]; a.cyl(p[0], 0.8, p[1], 0.1, 0.09, 3, 6, white, false); if (k) for (const y of fine ? [1.2, 1.65] : [1.65]) a.bar([p[0], y, p[1]], [q[0], y, q[1]], 0.035, white); if (fine) a.bar([p[0], 3.6, p[1]], [q[0], 3.6, q[1]], 0.05, GLOW(0xffdf9a)); }
        a.cyl(0, 3.72, 0, r - 0.4, r + 0.1, 0.03, 8, white, false); a.cyl(0, 3.75, 0, r + 0.1, r + 0.1, 0.3, 8, white); a.cyl(0, 3.98, 0, r - 0.2, r + 0.6, 0.04, 8, white, false); a.cyl(0, 4.02, 0, r + 0.6, r * 0.45, 1.08, 8, SHINGLE(0x3f6f66)); a.cyl(0, 5.05, 0, r * 0.45, 0.25, 1.5, 8, SHINGLE(0x3f6f66)); a.cyl(0, 6.5, 0, 0.12, 0, 1.2, 6, GLOW(0xffd98a));
        for (let k = 0; k < 3; k++) a.box(0, 0.13 + k * 0.13, r + 0.55 - k * 0.28, 1.1, 0.13 + k * 0.13, 0.4, STONE);
    },
    temple(g, e, a, fine) {
        for (const [r, h] of [[5.6, 0.15], [5.1, 0.3], [4.6, 0.45]]) a.cyl(0, 0, 0, r, r, h, 20, STONE);
        for (let k = 0; k < 10; k++) { const t = (k + 0.5) * TAU / 10, u = 4 * Math.sin(t), v = 4 * Math.cos(t); a.box(u, 0.55, v, 0.42, 0.12, 0.42, STONE, 'frblt', t); a.cyl(u, 0.65, v, 0.32, 0.26, 3.5, fine ? 8 : 6, WHITE, false); a.box(u, 4.2, v, 0.4, 0.1, 0.4, STONE, 'frblu', t); }
        a.cyl(0, 4.27, 0, 3.4, 4.5, 0.03, 20, STONE, false); a.cyl(0, 4.3, 0, 4.5, 4.5, 0.7, 20, ASH); a.cyl(0, 4.9, 0, 4.8, 4.8, 0.2, 20, STONE); a.cyl(0, 5.05, 0, 3.9, 3.9, 0.5, 20, ASH); const p = a.P(0, 5.5, 0); dome(g, p[0], p[1], p[2], 3.8, COPPER, fine ? 16 : 10); a.cyl(0, 9.3, 0, 0.35, 0, 1.2, 6, COPPER);
        a.cyl(0, 0.4, 0, 0.9, 0.7, 1.1, 8, ASH); a.cyl(0, 1.45, 0, 0.45, 0.95, 0.4, 10, STONE); a.cyl(0, 1.8, 0, 0.85, 0.4, 0.35, 8, BLOOM);
    },
    // A stone rim round the water: a wall 0.3 m high under a broad flat coping.
    shore(g, e, a) { sweep(a, e.pts.map(p => [p[0] - e.x, p[1] - e.z]), true, [[0.42, -0.02], [0.42, 0.24, KERB], [0.52, 0.24, STONE], [0.52, 0.34, STONE], [-0.12, 0.34, STONE], [-0.12, 0, ASH]]); },
    bridge(g, e, a, fine) {
        const n = 10, L = e.half, y = u => 0.03 + e.top * (1 - (u / L) ** 2), S = k => -L + 2 * L * k / n, red = plain(0x9c3f34);
        for (let k = 0; k < n; k++) {
            const p = S(k), q = S(k + 1), y0 = y(p), y1 = y(q);
            a.quad([p, y0, 1.6], [q, y1, 1.6], [q, y1, -1.6], [p, y0, -1.6], UV(LAYER.PLANK, 0xc49a6c), [[p / 1.2, 0], [q / 1.2, 0], [q / 1.2, 2], [p / 1.2, 2]]);
            a.quad([q, y1 - 0.28, 1.4], [p, y0 - 0.28, 1.4], [p, y0 - 0.28, -1.4], [q, y1 - 0.28, -1.4], WOOD);
            for (const s of [1, -1]) { const A = [-p * s, 0, 1.62 * s], B = [-q * s, 0, 1.62 * s]; const f = s > 0 ? [[p, y0 - 0.3, 1.62], [q, y1 - 0.3, 1.62], [q, y1 + 0.02, 1.62], [p, y0 + 0.02, 1.62]] : [[q, y1 - 0.3, -1.62], [p, y0 - 0.3, -1.62], [p, y0 + 0.02, -1.62], [q, y1 + 0.02, -1.62]]; a.quad(...f, red); a.bar([p, y0 + 1, s * 1.55], [q, y1 + 1, s * 1.55], 0.05, red); if (fine) a.bar([p, y0 + 0.5, s * 1.55], [q, y1 + 0.5, s * 1.55], 0.03, red); }
        }
        for (let k = 0; k <= n; k++) for (const s of [-1, 1]) { const end = k % n === 0; a.box(S(k), y(S(k)) + (end ? 0.6 : 0.5), s * 1.55, end ? 0.12 : 0.06, end ? 0.65 : 0.52, end ? 0.12 : 0.06, red); if (end) a.cyl(S(k), y(S(k)) + 1.24, s * 1.55, 0.14, 0.1, 0.2, 6, GLOW(0xffe0a8)); }
        for (const u of [-L * 0.45, L * 0.45]) for (const s of [-1, 1]) a.box(u, y(u) / 2 - 0.1, s * 1.2, 0.14, y(u) / 2, 0.14, WOOD, 'frbl');
    },
    reeds(g, e, a, fine) { const m = plain(0x6f8f44); for (let k = 0; k < (fine ? 9 : 5); k++) { const t = k * 2.4, r = 0.25 + 0.09 * k, u = r * Math.sin(t), v = r * Math.cos(t), h = 1.1 + 0.5 * ((k * 7) % 5) / 5; a.card([u - 0.06, 0, v], [u + 0.06, 0, v], [u + 0.09 + 0.1 * Math.sin(t), h, v + 0.1], [u + 0.05 + 0.1 * Math.sin(t), h, v + 0.1], m); } if (fine) for (let k = 0; k < 3; k++) a.cyl(1 + 0.8 * Math.sin(k * 2), 0, 1.2 * Math.cos(k * 2), 0.34, 0.34, 0.08, 7, plain(0x4f7f45)); },
    boat(g, e, a) {
        const hull = plain(0xf0efe9), R = [[-1.7, 0.08], [-1.1, 0.5], [0, 0.62], [1, 0.56], [1.5, 0.42]], K = R.map(([v, w]) => [v * 0.86, w * 0.6]);
        for (let k = 0; k < 4; k++) for (const s of [1, -1]) { const p = [s * R[k][1], 0.5, R[k][0]], q = [s * R[k + 1][1], 0.5, R[k + 1][0]], u = [s * K[k][1], 0, K[k][0]], w = [s * K[k + 1][1], 0, K[k + 1][0]]; s > 0 ? a.card(w, u, p, q, hull) : a.card(u, w, q, p, hull); }
        a.card([-0.25, 0, 1.29], [0.25, 0, 1.29], [0.42, 0.5, 1.5], [-0.42, 0.5, 1.5], hull); a.quad([-0.36, 0.16, 1.2], [0.36, 0.16, 1.2], [0.3, 0.16, -1], [-0.3, 0.16, -1], WOOD); for (const v of [-0.6, 0.5]) a.box(0, 0.36, v, 0.52, 0.03, 0.14, WOOD, 'fbtu');
    },
    // A round bed in a stone ring. tall: layers up to a cone (1), a standard rose (2) or tall grass (3).
    bed(g, e, a, fine) {
        const n = fine ? 12 : 8, { r } = e; a.cyl(0, 0, 0, r, r, 0.16, n, KERB);
        if (e.roses) a.cyl(0, 0.15, 0, r - 0.2, r - 0.25, 0.3, n, HEDGE, false);
        a.cyl(0, e.roses ? 0.45 : 0.15, 0, r - (e.roses ? 0.25 : 0.18), r * 0.35, e.roses ? 0.28 : 0.4, n, BLOOM);
        if (!e.tall) return;
        const y = e.roses ? 0.45 : 0.3; a.cyl(0, y, 0, r * 0.6, r * 0.42, 0.45, n - 2, HEDGE);
        if (e.tall === 1) a.cyl(0, y + 0.4, 0, r * 0.38, 0.03, 1.7, n - 4, HEDGE, false);
        else if (e.tall === 2) { a.cyl(0, y + 0.4, 0, 0.045, 0.035, 0.95, 5, WOOD, false); a.cyl(0, y + 1.25, 0, 0.06, 0.42, 0.26, n - 4, BLOOM, false); a.cyl(0, y + 1.5, 0, 0.42, 0.1, 0.32, n - 4, BLOOM); }
        else for (let k = 0; k < (fine ? 9 : 5); k++) { const t = k * 2.4, u = r * 0.3 * Math.sin(t), v = r * 0.3 * Math.cos(t), q = 0.16; a.card([u * 0.5 - q * Math.cos(t), y + 0.4, v * 0.5 + q * Math.sin(t)], [u * 0.5 + q * Math.cos(t), y + 0.4, v * 0.5 - q * Math.sin(t)], [u * 1.9 + q * 0.4 * Math.cos(t), y + 1.5, v * 1.9 - q * 0.4 * Math.sin(t)], [u * 1.9 - q * 0.4 * Math.cos(t), y + 1.5, v * 1.9 + q * 0.4 * Math.sin(t)], GRASSES[k % 2]); }
    },
    // Low planting along a wall or a path, 0.3 m high: a stone edge, flowers in front of a clipped hedge.
    border(g, e, a, fine) { const { hx, hz } = e; a.box(0, 0.05, 0, hx, 0.09, hz, KERB); a.box(0, 0.2, -hz * 0.42, hx - 0.08, 0.1, hz * 0.42, HEDGE); a.box(0, 0.18, hz * 0.42, hx - 0.08, 0.07, hz * 0.42, BLOOM, 'frlt'); },
    // The same along an arc round (x, z), its front towards the centre.
    arc(g, e, a, fine) {
        const n = Math.max(2, Math.round((e.to - e.from) * e.r / (fine ? 1.1 : 2.2))), at = r => Array.from({ length: n + 1 }, (_, k) => { const t = e.from + (e.to - e.from) * k / n; return [r * Math.sin(t), r * Math.cos(t)]; }), P = [[0.55, -0.02], [0.55, 0.3, HEDGE], [0.05, 0.3, HEDGE], [-0.02, 0.27, BLOOM], [-0.42, 0.2, BLOOM], [-0.42, 0.14, KERB], [-0.58, 0.14, KERB], [-0.58, -0.02, KERB]];
        sweep(a, at(e.r), false, P);
        for (const t of [e.from, e.to]) { const s = Math.sin(t), c = Math.cos(t), p = (o, y) => [(e.r + o) * s, y, (e.r + o) * c], q = [p(0.55, -0.02), p(-0.58, -0.02), p(-0.42, 0.2), p(0.55, 0.3)]; a.quad(...(t === e.from ? q.reverse() : q), HEDGE); }
    },
    // One quarter of a formal garden: flowers in a clipped frame, a cone in the middle.
    parterre(g, e, a, fine) { const h = 2.5; for (const s of [-1, 1]) { a.box(0, 0.19, s * h, h + 0.16, 0.21, 0.16, HEDGE); a.box(s * h, 0.19, 0, 0.16, 0.21, h - 0.16, HEDGE, 'rlt'); } a.box(0, 0.1, 0, h - 0.1, 0.16, h - 0.1, BLOOM, 't'); a.box(0, 0.24, 0, 0.75, 0.16, 0.75, HEDGE); a.cyl(0, 0.38, 0, 0.5, 0.03, 1.6, fine ? 8 : 5, HEDGE, false); if (fine) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) a.cyl(u * h, 0.36, v * h, 0.2, 0.3, 0.34, 6, HEDGE); },
    // Three tiers of bowls over a moulded basin.
    fountain(g, e, a, fine) {
        const n = fine ? 24 : 14, ring = r => Array.from({ length: n }, (_, k) => [r * Math.sin(k * TAU / n), r * Math.cos(k * TAU / n)]);
        a.cyl(0, 0, 0, 6.8, 6.8, 0.13, n, KERB); sweep(a, ring(6), true, [[0.42, 0.1], [0.3, 0.24, KERB], [0.22, 0.52, ASH], [0.36, 0.56, STONE], [0.36, 0.66, STONE], [-0.24, 0.66, STONE], [-0.24, 0.36, ASH]]); a.cyl(0, 0.42, 0, 5.8, 5.8, 0.02, n, POND);
        const m = fine ? 14 : 8, bowl = (y, r, h, stem) => { a.cyl(0, y - h - stem, 0, r * 0.2 + 0.1, r * 0.16 + 0.06, stem + 0.05, m - 4, STONE, false); a.cyl(0, y - h, 0, r * 0.16 + 0.1, r * 0.86, h * 0.75, m, STONE, false); a.cyl(0, y - h * 0.26, 0, r * 0.86, r, h * 0.26, m, STONE); a.cyl(0, y, 0, r * 0.9, r * 0.9, 0.02, m, POND); };
        a.cyl(0, 0.4, 0, 1.5, 1.3, 0.3, 8, ASH); bowl(2.1, 2.5, 0.6, 1); bowl(3.45, 1.55, 0.45, 0.95); bowl(4.5, 0.8, 0.35, 0.75); a.cyl(0, 4.5, 0, 0.09, 0.03, 1.1, 5, SPRAY, false);
        if (fine) for (let k = 0; k < 12; k++) { const t = k * TAU / 12, s = Math.sin(t), c = Math.cos(t), P = [[4.9, 0.42], [4.1, 1.35], [3.2, 1.3], [2.7, 0.44]]; for (let q = 0; q < 3; q++) a.bar([P[q][0] * s, P[q][1], P[q][0] * c], [P[q + 1][0] * s, P[q + 1][1], P[q + 1][0] * c], 0.022, SPRAY); if (k % 2) { a.bar([2.46 * s, 2.1, 2.46 * c], [2.62 * s, 0.43, 2.62 * c], 0.03, SPRAY); a.bar([1.52 * s, 3.45, 1.52 * c], [1.62 * s, 2.1, 1.62 * c], 0.025, SPRAY); } }
    },
    // An armillary sphere: bronze rings round a globe, over a shallow basin.
    sphere(g, e, a, fine) {
        const n = fine ? 20 : 12, circle = Array.from({ length: n }, (_, k) => [3.3 * Math.sin(k * TAU / n), 3.3 * Math.cos(k * TAU / n)]);
        sweep(a, circle, true, [[0.5, -0.02], [0.5, 0.18, KERB], [0.3, 0.18, KERB], [0.3, 0.42, ASH], [0.38, 0.42, STONE], [0.38, 0.52, STONE], [-0.25, 0.52, STONE], [-0.25, 0.1, ASH]]); a.cyl(0, 0.28, 0, 3.1, 3.1, 0.02, n, POND);
        a.cyl(0, 0, 0, 1.2, 1.12, 0.78, 8, ASH); a.cyl(0, 0.75, 0, 1.15, 1.15, 0.1, 8, STONE); a.cyl(0, 0.84, 0, 0.6, 0.3, 0.75, 8, STONE); a.cyl(0, 1.57, 0, 0.35, 0.42, 0.14, 8, STONE);
        const Y = 3.75, R = 2.1, tilt = 0.41, turn = ([u, y, v]) => [u * Math.cos(tilt) - y * Math.sin(tilt), Y + u * Math.sin(tilt) + y * Math.cos(tilt), v], loop = (f, q) => { let p = null; for (let k = 0; k <= n; k++) { const w = turn(f(k * TAU / n)); if (p) a.bar(p, w, q, COPPER); p = w; } };
        loop(t => [R * Math.sin(t), R * Math.cos(t), 0], 0.075); loop(t => [R * Math.sin(t), 0, R * Math.cos(t)], 0.09); loop(t => [0, R * 0.99 * Math.cos(t), R * 0.99 * Math.sin(t)], 0.06); if (fine) for (const s of [-1, 1]) loop(t => [R * 0.75 * Math.sin(t), s * R * 0.66, R * 0.75 * Math.cos(t)], 0.045);
        a.bar(turn([0, -R - 0.75, 0]), turn([0, R + 0.7, 0]), 0.05, GOLD); a.cyl(0, Y - 0.5, 0, 0.12, 0.48, 0.32, 8, GOLD, false); a.cyl(0, Y - 0.19, 0, 0.48, 0.48, 0.38, 8, GOLD, false); a.cyl(0, Y + 0.18, 0, 0.48, 0.1, 0.32, 8, GOLD);
    },
    sculpture(g, e, a, fine) {
        a.cyl(0, 0, 0, 1.5, 1.5, 0.18, 8, KERB); a.box(0, 0.6, 0, 0.8, 0.46, 0.8, ASH); a.box(0, 1.1, 0, 0.92, 0.07, 0.92, STONE, 'frbltu');
        if (e.form) { const n = fine ? 12 : 7, h = 4.2 / n; for (let k = 0; k < n; k++) a.box(0, 1.14 + (k + 0.5) * h, 0, 0.56 - 0.28 * k / n, h / 2 + 0.02, 0.56 - 0.28 * k / n, k % 2 ? STONE : WHITE, 'frbltu', k * 0.17 * 12 / n); a.cyl(0, 5.32, 0, 0.3, 0, 0.7, 6, GOLD); }
        else { const n = fine ? 18 : 10; for (const [u, y, r, t] of [[-0.3, 2.95, 1.8, 0.3], [0.35, 2.3, 1.15, 1.75]]) { let p = null; for (let k = 0; k <= n; k++) { const q = k * TAU / n, w = [u + r * Math.sin(q) * Math.cos(t), y + r * Math.cos(q), r * Math.sin(q) * Math.sin(t)]; if (p) a.bar(p, w, 0.15, r > 1.5 ? COPPER : GOLD); p = w; } } }
    },
    // Water that rises from a pond and falls back in a crown.
    jet(g, e, a, fine) { a.cyl(0, 0, 0, 0.5, 0.42, 0.14, 8, KERB); a.cyl(0, 0.1, 0, 0.1, 0.035, e.h, 5, SPRAY, false); for (let k = 0; k < (fine ? 6 : 3); k++) { const t = k * TAU / (fine ? 6 : 3), s = Math.sin(t), c = Math.cos(t); a.bar([0, 0.1, 0], [0.55 * s, e.h * 0.62, 0.55 * c], 0.02, SPRAY); a.bar([0.55 * s, e.h * 0.62, 0.55 * c], [1.15 * s, 0.02, 1.15 * c], 0.018, SPRAY); } },
    rocks(g, e, a) { for (const [u, v, r, h] of [[0, 0, 0.62, 0.55], [0.75, 0.3, 0.42, 0.34], [-0.55, 0.45, 0.32, 0.26]]) a.cyl(u, -0.03, v, r, r * 0.55, h, 6, ASH, true, u * 3); },
    urn(g, e, a) { a.box(0, 0.35, 0, 0.55, 0.35, 0.55, ASH); a.box(0, 0.74, 0, 0.65, 0.05, 0.65, STONE, 'frbltu'); a.cyl(0, 0.78, 0, 0.28, 0.14, 0.25, 8, STONE); a.cyl(0, 1.02, 0, 0.16, 0.62, 0.55, 10, STONE); a.cyl(0, 1.55, 0, 0.55, 0.25, 0.4, 8, BLOOM); },
    table(g, e, a, fine) { const m = BRIGHT[Math.abs(Math.round(e.x * 3 + e.z)) % 4]; a.cyl(0, 0, 0, 0.05, 0.05, 2.35, 5, IRONWORK, false); a.cyl(0, 0.7, 0, 0.55, 0.55, 0.05, 8, WHITE); a.cyl(0, 2.1, 0, 1.45, 0.08, 0.55, 8, m); a.cyl(0, 2.09, 0, 0.05, 1.44, 0.012, 8, m, false); if (fine) for (let k = 0; k < 3; k++) { const t = k * TAU / 3; a.box(0.95 * Math.sin(t), 0.23, 0.95 * Math.cos(t), 0.2, 0.23, 0.2, WOOD, 'frblt', t); a.box(1.13 * Math.sin(t), 0.6, 1.13 * Math.cos(t), 0.2, 0.2, 0.03, WOOD, 'frblt', t); } },
    kiosk(g, e, a, fine) {
        const m = e.hex ? plain(e.hex) : plain(0x2f6f5f), n = e.sign ?? 10; a.box(0, 0.5, 0, 1.4, 0.5, 1.1, m); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) a.box(u * 1.32, 1.7, v * 1.02, 0.08, 0.75, 0.08, WHITE, 'frbl'); a.box(0, 1.7, -1.02, 1.3, 0.72, 0.05, m, 'fb'); a.box(0, 1.75, -0.95, 1.22, 0.6, 0.02, UV(LAYER.SHOP), 'f');
        a.box(0, 1.03, 0.2, 1.45, 0.04, 1.05, WOOD, 'frblt'); a.box(0, 2.5, 0, 1.6, 0.08, 1.3, m, 'frbltu'); a.box(0, 2.4, 0, 1.2, 0.03, 0.9, GLOW(0xffdfae), 'u'); a.cyl(0, 2.56, 0, 2.05, 0.2, 0.8, 4, SHINGLE(0x55575c), true, TAU / 8);
        a.quad([-1.4, 1.02, 1.34], [1.4, 1.02, 1.34], [1.4, 1.02, 1.2], [-1.4, 1.02, 1.2], WOOD); a.box(0, 2.72, 1.34, 1.25, 0.2, 0.04, DARK, 'frltu'); a.quad([-1.2, 2.56, 1.39], [1.2, 2.56, 1.39], [1.2, 2.88, 1.39], [-1.2, 2.88, 1.39], signMat(n), signUv(n));
        const cloth = plain(e.awn || 0xf0b429); a.card([-1.4, 2.12, 2.1], [1.4, 2.12, 2.1], [1.4, 2.45, 1.28], [-1.4, 2.45, 1.28], cloth);
    },
    // Timber on stone feet; climbers wind up the posts and lie on the rafters.
    pergola(g, e, a, fine) {
        const L = e.half; for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) { const v = -L + k * L / 2; post(a, s * 1.7, v, 2.6, 0, k % 2 ? 0 : fine ? 1 : 0); } a.box(s * 1.7, 2.68, 0, 0.09, 0.1, L + 0.45, TIMBER, 'frbltu'); }
        const n = fine ? 14 : 7; for (let k = 0; k <= n; k++) { const v = -L - 0.2 + k * (2 * L + 0.4) / n; a.box(0, 2.85, v, 1.95, 0.08, 0.045, TIMBER, 'frbltu'); if (fine) for (const s of [-1, 1]) a.box(s * 2.15, 2.89, v, 0.2, 0.04, 0.045, TIMBER, 'frbltu'); }
        for (let k = 0; k < 4; k++) a.box((k % 2 ? 0.7 : -0.7), 3, -L + (k + 0.5) * L / 2, 1.1, 0.11, L / 4 + 0.1, k % 2 ? BLOOM : HEDGE, 'frbltu');
    },
    // The same on an arc round (x, z).
    arbor(g, e, a, fine) {
        const n = e.n || 5, T = k => e.from + (e.to - e.from) * k / n, p = (r, t, y) => [r * Math.sin(t), y, r * Math.cos(t)];
        for (const r of [e.r - 1.1, e.r + 1.1]) for (let k = 0; k <= n; k++) { post(a, r * Math.sin(T(k)), r * Math.cos(T(k)), 2.6, T(k), fine && k % 2); if (k < n) a.bar(p(r, T(k), 2.68), p(r, T(k + 1), 2.68), 0.09, TIMBER); }
        const m = fine ? n * 3 : n; for (let k = 0; k <= m; k++) { const t = e.from + (e.to - e.from) * k / m; a.bar(p(e.r - 1.5, t, 2.84), p(e.r + 1.5, t, 2.84), 0.06, TIMBER); }
        for (let k = 0; k < n; k++) { const t = (T(k) + T(k + 1)) / 2; a.box(e.r * Math.sin(t), 2.98, e.r * Math.cos(t), e.r * (T(1) - T(0)) / 2, 0.11, 0.95, k % 2 ? HEDGE : BLOOM, 'frbltu', t); }
    },
    sandpit(g, e, a) { for (let k = 0; k < 8; k++) { const t = k * TAU / 8, u = TAU / 8; a.bar([e.r * Math.sin(t), 0.1, e.r * Math.cos(t)], [e.r * Math.sin(t + u), 0.1, e.r * Math.cos(t + u)], 0.13, WOOD); } a.cyl(0.5, 0, 0.4, 0.5, 0.05, 0.35, 7, mat(LAYER.GRAVEL, 0xf2dca0, 20)); a.cyl(-0.8, 0, -0.3, 0.13, 0.17, 0.25, 6, BRIGHT[0]); },
    swing(g, e, a) { for (const u of [-1.9, 1.9]) for (const v of [-0.95, 0.95]) a.bar([u, 0, v], [u, 2.4, 0], 0.05, BRIGHT[2]); a.bar([-2, 2.4, 0], [2, 2.4, 0], 0.06, BRIGHT[1]); for (const u of [-0.85, 0.85]) { for (const s of [-0.24, 0.24]) a.bar([u + s, 0.5, 0.12 * u], [u + s, 2.4, 0], 0.015, STEEL); a.box(u, 0.5, 0.12 * u, 0.28, 0.025, 0.12, DARK, 'frbltu'); } },
    slide(g, e, a, fine) {
        for (const [u, v] of [[-0.6, -1.6], [0.6, -1.6], [0.6, -0.4], [-0.6, -0.4]]) a.box(u, 1.3, v, 0.05, 1.3, 0.05, BRIGHT[0]); a.box(0, 1.35, -1, 0.65, 0.05, 0.65, BRIGHT[1], 'frbltu'); a.cyl(0, 2.55, -1, 1.05, 0, 0.8, 4, BRIGHT[2], true, TAU / 8);
        a.card([-0.36, 0.12, 2.3], [0.36, 0.12, 2.3], [0.36, 1.4, -0.35], [-0.36, 1.4, -0.35], STEEL); for (const s of [-1, 1]) { a.bar([s * 0.38, 0.2, 2.3], [s * 0.38, 1.52, -0.35], 0.05, BRIGHT[3]); a.box(s * 0.38, 0.1, 2.25, 0.04, 0.12, 0.04, BRIGHT[3]); } for (const s of [-0.32, 0.32]) a.bar([s, 0, -2.2], [s, 1.4, -1.6], 0.035, STEEL); if (fine) for (let k = 1; k < 5; k++) a.bar([-0.32, k * 0.29, -2.2 + k * 0.125], [0.32, k * 0.29, -2.2 + k * 0.125], 0.025, STEEL);
    },
    climb(g, e, a) { const R = [[1.6, 0], [1.35, 1.1], [0.7, 1.75], [0.05, 1.95]]; for (let k = 0; k < 6; k++) { const t = k * TAU / 6, u = t + TAU / 6, m = BRIGHT[k % 4], at = (i, q) => [R[i][0] * Math.sin(q), R[i][1], R[i][0] * Math.cos(q)]; for (let i = 0; i < 3; i++) { a.bar(at(i, t), at(i + 1, t), 0.035, m); if (i) a.bar(at(i, t), at(i, u), 0.03, m); } } },
    hoop(g, e, a) { a.cyl(0, 0, 0, 0.09, 0.08, 3.1, 6, IRONWORK, false); a.bar([0, 3.05, 0], [0, 3.2, 0.85], 0.07, IRONWORK); a.box(0, 3.4, 0.9, 0.9, 0.55, 0.04, WHITE, 'frbltu'); a.box(0, 3.25, 0.95, 0.3, 0.22, 0.012, BRIGHT[0], 'frltu'); let p = null; for (let k = 0; k <= 8; k++) { const t = k * TAU / 8, q = [0.24 * Math.sin(t), 3.03, 1.2 - 0.24 * Math.cos(t)]; if (p) a.bar(p, q, 0.02, BRIGHT[0]); p = q; } },
    // ---- pavements and Lantern Square (bright.js)
    hydrant(g, e, a, fine) { const m = BRIGHT[0], n = fine ? 7 : 5; a.cyl(0, 0, 0, 0.17, 0.17, 0.08, n, m); a.cyl(0, 0.06, 0, 0.11, 0.11, 0.55, n, m); a.cyl(0, 0.6, 0, 0.14, 0.03, 0.16, n, m); a.box(0, 0.42, 0, 0.19, 0.055, 0.055, STEEL, 'frbltu'); a.box(0, 0.42, 0.1, 0.07, 0.07, 0.08, STEEL, 'frltu'); },
    postbox(g, e, a, fine) { const m = plain(0x24508c); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) a.box(u * 0.22, 0.1, v * 0.18, 0.03, 0.1, 0.03, DARK, 'frbl'); a.box(0, 0.62, 0, 0.28, 0.45, 0.24, m, 'frbltu'); a.box(0, 1.1, 0, 0.28, 0.06, 0.18, m, 'frblt'); a.box(0, 0.95, 0.245, 0.2, 0.05, 0.02, DARK, 'frltu'); if (fine) a.box(0, 0.68, 0.243, 0.14, 0.09, 0.01, WHITE, 'frltu'); },
    newsstand(g, e, a, fine) {
        const m = plain(0x2c5a4a); a.box(0, 1.15, -0.45, 1.6, 1.15, 0.3, m); for (const s of [-1, 1]) a.box(s * 1.5, 1.15, 0.1, 0.1, 1.15, 0.45, m); a.box(0, 0.45, 0.25, 1.4, 0.45, 0.3, WOOD, 'frt'); a.box(0, 2.36, 0, 1.75, 0.08, 0.85, m, 'frbltu'); a.box(0, 2.24, 0.1, 1.3, 0.04, 0.3, GLOW(0xffe2b0), 'u');
        const C = [0xd6463c, 0xf0b429, 0x2f7fb5, 0xf2f1ec, 0x3f9a5a, 0xc86aa0]; for (let r = 0; r < (fine ? 3 : 1); r++) for (let k = 0; k < 7; k++) a.box(-1.2 + k * 0.4, r ? 1.05 + r * 0.42 : 0.93, r ? -0.135 : 0.25, 0.16, r ? 0.17 : 0.04, r ? 0.02 : 0.2, plain(C[(k * 5 + r * 2) % 6]), r ? 'f' : 'frt');
        a.card([-1.7, 2.02, 1.5], [1.7, 2.02, 1.5], [1.7, 2.36, 0.8], [-1.7, 2.36, 0.8], plain(0xe8e0cc)); a.box(0, 2.62, 0.82, 1.3, 0.2, 0.04, DARK, 'frblt'); a.quad([-1.25, 2.46, 0.87], [1.25, 2.46, 0.87], [1.25, 2.79, 0.87], [-1.25, 2.79, 0.87], signMat(6), signUv(6));
    },
    busstop(g, e, a, fine) {
        const glass = plain(0x9fb8c0); for (const [u, v] of [[-1.9, -0.5], [1.9, -0.5], [-1.9, 0.6], [1.9, 0.6]]) a.box(u, 1.2, v, 0.05, 1.2, 0.05, IRONWORK, 'frbl'); a.box(0, 2.44, 0.05, 2.05, 0.06, 0.75, IRONWORK, 'frbltu'); a.box(0, 2.37, 0, 1.6, 0.02, 0.2, GLOW(0xf4f4e6), 'u');
        for (const y of [0.3, 2.1]) a.box(0, y, -0.5, 1.9, 0.03, 0.03, IRONWORK, 'frbltu'); for (const u of [-1.28, -0.02]) a.card([u - 0.58, 0.36, -0.5], [u + 0.58, 0.36, -0.5], [u + 0.58, 2.05, -0.5], [u - 0.58, 2.05, -0.5], glass); for (const u of [-0.65, 0.61]) a.box(u, 1.2, -0.5, 0.025, 0.9, 0.02, IRONWORK, 'frbl');
        const n = Math.abs(Math.round(e.x + e.z)) % 8, v = n % 2 ? 0 : 0.5, uv = [[0.05, v], [0.5, v], [0.5, v + 0.5], [0.05, v + 0.5]], ad = { l: LAYER.ADS + (n >> 1), k: 1, t: 0, p: 200, c: [1, 1, 1] };
        a.box(1.25, 1.2, -0.45, 0.62, 0.95, 0.07, DARK, 'frbltu'); a.quad([0.7, 0.35, -0.375], [1.8, 0.35, -0.375], [1.8, 2.05, -0.375], [0.7, 2.05, -0.375], ad, uv); a.box(-0.65, 0.46, -0.3, 0.95, 0.03, 0.18, WOOD, 'frbltu'); for (const u of [-1.4, 0.1]) a.box(u, 0.23, -0.3, 0.03, 0.23, 0.15, IRONWORK, 'frbl');
        a.cyl(2.35, 0, 0.6, 0.05, 0.05, 2.9, 5, IRONWORK); a.box(2.35, 2.75, 0.6, 0.04, 0.3, 0.26, plain(0x1c6fb4), 'frbltu'); if (fine) for (const s of [-1, 1]) a.box(2.35 + s * 0.045, 2.75, 0.6, 0.006, 0.1, 0.16, WHITE, s > 0 ? 'r' : 'l');
    },
    // A stair head: the steps go down into the dark behind the opening (+z).
    subway(g, e, a, fine) {
        const m = plain(0x2f4f48), dark = plain(0x0c0e0e); for (const s of [-1, 1]) { a.box(s * 1.15, 0.55, 0, 0.1, 0.55, 1.9, ASH); for (const v of [-1.8, 0, 1.8]) a.box(s * 1.15, 1.7, v, 0.06, 0.62, 0.06, m, 'frbl'); a.card([s * 1.15, 1.12, 1.75], [s * 1.15, 1.12, -1.75], [s * 1.15, 2.28, -1.75], [s * 1.15, 2.28, 1.75], plain(0x8fb0aa)); }
        a.box(0, 1.15, -1.85, 1.25, 1.15, 0.08, ASH, 'frbl'); a.box(0, 1.1, -0.4, 1.05, 1.1, 0.05, dark, 'f'); a.box(0, 0.02, 1, 1.05, 0.02, 0.88, KERB, 't'); for (let k = 0; k < (fine ? 4 : 2); k++) a.box(0, 0.05, 1.5 - k * 0.42, 1.05, 0.012, 0.05, k % 2 ? DARK : WHITE, 'ft');
        a.quad([-1.4, 2.3, 2.15], [1.4, 2.3, 2.15], [1.4, 2.62, 0], [-1.4, 2.62, 0], m); a.quad([1.4, 2.3, -2.15], [-1.4, 2.3, -2.15], [-1.4, 2.62, 0], [1.4, 2.62, 0], m); a.quad([1.4, 2.3, 2.15], [-1.4, 2.3, 2.15], [-1.4, 2.3, -2.15], [1.4, 2.3, -2.15], WHITE);
        a.box(0, 2.28, 2.1, 1.3, 0.26, 0.07, plain(0x1a5a4a), 'frbltu'); a.box(0, 2.28, 2.18, 1.02, 0.045, 0.02, GLOW(0xffffff), 'frltu'); a.box(0, 2.28, 2.19, 0.2, 0.17, 0.02, GLOW(0x7af0c0), 'frltu');
        for (const s of [-1, 1]) { a.cyl(s * 1.15, 1.05, 1.95, 0.05, 0.05, 1.75, 5, m); a.cyl(s * 1.15, 2.78, 1.95, 0.08, 0.2, 0.16, 6, GLOW(0x8ff0c4), false); a.cyl(s * 1.15, 2.94, 1.95, 0.2, 0.06, 0.18, 6, GLOW(0x8ff0c4)); a.box(s * 1.15, 0.55, 1.95, 0.13, 0.55, 0.13, ASH, 'frblt'); }
    },
    clock(g, e, a, fine) { a.cyl(0, 0, 0, 0.26, 0.16, 0.7, 8, IRONWORK); a.cyl(0, 0.68, 0, 0.08, 0.06, 2.9, 6, IRONWORK, false); a.box(0, 3.98, 0, 0.5, 0.5, 0.14, IRONWORK, 'frbltu'); const p = a.P(0, 3.98, 0); for (const t of [0, Math.PI]) clockFace(g, p[0], p[1], p[2], (e.ry || 0) + t, 0.14, 0.42, fine); a.cyl(0, 4.46, 0, 0.3, 0.04, 0.3, 6, COPPER); },
    // The column of screens in the square: four pictures one above the other, a lantern on top.
    beacon(g, e, a, fine) {
        a.box(0, 0.45, 0, 2.5, 0.45, 2.5, KERB); a.box(0, 5.2, 0, 1.9, 4.4, 1.9, DARK, 'frblt'); a.box(0, 9.75, 0, 2.2, 0.18, 2.2, STEEL, 'frbltu');
        for (let q = 0; q < 4; q++) { const t = q * Math.PI / 2, s = Math.sin(t), c = Math.cos(t), W = (u, y, o) => [u * c + o * s, y, -u * s + o * c]; for (let r = 0; r < 4; r++) { const n = e.n[(q + r) % 4], v = n % 2 ? 0 : 0.5, y = 1.3 + r * 2.05; a.quad(W(-1.8, y, 1.92), W(1.8, y, 1.92), W(1.8, y + 1.8, 1.92), W(-1.8, y + 1.8, 1.92), { l: LAYER.ADS + (n >> 1), k: 1, t: 0, p: 170, c: [1, 1, 1] }, [[0, v], [1, v], [1, v + 0.5], [0, v + 0.5]]); } }
        a.cyl(0, 9.9, 0, 1.3, 1.6, 2.2, 8, GLOW(0xffd890)); a.cyl(0, 12.08, 0, 1.61, 1.85, 0.1, 8, COPPER, false); a.cyl(0, 12.18, 0, 1.85, 0.1, 1.42, 8, COPPER); a.cyl(0, 13.5, 0, 0.08, 0.03, 2, 5, STEEL); if (fine) for (let k = 0; k < 8; k++) { const t = (k + 0.5) * TAU / 8; a.box(1.5 * Math.sin(t), 11, 1.5 * Math.cos(t), 0.06, 1.15, 0.12, IRONWORK, 'frbltu', t); }
    },
    // ---- gardens
    shed(g, e, a) { const m = mat(LAYER.PLANK, [0x9a7a5a, 0x7f8f86, 0xb8a07e][Math.abs(Math.round(e.x)) % 3], 12), r = SHINGLE(0x55504a); a.box(0, 1.05, 0, 1.2, 1.05, 1, m, 'frbl'); a.quad([-1.35, 2.02, 1.2], [1.35, 2.02, 1.2], [1.35, 2.75, 0], [-1.35, 2.75, 0], r, [[0, 0], [3, 0], [3, 1.5], [0, 1.5]]); a.quad([1.35, 2.02, -1.2], [-1.35, 2.02, -1.2], [-1.35, 2.75, 0], [1.35, 2.75, 0], r, [[0, 0], [3, 0], [3, 1.5], [0, 1.5]]); for (const s of [1, -1]) g.tri(a.P(s * 1.2, 2.08, s), a.P(s * 1.2, 2.08, -s), a.P(s * 1.2, 2.72, 0), m); a.box(-0.2, 0.95, 1.02, 0.45, 0.92, 0.03, WHITE, 'frlt'); a.box(-0.2, 0.93, 1.05, 0.38, 0.86, 0.02, m, 'frlt'); },
    shrub(g, e, a, fine) { const { r } = e, p = e.x * 1.7 + e.z; if (!fine) { a.cyl(0, -0.02, 0, r * 0.85, r, r * 0.7, 5, HEDGE, false, p); a.cyl(0, r * 0.68, 0, r, r * 0.45, r * 0.6, 5, HEDGE, true, p); return; } a.cyl(0, -0.02, 0, r * 0.7, r * 0.98, r * 0.42, 9, HEDGE, false, p); a.cyl(0, r * 0.4, 0, r * 0.98, r * 0.86, r * 0.42, 9, HEDGE, false, p); a.cyl(0, r * 0.82, 0, r * 0.86, r * 0.4, r * 0.36, 9, HEDGE, true, p); },
    basin(g, e, a) { if (e.r) { const at = (k, r) => [r * Math.sin(k * TAU / 10), r * Math.cos(k * TAU / 10)], R = (i, r, y) => { const p = at(i, r); return [p[0], y, p[1]]; }; for (let k = 0; k < 10; k++) { a.quad(R(k, e.r + 0.35, 0), R(k + 1, e.r + 0.35, 0), R(k + 1, e.r + 0.3, 0.2), R(k, e.r + 0.3, 0.2), KERB); a.quad(R(k, e.r + 0.3, 0.2), R(k + 1, e.r + 0.3, 0.2), R(k + 1, e.r - 0.1, 0.2), R(k, e.r - 0.1, 0.2), KERB); a.quad(R(k + 1, e.r - 0.1, 0), R(k, e.r - 0.1, 0), R(k, e.r - 0.1, 0.2), R(k + 1, e.r - 0.1, 0.2), KERB); } } else { for (const s of [-1, 1]) { a.box(0, 0.08, s * (e.hz + 0.2), e.hx + 0.4, 0.09, 0.2, STONE, 'frblt'); a.box(s * (e.hx + 0.2), 0.08, 0, 0.2, 0.09, e.hz, STONE, 'frblt'); } for (let k = 0; k < 5; k++) { const u = (k - 2) * e.hx * 0.4; a.cyl(u, 0, 0, 0.09, 0.09, 0.1, 6, IRONWORK); a.cyl(u, 0.08, 0, 0.05, 0.02, 0.9 + 0.35 * (2 - Math.abs(k - 2)), 5, SPRAY, false); } } },
    grave(g, e, a) { const m = plain([0xb9b6ae, 0x8f9294, 0xd4d0c4][e.size]); a.box(0, 0.06, 0, 0.5, 0.08, 0.25, KERB); if (e.size === 2) { a.box(0, 0.6, 0, 0.09, 0.55, 0.07, m); a.box(0, 0.82, 0, 0.34, 0.09, 0.07, m, 'frbltu'); } else { a.box(0, 0.45, 0, 0.34, 0.38, 0.08, m); a.box(0, 0.86, 0, 0.24, 0.08, 0.08, m); } },
    // ---- sports ground, car parks
    goal(g, e, a, fine) { for (const s of [-1, 1]) { a.box(s * 2.4, 1.1, 0, 0.06, 1.1, 0.06, WHITE, 'frblt'); a.bar([s * 2.4, 2.16, 0], [s * 2.4, 0.05, -1.3], 0.03, WHITE); } a.box(0, 2.2, 0, 2.46, 0.06, 0.06, WHITE, 'frbltu'); a.bar([-2.4, 0.05, -1.3], [2.4, 0.05, -1.3], 0.03, WHITE); if (fine) for (let k = -5; k < 6; k++) a.bar([k * 0.4, 2.16, 0], [k * 0.4, 0.05, -1.3], 0.01, WHITE); },
    floodlight(g, e, a) { a.cyl(0, 0, 0, 0.24, 0.13, 13, 6, STEEL, false); a.box(0, 13.3, 0.1, 1.5, 0.7, 0.12, DARK, 'frbltu'); for (const u of [-1, -0.33, 0.33, 1]) for (const v of [-0.33, 0.33]) a.box(u, 13.3 + v, 0.24, 0.27, 0.27, 0.03, GLOW(0xfff2d8), 'f'); },
    stand(g, e, a, fine) { const n = 4; for (let k = 0; k < n; k++) { a.box(0, 0.22 + k * 0.21, -k * 0.9, e.half, 0.22 + k * 0.21, 0.45, k % 2 ? KERB : ASH, 'frbt'.concat('l')); a.box(0, 0.5 + k * 0.42, -k * 0.9 - 0.1, e.half - 0.2, 0.05, 0.18, BRIGHT[k % 2 ? 0 : 2]); } const m = fine ? 6 : 3; for (let k = 0; k <= m; k++) a.box(-e.half + 0.3 + k * (2 * e.half - 0.6) / m, 2.4, -3.2, 0.09, 2.4, 0.09, STEEL, 'frbl'); a.quad([-e.half - 0.4, 4.35, 1], [e.half + 0.4, 4.35, 1], [e.half + 0.4, 4.85, -3.6], [-e.half - 0.4, 4.85, -3.6], plain(0x3f6f66)); a.quad([e.half + 0.4, 4.35, 1], [-e.half - 0.4, 4.35, 1], [-e.half - 0.4, 4.85, -3.6], [e.half + 0.4, 4.85, -3.6], WHITE); },
    score(g, e, a) { for (const s of [-2.4, 2.4]) a.box(s, 1.6, 0, 0.12, 1.6, 0.12, STEEL, 'frbl'); a.box(0, 4, 0, 3.2, 1.05, 0.12, DARK, 'frbltu'); a.box(0, 4.6, 0.13, 2.9, 0.25, 0.02, GLOW(0xffb347), 'f'); for (const s of [-1.6, 1.6]) a.box(s, 3.75, 0.13, 0.9, 0.42, 0.02, GLOW(0xff5a3c), 'f'); },
    net(g, e, a) { for (const s of [-5.6, 5.6]) a.box(s, 0.55, 0, 0.05, 0.55, 0.05, IRONWORK, 'frblt'); a.box(0, 1, 0, 5.6, 0.04, 0.02, WHITE, 'fbtu'); a.card([-5.6, 0.05, 0], [5.6, 0.05, 0], [5.6, 0.97, 0], [-5.6, 0.97, 0], plain(0x9aa39c)); },
    garages(g, e, a) { const n = Math.max(1, Math.round(e.half / 1.6)), w = 2 * e.half / n; a.box(0, 1.35, 0, e.half, 1.35, 2.8, mat(LAYER.BRICK, 0xa8836a, 24), 'frbl'); a.box(0, 2.76, 0, e.half + 0.2, 0.1, 3, STONE, 'frbltu'); for (let k = 0; k < n; k++) { const u = -e.half + (k + 0.5) * w; a.box(u, 1.12, 2.82, w / 2 - 0.25, 1.1, 0.03, WHITE, 'frlt'); a.box(u, 1.08, 2.86, w / 2 - 0.36, 1, 0.03, mat(LAYER.LOUVRE, [0x6f8f9f, 0x8f5f4a, 0xd8d4c4][k % 3], 20), 'frlt'); } },
    topiary(g, e, a, fine) { const n = fine ? 8 : 5; a.box(0, 0.22, 0, 0.42, 0.22, 0.42, STONE); a.cyl(0, 0.42, 0, 0.45, 0.02, 1.9, n, HEDGE, false); a.cyl(0, 0.42, 0, 0.3, 0.45, 0.03, n, HEDGE, false); },
    pavilion(g, e, a, fine) { a.box(0, 0.12, 0, 2.6, 0.12, 2.6, STONE); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) a.cyl(u * 2.1, 0.22, v * 2.1, 0.15, 0.12, 2.5, 6, WHITE, false); a.box(0, 2.8, 0, 2.62, 0.12, 2.62, WHITE, 'frblu'); a.cyl(0, 2.9, 0, 3.7, 0.2, 1.5, 4, SHINGLE(0x4c6a66), true, TAU / 8); a.cyl(0, 4.35, 0, 0.12, 0, 0.7, 5, WHITE); if (fine) { a.box(0, 0.5, -1.6, 1.5, 0.05, 0.25, WOOD, 'frbltu'); for (const s of [-1.2, 1.2]) a.box(s, 0.34, -1.6, 0.06, 0.14, 0.2, STONE, 'frbl'); } },
    carousel(g, e, a, fine) {
        const gold = plain(0xe0b04a), n = 12; a.cyl(0, 0, 0, 4.4, 4.4, 0.35, n * 2, BRIGHT[0]); a.cyl(0, 0.34, 0, 4.3, 4.3, 0.03, n * 2, WOOD); a.cyl(0, 0.35, 0, 0.9, 0.9, 3.2, 8, plain(0xf6e9cf), false); a.cyl(0, 3.35, 0, 0.9, 4.6, 0.1, n, plain(0xf6e9cf), false);
        for (let k = 0; k < n; k++) { const t = k * TAU / n, u = t + TAU / n, m = k % 2 ? BRIGHT[0] : plain(0xfaf3e2), at = (r, q, y) => a.P(r * Math.sin(q), y, r * Math.cos(q)); g.tri(at(4.6, t, 3.9), at(4.6, u, 3.9), at(0, t, 5.6), m); a.quad([4.6 * Math.sin(t), 3.45, 4.6 * Math.cos(t)], [4.6 * Math.sin(u), 3.45, 4.6 * Math.cos(u)], [4.6 * Math.sin(u), 3.95, 4.6 * Math.cos(u)], [4.6 * Math.sin(t), 3.95, 4.6 * Math.cos(t)], k % 2 ? GLOW(0xffdf9a) : gold); }
        a.cyl(0, 5.45, 0, 0.2, 0, 1.1, 6, gold);
        for (let k = 0; k < 8; k++) { const t = k * TAU / 8, r = k % 2 ? 3.6 : 2.4, u = r * Math.sin(t), v = r * Math.cos(t), y = 1.15 + 0.2 * (k % 3), coat = plain([0xf2efe6, 0x6d4a36, 0xb9a58c, 0x2f2f33][k % 4]); a.cyl(u, 0.36, v, 0.035, 0.035, 3.15, 5, gold, false); a.box(u, y, v, 0.5, 0.2, 0.15, coat, 'frbltu', t); a.box(u + 0.5 * Math.cos(t), y + 0.38, v - 0.5 * Math.sin(t), 0.12, 0.3, 0.1, coat, 'frblt', t); if (fine) for (const s of [-0.36, 0.36]) a.box(u + s * Math.cos(t), y - 0.36, v - s * Math.sin(t), 0.05, 0.22, 0.1, coat, 'frbl', t); }
    }
};
// One structure of a block; far: only what is seen from a distance (monuments).
export function structure(g, e, base, fine = true, far = false) {
    const make = PIECES[e.kind];
    if (!make) return extra(g, e, base, far);
    if (!far) make(g, e, axes(g, e, base + (e.lift || 0) + CBD.walk), fine);
}
