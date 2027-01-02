// T-041 stage 2: the people of one city: who is there, where they go, how they move. No drawing here (index.js) and no data
// of a city (places.js). Everybody follows points of the way net (nav.js) on the right-hand side, chooses the next way mostly
// ahead, crosses at crossings while the lamp is green, steps round others, and now and then stops for a while. A body moves
// only by what its clip has moved, so that no foot slides.
import { JOINTS, curve, jointAt, pose } from './body.js';
import { ROUTES } from './places.js';
import { JOBS, looksOf, weightNow } from './cast.js';

const hyp = Math.hypot, TAU = Math.PI * 2, wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
export const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Counted up to `full`; beyond it people come and go by fading, seen up to `sight` from the camera.
export const REACH = { full: 60, spawn: 62, far: 220, drop: 228, sight: 222 };
const CLOSE = 10, NEARER = 2.2, HOME = 0.5;      // how people gather round the player: metres from which on they get fewer, how fast; share of them within 20 m, else those farther off turn back
// Ways to make room for the player: angle to the push, metres; in a crowd a short one will do.
const ASIDE = [[1.9, 1.7], [-1.9, 1.7], [1.3, 1.7], [-1.3, 1.7], [0.4, 1.7], [1.6, 1.1], [-1.6, 1.1], [0.9, 1.1], [-0.9, 1.1], [0, 1.1], [1.1, 0.8], [-1.1, 0.8], [0.5, 0.7], [-0.5, 0.7]];
const FADING = 0.7;
const LIGHT = new Set(['Sports_Female_01', 'Sports_Male_01', 'Sports_Male_04', 'Female_Party_01', 'Male_Adult_01', 'Female_Adult_17']);      // dressed for the sand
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

export function createCrowd({ place, nav, clips, seed, inside, extra, edge: least = Math.round(inside / 3) }) {
    const rnd = random(seed), people = [], stats = { spawned: 0, removed: 0, stuck: 0, turned: 0, crossed: 0, popped: 0, lastPop: null };
    const eye = { x: 0, y: 0, z: 0, dx: 0, dz: 0, planes: null }, me = { x: 0, y: 0, z: 0, vx: 0, vz: 0, r: 0.3, on: false }, car = { x: 0, z: 0, vx: 0, vz: 0, r: 2.2, on: false };
    let night = 0, free = Array.from({ length: inside + extra }, (_, i) => inside + extra - 1 - i), bodies = new Map(), clock = 0;
    const taken = new Set(), used = new Set(), key = (id, v) => id + v;
    // How full a place is by day, 0..1: 1 in the heart of the city, least / inside at its edge.
    const shore = place.shore || null, few = inside < 100, SAND = [few ? 0.33 : 0.70, 0.13], whole = (x, z) => place.heart ? (least + (inside - least) * place.heart(x, z)) / inside : Math.min(1, place.busy(x, z, 0)), late0 = (x, z) => place.heart ? 1 - place.dim * night : Math.min(1, place.busy(x, z, night)) / whole(x, z);
    // By the sea: full by day, a few at night.
    const level = !shore ? whole : (x, z) => { const s = shore(x, z), v = whole(x, z); return v + ((few ? SAND[0] : Math.max(v, SAND[0])) - v) * s; }, dark = !shore ? late0 : (x, z) => { const s = shore(x, z), v = late0(x, z); return v + (1 + (SAND[1] - 1) * night - v) * s; };
    // Where one can sit: benches for two, tables with their chairs. spots: [x, y of the seat, z, looking to].
    const seats = new Map(), square = (x, z) => Math.floor(x / 20) * 4096 + Math.floor(z / 20);
    function addSeats(place) {
        const sets = []; for (let i = 0; i < place.seats.length; i += 4) { const [x, y, z, ry] = [0, 1, 2, 3].map(k => place.seats[i + k]); sets.push({ x, z, table: false, spots: [0.42, -0.42].map(s => [x + Math.cos(ry) * s, y, z - Math.sin(ry) * s, ry]) }); }
        for (const spots of place.tables || []) sets.push({ x: spots.reduce((s, q) => s + q[0], 0) / spots.length, z: spots.reduce((s, q) => s + q[2], 0) / spots.length, table: true, spots });
        for (const spots of place.rests || []) sets.push({ x: spots.reduce((s, q) => s + q[0], 0) / spots.length, z: spots.reduce((s, q) => s + q[2], 0) / spots.length, table: true, rest: true, spots });
        for (const s of sets) { const k = square(s.x, s.z); seats.has(k) ? seats.get(k).push(s) : seats.set(k, [s]); }
    }
    addSeats(place);
    const pick = (list, w) => { let s = 0; for (const e of list) s += w(e); if (s <= 0) return null; let r = rnd() * s; for (const e of list) if ((r -= w(e)) <= 0) return e; return list[list.length - 1]; };
    const clipOf = (p, name) => clips[p.sex][name];
    // Hidden from where the camera is, and from where it will be in two frames.
    const covered = (ex, ez, x, y, z) => nav.hidden(ex, eye.y, ez, x, y + 1.8, z) && nav.hidden(ex, eye.y, ez, x - 0.45, y + 1.2, z) && nav.hidden(ex, eye.y, ez, x + 0.45, y + 1.2, z) && nav.hidden(ex, eye.y, ez, x, y + 1.2, z - 0.45) && nav.hidden(ex, eye.y, ez, x, y + 1.2, z + 0.45) && nav.hidden(ex, eye.y, ez, x, y + 0.2, z);
    const outside = (x, y, z) => { const P = eye.planes; if (P) for (let i = 0; i < 24; i += 4) if (P[i] * x + P[i + 1] * (y + 0.95) + P[i + 2] * z + P[i + 3] < -1.6 - 0.2 * hyp(x - eye.x, z - eye.z)) return true; return false; };
    const seen = (x, y, z) => { if (outside(x, y, z)) return false; return !(covered(eye.x, eye.z, x, y, z) && (Math.abs(eye.dx) + Math.abs(eye.dz) < 0.02 || covered(eye.x + eye.dx, eye.z + eye.dz, x, y, z))); };
    // Before somebody goes or comes: out of the picture, or hidden also from `r` metres round the camera, which may just be coming round a corner.
    const safe = (x, y, z, r) => outside(x, y, z) || !seen(x, y, z) && [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => covered(eye.x + a, eye.z + b, x, y, z));
    const crowded = (x, z, r, but) => { for (const p of people) if (p !== but && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true; return me.on && (me.x - x) ** 2 + (me.z - z) ** 2 < 2.6; };

    // ---- who: a body that is loaded and fits here, in clothes nobody else wears
    const nearRow = (list, n, x, z, r) => { for (let i = 0; i < list.length; i += n) if ((list[i] - x) ** 2 + (list[i + 1] - z) ** 2 < r * r) return true; return false; };
    function fits(id, x, z) {
        const job = JOBS[id]; if (!job) return true; const beach = job === 'beach'; if (beach && night > 0.5) return false;
        let n = 0; for (const p of people) if (p.id === id) n++; if (n >= (beach ? shore ? 16 : 2 : 1)) return false;
        if (beach) { for (let i = 0; i < place.beaches.length; i += 3) if ((place.beaches[i] - x) ** 2 + (place.beaches[i + 1] - z) ** 2 < place.beaches[i + 2] ** 2) return true; return false; }
        return job === 'cafe' ? nearRow(place.cafes, 2, x, z, 14) : job === 'police' ? nav.roomAt(x, z) >= 6 : true;
    }
    // No look twice in the whole crowd; the same person in other clothes as far off as can be, and then not in the same top.
    function look(x, z, rest = false) {
        const all = [], sand = shore ? shore(x, z) * (1 - night) : 0; for (const b of bodies.keys()) {
            if (!fits(b, x, z)) continue; let n = 0, d = 1e9; const tops = new Set(); for (const p of people) if (p.id === b) { n++; const e = hyp(p.x - x, p.z - z); d = Math.min(d, e); if (e < 30) tops.add(p.dye3); }
            const L = looksOf(b), w = weightNow(place.cast, b, night) / (1 + 2 * n) * Math.min(1, (d / 18) ** 3 + 1e-4) * (sand ? 1 + sand * (LIGHT.has(b) ? 5 : rest ? -0.97 : -0.55) : 1); if (!(w > 0)) continue;
            for (let v = 0; v < L.length; v++) if (!used.has(key(b, v))) all.push([b, v, w * (tops.has(L[v][2]) ? 0.02 : 1) * (v < 4 ? 1 : 0.4) / L.length]);
        }
        return pick(all, a => a[2]);
    }
    const floor = (x, z) => { const y = nav.yAt(x, z), h = place.floorAt(x, z); return h !== null && Math.abs(h - y) < 0.35 ? h : y; };
    // Sample the same half-metre cells as nav. Charge every member, including
    // companions and seated people, and transfer the charge only on a legal step.
    const counts = new Map(), names = Object.keys(ROUTES), kinds = names.length;
    const route = (x, z) => place.route ? place.route(x, z, nav.yAt(x, z)) : 'pavement';
    const cell = (x, z) => Math.floor(x * 2) * 32768 + Math.floor(z * 2);
    function bucket(x, z) {
        const a = (Math.floor(x * 2) + 0.5) / 2, b = (Math.floor(z * 2) + 0.5) / 2;
        const i = names.indexOf(route(a, b));
        return (Math.floor(x / 10) * 4096 + Math.floor(z / 10)) * kinds + i;
    }
    const space = k => (counts.get(k) || 0) < ROUTES[names[(k % kinds + kinds) % kinds]][1];
    function release(k) {
        const n = counts.get(k) - 1;
        if (n) counts.set(k, n); else counts.delete(k);
    }
    function add(x, z, yaw, o = {}) {
        const bin = bucket(x, z);
        if (!o.post && (!space(bin) || !nav.accessible(x, z, !!o.seat))) return null;      // post: put there by the place itself, which knows why (T-060: lines, staff)
        if (o.seat && (nav.touches(x, z, 0.8) || !place.walkAt(x, z))) return null;
        const l = free.length ? o.who || look(x, z, !!o.seat?.[4]) : null; if (!l) return null;
        const body = bodies.get(l[0]), pace = rnd(), p = {
            row: free.pop(), id: l[0], v: l[1], body, sex: body.sex, x, y: floor(x, z), z, yaw, want: yaw, vx: 0, vz: 0, r: 0.3, on: true, serial: ++stats.spawned,
            mode: 'walk', gait: pace < 0.25 ? 'stroll' : pace < 0.85 ? 'walk' : 'brisk', rate: 1, keep: 1, pace: 0.96 + 0.1 * rnd(), a: null, ta: 0, b: null, tb: 0, mix: 0, turnBy: 1,
            to: null, from: null, zebra: null, cross: 0, course: yaw, until: 0, think: rnd() * 0.15, still: 0, blink: rnd() * 5, act: 'idle', circle: null, lead: null, off: 0, back: 0, tuck: 0, seat: null, side: 1.65 * rnd() - 0.45, blockT: 0, mark: clock, mx: x, mz: z, dist: hyp(x - me.x, z - me.z), dy: 0, glow: 0, lod: 2, seen: false, drawn: false, dirty: 0, leave: 0, fade: 1, going: false, slot: -1, dye3: looksOf(l[0])[l[1]]?.[2] ?? -1, dye: null
        }; used.add(key(p.id, p.v)); if (cutting ? late : p.dist > REACH.full) p.fade = 0;
        // Slow people do not walk far below the 1.1 m/s of the slowest gait, quick ones not above 1.7.
        const s = clipOf(p, p.gait).speed * body.scale; p.pace = Math.min(1.68 / s, Math.max(1.12 / s, p.pace)); if (p.pace > 1.18) { p.gait = 'walk'; p.pace = 0.97; }
        Object.assign(p, o); if (p.mode === 'walk') { p.a = clipOf(p, p.gait); p.ta = rnd() * p.a.seconds; } else act(p, p.act);
        counts.set(bin, (counts.get(bin) || 0) + 1);
        p.bin = bin; p.cell = cell(x, z);
        people.push(p); place.made?.(p); return p;
    }
    function remove(p) { const i = people.indexOf(p); if (i < 0) return; p.held?.left?.(p); release(p.bin); people.splice(i, 1); free.push(p.row); used.delete(key(p.id, p.v)); if (p.seat) taken.delete(p.seat); part(p); follow(p); stats.removed++; if (p.dist < REACH.full && seen(p.x, p.y, p.z) && !cutting) { stats.popped++; stats.lastPop = ['out', p.x, p.z, p.dist]; } }

    // ---- together: talking in a ring, or walking side by side behind the one who knows the way
    function part(p) {      // out of the ring; who stays alone soon goes, too
        const c = p.circle; if (!c) return; p.circle = null; c.splice(c.indexOf(p), 1); if (c.length === 1) { const q = c[0]; q.circle = null; if (q.mode === 'stand') { act(q, 'idle'); q.until = clock + 2 + 3 * rnd(); } } else if (p.act === 'talk' && c.length) act(c[0], 'talk');
    }
    function follow(p) {      // whoever followed p follows the first of them now, who goes on where p was going
        let first = null; for (const q of people) if (q.lead === p) { if (first) { q.lead = first; q.off -= first.off; continue; } first = q; q.lead = null; q.keep = 1; if (q.cross && p.cross) { q.from = p.from; q.to = p.to; } else if (q.cross) alone(q); else { q.from = p.from; q.to = p.to; q.course = p.course; q.lost = true; } }
    }
    function alone(p) {      // leaves the others: over the road first, if he is on it
        p.lead = null; p.keep = 1; p.tuck = 0; if (p.cross && p.zebra) { const [n, o] = p.zebra; p.from = n; p.to = o; p.lost = false; } else { p.cross = 0; p.zebra = null; p.lost = true; }
    }
    // Gives up the way he is on; in the middle of a crossing he goes back instead, for there is no other way.
    function quit(p) { if (p.cross && p.zebra && nav.kindAt(p.x, p.z) !== 1) { const [n, o, c] = p.zebra; p.zebra = [o, n, c]; p.from = o; p.to = n; p.lost = false; } else { p.cross = 0; p.zebra = null; p.lost = true; } }
    const moves = q => !!q.a.travel && q.a.name !== 'stop' && !q.stopping, mates = (p, q) => p.lead === q || q.lead === p || !!p.lead && p.lead === q.lead;
    // Where somebody who follows belongs: beside the first one, behind him where that is no way.
    const S = [0, 0];
    function beside(p) {
        const q = p.lead, fx = Math.sin(q.yaw), fz = Math.cos(q.yaw), ok = (x, z) => { const k = nav.kindAt(x, z); return k === 1 || k === 2 && !!p.cross; }; let o = p.off, b = p.back;
        if (clock < p.tuck || !ok(q.x - fz * o, q.z + fx * o) || !ok(q.x - fz * o * 1.3 + fx, q.z + fx * o * 1.3 + fz)) { o *= 0.12; b = 0.95 + 0.5 * Math.abs(p.off); } S[0] = q.x - fz * o - fx * b; S[1] = q.z + fx * o - fz * b;
    }

    // ---- clips
    function play(p, c, t = 0) { if (p.a === c) return; p.b = p.a; p.tb = p.ta; p.mix = p.b ? 1 : 0; p.a = c; p.ta = t; }
    function act(p, name) { const c = clipOf(p, name); p.act = name; play(p, c, c.loop ? rnd() * c.seconds : 0); }

    // ---- places to appear
    let cutting = false, late = false;
    const spare = [];
    let sampleMin, sampleMax, sampleWeight;
    // During a fill or one update all attempts within a band use the same tiles.
    function candidate(min, max) {
        // Spread evenly over the ground most would be dots at the end of the street: rather the tiles round the player.
        if (sampleMin !== min || sampleMax !== max) {
            sampleMin = min; sampleMax = max;
            let sum = 0; spare.length = 0; for (const t of nav.tiles.values()) if (t.state === 2 && t.nodes.length) { const d = hyp(t.x + 8 - me.x, t.z + 8 - me.z); if (d > min - 11 && d < max + 11) { spare.push(t); sum += t.pull = min > REACH.full ? 1 : Math.min(1, CLOSE / d) ** NEARER; } }
            sampleWeight = sum;
        }
        if (!spare.length) return null; let r = rnd() * sampleWeight, i = 0; while (i < spare.length - 1 && (r -= spare[i].pull) > 0) i++; const t = spare[i], n = t.nodes[Math.floor(rnd() * t.nodes.length)], d = hyp(n.x - me.x, n.z - me.z); return d >= min && d <= max ? n : null;
    }
    // Whether a point of the net lies behind something from the player; known for as long as he stays about there.
    let misses = 0;
    // People within 22 m by eighths of the circle, so that they are not all on one side.
    const around = new Uint16Array(8), side = o => Math.floor((Math.atan2(o.x - me.x, o.z - me.z) / TAU + 1) * 8) % 8;
    function away(n) { if (!(Math.abs(n.vx - me.x) + Math.abs(n.vz - me.z) < 4)) { n.vx = me.x; n.vz = me.z; n.away = nav.hidden(me.x, n.y + 1.6, me.z, n.x, n.y + 1.6, n.z); } return n.away; }
    function spawn(min, max, anywhere = false) {
        around.fill(0); for (const p of people) if (Math.abs(p.x - me.x) < 22 && Math.abs(p.z - me.z) < 22) around[side(p)]++;
        const got = put(min, max, anywhere); if (got) misses = Math.max(0, misses - 6); return got;
    }
    function put(min, max, anywhere) {
        const n = candidate(min, max); if (!n || n.zebra || !nav.connected(n)) return false;
        const share = ROUTES[n.type ||= route(n.x, n.z)][0];
        if (!space(bucket(n.x, n.z)) || share < 1 && rnd() > share) return false; const d = hyp(n.x - me.x, n.z - me.z);
        // The far ones are there to be seen: nearly all of them go where the camera looks.
        if (min > REACH.full && eye.planes && outside(n.x, n.y, n.z) && rnd() < 0.9) return false;
        // People are for the streets one sees from here; behind the houses only a few, and more of them only if there is no room in the streets.
        if (rnd() > Math.max(0.22, level(n.x, n.z)) * pull(n) * Math.max(1, share) || away(n) && rnd() > (misses > 400 ? 0.6 : 0.04) || d < 22 && around[side(n)] > goal * 0.07 && rnd() < 0.85) { misses++; return false; }
        const out = (x, z) => anywhere || hyp(x - me.x, z - me.z) > REACH.spawn || safe(x, nav.yAt(x, z), z, 0.3); if (crowded(n.x, n.z, 1.5) || !out(n.x, n.z) || !nav.fine(n.x, n.z)) return false; const room = min > REACH.full ? free.length : Math.min(free.length, goal - near);
        let still = 0; for (const p of people) if (p.mode !== 'walk' && !p.lead) still++; const r = rnd(), sandy = shore && night < 0.5 ? shore(n.x, n.z) : 0;
        if (still < (0.36 + 0.26 * sandy) * people.length || r < 0.12) {
            // Somebody who stays: on seats near by, some talking in a ring, or one alone at the edge of the way.
            if (rnd() < 0.5 + 0.35 * sandy) { const p = seated(n, min, anywhere, room); if (p) return true; }
            if (rnd() < 0.62 && n.room >= 6 && room >= 2) {
                const k = n.room >= 8 && room >= 3 && rnd() < 0.4 ? 3 : 2, a = rnd() * TAU, g = (k === 3 ? 0.66 : 0.5) + 0.08 * rnd(), s = edge(n, 1.5), Q = Array.from({ length: k }, (_, i) => { const b = a + i / k * TAU; return [s.x + Math.sin(b) * g, s.z + Math.cos(b) * g, b + Math.PI]; });
                if (Q.every(([x, z]) => nav.kindAt(x, z) === 1 && nav.fine(x, z) && out(x, z)) && !crowded(s.x, s.z, 1.9)) { const end = clock + 40 + 90 * rnd(), C = []; for (const [x, z, yaw] of Q) { const p = add(x, z, yaw, { mode: 'stand', act: C.length ? 'listen' : 'talk', until: end }); if (p) C.push(p); } if (C.length > 1) { C.swap = clock + 6 + 10 * rnd(); for (const p of C) p.circle = C; } else if (C.length) act(C[0], 'idle'); return C.length > 0; }
            }
            const s = edge(n, 0.6 + 0.3 * rnd()), k = rnd(); if (!out(s.x, s.z) || crowded(s.x, s.z, 1.5)) return false;
            return !!add(s.x, s.z, k < 0.35 ? s.wall : s.wall + Math.PI + (rnd() - 0.5) * 1.2, { mode: 'stand', act: k < 0.35 ? k < 0.2 ? 'idle' : 'look' : k < 0.6 ? 'text' : k < 0.8 ? 'call' : 'look', until: clock + 15 + 50 * rnd() });
        }
        const L = nav.links(n); if (!L.length) return false; const ahead = d > REACH.full && !full ? Math.atan2(me.x - n.x, me.z - n.z) + (rnd() - 0.5) * 1.6 : rnd() * TAU;
        const to = pick(L, q => 0.05 + Math.max(0, Math.cos(Math.atan2(q.x - n.x, q.z - n.z) - ahead))), yaw = Math.atan2(to.x - n.x, to.z - n.z), p = add(n.x, n.z, yaw, { from: n, to, course: yaw }); if (!p) return false;
        // More than half do not walk alone.
        const k = rnd(), more = Math.min(room - 1, k < 0.42 ? 0 : k < 0.82 ? 1 : 2), fx = Math.sin(yaw), fz = Math.cos(yaw), gap = 0.72 + 0.12 * rnd(), left = rnd() < 0.5 ? 1 : -1, v = p.a.speed * p.body.scale * (p.size || 1) * p.pace;
        for (let i = 0; i < more; i++) {
            const o = gap * (i ? -left : left), b = i ? 0.25 : 0.1 * rnd(), x = p.x - fz * o - fx * b, z = p.z + fx * o - fz * b; if (nav.kindAt(x, z) !== 1 || !nav.fine(x, z) || !out(x, z) || people.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 0.45)) continue;
            const q = add(x, z, yaw, { from: n, to, course: yaw, lead: p, off: o, back: b }); if (!q) break; q.gait = p.gait0 || p.gait; q.a = clipOf(q, q.gait); q.ta = rnd() * q.a.seconds; q.pace = v / (q.a.speed * q.body.scale * (q.size || 1));
        }
        return true;
    }
    // On a bench or at a table of a cafe: at a table mostly more than one.
    function seated(n, min, anywhere, room) {
        const near = []; for (let a = -20; a <= 20; a += 20) for (let b = -20; b <= 20; b += 20) for (const s of seats.get(square(n.x + a, n.z + b)) || []) if ((s.x - n.x) ** 2 + (s.z - n.z) ** 2 < 625) near.push(s); if (!near.length) return null;
        const s = near[Math.floor(rnd() * near.length)], most = Math.min(room, s.table ? 1 + Math.floor(rnd() * s.spots.length) : 1 + Math.floor(rnd() * 2)), from = Math.floor(rnd() * s.spots.length); let first = null, k = 0;
        for (let i = 0; i < s.spots.length && k < most; i++) {
            const q = s.spots[(from + i) % s.spots.length], [x, y, z, ry] = q; if (taken.has(q) || q[4] && (night > 0.5 || place.gone(q[5])) || hyp(x - me.x, z - me.z) < min || !anywhere && hyp(x - me.x, z - me.z) < REACH.spawn && !safe(x, y - 0.47, z, 0.3) || crowded(x, z, 0.6)) continue;
            if (q[4]) { const p = add(x, z, ry, { mode: 'sit', act: q[4], seat: q, until: Infinity }); if (!p) break; taken.add(q); p.dy = y - place.floorAt(x, z); p.y = y; first ||= p; k++; continue; }
            const fx = s.table ? x : x + Math.sin(ry) * 0.62, fz = s.table ? z : z + Math.cos(ry) * 0.62, ground = nav.yAt(fx, fz); if (ground < -1e8 || Math.abs(y - 0.46 - ground) > 0.12) continue;
            const p = add(x, z, ry, { mode: 'sit', act: 'sit', seat: q, until: Infinity }); if (!p) break; taken.add(q); p.dy = Math.max(-0.02, y - ground - p.body.sit.sit - p.body.lift.sit); p.y = ground + p.dy; first ||= p; k++;
        }
        return first;
    }
    // Crossings, tables and squares draw people: 0.62 .. 1.
    function pull(n) {
        if (n.pull) return n.pull; let v = 0.62 + 0.01 * Math.min(8, n.room); for (let a = -8; a <= 8; a += 8) for (let b = -8; b <= 8; b += 8) { const t = nav.tiles.get((Math.floor((n.x + a) / 16) + 512) * 1024 + Math.floor((n.z + b) / 16) + 512); if (t && t.state === 2) for (const q of t.nodes) if (q.zebra && (q.x - n.x) ** 2 + (q.z - n.z) ** 2 < 120) { v += 0.25; a = b = 9; break; } }
        if ((seats.get(square(n.x, n.z)) || []).some(s => s.table && (s.x - n.x) ** 2 + (s.z - n.z) ** 2 < 140)) v += 0.25; return n.pull = Math.min(1, v);
    }
    // A place at the edge of the free space round a point, and which way the edge (a wall, a window, a railing) lies.
    function edge(n, room) {
        let best = null, bd = 1e9; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, dx = Math.sin(a), dz = Math.cos(a); let d = 0.4, tall = false; while (d < 6 && nav.kindAt(n.x + dx * d, n.z + dz * d) === 1) d += 0.4; tall = nav.hidden(n.x, n.y + 1.2, n.z, n.x + dx * (d + 1.2), n.y + 1.2, n.z + dz * (d + 1.2)); const w = d - (tall ? 2.5 : 0); if (w < bd) { bd = w; best = [dx, dz, d, a]; } }
        const go = Math.max(0, best[2] - room); let x = n.x + best[0] * go, z = n.z + best[1] * go; if (nav.kindAt(x, z) !== 1 || !nav.fine(x, z) || !nav.clear(n.x, n.z, x, z)) { x = n.x; z = n.z; } return { x, z, wall: best[3] };
    }

    // ---- ways
    const search = [];
    let visit = 0;
    function destination(n, course) {
        const dx = Math.sin(course), dz = Math.cos(course);
        let best = null, score = -Infinity;
        search.length = 0; search.push(n); n.trip = ++visit;
        for (let i = 0; i < search.length && i < 32; i++) {
            for (const q of nav.links(search[i])) {
                if (q.trip === visit) continue;
                q.trip = visit; search.push(q);
                const ahead = (q.x - n.x) * dx + (q.z - n.z) * dz;
                if (ahead < 4) continue;
                if (q.attraction === undefined) {
                    const type = q.type ||= route(q.x, q.z);
                    q.attraction = q.zebra ? 14 : type === 'square' || type === 'promenade' || type === 'boardwalk' ? 9 :
                        place.doors && nearRow(place.doors, 2, q.x, q.z, 6) || nearRow(place.cafes, 2, q.x, q.z, 6) || nearRow(place.seats, 4, q.x, q.z, 5) ? 12 : 0;
                }
                const value = ahead + q.attraction + 3 * rnd();
                if (value > score) { best = q; score = value; }
            }
        }
        return best;
    }
    function onward(p) {
        const n = p.to, L = nav.links(n); let best = null, bv = -1e9;
        if (n.zebra && p.from !== n && !p.cross && rnd() < 0.55) { const o = n.zebra[n.end < 0 ? 'to' : 'from'], c = n.zebra; if (o && nav.clear(n.x, n.z, o.x, o.z, true) && Math.cos(Math.atan2(o.x - n.x, o.z - n.z) - p.yaw) > -0.5) { p.zebra = [n, o, c]; return; } }
        // Keep a destination for several links. Prefer actual crossings, seats,
        // cafe fronts and squares reachable in the current direction.
        if (!p.goal || p.goal === n || --p.hops <= 0) {
            p.goal = destination(n, p.course);
            p.hops = 9;
        }
        if (p.goal) p.course = Math.atan2(p.goal.x - n.x, p.goal.z - n.z);
        const away = p.dist > REACH.full - 2 && full ? Math.atan2(p.x - me.x, p.z - me.z) : null, back = p.dist > 14 && p.dist < REACH.full - 4 && close < near * HOME ? Math.atan2(me.x - p.x, me.z - p.z) : null;
        for (const q of L) { if (q === p.from && L.length > 1 || q === p.last && L.length > 2) continue; const a = Math.atan2(q.x - n.x, q.z - n.z), d = hyp(q.x - n.x, q.z - n.z); let v = 1.2 * Math.cos(a - p.course) + 0.9 * Math.cos(a - Math.atan2(n.x - p.from.x, n.z - p.from.z)) + 0.08 * Math.min(8, q.room) + 0.05 * d + 0.4 * rnd() + (place.like ? place.like(q.x, q.z, p) : 0) - (q === p.from ? 2.5 : 0) - (q === p.last ? 1 : 0); if (away !== null) v += 3.2 * Math.cos(a - away); if (back !== null) v += 2.2 * Math.cos(a - back); if (v > bv) { bv = v; best = q; } }
        p.last = p.from; p.from = n; if (!best) { p.to = p.last || n; if (p.to === n) p.lost = true; return; }
        const a = Math.atan2(best.x - n.x, best.z - n.z); p.course += wrap(a - p.course) * 0.25; p.to = best;
    }
    // Where to steer: the next point, a little to the right of the line, seen from about 2 m before the feet.
    function aim(p, out) {
        if (p.lead) { beside(p); const q = p.lead, fx = Math.sin(q.yaw), fz = Math.cos(q.yaw), a = (S[0] - p.x) * fx + (S[1] - p.z) * fz; p.keep = Math.max(0.65, Math.min(1.25, 1 + a * 0.45)); p.behind = a; const u = Math.max(0.6, 1.7 - Math.abs(a) * 0.4); out[0] = S[0] + fx * u; out[1] = S[1] + fz * u; return; }
        const A = p.from || p.to, B = p.to; let dx = B.x - A.x, dz = B.z - A.z; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
        const s = p.cross ? Math.min(p.zebra[2].half * 0.7, 0.4 + p.side) : p.side * Math.min(1.5, Math.max(0, Math.min(A.room, B.room) * 0.2 - 0.35)), u = Math.min(l, Math.max(0, (p.x - A.x) * dx + (p.z - A.z) * dz) + 2.2);
        out[0] = A.x + dx * u - dz * s; out[1] = A.z + dz * u + dx * s; if (!p.cross && nav.kindAt(out[0], out[1]) !== 1) { out[0] = A.x + dx * u; out[1] = A.z + dz * u; }
    }
    const T = [0, 0], COST = new Float64Array(OFF.length), SLOW = new Float64Array(OFF.length);
    function think(p, dt) {
        const walking = p.a.travel && p.a.name !== 'stop' && !p.stopping;
        if (p.lead && p.mode === 'walk') {
            const q = p.lead, k = nav.kindAt(p.x, p.z); if (q.cross && !p.cross) { p.cross = 1; p.zebra = q.zebra; } else if (!q.cross && p.cross && k === 1) { p.cross = 0; p.zebra = null; }
            const d = hyp(p.x - q.x, p.z - q.z); if (p.lost || d > 6) alone(p); else { aim(p, T); if (!moves(q) && d < 1.8 && k === 1 && !p.stopping) { p.stopping = true; p.rest = 2; } }
        } else if (p.mode === 'walk') {
            if (p.lost) { const n = home(p); if (n) { p.lost = false; p.from = { x: p.x, z: p.z, room: 2 }; p.to = n; p.cross = 0; p.zebra = null; } else { p.leave++; return; } }
            if (p.zebra && !p.cross) {      // at the kerb: go while it is green, wait otherwise
                const [n, o, c] = p.zebra, go = !c.go || c.go(); if (go) { p.cross = 1; p.from = n; p.to = o; stats.crossed++; if (p.pause) { p.pause = 0; } } else if (!p.pause) { p.pause = clock; p.stopping = true; }
            }
            if (!p.pause) { const d = hyp(p.to.x - p.x, p.to.z - p.z), A = p.from || p.to, past = (p.x - p.to.x) * (p.to.x - A.x) + (p.z - p.to.z) * (p.to.z - A.z) > 0; if ((d < 0.9 || past && d < 2.4) && (!p.cross || past || nav.kindAt(p.x, p.z) === 1)) { if (p.cross) { p.cross = 0; p.zebra = null; } onward(p); if (!p.zebra && !p.cross && rnd() < 0.018 && p.to.room > 3) { p.stopping = true; p.rest = 5 + 18 * rnd(); } } }
            aim(p, T);
        }
        if (!walking) return;
        by.length = 0; for (const q of others) if (q !== p && q.on && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 30) by.push(q);
        // The best of a few directions: near the wanted one, free, and nobody on a collision course.
        const v = p.a.name === 'start' ? 1.1 : p.a.speed * p.body.scale * (p.size || 1) * p.pace, to = Math.atan2(T[0] - p.x, T[1] - p.z); let best = 0, bc = 1e9, slow = 1;
        for (let n = 0; n < OFF.length; n++) {
            const o = OFF[n], a = to + o, sx = Math.sin(a), sz = Math.cos(a); let c = Math.abs(o) * 0.9 + (o > 0 ? 0.04 : 0) + Math.abs(wrap(a - p.yaw)) * 0.12;
            for (const d of [0.45, 0.9, 1.5]) { const k = nav.kindAt(p.x + sx * d, p.z + sz * d); if (k !== 1 && !(p.cross && k === 2)) { c += d < 0.5 ? 6 : d < 1 ? 3 : 1; break; } if (Math.abs(nav.yAt(p.x + sx * d, p.z + sz * d) - p.y) > 0.3 * (1 + d)) { c += 3; break; } }
            let s = 1; for (const q of by) { const rx = q.x - p.x, rz = q.z - p.z, ux = q.vx - sx * v, uz = q.vz - sz * v, w = ux * ux + uz * uz, t = w > 1e-4 ? Math.max(0, Math.min(2.6, -(rx * ux + rz * uz) / w)) : 0, e = hyp(rx + ux * t, rz + uz * t), need = p.r + q.r + (mates(p, q) ? -0.04 : 0.16); if (e < need) { c += (need - e) * 7 * (1.15 - t / 2.9); if (t < 1.1 && sx * rx + sz * rz > 0) s = Math.min(s, 0.55 + 0.4 * t); } }
            COST[n] = c; SLOW[n] = s;
        }
        // The best one that is free to the centimetre as well (that question costs more, so only of the best).
        for (let k = 0; k < 4; k++) { let m = 0; for (let n = 1; n < OFF.length; n++) if (COST[n] < COST[m]) m = n; bc = COST[m]; best = to + OFF[m]; slow = SLOW[m]; if (bc > 5 || nav.fine(p.x + Math.sin(best) * 0.45, p.z + Math.cos(best) * 0.45, p.cross ? p.zebra[2] : null)) break; COST[m] += 5; }
        p.want = best; p.rate = slow * p.keep; p.blockT = bc > 4.2 ? p.blockT + dt : Math.max(0, p.blockT - dt);
        if (bc > 4.2 && p.blockT > 0.5 && p.a.name !== 'start') { p.stopping = true; p.rest = 0.8 + 1.4 * rnd(); p.blockT = 0; p.lost = nav.kindAt(p.x, p.z) !== 1 && !p.cross || rnd() < 0.5; if (p.lost) quit(p); }
    }
    // Eight-metre bins cover the steering horizon plus one frame of travel.
    // Reuse a fixed grid and linked lists instead of scanning the full crowd per step.
    const others = [], by = [], heads = new Array(4096);
    const binAt = (x, z) => (x & 63) * 64 + (z & 63);
    function file(p) {
        const i = binAt(Math.floor(p.x / 8), Math.floor(p.z / 8));
        p.link = heads[i]; heads[i] = p;
    }
    function neighbours(p) {
        const x = Math.floor(p.x / 8), z = Math.floor(p.z / 8);
        others.length = 0;
        for (let a = x - 1; a <= x + 1; a++) for (let b = z - 1; b <= z + 1; b++)
            for (let q = heads[binAt(a, b)]; q; q = q.link) others.push(q);
        others.push(me, car);
    }
    // The nearest point of the net that can be reached in a straight line.
    function home(p) { let best = null, bd = 1e9; for (let a = -8; a <= 8; a += 8) for (let b = -8; b <= 8; b += 8) { const t = nav.tiles.get((Math.floor((p.x + a) / 16) + 512) * 1024 + Math.floor((p.z + b) / 16) + 512); if (!t || t.state < 2) continue; for (const n of t.nodes) { const d = hyp(n.x - p.x, n.z - p.z) + (n === p.to ? 3 : 0) + 2 * rnd(); if (d < bd && d > 0.6 && nav.clear(p.x, p.z, n.x, n.z, true)) { bd = d; best = n; } } } return best; }

    function begin(p) {      // from standing to walking, first turning on the spot if the way lies behind
        if (!p.lead && (p.lost || !p.to)) { const n = home(p); if (!n) { p.leave++; return; } p.from = { x: p.x, z: p.z, room: 2 }; p.to = n; p.lost = false; }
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
        go *= p.body.scale * (p.size || 1); const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw); let x = p.x + sx * go + sideX, z = p.z + sz * go + sideZ;
        if (go > 0 || sideX || sideZ) { if (!may(p, x, z)) { if (may(p, x, p.z)) z = p.z; else if (may(p, p.x, z)) x = p.x; else { x = p.x; z = p.z; } p.hit = (p.hit || 0) + dt; p.rate = Math.min(p.rate, 0.3); if (p.hit > 0.4 && p.lead && clock > p.tuck) { p.tuck = clock + 2.5; p.hit = 0; } else if (p.hit > 0.4 && !p.stopping) { p.stopping = true; p.rest = 1; p.lost = !p.cross; } } else p.hit = 0; }
        // Nobody walks into anybody: the last centimetres are given way.
        if (go > 0) for (const q of others) { const dx = x - q.x, dz = z - q.z, need = (p.r + q.r) * 0.92; if (dx > need || dx < -need || dz > need || dz < -need || q === p || !q.on) continue; const d = hyp(dx, dz); if (d < need && d > 1e-3 && dx * sx + dz * sz < 0) { const k = Math.min(need - d, go); p.rate = Math.min(p.rate, 0.5); x += dx / d * k; z += dz / d * k; if (!may(p, x, z)) { x = p.x; z = p.z; } } }
        const next = cell(x, z);
        if (next !== p.cell || (x !== p.x || z !== p.z) && nav.roomAt(x, z) < 4) {
            const bin = next === p.cell ? p.bin : bucket(x, z);
            if (bin !== p.bin && !space(bin) || !p.cross && !nav.accessible(x, z, false, p)) { x = p.x; z = p.z; }
            else {
                p.cell = next;
                if (bin !== p.bin) { release(p.bin); counts.set(bin, (counts.get(bin) || 0) + 1); p.bin = bin; }
            }
        }
        const vx = (x - p.x) / dt, vz = (z - p.z) / dt; p.vx += (vx - p.vx) * Math.min(1, 6 * dt); p.vz += (vz - p.vz) * Math.min(1, 6 * dt); p.x = x; p.z = z;
        if (go > 0 || sideX || sideZ) { const h = nav.flatAt(x, z) ? nav.yAt(x, z) : place.floorAt(x, z); if (h !== null && Math.abs(h - p.y) < 0.5) p.y += (h - p.y) * Math.min(1, Math.abs(h - p.y) > 0.045 ? 1 : 14 * dt); }
        // What comes after a clip.
        if (a.name === 'start') { if (p.ta >= a.seconds - FADE) { const g = clipOf(p, p.gait); play(p, g, g.on); } }
        else if (p.stopping && a.travel && a.loop) { const s = p.ta % a.seconds, was = t0 % a.seconds; if (was <= a.off && s >= a.off || s < was && (a.off >= was || a.off <= s)) { p.stopping = false; play(p, clipOf(p, 'stop')); if (!p.pause) p.mode = 'stand'; p.until = clock + (p.rest || 3) + 2; } }
        else if (a.name === 'stop' && p.ta >= a.seconds - 0.3) act(p, p.pause ? 'idle' : ['idle', 'look', 'text', 'call'][Math.floor(rnd() * 4) % (p.rest > 6 ? 4 : 2)]);
        else if (a.turn && p.ta >= a.seconds - 0.05) { p.ta = a.seconds; p.mode = 'walk'; begin(p); if (p.a === a) act(p, 'idle'); }
        else if (p.mode === 'walk' && !a.travel && !a.turn) { if (!p.pause || p.zebra && p.cross) begin(p); }
        else if (p.mode === 'stand' && !a.travel && !a.turn) {
            const c = p.circle; if (c && clock > c.swap && p.act === 'talk') { const q = c[(c.indexOf(p) + 1 + Math.floor(rnd() * (c.length - 1))) % c.length]; c.swap = clock + 6 + 12 * rnd(); act(p, 'listen'); act(q, 'talk'); }
            if (p.lead) { const q = p.lead, d = hyp(p.x - q.x, p.z - q.z); if (d > 6) alone(p); else if (moves(q) && (p.wake = (p.wake || 0.45 * rnd()) - dt) <= 0 || !moves(q) && d > 2.4) { p.wake = 0; p.rest = 0; p.mode = 'walk'; begin(p); } }
            else if (clock > p.until) { part(p); p.rest = 0; p.mode = 'walk'; p.lost = !p.to || p.lost; begin(p); }
        }
    }
    const gone = (c, t0, t1) => { if (!c.loop) return curve(c, c.travel, t1) - curve(c, c.travel, t0); const L = c.travel[c.n], s = c.seconds; return (Math.floor(t1 / s) - Math.floor(t0 / s)) * L + curve(c, c.travel, t1 % s) - curve(c, c.travel, t0 % s); };

    // Somebody in the way of the player for more than a second makes room.
    function yields(p, dt) {
        if (!me.on || p.mode === 'sit') return; const dx = p.x - me.x, dz = p.z - me.z, d = hyp(dx, dz); if (d > 0.95 || !me.push || (dx * me.px + dz * me.pz) / (d || 1) < 0.35) { p.nudged = Math.max(0, (p.nudged || 0) - dt); return; }
        if ((p.nudged = (p.nudged || 0) + dt) < 1) return; p.nudged = -1.5; if (p.lead) { p.tuck = clock + 3; p.lead = null; p.lost = true; } if (p.mode === 'walk' && !p.pause) { p.lost = true; return; }
        // First where there is room; if there is none, sideways close past the others.
        for (const gap of [0.62, 0.42]) for (const [s, l] of rnd() < 0.5 ? ASIDE : ASIDE.map(([s, l]) => [-s, l])) { const a = Math.atan2(me.px, me.pz) + s, x = p.x + Math.sin(a) * l, z = p.z + Math.cos(a) * l; if (!nav.clear(p.x, p.z, x, z) || (l > 1.5 && gap > 0.5 ? crowded(x, z, 0.9, p) : hyp(x - me.x, z - me.z) < 1.15 || people.some(q => q !== p && hyp(q.x - x, q.z - z) < gap))) continue; part(p); p.from = { x: p.x, z: p.z, room: 2 }; p.to = { x, z, room: 2, next: null, zebra: null, y: p.y }; p.lost = false; p.mode = 'walk'; p.pause = 0; p.zebra = null; p.cross = 0; p.aside = true; p.want = a; p.yaw += wrap(a - p.yaw) * 0.25; play(p, clipOf(p, 'start')); stats.turned++; return; }
        p.nudged = 0.4;
    }

    // T-055 (react.js): somebody is taken out of the crowd's hands: off the seat, out of the ring, nobody follows them and they follow nobody.
    function take(p) { part(p); follow(p); if (p.seat) { taken.delete(p.seat); p.seat = null; } p.lead = null; p.keep = 1; p.tuck = p.cross = p.pause = 0; p.zebra = null; p.stopping = p.aside = p.turned = false; p.lost = true; p.nudged = 0; }
    // And back, where they are now: false if one may not walk there or the place is full (`force`: full or not).
    function give(p, force = false) {
        const x = p.x, z = p.z; if (!may(p, x, z)) return false; const bin = bucket(x, z);
        if (bin !== p.bin) { if (!force && (!space(bin) || !p.cross && !nav.accessible(x, z, false, p))) return false; release(p.bin); counts.set(bin, (counts.get(bin) || 0) + 1); p.bin = bin; }
        p.cell = cell(x, z); p.held = null; p.r = 0.3; p.dy = p.leave = p.hit = p.blockT = 0; p.mark = clock; p.mx = x; p.mz = z; return true;
    }
    // A car comes at somebody who rests, or his place has been knocked away: up, and to the nearest free ground.
    function rise(p) {
        taken.delete(p.seat); p.seat = null; p.mode = 'stand'; p.until = clock + 0.5; p.lost = true; p.dy = 0; let best = null, bd = 1e9; for (let a = 0; a < TAU; a += TAU / 12) for (const r of [0.8, 1.3, 1.9, 2.6]) { const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, d = r - (car.on ? 0.6 * hyp(x - car.x, z - car.z) : 0); if (d < bd && nav.kindAt(x, z) === 1 && nav.fine(x, z)) { bd = d; best = [x, z]; } }
        if (best && space(bucket(...best)) && nav.accessible(...best)) {
            [p.x, p.z] = best;
            release(p.bin); p.bin = bucket(p.x, p.z); p.cell = cell(p.x, p.z);
            counts.set(p.bin, (counts.get(p.bin) || 0) + 1);
        } p.y = floor(p.x, p.z); act(p, 'look');
    }
    let full = false, wait = 0, near = 0, close = 0, goal = 0;      // close: within 20 m
    const localGoal = n => place.nearShare ? Math.max(1, Math.round(n * place.nearShare(me.x, me.z))) : n;
    function update(dt, budget) {
        const wanted = localGoal(budget);
        sampleMin = -1; clock += dt; heads.fill(null); for (const p of people) file(p);
        near = close = 0; goal = wanted; let far = 0, behind = 0; for (const p of people) { p.dist = hyp(p.x - me.x, p.z - me.z); if (p.dist < REACH.full) { near++; if (p.dist < 20) close++; if (p.away) behind++; } else if (!p.going) far++; }
        // Over the fountain the deck cannot carry the whole near budget.
        // Place the balance on the shore instead of cutting the profile total.
        const ring = Math.round(extra * Math.min(1, budget / inside)) + budget - wanted;
        full = near >= wanted;
        for (let i = people.length - 1; i >= 0; i--) {
            const p = people[i];
            if (p.held) { p.held.step(p, dt); p.mark = clock; p.mx = p.x; p.mz = p.z; }      // T-055: only with ?bodies=1
            else { neighbours(p); if ((p.think -= dt) <= 0) { p.think += p.dist < 20 ? 0.12 : 0.2; if (p.aside && hyp(p.to.x - p.x, p.to.z - p.z) < 0.7) { p.aside = false; p.stopping = true; p.rest = 5; p.lost = true; } else think(p, p.dist < 20 ? 0.12 : 0.2); }
            if (p.seat && p.seat[4] && (car.on && (p.x - car.x) ** 2 + (p.z - car.z) ** 2 < 42 || place.gone(p.seat[5]))) rise(p);
            motion(p, dt); yields(p, dt); }
            // Somebody who has not got anywhere for 3 s, though not standing on purpose, tries another way.
            if (p.mode !== 'walk' || p.pause || hyp(p.x - p.mx, p.z - p.mz) > 1.1) { p.mark = clock; p.mx = p.x; p.mz = p.z; } else if (clock - p.mark > 3) { stats.stuck++; p.mark = clock; quit(p); if (++p.leave > 1 && nav.kindAt(p.x, p.z) === 1) { p.pause = 0; p.until = clock + 9; p.stopping = false; p.mode = 'stand'; act(p, 'look'); } }      // in the end he stands and looks round
            // Out of the way: far behind, or out of sight and not needed.
            // Behind the houses for a while: his place is better filled in a street one sees.
            if ((p.lookT = (p.lookT ?? rnd()) - dt) <= 0) { p.lookT = 1; const h = p.dist > 14 && p.dist < REACH.full && nav.hidden(me.x, p.y + 1.6, me.z, p.x, p.y + 1.6, p.z); p.away = h ? (p.away || 0) + 1 : 0; }
            const back = p.away > 3 && full && behind > inside * 0.12 && misses < 400, spare = !p.fixed && (back || p.leave > 1 || p.dist > REACH.spawn + 4 && far > ring || full && near > wanted && p.dist > 12 && p.dist < REACH.full); if (p.dist < REACH.full) p.going = false; else if (spare && p.dist > REACH.spawn && !p.going) { p.going = true; far--; }
            // Far off and out of the picture: the place is wanted where one looks.
            if (p.dist > REACH.spawn && !p.going && !p.fixed && far >= ring * 0.9 && rnd() < 0.5 * dt && outside(p.x, p.y, p.z)) { p.going = true; far--; }
            p.fade = Math.max(0, Math.min(1, p.fade + (p.going ? -dt : dt) / FADING));
            if (p.dist > REACH.drop || p.going && !p.fade || spare && p.dist < REACH.spawn && safe(p.x, p.y, p.z, p.dist > 40 ? 0.2 : 0.5)) { if (p.dist < REACH.full) near--; else if (!p.going) far--; if (back) behind--; remove(p); }
        }
        if ((wait -= dt) <= 0 && bodies.size) { wait = 0.04; if (near < wanted) for (let k = 0; k < 12; k++) if (spawn(5, REACH.full - 1)) break; for (let k = 0, got = 0; k < 24 && got < 2 && far < ring && free.length; k++) if (spawn(REACH.spawn, REACH.far)) { got++; far++; } }
        return near;
    }
    // After a jump of the player to another place everything in the picture is new anyway: the street is full at once.
    // `after`: seconds since then; if one has had time to look round they fade in.
    // Some milliseconds at a time, so that no frame is long: call it until it says true.
    let tries = -1, all = 0;
    function fill(budget, after = 0, ms = Infinity) {
        const wanted = localGoal(budget);
        const t0 = performance.now(), over = () => performance.now() - t0 > ms; if (tries < 0) { cutting = true; while (people.length) remove(people[0]); tries = near = 0; }
        sampleMin = -1; cutting = true; late = after > 1; goal = wanted; let done = true;
        for (; tries < 12000 && near < wanted; tries++) { if (spawn(4, REACH.full - 1, true)) near = people.length; if (over()) { done = false; break; } }
        if (done) { if (tries < 2e4) { tries = 2e4; all = near + budget - wanted + Math.round(extra * Math.min(1, budget / inside) * 0.9); } for (; tries < 21000 && people.length < all; tries++) { spawn(REACH.spawn, REACH.far, true); if (over()) { done = false; break; } } }
        cutting = late = false; if (done) tries = -1; return done;
    }

    // T-060: what a place with plans of its own for its people needs besides (../park/visitors.js).
    const own = { add, gone, outside, seatsBy: (x, z) => seats.get(square(x, z)), taken, looks: look, get free() { return free.length; } };
    return { own, people, localGoal, addSeats, stats, eye, me, car, bodies, update, fill, remove, seen, safe, spawn, act, play, clipOf, take, give, home, begin, level, dark, wanted: (x, z) => Math.max(1, Math.round(inside * level(x, z) * dark(x, z))), get clock() { return clock; }, setNight(v) { night = v; }, clear() { tries = -1; cutting = true; while (people.length) remove(people[0]); cutting = false; } };
}
