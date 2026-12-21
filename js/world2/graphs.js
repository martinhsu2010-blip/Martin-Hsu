// T-032 L2a-3b: lane and sidewalk graphs for L5 traffic, in the T-026B schema
// (tools/world_atlas/GRAPH-SCHEMA.md). Lazy: nothing imports this module at startup;
// world2.graphs() loads it with import() on first use. Pure (Node tests import it).
//
// LANE_GRAPH.lines: one directed line per `dir` lane band of CROSS on every active road
//   {road, cls, offset, dir, path:[[x,z]...] (0.1 m), deck?:true, y?:[...]}; offset is signed along
//   (-tz, tx) of the road tangent; dir +1 follows the source order, dir -1 reverses it.
// LANE_GRAPH.nodes: one per JUNCTIONS entry plus one per other shared road end ("joint")
//   {id, kind, xz, ports:[[line, station]...], connections:[[fromPort, toPort]...]} with
//   port indices into `ports`. Every incoming lane of a leg connects to every outgoing lane
//   of every other leg; a joint of two segments continues lane to lane; a dead end (merge
//   to the old island) turns back so the graph stays strongly connected.
// SIDEWALK_GRAPH.lines: coast, lane and mountain roads only, both sides at half + 1.5,
//   bidirectional {road, cls, offset, path, deck?, y?}; nodes {id, kind, xz, arms:[[port...]...]}.
import { ROADS2, JUNCTIONS, CROSS, DECKS } from './roads.js';

const round = v => Math.round(v * 100) / 100, round1 = v => Math.round(v * 10) / 10;

// Offset a polyline along (-tz, tx) with mitred vertices.
function offsetPath(pts, offset) {
    const n = pts.length, out = [];
    for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
        let k = 1;
        if (i > 0 && i < n - 1) {
            const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], l0 = Math.hypot(x1 - x0, z1 - z0) || 1;
            k = 1 / Math.max(0.5, nx * -(z1 - z0) / l0 + nz * (x1 - x0) / l0);
        }
        out.push([round1(pts[i][0] + offset * k * nx), round1(pts[i][1] + offset * k * nz)]);
    }
    return out;
}
const lengthOf = path => path.reduce((s, p, i) => i ? s + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0, 0);

export function laneBands(cls) {
    const bands = CROSS[cls], half = bands.reduce((s, b) => s + b.w, 0) / 2, out = [];
    let o = -half;
    for (const b of bands) {
        if (b.kind === 'lane') out.push({ offset: o + b.w / 2, dir: b.dir });
        o += b.w;
    }
    return out;
}

export function buildGraphs(roads = ROADS2, junctions = JUNCTIONS, decks = DECKS) {
    const active = roads.filter(r => !r.needsDeck || r.deck);
    const deckIds = new Set(decks.filter(d => d.kind !== 'platform').map(d => d.id));
    // Shared road ends: a JUNCTIONS node where one sits on the end, otherwise a joint.
    const key = ([x, z]) => Math.round(x * 100) + ',' + Math.round(z * 100);
    const nodes = new Map();
    for (const j of junctions) nodes.set(key([j.x, j.z]), { id: j.id, kind: j.kind, xz: [round(j.x), round(j.z)], legs: [] });
    for (const r of active) for (const end of [0, 1]) {
        const p = end ? r.pts.at(-1) : r.pts[0], k = key(p);
        if (!nodes.has(k)) nodes.set(k, { id: r.id + (end ? '>' : '<'), kind: 'joint', xz: [round(p[0]), round(p[1])], legs: [] });
        nodes.get(k).legs.push({ road: r, end });
    }
    const lane = { lines: [], nodes: [] }, walk = { lines: [], nodes: [] };
    const lineOf = new Map(), walkOf = new Map();
    for (const r of active) {
        const deck = deckIds.has(r.id) ? { deck: true } : null;
        const ids = [];
        for (const { offset, dir } of laneBands(r.cls)) {
            let path = offsetPath(r.pts, offset), y = deck ? r.y.map(round) : null;
            if (dir < 0) { path = path.reverse(); if (y) y = [...y].reverse(); }
            ids.push(lane.lines.length);
            lane.lines.push({ road: r.id, cls: r.cls, offset: round(offset), dir, path, ...(deck ? { deck: true, y } : {}) });
        }
        lineOf.set(r.id, ids);
        if (r.cls === 'freeway') continue;
        const w = [];
        for (const sign of [-1, 1]) {
            const offset = sign * (r.half + 1.5);
            w.push(walk.lines.length);
            walk.lines.push({ road: r.id, cls: r.cls, offset: round(offset), path: offsetPath(r.pts, offset), ...(deck ? { deck: true, y: r.y.map(round) } : {}) });
        }
        walkOf.set(r.id, w);
    }
    const station = (lines, i, atEnd) => round(atEnd ? lengthOf(lines[i].path) : 0);
    for (const n of nodes.values()) {
        const ports = [], connections = [], incoming = [], outgoing = [];
        n.legs.forEach(({ road, end }, leg) => {
            for (const i of lineOf.get(road.id)) {
                const line = lane.lines[i];
                // A line arrives at this node if its travel order ends here.
                const arrives = (line.dir > 0) === (end === 1);
                const p = ports.push([i, station(lane.lines, i, arrives)]) - 1;
                (arrives ? incoming : outgoing).push({ p, leg, offset: Math.abs(line.offset) });
            }
        });
        if (n.kind === 'joint' && n.legs.length === 2) {
            // Straight continuation lane to lane (same |offset| rank).
            for (const a of incoming) {
                const b = outgoing.filter(o => o.leg !== a.leg).sort((u, v) => Math.abs(u.offset - a.offset) - Math.abs(v.offset - a.offset))[0];
                if (b) connections.push([a.p, b.p]);
            }
        } else if (n.legs.length === 1) {
            for (const a of incoming) for (const b of outgoing) connections.push([a.p, b.p]);
        } else {
            for (const a of incoming) for (const b of outgoing) if (a.leg !== b.leg) connections.push([a.p, b.p]);
        }
        lane.nodes.push({ id: n.id, kind: n.kind, xz: n.xz, ports, connections });
        const arms = [];
        for (const { road, end } of n.legs) {
            const w = walkOf.get(road.id);
            if (w) arms.push(w.map(i => [i, station(walk.lines, i, end === 1)]));
        }
        if (arms.length) walk.nodes.push({ id: n.id, kind: n.kind, xz: n.xz, arms });
    }
    return { LANE_GRAPH: lane, SIDEWALK_GRAPH: walk };
}
