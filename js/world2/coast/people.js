// T-052: people on the beach. What ../people/ asks about the sand (where one walks, how full it is, who rests where) and the
// ways to rest: lying, sunbathing, sitting on a towel, on a lounger, in a deck chair. The poses are worked out here from the
// standing person of models/people/clips.bin and the bones of whoever takes them; no file of its own.
import { beach, layout } from './golden.js';
import { noise } from './shore.js';

const hyp = Math.hypot, ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, JOINTS = 34, W = JOINTS * 4 + 3;
// ---- quaternions [x, y, z, w]
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const unit = v => { const l = hyp(...v) || 1; return v.map(q => q / l); }, inv = q => [-q[0], -q[1], -q[2], q[3]], turnBy = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const spin = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const between = (a, b) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return d < -0.9999 ? [0, 1, 0, 0] : unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + d]); };
const DEG = Math.PI / 180, X = a => turnBy(1, 0, 0, a * DEG), Y = a => turnBy(0, 1, 0, a * DEG);
// Joints of tools/people/cast.mjs: neck 4, head 5; arms 7 upper, 8 fore, 9 hand (left), 11, 12, 13; legs 14 thigh, 15 calf, 16 foot, 17 toe (left), 18 .. 21.
// at: where the pelvis is; root: how the whole body is turned; then where limbs point (left is +x, z is ahead), and further turns.
const POSES = {
    lie: { at: [0, 0.115, -0.05], root: X(-88), aim: [[7, 8, [0.36, 0.03, 0.93]], [8, 9, [0.12, 0.10, 0.99]], [11, 12, [-0.62, -0.08, 0.78]], [12, 13, [0.72, 0.38, 0.55]], [14, 15, [0.09, 0.0, 1]], [15, 16, [0.03, -0.03, 1]], [18, 19, [-0.10, 0.62, 0.78]], [19, 20, [0.02, -0.64, 0.77]], [20, 21, [-0.05, -0.32, 0.95]]], turn: [[4, X(9)]] },
    front: { at: [0, 0.125, -0.05], root: X(89), aim: [[7, 8, [0.80, -0.02, 0.60]], [8, 9, [-0.80, -0.06, 0.60]], [11, 12, [-0.80, -0.02, 0.60]], [12, 13, [0.78, -0.06, 0.62]], [14, 15, [0.10, -0.02, -1]], [15, 16, [0.03, -0.02, -1]], [18, 19, [-0.10, -0.02, -1]], [19, 20, [0.0, 0.62, -0.78]], [16, 17, [0.05, -0.45, -0.89]]], turn: [[5, Y(62)]] },
    lean: { at: [0, 0.12, 0.05], root: X(-32), aim: [[7, 8, [0.24, -0.88, -0.41]], [8, 9, [0.08, -0.98, -0.18]], [11, 12, [-0.24, -0.88, -0.41]], [12, 13, [-0.08, -0.98, -0.18]], [9, 24, [0.25, -0.22, -0.94]], [13, 30, [-0.25, -0.22, -0.94]], [14, 15, [0.12, 0.10, 0.99]], [15, 16, [0.02, -0.20, 0.98]], [18, 19, [-0.10, 0.63, 0.77]], [19, 20, [0.0, -0.78, 0.62]]], turn: [[4, X(18)]] },
    hug: { at: [0, 0.12, -0.1], root: X(12), aim: [[7, 8, [0.12, -0.52, 0.85]], [8, 9, [-0.55, -0.40, 0.73]], [11, 12, [-0.12, -0.52, 0.85]], [12, 13, [0.55, -0.44, 0.71]], [14, 15, [0.10, 0.70, 0.71]], [15, 16, [-0.02, -0.80, 0.60]], [18, 19, [-0.10, 0.70, 0.71]], [19, 20, [0.02, -0.80, 0.60]]], turn: [[4, X(-8)]] },
    lounge: { at: [0, 0.465, -0.2], root: X(-60), aim: [[7, 8, [0.80, 0.42, -0.42]], [8, 9, [-0.86, 0.10, -0.50]], [11, 12, [-0.40, -0.40, 0.82]], [12, 13, [0.10, -0.10, 0.99]], [14, 15, [0.08, 0.0, 1]], [15, 16, [0.0, -0.05, 1]], [18, 19, [-0.08, 0.55, 0.83]], [19, 20, [0.0, -0.69, 0.72]]], turn: [[4, X(16)]] },
    deck: { at: [0, 0.545, 0.14], root: X(-44), aim: [[7, 8, [0.30, -0.78, 0.55]], [8, 9, [0.02, -0.12, 0.99]], [11, 12, [-0.30, -0.78, 0.55]], [12, 13, [-0.02, -0.12, 0.99]], [14, 15, [0.10, -0.10, 0.99]], [15, 16, [0.03, -0.99, 0.12]], [18, 19, [-0.10, -0.10, 0.99]], [19, 20, [-0.03, -0.97, 0.24]], [16, 17, [0.1, -0.25, 0.96]], [20, 21, [-0.1, -0.25, 0.96]]], turn: [[4, X(20)]] }
};
const FRAMES = 24, FPS = 6;
export const RESTS = Object.keys(POSES);
// Adds the poses to the clips of the body's sex (the first body gives the bones) and tells the body about them.
export function fit(clips, body) {
    for (const k of RESTS) body.lift[k] = 0; const S = clips[body.sex]; if (S.lie) return; const { rest } = body, parent = clips.parent, idle = S.idle, L = Array.from({ length: JOINTS }, (_, j) => unit(Array.from(idle.data.subarray(idle.at + j * 4, idle.at + j * 4 + 4))));
    const base = []; for (let j = 0; j < JOINTS; j++) base.push(parent[j] < 0 ? L[j] : mul(base[parent[j]], L[j]));
    const under = Array.from({ length: JOINTS }, (_, j) => { const out = []; for (let i = j; i < JOINTS; i++) { let q = i; while (q > j) q = parent[q]; if (q === j) out.push(i); } return out; });
    for (const [name, P] of Object.entries(POSES)) {
        const data = new Int16Array(W * (FRAMES + 1)); for (let f = 0; f <= FRAMES; f++) {
            const R = base.slice(), turn = (j, q) => { for (const i of under[j]) R[i] = mul(q, R[i]); }, a = f / FRAMES * Math.PI * 2; turn(0, P.root); turn(3, turnBy(1, 0, 0, 0.012 * Math.sin(a)));
            for (const [j, c, d] of P.aim) turn(j, between(unit(spin(R[j], [rest[c * 3], rest[c * 3 + 1], rest[c * 3 + 2]])), unit(d))); for (const [j, q] of P.turn) turn(j, q); turn(5, turnBy(0, 1, 0, 0.05 * Math.sin(a + 1)));
            for (let j = 0; j < JOINTS; j++) { const q = unit(parent[j] < 0 ? R[j] : mul(inv(R[parent[j]]), R[j])); for (let i = 0; i < 4; i++) data[f * W + j * 4 + i] = Math.round(q[i] * 32767); } for (let i = 0; i < 3; i++) data[f * W + W - 3 + i] = Math.round(P.at[i] / 2 * 32767);
        }
        S[name] = { name, data, at: 0, n: FRAMES, fps: FPS, loop: true, seconds: FRAMES / FPS, travel: null, turn: null, speed: 0 };
    }
}

// ---- the city's place for the crowd (../people/places.js, west) with its beach. L: ../westcoast/land.js, city: the instance.
export function peopled(place, L, city) {
    const S = beach(), { light, groups } = layout(), nr = new Map(light.map((p, i) => [p, i])), onSand = (x, z) => x > L.sandX(z) + 0.2 && L.inside(x, z), walk = place.walkAt, rests = [], things = [];
    // Dry sand and as far down as the waves run up; not into the sea.
    place.walkAt = (x, z, y) => onSand(x, z) && !L.pierAt(x, z) ? S.waterline(z) - x > 1.4 && S.yAt(x, z) > 0.06 : walk(x, z, y);
    for (const p of layout().heavy) if (p.k === 'grass') things.push(p.x, p.z, 0.3); else if (p.k === 'shower') things.push(p.x, p.z, 0.5); else if (p.k === 'bar') for (const s of [-1, 1]) things.push(p.x, p.z + s * 4, 0.6);
    const ROOM = { umbrella: 0.25, lounger: 0.7, chair: 0.55, towel: 0.8, cooler: 0.35, bag: 0.4 }; for (const p of light) things.push(p.x, p.z, ROOM[p.k]);
    // What the plan of the city lists as its furniture holds the same things with other sizes: only what is not on the sand.
    const old = place.things; for (let i = 0; i < old.length; i += 3) if (!onSand(old[i], old[i + 1])) things.push(old[i], old[i + 1], old[i + 2]); place.things = things;
    for (const g of groups) if (g.k === 'camp') { const spots = g.seats.map(p => { const v = noise(p.x, p.z, 71), act = p.k === 'lounger' ? 'lounge' : p.k === 'chair' ? 'deck' : v < 0.3 ? 'lie' : v < 0.52 ? 'front' : v < 0.8 ? 'lean' : 'hug'; return [p.x, p.y + (p.k === 'towel' ? 0.045 : 0), p.z, p.ry + (act === 'front' ? Math.PI : 0), act, nr.get(p)]; }); if (spots.length) rests.push(spots); }
    place.rests = rests; place.gone = i => !!city.coast?.kit?.light.gone(i);
    // How much of the sand a place is, 0..1; how one likes to walk there: along the water, or by the promenade.
    const z0 = S.zs[0], z1 = S.zs.at(-1); place.shore = (x, z) => ss((x - L.sandX(z) + 14) / 10) * ss((z - z0 + 20) / 40) * ss((z1 + 20 - z) / 40); place.beaches = []; for (let z = z0 + 30; z < z1; z += 45) place.beaches.push(L.sandX(z) + 32, z, 46);
    place.like = (x, z) => { if (!onSand(x, z)) return 0; const s = S.waterline(z) - x; return s < 7.5 ? 1 : x - L.sandX(z) < 6 ? 0.2 : -0.35; }; place.cast = 'shore'; place.fit = fit; return place;
}
