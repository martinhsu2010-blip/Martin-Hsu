// T-055: what one can do to a person, whoever does it. The collisions of today (contact.js) use only this file, and so shall the
// fights of later tasks: between pedestrians, with the player, with weapons. How a person moves in a state is react.js.
//
// Each person of the crowd (crowd.js) has `p.actor`, an Actor:
//   person     the entry of the crowd: x, y (soles), z, yaw, sex, body
//   health     100 .. 1. Nobody dies yet: hit() stops at 1.
//   state      'walk' 'idle' 'sit'                   what the crowd does with them
//              'stagger' 'down' 'flee' 'angry'       what react.js does with them
//              'fight' 'dead'                        reserved: nothing sets them yet. A later task adds its step to react.STEPS and calls react.enter().
//   attitude   'calm' 'timid' 'hostile': timid people run and scream sooner, hostile ones stay and shout
//   hit({ source, kind, point, impulse, damage }) -> what came of it: 'aside' 'stagger' 'down' 'thrown', or null (already lying, or still busy with the last push)
//              source   who or what did it: anything with x and z (vx, vz if it moves). People look at it, shout at it, run from it.
//              kind     'push' (somebody walks or runs into them), 'vehicle', 'melee', 'shot'
//              point    { x, y, z } where it struck. With a slow vehicle they step to the side of the line of travel away from it.
//              impulse  { x, z } in N s, level; divided by MASS it is the speed the person gets. BANDS says from which speed on they fall.
//              damage   taken from health
//              The object, its point and its impulse may be used again by the caller. `source` itself is kept while they look at it or run from it.
//
// createActors() gives
//   nearby(x, z, r)               the actors within r metres; ONE array that the next call fills again
//   raycast(origin, dir, max)     the first person on a ray: { actor, distance, point }, one object used again, or null. dir has length 1.
//                                 Walls are not asked: compare `distance` with that of the wall.
//   on(event, f) -> off()         'hit'  (actor, { kind, result, source, speed })     every hit that had a result; the state is the new one
//                                 'down' (actor, { source, thrown })                  the body meets the ground
//                                 'flee' (actor, { source })                          somebody starts to run
//                                 The second argument is used again as well. A listener that throws does not stop the others.
export const MASS = 70, HEALTH = 100;
export const STATES = ['walk', 'idle', 'sit', 'stagger', 'down', 'flee', 'angry', 'fight', 'dead'], KINDS = ['push', 'vehicle', 'melee', 'shot'];
// Speed given to the person, m/s, from which on they fall, and from which on they are thrown.
export const BANDS = { push: [5.6, Infinity], vehicle: [8 / 3.6, 25 / 3.6], melee: [3.2, Infinity], shot: [1.5, Infinity] };
const MODES = { walk: 'walk', stand: 'idle', sit: 'sit' }, MOODS = [['calm', 0.55], ['timid', 0.35], ['hostile', 0.1]];

export function createActors({ people, random }) {
    let react = null; const lists = { hit: [], down: [], flee: [] }, found = [], ray = { actor: null, distance: 0, point: { x: 0, y: 0, z: 0 } };
    const told = { kind: '', result: '', source: null, speed: 0, thrown: false };

    class Actor {
        constructor(person) { this.person = person; this.health = HEALTH; this.homeX = this.homeZ = NaN; let r = random(); this.attitude = 'calm'; for (const [name, share] of MOODS) if ((r -= share) < 0) { this.attitude = name; break; } }
        get state() { const h = this.person.held; return h ? h.state : MODES[this.person.mode]; }
        hit(h) {
            const band = BANDS[h.kind]; if (!band) throw Error('actor.hit: no kind ' + h.kind);
            const v = Math.sqrt(h.impulse.x ** 2 + h.impulse.z ** 2) / MASS, want = v >= band[1] ? 'thrown' : v >= band[0] ? 'down' : h.kind === 'vehicle' ? 'aside' : 'stagger', result = react.struck(this.person, want, h, v);
            if (result) this.health = Math.max(1, this.health - Math.max(0, h.damage || 0));
            return result;
        }
    }

    function on(event, f) { const l = lists[event]; if (!l) throw Error('actors.on: no event ' + event); l.push(f); return () => { const i = l.indexOf(f); if (i >= 0) l.splice(i, 1); }; }
    function emit(event, actor, source, kind = '', result = '', speed = 0, thrown = false) {
        told.source = source; told.kind = kind; told.result = result; told.speed = speed; told.thrown = thrown;
        for (const f of lists[event]) try { f(actor, told); } catch (e) { console.error('actors', event, e); }
        told.source = null;
    }
    function nearby(x, z, r) { found.length = 0; for (let i = 0; i < people.length; i++) { const p = people[i]; if (p.actor && (p.x - x) ** 2 + (p.z - z) ** 2 <= r * r) found.push(p.actor); } return found; }
    // Somebody upright is a post of 0.3 m, a lying one five balls along the ground.
    function raycast(o, d, max = 100) {
        let best = max, who = null; const a = d.x * d.x + d.z * d.z;
        for (const p of people) {
            if (!p.actor) continue; const x = o.x - p.x, z = o.z - p.z, near = -(x * d.x + z * d.z); if (near < -1.3 || near > best + 1.3 || x * x + z * z - near * near / (a || 1) > 1.7) continue;
            if (p.held?.state === 'down') { const s = Math.sin(p.yaw), c = Math.cos(p.yaw); for (let k = -2; k < 3; k++) { const t = ball(x - s * 0.38 * k, o.y - p.y - 0.2, z - c * 0.38 * k, d, 0.25); if (t >= 0 && t < best) { best = t; who = p; } } continue; }
            const top = (p.held || p.mode !== 'sit' ? 1 : 0.76) * p.body.height, b = x * d.x + z * d.z, q = b * b - a * (x * x + z * z - 0.09); let t = q >= 0 && a > 1e-9 ? Math.max(0, (-b - Math.sqrt(q)) / a) : 0; const inside = x * x + z * z <= 0.09; if (!inside && (q < 0 || a <= 1e-9 || (-b + Math.sqrt(q)) < 0)) continue; if (inside) t = 0;
            // Through the top or the foot of the post, from above or from below.
            let y = o.y + d.y * t - p.y; if (y > top || y < 0) { if (Math.abs(d.y) < 1e-9) continue; t = ((y > top ? top : 0) - (o.y - p.y)) / d.y; if (t < 0 || (x + d.x * t) ** 2 + (z + d.z * t) ** 2 > 0.09) continue; }
            if (t < best) { best = t; who = p; }
        }
        if (!who) return null; ray.actor = who.actor; ray.distance = best; ray.point.x = o.x + d.x * best; ray.point.y = o.y + d.y * best; ray.point.z = o.z + d.z * best; return ray;
    }
    const ball = (x, y, z, d, r) => { const b = x * d.x + y * d.y + z * d.z, q = b * b - (x * x + y * y + z * z - r * r); return q < 0 ? -1 : Math.max(-b - Math.sqrt(q), -b + Math.sqrt(q) >= 0 ? 0 : -1); };
    return { on, emit, nearby, raycast, adopt(p) { return p.actor = new Actor(p); }, use(r) { react = r; } };
}
