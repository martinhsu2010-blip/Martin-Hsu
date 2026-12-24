// T-032 L3b-2: mesh builder of the old town: downtown's 32-byte vertices (../cbd/geometry.js) with facets, tubes,
// walls along a line of the plan and the tables of materials. Plain arrays, so that a worker can build and hand over.
import { Geo, lin } from '../cbd/geometry.js';
import { L, GOODS, GLYPHS } from './paint.js';
export { lin };

const TAU = Math.PI * 2, col = c => typeof c === 'number' ? lin(c) : c;
export const tile = (l, hex, p = 30) => ({ l, k: 0, t: 0, p, c: col(hex) });           // tiled by world position, p = tile in dm
export const mapped = (l, hex, glow = 0) => ({ l, k: 1, t: 0, p: glow, c: col(hex) }); // by uv
export const plain = (hex, tint = 0) => ({ l: L.PLASTER, k: 0, t: tint, p: 40, c: col(hex) });
export const light = (hex, power = 40) => ({ l: 0, k: 4, t: 0, p: Math.min(255, power), c: col(hex) });
export const shine = (hex, p = 90) => ({ l: 0, k: 8, t: 0, p, c: col(hex) });
export const stripes = (hex, tint = 0) => ({ l: 0, k: 6, t: tint, p: 0, c: col(hex) });
export const M = { stone: tile(L.ASHLAR, 0xe9dfca, 34), pale: tile(L.PLASTER, 0xefe8d8, 40), dark: tile(L.ASHLAR, 0x9d9484, 30), iron: plain(0x22282a), green: plain(0x2c4a3c), bronze: shine(0x6d8f7a, 40), gold: shine(0xd8ac4e, 120), wood: tile(L.WOOD, 0x9a6a42, 22), lamp: light(0xffd9a0, 90), glass: shine(0x5d7076, 110) };
// uv of picture n in the layer of goods (row 0 of the picture is the first row of the bytes, v = 0).
export const pic = (name, u0 = 0, v0 = 0, u1 = 1, v1 = 1) => { const n = GOODS[name], x = (n % 4) / 4, y = (n >> 2) / 4, e = 0.004, a = x + e + (0.25 - 2 * e) * u0, b = x + e + (0.25 - 2 * e) * u1, c = y + e + (0.25 - 2 * e) * (1 - v0), d = y + e + (0.25 - 2 * e) * (1 - v1); return [[a, c], [b, c], [b, d], [a, d]]; };

export class Mesh extends Geo {
    // A quad that may be folded or have a side of no length: each half with its own normal.
    panel(a, b, c, d, m, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.facet(a, b, c, m, uv[0], uv[1], uv[2]); this.facet(a, c, d, m, uv[0], uv[2], uv[3]); }
    facet(a, b, c, m, p = [0, 0], q = [1, 0], r = [0, 1]) {
        const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2];
        let x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx;
        const l = Math.hypot(x, y, z), k = this.count;
        if (l < 1e-5) return;
        x /= l; y /= l; z /= l;
        this.vertex(a, x, y, z, ...p, m); this.vertex(b, x, y, z, ...q, m); this.vertex(c, x, y, z, ...r, m);
        this.index(k); this.index(k + 1); this.index(k + 2);
    }
    // Upright wall over the side a -> b of an outline of the plan, seen from outside: b is on the left.
    wall(a, b, y0, y1, m, u = 1, v0 = 0, v1 = 1) {
        if (y1 - y0 < 1e-3 || Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3) return;
        this.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], m, [[0, v0], [u, v0], [u, v1], [0, v1]]);
    }
    // Convex outline of the plan as a level face; turned over for a ceiling.
    plate(P, y, m, under = false) { const h = typeof y === 'function' ? y : () => y, V = P.map(p => [p[0], h(p[0], p[1]), p[1]]); for (let k = 1; k < V.length - 1; k++) under ? this.facet(V[0], V[k], V[k + 1], m) : this.facet(V[0], V[k + 1], V[k], m); }
    tube(P, r, n, m) {
        const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const R = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = unit(Math.abs(t[1]) > 0.9 ? cross(t, [1, 0, 0]) : cross(t, [0, 1, 0])), w = cross(s, t); return Array.from({ length: n }, (_, k) => { const g = -k / n * TAU, c = Math.cos(g) * r, d = Math.sin(g) * r; return [p[0] + s[0] * c + w[0] * d, p[1] + s[1] * c + w[1] * d, p[2] + s[2] * c + w[2] * d]; }); });
        for (let i = 1; i < R.length; i++) for (let k = 0; k < n; k++) this.panel(R[i - 1][k], R[i - 1][(k + 1) % n], R[i][(k + 1) % n], R[i][k], m);
    }
    // Rings of one centre: [[radius, y], ...] from the foot up, n sides.
    turn(x, z, S, n, m, ph = 0) { const P = (r, y, k) => [x + r * Math.sin(ph + k / n * TAU), y, z + r * Math.cos(ph + k / n * TAU)]; for (let i = 1; i < S.length; i++) for (let k = 0; k < n; k++) this.panel(P(...S[i - 1], k), P(...S[i - 1], k + 1), P(...S[i], k + 1), P(...S[i], k), m, [[k / n * 4, i - 1], [(k + 1) / n * 4, i - 1], [(k + 1) / n * 4, i], [k / n * 4, i]]); }
    // Letters on an upright board: middle of the text, direction to the right of the reader, height, colours.
    text(s, x, y, z, r, h, board, ink = 0, max = 99) {
        const w0 = h * 0.62, w = Math.min(w0, max / s.length), m = { l: L.FONT, k: 5, t: 0, p: ink, c: col(board) }, n = s.length;
        for (let i = 0; i < n; i++) {
            const g = GLYPHS.indexOf(s[i]); if (g < 0) continue;
            const a = (i - n / 2) * w, b = a + w, u0 = (g % 8) / 8 + 0.008, u1 = (g % 8 + 1) / 8 - 0.008, v0 = ((g >> 3) + 0.95) / 5, v1 = ((g >> 3) + 0.08) / 5, P = (u, v) => [x + r[0] * u, y + v, z + r[1] * u];
            this.quad(P(a, -h / 2), P(b, -h / 2), P(b, h / 2), P(a, h / 2), m, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
        }
    }
    pack() { const n = this.count; return { count: n, pos: this.pos.slice(0, n * 3), nor: this.nor.slice(0, n * 4), col: this.col.slice(0, n * 4), tex: this.tex.slice(0, n * 2), mat: this.mat.slice(0, n * 4), index: n > 65535 ? this.i.slice(0, this.n) : new Uint16Array(this.i.subarray(0, this.n)) }; }
}
export const buffers = p => [p.pos, p.nor, p.col, p.tex, p.mat, p.index].map(a => a.buffer);
export function geometry(T, p, sphere = null) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(p.nor, 4, true)); g.setAttribute('color', new T.BufferAttribute(p.col, 4, true)); g.setAttribute('uv', new T.BufferAttribute(p.tex, 2)); g.setAttribute('aMat', new T.BufferAttribute(p.mat, 4));
    g.setIndex(new T.BufferAttribute(p.index, 1));
    if (sphere) g.boundingSphere = sphere; else g.computeBoundingSphere();
    return g;
}
