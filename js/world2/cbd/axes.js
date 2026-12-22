// T-032 L3a-3: local axes for structures and signs. No imports, so both pieces.js and signs.js can use it.
// The structure's own axes: u along local x, v along local z (its front), y above the pavement.
export function axes(g, e, w) {
    const ry = e.ry || 0, c = Math.cos(ry), s = Math.sin(ry), P = (u, y, v) => [e.x + u * c + v * s, w + y, e.z - u * s + v * c];
    return { P, box: (u, y, v, hx, hy, hz, m, faces = 'frblt', turn = 0) => { const p = P(u, y, v); g.box(p[0], p[1], p[2], hx, hy, hz, m, ry + turn, faces); },
        cyl: (u, y, v, r0, r1, h, n, m, cap = true, phase = 0) => { const p = P(u, y, v); g.cylinder(p[0], p[1], p[2], r0, r1, h, n, m, cap, ry + phase); },
        quad: (a, b, d, f, m, uv) => g.quad(P(...a), P(...b), P(...d), P(...f), m, uv),
        // Seen from both sides.
        card: (a, b, d, f, m, uv) => { g.quad(P(...a), P(...b), P(...d), P(...f), m, uv); g.quad(P(...b), P(...a), P(...f), P(...d), m, uv && [uv[1], uv[0], uv[3], uv[2]]); },
        // Square bar of half thickness r from p to q.
        bar: (p, q, r, m) => {
            const A = P(...p), B = P(...q), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d), f = d.map(t => t / l), up = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
            let a = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const n = Math.hypot(...a); a = a.map(t => t / n * r);
            const b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]], at = (O, i, j) => [O[0] + a[0] * i + b[0] * j, O[1] + a[1] * i + b[1] * j, O[2] + a[2] * i + b[2] * j];
            for (const [i, j, k, h] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) g.quad(at(A, k, h), at(A, i, j), at(B, i, j), at(B, k, h), m);
        } };
}
