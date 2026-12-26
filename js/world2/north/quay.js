// T-046: the quay itself: wall, paving, rails, painted lines, fenders, fences, gates, lamp masts, loose gear, and the shape of a
// container. World frame (north = -z is the sea).
import { KIND, at, tiltZ } from './geo.js';
import { SIGN, SKIN } from './paint.js';
import { PORT, RAIL, ROAD, BANDS, BLOCKS, BOX, GANTRY, GATES, FENCE, fences, THINGS, roadAt } from './plan.js';
import { STEEL, DARK, YEL, WHITE } from './cranes.js';

const Q = PORT.level, F = PORT.face, X0 = PORT.x0, X1 = PORT.x1, MID = (X0 + X1) / 2, LEN = X1 - X0, CON = 0xaaa69a;
export const SEGMENTS = 8, segment = i => [X0 + LEN * i / SEGMENTS, X0 + LEN * (i + 1) / SEGMENTS];

// Always there, one mesh: paving, walls, rails, posts of the fence.
export function base(g) {
    g.of(KIND.YARD, () => { const n = 12; for (let i = 0; i < n; i++) { const a = X0 + LEN * i / n, b = X0 + LEN * (i + 1) / n; g.quad([a, Q, PORT.back], [b, Q, PORT.back], [b, Q, F + 1.8], [a, Q, F + 1.8], 0x6f6f6c); } });
    g.of(KIND.CONCRETE, () => {
        g.box(MID, Q - 0.25, F + 0.9, LEN, 0.7, 1.8, CON, 'xXYyzZ'); g.box(MID, (Q - 9) / 2 - 0.3, F + 1.2, LEN, Q + 9, 1.6, 0x77736a, 'xXz');
        for (const [x, s] of [[X0, 1], [X1, -1]]) { g.box(x + s * 0.5, (Q - 9) / 2, (F + PORT.back) / 2 + 1, 1, Q + 9.1, PORT.back - F - 2, 0x8a867b, s > 0 ? 'xYz' : 'XYz'); g.box(x + s * 0.5, Q + 0.35, (F + PORT.back) / 2 + 1, 0.5, 0.6, PORT.back - F - 3, CON, 'xXYzZ'); }
        for (const [a, b, c, d] of fences()) if (c === d) g.box((a + b) / 2, Q + 0.12, c, b - a, 0.24, 0.3, 0x8f8b80, 'xXYzZ');
    });
    for (const z of [RAIL.sea, RAIL.land]) { for (const s of [-0.32, 0.32]) g.box(MID, Q + 0.012, z + s, LEN - 2, 0.024, 0.06, 0x3a3d40, 'Y'); g.of(KIND.STEEL, () => g.box(MID, Q + 0.03, z, LEN - 2, 0.06, 0.09, 0x8e8a84, 'YzZ')); }
    // Drains along the apron.
    for (const z of [F + 22.6 - 1.2, RAIL.land + 3.6]) g.box(MID, Q + 0.01, z, LEN - 2, 0.02, 0.35, 0x26282a, 'Y');
    for (const [a, b, c, d] of fences()) {
        const l = Math.hypot(b - a, d - c), n = Math.round(l / 3), G = 0x9aa1a5; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, z = c + (d - c) * i / n; g.beam([x, Q, z], [x, Q + FENCE.high, z], 0.08, 0.08, G, 4); g.beam([x, Q + FENCE.high, z], [x + (c === d ? 0 : a === X0 + 1 ? -0.3 : 0.3), Q + FENCE.high + 0.4, z + (c === d ? 0.3 : 0)], 0.05, 0.05, G, 3); }
        for (const [y, o] of [[0.3, 0], [FENCE.high - 0.05, 0], [FENCE.high + 0.2, 0.15], [FENCE.high + 0.4, 0.3]]) { const k = c === d ? [0, o] : [a === X0 + 1 ? -o : o, 0]; g.beam([a + k[0], Q + y, c + k[1]], [b + k[0], Q + y, d + k[1]], 0.045, 0.045, G, 3); }
    }
    // Numbers of the blocks, on posts at their corners.
    BLOCKS.forEach(([x], i) => { for (const [b, z] of [['A', BANDS.A.z - 2.4], ['B', BANDS.B.z + 3 * BOX.row + 2.2]]) { if (i > 7) continue; const px = x - 1.1; g.beam([px, Q, z], [px, Q + 3.1, z], 0.1, 0.1, 0x9aa1a5, 6); for (const r of [0, Math.PI]) g.sign(SIGN[b + (i + 1)], px, Q + 2.75, z + (r ? -0.07 : 0.07), 0.95, 0.95, r); } });
}
// Wire mesh of the fence: one sheet each, the shader draws the wire. u = metres.
export function mesh() { const p = [], i = [], n = []; for (const [a, b, c, d] of fences()) { const k = p.length / 3, l = Math.hypot(b - a, d - c); for (let q = 0; q < 4; q++) n.push(-(d - c) / l * 127, 0, (b - a) / l * 127, 0); p.push(a, Q + 0.2, c, b, Q + 0.2, d, b, Q + FENCE.high, d, a, Q + FENCE.high, c); i.push(k, k + 1, k + 2, k, k + 2, k + 3); } return { position: new Float32Array(p), normal: new Int8Array(n), index: new Uint16Array(i) }; }

// Painted lines, a hand above the paving in the depth buffer only.
export function marks(g) {
    const W = 0xe8e5da, Y = 0xe3b02e, y = Q + 0.02, flat = (a, b, c, d, col) => g.quad(a, b, c, d, col, null, [0, 1, 0]);
    const rect = (x0, x1, z0, z1, c) => flat([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c);
    // Along the quay; interrupted where a road crosses.
    const run = (z, w, c, on = 0, off = 0, x0 = X0 + 2, x1 = X1 - 2) => { const free = x => roadAt(x, z) > ROAD.half + 0.4; if (on) { for (let x = x0; x + on < x1; x += on + off) if (free(x) && free(x + on)) rect(x, x + on, z - w / 2, z + w / 2, c); return; } let a = null; for (let x = x0; x <= x1 + 0.01; x += 1) { if (free(x)) { a ??= x; if (x + 1 > x1) rect(a, x, z - w / 2, z + w / 2, c); } else if (a !== null) { if (x - a > 2) rect(a, x - 1, z - w / 2, z + w / 2, c); a = null; } } };
    run(F + 2.15, 0.22, Y); run(F + 7.1, 0.2, Y); run(F + 20.1, 0.2, Y); run(RAIL.land + 1.6, 0.2, Y); for (const z of [F + 11.4, F + 15.7]) run(z, 0.15, W, 4.4, 4.6);
    for (let x = X0 + 2; x < X1 - 3; x += 1.6) { const z = F + 6.2; flat([x, y, z + 0.45], [x + 0.3, y, z + 0.45], [x + 1.15, y, z - 0.45], [x + 0.85, y, z - 0.45], Y); }
    for (const z of [GANTRY.z - GANTRY.half, GANTRY.z + GANTRY.half]) for (const s of [-0.75, 0.75]) run(z + s, 0.12, Y);
    run(-2026.5, 0.14, W, 3, 6); run(-2001.6, 0.14, W, 3, 6);
    // Slots under the stacks, arrows, crossings.
    BLOCKS.forEach(([x0, bays]) => { for (const { z, rows } of Object.values(BANDS)) { const a = z - BOX.wide / 2 - 0.16, b = a + rows * BOX.row; for (let i = 0; i <= bays; i++) rect(x0 - 0.33 + i * BOX.bay, x0 - 0.21 + i * BOX.bay, a, b, W); for (let r = 0; r <= rows; r++) rect(x0 - 0.33, x0 - 0.21 + bays * BOX.bay, a + r * BOX.row - 0.06, a + r * BOX.row + 0.06, W); } });
    for (const [x, z, s] of [[-30, F + 13.5, 1], [70, F + 9.3, 1], [110, F + 13.5, 1], [215, F + 9.3, 1], [270, F + 17.9, -1], [390, F + 13.5, 1], [60, -2026.5 + 1.6, -1], [180, -2026.5 - 1.6, 1]]) { rect(Math.min(x, x + 2.4 * s), Math.max(x, x + 2.4 * s), z - 0.09, z + 0.09, W); const p = [x + 2.4 * s, y, z + 0.42 * s], q = [x + 4 * s, y, z], r = [x + 2.4 * s, y, z - 0.42 * s]; flat(p, q, r, r, W); }
    for (const x of [-66, 88, 218, 370]) for (let i = 0; i < 8; i++) if (roadAt(x + i, RAIL.land + 5) > 7) rect(x - 3.6 + i * 0.95, x - 3.1 + i * 0.95, RAIL.land + 4.6, RAIL.land + 7.6, W);
}

// One stretch of the quay's edge and what lies about there.
export function edge(g, i) {
    const [a, b] = segment(i), inside = x => x >= a && x < b;
    for (let x = X0 + 6; x < X1; x += 12) if (inside(x)) g.of(KIND.RUBBER, () => {      // fenders: cones behind a faced panel, chains
        g.box(x, 1.4, F + 0.02, 1.9, 3.0, 0.3, 0x1b1d1f, 'xXYyz'); if (g.near) for (const y of [2.3, 0.7]) g.cyl(x, y, F - 0.35, 0.42, 0.8, 0x24272a, 14, 'z'); g.box(x, 1.5, F - 0.85, 1.7, 2.7, 0.18, 0x33373b);
        if (g.near) { for (let k = -1; k <= 1; k++) g.box(x + k * 0.55, 1.5, F - 0.96, 0.07, 2.6, 0.05, 0x111315); g.small(() => { for (const s of [-1, 1]) g.beam([x + s * 0.8, 2.7, F - 0.8], [x + s * 1.15, 2.95, F], 0.05, 0.05, 0x6e4a33, 3); }); }
    });
    for (let x = X0 + 12; x < X1; x += 24) if (inside(x)) { g.cyl(x, Q + 0.2, F + 1.05, 0.38, 0.2, DARK, 16); g.cyl(x, Q + 0.5, F + 1.05, 0.2, 0.55, YEL, 16); g.cyl(x, Q + 0.8, F + 1.05, 0.33, 0.16, YEL, 16); }
    for (let x = X0 + 18; x < X1; x += 48) if (inside(x)) {      // ladders down into the water, hoops above the edge, a life ring
        for (const s of [-0.25, 0.25]) { g.beam([x + s, -1.4, F - 0.08], [x + s, Q + 1.0, F - 0.08], 0.07, 0.07, YEL, 5); g.beam([x + s, Q + 1.0, F - 0.08], [x + s, Q + 1.0, F + 0.7], 0.07, 0.07, YEL, 5); g.beam([x + s, Q + 1.0, F + 0.7], [x + s, Q, F + 0.7], 0.07, 0.07, YEL, 5); }
        if (g.near) g.small(() => { for (let y = -1.2; y < Q; y += 0.32) g.beam([x - 0.25, y, F - 0.08], [x + 0.25, y, F - 0.08], 0.045, 0.045, YEL, 4); });
        g.beam([x + 1.6, Q, F + 1.35], [x + 1.6, Q + 1.5, F + 1.35], 0.09, 0.09, WHITE, 6); g.box(x + 1.6, Q + 1.25, F + 1.3, 0.8, 0.85, 0.06, 0xc4492c); g.push(at(x + 1.6, Q + 1.25, F + 1.22)).ring(0.27, 0.07, 0xf0ede2, 14, 6); g.pop();
    }
    for (const p of THINGS()) if (inside(p.x)) thing(g, p);
    if (g.near) for (let k = 0; k < 9; k++) { const x = 300 + k * 2.2, z = RAIL.land + 2 + (k % 2) * 0.06; if (inside(x)) cone(g, x, z); if (inside(x - 214)) cone(g, x - 214, F + 20.9 - 14.3); }
}
const cone = (g, x, z) => { g.cyl(x, Q + 0.35, z, 0.17, 0.62, 0xe5561c, 10, 'y', 0.03, 0); g.cyl(x, Q + 0.38, z, 0.13, 0.12, 0xf0ede2, 10, 'y', 0.105, 0); g.box(x, Q + 0.03, z, 0.42, 0.05, 0.42, 0x22252a, 'xXYzZ'); };
function thing(g, { kind, x, z, w, h, d, n, c, odd }) {
    if (kind === 'hatch') for (let k = 0; k < n; k++) { const y = Q + 0.15 + k * 0.75; g.box(x, y + 0.42, z, w, 0.16, d, 0x8a4a35); if (g.near) { for (let i = -4; i <= 4; i++) g.box(x + i * 1.4, y + 0.17, z, 0.14, 0.34, d - 0.3, 0x6f3b2a, 'xXzZ'); for (const s of [-1, 1]) g.box(x, y + 0.17, z + s * (d / 2 - 0.1), w, 0.34, 0.14, 0x7a4130, 'yzZ'); } else g.box(x, y + 0.17, z, w - 0.3, 0.34, d - 0.3, 0x5c3022, 'xXzZ'); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(x + a * 5.6, y - 0.07, z + b * 4.6, 0.5, 0.16, 0.5, 0x8f7148); }
    else if (kind === 'bin') { const C = 0x3f6e58; for (const s of [-1, 1]) { g.box(x + s * (w / 2 - 0.04), Q + 0.6, z, 0.08, 0.95, d, C); g.box(x, Q + 0.6, z + s * (d / 2 - 0.04), w, 0.95, 0.08, C); } g.box(x, Q + 0.2, z, w, 0.1, d, C); for (const s of [-1, 1]) g.box(x + s * 0.8, Q + 0.07, z, 0.14, 0.14, d, DARK); if (g.near) g.small(() => { for (let k = 0; k < 7; k++) g.beam([x - 0.9, Q + 0.75, z - 0.6 + k * 0.2], [x + 1.3, Q + 1.1 + (k % 3) * 0.06, z - 0.55 + k * 0.18], 0.05, 0.05, 0x8a7a66, 4); }); }
    else if (kind === 'pallet') g.of(KIND.WOOD, () => { for (let k = 0; k < 3; k++) { for (const s of g.near ? [-0.48, -0.24, 0, 0.24, 0.48] : [0]) g.box(x, Q + 0.13 + k * 0.16, z + s, 1.2, 0.03, g.near ? 0.14 : 1.1, 0xa98a5c); for (const s of [-0.5, 0, 0.5]) g.box(x + s, Q + 0.06 + k * 0.16, z, 0.1, 0.1, 1.05, 0x8f7148); } });
    else if (kind === 'drum') { g.cyl(x, Q + 0.44, z, 0.29, 0.88, c, 16); if (g.near) for (const y of [0.3, 0.6]) g.cyl(x, Q + y, z, 0.305, 0.03, c, 16); }
    else if (kind === 'barrier') g.of(KIND.CONCRETE, () => { const C = 0xc9c5b8; g.push(at(x, Q, z, Math.PI / 2)).slab([[-0.28, 0], [0.28, 0], [0.28, 0.12], [0.12, 0.38], [0.08, 0.85], [-0.08, 0.85], [-0.12, 0.38], [-0.28, 0.12]], w, C); g.pop(); if (odd) for (const s of [-1, 1]) g.box(x, Q + 0.64, z + s * 0.1, w - 0.1, 0.3, 0.05, 0xc4492c, s > 0 ? 'xXYyZ' : 'xXYyz'); });
    else if (kind === 'spreader') { g.box(x, Q + 0.75, z, 4.6, 0.5, 1.9, YEL); g.box(x, Q + 0.4, z, 12, 0.34, 0.5, YEL); for (const a of [-1, 1]) g.box(x + a * 5.95, Q + 0.3, z, 0.35, 0.6, 2.44, YEL); }
}

export function gate(g, { id, x, z }) {
    const main = id === 'main', H = 6.6, white = 0xe4e2da, blue = 0x17384c, facing = r => Math.PI * r;
    g.push(at(x, Q, z));
    // Canopy over the road on four columns; the road between them is free over its whole width.
    g.of(KIND.CONCRETE, () => { for (const s of [-1, 1]) g.box(s * 8.2, 0.09, 0, 1.3, 0.18, 11, 0xb7b3a7, 'xXYzZ'); });
    for (const s of [-1, 1]) for (const d of [-3.4, 3.4]) { g.of(KIND.CLEAN, () => g.box(s * 8.2, H / 2, d, 0.42, H, 0.42, white, 'xXzZ')); g.box(s * 8.2, 0.7, d, 0.5, 1.1, 0.5, YEL, 'xXYzZ'); g.box(s * 8.2, 0.7, d, 0.52, 0.28, 0.52, DARK, 'xXzZ'); }
    g.of(KIND.CLEAN, () => { g.box(0, H + 0.6, 0, 19.4, 1.2, 9.4, blue); g.box(0, H + 1.22, 0, 19.6, 0.08, 9.6, white); g.box(0, H - 0.02, 0, 18.6, 0.06, 8.6, 0xcfccc2, 'y'); });
    for (const r of [0, 1]) { const s = r ? -1 : 1; if (main) g.sign(SIGN.gate, 0, H + 0.62, s * 4.73, 7.6, 1.1, facing(r)); else g.sign(SIGN.port, 0, H + 0.62, s * 4.73, 10.5, 0.9, facing(r)); }
    for (const a of [-5, 0, 5]) for (const d of [-2.2, 2.2]) g.lamp(a, H - 0.08, d, 1.5, 0.08, 0.3, 0xf2f6ff, 0.4);
    // Barriers, raised.
    for (const s of [-1, 1]) { const px = s * 7.75, d = s * 1.6; g.box(px, 0.75, d, 0.4, 1.1, 0.4, 0xe0a823); const f = s > 0 ? tiltZ(0.12) : tiltZ(-0.12); g.push(at(px, 1.2, d - 0.28)).push(f); for (let k = 0; k < 8; k++) g.box(0, 0.35 + k * 0.7, 0, 0.12, 0.7, 0.05, k % 2 ? 0xf0ede2 : 0xc22a1e, 'xXYzZ'); g.pop(); g.pop(); }
    for (const [s, k] of [[-1, 'stop'], [1, 'out']]) { g.beam([s * 8.2, 0, s * -4.6], [s * 8.2, 3, s * -4.6], 0.09, 0.09, 0x9aa1a5, 6); g.sign(SIGN[k], s * 8.2, 2.7, s * -4.6 - s * 0.07, k === 'stop' ? 1.9 : 1.2, k === 'stop' ? 0.5 : 0.56, s > 0 ? Math.PI : 0); g.box(s * 8.2, 2.7, s * -4.6, k === 'stop' ? 1.96 : 1.26, 0.6, 0.05, 0x9aa1a5); }
    g.sign(SIGN.slow, 8.2, 2.5, 5.2, 0.8, 0.43); g.beam([8.2, 0, 5.12], [8.2, 2.75, 5.12], 0.08, 0.08, 0x9aa1a5, 6);
    if (main) {      // the gatehouse
        g.push(at(-14.45, 0, 0)); const w = 10.1, d = 6.8, h = 3.6; g.of(KIND.CONCRETE, () => g.box(0, 0.2, 0, w + 0.1, 0.4, d + 0.1, 0x8f8b80, 'xXYzZ')); g.of(KIND.RIB, () => g.box(0, h / 2 + 0.2, 0, w, h - 0.4, d, 0xcfd3cf, 'xXzZ')); g.of(KIND.CLEAN, () => { g.box(0, h + 0.1, 0, w + 0.8, 0.35, d + 0.8, blue); g.box(0, h + 0.29, 0, w + 0.5, 0.04, d + 0.5, 0x8d9294, 'Y'); });
        for (const s of [-1, 1]) for (const a of [-3.4, -1.1, 1.4]) { g.pane(a, 1.95, s * (d / 2 + 0.03), 1.7, 1.25, 0.06, s > 0 ? 'Z' : 'z', 235); frame(g, a, 1.95, s * (d / 2 + 0.05), 1.7, 1.25, 'z'); }
        for (const a of [-1.4, 1.4]) { g.pane(w / 2 + 0.03, 1.95, a, 0.06, 1.35, 2.2, 'X', 235); frame(g, w / 2 + 0.05, 1.95, a, 2.2, 1.35, 'x'); } g.box(w / 2 + 0.3, 1.2, -1.4, 0.55, 0.07, 1.6, 0xb9bdbd);
        g.box(3.7, 1.35, d / 2 + 0.04, 1.0, 2.2, 0.08, 0x49545c); g.box(3.7, 2.75, d / 2 + 0.5, 1.6, 0.08, 1, blue); g.lamp(3.7, 2.66, d / 2 + 0.5, 0.5, 0.06, 0.2, 0xfff0d0, 0.6);
        g.of(KIND.CLEAN, () => { for (const a of [-3, 0.6]) { g.box(a, h + 0.75, -0.6, 1.5, 0.9, 1.0, 0xc9ccca); g.cyl(a, h + 1.22, -0.6, 0.36, 0.05, 0x3b4146, 14); } }); g.beam([4.3, h, -2.6], [4.3, h + 4.4, -2.6], 0.1, 0.1, 0x9aa1a5, 6); for (const [k, y] of [[0.9, 3.6], [0.6, 2.9]]) g.beam([4.3 - k, h + y, -2.6], [4.3 + k, h + y, -2.6], 0.05, 0.05, 0x9aa1a5, 3);
        g.pop();
    } else { g.push(at(10.5, 0, 0)); g.of(KIND.CLEAN, () => { g.box(0, 0.65, 0, 2.6, 1.3, 3.2, 0xcfd3cf); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 1.24, 1.95, b * 1.54, 0.12, 1.4, 0.12, white); g.box(0, 2.72, 0, 3.1, 0.24, 3.7, blue); }); g.pane(0, 1.95, 0, 2.44, 1.3, 3.04, 'xXzZ', 235); g.pop(); }
    g.pop();
}
function frame(g, x, y, z, w, h, axis) { if (!g.near) return; g.of(KIND.CLEAN, () => g.small(() => { const c = 0x5b6469, b = (a, k, l, m) => axis === 'z' ? g.box(x + a, y + k, z, l, m, 0.07, c) : g.box(x, y + k, z + a, 0.07, m, l, c); for (const s of [-1, 1]) { b(s * w / 2, 0, 0.07, h + 0.07); b(0, s * h / 2, w, 0.07); } b(0, 0, 0.05, h); })); }

// Lamp mast, drawn as instances: its foot at the origin.
export function mast(g) {
    g.of(KIND.CONCRETE, () => g.cyl(0, 0.5, 0, 0.9, 1, 0x9b978c, 12)); g.cyl(0, 17, 0, 0.27, 32, 0x9aa1a5, 10, 'y', 0.17, 0); g.box(0.3, 1.9, 0, 0.12, 0.9, 0.3, 0x5c646b); g.cyl(0, 33, 0, 1.7, 0.25, STEEL, 16); g.cyl(0, 33.5, 0, 0.25, 0.9, STEEL, 8);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.push(at(Math.cos(a) * 1.8, 32.7, Math.sin(a) * 1.8, -a)).box(0, 0, 0, 0.55, 0.35, 0.55, DARK); g.lamp(0.05, -0.2, 0, 0.46, 0.07, 0.46, 0xffe2b0, 0); g.pop(); }
}

// The container: 0 the bare box, 1 with frame, castings, lock rods. u v = place in one row of the sheet.
export function container(detail) {
    const p = [], n = [], u = [], idx = [], L = BOX.len, H = BOX.high, D = BOX.wide, i = detail ? 0.05 : 0, X = L / 2 - i, Y = H - i * 0.5, Z = D / 2 - i;
    const quad = (a, b, c, d, N, x0, x1, y0 = 0.012, y1 = 0.988) => { const k = p.length / 3; p.push(...a, ...b, ...c, ...d); for (let j = 0; j < 4; j++) n.push(N[0] * 127, N[1] * 127, N[2] * 127, 0); u.push(x0 / 2048, y1, x1 / 2048, y1, x1 / 2048, y0, x0 / 2048, y0); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }, S = SKIN;
    quad([-X, 0, Z], [X, 0, Z], [X, Y, Z], [-X, Y, Z], [0, 0, 1], ...S.side); quad([X, 0, -Z], [-X, 0, -Z], [-X, Y, -Z], [X, Y, -Z], [0, 0, -1], ...S.side);
    quad([X, 0, Z], [X, 0, -Z], [X, Y, -Z], [X, Y, Z], [1, 0, 0], ...S.door); quad([-X, 0, -Z], [-X, 0, Z], [-X, Y, Z], [-X, Y, -Z], [-1, 0, 0], ...S.end); quad([-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z], [0, 1, 0], ...S.roof);
    const bulk = idx.length;
    if (detail) {
        const box = (x, y, z, w, h, d, skin, faces) => { const a = x - w / 2, A = x + w / 2, b = y - h / 2, B = y + h / 2, e = z - d / 2, E = z + d / 2, t = [skin, skin, 0.46, 0.46]; for (const f of faces) switch (f) { case 'X': quad([A, b, E], [A, b, e], [A, B, e], [A, B, E], [1, 0, 0], ...t); break; case 'x': quad([a, b, e], [a, b, E], [a, B, E], [a, B, e], [-1, 0, 0], ...t); break; case 'Y': quad([a, B, E], [A, B, E], [A, B, e], [a, B, e], [0, 1, 0], ...t); break; case 'y': quad([a, b, e], [A, b, e], [A, b, E], [a, b, E], [0, -1, 0], ...t); break; case 'Z': quad([a, b, E], [A, b, E], [A, B, E], [a, B, E], [0, 0, 1], ...t); break; case 'z': quad([A, b, e], [a, b, e], [a, B, e], [A, B, e], [0, 0, -1], ...t); } };
        const PAINT = 1150, BARE = 1215.5, x = L / 2, z = D / 2, out = s => s > 0 ? 'X' : 'x', oz = s => s > 0 ? 'Z' : 'z';
        for (const s of [-1, 1]) {
            for (const t of [-1, 1]) { box(s * (x - 0.06), H / 2, t * (z - 0.06), 0.12, H, 0.12, PAINT, 'xXzZ'); for (const y of [0.06, H - 0.06]) box(s * (x - 0.085), y, t * (z - 0.075), 0.19, 0.13, 0.17, BARE, out(s) + oz(t) + (y > 1 ? 'Y' : '')); }
            box(0, 0.07, s * (z - 0.03), L - 0.3, 0.14, 0.06, PAINT, 'Y' + oz(s)); box(0, H - 0.05, s * (z - 0.03), L - 0.3, 0.1, 0.06, PAINT, 'Yy' + oz(s)); box(s * (x - 0.03), 0.08, 0, 0.06, 0.16, D - 0.3, PAINT, 'Y' + out(s)); box(s * (x - 0.03), H - 0.05, 0, 0.06, 0.1, D - 0.3, PAINT, 'Yy' + out(s));
        }
        for (const dz of [-0.82, -0.36, 0.36, 0.82]) { box(x - 0.01, H / 2, dz, 0.035, H - 0.16, 0.035, PAINT, 'XzZ'); for (const y of [0.35, H / 2, H - 0.35]) box(x - 0.01, y, dz, 0.05, 0.07, 0.11, BARE, 'XYzZ'); } for (const dz of [-0.36, 0.36]) box(x + 0.005, 1.15, dz + 0.16, 0.03, 0.04, 0.4, BARE, 'XYyzZ');
    }
    return { position: new Float32Array(p), normal: new Int8Array(n), skin: new Float32Array(u), index: new Uint16Array(idx), bulk };
}
