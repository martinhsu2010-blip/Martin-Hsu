// T-055: solid pedestrians, the parts that need no browser: actor.js, contact.js and voice.js with stand-ins for the crowd, the
// cars and the sound. The rest: bodies_check.py.      node tools/world2/bodies_check.mjs
import assert from 'node:assert/strict';
import { BANDS, KINDS, MASS, STATES, createActors } from '../../js/world2/people/actor.js';
import { createContact } from '../../js/world2/people/contact.js';
import { POSES, SHAPE, SIZE } from '../../js/world2/people/fall.js';

let failed = 0;
async function gate(id, fn) { try { console.log(id, 'PASS', JSON.stringify(await fn() ?? '')); } catch (e) { failed++; console.error(id, 'FAIL', e.message); } }
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const man = (x = 0, z = 0, o = {}) => ({ x, y: 0, z, yaw: 0, vx: 0, vz: 0, dy: 0, on: true, mode: 'walk', sex: 'm', held: null, body: { height: 1.75 }, ...o });
// A person here keeps what was done to them and, like react.js, is not struck again while lying.
function world(people, seed = 1) { const log = [], actors = createActors({ people, random: seeded(seed) }); actors.use({ struck(p, want, h, v) { if (p.held?.state === 'down') return null; log.push({ p, want, v, fx: h.impulse.x, fz: h.impulse.z, kind: h.kind }); if (want === 'down' || want === 'thrown') p.held = { state: 'down' }; actors.emit('hit', p.actor, h.source, h.kind, want, v); return want; } }); for (const p of people) actors.adopt(p); return { actors, log }; }
function car(x, z, kmh, a) { const v = kmh / 3.6; return { chassisBody: { shapes: [{ halfExtents: { x: 1.05, y: 0.36, z: 2.28 } }], position: { x, y: 0.75, z }, velocity: { x: Math.sin(a) * v, y: 0.3, z: Math.cos(a) * v }, angularVelocity: { x: 0.1, y: 0.2, z: 0.3 }, quaternion: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } } }; }

await gate('bn1 speed bands, no tunnelling', () => {
    const R = seeded(5), want = v => v < 8 / 3.6 ? 'aside' : v < 25 / 3.6 ? 'down' : 'thrown'; let n = 0, worst = 1;
    for (const kmh of [3, 5, 7.5, 8.5, 12, 20, 24, 26, 40, 60, 80, 110, 150, 200]) for (const dt of [1 / 120, 1 / 60, 1 / 30, 1 / 12, 0.1]) for (let k = 0; k < 12; k++) {
        const a = R() * 6.28, off = (R() - 0.5) * 2 * 1.2, p = man(3, -2), W = world([p]), s = Math.sin(a), c = Math.cos(a), back = 6 + R() * 5, v = car(3 - s * back + c * off, -2 - c * back - s * off, kmh, a), b = v.chassisBody, contact = createContact({ actors: W.actors, vehicles: [v], scare() {}, knock() {} });
        contact.cars(0, 0, dt); const v0 = kmh / 3.6; let run = 0;
        while (run < back + 6 && !W.log.length) { b.position.x += b.velocity.x * dt; b.position.z += b.velocity.z * dt; run += v0 * dt; contact.cars(0, 0, dt); }
        assert.equal(W.log.length, 1, `${kmh} km/h, ${dt.toFixed(3)} s: ${W.log.length} hits`); assert.equal(W.log[0].want, want(v0), `${kmh} km/h gives ${W.log[0].want}`);
        const l = W.log[0], share = Math.hypot(b.velocity.x, b.velocity.z) / v0; worst = Math.min(worst, share); assert.ok(share >= 0.92 - 1e-9 && share < 1, 'loss ' + share); assert.ok(Math.abs(Math.atan2(b.velocity.x, b.velocity.z) - Math.atan2(s, c)) < 1e-9, 'the car turns');
        assert.ok(b.velocity.y === 0.3 && b.angularVelocity.x === 0.1 && b.angularVelocity.y === 0.2 && b.angularVelocity.z === 0.3, 'lifted or spun'); assert.ok((l.fx * s + l.fz * c) / MASS > v0 * 0.999, 'not along the way of the car'); n++;
    }
    return { hits: n, leastSpeedKept: +worst.toFixed(3) };
});
await gate('bn2 who is not hit', () => {
    const pass = (p, kmh, a = 0, from = [0, -10], y = 0.75, me = [0, 0]) => { const W = world([p]), v = car(from[0], from[1], kmh, a), b = v.chassisBody, scared = [], contact = createContact({ actors: W.actors, vehicles: [v], scare: q => scared.push(q), knock() {} }); b.position.y = y; contact.cars(...me, 1 / 60); for (let i = 0; i < 400; i++) { b.position.x += b.velocity.x / 60; b.position.z += b.velocity.z / 60; contact.cars(...me, 1 / 60); } return [W.log.length, scared.length]; };
    const beside = pass(man(1.45, 0), 60); assert.equal(beside[0], 0, 'a car 10 cm beside hits'); assert.ok(beside[1] > 0, 'who stands beside a fast car does not notice');
    assert.equal(pass(man(1.3, 0), 60)[0], 1, 'the wing does not hit'); assert.equal(pass(man(0, 0), 60, 0, [0, -10], 6)[0], 0, 'a car on a bridge'); assert.equal(pass(man(0, 0, { on: false }), 60)[0], 0); assert.equal(pass(man(0, 0), 60, 0, [0, -10], 0.75, [0, 90])[0], 0, 'far from the player');
    assert.equal(pass(man(0, 0), 0)[0], 0, 'a car at rest'); assert.equal(pass(man(3.5, 0), 10)[1], 0, 'a slow car frightens');
    // Set down somewhere else (travel, a rescue): nobody on the line between is hit. Somebody walks into the side of a slow car: pushed off to that side.
    const p = man(0, 0), W = world([p]), v = car(0, -30, 60, 0), c = createContact({ actors: W.actors, vehicles: [v], scare() {}, knock() {} }); c.cars(0, 0, 1 / 60); v.chassisBody.position.z = 30; c.cars(0, 0, 1 / 60); assert.equal(W.log.length, 0, 'a jump of the car hits');
    const q = man(1.6, 0, { vx: -1.4 }), U = world([q]), w = car(0, -1, 6, 0), d = createContact({ actors: U.actors, vehicles: [w], scare() {}, knock() {} }); d.cars(0, 0, 1 / 60); for (let i = 0; i < 20; i++) { q.x += q.vx / 60; w.chassisBody.position.z += w.chassisBody.velocity.z / 60; d.cars(0, 0, 1 / 60); if (U.log.length) break; } assert.equal(U.log[0]?.want, 'aside'); assert.ok(U.log[0].fx > 0 && Math.abs(U.log[0].fz) < 1e-6, 'pushed under the car');
});
await gate('bn3 the interface of actor.js', () => {
    const people = [man(0, 0), man(3, 0, { mode: 'stand' }), man(0, 8, { mode: 'sit' }), man(20, 0)], { actors, log } = world(people), a = people[0].actor, hit = (kind, v, damage = 0) => a.hit({ source: { x: 1, z: 0 }, kind, point: { x: 0, y: 1, z: 0 }, impulse: { x: v * MASS, z: 0 }, damage });
    assert.deepEqual(people.map(p => p.actor.state), ['walk', 'idle', 'sit', 'walk']); assert.equal(a.health, 100); assert.deepEqual(STATES, ['walk', 'idle', 'sit', 'stagger', 'down', 'flee', 'angry', 'fight', 'dead']); assert.deepEqual(KINDS, ['push', 'vehicle', 'melee', 'shot']);
    const seen = [], off = actors.on('hit', (who, e) => seen.push([who, e.kind, e.result, e.speed])); assert.equal(hit('push', 2, 0), 'stagger'); assert.equal(hit('push', 7, 4), 'down'); assert.equal(a.health, 96); assert.equal(a.state, 'down'); assert.equal(hit('push', 2), null, 'struck while lying'); people[0].held = null;
    assert.equal(hit('vehicle', 1), 'aside'); assert.equal(hit('melee', 1), 'stagger'); assert.equal(hit('melee', 4), 'down'); people[0].held = null; assert.equal(hit('shot', 2, 1e4), 'down'); assert.equal(a.health, 1, 'somebody died'); people[0].held = null; assert.equal(seen.length, 6); assert.equal(seen[0][0], a); off(); hit('push', 1); assert.equal(seen.length, 6, 'off() does nothing');
    assert.throws(() => hit('bite', 1)); assert.throws(() => actors.on('no', () => 0)); for (const k of KINDS) assert.ok(BANDS[k][0] <= BANDS[k][1]);
    // A listener that throws does not stop the next.
    const err = console.error; let told = 0; console.error = () => told++; let after = 0; const x = actors.on('down', () => { throw Error('test'); }), y = actors.on('down', () => after++); actors.emit('down', a, null); console.error = err; x(); y(); assert.deepEqual([told, after], [1, 1]);
    assert.deepEqual(new Set(actors.nearby(0, 0, 8)), new Set(people.slice(0, 3).map(p => p.actor))); assert.equal(actors.nearby(0, 0, 8), actors.nearby(5, 5, 1), 'a new array each time'); assert.equal(log.length > 0, true);
    const crowd = Array.from({ length: 4000 }, () => man()), many = world(crowd, 9).actors, share = { calm: 0, timid: 0, hostile: 0 }; for (const p of crowd) share[p.actor.attitude] += 1 / 4000; assert.ok(Math.abs(share.calm - 0.55) < 0.04 && Math.abs(share.timid - 0.35) < 0.04 && Math.abs(share.hostile - 0.1) < 0.03, JSON.stringify(share)); void many; return share;
});
await gate('bn4 raycast against steps of 5 mm', () => {
    const R = seeded(3); let hits = 0, off = 0; for (let k = 0; k < 400; k++) {
        const people = Array.from({ length: 6 }, () => man(R() * 12 - 6, R() * 12 - 6, { yaw: R() * 6.28, held: R() < 0.3 ? { state: 'down' } : null, mode: R() < 0.2 ? 'sit' : 'walk' })), { actors } = world(people, k), o = { x: R() * 16 - 8, y: 0.2 + 2 * R(), z: R() * 16 - 8 }, to = people[0], t = { x: to.x - o.x + (R() - 0.5), y: R() * 1.6 - o.y, z: to.z - o.z + (R() - 0.5) }, l = Math.hypot(t.x, t.y, t.z), d = { x: t.x / l, y: t.y / l, z: t.z / l };
        const inside = (p, x, y, z) => p.held ? [-2, -1, 0, 1, 2].some(i => Math.hypot(x - p.x - Math.sin(p.yaw) * 0.38 * i, y - 0.2, z - p.z - Math.cos(p.yaw) * 0.38 * i) < 0.25) : y >= 0 && y <= (p.mode === 'sit' ? 0.76 : 1) * 1.75 && Math.hypot(x - p.x, z - p.z) < 0.3;
        let who = null, at = 20; for (let s = 0; s < 20 && !who; s += 0.005) for (const p of people) if (inside(p, o.x + d.x * s, o.y + d.y * s, o.z + d.z * s)) { who = p; at = s; break; }
        const r = actors.raycast(o, d, 20); if (!who !== !r) { off++; continue; } if (!who) continue; hits++; if (Math.abs(r.distance - at) > 0.02) off++; assert.ok(Math.abs(Math.hypot(r.point.x - o.x, r.point.y - o.y, r.point.z - o.z) - r.distance) < 1e-6);
    }
    assert.ok(hits > 200); assert.ok(off <= 4, off + ' of 400 differ'); return { hits, grazing: off };      // a graze shorter than a step
});
await gate('bn5 the poses', () => { let n = 0; for (const k in POSES) { const p = POSES[k]; assert.equal(p.length, SIZE); assert.ok(p.every(v => Number.isFinite(v) && Math.abs(v) <= 170), k); for (const e of ['kneeL', 'kneeR']) assert.ok(p[SHAPE.indexOf(e)] >= 0, k + ': a knee bends backwards'); if (k !== 'fist') { assert.equal(p.other[SHAPE.indexOf('kneeL')], p[SHAPE.indexOf('kneeR')]); assert.equal(p.other[SHAPE.indexOf('lean')], p[SHAPE.indexOf('lean')]); } n++; } return n; });

// ---- voice.js with a clock of our own: every sound is a second long
const page = {}; globalThis.document = { hidden: false, addEventListener: (n, f) => { page[n] = f; }, removeEventListener() {} }; globalThis.window = { addEventListener: (n, f) => { page[n] = f; }, removeEventListener() {} };
const { createVoice, VOICES, AGAIN } = await import('../../js/world2/people/voice.js');
function sound() {
    const ctx = { state: 'running', currentTime: 0, live: new Set(), log: [], destination: {} }, param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, cancelScheduledValues() {} }), node = o => ({ connect() {}, disconnect() {}, ...o });
    ctx.createGain = () => node({ gain: param() }); ctx.createStereoPanner = () => node({ pan: param() }); ctx.decodeAudioData = async b => ({ duration: b.byteLength / 1000 });
    ctx.createBufferSource = () => { const s = node({ playbackRate: param(), start() { s.until = s.loop ? 1e9 : ctx.currentTime + s.buffer.duration; ctx.live.add(s); ctx.log.push([ctx.currentTime, s]); }, stop() { ctx.live.delete(s); } }); return s; };
    ctx.pass = dt => { ctx.currentTime += dt; for (const s of [...ctx.live]) if (s.until <= ctx.currentTime) { ctx.live.delete(s); s.onended?.(); } }; return ctx;
}
const settle = () => new Promise(r => setTimeout(r, 5)), names = (k, n) => Array.from({ length: n }, (_, i) => k + i + '.mp3');
const LIST = { bed: ['bed0.mp3'], chatter: { m: names('cm', 5), f: names('cf', 5) }, bump: { m: names('bm', 3), f: names('bf', 3) }, scream: { m: names('sm', 3), f: names('sf', 3) }, thud: names('t', 2) };
async function hear({ list = LIST, missing = () => false, busy = () => false } = {}) {
    const asked = []; globalThis.fetch = async u => { const n = String(u).split('/').pop(); asked.push(n); if (n === 'manifest.json') return list ? { ok: true, json: async () => list } : { ok: false, status: 404 }; return missing(n) ? { ok: false, status: 404 } : { ok: true, arrayBuffer: async () => Object.assign(new ArrayBuffer(1000), { n }) }; };
    const ctx = sound(), audio = { ctx }, V = createVoice({ audio, random: seeded(2), busy }), step = (people, dt = 0.05, speed = 0) => { V.update(people, 0, 0, speed, dt); ctx.pass(dt); }; for (let i = 0; i < 40; i++) { V.update([], 0, 0, 0, 0.05); await settle(); if (V.stats.clips || i > 5) break; } for (let i = 0; i < 40 && list; i++) await settle(); return { ctx, V, step, asked, audio };
}
const talker = (x, z, sex = 'm') => ({ ...man(x, z, { sex }), fade: 1, act: 'talk' });
await gate('bn6 voices: at most four, no line twice in 20 s, by sex', async () => {
    const { ctx, V, step } = await hear(), people = Array.from({ length: 30 }, (_, i) => talker(Math.sin(i) * (1 + i % 9), Math.cos(i) * (1 + i % 9), i % 2 ? 'm' : 'f')), last = new Map(); let most = 0, wrong = 0, soon = 9e9, bed = 0; const R = seeded(8), start = ctx.log.length;
    for (let i = 0; i < 6000; i++) { if (i % 3 === 0) { const p = people[Math.floor(R() * 30)], k = ['bump', 'scream', 'chatter'][Math.floor(R() * 3)]; if (V.say(k, p)) { const c = V.stats.last.split(':')[1]; if (c[1] !== p.sex) wrong++; } } step(people); most = Math.max(most, V.voices.filter(v => v.source).length); bed = Math.max(bed, V.stats.bed); }
    const by = new Map(); for (const c of Object.values(V.clips).flatMap(l => Array.isArray(l) ? [] : [...l.m, ...l.f])) by.set(c.buffer, c.name); for (const [t, s] of ctx.log.slice(start)) { const n = by.get(s.buffer); if (!n) continue; if (last.has(n)) soon = Math.min(soon, t - last.get(n)); last.set(n, t); }
    assert.equal(VOICES, 4); assert.ok(most === 4, 'most at once ' + most); assert.equal(wrong, 0); assert.ok(soon >= AGAIN - 1e-6 && AGAIN >= 20, 'again after ' + soon); assert.ok(bed > 0.1); return { most, again: +soon.toFixed(2), lines: V.stats.played, bed };
});
await gate('bn7 voices: silent in the menu, hidden, or with the sound off; left, right and distance', async () => {
    let menu = false; const { ctx, V, step } = await hear({ busy: () => menu }), near = talker(2, 0), far = talker(-30, 0), crowd = Array.from({ length: 20 }, (_, i) => talker(3 + i % 5, i % 4)); const listen = () => V.listen({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1.6, 0, 1] }, position: { x: 0, y: 1.6, z: 0 } }); listen();
    for (let i = 0; i < 40; i++) step(crowd); assert.ok(ctx.live.size > 0, 'no bed'); V.say('scream', near); const a = V.voices.find(v => v.who === near); V.say('bump', far); const b = V.voices.find(v => v.who === far); assert.ok(a.pan.pan.value > 0.3 && b.pan.pan.value < -0.3, 'sides'); assert.ok(a.gain.gain.value > 4 * b.gain.gain.value, 'distance');
    menu = true; step(crowd); assert.equal(ctx.live.size, 0, 'heard in the menu'); assert.equal(V.say('scream', near), false); menu = false; for (let i = 0; i < 40; i++) step(crowd); assert.ok(ctx.live.size > 0, 'silent after the menu');
    document.hidden = true; page.visibilitychange(); assert.equal(ctx.live.size, 0, 'heard while hidden'); step(crowd); assert.equal(ctx.live.size, 0); document.hidden = false; for (let i = 0; i < 40; i++) step(crowd); assert.ok(ctx.live.size > 0);
    ctx.state = 'suspended'; const n = ctx.log.length; for (let i = 0; i < 40; i++) { step(crowd); V.say('scream', near); } assert.equal(ctx.log.length, n, 'starts while the sound is off');
});
await gate('bn8 no manifest, files missing, a broken list, no sound at all', async () => {
    const said = []; for (const k of ['log', 'warn', 'error']) { const f = console[k]; said.push([k, f]); console[k] = (...a) => said.push(a); } const count = said.length, crowd = [talker(1, 0), talker(2, 1, 'f')], rows = {};
    try {
        const none = await hear({ list: null }); for (let i = 0; i < 400; i++) { none.step(crowd); none.V.say('scream', crowd[0]); none.V.thud(crowd[0], 1); } await settle(); rows.none = [none.asked.length, none.ctx.log.length]; assert.deepEqual(rows.none, [1, 0]);
        const part = await hear({ missing: n => n[0] !== 's' }); for (let i = 0; i < 400; i++) { part.step(crowd); part.V.thud(crowd[0], 1); part.V.say('scream', crowd[0]); part.V.say('bump', crowd[1]); } rows.part = part.V.stats.clips; assert.equal(part.V.stats.clips, 6); assert.ok(part.ctx.log.length > 0);
        for (const list of [{}, [], { bed: 4, chatter: { m: 'x' }, bump: null }, { bed: [3, null] }]) { const q = await hear({ list }); for (let i = 0; i < 50; i++) { q.step(crowd); q.V.say('bump', crowd[0]); } assert.equal(q.ctx.log.length, 0); }
        for (const audio of [null, {}, { ctx: null }]) { const V = createVoice({ audio, random: seeded(1) }); for (let i = 0; i < 50; i++) V.update(crowd, 0, 0, 0, 0.05); assert.equal(V.say('bump', crowd[0]), false); V.hush(); }
    } finally { for (const [k, f] of said.slice(0, 3)) console[k] = f; }
    assert.equal(said.length, count, 'says something on the console: ' + JSON.stringify(said.slice(3))); return rows;
});
if (failed) { console.error(failed + ' failed'); process.exit(1); }
