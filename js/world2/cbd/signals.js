// T-032 L3a-3: traffic lights of downtown and the lane and crosswalk graph, as data. Pure functions of the
// street grid (city.js): the same plan and the same time give the same lamp, on every device and in the
// checks. Right-hand traffic. Nobody drives yet: the graph is for the traffic of a later task.
//
// A junction of an avenue (half width 10) and a cross street (7) with three arms or more has lights. Its
// groups are green one after the other: NS, EW, D (the diagonal avenue) and walk, during which every
// vehicle group is red and all crossings are green. So a crossing never conflicts with a car.
import { CBD } from './plan.js';

export const GREEN = { NS: 22, EW: 17, D: 13, walk: 11 }, YELLOW = 3, ALL_RED = 1;   // s
const HALF_DIAGONAL = 60 * Math.SQRT2;
// Least distance of the middle of a crossing from the centre of the junction; where the diagonal cuts the corner
// it moves out until both ends reach the pavement. The stop line is STOP further out.
const AT = { NS: 9.2, EW: 12, D: 28 }, STOP = 2.4;
const SQ = Math.SQRT1_2;

// Arms of grid node (i, j): dir points away from the node, edge = distance at which the arm begins.
export function armsAt(city, i, j) {
    const { V, H, nodeX, nodeZ, n, slanted } = city, out = [], hx = nodeX(i, j), hz = nodeZ(i, j);
    if (V[i][j - 1]) out.push({ arm: 'N', dir: [0, -1], half: V[i][j - 1], edge: hz, group: 'NS', to: [i, j - 1] });
    if (j < n && V[i][j]) out.push({ arm: 'S', dir: [0, 1], half: V[i][j], edge: hz, group: 'NS', to: [i, j + 1] });
    if (H[j][i - 1]) out.push({ arm: 'W', dir: [-1, 0], half: H[j][i - 1], edge: hx, group: 'EW', to: [i - 1, j] });
    if (i < n && H[j][i]) out.push({ arm: 'E', dir: [1, 0], half: H[j][i], edge: hx, group: 'EW', to: [i + 1, j] });
    if (slanted) {
        if (slanted(i, j - 1)) out.push({ arm: 'NE', dir: [SQ, -SQ], half: 11, edge: 20, group: 'D', to: [i + 1, j - 1] });
        if (slanted(i - 1, j)) out.push({ arm: 'SW', dir: [-SQ, SQ], half: 11, edge: 20, group: 'D', to: [i - 1, j + 1] });
    }
    return out;
}
// city: { V, H, nodeX, nodeZ, n, x0, z0, pitch, slanted(i, j): does the diagonal cross that cell, pavedAt }.
export function planSignals(city) {
    const { n, i0 = 0, x0, z0, pitch, nodeX, nodeZ, pavedAt } = city, walkAt = (x, z) => pavedAt(x, z) === CBD.walk, open = (x, z) => pavedAt(x, z) === null, signals = [], crossings = [];
    for (let j = 0; j <= n; j++) for (let i = i0; i <= n; i++) {
        if (nodeX(i, j) !== 10 || nodeZ(i, j) !== 7) continue;
        const arms = armsAt(city, i, j).filter(a => a.half >= 5);
        if (arms.length < 3) continue;
        const x = x0 + i * pitch, z = z0 + j * pitch, id = `s${i}-${j}`, groups = ['NS', 'EW', 'D'].filter(g => arms.some(a => a.group === g)), phases = [];
        let t = 0;
        for (const g of [...groups, 'walk']) { phases.push({ group: g, start: t, green: GREEN[g], yellow: YELLOW }); t += GREEN[g] + YELLOW + ALL_RED; }
        const s = { id, x, z, node: [i, j], cycle: t, offset: ((i * 9 + j * 14) % t + t) % t, groups: [...groups, 'walk'], phases, approaches: [], stopLines: [], crossings: [], poles: [] };
        for (const a of arms) {
            const [dx, dz] = a.dir, right = [dz, -dx], P = (d, o) => [x + dx * d + right[0] * o, z + dz * d + right[1] * o], reach = d => [-1, 1].every(k => [-1.3, 1.3].every(q => walkAt(...P(d + q, k * (a.half + 0.5)))));
            let cross = AT[a.group], paved = true;
            for (let d = cross; !reach(cross); d += 0.8) { cross = d; if (d > AT[a.group] + 26) { cross = AT[a.group]; paved = false; break; } }
            const stop = cross + STOP, line = [...P(stop, 0.4), ...P(stop, a.half - 0.4)], c = { id: `${id}-${a.arm}`, signal: id, group: 'walk', arm: a.arm, a: P(cross, a.half), b: P(cross, -a.half), centre: P(cross, 0), dir: a.dir, half: a.half, width: 3 };
            if (paved) { crossings.push(c); s.crossings.push(c.id); }
            s.stopLines.push(line);
            // The mast stands beyond the junction on the driver's right, or beside the stop line.
            const far = [right[0] - dx, right[1] - dz], near = [right[0] + dx, right[1] + dz], corner = (q, m) => [x + Math.sign(q[0]) * (10 + m), z + Math.sign(q[1]) * (7 + m)];
            const spots = a.group === 'D' ? [P(cross - 1.8, 12.1), P(stop, 12.1), P(stop + 3, 12.1)] : [corner(far, 1.6), corner(near, 1.6), corner(far, 3), corner(near, 3)], free = p => !s.poles.some(q => Math.hypot(q.x - p[0], q.z - p[1]) < 1.2), spot = spots.find(p => walkAt(...p) && free(p)) || spots.find(p => open(...p) && free(p)) || null;
            if (spot) s.poles.push({ x: spot[0], z: spot[1], ry: Math.atan2(dx, dz), group: a.group });
            s.approaches.push({ arm: a.arm, group: a.group, heading: [-dx, -dz], half: a.half, stopLine: line, stop, crossing: paved ? c.id : null, pole: spot });
        }
        signals.push(s);
    }
    return { signals, crossings };
}
// 0 red, 1 yellow, 2 green of one group at a time in seconds. For `walk`, yellow = the lamp blinks: finish crossing.
export function lampAt(s, group, time) {
    const t = ((time + s.offset) % s.cycle + s.cycle) % s.cycle;
    for (let k = 0; k < s.phases.length; k++) { const p = s.phases[k]; if (p.group === group) { const u = t - p.start; return u < 0 || u >= p.green + p.yellow ? 0 : u < p.green ? 2 : 1; } }
    return 0;
}
const NAME = ['red', 'yellow', 'green'];
export function signalState(signals, id, time) {
    const s = signals.find(q => q.id === id);
    return s ? Object.fromEntries(s.groups.map(g => [g, NAME[lampAt(s, g, time)]])) : null;
}

// ---- lane graph: { nodes: [{ id, x, z }], lanes: [{ id, from, to, pts, kind, street, signal, group, yields }], crossings }.
// Lane centres from the middle of the street, inner lane first; the kerb side of the avenues is for parking.
export const LANES = { 11: [2, 5.7], 10: [1.95, 5.45], 7: [2.3], 5: [2.4], 4: [1.9], 3: [1.5] };
export function laneGraph(city) {
    const { cells, V, H, nodeX, nodeZ, roads, signals, crossings } = city, n = V.length - 1, x0 = cells[0].box[0], z0 = cells[0].box[2], pitch = cells[0].box[1] - x0, slanted = (i, j) => { const c = cells[j * n + i]; return i >= 0 && j >= 0 && i < n && j < n && !!(c.diagonal || c.type === 'O'); }, grid = { V, H, nodeX, nodeZ, n, slanted };
    const nodes = [], lanes = [], byId = new Map(), arms = new Map(), lit = new Map(signals.map(s => [s.id, s]));
    const node = (x, z) => { const k = nodes.length; nodes.push({ id: k, x: +x.toFixed(2), z: +z.toFixed(2) }); return k; };
    const lane = (from, to, pts, d) => { const l = { id: lanes.length, from, to, pts, signal: null, group: null, yields: false, ...d }; lanes.push(l); byId.set(l.id, l); return l; };
    const at = i => [nodes[i].x, nodes[i].z];
    // Both directions of a street along a polyline of centre points; ends = clear distance at each end.
    const street = (id, A, B, half) => {
        const out = { A: { in: [], out: [] }, B: { in: [], out: [] } };
        for (const back of [false, true]) {
            const P = back ? A.map((_, k) => A[A.length - 1 - k]) : A;
            for (const o of LANES[half]) {
                const pts = P.map((p, k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * o, p[1] + (b[0] - a[0]) / l * o]; });
                const s = B[back ? 1 : 0], e = B[back ? 0 : 1], trim = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; };
                pts[0] = trim(pts[0], pts[1], s.leave); pts[pts.length - 1] = trim(pts.at(-1), pts.at(-2), e.stop);
                const from = node(...pts[0]), to = node(...pts.at(-1)), l = lane(from, to, pts, { kind: 'street', street: id, half, signal: e.signal || null, group: e.signal ? e.group : null });
                (back ? out.B : out.A).out.push(l); (back ? out.A : out.B).in.push(l);
            }
        }
        return out;
    };
    const key = (i, j) => i * 100 + j, join = (i, j, dir, ends) => { const k = key(i, j); if (!arms.has(k)) arms.set(k, []); arms.get(k).push({ dir, ...ends }); };
    const end = (i, j, a) => { const s = lit.get(`s${i}-${j}`); return s && a.half >= 5 ? { leave: a.edge + 0.5, stop: s.approaches.find(q => q.arm === a.arm).stop + 0.7, signal: s.id, group: a.group } : { leave: a.edge + 0.5, stop: a.edge + 1 }; };
    const point = (i, j) => [x0 + i * pitch, z0 + j * pitch];
    const circle = cells.find(c => c.type === 'O'), ring = [];
    for (let i = city.grow ? -city.grow.columns : 0; i <= n; i++) for (let j = 0; j <= n; j++) for (const a of armsAt(grid, i, j)) {
        const [u, v] = a.to, b = armsAt(grid, u, v).find(q => q.to[0] === i && q.to[1] === j);
        if (a.group === 'D' && circle && (a.arm === 'NE' ? i === circle.i && j === circle.j + 1 : i === circle.i + 1 && j === circle.j)) {
            // Up to the roundabout.
            const p = point(i, j), q = [p[0] + a.dir[0] * (HALF_DIAGONAL - 44), p[1] + a.dir[1] * (HALF_DIAGONAL - 44)], s = street('diagonal', [p, q], [end(i, j, a), { leave: 0.5, stop: 0.5 }], 11);
            join(i, j, a.dir, s.A); ring.push({ angle: Math.atan2(-a.dir[0], -a.dir[1]), in: s.B.in, out: s.B.out });
        } else if (!'NW'.includes(a.arm) && a.arm !== 'SW') { const s = street(a.group === 'D' ? 'diagonal' : a.arm === 'S' ? `x${i}-${j}` : `z${j}-${i}`, [point(i, j), point(u, v)], [end(i, j, a), end(u, v, b)], a.half); join(i, j, a.dir, s.A); join(u, v, b.dir, s.B); }
    }
    for (const r of roads) if (!r.ways) { const [x, z] = r.pts[0], i = Math.round((x - x0) / pitch), j = Math.round((z - z0) / pitch), d = [r.path[3][0] - x, r.path[3][1] - z], l = Math.hypot(...d), e = Math.max(nodeX(i, j), nodeZ(i, j), 4), s = street(r.id, [r.path[0], ...r.path.slice(3)], [{ leave: e + 0.5, stop: e + 1 }, { leave: 0.5, stop: 0.5 }], 4); join(i, j, [d[0] / l, d[1] / l], s.A); arms.set('end ' + r.id, [{ dir: [0, 0], ...s.B }]); }
    if (city.grow) city.grow.lanes(roads, { street, arms, key, x0, z0, pitch, nodeX, nodeZ });

    // ---- ways through a junction: right turns from the kerb lane, left turns from the inner lane (they yield), straight on in lane.
    const bend = (l, m, d) => {
        const p = l.pts.at(-1), q = m.pts[0], a = l.pts.at(-2), b = m.pts[1], u = [p[0] - a[0], p[1] - a[1]], w = [b[0] - q[0], b[1] - q[1]], lu = Math.hypot(...u), lw = Math.hypot(...w), k = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.45, c = [p[0] + u[0] / lu * k, p[1] + u[1] / lu * k], e = [q[0] - w[0] / lw * k, q[1] - w[1] / lw * k];
        const pts = Array.from({ length: 7 }, (_, i) => { const t = i / 6, s = 1 - t; return [0, 1].map(h => s * s * s * p[h] + 3 * s * s * t * c[h] + 3 * s * t * t * e[h] + t * t * t * q[h]); });
        return lane(l.to, m.from, pts, { kind: 'turn', signal: l.signal, group: l.group, ...d });
    };
    for (const list of arms.values()) for (const a of list) for (const b of list) {
        if (a === b) { if (list.length === 1) bend(a.in[0], a.out[0], { way: 'back', yields: true }); continue; }
        const h = [-a.dir[0], -a.dir[1]], cross = h[0] * b.dir[1] - h[1] * b.dir[0], dot = h[0] * b.dir[0] + h[1] * b.dir[1], way = dot > 0.8 ? 'straight' : cross > 0 ? 'right' : 'left', free = !a.in[0].signal;
        if (way === 'straight') a.in.forEach((l, k) => { if (k < b.out.length || k === a.in.length - 1) bend(l, b.out[Math.min(k, b.out.length - 1)], { way, yields: free }); }); else if (way === 'right') bend(a.in.at(-1), b.out.at(-1), { way, yields: free }); else bend(a.in[0], b.out[0], { way, yields: true });
    }
    // A lane that no way uses would be a trap: let it go straight on, or turn right.
    for (const list of arms.values()) for (const a of list) for (const l of a.in) if (!lanes.some(m => m.from === l.to)) { const b = list.find(q => q !== a) || a; bend(l, b.out.at(-1), { way: 'merge', yields: true }); }
    for (const list of arms.values()) for (const a of list) for (const l of a.out) if (!lanes.some(m => m.to === l.from)) { const b = list.find(q => q !== a && q.in.length) || a; bend(b.in.at(-1), l, { way: 'merge', yields: true }); }

    // ---- the roundabout: one ring, counter-clockwise seen from above; who enters yields.
    if (ring.length) {
        const cx = circle.cx, cz = circle.cz, R = 36.5, spots = ring.flatMap(r => [{ a: r.angle - 0.42, exit: r }, { a: r.angle + 0.42, enter: r }]).map(s => ({ ...s, a: (s.a + 4 * Math.PI) % (2 * Math.PI) })).sort((p, q) => p.a - q.a);
        // Angle a: x = sin a, z = cos a; it grows counter-clockwise seen from above.
        const P = a => [cx + R * Math.sin(a), cz + R * Math.cos(a)];
        for (const s of spots) s.node = node(...P(s.a));
        spots.forEach((s, k) => { const t = spots[(k + 1) % spots.length], d = (t.a - s.a + 2 * Math.PI) % (2 * Math.PI), m = Math.max(2, Math.ceil(d / 0.2)); lane(s.node, t.node, Array.from({ length: m + 1 }, (_, q) => P(s.a + d * q / m)), { kind: 'ring', street: 'circus' }); });
        for (const s of spots) { const T = [Math.cos(s.a), -Math.sin(s.a)], p = P(s.a); for (const l of (s.exit ? s.exit.out : s.enter.in)) { const q = s.exit ? l.pts[0] : l.pts.at(-1), c = s.exit ? [p[0] + T[0] * 5, p[1] + T[1] * 5] : [p[0] - T[0] * 5, p[1] - T[1] * 5], pts = Array.from({ length: 6 }, (_, i) => { const t = i / 5, [a, b] = s.exit ? [p, q] : [q, p]; return [0, 1].map(h => (1 - t) ** 2 * a[h] + 2 * t * (1 - t) * c[h] + t * t * b[h]); }); s.exit ? lane(s.node, l.from, pts, { kind: 'turn', way: 'exit' }) : lane(l.to, s.node, pts, { kind: 'turn', way: 'enter', yields: true }); } }
    }
    // ---- the lane through the demo block: in and out by right turns.
    const cut = (l, p) => { const [a, b] = [l.pts[0], l.pts.at(-1)], m = node(...p), rest = lane(m, l.to, [p, b], { kind: 'street', street: l.street, half: l.half, signal: l.signal, group: l.group }); l.pts = [a, p]; l.to = m; l.signal = l.group = null; return { m, rest }; };
    const kerb = (id, dz) => lanes.filter(l => l.kind === 'street' && l.street === id && Math.sign(l.pts.at(-1)[1] - l.pts[0][1]) === dz).sort((p, q) => Math.abs(q.pts[0][0] - Math.round(q.pts[0][0] / 120) * 120) - Math.abs(p.pts[0][0] - Math.round(p.pts[0][0] / 120) * 120))[0], demo = cells.find(c => c.type === 'D');
    if (demo) {
        const z = demo.cz, E = [node(demo.box[0] + 12, z + 1.8), node(demo.box[1] - 12, z + 1.8)], W = [node(demo.box[1] - 12, z - 1.8), node(demo.box[0] + 12, z - 1.8)];
        for (const [p, q] of [E, W]) lane(p, q, [at(p), at(q)], { kind: 'street', street: 'demo-lane', half: 4 });
        for (const [id, dz, into, outOf] of [[`x${demo.i + 1}-${demo.j}`, 1, W[0], E[1]], [`x${demo.i}-${demo.j}`, -1, E[0], W[1]]]) { const l = kerb(id, dz), x = l.pts[0][0], a = cut(l, [x, z - dz * 9]), b = cut(a.rest, [x, z + dz * 9]); lane(a.m, into, [at(a.m), [x, at(into)[1]], at(into)], { kind: 'turn', way: 'right' }); lane(outOf, b.m, [at(outOf), [x, at(outOf)[1]], at(b.m)], { kind: 'turn', way: 'right', yields: true }); }
    }
    // Which lanes a crossing meets.
    const across = (c, l) => { const [ax, az] = c.a, [bx, bz] = c.b; for (let i = 1; i < l.pts.length; i++) { const [px, pz] = l.pts[i - 1], [qx, qz] = l.pts[i], d = (bx - ax) * (qz - pz) - (bz - az) * (qx - px); if (Math.abs(d) < 1e-9) continue; const t = ((px - ax) * (qz - pz) - (pz - az) * (qx - px)) / d, s = ((px - ax) * (bz - az) - (pz - az) * (bx - ax)) / d; if (t >= 0 && t <= 1 && s >= 0 && s <= 1) return true; } return false; };
    const sector = new Map(); for (const l of lanes) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of l.pts) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } sector.set(l, [a, b, c, d]); }
    return { nodes, lanes, crossings: crossings.map(c => ({ ...c, lanes: lanes.filter(l => { const [a, b, d, e] = sector.get(l); return c.centre[0] > a - 12 && c.centre[0] < b + 12 && c.centre[1] > d - 12 && c.centre[1] < e + 12 && across(c, l); }).map(l => l.id) })) };
}
export const WALK = CBD.walk;
