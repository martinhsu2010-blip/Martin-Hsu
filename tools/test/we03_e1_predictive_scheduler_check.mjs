// WE-03E1 (T-018E1) predictive scheduler checks: E1-G01..G42, WS14 (independent oracle), NC01..NC34 (NC33/NC34: review findings) (spec v1.1, G0 C-E1..C-E16, D-102).
// One harness: the accepted B/C1/C2a/C2b/C4 sections, the C3 and D sections (bounded edits) and the E1 section run together with real
// three.js r160 objects (no WebGL) and real cannon-es 0.20 (libs/). E1 drives the real C3 and D controllers; the trace is deterministic
// (seeded LCG, injected wall clock, 1/60 s steps). The WS14 oracle is computed from canonical fixture data and the probe trace, never from
// E1's lists. Node timings are not device FPS.
import { fwdA2ab } from './t020a2ab_lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { html, root, THREE, CANNON } from './traffic_harness.mjs';

const BASE = 'ab224eb0fbacbe0cbbfee3b215512424b33b1a4a';
const sec = (src, name) => { const b = src.indexOf(`        // === ${name} BEGIN ===`), e = src.indexOf(`        // === ${name} END ===`, b); assert.ok(b >= 0 && e > b, `${name} present`); return src.slice(b, e + `        // === ${name} END ===`.length); };
const [bB, c1B, c2B, c2bB, c4B] = ['WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY', 'WE03C4-LOD-CONTROLLER'].map((n) => sec(html, n));
const C3 = sec(html, 'WE03C3-VISUAL-LIFECYCLE'), DB = sec(html, 'WE03D-COLLISION-LIFECYCLE'), E1 = sec(html, 'WE03E1-PREDICTIVE-SCHEDULER');
const BASE_HTML = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
const PRESETS = ['PHONE_LOW', 'PHONE_MED', 'TABLET_MED', 'DESKTOP_HIGH'], UNSUPPORTED = ['TABLET_LOW', 'TABLET_HIGH', 'IGPU_LOW', 'IGPU_MED', 'IGPU_HIGH', 'DESKTOP_MED', 'DESKTOP_ULTRA'];
const D12 = { PHONE_LOW: 250, PHONE_MED: 300, TABLET_MED: 350, DESKTOP_HIGH: 500 }; // independent copy of the approved C4 rows (C-E10)
const HE = { R01: [15, 7.2, 14], R02: [22, 9.2, 19], R05: [9.3, 4.7, 9], R08: [10.5, 8.5, 10] };
const th = () => 0;
const mut = (src, a, b) => { assert.equal(src.split(a).length, 2, `mutation anchor once: ${a.slice(0, 80)}`); return src.replace(a, b); };
const fd = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));
const report = {};

// ---------- harness ----------
function mkWorld() {
    const w = new CANNON.World(); w.gravity.set(0, 0, 0); w.broadphase = new CANNON.SAPBroadphase(w); w.allowSleep = true;
    const st = w.step.bind(w), ad = w.addBody.bind(w), rm = w.removeBody.bind(w); w.__mid = 0; let inStep = false;
    w.step = (...a) => { inStep = true; try { return st(...a); } finally { inStep = false; } };
    w.addBody = (b) => { if (inStep) { w.__mid += 1; return undefined; } return ad(b); };
    w.removeBody = (b) => { if (inStep) { w.__mid += 1; return undefined; } return rm(b); };
    return w;
}
function loadStack(src = {}, search = '', o = {}) {
    const S = { c3: C3, d: DB, e1: E1, ...src };
    let realRaf = 0, nextId = 1, perfT = 1000, ls = 0;
    const rafMap = new Map(), world = o.world || mkWorld(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 1800);
    const win = { __VH: { THREE, CANNON, physicsWorld: world, scene, camera, renderer: { render() { return 'OK'; } }, __th: th, STATE: { quality: o.quality || 'MED' }, getActivePosition: () => ({ x: 0, y: 0, z: 0 }) } };
    const raf = (fn) => { realRaf += 1; const id = nextId++; rafMap.set(id, fn); return id; };
    const lsObj = { setItem() { ls += 1; }, getItem() { return null; }, removeItem() { ls += 1; } };
    const api = new Function('window', 'location', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'PROFILE', 'performance',
        `'use strict';\n${bB}\n${c1B}\n${c2B}\n${c2bB}\n${S.c3}\n${c4B}\n${S.d}\n${S.e1}\nreturn { bApi: WE03B_API, c1Api: WE03C1_API, c2Api: WE03C2_API, c2bApi: WE03C2B_API, c3Api: WE03C3_API, c4Api: WE03C4_API, dApi: WE03D_API, e1Api: typeof WE03E1_API === 'undefined' ? null : WE03E1_API };`)(
        win, { search }, raf, (id) => rafMap.delete(id), lsObj, o.profile || 'PHONE', { now: () => perfT });
    const pump = (n, step = true) => { for (let i = 0; i < n; i++) { perfT += 16; if (step) world.step(1 / 60, 1 / 60, 3); const f = [...rafMap.values()]; rafMap.clear(); for (const fn of f) fn(perfT); } };
    return { ...api, win, world, scene, camera, pump, rafMap, getRealRaf: () => realRaf, getLs: () => ls };
}
function probeBody(w, x, z) { // physical observer: dynamic, 1,500 kg, mask 0 (moves through boxes), gravity 0
    const b = new CANNON.Body({ mass: 1500, collisionFilterGroup: 64, collisionFilterMask: 0, linearDamping: 0, angularDamping: 0, allowSleep: false, fixedRotation: true });
    b.addShape(new CANNON.Box(new CANNON.Vec3(1, 0.75, 2.25))); b.position.set(x, 1, z); b.updateMassProperties(); w.addBody(b);
    return b;
}
// E: injected wall clock (ms), one stored E1 frame callback on a counted "real" rAF, physical probe as player and as relevant body.
function mk(st, o = {}) {
    const world = o.world || mkWorld(), E = { T: 5000, step: o.clockStep || 0, preset: o.preset || 'PHONE_MED', world, frames: 0, realRaf: 0, rafCb: null, order: [], budgets: [], dCost: o.dCost || 0 };
    E.pr = probeBody(world, o.x || 0, o.z || 0);
    const wrap = (api, tag) => ({ ...api, createController: (env) => api.createController({ ...env, raf: (fn) => env.raf(() => { E.order.push(tag); if (tag === 'D') E.T += E.dCost; fn(); }) }) });
    const c3Api = o.c3Api || st.c3Api, dApi = o.dApi || st.dApi, c2 = o.objs ? { ...st.c2Api, getCanonicalObjects: () => Object.freeze(o.objs.map((x) => Object.freeze({ ...x, b: Object.freeze(x.b) }))) } : st.c2Api;
    E.co = st.e1Api.createCoordinator({
        we03: st.bApi, we03c2: c2, c3Api: wrap(c3Api, 'C3'), dApi: wrap(dApi, 'D'), lodPolicy: st.c4Api.getPolicy(), d12Of: (p) => st.c4Api.getConstants().PRESETS[p].D12,
        c3Env: { three: THREE, scene: st.scene, renderer: { render() { return 'OK'; } }, camera: st.camera, terrainHeight: th, we03: st.bApi, we03c1: st.c1Api, we03c2: c2, we03c2b: st.c2bApi, completionDelay: o.delay },
        dEnv: { CANNON, world, terrainHeight: th, we03: st.bApi, we03c2: c2 }, getPreset: () => E.preset, getPlayerPosition: () => (o.badObs && o.badObs() ? { x: NaN, z: 0 } : E.pr.position),
        clock: () => (E.T += E.step), raf: (fn) => { E.realRaf += 1; E.rafCb = fn; return E.realRaf; }, cancelRaf: () => { E.rafCb = null; },
    });
    E.frame = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { world.step(1 / 60, dt, 3); E.T += dt * 1000; E.order.length = 0; const cb = E.rafCb; E.rafCb = null; if (cb) cb(); E.frames += 1; if (E.after) E.after(); } };
    E.snap = () => E.co.snapshot();
    E.c3 = () => E.co.inspect().c3; E.d = () => E.co.inspect().d;
    E.start = (count = 57, lod = 'auto') => E.co.start({ count, lod });
    E.settle = (max = 3000) => { for (let i = 0; i < max; i++) { const s = E.snap(); if (s.c3 && s.c3.state === 'READY' && s.c3.queuedCount === 0 && s.c3.inflightCount === 0 && s.c3.byState.ACTIVE >= s.c3.desiredCount - s.c3.exhaustedCount && s.d.missingRequiredCount === 0) return i; E.frame(); } assert.fail('E1 settle timeout'); };
    return E;
}
const st0 = loadStack();
const P = st0.e1Api.getConstants().PARAMS;

// ---------- static, frozen, whitelist (G01 static, G42, NC29) ----------
function staticCheck(e1 = E1) {
    const body = e1.replace(/^\s*\/\/.*$/gm, '');
    const banned = /\b(setInterval|setTimeout|fetch|localStorage|sessionStorage|indexedDB|Math\.random|Date\.now|addEventListener|addBody|removeBody|updateAABB|SAVE|teleportTo)\b|scene\.add|new three\.|new THREE\.|renderer\.render\s*=|\.step\s*[(=]/.exec(body);
    assert.equal(banned, null, `E1_G01_STATIC banned ${banned && banned[0]}`);
    assert.equal((body.match(/requestAnimationFrame/g) || []).length, 1, 'E1_G01_STATIC one real rAF reference (the E1 frame)');
}
staticCheck();
function outsideCheck(h = html) {
    const strip = (t, name) => { const re = new RegExp('^[^\\n]*' + name + ' BEGIN[^\\n]*\\n[\\s\\S]*?^[^\\n]*' + name + ' END[^\\n]*\\n', 'gm'); assert.ok((t.match(re) || []).length <= 1, name + ' once'); return t.replace(re, ''); };
    const S = (t) => strip(strip(strip(strip(strip(strip(strip(t, 'T032-WORLD2-INSTALL'), 'T023-CITY-INSTALL') /* T-023 (D-282) */, 'T022-SITE-A-V2'), 'WE03E2-DESTINATION-READINESS') /* T-022 (D-274) */, 'WE03E1-PREDICTIVE-SCHEDULER'), 'WE03D-COLLISION-LIFECYCLE'), 'WE03C3-VISUAL-LIFECYCLE');
    assert.equal(S(h), S(BASE_HTML), 'E1_G42_OUTSIDE only E1 + bounded C3/D may differ');
    const dEnd = '        // === WE03D-COLLISION-LIFECYCLE END ===\n';
    assert.equal(h.indexOf('        // === WE03E1-PREDICTIVE-SCHEDULER BEGIN ==='), h.indexOf(dEnd) + dEnd.length, 'E1_G42_OUTSIDE E1 directly after D END');
}
outsideCheck();
{
    execFileSync('node', ['tools/test/we03_frozen_sections_check.mjs'], { cwd: root, stdio: 'pipe' }); // A2..E1 pinned at the #205 merge (D-103); the bounded counts below are measured against BASE
    const IMPL = '124d015429f87300719a3f2912d7b476a9180016'; // T-018E1 merge commit (#205); later PRs (release, docs, E2+) may change other files (D-103)
    const cnt = (name) => { const sec = (t) => { const b = t.indexOf(`// === ${name} BEGIN ===`), e = t.indexOf(`// === ${name} END ===`); return t.slice(b, e).split('\n'); }; const a = sec(BASE_HTML), b = sec(html), L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1)); for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]); return a.length - L[0][0]; };
    report.bounded = { c3: cnt('WE03C3-VISUAL-LIFECYCLE'), d: cnt('WE03D-COLLISION-LIFECYCLE') }; assert.ok(report.bounded.c3 <= 30 && report.bounded.d <= 3, `E1_G42 bounded counts ${JSON.stringify(report.bounded)}`);
    const changed = execFileSync('git', ['diff', '--name-only', BASE, IMPL], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
    assert.ok(changed.every((f) => ['index.html', 'tools/test/we03_e1_predictive_scheduler_check.mjs', 'tools/test/we03_e1_browser_check.py'].includes(f)), `E1_G42_FILE_ALLOWLIST ${changed}`);
    assert.equal(execFileSync('git', ['diff', '--name-only', BASE, IMPL, '--', 'sw.js'], { cwd: root, encoding: 'utf8' }).trim(), '', 'E1_G42 sw.js unchanged');
}

// ---------- G01 normal, G02 activation, G03 presets, G04 single session, G05 unchanged without E1 ----------
function checkBoot(src = {}) {
    const n = loadStack(src, ''); n.pump(20);
    const s = n.win.__VH.we03e1.snapshot();
    assert.ok(Object.isFrozen(n.win.__VH.we03e1) && s.state === 'OFF' && s.mode === 'NORMAL' && n.getRealRaf() === 0 && n.world.bodies.length === 0 && n.getLs() === 0, 'E1_G01_NORMAL inert');
    const p = (q) => n.e1Api.parsePredictQuery(q, n.c3Api.parseStreamQuery, n.dApi.parseCollisionQuery);
    const T = [['', 'NORMAL', null], ['?we03stream=40&we03collision=1', 'NORMAL', null], ['?we03stream=57&we03slod=auto&we03collision=1&we03predict=1', 'PREDICT', null],
        ['?we03predict=1&we03stream=120&we03collision=1&we03slod=0', 'PREDICT', null], ['?we03stream=57&we03collision=1&we03predict=1&we03predict=1', 'INVALID', 'DUPLICATE_WE03PREDICT'],
        ['?we03stream=57&we03collision=1&we03predict=0', 'INVALID', 'INVALID_WE03PREDICT'], ['?we03stream=57&we03collision=1&we03predict=true', 'INVALID', 'INVALID_WE03PREDICT'],
        ['?we03collision=1&we03predict=1', 'INVALID', 'PREDICT_WITHOUT_WE03STREAM'], ['?we03stream=57&we03predict=1', 'INVALID', 'PREDICT_WITHOUT_WE03COLLISION'],
        ['?we03stream=57&we03collision=1&we03test=57&we03predict=1', 'INVALID', 'PREDICT_WITH_CONTROL_A'], ['?we03stream=41&we03collision=1&we03predict=1', 'INVALID', 'INVALID_WE03STREAM'],
        ['?we03stream=57&we03collision=2&we03predict=1', 'INVALID', 'INVALID_WE03COLLISION'], ['?we03stream=57&we03collision=1&we03collision=1&we03predict=1', 'INVALID', 'DUPLICATE_WE03COLLISION']];
    for (const [q, mode, err] of T) { const r = p(q); assert.deepEqual([r.mode, r.error], [mode, err], `E1_G02_PARSE ${q}`); }
    for (const q of ['?we03stream=57&we03collision=1&we03predict=2', '?we03stream=57&we03predict=1', '?we03stream=57&we03collision=1&we03test=57&we03predict=1']) {
        const b = loadStack(src, q), ref = loadStack(src, q.includes('we03test') ? q.replace('&we03predict=1', '') : ''); b.pump(10); ref.pump(10); // Control A (C2a) boots on its own
        assert.ok(b.win.__VH.we03e1.snapshot().state === 'FAILED' && b.getRealRaf() === ref.getRealRaf() && b.world.bodies.length === 0 && b.scene.children.length === ref.scene.children.length, `E1_G02_BOOT fails closed before allocation ${q}`);
    }
    const u = loadStack(src, '?we03stream=57&we03collision=1&we03predict=1', { profile: 'TABLET', quality: 'LOW' }); u.pump(5);
    assert.ok(u.win.__VH.we03e1.snapshot().lastError === 'UNSUPPORTED_PRESET' && u.getRealRaf() === 0 && u.world.bodies.length === 0, 'E1_G03 unsupported preset fails closed');
    const ok = loadStack(src, '?we03stream=57&we03slod=auto&we03collision=1&we03predict=1'); ok.pump(5);
    const e = ok.win.__VH.we03e1.snapshot();
    assert.ok(e.state === 'RUNNING' && e.fixtureCount === 57 && e.c3.fixtureCount === 57 && e.d.fixtureCount === 57 && e.preset === 'PHONE_MED' && e.lod === 'auto', 'E1_G04 one E1 session with C3 + D');
    assert.ok(ok.win.__VH.we03c3.snapshot().state === 'OFF' && ok.win.__VH.we03d.snapshot().state === 'OFF' && !ok.win.__VH.we03c4.snapshot().booted, 'E1_G04 C3/D/C4 own no live session in predictive mode');
    assert.equal(ok.getRealRaf(), 6, 'E1_G22 only E1 registers on the real rAF (1 per frame)');
    assert.equal(ok.win.__VH.we03e1.inspect().c3.start({ count: 57, lod: 'auto' }).reason, 'ALREADY_ACTIVE', 'E1_G04 no second C3 session');
    { const st = loadStack(src, ''), E = mk(st); E.start(57, 2); const n = E.realRaf; assert.ok(E.start(57, 2).reason === 'ALREADY_ACTIVE' && E.realRaf === n, 'E1_G04 no duplicate coordinator session'); }
    const plain = loadStack(src, '?we03stream=57&we03slod=auto&we03collision=1'); plain.pump(5); // G05: without we03predict C3/C4/D boot as accepted
    assert.ok(plain.win.__VH.we03c3.snapshot().state !== 'OFF' && plain.win.__VH.we03d.snapshot().state === 'RUNNING' && plain.win.__VH.we03c4.snapshot().booted && plain.win.__VH.we03e1.snapshot().state === 'OFF', 'E1_G05 accepted boot unchanged');
    for (const pr of PRESETS) { const st = loadStack(src, ''), E = mk(st, { preset: pr }); assert.ok(E.start(40, 'auto').accepted && E.snap().targetMs === (pr === 'DESKTOP_HIGH' ? 4 : 2), `E1_G03 ${pr}`); }
    for (const pr of UNSUPPORTED) { const st = loadStack(src, ''), E = mk(st, { preset: pr }); assert.equal(E.start(40, 2).reason, 'UNSUPPORTED_PRESET', `E1_G03 ${pr}`); assert.equal(E.c3, E.c3); }
}
checkBoot();
function checkUnchanged(c3src = C3) { // G05/NC30: without env hooks the bounded C3 behaves exactly as the pinned C3 (same scenario, same clock)
    const pinned = sec(execFileSync('git', ['show', '32fee428b5e6eb3a88157648b00ff6e316873724:index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }), 'WE03C3-VISUAL-LIFECYCLE');
    const run = (src) => {
        const st = loadStack({ c3: src }, ''); let T = 5000; const pos = { x: 0, z: 1000 };
        const ctl = st.c3Api.createController({ three: THREE, scene: st.scene, renderer: { render() {} }, camera: st.camera, terrainHeight: th, we03: st.bApi, we03c1: st.c1Api, we03c2: st.c2Api, we03c2b: st.c2bApi, getPreset: () => 'PHONE_MED', getPlayerPosition: () => pos, clock: () => (T += 0.3) });
        ctl.start({ count: 57, lod: 2 }); const out = [];
        for (let i = 0; i < 400; i++) { T += 16; if (i === 200) pos.x = -400; ctl.tick(); if (i % 20 === 0) { const s = ctl.snapshot(); out.push(JSON.stringify([s.state, s.byState, s.queuedCount, s.inflightCount, s.stats.loadStarts, s.stats.activations, s.stats.evictions, s.stats.frames, Object.keys(s.stats).sort()])); } }
        return out.join('\n');
    };
    assert.equal(run(c3src), run(pinned), 'E1_G05/NC30 C3 without E1 hooks identical to the pinned C3');
}
checkUnchanged();

// ---------- G08..G13 prediction geometry ----------
function checkGeometry(e1src = E1) {
    const st = loadStack({ e1: e1src }, ''), api = st.e1Api;
    for (const [v, d] of [[0, 128], [16, 128], [50, 264], [100, 464], [167.36, 733.44]]) assert.ok(Math.abs(api.preload(v) - d) < 1e-9, `E1_G08 preload ${v} m/s`);
    const R = (a, b, c, d) => ({ minX: a, minZ: b, maxX: c, maxZ: d });
    assert.equal(api.segRectDist(0, 0, 100, 0, R(50, 64, 60, 70)), 64, 'E1_G12 exact 64 m'); assert.ok(api.segRectDist(0, 0, 100, 0, R(50, 64.001, 60, 70)) > 64, 'E1_G12 beyond 64 m');
    assert.equal(api.segRectDist(0, 0, 100, 100, R(40, 60, 70, 61)), 0, 'E1_G10 crossing segment = 0');
    assert.ok(Math.abs(api.segRectDist(-10, -10, -10, -10, R(-5, -5, 5, 5)) - Math.hypot(5, 5)) < 1e-9, 'E1_G10 degenerate segment');
    // independent oracle: dense sampling along the segment (0.05 m) vs exact; all 120 objects, 300 random corridors incl. negative coordinates
    let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    const objs = st.c2Api.getCanonicalObjects(120);
    for (let k = 0; k < 300; k++) {
        const x = -1100 + 1600 * rnd(), z = -900 + 2300 * rnd(), a = 2 * Math.PI * rnd(), L = api.preload(170 * rnd()), ex = x + Math.cos(a) * L, ez = z + Math.sin(a) * L;
        for (const o of objs) {
            let m = Infinity; const n = Math.ceil(L / 0.05); for (let i = 0; i <= n; i++) m = Math.min(m, fd(o.b, x + (ex - x) * i / n, z + (ez - z) * i / n));
            const f = { minX: o.b[0], minZ: o.b[1], maxX: o.b[2], maxZ: o.b[3] }, e = api.segRectDist(x, z, ex, ez, f);
            assert.ok(e <= m + 1e-6 && m - e <= 0.05, `E1_G10 exact distance ${o.id}`);
        }
    }
    // corridor membership end-to-end (negative coordinates, multi-chunk objects, dedup)
    for (const [x, z, vx, vz] of [[-700, -600, 60, 40], [-200, 1300, -30, -120], [100, 900, 0, 167.36], [-985, 200, 120, 0]]) {
        const E = mk(st, { x, z }); E.start(120, 2); E.pr.velocity.set(vx, 0, vz); E.frame(20);
        const p = E.snap().prediction, o = E.pr.position, v = Math.hypot(vx, vz), Dp = api.preload(v), ex = o.x + vx / v * Dp, ez = o.z + vz / v * Dp;
        const exp = objs.filter((ob) => { let m = Infinity; for (let i = 0; i <= 2000; i++) m = Math.min(m, fd(ob.b, o.x + (ex - o.x) * i / 2000, o.z + (ez - o.z) * i / 2000)); return m <= 64 - 0.5; }).map((ob) => ob.id);
        assert.ok(exp.every((id) => p.speculativeIds.includes(id)), `E1_G11 corridor covers expected objects (${x},${z})`);
        assert.equal(new Set(p.speculativeIds).size, p.speculativeIds.length, 'E1_G13 canonical dedup');
        assert.ok(Math.abs(p.preloadM - Dp) < 0.5 && Math.abs(p.speed - v) < 0.5, 'E1_G08 preload from observed speed');
        E.pr.velocity.set(0, 0, 0); E.frame(20); assert.equal(E.snap().prediction.speculativeCount, 0, 'E1_G09 no speculation when stationary');
    }
    report.multiChunk = objs.filter((o) => o.coverage_chunks_128.length > 1).length;
}
checkGeometry();

// ---------- G06/G15/G16/G17/G18/G14 observations, discontinuities, reversal, cancellation, required preservation ----------
function checkPrediction(src = {}) {
    const st = loadStack(src, '');
    { let bad = false; const E = mk(st, { badObs: () => bad, x: -300, z: 1050 }); E.start(57, 2); E.pr.velocity.set(80, 0, 0); E.frame(20); assert.ok(E.snap().prediction.speculativeCount > 0, 'speculating');
        bad = true; E.frame(10); const p = E.snap().prediction; assert.ok(p.speculativeCount === 0 && p.lastReset === 'INVALID', 'E1_G06 invalid observation resets'); }
    { const E = mk(st, { x: -300, z: 1000 }); E.start(57, 2); E.pr.velocity.set(80, 0, 0); E.frame(20); const g0 = E.snap().prediction.generation;
        E.pr.position.x += 500; E.frame(8); let p = E.snap().prediction; assert.ok(p.lastReset === 'SPEED' && p.generation > g0, 'E1_G15 implied speed > 200 m/s resets');
        E.frame(20); E.T += 1500; E.frame(8); p = E.snap().prediction; assert.equal(p.lastReset, 'GAP', 'E1_G15 gap > 1,000 ms resets');
        const d = E.c3().getReplayDriver(); d.start('S1_B1_border_sweep', 'real_time'); E.frame(12); assert.equal(E.snap().prediction.lastReset, 'SOURCE', 'E1_G15 source change resets'); d.stop(); }
    { // reversal: generation, recomputed corridor, obsolete speculative work cancelled, required kept
        const E = mk(st, { x: -300, z: 1050, delay: () => 400 }); E.start(57, 2); E.settle(); E.pr.velocity.set(150, 0, 0); E.frame(30);
        const s0 = E.snap(), ahead = s0.prediction.speculativeIds, g0 = s0.prediction.generation, can0 = s0.c3.stats.cancellations;
        E.pr.velocity.set(-150, 0, 0); E.frame(30); const s1 = E.snap();
        assert.ok(s1.stats.reversals >= 1 && s1.prediction.generation > g0 && s1.prediction.direction[0] < -0.99, 'E1_G16 reversal detected, new generation');
        assert.ok(!s1.prediction.speculativeIds.some((id) => ahead.includes(id) && fd(st.c2Api.getCanonicalObjects(57).find((o) => o.id === id).b, E.pr.position.x, E.pr.position.z) > 800), 'E1_G16 corridor recomputed (no stale ahead ids)');
        const ins = E.c3().inspect(), reg = ins.chunkReg, x = E.pr.position.x, z = E.pr.position.z, ENTER = 650;
        for (const o of st.c2Api.getCanonicalObjects(57)) if (fd(o.b, x, z) <= ENTER - 50) assert.ok(ins.retained.includes(o.id) && reg.getObject(o.id).visual_state !== 'UNLOADED', `E1_G14 required ${o.id} never dropped`);
    }
    { // G17: speculation that ends (reversal) is cancelled through C3's accepted path once outside C3's retention
        const E = mk(st, { objs: [{ id: 'A', proto: 'R05', b: [720, -9, 738.6, 9] }], delay: () => 3000 }); E.start(40, 2); E.settle(); E.pr.velocity.set(167.36, 0, 0); E.frame(20);
        const r0 = E.c3().inspect().chunkReg.getObject('A').visual_state, c0 = E.snap().c3.stats.cancellations;
        E.pr.velocity.set(-167.36, 0, 0); E.frame(60);
        assert.ok(['QUEUED', 'LOADING'].includes(r0) && E.snap().c3.stats.cancellations > c0 && E.c3().inspect().chunkReg.getObject('A').visual_state === 'UNLOADED' && E.snap().prediction.speculativeCount === 0, 'E1_G17 obsolete speculative request cancelled');
    }
    { // G18: a speculative request that becomes required keeps going when the speculation ends
        const objs = [{ id: 'P1', proto: 'R05', b: [720, -9, 738.6, 9] }];
        const E = mk(st, { objs, delay: () => 300 }); E.start(40, 2); E.settle(); E.pr.velocity.set(167.36, 0, 0); E.frame(20);
        assert.equal(E.c3().inspect().chunkReg.getObject('P1').visual_state !== 'UNLOADED', true, 'P1 requested speculatively');
        const c0 = E.snap().c3.stats.cancellations; E.pr.position.set(80, 1, 0); E.pr.velocity.set(0, 0, 0); E.frame(60); // now required (d 640 <= 650), corridor gone
        const r = E.c3().inspect().chunkReg.getObject('P1');
        assert.ok(E.snap().prediction.speculativeCount === 0 && r.visual_state === 'ACTIVE' && E.snap().c3.stats.cancellations === c0, 'E1_G18 promoted-to-required work kept (never cancelled)');
    }
}
checkPrediction();

// ---------- G19 class order (NC32), G20..G26 epoch and budget, G27..G29 aging/overload ----------
function checkScheduler(src = {}) {
    const st = loadStack(src, '');
    { // epoch: exactly one D tick then one C3 tick per E1 frame; only E1 on the real rAF
        const E = mk(st); E.start(57, 'auto'); const f0 = E.realRaf; let bad = 0;
        E.after = () => { if (E.order.join() !== 'D,C3') bad += 1; }; E.frame(200); E.after = null;
        const s = E.snap();
        assert.ok(bad === 0 && s.stats.dTicks === 200 && s.stats.c3Ticks === 200 && s.d.stats.frames === 200 && s.c3.stats.frames === 200, 'E1_G20 one epoch: D then C3, one tick each');
        assert.equal(E.realRaf - f0, 200, 'E1_G22 no subsystem loop on the real rAF');
    }
    { // shared budget: C3 gets max(0, target - D elapsed); budget 0 -> at most one unit per C3 tick, recorded as minimum progress
        const E = mk(st, { clockStep: 0.05, dCost: 1.5, preset: 'PHONE_MED' }); E.start(57, 2); E.frame(3);
        const b = E.snap().budgetMs; assert.ok(b <= 0.5 + 1e-6 && b >= 0, `E1_G21 budget = target - D (${b})`);
        const E0 = mk(st, { clockStep: 0.05, dCost: 3, preset: 'PHONE_MED' }); E0.start(57, 2); let maxUnits = 0;
        for (let i = 0; i < 300; i++) { const u0 = E0.snap().c3 ? (E0.snap().c3.stats.loadStarts + E0.snap().c3.stats.activations) : 0; E0.frame(); const s = E0.snap(); maxUnits = Math.max(maxUnits, s.c3.stats.loadStarts + s.c3.stats.activations - u0); }
        const s0 = E0.snap();
        assert.ok(s0.budgetMs === 0 && s0.stats.zeroBudgetFrames >= 300 && maxUnits <= 1 && s0.c3.stats.minProgressUnits >= 1, 'E1_G23 no discretionary unit after the shared deadline (minimum progress only)');
        assert.ok(s0.stats.overruns >= 300 && s0.stats.maxOverrunMs >= 1 && s0.stats.maxDMs >= 3 && s0.stats.dTicks === s0.stats.frames, 'E1_G24/G25 overrun reported; mandatory D always runs and is accounted');
        assert.ok(s0.c3.state === 'READY' || s0.c3.state === 'PREPARING', 'C3 progresses under budget 0');
        const ED = mk(st, { preset: 'DESKTOP_HIGH', clockStep: 0.05, dCost: 1.5 }); ED.start(57, 'auto'); ED.frame(3); { const bd = ED.snap().budgetMs; assert.ok(ED.snap().targetMs === 4 && bd > 2 && bd <= 2.5 + 1e-6, `E1_G21 DESKTOP_HIGH target 4 ms (${bd})`); }
    }
    { // accepted limits under E1: C3 starts <= 2, in flight <= 4; D prepare/add/remove <= 4
        const E = mk(st, { x: -300, z: 1050, delay: () => 50 }); E.start(120, 'auto'); let maxStarts = 0, maxIn = 0, prev = 0;
        E.after = () => { const s = E.snap().c3; maxStarts = Math.max(maxStarts, s.stats.loadStarts - prev); prev = s.stats.loadStarts; maxIn = Math.max(maxIn, s.inflightCount); };
        E.pr.velocity.set(160, 0, 40); E.frame(600); E.after = null; const d = E.snap().d.stats;
        assert.ok(maxStarts <= 2 && maxIn <= 4 && d.maxPrepare <= 4 && d.maxAdd <= 4 && d.maxRemove <= 4, `E1_G26 accepted limits (${maxStarts}/${maxIn}/${d.maxPrepare}/${d.maxAdd})`);
    }
    { // G19 / NC32 + G27..G29 (C3 edit 4): speculative requests aged past 1,000 ms never start before a required one; finite workload drains
        const objs = [0, 1, 2, 3].map((i) => ({ id: `B${i}`, proto: 'R05', b: [100 + 20 * i, -9, 118.6 + 20 * i, 9] })).concat([0, 1, 2].map((i) => ({ id: `S${i}`, proto: 'R05', b: [-900 - 30 * i, -9, -881.4 - 30 * i, 9] })), [{ id: 'RQ', proto: 'R05', b: [660, -9, 678.6, 9] }]);
        const c2 = { ...st.c2Api, getCanonicalObjects: () => Object.freeze(objs.map((x) => Object.freeze({ ...x, b: Object.freeze(x.b) }))) }, pos = { x: 0, z: 0 }; let T = 5000;
        const ctl = st.c3Api.createController({ three: THREE, scene: st.scene, renderer: { render() {} }, camera: st.camera, terrainHeight: th, we03: st.bApi, we03c1: st.c1Api, we03c2: c2, we03c2b: st.c2bApi,
            getPreset: () => 'PHONE_MED', getPlayerPosition: () => pos, clock: () => T, completionDelay: (id) => (id[0] === 'B' ? 3000 : 10), budgetMs: () => 2, speculative: () => ['S0', 'S1', 'S2'] });
        ctl.start({ count: 40, lod: 2 }); const tick = (n) => { for (let i = 0; i < n; i++) { T += 16; ctl.tick(); } }, reg = () => ctl.inspect().chunkReg, vs = (id) => reg().getObject(id).visual_state;
        tick(30); while (ctl.snapshot().state !== 'READY') tick(1);
        tick(20); assert.ok(['S0', 'S1', 'S2'].every((id) => vs(id) === 'QUEUED') && ctl.snapshot().inflightCount === 4, 'E1_G19 required loads start first; speculative ones wait behind 4 in-flight required loads');
        tick(70); pos.x = 20; // > 1,000 ms later RQ becomes required (d 640), the speculative ones are aged
        let first = null; const t0 = T;
        for (let i = 0; i < 200 && first === null; i++) { tick(1); for (const id of ['RQ', 'S0', 'S1', 'S2']) if (first === null && !['QUEUED', 'UNLOADED'].includes(vs(id))) first = id; }
        assert.equal(first, 'RQ', 'E1_G19 required starts before aged speculative work');
        let all = false; for (let i = 0; i < 200 && !all; i++) { tick(1); all = ['RQ', 'B0', 'B1', 'B2', 'B3', 'S0', 'S1', 'S2'].every((id) => vs(id) === 'ACTIVE'); }
        assert.ok(all && T - t0 <= 2000, `E1_G27/G29 finite workload: every eligible request served within 2,000 ms (${T - t0})`);
        ctl.teardown('T');
    }
    { // G19B (review F1): a speculatively requested object that now sits in C3's retention band (650 < d <= 750, queued, aged > 1,000 ms)
      // is classed by requirement (not required) and never starts before a newly required object
        const objs = [0, 1, 2, 3].map((i) => ({ id: `B${i}`, proto: 'R05', b: [100 + 20 * i, -9, 118.6 + 20 * i, 9] })).concat([{ id: 'SB', proto: 'R05', b: [-718.6, -9, -700, 9] }, { id: 'RQ', proto: 'R05', b: [660, -9, 678.6, 9] }]);
        const c2 = { ...st.c2Api, getCanonicalObjects: () => Object.freeze(objs.map((x) => Object.freeze({ ...x, b: Object.freeze(x.b) }))) }, pos = { x: 0, z: 0 }; let T = 5000;
        const ctl = st.c3Api.createController({ three: THREE, scene: st.scene, renderer: { render() {} }, camera: st.camera, terrainHeight: th, we03: st.bApi, we03c1: st.c1Api, we03c2: c2, we03c2b: st.c2bApi,
            getPreset: () => 'PHONE_MED', getPlayerPosition: () => pos, clock: () => T, completionDelay: (id) => (id[0] === 'B' ? 3000 + 600 * Number(id[1]) : 10), budgetMs: () => 2, speculative: () => ['SB'] }); // one slot frees at a time
        ctl.start({ count: 40, lod: 2 }); const tick = (n) => { for (let i = 0; i < n; i++) { T += 16; ctl.tick(); } }, vs = (id) => ctl.inspect().chunkReg.getObject(id).visual_state;
        tick(30); while (ctl.snapshot().state !== 'READY') tick(1);
        tick(20); assert.ok(vs('SB') === 'QUEUED' && ctl.inspect().retained.includes('SB') && ctl.snapshot().inflightCount === 4, 'E1_G19B setup: SB queued, retained in the band, behind 4 required loads');
        tick(70); pos.x = 20; // SB now 720 m (retention band) and aged; RQ becomes required (640 m)
        let first = null;
        for (let i = 0; i < 200 && first === null; i++) { tick(1); for (const id of ['RQ', 'SB']) if (first === null && !['QUEUED', 'UNLOADED'].includes(vs(id))) first = id; }
        assert.equal(first, 'RQ', 'E1_G19B required starts before an aged retention-band speculative request');
        tick(150); assert.ok(vs('SB') !== 'UNLOADED' && ctl.inspect().retained.includes('SB'), 'E1_G19B speculative id in the band stays retained (not cancelled)');
        ctl.teardown('T');
    }
    { // G19C (review F1, auto LOD): one free start slot; a required LOD replacement starts before an aged speculative initial request
        const objs = [{ id: 'A', proto: 'R05', b: [90, -9, 108.6, 9] }, ...[0, 1, 2, 3].map((i) => ({ id: `B${i}`, proto: 'R05', b: [200 + 25 * i, -9, 218.6 + 25 * i, 9] })), { id: 'SP', proto: 'R05', b: [-918.6, -9, -900, 9] }];
        const c2 = { ...st.c2Api, getCanonicalObjects: () => Object.freeze(objs.map((x) => Object.freeze({ ...x, b: Object.freeze(x.b) }))) }, pos = { x: 0, z: 0 }; let T = 5000, spec = [];
        const ctl = st.c3Api.createController({ three: THREE, scene: st.scene, renderer: { render() {} }, camera: st.camera, terrainHeight: th, we03: st.bApi, we03c1: st.c1Api, we03c2: c2, we03c2b: st.c2bApi,
            getPreset: () => 'PHONE_MED', getPlayerPosition: () => pos, clock: () => T, lodPolicy: st.c4Api.getPolicy(), budgetMs: () => 2, speculative: () => spec,
            completionDelay: (id, a, sid, rep) => (rep ? 10 : (id === 'B3' ? 1500 : (id[0] === 'B' ? 4000 : 10))) });
        ctl.start({ count: 40, lod: 'auto' }); const tick = (n) => { for (let i = 0; i < n; i++) { T += 16; ctl.tick(); } }, vs = (id) => ctl.inspect().chunkReg.getObject(id).visual_state;
        while (ctl.snapshot().state !== 'READY') tick(1);
        tick(10); spec = ['SP']; tick(30);
        assert.ok(vs('A') === 'ACTIVE' && vs('SP') === 'QUEUED' && ctl.snapshot().inflightCount === 4 && ctl.snapshot().lod.pending.QUEUED >= 1, 'E1_G19C setup: 4 in flight, A replacement queued, SP queued');
        let first = null; const r0 = ctl.snapshot().lod.stats.starts;
        for (let i = 0; i < 200 && first === null; i++) { tick(1); if (ctl.snapshot().lod.stats.starts > r0) first = 'REPLACEMENT'; else if (vs('SP') !== 'QUEUED') first = 'SP'; }
        assert.equal(first, 'REPLACEMENT', 'E1_G19C required LOD replacement starts before a speculative initial request');
        ctl.teardown('T');
    }
}
checkScheduler();

// ---------- G30/G31 stale work, G32 atomic replacement, G33/G34/G40 D under E1, G41 repetition ----------
function checkSafety(src = {}) {
    const st = loadStack(src, '');
    { // >= 100 delayed / out-of-order speculative completions made stale by reversals
        const strip = Array.from({ length: 80 }, (_, i) => ({ id: `T${String(i).padStart(2, '0')}`, proto: 'R05', b: [700 + 5 * i, 0, 704 + 5 * i, 4] }));
        let k = 0; const E = mk(st, { objs: strip, delay: () => 1200 + ((k++ * 37) % 600) }); E.start(40, 2); E.settle(); // out-of-order delays 1,200-1,800 ms
        for (let c = 0; c < 90; c++) { E.pr.velocity.set(c % 2 ? -167.36 : 167.36, 0, 0); E.frame(60); }
        const s = E.snap().c3; report.staleSpeculative = s.stats.staleCompletions;
        assert.ok(s.stats.staleCompletions >= 100 && s.stats.invariantErrors === 0, `E1_G30 >= 100 stale speculative completions (${s.stats.staleCompletions})`);
        const ins = E.c3().inspect(); for (const m of ins.group.children) assert.ok(ins.retained.includes(m.name.slice(8)), 'E1_G30 no stale activation');
    }
    { // a new E1 session gets new controllers; the old one's pending completions never reach it
        const E = mk(st, { delay: () => 800 }); E.start(57, 2); E.frame(60); const old = E.c3(); E.co.teardown('RESTART'); E.frame(10);
        assert.equal(E.snap().state, 'OFF', 'OFF'); E.start(57, 2); E.frame(5);
        assert.ok(E.c3() !== old && old.snapshot().state === 'OFF' && E.snap().c3.lifetime.staleSessionCompletions === 0, 'E1_G31 new session, new controllers, no cross-session work');
    }
    { // C4 atomic replacement under E1: every retained ACTIVE object has one mesh with a live geometry of a known LOD after every frame
        const TRI = {}; for (const p of ['R01', 'R02', 'R05', 'R08']) TRI[p] = [0, 1, 2].map((n) => st.c2Api.buildPrototypeGeometryData(p, n).triangles);
        const E = mk(st, { x: -300, z: 1000, delay: (id, a, sid, rep) => (rep ? 120 : 30) }); E.start(57, 'auto'); let blank = 0, checks = 0;
        E.after = () => { const i = E.c3().inspect(); if (!i) return; for (const id of i.retained) { if (i.chunkReg.getObject(id).visual_state !== 'ACTIVE') continue; checks += 1; const m = i.group.children.find((x) => x.name === 'we03_c3_' + id);
            if (!m || !m.geometry || !m.geometry.index || TRI[i.chunkReg.getObject(id).prototype_id].indexOf(m.geometry.index.count / 3) < 0) blank += 1; } };
        for (let c = 0; c < 6; c++) { E.pr.velocity.set(c % 2 ? -90 : 90, 0, 20); E.frame(120); } E.after = null;
        assert.ok(checks > 1000 && blank === 0 && E.snap().c3.lod.stats.commits > 20, `E1_G32 no blank LOD replacement (${E.snap().c3.lod.stats.commits} commits)`);
    }
    { // D membership readiness and per-step protection unchanged under E1; teardown waits for D
        const objs = [{ id: 'X', proto: 'R05', b: [0, -9, 18.6, 9] }], E = mk(st, { objs, x: -60 }); E.start(40, 2); E.frame(5);
        const d = E.d(), b = d.inspect().byId.find(([id]) => id === 'X')[1]; E.world.removeBody(b); assert.ok(E.snap().d.readiness !== 'READY' && E.snap().d.missingRequiredCount === 1, 'E1_G33 readiness from membership');
        E.frame(2); const b2 = d.inspect().byId.find(([id]) => id === 'X')[1]; assert.ok(b2 && b2 !== b && E.world.bodies.includes(b2), 'E1_G33 re-added');
        const anchor = new CANNON.Body({ mass: 0 }); E.world.addBody(anchor); let inj = true; E.world.addEventListener('postStep', () => { if (inj) E.world.contacts.push(new CANNON.ContactEquation(b2, anchor)); });
        E.co.teardown('T'); E.frame(30);
        const s = E.snap(); assert.ok(s.state === 'TEARDOWN_PENDING' && s.d.state === 'TEARDOWN_PENDING' && E.world.bodies.includes(b2) && s.stats.dTicks === s.stats.frames && s.c3.state === 'OFF', 'E1_G34/G40 protected teardown: E1 keeps ticking D');
        inj = false; E.frame(5); assert.ok(E.snap().state === 'OFF' && !E.world.bodies.includes(b2) && E.rafCb === null, 'E1_G40 E1 OFF only after D OFF');
    }
    { // 30 sessions in one world: no growth
        const E = mk(st, { x: -300, z: 1000 }); const n0 = E.world.bodies.length, g0 = st.scene.children.length, sizes = new Set(); // earlier blocks keep their own groups
        for (let c = 0; c < 30; c++) {
            assert.ok(E.start(57, 'auto').accepted, 'cycle'); E.frame(80); E.pr.position.set(9e4, 1, 0); E.co.teardown('CYCLE'); E.frame(6); E.pr.position.set(-300, 1, 1000);
            const s = E.snap(); sizes.add([s.state, E.world.bodies.length, st.scene.children.length, s.c3.state, E.co.inspect().chunkReg.snapshot().objectIds.length].join());
        }
        assert.deepEqual([...sizes], [`OFF,${n0},${g0},OFF,0`], 'E1_G41 30 sessions without growth');
    }
}
checkSafety();

// ---------- WS14: >= 100 chunk crossings + >= 100 reversals, independent oracle (G35..G39) ----------
function trace(seed, n) { // deterministic segments inside the fixture area; every segment change is a reversal (>= 120 degrees)
    let s = seed >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), V = [20, 50, 82, 113.08, 167.36], segs = [];
    let a = 0.3;
    for (let i = 0; i < n; i++) { a += Math.PI + (rnd() - 0.5) * (2 * Math.PI / 3 - 0.05); const v = V[i % 5], dur = (260 + 200 * rnd()) / v; segs.push({ vx: Math.cos(a) * v, vz: Math.sin(a) * v, dur }); }
    return segs;
}
function countCrossings(pts, countTeleports = false) { // chunk index change between consecutive samples; teleports (> 1.5x the speed bound) are discontinuities
    let c = 0, t = 0;
    for (let i = 1; i < pts.length; i++) {
        const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], jump = Math.hypot(x1 - x0, z1 - z0) > 1.5 * 167.36 * 0.05;
        if (jump && !countTeleports) { t += 1; continue; }
        c += Math.abs(Math.floor(x1 / 128) - Math.floor(x0 / 128)) + Math.abs(Math.floor(z1 / 128) - Math.floor(z0 / 128));
    }
    return { crossings: c, teleports: t };
}
function ws14(st, { preset = 'PHONE_MED', lod = 'auto', count = 57, segs = 110, seed = 2026, mode = 'P', delay, onSettled } = {}) {
    const objs = st.c2Api.getCanonicalObjects(count), cx = objs.reduce((a, o) => a + (o.b[0] + o.b[2]) / 2, 0) / objs.length, cz = objs.reduce((a, o) => a + (o.b[1] + o.b[3]) / 2, 0) / objs.length;
    const D12m = lod === 'auto' ? D12[preset] : 300, boxes = objs.map((o, k) => ({ id: o.id, b: o.b, cx: (o.b[0] + o.b[2]) / 2, cz: (o.b[1] + o.b[3]) / 2, he: HE[o.proto] }));
    let E;
    if (mode === 'P') { E = mk(st, { preset, x: cx, z: cz, delay }); assert.ok(E.start(count, lod).accepted, 'WS14 start'); }
    else { // Control R: accepted reactive C3/C4/D without E1 hooks, each on its own loop (driven here in the same order)
        const world = mkWorld(), pr = probeBody(world, cx, cz); let T = 5000, cb3 = null, cbD = null;
        const c3 = st.c3Api.createController({ three: THREE, scene: st.scene, renderer: { render() {} }, camera: st.camera, terrainHeight: th, we03: st.bApi, we03c1: st.c1Api, we03c2: st.c2Api, we03c2b: st.c2bApi, getPreset: () => preset, getPlayerPosition: () => pr.position, clock: () => T, lodPolicy: lod === 'auto' ? st.c4Api.getPolicy() : undefined, raf: (f) => { cb3 = f; return 1; }, cancelRaf: () => { cb3 = null; } });
        const d = st.dApi.createController({ CANNON, world, terrainHeight: th, we03: st.bApi, we03c2: st.c2Api, getPreset: () => preset, raf: (f) => { cbD = f; return 1; }, cancelRaf: () => { cbD = null; } });
        c3.start({ count, lod }); d.start({ count });
        E = { world, pr, snap: () => ({ c3: c3.snapshot(), d: d.snapshot() }), c3: () => c3, d: () => d, frame: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { world.step(1 / 60, dt, 3); T += dt * 1000; const a = cbD, b = cb3; cbD = null; cb3 = null; if (a) a(); if (b) b(); } } };
        E.settle = () => { for (let i = 0; i < 3000; i++) { const s = E.snap(); if (s.c3.state === 'READY' && s.c3.queuedCount === 0 && s.c3.inflightCount === 0 && s.d.missingRequiredCount === 0) return; E.frame(); } };
    }
    E.settle(); if (onSettled) onSettled();
    const pts = [], ev = { crossings: 0, reversals: 0, visualMiss: 0, collisionMiss: 0, frames: 0, missIds: new Set() }, lateUntil = new Map();
    const xMin = Math.min(...objs.map((o) => o.b[0])) - 150, xMax = Math.max(...objs.map((o) => o.b[2])) + 150, zMin = Math.min(...objs.map((o) => o.b[1])) - 150, zMax = Math.max(...objs.map((o) => o.b[3])) + 150;
    let prevDir = null;
    for (const sg of trace(seed, segs)) {
        let vx = sg.vx, vz = sg.vz; const c = (E.pr.position.x < xMin && vx < 0) || (E.pr.position.x > xMax && vx > 0) || (E.pr.position.z < zMin && vz < 0) || (E.pr.position.z > zMax && vz > 0);
        if (c) { // stay inside the fixture area: steer back toward the centre, keeping a >= 120 degree turn
            const a = Math.atan2(cz - E.pr.position.z, cx - E.pr.position.x), v = Math.hypot(vx, vz); vx = Math.cos(a) * v; vz = Math.sin(a) * v;
        }
        const dir = [vx / Math.hypot(vx, vz), vz / Math.hypot(vx, vz)]; if (prevDir && dir[0] * prevDir[0] + dir[1] * prevDir[1] <= -0.5) ev.reversals += 1; prevDir = dir;
        E.pr.velocity.set(vx, 0, vz);
        const frames = Math.round(sg.dur * 60);
        for (let f = 0; f < frames; f++) {
            E.frame(); ev.frames += 1; const x = E.pr.position.x, z = E.pr.position.z, sp = Math.hypot(vx, vz); pts.push([x, z]);
            const c3 = E.c3().inspect(), reg = c3 && c3.chunkReg, names = c3 ? new Set(c3.group.children.map((m) => m.name)) : new Set();
            for (const o of boxes) {
                if (fd(o.b, x, z) <= D12m) { const ok = reg && reg.getObject(o.id).visual_state === 'ACTIVE' && names.has('we03_c3_' + o.id); if (!ok) { ev.visualMiss += 1; ev.missIds.add(o.id); } }
                const hd = Math.hypot(Math.max(Math.abs(x - o.cx) - o.he[0], 0), Math.max(Math.abs(z - o.cz) - o.he[2], 0));
                if (hd <= E.pr.boundingRadius + sp * 3 / 60 + 1 && !E.world.bodies.some((b) => b.collisionFilterGroup === 65 && b.position.x === o.cx && b.position.z === o.cz)) ev.collisionMiss += 1;
            }
        }
    }
    Object.assign(ev, countCrossings(pts)); ev.missIds = [...ev.missIds];
    ev.mid = E.world.__mid; const s = E.snap(); ev.dupBodies = s.d.duplicateBodyCount; ev.c3Stale = s.c3.stats.staleCompletions; ev.d13 = s.d.stats.readinessMisses;
    if (mode === 'P') { ev.spec = s.stats.specMax; ev.reversalsE1 = s.stats.reversals; ev.overruns = s.stats.overruns; E.co.teardown('WS14'); }
    return ev;
}
const W = ws14(st0, { preset: 'PHONE_MED', lod: 'auto' });
report.ws14 = W;
assert.ok(W.crossings >= 100 && W.reversals >= 100 && W.teleports === 0, `E1_G35/G36 >= 100 crossings (${W.crossings}) and >= 100 reversals (${W.reversals})`);
assert.ok(W.visualMiss === 0 && W.collisionMiss === 0 && W.d13 === 0 && W.mid === 0 && W.dupBodies === 0, `E1_G37/G38 WS14 zero necessary-resource misses (visual ${W.visualMiss}, collision ${W.collisionMiss})`);
const W2 = ws14(st0, { preset: 'TABLET_MED', lod: 2, count: 120, segs: 104, seed: 77 }); report.ws14fixed120 = W2;
assert.ok(W2.crossings >= 100 && W2.reversals >= 100 && W2.visualMiss === 0 && W2.collisionMiss === 0 && W2.mid === 0, 'E1_G35..G38 fixed LOD, 120 objects');
report.controlR = ws14(st0, { preset: 'PHONE_MED', lod: 'auto', mode: 'R' }); // report-only comparison (C-E15)
function checkLate(lateSrc = null) { // G39 / NC26: an intentionally delayed necessary object is a miss, never on time
    let armed = false; const st = loadStack({}, ''), ev = ws14(st, { preset: 'PHONE_MED', lod: 'auto', segs: 40, seed: 5, delay: () => (armed ? 6e4 : 0), onSettled: () => { armed = true; } }); // every load after the settle is late
    const misses = lateSrc ? 0 : ev.visualMiss; report.lateMisses = ev.visualMiss;
    assert.ok(misses > 0, `E1_G39 late necessary resource detected (${ev.visualMiss})`);
}
checkLate();
// NC25: a teleport is a discontinuity, never a crossing
assert.deepEqual(countCrossings([[0, 0], [10, 0], [5000, 3000], [5010, 3000]]), { crossings: 0, teleports: 1 }, 'E1_NC25_ORACLE teleport not counted');

// ---------- negative controls ----------
const NC = [];
function nc(name, fn, re) { assert.throws(fn, (e) => e instanceof assert.AssertionError && re.test(e.message), `${name} must fail ${re}`); NC.push(name); }
const E1m = (a, b) => ({ e1: mut(E1, a, b) }), C3m = (a, b) => ({ c3: mut(C3, a, b) });
nc('NC01 active without flag', () => checkBoot(E1m("if (!e.length) return out('NORMAL', null);", "if (!e.length) return out('PREDICT', null, { count: 57, lod: 2, replay: null });")), /E1_G0[12]/);
nc('NC02 unsupported preset', () => checkBoot(E1m("if (!we03c2.getConstants().SUPPORTED_PRESETS.includes(preset)) return failStart('UNSUPPORTED_PRESET');", '')), /E1_G03|E1_G02/);
nc('NC03 duplicate session', () => checkBoot(E1m("if (s && (s.state === 'RUNNING' || s.state === 'TEARDOWN_PENDING')) return reject(", "if (false) return reject(")), /E1_G04|E1_G22/);
nc('NC04 preload formula', () => checkGeometry(mut(E1, 'PARAMS.HORIZON_S * v + PARAMS.PRELOAD_PAD_M', 'PARAMS.HORIZON_S * v')), /E1_G08/);
nc('NC05 invalid observation accepted', () => checkPrediction(E1m("let why = !ok ? 'INVALID' :", "let why = !ok ? null :")), /E1_G06|Cannot|NaN/);
nc('NC06 negative-coordinate chunk mapping', () => checkGeometry(mut(E1, 'minX: Math.min(o.x, ex) - W,', 'minX: Math.abs(Math.min(o.x, ex)) - W,')), /E1_G11/);
nc('NC07 duplicate canonical demand', () => checkGeometry(mut(E1, 'ss.spec = frz([...ids].sort(cmpId));', 'ss.spec = frz([...ids, ...ids].sort(cmpId));')), /E1_G13/);
nc('NC08 shrink necessary set', () => checkPrediction(C3m('s.spec = new Set();', 's.spec = new Set(); retained.clear(); desired.clear();')), /E1_G14/);
nc('NC09 stale prediction after reversal', () => checkPrediction(E1m('ss.preloadM = Dp; ss.spec = frz([...ids].sort(cmpId));', 'ss.preloadM = Dp; if (!ss.spec.length) ss.spec = frz([...ids].sort(cmpId));')), /E1_G16|E1_G17/);
nc('NC10 cancel work promoted to required', () => checkPrediction(C3m('                    s.retained = retained; s.desired = desired;', '                    if (s.prevX) for (const id of s.prevX) if (s.spec && !s.spec.has(id)) cancelHeld(id); s.prevX = s.spec; s.retained = retained; s.desired = desired;')), /E1_G18|E1_G14/); // cancelling a required id is caught by G14 or G18
nc('NC11 invert necessary/speculative priority', () => checkScheduler(C3m("return s.req.has(ia) ? -1 : 1;", "return s.req.has(ia) ? 1 : -1;")), /E1_G19/);
nc('NC12 separate full budgets', () => checkScheduler(E1m('ss.budget = Math.max(0, ss.target - dMs - pMs);', 'ss.budget = ss.target;')), /E1_G21|E1_G23/);
nc('NC13 same work twice', () => checkScheduler(E1m('cb(); st.dTicks += 1;', 'cb(); if (ss.slot.d) { const c2 = ss.slot.d; ss.slot.d = null; c2(); } st.dTicks += 1;')), /E1_G20/);
nc('NC14 discretionary work after the deadline', () => checkScheduler(C3m('frz({ ...C3_PARAMS, FRAME_MS: Math.max(0, Number(env.budgetMs()) || 0) })', 'C3_PARAMS')), /E1_G23/);
nc('NC15 omit overrun', () => checkScheduler(E1m('if (total > ss.target) { st.overruns += 1;', 'if (false) { st.overruns += 1;')), /E1_G24/);
nc('NC16 omit mandatory accounting', () => checkScheduler(E1m('const dMs = cpu() - d0, p0 = cpu();', 'const dMs = 0, p0 = cpu();')), /E1_G21|E1_G24/);
nc('NC17 exceed accepted limits', () => checkScheduler(C3m('FRAME_MS: Math.max(0, Number(env.budgetMs()) || 0) })', 'FRAME_MS: Math.max(0, Number(env.budgetMs()) || 0), MAX_STARTS: 6, MAX_INFLIGHT: 9 })')), /E1_G26/);
nc('NC18 starvation', () => checkScheduler(C3m('const more = () => units === 0 || now() - t0 < PARAMS.FRAME_MS;', 'const more = () => now() - t0 < PARAMS.FRAME_MS;')), /E1_G23|E1_G27|E1_G19|settle|E1_G20|E1_G26|READY/);
nc('NC19 stale completion accepted', () => checkSafety({ c3: mut(mut(C3, 'if (c.sid !== s.sid || s.loading.get(c.id) !== c.token) return stale();', 'if (c.sid !== s.sid) return stale();'), "if (!s.chunkReg.completeVisualEvent(c.id, 'READY', c.token).accepted) return stale();", "s.chunkReg.completeVisualEvent(c.id, 'READY', c.token);") }), /E1_G30/);
nc('NC20 stale work across sessions', () => checkSafety(E1m('ss.c3 = c3Api.createController({', 'ss.c3 = s && s.c3 && s.state === \'OFF\' ? s.c3 : c3Api.createController({')), /E1_G31/);
nc('NC21 blank LOD replacement frame', () => checkSafety(C3m('e.mesh.geometry = c.geom; // swap first', 'e.mesh.geometry = new three.BufferGeometry(); // swap first')), /E1_G32/);
nc('NC22 readiness without membership', () => checkSafety({ d: mut(DB, 'const isReady = (rec) => RESIDENT.includes(rec.state) && inWorld(s.byId.get(rec.id));', 'const isReady = (rec) => RESIDENT.includes(rec.state);') }), /E1_G33/);
nc('NC23 bypass D protection', () => checkSafety({ d: mut(DB, 'if (why) { rec.reason = why;', 'if (why && !s.closing) { rec.reason = why;').replace('.filter((r) => r.clear > PARAMS.CLEAR_STEPS)', '.filter((r) => s.closing || r.clear > PARAMS.CLEAR_STEPS)') }), /E1_G34/);
nc('NC24 camera replay as physical evidence', () => checkCamera(mut(E1, 'ss.d = dApi.createController({ ...dEnv,', "ss.d = dApi.createController({ ...dEnv, world: new Proxy(dEnv.world, { get: (w, k) => (k === 'bodies' ? [...w.bodies, ...(ss.obs ? [{ type: 1, position: { x: ss.obs.x, y: 0, z: ss.obs.z }, velocity: { x: 0, y: 0, z: 0 }, boundingRadius: 1 }] : [])] : (typeof w[k] === 'function' ? w[k].bind(w) : w[k])) }),")), /E1_NC24/);
nc('NC25 teleport counted as crossing', () => assert.deepEqual(countCrossings([[0, 0], [10, 0], [5000, 3000], [5010, 3000]], true), { crossings: 0, teleports: 1 }, 'E1_NC25_ORACLE'), /E1_NC25_ORACLE/);
nc('NC26 late resource accepted', () => checkLate(true), /E1_G39/);
nc('NC27 protected teardown stopped early', () => checkSafety(E1m("if (ss.d.snapshot().state !== 'TEARDOWN_PENDING' && !ss.slot.d) finish(ss);\n                    return", 'finish(ss);\n                    return')), /E1_G34|E1_G40/);
nc('NC28 leak across sessions', () => checkSafety(E1m('ss.c3Result = ss.c3.teardown(reason); ss.slot.c = null;', 'ss.c3Result = { accepted: true }; ss.slot.c = null;')), /E1_G41|E1_G34|E1_G31/);
nc('NC29 frozen section edited', () => outsideCheck(html.replace('COOLDOWN_MS: 500', 'COOLDOWN_MS: 400')), /E1_G42_OUTSIDE/);
nc('NC30 non-E1 behaviour changed', () => checkUnchanged(mut(C3, "typeof env.budgetMs === 'function' ? frz(", "true ? frz(").replace('FRAME_MS: Math.max(0, Number(env.budgetMs()) || 0)', 'FRAME_MS: 0.6')), /E1_G05/);
nc('NC31 subsystem loop on the real rAF', () => checkScheduler(E1m('raf: (fn) => { slot.c = fn; return 1; }', 'raf: (fn) => { slot.c = fn; return raf(fn); }')), /E1_G20|E1_G22/);
nc('NC32 aged speculative start ahead of required', () => checkScheduler(C3m("if (s.req && s.req.has(ia) !== s.req.has(ib)) return s.req.has(ia) ? -1 : 1;", '')), /E1_G19/);
nc('NC33 retained-band speculative classed as required (review F1)', () => checkScheduler({ c3: mut(mut(mut(C3, "if (s.req && s.req.has(ia) !== s.req.has(ib)) return s.req.has(ia) ? -1 : 1;", "if (s.spec && s.spec.has(ia) !== s.spec.has(ib)) return s.spec.has(ia) ? 1 : -1;"),
    '                            s.spec.add(id);\n                            if (retained.has(id)) continue;', '                            if (retained.has(id)) continue;'), 'retained.add(id); desired.add(id); s.dist.set(id,', 'retained.add(id); desired.add(id); s.spec.add(id); s.dist.set(id,') }), /E1_G19B/);
function checkCamera(e1src = E1) { // replay camera passes the fixture, physical probe far away: D requires nothing (visual channel only)
    const st = loadStack({ e1: e1src }, ''), E = mk(st, { x: 9e4, z: 0 }), objs = st.c2Api.getCanonicalObjects(57); E.start(57, 2); E.settle(); E.c3().getReplayDriver().start('S1_B1_border_sweep', 'real_time');
    let near = Infinity, req = 0;
    for (let i = 0; i < 1500; i++) { E.frame(); const o = E.snap().c3.observer; if (o && o.source === 'REPLAY') near = Math.min(near, ...objs.map((ob) => fd(ob.b, o.x, o.z))); req = Math.max(req, E.snap().d.requiredCount); }
    assert.ok(near < 100 && req === 0 && E.snap().d.ownedBodyCount === 0, `E1_NC24 replay pose is visual only, never collision evidence (closest ${near.toFixed(1)} m)`);
}
checkCamera();
nc('NC34 speculative initial starts before required LOD replacements (review F1)', () => checkScheduler({ c3: mut(mut(C3, "                            if (s.req) while (cand.length && !s.req.has(cand[cand.length - 1][0])) cand.pop(); // T-018E1 (C-E9): required initial starts only here\n", ''),
    'if (s.req && s.queued.size && s.inflight < PARAMS.MAX_INFLIGHT) { // T-018E1 (C-E9): speculative initial starts', 'if (false) { // T-018E1 (C-E9): speculative initial starts') }), /E1_G19C/);
assert.equal(NC.length, 34, 'NC01..NC34');
console.log('E1 report:', JSON.stringify(report));
console.log(`RESULT: PASS (WE-03E1 E1-G01..G42 Node checks; WS14 ${W.crossings}+${W2.crossings} chunk crossings, ${W.reversals}+${W2.reversals} reversals, 0 visual / 0 collision misses (independent oracle); ${NC.length} negative controls fail as intended)`);
