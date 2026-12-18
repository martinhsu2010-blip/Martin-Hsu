// T-032 L1 S2c Node geometry, contract and zero-allocation regression checks.
import assert from 'node:assert/strict';
import inspector from 'node:inspector';
import v8 from 'node:v8';
import * as THREE from '../../libs/three/build/three.module.js';
import { LAND, GRID, bakeTerrain } from '../../js/world2/terrain.js';
import * as BaseMod from '../../js/world2/base.js';
import * as ClipmapMod from '../../js/world2/clipmap.js';

const STATIONS = [
    [-1080, 52.0], [-990, 48.6], [-900, 43.64], [-820, 20.46],
    [-740, 6.78], [-660, 3.98], [-330, 2.48], [-90, 0.58],
    [30, -0.39], [150, -1.26], [260, -1.91], [360, -2.31], [420, -2.45]
];

function inPoly(x, z, P) {
    let inside = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const a = P[j], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1];
        const u = x - a[0], v = z - a[1];
        if ((a[1] > z) !== (b[1] > z) && u < dx * v / dz) inside = !inside;
    }
    return inside;
}

const unit = t => Math.min(1, Math.max(0, t));
const ease = (a, b, x) => { const t = unit((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const valleyWidth = x => 12 + 14 * ease(-800, -600, x) + 14 * ease(200, 480, x);

function refCenter(RIVER, x) {
    let i = 1;
    while (i < RIVER.length - 1 && RIVER[i][0] < x) i++;
    const a = RIVER[i - 1], b = RIVER[i];
    const p = RIVER[Math.max(0, i - 2)], q = RIVER[Math.min(i + 1, RIVER.length - 1)];
    const dx = b[0] - a[0], t = unit((x - a[0]) / dx);
    return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t) + dx * t * (1 - t) *
        ((1 - t) * (b[1] - p[1]) / (b[0] - p[0]) - t * (q[1] - a[1]) / (q[0] - a[0]));
}

async function loadWaterMod() {
    return import('../../js/world2/water.js');
}

const terrain = bakeTerrain();
const { grid, heightAt } = terrain;
let failures = 0;

async function check(name, fn) {
    try {
        const detail = await fn();
        console.log(`[PASS] ${name}`, detail ? JSON.stringify(detail) : '');
    } catch (err) {
        failures++;
        console.error(`[FAIL] ${name}: ${err.message}`);
    }
}

// 1. Sea = ground below 0 (including all 5,203 below-zero inland 4 m grid cells)
await check('1_sea_below_zero', async () => {
    const WaterMod = await loadWaterMod();
    assert.equal(typeof WaterMod.createWaterData, 'function', 'createWaterData export missing');
    const { waterAt } = WaterMod.createWaterData(terrain);
    const out = { level: 0, depth: 0, flow: [0, 0], kind: '' };

    let inlandBelow = 0, inlandSea = 0, seaSamples = 0, nonSeaChecked = 0;
    for (let j = 0; j < GRID.nz; j++) {
        const z = GRID.z0 + j * GRID.step;
        for (let i = 0; i < GRID.nx; i++) {
            const x = GRID.x0 + i * GRID.step;
            const h = grid[j * GRID.nx + i];
            const inside = inPoly(x, z, LAND);
            if (inside && h < 0) {
                inlandBelow++;
                const w = waterAt(x, z, out);
                assert(w && w.kind === 'sea', `Inland <0 cell (${x},${z}) h=${h} got ${w?.kind}`);
                assert.equal(w.level, 0);
                assert(Math.abs(w.depth - (-heightAt(x, z))) < 1e-4, `Bad sea depth at (${x},${z})`);
                inlandSea++;
            }
        }
    }
    // The two open bays now also have submerged cells inside LAND.
    let palmaBelow = 0;
    for (let j = 0; j < GRID.nz; j++) {
        const z = GRID.z0 + j * GRID.step;
        if (z >= 1600) break;
        for (let i = 0; i < GRID.nx; i++) {
            const x = GRID.x0 + i * GRID.step;
            if (x >= 1000) break;
            if (grid[j * GRID.nx + i] < 0 && inPoly(x, z, LAND)) palmaBelow++;
        }
    }
    assert.equal(palmaBelow, 5828, `Expected 5828 Palma cells, got ${palmaBelow}`);
    assert(Math.abs(inlandBelow - 15218) <= 15218 * .02, `Expected 15218 ±2% inland <0 cells, got ${inlandBelow}`);

    // Sampled grid across entire [-1660, 1660]^2 domain at 13 m non-grid steps (bilinear coverage)
    for (let z = -1650; z <= 1650; z += 15) {
        for (let x = -1650; x <= 1650; x += 15) {
            const h = heightAt(x, z);
            const w = waterAt(x, z, out);
            if (h < 0) {
                assert(w && w.kind === 'sea', `Expected sea at (${x},${z}) h=${h}, got ${w?.kind}`);
                assert.equal(w.level, 0);
                assert(Math.abs(w.depth - (-h)) < 1e-5);
                assert.equal(w.flow[0], 0);
                assert.equal(w.flow[1], 0);
                seaSamples++;
            } else {
                assert(!w || w.kind !== 'sea', `Point (${x},${z}) with heightAt=${h} >= 0 returned sea`);
                nonSeaChecked++;
            }
        }
    }
    return { inlandBelow, inlandSea, seaSamples, nonSeaChecked, lagoonAreaM2: inlandBelow * 16 };
});

// 2. Ribbon follows the ground & waterfall follows ring-0 meshHeightAt
await check('2_ribbon_follows_ground', async () => {
    assert(Array.isArray(BaseMod.RIVER), 'RIVER not exported from base.js');
    assert.equal(typeof ClipmapMod.meshHeightAt, 'function', 'meshHeightAt not exported from clipmap.js');
    const WaterMod = await loadWaterMod();
    assert.equal(typeof WaterMod.installWater, 'function', 'installWater not exported from water.js');

    const scene = new THREE.Scene();
    const visual = ClipmapMod.clipmap(THREE, scene, terrain);
    assert.equal(typeof visual.meshHeightAt, 'function', 'visual.meshHeightAt missing');
    const water = WaterMod.installWater(THREE, scene, terrain, {});

    const riverMesh = scene.children.find(m => m.name === 'W2 water river');
    const fallMesh = scene.children.find(m => m.name === 'W2 water fall');
    assert(riverMesh, 'W2 water river mesh missing');
    assert(fallMesh, 'W2 water fall mesh missing');

    // First centreline x with heightAt < 0.05
    let expectedEndX = -1080;
    while (expectedEndX <= 480 && heightAt(expectedEndX, refCenter(BaseMod.RIVER, expectedEndX)) >= 0.05) {
        expectedEndX += 0.5;
    }

    const rPos = riverMesh.geometry.getAttribute('position');
    const rAlpha = riverMesh.geometry.getAttribute('alpha');
    assert(rPos && rPos.count >= 300, 'River position attribute too small');
    assert(rAlpha, 'River alpha attribute missing for 20 m mouth fade');

    // The first 396 vertices are the original strip (the second section is checked by W4).
    const firstCount = 396;
    assert(rPos.count > firstCount);
    let maxRiverYDev = 0, maxRiverWidthDev = 0;
    let minRiverX = Infinity, maxRiverX = -Infinity;
    for (let i = 0; i < rPos.count; i++) {
        const x = rPos.getX(i), y = rPos.getY(i), z = rPos.getZ(i);
        if (i < firstCount) minRiverX = Math.min(minRiverX, x);
        if (i < firstCount) maxRiverX = Math.max(maxRiverX, x);
        const dev = Math.abs(y - (heightAt(x, z) + 0.25));
        maxRiverYDev = Math.max(maxRiverYDev, dev);
        assert(dev <= 0.02, `River vertex ${i} at (${x},${z}) y=${y} deviates by ${dev} > 0.02`);
    }
    assert(Math.abs(minRiverX - (-1080)) <= 0.01, `River starts at ${minRiverX}, expected -1080`);
    assert(Math.abs(maxRiverX - expectedEndX) <= 0.5, `River ends at ${maxRiverX}, expected ${expectedEndX}`);
    assert(heightAt(maxRiverX, refCenter(BaseMod.RIVER, maxRiverX)) < 0.05, 'River end centreline heightAt not < 0.05');

    // Check 3 vertices across per row: left (-w), center (0), right (+w), and 20 m alpha fade
    for (let row = 0; row < firstCount / 3; row++) {
        const i0 = row * 3, i1 = row * 3 + 1, i2 = row * 3 + 2;
        const x = rPos.getX(i1), z0 = rPos.getZ(i0), zc = rPos.getZ(i1), z2 = rPos.getZ(i2);
        const w = valleyWidth(x);
        const devL = Math.abs((zc - z0) - w), devR = Math.abs((z2 - zc) - w);
        maxRiverWidthDev = Math.max(maxRiverWidthDev, devL, devR);
        assert(Math.max(devL, devR) <= 0.5, `River half-width at x=${x} deviates by ${Math.max(devL, devR)}`);
        const a = rAlpha.getX(i1);
        if (x <= maxRiverX - 20.01) assert(Math.abs(a - 1) <= 0.02, `Expected alpha 1 at x=${x}, got ${a}`);
        if (Math.abs(x - maxRiverX) < 1e-3) assert(a <= 0.01, `Expected alpha 0 at mouth end x=${x}, got ${a}`);
    }

    // Waterfall vertices: x in [-890, -870], 2 m steps, y = meshHeightAt(x, z) + 0.25 +- 0.02, never below ring-0
    const fPos = fallMesh.geometry.getAttribute('position');
    assert(fPos && fPos.count === 33, `Expected 11 rows x 3 cols = 33 waterfall vertices, got ${fPos?.count}`);
    let maxFallYDev = 0, minRing0Clearance = Infinity, maxFallWidthDev = 0;
    for (let i = 0; i < fPos.count; i++) {
        const x = fPos.getX(i), y = fPos.getY(i), z = fPos.getZ(i);
        const mh = ClipmapMod.meshHeightAt(grid, x, z);
        const dev = Math.abs(y - (mh + 0.25));
        maxFallYDev = Math.max(maxFallYDev, dev);
        minRing0Clearance = Math.min(minRing0Clearance, y - mh);
        assert(dev <= 0.02, `Waterfall vertex ${i} at (${x},${z}) y=${y} vs meshHeightAt+0.25=${mh + 0.25}`);
        assert(y >= mh, `Waterfall vertex ${i} below ring-0 mesh (${y} < ${mh})`);
    }
    for (let row = 0; row < fPos.count / 3; row++) {
        const i0 = row * 3, i1 = row * 3 + 1, i2 = row * 3 + 2;
        const x = fPos.getX(i1);
        const w = valleyWidth(x);
        maxFallWidthDev = Math.max(maxFallWidthDev, Math.abs((fPos.getZ(i1) - fPos.getZ(i0)) - w),
            Math.abs((fPos.getZ(i2) - fPos.getZ(i1)) - w));
    }
    assert(maxFallWidthDev <= 0.5, `Waterfall half-width deviation ${maxFallWidthDev} > 0.5`);

    // Check interior of every waterfall triangle against ring-0 meshHeightAt
    const fIdx = fallMesh.geometry.getIndex();
    for (let t = 0; t < fIdx.count; t += 3) {
        const ia = fIdx.getX(t), ib = fIdx.getX(t + 1), ic = fIdx.getX(t + 2);
        const ax = fPos.getX(ia), ay = fPos.getY(ia), az = fPos.getZ(ia);
        const bx = fPos.getX(ib), by = fPos.getY(ib), bz = fPos.getZ(ib);
        const cx = fPos.getX(ic), cy = fPos.getY(ic), cz = fPos.getZ(ic);
        for (const [u, v] of [[0.25, 0.25], [0.5, 0.25], [0.25, 0.5], [1 / 3, 1 / 3]]) {
            const w = 1 - u - v;
            const px = w * ax + u * bx + v * cx, py = w * ay + u * by + v * cy, pz = w * az + u * bz + v * cz;
            const clr = py - ClipmapMod.meshHeightAt(grid, px, pz);
            minRing0Clearance = Math.min(minRing0Clearance, clr);
            assert(clr > 0, `Waterfall triangle interior below ring-0 mesh at (${px},${pz}): ${clr}`);
        }
    }

    // Also check shore wet-sand / foam vertex colour band (-0.8 <= h <= 0.3) and surfaceAt consistency
    assert.equal(visual.surfaceAt(420, 470), 'water');
    assert.equal(visual.surfaceAt(110, 26), 'grass');
    visual.prime(360, 470);
    const ring0 = scene.children.find(m => m.name === 'W2 terrain 0');
    const cPos = ring0.geometry.getAttribute('position'), cCol = ring0.geometry.getAttribute('color');
    let shoreModified = 0;
    for (let i = 0; i < 65 * 65; i++) {
        const y = cPos.getY(i), ny = ring0.geometry.getAttribute('normal').getY(i);
        if (y >= -0.8 && y <= 0.3 && ny > 0.99) {
            // Pure dry sand was (.73, .59, .34); wet-sand/foam band must alter it
            if (Math.abs(cCol.getX(i) - 0.73) > 0.015 || Math.abs(cCol.getZ(i) - 0.34) > 0.015) shoreModified++;
        }
    }
    assert(shoreModified > 0, 'Clipmap shore wet-sand/foam band (-0.8 <= h <= 0.3) did not modify coast vertices');

    return {
        riverEndX: maxRiverX,
        maxRiverYDev: +maxRiverYDev.toFixed(6),
        maxRiverWidthDev: +maxRiverWidthDev.toFixed(6),
        maxFallYDev: +maxFallYDev.toFixed(6),
        minRing0Clearance: +minRing0Clearance.toFixed(4),
        shoreModified
    };
});

// 3. waterAt kinds, listed bed table stations, and zero allocations over 10,000 calls
await check('3_water_at_contract_and_zero_alloc', async () => {
    assert(Array.isArray(BaseMod.RIVER), 'RIVER not exported from base.js');
    const WaterMod = await loadWaterMod();
    const { waterAt, riverEndX } = WaterMod.createWaterData(terrain);
    const out = { level: 0.1, depth: 0.1, flow: [0.1, 0.1], kind: 'sea' };

    // Dry land points -> null
    for (const [x, z] of [[110, 26], [0, 0], [-620, 560], [-1365, 985], [-500, 300], [-330, 450]]) {
        assert.equal(waterAt(x, z, out), null, `Expected null on dry land (${x},${z})`);
    }

    // (420, 470) -> lagoon (D-326)
    const mouth = waterAt(420, 470, out);
    assert(mouth && mouth.kind === 'sea' && mouth.level === 0 && mouth.depth > 2, 'Expected sea at (420, 470)');

    // Listed bed table stations (+- 0.05 m) and waterAt kinds
    let maxStationErr = 0;
    for (const [x, expectedBed] of STATIONS) {
        const z = refCenter(BaseMod.RIVER, x);
        const h = heightAt(x, z);
        const err = Math.abs(h - expectedBed);
        maxStationErr = Math.max(maxStationErr, err);
        assert(err <= 0.05, `Station x=${x} centreline heightAt=${h} != ${expectedBed}`);
        const w = waterAt(x, z, out);
        assert(w !== null, `Expected water at station (${x},${z})`);
        if (h < 0) {
            assert.equal(w.kind, 'sea');
            assert.equal(w.level, 0);
            assert(Math.abs(w.depth - (-h)) < 1e-5);
        } else {
            assert.equal(w.kind, 'river');
            assert(Math.abs(w.level - (h + 0.25)) <= 0.02, `River level mismatch at x=${x}`);
            assert.equal(w.depth, 0.5);
            assert(w.flow[0] > 0.7 && Math.abs(Math.hypot(w.flow[0], w.flow[1]) - 1) < 1e-3, `Bad river flow at x=${x}`);
        }
    }

    // Cascade points -> 'fall'
    for (const x of [-890, -884, -880, -874, -870]) {
        const z = refCenter(BaseMod.RIVER, x);
        const w = waterAt(x, z, out);
        assert(w && w.kind === 'fall', `Expected fall at (${x},${z}), got ${w?.kind}`);
        assert(Math.abs(w.level - (ClipmapMod.meshHeightAt(grid, x, z) + 0.25)) <= 0.02);
        assert.equal(w.depth, 0.5);
        assert(w.flow[0] > 0.7);
        // Just outside half-width -> null
        const hw = valleyWidth(x);
        assert.equal(waterAt(x, z + hw + 1.0, out), null);
    }

    // Zero allocations over 10,000 calls (reference identity + HeapProfiler + retained heap check)
    const reused = { level: 0.1, depth: 0.1, flow: [0.1, 0.1], kind: 'sea' };
    const reusedFlow = reused.flow;

    const ptsX = new Float64Array(250), ptsZ = new Float64Array(250);
    for (let i = 0; i < 250; i++) {
        if (i < 30) {
            ptsX[i] = -890 + (i % 21);
            ptsZ[i] = 361;
        } else {
            ptsX[i] = -1200 + i * 7.2;
            ptsZ[i] = 350 + (i % 17) * 10;
        }
    }

    function runOutBatch(count) {
        let seaHits = 0, riverHits = 0, fallHits = 0, dryHits = 0;
        for (let i = 0; i < count; i++) {
            const k = i % 250;
            const r = waterAt(ptsX[k], ptsZ[k], reused);
            if (r === null) {
                dryHits++;
            } else {
                if (r !== reused || r.flow !== reusedFlow) throw Error('Allocated new result/flow with out');
                if (r.kind === 'sea') seaHits++;
                else if (r.kind === 'river') riverHits++;
                else if (r.kind === 'fall') fallHits++;
                else throw Error(`Unexpected waterAt kind: ${r.kind}`);
            }
        }
        return { seaHits, riverHits, fallHits, dryHits };
    }

    runOutBatch(50000);
    await new Promise(r => setTimeout(r, 25));

    const session = new inspector.Session();
    session.connect();
    const post = (method, params = {}) => new Promise((res, rej) =>
        session.post(method, params, (err, resObj) => err ? rej(err) : res(resObj)));
    await post('HeapProfiler.enable');
    await post('HeapProfiler.startSampling', {
        samplingInterval: 1024,
        includeObjectsCollectedByMajorGC: true,
        includeObjectsCollectedByMinorGC: true,
    });
    const profStats = runOutBatch(10000);
    const { profile } = await post('HeapProfiler.stopSampling');

    let waterAtSelfBytes = 0;
    function scanProfile(node) {
        if (node.selfSize > 0 && node.callFrame?.url?.endsWith('/water.js') && node.callFrame.functionName === 'waterAt') {
            waterAtSelfBytes += node.selfSize;
        }
        for (const child of node.children || []) scanProfile(child);
    }
    scanProfile(profile.head);
    // V8 HeapNumber float-argument boxing (0..95 KB when standalone) vs real object/array allocation (~860 KB; also caught by identity checks above).
    assert(waterAtSelfBytes < 200000, `Unexpected waterAt allocations: ${waterAtSelfBytes} B over 10,000 calls`);

    const sharedSample = waterAt(420, 470);
    const sharedFlow = sharedSample.flow;
    function runSharedBatch(count) {
        let hits = 0;
        for (let i = 0; i < count; i++) {
            const k = i % 250;
            const r = waterAt(ptsX[k], ptsZ[k]);
            if (r !== null) {
                if (r !== sharedSample || r.flow !== sharedFlow) throw Error('Allocated new result/flow without out');
                hits++;
            }
        }
        return hits;
    }

    runSharedBatch(10000);
    await post('HeapProfiler.collectGarbage');
    if (global.gc) { global.gc(); global.gc(); }
    const beforeHeap = v8.getHeapStatistics().used_heap_size;
    runOutBatch(5000);
    const sharedHits = runSharedBatch(5000);
    await post('HeapProfiler.collectGarbage');
    if (global.gc) { global.gc(); global.gc(); }
    const afterGcHeap = v8.getHeapStatistics().used_heap_size;
    session.disconnect();
    const retainedBytes = Math.max(0, afterGcHeap - beforeHeap);

    const { seaHits, riverHits, fallHits, dryHits } = profStats;
    assert(seaHits > 1000 && riverHits > 500 && fallHits > 500 && dryHits > 1000 && sharedHits > 2000,
        `Insufficient coverage in 10k batch: sea=${seaHits} river=${riverHits} fall=${fallHits} dry=${dryHits} shared=${sharedHits}`);
    assert(retainedBytes <= 32768, `Retained heap grew by ${retainedBytes} B after 10,000 calls`);

    return { riverEndX, maxStationErr: +maxStationErr.toFixed(4), seaHits, riverHits, fallHits, dryHits, waterAtSelfBytes, retainedBytes };
});

if (failures > 0) {
    console.error(`RESULT: FAIL (${failures} check(s) failed)`);
    process.exit(1);
}
console.log('RESULT: PASS water_check.mjs');
