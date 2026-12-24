// T-037: gates of the ?resort=1 cliff town that need no browser. Usage: node tools/world2/resort_check.mjs
// RS2 no road, town or listed place of World 2 touched, change of the ground over the Cresta grid; RS3 lengths, grades on the
// built surface, connection, straight runs, turning ends; RS4 stairs; RS5 outlines (houses, furniture, trees, cars,
// walls, feet of houses); RS6 boats; RS9 determinism. Every number is printed; exit code 1 if a gate fails.
import { ROADS2, JUNCTIONS } from '../../js/world2/roads.js';
import { bakeTerrain } from '../../js/world2/terrain.js';
import * as L from '../../js/world2/resort/land.js';
import { along } from '../../js/world2/resort/net.js';
import { town, forget, BEACHES } from '../../js/world2/resort/plan.js';
import { colliders } from '../../js/world2/resort/solids.js';
import { HULLS } from '../../js/world2/resort/props.js';
import { Mesh } from '../../js/world2/resort/geo.js';
import { buildGround, TILES } from '../../js/world2/resort/streets.js';
import { sides, prisms, openings } from '../../js/world2/resort/house.js';
import { TRADES } from '../../js/world2/resort/types.js';

const out = [], gate = (id, ok, rows) => { out.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`); for (const [k, v] of Object.entries(rows)) console.log(`   ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`); };
const r1 = v => +v.toFixed(1), r2 = v => +v.toFixed(2), r3 = v => +v.toFixed(3), t = town(), { net, streets, squares } = L;
// The moles are closed to cars by stones.
const drives = streets.filter(s => !['step', 'pier', 'mole'].includes(s.k)), steps = streets.filter(s => s.k === 'step'), sum = a => a.reduce((n, s) => n + s.length, 0);

// ---- RS2
{
    const before = bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }), after = bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }), h0 = before.heightAt; L.dig(after);
    const top = L.withTown(after.heightAt);
    let samples = 0, moved = 0, worst = 0, covered = 0, near = Infinity; const hits = {};
    for (const r of ROADS2) for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az) || 1, w = r.w / 2 || 5;
        for (let s = 0; s < l; s += 2) for (const o of [-1, -0.5, 0, 0.5, 1]) {
            const x = ax + (bx - ax) * s / l - (bz - az) / l * o * w, z = az + (bz - az) * s / l + (bx - ax) / l * o * w; samples++;
            const d = Math.abs(after.heightAt(x, z) - h0(x, z)); if (d > 0.001) { moved++; worst = Math.max(worst, d); hits[r.link] = (hits[r.link] || 0) + 1; }
            const f = L.floorAt(x, z), join = Math.min(Math.hypot(x + 704, z + 1504), Math.hypot(x + 560, z - 1488));
            if (f !== null && join > 24) { covered++; near = Math.min(near, join); hits[r.link + ' under'] = (hits[r.link + ' under'] || 0) + 1; }
        }
    }
    let cresta = 0, at = null, mountain = 0, nodes = 0;
    for (let z = 352; z <= 1404; z += 4) for (let x = -1660; x <= -848; x += 4) { const d = Math.abs(top(x, z) - Math.max(h0(x, z), -1e9)); if (d > cresta) { cresta = d; at = [x, z]; } if (z >= 404) { mountain = Math.max(mountain, Math.abs(after.heightAt(x, z) - h0(x, z))); nodes++; } }
    gate('RS2 roads and features', !moved && !covered && mountain === 0, { roadSamples: samples, movedGround: moved, worstMove: r3(worst), underTheTown: covered, hits, crestaLargestChangeM: r2(cresta), crestaAt: at, crestaFromZ404: `${mountain} m over ${nodes} nodes` });
}
// ---- RS3, RS4
{
    const built = (x, z, y) => L.floorAt(x, z, y), grade = (st, off) => { let worst = 0, at = null; for (let s = 0; s + 8 <= st.length; s += 1) { const p = [s, s + 8].map(q => { const c = along(st, q), l = Math.hypot(c.dx, c.dz) || 1, x = c.x - c.dz / l * off, z = c.z + c.dx / l * off; return [x, z, built(x, z, c.y)]; }), d = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); if (p[0][2] === null || p[1][2] === null) { worst = 9; at = p[0]; } else if (d > 4 && Math.abs(p[1][2] - p[0][2]) / d > worst) { worst = Math.abs(p[1][2] - p[0][2]) / d; at = p[0]; } } return [worst, at]; };
    const worst = {}, off = s => [0, s.half * 0.45, -s.half * 0.45]; let jump = 0;
    for (const s of drives) { const kind = s.n === 'coastN' || s.n === 'coastS' ? 'coast' : s.k; for (const o of off(s)) { const [g, at] = grade(s, o); if (!worst[kind] || g > worst[kind][0]) worst[kind] = [r3(g), s.n, at && at.map(r1)]; } for (let q = 1; q < s.length; q += 0.5) { const a = along(s, q - 0.5), b = along(s, q), u = built(a.x, a.z, a.y), v = built(b.x, b.z, b.y); if (u !== null && v !== null) jump = Math.max(jump, Math.abs(u - v)); } }
    // one component: streets joined where the end or any point of one lies on another at the same height, or on a square
    const nodes = [...streets.map((s, i) => ({ s, i })), ...squares.map((q, k) => ({ q, i: streets.length + k }))], parent = nodes.map((_, i) => i), find = i => parent[i] === i ? i : parent[i] = find(parent[i]), join = (a, b) => { parent[find(a)] = find(b); };
    const touch = (x, z, y, r = 0) => nodes.filter(n => { if (n.q) return Math.hypot(n.q.x - x, n.q.z - z) < n.q.r + r && Math.abs(n.q.y - y) < 1.2; let best = 1e9, by = 0; for (const p of n.s.p) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < best) { best = d; by = p[1]; } } return best < n.s.half + r && Math.abs(by - y) < 1.2; }).map(n => n.i);
    const loose = [], ends = [];
    streets.forEach((s, i) => { for (const e of [0, s.length]) { const c = along(s, e), on = touch(c.x, c.z, c.y, 0.6).filter(j => j !== i); if (s.k === 'pier') on.push(...touch(c.x, c.z, c.y, 2.5).filter(j => j !== i)); on.forEach(j => join(i, j)); const closed = Math.hypot(s.p[0][0] - s.p.at(-1)[0], s.p[0][2] - s.p.at(-1)[2]) < 3; if (!on.length && !closed && s.k !== 'pier') loose.push([s.n || s.k, i, r1(c.x), r1(c.z)]); if (s.k !== 'step' && s.k !== 'pier') ends.push(on.length); } });
    squares.forEach((q, k) => streets.forEach((s, i) => { if (s.p.some(p => Math.hypot(p[0] - q.x, p[2] - q.z) < q.r + s.half - 0.5 && Math.abs(p[1] - q.y) < 1.2)) join(i, streets.length + k); }));
    const roots = new Set(nodes.map(n => find(n.i))), driveRoots = new Set(streets.map((s, i) => s.k === 'step' || s.k === 'pier' ? -1 : find(i)).filter(v => v >= 0)), coastFree = loose.filter(l => /coast/.test(l[0]) || BEACHES.some(b => Math.hypot(b.x - l[2], b.z - l[3]) < b.r));      // the coast road ends on C0 and C24, two stairs on their beach
    // straight runs: longest stretch that stays within 1.2 m of its chord
    const straight = streets.map((s, i) => { if (s.k === 'prom' || s.k === 'mole' || s.k === 'pier' || /coast/.test(s.n || '')) return [0, i]; let best = 0; for (let a = 0; a < s.length; a += 6) { let b = a + 12; for (; b <= s.length; b += 3) { const p = along(s, a), q = along(s, b), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; let bent = 0; for (let m = a; m < b; m += 4) { const c = along(s, m); bent = Math.max(bent, Math.abs((c.x - p.x) * (q.z - p.z) - (c.z - p.z) * (q.x - p.x)) / l); } if (bent > 1.2) break; } best = Math.max(best, Math.min(b, s.length) - 3 - a); } return [r1(best), i, s.n || s.k]; }).sort((a, b) => b[0] - a[0]);
    const km = k => r3(sum(streets.filter(s => s.k === k)) / 1000), inTown = drives.filter(s => !/coast/.test(s.n || '')), limit = { coast: 0.10 };
    const ok = Object.entries(worst).every(([k, w]) => w[0] <= (limit[k] || 0.12)) && roots.size === 1 && loose.length === coastFree.length && sum(inTown) >= 6000 && straight[0][0] <= 80 && jump < 0.35;
    gate('RS3 streets (plan)', ok, { drivableKm: r2(sum(inTown) / 1000), main: km('main'), prom: km('prom'), lane: km('lane'), mole: km('mole'), coastKm: r2(sum(drives.filter(s => /coast/.test(s.n || ''))) / 1000), worstGradeOver8m: worst, worstStepIn50cm: r2(jump), components: roots.size, drivableComponents: driveRoots.size, looseEnds: loose, longestStraight: straight.slice(0, 5), squares: squares.length, withFountain: t.features.filter(f => !f.pool && f.key !== 'pool').length });
    const S = steps.map(s => { let slope = 0; for (let q = 0; q + 4 <= s.length; q++) slope = Math.max(slope, Math.abs(along(s, q + 4).y - along(s, q).y) / 4); return slope; });
    gate('RS4 stairs (plan)', sum(steps) >= 4500 && steps.every(s => s.half * 2 >= 2.99 && s.half * 2 <= 3.41), { lanes: steps.length, km: r2(sum(steps) / 1000), widths: [r2(Math.min(...steps.map(s => s.half * 2))), r2(Math.max(...steps.map(s => s.half * 2)))], steepest: r2(Math.max(...S)), shortest: r1(Math.min(...steps.map(s => s.length))) });
}
// ---- RS5
{
    const bad = {}, add = (k, ...v) => { (bad[k] ||= []).push(v); }, inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    const shrink = (q, m) => { const cx = q.reduce((n, p) => n + p[0], 0) / 4, cz = q.reduce((n, p) => n + p[1], 0) / 4; return q.map(p => { const d = Math.hypot(p[0] - cx, p[1] - cz) || 1; return [p[0] + (cx - p[0]) * m / d, p[1] + (cz - p[1]) * m / d]; }); };
    const cross = (A, B) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const [a, b, c, d] = [A[i], A[(i + 1) % 4], B[j], B[(j + 1) % 4]], o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return true; } return inside(A, ...B[0]) || inside(B, ...A[0]); };
    const H = t.houses, Q = H.map(h => shrink(h.q, 0.12));
    let pairs = 0; for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) if (Math.hypot(H[i].cx - H[j].cx, H[i].cz - H[j].cz) < 34) { pairs++; if (cross(Q[i], Q[j])) add('houseInHouse', i, j, r1(H[i].cx), r1(H[i].cz)); }
    // houses over streets and squares: sampled along the outline and across the floor
    let gap = 0, gapAt = null, bare = 0; const f = [0, 0.25, 0.5, 0.75, 1];
    H.forEach((h, i) => { for (const u of f) for (const v of f) { const a = shrink(h.q, 0.1), x = (a[0][0] * (1 - u) + a[1][0] * u) * (1 - v) + (a[3][0] * (1 - u) + a[2][0] * u) * v, z = (a[0][1] * (1 - u) + a[1][1] * u) * (1 - v) + (a[3][1] * (1 - u) + a[2][1] * u) * v, d = net.depth(x, z); if (d > 0.12) { const y = net.heightAt(x, z); if (y !== null && y < h.top && y > h.foot - 1) add('houseOnStreet', i, r1(x), r1(z), r2(d)); } const g = L.surfaceAt ? L.surfaceAt(x, z) : null; if (g !== null && g !== undefined && Number.isFinite(g)) { const e = h.foot - g; if (e > gap) { gap = e; gapAt = [i, r1(x), r1(z)]; } if (e > 1.5) bare++; } } });
    if (bare) add('footInTheAir', bare, gapAt);
    // furniture, cars and trees: free of houses, landmarks, walls, doors; lanes keep their free width
    const S = colliders(t).spots, marks = []; for (const s of S) for (let k = 0; k < s.kinds.length; k++) if (s.kinds[k] === 'landmark') marks.push(Array.from(s.items.subarray(k * 7, k * 7 + 7)));
    const inMark = (x, y, z, m) => marks.some(a => { const dx = x - a[0], dz = z - a[2], c = Math.cos(a[6]), s = Math.sin(a[6]); return Math.abs(dx * c - dz * s) < a[3] + m && Math.abs(dx * s + dz * c) < a[5] + m && y + 1.2 > a[1] - a[4] && y < a[1] + a[4]; });
    const R = { cafe: 1.0, post: 0.13, pot: 0.2, bench: 0.6, barrel: 0.3, bollard: 0.15, crate: 0.4, scooter: 0.28, parasol: 1.2, sunbed: 0.7, car: 1.0 }, counts = {};
    for (const [k, list] of Object.entries(t.props)) { counts[k] = list.length; if (!R[k]) continue; for (const p of list) { const [x, y, z, ry] = p, pts = k === 'car' ? [[0, 2.2], [0, -2.2], [0.9, 2.2], [-0.9, 2.2], [0.9, -2.2], [-0.9, -2.2], [0, 0]].map(([u, v]) => [x + u * Math.cos(ry) + v * Math.sin(ry), z - u * Math.sin(ry) + v * Math.cos(ry)]) : [[x, z], ...[0, 1, 2, 3].map(q => [x + Math.cos(q * 1.571) * R[k] * 0.7, z + Math.sin(q * 1.571) * R[k] * 0.7])];
        for (const [X, Z] of pts) { if (H[0] && t.houseAt(X, Z)) { add(k + 'InHouse', r1(x), r1(z)); break; } } if (inMark(x, y, z, 0)) add(k + 'InLandmark', r1(x), r1(z));
        const g = L.floorAt(x, z, y + 0.4); if (g === null ? Math.abs(L.withTown(() => -99)(x, z) - y) > 0.6 : Math.abs(g - y) > 0.45) add(k + 'NotOnGround', r1(x), r2(y), r1(z), g === null ? null : r2(g));
        const o = net.owner(x, z); if (o && o.id < streets.length) { const st = streets[o.id], c = along(st, 0); void c; const need = st.k === 'step' ? 1.1 : st.k === 'lane' ? 2.25 : 2.6, mid = st.half - o.d, body = k === 'cafe' ? 0.45 : k === 'parasol' ? 0.1 : k === 'car' ? 0 : R[k]; if (k !== 'bollard' && k !== 'car' && mid - body < need && (st.k === 'step' || st.k === 'lane' || st.k === 'main') && !squares.some(q => Math.hypot(q.x - x, q.z - z) < q.r)) add(k + 'NarrowsStreet', st.k, r1(x), r1(z), r2(mid - body)); } } }
    // The front of every house: no ground of the yard comes out through it, no paving over the foot of a door or window,
    // nothing stands before a door; and no shop has the trade of another one within 16 m.
    const front = h => sides(prisms(h).list[0].ring)[0], paved = (W, s, o) => { const a = W.P(s, 0, o + 0.5); return net.heightAt(a[0], a[2], null, 0.5); }, tris = new Map(), key = (x, z) => Math.floor(x / 4) * 4096 + Math.floor(z / 4);
    for (const b of TILES) { const g = new Mesh(90000); for (const _ of buildGround(g, b, t, 2)) void _; for (let i = 0; i < g.n; i += 3) { const T = [0, 1, 2].map(k => { const v = g.i[i + k] * 3; return [g.pos[v], g.pos[v + 1], g.pos[v + 2]]; }); for (const k of new Set(T.map(p => key(p[0], p[2])))) { if (!tris.has(k)) tris.set(k, []); tris.get(k).push(T); } } }
    let frontOpenings = 0, doors = 0, highestDoorstep = 0; const things = ['cafe', 'pot', 'bench', 'barrel', 'crate', 'scooter', 'car', 'bollard'].flatMap(k => (t.props[k] || []).map(p => [k, p[0], p[2]]));
    for (const h of H) {
        const W = front(h), seen = new Set(); let worst = 0;
        for (let s = 0; s <= W.len; s += 2) for (const o of [-1, 1]) { const p = W.P(s, 0, o); for (const T of tris.get(key(p[0], p[2])) || []) { if (seen.has(T)) continue; seen.add(T); for (let u = 0; u <= 8; u++) for (let w = 0; w <= 8 - u; w++) { const q = [0, 1, 2].map(c => (T[0][c] * u + T[1][c] * w + T[2][c] * (8 - u - w)) / 8), x = q[0] - W.a[0], z = q[2] - W.a[1], a = x * W.r[0] + z * W.r[1], b = x * W.n[0] + z * W.n[1]; if (a > 0.15 && a < W.len - 0.15 && b > 0 && b < 0.5) worst = Math.max(worst, q[1] - (paved(W, a, b) ?? h.base)); } } }
        if (worst > 0.3) add('groundThroughFront', h.id, r2(worst));
        for (const o of openings(h, prisms(h).list[0], W, prisms(h).Y, t.houseAt)) {
            if (o.k !== 0) continue; frontOpenings++; const door = o.kind === 'door' || o.door; let hi = -99, lo = 99; for (let u = -0.45; u <= 0.46; u += 0.15) { const y = paved(W, o.s + u * o.w, 0); if (y !== null) { hi = Math.max(hi, y); lo = Math.min(lo, y); } }
            if (hi - o.y > (door || o.kind === 'arch' ? 0.3 : 0.05)) add('openingUnderPaving', h.id, o.kind, r2(hi - o.y));
            if (door) { doors++; if (lo < 90) highestDoorstep = Math.max(highestDoorstep, o.y - lo); const c = W.P(o.s, 0, 0.6); for (const [k, x, z] of things) { const dx = x - c[0], dz = z - c[2]; if (Math.abs(dx * W.r[0] + dz * W.r[1]) < Math.min(0.6, o.w / 2) + R[k] * 0.7 - 0.1 && Math.abs(dx * W.n[0] + dz * W.n[1]) < 0.5) add(k + 'BeforeDoor', h.id, r1(x), r1(z)); } }
        }
    }
    const shops = H.filter(h => h.shop), mid = h => [(h.q[0][0] + h.q[1][0]) / 2, (h.q[0][1] + h.q[1][1]) / 2]; shops.forEach((h, i) => { for (const o of shops.slice(i + 1)) if (TRADES[h.shop - 1][0] === TRADES[o.shop - 1][0] && Math.hypot(mid(h)[0] - mid(o)[0], mid(h)[1] - mid(o)[1]) < 16) add('sameTradeNear', h.id, o.id); });
    let treeOnStreet = 0; for (const [k, x, y, z, s] of t.trees) { if (t.houseAt(x, z)) add('treeInHouse', k, r1(x), r1(z)); if (inMark(x, y + 1, z, 0.1)) add('treeInLandmark', k, r1(x), r1(z)); const o = net.owner(x, z); if (o && o.id < streets.length && streets[o.id].k !== 'prom' && !squares.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 0.5)) { treeOnStreet++; add('treeOnStreet', k, r1(x), r1(z), streets[o.id].k); } void s; }
    const kinds = {}, zones = {}; for (const h of H) { kinds[h.type] = (kinds[h.type] || 0) + 1; zones[h.zone] = (zones[h.zone] || 0) + 1; }
    const alike = t.alike ?? null, show = Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, [v.length, ...v.slice(0, 4)]]));
    gate('RS5 outlines', !Object.keys(bad).length && Object.keys(kinds).length >= 16, { houses: H.length, types: Object.keys(kinds).length, kinds, zones, comparedPairs: pairs, largestFootGapM: r2(gap), at: gapAt, frontOpenings, doors, highestDoorstepM: r2(highestDoorstep), shops: shops.length, faults: show, props: counts, treeOnStreet, trees: t.trees.length, alike });
}
// ---- RS6
{
    const bad = [], o = {}; let shallow = 99, close = 99, jetties = 0; const piers = streets.filter(s => s.k === 'pier' && !/slip/.test(s.n)), T0 = bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }); L.dig(T0); const bed = T0.heightAt;
    t.boats.forEach(([x, z, ry, k], i) => { const [len, wide] = HULLS[k]; for (const [u, v] of [[0, 0], [0, 0.5], [0, -0.5], [0.5, 0], [-0.5, 0]]) { const X = x + u * wide * Math.cos(ry) + v * len * Math.sin(ry), Z = z - u * wide * Math.sin(ry) + v * len * Math.cos(ry), h = bed(X, Z); shallow = Math.min(shallow, -h); if (h > -0.9 || L.floorAt(X, Z) !== null || t.houseAt(X, Z)) bad.push(['aground', i, r1(X), r1(Z), r2(h)]); }
        for (let j = 0; j < i; j++) { const b = t.boats[j], d = Math.hypot(b[0] - x, b[1] - z), [l2, w2] = HULLS[b[3]]; close = Math.min(close, d); let hit = false; for (let u = -1; u <= 1; u += 0.5) for (let v = -1; v <= 1; v += 0.1) { const X = x + u * wide / 2 * Math.cos(ry) + v * len / 2 * Math.sin(ry) - b[0], Z = z - u * wide / 2 * Math.sin(ry) + v * len / 2 * Math.cos(ry) - b[1], C = Math.cos(b[2]), S = Math.sin(b[2]); if (Math.abs(X * C - Z * S) < w2 / 2 + 0.2 && Math.abs(X * S + Z * C) < l2 / 2 + 0.2) hit = true; } if (hit) bad.push(['boats touch', i, j, r2(d)]); }
        let best = null; for (const p of piers) for (let s = 0; s <= p.length; s += 1) { const c = along(p, s), d = Math.hypot(c.x - x, c.z - z); if (!best || d < best[0]) best = [d, c]; } if (best[0] < 7.5) { jetties++; const c = best[1], a = Math.abs(Math.sin(ry - Math.atan2(c.dx, c.dz))); o[a < 0.35 ? 'along' : a > 0.93 ? 'across' : 'askew'] = (o[a < 0.35 ? 'along' : a > 0.93 ? 'across' : 'askew'] || 0) + 1; } });
    const N = streets.find(s => s.n === 'moleN'), S = streets.find(s => s.n === 'moleS'), e = [N, S].map(s => along(s, s.length)), mouth = Math.hypot(e[0].x - e[1].x, e[0].z - e[1].z), blocked = t.boats.filter(([x, z]) => Math.hypot(x - (e[0].x + e[1].x) / 2, z - (e[0].z + e[1].z) / 2) < 22).length;
    gate('RS6 boats (plan)', !bad.length && mouth > 40 && !blocked && jetties >= 12 && o.along === jetties, { boats: t.boats.length, atJetties: jetties, turned: o, leastDepthM: r2(shallow), closestPairM: r2(close), mouthM: r1(mouth), boatsInMouth: blocked, faults: bad.slice(0, 6), bad: bad.length });
}
// ---- RS9 determinism
{
    const hash = v => { const s = JSON.stringify(v, (k, x) => x instanceof Float32Array ? Array.from(x) : typeof x === 'function' ? undefined : x); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16) + ' ' + s.length; };
    const pick = q => ({ houses: q.houses.map(h => [h.type, h.q, h.top, h.foot, h.wall, h.seed]), walls: q.walls, props: q.props, trees: q.trees, boats: q.boats, spans: q.spans, features: q.features }), a = hash(pick(t)) + ' ' + hash(colliders(t)); forget(); const b = town(), c = hash(pick(b)) + ' ' + hash(colliders(b));
    gate('RS9 determinism', a === c, { first: a, second: c });
}
console.log(`${out.filter(Boolean).length}/${out.length} gates passed`);
process.exit(out.every(Boolean) ? 0 : 1);
