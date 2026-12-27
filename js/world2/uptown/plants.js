// T-050 stage 2: the plants of the uptown quarter. Leaves are painted cut-outs in a texture of their own (LEAVES), hung on
// stems of wood: vines with grapes on posts and wires, cypresses, olive trees, lavender, roses, wisteria, wild flowers,
// broad street trees and willows. Instances near the player; further away stand the cores that open.js builds.
import { lin } from '../oldtown/mesh.js';

const TAU = Math.PI * 2;
export const LEAVES = { VINE: 0, SPRAY: 1, FLOWER: 2, CROWN: 3, WILLOW: 4, WOOD: 5, layers: 6 };
// A part of the picture: [u0, v0, u1, v1], v = 0 at its top.
const ALL = [0, 0, 1, 1], cellOf = n => { const e = 0.008, x = n % 2 / 2, y = (n >> 1) / 2; return [x + e, y + e, x + 0.5 - e, y + 0.5 - e]; };
const PIC = { cypress: [LEAVES.SPRAY, cellOf(0)], olive: [LEAVES.SPRAY, cellOf(1)], box: [LEAVES.SPRAY, cellOf(2)], grass: [LEAVES.SPRAY, cellOf(3)], lavender: [LEAVES.FLOWER, cellOf(0)], rose: [LEAVES.FLOWER, cellOf(1)], wisteria: [LEAVES.FLOWER, cellOf(2)], poppy: [LEAVES.FLOWER, cellOf(3)], vine: [LEAVES.VINE, ALL], crown: [LEAVES.CROWN, ALL], willow: [LEAVES.WILLOW, ALL] };
const random = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- the pictures
export function* paintLeaves(size) {
    const data = new Uint8Array(size * size * 4 * LEAVES.layers), c = typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas'), k = size / 256; c.width = c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true }), rnd = random(5150), rgb = (r, v, b) => `rgb(${r | 0},${v | 0},${b | 0})`;
    const open = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, size, size); g.setTransform(k, 0, 0, k, 0, 0); };
    // Clear pixels take the colour given, or the small mip levels of a cut-out go dark.
    const take = (i, mean) => { const D = g.getImageData(0, 0, size, size).data; for (let o = 0; o < D.length; o += 4) if (D[o + 3] < 8) { const q = mean(o / 4 % size / size, Math.floor(o / 4 / size) / size); D[o] = q[0]; D[o + 1] = q[1]; D[o + 2] = q[2]; } data.set(D, i * size * size * 4); };
    const cell = (n, f) => { g.save(); g.translate(n % 2 * 128, (n >> 1) * 128); g.beginPath(); g.rect(2, 2, 124, 124); g.clip(); f(); g.restore(); }, four = M => (u, v) => M[(u >= 0.5 ? 1 : 0) + (v >= 0.5 ? 2 : 0)];
    // A leaf of a vine: five lobes, a notch at the stalk, light veins.
    const vine = (x, y, r, a, s, vein) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = s; g.beginPath(); for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + 0.35 + i / 10 * (TAU - 0.7), q = r * (i % 2 ? 1 - 0.1 * Math.abs(i - 5) / 5 : 0.66); g[i ? 'lineTo' : 'moveTo'](q * Math.cos(t), q * Math.sin(t)); } g.lineTo(0, -r * 0.2); g.fill(); g.strokeStyle = vein; g.lineWidth = r * 0.07; g.beginPath(); for (let i = 1; i < 10; i += 2) { const t = -Math.PI / 2 + 0.35 + i / 10 * (TAU - 0.7); g.moveTo(0, -r * 0.15); g.lineTo(r * 0.72 * Math.cos(t), r * 0.72 * Math.sin(t)); } g.stroke(); g.restore(); };
    const around = (x, r, f) => { for (const d of [-256, 0, 256]) if (x + d > -r && x + d < 256 + r) f(x + d); };
    // 0 the wall of leaves of a row, endless along u: shoots above, leaves from dark to light, grapes in the lower part
    open(); for (let i = 0; i < 26; i++) { const x = rnd() * 256, h = 24 + rnd() * 34, b = rnd() * 26 - 13; around(x, 30, X => { g.strokeStyle = '#7c8c3c'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(X, 84); g.quadraticCurveTo(X, 84 - h * 0.6, X + b, 84 - h); g.stroke(); for (let q = 1; q < 5; q++) { const t = q / 4; vine(X + b * t * t + (q % 2 ? 5 : -5), 84 - h * t, 9 - 1.2 * q, q * 2.1 + i, rgb(126 + q * 8, 164 + q * 7, 62), 'rgba(226,236,150,.5)'); } }); }
    const wall = (n, lo, r0) => { for (let i = 0; i < n; i++) { const v = rnd(), x = rnd() * 256, y = 62 + 142 * (0.62 * rnd() + 0.38 * rnd()), r = r0 + rnd() * 5, a = rnd() * 2 - 1, s = rgb(lo + v * 44, lo * 1.62 + v * 52, lo * 0.5 + v * 24); around(x, r, X => vine(X, y, r, a, s, `rgba(206,222,128,${0.2 + 0.3 * v})`)); } };
    wall(210, 44, 13); wall(150, 66, 12); yield;
    for (let i = 0; i < 9; i++) { const x = (i + rnd() * 0.8) * 28.4, y = 118 + rnd() * 62; around(x, 14, X => { for (let j = 0; j < 7; j++) for (let q = 0; q < Math.max(1, 5 - Math.floor(j * 0.75)); q++) { const w = Math.max(1, 5 - Math.floor(j * 0.75)), u = X + (q - (w - 1) / 2) * 4.7 + (j % 2), t = y + j * 4.4, d = (q * 7 + j * 3 + i) % 4; g.fillStyle = ['#4a2a5e', '#5c3472', '#3c2352', '#6c4080'][d]; g.beginPath(); g.arc(u, t, 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(222,206,240,.6)'; g.beginPath(); g.arc(u - 0.9, t - 1, 0.8, 0, TAU); g.fill(); } }); }
    for (let i = 0; i < 62; i++) { const v = rnd(), x = rnd() * 256, y = 60 + rnd() * 120, r = 10 + rnd() * 5, a = rnd() * 2 - 1, s = i % 23 ? rgb(108 + v * 52, 152 + v * 44, 52 + v * 26) : rgb(196, 154, 66); around(x, r, X => vine(X, y, r, a, s, 'rgba(232,240,160,.5)')); }
    take(LEAVES.VINE, () => [92, 134, 48]); yield;
    // 1 sprays: cypress, olive, box, grass
    open();
    cell(0, () => { for (let i = 0; i < 620; i++) { const t = rnd(), w = 58 * Math.sin(Math.PI * (0.12 + 0.8 * t)) + 3, x = 64 + (rnd() * 2 - 1) * w, y = 8 + t * 116, v = rnd() * (0.5 + 0.5 * i / 620); g.strokeStyle = rgb(34 + v * 62, 62 + v * 70, 36 + v * 34); g.lineWidth = 2.4 + rnd() * 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y + 6); g.quadraticCurveTo(x + (x - 64) * 0.05, y, x + (x - 64) * 0.16, y - 7 - rnd() * 6); g.stroke(); } });
    cell(1, () => { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rnd(), l = 34 + rnd() * 26, x0 = 64 + Math.cos(a) * 6, y0 = 64 + Math.sin(a) * 6; g.strokeStyle = '#7d7560'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); g.stroke(); for (let q = 1; q < 11; q++) for (const s of [1, -1]) { const v = rnd(), x = x0 + Math.cos(a) * l * q / 10, y = y0 + Math.sin(a) * l * q / 10; g.save(); g.translate(x, y); g.rotate(a + s * 0.8); g.fillStyle = q % 3 ? rgb(104 + v * 48, 124 + v * 46, 84 + v * 40) : rgb(178, 190, 160); g.beginPath(); g.ellipse(5, 0, 6.4, 1.9, 0, 0, TAU); g.fill(); g.restore(); } } });
    cell(2, () => { for (let i = 0; i < 760; i++) { const a = rnd() * TAU, r = 58 * Math.sqrt(rnd()), v = rnd() * (0.4 + 0.6 * i / 760); g.fillStyle = rgb(44 + v * 84, 84 + v * 88, 36 + v * 40); g.beginPath(); g.ellipse(64 + r * Math.cos(a), 64 + r * Math.sin(a), 4.2, 2.6, rnd() * 3.1, 0, TAU); g.fill(); } });
    const blades = (n, dry) => { for (let i = 0; i < n; i++) { const x = 64 + (rnd() * 2 - 1) * 46, h = 40 + rnd() * 72, b = (x - 64) * 0.5 + rnd() * 24 - 12, v = rnd(); g.strokeStyle = rnd() < dry ? rgb(186 + v * 40, 172 + v * 36, 96 + v * 30) : rgb(78 + v * 70, 122 + v * 62, 44 + v * 34); g.lineWidth = 1.5 + rnd() * 1.4; g.beginPath(); g.moveTo(x * 0.6 + 25.6, 127); g.quadraticCurveTo(x, 127 - h * 0.6, x + b, 127 - h); g.stroke(); } };
    cell(3, () => blades(120, 0.25)); take(LEAVES.SPRAY, four([[50, 84, 46], [128, 148, 108], [74, 122, 52], [110, 146, 62]])); yield;
    // 2 flowers: lavender, roses, wisteria, poppies and daisies in grass
    open();
    cell(0, () => { for (let i = 0; i < 64; i++) { const x = 64 + (rnd() * 2 - 1) * 24, e = 64 + (rnd() * 2 - 1) * 56, y = 14 + rnd() * 40 + Math.abs(e - 64) * 0.35; g.strokeStyle = rgb(118, 142, 96); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 127); g.quadraticCurveTo(x, 92, e, y + 20); g.stroke(); for (let q = 0; q < 9; q++) { const v = rnd(); g.fillStyle = rgb(122 + v * 56, 92 + v * 58, 184 + v * 48); g.beginPath(); g.ellipse(e + (q % 2 ? 1.9 : -1.9), y + q * 2.9, 2.6, 2.1, 0, 0, TAU); g.fill(); } } for (let i = 0; i < 90; i++) { const v = rnd(), x = 64 + (rnd() * 2 - 1) * 34; g.strokeStyle = rgb(112 + v * 40, 138 + v * 36, 96 + v * 30); g.lineWidth = 2; g.beginPath(); g.moveTo(x, 127); g.lineTo(x + (x - 64) * 0.4, 88 + rnd() * 22); g.stroke(); } });
    cell(1, () => { for (let i = 0; i < 420; i++) { const a = rnd() * TAU, r = 56 * Math.sqrt(rnd()), v = rnd(); g.fillStyle = rgb(52 + v * 58, 92 + v * 62, 44 + v * 30); g.beginPath(); g.ellipse(64 + r * Math.cos(a), 66 + r * Math.sin(a), 5.2, 3.4, rnd() * 3.1, 0, TAU); g.fill(); } for (let i = 0; i < 25; i++) { const a = i * 2.4, r = 9.6 * Math.sqrt(i), x = 64 + r * Math.cos(a), y = 62 + r * Math.sin(a), s = [['#f3c4cc', '#e48fa2', '#c85f78'], ['#fbeee4', '#f2d8c8', '#dcb49c'], ['#e4707c', '#c83e50', '#962838']][i % 3]; for (let q = 0; q < 3; q++) { g.fillStyle = s[q]; g.beginPath(); g.arc(x + (q % 2) * 0.8, y + q * 0.5, 6.6 - q * 2, 0, TAU); g.fill(); } } });
    cell(2, () => { for (let i = 0; i < 260; i++) { const v = rnd(); g.fillStyle = rgb(86 + v * 60, 130 + v * 54, 52 + v * 36); g.beginPath(); g.ellipse(4 + rnd() * 120, 4 + rnd() * 48, 7, 3, rnd() * 3.1, 0, TAU); g.fill(); } for (let i = 0; i < 15; i++) { const x = 9 + i * 7.9 + rnd() * 3, y = 34 + rnd() * 20, n = 13 + rnd() * 8 | 0; for (let j = 0; j < n; j++) for (let q = 0; q < 3; q++) { const v = rnd(), w = 6.4 * (1 - j / n) + 1; g.fillStyle = rgb(158 + v * 60, 128 + v * 66, 200 + v * 44); g.beginPath(); g.arc(x + (q - 1) * w * 0.8, y + j * 3.3, 2.3, 0, TAU); g.fill(); } } });
    cell(3, () => { blades(90, 0.4); for (let i = 0; i < 17; i++) { const x = 16 + rnd() * 96, y = 24 + rnd() * 58, q = i % 3; g.strokeStyle = '#7f9a4c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(64 + (x - 64) * 0.6, 127); g.stroke(); for (let j = 0; j < 6; j++) { g.fillStyle = ['#d8402e', '#fbf8ee', '#6f86d0'][q]; g.beginPath(); g.arc(x + 3 * Math.cos(j * 1.05), y + 2.6 * Math.sin(j * 1.05), q ? 2 : 3, 0, TAU); g.fill(); } g.fillStyle = q === 1 ? '#f0c23a' : '#3a2a30'; g.beginPath(); g.arc(x, y, 1.7, 0, TAU); g.fill(); } });
    take(LEAVES.FLOWER, four([[142, 128, 158], [98, 120, 66], [138, 142, 128], [130, 146, 80]])); yield;
    // 3 a cloud of leaves on twigs, dark within and light above
    open(); for (let i = 0; i < 900; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()), r = 118 * q * (0.82 + 0.18 * Math.sin(a * 5 + 1)), v = rnd() * (0.35 + 0.65 * i / 900), x = 128 + r * Math.cos(a), y = 128 + r * Math.sin(a), up = (1 - y / 256) * 26; g.save(); g.translate(x, y); g.rotate(rnd() * 6.3); g.fillStyle = rgb(48 + v * 76 + up, 92 + v * 74 + up, 34 + v * 38); g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(0, -6.4, 9.5, 0); g.quadraticCurveTo(0, 6.4, -9, 0); g.fill(); if (i > 500) { g.strokeStyle = 'rgba(214,230,150,.35)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-7, 0); g.lineTo(8, 0); g.stroke(); } g.restore(); } take(LEAVES.CROWN, () => [84, 130, 56]); yield;
    // 4 hanging twigs of a willow
    open(); for (let i = 0; i < 58; i++) { const x = 6 + rnd() * 244, l = 150 + rnd() * 100, b = rnd() * 22 - 11; g.strokeStyle = '#8c8a48'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + b, l / 2, x + b * 0.6, l); g.stroke(); for (let y = 2; y < l; y += 6.4) { const t = y / l, v = rnd(), s = rnd() < 0.5 ? 1 : -1; g.save(); g.translate(x + b * (2 * t * (1 - t)) + b * 0.6 * t * t, y); g.rotate(Math.PI / 2 - s * 0.5); g.fillStyle = rgb(112 + v * 62, 150 + v * 52, 58 + v * 38); g.beginPath(); g.ellipse(6, 0, 8, 2, 0, 0, TAU); g.fill(); g.restore(); } } take(LEAVES.WILLOW, () => [138, 172, 74]); yield;
    // 5 bark
    open(); g.fillStyle = '#a08a70'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 520; i++) { const v = rnd(); g.fillStyle = `rgba(${v < 0.5 ? 70 : 206},${v < 0.5 ? 56 : 188},${v < 0.5 ? 44 : 160},.32)`; g.fillRect(rnd() * 256, rnd() * 256 - 20, 2 + rnd() * 5, 16 + rnd() * 50); } take(LEAVES.WOOD, () => [160, 138, 112]);
    return data;
}

// ---- the pieces
const wood = (hex, set = 0) => ({ l: LEAVES.WOOD, k: 1, t: 10 * set, p: 0, c: lin(hex) });
const leaf = (name, set = 0, c = [1, 1, 1]) => ({ l: PIC[name][0], k: 1, t: 10 * set + 1, p: 0, c });
// A card of leaves: middle of its foot, half width along r, the way up, lit as a part of the ball round o.
function card(g, name, m, foot, r, up, o, u0 = 0, u1 = 1) {
    const q = PIC[name]?.[1] || ALL, k = g.count, U = t => q[0] + (q[2] - q[0]) * t, P = (s, t) => [foot[0] + r[0] * s + up[0] * t, foot[1] + r[1] * s + up[1] * t, foot[2] + r[2] * s + up[2] * t];
    for (const [s, t, u, v] of [[-1, 0, u0, q[3]], [1, 0, u1, q[3]], [1, 1, u1, q[1]], [-1, 1, u0, q[1]]]) { const p = P(s, t); let x = p[0] - o[0], y = p[1] - o[1] + 0.35, z = p[2] - o[2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; g.vertex(p, x, y, z, m.l === LEAVES.VINE ? u : U(u), v, m); }
    for (const i of [0, 1, 2, 0, 2, 3]) g.index(k + i);
}
// Two or three cards that cross over one foot.
const bush = (g, name, set, w, h, n, y = 0, x = 0, z = 0, turn = 0) => { for (let i = 0; i < n; i++) { const a = turn + i * Math.PI / n; card(g, name, leaf(name, set), [x, y, z], [Math.cos(a) * w, 0, Math.sin(a) * w], [0, h, 0], [x, y + h * 0.3, z]); } };
const cloud = (g, name, set, list, n = 3) => { for (const [x, y, z, r, turn] of list) for (let i = 0; i < n; i++) { const a = turn + i * Math.PI / n, c = Math.cos(a) * r, s = Math.sin(a) * r, t = (i - 1) * 0.28 * r; card(g, name, leaf(name, set), [x + s * t / r, y - r * 0.9, z - c * t / r], [c, 0, s], [-s * 0.3, r * 1.8, c * 0.3], [x * 0.5, y - r * 0.4, z * 0.5]); } };
export const PLANTS = {
    // One stock on 1.5 m of a row along x: a twisted stem, a post, two wires, leaves on both sides and over the top.
    vine(g, fine) {
        const w = wood(0x8a7058), m = leaf('vine');
        g.tube([[0, -0.15, 0], [0.07, 0.22, 0.03], [-0.03, 0.5, -0.02], [0.05, 0.8, 0]], 0.05, fine ? 4 : 3, w); if (fine) { g.box(0.72, 0.75, 0, 0.03, 0.9, 0.03, wood(0xb09a7c), 0, 'frbl'); for (const y of [0.72, 1.5]) g.box(0, y, 0, 0.78, 0.008, 0.008, wood(0x787878), 0, 'ft'); }
        for (const s of [1, -1]) for (const [x, w, t, u] of fine ? [[-0.42, 0.56, 0.16, 0], [0.42, 0.56, -0.16, 0.5]] : [[0, 0.98, 0, 0]]) card(g, 'vine', m, [x, 0.34 + 0.05 * s, 0.32 * s], [w * s, 0, w * t], [0, 1.44, -0.16 * s], [x * 0.4, 0.6, -0.35 * s], u + (s > 0 ? 0 : 0.37), u + (s > 0 ? 0 : 0.37) + w * 0.9);
        if (!fine) return;
        for (const [x, a, u] of [[-0.5, 0.9, 0.2], [0.05, -0.8, 0.55], [0.55, 1.1, 0.8]]) card(g, 'vine', m, [x, 0.42, 0], [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [0, 1.4, 0], [x, 0.7, 0], u, u + 0.5);
        card(g, 'vine', m, [0, 1.34, 0.34], [0.95, 0, 0], [0, 0.2, -0.68], [0, 0.6, 0], 0.1, 1);
    },
    // Set 1 cypress of 9 m, set 2 olive tree.
    cypress(g, fine) {
        g.turn(0, 0, [[0.2, -0.3], [0.15, 1.1]], 5, wood(0x7c6a58, 1));
        const n = fine ? 8 : 5; for (let i = 0; i < n; i++) { const t = i / n, r = (0.62 + 0.5 * Math.sin(Math.PI * (0.16 + 0.74 * t))) * (1 - 0.5 * t * t), y = 0.45 + 7.1 * t, k = i > n - 2 ? 3 : fine ? 6 : 4; for (let j = 0; j < k; j++) { const a = (j + (i % 2) / 2) / k * TAU + i * 0.3, c = Math.cos(a), s = Math.sin(a); card(g, 'cypress', leaf('cypress', 1), [c * r * 0.62, y, s * r * 0.62], [-s * r * 0.8, 0, c * r * 0.8], [c * r * 0.16, i === n - 1 ? 1.9 : 2.2, s * r * 0.16], [0, y - 0.2, 0]); } }
        g.tube([[0, -0.2, 0], [0.18, 0.5, 0.05], [-0.05, 1, -0.05], [0.2, 1.6, 0.1]], 0.17, 5, wood(0x8d8474, 2)); g.tube([[-0.05, 0.9, 0], [-0.55, 1.5, 0.15], [-0.8, 2.1, 0.1]], 0.1, 4, wood(0x8d8474, 2));
        cloud(g, 'olive', 2, [[0.4, 2.7, 0.2, 1.15, 0.2], [-0.8, 2.6, 0.3, 1, 0.9], [-0.1, 2.5, -0.8, 1, 1.5], [0, 3.4, 0, 0.95, 0.5]]);
    },
    // Set 1 lavender, 2 a rose bush, 3 clipped box, 4 grass with flowers, 5 wisteria hanging from a beam, 6 tall grass.
    shrub(g, fine) {
        for (const [x, z, a] of fine ? [[-0.34, 0.1, 0.3], [0.32, -0.08, 1.1], [0, 0.26, 2]] : [[0, 0, 0.4]]) bush(g, 'lavender', 1, 0.44, 0.78, 2, -0.04, x, z, a);
        cloud(g, 'rose', 2, fine ? [[0, 0.62, 0, 0.58, 0.3], [0.26, 0.95, 0.1, 0.4, 1.2]] : [[0, 0.7, 0, 0.62, 0.3]]);
        cloud(g, 'box', 3, [[0, 0.52, 0, 0.56, 0.2]], fine ? 5 : 3);
        bush(g, 'poppy', 4, 0.62, 0.74, fine ? 3 : 2, -0.05, 0, 0, 0.5);
        for (const [z, a] of [[0.45, 0.06], [-0.45, -0.05]]) card(g, 'wisteria', leaf('wisteria', 5), [0, -0.95, z], [0.78, 0, a], [0, 1.2, 0], [0, -0.9, 0]); card(g, 'box', leaf('box', 5), [0, 0.12, 0.8], [0.8, 0, 0], [0, 0.16, -1.6], [0, -0.6, 0]);
        bush(g, 'grass', 6, 0.55, 0.62, fine ? 3 : 2, -0.05, 0, 0, 0.1);
    },
    // A broad tree: a trunk that forks, nine clouds of leaves in two storeys.
    tree(g, fine) {
        const w = wood(0x8c7a62); g.turn(0, 0, [[0.34, -0.15], [0.21, 0.5], [0.17, 2.4], [0.13, 3.6]], fine ? 7 : 4, w);
        if (fine) for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; g.tube([[0, 2.3 + 0.2 * i, 0], [Math.cos(a) * 0.7, 3.5 + 0.1 * i, Math.sin(a) * 0.7], [Math.cos(a) * 1.5, 4.6, Math.sin(a) * 1.5]], 0.07, 3, w); }
        cloud(g, 'crown', 0, fine ? [[0, 6.7, 0, 1.65, 0.2], ...Array.from({ length: 5 }, (_, i) => { const a = i * 1.257 + 0.4; return [Math.cos(a) * 1.65, 4.7 + 0.35 * (i % 2), Math.sin(a) * 1.65, 1.45, a]; }), ...Array.from({ length: 3 }, (_, i) => { const a = i * 2.094 + 1; return [Math.cos(a) * 0.95, 6, Math.sin(a) * 0.95, 1.4, a + 0.5]; })] : [[0, 6.1, 0, 2.1, 0.2], [0.7, 4.9, 0.4, 2, 1.1]], fine ? 3 : 2);
    },
    // Both kinds in one mesh: set 1 the trees, set 2 the willows.
    treeFar(g) { for (const [k, kind] of ['tree', 'blossom'].entries()) { const n = g.count; PLANTS[kind](g, false); for (let i = n; i < g.count; i++) g.mat[i * 4 + 2] += 10 * (k + 1); } },
    // Willow: boughs that rise and curtains of twigs in two rings.
    blossom(g, fine) {
        const w = wood(0x7d6c54); g.turn(0, 0, fine ? [[0.5, -0.25], [0.33, 0.7], [0.27, 2.6], [0.14, 4.9]] : [[0.4, -0.25], [0.14, 4.9]], fine ? 7 : 4, w);
        if (fine) for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, c = Math.cos(a), s = Math.sin(a); g.tube([[0, 2.5 + 0.2 * (i % 3), 0], [c * 1.1, 4.8, s * 1.1], [c * 2.3, 5.7, s * 2.3]], 0.09, 3, w); }
        const ring = (n, r, top, l, w, ph, lean) => { for (let i = 0; i < n; i++) { const a = ph + i / n * TAU, c = Math.cos(a), s = Math.sin(a), h = l * (0.86 + 0.14 * Math.sin(i * 2.7)); card(g, 'willow', leaf('willow'), [c * (r + lean), top - h, s * (r + lean)], [-s * w, 0, c * w], [-c * lean, h, -s * lean], [0, 3.6, 0]); } };
        ring(fine ? 11 : 6, 3, 5.9, 4.7, fine ? 1.15 : 1.9, 0, 0.35); ring(fine ? 8 : 4, 1.7, 7, 3.6, fine ? 1 : 1.5, 0.3, 0.9); ring(fine ? 5 : 2, 0.35, 7.6, 2.6, 1, 0.1, 1.3);
    },
    blossomFar(g) { PLANTS.blossom(g, false); }
};
