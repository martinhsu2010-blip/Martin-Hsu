// T-060 stage D: the two games of the stalls, played in the first person: the duck gallery (a cork gun of its own, ducks on three rails, stars that pop up, a golden
// duck) and the ring toss (six rings, fifteen bottles). Each is an activity of play.js: start, tick, view, act, line, stop. Places here are those of the stall: origin
// in its middle, the counter to +z, so that the player stands at +z and looks to -z.
import { say } from './land.js';
import { gun, cork, target, ring, plush, MUZZLE, GRIP, FORE, NECK, RING, RAILS, RAIL_Z, HALF, TIERS, BOTTLES } from './toys.js';
import { KINDS } from './wallet.js';
import { prizeName } from './panel.js';
const { min, max, abs, hypot: hyp, PI, sin, cos } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mod = (a, n) => ((a % n) + n) % n;
export const STAND = 2.62, PRICE = 5;
export const GAMES = { gallery: { name: ['Duck Gallery', '鴨子射擊'], verb: ['Play', '玩一局'], seconds: 30, levels: [5, 11, 18] }, toss: { name: ['Ring Toss', '套圈圈'], verb: ['Play', '玩一局'], rings: 6, levels: [1, 3, 5] } };
// Prize for so many points: 0 none, 1 small, 2 medium, 3 giant. Which animal it is goes round, so that one gets them all in time.
export const sizeFor = (game, points) => GAMES[game].levels.filter(l => points >= l).length;
const won = wallet => Object.values(wallet.book().prizes).reduce((a, n) => a + n, 0), kindFor = (wallet, points) => KINDS[(won(wallet) + points) % KINDS.length];

// What both have in common: paying, the result, the toy in the arms, another round.
function round(c, id, begin) {
    const G = { id, state: 'idle', points: 0, prize: null, toy: null, rounds: 0, ready: 0 }, back = () => c.leave();
    // Who is still shooting when the time is up has not asked for another round.
    G.pay = () => { if (c.time < G.ready) return; c.panel.shut(); G.drop(); const how = c.wallet.spend(PRICE); c.sfx.play('coin'); c.note(how === 'paid' ? say([`Paid $${PRICE}`, `已付 $${PRICE}`]) : say(['This round is on the house', '這局由攤位請客'])); G.state = 'play'; G.points = 0; G.rounds++; begin(); };
    G.offer = () => { G.state = 'menu'; const d = GAMES[id], L = d.levels; c.panel.open({ title: say(d.name), note: id === 'gallery' ? say([`${d.seconds} seconds. Duck 1, star 3, golden duck 5. Prizes from ${L[0]}, ${L[1]} and ${L[2]} points.`, `限時 ${d.seconds} 秒。鴨子 1 分、星星 3 分、金鴨 5 分。${L[0]}、${L[1]}、${L[2]} 分各有獎品。`]) : say([`${d.rings} rings. Bottle 1, golden bottle 3. Prizes from ${L[0]}, ${L[1]} and ${L[2]} points.`, `共 ${d.rings} 個圈。瓶子 1 分、金瓶 3 分。${L[0]}、${L[1]}、${L[2]} 分各有獎品。`]), items: [{ label: say(['Play', '開始']), price: c.wallet.cash >= PRICE ? '$' + PRICE : say(['on the house', '攤位請客']), run: G.pay }], back }); };
    G.result = () => { G.state = 'menu'; G.ready = c.time + 0.9; const size = sizeFor(id, G.points), best = c.wallet.best(id, G.points); G.prize = null; if (size) { const kind = kindFor(c.wallet, G.points); G.prize = c.wallet.prize(kind, size); G.toy = c.prop('toy', K => plush(K, kind, size)); c.sfx.play('win'); } else c.sfx.play('bell'); const L = GAMES[id].levels, next = L[size];
        c.panel.open({ title: `${G.points} ${say(G.points === 1 ? ['point', '分'] : ['points', '分'])}${best && G.rounds > 1 ? ' · ' + say(['your best', '個人最佳']) : ''}`, note: (G.prize ? `${say(['You won: ', '獲得'])}${prizeName(G.prize.kind, G.prize.size)}` : say(['No prize this time.', '這次沒有獎品。'])) + (next ? say([` Next prize at ${next} points.`, ` ${next} 分可得下一級獎品。`]) : ''), items: [{ label: say(['Play again', '再玩一局']), price: c.wallet.cash >= PRICE ? '$' + PRICE : say(['on the house', '攤位請客']), run: G.pay }], back }); };
    G.drop = () => { if (G.toy) { c.drop(G.toy); G.toy = null; } };
    // The toy in both hands, before one's chest.
    G.hug = (h, e) => { const k = G.prize ? 0.05 + 0.035 * G.prize.size : 0.1, y = e[1] - 0.44 - 0.03 * G.prize.size, z = e[2] + 0.36 + 0.05 * G.prize.size; G.toy.at.makeRotationY(PI + 0.25 * sin(c.time * 1.3)); G.toy.at.setPosition(0, y, z); for (const [s, x] of [['L', 1], ['R', -1]]) Object.assign(h[s], { p: [x * k, y + 0.1, z - 0.02], thumb: [0, 1, 0.1], palm: [-x, 0, 0.1], r: 0.03, curl: 0.35 }); };
    return G;
}

// ---- the duck gallery
export function createGallery(c) {
    const G = round(c, 'gallery', begin), T = c.T, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), one = new T.Vector3(1, 1, 1), flip = new T.Vector3(-1, 1, 1), v = new T.Vector3(), dir = new T.Vector3(); let set = null, post = null, clock = 0, left = 0, wait = 0, kick = 0, gunProp = null, shots = [], stars = 0, pitch = 0, flash = 0;
    const list = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) list.push({ kind: 0, row: r, i, x0: i * (2 * HALF + 0.5) / 4, v: [0.62, -0.8, 0.95][r], x: 0, y: RAILS[r], up: 1, hit: -9, on: true }); for (let i = 0; i < 3; i++) list.push({ kind: 1, row: i, i, x: [-1.35, 0.1, 1.5][i], y: RAILS[[2, 0, 1][i]] + 0.16, up: 0, hit: -9, on: false, v: 0 }); list.push({ kind: 2, row: 1, i: 0, x0: 0, v: 1.75, x: -9, y: RAILS[1] + 0.02, up: 1, hit: -9, on: false });
    // The targets of one stall: three meshes. Seen from some way off as well, moving for whoever comes by.
    function make() { if (set) return set; const mesh = (kind, n) => { const o = c.many('ducks' + kind, K => target(K, kind), n); return o; }; return set = [mesh(0, 12), mesh(1, 3), mesh(2, 1)]; }
    function place(P) { make(); if (post === P) return; post = P; for (const o of set) { o.matrix.copy(c.stallOf(P)); o.matrixWorld.copy(o.matrix); } }
    function move(dt) {
        clock += dt; const n = [0, 0, 0], W = 2 * HALF + 0.5; for (const t of list) { const since = clock - t.hit; if (t.kind === 0) { t.x = mod(t.x0 + t.v * clock, W) - W / 2; t.up = since < 0.14 ? 1 - since / 0.14 : since < 1.6 ? 0 : min(1, (since - 1.6) / 0.25); t.on = t.up > 0.9 && abs(t.x) < HALF; } else if (t.kind === 1) { const k = mod(clock * 0.27 + t.i / 3, 1); const want = k < 0.44 && since > 2.4 ? 1 : 0; t.up += clamp(want - t.up, -dt * 7, dt * 7); t.on = t.up > 0.75; } else { const k = mod(clock, 9); t.x = k < 3 ? -HALF - 0.1 + t.v * k : -9; t.up = since < 0.14 ? 1 - since / 0.14 : since < 4 ? 0 : 1; t.on = t.up > 0.9 && abs(t.x) < HALF; }
            const shown = t.kind === 1 ? t.up > 0.02 : abs(t.x) < HALF + 0.12; e.set(-(1 - t.up) * 1.5, 0, t.kind === 0 ? 0.06 * sin(clock * 3 + t.i * 2) : 0); q.setFromEuler(e); p.set(t.x, t.y + (t.kind === 0 ? 0.012 * sin(clock * 5 + t.i) : 0), RAIL_Z); m.compose(p, q, t.kind !== 1 && t.v < 0 ? flip : one); if (!shown) m.makeScale(0, 0, 0); set[t.kind].setMatrixAt(n[t.kind]++, m); } for (const o of set) o.instanceMatrix.needsUpdate = true;
    }
    function begin() { left = GAMES.gallery.seconds + 1.2; wait = 0.5; shots.forEach(s => c.drop(s.prop)); shots = []; stars = 0; c.sfx.play('bell'); }
    const hole = new T.Vector3(), aimAt = new T.Vector3();
    // Where the gun lies: under the right eye, its muzzle towards the cross.
    function hold() { const E = c.eye, u = pitch, k = kick; p.set(E[0] - 0.115, E[1] - 0.205, E[2] + 0.27).sub(v.set(...E)); p.applyAxisAngle(v.set(1, 0, 0), -u); p.add(v.set(...E)); p.z -= 0.035 * k; e.set(-u * 0.98 - 0.02 - 0.09 * k, 0.035, 0); q.setFromEuler(e); gunProp.at.compose(p, q, one); return gunProp.at; }
    function shoot() {
        if (G.state !== 'play' || wait > 0 || left <= 0) return; wait = 0.42; kick = 1; flash = 0.12; c.sfx.play('pop'); hole.set(...MUZZLE).applyMatrix4(hold()).applyMatrix4(c.frame); m.copy(c.stallOf(post)).invert(); hole.applyMatrix4(m);
        // To where the cross meets the plane of the targets.
        c.ray(aimAt, dir); aimAt.applyMatrix4(m); dir.transformDirection(m); const far = dir.z < -0.05 ? (RAIL_Z - aimAt.z) / dir.z : 4; aimAt.addScaledVector(dir, far); const s = { p: hole.clone(), v: aimAt.clone().sub(hole), t: 0, prop: c.prop('cork', cork, true), hit: false }, d = s.v.length(), time = d / 24; s.v.multiplyScalar(1 / time); s.v.y += 0.5 * 4 * time; shots.push(s); G.fired = (G.fired || 0) + 1;
    }
    function fly(dt) {
        const wide = c.touch ? 0.055 : 0.028, W = c.stallOf(post); for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i], z0 = s.p.z; s.t += dt; s.v.y -= 4 * dt; s.p.addScaledVector(s.v, dt); if (!s.hit && z0 > RAIL_Z && s.p.z <= RAIL_Z) { const k = (z0 - RAIL_Z) / (z0 - s.p.z), x = s.p.x - s.v.x * dt * (1 - k), y = s.p.y - s.v.y * dt * (1 - k); let best = null, d0 = 1e9; for (const t of list) { if (!t.on) continue; const h = t.kind === 1 ? 0.13 : 0.1, rx = t.kind === 1 ? 0.115 : t.kind === 2 ? 0.14 : 0.165, ry = t.kind === 1 ? 0.115 : 0.12, d = hyp((x - t.x) / (rx + wide), (y - t.y - h) / (ry + wide)); if (d < 1 && d < d0) { d0 = d; best = t; } }
            if (best) { best.hit = clock; best.on = false; const worth = [1, 3, 5][best.kind]; G.points += worth; stars += best.kind === 1; G.hits = (G.hits || 0) + 1; c.sfx.play(best.kind === 2 ? 'gold' : 'hit'); c.hit = 0.16; s.hit = true; s.v.set(s.v.x * 0.1, 1.2, 1.6); } else { c.sfx.play('wood'); s.hit = true; s.v.set(s.v.x * 0.12, 0.6, 1.3); } } if (s.hit) s.v.y -= 7 * dt;
            m.makeTranslation(s.p.x, s.p.y, s.p.z); m.premultiply(W); s.prop.world.copy(m).multiply(q1.makeRotationX(s.t * 14)); if (s.t > 1.1 || s.p.y < 0.2) { c.drop(s.prop); shots.splice(i, 1); } }
    }
    const q1 = new T.Matrix4();
    return Object.defineProperties(G, Object.getOwnPropertyDescriptors({
        list, place, move, get left() { return left; }, stand: P => c.at(P, 0, STAND, PI), limits: { yaw: 0.72, pitch: [-0.55, 0.42] }, walled: true, free: () => { if (set) for (const o of set) c.free(o); set = null; post = null; }, show(on) { if (set) for (const o of set) o.visible = on; }, get shown() { return post; },
        start(P) { place(P); G.show(true); gunProp = c.prop('gun', gun); pitch = -0.04; G.offer(); },
        tick(dt) { if (G.state === 'play') { wait = max(0, wait - dt); const was = left; left -= dt; if (left < 5.05 && Math.floor(left) !== Math.floor(was) && left > 0) c.sfx.play('tick'); if (left <= 0 && !shots.length) G.result(); } kick = max(0, kick - dt * 7); flash = max(0, flash - dt); move(dt); fly(dt); },
        pose(h, E, look) { pitch = look.pitch; gunProp.show = G.state !== 'menu' || !G.toy; if (!gunProp.show) { G.hug(h, E); return; } const M = hold(), set_ = (o, at, thumb, palm, r, curl) => { p.set(...at).applyMatrix4(M); o.p = [p.x, p.y, p.z]; v.set(...thumb).transformDirection(M); o.thumb = [v.x, v.y, v.z]; v.set(...palm).transformDirection(M); o.palm = [v.x, v.y, v.z]; o.r = r; o.curl = curl; }; set_(h.R, [GRIP[0], GRIP[1] - 0.012, GRIP[2] - 0.016], [0, 1, 0.15], [1, 0, 0.1], 0.021, 1); set_(h.L, FORE, [0, 0, 1], [0, 1, 0], 0.02, 0.9); },
        act: shoot, hud: () => G.state === 'play' ? { main: [say(['Shoot', '射擊']), ''], line: `${say(['Points', '得分'])} ${G.points}   ${say(['Time', '時間'])} ${Math.max(0, Math.ceil(min(left, GAMES.gallery.seconds)))}`, cross: true } : {},
        stop() { G.drop(); for (const s of shots) c.drop(s.prop); shots = []; if (gunProp) c.drop(gunProp); gunProp = null; G.state = 'idle'; }
    }));
}

// ---- the ring toss
const G9 = 9.81, ANGLE = 0.66, FROM = 1.66, TO = 3.86, HAND = [-0.13, -0.24, 0.36];      // reach of the weakest and of the strongest throw, metres from the hand
export const reachOf = k => FROM + (TO - FROM) * k, marks = TIERS.map(([z]) => (STAND - HAND[2] - 0.12 - z - FROM) / (TO - FROM));
export function createToss(c) {
    const G = round(c, 'toss', begin), T = c.T, rings = [], p = new T.Vector3(), v = new T.Vector3(), dir = new T.Vector3(), m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1); let post = null, power = 0, swing = 0, ready = 0, flick = 0, mine = null, taken = [], clock = 0;
    function begin() { clear(); ready = 0.5; swing = 0; G.left = GAMES.toss.rings; taken = BOTTLES.map(() => 0); mine = c.prop('ring', K => ring(K, 0)); c.sfx.play('bell'); }
    function clear() { for (const r of rings) c.drop(r.prop); rings.length = 0; if (mine) c.drop(mine); mine = null; }
    function toss() {
        if (G.state !== 'play' || ready > 0 || !G.left || !mine) return; const far = reachOf(power), E = c.eye; G.left--; flick = 1; ready = 0.75; c.sfx.play('throw'); c.drop(mine); mine = null; p.set(E[0] + HAND[0], E[1] + HAND[1], E[2] + HAND[2]).applyMatrix4(c.frame); m.copy(c.stallOf(post)).invert(); p.applyMatrix4(m); c.ray(v, dir); dir.transformDirection(m);
        // Towards the cross: the hand is a little to the side, so the throw leads back to the line of sight at the middle row.
        v.applyMatrix4(m); const l = hyp(dir.x, dir.z) || 1, mid = 2.75, tx = v.x + dir.x / l * mid, tz = v.z + dir.z / l * mid, dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz) || 1, fall = TIERS[1][1] + NECK - p.y, s = Math.sqrt(G9 * far * far / (2 * cos(ANGLE) ** 2 * max(0.05, far * Math.tan(ANGLE) - fall))); rings.push({ p: p.clone(), v: new T.Vector3(dx / d * s * cos(ANGLE), s * sin(ANGLE), dz / d * s * cos(ANGLE)), prop: c.prop('ring', K => ring(K, GAMES.toss.rings - 1 - G.left), true), on: -1, rest: 0, t: 0, tilt: 0.25, spin: 0 }); G.thrown = (G.thrown || 0) + 1;
    }
    const table = z => z > 0.3 ? 1.08 * (z > 1.05 ? 1 : 0) : z > -0.22 ? TIERS[0][1] : z > -0.7 ? TIERS[1][1] : z > -1.3 ? TIERS[2][1] : 0;
    function step(r, dt) {
        r.t += dt; if (r.rest > 0) return; const y0 = r.p.y; r.v.y -= G9 * dt; r.p.addScaledVector(r.v, dt); r.spin += dt * 9; const wide = c.touch ? 0.108 : 0.09;
        if (r.on >= 0) { const b = BOTTLES[r.on], floor = b.y + 0.018 + 0.03 * (r.stack || 0); r.p.x += (b.x - r.p.x) * min(1, dt * 16); r.p.z += (b.z - r.p.z) * min(1, dt * 16); r.v.x = r.v.z = 0; r.tilt += (0.05 - r.tilt) * min(1, dt * 8); if (r.p.y <= floor) { r.p.y = floor; r.rest = 1; r.tilt = 0.03; c.sfx.play('wood'); } return; }
        for (let i = 0; i < BOTTLES.length; i++) { const b = BOTTLES[i], top = b.y + NECK, d = hyp(r.p.x - b.x, r.p.z - b.z); if (r.v.y < 0 && y0 > top && r.p.y <= top + 0.004 && d < wide) { r.on = i; r.stack = taken[i]++; const worth = b.gold ? 3 : 1; G.points += worth; G.hits = (G.hits || 0) + 1; c.hit = 0.16; c.sfx.play('clink'); c.sfx.play(b.gold ? 'gold' : 'hit'); return; }
            if (d < RING + 0.03 && r.p.y < top && r.p.y > b.y + 0.03 && !r.struck) { r.struck = 0.25; c.sfx.play('clink'); const nx = (r.p.x - b.x) / (d || 1), nz = (r.p.z - b.z) / (d || 1); r.v.x = nx * 0.5 + r.v.x * 0.25; r.v.z = nz * 0.5 + r.v.z * 0.25; } } r.struck = max(0, (r.struck || 0) - dt) || 0;
        const floor = table(r.p.z) + 0.014; if (r.p.y < floor && y0 >= floor - 0.05) { r.p.y = floor; if (r.v.y < -0.5) { c.sfx.play('wood'); r.v.y *= -0.34; r.v.x *= 0.55; r.v.z *= 0.55; } else { r.v.set(0, 0, 0); r.tilt = 0; r.rest = 1; } } if (r.p.z < -1.28) { r.p.z = -1.28; r.v.z = abs(r.v.z) * 0.25; } if (abs(r.p.x) > 2.9) { r.p.x = clamp(r.p.x, -2.9, 2.9); r.v.x *= -0.3; } if (r.p.y < 0.02 || r.t > 4) { r.p.y = max(0.02, r.p.y); r.rest = 1; r.tilt = 0; }
    }
    return Object.defineProperties(G, Object.getOwnPropertyDescriptors({
        rings, get power() { return power; }, set power(k) { power = k; swing = -1; }, stand: P => c.at(P, 0, STAND, PI), limits: { yaw: 0.5, pitch: [-0.6, 0.3] }, walled: true, free() {}, show() {},
        start(P) { post = P; G.left = 0; taken = BOTTLES.map(() => 0); G.offer(); },
        tick(dt) { clock += dt; ready = max(0, ready - dt); flick = max(0, flick - dt * 4); if (G.state === 'play') { if (!mine && G.left && ready < 0.3) mine = c.prop('ring', K => ring(K, GAMES.toss.rings - G.left)); if (swing >= 0) { if (ready <= 0) swing += dt; const k = mod(swing / 2.2, 1); power = k < 0.5 ? 2 * k : 2 - 2 * k; } if (!G.left && rings.every(r => r.rest)) G.result(); } for (const r of rings) { for (let i = 0; i < 3; i++) step(r, dt / 3); e.set(r.tilt, r.rest ? 0 : r.spin, 0); q.setFromEuler(e); m.compose(r.p, q, one); r.prop.world.copy(c.stallOf(post)).multiply(m); } },
        pose(h, E) { if (G.state === 'menu' && G.toy) { G.hug(h, E); return; } const f = flick, z = E[2] + HAND[2] + 0.2 * sin(f * PI), y = E[1] + HAND[1] + 0.1 * sin(f * PI); if (G.state !== 'play') return; if (mine) { e.set(-0.25, 0, 0.12); q.setFromEuler(e); p.set(E[0] + HAND[0] + 0.06, y, z + 0.05); mine.at.compose(p, q, one); } Object.assign(h.R, { p: [E[0] + HAND[0] - RING + 0.06, y - 0.004, z + 0.03], thumb: [0.15, 0.05, 1], palm: [0.25, 1, 0], r: 0.014, curl: mine ? 0.95 : 0.3 }); },
        act: toss, hud: () => G.state === 'play' ? { main: [say(['Throw', '丟出']), G.left ? say(['the bar is the strength', '力道看上方量表']) : ''], line: `${say(['Points', '得分'])} ${G.points}   ${say(['Rings', '剩餘圈數'])} ${G.left}`, cross: true, gauge: power, marks } : {},
        stop() { clear(); G.drop(); G.state = 'idle'; }
    }));
}
