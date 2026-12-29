// T-057: the cabins of the cable car: where each of them is at any moment, how one steps in, rides and gets off again. No three.js here;
// index.js draws what `poses` holds.
//
// The rope is a loop and all cabins follow the same timetable, each a tenth of a round behind the one before. In a station a cabin comes in
// on the open side, stops with open doors, creeps round the great wheel and goes out on the other side.
import { CABLE, onCable, ropeAt } from './summit.js';

export const CABINS = 10, POSE = 6, BOX = { long: 1.42, wide: 1.0, door: 0.62 };      // a pose: x, floor, z, cosine and sine of its way, how far the doors are open
const PI = Math.PI, FAST = 7.5, SLOW = 1.1, PUSH = 1.1, HOLD = 11, SLIDE = 0.9, R = CABLE.side, TURN = PI * R, HALF = CABLE.stop + TURN + CABLE.len - CABLE.stop;      // metres from stop to stop
// Seconds and metres from one stop to the next, a row for each quarter of a metre.
const N = Math.round(HALF * 4), TIMES = new Float32Array(N + 1); { const go = CABLE.stop + TURN + 9, end = HALF - 11, v = s => Math.min(FAST, Math.sqrt(SLOW * SLOW + 2 * PUSH * Math.max(0, Math.min(s - go, end - s))), Math.sqrt(0.02 + 2 * 0.45 * Math.min(s, HALF - s))); for (let i = 1; i <= N; i++) TIMES[i] = TIMES[i - 1] + HALF / N / v((i - 0.5) / N * HALF); }
export const RUN = TIMES[N], ROUND = 2 * (HOLD + RUN);
// Cabin i after t seconds: into P from place k on. Gives back the station where it stands (0 harbour, 1 summit) or -1.
export function pose(i, t, P, k = 0) {
    let u = (t + i * ROUND / CABINS) % ROUND; if (u < 0) u += ROUND; const up = u < ROUND / 2; if (!up) u -= ROUND / 2; let s = 0, door = 0; const stand = u < HOLD;
    if (stand) door = Math.max(0, Math.min(1, (u - 0.7) / SLIDE, (HOLD - 0.7 - u) / SLIDE)); else { const w = u - HOLD; let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; if (TIMES[m] <= w) a = m; else b = m; } s = (a + Math.min(1, (w - TIMES[a]) / (TIMES[a + 1] - TIMES[a]))) * HALF / N; }
    // From the harbour: a along the line from the middle of its wheel, b to the right. From the summit the same, seen from there.
    let a, b, c, d; if (s < CABLE.stop) { a = CABLE.stop - s; b = -R; c = -1; d = 0; } else if (s < CABLE.stop + TURN) { const w = (s - CABLE.stop) / R; a = -R * Math.sin(w); b = -R * Math.cos(w); c = -Math.cos(w); d = Math.sin(w); } else { a = s - CABLE.stop - TURN; b = R; c = 1; d = 0; }
    if (!up) { a = CABLE.len - a; b = -b; c = -c; d = -d; } const { ax, az } = CABLE; P[k] = CABLE.A[0] + ax * a - az * b; P[k + 1] = ropeAt(Math.max(0, Math.min(CABLE.len, a))) - CABLE.hang; P[k + 2] = CABLE.A[1] + az * a + ax * b; P[k + 3] = ax * c - az * d; P[k + 4] = az * c + ax * d; P[k + 5] = door; return stand ? up ? 0 : 1 : -1;
}
// Where one waits for a cabin: before the open doors, in the harbour (0) and on the summit (1); and the way to look.
export const waiting = far => { const [x, z] = far ? onCable(CABLE.len - CABLE.stop, R + BOX.wide + 1.4) : onCable(CABLE.stop, -R - BOX.wide - 1.4), [u, v] = far ? onCable(CABLE.len - CABLE.stop, R) : onCable(CABLE.stop, -R); return [x, z, Math.atan2(u - x, v - z)]; };

export function createRide({ player = null, state = null, onBoard = null } = {}) {
    const now = new Float32Array(CABINS * POSE), before = new Float32Array(CABINS * POSE), at = new Int8Array(CABINS), FEET = 1.22, BODY = 0.36, EYES = 1.64, stats = { boarded: 0, left: 0 }; let clock = 0, inside = -1, last = -1;
    const place = t => { for (let i = 0; i < CABINS; i++) at[i] = pose(i, t, now, i * POSE); }; place(0); before.set(now);
    const put = (x, y, z) => { const b = player, dx = x - b.position.x, dy = y - b.position.y, dz = z - b.position.z; b.position.x = x; b.position.y = y; b.position.z = z; for (const q of [b.previousPosition, b.interpolatedPosition]) if (q) { q.x += dx; q.y += dy; q.z += dz; } b.aabbNeedsUpdate = true; };
    const on = () => player && (!state || state.mode === 'FOOT');
    // Run by the frame, after the body has moved by itself. What is drawn is `before`: the player's figure was put in its place before the
    // cabin moved on, and both must agree.
    function update(dt) {
        dt = Math.min(0.1, Math.max(0, dt)); before.set(now); clock = (clock + dt) % ROUND; place(clock); if (!on()) { inside = -1; return; }
        const p = player.position, L = BOX.long, W = BOX.wide;
        if (inside >= 0) {
            const k = inside * POSE, c = before[k + 3], s = before[k + 4], dx = p.x - before[k], dz = p.z - before[k + 2]; let u = dx * c + dz * s, v = -dx * s + dz * c, h = p.y - before[k + 1] - FEET;
            if (Math.abs(u) > 4 || Math.abs(v) > 4 || Math.abs(h) > 4) { inside = -1; return; }      // called away: a journey on the map, a new start
            const open = now[k + 5] > 0.75 && Math.abs(u) < BOX.door - 0.1; if (open && v > W + 0.12) { inside = -1; stats.left++; return; }
            u = Math.max(-L + BODY, Math.min(L - BODY, u)); v = Math.max(-W + BODY, Math.min(open ? 9 : W - BODY, v)); h = Math.max(0, Math.min(0.5, h)); const C = now[k + 3], S = now[k + 4]; put(now[k] + u * C - v * S, now[k + 1] + FEET + h, now[k + 2] + u * S + v * C); if (h < 0.02 && player.velocity.y < 0) player.velocity.y = 0; return;
        }
        for (let i = 0; i < CABINS; i++) {
            const k = i * POSE, dx = p.x - now[k], dz = p.z - now[k + 2]; if (dx * dx + dz * dz > 9) continue; const h = p.y - FEET - now[k + 1]; if (h < -2.6 || h > 2.4) continue; const c = now[k + 3], s = now[k + 4], u = dx * c + dz * s, v = -dx * s + dz * c, a = Math.abs(u) - L - BODY, b = Math.abs(v) - W - BODY; if (a > 0 || b > 0) continue;
            // Through the open door; else its walls push one aside, away from the wheel.
            if (now[k + 5] > 0.75 && Math.abs(u) < BOX.door - 0.05 && v > 0 && Math.abs(h) < 0.7) { if (v < W - 0.1) { inside = last = i; stats.boarded++; if (onBoard) onBoard(at[i] === 0); } return; }
            let U = u, V = v; if (at[i] >= 0 && a > b && Math.abs(u) > BOX.door) U = Math.sign(u) * (L + BODY); else V = (v < -0.3 ? -1 : 1) * (W + BODY); put(now[k] + U * c - V * s, p.y, now[k + 2] + U * s + V * c); return;
        }
    }
    // The floor of the cabin one rides in, for a body that stands in it.
    function floorAt(x, z, yRef) { if (inside < 0 || yRef !== yRef) return null; for (const Q of [now, before]) { const k = inside * POSE, dx = x - Q[k], dz = z - Q[k + 2], u = dx * Q[k + 3] + dz * Q[k + 4], v = -dx * Q[k + 4] + dz * Q[k + 3]; if (Math.abs(u) < BOX.long + 0.1 && Math.abs(v) < BOX.wide + 0.2 && yRef > Q[k + 1] - 0.4 && yRef < Q[k + 1] + 3) return Q[k + 1]; } return null; }
    // The camera of one who rides: at his eyes, for a cabin has no room behind him; in the cabin as it is drawn. Its near plane hides his figure.
    function eye(p) { if (inside < 0) return false; const k = inside * POSE, q = player.position, dx = q.x - now[k], dz = q.z - now[k + 2], c = now[k + 3], s = now[k + 4], u = Math.max(-0.94, Math.min(0.94, dx * c + dz * s)), v = Math.max(-0.32, Math.min(0.63, -dx * s + dz * c)), C = before[k + 3], S = before[k + 4]; p.x = before[k] + u * C - v * S; p.y = before[k + 1] + Math.min(1.93, q.y - FEET - now[k + 1] + EYES); p.z = before[k + 2] + u * S + v * C; return true; }
    return { update, floorAt, eye, stats, poses: before, now, at, get inside() { return inside; }, get last() { return last; }, get clock() { return clock; }, set clock(t) { clock = t; place(clock); before.set(now); }, leave() { inside = -1; } };
}
