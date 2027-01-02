// T-055: what a person does after something happened to them. While p.held is set the crowd (crowd.js) leaves them alone and this
// file moves them, a step a frame; then give() hands them back where they stand. Nobody here has a body in the physics engine.
//   stagger  pushed: a step or two, looks round; with a slow car: to the side of it
//   down     falls or is thrown, slides, lies; gets up, or (thrown) lies until nobody looks and is gone
//   flee     runs from what frightened them; also the way back to the pavement
//   angry    turns, shakes a fist
//   idle     stands and looks at it
// Others may add to STEPS (state -> step(p, hold, dt)) and call enter(p, state).
import { POSES as P, SIZE, STAND, between, stride } from './fall.js';

const hyp = (x, z) => Math.sqrt(x * x + z * z), TAU = Math.PI * 2, wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const G = 9.81, RUN = 3.9, FALL = 0, LIE = 1, RISE = 2, LONG = [0.45, 0.85, -0.45, -0.85], ROUND = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45, 1.9, -1.9, 2.4, -2.4, Math.PI];
const UP = { back: [[P.backSit, 0.7], [P.squat, 0.6], [STAND, 0.5]], face: [[P.faceUp, 0.65], [P.kneel, 0.55], [STAND, 0.55]], heap: [[P.squat, 0.6], [STAND, 0.5]] };
const RUNNERS = 24;      // at once; who is frightened beyond that only looks

export function createReact({ crowd, nav, place, clips, actors, random, most, wet = null }) {
    const people = crowd.people, stats = { down: 0, running: 0, fell: 0, thrown: 0, fled: 0, faded: 0 };
    // ---- where a body can be: on what one sees, outside of everything solid, not in the water, no step higher or deeper than a kerb
    function floorAt(x, z) { const y = nav.yAt(x, z); if (y < -1e8 || nav.flatAt(x, z)) return y; const h = place.floorAt(x, z); return h !== null && Math.abs(h - y) < 0.35 ? h : y; }
    function free(x, z, y, r) {
        const h = nav.yAt(x, z); if (h < -1e8 || h > y + 0.3 || h < y - 0.3) return false; const kind = nav.kindAt(x, z);
        if (kind === 1 && nav.roomAt(x, z) >= 4) return true; if (nav.solidAt(x, z, h, r)) return false; return kind === 1 || !wet || !wet(x, z, h);
    }
    // Lying, the whole length counts, not only the middle.
    function room(x, z, y, yaw, long) { if (!free(x, z, y, 0.24)) return false; if (long) { const s = Math.sin(yaw), c = Math.cos(yaw); for (let i = 0; i < 4; i++) if (!free(x + s * LONG[i], z + c * LONG[i], y, 0.2)) return false; } return true; }
    // Moves somebody as far as there is room, along the wall if one is in the way; false if something was.
    function go(p, dx, dz, y, long = false, yaw = p.yaw) {
        const n = Math.max(1, Math.ceil(hyp(dx, dz) / 0.12)); dx /= n; dz /= n; let whole = true;
        for (let i = 0; i < n; i++) { if (room(p.x + dx, p.z + dz, y, yaw, long)) { p.x += dx; p.z += dz; } else { whole = false; if (room(p.x + dx, p.z, y, yaw, long)) p.x += dx; else if (room(p.x, p.z + dz, y, yaw, long)) p.z += dz; else break; } y = nav.yAt(p.x, p.z); }
        return whole;
    }

    class Hold {
        constructor() { this.was = new Float32Array(SIZE); this.clear(); }
        clear() { this.state = 'idle'; this.t = this.dur = this.vx = this.vz = this.vy = this.alt = this.yaw = this.rest = this.think = this.speed = this.v = this.u = this.dx = this.dz = this.pt = this.i = this.sx = this.sz = this.tx = this.tz = this.stuck = 0; this.pd = 1; this.phase = FALL; this.goal = this.to = STAND; this.way = null; this.source = null; this.want = ''; this.up = this.upto = 0; this.air = this.thrown = this.face = this.long = this.back = this.aside = this.told = this.panic = this.after = this.hurt = false; }
        step(p, dt) {
            this.t += dt; p.ta += dt * (p.a.travel ? p.rate : 1); if (p.mix > 0) { p.tb += dt; p.mix = Math.max(0, p.mix - dt / 0.3); if (!p.mix) p.b = null; }
            const x = p.x, z = p.z; if (this.up > 0) rising(p, this, dt); else STEPS[this.state](p, this, dt);
            if (p.held) { const k = Math.min(1, 6 * dt); p.vx += ((p.x - x) / dt - p.vx) * k; p.vz += ((p.z - z) / dt - p.vz) * k; }
        }
    }
    // A new pose from wherever the body is now.
    function shape(p, h, goal, seconds) { h.was.set(p.bend); h.goal = goal; h.to = p.serial & 1 && goal.other || goal; h.pt = 0; h.pd = seconds; }
    function bending(p, h, dt) { h.pt += dt; between(p.bend, h.was, h.to, h.pt / h.pd); }
    const pool = Array.from({ length: most + RUNNERS + 8 }, () => new Hold()), bends = Array.from({ length: pool.length }, () => new Float32Array(SIZE));
    // Somebody in a line or at a post (T-060) is let go first.
    const loose = p => { if (p.held?.free) p.held.free(p); };
    function enter(p, state, source = null) {
        loose(p);
        const h = p.held || pool.pop() || new Hold(); h.clear(); h.state = state; h.source = source; p.held = h; if (!p.bend) { p.bend = bends.pop() || new Float32Array(SIZE); p.bend.fill(0); } p.rate = 1; p.r = 0.3; p.on = true; p.dy = 0; known(p); return h;
    }
    // The last place on the pavement they were at: whence they came they can go back.
    function known(p) { if (nav.kindAt(p.x, p.z) === 1 && nav.roomAt(p.x, p.z) >= 3) { p.actor.homeX = p.x; p.actor.homeZ = p.z; } }
    function stand(p) { p.act = 'idle'; crowd.play(p, crowd.clipOf(p, 'idle')); }
    // Off the seat: to the nearest free ground, rather in front of it.
    function leaveSeat(p, h, seconds) {
        let best = 1e9; const x0 = p.x, z0 = p.z, y = p.y - p.dy; h.sx = x0; h.sz = z0; h.tx = x0; h.tz = z0;
        for (let k = 0; k < 16; k++) for (let r = 0.5; r < 2; r += 0.3) { const a = p.yaw + k / 16 * TAU, x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r, d = r + 0.5 * (1 - Math.cos(a - p.yaw)); if (d < best && free(x, z, y, 0.24)) { best = d; h.tx = x; h.tz = z; } }
        h.up = h.upto = seconds; h.alt = p.y; crowd.take(p); p.mode = 'stand'; stand(p);
    }
    function rising(p, h, dt) {
        h.up -= dt; const k = 1 - Math.max(0, h.up) / h.upto; p.x = h.sx + (h.tx - h.sx) * k; p.z = h.sz + (h.tz - h.sz) * k; const y = floorAt(p.x, p.z); if (y > -1e8) p.y = h.alt + (y - h.alt) * k; bending(p, h, dt);
        if (h.up <= 0) { h.up = 0; h.t = 0; if (h.want) { const { want, dx, dz, v, u, source } = h; h.want = ''; h.back = false; act(p, want, dx, dz, v, u, source); } }
    }

    // ---- struck
    const lying = p => p.held?.state === 'down' && p.held.phase !== RISE;
    function vacancy() {
        let n = 0, old = null; for (const p of people) if (lying(p)) { n++; if (p.held.phase === LIE && (!old || p.held.t > old.held.t)) old = p; } if (n < most) return true; if (!old) return false;
        if (crowd.safe(old.x, old.y, old.z, 0.5)) { stats.faded++; crowd.remove(old); } else getUp(old, old.held); return true;
    }
    function struck(p, want, hit, v) {
        loose(p); const h = p.held, source = hit.source; let dx = hit.impulse.x, dz = hit.impulse.z; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
        if (h?.want) return null;
        if (lying(p)) { if (hit.kind === 'vehicle' && h.phase === LIE) aside(p, h, hit, dx, dz, Math.min(v, 2)); return null; }
        if (want === 'aside' && h?.aside) { aside(p, h, hit, dx, dz, v); h.t = Math.min(h.t, 0.3); return null; }
        if (want === 'stagger' && (h && h.state !== 'flee' && h.state !== 'idle' || crowd.clock - (p.bumped ?? -9) < 1.2)) return null;
        if (want === 'thrown') { const o = Math.max(-1, Math.min(1, (p.x - hit.point.x) * dz - (p.z - hit.point.z) * dx)) * 0.3, s = Math.sin(o), c = Math.cos(o), x = dx; dx = x * c + dz * s; dz = dz * c - x * s; }      // off the corner of a car: a little to that side
        // How fast they go down: off the front of a car, with it and to the side they are on, so that it does not run over them.
        let u = want === 'thrown' ? Math.min(13, 1.5 + v * 0.4) : 1.1 + 0.22 * v; if (want === 'down' && hit.kind === 'vehicle') { const w = (p.x - hit.point.x) * dz - (p.z - hit.point.z) * dx >= 0 ? 2 : -2, x = dx * v + dz * w, z = dz * v - dx * w; u = hyp(x, z); dx = x / u; dz = z / u; }
        if ((want === 'down' || want === 'thrown') && !vacancy()) want = 'stagger'; p.bumped = crowd.clock;
        if (p.mode === 'sit' && !h) {      // sitting people get up first
            const s = enter(p, 'stagger', source); shape(p, s, P.trip, 0.3); leaveSeat(p, s, want === 'thrown' || want === 'down' ? 0.28 : 0.55); s.want = want; s.dx = dx; s.dz = dz; s.v = v; s.u = u;
        } else { act(p, want, dx, dz, v, u, source); if (want === 'aside') aside(p, p.held, hit, dx, dz, v); }
        actors.emit('hit', p.actor, source, hit.kind, want, v); return want;
    }
    function act(p, want, dx, dz, v, u, source) {
        if (want === 'down' || want === 'thrown') { fall(p, dx, dz, v, u, want === 'thrown', source); return; }
        if (p.mode !== 'walk' || p.held?.state === 'flee') { crowd.take(p); p.mode = 'walk'; } p.stopping = p.turned = false;
        const h = enter(p, 'stagger', source), ahead = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) > 0; h.dur = 0.95; h.hurt = want === 'aside'; h.aside = want === 'aside'; const k = want === 'aside' ? 0 : 0.35 * Math.min(v, 5); h.vx = dx * k; h.vz = dz * k; stand(p); shape(p, h, ahead ? P.trip : P.reel, 0.17);
    }
    // Out of the way of a slow car: with it a little faster than it goes, and to the side one is on.
    function aside(p, h, hit, dx, dz, v) { const s = (p.x - hit.point.x) * dz - (p.z - hit.point.z) * dx >= 0 ? 1 : -1, w = h.stuck > 0 ? -s : s; h.vx = dx * v * 1.08 + dz * w * 1.7; h.vz = dz * v * 1.08 - dx * w * 1.7; }

    function fall(p, dx, dz, v, u, thrown, source) {
        crowd.take(p); p.mode = 'walk'; const h = enter(p, 'down', source), f = Math.atan2(dx, dz), y = floorAt(p.x, p.z); stand(p); let way = f, long = false;
        for (let i = 0; i < ROUND.length && !long; i++) if (room(p.x, p.z, y, f + ROUND[i], true)) { long = true; way = f + ROUND[i]; }
        h.thrown = thrown; h.long = long; h.face = Math.cos(way - p.yaw) > 0; h.yaw = h.face ? way : way + Math.PI; h.alt = y; h.vx = dx * u; h.vz = dz * u; h.hurt = true;
        if (thrown) { h.air = true; h.vy = Math.min(5, 1.8 + v * 0.08); p.on = false; shape(p, h, long ? h.face ? P.flyFace : P.fly : P.heap, 0.26); stats.thrown++; } else { shape(p, h, long ? h.face ? P.faceGo : P.backGo : P.heap, long ? 0.26 : 0.5); stats.fell++; }
        h.rest = thrown ? 14 + 8 * random() : 2.2 + 2 * random();
    }
    function getUp(p, h) { h.phase = RISE; h.way = !h.long ? UP.heap : h.face ? UP.face : UP.back; h.i = 0; shape(p, h, h.way[0][0], h.way[0][1]); p.r = 0.3; p.leave = 0; }
    function landed(p, h) { h.air = false; h.vy = 0; p.on = true; p.r = 0.6; if (!h.told) { h.told = true; actors.emit('down', p.actor, h.source, '', 'down', 0, h.thrown); } }

    // ---- a step of each state
    const look = (p, h, dt, k = 6) => { if (h.source) { const a = wrap(Math.atan2(h.source.x - p.x, h.source.z - p.z) - p.yaw); p.yaw += a * Math.min(1, k * dt); } };
    const settle = p => { const y = floorAt(p.x, p.z); if (y > -1e8) p.y += (y - p.y) * 0.5; };
    const STEPS = {
        idle(p, h, dt) { bending(p, h, dt); look(p, h, dt, 5); settle(p); if (h.t > h.dur) { if (h.panic) flee(p, h.source); else if (p.actor.attitude === 'hostile') angry(p, h.source); else back(p); } },
        stagger(p, h, dt) {
            if (hyp(h.vx, h.vz) > 0.02) { if (!go(p, h.vx * dt, h.vz * dt, floorAt(p.x, p.z)) && h.aside) h.stuck += dt; else h.stuck = Math.max(0, h.stuck - dt); }
            const k = Math.exp(-(h.aside ? h.t > 0.35 ? 5 : 0 : 3.2) * dt); h.vx *= k; h.vz *= k; settle(p); if (h.t > 0.12) look(p, h, dt, 5);
            if (h.goal !== STAND && h.t > 0.24) shape(p, h, STAND, 0.6); bending(p, h, dt);
            if (h.t > h.dur) { const m = p.actor.attitude; if (h.hurt && m === 'timid') flee(p, h.source); else if (m === 'hostile' || h.hurt && random() < 0.4) angry(p, h.source); else back(p); }
        },
        down(p, h, dt) {
            if (h.phase === RISE) { settle(p); bending(p, h, dt); if (h.pt >= h.pd) { if (++h.i < h.way.length) shape(p, h, h.way[h.i][0], h.way[h.i][1]); else if (p.actor.attitude === 'timid' || h.thrown || p.actor.attitude === 'calm' && random() < 0.35) flee(p, h.source, 4); else angry(p, h.source); } return; }
            p.yaw += wrap(h.yaw - p.yaw) * Math.min(1, 9 * dt); bending(p, h, dt); const speed = hyp(h.vx, h.vz);
            if (speed > 0.03) { const was = nav.yAt(p.x, p.z); if (!go(p, h.vx * dt, h.vz * dt, was, h.long, h.yaw)) { h.vx *= 0.4; h.vz *= 0.4; } const s = h.air ? speed : Math.max(0, speed - (h.thrown ? 7.5 : 4) * dt); h.vx *= s / speed; h.vz *= s / speed; }
            const y = floorAt(p.x, p.z);
            if (h.air) { h.vy -= G * dt; h.alt += h.vy * dt; if (h.alt <= y) { landed(p, h); shape(p, h, h.long ? h.face ? P.faceLie : P.backLie : P.heap, 0.2); } p.dy = Math.max(0, h.alt - y); p.y = y + p.dy; return; }
            p.dy = 0; p.y += (y - p.y) * Math.min(1, 14 * dt);
            if (h.phase === FALL) { if (!h.thrown && h.long && h.pt >= h.pd && h.i === 0) { h.i = 1; shape(p, h, h.face ? P.faceLie : P.backLie, 0.3); } else if (h.pt >= h.pd) { if (!h.told) landed(p, h); h.phase = LIE; h.t = 0; } return; }
            if (h.t > h.rest) { if (!h.thrown) getUp(p, h); else if (!h.after) { h.after = true; p.leave = 2; } }      // crowd.js takes away whoever has `leave`, as soon as nobody can see it
        },
        flee(p, h, dt) {
            if ((h.think -= dt) <= 0) { h.think = 0.22 + 0.08 * random(); plan(p, h); }
            const a = wrap(h.yaw - p.yaw), top = h.back ? 1.45 : RUN * (h.panic ? 1 : 0.92); p.yaw += Math.max(-7 * dt, Math.min(7 * dt, a)); const goal = h.stuck > 2 ? 0 : top * Math.max(0.25, Math.cos(a)); h.speed += Math.max(-9 * dt, Math.min(6 * dt, goal - h.speed));
            if (h.stuck > 2) { if (h.goal !== P.shrink) shape(p, h, P.shrink, 0.3); if (p.a.travel) stand(p); } else if (h.speed > 0.3) { if (!p.a.travel) crowd.play(p, crowd.clipOf(p, 'brisk')); const goal = h.back ? STAND : h.panic ? P.panic : P.run; if (h.goal !== goal) shape(p, h, goal, 0.35); }
            const k = h.back ? 0 : Math.min(1, h.speed / RUN); if (p.a.travel) p.rate = Math.max(0.5, h.speed / (p.a.speed * p.body.scale * (1 + 0.62 * k)));
            const y = floorAt(p.x, p.z); if (h.speed > 0.02 && !go(p, Math.sin(p.yaw) * h.speed * dt, Math.cos(p.yaw) * h.speed * dt, y)) { h.speed *= 0.6; h.think = Math.min(h.think, 0.05); } apart(p); settle(p);
            bending(p, h, dt); if (k > 0.05 && !(h.stuck > 2)) stride(p.bend, clips, p, k);
            if (h.t > h.dur) { if (crowd.give(p, h.t > h.dur + 6)) { crowd.play(p, crowd.clipOf(p, 'brisk')); p.gait = 'brisk'; p.mode = 'walk'; p.rate = p.pace = 1; p.lost = true; if (!p.a.travel) crowd.begin(p); drop(h); } else { h.back = true; if (h.t > h.dur + 25) p.leave = 2; } }
        },
        angry(p, h, dt) { look(p, h, dt, 7); settle(p); if (h.t > h.dur - 0.35 && h.goal !== STAND) shape(p, h, STAND, 0.35); bending(p, h, dt); if (h.goal !== STAND) { p.bend[9] += 16 * Math.sin(h.t * 15) * Math.min(1, h.t * 3); p.bend[7] += 7 * Math.sin(h.t * 15 + 0.6); } if (h.t > h.dur) { p.gait = 'brisk'; back(p); } }
    };
    function angry(p, source) { const h = enter(p, 'angry', source); h.dur = 2 + random(); stand(p); shape(p, h, P.fist, 0.28); }
    // Back into the crowd; from a carriageway first to the pavement.
    function back(p) {
        const h = p.held; if (crowd.give(p)) { p.rate = 1; if (p.mode === 'stand') { crowd.act(p, 'look'); p.until = crowd.clock + 2 + 3 * random(); } else { p.mode = 'walk'; p.pause = 0; if (!p.zebra) p.cross = 0; } drop(h); return; }
        crowd.take(p); p.mode = 'walk'; const n = enter(p, 'flee'); n.back = true; n.dur = 0.5; shape(p, n, STAND, 0.3);
    }
    function drop(h) { h.source = null; if (!pool.includes(h)) pool.push(h); }
    function flee(p, source, seconds = 0) {
        if (stats.running >= RUNNERS) { angry(p, source); return; }
        crowd.take(p); p.mode = 'walk'; const h = enter(p, 'flee', source); h.dur = seconds || 4.5 + 3 * random(); h.panic = p.actor.attitude === 'timid' && random() < 0.6; h.yaw = p.yaw; stats.running++; stats.fled++; actors.emit('flee', p.actor, source);
    }
    // Somebody sees something frightening. `run`: how likely calm people run, 0..1; timid ones always do.
    function scare(p, source, run) {
        loose(p); const h = p.held; if (h) return false; const m = p.actor.attitude, runs = m === 'timid' || m === 'calm' && random() < run, sat = p.mode === 'sit'; if (!sat) crowd.take(p);
        const n = enter(p, 'idle', source); n.panic = runs; n.dur = runs ? 0.12 + 0.4 * random() : 1.6 + 2 * random(); if (sat) { shape(p, n, STAND, 0.4); leaveSeat(p, n, 0.6); } else { p.mode = 'walk'; stand(p); shape(p, n, runs && m === 'timid' ? P.shrink : STAND, 0.2); } return true;
    }

    // ---- which way to run: sixteen directions, how far each is free, how much it leads away; on a carriageway only who is on one
    function plan(p, h) {
        const s = h.source, y = floorAt(p.x, p.z), here = nav.kindAt(p.x, p.z); known(p); let want = p.yaw;
        if (h.back || !s) { if (here === 1 && h.t > h.dur) { h.t = h.dur + 6.1; } if (!pavement(p, h)) { h.stuck++; return; } want = Math.atan2(h.tx - p.x, h.tz - p.z); }
        else { let ax = p.x - s.x, az = p.z - s.z; const l = hyp(ax, az) || 1, v = hyp(s.vx || 0, s.vz || 0); ax /= l; az /= l; if (v > 3 && l < 25) { const q = (ax * s.vz - az * s.vx) / v >= 0 ? 1 : -1; ax = ax * 0.5 + q * s.vz / v; az = az * 0.5 - q * s.vx / v; } want = Math.atan2(ax, az); }
        let best = -1e9, most = 0;
        for (let k = 0; k < 16; k++) {
            const a = want + k / 16 * TAU, sx = Math.sin(a), sz = Math.cos(a); let sum = 0, g = y;
            for (let d = 0.5; d < 3.6; d += 0.5) { const x = p.x + sx * d, z = p.z + sz * d; if (!free(x, z, g, 0.26)) break; const kind = nav.kindAt(x, z); if (!kind && here === 1) break; sum += kind === 1 ? 1 : kind ? 0.8 : 0.45; g = nav.yAt(x, z); }
            const v = Math.cos(a - want) * 1.5 + sum * 0.34 - Math.abs(wrap(a - p.yaw)) * 0.12 - (sum < 0.4 ? 9 : 0); if (v > best) { best = v; h.yaw = a; most = sum; }
        }
        h.stuck = most > 0 ? 0 : h.stuck + 1;
    }
    // The nearest pavement; if that has not been reached in six seconds, the last they were on; then one farther off; and again.
    function pavement(p, h) { const n = Math.floor(Math.max(0, h.t - h.dur) / 6) % 3; if (n === 1 && p.actor.homeX === p.actor.homeX) { h.tx = p.actor.homeX; h.tz = p.actor.homeZ; return true; } for (let r = n === 2 ? 9 : 0; r < 26; r += 1) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (nav.kindAt(x, z) === 1 && nav.roomAt(x, z) >= 3) { h.tx = x; h.tz = z; return true; } } return false; }
    // Runners go round others at the last moment.
    function apart(p) { for (let i = 0; i < people.length; i++) { const q = people[i]; if (q === p || !q.on) continue; const dx = p.x - q.x, dz = p.z - q.z; if (dx > 0.55 || dx < -0.55 || dz > 0.55 || dz < -0.55) continue; const d = hyp(dx, dz); if (d < 0.55 && d > 1e-3) go(p, dx / d * (0.55 - d) * 0.6, dz / d * (0.55 - d) * 0.6, nav.yAt(p.x, p.z)); } }

    // Each frame: how many are what, and whoever is back in the crowd straightens up.
    function update(dt) {
        let down = 0, running = 0; const k = Math.exp(-7 * dt);
        for (let n = 0; n < people.length; n++) { const p = people[n], h = p.held; if (h) { if (h.state === 'flee') running++; else if (h.state === 'down' && h.phase !== RISE) down++; } else if (p.bend) { let most = 0; for (let i = 0; i < SIZE; i++) { p.bend[i] *= k; most = Math.max(most, Math.abs(p.bend[i])); } if (most < 0.4) { bends.push(p.bend); p.bend = null; } } }
        stats.down = down; stats.running = running;
    }
    return { STEPS, enter, struck, scare, flee, back, update, stats, room, free, floorAt, go, lying, ground: (p, x, z) => { const a = nav.yAt(x, z), b = p.y - p.dy; return a > b - 0.6 && a < b + 0.6 ? a - b : 0; } };
}
