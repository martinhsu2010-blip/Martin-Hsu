// T-041 stage 2: the people of one city: who is there, where they go, how they move. No drawing here (index.js) and no data
// of a city (places.js). Everybody follows points of the way net (nav.js) on the right-hand side, chooses the next way mostly
// ahead, crosses at crossings while the lamp is green, steps round others, and now and then stops for a while. A body moves
// only by what its clip has moved, so that no foot slides.
import { JOINTS, curve, jointAt, pose } from './body.js';
import { CAST, JOBS, weightNow } from './cast.js';

const hyp = Math.hypot, TAU = Math.PI * 2, wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
export const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const REACH = { full: 60, spawn: 62, far: 78, drop: 92 };
const TOES = [17, 21], FOOT = [[0, 0, 0], [0, 0, 0]];      // L and R Toe0 of tools/people/cast.mjs
const GAITS = ['stroll', 'walk', 'brisk'], FADE = 0.25, OFF = [0, 0.26, -0.26, 0.55, -0.55, 0.95, -0.95, 1.4, -1.4];

// Phases at which a gait fits the end of the first step and the beginning of the last one: where the legs are most alike.
export function* phases(clips) {
    const J = 34 * 4 + 3, like = (a, i, b, j) => { let s = 0; const p = a.at + i * J, q = b.at + j * J; for (const k of [0, 1, 14, 15, 16, 18, 19, 20, 7, 11]) { let d = 0; for (let c = 0; c < 4; c++) d += a.data[p + k * 4 + c] * b.data[q + k * 4 + c]; s += 1 - Math.abs(d) / 32767 / 32767; } return s; };
    for (const sex of ['m', 'f']) for (const g of GAITS) {
        const S = clips[sex], c = S[g]; let on = [9, 0], off = [9, 0];
        for (let i = 0; i < c.n; i++) { const a = like(c, i, S.start, Math.round((S.start.seconds - FADE) * S.start.fps)), b = like(c, i, S.stop, 0); if (a < on[0]) on = [a, i]; if (b < off[0]) off = [b, i]; }
        c.on = on[1] / c.fps; c.off = off[1] / c.fps; yield;
    }
}

// Where the foot that carries is, beside the middle of the person, through a clip: who turns while walking turns on that foot.
const SOLES = 24, scratch = new Float32Array(JOINTS * 12);
function soles(clips, body, a) {
    const o = new Float32Array(SOLES * 2 + 2);
    for (let i = 0; i <= SOLES; i++) { pose(scratch, 0, clips.parent, body, a, a.seconds * i / SOLES * 0.9999, null, 0, 0); const l = jointAt(TOES[0], FOOT[0]), r = jointAt(TOES[1], FOOT[1]), f = l[1] < r[1] ? l : r; o[i * 2] = f[0]; o[i * 2 + 1] = f[2]; }
    return o;
}

export function createCrowd({ place, nav, clips, seed, inside, extra }) {
    const rnd = random(seed), people = [], stats = { spawned: 0, removed: 0, stuck: 0, turned: 0, crossed: 0, popped: 0, lastPop: null };
    const eye = { x: 0, y: 0, z: 0, dx: 0, dz: 0, planes: null }, me = { x: 0, y: 0, z: 0, vx: 0, vz: 0, r: 0.3, on: false }, car = { x: 0, z: 0, vx: 0, vz: 0, r: 2.2, on: false };
    let night = 0, free = Array.from({ length: inside + extra }, (_, i) => inside + extra - 1 - i), bodies = new Map(), clock = 0, seatsTaken = new Set();
    const pick = (list, w) => { let s = 0; for (const e of list) s += w(e); if (s <= 0) return null; let r = rnd() * s; for (const e of list) if ((r -= w(e)) <= 0) return e; return list[list.length - 1]; };
    const clipOf = (p, name) => clips[p.sex][name];
    // Hidden from where the camera is, and from where it will be in two frames.
    const covered = (ex, ez, x, y, z) => nav.hidden(ex, eye.y, ez, x, y + 1.8, z) && nav.hidden(ex, eye.y, ez, x - 0.45, y + 1.2, z) && nav.hidden(ex, eye.y, ez, x + 0.45, y + 1.2, z) && nav.hidden(ex, eye.y, ez, x, y + 1.2, z - 0.45) && nav.hidden(ex, eye.y, ez, x, y + 1.2, z + 0.45) && nav.hidden(ex, eye.y, ez, x, y + 0.2, z);
    const seen = (x, y, z) => { const P = eye.planes; if (P) for (let i = 0; i < 24; i += 4) if (P[i] * x + P[i + 1] * (y + 0.95) + P[i + 2] * z + P[i + 3] < -1.6 - 0.2 * hyp(x - eye.x, z - eye.z)) return false; return !(covered(eye.x, eye.z, x, y, z) && (Math.abs(eye.dx) + Math.abs(eye.dz) < 0.02 || covered(eye.x + eye.dx, eye.z + eye.dz, x, y, z))); };
    const crowded = (x, z, r, but) => { for (const p of people) if (p !== but && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true; return me.on && (me.x - x) ** 2 + (me.z - z) ** 2 < 2.6; };

    // ---- who: a body that is loaded and fits here, in clothes nobody else wears
    const nearRow = (list, n, x, z, r) => { for (let i = 0; i < list.length; i += n) if ((list[i] - x) ** 2 + (list[i + 1] - z) ** 2 < r * r) return true; return false; };
    function fits(id, x, z) {
        const job = JOBS[id]; if (!job) return true; const beach = job === 'beach'; if (beach && night > 0.5) return false;
        let n = 0; for (const p of people) if (p.id === id) n++; if (n >= (beach ? 2 : 1)) return false;
        if (beach) { for (let i = 0; i < place.beaches.length; i += 3) if ((place.beaches[i] - x) ** 2 + (place.beaches[i + 1] - z) ** 2 < place.beaches[i + 2] ** 2) return true; return false; }
        return job === 'cafe' ? nearRow(place.cafes, 2, x, z, 14) : job === 'police' ? nav.roomAt(x, z) >= 6 : true;
    }
    function look(x, z, id = null) {      // never twins within 18 m; not `id`
        const all = []; for (const b of bodies.keys()) if (b !== id && fits(b, x, z) && !people.some(p => p.id === b && (p.x - x) ** 2 + (p.z - z) ** 2 < 324)) for (let v = 0; v < CAST[b].length; v++) if (!people.some(p => p.id === b && p.v === v)) all.push([b, v]);
        const same = new Map(); for (const p of people) same.set(p.id, (same.get(p.id) || 0) + 1);
        return pick(all, a => weightNow(place.cast, a[0], night) / CAST[a[0]].length / (1 + 2 * (same.get(a[0]) || 0)));
    }
    const floor = (x, z) => { const y = nav.yAt(x, z), h = place.floorAt(x, z); return h !== null && Math.abs(h - y) < 0.35 ? h : y; };
    function add(x, z, yaw, o = {}) {
        const l = free.length ? look(x, z) : null; if (!l) return null;
        const body = bodies.get(l[0]), pace = rnd(), p = {
            row: free.pop(), id: l[0], v: l[1], body, sex: body.sex, x, y: floor(x, z), z, yaw, want: yaw, vx: 0, vz: 0, r: 0.3, on: true, serial: ++stats.spawned,
            mode: 'walk', gait: pace < 0.25 ? 'stroll' : pace < 0.85 ? 'walk' : 'brisk', rate: 1, pace: 0.96 + 0.1 * rnd(), a: null, ta: 0, b: null, tb: 0, mix: 0, turnBy: 1,
            to: null, from: null, zebra: null, cross: 0, course: yaw, until: 0, think: rnd() * 0.15, still: 0, blink: rnd() * 5, act: 'idle', pal: null, seat: -1, side: 0.35 + 0.35 * rnd(), blockT: 0, mark: clock, mx: x, mz: z, dist: hyp(x - me.x, z - me.z), dy: 0, glow: 0, lod: 2, seen: false, drawn: false, dirty: 0, leave: 0
        };
        // Slow people do not walk far below the 1.1 m/s of the slowest gait, quick ones not above 1.7.
        const s = clipOf(p, p.gait).speed * body.scale; p.pace = Math.min(1.68 / s, Math.max(1.12 / s, p.pace)); if (p.pace > 1.18) { p.gait = 'walk'; p.pace = 0.97; }
        Object.assign(p, o); if (p.mode === 'walk') { p.a = clipOf(p, p.gait); p.ta = rnd() * p.a.seconds; } else act(p, p.act);
        people.push(p); return p;
    }
    function remove(p) { const i = people.indexOf(p); if (i < 0) return; people.splice(i, 1); free.push(p.row); if (p.seat >= 0) seatsTaken.delete(p.seat); if (p.pal) { p.pal.pal = null; if (p.pal.mode === 'stand') { p.pal.act = 'idle'; p.pal.until = clock + 2 + 3 * rnd(); } } stats.removed++; if (p.dist < REACH.full && seen(p.x, p.y, p.z) && !cutting) { stats.popped++; stats.lastPop = ['out', p.x, p.z, p.dist]; } }

    // ---- clips
    function play(p, c, t = 0) { if (p.a === c) return; p.b = p.a; p.tb = p.ta; p.mix = p.b ? 1 : 0; p.a = c; p.ta = t; }
    function act(p, name) { const c = clipOf(p, name); p.act = name; play(p, c, c.loop ? rnd() * c.seconds : 0); }

    // ---- places to appear
    let cutting = false;
    const spare = [];
    function candidate(min, max) {
        spare.length = 0; for (const t of nav.tiles.values()) if (t.state === 2 && t.nodes.length) { const d = hyp(t.x + 8 - me.x, t.z + 8 - me.z); if (d > min - 11 && d < max + 11) spare.push(t); }
        if (!spare.length) return null; const t = spare[Math.floor(rnd() * spare.length)], n = t.nodes[Math.floor(rnd() * t.nodes.length)], d = hyp(n.x - me.x, n.z - me.z); return d >= min && d <= max ? n : null;
    }
    function spawn(min, max, anywhere = false) {
        const n = candidate(min, max); if (!n || n.zebra || rnd() > place.busy(n.x, n.z, night)) return false;
        const d = hyp(n.x - me.x, n.z - me.z), out = (x, z) => anywhere || hyp(x - me.x, z - me.z) > REACH.spawn || !seen(x, nav.yAt(x, z), z); if (crowded(n.x, n.z, 2.4) || !out(n.x, n.z) || !nav.fine(n.x, n.z)) return false;
        const still = people.reduce((s, p) => s + (p.mode !== 'walk' && !p.pause ? 1 : 0), 0), r = rnd();
        if (still < 0.36 * people.length || r < 0.12) {
            // Somebody who stays: on a seat near by, a pair talking, or one alone at the edge of the way.
            if (rnd() < 0.42) for (let i = 0; i < place.seats.length; i += 4) {
                const [x, y, z, ry] = [place.seats[i], place.seats[i + 1], place.seats[i + 2], place.seats[i + 3]]; if ((x - n.x) ** 2 + (z - n.z) ** 2 > 900 || rnd() < 0.5) continue;
                const side = rnd() < 0.5 ? 0.42 : -0.42, id = i * 2 + (side > 0 ? 1 : 0), sx = x + Math.cos(ry) * side, sz = z - Math.sin(ry) * side; if (seatsTaken.has(id) || hyp(sx - me.x, sz - me.z) < min || seen(sx, y - 0.47, sz) && !anywhere || crowded(sx, sz, 0.7)) continue;
                const fx = sx + Math.sin(ry) * 0.62, fz = sz + Math.cos(ry) * 0.62, ground = nav.yAt(fx, fz); if (ground < -1e8 || Math.abs(y - 0.46 - ground) > 0.12) continue;
                const p = add(sx, sz, ry, { mode: 'sit', act: 'sit', seat: id, until: Infinity }); if (!p) return false; seatsTaken.add(id); p.dy = Math.max(-0.02, y - ground - p.body.sit.sit - p.body.lift.sit); p.y = ground + p.dy; return true;
            }
            if (rnd() < 0.55 && n.room >= 6 && people.length + 2 <= inside + extra) {
                const a = rnd() * TAU, u = [Math.sin(a), Math.cos(a)], g = 0.5 + 0.08 * rnd(), s = edge(n, 1.4), A = [s.x + u[0] * g, s.z + u[1] * g], B = [s.x - u[0] * g, s.z - u[1] * g];
                if (nav.kindAt(...A) === 1 && nav.kindAt(...B) === 1 && nav.fine(...A) && nav.fine(...B) && out(...A) && out(...B) && !crowded(s.x, s.z, 1.8)) { const end = clock + 40 + 90 * rnd(), p = add(...A, a + Math.PI, { mode: 'stand', act: 'talk', until: end }), q = p && add(...B, a, { mode: 'stand', act: 'listen', until: end }); if (p && q) { p.pal = q; q.pal = p; p.swap = q.swap = clock + 6 + 10 * rnd(); } return !!p; }
            }
            const s = edge(n, 0.6 + 0.3 * rnd()), k = rnd(); if (!out(s.x, s.z) || crowded(s.x, s.z, 1.5)) return false;
            return !!add(s.x, s.z, k < 0.35 ? s.wall : s.wall + Math.PI + (rnd() - 0.5) * 1.2, { mode: 'stand', act: k < 0.35 ? k < 0.2 ? 'idle' : 'look' : k < 0.6 ? 'text' : k < 0.8 ? 'call' : 'look', until: clock + 15 + 50 * rnd() });
        }
        const L = nav.links(n); if (!L.length) return false; const ahead = d > REACH.full ? Math.atan2(me.x - n.x, me.z - n.z) + (rnd() - 0.5) * 1.6 : rnd() * TAU;
        const to = pick(L, q => 0.05 + Math.max(0, Math.cos(Math.atan2(q.x - n.x, q.z - n.z) - ahead))), yaw = Math.atan2(to.x - n.x, to.z - n.z); const p = add(n.x, n.z, yaw, { from: n, to, course: yaw }); return !!p;
    }
    // A place at the edge of the free space round a point, and which way the edge (a wall, a window, a railing) lies.
    function edge(n, room) {
        let best = null, bd = 1e9; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, dx = Math.sin(a), dz = Math.cos(a); let d = 0.4, tall = false; while (d < 6 && nav.kindAt(n.x + dx * d, n.z + dz * d) === 1) d += 0.4; tall = nav.hidden(n.x, n.y + 1.2, n.z, n.x + dx * (d + 1.2), n.y + 1.2, n.z + dz * (d + 1.2)); const w = d - (tall ? 2.5 : 0); if (w < bd) { bd = w; best = [dx, dz, d, a]; } }
        const go = Math.max(0, best[2] - room); let x = n.x + best[0] * go, z = n.z + best[1] * go; if (nav.kindAt(x, z) !== 1 || !nav.fine(x, z) || !nav.clear(n.x, n.z, x, z)) { x = n.x; z = n.z; } return { x, z, wall: best[3] };
    }

    // ---- ways
    function onward(p) {
        const n = p.to, L = nav.links(n); let best = null, bv = -1e9;
        if (n.zebra && p.from !== n && !p.cross && rnd() < 0.55) { const o = n.zebra[n.end < 0 ? 'to' : 'from'], c = n.zebra; if (o && nav.clear(n.x, n.z, o.x, o.z, true) && Math.cos(Math.atan2(o.x - n.x, o.z - n.z) - p.yaw) > -0.5) { p.zebra = [n, o, c]; return; } }
        if (rnd() < 0.05) p.course = rnd() * TAU;
        const away = p.dist > REACH.full - 2 && full ? Math.atan2(p.x - me.x, p.z - me.z) : null;
        for (const q of L) { const a = Math.atan2(q.x - n.x, q.z - n.z), d = hyp(q.x - n.x, q.z - n.z); let v = 1.2 * Math.cos(a - p.course) + 0.9 * Math.cos(a - Math.atan2(n.x - p.from.x, n.z - p.from.z)) + 0.08 * Math.min(8, q.room) + 0.05 * d + 0.4 * rnd() - (q === p.from ? 2.5 : 0) - (q === p.last ? 1 : 0); if (away !== null) v += 1.6 * Math.cos(a - away); if (v > bv) { bv = v; best = q; } }
        p.last = p.from; p.from = n; if (!best) { p.to = p.last || n; if (p.to === n) p.lost = true; return; }
        const a = Math.atan2(best.x - n.x, best.z - n.z); p.course += wrap(a - p.course) * 0.25; p.to = best;
    }
    // Where to steer: the next point, a little to the right of the line, seen from about 2 m before the feet.
    function aim(p, out) {
        const A = p.from || p.to, B = p.to; let dx = B.x - A.x, dz = B.z - A.z; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
        const s = p.cross ? Math.min(p.zebra[2].half * 0.7, 0.4 + p.side) : Math.min(p.side + 0.25, Math.max(0, Math.min(A.room, B.room) * 0.25 - 0.4)), u = Math.min(l, Math.max(0, (p.x - A.x) * dx + (p.z - A.z) * dz) + 2.2);
        out[0] = A.x + dx * u - dz * s; out[1] = A.z + dz * u + dx * s; if (!p.cross && nav.kindAt(out[0], out[1]) !== 1) { out[0] = A.x + dx * u; out[1] = A.z + dz * u; }
    }
    const T = [0, 0], COST = new Float64Array(OFF.length), SLOW = new Float64Array(OFF.length);
    function think(p, dt) {
        const walking = p.a.travel && p.a.name !== 'stop' && !p.stopping;
        if (p.mode === 'walk') {
            if (p.lost) { const n = home(p); if (n) { p.lost = false; p.from = { x: p.x, z: p.z, room: 2 }; p.to = n; p.cross = 0; p.zebra = null; } else { p.leave++; return; } }
            if (p.zebra && !p.cross) {      // at the kerb: go while it is green, wait otherwise
                const [n, o, c] = p.zebra, go = !c.go || c.go(); if (go) { p.cross = 1; p.from = n; p.to = o; stats.crossed++; if (p.pause) { p.pause = 0; } } else if (!p.pause) { p.pause = clock; p.stopping = true; }
            }
            if (!p.pause) { const d = hyp(p.to.x - p.x, p.to.z - p.z), A = p.from || p.to, past = (p.x - p.to.x) * (p.to.x - A.x) + (p.z - p.to.z) * (p.to.z - A.z) > 0; if (d < 0.9 || past && d < 2.4) { if (p.cross) { p.cross = 0; p.zebra = null; } onward(p); if (!p.zebra && !p.cross && rnd() < 0.018 && p.to.room > 3) { p.stopping = true; p.rest = 5 + 18 * rnd(); } } }
            aim(p, T);
        }
        if (!walking) return;
        // The best of a few directions: near the wanted one, free, and nobody on a collision course.
        const v = p.a.name === 'start' ? 1.1 : p.a.speed * p.body.scale * p.pace, to = Math.atan2(T[0] - p.x, T[1] - p.z); let best = 0, bc = 1e9, slow = 1;
        for (let n = 0; n < OFF.length; n++) {
            const o = OFF[n], a = to + o, sx = Math.sin(a), sz = Math.cos(a); let c = Math.abs(o) * 0.9 + (o > 0 ? 0.04 : 0) + Math.abs(wrap(a - p.yaw)) * 0.12;
            for (const d of [0.45, 0.9, 1.5]) { const k = nav.kindAt(p.x + sx * d, p.z + sz * d); if (k !== 1 && !(p.cross && k === 2)) { c += d < 0.5 ? 6 : d < 1 ? 3 : 1; break; } if (Math.abs(nav.yAt(p.x + sx * d, p.z + sz * d) - p.y) > 0.3 * (1 + d)) { c += 3; break; } }
            let s = 1; for (const q of others) { if (q === p || !q.on) continue; const rx = q.x - p.x, rz = q.z - p.z, d2 = rx * rx + rz * rz; if (d2 > 30) continue; const ux = q.vx - sx * v, uz = q.vz - sz * v, w = ux * ux + uz * uz, t = w > 1e-4 ? Math.max(0, Math.min(2.6, -(rx * ux + rz * uz) / w)) : 0, e = hyp(rx + ux * t, rz + uz * t), need = p.r + q.r + 0.16; if (e < need) { c += (need - e) * 7 * (1.15 - t / 2.9); if (t < 1.1 && sx * rx + sz * rz > 0) s = Math.min(s, 0.55 + 0.4 * t); } }
            COST[n] = c; SLOW[n] = s;
        }
        // The best one that is free to the centimetre as well (that question costs more, so only of the best).
        for (let k = 0; k < 4; k++) { let m = 0; for (let n = 1; n < OFF.length; n++) if (COST[n] < COST[m]) m = n; bc = COST[m]; best = to + OFF[m]; slow = SLOW[m]; if (bc > 5 || nav.fine(p.x + Math.sin(best) * 0.45, p.z + Math.cos(best) * 0.45, p.cross ? p.zebra[2] : null)) break; COST[m] += 5; }
        p.want = best; p.rate = slow; p.blockT = bc > 4.2 ? p.blockT + dt : Math.max(0, p.blockT - dt);
        if (bc > 4.2 && p.blockT > 0.5 && p.a.name !== 'start') { p.stopping = true; p.rest = 0.8 + 1.4 * rnd(); p.blockT = 0; p.lost = nav.kindAt(p.x, p.z) !== 1 && !p.cross || rnd() < 0.5; if (p.lost) { p.cross = 0; p.zebra = null; } }
    }
    const others = [];
    // The nearest point of the net that can be reached in a straight line.
    function home(p) { let best = null, bd = 1e9; for (let a = -8; a <= 8; a += 8) for (let b = -8; b <= 8; b += 8) { const t = nav.tiles.get((Math.floor((p.x + a) / 16) + 512) * 1024 + Math.floor((p.z + b) / 16) + 512); if (!t || t.state < 2) continue; for (const n of t.nodes) { const d = hyp(n.x - p.x, n.z - p.z) + (n === p.to ? 3 : 0) + 2 * rnd(); if (d < bd && d > 0.6 && nav.clear(p.x, p.z, n.x, n.z, true)) { bd = d; best = n; } } } return best; }

    function begin(p) {      // from standing to walking, first turning on the spot if the way lies behind
        if (p.lost || !p.to) { const n = home(p); if (!n) { p.leave++; return; } p.from = { x: p.x, z: p.z, room: 2 }; p.to = n; p.lost = false; }
        aim(p, T); const a = wrap(Math.atan2(T[0] - p.x, T[1] - p.z) - p.yaw), c = clipOf(p, a > 0 ? 'left' : 'right'), e = Math.abs(c.turn[c.n]);
        if (Math.abs(a) > 0.95 && !p.turned) { p.turned = true; p.turnBy = Math.min(1.35, Math.max(0.6, Math.abs(a) / e)); play(p, c); return; }
        p.turned = false; p.want = p.yaw + a; p.mode = 'walk'; p.pause = 0; p.stopping = false; play(p, clipOf(p, 'start'));
    }
    const may = (p, x, z) => { const k = nav.kindAt(x, z); return (k === 1 || p.cross && k === 2) && nav.fine(x, z, p.cross ? p.zebra[2] : null); };
    function motion(p, dt) {
        const a = p.a, b = p.b, t0 = p.ta, step = dt * (a.travel ? p.rate * (a.name === 'start' || a.name === 'stop' ? 1 : p.pace) : 1); let go = 0, sideX = 0, sideZ = 0;
        p.ta += step; if (p.mix > 0) { const u0 = p.tb; p.tb += step; if (b.travel) go += gone(b, u0, p.tb) * p.mix; p.mix = Math.max(0, p.mix - dt / (a.travel || b.travel ? FADE : 0.45)); if (!p.mix) p.b = null; }
        const m = p.b ? p.mix : 0; if (a.travel) go += gone(a, t0, p.ta) * (1 - m);
        if (a.turn) p.yaw += (curve(a, a.turn, p.ta) - curve(a, a.turn, t0)) * p.turnBy;
        else if (a.travel && a.name !== 'stop') { const d = wrap(p.want - p.yaw), r = 1.9 * dt, by = Math.max(-r, Math.min(r, d * Math.min(1, 4.5 * dt)));
            if (Math.abs(by) > 1e-4) {
                const S = (p.body.soles ||= {})[a.name] ||= soles(clips, p.body, a), i = 2 * Math.round(Math.min(1, p.ta % a.seconds / a.seconds) * SOLES), u = S[i], w = S[i + 1], c0 = Math.cos(p.yaw), s0 = Math.sin(p.yaw), c1 = Math.cos(p.yaw + by), s1 = Math.sin(p.yaw + by);
                sideX = u * c0 + w * s0 - u * c1 - w * s1; sideZ = -u * s0 + w * c0 + u * s1 - w * c1;
            }
            p.yaw += by;
        }
        go *= p.body.scale; const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw); let x = p.x + sx * go + sideX, z = p.z + sz * go + sideZ;
        if (go > 0) { if (!may(p, x, z) && may(p, p.x, p.z)) { if (may(p, x, p.z)) z = p.z; else if (may(p, p.x, z)) x = p.x; else { x = p.x; z = p.z; } p.hit = (p.hit || 0) + dt; p.rate = Math.min(p.rate, 0.3); if (p.hit > 0.4 && !p.stopping) { p.stopping = true; p.rest = 1; p.lost = !p.cross; } } else p.hit = 0; }
        // Nobody walks into anybody: the last centimetres are given way.
        if (go > 0) for (const q of others) { if (q === p || !q.on) continue; const dx = x - q.x, dz = z - q.z, d = hyp(dx, dz), need = (p.r + q.r) * 0.92; if (d < need && d > 1e-3 && dx * sx + dz * sz < 0) { const k = Math.min(need - d, go); p.rate = Math.min(p.rate, 0.5); x += dx / d * k; z += dz / d * k; if (!may(p, x, z)) { x = p.x; z = p.z; } } }
        const vx = (x - p.x) / dt, vz = (z - p.z) / dt; p.vx += (vx - p.vx) * Math.min(1, 6 * dt); p.vz += (vz - p.vz) * Math.min(1, 6 * dt); p.x = x; p.z = z;
        if (go > 0) { const h = nav.flatAt(x, z) ? nav.yAt(x, z) : place.floorAt(x, z); if (h !== null && Math.abs(h - p.y) < 0.5) p.y += (h - p.y) * Math.min(1, Math.abs(h - p.y) > 0.045 ? 1 : 14 * dt); }
        // What comes after a clip.
        if (a.name === 'start') { if (p.ta >= a.seconds - FADE) { const g = clipOf(p, p.gait); play(p, g, g.on); } }
        else if (p.stopping && a.travel && a.loop) { const s = p.ta % a.seconds, was = t0 % a.seconds; if (was <= a.off && s >= a.off || s < was && (a.off >= was || a.off <= s)) { p.stopping = false; play(p, clipOf(p, 'stop')); if (!p.pause) p.mode = 'stand'; p.until = clock + (p.rest || 3) + 2; } }
        else if (a.name === 'stop' && p.ta >= a.seconds - 0.3) act(p, p.pause ? 'idle' : ['idle', 'look', 'text', 'call'][Math.floor(rnd() * 4) % (p.rest > 6 ? 4 : 2)]);
        else if (a.turn && p.ta >= a.seconds - 0.05) { p.ta = a.seconds; p.mode = 'walk'; begin(p); if (p.a === a) act(p, 'idle'); }
        else if (p.mode === 'walk' && !a.travel && !a.turn) { if (!p.pause || p.zebra && p.cross) begin(p); }
        else if (p.mode === 'stand' && !a.travel && !a.turn) {
            if (p.pal && clock > p.swap && p.act === 'talk') { const q = p.pal; p.swap = q.swap = clock + 6 + 12 * rnd(); act(p, 'listen'); act(q, 'talk'); }
            if (clock > p.until) { p.pal && (p.pal.pal = null, p.pal = null); p.rest = 0; p.mode = 'walk'; p.lost = !p.to || p.lost; begin(p); }
        }
    }
    const gone = (c, t0, t1) => { if (!c.loop) return curve(c, c.travel, t1) - curve(c, c.travel, t0); const L = c.travel[c.n], s = c.seconds; return (Math.floor(t1 / s) - Math.floor(t0 / s)) * L + curve(c, c.travel, t1 % s) - curve(c, c.travel, t0 % s); };

    // Somebody in the way of the player for more than a second makes room.
    function yields(p, dt) {
        if (!me.on || p.mode === 'sit') return; const dx = p.x - me.x, dz = p.z - me.z, d = hyp(dx, dz); if (d > 0.95 || !me.push || (dx * me.px + dz * me.pz) / (d || 1) < 0.35) { p.nudged = Math.max(0, (p.nudged || 0) - dt); return; }
        if ((p.nudged = (p.nudged || 0) + dt) < 1) return; p.nudged = -1.5; if (p.mode === 'walk' && !p.pause) { p.lost = true; return; }
        for (const s of rnd() < 0.5 ? [1.9, -1.9, 1.3, -1.3, 0.4] : [-1.9, 1.9, -1.3, 1.3, 0.4]) { const a = Math.atan2(me.px, me.pz) + s, x = p.x + Math.sin(a) * 1.7, z = p.z + Math.cos(a) * 1.7; if (!nav.clear(p.x, p.z, x, z) || crowded(x, z, 0.9, p)) continue; if (p.pal) { p.pal.pal = null; p.pal = null; } p.from = { x: p.x, z: p.z, room: 2 }; p.to = { x, z, room: 2, next: null, zebra: null, y: p.y }; p.lost = false; p.mode = 'walk'; p.pause = 0; p.zebra = null; p.cross = 0; p.aside = true; p.want = a; p.yaw += wrap(a - p.yaw) * 0.25; play(p, clipOf(p, 'start')); stats.turned++; return; }
    }

    let full = false, wait = 0;
    function update(dt, wanted) {
        clock += dt; others.length = 0; for (const p of people) others.push(p); others.push(me, car);
        let near = 0, far = 0; for (const p of people) { p.dist = hyp(p.x - me.x, p.z - me.z); if (p.dist < REACH.full) near++; else far++; }
        full = near >= wanted;
        for (let i = people.length - 1; i >= 0; i--) {
            const p = people[i]; if ((p.think -= dt) <= 0) { p.think += p.dist < 20 ? 0.12 : 0.2; if (p.aside && hyp(p.to.x - p.x, p.to.z - p.z) < 0.7) { p.aside = false; p.stopping = true; p.rest = 5; p.lost = true; } else think(p, p.dist < 20 ? 0.12 : 0.2); }
            motion(p, dt); yields(p, dt);
            // Somebody who has not got anywhere for 3 s, though not standing on purpose, tries another way.
            if (p.mode !== 'walk' || p.pause || hyp(p.x - p.mx, p.z - p.mz) > 1.1) { p.mark = clock; p.mx = p.x; p.mz = p.z; } else if (clock - p.mark > 3) { stats.stuck++; p.mark = clock; p.lost = true; p.cross = 0; p.zebra = null; if (++p.leave > 1 && nav.kindAt(p.x, p.z) === 1) { p.pause = 0; p.until = clock + 9; p.stopping = false; p.mode = 'stand'; act(p, 'look'); } }      // in the end he stands and looks round
            // Out of the way: far behind, or out of sight and not needed.
            const gone = p.dist > REACH.drop || p.dist > REACH.far - 4 && p.mode !== 'walk' || (p.leave > 1 || p.dist > REACH.spawn + 4 && far > extra - 1 || full && near > wanted && p.dist > 25) && (p.dist > REACH.spawn || !seen(p.x, p.y, p.z));
            if (gone) { if (p.dist < REACH.full) near--; else far--; remove(p); }
        }
        if ((wait -= dt) <= 0 && bodies.size) { wait = 0.06; if (near < wanted) for (let k = 0; k < 3 && near < wanted; k++) if (spawn(5, REACH.full - 1)) break; if (far < extra - 1 && near < wanted && people.length < inside + extra) spawn(REACH.spawn, REACH.far - 2); }
        return near;
    }
    // After a jump of the player to another place everything in the picture is new anyway: the street is full at once.
    function fill(wanted) { cutting = true; while (people.length) remove(people[0]); for (let k = 0; k < 900 && people.length < wanted; k++) spawn(4, REACH.full - 1, true); cutting = false; return people.length; }
    return { people, stats, eye, me, car, bodies, update, fill, remove, seen, spawn, act, begin, get clock() { return clock; }, setNight(v) { night = v; }, clear() { cutting = true; while (people.length) remove(people[0]); cutting = false; } };
}
