// T-052 stage 2: the beaches of shores.js for the pedestrians (../people/): in the bay city and the cliff town they belong to the
// city's own crowd, along the island they are places of their own. What a place is: ../people/places.js.
import { fit } from './people.js';
import { noise } from './shore.js';
import { ROSTER } from '../people/cast.js';

const ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, ROOM = { umbrella: 0.25, lounger: 0.7, chair: 0.55, towel: 0.8, cooler: 0.35, bag: 0.4 };
export const FULL = { bay: 0.95, resort: 0.7, island: 0.42 };      // how full by day: remote beaches have few people
// place: what the city's own adapter says, or null along the island. list: the beaches that are there.
export function peopled(place, shores, list, kind) {
    const on = (x, z) => { for (const b of list) if (b.S && !b.S.bare && x > b.S.box[0] && x < b.S.box[2] && z > b.S.box[1] && z < b.S.box[3]) { const y = b.S.at(x, z); if (y !== null && b.S.full(b.S.where[1])) { SEEN.y = y; SEEN.s = -b.S.where[0]; SEEN.d = b.S.where[2]; SEEN.a = Math.min(b.first ? b.S.where[1] - b.S.a0 : 99, b.last ? b.S.a1 - b.S.where[1] : 99); return SEEN; } } return null; }, SEEN = { y: 0, s: 0, d: 0, a: 0 };
    const own = !place; if (own) { const B = [1e9, 1e9, -1e9, -1e9]; for (const b of list) { B[0] = Math.min(B[0], b.S.box[0]); B[1] = Math.min(B[1], b.S.box[1]); B[2] = Math.max(B[2], b.S.box[2]); B[3] = Math.max(B[3], b.S.box[3]); } place = { box: B, floorAt: () => null, walkAt: () => false, crossings: [], solids: [], prisms: [], things: [], lamps: [], seats: [], cafes: [], beaches: [], tables: [], base: 0.05, heart: () => 0, dim: 0.6, cast: 'shore' }; for (const b of list) for (const s of b.spots) place.solids.push(s.items); }
    else {       // the city's people and some dressed for the sand (on the streets few of them)
        place.solids = [...place.solids, ...list.flatMap(b => b.spots.map(s => s.items))]; if (ROSTER[place.cast] && !ROSTER[place.cast].Sports_Female_01) ROSTER[place.cast] = { ...ROSTER[place.cast], Sports_Female_01: 6, Sports_Male_01: 6, Sports_Male_04: 2.4, ...(place.cast === 'bay' ? { Male_Adult_01: 2.6, Female_Adult_17: 2.6 } : {}) }; }
    const floor = place.floorAt, walk = place.walkAt, full = FULL[kind];
    place.floorAt = (x, z, y) => { const a = floor(x, z, y), b = shores.floorAt(x, z, y); if (a === null || b === null) return a ?? b; const top = y === undefined || y !== y ? Infinity : y + 0.6; return a <= top && b <= top ? Math.max(a, b) : a <= top ? a : b <= top ? b : Math.min(a, b); };
    // Dry sand, down to where only a long wave wets one's feet; where the city has a floor above the sand (steps, a mole) its own rule holds.
    place.walkAt = (x, z, y) => { const q = on(x, z); if (q && q.d > 0.4) { const a = own ? null : floor(x, z, q.y + 0.6); if (a === null || a < q.y + 0.12) return q.s > 3 && q.y > 0.06; } return walk(x, z, y); };
    const things = own ? [] : (() => { const out = [], o = place.things; for (let i = 0; i < o.length; i += 3) if (!on(o[i], o[i + 1])) out.push(o[i], o[i + 1], o[i + 2]); return out; })(); place.rests = [...place.rests || []];
    for (const b of list) { things.push(...b.things); for (const p of b.items) things.push(p.x, p.z, ROOM[p.k]); for (const g of b.groups) { const spots = g.seats.map(([x, y, z, ry, k, i]) => { const v = noise(x, z, 71), act = k === 'lounger' ? 'lounge' : k === 'chair' ? 'deck' : v < 0.3 ? 'lie' : v < 0.52 ? 'front' : v < 0.8 ? 'lean' : 'hug'; return [x, y + (k === 'towel' ? 0.045 : 0), z, ry + (act === 'front' ? Math.PI : 0), act, b.index * 10000 + i]; }); if (spots.length) place.rests.push(spots); } for (let i = 0; i < b.centres.length; i += 2) place.beaches.push(b.centres[i], b.centres[i + 1], 46); }
    if (kind === 'resort') { const heart = place.heart; place.heart = (x, z) => { const q = on(x, z); return heart(x, z) * (q ? 1 - ss(q.d / 6) : 1); }; }      // small beaches
    place.things = things; place.gone = i => { const b = shores.list[Math.floor(i / 10000)]; return !b.kit?.light || b.kit.light.gone(i % 10000); };
    // The lanes beside a small beach empty with it at night.
    const beside = (x, z) => { let d = 1e9; for (let i = 0; i < place.beaches.length; i += 3) d = Math.min(d, Math.hypot(place.beaches[i] - x, place.beaches[i + 1] - z)); return 0.6 * (1 - ss((d - 40) / 30)); };
    // Beside its beach the city needs most of the draws: one shadow from the sun there (the others keep the soft patch under the feet),
    // and on a tablet that many fewer near bodies (they are drawn as those further off).
    const few = { resort: 16, bay: 12 }[kind]; if (few) place.fewer = (x, z) => { for (const b of list) if (b.S && x > b.S.box[0] - 60 && x < b.S.box[2] + 60 && z > b.S.box[1] - 60 && z < b.S.box[3] + 60) return few; return 0; }; if (kind === 'resort') place.close = [0, 1];      // the same for PHONE_LOW
    if (list[0].strand.beach === 'northWest') { place.spare = [0, 1]; if (own) place.heart = () => -0.2; }      // the most remote beach has the fewest; on PHONE_LOW three cities stand behind it
    place.shore = (x, z) => { const q = on(x, z); return !q && kind === 'resort' ? beside(x, z) : q ? full * ss((q.d + 4) / 8) * ss((q.a + 10) / 30) : 0; };
    place.like = (x, z) => { const q = on(x, z); return !q ? 0 : q.s < 7.5 ? 1 : q.d < 5 ? 0.2 : -0.35; }; place.fit = fit; return place;
}
