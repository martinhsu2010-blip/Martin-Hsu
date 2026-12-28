// T-050 stage 2 (?uptown=1): streams the uptown quarter with the code of the old town (../oldtown/index.js), planned and
// built in a worker of its own. land.js holds what World 2 needs before.
import { installOld } from '../oldtown/index.js';
import { HILL } from './map.js';
import { STREETS, ROADS, OUT, MINSTER, EDGE, SPAWN, BOX, along, walk, setBasins, floorAt, waterAt } from './land.js';

// The plants of ./plants.js: radius, capacity. Their colours: vines by the parcel, flowers by the bed.
const VINES = [[1, 1, 0.92], [0.84, 0.98, 0.8], [1, 0.94, 0.62], [1, 0.8, 0.6]], shade = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return 0.86 + 0.2 * (s - Math.floor(s)); };
const quarter = {
    leaves: true, pools: { vine: [74, 620, 0], cypress: [150, 110, 0], shrub: [62, 420, 0] },
    // One mesh for all that is far. The detail begins closer the farther one stands outside: from the old town or downtown the
    // quarter is a view, a few draws; the empty foot of the mountain (sector 0) has some only for who is on it.
    whole: true, detail: (id, out, R) => id === 0 ? 60 - out : Math.min(R, 240) - 4 * out, still: 70,
    tint(id, e, a, o) { const v = shade(e[0], e[1]), h = id === 'vine' ? VINES[e[5]] : VINES[0]; for (let k = 0; k < 3; k++) a[o + k] = v * (id === 'vine' ? h[k] : 1); },
    name: 'uptown', centre: [-735, 760], spawn: SPAWN, heads: [], setBasins, open: () => new Worker(new URL(HILL ? './worker.js?hill' : './worker.js', import.meta.url), { type: 'module' }),
    // The files of the old town can serve one town on a thread: without a worker there are only the land and its floor.
    jobs: () => Promise.reject(Error('the uptown quarter needs a module worker')), plan: () => undefined,
    map: plan => ({ blocks: plan.blocks, streets: [...STREETS, ...ROADS, ...OUT].map(s => [s.line, s.h, s.loop]), greens: [[MINSTER.x, MINSTER.z, 17]] }),
    away: (x, z) => Math.hypot(Math.max(BOX[0] - x, 0, x - EDGE.east), Math.max(BOX[2] - z, 0, z - EDGE.south))
};
export function installUptown(options) {
    const town = installOld({ ...options, town: quarter });
    return Object.assign(town, { box: [BOX[0], BOX[2], EDGE.east, EDGE.south], floorAt, waterAt, get lanes() { return lanes(); } });
}

// ---- the streets as lanes for traffic, in the form of ../cbd/signals.js: { nodes: [{ id, x, z }], lanes: [{ id, from, to,
// pts, kind, street }] }. One lane each way; a node wherever streets meet, and where they go on into the old town and downtown.
let graph = null;
export function lanes() {
    if (graph) return graph;
    const all = [...STREETS, ...ROADS, ...OUT], nodes = [], out = [], at = new Map(all.map(s => [s, []]));
    const node = (x, z) => { let n = nodes.find(p => Math.hypot(p.x - x, p.z - z) < 4); if (!n) nodes.push(n = { id: 'u' + nodes.length, x, z }); return n; };
    const mark = (s, q, n) => { const l = at.get(s); if (!l.some(e => e.n === n && Math.abs(e.q - q) < 12)) l.push({ q, n }); };
    for (const s of all) if (!s.loop) for (const e of [0, 1]) { const p = e ? s.line.at(-1) : s.line[0], n = node(...p); mark(s, e ? s.length : 0, n); for (const o of all) if (o !== s) { const [q, d] = along(o, ...p); if (d < 6) mark(o, q, n); } }
    // Crossings in the middle of both streets.
    for (const s of all) for (const o of all) if (o !== s) s.line.forEach((p, i) => { const [q, d] = along(o, ...p); if (d < 2) { const n = node(...p); mark(s, s.s[i], n); mark(o, q, n); } });
    for (const s of all) {
        const l = at.get(s).sort((a, b) => a.q - b.q); if (s.loop) l.push({ q: l[0].q + s.length, n: l[0].n });
        for (let i = 1; i < l.length; i++) for (const d of s.loop ? [-1] : [1, -1]) {
            const a = l[i - 1], b = l[i], n = Math.max(1, Math.ceil((b.q - a.q) / 8)), off = s.loop ? 0 : s.h / 2, pts = Array.from({ length: n + 1 }, (_, k) => { const [x, z, nx, nz] = walk(s, (a.q + (b.q - a.q) * k / n) % (s.length + 1e-9)); return [x + nx * off * d, z + nz * off * d]; }); if (d < 0) pts.reverse();
            out.push({ id: `${s.id}:${i}:${d}`, from: (d > 0 ? a : b).n.id, to: (d > 0 ? b : a).n.id, pts, kind: 'street', street: s.id });
        }
    }
    return graph = { nodes, lanes: out };
}
