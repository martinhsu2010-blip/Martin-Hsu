// T-040: buildings on the horizon: walls and a roof in the right colours and heights, about a dozen triangles each. Shown only
// beyond the far form (see index.js), where a window is smaller than a pixel.
import { tile, L } from './geo.js';
import { KITS } from './kits.js';
import { floorHeight } from './plan.js';
import { context } from './homes.js';

const SIDE = new Set(['side', 'sidelow']), GABLE = new Set(['gable', 'front', 'steep', 'cross', 'ell', 'side', 'sidelow']), HIP = new Set(['hip', 'turret', 'mansard']);
export function skyline(g, leaf, h, ground) {
    const c = context(g, leaf, h, 0, ground), p = KITS[h.kit].p, kind = p.top || p.roof, w = h.w / 2, d = h.d, low = h.low - 1.8, pitched = GABLE.has(kind) || HIP.has(kind), y = pitched ? Math.min(h.h - 1, h.n * (floorHeight(h.f) || 3)) : h.h, m = { ...c.wall, c: c.wall.c.map(v => v * 0.86) };
    g.block(-w, w, low, y, -d, 0, m, pitched ? 'frbl' : 'frbl'); if (!pitched) { g.top(-w, w, -d, 0, y, tile(L.GRAVEL, 0xb8b0a2, 40)); return; }
    const r = tile(c.clay ? L.PANTILE : L.SHAKE, c.roof, 14), o = 0.45, t = Math.max(y + 0.9, h.h - 0.3), X = w + o, Z = o, B = -d - o; if (HIP.has(kind)) { const e = Math.min(X, (d + 2 * o) / 2) * 0.96, A = [-X, y, Z], b = [X, y, Z], C = [X, y, B], D = [-X, y, B], p0 = [-X + e, t, Z - e], p1 = [X - e, t, Z - e], p2 = [X - e, t, B + e], p3 = [-X + e, t, B + e]; g.quad(A, b, p1, p0, r); g.quad(b, C, p2, p1, r); g.quad(C, D, p3, p2, r); g.quad(D, A, p0, p3, r); return; }
    if (SIDE.has(kind)) { const M = -d / 2; g.quad([-X, y, Z], [X, y, Z], [X, t, M], [-X, t, M], r); g.quad([X, y, B], [-X, y, B], [-X, t, M], [X, t, M], r); g.tri([w, y, 0], [w, y, -d], [w, t, M], m); g.tri([-w, y, -d], [-w, y, 0], [-w, t, M], m); }
    else { g.quad([X, y, Z], [X, y, B], [0, t, B], [0, t, Z], r); g.quad([-X, y, B], [-X, y, Z], [0, t, Z], [0, t, B], r); g.tri([-w, y, 0], [w, y, 0], [0, t, 0], m); g.tri([w, y, -d], [-w, y, -d], [0, t, -d], m); }
}
