import { ROADS2, JUNCTIONS, CROSS, DECKS } from './roads.js';
import { installRoads, deckIndex } from './roadmesh.js';
import { clipmap } from './clipmap.js';
import { LAND, bakeTerrain } from './terrain.js';
import { GRID } from './grid.js';
import { stream } from './chunks.js';
import * as waterModule from './water.js';
import { installSwim } from './swim.js';
import { installRails, deckJoints } from './rails.js';
import { TOWNS } from './towns/index.js';

// A namespace import: lagoonCurrent is new in S2c-4 and a test harness may serve an older water.js.
const { installWater, riverCenter, riverWidth } = waterModule;

const spawn = { x: 96, z: 24 }, home = { ...spawn };
export const PLACES = { spawn, teleports: [{ id: 'START', ...spawn, h: 0, icon: '📍' }] };
export const districtAt = () => 'world2_start';

function inLand(x, z) {
    let inside = false;
    for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
        const a = LAND[j], b = LAND[i];
        if ((a[1] > z) !== (b[1] > z) && x - a[0] < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])) inside = !inside;
    }
    return inside;
}

// Until L1 S2, keep a 40 m buffer on the seaward side of the coast.
function limit(body, heightAt, clearance) {
    const p = body.position, v = body.velocity;
    let inside = false, best = Infinity, nx, nz;
    for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
        const a = LAND[j], b = LAND[i], dx = b[0] - a[0], dz = b[1] - a[1];
        const x = p.x - a[0], z = p.z - a[1];
        if ((a[1] > p.z) !== (b[1] > p.z) && x < dx * z / dz) inside = !inside;
        const t = Math.min(1, Math.max(0, (x * dx + z * dz) / (dx * dx + dz * dz)));
        const u = x - t * dx, w = z - t * dz, d = u * u + w * w;
        if (d < best) { best = d; nx = u; nz = w; }
    }
    if (inside || best <= 1600) return;
    const excess = 1 - 40 / Math.sqrt(best);
    p.x -= nx * excess;
    p.z -= nz * excess;
    p.y = Math.max(p.y, heightAt(p.x, p.z) + clearance);
    const out = Math.max(0, (nx * v.x + nz * v.z) / best);
    v.x -= nx * out;
    v.z -= nz * out;
    body.aabbNeedsUpdate = true;
}

// Minimap road strokes in baked pixels (8 m): light tones that read on land green and sea blue.
export const MAP_ROADS = { freeway: [3, 'rgb(244,236,206)'], coast: [2, 'rgb(236,220,168)'],
    lane: [1, 'rgb(222,222,214)'], mountain: [1.5, 'rgb(226,206,168)'] };

// L3-0 minimap tones: dark roof footprints, light streets (the lane tone), the green.
export const MAP_TOWN = { roof: [92, 58, 50], street: [222, 222, 214], green: [112, 150, 90] };

// L3-0: a town's stored map layer (towns/*.js map) written into the baked pixels. A pixel takes
// a layer when its centre is inside it (streets: within max(half, 0.71 px) of the centre line,
// so every pixel the line crosses is street); a footprint fills at least the pixel under its
// centre. Streets, the green, then footprints.
function townPixels(data, w, h, map, left, top, px) {
    const fill = (rgb, x0, z0, x1, z1, inside) => {
        for (let i = Math.max(0, Math.floor((x0 - left) / px)); i <= Math.min(w - 1, Math.floor((x1 - left) / px)); i++)
            for (let j = Math.max(0, Math.floor((z0 - top) / px)); j <= Math.min(h - 1, Math.floor((z1 - top) / px)); j++)
                if (inside(left + (i + 0.5) * px, top + (j + 0.5) * px)) data.set(rgb, 4 * (j * w + i));
    };
    for (const [ax, az, bx, bz, half, b0, b1] of map.streets) {
        const r = Math.max(half, px * 0.71), dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
        fill(MAP_TOWN.street, Math.min(ax, bx) - r, Math.min(az, bz) - r, Math.max(ax, bx) + r, Math.max(az, bz) + r, (x, z) => {
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
            return Math.hypot(x - ax - t * dx, z - az - t * dz) <= r;
        });
        for (const [on, cx, cz] of [[b0, ax, az], [b1, bx, bz]]) if (on)
            fill(MAP_TOWN.street, cx - map.bulbR, cz - map.bulbR, cx + map.bulbR, cz + map.bulbR, (x, z) => Math.hypot(x - cx, z - cz) <= map.bulbR);
    }
    // [x, z, ry, w, d]: local x (cos ry, -sin ry) spans w, local z (sin ry, cos ry) spans d.
    const box = (rgb, [ox, oz, ry, bw, bd]) => {
        const r = Math.hypot(bw, bd) / 2, c = Math.cos(ry), s = Math.sin(ry);
        fill(rgb, ox - r, oz - r, ox + r, oz + r, (x, z) => Math.abs((x - ox) * c - (z - oz) * s) <= bw / 2 && Math.abs((x - ox) * s + (z - oz) * c) <= bd / 2);
        fill(rgb, ox, oz, ox, oz, () => true);
    };
    const [gx, gz, gry, gw, gd] = map.green;
    box(MAP_TOWN.green, [gx, gz, gry, gd, gw]);
    for (const b of map.buildings) box(MAP_TOWN.roof, b);
}

// Bake the coastline once at 8 m per pixel. Both map scales then need just one canvas blit.
// S2c-3: water (sea and lagoon, grid <= 0) dark blue, land green, then the whole river as a blue ribbon
// (2 * riverWidth wide, waterfall strip included) from x = -1080 into the lagoon.
// L3-0: towns' stored minimap layers (towns/maps.js since L3-1) are written into the same pixels.
function landMask(grid, river2EndX, towns = TOWNS.map(t => t.map)) {
    const { x0, z0, step, nx, nz } = GRID, k = 2, px = step * k;
    const image = document.createElement('canvas');
    const w = image.width = Math.ceil(nx / k), h = image.height = Math.ceil(nz / k);
    const ctx = image.getContext('2d'), pixels = ctx.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const land = grid[Math.min(nz - 1, j * k) * nx + Math.min(nx - 1, i * k)] > 0;
        const p = 4 * (j * w + i);
        pixels.data[p] = land ? 80 : 24;
        pixels.data[p+1] = land ? 116 : 62;
        pixels.data[p+2] = land ? 85 : 92;
        pixels.data[p+3] = 255;
    }
    // Pixel (i,j) is centred on node (2i,2j).
    const left = x0 - px / 2, top = z0 - px / 2;
    const townStart = performance.now();
    for (const map of towns) townPixels(pixels.data, w, h, map, left, top, px);
    const townMs = performance.now() - townStart;
    ctx.putImageData(pixels,0,0);
    // The river ends where its centreline first reaches the sea (grid <= 0); overlap the lagoon by 24 m.
    const below = x => grid[Math.round((riverCenter(x) - z0) / step) * nx + Math.round((x - x0) / step)] <= 0;
    let end = -1080;
    while (end < 480 && !below(end)) end += 2;
    end = Math.min(480, end + 24);
    function ribbon(start, end, center, width, minHalf) {
        const bank = [];
        for (let x = start; ; x += 4) {
            const xc = Math.min(x, end), zc = center(xc), half = Math.max(width(xc), minHalf);
            bank.push([xc, zc - half]);
            if (xc === end) break;
        }
        ctx.fillStyle = 'rgb(70,130,165)';
        ctx.beginPath();
        bank.forEach(([x, z], i) => i ? ctx.lineTo((x - left) / px, (z - top) / px) : ctx.moveTo((x - left) / px, (z - top) / px));
        for (let i = bank.length - 1; i >= 0; i--) {
            const x = bank[i][0], zc = center(x), half = Math.max(width(x), minHalf);
            ctx.lineTo((x - left) / px, (zc + half - top) / px);
        }
        ctx.closePath();
        ctx.fill();
    }
    ribbon(-1080, end, riverCenter, riverWidth, px);
    if (river2EndX !== undefined)
        ribbon(waterModule.river2StartX, river2EndX + 24, waterModule.river2Center, waterModule.river2Width, px / 2);
    // L2a-3b: the road network on top (decks in their class colour), platforms as discs.
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const cls of ['mountain', 'lane', 'coast', 'freeway']) {
        const [width, colour] = MAP_ROADS[cls];
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.beginPath();
        for (const r of ROADS2) {
            if (r.cls !== cls || r.needsDeck && !r.deck) continue;
            r.pts.forEach(([x, z], i) => i ? ctx.lineTo((x - left) / px, (z - top) / px) : ctx.moveTo((x - left) / px, (z - top) / px));
        }
        ctx.stroke();
    }
    ctx.fillStyle = MAP_ROADS.freeway[1];
    for (const d of DECKS) if (d.kind === 'platform') {
        ctx.beginPath();
        ctx.arc((d.pts[0][0] - left) / px, (d.pts[0][1] - top) / px, d.half / px, 0, Math.PI * 2);
        ctx.fill();
    }
    // T-032 MD: grid is a Float32 decode of the Int16 terrain; draw shares this scope, so drop it.
    grid = null;
    const draw = (g,x,z,scale) => g.drawImage(image,(left-x)*scale,(top-z)*scale,w*px*scale,h*px*scale);
    draw.townMs = townMs;
    return draw;
}

export function installWorld2({ THREE, CANNON, scene, physicsWorld, material, profile, player, state,
    camera, sunVector, sunLight, DETAIL_LAYER, showBanner }) {
    const installStart = performance.now();
    // On a first visit the dynamic imports can precede service worker activation.
    // Replay those same-origin reads once under the worker for its runtime cache.
    const sw = navigator.serviceWorker;
    if (sw && !sw.controller) {
        sw.addEventListener('controllerchange', () => {
            for (const file of ['swim.js', 'splash.js', 'index.js', 'terrain.js', 'roads.js', 'roadmesh.js', 'base.js', 'cresta-data.js', 'chunks.js', 'clipmap.js', 'water.js', 'grid.js', 'rails.js', 'graphs.js', 'town.js',
                'towns/index.js', 'towns/maps.js', ...TOWNS.map(t => 'towns/' + t.id + '.js')]) {
                fetch(new URL(file, import.meta.url)).catch(() => {});
            }
        }, { once: true });
    }
    const start = performance.now();
    const terrain = bakeTerrain({roads: ROADS2, junctions: JUNCTIONS});
    const { heightAt } = terrain;
    const bakeMs = performance.now() - start;
    const chunks = stream(CANNON, physicsWorld, heightAt, profile, 'Trimesh', material);
    // L2a-3b: physics-only deck rails, streamed around the player and the driven car.
    const rails = installRails(CANNON, physicsWorld, DECKS, ROADS2);
    const roads = installRoads(THREE, scene, ROADS2, terrain.profiles, JUNCTIONS, terrain.fills, CROSS, terrain.heightAt, DECKS);
    terrain.roadAt = roads.roadAt;
    const visual = clipmap(THREE, scene, terrain);
    const water = installWater(THREE, scene, terrain, { sunVector, sunLight, detailLayer: DETAIL_LAYER });
    const maskStart = performance.now();
    const drawLand = landMask(terrain.grid, water.river2EndX);
    // ms: the town layer alone; maskMs: the whole bake (TD7 compares it with main's installMs share).
    const townMap = { done: true, ms: drawLand.townMs, maskMs: performance.now() - maskStart };
    // L3-1 towns (L3-0 Capeside generalized): the minimap layers above come from towns/maps.js (no
    // planning at startup). town.js and a town's definition are imported when the player or the
    // driven car comes within its stream.unload (650 m) of the town's hub; each town then plans,
    // builds and streams itself (load 450 m, unload 650 m). At most two towns have an instance: a
    // third one within reach evicts the farther instance (disposed). ?town=<id> spawns on that
    // town's green and loads it before the first prime; unknown ids are ignored.
    const flagId = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('town') : null;
    const flagTown = TOWNS.find(t => t.id === flagId) || null;
    if (flagTown) [spawn.x, spawn.z] = flagTown.map.spawn;
    const UNLOAD2 = 650 ** 2, MAX_TOWNS = 2, resident = new Map();
    // Town colliders share one cap (rails keep their own pool).
    const bodyCap = { live: 0, max: 80 };
    let townModule = null, lastRenderer = null;
    const townFxFlag = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('townfx') : null;
    const d2 = (t, x, z) => (x - t.hub[0]) ** 2 + (z - t.hub[1]) ** 2;
    function loadTown(t) {
        const r = { t, town: null, dead: false };
        resident.set(t.id, r);
        r.ready = Promise.all([townModule || (townModule = import('./town.js')), import('./towns/' + t.id + '.js')]).then(([m, d]) => {
            if (r.dead) return;
            const def = { ...(d.TOWN || d.CAPESIDE), hub: t.hub };
            // T-032 MD (TB): ?townfx=<n> (town.js bit mask) replaces the profile default for phone A/B tests.
            r.town = m.installTown({ THREE, CANNON, scene, physicsWorld, def, roads: ROADS2, heightAt, waterAt: water.waterAt,
                profile, material: rails.material, sunVector, sunLight, laneMaterial: () => scene.getObjectByName('W2 road lane')?.material,
                bodyCap, ...(m.townFx ? { fx: m.townFx(profile, townFxFlag) } : {}) });
            if (lastRenderer) r.town.attach(lastRenderer, camera);
        });
        return r.ready;
    }
    function evict(r) {
        r.dead = true;
        if (r.town) r.town.dispose();
        resident.delete(r.t.id);
    }
    // Towns within reach of the player or the car get an instance, nearest first (no allocation
    // unless a town is added or evicted).
    function townsAt(x, z, u = x, v = z) {
        for (const t of TOWNS) {
            if (resident.has(t.id)) continue;
            const d = Math.min(d2(t, x, z), d2(t, u, v));
            if (d >= UNLOAD2) continue;
            if (resident.size >= MAX_TOWNS) {
                let far = null, fd = d;
                for (const r of resident.values()) { const e = Math.min(d2(r.t, x, z), d2(r.t, u, v)); if (e > fd) { fd = e; far = r; } }
                if (!far) continue;
                evict(far);
            }
            loadTown(t);
        }
    }
    function updateTowns(x, z, u, v, force) {
        townsAt(x, z, u, v);
        for (const r of resident.values()) if (r.town) force ? r.town.prime(x, z) : r.town.update(x, z, u, v);
    }
    // The resident town nearest the player (tests and the debug handle).
    function nearestTown() {
        let best = null, bd = Infinity;
        const p = player.position;
        for (const r of resident.values()) if (r.town) { const d = d2(r.t, p.x, p.z); if (d < bd) { bd = d; best = r.town; } }
        return best;
    }
    const swim = installSwim({ THREE, CANNON, scene, physicsWorld, heightAt, waterAt: water.waterAt, inLand, state,
        player, showBanner, onRecover: (x, z) => chunks.prime(x, z), lagoonCurrent: waterModule.lagoonCurrent });
    const before = scene.onBeforeRender;
    scene.onBeforeRender = function(renderer, scene, view, target) {
        before.call(this, renderer, scene, view, target);
        roads.update(view.position.x, view.position.z);
        if (!camera || view !== camera) return;
        // T-032 MD: road layers drop their CPU copies after upload; rebuild them on a context restore.
        if (renderer !== lastRenderer && renderer.domElement && roads.restore)
            renderer.domElement.addEventListener('webglcontextrestored', () => { roads.restore(); for (const r of resident.values()) r.town?.dispose(); });
        lastRenderer = renderer;
        for (const r of resident.values()) if (r.town) r.town.attach(renderer, camera);
        const driving = state.mode === 'CAR';
        const focus = driving ? state.currentVehicle.chassisBody.position : player.position;
        const y = heightAt(focus.x, focus.z);
        if (sunLight && sunVector) {
            sunLight.target.position.y = y;
            sunLight.position.y = y + 175 * Math.max(.35, sunVector.y);
            sunLight.updateMatrixWorld();
            sunLight.target.updateMatrixWorld();
        }
        const cockpit = driving && state.cameraMode >= 2;
        if (!cockpit) {
            const p = camera.position;
            p.y = Math.max(p.y, heightAt(p.x,p.z) + .6);
            camera.updateMatrixWorld(true);
        }
        swim.underwater(camera.position, cockpit);
    };
    const sleeping = new Set();
    const radius2 = chunks.load ** 2;
    let updateMs = 0;
    function update(x, z, dt) {
        const t = performance.now();
        const driving = state.mode === 'CAR';
        const focus = driving ? state.currentVehicle.chassisBody : player;
        limit(focus, heightAt, driving ? 0.17 : 1.22);
        // S2c-4: water depth rules on the focus body before the step (may move a recovered car).
        swim.update(dt, driving);
        x = focus.position.x;
        z = focus.position.z;
        rails.focus = focus;
        rails.update(player.position.x, player.position.z, x, z);
        updateTowns(player.position.x, player.position.z, x, z, false);
        // Record ownership before S1 sleeps distant bodies. Never unpark the driver.
        for (const body of physicsWorld.bodies) {
            if (body.type !== CANNON.Body.DYNAMIC) continue;
            if (driving && body === player) { sleeping.delete(body); continue; }
            const p = body.position;
            if ((p.x - x) ** 2 + (p.z - z) ** 2 > radius2) {
                if (body.sleepState !== CANNON.Body.SLEEPING) sleeping.add(body);
            } else if (sleeping.delete(body)) body.wakeUp();
        }
        // An index.html cached before S2b passes no camera; follow the focus instead (D-320).
        const eye = camera ? camera.position : focus.position;
        if (chunks.update(x, z)) visual.update(eye.x, eye.z, t);
        else { visual.stats.level = -1; visual.stats.ms = 0; }
        water.update(eye.x, eye.z, dt);
        updateMs = performance.now() - t;
    }
    function prime(x,z) {
        chunks.prime(x,z);
        rails.prime(x,z,x,z);
        updateTowns(x, z, x, z, true);
        visual.prime(x,z);
        water.prime(x,z);
        swim.prime();
    }
    // L2a-3b: lane/sidewalk graphs for L5 traffic, loaded on first use only.
    let graphs;
    const loadGraphs = () => graphs || (graphs = import('./graphs.js').then(m => m.buildGraphs()));
    let installMs;
    const ready = (flagTown ? (townsAt(spawn.x, spawn.z), resident.get(flagTown.id)?.ready || loadTown(flagTown)) : Promise.resolve()).then(() => {
        prime(spawn.x, spawn.z);
        installMs = performance.now() - installStart;
    });
    const extent = Math.max(...LAND.map(([x, z]) => Math.max(Math.abs(x - home.x), Math.abs(z - home.z))));
    return { ready, PLACES, deckHeightAt: deckJoints(DECKS, deckIndex(DECKS)), heightAt, waterAt: water.waterAt, meshHeightAt: visual.meshHeightAt,
        prime, update, districtAt, drawLand, extent, bakeMs, get installMs() { return installMs; },
        swim, rails, roads, get town() { return nearestTown(); }, TOWNS,
        // L3-1: the resident instances (id -> town), one by id (null when it has none).
        get towns() { const m = new Map(); for (const [id, r] of resident) if (r.town) m.set(id, r.town); return m; },
        townOf: id => resident.get(id)?.town || null, townsReady: () => Promise.all([...resident.values()].map(r => r.ready)), townMap, graphs: loadGraphs, surfaceAt: visual.surfaceAt, normalAt: visual.normalAt, setTint: visual.setTint, rebuild: visual.stats,
        get chunks() { return chunks.active.size; },
        get tris() { return chunks.active.size * 512; },
        get updateMs() { return updateMs; } };
}
