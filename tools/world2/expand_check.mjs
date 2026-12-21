// T-032 L1 S2e-1 Node checks: nothing moves (E1), land area (E2), exact grid (E3),
// no stray grid constants (E4), water follows the new land (E5) and the bake/lookup budgets.
// Run from the repository root: node tools/world2/expand_check.mjs [--base <sha>]
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('../../', import.meta.url);
const arg = process.argv.indexOf('--base');
// main 4fbcaa9: the last commit before S2e-1.
const BASE_SHA = arg > 0 ? process.argv[arg + 1] : '4fbcaa95bcdc9ee8f85c2fce5a97dfb0e5faba8b';

// The S1/S2 polygon (base.js before S2e-1).
const OLD_LAND = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-400,-1380],[100,-1450],[260,-1250],[330,-1000],[300,-600],[380,-300],[420,200],[395,620],[400,900],[560,1150],[520,1400],[300,1500],[0,1450],[-300,1500],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
// The old bake window: 833 x 833 nodes at 4 m from (-1664,-1664).
const OLD = { x0: -1664, z0: -1664, step: 4, nx: 833, nz: 833 };
const SPEC_GRID = { x0: -1664, z0: -2820, step: 4, nx: 1122, nz: 1561 };
const DEEP = Math.fround(-29.4);

function inPoly(x, z, P) {
    let inside = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const a = P[j], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1];
        const u = x - a[0], v = z - a[1];
        if ((a[1] > z) !== (b[1] > z) && u < dx * v / dz) inside = !inside;
    }
    return inside;
}
// E1's "unchanged" set: inside the old polygon, or the west coast box.
const kept = (x, z) => inPoly(x, z, OLD_LAND) || (x < -1000 && z > -1000 && z < 1000);

function rng(seed) {
    return () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
}
const median = a => [...a].sort((p, q) => p - q)[a.length >> 1];
const sha = a => createHash('sha256').update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest('hex');

// Baseline code (the real old bake) from git, in a temp directory. Needs the git history.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 's2e1-'));
const baselineSource = 'git ' + BASE_SHA.slice(0, 7);
for (const file of ['base.js', 'terrain.js', 'cresta-data.js']) {
    const src = execFileSync('git', ['show', `${BASE_SHA}:js/world2/${file}`],
        { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'pipe'] });
    fs.writeFileSync(path.join(tmp, file), src);
}
const oldBase = await import(pathToFileURL(path.join(tmp, 'base.js')));
const oldTerrain = await import(pathToFileURL(path.join(tmp, 'terrain.js')));
assert.deepEqual(oldBase.LAND, OLD_LAND, 'baseline polygon');

const base = await import('../../js/world2/base.js');
const terrainMod = await import('../../js/world2/terrain.js');
const { heightFn, bakeTerrain } = terrainMod;

let failures = 0;
const results = {};
async function check(name, fn) {
    try {
        const detail = await fn();
        results[name] = detail ?? true;
        console.log(`[PASS] ${name}`, detail ? JSON.stringify(detail) : '');
    } catch (err) {
        failures++;
        results[name] = 'FAIL';
        console.error(`[FAIL] ${name}: ${err.message}`);
    }
}

const t0 = performance.now();
const terrain = bakeTerrain();
const firstBakeMs = performance.now() - t0;
const GRID = terrain.GRID ?? terrainMod.GRID;

await check('E1_nothing_moves', () => {
    let count = 0, worst = 0, at = null, changed = 0;
    for (let z = -2800; z <= 3400; z += 8) for (let x = -1700; x <= 2800; x += 8) {
        const a = base.baseHeightFn(x, z), b = oldBase.baseHeightFn(x, z);
        if (!kept(x, z)) { changed += a !== b; continue; }
        count++;
        const d = Math.abs(a - b);
        if (d > worst || Number.isNaN(d)) { worst = d; at = [x, z]; }
    }
    assert.equal(count, 87073, `kept point count ${count}`);
    // offshore() may skip work but must return exactly the S1 algorithm's value.
    const ref = (x, z, P) => {
        let inside = false, best = 160 * 160;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
            const a = P[j], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], u = x - a[0], v = z - a[1];
            if ((a[1] > z) !== (b[1] > z) && u < dx * v / dz) inside = !inside;
            const t = Math.min(1, Math.max(0, (u * dx + v * dz) / (dx * dx + dz * dz)));
            best = Math.min(best, (u - t * dx) ** 2 + (v - t * dz) ** 2);
        }
        return inside ? 0 : Math.sqrt(best);
    };
    let offshoreChecked = 0;
    for (let z = -3000; z <= 3600; z += 4) for (let x = -1900; x <= 3000; x += 4) {
        assert.equal(base.offshore(x, z), ref(x, z, base.LAND), `offshore ${x},${z}`);
        offshoreChecked++;
    }
    assert.equal(worst, 0, `max |new-old| ${worst} at ${at}`);
    return { points: count, maxDiff: worst, changedOutside: changed, offshoreChecked };
});

await check('E2_land_area', () => {
    let land = 0;
    for (let z = -2820; z <= 3420; z += 8) for (let x = -1700; x <= 2820; x += 8)
        land += base.baseHeightFn(x, z) >= 0;
    const km2 = land * 64 / 1e6;
    assert(km2 >= 13.85 && km2 <= 14.01, `land ${km2} km2`);
    return { km2: +km2.toFixed(4) };
});

await check('E3_grid_exact', () => {
    assert(GRID, 'GRID is not exported by terrain.js / bakeTerrain()');
    assert.deepEqual({ ...GRID }, SPEC_GRID);
    const { x0, z0, step, nx, nz } = GRID, g = terrain.grid;
    assert(g instanceof Float32Array && g.length === nx * nz, 'grid shape');
    // T-032 MD: the grid is stored as Int16 levels (terrain.quantum, terrain.offset). Each node
    // must equal the level of its Float32 heightFn value exactly (as strict as the old 1e-6 on
    // the raw value) and lie within quantum / 2 of it; DEEP edges equal the level of DEEP.
    const level = v => Math.fround(terrain.offset + Math.round((v - terrain.offset) / terrain.quantum) * terrain.quantum);
    const DEEPQ = level(DEEP);
    assert(terrain.quantum > 0 && terrain.quantum <= 0.005, `quantum ${terrain.quantum}`);
    const exact = (i, j) => {
        const want = Math.fround(heightFn(x0 + i * step, z0 + j * step));
        const got = g[j * nx + i];
        assert(Math.abs(got - level(want)) <= 1e-6, `node ${i},${j} grid ${got} level(heightFn) ${level(want)}`);
        assert(Math.abs(got - want) <= terrain.quantum / 2 + 2e-5, `node ${i},${j} grid ${got} heightFn ${want}`);
        return got;
    };
    let border = 0, deep = 0;
    for (let i = 0; i < nx; i++) {
        for (const j of [0, nz - 1]) { assert.equal(exact(i, j), DEEPQ, `N/S edge ${i},${j}`); border++; deep++; }
    }
    for (let j = 0; j < nz; j++) {
        exact(0, j); border++;
        assert.equal(exact(nx - 1, j), DEEPQ, `E edge ${j}`); border++; deep++;
    }
    const r = rng(20261217), sample = Math.round(0.02 * nx * nz);
    for (let s = 0; s < sample; s++) exact((r() * nx) | 0, (r() * nz) | 0);
    // Old window: E1-unchanged nodes equal a bake of the baseline code.
    const oldGrid = oldTerrain.bakeTerrain().grid;
    assert.equal(oldGrid.length, OLD.nx * OLD.nz);
    const di = (OLD.x0 - x0) / step, dj = (OLD.z0 - z0) / step;
    const a = [], b = [];
    for (let j = 0; j < OLD.nz; j++) for (let i = 0; i < OLD.nx; i++) {
        const x = OLD.x0 + i * step, z = OLD.z0 + j * step;
        if (!kept(x, z)) continue;
        a.push(level(oldGrid[j * OLD.nx + i]));
        b.push(g[(j + dj) * nx + i + di]);
    }
    const ha = sha(Float32Array.from(a)), hb = sha(Float32Array.from(b));
    assert.equal(hb, ha, 'old-window nodes differ from the baseline bake');
    return { border, deepEdge: deep, sample, oldWindowNodes: a.length, hash: ha.slice(0, 16), baseline: baselineSource };
});

await check('E4_no_stray_constants', () => {
    const dir = new URL('js/world2/', ROOT), hits = [];
    for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith('.js') || f === 'cresta-data.js' || f === 'grid.js') continue;
        fs.readFileSync(new URL(f, dir), 'utf8').split('\n').forEach((line, n) => {
            if (/(?<![\w.])(833|1664|416|1666)(?![\w.])/.test(line)) hits.push(`${f}:${n + 1}: ${line.trim()}`);
        });
    }
    assert.deepEqual(hits, [], hits.join('\n'));
    const grid = fs.readFileSync(new URL('grid.js', dir), 'utf8');
    assert(/export const GRID/.test(grid), 'grid.js must export GRID');
    return { scanned: fs.readdirSync(dir).length };
});

await check('E5_water_follows', async () => {
    const { createWaterData } = await import('../../js/world2/water.js');
    const { waterAt, river2EndX } = createWaterData(terrain);
    const { heightAt } = terrain, { x0, z0, step, nx, nz } = GRID;
    const r = rng(5005), out = { level: 0, depth: 0, flow: [0, 0], kind: '' };
    let sea = 0, dry = 0, tries = 0;
    while ((sea < 5000 || dry < 5000) && tries++ < 1e7) {
        const x = x0 + r() * (nx - 1) * step, z = z0 + r() * (nz - 1) * step;
        if (kept(x, z)) continue; // new area only
        const h = heightAt(x, z), w = waterAt(x, z, out);
        if (h < 0 && sea < 5000) {
            assert(w && w.kind === 'sea' && w.level === 0 && Math.abs(w.depth + h) < 1e-5, `sea at ${x},${z} h=${h} got ${w?.kind}`);
            sea++;
        } else if (h >= 0 && dry < 5000) {
            // Independently interpolate the new wet corridor. Still require 5000 dry points.
            if (x >= base.RIVER2[18][0] && x <= river2EndX) {
                const i = base.RIVER2.findIndex(p => p[0] >= x);
                const a = base.RIVER2[i - 1], b = base.RIVER2[i], t = (x - a[0]) / (b[0] - a[0]);
                if (Math.abs(z - (a[1] + t * (b[1] - a[1]))) <= a[3] + t * (b[3] - a[3])) {
                    assert.equal(w?.kind, 'river');
                    continue;
                }
            }
            assert.equal(w, null, `dry ${x},${z} h=${h} got ${w?.kind}`);
            dry++;
        }
    }
    assert(sea === 5000 && dry === 5000, `samples ${sea}/${dry}`);
    // Outside the grid the height clamps to the edge value: deep sea on N, S and E (the stored
    // level of DEEP since T-032 MD, within quantum / 2 of DEEP).
    const DEEPQ = terrain.offset + Math.round((DEEP - terrain.offset) / terrain.quantum) * terrain.quantum;
    assert(Math.abs(DEEPQ - DEEP) <= terrain.quantum / 2);
    for (const [x, z] of [[9000, 0], [0, -9000], [0, 9000], [9000, 9000]])
        assert.equal(heightAt(x, z), DEEPQ, `clamp ${x},${z}`);
    return { sea, dry };
});

await check('budget_bake_and_lookup', () => {
    const ms = (bake) => { const t = performance.now(); bake(); return performance.now() - t; };
    const now = [], old = [];
    // Warm both bakes first (JIT, allocator), then interleave so load drift hits both.
    for (let k = 0; k < 2; k++) { oldTerrain.bakeTerrain(); bakeTerrain(); }
    for (let k = 0; k < 5; k++) { old.push(ms(() => oldTerrain.bakeTerrain())); now.push(ms(() => bakeTerrain())); }
    const ratio = median(now) / median(old);
    const { heightAt } = terrain, r = rng(7);
    const xs = new Float64Array(1 << 20), zs = new Float64Array(1 << 20);
    for (let i = 0; i < xs.length; i++) { xs[i] = -1600 + r() * 4300; zs[i] = -2700 + r() * 6000; }
    let sink = 0;
    for (let i = 0; i < xs.length; i++) sink += heightAt(xs[i], zs[i]);
    const runs = [];
    for (let k = 0; k < 5; k++) {
        const t = performance.now();
        for (let i = 0; i < xs.length; i++) sink += heightAt(xs[i], zs[i]);
        runs.push((performance.now() - t) * 1000 / xs.length);
    }
    const us = median(runs);
    const detail = { bakeMs: +median(now).toFixed(1), baselineBakeMs: +median(old).toFixed(1),
        ratio: +ratio.toFixed(2), firstBakeMs: +firstBakeMs.toFixed(1), heightAtUs: +us.toFixed(4), sink: Number.isFinite(sink) };
    assert(ratio <= 3.0, `bake ratio ${ratio}`);
    assert(median(now) <= 1500, `bake ${median(now)} ms`);
    assert(us <= 0.5, `heightAt ${us} us`);
    return detail;
});

fs.rmSync(tmp, { recursive: true, force: true });
console.log('SUMMARY', JSON.stringify(results));
console.log('RESULT:', failures ? 'FAIL' : 'PASS');
process.exit(failures ? 1 : 0);
