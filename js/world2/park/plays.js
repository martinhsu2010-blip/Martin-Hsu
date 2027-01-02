// T-060 stage D: where there is something to do in the park besides the rides. First what the plan says (in the worker, jobs.js), then the posts of ride.js made of it.
// Plain numbers, so that park_check.mjs can walk to every one of them.
import { say } from './land.js';
import { FOOD_AT, signOf } from './things.js';
import { MENU } from './toys.js';
import { GAMES, PRICE } from './games.js';
import { SNAPS } from './snaps.js';
import { UP } from './manor.js';
import { MANOR } from './wallet.js';
const { sin, cos, PI } = Math, to = ([x, z, a], u, v) => [x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a)];
const NAMES = { ice: ['Ice cream', '冰淇淋'], popcorn: ['Popcorn', '爆米花'], candy: ['Candy floss', '棉花糖'], lemon: ['Lemonade', '檸檬水'], waffle: ['Waffles', '鬆餅'], hotdog: ['Hot dogs', '熱狗'], pizza: ['Pizza', '披薩'], burger: ['Burgers', '漢堡'], taco: ['Tacos', '塔可'], grill: ['Smokehouse grill', '煙燻烤肉'], noodle: ['Noodle bar', '炒麵吧'], shake: ['Smoothies', '冰沙'], tiki: ['Tiki bar', '提基吧'], orbit: ['Orbit snacks', '軌道點心'], cottage: ['Storybook bakery', '故事書烘焙坊'] };
export const GAME = { duck: 'gallery', darts: 'toss' };
// [what, sign, x, y, z, turn]: stalls with food or a game, carts; photo spots as [index, x, y, z].
export function placesOf(L) {
    const stalls = [], snaps = []; for (const [type, x, y, z, a, g] of L.items) { if (type === 'stall') { const s = signOf(g); if (MENU[s] || GAME[s]) stalls.push(['stall', s, x, y, z, a]); } else if (type === 'court') for (const e of [-1, 1]) { const [p, q] = to([x, z, a], e * 4.3, -5.4); stalls.push(['stall', FOOD_AT(g, e), p, y, q, a]); } else if (type === 'cart' && MENU[g.sign]) stalls.push(['cart', g.sign, x, y, z, a]); else if (type === 'snap') snaps.push([g.i, x, y, z]); }
    return { stalls, snaps };
}
// where: what the plan says (also its lines); wayOut, clear: of posts.js; ready: is the park there?
export function* playSteps({ stalls, snaps, queues }, { ready = () => true, wayOut, clear, from = null, y0, level = () => 0 }) {
    const out = [], put = p => { out.push({ from, ready, look: null, ...p }); return out.at(-1); }, box = (x, y, z, a, hx, hz) => ({ x, y, z, a, hx, hz });
    for (const [type, sign, x, y, z, a] of stalls) { const game = GAME[sign]; if (type === 'cart') { put({ id: 'food', play: 'meal', sign, def: { name: NAMES[sign] }, verb: ['Buy', '買'], stall: [x, y, z, a], zones: [{ x, y, z, r: 2.1 }] }); continue; } const [p, q] = to([x, z, a], 0, 3.0); put(game ? { id: game, play: game, sign, def: GAMES[game], verb: GAMES[game].verb, cost: () => '$' + PRICE, stall: [x, y, z, a], zones: [box(p, y, q, a, 2.7, 1.05)] } : { id: 'food', play: 'meal', sign, def: { name: NAMES[sign] }, verb: ['Buy', '買'], stall: [x, y, z, a], zones: [box(p, y, q, a, 2.7, 0.95)] }); } yield;
    for (const [i, x, y, z] of snaps) { const [id, , , a, name] = SNAPS[i]; put({ id: 'snap', play: 'snap', snap: { id, name: say(name) }, def: { name }, verb: ['Photo', '拍照'], stand: [x, y, z, a], zones: [{ x, y, z, r: 1.5 }] }); } yield;
    // The manor: at its door, and at the arch of its line. What it costs is a ride like the others.
    const house = [-84, y0 + UP, 2160], door = [-84, 2149.4], e = wayOut(-84, 2146, clear), H = queues.find(q => q[0] === 'house'), zones = [{ x: door[0], y: y0, z: door[1], r: 2.9 }]; if (H) { const [, x, y, z, a] = H, [p, q] = to([x, z, a], -4.4, 2.6); zones.push({ x: p, y, z: q, r: 2.6 }); }
    put({ id: MANOR, play: 'manor', fare: true, def: { name: ['Haunted Manor', '鬼屋'] }, verb: ['Enter', '進入'], house, zones, out: [e[0], e[1], e[2], PI] });
    // The ticket booths at the gate, outside of it.
    for (const s of [-1, 1]) put({ id: 'tickets', play: 'card', def: { name: ['Tickets and park card', '售票處與樂園卡'] }, verb: null, zones: [{ x: -100 + s * 17.5, y: level(-100 + s * 17.5, 1401.4), z: 1401.4, r: 2.4 }] }); return out;
}
export const allPlays = (...a) => { const g = playSteps(...a); let r; while (!(r = g.next()).done); return r.value; };
