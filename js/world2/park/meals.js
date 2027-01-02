// T-060 stage D: eating and drinking at the stalls, in the first person: one chooses, pays, holds it, and bites or sips till it is gone. One bite a button, or by
// itself if one waits; who walks off or presses "leave" simply goes. An activity of play.js (see games.js for what it has to offer).
import { say } from './land.js';
import { FOOD, MENU, food, morsel } from './toys.js';
const { min, max, sin, PI } = Math, ease = t => t * t * (3 - 2 * t), BITE = 1.25, PAUSE = 1.9;
export const VERB = { bite: ['Bite', '咬一口'], pick: ['Eat some', '吃一點'], sip: ['Sip', '喝一口'] };
export function createMeal(c) {
    const T = c.T, M = { id: 'meal', state: 'idle', item: null, left: 1, bites: 0, eaten: 0 }, q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), one = new T.Vector3(1, 1, 1); let post = null, held = null, piece = null, t = -1, idle = 0, drawn = -1, end = 0;
    const gone = () => { if (held) c.drop(held); if (piece) c.drop(piece); held = piece = null; }, redraw = () => { if (held) c.drop(held); held = M.left > 0.02 ? c.prop('food', K => food(K, M.item, M.left)) : null; drawn = M.left; };
    function offer() { M.state = 'menu'; const menu = MENU[post.sign] || MENU.popcorn; c.panel.open({ title: say(post.def.name), items: menu.map(id => ({ label: say(FOOD[id][0]), price: c.wallet.cash >= FOOD[id][1] ? '$' + FOOD[id][1] : say(['on the house', '攤位請客']), run: () => take(id) })), back: () => c.leave() }); }
    function take(id) { c.panel.shut(); const price = FOOD[id][1], how = c.wallet.spend(price); c.sfx.play('coin'); c.note(how === 'paid' ? say([`Paid $${price}. Enjoy!`, `已付 $${price}，請慢用`]) : say(['On the house. Enjoy!', '攤位請客，請慢用'])); M.item = id; M.left = 1; M.bites = 0; M.state = 'eat'; t = -1; idle = 0.5; end = 0; redraw(); c.wallet.taste(id); }
    function bite() { if (M.state !== 'eat' || t >= 0 || end) return; t = 0; idle = 0; if (FOOD[M.item][3] === 'pick') { if (piece) c.drop(piece); piece = c.prop('morsel', K => morsel(K, M.item)); } }
    return Object.assign(M, {
        stand: P => c.here(P), tilt: -0.16, limits: { yaw: 99, pitch: [-0.9, 0.6] }, free() {}, show() {},
        start(P) { post = P; offer(); }, act: bite,
        tick(dt) {
            if (M.state !== 'eat') return; const [, , many, how] = FOOD[M.item]; if (end) { end += dt; if (end > 0.9) c.leave(); return; }
            if (t < 0) { idle += dt; if (idle > PAUSE) bite(); return; } const was = t; t += dt / BITE; const at = how === 'sip' ? 0.34 : how === 'pick' ? 0.62 : 0.46; if (was < at && t >= at) { c.sfx.play(how === 'sip' ? 'sip' : ['burger', 'taco', 'waffle', 'popcorn'].includes(M.item) ? 'bite' : 'soft'); M.bites++; if (how !== 'sip') { M.left = max(0, 1 - M.bites / many); redraw(); } if (piece) { c.drop(piece); piece = null; } } if (how === 'sip' && t > at && t < 0.8) { M.left = max(0, 1 - (M.bites - 1 + (t - at) / (0.8 - at)) / many); if (Math.abs(M.left - drawn) > 0.05) redraw(); } if (t >= 1) { t = -1; idle = 0; if (M.bites >= many) { end = 0.01; M.eaten++; c.note(say(['That was good.', '真好吃。'])); } }
        },
        pose(h, E) {
            if (M.state !== 'eat' || !M.item) return; const [, , , how, way, tall, near] = FOOD[M.item], high = how === 'sip' || way === 'both' ? tall : tall * (0.45 + 0.55 * M.left), k = t < 0 ? 0 : ease(how === 'pick' ? max(0, sin(PI * min(1, t / 0.94))) : max(0, min(1, min(t / 0.34, (1 - t) / 0.26)))), mouth = how === 'sip' ? [E[0] - 0.012, E[1] - 0.075, E[2] + 0.23] : [E[0], E[1] - 0.085, E[2] + 0.075], both = way === 'both', breath = 0.004 * sin(c.time * 1.7), sink = end ? min(1, end * 1.6) * 0.3 : 0;
            const put = (tilt, hx, hy, hz, turn = 0) => { e.set(tilt, turn, 0); q.setFromEuler(e); p.set(hx, hy, hz); if (held) held.at.compose(p, q, one); };
            if (way === 'box') { // The box in the left hand before the chest, the right one goes between it and the mouth.
                const x = E[0] + 0.055, y = E[1] - 0.225 + breath - sink, z = E[2] + 0.38; put(-0.2, x, y, z, 0.2); Object.assign(h.L, { p: [x + 0.012, y - 0.01, z], thumb: [-0.2, 0.9, -0.2], palm: [-1, 0, 0.1], r: 0.038, curl: 0.6 }); const dip = t < 0 ? 0 : t < 0.3 ? ease(t / 0.3) : 1, up = t < 0.3 ? 0 : t < 0.64 ? ease((t - 0.3) / 0.34) : t < 0.72 ? 1 : ease(max(0, (1 - t) / 0.28)), a = [E[0] - 0.15, E[1] - 0.25, E[2] + 0.34], b = [x - 0.02, y + 0.13, z - 0.02], m = [mouth[0] - 0.015, mouth[1] - 0.03, mouth[2] + 0.055], g = [0, 1, 2].map(i => { const l = a[i] + (b[i] - a[i]) * (t < 0 ? 0 : t > 0.72 ? (1 - t) / 0.28 : dip); return l + (m[i] - l) * up; }); Object.assign(h.R, { p: g, thumb: [0.6, 0.6, -0.5], palm: [0.5, 0.1, -0.85], r: 0.012, curl: 0.72 }); if (piece) { piece.show = t > 0.26; e.set(0, 0, 0); q.setFromEuler(e); p.set(g[0] + 0.018, g[1] + 0.02, g[2] - 0.012); piece.at.compose(p, q, one); } return; }
            const tilt = -0.12 - k * (how === 'sip' ? 0.16 : both ? 0.1 : 0.42), top = [0, high * Math.cos(tilt) + near * sin(tilt), high * sin(tilt) - near * Math.cos(tilt)], rest = both ? [E[0], E[1] - 0.20, E[2] + 0.34] : [E[0] - 0.085, E[1] - 0.15 - high * 0.5, E[2] + 0.37], goal = [mouth[0] - top[0], mouth[1] - top[1], mouth[2] - top[2]], at = rest.map((v, i) => v + (goal[i] - v) * k); at[1] += breath - sink; put(tilt, at[0], at[1], at[2], both ? 0 : 0.35 * (1 - k));
            if (both) { const w = M.item === 'burger' || M.item === 'bun' ? 0.056 : 0.062; for (const [s, x] of [['L', 1], ['R', -1]]) Object.assign(h[s], { p: [at[0] + x * w, at[1] - 0.004, at[2] + 0.012], thumb: [0, 0.35, -1], palm: [-x, 0.1, 0], r: 0.022, curl: 0.5 }); } else Object.assign(h.R, { p: at, thumb: [0, 1, sin(tilt)], palm: [1, 0, 0.1], r: way === 'cup' ? 0.033 : way === 'stick' ? 0.008 : way === 'slice' ? 0.014 : 0.027, curl: way === 'cup' ? 0.72 : 0.9 });
        },
        hud: () => M.state === 'eat' && !end ? { main: [say(VERB[FOOD[M.item][3]]), say(FOOD[M.item][0])], line: '' } : {},
        stop() { gone(); M.state = 'idle'; M.item = null; }
    });
}
