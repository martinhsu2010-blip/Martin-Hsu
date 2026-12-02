// WE-03F1a (T-018F1a) deterministic cross-system stress runner (Node-only, class A, runtime allowance 0).
// Spec v1.1 + G0 binding addenda B1..B10 (D-108..D-110). Covers 32 configs x 3 seeds = 96 smoke runs, S01..S06,
// 5 F2 scenario manifests (schema only), frozen E2 subprocess (B1/B2), F1-R02, and NC01..NC23 + NC29/NC30.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { html, root, THREE, CANNON } from './traffic_harness.mjs';
import { DEFAULT_REPORT_PATH, validateReport } from './we03_f1_report_check.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const CASES = JSON.parse(fs.readFileSync(path.join(DIR, 'we03_f1_cases.json'), 'utf8'));
const PLAN_RAW = fs.readFileSync(new URL('specs/we03/fixture_plan.json', root), 'utf8'), PLAN = JSON.parse(PLAN_RAW);
const PLAN_BY_ID = new Map(PLAN.objects.map((o) => [o.id, o]));
const SW_RAW = fs.readFileSync(new URL('sw.js', root), 'utf8');
const CACHE_NAME = (SW_RAW.match(/CACHE\s*=\s*['"]([^'"]+)['"]/) || [])[1] || 'UNKNOWN';
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const D12 = { PHONE_LOW: 250, PHONE_MED: 300, TABLET_MED: 350, DESKTOP_HIGH: 500 }; // independent oracle (checked vs C4 below)
const th = () => 0, cmpId = (a, b) => (a < b ? -1 : (a > b ? 1 : 0));
const fd = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));
const sec = (n) => {
    const b = html.indexOf(`        // === ${n} BEGIN ===`), e = html.indexOf(`        // === ${n} END ===`, b);
    assert.ok(b >= 0 && e > b, `section ${n} present`);
    return html.slice(b, e + `        // === ${n} END ===`.length);
};
const S0 = {
    b: sec('WE03B-CHUNK-REGISTRY'), c1: sec('WE03C1-ASSET-REGISTRY'), c2: sec('WE03C2-FIXTURE'),
    c2b: sec('WE03C2B-REPLAY'), c3: sec('WE03C3-VISUAL-LIFECYCLE'), c4: sec('WE03C4-LOD-CONTROLLER'),
    d: sec('WE03D-COLLISION-LIFECYCLE'), e1: sec('WE03E1-PREDICTIVE-SCHEDULER'), e2: sec('WE03E2-DESTINATION-READINESS'),
};
const mut = (src, a, b) => { assert.equal(src.split(a).length, 2, `anchor once: ${a.slice(0, 60)}`); return src.replace(a, b); };
const evalCounts = Object.create(null);
let recEval = true;
const noteTok = (msg) => {
    if (!recEval || typeof msg !== 'string') return;
    const m = msg.match(/\bA-[A-Z0-9]+-\d+\b/g);
    if (m) for (const t of m) evalCounts[t] = (evalCounts[t] || 0) + 1;
};
const ck = {
    ok(v, m) { assert.ok(v, m); noteTok(m); }, equal(a, b, m) { assert.equal(a, b, m); noteTok(m); },
    deepEqual(a, b, m) { assert.deepEqual(a, b, m); noteTok(m); }, match(s, r, m) { assert.match(s, r, m); noteTok(m); },
};
function mulberry32(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffleDet(list, rng) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
}

// ---------- Loader (B9: own loader with C3/C4/D/E1/E2 overrides) & Session Helper ----------
function mkWorld() {
    const w = new CANNON.World(); w.gravity.set(0, 0, 0); w.broadphase = new CANNON.SAPBroadphase(w); w.allowSleep = true;
    const st = w.step.bind(w), ad = w.addBody.bind(w), rm = w.removeBody.bind(w); w.__mid = 0; let inStep = false;
    w.step = (...a) => { inStep = true; try { return st(...a); } finally { inStep = false; } };
    w.addBody = (b) => { if (inStep) { w.__mid += 1; return undefined; } return ad(b); };
    w.removeBody = (b) => { if (inStep) { w.__mid += 1; return undefined; } return rm(b); };
    return w;
}
function loadStack(ov = {}, search = '', o = {}) {
    const S = { ...S0, ...ov }, rafMap = new Map(), world = o.world || mkWorld(), scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.25, 1800);
    let realRaf = 0, nextId = 1, perfT = 1000;
    const vh = { THREE, CANNON, physicsWorld: world, scene, camera, renderer: { render() { return 'OK'; } }, __th: th };
    vh.STATE = { quality: o.quality || 'MED' }; vh.getActivePosition = () => ({ x: 0, y: 0, z: 0 });
    const win = { __VH: vh };
    const raf = (fn) => { realRaf += 1; const id = nextId++; rafMap.set(id, fn); return id; };
    const lsObj = { setItem() {}, getItem() { return null; }, removeItem() {} };
    const body = `'use strict';\n${S.b}\n${S.c1}\n${S.c2}\n${S.c2b}\n${S.c3}\n${S.c4}\n${S.d}\n${S.e1}\n${S.e2}\n`
        + 'return { bApi:WE03B_API, c1Api:WE03C1_API, c2Api:WE03C2_API, c2bApi:WE03C2B_API, c3Api:WE03C3_API, c4Api:WE03C4_API, dApi:WE03D_API, e1Api:WE03E1_API, e2Api:WE03E2_API };';
    const api = new Function('window', 'location', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'PROFILE', 'performance', body)(
        win, { search }, raf, (id) => rafMap.delete(id), lsObj, o.profile || 'PHONE', { now: () => perfT });
    return { ...api, win, world, scene, camera, getRealRaf: () => realRaf };
}
const mkPres = () => {
    const p = { state: 'IDLE', begins: 0, restores: 0 };
    p.begin = () => { p.begins += 1; p.state = 'OPAQUE'; }; p.restore = () => { p.restores += 1; p.state = 'RESTORED'; }; return p;
};
function mkSession(st, o = {}) {
    const world = o.world || mkWorld(), S = {
        T: 5000, preset: o.preset || 'PHONE_MED', world, frames: 0, realRaf: 0, rafCbs: [], order: [],
        c3Delay: o.c3Delay || (() => 0), dDelay: o.dDelay || (() => 0), dFault: o.dFault || (() => null),
        beforeCommit: o.beforeCommit || null, missionState: { activeJob: o.activeJob || null, score: 42 },
    };
    S.actor = st.e2Api.createTestActor(CANNON, { x: o.x ?? -20, y: 1.35, z: o.z ?? 950, heading: 0, recoveryPending: !!o.recInit, overturned: !!o.recInit });
    world.addBody(S.actor.body);
    const wrap = (api, tag) => ({ ...api, createController: (env) => api.createController({ ...env, raf: (fn) => env.raf(() => { S.order.push(tag); fn(); }) }) });
    const c3Env = {
        three: THREE, scene: st.scene, renderer: { render() { return 'OK'; } }, camera: st.camera, terrainHeight: th,
        we03: st.bApi, we03c1: st.c1Api, we03c2: st.c2Api, we03c2b: st.c2bApi, completionDelay: (...a) => S.c3Delay(...a),
    };
    S.e1 = st.e1Api.createCoordinator({
        we03: st.bApi, we03c2: st.c2Api, c3Api: wrap(st.c3Api, 'C3'), dApi: wrap(st.dApi, 'D'), lodPolicy: st.c4Api.getPolicy(),
        d12Of: (p) => st.c4Api.getConstants().PRESETS[p].D12, c3Env,
        dEnv: { CANNON, world, terrainHeight: th, we03: st.bApi, we03c2: st.c2Api, prepDelay: (...a) => S.dDelay(...a), prepFault: (...a) => S.dFault(...a) },
        getPreset: () => S.preset, getPlayerPosition: () => S.actor.body.position,
        clock: () => S.T, raf: (fn) => { S.realRaf += 1; S.rafCbs.push(fn); return S.realRaf; }, cancelRaf: () => { S.rafCbs.length = 0; },
    });
    S.pres = mkPres();
    S.missionPolicy = o.missionPolicy || { evaluate: (ctx) => (S.missionState.activeJob && ctx.type === 'FAST_TRAVEL' ? { allowed: false, reason: 'DELIVERY_ACTIVE' } : { allowed: true }) };
    S.e2 = st.e2Api.createCoordinator({
        e1: S.e1, we03c2: st.c2Api, we03c4: st.c4Api, we03d: st.dApi, terrainHeight: th, actor: S.actor, presentation: S.pres, missionPolicy: S.missionPolicy,
        clock: o.e2Clock || (() => S.T), beforeCommit: (r) => { S.order.push('E2_BC'); if (S.beforeCommit) S.beforeCommit(r); },
    });
    S.start = (count = 57, lod = 'auto') => { assert.ok(S.e1.start({ count, lod }).accepted); assert.ok(S.e2.attach().accepted); S.count = count; S.lod = lod; };
    S.frame = (n = 1, dt = 1 / 60) => {
        for (let i = 0; i < n; i++) {
            world.step(1 / 60, dt, 3); S.T += dt * 1000; S.order.length = 0;
            const cbs = S.rafCbs.splice(0); for (const fn of cbs) fn(); S.frames += 1;
        }
    };
    S.c3 = () => S.e1.inspect().c3; S.d = () => S.e1.inspect().d;
    S.settle = (max = 800) => {
        for (let i = 0; i < max; i++) {
            const s = S.e1.snapshot();
            if (s.c3 && s.c3.state === 'READY' && s.c3.queuedCount === 0 && s.c3.inflightCount === 0
                && s.c3.byState.ACTIVE >= s.c3.desiredCount - s.c3.exhaustedCount && s.d.missingRequiredCount === 0
                && s.d.pendingAddCount === 0 && s.d.preparingCount === 0) return i;
            S.frame();
        }
        assert.fail('session settle timeout');
    };
    S.teardownAll = (max = 200) => { S.e2.teardown('F1A'); for (let i = 0; i < max && S.e1.snapshot().state !== 'OFF'; i++) S.frame(); };
    return S;
}

// ---------- Shared Invariant & Oracle Assertions (used by both positive checks and NCs) ----------
const stBase = loadStack();
const DESTS = stBase.e2Api.getConstants().DESTINATIONS; // B3: from accepted E2 API, never copied
for (const [p, v] of Object.entries(D12)) ck.equal(stBase.c4Api.getConstants().PRESETS[p].D12, v, `A-FIX-01 D12 oracle mismatch ${p}`);

function validateFixtures(planObj, bApi, c2Api) {
    for (const pop of CASES.matrix.populations) {
        const ids = planObj.sets[String(pop)], seen = new Set(), canon = c2Api.getCanonicalObjects(pop);
        ck.ok(Array.isArray(ids) && ids.length === pop, `A-FIX-01 population ${pop} got ${ids && ids.length}`);
        ck.equal(canon.length, pop, `A-FIX-01 canonical ${pop}`);
        for (const id of ids) {
            ck.ok(!seen.has(id), `A-FIX-02 duplicate canonical id ${id}`); seen.add(id);
            const o = planObj.objects.find((x) => x.id === id);
            ck.ok(o && Array.isArray(o.b) && o.b.length === 4, `A-FIX-02 missing object ${id}`);
            const cx = (o.b[0] + o.b[2]) / 2, cz = (o.b[1] + o.b[3]) / 2, ex = Math.floor(cx / 128), ez = Math.floor(cz / 128);
            const ow = bApi.computeOwnerChunk({ minX: o.b[0], minZ: o.b[1], maxX: o.b[2], maxZ: o.b[3] });
            ck.ok(ow.cx === ex && ow.cz === ez && o.owner_chunk_128[0] === ex && o.owner_chunk_128[1] === ez, `A-FIX-03 owner chunk mismatch ${id}`);
            ck.equal(bApi.getParentChunkId(ow.chunk_id), `L1:${Math.floor(ex / 2)}:${Math.floor(ez / 2)}`, `A-FIX-03 parent ${id}`);
        }
    }
}
function oracleExpected(pop, dest, preset, lod) {
    const objs = PLAN.sets[String(pop)].map((id) => PLAN_BY_ID.get(id)), visR = lod === 'auto' ? D12[preset] : 300, vis = [], col = [];
    for (const o of objs) { const d = fd(o.b, dest.x, dest.z); if (d <= visR) vis.push(o.id); if (d <= 140) col.push(o.id); }
    return { vis: vis.sort(cmpId), col: col.sort(cmpId), visR };
}
function assertVisualInvariants(c3) {
    const insp = c3.inspect(); if (!insp || !insp.group) return;
    const seen = new Set();
    for (const ch of insp.group.children) {
        ck.ok(!seen.has(ch.name), `A-VIS-01 duplicate visual mesh ${ch.name}`); seen.add(ch.name);
        ck.ok(ch.geometry && ch.material, `A-VIS-02 blank mesh without geometry/material ${ch.name}`);
    }
}
function assertResourceSafety(assetReg, snap) {
    const s = snap || assetReg.snapshot();
    ck.ok(s.activeExternalHandleCount >= 0 && s.activeDependencyHandleCount >= 0, 'A-RES-01 negative resource refcount');
    ck.equal(s.disposalFailureCount, 0, 'A-RES-02 disposal failure / disposed while referenced');
}
function assertTeardownBaseline(S) {
    const e1s = S.e1.snapshot(), e2s = S.e2.snapshot(), cl = e1s.lastCleanup && e1s.lastCleanup.c3;
    ck.ok(e1s.state === 'OFF' && e2s.state === 'OFF', 'A-RES-03 session OFF');
    ck.ok(cl && cl.accepted === true && cl.outstandingHandleCount === 0 && cl.disposalFailureCount === 0, `A-RES-03 leak handles=${cl && cl.outstandingHandleCount}`);
    ck.equal(e1s.d.ownedBodyCount, 0, 'A-RES-03 D bodies baseline 0');
}
function assertCollisionInvariants(d, world) {
    const ds = d.snapshot(), di = d.inspect();
    ck.equal(ds.duplicateBodyCount, 0, 'A-COL-01 duplicate collision body');
    ck.equal(world.__mid, 0, 'A-COL-03 mutation during physics step');
    if (!di) return;
    const byId = new Map(di.byId), owned = new Set(di.owned);
    ck.equal(owned.size, byId.size, 'A-COL-01 owned/byId count mismatch');
    for (const r of di.records) {
        if (r.state === 'ACTIVE' || r.state === 'REMOVE_PENDING') {
            const b = byId.get(r.id);
            ck.ok(b && owned.has(b) && b.world === world && world.bodies[b.index] === b, `A-COL-02 body not in world.bodies ${r.id}`);
        }
    }
}
function assertHysteresis(c4Api, preset = 'PHONE_MED') {
    const pol = c4Api.getPolicy(), d12 = c4Api.getConstants().PRESETS[preset].D12;
    let lod = 1, commitAt = -1000, dir = -1, switches = 0;
    for (let i = 0; i < 100; i++) {
        const d = i & 1 ? d12 * 0.96 : d12 * 1.04, t = i * 600;
        const dec = pol.select(preset, lod, d, d, t, commitAt, dir);
        if (dec.target !== lod) { switches += 1; dir = dec.target < lod ? -1 : 1; lod = dec.target; commitAt = t; }
    }
    ck.equal(switches, 0, `A-LOD-01 unintended hysteresis switches=${switches}`);
}
function assertSingleEpoch(S, frames = 20) {
    const r0 = S.realRaf, f0 = S.e1.snapshot().stats.frames;
    S.frame(frames);
    const df = S.e1.snapshot().stats.frames - f0, dr = S.realRaf - r0;
    ck.ok(df === frames && dr <= frames + 1, `A-SCH-02 duplicate epoch rafs=${dr} frames=${df}`);
}

// ---------- 96 Deterministic Smoke Runs (32 configs x 3 seeds, B4/B5/B6) ----------
function runSmoke(pop, preset, lodMode, seed, ov = {}) {
    const fixedLod = lodMode === 'fixed' ? CASES.matrix.fixedLodBySeed[String(seed)] : null, lod = lodMode === 'auto' ? 'auto' : fixedLod;
    const rng = mulberry32(seed), evOrder = shuffleDet(CASES.matrix.reorderableEvents, rng);
    const compOrder = shuffleDet([10, 25, 45, 65], rng), staleOrder = shuffleDet(['STALE_COMMIT', 'STALE_CANCEL', 'STALE_GEN', 'STALE_SID'], rng);
    const fp = `${evOrder.join(',')}|${compOrder.join(',')}|${staleOrder.join(',')}`;
    const st = loadStack(ov), S = mkSession(st, { preset, x: -20, z: 950, recInit: true });
    S.start(pop, lod); S.settle();
    const obs = { boundarySweep: 0, boundaryCrossings: 0, reversals: 0, lifecycleCycles: 0, staleEvents: 0, hysteresisOscillations: 0 };
    const b = S.actor.body, seenChunk = { cx: st.bApi.worldToChunkIndex(b.position.x), cz: st.bApi.worldToChunkIndex(b.position.z) };
    let prevDir = null, crossedPos = false, crossedNeg = false, peak = { meshes: 0, bodies: 0, shapes: 0, handles: 0 };
    const stepMove = (nx, nz, frames = 2) => {
        const dx = nx - b.position.x, dz = nz - b.position.z, len = Math.hypot(dx, dz);
        if (len > 1) { const ux = dx / len, uz = dz / len; if (prevDir && prevDir[0] * ux + prevDir[1] * uz <= -0.5) obs.reversals += 1; prevDir = [ux, uz]; }
        b.position.set(nx, 1.35, nz); b.previousPosition.set(nx, 1.35, nz); S.frame(frames);
        const cx = st.bApi.worldToChunkIndex(nx), cz = st.bApi.worldToChunkIndex(nz);
        if (cx !== seenChunk.cx || cz !== seenChunk.cz) {
            obs.boundaryCrossings += 1; if (cx > 0) crossedPos = true; if (cx < 0) crossedNeg = true; seenChunk.cx = cx; seenChunk.cz = cz;
        }
        assertVisualInvariants(S.c3()); assertCollisionInvariants(S.d(), S.world); assertResourceSafety(S.c3().inspect().assetReg);
        const cs = S.c3().snapshot(), ds = S.d().snapshot();
        peak.meshes = Math.max(peak.meshes, cs.attachedMeshCount); peak.bodies = Math.max(peak.bodies, ds.ownedBodyCount);
        peak.shapes = Math.max(peak.shapes, ds.ownedShapeCount); peak.handles = Math.max(peak.handles, cs.activeHandleCount);
    };
    for (const [x, z] of [[60, 950], [160, 950], [20, 950], [-150, 950], [10, 950], [145, 950]]) stepMove(x, z, 2);
    if (crossedPos && crossedNeg) obs.boundarySweep = 1;
    const d12 = lodMode === 'auto' ? D12[preset] : 300;
    for (const ev of evOrder) {
        if (ev === 'EV_STALE_E2') {
            const st0 = S.e2.snapshot().counts.staleEvents, batch = staleOrder.slice(0, 2);
            for (const kind of batch) {
                const r = S.e2.processEvent({ kind: kind === 'STALE_CANCEL' ? 'CANCEL' : 'COMMIT', sessionId: kind === 'STALE_SID' ? 999 : S.e1.snapshot().sessionId, requestId: 999, gen: 99 });
                ck.ok(r.accepted === false && r.reason === 'STALE_EVENT', 'A-STALE-01 stale E2 event rejected');
            }
            const dSt = S.e2.snapshot().counts.staleEvents - st0;
            ck.equal(dSt, batch.length, 'A-STALE-01 staleEvents counter increased'); obs.staleEvents += dSt;
        } else if (ev === 'EV_STALE_C3') {
            const sc0 = S.c3().snapshot().stats.staleCompletions;
            stepMove(1800, 1800, 1);
            for (let k = 0; k < 250 && (S.c3().snapshot().attachedMeshCount > 0 || S.c3().snapshot().inflightCount > 0); k++) S.frame();
            S.c3Delay = () => 500; stepMove(108, 1013, 18); stepMove(1800, 1800, 40); S.c3Delay = () => 0;
            const dSc = S.c3().snapshot().stats.staleCompletions - sc0;
            ck.ok(dSc > 0, 'A-STALE-01 C3 stale completion observed'); obs.staleEvents += dSc;
        } else if (ev === 'EV_HYST_1' || ev === 'EV_HYST_2') {
            stepMove(108 + d12 * 0.94, 1013, 2); stepMove(108 + d12 * 1.06, 1013, 2); obs.hysteresisOscillations += 1;
        } else if (ev === 'EV_COMP_V') { S.c3Delay = () => compOrder[0]; stepMove(108, 1013, 3); S.c3Delay = () => 0; }
        else if (ev === 'EV_COMP_D') { S.dDelay = () => compOrder[1]; stepMove(-20, 950, 3); S.dDelay = () => 0; }
    }
    if (lodMode === 'auto') assertHysteresis(st.c4Api, preset);
    else ck.equal(S.c3().snapshot().fixedLod, fixedLod, 'A-LOD-01 fixed LOD preserved');
    for (let cyc = 0; cyc < 2; cyc++) {
        stepMove(108, 1013, 1); for (let k = 0; k < 60 && S.c3().snapshot().attachedMeshCount === 0; k++) S.frame();
        S.settle(); const loaded = S.c3().snapshot().attachedMeshCount;
        stepMove(1800, 1800, 1); for (let k = 0; k < 250 && S.c3().snapshot().attachedMeshCount > 0; k++) S.frame();
        if (loaded > 0 && S.c3().snapshot().attachedMeshCount === 0) obs.lifecycleCycles += 1;
    }
    const pm = CASES.workloadMinimums.perRun;
    ck.ok(obs.boundarySweep >= pm.boundarySweep && obs.boundaryCrossings >= pm.boundaryCrossings, 'A-CNT-01 boundary sweep/crossings');
    ck.ok(obs.reversals >= pm.reversals, 'A-CNT-02 reversals');
    ck.ok(obs.lifecycleCycles >= pm.lifecycleCycles, 'A-CNT-03 lifecycle cycles');
    ck.ok(obs.staleEvents >= pm.staleEvents, 'A-CNT-04 stale events');
    ck.ok(obs.hysteresisOscillations >= pm.hysteresisOscillations, 'A-CNT-05 hysteresis oscillations');
    assertSingleEpoch(S, 6); S.teardownAll(); assertTeardownBaseline(S);
    return {
        id: `SMK_${pop}_${preset}_${lodMode.toUpperCase()}${fixedLod !== null ? fixedLod : ''}_S${seed}`,
        population: pop, preset, lodMode, fixedLod, seed, scenarioId: 'S01-S06', clockMode: 'INJECTED_MONOTONIC_AND_SIM',
        capacityClass: pop <= 57 ? 'FUNCTIONAL' : 'STRESS', fingerprint: fp, observed: obs, peak, status: 'PASS',
    };
}

// ---------- Cross-System Scenarios (S03 High-Speed/Scheduler/Protected, S04/S05), F1-R02, F2, E2 ----------
function checkHighSpeedTraversal() { // R1-1: real moving-actor S03 traversal at F2-S03 manifest speeds (82 & 167.36 m/s)
    const m = CASES.f2Manifests.find((x) => x.scenarioId === 'F2-S03');
    const speeds = m.speedsMps, runs = [];
    for (const speed of speeds) {
        const st = loadStack(), S = mkSession(st, { preset: 'PHONE_MED', x: m.initialState.x, z: m.initialState.z });
        S.start(57, 'auto'); S.settle();
        const x0 = S.actor.body.position.x, steps = speed > 120 ? 90 : 120;
        let peakBodies = 0, peakMeshes = 0, maxPreload = 0, dBeforeC3 = 0;
        for (let i = 0; i < steps; i++) {
            const r0 = S.realRaf; S.actor.body.velocity.set(speed, 0, 0); S.frame(1, 1 / 60);
            const v = S.actor.body.velocity, spd = Math.hypot(v.x, v.y, v.z);
            ck.ok(Number.isFinite(spd) && spd > 0, `A-COL-02 finite velocity at ${speed} m/s`);
            assertCollisionInvariants(S.d(), S.world); assertVisualInvariants(S.c3()); assertResourceSafety(S.c3().inspect().assetReg);
            const iD = S.order.indexOf('D'), iC = S.order.indexOf('C3');
            ck.ok(iD === 0 && (iC < 0 || iD < iC), `A-SCH-01 D must tick before C3 at ${speed} m/s`);
            if (iC > iD) dBeforeC3 += 1;
            ck.ok(S.realRaf - r0 <= 1, `A-SCH-02 single epoch at ${speed} m/s`);
            const ds = S.d().snapshot(), cs = S.c3().snapshot(), e1s = S.e1.snapshot();
            ck.equal(ds.stats.ownershipViolations, 0, `A-COL-04 ownership violation at ${speed} m/s`);
            peakBodies = Math.max(peakBodies, ds.ownedBodyCount); peakMeshes = Math.max(peakMeshes, cs.attachedMeshCount);
            maxPreload = Math.max(maxPreload, (e1s.prediction && e1s.prediction.preloadM) || 0);
        }
        const disp = S.actor.body.position.x - x0;
        ck.ok(disp >= speed * (steps / 60) * 0.9 && peakBodies > 0 && maxPreload > 0, `A-COL-02 S03 pass disp=${disp} speed=${speed}`);
        S.actor.body.velocity.set(0, 0, 0); S.settle(); S.teardownAll(); assertTeardownBaseline(S);
        runs.push({ speedMps: speed, steps, displacementM: Number(disp.toFixed(2)), peakBodies, peakMeshes, maxPreloadM: Number(maxPreload.toFixed(2)), dBeforeC3 });
    }
    return { scenarioId: 'S03', speedsMps: speeds, runs };
}
function checkSchedulerPriority(ov = {}) {
    const st = loadStack(ov), reqDest = oracleExpected(57, DESTS.E2_P1, 'PHONE_MED', 'auto').vis, reqSet = new Set(reqDest);
    const reqIds = [reqDest[0], reqDest[1]], specIds = [PLAN.sets['57'].find((id) => !reqSet.has(id) && fd(PLAN_BY_ID.get(id).b, -454, -806) > 800)];
    let T = 5000;
    const ctl = st.c3Api.createController({
        three: THREE, scene: new THREE.Scene(), renderer: { render() {} }, camera: st.camera, terrainHeight: th,
        we03: st.bApi, we03c1: st.c1Api, we03c2: st.c2Api, we03c2b: st.c2bApi, getPreset: () => 'PHONE_MED',
        getPlayerPosition: () => ({ x: 5000, z: 5000 }), clock: () => (T += 0.2), completionDelay: () => 500,
        speculative: () => specIds, destinationRequired: () => reqIds,
    });
    ctl.start({ count: 57, lod: 2 }); for (let i = 0; i < 400 && ctl.snapshot().state !== 'READY'; i++) { T += 16; ctl.tick(); }
    T += 300; ctl.tick(); const reg = ctl.inspect().chunkReg;
    ck.ok(reg.getObject(reqIds[0]).visual_state === 'LOADING' && reg.getObject(reqIds[1]).visual_state === 'LOADING'
        && reg.getObject(specIds[0]).visual_state === 'QUEUED', 'A-SCH-01 required initial must start before speculative');
    ctl.teardown('SCH');
}
function checkProtectedTeardown(ov = {}) {
    const st = loadStack(ov), S = mkSession(st, { preset: 'PHONE_MED', x: 108, z: 1013 });
    S.start(57, 'auto'); S.settle();
    const anyBody = S.d().inspect().owned[0]; assert.ok(anyBody);
    S.actor.body.position.set(anyBody.position.x, anyBody.position.y, anyBody.position.z);
    S.e1.teardown('PROT'); S.frame(10);
    ck.ok(S.d().inspect().owned.includes(anyBody) && S.world.bodies.includes(anyBody)
        && S.e1.snapshot().state === 'TEARDOWN_PENDING', 'A-COL-04 protected body removed early');
    S.actor.body.position.set(1800, 1.35, 1800); S.teardownAll();
}
function checkDestinationCommit(ov = {}, expectDual = false) {
    const st = loadStack(ov), S = mkSession(st, { preset: 'PHONE_MED', x: -454, z: -806, recInit: true });
    S.start(57, 'auto'); S.settle(); S.c3Delay = () => 600;
    const r1 = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' }); assert.ok(r1.accepted); S.frame(10);
    ck.equal(S.e2.snapshot().counts.commits, 0, 'A-DST-01 unready destination committed');
    S.c3Delay = () => 0; for (let i = 0; i < 200 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    ck.equal(S.e2.snapshot().counts.commits, 1, 'A-DST-02 commit count must equal 1');
    ck.equal(S.pres.state, 'RESTORED', 'A-DST-06 presentation restored');
    ck.equal(S.missionState.score, 42, 'A-DST-07 mission state preserved');
    if (expectDual) {
        const r2 = S.e2.request({ type: 'RESPAWN', destination: 'E2_N1' }); assert.ok(r2.accepted);
        for (let i = 0; i < 200 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
        ck.ok(S.e2.snapshot().state === 'SUCCEEDED' && !S.actor.state.recoveryPending && !S.actor.state.overturned, 'A-DST-01 respawn ok');
    }
    S.teardownAll();
}
function checkDeadlineAndTimeout(ov = {}, missionMut = false) {
    const st = loadStack(ov), S = mkSession(st, { preset: 'PHONE_MED', x: -454, z: -806, recInit: true });
    S.start(57, 'auto'); S.settle();
    const pos0 = [S.actor.body.position.x, S.actor.body.position.y, S.actor.body.position.z], m0 = JSON.stringify(S.missionState);
    S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' }); S.beforeCommit = (r) => { S.T = r.deadline; };
    for (let i = 0; i < 200 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame(); S.beforeCommit = null;
    ck.ok(S.e2.snapshot().state === 'TIMED_OUT' && S.e2.snapshot().counts.commits === 0, 'A-DST-03 commit at exact 5000ms deadline');
    ck.deepEqual([S.actor.body.position.x, S.actor.body.position.y, S.actor.body.position.z], pos0, 'A-DST-05 source mutated on timeout');
    ck.equal(S.pres.state, 'RESTORED', 'A-DST-06 presentation not restored on timeout');
    S.c3Delay = () => 10000;
    const pres2 = { begin() {}, restore() { if (missionMut) S.missionState.score = 999; } };
    S.e2.request({ type: 'RESPAWN', destination: 'E2_N1', presentation: pres2 });
    for (let i = 0; i < 340 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame();
    ck.equal(S.e2.snapshot().state, 'TIMED_OUT', 'A-DST-03 withheld timeout');
    ck.equal(JSON.stringify(S.missionState), m0, 'A-DST-07 mission mutated on timeout');
    ck.deepEqual([S.actor.body.position.x, S.actor.body.position.y, S.actor.body.position.z], pos0, 'A-DST-05 source preserved');
    S.teardownAll();
}
function checkDestinationStale(ov = {}) {
    const st = loadStack(ov), S = mkSession(st, { preset: 'PHONE_MED', x: -454, z: -806 });
    S.start(57, 'auto'); S.settle(); S.c3Delay = () => 400;
    const r1 = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' }), r2 = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_N1' });
    const st0 = S.e2.snapshot().counts.staleEvents;
    const rc = S.e2.processEvent({ kind: 'COMMIT', sessionId: r1.sessionId, requestId: r1.requestId, gen: r1.requestGen });
    const rx = S.e2.processEvent({ kind: 'CANCEL', sessionId: r1.sessionId, requestId: r1.requestId, gen: r1.requestGen });
    ck.ok(rc.accepted === false && rc.reason === 'STALE_EVENT', 'A-DST-04 stale dest commit rejected');
    ck.ok(rx.accepted === false && rx.reason === 'STALE_EVENT', 'A-DST-04 stale cancel rejected');
    ck.equal(S.e2.snapshot().counts.staleEvents - st0, 2, 'A-DST-04 staleEvents counter incremented');
    ck.equal(S.e2.snapshot().requestId, r2.requestId, 'A-DST-04 active request preserved');
    S.teardownAll();
}
function checkF1R02() { // B10: REMOVE_PENDING on 57/PHONE_MED/auto -> E2_P1 (14 collision ids)
    const st = loadStack(), S = mkSession(st, { preset: 'PHONE_MED', x: -454, z: -806 });
    S.start(57, 'auto'); S.settle();
    const expCol = oracleExpected(57, DESTS.E2_P1, 'PHONE_MED', 'auto').col; assert.equal(expCol.length, 14, 'F1-R02 14 expected');
    const inWorldAll = () => {
        const di = S.d().inspect(), byId = new Map(di.byId), rec = new Map(di.records.map((r) => [r.id, r]));
        return expCol.map((id) => { const b = byId.get(id); return { id, st: rec.get(id).state, inW: !!(b && b.world === S.world && S.world.bodies[b.index] === b) }; });
    };
    S.c3Delay = () => 10000; const rA = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' }); assert.ok(rA.accepted);
    for (let i = 0; i < 40 && !inWorldAll().every((x) => x.st === 'ACTIVE' && x.inW); i++) S.frame();
    ck.ok(inWorldAll().every((x) => x.st === 'ACTIVE' && x.inW), 'A-R02-01 pre-cancel ACTIVE');
    assert.ok(S.e2.cancel(rA.requestId).accepted); S.frame(1); const rp = inWorldAll();
    ck.ok(rp.every((x) => x.st === 'REMOVE_PENDING' && x.inW), 'A-R02-03 REMOVE_PENDING retained in world.bodies');
    S.c3Delay = () => 0; let atCommit = null; S.beforeCommit = () => { atCommit = inWorldAll(); };
    const rB = S.e2.request({ type: 'FAST_TRAVEL', destination: 'E2_P1' }); assert.ok(rB.accepted);
    for (let i = 0; i < 120 && S.e2.snapshot().state === 'PREPARING'; i++) S.frame(); S.beforeCommit = null;
    ck.ok(S.e2.snapshot().state === 'SUCCEEDED' && atCommit && atCommit.every((x) => x.inW), 'A-R02-01 all 14 bodies in world.bodies at commit');
    S.frame(150); ck.ok(inWorldAll().every((x) => x.st === 'ACTIVE' && x.inW), 'A-R02-02 all 14 bodies remain +150 frames after handover');
    ck.ok(S.world.__mid === 0 && S.d().snapshot().stats.ownershipViolations === 0, 'A-R02-04 no false readiness or protected removal');
    S.teardownAll();
    return { id: 'F1-R02', collisionCount: expCol.length, removePendingObserved: rp.length, handoverFrames: 150 };
}
function checkF2Manifests() {
    const validRoutes = new Set([...stBase.c2bApi.listScenarios().map((s) => s.name), ...Object.keys(DESTS)]), out = [];
    for (const m of CASES.f2Manifests) {
        ck.ok(/^F2-S0[1-5]$/.test(m.scenarioId) && m.durationSec >= 60 && typeof m.clockDomain === 'string' && m.clockDomain.length > 0, `A-SCN-02 ${m.scenarioId}`);
        ck.ok(m.fixturePopulations.every((p) => CASES.matrix.populations.includes(p)) && m.presets.every((p) => CASES.matrix.presets.includes(p)), `A-SCN-02 ${m.scenarioId}`);
        ck.ok(m.routeRefs.length > 0 && m.routeRefs.every((r) => validRoutes.has(r)), `A-SCN-02 routes ${m.scenarioId}`);
        const ev = m.orderedEvents;
        ck.ok(ev.length >= 3 && ev.every((e, i) => e.atSec >= 0 && e.atSec <= m.durationSec && (i === 0 || e.atSec >= ev[i - 1].atSec)), `A-SCN-02 ev ${m.scenarioId}`);
        ck.ok(Array.isArray(m.expectedInvariants) && m.expectedInvariants.length >= 3, `A-SCN-02 inv ${m.scenarioId}`);
        out.push({ scenarioId: m.scenarioId, durationSec: m.durationSec, schemaOnly: true, executedAsPerformanceRun: false, valid: true });
    }
    ck.equal(out.length, 5, 'A-SCN-02 exactly 5 F2 manifests');
    return out;
}
function runFrozenE2Subprocess() { // B1/B2: unmodified E2 script as subprocess
    for (const sha of ['0304b69', '12ee42e']) {
        if (spawnSync('git', ['cat-file', '-e', `${sha}:index.html`], { cwd: root }).status !== 0) {
            throw new Error(`PREREQUISITE_ERROR A-E2-01 missing git history for ${sha} (fetch-depth: 0 required)`);
        }
    }
    const r = spawnSync(process.execPath, ['tools/test/we03_e2_destination_readiness_check.mjs'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 });
    ck.equal(r.status, 0, `A-E2-01 E2 subprocess exit=${r.status} stderr=${r.stderr}`);
    ck.equal(r.stderr, '', `A-E2-01 E2 subprocess non-empty stderr: ${r.stderr}`);
    ck.match(r.stdout, /^RESULT: PASS/m, 'A-E2-01 missing terminal RESULT: PASS');
    const matches = [...r.stdout.matchAll(/^E2 report: (\{[^\r\n]*\})\r?$/gm)];
    ck.equal(matches.length, 1, `A-E2-02 expected 1 E2 report line, got ${matches.length}`);
    const parsed = JSON.parse(matches[0][1]), w15 = parsed.ws15, w16 = parsed.ws16;
    ck.ok(w15 && w15.total === 40 && w15.ft === 20 && w15.rs === 20 && w15.unready === 0 && w15.dup === 0, `A-E2-03 WS15 mismatch ${JSON.stringify(w15)}`);
    ck.ok(w16 && w16.total === 20 && w16.commits === 0 && w16.allSevenVerified === true, `A-E2-04 WS16 mismatch ${JSON.stringify(w16)}`);
    return { exitCode: r.status, report: parsed };
}

// ---------- Negative Controls NC01..NC23 + NC29/NC30 (positive control -> targeted RED with token regexp) ----------
function runNc(id, posFn, negFn) {
    const spec = CASES.negativeControls.find((x) => x.id === id), tokRe = new RegExp(`\\b${spec.expectedAssertion}\\b`);
    let err = null; recEval = false;
    try { posFn(); try { negFn(); } catch (e) { err = e; } } finally { recEval = true; }
    const msg = err ? String(err.message || err) : '', isAssert = err && (err.code === 'ERR_ASSERTION' || err.name === 'AssertionError');
    ck.ok(Boolean(isAssert && tokRe.test(msg)), `A-NC-01 ${id} expected ${spec.expectedAssertion}, got ${err ? `${err.name}: ${msg}` : 'NO_ERROR'}`);
    return { id, defect: spec.defect, method: spec.method, positiveControl: 'PASS', expectedAssertion: spec.expectedAssertion,
        observedAssertion: spec.expectedAssertion, regexp: tokRe.toString(), status: 'RED', evidence: msg.slice(0, 140) };
}
function runCoreNcs() {
    const out = [], clonePlan = () => JSON.parse(PLAN_RAW), vf = (p) => validateFixtures(p, stBase.bApi, stBase.c2Api);
    out.push(runNc('NC01', () => vf(PLAN), () => { const p = clonePlan(); p.sets['40'].pop(); vf(p); }));
    out.push(runNc('NC02', () => vf(PLAN), () => { const p = clonePlan(); p.sets['40'][1] = p.sets['40'][0]; vf(p); }));
    out.push(runNc('NC03', () => vf(PLAN), () => { const p = clonePlan(); p.objects[0].owner_chunk_128 = [99, 99]; vf(p); }));
    out.push(runNc('NC04', () => { const S = mkSession(loadStack()); S.start(40, 2); S.settle(); assertVisualInvariants(S.c3()); S.teardownAll(); }, () => {
        const S = mkSession(loadStack()); S.start(40, 2); S.settle(); const g = S.c3().inspect().group;
        const dup = new THREE.Mesh(g.children[0].geometry, g.children[0].material); dup.name = g.children[0].name; g.add(dup); assertVisualInvariants(S.c3());
    }));
    const staleVisCheck = (ov = {}) => {
        const S = mkSession(loadStack(ov), { x: 108, z: 1013 }); S.c3Delay = () => 400; S.start(40, 2); S.frame(30);
        S.actor.body.position.set(1800, 1.35, 1800); S.frame(40);
        ck.ok(S.c3().snapshot().stats.staleCompletions > 0 && S.c3().snapshot().attachedMeshCount === 0, 'A-STALE-01 stale visual'); S.teardownAll();
    };
    out.push(runNc('NC05', () => staleVisCheck(), () => staleVisCheck({
        c3: mut(mut(S0.c3, 'if (c.sid !== s.sid || s.loading.get(c.id) !== c.token) return stale();', 'if (false) return stale();'),
            "if (!s.chunkReg.completeVisualEvent(c.id, 'READY', c.token).accepted) return stale();", "s.chunkReg.completeVisualEvent(c.id, 'READY', c.token);"),
    })));
    out.push(runNc('NC06', () => { const S = mkSession(loadStack(), { x: 108, z: 1013 }); S.start(57, 'auto'); S.settle(); S.frame(40); assertVisualInvariants(S.c3()); S.teardownAll(); }, () => {
        const S = mkSession(loadStack({ c3: mut(S0.c3, 'e.mesh.geometry = c.geom;', 'e.mesh.geometry = null;') }), { x: 108, z: 1013 });
        S.start(57, 'auto'); S.settle(); S.frame(40); assertVisualInvariants(S.c3());
    }));
    out.push(runNc('NC07', () => assertHysteresis(stBase.c4Api), () => assertHysteresis(loadStack({ c4: mut(S0.c4, 'HYST_UP: 0.9, HYST_DOWN: 1.1', 'HYST_UP: 1.0, HYST_DOWN: 1.0') }).c4Api)));
    out.push(runNc('NC08', () => assertResourceSafety(null, { activeExternalHandleCount: 0, activeDependencyHandleCount: 0, disposalFailureCount: 0 }),
        () => assertResourceSafety(null, { activeExternalHandleCount: -1, activeDependencyHandleCount: 0, disposalFailureCount: 0 })));
    out.push(runNc('NC09', () => assertResourceSafety(null, { activeExternalHandleCount: 1, activeDependencyHandleCount: 0, disposalFailureCount: 0 }),
        () => assertResourceSafety(null, { activeExternalHandleCount: 1, activeDependencyHandleCount: 0, disposalFailureCount: 1 })));
    const leakCheck = (ov = {}) => {
        const S = mkSession(loadStack(ov), { x: 108, z: 1013 }); S.start(40, 2); S.settle();
        S.actor.body.position.set(1800, 1.35, 1800); S.frame(80); S.teardownAll(); assertTeardownBaseline(S);
    };
    const nc10A = "s.group.remove(e.mesh); // detach first, then release this generation's own handles\n                    s.live.delete(id); releaseEntry(e);";
    out.push(runNc('NC10', () => leakCheck(), () => leakCheck({ c3: mut(S0.c3, nc10A, 's.group.remove(e.mesh);\n                    s.live.delete(id);') })));
    out.push(runNc('NC11', () => { const S = mkSession(loadStack(), { x: 108, z: 1013 }); S.start(40, 2); S.settle(); assertCollisionInvariants(S.d(), S.world); S.teardownAll(); }, () => {
        const S = mkSession(loadStack(), { x: 108, z: 1013 }); S.start(40, 2); S.settle();
        assertCollisionInvariants({ snapshot: () => ({ duplicateBodyCount: 1 }), inspect: () => S.d().inspect() }, S.world);
    }));
    out.push(runNc('NC12', () => { const S = mkSession(loadStack(), { x: 108, z: 1013 }); S.start(40, 2); S.frame(15); assertCollisionInvariants(S.d(), S.world); S.teardownAll(); }, () => {
        const dm = mut(mut(S0.d, 'try { world.addBody(b); } catch (e) { ok = false; }', 'ok = true;'), 'if (!ok || b.world !== world || world.bodies.indexOf(b) < 0)', 'if (false)');
        const S = mkSession(loadStack({ d: dm }), { x: 108, z: 1013 }); S.start(40, 2); S.frame(15); assertCollisionInvariants(S.d(), S.world);
    }));
    out.push(runNc('NC13', () => { const S = mkSession(loadStack()); S.start(40, 2); S.frame(5); assertCollisionInvariants(S.d(), S.world); S.teardownAll(); }, () => {
        const S = mkSession(loadStack()); S.start(40, 2); S.frame(5);
        S.world.addEventListener('postStep', () => { S.world.addBody(new CANNON.Body({ mass: 0 })); }); S.frame(2); assertCollisionInvariants(S.d(), S.world);
    }));
    out.push(runNc('NC14', () => checkProtectedTeardown(),
        () => checkProtectedTeardown({ d: mut(mut(S0.d, 'r.clear > PARAMS.CLEAR_STEPS', 'true'), 'const why = protectionOf(rec, b);', 'const why = null;') })));
    out.push(runNc('NC15', () => checkSchedulerPriority(), () => checkSchedulerPriority({
        c3: mut(mut(S0.c3, 'if (s.req && s.req.has(ia) !== s.req.has(ib)) return s.req.has(ia) ? -1 : 1;', 'if (s.req && s.req.has(ia) !== s.req.has(ib)) return s.req.has(ia) ? 1 : -1;'),
            'if (s.req) while (cand.length && !s.req.has(cand[cand.length - 1][0])) cand.pop();', ''),
    })));
    out.push(runNc('NC16', () => { const S = mkSession(loadStack()); S.start(40, 2); S.settle(); assertSingleEpoch(S, 10); S.teardownAll(); }, () => {
        const e1m = mut(S0.e1, "if (s === ss && (ss.state === 'RUNNING' || ss.state === 'TEARDOWN_PENDING') && !ss.rafId) ss.rafId = raf(() => frame(ss));",
            "if (s === ss && (ss.state === 'RUNNING' || ss.state === 'TEARDOWN_PENDING') && !ss.rafId) { raf(() => {}); ss.rafId = raf(() => frame(ss)); }");
        const S = mkSession(loadStack({ e1: e1m })); S.start(40, 2); S.frame(10); assertSingleEpoch(S, 10);
    }));
    const nc17A = "if (!vr.ok || !cr.ok) { if (req.state === 'READY') req.state = 'PREPARING'; return; }";
    out.push(runNc('NC17', () => checkDestinationCommit(), () => checkDestinationCommit({ e2: mut(mut(S0.e2, nc17A, ''), "if (!vr2.ok || !cr2.ok) { req.state = 'PREPARING'; return; }", '') })));
    out.push(runNc('NC18', () => checkDestinationCommit(), () => checkDestinationCommit({ e2: mut(S0.e2, 'counts.commits += 1;', 'counts.commits += 2;') })));
    out.push(runNc('NC19', () => checkDeadlineAndTimeout(), () => checkDeadlineAndTimeout({ e2: mut(S0.e2, 'if (t2 >= req.deadline)', 'if (t2 > req.deadline)') })));
    out.push(runNc('NC20', () => checkDestinationStale(),
        () => checkDestinationStale({ e2: mut(S0.e2, 'evt.requestId !== s.active.id || evt.gen !== s.active.gen || ', '').replace("reject('COMMIT_FRAME_ONLY')", 'frz({ accepted: true })') })));
    out.push(runNc('NC21', () => checkDeadlineAndTimeout(),
        () => checkDeadlineAndTimeout({ e2: mut(S0.e2, "if (state === 'TIMED_OUT') counts.timeouts += 1;", "if (state === 'TIMED_OUT') { counts.timeouts += 1; req.actor.body.position.x += 5; }") })));
    out.push(runNc('NC22', () => checkDeadlineAndTimeout(),
        () => checkDeadlineAndTimeout({ e2: mut(S0.e2, 'restorePres(req, state, reason);', "if (state === 'SUCCEEDED') restorePres(req, state, reason);") })));
    out.push(runNc('NC23', () => checkDeadlineAndTimeout({}, false), () => checkDeadlineAndTimeout({}, true)));
    return out;
}

// ---------- Main Execution ----------
validateFixtures(PLAN, stBase.bApi, stBase.c2Api);
const smokeRuns = [], byConfig = new Map(), M = CASES.matrix;
for (const pop of M.populations) for (const pr of M.presets) for (const lm of M.lodModes) {
    const fps = [];
    for (const sd of M.seeds) { const res = runSmoke(pop, pr, lm, sd); smokeRuns.push(res); fps.push(res.fingerprint); }
    ck.ok(new Set(fps).size === 3, `A-DET-02 pairwise distinct fingerprints for ${pop}/${pr}/${lm}`);
    byConfig.set(`${pop}/${pr}/${lm}`, fps);
}
ck.equal(byConfig.size, 32, 'A-MAT-01 32 configurations');
ck.equal(smokeRuns.length, 96, 'A-MAT-02 96 smoke runs');
const repRun = runSmoke(57, 'PHONE_MED', 'auto', 1801), origRun = smokeRuns.find((r) => r.id === repRun.id);
ck.ok(repRun.fingerprint === origRun.fingerprint && JSON.stringify(repRun.observed) === JSON.stringify(origRun.observed), 'A-DET-01 same-seed reproduction');
const s03HighSpeed = checkHighSpeedTraversal();
checkSchedulerPriority(); checkProtectedTeardown(); checkDestinationCommit({}, true); checkDeadlineAndTimeout(); checkDestinationStale();
const f2Manifests = checkF2Manifests(), f1r02 = checkF1R02(), e2Sub = runFrozenE2Subprocess();

let integrity = null, integOk = false;
if (process.env.F1_INTEGRITY_JSON) {
    integrity = JSON.parse(fs.readFileSync(process.env.F1_INTEGRITY_JSON, 'utf8'));
    const idxEq = Array.isArray(integrity.index_sha256) && integrity.index_sha256[0] === integrity.index_sha256[1];
    const swEq = Array.isArray(integrity.sw_sha256) && integrity.sw_sha256[0] === integrity.sw_sha256[1];
    integOk = integrity.scope_ok === true && integrity.runtime_ok === true && integrity.world_ok === true && idxEq && swEq;
    if (integrity.scope_ok === true) { noteTok('A-SCOPE-01'); noteTok('A-SCOPE-02'); }
    if (integrity.runtime_ok === true && idxEq && swEq) { noteTok('A-RUNTIME-01'); noteTok('A-RUNTIME-02'); }
}
const INT_GATES = new Set(['F1-G01', 'F1-G02', 'F1-G29']);
const deriveStatus = (ids, phase, isInt = false) => (phase === 'f1b' || (isInt && !integrity)
    ? 'NOT_RUN' : (isInt && !integOk ? 'FAIL' : (ids.every((id) => (evalCounts[id] || 0) > 0) ? 'PASS' : 'FAIL')));
const gitSha = (rev) => { try { return execFileSync('git', ['rev-parse', rev], { cwd: root, encoding: 'utf8' }).trim(); } catch { return null; } };
const headSha = (integrity && integrity.head_sha) || gitSha('HEAD') || '0'.repeat(40);
const baseSha = (integrity && integrity.base_sha) || gitSha('origin/main') || headSha;
const workloadTotals = { boundarySweep: 0, boundaryCrossings: 0, reversals: 0, lifecycleCycles: 0, staleEvents: 0, hysteresisOscillations: 0 };
for (const r of smokeRuns) for (const k of Object.keys(workloadTotals)) workloadTotals[k] += r.observed[k];
const f1aScenarioCases = CASES.scenarios.map((s) => ({
    id: s.id, phase: s.phase, status: deriveStatus(s.assertions, s.phase), assertions: s.assertions, ...(s.id === 'S03' ? { highSpeed: s03HighSpeed } : {}),
}));
ck.ok(f1aScenarioCases.filter((s) => s.phase === 'f1a').every((s) => s.status === 'PASS'), 'A-SCN-01 all 6 F1a scenarios evaluated and passed');
const e2Case = { id: 'E2_SUBPROCESS', phase: 'f1a', status: deriveStatus(['A-E2-01', 'A-E2-02', 'A-E2-03', 'A-E2-04'], 'f1a'), assertions: ['A-E2-01', 'A-E2-02', 'A-E2-03', 'A-E2-04'] };
const r02Case = { id: 'F1-R02', phase: 'f1a', status: deriveStatus(['A-R02-01', 'A-R02-02', 'A-R02-03', 'A-R02-04'], 'f1a'), assertions: ['A-R02-01', 'A-R02-02', 'A-R02-03', 'A-R02-04'] };
const allCases = [
    ...smokeRuns, ...f1aScenarioCases, e2Case, r02Case,
    ...CASES.specialCases.filter((c) => c.phase === 'f1b').map((c) => ({ id: c.id, phase: 'f1b', status: 'NOT_RUN', assertions: c.assertions })),
    ...CASES.browserCases.map((c) => ({ id: c.id, phase: 'f1b', status: 'NOT_RUN', assertions: c.assertions })),
];
const summary = { total: allCases.length, pass: 0, fail: 0, inconclusive: 0, notRun: 0 };
for (const c of allCases) summary[c.status === 'PASS' ? 'pass' : c.status === 'FAIL' ? 'fail' : c.status === 'INCONCLUSIVE' ? 'inconclusive' : 'notRun'] += 1;
const coreNcs = [
    ...runCoreNcs(),
    ...CASES.negativeControls.filter((x) => x.phase === 'f1b').map((snc) => ({
        id: snc.id, defect: snc.defect, method: snc.method, positiveControl: 'NOT_RUN', expectedAssertion: snc.expectedAssertion,
        observedAssertion: null, regexp: null, status: 'NOT_RUN', evidence: 'F1b scope',
    })),
];
const buildGates = () => CASES.gates.map((g) => ({ id: g.id, status: deriveStatus(g.assertions, g.phase, INT_GATES.has(g.id)), assertions: g.assertions }));
const intStatus = integrity ? (integOk ? 'PASS' : 'FAIL') : 'NOT_RUN';
const verdict = summary.fail > 0 ? 'FAIL' : (integrity ? (integOk ? 'F1A_PASS' : 'FAIL') : 'INCONCLUSIVE');
const report = {
    schemaVersion: CASES.schemaVersion, profile: 'f1a', baseSha, headSha, cache: CACHE_NAME,
    runtimeFingerprints: { index_sha256: sha256(html), sw_sha256: sha256(SW_RAW) }, fixtureFingerprint: sha256(PLAN_RAW), runnerVersion: 'T-018F1a-1.1',
    environment: { node: process.version, platform: process.platform, arch: process.arch }, integrity, evaluatedAssertions: evalCounts,
    wsMapping: { WS15: 'E2_SUBPROCESS', WS16: 'E2_SUBPROCESS', WS17: 'NOT_RUN', WS18: 'NOT_RUN', WS19: 'NOT_RUN', WS20: 'FAIL', WS21: 'NOT_RUN', WS22: intStatus },
    f2Manifests, e2Subprocess: { ...e2Sub, status: e2Case.status }, f1r02: { ...f1r02, status: r02Case.status },
    workloadTotals, cases: allCases, gates: buildGates(), negativeControls: coreNcs, summary, verdict,
};
const preOpts = { skipFinalizing: true }, cloneRep = () => JSON.parse(JSON.stringify(report));
const nc29 = runNc('NC29', () => validateReport(report, CASES, preOpts), () => { const b = cloneRep(); b.cases.shift(); validateReport(b, CASES, preOpts); });
const nc30 = runNc('NC30', () => validateReport(report, CASES, preOpts), () => { const b = cloneRep(); b.summary.pass += 1; validateReport(b, CASES, preOpts); });
report.negativeControls = [...coreNcs, nc29, nc30];
ck.ok(report.negativeControls.filter((n) => n.status === 'RED').length === 25 && report.negativeControls.filter((n) => n.status === 'NOT_RUN').length === 5, 'A-NC-02 25 F1a RED and 5 F1b NOT_RUN');
const preVal = validateReport(report, CASES, { profile: 'f1a', requireIntegrity: Boolean(process.env.F1_INTEGRITY_JSON), skipFinalizing: true });
for (const [k, n] of Object.entries(preVal.repAssertions)) evalCounts[k] = (evalCounts[k] || 0) + n;
report.gates = buildGates();
report.wsMapping.WS20 = CASES.gates.filter((g) => g.phase !== 'f1b' && !INT_GATES.has(g.id)).every((g) => report.gates.find((x) => x.id === g.id).status === 'PASS') ? 'PASS' : 'FAIL';
const outPath = process.env.F1_REPORT_JSON || DEFAULT_REPORT_PATH, rp = path.resolve(outPath), td = path.resolve(os.tmpdir());
assert.ok(rp === td || rp.startsWith(td + path.sep), 'report must reside under OS tmpdir');
fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
validateReport(report, CASES, { profile: 'f1a', requireIntegrity: Boolean(process.env.F1_INTEGRITY_JSON) });
const sumOut = {
    verdict, summary, workloadTotals, s03Speeds: s03HighSpeed.speedsMps, f1r02: r02Case.status, e2: e2Case.status,
    ws20: report.wsMapping.WS20, ncsRed: report.negativeControls.filter((x) => x.status === 'RED').length, evaluatedAssertionCount: Object.keys(evalCounts).length,
};
console.log(`F1A_REPORT: ${outPath}`);
console.log(`F1A_SUMMARY: ${JSON.stringify(sumOut)}`);
console.log(`RESULT: ${verdict} (96 smoke runs [32 configs x 3 seeds], S01..S06 incl. 82/167.36 m/s S03, 5 F2 manifests, F1-R02 ${r02Case.status}, frozen E2 ${e2Case.status}, 25/25 F1a NCs RED)`);
