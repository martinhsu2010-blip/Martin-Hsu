// T-055: who touches whom. Circles against the player and against every car that moves, within 40 m of the player; a car's way since
// the last frame is tested as a whole, so that a fast one cannot jump over somebody. What comes of a touch is actor.hit() alone.
import { MASS } from './actor.js';

const hyp = (x, z) => Math.sqrt(x * x + z * z), REACH = 40, BODY = 0.3, LOSS = { aside: 0.01, stagger: 0.02, down: 0.05, thrown: 0.08 };      // share of its speed a car loses to one person
export const FAST = 25 / 3.6;

export function createContact({ actors, vehicles, scare, knock }) {
    const known = new Map(), H = { source: null, kind: '', point: { x: 0, y: 0, z: 0 }, impulse: { x: 0, z: 0 }, damage: 0 }, near = [], stats = { tests: 0, touches: 0, cars: 0 };
    // A car as people see it: x, z, vx, vz; c, s: where it points; half its width, half its length.
    function seen(v) { const e = v.chassisBody.shapes[0]?.halfExtents, b = v.chassisBody.position; return { vehicle: v, x: b.x, z: b.z, vx: 0, vz: 0, c: 1, s: 0, w: e ? e.x : 1.05, l: e ? e.z : 2.28, fresh: true }; }
    function facing(b, q) { const x = 2 * (b.x * b.z + b.w * b.y), z = 1 - 2 * (b.x * b.x + b.y * b.y), l = hyp(x, z) || 1; q.s = x / l; q.c = z / l; }

    // The player on foot ran or walked into somebody: called by index.js, which keeps the two apart. nx, nz: from the person to the player.
    function touch(p, me, speed, nx, nz) {
        H.source = me; H.kind = 'push'; H.point.x = p.x + nx * BODY; H.point.y = p.y + 1.2; H.point.z = p.z + nz * BODY; H.impulse.x = -nx * speed * MASS; H.impulse.z = -nz * speed * MASS; H.damage = speed > 5 ? 4 : 0; return p.actor.hit(H);
    }

    // x, z: the player; dt since the last call.
    const hit = { t: 0, side: false, sign: 1 };
    // The way of a point through a box, both seen from the box: when it comes in, and through which side.
    function through(x0, z0, x1, z1, w, l) {
        const inside = Math.abs(x0) < w && Math.abs(z0) < l; if (inside) { const a = w - Math.abs(x0), b = l - Math.abs(z0); hit.t = 0; hit.side = a < b; hit.sign = hit.side ? Math.sign(x0) || 1 : Math.sign(z0) || 1; return true; }
        const dx = x1 - x0, dz = z1 - z0; let t0 = 0, t1 = 1, side = false, sign = 1;
        for (let k = 0; k < 2; k++) { const p = k ? z0 : x0, d = k ? dz : dx, h = k ? l : w; if (Math.abs(d) < 1e-9) { if (Math.abs(p) >= h) return false; continue; } let a = (-h - p) / d, b = (h - p) / d; if (a > b) { const c = a; a = b; b = c; } if (a > t0) { t0 = a; side = !k; sign = -Math.sign(d); } if (b < t1) t1 = b; if (t0 > t1) return false; }
        hit.t = t0; hit.side = side; hit.sign = sign; return t0 > 0;
    }
    function cars(x, z, dt) {
        stats.tests = stats.cars = 0;
        for (let k = 0; k < vehicles.length; k++) {
            const v = vehicles[k], b = v.chassisBody; let q = known.get(v); if (!q) { known.set(v, q = seen(v)); facing(b.quaternion, q); }
            const x0 = q.x, z0 = q.z, c0 = q.c, s0 = q.s, mx = b.position.x - x0, mz = b.position.z - z0, way = hyp(mx, mz); q.x = b.position.x; q.z = b.position.z; q.vx = b.velocity.x; q.vz = b.velocity.z; facing(b.quaternion, q);
            const speed = hyp(q.vx, q.vz); if (q.fresh) { q.fresh = false; continue; } if (way > 4 + speed * dt * 3 || (q.x - x) ** 2 + (q.z - z) ** 2 > (REACH + 8) ** 2 || speed < 0.25 && way < 0.004) continue;      // set down elsewhere, too far, or at rest
            stats.cars++; near.length = 0; const ahead = speed > FAST ? speed * 1.1 + 6 : 0; const by = actors.nearby(q.x, q.z, Math.max(way + 4, Math.min(ahead, REACH))); for (let i = 0; i < by.length; i++) near.push(by[i]);
            for (let i = 0; i < near.length; i++) {
                const a = near[i], p = a.person; if ((p.x - x) ** 2 + (p.z - z) ** 2 > REACH * REACH || !p.on) continue; const h = b.position.y - p.y; if (h > 1.9 || h < -1) continue; stats.tests++;      // over somebody's head, or on another floor
                // Where the person was and is, seen from where the car was and is.
                const ux = p.x - p.vx * dt - x0, uz = p.z - p.vz * dt - z0, wx = p.x - q.x, wz = p.z - q.z;
                if (!through(ux * c0 - uz * s0, ux * s0 + uz * c0, wx * q.c - wz * q.s, wx * q.s + wz * q.c, q.w + BODY, q.l + BODY)) { if (ahead) warn(p, q, speed, wx, wz); continue; }
                // How fast that side of the car comes on; someone who walks into the door of a passing car is only pushed off.
                const nx = hit.side ? q.c * hit.sign : q.s * hit.sign, nz = hit.side ? -q.s * hit.sign : q.c * hit.sign, on = q.vx * nx + q.vz * nz; let fx, fz, u;
                if (hit.side) { u = Math.max(on, Math.min(1.6, speed * 0.4)); fx = nx; fz = nz; } else if (on > 0) { u = speed; fx = q.vx / (speed || 1); fz = q.vz / (speed || 1); } else { u = 0.4; fx = nx; fz = nz; }
                const k = hit.t, cx = x0 + (q.x - x0) * k, cz = z0 + (q.z - z0) * k; H.source = q; H.kind = 'vehicle'; H.point.x = cx; H.point.y = p.y + 0.6; H.point.z = cz; H.impulse.x = fx * u * MASS; H.impulse.z = fz * u * MASS; H.damage = u > 2.2 ? u * 3 : 0;
                const r = a.hit(H); if (!r) continue; stats.touches++; const loss = 1 - LOSS[r]; b.velocity.x *= loss; b.velocity.z *= loss; q.vx *= loss; q.vz *= loss; if (r !== 'aside') knock(p, q, u);
            }
        }
        if (known.size > vehicles.length + 8) for (const v of known.keys()) if (!vehicles.includes(v)) known.delete(v);
    }
    // A fast car that will pass within an arm's length in the next second.
    function warn(p, q, speed, wx, wz) { const f = (wx * q.vx + wz * q.vz) / speed, s = Math.abs(wx * q.vz - wz * q.vx) / speed; if (f > 0 && f < speed * 1.1 + 3 && f < 26 && s < 2.3) scare(p, q, 0.85); }
    return { cars, touch, stats, known };
}
