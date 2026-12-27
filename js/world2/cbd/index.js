// T-032 L3a: downtown as a streamed instance. Loaded by ../index.js only with ?cbd=1. The plan
// (city.js) is made once. Within CITY.load of the grid the far level (far.js: the whole ground, a
// silhouette of every building, trees of a few cards) is built in slices of at most CBD.sliceMs,
// compiled off the frame and shown one mesh per frame. Then, by distance from the camera:
//   LOAD m   a block's full mesh replaces its silhouettes, both in the same frame (shader bit mask);
//   FULL m   entrances, signs and roof plant are drawn as well as walls and roofs;
//   PROPS    street furniture, road marks and light pools: shared instanced meshes refilled as the
//            camera moves; far trees collapse in the shader inside the circle of the near ones;
//   CBD.near facade bands of a few storeys switch to instanced kit bays in front of the painted
//            wall, which is always drawn, so nothing disappears when a band switches.
import { CBD, LAYER } from './plan.js';
import { SET_FAR, SET_CAP, SET_KINDS, CLOTH, poolsOf, setMask, setGeo } from '../shops.js';
import { CITY, planCity, colliders as planColliders, mapLayer } from './city.js';
import { paintLayers, layerTexture } from './paint.js';
import { createMaterials, lightMaterials } from './material.js';
import { Geo, lin, plain, loadKit, ARCH, archetype, bands as planBands, shell, detail, prop, crown } from './geometry.js';
import { structure } from './pieces.js';
import { lampAt, signalState, laneGraph } from './signals.js';
import { groundSteps, skylineSteps, farTree } from './far.js';
import { solids } from './solids.js';
import { createFountains, design, prepare } from '../fountains.js';
import { riverSteps, installFleet } from '../river/index.js';

const PAINT = [0xc9ccce, 0xf0efe9, 0x24272b, 0x8f2b2b, 0x2f5f8f, 0x5a6a5a, 0xd9a83c, 0x3f8f86, 0x7a5a44, 0xb0522f, 0x9fb4c4, 0x4a3f5a].map(h => lin(h));   // of the parked cars
// Trees by variant: colour of the crown, and width and height of the far card. The blossom turns the green of the leaf texture pink.
const TREES = [[], [0.95, 1, 0.9, 1, 1], [0.7, 0.88, 0.72, 0.52, 1.36], [5.4, 1.5, 9.5, 1.06, 0.82], [1.2, 1.12, 0.62, 1.22, 0.92]], PLAIN = [1, 1, 1], CROWNS = { leaves: 1, poplars: 2, blossom: 3, willows: 4 };
function dropArray() { this.array = null; }
const F = 13;   // floats per packed instance: x y z, cos sin, sx sy sz, r g b, cell u, cell v + 1000 * layer
// Distances in metres from the camera to a block's box. Each has 25 m of hysteresis.
export const RADII = { LOAD: 198, FULL: 158, BANDS: 125, HYST: 25, STEP: 5 };
// Most instances of each kit part that any camera position switches on (cbd_check.mjs recomputes it).
export const CAP = { bay0: 1020, bay1: 1360, bay2: 830, bay3: 620, bay4: 790, bay5: 1560, shop0: 125, shop1: 120, shop2: 110, shop3: 110, balcony0: 395, balcony1: 405, balcony2: 400, bar: 2600 };
// Street furniture: [kind of city.props, radius, most instances].
const NEARER = 0.7;
// Kind, radius, capacity, and which variant of the kind (the fifth number of a prop) the pool draws; none: all.
export const PROPS = { trunk: ['tree', 100, 240], leaves: ['tree', 100, 240, 1], poplars: ['tree', 100, 110, 2], blossom: ['tree', 100, 110, 3], willows: ['tree', 100, 30, 4], lamp: ['lamp', 110, 90, 1], lantern: ['lamp', 110, 60, 2], bench: ['bench', 60, 30, 1], seat: ['bench', 60, 40, 2], bin: ['bin', 60, 12], bollard: ['bollard', 60, 56], rail: ['rail', 80, 48], car: ['car', 95, 90], van: ['van', 95, 24], signal: ['signal', 130, 26], mark: ['mark', 150, 1100], pool: ['pool', 130, 200],
    seats: ['set', SET_FAR, SET_CAP.seats], shades: ['set', SET_FAR, SET_CAP.shades], goods: ['set', SET_FAR, SET_CAP.goods] };   // T-036: before the shops
const SETS_OF = Object.fromEntries(['seats', 'shades', 'goods'].map(m => [m, SET_KINDS.map(k => poolsOf(k).includes(m))])), CLOTHS = CLOTH.map(h => lin(h)), WOOD = [1, 1, 1];

// ---- T-035-1: the fountains and ponds. Their stone is part of the blocks (pieces.js); the water is ../fountains.js.
const WET = ['fountain', 'sphere', 'jet', 'basin', 'shore'];
const ringOf = (r, n, half, y1) => Array.from({ length: n }, (_, k) => { const a = k * Math.PI * 2 / n; return [r * Math.sin(a), r * Math.cos(a), r * Math.tan(Math.PI / n) + half * 0.5, half, 0, y1, a]; });
// What is solid of a basin: its rim and what stands in it, no longer a block over the whole of it.
const RIM = {
    fountain: () => [...ringOf(6.05, 14, 0.32, 0.72), [0, 0, 1.35, 1.35, 0, 1.5], [0, 0, 1.9, 1.9, 1.5, 2.2]], sphere: () => [...ringOf(3.32, 10, 0.28, 0.54), [0, 0, 1.05, 1.05, 0, 1.6]],
    basin: e => e.r ? ringOf(e.r + 0.1, 10, 0.22, 0.3) : [-1, 1].flatMap(s => [[0, s * (e.hz + 0.2), e.hx + 0.4, 0.2, 0, 0.3], [s * (e.hx + 0.2), 0, 0.2, e.hz, 0, 0.3]])
};
function openBasins(spots, city) {
    const near = (a, b) => Math.abs(a - b) < 2e-3;
    for (const c of city.cells) for (const e of c.extras) {
        if (!RIM[e.kind]) continue;
        const ry = e.ry || 0, C = Math.cos(ry), S = Math.sin(ry), y = e.lift || 0; let spot = null;
        for (const [x, z, hx, hz] of solids(e)) for (const g of spots) for (let i = 0; i < g.items.length; i += 7) if (near(g.items[i], x) && near(g.items[i + 2], z) && near(g.items[i + 3], hx) && near(g.items[i + 5], hz)) { spot = g; g.items = Float32Array.from([...g.items.slice(0, i), ...g.items.slice(i + 7)]); break; }
        if (!spot) continue;
        const more = RIM[e.kind](e).flatMap(([u, v, hx, hz, y0, y1, r = 0]) => [e.x + u * C + v * S, y + (y0 + y1) / 2, e.z - u * S + v * C, hx, (y1 - y0) / 2, hz, r + ry]);
        for (let i = 0; i < more.length; i += 7) spot.r = Math.max(spot.r, Math.hypot(more[i] - spot.x, more[i + 2] - spot.z) + Math.hypot(more[i + 3], more[i + 5]));
        spot.items = Float32Array.from([...spot.items, ...more]);
    }
    return spots;
}
const inRing = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export function waters(city, base) {
    const list = [], basins = [], POND = 0.24;
    for (const c of city.cells) for (const e of c.extras) {
        if (!WET.includes(e.kind)) continue;
        const f = { kind: e.kind, x: e.x, z: e.z, y: base + (e.lift || 0) + CBD.walk, ry: e.ry || 0 };
        if (e.kind === 'basin') Object.assign(f, e.r ? { r: e.r } : { hx: e.hx, hz: e.hz });
        if (e.kind === 'jet') Object.assign(f, { h: e.h, basin: POND });
        // The rings of the two jets on a pond: rows at u = +-6.6 with one point each.
        if (e.kind === 'shore') { const jets = c.extras.filter(q => q.kind === 'jet'); Object.assign(f, { kind: 'pond', ring: e.pts, basin: POND, depth: 1.1, bed: 3, a: jets.length ? [2, Math.abs(jets[0].x - e.x), 400, 1] : null }); }
        list.push(f);
        if (e.kind === 'jet') continue;
        const level = Math.min(...design(f).pools.map(p => p.y)), b = { x: e.x, z: e.z, level, depth: level - f.y, c: Math.cos(f.ry), s: Math.sin(f.ry), r: e.kind === 'fountain' ? 5.8 : e.kind === 'sphere' ? 3.1 : e.r || 0, hx: e.hx, hz: e.hz, ring: e.pts || null };
        b.reach = b.r || (b.ring ? Math.max(...b.ring.map(p => Math.hypot(p[0] - e.x, p[1] - e.z))) : Math.hypot(e.hx, e.hz));
        basins.push(b);
    }
    return { list, basins };
}

// T-032 L3b-2: furniture of the banks (the rows behind the last cell) that would stand where the old town on the other
// bank has paved, or where a bridge of L3c will land.
function clearRows(city, gone) {
    if (gone) for (const kind of ['tree', 'lamp', 'bench', 'bin', 'bollard', 'pool']) {
        const p = city.props[kind], w = p.width, last = p.start.length - 2, from = p.start[last] * w; let n = from;
        for (let i = from; i < p.data.length; i += w) if (!gone(kind, p.data[i], p.data[i + 2])) { p.data.copyWithin(n, i, i + w); n += w; }
        p.data = p.data.slice(0, n); p.count = p.start[last + 1] = n / w;
        // T-050 stage 2 (?uptown=1): in the other cells too, each of which begins where the one before it ends.
        if (gone.everywhere) { const keep = [], start = [0]; for (let c = 0; c <= last; c++) { for (let i = p.start[c] * w; i < p.start[c + 1] * w; i += w) if (!gone(kind, p.data[i], p.data[i + 2])) for (let q = 0; q < w; q++) keep.push(p.data[i + q]); start.push(keep.length / w); } p.data = p.data.constructor.from(keep); p.count = keep.length / w; for (let c = 0; c <= last + 1; c++) p.start[c] = start[c]; }
    }
    return city;
}
export function installCbd({ THREE: T, CANNON: C, scene, physicsWorld, heightAt, profile = '', material = null, sunVector = null, sunLight = null, bodyCap = null, river = null, water = null, keepClear = null, grow = null }) {
    const planned = performance.now(), city = river ? clearRows(river.furnish(planCity(heightAt, grow), heightAt), keepClear) : planCity(heightAt, grow), planMs = performance.now() - planned, base = city.base, device = profile.split('_')[0], N = city.cells.length;
    const low = profile === 'PHONE_LOW', size = low ? 128 : 256;
    const stats = { builds: 0, disposals: 0, buildMs: 0, maxSliceMs: 0, maxStepMs: 0, maxStep: '', showMs: 0, live: 0, peak: 0, dropped: 0, ready: false, planMs,
        near: 0, nearInstances: 0, nearTriangles: 0, triangles: 0, lodMs: 0, maxLodMs: 0, texture: size * 4,
        blocks: 0, pending: 0, blockBuilds: 0, blockDrops: 0, maxBlockMs: 0, overflow: 0, bodiesMade: 0 };
    let state = 'idle', job = null, gen = 0, parts = null, kit = null, renderer = null, view = null, compiling = false, hemi = null, step = '';
    let kept = null;   // the materials outlive a disposal: their programs are small, and recompiling them is the only hitch of a return

    // ---- colliders: compound static bodies within CBD.reach of the player or the driven car.
    const own = openBasins(planColliders(city), city), spots = river ? [...own, ...river.groups(base)] : own, wet = waters(city, base), bodies = new Array(spots.length).fill(null), live = new Uint8Array(spots.length);
    let lastX = NaN, lastZ = NaN, lastU = NaN, lastV = NaN, owed = false;
    const UP = new C.Vec3(0, 1, 0);
    // Upright prism about its own centre (cannon tests its face normals against the origin).
    function prism(poly, h, x, z) {
        const n = poly.length, v = [], faces = [];
        for (const y of [-h, h]) for (const [a, b] of poly) v.push(new C.Vec3(a - x, y, b - z));
        // The plan's order is counter-clockwise from above: the top face as it is, the bottom reversed.
        for (let k = 0; k < n; k++) { const q = (k + 1) % n; faces.push([k, q, n + q, n + k]); }
        faces.push(Array.from({ length: n }, (_, k) => n + k), Array.from({ length: n }, (_, k) => n - 1 - k));
        return new C.ConvexPolyhedron({ vertices: v, faces });
    }
    function bodyFor(i) {
        if (bodies[i]) return bodies[i];
        const s = spots[i], a = s.items, body = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined });
        for (let k = 0; k < a.length; k += 7) body.addShape(new C.Box(new C.Vec3(a[k + 3], a[k + 4], a[k + 5])), new C.Vec3(a[k] - s.x, a[k + 1], a[k + 2] - s.z), new C.Quaternion().setFromAxisAngle(UP, a[k + 6]));
        for (const [poly, y0, y1] of s.prisms) { const n = poly.length, x = poly.reduce((p, q) => p + q[0], 0) / n, z = poly.reduce((p, q) => p + q[1], 0) / n; body.addShape(prism(poly, (y1 - y0) / 2, x, z), new C.Vec3(x - s.x, (y0 + y1) / 2, z - s.z)); }
        body.position.set(s.x, base, s.z);
        body.previousPosition.copy(body.position);
        body.interpolatedPosition.copy(body.position);
        body.aabbNeedsUpdate = true;
        body.cityBlock = { x: Math.floor(s.x / 120), z: Math.floor(s.z / 120), margin: s.r + 1 };
        body.cbdIndex = i;
        stats.bodiesMade++;
        return bodies[i] = body;
    }
    // Checked every 2 m; at most two bodies are made in a frame, nearest first (`owed`: more to do).
    function colliders(x, z, u, v, force) {
        if (!force && !owed && (x - lastX) ** 2 + (z - lastZ) ** 2 < 4 && (u - lastU) ** 2 + (v - lastV) ** 2 < 4) return;
        lastX = x; lastZ = z; lastU = u; lastV = v;
        let made = 0;
        do {
            owed = false;
            let best = -1, bd = Infinity;
            for (let i = 0; i < spots.length; i++) {
                const s = spots[i], d = Math.min(Math.hypot(s.x - x, s.z - z), Math.hypot(s.x - u, s.z - v)) - s.r;
                if (live[i]) { if (d > CBD.reach + CBD.hysteresis) { physicsWorld.removeBody(bodies[i]); live[i] = 0; stats.live--; if (bodyCap) bodyCap.live--; } }
                else if (d <= CBD.reach) { if (d < bd) { bd = d; best = i; } }
                else if (bodies[i] && d > 260) bodies[i] = null;
            }
            if (best < 0) break;
            if (stats.live >= CBD.maxBodies || bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; break; }
            physicsWorld.addBody(bodyFor(best)); live[best] = 1; stats.live++; if (bodyCap) bodyCap.live++;
            owed = true; made++;
        } while (force || made < 2);
        stats.peak = Math.max(stats.peak, stats.live);
    }
    function dropColliders() {
        for (let i = 0; i < spots.length; i++) { if (live[i]) { physicsWorld.removeBody(bodies[i]); if (bodyCap) bodyCap.live--; } live[i] = 0; bodies[i] = null; }
        stats.live = 0;
        lastX = lastZ = lastU = lastV = NaN;
        owed = false;
    }

    // ---- instanced meshes of fixed capacity, refilled in place.
    const EVERY = new T.Sphere(new T.Vector3(CITY.core[0], base, CITY.core[1]), 3000);
    function pool(geo, mat, name, cap, options = {}) {
        geo.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage));
        const mesh = new T.InstancedMesh(geo, mat, cap);
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(T.DynamicDrawUsage);
        mesh.boundingSphere = EVERY;
        mesh.count = 0;
        mesh.triangles = geo.index.count / 3;
        mesh.pooled = true;
        dress(mesh, name, options);
        for (const n of ['position', 'normal', 'color', 'uv', 'aMat']) geo.attributes[n].onUpload(dropArray);
        geo.index.onUpload(dropArray);
        return mesh;
    }
    function dress(mesh, name, { cast = false, receive = false, order = 0 } = {}) {
        mesh.name = 'W2 cbd ' + name;
        mesh.matrixAutoUpdate = false;
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        mesh.renderOrder = order;
        return mesh;
    }
    // One instance: the same program as the pools, so it is compiled once. mode: iCell.w of material.js.
    function single(geo, mat, name, sphere, mode, options) {
        geo.setAttribute('iCell', new T.InstancedBufferAttribute(Float32Array.of(0, 0, 0, mode), 4));
        const mesh = new T.InstancedMesh(geo, mat, 1);
        mesh.setMatrixAt(0, new T.Matrix4());
        mesh.setColorAt(0, new T.Color(1, 1, 1));
        mesh.boundingSphere = sphere;
        for (const a of [...Object.values(geo.attributes), geo.index, mesh.instanceMatrix, mesh.instanceColor]) a.onUpload(dropArray);
        return dress(mesh, name, options);
    }
    function flush(mesh, n) {
        mesh.count = n;
        for (const [at, w] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3], [mesh.geometry.attributes.iCell, 4]]) {
            at.clearUpdateRanges();
            if (n) { at.addUpdateRange(0, n * w); at.needsUpdate = true; }
        }
        mesh.visible = !!mesh.shown && n > 0;
    }
    const drop = o => { o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); };

    // ---- blocks: one mesh per cell with buildings or small structures.
    const blocks = city.cells.filter(c => c.buildings.length || c.extras.length).map(c => {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, h = 0;
        for (const b of c.buildings) { x0 = Math.min(x0, b.r[0]); x1 = Math.max(x1, b.r[1]); z0 = Math.min(z0, b.r[2]); z1 = Math.max(z1, b.r[3]); h = Math.max(h, b.h + (b.lift || 0)); }
        for (const e of c.extras) { const r = Math.max(e.hx || 0, e.hz || 0, e.kind === 'fence' ? 0 : e.r1 || 7); x0 = Math.min(x0, e.x - r); x1 = Math.max(x1, e.x + r); z0 = Math.min(z0, e.z - r); z1 = Math.max(z1, e.z + r); h = Math.max(h, e.kind === 'monument' ? 41 : (e.h1 || 6) + (e.r1 ? e.lift || 0 : 0)); }
        // Camera collision: every tier a convex prism, planes [normal x, normal z, offset] and heights.
        const prisms = c.buildings.flatMap(b => b.tiers.map(t => ({ y0: base + (b.lift || 0) + t.y0 - 1, y1: base + (b.lift || 0) + t.y1 + 1.3, planes: Float64Array.from(t.runs.flatMap(r => [r.n[0], r.n[1], r.n[0] * r.a[0] + r.n[1] * r.a[1]])) })));
        if (c.walls) for (const [x, z, hx, hz, y0, y1, ry] of c.walls) { const s = Math.sin(ry), k = Math.cos(ry); prisms.push({ y0: base + y0, y1: base + y1, planes: Float64Array.from([[k, -s, hx], [-k, s, hx], [s, k, hz], [-s, -k, hz]].flatMap(([a, b, d]) => [a, b, a * x + b * z + d])) }); }
        return { c, x0, x1, z0, z1, h, d: Infinity, mesh: null, near: null, shellCount: 0, count: 0, prisms, sphere: new T.Sphere(new T.Vector3((x0 + x1) / 2, base + h / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0, h) / 2 + 24) };
    });
    // The shadow pass draws the walls without entrances, signs and roof plant.
    // T-050: blocks of the new quarters hold a plain version in front of the full one, for a second step of distance:
    // [plain walls | plain details | walls | details]; `plain` is where the full one begins.
    const GROW_FULL = 78, GROW_PLAIN = 113, GROW_STANDS = 105, tiers = b => !!grow && !low && (b.c.type === 'W' || b.c.type === 'Y');
    function onBeforeShadow() { const b = this.block; if (b.plain && b.full === 2) this.geometry.setDrawRange(b.plain, b.shellCount - b.plain); else this.geometry.setDrawRange(0, b.plain ? b.plainShell : b.shellCount); }
    function onAfterShadow() { range(this.block); }
    function range(b) { if (b.plain) tierRange(b); else b.mesh.geometry.setDrawRange(0, b.full ? Infinity : b.shellCount); }
    function tierRange(b) { if (b.full === 2) b.mesh.geometry.setDrawRange(b.plain, Infinity); else b.mesh.geometry.setDrawRange(0, b.full ? b.plain : b.plainShell); }
    let scratch = null;
    function* blockSteps(b) {
        const g = scratch || (scratch = new Geo(24000));
        g.count = g.n = 0; b.plain = b.plainShell = 0;
        if (tiers(b)) {
            step = 'plain ' + b.c.id;
            for (const _ of shell(g, b.c.buildings, base, false)) yield;
            b.plainShell = g.n;
            for (const _ of detail(g, b.c.buildings, base, parts)) yield;
            let n = 0; for (const e of b.c.extras) { structure(g, e, base, false); if (++n % 6 === 0 || b.c.type === 'Y') yield; }
            if (!b.plainShell) b.plainShell = g.n;
            b.plain = g.n; yield;
        }
        step = 'walls ' + b.c.id;
        for (const _ of shell(g, b.c.buildings, base, !low)) yield;
        b.shellCount = g.n;
        step = 'detail ' + b.c.id;
        for (const _ of detail(g, b.c.buildings, base, parts)) yield;
        let n = 0;
        for (const e of b.c.extras) { structure(g, e, base, !low); if (++n % 12 === 0 || b.c.type === 'Y') yield; }
        yield;
        step = 'block mesh ' + b.c.id;
        b.mesh = single(g.build(T, b.sphere), kit.mats.solid, 'block ' + b.c.id, b.sphere, 0, { cast: true, order: -3 });
        b.count = b.mesh.geometry.index.count;
        b.mesh.block = b;
        b.mesh.onBeforeShadow = onBeforeShadow;
        b.mesh.onAfterShadow = onAfterShadow;
        b.full = null;
    }
    function hide(b, on) { const u = kept.shared.uHidden.value, bit = 1 << (b.c.id & 31); if (on) u[b.c.id >> 5] |= bit; else u[b.c.id >> 5] &= ~bit; }
    function showBlock(b) {
        setFull(b);
        b.mesh.updateMatrixWorld(true);
        kit.group.add(b.mesh);
        b.mesh.shown = true;
        hide(b, true);
        stats.blocks++; stats.blockBuilds++; stats.triangles += b.count / 3;
    }
    function dropBlock(b) {
        if (b.near) { b.near = null; kit.near.dirty.fill(1); }
        if (!b.mesh) return;
        kit.group.remove(b.mesh);
        drop(b.mesh);
        b.mesh = null;
        hide(b, false);
        stats.blocks--; stats.blockDrops++; stats.triangles -= b.count / 3;
    }
    function setFull(b) {
        if (b.plain) {
            const want = b.d < GROW_FULL + (b.full === 2 ? 12 : 0) ? 2 : b.d < GROW_PLAIN + (b.full ? RADII.HYST : 0) ? 1 : 0;
            if (want !== b.full) { b.full = want; range(b); }
            return;
        }
        const want = b.d < RADII.FULL - (low ? 45 : 0) + (b.full ? RADII.HYST : 0);
        if (want === b.full) return;
        b.full = want;
        b.mesh.geometry.setDrawRange(0, want ? Infinity : b.shellCount);
    }

    // ---- near level: which bands are on, and the packed instances of those bands.
    function* bandSteps(b) {
        step = 'bands ' + b.c.id;
        const near = { bands: [], data: null }, packed = ARCH.map(() => []);
        for (const q of b.c.buildings) {
            for (const l of planBands([q], base)) {
                const ranges = [];
                // Items of a band are contiguous per archetype: ranges [archetype, start, end].
                for (const id of new Set(l.items.map(it => it[0]))) {
                    const a = ARCH.indexOf(id), data = packed[a], start = data.length / F;
                    for (const it of l.items) if (it[0] === id) { const c = it[8]; data.push(it[1], it[2], it[3], Math.cos(it[4]), Math.sin(it[4]), it[5], it[6], it[7], c ? c[0] : 1, c ? c[1] : 1, c ? c[2] : 1, it[9], it[10] + 1000 * it[11]); }
                    ranges.push(a, start, data.length / F);
                }
                near.bands.push({ x: l.x, y: l.y, z: l.z, ux: l.u[0], uz: l.u[1], nx: l.n[0], nz: l.n[1], hw: l.hw, hy: l.hy, r: Math.hypot(l.hw, l.hy), ranges, on: false });
            }
            yield;
        }
        near.data = packed.map(a => Float32Array.from(a));
        b.near = near;
        kit.near.x = NaN;
    }
    function writeNear(near, a) {
        const mesh = near.meshes[a], m = mesh.instanceMatrix.array, c = mesh.instanceColor.array, cell = mesh.geometry.attributes.iCell.array, cap = CAP[ARCH[a]];
        let n = 0, over = 0;
        for (const block of blocks) {
            if (!block.near) continue;
            const d = block.near.data[a];
            for (const b of block.near.bands) {
                if (!b.on) continue;
                const r = b.ranges;
                for (let q = 0; q < r.length; q += 3) {
                    if (r[q] !== a) continue;
                    for (let i = r[q + 1]; i < r[q + 2]; i++, n++) {
                        if (n >= cap) { over++; n--; continue; }
                        const o = i * F, p = n * 16, co = d[o + 3], si = d[o + 4], sx = d[o + 5], sz = d[o + 7];
                        m[p] = co * sx; m[p + 1] = 0; m[p + 2] = -si * sx; m[p + 3] = 0;
                        m[p + 4] = 0; m[p + 5] = d[o + 6]; m[p + 6] = 0; m[p + 7] = 0;
                        m[p + 8] = si * sz; m[p + 9] = 0; m[p + 10] = co * sz; m[p + 11] = 0;
                        m[p + 12] = d[o]; m[p + 13] = d[o + 1]; m[p + 14] = d[o + 2]; m[p + 15] = 1;
                        c[n * 3] = d[o + 8]; c[n * 3 + 1] = d[o + 9]; c[n * 3 + 2] = d[o + 10];
                        const layer = Math.floor(d[o + 12] / 1000);
                        cell[n * 4] = d[o + 11]; cell[n * 4 + 1] = d[o + 12] - layer * 1000; cell[n * 4 + 2] = layer;
                    }
                }
            }
        }
        stats.overflow = Math.max(stats.overflow, over);
        flush(mesh, n);
    }
    // Bands within CBD.near of the camera that face it and are not outside the view (12 m of margin).
    // Checked every 1.5 m of camera travel and 6 degrees of turn, before the frame is drawn.
    const frustum = new T.Frustum(), clipSpace = new T.Matrix4(), planes = frustum.planes;
    function lod(near, camera, force) {
        const p = camera.position, w = camera.matrixWorld.elements, e = camera.projectionMatrix.elements;
        if (!force && (p.x - near.x) ** 2 + (p.y - near.y) ** 2 + (p.z - near.z) ** 2 < 2.25 && w[8] * near.fx + w[9] * near.fy + w[10] * near.fz > 0.9945 && e[0] === near.zoom) return;
        const t = performance.now();
        near.x = p.x; near.y = p.y; near.z = p.z; near.fx = w[8]; near.fy = w[9]; near.fz = w[10]; near.zoom = e[0];
        frustum.setFromProjectionMatrix(clipSpace.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
        let on = 0;
        for (const block of blocks) if (block.near) for (let i = 0; i < block.near.bands.length; i++) {
            const b = block.near.bands[i], dx = p.x - b.x, dy = p.y - b.y, dz = p.z - b.z;
            const face = dx * b.nx + dz * b.nz, along = Math.max(0, Math.abs(dx * b.ux + dz * b.uz) - b.hw), up = Math.max(0, Math.abs(dy) - b.hy);
            const d = Math.sqrt(face * face + along * along + up * up);
            let want = face > (b.on ? -2 : -0.5) && d < CBD.near + (b.on ? CBD.hysteresis : 0);
            for (let k = 0; k < 4 && want; k++) { const n = planes[k].normal; want = n.x * b.x + n.y * b.y + n.z * b.z + planes[k].constant > -b.r - 12; }
            if (want !== b.on) { b.on = want; for (let q = 0; q < b.ranges.length; q += 3) near.dirty[b.ranges[q]] = 1; }
            if (want) on++;
        }
        stats.near = on;
        let instances = 0, triangles = 0;
        for (let a = 0; a < ARCH.length; a++) {
            const mesh = near.meshes[a];
            if (near.dirty[a]) { near.dirty[a] = 0; writeNear(near, a); }
            instances += mesh.count; triangles += mesh.count * mesh.triangles;
        }
        stats.nearInstances = instances; stats.nearTriangles = triangles;
        stats.lodMs = performance.now() - t;
        stats.maxLodMs = Math.max(stats.maxLodMs, stats.lodMs);
    }

    // ---- street furniture round the camera.
    const hash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
    function fillProps(x, z) {
        const P = kit.props;
        P.x = x; P.z = z;
        for (const id in P.meshes) {
            const mesh = P.meshes[id], [kind, far, cap, only] = PROPS[id], radius = low && kind !== 'mark' && kind !== 'pool' ? far * NEARER : far, { data, start, width } = city.props[kind], m = mesh.instanceMatrix.array, c = mesh.instanceColor.array, cell = mesh.geometry.attributes.iCell.array, r2 = radius * radius, tree = kind === 'tree', quad = width === 8, paint = kind === 'car' || kind === 'van';
            let n = 0;
            for (let q = 0; q <= N; q++) {
                if (q < N) { const b = city.cells[q].box; if (Math.max(b[0] - x, 0, x - b[1]) > radius || Math.max(b[2] - z, 0, z - b[3]) > radius) continue; }
                for (let i = start[q] * width; i < start[q + 1] * width; i += width) {
                    const px = data[i], pz = data[i + 2];
                    if ((px - x) ** 2 + (pz - z) ** 2 >= r2 || only && data[i + 4] !== only || kind === 'set' && !SETS_OF[id][data[i + 4]]) continue;
                    if (n === cap) { stats.overflow = Math.max(stats.overflow, 1); break; }
                    const p = n * 16, a = tree ? hash(px, pz, 0) * 6.283 : data[i + 3], s = tree ? 0.86 + 0.34 * hash(px, pz, 1) : 1, sx = quad ? data[i + 4] : s, sz = quad ? data[i + 5] : s, co = Math.cos(a), si = Math.sin(a);
                    m[p] = co * sx; m[p + 1] = 0; m[p + 2] = -si * sx; m[p + 3] = 0; m[p + 4] = 0; m[p + 5] = s; m[p + 6] = 0; m[p + 7] = 0;
                    m[p + 8] = si * sz; m[p + 9] = 0; m[p + 10] = co * sz; m[p + 11] = 0; m[p + 12] = px; m[p + 13] = base + data[i + 1]; m[p + 14] = pz; m[p + 15] = 1;
                    if (quad) { const hex = data[i + 6], v = k => { const e = (hex >> k & 255) / 255; return kind === 'pool' ? e : e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4; }; c[n * 3] = v(16); c[n * 3 + 1] = v(8); c[n * 3 + 2] = v(0); cell[n * 4 + 2] = data[i + 7]; }
                    else if (paint) { const h = PAINT[Math.floor(hash(px, pz, 3) * PAINT.length)]; c[n * 3] = h[0]; c[n * 3 + 1] = h[1]; c[n * 3 + 2] = h[2]; cell[n * 4] = Math.floor(px); cell[n * 4 + 1] = Math.floor(pz); }
                    else if (kind === 'set') { const h = id === 'shades' ? CLOTHS[Math.floor(hash(px, pz, 5) * CLOTHS.length)] : WOOD; c[n * 3] = h[0]; c[n * 3 + 1] = h[1]; c[n * 3 + 2] = h[2]; cell[n * 4 + 3] = setMask(SET_KINDS[data[i + 4]]); }
                    else if (kind === 'signal') { P.lights[n] = data[i + 4]; c[n * 3] = c[n * 3 + 1] = c[n * 3 + 2] = 1; }
                    else { const w = tree ? 0.82 + 0.3 * hash(px, pz, 2) : 1, hue = tree ? TREES[data[i + 4]] : PLAIN; c[n * 3] = w * hue[0]; c[n * 3 + 1] = w * hue[1]; c[n * 3 + 2] = w * hue[2]; }
                    n++;
                }
            }
            flush(mesh, n);
        }
        kept.shared.uTrees.value.set(x, z, (PROPS.trunk[1] * (low ? NEARER : 1)) ** 2);
        lights(true);
    }
    // Lamps of the masts in range: written only when one changes. Channels as in material.js.
    const GROUPS = ['NS', 'EW', 'D'], clock = { offset: 0, now: () => performance.now() / 1000 + clock.offset };
    function lights(all) {
        const mesh = kit.props.meshes.signal, cell = mesh.geometry.attributes.iCell, a = cell.array, t = clock.now(), dark = t % 1 > 0.5;
        let changed = all;
        for (let n = 0; n < mesh.count; n++) {
            const v = kit.props.lights[n], g = city.signals[v >> 2], car = lampAt(g, GROUPS[v & 3], t), walk = lampAt(g, 'walk', t), p = walk === 2 ? 4 : walk === 1 ? dark ? 9 : 4 : 3;
            if (a[n * 4] !== car || a[n * 4 + 1] !== p) { a[n * 4] = car; a[n * 4 + 1] = p; changed = true; }
        }
        if (changed && mesh.count) { cell.clearUpdateRanges(); cell.addUpdateRange(0, mesh.count * 4); cell.needsUpdate = true; }
    }

    // ---- build of the far level and the shared meshes
    function* buildSteps() {
        step = 'paint';
        const paint = paintLayers(size, grow?.layers);
        let r;
        while (!(r = paint.next()).done) yield;
        const texture = layerTexture(T, r.value, size, device === 'DESKTOP' ? 8 : low ? 1 : 4);
        kit = { group: new T.Group(), texture, mats: kept || (kept = createMaterials(T, texture, base, low)), near: null, props: { meshes: {}, lights: new Uint16Array(PROPS.signal[2]), x: NaN, z: NaN }, queue: [], x: NaN, y: 0, z: NaN };
        const { group, mats } = kit, add = m => { group.add(m); return m; };
        mats.shared.uLayers.value = texture;
        mats.shared.uHidden.value.fill(0);
        mats.shared.uTrees.value.set(0, 0, 0);
        group.name = 'W2 cbd';
        group.matrixAutoUpdate = false;
        if (renderer?.initTexture) { yield; step = 'texture'; renderer.initTexture(texture); }
        yield;
        stats.triangles = 0;
        step = 'ground';
        let it = groundSteps(city);
        while (!(r = it.next()).done) yield;
        yield; step = 'ground mesh';
        const land = add(dress(new T.Mesh(r.value.build(T, EVERY), mats.ground), 'ground', { receive: true, order: -1 }));
        for (const a of [...Object.values(land.geometry.attributes), land.geometry.index]) a.onUpload(dropArray);
        yield; step = 'skyline';
        it = skylineSteps(city);
        while (!(r = it.next()).done) yield;
        yield; step = 'skyline mesh';
        const sky = add(single(r.value.build(T, EVERY), mats.solid, 'skyline', EVERY, 1, { order: -2 }));
        yield; step = 'far trees';
        const trees = city.props.tree, woods = add(single(farTree(!low).build(T, EVERY), mats.leaf, 'far trees', EVERY, 2, { order: -2 })), n = trees.count;
        woods.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(n * 16), 16); woods.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); woods.count = n;
        woods.geometry.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4));
        for (let i = 0; i < n; i++) {
            const x = trees.data[i * 5], z = trees.data[i * 5 + 2], a = hash(x, z, 0) * 6.283, s = 0.86 + 0.34 * hash(x, z, 1), w = 0.82 + 0.3 * hash(x, z, 2), m = woods.instanceMatrix.array, p = i * 16, look = TREES[trees.data[i * 5 + 4]], u = s * look[3];
            m[p] = m[p + 10] = Math.cos(a) * u; m[p + 2] = -Math.sin(a) * u; m[p + 8] = Math.sin(a) * u; m[p + 5] = s * look[4]; m[p + 12] = x; m[p + 13] = base + trees.data[i * 5 + 1]; m[p + 14] = z; m[p + 15] = 1;
            woods.instanceColor.array.set([w * look[0], w * look[1], w * look[2]], i * 3); woods.geometry.attributes.iCell.array[i * 4 + 3] = 2;
            if (i % 400 === 399) yield;
        }
        for (const a of [woods.instanceMatrix, woods.instanceColor, woods.geometry.attributes.iCell]) a.onUpload(dropArray);
        stats.triangles = land.geometry.index.count / 3 + sky.geometry.index.count / 3 + woods.geometry.index.count / 3 * n;
        yield; step = 'water';
        const data = yield* prepare(wet.list, low);
        yield;
        kit.water = createFountains(T, { shared: mats.shared, features: wet.list, data, low, name: 'cbd', order: -1, kept: wet.kept ||= {} });
        for (const m of kit.water.meshes) { m.name = m.name.replace('W2 ', 'W2 cbd '); add(m); }
        yield; step = 'props';
        const quad = (m, uv) => { const g = new Geo(8); g.quad([-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1], m, uv); return g.build(T); };
        for (const id in PROPS) {
            const leafy = CROWNS[id], geo = leafy ? crown(!low, leafy).build(T) : id === 'mark' ? quad({ l: 255, k: 0, t: 1, p: 30, c: [1, 1, 1] }) : id === 'pool' ? quad({ l: 0, k: 0, c: [1, 1, 1] }, [[-1, -1], [1, -1], [1, 1], [-1, 1]]) : SETS_OF[id] ? setGeo(new Geo(3000), id, (hex, wood) => wood ? { l: LAYER.PLANK, k: 0, p: 12, c: lin(hex, 1.15) } : plain(hex), !low).build(T) : prop(id, !low).build(T);
            const mesh = kit.props.meshes[id] = add(pool(geo, leafy ? mats.leaf : id === 'mark' ? mats.ground : id === 'pool' ? mats.pool : mats.solid, id, PROPS[id][2], { cast: id === 'trunk' || id === 'lamp' || id === 'lantern' || (id === 'car' || id === 'signal') && !low || leafy && !low, receive: id === 'mark', order: id === 'pool' ? 3 : id === 'mark' ? 0 : -3 }));
            if (leafy) mesh.customDepthMaterial = mats.leafDepth;
            yield;
        }
        if (!low) {
            kit.near = { meshes: [], dirty: new Uint8Array(ARCH.length), x: NaN, y: 0, z: 0, fx: 0, fy: 0, fz: 0, zoom: 0 };
            for (const id of ARCH) { step = 'near ' + id; kit.near.meshes.push(add(pool(archetype(parts, id).build(T), mats.solid, 'near ' + id, CAP[id], { order: -4 }))); yield; }
        }
        // T-032 L3b-1: the great river: its water, embankments, weir, island and boats (../river).
        if (river && water) {
            it = riverSteps({ T, Geo, group, mats, city, base, heightAt, water, low, single, name: s => { step = 'river ' + s; } });
            while (!(r = it.next()).done) yield;
            kit.river = r.value;
            stats.triangles += kit.river.triangles;
        }
        step = 'reveal';
        // One new thing per frame: a mesh, then on a later frame its shadow.
        for (const o of group.children) { o.visible = false; kit.queue.push([o, false]); if (o.castShadow) { o.castShadow = false; kit.queue.push([o, true]); } }
        yield;
    }
    function dispose() {
        gen++;
        job = null;
        if (kit) {
            for (const b of blocks) { dropBlock(b); b.near = null; b.d = Infinity; }
            if (kit.river) kit.river.dispose();
            if (fleet) fleet.dispose();
            scene.remove(kit.group);
            kit.water?.dispose();
            for (const o of kit.group.children) drop(o);
            kept.shared.uLayers.value = null;
            kit.texture.dispose();
            kit = null;
        }
        parts = null;
        scratch = null;
        dropColliders();
        compiling = false;
        if (state !== 'idle') stats.disposals++;
        state = 'idle';
        stats.ready = false;
        stats.near = stats.nearInstances = stats.nearTriangles = stats.blocks = stats.pending = 0;
    }
    // Every program, compiled off the frame (renderer.compile links in the background).
    function show() {
        const t = performance.now();
        compiling = true;
        if (renderer?.compile) { for (const o of kit.group.children) o.visible = true; renderer.compile(kit.group, view, scene); for (const o of kit.group.children) o.visible = false; }
        stats.showMs = Math.max(stats.showMs, performance.now() - t);
    }
    function programsReady() {
        if (!renderer?.properties) return true;
        for (const m of [kit.mats.solid, kit.mats.leaf, kit.mats.ground, kit.mats.pool, ...kit.water.materials, ...(kit.river ? kit.river.materials : [])]) {
            const programs = renderer.properties.get(m).programs;
            if (programs) for (const p of programs.values()) if (!p.isReady()) return false;
        }
        return true;
    }
    // Far from all water: 200 m from the river, and beyond the 125 m within which jets are drawn.
    const farFromWater = (x, z) => !(kit.river && kit.river.away(x, z) <= 200) && wet.list.every(f => Math.hypot(f.x - x, f.z - z) > 125);
    // At the first load, far from the water: it comes some frames later, when its programs are compiled.
    function lateWater(force, x, z) {
        const L = kit.late, far = farFromWater(x, z);
        if (force ? far : !renderer?.compile) return;
        if (!force && far && !L.compiling) { L.compiling = true; for (const o of L) renderer.compile(o, view, scene); return; }
        if (!force && far && !programsReady()) return;
        kit.late = null; kept.wet = true;
        for (const o of L) { o.shown = o.visible = true; if (o.onShow) o.onShow(); }
    }
    function reveal(all, x, z) {
        if (!kit.group.parent) scene.add(kit.group);
        if (!kept.wet) {
            if (all && farFromWater(x, z)) { kit.late = [...(kit.river ? kit.river.waters : []), ...kit.water.meshes]; kit.queue = kit.queue.filter(q => !kit.late.includes(q[0])); }
            else kept.wet = true;
        }
        do {
            const next = kit.queue.shift();
            if (!next) break;
            const [o, cast] = next;
            if (cast) o.castShadow = true;
            else { o.shown = true; o.visible = !o.pooled || o.count > 0; if (o.onShow) o.onShow(); }
        } while (all);
        if (!kit.queue.length) { compiling = false; stats.ready = true; }
    }
    function run(ms) {
        const start = performance.now();
        let done = false;
        for (;;) {
            const a = performance.now(), r = job.next(), d = performance.now() - a;
            if (d > stats.maxStepMs) { stats.maxStepMs = d; stats.maxStep = step; }
            if (r.done) { job = null; done = true; break; }
            // The next step may take twice as long as this one did: stop early rather than overrun.
            // Canvas work and uploads vary too much to predict: one step per slice.
            if (ms < Infinity && (step === 'paint' || step.includes('mesh') || performance.now() - start + Math.max(2 * d, ms / 2) > ms)) break;
        }
        const t = performance.now() - start;
        stats.buildMs += t;
        if (ms < Infinity) stats.maxSliceMs = Math.max(stats.maxSliceMs, t);
        return done;
    }
    // The kit file is fetched and decoded (in a worker) before the first slice; without it (offline,
    // PHONE_LOW) the city is built from its own shells alone.
    function begin() {
        const mine = ++gen;
        state = 'loading';
        return (low ? Promise.resolve(null) : loadKit().catch(() => null)).then(p => {
            if (gen !== mine || state !== 'loading') return;
            parts = p || null;
            job = buildSteps();
            state = 'building';
        });
    }

    // ---- streaming of the blocks: distances every 2 m of camera travel, then one job at a time,
    // nearest block first (its bands when it comes within RADII.BANDS).
    // PHONE_LOW has no near level and a smaller triangle budget: its blocks load 58 m
    // later, their details 45 m later, and its
    // street furniture stands within NEARER of the usual radius.
    let current = null;
    const load = low ? RADII.LOAD - 58 : RADII.LOAD, gap = (b, x, y, z) => { const dx = Math.max(b.x0 - x, 0, x - b.x1), dy = Math.max(0, y - base - b.h), dz = Math.max(b.z0 - z, 0, z - b.z1); return Math.sqrt(dx * dx + dy * dy + dz * dz); };
    const loadOf = b => grow && b.c.type === 'Y' ? Math.min(load, GROW_STANDS) : load;      // the stadium's far form is good enough beyond
    function measure(x, y, z) {
        kit.x = x; kit.y = y; kit.z = z;
        for (const b of blocks) {
            b.d = gap(b, x, y, z);
            if (b.mesh && b.d > loadOf(b) + RADII.HYST) { if (current?.b === b) { job = null; current = null; } dropBlock(b); }
            else if (b.mesh && b !== current?.b) setFull(b);
            if (b.near && b.d > RADII.BANDS + RADII.HYST) { b.near = null; kit.near.dirty.fill(1); }
        }
    }
    function nextJob(reach) {
        let best = null, bd = reach, bands = false, pending = 0;
        for (const b of blocks) {
            const want = !b.mesh ? loadOf(b) : kit.near && !b.near && b.c.buildings.length ? RADII.BANDS : 0;
            if (b.d >= want) continue;
            if (!b.mesh) pending++;
            // Bands of a block 60 m away and its neighbour's walls 120 m away are equally urgent.
            const key = b.mesh ? b.d + 60 : b.d;
            if (b.d < reach && key < bd + (b.mesh ? 60 : 0)) { bd = key; best = b; bands = !!b.mesh; }
        }
        stats.pending = pending;
        if (!best) return false;
        current = { b: best, bands, ms: 0 };
        job = bands ? bandSteps(best) : blockSteps(best);
        return true;
    }
    function stream(x, y, z, force) {
        if (force || (x - kit.x) ** 2 + (y - kit.y) ** 2 + (z - kit.z) ** 2 > 4 || kit.x !== kit.x) measure(x, y, z);
        do {
            if (!job && !nextJob(force ? 60 : load)) return;
            const t = performance.now(), done = run(force ? Infinity : CBD.sliceMs);
            if (!done) return;
            stats.maxBlockMs = Math.max(stats.maxBlockMs, performance.now() - t);
            const c = current;
            current = null;
            if (!c.bands) showBlock(c.b);
        } while (force);
    }

    const west = CITY.x0 - (grow ? grow.reach : 0), distance = (x, z) => Math.hypot(Math.max(west - x, 0, x - CITY.x0 - CITY.n * CITY.pitch), Math.max(CITY.z0 - z, 0, z - CITY.z0 - CITY.n * CITY.pitch));
    function update(x, z, u = x, v = z, force = false, dt = 0) {
        const d = Math.min(distance(x, z), distance(u, v));
        if (d > CITY.unload) { if (state !== 'idle') dispose(); return; }
        if (state === 'idle') { if (d <= CITY.load) begin(); return; }
        if (state === 'building') { if (run(force ? Infinity : CBD.sliceMs)) { state = 'ready'; stats.builds++; } }
        if (state === 'ready') {
            const eye = view && !force ? view.position : null, ex = eye ? eye.x : x, ey = eye ? eye.y : base + 2, ez = eye ? eye.z : z;
            if (!stats.ready) { if (!compiling && !force) show(); else if (force || programsReady()) reveal(force, x, z); }
            else stream(ex, ey, ez, force);
            if (force) stream(ex, ey, ez, true);
            if (stats.ready) { const P = kit.props; if (force || !((ex - P.x) ** 2 + (ez - P.z) ** 2 < RADII.STEP ** 2)) fillProps(ex, ez); else lights(false); }
        }
        colliders(x, z, u, v, force);
        if (kit) {
            if (kit.water) { kit.water.tick(dt); if (stats.ready && kit.late) lateWater(force, x, z); if (stats.ready && !kit.late) { const eye = view && !force ? view.position : null; kit.water.update(eye ? eye.x : x, eye ? eye.z : z, force); } }
            lightMaterials(kit.mats.shared, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog);
            if (kit.river && stats.ready) {
                if (fleet) fleet.update(x, z, u, v);
                kit.river.update(view && !force ? view.position : { x, y: base + 2, z }, fleet);
            }
            const pools = kit.props.meshes.pool;   // light pools add nothing by day
            if (pools) pools.visible = !!pools.shown && pools.count > 0 && kit.mats.shared.uNight.value > 0;
        }
    }

    // Third-person camera: on the segment from the subject to the camera, stop in front of the first
    // building. ../index.js calls this before the frame is drawn; no allocation.
    const PADS = [0.55, 0.25, 0.05];   // the widest margin that leaves the subject outside
    function entry(t, pad, sx, sy, sz, dx, dy, dz) {
        let a = 0, b = 1, outside = sy < t.y0 || sy > t.y1;
        if (Math.abs(dy) < 1e-6) { if (outside) return 1; }
        else { const u = (t.y0 - sy) / dy, v = (t.y1 - sy) / dy; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
        for (let i = 0; i < t.planes.length; i += 3) {
            const nx = t.planes[i], nz = t.planes[i + 1], s = nx * sx + nz * sz - t.planes[i + 2] - pad, d = nx * dx + nz * dz;
            if (s > 0) outside = true;
            if (Math.abs(d) < 1e-6) { if (s > 0) return 1; }
            else if (d < 0) a = Math.max(a, -s / d);
            else b = Math.min(b, -s / d);
        }
        return !outside ? -1 : a < b ? a : 1;
    }
    function clampCamera(p, sx, sy, sz) {
        const dx = p.x - sx, dy = p.y - sy, dz = p.z - sz;
        if (dx * dx + dy * dy + dz * dz > 900) return false;   // a free camera, not the follow camera
        let best = 1;
        for (let q = 0; q < blocks.length; q++) {
            const b = blocks[q];
            if (sx < b.x0 - 32 || sx > b.x1 + 32 || sz < b.z0 - 32 || sz > b.z1 + 32) continue;
            for (let i = 0; i < b.prisms.length; i++) for (let k = 0; k < 3; k++) {
                const hit = entry(b.prisms[i], PADS[k], sx, sy, sz, dx, dy, dz);
                if (hit >= 0) { best = Math.min(best, hit); break; }
            }
        }
        if (best >= 1) return false;
        p.x = sx + dx * best; p.y = sy + dy * best; p.z = sz + dz * best;
        // Squeezed against a wall: look over the subject's head instead of through it.
        const left = best * Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (left < 1.4) p.y += (1.4 - left) * 0.5;
        return true;
    }
    // Shallow water of the fountains and ponds for wading and splashes (../swim.js); null where there is none.
    function waterAt(x, z, out) {
        for (const b of wet.basins) {
            const dx = x - b.x, dz = z - b.z;
            if (dx * dx + dz * dz > b.reach * b.reach || !b.r && !b.ring && (Math.abs(dx * b.c - dz * b.s) > b.hx || Math.abs(dx * b.s + dz * b.c) > b.hz) || b.ring && !inRing(b.ring, x, z)) continue;
            const o = out || { flow: [0, 0] };
            o.level = b.level; o.depth = b.depth; o.kind = 'pool'; o.flow[0] = o.flow[1] = 0;
            return o;
        }
        return null;
    }
    const fleet = river && !low ? installFleet({ CANNON: C, physicsWorld, material, plan: river }) : null;
    let graph = null;
    return {
        waterAt, waters: wet, get water() { return kit?.water; },
        fleet, get river() { return kit && kit.river; },
        // Traffic lights and the lane graph for a later traffic task: signals.js.
        signals: city.signals, signalState: (id, seconds = clock.now()) => signalState(city.signals, id, seconds), signalClock: clock, get laneGraph() { return graph || (graph = laneGraph(city)); },
        update, dispose, stats, plan: city, base, CBD, CITY, map: mapLayer(city), clampCamera, blocks, RADII,
        // Resolves when the far level can be built (../index.js then primes the spawn point).
        load: () => state === 'idle' ? begin() : Promise.resolve(),
        prime: (x, z) => update(x, z, x, z, true),
        floorAt: (x, z) => { const f = city.floorAt(x, z); return f === null ? null : base + f; },
        attach(r, camera) { renderer = r; view = camera; if (kit?.near && stats.ready) lod(kit.near, camera, false); },
        // Nothing left to build round the camera.
        get settled() { return stats.ready && !job && !stats.pending && !kit.late; },
        get state() { return state; }, get group() { return kit && kit.group; }, get near() { return kit && kit.near; }, get compiling() { return compiling; },
        spots, liveSet: live, liveBodies: () => bodies.filter((b, i) => live[i])
    };
}
