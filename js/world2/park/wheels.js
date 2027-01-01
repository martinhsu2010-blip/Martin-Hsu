// T-060 stage B: the big wheels elsewhere on the island, ridden with the same system as those of the park. Each is drawn by its own city (../tokyo, ../westcoast):
// a rim that turns and cabins that hang upright, all in the shader from one clock. Two uniforms are added to it, `uTurn` (radians on top of the clock) and
// `uHide` (the cabin not drawn, because the player sits in one built around him); both stand at rest unless he rides.
//
// All big wheels of the island: Starlight Wheel of the park (230, 1668; ./posts.js), Seaside Wheel on the pier of the west coast (2125, 1152), Harbour
// Wheel of the eastern port (1985, -792). The one of the old map (index.html) is not on this island.
import { rounds } from './rides.js';
import { BIG as WEST } from '../westcoast/landmarks.js';
import { BIG as EAST } from '../tokyo/landmarks.js';
const TAU = 2 * Math.PI, SPEED = 0.035, mod = (a, n) => ((a % n) + n) % n;
// at, out: places beside the platform, in the axes of the wheel (x along its plane, z across), where one gets on, and the radius of the place.
export const WHEELS = [
    { id: 'seaside', city: 'west', big: WEST, unit: 'pier end', name: ['Seaside Wheel', '海濱摩天輪'], seat: 'gondola', at: [[0, 4.9], [0, -4.9]], r: 3.4, notice: ['Keep arms inside', '手請勿伸出車廂'] },
    { id: 'harbour', city: 'tokyo', big: EAST, unit: 'big wheel', name: ['Harbour Wheel', '港灣大摩天輪'], seat: 'box', at: [[0, 7.2]], r: 3.8, notice: ['Do not rock the cabin', '請勿搖晃車廂'] }
];
export const placeAt = (B, u, v) => { const c = Math.cos(B.ry), s = Math.sin(B.ry); return [B.x + u * c + v * s, B.z - u * s + v * c]; };

// cityOf(id): the city that draws the wheel, or null while it is away. floorAt: where feet stand.
export function createWheels({ THREE: T, rides, cityOf, floorAt, heightAt }) {
    const local = new T.Matrix4(), list = [], easing = [], NONE = [];
    const from = { posts: () => NONE }, kitOf = w => { const c = cityOf(w.city), k = c?.kit; return k?.open && k.wheel?.[0] && k.mats.shared.uTurn ? k : null; };
    for (const w of WHEELS) {
        const B = w.big, feet = w.at.map(([u, v]) => { const [x, z] = placeAt(B, u, v); return { x, z, r: w.r, y: floorAt(x, z) ?? heightAt(x, z) }; }), def = { name: w.name, seat: w.seat, notice: w.notice, wind: 0.14, soft: false };
        const post = { id: w.id, key: w.id, from, def, zones: feet, name: w.name, look: { seat: w.seat, tone: 0, plate: { board: w.name[0].toUpperCase() } }, ready: () => !!kitOf(w), out: null,
            begin(near) {
                const k = kitOf(w), S = k.mats.shared, hub = k.wheel[0].matrixWorld, at = easing.findIndex(e => e.w === w); if (at >= 0) easing.splice(at, 1);
                const axle = { get t() { return S.uTime.value + S.uTurn.value / SPEED; }, set t(v) { S.uTurn.value = (v - S.uTime.value) * SPEED; } }, turn = axle.t * SPEED; let best = 0, d = 1e9; for (let i = 0; i < B.cabins; i++) { const e = mod(Math.PI - i * TAU / B.cabins - turn + Math.PI, TAU) - Math.PI; if (Math.abs(e) < Math.abs(d)) { d = e; best = i; } }      // the cabin nearest to the lowest point comes to it
                axle.t += d / SPEED; const P = rounds(axle, { length: TAU / SPEED, rate: 2.1, ramp: 7, rest: 10 }); P.bone = best; P.number = best + 1; P.tone = best; P.axle = axle; const home = feet.reduce((a, b) => Math.hypot(b.x - near[0], b.z - near[1]) < Math.hypot(a.x - near[0], a.z - near[1]) ? b : a); P.home = [home.x, home.y, home.z, Math.atan2(B.x - home.x, B.z - home.z)];
                P.frame = out => { const a = best * TAU / B.cabins + axle.t * SPEED; local.makeTranslation(B.R * Math.sin(a), B.R * Math.cos(a), 0).premultiply(hub); const e = local.elements; for (let i = 0; i < 16; i++) out[i] = e[i]; return out; }; S.uHide.value = -1; return P;
            }, exit: P => P.home, end(P) { const k = kitOf(w); if (k) { k.mats.shared.uHide.value = -1; easing.push({ w, rate: P.rate || 0 }); } } };
        list.push(post);
    }
    from.posts = () => list; rides.add(from);
    return { list, tick(dt) {
        const on = rides.on, mine = on && on.post.from === from && on.P ? on : null;
        if (mine) { const w = WHEELS.find(q => q.id === mine.post.id), k = kitOf(w); if (!k) { rides.abort(true); return; } rides.tick(dt, from); k.mats.shared.uHide.value = rides.hides(); }
        // Once he has left, the wheel gathers way again.
        for (let i = easing.length - 1; i >= 0; i--) { const e = easing[i], k = kitOf(e.w); if (!k) { easing.splice(i, 1); continue; } e.rate = Math.min(1, e.rate + dt / 5); k.mats.shared.uTurn.value += dt * (e.rate - 1) * SPEED; if (e.rate === 1) easing.splice(i, 1); }
    } };
}
