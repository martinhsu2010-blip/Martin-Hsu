// T-035-1: mesh builder of the bay city: downtown's 32-byte vertices with lofts, tubes and polygons added.
import { Geo, lin } from '../cbd/geometry.js';
import { L, FRAME } from './material.js';
export { lin };

const TAU = Math.PI * 2;
export const tile = (l, hex, p = 24, s = 1) => ({ l, k: 0, t: 0, p, c: typeof hex === 'number' ? lin(hex, s) : hex });
export const light = (hex, power = 40, group = 0) => ({ l: 0, k: 4, t: group, p: Math.min(255, power), c: typeof hex === 'number' ? lin(hex) : hex });
// A lit hall behind glass: bright at its floor, with mullions and storeys (a flat white box otherwise).
export const hall = (hex, power = 40, group = 0) => ({ ...light(hex, power, group), l: 1 });
export const shine = (hex, p = 90) => ({ l: 0, k: 8, t: 0, p, c: typeof hex === 'number' ? lin(hex) : hex });
export const facade = (style, glass, frame, seed, moving = false) => ({ l: style, k: moving ? 6 : 2, t: seed, p: Math.max(0, FRAME.indexOf(frame)), c: typeof glass === 'number' ? lin(glass) : glass });
export const M = {
    white: tile(L.PLASTER, 0xf4f2ec, 30), stone: tile(L.PLASTER, 0xe4d8c2, 30), dark: tile(L.PLASTER, 0x3a4145, 30), steel: tile(L.PLASTER, 0xb4bcc0, 30), roof: tile(L.GRAVEL, 0xcfcac0, 50), quay: tile(L.STONE, 0xf0e8da, 40),
    paving: tile(L.PAVING, 0xfffaf0, 34), plaza: tile(L.PLAZA, 0xffffff, 52), grass: tile(L.GRASS, 0xffffff, 40), flowers: tile(L.FLOWERS, 0xffffff, 22), timber: tile(L.TIMBER, 0xffffff, 26), sand: tile(L.SAND, 0xffffff, 60), mosaic: tile(L.MOSAIC, 0xffffff, 20), bark: tile(L.BARK, 0xffffff, 10)
};

export class Mesh extends Geo {
    // rings: arrays of n points [x, y, z] (closed unless open), from the foot up; uv = [bays round, storeys up].
    loft(rings, m, { smooth = true, bays = 16, floor = 3.6, y0 = rings[0][0][1], open = false } = {}) {
        const n = rings[0].length, R = rings.length, S = [0], ref = rings[0], v = y => (y - y0) / floor, wrap = k => open ? Math.min(n - 1, Math.max(0, k)) : (k + n) % n;
        for (let k = 1; k <= (open ? n - 1 : n); k++) { const a = ref[k - 1], b = ref[k % n]; S.push(S[k - 1] + Math.hypot(b[0] - a[0], b[2] - a[2])); }
        const u = k => S[k] / (S.at(-1) || 1) * bays, last = open ? n - 1 : n;
        if (smooth) {
            const base = this.count;
            for (let i = 0; i < R; i++) for (let k = 0; k <= last; k++) {
                const p = rings[i][k % n], a = rings[i][wrap(k + 1)], b = rings[i][wrap(k - 1)], c = rings[Math.min(R - 1, i + 1)][k % n], d = rings[Math.max(0, i - 1)][k % n];
                const ex = a[0] - b[0], ey = a[1] - b[1], ez = a[2] - b[2], fx = c[0] - d[0], fy = c[1] - d[1], fz = c[2] - d[2];
                let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
                const l = Math.hypot(nx, ny, nz);
                if (l < 1e-9) { nx = 0; ny = 1; nz = 0; } else { nx /= l; ny /= l; nz /= l; }
                this.vertex(p, nx, ny, nz, u(k), v(p[1]), m);
            }
            for (let i = 1; i < R; i++) for (let k = 0; k < last; k++) { const a = base + (i - 1) * (last + 1) + k, b = a + last + 1; this.index(a); this.index(a + 1); this.index(b + 1); this.index(a); this.index(b + 1); this.index(b); }
            return;
        }
        for (let i = 1; i < R; i++) for (let k = 0; k < last; k++) {
            const a = rings[i - 1][k], b = rings[i - 1][(k + 1) % n], c = rings[i][(k + 1) % n], d = rings[i][k];
            this.panel(a, b, c, d, m, [[u(k), v(a[1])], [u(k + 1), v(b[1])], [u(k + 1), v(c[1])], [u(k), v(d[1])]]);
        }
    }
    // A quad that may be folded or have a side of no length: each half with its own normal.
    panel(a, b, c, d, m, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.facet(a, b, c, m, uv[0], uv[1], uv[2]); this.facet(a, c, d, m, uv[0], uv[2], uv[3]); }
    facet(a, b, c, m, p = [0, 0], q = [1, 0], r = [0, 1]) {
        const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2];
        let x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx;
        const l = Math.hypot(x, y, z), k = this.count;
        if (l < 1e-6) return;
        x /= l; y /= l; z /= l;
        this.vertex(a, x, y, z, ...p, m); this.vertex(b, x, y, z, ...q, m); this.vertex(c, x, y, z, ...r, m);
        this.index(k); this.index(k + 1); this.index(k + 2);
    }
    // Any simple polygon [x, z] with holes, flat at y (number or (x, z) -> y).
    flat(ring, y, m, holes = [], uv = null) {
        const h = typeof y === 'function' ? y : () => y, { P, T } = triangulate(ring, holes), base = this.count;
        for (const [x, z] of P) { const t = uv ? uv(x, z) : [0, 0]; this.vertex([x, h(x, z), z], 0, 1, 0, t[0], t[1], m); }
        for (const k of T) this.index(base + k);
    }
    // Wall below the edge of a polygon (outward for a ring that is counter-clockwise from above; flip for holes).
    skirt(ring, y1, y0, m, flip = false, closed = true) {
        const n = ring.length, f1 = typeof y1 === 'function' ? y1 : () => y1, f0 = typeof y0 === 'function' ? y0 : () => y0;
        for (let k = 0; k < (closed ? n : n - 1); k++) { const a = ring[k], b = ring[(k + 1) % n], A0 = [a[0], f0(...a), a[1]], B0 = [b[0], f0(...b), b[1]], A1 = [a[0], f1(...a), a[1]], B1 = [b[0], f1(...b), b[1]]; flip ? this.panel(B0, A0, A1, B1, m) : this.panel(A0, B0, B1, A1, m); }
    }
    // Plain arrays for another thread or a geometry.
    pack() { const n = this.count; return { count: n, pos: this.pos.slice(0, n * 3), nor: this.nor.slice(0, n * 4), col: this.col.slice(0, n * 4), tex: this.tex.slice(0, n * 2), mat: this.mat.slice(0, n * 4), index: n > 65535 ? this.i.slice(0, this.n) : new Uint16Array(this.i.subarray(0, this.n)) }; }
    tube(P, r, n, m, taper = r, cap = false) {
        const rings = P.map((p, i) => {
            const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = unit(Math.abs(t[1]) > 0.9 ? cross(t, [1, 0, 0]) : cross(t, [0, 1, 0])), w = cross(s, t), q = r + (taper - r) * i / (P.length - 1 || 1);
            return Array.from({ length: n }, (_, k) => { const g = -k / n * TAU, c = Math.cos(g) * q, d = Math.sin(g) * q; return [p[0] + s[0] * c + w[0] * d, p[1] + s[1] * c + w[1] * d, p[2] + s[2] * c + w[2] * d]; });
        });
        this.loft(rings, m, { bays: 1 });
        if (cap) { const e = rings.at(-1), c = P.at(-1); for (let k = 0; k < n; k++) this.facet(e[k], e[(k + 1) % n], c, m); }
    }
    beam(a, b, r, m, n = 4) { this.tube([a, b], r, n, m); }
    // Horizontal ring of slabs: section points -> a rim of thickness h that stands out by o.
    band(P, y, o, h, m, under = true) {
        const n = P.length, out = P.map((p, k) => { const a = P[(k + n - 1) % n], b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * o, p[1] + (b[0] - a[0]) / l * o]; });
        for (let k = 0; k < n; k++) {
            const j = (k + 1) % n, a = P[k], b = P[j], c = out[k], d = out[j];
            this.panel([c[0], y - h, c[1]], [d[0], y - h, d[1]], [d[0], y, d[1]], [c[0], y, c[1]], m);
            this.panel([c[0], y, c[1]], [d[0], y, d[1]], [b[0], y, b[1]], [a[0], y, a[1]], m);
            if (under) this.panel([a[0], y - h, a[1]], [b[0], y - h, b[1]], [d[0], y - h, d[1]], [c[0], y - h, c[1]], m);
        }
        return out;
    }
}
export const buffers = p => [p.pos, p.nor, p.col, p.tex, p.mat, p.index].map(a => a.buffer);
export function geometry(T, p, sphere = null) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(p.nor, 4, true)); g.setAttribute('color', new T.BufferAttribute(p.col, 4, true)); g.setAttribute('uv', new T.BufferAttribute(p.tex, 2)); g.setAttribute('aMat', new T.BufferAttribute(p.mat, 4));
    g.setIndex(new T.BufferAttribute(p.index, 1));
    if (sphere) g.boundingSphere = sphere; else g.computeBoundingSphere();
    return g;
}
export const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Ear clipping. Rings run counter-clockwise seen from above (x east, z south): positive y faces up.
export function triangulate(ring, holes = []) {
    const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - a[1] * b[0]; } return s / 2; };
    const P = area(ring) > 0 ? ring.slice().reverse() : ring.slice();
    let I = P.map((_, i) => i);
    for (const h of holes) {
        const H = area(h) > 0 ? h : h.slice().reverse(), base = P.length;
        P.push(...H);
        // Bridge from the hole's easternmost point to the nearest visible corner of the outline.
        let hi = 0; H.forEach((p, i) => { if (p[0] > H[hi][0]) hi = i; });
        const p = H[hi]; let best = -1, bd = Infinity;
        for (let k = 0; k < I.length; k++) {
            const q = P[I[k]], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (d >= bd || q[0] <= p[0]) continue;
            let clear = true;
            for (let j = 0; j < I.length && clear; j++) { const a = P[I[j]], b = P[I[(j + 1) % I.length]]; if (a !== q && b !== q && hit(p, q, a, b)) clear = false; }
            if (clear) { bd = d; best = k; }
        }
        const loop = H.map((_, i) => base + (hi + i) % H.length);
        I = [...I.slice(0, best + 1), ...loop, loop[0], ...I.slice(best)];
    }
    const T = [], X = i => P[i][0], Z = i => P[i][1], turn = (a, b, c) => (X(b) - X(a)) * (Z(c) - Z(a)) - (Z(b) - Z(a)) * (X(c) - X(a));   // < 0: left turn seen from above
    // Prefer the fattest ear: long slivers shade badly under fog and cost pixels. After a cut only its two neighbours change.
    const rate = k => {
        const n = I.length, a = I[(k + n - 1) % n], b = I[k], c = I[(k + 1) % n], q = turn(a, b, c);
        if (Math.abs(q) < 1e-9) return 1e9;
        if (q > 0) return -1;
        const x0 = Math.min(X(a), X(b), X(c)), x1 = Math.max(X(a), X(b), X(c)), z0 = Math.min(Z(a), Z(b), Z(c)), z1 = Math.max(Z(a), Z(b), Z(c));
        for (const j of I) { if (X(j) < x0 || X(j) > x1 || Z(j) < z0 || Z(j) > z1 || j === a || j === b || j === c || same(P[j], P[a]) || same(P[j], P[b]) || same(P[j], P[c])) continue; if (turn(a, b, j) <= 1e-9 && turn(b, c, j) <= 1e-9 && turn(c, a, j) <= 1e-9) return -1; }
        return -q / Math.max((X(a) - X(c)) ** 2 + (Z(a) - Z(c)) ** 2, 1e-6);
    };
    let S = I.map((_, k) => rate(k)), again = 0;
    while (I.length > 3) {
        let cut = 0;
        for (let k = 1; k < I.length; k++) if (S[k] > S[cut]) cut = k;
        if (S[cut] < 0) { if (again++ > 3) break; S = I.map((_, k) => rate(k)); if (!S.some(v => v >= 0)) break; continue; }    // a cut may free an ear farther away
        const n = I.length, a = I[(cut + n - 1) % n], b = I[cut], c = I[(cut + 1) % n];
        if (S[cut] < 1e9) T.push(a, b, c);
        I.splice(cut, 1); S.splice(cut, 1);
        const k = cut % I.length, j = (cut + I.length - 1) % I.length;
        S[k] = rate(k); S[j] = rate(j);
    }
    if (I.length === 3) T.push(...I);
    return { P, T };
}
const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
const hit = (p, q, a, b) => { const o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return o(p, q, a) * o(p, q, b) < 0 && o(a, b, p) * o(a, b, q) < 0; };
