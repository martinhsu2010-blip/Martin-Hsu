// T-032 L3a: geometry of downtown buildings, from the plan (plan.js, city.js) and the parts of the old
// kit (assets/kit/kit-near.glb, read only). Everything is a generator or a small pure function so that
// index.js can build in slices. Levels of a building: the silhouette (far.js, the whole city in one
// mesh), then per block `shell` (painted window walls inset behind real piers, cornices, roofs) with
// `detail` (entrances, signs, roof plant), and instanced kit bays in front of it near the camera.
import { CBD, LAYER, isCurtain, roofBox } from './plan.js';
import { ads, decoCrown, piers } from './signs.js';
import { homeShell, homeDetail } from './homes.js';

const HI = LAYER.WALL;
// ---- buffer builder. Material m = { l: layer, k: kind, t: tint flag, p: param, c: [r, g, b] linear }.
// Written straight into typed arrays (32 bytes a vertex), so that build() is one short slice.
export class Geo {
    constructor(n = 256) { this.count = 0; this.n = 0; this.size(n); this.i = new Uint32Array(n * 2); }
    size(n) {
        const grow = (old, a) => { if (old) a.set(old); return a; };
        this.pos = grow(this.pos, new Float32Array(n * 3)); this.nor = grow(this.nor, new Int8Array(n * 4)); this.col = grow(this.col, new Uint8Array(n * 4));
        this.tex = grow(this.tex, new Float32Array(n * 2)); this.mat = grow(this.mat, new Uint8Array(n * 4)); this.room = n;
    }
    get triangles() { return this.n / 3; }
    index(k) { if (this.n === this.i.length) { const a = new Uint32Array(this.n * 2); a.set(this.i); this.i = a; } this.i[this.n++] = k; }
    // One corner: position, unit normal, uv. No arrays are made here: garbage would lengthen the slices.
    vertex(p, nx, ny, nz, u, v, m) {
        const k = this.count++;
        if (k === this.room) this.size(k * 2);
        const { pos, nor, col, mat } = this, c = m.c, i = k * 4;
        pos[k * 3] = p[0]; pos[k * 3 + 1] = p[1]; pos[k * 3 + 2] = p[2];
        nor[i] = Math.round(nx * 127); nor[i + 1] = Math.round(ny * 127); nor[i + 2] = Math.round(nz * 127);
        col[i] = Math.round(Math.min(1, Math.max(0, c[0])) * 255); col[i + 1] = Math.round(Math.min(1, Math.max(0, c[1])) * 255); col[i + 2] = Math.round(Math.min(1, Math.max(0, c[2])) * 255); col[i + 3] = 255;
        this.tex[k * 2] = u; this.tex[k * 2 + 1] = v;
        mat[i] = m.l; mat[i + 1] = m.k || 0; mat[i + 2] = m.t || 0; mat[i + 3] = m.p ?? 24;
    }
    // Corners counter-clockwise seen from outside. A quad without area is a bug, not a zero normal.
    quad(a, b, c, d, m, uv = UNIT) {
        const ex = c[0] - a[0], ey = c[1] - a[1], ez = c[2] - a[2], fx = d[0] - b[0], fy = d[1] - b[1], fz = d[2] - b[2];
        let x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx;
        const l = Math.hypot(x, y, z), k = this.count, q = uv || UNIT;
        if (!(l > 1e-7)) throw Error('CBD quad without area');
        x /= l; y /= l; z /= l;
        this.vertex(a, x, y, z, q[0][0], q[0][1], m); this.vertex(b, x, y, z, q[1][0], q[1][1], m); this.vertex(c, x, y, z, q[2][0], q[2][1], m); this.vertex(d, x, y, z, q[3][0], q[3][1], m);
        this.index(k); this.index(k + 1); this.index(k + 2); this.index(k); this.index(k + 2); this.index(k + 3);
    }
    tri(a, b, c, m) {
        const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2];
        let x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx;
        const l = Math.hypot(x, y, z), k = this.count;
        if (!(l > 1e-7)) throw Error('CBD triangle without area');
        x /= l; y /= l; z /= l;
        this.vertex(a, x, y, z, 0, 0, m); this.vertex(b, x, y, z, 1, 0, m); this.vertex(c, x, y, z, 0.5, 1, m);
        this.index(k); this.index(k + 1); this.index(k + 2);
    }
    // Box turned by ry about y; faces: letters of the sides to draw (f +z, r +x, b -z, l -x, t, u under).
    box(cx, cy, cz, hx, hy, hz, m, ry = 0, faces = 'frblt') {
        const c = Math.cos(ry), s = Math.sin(ry), P = (x, y, z) => [cx + x * hx * c + z * hz * s, cy + y * hy, cz - x * hx * s + z * hz * c];
        if (faces.includes('f')) this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), m);
        if (faces.includes('r')) this.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), m);
        if (faces.includes('b')) this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), m);
        if (faces.includes('l')) this.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), m);
        if (faces.includes('t')) this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), m);
        if (faces.includes('u')) this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), m);
    }
    // Upright cylinder or cone frustum with n sides.
    cylinder(x, y0, z, r0, r1, h, n, m, cap = true, phase = 0) {
        const at = (k, r, y) => { const a = phase + k / n * Math.PI * 2; return [x + r * Math.sin(a), y, z + r * Math.cos(a)]; };
        for (let k = 0; k < n; k++) {
            if (r1 > 0.001) { this.quad(at(k, r0, y0), at(k + 1, r0, y0), at(k + 1, r1, y0 + h), at(k, r1, y0 + h), m); if (cap) this.tri(at(k, r1, y0 + h), at(k + 1, r1, y0 + h), [x, y0 + h, z], m); }
            else this.tri(at(k, r0, y0), at(k + 1, r0, y0), [x, y0 + h, z], m);
        }
    }
    // Convex polygon (counter-clockwise from above, i.e. the plan's order) at height y.
    deck(poly, y, m) { for (let k = 1; k < poly.length - 1; k++) this.tri([poly[0][0], y, poly[0][1]], [poly[k][0], y, poly[k][1]], [poly[k + 1][0], y, poly[k + 1][1]], m); }
    build(T, sphere = null) {
        const g = new T.BufferGeometry(), n = this.count;
        g.setAttribute('position', new T.BufferAttribute(this.pos.slice(0, n * 3), 3));
        g.setAttribute('normal', new T.BufferAttribute(this.nor.slice(0, n * 4), 4, true));
        g.setAttribute('color', new T.BufferAttribute(this.col.slice(0, n * 4), 4, true));
        g.setAttribute('uv', new T.BufferAttribute(this.tex.slice(0, n * 2), 2));
        g.setAttribute('aMat', new T.BufferAttribute(this.mat.slice(0, n * 4), 4));
        g.setIndex(new T.BufferAttribute(n > 65535 ? this.i.slice(0, this.n) : new Uint16Array(this.i.subarray(0, this.n)), 1));
        if (sphere) g.boundingSphere = sphere; else g.computeBoundingSphere();
        return g;
    }
}
const UNIT = [[0, 0], [1, 0], [1, 1], [0, 1]];
const curve = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
export const lin = (hex, s = 1) => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => Math.min(1, curve(v / 255) * s));
export const mat = (l, hex, p, extra) => ({ l, k: 0, t: 0, p, c: typeof hex === 'number' ? lin(hex) : hex, ...extra });
// Tile size (decimetres) of each repeating layer.
export const TILE = { 0: 24, 1: 36, 2: 30, 3: 30, 9: 60, 10: 24, 11: 40, 12: 10 };
export const plain = (hex, s) => mat(LAYER.STUCCO, lin(hex, s), 30);
export const STONE = plain(0xe9e2d2), DARK = plain(0x2b2f33), STEEL = plain(0x8f979d), WHITE = plain(0xf2f1ec), LOUVRE = mat(LAYER.LOUVRE, 0x9aa1a6, 10), GRAVEL = mat(LAYER.GRAVEL, 0xb9b4aa, 40);
export const GLOW = hex => ({ l: LAYER.STUCCO, k: 4, t: 0, p: 0, c: lin(hex) });

// ---- the old kit: parts with positions, normals, vertex colours and indices.
export async function loadKit() {
    const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/DRACOLoader.js')]);
    const decoder = new DRACOLoader().setDecoderPath(new URL('../../../libs/draco/', import.meta.url).href).setWorkerLimit(1), parts = {};
    try {
        const { scene } = await new GLTFLoader().setDRACOLoader(decoder).loadAsync(new URL('../../../assets/kit/kit-near.glb', import.meta.url).href);
        scene.traverse(o => {
            if (!o.isMesh) return;
            const { position, normal, color } = o.geometry.attributes, rgb = new Float32Array(position.count * 3);
            for (let i = 0; i < position.count; i++) { rgb[3 * i] = color.getX(i); rgb[3 * i + 1] = color.getY(i); rgb[3 * i + 2] = color.getZ(i); }
            parts[o.name] = { p: position.array, n: normal.array, rgb, index: o.geometry.index.array };
            o.material.dispose();
            o.geometry.dispose();
        });
        return parts;
    } finally { decoder.dispose(); }
}
// Adds a kit part at (x, y, z), turned by ry. m(r, g, b) picks the material from the part's colour.
export function part(g, parts, name, x, y, z, ry, m, uv = null, scale = 1) {
    const { p, n, rgb, index } = parts[name], c = Math.cos(ry), s = Math.sin(ry), base = g.count;
    for (let i = 0; i < p.length; i += 3) {
        const l = Math.hypot(n[i], n[i + 1], n[i + 2]), px = p[i] * scale, pz = p[i + 2] * scale;
        if (!(l > 0.5)) throw Error('CBD kit normal ' + name);
        const t = uv ? uv(p[i], p[i + 1]) : UNIT[0];
        g.vertex([x + px * c + pz * s, y + p[i + 1] * scale, z - px * s + pz * c], (n[i] * c + n[i + 2] * s) / l, n[i + 1] / l, (-n[i] * s + n[i + 2] * c) / l, t[0], t[1], m(rgb[i], rgb[i + 1], rgb[i + 2]));
    }
    for (const k of index) g.index(base + k);
}
const cream = (r, g) => r > 0.9 && g > 0.78;

// ---- instanced archetypes (near level). Kit window bays 0-5, shopfronts 0-3, balconies 0-2, and
// `bar`, the unit box of the curtain-wall grid.
export const ARCH = ['bay0', 'bay1', 'bay2', 'bay3', 'bay4', 'bay5', 'shop0', 'shop1', 'shop2', 'shop3', 'balcony0', 'balcony1', 'balcony2', 'bar'];
const FRAMES = [0x33373b, 0xe8e6de, 0x3a4e46];
export function archetype(parts, id) {
    const g = new Geo(), kind = id.slice(0, -1), v = +id.at(-1);
    if (id === 'bar') { g.box(0, 0.5, 0.5, 0.5, 0.5, 0.5, { ...plain(0xffffff), t: 1 }, 0, 'frltu'); return g; }
    if (kind === 'balcony') {
        part(g, parts, 'Balcony' + v, 0, 0, 0, 0, (r, q) => cream(r, q) ? STONE : DARK);
        return g;
    }
    const shop = kind === 'shop', name = (shop ? 'Shop' : 'Bay') + v, h = shop ? CBD.shop : CBD.floor, frame = plain(shop ? 0x2c3034 : FRAMES[v % 3]);
    // Wall: the building's own texture and colour; the kit's second colour becomes a deeper shade of it.
    const wall = { l: HI, k: 0, t: 1, p: 24, c: [1, 1, 1] }, deep = { ...wall, c: [0.62, 0.62, 0.62] };
    part(g, parts, name + 'Wall', 0, 0, 0, 0, (r, q) => cream(r, q) ? wall : deep);
    part(g, parts, name + 'Frame', 0, 0, 0, 0, () => frame);
    part(g, parts, name + 'Glass', 0, 0, 0, 0, () => ({ l: shop ? LAYER.SHOP : LAYER.WIN, k: 3, t: 0, p: 26, c: [1, 1, 1] }), (x, y) => [x / CBD.bay + 0.5, y / h]);
    // Window bars in front of the pane, as painted on the far level.
    if (shop) { g.box(0, 1.75, -0.115, 0.03, 1.55, 0.015, frame, 0, 'frl'); g.box(0, 2.72, -0.115, 1.14, 0.03, 0.015, frame, 0, 'ftu'); }
    else {
        const [w, y0, y1] = [[1, 0.8, 2.65], [1.2, 0.52, 2.8], [0.8, 0.94, 2.5]][v % 3], cy = (y0 + y1) / 2, hy = (y1 - y0) / 2 - 0.06;
        if (v % 3 !== 2) g.box(0, cy, -0.11, 0.028, hy, 0.02, frame, 0, 'frl');
        if (v % 3 === 1) g.box(0, y1 - 0.7, -0.11, w - 0.06, 0.028, 0.02, frame, 0, 'ftu');
        if (v % 3 === 2) g.box(0, cy, -0.11, w - 0.06, 0.035, 0.02, frame, 0, 'ftu');
        part(g, parts, name + 'Sill', 0, 0, 0, 0, () => STONE);
        // Lintel over the opening.
        g.box(0, y1 + 0.13, 0.02, w + 0.16, 0.12, 0.04, v < 3 ? STONE : { ...wall, c: [0.8, 0.8, 0.8] }, 0, 'frltu');
    }
    return g;
}

// Instances of the near level: bands of a few storeys on one wall run. Each instance is
// [archetype, x, y, z, ry, sx, sy, sz, colour, cell u, cell v, wall layer].
export function bands(buildings, ground) {
    const out = [];
    const band = (r, y0, y1, base) => { const b = { x: (r.a[0] + r.b[0]) / 2, y: base + (y0 + y1) / 2, z: (r.a[1] + r.b[1]) / 2, u: r.u, n: r.n, hw: r.len / 2, hy: (y1 - y0) / 2, items: [] }; out.push(b); return b; };
    for (const b of buildings) {
        if (b.type === 'house' || b.type === 'home') continue;
        const base = ground + (b.lift || 0), wall = lin(b.wall[1]), layer = b.wall[0], flat = b.use === 'apartment' || b.use === 'hotel';
        b.tiers.forEach((t, ti) => {
            const curtain = isCurtain(b, t);
            t.runs.forEach((r, k) => {
                const at = (s, off = 0) => [r.a[0] + r.u[0] * s + r.n[0] * off, r.a[1] + r.u[1] * s + r.n[1] * off];
                if (curtain) {
                    const storeys = Math.round((t.y1 - t.y0) / CBD.storey), w = r.len / r.bays, metal = lin(b.trim, 0.55), rib = lin(b.trim, b.slabs ? 1 : 0.8);
                    for (let f = 0; f < storeys; f += 6) {
                        const n = Math.min(6, storeys - f), y0 = t.y0 + f * CBD.storey, g = band(r, y0, y0 + n * CBD.storey, base);
                        if (g.y + g.hy < base + r.hidden) { out.pop(); continue; }
                        // Vertical mullions every half panel (deep fins on the bronze tower), run through the band.
                        for (let j = 0; j <= r.bays * 2; j++) {
                            const [x, z] = at(j * w / 2), main = j % 2 === 0, deep = b.fins && main ? 0.42 : main ? 0.16 : 0.09;
                            g.items.push(['bar', x, base + y0, z, r.ry, b.fins && main ? 0.12 : 0.07, n * CBD.storey, deep, b.fins && main ? rib : metal, 0, 0, 0]);
                        }
                        for (let q = 0; q < n; q++) {
                            const [x, z] = at(r.len / 2), y = base + y0 + q * CBD.storey;
                            // Transoms at both edges of the spandrel; projecting floor slabs on the residences.
                            g.items.push(['bar', x, y - 0.05, z, r.ry, r.len, b.slabs ? 0.24 : 0.1, b.slabs ? 0.9 : 0.12, b.slabs ? rib : metal, 0, 0, 0], ['bar', x, y + 0.9, z, r.ry, r.len, 0.08, 0.1, metal, 0, 0, 0]);
                            if (b.slabs) for (let j = 1; j < r.bays; j += 3) { const [bx, bz] = at((j + 0.5) * w); g.items.push(['balcony' + (k % 3), bx, y + 0.18, bz, r.ry, 1.15, 1, 0.9, null, 0, 0, 0]); }
                        }
                    }
                    return;
                }
                const glassy = b.type === 'glass', street = t.y0 === 0, foot = street ? CBD.shop : t.y0, f0 = street ? 0 : Math.round((t.y0 - CBD.shop) / CBD.floor), storeys = glassy ? 0 : Math.round((t.y1 - foot) / CBD.floor);
                if (street && b.civic) { const g = band(r, 0, CBD.shop, base); for (let j = 0; j < r.bays; j++) { const [x, z] = at(r.pier + (j + 0.5) * CBD.bay); g.items.push(['bay' + b.bay, x, base, z, r.ry, 1, CBD.shop / CBD.floor, 1, wall, r.cell + j, 200, layer]); } }
                else if (street && !r.hidden && r.bays) {
                    const g = band(r, 0, CBD.shop, base);
                    for (let j = 0; j < r.bays; j++) { const [x, z] = at(r.pier + (j + 0.5) * CBD.bay); g.items.push(['shop' + b.shop, x, base, z, r.ry, 1, 1, 1, wall, r.cell + j, 200, layer]); }
                }
                for (let f = 0; f < storeys; f += 4) {
                    const n = Math.min(4, storeys - f), y0 = foot + f * CBD.floor, g = band(r, y0, y0 + n * CBD.floor, base);
                    for (let q = 0; q < n; q++) {
                        const y = y0 + q * CBD.floor;
                        if (y + 0.5 * CBD.floor < r.hidden) continue;
                        for (let j = 0; j < r.bays; j++) {
                            const [x, z] = at(r.pier + (j + 0.5) * CBD.bay);
                            g.items.push(['bay' + b.bay, x, base + y, z, r.ry, 1, 1, 1, wall, r.cell + j, f0 + f + q, layer]);
                            if (flat && !r.hidden && (j + (b.use === 'hotel' ? 0 : f + q)) % 2 === 0) g.items.push(['balcony' + b.index % 3, x, base + y + 0.1, z, r.ry, 1.1, 1, 1, null, 0, 0, 0]);
                        }
                    }
                    if (!g.items.length) out.pop();
                }
            });
        });
    }
    return out;
}

// ---- shell: every building at every distance.
const INSET = 0.2;
export function* shell(g, buildings, ground, fine) {
    for (const b of buildings) {
        if (b.type === 'house') { houseShell(g, b, ground + b.lift); yield; continue; }
        if (b.type === 'home') { homeShell(g, b, ground + b.lift); yield; continue; }
        const base = ground + (b.lift || 0), wall = mat(b.wall[0], b.wall[1], TILE[b.wall[0]]), trim = mat(b.type === 'glass' ? LAYER.GRANITE : LAYER.STUCCO, b.trim, 30), glassy = b.type === 'glass';
        const glass = lin(b.glass || 0xffffff);
        b.tiers.forEach((t, ti) => {
            const curtain = isCurtain(b, t), top = base + t.y1, street = t.y0 === 0, next = b.tiers.find(q => q !== t && q.y0 === t.y1), cells = curtain ? Math.round((t.y1 - t.y0) / CBD.storey) : 0;
            for (const r of t.runs) {
                const P = (s, y, off) => [r.a[0] + r.u[0] * s + r.n[0] * off, base + y, r.a[1] + r.u[1] * s + r.n[1] * off];
                const face = (s0, s1, y0, y1, off, m, uv) => g.quad(P(s0, y0, off), P(s1, y0, off), P(s1, y1, off), P(s0, y1, off), m, uv);
                const ring = (y, h, out, m = trim) => { const c = P(r.len / 2, y + h / 2, out / 2 - 0.05); g.box(c[0], c[1], c[2], r.len / 2 + out, h / 2, out / 2 + 0.05, m, r.ry, 'frltu'); };
                if (curtain) {
                    const v = 20 + ti * 40;
                    face(0, r.len, t.y0, t.y1, 0, { l: LAYER.CURTAIN, k: 2, t: 0, p: Math.round(b.coat * 255), c: glass }, [[r.cell, v], [r.cell + r.bays, v], [r.cell + r.bays, v + cells], [r.cell, v + cells]]);
                    // Projecting floor slabs of the residences; the near level wraps them.
                    if (b.slabs) for (let f = 0; f < cells; f++) ring(t.y0 + f * CBD.storey + 0.02, 0.14, 0.86);
                    ring(t.y1 - 0.35, 0.7, 0.18);
                    if (t.over) ring(t.y0, 0.5, 0.18);
                    continue;
                }
                // Ground floor: shopfronts, or a blind wall in an alley.
                const inner = r.len - r.pier, m = { l: b.civic ? LAYER.WIN + b.bay % 3 : LAYER.SHOP, k: 2, t: 0, p: 26, c: wall.c };
                if (!street || !r.bays) { if (street) face(0, r.len, 0, CBD.shop, -0.02, wall); }
                else if (r.hidden) face(0, r.len, 0, CBD.shop, -0.02, wall);
                else { face(r.pier, inner, 0, CBD.shop, -INSET, m, [[r.cell, 200], [r.cell + r.bays, 200], [r.cell + r.bays, 201], [r.cell, 201]]); if (!b.civic) { const c = P(r.len / 2, 3.78, -INSET / 2 - 0.02); g.box(c[0], c[1], c[2], r.len / 2 - r.pier, 0.3, INSET / 2, wall, r.ry, 'fu'); } }
                const seg = glassy ? CBD.storey : CBD.floor, foot = street ? CBD.shop : t.y0, f0 = street ? 0 : Math.round((t.y0 - CBD.shop) / seg), floors = Math.round((t.y1 - foot) / seg);
                const blind = r.bays ? Math.min(floors, Math.max(0, Math.ceil((r.hidden - foot) / seg - 0.5))) : floors;
                if (blind) face(0, r.len, foot, foot + blind * seg, -0.02, wall);
                if (floors > blind) {
                    const y0 = foot + blind * seg, y1 = foot + floors * seg, u0 = r.cell, u1 = r.cell + r.bays, v0 = f0 + blind, v1 = f0 + floors;
                    if (glassy) face(r.pier, inner, y0, y1, -0.05, { l: LAYER.CURTAIN, k: 2, t: 0, p: Math.round(b.coat * 255), c: glass }, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
                    else face(r.pier, inner, y0, y1, -INSET, { l: LAYER.WIN + b.bay % 3, k: 2, t: 0, p: 26, c: wall.c }, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
                }
                // Piers at the ends of the run: full depth, so corners stay solid at any distance.
                for (const s of [r.pier / 2, r.len - r.pier / 2]) { const c = P(s, (t.y0 + t.y1) / 2, -INSET / 2 - 0.01); g.box(c[0], c[1], c[2], r.pier / 2, (t.y1 - t.y0) / 2, INSET / 2 + 0.03, wall, r.ry, 'frl'); }
                if (fine && street && !r.hidden) { const c = P(r.len / 2, 0.3, 0); g.box(c[0], c[1], c[2], r.len / 2 + 0.05, 0.3, 0.05, mat(LAYER.GRANITE, b.wall[1], 30, { c: lin(b.wall[1], 0.45) }), r.ry, 'ft'); }
                // String courses and the cornice.
                if (!r.hidden || r.hidden < t.y1 - 2) {
                    if (!r.hidden && street) ring(CBD.shop - 0.42, 0.42, 0.22);
                    for (let f = 3; f < floors; f += b.type === 'landmark' ? 3 : 4) if (foot + f * seg > r.hidden) ring(foot + f * seg - 0.12, 0.24, 0.12);
                    ring(t.y1 - 0.55, 0.3, 0.32); ring(t.y1 - 0.25, 0.3, 0.55);
                }
            }
            // Roof deck, parapet (outer face continues the wall) and coping.
            if (t.over) g.deck(t.poly.slice().reverse(), base + t.y0, STEEL);
            if (b.crown === 'hip' && !next) { hipRoof(g, t.rect, top + 0.05, 0.6, Math.min(4.6, (t.rect[3] - t.rect[2]) * 0.24, (t.rect[1] - t.rect[0]) * 0.24), b.roof); return; }
            g.deck(t.poly, top + (glassy ? 0.02 : 0.05), GRAVEL);
            if (next?.over) return;
            const high = parapet(b, t, curtain, next);
            for (const r of t.runs) {
                const c = [(r.a[0] + r.b[0]) / 2 - r.n[0] * 0.15, (r.a[1] + r.b[1]) / 2 - r.n[1] * 0.15];
                g.box(c[0], top + high / 2, c[1], r.len / 2, high / 2, 0.15, high > 2 ? { ...LOUVRE, c: lin(b.trim, 0.8) } : wall, r.ry, 'fb');
                g.box(c[0], top + high + 0.06, c[1], r.len / 2 + 0.08, 0.06, 0.25, trim, r.ry, 'fbtu');
            }
        });
        yield;
    }
}

// ---- detail: entrances, canopies, awnings, signs, dentils, roof plant, the landmark's turret.
export const signUv = n => { const u = (n % 2) / 2, v1 = 1 - (n >> 1 & 3) / 4, v0 = v1 - 0.25; return [[u, v0], [u + 0.5, v0], [u + 0.5, v1], [u, v1]]; };
const FASCIA = [4, 13, 6, 10, 5, 15, 11, 14];
export const signMat = (n, glow = 200) => ({ l: LAYER.SIGNS + (n >> 3), k: 1, t: 0, p: glow, c: [1, 1, 1] });
export function* detail(g, buildings, ground, parts) {
    for (const b of buildings) {
        const base = ground + (b.lift || 0), e = b.entrance;
        if (b.type === 'house') { houseDetail(g, b, base); yield; continue; }
        if (b.type === 'home') { homeDetail(g, b, base); yield; continue; }
        if (b.civic) { civic(g, b, base, parts); yield; continue; }
        const trim = plain(b.trim), awn = plain(b.awn), glassy = b.type === 'glass';
        const at = (u, off) => [e.x + e.u[0] * u + e.n[0] * off, e.z + e.u[1] * u + e.n[1] * off];
        const put = (u, y, off, hx, hy, hz, m, faces = 'frblt') => { const [x, z] = at(u, off); g.box(x, base + y, z, hx, hy, hz, m, e.ry, faces); };
        // Entrance: three steps, door, portal, canopy with a lit soffit and tie rods.
        const w = glassy ? 3 : 1.3, cw = glassy ? 4.2 : 1.9, reach = glassy ? 2.9 : 1.7;
        for (let k = 0; k < 3; k++) put(0, 0.1 + k * 0.1, 0.45 - k * 0.15, w - k * 0.12, 0.1 + k * 0.1, 0.45 - k * 0.15, STONE, 'frlt');
        if (parts && !glassy) { const [x, z] = at(0, 0.03); part(g, parts, 'Door', x, base + 0.55, z, e.ry, (r, q) => cream(r, q) ? trim : r < 0.025 ? { l: LAYER.SHOP, k: 3, t: 0, p: 40, c: [1, 1, 1] } : DARK, (px, py) => [0.5 + px * 0.2, py * 0.2]); part(g, parts, 'Portal', x, base + 0.55, z, e.ry, () => trim); }
        else for (const s of glassy ? [-1.5, 0, 1.5] : [0]) { put(s, 1.75, 0.03, 0.62, 1.2, 0.05, STEEL, 'frlt'); put(s, 1.72, 0.07, 0.52, 1.08, 0.03, { l: LAYER.SHOP, k: 3, t: 0, p: 60, c: [1, 1, 1] }, 'f'); }
        put(0, 3.62, reach / 2, cw, 0.11, reach / 2, glassy ? STEEL : awn, 'frblt');
        put(0, 3.53, reach / 2, cw - 0.03, 0.012, reach / 2 - 0.03, GLOW(0xffdfb0), 'u');
        for (const s of [-1, 1]) { const a = at(s * (cw - 0.25), reach - 0.2), c = at(s * (cw - 0.25), 0.02), d = 0.025; g.quad([a[0] - e.u[0] * d, base + 3.7, a[1] - e.u[1] * d], [a[0] + e.u[0] * d, base + 3.7, a[1] + e.u[1] * d], [c[0] + e.u[0] * d, base + 4.9, c[1] + e.u[1] * d], [c[0] - e.u[0] * d, base + 4.9, c[1] - e.u[1] * d], STEEL); }
        // Signs: over the entrance, and a lit blade on the hotel.
        const [sx, sz] = at(0, reach + 0.02), sw = glassy ? 3.4 : 1.75, sh = sw / 7, sy = 3.78 + sw / 7, S = (u, y, o = 0) => [sx + e.u[0] * u + e.n[0] * o, base + y, sz + e.u[1] * u + e.n[1] * o];
        g.quad(S(-sw, sy - sh), S(sw, sy - sh), S(sw, sy + sh), S(-sw, sy + sh), signMat(b.sign), signUv(b.sign));
        g.box(sx - e.n[0] * 0.07, base + sy, sz - e.n[1] * 0.07, sw + 0.05, sh + 0.05, 0.06, DARK, e.ry, 'frlbtu');
        const foot = b.tiers[0], last = b.tiers.findLast(t => !isCurtain(b, t) && !t.bridge);
        foot.runs.forEach(r => {
            if (r.hidden) return;
            const P = (s, off) => [r.a[0] + r.u[0] * s + r.n[0] * off, r.a[1] + r.u[1] * s + r.n[1] * off], front = r.n[0] === e.n[0] && r.n[1] === e.n[1];
            for (let j = 0; j < r.bays; j++) {
                if (front && Math.abs(j - e.bay) <= (glassy ? 1 : 0)) continue;
                const s = r.pier + (j + 0.5) * CBD.bay, [x, z] = P(s, 0);
                // Kit shades on alternate shop groups, flat fascia boards elsewhere.
                const group = (j + b.index) % 4;
                if (group < 2 && !glassy) {
                    const cloth = plain(group ? 0xf1ece0 : b.awn);
                    if (parts) part(g, parts, 'Shade' + b.shop, x, base, z, r.ry, () => cloth);
                    else { const o = 1.1, A = (u, y, q) => { const [px, pz] = P(s + u, q); return [px, base + y, pz]; }; g.quad(A(-1.39, 3.12, o), A(1.39, 3.12, o), A(1.39, 3.48, 0), A(-1.39, 3.48, 0), cloth); }
                } else if (group === 2) {
                    const n = FASCIA[(b.index * 3 + j) % 8], Q = (u, y) => { const [px, pz] = P(s + u, 0.13); return [px, base + y, pz]; }, c = P(s, 0.06);
                    g.box(c[0], base + 3.98, c[1], 1.45, 0.38, 0.055, DARK, r.ry, 'frltu');
                    g.quad(Q(-1.4, 3.63), Q(1.4, 3.63), Q(1.4, 4.33), Q(-1.4, 4.33), signMat(n, 150), signUv(n));
                }
                const c = P(s, 0.05); g.box(c[0], base + 3.72, c[1], 1.3, 0.03, 0.05, GLOW(0xffcf95), r.ry, 'fu');
            }
        });
        yield;
        if (b.blade) {
            const r = foot.runs.find(q => q.side === 1), x = r.a[0] + 1.1, z = r.b[1] + 0.9, n = b.sign, [[u0, v0], , [u1, v1]] = signUv(n);
            g.box(x, base + 17, z, 0.95, 6.2, 0.14, DARK, 0, 'frlbtu');
            for (const [o, d] of [[0.15, 1], [-0.15, -1]]) g.quad([x - 0.85 * d, base + 11, z + o], [x + 0.85 * d, base + 11, z + o], [x + 0.85 * d, base + 23, z + o], [x - 0.85 * d, base + 23, z + o], signMat(n, 255), [[u0, v1], [u0, v0], [u1, v0], [u1, v1]]);
        }
        // Dentils under the cornice; pilaster caps on the landmark.
        if (parts && !glassy) for (const r of last.runs) {
            if (r.hidden && r.hidden > last.y1 - 4) continue;
            const n = Math.floor(r.len / 0.9);
            for (let j = 0; j < n; j++) { const s = (j + 0.5) * r.len / n; g.box(r.a[0] + r.u[0] * s + r.n[0] * 0.22, base + last.y1 - 0.72, r.a[1] + r.u[1] * s + r.n[1] * 0.22, 0.16, 0.17, 0.2, trim, r.ry, 'frlu'); }
        }
        // Window air conditioners on the brick flats.
        if (parts && (b.use === 'mixed' || b.use === 'apartment') && !glassy) for (const r of foot.runs) if (!r.hidden) for (let f = 0; f < b.floors; f++) for (let j = 0; j < r.bays; j++) if ((j * 5 + f * 7 + b.index) % 6 === 0 && (b.use === 'mixed' || (j + f) % 2)) {
            const s = r.pier + (j + 0.5) * CBD.bay + 0.42, x = r.a[0] + r.u[0] * s + r.n[0] * 0.13, z = r.a[1] + r.u[1] * s + r.n[1] * 0.13;
            g.box(x, base + CBD.shop + f * CBD.floor + 1.2, z, 0.33, 0.22, 0.32, WHITE, r.ry, 'frltu');
        }
        yield;
        ads(g, b, base, true);
        if (b.deco) piers(g, b, base);
        if (b.crown === 'hip') { const [x0, x1, z0, z1] = foot.rect; g.box(x0 + (x1 - x0) * 0.3, base + b.h + 2.6, z0 + (z1 - z0) * 0.32, 0.55, 2.2, 0.45, mat(LAYER.BRICK, 0x8a5f50, 24)); }
        else if (b.crown) landmarkCrown(g, b, base, true);
        else roof(g, b, base, parts);
        yield;
    }
}

function roof(g, b, base, parts) {
    const t = b.tiers.at(-1), [x0, x1, z0, z1] = roofBox(t), y = base + t.y1 + 0.05, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, k = b.index;
    const kitMat = (r, q) => cream(r, q) ? plain(b.trim) : r > 0.6 ? plain(0x9b5a45) : STEEL;
    // Stair head, air handlers with fan rings, ducts, a tank or a mast.
    if (b.type !== 'glass') {
        const hx = cx + (k % 2 ? 1 : -1) * w * 0.22, hz = cz + d * 0.12;
        g.box(hx, y + 1.5, hz, 1.9, 1.5, 2.3, mat(b.wall[0], b.wall[1], 24)); g.box(hx, y + 3.06, hz, 2.1, 0.08, 2.5, STONE, 0, 'frbltu'); g.box(hx, y + 1.05, hz + 2.32, 0.5, 1.05, 0.03, DARK, 0, 'frlt');
        for (let j = 0; j < 2 + k % 2; j++) {
            const ax = cx - (k % 2 ? 1 : -1) * w * 0.24, az = z0 + 2.6 + j * 3.4;
            if (az > z1 - 2.5) break;
            g.box(ax, y + 0.7, az, 1.2, 0.7, 1.1, LOUVRE); g.cylinder(ax, y + 1.4, az, 0.75, 0.75, 0.22, 8, DARK);
        }
        g.box(cx, y + 0.28, cz - d * 0.2, w * 0.3, 0.28, 0.25, STEEL);
        if (b.tank || ['brick-office', 'loft', 'park-apartments', 'lane-books'].includes(b.id)) {   // timber water tank on a steel stand
            const tx = cx - w * 0.16, tz = z1 - Math.min(4, d * 0.25), wood = mat(LAYER.LOUVRE, 0x8a5f3e, 10);
            for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(tx + a * 1.15, y + 1.5, tz + c * 1.15, 0.09, 1.5, 0.09, DARK);
            g.box(tx, y + 3, tz, 1.6, 0.08, 1.6, DARK, 0, 'frbltu'); g.cylinder(tx, y + 3.08, tz, 1.55, 1.5, 2.8, 12, wood, false); g.cylinder(tx, y + 5.76, tz, 1.7, 0, 1, 12, DARK);
        } else if (parts) part(g, parts, 'Roof' + k % 6, cx, y, cz - d * 0.18, 0, kitMat);
        if (b.type === 'hotel' && parts && w > 7) part(g, parts, 'Crown2', cx, y, z0 + 4, Math.PI, kitMat, null, 0.8);
        if (b.type === 'office') mast(g, cx + w * 0.3, y, cz - d * 0.3, 7);
    } else {
        g.box(cx, y + 1.7, cz, w * 0.24, 1.7, d * 0.2, { ...LOUVRE, c: lin(b.trim, 0.9) }); g.box(cx, y + 3.45, cz, w * 0.26, 0.06, d * 0.22, STEEL, 0, 'frbltu');
        for (const [a, c] of [[-0.34, -0.3], [0.34, -0.3], [-0.34, 0.3], [0.34, 0.3]]) { g.box(cx + a * w, y + 0.9, cz + c * d, 1, 0.9, 1.2, LOUVRE); g.cylinder(cx + a * w, y + 1.8, cz + c * d, 0.7, 0.7, 0.25, 8, DARK); }
        if (b.helipad) {   // raised deck, white ring and H, edge lights
            const h = y + 6, m = plain(0x4b5358), r = Math.min(w, d) * 0.62;
            for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(cx + a * 4, y + 3, cz + c * 4, 0.25, 3, 0.25, STEEL);
            g.cylinder(cx, h, cz, r, r, 0.4, 24, m); g.cylinder(cx, h - 0.5, cz, r * 0.72, r, 0.5, 24, STEEL, false);
            const flat = (ax, az, hx, hz) => g.quad([cx + ax - hx, h + 0.44, cz + az + hz], [cx + ax + hx, h + 0.44, cz + az + hz], [cx + ax + hx, h + 0.44, cz + az - hz], [cx + ax - hx, h + 0.44, cz + az - hz], WHITE);
            flat(-1.8, 0, 0.35, 2.6); flat(1.8, 0, 0.35, 2.6); flat(0, 0, 1.45, 0.35);
            for (let q = 0; q < 24; q++) {
                const A = (i, R) => { const a = i / 24 * Math.PI * 2; return [cx + R * Math.sin(a), h + 0.44, cz + R * Math.cos(a)]; };
                g.quad(A(q, r * 0.82), A(q + 1, r * 0.82), A(q + 1, r * 0.75), A(q, r * 0.75), WHITE);
                if (q % 3 === 0) { const [lx, , lz] = A(q, r * 0.96); g.box(lx, h + 0.48, lz, 0.1, 0.08, 0.1, GLOW(q % 6 ? 0xff5040 : 0x70ff90)); }
            }
            mast(g, x0 + 2, y, z0 + 2, 16);
        } else if (parts) { part(g, parts, b.slabs ? 'Crown3' : 'Crown7', cx, y + 3.4, cz, b.front === 0 ? 0 : Math.PI, kitMat); mast(g, cx + 3, y + 3.4, cz + 1, b.slabs ? 14 : 20); }
        else mast(g, cx, y + 3.4, cz, 18);
    }
    if (b.type === 'landmark') {
        // Corner turret behind the cut: drum with windows, cornice, copper dome, lantern and spire.
        const c = b.corner, x = x0 + c * 0.86, z = z0 + c * 0.86, copper = plain(0x5fa08c), stone = mat(b.wall[0], b.wall[1], 36), trim = plain(b.trim), ph = Math.PI / 8;
        g.cylinder(x, y - 0.1, z, 4.1, 4.1, 5.6, 8, stone, false, ph); g.cylinder(x, y + 0.6, z, 4.35, 4.35, 0.3, 8, trim, true, ph); g.cylinder(x, y + 5.2, z, 4.08, 4.7, 0.5, 8, trim, true, ph);
        for (let q = 0; q < 8; q++) {
            const a = (q + 1) * Math.PI / 4, n = [Math.sin(a), Math.cos(a)], R = 4.1 * Math.cos(ph) + 0.03, px = x + n[0] * R, pz = z + n[1] * R, W = (s, h) => [px + n[1] * s, y + h, pz - n[0] * s];
            g.box(px, y + 2.95, pz, 0.85, 1.65, 0.05, trim, a, 'frltu');
            const F = (s, h) => { const v = W(s, h); return [v[0] + n[0] * 0.07, v[1], v[2] + n[1] * 0.07]; };
            g.quad(F(-0.65, 1.5), F(0.65, 1.5), F(0.65, 4.4), F(-0.65, 4.4), { l: LAYER.SHOP, k: 3, t: 0, p: 30, c: [1, 1, 1] }, [[240 + q + 0.2, 210.1], [240 + q + 0.8, 210.1], [240 + q + 0.8, 210.9], [240 + q + 0.2, 210.9]]);
        }
        const D = [[4.3, 0], [4.05, 1.5], [3.3, 2.9], [2.1, 3.9], [0.9, 4.4]];
        for (let q = 0; q < 4; q++) g.cylinder(x, y + 5.7 + D[q][1], z, D[q][0], D[q + 1][0], D[q + 1][1] - D[q][1], 16, copper, q === 3);
        g.cylinder(x, y + 10.1, z, 0.8, 0.7, 1.6, 8, trim); g.cylinder(x, y + 11.4, z, 0.95, 0, 1.5, 8, copper); g.cylinder(x, y + 12.8, z, 0.1, 0.03, 4.4, 5, STEEL);
    }
}
function mast(g, x, y, z, h) {
    g.cylinder(x, y, z, 0.16, 0.07, h, 6, STEEL);
    for (const f of [0.55, 0.75, 0.9]) { g.box(x, y + h * f, z, 0.9 * (1.3 - f), 0.03, 0.03, STEEL); g.box(x, y + h * f, z, 0.03, 0.03, 0.9 * (1.3 - f), STEEL); }
    g.box(x, y + h, z, 0.12, 0.14, 0.12, GLOW(0xff3020));
}

// ---- pitched roofs. Shingles are mapped by uv (LOUVRE rows along the eaves), 0.9 m a tile.
export const SHINGLE = (hex, s = 1) => ({ l: LAYER.LOUVRE, k: 1, t: 0, p: 0, c: lin(hex, s) });
export const slope = (g, a, b, c, d, m) => { const w = Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.9, h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / 0.9; g.quad(a, b, c, d, m, [[0, 0], [w, 0], [w, h], [0, h]]); };
export function hipRoof(g, [x0, x1, z0, z1], y, over, rise, hex) {
    const X0 = x0 - over, X1 = x1 + over, Z0 = z0 - over, Z1 = z1 + over, w = X1 - X0, d = Z1 - Z0, m = SHINGLE(hex), h = y + rise, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, e = 0.12;
    // The ridge runs along the longer side; at least half a metre of it, so no slope is degenerate.
    const long = w > d, k = Math.min(w, d) / 2, a = long ? [X0 + Math.min(k, w / 2 - 0.25), cz] : [cx, Z0 + Math.min(k, d / 2 - 0.25)], b = long ? [X1 - Math.min(k, w / 2 - 0.25), cz] : [cx, Z1 - Math.min(k, d / 2 - 0.25)];
    const A = [X0, y, Z1], B = [X1, y, Z1], C = [X1, y, Z0], D = [X0, y, Z0], P = [a[0], h, a[1]], Q = [b[0], h, b[1]], tri = (p, q, r) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.9, n = g.count; g.tri(p, q, r, m); g.tex.set([0, 0, l, 0, l / 2, Math.hypot(k, rise) / 0.9], n * 2); };
    if (long) { slope(g, A, B, Q, P, m); slope(g, C, D, P, Q, m); tri(B, C, Q); tri(D, A, P); }
    else { slope(g, B, C, P, Q, m); slope(g, D, A, Q, P, m); tri(A, B, Q); tri(C, D, P); }
    g.box(cx, y - e, cz, w / 2, e, d / 2, WHITE, 0, 'frblu');
}
// Garden house: walls, foundation, roofs. The far level uses the same faces without eaves and base.
export function houseShell(g, b, base, far = false) {
    const wall = { l: LAYER.WIN + b.bay, k: 2, t: 0, p: 26, c: lin(b.wall[1]) }, blank = mat(LAYER.STUCCO, b.wall[1], 30), foot = mat(LAYER.GRANITE, 0x8d8a84, 30), [x0, x1, z0, z1] = b.main, y = base + b.eave, top = y + b.rise, o = 0.45, m = SHINGLE(b.roof);
    b.tiers.forEach((t, ti) => { for (const r of t.runs) {
        const P = (s, h) => [r.a[0] + r.u[0] * s, base + h, r.a[1] + r.u[1] * s], y1 = ti ? t.y1 : b.eave, y0 = far ? -0.05 : 0.3;
        if (ti || !r.bays) g.quad(P(0, y0), P(r.len, y0), P(r.len, y1), P(0, y1), blank);
        else g.quad(P(0, y0), P(r.len, y0), P(r.len, y1), P(0, y1), wall, [[r.cell, far ? -0.1 : 0], [r.cell + r.bays, far ? -0.1 : 0], [r.cell + r.bays, b.floors], [r.cell, b.floors]]);
        if (!far) { const c = P(r.len / 2, -0.15); g.box(c[0], c[1], c[2], r.len / 2 + 0.06, 0.45, 0.06, foot, r.ry, 'ft'); }
    } });
    if (b.garage) { const [a, c, d, e] = b.tiers[1].rect; hipRoof(g, [a, c, d, e], base + 2.92, 0.25, 1.1, b.roof); }
    if (b.hip) return hipRoof(g, b.main, y + 0.05, o, b.rise, b.roof);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, k = b.ridge === 'x' ? (z1 - z0) / 2 : (x1 - x0) / 2, low = y - b.rise * o / k;
    if (b.ridge === 'x') {
        slope(g, [x0 - o, low, z1 + o], [x1 + o, low, z1 + o], [x1 + o, top, cz], [x0 - o, top, cz], m); slope(g, [x1 + o, low, z0 - o], [x0 - o, low, z0 - o], [x0 - o, top, cz], [x1 + o, top, cz], m);
        g.tri([x1, y, z1], [x1, y, z0], [x1, top - 0.05, cz], blank); g.tri([x0, y, z0], [x0, y, z1], [x0, top - 0.05, cz], blank);
        if (!far) for (const s of [-1, 1]) { const e = s < 0 ? x0 - o : x1 + o; for (const q of [-1, 1]) board(g, [e, low, cz + q * (k + o)], [e, top, cz], WHITE); }
    } else {
        slope(g, [x1 + o, low, z1 + o], [x1 + o, low, z0 - o], [cx, top, z0 - o], [cx, top, z1 + o], m); slope(g, [x0 - o, low, z0 - o], [x0 - o, low, z1 + o], [cx, top, z1 + o], [cx, top, z0 - o], m);
        g.tri([x0, y, z1], [x1, y, z1], [cx, top - 0.05, z1], blank); g.tri([x1, y, z0], [x0, y, z0], [cx, top - 0.05, z0], blank);
        if (!far) for (const s of [-1, 1]) { const e = s < 0 ? z0 - o : z1 + o; for (const q of [-1, 1]) board(g, [cx + q * (k + o), low, e], [cx, top, e], WHITE); }
    }
}
// Barge board under a gable edge: 0.2 m high, seen from both sides.
export function board(g, a, b, m) { const h = 0.2, A = [a[0], a[1] - h, a[2]], B = [b[0], b[1] - h, b[2]]; g.quad(A, B, b, a, m); g.quad(B, A, a, b, m); }
function houseDetail(g, b, base) {
    const e = b.entrance, r = b.tiers[0].runs.find(q => q.side === b.front), trim = plain(b.trim), at = (u, off) => [e.x + e.u[0] * u + e.n[0] * off, e.z + e.u[1] * u + e.n[1] * off];
    const put = (u, y, off, hx, hy, hz, m, faces = 'frblt') => { const [x, z] = at(u, off); g.box(x, base + y, z, hx, hy, hz, m, e.ry, faces); };
    put(0, 1.4, 0.03, 0.82, 1.15, 0.05, trim, 'frlt'); put(0, 1.32, 0.09, 0.5, 1.02, 0.02, plain(b.door), 'frlt'); put(0, 1.85, 0.115, 0.3, 0.26, 0.012, { l: LAYER.SHOP, k: 3, t: 0, p: 40, c: [1, 1, 1] }, 'f'); put(0.38, 1.25, 0.13, 0.03, 0.03, 0.03, STEEL);
    put(0, 0.15, 0.7, 1.3, 0.15, 0.7, STONE, 'frlt'); put(0, 0.075, 1.55, 0.9, 0.075, 0.16, STONE, 'frlt');
    if (b.porch) { for (const s of [-1.35, 1.35]) put(s, 1.5, 1.2, 0.07, 1.2, 0.07, trim, 'frbl'); put(0, 2.78, 0.75, 1.65, 0.09, 0.75, trim, 'frblu'); const [x, z] = at(0, 0.75), side = e.ry % Math.PI > 0.1 || e.ry % Math.PI < -0.1; hipRoof(g, side ? [x - 0.75, x + 0.75, z - 1.65, z + 1.65] : [x - 1.65, x + 1.65, z - 0.75, z + 0.75], base + 2.95, 0.12, 0.55, b.roof); }
    else put(0, 2.72, 0.35, 1, 0.05, 0.35, trim, 'frltu');
    put(0, 2.4, 0.2, 0.08, 0.1, 0.06, GLOW(0xffd9a0), 'frlu');
    // Shutters beside the street windows, sills on every storey.
    for (let j = 0; j < r.bays; j++) for (let f = 0; f < b.floors; f++) {
        if (j === e.bay && !f) continue;
        const u = (j + 0.5) * r.len / r.bays - ((e.x - r.a[0]) * r.u[0] + (e.z - r.a[1]) * r.u[1]), w = [1, 1.2, 0.8][b.bay] * r.len / r.bays / CBD.bay, [y0, y1] = [[0.8, 2.65], [0.52, 2.8], [0.94, 2.5]][b.bay];
        for (const s of [-1, 1]) put(u + s * (w + 0.24), 0.3 + f * 3.3 + (y0 + y1) / 2, 0.03, 0.2, (y1 - y0) / 2, 0.03, plain(b.door), 'frlt');
        put(u, 0.26 + f * 3.3 + y0, 0.07, w + 0.1, 0.05, 0.09, trim, 'frltu');
        if (!f && (j + b.index) % 2) { put(u, 0.35, 0.62, w + 0.5, 0.35, 0.36, mat(LAYER.GRAVEL, 0x4f7a3a, 12)); }
    }
    if (b.chimney) { const [x0, x1, z0, z1] = b.main, x = x0 + (x1 - x0) * 0.22, z = z0 + (z1 - z0) * 0.34; g.box(x, base + b.eave + b.rise * 0.5 + 0.6, z, 0.42, b.rise * 0.5 + 0.7, 0.42, mat(LAYER.BRICK, 0x96695a, 24)); g.box(x, base + b.eave + b.rise + 1.34, z, 0.5, 0.06, 0.5, STONE, 0, 'frbltu'); }
    if (b.garage) { const q = b.tiers[1].runs.find(k => k.side === b.front), x = (q.a[0] + q.b[0]) / 2, z = (q.a[1] + q.b[1]) / 2; g.box(x + q.n[0] * 0.03, base + 1.3, z + q.n[1] * 0.03, 1.75, 1.25, 0.04, trim, q.ry, 'frlt'); g.box(x + q.n[0] * 0.06, base + 1.25, z + q.n[1] * 0.06, 1.6, 1.15, 0.04, mat(LAYER.LOUVRE, 0xe6e4dc, 20), q.ry, 'frlt'); }
}

// Parapet height of a tier: tall louvred screens on glass towers, low walls elsewhere.
const parapet = (b, t, curtain, next) => curtain && !next && !t.bridge ? 4.2 : 1.1;
// ---- the tops of the landmark towers, the same in both levels (fine: small parts as well).
export function dome(g, x, y, z, r, m, n = 16) { const D = [[1, 0], [0.94, 0.35], [0.77, 0.67], [0.49, 0.91], [0.2, 1.02]]; for (let q = 0; q < 4; q++) g.cylinder(x, y + D[q][1] * r, z, D[q][0] * r, D[q + 1][0] * r, (D[q + 1][1] - D[q][1]) * r, n, m, q === 3); }
export function landmarkCrown(g, b, base, fine) {
    if (b.deco) { decoCrown(g, b, base, fine); return; }
    const t = b.tiers.at(-1), [x0, x1, z0, z1] = t.rect, x = (x0 + x1) / 2, z = (z0 + z1) / 2, y = base + t.y1 + 0.05, copper = plain(0x5fa08c), screen = { ...LOUVRE, c: lin(b.trim, 0.8) };
    const plant = (px, py, pz, hx, hz) => { g.box(px, py + 1.7, pz, hx, 1.7, hz, screen); if (fine) { g.box(px, py + 3.45, pz, hx + 0.2, 0.06, hz + 0.2, STEEL, 0, 'frbltu'); g.cylinder(px, py + 3.5, pz, 0.8, 0.8, 0.3, 8, DARK); } };
    if (b.crown === 'needle') { g.cylinder(x, y, z, 4.4, 3, 7, 8, screen); g.cylinder(x, y + 7, z, 3, 1.1, 9, 8, STEEL); g.cylinder(x, y + 16, z, 0.9, 0.12, 20, 6, WHITE); g.box(x, y + 36, z, 0.18, 0.2, 0.18, GLOW(0xff3020)); }
    else if (b.crown === 'twin') for (const q of b.tiers.slice(1, 3)) { const cz = (q.rect[2] + q.rect[3]) / 2, h = base + q.y1; g.cylinder(x, h, cz, 9.5, 8, 7, 8, screen, true, Math.PI / 8); g.cylinder(x, h + 7, cz, 6.5, 1.2, 9, 8, STEEL, true, Math.PI / 8); g.cylinder(x, h + 16, cz, 0.5, 0.1, 13, 6, WHITE); g.box(x, h + 29, cz, 0.16, 0.18, 0.16, GLOW(0xff3020)); }
    else if (b.crown === 'ring') { g.cylinder(x, y + 5, z, 15.5, 15.5, 1.6, 20, WHITE, true, Math.PI / 20); g.cylinder(x, y + 4.6, z, 13.2, 15.5, 0.4, 20, STEEL, false, Math.PI / 20); g.cylinder(x, y, z, 7, 7, 5, 12, screen); for (let q = 0; q < 10; q++) { const a = (q + 0.5) * Math.PI / 5; g.box(x + 12.4 * Math.sin(a), y + 2.7, z + 12.4 * Math.cos(a), 0.22, 2.7, 0.22, STEEL, a, 'frbl'); g.box(x + 10.6 * Math.sin(a), y + 5.1, z + 10.6 * Math.cos(a), 0.2, 0.5, 3.8, STEEL, a, 'rltu'); } g.cylinder(x, y + 6.6, z, 12, 12, 0.9, 20, GLOW(0x9fd4ff), false); mast(g, x, y + 6.6, z, 16); }
    else if (b.crown === 'pyramid') { const h = (x1 - x0) / 2; g.box(x, y + 1.4, z, h - 0.5, 1.4, h - 0.5, mat(b.wall[0], b.wall[1], TILE[b.wall[0]])); g.box(x, y + 2.7, z, h, 0.12, h, STONE, 0, 'frblu'); g.cylinder(x, y + 2.8, z, h * Math.SQRT2, 0.7, 13, 4, copper, true, Math.PI / 4); g.cylinder(x, y + 15.8, z, 0.6, 0.08, 13, 6, STEEL); if (fine) for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.cylinder(x + a * (h - 0.2), y, z + c * (h - 0.2), 0.5, 0, 4, 6, copper); }
    else if (b.crown === 'mast') { plant(x, y, z, 7, 7); mast(g, x, y + 3.4, z, 28); }
    else if (b.crown === 'pair') { plant(x, y, z, 3.6, 9); for (const s of [-10, 10]) mast(g, x, y + 3.4, z + s * 0.7, 30); for (const q of b.tiers.slice(1, 3)) { const n = b.tiers[b.tiers.indexOf(q) + 1]; plant((n.rect[1] + q.rect[1]) / 2, base + q.y1, z, 3, 8); } }
    else if (b.crown === 'dome') { const stone = mat(b.wall[0], b.wall[1], 36), trim = plain(b.trim); g.cylinder(x, y, z, 9.6, 9.6, 6.5, 16, stone, false); g.cylinder(x, y + 6.1, z, 9.58, 10.4, 0.8, 16, trim); if (fine) for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2; g.cylinder(x + 9.9 * Math.sin(a), y + 0.3, z + 9.9 * Math.cos(a), 0.4, 0.36, 6, 6, trim, false); } dome(g, x, y + 6.9, z, 9.4, copper, 20); g.cylinder(x, y + 16.2, z, 1.7, 1.5, 3.2, 8, trim); g.cylinder(x, y + 18.95, z, 1.9, 0, 2.65, 8, copper); g.cylinder(x, y + 21.4, z, 0.12, 0.05, 6, 5, STEEL); }
}
// City hall: a portico of eight columns with a pediment over broad steps.
function civic(g, b, base, parts) {
    const e = b.entrance, trim = plain(b.trim), t = b.tiers[0], z = t.rect[3], x = (t.rect[0] + t.rect[1]) / 2, stone = mat(b.wall[0], b.wall[1], 36), y1 = base + b.tiers[0].y1;
    for (let k = 0; k < 6; k++) g.box(x, base + (k + 1) * 0.09, z + 1.6 + (5 - k) * 0.4, 15 + (5 - k) * 0.4, (k + 1) * 0.09, 1.6 + (5 - k) * 0.4, STONE, 0, 'frlt');
    for (let k = 0; k < 8; k++) { const cx = x - 13 + k * 26 / 7; g.box(cx, base + 1.3, z + 2.6, 0.85, 0.24, 0.85, trim, 0, 'frblt'); g.cylinder(cx, base + 1.5, z + 2.6, 0.66, 0.54, 10.8, 10, trim, false); g.box(cx, base + 12.5, z + 2.6, 0.8, 0.22, 0.8, trim, 0, 'frblu'); }
    g.box(x, base + 13.5, z + 1.7, 14.6, 0.8, 1.9, stone, 0, 'frltu'); g.box(x, base + 14.45, z + 1.8, 15, 0.16, 2.1, trim, 0, 'frltu');
    const L = [x - 15, base + 14.6, z + 3.8], R = [x + 15, base + 14.6, z + 3.8], T = [x, base + 19, z + 3.8]; g.tri(L, R, T, stone); g.quad([L[0], L[1], z - 1], L, T, [T[0], T[1], z - 1], trim); g.quad(R, [R[0], R[1], z - 1], [T[0], T[1], z - 1], T, trim);
    for (const s of [-1, 0, 1]) { g.box(x + s * 4, base + 3, z + 0.06, 1.3, 1.95, 0.08, trim, 0, 'frlt'); g.box(x + s * 4, base + 2.85, z + 0.12, 1.05, 1.75, 0.06, { l: LAYER.SHOP, k: 3, t: 0, p: 40, c: [1, 1, 1] }, 0, 'f'); }
    if (parts) for (const r of t.runs) { const n = Math.floor(r.len / 1.1); for (let j = 0; j < n; j++) { const s = (j + 0.5) * r.len / n; g.box(r.a[0] + r.u[0] * s + r.n[0] * 0.22, y1 - 0.72, r.a[1] + r.u[1] * s + r.n[1] * 0.22, 0.18, 0.17, 0.2, trim, r.ry, 'frlu'); } }
    landmarkCrown(g, b, base, true);
}

// ---- small structures of a block (city.js cell.extras). far: only what is seen from a distance.
// Fences, park and garden structures: pieces.js.
export function extra(g, e, base, far = false) {
    const { x, z } = e, w = base + (e.lift || 0) + CBD.walk, stone = mat(LAYER.ASHLAR, 0xe8e0cc, 36), kerb = mat(LAYER.GRANITE, 0xcfcac0, 30), water = mat(LAYER.STUCCO, 0x5b8ea4, 60), copper = plain(0x5fa08c);
    if (e.kind === 'monument') {
        if (!far) { for (const [r, h] of [[8, 0.35], [6.6, 0.7], [5.2, 1.05]]) g.cylinder(x, w, z, r, r, h, 16, kerb); }
        g.box(x, w + 3, z, 2.7, 2.6, 2.7, stone); g.box(x, w + 5.8, z, 3.1, 0.25, 3.1, STONE, 0, 'frbltu');
        g.cylinder(x, w + 6, z, 1.45, 1.15, 27, far ? 8 : 14, stone, false); g.cylinder(x, w + 33, z, 1.2, 2, 1, 8, STONE); dome(g, x, w + 34, z, 1.5, copper, 8);
        g.cylinder(x, w + 35.4, z, 0.55, 0.42, 3.2, 6, copper); g.box(x, w + 37.8, z, 1.7, 0.16, 0.2, copper, Math.PI / 4, 'frbltu'); g.box(x, w + 39, z, 0.32, 0.4, 0.32, copper);
    } else if (far) return;
    else if (e.kind === 'fountain') {
        g.cylinder(x, w, z, 6.4, 6.2, 0.6, 24, kerb, false); g.cylinder(x, w + 0.42, z, 6.24, 6.24, 0.02, 24, water); g.cylinder(x, w + 0.42, z, 0.9, 0.6, 1.7, 10, STONE, false); g.cylinder(x, w + 2, z, 0.55, 2.6, 0.5, 16, STONE, false); g.cylinder(x, w + 2.44, z, 2.5, 2.5, 0.02, 16, water); g.cylinder(x, w + 2.4, z, 0.35, 0.2, 1.6, 8, STONE); 
        for (let k = 0; k < 24; k++) { const A = (i, r) => { const a = i / 24 * Math.PI * 2; return [x + r * Math.sin(a), w + 0.6, z + r * Math.cos(a)]; }; g.quad(A(k, 6.2), A(k + 1, 6.2), A(k + 1, 5.8), A(k, 5.8), kerb); }
    } else if (e.kind === 'flag') { g.cylinder(x, w, z, 0.09, 0.05, 9, 6, STEEL); const c = plain([0x9c4a3c, 0x2f6f8f, 0xc28f4c][Math.round(Math.abs(x)) % 3]); g.box(x + 0.95, w + 8.1, z, 0.9, 0.55, 0.015, c, 0, 'fbrtu'); }
    else if (e.kind === 'planter') {
        const long = e.hz > 2;
        g.box(x, w + 0.27, z, e.hx, 0.27, e.hz, kerb, 0, 'frblt'); g.box(x, w + 0.56 + (long ? 0.3 : 0.04), z, e.hx - 0.25, long ? 0.3 : 0.04, e.hz - 0.25, long ? mat(LAYER.GRAVEL, 0x4f7a3a, 12) : mat(LAYER.GRAVEL, 0x54402e, 20));
    }
}

// ---- street furniture archetypes, origin at pavement level, +z towards the carriageway.
export const PROPS = ['trunk', 'lamp', 'bench', 'bin', 'bollard', 'rail', 'car', 'van', 'signal'];
export function prop(id, fine = true) {
    const g = new Geo(), iron = plain(0x2f3a3a), wood = mat(LAYER.LOUVRE, 0xa8743f, 5), bark = mat(LAYER.STUCCO, 0x6d5a45, 8);
    if (id === 'trunk') {
        g.cylinder(0, 0, 0, 0.17, 0.12, 2.5, fine ? 7 : 5, bark, false);
        for (const a of [0.4, 2.5, 4.6]) { const s = Math.sin(a), c = Math.cos(a), w = 0.05; g.quad([-c * w, 2.2, s * w], [c * w, 2.2, -s * w], [s * 1.1 + c * w, 3.7, c * 1.1 - s * w], [s * 1.1 - c * w, 3.7, c * 1.1 + s * w], bark); g.quad([c * w, 2.2, -s * w], [-c * w, 2.2, s * w], [s * 1.1 - c * w, 3.7, c * 1.1 + s * w], [s * 1.1 + c * w, 3.7, c * 1.1 - s * w], bark); }
    } else if (id === 'lamp') {
        g.cylinder(0, 0, 0, 0.17, 0.13, 0.9, 8, iron); g.cylinder(0, 0.9, 0, 0.085, 0.06, 5.7, fine ? 8 : 5, iron, false);
        g.box(0, 6.62, 0.8, 0.045, 0.045, 0.95, iron, 0, 'frbltu'); g.box(0, 6.2, 0.35, 0.025, 0.03, 0.4, iron, 0, 'frltu');
        g.box(0, 6.6, 1.75, 0.17, 0.07, 0.42, iron); g.box(0, 6.53, 1.75, 0.14, 0.02, 0.36, GLOW(0xffd9a0), 0, 'frblu');
        if (fine) { g.box(0.42, 4.6, 0, 0.32, 0.62, 0.015, plain(0x1f6f6a), 0, 'fbrltu'); g.box(0.4, 5.25, 0, 0.36, 0.02, 0.02, iron, 0, 'frbltu'); }
    } else if (id === 'bench') {
        for (let k = 0; k < 4; k++) g.box(0, 0.46, -0.18 + k * 0.13, 0.9, 0.025, 0.05, wood, 0, 'frblt');
        for (let k = 0; k < 3; k++) g.box(0, 0.62 + k * 0.14, -0.28 - k * 0.02, 0.9, 0.05, 0.02, wood, 0, 'frblt');
        for (const x of [-0.75, 0.75]) { g.box(x, 0.23, 0, 0.03, 0.23, 0.24, iron); g.box(x, 0.68, -0.3, 0.03, 0.27, 0.025, iron); }
    } else if (id === 'bin') {
        g.cylinder(0, 0.08, 0, 0.27, 0.3, 0.8, 10, mat(LAYER.LOUVRE, 0x2f5a4c, 5)); g.cylinder(0, 0.88, 0, 0.32, 0.32, 0.08, 10, iron); g.cylinder(0, 0.96, 0, 0.24, 0.1, 0.14, 10, iron);
    } else if (id === 'signal') {   // Mast on the kerb, arm over the carriageway (-x), lenses towards the drivers (+z).
        const dark = plain(0x15191a), n = fine ? 8 : 5;
        g.cylinder(0, 0, 0, 0.2, 0.16, 0.5, n, iron); g.cylinder(0, 0.5, 0, 0.11, 0.08, 5.6, n, iron, true);
        g.box(-3.2, 5.9, 0, 3.2, 0.055, 0.055, iron, 0, 'frbltu');
        // Lens of channel c (0-2 red, yellow, green; 3-4 stop and walk) facing +z, -x or +x.
        const HUE = [0xff2a18, 0xffb01c, 0x2cf07c, 0xff3a22, 0xf2fff4], uv = c => Array(4).fill([c + 0.5, 0.5]), lens = (at, c, r) => { const m = { l: LAYER.STUCCO, k: 5, t: 0, p: 0, c: lin(HUE[c]) }, P = Array.from({ length: 8 }, (_, k) => at(r * Math.sin((k + 0.5) * Math.PI / 4), r * Math.cos((k + 0.5) * Math.PI / 4))); if (fine) for (const [a, b, d, e] of [[7, 0, 1, 2], [2, 3, 6, 7], [3, 4, 5, 6]]) g.quad(P[e], P[d], P[b], P[a], m, uv(c)); else g.quad(P[7], P[5], P[3], P[1], m, uv(c)); };
        for (const [x, y] of [[-6.2, 5.55], [-0.02, 3.9]]) { const z = x ? 0.2 : 0; g.box(x, y, z + 0.02, 0.2, 0.56, 0.13, dark, 0, 'frbltu'); g.box(x, y, z - 0.05, 0.34, 0.7, 0.015, dark, 0, 'fbrltu'); for (let k = 0; k < 3; k++) { lens((u, v) => [x + u, y + 0.36 - k * 0.36 + v, z + 0.156], k, 0.13); if (fine) g.box(x, y + 0.36 - k * 0.36 + 0.15, z + 0.23, 0.15, 0.012, 0.09, dark, 0, 'frltu'); } }
        g.box(0, 3.9, 0.1, 0.05, 0.05, 0.12, iron, 0, 'rltu');
        // Pedestrian lamps for the two crossings that end here.
        g.box(-0.2, 2.5, 0, 0.12, 0.3, 0.17, dark, 0, 'frbltu'); g.box(0, 2.45, 0.2, 0.17, 0.3, 0.12, dark, 0, 'frbltu');
        for (const c of [3, 4]) { lens((u, v) => [-0.326, 2.63 - (c - 3) * 0.27 + v, u], c, 0.1); lens((u, v) => [u, 2.58 - (c - 3) * 0.27 + v, 0.326], c, 0.1); }
        g.box(0.12, 1.1, 0, 0.03, 0.09, 0.06, plain(0xe0b02c), 0, 'frblt');
    } else if (id === 'car' || id === 'van') vehicle(g, id === 'van', fine);
    else if (id === 'rail') {   // 4 m of quay railing
        for (const y of [0.35, 0.68]) g.box(0, y, 0, 2, 0.02, 0.02, iron, 0, 'fbt');
        g.box(0, 1.04, 0, 2, 0.035, 0.05, iron, 0, 'fbtu'); for (const x of [-1.96, 0]) g.box(x, 0.52, 0, 0.05, 0.52, 0.05, iron, 0, 'frbl');
    } else {
        g.cylinder(0, 0, 0, 0.1, 0.085, 0.82, 8, iron, false); g.cylinder(0, 0.82, 0, 0.085, 0, 0.1, 8, iron); g.cylinder(0, 0.62, 0, 0.105, 0.105, 0.09, 8, plain(0xf0efe9));
    }
    return g;
}
// A parked car, front towards +z: body and cabin as two lofts, glass that mirrors the sky, wheels, lamps. The paint is
// the instance colour. No badge, no real model.
function vehicle(g, van, fine) {
    const paint = { ...plain(0xffffff), t: 1 }, glass = { l: LAYER.CURTAIN, k: 3, t: 0, p: 205, c: [0.55, 0.62, 0.68] }, tyre = plain(0x17181a), rim = plain(0xb8bdc2), L = van ? 2.5 : 2.2, W = van ? 0.98 : 0.9;
    // Loft along z through sections [z, half width, bottom, top].
    const loft = (S, m, ends = 'fb') => { for (let k = 1; k < S.length; k++) { const [z0, w0, b0, t0] = S[k - 1], [z1, w1, b1, t1] = S[k]; g.quad([w0, b0, z0], [w0, t0, z0], [w1, t1, z1], [w1, b1, z1], m); g.quad([-w1, b1, z1], [-w1, t1, z1], [-w0, t0, z0], [-w0, b0, z0], m); g.quad([-w0, t0, z0], [-w1, t1, z1], [w1, t1, z1], [w0, t0, z0], m); g.quad([-w1, b1, z1], [-w0, b0, z0], [w0, b0, z0], [w1, b1, z1], tyre); } const [a, w, b, t] = S[0], [z, v, c, u] = S.at(-1); if (ends.includes('b')) g.quad([w, b, a], [-w, b, a], [-w, t, a], [w, t, a], m); if (ends.includes('f')) g.quad([-v, c, z], [v, c, z], [v, u, z], [-v, u, z], m); };
    const top = van ? 1.05 : 0.84;
    loft([[-L, W * 0.9, 0.34, top - 0.08], [-L + 0.18, W, 0.28, top], [van ? 1.5 : 0.9, W, 0.28, top], [L - 0.2, W * 0.97, 0.28, van ? 0.98 : 0.72], [L, W * 0.86, 0.36, van ? 0.86 : 0.62]], paint);
    // Cabin: the glass house, then the roof on it.
    const C = van ? [[-L + 0.08, W * 0.95], [-L + 0.16, W * 0.86], [1.05, W * 0.86], [1.75, W * 0.93]] : [[-1.85, W * 0.9], [-1.15, W * 0.76], [0.3, W * 0.76], [1.12, W * 0.9]], y = van ? 2.05 : 1.38, q = (a, b, c, d, m) => g.quad(a, b, c, d, m, [[3.1, 5.1], [3.9, 5.1], [3.9, 5.9], [3.1, 5.9]]);
    const [[bz, bw], [rz, rw], [fz, fw], [wz, ww]] = C, o = 0.02;
    q([bw, top - o, bz], [-bw, top - o, bz], [-rw, y, rz], [rw, y, rz], van ? paint : glass); q([-ww, top - o, wz], [ww, top - o, wz], [fw, y, fz], [-fw, y, fz], glass);
    if (van) { for (const s of [1, -1]) { const A = [s * bw, top - o, bz], M0 = [s * bw, top - o, 0.35], M1 = [s * rw, y, 0.35], B = [s * rw, y, rz], D = [s * ww, top - o, wz], F = [s * fw, y, fz]; if (s > 0) { q(M0, A, B, M1, paint); q(D, M0, M1, F, glass); } else { q(A, M0, M1, B, paint); q(M0, D, F, M1, glass); } } }
    else { q([ww, top - o, wz], [bw, top - o, bz], [rw, y, rz], [fw, y, fz], glass); q([-bw, top - o, bz], [-ww, top - o, wz], [-fw, y, fz], [-rw, y, rz], glass); if (fine) for (const s of [-1, 1]) g.box(s * (W * 0.845), (top + y) / 2, -0.42, 0.045, (y - top) / 2, 0.05, paint, 0, 'frbl'); }
    g.box(0, y + 0.02, (rz + fz) / 2, rw + 0.02, 0.035, (fz - rz) / 2 + 0.05, paint, 0, 'frblt');
    // Wheels, bumpers, lamps, plates.
    for (const s of [-1, 1]) for (const z of [-L * 0.62, L * 0.62]) { const n = fine ? 10 : 6, at = (k, r, x) => [x, 0.33 + r * Math.cos(k / n * 6.2832), z + r * Math.sin(k / n * 6.2832)], x1 = s * (W + 0.02), x0 = s * (W - 0.2); for (let k = 0; k < n; k++) { const a = at(k, 0.33, x0), b = at(k + 1, 0.33, x0), c = at(k + 1, 0.33, x1), d = at(k, 0.33, x1), e = [x1, 0.33, z]; if (s > 0) { g.quad(b, a, d, c, tyre); g.tri(e, c, d, tyre); if (fine) g.tri([x1 + 0.01, 0.33, z], at(k + 1, 0.19, x1 + 0.01), at(k, 0.19, x1 + 0.01), rim); } else { g.quad(a, b, c, d, tyre); g.tri(e, d, c, tyre); if (fine) g.tri([x1 - 0.01, 0.33, z], at(k, 0.19, x1 - 0.01), at(k + 1, 0.19, x1 - 0.01), rim); } } }
    for (const s of [-1, 1]) { g.box(s * W * 0.62, van ? 0.72 : 0.55, L - 0.04, 0.17, 0.08, 0.06, plain(0xf4f1e4), 0, 'frlt'); g.box(s * W * 0.68, top - 0.24, -L + 0.03, 0.14, 0.09, 0.06, plain(0xa3201c), 0, 'rblt'); }
    if (fine) { g.box(0, 0.42, L - 0.02, W * 0.86, 0.07, 0.07, DARK, 0, 'frltu'); g.box(0, 0.42, -L + 0.02, W * 0.88, 0.07, 0.07, DARK, 0, 'rbltu'); g.box(0, 0.58, -L - 0.01, 0.26, 0.06, 0.02, WHITE, 0, 'rblt'); for (const s of [-1, 1]) g.box(s * (W + 0.07), top + 0.08, van ? 1.45 : 0.72, 0.09, 0.07, 0.05, paint); }
}
// Crown of leaf cards on a flattened sphere; normals point outwards, so it is lit as one volume.
export function crown(fine = true) {
    const g = new Geo(), n = fine ? 26 : 12;
    for (let k = 0; k < n; k++) {
        const y = 1 - 2 * (k + 0.5) / n, a = k * 2.39996, s = Math.sqrt(1 - y * y), N = [s * Math.sin(a), y, s * Math.cos(a)];
        const lobe = 1.1 + 0.32 * Math.sin(2 * a + 0.6) + 0.16 * Math.sin(5 * a), c = [N[0] * lobe, 4.4 + N[1] * (0.95 + 0.2 * Math.cos(3 * a)), N[2] * lobe], t = [Math.cos(a), 0, -Math.sin(a)], b = [N[1] * t[2] - N[2] * t[1], N[2] * t[0] - N[0] * t[2], N[0] * t[1] - N[1] * t[0]];
        const r = (fine ? 1.15 : 1.6) * (0.85 + 0.3 * ((k * 7) % 5) / 5), tilt = 0.5 * Math.sin(k * 1.7), u = [0, 1, 2].map(i => t[i] * Math.cos(tilt) + N[i] * Math.sin(tilt)), base = g.count, shade = 0.62 + 0.38 * (y * 0.5 + 0.5);
        const m = { l: LAYER.LEAF, k: 1, t: 1, p: 0, c: [shade, shade, shade * 0.92] };
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => {
            const v = [0, 1, 2].map(i => c[i] + r * (p * u[i] + q * b[i])), o = [v[0], (v[1] - 4) * 1.1, v[2]], l = Math.hypot(...o);
            g.vertex(v, o[0] / l, o[1] / l, o[2] / l, (p + 1) / 2, (q + 1) / 2, m);
        });
        for (const o of [0, 1, 2, 0, 2, 3]) g.index(base + o);
    }
    return g;
}
