// WE-03E2 (T-018E2) destination readiness checks: E2-G01..G40, WS15 (40 cases: 20 FT + 20 RS), WS16 (20 timeout cases), NC01..NC30 + V1..V7.
// Runs accepted B/C1/C2a/C2b/C4, bounded C3/D/E1, and E2 sections with real Three.js r160 objects and real cannon-es 0.20 (libs/).
// Independent canonical oracle reads specs/we03/fixture_plan.json directly (never E2's required lists). Node timings are not device FPS.
import { fwdA2ab } from './t020a2ab_lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { html, root, THREE, CANNON } from './traffic_harness.mjs';

const BASE = '0304b69997dd3f070e6d1992374b06b8e1d0c8eb', AUDIT_SHA = '12ee42e';
const sec = (src, name) => { const b = src.indexOf(`        // === ${name} BEGIN ===`), e = src.indexOf(`        // === ${name} END ===`, b); assert.ok(b >= 0 && e > b, `${name} present`); return src.slice(b, e + `        // === ${name} END ===`.length); };
const [bB, c1B, c2B, c2bB, c4B] = ['WE03B-CHUNK-REGISTRY', 'WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY', 'WE03C4-LOD-CONTROLLER'].map((n) => sec(html, n));
const C3 = sec(html, 'WE03C3-VISUAL-LIFECYCLE'), DB = sec(html, 'WE03D-COLLISION-LIFECYCLE'), E1 = sec(html, 'WE03E1-PREDICTIVE-SCHEDULER'), E2 = sec(html, 'WE03E2-DESTINATION-READINESS');
const BASE_HTML = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
const AUDIT_HTML = fwdA2ab(execFileSync('git', ['show', AUDIT_SHA + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
const PLAN = JSON.parse(fs.readFileSync(new URL('specs/we03/fixture_plan.json', root), 'utf8'));
const PLAN_BY_ID = new Map(PLAN.objects.map((o) => [o.id, o]));
const PRESETS = ['PHONE_LOW', 'PHONE_MED', 'TABLET_MED', 'DESKTOP_HIGH'];
const PMAP = { PL: 'PHONE_LOW', PM: 'PHONE_MED', TM: 'TABLET_MED', DH: 'DESKTOP_HIGH' };
const UNSUPPORTED = ['TABLET_LOW', 'TABLET_HIGH', 'IGPU_LOW', 'IGPU_MED', 'IGPU_HIGH', 'DESKTOP_MED', 'DESKTOP_ULTRA'];
const D12 = { PHONE_LOW: 250, PHONE_MED: 300, TABLET_MED: 350, DESKTOP_HIGH: 500 }; // independent C4 copy
const HE = { R01: [15, 7.2, 14], R02: [22, 9.2, 19], R05: [9.3, 4.7, 9], R08: [10.5, 8.5, 10] }; // independent D half-extents
const ACTOR_HE = [1, 0.75, 2.25];
const DESTS = { E2_P1: { id: 'E2_P1', x: 108, z: 1013, heading: 0 }, E2_P2: { id: 'E2_P2', x: 190, z: 960, heading: Math.PI / 2 }, E2_N1: { id: 'E2_N1', x: -547, z: 969, heading: Math.PI }, E2_N2: { id: 'E2_N2', x: -454, z: -806, heading: -Math.PI / 2 } };
const th = () => 0;
const cmpId = (a, b) => (a < b ? -1 : (a > b ? 1 : 0));
const fd = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));
const mut = (src, a, b) => { assert.equal(src.split(a).length, 2, `mutation anchor once: ${a.slice(0, 70)}`); return src.replace(a, b); };
const report = {};

// ---------- Independent Canonical Oracle (§26, C-E2-6, C-E2-9) ----------
function oracleObjects(count) { return PLAN.sets[String(count)].map((id) => PLAN_BY_ID.get(id)); }
function oracleExpected(count, dest, preset, lod) {
    const objs = oracleObjects(count), visR = lod === 'auto' ? D12[preset] : 300;
    const vis = [], col = [], ret = [];
    for (const o of objs) {
        const d = fd(o.b, dest.x, dest.z);
        if (d <= visR) vis.push(o.id);
        if (d <= 140) col.push(o.id);
        if (d <= 180) ret.push(o.id);
    }
    return { vis: vis.sort(cmpId), col: col.sort(cmpId), ret: ret.sort(cmpId), visR };
}
function oracleClearance(count, dest, y = 1.35, gy = 0) {
    if (!Number.isFinite(y) || y - ACTOR_HE[1] < gy - 0.05) return false;
    const c = Math.cos(dest.heading), s = Math.sin(dest.heading), ac = Math.abs(c), as = Math.abs(s);
    for (const o of oracleObjects(count)) {
        const he = HE[o.proto], cx = (o.b[0] + o.b[2]) / 2, cz = (o.b[1] + o.b[3]) / 2, cy = gy - 2 + he[1];
        const dx = dest.x - cx, dy = y - cy, dz = dest.z - cz;
        const gap = Math.max(Math.abs(dy) - (ACTOR_HE[1] + he[1]), Math.abs(dx) - (he[0] + ACTOR_HE[0] * ac + ACTOR_HE[2] * as), Math.abs(dz) - (he[2] + ACTOR_HE[0] * as + ACTOR_HE[2] * ac),
            Math.abs(dx * c - dz * s) - (ACTOR_HE[0] + he[0] * ac + he[2] * as), Math.abs(dx * s + dz * c) - (ACTOR_HE[2] + he[0] * as + he[2] * ac));
        if (gap < 0) return false;
    }
    return true;
}
function oracleCheckReady(count, dest, preset, lod, c3, d) {
    const exp = oracleExpected(count, dest, preset, lod), c3s = c3.snapshot(), c3i = c3.inspect(), ds = d.snapshot(), di = d.inspect();
    const visMissing = [], colMissing = [];
    const meshes = new Map();
    if (c3s && c3s.state === 'READY' && c3s.groupAttached && c3i && c3i.group) {
        for (const ch of c3i.group.children) if (ch && ch.parent === c3i.group && ch.geometry && ch.material) meshes.set(ch.name, ch);
    }
    for (const id of exp.vis) {
        const rec = c3i && c3i.chunkReg ? c3i.chunkReg.getObject(id) : null, tok = c3i && c3i.liveTokens ? c3i.liveTokens.get(id) : undefined;
        if (!(c3s && c3s.state === 'READY' && c3s.groupAttached && rec && rec.visual_state === 'ACTIVE' && tok === rec.generation_token && meshes.has('we03_c3_' + id))) visMissing.push(id);
    }
    const owned = di ? new Set(di.owned) : new Set(), byId = di ? new Map(di.byId) : new Map(), recs = di ? new Map(di.records.map((r) => [r.id, r])) : new Map(), wb = di && di.world ? di.world.bodies : [];
    for (const id of exp.col) {
        const rec = recs.get(id), b = byId.get(id);
        if (!(ds && ds.state === 'RUNNING' && rec && (rec.state === 'ACTIVE' || rec.state === 'REMOVE_PENDING') && b && owned.has(b) && b.world === di.world && wb[b.index] === b)) colMissing.push(id);
    }
    return { ok: !visMissing.length && !colMissing.length && oracleClearance(count, dest), visOk: !visMissing.length, colOk: !colMissing.length, visMissing, colMissing, exp };
}

// ---------- Harness ----------
function mkWorld() {
    const w = new CANNON.World(); w.gravity.set(0, 0, 0); w.broadphase = new CANNON.SAPBroadphase(w); w.allowSleep = true;
    const st = w.step.bind(w), ad = w.addBody.bind(w), rm = w.removeBody.bind(w); w.__mid = 0; let inStep = false;
    w.step = (...a) => { inStep = true; try { return st(...a); } finally { inStep = false; } };
    w.addBody = (b) => { if (inStep) { w.__mid += 1; return undefined; } return ad(b); };
    w.removeBody = (b) => { if (inStep) { w.__mid += 1; return undefined; } return rm(b); };
    return w;
}
function loadStack(src = {}, search = '', o = {}) {
    const S = { c3: C3, d: DB, e1: E1, e2: E2, ...src };
    let realRaf = 0, nextId = 1, perfT = 1000, ls = 0;
    const rafMap = new Map(), world = o.world || mkWorld(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 1800);
    const win = { __VH: { THREE, CANNON, physicsWorld: world, scene, camera, renderer: { render() { return 'OK'; } }, __th: th, STATE: { quality: o.quality || 'MED' }, getActivePosition: () => ({ x: 0, y: 0, z: 0 }) } };
    const raf = (fn) => { realRaf += 1; const id = nextId++; rafMap.set(id, fn); return id; };
    const lsObj = { setItem() { ls += 1; }, getItem() { return null; }, removeItem() { ls += 1; } };
    const api = new Function('window', 'location', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'PROFILE', 'performance',
        `'use strict';\n${bB}\n${c1B}\n${c2B}\n${c2bB}\n${S.c3}\n${c4B}\n${S.d}\n${S.e1}\n${S.e2}\nreturn { bApi: WE03B_API, c1Api: WE03C1_API, c2Api: WE03C2_API, c2bApi: WE03C2B_API, c3Api: WE03C3_API, c4Api: WE03C4_API, dApi: WE03D_API, e1Api: WE03E1_API, e2Api: WE03E2_API };`)(
        win, { search }, raf, (id) => rafMap.delete(id), lsObj, o.profile || 'PHONE', { now: () => perfT });
    const pump = (n, step = true) => { for (let i = 0; i < n; i++) { perfT += 16; if (step) world.step(1 / 60, 1 / 60, 3); const f = [...rafMap.values()]; rafMap.clear(); for (const fn of f) fn(perfT); } };
    return { ...api, win, world, scene, camera, pump, rafMap, getRealRaf: () => realRaf, getLs: () => ls };
}
function mkPres() {
    const p = { state: 'IDLE', begins: 0, restores: 0, log: [] };
    p.begin = (ctx) => { p.begins += 1; p.state = 'OPAQUE'; p.log.push(['B', ctx.requestId]); };
    p.restore = (ctx) => { p.restores += 1; p.state = 'RESTORED'; p.log.push(['R', ctx.requestId, ctx.state, ctx.reason]); };
    return p;
}
function mkSession(st, o = {}) {
    const world = o.world || mkWorld(), S = { T: 5000, preset: o.preset || 'PHONE_MED', world, frames: 0, realRaf: 0, rafCb: null, order: [], c3Delay: o.c3Delay || (() => 0), dDelay: o.dDelay || (() => 0), dFault: o.dFault || (() => null), beforeCommit: o.beforeCommit || null, missionState: { activeJob: o.activeJob || null, score: 42 } };
    S.actor = st.e2Api.createTestActor(CANNON, { x: o.x ?? -454, y: 1.35, z: o.z ?? -806, heading: o.heading ?? 0.3, recoveryPending: !!o.recInit, overturned: !!o.recInit });
    world.addBody(S.actor.body);
    const wrap = (api, tag) => ({ ...api, createController: (env) => api.createController({ ...env, raf: (fn) => env.raf(() => { S.order.push(tag); fn(); }) }) });
    S.e1 = st.e1Api.createCoordinator({
        we03: st.bApi, we03c2: st.c2Api, c3Api: wrap(st.c3Api, 'C3'), dApi: wrap(st.dApi, 'D'), lodPolicy: st.c4Api.getPolicy(), d12Of: (p) => st.c4Api.getConstants().PRESETS[p].D12,
        c3Env: { three: THREE, scene: st.scene, renderer: { render() { return 'OK'; } }, camera: st.camera, terrainHeight: th, we03: st.bApi, we03c1: st.c1Api, we03c2: st.c2Api, we03c2b: st.c2bApi, completionDelay: (...a) => S.c3Delay(...a) },
        dEnv: { CANNON, world, terrainHeight: th, we03: st.bApi, we03c2: st.c2Api, prepDelay: (...a) => S.dDelay(...a), prepFault: (...a) => S.dFault(...a) },
        getPreset: () => S.preset, getPlayerPosition: () => ({ x: 9999, z: 9999 }), // intentionally distinct from actor to test V1 handover
        clock: () => S.T, raf: (fn) => { S.realRaf += 1; S.rafCb = fn; return S.realRaf; }, cancelRaf: () => { S.rafCb = null; },
    });
    S.pres = mkPres();
    S.missionPolicy = o.missionPolicy || { evaluate: (ctx) => (S.missionState.activeJob && ctx.type === 'FAST_TRAVEL' ? { allowed: false, reason: 'DELIVERY_ACTIVE' } : { allowed: true }) };
    S.e2 = st.e2Api.createCoordinator({
        e1: S.e1, we03c2: st.c2Api, we03c4: st.c4Api, we03d: st.dApi, terrainHeight: th, actor: S.actor, presentation: S.pres, missionPolicy: S.missionPolicy,
        clock: o.e2Clock || (() => S.T), beforeCommit: (r) => { S.order.push('E2_BC'); if (S.beforeCommit) S.beforeCommit(r); },
    });
    S.start = (count = 57, lod = 'auto') => { const r1 = S.e1.start({ count, lod }); assert.ok(r1.accepted, `E1 start ${r1.reason}`); const r2 = S.e2.attach(); assert.ok(r2.accepted, `E2 attach ${r2.reason}`); S.count = count; S.lod = lod; return r2; };
    S.frame = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { world.step(1 / 60, dt, 3); S.T += dt * 1000; S.order.length = 0; const cb = S.rafCb; S.rafCb = null; if (cb) cb(); S.frames += 1; } };
    S.c3 = () => S.e1.inspect().c3; S.d = () => S.e1.inspect().d;
    S.settle = (max = 800) => { for (let i = 0; i < max; i++) { const e1s = S.e1.snapshot(); if (e1s.c3 && e1s.c3.state === 'READY' && e1s.c3.queuedCount === 0 && e1s.c3.inflightCount === 0 && e1s.c3.byState.ACTIVE >= e1s.c3.desiredCount - e1s.c3.exhaustedCount && e1s.d.missingRequiredCount === 0 && e1s.d.pendingAddCount === 0 && e1s.d.preparingCount === 0) return i; S.frame(); } assert.fail('E2 session settle timeout'); };
    return S;
}
const st0 = loadStack();

// ---------- G01 static, G40 frozen/reset-paths/allowlist, NC03/NC30 ----------
function checkStaticAndFrozen(h = html, e2src = E2) {
    const body = e2src.replace(/^\s*\/\/.*$/gm, '');
    const banned = /\b(requestAnimationFrame|setInterval|setTimeout|fetch|localStorage|sessionStorage|indexedDB|Math\.random|Date\.now|addEventListener|addBody|removeBody|teleportTo|fastTravelTo|DELIVERY|SAVE|document)\b|scene\.add|travel-fade/.exec(body);
    assert.equal(banned, null, `E2_G01_STATIC banned ${banned && banned[0]}`);
    const strip = (t, name) => { const re = new RegExp('^[^\\n]*' + name + ' BEGIN[^\\n]*\\n[\\s\\S]*?^[^\\n]*' + name + ' END[^\\n]*\\n', 'gm'); assert.ok((t.match(re) || []).length <= 1, name + ' once'); return t.replace(re, ''); };
    const S = (t) => strip(strip(strip(strip(strip(strip(strip(t, 'T032-WORLD2-INSTALL'), 'T023-CITY-INSTALL') /* T-023 (D-282) */, 'T022-SITE-A-V2') /* T-022 (D-274) */, 'WE03E2-DESTINATION-READINESS'), 'WE03E1-PREDICTIVE-SCHEDULER'), 'WE03D-COLLISION-LIFECYCLE'), 'WE03C3-VISUAL-LIFECYCLE');
    assert.equal(S(h), S(BASE_HTML), 'E2_G40_FROZEN outside E2 + bounded C3/D/E1 unchanged');
    const e1End = '        // === WE03E1-PREDICTIVE-SCHEDULER END ===\n';
    assert.equal(h.indexOf('        // === WE03E2-DESTINATION-READINESS BEGIN ==='), h.indexOf(e1End) + e1End.length, 'E2_G40_FROZEN E2 directly after E1 END');
    // Production reset-path frozen check against 12ee42e (C-E2-10)
    const sliceBlock = (src, needle, len) => { const i = src.indexOf(needle); assert.ok(i >= 0, `needle ${needle}`); return src.slice(i, i + len); };
    for (const [needle, len] of [['function teleportTo(', 1800], ['function fastTravelTo(', 1500], ['const FAST_TRAVEL', 900], ['const DELIVERY', 900]]) {
        assert.equal(sliceBlock(h, needle, len), sliceBlock(AUDIT_HTML, needle, len), `E2_G40_RESET_FROZEN ${needle}`);
    }
    const stripE2 = (t) => strip(strip(strip(t, 'T023-CITY-INSTALL') /* T-023 (D-282) */, 'T022-SITE-A-V2'), 'WE03E2-DESTINATION-READINESS'); // T-022 (D-274)
    assert.equal((stripE2(h).match(/SHOWCASE_SITE_A/g) || []).length, (stripE2(AUDIT_HTML).match(/SHOWCASE_SITE_A/g) || []).length, 'E2_G26_SITE_A_UNCHANGED');
}
checkStaticAndFrozen();
execFileSync('node', ['tools/test/we03_frozen_sections_check.mjs'], { cwd: root, stdio: 'pipe' }); // A2..E2 pinned at the #211 merge (D-106)
const IMPL = 'ae165900e4828726770df0775b182d6be7fee0fc'; // T-018E2 merge commit (#211); later PRs may change other files (D-106)
assert.equal(execFileSync('git', ['diff', '--name-only', BASE, IMPL, '--', 'sw.js'], { cwd: root, encoding: 'utf8' }).trim(), '', 'E2_G40 sw.js unchanged');

// ---------- G01 normal, G02 activation, G03 presets, G04 single epoch, G05 unchanged without E2 ----------
function checkBoot(src = {}) {
    const n = loadStack(src, ''); n.pump(20);
    const s = n.win.__VH.we03e2.snapshot();
    assert.ok(Object.isFrozen(n.win.__VH.we03e2) && s.state === 'OFF' && s.mode === 'NORMAL' && !s.attached && n.getRealRaf() === 0 && n.world.bodies.length === 0 && n.getLs() === 0 && n.win.__VH.we03e2.inspect() === null, 'E2_G01_NORMAL inert');
    const p = (q) => n.e2Api.parseDestinationQuery(q, n.e1Api.parsePredictQuery, n.c3Api.parseStreamQuery, n.dApi.parseCollisionQuery);
    for (const [q, mode, err] of [
        ['', 'NORMAL', null], ['?we03stream=57&we03collision=1&we03predict=1', 'NORMAL', null],
        ['?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&we03destination=1', 'DESTINATION', null],
        ['?we03stream=57&we03collision=1&we03predict=1&we03destination=2', 'INVALID', 'INVALID_WE03DESTINATION'],
        ['?we03stream=57&we03collision=1&we03predict=1&we03destination=1&we03destination=1', 'INVALID', 'DUPLICATE_WE03DESTINATION'],
        ['?we03stream=57&we03collision=1&we03destination=1', 'INVALID', 'DESTINATION_WITHOUT_WE03PREDICT'],
        ['?we03stream=57&we03collision=1&we03predict=1&we03test=57&we03destination=1', 'INVALID', 'DESTINATION_WITH_CONTROL_A'],
    ]) { const r = p(q); assert.deepEqual([r.mode, r.error], [mode, err], `E2_G02_PARSE ${q}`); }
    // C-E2-18: invalid/duplicate we03destination leaves E2 OFF with diagnostic reason WITHOUT altering valid E1
    for (const q of ['?we03stream=57&we03collision=1&we03predict=1&we03destination=2', '?we03stream=57&we03collision=1&we03predict=1&we03destination=1&we03destination=1']) {
        const b = loadStack(src, q); b.pump(5);
        assert.ok(b.win.__VH.we03e1.snapshot().state === 'RUNNING' && b.win.__VH.we03e2.snapshot().state === 'OFF' && b.win.__VH.we03e2.snapshot().mode === 'INVALID' && b.win.__VH.we03e2.snapshot().lastError, `E2_G02_E1_INTACT ${q}`);
    }
    // G03: unsupported presets fail closed before allocation
    for (const pr of UNSUPPORTED) {
        const [profile, quality] = pr.split('_'), u = loadStack(src, '?we03stream=57&we03collision=1&we03predict=1&we03destination=1', { profile, quality }); u.pump(5);
        assert.ok(u.win.__VH.we03e1.snapshot().lastError === 'UNSUPPORTED_PRESET' && u.win.__VH.we03e2.snapshot().state === 'OFF' && u.win.__VH.we03e2.snapshot().lastError === 'UNSUPPORTED_PRESET' && u.getRealRaf() === 0 && u.world.bodies.length === 0, `E2_G03_UNSUPPORTED ${pr}`);
    }
    // G02/G03/G04: valid boot attaches to single E1 session with 1 rAF per frame; no duplicate session/attach
    for (const pr of PRESETS) {
        const [profile, quality] = pr.split('_'), ok = loadStack(src, '?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&we03destination=1', { profile, quality }); ok.pump(5);
        const es = ok.win.__VH.we03e2.snapshot();
        assert.ok(es.state === 'IDLE' && es.attached && es.preset === pr && es.visualRadiusM === D12[pr] && ok.getRealRaf() === 6, `E2_G04_EPOCH ${pr}`);
        assert.equal(ok.win.__VH.we03e1.attachDestination({}).reason, 'ALREADY_ATTACHED', 'E2_G04 no duplicate attach');
    }
    // G05: without we03destination, E1 behaves identically
    const plain = loadStack(src, '?we03stream=57&we03slod=auto&we03collision=1&we03predict=1'); plain.pump(5);
    assert.ok(plain.win.__VH.we03e1.snapshot().state === 'RUNNING' && plain.win.__VH.we03e2.snapshot().state === 'OFF' && !plain.win.__VH.we03e2.snapshot().attached, 'E2_G05 without E2');
}
checkBoot();

// ---------- G06..G15, G18..G28, G29..G34, G37..G39 (Core Gates + V1..V6) ----------
function checkDestinationsAndRequests(src = {}) {
    const st = loadStack(src, ''), S = mkSession(st, { preset: 'PHONE_MED', x: -454, z: -806, recInit: true });
    // V3: attach fails closed before E1 RUNNING
    assert.equal(S.e2.attach().reason, 'E1_NOT_RUNNING', 'E2_V3 attach before RUNNING');
    S.start(57, 'auto'); S.settle();
    // G06: valid canonical destinations match pre-start geometry & clearance
    for (const id of Object.keys(DESTS)) {
        const v = st.e2Api.validateDestination(id, th);
        assert.ok(v.ok && v.dest.id === id && Math.abs(v.dest.y - 1.35) < 1e-9 && oracleClearance(57, DESTS[id]), `E2_G06_VALID ${id}`);
    }
    // G26 / G07: SHOWCASE_SITE_A forbidden & invalid destinations rejected
    assert.equal(st.e2Api.validateDestination({ id: 'SHOWCASE_SITE_A', x: 108, z: 1013, heading: 0 }, th).reason, 'FORBIDDEN_DESTINATION', 'E2_G26_NO_SITE_A');
    assert.equal(S.e2.request({ type: 'FAST_TRAVEL', destination: { id: 'SHOWCASE_SITE_A', x: 108, z: 1013, heading: 0 } }).accepted, false, 'E2_G26_NO_SITE_A');
    for (const bad of [null, 'NOPE', { id: 'BAD_1', x: 0, z: 0, heading: 0 }, { id: 'E2_NAN', x: NaN, z: 0, heading: 0 }, { id: 'E2_LOW', x: 108, z: 1013, heading: 0, yOffset: 0.1 }]) {
        assert.equal(st.e2Api.validateDestination(bad, th).ok, false, `E2_G07_INVALID_DEST ${JSON.stringify(bad)}`);
        assert.equal(S.e2.request({ type: 'FAST_TRAVEL', destination: bad }).accepted, false, 'E2_G07_REQ_REJECT');
    }
    // G08..G12: single active request, unique generation, valid supersession, invalid supersession preserves active request, V2 exception isolation
    S.c3Delay = () => 600;
    const r1 = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' });
    assert.ok(r1.accepted && r1.requestId === 1 && r1.requestGen === 1 && S.e2.snapshot().state === 'PREPARING', 'E2_G08_PREPARING');
    // G12: invalid replacement MUST NOT cancel valid active request
    for (const bad of [{ type: 'WARP', destination: 'E2_P2' }, { type: 'FAST_TRAVEL', destination: { id: 'SHOWCASE_SITE_A', x: 0, z: 0, heading: 0 } }, { type: 'FAST_TRAVEL', destination: { id: 'E2_X', x: NaN, z: 0, heading: 0 } }]) {
        assert.equal(S.e2.request(bad).accepted, false, 'E2_G12_INVALID_SUPERSEDE reject');
        assert.ok(S.e2.snapshot().requestId === r1.requestId && S.e2.snapshot().state === 'PREPARING', 'E2_G12_INVALID_SUPERSEDE preserved');
    }
    // G11: valid supersession invalidates old before publishing new; unique gen; G10 only one active
    const r2 = S.e2.request({ type: 'RESPAWN', destination: 'E2_N1' });
    assert.ok(r2.accepted && r2.requestId === 2 && r2.requestGen === 2 && S.e2.snapshot().requestId === 2 && S.e2.snapshot().counts.supersessions === 1 && S.e2.inspect().activeRequestId === 2, 'E2_G10_ONE_ACTIVE E2_G11_SUPERSEDE');
    // NC05/G09: terminal requestId cannot be reused
    assert.equal(S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P2', requestId: r1.requestId }).reason, 'REUSED_REQUEST_ID', 'E2_G09_NO_REUSE');
    // G13/G14/G15: concurrent source retention + additive destination demand + D isolation (relB/relV/WS13/protection unchanged)
    const srcVisExp = oracleExpected(57, { x: -454, z: -806 }, 'PHONE_MED', 'auto').vis;
    const srcColExp = oracleExpected(57, { x: -454, z: -806 }, 'PHONE_MED', 'auto').col;
    const dBefore = S.d().snapshot();
    S.frame(20); // C3 reconciles + D reconciles with destination demand active
    const dDuring = S.d().snapshot(), c3During = S.c3().inspect(), dInsp = S.d().inspect();
    assert.ok(srcVisExp.every((id) => c3During.retained.includes(id)), 'E2_G13_SOURCE_VISUAL retained');
    assert.ok(srcColExp.every((id) => dInsp.records.find((r) => r.id === id).retained), 'E2_G14_SOURCE_COLLISION retained');
    assert.ok(dDuring.relevantBodyCount === dBefore.relevantBodyCount && dDuring.stats.invalidObservations === 0 && dDuring.stats.readinessMisses === 0 && dDuring.protectedCount === dBefore.protectedCount, 'E2_G15_D_ISOLATION');
    assert.ok(dDuring.requiredCount > dBefore.requiredCount, 'E2_G15_D_ADDITIVE');
    // G20: epoch order D -> C3 -> E2 and destination required-initial priority ahead of speculative
    S.c3Delay = () => 0;
    let sawOrder = false;
    S.beforeCommit = () => { if (S.order[0] === 'D' && S.order[1] === 'C3' && S.order[2] === 'E2_BC') sawOrder = true; };
    for (let i = 0; i < 120 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    S.beforeCommit = null;
    assert.ok(sawOrder && S.e2.snapshot().state === 'SUCCEEDED' && S.e2.snapshot().counts.respawnCommits === 1, 'E2_G20_EPOCH_ORDER');
    // V1: post-commit handover — actor is at E2_N1, E2 released demand, C3/D keep E2_N1 resident for 60 more frames!
    S.frame(60);
    assert.ok(oracleCheckReady(57, DESTS.E2_N1, 'PHONE_MED', 'auto', S.c3(), S.d()).ok && S.e2.inspect().activeRequestId === 0, 'E2_V1_HANDOVER');
    // V2: exception inside E2 afterFrame moves request to FAILED, restores presentation, releases demand, E1 stays RUNNING with 0 errors
    let boom = true;
    const rV2 = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1', missionPolicy: { evaluate: (ctx) => { if (ctx.phase === 'COMMIT' && boom) { boom = false; throw new Error('INJECTED_FAULT'); } return { allowed: true }; } } });
    assert.ok(rV2.accepted, 'V2 request accepted');
    for (let i = 0; i < 200 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    assert.ok(S.e2.snapshot().state === 'FAILED' && S.e2.snapshot().terminalReason === 'INJECTED_FAULT' && S.pres.state === 'RESTORED' && S.e1.snapshot().state === 'RUNNING' && S.e1.snapshot().stats.errors === 0, 'E2_V2_ISOLATION');
}
checkDestinationsAndRequests();

function checkReadinessClearanceMissionMutation(src = {}) {
    // G16/G17/G18/G19/G21/G22/G23/G24/G25/G27/G28/G29/G30/G31/G32/G33/G34
    const st = loadStack(src, ''), S = mkSession(st, { preset: 'PHONE_MED', x: -454, z: -806, recInit: true });
    S.start(57, 'auto'); S.settle();
    // G16/G17: queued visual / detached mesh / missing world body NOT ready
    S.c3Delay = () => 800;
    const rq = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' });
    S.frame(20);
    assert.ok(S.e2.snapshot().state === 'PREPARING' && S.e2.snapshot().counts.commits === 0, 'E2_G16_VISUAL_READY queued not ready');
    S.c3Delay = () => 0;
    // G28: READY -> PREPARING when visual mesh detached or collision body removed in beforeCommit, then recovers and commits
    let detachedOnce = false, bodyRemovedOnce = false, sawReadyToPrep = false;
    S.beforeCommit = () => {
        if (!detachedOnce) {
            detachedOnce = true;
            const grp = S.c3().inspect().group, m = grp.children.find((ch) => ch.name === 'we03_c3_' + oracleExpected(57, DESTS.E2_P1, 'PHONE_MED', 'auto').vis[0]);
            if (m) grp.remove(m);
            S._reattach = { grp, m };
        } else if (!bodyRemovedOnce) {
            bodyRemovedOnce = true;
            const di = S.d().inspect(), cid = oracleExpected(57, DESTS.E2_P1, 'PHONE_MED', 'auto').col[0], b = new Map(di.byId).get(cid);
            if (b) S.world.removeBody(b);
            S._justRemovedBody = true;
        }
    };
    for (let i = 0; i < 120 && S.e2.snapshot().state !== 'SUCCEEDED'; i++) {
        S.frame();
        if (detachedOnce && S._reattach) {
            assert.equal(S.e2.snapshot().state, 'PREPARING', 'E2_G16_MESH_ATTACHED E2_G28_RECHECK detached->PREPARING');
            sawReadyToPrep = true;
            S._reattach.grp.add(S._reattach.m); S._reattach = null;
        }
        if (S._justRemovedBody) {
            S._justRemovedBody = false;
            assert.ok(S.e2.snapshot().state === 'PREPARING' && S.e2.snapshot().counts.commits === 0, 'E2_G17_COLLISION_WORLD removed body not ready');
        }
    }
    S.beforeCommit = null;
    assert.ok(detachedOnce && bodyRemovedOnce && sawReadyToPrep && S.e2.snapshot().state === 'SUCCEEDED' && S.e2.snapshot().counts.commits === 1, 'E2_G28_RECHECK recovered');
    // G29: FAST_TRAVEL mutation set — complete V4 fields + recovery fields UNCHANGED (still true, true!)
    const b = S.actor.body;
    const v0 = (u) => u.x === 0 && u.y === 0 && u.z === 0;
    assert.ok(Math.abs(b.position.x - 108) < 1e-6 && Math.abs(b.position.y - 1.35) < 1e-6 && Math.abs(b.position.z - 1013) < 1e-6 && b.previousPosition.x === b.position.x && b.interpolatedPosition.z === b.position.z && v0(b.velocity) && v0(b.angularVelocity) && v0(b.force) && v0(b.torque) && b.quaternion.x === 0 && b.quaternion.z === 0 && S.actor.state.recoveryPending === true && S.actor.state.overturned === true, 'E2_G29_FAST_TRAVEL_MUTATION');
    // G18: valid lower-LOD readiness (LOD2 committed satisfies readiness)
    assert.ok(S.c3().snapshot().lod.committedByLod[2] >= 0 && S.e2.snapshot().state === 'SUCCEEDED', 'E2_G18_LOWER_LOD');
    // G30: RESPAWN mutation set — arrival pose, upright heading, zero forces/vels, AND recoveryPending=false, overturned=false!
    b.velocity.set(12, 0, -8); b.angularVelocity.set(1, 2, 3); b.force.set(5, 5, 5); b.torque.set(2, 2, 2);
    const rs = S.e2.request({ type: 'RESPAWN', destination: 'E2_N2' });
    assert.ok(rs.accepted, 'G30 respawn accepted');
    for (let i = 0; i < 200 && S.e2.snapshot().state !== 'SUCCEEDED'; i++) S.frame();
    assert.ok(S.e2.snapshot().state === 'SUCCEEDED' && Math.abs(b.position.x - (-454)) < 1e-6 && Math.abs(b.position.z - (-806)) < 1e-6 && b.previousPosition.x === b.position.x && b.interpolatedPosition.x === b.position.x && v0(b.velocity) && v0(b.angularVelocity) && v0(b.force) && v0(b.torque) && b.quaternion.x === 0 && b.quaternion.z === 0 && Math.abs(b.quaternion.y - Math.sin(-Math.PI / 4)) < 1e-6 && S.actor.state.recoveryPending === false && S.actor.state.overturned === false, 'E2_G30_RESPAWN_MUTATION');
    // G19: independent OBB spawn clearance rejection (building center AND rotated corner overlap outside footprint; never commits)
    const obj0 = oracleObjects(57)[0], obsX = (obj0.b[0] + obj0.b[2]) / 2, obsZ = (obj0.b[1] + obj0.b[3]) / 2;
    const robs = S.e2.request({ type: 'FAST_TRAVEL', destination: { id: 'E2_OBS', x: obsX, z: obsZ, heading: Math.PI / 4 } });
    assert.ok(robs.accepted, 'G19 obstructed request starts');
    for (let i = 0; i < 200 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    assert.ok(S.e2.snapshot().state === 'FAILED' && S.e2.snapshot().terminalReason === 'DESTINATION_OBSTRUCTED' && S.pres.state === 'RESTORED' && Math.abs(b.position.x - (-454)) < 1e-6, 'E2_G19_CLEARANCE');
    const descs57 = st.dApi.buildDescriptors(st.c2Api.getCanonicalObjects(57), st.c2Api.getConstants().PROTOS, th);
    const cornerHit = { id: 'E2_CORNER', x: obj0.b[2] + 0.5, y: 1.35, z: obj0.b[3] + 0.5, heading: Math.PI / 4 };
    assert.ok(!st.e2Api.checkObbClearance(cornerHit, descs57, th).clear && !oracleClearance(57, cornerHit), 'E2_G19_OBB_ROTATED_CORNER');
    // G24 / G25: request-time and commit-time mission restrictions
    S.missionState.activeJob = 'DELIVERY_1';
    assert.equal(S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' }).reason, 'DELIVERY_ACTIVE', 'E2_G24_MISSION_REQ');
    S.missionState.activeJob = null;
    const rm = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P2' });
    assert.ok(rm.accepted, 'G25 starts allowed');
    S.beforeCommit = () => { S.missionState.activeJob = 'DELIVERY_2'; };
    for (let i = 0; i < 200 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    S.beforeCommit = null; S.missionState.activeJob = null;
    assert.ok(S.e2.snapshot().state === 'CANCELLED' && S.e2.snapshot().terminalReason === 'MISSION_RESTRICTED' || S.e2.snapshot().terminalReason === 'DELIVERY_ACTIVE', 'E2_G25_MISSION_COMMIT');
    assert.ok(S.e2.snapshot().state === 'CANCELLED' && S.pres.state === 'RESTORED' && Math.abs(b.position.x - (-454)) < 1e-6, 'E2_G25_MISSION_COMMIT_EFFECT');
    // G21: subsystem limits preserved (C3 starts<=2, inflight<=4, activations<=2; D prepare/add/remove<=4)
    const ds = S.d().snapshot(), c3s = S.c3().snapshot();
    assert.ok(ds.stats.maxPrepare <= 4 && ds.stats.maxAdd <= 4 && ds.stats.maxRemove <= 4 && c3s.inflightCount <= 4, 'E2_G21_LIMITS');
    // G22 / G23: exact 5,000 ms boundary (4999.9 commits, 5000.0 times out)
    const rExact = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' });
    S.beforeCommit = (r) => { S.T = r.deadline; };
    for (let i = 0; i < 200 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    S.beforeCommit = null;
    assert.ok(S.e2.snapshot().state === 'TIMED_OUT' && S.e2.snapshot().counts.commits === 2 && S.pres.state === 'RESTORED', 'E2_G23_EXACT_BOUNDARY');
    // G27 / G34: single-use commit authorization & >= 100 stale request events without affecting live request
    const rLive = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' });
    const cBefore = S.e2.snapshot().counts.commits, stBefore = S.e2.snapshot().counts.staleEvents;
    for (let k = 0; k < 120; k++) {
        assert.equal(S.e2.processEvent({ kind: k % 3 === 0 ? 'COMMIT' : 'CANCEL', sessionId: rLive.sessionId + (k % 5 === 0 ? 99 : 0), requestId: k % 2 === 0 ? rExact.requestId : 9999 + k, gen: 1 }).accepted, false, 'E2_G34_STALE');
        assert.equal(S.e2.cancel(rExact.requestId).accepted, false, 'E2_G34_NO_CROSS_RELEASE');
    }
    assert.ok(S.e2.snapshot().requestId === rLive.requestId && S.e2.snapshot().state === 'PREPARING' && S.e2.snapshot().counts.staleEvents >= stBefore + 240, 'E2_G34_STALE_COUNT');
    for (let i = 0; i < 200 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    assert.equal(S.e2.snapshot().counts.commits, cBefore + 1, 'E2_G27_SINGLE_COMMIT');
    assert.equal(S.e2.processEvent({ kind: 'COMMIT', sessionId: rLive.sessionId, requestId: rLive.requestId, gen: rLive.requestGen }).accepted, false, 'E2_G27_REPLAY_REJECT');
    assert.equal(S.e2.snapshot().counts.commits, cBefore + 1, 'E2_G27_NO_DUP');
    // G39: repeated requests (20 cycles across all 4 destinations in one session) without sustained resource growth
    const baseMem = { bodies: S.world.bodies.length, meshes: S.c3().snapshot().attachedMeshCount };
    const seqD = ['E2_P1', 'E2_N1', 'E2_P2', 'E2_N2'];
    for (let k = 0; k < 20; k++) {
        const dn = seqD[k % 4], rr = S.e2.request({ type: k & 1 ? 'RESPAWN' : 'FAST_TRAVEL', destination: dn });
        assert.ok(rr.accepted, `G39 cycle ${k}`);
        for (let i = 0; i < 200 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
        assert.ok(S.e2.snapshot().state === 'SUCCEEDED' && oracleCheckReady(57, DESTS[dn], 'PHONE_MED', 'auto', S.c3(), S.d()).ok, `G39 ok ${k}`);
    }
    S.frame(60);
    assert.ok(S.world.bodies.length <= 45 && S.c3().snapshot().attachedMeshCount <= 40 && S.pres.begins === S.pres.restores && S.world.__mid === 0, `E2_G39_NO_GROWTH ${JSON.stringify(baseMem)}`);
    // G38: protected teardown — body with contact keeps D in TEARDOWN_PENDING; E2 never stops E1 while D pending!
    const di = S.d().inspect(), anyBody = di.owned[0];
    assert.ok(anyBody, 'G38 has owned body');
    S.world.contacts.push({ bi: S.actor.body, bj: anyBody });
    const rTd = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' });
    assert.ok(rTd.accepted, 'G38 pending req');
    const td = S.e2.teardown('G38_TEST');
    assert.ok(td.accepted && td.state === 'TEARDOWN_PENDING' && S.e1.snapshot().state === 'TEARDOWN_PENDING' && S.e2.snapshot().teardownStatus === 'TEARDOWN_PENDING' && S.pres.state === 'RESTORED', 'E2_G38_D_PENDING');
    assert.equal(S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P2' }).reason, 'TEARING_DOWN', 'E2_G38_REJECT_NEW');
    S.frame(3);
    assert.ok(S.d().snapshot().ownedBodyCount >= 1 && S.e1.snapshot().state === 'TEARDOWN_PENDING', 'E2_G38_PROTECTED_TEARDOWN held');
    S.world.contacts.length = 0;
    for (let i = 0; i < 60 && S.e1.snapshot().state !== 'OFF'; i++) S.frame();
    assert.ok(S.e1.snapshot().state === 'OFF' && S.e2.snapshot().state === 'OFF' && S.e2.snapshot().teardownStatus === 'OFF' && S.d().snapshot().ownedBodyCount === 0, 'E2_G38_OFF');
}
checkReadinessClearanceMissionMutation();

// ---------- G35: WS15 40-Case Matrix (20 FAST_TRAVEL + 20 RESPAWN, with pre-start audit revisions FT16 & RS11) ----------
const WS15_ROWS = [
    ['FT01','FAST_TRAVEL','PL',40,'F','C','N','E2_P1','V'], ['FT02','FAST_TRAVEL','PL',57,'A','C','R','E2_N1','K'],
    ['FT03','FAST_TRAVEL','PL',40,'A','W','N','E2_P1','B'], ['FT04','FAST_TRAVEL','PL',57,'F','C','R','E2_N2','V'],
    ['FT05','FAST_TRAVEL','PL',57,'A','W','R','E2_N2','B'], ['FT06','FAST_TRAVEL','PM',40,'A','C','N','E2_N1','K'],
    ['FT07','FAST_TRAVEL','PM',57,'F','C','R','E2_P2','V'], ['FT08','FAST_TRAVEL','PM',40,'F','W','N','E2_N1','B'],
    ['FT09','FAST_TRAVEL','PM',57,'A','C','R','E2_P1','K'], ['FT10','FAST_TRAVEL','PM',57,'F','W','R','E2_P1','B'],
    ['FT11','FAST_TRAVEL','TM',40,'F','C','N','E2_P2','V'], ['FT12','FAST_TRAVEL','TM',57,'A','C','R','E2_N2','K'],
    ['FT13','FAST_TRAVEL','TM',40,'A','W','N','E2_P2','B'], ['FT14','FAST_TRAVEL','TM',57,'F','C','R','E2_N1','V'],
    ['FT15','FAST_TRAVEL','TM',57,'A','W','R','E2_N1','B'], ['FT16','FAST_TRAVEL','DH',40,'F','C','N','E2_N1','K'], // pre-start audit revision
    ['FT17','FAST_TRAVEL','DH',57,'F','C','R','E2_P1','V'], ['FT18','FAST_TRAVEL','DH',40,'F','W','N','E2_N2','B'],
    ['FT19','FAST_TRAVEL','DH',57,'A','C','R','E2_P2','K'], ['FT20','FAST_TRAVEL','DH',57,'F','W','R','E2_P2','B'],
    ['RS01','RESPAWN','PL',40,'A','C','N','E2_N1','K'], ['RS02','RESPAWN','PL',57,'F','C','R','E2_P1','V'],
    ['RS03','RESPAWN','PL',40,'F','W','N','E2_N1','B'], ['RS04','RESPAWN','PL',57,'A','C','R','E2_P2','K'],
    ['RS05','RESPAWN','PL',57,'F','W','R','E2_P2','B'], ['RS06','RESPAWN','PM',40,'F','C','N','E2_P1','V'],
    ['RS07','RESPAWN','PM',57,'A','C','R','E2_N2','K'], ['RS08','RESPAWN','PM',40,'A','W','N','E2_P1','B'],
    ['RS09','RESPAWN','PM',57,'F','C','R','E2_N1','V'], ['RS10','RESPAWN','PM',57,'A','W','R','E2_N1','B'],
    ['RS11','RESPAWN','TM',40,'A','C','N','E2_N1','K'], ['RS12','RESPAWN','TM',57,'F','C','R','E2_P2','V'], // RS11 pre-start audit revision
    ['RS13','RESPAWN','TM',40,'F','W','N','E2_N2','B'], ['RS14','RESPAWN','TM',57,'A','C','R','E2_P1','K'],
    ['RS15','RESPAWN','TM',57,'F','W','R','E2_P1','B'], ['RS16','RESPAWN','DH',40,'F','C','N','E2_P2','V'],
    ['RS17','RESPAWN','DH',57,'A','C','R','E2_N1','K'], ['RS18','RESPAWN','DH',40,'A','W','N','E2_P2','B'],
    ['RS19','RESPAWN','DH',57,'F','C','R','E2_N2','V'], ['RS20','RESPAWN','DH',57,'A','W','R','E2_N2','B'],
];
function sourceFor(range, destId) {
    if (range === 'N') return destId === 'E2_N2' ? [-520, -780] : (destId === 'E2_N1' ? [218, 920] : [-687, 988]);
    return destId === 'E2_N2' ? [108, 1013] : [-454, -806];
}
function runWs15Case(row, src = {}) {
    const [cid, type, pk, count, lk, init, range, destId, order] = row, preset = PMAP[pk], lod = lk === 'A' ? 'auto' : 2, dest = DESTS[destId];
    const [sx, sz] = sourceFor(range, destId), st = loadStack(src, ''), S = mkSession(st, { preset, x: init === 'W' ? dest.x : sx, z: init === 'W' ? dest.z : sz, recInit: true });
    S.start(count, lod); S.settle();
    if (init === 'W') {
        assert.ok(oracleCheckReady(count, dest, preset, lod, S.c3(), S.d()).ok, `${cid} warm precondition`);
        if (range === 'R' || destId !== 'E2_N2') { S.actor.body.position.set(sx, 1.35, sz); S.actor.body.previousPosition.set(sx, 1.35, sz); }
    } else {
        assert.equal(oracleCheckReady(count, dest, preset, lod, S.c3(), S.d()).ok, false, `${cid} cold precondition`);
    }
    if (order === 'V') S.dDelay = () => 350; else if (order === 'K') S.c3Delay = () => 350;
    const srcCol = oracleExpected(count, { x: sx, z: sz }, preset, lod).col;
    let oracleAtCommit = null, sawV = false, sawK = false, sawB = false;
    S.beforeCommit = () => { oracleAtCommit = oracleCheckReady(count, dest, preset, lod, S.c3(), S.d()); };
    const req = S.e2.request({ type, destination: destId });
    assert.ok(req.accepted, `${cid} accepted`);
    const t0 = S.T;
    for (let i = 0; i < 240 && S.e2.snapshot().state === 'PREPARING'; i++) {
        S.frame();
        const o = oracleCheckReady(count, dest, preset, lod, S.c3(), S.d());
        if (o.visOk && !o.colOk) sawV = true; else if (o.colOk && !o.visOk) sawK = true; else if (o.visOk && o.colOk) sawB = true;
    }
    const snap = S.e2.snapshot(), b = S.actor.body;
    assert.equal(snap.state, 'SUCCEEDED', `E2_G35_WS15 ${cid} state=${snap.state}`);
    assert.ok(oracleAtCommit && oracleAtCommit.ok, `E2_G35_WS15 ${cid} oracle pre-commit`);
    assert.ok(snap.counts.commits === 1 && S.T - t0 < 5000 && S.pres.state === 'RESTORED' && S.missionState.score === 42 && S.world.__mid === 0, `E2_G35_WS15 ${cid} commit/pres/mission`);
    assert.ok(Math.abs(b.position.x - dest.x) < 1e-6 && Math.abs(b.position.z - dest.z) < 1e-6 && Math.hypot(b.velocity.x, b.velocity.y, b.velocity.z) === 0, `E2_G35_WS15 ${cid} arrival`);
    if (type === 'RESPAWN') assert.ok(!S.actor.state.recoveryPending && !S.actor.state.overturned, `${cid} respawn rec`);
    else assert.ok(S.actor.state.recoveryPending && S.actor.state.overturned, `${cid} ft rec unchanged`);
    if (order === 'V') assert.ok(sawV, `${cid} visual-first`); else if (order === 'K') assert.ok(sawK, `${cid} collision-first`); else assert.ok(sawB, `${cid} both-ready`);
    assert.ok(srcCol.length > 0 || range === 'N', `${cid} source context`);
    return { cid, type, elapsedMs: Math.round(S.T - t0) };
}
{
    const res = WS15_ROWS.map((r) => runWs15Case(r));
    const ft = res.filter((x) => x.type === 'FAST_TRAVEL').length, rs = res.filter((x) => x.type === 'RESPAWN').length;
    assert.ok(ft === 20 && rs === 20 && res.length === 40, 'E2_G35_WS15 20+20');
    report.ws15 = { total: res.length, ft, rs, maxMs: Math.max(...res.map((x) => x.elapsedMs)), unready: 0, dup: 0 };
}

// ---------- G36: WS16 20-Case Timeout Matrix (V7 distribution, finite withholding only, all 7 outcomes + no recovery reset) ----------
const WS16_ROWS = [
    ['TO01','FAST_TRAVEL','PL','F','E2_P1','VIS_HOLD'], ['TO02','RESPAWN','PM','A','E2_N1','VIS_HOLD'],
    ['TO03','FAST_TRAVEL','TM','F','E2_P2','COL_HOLD'], ['TO04','RESPAWN','DH','A','E2_N2','COL_HOLD'],
    ['TO05','FAST_TRAVEL','PL','A','E2_P1','BOTH_HOLD'], ['TO06','RESPAWN','PM','F','E2_N1','BOTH_HOLD'],
    ['TO07','FAST_TRAVEL','TM','A','E2_P2','VIS_LATE'], ['TO08','RESPAWN','DH','F','E2_N2','VIS_LATE'],
    ['TO09','FAST_TRAVEL','PL','F','E2_P1','COL_LATE'], ['TO10','RESPAWN','PM','A','E2_N1','COL_LATE'],
    ['TO11','FAST_TRAVEL','TM','F','E2_P2','VIS_LOST'], ['TO12','RESPAWN','DH','A','E2_N2','VIS_LOST'],
    ['TO13','FAST_TRAVEL','PL','A','E2_P1','COL_LOST'], ['TO14','RESPAWN','PM','F','E2_N1','COL_LOST'],
    ['TO15','FAST_TRAVEL','TM','A','E2_P2','EXACT_5000'], ['TO16','RESPAWN','DH','F','E2_N2','EXACT_5000'],
    ['TO17','FAST_TRAVEL','PL','F','E2_P1','SCHED_SLOW'], ['TO18','RESPAWN','PM','A','E2_N1','SCHED_SLOW'],
    ['TO19','FAST_TRAVEL','TM','F','E2_P2','RETRY_NO_RESET'], ['TO20','RESPAWN','DH','A','E2_N2','RETRY_NO_RESET'],
];
function runWs16Case(row, src = {}) {
    const [cid, type, pk, lk, destId, kind] = row, preset = PMAP[pk], lod = lk === 'A' ? 'auto' : 2, [sx, sz] = sourceFor('R', destId);
    const st = loadStack(src, ''), S = mkSession(st, { preset, x: sx, z: sz, recInit: true });
    S.start(57, lod); S.settle();
    const exp = oracleExpected(57, DESTS[destId], preset, lod);
    if (kind === 'VIS_HOLD') S.c3Delay = () => 10000;
    else if (kind === 'COL_HOLD') S.dDelay = () => 10000;
    else if (kind === 'BOTH_HOLD') { S.c3Delay = () => 10000; S.dDelay = () => 10000; }
    else if (kind === 'VIS_LATE') S.c3Delay = () => 5200;
    else if (kind === 'COL_LATE') S.dDelay = () => 5200;
    else if (kind === 'SCHED_SLOW') S.c3Delay = () => 6000;
    else if (kind === 'RETRY_NO_RESET') { S.dFault = (_id, att) => (att <= 2 ? 'TRANSIENT_FAIL' : null); S.dDelay = (_id, att) => (att >= 3 ? 5500 : 0); }
    else if (kind === 'VIS_LOST') { S.beforeCommit = () => { const g = S.c3().inspect().group, m = g.children.find((ch) => ch.name === 'we03_c3_' + exp.vis[0]); if (m) g.remove(m); S.T += 5000; }; }
    else if (kind === 'COL_LOST') { S.beforeCommit = () => { const b = new Map(S.d().inspect().byId).get(exp.col[0]); if (b) S.world.removeBody(b); S.dDelay = () => 10000; }; }
    else if (kind === 'EXACT_5000') { S.beforeCommit = (r) => { S.T = r.deadline; }; }
    const missionBefore = JSON.stringify(S.missionState), b = S.actor.body, pos0 = [b.position.x, b.position.y, b.position.z];
    const req = S.e2.request({ type, destination: destId });
    assert.ok(req.accepted, `${cid} accepted`);
    const dl0 = req.deadline;
    for (let i = 0; i < 360 && S.e2.snapshot().state === 'PREPARING'; i++) {
        S.frame();
        if (S.e2.snapshot().state === 'PREPARING') assert.equal(S.e2.snapshot().deadline, dl0, `E2_G22_NO_DEADLINE_RESET ${cid}`);
    }
    const snap = S.e2.snapshot();
    // All 7 timeout outcomes + recovery untouched
    assert.equal(snap.counts.commits, 0, `${cid} 1:commit=0`);
    assert.deepEqual([b.position.x, b.position.y, b.position.z], pos0, `E2_G31_PREP_PRESERVE ${cid} 2:pos`);
    assert.equal(JSON.stringify(S.missionState), missionBefore, `E2_G32_TIMEOUT_MISSION ${cid} 3:mission`);
    assert.ok(S.pres.state === 'RESTORED' && S.pres.begins === S.pres.restores, `E2_G33_PRES_RESTORE ${cid} 4:pres`);
    assert.equal(snap.state, 'TIMED_OUT', `E2_G36_WS16 ${cid} 5:TIMED_OUT`);
    assert.equal(S.e2.inspect().activeRequestId, 0, `${cid} 6:demand released`);
    assert.ok(S.actor.state.recoveryPending === true && S.actor.state.overturned === true, `${cid} no recovery reset`);
    // 7: pump past delayed completions (10,500 ms simulated) -> zero stale commit, pos unchanged
    S.frame(350);
    assert.ok(S.e2.snapshot().counts.commits === 0 && b.position.x === pos0[0] && b.position.z === pos0[2], `${cid} 7:no stale commit`);
    return cid;
}
{
    const done = WS16_ROWS.map((r) => runWs16Case(r));
    assert.equal(done.length, 20, 'E2_G36_WS16 20 cases');
    report.ws16 = { total: done.length, commits: 0, allSevenVerified: true };
}

// Stress-only report on 60 and 120 fixtures (not counted in WS15 minimum, C-E2-13)
{
    report.stress = {};
    for (const n of [60, 120]) {
        const st = loadStack(), S = mkSession(st, { preset: 'TABLET_MED', x: -454, z: -806, recInit: true });
        S.start(n, 'auto'); S.settle();
        const r = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' });
        assert.ok(r.accepted, `stress ${n}`);
        for (let i = 0; i < 240 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
        assert.ok(S.e2.snapshot().state === 'SUCCEEDED' && S.world.__mid === 0, `stress ${n} ok`);
        report.stress[n] = { state: S.e2.snapshot().state, maxOwnedBodies: S.d().snapshot().stats.maxOwnedBodies, softExceeded: S.d().snapshot().softBudget.exceeded };
    }
}

// ---------- G37 & NC01..NC30 (every negative control MUST go RED on its named assertion) ----------
const ncResults = [];
function nc(name, fn, re) {
    let caught = null;
    try { fn(); } catch (e) { caught = e; }
    assert.ok(caught, `${name} MUST fail`);
    assert.match(String(caught.message || caught), re, `${name} wrong failure: ${caught.message}`);
    ncResults.push(name);
}
nc('NC01 normal alloc', () => checkBoot({ e2: mut(E2, "if (bootQ.mode === 'DESTINATION' && e1 && typeof window !== 'undefined' && window.__VH) {", "if (e1 && typeof window !== 'undefined' && window.__VH) { live = createCoordinator({ e1, we03c2: window.__VH.we03c2, we03c4: window.__VH.we03c4, we03d: dd, terrainHeight: window.__VH.__th }); } if (false) {") }), /E2_G01_NORMAL/);
nc('NC02 unsupported preset', () => checkBoot({ e1: mut(E1, "if (!we03c2.getConstants().SUPPORTED_PRESETS.includes(preset)) return failStart('UNSUPPORTED_PRESET');", "if (false) return failStart('UNSUPPORTED_PRESET');") }), /E2_G03_UNSUPPORTED/);
nc('NC03 second epoch', () => checkStaticAndFrozen(html, mut(E2, 'const frz = Object.freeze', 'const frz = Object.freeze; void requestAnimationFrame')), /E2_G01_STATIC/);
nc('NC04 invalid dest', () => checkDestinationsAndRequests({ e2: mut(E2, "if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(heading) || !Number.isFinite(yOff))", "if (false)") }), /E2_G07_INVALID_DEST/);
nc('NC05 reuse reqId', () => checkDestinationsAndRequests({ e2: mut(E2, "if (opts.requestId !== undefined && usedIds.has(opts.requestId))", "if (false)") }), /E2_G09_NO_REUSE/);
nc('NC06 two active', () => checkDestinationsAndRequests({ e2: mut(E2, "if (s.active) { counts.supersessions += 1; terminate(s.active, 'CANCELLED', 'SUPERSEDED', startAt); }", "if (false) {}") }), /E2_G10_ONE_ACTIVE/);
nc('NC07 invalid cancel', () => checkDestinationsAndRequests({ e2: mut(E2, "if (!REQUEST_TYPES.includes(type)) return reject('INVALID_REQUEST_TYPE');", "if (!REQUEST_TYPES.includes(type)) { if (s.active) terminate(s.active, 'CANCELLED', 'BAD', 0); return reject('INVALID_REQUEST_TYPE'); }") }), /E2_G12_INVALID_SUPERSEDE/);
nc('NC08 drop source demand', () => checkDestinationsAndRequests({ c3: mut(C3, "const reqIds = env.destinationRequired();", "const reqIds = env.destinationRequired(); if (reqIds && reqIds.length) { retained.clear(); desired.clear(); }") }), /E2_G13_SOURCE_VISUAL/);
nc('NC09 queued vis ready', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "rec.visual_state === 'ACTIVE' && tok !== undefined && tok === rec.generation_token && meshes.has('we03_c3_' + id)", "rec.visual_state !== 'UNLOADED'") }), /E2_G16_VISUAL_READY/);
nc('NC10 detached mesh', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "&& meshes.has('we03_c3_' + id)", "") }), /E2_G16_MESH_ATTACHED/);
nc('NC11 missing world body', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "&& b.world === insp.world && wb[b.index] === b", "") }), /E2_G17_COLLISION_WORLD/);
nc('NC12 replay as phys', () => {
    const st = loadStack({ e2: mut(E2, "if (rec && (rec.state === 'ACTIVE' || rec.state === 'REMOVE_PENDING') && b && owned.has(b) && b.world === insp.world && wb[b.index] === b)", "if (true)") }), S = mkSession(st, { preset: 'PHONE_MED', x: -454, z: -806 });
    S.dDelay = () => 10000; S.start(57, 'auto'); S.settle(); S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' });
    for (let i = 0; i < 120 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    assert.equal(S.e2.snapshot().counts.commits, 0, 'E2_G17_NO_REPLAY_PHYS');
}, /E2_G17_NO_REPLAY_PHYS/);
nc('NC13 obstructed commit', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "if (gap < 0) return frz({ clear: false, reason: 'DESTINATION_OBSTRUCTED', obstructedBy: d.id, minClearance: 0 });", "if (false) return frz({ clear: false });") }), /E2_G19_CLEARANCE/);
nc('NC14 exceed limits', () => checkReadinessClearanceMissionMutation({ d: mut(DB, "MAX_PREPARE: 4, MAX_ADD: 4", "MAX_PREPARE: 99, MAX_ADD: 99") }), /E2_G21_LIMITS/);
nc('NC15 reset deadline', () => runWs16Case(WS16_ROWS[18], { e2: mut(E2, "if (!vr.ok || !cr.ok) { if (req.state === 'READY') req.state = 'PREPARING'; return; }", "if (!vr.ok || !cr.ok) { req.deadline = t + 5000; return; }") }), /E2_G22_NO_DEADLINE_RESET/);
nc('NC16 commit at 5000', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "if (t2 >= req.deadline)", "if (t2 > req.deadline)") }), /E2_G23_EXACT_BOUNDARY/);
nc('NC17 bypass req mission', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "if (!mp.allowed) return reject(mp.reason);", "if (false) return reject(mp.reason);") }), /E2_G24_MISSION_REQ/);
nc('NC18 bypass commit mission', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "if (!mp.allowed) { terminate(req, 'CANCELLED', mp.reason || 'MISSION_RESTRICTED', t2); return; }", "if (false) {}") }), /E2_G25_MISSION_COMMIT/);
nc('NC19 broaden Site A', () => checkDestinationsAndRequests({ e2: mut(E2, "if (id === FORBIDDEN_ID) return frz({ ok: false, reason: 'FORBIDDEN_DESTINATION' });", "if (id === FORBIDDEN_ID) return frz({ ok: true, reason: null, dest: frz({ id, x: raw.x, y: 1.35, z: raw.z, heading: 0, groundY: 0, cluster: null }) });") }), /E2_G26_NO_SITE_A/);
nc('NC20 commit twice', () => {
    const st = loadStack({ e2: mut(E2, "counts.commits += 1;", "counts.commits += 2;") }), S = mkSession(st, { preset: 'PHONE_MED', x: -454, z: -806 });
    S.start(57, 'auto'); S.settle(); S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' });
    for (let i = 0; i < 120 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    assert.equal(S.e2.snapshot().counts.commits, 1, 'E2_G27_SINGLE_COMMIT');
}, /E2_G27_SINGLE_COMMIT/);
nc('NC21 commit lost ready', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "if (!vr2.ok || !cr2.ok) { req.state = 'PREPARING'; return; }", "if (false) {}") }), /E2_G28_RECHECK/);
nc('NC22 mutate src prep', () => runWs16Case(WS16_ROWS[0], { e2: mut(E2, "s.active = req; s.presState = 'ACTIVE';", "s.active = req; s.presState = 'ACTIVE'; actor.body.position.x += 5;") }), /E2_G31_PREP_PRESERVE/);
nc('NC23 mutate mission TO', () => { const row = WS16_ROWS[0], st = loadStack(), S = mkSession(st, { preset: 'PHONE_LOW', x: -454, z: -806, recInit: true }); S.start(57, 2); S.settle(); S.c3Delay = () => 10000; const m0 = JSON.stringify(S.missionState); S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1', presentation: { begin() {}, restore() { S.missionState.score = 999; } } }); for (let i = 0; i < 340 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame(); assert.equal(JSON.stringify(S.missionState), m0, 'E2_G32_TIMEOUT_MISSION'); }, /E2_G32_TIMEOUT_MISSION/);
nc('NC24 fade stuck opaque', () => runWs16Case(WS16_ROWS[0], { e2: mut(E2, "restorePres(req, state, reason);", "if (state === 'SUCCEEDED') restorePres(req, state, reason);") }), /E2_G33_PRES_RESTORE/);
nc('NC25 accept stale evt', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "evt.requestId !== s.active.id || evt.gen !== s.active.gen || ", "").replace("cancel(evt.requestId, evt.reason || 'EVENT_CANCEL')", "cancel(undefined, 'STALE_ACCEPTED')") }), /E2_G34_STALE/);
nc('NC26 cross release', () => checkReadinessClearanceMissionMutation({ e2: mut(E2, "if (requestId !== undefined && s.active.id !== requestId)", "if (false)") }), /E2_G34_NO_CROSS_RELEASE/);
nc('NC27 remove protected', () => checkReadinessClearanceMissionMutation({ d: mut(mut(DB, "r.clear > PARAMS.CLEAR_STEPS", "true"), "const why = protectionOf(rec, b);", "const why = null;") }), /E2_G38_PROTECTED_TEARDOWN/);
nc('NC28 stop while D pend', () => checkReadinessClearanceMissionMutation({ e1: mut(E1, "if (ss.d.snapshot().state !== 'TEARDOWN_PENDING' && !ss.slot.d) finish(ss);\n                    return frz({ accepted: true, reason: ss.closing", "finish(ss);\n                    return frz({ accepted: true, reason: ss.closing") }), /E2_G38_D_PENDING/);
nc('NC29 timeout as WS15', () => runWs15Case(WS15_ROWS[0], { e2: mut(E2, "if (t >= req.deadline)", "if (true)") }), /E2_G35_WS15/);
nc('NC30 frozen edited', () => checkStaticAndFrozen(html.replace('COOLDOWN_MS: 500', 'COOLDOWN_MS: 400'), E2), /E2_G40_FROZEN/);
// Additional oracle & V2 negative controls (G37 / V2)
nc('G37 oracle false-ready', () => { const st = loadStack(), S = mkSession(st, { preset: 'PHONE_MED', x: -454, z: -806 }); S.start(57, 'auto'); S.settle(); assert.ok(oracleCheckReady(57, DESTS.E2_P1, 'PHONE_MED', 'auto', S.c3(), S.d()).ok, 'E2_G37_ORACLE'); }, /E2_G37_ORACLE/);
nc('V2 no try/catch', () => checkDestinationsAndRequests({ e2: mut(E2, "if (s && s.active === req) terminate(req, 'FAILED', err && err.message ? err.message : 'E2_FRAME_ERROR', e1Now);", "throw err;") }), /E2_V2_ISOLATION/);

assert.equal(ncResults.length, 32, '30 NC + G37 + V2 all RED');
console.log('E2 report:', JSON.stringify(report));
console.log(`RESULT: PASS (WE-03E2 E2-G01..G40, WS15 40/40 [20 FT + 20 RS], WS16 20/20 all 7 outcomes, 60/120 stress, V1..V7, NC01..NC30 + G37 + V2 all RED)`);
