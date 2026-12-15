// WE-03C4 (T-018C4) dynamic LOD controller checks: C4-G01..G36 (G13 removed, D-095), WS05/WS06/WS07/WS11 at Node level, NC01-NC26 (NC25 removed).
// Real three.js r160 objects (no WebGL); accepted B/C1/C2a/C2b sections, the C3 section and the C4 section run together; injected clock and delays.
import { fwdA2ab } from './t020a2ab_lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { html, root, THREE } from './traffic_harness.mjs';

const BASE = 'ed18c4dbb4b600855231b194054ef0dbe7a35cee', C3_BASE = 'e745be591f63fbaf1b89d71b1e965803aba7f9b5';
const sec = (src, name) => { const b = src.indexOf(`        // === ${name} BEGIN ===`), e = src.indexOf(`        // === ${name} END ===`, b); assert.ok(b >= 0 && e > b, `${name} present`); return src.slice(b, e); };
const [bBlock, c1Block, c2Block, c2bBlock] = ['WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY'].map((n) => sec(html, n));
const c3Block = sec(html, 'WE03C3-VISUAL-LIFECYCLE'), block = sec(html, 'WE03C4-LOD-CONTROLLER');
const c3Base = sec(execFileSync('git', ['show', C3_BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }), 'WE03C3-VISUAL-LIFECYCLE');
const th = (x, z) => 0.25 + (x + z) * 1e-4;
const DISPOSED = new WeakSet();
for (const C of [THREE.BufferGeometry, THREE.Material, THREE.Texture]) { const d = C.prototype.dispose; C.prototype.dispose = function trackedDispose() { DISPOSED.add(this); return d.call(this); }; }
const RUNNABLE = ['PHONE_LOW', 'PHONE_MED', 'TABLET_MED', 'DESKTOP_HIGH'];
const ROWS = { PHONE_LOW: [100, 250, 650, 250], PHONE_MED: [120, 300, 750, 200], TABLET_MED: [140, 350, 850, 200], DESKTOP_HIGH: [200, 500, 1200, 100] }; // independent copy of the approved rows

function loadStack(src = { c3: c3Block, c4: block }, search = '') {
    let rafCalls = 0, nextRaf = 1, lsWrites = 0, perfT = 1000;
    const rafMap = new Map(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 1800), renderer = { render() { return 'OK'; } };
    const win = { __VH: { THREE, scene, camera, renderer, __th: th, STATE: { quality: 'LOW' }, getActivePosition: () => ({ x: 30, y: 0, z: 40 }) } };
    const raf = (fn) => { rafCalls += 1; const id = nextRaf++; rafMap.set(id, fn); return id; }, cancelRaf = (id) => rafMap.delete(id);
    const ls = { setItem() { lsWrites += 1; }, getItem() { return null; }, removeItem() { lsWrites += 1; } };
    const api = new Function('window', 'location', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'PROFILE', 'performance',
        `'use strict';\n${bBlock}\n${c1Block}\n${c2Block}\n${c2bBlock}\n${src.c3}\n${src.c4}\nreturn { bApi: WE03B_API, c1Api: WE03C1_API, c2Api: WE03C2_API, c2bApi: WE03C2B_API, c3Api: WE03C3_API, c4Api: typeof WE03C4_API === 'undefined' ? null : WE03C4_API };`)(
        win, { search }, raf, cancelRaf, ls, 'PHONE', { now: () => perfT });
    const pump = (n, dt = 16) => { for (let i = 0; i < n; i++) { perfT += dt; const fns = [...rafMap.values()]; rafMap.clear(); for (const f of fns) f(perfT); } };
    return { ...api, win, scene, camera, renderer, rafMap, pump, getRafCalls: () => rafCalls, getLsWrites: () => lsWrites };
}
const TRI = (() => { const st = loadStack(); const t = {}; for (const p of ['R01', 'R02', 'R05', 'R08']) t[p] = [0, 1, 2].map((n) => st.c2Api.buildPrototypeGeometryData(p, n).triangles); return t; })();
function spyB(bApi, E) {
    return { ...bApi, createChunkRegistry: (o) => {
        const r = bApi.createChunkRegistry(o), wrap = (fn) => (...a) => { const prev = r.getObject(a[0]), res = r[fn](...a); E.log.push({ tick: E.tickNo, T: E.T, fn, id: a[0], from: prev && prev.visual_state, to: fn === 'requestVisualLoad' ? 'QUEUED' : a[1], res }); return res; };
        return { ...r, requestVisualLoad: wrap('requestVisualLoad'), transitionVisualState: wrap('transitionVisualState'), completeVisualEvent: wrap('completeVisualEvent') };
    } };
}
function spyC1(c1Api, E) {
    return { ...c1Api, createAssetRegistry: (o) => {
        const r = c1Api.createAssetRegistry(o);
        return { ...r, acquire: (a) => { E.policies.add(a.cachePolicy); const f = E.failAcquire && E.failAcquire(a); if (f) { const e = new Error('injected'); e.code = typeof f === 'string' ? f : 'CREATION_FAILED'; throw e; } if (E.cost && a.type === 'GEOMETRY') E.T += E.cost; return r.acquire(a); } };
    } };
}
const fake = (c2Api, objs) => ({ ...c2Api, getCanonicalObjects: () => Object.freeze(objs.map((o) => Object.freeze({ ...o, b: Object.freeze(o.b) }))) });
const box = (id, proto, x, z, w = 10) => ({ id, proto, b: [x, z, x + w, z + w] }); // footprint distance from the origin = x when z <= 0 <= z + w

function makeEnv(st, opts = {}) {
    const E = { T: 5000, step: 0, tickNo: 0, pos: { x: 0, z: 0 }, preset: opts.preset || 'PHONE_LOW', delay: opts.delay || (() => 0), log: [], reps: [], policies: new Set(), failAcquire: null, cost: 0,
        probe: opts.probe !== false, blank: 0, dup: 0, changes: [], lodOf: new Map(), maxStartsPerTick: 0, maxCommitsPerTick: 0, maxInflight: 0 };
    E.ctl = st.c3Api.createController({
        three: THREE, scene: st.scene, renderer: st.renderer, camera: st.camera, terrainHeight: th, we03: spyB(st.bApi, E), we03c1: spyC1(st.c1Api, E), we03c2: opts.c2 || st.c2Api, we03c2b: st.c2bApi,
        getPreset: () => E.preset, getPlayerPosition: () => E.pos, clock: () => (E.T += E.step), lodPolicy: opts.policy === undefined ? st.c4Api.getPolicy() : opts.policy,
        completionDelay: (id, a, sid, rep) => { if (rep) E.reps.push({ T: E.T, id, sid, cur: E.lodOf.get(id), ...rep }); return E.delay(id, a, sid, rep); },
    });
    E.tick = (n = 1, dt = 16) => { for (let i = 0; i < n; i++) { E.T += dt; E.tickNo += 1; const s0 = E.stats(); E.ctl.tick(); if (E.probe) probe(E, s0); } };
    E.stats = () => { const s = E.ctl.snapshot(); return s.lod ? { starts: s.lod.stats.starts + s.stats.loadStarts, commits: s.lod.stats.commits + s.stats.activations } : null; };
    E.start = (count = 40, lod = 'auto') => { const r = E.ctl.start({ count, lod }); if (!r.accepted) return r; let k = 0; while (E.ctl.snapshot().state === 'PREPARING' && k++ < 600) E.tick(); assert.equal(E.ctl.snapshot().state, 'READY', 'C4_READY'); return r; };
    E.until = (pred, max = 4000, dt = 16) => { for (let i = 0; i < max; i++) { const s = E.ctl.snapshot(); if (s.state !== 'READY') assert.fail(`C4_SESSION_FAILED ${s.lastError}`); if (pred(s)) return i; E.tick(1, dt); } assert.fail('C4_SETTLE timeout'); };
    E.quiet = (s) => s.inflightCount === 0 && s.queuedCount === 0 && s.lod && s.lod.pending.QUEUED + s.lod.pending.LOADING + s.lod.pending.READY + s.lod.pending.RETRY === 0;
    E.lods = () => Object.fromEntries(E.ctl.inspect().group.children.map((m) => [m.name.slice(8), E.lodOf.get(m.name.slice(8))]));
    return E;
}
// Render-boundary probe after every tick (WS06): every retained ACTIVE object has exactly one attached mesh with a live geometry of a known LOD.
function probe(E, s0) {
    const sn = E.ctl.snapshot(), i = E.ctl.inspect();
    if (sn.state !== 'READY' || !i) return;
    const byName = new Map();
    for (const m of i.group.children) byName.set(m.name, (byName.get(m.name) || 0) + 1);
    for (const id of i.retained) {
        const rec = i.chunkReg.getObject(id);
        if (rec.visual_state !== 'ACTIVE') continue;
        const m = i.group.children.find((x) => x.name === 'we03_c3_' + id);
        assert.ok(m && m.geometry && m.geometry.index, 'C4_G15_WS06_NO_BLANK');
        assert.ok(!DISPOSED.has(m.geometry) && !DISPOSED.has(m.material), 'C4_G27_NO_PREMATURE_DISPOSAL (blank frame)');
        const lod = TRI[rec.prototype_id].indexOf(m.geometry.index.count / 3);
        assert.ok(lod >= 0, 'C4_G15_WS06_NO_BLANK');
        const prev = E.lodOf.get(id);
        if (prev !== undefined && prev !== lod) E.changes.push({ T: E.T, id, from: prev, to: lod });
        if (prev === undefined) assert.equal(lod, 2, 'C4_G14_LOD2_FIRST');
        E.lodOf.set(id, lod);
    }
    assert.equal(i.group.children.length, sn.byState.ACTIVE, 'C4_G16_NO_DUPLICATE');
    for (const [n, c] of byName) assert.equal(c, 1, 'C4_G16_NO_DUPLICATE');
    for (const id of [...E.lodOf.keys()]) if (!i.group.children.some((x) => x.name === 'we03_c3_' + id)) E.lodOf.delete(id);
    if (s0 && sn.lod) { const s1 = E.stats(); E.maxStartsPerTick = Math.max(E.maxStartsPerTick, s1.starts - s0.starts); E.maxCommitsPerTick = Math.max(E.maxCommitsPerTick, s1.commits - s0.commits); }
    E.maxInflight = Math.max(E.maxInflight, sn.inflightCount);
    if (E.quiet(sn)) { // reference-count oracle (G27): one geometry handle per mesh at its LOD (+ READY entries at LOD2), material 1 + holders
        const held = {};
        for (const m of i.group.children) { const id = m.name.slice(8), p = i.chunkReg.getObject(id).prototype_id, k = `${p}#${E.lodOf.get(id)}`; held[k] = (held[k] || 0) + 1; held[p] = (held[p] || 0) + 1; }
        for (const id of i.chunkReg.snapshot().objectIds) { const r = i.chunkReg.getObject(id); if (r.visual_state === 'READY') { held[`${r.prototype_id}#2`] = (held[`${r.prototype_id}#2`] || 0) + 1; held[r.prototype_id] = (held[r.prototype_id] || 0) + 1; } }
        for (const p of ['R01', 'R02', 'R05', 'R08']) for (const n of [0, 1, 2]) {
            const g = i.assetReg.getRecordInfo(`GEOMETRY:we03c3/${p}-mesh@1#lod${n}`), m = i.assetReg.getRecordInfo(`MATERIAL:we03c3/${p}-mat@1`);
            assert.equal(g && g.lifecycle_state === 'LIVE' ? g.external_ref_count : 0, held[`${p}#${n}`] || 0, 'C4_G27_REFCOUNT');
            if (m) assert.equal(m.external_ref_count, 1 + (held[p] || 0), 'C4_G27_REFCOUNT');
        }
    }
}

// ---------- static / normal / parser ----------
function outsideCheck(h = html) {
    const before = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
    const strip = (t, name) => { const re = new RegExp('^[^\\n]*' + name + ' BEGIN[^\\n]*\\n[\\s\\S]*?^[^\\n]*' + name + ' END[^\\n]*\\n', 'gm'); assert.ok((t.match(re) || []).length <= 1, 'C4_G35 ' + name + ' at most once'); return t.replace(re, ''); };
    assert.equal(strip(strip(strip(strip(strip(strip(strip(strip(h, 'T032-WORLD2-INSTALL'), 'T023-CITY-INSTALL') /* T-023 (D-282) */, 'T022-SITE-A-V2'), 'WE03E2-DESTINATION-READINESS') /* T-022 (D-274) */, 'WE03E1-PREDICTIVE-SCHEDULER'), 'WE03D-COLLISION-LIFECYCLE'), 'WE03C4-LOD-CONTROLLER'), 'WE03C3-VISUAL-LIFECYCLE'), // later registered section D (Claude, D-098)
         strip(before, 'WE03C3-VISUAL-LIFECYCLE'), 'C4_G35_OUTSIDE only the C3 and C4 sections may differ from BASE');
    assert.equal(h.indexOf('        // === WE03C4-LOD-CONTROLLER BEGIN ==='), h.indexOf('        // === WE03C3-VISUAL-LIFECYCLE END ===\n') + '        // === WE03C3-VISUAL-LIFECYCLE END ===\n'.length, 'C4_G35_OUTSIDE C4 directly after C3 END');
    const IMPL = 'a4966fccc9e8112121fd39fcb3af059e4c9f4934'; // T-018C4 merge commit (#194); later PRs may change other files (D-096)
    const changed = execFileSync('git', ['diff', '--name-only', BASE, IMPL], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
    assert.ok(changed.every((f) => ['index.html', 'tools/test/we03_c4_lod_controller_check.mjs', 'tools/test/we03_c4_browser_check.py'].includes(f)), `C4_G36_FILE_ALLOWLIST ${changed}`);
}
function checkStaticAndNormal(src = { c3: c3Block, c4: block }) {
    const banned = /\b(setInterval|setTimeout|fetch|localStorage|sessionStorage|Math\.random|Date\.now|addEventListener|requestAnimationFrame|CANNON|physicsWorld|addBody|addShape|teleportTo|SAVE)\b/.exec(src.c4);
    assert.equal(banned, null, `C4_G36_NO_BANNED_TOKEN: ${banned && banned[0]}`);
    for (const search of ['', '?we03stream=40', '?we03stream=40&we03slod=2', '?we03slod=auto', '?we03stream=40&we03slod=AUTO']) {
        const st = loadStack(src, search), api = st.win.__VH.we03c4, sn = api.snapshot();
        assert.ok(api && Object.isFrozen(api) && Object.values(api).every((v) => typeof v === 'function'), 'C4_G03_EXPORT_FUNCTIONS_ONLY');
        assert.ok(!sn.booted && sn.bootReason === null && sn.lod === null, `C4_G03_NORMAL_INERT ${search}`);
        if (!search.includes('we03stream=40') || search.includes('AUTO')) assert.ok(st.getRafCalls() === 0 && st.scene.children.length === 0 && st.getLsWrites() === 0, `C4_G03_NORMAL_INERT ${search}`);
    }
    const st = loadStack(src, '?we03stream=57&we03slod=auto&we03sreplay=S1_B1_border_sweep'), sn = st.c4Api.snapshot();
    assert.ok(sn.booted && sn.mode === 'AUTO' && st.c3Api.snapshot().state === 'PREPARING' && st.c3Api.bootAuto(st.c4Api.getPolicy()).reason === 'ALREADY_BOOTED' && st.scene.children.length === 1, 'C4_G04_BOOT_ONCE');
    let k = 0; while (st.c3Api.snapshot().state === 'PREPARING' && k++ < 600) st.pump(1);
    assert.ok(st.c3Api.snapshot().state === 'READY' && st.c4Api.snapshot().lod.mode === 'AUTO' && st.c3Api.snapshot().fixedLod === 'auto' && st.c3Api.snapshot().registeredObjectCount === 57, 'C4_G04_BOOT_ONCE');
    assert.ok(st.c3Api.teardown('T').accepted && st.rafMap.size === 0 && st.scene.children.length === 0, 'C4_G29_TEARDOWN');
}
function checkParser(src = { c3: c3Block, c4: block }) { // G04 and NC20: every non-auto query parses exactly as the accepted C3 parser; auto only as a lone we03slod
    const cur = loadStack(src).c3Api, base = loadStack({ c3: c3Base, c4: '' }).c3Api;
    const qs = ['', '?we03stream=40', '?we03stream=120&we03slod=0', '?we03stream=57&we03slod=3', '?we03slod=1', '?we03stream=40&we03stream=57', '?we03stream=40&we03test=40', '?we03stream=60&we03sreplay=S5_destination_switch', '?we03stream=41', '?we03sreplay=S6_high_speed_pass', '?we03stream=40&we03lod=2'];
    for (const q of qs) assert.deepEqual(cur.parseStreamQuery(q), base.parseStreamQuery(q), `C4_G04_PARSER_UNCHANGED ${q}`);
    const p = cur.parseStreamQuery;
    assert.ok(p('?we03stream=120&we03slod=auto&we03sreplay=S1_B1_border_sweep').lod === 'auto' && p('?we03stream=40&we03slod=auto').mode === 'STREAM', 'C4_G04_AUTO');
    const bad = { '?we03slod=auto': 'STREAM_FLAG_WITHOUT_WE03STREAM', '?we03stream=40&we03slod=auto&we03test=40': 'STREAM_WITH_CONTROL_A', '?we03stream=40&we03slod=auto&we03lod=1': 'STREAM_WITH_CONTROL_A',
        '?we03stream=40&we03slod=auto&we03slod=auto': 'DUPLICATE_STREAM_FLAG', '?we03stream=40&we03slod=Auto': 'INVALID_WE03SLOD', '?we03stream=39&we03slod=auto': 'INVALID_WE03STREAM', '?we03stream=40&we03slod=auto&we03sreplay=S3_B3_diagonal': 'INVALID_WE03SREPLAY' };
    for (const [q, e] of Object.entries(bad)) assert.equal(p(q).error, e, `C4_NC20_FAIL_CLOSED ${q}`);
    const both = loadStack(src, '?we03test=40&we03stream=40&we03slod=auto'); both.pump(30);
    assert.ok(!both.c4Api.snapshot().booted && both.c2Api.snapshot().state === 'READY' && both.scene.children.length === 1, 'C4_NC20_FAIL_CLOSED');
}
function checkPolicy(src = { c3: c3Block, c4: block }) { // G01, G02, G07, G08, G09, G10 (policy level), G12
    const st = loadStack(src), a = st.c4Api, C = a.getConstants();
    const names = [...html.slice(html.indexOf('            presets: {'), html.indexOf('            }', html.indexOf('            presets: {'))).matchAll(/^\s+([A-Z]+_[A-Z]+):/gm)].map((m) => m[1]);
    assert.ok(names.length === 11 && Object.keys(C.PRESETS).sort().join() === names.sort().join(), 'C4_G01_PRESETS');
    for (const r of Object.values(C.PRESETS)) assert.ok(r.D01 > 0 && r.D01 < r.D12 && r.D12 < r.D2OUT && r.intervalMs > 0, 'C4_G01_PRESETS');
    for (const [k, v] of Object.entries(ROWS)) assert.deepEqual([C.PRESETS[k].D01, C.PRESETS[k].D12, C.PRESETS[k].D2OUT, C.PRESETS[k].intervalMs], v, 'C4_G01_PRESETS');
    for (const p of [...names.filter((n) => !RUNNABLE.includes(n)), 'PHONE_ULTRA', 'phone_low', '', null]) assert.ok(a.radii(p) === null && a.intervalMs(p) === null && a.selectLod(p, 2, 10, 10, 0, -Infinity, 0) === null, `C4_G02_FAIL_CLOSED ${p}`);
    assert.deepEqual(a.radii('PHONE_LOW'), { entry: 585, retention: 715 }, 'C4_G07_RADII');
    assert.deepEqual([a.radii('PHONE_MED').entry, a.radii('TABLET_MED').retention, a.radii('DESKTOP_HIGH').entry, a.radii('DESKTOP_HIGH').retention].map((x) => Math.round(x * 1e6) / 1e6), [675, 935, 1080, 1320], 'C4_G07_RADII');
    const fd = a.footprintDistance, b = { minX: -10, minZ: 5, maxX: 20, maxZ: 15 };
    assert.deepEqual([fd(b, 0, 10), fd(b, -13, 10), fd(b, 0, 19), fd(b, 23, 19), fd(b, -10, 5)], [0, 3, 4, 5, 0], 'C4_G07_FOOTPRINT');
    assert.ok(Number.isNaN(fd(b, NaN, 0)) && Number.isNaN(fd(null, 0, 0)), 'C4_G07_FOOTPRINT');
    let sw = 0;
    for (const p of RUNNABLE) {
        const [D01, D12] = ROWS[p], sel = (lod, d, dUp = d) => a.selectLod(p, lod, d, dUp, 10000, -Infinity, 0).target;
        for (const [lo, D] of [[0, D01], [1, D12]]) {
            const hi = lo + 1;
            assert.ok(sel(hi, D * 9 / 10) === lo && sel(hi, D * 9 / 10 + 1e-6) === hi && sel(lo, D * 11 / 10) === hi && sel(lo, D * 11 / 10 - 1e-6) === lo, `C4_G08_HYSTERESIS ${p} ${D}`);
            assert.ok(sel(hi, D + 1, D * 9 / 10) === lo && sel(hi, D + 1, D * 9 / 10 + 1e-6) === hi && sel(lo, D * 11 / 10 - 1e-6, D * 11 / 10 - 1e-6) === lo, `C4_G12_LOOKAHEAD_UPGRADE_ONLY ${p}`); // dUp = min(current, predicted) <= d: never a downgrade
            for (const start of [lo, hi]) for (let i = 0; i < 100; i++) { const d = 0.9 * D + 1e-3 + (0.2 * D - 2e-3) * ((i * 37) % 100) / 99; if (sel(start, d) !== start) sw += 1; }
        }
    }
    assert.equal(sw, 0, 'C4_G10_WS07_POLICY');
    const s = (lod, d, t, at, dir) => a.selectLod('PHONE_LOW', lod, d, d, t, at, dir);
    assert.ok(s(1, 300, 1499, 1000, -1).reason === 'COOLDOWN' && s(1, 300, 1499, 1000, -1).target === 1 && s(1, 300, 1500, 1000, -1).target === 2 && s(1, 50, 1001, 1000, -1).target === 0 && s(1, 300, 1001, 1000, 1).target === 2, 'C4_G09_COOLDOWN');
    assert.equal(s(1, 255, 5000, 0, 0).reason, 'HYSTERESIS', 'C4_G08_HYSTERESIS');
    const tr = a.createTracker(), x = (src0, xx, z, t) => tr.sample(src0, xx, z, t);
    assert.ok(x('PLAYER', 0, 0, 0).reset === 'START' && x('PLAYER', 2, 0, 100).x === 12 && x('PLAYER', 17, 0, 200).x === 17 + 64 && x('PLAYER', 17 + 21, 0, 300).reset === 'SPEED', 'C4_G12_VELOCITY');
    assert.ok(x('PLAYER', 40, 0, 400).reset === null && x('REPLAY', 40, 0, 500).reset === 'SOURCE' && x('REPLAY', 41, 0, 600).x === 46 && x('REPLAY', 42, 0, 1601).reset === 'GAP' && x('REPLAY', NaN, 0, 1700) === null && tr.resets() === 3, 'C4_G12_VELOCITY');
    return { policyOscillations: RUNNABLE.length * 2 * 2 * 100, unintended: sw };
}

// ---------- controller ----------
function checkStagedAndOscillation(src = { c3: c3Block, c4: block }) { // G14 staged LOD2 -> LOD1 -> LOD0, G10/G11 controller oscillations, G06, G26
    const objs = [box('A_NEAR', 'R02', 0, -5), box('B_EDGE', 'R01', 300, -5)];
    const st = loadStack(src), E = makeEnv(st, { c2: fake(st.c2Api, objs) });
    E.start(40);
    E.until((s) => E.lodOf.get('A_NEAR') === 0 && E.quiet(s));
    const ch = E.changes.filter((c) => c.id === 'A_NEAR').map((c) => c.from + '>' + c.to).join();
    assert.equal(ch, '2>1,1>0', 'C4_G14_STAGED');
    assert.ok(E.reps.filter((r) => r.id === 'A_NEAR').map((r) => r.lod).join() === '1,0', 'C4_G14_STAGED');
    const s0 = E.ctl.snapshot(), t = E.ctl.getTexturesForProbe();
    assert.ok(s0.textureRecordCount === 4 && s0.materialRecordCount === 2 && t.length === 2 && E.ctl.inspect().group.children.every((m) => m.material === t.find((x) => 'we03_c3_' + objs.find((o) => o.proto === x.proto).id === m.name).mat), 'C4_G26_SHARED_TEXTURES');
    // controller WS07: B_EDGE around D12 = 250 (footprint distance 300 - x); 100 oscillations inside the (225, 275) band from both committed sides
    const res = {};
    for (const [label, approach] of [['fromLOD1', 80], ['fromLOD2', -100]]) {
        E.pos = { x: approach, z: 0 }; E.until((s) => E.quiet(s) && E.lodOf.get('B_EDGE') === (approach > 0 ? 1 : 2), 4000);
        E.tick(40, 16);
        const c0 = E.ctl.snapshot().lod.stats.commits;
        for (let i = 0; i < 100; i++) for (let k = 0; k < 40; k++) { E.pos = { x: 300 - (240 + Math.abs(20 - k)), z: 0 }; E.tick(1, 50); } // 240..260 m at 20 m/s (look-ahead stays in band)
        res[label] = E.ctl.snapshot().lod.stats.commits - c0;
        assert.equal(res[label], 0, `C4_G10_WS07_CONTROLLER ${label}`);
    }
    // G11: OUT boundary (PHONE_LOW entry 585 / retention 715) oscillations: an outside object never enters, a resident one never leaves
    const objs2 = [box('O_IN', 'R05', 600, -5), box('O_OUT', 'R05', -800, -5)];
    const st2 = loadStack(src), E2 = makeEnv(st2, { c2: fake(st2.c2Api, objs2) });
    E2.start(40); E2.pos = { x: 20, z: 0 }; E2.until((s) => s.byState.ACTIVE === 1 && E2.quiet(s));
    const n0 = E2.log.length;
    for (let i = 0; i < 100; i++) { E2.pos = { x: -114, z: 0 }; E2.tick(14, 20); E2.pos = { x: -1, z: 0 }; E2.tick(14, 20); } // O_IN at 714 / 601; O_OUT at 686 / 799
    assert.ok(E2.log.length === n0 && E2.ctl.snapshot().byState.ACTIVE === 1, 'C4_G11_OUT_OSCILLATION');
    E2.pos = { x: -115.001, z: 0 }; E2.tick(30, 20);
    assert.equal(E2.ctl.snapshot().byState.ACTIVE, 0, 'C4_G11_OUT_RETENTION');
    E2.pos = { x: 15, z: 0 }; E2.tick(30, 20);
    assert.equal(E2.ctl.snapshot().byState.ACTIVE, 1, 'C4_G11_OUT_ENTRY'); // 585 inclusive
    return res;
}
function checkRadii(src = { c3: c3Block, c4: block }) { // G07/NC21: auto residency uses 0.9/1.1 x D2OUT, not C3's 650/750
    const objs = [box('R_1080', 'R08', 1080, -5), box('R_1081', 'R08', 1080.001, 20)];
    const st = loadStack(src), E = makeEnv(st, { c2: fake(st.c2Api, objs), preset: 'DESKTOP_HIGH' });
    st.win.__VH.STATE.quality = 'HIGH';
    E.start(40); E.tick(40);
    assert.deepEqual(E.ctl.inspect().group.children.map((m) => m.name.slice(8)), ['R_1080'], 'C4_NC21_DYNAMIC_RADII');
    E.pos = { x: -240, z: 0 }; E.tick(40);
    assert.equal(E.ctl.snapshot().byState.ACTIVE, 1, 'C4_NC21_DYNAMIC_RADII'); // exactly 1320: retained
    const s = E.ctl.snapshot();
    assert.ok(s.lod.entryM === 1080 && Math.abs(s.lod.retentionM - 1320) < 1e-9 && s.lod.intervalMs === 100, 'C4_NC21_DYNAMIC_RADII');
    for (const p of ['TABLET_LOW', 'IGPU_MED', 'DESKTOP_ULTRA', 'NOPE']) { const E2 = makeEnv(loadStack(src), { preset: p }); assert.equal(E2.ctl.start({ count: 40, lod: 'auto' }).reason, 'UNSUPPORTED_PRESET', `C4_G02_FAIL_CLOSED ${p}`); }
    assert.equal(makeEnv(loadStack(src), { policy: null }).ctl.start({ count: 40, lod: 'auto' }).reason, 'INVALID_LOD_POLICY', 'C4_G02_FAIL_CLOSED');
}
function checkStale(src = { c3: c3Block, c4: block }) { // G17/WS05, G18, G19, early-commit oracle for NC09/NC10/NC11
    const objs = []; for (let k = 0; k < 8; k++) objs.push(box(`S_${k}`, ['R01', 'R02', 'R05', 'R08'][k & 3], 40 + 30 * k, -5 + 25 * k, 8));
    const st = loadStack(src), E = makeEnv(st, { c2: fake(st.c2Api, objs), delay: (id, a, sid, rep) => (rep ? 300 + 37 * (id.charCodeAt(2) & 7) : 0) });
    E.start(40); E.pos = { x: -300, z: 0 }; E.until((s) => s.byState.ACTIVE === 8 && E.quiet(s));
    for (let i = 0; i < 160; i++) { E.pos = { x: i % 2 ? -300 : 0, z: 0 }; E.tick(i % 3 ? 30 : 34, 20); } // desire flips 2 <-> 1 faster than replacements complete
    E.until((s) => E.quiet(s));
    const ls = E.ctl.snapshot().lod.stats;
    assert.ok(ls.staleCompletions >= 100, `C4_G17_WS05 stale=${ls.staleCompletions}`);
    // early-commit oracle: no LOD change before the completion due time of the latest started generation for that object and LOD
    for (const c of E.changes) {
        const last = E.reps.filter((r) => r.id === c.id && r.lod === c.to && r.T <= c.T).pop();
        assert.ok(last && c.T >= last.T + 300 + 37 * (c.id.charCodeAt(2) & 7), 'C4_G17_NO_STALE_COMMIT');
    }
    { // superseded generation 1 (+1,000 ms) completes while generation 2 for the same LOD (+2,000 ms) is loading: it must not commit
        let k = 0;
        const s1 = loadStack(src), E1 = makeEnv(s1, { c2: fake(s1.c2Api, [box('W', 'R01', 0, -5)]), delay: (id, a, sid, rep) => (rep ? (k++ === 0 ? 1000 : 2000) : 0) });
        E1.pos = { x: -300, z: 0 }; E1.start(40); E1.until((s0) => s0.byState.ACTIVE === 1);
        E1.pos = { x: 0, z: 0 }; E1.until((s0) => s0.lod.pending.LOADING === 1); E1.tick(15, 20);
        E1.pos = { x: -300, z: 0 }; E1.until((s0) => s0.lod.stats.superseded === 1); E1.pos = { x: 0, z: 0 }; E1.until((s0) => E1.reps.length === 2);
        E1.until((s0) => E1.lodOf.get('W') === 1);
        assert.ok(E1.changes[0].T >= E1.reps[1].T + 2000 && E1.ctl.snapshot().lod.stats.staleCompletions === 1, 'C4_G17_NO_STALE_COMMIT superseded generation');
    }
    // G18: evict and re-enter while a replacement is loading; G19: restart the session while replacements are loading
    let nRep = 0; // the evicted entry's replacement completes at +1,500 ms (while the re-entered entry's, same replacement generation 1 and new B token, loads for 2,000 ms)
    const st2 = loadStack(src), E2 = makeEnv(st2, { c2: fake(st2.c2Api, [box('Q', 'R02', 0, -5)]), delay: (id, a, sid, rep) => (rep ? (nRep++ === 0 ? 1500 : 2000) : 0) });
    E2.start(40); E2.tick(30, 20);
    E2.pos = { x: 5000, z: 0 }; E2.tick(30, 20); E2.pos = { x: 0, z: 0 }; E2.until((s) => E2.lodOf.get('Q') === 0 && E2.quiet(s));
    const ch = E2.changes.filter((c) => c.id === 'Q'), rq = E2.reps.filter((r) => r.id === 'Q');
    assert.ok(rq[0].T + 1500 > rq[1].T && ch[0].T >= rq[1].T + 2000 && E2.ctl.snapshot().lod.stats.staleCompletions >= 1, 'C4_G18_EVICT_REENTER');
    E2.ctl.teardown(); E2.lodOf.clear(); E2.changes.length = 0; E2.reps.length = 0;
    E2.delay = (id, a, sid, rep) => (rep ? (sid === 2 ? 800 : 1600) : 0);
    E2.start(40); E2.tick(30, 20); const t1 = E2.T, oldReps = E2.reps.filter((r) => r.sid === 2).length; E2.ctl.teardown(); E2.lodOf.clear();
    E2.start(40); E2.until((s) => E2.lodOf.get('Q') === 0 && E2.quiet(s));
    assert.ok(oldReps >= 1 && E2.changes.filter((c) => c.id === 'Q')[0].T >= t1 + 1600 && E2.ctl.snapshot().lifetime.staleRepCompletions >= 1 && E2.ctl.snapshot().lifetime.sessions === 3, 'C4_G19_SESSION_RESTART');
    return { stale: ls.staleCompletions, superseded: ls.superseded, commits: ls.commits };
}
function checkCrossSession(src = { c3: c3Block, c4: block }) { // P1: replacement completions of a torn-down auto session in a later fixed (and auto) session
    const out = {};
    for (const next of [2, 'auto']) {
        const st = loadStack(src), E = makeEnv(st, { delay: (id, a, sid, rep) => (rep ? 1500 : 0) });
        E.start(40); E.pos = { x: 60, z: 940 }; E.until((s) => s.lod.pending.LOADING >= 1);
        const loading = E.ctl.snapshot().lod.pending.LOADING, oldReg = E.ctl.inspect().assetReg, td = E.ctl.teardown('SWITCH');
        assert.ok(td.accepted && td.outstandingHandleCount === 0 && oldReg.snapshot().closed, 'C4_P1_CROSS_SESSION teardown');
        E.lodOf.clear(); E.changes.length = 0; const n0 = E.reps.length, t1 = E.T;
        E.start(40, next); E.tick(250, 16); // the old completions fall due (+1,500 ms) inside the new session
        const s = E.ctl.snapshot(), newReps = E.reps.slice(n0);
        assert.ok(s.state === 'READY' && s.lastError === null && s.lifetime.staleRepCompletions === loading && s.stats.invariantErrors === 0, `C4_P1_CROSS_SESSION ${next} ${s.state} ${s.lastError} ${s.lifetime.staleRepCompletions}/${loading}`);
        assert.ok(next === 2 ? (s.lod === undefined && E.changes.length === 0 && newReps.length === 0) : E.changes.every((c) => newReps.some((r) => r.id === c.id && r.lod === c.to && c.T >= r.T + 1500)), `C4_P1_CROSS_SESSION nothing committed ${next}`);
        E.pos = { x: 60, z: 5000 }; E.until((x) => x.byState.ACTIVE === 0 && x.inflightCount === 0 && (!x.lod || E.quiet(x)));
        const s2 = E.ctl.snapshot(), td2 = E.ctl.teardown('END');
        assert.ok([s2.activeHandleCount, s2.dependencyHandleCount, s2.geometryRecordCount].join() === '12,8,0' && td2.accepted && td2.outstandingHandleCount === 0 && t1 < E.T, `C4_P1_CROSS_SESSION no leak ${next}`);
        out[next] = { staleRepCompletions: s.lifetime.staleRepCompletions };
    }
    return out;
}
function checkFailures(src = { c3: c3Block, c4: block }) { // G20, G21, G22 (replacement failures keep the old LOD)
    const NON_RETRYABLE = ['INVALID_DESCRIPTOR', 'DESCRIPTOR_CONFLICT', 'INVALID_KEY', 'INVALID_DEPS', 'TYPE_MISMATCH', 'OWNERSHIP_REJECTED', 'FOREIGN', 'EXTERNAL_DISPOSE_REJECTED', 'DISPOSE_FAILED', 'DISPOSE_FAILED_KEY', 'DISPOSE_FAILED_RECORDS'];
    const out = {};
    for (const code of [...NON_RETRYABLE, 'CREATION_FAILED']) {
        const st = loadStack(src), E = makeEnv(st, { c2: fake(st.c2Api, [box('F', 'R01', 0, -5)]) });
        E.start(40); E.failAcquire = (a) => (a.key.endsWith('#lod1') ? code : null); E.tick(200, 10);
        const starts = E.reps.filter((r) => r.lod === 1).length, ls = E.ctl.snapshot().lod.stats;
        out[code] = starts;
        assert.equal(E.lodOf.get('F'), 2, 'C4_G20_OLD_KEPT');
        if (code === 'CREATION_FAILED') assert.ok(starts === 3 && ls.retries === 2 && ls.exhausted === 1 && ls.nonRetryable === 0, `C4_G22_BOUNDED_RETRY ${starts}`);
        else assert.ok(starts === 1 && ls.retries === 0 && ls.exhausted === 1 && ls.nonRetryable === 1, `C4_G21_NON_RETRYABLE ${code} ${starts}`);
        E.tick(100, 10);
        assert.equal(E.reps.filter((r) => r.lod === 1).length, starts, 'C4_G21_NO_REPEAT_SAME_STATE');
        if (code === 'CREATION_FAILED') { E.failAcquire = null; E.pos = { x: -900, z: 0 }; E.tick(60, 10); E.pos = { x: 0, z: 0 }; E.until((s) => E.lodOf.get('F') === 0 && E.quiet(s)); } // a new desired state may request again
    }
    // superseded replacement in RETRY is never retried
    const st = loadStack(src), E = makeEnv(st, { c2: fake(st.c2Api, [box('G', 'R01', 0, -5)]) });
    E.start(40); E.failAcquire = (a) => a.key.endsWith('#lod1'); E.until((s) => s.lod.pending.RETRY === 1, 200, 10);
    E.pos = { x: -700, z: 0 }; E.tick(150, 10);
    assert.ok(E.reps.length === 1 && E.ctl.snapshot().lod.stats.retries === 0 && E.ctl.snapshot().lod.stats.superseded === 1 && E.lodOf.get('G') === 2, 'C4_G22_SUPERSEDED_NOT_RETRIED'); // 700 m: retained, desired LOD2 = committed
    return out;
}
function checkScheduler(src = { c3: c3Block, c4: block }) { // G23 shared limits, G24 budgeted drain with replacement completions, G25 priority and aging
    const objs = []; for (let k = 0; k < 24; k++) objs.push(box(`P_${String(k).padStart(2, '0')}`, ['R01', 'R02', 'R05', 'R08'][k & 3], 20 + 9 * k, -5 + 7 * (k % 5), 6));
    const st = loadStack(src), E = makeEnv(st, { c2: fake(st.c2Api, objs), delay: (id, a, sid, rep) => (rep ? 120 : 40) });
    E.start(40); E.until((s) => s.byState.ACTIVE === 24 && E.quiet(s) && s.lod.desiredByLod.join() === s.lod.committedByLod.join() && s.lod.committedByLod[0] > 0);
    assert.ok(E.maxStartsPerTick <= 2 && E.maxCommitsPerTick <= 2 && E.maxInflight <= 4, `C4_G23_SHARED_LIMITS ${E.maxStartsPerTick}/${E.maxCommitsPerTick}/${E.maxInflight}`);
    // G25: with upgrades and downgrades queued in the same evaluation, upgrades start first (then distance, object_id)
    const objs2 = [0, 1, 2, 3].map((k) => box(`U_${k}`, 'R01', 900 + 12 * k, -5, 6)).concat([0, 1, 2, 3].map((k) => box(`D_${k}`, 'R05', 12 * k, -5, 6)));
    const st3 = loadStack(src), E3 = makeEnv(st3, { c2: fake(st3.c2Api, objs2), preset: 'DESKTOP_HIGH', delay: (id, a, sid, rep) => (rep ? 1000 : 0) });
    E3.start(40); E3.pos = { x: 20, z: 0 }; E3.until((s) => s.byState.ACTIVE === 8 && E3.quiet(s) && s.lod.committedByLod[0] === 4);
    E3.tick(40); const n0 = E3.reps.length; E3.pos = { x: 490, z: 0 }; E3.until((s) => s.lod.pending.LOADING === 4);
    const first = E3.reps.slice(n0, n0 + 4);
    assert.ok(first.length === 4 && first.every((r) => r.id.startsWith('U_') && r.lod < r.cur) && E3.ctl.snapshot().lod.pending.QUEUED === 4, `C4_G25_PRIORITY ${JSON.stringify(first)}`);
    // G24: replacement completions due in one frame are drained under the 2 ms target (each geometry acquisition costs 1 ms)
    const st2 = loadStack(src), E2 = makeEnv(st2, { c2: fake(st2.c2Api, objs.slice(0, 4)), delay: (id, a, sid, rep) => (rep ? 400 : 0) });
    E2.start(40); E2.until((s) => s.byState.ACTIVE === 4 && s.lod.pending.LOADING === 4);
    E2.T += 1000; E2.step = 0.6;
    const c0 = E2.ctl.snapshot().lod.stats; E2.tick(1, 0); const c1 = E2.ctl.snapshot().lod.stats;
    E2.step = 0;
    assert.ok(c1.starts === c0.starts && E2.ctl.snapshot().lod.pending.READY >= 1 && E2.ctl.snapshot().lod.pending.READY < 4, `C4_G24_BUDGETED_DRAIN ${E2.ctl.snapshot().lod.pending.READY}`);
    E2.until((s) => E2.quiet(s) && s.lod.committedByLod[1] === 4);
    return { maxStarts: E.maxStartsPerTick, maxCommits: E.maxCommitsPerTick, maxInflight: E.maxInflight };
}
function checkAging(src = { c3: c3Block, c4: block }) { // G25 aging: under a steady stream of fresh upgrades an earlier downgrade starts once older than AGING_MS; aged requests start oldest first
    const objs = [box('D', 'R05', -2, -1, 2)]; // DESKTOP_HIGH: D01 200 (downgrade 0->1 at >= 220), D12 500 (upgrade 2->1 at <= 450), entry 1080, retention 1320
    for (let k = 0; k < 60; k++) objs.push(box(`U_${String(k).padStart(2, '0')}`, 'R05', 500 + 25 * k, -1, 2));
    const st = loadStack(src), E = makeEnv(st, { c2: fake(st.c2Api, objs), preset: 'DESKTOP_HIGH', delay: (id, a, sid, rep) => (rep ? 800 : 0) });
    E.start(40); E.until((s) => E.quiet(s) && E.lodOf.get('D') === 0 && s.byState.ACTIVE === 25); E.tick(60, 16);
    const T0 = E.T, n0 = E.reps.length;
    // 25 m per 100 ms tick (250 m/s: the tracker resets, so dUp = current distance and request times are exact): U_k requests 2->1 at step k + 2, D requests 0->1 at step 9;
    // one fresh upgrade per tick against a replacement throughput of 4 in flight / 800 ms, so upgrades are always queued and only aging can start D
    for (let n = 1; n <= 52; n++) { E.pos = { x: 25 * n, z: 0 }; E.tick(1, 100); }
    const reqT = (r) => (r.id === 'D' ? (r.lod === 1 ? T0 + 900 : null) : (r.lod === 1 && r.cur === 2 ? T0 + 100 * (Number(r.id.slice(2)) + 2) : null));
    const starts = E.reps.slice(n0), d = starts.find((r) => r.id === 'D');
    assert.ok(d && d.T >= T0 + 900 + 1000 && starts.some((r) => r.id !== 'D' && reqT(r) !== null && reqT(r) < d.T && r.T > d.T), `C4_G25_AGING downgrade start=${d ? d.T - T0 : 'never'}`); // upgrades were still queued when D started
    const aged = starts.filter((r) => reqT(r) !== null && r.T - reqT(r) >= 1000);
    assert.ok(aged.length >= 10 && aged.every((r, i) => i === 0 || reqT(aged[i - 1]) <= reqT(r)), `C4_G25_AGING oldest first ${aged.map((r) => r.id).join()}`);
    return { downgradeWaitMs: d.T - (T0 + 900), agedStarts: aged.length };
}
function checkCyclesAndTeardown(src = { c3: c3Block, c4: block }, n = 100) { // G28/WS11, G29, G30, G27 monotonic clock + TRANSIENT, G15 count of real replacements
    const st = loadStack(src), E = makeEnv(st);
    E.start(40);
    const base = [];
    for (let c = 0; c < n; c++) {
        E.pos = { x: 60, z: 940 }; E.until((s) => s.desiredCount > 0 && s.byState.ACTIVE === s.desiredCount && E.quiet(s) && s.lod.committedByLod[0] > 0 && s.lod.desiredByLod.join() === s.lod.committedByLod.join());
        E.pos = { x: 60, z: 5000 }; E.until((s) => s.byState.ACTIVE === 0 && E.quiet(s));
        const s = E.ctl.snapshot();
        base.push([s.activeHandleCount, s.dependencyHandleCount, s.materialRecordCount, s.textureRecordCount, s.geometryRecordCount, s.attachedMeshCount, s.zeroReferenceRecordCount].join());
        assert.equal(base[c], '12,8,4,8,0,0,0', `C4_G28_WS11_NO_GROWTH cycle ${c}`);
    }
    const ls = E.ctl.snapshot().lod.stats;
    assert.ok((n < 100 || E.changes.length >= 100) && [...E.policies].join() === 'TRANSIENT' && E.ctl.snapshot().textureFactoryCalls === 8, `C4_G15_WS06_REPLACEMENTS ${E.changes.length}`);
    // G29: teardown with replacements in QUEUED / LOADING / READY / RETRY
    const res = {};
    for (const stt of ['QUEUED', 'LOADING', 'READY', 'RETRY']) {
        const s2 = loadStack(src), E2 = makeEnv(s2, { delay: (id, a, sid, rep) => (rep ? 2000 : 0) });
        E2.start(40); E2.pos = { x: 60, z: 940 };
        if (stt === 'RETRY') E2.failAcquire = (a) => a.key.endsWith('#lod1');
        if (stt === 'READY') { E2.delay = (id, a, sid, rep) => (rep ? 300 : 0); E2.until((s) => s.lod.pending.LOADING > 0); E2.step = 1; } // budget spent by the completion unit: commits wait
        E2.until((s) => s.lod && s.lod.pending[stt] > 0, 3000, 16);
        const reg = E2.ctl.inspect().assetReg, td = E2.ctl.teardown('G29');
        res[stt] = td.accepted && td.outstandingHandleCount === 0 && reg.snapshot().closed && s2.scene.children.length === 0;
        assert.ok(res[stt], `C4_G29_TEARDOWN ${stt}`);
    }
    // G30: preset change tears down; a new auto session can start on the new preset
    const s3 = loadStack(src), E3 = makeEnv(s3); E3.start(40); E3.pos = { x: 60, z: 940 }; E3.tick(50);
    E3.preset = 'PHONE_MED'; E3.tick(2);
    assert.ok(E3.ctl.snapshot().state === 'OFF' && E3.ctl.snapshot().lastCleanup.reason === 'PRESET_CHANGED' && E3.ctl.snapshot().lastCleanup.accepted, 'C4_G30_PRESET_TEARDOWN');
    E3.start(57); assert.equal(E3.ctl.snapshot().lod.entryM, 675, 'C4_G30_PRESET_TEARDOWN');
    return { cycles: n, steady: base[0], replacements: E.changes.length, upgrades: ls.upgrades, downgrades: ls.downgrades, maxLatencyMs: ls.maxLatencyMs, teardown: res };
}
function checkReplays(src = { c3: c3Block, c4: block }) { // G31 high-speed / discontinuous observation, G23 via replay, G06 canonical ownership
    const out = {};
    for (const [count, name, preset] of [[120, 'S6_high_speed_pass', 'PHONE_LOW'], [120, 'S5_destination_switch', 'TABLET_MED'], [57, 'S2_B2_reversal', 'PHONE_MED']]) {
        const st = loadStack(src), E = makeEnv(st, { preset });
        st.win.__VH.STATE.quality = preset.split('_')[1];
        E.start(count);
        const objs = st.c2Api.getCanonicalObjects(count), ins = E.ctl.inspect();
        assert.ok(objs.every((o) => ins.chunkReg.getObject(o.id).chunk_id === `L0:${o.owner_chunk_128[0]}:${o.owner_chunk_128[1]}`) && ins.chunkReg.snapshot().objectCount === count, 'C4_G06_CANONICAL');
        const drv = E.ctl.getReplayDriver(), sc = st.c2bApi.listScenarios().find((x) => x.name === name);
        assert.equal(drv.start(name, 'accelerated').accepted, true, 'C4_G31_REPLAY');
        for (let t = 0; t <= sc.sim_seconds + 1e-9; t += 0.25) { drv.setTime(t); E.tick(5, 50); }
        E.tick(200, 50);
        const s = E.ctl.snapshot(), p = drv.snapshot().pose, a = st.c4Api;
        const want = Object.fromEntries(objs.filter((o) => ins.retained.includes(o.id)).map((o) => [o.id, null]));
        for (const id of Object.keys(want)) { const o = objs.find((x) => x.id === id); const d = a.footprintDistance({ minX: o.b[0], minZ: o.b[1], maxX: o.b[2], maxZ: o.b[3] }, p.x, p.z); want[id] = d <= ROWS[preset][0] ? 0 : d <= ROWS[preset][1] ? 1 : 2; }
        const got = E.lods(), mism = Object.keys(want).filter((id) => got[id] !== want[id] && Math.abs(a.footprintDistance(ins.chunkReg.getObject(id).bounds, p.x, p.z) - ROWS[preset][got[id] === 2 ? 1 : 0]) > 0.15 * ROWS[preset][1]);
        assert.ok(mism.length === 0 && s.lod.velocityResets >= (name === 'S5_destination_switch' ? 2 : 0) && s.stats.invariantErrors === 0, `C4_G31_SETTLED ${name} ${mism}`);
        out[`${count}/${name}/${preset}`] = { replacements: E.changes.length, maxActive: s.retainedCount, committed: s.lod.committedByLod.join('/'), stale: s.lod.stats.staleCompletions, resets: s.lod.velocityResets, maxLatencyMs: s.lod.stats.maxLatencyMs, cooldown: s.lod.stats.cooldownSuppressed, hysteresis: s.lod.stats.hysteresisSuppressed };
        E.ctl.teardown();
    }
    return out;
}
function checkFixedModeUnchanged(src = { c3: c3Block, c4: block }) { // G05/NC26: fixed LOD2 session (Control B) behaves exactly like the accepted C3 (same B log, same snapshots)
    const run = (s) => {
        const st = loadStack(s), E = makeEnv(st, { policy: null, probe: false, delay: (id) => (id.charCodeAt(id.length - 1) % 5) * 40 });
        E.start(57, 2); const snaps = [];
        for (let i = 0; i < 40; i++) { E.pos = { x: 60 + (i % 7) * 40, z: i % 2 ? 990 : -800 }; E.tick(10, 25); const sn = E.ctl.snapshot(); snaps.push(JSON.stringify({ ...sn, stats: { ...sn.stats, firstUseFrameMs: null } })); }
        return { log: JSON.stringify(E.log.map((l) => [l.tick, l.fn, l.id, l.to, l.res.accepted])), snaps };
    };
    const a = run(src), b = run({ c3: c3Base, c4: '' });
    assert.ok(a.log === b.log && a.snaps.join() === b.snaps.join(), 'C4_G05_FIXED_MODE_UNCHANGED');
    assert.deepEqual(Object.keys(loadStack(src).c3Api.getConstants()), Object.keys(loadStack({ c3: c3Base, c4: '' }).c3Api.getConstants()), 'C4_G05_FIXED_MODE_UNCHANGED');
}

// ---------- negative controls ----------
function checkNegativeControls() {
    const p3 = (pairs) => { let s = c3Block; for (const [a, b] of pairs) { assert.ok(s.includes(a), `NC_ANCHOR missing: ${a}`); s = s.replace(a, b); } return { c3: s, c4: block }; };
    const p4 = (pairs) => { let s = block; for (const [a, b] of pairs) { assert.ok(s.includes(a), `NC_ANCHOR missing: ${a}`); s = s.replace(a, b); } return { c3: c3Block, c4: s }; };
    const cases = [
        ['NC01', 'C4_G01_PRESETS', () => checkPolicy(p4([["['TABLET_HIGH', 160, 400, 950, 150], ", '']]))],
        ['NC02', 'C4_G02_FAIL_CLOSED', () => checkPolicy(p4([["typeof preset === 'string' && RUNNABLE.includes(preset) && has(PRESETS, preset)", "typeof preset === 'string' && has(PRESETS, preset)"]]))],
        ['NC03', 'C4_G07_FOOTPRINT', () => checkPolicy(p4([['return Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));', 'return Math.hypot((b.minX + b.maxX) / 2 - x, (b.minZ + b.maxZ) / 2 - z);']]))],
        ['NC04', 'C4_G10_WS07_CONTROLLER', () => checkStagedAndOscillation(p4([['HYST_UP: 0.9, HYST_DOWN: 1.1,', 'HYST_UP: 1.0, HYST_DOWN: 1.0,']]))],
        ['NC05', 'C4_G09_COOLDOWN', () => checkPolicy(p4([['COOLDOWN_MS: 500,', 'COOLDOWN_MS: 0,']]))],
        ['NC06', 'C4_G12_VELOCITY', () => checkPolicy(p4([['else if (t - prev.t > CONSTS.GAP_MS) reset = \'GAP\';', '']]))],
        ['NC07', 'C4_G15_WS06_NO_BLANK', () => checkStagedAndOscillation(p3([["r.state = 'LOADING'; s.lodSt.starts += 1;", "r.state = 'LOADING'; s.lodSt.starts += 1; s.group.remove(e.mesh);"], ['e.mesh.geometry = c.geom;', 's.group.add(e.mesh); e.mesh.geometry = c.geom;']]))],
        ['NC08', 'C4_G16_NO_DUPLICATE', () => checkStagedAndOscillation(p3([['e.mesh.geometry = c.geom;', 'const dupl = e.mesh.clone(); s.group.add(dupl); e.mesh.geometry = c.geom;']]))],
        ['NC09', 'C4_G17_NO_STALE_COMMIT', () => checkStale(p3([['!r || r.gen !== c.gen || r.gen !== e.repGen || r.lod !== c.lod', '!r || r.lod !== c.lod']]))],
        ['NC10', 'C4_G27_NO_PREMATURE_DISPOSAL', () => checkStale(p3([['if (c.sid !== s.sid || !s.pol) {', 'if (!s.pol) {'], ['if (!e || !e.active || !c || c.released || c.sid !== s.sid || !rec ||', 'if (!e || !e.active || !c || !rec ||']]))], // all three session guards removed
        ['NC11', 'C4_G18_EVICT_REENTER', () => checkStale(p3([['if (!e || !e.active || e.token !== c.token || !r ||', 'if (!e || !e.active || !r ||']]))],
        ['NC12', 'C4_G27_NO_PREMATURE_DISPOSAL', () => checkStagedAndOscillation(p3([['if (!e.reg.release(old).accepted) e.releaseErrors += 1;', 'if (!e.reg.release(e.handles[0]).accepted) e.releaseErrors += 1;']]))],
        ['NC13', 'C4_G26_SHARED_TEXTURES', () => checkStagedAndOscillation(p3([["cand.handles.push(g.handle); cand.geom = g.resource;", "cand.handles.push(g.handle); cand.geom = g.resource; const pr0 = s.protoRes[s.items.get(id).proto]; cand.handles.unshift(s.assetReg.acquire({ key: `TEXTURE:${NS}/${pr0.lods[2].gDesc.proto}-atlas-lod${r.lod}@${REV}`, type: 'TEXTURE', descriptor: { width: 1, height: 1, format: three.RGBAFormat, type: three.UnsignedByteType, colorSpace: three.NoColorSpace, wrapS: three.RepeatWrapping, wrapT: three.RepeatWrapping, magFilter: three.LinearFilter, minFilter: three.LinearFilter, generateMipmaps: false, flipY: false }, cachePolicy: CACHE_POLICY, factory: (m) => Object.assign(m.texture('DataTexture', new Uint8Array(4), 1, 1, three.RGBAFormat, three.UnsignedByteType), { colorSpace: three.NoColorSpace, wrapS: three.RepeatWrapping, wrapT: three.RepeatWrapping, magFilter: three.LinearFilter, minFilter: three.LinearFilter, generateMipmaps: false, flipY: false }) }).handle);"]]))],
        ['NC14', 'C4_G29_TEARDOWN', () => checkCyclesAndTeardown(p3([['if (old.rep) { for (const r of old.rep.values()) if (r.cand) releaseEntry(r.cand); old.rep.clear(); }', '']]), 1)],
        ['NC15', 'C4_G22_BOUNDED_RETRY', () => checkFailures(p3([['r.fails > PARAMS.RETRY_MS.length) {', 'r.fails > 99) {'], ['r.retryAt = t + PARAMS.RETRY_MS[r.fails - 1];', 'r.retryAt = t + PARAMS.RETRY_MS[Math.min(r.fails, 2) - 1];']]))],
        ['NC16', 'C4_G21_NON_RETRYABLE', () => checkFailures(p3([['if (NON_RETRYABLE.includes(c.errCode) || r.fails > PARAMS.RETRY_MS.length) {', 'if (r.fails > PARAMS.RETRY_MS.length) {']]))],
        ['NC17', 'C4_G24_BUDGETED_DRAIN', () => checkScheduler(p3([['while (queue.length && queue[0].due <= t0 && s.sid === mySid && more()) { const c = queue.shift(); unit(() => complete(c, t0)); }', 'while (queue.length && queue[0].due <= t0 && s.sid === mySid) complete(queue.shift(), t0);']]))],
        ['NC18', 'C4_G23_SHARED_LIMITS', () => checkScheduler(p3([['if (s.pol && s.rep.size && s.inflight < PARAMS.MAX_INFLIGHT) {', 'if (s.pol && s.rep.size) {'], ['s.st.loadStarts - starts0 + i < PARAMS.MAX_STARTS && s.inflight < PARAMS.MAX_INFLIGHT', 'i < PARAMS.MAX_STARTS']]))],
        ['NC19', 'C4_G03_NORMAL_INERT', () => checkStaticAndNormal(p4([['const bootResult = boot.auto && c3 &&', 'const bootResult = c3 &&']]))],
        ['NC20', 'C4_NC20_FAIL_CLOSED', () => checkParser(p3([["p.delete('we03slod');", "p.delete('we03slod'); p.delete('we03test'); p.delete('we03lod');"]]))],
        ['NC21', 'C4_NC21_DYNAMIC_RADII', () => checkRadii(p3([['R: frz({ ...PARAMS, ENTER_M: R.entry, LEAVE_M: R.retention }),', 'R: PARAMS,']]))],
        ['NC22', 'C4_G35_OUTSIDE', () => outsideCheck(html.replace('INTERRUPT_MS = 1000', 'INTERRUPT_MS = 999'))],
        ['NC23', 'C4_G14_LOD2_FIRST', () => checkStagedAndOscillation(p3([['const lod = s.pol ? 2 : s.lod;', 'const lod = s.pol ? 1 : s.lod;']]))],
        ['NC24', 'C4_G15_WS06_NO_BLANK', () => checkFailures(p3([['s.rep.delete(c.id); e.repExh = c.lod;', 's.rep.delete(c.id); s.group.remove(e.mesh); e.repExh = c.lod;']]))],
        ['NC26', 'C4_G05_FIXED_MODE_UNCHANGED', () => checkFixedModeUnchanged(p3([['s.R = PARAMS;', 's.R = frz({ ...PARAMS, ENTER_M: 640 });']]))],
        ['NC27', 'C4_G25_AGING', () => checkAging(p3([['(aged(b) - aged(a)) || (aged(a) ? a.at - b.at : b.up - a.up)', '(b.up - a.up)']]))],
        ['NC28', 'C4_P1_CROSS_SESSION', () => checkCrossSession(p3([['life.staleRepCompletions = (life.staleRepCompletions || 0) + 1; releaseEntry(c.entry); return;', 's.lodSt.staleCompletions += 1; releaseEntry(c.entry); return;']]))],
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
checkParser();
const pol = checkPolicy();
checkFixedModeUnchanged();
const osc = checkStagedAndOscillation();
checkRadii();
const stale = checkStale();
const fails = checkFailures();
const cross = checkCrossSession();
const sched = checkScheduler();
const aging = checkAging();
const cyc = checkCyclesAndTeardown();
const rp = checkReplays();
console.log('WS07:', JSON.stringify({ policy: pol, controllerCommitsDuring100Oscillations: osc }));
console.log('WS05:', JSON.stringify(stale), 'P1 cross-session:', JSON.stringify(cross), 'G21/G22 replacement starts per code:', JSON.stringify(fails));
console.log('G23:', JSON.stringify(sched), 'G25 aging:', JSON.stringify(aging), 'WS11/WS06:', JSON.stringify(cyc));
console.log('REPLAYS:', JSON.stringify(rp));
checkNegativeControls();
console.log('RESULT: PASS (WE-03C4 C4-G01..G36 without G13 node scope, WS05 stale>=100 no stale commit, WS06 probe 0 blank/duplicate, WS07 0 unintended switches, WS11 100 cycles no growth, G25 aging, P1 cross-session completions, NC01-NC28 without NC25 all RED)');
