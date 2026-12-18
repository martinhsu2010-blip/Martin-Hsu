// T-032 L1 S2c-2 Node checks for the river look: phone cost of the river fragment shader and scope.
// Run from the repository root: node tools/world2/river_look_check.mjs [--base <sha>]
//  C1 at most 4 vnoise evaluations per river fragment (helpers counted per call), no loops,
//     no textures/samplers, exactly one discard (the existing end-fade one)
//  C2 at most one uniform added to the flow shaders vs the baseline
//  C3 the river/waterfall geometry, waterAt and the mist are byte-identical to the baseline
//     (S2c-3 exception: the sea shader, sea geometry and installWater may change; see the S2c-3 PR body)
//  C4 the flow material keeps its flags (transparent, no depth write, polygon offset -4/-4, fog)
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const arg = process.argv.indexOf('--base');
// main 2a57842 (code identical to release vh-2026-12-17-03): the last commit before S2c-2.
const BASE_SHA = arg > 0 ? process.argv[arg + 1] : '2a57842d1fefc66b330aa1f70976ea83bbb69820';

const head = fs.readFileSync(new URL('js/world2/water.js', ROOT), 'utf8');
const base = execFileSync('git', ['show', `${BASE_SHA}:js/world2/water.js`],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'pipe'] });

function literal(src, name) {
    const start = src.indexOf(`const ${name} = \``);
    assert(start >= 0, `${name} missing`);
    const end = src.indexOf('`;', start + name.length + 10);
    return { start, end: end + 2, text: src.slice(src.indexOf('`', start) + 1, end) };
}
function flowMatBlock(src) {
    const start = src.indexOf('const flowMat = new T.ShaderMaterial({');
    assert(start >= 0, 'flowMat missing');
    const end = src.indexOf('});', start) + 3;
    return { start, end, text: src.slice(start, end) };
}
function outside(src) {
    const parts = [literal(src, 'FLOW_VERT'), literal(src, 'FLOW_FRAG'), flowMatBlock(src)].sort((a, b) => a.start - b.start);
    let out = '', at = 0;
    for (const p of parts) { out += src.slice(at, p.start) + '<<cut>>'; at = p.end; }
    return out + src.slice(at);
}
const stripComments = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
// Body of a GLSL function `name(` defined in src (brace matched).
function body(src, name) {
    const m = new RegExp(`\\b(?:float|vec[234]|void)\\s+${name}\\s*\\(`).exec(src);
    if (!m) return null;
    let i = src.indexOf('{', m.index), depth = 0;
    const s = i;
    for (; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}' && --depth === 0) break;
    }
    return src.slice(s, i + 1);
}
const calls = (src, fn) => (src.match(new RegExp(`(?<![\\w.])${fn}\\s*\\(`, 'g')) || []).length;
function noiseCost(frag) {
    const f = stripComments(frag);
    const main = body(f, 'main');
    let cost = calls(main, 'vnoise');
    const helpers = [...f.matchAll(/\b(?:float|vec[234])\s+(\w+)\s*\(/g)].map(m => m[1])
        .filter(n => n !== 'vnoise' && n !== 'hash21' && n !== 'main');
    const detail = { main: cost };
    for (const h of new Set(helpers)) {
        const per = calls(body(f, h), 'vnoise');
        const n = calls(main, h);
        if (per && n) { cost += per * n; detail[h] = `${n} x ${per}`; }
    }
    return { cost, detail };
}
const uniforms = s => new Set([...stripComments(s).matchAll(/uniform\s+\w+\s+(\w+)\s*;/g)].map(m => m[1]));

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

const hFrag = literal(head, 'FLOW_FRAG').text, bFrag = literal(base, 'FLOW_FRAG').text;
const hVert = literal(head, 'FLOW_VERT').text, bVert = literal(base, 'FLOW_VERT').text;

check('C1_river_fragment_cost', () => {
    const h = noiseCost(hFrag), b = noiseCost(bFrag);
    assert(h.cost <= 4, `river fragment evaluates vnoise ${h.cost} times > 4 (${JSON.stringify(h.detail)})`);
    const f = stripComments(hFrag);
    assert(!/\b(for|while|do)\b\s*[({]/.test(f), 'loop in FLOW_FRAG');
    assert(!/\b(texture2D|texture|textureLod|sampler2D|samplerCube)\b/.test(f), 'texture/sampler in FLOW_FRAG');
    assert(!/\b(texture2D|texture|sampler2D)\b/.test(stripComments(hVert)), 'texture/sampler in FLOW_VERT');
    const discards = (f.match(/\bdiscard\b/g) || []).length;
    assert.equal(discards, 1, `FLOW_FRAG has ${discards} discard statements, expected 1`);
    assert(/if\s*\(\s*vAlpha\s*<=\s*0\.002\s*\)\s*discard/.test(f), 'the existing end-fade discard changed');
    for (const chunk of ['#include <tonemapping_fragment>', '#include <colorspace_fragment>', '#include <fog_fragment>',
        '#include <fog_pars_fragment>'])
        assert(hFrag.includes(chunk), `FLOW_FRAG lost ${chunk}`);
    return { headVnoise: h.cost, headDetail: h.detail, baselineVnoise: b.cost, discards };
});

check('C2_at_most_one_new_uniform', () => {
    const h = new Set([...uniforms(hFrag), ...uniforms(hVert)]), b = new Set([...uniforms(bFrag), ...uniforms(bVert)]);
    const added = [...h].filter(u => !b.has(u));
    assert(added.length <= 1, `uniforms added: ${added.join(', ')}`);
    return { baseline: [...b], head: [...h], added };
});

check('C3_rest_of_water_js_unchanged', () => {
    // S2c-3 changes the sea (shader, geometry, material, installWater); compare everything else by name.
    const fn = (src, name) => { const a = src.indexOf(`function ${name}(`); assert(a >= 0, `${name} missing`);
        return src.slice(a, src.indexOf('\n}\n', a) + 3); };
    let bytes = 0;
    // S2e-3 appends a branch after the original sea, river and fall code.
    const query = src => fn(src, 'createWaterData').split('    function waterAt')[1]
        .split(/        (?:if \(x >= river2StartX|return null;)/)[0];
    assert.equal(query(head), query(base));
    // Compare the shared strip builder and query outputs below.
    for (const name of ['riverCenter', 'findRiverEndX', 'makeStripGeometry', 'buildMistMesh']) {
        assert.equal(fn(head, name), fn(base, name), `${name} changed`);
        bytes += fn(head, name).length;
    }
    for (const name of ['MIST_VERT', 'MIST_FRAG'])
        assert.equal(literal(head, name).text, literal(base, name).text, `${name} changed`);
    return { bytesCompared: bytes };
});

check('C4_flow_material_flags', () => {
    const m = flowMatBlock(head).text;
    for (const flag of ['vertexShader: FLOW_VERT', 'fragmentShader: FLOW_FRAG', 'polygonOffset: true',
        'polygonOffsetFactor: -4', 'polygonOffsetUnits: -4', 'transparent: true', 'depthWrite: false', 'fog: true',
        'uniforms: makeUniforms()'])
        assert(m.includes(flag), `flowMat lost ${flag}`);
    return null;
});

// W3 checks all original attributes and indices, the fall and 20,000 old queries.
await import('./river2_check.mjs');
if (process.exitCode) failures++;
if (failures) {
    console.error(`RESULT: FAIL (${failures} check(s) failed)`);
    process.exit(1);
}
console.log('RESULT: PASS river_look_check.mjs');
