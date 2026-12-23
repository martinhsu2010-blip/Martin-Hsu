// T-032 L3a-2: the parts of downtown that are always in the scene while the city is loaded: the
// ground (streets, pavements, lawns, long road lines, quay, country roads, fields) and the skyline
// (one silhouette per building with the window cells of its full version, so the same windows are lit).
// Generators over the plan of city.js; index.js hides a block's silhouette when its full mesh is in.
import { CBD, LAYER, isCurtain, roofBox } from './plan.js';
import { ads } from './signs.js';
import { CITY, clip, rounded, area } from './city.js';
import { Geo, TILE, lin, mat, plain, houseShell, hipRoof, landmarkCrown, STEEL, GRAVEL, LOUVRE } from './geometry.js';
import { structure } from './pieces.js';
import { homeShell } from './homes.js';

const S = 10;   // m, tessellation where the ground follows the terrain
const DECK = { pave: mat(LAYER.PAVING, 0xe8e2d6, 24), lawn: mat(LAYER.GRASS, 0xd0d6c2, 28), court: mat(LAYER.PAVING, 0xd9cdb8, 30), plaza: mat(LAYER.PAVING, 0xfff2d8, 36), path: mat(LAYER.GRAVEL, 0xd9c9a4, 24), drive: mat(LAYER.PAVING, 0xcac4b8, 20), water: mat(LAYER.WATER, 0x4f8fae, 60),
    // Overlays (cell.paths): laid a few centimetres above a lawn or a pavement.
    setts: mat(LAYER.SETTS, 0xe6dccb, 16), sand: mat(LAYER.GRAVEL, 0xf2dca0, 20), rubber: mat(LAYER.STUCCO, 0xb5624a, 30), court3: mat(LAYER.STUCCO, 0x3f7a86, 30), line: mat(LAYER.STUCCO, 0xf4f2ea, 30), tar: mat(LAYER.ASPHALT, 0xffffff, 60), turf: mat(LAYER.GRASS, 0xb4c8a0, 28), pool: mat(LAYER.WATER, 0x62c4d8, 40) };

// Convex fan at height y(x, z); slivers left by clipping are dropped.
function fan(g, poly, y, m) {
    for (let k = 1; k < poly.length - 1; k++) { const a = poly[0], b = poly[k], c = poly[k + 1]; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 1e-4) g.tri([a[0], y(...a), a[1]], [b[0], y(...b), b[1]], [c[0], y(...c), c[1]], m); }
}
// The pieces of a convex polygon on the S grid.
function* tiles(poly) {
    const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]), x0 = Math.floor(Math.min(...xs) / S + 1e-6), x1 = Math.ceil(Math.max(...xs) / S - 1e-6), z0 = Math.floor(Math.min(...zs) / S + 1e-6), z1 = Math.ceil(Math.max(...zs) / S - 1e-6);
    for (let i = x0; i < x1; i++) {
        let p = poly; if (i > x0) p = clip(p, -1, 0, -i * S); if (i < x1 - 1) p = clip(p, 1, 0, (i + 1) * S);
        for (let j = z0; j < z1 && p.length > 2; j++) { let q = p; if (j > z0) q = clip(q, 0, -1, -j * S); if (j < z1 - 1 && q.length > 2) q = clip(q, 0, 1, (j + 1) * S); if (q.length > 2) yield q; }
    }
}
export function* groundSteps(city) {
    const g = new Geo(90000), { base, lift, ground } = city, Q = CITY.quay;
    const asphalt = mat(LAYER.ASPHALT, 0xffffff, 60), kerb = mat(LAYER.GRANITE, 0xcfcac0, 30), stone = mat(LAYER.ASHLAR, 0xa8a296, 36);
    const raised = poly => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); for (let x = x0; ; x = Math.min(x1, x + S)) { for (let z = z0; ; z = Math.min(z1, z + S)) { if (lift(x, z) > 0) return true; if (z >= z1) break; } if (x >= x1) break; } return false; };
    const lay = (poly, y, m) => { if (raised(poly)) { const h = (x, z) => base + y + lift(x, z); for (const p of tiles(poly)) fan(g, p, h, m); } else fan(g, poly, () => base + y, m); };
    // A strip between two parallel polylines, `ya` high along a and `yb` along b, in pieces of at most S.
    const strip = (a0, a1, b0, b1, ya, yb, m) => {
        const l = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), n = l > S && raised([a0, a1]) ? Math.ceil(l / S) : 1, at = (p, q, t, y) => { const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; return [x, base + y + lift(x, z), z]; };
        if (l < 1e-6) return;
        for (let k = 0; k < n; k++) g.quad(at(a0, a1, k / n, ya), at(a0, a1, (k + 1) / n, ya), at(b0, b1, (k + 1) / n, yb), at(b0, b1, k / n, yb), m);
    };
    let k = 0;
    yield;
    for (const p of city.asphalt) { lay(p, CBD.road, asphalt); if (++k % 12 === 0) yield; }
    for (const p of city.lanes) lay(p, CBD.road, DECK.path);
    yield;
    for (const c of city.cells) {
        if (!c.slab) continue;
        for (const d of c.decks) { lay(d.poly, CBD.walk, DECK[d.m]); if (++k % 24 === 0) yield; }
        yield;
        const ring = (P, R, inner = true) => P.forEach((a, i) => { const b = P[(i + 1) % P.length]; strip(a, b, a, b, CBD.road - 0.1, CBD.walk, kerb); if (inner) strip(a, b, R[i], R[(i + 1) % R.length], CBD.walk, CBD.walk, kerb); });
        if (c.type === 'O') { const [island, ...outer] = c.curbs, { x, z, inner: r } = CITY.circus, f = (r - 0.4) / r; ring(island, island.map(p => [x + (p[0] - x) * f, z + (p[1] - z) * f])); for (const o of outer) ring(o, null, false); }
        else for (const o of c.outlines) {
            const I = rounded(o, c.radius, 0.32);
            ring(rounded(o, c.radius, 0), I);
            if (c.ringed) { const L = rounded(o, c.radius, c.ringed); I.forEach((a, i) => { const j = (i + 1) % I.length; strip(a, I[j], L[i], L[j], CBD.walk, CBD.walk, DECK.pave); }); }
        }
        for (const [poly, m, y] of c.paths) { lay(poly, CBD.walk + y, DECK[m]); if (++k % 30 === 0) yield; }
        yield;
    }
    for (const [poly, m] of city.lines) { lay(poly, CBD.road + 0.014, mat(LAYER.STUCCO, m, 30)); if (++k % 30 === 0) yield; }
    // The riverside promenade and its quay wall.
    const flat = (x0, x1, z0, z1, y, m) => fan(g, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], () => base + y, m), wall = (a, b, y0, y1, m) => g.quad([a[0], base + y0, a[1]], [b[0], base + y0, b[1]], [b[0], base + y1, b[1]], [a[0], base + y1, a[1]], m);
    flat(Q.x0, Q.x1, Q.z0 + 0.32, Q.z1 - 0.6, CBD.walk, mat(LAYER.PAVING, 0xe6d8bc, 30)); flat(Q.x0, Q.side, Q.z0, Q.z0 + 0.32, CBD.walk, kerb); flat(Q.x0, Q.x1, Q.z1 - 0.6, Q.z1, CBD.walk, kerb);
    flat(Q.side, Q.x1 - 0.6, Q.east, Q.z0 + 0.32, CBD.walk, DECK.pave); flat(Q.x1 - 0.6, Q.x1, Q.east, Q.z1 - 0.6, CBD.walk, kerb);
    wall([Q.x0, Q.z1], [Q.x1, Q.z1], -4.4, CBD.walk, stone); wall([Q.x1, Q.z1], [Q.x1, Q.east], -4.4, CBD.walk, stone); wall([Q.x0, Q.z0], [Q.x0, Q.z1], -4.4, CBD.walk, stone); wall([Q.x1, Q.east], [Q.side, Q.east], -1, CBD.walk, stone);
    wall([Q.side, Q.z0], [Q.x0, Q.z0], CBD.road - 0.1, CBD.walk, kerb); wall([Q.side, Q.east], [Q.side, Q.z0], CBD.road - 0.1, CBD.walk, kerb);
    yield;
    // Retaining walls where a street edge stands above falling land.
    for (const p of city.asphalt) for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / S), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        if (++k % 160 === 0) yield;
        if (l < 4) continue;
        for (let q = 0; q < n; q++) { const A = [a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n], B = [a[0] + (b[0] - a[0]) * (q + 1) / n, a[1] + (b[1] - a[1]) * (q + 1) / n], x = (A[0] + B[0]) / 2 - u[1] * 0.3, z = (A[1] + B[1]) / 2 + u[0] * 0.3; if (city.pavedAt(x, z) !== null) continue; const low = Math.min(ground(...A), ground(...B), ground(x, z)); if (low < -0.02) wall(A, B, low - 0.6, CBD.road, stone); }
    }
    yield;
    // Farm tracks from the road to the cottages, in pieces of 4 m on the terrain.
    for (const c of city.cells) for (const [x0, x1, z0, z1] of c.tracks) { const n = Math.ceil((z1 - z0) / 4), at = (x, z) => [x, base + Math.max(ground(x, z), 0) + 0.06, z]; for (let q = 0; q < n; q++) { const a = z0 + (z1 - z0) * q / n, b = z0 + (z1 - z0) * (q + 1) / n; g.quad(at(x0, b), at(x1, b), at(x1, a), at(x0, a), DECK.path); } if (++k % 10 === 0) yield; }
    // Country roads and fields lie on the terrain itself.
    for (const r of city.roads) {
        const P = r.path, half = 4, side = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
        const at = (i, o) => { const x = P[i][0] + side[i][0] * o, z = P[i][1] + side[i][1] * o; return [x, base + Math.max(ground(x, z), 0) + CBD.road + 0.02, z]; };
        for (let i = 0; i < P.length - 1; i++) { for (const [o, w] of [[-half, 0], [0, half]]) g.quad(at(i, w), at(i + 1, w), at(i + 1, o), at(i, o), asphalt); if (i % 2) { const up = p => [p[0], p[1] + 0.014, p[2]]; g.quad(up(at(i, 0.07)), up(at(i + 1, 0.07)), up(at(i + 1, -0.07)), up(at(i, -0.07)), mat(LAYER.STUCCO, 0xe0a92c, 30)); } }
        yield;
    }
    yield;
    for (const [x, z, hx, hz, , colour] of city.plots) {
        const nx = Math.ceil(hx / 6), nz = Math.ceil(hz / 6), m = mat(LAYER.GRAVEL, colour, 40), at = (i, j) => { const px = x - hx + 2 * hx * i / nx, pz = z - hz + 2 * hz * j / nz; return [px, base + ground(px, pz) + 0.06, pz]; };
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), m);
        if (++k % 3 === 0) yield;
    }
    return g;
}

// ---- skyline
export function silhouette(g, b, ground) {
    if (b.type === 'house') return houseShell(g, b, ground + b.lift, true);
    if (b.type === 'home') return homeShell(g, b, ground + b.lift, true);
    const base = ground + (b.lift || 0), wall = mat(b.wall[0], b.wall[1], TILE[b.wall[0]]), glassy = b.type === 'glass', glass = { l: LAYER.CURTAIN, k: 2, t: 0, p: Math.round((b.coat || 0) * 255), c: lin(b.glass || 0xffffff) };
    b.tiers.forEach((t, ti) => {
        const curtain = isCurtain(b, t), street = t.y0 === 0, next = b.tiers.find(q => q !== t && q.y0 === t.y1), hip = b.crown === 'hip' && !next, high = hip || next?.over ? 0 : curtain && !next && !t.bridge ? 4.2 : 1.1;
        for (const r of t.runs) {
            const face = (y0, y1, m, v0, v1, u0 = 0, u1 = 1) => g.quad([r.a[0], base + y0, r.a[1]], [r.b[0], base + y0, r.b[1]], [r.b[0], base + y1, r.b[1]], [r.a[0], base + y1, r.a[1]], m, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
            const m = curtain ? r.len / r.bays : CBD.bay, u0 = r.cell - r.pier / m, u1 = u0 + r.len / m;
            if (curtain) face(t.y0, t.y1, glass, 20 + ti * 40, 20 + ti * 40 + Math.round((t.y1 - t.y0) / CBD.storey), u0, u1);
            else {
                const seg = glassy ? CBD.storey : CBD.floor, foot = street ? CBD.shop : t.y0, f0 = street ? 0 : Math.round((t.y0 - CBD.shop) / seg), floors = Math.round((t.y1 - foot) / seg), blind = r.bays ? Math.min(floors, Math.max(0, Math.ceil((r.hidden - foot) / seg - 0.5))) : floors, y = foot + blind * seg, shop = street && !r.hidden && r.bays;
                if (shop) face(0, CBD.shop, { l: b.civic ? LAYER.WIN + b.bay % 3 : LAYER.SHOP, k: 2, t: 0, p: 26, c: wall.c }, 200, 201, u0, u1);
                if (y > (shop ? CBD.shop : t.y0)) face(shop ? CBD.shop : t.y0, y, wall, 0, 1);
                if (floors > blind) face(y, t.y1, glassy ? glass : { l: LAYER.WIN + b.bay % 3, k: 2, t: 0, p: 26, c: wall.c }, f0 + blind, f0 + floors, u0, u1);
            }
            if (high) face(t.y1, t.y1 + high, curtain ? { ...LOUVRE, c: lin(b.trim, 0.8) } : wall, 0, 1);
        }
        if (t.over) g.deck(t.poly.slice().reverse(), base + t.y0, STEEL);
        if (hip) hipRoof(g, t.rect, base + t.y1 + 0.05, 0.6, Math.min(4.6, (t.rect[3] - t.rect[2]) * 0.24, (t.rect[1] - t.rect[0]) * 0.24), b.roof);
        else g.deck(t.poly, base + t.y1 + (high ? high - 0.3 : 0.05), GRAVEL);
    });
    ads(g, b, base, false);
    if (b.crown) { if (b.crown !== 'hip') landmarkCrown(g, b, base, false); return; }
    const t = b.tiers.at(-1), [x0, x1, z0, z1] = roofBox(t), w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = base + t.y1;
    if (!glassy) g.box(cx + (b.index % 2 ? 1 : -1) * w * 0.22, y + 1.57, cz + d * 0.12, 1.9, 1.57, 2.3, mat(b.wall[0], b.wall[1], 24));
    if (b.tank) { const tz = z1 - Math.min(4, d * 0.25); g.cylinder(cx - w * 0.16, y + 0.6, tz, 1.5, 1.55, 5.3, 6, mat(LAYER.LOUVRE, 0x8a5f3e, 10), false); g.cylinder(cx - w * 0.16, y + 5.78, tz, 1.7, 0, 1, 6, plain(0x2b2f33)); }
    if (b.helipad) { const r = Math.min(w, d) * 0.62; g.box(cx, y + 5, cz, 4, 1.4, 4, STEEL, 0, 'frbl'); g.cylinder(cx, y + 5.5, cz, r * 0.8, r, 0.9, 12, plain(0x4b5358)); }
    if (b.corner) { const x = x0 + b.corner * 0.86, z = z0 + b.corner * 0.86, copper = plain(0x5fa08c); g.cylinder(x, y, z, 4.1, 4.3, 5.7, 8, mat(b.wall[0], b.wall[1], 36), false, Math.PI / 8); g.cylinder(x, y + 5.7, z, 4.3, 3.3, 2.9, 8, copper, false); g.cylinder(x, y + 8.6, z, 3.3, 0.9, 1.5, 8, copper); g.cylinder(x, y + 10.1, z, 0.8, 0, 3, 6, copper); }
}
// Vertices of cell c carry c.id in the tint slot of aMat (material.js hides them by it).
export function* skylineSteps(city) {
    const g = new Geo(64000);
    let k = 0;
    yield;
    for (const c of city.cells) {
        const start = g.count;
        for (const b of c.buildings) { silhouette(g, b, city.base); if (++k % 4 === 0) yield; }
        for (const e of c.extras) if (e.kind === 'monument') structure(g, e, city.base, true, true);
        for (let i = start; i < g.count; i++) g.mat[i * 4 + 2] = c.id;
    }
    return g;
}
// A tree of a few cards for the distance.
export function farTree(fine = true) {
    const g = new Geo(64), n = 3, bark = { l: LAYER.LEAF, k: 1, t: 1, p: 0, c: [0.42, 0.26, 0.2] }, uv = [[0.48, 0.48], [0.52, 0.48], [0.52, 0.52], [0.48, 0.52]];
    for (let k = 0; k < n; k++) {
        const a = k * Math.PI / n + 0.3, s = Math.sin(a), c = Math.cos(a), r = 2.25, at = g.count, flat = k === n - 1;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => { const v = flat ? [p * r, 4.55 + p * 0.3, -q * r] : [p * r * c, 4.35 + q * r * 0.86, p * r * s], o = [v[0], (v[1] - 3.2) * 1.1, v[2]], l = Math.hypot(...o), t = 0.62 + 0.3 * (v[1] - 2.4) / 4; g.vertex(v, o[0] / l, o[1] / l, o[2] / l, (p + 1) / 2, (q + 1) / 2, { l: LAYER.LEAF, k: 1, t: 1, p: 0, c: [t, t, t * 0.92] }); });
        for (const o of [0, 1, 2, 0, 2, 3]) g.index(at + o);
    }
    if (fine) g.quad([-0.16, 0, 0], [0.16, 0, 0], [0.13, 3, 0], [-0.13, 3, 0], bark, uv);
    return g;
}
