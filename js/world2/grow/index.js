// T-050 stage 1: the Foundry Quarter, what ../cbd takes from here when ?grow=1 is on: which cells there are and what they
// hold, the drive through the park, more texture layers, the forms of its buildings and structures. ../cbd/city.js calls
// these functions while it plans the grid; without the flag it gets null and plans what it always did.
import { PIECES } from '../cbd/pieces.js';
import { SOLID } from '../cbd/solids.js';
import { CBD, rect } from '../cbd/plan.js';
import './works.js';
import { block, fit, entranceOf, name, lay, yards } from './plan.js';
import * as bowl from './stadium.js';
import * as places from './places.js';
import { layers } from './paint.js';

Object.assign(PIECES, bowl.PARTS, places.PARTS);
Object.assign(SOLID, bowl.SOLIDS, places.SOLIDS);
// The blocks of the grid, columns -2 and -1 (new) and 0 and 1 (what was open country at the edge of downtown); rows 2 to 8.
const PLAN = { 2: 'WWWW', 3: 'WWW', 4: 'YYW', 5: 'YYW', 6: 'WW', 7: 'WK', 8: 'WWW' };
// How many cottages stood in a cell that is built anew.
const WAS = { '0,2': 10, '1,2': 10, '0,3': 9, '0,4': 9, '0,5': 8, '0,8': 0 };
// Houses that the wider streets take from the neighbours: the numbers of all others stay.
const FEWER = { '1,3': 2, '1,5': 1 };
const LIST = []; for (let j = 2; j < 9; j++) for (let i = -2; i < 0; i++) if (PLAN[j][i + 2] !== 'Y') LIST.push([i, j, PLAN[j][i + 2]]);
LIST.push([-2, 4, 'Y']); for (let j = 2; j < 9; j++) LIST.push([-3, j, 'G']);
const FIRST = 100, INDEX = new Map(LIST.map(([i, j], k) => [i + ',' + j, FIRST + k])); for (const k of ['-1,4', '-2,5', '-1,5']) INDEX.set(k, INDEX.get('-2,4'));
const SOUTHWEST = [[-600, 200], [-660, 220], [-720, 224], [-790, 216], [-840, 200]];
const near = (x, z, P) => { let d = Infinity; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, e] = P[i], u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - t * u, z - b - t * v)); } return d; };

export const grow = {
    columns: 2, count: LIST.length, reach: 330, layers, fit, entranceOf,
    type: (i, j) => i < -2 || i > 1 ? null : PLAN[j]?.[i + 2] ?? null,
    was: (i, j) => WAS[i + ',' + j] ?? null,
    fewer: (i, j) => FEWER[i + ',' + j] || 0,
    cell: (i, j) => i < 0 ? INDEX.get(i + ',' + j) : 0,
    at: (cells, i, j) => cells[INDEX.get(i + ',' + j)],
    keep: (x, z, m) => x > -1172 && x < -1080 && z > -652 && z < 214 || near(x, z, SOUTHWEST) < m + 6,
    block(c, rnd) { c.rnd = rnd; c.lay = lay; return block(c, rnd); },
    name(c) { if (c.type !== 'W') return; name(c); yards(c, c.rnd); for (const e of c.extras) if (e.kind === 'stack') e.far = places.stack; c.rnd = null; },
    *cells({ first, X0, Z0, P, V, H, raised, ground, random }) {
        if (first !== FIRST) throw Error('grow: cells moved');
        for (const [i, j, type] of LIST) {
            const id = INDEX.get(i + ',' + j), x = X0 + i * P, z = Z0 + j * P, w = type === 'Y' ? 2 : 1, rnd = random(id), c = { i, j, id, type, ring: { W: 'works', K: 'market', Y: 'stadium', G: 'grove' }[type], cx: x + w * P / 2, cz: z + w * P / 2, box: [x, x + w * P, z, z + w * P], raised: raised(i, j), slab: null, outlines: [], decks: [], buildings: [], entrances: [], extras: [], court: null, yards: [], lawns: [], passages: [], drives: [], paths: [], fixed: [], rise: null, tracks: [], diagonal: false, radius: 3, ownIndex: 1000 + id * 16 };
            if (type === 'G') { c.box[0] = -1165; c.box[1] = -1090; c.cx = -1127; c.raised = false; places.park(c, rnd, ground, CBD.walk); yield c; continue; }
            c.slab = [x + V[i][j], x + w * P - V[i + w][j], z + H[j][i], z + w * P - H[j + w][i]]; c.outlines = [rect(...c.slab)];
            if (type === 'W') c.buildings = this.block(c, rnd); else if (type === 'K') { places.market(c); c.lay = places.layMarket; } else { bowl.plan(c); c.lay = bowl.lay; }
            yield c;
        }
    },
    // The dead end to the west goes; the road in the south-west ends at the corner of the new grid.
    roads(roads) { roads.splice(roads.findIndex(r => r.id === 'west'), 1); const r = roads.find(q => q.id === 'south-west'); r.pts = SOUTHWEST; r.ways = [[2, 9], [0, 9]]; places.parkRoads(roads); },
    // Lanes of roads that end in a junction of the grid on both sides.
    lanes(roads, { street, arms, key, nodeX, nodeZ }) {
        for (const r of roads) if (r.ways?.length) {
            const P = r.path, e = r.ways.map(([i, j]) => { const d = Math.max(nodeX(i, j), nodeZ(i, j), 4); return { leave: d + 0.5, stop: d + 1 }; }), s = street(r.id, [P[0], ...P.slice(4, -4), P.at(-1)], e, 4);
            for (const [q, a, b, side] of [[0, P[0], P[4], s.A], [1, P.at(-1), P.at(-5), s.B]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = key(...r.ways[q]); if (!arms.has(k)) arms.set(k, []); arms.get(k).push({ dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], ...side }); }
        }
    },
    map: (() => { const m = bowl.onMap(); return { buildings: [...m.boxes, [-900, -10, 0, 54, 18]], green: [m.green, [-1127, -220, 0, 836, 74]] }; })()
};
