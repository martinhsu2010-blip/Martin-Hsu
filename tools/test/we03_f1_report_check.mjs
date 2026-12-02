// WE-03F1a (T-018F1a) report validator supporting both F1a and full F1 profiles (spec §§25-26, 29-30; B7, B8).
// Validates A-REP-01..A-REP-04, verifies NC29/NC30 and profile self-controls when invoked directly.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_REPORT_PATH = path.join(os.tmpdir(), 'we03_f1_report.json');
const STATUSES = new Set(['PASS', 'FAIL', 'INCONCLUSIVE', 'NOT_RUN']);
const HEX40 = /^[0-9a-f]{40}$/i, HEX64 = /^[0-9a-f]{64}$/i;

function checkFinite(v, at = 'root') {
    if (typeof v === 'number') assert.ok(Number.isFinite(v), `A-REP-03 non-finite number at ${at}`);
    else if (Array.isArray(v)) v.forEach((x, i) => checkFinite(x, `${at}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) checkFinite(x, `${at}.${k}`);
}

export function expectedSmokeIds(cases) {
    const M = cases.matrix, ids = [];
    for (const pop of M.populations) for (const pr of M.presets) for (const lm of M.lodModes) for (const sd of M.seeds) {
        const fl = lm === 'fixed' ? M.fixedLodBySeed[String(sd)] : null;
        ids.push(`SMK_${pop}_${pr}_${lm.toUpperCase()}${fl !== null ? fl : ''}_S${sd}`);
    }
    return ids;
}

export function validateReport(rep, cases, opts = {}) {
    assert.ok(rep && typeof rep === 'object', 'A-REP-03 report must be an object');
    const profile = opts.profile || rep.profile;
    assert.ok(profile === 'f1a' || profile === 'full', `A-REP-04 invalid profile ${profile}`);
    assert.equal(rep.profile, profile, `A-REP-04 profile mismatch ${rep.profile} vs ${profile}`);
    if (profile === 'f1a') assert.notEqual(rep.verdict, 'PASS', 'A-REP-04 F1a verdict must be F1A_PASS, never PASS');

    // A-REP-03: identity, required metadata, schema, finite numbers
    const reqKeys = ['schemaVersion', 'profile', 'baseSha', 'headSha', 'cache', 'runtimeFingerprints', 'fixtureFingerprint',
        'runnerVersion', 'environment', 'cases', 'gates', 'negativeControls', 'f2Manifests', 'e2Subprocess', 'f1r02',
        'workloadTotals', 'wsMapping', 'summary', 'verdict'];
    for (const k of reqKeys) assert.ok(Object.prototype.hasOwnProperty.call(rep, k), `A-REP-03 missing field ${k}`);
    assert.ok(Array.isArray(rep.cases) && Array.isArray(rep.gates) && Array.isArray(rep.negativeControls), 'A-REP-03 arrays');
    assert.ok(HEX64.test(String(rep.fixtureFingerprint || '')), 'A-REP-03 fixtureFingerprint sha256');
    checkFinite(rep);

    // A-REP-04: F2 manifests schema-only in F1a; integrity shape if present
    assert.equal(rep.f2Manifests.length, 5, 'A-REP-01 five F2 manifests required');
    for (const m of rep.f2Manifests) {
        assert.ok(m.durationSec >= 60 && m.valid === true, `A-REP-03 invalid F2 manifest ${m.scenarioId}`);
        if (profile === 'f1a') assert.ok(m.schemaOnly === true && m.executedAsPerformanceRun === false, `A-REP-04 F2 ${m.scenarioId}`);
    }
    const integ = rep.integrity;
    let integOk = false;
    if (integ !== null && integ !== undefined) {
        assert.ok(HEX40.test(integ.base_sha) && HEX40.test(integ.head_sha), 'A-REP-03 integrity SHAs');
        assert.ok(Array.isArray(integ.index_sha256) && integ.index_sha256.length === 2, 'A-REP-03 index_sha256');
        assert.ok(Array.isArray(integ.sw_sha256) && integ.sw_sha256.length === 2, 'A-REP-03 sw_sha256');
        integOk = integ.scope_ok === true && integ.runtime_ok === true && integ.world_ok === true
            && integ.index_sha256[0] === integ.index_sha256[1] && integ.sw_sha256[0] === integ.sw_sha256[1];
    }

    // A-REP-01: mandatory case completeness & phase-allowed NOT_RUN
    const smokeIds = expectedSmokeIds(cases);
    const f1aSpecial = cases.specialCases.filter((c) => c.phase === 'f1a').map((c) => c.id);
    const f1bIds = new Set([
        ...cases.browserCases.map((c) => c.id),
        ...cases.scenarios.filter((c) => c.phase === 'f1b').map((c) => c.id),
        ...cases.specialCases.filter((c) => c.phase === 'f1b').map((c) => c.id),
    ]);
    const f1aScn = cases.scenarios.filter((c) => c.phase === 'f1a').map((c) => c.id);
    const mandatoryF1a = new Set([...smokeIds, ...f1aScn, ...f1aSpecial]);
    const byId = new Map();
    for (const c of rep.cases) {
        assert.ok(c && typeof c.id === 'string' && STATUSES.has(c.status), `A-REP-03 bad case ${c && c.id}`);
        assert.ok(!byId.has(c.id), `A-REP-03 duplicate case ${c.id}`);
        byId.set(c.id, c);
    }
    for (const id of mandatoryF1a) {
        assert.ok(byId.has(id), `A-REP-01 missing mandatory F1a case ${id}`);
        assert.notEqual(byId.get(id).status, 'NOT_RUN', `A-REP-01 mandatory F1a case NOT_RUN: ${id}`);
    }
    for (const id of f1bIds) {
        assert.ok(byId.has(id), `A-REP-01 missing F1b case entry ${id}`);
        if (profile === 'full') assert.notEqual(byId.get(id).status, 'NOT_RUN', `A-REP-01 full profile F1b NOT_RUN: ${id}`);
    }
    for (const c of rep.cases) {
        if (c.status === 'NOT_RUN') {
            assert.ok(profile === 'f1a' && f1bIds.has(c.id), `A-REP-01 unauthorized NOT_RUN case ${c.id}`);
        }
    }

    // Negative controls completeness & token-bounded evidence
    const ncById = new Map(rep.negativeControls.map((n) => [n.id, n]));
    for (const specNc of cases.negativeControls) {
        const rec = ncById.get(specNc.id);
        assert.ok(rec, `A-REP-01 missing negative control ${specNc.id}`);
        if (specNc.phase === 'f1a' || profile === 'full') {
            assert.equal(rec.status, 'RED', `A-REP-01 NC ${specNc.id} status=${rec.status}`);
            assert.equal(rec.positiveControl, 'PASS', `A-REP-03 NC ${specNc.id} positiveControl`);
            assert.equal(rec.expectedAssertion, specNc.expectedAssertion, `A-REP-03 NC ${specNc.id} expected`);
            assert.equal(rec.observedAssertion, specNc.expectedAssertion, `A-REP-03 NC ${specNc.id} observed`);
            assert.ok(new RegExp(`\\b${specNc.expectedAssertion}\\b`).test(String(rec.evidence || '')), `A-REP-03 NC ${specNc.id} token`);
        } else {
            assert.equal(rec.status, 'NOT_RUN', `A-REP-04 F1b NC ${specNc.id} must be NOT_RUN in f1a`);
        }
    }

    // A-REP-02: aggregate totals, workload minimums, and verdict consistency
    const calc = { total: rep.cases.length, pass: 0, fail: 0, inconclusive: 0, notRun: 0 };
    for (const c of rep.cases) {
        if (c.status === 'PASS') calc.pass += 1;
        else if (c.status === 'FAIL') calc.fail += 1;
        else if (c.status === 'INCONCLUSIVE') calc.inconclusive += 1;
        else calc.notRun += 1;
    }
    assert.deepEqual(rep.summary, calc, 'A-REP-02 summary totals inconsistent with cases');
    for (const id of f1bIds) {
        if (profile === 'f1a') assert.notEqual(byId.get(id).status, 'PASS', `A-REP-02 F1b ${id} counted as PASS in f1a`);
    }
    const wl = { boundarySweep: 0, boundaryCrossings: 0, reversals: 0, lifecycleCycles: 0, staleEvents: 0, hysteresisOscillations: 0 };
    for (const id of smokeIds) {
        const obs = byId.get(id).observed;
        assert.ok(obs && typeof obs === 'object', `A-REP-03 missing observed counters on ${id}`);
        for (const k of Object.keys(wl)) {
            assert.ok(obs[k] >= cases.workloadMinimums.perRun[k], `A-REP-02 ${id} ${k}=${obs[k]}`);
            wl[k] += obs[k];
        }
    }
    assert.deepEqual(rep.workloadTotals, wl, 'A-REP-02 workloadTotals inconsistent with smoke runs');
    for (const [k, min] of Object.entries(cases.workloadMinimums.aggregate)) {
        assert.ok(wl[k] >= min, `A-REP-02 aggregate ${k}=${wl[k]} < ${min}`);
    }
    if (opts.requireIntegrity) assert.ok(integ && integOk, 'A-REP-02 integrity JSON required and must pass');
    if (!integ || !integOk) {
        assert.notEqual(rep.verdict, 'F1A_PASS', 'A-REP-02 verdict cannot be F1A_PASS without valid integrity');
        assert.notEqual(rep.verdict, 'PASS', 'A-REP-02 verdict cannot be PASS without valid integrity');
    } else if (calc.fail === 0 && calc.inconclusive === 0) {
        assert.equal(rep.verdict, profile === 'f1a' ? 'F1A_PASS' : 'PASS', 'A-REP-02 verdict inconsistent with passing cases');
    } else {
        assert.equal(rep.verdict, calc.fail > 0 ? 'FAIL' : 'INCONCLUSIVE', 'A-REP-02 failure/inconclusive verdict mismatch');
    }
    // Check gates map completeness
    const gMap = new Map(rep.gates.map((g) => [g.id, g]));
    const intGates = new Set(['F1-G01', 'F1-G02', 'F1-G29']);
    for (const sg of cases.gates) {
        const g = gMap.get(sg.id);
        assert.ok(g && STATUSES.has(g.status), `A-REP-01 missing/bad gate ${sg.id}`);
        if (profile === 'full') assert.equal(g.status, 'PASS', `A-REP-02 full profile gate ${sg.id}=${g.status}`);
        else if (sg.phase === 'f1b') assert.equal(g.status, 'NOT_RUN', `A-REP-04 F1b gate ${sg.id}=${g.status} in f1a`);
        else {
            if (!intGates.has(sg.id)) assert.notEqual(g.status, 'NOT_RUN', `A-REP-01 F1a gate ${sg.id} NOT_RUN`);
            if (rep.verdict === 'F1A_PASS') assert.equal(g.status, 'PASS', `A-REP-02 F1a gate ${sg.id}=${g.status}`);
        }
    }
    return { ok: true, profile, verdict: rep.verdict, summary: calc, workloadTotals: wl };
}

function main() {
    const cases = JSON.parse(fs.readFileSync(path.join(DIR, 'we03_f1_cases.json'), 'utf8'));
    const repPath = process.argv[2] || process.env.F1_REPORT_JSON || DEFAULT_REPORT_PATH;
    const rep = JSON.parse(fs.readFileSync(repPath, 'utf8'));
    const reqInt = Boolean(process.env.F1_INTEGRITY_JSON);
    if (reqInt) assert.deepEqual(rep.integrity, JSON.parse(fs.readFileSync(process.env.F1_INTEGRITY_JSON, 'utf8')), 'A-REP-02 integrity mismatch with external F1_INTEGRITY_JSON');
    const res = validateReport(rep, cases, { profile: rep.profile, requireIntegrity: reqInt });

    // Self-controls: NC29 (missing mandatory case -> A-REP-01), NC30 (inconsistent PASS total -> A-REP-02),
    // F1a rejecting verdict 'PASS' (A-REP-04), full profile rejecting F1b NOT_RUN (A-REP-01), absent integrity rejecting F1A_PASS (A-REP-02)
    const clone = (o) => JSON.parse(JSON.stringify(o));
    const expectRed = (name, fn, tok) => {
        let err = null; try { fn(); } catch (e) { err = e; }
        assert.ok(err && new RegExp(`\\b${tok}\\b`).test(String(err.message)), `${name} expected ${tok}, got ${err && err.message}`);
    };
    expectRed('NC29', () => { const b = clone(rep); b.cases.shift(); validateReport(b, cases); }, 'A-REP-01');
    expectRed('NC30', () => { const b = clone(rep); b.summary.pass += 1; validateReport(b, cases); }, 'A-REP-02');
    expectRed('F1a_no_PASS', () => { const b = clone(rep); b.verdict = 'PASS'; validateReport(b, cases, { profile: 'f1a' }); }, 'A-REP-04');
    expectRed('Full_rejects_F1b_NOT_RUN', () => { const b = clone(rep); b.profile = 'full'; b.verdict = 'PASS'; validateReport(b, cases, { profile: 'full' }); }, 'A-REP-01');
    expectRed('No_integrity_no_F1A_PASS', () => { const b = clone(rep); b.integrity = null; b.verdict = 'F1A_PASS'; validateReport(b, cases); }, 'A-REP-02');

    console.log(`REPORT_VALIDATOR: ${JSON.stringify(res)}`);
    console.log(`RESULT: ${res.verdict} (report valid for profile=${res.profile}, ${res.summary.pass} PASS / ${res.summary.notRun} NOT_RUN, NC29/NC30 + 3 profile self-controls RED)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
