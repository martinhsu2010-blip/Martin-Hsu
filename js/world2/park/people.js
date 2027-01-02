// T-060 stage C: the park as a place for the people of ../people/: where one may walk, how full it is, benches, tables, lamps, crossings (folk.js worked them out in
// the worker), with the plans of visitors.js, the riders and what everybody carries. index.js makes one when the park is loaded and frees it with the park.
import { BOX, PLAZAS, LAKES, clamp, offWater, off, onAsphalt } from './plan.js';
import { groundAt, floorAt } from './land.js';
import { createClear, zoneMap, walkable, crossings } from './folk.js';
import { createVisitors, full, DRAW } from './visitors.js';
import { createSeats, createRiders } from './riders.js';
import { createCarry } from './carry.js';
import { offRoute } from './parade.js';
import { lin } from '../people/cast.js';
const hyp = Math.hypot, SOLID = 7, ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// folk: of folk.js; solids: of solids.js; state(): { clock, hour, hidden, held, burst }, asked each frame.
export function createFolk({ folk, solids, motion, slides = [], clock, hour, hidden = () => -1, held = () => null, burst = () => 99, wants = () => false, scream = null }) {
    const zone = zoneMap(folk.zones), pad = zoneMap(folk.pads), seats = createSeats(motion, slides), visitors = createVisitors({ folk, clear: createClear(solids), motion, clock, hour, seats, offRoute, held, wants });
    seats.guard = s => { const h = hidden(); return h >= 0 && s.hide === h; };
    const boxes = new Float32Array(solids.length); for (let k = 0; k < solids.length; k += SOLID) { boxes.set(solids.subarray(k, k + SOLID), k); boxes[k + 1] = solids[k + 1] + solids[k + 4] / 2; boxes[k + 4] = solids[k + 4] / 2; }
    const M = motion.M, train = motion.byId.train, clearOf = c => () => { for (let b = train.from; b < train.from + train.count; b++) if (hyp(M[b * 12 + 3] - c.x, M[b * 12 + 11] - c.z) < 62) return false; return true; }, cross = folk.cross.map(c => ({ ...c, go: c.kind === 'rail' ? clearOf(c) : null })); for (const c of cross) if (!c.go) delete c.go;
    // Where it is busy: squares and the lines of the rides; the woods between them less.
    const places = PLAZAS.map(p => [p.x, p.z, p.r]), near = (x, z) => { let k = 0.55; for (const [a, b, r] of places) k = Math.max(k, 0.55 + 0.45 * ss((r + 45 - hyp(x - a, z - b)) / 45)); return k; };
    const place = {
        id: 'park', box: [BOX[0], BOX[1], BOX[2], BOX[3]], floorAt: (x, z, y) => floorAt(x, z, y), walkAt: (x, z) => walkable(x, z, zone, pad), route: (x, z) => PLAZAS.some(p => hyp(x - p.x, z - p.z) < p.r) ? 'square' : off(x, z, 'path') > 0.5 ? onAsphalt(x, z) < 0 && z < 1364 ? 'lane' : 'park' : 'promenade', busy: (x, z) => clamp(full(hour()) * near(x, z), 0.05, 1),
        seats: folk.seats, tables: folk.tables, cafes: folk.cafes, lamps: folk.lamps, rests: [], beaches: [], prisms: [], things: [], solids: [boxes], crossings: cross, base: 0.16, glow: null, cast: 'park', lean: true, spare: [1, 2], gone: () => false,
        like: visitors.like, made: visitors.made, step(dt, n) { since += dt; visitors.bursting = burst() < 7; man(); visitors.step(dt, n); }, clear: () => visitors.clear(), fit: visitors.fit, shape: visitors.shape, begin, end, drawn: null
    }; void offWater; void LAKES; void groundAt;
    let riders = null, carry = null, kit = null, time = 0, since = 0, M0 = null;      // since: of the world's time since the last picture; two pictures of one moment are the same
    const sum = { draws: 0, triangles: 0 };
    // The rides near by have their riders before one sees them.
    const man = () => { const C = visitors.near(); if (C && C.bodies.size > 4) for (const o of seats.rides) if (!o.filled && hyp(o.r.x - C.me.x, o.r.z - C.me.z) < o.r.r + 260) { seats.fill(o, C.bodies, share(o.id)); return; } };
    // At the door of the city: its crowd is there, its bodies come one by one.
    function begin(o) { visitors.begin(o); M0 = o; kit = o.kit; if (!o.T) return; riders = createRiders(o.T, { seats, far: kit.far, clips: o.clips, bodies: o.crowd.bodies, profile: o.profile, lin }); carry = createCarry(o.T, o.profile); kit.group.add(riders.group, carry.mesh); }
    function end() { visitors.end(); if (riders) { kit.group.remove(riders.group); riders.dispose(); } if (carry) { kit.group.remove(carry.mesh); carry.dispose(); } seats.empty(); riders = carry = kit = M0 = null; }
    const share = id => { const q = DRAW[id] || [0.6, 0.4], h = hour(); return 0.3 + 0.75 * full(h) * (h > 19 || h < 5 ? q[1] : q[0]); };
    place.drawn = (shown, renderer, camera, planes, night) => { if (!riders) return null; const dt = Math.min(since, 0.5); since = 0; time += dt; sum.draws = sum.triangles = 0; const h = hidden(), a = riders.draw(camera.position, planes, night, dt, clock(), h), b = carry.draw(shown, night, time); sum.draws = a.draws + b.draws; sum.triangles = a.triangles + b.triangles; if (a.scream > 0 && scream) scream(a.scream, a.up); return sum; };
    // The line of a ride as the player joins it (ride.js). null: nobody stands there yet, he gets on at once.
    const ways = new Map(); for (const l of visitors.lines) if (l.ride !== 'train') ways.set(l.ride, { l, join: (x, z) => visitors.joinLine(l, x, z), step: dt => visitors.stepLine(dt), leave: () => visitors.leaveLine() });
    const lineOf = id => { const w = ways.get(id); return w && w.l.open ? w : null; };
    return { place, visitors, seats, lineOf, get riders() { return riders; }, get carry() { return carry; }, get on() { return !!M0; } };
}
void crossings;
