// T-050 stage 1: geometry of the warehouses and lofts of plan.js: brick piers up the whole wall, windows set back between
// them, arches, corbelled cornices, roofs with sheds, tanks and clerestories. The three levels of downtown's blocks:
// far (in the skyline mesh), shell (walls and roofs of a near block) and detail (doors, signs, docks, fire escapes, plant).
import { CBD, LAYER, roofBox, shopU } from '../cbd/plan.js';
import { FORMS, GLOW, STONE, DARK, STEEL, WHITE, GRAVEL, LOUVRE, SHINGLE, signUv, slope, mat, plain, lin } from '../cbd/geometry.js';
import { clockFace } from '../cbd/signs.js';
import { L } from './paint.js';
import { GROUND, PIER } from './plan.js';

const FRONT = -0.08, BACK = -0.4, OUT = 0.14, PAR = 1.25, TIMBER = mat(LAYER.LOUVRE, 0x8a5f3e, 10), IRON = plain(0x23292a), TIN = mat(LAYER.LOUVRE, 0x7d8a8a, 14), RUST = plain(0x7a4a36);
const brick = (b, k = 1) => mat(L.BRICKS, lin(b.wall[1], k * 1.3), 26), glass = b => ({ l: L.STEEL, k: 2, t: 0, p: 26, c: lin(b.steel) });
const at = (r, base) => (s, y, o) => [r.a[0] + r.u[0] * s + r.n[0] * o, base + y, r.a[1] + r.u[1] * s + r.n[1] * o];
const sign = n => ({ l: L.SIGNS + (n >> 3), k: 1, t: 0, p: 170, c: [1, 1, 1] });
// Which form of arch a storey has: 0 none, 1 a flat segment, 2 a half circle.
const arched = (b, f) => { const top = f === b.floors - 1; return b.arch === 'all' ? 1 : b.arch === 'top' ? top ? 2 : 0 : b.arch === 'round' ? top || f === 0 ? 2 : 1 : b.arch === 'ground' ? f === 0 ? 1 : 0 : b.arch === 'giant' ? top ? 2 : 0 : 0; };
// A blind wall that carries a painted advert: the first one that stands free over a neighbour, or a side without a street.
function mural(b) {
    if (b.mural !== undefined) return b.mural; b.mural = null; if ((b.index + b.cell) % 5 > 2) return null;
    let best = null; for (const r of b.tiers[0].runs) { const y0 = Math.max(r.hidden, 6) + 1, y1 = b.tiers[0].y1 - 1.4; if (!r.hidden || y1 - y0 < 4.4 || r.len < 11) continue; const w = Math.min(r.len - 2, (y1 - y0) * 2, 18); if (!best || w > best.w) best = { r, w, y: (y0 + y1) / 2, n: b.index % 6 }; }
    return b.mural = best;
}
function advert(g, b, base, off) { const m = mural(b); if (!m) return; const P = at(m.r, base), s = m.r.len / 2, w = m.w / 2, h = m.w / 4, v = m.n % 2 ? 0 : 0.5; g.quad(P(s - w, m.y - h, off), P(s + w, m.y - h, off), P(s + w, m.y + h, off), P(s - w, m.y + h, off), { l: L.MURAL + (m.n >> 1), k: 1, t: 0, p: 34, c: [1, 1, 1] }, [[0, v], [1, v], [1, v + 0.5], [0, v + 0.5]]); }

// ---- roofs. fine: 0 the skyline, 1 a near block (its small parts: `small`).
function roofs(g, b, base, fine) {
    const t = b.tiers[0], y = base + t.y1, [x0, x1, z0, z1] = roofBox(t), w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wall = brick(b), m = 2.4, k = b.index, sx = b.sx || (k % 2 ? 1 : -1), sz = b.sz || 1;
    const box = (x, h0, h1, z, hx, hz, mt, f = 'frblt') => g.box(x, y + (h0 + h1) / 2, z, hx, (h1 - h0) / 2, hz, mt, 0, f);
    if (b.top === 'saw') {      // sheds with their glass to the north
        const X0 = x0 + m, X1 = x1 - m, Z0 = z0 + m, Z1 = z1 - m, n = Math.max(2, Math.round((Z1 - Z0) / 7)), s = (Z1 - Z0) / n, h = 3.1, u = Math.round((X1 - X0) / 4);
        for (let q = 0; q < n; q++) { const a = Z0 + q * s, c = a + s, A = [X0, y + h, a], B = [X1, y + h, a], C = [X1, y + 0.1, c], D = [X0, y + 0.1, c]; g.quad([X1, y, a], [X0, y, a], A, B, glass(b), [[k, 40 + q], [k + u, 40 + q], [k + u, 41 + q], [k, 41 + q]]); slope(g, D, C, B, A, SHINGLE(0x6d5a50)); g.tri([X0, y, a], [X0, y, c], A, wall); g.tri([X1, y, c], [X1, y, a], B, wall); if (fine) g.box(cx, y + h + 0.06, a + 0.1, (X1 - X0) / 2 + 0.15, 0.07, 0.2, TIN, 0, 'frblt'); }
    } else if (b.top === 'monitor') {      // a raised clerestory along the ridge
        const long = w > d, hx = long ? w / 2 - 3.5 : w * 0.2, hz = long ? d * 0.2 : d / 2 - 3.5, n = Math.max(2, Math.round((long ? hx : hz) / 1.8)); box(cx, 0, 0.8, cz, hx, hz, wall, 'frbl');
        for (const [P, Q] of [[[cx - hx, cz + hz], [cx + hx, cz + hz]], [[cx + hx, cz + hz], [cx + hx, cz - hz]], [[cx + hx, cz - hz], [cx - hx, cz - hz]], [[cx - hx, cz - hz], [cx - hx, cz + hz]]]) g.quad([P[0], y + 0.8, P[1]], [Q[0], y + 0.8, Q[1]], [Q[0], y + 3, Q[1]], [P[0], y + 3, P[1]], glass(b), [[k, 50], [k + n, 50], [k + n, 51], [k, 51]]);
        box(cx, 3, 3.35, cz, hx + 0.5, hz + 0.5, TIN, 'frbltu');
    } else if (b.top === 'attic') {      // lofts on the roof behind a terrace
        const hx = Math.max(3, w / 2 - 4), hz = Math.max(3, d / 2 - 4), n = Math.round(hx / 1.7); for (const [P, Q, e] of [[[-1, 1], [1, 1], n], [[1, 1], [1, -1], Math.round(hz / 1.7)], [[1, -1], [-1, -1], n], [[-1, -1], [-1, 1], Math.round(hz / 1.7)]]) g.quad([cx + P[0] * hx, y, cz + P[1] * hz], [cx + Q[0] * hx, y, cz + Q[1] * hz], [cx + Q[0] * hx, y + 3.4, cz + Q[1] * hz], [cx + P[0] * hx, y + 3.4, cz + P[1] * hz], { l: LAYER.CURTAIN, k: 2, t: 0, p: 70, c: lin(0xbfd0cc) }, [[k, 60], [k + e, 60], [k + e, 61], [k, 61]]);
        box(cx, 3.4, 3.8, cz, hx + 0.9, hz + 0.9, plain(b.steel), 'frbltu');
    } else if (b.top === 'gable') {      // one pitched roof, its gables over the short walls
        const o = 0.5, h = Math.min(w, d) * 0.3, X = w >= d, a = X ? [x0, x1] : [z0, z1], e = X ? [z0 + o, z1 - o] : [x0 + o, x1 - o], c = (e[0] + e[1]) / 2, P = (l, s, v) => X ? [l, y + v, s] : [s, y + v, l], shed = SHINGLE(k % 2 ? 0x5a4a44 : 0x59645f);
        const S = X ? [P(a[0], e[1], 0), P(a[1], e[1], 0), P(a[1], c, h), P(a[0], c, h)] : [P(a[1], e[1], 0), P(a[0], e[1], 0), P(a[0], c, h), P(a[1], c, h)], N = X ? [P(a[1], e[0], 0), P(a[0], e[0], 0), P(a[0], c, h), P(a[1], c, h)] : [P(a[0], e[0], 0), P(a[1], e[0], 0), P(a[1], c, h), P(a[0], c, h)]; slope(g, ...S, shed); slope(g, ...N, shed);
        for (const s of [0, 1]) { const A = P(a[s], e[0], 0), B = P(a[s], e[1], 0), C = P(a[s], c, h); (s > 0) === X ? g.tri(B, A, C, wall) : g.tri(A, B, C, wall); if (fine) { const q = P(a[s] + (s ? 0.05 : -0.05), c, h * 0.4), ry = X ? (s ? Math.PI / 2 : -Math.PI / 2) : s ? 0 : Math.PI; roundel(g, q, ry, Math.min(1.5, h * 0.24), b); } }
    } else if (b.top === 'plant') { box(cx - w * 0.12, 0, 2.6, cz, Math.min(4, w * 0.2), Math.min(3.4, d * 0.2), TIN); }
    // The timber tank on its stand; a stair head; vents; a brick flue.
    if (b.top === 'tank' || b.top === 'attic' && w > 24) {
        const [x, z, h] = tankAt(b, cx, cz, w, d, sx, sz), n = fine ? 12 : 6; if (fine) for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.box(x + p * 1.3, y + h / 2, z + q * 1.3, 0.1, h / 2, 0.1, IRON, 0, 'frbl'); else box(x, 0, h, z, 0.8, 0.8, IRON, 'frbl');
        g.box(x, y + h, z, 1.75, 0.09, 1.75, IRON, 0, 'frbltu'); g.cylinder(x, y + h + 0.09, z, 1.65, 1.58, 3.1, n, TIMBER, false); g.cylinder(x, y + h + 3.12, z, 1.85, 0.05, 1.2, n, IRON);
    }
    if (k % 3 === 1 && b.top !== 'gable') { const x = x0 + 1.5, z = cz; box(x, 0, 5.2, z, 0.75, 0.75, wall, 'frbl'); box(x, 5.2, 5.6, z, 0.95, 0.95, plain(b.trim), 'frbltu'); }
}
const tankAt = (b, cx, cz, w, d, sx, sz) => [cx + sx * (w / 2 - 4.4), cz + sz * (d / 2 - 4.6), b.top === 'attic' ? 5 : 3.6 + (b.index % 3) * 0.7];
// A round window: a ring of brick with glass in it.
function roundel(g, p, ry, r, b) { const s = Math.sin(ry), c = Math.cos(ry), n = 10, P = (a, q, o) => [p[0] + c * q * Math.sin(a) + s * o, p[1] + q * Math.cos(a), p[2] - s * q * Math.sin(a) + c * o], T = Math.PI * 2 / n, t = plain(b.trim); for (let k = 0; k < n; k++) { g.tri(P(0, 0, 0.03), P((k + 1) * T, r, 0.03), P(k * T, r, 0.03), GLOW(0x8a7048)); g.quad(P(k * T, r, 0.06), P((k + 1) * T, r, 0.06), P((k + 1) * T, r * 1.25, 0.06), P(k * T, r * 1.25, 0.06), t); } }
// The raised corner of a tower house: windows, a cornice, a pyramid of tin or a clock.
function tower(g, b, base, fine) {
    const t = b.tiers[1]; if (!t) return; const [x0, x1, z0, z1] = t.rect, x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = (x1 - x0) / 2, y = base + t.y0, wall = brick(b), H = t.y1 - t.y0;
    g.box(x, y + H / 2, z, h, H / 2, h, wall, 0, 'frbl');
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), P = (u, v, o) => [x + s * (h + o) + c * u, y + v, z + c * (h + o) - s * u]; if (b.index % 2) { if (fine) clockFace(g, x, y + 4.4, z, a, h + 0.06, 1.75, false); } else for (const u of [-1.7, 1.7]) g.quad(P(u - 1.05, 1.9, 0.05), P(u + 1.05, 1.9, 0.05), P(u + 1.05, 5.4, 0.05), P(u - 1.05, 5.4, 0.05), glass(b), [[b.index + k * 2, 70 + u], [b.index + k * 2 + 1, 70 + u], [b.index + k * 2 + 1, 71 + u], [b.index + k * 2, 71 + u]]); }
    g.box(x, y + H, z, h + 0.45, 0.3, h + 0.45, plain(b.trim), 0, 'frbltu'); g.cylinder(x, y + H + 0.3, z, (h + 0.1) * Math.SQRT2, 0.2, 5.2, 4, SHINGLE(0x4f6a62), true, Math.PI / 4); g.cylinder(x, y + H + 5.3, z, 0.09, 0.04, 2.4, 5, IRON);
}

// ---- the skyline: painted storeys, straight parapets, the shapes on the roof.
function far(g, b, base) {
    const t = b.tiers[0], wall = brick(b), m = f => ({ l: arched(b, f) ? L.FARARCH : L.FAR, k: 2, t: 0, p: 26, c: wall.c }), top = t.y1 + PAR, low = b.sunk > 0.03 ? -b.sunk - 0.3 : 0;
    for (const r of t.runs) {
        const P = at(r, base), face = (y0, y1, mt, uv) => g.quad(P(0, y0, 0), P(r.len, y0, 0), P(r.len, y1, 0), P(0, y1, 0), mt, uv), u0 = r.cell - r.pier / r.mod, u1 = u0 + r.len / r.mod;
        if (r.hidden || !r.bays) { face(low, top, wall); continue; }
        if (r.street) face(low, GROUND, { l: LAYER.SHOP, k: 2, t: 0, p: 26, c: wall.c }, [[u0, 200], [u1, 200], [u1, 201], [u0, 201]]); else face(low, GROUND, wall);
        const last = b.floors - 1, bands = arched(b, last) === arched(b, 0) ? [[0, b.floors]] : arched(b, 0) !== arched(b, 1) ? [[0, 1], [1, b.floors]] : [[0, last], [last, b.floors]];
        for (const [f, e] of bands) face(GROUND + f * b.fh, GROUND + e * b.fh, m(f), [[u0, f], [u1, f], [u1, e], [u0, e]]); face(t.y1, top, wall);
    }
    g.deck(t.poly, base + t.y1 + 0.5, GRAVEL); advert(g, b, base, 0.12); roofs(g, b, base, 0); tower(g, b, base, 0);
}

// ---- the walls of a near block.
function* shell(g, b, base, fine) {
    b.fine = fine;      // for the small parts, which follow in the same mesh
    const t = b.tiers[0], wall = brick(b), shade = brick(b, 0.78), trim = plain(b.trim), win = glass(b), stone = mat(LAYER.GRANITE, 0x9a948a, 30), pw = b.pw / 2;
    for (const r of t.runs) {
        const P = at(r, base), face = (s0, s1, y0, y1, o, m, uv) => g.quad(P(s0, y0, o), P(s1, y0, o), P(s1, y1, o), P(s0, y1, o), m, uv), beam = (y0, y1, o0, o1, m, f = 'ftu', s0 = 0, s1 = r.len) => { const c = P((s0 + s1) / 2, (y0 + y1) / 2, (o0 + o1) / 2); g.box(c[0], c[1], c[2], (s1 - s0) / 2, (y1 - y0) / 2, (o1 - o0) / 2, m, r.ry, f); };
        if (b.sunk > 0.03) face(0, r.len, -b.sunk - 0.3, 0, 0, stone);
        if (r.hidden || !r.bays) { face(0, r.len, 0, t.y1, 0, wall); continue; }
        const mid = j => r.pier + (j + 0.5) * r.mod, S = [...Array(r.bays + 1).keys()].map(j => r.pier + j * r.mod), inner = [0.1, r.len - 0.1];
        // Ground floor: shops to the street; doors for lorries or high windows to the lane.
        if (r.shops) { for (const s of r.shops) { const u = shopU(s, s.from); face(S[s.from], S[s.from + s.n], 0, GROUND - 0.1, BACK + 0.1, { l: LAYER.SHOP, k: 2, t: 0, p: 26, c: shade.c }, [[u, s.code], [u + s.n, s.code], [u + s.n, s.code + 1], [u, s.code + 1]]); } }
        else for (let j = 0; j < r.bays; j++) {
            const dock = r.dock && r.from !== undefined && j >= r.from && j < r.to, a = S[j], e = S[j + 1];
            if (dock) { face(a, e, 0, 1.1, BACK, shade); const h = r.mod / 2 - pw - 0.25; face(a, e, 1.1, GROUND, BACK, shade); face(mid(j) - h, mid(j) + h, 1.1, 4.2, BACK + 0.05, { l: L.ROLLER, k: 1, t: 0, p: 0, c: lin([0x54736c, 0x8a4a3a, 0x9a8f7c][(b.index + j) % 3]) }); }
            else { face(a, e, 0, 1.5, BACK + 0.16, wall); face(a, e, 1.5, 4.2, BACK, win, [[r.cell + j, 0], [r.cell + j + 1, 0], [r.cell + j + 1, 0.98], [r.cell + j, 0.98]]); beam(1.42, 1.54, BACK, 0, trim, 'ft', a + pw, e - pw); }
        }
        beam(GROUND - 0.9, GROUND + 0.85, BACK, FRONT, wall); beam(GROUND - 0.5, GROUND - 0.2, FRONT, OUT + 0.06, trim, 'frltu');
        // Storeys: sill, window, lintel or arch; the brick between two storeys is one piece.
        for (let f = 0; f < b.floors; f++) {
            const y0 = GROUND + f * b.fh + 0.85, y1 = GROUND + (f + 1) * b.fh - 0.4, top = f === b.floors - 1, kind = arched(b, f), giant = b.arch === 'giant' && f % 2 === 0 && !top;
            face(inner[0], inner[1], y0, y1, BACK, win, [[r.cell - r.pier / r.mod, f], [r.cell + r.bays + r.pier / r.mod, f], [r.cell + r.bays + r.pier / r.mod, f + 1], [r.cell - r.pier / r.mod, f + 1]]);
            beam(y1, top ? t.y1 : y1 + 1.25, BACK, giant ? BACK + 0.12 : FRONT, giant ? plain(b.steel) : wall); if (!giant && fine) beam(y0 - 0.07, y0 + 0.05, FRONT - 0.2, FRONT + 0.09, trim, 'ft');
            if (kind) {
                const w = r.mod / 2 - pw, rise = kind === 2 ? Math.min(w, 1.5) : 0.55, n = fine ? kind === 2 ? 6 : 4 : 2;
                for (let j = 0; j < r.bays; j++) { const c = mid(j), H = q => { const v = -1 + 2 * q / n; return [c + v * w, y1 - rise + rise * Math.sqrt(Math.max(0, 1 - v * v * (kind === 2 ? 1 : 0.92))) - (kind === 1 ? rise * 0.28 * (v * v - 1) * -1 : 0)]; };
                    for (let q = 0; q < n; q++) { const [s0, h0] = H(q), [s1, h1] = H(q + 1); if (y1 - h0 > 0.01 || y1 - h1 > 0.01) { if (y1 - h0 > 0.01 && y1 - h1 > 0.01) g.quad(P(s0, h0, FRONT), P(s1, h1, FRONT), P(s1, y1, FRONT), P(s0, y1, FRONT), wall); else y1 - h0 > 0.01 ? g.tri(P(s0, h0, FRONT), P(s1, h1, FRONT), P(s0, y1, FRONT), wall) : g.tri(P(s0, h0, FRONT), P(s1, h1, FRONT), P(s1, y1, FRONT), wall); } g.quad(P(s0, h0, BACK), P(s1, h1, BACK), P(s1, h1, FRONT), P(s0, h0, FRONT), shade); if (fine) g.quad(P(s0, h0, FRONT + 0.05), P(s1, h1, FRONT + 0.05), P(s1, Math.min(y1 + 0.3, h1 + 0.3), FRONT + 0.05), P(s0, Math.min(y1 + 0.3, h0 + 0.3), FRONT + 0.05), kind === 2 ? trim : shade); } }
            }
        }
        // Piers through all storeys; the ends of the wall are solid.
        const pier = (s0, s1) => { const c = P((s0 + s1) / 2, (t.y1 - 0.9) / 2, (BACK + OUT) / 2); g.box(c[0], c[1], c[2], (s1 - s0) / 2, (t.y1 - 0.9) / 2, (OUT - BACK) / 2, wall, r.ry, 'frl'); if (fine) { const q = P((s0 + s1) / 2, 0.45, OUT / 2); g.box(q[0], q[1], q[2], (s1 - s0) / 2 + 0.05, 0.45, OUT / 2 + 0.05, stone, r.ry, 'frlt'); } };
        S.forEach((s, j) => pier(j ? s - pw : 0, j < r.bays ? s + pw : r.len));
        // The cornice runs in front of them, round the corner.
        const c = P(r.len / 2, t.y1 - 0.45, OUT / 2 + 0.08); g.box(c[0], c[1], c[2], r.len / 2 + (r.side < 0 ? 0 : 0.2), 0.45, OUT / 2 + 0.12, b.cornice === 'stone' ? trim : wall, r.ry, 'frltu'); yield;
    }
    // Roof, parapet and coping; a stepped or pointed gable with the name of the house over the front.
    g.deck(t.poly, base + t.y1 + 0.04, GRAVEL);
    for (const r of t.runs) {
        const c = [(r.a[0] + r.b[0]) / 2 - r.n[0] * 0.16, (r.a[1] + r.b[1]) / 2 - r.n[1] * 0.16], h = PAR; g.box(c[0], base + t.y1 + h / 2, c[1], r.len / 2, h / 2, 0.16, wall, r.ry, 'fb'); const e0 = r.ends?.[0] ? 0 : 0.1, e1 = r.ends?.[1] ? 0 : 0.1, u = (e1 - e0) / 2, v = r.party ? -0.06 : 0; g.box(c[0] + r.u[0] * u + r.n[0] * v, base + t.y1 + h + 0.07, c[1] + r.u[1] * u + r.n[1] * v, (r.len + e0 + e1) / 2, 0.07, r.party ? 0.2 : 0.28, trim, r.ry, 'fbtu');
        if (b.name && r.side === b.front && r.street && r.len > 13) { const s = r.len / 2, P = at(r, base), B = (y0, y1, hw) => { const q = P(s, (y0 + y1) / 2, -0.1); g.box(q[0], q[1], q[2], hw, (y1 - y0) / 2, 0.22, wall, r.ry, 'frbl'); const e = P(s, y1 + 0.06, -0.1); g.box(e[0], e[1], e[2], hw + 0.12, 0.07, 0.32, trim, r.ry, 'frbltu'); }; B(t.y1 + PAR - 0.2, t.y1 + 2.9, 4.6); if (b.index % 2) B(t.y1 + 2.9, t.y1 + 4, 2.4); else { const y = t.y1 + 3; g.tri(P(s - 4.4, y, 0.1), P(s + 4.4, y, 0.1), P(s, y + 1.9, 0.1), wall); g.tri(P(s + 4.4, y, -0.3), P(s - 4.4, y, -0.3), P(s, y + 1.9, -0.3), wall); for (const q of [-1, 1]) { const A = P(s + q * 4.5, y, 0.18), D = P(s + q * 4.5, y, -0.38), C = P(s, y + 1.98, -0.38), E = P(s, y + 1.98, 0.18); q > 0 ? g.quad(A, D, C, E, trim) : g.quad(D, A, E, C, trim); } } const Q = (u, y) => P(s + u, y, 0.15); g.quad(Q(-3.9, t.y1 + 1.2), Q(3.9, t.y1 + 1.2), Q(3.9, t.y1 + 2.75), Q(-3.9, t.y1 + 2.75), sign(b.sign), signUv(b.sign % 8)); }
    }
    advert(g, b, base, 0.05); yield; roofs(g, b, base, 1); tower(g, b, base, 1);
}

// ---- small parts.
function* detail(g, b, base) {
    const e = b.entrance, trim = plain(b.trim), t = b.tiers[0], cloth = { l: L.STRIPE, k: 1, t: 0, p: 0, c: lin(b.awn, 1.5) }, steel = plain(b.steel), put = (u, y, o, hx, hy, hz, m, f = 'frblt') => g.box(e.x + e.u[0] * u + e.n[0] * o, base + y, e.z + e.u[1] * u + e.n[1] * o, hx, hy, hz, m, e.ry, f), D = (u, y, o) => [e.x + e.u[0] * u + e.n[0] * o, base + y, e.z + e.u[1] * u + e.n[1] * o];
    // The door: steps, a stone surround, two leaves under a fanlight, a canopy of steel and glass on rods.
    for (let k = 0; k < 3; k++) put(0, 0.1 + k * 0.1, 0.45 - k * 0.15, 1.3 - k * 0.1, 0.1 + k * 0.1, 0.45 - k * 0.15, STONE, 'frlt');
    for (const s of [-1, 1]) { put(s * 1.18, 2.1, 0.12, 0.2, 1.95, 0.16, trim, 'frlt'); g.quad(D(s * 0.51 - 0.46, 0.62, 0.14), D(s * 0.51 + 0.46, 0.62, 0.14), D(s * 0.51 + 0.46, 2.75, 0.14), D(s * 0.51 - 0.46, 2.75, 0.14), { l: LAYER.SHOP, k: 3, t: 0, p: 40, c: [1, 1, 1] }, [[0.42, 0.2], [0.58, 0.2], [0.58, 0.6], [0.42, 0.6]]); put(s * 0.09, 1.6, 0.18, 0.025, 0.4, 0.03, plain(0xc79a3f), 'frltu'); } put(0, 2.2, 0.06, 1.02, 1.65, 0.05, steel, 'f'); put(0, 4.1, 0.14, 1.5, 0.2, 0.2, trim, 'frltu'); put(0, 3.3, 0.13, 0.9, 0.35, 0.03, GLOW(0xffd9a0), 'f');
    put(0, 4.42, 0.95, 2, 0.07, 0.95, steel, 'frbltu'); put(0, 4.33, 0.95, 1.8, 0.02, 0.8, GLOW(0xffdfb0), 'u'); for (const s of [-1.8, 1.8]) { const A = D(s, 4.48, 1.75), C = D(s, 6, 0.05), d = 0.03; g.quad([A[0] - e.u[0] * d, A[1], A[2] - e.u[1] * d], [A[0] + e.u[0] * d, A[1], A[2] + e.u[1] * d], [C[0] + e.u[0] * d, C[1], C[2] + e.u[1] * d], [C[0] - e.u[0] * d, C[1], C[2] - e.u[1] * d], steel); }
    for (const r of t.runs) {
        const P = at(r, base), B = (s, y, o, hx, hy, hz, m, f = 'frltu') => { const c = P(s, y, o); g.box(c[0], c[1], c[2], hx, hy, hz, m, r.ry, f); };
        if (r.hidden || !r.bays) continue;
        // Under the cornice: corbels, dentils or a stepped band.
        if (b.fine) { const step = b.cornice === 'corbel' ? 0.8 : b.cornice === 'dentil' ? 0.5 : 0; if (step) { const n = Math.floor(r.len / step); for (let k = 0; k < n; k++) { const s = (k + 0.5) * r.len / n; if (step > 0.6) { B(s, t.y1 - 1.12, 0.16, 0.13, 0.22, 0.12, brick(b), 'frl'); B(s, t.y1 - 1.42, 0.1, 0.1, 0.1, 0.07, trim, 'frlu'); } else B(s, t.y1 - 1.02, 0.17, 0.13, 0.12, 0.1, brick(b), 'frlu'); } } else if (b.cornice === 'stepped') { B(r.len / 2, t.y1 - 1.0, 0.16, r.len / 2, 0.1, 0.09, brick(b)); B(r.len / 2, t.y1 - 1.3, 0.13, r.len / 2, 0.08, 0.05, trim); } else B(r.len / 2, t.y1 - 1.1, 0.12, r.len / 2, 0.12, 0.08, trim); }
        // Iron plates of the tie rods.
        if (b.fine && b.index % 2) for (let f = 1; f < b.floors; f += 2) for (let j = 1; j < r.bays; j += 2) { const y = GROUND + f * b.fh + 0.15, s = r.pier + j * r.mod; B(s, y, OUT + 0.02, 0.24, 0.045, 0.03, IRON, 'frltu'); B(s, y, OUT + 0.02, 0.045, 0.24, 0.03, IRON, 'frltu'); }
        if (r.shops) for (const q of r.shops) {
            const s0 = r.pier + q.from * r.mod, s1 = s0 + q.n * r.mod, c = (s0 + s1) / 2, own = r.n[0] === e.n[0] && r.n[1] === e.n[1];
            if (q.sign >= 0) { const hw = Math.min(2.3, (s1 - s0) / 2 - 0.5), door = own && Math.abs((e.x - r.a[0]) * r.u[0] + (e.z - r.a[1]) * r.u[1] - c) < hw + 2, y = door ? 5.35 : 4.55; B(c, y, OUT + 0.12, hw + 0.06, hw / 4 + 0.06, 0.05, DARK, 'frltu'); const Q = (u, v) => P(c + u, y + v, OUT + 0.18); g.quad(Q(-hw, -hw / 4), Q(hw, -hw / 4), Q(hw, hw / 4), Q(-hw, hw / 4), sign(q.sign), signUv(q.sign % 8)); for (const u of [-hw * 0.6, hw * 0.6]) { if (!b.fine) continue; B(c + u, y + hw / 4 + 0.42, OUT + 0.36, 0.02, 0.02, 0.36, IRON, 'frltu'); B(c + u, y + hw / 4 + 0.34, OUT + 0.7, 0.13, 0.08, 0.13, IRON, 'frblt'); B(c + u, y + hw / 4 + 0.25, OUT + 0.7, 0.1, 0.02, 0.1, GLOW(0xffd9a0), 'u'); } }
            // Striped cloth over some of the windows, never over the door.
            if ((q.from + q.variant + b.index) % 2) for (let j = q.from; j < q.from + q.n; j++) if (!(own && Math.abs(j - e.bay) < 1)) { const c0 = r.pier + (j + 0.5) * r.mod, w = r.mod / 2 - b.pw / 2, A = (u, y, o) => P(c0 + u, y, o), uv = [[0, 0], [2, 0], [2, 1], [0, 1]]; g.quad(A(-w, 3.05, 1.35), A(w, 3.05, 1.35), A(w, 3.95, 0.1), A(-w, 3.95, 0.1), cloth, uv); g.quad(A(w, 3.03, 1.33), A(-w, 3.03, 1.33), A(-w, 3.93, 0.08), A(w, 3.93, 0.08), cloth, uv); g.quad(A(-w, 2.82, 1.35), A(w, 2.82, 1.35), A(w, 3.05, 1.35), A(-w, 3.05, 1.35), cloth, uv); }
        }
        // Over the docks a canopy of tin on steel brackets, lamps under it.
        if (r.dock && r.from !== undefined) { const s0 = r.pier + r.from * r.mod - 0.6, s1 = r.pier + r.to * r.mod + 0.6, q = (y, o, s) => P(s, y, o); g.quad(q(4.75, 3, s0), q(4.75, 3, s1), q(5.25, 0.1, s1), q(5.25, 0.1, s0), TIN); g.quad(q(4.71, 3, s1), q(4.71, 3, s0), q(5.21, 0.1, s0), q(5.21, 0.1, s1), IRON); B((s0 + s1) / 2, 4.72, 3, (s1 - s0) / 2, 0.12, 0.06, steel, 'frbltu'); for (let j = r.from; j <= r.to; j++) { const s = r.pier + j * r.mod; const A = q(6.6, OUT, s), C = q(4.8, 2.9, s), d = 0.035; g.quad([C[0] - r.u[0] * d, C[1], C[2] - r.u[1] * d], [C[0] + r.u[0] * d, C[1], C[2] + r.u[1] * d], [A[0] + r.u[0] * d, A[1], A[2] + r.u[1] * d], [A[0] - r.u[0] * d, A[1], A[2] - r.u[1] * d], IRON); } for (let j = r.from; j < r.to; j++) B(r.pier + (j + 0.5) * r.mod, 4.86, 1.3, 0.3, 0.05, 0.12, GLOW(0xffd9a0), 'frblu'); }
        // A hoist beam over a loading bay of the lane; a pipe down the wall.
        if (r.quiet && r.bays > 2) { const s = r.pier + r.mod * (r.bays >> 1); B(s, t.y1 - 1.9, 1.2, 0.09, 0.14, 1.2, IRON, 'frbltu'); B(s, t.y1 - 2.5, 2.1, 0.12, 0.35, 0.12, RUST, 'frbltu'); B(r.len - 0.35, t.y1 / 2, OUT + 0.09, 0.07, t.y1 / 2 - 0.5, 0.07, IRON, 'frl'); }
        yield;
    }
    // Fire escape: a landing of bars at every storey, stairs that change sides, a ladder over the pavement.
    const r = t.runs.find(q => !q.hidden && q.bays > 3 && q.side >= 0 && (b.index % 3 ? q.quiet : q.street) && !(q.n[0] === e.n[0] && q.n[1] === e.n[1] && q.len < 20)); if (r && b.style !== 'round' && b.top !== 'attic') {
        const j = Math.max(0, r.bays - 3), c = r.pier + (j + 1) * r.mod, P = at(r, base), w = 2.7, d = 1.15, B = (s, y, o, hx, hy, hz, m = IRON, f = 'frbltu') => { const q = P(s, y, o); g.box(q[0], q[1], q[2], hx, hy, hz, m, r.ry, f); }, bar = (p, q, h) => { const A = P(...p), C = P(...q), n = [r.n[0], 0, r.n[1]]; g.quad([A[0], A[1] - h, A[2]], [C[0], C[1] - h, C[2]], C, A, IRON); g.quad([C[0], C[1] - h, C[2]], [A[0], A[1] - h, A[2]], A, C, IRON); };
        for (let f = 0; f < b.floors; f++) { const y = GROUND + f * b.fh + 0.78, s = f % 2 ? 1 : -1, O = OUT + 0.1; B(c, y, O + d / 2, w, 0.04, d / 2); B(c, y + 0.95, O + d, w, 0.03, 0.025, IRON, 'fbtu'); if (b.fine) B(c, y + 0.5, O + d, w, 0.02, 0.02, IRON, 'fbtu'); for (const u of b.fine ? [-w, 0, w] : [-w, w]) B(c + u, y + 0.48, O + d, 0.025, 0.48, 0.025, IRON, 'frbl'); for (const u of [-w, w]) { B(c + u, y + 0.95, O + d / 2, 0.025, 0.025, d / 2, IRON, 'rltu'); bar([c + u * 0.96, y - 0.02, O + d], [c + u * 0.96, y - 0.85, O], 0.05); }
            if (f < b.floors - 1) { for (const o of [O + 0.35, O + 0.95]) bar([c - s * 1.9, y + 0.12, o], [c + s * 1.5, y + b.fh, o], 0.18); if (b.fine) for (let k = 1; k < 9; k++) B(c - s * 1.9 + s * 3.4 * k / 9, y + b.fh * k / 9, O + 0.65, 0.14, 0.02, 0.3, IRON, 'ftu'); } }
        for (const u of [-0.25, 0.25]) B(c - 1.4 + u, 4.2, OUT + 0.9, 0.025, 1.6, 0.025, IRON, 'frbl'); for (let k = 0; k < 7; k++) B(c - 1.4, 2.8 + k * 0.45, OUT + 0.9, 0.25, 0.02, 0.02, IRON, 'fbtu');
    }
    yield; if (b.fine) small(g, b, base);
}
// What only a near block has on its roof.
function small(g, b, base) {
    const t = b.tiers[0], y = base + t.y1, [x0, x1, z0, z1] = roofBox(t), w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = b.sx || (b.index % 2 ? 1 : -1), sz = b.sz || 1, wall = brick(b), box = (x, h0, h1, z, hx, hz, m, f = 'frblt') => g.box(x, y + (h0 + h1) / 2, z, hx, (h1 - h0) / 2, hz, m, 0, f);
    if (b.top === 'tank' || b.top === 'attic' && w > 24) { const [x, z, h] = tankAt(b, cx, cz, w, d, sx, sz); for (const q of [-1.3, 1.3]) { g.box(x, y + h * 0.5, z + q, 1.3, 0.05, 0.05, IRON, 0, 'fbtu'); g.box(x + q, y + h * 0.5, z, 0.05, 0.05, 1.3, IRON, 0, 'rltu'); } for (const v of [0.5, 1.4, 2.3]) g.cylinder(x, y + h + v, z, 1.69, 1.68, 0.09, 12, IRON, false); }
    if (b.top === 'attic') { const hx = Math.max(3, w / 2 - 4), hz = Math.max(3, d / 2 - 4); for (let q = 0; q < 4; q++) { const x = cx - hx + (q + 0.5) * hx / 2, z = cz + hz + 1.6; box(x, 0, 0.5, z, 0.9, 0.35, TIMBER); box(x, 0.5, 1.1, z, 0.8, 0.28, mat(LAYER.HEDGE, 0xffffff, 16)); } }
    if (b.top === 'saw' || b.top === 'gable' || b.top === 'monitor') return;
    const x = cx - sx * w * 0.27, z = cz - sz * d * 0.3;
    if (b.top !== 'attic') { box(x, 0, 2.6, z, 1.5, 2, wall); box(x, 2.6, 2.75, z, 1.7, 2.2, STONE, 'frbltu'); box(x, 0, 2.05, z + 2.02, 0.48, 0.03, DARK, 'frlt'); for (let q = 0; q < 3; q++) g.cylinder(cx + (q - 1) * 2.4, y, cz + sz * d * 0.12, 0.24, 0.24, 1.1, 6, STEEL); }
    if (b.top === 'plant') for (const s of [-1, 1]) { g.cylinder(cx + w * 0.24, y, cz + s * d * 0.2, 0.55, 0.55, 1.5, 8, STEEL, false); g.cylinder(cx + w * 0.24, y + 1.5, cz + s * d * 0.2, 0.95, 0.2, 0.5, 8, TIN); }
}
FORMS.works = { shell, detail, far };
