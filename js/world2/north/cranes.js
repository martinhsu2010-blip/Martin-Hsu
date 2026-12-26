// T-046: the quay cranes and the yard gantries. Frame of a quay crane: x along the quay, y up from the paving, z out to sea,
// the quay face at z = 0; frame of a gantry: its middle, x along the stacks.
import { KIND, FRAME, at, mul, tiltX, apply } from './geo.js';
import { SIGN } from './paint.js';
import { PORT, RAIL, GANTRY, BOX } from './plan.js';

export const RED = 0xa93218, STEEL = 0x5c646b, DARK = 0x2a2d30, YEL = 0xe0a823, WHITE = 0xe9e7df;
const RW = PORT.face - RAIL.sea, RL = PORT.face - RAIL.land, W = 9, TOP = 43, GIRDER = TOP + 1.9, HX = 3.1, HINGE = 1.5, REACH = 50, APEX = [68, RW - 2];

// Everything that is the same on all four.
export function body(g) {
    const C = RED;
    for (const z of [RW, RL]) {
        g.beam([-12.5, 3.3, z], [12.5, 3.3, z], 1.3, 1.7, C, 0, true);
        for (const s of [-1, 1]) {
            g.beam([s * W, 4, z], [s * W, TOP, z], 1.5, 1.7, C); g.box(s * W, 4.6, z, 2.1, 0.9, 2.3, C); g.box(s * W, 15, z, 2.0, 2.6, 2.2, C);
            // Stiffener plates on the legs: they catch the light and break the long faces.
            if (g.near) for (const y of [9, 21.5, 28, 34.5]) g.box(s * W, y, z, 1.6, 0.12, 1.8, C);
            g.box(s * 10.2, 1.95, z, 5.6, 1.0, 0.8, DARK);
            for (const e of [-1.5, 1.5]) {
                g.box(s * 10.2 + e, 1.25, z, 2.4, 0.8, 0.95, 0x3b3f43);
                for (const w of [-0.62, 0.62]) { g.of(KIND.STEEL, () => g.cyl(s * 10.2 + e + w, 0.5, z, 0.44, 0.32, 0x4b4844, 16, 'z')); if (g.near) g.small(() => g.cyl(s * 10.2 + e + w, 0.5, z, 0.16, 0.5, DARK, 8, 'z')); }
            }
            g.box(s * 13.4, 1.2, z, 0.5, 0.7, 0.7, YEL); g.of(KIND.RUBBER, () => g.cyl(s * 13.75, 1.2, z, 0.22, 0.3, DARK, 10, 'x'));
        }
        g.beam([-W, 15.2, z], [W, 15.2, z], 1.2, 1.9, C); g.beam([-W, TOP, z], [W, TOP, z], 1.3, 1.9, C);
    }
    for (const s of [-1, 1]) {
        g.beam([s * W, 15.2, RW], [s * W, 15.2, RL], 1.3, 2.1, C); g.beam([s * W, TOP - 0.4, RW], [s * W, TOP - 0.4, RL], 1.1, 1.5, C);
        g.beam([s * W, 16.5, RW - 1], [s * W, TOP - 1.5, RL + 1], 0.85, 0.85, C, 14); g.beam([s * W, 16.5, RL + 1], [s * W, 29, (RW + RL) / 2 - 0.4], 0.7, 0.7, C, 14);
        g.box(s * W, 29.2, (RW + RL) / 2, 0.5, 2.6, 2.6, C);
        g.rail([s * (W + 1.3), 16.3, RW], [s * (W + 1.3), 16.3, RL]); g.box(s * (W + 0.95), 16.2, (RW + RL) / 2, 0.7, 0.06, 31, STEEL);
    }
    // The girder over the quay with its walkways and the rails of the trolley.
    const y = GIRDER, back = -53;
    for (const s of [-1, 1]) {
        g.beam([s * HX, y, back], [s * HX, y, HINGE], 1.05, 2.1, C, 0, true); g.box(s * HX * 0.72, y - 1.2, (back + 2) / 2, 0.3, 0.16, -back, 0x7e7a74);
        g.box(s * (HX + 1.05), y + 0.3, (back + 2) / 2, 1, 0.06, -back, STEEL); g.rail([s * (HX + 1.5), y + 0.33, back + 0.5], [s * (HX + 1.5), y + 0.33, 1]);
        if (g.near) for (let z = back + 2; z < 1; z += 4) g.beam([s * HX, y - 0.4, z], [s * (HX + 1.5), y + 0.28, z], 0.1, 0.1, C, 3);
    }
    for (let z = back + 1; z < 1; z += 7.2) { g.beam([-HX, y + 0.5, z], [HX, y + 0.5, z], 0.5, 0.7, C); if (g.near && z + 7.2 < 1) g.beam([-HX, y + 0.5, z], [HX, y + 0.5, z + 7.2], 0.16, 0.16, C, 4); }
    // A-frame.
    const [yA, zA] = APEX;
    for (const s of [-1, 1]) { g.beam([s * W, TOP + 0.5, RW], [s * 3, yA, zA], 1.0, 1.2, C); g.beam([s * 3, yA, zA], [s * W, TOP + 0.5, RL], 0.62, 0.62, C, 12); g.beam([s * 6, (TOP + yA) / 2, RW - 1], [s * 6, TOP + 1, -19], 0.4, 0.4, C, 10); }
    g.beam([-3.6, yA, zA], [3.6, yA, zA], 1.3, 1.5, C, 0, true); g.beam([-6.3, 54, RW - 0.8], [6.3, 54, RW - 0.8], 0.7, 0.9, C);
    g.box(0, yA + 0.9, zA, 8.2, 0.08, 2.6, STEEL);
    for (const s of [-1, 1]) { g.rail([-4.1, yA + 0.95, zA + s * 1.3], [4.1, yA + 0.95, zA + s * 1.3]); g.rail([s * 4.1, yA + 0.95, zA - 1.3], [s * 4.1, yA + 0.95, zA + 1.3]); g.cyl(s * 1.4, yA + 1.7, zA, 0.75, 0.3, DARK, 18, 'x'); }
    g.beam([0, yA + 1, zA], [0, yA + 5, zA], 0.12, 0.12, WHITE, 6); g.lamp(0, yA + 5.1, zA, 0.3, 0.35, 0.3, 0xff3a22, 1.1);
    // Machinery house.
    g.of(KIND.CLEAN, () => { g.box(0, y + 4.4, -40, 9, 6.2, 15, WHITE); g.box(0, y + 7.65, -40, 9.5, 0.3, 15.5, 0xb9b6ac); g.box(2.5, y + 2.4, -32.45, 1, 2.1, 0.08, 0x49545c); });
    if (g.near) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -45.6 + i * 2.25, f = s > 0 ? 'XyYzZ' : 'xyYzZ'; if (i > 3) g.pane(s * 4.55, y + 5.4, z, 0.08, 1.2, 1.5, f, 200); else { g.box(s * 4.55, y + 5.4, z, 0.08, 1.5, 1.5, 0x6c7278, f); g.small(() => { for (let k = 0; k < 5; k++) g.box(s * 4.62, y + 4.85 + k * 0.28, z, 0.08, 0.06, 1.45, 0x9aa0a4, f); }); } }
    else for (const s of [-1, 1]) for (const z of [-44.5, -40, -35.5]) g.box(s * 4.55, y + 5.4, z, 0.08, 1.4, 3, 0x5a6167, s > 0 ? 'X' : 'x');
    for (const s of [-1, 1]) g.rail([s * 4.6, y + 7.8, -47.5], [s * 4.6, y + 7.8, -32.5]);
    g.box(-2, y + 8.4, -36, 2, 1.1, 2, STEEL); g.cyl(1.5, y + 8.4, -43, 0.5, 1.2, STEEL, 14);
    // Name boards, load plates.
    g.sign(SIGN.port, 0, 15.2, RW + 0.63, 16.4, 1.42); g.sign(SIGN.port, 0, 15.2, RL - 0.63, 16.4, 1.42, Math.PI); for (const s of [-1, 1]) g.sign(SIGN.swl, s * (W + 0.66), 15.2, -19, 6.1, 1.4, s * Math.PI / 2);
    // Stairs up the landward leg, cable reel, cabinet.
    g.stairs(W + 3.4, RL - 0.1, 4, TOP, STEEL, YEL); g.box(W + 1.4, 4, RL, 3, 0.06, 1.8, STEEL);
    g.cyl(-W - 2.2, 7.2, RL, 2.1, 0.5, YEL, 28, 'x'); g.of(KIND.RUBBER, () => g.cyl(-W - 2.2, 7.2, RL, 1.62, 0.62, 0x1d2022, 24, 'x')); g.cyl(-W - 2.2, 7.2, RL, 0.5, 0.8, YEL, 14, 'x'); if (g.near) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI, c = Math.cos(a) * 1.9, d = Math.sin(a) * 1.9; for (const o of [-0.34, 0.34]) g.beam([-W - 2.2 + o, 7.2 - c, RL - d], [-W - 2.2 + o, 7.2 + c, RL + d], 0.09, 0.05, YEL); } g.of(KIND.CLEAN, () => g.box(-W + 1.9, 5.6, RL, 2, 2.4, 1.3, 0xb9bdbd));
    for (const s of [-1, 1]) for (const z of [RW - 1.4, -14, -24, RL + 1.4]) { g.box(s * (W - 1), 13.9, z, 0.7, 0.3, 0.55, DARK); g.lamp(s * (W - 1), 13.72, z, 0.58, 0.06, 0.42); }
}

const hinge = up => mul(at(0, GIRDER, HINGE), tiltX(-up));
export function boom(g) {
    const C = RED;
    for (const s of [-1, 1]) {
        g.beam([s * HX, 0, 0], [s * HX, 0, REACH], 0.95, 1.9, C, 0, true); g.box(s * HX * 0.72, -1.1, REACH / 2, 0.3, 0.16, REACH, 0x7e7a74); g.box(s * (HX + 1), 0.3, REACH / 2, 0.9, 0.06, REACH, STEEL);
        g.rail([s * (HX + 1.42), 0.33, 0.4], [s * (HX + 1.42), 0.33, REACH]); if (g.near) for (let z = 3; z < REACH; z += 4) g.beam([s * HX, -0.4, z], [s * (HX + 1.42), 0.28, z], 0.1, 0.1, C, 3); g.box(s * HX, 1.5, 0, 0.5, 1.4, 1.1, C);
    }
    for (let z = 5; z <= REACH; z += 7.4) { g.beam([-HX, 0.4, z], [HX, 0.4, z], 0.45, 0.65, C); if (z + 7 < REACH) g.beam([-HX, 0.5, z], [HX, 0.5, z + 7.4], 0.16, 0.16, C, 4); }
    g.box(0, 0, REACH, 2 * HX + 1, 1.7, 0.5, C); g.rail([-HX - 1, 0.8, REACH + 0.3], [HX + 1, 0.8, REACH + 0.3]); for (const s of [-1, 1]) g.lamp(s * HX, 1.3, REACH - 0.2, 0.3, 0.3, 0.3, 0xff3a22, 1.1);
    for (const z of [10, 22, 34, 46]) for (const s of [-1, 1]) { g.box(s * (HX + 0.1), -1.25, z, 0.75, 0.28, 0.55, DARK); g.lamp(s * (HX + 0.1), -1.42, z, 0.62, 0.06, 0.44); }
}

// What differs: stays, trolley with cab and spreader, the number.
export function own(g, c) {
    const C = RED, y = GIRDER, up = c.boom, [yA, zA] = APEX, F = hinge(up);
    [20, 43].forEach((z, i) => [-1, 1].forEach(s => {
        const v = apply(F, [s * HX, 1, z]), a = [s * 3, yA + 0.2, zA + 0.5];
        if (!up) { for (const o of [-0.16, 0.16]) g.beam([a[0] + o, a[1], a[2]], [v[0] + o, v[1], v[2]], 0.2, 0.2, C, g.near ? 6 : 3); for (const t of [0.33, 0.66]) g.box(a[0] + (v[0] - a[0]) * t, a[1] + (v[1] - a[1]) * t, a[2] + (v[2] - a[2]) * t, 0.7, 0.5, 0.6, DARK); }
        else { const m = [a[0], Math.min(a[1], v[1]) - 6 + i * 3, (a[2] + v[2]) / 2 + 4]; g.beam(a, m, 0.2, 0.2, C, 6); g.beam(m, v, 0.2, 0.2, C, 6); }
    }));
    const ty = y - 1.0, tz = c.trolley, hook = c.hook;
    g.box(0, ty + 0.1, tz, 5.0, 0.7, 5.4, 0x4a5157); for (const s of [-1, 1]) { g.rail([s * 2.4, ty + 0.45, tz - 2.6], [s * 2.4, ty + 0.45, tz + 2.6]); g.cyl(s * 1.2, ty + 0.9, tz, 0.45, 0.5, DARK, 14, 'x'); }
    // The driver's cab under the trolley.
    g.of(KIND.CLEAN, () => { g.box(1.7, ty - 1.7, tz + 4.1, 2.1, 0.16, 2.6, WHITE); g.box(1.7, ty - 0.1, tz + 4.1, 2.2, 0.2, 2.7, WHITE); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(1.7 + a, ty - 0.9, tz + 4.1 + b * 1.22, 0.12, 1.6, 0.12, WHITE); });
    g.pane(1.7, ty - 0.9, tz + 4.1, 1.95, 1.5, 2.4, 'xXzZ', 150);
    for (const a of [-1.6, 1.6]) for (const b of [-0.8, 0.8]) g.beam([a, ty, tz + b], [a, hook + 0.9, tz + b], g.near ? 0.06 : 0.09, 0.06, 0x1a1c1e, 3);
    spreader(g, hook, tz);
    for (const [x, z, r] of [[-1.2, -32.42, 0], [-1, -47.58, Math.PI]]) g.sign(SIGN['q' + c.id], x, y + 5.3, z, 4.6, 1.5, r); for (const s of [-1, 1]) g.sign(SIGN['q' + c.id], s * W, 10.6, RW + 0.92, 1.35, 0.44);
}
export function spreader(g, y, z, c = YEL) {
    g.box(0, y + 0.7, z, 4.6, 0.5, 1.9, c); g.box(0, y + 0.25, z, 12, 0.34, 0.5, c);
    for (const a of [-1, 1]) { g.box(a * 5.95, y + 0.2, z, 0.35, 0.4, 2.44, c); if (g.near) g.small(() => { for (const b of [-1, 1]) g.box(a * 6.1, y - 0.1, z + b * 1.15, 0.1, 0.5, 0.12, DARK); }); }
}
export const place = c => at(c.x, PORT.level, PORT.face, Math.PI);
export const boomAt = c => mul(place(c), hinge(c.boom));
export function farCrane(g, c) { g.push(place(c)); body(g); own(g, c); g.pop(); g.push(boomAt(c)); boom(g); g.pop(); }

// Yard gantry on tyres.
export function gantry(g, c) {
    const C = 0xe2a51e, HZ = GANTRY.half, X = 4.2, H = GANTRY.high, tz = c.row, h = c.hook;
    g.push(at(c.x, PORT.level, GANTRY.z));
    for (const s of [-1, 1]) {
        for (const t of [-1, 1]) {
            g.beam([t * X, 1.8, s * HZ], [t * (X - 0.9), H, s * HZ], 0.75, 0.8, C);
            for (const e of [-0.75, 0.75]) { g.of(KIND.RUBBER, () => g.cyl(t * (X + 0.3) + e, 0.75, s * HZ, 0.75, 0.55, 0x17191b, 20, 'z')); g.cyl(t * (X + 0.3) + e, 0.75, s * HZ, 0.34, 0.6, 0xc9c4b4, 12, 'z'); }
            g.box(t * (X + 0.3), 1.5, s * HZ, 2.6, 0.5, 0.9, 0x33383c);
        }
        g.beam([-X - 1, 2.2, s * HZ], [X + 1, 2.2, s * HZ], 0.8, 0.9, C, 0, true); g.beam([-X, 11, s * HZ], [X, 11, s * HZ], 0.3, 0.35, C); g.beam([-X, 11, s * HZ], [X - 1, H - 1, s * HZ], 0.22, 0.22, C, 8); g.beam([X, 11, s * HZ], [-X + 1, H - 1, s * HZ], 0.22, 0.22, C, 8);
        g.beam([-X + 1, H + 0.4, s * (HZ + 1.3)], [X - 1, H + 0.4, s * (HZ + 1.3)], 0.4, 0.9, C); g.box(0, H - 0.2, s * (HZ - 1), 6, 0.15, 0.2, C); g.lamp(0, H - 0.4, s * (HZ - 1), 0.8, 0.1, 0.5);
        g.beam([0, H + 1, s * (HZ + 1.2)], [0, H + 3.4, s * (HZ + 1.2)], 0.1, 0.1, C, 4); g.lamp(0, H + 3.5, s * (HZ + 1.2), 0.24, 0.28, 0.24, 0xff9a1e, 0.8);
    }
    for (const t of [-1, 1]) { g.beam([t * (X - 0.9), H + 0.4, -HZ - 1.5], [t * (X - 0.9), H + 0.4, HZ + 1.5], 0.75, 1.5, C, 0, true); g.rail([t * (X - 0.2), H + 1.15, -HZ - 1.4], [t * (X - 0.2), H + 1.15, HZ + 1.4]); g.sign(SIGN.yard, t * (X - 0.51), H + 0.4, -3, 4.4, 1.0, t * Math.PI / 2); g.lamp(t * 2.4, H - 0.5, tz - 1.5, 0.5, 0.1, 0.4); }
    // Trolley, cab, spreader; power pack and stairs.
    g.box(0, H + 1.6, tz, 6.4, 0.7, 3.8, STEEL); g.of(KIND.CLEAN, () => { g.box(-1.4, H + 2.7, tz, 2, 1.5, 2.2, WHITE); g.box(2.1, H - 0.5, tz - 2.9, 1.9, 0.2, 2.1, WHITE); g.box(2.1, H - 2.65, tz - 2.9, 1.9, 0.16, 2.1, WHITE); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(2.1 + a * 0.86, H - 1.6, tz - 2.9 + b * 0.96, 0.1, 2, 0.1, WHITE); });
    g.cyl(1.5, H + 2.5, tz, 0.6, 2.2, DARK, 16, 'x'); g.pane(2.1, H - 1.6, tz - 2.9, 1.7, 2, 1.9, 'xXzZ', 150);
    for (const a of [-1.5, 1.5]) for (const b of [-0.8, 0.8]) g.beam([a, H + 1.3, tz + b], [a, h + 0.9, tz + b], 0.06, 0.06, 0x1a1c1e, 3);
    spreader(g, h, tz, C);
    g.of(KIND.CLEAN, () => g.box(-X - 1.9, 3.8, -HZ, 1.6, 2.6, 1.7, 0xdcd8cc)); g.box(-X - 1.9, 3.6, -HZ - 0.87, 1.1, 1.4, 0.06, 0x6c7278); g.stairs(X + 2.6, HZ, 2.4, 14.5, STEEL, YEL);
    g.pop();
}
export { FRAME, BOX };
