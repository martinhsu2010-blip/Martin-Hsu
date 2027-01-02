// T-060 stage D: the photo spots of the park: where one stands for a picture with something great behind. A round plate in the ground with two footprints, and 3.4 m
// before it a post with the camera. Here the places, what stands there (things.js puts it into the park) and the activity of play.js: one sees oneself through that
// camera, picks a pose, and the picture comes out as after a ride.
import { KIND, hex } from './kit.js';
import { C } from './shapes.js';
import { say } from './land.js';
const { sin, cos, PI } = Math;
export const REACH = 3.4, LENS = 1.52;
// [id, x, z, where the person looks: to the camera, name]
export const SNAPS = [
    ['castle', -118.8, 1583.7, 3.32, ['Starlight Castle', '星光城堡']], ['carousel', -252.7, 1599.9, 0.44, ['Moonlight Carousel', '月光旋轉木馬']], ['wheel', 250, 1702.6, 0.52, ['Starlight Wheel', '星光摩天輪']],
    ['manor', -64.5, 2126.2, 2.62, ['Haunted Manor', '鬼屋']], ['lagoon', -387.5, 1964, 0.17, ['Lagoon Slides', '滑水道潟湖']], ['spire', 312.2, 1791.8, 2.36, ['Future Spire', '未來尖塔']]
];
export function snap(K, lod) {
    const n = lod ? 12 : 28; K.pen(hex(0x2a3f86), KIND.PAINT, 60); K.disc(0, 0.035, 0, 0.72, n); K.pen(C.gold, KIND.METAL, 130); K.disc(0, 0.045, 0, 0.78, n, 1, 0.66); K.lathe(0, 0, [[0.79, -0.3], [0.79, 0.045]], n); if (lod === 2) return;
    // Footprints.
    K.pen(C.yellow, KIND.PAINT, 80); for (const e of [-1, 1]) { K.push(e * 0.14, 0.048, 0.02, e * 0.14); K.frame([0.62, 0, 0], [0, 1, 0], [0, 0, 1.25], [0, 0, 0]); K.disc(0, 0, 0.045, 0.1, 10); K.disc(0, 0, -0.085, 0.072, 10); K.pop(); K.pop(); }
    // The camera on its post, a star on its top, looking back at the plate.
    K.push(0, 0, REACH, PI); K.pen(hex(0x2a3f86), KIND.PAINT, 90); K.lathe(0, 0, [[0.2, -0.3], [0.2, 0.05], [0.07, 0.12], [0.055, 1.36]], lod ? 6 : 14); K.pen(C.red, KIND.PAINT, 120); K.soft(0, LENS, 0, 0.17, 0.115, 0.085, 0.03); K.pen(C.gold, KIND.METAL, 130); K.box(-0.172, LENS + 0.035, -0.088, 0.172, LENS + 0.05, 0.088, ''); K.pen(C.dark, KIND.METAL, 90); K.tube([[0, LENS, 0.07], [0, LENS, 0.17]], 0.072, lod ? 8 : 18); K.pen(hex(0x6fb8e0), KIND.PAINT, 250); K.frame([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, LENS, 0.165]); K.disc(0, 0, 0, 0.064, lod ? 8 : 18); K.pop(); K.pen(hex(0xfff2c0), KIND.LIGHT, 170); K.cube(0.1, LENS + 0.085, 0.086, 0.04, 0.02, 0.006); K.pop();
    K.bulb(0, LENS + 0.085, REACH - 0.1, 0.12, 0xfff0b0, 0);
}
export const SNAP_SOLIDS = [[0, REACH, 0.16, 0.16, 1.66, 0]];
// Poses: hands (left is +x), nod.
const POSES = [
    (t, h) => { h.R = { p: [-0.36, 1.62 + 0.02 * sin(t * 6), 0.1], thumb: [0.35 + 0.25 * sin(t * 6), 0.1, -1], palm: [0, 0, 1], r: 0.02, curl: 0.02 }; },      // a wave
    (t, h) => { for (const [s, x] of [['L', 1], ['R', -1]]) h[s] = { p: [x * 0.46, 1.86, 0.02], thumb: [-x * 0.3, 0.2, -1], palm: [0, 0.1, 1], r: 0.02, curl: 0.02 }; },      // hurray
    (t, h) => { for (const [s, x] of [['L', 1], ['R', -1]]) h[s] = { p: [x * 0.075, 1.2, 0.23], thumb: [-x * 0.2, 1, 0], palm: [-x, 0, 0.1], r: 0.012, curl: 0.35 }; },      // a little shy
    (t, h) => { h.L = { p: [0.5, 1.62, -0.08], thumb: [0, 1, 0.1], palm: [0, 0, 1], r: 0.02, curl: 0.15 }; h.R = { p: [-0.1, 1.3, 0.2], thumb: [0.5, 0.8, 0], palm: [0, 0, -1], r: 0.02, curl: 0.3 }; }      // ta-da, look at that
];
export function createSnap(c) {
    const S = { id: 'snap', state: 'idle', pose_: 0, taken: 0, look: [0, 0, 0] }; let post = null, count = 0, wait = 0, want = false;
    const T = c.T, up = new T.Vector3(0, 1, 0), a = new T.Vector3(), b = new T.Vector3();
    return Object.assign(S, {
        seen: true, limits: { yaw: 0.35, pitch: [-0.2, 0.35] }, free() {}, show() {}, stand: P => P.stand, poses: POSES.length,
        start(P) { post = P; S.state = 'ready'; count = 0; wait = 0; want = false; },
        act() { if (S.state !== 'ready' || count > 0) return; count = 3; wait = 0.75; c.sfx.play('tick'); }, turn(d) { if (S.state === 'ready') { S.pose_ = (S.pose_ + d + POSES.length) % POSES.length; c.sfx.play('click'); } },
        tick(dt) { if (count > 0) { wait -= dt; if (wait <= 0) { count--; wait = 0.75; if (count > 0) c.sfx.play('tick'); else { want = true; S.state = 'done'; wait = 1.3; } } } else if (S.state === 'done') { wait -= dt; if (wait <= 0) c.leave(); } },
        pose(h) { h.L = { ...c.rest.L }; h.R = { ...c.rest.R }; POSES[S.pose_](c.time, h); },
        // Through the camera on the post: the person small at the bottom, the sight above.
        camera(cam, look) { const [x, y, z, h] = post.stand; a.set(x + sin(h) * (REACH - 0.2), y + LENS, z + cos(h) * (REACH - 0.2)); b.set(x - sin(h) * 20 + cos(h) * look.yaw * 30, y + 5.4 + look.pitch * 22, z - cos(h) * 20 - sin(h) * look.yaw * 30); cam.up.copy(up); cam.position.copy(a); cam.lookAt(b); return 58; },
        // The picture itself, from the same place (photo.js). done: what becomes of it.
        shoot(renderer, take) { if (!want) return; want = false; c.sfx.play('shutter'); c.panel.flash(0.85); const { id, name } = post.snap; take(name); S.taken++; const r = c.wallet.photo(id); if (r.first) c.note(say([`Photo spot ${r.count} of ${SNAPS.length}`, `拍照點 ${r.count}／${SNAPS.length}`])); if (r.prize) c.won(r.prize, say(['All photo spots done!', '所有拍照點完成！'])); },
        hud: () => S.state === 'ready' ? { main: [say(['Take the picture', '拍照']), say(['left, right: another pose', '左右鍵換姿勢'])], count: count ? String(count) : '', finder: true, swap: true } : { finder: true },
        stop() { S.state = 'idle'; }
    });
}
