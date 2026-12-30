// T-057: what of the castle and of the cable car stops a car, a person and the camera: upright boxes [x, z, half length, half thickness, yaw,
// foot, top] in the world. Lists of numbers, no three.js. A box is as long as its wall; index.js puts bodies only into those near by.
import { CASTLE, LOW, HIGH, BASTION, GATE, COURT, EXIT, FOUNTAIN, STAIR, ROUND, WARD, BLOCKS, DRUMS, POSTS, TUBS, BOLLARDS, CABLE, TOWERS, PLAZAS, TERRACE, onCable, PLAZA_POSTS, KIOSK } from './summit.js';
import { groundAt, rim, bollards, plazaLevel } from './land.js';

const hyp = Math.hypot, PI = Math.PI, OX = CASTLE.x, OZ = CASTLE.z;
// The camera stops in front of the first of them between it and the player, as in the towns.
export function clampCamera(list, p, sx, sy, sz) {
    const dx = p.x - sx, dy = p.y - sy, dz = p.z - sz; let best = 1; if (dx * dx + dy * dy + dz * dz > 900) return false;
    for (let n = 0; n < list.length; n++) {
        const w = list[n], ox = w[0] - sx, oz = w[1] - sz, far = w[2] + w[3] + 30; if (Math.abs(ox) > far || Math.abs(oz) > far) continue; const c = Math.cos(w[4]), s = Math.sin(w[4]), u = -ox * c + oz * s, v = -ox * s - oz * c, du = dx * c - dz * s, dv = dx * s + dz * c;
        for (let q = 0; q < 3; q++) {
            const pad = q === 0 ? 0.5 : q === 1 ? 0.25 : 0.05; let a = 0, b = 1, out = false;
            for (let e = 0; e < 3; e++) { const o = e === 0 ? u : e === 1 ? v : sy - (w[5] + w[6]) / 2, d = e === 0 ? du : e === 1 ? dv : dy, h = e === 0 ? w[2] + pad : e === 1 ? w[3] + pad : (w[6] - w[5]) / 2; if (Math.abs(o) > h) out = true; if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) b = -1; continue; } const g = (-h - o) / d, k = (h - o) / d; a = Math.max(a, Math.min(g, k)); b = Math.min(b, Math.max(g, k)); }
            if (!out) continue; if (a < b) best = Math.min(best, a); break;
        }
    }
    if (best >= 1) return false; p.x = sx + dx * best; p.y = sy + dy * best; p.z = sz + dz * best; const left = best * hyp(dx, dy, dz); if (left < 1.4) p.y += (1.4 - left) * 0.5; return true;
}
// open: with the halls of palace/ the buildings are hollow; that part has the walls of its own.
export function walls(open = false) {
    const out = [], add = (x, z, hx, hz, yaw, y0, y1) => out.push([x, z, hx, hz, yaw, y0, y1]);
    // Of the castle, in its own axes.
    const box = (x0, z0, x1, z1, y0, y1) => add(OX + (x0 + x1) / 2, OZ + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y0, y1);
    const round = (x, z, r, y0, y1) => { const h = r * 0.924; for (const a of [0, PI / 4]) add(OX + x, OZ + z, h, h, a, y0, y1); };
    // A wall from a to b whose thickness lies between d0 and d1 to the outside (to the right of the way with side = 1).
    const wall = (a, b, d0, d1, side, y0, y1, more = 0.25) => { const u = b[0] - a[0], v = b[1] - a[1], l = hyp(u, v), nx = v / l * side, nz = -u / l * side, m = (d0 + d1) / 2; add(OX + (a[0] + b[0]) / 2 + nx * m, OZ + (a[1] + b[1]) / 2 + nz * m, l / 2 + more, (d1 - d0) / 2, -Math.atan2(v, u), y0, y1); };
    const arc = (x, z, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + r * Math.cos(a), z + r * Math.sin(a)]; }), chain = (P, d0, d1, side, y0, y1) => { for (let i = 1; i < P.length; i++) wall(P[i - 1], P[i], d0, d1, side, y0, y1); }, deg = PI / 180;
    const B = BASTION, R = B.r + B.wall, foot = LOW - 11; chain(arc(B.x, B.z, R, 193.4 * deg, 381 * deg, 22), -0.4, 0.9, 1, foot, LOW + 2); chain(arc(B.x, B.z, R, 154 * deg, 161 * deg, 1), -0.4, 0.9, 1, foot, LOW + 2); for (const a of [161.6, 192.2]) { const u = B.x + (R - 0.35) * Math.cos(a * deg), v = B.z + (R - 0.35) * Math.sin(a * deg); box(u - 1, v - 1, u + 1, v + 1, foot, LOW + 3.8); }
    round(B.gx, B.gz, 1.55, LOW - 1, LOW + 5.6); { const H = arc(B.gx, B.gz, 2.6, 0, 2 * PI, 10); chain(H, -0.3, 0.3, 1, LOW - 1, LOW + 0.95); }
    const G = GATE, w = G.half, T = LOW + 27; for (const s of [-1, 1]) { const lo = Math.min(s * w, s * G.x), hi = Math.max(s * w, s * G.x); box(lo, G.z0 - 0.3, hi, G.z1 + 0.3, foot, LOW + 16); const a = Math.min(s * w, s * 5.9), b = Math.max(s * w, s * 5.9); box(a, G.z0 - 1.85, b, G.z1 + 1.45, foot, T); } box(-w, G.z0 - 1.6, w, G.z1 + 1.2, LOW + G.high, T);
    for (const [x, z, r] of ROUND) round(x, z, r + 0.35, foot, LOW + 30);
    const C = COURT.x, top = LOW + 9.1; box(-C - 2.5, G.z1 - 0.6, -C, 11, foot, top); box(C, G.z1 - 0.6, C + 2.5, EXIT.z - 5, foot, top); box(C, EXIT.z + 5, C + 2.5, 15.6, foot, top);
    for (const s of [-1, 1]) { const a = EXIT.z + s * EXIT.half, b = EXIT.z + s * 5.5; box(EXIT.x0, Math.min(a, b), EXIT.x1 + 0.1, Math.max(a, b), foot, LOW + 18); } box(EXIT.x0, EXIT.z - EXIT.half, EXIT.x1, EXIT.z + EXIT.half, LOW + EXIT.high, LOW + 18);
    // The terrace above the court, the cheeks of the stair with their pedestals.
    const S = STAIR, n = 6; box(-14.2, S.z1 - 0.35, S.x - S.half, S.z1 + 0.15, LOW - 1, HIGH + 1.15); box(S.x + S.half, S.z1 - 0.35, 22, S.z1 + 0.15, LOW - 1, HIGH + 1.15);
    for (const s of [-1, 1]) { const a = S.x + s * S.half, b = a + s * 0.95; for (let i = 0; i < n; i++) { const z0 = S.z0 + (S.z1 - S.z0) * i / n, z1 = S.z0 + (S.z1 - S.z0) * (i + 1) / n; box(Math.min(a, b), z0, Math.max(a, b), z1, LOW - 1, LOW + (HIGH - LOW) * (i + 0.6) / n + 1.0); } box(Math.min(a, b) - 0.2, S.z0 - 1.6, Math.max(a, b) + 0.2, S.z0 + 0.1, LOW - 1, LOW + 3.5); }
    for (const x of BOLLARDS) box(x - 0.2, S.z0 - 2.3, x + 0.2, S.z0 - 1.9, LOW - 1, LOW + 1); const F = FOUNTAIN; round(F.x, F.z, F.r + 0.3, LOW - 1, LOW + 0.95); round(F.x, F.z, 1.7, LOW, LOW + 5);
    const tall = { tower: 0.75, wing: 0.35, palace: 0.62, east: 0.35 }; for (const [name, x0, z0, x1, z1, h] of open ? [] : BLOCKS) { const e = tall[name]; box(x0 - e, z0 - e, x1 + e, z1 + e, name === 'tower' ? foot : HIGH - 2, HIGH + h); } for (const [name, x, z, r, h] of DRUMS) if (!open || name !== 'stairs') round(x, z, r + 0.35, LOW - 11, HIGH + h);
    if (!open) for (const s of [-1, 1]) box(10 + s * 2.95 - 0.5, 34 - 1.95, 10 + s * 2.95 + 0.5, 34, HIGH, HIGH + 9);      // the porch of the palace
    { const L = WARD; chain(L, -0.35, 1.7, 1, HIGH - 24, HIGH + 2.05); }
    for (const [x, y, z] of POSTS) box(x - 0.16, z - 0.16, x + 0.16, z + 0.16, y - 1, y + 4.4); for (const [x, z] of TUBS) box(x - 0.55, z - 0.55, x + 0.55, z + 0.55, HIGH - 1, HIGH + 2.6);

    // ---- the cable car. In the axes of a station: a along the line away from its wheel to the front, b to the right of that.
    for (const [far, y] of [[0, CABLE.low], [1, CABLE.high]]) {
        const at = (a, b) => far ? onCable(CABLE.len - a, -b) : onCable(a, b), put = (a0, b0, a1, b1, y0, y1) => { const [x, z] = at((a0 + a1) / 2, (b0 + b1) / 2); add(x, z, (a1 - a0) / 2, (b1 - b0) / 2, -Math.atan2(CABLE.az, CABLE.ax), y0, y1); }, h = CABLE.half, f = CABLE.front, k = CABLE.back, base = y - 6;
        put(-k, h - 0.3, f, h + 0.1, base, y + 6.6); put(-k - 0.1, -0.6, -k + 0.3, h, base, y + 6.6); for (const a of [-5.8, 0.6, 7, 13]) for (const b of [-h + 0.2, h - 0.2]) put(a - 0.22, b - 0.22, a + 0.22, b + 0.22, base, y + 6.6);
        put(f - 0.5, -h, f - 0.2, -4.35, base, y + 1.1); put(f - 0.5, -1.2, f - 0.2, 1.2, base, y + 1.1); put(f - 0.5, 4.2, f - 0.2, h, base, y + 1.1); put(0, -1.4, 5.6, 1.4, base, y + 3.2); put(-1.1, -1.1, 0, 1.1, base, y + 3.2); put(7.4, -h, f, -h + 0.25, base, y + 1.1); put(-k, -h, -3.2, -h + 0.25, base, y + 1.1);
    }
    for (const [a] of TOWERS) { const [x, z] = onCable(a, 0), y = groundAt(x, z); add(x, z, 0.9, 0.9, -Math.atan2(CABLE.az, CABLE.ax), y - 3, y + 14); }
    for (const p of PLAZAS) for (const [a, b, y] of rim(p)) { const u = b[0] - a[0], v = b[1] - a[1], l = hyp(u, v); add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2 + 0.1, 0.24, -Math.atan2(v, u), y - 4, y + 1.05); }
    for (const [x, z, , h] of PLAZA_POSTS) { const y = groundAt(x, z); add(x, z, h > 1 ? 0.16 : 0.13, h > 1 ? 0.16 : 0.13, 0, y - 2, y + 1.6 + h); }
    for (const p of PLAZAS) for (const [x, z] of bollards(p)) { const y = plazaLevel(p, x, z); add(x, z, 0.17, 0.17, 0, y - 1, y + 1); }
    for (const [x, z, a, y] of KIOSK) add(x, z, 1.5, 1.2, a, y - 1, y + 3.4);
    { const y = CABLE.high; add(TERRACE.x, TERRACE.z, 0.5, 0.5, 0, y - 1, y + 9); }
    return out;
}
