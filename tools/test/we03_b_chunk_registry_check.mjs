// WE-03B (T-018B) deterministic Chunk Registry checks: WS01-05, WS25, 57-parcel fixture, NC01-NC15.
import { fwdA2ab } from './t020a2ab_lock.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { html, root, section } from './collision_harness.mjs';

const BASE = 'f4e5782251ea7efa672354a136ed0d797087c1db';
const BEGIN = '        // === WE03B-CHUNK-REGISTRY BEGIN ===';
const END = '        // === WE03B-CHUNK-REGISTRY END ===';
const block = section(html, BEGIN, END);

function loadApi(src = block) {
    const win = { __VH: { diag: { sentinel: 1 } } };
    const api = new Function('window', `'use strict';\n${src}\nreturn WE03B_API;`)(win);
    return { api, win };
}

function makeRng(seed) {
    let s = seed >>> 0;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Independent mathematical oracles (zero production helper calls)
const nz = (n) => (n === 0 ? 0 : n);
const cmpUtf16 = (a, b) => (a < b ? -1 : (a > b ? 1 : 0));
const oracleOwner = (b) => `L0:${nz(Math.floor(((b.minX + b.maxX) / 2) / 128))}:${nz(Math.floor(((b.minZ + b.maxZ) / 2) / 128))}`;
const oracleCoverage = (b) => {
    const x0 = nz(Math.floor(b.minX / 128)), x1 = nz(Math.ceil(b.maxX / 128) - 1);
    const z0 = nz(Math.floor(b.minZ / 128)), z1 = nz(Math.ceil(b.maxZ / 128) - 1);
    const out = [];
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) out.push(`L0:${nz(cx)}:${nz(cz)}`);
    return out;
};
const oracleIntersects = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
const oracleParentBig = (c) => Number(c >= 0n ? c / 2n : (c - 1n) / 2n);
const STATES = ['UNLOADED', 'QUEUED', 'LOADING', 'READY', 'ACTIVE', 'EVICTING', 'FAILED'];
const LEGAL_EDGES = new Set([
    'UNLOADED->QUEUED', 'QUEUED->LOADING', 'LOADING->READY', 'READY->ACTIVE',
    'ACTIVE->EVICTING', 'EVICTING->UNLOADED', 'QUEUED->UNLOADED', 'LOADING->UNLOADED',
    'READY->UNLOADED', 'LOADING->FAILED', 'FAILED->QUEUED', 'FAILED->UNLOADED',
]);
const TOKEN_EDGES = new Set(['LOADING->READY', 'LOADING->FAILED', 'EVICTING->UNLOADED', 'READY->ACTIVE']);

const districtPath = new URL('specs/we02/district_plan.json', root);
const districtRawBefore = fs.readFileSync(districtPath, 'utf8');
const districtParcels = JSON.parse(districtRawBefore).parcels;

// Static isolation & wiring proof against BASE
function checkStaticIsolation() {
    assert.equal(html.split(BEGIN).length - 1, 1, 'WE03B BEGIN marker must appear once');
    assert.equal(html.split(END).length - 1, 1, 'WE03B END marker must appear once');
    const before = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));
    // Sections added by LATER registered tasks (Claude extends this list at registration; D-076/D-078). BASE pin stays pre-B.
    const AUTHORIZED = ['WE03C1-ASSET-REGISTRY', 'WE03C2-FIXTURE', 'WE03C2B-REPLAY', 'WE03C3-VISUAL-LIFECYCLE', 'WE03C4-LOD-CONTROLLER', 'WE03D-COLLISION-LIFECYCLE', 'WE03E1-PREDICTIVE-SCHEDULER', 'WE03E2-DESTINATION-READINESS', 'T022-SITE-A-V2', 'T023-CITY-INSTALL', 'T032-WORLD2-INSTALL'] /* T-023 (D-282) */ /* T-022 (D-274) */;
    const strip = (t, name) => {
        const re = new RegExp('^[^\\n]*' + name + ' BEGIN[^\\n]*\\n[\\s\\S]*?^[^\\n]*' + name + ' END[^\\n]*\\n', 'gm');
        assert.ok((t.match(re) || []).length <= 1, name + ' must appear at most once');
        return t.replace(re, '');
    };
    const outside = (h) => AUTHORIZED.reduce(strip, strip(h, 'WE03B-CHUNK-REGISTRY'));
    assert.equal(outside(html), before, 'Only WE03B-CHUNK-REGISTRY block (and authorized later sections) may differ from BASE index.html');
    {   // self-controls for the lock itself
        const clean = outside(html), anchor = '    </script>\n';
        const pair = '        // === WE03C1-ASSET-REGISTRY BEGIN ===\n        const x = 1;\n        // === WE03C1-ASSET-REGISTRY END ===\n';
        assert.equal(outside(clean.replace(anchor, pair + anchor)), before, 'an authorized section is tolerated');
        assert.notEqual(outside('// stray edit\n' + clean), before, 'a stray edit outside the block is caught');
        assert.notEqual(outside(clean.replace(anchor, pair + '        const stray = 1;\n' + anchor)), before, 'a stray edit next to an authorized section is caught');
        assert.throws(() => outside(clean.replace(anchor, pair + pair + anchor)), /at most once/, 'a duplicated authorized section is rejected');
        assert.notEqual(outside(clean.replace(anchor, '        // === WE03C2-FIXTURE BEGIN ===\n        const y = 1;\n' + anchor)), before, 'a malformed (unterminated) authorized section is caught');
    }
    assert.doesNotMatch(
        block,
        /\b(?:setInterval|setTimeout|requestAnimationFrame|addEventListener|fetch|localStorage|InstancedMesh|WebGLRenderer|physicsWorld|localeCompare)\b|Math\.(?:random|trunc)\(|Date\.now|performance\.now|\|\s*0\b|>>\s*0\b/,
        'WE03B block must stay pure, deterministic, and isolated from runtime/DOM/GPU/physics'
    );
    const { api, win } = loadApi();
    assert.equal(win.__VH.we03, api, '__VH.we03 assigned');
    assert.ok(Object.isFrozen(win.__VH.we03), '__VH.we03 must be frozen');
    assert.ok(Object.values(win.__VH.we03).every((v) => typeof v === 'function'), '__VH.we03 must hold functions only');
    assert.deepEqual(win.__VH.diag, { sentinel: 1 }, '__VH.diag untouched');
}

function reachState(reg, id, target) {
    if (target === 'UNLOADED') return null;
    const tok = reg.requestVisualLoad(id).generation_token;
    if (target === 'QUEUED') return tok;
    assert.equal(reg.transitionVisualState(id, 'LOADING').accepted, true);
    if (target === 'LOADING') return tok;
    if (target === 'FAILED') { assert.equal(reg.completeVisualEvent(id, 'FAILED', tok).accepted, true); return null; }
    assert.equal(reg.completeVisualEvent(id, 'READY', tok).accepted, true);
    if (target === 'READY') return tok;
    assert.equal(reg.completeVisualEvent(id, 'ACTIVE', tok).accepted, true);
    if (target === 'ACTIVE') return tok;
    assert.equal(reg.transitionVisualState(id, 'EVICTING').accepted, true);
    return tok;
}

// WS01: Determinism (3 repeats x 5 registration orders)
function checkWS01(api) {
    const items = districtParcels.map((p) => ({
        object_id: p.parcel_id, prototype_id: p.prototype_id, bounds: api.boundsFromInternal(p.bounds_internal),
    }));
    const shuffle = (seed) => {
        const rng = makeRng(seed);
        const arr = items.slice();
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    };
    const orders = [
        items,
        items.slice().reverse(),
        items.slice().sort((a, b) => cmpUtf16(a.object_id, b.object_id)),
        shuffle(101),
        shuffle(202),
    ];
    const qRng = makeRng(303);
    const queries = Array.from({ length: 40 }, () => {
        const x = -900 + qRng() * 1100, z = -1000 + qRng() * 2100;
        return { minX: x, minZ: z, maxX: x + 20 + qRng() * 400, maxZ: z + 20 + qRng() * 400 };
    });
    const runSignature = (list) => {
        const reg = api.createChunkRegistry();
        for (const it of list) reg.register(it);
        const snap = reg.snapshot();
        const ownerMap = snap.ownerChunks.map((c) => [c, reg.getOwnerObjects(c).map((r) => r.object_id)]);
        const covMap = snap.coverageChunks.map((c) => [c, reg.getCoverageObjects(c).map((r) => r.object_id)]);
        const qRes = queries.map((q) => reg.queryAABB(q).map((r) => r.object_id));
        return JSON.stringify({ snap, ownerMap, covMap, qRes });
    };
    const baseline = runSignature(orders[0]);
    for (let r = 0; r < 3; r++) {
        for (let oi = 0; oi < orders.length; oi++) {
            assert.equal(runSignature(orders[oi]), baseline, `WS01_DETERMINISM mismatch run=${r} order=${oi}`);
        }
    }
    const sortReg = api.createChunkRegistry();
    for (const id of ['a', 'B', 'Z', 'b']) sortReg.register({ object_id: id, prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 10, maxZ: 10 } });
    assert.deepEqual(sortReg.snapshot().objectIds, ['B', 'Z', 'a', 'b'], 'WS01_UTF16_SORT');
    assert.deepEqual(sortReg.queryAABB({ minX: 0, minZ: 0, maxX: 10, maxZ: 10 }).map((r) => r.object_id), ['B', 'Z', 'a', 'b'], 'WS01_UTF16_SORT');
}

// WS02: Spatial correctness, 10,000 synthetic AABBs, boundaries, strict parser, limits, aliasing, Map keys
function checkWS02(api) {
    const c = api.getChunkRegistryConstants();
    assert.deepEqual([c.CHUNK_SIZE, c.MAX_OBJECT_CHUNKS, c.MAX_QUERY_CHUNKS], [128, 256, 4096], 'WS02_CONSTANTS');
    const boundaryVals = [-256.0001, -256, -128.0001, -128, -3, -2, -1, -0, 0, 127.9999, 128, 256];
    for (const v of boundaryVals) {
        const got = api.worldToChunkIndex(v);
        const exp = nz(Math.floor(v / 128));
        assert.ok(Object.is(got, exp), `WS02_NEG_INDEX_OR_NEGZERO coord=${v} got=${got} exp=${exp}`);
    }
    assert.equal(api.formatChunkId(-0, -0, 0), 'L0:0:0', 'WS02_NEGZERO_FORMAT');
    assert.deepEqual(api.parseChunkId('L0:-12:34'), { level: 0, cx: -12, cz: 34 }, 'WS02_PARSE_VALID');
    for (const badId of ['L0:-0:0', 'L0:0:-0', 'L0:01:0', 'L0:-01:0', 'L0:00:0', 'L0:+1:0', ' L0:0:0', 'L0:0:0 ', 'L0: 0:0', 'L3:0:0', 'l0:0:0', 'L0:9007199254740992:0', '']) {
        assert.throws(() => api.parseChunkId(badId), `WS02_PARSE_REJECT ${badId}`);
    }
    const rng = makeRng(4242);
    for (let i = 0; i < 10000; i++) {
        const x0 = Math.round((rng() * 8000 - 4000) * 1000) / 1000;
        const z0 = Math.round((rng() * 8000 - 4000) * 1000) / 1000;
        const w = (i % 7 === 0) ? 128 : (0.25 + rng() * 320);
        const h = (i % 11 === 0) ? 128 : (0.25 + rng() * 320);
        const b = { minX: x0, minZ: z0, maxX: x0 + w, maxZ: z0 + h };
        assert.equal(api.computeOwnerChunk(b).chunk_id, oracleOwner(b), `WS02_OWNER_MISMATCH i=${i}`);
        assert.deepEqual(api.computeCoverageChunks(b), oracleCoverage(b), `WS02_COVERAGE_MISMATCH i=${i}`);
    }
    assert.deepEqual(api.computeCoverageChunks({ minX: -128, minZ: -128, maxX: 0, maxZ: 0 }), ['L0:-1:-1'], 'WS02_HALF_OPEN_NEG');
    assert.deepEqual(api.computeCoverageChunks({ minX: -128, minZ: 0, maxX: 128, maxZ: 128 }), ['L0:-1:0', 'L0:0:0'], 'WS02_HALF_OPEN_CROSS');

    // Validation, limits (256/257 and 4096/4097), no partial mutation, prototype keys, aliasing (NC14)
    const reg = api.createChunkRegistry();
    for (const bad of [
        null, { object_id: '', prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 1, maxZ: 1 } },
        { object_id: ' x ', prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 1, maxZ: 1 } },
        { object_id: 'a', prototype_id: 'R01', bounds: { minX: NaN, minZ: 0, maxX: 1, maxZ: 1 } },
        { object_id: 'a', prototype_id: 'R01', bounds: { minX: -Infinity, minZ: 0, maxX: 1, maxZ: 1 } },
        { object_id: 'a', prototype_id: 'R01', bounds: { minX: 5, minZ: 0, maxX: 5, maxZ: 1 } },
        { object_id: 'a', prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 1, maxZ: 1, minY: 5, maxY: 5 } },
        { object_id: 'over257', prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 257 * 128, maxZ: 128 } },
    ]) {
        assert.throws(() => reg.register(bad), 'WS02_INVALID_REGISTER');
    }
    assert.equal(reg.snapshot().objectCount, 0, 'WS02_REJECT_NO_MUTATION');
    assert.equal(reg.register({ object_id: 'ok256', prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 16 * 128, maxZ: 16 * 128 } }).coverage_chunks.length, 256, 'WS02_LIMIT_256_OK');
    assert.equal(reg.queryAABB({ minX: 0, minZ: 0, maxX: 64 * 128, maxZ: 64 * 128 }).length, 1, 'WS02_QUERY_4096_OK');
    assert.throws(() => reg.queryAABB({ minX: 0, minZ: 0, maxX: 4097 * 128, maxZ: 128 }), 'WS02_QUERY_4097_REJECT');
    assert.throws(() => reg.queryAABB({ minX: 0, minZ: 0, maxX: 0, maxZ: 10 }), 'WS02_ZERO_AREA_QUERY_REJECT');

    for (const k of ['__proto__', 'constructor', 'toString']) {
        const bIn = { minX: 10, minZ: 10, maxX: 20, maxZ: 20 };
        reg.register({ object_id: k, prototype_id: 'R01', bounds: bIn });
        bIn.minX = 9999;
        const got = reg.getObject(k);
        assert.equal(got.bounds.minX, 10, 'WS02_ALIAS_INPUT_ISOLATED');
        got.bounds.minX = -9999;
        got.resource_handles.leaked = true;
        got.coverage_chunks.push('L0:99:99');
        const again = reg.getObject(k);
        assert.equal(again.bounds.minX, 10, 'NC14_INTERNAL_REF_LEAK');
        assert.equal(again.resource_handles.leaked, undefined, 'NC14_HANDLES_REF_LEAK');
        assert.deepEqual(again.coverage_chunks, ['L0:0:0'], 'NC14_COVERAGE_REF_LEAK');
        const qGot = reg.queryAABB({ minX: 0, minZ: 0, maxX: 30, maxZ: 30 }).find((r) => r.object_id === k);
        qGot.bounds.maxX = 7777;
        assert.equal(reg.getObject(k).bounds.maxX, 20, 'NC14_QUERY_REF_LEAK');
        assert.equal(reg.remove(k).object_id, k, 'WS02_PROTO_KEY_REMOVE');
    }
}

// WS03: 57-parcel WE-02 fixture, unique ownership, 1,000 range queries vs brute-force oracle, removal
function checkWS03(api) {
    const reg = api.createChunkRegistry();
    const oracleRecs = [];
    let crossCount = 0, maxCov = 0;
    for (const p of districtParcels) {
        const b = api.boundsFromInternal(p.bounds_internal);
        const rec = reg.register({ object_id: p.parcel_id, prototype_id: p.prototype_id, bounds: b });
        const expB = { minX: p.bounds_internal[0], minZ: p.bounds_internal[1], maxX: p.bounds_internal[2], maxZ: p.bounds_internal[3] };
        const expOwner = oracleOwner(expB);
        const expCov = oracleCoverage(expB);
        assert.equal(rec.chunk_id, expOwner, `WS03_FIXTURE_OWNER ${p.parcel_id}`);
        assert.deepEqual(rec.coverage_chunks, expCov, `WS03_FIXTURE_COVERAGE ${p.parcel_id}`);
        if (expCov.length > 1) crossCount += 1;
        if (expCov.length > maxCov) maxCov = expCov.length;
        oracleRecs.push({ id: p.parcel_id, bounds: expB });
    }
    const snap = reg.snapshot();
    assert.deepEqual(
        [snap.objectCount, snap.ownerReferenceCount, snap.ownerChunkCount, crossCount, maxCov, snap.coverageReferenceCount, snap.coverageChunkCount],
        [57, 57, 16, 34, 4, 101, 22],
        'WS03_FIXTURE_TOTALS'
    );
    assert.equal(reg.getObject('B2_R05_055').chunk_id, 'L0:-4:8', 'WS03_B2_R05_055_BOUNDARY_CENTER');
    assert.throws(() => reg.register({ object_id: 'B2_R05_055', prototype_id: 'R05', bounds: { minX: 0, minZ: 0, maxX: 1, maxZ: 1 } }), 'WS03_DUP_REJECT');
    assert.equal(reg.snapshot().duplicateRegistrationRejected, 1, 'WS03_DUP_COUNTER');
    assert.equal(reg.getObject('B2_R05_055').chunk_id, 'L0:-4:8', 'WS03_DUP_NO_OVERWRITE');

    const p0 = oracleRecs[0];
    const touchHits = reg.queryAABB({ minX: p0.bounds.maxX, minZ: p0.bounds.minZ, maxX: p0.bounds.maxX + 10, maxZ: p0.bounds.maxZ });
    assert.ok(!touchHits.some((r) => r.object_id === p0.id), 'WS03_TOUCHING_NOT_INTERSECT');

    const rng = makeRng(9001);
    for (let i = 0; i < 1000; i++) {
        const x = -800 + rng() * 1050, z = -980 + rng() * 2150;
        const q = { minX: x, minZ: z, maxX: x + 5 + rng() * 300, maxZ: z + 5 + rng() * 300 };
        const got = reg.queryAABB(q).map((r) => r.object_id);
        const exp = oracleRecs.filter((o) => oracleIntersects(o.bounds, q)).map((o) => o.id).sort(cmpUtf16);
        assert.equal(new Set(got).size, got.length, `WS03_QUERY_DEDUP i=${i}`);
        assert.deepEqual(got, exp, `WS03_QUERY_ORACLE i=${i}`);
    }
    let expOwnerRefs = 57, expCovRefs = 101;
    for (let i = 0; i < STATES.length; i++) {
        const pid = districtParcels[i].parcel_id;
        const covBefore = reg.getObject(pid).coverage_chunks;
        reachState(reg, pid, STATES[i]);
        const removed = reg.remove(pid);
        expOwnerRefs -= 1;
        expCovRefs -= covBefore.length;
        assert.equal(removed.visual_state, STATES[i], 'WS03_REMOVE_LAST_STATE');
        assert.equal(removed.generation_token, null, 'WS03_REMOVE_CLEARS_TOKEN');
        assert.equal(reg.getObject(pid), null, 'WS03_REMOVE_GONE');
        const afterSnap = reg.snapshot();
        assert.equal(afterSnap.ownerReferenceCount, expOwnerRefs, 'WS03_NO_DANGLING_OWNER');
        assert.equal(afterSnap.coverageReferenceCount, expCovRefs, 'WS03_NO_DANGLING_COVERAGE');
        for (const cid of covBefore) {
            assert.ok(!reg.getOwnerObjects(cid).some((r) => r.object_id === pid), 'WS03_NO_DANGLING_OWNER');
            assert.ok(!reg.getCoverageObjects(cid).some((r) => r.object_id === pid), 'WS03_NO_DANGLING_COVERAGE');
        }
    }
    assert.equal(reg.snapshot().objectCount, 57 - STATES.length, 'WS03_COUNT_AFTER_REMOVE');
    assert.equal(fs.readFileSync(districtPath, 'utf8'), districtRawBefore, 'WS03_FIXTURE_READONLY');
}

// WS04: Exhaustive 49-pair transition table + 1,000 synthetic lifecycle events + collision_state invariance
function checkWS04(api) {
    let legalOk = 0, illegalRej = 0;
    for (const from of STATES) {
        for (const to of STATES) {
            const reg = api.createChunkRegistry();
            reg.register({ object_id: 'obj', prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 10, maxZ: 10 } });
            const tok = reachState(reg, 'obj', from);
            const edge = `${from}->${to}`;
            const res = reg.transitionVisualState('obj', to, TOKEN_EDGES.has(edge) ? tok : undefined);
            const expLegal = LEGAL_EDGES.has(edge);
            assert.equal(res.accepted, expLegal, `WS04_49PAIR ${edge} got=${res.accepted}`);
            const after = reg.getObject('obj');
            assert.equal(after.collision_state, 'UNLOADED', `WS04_COLLISION_UNCHANGED ${edge}`);
            if (expLegal) {
                legalOk += 1;
                assert.equal(after.visual_state, to, `WS04_STATE_UPDATED ${edge}`);
                if (to === 'UNLOADED' || to === 'FAILED') assert.equal(after.generation_token, null, `WS04_TOKEN_CLEARED ${edge}`);
                else assert.ok(Number.isSafeInteger(after.generation_token) && after.generation_token > 0, `WS04_TOKEN_PRESENT ${edge}`);
            } else {
                illegalRej += 1;
                assert.equal(after.visual_state, from, `WS04_REJECT_STATE_UNCHANGED ${edge}`);
            }
        }
    }
    assert.deepEqual([legalOk, illegalRej], [12, 37], 'WS04_EXACT_12_OF_49');
    assert.equal('setCollisionState' in api.createChunkRegistry(), false, 'WS04_NO_COLLISION_SETTER');
    for (const [fSt, tSt] of [['READY', 'ACTIVE'], ['EVICTING', 'UNLOADED']]) {
        const nr = api.createChunkRegistry();
        nr.register({ object_id: 'nt', prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 10, maxZ: 10 } });
        const tok = reachState(nr, 'nt', fSt);
        const r = nr.transitionVisualState('nt', tSt);
        assert.deepEqual([r.accepted, r.reason, nr.getObject('nt').visual_state, nr.getObject('nt').generation_token], [false, 'STALE_TOKEN', fSt, tok], `WS04_NO_TOKEN_REJECT ${fSt}->${tSt}`);
    }

    const reg = api.createChunkRegistry();
    reg.register({ object_id: 'sim', prototype_id: 'R01', bounds: { minX: 0, minZ: 0, maxX: 10, maxZ: 10 } });
    const rng = makeRng(777);
    let lastTok = 0;
    for (let i = 0; i < 1000; i++) {
        const cur = reg.getObject('sim');
        if (i % 5 === 0) {
            const req = reg.requestVisualLoad('sim');
            if (cur.visual_state === 'QUEUED' || cur.visual_state === 'LOADING') {
                assert.equal(req.accepted && req.deduplicated, true, 'WS04_DUP_REQUEST_DEDUP');
                assert.equal(req.generation_token, cur.generation_token, 'WS04_NO_NEW_GEN_ON_DUP');
            } else if (cur.visual_state === 'UNLOADED' || cur.visual_state === 'FAILED') {
                assert.equal(req.accepted && !req.deduplicated, true, 'WS04_NEW_GEN_ISSUED');
                assert.ok(req.generation_token > lastTok, 'WS04_MONOTONIC_TOKEN');
                lastTok = req.generation_token;
            } else assert.equal(req.accepted, false, 'WS04_INVALID_REQ_REJECTED');
        } else {
            const to = STATES[Math.floor(rng() * STATES.length)];
            const edge = `${cur.visual_state}->${to}`;
            const res = reg.transitionVisualState('sim', to, TOKEN_EDGES.has(edge) ? cur.generation_token : undefined);
            assert.equal(res.accepted, LEGAL_EDGES.has(edge), `WS04_SIM_STEP i=${i} ${edge}`);
            if (res.accepted && (edge === 'UNLOADED->QUEUED' || edge === 'FAILED->QUEUED')) {
                assert.ok(res.generation_token > lastTok, 'WS04_SIM_MONOTONIC');
                lastTok = res.generation_token;
            }
        }
        assert.equal(reg.getObject('sim').collision_state, 'UNLOADED', `WS04_SIM_COLLISION i=${i}`);
    }
}

// WS05: >=100 stale completion events (all 6 scenarios) + Number.MAX_SAFE_INTEGER overflow
function checkWS05(api) {
    const reg = api.createChunkRegistry();
    const b = { minX: 0, minZ: 0, maxX: 16, maxZ: 16 };
    let staleCount = 0;
    const assertStale = (res, id, expState, tag) => {
        staleCount += 1;
        assert.equal(res.accepted, false, `WS05_${tag}`);
        const cur = reg.getObject(id);
        assert.equal(cur ? cur.visual_state : null, expState, `WS05_${tag}_STATE`);
    };
    for (let i = 0; i < 20; i++) {
        const id = `o${i}`;
        reg.register({ object_id: id, prototype_id: 'R01', bounds: b });
        const t1 = reg.requestVisualLoad(id).generation_token;
        reg.transitionVisualState(id, 'LOADING');
        reg.transitionVisualState(id, 'UNLOADED');
        assertStale(reg.completeVisualEvent(id, 'READY', t1), id, 'UNLOADED', 'CANCEL');
        const t2 = reg.requestVisualLoad(id).generation_token;
        reg.transitionVisualState(id, 'LOADING');
        reg.completeVisualEvent(id, 'READY', t2);
        reg.transitionVisualState(id, 'UNLOADED');
        assertStale(reg.completeVisualEvent(id, 'ACTIVE', t2), id, 'UNLOADED', 'UNLOAD');
        const t3 = reg.requestVisualLoad(id).generation_token;
        reg.transitionVisualState(id, 'LOADING');
        assertStale(reg.completeVisualEvent(id, 'READY', t2), id, 'LOADING', 'REREQ_OLD_TOK');
        assert.equal(reg.completeVisualEvent(id, 'READY', t3).accepted, true);
        assertStale(reg.completeVisualEvent(id, 'READY', t3), id, 'READY', 'DUP_DELIVERY');
        assert.equal(reg.completeVisualEvent(id, 'ACTIVE', t3).accepted, true);
        assert.equal(reg.transitionVisualState(id, 'EVICTING').accepted, true);
        reg.remove(id);
        assertStale(reg.completeVisualEvent(id, 'UNLOADED', t3), id, null, 'AFTER_REMOVE');
        reg.register({ object_id: id, prototype_id: 'R01', bounds: b });
        const t4 = reg.requestVisualLoad(id).generation_token;
        assert.ok(t4 > t3, 'WS05_NO_TOKEN_REUSE_ABA');
        reg.transitionVisualState(id, 'LOADING');
        assertStale(reg.completeVisualEvent(id, 'READY', t3), id, 'LOADING', 'REREG_OLD_TOK');
    }
    assert.ok(staleCount >= 120 && reg.snapshot().staleCompletionRejected >= 120, 'WS05_STALE_COUNT_GE_100');

    const maxReg = api.createChunkRegistry({ initialGenerationToken: Number.MAX_SAFE_INTEGER - 1 });
    maxReg.register({ object_id: 'm1', prototype_id: 'R01', bounds: b });
    maxReg.register({ object_id: 'm2', prototype_id: 'R01', bounds: b });
    assert.equal(maxReg.requestVisualLoad('m1').generation_token, Number.MAX_SAFE_INTEGER, 'WS05_MAX_SAFE_OK');
    assert.throws(() => maxReg.requestVisualLoad('m2'), RangeError, 'WS05_MAX_SAFE_OVERFLOW');
    assert.equal(maxReg.getObject('m2').visual_state, 'UNLOADED', 'WS05_OVERFLOW_NO_MUTATION');
    assert.equal(maxReg.getObject('m2').generation_token, null, 'WS05_OVERFLOW_NO_TOKEN');
}

// WS25: HLOD parent contract (>=1,000 indices incl. negative odd & >32-bit safe integers)
function checkWS25(api) {
    for (const [child, parent] of [['L0:-1:-1', 'L1:-1:-1'], ['L0:-2:-2', 'L1:-1:-1'], ['L0:-3:3', 'L1:-2:1'], ['L0:1:1', 'L1:0:0']]) {
        assert.equal(api.getParentChunkId(child), parent, `WS25_EXAMPLE ${child}`);
    }
    assert.deepEqual(api.getHlodMetadata('L0:-3:3'), { parent_chunk_id: 'L1:-2:1', hierarchy_level: 0, aggregate_bounds: null, representation_type: 'UNIMPLEMENTED' });
    assert.equal(api.getHlodMetadata('L2:0:0').parent_chunk_id, null);
    assert.throws(() => api.getParentChunkId('L2:0:0'), RangeError);
    assert.throws(() => api.getParentChunkCoord(0, 0, 2), /No HLOD parent/, 'WS25_L2_COORD_NO_PARENT');

    const rng = makeRng(2525);
    const bigCases = [
        [2147483649, -2147483649], [4294967297, -4294967299], [1099511627777, -1099511627779],
        [Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER], [Number.MAX_SAFE_INTEGER - 1, -(Number.MAX_SAFE_INTEGER - 2)],
    ];
    for (let i = 0; i < 1200; i++) {
        const [cx, cz] = i < bigCases.length ? bigCases[i] : [Math.floor(rng() * 20001) - 10000, Math.floor(rng() * 20001) - 10000];
        const l0 = api.formatChunkId(cx, cz, 0);
        const exp1x = oracleParentBig(BigInt(cx)), exp1z = oracleParentBig(BigInt(cz));
        const exp2x = oracleParentBig(BigInt(exp1x)), exp2z = oracleParentBig(BigInt(exp1z));
        const l1 = api.getParentChunkId(l0);
        assert.equal(l1, `L1:${exp1x}:${exp1z}`, `WS25_L1_PARENT ${l0}`);
        assert.equal(api.getParentChunkId(l1), `L2:${exp2x}:${exp2z}`, `WS25_L2_PARENT ${l1}`);
    }
}

// NC01-NC15 + T-1 mutants: every mutation must trigger its own named AssertionError (never tool crash)
function checkNegativeControls() {
    const mutate = (pat, rep) => {
        assert.ok(block.includes(pat), `NC_PATCH_ANCHOR missing: ${pat}`);
        return loadApi(block.replace(pat, rep)).api;
    };
    const cases = [
        ['NC01', 'WS02_NEG_INDEX_OR_NEGZERO', () => checkWS02(mutate('Math.floor(c / CHUNK_SIZE)', 'Math.trunc(c / CHUNK_SIZE)'))],
        ['NC02', 'WS02_NEG_INDEX_OR_NEGZERO', () => checkWS02(mutate('const normZero = (n) => (n === 0 ? 0 : n);', 'const normZero = (n) => n;'))],
        ['NC03', 'WS03_FIXTURE_COVERAGE', () => checkWS03(mutate('Math.ceil(b.maxX / CHUNK_SIZE) - 1', 'Math.floor(b.maxX / CHUNK_SIZE)'))],
        ['NC04', 'WS03_FIXTURE_OWNER', () => checkWS03(mutate('(b.minX + b.maxX) / 2', 'b.minX'))],
        ['NC05', 'WS03_DUP_REJECT', () => checkWS03(mutate('if (records.has(object_id)) {', 'if (false && records.has(object_id)) {'))],
        ['NC06', 'WS03_QUERY_DEDUP', () => checkWS03(mutate('if (seen.has(id)) continue;', 'if (false && seen.has(id)) continue;'))],
        ['NC07', 'WS03_QUERY_ORACLE', () => checkWS03(mutate('const set = coverageIndex.get(cid);', 'const set = ownerIndex.get(cid);'))],
        ['NC08', 'WS03_NO_DANGLING_COVERAGE', () => checkWS03(mutate('for (const cid of rec.coverage_chunks) delRef(coverageIndex, cid, id);', '/* NC08 */'))],
        ['NC09', 'WS04_49PAIR', () => checkWS04(mutate('if (!LEGAL_VISUAL_TRANSITIONS.get(fromState).has(toState)) {', 'if (false && !LEGAL_VISUAL_TRANSITIONS.get(fromState).has(toState)) {'))],
        ['NC10', 'WS05_REREQ_OLD_TOK', () => checkWS05(mutate('if (rec.generation_token === null || token !== rec.generation_token) {', 'if (false && rec.generation_token === null) {'))],
        ['NC11', 'WS05_NO_TOKEN_REUSE_ABA', () => checkWS05(mutate('records.delete(id);', 'records.delete(id); nextToken = 0;'))],
        ['NC12', 'WS25_EXAMPLE', () => checkWS25(mutate("Math.floor(assertSafeInt(cx, 'cx') / 2)", "Math.trunc(assertSafeInt(cx, 'cx') / 2)"))],
        ['NC13', 'WS03_FIXTURE_OWNER', () => checkWS03(mutate('minZ: boundsInternal[1], maxX: boundsInternal[2]', 'maxX: boundsInternal[1], minZ: boundsInternal[2]'))],
        ['NC14', 'NC14_INTERNAL_REF_LEAK', () => checkWS02(mutate('return rec ? cloneRecord(rec) : null;', 'return rec || null;'))],
        ['NC15', 'WS04_COLLISION_UNCHANGED', () => checkWS04(mutate('rec.visual_state = toState;', 'rec.visual_state = toState; rec.collision_state = toState;'))],
        ['T1_NO_TOK', 'WS04_NO_TOKEN_REJECT', () => checkWS04(mutate("'EVICTING->UNLOADED', 'READY->ACTIVE'", "'LOADING->READY'"))],
        ['T1_UTF16_SORT', 'WS01_UTF16_SORT', () => checkWS01(mutate('const compareObjectId = (a, b) => (a < b ? -1 : (a > b ? 1 : 0));', 'const compareObjectId = (a, b) => a.localeCompare(b);'))],
        ['T1_L2_COORD', 'WS25_L2_COORD_NO_PARENT', () => checkWS25(mutate('if (lv !== 0 && lv !== 1) throw', 'if (lv !== 0 && lv !== 1 && lv !== 2) throw'))],
    ];
    for (const [id, tag, fn] of cases) {
        let caught = null;
        try { fn(); } catch (err) { caught = err; }
        assert.ok(caught instanceof assert.AssertionError, `${id} expected AssertionError, got ${caught}`);
        assert.ok(caught.message.includes(tag), `${id} expected tag ${tag}, got: ${caught.message}`);
        console.log(`${id} RED (caught ${tag})`);
    }
}

const { api } = loadApi();
checkStaticIsolation();
checkWS01(api);
checkWS02(api);
checkWS03(api);
checkWS04(api);
checkWS05(api);
checkWS25(api);
checkNegativeControls();
console.log('RESULT: PASS (WE-03B WS01-05, WS25, 57-parcel WE-02 fixture, NC01-NC15 all RED)');
