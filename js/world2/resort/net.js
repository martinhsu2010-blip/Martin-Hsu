// T-037: the street net of the cliff town as one walkable surface. Streets are polylines [x, y, z] with a half
// width, squares are discs. Where several overlap, their heights are blended with weights that fall to 0 at each
// edge, so the surface has no step at a junction. Pure numbers, no three.js: the planner (tools/world2/resort_plan.mjs),
// the picture, the colliders and the floors all ask the same function.
const CELL = 16;

export function createNet(streets, squares) {
    const segs = [], grid = new Map();
    const file = (x0, x1, z0, z1, k) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const q = i * 4096 + j; let c = grid.get(q); if (!c) grid.set(q, c = []); c.push(k); } };
    streets.forEach((s, id) => {
        const length = s.halfAt && s.p.reduce((sum, p, i) => i ? sum + Math.hypot(p[0]-s.p[i-1][0], p[2]-s.p[i-1][2]) : 0, 0);
        s.half = s.w / 2; s.S = [0];
        for (let i = 1; i < s.p.length; i++) {
            const a = s.p[i - 1], b = s.p[i], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz);
            s.S.push(s.S[i - 1] + l);
            const m = s.half + 1.5;
            segs.push({ id, i: i - 1, x: a[0], y: a[1], z: a[2], dx, dy: b[1] - a[1], dz, l2: dx * dx + dz * dz, l, half: s.halfAt ? s.halfAt(s.S[i-1], length) : s.half,
                taper: s.halfAt ? s.halfAt(s.S[i], length) - s.halfAt(s.S[i-1], length) : 0 });
            file(Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m, Math.min(a[2], b[2]) - m, Math.max(a[2], b[2]) + m, segs.length - 1);
        }
        s.length = s.S.at(-1);
    });
    squares.forEach((q, i) => { q.id = streets.length + i; segs.push({ id: q.id, disc: true, x: q.x, y: q.y, z: q.z, dx: 0, dy: 0, dz: 0, l2: 1, l: 0, half: q.r }); file(q.x - q.r - 1.5, q.x + q.r + 1.5, q.z - q.r - 1.5, q.z + q.r + 1.5, segs.length - 1); });
    const none = [], near = (x, z) => grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || none;

    // Depth inside the nearest edge (positive inside, at most -1.5 outside) without the streets `skip` accepts.
    function depth(x, z, skip) {
        let best = -1.5;
        for (const k of near(x, z)) {
            const g = segs[k];
            if (skip && skip(g.id)) continue;
            const u = x - g.x, v = z - g.z, t = g.disc ? 0 : Math.max(0, Math.min(1, (u * g.dx + v * g.dz) / g.l2)), d = g.half + (g.taper || 0) * t - Math.hypot(u - t * g.dx, v - t * g.dz);
            if (d > best) best = d;
        }
        return best;
    }
    // Height of the paving at a point, or null. `only` limits it to some streets.
    const ids = new Int32Array(24), ds = new Float64Array(24), ys = new Float64Array(24);
    function heightAt(x, z, only, slack = 0) {
        let n = 0;
        for (const k of near(x, z)) {
            const g = segs[k];
            if (only && !only(g.id)) continue;
            const u = x - g.x, v = z - g.z, t = g.disc ? 0 : Math.max(0, Math.min(1, (u * g.dx + v * g.dz) / g.l2)), d = g.half + (g.taper || 0) * t + slack - Math.hypot(u - t * g.dx, v - t * g.dz);
            if (d < 0) continue;
            let i = 0; while (i < n && ids[i] !== g.id) i++;
            if (i === n) { if (n === 24) continue; n++; ids[i] = g.id; ds[i] = -1; }
            if (d > ds[i]) { ds[i] = d; ys[i] = g.y + g.dy * t; }
        }
        if (!n) return null;
        if (n === 1) return ys[0];
        let w = 0, y = 0;
        for (let i = 0; i < n; i++) { const q = Math.min(1, ds[i] / 1.6), f = (q * q + 1e-6) * (ids[i] >= streets.length ? 6 : 1); w += f; y += f * ys[i]; }
        return y / w;
    }
    // The street a point lies deepest in: { id, d, y, i, t } (i, t: segment and place on it).
    function owner(x, z, skip) {
        let best = null, bd = 0;
        for (const k of near(x, z)) {
            const g = segs[k];
            if (skip && skip(g.id)) continue;
            const u = x - g.x, v = z - g.z, t = g.disc ? 0 : Math.max(0, Math.min(1, (u * g.dx + v * g.dz) / g.l2)), d = g.half + (g.taper || 0) * t - Math.hypot(u - t * g.dx, v - t * g.dz);
            if (d >= bd) { bd = d; best = { id: g.id, d, y: g.y + g.dy * t, i: g.i, t }; }
        }
        return best;
    }
    return { streets, squares, segs, depth, heightAt, owner, near };
}
// Point and unit direction of a street at s metres.
export function along(st, s) {
    const S = st.S; let a = 0, b = S.length - 1;
    s = Math.max(0, Math.min(S[b], s));
    while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; }
    const p = st.p[a], q = st.p[a + 1], l = S[a + 1] - S[a] || 1, t = (s - S[a]) / l;
    return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, z: p[2] + (q[2] - p[2]) * t, dx: (q[0] - p[0]) / l, dz: (q[2] - p[2]) / l, i: a, t };
}
