// T-060 stage D: everything one does in the park that is not a ride: food (meals.js), the two games (games.js), photo spots (snaps.js), the haunted house (manor.js),
// the park card. ride.js offers it where it is to be had (posts with `play`), and while one is at it, this file has the camera, the keys and the player's body:
//
//   foot -> (fade) -> standing there, seen from one's own eyes -> (fade) -> foot, at the same place or at the way out
//
// As on the rides one is never held: "leave" is there all the time (E, Escape, LB or B, the field at the side), and a journey on the map, a car, lost graphics or a
// reload end it at once. F, Enter, space, a click, a tap, RT, A or Y do what there is to do; arrows, WASD, D-pad or the stick choose in a menu.
//
// An activity: { start(post), tick(dt), pose(hands, eye, look), act(), hud(), stop(), stand(post) -> [x, y, z, heading], limits }, and if it likes: walk(dt, look,
// move) -> [x, y, z, heading] each frame, camera(camera, look) -> angle of view, shoot(renderer, take), turn(d), swap(), hides, exit(post), idle(...).
import { say } from './land.js';
import { Kit } from './kit.js';
import { SEATS, restHand } from './seats.js';
import { createCabinMaterial, createPlate, geometryOf } from './cabin.js';
import { FIRST } from './rider.js';
import { createPanel, prizeName, WORDS } from './panel.js';
import { createSfx } from './sfx.js';
import { createGallery, createToss } from './games.js';
import { createMeal } from './meals.js';
import { createSnap } from './snaps.js';
import { createManor } from './manor.js';
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t), hyp = Math.hypot, FADE = 0.28, FEET = 1.22, NEAR = 0.06, COPY = ['p', 'thumb', 'palm'];

export function createPlay({ THREE: T, scene, camera, hero, input, cam, state, player, seat, hud, photo, low = false, phone = false, night, audio = null, wallet, attach = null, here = () => false, posts = () => [] }) {
    const GENTLE = 'vh_park_gentle', was_ = (() => { try { return localStorage.getItem(GENTLE); } catch (_) { return null; } })(); let gentle = was_ ? was_ === '1' : !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, cut = false;
    const sfx = createSfx(audio), panel = createPanel({ wallet, onBadge: () => card(), changed: how => { sfx.play('coin'); panel.note(how === 'bought' ? say(['Day pass bought: all rides for 24 hours', '已購買一日券：24 小時內設施任意搭乘']) : say(['Here is your free day pass: all rides for 24 hours', '送您免費一日券：24 小時內設施任意搭乘']), { now: true }); } });
    const frame = new T.Matrix4(), group = new T.Group(), eyeV = new T.Vector3(), e = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion(), look = { yaw: 0, pitch: 0 }, base = SEATS.cable, rest = { L: restHand(base, 'L'), R: restHand(base, 'R') }, hands = { L: { p: [0, 0, 0], thumb: [0, 0, 1], palm: [0, 0, 0], r: 0.02, curl: 0.25 }, R: { p: [0, 0, 0], thumb: [0, 0, 1], palm: [0, 0, 0], r: 0.02, curl: 0.25 } }, pose = { ...base, hands, nod: 0 }, move = { x: 0, y: 0 }, stats = { begun: 0, ended: 0, aborted: 0, done: {}, maxMs: 0 };
    group.name = 'W2 play'; group.matrixAutoUpdate = group.matrixWorldAutoUpdate = false; let mats = null, plate = null, on = null, A = null, step = '', fade = 0, stand = null, kept = null, time = 0, moved = false, near = null, compiled = false, asked = false, renderer = null, ms = 0; const props = new Set(), keys = new Set(), body = () => player.body || player;

    // ---- things one holds, and targets
    function materials() { if (mats) return mats; mats = { one: createCabinMaterial(T, low), many: createCabinMaterial(T, low) }; plate = createPlate(T, {}); for (const k in mats) mats[k].cabin.uPlate.value = plate; return mats; }
    const made = build => { const K = new Kit(600); K.light = 0.55; build(K); return geometryOf(T, K.block()); }, into = () => { if (!group.parent) scene.add(group); };
    const host = {
        T, sfx, wallet, panel, rest, frame, low, phone, eye: [0, 1.62, 0.1], time: 0, hit: 0, get touch() { return phone || !!panel.E.root?.classList.contains('touch'); }, get night() { return night(); }, get calm() { return gentle; }, set calm(v) { gentle = !!v; try { localStorage.setItem(GENTLE, gentle ? '1' : '0'); } catch (_) { /* not kept */ } }, exposure: () => renderer?.toneMappingExposure || 1, scene, camera, hud,
        note: (s, o) => panel.note(s, { now: true, ...o }), leave: () => leave(),
        // world: `world` says where it is; else `at`, in the frame of the player.
        prop(name, build, world = false) { const m = new T.Mesh(made(build), materials().one), p = { name, mesh: m, at: new T.Matrix4(), world: new T.Matrix4(), free: world, show: true }; m.name = 'W2 play ' + name; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; m.receiveShadow = !low; m.renderOrder = FIRST; m.visible = false; group.add(m); props.add(p); into(); return p; },
        drop(p) { if (!p || !props.delete(p)) return; group.remove(p.mesh); p.mesh.geometry.dispose(); },
        many(name, build, n) { const m = new T.InstancedMesh(made(build), materials().many, n); m.name = 'W2 play ' + name; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; m.receiveShadow = !low; group.add(m); into(); return m; }, free(m) { group.remove(m); m.geometry.dispose(); m.dispose(); },
        stallOf(post) { if (!post.matrix) { const [x, y, z, a] = post.stall; post.matrix = new T.Matrix4().makeRotationY(a); post.matrix.setPosition(x, y, z); } return post.matrix; }, at({ stall: [x, y, z, a] }, u, v, turn = 0) { const c = Math.cos(a), s = Math.sin(a); return [x + u * c + v * s, y, z - u * s + v * c, a + turn]; },
        // Where he stands now, looking at the stall.
        here(post) { const p = body().position, [x, , z] = post.stall || post.stand; return [p.x, p.y - FEET, p.z, Math.atan2(x - p.x, z - p.z)]; },
        // The line of sight: from the eye to the cross.
        ray(from, dir) { from.set(host.eye[0], host.eye[1], host.eye[2]).applyMatrix4(frame); dir.set(0, Math.sin(look.pitch), Math.cos(look.pitch)).transformDirection(frame); },
        won(p, title) { sfx.play('win'); host.note(`${title}\n${prizeName(p.kind, p.size)}`, { seconds: 6 }); }, stamp: id => stamp(id)
    };
    const ACTS = { gallery: createGallery(host), toss: createToss(host), meal: createMeal(host), snap: createSnap(host), manor: createManor(host) };
    // A field of the card, and what comes with it.
    function stamp(id) { const r = wallet.stamp(id); if (!r) return null; sfx.play('stamp'); panel.note(say([`Stamp ${r.count} of ${r.all}`, `集章 ${r.count}／${r.all}`]) + (r.rewards.length ? '\n' + say(['Reward: ', '獎勵：']) + r.rewards.map(panel.rewardText).join(say([' and ', '、'])) : ''), { seconds: r.rewards.length ? 7 : 0 }); if (r.rewards.length) sfx.play('win'); return r; }

    // ---- the way in and out
    function begin(post) { if (on) return false; if (post.play === 'card') { card(); return true; } post.admit?.(); panel.closeCard(); on = post; A = ACTS[post.play]; step = 'in'; fade = 0.001; hud.fade(fade); pad.hold = true; stats.begun++; return true; }
    function enter() {
        const b = body(); stand = (A.stand(on) || host.here(on)).slice(); kept = { near: camera.near, far: camera.far, fov: camera.fov, response: b.collisionResponse, yaw: cam.yaw, pitch: cam.pitch }; b.collisionResponse = false; cam.yaw = 0; cam.pitch = 0.3; look.yaw = 0; look.pitch = A.tilt ?? -0.06; moved = false; materials(); into(); seat.rider.find(); pin(); A.start(on); step = 'run'; compiled = false; asked = false; waited = 0;
    }
    let waited = 0;
    function pin() { const b = body(); b.position.set(stand[0], stand[1] + FEET, stand[2]); b.velocity.set(0, 0, 0); for (const p of [b.previousPosition, b.interpolatedPosition]) p?.copy(b.position); b.aabbNeedsUpdate = true; moved = true; }
    function leave() { if (!on || step !== 'run') return false; step = 'out'; panel.shut(); return true; }
    // to: where he is set down, or null if something else has him already.
    function finish(to) {
        cut = !to;
        const was = on, b = body(); A.stop(); panel.shut(); panel.cross(false); panel.gauge(null); panel.finder(false); for (const p of [...props]) host.drop(p); if (kept) { seat.rider.rise(); b.collisionResponse = kept.response; camera.near = kept.near; camera.far = kept.far; camera.fov = kept.fov; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); cam.yaw = kept.yaw; cam.pitch = kept.pitch; kept = null; }
        b.velocity.set(0, 0, 0); if (to) { const [x, y, z, h] = to, d = b.position; d.set(x, y + FEET, z); for (const p of [b.previousPosition, b.interpolatedPosition]) p?.copy(d); b.aabbNeedsUpdate = true; hero.heading = h; cam.yaw = h; hero.group.position.copy(d); hero.group.rotation.set(0, h + (hero.modelForwardOffset ?? PI), 0); hero.resetJump?.(); hero.coyote = 0; }
        if (hero.group) hero.group.visible = true; keys.clear(); on = null; A = null; step = ''; hud.draw({}); stats.ended++; stats.done[was.play] = (stats.done[was.play] || 0) + 1;
    }
    const exitOf = () => A.exit ? A.exit(on) : stand; function abort(move) { panel.closeCard(); if (!on) return; stats.aborted++; if (step === 'in') { on = null; A = null; step = ''; hud.fade(0); return; } const to = move ? exitOf() : null; finish(to); fade = 0; hud.fade(0); }

    // ---- what the player does
    function act() { if (panel.menuOpen) { panel.press(); return true; } if (on && step === 'run' && fade < 0.5) A.act(); return true; }
    function card(force) { if (on) return; const want = force ?? !panel.cardOpen; if (want === panel.cardOpen) return; sfx.play('click'); if (want) { const p = body().position; at.set(p.x, 0, p.z); panel.openCard(); } else panel.closeCard(); } const at = new T.Vector3();
    const choose = d => { if (panel.menuOpen || panel.cardOpen) { panel.move(d); sfx.play('click'); } };
    const HELD = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [1, 0], KeyD: [-1, 0], ArrowUp: [0, 1, 1], ArrowDown: [0, -1, 1], ArrowLeft: [1, 0, 1], ArrowRight: [-1, 0, 1] }, BACK = new Set(['KeyE', 'Escape']), ACT = new Set(['KeyF', 'Enter', 'NumpadEnter', 'Space']);
    // true: the key was ours. ride.js asks before it looks at the key itself.
    function key(ev) {
        const c = ev.code; if (!on) { if (c === 'KeyT' && !ev.repeat && open_) { card(); return true; } if (!panel.cardOpen) return false; if (BACK.has(c)) { card(false); return true; } if (c === 'ArrowUp' || c === 'ArrowLeft') { choose(-1); return true; } if (c === 'ArrowDown' || c === 'ArrowRight') { choose(1); return true; } if (ACT.has(c)) { if (!ev.repeat) panel.press(); return true; } return false; }
        if (BACK.has(c)) { if (!ev.repeat) leave(); return true; } if (ACT.has(c)) { if (!ev.repeat) act(); return true; } if (/^(Digit|Numpad)[1-9]$/.test(c)) { if (panel.menuOpen && !ev.repeat) panel.choose(+c.slice(-1) - 1); return true; } if (c === 'KeyC') { if (!ev.repeat && A?.swap) A.swap(); return true; }
        if (HELD[c]) { if (panel.menuOpen) { const [x, y] = HELD[c]; if (!ev.repeat) choose(y ? -y : -x); } else { keys.add(c); if (!ev.repeat && HELD[c][0] && A?.turn) A.turn(-HELD[c][0]); } return true; } return c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyK';
    }
    // A click or a tap on the picture, not a drag.
    let down = null; const canvas = t => t && (t.tagName === 'CANVAS' || t.id === 'joystick-zone') && !t.closest?.('#w2-ride,#w2-play'), pdown = ev => { down = on && canvas(ev.target) && !(ev.button > 0) ? [ev.clientX, ev.clientY, time, ev.pointerId] : null; }, pup = ev => { if (down && on && ev.pointerId === down[3] && hyp(ev.clientX - down[0], ev.clientY - down[1]) < 9 && time - down[2] < 0.4 && !panel.menuOpen && !(A.walk && phone)) act(); down = null; };
    window.addEventListener('pointerdown', pdown, true); window.addEventListener('pointerup', pup, true);
    // The pad. What was held when it began counts only once it has been let go.
    const pad = { on: false, bits: 0, x: 0, y: 0, hold: false, next: 0 }; function readPad(dt) { const was = pad.bits; pad.on = false; pad.bits = 0; pad.x = pad.y = 0; for (const g of navigator.getGamepads?.() || []) { if (!g?.connected) continue; pad.on = true; const a = (k, d = 0.18) => Math.abs(g.axes[k] || 0) > d ? g.axes[k] : 0; pad.x = a(0); pad.y = a(1); for (let i = 0; i < 16; i++) if (g.buttons[i]?.pressed || g.buttons[i]?.value > 0.5) pad.bits |= 1 << i; break; } if (pad.hold) { if (pad.bits) { pad.was = pad.bits; return 0; } pad.hold = false; } pad.next = Math.max(0, pad.next - dt); return pad.bits & ~was; }
    const hit = (b, ...n) => n.some(i => b & 1 << i);
    function pads(b) {
        if (!on) { if (!open_) return; if (hit(b, 4)) card(); else if (panel.cardOpen) { if (hit(b, 1)) card(false); if (hit(b, 12, 14)) choose(-1); if (hit(b, 13, 15)) choose(1); } return; }
        if (hit(b, 1, 4)) { leave(); return; } if (hit(b, 0, 7)) act(); if (panel.menuOpen) { if (hit(b, 12)) choose(-1); if (hit(b, 13)) choose(1); if (Math.abs(pad.y) > 0.6) { if (!pad.next) { choose(Math.sign(pad.y)); pad.next = 0.3; } } else pad.next = 0; } else { if (hit(b, 14)) A.turn?.(-1); if (hit(b, 15)) A.turn?.(1); if (hit(b, 2)) A.swap?.(); if (A.turn) { if (Math.abs(pad.x) > 0.6) { if (!pad.next) { A.turn(Math.sign(pad.x)); pad.next = 0.4; } } else pad.next = 0; } }
    }
    function steering(dt) {
        let x = 0, y = 0, u = 0, v = 0; for (const k of keys) { const [a, b, arrow] = HELD[k]; if (arrow && a) u += a; else { x += a; y += b; } } if (input.joyActive) { x -= input.joyX || 0; y -= input.joyY || 0; } x -= pad.x; y -= pad.y; move.x = clamp(x, -1, 1); move.y = clamp(y, -1, 1); if (!A.walk) { if (A.turn) return; u += move.x; v = move.y; look.yaw += clamp(u, -1, 1) * 1.15 * dt; look.pitch += v * 0.8 * dt; } else look.yaw += clamp(u, -1, 1) * 1.9 * dt;
    }

    // ---- a frame, first part
    let open_ = false;
    function update(dt) {
        const t0 = performance.now(); time += dt; host.time = time; host.hit = Math.max(0, host.hit - dt); const b = readPad(dt); pads(b); panel.tick(dt); if (!on) return; const B = body();
        if (step === 'in') { B.velocity.set(0, 0, 0); fade = Math.min(1, fade + dt / FADE); hud.fade(ease(fade)); if (fade >= 1) enter(); return; }
        if (moved && hyp(B.position.x - stand[0], B.position.z - stand[2]) > 8) { abort(false); return; } if (state.mode !== 'FOOT') { abort(false); return; }
        // All is black until the card of the machine has made what it needs, two seconds at most.
        if (step === 'run') { waited += dt; if (compiled || waited > 2) fade = Math.max(0, fade - dt / (FADE * 1.3)); } else { fade = Math.min(1, fade + dt / FADE); if (fade >= 1) { const to = exitOf(); finish(to); hud.fade(1); return; } } hud.fade(ease(fade));
        steering(dt); if (step === 'run') A.tick(dt); if (!on || !A) return; if (A.walk) { const s = A.walk(dt, look, move); for (let i = 0; i < 4; i++) stand[i] = s[i]; } pin(); draw(); ms = performance.now() - t0; stats.maxMs = Math.max(stats.maxMs, ms);
    }
    const KEY = () => pad.on ? 'Y' : 'F';
    function draw() { const h = A.hud() || {}, run = step === 'run' && !panel.menuOpen; panel.cross(!!h.cross && run, host.hit > 0); panel.gauge(run && h.gauge !== undefined ? h.gauge : null, h.marks); panel.finder(!!h.finder && run); panel.badge(false); hud.draw({ riding: true, spinning: !!A.walk, quiet: !h.calm, calm: gentle, calmText: h.calm, skip: run, skipText: h.leave || say(WORDS.leave), line: run ? h.line || '' : '', count: h.count || '', main: run && h.main ? [h.main[0], h.main[1], KEY()] : null }); }

    // ---- second part: the figure, what it holds, the camera
    let stamped = -1; function view(r) {
        renderer = r; if (!on || step === 'in' || !kept) return false; if (stamped !== time) { stamped = time;
            const dy = cam.yaw, dp = cam.pitch - 0.3, L = A.limits; cam.yaw = 0; cam.pitch = 0.3; look.yaw = clamp(look.yaw + clamp(dy, -0.5, 0.5), -L.yaw, L.yaw); look.pitch = clamp(look.pitch - clamp(dp, -0.3, 0.3), L.pitch[0], L.pitch[1]); const h = stand[3] + (A.seen || A.walk ? 0 : look.yaw); frame.makeRotationY(h); frame.setPosition(stand[0], stand[1], stand[2]);
            if (mats) for (const k in mats) mats[k].cabin.uNight.value = night();
            if (A.hides) { if (hero.group) hero.group.visible = false; } else { for (const s of ['L', 'R']) { for (const k of COPY) for (let i = 0; i < 3; i++) hands[s][k][i] = rest[s][k][i]; hands[s].r = rest[s].r; hands[s].curl = rest[s].curl; } A.pose(hands, host.eye, look); for (const s of ['L', 'R']) hands[s].curl ??= 0.5; seat.rider.sit(pose, frame); seat.rider.head(!!A.seen); const E = seat.rider.eye; if (!A.seen) { host.eye[0] = E.x; host.eye[1] = E.y; host.eye[2] = E.z; } }
            camera.near = NEAR; let fov = camera.aspect < 1 ? 84 : 72; if (A.camera) fov = A.camera(camera, look) || fov; else { eyeV.set(host.eye[0], host.eye[1], host.eye[2] + 0.13 * clamp((-look.pitch - 0.45) / 0.5, 0, 1)).applyMatrix4(frame); camera.position.copy(eyeV); e.set(look.pitch, PI + h, 0); camera.quaternion.setFromEuler(e); } camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
            for (const p of props) { p.mesh.matrixWorld.copy(p.free ? p.world : p.at); if (!p.free) p.mesh.matrixWorld.premultiply(frame); p.mesh.matrix.copy(p.mesh.matrixWorld); p.mesh.visible = p.show; }
            if (!asked) { asked = true; for (const p of props) p.mesh.visible = true; if (r.compile) r.compile(A.group || group, camera, scene); } if (!compiled) compiled = linked(A.materials || [mats.one, mats.many]);
            if (A.shoot) A.shoot(r, name => { const shot = { due: true, name, image: null }; photo.shoot(r, frame, { front: base.front, hip: base.hip }, { night: night(), attach, layers: camera.layers.mask, like: camera, done: image => { shot.image = image; } }); host.shot = shot; }); }
        return true;
    }
    const linked = list => { for (const m of list) { const p = renderer.properties?.get(m).programs; if (p) for (const k of p.values()) if (k.isReady && !k.isReady()) return false; } return true; };

    // ---- on foot: the button of the card, and the ducks of a gallery near by, which swim for whoever passes. here: is he in the park?
    let shown = 0; const idle = { post: null, state: 0 }, FAR = low ? 13 : phone ? 20 : 30;
    function foot(dt) {
        open_ = here(); const p = body().position; if (panel.cardOpen && (!open_ || hyp(p.x - at.x, p.z - at.z) > 1.6 || state.mode !== 'FOOT')) panel.closeCard(); panel.badge(open_ && state.mode === 'FOOT' && !panel.cardOpen && !document.querySelector('dialog[open]')); if ((shown -= dt) <= 0) { shown = 0.4; let d0 = FAR; near = null; if (open_) for (const q of posts()) if (q.play === 'gallery') { const d = hyp(q.stall[0] - p.x, q.stall[2] - p.z); if (d < d0) { d0 = d; near = q; } } }
        const G = ACTS.gallery; if (near) { if (near !== idle.post) { idle.post = near; G.place(near); G.show(false); idle.state = 0; } G.move(dt); if (idle.state === 0 && renderer) { G.show(true); renderer.compile?.(group, camera, scene); G.show(false); idle.state = 1; } else if (idle.state === 1 && linked([mats.many])) { G.show(true); idle.state = 2; } } else if (idle.post) { idle.post = null; G.free(); }
    }
    return {
        begin, update, view, act, key, leave, abort, card, foot, stamp, panel, sfx, host, ACTS, look, stats, frame, keys: () => keys, keyup(c) { keys.delete(c); }, blur() { keys.clear(); down = null; }, seen(r) { renderer ||= r; }, get cut() { return cut; }, get on() { return on; }, get step() { return step; }, get now() { return A; }, get ms() { return ms; }, get stand() { return stand; }, get aloft() { return !!on && step !== 'in'; }, get fade() { return fade; }, takeShot() { const s = host.shot; host.shot = null; return s || null; }, get triangles() { let n = 0; group.traverse(o => { if (o.isMesh && o.visible) n += o.geometry.index.count / 3 * (o.count || 1); }); return n; },
        dispose() { abort(true); ACTS.gallery.free(); ACTS.manor.dispose?.(); panel.hide(); scene.remove(group); if (mats) { for (const k in mats) mats[k].dispose(); plate.dispose(); mats = null; } idle.post = null; near = null; open_ = false; }, close() { abort(true); ACTS.gallery.free(); idle.post = near = null; open_ = false; panel.hide(); }, destroy() { window.removeEventListener('pointerdown', pdown, true); window.removeEventListener('pointerup', pup, true); }
    };
}
