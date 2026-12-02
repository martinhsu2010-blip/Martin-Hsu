// WE-03F1a (T-018F1a) report validator supporting both F1a and full F1 profiles (spec §§25-26, 29-30; B7, B8).
// Validates A-REP-01..A-REP-04, evaluatedAssertions coverage, and NC29/NC30 + profile/coverage self-controls.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_REPORT_PATH = path.join(os.tmpdir(), 'we03_f1_report.json');
const STATUSES = new Set(['PASS', 'FAIL', 'INCONCLUSIVE', 'NOT_RUN']);
const HEX40 = /^[0-9a-f]{40}$/i, HEX64 = /^[0-9a-f]{64}$/i;
const INT_GATES = new Set(['F1-G01', 'F1-G02', 'F1-G29']);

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
    const seenRep = Object.create(null);
    const note = (msg) => { const m = String(msg).match(/\bA-REP-\d+\b/g); if (m) for (const t of m) seenRep[t] = (seenRep[t] || 0) + 1; };
    const rOk = (v, msg) => { assert.ok(v, msg); note(msg); };
    const rEq = (a, b, msg) => { assert.equal(a, b, msg); note(msg); };
    const rNeq = (a, b, msg) => { assert.notEqual(a, b, msg); note(msg); };
    const rDeep = (a, b, msg) => { assert.deepEqual(a, b, msg); note(msg); };

    rOk(rep && typeof rep === 'object', 'A-REP-03 report must be an object');
    const profile = opts.profile || rep.profile, skipFin = Boolean(opts.skipFinalizing);
    rOk(profile === 'f1a' || profile === 'full', `A-REP-04 invalid profile ${profile}`);
    rEq(rep.profile, profile, `A-REP-04 profile mismatch ${rep.profile} vs ${profile}`);
    if (profile === 'f1a') rNeq(rep.verdict, 'PASS', 'A-REP-04 F1a verdict must be F1A_PASS, never PASS');

    // A-REP-03: identity, required metadata, schema, evaluatedAssertions, finite numbers
    const reqKeys = ['schemaVersion', 'profile', 'baseSha', 'headSha', 'cache', 'runtimeFingerprints', 'fixtureFingerprint',
        'runnerVersion', 'environment', 'evaluatedAssertions', 'cases', 'gates', 'negativeControls', 'f2Manifests',
        'e2Subprocess', 'f1r02', 'workloadTotals', 'wsMapping', 'summary', 'verdict'];
    for (const k of reqKeys) rOk(Object.prototype.hasOwnProperty.call(rep, k), `A-REP-03 missing field ${k}`);
    rOk(Array.isArray(rep.cases) && Array.isArray(rep.gates) && Array.isArray(rep.negativeControls), 'A-REP-03 arrays');
    rOk(HEX64.test(String(rep.fixtureFingerprint || '')), 'A-REP-03 fixtureFingerprint sha256');
    const evMap = rep.evaluatedAssertions;
    rOk(evMap && typeof evMap === 'object' && !Array.isArray(evMap), 'A-REP-03 evaluatedAssertions object');
    for (const [k, n] of Object.entries(evMap)) rOk(typeof n === 'number' && Number.isInteger(n) && n >= 1, `A-REP-03 bad count ${k}=${n}`);
    checkFinite(rep);

    // A-REP-04: F2 manifests schema-only in F1a; integrity shape if present
    rEq(rep.f2Manifests.length, 5, 'A-REP-01 five F2 manifests required');
    for (const m of rep.f2Manifests) {
        rOk(m.durationSec >= 60 && m.valid === true, `A-REP-03 invalid F2 manifest ${m.scenarioId}`);
        if (profile === 'f1a') rOk(m.schemaOnly === true && m.executedAsPerformanceRun === false, `A-REP-04 F2 ${m.scenarioId}`);
    }
    const integ = rep.integrity;
    let integOk = false;
    if (integ !== null && integ !== undefined) {
        rOk(HEX40.test(integ.base_sha) && HEX40.test(integ.head_sha), 'A-REP-03 integrity SHAs');
        rOk(Array.isArray(integ.index_sha256) && integ.index_sha256.length === 2, 'A-REP-03 index_sha256');
        rOk(Array.isArray(integ.sw_sha256) && integ.sw_sha256.length === 2, 'A-REP-03 sw_sha256');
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
    const specAssertionsByCase = new Map();
    for (const list of [cases.scenarios, cases.specialCases, cases.browserCases]) {
        for (const item of list) if (Array.isArray(item.assertions)) specAssertionsByCase.set(item.id, item.assertions);
    }
    const byId = new Map();
    for (const c of rep.cases) {
        rOk(c && typeof c.id === 'string' && STATUSES.has(c.status), `A-REP-03 bad case ${c && c.id}`);
        rOk(!byId.has(c.id), `A-REP-03 duplicate case ${c.id}`);
        byId.set(c.id, c);
    }
    for (const id of mandatoryF1a) {
        rOk(byId.has(id), `A-REP-01 missing mandatory F1a case ${id}`);
        rNeq(byId.get(id).status, 'NOT_RUN', `A-REP-01 mandatory F1a case NOT_RUN: ${id}`);
    }
    for (const id of f1bIds) {
        rOk(byId.has(id), `A-REP-01 missing F1b case entry ${id}`);
        if (profile === 'full') rNeq(byId.get(id).status, 'NOT_RUN', `A-REP-01 full profile F1b NOT_RUN: ${id}`);
    }
    for (const c of rep.cases) {
        if (c.status === 'NOT_RUN') rOk(profile === 'f1a' && f1bIds.has(c.id), `A-REP-01 unauthorized NOT_RUN case ${c.id}`);
        if (c.status === 'PASS' && specAssertionsByCase.has(c.id)) {
            for (const aid of specAssertionsByCase.get(c.id)) {
                rOk((evMap[aid] || 0) > 0, `A-REP-02 case ${c.id} PASS without evaluated assertion ${aid}`);
            }
        }
    }

    // Negative controls completeness & token-bounded evidence
    const ncById = new Map(rep.negativeControls.map((n) => [n.id, n]));
    for (const specNc of cases.negativeControls) {
        if (skipFin && (specNc.id === 'NC29' || specNc.id === 'NC30')) continue;
        const rec = ncById.get(specNc.id);
        rOk(rec, `A-REP-01 missing negative control ${specNc.id}`);
        if (specNc.phase === 'f1a' || profile === 'full') {
            rEq(rec.status, 'RED', `A-REP-01 NC ${specNc.id} status=${rec.status}`);
            rEq(rec.positiveControl, 'PASS', `A-REP-03 NC ${specNc.id} positiveControl`);
            rEq(rec.expectedAssertion, specNc.expectedAssertion, `A-REP-03 NC ${specNc.id} expected`);
            rEq(rec.observedAssertion, specNc.expectedAssertion, `A-REP-03 NC ${specNc.id} observed`);
            rOk(new RegExp(`\\b${specNc.expectedAssertion}\\b`).test(String(rec.evidence || '')), `A-REP-03 NC ${specNc.id} token`);
        } else rEq(rec.status, 'NOT_RUN', `A-REP-04 F1b NC ${specNc.id} must be NOT_RUN in f1a`);
    }

    // A-REP-02: aggregate totals, workload minimums, gate coverage, and verdict consistency
    const calc = { total: rep.cases.length, pass: 0, fail: 0, inconclusive: 0, notRun: 0 };
    for (const c of rep.cases) {
        if (c.status === 'PASS') calc.pass += 1;
        else if (c.status === 'FAIL') calc.fail += 1;
        else if (c.status === 'INCONCLUSIVE') calc.inconclusive += 1;
        else calc.notRun += 1;
    }
    rDeep(rep.summary, calc, 'A-REP-02 summary totals inconsistent with cases');
    for (const id of f1bIds) if (profile === 'f1a') rNeq(byId.get(id).status, 'PASS', `A-REP-02 F1b ${id} counted as PASS in f1a`);
    const wl = { boundarySweep: 0, boundaryCrossings: 0, reversals: 0, lifecycleCycles: 0, staleEvents: 0, hysteresisOscillations: 0 };
    for (const id of smokeIds) {
        const obs = byId.get(id).observed;
        rOk(obs && typeof obs === 'object', `A-REP-03 missing observed counters on ${id}`);
        for (const k of Object.keys(wl)) { rOk(obs[k] >= cases.workloadMinimums.perRun[k], `A-REP-02 ${id} ${k}=${obs[k]}`); wl[k] += obs[k]; }
    }
    rDeep(rep.workloadTotals, wl, 'A-REP-02 workloadTotals inconsistent with smoke runs');
    for (const [k, min] of Object.entries(cases.workloadMinimums.aggregate)) rOk(wl[k] >= min, `A-REP-02 aggregate ${k}=${wl[k]} < ${min}`);
    if (opts.requireIntegrity) rOk(integ && integOk, 'A-REP-02 integrity JSON required and must pass');
    if (!integ || !integOk) {
        rNeq(rep.verdict, 'F1A_PASS', 'A-REP-02 verdict cannot be F1A_PASS without valid integrity');
        rNeq(rep.verdict, 'PASS', 'A-REP-02 verdict cannot be PASS without valid integrity');
    } else if (calc.fail === 0 && calc.inconclusive === 0) {
        rEq(rep.verdict, profile === 'f1a' ? 'F1A_PASS' : 'PASS', 'A-REP-02 verdict inconsistent with passing cases');
    } else rEq(rep.verdict, calc.fail > 0 ? 'FAIL' : 'INCONCLUSIVE', 'A-REP-02 failure/inconclusive verdict mismatch');

    // Gates completeness & evaluated-assertion coverage
    const gMap = new Map(rep.gates.map((g) => [g.id, g]));
    for (const sg of cases.gates) {
        if (skipFin && (sg.id === 'F1-G27' || sg.id === 'F1-G30')) continue;
        const g = gMap.get(sg.id);
        rOk(g && STATUSES.has(g.status), `A-REP-01 missing/bad gate ${sg.id}`);
        if (profile === 'full') rEq(g.status, 'PASS', `A-REP-02 full profile gate ${sg.id}=${g.status}`);
        else if (sg.phase === 'f1b') rEq(g.status, 'NOT_RUN', `A-REP-04 F1b gate ${sg.id}=${g.status} in f1a`);
        else {
            if (!INT_GATES.has(sg.id)) rNeq(g.status, 'NOT_RUN', `A-REP-01 F1a gate ${sg.id} NOT_RUN`);
            if (rep.verdict === 'F1A_PASS') rEq(g.status, 'PASS', `A-REP-02 F1a gate ${sg.id}=${g.status}`);
        }
        if (g.status === 'PASS') {
            for (const aid of sg.assertions) rOk((evMap[aid] || 0) > 0, `A-REP-02 gate ${sg.id} PASS without evaluated assertion ${aid}`);
        }
    }
    if (!skipFin && rep.wsMapping && rep.wsMapping.WS20 === 'PASS') {
        const ok20 = cases.gates.filter((sg) => sg.phase !== 'f1b' && !INT_GATES.has(sg.id)).every((sg) => gMap.get(sg.id).status === 'PASS');
        rOk(ok20, 'A-REP-02 WS20 PASS without all non-integrity F1a gates PASS');
    }
    return { ok: true, profile, verdict: rep.verdict, summary: calc, workloadTotals: wl, repAssertions: seenRep };
}

function main() {
    const cases = JSON.parse(fs.readFileSync(path.join(DIR, 'we03_f1_cases.json'), 'utf8'));
    const repPath = process.argv[2] || process.env.F1_REPORT_JSON || DEFAULT_REPORT_PATH;
    const rep = JSON.parse(fs.readFileSync(repPath, 'utf8'));
    const reqInt = Boolean(process.env.F1_INTEGRITY_JSON);
    if (reqInt) assert.deepEqual(rep.integrity, JSON.parse(fs.readFileSync(process.env.F1_INTEGRITY_JSON, 'utf8')), 'A-REP-02 integrity mismatch');
    const res = validateReport(rep, cases, { profile: rep.profile, requireIntegrity: reqInt });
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
    expectRed('Unevaluated_scenario_PASS', () => { const b = clone(rep); delete b.evaluatedAssertions['A-COL-04']; validateReport(b, cases); }, 'A-REP-02');
    expectRed('Unevaluated_gate_PASS', () => { const b = clone(rep); delete b.evaluatedAssertions['A-SCN-02']; validateReport(b, cases); }, 'A-REP-02');
    console.log(`REPORT_VALIDATOR: ${JSON.stringify({ ok: res.ok, profile: res.profile, verdict: res.verdict, summary: res.summary, workloadTotals: res.workloadTotals })}`);
    console.log(`RESULT: ${res.verdict} (report valid for profile=${res.profile}, ${res.summary.pass} PASS / ${res.summary.notRun} NOT_RUN, NC29/NC30 + 5 self-controls RED)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
