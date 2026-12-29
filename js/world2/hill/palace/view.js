// T-057 stage C: the camera in the halls. It stands behind the shoulder of the one who walks, nearer than out of doors, and never where there
// is no air (plan.js): the line from the head to it is followed in small steps, a ball round the camera must fit everywhere on it.
import { air, solids, cellAt, OX, OZ, OY, T, TOWER } from './plan.js';

const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const FAR = 3.7, BALL = 0.3, HEAD = 0.52, NEAR = 0.15;      // how far behind; the ball; the head above the middle of the body; near plane
const STEP = 0.07, thing = b => ({ x: b[0], z: b[1], a: b[2], b: b[3], thin: b[2] < 0.36 && b[3] < 0.36, c: Math.cos(b[4]), s: Math.sin(b[4]), y0: b[5], y1: b[6], r: hyp(b[2], b[3]) }), THINGS = solids().filter(b => b[7] === 1).map(thing);
// The walls and towers round the ward (../walls.js, places in the world).
const OWN = THINGS.length;
export function addWalls(list) { cx = NaN; THINGS.length = OWN; for (const w of list) THINGS.push(thing([w[0] - OX, w[1] - OZ, w[2], w[3], w[4], w[5] - OY, w[6] - OY])); }
const close = []; let cx = NaN, cy = 0, cz = NaN;
// Columns and large furniture near the walker.
function gather(x, y, z) { if ((x - cx) ** 2 + (z - cz) ** 2 < 0.25 && Math.abs(y - cy) < 1) return; cx = x; cy = y; cz = z; close.length = 0; for (const t of THINGS) if (hyp(t.x - x, t.z - z) < FAR + 1.6 + t.r && y > t.y0 - 6 && y < t.y1 + 6) close.push(t); }
let thin = false;      // what hit() found is a slim column: the line may pass behind it, the camera may not stay in it
const hit = (x, y, z, m) => { thin = false; for (let i = 0; i < close.length; i++) { const t = close[i]; if (y < t.y0 - m || y > t.y1 + m) continue; const u = x - t.x, v = z - t.z; if (Math.abs(u * t.c - v * t.s) < t.a + m && Math.abs(u * t.s + v * t.c) < t.b + m) { thin = t.thin; return true; } } return false; };
export const free = (x, y, z, m = BALL) => { thin = false; return air(x, y, z, m) && !hit(x, y, z, m * 0.8); };
// Metres of free way from a in the direction d. One who stands at a wall has less room round the head than the ball needs: it grows on the way.
export function reach(ax, ay, az, dx, dy, dz, far) { let q = 0; for (let e = STEP; e <= far + 1e-6; e += STEP) { const m = Math.min(BALL, 0.12 + e * 0.5); if (free(ax + dx * e, ay + dy * e, az + dz * e, m)) q = e; else if (!thin) return q; } return q; }

// Whether one is in the halls or on the terrace: there this camera is at work. (Castle axes, y of the middle of the body.)
export const indoors = (x, y, z) => cellAt(x, y, z) !== '' || y > T && hyp(x - TOWER.x, z - TOWER.z) < 9.5;

export function createView() {
    const now = { on: false, w: 0, u: 0, v: 0, d3: FAR, yaw: NaN, head: HEAD, turn: 0, far: FAR, lift: 0, y: NaN, x: 0, z: 0, d: 0 }, LIFTS = [0, 0.35, 0.7, 1.0]; let dirX = 0, dirY = 0, dirZ = 1;
    const lifted = (yaw, pitch, l) => { const p = Math.min(1.25, pitch + l), c = Math.cos(p); dirX = Math.sin(yaw) * c; dirY = Math.sin(p); dirZ = Math.cos(yaw) * c; };
    // p: where the game wants the camera; target: what it looks at there (both in the world); body: the walker. Writes p, returns the place it looks at.
    const look = { x: 0, y: 0, z: 0 };
    function place(p, sx, sy, sz, body, dt) {
        const x = body.x - OX, y = body.y - OY, z = body.z - OZ, inside = indoors(x, y, z); if (hyp(p.x - sx, p.y - sy, p.z - sz) < 0.05) { now.on = inside; now.w = inside ? 1 : 0; now.d3 = 0; return null; }      // it looks out of his eyes
        const jump = !now.on || hyp(x - now.x, z - now.z) > 4 || Math.abs(y - now.d) > 4; if (jump) { now.w = inside ? 1 : 0; now.y = NaN; now.far = FAR; now.lift = 0; } now.on = true; const q = 1 - Math.exp(-8 * dt); now.u = jump ? 0 : now.u + ((x - now.x) / Math.max(dt, 1e-3) - now.u) * q; now.v = jump ? 0 : now.v + ((z - now.z) / Math.max(dt, 1e-3) - now.v) * q; now.x = x; now.z = z; now.d = y;
        now.w = clamp(now.w + (inside ? dt : -dt) / 0.6, 0, 1); const w = now.w * now.w * (3 - 2 * now.w);
        // Steps are taken smoothly; the way of looking is the player's.
        now.y = now.y === now.y ? clamp(now.y + (y - now.y) * (1 - Math.exp(-14 * dt)), y - 0.35, y + 0.35) : y; const head = HEAD + (1 - w) * (1.55 - HEAD);
        gather(x, y, z); const ax = x, az = z;
        // Under a lintel the head bows, and it begins to before it is there.
        let top = head; for (const t of [0.5, 0.3, 0.15]) { const px = x + now.u * t, pz = z + now.v * t; while (top > 0.3 && !air(px, now.y + top, pz, 0.28, false) && air(px, now.y + 0.2, pz, 0.28, false)) top -= 0.06; }
        now.head += (top - now.head) * (jump ? 1 : 1 - Math.exp(-(top < now.head ? 11 : 4) * dt)); let ay = now.y + now.head; while (ay > now.y + 0.1 && !air(ax, ay, az, 0.24)) ay -= 0.05;
        const vx = p.x - sx, vy = p.y - sy, vz = p.z - sz, l = hyp(vx, vy, vz) || 1, yaw = Math.atan2(vx, vz), t0 = jump || now.yaw !== now.yaw ? 0 : Math.atan2(Math.sin(yaw - now.yaw), Math.cos(yaw - now.yaw)) / Math.max(dt, 1e-3), pitch = Math.asin(clamp(vy / l, -1, 1)), far = Math.min(l, l + (FAR - l) * w);
        // Too near a wall it rises and looks down over the shoulder. The angle changes gently, the distance follows at once inwards, slowly outwards.
        let best = -1, want = 0; for (const q of LIFTS) { if (q && best > 2.3) break; lifted(yaw, pitch, q); const d = reach(ax, ay, az, dirX, dirY, dirZ, far), v = Math.min(d, 2.4) - q * 0.9; if (v > best + 0.12) { best = v; want = q; } }
        now.lift += (want - now.lift) * (jump ? 1 : 1 - Math.exp(-5 * dt)); lifted(yaw, pitch, now.lift); const d = reach(ax, ay, az, dirX, dirY, dirZ, far);
        // A look to both sides: near an edge it starts to come in before the edge is in the way.
        let soft = d; for (const e of [-0.2, 0.2]) { lifted(yaw + e, pitch, now.lift); soft = Math.min(soft, 0.45 * d + 0.55 * Math.max(0.9, reach(ax, ay, az, dirX, dirY, dirZ, far))); }
        // And from where he will be in a moment, at the rate he walks and turns: through a door the camera comes close before the jamb is in the way.
        now.yaw = yaw; now.turn += (clamp(t0, -4, 4) - now.turn) * q; for (const t of [0.14, 0.3, 0.45]) { const px = ax + now.u * t, pz = az + now.v * t; if (!free(px, ay, pz, 0.12)) break; lifted(yaw + now.turn * t, pitch, now.lift); const k = 1 - t; soft = Math.min(soft, (1 - k) * d + k * Math.max(0.9, reach(px, ay, pz, dirX, dirY, dirZ, far))); } lifted(yaw, pitch, now.lift);
        const goal = Math.min(d, soft); now.far = now.far > d ? d : now.far + (goal - now.far) * (jump ? 1 : 1 - Math.exp(-(goal < now.far ? 9 : 3.2) * dt)); const e = Math.max(0.05, Math.min(now.far, d));
        p.x = OX + ax + dirX * e; p.y = OY + ay + dirY * e; p.z = OZ + az + dirZ * e; now.d3 = e; look.x = OX + ax; look.y = OY + ay; look.z = OZ + az; return look;
    }
    return { place, now };
}
