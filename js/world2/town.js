// T-032 L3-0 (D-353): small-town renderer for World 2, shared by every town.
// planSteps/planTown: pure and deterministic (Node tests import them).
// Kit: one 512 x 512 facade atlas (day rows on top, lit-window rows below), one
// InstancedMesh per archetype, one merged street mesh with the lane-road material.
// installTown: builds near the player in <= 4 ms slices, streams one static box per
// building, and disposes everything away from the town. Not js/city or js/kit (D-353).
// index.js imports this module only when the player first comes near a town.

// Archetypes: w along the street (front), d deep, h to the top (collider height).
// Local frame: +z faces the street, the floor is at y = 0, a SKIRT m foundation below.
export const ARCH = [
    { id: 'shopA', kind: 'shop', w: 11, d: 13, h: 7.6 },
    { id: 'shopB', kind: 'shop', w: 10, d: 12, h: 7.9 },
    { id: 'houseA', kind: 'house', w: 9, d: 10, h: 6.0 },
    { id: 'houseB', kind: 'house', w: 10, d: 10, h: 5.6 },
    { id: 'houseC', kind: 'house', w: 8, d: 10, h: 8.6 },
    { id: 'houseD', kind: 'house', w: 11, d: 9, h: 8.0 },
    { id: 'church', kind: 'church', w: 12, d: 24, h: 12.5 },
    { id: 'tower', kind: 'tower', w: 5.5, d: 5.5, h: 24 },
    { id: 'market', kind: 'market', w: 30, d: 12, h: 5.8 },
    { id: 'shed', kind: 'shed', w: 5, d: 6, h: 3.4 },
    { id: 'tree', kind: 'prop' },
    { id: 'bench', kind: 'prop' },
    { id: 'boat', kind: 'prop' },
    { id: 'fence', kind: 'prop' },
    // T-032 L3-1: shared special archetypes (same atlas, <= 100 triangles each).
    { id: 'barn', kind: 'barn', w: 12, d: 16, h: 8.4 },
    { id: 'silo', kind: 'silo', w: 4.4, d: 4.4, h: 11.2 },
    { id: 'hangar', kind: 'hangar', w: 30, d: 24, h: 9 },
    { id: 'chalet', kind: 'house', w: 9, d: 9, h: 9.6 }
];
const A = Object.fromEntries(ARCH.map((a, i) => [a.id, i]));
export const SKIRT = 2;
export const TOWN = { load: 450, unload: 650, reach: 90, hysteresis: 10, maxBodies: 60, sliceMs: 4, clear: 3, grade: 0.08, station: 4 };

function rng(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Rotated rectangle: centre, unit axis u (along), half extents along u and v = (-uz, ux).
function rect(x, z, ux, uz, hw, hd) { return { x, z, ux, uz, hw, hd }; }
export function corners(r) {
    const vx = -r.uz, vz = r.ux, out = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        out.push([r.x + a * r.hw * r.ux + b * r.hd * vx, r.z + a * r.hw * r.uz + b * r.hd * vz]);
    return out;
}
// Separating-axis overlap of two rectangles, each grown by g (square corners: conservative).
export function overlap(p, q, g = 0) {
    for (const r of [p, q]) for (const [ax, az] of [[r.ux, r.uz], [-r.uz, r.ux]]) {
        const ext = s => s.hw * Math.abs(s.ux * ax + s.uz * az) + s.hd * Math.abs(-s.uz * ax + s.ux * az);
        if (Math.abs((q.x - p.x) * ax + (q.z - p.z) * az) >= ext(p) + ext(q) + 2 * g) return false;
    }
    return true;
}
export function perimeter(r, step = 1) {
    const c = corners(r), out = [];
    for (let i = 0; i < 4; i++) {
        const a = c[i], b = c[(i + 1) % 4], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
        for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    return out;
}
function segDist(x, z, a, b, c, d) {
    const dx = c - a, dz = d - b, l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l)) : 0;
    return Math.hypot(x - a - t * dx, z - b - t * dz);
}
// Building footprint as a rect (the planner's and the tests' frame).
export const footprint = b => rect(b.x, b.z, Math.cos(b.ry), -Math.sin(b.ry), b.w / 2, b.d / 2);

// The plan, as a generator that yields between lots (installTown slices it); planTown runs it.
// T-032 L3-1 templates: def.max caps the buildings (village), def.church 'chapel' scales the church
// and its tower by 0.7, def.market false drops the market, def.special adds the shared archetypes
// ('farm' barns + silos on the parallel streets' outer lots, 'airport' two hangars on the market
// lot, 'chalet' chalets among the houses, 'river' sheds behind the houses backing onto water).
// Capeside (none of these fields) plans exactly as in L3-0.
// T-032 L3-2: def.parallel.side 1 / -1 keeps only the north / south parallel street (hamlet; the
// cross streets then stop def.cross.reach beyond the main street on the other side), def.yaw turns
// the town frame by that many degrees about the node (offset included).
export function* planSteps(def, { roads, heightAt, waterAt }) {
    const rnd = rng(def.seed), [nx, nz] = def.node;
    const max = def.max || Infinity, special = def.special || null, chapel = def.church === 'chapel' ? 0.7 : 1;
    // Road segments near the town on a 32 m grid; queries are exact for d < 16 m beyond a road edge.
    const grid = new Map(), cell = 32, pad = 16;
    for (let k = 0; k < roads.length; k++) {
        const r = roads[k];
        if (k % 16 === 15) yield;
        if (r.needsDeck && !r.deck) continue;
        for (let i = 1; i < r.pts.length; i++) {
            const [a, b] = r.pts[i - 1], [c, d] = r.pts[i];
            if (segDist(nx, nz, a, b, c, d) > 700) continue;
            const s = [a, b, c, d, r.half, r.cls, k], m = r.half + pad;
            for (let u = Math.floor((Math.min(a, c) - m) / cell); u <= Math.floor((Math.max(a, c) + m) / cell); u++)
                for (let v = Math.floor((Math.min(b, d) - m) / cell); v <= Math.floor((Math.max(b, d) + m) / cell); v++) {
                    const key = u * 8192 + v;
                    if (!grid.has(key)) grid.set(key, []);
                    grid.get(key).push(s);
                }
        }
    }
    // T-032 L3-1 (templated towns only): no footprint corner within 110 m of a freeway edge.
    const freeways = [];
    if (def.template) for (const r of roads) if (r.cls === 'freeway' && !(r.needsDeck && !r.deck))
        for (let i = 1; i < r.pts.length; i++) if (segDist(nx, nz, ...r.pts[i - 1], ...r.pts[i]) < 1300) freeways.push([...r.pts[i - 1], ...r.pts[i], r.half]);
    const nearFreeway = (x, z) => freeways.some(s => segDist(x, z, s[0], s[1], s[2], s[3]) - s[4] < 110.5);
    const roadAt = (x, z) => {
        let best = Infinity, seg = null;
        for (const s of grid.get(Math.floor(x / cell) * 8192 + Math.floor(z / cell)) || []) {
            const d = segDist(x, z, s[0], s[1], s[2], s[3]) - s[4];
            if (d < best) { best = d; seg = s; }
        }
        return { d: best, seg };
    };
    // Main direction: the incident lane road pointing closest to def.centre (30 m chord).
    // T-032 L3-1: def.axis k > 0 takes the k-th best incident lane instead (town_place.mjs, when no
    // offset fits along the best one).
    const toC = [def.centre[0] - nx, def.centre[1] - nz], lc = Math.hypot(...toC), axes = [];
    let u = null, bestDot = -2;
    for (const r of roads) {
        const at0 = Math.hypot(r.pts[0][0] - nx, r.pts[0][1] - nz) < 1, at1 = Math.hypot(r.pts.at(-1)[0] - nx, r.pts.at(-1)[1] - nz) < 1;
        if (r.cls !== 'lane' || !at0 && !at1) continue;
        const p = at0 ? r.pts : [...r.pts].reverse();
        let i = 1;
        while (i < p.length - 1 && Math.hypot(p[i][0] - nx, p[i][1] - nz) < 30) i++;
        const dx = p[i][0] - nx, dz = p[i][1] - nz, l = Math.hypot(dx, dz), dot = (dx * toC[0] + dz * toC[1]) / (l * lc);
        if (dot > bestDot) { bestDot = dot; u = [dx / l, dz / l]; }
        axes.push([dot, axes.length, [dx / l, dz / l]]);
    }
    if (def.axis) u = axes.sort((p, q) => q[0] - p[0] || p[1] - q[1])[def.axis][2];
    if (def.yaw) { const t = def.yaw * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); u = [u[0] * c - u[1] * s, u[0] * s + u[1] * c]; }
    const [ux, uz] = u, vx = -uz, vz = ux;
    const ox = nx + def.offset[0] * ux + def.offset[1] * vx, oz = nz + def.offset[0] * uz + def.offset[1] * vz;
    const W = (a, b) => [ox + a * ux + b * vx, oz + a * uz + b * vz];
    // Streets in the local frame; then each open end joins a lane road ahead or gets a bulb.
    const M = def.main, P = def.parallel, X = def.cross, streets = [];
    const add = (id, a0, b0, a1, b1, s, open = [true, true]) =>
        streets.push({ id, a: W(a0, b0), b: W(a1, b1), half: s.half, walk: s.walk, bulb: [false, false], join: [null, null], open });
    add('main', -M.length / 2, 0, M.length / 2, 0, M, [true, false]);
    const north = P.side !== -1, south = P.side !== 1;
    if (north) add('north', -P.length / 2, P.gap, P.length / 2, P.gap, P);
    if (south) add('south', -P.length / 2, -P.gap, P.length / 2, -P.gap, P);
    const reach = P.gap + X.reach;
    for (let k = 0; k < X.count; k++) {
        const a = (k - (X.count - 1) / 2) * X.spacing;
        add('cross' + k, a, south ? -reach : -X.reach, a, north ? reach : X.reach, X);
    }
    for (const s of streets) for (const e of [0, 1]) {
        const end = e ? s.b : s.a, other = e ? s.a : s.b, L = Math.hypot(end[0] - other[0], end[1] - other[1]);
        const dx = (end[0] - other[0]) / L, dz = (end[1] - other[1]) / L;
        let joined = null;
        if (s.open[e]) for (let t = 0; t <= def.join; t += 0.5) {
            const r = roadAt(end[0] + dx * t, end[1] + dz * t);
            if (r.d > 0) continue;
            if (r.seg[5] === 'lane') joined = { t, id: roads[r.seg[6]].id };
            break;
        }
        if (joined) {
            const p = [end[0] + dx * joined.t, end[1] + dz * joined.t];
            if (e) s.b = p; else s.a = p;
            s.join[e] = joined.id;
        } else s.bulb[e] = true;
    }
    const total = s => s.half + s.walk;
    const streetRects = streets.map(s => {
        const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
        return rect((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, (s.b[0] - s.a[0]) / L, (s.b[1] - s.a[1]) / L, L / 2, total(s));
    });
    const bulbs = [];
    streets.forEach(s => s.bulb.forEach((b, e) => { if (b) bulbs.push([...(e ? s.b : s.a), def.bulb]); }));
    yield;
    // A footprint fits: 2 m from other footprints, 3 m from streets, bulbs and every road edge,
    // dry land 12 m from water, slope <= 8 %, and the skirt reaches the lowest perimeter point.
    const taken = [], L = def.lot;
    function fit(r, street = -1) {
        for (const o of taken) if (overlap(o.r, r, L.gap / 2)) return null;
        for (let i = 0; i < streetRects.length; i++) if (overlap(streetRects[i], r, (TOWN.clear - (i === street ? 0.01 : 0)) / 2)) return null;
        const per = perimeter(r, 1);
        let lo = Infinity, hi = -Infinity;
        for (const [x, z] of per) {
            for (const b of bulbs) if (Math.hypot(x - b[0], z - b[1]) < b[2] + TOWN.clear) return null;
            if (roadAt(x, z).d < TOWN.clear) return null;
            const y = heightAt(x, z);
            lo = Math.min(lo, y); hi = Math.max(hi, y);
        }
        if (roadAt(r.x, r.z).d < TOWN.clear) return null;
        if (freeways.length && corners(r).some(([x, z]) => nearFreeway(x, z))) return null;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++)
            hi = Math.max(hi, heightAt(r.x + a * r.hw * r.ux - b * r.hd * r.uz, r.z + a * r.hw * r.uz + b * r.hd * r.ux));
        if (lo < 1.5 || (hi - lo) / Math.hypot(2 * r.hw, 2 * r.hd) > TOWN.grade || hi + 0.1 - lo > SKIRT - 0.2) return null;
        const R = Math.hypot(r.hw, r.hd) + 12;
        if (waterAt(r.x, r.z)) return null;
        for (let k = 0; k < 16; k++) if (waterAt(r.x + R * Math.cos(k * Math.PI / 8), r.z + R * Math.sin(k * Math.PI / 8))) return null;
        return { baseY: hi + 0.1, low: lo };
    }
    const buildings = [], props = [], pal = def.palette;
    const pick = list => list[Math.floor(rnd() * list.length)];
    // Facing (fx, fz) points from the building to its street; ry turns local +z onto it.
    let solid = 0;
    function place(arch, x, z, fx, fz, street = -1, wall, scale = 1) {
        if (solid >= max) return null;
        const a = ARCH[arch], ry = Math.atan2(fx, fz), b = { arch, kind: a.kind, x, z, ry, w: a.w * scale, d: a.d * scale, h: a.h * scale };
        if (scale !== 1) Object.assign(b, { s: scale, kind: 'chapel' });
        const r = footprint(b), ok = fit(r, street);
        if (!ok) return null;
        Object.assign(b, { baseY: ok.baseY, low: ok.low, wall: wall ?? pick(pal.walls), tint: 0.94 + 0.1 * rnd(), street });
        taken.push({ r });
        buildings.push(b);
        solid++;
        return b;
    }
    const prop = (arch, x, z, ry, s = 1) => props.push({ arch, x, z, ry, y: heightAt(x, z), s });
    // The green, the church (facing it) and its tower beyond the main street's closed end.
    const G = def.green, ag = M.length / 2 + def.bulb + 3 + G.w / 2, [gx, gz] = W(ag, 0);
    taken.push({ r: rect(gx, gz, ux, uz, G.w / 2, G.d / 2) });
    const ac = ag + G.w / 2 + 4 + ARCH[A.church].d * chapel / 2;
    const church = place(A.church, ...W(ac, 0), -ux, -uz, -1, pal.church, chapel);
    if (church) {
        const tw = ARCH[A.tower], [tx, tz] = W(ac - (ARCH[A.church].d / 2 - tw.d / 2 + 1) * chapel, 0);
        buildings.push({ arch: A.tower, kind: 'tower', x: tx, z: tz, ry: church.ry, w: tw.w * chapel, d: tw.d * chapel, h: tw.h * chapel,
            baseY: church.baseY, low: church.low, wall: pal.church, tint: 1, street: -1, ...(chapel !== 1 ? { s: chapel } : {}) });
    }
    for (let k = 0; k < 6; k++) {
        const t = (k + 0.5) / 6 * Math.PI * 2, [x, z] = W(ag + 11 * Math.cos(t), 16 * Math.sin(t));
        prop(A.tree, x, z, rnd() * 6.28, 0.9 + 0.3 * rnd());
    }
    for (const [a, b] of [[-5, -7], [5, -7], [-5, 7], [5, 7]]) {
        const [x, z] = W(ag + a, b), fx = -a * ux - b * vx, fz = -a * uz - b * vz, l = Math.hypot(fx, fz);
        prop(A.bench, x, z, Math.atan2(fx / l, fz / l));
    }
    yield;
    // The fish market faces the south street between the first two cross streets; boats on
    // trailers and net racks beside it (no open water within 150 m of Capeside).
    const si = streets.findIndex(s => s.id === 'south'), st = total(streets[Math.max(si, 0)]);
    const am = -X.spacing / 2, [mx, mz] = W(am, -P.gap - st - 4 - ARCH[A.market].d / 2);
    // 'airport': two hangars on the south street, one in each block between the cross streets.
    if (special === 'airport') for (const k of [-1, 1]) {
        const hg = ARCH[A.hangar];
        place(A.hangar, ...W(k * X.spacing / 2, -P.gap - st - 4 - hg.d / 2), vx, vz, si, pal.hangar);
    }
    if (def.market !== false && place(A.market, mx, mz, vx, vz, si, pal.market)) {
        for (let k = 0; k < def.boats; k++) {
            const [x, z] = W(am + ARCH[A.market].w / 2 + 7 + k * 4.5, -P.gap - st - 8);
            const r = rect(x, z, ux, uz, 1.5, 4.2);
            if (taken.some(o => overlap(o.r, r, 1))) continue;
            prop(A.boat, x, z, Math.atan2(vx, vz));
            taken.push({ r });
        }
        for (let k = 0; k < 3; k++) {
            const [x, z] = W(am + ARCH[A.market].w / 2 + 7 + k * 4.5, -P.gap - st - 17);
            const r = rect(x, z, ux, uz, 1.6, 0.6);
            if (taken.some(o => overlap(o.r, r, 1))) continue;
            prop(A.fence, x, z, Math.atan2(ux, uz), 1.4);
            taken.push({ r });
        }
    }
    // 'river': the direction of the nearest open water within 120 m of the town origin (if any).
    let toWater = null;
    if (special === 'river') for (let R = 20; R <= 120 && !toWater; R += 10) for (let k = 0; k < 32; k++) {
        const c = Math.cos(k * Math.PI / 16), sn = Math.sin(k * Math.PI / 16);
        if (waterAt(ox + R * c, oz + R * sn)) { toWater = [c, sn]; break; }
    }
    // Lots: walk each side of each street; the main street's centre block holds the shops.
    const centre = (X.count - 1) / 2 * X.spacing, houses = [A.houseA, A.houseB, A.houseC, A.houseD];
    let shops = 0;
    function* lots(k, side, from, to, shop) {
        const s = streets[k], r = streetRects[k], nxs = r.uz * side, nzs = -r.ux * side;
        let t = from;
        // 'farm': the outer side of the parallel streets holds barns (with a silo beside them).
        const outer = special === 'farm' && (s.id === 'north' || s.id === 'south') && (r.uz * side) * vx + (-r.ux * side) * vz > 0 === (s.id === 'north');
        while (t < to) {
            if (solid >= max) return;
            let f = L.front[0] + rnd() * (L.front[1] - L.front[0]);
            const sb = L.setback[0] + rnd() * (L.setback[1] - L.setback[0]);
            const arch = shop && shops < def.shops ? (rnd() < 0.5 ? A.shopA : A.shopB)
                : outer ? A.barn : special === 'chalet' && rnd() < 0.5 ? A.chalet : pick(houses), a = ARCH[arch];
            if (arch >= A.barn) f = Math.max(f, a.w + L.gap + 0.5);
            const mid = t + f / 2, off = total(s) + sb + a.d / 2;
            if (a.w > f - L.gap || mid + a.w / 2 > to) { t += 2; continue; }
            const x = r.x + r.ux * (mid - r.hw) + nxs * off, z = r.z + r.uz * (mid - r.hw) + nzs * off;
            const b = place(arch, x, z, -nxs, -nzs, k, arch === A.barn ? pal.barn : undefined);
            if (b) {
                if (a.kind === 'shop') shops++;
                else if (arch === A.barn) {
                    const sx = x + r.ux * (a.w / 2 + 4.6), sz = z + r.uz * (a.w / 2 + 4.6);
                    if (place(A.silo, sx - nxs * 3, sz - nzs * 3, -nxs, -nzs, k, pal.silo)) f += 9.2;
                } else extras(b, s, r, mid - r.hw, -nxs, -nzs);
                t += f;
            } else t += 2;
            yield;
        }
    }
    // Fences on the front line, a shed or a tree behind some houses.
    function extras(b, s, r, mid, fx, fz) {
        if (rnd() < def.fenceShare) {
            const line = total(s) + 1.2, n = Math.ceil((b.w + 2) / 3);
            for (let k = 0; k < n; k++) {
                const t = mid + (k - (n - 1) / 2) * 3, x = r.x + r.ux * t - fx * line, z = r.z + r.uz * t - fz * line;
                const q = rect(x, z, r.ux, r.uz, 1.5, 0.1);
                if (!streetRects.some(o => o !== r && overlap(o, q, 0.5)) && roadAt(x, z).d > 1) prop(A.fence, x, z, Math.atan2(fx, fz));
            }
        }
        const bx = b.x - fx * (b.d / 2 + 6), bz = b.z - fz * (b.d / 2 + 6);
        const back = toWater && -fx * toWater[0] - fz * toWater[1] > 0.3;
        if (rnd() < (back ? 1 : def.shedShare)) place(A.shed, bx, bz, fx, fz);
        else if (rnd() < 0.6 && !taken.some(o => overlap(o.r, rect(bx, bz, 1, 0, 1.5, 1.5), 1)) && roadAt(bx, bz).d > 4)
            prop(A.tree, bx, bz, rnd() * 6.28, 0.8 + 0.4 * rnd());
    }
    const mr = streetRects[0];
    for (const side of [1, -1]) yield* lots(0, side, mr.hw - centre, mr.hw + centre, true);
    for (const side of [1, -1]) { yield* lots(0, side, 0, mr.hw - centre, true); yield* lots(0, side, mr.hw + centre, 2 * mr.hw, true); }
    for (let k = 1; k < streets.length; k++) for (const side of [1, -1]) yield* lots(k, side, 0, 2 * streetRects[k].hw, false);
    // Quarter 0-3 around the town origin (build slices and the per-quarter counts).
    for (const b of buildings) b.q = ((b.x - ox) * ux + (b.z - oz) * uz >= 0 ? 1 : 0) + ((b.x - ox) * vx + (b.z - oz) * vz >= 0 ? 2 : 0);
    return {
        id: def.id, node: def.node, origin: [ox, oz], u: [ux, uz],
        streets: streets.map(({ id, a, b, half, walk, bulb, join }) => ({ id, a, b, half, walk, bulb, join })),
        bulbR: def.bulb, buildings, props, green: { x: gx, z: gz, ry: Math.atan2(ux, uz), w: G.w, d: G.d }, spawn: [gx, gz],
        counts: { buildings: buildings.filter(b => b.kind !== 'tower').length, shops, church: buildings.filter(b => b.kind === 'church').length,
            market: buildings.filter(b => b.kind === 'market').length,
            ...(def.template ? { chapel: buildings.filter(b => b.kind === 'chapel').length, barns: buildings.filter(b => b.kind === 'barn').length,
                silos: buildings.filter(b => b.kind === 'silo').length, hangars: buildings.filter(b => b.kind === 'hangar').length,
                chalets: buildings.filter(b => b.arch === A.chalet).length, sheds: buildings.filter(b => b.kind === 'shed').length, water: !!toWater } : {}) }
    };
}
export function planTown(def, ctx) {
    const it = planSteps(def, ctx);
    for (;;) { const r = it.next(); if (r.done) return r.value; }
}
// The minimap layer of a plan, rounded (cm, 1e-4 rad). Stored as def.map so startup draws the
// town without loading this module (town_check.mjs TD2 asserts it equals mapOf(planTown(def))).
export function mapOf(plan) {
    const r = v => Math.round(v * 100) / 100, a = v => Math.round(v * 1e4) / 1e4, g = plan.green;
    return { spawn: plan.spawn.map(r), bulbR: plan.bulbR, green: [r(g.x), r(g.z), a(g.ry), g.w, g.d],
        streets: plan.streets.map(s => [...s.a.map(r), ...s.b.map(r), s.half, +s.bulb[0], +s.bulb[1]]),
        buildings: plan.buildings.map(b => [r(b.x), r(b.z), a(b.ry), b.w, b.d]) };
}

// ---------------------------------------------------------------- building kit
// Atlas tiles (64 px cells, 8 x 4, day in canvas rows 0-3, the same tiles lit at rows 4-7).
const T_ = { WIN: 0, DOOR: 1, SHOP: 2, PLASTER: 3, SIGN: 4, AWN: 5, CHWIN: 6, MKT: 7, ROOF: 8, SLATE: 9, WOOD: 10, LEAF: 11, STONE: 12, WIN2: 13, WHITE: 14, BARK: 15 };
function* paintAtlas(ctx) {
    const rand = rng(53), S = 64;
    const noise = (x, y, w, h, base, amp, n) => {
        for (let i = 0; i < n; i++) {
            const v = base + Math.floor((rand() - 0.5) * amp);
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(x + rand() * w, y + rand() * h, 1 + rand() * 2, 1 + rand() * 2);
        }
    };
    const plaster = (x, y) => { ctx.fillStyle = 'rgb(236,236,234)'; ctx.fillRect(x, y, S, S); noise(x, y, S, S, 228, 22, 90); };
    const glass = (x, y, w, h, lit, k) => {
        ctx.fillStyle = lit && k ? 'rgb(255,214,140)' : 'rgb(58,66,78)';
        ctx.fillRect(x, y, w, h);
        if (!(lit && k)) { ctx.fillStyle = 'rgba(160,180,200,0.35)'; ctx.fillRect(x + 2, y + 2, w / 3, h - 4); }
    };
    const win = (x, y, lit, k = true) => {
        ctx.fillStyle = 'rgb(250,250,248)'; ctx.fillRect(x + 19, y + 14, 26, 34);
        glass(x + 22, y + 17, 20, 28, lit, k);
        ctx.fillStyle = 'rgb(250,250,248)'; ctx.fillRect(x + 31, y + 17, 2, 28); ctx.fillRect(x + 22, y + 30, 20, 2);
        ctx.fillStyle = 'rgb(120,120,118)'; ctx.fillRect(x + 12, y + 14, 6, 34); ctx.fillRect(x + 46, y + 14, 6, 34);
    };
    for (const lit of [false, true]) {
        const o = lit ? 256 : 0, at = t => [(t % 8) * S, (t >> 3) * S + o];
        let [x, y] = at(T_.WIN); plaster(x, y); win(x, y, lit); yield;
        [x, y] = at(T_.WIN2); plaster(x, y);
        ctx.save(); ctx.translate(x - 12, y); ctx.scale(0.75, 1); win(32, 0, lit, true); ctx.restore();
        ctx.save(); ctx.translate(x + 20, y); ctx.scale(0.75, 1); win(16, 0, lit, false); ctx.restore(); yield;
        [x, y] = at(T_.DOOR); plaster(x, y);
        ctx.fillStyle = 'rgb(250,250,248)'; ctx.fillRect(x + 20, y + 10, 24, 54);
        ctx.fillStyle = 'rgb(96,84,74)'; ctx.fillRect(x + 23, y + 13, 18, 51);
        ctx.fillStyle = 'rgb(200,190,150)'; ctx.fillRect(x + 37, y + 38, 2, 3); yield;
        [x, y] = at(T_.SHOP); ctx.fillStyle = 'rgb(70,70,72)'; ctx.fillRect(x, y, S, S);
        glass(x + 3, y + 6, 36, 50, lit, true);
        ctx.fillStyle = 'rgb(90,80,70)'; ctx.fillRect(x + 43, y + 10, 17, 54);
        ctx.fillStyle = lit ? 'rgb(255,214,140)' : 'rgb(70,78,90)'; ctx.fillRect(x + 46, y + 13, 11, 20); yield;
        [x, y] = at(T_.PLASTER); plaster(x, y);
        [x, y] = at(T_.SIGN); ctx.fillStyle = 'rgb(44,46,48)'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = 'rgb(240,236,226)';
        for (let i = 0; i < 6; i++) ctx.fillRect(x + 6 + i * 9, y + 22, 6, 20);
        [x, y] = at(T_.AWN);
        for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? 'rgb(250,250,250)' : 'rgb(170,170,170)'; ctx.fillRect(x + i * 8, y, 8, S); }
        yield;
        [x, y] = at(T_.CHWIN); plaster(x, y);
        ctx.fillStyle = 'rgb(210,206,196)'; ctx.beginPath(); ctx.arc(x + 32, y + 22, 14, Math.PI, 0); ctx.fillRect(x + 18, y + 22, 28, 36); ctx.fill();
        ctx.fillStyle = lit ? 'rgb(255,200,120)' : 'rgb(64,72,96)'; ctx.beginPath(); ctx.arc(x + 32, y + 22, 11, Math.PI, 0); ctx.fillRect(x + 21, y + 22, 22, 34); ctx.fill();
        [x, y] = at(T_.MKT); ctx.fillStyle = 'rgb(200,196,188)'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = 'rgb(110,92,74)'; ctx.fillRect(x + 6, y + 12, 52, 52);
        ctx.fillStyle = 'rgb(90,74,58)'; for (let i = 0; i < 6; i++) ctx.fillRect(x + 6 + i * 9, y + 12, 2, 52);
        yield;
        [x, y] = at(T_.ROOF); ctx.fillStyle = 'rgb(220,220,220)'; ctx.fillRect(x, y, S, S);
        for (let r = 0; r < 8; r++) { ctx.fillStyle = 'rgb(160,160,160)'; ctx.fillRect(x, y + r * 8 + 6, S, 2);
            for (let c = 0; c < 6; c++) ctx.fillRect(x + c * 11 + (r % 2) * 5, y + r * 8, 1, 8); }
        [x, y] = at(T_.SLATE); ctx.fillStyle = 'rgb(200,200,200)'; ctx.fillRect(x, y, S, S);
        for (let r = 0; r < 10; r++) { ctx.fillStyle = 'rgb(150,150,150)'; ctx.fillRect(x, y + r * 6 + 5, S, 1); }
        [x, y] = at(T_.WOOD); ctx.fillStyle = 'rgb(214,214,214)'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = 'rgb(170,170,170)'; for (let i = 0; i < 8; i++) ctx.fillRect(x, y + i * 8, S, 1);
        [x, y] = at(T_.LEAF); ctx.fillStyle = 'rgb(200,200,200)'; ctx.fillRect(x, y, S, S); noise(x, y, S, S, 190, 110, 260);
        [x, y] = at(T_.STONE); ctx.fillStyle = 'rgb(190,190,186)'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = 'rgb(140,140,136)'; for (let r = 0; r < 4; r++) { ctx.fillRect(x, y + r * 16, S, 2); for (let c = 0; c < 3; c++) ctx.fillRect(x + c * 24 + (r % 2) * 12, y + r * 16, 2, 16); }
        [x, y] = at(T_.WHITE); ctx.fillStyle = 'rgb(246,246,244)'; ctx.fillRect(x, y, S, S);
        [x, y] = at(T_.BARK); ctx.fillStyle = 'rgb(200,200,200)'; ctx.fillRect(x, y, S, S);
        ctx.fillStyle = 'rgb(140,140,140)'; for (let i = 0; i < 9; i++) ctx.fillRect(x + i * 7 + 2, y, 2, S);
        yield;
    }
}
// UV rect of a tile (2 px inset): [u0, v0 (bottom), u1, v1 (top)], day half of the atlas.
const tuv = t => [((t % 8) * 64 + 2) / 512, 1 - ((t >> 3) * 64 + 62) / 512, ((t % 8) * 64 + 62) / 512, 1 - ((t >> 3) * 64 + 2) / 512];
function Geo() { return { p: [], n: [], uv: [], c: [], i: [] }; }
// d === a makes a triangle (shed and hangar ends): the normal then comes from c. A zero normal is
// normalize(0) = NaN in the lit materials, which bloom spreads into black frames (T-032 TB2).
function quad(g, a, b, c, d, tile, col, cut = [0, 0, 1, 1]) {
    const f = d[0] === a[0] && d[1] === a[1] && d[2] === a[2] ? c : d;
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [f[0] - a[0], f[1] - a[1], f[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
    const [u0, v0, u1, v1] = tuv(tile), U = s => u0 + (u1 - u0) * s, V = s => v0 + (v1 - v0) * s, k = g.p.length / 3;
    g.p.push(...a, ...b, ...c, ...d);
    for (let q = 0; q < 4; q++) { g.n.push(n[0] / l, n[1] / l, n[2] / l); g.c.push(col.r, col.g, col.b); }
    g.uv.push(U(cut[0]), V(cut[1]), U(cut[2]), V(cut[1]), U(cut[2]), V(cut[3]), U(cut[0]), V(cut[3]));
    g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
}
function tri(g, a, b, c, tile, col) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
    const [u0, v0, u1, v1] = tuv(tile), k = g.p.length / 3;
    g.p.push(...a, ...b, ...c);
    for (let q = 0; q < 3; q++) { g.n.push(n[0] / l, n[1] / l, n[2] / l); g.c.push(col.r, col.g, col.b); }
    g.uv.push(u0, v0, u1, v0, (u0 + u1) / 2, v1);
    g.i.push(k, k + 1, k + 2);
}
// A wall from (x0,z0) to (x1,z1) (left to right seen from outside), y0..y1, split in cells.
function wall(g, x0, z0, x1, z1, y0, y1, cols, rows, tileAt, col) {
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const s0 = i / cols, s1 = (i + 1) / cols, h0 = y0 + (y1 - y0) * j / rows, h1 = y0 + (y1 - y0) * (j + 1) / rows;
        const P = (s, y) => [x0 + (x1 - x0) * s, y, z0 + (z1 - z0) * s];
        quad(g, P(s0, h0), P(s1, h0), P(s1, h1), P(s0, h1), tileAt(i, j), col);
    }
}
// The four walls of a w x d block centred at (0, cz), cells about cell m wide.
function walls(g, w, d, cz, y0, y1, rows, cell, tileAt, col) {
    const x = w / 2, f = cz + d / 2, b = cz - d / 2, cw = Math.max(1, Math.round(w / cell)), cd = Math.max(1, Math.round(d / cell));
    wall(g, -x, f, x, f, y0, y1, cw, rows, (i, j) => tileAt('front', i, j, cw), col);
    wall(g, x, f, x, b, y0, y1, cd, rows, (i, j) => tileAt('side', i, j, cd), col);
    wall(g, x, b, -x, b, y0, y1, cw, rows, (i, j) => tileAt('back', i, j, cw), col);
    wall(g, -x, b, -x, f, y0, y1, cd, rows, (i, j) => tileAt('side', i, j, cd), col);
}
function box(g, cx, cy, cz, hx, hy, hz, tile, col, top = true) {
    const x0 = cx - hx, x1 = cx + hx, y0 = cy - hy, y1 = cy + hy, z0 = cz - hz, z1 = cz + hz;
    quad(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], tile, col);
    quad(g, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], tile, col);
    quad(g, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], tile, col);
    quad(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], tile, col);
    if (top) quad(g, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], tile, col);
}
// Gable roof over a w x d block at (0, cz): ridge along x; overhang o.
function gable(g, w, d, cz, eave, ridge, o, tile, col, wallCol) {
    const x = w / 2 + o, f = cz + d / 2 + o, b = cz - d / 2 - o, e = eave - 0.15;
    quad(g, [-x, e, f], [x, e, f], [x, ridge, cz], [-x, ridge, cz], tile, col);
    quad(g, [x, e, b], [-x, e, b], [-x, ridge, cz], [x, ridge, cz], tile, col);
    tri(g, [w / 2, eave, cz + d / 2], [w / 2, eave, cz - d / 2], [w / 2, ridge, cz], T_.PLASTER, wallCol);
    tri(g, [-w / 2, eave, cz - d / 2], [-w / 2, eave, cz + d / 2], [-w / 2, ridge, cz], T_.PLASTER, wallCol);
}
function hip(g, w, d, cz, eave, ridge, o, tile, col) {
    const x = w / 2 + o, f = cz + d / 2 + o, b = cz - d / 2 - o, r = Math.max(0.2, w / 2 - d / 2), e = eave - 0.15;
    quad(g, [-x, e, f], [x, e, f], [r, ridge, cz], [-r, ridge, cz], tile, col);
    quad(g, [x, e, b], [-x, e, b], [-r, ridge, cz], [r, ridge, cz], tile, col);
    tri(g, [x, e, f], [x, e, b], [r, ridge, cz], tile, col);
    tri(g, [-x, e, b], [-x, e, f], [-r, ridge, cz], tile, col);
}
// Rotate a part 90 degrees about y (x, z) -> (z, -x), keeping the winding.
function turn(g, from) {
    for (let i = from; i < g.p.length; i += 3) { const x = g.p[i]; g.p[i] = g.p[i + 2]; g.p[i + 2] = -x; const n = g.n[i]; g.n[i] = g.n[i + 2]; g.n[i + 2] = -n; }
}
export const archetypeGeometry = (T, i, pal) => makeArchetype(T, ARCH[i].id, pal);
function makeArchetype(T, id, pal) {
    const g = Geo(), C = h => new T.Color(h), white = C(0xffffff), trim = C(pal.trim), stone = C(pal.stone), wood = C(pal.wood);
    const terra = C(pal.roofs[0]), terra2 = C(pal.roofs[1]), slate = C(pal.roofs[2]), slate2 = C(pal.roofs[3]);
    const acc = C(pal.accents[0]), acc2 = C(pal.accents[1]);
    const skirt = (w, d, cz = 0) => walls(g, w, d, cz, -SKIRT, 0.25, 1, 99, () => T_.STONE, stone);
    const house = (w, d, floors, roof, roofCol, porch) => {
        const bd = porch ? d - 2 : d, cz = porch ? -1 : 0, top = 3 * floors + 0.3;
        skirt(w, bd, cz);
        walls(g, w, bd, cz, 0.25, top, floors, 3, (side, i, j, n) =>
            side === 'front' && j === 0 && i === Math.floor(n / 2) ? T_.DOOR : side === 'side' && (i + j) % 2 ? T_.PLASTER : j > 0 ? T_.WIN2 : T_.WIN, white);
        const ridge = top + (roof === 'gable' ? Math.min(2.6, d * 0.28) : 2.2);
        if (roof === 'gable') gable(g, w, bd, cz, top, ridge, 0.4, T_.ROOF, roofCol, white);
        else hip(g, w, bd, cz, top, ridge, 0.4, T_.SLATE, roofCol);
        box(g, w * 0.25, ridge - 0.4, cz - bd * 0.15, 0.35, 0.9, 0.35, T_.STONE, stone);
        if (porch) {
            box(g, 0, (0.3 - SKIRT) / 2, d / 2 - 1, w * 0.3, (0.3 + SKIRT) / 2, 1, T_.STONE, stone);
            box(g, -w * 0.28, 1.45, d / 2 - 0.25, 0.1, 1.15, 0.1, T_.WHITE, trim, false);
            box(g, w * 0.28, 1.45, d / 2 - 0.25, 0.1, 1.15, 0.1, T_.WHITE, trim, false);
            box(g, 0, 2.7, d / 2 - 1, w * 0.33, 0.1, 1.1, T_.WOOD, porch);
        }
    };
    const shop = (w, d, awn, sign) => {
        const top = 6.6;
        skirt(w, d);
        walls(g, w, d, 0, 0.25, 3.4, 1, 3.6, (side, i) => side === 'front' ? T_.SHOP : side === 'side' && i % 2 ? T_.PLASTER : T_.WIN, white);
        walls(g, w, d, 0, 3.4, top + 0.9, 1, 3.6, (side, i) => side === 'front' || (side === 'side' && !(i % 2)) ? T_.WIN2 : T_.PLASTER, white);
        quad(g, [-w / 2, top, d / 2], [w / 2, top, d / 2], [w / 2, top, -d / 2], [-w / 2, top, -d / 2], T_.SLATE, slate2);
        // Parapet inner faces.
        const x = w / 2, z = d / 2, y0 = top, y1 = top + 0.9;
        quad(g, [x, y0, z], [-x, y0, z], [-x, y1, z], [x, y1, z], T_.PLASTER, white);
        quad(g, [-x, y0, -z], [x, y0, -z], [x, y1, -z], [-x, y1, -z], T_.PLASTER, white);
        quad(g, [-x, y0, z], [-x, y0, -z], [-x, y1, -z], [-x, y1, z], T_.PLASTER, white);
        quad(g, [x, y0, -z], [x, y0, z], [x, y1, z], [x, y1, -z], T_.PLASTER, white);
        box(g, 0, 3.75, d / 2 + 0.12, w / 2 - 0.3, 0.32, 0.12, T_.SIGN, sign);
        quad(g, [-w / 2 + 0.4, 2.7, d / 2 + 1.8], [w / 2 - 0.4, 2.7, d / 2 + 1.8], [w / 2 - 0.4, 3.35, d / 2], [-w / 2 + 0.4, 3.35, d / 2], T_.AWN, awn);
        quad(g, [-w / 2 + 0.4, 2.4, d / 2 + 1.8], [w / 2 - 0.4, 2.4, d / 2 + 1.8], [w / 2 - 0.4, 2.7, d / 2 + 1.8], [-w / 2 + 0.4, 2.7, d / 2 + 1.8], T_.AWN, awn);
    };
    switch (id) {
    case 'shopA': shop(11, 13, acc, acc2); break;
    case 'shopB': shop(10, 12, acc2, acc); break;
    case 'houseA': house(9, 10, 1, 'gable', terra, wood); break;
    case 'houseB': house(10, 10, 1, 'hip', slate); break;
    case 'houseC': house(8, 10, 2, 'gable', terra2); break;
    case 'houseD': house(11, 9, 2, 'hip', slate2, acc); break;
    case 'church': {
        const from = g.p.length;
        skirt(24, 12);
        walls(g, 24, 12, 0, 0.25, 7.5, 1, 4, (side, i, j, n) => side === 'side' && i === 0 ? T_.DOOR : side === 'side' ? T_.PLASTER : T_.CHWIN, white);
        gable(g, 24, 12, 0, 7.5, 12.5, 0.5, T_.SLATE, slate, white);
        turn(g, from);
        break;
    }
    case 'tower': {
        skirt(5.5, 5.5);
        walls(g, 5.5, 5.5, 0, 0.25, 18, 6, 5.5, (side, i, j) => side === 'front' && j === 0 ? T_.DOOR : j === 5 ? T_.CHWIN : T_.PLASTER, white);
        const h = 2.75, y = 18, s = 24.5;
        quad(g, [-h - 0.2, y, h + 0.2], [h + 0.2, y, h + 0.2], [h + 0.2, y, -h - 0.2], [-h - 0.2, y, -h - 0.2], T_.STONE, stone);
        for (const [a, b] of [[[-h, h], [h, h]], [[h, h], [h, -h]], [[h, -h], [-h, -h]], [[-h, -h], [-h, h]]])
            tri(g, [a[0], y, a[1]], [b[0], y, b[1]], [0, s, 0], T_.SLATE, slate);
        break;
    }
    case 'market': {
        skirt(30, 12);
        walls(g, 30, 12, 0, 0.25, 4.4, 1, 5, (side, i) => side === 'front' ? (i % 2 ? T_.PLASTER : T_.MKT) : side === 'back' && i % 3 === 1 ? T_.WIN : T_.PLASTER, white);
        gable(g, 30, 12, 0, 4.4, 5.8, 0.6, T_.ROOF, slate2, white);
        break;
    }
    case 'shed':
        skirt(5, 6);
        walls(g, 5, 6, 0, 0.25, 2.6, 1, 5, (side, i, j, n) => T_.WOOD, wood);
        quad(g, [-2.8, 2.6, 3.3], [2.8, 2.6, 3.3], [2.8, 3.4, -3.3], [-2.8, 3.4, -3.3], T_.SLATE, slate2);
        quad(g, [2.5, 2.6, 3], [2.5, 2.6, -3], [2.5, 3.4, -3], [2.5, 2.6, 3], T_.WOOD, wood);
        quad(g, [-2.5, 2.6, -3], [-2.5, 2.6, 3], [-2.5, 2.6, 3], [-2.5, 3.4, -3], T_.WOOD, wood);
        quad(g, [2.5, 2.6, -3], [-2.5, 2.6, -3], [-2.5, 3.4, -3], [2.5, 3.4, -3], T_.WOOD, wood);
        break;
    case 'tree': {
        const bark = C(pal.trunk), leaf = C(pal.foliage), leaf2 = C(pal.foliage).multiplyScalar(0.8);
        for (let k = 0; k < 6; k++) {
            const a = k / 6 * Math.PI * 2, b = (k + 1) / 6 * Math.PI * 2, r = 0.25;
            quad(g, [r * Math.sin(a), -0.5, r * Math.cos(a)], [r * Math.sin(b), -0.5, r * Math.cos(b)], [r * 0.7 * Math.sin(b), 2.6, r * 0.7 * Math.cos(b)], [r * 0.7 * Math.sin(a), 2.6, r * 0.7 * Math.cos(a)], T_.BARK, bark);
        }
        for (const [y, r, h, col] of [[2.0, 2.3, 2.2, leaf2], [3.6, 1.7, 2.0, leaf]]) for (let k = 0; k < 6; k++) {
            const a = k / 6 * Math.PI * 2, b = (k + 1) / 6 * Math.PI * 2;
            const pa = [r * Math.sin(a), y + h / 2, r * Math.cos(a)], pb = [r * Math.sin(b), y + h / 2, r * Math.cos(b)];
            tri(g, pa, pb, [0, y + h * 1.25, 0], T_.LEAF, col);
            tri(g, pb, pa, [0, y, 0], T_.LEAF, col);
        }
        break;
    }
    case 'bench':
        box(g, 0, 0.45, 0, 0.9, 0.04, 0.22, T_.WOOD, wood);
        box(g, 0, 0.75, -0.2, 0.9, 0.18, 0.03, T_.WOOD, wood);
        box(g, -0.75, 0.2, 0, 0.04, 0.22, 0.2, T_.STONE, stone, false);
        box(g, 0.75, 0.2, 0, 0.04, 0.22, 0.2, T_.STONE, stone, false);
        break;
    case 'boat': {
        const hull = acc, y0 = 0.9, y1 = 1.9;
        box(g, 0, 0.55, 0, 0.5, 0.08, 3.4, T_.STONE, stone);
        box(g, -1.1, 0.35, 0.5, 0.12, 0.35, 0.35, T_.STONE, C(0x303030));
        box(g, 1.1, 0.35, 0.5, 0.12, 0.35, 0.35, T_.STONE, C(0x303030));
        const P = [[-1, y1, -2.8], [1, y1, -2.8], [1, y1, 2], [0, y1, 3.6], [-1, y1, 2]], K = [[0, y0, -2.6], [0, y0, 3.2]];
        quad(g, [-1, y1, 2], [-1, y1, -2.8], K[0], [-0.3, y0, 2], T_.WOOD, hull);
        quad(g, [1, y1, -2.8], [1, y1, 2], [0.3, y0, 2], K[0], T_.WOOD, hull);
        tri(g, [1, y1, 2], [0, y1, 3.6], K[1], T_.WOOD, hull);
        tri(g, [0, y1, 3.6], [-1, y1, 2], K[1], T_.WOOD, hull);
        quad(g, [-1, y1, 2], [1, y1, 2], [1, y1, -2.8], [-1, y1, -2.8], T_.WOOD, wood);
        tri(g, [1, y1, 2], [-1, y1, 2], [0, y1, 3.6], T_.WOOD, wood);
        quad(g, [1, y1, -2.8], [-1, y1, -2.8], [0, y0, -2.6], [0, y0, -2.6], T_.WOOD, hull);
        break;
    }
    case 'fence':
        for (const x of [-1.45, 0, 1.45]) box(g, x, 0.5, 0, 0.06, 0.6, 0.06, T_.WHITE, trim);
        box(g, 0, 0.45, 0, 1.5, 0.05, 0.03, T_.WHITE, trim, false);
        box(g, 0, 0.85, 0, 1.5, 0.05, 0.03, T_.WHITE, trim, false);
        break;
    // T-032 L3-1 shared archetypes.
    case 'barn': {
        // Built 16 (x) by 12 (z) with the ridge along x, then turned: doors on the gable ends.
        const from = g.p.length;
        skirt(16, 12);
        walls(g, 16, 12, 0, 0.25, 4.6, 1, 99, side => side === 'side' ? T_.MKT : T_.WOOD, white);
        gable(g, 16, 12, 0, 4.6, 8.4, 0.5, T_.SLATE, slate, white);
        turn(g, from);
        break;
    }
    case 'silo': {
        const n = 8, r = 2.1;
        for (let k = 0; k < n; k++) {
            const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2;
            const pa = [r * Math.sin(a), 0, r * Math.cos(a)], pb = [r * Math.sin(b), 0, r * Math.cos(b)];
            quad(g, [pa[0], -SKIRT, pa[2]], [pb[0], -SKIRT, pb[2]], [pb[0], 10, pb[2]], [pa[0], 10, pa[2]], T_.WOOD, white);
            tri(g, [pa[0] * 1.05, 10, pa[2] * 1.05], [pb[0] * 1.05, 10, pb[2] * 1.05], [0, 11.2, 0], T_.SLATE, slate2);
        }
        break;
    }
    case 'hangar': {
        // 30 wide, 24 deep, 6 m walls under a barrel roof (6 segments) running front to back.
        skirt(30, 24);
        walls(g, 30, 24, 0, 0.25, 6, 1, 99, side => side === 'front' ? T_.MKT : T_.WOOD, white);
        const arc = k => { const t = -1 + 2 * k / 6, x = 15.3 * t; return [x, 6 + 3 * Math.sqrt(Math.max(0, 1 - t * t))]; };
        for (let k = 0; k < 6; k++) {
            const [x0, y0] = arc(k), [x1, y1] = arc(k + 1);
            quad(g, [x0, y0, 12.3], [x1, y1, 12.3], [x1, y1, -12.3], [x0, y0, -12.3], T_.SLATE, slate);
            for (const z of [12, -12]) {
                const a = [Math.max(-15, Math.min(15, x0)), 6, z], b = [Math.max(-15, Math.min(15, x1)), 6, z];
                const pts = [a, b, [b[0], Math.max(6, y1), z], [a[0], Math.max(6, y0), z]];
                quad(g, ...(z > 0 ? pts : [pts[1], pts[0], pts[3], pts[2]]), T_.WOOD, white);
            }
        }
        break;
    }
    case 'chalet': {
        // Two floors, a steep front-facing gable and a wooden balcony.
        const from = g.p.length;
        skirt(9, 9);
        walls(g, 9, 9, 0, 0.25, 6.3, 2, 4.5, (side, i, j, n) => side === 'side' && j === 0 && i === 0 ? T_.DOOR : side === 'side' ? T_.WIN : T_.WOOD, white);
        gable(g, 9, 9, 0, 6.3, 9.6, 0.7, T_.SLATE, slate2, white);
        turn(g, from);
        box(g, 0, 3.3, 4.5 + 0.7, 3.2, 0.12, 0.7, T_.WOOD, wood);
        box(g, 0, 3.85, 4.5 + 1.35, 3.2, 0.45, 0.05, T_.WOOD, wood, false);
        break;
    }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(g.p, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(g.uv, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(g.c, 3));
    geo.setIndex(g.i);
    return geo;
}

// Street mesh: kerbed cross-section (sidewalk, kerb, road) draped on heightAt every 4 m;
// where a through street crosses a junction it is plain road over its full width and the
// crossing street stops at its edge. Lane-road surface atlas (no new texture).
function* streetGeometry(T, plan, heightAt) {
    const g = Geo(), road = new T.Color(0xe6e0d6), walk = new T.Color(0xf4f2ee);
    const col = c => [(c * 64 + 3) / 512, (c * 64 + 61) / 512];
    const ASPH = col(4), SIDE = col(5), KERB = col(7);
    const through = s => !s.id.startsWith('cross');
    const inside = (x, z, self) => plan.streets.some(o => {
        if (o === self) return false;
        const L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), ux = (o.b[0] - o.a[0]) / L, uz = (o.b[1] - o.a[1]) / L;
        const t = (x - o.a[0]) * ux + (z - o.a[1]) * uz, d = Math.abs((x - o.a[0]) * uz - (z - o.a[1]) * ux);
        return t > -0.5 && t < L + 0.5 && d < o.half + o.walk;
    });
    const push = (pts, uvs, colr) => {
        const k = g.p.length / 3;
        for (let q = 0; q < 4; q++) { g.p.push(...pts[q]); g.n.push(0, 1, 0); g.c.push(colr.r, colr.g, colr.b); g.uv.push(...uvs[q]); }
        g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    for (const s of plan.streets) {
        yield;
        const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), ux = (s.b[0] - s.a[0]) / L, uz = (s.b[1] - s.a[1]) / L, nx = -uz, nz = ux;
        const n = Math.max(1, Math.ceil(L / TOWN.station)), T2 = s.half + s.walk;
        // Lateral offsets: [offset, lift, band(0 walk, 1 kerb, 2 road)].
        const prof = [[-T2, 0.17], [-s.half, 0.17], [-s.half, 0.05], [-s.half / 3, 0.05], [s.half / 3, 0.05], [s.half, 0.05], [s.half, 0.17], [T2, 0.17]];
        const flat = [[-T2, 0.05], [-s.half, 0.05], [-s.half, 0.05], [-s.half / 3, 0.05], [s.half / 3, 0.05], [s.half, 0.05], [s.half, 0.05], [T2, 0.05]];
        for (let i = 0; i < n; i++) {
            const t0 = i * L / n, t1 = (i + 1) * L / n, tm = (t0 + t1) / 2;
            const cx = s.a[0] + ux * tm, cz = s.a[1] + uz * tm, hit = inside(cx, cz, s);
            if (hit && !through(s)) continue;
            const pr = hit ? flat : prof;
            const P = (t, o, lift) => { const x = s.a[0] + ux * t + nx * o, z = s.a[1] + uz * t + nz * o; return [x, heightAt(x, z) + lift, z]; };
            for (let k = 0; k < pr.length - 1; k++) {
                const [o0, l0] = pr[k], [o1, l1] = pr[k + 1];
                const kerb = o0 === o1, band = hit ? ASPH : kerb ? KERB : (k === 0 || k === pr.length - 2) ? SIDE : ASPH;
                if (kerb && hit) continue;
                const a = kerb ? P(t0, o0, l0) : P(t0, o0, l0), b = P(t0, o1, l1), c = P(t1, o1, l1), d = P(t1, o0, l0);
                const v0 = t0 / 12, v1 = t1 / 12, uvs = kerb ? [[band[0], v0], [band[1], v0], [band[1], v1], [band[0], v1]]
                    : [[band[0], v0], [band[1], v0], [band[1], v1], [band[0], v1]];
                // Winding: up-facing (offset grows to the left of travel), kerb faces outward.
                if (kerb) {
                    const outward = o0 < 0 ? 1 : -1, hiL = Math.max(l0, l1), loL = Math.min(l0, l1);
                    const Q = (t, l) => P(t, o0, l);
                    push(outward > 0 ? [Q(t0, loL), Q(t1, loL), Q(t1, hiL), Q(t0, hiL)] : [Q(t1, loL), Q(t0, loL), Q(t0, hiL), Q(t1, hiL)], uvs, walk);
                } else push([a, b, c, d], uvs, (k === 0 || k === pr.length - 2) && !hit ? walk : road);
            }
        }
        // Turning bulbs: a 16-sided fan of road with a kerbed sidewalk ring.
        s.bulb.forEach((bulb, e) => {
            if (!bulb) return;
            const [cx, cz] = e ? s.b : s.a, R = plan.bulbR, k = g.p.length / 3;
            g.p.push(cx, heightAt(cx, cz) + 0.05, cz); g.n.push(0, 1, 0); g.c.push(road.r, road.g, road.b); g.uv.push((ASPH[0] + ASPH[1]) / 2, 0.5);
            for (let q = 0; q <= 16; q++) {
                const a = q / 16 * Math.PI * 2, x = cx + R * Math.cos(a), z = cz + R * Math.sin(a);
                g.p.push(x, heightAt(x, z) + 0.05, z); g.n.push(0, 1, 0); g.c.push(road.r, road.g, road.b); g.uv.push(ASPH[q % 2], 0.5 + 0.3 * Math.sin(a));
                if (q) g.i.push(k, k + q + 1, k + q);
            }
        });
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(g.p, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(g.uv, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(g.c, 3));
    geo.setIndex(g.i);
    return geo;
}

// --------------------------------------------------------------- install / stream
function dropArray() { this.array = null; }

// T-032 MD (TB): town fragment/vertex cost switches. Bit 1 no receiveShadow, 2 unlit (sun-scaled
// MeshBasicMaterial, no glow patch: r160 Lambert is per-fragment, so this is the cheapest lit-alike
// path), 4 street mesh off, 8 every second instance only, 16 one InstancedMesh per archetype
// quarter (frustum culled each). ?townfx=<n> replaces the profile default; absent: TOWN_FX below.
// Phone tests 2026-12-21: bit 2 (unlit) removed the black frames; L3-1 bit 32 (vertex lit, one fetch) tested fine on PHONE_MED, so
// every phone, tablet and integrated-GPU profile defaults to 35 = vertex-lit, no shadows; DESKTOP_* keeps the lit town.
// T-032 L3-1: bit 32 vertex-lit town (replaces bit 2 when both are set): lighting is computed per
// vertex from the sun and the hemisphere light (the same irradiance terms as r160 Lambert, /PI),
// the fragment shader does one atlas fetch, multiplies it by the interpolated light and adds the
// lit-window glow. No dynamic lights in the fragment path unless bit 1 is clear (?townfx=34: the
// sun shadow mask is sampled per fragment). Phone default since the 2026-12-21 phone A/B (35); ?townfx=3 restores the unlit town.
// T-032 TB2 bisection bits (never defaults; add them to 35): 64 nothing drawn (colliders stay), 128 no
// colliders (drawing stays), 256 no frustum culling of the town meshes, 512 no facade atlas (a 1 x 1
// flat texture), 1024 safe mode: one InstancedMesh, houseA at every fourth building, no props or streets.
export const TOWN_FX = { PHONE_LOW: 35, PHONE_MED: 35, TABLET_MED: 35 };
export function townFx(profile, flag) {
    if (flag != null && /^\d+$/.test(flag)) return +flag & 2047;
    return TOWN_FX[profile] || (/^(PHONE|TABLET|IGPU)_/.test(profile) ? 35 : 0);
}
const VLIT_VERT = `uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSky;
uniform vec3 uGround;
varying vec2 vTownUv;
varying vec3 vAmb;
varying vec3 vSun;
varying vec3 vTint;
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
    vTownUv = uv;
    vTint = vec3( 1.0 );
#ifdef USE_COLOR
    vTint = color;
#endif
#ifdef USE_INSTANCING_COLOR
    vTint *= instanceColor;
#endif
    vec4 worldPosition = vec4( position, 1.0 );
    vec3 objectNormal = normal;
#ifdef USE_INSTANCING
    worldPosition = instanceMatrix * worldPosition;
    objectNormal = mat3( instanceMatrix ) * objectNormal;
#endif
    worldPosition = modelMatrix * worldPosition;
    vec3 worldNormal = normalize( mat3( modelMatrix ) * objectNormal );
    vAmb = mix( uGround, uSky, 0.5 * worldNormal.y + 0.5 );
    vSun = uSunCol * max( dot( worldNormal, uSunDir ), 0.0 );
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    vec3 transformedNormal = normalize( ( viewMatrix * vec4( worldNormal, 0.0 ) ).xyz );
#include <shadowmap_vertex>
#include <fog_vertex>
}`;
// The shadow chunks are added to the source only for the shadow variant (fx 34): three resolves
// #include before the GLSL preprocessor, so an #ifdef would still leave their fetches in the text.
const VLIT_FRAG = shadow => `uniform sampler2D map;
uniform float uNight;
varying vec2 vTownUv;
varying vec3 vAmb;
varying vec3 vSun;
varying vec3 vTint;
#include <common>
#include <fog_pars_fragment>
${shadow ? `#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>` : ''}
void main() {
    vec4 texel = texture2D( map, vec2( vTownUv.x, vTownUv.y - step( 0.5, uNight ) * 0.5 ) );
    float glow = uNight * smoothstep( 0.25, 0.4, texel.r - texel.b );
    vec3 light = vAmb + vSun${shadow ? ' * getShadowMask()' : ''};
    gl_FragColor = vec4( texel.rgb * vTint * light + glow * vec3( 1.0, 0.78, 0.45 ), 1.0 );
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
// The vertex-lit material; light uniforms follow the scene's sun and hemisphere light (light()).
function vertexLit(T, atlas, night, shadow) {
    const L = shadow ? T.UniformsLib.lights : {};
    const mat = new T.ShaderMaterial({
        uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, L, {
            map: { value: null }, uSunDir: { value: new T.Vector3(0, 1, 0) }, uSunCol: { value: new T.Color(0, 0, 0) },
            uSky: { value: new T.Color(0.3, 0.3, 0.3) }, uGround: { value: new T.Color(0.1, 0.1, 0.1) } }]),
        vertexShader: VLIT_VERT, fragmentShader: VLIT_FRAG(shadow), vertexColors: true, fog: true, lights: !!shadow
    });
    mat.uniforms.map.value = atlas;
    mat.uniforms.uNight = night;
    return mat;
}
// Per frame, no allocation: sun direction and colour, sky/ground (hemisphere) over PI as r160 Lambert.
function light(mat, sunVector, sun, hemi) {
    const u = mat.uniforms;
    if (sunVector && sunVector.lengthSq() > 0) u.uSunDir.value.copy(sunVector).normalize();
    if (sun) u.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI);
    if (hemi) {
        u.uSky.value.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI);
        u.uGround.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity / Math.PI);
    }
}
export function installTown({ THREE: T, CANNON: C, scene, physicsWorld, def, heightAt, waterAt, roads, profile = '',
    material = null, sunVector = null, sunLight = null, laneMaterial = () => null, fx = townFx(profile), bodyCap = null }) {
    // L3-1: a town streams around its hub (index.js: the plan origin from towns/maps.js); the node otherwise.
    const [NX, NZ] = def.hub || def.node, device = profile.split('_')[0], { load, unload } = def.stream || TOWN;
    let state = 'idle', job = null, plan = null, kit = null, gen = 0, renderer = null, view = null, compiling = false, hemi = null;
    const night = { value: 0 };
    const stats = { builds: 0, disposals: 0, buildMs: 0, maxSliceMs: 0, maxStepMs: 0, maxStep: -1, showMs: 0, live: 0, peak: 0, created: 0, dropped: 0, ready: false };
    // ---- colliders: static boxes within TOWN.reach of the player or the driven car.
    let B = null, bodies = null, shapes = null, pool = [], live = [], order = null, dist = null;
    function setupColliders() {
        const list = plan.buildings;
        B = list.map(b => {
            const bottom = b.low - 0.5, top = b.baseY + b.h, hy = (top - bottom) / 2;
            return { x: b.x, z: b.z, y: bottom + hy, ry: b.ry, hx: b.w / 2, hy, hz: b.d / 2, arch: b.arch, r: Math.hypot(b.w, b.d) / 2 };
        });
        bodies = new Array(B.length).fill(null);
        shapes = new Map();
        order = new Int32Array(B.length);
        dist = new Float64Array(B.length);
        live = [];
    }
    function shapeFor(c) {
        const key = c.arch * 4096 + Math.round(c.hy * 20);
        let s = shapes.get(key);
        if (!s) shapes.set(key, s = new C.Box(new C.Vec3(c.hx, c.hy, c.hz)));
        return s;
    }
    function acquire(i) {
        if (live.length >= TOWN.maxBodies || bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; return; }
        const c = B[i];
        let body = pool.pop();
        if (!body) {
            body = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined });
            body.addShape(shapeFor(c));
            body.cityBlock = { x: 0, z: 0, margin: 0 };
            stats.created++;
        }
        body.shapes[0] = shapeFor(c);
        body.updateBoundingRadius();
        body.position.set(c.x, c.y, c.z);
        body.quaternion.setFromEuler(0, c.ry, 0);
        body.previousPosition.copy(body.position);
        body.interpolatedPosition.copy(body.position);
        body.aabbNeedsUpdate = true;
        body.cityBlock.x = Math.floor(c.x / 120); body.cityBlock.z = Math.floor(c.z / 120); body.cityBlock.margin = c.r + 1;
        body.townIndex = i;
        physicsWorld.addBody(body);
        bodies[i] = body;
        live.push(i);
        if (bodyCap) bodyCap.live++;
    }
    function release(slot) {
        const i = live[slot], body = bodies[i];
        physicsWorld.removeBody(body);
        bodies[i] = null;
        pool.push(body);
        live[slot] = live[live.length - 1];
        live.pop();
        if (bodyCap) bodyCap.live--;
    }
    let lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN;
    function colliders(x, z, u, v, force) {
        if (!B || fx & 128) return;
        if (!force && (x - lastX) ** 2 + (z - lastZ) ** 2 < 4 && (u - lastU) ** 2 + (v - lastV) ** 2 < 4) return;
        lastX = x; lastZ = z; lastU = u; lastV = v;
        const n = B.length;
        for (let i = 0; i < n; i++) {
            const c = B[i];
            dist[i] = Math.min(Math.hypot(c.x - x, c.z - z), Math.hypot(c.x - u, c.z - v)) - c.r;
        }
        for (let s = live.length - 1; s >= 0; s--) if (dist[live[s]] > TOWN.reach + TOWN.hysteresis) release(s);
        // Nearest first (insertion sort of the indices within reach), up to the cap.
        let m = 0;
        for (let i = 0; i < n; i++) {
            if (dist[i] > TOWN.reach || bodies[i]) continue;
            let j = m++;
            while (j > 0 && dist[order[j - 1]] > dist[i]) { order[j] = order[j - 1]; j--; }
            order[j] = i;
        }
        for (let k = 0; k < m; k++) acquire(order[k]);
        stats.live = live.length;
        stats.peak = Math.max(stats.peak, live.length);
    }
    function dropColliders() {
        for (let s = live.length - 1; s >= 0; s--) release(s);
        B = bodies = shapes = order = dist = null;
        pool = []; live = [];
        lastX = lastZ = lastU = lastV = NaN;
        stats.live = 0;
    }
    // ---- visuals
    function* buildSteps() {
        const it = planSteps(def, { roads, heightAt, waterAt });
        for (;;) { const r = it.next(); if (r.done) { plan = r.value; break; } yield; }
        setupColliders();
        yield;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = fx & 512 ? 1 : 512;
        const ctx = canvas.getContext('2d');
        if (fx & 512) { ctx.fillStyle = '#c8c4bc'; ctx.fillRect(0, 0, 1, 1); }
        else yield* paintAtlas(ctx);
        const atlas = new T.CanvasTexture(canvas);
        atlas.colorSpace = T.SRGBColorSpace;
        atlas.anisotropy = device === 'DESKTOP' ? 8 : device === 'TABLET' ? 4 : 2;
        const mat = fx & 32 ? vertexLit(T, atlas, night, !(fx & 1))
            : fx & 2 ? new T.MeshBasicMaterial({ map: atlas, vertexColors: true })
            : new T.MeshLambertMaterial({ map: atlas, vertexColors: true });
        if (!(fx & 34)) mat.onBeforeCompile = shader => {
            shader.uniforms.uNight = night;
            shader.fragmentShader = 'uniform float uNight;\n' + shader.fragmentShader
                .replace('#include <map_fragment>', `float townGlow = 0.0;
#ifdef USE_MAP
    vec4 sampledDiffuseColor = texture2D( map, vec2( vMapUv.x, vMapUv.y - step( 0.5, uNight ) * 0.5 ) );
    diffuseColor *= sampledDiffuseColor;
    townGlow = uNight * smoothstep( 0.25, 0.4, sampledDiffuseColor.r - sampledDiffuseColor.b );
#endif`)
                .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n    totalEmissiveRadiance += townGlow * vec3( 1.0, 0.78, 0.45 );');
        };
        mat.customProgramCacheKey = () => fx & 32 ? (fx & 1 ? 'w2town-vlit' : 'w2town-vlit-shadow') : fx & 2 ? 'w2town-basic' : 'w2town';
        yield;
        const group = new T.Group();
        group.name = 'W2 town ' + def.id;
        const byArch = ARCH.map(() => []);
        if (fx & 1024) byArch[A.houseA] = plan.buildings.filter((b, k) => !(k & 3));
        else {
            for (const b of plan.buildings) byArch[b.arch].push(b);
            for (const p of plan.props) byArch[p.arch].push(p);
        }
        const meshes = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), pos = new T.Vector3(), sc = new T.Vector3(), colr = new T.Color();
        const [ox, oz] = plan.origin, [ux, uz] = plan.u;
        const quarter = it => it.q ?? ((it.x - ox) * ux + (it.z - oz) * uz >= 0 ? 1 : 0) + ((it.x - ox) * -uz + (it.z - oz) * ux >= 0 ? 2 : 0);
        for (let a = 0; a < ARCH.length; a++) {
            let all = byArch[a];
            if (fx & 8) all = all.filter((it, k) => !(k & 1));
            if (!all.length) continue;
            const geo = makeArchetype(T, ARCH[a].id, def.palette);
            const parts = fx & 16 && !(fx & 1024) ? [0, 1, 2, 3].map(n => all.filter(it => quarter(it) === n)).filter(l => l.length) : [all];
            for (const list of parts) {
            const mesh = new T.InstancedMesh(geo, mat, list.length);
            mesh.name = 'W2 town ' + ARCH[a].id + (parts.length > 1 ? ' q' + quarter(list[0]) : '');
            mesh.receiveShadow = !(fx & 1);
            mesh.castShadow = false;
            mesh.matrixAutoUpdate = false;
            list.forEach((it, k) => {
                const s = it.s || 1;
                pos.set(it.x, it.baseY ?? it.y, it.z);
                q.setFromEuler(e.set(0, it.ry, 0));
                m4.compose(pos, q, sc.set(s, s, s));
                mesh.setMatrixAt(k, m4);
                colr.set(it.wall ?? 0xffffff).multiplyScalar(it.tint ?? 1);
                mesh.setColorAt(k, colr);
            });
            mesh.computeBoundingSphere();
            meshes.push(mesh);
            group.add(mesh);
            }
            yield;
        }
        const sg = streetGeometry(T, plan, heightAt);
        let r;
        while (!(r = sg.next()).done) yield;
        const streets = new T.Mesh(r.value, laneMaterial() || new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -2 }));
        streets.name = 'W2 town streets';
        streets.receiveShadow = true;
        streets.matrixAutoUpdate = false;
        streets.ownMaterial = streets.material !== laneMaterial();
        streets.visible = !(fx & (4 | 1024));
        group.add(streets);
        if (fx & 64) for (const o of group.children) o.visible = false;
        if (fx & 256) {
            for (const o of group.children) o.frustumCulled = false;
            streets.geometry.computeBoundingSphere();   // three sorts by it after the CPU copy is gone
        }
        group.matrixAutoUpdate = false;
        // T-032 MD: the kit is static; drop the CPU copies once uploaded (bounds are computed
        // above; dispose() and a rebuild are the only paths that touch them again).
        group.traverse(o => {
            const g = o.geometry;
            if (!g) return;
            for (const a of [...Object.values(g.attributes), g.index, o.instanceMatrix, o.instanceColor]) if (a) a.onUpload(dropArray);
        });
        kit = { group, meshes, streets, atlas, mat, canvas };
        yield;
    }
    function dispose() {
        gen++;
        job = null;
        if (kit) {
            scene.remove(kit.group);
            for (const m of kit.meshes) { m.geometry.dispose(); m.dispose(); }
            kit.streets.geometry.dispose();
            if (kit.streets.ownMaterial) kit.streets.material.dispose();
            kit.mat.dispose();
            kit.atlas.dispose();
            kit.canvas.width = kit.canvas.height = 0;
            kit = null;
        }
        dropColliders();
        plan = null;
        compiling = false;
        if (state !== 'idle') stats.disposals++;
        state = 'idle';
        stats.ready = false;
    }
    function show() {
        // Start the one town program off the frame (renderer.compile: with
        // KHR_parallel_shader_compile the link runs in the background); update() adds the group
        // once that program reports ready. Not compileAsync: its promise keeps polling every
        // material it saw (the shared lane material too) and throws if one is disposed meanwhile.
        const t = performance.now();
        if (!renderer || !renderer.compile) { scene.add(kit.group); stats.ready = true; return; }
        renderer.compile(kit.group, view, scene);
        stats.showMs = Math.max(stats.showMs, performance.now() - t);
        compiling = true;
    }
    function shown() {
        const program = renderer.properties.get(kit.mat).currentProgram;
        if (program && !program.isReady()) return;
        scene.add(kit.group);
        compiling = false;
        stats.ready = true;
    }
    // Run build steps for up to ms; the longest single step is kept for the slice budget.
    let stepNo = 0;
    function run(ms) {
        const start = performance.now();
        for (;;) {
            const a = performance.now(), r = job.next(), d = performance.now() - a;
            if (d > stats.maxStepMs) { stats.maxStepMs = d; stats.maxStep = stepNo; }
            stepNo++;
            if (r.done) { job = null; state = 'ready'; stats.builds++; stepNo = 0; break; }
            if (performance.now() - start > ms) break;
        }
        const t = performance.now() - start;
        stats.buildMs += t;
        stats.maxSliceMs = Math.max(stats.maxSliceMs, t);
    }
    // x, z: the player; u, v: the driven car (or the player again).
    function update(x, z, u = x, v = z, force = false) {
        const d = Math.min(Math.hypot(x - NX, z - NZ), Math.hypot(u - NX, v - NZ));
        if (d > unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') {
            if (d > load) return;
            state = 'building';
            job = buildSteps();
        }
        if (state === 'building') run(force ? Infinity : TOWN.sliceMs);
        // The program is compiled on the update after the last build slice (own frame).
        else if (state === 'ready' && kit && !stats.ready) compiling ? shown() : show();
        if (B) colliders(x, z, u, v, force);
        if (sunVector) night.value = Math.min(1, Math.max(0, (0.06 - sunVector.y) / 0.12));
        // fx 2: the unlit material follows the sun as one scalar (dark at night, full by day).
        if (kit && fx & 32) light(kit.mat, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)));
        else if (kit && fx & 2 && sunVector) kit.mat.color.setScalar(0.35 + 0.65 * Math.min(1, Math.max(0, sunVector.y * 2 + 0.2)));
    }
    return {
        update, dispose, night, fx,
        prime: (x, z) => update(x, z, x, z, true),
        // index.js calls this from scene.onBeforeRender: the renderer that compiles the town program.
        attach(r, camera) { renderer = r; view = camera; },
        get state() { return state; }, get plan() { return plan; }, get group() { return kit && kit.group; },
        get compiling() { return compiling; }, stats,
        liveBodies: () => live.map(i => bodies[i]), get bodyIndex() { return live.slice(); }, get colliders() { return B; }
    };
}
