// T-032 L3-1: the TD1 layout rules for any town (generalized from the L3-0 TD1 gate), used by
// tools/world2/town_check.mjs (TE1, every town) and tools/world2/town_place.mjs (offset search).
// Geometry is independent of js/world2/town.js: own distances, footprint corners and road index.
// checkTown(plan, def, env) -> { errors: [...], info }; env = roadEnv(...) plus `others`, the
// polygons of the towns placed before (townPolys of their plans or stored maps).

export const RULES = {
    full: { buildings: [70, 90], shops: 12, church: 'church' },
    village: { buildings: [30, 45], shops: 6, church: 'chapel' },
    hamlet: { buildings: [12, 28], shops: 3, church: 'chapel' },
    grade: 0.08, clear: 3, gap: 2, slope: 0.08, water: 12, freeway: 110, townGap: 3
};

export const segd = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l)) : 0; return Math.hypot(x - a - t * dx, z - b - t * dz); };
// Footprint corners from (x, z, ry, w, d): local x -> (cos ry, -sin ry), local z -> (sin ry, cos ry).
export const cornersOf = b => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => [
    b.x + a * b.w / 2 * Math.cos(b.ry) + c * b.d / 2 * Math.sin(b.ry), b.z - a * b.w / 2 * Math.sin(b.ry) + c * b.d / 2 * Math.cos(b.ry)]);
export const ring = (pts, step) => { const out = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
        for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; };
export const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
// Distance between two convex polygons (0 when they overlap).
export const polyDist = (P, Q) => {
    if (P.some(([x, z]) => inPoly(x, z, Q)) || Q.some(([x, z]) => inPoly(x, z, P))) return 0;
    const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let i = 0; i < P.length; i++) for (let j = 0; j < Q.length; j++) {
        const a = P[i], b = P[(i + 1) % P.length], c = Q[j], d = Q[(j + 1) % Q.length];
        if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return 0;
    }
    let d = Infinity;
    for (const [A, B] of [[P, Q], [Q, P]]) for (const [x, z] of A) for (let i = 0; i < B.length; i++) d = Math.min(d, segd(x, z, ...B[i], ...B[(i + 1) % B.length]));
    return d;
};
// [ax, az, bx, bz, half, walk] or a plan street -> its paved rectangle (road + sidewalks).
export const streetPoly = s => { const a = s.a || [s[0], s[1]], b = s.b || [s[2], s[3]], w = s.a ? s.half + s.walk : s[4] + (s.walk ?? 2.5);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    return [[a[0] - uz * w, a[1] + ux * w], [b[0] - uz * w, b[1] + ux * w], [b[0] + uz * w, b[1] - ux * w], [a[0] + uz * w, a[1] - ux * w]]; };
const disc = (x, z, r, n = 12) => Array.from({ length: n }, (_, k) => [x + r * Math.cos(k * 2 * Math.PI / n), z + r * Math.sin(k * 2 * Math.PI / n)]);

// The polygons a town occupies (streets with sidewalks, bulbs, the green, footprints), from a plan.
export function townPolys(plan) {
    const out = plan.streets.map(streetPoly);
    for (const s of plan.streets) s.bulb.forEach((b, e) => { if (b) out.push(disc(...(e ? s.b : s.a), plan.bulbR)); });
    const g = plan.green;
    out.push(cornersOf({ x: g.x, z: g.z, ry: g.ry, w: g.d, d: g.w }));
    for (const b of plan.buildings) out.push(cornersOf(b));
    return out;
}

// Road index: every built road segment on a 32 m grid (edge distances exact within 32 m).
export function roadEnv(roads, H, waterAt) {
    const cell = 32, grid = new Map(), live = roads.filter(r => !(r.needsDeck && !r.deck));
    const freeways = [];
    for (const r of live) for (let i = 1; i < r.pts.length; i++) {
        const [a, b] = r.pts[i - 1], [c, d] = r.pts[i], s = [a, b, c, d, r.half, r];
        if (r.cls === 'freeway') freeways.push(s);
        const m = r.half + cell;
        for (let u = Math.floor((Math.min(a, c) - m) / cell); u <= Math.floor((Math.max(a, c) + m) / cell); u++)
            for (let v = Math.floor((Math.min(b, d) - m) / cell); v <= Math.floor((Math.max(b, d) + m) / cell); v++) {
                const key = u * 8192 + v;
                if (!grid.has(key)) grid.set(key, []);
                grid.get(key).push(s);
            }
    }
    // Nearest road edge within 32 m (Infinity beyond): { d, r }.
    const edgeAt = (x, z, skip) => {
        let d = Infinity, road = null;
        for (const s of grid.get(Math.floor(x / cell) * 8192 + Math.floor(z / cell)) || []) {
            if (skip && skip(s[5])) continue;
            const e = segd(x, z, s[0], s[1], s[2], s[3]) - s[4];
            if (e < d) { d = e; road = s[5]; }
        }
        return { d, r: road };
    };
    const freewayAt = (x, z) => { let d = Infinity; for (const s of freeways) d = Math.min(d, segd(x, z, s[0], s[1], s[2], s[3]) - s[4]); return d; };
    const edgeOf = (x, z, r) => { let d = Infinity; for (let i = 1; i < r.pts.length; i++) d = Math.min(d, segd(x, z, ...r.pts[i - 1], ...r.pts[i])); return d - r.half; };
    return { roads: live, H, waterAt, edgeAt, freewayAt, edgeOf };
}

// All rules; with fast = true it returns at the first error (the offset search).
export function checkTown(plan, def, env, fast = false) {
    const { H, waterAt, edgeAt, freewayAt, edgeOf, others = [] } = env, R = RULES, tpl = R[def.template || 'full'];
    const errors = [], fail = m => { errors.push(m); if (fast) throw errors; };
    const info = { buildings: plan.counts.buildings, shops: plan.counts.shops };
    const solid = plan.buildings;
    try {
        // Counts by template (plus the specials the definition asks for).
        const kinds = k => solid.filter(b => b.kind === k).length;
        if (plan.counts.buildings < tpl.buildings[0] || plan.counts.buildings > tpl.buildings[1]) fail('buildings ' + plan.counts.buildings);
        if (kinds('shop') !== tpl.shops) fail('shops ' + kinds('shop'));
        if (kinds(tpl.church) !== 1 || kinds(tpl.church === 'church' ? 'chapel' : 'church') !== 0) fail(tpl.church + ' ' + kinds(tpl.church));
        if (kinds('tower') !== 1) fail('tower ' + kinds('tower'));
        if (kinds('market') !== (def.market === false ? 0 : 1)) fail('market ' + kinds('market'));
        if (!plan.green) fail('green');
        if (def.special === 'airport' && kinds('hangar') !== 2) fail('hangars ' + kinds('hangar'));
        if (def.special === 'farm' && (kinds('barn') < 2 || kinds('silo') < 1)) fail('barns ' + kinds('barn') + ' silos ' + kinds('silo'));
        if (def.special === 'chalet' && !solid.some(b => b.w === 9 && b.h === 9.6)) fail('chalets');
        Object.assign(info, { church: kinds('church'), chapel: kinds('chapel'), market: kinds('market'), hangars: kinds('hangar'), barns: kinds('barn'), silos: kinds('silo') });
        // Ends: joined to a lane road (within 3 m of its edge) or closed by a bulb.
        const joints = [];
        for (const s of plan.streets) for (const e of [0, 1]) {
            const p = e ? s.b : s.a;
            if (s.bulb[e]) { if (s.join[e]) fail(s.id + ' bulb and join'); continue; }
            const r = env.roads.find(r => r.id === s.join[e]);
            if (!r || r.cls !== 'lane') { fail(s.id + ' end ' + e + ' neither joined nor bulb'); continue; }
            if (edgeOf(...p, r) > 3) fail(s.id + ' joint ' + edgeOf(...p, r).toFixed(2) + ' m from the lane edge');
            joints.push({ s, e, r });
        }
        // Connectivity: streets meet (polygons touch), joints reach lane roads.
        const n = plan.streets.length, adj = plan.streets.map(() => new Set()), polys = plan.streets.map(streetPoly);
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (polyDist(polys[i], polys[j]) < 0.5) { adj[i].add(j); adj[j].add(i); }
        const seen = new Set(joints.map(j => plan.streets.indexOf(j.s))), queue = [...seen];
        if (!queue.length) fail('no street joins a lane road');
        while (queue.length) for (const j of adj[queue.pop()]) if (!seen.has(j)) { seen.add(j); queue.push(j); }
        if (seen.size !== n) fail('streets not in one component with the lane roads');
        // Grades and clearances along every street (4 m stations; a joint is exempt within w + 8 m of its end).
        let grade = 0, minClear = Infinity;
        for (const s of plan.streets) {
            const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), w = s.half + s.walk;
            for (let t = 0; t <= L; t += 4) {
                const x = s.a[0] + (s.b[0] - s.a[0]) * t / L, z = s.a[1] + (s.b[1] - s.a[1]) * t / L;
                if (t + 4 <= L) grade = Math.max(grade, Math.abs(H(s.a[0] + (s.b[0] - s.a[0]) * (t + 4) / L, s.a[1] + (s.b[1] - s.a[1]) * (t + 4) / L) - H(x, z)) / 4);
                const skip = r => (s.join[0] === r.id && t < w + 8) || (s.join[1] === r.id && t > L - w - 8);
                const { d, r } = edgeAt(x, z, skip);
                minClear = Math.min(minClear, d - w);
                if (d - w < R.clear) fail(`${s.id} at ${t} m is ${(d - w).toFixed(2)} m from ${r.id}`);
            }
        }
        if (grade > R.grade) fail('street grade ' + grade.toFixed(4));
        // Lots: dry 12 m from water, slope <= 8 %, 3 m from streets, bulbs and every road edge, 2 m apart, 110 m from freeways.
        let minGap = Infinity, maxSlope = 0, minStreet = Infinity, minRoad = Infinity, minFreeway = Infinity;
        const bulbs = plan.streets.flatMap(s => s.bulb.map((b, e) => b && (e ? s.b : s.a)).filter(Boolean));
        const corners = solid.map(cornersOf);
        solid.forEach((b, i) => {
            const P = corners[i], per = ring(P, 1);
            for (const [x, z] of [[b.x, b.z], ...per.filter((_, k) => k % 3 === 0)]) for (let k = 0; k < 9; k++) {
                const Rw = k ? R.water : 0;
                if (waterAt(x + Rw * Math.cos(k * Math.PI / 4), z + Rw * Math.sin(k * Math.PI / 4))) { fail(b.kind + ' ' + i + ' within 12 m of water'); return; }
            }
            const hs = P.map(p => H(...p)), slope = (Math.max(...hs) - Math.min(...hs)) / Math.hypot(b.w, b.d);
            maxSlope = Math.max(maxSlope, slope);
            if (slope > R.slope) fail(b.kind + ' ' + i + ' slope ' + slope.toFixed(4));
            for (const s of polys) { const d = polyDist(P, s); minStreet = Math.min(minStreet, d); if (d < R.clear - 1e-6) fail(b.kind + ' ' + i + ' ' + d.toFixed(2) + ' m from a street'); }
            for (const p of bulbs) for (const [x, z] of per) if (Math.hypot(x - p[0], z - p[1]) < plan.bulbR + R.clear - 1e-6) { fail(b.kind + ' ' + i + ' bulb'); break; }
            for (const [x, z] of per) { const { d, r } = edgeAt(x, z); minRoad = Math.min(minRoad, d); if (d < R.clear) { fail(b.kind + ' ' + i + ' ' + d.toFixed(2) + ' m from ' + r.id); break; } }
            // The 110 m freeway keep-out binds the templated (L3-1) towns; L3-0 Capeside held it at its
            // node only (its plan is unchanged): its minimum is reported (info.freeway), not gated.
            for (const [x, z] of P) { const d = freewayAt(x, z); minFreeway = Math.min(minFreeway, d); if (def.template && d < R.freeway) { fail(b.kind + ' ' + i + ' ' + d.toFixed(1) + ' m from a freeway'); break; } }
            for (let j = i + 1; j < solid.length; j++) {
                const o = solid[j];
                if ((b.kind === 'church' || b.kind === 'chapel') && o.kind === 'tower' || b.kind === 'tower' && (o.kind === 'church' || o.kind === 'chapel')) continue;
                if (Math.hypot(b.x - o.x, b.z - o.z) > (Math.hypot(b.w, b.d) + Math.hypot(o.w, o.d)) / 2 + 3) continue;
                const d = polyDist(P, corners[j]);
                minGap = Math.min(minGap, d);
                if (d < R.gap - 1e-6) fail(`${b.kind} ${i} and ${o.kind} ${j} ${d.toFixed(2)} m apart`);
            }
        });
        // Other towns: nothing of this town within 3 m of their streets, green or footprints.
        let minTown = Infinity;
        if (others.length) {
            const mine = townPolys(plan), c = mine.map(P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length,
                Math.max(...P.map(p => Math.hypot(p[0] - P.reduce((s, q) => s + q[0], 0) / P.length, p[1] - P.reduce((s, q) => s + q[1], 0) / P.length)))]);
            for (const o of others) for (const Q of o.polys) {
                const qx = Q.reduce((s, p) => s + p[0], 0) / Q.length, qz = Q.reduce((s, p) => s + p[1], 0) / Q.length;
                const qr = Math.max(...Q.map(p => Math.hypot(p[0] - qx, p[1] - qz)));
                mine.forEach((P, k) => {
                    if (Math.hypot(c[k][0] - qx, c[k][1] - qz) > c[k][2] + qr + 40) return;
                    const d = polyDist(P, Q);
                    minTown = Math.min(minTown, d);
                    if (d < R.townGap) fail('overlaps ' + o.id + ' (' + d.toFixed(2) + ' m)');
                });
            }
        }
        Object.assign(info, { maxGrade: +grade.toFixed(4), streetRoadClear: +minClear.toFixed(2), lotStreetClear: +minStreet.toFixed(2),
            lotRoadClear: +minRoad.toFixed(2), lotGap: +minGap.toFixed(2), lotSlope: +maxSlope.toFixed(4), freeway: +minFreeway.toFixed(1),
            otherTown: minTown === Infinity ? null : +minTown.toFixed(1), joints: joints.length, bulbs: bulbs.length });
    } catch (e) {
        if (e !== errors) throw e;
    }
    return { errors, info };
}
