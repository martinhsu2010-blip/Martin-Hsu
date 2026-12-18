// T-032 L1 S2c-3 Node checks: ring-0 depth tint (gate 3), the shared ripple chunk, the lagoon branch cost,
// the translucent sea material and its depth source. Run from the repository root:
//   node tools/world2/lagoon_depth_check.mjs
//  D3 ring-0 vertex colours at real vertices with depth ~0.5, ~2.4 and ~6 m: luma strictly decreasing with
//     depth, and the 6 m colour blue-dominant (sRGB B > R + 20)
//  D3b dry-land vertex colours unchanged (no tint for h >= 0)
//  S1 the river ripple chunk (hash21, vnoise, flowLayer) appears byte-identical in the river and sea
//     fragment shaders; the river fragment shader is byte-identical to the baseline
//  S2 the sea fragment adds at most 4 vnoise evaluations, all inside one corridor branch; no loops,
//     textures or samplers; corridor centreline constants follow riverCenter(x) within 8 m for x -45..470
//  S3 sea material: one mesh, transparent, no depth write, polygon offset kept, fog; a per-vertex depth
//     attribute that matches -heightAt (clamped at 0) after prime/update, and no new texture
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from '../../libs/three/build/three.module.js';
import { bakeTerrain } from '../../js/world2/terrain.js';

const ROOT = new URL('../../', import.meta.url);
// main 0eb591e (code identical to release vh-2026-12-18-01): the last commit before S2c-3.
const arg = process.argv.indexOf('--base');
const BASE_SHA = arg > 0 ? process.argv[arg + 1] : '0eb591eff083f2ab99ed95d5b08e47eb795716d3';

const terrain = bakeTerrain();
const { heightAt } = terrain;
const water = await import('../../js/world2/water.js');
const clip = await import('../../js/world2/clipmap.js');

// Baseline water.js/clipmap.js in a temp copy of js/world2 so their relative imports resolve.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 's2c3-'));
for (const f of fs.readdirSync(new URL('js/world2/', ROOT))) {
    if (!f.endsWith('.js')) continue;
    const src = ['water.js', 'clipmap.js'].includes(f)
        ? execFileSync('git', ['show', `${BASE_SHA}:js/world2/${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 })
        : fs.readFileSync(new URL(`js/world2/${f}`, ROOT), 'utf8');
    fs.writeFileSync(path.join(tmp, f), src);
}
const baseWater = await import(pathToFileURL(path.join(tmp, 'water.js')));
const baseClip = await import(pathToFileURL(path.join(tmp, 'clipmap.js')));

let failures = 0;
function check(name, fn) {
    try {
        const d = fn();
        console.log(`[PASS] ${name}`, d ? JSON.stringify(d) : '');
    } catch (err) {
        failures++;
        console.error(`[FAIL] ${name}: ${err.message}`);
    }
}
const s8 = c => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
const luma = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

function scene(mod, clipMod) {
    const s = new THREE.Scene();
    const visual = clipMod.clipmap(THREE, s, terrain);
    const wat = mod.installWater(THREE, s, terrain, {});
    return { s, visual, wat };
}
// Ring-0 vertices (x, h, colour) after priming the clipmap at (x, z).
function ring0(clipMod, x, z) {
    const s = new THREE.Scene();
    const v = clipMod.clipmap(THREE, s, terrain);
    v.prime(x, z);
    const g = s.children.find(m => m.name === 'W2 terrain 0').geometry;
    const p = g.getAttribute('position'), c = g.getAttribute('color'), out = [];
    for (let i = 0; i < 65 * 65; i++) out.push({ x: p.getX(i), h: p.getY(i), z: p.getZ(i), c: [c.getX(i), c.getY(i), c.getZ(i)] });
    return out;
}
// Real vertices around the lagoon (x 150..380) and three sea cliffs that reach 6 m.
const CENTRES = [[150, 440], [380, 470], [2608, 60], [-992, -1668], [2680, 724]];
function depthSamples(clipMod) {
    const all = CENTRES.flatMap(([x, z]) => ring0(clipMod, x, z));
    const pick = (d, tol) => {
        const vs = all.filter(v => Math.abs(-v.h - d) <= tol);
        assert(vs.length >= 3, `no ring-0 vertices at depth ${d} +- ${tol}`);
        const rgb = [0, 1, 2].map(k => vs.reduce((s, v) => s + s8(v.c[k]), 0) / vs.length);
        return { depth: d, n: vs.length, rgb: rgb.map(v => +v.toFixed(1)), luma: +luma(rgb).toFixed(3) };
    };
    return [pick(0.5, 0.1), pick(2.4, 0.25), pick(6, 0.5)];
}

check('D3_ring0_depth_tint', () => {
    const head = depthSamples(clip), base = depthSamples(baseClip);
    const ok = head[0].luma > head[1].luma && head[1].luma > head[2].luma && head[2].rgb[2] > head[2].rgb[0] + 20;
    assert(ok, `head ${JSON.stringify(head)} (baseline ${JSON.stringify(base)})`);
    return { head, baseline: base };
});

check('D3b_dry_land_colours_unchanged', () => {
    let n = 0;
    for (const [x, z] of CENTRES) {
        const a = ring0(clip, x, z), b = ring0(baseClip, x, z);
        for (let i = 0; i < a.length; i++) {
            if (a[i].h < 0) continue;
            n++;
            assert.deepEqual(a[i].c, b[i].c, `colour changed at (${a[i].x},${a[i].z}) h=${a[i].h}`);
        }
    }
    return { dryVertices: n };
});

const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
function body(src, name) {
    const m = new RegExp(`\\b(?:float|vec[234]|void)\\s+${name}\\s*\\(`).exec(src);
    if (!m) return null;
    let i = src.indexOf('{', m.index), depth = 0;
    const s = m.index;
    for (; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}' && --depth === 0) break;
    }
    return src.slice(s, i + 1);
}
const calls = (src, fn) => (src.match(new RegExp(`(?<![\\w.])${fn}\\s*\\(`, 'g')) || []).length;

const H = scene(water, clip), B = scene(baseWater, baseClip);
const mesh = (sc, n) => sc.s.children.find(m => m.name === n);
const hSea = mesh(H, 'W2 water sea'), hRiver = mesh(H, 'W2 water river');
const bRiver = mesh(B, 'W2 water river');

check('S1_shared_ripple_chunk', () => {
    const sf = hSea.material.fragmentShader, rf = hRiver.material.fragmentShader;
    assert.equal(rf, bRiver.material.fragmentShader, 'river fragment shader changed');
    for (const fn of ['hash21', 'vnoise', 'flowLayer']) {
        const a = body(rf, fn), b = body(sf, fn);
        assert(a && b, `${fn} missing in the ${a ? 'sea' : 'river'} shader`);
        assert.equal(b, a, `${fn} differs between river and sea`);
    }
    return null;
});

check('S2_sea_branch_cost', () => {
    const f = strip(hSea.material.fragmentShader), main = body(f, 'main');
    const direct = calls(main, 'vnoise'), layers = calls(main, 'flowLayer');
    const cost = direct + 2 * layers;
    assert(cost >= 1 && cost <= 4, `sea main evaluates vnoise ${cost} times (direct ${direct}, flowLayer ${layers})`);
    // Every noise call sits inside one if-block.
    const ifAt = main.search(/\bif\s*\([^)]*\)\s*\{/);
    assert(ifAt > 0, 'no corridor branch in sea main');
    let i = main.indexOf('{', ifAt), depth = 0;
    const s = i;
    for (; i < main.length; i++) { if (main[i] === '{') depth++; else if (main[i] === '}' && --depth === 0) break; }
    const block = main.slice(s, i + 1);
    assert.equal(calls(block, 'vnoise') + 2 * calls(block, 'flowLayer'), cost, 'noise call outside the corridor branch');
    assert(!/\b(for|while|do)\b\s*[({]/.test(f), 'loop in the sea shader');
    assert(!/\b(texture2D|texture|textureLod|sampler2D|samplerCube)\b/.test(f + strip(hSea.material.vertexShader)), 'texture in the sea shader');
    // Corridor centreline: const float LZ0..LZ6 polynomial in u = (x - 220) / 280.
    const coef = [0, 1, 2, 3, 4, 5, 6].map(k => {
        const m = new RegExp(`const float LZ${k} = (-?[0-9.]+);`).exec(f);
        assert(m, `LZ${k} constant missing`);
        return +m[1];
    });
    let err = 0;
    for (let x = -45; x <= 470; x += 1) {
        const u = (x - 220) / 280;
        const z = coef.reduceRight((acc, c) => acc * u + c, 0);
        err = Math.max(err, Math.abs(z - water.riverCenter(x)));
    }
    assert(err <= 8, `corridor centreline off by ${err.toFixed(2)} m`);
    return { vnoise: cost, centrelineMaxErrM: +err.toFixed(2) };
});

check('S3_sea_material_and_depth', () => {
    const seas = H.s.children.filter(m => m.name === 'W2 water sea');
    assert.equal(seas.length, 1);
    const m = hSea.material;
    assert(m.transparent === true && m.depthWrite === false, 'sea must be transparent without depth write');
    assert(m.polygonOffset && m.polygonOffsetFactor === 1 && m.polygonOffsetUnits === 4, 'sea polygon offset changed');
    assert(m.fog === true, 'sea fog');
    for (const u of Object.values(m.uniforms)) assert(!(u && u.value && u.value.isTexture), 'texture uniform on the sea');
    const geo = hSea.geometry, d = geo.getAttribute('depth');
    assert(d, 'sea depth attribute missing');
    assert.equal(geo.index.count, mesh(B, 'W2 water sea').geometry.index.count, 'sea triangle count changed');
    let worst = 0;
    for (const [x, z] of [[150, 440], [-300, 700], [380, 470]]) {
        H.wat.prime(x, z);
        H.wat.update(x + 1, z + 1, 1 / 60);
        const p = geo.getAttribute('position');
        for (let i = 0; i < p.count; i += 7) {
            const wx = p.getX(i) + hSea.position.x, wz = p.getZ(i) + hSea.position.z;
            worst = Math.max(worst, Math.abs(d.getX(i) - Math.max(0, -heightAt(wx, wz))));
        }
    }
    assert(worst <= 0.01, `depth attribute off by ${worst}`);
    return { triangles: geo.index.count / 3, depthMaxErr: +worst.toFixed(4) };
});

if (failures) {
    console.error(`RESULT: FAIL (${failures} check(s) failed)`);
    process.exit(1);
}
console.log('RESULT: PASS lagoon_depth_check.mjs');
