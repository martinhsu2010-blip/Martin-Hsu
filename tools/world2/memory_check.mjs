// T-032 MD memory diet, Node gates. Run at the repository root (needs git history for the base):
//   node --expose-gc tools/world2/memory_check.mjs [--base SHA]
// MD2 terrain equivalence, head vs main (js/world2 of the base copied to a temp dir):
//     heightAt at every grid node and at 200 k seeded points within 0.006 m;
//     at 20 k points waterAt (same kind; level and depth within 0.01 m), clipmap normalAt (within
//     0.01), surfaceAt (same class) and meshHeightAt (within 0.01 m); every node keeps its sign.
// MD4 speed: median of 15 paired bake ratios (warmed, alternating order) <= 1.05, of 21 paired
//     1 M heightAt ratios <= 1.10.
// MD3 bake peak: the large typed arrays of one bake (fresh process), head vs main: same arrays plus
//     the Int16 levels after the carve; the peak (main's grid + carve arrays) does not rise and the
//     bytes the bake leaves retained fall (both printed).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), bi = args.indexOf('--base');
const BASE = bi >= 0 ? args[bi + 1] : '8a6cddd4524c95bffe012a7bc157c0299236a86d';   // main when T-032 MD started
const ROOT = path.resolve(new URL('../../', import.meta.url).pathname);

// A child run ('peak <dir>', --expose-gc): every typed array of 64 KiB or more allocated during
// one bake, in order, with the function that allocated it and whether carve() was on the stack;
// then the ArrayBuffer bytes the bake leaves retained (measured after a task boundary: a GC inside
// the allocating task still sees that task's garbage, so live bytes cannot be sampled mid-bake).
if (args[0] === 'peak') {
    const T = await import(pathToFileURL(path.join(args[1], 'terrain.js')));
    const R = await import(pathToFileURL(path.join(ROOT, 'js/world2/roads.js')));
    const ARGS = { roads: R.ROADS2, junctions: R.JUNCTIONS };
    const tick = () => new Promise(r => setTimeout(r, 20));
    const live = () => { global.gc(); return process.memoryUsage().arrayBuffers; };
    // Backing stores are freed by a sweeper after the GC: repeat across tasks until two agree.
    const settle = async () => { let a = -1, b = live(); for (let n = 0; n < 50 && a !== b; n++) { await tick(); a = b; b = live(); } return b; };
    const base = await settle();
    (() => { T.bakeTerrain(ARGS); })();   // warm (module-level decodes, JIT)
    await tick();
    const log = [];
    let on = false;
    for (const name of ['Float32Array', 'Float64Array', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array', 'Uint8Array', 'Int8Array']) {
        const Base = globalThis[name];
        globalThis[name] = class extends Base {
            constructor(...a) {
                const bytes = typeof a[0] === 'number' ? a[0] * Base.BYTES_PER_ELEMENT : 0;
                if (on && bytes >= 65536) {
                    const stack = new Error().stack.split('\n').slice(2).map(l => l.trim().split(' ')[1]);
                    log.push({ type: name, bytes, by: stack[0], inCarve: stack.includes('carve') });
                }
                super(...a);
            }
        };
    }
    on = true;
    let t = T.bakeTerrain(ARGS);
    on = false;
    const retained = await settle() - base;
    console.log(JSON.stringify({ log, retainedMiB: +(retained / 2 ** 20).toFixed(2), alive: !!t }));
    process.exit(0);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'md-main-'));
for (const f of execFileSync('git', ['ls-tree', '-r', '--name-only', BASE, 'js/world2/'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n')) {
    const out = path.join(tmp, path.relative('js/world2', f));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, execFileSync('git', ['show', BASE + ':' + f], { cwd: ROOT, maxBuffer: 1e8 }));
}
const HEAD = path.join(ROOT, 'js/world2');
const load = async (dir) => ({
    T: await import(pathToFileURL(path.join(dir, 'terrain.js'))),
    W: await import(pathToFileURL(path.join(dir, 'water.js'))),
    C: await import(pathToFileURL(path.join(dir, 'clipmap.js'))),
});
const M = await load(tmp), H = await load(HEAD);
const THREE = await import(pathToFileURL(path.join(ROOT, 'libs/three/build/three.module.js')));
const R = await import(pathToFileURL(path.join(ROOT, 'js/world2/roads.js')));
const ARGS = { roads: R.ROADS2, junctions: R.JUNCTIONS };

let failed = 0;
const results = {};
function gate(name, fn) {
    try { const d = fn(); results[name] = d; console.log(name, 'PASS', JSON.stringify(d)); }
    catch (e) { failed++; results[name] = 'FAIL'; console.log(name, 'FAIL', e.message); }
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

const tm = M.T.bakeTerrain(ARGS), th = H.T.bakeTerrain(ARGS);
const { x0, z0, step, nx, nz } = H.T.GRID;

gate('MD2 heightAt', () => {
    let node = 0, at = null, sign = 0;
    const gm = tm.grid, gh = th.grid;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = x0 + i * step, z = z0 + j * step, d = Math.abs(tm.heightAt(x, z) - th.heightAt(x, z));
        if (d > node) { node = d; at = [x, z]; }
        const k = j * nx + i;
        if ((gm[k] > 0) !== (gh[k] > 0) || (gm[k] < 0) !== (gh[k] < 0)) sign++;
    }
    const r = rng(20261221);
    let rand = 0;
    for (let k = 0; k < 200000; k++) {
        const x = x0 + r() * (nx - 1) * step, z = z0 + r() * (nz - 1) * step;
        rand = Math.max(rand, Math.abs(tm.heightAt(x, z) - th.heightAt(x, z)));
    }
    assert(node <= 0.006 && rand <= 0.006 && sign === 0, `node ${node} at ${at} random ${rand} sign flips ${sign}`);
    return { nodes: nx * nz, nodeMaxM: +node.toFixed(5), at, random: 200000, randomMaxM: +rand.toFixed(5), signFlips: sign,
        quantumM: +th.quantum.toFixed(6), offsetM: +th.offset.toFixed(4), range: th.range.map(v => +v.toFixed(3)) };
});

// surfaceAt classes are thresholds on continuous fields (heights 0 / 1.75 / 30 / 105 m, normal.y
// 0.9025). A 2 mm level can move a point across one only when main's value sits within the change
// itself; such a boundary point is counted and listed, any other changed class fails.
gate('MD2 water/normal/surface/mesh', () => {
    const wm = M.W.createWaterData(tm).waterAt, wh = H.W.createWaterData(th).waterAt;
    const scene = { add() {} };
    const vm = M.C.clipmap(THREE, scene, { ...tm, grid: tm.grid, roadAt: null });
    const vh = H.C.clipmap(THREE, scene, th);
    const r = rng(5150);
    const o1 = { level: 0, depth: 0, flow: [0, 0], kind: '' }, o2 = { level: 0, depth: 0, flow: [0, 0], kind: '' };
    const max = { level: 0, depth: 0, normal: 0, mesh: 0 }, diff = { water: 0, surface: 0 }, kinds = {}, boundary = [];
    for (let k = 0; k < 20000; k++) {
        const x = x0 + r() * (nx - 1) * step, z = z0 + r() * (nz - 1) * step;
        const a = wm(x, z, o1), b = wh(x, z, o2);
        if (!!a !== !!b || a && a.kind !== b.kind) diff.water++;
        else if (a) {
            max.level = Math.max(max.level, Math.abs(a.level - b.level));
            max.depth = Math.max(max.depth, Math.abs(a.depth - b.depth));
            kinds[a.kind] = (kinds[a.kind] || 0) + 1;
        }
        const n1 = vm.normalAt(x, z).clone(), n2 = vh.normalAt(x, z).clone(), dn = n1.distanceTo(n2);
        max.normal = Math.max(max.normal, dn);
        if (vm.surfaceAt(x, z) !== vh.surfaceAt(x, z)) {
            const h1 = tm.heightAt(x, z), h2 = th.heightAt(x, z);
            const near = [0, 1.75, 30, 105].some(t => (h1 - t) * (h2 - t) <= 0) || (n1.y - .9025) * (n2.y - .9025) <= 0;
            if (near) boundary.push({ x: +x.toFixed(2), z: +z.toFixed(2), main: vm.surfaceAt(x, z), head: vh.surfaceAt(x, z),
                normalY: [+n1.y.toFixed(6), +n2.y.toFixed(6)], h: [+h1.toFixed(4), +h2.toFixed(4)] });
            else diff.surface++;
        }
        max.mesh = Math.max(max.mesh, Math.abs(vm.meshHeightAt(x, z) - vh.meshHeightAt(x, z)));
    }
    assert(!diff.water && !diff.surface && max.level <= 0.01 && max.depth <= 0.01 && max.normal <= 0.01 && max.mesh <= 0.01,
        JSON.stringify({ diff, max }));
    return { points: 20000, decisionsChanged: diff, boundaryFlips: boundary,
        max: Object.fromEntries(Object.entries(max).map(([k, v]) => [k, +v.toFixed(5)])), water: kinds };
});

// Paired, alternating order; the gate is the median of the per-pair ratios (load drift hits both).
gate('MD4 speed', () => {
    // A full GC before each timed bake (run with --expose-gc) keeps collector work out of the timing.
    const ms = f => { globalThis.gc?.(); const t = performance.now(); f(); return performance.now() - t; };
    for (let k = 0; k < 2; k++) { M.T.bakeTerrain(ARGS); H.T.bakeTerrain(ARGS); }
    const bm = [], bh = [], br = [];
    for (let k = 0; k < 15; k++) {
        let a, b;
        if (k & 1) { b = ms(() => H.T.bakeTerrain(ARGS)); a = ms(() => M.T.bakeTerrain(ARGS)); }
        else { a = ms(() => M.T.bakeTerrain(ARGS)); b = ms(() => H.T.bakeTerrain(ARGS)); }
        bm.push(a); bh.push(b); br.push(b / a);
    }
    const r = rng(7), xs = new Float64Array(1e6), zs = new Float64Array(1e6);
    for (let i = 0; i < 1e6; i++) { xs[i] = -1600 + r() * 4300; zs[i] = -2700 + r() * 6000; }
    let sink = 0;
    const run = H0 => ms(() => { for (let i = 0; i < 1e6; i++) sink += H0(xs[i], zs[i]); });
    for (let k = 0; k < 3; k++) { run(tm.heightAt); run(th.heightAt); }
    const hm = [], hh = [], hr = [];
    for (let k = 0; k < 21; k++) {
        let a, b;
        if (k & 1) { b = run(th.heightAt); a = run(tm.heightAt); } else { a = run(tm.heightAt); b = run(th.heightAt); }
        hm.push(a); hh.push(b); hr.push(b / a);
    }
    const bake = median(br), lookup = median(hr);
    assert(Number.isFinite(sink) && bake <= 1.05 && lookup <= 1.10, `bake ${bake} heightAt ${lookup}`);
    return { bakeMs: [+median(bm).toFixed(1), +median(bh).toFixed(1)], bakeRatio: +bake.toFixed(3),
        heightAt1M_ms: [+median(hm).toFixed(1), +median(hh).toFixed(1)], heightAtRatio: +lookup.toFixed(3) };
});

// Main's bake holds its Float32 grid and, inside carve(), two more Float32 arrays of the same size
// (weights, values): that is the peak. The head must allocate the same arrays in the same order
// and only one more large array, the Int16 levels, after carve() has returned (its two arrays are
// then garbage), so the head's peak is max(main's peak, grid + levels) = main's peak.
gate('MD3 bake peak', () => {
    const run = dir => JSON.parse(execFileSync(process.execPath, ['--expose-gc', path.join(ROOT, 'tools/world2/memory_check.mjs'), 'peak', dir],
        { cwd: ROOT, encoding: 'utf8' }));
    const m = run(tmp), h = run(HEAD), MiB = b => +(b / 2 ** 20).toFixed(2);
    const key = e => e.type + ':' + e.bytes + ':' + e.inCarve;
    const extra = h.log.slice(m.log.length);
    assert.deepEqual(h.log.slice(0, m.log.length).map(key), m.log.map(key), 'head bake allocations differ from main');
    assert(extra.length === 1 && extra[0].type === 'Int16Array' && extra[0].bytes === nx * nz * 2 && !extra[0].inCarve,
        'unexpected extra allocations ' + JSON.stringify(extra));
    const grid = nx * nz * 4, carveArrays = m.log.filter(e => e.inCarve && e.bytes === grid).length;
    const peakMain = grid * (1 + carveArrays), peakHead = Math.max(peakMain, grid + extra[0].bytes);
    assert(peakHead <= peakMain && h.retainedMiB < m.retainedMiB);
    return { mainAllocations: m.log.map(e => `${e.type}(${MiB(e.bytes)} MiB) ${e.by}${e.inCarve ? ' [carve]' : ''}`),
        headExtra: extra.map(e => `${e.type}(${MiB(e.bytes)} MiB) ${e.by}`), bakePeakMiB: [MiB(peakMain), MiB(peakHead)],
        retainedAfterBakeMiB: [m.retainedMiB, h.retainedMiB] };
});

fs.rmSync(tmp, { recursive: true, force: true });
console.log('RESULT:', failed ? 'FAIL' : 'PASS');
process.exitCode = failed ? 1 : 0;
