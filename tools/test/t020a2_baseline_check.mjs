// T-020A2-S0 independent oracle (S0 method addendum v1.0 section 5). Own metric code: recomputes endpoints, terminal
// window, outcome class, validity, step status and speed masking from the raw files; checks matrix completeness
// against its own frozen row list; runs data-level negative controls; reports noise over 3 seeds x 3 processes.
// Usage: node tools/test/t020a2_baseline_check.mjs <resultsRoot with proc1 (traces) proc2 proc3> [report.json]
import fs from 'node:fs';

const ROOT = process.argv[2], OUT = process.argv[3], PROCS = ['proc1', 'proc2', 'proc3'], BASE = 'd1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082';
const ARCHS = ['SUPER_ferrari_default', 'MUSCLE', 'MONSTER', 'POLICE_fordcop_player', 'SUPER_porsche911', 'SUPER_lexuslc500'];
const DTS = [0.01667, 0.03333, 0.05], REL = { dig_L: 0.8, dig_R: 0.8, joy_full_release: 0.8, joy_full_deadzone: 0.8, joy_part_release: 0.8, reversal: 1.0 };
const REC_W = 0.05, REC_LAT = 2, LOCK_W = 0.15, E = 1e-9, fails = [], note = (ok, msg) => { if (!ok) fails.push(msg); return ok; };
const load = p => { const m = JSON.parse(fs.readFileSync(`${ROOT}/${p}/manifest.json`, 'utf8')), d = {};
    for (const f of m.files) { const j = JSON.parse(fs.readFileSync(`${ROOT}/${p}/${f}.json`, 'utf8')); const k = f.replace(/_\d+$/, ''); d[k] ??= { ...j, rows: [] }; if (j.rows) d[k].rows.push(...j.rows); }
    return { m, d }; };
const P = Object.fromEntries(PROCS.map(p => [p, load(p)]));
const k7 = r => [r.part, r.archetype, r.dt, r.speed, r.case, r.thr, r.variant].join('|');

// 1. BASE identity and P0 gate, re-derived from the committed A1 JSON with this file's own rule.
const A1 = JSON.parse(fs.readFileSync(new URL('./t020a1_s0_results/steer_baseline.json', import.meta.url), 'utf8')).matrix;
const aff = A1.map((r, i) => [r, i]).filter(([r]) => r.case !== 'neutral' && r.trace_run1.at(-1)[2] === 0 && Math.abs(r.trace_run1.at(-1)[3]) >= 0.3).map(([, i]) => i);
for (const p of PROCS) {
    const p0 = P[p].d.p0_replication;
    note(P[p].m.meta.index_sha256 === BASE, `${p}: BASE hash`);
    note(p0.reproduced === true && JSON.stringify(p0.affected_a1) === JSON.stringify(aff) && aff.length === 25, `${p}: P0 affected set / reproduction`);
    note(p0.gate_rows.every(g => g.w_a1 === A1[g.i].trace_run1.at(-1)[3] && Math.abs(g.w_new - g.w_a1) <= p0.tol.trace + E), `${p}: P0 gate values`);
    note(p0.controls.dt_BASE.verdict === 'PASS' && p0.controls.dt_ignored_control.verdict === 'FAIL', `${p}: dt control`);
}
// 2. Frozen row list (independent of the baseline's loops).
function expected() {
    const L = [], add = (...a) => L.push(a.join('|')), P2IN = ['dig_L', 'dig_R', 'reversal', 'joy_part_release'], SL = ['140', 'p90', 'top'];
    for (const a of ARCHS) for (const dt of DTS) {
        for (const c of Object.keys(REL)) add('P1', a, dt, 'top', c, 'neutral', 'imposed');
        for (const s of SL) for (const c of P2IN) for (const t of ['neutral', 'gas', 'brake']) { add('P2', a, dt, s, c, t, 'imposed'); add('P3', a, dt, s, c, t, 'driven'); }
        for (const c of ['dig_L', 'dig_R']) for (const t of ['neutral', 'rev']) add('P5', a, dt, '-20', c, t, 'reverse_travel');
        add('P5', a, dt, '100', 'reversal', 'neutral', 'steer_reversal');
        for (const s of ['60', '100', '140', 'top']) for (const m of ['brake', 'hand']) add('P6', a, dt, s, m);
    }
    for (const i of aff) add('P1', A1[i].archetype, A1[i].dt, '140', A1[i].case, 'neutral', 'imposed');
    for (const [a, c] of [['MONSTER', 'dig_L'], ['SUPER_ferrari_default', 'joy_part_release'], ['MUSCLE', 'joy_part_release']]) for (const dt of DTS)
        for (const v of ['ref', 'dv-1', 'dv-0.5', 'dv+0.5', 'dv+1', 'shift1']) add('P3', a, dt, 'top', c, 'neutral', v);
    for (const [a, c] of [['MONSTER', 'dig_L'], ['SUPER_ferrari_default', 'joy_part_release']]) for (const dt of DTS)
        for (const v of ['BASE_REF', 'F1', 'F2', 'F3', 'F4', 'F5']) add('P4', a, dt, 'top', c, 'neutral', v);
    return L.flatMap(k => [1, 2, 3].map(s => k + '|' + s));
}
const EXP = expected();
const rowsOf = d => ['p1', 'p2', 'p3', 'p4', 'p5'].flatMap(k => d[k]?.rows || []);
const keysOf = d => [...rowsOf(d).map(r => k7(r) + '|' + r.seed), ...(d.p6?.rows || []).map(r => [r.part, r.archetype, r.dt, r.speed, r.mode, r.seed].join('|'))];
function complete(keys) { const c = new Map(); for (const k of keys) c.set(k, (c.get(k) || 0) + 1);
    return EXP.length === keys.length && EXP.every(k => c.get(k) === 1); }
for (const p of PROCS) note(complete(keysOf(P[p].d)), `${p}: matrix completeness (${keysOf(P[p].d).length}/${EXP.length})`);

// 3. Per-row recomputation from the raw trace (columns: t, w, lateral km/h, forward km/h, yaw, max|steer|, hits, up.y).
function own(r) {
    const tR = +(REL[r.case] + (r.variant === 'shift1' ? r.dt : 0)).toFixed(5), tr = r.trace, err = [];
    const first = x => tr.find(p => p[0] >= x - E), e8 = first(tR + 0.8), e22 = first(tR + 2.2), at = tr.filter(p => p[0] <= tR + E).at(-1);
    if (Math.abs(r.tR - tR) > 1e-4) err.push('time origin');
    if (!e8 || !e22 || e22[0] - (tR + 2.2) > r.dt + 1e-4 || tr.at(-1)[0] < tR + 2.2 - E) return [...err, 'trace does not reach tR+2.2'];
    const win = tr.filter(p => p[0] >= tR + 2.0 - E && p[0] <= e22[0] + E), exp = Math.round(0.2 / r.dt) + 1;
    if (win.length < exp - 1) err.push('terminal window incomplete');
    let maxW = 0, sum = 0, maxLat = 0; for (const p of win) { maxW = Math.max(maxW, Math.abs(p[1])); sum += Math.abs(p[1]); maxLat = Math.max(maxLat, Math.abs(p[2])); }
    const cls = maxW <= REC_W && maxLat <= REC_LAT ? 'RECOVERED' : sum / win.length > LOCK_W ? 'LOCKED' : 'MARGINAL';
    let z = tr.length; while (z > 0 && tr[z - 1][5] <= 1e-6) z--;
    const tZ = z < tr.length ? tr[z][0] : null;
    if (tZ == null || tZ > tR + 2.0 + E) err.push('steering nonzero in terminal window');
    if (cls !== r.cls) err.push(`class ${r.cls} vs ${cls}`);
    if (Math.abs(e8[1] - r.w08) > 1e-5 || Math.abs(e22[1] - r.w22) > 1e-5 || Math.abs(e8[3] - r.kmh08) > 1e-3 || Math.abs(e22[2] - r.lat22) > 1e-3) err.push('endpoint values');
    if (Math.abs(r.off08 - (e8[0] - tR - 0.8)) > 1e-4 || Math.abs(r.off22 - (e22[0] - tR - 2.2)) > 1e-4) err.push('endpoint offsets');
    if (tZ !== r.tZ) err.push('tZ');
    if (Math.abs((e22[4] - at[4]) - r.yaw_release) > 1e-4) err.push('yaw since release');
    for (let i = 1; i < tr.length; i++) if (Math.abs(tr[i][4] - tr[i - 1][4]) > 4 * (tr[i][0] - tr[i - 1][0]) + 0.05) { err.push('heading wrap/discontinuity'); break; }
    if (Math.sign(e8[1]) !== Math.sign(r.w08) && Math.abs(r.w08) > 1e-4) err.push('sign');
    const v = r.valid, ok = v.airMax <= 0.05 && v.upMin >= 0.25 && !v.foreign.length && !v.exit;
    if (ok !== v.ok || Math.min(...tr.map(p => p[7])) < v.upMin - 1e-4 || (tr.some(p => p[6] === 0) && !(v.airMax > 0))) err.push('validity');
    if ((r.steps.mismatch > 0) !== (r.step_status === 'STEP_MISMATCH')) err.push('step status');
    return err;
}
const meta2 = r => { const err = [], cls = r.win_maxW <= REC_W && r.win_maxLat <= REC_LAT ? 'RECOVERED' : r.win_meanW > LOCK_W ? 'LOCKED' : 'MARGINAL';
    if (cls !== r.cls) err.push('class from stored window'); if ((r.steps.mismatch > 0) !== (r.step_status === 'STEP_MISMATCH')) err.push('step status');
    if (r.valid.ok !== (r.valid.airMax <= 0.05 && r.valid.upMin >= 0.25 && !r.valid.foreign.length && !r.valid.exit)) err.push('validity'); return err; };
// Speed masking (section 3): kmh at tR+0.8 more than 10 % below the matched BASE row; recovered-and-masked never counts as recovery.
function baseKey(r) {
    if (r.part === 'P2' && r.thr !== 'neutral') return k7({ ...r, thr: 'neutral' });
    if (r.part === 'P3' && r.variant === 'driven') return k7({ ...r, part: 'P2', variant: 'imposed', thr: 'neutral' });
    if (r.part === 'P3' && r.variant !== 'ref') return k7({ ...r, variant: 'ref' });
    if (r.part === 'P4' && r.variant !== 'BASE_REF') return k7({ ...r, variant: 'BASE_REF' });
    return null;
}
function maskCheck(rows) { const idx = new Map(rows.map(r => [k7(r) + '|' + r.seed, r])), err = [];
    for (const r of rows) { const bk = baseKey(r), b = bk && idx.get(bk + '|' + r.seed), m = !!b && r.kmh08 < 0.9 * b.kmh08;
        if (r.cls_eff !== undefined && !(r.part === 'P3' && r.variant === 'driven') && (m !== r.speed_masked || r.cls_eff !== (r.cls === 'RECOVERED' && m ? 'RECOVERED_SPEED_MASKED' : r.cls))) err.push(k7(r) + ' masking');
        r.o_masked = m; r.o_cls = r.cls === 'RECOVERED' && m ? 'RECOVERED_SPEED_MASKED' : r.cls; }
    return err; }
const R1 = rowsOf(P.proc1.d), traced = R1.filter(r => r.trace);
note(traced.length === R1.filter(r => r.seed === 1).length, 'proc1: every seed-1 row carries a trace');
const rowErr = traced.flatMap(r => own(r).map(e => k7(r) + ': ' + e));
note(!rowErr.length, 'trace recomputation: ' + rowErr.slice(0, 5).join('; '));
for (const p of PROCS) { const rs = rowsOf(P[p].d), e = [...rs.flatMap(r => meta2(r).map(x => k7(r) + '|' + r.seed + ': ' + x)), ...maskCheck(rs)]; note(!e.length, `${p}: stored-metric checks ${e.slice(0, 3).join('; ')}`); }

// 4. Negative controls on copies: each corruption must be detected.
const C = x => JSON.parse(JSON.stringify(x)), pick = f => C(traced.find(f));
const lockedRow = r => r.cls === 'LOCKED' && r.part === 'P1', recRow = r => r.cls === 'RECOVERED' && r.part === 'P2' && r.thr === 'gas';
const controls = {
    truncated_0p8_as_2p2: (() => { const r = pick(lockedRow); r.trace = r.trace.filter(p => p[0] <= r.tR + 0.8 + r.dt); return own(r).length > 0; })(),
    wrong_time_origin: (() => { const r = pick(lockedRow); r.tR += 0.5; return own(r).length > 0; })(),
    dropped_adverse_row: (() => { const ks = keysOf(P.proc1.d), i = ks.findIndex((k, j) => R1[j] && R1[j].cls === 'LOCKED'); return !complete(ks.filter((_, j) => j !== i)); })(),
    sign_error: (() => { const r = pick(lockedRow); r.w08 = -r.w08; return own(r).length > 0; })(),
    unit_error_lat_ms: (() => { const r = pick(r => r.part === 'P2' && r.cls === 'LOCKED' && Math.abs(r.lat22) > 10); r.trace.forEach(p => { p[2] /= 3.6; }); return own(r).length > 0; })(),
    wrapped_heading: (() => { const r = pick(lockedRow); r.trace.forEach(p => { p[4] = Math.atan2(Math.sin(p[4] + 2.5), Math.cos(p[4] + 2.5)); }); return own(r).length > 0; })(),
    zero_steer_class_while_command_nonzero: (() => { const r = pick(lockedRow); r.trace.forEach(p => { if (p[0] > r.tR + 1.9) p[5] = 0.01; }); return own(r).length > 0; })(),
    speed_masked_recovery: (() => { const rs = C(rowsOf(P.proc1.d).filter(r => r.part === 'P2')), r = rs.find(recRow); r.kmh08 *= 0.5; return maskCheck(rs).length > 0; })(),
    mismatched_substeps_marked_ok: (() => { const r = pick(r => r.part === 'P1'); r.steps.mismatch = 1; return own(r).length > 0; })()
};
for (const [k, v] of Object.entries(controls)) note(v, `negative control not detected: ${k}`);
// 5. Positive controls (all repeats): SUPER dig_L at top RECOVERED, MONSTER dig_L at top LOCKED (P1, A1 schedule).
const allRows = PROCS.flatMap(p => rowsOf(P[p].d).map(r => ({ ...r, proc: p })));
const pos = { SUPER_digL_top_RECOVERED: allRows.filter(r => r.part === 'P1' && r.speed === 'top' && r.case === 'dig_L' && r.archetype === 'SUPER_ferrari_default').every(r => r.cls === 'RECOVERED'),
    MONSTER_digL_top_LOCKED: allRows.filter(r => r.part === 'P1' && r.speed === 'top' && r.case === 'dig_L' && r.archetype === 'MONSTER').every(r => r.cls === 'LOCKED') };
for (const [k, v] of Object.entries(pos)) note(v, `positive control: ${k}`);

// 6. Noise and bistability over 3 seeds x 3 fresh processes; STEP_MISMATCH runs reported, excluded from noise.
const M = ['w08', 'w22', 'win_meanW', 'win_maxLat', 'kmh08', 'yaw_release'], FLOOR = { w08: 1e-5, w22: 1e-5, win_meanW: 1e-5, win_maxLat: 1e-3, kmh08: 1e-3, yaw_release: 1e-5 };
const groups = new Map(); for (const r of allRows) { const k = k7(r); groups.has(k) || groups.set(k, []); groups.get(k).push(r); }
const noise = {}, flips = [], mism = allRows.filter(r => r.step_status === 'STEP_MISMATCH').map(r => `${k7(r)}|${r.seed}|${r.proc}`);
for (const [k, rs] of groups) { const ok = rs.filter(r => r.step_status === 'OK'), part = rs[0].part; noise[part] ??= Object.fromEntries(M.map(m => [m, FLOOR[m]]));
    for (const m of M) if (ok.length) noise[part][m] = Math.max(noise[part][m], Math.max(...ok.map(r => r[m])) - Math.min(...ok.map(r => r[m])));
    const cs = new Set(rs.map(r => r.o_cls ?? r.cls)); if (cs.size > 1) flips.push({ key: k, classes: rs.map(r => `${r.proc}/s${r.seed}:${r.o_cls ?? r.cls}`) }); }
for (const p of Object.keys(noise)) for (const m of M) noise[p][m] = +noise[p][m].toFixed(6);
const drivenMasked = allRows.filter(r => r.part === 'P3' && r.variant === 'driven' && r.o_cls === 'RECOVERED_SPEED_MASKED').length;
const report = { base: BASE, rows_expected_per_process: EXP.length, traced_rows_rechecked: traced.length, controls, positive: pos, noise_N_per_part: noise,
    class_flip_groups: flips, step_mismatch_runs: mism, driven_recovered_speed_masked: drivenMasked, fails };
if (OUT) fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
console.log('CONTROLS', JSON.stringify(controls)); console.log('POSITIVE', JSON.stringify(pos));
console.log('NOISE', JSON.stringify(noise)); console.log('FLIPS', flips.length, 'STEP_MISMATCH', mism.length, 'TRACED', traced.length);
for (const f of fails) console.log('FAIL', f);
console.log('RESULT:', fails.length ? 'FAIL' : 'PASS');
process.exit(fails.length ? 1 : 0);
