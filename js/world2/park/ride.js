// T-060 stage B: riding, in the first person. One system for everything one can get on: the rides of the park (./posts.js) and the big wheels elsewhere
// (./wheels.js) each give `posts`, places where a ride is offered; this file seats the player, moves the camera with him and sets him down again.
//
//   foot -> (fade) -> in the seat, restraint open -> closes -> ride -> stands, restraint opens, "get off" is offered -> (fade) -> foot, at the exit
//
// Stage C: where people stand in line the player may stand with them (`line`): he moves up as they do, never longer than 25 seconds; the same button again is
// the express pass, a step to anywhere leaves the line. post.line(zone) -> null or { join(x, z), step(dt), leave() }.
//
// He is never held: the offer to get off stands whenever the ride does, a button leads to the end of a long ride, and a journey on the map, a car, lost
// graphics or a reload leave him on foot. While he rides, his body has no weight and hits nothing; it is set to the seat in every frame.
//
// post: { id, def (rides.js), zones: [{ x, z, y, r }] or [{ x, z, y, a, hx, hz }], look: { seat, tone }, ready(), begin(near, zone) -> programme (rides.js),
//         exit(programme) -> [x, y, z, heading], settle(), moment(programme) -> is this the picture?, attach(renderer, camera), end(programme) }
import { say } from './land.js';
import { SEATS } from './seats.js';
import { createSeat } from './seat.js';
import { createFeel } from './feel.js';
import { createHud, TEXT, clockText } from './hud.js';
import { createMates } from './mates.js';
import { createPhoto } from './photo.js';
import { createStand } from './cable.js';
import { BOOTH } from './cockpit.js';
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t), hyp = Math.hypot, KEEP = 'vh_park_ride', CALM = 'vh_park_comfort', FEET = 1.22, NEAR = 0.1, FADE = 0.28, SPIN = 4;      // the head turns by 4 radians a second at most, whatever the track does
const store = (kind, key, value) => { try { const s = globalThis[kind]; if (value === undefined) return s.getItem(key); if (value === null) s.removeItem(key); else s.setItem(key, value); } catch (_) { return null; } return null; };
// Where a ride was left by a reload: [x, z] or null. Asked once, before the first ground is loaded.
export function leftAt() { const s = store('sessionStorage', KEEP); store('sessionStorage', KEEP, null); if (!s) return null; const p = s.split(',').map(Number); return p.length === 2 && p.every(Number.isFinite) ? p : null; }

export function createRides({ THREE: T, scene, camera, hero, input, cam, state, player, audio = null, profile = '', sunVector = null, showBanner = null }) {
    if (!camera || !hero || !input || !cam || !player || typeof window === 'undefined') return null;
    const phone = profile.startsWith('PHONE'), low = profile === 'PHONE_LOW', seat = createSeat({ THREE: T, scene, hero, low, phone }), feel = createFeel({ THREE: T, audio, phone: phone || profile.startsWith('TABLET') }), providers = new Set(), hud = createHud({ act: () => act(), skip: () => jump(), comfort: () => { if (play?.on) { play.now?.swap?.(); return; } calm = !calm; store('localStorage', CALM, calm ? '1' : '0'); }, closePhoto: () => hud.photo(null) }), mates = createMates({ THREE: T, scene, count: phone ? 1 : 3, low }), photo = createPhoto({ THREE: T, scene, low }), stand = createStand({ THREE: T, seat, camera, say });
    let play = null;      // stage D: food, games, the manor (play.js), while the park is there
    let queue = null, walked = 0, phase = 'foot', on = null, fade = 0, dark = 0, prompt = null, looked = 0, yaw = 0, pitch = 0, gate = 1, arms = 0, time = 0, moved = false, calm = (() => { const s = store('localStorage', CALM); return s ? s === '1' : !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; })(), cupTurn = 0, cupSpeed = 0, own = false, turned = 0, picture = null, kept = null, told = 0;
    const frame = new T.Matrix4(), eye = new T.Vector3(), q = new T.Quaternion(), q1 = new T.Quaternion(), flat = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), soft = new T.Quaternion(), at = new T.Vector3(), s = new T.Vector3(), size = new T.Vector3(), ahead = new T.Vector3(), stats = { boarded: 0, left: 0, aborted: 0, lines: 0, passes: 0, waited: 0, last: null, photos: 0, phase: 'foot' }, hand = { steer: 0, go: 0 };
    const keys = new Set(), riding = () => phase === 'ride' || phase === 'out', night = () => sunVector ? clamp((0.10 - sunVector.y) / 0.16, 0, 1) : 0, body = () => player.body || player;

    // ---- keys, touch, pad. The action of the game (F, Enter, the button for cars, Y) gets on and off where a ride offers it, before any car hears of it.
    const typing = el => el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable), open = () => { for (const d of document.querySelectorAll('dialog[open]')) return d; return null; }, ACT = new Set(['KeyF', 'Enter']), MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight']);
    const keydown = ev => { if (typing(ev.target) || open()) return; if (play && (phase === 'foot' || phase === 'play') && !(phase === 'foot' && ev.code === 'Enter' && ev.target?.closest?.('button,a,[role=button]')) && play.key(ev)) { stop(ev); return; } if (ACT.has(ev.code)) { if (ev.code === 'Enter' && ev.target?.closest?.('button,a,[role=button]') && phase === 'foot') return; if (hud.photoOpen && phase === 'foot') { hud.photo(null); stop(ev); return; } if (ev.repeat ? phase !== 'foot' || prompt : act()) stop(ev); return; } if (phase === 'line') { if (ev.code === 'KeyE' && !ev.repeat) { jump(); stop(ev); } return; } if (phase !== 'foot' && MOVE.has(ev.code)) { keys.add(ev.code); stop(ev); } else if (phase !== 'foot' && ev.code === 'KeyE' && !ev.repeat) { jump(); stop(ev); } else if (phase !== 'foot' && ev.code === 'KeyC' && !ev.repeat) { calm = !calm; store('localStorage', CALM, calm ? '1' : '0'); stop(ev); } };
    const stop = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); }, keyup = ev => { keys.delete(ev.code); play?.keyup(ev.code); }, click = ev => { if (play && !ev.isTrusted && (phase === 'play' || play.panel.cardOpen) && ev.target?.closest?.('#pill-cop-chase,#pill-cam')) { stop(ev); return; } if (ev.target?.closest?.('#btn-car-action') && act()) stop(ev); };
    window.addEventListener('keydown', keydown, true); window.addEventListener('keyup', keyup, true); document.addEventListener('click', click, true); const blur = () => { keys.clear(); play?.blur(); }; window.addEventListener('blur', blur);
    const pad = { x: 0, y: 0, go: 0, back: 0, arms: false, on: false }; function readPad() { pad.x = pad.y = pad.go = pad.back = 0; pad.arms = pad.on = false; const all = navigator.getGamepads?.(); if (!all) return; for (const g of all) { if (!g?.connected) continue; pad.on = true; const a = (k, d = 0.16) => Math.abs(g.axes[k] || 0) > d ? g.axes[k] : 0; pad.x = a(0); pad.y = a(1); pad.go = g.buttons[7]?.value || 0; pad.back = g.buttons[6]?.value || 0; pad.arms = !!g.buttons[0]?.pressed; return; } }
    const wants = joy => (joy ? hyp(input.joyX || 0, input.joyY || 0) : 0) > 0.35 || !!(input.forward || input.backward || input.left || input.right) || hyp(pad.x, pad.y) > 0.35;      // he means to walk
    function hands() { const k = c => keys.has(c) ? 1 : 0; let x = (k('KeyA') || k('ArrowLeft')) - (k('KeyD') || k('ArrowRight')), y = (k('KeyW') || k('ArrowUp')) - (k('KeyS') || k('ArrowDown')); if (input.joyActive) { x -= input.joyX; if (Math.abs(input.joyY) > 0.45) y -= input.joyY; } x -= pad.x; y -= Math.abs(pad.y) > 0.5 ? pad.y : 0; y += pad.go - pad.back + (hud.held.gas ? 1 : 0) - (hud.held.brake ? 1 : 0); hand.steer = clamp(-x, -1, 1); hand.go = clamp(y, -1, 1); return keys.has('Space') || pad.arms || hud.held.arms; }

    // ---- the picture on the booth at the exit, until he has gone away or rides again
    let hung = null; function unhang() { if (!hung) return; scene.remove(hung); hung.geometry.dispose(); hung.material.map.dispose(); hung.material.dispose(); hung = null; }
    function hang(image, [x, y, z, a]) { unhang(); const map = new T.CanvasTexture(image), k = (image.width / image.height) / (BOOTH.w / BOOTH.h); map.colorSpace = T.SRGBColorSpace; map.repeat.set(1, k); map.offset.set(0, (1 - k) / 2); hung = new T.Mesh(new T.PlaneGeometry(2 * BOOTH.w, 2 * BOOTH.h), new T.MeshBasicMaterial({ map, color: 0xd8d8d8, fog: false })); hung.name = 'W2 ride photo'; hung.position.set(x, y, z); hung.rotation.y = a; hung.raycast = () => {}; hung.updateMatrixWorld(true); hung.matrixAutoUpdate = false; scene.add(hung); }

    // ---- where a ride is offered
    const inside = (z, x, y, zz) => { if (Math.abs(y - FEET - z.y) > 2.4) return 1e9; if (z.r) { const d = hyp(x - z.x, zz - z.z); return d < z.r ? d / z.r : 1e9; } const c = Math.cos(z.a || 0), n = Math.sin(z.a || 0), u = (x - z.x) * c - (zz - z.z) * n, v = (x - z.x) * n + (zz - z.z) * c; return Math.abs(u) < z.hx && Math.abs(v) < z.hz ? 0.4 : 1e9; };
    function look() {
        const p = body().position; if (hung && hyp(p.x - hung.position.x, p.z - hung.position.z) > 70) unhang(); let best = 1e9, found = null, near = null, d0 = 22; for (const provide of providers) for (const post of provide.posts()) for (const z of post.zones) { const d = inside(z, p.x, p.y, p.z); if (d < best && post.ready()) { best = d; found = { post, zone: z }; } const far = hyp(p.x - z.x, p.z - z.z) - (z.r || z.hx); if (far < d0) { d0 = far; near = post; } }
        // What one walks towards is got ready; what one has left behind is let go.
        const next = found?.post || near; if (stand.on || cabins?.inside >= 0) return null; if (next && !next.look) return found; if (next) seat.ask(next.look.seat, next.look.tone || 0); else if (seat.stats.built > seat.stats.freed && !on) seat.forget(); return found;
    }

    // ---- getting on and off
    function act() {
        if (phase === 'play') return play.act(); if (phase === 'foot' && play?.panel.cardOpen) { play.panel.press(); return true; }
        if (phase === 'foot') { if (!prompt || state.mode !== 'FOOT') return false; const at = [body().position.x, body().position.z], line = prompt.post.line?.(prompt.zone); if (hud.photoOpen) hud.photo(null); if (prompt.post.play) { if (!play) return false; const post = prompt.post; if (play.begin(post) && play.on) { phase = 'play'; prompt = null; } return true; }
            if (line && line.join(...at)) { phase = 'line'; queue = { ...prompt, line, was: body().collisionResponse, x: at[0], z: at[1], t: 0 }; walked = 0; body().collisionResponse = false; stats.lines++; return true; }
            phase = 'in'; on = { post: prompt.post, zone: prompt.zone, near: at }; if (hud.photoOpen) hud.photo(null); hud.fade(0.001); return true; }
        if (phase === 'line') { stats.passes++; enter(); return true; }
        if (phase === 'ride' && free()) { phase = 'out'; picture && !picture.shown && (picture.due = true); } return true;
    }
    const free = () => on?.P && on.P.standing && gate > 0.45 && on.P.part > 0, closing = () => on.P.left < 4.6;
    // Out of the line: to the seat, or to wherever he walks.
    function unqueue() { if (!queue) return; const q = queue; queue = null; q.line.leave(); body().collisionResponse = q.was; }
    function enter() { const { post, zone } = queue; unqueue(); phase = 'in'; on = { post, zone, near: [zone.x, zone.z] }; hud.fade(0.001); }
    function step() { unqueue(); phase = 'foot'; prompt = null; looked = 0.8; hud.draw({}); }
    function wait(dt) {
        const b = body(), p = b.position, far = hyp(p.x - queue.x, p.z - queue.z); if (queue.t > 0 && far > 3) { step(); return; }
        const hand = wants(input.joyActive); walked = hand ? walked + dt : 0; if (walked > 0.3 && queue.t > 0.5) { step(); return; }
        if (!queue.post.ready()) { step(); return; } const s = queue.line.step(dt); queue.t += dt; if (!s || s.done || queue.t > 25) { enter(); return; } stats.waited = queue.t; const L = queue.post.look; seat.ask(L.seat, L.tone || 0); seat.step(phone ? 2 : 3);
        p.x = queue.x = s.x; p.z = queue.z = s.z; p.y = s.y + FEET; b.velocity.set(0, 0, 0); for (const q of [b.previousPosition, b.interpolatedPosition]) q?.copy(p); b.aabbNeedsUpdate = true; hero.heading = s.yaw; hero.group.position.x = s.x; hero.group.position.z = s.z; hero.group.rotation.y = s.yaw + (hero.modelForwardOffset ?? PI); if (s.moving) hero.blendLocomotion?.(1.6, Math.min(0.12, dt * 5));
        hud.draw({ queue: true, line: s.ahead ? `${say(TEXT.ahead)} ${s.ahead}${say(['', ' 人'])}\n${say(TEXT.about)} ${Math.ceil(s.left)}${say([' s', ' 秒'])}` : say(TEXT.next), main: [say(TEXT.pass), say(TEXT.now), pad.on ? 'Y' : 'F'] });
    }
    function jump() { if (phase === 'play') { play.leave(); return; } if (phase === 'line') { step(); return; } if (phase === 'ride' && !on.P.standing && !dark) { dark = 1; } }
    function sit() {
        stand.close(); on.post.admit?.(); const { post } = on, b = body(), L = post.look; on.P = post.begin(on.near, on.zone); on.def = post.def; on.pose = SEATS[L.seat]; const tone = on.P.tone ?? L.tone ?? 0, plate = { number: on.P.number ?? L.number ?? 1 + Math.abs(Math.floor(on.near[0] * 7 + on.near[1])) % 23, name: say(post.def.name), notice: say(post.def.notice), ...L.plate }; if (on.P.number !== undefined) plate.number = on.P.number;
        seat.open(L.seat, tone, plate); kept = { near: camera.near, fov: camera.fov, far: camera.far, response: b.collisionResponse, yaw: cam.yaw, pitch: cam.pitch }; b.collisionResponse = false; cam.yaw = 0; cam.pitch = 0.3; yaw = 0; pitch = -0.42; own = false; gate = 1; arms = 0; cupTurn = cupSpeed = 0; picture = null; phase = 'ride'; stats.boarded++; stats.last = post.id; feel.start(); moved = false; time = 0; soft.identity(); on.first = true; on.exit = post.exit(on.P); store('sessionStorage', KEEP, on.exit[0].toFixed(2) + ',' + on.exit[2].toFixed(2)); if (on.pose.mates.length) mates.sit(on.pose.mates, on.pose.hip);
    }
    // Everything back as it was; the body stays where it is unless `to` says where.
    function rise(to) {
        const b = body(); seat.close(); mates.rise(); feel.quiet(); if (on?.P) { on.P.leave?.(); on.post.end?.(on.P); } if (kept) { b.collisionResponse = kept.response; camera.near = kept.near; camera.fov = kept.fov; camera.updateProjectionMatrix(); cam.pitch = kept.pitch; cam.yaw = kept.yaw; kept = null; }
        b.velocity.set(0, 0, 0); if (to) { const [x, y, z, h] = to, d = b.position; d.set(x, y + FEET, z); for (const p of [b.previousPosition, b.interpolatedPosition]) p?.copy(d); b.aabbNeedsUpdate = true; hero.heading = h; cam.yaw = h; hero.group.position.copy(d); hero.group.rotation.set(0, h + (hero.modelForwardOffset ?? PI), 0); hero.resetJump?.(); hero.coyote = 0; }
        keys.clear(); store('sessionStorage', KEEP, null); on = null; phase = 'foot'; prompt = null; looked = 0; dark = 0; hud.draw({});
    }
    // Cut short: something took the player away, or the ride is gone. move: he still sits there and has to be set down.
    function abort(move) { if (phase === 'foot') return; if (phase === 'play') { stats.aborted++; play.abort(move); phase = 'foot'; fade = 0; prompt = null; looked = 0; return; } if (phase === 'line') { stats.aborted++; step(); return; } const to = on?.exit; stats.aborted++; if (phase === 'in') { phase = 'foot'; on = null; fade = 0; hud.fade(0); return; } rise(move ? to : null); fade = 0; hud.fade(0); }

    // ---- a frame, first part: the programme of the ride and what the player's hands do. `mine`: only the rides of this provider.
    function tick(dt, mine) { if (!on?.P || on.post.from !== mine) return; on.ticked = true; const up = hands(); arms += ((up && on.def.arms && !on.def.drive && gate < 0.2 ? 1 : 0) - arms) * Math.min(1, dt * 5.5); if (Math.abs(arms) < 0.002) arms = 0; if (phase === 'ride' && dark === 2) { on.P.skip(); dark = 3; feel.start(); } on.P.tick(dt, hand); }
    function spin(dt) { if (!on?.def?.spin) return 0; const going = on.P.standing ? 0 : 1; cupSpeed += (hand.steer * 2.6 * going - cupSpeed * 0.9) * dt; cupTurn += cupSpeed * dt; return cupTurn; }
    // The weakest phones draw a little coarser as long as one sits: the seat and he himself fill much of the picture. It changes while all is black,
    // and only if nobody else (the quality menu, a turned phone) has set it in the meantime.
    const COARSE = 0.85; let canvas = null, fine = 0, coarse = 0;
    function sharpness() { if (!low || !canvas) return; const want = phase === 'ride' || phase === 'out', now = canvas.getPixelRatio(); if (want && !fine) { fine = now; coarse = now * COARSE; canvas.setPixelRatio(coarse); } else if (!want && fine) { if (Math.abs(now - coarse) < 1e-6) canvas.setPixelRatio(fine); fine = 0; } }
    // Second part, when every bone is where it belongs.
    function update(dt) {
        sharpness(); readPad(); time += dt; if (phase !== 'foot' && state.mode !== 'FOOT') abort(false); const b = body(); if (play) { play.update(dt); if (phase === 'play') { if (play.on) return; phase = 'foot'; prompt = null; looked = 0.3; const shot = play.takeShot(); fade = play.cut ? 0 : 1; if (shot) { picture = shot; stats.photos++; } } } if (phase === 'line') { wait(dt); if (phase === 'line') return; }
        if (phase === 'foot') { if (fade > 0) { fade = Math.max(0, fade - dt / FADE); hud.fade(ease(fade)); } if (picture?.due && !picture.shown && picture.image) { picture.shown = true; hud.photo(picture.image, picture.name); if (picture.booth) hang(picture.image, picture.booth); picture = null; told = 0; } else if (hud.photoOpen && (told += dt) > 14) hud.photo(null); if (state.mode !== 'FOOT') { prompt = null; if (hud.built) hud.draw({}); return; } if ((looked -= dt) <= 0) { looked = 0.12; prompt = look(); } seat.step(phone ? 2 : 3); play?.foot(dt); const P = play?.panel.cardOpen ? null : prompt?.post, verb = P && (P.play ? P.verb : TEXT.board); hud.draw(P ? { main: [(verb ? say(verb) + (document.documentElement.lang === 'en' ? ' ' : '：') : '') + say(P.def.name), [P.cost?.(), P.line?.(prompt.zone) ? say(TEXT.join) : P.note ? say(P.note) : ''].filter(Boolean).join(' · '), pad.on ? 'Y' : 'F'] } : {}); return; }
        if (phase === 'in') { b.velocity.set(0, 0, 0); fade = Math.min(1, fade + dt / FADE); hud.fade(ease(fade)); const L = on.post.look; seat.ask(L.seat, L.tone || 0); seat.step(fade < 1 ? 3 : 9); mates.load(SEATS[L.seat].mates.length); if (fade < 1 || !seat.has(L.seat, L.tone || 0)) return; if (!on.post.ready()) { phase = 'foot'; on = null; return; } sit(); on.P.tick(0, hand); on.ticked = true; on.post.settle?.(); }
        if (!on.ticked) tick(dt, on.post.from); on.ticked = false; const P = on.P, def = on.def;
        // Called away: the body is no longer where the seat put it.
        if (moved && hyp(b.position.x - at.x, b.position.z - at.z) > 8 + 6 * dt * 60) { abort(false); return; }
        // The restraint: open while the ride stands long enough, closed before it starts.
        const want = P.standing && P.since > 0.9 && !closing() && phase === 'ride' ? 1 : P.standing && phase === 'out' ? 1 : 0, was = gate; gate = clamp(gate + clamp(want - gate, -dt / 1.5, dt / 1.3), 0, 1); if (was === 1 && gate < 1 || was > 0.06 && gate <= 0.06 || was === 0 && gate > 0) feel.say('gate');
        P.frame(frame.elements); const hit = P.hit || 0; if (P.hit) P.hit = 0; if (P.splash) { P.splash = 0; feel.say('splash'); } eye.copy(seat.rider.eye.lengthSq() ? seat.rider.eye : at.set(on.pose.hip[0], on.pose.hip[1] + 0.72, on.pose.hip[2])); const lift = !P.standing && P.track?.lift && (() => { const g = P.s(); return g > P.track.lift[0] && g < P.track.lift[1]; })(); feel.step(frame, eye, dt, def, { hit, lift, calm, going: !P.standing }); if (P.track?.drop) { const g = P.s(), d = P.track.drop[1] - 4; if (on.s < d && g >= d) feel.say('splash'); on.s = g; }
        if (P.count !== undefined && P.count !== on.count && P.state !== 'grid') { on.count = P.count; if (P.state === 'lights' || P.state === 'race') feel.say('beep', P.state === 'race' ? 1 : 0); }
        // The body goes along without weight.
        at.copy(eye).applyMatrix4(frame); at.y -= 0.5; b.position.set(at.x, at.y, at.z); b.velocity.set(0, 0, 0); for (const p of [b.previousPosition, b.interpolatedPosition]) p?.copy(b.position); b.aabbNeedsUpdate = true; moved = true;
        // The picture, at the great moment.
        if (!picture && def.photo && on.post.moment?.(P, on)) picture = { want: true, name: say(def.name), booth: on.post.booth };
        if (phase === 'out') { fade = Math.min(1, fade + dt / FADE); if (fade >= 1) { if (picture?.want) { picture.want = false; picture.due = false; } const shot = picture, done = on.post, to = done.exit(P); rise(to); done.left?.(); picture = shot?.image ? shot : null; if (picture) { picture.due = true; stats.photos++; } stats.left++; } } else if (dark) { if (dark === 1) { fade = Math.min(1, fade + dt / FADE); if (fade >= 1) dark = 2; } else if (dark === 3) { fade -= dt / FADE; if (fade <= 0) { fade = 0; dark = 0; } } } else if (fade > 0) fade = Math.max(0, fade - dt / (FADE * 1.5)); hud.fade(ease(clamp(fade, 0, 1))); if (phase === 'foot') return; draw(P, def);
    }
    function draw(P, def) {
        let line = '', count = ''; if (def.drive === 'kart') { const t = v => say(TEXT[v]); if (P.state === 'lights') count = String(P.count || ''); else if (P.state === 'race' && P.total < 1) count = t('go'); line = P.state === 'grid' ? t('soon') : P.final ? `${t('won')} ${P.final}/${P.karts}${say(['', ' 名'])}\n${t('best')} ${clockText(P.best)}` : `${t('lap')} ${Math.max(1, P.lap)}/${P.laps}   ${t('place')} ${P.place}/${P.karts}   ${clockText(P.lapTime)}` + (P.last ? `\n${t('last')} ${clockText(P.last)}   ${t('best')} ${clockText(P.best)}` : ''); } else if (def.drive) line = P.state === 'go' ? `${say(TEXT.left)} ${Math.ceil(P.time)}` : P.state === 'grid' ? say(TEXT.soon) : ''; else if (def.spin && !P.standing && P.part < 0.25) line = say(TEXT.turn);
        const off = phase === 'ride' && free() && !closing(); hud.draw({ riding: true, driving: !!def.drive, spinning: !!def.spin && !P.standing, arms: !!def.arms && !def.drive, skip: !P.standing && !dark && phase === 'ride', calm, line, count, main: off ? [say(TEXT.off), P.left < 1e8 ? say(TEXT.again) : say(TEXT.ready), pad.on ? 'Y' : 'F'] : null });
    }

    // ---- the picture of a frame: figure, vehicle and camera, once all else has moved. true: the camera is the rider's.
    let stamp = -1, seen = 0, cabins = null; function view(renderer) {
        canvas = renderer;
        photo.keep(renderer); play?.seen(renderer); if (phase === 'play') return play.view(renderer); if (!riding() || !on?.P || !moved) return false; const now = time; if (stamp !== now) { stamp = now;
            // What the game made of a drag or the right stick since the last frame turns the head, as far as a neck and a harness let it.
            const dy = cam.yaw, dp = cam.pitch - 0.3; cam.yaw = 0; cam.pitch = 0.3; if (Math.abs(dy) + Math.abs(dp) > 0.002) own = true; if (!own) pitch += ((on.P.standing ? -0.42 : -0.16) - pitch) * (1 - Math.exp(-1.4 * clamp(now - turned, 0, 0.1))); const lag = clamp(now - turned, 0.001, 0.1); turned = now; yaw = clamp(yaw + clamp(dy, -0.5, 0.5), -2.1, 2.1); pitch = clamp(pitch - clamp(dp, -0.3, 0.3), -1.25, 1.25);
            const steer = on.def.spin ? cupTurn * 1.6 : on.P.steer || 0, F = feel.F; seat.update(frame, { gate: ease(gate), arms, steer: steer * (on.def.spin ? 1 : -1), sway: F.body, side: F.side, night: night(), time }); eye.copy(seat.rider.eye); mates.pose(frame, time, F, arms, night());
            // The head keeps itself a little more level than the seat, and follows its turns softly; in a loop it goes round with it.
            frame.decompose(s, q, size); ahead.set(0, 0, 1).applyQuaternion(q); const up = s.set(0, 1, 0).applyQuaternion(q).y; e.set(-Math.asin(clamp(ahead.y, -1, 1)), Math.atan2(ahead.x, ahead.z), 0); flat.setFromEuler(e); q1.copy(q).slerp(flat, (calm ? 0.8 : 0.34) * ease(clamp((up - 0.35) / 0.45, 0, 1)) * (1 - ease(clamp((Math.abs(ahead.y) - 0.6) / 0.3, 0, 1)))); if (on.first) { soft.copy(q1); on.first = false; } else { const gap = soft.angleTo(q1); soft.slerp(q1, Math.min(1 - Math.exp(-16 * lag), gap > 1e-4 ? SPIN * lag / gap : 1)); }
            eye.x += F.sway.x + 0.05 * Math.sin(yaw); eye.y += F.sway.y; eye.z += F.sway.z + 0.03 * (1 - Math.cos(yaw)); camera.position.copy(eye).applyMatrix4(frame); e.set(pitch + F.shake.y + F.sway.y * 0.35, PI + yaw + F.shake.x, F.sway.x * -0.5); camera.quaternion.copy(soft).multiply(q.setFromEuler(e)); if (camera.parent) camera.updateMatrix(); const fov = (camera.aspect < 1 ? 84 : 72) + F.fov; camera.near = NEAR; camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
            if (picture?.want) { picture.want = false; seat.rider.head(true); picture.shot = photo.shoot(renderer, frame, on.pose, { night: night(), attach: on.post.attach, layers: camera.layers.mask, done: image => { if (picture) picture.image = image; } }); seat.rider.head(false); if (!picture.shot) picture = null; } }
        return true;
    }
    return {
        // The cable car: once the camera stands in its cabin (../index.js), the player's body and the fittings. ride: of ../hill/ride.js.
        cabin(ride) { cabins = ride; if (!ride || phase !== 'foot') { stand.close(); return; } const dt = time - seen; seen = time; stand.view(ride, clamp(dt, 0, 0.1), night()); if (ride.inside >= 0 && !stand.on) seat.step(4); }, stand,
        add(p) { providers.add(p); return p; }, remove(p) { if (on?.post.from === p || queue?.post.from === p) abort(true); providers.delete(p); if (prompt?.post.from === p) prompt = null; }, tick, spin, update, view, act, jump, abort, called() { if (phase !== 'foot') abort(false); }, lost() { if (phase !== 'foot') abort(true); stand.close(); },
        // Stage D. kit: what play.js works with; the park gives it here and takes it away again.
        kit: { THREE: T, scene, camera, hero, input, cam, state, player, seat, hud, photo, low, phone, night, audio }, get play() { return play; }, set play(p) { if (!p && phase === 'play') abort(true); play = p; }, get aloft() { return phase === 'play' && play.aloft; },
        get active() { return phase !== 'foot'; }, get phase() { return phase; }, get on() { return on; }, get queue() { return queue; }, get wants() { return wants(true); }, get gate() { return gate; }, get arms() { return arms; }, get prompt() { return prompt; }, get free() { return phase === 'ride' && free() && !closing(); }, get calm() { return calm; }, set calm(v) { calm = !!v; }, get picture() { return picture; }, get yaw() { return yaw; }, get pitch() { return pitch; }, turnHead(y, p) { yaw = y; pitch = p; own = true; }, hides: () => riding() && on?.P ? on.P.bone : -1, frame, seat, feel, hud, mates, photo, stats, night, get hung() { return hung; },
        dispose() { abort(true); unhang(); window.removeEventListener('keydown', keydown, true); window.removeEventListener('keyup', keyup, true); window.removeEventListener('blur', blur); document.removeEventListener('click', click, true); seat.dispose(); mates.dispose(); photo.dispose(); }
    };
}
