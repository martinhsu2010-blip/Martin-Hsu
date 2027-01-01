// T-060 stage B: the player's own body in the cabin of the cable car, and what makes its inside as fine as the other rides': a grab rail with straps, brass
// plates. One walks about in it as before (../hill/ride.js moves the player and the camera); here the figure stands under the eyes of the camera,
// looks where it looks, steps when one walks and takes hold of the nearest strap when one stands.
import { SEATS, restHand } from './seats.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, STRAPS = [-0.85, -0.35, 0.35, 0.85], RING = 1.635, RAIL = 0.94, REACH = 0.8, SIDES = ['L', 'R'];

export function createStand({ THREE: T, seat, camera, body, say }) {
    const room = new T.Matrix4(), frame = new T.Matrix4(), back = new T.Matrix4(), out = new T.Matrix4(), dir = new T.Vector3(), p = new T.Vector3(), strap = new T.Vector3(), best = new T.Vector3(), S = SEATS.cable, hand = () => ({ p: [0, 0, 0], thumb: [0, 0, 1], palm: [0, -1, 0], r: 0.02, curl: 0.25 }), hands = { L: hand(), R: hand() }, hold = { L: 0, R: 0 }, rail = { L: 0, R: 0 }, how = { L: 0, R: 0 }, kept = { L: new T.Vector3(), R: new T.Vector3() }, feet = [[0, 0, 0], [0, 0, 0]], pose = { ...S, feet, hands }, rest = { L: restHand(S, 'L'), R: restHand(S, 'R') };
    let on = false, near = 0.1, walk = 0, pace = 0, still = 0, was = null, heading = 0;
    function open(number) { seat.open('cable', 0, { number, name: say(['Summit Cable Car', '山頂纜車']), notice: say(['Hold the strap', '請握好拉環']), board: 'SUMMIT CABLE CAR' }); near = camera.near; camera.near = 0.08; camera.updateProjectionMatrix(); on = true; was = null; still = 0; hold.L = hold.R = 0; }
    function close() { if (!on) return; on = false; seat.close(); camera.near = near; camera.updateProjectionMatrix(); }
    // ride: of ../hill/ride.js. dt 0: the same frame once more.
    function view(ride, dt, night) {
        const i = ride.inside; if (i < 0) { close(); return; } if (!on) { if (!seat.has('cable', 0)) { seat.ask('cable', 0); return; } open(i + 1); }
        const k = i * 6, P = ride.poses, c = P[k + 3], s = P[k + 4]; room.makeRotationY(Math.atan2(-s, c)); room.setPosition(P[k], P[k + 1], P[k + 2]); seat.place(room, night);
        // Where he stands in the cabin, and how fast he walks there.
        back.copy(room).invert(); p.copy(camera.position).applyMatrix4(back); if (dt > 0) { const v = was ? Math.hypot(p.x - was.x, p.z - was.z) / dt : 0; pace += (clamp(v / 1.6, 0, 1) - pace) * Math.min(1, dt * 9); walk += v * dt * 4.2; still = pace < 0.12 ? still + dt : 0; (was ||= new T.Vector3()).copy(p); }
        // Who looks down bends his neck: the eyes come before the chest, or he would look into his own collar.
        camera.getWorldDirection(dir); if (Math.hypot(dir.x, dir.z) > 0.05) heading = Math.atan2(dir.x, dir.z); frame.makeRotationY(heading); const e = seat.rider.eye, ex = e.lengthSq() ? e.x : 0, ez = (e.lengthSq() ? e.z : 0.12) - 0.1 + 0.2 * clamp((-dir.y - 0.4) / 0.45, 0, 1), C = Math.cos(heading), N = Math.sin(heading); frame.setPosition(camera.position.x - ex * C - ez * N, camera.position.y - 1.64, camera.position.z + ex * N - ez * C);
        for (let f = 0; f < 2; f++) { const w = walk + f * Math.PI; feet[f][0] = S.feet[f][0]; feet[f][1] = S.feet[f][1] + Math.max(0, Math.cos(w)) * 0.07 * pace; feet[f][2] = S.feet[f][2] + Math.sin(w) * 0.2 * pace; }
        // At a window both hands lie on its rail; else the strap one sees and can reach is taken, with one hand. A hand that finds neither hangs.
        back.copy(frame).invert().multiply(room); let side = null, d = REACH; for (const x of STRAPS) { strap.set(x, RING, 0).applyMatrix4(back); for (const h of SIDES) { const q = h === 'L' ? 1 : -1, far = Math.hypot(strap.x - q * 0.19, strap.y - 1.4, strap.z); if (far < d && strap.z > 0.16 && strap.x * q > -0.1) { d = far; side = h; best.copy(strap); } } }
        out.copy(room).invert().multiply(frame); const o = out.elements; rail.L = rail.R = 0; for (const h of SIDES) { const q = (h === 'L' ? 1 : -1) * 0.21, x = o[0] * q + o[12], z = o[2] * q + o[14], u = o[8], v = o[10], t = Math.min(Math.abs(u) > 1e-3 ? (Math.sign(u) * 1.3 - x) / u : 9, Math.abs(v) > 1e-3 ? (Math.sign(v) * 0.9 - z) / v : 9), door = v > 0 && Math.abs(z + v * t - 0.9) < 0.02 && Math.abs(x + u * t) < 0.72; if (t > 0.1 && t < 0.56 && !door) rail[h] = t; }
        const window_ = rail.L && rail.R;
        for (const h of SIDES) {
            const x = h === 'L' ? 1 : -1, g = hands[h], r = rest[h], want = still > 0.35 && (window_ || side === h) ? 1 : 0; if (want) { if (hold[h] < 0.05) how[h] = window_ ? 1 : 0; if (how[h] === (window_ ? 1 : 0)) { if (window_) kept[h].set(x * 0.21, RAIL, rail[h] - 0.02); else kept[h].copy(best); } else hold[h] *= 0.8; }
            hold[h] += ((want && how[h] === (window_ ? 1 : 0) ? 1 : 0) - hold[h]) * Math.min(1, dt * 4.5); const u = hold[h], swing = -x * Math.sin(walk) * 0.12 * pace, w = how[h]; g.p[0] = r.p[0] + (kept[h].x - r.p[0]) * u; g.p[1] = r.p[1] + (kept[h].y - r.p[1]) * u; g.p[2] = r.p[2] + swing + (kept[h].z - r.p[2] - swing) * u + 0.12 * Math.sin(u * Math.PI);
            // Round a strap the palm looks ahead, on a rail it looks down.
            g.thumb[0] = r.thumb[0] + (-x - r.thumb[0]) * u; g.thumb[1] = 0; g.thumb[2] = r.thumb[2] * (1 - u); g.palm[0] = r.palm[0] * (1 - u); g.palm[1] = (w ? -1 : -0.25) * u; g.palm[2] = (w ? 0.15 : 1) * u; g.r = 0.02 + (w ? 0.006 : -0.0115) * u; g.curl = 0.25 + (w ? 0.45 : 0.75) * u;
        }
        pose.nod = 0; seat.rider.sit(pose, frame); seat.rider.head(false);
    }
    return { view, close, hold, get on() { return on; }, frame };
}
