// WE-03C3 (T-018C3) visual lifecycle checks: C3-G01..G28, WS05 (>=100 stale completions), WS11/G20 (100 load/unload cycles), NC01-NC27.
// Real three.js r160 objects (no WebGL); accepted B/C1/C2a/C2b sections run unchanged next to the C3 section; injected clock and completion delays.
import { fwdA2ab } from './t020a2ab_lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { html, root, THREE } from './traffic_harness.mjs';

const BASE = 'eaa9be4af4bda2f74ffc108abd1c91a4e2ec7c50';
const C2B_END = '        // === WE03C2B-REPLAY END ===', BEGIN = '        // === WE03C3-VISUAL-LIFECYCLE BEGIN ===', END = '        // === WE03C3-VISUAL-LIFECYCLE END ===';
const sec = (src, name) => { const b = src.indexOf(`        // === ${name} BEGIN ===`), e = src.indexOf(`        // === ${name} END ===`, b); assert.ok(b >= 0 && e > b, `${name} present`); return src.slice(b, e); };
const [bBlock, c1Block, c2Block, c2bBlock] = ['WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY'].map((n) => sec(html, n));
const block = sec(html, 'WE03C3-VISUAL-LIFECYCLE');
const plan = JSON.parse(execFileSync('git', ['show', BASE + ':specs/we03/fixture_plan.json'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
const th = (x, z) => (x < -700 && z < -850 ? 3.84 : 0.25 + (x + z) * 1e-4);
const DISPOSED = new WeakSet();
for (const C of [THREE.BufferGeometry, THREE.Material, THREE.Texture]) { const d = C.prototype.dispose; C.prototype.dispose = function trackedDispose() { DISPOSED.add(this); return d.call(this); }; }
const gKey = (p, lod) => `GEOMETRY:we03c3/${p}-mesh@1#lod${lod}`, matKey = (p) => `MATERIAL:we03c3/${p}-mat@1`;
const oracleDist = (b, x, z) => { const dx = Math.max(b[0] - x, 0, x - b[2]), dz = Math.max(b[1] - z, 0, z - b[3]); return Math.sqrt(dx * dx + dz * dz); };

function loadStack(c3Src = block, search = '') {
    let rafCalls = 0, nextRaf = 1, lsWrites = 0, playerWrites = 0, perfT = 1000;
    const rafMap = new Map(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 1800);
    const origRender = function origRenderFn() { return 'OK'; }, renderer = { render: origRender };
    const playerRaw = { x: 30, y: 0, z: 40 }, player = new Proxy(playerRaw, { set(o, k, v) { playerWrites += 1; o[k] = v; return true; } });
    const win = { __VH: { THREE, scene, camera, renderer, __th: th, STATE: { quality: 'LOW' }, getActivePosition: () => player, physicsWorld: { bodies: [] } } };
    const raf = (fn) => { rafCalls += 1; const id = nextRaf++; rafMap.set(id, fn); return id; }, cancelRaf = (id) => rafMap.delete(id);
    const ls = { setItem() { lsWrites += 1; }, getItem() { return null; }, removeItem() { lsWrites += 1; } };
    const api = new Function('window', 'location', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'PROFILE', 'performance',
        `'use strict';\n${bBlock}\n${c1Block}\n${c2Block}\n${c2bBlock}\n${c3Src}\nreturn { bApi: WE03B_API, c1Api: WE03C1_API, c2Api: WE03C2_API, c2bApi: WE03C2B_API, c3Api: WE03C3_API };`)(
        win, { search }, raf, cancelRaf, ls, 'PHONE', { now: () => perfT });
    const pump = (n, dt = 16) => { for (let i = 0; i < n; i++) { perfT += dt; const fns = [...rafMap.values()]; rafMap.clear(); for (const f of fns) f(perfT); } };
    return { ...api, win, scene, camera, renderer, origRender, rafMap, pump, player, getRafCalls: () => rafCalls, getLsWrites: () => lsWrites, getPlayerWrites: () => playerWrites };
}

// B spy: logs every lifecycle call C3 makes (tick number, edge, token, result) without changing B.
function spyB(bApi, E) {
    return { ...bApi, createChunkRegistry: (o) => {
        const r = bApi.createChunkRegistry(o), wrap = (fn) => (...a) => { const prev = r.getObject(a[0]), res = r[fn](...a); if (E.cost && fn === 'completeVisualEvent' && a[1] === 'READY') E.T += E.cost(a[0]); E.log.push({ tick: E.tickNo, T: E.T, fn, id: a[0], from: prev && prev.visual_state, to: fn === 'requestVisualLoad' ? 'QUEUED' : a[1], token: a[2], res }); return res; };
        return { ...r, requestVisualLoad: wrap('requestVisualLoad'), transitionVisualState: wrap('transitionVisualState'), completeVisualEvent: wrap('completeVisualEvent') };
    } };
}
// C1 spy: records cache policies and can inject acquisition failures.
function spyC1(c1Api, E) {
    return { ...c1Api, createAssetRegistry: (o) => {
        const r = c1Api.createAssetRegistry(o);
        return { ...r, acquire: (a) => { E.policies.add(a.cachePolicy); const f = E.failAcquire && E.failAcquire(a); if (f) { const e = new Error('injected'); e.code = typeof f === 'string' ? f : 'CREATION_FAILED'; throw e; } return r.acquire(a); } };
    } };
}
function fakeFixture(c2Api, objs) { return { ...c2Api, getCanonicalObjects: () => Object.freeze(objs.map((o) => Object.freeze({ ...o, b: Object.freeze(o.b) }))) }; }

function makeEnv(st, opts = {}) {
    const E = { T: 5000, step: 0, tickNo: 0, pos: { x: 0, z: 0 }, preset: 'PHONE_LOW', delay: opts.delay || (() => 0), log: [], policies: new Set(), failAcquire: null, check: opts.check !== false, maxActive: 0, playerWrites: 0 };
    E.ctl = st.c3Api.createController({
        three: opts.three || THREE, scene: st.scene, renderer: st.renderer, camera: st.camera, terrainHeight: th,
        we03: spyB(st.bApi, E), we03c1: spyC1(st.c1Api, E), we03c2: opts.c2 || st.c2Api, we03c2b: st.c2bApi,
        getPreset: () => E.preset, getPlayerPosition: () => new Proxy(E.pos, { set(o, k, v) { E.playerWrites += 1; o[k] = v; return true; } }), clock: opts.clock ? opts.clock(E) : () => (E.T += E.step), completionDelay: (id, a, sid) => E.delay(id, a, sid),
    });
    E.tick = (n = 1, dt = 16) => { for (let i = 0; i < n; i++) { E.T += dt; E.tickNo += 1; E.ctl.tick(); if (E.check) invariants(E); } };
    E.start = (count = 40, lod = 2, replay = null) => { const r = E.ctl.start({ count, lod, replay }); assert.equal(r.accepted, true, 'C3_START'); let k = 0; while (E.ctl.snapshot().state === 'PREPARING' && k++ < 400) E.tick(); assert.equal(E.ctl.snapshot().state, 'READY', 'C3_READY'); return r; };
    E.until = (pred, max = 3000, dt = 16) => { for (let i = 0; i < max; i++) { const sn = E.ctl.snapshot(); if (sn.state !== 'READY') assert.fail(`C3_G27_SESSION_FAILED ${sn.lastError}`); if (pred(sn)) return i; E.tick(1, dt); } assert.fail('C3_SETTLE timeout'); };
    return E;
}
function invariants(E) {
    const sn = E.ctl.snapshot(), i = E.ctl.inspect();
    if (sn.state !== 'READY' || !i) return;
    const names = i.group.children.map((m) => m.name);
    assert.equal(new Set(names).size, names.length, 'C3_G11_UNIQUE_MESH');
    assert.equal(names.length, sn.byState.ACTIVE, 'C3_G11_MESH_EQ_ACTIVE');
    E.maxActive = Math.max(E.maxActive, names.length);
    for (const m of i.group.children) {
        assert.ok(m.geometry && m.material && !DISPOSED.has(m.geometry) && !DISPOSED.has(m.material) && !DISPOSED.has(m.material.map) && !DISPOSED.has(m.material.aoMap), 'C3_G12_NO_DISPOSED_IN_USE');
        const id = m.name.slice(8), rec = i.chunkReg.getObject(id);
        assert.ok(rec && rec.visual_state === 'ACTIVE' && i.liveTokens.get(id) === rec.generation_token, 'C3_G06_TOKEN_MATCH');
    }
    for (const [id, tok] of i.liveTokens) { const rec = i.chunkReg.getObject(id); assert.ok((rec.visual_state === 'READY' || rec.visual_state === 'ACTIVE') && rec.generation_token === tok, 'C3_G06_TOKEN_MATCH'); }
    if (sn.inflightCount === 0) { // reference-count oracle at quiescence: one geometry + one material handle per READY/ACTIVE object, plus the session material
        const held = {};
        for (const id of i.chunkReg.snapshot().objectIds) { const r = i.chunkReg.getObject(id); if (r.visual_state === 'READY' || r.visual_state === 'ACTIVE') held[r.prototype_id] = (held[r.prototype_id] || 0) + 1; }
        for (const p of ['R01', 'R02', 'R05', 'R08']) {
            const g = i.assetReg.getRecordInfo(gKey(p, E.ctl.snapshot().fixedLod)), m = i.assetReg.getRecordInfo(matKey(p));
            assert.equal(g && g.lifecycle_state === 'LIVE' ? g.external_ref_count : 0, held[p] || 0, 'C3_G07_REFCOUNT');
            if (m) assert.equal(m.external_ref_count, 1 + (held[p] || 0), 'C3_G07_REFCOUNT');
        }
    }
    assert.equal(sn.stats.invariantErrors, 0, 'C3_G05_NO_INVARIANT_ERROR');
    assert.ok(i.chunkReg.snapshot().invalidTransitionRejected === 0 && i.chunkReg.snapshot().staleCompletionRejected === 0, 'C3_G05_B_CONTRACT');
}
const perTick = (E, pred) => { const m = new Map(); for (const l of E.log) if (pred(l)) m.set(l.tick, (m.get(l.tick) || 0) + 1); return Math.max(0, ...m.values()); };

// ---------- static, BASE pin, normal mode ----------
function outsideCheck(h = html) {
    assert.equal(h.split(BEGIN).length - 1, 1, 'C3_NC24_OUTSIDE BEGIN once');
    assert.equal(h.split(END).length - 1, 1, 'C3_NC24_OUTSIDE END once');
    assert.equal(h.indexOf(BEGIN), h.indexOf(C2B_END) + C2B_END.length + 1, 'C3_NC24_OUTSIDE section directly after C2b END');
    const before = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 })), AUTHORIZED = ['WE03C4-LOD-CONTROLLER', 'WE03D-COLLISION-LIFECYCLE', 'WE03E1-PREDICTIVE-SCHEDULER', 'WE03E2-DESTINATION-READINESS', 'T022-SITE-A-V2', 'T023-CITY-INSTALL', 'T032-WORLD2-INSTALL'] /* T-023 (D-282) */ /* T-022 (D-274) */; // later registered section (Claude, D-095)
    const strip = (t, name) => { const re = new RegExp('^[^\\n]*' + name + ' BEGIN[^\\n]*\\n[\\s\\S]*?^[^\\n]*' + name + ' END[^\\n]*\\n', 'gm'); assert.ok((t.match(re) || []).length <= 1, name + ' at most once'); return t.replace(re, ''); };
    const outsideWith = (t, auth) => auth.reduce(strip, strip(t, 'WE03C3-VISUAL-LIFECYCLE'));
    assert.equal(outsideWith(h, AUTHORIZED), before, 'C3_NC24_OUTSIDE only WE03C3-VISUAL-LIFECYCLE may differ from BASE');
    {   // five self-controls (pattern of we03_c2b_replay_check.mjs)
        const clean = outsideWith(h, AUTHORIZED), anchor = '    </script>\n', pair = '        // === WE03C4-X BEGIN ===\n        const x = 1;\n        // === WE03C4-X END ===\n';
        assert.equal(outsideWith(clean.replace(anchor, pair + anchor), ['WE03C4-X']), before, 'authorized section tolerated');
        assert.notEqual(outsideWith('// stray\n' + clean, AUTHORIZED), before, 'stray edit caught');
        assert.notEqual(outsideWith(clean.replace(anchor, pair + '        const s = 1;\n' + anchor), ['WE03C4-X']), before, 'adjacent stray caught');
        assert.throws(() => outsideWith(clean.replace(anchor, pair + pair + anchor), ['WE03C4-X']), /at most once/, 'duplicate rejected');
        assert.notEqual(outsideWith(clean.replace(anchor, '        // === WE03C4-X BEGIN ===\n        const x = 1;\n' + anchor), ['WE03C4-X']), before, 'unterminated BEGIN caught');
    }
    const IMPL = 'd59ec80dec75890747fd98e24bbf40e04d95d088'; // T-018C3 merge commit (#189); later PRs (release, docs, C4+) may change other files (D-093)
    const changed = execFileSync('git', ['diff', '--name-only', BASE, IMPL], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
    assert.ok(changed.every((f) => ['index.html', 'tools/test/we03_c3_visual_lifecycle_check.mjs', 'tools/test/we03_c3_browser_check.py'].includes(f)), `C3_G28_FILE_ALLOWLIST ${changed}`);
}
function checkStaticAndNormal(src = block) {
    const banned = /\b(setInterval|setTimeout|fetch|localStorage|sessionStorage|Math\.random|Date\.now|addEventListener|visibilitychange|CANNON|physicsWorld|addBody|addShape|teleportTo)\b/.exec(src);
    assert.equal(banned, null, `C3_G25_NO_BANNED_TOKEN: ${banned && banned[0]}`);
    const st = loadStack(src, '');
    const api = st.win.__VH.we03c3;
    assert.ok(api && Object.isFrozen(api) && Object.values(api).every((v) => typeof v === 'function'), 'C3_G24_EXPORT_FUNCTIONS_ONLY');
    assert.ok(st.getRafCalls() === 0 && st.rafMap.size === 0 && st.scene.children.length === 0 && st.getLsWrites() === 0 && st.renderer.render === st.origRender, 'C3_G24_NORMAL_INERT');
    assert.ok(api.snapshot().state === 'OFF' && api.snapshot().attachedMeshCount === 0 && api.getReplayDriver() === null && api.teardown().reason === 'ALREADY_OFF', 'C3_G24_NORMAL_INERT');
    const q = api.parseStreamQuery;
    assert.deepEqual([q('').mode, q('?we03stream=40').count, q('?we03stream=57').lod, q('?we03stream=120&we03slod=0').lod, q('?we03stream=60&we03sreplay=S6_high_speed_pass').replay], ['NORMAL', 40, 2, 0, 'S6_high_speed_pass'], 'C3_C1_FLAGS');
    for (const bad of ['?we03stream=41', '?we03stream=40&we03stream=40', '?we03stream=40&we03slod=3', '?we03slod=1', '?we03sreplay=S1_B1_border_sweep', '?we03stream=40&we03sreplay=S3_B3_diagonal'])
        assert.equal(q(bad).mode, 'INVALID', `C3_C1_FLAGS ${bad}`);
    const inv = loadStack(src, '?we03stream=99');
    assert.ok(inv.c3Api.snapshot().state === 'FAILED' && inv.getRafCalls() === 0 && inv.scene.children.length === 0, 'C3_G24_INVALID_INERT');
    const both = loadStack(src, '?we03test=40&we03stream=40'); // NC26: Control A runs unchanged, C3 fails closed
    both.pump(30);
    assert.equal(both.c3Api.snapshot().lastError, 'STREAM_WITH_CONTROL_A', 'C3_NC26_FAIL_CLOSED');
    assert.ok(both.c2Api.snapshot().state === 'READY' && both.scene.children.filter((c) => c.name === 'we03_c2_fixture').length === 1 && both.scene.children[0].children.length === 40, 'C3_NC26_FAIL_CLOSED');
    assert.ok(['?we03stream=40&we03test=40', '?we03stream=40&we03lod=1', '?we03stream=57&we03replay=S1_B1_border_sweep'].every((x) => q(x).error === 'STREAM_WITH_CONTROL_A'), 'C3_NC26_FAIL_CLOSED');
    const ctlA = loadStack(src, '?we03test=57&we03lod=1'); // G22 Control A
    ctlA.pump(30);
    assert.ok(ctlA.c2Api.snapshot().state === 'READY' && ctlA.c2Api.snapshot().fixtureMeshCount === 57 && ctlA.c3Api.snapshot().state === 'OFF' && ctlA.c2Api.getTexturesForProbe().length === 4, 'C3_G22_CONTROL_A');
}
function checkLiveBoot() { // C3-C1 live path: session-owned rAF, real-time replay 5 s after READY, teardown restores everything
    const st = loadStack(block, '?we03stream=40&we03slod=2&we03sreplay=S1_B1_border_sweep'), api = st.c3Api;
    assert.equal(api.snapshot().state, 'PREPARING', 'C3_LIVE_PREPARING');
    let k = 0;
    while (api.snapshot().state === 'PREPARING' && k++ < 400) st.pump(1);
    const ready = api.snapshot();
    assert.ok(ready.state === 'READY' && ready.registeredObjectCount === 40 && ready.groupAttached && ready.rafActive && st.c2Api.snapshot().state === 'OFF', 'C3_LIVE_READY');
    st.pump(330);
    const d = api.getReplayDriver().snapshot();
    assert.ok(d.state === 'RUNNING' && d.mode === 'real_time' && d.scenario === 'S1_B1_border_sweep' && api.snapshot().replayStarted && st.renderer.render !== st.origRender, 'C3_LIVE_REPLAY_AUTOSTART');
    st.renderer.render(st.scene, st.camera); st.pump(40);
    const s2 = api.snapshot();
    assert.ok(s2.observer.source === 'REPLAY' && s2.attachedMeshCount > 0 && st.getPlayerWrites() === 0, 'C3_G23_LIVE_REPLAY_OBSERVER');
    const td = api.teardown('TEST');
    assert.ok(td.accepted && td.outstandingHandleCount === 0 && st.rafMap.size === 0 && st.scene.children.length === 0 && st.renderer.render === st.origRender && !Object.prototype.hasOwnProperty.call(st.renderer, 'x'), 'C3_G21_LIVE_TEARDOWN');
    assert.equal(st.getLsWrites(), 0, 'C3_G28_NO_PERSIST');
}

// ---------- assets ----------
function checkPixelsAndShared(src = block) {
    const st = loadStack(src), E = makeEnv(st);
    E.start(40, 2);
    const probe = E.ctl.getTexturesForProbe(), C = st.c2Api.getConstants();
    const ref = new Function('CONSTS', c2Block.match(/            function buildAtlasPixels[\s\S]*?\n            }\n/)[0] + c2Block.match(/            function buildMaskPixels[\s\S]*?\n            }\n/)[0] + 'return { buildAtlasPixels, buildMaskPixels };')(C);
    assert.equal(probe.length, 4, 'C3_G18_PROBE');
    for (const t of probe) {
        assert.ok(Buffer.compare(Buffer.from(t.atlas.image.data), Buffer.from(ref.buildAtlasPixels(t.proto))) === 0, `C3_NC25_PIXELS atlas ${t.proto}`);
        assert.ok(Buffer.compare(Buffer.from(t.mask.image.data), Buffer.from(ref.buildMaskPixels(t.proto))) === 0, `C3_NC25_PIXELS mask ${t.proto}`);
        assert.ok(t.mat.map === t.atlas && t.mat.aoMap === t.mask && t.mat.aoMapIntensity === 0.55 && t.mat.type === 'MeshLambertMaterial', 'C3_C3_MATERIAL');
    }
    return { st, E, probe };
}
function checkScheduler(src = block) { // G16: separable prep work spread over frames under the 2 ms target; indivisible overruns recorded
    const st = loadStack(src), E = makeEnv(st);
    E.step = 0.3;
    assert.equal(E.ctl.start({ count: 120, lod: 0 }).accepted, true);
    let k = 0;
    while (E.ctl.snapshot().state === 'PREPARING' && k++ < 2000) {
        E.tick();
        const sn = E.ctl.snapshot();
        if (sn.state === 'READY') assert.ok(sn.registeredObjectCount === 120 && E.ctl.getTexturesForProbe().length === 4 && E.ctl.getTexturesForProbe().every((t) => t.atlas && t.mask && t.mat), 'C3_G18_NO_PARTIAL_READY');
        else assert.ok(st.c2bApi && E.ctl.getTexturesForProbe().length === 0 && E.ctl.getReplayDriver().start('S1_B1_border_sweep', 'accelerated').reason === 'FIXTURE_NOT_READY', 'C3_G18_NO_PARTIAL_READY');
    }
    const s = E.ctl.snapshot().stats;
    assert.ok(s.initFrames >= 20 && s.initMaxFrameMs <= 2 + s.initMaxUnitMs + 1.0 + 1e-9, `C3_G16_BUDGET frames=${s.initFrames} max=${s.initMaxFrameMs}`);
    E.step = 0; E.pos = { x: 240, z: 1000 };
    E.tick(200);
    assert.ok(perTick(E, (l) => l.to === 'LOADING') <= 2 && perTick(E, (l) => l.to === 'ACTIVE') <= 2, 'C3_G16_PER_FRAME_CAPS');
    E.pos = { x: 9000, z: 9000 }; E.tick(100);
    assert.ok(perTick(E, (l) => l.to === 'EVICTING') <= 4 && E.ctl.snapshot().byState.ACTIVE === 0, 'C3_G16_PER_FRAME_CAPS');
}

// ---------- lifecycle ----------
function checkBoundaries(src = block) { // G03 enter/leave <=, negative coordinates, query inflation; G02/G04 dedup; NC01/NC02/NC03
    const objs = [
        { id: 'A_POS_650', proto: 'R05', b: [650, -5, 660, 5] }, { id: 'B_POS_650p', proto: 'R05', b: [650.001, -5, 660, 5] },
        { id: 'C_NEG_650', proto: 'R01', b: [-660, -5, -650, 5] }, { id: 'D_NEG_650p', proto: 'R01', b: [-660, -5, -650.001, 5] },
        { id: 'E_WIDE', proto: 'R02', b: [-300, -300, 300, 300] }, { id: 'F_DIAG', proto: 'R08', b: [-700, 300, -500, 500] },
    ];
    const st = loadStack(src), E = makeEnv(st, { c2: fakeFixture(st.c2Api, objs), delay: () => 300 });
    E.start(40, 2);
    E.tick(60, 25); // loads complete after 300 ms (longer than the 250 ms reconciliation), so pending requests see several reconciliations
    const ids = () => E.ctl.inspect().group.children.map((m) => m.name.slice(8)).sort();
    const oracle = objs.filter((o) => oracleDist(o.b, 0, 0) <= 650).map((o) => o.id).sort();
    const req = E.log.filter((l) => l.fn === 'requestVisualLoad');
    const perRec = new Map(); for (const l of req) { const k = l.T + '|' + l.id; perRec.set(k, (perRec.get(k) || 0) + 1); }
    assert.ok([...perRec.values()].every((v) => v === 1), 'C3_G02_UNIQUE_REQUEST');
    assert.equal(req.length, new Set(req.map((l) => l.id)).size, 'C3_G04_NO_RESTART');
    assert.deepEqual(ids(), oracle, 'C3_G03_ENTER_LE');
    assert.equal(E.ctl.inspect().chunkReg.getObject('E_WIDE').coverage_chunks.length, (Math.ceil(300 / 128) - Math.floor(-300 / 128)) ** 2, 'C3_G02_MULTI_COVERAGE');
    E.pos = { x: -100, z: 0 }; E.tick(40);
    assert.ok(ids().includes('A_POS_650') && !ids().includes('B_POS_650p'), 'C3_G03_LEAVE_LE'); // AABB distance exactly 750: retained
    E.pos = { x: -100.001, z: 0 }; E.tick(40);
    assert.ok(!ids().includes('A_POS_650'), 'C3_G03_LEAVE_LE');
    const prev = ids(); E.pos = { x: 100, z: 0 }; E.tick(40); // C at exactly 750 (retained), D at 750.001 (never desired)
    assert.deepEqual(ids(), objs.filter((o) => { const d = oracleDist(o.b, 100, 0); return d <= 650 || (prev.includes(o.id) && d <= 750); }).map((o) => o.id).sort(), 'C3_G03_NEGATIVE');
    assert.ok(ids().includes('C_NEG_650') && !ids().includes('D_NEG_650p'), 'C3_G03_NEGATIVE');
}
function checkStaleAndRace(src = block) { // G06/WS05, G07, G08, G15 within one session; zero erroneous reactivation oracle from the B log
    { // G07: a cancelled generation's late completion releases only its own handles while the newer generation is ACTIVE
        const st1 = loadStack(src), E1 = makeEnv(st1, { c2: fakeFixture(st1.c2Api, [{ id: 'Y1', proto: 'R08', b: [10, 10, 40, 40] }]), delay: (id, a) => (a === 1 ? 2000 : 50) });
        E1.start(40, 2); E1.tick(3, 20);
        E1.pos = { x: 5000, z: 5000 }; E1.tick(20, 20);
        E1.pos = { x: 0, z: 0 }; E1.tick(30, 20);
        const tok2 = E1.ctl.inspect().liveTokens.get('Y1');
        assert.ok(E1.ctl.snapshot().byState.ACTIVE === 1 && E1.ctl.snapshot().stats.staleCompletions === 0 && tok2 > 1, 'C3_G07_SETUP');
        E1.tick(100, 20);
        const g = E1.ctl.inspect().assetReg.getRecordInfo(gKey('R08', 2)), m = E1.ctl.inspect().assetReg.getRecordInfo(matKey('R08'));
        assert.ok(E1.ctl.snapshot().stats.staleCompletions === 1 && E1.ctl.inspect().liveTokens.get('Y1') === tok2 && g.external_ref_count === 1 && m.external_ref_count === 2, 'C3_G07_REFCOUNT old generation');
    }
    const st = loadStack(src), E = makeEnv(st, { delay: (id, a) => ((id.charCodeAt(id.length - 1) * 37 + a * 11) % 9) * 60 });
    E.start(57, 2);
    const near = { x: 60, z: 990 }, far = { x: 60, z: -2000 };
    for (let c = 0; c < 70; c++) { E.pos = c % 2 ? far : near; E.tick(c % 3 === 0 ? 18 : 27, 16); }
    E.pos = near; E.until((s) => s.inflightCount === 0 && s.queuedCount === 0 && s.byState.READY === 0);
    const s = E.ctl.snapshot();
    const cancelled = new Set(E.log.filter((l) => l.to === 'UNLOADED' && l.from === 'LOADING' && l.res.accepted).map((l) => l.id + '#' + l.token));
    const react = E.log.filter((l) => (l.to === 'READY' || l.to === 'ACTIVE') && l.res.accepted && cancelled.has(l.id + '#' + l.token)).length;
    assert.ok(s.stats.staleCompletions >= 100 && react === 0, `C3_G06_WS05 stale=${s.stats.staleCompletions} reactivations=${react}`);
    const oracle = st.c2Api.getCanonicalObjects(57).filter((o) => oracleDist(o.b, near.x, near.z) <= 650).map((o) => o.id).sort();
    assert.deepEqual(E.ctl.inspect().group.children.map((m) => m.name.slice(8)).sort(), oracle, 'C3_G08_OUT_OF_ORDER_FINAL');
    const canon = st.c2Api.getCanonicalObjects(57), ins = E.ctl.inspect();
    for (const [i, o] of canon.entries()) assert.equal(ins.chunkReg.getObject(o.id).chunk_id, `L0:${o.owner_chunk_128[0]}:${o.owner_chunk_128[1]}`, 'C3_G01_OWNER_CHUNK');
    for (const m of ins.group.children) {
        const i = canon.findIndex((o) => o.id === m.name.slice(8)), o = canon[i], cx = (o.b[0] + o.b[2]) / 2, cz = (o.b[1] + o.b[3]) / 2;
        assert.ok(m.position.x === cx && m.position.z === cz && m.position.y === th(cx, cz) && m.rotation.y === ((i & 1) ? Math.PI : 0) && !m.castShadow && m.geometry.index.count / 3 === st.c2Api.buildPrototypeGeometryData(o.proto, 2).triangles, 'C3_G01_PLACEMENT');
    }
    return { E, stale: s.stats.staleCompletions, react, cancels: cancelled.size };
}
function checkFailuresAndRetry(src = block) { // G09 rollback, G14 retry 250/1000 then FAILED, G15/NC13 no retry when cancelled, G10 attach failure rollback
    const one = [{ id: 'X1', proto: 'R05', b: [10, 10, 30, 30] }, { id: 'X2', proto: 'R05', b: [40, 10, 60, 30] }];
    let st = loadStack(src), E = makeEnv(st, { c2: fakeFixture(st.c2Api, one) });
    E.start(40, 2);
    E.failAcquire = (a) => a.type === 'MATERIAL';
    E.check = false; E.tick(3, 10); E.check = true;
    const reg = E.ctl.inspect().assetReg, gi = reg.getRecordInfo(gKey('R05', 2)), mi = reg.getRecordInfo(matKey('R05'));
    assert.ok(E.ctl.snapshot().byState.FAILED === 2 && E.ctl.snapshot().attachedMeshCount === 0 && (!gi || gi.lifecycle_state !== 'LIVE') && mi.external_ref_count === 1, 'C3_G09_ROLLBACK');
    invariants(E);
    E.failAcquire = (a) => a.type === 'GEOMETRY';
    E.tick(150, 10);
    const loads = E.log.filter((l) => l.id === 'X1' && l.to === 'LOADING').map((l) => l.T), fails = E.log.filter((l) => l.id === 'X1' && l.to === 'FAILED').map((l) => l.T);
    assert.equal(loads.length, 3, 'C3_G14_RETRY_COUNT');
    assert.ok(loads[1] - fails[0] >= 250 && loads[1] - fails[0] <= 260 && loads[2] - fails[1] >= 1000 && loads[2] - fails[1] <= 1010, `C3_G14_RETRY_DELAY ${loads} ${fails}`);
    E.tick(600, 10);
    assert.ok(E.log.filter((l) => l.id === 'X1' && l.to === 'LOADING').length === 3 && E.ctl.snapshot().exhaustedCount === 2 && E.ctl.snapshot().byState.FAILED === 2, 'C3_G14_EXHAUSTED');
    st = loadStack(src); E = makeEnv(st, { c2: fakeFixture(st.c2Api, one) }); // cancelled generation never retried
    E.start(40, 2); E.failAcquire = () => true; E.tick(2, 10);
    E.pos = { x: 5000, z: 5000 }; E.failAcquire = null; E.tick(200, 10);
    assert.ok(E.log.filter((l) => l.to === 'LOADING').length === 2 && E.ctl.snapshot().byState.UNLOADED === 2 && E.ctl.snapshot().pendingRetryCount === 0, 'C3_G15_NO_RETRY_CANCELLED');
    class FailGroup extends THREE.Group { add(o) { if (o && o.name === 'we03_c3_X2') throw new Error('attach'); return super.add(o); } }
    st = loadStack(src); E = makeEnv(st, { c2: fakeFixture(st.c2Api, one), three: { ...THREE, Group: FailGroup } });
    E.start(40, 2); E.tick(60, 10);
    const s = E.ctl.snapshot();
    assert.ok(s.stats.attachFailures === 1 && s.byState.ACTIVE === 1 && s.byState.UNLOADED === 1 && s.attachedMeshCount === 1 && E.log.filter((l) => l.id === 'X2' && l.to === 'LOADING').length === 1, 'C3_G10_ATTACH_ROLLBACK');
}
function checkAging(src = block) { // G17: a request older than 1,000 ms overtakes continuously arriving nearer requests
    const objs = [{ id: 'F_FAR', proto: 'R05', b: [-641, -0.5, -640, 0.5] }];
    for (let k = 0; k < 12; k++) objs.push({ id: `C_${String(k).padStart(3, '0')}`, proto: 'R01', b: [4 * k, 2, 4 * k + 1, 3] });
    for (let k = 0; k < 300; k++) objs.push({ id: `L_${String(k).padStart(3, '0')}`, proto: 'R02', b: [650 + 2 * k, -0.5, 651 + 2 * k, 0.5] });
    const st = loadStack(src), E = makeEnv(st, { c2: fakeFixture(st.c2Api, objs), delay: () => 200, check: false });
    E.start(40, 2);
    const t0 = E.T;
    for (let i = 0; i < 160; i++) { E.pos = { x: 60 * (E.T - t0) / 1000, z: 0 }; E.tick(1, 16); }
    const req = E.log.find((l) => l.id === 'F_FAR' && l.to === 'QUEUED'), load = E.log.find((l) => l.id === 'F_FAR' && l.to === 'LOADING');
    assert.ok(req && load && load.T - req.T <= 1500, `C3_G17_AGING wait=${load ? load.T - req.T : 'never'}`);
    return { wait: load.T - req.T, maxWait: E.ctl.snapshot().stats.maxQueueWaitMs };
}
function checkReplays(src = block) { // G23 replay observation via the C2b driver + adapter; 57/120 LOD2 S1/S2/S5/S6 settle to the hysteresis oracle
    const out = {};
    for (const [count, names] of [[57, ['S1_B1_border_sweep', 'S2_B2_reversal']], [120, ['S1_B1_border_sweep', 'S2_B2_reversal', 'S5_destination_switch', 'S6_high_speed_pass']]]) {
        for (const name of names) {
            const st = loadStack(src), E = makeEnv(st);
            E.start(count, 2);
            const drv = E.ctl.getReplayDriver(), sc = plan.replay_scenarios.find((s) => s.name === name);
            assert.equal(drv.start(name, 'accelerated').accepted, true, 'C3_G23_REPLAY_ADAPTER');
            const objs = st.c2Api.getCanonicalObjects(count);
            let res = new Set(), peak = 0, stale0 = 0;
            for (let t = 0; t <= sc.sim_seconds + 1e-9; t += 0.25) {
                drv.setTime(t); E.tick(1, 50);
                const p = drv.snapshot().pose, o = E.ctl.snapshot().observer;
                assert.ok(o.source === 'REPLAY' && o.x === p.x && o.z === p.z, 'C3_G23_REPLAY_OBSERVER');
                res = new Set(objs.filter((ob) => { const d = oracleDist(ob.b, p.x, p.z); return d <= 650 || (res.has(ob.id) && d <= 750); }).map((ob) => ob.id));
                E.tick(4, 50); peak = Math.max(peak, res.size);
            }
            E.tick(120, 50);
            const active = E.ctl.inspect().group.children.map((m) => m.name.slice(8)).sort();
            assert.deepEqual(active, [...res].sort(), `C3_REPLAY_SETTLES_TO_ORACLE ${count}/${name}`);
            assert.ok(E.maxActive <= peak && st.getPlayerWrites() === 0 && E.playerWrites === 0 && E.ctl.snapshot().stats.invariantErrors === 0, 'C3_G23_PLAYER_UNTOUCHED');
            stale0 += E.ctl.snapshot().stats.staleCompletions;
            out[`${count}/${name}`] = { peakOracle: peak, peakActive: E.maxActive, activations: E.ctl.snapshot().stats.activations, evictions: E.ctl.snapshot().stats.evictions, maxPopInMs: E.ctl.snapshot().stats.maxPopInMs };
            E.ctl.teardown();
            assert.ok(st.renderer.render === st.origRender && st.scene.children.length === 0, 'C3_G21_TEARDOWN_RESTORES');
        }
    }
    return out;
}
function checkCyclesAndTeardown(src = block, n = 100, check = true) { // G20/WS11 100 load/unload cycles; G13 cleanup; G18 textures once; G19 init cancel; G21 baseline; G27 clock/policy; NC05
    let tReg = 0;
    const st = loadStack(src), E = makeEnv(st, { check, clock: (E0) => () => { tReg += 1; return (tReg % 7 === 0) ? E0.T - 500 : E0.T; } }); // regressing raw clock (C1 N-1 guard)
    E.start(40, 2);
    const atlas0 = E.ctl.getTexturesForProbe().map((t) => t.atlas.version + '/' + t.mask.version).join();
    const near = { x: 100, z: 990 }, far = { x: 100, z: 5000 }, base = [];
    for (let c = 0; c < n; c++) {
        E.pos = near; E.until((s) => s.byState.ACTIVE === s.desiredCount && s.desiredCount > 0 && s.queuedCount === 0 && s.inflightCount === 0);
        E.pos = far; E.until((s) => s.byState.ACTIVE === 0 && s.byState.READY === 0);
        const s = E.ctl.snapshot();
        base.push([s.activeHandleCount, s.dependencyHandleCount, s.materialRecordCount, s.textureRecordCount, s.attachedMeshCount].join());
        assert.equal(base[c], '12,8,4,8,0', `C3_G20_NO_GROWTH cycle ${c}`); // 3 session handles + 2 material deps per prototype, nothing else
        assert.ok(s.zeroReferenceRecordCount === 0 && s.geometryRecordCount === 0, `C3_G13_CLEANUP cycle ${c}`);
    }
    const s = E.ctl.snapshot();
    assert.ok(base[0] === '12,8,4,8,0' && s.textureFactoryCalls === 8 && E.ctl.getTexturesForProbe().map((t) => t.atlas.version + '/' + t.mask.version).join() === atlas0, `C3_G18_SHARED_ONCE ${base[0]} ${s.textureFactoryCalls}`);
    assert.ok([...E.policies].join() === 'TRANSIENT' && s.state === 'READY', 'C3_G27_C1_N1_N2_GUARDS');
    const reg = E.ctl.inspect().assetReg, td = E.ctl.teardown();
    assert.ok(td.accepted && td.outstandingHandleCount === 0 && td.disposalFailureCount === 0 && reg.snapshot().closed && reg.snapshot().geometryRecordCount + reg.snapshot().materialRecordCount + reg.snapshot().textureRecordCount === 0 && st.scene.children.length === 0, 'C3_G21_BASELINE');
    // G19: cancel during preparation (textures partly acquired) releases everything
    const E2 = makeEnv(st);
    E2.ctl.start({ count: 120, lod: 1 }); E2.step = 0.4; E2.tick(30);
    assert.equal(E2.ctl.snapshot().state, 'PREPARING', 'C3_G19_STILL_PREPARING');
    const reg2 = E2.ctl.inspect().assetReg, td2 = E2.ctl.teardown('CANCEL');
    assert.ok(td2.accepted && reg2.snapshot().closed && st.scene.children.length === 0 && E2.ctl.snapshot().state === 'OFF', 'C3_G19_INIT_CANCEL');
    // G15/NC05: completions of a torn-down session never act in the next session (same object ids and token sequence)
    const E3 = makeEnv(st, { delay: () => 3000 });
    E3.start(40, 2); E3.pos = near; E3.tick(5, 30); E3.ctl.teardown();
    E3.start(40, 2); E3.until((x) => x.desiredCount > 0 && x.byState.ACTIVE === x.desiredCount, 2000, 50);
    const s3 = E3.ctl.snapshot();
    assert.ok(s3.lifetime.staleSessionCompletions >= 4 && s3.byState.ACTIVE === s3.desiredCount && s3.stats.invariantErrors === 0, 'C3_G15_OLD_SESSION_STALE');
    // repeated activation after teardown and repeated teardown; preset change tears the session down
    assert.ok(E3.ctl.teardown().accepted && E3.ctl.teardown().reason === 'ALREADY_OFF', 'C3_G21_REPEATED_TEARDOWN');
    E3.start(57, 2); E3.preset = 'PHONE_MED'; E3.tick(2);
    assert.ok(E3.ctl.snapshot().state === 'OFF' && E3.ctl.snapshot().lastCleanup.reason === 'PRESET_CHANGED' && E3.ctl.snapshot().lastCleanup.accepted && st.scene.children.length === 0, 'C3_PRESET_CHANGE_TEARDOWN');
    return { cycles: n, steady: base[0], textureFactoryCalls: s.textureFactoryCalls };
}

function checkBudgetedCompletions(src = block) { // R1: due completions are separable units under the 2 ms target; the rest continue next frame in (due, seq) order
    const objs = ['X1', 'X2', 'X3', 'X4'].map((id, k) => ({ id, proto: 'R05', b: [10 + 30 * k, 10, 30 + 30 * k, 30] }));
    const st = loadStack(src), E = makeEnv(st, { c2: fakeFixture(st.c2Api, objs), delay: (id) => ({ X1: 400, X2: 300, X3: 200, X4: 100 })[id] });
    E.start(40, 2); E.tick(3, 10); // all 4 loads started (2 per frame), none due yet
    const starts = E.log.filter((l) => l.to === 'LOADING'), due = Object.fromEntries(starts.map((l, i) => [l.id, [l.T + ({ X1: 400, X2: 300, X3: 200, X4: 100 })[l.id], i]]));
    const expected = Object.keys(due).sort((a, b) => (due[a][0] - due[b][0]) || (due[a][1] - due[b][1]));
    assert.equal(starts.length, 4, 'C3_R1_SETUP');
    E.T += 1000; E.cost = (id) => (id === expected[0] ? 3 : 1); // first completion overruns (3 ms), the others take 1 ms each
    const perFrame = [];
    for (let f = 0; f < 6 && E.log.filter((l) => l.to === 'READY').length < 4; f++) { const n0 = E.log.filter((l) => l.to === 'READY').length; E.tick(1, 0); perFrame.push(E.log.filter((l) => l.to === 'READY').length - n0); }
    const stats = E.ctl.snapshot().stats;
    assert.ok(perFrame.every((n) => n >= 1 && n <= 2) && perFrame[0] === 1 && perFrame.reduce((a, n) => a + n, 0) === 4, `C3_R1_COMPLETION_BUDGET ${perFrame}`);
    assert.ok(stats.overruns >= 1 && stats.maxUnitMs >= 3, 'C3_R1_COMPLETION_RECORDED');
    assert.deepEqual(E.log.filter((l) => l.to === 'READY').map((l) => l.id), expected, 'C3_R1_COMPLETION_ORDER');
    E.cost = null; E.tick(20, 16);
    assert.equal(E.ctl.snapshot().byState.ACTIVE, 4, 'C3_R1_ALL_COMPLETE');
    return perFrame;
}
const NON_RETRYABLE = ['INVALID_DESCRIPTOR', 'DESCRIPTOR_CONFLICT', 'INVALID_KEY', 'INVALID_DEPS', 'TYPE_MISMATCH', 'OWNERSHIP_REJECTED', 'FOREIGN', 'EXTERNAL_DISPOSE_REJECTED', 'DISPOSE_FAILED', 'DISPOSE_FAILED_KEY', 'DISPOSE_FAILED_RECORDS'];
function checkNonRetryable(src = block) { // R2: classified by C1 error code; non-retryable -> FAILED/exhausted with 0 retries, transient -> 250/1000 ms retries
    const out = {};
    for (const code of [...NON_RETRYABLE, 'CREATION_FAILED']) {
        const st = loadStack(src), E = makeEnv(st, { c2: fakeFixture(st.c2Api, [{ id: 'Z1', proto: 'R01', b: [10, 10, 50, 50] }]) });
        E.start(40, 2); E.failAcquire = (a) => (a.type === 'GEOMETRY' ? code : null); E.tick(300, 10);
        const loads = E.log.filter((l) => l.to === 'LOADING').length, sn = E.ctl.snapshot();
        out[code] = loads;
        if (code === 'CREATION_FAILED') assert.ok(loads === 3 && sn.stats.retries === 2 && sn.stats.nonRetryable === 0, `C3_R2_TRANSIENT_RETRIED ${code} loads=${loads}`);
        else assert.ok(loads === 1 && sn.stats.retries === 0 && sn.exhaustedCount === 1 && sn.byState.FAILED === 1 && sn.pendingRetryCount === 0 && sn.stats.nonRetryable === 1, `C3_R2_NON_RETRYABLE ${code} loads=${loads}`);
    }
    return out;
}

// ---------- negative controls ----------
function checkNegativeControls() {
    const patch = (pairs) => { let s = block; for (const [p, r] of pairs) { assert.ok(s.includes(p), `NC_ANCHOR missing: ${p}`); s = s.replace(p, r); } return s; };
    const cases = [
        ['NC01', 'C3_G02_UNIQUE_REQUEST', () => checkBoundaries(patch([['const L = PARAMS.LEAVE_M + 1, hits = s.chunkReg.queryAABB({ minX: o.x - L, minZ: o.z - L, maxX: o.x + L, maxZ: o.z + L });', 'const L = PARAMS.LEAVE_M + 1, q0 = { minX: o.x - L, minZ: o.z - L, maxX: o.x + L, maxZ: o.z + L }, hits = [...s.chunkReg.queryAABB(q0), ...s.chunkReg.queryAABB(q0)];'], ['if (retained.has(id)) continue; // canonical', 'if (false) continue; // canonical']]))],
        ['NC02', 'C3_G03_ENTER_LE', () => checkBoundaries(patch([['if (d <= PARAMS.ENTER_M || (d <= PARAMS.LEAVE_M && held))', 'if (d < PARAMS.ENTER_M || (d <= PARAMS.LEAVE_M && held))']]))],
        ['NC03', 'C3_G04_NO_RESTART', () => checkBoundaries(patch([['if (!retained.has(id)) cancelHeld(id);', 'cancelHeld(id);']]))],
        ['NC04', 'C3_G05_B_CONTRACT', () => checkStaleAndRace(patch([['if (c.sid !== s.sid || s.loading.get(c.id) !== c.token) return stale();', 'if (c.sid !== s.sid) return stale();'], ["s.chunkReg.completeVisualEvent(c.id, 'READY', c.token)", "s.chunkReg.completeVisualEvent(c.id, 'READY', s.chunkReg.getObject(c.id).generation_token)"]]))],
        ['NC05', 'C3_G12_NO_DISPOSED_IN_USE', () => checkCyclesAndTeardown(patch([['if (c.sid !== s.sid || s.loading.get(c.id) !== c.token) return stale();', 'if (s.loading.get(c.id) !== c.token) return stale();']]), 1)],
        ['NC06', 'C3_G07_REFCOUNT', () => checkStaleAndRace(patch([["life.staleCompletions += 1; if (c.sid === s.sid) s.st.staleCompletions += 1; else life.staleSessionCompletions += 1; releaseEntry(c.entry);", "life.staleCompletions += 1; if (c.sid === s.sid) s.st.staleCompletions += 1; else life.staleSessionCompletions += 1; releaseEntry(c.entry); const n = s.live.get(c.id) || (queue.find((q) => q.id === c.id && q !== c && q.sid === s.sid && !q.entry.released) || {}).entry; if (n && n.handles.length) n.reg.release(n.handles.pop());"]]))],
        ['NC07', 'C3_G09_ROLLBACK', () => checkFailuresAndRetry(patch([['releaseEntry(entry); entry.mesh = null; }', 'entry.mesh = null; entry.released = true; }']]))],
        ['NC08', 'C3_G09_ROLLBACK', () => checkFailuresAndRetry(patch([['if (c.err !== null) {', 'if (false) {']]))],
        ['NC09', 'C3_G11_UNIQUE_MESH', () => checkBoundaries(patch([['try { s.group.add(e.mesh); }', 'try { s.group.add(e.mesh); if (s.st.activations === 0) s.group.add(e.mesh.clone()); }']]))],
        ['NC10', 'C3_G12_NO_DISPOSED_IN_USE', () => checkStaleAndRace(patch([['s.live.delete(id); releaseEntry(e);\n', 's.live.delete(id); Object.getPrototypeOf(e.mesh.geometry).dispose.call(e.mesh.geometry); releaseEntry(e);\n']]))],
        ['NC11', 'C3_G13_CLEANUP', () => checkCyclesAndTeardown(patch([['if (s.dirty) { s.dirty = false; s.assetReg.collect(); s.st.collects += 1; }', '']]), 1)],
        ['NC12', 'C3_G14_EXHAUSTED', () => checkFailuresAndRetry(patch([['if (a <= PARAMS.RETRY_MS.length) s.retryAt.set(c.id, t + PARAMS.RETRY_MS[a - 1]); else s.exhausted.add(c.id);', 's.retryAt.set(c.id, t + PARAMS.RETRY_MS[Math.min(a, 2) - 1]);']]))],
        ['NC13', 'C3_G15_NO_RETRY_CANCELLED', () => checkFailuresAndRetry(patch([["else if (s.retryAt.has(id)) { s.retryAt.delete(id);", "else if (false) { s.retryAt.delete(id);"], ["if (!s.retained.has(id)) { s.chunkReg.transitionVisualState(id, 'UNLOADED'); continue; }", '']]))],
        ['NC14', 'C3_G16_BUDGET', () => checkScheduler(patch([['const more = () => units === 0 || now() - t0 < PARAMS.FRAME_MS;', 'const more = () => true;']]))],
        ['NC15', 'C3_G17_AGING', () => checkAging(patch([['AGING_MS: 1000,', 'AGING_MS: 1e12,']]))],
        ['NC16', 'C3_G18_SHARED_ONCE', () => checkCyclesAndTeardown(patch([['s.attempts.set(id, attempt); s.st.loadStarts += 1;', 'pr.atlasB.band(0, pr.atlasB.rows); pr.atlas.needsUpdate = true; s.attempts.set(id, attempt); s.st.loadStarts += 1;']]), 1)],
        ['NC17', 'C3_G18_NO_PARTIAL_READY', () => checkScheduler(patch([['if (s.prepAt === s.prep.length) {', 'if (s.prepAt >= 1) {'], ["if (s.items.size !== s.objectTotal || s.chunkReg.snapshot().objectCount !== s.objectTotal) throw new Error('INCOMPLETE_PREPARATION');", '']]))],
        ['NC18', 'C3_G19_INIT_CANCEL', () => checkCyclesAndTeardown(patch([['while (old.sessionHandles.length) reg.release(old.sessionHandles.pop());', 'while (old.sessionHandles.length && old.readyAt !== null) reg.release(old.sessionHandles.pop());']]), 1)],
        ['NC19', 'C3_G20_NO_GROWTH', () => checkCyclesAndTeardown(patch([['s.live.delete(id); releaseEntry(e);\n', 's.live.delete(id); e.handles.shift(); releaseEntry(e);\n']]), 3, false)], // per-tick invariants off: G20's own cycle baseline must catch it
        ['NC20', 'C3_G23_PLAYER_UNTOUCHED', () => checkReplays(patch([["if (d && (d.state === 'RUNNING' || d.state === 'COMPLETE') && d.pose) return", "if (d && (d.state === 'RUNNING' || d.state === 'COMPLETE') && d.pose && typeof getPlayerPosition === 'function') getPlayerPosition().x = d.pose.x;\n                    if (d && (d.state === 'RUNNING' || d.state === 'COMPLETE') && d.pose) return"]]))],
        ['NC21', 'C3_G24_NORMAL_INERT', () => checkStaticAndNormal(patch([["if (bootQ.mode === 'STREAM' && typeof window", "if (bootQ.mode !== 'INVALID' && typeof window"], ['live.start({ count: bootQ.count,', 'live.start({ count: bootQ.count || 40,']]))],
        ['NC22', 'C3_G27_SESSION_FAILED CLOCK_BACKWARDS', () => checkCyclesAndTeardown(patch([['if (typeof t === \'number\' && Number.isFinite(t) && t > lastT) lastT = t;', 'if (typeof t === \'number\' && Number.isFinite(t)) lastT = t;']]), 1)],
        ['NC23', 'C3_G27_C1_N1_N2_GUARDS', () => checkCyclesAndTeardown(patch([["descriptor: pr.gDesc, cachePolicy: CACHE_POLICY,", "descriptor: pr.gDesc, cachePolicy: 'CACHEABLE',"]]), 1)],
        ['NC24', 'C3_NC24_OUTSIDE', () => outsideCheck(html.replace('    </script>\n</body>', '        const stray = 1;\n    </script>\n</body>'))],
        ['NC25', 'C3_NC25_PIXELS', () => checkPixelsAndShared(patch([['altCol = pal.map((c) => pack(c, -18));', 'altCol = pal.map((c) => pack(c, -17));']]))],
        ['NC26', 'C3_NC26_FAIL_CLOSED', () => checkStaticAndNormal(patch([["if (p.getAll('we03test').length || p.getAll('we03lod').length || p.getAll('we03replay').length) return out('INVALID', 'STREAM_WITH_CONTROL_A');", '']]))],
        ['NC27', 'C3_G23_REPLAY_ADAPTER', () => checkReplays(patch([['we03c2: adapter, clock: now,', 'we03c2, clock: now,']]))],
        ['NC28', 'C3_R1_COMPLETION_BUDGET', () => checkBudgetedCompletions(patch([['while (queue.length && queue[0].due <= t0 && s.sid === mySid && more()) { const c = queue.shift(); unit(() => complete(c, t0)); }', 'while (queue.length && queue[0].due <= t0 && s.sid === mySid) complete(queue.shift(), t0);']]))],
        ['NC29', 'C3_R2_NON_RETRYABLE', () => checkNonRetryable(patch([['if (NON_RETRYABLE.includes(c.errCode)) { s.exhausted.add(c.id); s.st.nonRetryable += 1; }\n                        else ', '']]))],
    ];
    for (const [id, tag, fn] of cases) {
        let caught = null; try { fn(); } catch (err) { caught = err; }
        assert.ok(caught instanceof assert.AssertionError, `${id} must fail via AssertionError, got: ${caught && caught.stack}`);
        assert.ok(String(caught.message).includes(tag), `${id} expected ${tag}, got: ${caught.message}`);
        console.log(`${id} RED (caught ${tag})`);
    }
}

outsideCheck();
checkStaticAndNormal();
checkLiveBoot();
checkPixelsAndShared();
checkScheduler();
checkBoundaries();
const race = checkStaleAndRace();
checkFailuresAndRetry();
const aging = checkAging();
const replays = checkReplays();
const cycles = checkCyclesAndTeardown();
const r1 = checkBudgetedCompletions(), r2 = checkNonRetryable();
console.log('R1 completions per frame:', JSON.stringify(r1), 'R2 loads per code:', JSON.stringify(r2));
console.log('WS05:', JSON.stringify({ staleCompletions: race.stale, erroneousReactivations: race.react, cancelledLoadingGenerations: race.cancels }));
console.log('WS11:', JSON.stringify(cycles), 'G17:', JSON.stringify(aging));
console.log('REPLAYS:', JSON.stringify(replays));
checkNegativeControls();
console.log('RESULT: PASS (WE-03C3 C3-G01..G28 node scope, WS05 stale>=100 reactivation=0, WS11 100 cycles no growth, 57/120 S1/S2/S5/S6 settle to oracle, R1 budgeted completions, R2 non-retryable codes, NC01-NC29 all RED)');
