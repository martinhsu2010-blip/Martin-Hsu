// T-055 (?bodies=1): puts the solid pedestrians together. index.js makes one of these for each city and calls
//   touch()   when the player on foot meets somebody        before()  each frame before the crowd moves: the cars
//   after()   when it has moved: who takes fright, sound, dust        bent()   while the skeletons are written
// actor.js what one can do to a person; react.js what they do then; fall.js how that looks; contact.js who touches whom; voice.js sound.
import { createActors } from './actor.js';
import { createContact } from './contact.js';
import { random as seeded } from './crowd.js';
import { bent } from './fall.js';
import { createReact } from './react.js';
import { createVoice as makeVoice } from './voice.js';

export const FILES = ['bodies', 'actor', 'contact', 'fall', 'react', 'voice'];
const hyp = (x, z) => Math.sqrt(x * x + z * z), SIGHT = 12, PUFFS = 24;

// The menu is the dialog of index.html, in the old and in the new interface.
export const createVoice = ({ audio }) => makeVoice({ audio, random: seeded(7), busy: () => !!document.getElementById('quick-actions')?.open });

// A few soft grey-brown clouds, one draw while there are any.
export function createDust(T) {
    const S = 32, a = new Uint8Array(S * S * 4).fill(255); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = Math.max(0, 1 - hyp(i - 15.5, j - 15.5) / 15.5); a[(j * S + i) * 4 + 3] = 255 * k * k * k; }
    const map = new T.DataTexture(a, S, S, T.RGBAFormat); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
    const g = new T.BufferGeometry(), at = new Float32Array(PUFFS * 3).fill(-1e4), tint = new Float32Array(PUFFS * 4), V = new Float32Array(PUFFS * 4); g.setAttribute('position', new T.BufferAttribute(at, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(tint, 4).setUsage(T.DynamicDrawUsage));
    const mesh = new T.Points(g, new T.PointsMaterial({ map, size: 1.5, vertexColors: true, transparent: true, depthWrite: false })); mesh.name = 'W2 people dust'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; mesh.visible = false; mesh.renderOrder = 2; let next = 0;
    return {
        mesh, puff(x, y, z, n, vx, vz) { for (let k = 0; k < n; k++) { const i = next++ % PUFFS, b = k / n * 6.28 + next; at[i * 3] = x + 0.25 * Math.sin(b); at[i * 3 + 1] = y + 0.12; at[i * 3 + 2] = z + 0.25 * Math.cos(b); V[i * 4] = 0.7 * Math.sin(b) + vx * 0.25; V[i * 4 + 1] = 0.35 + 0.25 * (k % 3) / 2; V[i * 4 + 2] = 0.7 * Math.cos(b) + vz * 0.25; V[i * 4 + 3] = 0.8; } mesh.visible = true; },
        update(dt, night) {
            if (!mesh.visible) return; let on = false; const l = 1 - 0.8 * night, k = Math.exp(-3 * dt);
            for (let i = 0; i < PUFFS; i++) { const t = V[i * 4 + 3]; if (t <= 0) continue; const left = Math.max(0, t - dt); V[i * 4 + 3] = left; if (left) on = true; else at[i * 3 + 1] = -1e4; for (let c = 0; c < 3; c++) { if (left) at[i * 3 + c] += V[i * 4 + c] * dt; V[i * 4 + c] *= k; } tint[i * 4] = 0.62 * l; tint[i * 4 + 1] = 0.57 * l; tint[i * 4 + 2] = 0.5 * l; tint[i * 4 + 3] = 0.4 * left / 0.8; }
            g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; mesh.visible = on;
        }
    };
}

export function createBodies({ crowd, nav, place, clips, dust, voice, vehicles, audio, waterAt, most, seed }) {
    const people = crowd.people, random = seeded(seed + 55), actors = createActors({ people, random }), wet = waterAt ? (x, z, y) => (waterAt(x, z)?.level ?? -1e9) > y - 0.02 : null;
    const react = createReact({ crowd, nav, place, clips, actors, random, most, wet }), stats = { ms: 0, frames: 0, total: 0 }; actors.use(react);
    const contact = createContact({ actors, vehicles, scare: react.scare, knock(p, car, speed) { const d = hyp(p.x - crowd.me.x, p.z - crowd.me.z); audio?.tone?.(62 + 3 * Math.min(20, speed), 0.13, 'square', 0.05 * Math.min(1, speed / 8) / (1 + d / 30)); } });      // the car's body: the game's own sound, as in a crash
    const alarms = Array.from({ length: 4 }, () => ({ on: false, x: 0, z: 0, run: 0, source: null })); let turn = 0, spent = 0;
    // Everybody new gets an actor on their first frame.
    function adopt() { for (let i = 0; i < people.length; i++) if (!people[i].actor) actors.adopt(people[i]); }
    actors.on('hit', (a, e) => {
        const p = a.person, hard = e.result === 'down' || e.result === 'thrown'; if (e.kind === 'vehicle' && e.result !== 'aside') voice.say('scream', p); else voice.say('bump', p); if (e.kind === 'vehicle' && hard) dust.puff(p.x, p.y + 0.3, p.z, 4, 0, 0);
        if (hard) { const l = alarms[turn++ % alarms.length]; l.on = true; l.x = p.x; l.z = p.z; l.source = e.source; l.run = e.result === 'thrown' ? 0.9 : e.kind === 'vehicle' ? 0.45 : 0.12; }
    });
    actors.on('down', (a, e) => { const p = a.person, h = p.held; dust.puff(p.x, p.y, p.z, e.thrown ? 7 : 4, h?.vx || 0, h?.vz || 0); voice.thud(p, e.thrown ? 1 : 0.6); });
    actors.on('flee', a => { if (random() < (a.attitude === 'timid' ? 0.6 : 0.2)) voice.say('scream', a.person, 0.8); });
    return {
        actors, react, contact, stats,
        touch(p, speed, nx, nz) { if (!p.actor) adopt(); contact.touch(p, crowd.me, speed, nx, nz); },
        before(x, z, me, dt, leap) { const t = performance.now(); adopt(); contact.cars(x, z, leap ? 0 : dt); spent = performance.now() - t; },
        after(x, z, speed, night, dt) {
            const t = performance.now(); react.update(dt); for (const l of alarms) if (l.on) { l.on = false; for (const a of actors.nearby(l.x, l.z, SIGHT)) react.scare(a.person, l.source, l.run); l.source = null; }
            dust.update(dt, night); voice.update(people, x, z, speed, dt); spent += performance.now() - t; stats.ms = spent; stats.total += spent; stats.frames++;
        },
        bent(data, at, p) { bent(data, at, p, react.ground); },
        close() { dust.mesh.visible = false; voice.hush(); }
    };
}
