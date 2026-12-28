// T-055: how a body bends when it staggers, falls, lies, gets up, runs or shakes its fist. No clips: 20 numbers a person (SHAPE) lie over
// whatever clip runs. body.js works out the clip, bend() turns its joints on, then the lowest point is set on the ground.
import { JOINTS, again, jointAt, pose } from './body.js';

// Degrees. lean: the whole body forward (+90 lies on the face, -90 on the back), tilt: to its left, spine and neck: forward, arm and
// hip: raised to the front, armOut and hipOut: away from the body, elbow and knee: bent. ground 0..1: how much the lowest point is held on the ground.
export const SHAPE = ['lean', 'tilt', 'spine', 'neck', 'armL', 'armOutL', 'elbowL', 'armR', 'armOutR', 'elbowR', 'hipL', 'hipOutL', 'kneeL', 'hipR', 'hipOutR', 'kneeR', 'footL', 'footR', 'ground', 'twist'];
export const SIZE = SHAPE.length;
const make = o => Float32Array.from(SHAPE, k => o[k] || 0), both = o => { const r = {}; for (const k in o) if (SHAPE.includes(k)) r[k] = o[k]; else { r[k + 'L'] = o[k]; r[k + 'R'] = o[k]; } return make(r); };
export const STAND = make({}), POSES = {
    // Onto the back: the feet go first, the arms reach forward; and up again by sitting and squatting.
    backGo: make({ lean: -38, spine: 24, neck: 22, armL: 62, armOutL: 28, elbowL: 34, armR: 48, armOutR: 40, elbowR: 22, hipL: 44, kneeL: 38, hipR: 24, kneeR: 20, ground: 1 }),
    backLie: make({ lean: -88, spine: -12, neck: 5, armL: -5, armOutL: 62, elbowL: -14, armR: -14, armOutR: 30, elbowR: -10, hipL: 18, hipOutL: 12, kneeL: 34, hipR: 3, hipOutR: 12, kneeR: 6, footL: -14, footR: -28, ground: 1 }),
    backSit: make({ lean: -41, spine: 30, neck: 12, armL: -19, armOutL: 26, elbowL: 3, armR: -18, armOutR: 24, elbowR: 3, hipL: 93, hipOutL: 12, kneeL: 103, hipR: 73, hipOutR: 14, kneeR: 62, footL: 29, footR: 44, ground: 1 }),
    squat: both({ lean: 34, spine: 20, neck: -28, arm: 52, armOut: 10, elbow: 30, hip: 112, hipOut: 10, knee: 118, foot: 26, ground: 1 }),
    // Onto the face: the hands catch it; and up over hands and one knee.
    faceGo: make({ lean: 40, spine: 10, neck: -26, armL: 78, armOutL: 16, elbowL: 30, armR: 88, armOutR: 22, elbowR: 24, hipL: 6, kneeL: 38, hipR: -8, kneeR: 16, ground: 1 }),
    faceLie: make({ lean: 90, neck: -8, armL: 160, armOutL: 30, armR: -4, armOutR: 34, elbowR: 12, hipL: 5, hipOutL: 14, kneeL: 4, hipR: -2, hipOutR: 20, kneeR: 12, footL: 41, footR: -8, ground: 1 }),
    faceUp: make({ lean: 80, spine: 4, neck: -34, armL: 90, armOutL: 8, elbowL: 6, armR: 89, armOutR: 8, elbowR: 6, hipL: 72, kneeL: 88, hipR: 80, kneeR: 82, footL: 10, footR: 40, ground: 1 }),
    kneel: make({ lean: 10, spine: 18, neck: -22, armL: 44, elbowL: 40, armR: 58, elbowR: 46, hipL: 104, kneeL: 87, hipR: 24, kneeR: 104, footL: 6, footR: 27, ground: 1 }),
    // Where there is no room to lie: down on the seat, over the knees.
    heap: make({ lean: -38, spine: 46, neck: 34, armL: 34, armOutL: 12, elbowL: 70, armR: 26, armOutR: 16, elbowR: 78, hipL: 98, hipOutL: 14, kneeL: 118, hipR: 88, hipOutR: 20, kneeR: 113, footL: 17, footR: 16, ground: 1 }),
    // In the air.
    fly: make({ lean: -58, spine: 16, neck: 10, armL: 96, armOutL: 48, elbowL: 24, armR: 40, armOutR: 78, elbowR: 30, hipL: 58, hipOutL: 14, kneeL: 48, hipR: 18, hipOutR: 20, kneeR: 66, ground: 1 }),
    flyFace: make({ lean: 62, spine: -12, neck: -22, armL: 118, armOutL: 40, elbowL: 26, armR: 84, armOutR: 60, elbowR: 38, hipL: -14, hipOutL: 12, kneeL: 58, hipR: 22, hipOutR: 16, kneeR: 34, ground: 1 }),
    // On the feet. Pushed from the front, from behind; the fist; both hands up.
    reel: make({ lean: -13, spine: -8, neck: 10, armL: 34, armOutL: 34, elbowL: 40, armR: 22, armOutR: 44, elbowR: 30, hipL: 4, kneeL: 14, hipR: -32, kneeR: 22, ground: 1 }),
    trip: make({ lean: 15, spine: 12, neck: -14, armL: 46, armOutL: 24, elbowL: 34, armR: 30, armOutR: 36, elbowR: 26, hipL: 42, kneeL: 30, hipR: -2, kneeR: 16, ground: 1 }),
    fist: make({ lean: 5, spine: 8, neck: -4, armL: 6, armOutL: 24, elbowL: 38, armR: 98, armOutR: 14, elbowR: 74, hipL: 5, hipR: 5 }),
    shrink: both({ lean: -4, spine: 14, neck: 12, arm: 58, armOut: 6, elbow: 112, hip: 2, knee: 8, ground: 1 }),
    run: both({ lean: 13, spine: 6, neck: -10, arm: 4, armOut: 9, elbow: 78, hip: 10, knee: 8, ground: 0.6 }),
    panic: both({ lean: 10, spine: 2, neck: -6, arm: 128, armOut: 26, elbow: 46, hip: 8, knee: 8, ground: 0.6 })
};
// The same with left and right changed over, for every second person; not the fist, which react.js shakes.
for (const k in POSES) if (k !== 'fist') { const a = POSES[k]; a.other = Float32Array.from(SHAPE, (n, i) => n === 'tilt' || n === 'twist' ? -a[i] : a[SHAPE.indexOf(n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n)]); }
export function between(out, a, b, k) { k = k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k); for (let i = 0; i < SIZE; i++) out[i] = a[i] + (b[i] - a[i]) * k; return out; }

// ---- running: the steps of a walking clip made larger. Where the thighs are in each clip: two rows of 25 angles, degrees to the front.
const N = 24, scratch = new Float32Array(JOINTS * 12), P0 = [0, 0, 0], P1 = [0, 0, 0], tables = new Map();
function thighs(clips, body, clip) {
    let t = tables.get(clip); if (t) return t; tables.set(clip, t = new Float32Array(2 * N + 2));
    for (let i = 0; i <= N; i++) { pose(scratch, 0, clips.parent, body, clip, clip.seconds * i / N * 0.9999, null, 0, 0); for (let s = 0; s < 2; s++) { jointAt(14 + 4 * s, P0); jointAt(15 + 4 * s, P1); t[s * (N + 1) + i] = Math.atan2(P1[2] - P0[2], P0[1] - P1[1]) * 57.3; } }
    return t;
}
export function stride(out, clips, p, k) {
    const c = p.a; if (!c.travel || !c.loop) return; const T = thighs(clips, p.body, c), f = p.ta % c.seconds / c.seconds * N, i = Math.min(N - 1, f | 0), u = f - i;
    for (let s = 0; s < 2; s++) {
        const o = s * (N + 1), a = T[o + i] + (T[o + i + 1] - T[o + i]) * u, rise = (T[o + i + 1] - T[o + i]) * N;      // degrees a cycle: positive while the leg swings forward
        out[10 + 3 * s] += a * 0.75 * k; out[12 + 3 * s] += Math.max(0, Math.min(1, rise / 160)) * 58 * k; out[7 - 3 * s] += a * 0.9 * k;
    }
}

// ---- the joints. Turned about the axes of the upright person (x to the left, y up, z ahead); the turns add up from joint to joint.
const turn = new Float32Array(JOINTS * 9), from = new Float32Array(JOINTS * 3), D = new Float32Array(9), RAD = Math.PI / 180, ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const PARENT = [-1, 0, 1, 2, 3, 4, 4, 6, 7, 8, 4, 10, 11, 12, 1, 14, 15, 16, 1, 18, 19, 20, 9, 22, 9, 24, 9, 26, 13, 28, 13, 30, 13, 32];
function rotate(ax, az, ay = 0) {      // about x, then about z, then about y
    const a = Math.cos(ax * RAD), b = Math.sin(ax * RAD), c = Math.cos(az * RAD), d = Math.sin(az * RAD), e = Math.cos(ay * RAD), f = Math.sin(ay * RAD), x1 = -d * a, x2 = d * b, y1 = c * a, y2 = -c * b;
    D[0] = e * c; D[1] = e * x1 + f * b; D[2] = e * x2 + f * a; D[3] = d; D[4] = y1; D[5] = y2; D[6] = -f * c; D[7] = -f * x1 + e * b; D[8] = -f * x2 + e * a;
}
function angles(j, S) {
    switch (j) {
        case 0: rotate(S[0], -S[1], S[19]); return true;
        case 2: case 3: rotate(S[2] / 2, 0); return true;
        case 4: case 5: rotate(S[3] / 2, 0); return true;
        case 7: rotate(-S[4], S[5]); return true; case 8: rotate(-S[6], 0); return true;
        case 11: rotate(-S[7], -S[8]); return true; case 12: rotate(-S[9], 0); return true;
        case 14: rotate(-S[10], S[11]); return true; case 15: rotate(S[12], 0); return true; case 16: rotate(S[16], 0); return true;
        case 18: rotate(-S[13], -S[14]); return true; case 19: rotate(S[15], 0); return true; case 20: rotate(S[17], 0); return true;
    } return false;
}
// What can touch the ground: joint, how far from it (upright, metres), how thick.
const TOUCH = [[5, 0, 0.11, 0.02, 0.105], [5, 0, 0.03, 0.05, 0.09], [3, 0, 0.1, -0.02, 0.12], [2, 0, 0, 0, 0.12], [0, 0, -0.03, -0.03, 0.125], [8, 0, 0, 0, 0.05], [12, 0, 0, 0, 0.05], [9, 0, -0.08, 0, 0.035], [13, 0, -0.08, 0, 0.035], [15, 0, 0, 0.01, 0.065], [19, 0, 0, 0.01, 0.065], [16, 0, 0, -0.05, -1], [20, 0, 0, -0.05, -1], [17, 0, 0, 0.05, -1], [21, 0, 0, 0.05, -1]];
const soles = new Float32Array(4), FEET = [16, 20, 17, 21];
let person = null, ground = null;
export const lowest = { y: 0, points: new Float32Array(TOUCH.length * 3) };      // of the last bent body, for the tests: points on the skin nearest the ground, the person's own axes
function bend(w) {
    const S = person.bend; for (let j = 0; j < JOINTS; j++) { from[j * 3] = w[j * 12 + 3]; from[j * 3 + 1] = w[j * 12 + 7]; from[j * 3 + 2] = w[j * 12 + 11]; }
    // The soles are as thick as they are high in the clip, so that a standing body stays where it is.
    for (let k = 0; k < 4; k++) soles[k] = Math.max(0.015, Math.min(0.13, from[FEET[k] * 3 + 1]));
    for (let j = 0; j < JOINTS; j++) {
        const p = PARENT[j], t = j * 9, o = j * 12, q = p * 9; const own = angles(j, S);
        for (let r = 0; r < 9; r += 3) { const a = p < 0 ? ONE[r] : turn[q + r], b = p < 0 ? ONE[r + 1] : turn[q + r + 1], c = p < 0 ? ONE[r + 2] : turn[q + r + 2]; if (own) { turn[t + r] = a * D[0] + b * D[3] + c * D[6]; turn[t + r + 1] = a * D[1] + b * D[4] + c * D[7]; turn[t + r + 2] = a * D[2] + b * D[5] + c * D[8]; } else { turn[t + r] = a; turn[t + r + 1] = b; turn[t + r + 2] = c; } }
        if (p >= 0) { const x = from[j * 3] - from[p * 3], y = from[j * 3 + 1] - from[p * 3 + 1], z = from[j * 3 + 2] - from[p * 3 + 2]; for (let r = 0; r < 3; r++) w[o + r * 4 + 3] = w[p * 12 + r * 4 + 3] + turn[q + r * 3] * x + turn[q + r * 3 + 1] * y + turn[q + r * 3 + 2] * z; }
        for (let c = 0; c < 3; c++) { const x = w[o + c], y = w[o + 4 + c], z = w[o + 8 + c]; w[o + c] = turn[t] * x + turn[t + 1] * y + turn[t + 2] * z; w[o + 4 + c] = turn[t + 3] * x + turn[t + 4] * y + turn[t + 5] * z; w[o + 8 + c] = turn[t + 6] * x + turn[t + 7] * y + turn[t + 8] * z; }
    }
    const hold = S[18]; if (!(hold > 0)) return; let low = 1e9; const s = Math.sin(person.yaw), c = Math.cos(person.yaw), L = lowest.points;
    for (let k = 0; k < TOUCH.length; k++) {
        const [j, a, b, d, thick] = TOUCH[k], t = j * 9, o = j * 12, x = w[o + 3] + turn[t] * a + turn[t + 1] * b + turn[t + 2] * d, z = w[o + 11] + turn[t + 6] * a + turn[t + 7] * b + turn[t + 8] * d; let y = w[o + 7] + turn[t + 3] * a + turn[t + 4] * b + turn[t + 5] * d - (thick < 0 ? soles[k - 11] : thick);
        L[k * 3] = x; L[k * 3 + 1] = y; L[k * 3 + 2] = z; if (ground) y -= ground(person, person.x + x * c + z * s, person.z - x * s + z * c); if (y < low) low = y;
    }
    low *= hold; for (let j = 0; j < JOINTS; j++) w[j * 12 + 7] -= low; for (let k = 0; k < TOUCH.length; k++) L[k * 3 + 1] -= low; lowest.y = low;
}
// After pose() of the same person. floor(p, x, z): the ground there against that under the person, metres.
export function bent(out, at, p, floor) { person = p; ground = floor; again(out, at, p.body, bend); person = null; }
