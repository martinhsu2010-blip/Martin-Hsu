// T-032 L3b-1: the great river between the two cities, as data. One source for the terrain (carve), the
// water (water.js), swimming, the minimap, the walls and quays (banks.js), colliders and tools/world_preview.
// Pure and deterministic: no THREE, no DOM. Loaded by ../index.js only with ?cbd=1.
//
// World metres, +x east (downstream), +z south. Water level 0. The river runs from the foot of a weir
// (about x -565) to the old lagoon, whose eastern shore stays natural. North edge: the quay wall of
// downtown, z 345; south edge: a long curve, z 551 in the west to 598 in the east.
// Along each bank a local frame is used: u along the wall, v out over the water (axes.js: local x and z).
const unit = t => Math.min(1, Math.max(0, t));
const ss = (a, b, x) => { const t = unit((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export const TOP = 2.3616;                       // level of the walks: CBD base + CBD.walk
export const RIVER2S = { west: -524, east: 392, north: 345, walk: 12, lawn: 28, bed: 4.3 };
const { west: X0, east: X1, north: ZN } = RIVER2S;

// ---- south edge: cubic through these points (finite-difference tangents)
const SOUTH = [[-600, 537], [-524, 551], [-440, 563], [-340, 572], [-240, 577], [-140, 575], [-40, 569], [60, 568], [160, 574], [280, 586], [392, 598], [480, 606]];
const SLOPE = SOUTH.map((p, i) => { const a = SOUTH[Math.max(0, i - 1)], b = SOUTH[Math.min(SOUTH.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
const segment = x => { let i = 0; while (i < SOUTH.length - 2 && SOUTH[i + 1][0] <= x) i++; return i; };
export function south(x) {
    const i = segment(x), a = SOUTH[i], b = SOUTH[i + 1], h = b[0] - a[0], t = unit((x - a[0]) / h), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * SLOPE[i] + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * SLOPE[i + 1];
}
export function southSlope(x) {
    const i = segment(x), a = SOUTH[i], b = SOUTH[i + 1], h = b[0] - a[0], t = unit((x - a[0]) / h);
    return (6 * t * t - 6 * t) * (a[1] - b[1]) / h + (3 * t * t - 4 * t + 1) * SLOPE[i] + (3 * t * t - 2 * t) * SLOPE[i + 1];
}
export const middle = x => (ZN + south(x)) / 2;
// The frame of a bank at x: a point of the wall, the normal over the water, and ry with local z = normal.
export function frame(side, x) {
    if (side === 'N') return { x, z: ZN, nx: 0, nz: 1, ry: 0 };
    const m = southSlope(x), l = Math.sqrt(1 + m * m);
    return { x, z: south(x), nx: m / l, nz: -1 / l, ry: Math.atan2(m, -1) };
}

// ---- the weir: a fan of concentric steps about (x, z); r0 the crest, r1 the foot.
export const WEIR = { x: -645.3, z: 415.6, phi: 20 * Math.PI / 180, half: 36 * Math.PI / 180, r0: 45, r1: 80.2, steps: 8, tread: 4.4, rise: 0.5, lip: 4, side: 9, from: -622 };
const polar = (x, z) => { const dx = x - WEIR.x, dz = z - WEIR.z, r = Math.sqrt(dx * dx + dz * dz); let a = Math.atan2(dz, dx) - WEIR.phi; if (a > Math.PI) a -= 2 * Math.PI; else if (a < -Math.PI) a += 2 * Math.PI; return [r, a]; };
export const fan = (r, a) => [WEIR.x + r * Math.cos(WEIR.phi + a), WEIR.z + r * Math.sin(WEIR.phi + a)];
// Top of the stone at radius r (the last 0.7 m of a tread climbs to the next one, so nobody is thrown up a step).
export function weirStep(r) {
    const s = (r - WEIR.r0) / WEIR.tread, k = Math.floor(s), f = (s - k) * WEIR.tread;
    return WEIR.lip - WEIR.rise * (Math.min(WEIR.steps, k) + unit(f / 0.7));
}
export const weirSide = r => mix(4.2, 2.3, unit((r - 43) / 43));   // the stone terraces beside the steps

// ---- natural shores between the weir and the walls
const bezier = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, s = 1 - t; return [0, 1].map(i => s * s * s * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t * t * t * d[i]); });
export const SHORE = {
    N: bezier([X0, ZN], [-556, ZN - 1], [-560, 372], fan(WEIR.r1 + 2, -WEIR.half), 12),
    S: bezier(fan(WEIR.r1 + 2, WEIR.half), [-592, 520], [-556, 543], [X0, south(X0)], 14)
};
const FOOT = Array.from({ length: 13 }, (_, k) => fan(WEIR.r1, WEIR.half * (k / 6 - 1)));
function toLine(P, x, z) {
    let best = Infinity;
    for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, t = unit(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), u = x - ax - t * dx, w = z - az - t * dz;
        best = Math.min(best, u * u + w * w);
    }
    return Math.sqrt(best);
}
const BASIN = [[-440, ZN], ...SHORE.N, ...FOOT, ...SHORE.S, [-480, south(-480)], [-440, south(-440)]];
function within(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i]; if ((a[1] > z) !== (b[1] > z) && x - a[0] < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) c = !c; } return c; }
// Distance to the wall lines, positive over the water (east of the basin; the wall is all but straight).
const toWalls = (x, z) => { const m = southSlope(x), d = Math.min(z - ZN, (south(x) - z) / Math.sqrt(1 + m * m)); return x < X0 && d > 0 ? Math.hypot(d, X0 - x) : d; };
// Metres to the nearest wall, weir foot or island, for foam and colour (the natural shores fade by depth).
export function toStone(x, z) {
    const wall = x > X1 ? Math.min(Math.hypot(x - X1, z - ZN), Math.hypot(x - X1, z - south(X1))) : x > X0 ? toWalls(x, z) : z > ZN && z < south(x) ? toWalls(x, z) : 60;
    return Math.min(wall, x < -470 ? toLine(FOOT, x, z) : 60, -onIsland(x, z));
}
// Is (x, z) water of this river (its level sheet)?
export function wet(x, z) {
    if (x < -470) return x > -622 && z > 335 && z < 560 && within(BASIN, x, z);
    return x <= X1 && z > ZN && z < south(x);
}

// ---- the island: a lens between two arcs, bows up and down the river
export const ISLAND = { x: -250, z: 461, a: 60, b: 17.5, top: 1.7 };
const IR = (ISLAND.a ** 2 + ISLAND.b ** 2) / (2 * ISLAND.b);
export const islandHalf = dx => Math.abs(dx) >= ISLAND.a ? 0 : Math.sqrt(IR * IR - dx * dx) - IR + ISLAND.b;
// Distance to its edge, positive on the island.
export const onIsland = (x, z) => { const dx = x - ISLAND.x, dz = Math.abs(z - ISLAND.z) + IR - ISLAND.b; return IR - Math.sqrt(dx * dx + dz * dz); };

// ---- terrain: the height under this river at (x, z), given the natural height h. Under walks, steps and
// the island's rim it is lower than the stone, so that no coarse terrain cell shows through them.
export const SHEET = { x0: -625, x1: 480, z0: 322, z1: 650 };   // where the level sheet is drawn (water.js)
export const BOX = { x0: -640, x1: 436, z0: 326, z1: 690 };
const deep = d => 2.3 + (RIVER2S.bed - 2.3) * ss(4, 60, d);   // at d metres from a wall
export function carve(x, z, h) {
    if (x <= BOX.x0 || x >= BOX.x1 || z <= BOX.z0 || z >= BOX.z1) return h;
    const [r, a] = polar(x, z), beside = r * (Math.abs(a) - WEIR.half);
    let y;
    if (x < -470) {
        const inside = within(BASIN, x, z), nat = Math.min(toLine(SHORE.N, x, z), toLine(SHORE.S, x, z));
        if (inside) {
            const wall = Math.min(toLine(FOOT, x, z), toWalls(x, z));
            y = -Math.min(RIVER2S.bed * (1 - Math.exp(-(nat + 2.2 * Math.max(0, x + 532)) / 9)), deep(wall));   // no shoal at the ends of the walls
        } else {
            const foot = toLine(FOOT, x, z), d = Math.min(nat, foot), t = 1 - unit(d / 26), bank = Math.max(0.05, h * (1 - t * t));
            y = bank;
            // The walk is hollow from its end wall on; the lawn behind it is level a little further west.
            if (x > -548) y = mix(bank, behind(x, z, h), mix(ss(-526, -520, x), ss(-548, -526, x), z > 450 ? ss(9, 13, z - south(x)) : 0));
            if (r < 92 && r > 43.5 && beside < 20 && Math.abs(a) < 2) { const under = r < WEIR.r1 + 3 ? Math.min(WEIR.lip - (r - WEIR.r0) * WEIR.rise / WEIR.tread, 3.6) - 1 : 0.4; y = Math.min(y, mix(mix(under, weirSide(r) - 0.45, ss(5, 9.5, beside)), Math.max(y, 0.1), ss(10.5, 22, beside))); }
        }
    } else {
        const d = toWalls(x, z);
        if (d >= 0) y = -deep(d);
        else y = behind(x, z, h);
    }
    const di = onIsland(x, z);
    if (di > -1) y = mix(y, 1.2, ss(3, 10, di));
    // The natural lagoon takes over east of the walls.
    y = mix(y, h, ss(396, 432, x));
    return Math.abs(y) < 0.02 ? (y < 0 ? -0.02 : 0.02) : y;
}
// Land behind a wall: hollow under the walk, level under the lawn, then the natural ground again.
function behind(x, z, h) {
    if (z < 450) { const d = ZN - z; return d < 6 ? -2.2 : Math.min(mix(-2.2, h - 0.12 * (1 - ss(13, 17, d)), unit((d - 6) / 7)), h); }
    const m = southSlope(x), d = (z - south(x)) / Math.sqrt(1 + m * m);
    return d < 6 ? -2.2 : mix(mix(-2.2, 2.15, unit((d - 6) / 6)), mix(mix(h, 2.15, ss(-560, -522, x)), h, ss(30, 84, d)), ss(13, 34, d));
}

// ---- features along the walls. x: centre; dir: which way (along u) a flight descends.
// 4 m railing panels are left out over [open]: local u ranges.
const FLIGHT = { run: 6.8, low: -1.95, wide: 1.8 };
const at = (kind, side, x, more = {}) => { const f = frame(side, x); return { kind, side, ...f, ...more }; };
export const LOWER = { y: 0.8, deep: 6, run: 4.8 }, PIER = { y: 0.9, ramp: 7.5, out: 17, head: 5, half: 9 }, GRAND = { run: 9, low: -1.95 }, ROUND = 8;
const N = (kind, x, more) => at(kind, 'N', x, more), S = (kind, x, more) => at(kind, 'S', x, more);
export const FEATURES = [
    N('stairs', -508, { dir: 1 }), N('stairs', -468, { dir: -1 }), N('round', -440), N('grand', -400, { half: 12 }), N('pier', -330, { hut: 0 }), N('lower', -248, { half: 26 }), N('round', -180), N('grand', -120, { half: 16 }),
    N('pier', -42, { hut: 1 }), N('lower', 40, { half: 26 }), N('grand', 120, { half: 12 }), N('round', 184), N('stairs', 212, { dir: 1 }), N('pier', 274, { hut: 2 }), N('stairs', 344, { dir: -1 }),
    S('stairs', -506, { dir: -1 }), S('pier', -440, { hut: 2 }), S('grand', -362, { half: 12 }), S('round', -296), S('stairs', -268, { dir: 1 }), S('lower', -196, { half: 28 }), S('grand', -96, { half: 16 }),
    S('pier', -16, { hut: 1 }), S('round', 48), S('stairs', 74, { dir: -1 }), S('lower', 146, { half: 26 }), S('grand', 238, { half: 12 }), S('pier', 312, { hut: 0 }), S('stairs', 370, { dir: 1 })
];
export const BASTION = { N: { x: 381, z: 334.5, r: 14 }, S: { x: 396, z: 607, r: 14 } };
export const local = (f, x, z) => { const dx = x - f.x, dz = z - f.z, c = Math.cos(f.ry), s = Math.sin(f.ry); return [dx * c - dz * s, dx * s + dz * c]; };
export const world = (f, u, v) => { const c = Math.cos(f.ry), s = Math.sin(f.ry); return [f.x + u * c + v * s, f.z - u * s + v * c]; };
// Openings of the railing on the wall.
export function openings(f) {
    if (f.kind === 'stairs') return [[f.dir > 0 ? -4 : 0, f.dir > 0 ? 0 : 4]];
    if (f.kind === 'grand') return [[-f.half, f.half]];
    if (f.kind === 'pier') return [[-2, 2]];
    if (f.kind === 'round') return [[-ROUND, ROUND]];
    return [[-f.half - LOWER.run - 4, -f.half - LOWER.run], [f.half + LOWER.run, f.half + LOWER.run + 4]];
}
// Walking surfaces of a feature in its frame: [u0, u1, v0, v1, height at u0, height at u1] along u, or with
// a seventh number 1 the heights are at v0 and v1. Later ones never overlap earlier ones.
const surfaces = f => {
    const F = FLIGHT, mirror = (d, r) => d > 0 ? r : [-r[1], -r[0], r[2], r[3], r[5], r[4]];
    if (f.kind === 'stairs') return [mirror(f.dir, [-4, 0, -0.1, F.wide, TOP, TOP]), mirror(f.dir, [0, F.run, -0.1, F.wide, TOP, F.low]), mirror(f.dir, [F.run, F.run + 0.8, -0.1, F.wide, F.low, F.low])];
    if (f.kind === 'grand') return [[-f.half, f.half, -0.1, 0.6, TOP, TOP], [-f.half, f.half, 0.6, GRAND.run, TOP, GRAND.low, 1], [-f.half, f.half, GRAND.run, GRAND.run + 0.8, GRAND.low, GRAND.low]];
    if (f.kind === 'pier') {
        const { y, ramp, out, head, half: h } = PIER;
        return [[-2, 2, -0.1, ramp, TOP, y, 1], [-2, 2, ramp, out, y, y], [-h, h, out, out + head, y, y], [h, h + F.run, out + head - F.wide, out + head, y, F.low + 0.1], [-h - F.run, -h, out + head - F.wide, out + head, F.low + 0.1, y]];
    }
    if (f.kind === 'lower') { const h = f.half, q = LOWER; return [[-h, h, -0.1, q.deep, q.y, q.y], ...[1, -1].flatMap(d => [mirror(d, [h, h + q.run, -0.1, 2.4, q.y, TOP]), mirror(d, [h + q.run, h + q.run + 4, -0.1, 2.4, TOP, TOP]), mirror(d, [h, h + F.run, q.deep - F.wide, q.deep, q.y, F.low])])]; }
    return [];
};
for (const f of FEATURES) {
    f.floors = surfaces(f);
    f.reach = f.kind === 'round' ? ROUND + 1 : Math.max(...f.floors.map(r => Math.hypot(Math.max(-r[0], r[1]), r[3])));
}

// The island's walks: flights to the water on both sides of it.
export const LANDINGS = [[-27, 1, 1], [27, -1, 1], [-27, 1, -1], [27, -1, -1]].map(([dx, dir, s]) => {
    // Parallel to the rim: v points away from the island.
    const z = ISLAND.z + s * islandHalf(dx), a = Math.atan2(dx, (IR - ISLAND.b + islandHalf(dx)) * s), f = { kind: 'landing', side: 'I', x: ISLAND.x + dx, z, ry: a, nx: Math.sin(a), nz: Math.cos(a), dir };
    const F = FLIGHT, low = -1.95, m = r => dir > 0 ? r : [-r[1], -r[0], r[2], r[3], r[5], r[4]];
    f.floors = [m([-3, 0, -0.6, F.wide, ISLAND.top, ISLAND.top]), m([0, F.run - 0.6, -0.1, F.wide, ISLAND.top, low]), m([F.run - 0.6, F.run + 0.2, -0.1, F.wide, low, low])];
    f.reach = 8;
    return f;
});
const ALL = [...FEATURES, ...LANDINGS];
// Where a swimmer walks out: the foot of every flight, and the natural shores at the ends of the walls.
export const EXITS = ALL.flatMap(f => f.floors.filter(r => Math.min(r[4], r[5]) < -1.5 && r[4] !== r[5]).map(r => {
    const low = r[6] ? r[3] - 0.4 : (r[2] + r[3]) / 2, u = r[6] ? 0 : r[4] < r[5] ? r[0] + 0.4 : r[1] - 0.4, [x, z] = world(f, u, low), top = r[6] ? [0, r[2] - 0.4] : [r[4] < r[5] ? r[1] + 0.6 : r[0] - 0.6, low], [tx, tz] = world(f, ...top);
    return { side: f.side, kind: f.kind, x, z, tx, tz, half: r[6] ? f.half : 0, y: Math.max(r[4], r[5]) };
}));

// Buckets of 32 m, so that a query looks at one or two features.
const cells = new Map(), KEY = (x, z) => Math.floor(x / 32) * 4096 + Math.floor(z / 32);
for (const f of ALL) for (let i = Math.floor((f.x - f.reach) / 32); i <= Math.floor((f.x + f.reach) / 32); i++) for (let j = Math.floor((f.z - f.reach) / 32); j <= Math.floor((f.z + f.reach) / 32); j++) { const k = i * 4096 + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(f); }
const near = (yTop, yRef) => !(yTop > yRef + 0.3);   // yRef: centre of the body; undefined accepts any
// The highest walking surface of stone or timber at (x, z) not above the body at yRef, or null.
export function floorAt(x, z, yRef) {
    if (x < -640 || x > 412 || z < 320 || z > 632) return null;
    let best = null;
    const list = cells.get(KEY(x, z));
    if (list) for (let i = 0; i < list.length; i++) {
        const f = list[i], c = Math.cos(f.ry), s = Math.sin(f.ry), dx = x - f.x, dz = z - f.z, u = dx * c - dz * s, v = dx * s + dz * c;
        if (f.kind === 'round') { if (v > -0.1 && u * u + v * v < ROUND * ROUND && near(TOP, yRef)) best = TOP; continue; }
        for (let k = 0; k < f.floors.length; k++) {
            const r = f.floors[k];
            if (u < r[0] || u > r[1] || v < r[2] || v > r[3]) continue;
            const y = r[6] ? mix(r[4], r[5], (v - r[2]) / (r[3] - r[2])) : mix(r[4], r[5], (u - r[0]) / (r[1] - r[0]));
            if (near(y, yRef) && (best === null || y > best)) best = y;
        }
    }
    if (near(TOP, yRef)) {
        if (z > 450) {
            const m = southSlope(x), d = (z - south(x)) / Math.sqrt(1 + m * m), b = BASTION.S;
            if (x >= X0 && x <= X1 && d >= 0 && d <= RIVER2S.walk + 0.4) return TOP;
            if ((x - b.x) ** 2 + (z - b.z) ** 2 < b.r ** 2) return TOP;
        } else {
            const b = BASTION.N;
            if (x >= X0 && x <= X1 && z <= ZN && z >= ZN - RIVER2S.walk && x < -358) return TOP;
            if (x > 350 && (x - b.x) ** 2 + (z - b.z) ** 2 < b.r ** 2) return TOP;
        }
    }
    if (best !== null) return best;
    if (onIsland(x, z) > 0) return near(ISLAND.top, yRef) ? ISLAND.top : null;
    if (x < -560) {
        const [r, a] = polar(x, z), beside = r * (Math.abs(a) - WEIR.half);
        if (r >= WEIR.r0 && r <= WEIR.r1 && beside <= 0) return weirStep(r);
        if (r >= 43 && r <= 86 && beside > 0 && beside <= WEIR.side && Math.abs(a) < 2) { const y = weirSide(r); return near(y, yRef) ? y : null; }
    }
    return null;
}

// ---- water: what waterAt (../water.js) needs on and around the weir, and the depth over steps.
// Writes the record and returns true; null: dry (the land under a walk is lower than the river); false: the
// ordinary rules apply.
function dry(x, z, list) {
    if (x >= X0 && x <= X1 + 6 && (z < ZN ? z > ZN - 24 : z > south(x) && z < south(x) + 20)) return true;
    if (onIsland(x, z) > 0) return true;
    for (const b of [BASTION.N, BASTION.S]) if ((x - b.x) ** 2 + (z - b.z) ** 2 < b.r ** 2) return true;
    if (list) for (const f of list) {
        const c = Math.cos(f.ry), s = Math.sin(f.ry), dx = x - f.x, dz = z - f.z, u = dx * c - dz * s, v = dx * s + dz * c;
        if (f.kind === 'round' ? v > 0 && u * u + v * v < ROUND * ROUND : f.kind !== 'pier' && f.floors.some(r => r[4] === r[5] && r[4] > 0 && u > r[0] && u < r[1] && v > r[2] && v < r[3])) return true;
    }
    return false;
}
export function waterAt(x, z, heightAt, out) {
    if (x < WEIR.from || x > 412 || z < 318 || z > 634) return false;
    if (x < -560) {
        const [r, a] = polar(x, z);
        if (r <= WEIR.r1 && Math.abs(a) <= WEIR.half) {
            const stone = r >= WEIR.r0 ? weirStep(r) : null, level = stone === null ? 4.15 : Math.max(0, stone + 0.18);
            out.level = level; out.depth = level - (stone === null ? Math.min(level - 0.1, heightAt(x, z)) : stone);
            out.flow[0] = Math.cos(WEIR.phi + a); out.flow[1] = Math.sin(WEIR.phi + a);
            out.kind = stone === null ? 'river' : 'fall';
            return true;
        }
    }
    const list = cells.get(KEY(x, z)), h = heightAt(x, z);
    if (h >= 0) return false;
    if (dry(x, z, list)) return null;
    if (!list) return false;
    const y = floorAt(x, z, 0.4);   // a flight under water carries the player
    if (y === null || y <= h) return false;
    if (y >= 0) return false;
    out.level = 0; out.depth = -y; out.flow[0] = out.flow[1] = 0; out.kind = 'sea';
    return true;
}
// The current that carries a swimmer: 0.7 m/s in the middle, none near the banks and the island.
export function current(x, z, dir) {
    if (!wet(x, z)) return 0;
    const e = x < -470 ? Math.min(toLine(SHORE.N, x, z), toLine(SHORE.S, x, z)) : toWalls(x, z), m = southSlope(x) * unit((z - ZN) / (south(x) - ZN)), l = Math.sqrt(1 + m * m);
    dir[0] = 1 / l; dir[1] = m / l;
    return 0.7 * ss(8, 40, e) * ss(4, 16, -onIsland(x, z)) * (1 - ss(300, 392, x));
}

// ---- boats: [design, x, z, ry (0: bow towards +z), scale of its colours]
const along = (side, x, out, turn = 0) => { const f = frame(side, x); return [f.x + f.nx * out, f.z + f.nz * out, f.ry + Math.PI / 2 + turn]; };
export const HULL = { peniche: [17, 2.5, 1.35], cafe: [13, 2.8, 1.2], tjalk: [11.5, 2.3, 1.2], launch: [5.4, 1.35, 0.85], sloop: [3.9, 1.1, 0.7], skiff: [2.1, 0.68, 0.35], tour: [15.5, 2.7, 1.05] };   // half length, half beam, height of the deck
export const BOATS = [
    ['peniche', ...along('N', -262, 8.8), 0], ['launch', ...along('N', -232, 7.7), 1], ['cafe', ...along('N', 50, 9.1), 0], ['launch', ...along('N', 24, 7.7, Math.PI), 2],
    ['skiff', ...along('N', -322, 26.4, 0.2), 0], ['sloop', ...along('N', -330, 23.7), 1], ['peniche', ...along('N', 153.5, 4.8, Math.PI), 1], ['launch', ...along('N', 270, 23.6), 0],
    ['tjalk', ...along('S', -208, 8.6), 0], ['sloop', ...along('S', -180, 7.4, Math.PI), 2], ['peniche', ...along('S', 158, 8.8), 2], ['launch', ...along('S', 130, 7.7), 1],
    ['skiff', ...along('S', -436, 24.6), 1], ['skiff', ...along('S', -443, 24.7, 0.1), 2], ['tjalk', ...along('S', 316, 24.8), 1], ['sloop', ...along('S', 88, 3.4), 0]
];
export const BUOYS = [[-470, 408, 0], [-470, 494, 1], [-342, 430, 0], [-342, 492, 1], [-164, 430, 0], [-164, 492, 1], [120, 420, 0], [120, 505, 1], [330, 420, 0], [330, 520, 1]];
// The loop of the tour boats: north of the island downstream, back on its south side.
export const LOOP = [[-430, 428], [-350, 405], [-250, 402], [-150, 408], [-30, 412], [100, 408], [230, 410], [310, 428], [330, 465], [300, 502], [220, 518], [100, 515], [-40, 515], [-150, 520], [-250, 524], [-350, 512], [-430, 490], [-455, 458]];

// ---- planting and furniture: [kind, x, z, ry, y above CBD base, size], for the pools of the city (../cbd).
const ROW = 10;
export function props(base, heightAt) {
    const out = [], up = TOP - base, put = (kind, x, z, ry = 0, y = up, size = 1) => out.push([kind, x, y, z, ry, size]);
    const blocked = (side, x, m) => FEATURES.some(f => f.side === side && openings(f).some(([a, b]) => { const e = side === 'N' ? 1 : -1, p = f.x + Math.min(a * e, b * e), q = f.x + Math.max(a * e, b * e); return x > p - m && x < q + m; }));
    // South bank: planes in two rows, lamps and benches between them; poplars and blossom behind the lawn.
    const bank = (side, x, back) => { const f = frame(side, x); return [f.x - f.nx * back, f.z - f.nz * back, f.ry]; };
    for (let x = X0 + 8, k = 0; x < X1 - 14; x += ROW, k++) {
        const lamp = k % 3 === 2, [ax, az, ry] = bank('S', x, 3.4), [bx, bz] = bank('S', x + 5, 9.6);
        if (!blocked('S', x, 1)) { if (lamp) put('lamp', ax, az, ry + Math.PI); else put('tree', ax, az); }
        if (k % 2) put('tree', bx, bz); else { const [sx, sz] = bank('S', x + 5, 4.6); if (!blocked('S', x + 5, 1.5)) put('bench', sx, sz, ry, up, 1); if (k % 8 === 2) put('bin', bx, bz, ry); else if (k % 4 === 0) put('lamp', bx, bz, ry, up, 2); }
        const s = Math.sin(x * 0.37) * 2, [px, pz] = bank('S', x + s, 25.5 + s);
        if (k % 9 < 4) put('tree', px, pz, 0, 2.2 - base, 2); else if (k % 9 > 5) put('tree', px, pz, 0, 2.2 - base, k % 2 ? 3 : 1);
    }
    // North bank west of the old quay: as on the quay itself.
    for (let x = X0 + 8, k = 0; x < -362; x += ROW, k++) {
        if (!blocked('N', x, 1)) { if (k % 3 === 2) put('lamp', x, ZN - 3, 0); else put('tree', x, ZN - 3.4); }
        if (k % 2) put('tree', x + 5, ZN - 9.6); else if (!blocked('N', x + 5, 1.5)) put('bench', x + 5, ZN - 4.6, 0);
        if (k % 4 === 0) put('tree', x + 4, ZN - 17.5, 0, 2.55 - base, 2);
    }
    // Railing panels along both walls, 4 m each.
    const rail = (side, x) => { const f = frame(side, x); if (!blocked(side, x, 0.01) && !(side === 'N' && x > BASTION.N.x - 13) && !(side === 'S' && x > BASTION.S.x - 11)) put('rail', f.x - f.nx * 0.3, f.z - f.nz * 0.3, f.ry); };
    for (let x = X0 + 2; x < X1; x += 4) rail('N', x);
    for (let x = X0 + 2; x < X1; x += 4 / Math.sqrt(1 + southSlope(x) ** 2)) rail('S', x);
    // The features.
    for (const f of FEATURES) {
        const p = (kind, u, v, turn = 0, y = up, size = 1) => put(kind, ...world(f, u, v), f.ry + turn, y, size), low = LOWER.y - base, deck = PIER.y - base;
        if (f.kind === 'round') { p('tree', 0, 1.6, 0, up + 0.45, 3); for (const s of [-1, 1]) p('bench', s * 5.4, 3.4, s * 0.9, up, 2); }
        if (f.kind === 'lower') { for (const u of [-f.half + 3, 0, f.half - 3]) p('lamp', u, 0.8, 0, low, 2); for (const u of [-14, 13]) p('bench', u, 1, 0, low, 2); for (let u = -f.half + 5; u < f.half; u += 10) p('bollard', u, LOWER.deep - 0.5, 0, low); }
        if (f.kind === 'grand') for (const s of [-1, 1]) p('lamp', s * (f.half + 0.6), 0.9, 0, up + 0.85, 2);
        if (f.kind === 'pier') { for (const s of [-1, 1]) { p('lamp', s * (PIER.half - 0.7), PIER.out + 0.6, 0, deck, 2); p('bollard', s * 5, PIER.out + PIER.head - 0.4, 0, deck); } p('bench', 4.6, PIER.out + 1, 0, deck, 2); }
    }
    for (const side of ['N', 'S']) { const b = BASTION[side], g = side === 'N' ? 0 : Math.PI; put('tree', b.x, b.z, 0, up + 0.45, 1); for (const a of [-0.9, 0, 0.9]) { const t = g + a + (side === 'N' ? 0.5 : -0.5); put('bench', b.x + 9 * Math.sin(t), b.z + 9 * Math.cos(t), t, up, 2); put('lamp', b.x + 11.8 * Math.sin(t + 0.45), b.z + 11.8 * Math.cos(t + 0.45), t, up, 2); } }
    // The island: willows at the bows, planes and blossom on the lawn, lanterns and seats on the walk.
    const top = ISLAND.top - base, I = (kind, dx, dz, ry = 0, size = 1) => put(kind, ISLAND.x + dx, ISLAND.z + dz, ry, top, size);
    for (const s of [-1, 1]) {
        I('tree', s * 47, 0, 0, 4); I('tree', s * 40, 3.4, 0, 4); I('tree', s * 38, -3.6, 0, 1); I('tree', s * 32, 5, 0, 3); I('tree', s * 30, -5.5, 0, 1); I('tree', s * 23, 7.5, 0, 1); I('tree', s * 22, -8, 0, 3); I('tree', s * 15, 9.5, 0, 1); I('tree', s * 14.5, -9.8, 0, 1); I('tree', s * 53, 0.4, 0, 1);
        for (const dx of [10, 34]) for (const q of [-1, 1]) I('lamp', s * dx, q * (islandHalf(dx) - 1.1), q > 0 ? 0 : Math.PI, 2);
        for (const q of [-1, 1]) I('bench', s * 8, q * 14.4, q > 0 ? 0 : Math.PI, 2);
    }
    // Trees and willows on the natural shores.
    const tree = (x, z, size) => put('tree', x, z, 0, heightAt(x, z) - base - 0.1, size);
    const shore = (P, t, back, size) => { const i = Math.min(P.length - 2, Math.floor(t * (P.length - 1))), a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], f = t * (P.length - 1) - i, x = mix(a[0], b[0], f) - n[0] * back, z = mix(a[1], b[1], f) - n[1] * back; return [x, z, size]; };
    for (const [t, back, size] of [[0.2, 12, 4], [0.38, 20, 1], [0.55, 10, 4], [0.72, 18, 1], [0.3, 30, 2], [0.5, 33, 1]]) tree(...shore(SHORE.N, t, back, size));
    for (const [t, back, size] of [[0.12, 14, 1], [0.27, 9, 4], [0.4, 18, 1], [0.52, 10, 4], [0.66, 22, 2], [0.76, 11, 4], [0.88, 17, 1], [0.35, 32, 1], [0.6, 36, 2]]) tree(...shore(SHORE.S, t, back, size));
    for (const [x, z, size] of [[412, 330, 4], [428, 322, 1], [446, 332, 1], [458, 352, 4], [466, 380, 1], [470, 420, 2], [468, 460, 1], [462, 500, 4], [468, 540, 1], [456, 580, 4], [440, 618, 1], [424, 626, 2], [476, 400, 1], [480, 520, 2]]) tree(x, z, size);
    return out;
}

// ---- where a drowned car is put back: every 40 m on both walks, clear of trees and benches
export const TOW = [];
for (let x = X0 + 20; x < X1 - 30; x += 40) for (const side of ['N', 'S']) { const f = frame(side, x + 3), back = side === 'N' && x > -362 ? 13.5 : 6.5; TOW.push({ x: f.x - f.nx * back, y: TOP, z: f.z - f.nz * back, yaw: f.ry + Math.PI / 2 }); }
// Null outside the river: then ../swim.js searches the natural shore as everywhere else.
export function landing(x, z) { if (!(x > -622 && x < 440 && z > 326 && z < 640)) return null; let best = TOW[0], bd = Infinity; for (const p of TOW) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = p; } } return best; }

// ---- colliders: [x, y, z, half u, half y, half v, ry] in groups of about 60 m; heights from the water.
export function solids() {
    const out = [], prisms = [], box = (x, z, hx, hz, y0, y1, ry = 0) => out.push([x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz, ry]);
    const disc = (x, z, r, n) => Array.from({ length: n }, (_, k) => { const a = k * 2 * Math.PI / n; return [x + r * Math.sin(a), z + r * Math.cos(a)]; });
    const D = -5.2;
    // Both walls with the slab of the walk behind them.
    for (const side of ['N', 'S']) for (let x = X0; x < X1 - 1; x += 16) {
        const x1 = Math.min(X1, x + 16), m = (x + x1) / 2, p = frame(side, x), q = frame(side, x1), ry = side === 'N' ? 0 : Math.atan2(-(q.z - p.z), q.x - p.x), l = Math.hypot(q.x - p.x, q.z - p.z) / 2, s = side === 'N' ? -1 : 1, cx = (p.x + q.x) / 2, cz = (p.z + q.z) / 2, nx = Math.sin(ry) * s, nz = Math.cos(ry) * s;
        box(cx + nx * 0.6, cz + nz * 0.6, l + 0.05, 0.6, D, TOP - 0.1, ry);
        const w = side === 'N' && m > -360 ? 19 : RIVER2S.walk; box(cx + nx * (w / 2 + 0.6), cz + nz * (w / 2 + 0.6), l + 0.05, w / 2 - 0.3, TOP - 1.1, TOP - 0.1, ry);
    }
    // The west ends of the walls.
    box(X0 + 0.3, ZN - 6, 0.3, 6, D, TOP - 0.1); { const f = frame('S', X0); box(f.x - f.nx * 6 + 0.3, f.z - f.nz * 6, 0.3, 6, D, TOP - 0.1, f.ry); }
    for (const f of ALL) {
        const put = (u, v, hu, hv, y0, y1, turn = 0) => { const [x, z] = world(f, u, v); box(x, z, hu, hv, y0, y1, f.ry + turn); };
        if (f.kind === 'round') {
            prisms.push([Array.from({ length: 10 }, (_, k) => { const a = Math.PI * (k / 9 - 0.5); return world(f, ROUND * Math.sin(a), ROUND * Math.cos(a)); }), D, TOP - 0.1]);
            for (let k = 0; k < 8; k++) { const a = Math.PI * ((k + 0.5) / 8 - 0.5), r = ROUND - 0.25; put(r * Math.sin(a), r * Math.cos(a), r * Math.PI / 16 + 0.08, 0.2, TOP, TOP + 1.05, a); }
            put(0, 1.6, 1.4, 1.4, TOP, TOP + 0.5);
            continue;
        }
        for (const r of f.floors) {
            const [u0, u1, v0, v1, a, b, across] = r, timber = f.kind === 'pier';
            if (a === b) { put((u0 + u1) / 2, (v0 + v1) / 2, (u1 - u0) / 2, (v1 - v0) / 2, timber ? a - 0.45 : D, a - 0.1); continue; }
            // A flight in six pieces, each a little below its lowest step.
            for (let k = 0; k < 6; k++) {
                const p = k / 6, q = (k + 1) / 6, y = Math.min(mix(a, b, p), mix(a, b, q)) - 0.12;
                if (across) put((u0 + u1) / 2, mix(v0, v1, (p + q) / 2), (u1 - u0) / 2, (v1 - v0) / 12, timber ? y - 0.35 : D, y);
                else put(mix(u0, u1, (p + q) / 2), (v0 + v1) / 2, (u1 - u0) / 12, (v1 - v0) / 2, timber ? y - 0.35 : D, y);
            }
        }
        if (f.kind === 'grand') for (const s of [-1, 1]) put(s * (f.half + 0.6), GRAND.run / 2, 0.6, GRAND.run / 2, D, TOP + 0.6);
        if (f.kind === 'pier') {
            const P = PIER;
            for (const [u, v] of [[-1.7, 9], [1.7, 9], [-1.7, 15], [1.7, 15], [-8.5, 17.5], [0, 17.5], [8.5, 17.5], [-8.5, 21.5], [0, 21.5], [8.5, 21.5]]) put(u, v, 0.18, 0.18, D, P.y - 0.2);
            for (const s of [-1, 1]) put(s * 2.05, P.ramp / 2 + 0.2, 0.05, P.ramp / 2 - 0.2, P.y, TOP + 0.95);
            if (f.hut !== 2) put(-4.6, P.out + 1.5, 2.1, 1.2, P.y, P.y + 2.7);
        }
    }
    for (const side of ['N', 'S']) {
        const b = BASTION[side], n = 16;
        prisms.push([disc(b.x, b.z, b.r, 16), D, TOP - 0.1]);
        for (let k = 0; k < n; k++) { const a = bastionArc(side, (k + 0.5) / n); box(b.x + (b.r - 0.25) * Math.sin(a), b.z + (b.r - 0.25) * Math.cos(a), b.r * bastionSpan(side) / n / 2 + 0.05, 0.2, TOP, TOP + 1.05, a); }
        box(b.x, b.z, 1.6, 1.6, TOP, TOP + 0.5);
    }
    // The island as one prism, and the pavilion's posts.
    const J = ISLAND, rim = [-60, -57, -52, -44, -34, -22, -8, 8, 22, 34, 44, 52, 57, 60], edge = (d, q) => [J.x + d, J.z + q * Math.max(0, islandHalf(d) - 0.05)];
    prisms.push([[...rim.map(d => edge(d, 1)), ...rim.slice(1, -1).reverse().map(d => edge(d, -1))], D, J.top - 0.1]);
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; box(J.x + 4.1 * Math.sin(a), J.z + 4.1 * Math.cos(a), 0.2, 0.2, J.top, J.top + 4); }
    // The weir: every step in chords of 9 degrees, the sill above it as well.
    for (let k = -1; k < WEIR.steps; k++) for (let i = 0; i < 8; i++) {
        const r = WEIR.r0 + (k + 0.5) * WEIR.tread, a = WEIR.half * ((i + 0.5) / 4 - 1), [x, z] = fan(r, a), top = WEIR.lip - WEIR.rise * (k + 1);
        box(x, z, WEIR.tread / 2 + 0.15, Math.tan(WEIR.half / 8) * (r + WEIR.tread / 2) + 0.05, top - 1.2, top - 0.14, -(WEIR.phi + a));
    }
    // The cheeks between steps and terraces, and the stone under both.
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
        const r = 43 + 7.2 * (k + 0.5), [x, z] = fan(r, s * (WEIR.half + 0.5 / r)), ry = -(WEIR.phi + s * WEIR.half), y = weirSide(r + 3.6);
        box(x, z, 3.65, 0.5, D, y - 0.12, ry);
        const [tx, tz] = fan(r, s * (WEIR.half + (WEIR.side / 2 + 0.5) / r)); box(tx, tz, 3.65, WEIR.side / 2, y - 1.2, y - 0.12, ry);
    }
    // Hulls.
    for (const [kind, x, z, ry] of BOATS) { const [l, w, h] = HULL[kind]; box(x, z, w * 0.96, l * 0.8, -0.7, h, ry); box(x, z, w * 0.55, l * 0.95, -0.7, h, ry); if (kind === 'peniche') { const c = Math.cos(ry), q = Math.sin(ry); box(x - 1.5 * q, z - 1.5 * c, w * 0.72, l * 0.56, h, h + 1.5, ry); } if (kind === 'cafe') box(x, z, w * 0.6, l * 0.42, h, h + 1.1, ry); }
    for (const [x, z] of BUOYS) box(x, z, 0.5, 0.5, -0.8, 1.1);
    return { boxes: out, prisms };   // prisms: [polygon, bottom, top]
}
// The same as static bodies of the city (../cbd/city.js colliders): groups of a 60 m grid, heights above base.
export function groups(base) {
    const { boxes, prisms } = solids(), map = new Map(), group = (x, z) => { const k = Math.floor(x / 60) * 1000 + Math.floor(z / 60); if (!map.has(k)) map.set(k, { items: [], prisms: [], b: [Infinity, -Infinity, Infinity, -Infinity] }); return map.get(k); };
    const grow = (g, x, z, r) => { const b = g.b; b[0] = Math.min(b[0], x - r); b[1] = Math.max(b[1], x + r); b[2] = Math.min(b[2], z - r); b[3] = Math.max(b[3], z + r); };
    for (const [x, y, z, hx, hy, hz, ry] of boxes) { const g = group(x, z); g.items.push(x, y - base, z, hx, hy, hz, ry); grow(g, x, z, Math.hypot(hx, hz)); }
    for (const [poly, y0, y1] of prisms) { const x = poly.reduce((s, p) => s + p[0], 0) / poly.length, z = poly.reduce((s, p) => s + p[1], 0) / poly.length, g = group(x, z); g.prisms.push([poly, y0 - base, y1 - base]); for (const p of poly) grow(g, p[0], p[1], 0); }
    return [...map.values()].map(({ items, prisms, b }) => ({ x: (b[0] + b[1]) / 2, z: (b[2] + b[3]) / 2, r: Math.hypot(b[1] - b[0], b[3] - b[2]) / 2, items: new Float32Array(items), prisms }));
}
// Angles of a bastion's balustrade: the arc over water and beach, open towards the walk.
const ARC = { N: [-0.72, 3.84], S: [-1, 4.01] };
export const bastionSpan = side => ARC[side][1] - ARC[side][0];
export const bastionArc = (side, t) => mix(ARC[side][0], ARC[side][1], t);

// ---- the minimap: the water as a polygon, and the stone of the banks, for ../index.js.
export function mapLayer() {
    const water = [];
    for (let x = 440; x > X0; x -= 40) water.push([x, ZN]);
    water.push(...SHORE.N, ...FOOT, ...SHORE.S);
    for (let x = X0 + 20; x <= 440; x += 20) water.push([x, south(x)]);
    const line = side => { const P = []; for (let x = X0; x <= X1; x += 14) { const f = frame(side, x); P.push([f.x - f.nx * 6, f.z - f.nz * 6]); } return P; };
    const island = []; for (let k = 0; k <= 12; k++) island.push([ISLAND.x - 60 + 10 * k, ISLAND.z - islandHalf(-60 + 10 * k)]); for (let k = 12; k >= 0; k--) island.push([ISLAND.x - 60 + 10 * k, ISLAND.z + islandHalf(-60 + 10 * k)]);
    return { water, walks: [line('N').filter(p => p[0] < -355), line('S')], island, weir: FOOT };
}
// How a tool sees the river: the numbers of the shape at x.
export const section = x => ({ x, north: ZN, south: south(x), width: south(x) - ZN, level: 0 });

// The light a lamp throws on the ground, a row of the city's pools: cut off where its floor ends, so that none of it hangs in the air over the water.
const spare = { level: 0, depth: 0, flow: [0, 0], kind: '' };
function lightOf(x, y, z, ry, park, base, heightAt) {
    const r = park ? 5 : 7, o = park ? 0 : 1.7, s = Math.sin(ry), c = Math.cos(ry), up = TOP - base, foot = y > up + 0.5 ? up : y;   // some stand on the end of a wall
    const reach = (dx, dz, most) => {
        for (let d = 0.5; d <= most; d += 0.5) {
            const X = x + dx * d, Z = z + dz * d, floor = floorAt(X, Z, foot + base);
            if (floor === null ? heightAt(X, Z) < 0 && waterAt(X, Z, heightAt, spare) !== null : floor < foot + base - 0.3 || floor > y + base + 0.3) return d;
        }
        return most;
    };
    const u0 = reach(-c, s, r), u1 = reach(c, -s, r), v0 = reach(-s, -c, r - o), v1 = reach(s, c, r + o), u = (u1 - u0) / 2, v = (v1 - v0) / 2;
    return [x + c * u + s * v, foot + (park ? 0.065 : 0.03), z - s * u + c * v, ry, (u0 + u1) / 2, (v0 + v1) / 2, 0x6b4524, 0];
}
// Puts the furniture of the banks into the pools of the city (rows of ../cbd/city.js), outside its cells.
export function furnish(city, heightAt) {
    const rows = props(city.base, heightAt), open = FEATURES.filter(f => f.side === 'N' && f.kind !== 'round').flatMap(f => openings(f).map(([a, b]) => [f.x + a - 1, f.x + b + 1]));
    for (const kind of ['tree', 'lamp', 'bench', 'bin', 'bollard', 'rail', 'pool']) {
        const p = city.props[kind], w = p.width, add = [];
        if (kind === 'pool') for (const [k, x, y, z, ry, size] of rows) { if (k === 'lamp') add.push(...lightOf(x, y, z, ry, size === 2, city.base, heightAt)); }
        else for (const [k, x, y, z, ry, size] of rows) if (k === kind) add.push(x, y, z, ry, size);
        // The old railing of the quay is part of the new one; nothing stands in front of steps and piers.
        const keep = []; let gone = 0;
        const last = p.start.length - 2;
        for (let i = 0; i < p.data.length; i += w) {
            const x = p.data[i], z = p.data[i + 2];
            if (i >= p.start[last] * w && (kind === 'rail' && z > 344 || kind === 'bench' && z > 340 && open.some(([a, b]) => x > a && x < b))) { gone++; continue; }
            for (let k = 0; k < w; k++) keep.push(p.data[i + k]);
        }
        const start = p.start.slice(), data = new Float32Array(keep.length + add.length);
        data.set(keep); data.set(add, keep.length);
        start[last + 1] = data.length / w;
        city.props[kind] = { data, start, width: w, count: data.length / w, gone };
    }
    return city;
}
// Number of the 132 m stretch of a bank at x: one near chunk of index.js.
export const bin = x => Math.floor((x - X0) / 132);
