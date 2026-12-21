import { ROADS2, JUNCTIONS, CROSS, DECKS } from './roads.js';
import { installRoads, deckIndex } from './roadmesh.js';
import { clipmap } from './clipmap.js';
import { LAND, bakeTerrain } from './terrain.js';
import { GRID } from './grid.js';
import { stream } from './chunks.js';
import * as waterModule from './water.js';
import { installSwim } from './swim.js';
import { installRails, deckJoints } from './rails.js';

// A namespace import: lagoonCurrent is new in S2c-4 and a test harness may serve an older water.js.
const { installWater, riverCenter, riverWidth } = waterModule;

const spawn = { x: 96, z: 24 };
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

// Bake the coastline once at 8 m per pixel. Both map scales then need just one canvas blit.
// S2c-3: water (sea and lagoon, grid <= 0) dark blue, land green, then the whole river as a blue ribbon
// (2 * riverWidth wide, waterfall strip included) from x = -1080 into the lagoon.
function landMask(grid, river2EndX) {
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
    ctx.putImageData(pixels,0,0);
    // Pixel (i,j) is centred on node (2i,2j).
    const left = x0 - px / 2, top = z0 - px / 2;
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
    return (g,x,z,scale) => g.drawImage(image,(left-x)*scale,(top-z)*scale,w*px*scale,h*px*scale);
}

export function installWorld2({ THREE, CANNON, scene, physicsWorld, material, profile, player, state,
    camera, sunVector, sunLight, DETAIL_LAYER, showBanner }) {
    const installStart = performance.now();
    // On a first visit the dynamic imports can precede service worker activation.
    // Replay those same-origin reads once under the worker for its runtime cache.
    const sw = navigator.serviceWorker;
    if (sw && !sw.controller) {
        sw.addEventListener('controllerchange', () => {
            for (const file of ['swim.js', 'splash.js', 'index.js', 'terrain.js', 'roads.js', 'roadmesh.js', 'base.js', 'cresta-data.js', 'chunks.js', 'clipmap.js', 'water.js', 'grid.js', 'rails.js', 'graphs.js']) {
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
    const drawLand = landMask(terrain.grid, water.river2EndX);
    const swim = installSwim({ THREE, CANNON, scene, physicsWorld, heightAt, waterAt: water.waterAt, inLand, state,
        player, showBanner, onRecover: (x, z) => chunks.prime(x, z), lagoonCurrent: waterModule.lagoonCurrent });
    const before = scene.onBeforeRender;
    scene.onBeforeRender = function(renderer, scene, view, target) {
        before.call(this, renderer, scene, view, target);
        roads.update(view.position.x, view.position.z);
        if (!camera || view !== camera) return;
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
        visual.prime(x,z);
        water.prime(x,z);
        swim.prime();
    }
    // L2a-3b: lane/sidewalk graphs for L5 traffic, loaded on first use only.
    let graphs;
    const loadGraphs = () => graphs || (graphs = import('./graphs.js').then(m => m.buildGraphs()));
    let installMs;
    const ready = Promise.resolve().then(() => {
        prime(spawn.x, spawn.z);
        installMs = performance.now() - installStart;
    });
    const extent = Math.max(...LAND.map(([x, z]) => Math.max(Math.abs(x - spawn.x), Math.abs(z - spawn.z))));
    return { ready, PLACES, deckHeightAt: deckJoints(DECKS, deckIndex(DECKS)), heightAt, waterAt: water.waterAt, meshHeightAt: visual.meshHeightAt,
        prime, update, districtAt, drawLand, extent, bakeMs, get installMs() { return installMs; },
        swim, rails, roads, graphs: loadGraphs, surfaceAt: visual.surfaceAt, normalAt: visual.normalAt, setTint: visual.setTint, rebuild: visual.stats,
        get chunks() { return chunks.active.size; },
        get tris() { return chunks.active.size * 512; },
        get updateMs() { return updateMs; } };
}
