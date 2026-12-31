// T-059 stage B: cars on the roads of the desert. Like ../../resort/highway.js (lanes sampled once, one instanced mesh a kind), but each route is
// a loop, out on the right and back on the other side, so that no car ever appears or vanishes on the road; and they keep their distance, slow
// down in the town and stop for the player, the player's car and at the zebras while somebody waits there.
import { ROAD, JOINS } from '../plan.js';
import { along, nearest } from '../line.js';
import { ZEBRAS } from './plan.js';

const hyp = Math.hypot, STEP = 2, TOWN = [170, 910];
export const KINDS = ['sedan', 'pickup', 'fins'];
const HUB = nearest(ROAD.canyon, 206, -1402.8).q; void JOINS;
// [road, from, to, metres from the middle, cars]
export const ROUTES = [['main', 15, ROAD.main.len - 18, 3.2, 13], ['canyon', 17, HUB - 26, 3.1, 6], ['flats', 24, ROAD.flats.len - 17, 2.5, 8]];
// Rows [x, y, z, highest speed]; `floor` gives the height of the paving.
export function lanes(floor) {
    return ROUTES.map(([id, q0, q1, o]) => {
        const r = ROAD[id], P = [], at = (q, u) => { const p = along(r, q); P.push([p.x + p.nx * u, p.z + p.nz * u, id === 'main' && q > TOWN[0] && q < TOWN[1] ? 9 : id === 'main' ? 14 : 21]); }, e = o + 0.5;
        for (let q = q0; q < q1; q += STEP) at(q, o); const turn = (q, s) => { const p = along(r, q); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI, u = s * o * Math.cos(a), v = s * o * Math.sin(a) * e / o; P.push([p.x + p.nx * u + p.tx * v, p.z + p.nz * u + p.tz * v, 3.4]); } };
        turn(q1, 1); for (let q = q1 - STEP; q > q0; q -= STEP) at(q, -o); turn(q0, -1);
        // One car's length apart all along, no faster than the bend allows, slowing down in time.
        const n = P.length, out = [], A = []; let l = 0; const L = [0]; for (let i = 1; i <= n; i++) { const a = P[i - 1], b = P[i % n]; l += hyp(b[0] - a[0], b[1] - a[1]); L.push(l); } const m = Math.round(l / STEP); for (let k = 0, i = 0; k < m; k++) { const s = l * k / m; while (L[i + 1] < s) i++; const t = (s - L[i]) / (L[i + 1] - L[i] || 1), a = P[i], b = P[(i + 1) % n]; A.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.min(a[2], b[2])]); }
        for (let k = 0; k < m; k++) { const a = A[(k + m - 2) % m], b = A[k], c = A[(k + 2) % m], w = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]), t = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); b[2] = Math.min(b[2], Math.max(3, Math.sqrt(2.6 * 4 / Math.max(t, 0.004)))); }
        for (let e = 0; e < 2; e++) for (let k = m - 1; k >= 0; k--) A[k][2] = Math.min(A[k][2], Math.sqrt(A[(k + 1) % m][2] ** 2 + 2 * 1.9 * STEP)); for (const [x, z, v] of A) { const y = floor(x, z); out.push(x, y, z, v); } return Float32Array.from(out);
    });
}
// The cars themselves: no drawing here. `block(x, z)` is told where each is; stops: what they stop for, [x, z, metres round it, on (0, 1)] ...
export function fleet(rows, share) {
    const cars = [], routes = rows.map((a, i) => { const n = a.length / 4, count = Math.max(2, Math.round(ROUTES[i][4] * share)), line = []; for (let k = 0; k < count; k++) { const c = { a, n, s: (k + 0.35 * ((k * 7) % 3)) / count * n * STEP, v: 8, kind: (k * 5 + i) % 3, tone: (k * 7 + i * 3) % 12, x: 0, y: 0, z: 0, ry: 0, pitch: 0, wait: 0 }; line.push(c); cars.push(c); } return { a, n, line, len: n * STEP }; });
    // Where a route passes the zebras of the main street.
    const zebras = ZEBRAS.map(q => { const p = along(ROAD.main, q); return { x: p.x, z: p.z, tx: p.tx, tz: p.tz, want: 0, since: 0, rest: 0, open: false, s: [] }; }); const M = routes[0]; for (let i = 0; i < M.n; i++) for (const z of zebras) { const d = (M.a[i * 4] - z.x) * z.tx + (M.a[i * 4 + 2] - z.z) * z.tz; if (Math.abs(d) <= STEP / 2 && hyp(M.a[i * 4] - z.x, M.a[i * 4 + 2] - z.z) < 5) { if (!z.s.length || Math.abs(z.s.at(-1) - i * STEP) > 8) z.s.push(i * STEP); } }
    let clock = 0; const gapTo = (from, to, len) => { const d = to - from; return d < 0 ? d + len : d; };
    function pose(c) { const u = c.s / STEP, i = Math.floor(u) % c.n, j = (i + 1) % c.n, t = u - Math.floor(u), a = c.a, X = i * 4, Z = j * 4, back = ((i + c.n - 1) % c.n) * 4, on = ((j + 1) % c.n) * 4; c.x = a[X] + (a[Z] - a[X]) * t; c.y = a[X + 1] + (a[Z + 1] - a[X + 1]) * t; c.z = a[X + 2] + (a[Z + 2] - a[X + 2]) * t; const dx = (a[Z] - a[back]) * (1 - t) + (a[on] - a[X]) * t, dz = (a[Z + 2] - a[back + 2]) * (1 - t) + (a[on + 2] - a[X + 2]) * t, dy = (a[Z + 1] - a[back + 1]) * (1 - t) + (a[on + 1] - a[X + 1]) * t; c.ry = Math.atan2(dx, dz); c.pitch = Math.atan2(dy, hyp(dx, dz)); }
    cars.forEach(pose);
    return {
        cars, routes, zebras,
        // Asked by a pedestrian at the kerb each time it looks: from then on cars stop, and it goes once none is close. While anybody walks they
        // stay; after a while no more may start, so that the cars get their turn.
        go(i) { const z = zebras[i]; if (clock < z.rest) return false; z.want = Math.max(z.want, clock + 3); if (!z.open) return false; if (!z.since) z.since = clock; if (clock - z.since > 9) { z.rest = z.want + 14; z.since = 0; return false; } z.want = clock + 23; return true; },
        step(dt, stops) {
            clock += dt; for (const r of routes) {
                r.line.sort((a, b) => a.s - b.s); const L = r.line; for (let k = 0; k < L.length; k++) {
                    const c = L[k], ahead = L[(k + 1) % L.length]; let v = c.a[(Math.floor(c.s / STEP) % c.n) * 4 + 3], room = gapTo(c.s, ahead.s, r.len) - 7.6;
                    if (r === M) for (const z of zebras) if (z.want > clock) for (const s of z.s) { const g = gapTo(c.s, s, r.len) - 6; if (g > -1.5 && g < 60 && g > c.v * c.v / 9) room = Math.min(room, Math.max(0, g)); }
                    for (const o of stops) { if (!o[3]) continue; const dx = o[0] - c.x, dz = o[1] - c.z; if (dx * dx + dz * dz > 2600) continue; const i0 = Math.floor(c.s / STEP); for (let i = 1; i < 22; i++) { const q = ((i0 + i) % c.n) * 4; if ((c.a[q] - o[0]) ** 2 + (c.a[q + 2] - o[1]) ** 2 < (o[2] + 1.35) ** 2) { room = Math.min(room, Math.max(0, i * STEP - c.s % STEP - 3.8)); break; } } }
                    v = Math.min(v, Math.sqrt(Math.max(0, 2 * 3.2 * room))); c.v = v > c.v ? Math.min(v, c.v + 2.2 * dt) : Math.max(v, c.v - 7.5 * dt); c.s = (c.s + Math.min(c.v * dt, Math.max(0, room))) % r.len; pose(c);
                }
            }
            for (const z of zebras) { if (z.want < clock) { z.open = false; z.since = 0; continue; } z.open = !cars.some(c => { const d = hyp(c.x - z.x, c.z - z.z); return d < 4.5 || d < 26 && c.v > 2.2 && (z.x - c.x) * Math.sin(c.ry) + (z.z - c.z) * Math.cos(c.ry) > 0; }); }
        }
    };
}
