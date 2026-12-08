// T-020A2-S0b independent oracle (S0b method addendum v1.0 section 5). Own metric code: recomputes Q1 classes/endpoints,
// Q2 hold classes, Q3 coast metrics and Q5 orientation classes from raw traces; completeness against its own row list;
// transition tables BASE -> variant with speed masking; data-level negative controls; noise over 3 fresh processes.
// Usage: node tools/test/t020a2_s0b_check.mjs <resultsRoot with proc1 (traces) proc2 proc3> [report.json]
import fs from 'node:fs';

const ROOT = process.argv[2], OUT = process.argv[3], PROCS = ['proc1', 'proc2', 'proc3'], E = 1e-9, fails = [], need = (ok, m) => { if (!ok) fails.push(m); return ok; };
const ARCHS = ['SUPER_ferrari_default', 'MUSCLE', 'MONSTER', 'POLICE_fordcop_player', 'SUPER_porsche911', 'SUPER_lexuslc500'], DTS = [0.01667, 0.03333, 0.05], VARS = ['V_BASE', 'V_F3a', 'V_F3b', 'V_F1a'];
const REL = { dig_L: 0.8, dig_R: 0.8, joy_full_release: 0.8, joy_full_deadzone: 0.8, joy_part_release: 0.8, reversal: 1.0 };
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const load = dir => { const m = rd(`${dir}/manifest.json`), d = {}; for (const f of m.files) { const j = rd(`${dir}/${f}.json`), k = f.replace(/_\d+$/, ''); d[k] ??= { ...j, rows: [] }; d[k].rows.push(...(j.rows || [])); } return { m, d }; };
const P = Object.fromEntries(PROCS.map(p => [p, load(`${ROOT}/${p}`)])), S0 = load(new URL('./t020a2_s0_results/proc1', import.meta.url).pathname).d;
const Q1 = d => ['q1_p1', 'q1_p2', 'q1_p3a', 'q1_p3b'].flatMap(k => d[k].rows), key = r => [r.part, r.archetype, r.dt, r.speed, r.case, r.thr, r.variant].join('|');
// 1. BASE identity and Q0 gate re-derived from the merged S0 JSON.
const s0p1 = new Map(S0.p1.rows.map(r => [[r.archetype, r.dt, r.speed, r.case, r.seed].join('|'), r]));
for (const p of PROCS) { const q0 = P[p].d.q0_gate;
    need(P[p].m.meta.index_sha256 === 'd1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082', `${p}: BASE hash`);
    const anchors = q0.rows.filter(c => s0p1.get(c.k).cls === 'LOCKED');
    need(anchors.length === 75 && anchors.every(c => c.cls === 'LOCKED' && c.dw22 <= 1e-5) && q0.rows.every(c => c.s0_cls === s0p1.get(c.k).cls), `${p}: Q0 gate`); }
// 2. Frozen row lists (own loops; the 25 P1@140 keys are read from the S0 file).
function expected() { const L = [], add = (...a) => L.push(a.join('|'));
    for (const a of ARCHS) for (const dt of DTS) { for (const c of Object.keys(REL)) add('P1', a, dt, 'top', c, 'neutral', 'imposed');
        for (const s of ['140', 'p90', 'top']) for (const c of ['dig_L', 'dig_R', 'reversal', 'joy_part_release']) for (const t of ['neutral', 'gas', 'brake']) { add('P2', a, dt, s, c, t, 'imposed'); add('P3', a, dt, s, c, t, 'driven'); } }
    for (const r of S0.p1.rows.filter(r => r.seed === 1 && r.speed === '140')) add('P1', r.archetype, r.dt, '140', r.case, 'neutral', 'imposed');
    for (const [a, c] of [['MONSTER', 'dig_L'], ['SUPER_ferrari_default', 'joy_part_release'], ['MUSCLE', 'joy_part_release']]) for (const dt of DTS) for (const v of ['ref', 'dv-1', 'dv-0.5', 'dv+0.5', 'dv+1', 'shift1']) add('P3', a, dt, 'top', c, 'neutral', v);
    return L.flatMap(k => VARS.flatMap(V => [1, 2, 3].map(s => `${k}|${V}|${s}`))); }
const EXP = expected(), complete = rs => { const c = new Map(); for (const r of rs) { const k = `${key(r)}|${r.V}|${r.seed}`; c.set(k, (c.get(k) || 0) + 1); } return rs.length === EXP.length && EXP.every(k => c.get(k) === 1); };
const N = { q2_slope: 5 * 2 * 6 * 3 * 3, q3_coast: 6 * 3 * 4 * 4, q5_orient: 6 * 3 * 11, q4_corner: 6 * 3 * 3 * 8 };
for (const p of PROCS) { need(complete(Q1(P[p].d)), `${p}: Q1 completeness`); for (const [k, n] of Object.entries(N)) need(P[p].d[k].rows.length === n, `${p}: ${k} count`); }
// 3. Q1 recomputation from traces (proc1, seed 1) and from stored windows (all rows).
const cls3 = (maxW, meanW, maxLat) => maxW <= 0.05 && maxLat <= 2 ? 'RECOVERED' : meanW > 0.15 ? 'LOCKED' : 'MARGINAL';
function own(r) { const tR = +(REL[r.case] + (r.variant === 'shift1' ? r.dt : 0)).toFixed(5), tr = r.trace, err = [], f = x => tr.find(p => p[0] >= x - E);
    if (Math.abs(r.tR - tR) > 1e-4) err.push('time origin');
    const e8 = f(tR + 0.8), e22 = f(tR + 2.2), at = tr.filter(p => p[0] <= tR + E).at(-1);
    if (!e8 || !e22 || !at || e22[0] > tR + 2.2 + r.dt + 1e-4) return [...err, 'trace does not reach tR+2.2'];
    const win = tr.filter(p => p[0] >= tR + 2.0 - E && p[0] <= e22[0] + E); if (win.length < Math.round(0.2 / r.dt)) err.push('window incomplete');
    const a = win.map(p => Math.abs(p[1])), c = cls3(Math.max(...a), a.reduce((s, x) => s + x, 0) / a.length, Math.max(...win.map(p => Math.abs(p[2]))));
    let z = tr.length; while (z > 0 && tr[z - 1][5] <= 1e-6) z--; const tZ = z < tr.length ? tr[z][0] : null;
    if (c !== r.cls) err.push(`class ${r.cls}/${c}`); if (tZ !== r.tZ || tZ == null || tZ > tR + 2.0 + E) err.push('tZ / steering in window');
    if (Math.abs(e8[1] - r.w08) > 1e-5 || Math.abs(e22[1] - r.w22) > 1e-5 || Math.abs(e8[3] - r.kmh08) > 1e-3 || Math.abs(e22[2] - r.lat22) > 1e-3 || Math.abs(e22[4] - at[4] - r.yaw_rel) > 1e-4) err.push('endpoints');
    for (let i = 1; i < tr.length; i++) if (Math.abs(tr[i][4] - tr[i - 1][4]) > 4 * (tr[i][0] - tr[i - 1][0]) + 0.05) { err.push('heading discontinuity'); break; }
    if ((r.val[0] <= 0.05 && r.val[1] >= 0.25 && !r.val[2] && !r.val[3]) !== r.ok || Math.min(...tr.map(p => p[7])) < r.val[1] - 1e-4) err.push('validity');
    if (r.mm > 0 && r.cls_status === 'OK') err.push('step status');
    return err; }
const R1 = Q1(P.proc1.d), traced = R1.filter(r => r.trace); need(traced.length === R1.filter(r => r.seed === 1).length, 'proc1: seed-1 traces');
const rowErr = traced.flatMap(r => own(r).map(e => `${key(r)}|${r.V}: ${e}`)); need(!rowErr.length, 'Q1 recomputation: ' + rowErr.slice(0, 4).join('; '));
for (const p of PROCS) need(Q1(P[p].d).every(r => r.cls === cls3(r.maxW, r.meanW, r.maxLat)), `${p}: Q1 stored-window classes`);
const invalid = PROCS.flatMap(p => Q1(P[p].d).filter(r => !r.ok).map(r => `${p}|${key(r)}|${r.V}|${r.seed}`));
// 4. Transitions BASE -> variant (seed 1, proc1), with the speed-masked rule (variant kmh08 < 0.9 x BASE).
const idx = new Map(R1.map(r => [`${key(r)}|${r.V}|${r.seed}`, r])), base = r => idx.get(`${key(r)}|V_BASE|${r.seed}`);
const eff = r => { const b = base(r); return r.V !== 'V_BASE' && r.cls === 'RECOVERED' && b && r.kmh08 < 0.9 * b.kmh08 ? 'RECOVERED_SPEED_MASKED' : r.cls; };
const trans = {}, lists = { driven_neutral_not_recovered: [], imposed_neutral_locked: [] }, newBad = [];
for (const r of R1.filter(r => r.seed === 1 && r.V !== 'V_BASE')) { const b = base(r), t = `${r.part}${r.variant === 'driven' ? 'a' : r.part === 'P3' ? 'b' : ''}|${r.thr}|${r.V}|${b.cls}->${eff(r)}`; trans[t] = (trans[t] || 0) + 1;
    if (b.cls === 'RECOVERED' && r.cls !== 'RECOVERED') newBad.push(`${key(r)}|${r.V}: ${r.cls}`); }
for (const b of R1.filter(r => r.seed === 1 && r.V === 'V_BASE' && r.thr === 'neutral')) { const row = `${key(b)}: ${b.cls} | ` + VARS.slice(1).map(V => `${V} ${eff(idx.get(`${key(b)}|${V}|1`))}`).join(', ');
    if (b.variant === 'driven' && b.cls !== 'RECOVERED') lists.driven_neutral_not_recovered.push(row); if (b.part === 'P2' && b.cls === 'LOCKED') lists.imposed_neutral_locked.push(row); }
need(lists.imposed_neutral_locked.length === 31 && lists.driven_neutral_not_recovered.length === 53, `S0 neutral LOCKED counts ${lists.imposed_neutral_locked.length}/${lists.driven_neutral_not_recovered.length}`);
// Control: F3 variants on gas rows must be digest-identical to V_BASE (F3 acts only when throttle is neutral).
const gasDiff = R1.filter(r => r.thr === 'gas' && (r.V === 'V_F3a' || r.V === 'V_F3b') && r.dg !== base(r).dg).length; need(!gasDiff, `F3 gas rows differ from BASE: ${gasDiff}`);
// 5. Q2 slope: hold class from the last sample, rolling direction vs label, monotonic in grade, BASE >= F3b >= F3a.
const holdCls = e => Math.abs(e[1]) <= 0.5 && e[2] <= 0.1 ? 'HOLD' : e[2] > 1 ? 'ROLL' : 'CREEP';
const q2err = rs => rs.flatMap(r => { const e = r.trace.at(-1), x = []; if (holdCls(e) !== r.cls || e[0] < 10 - E) x.push('class/length');
    if (r.cls !== 'HOLD' && (e[1] >= 0 || Math.sign(e[3]) !== (r.dir === 'uphill' ? -1 : 1))) x.push('direction'); if (r.foreign) x.push('contact'); return x.map(m => `${r.grade}|${r.dir}|${r.archetype}|${r.dt}|${r.V}: ${m}`); });
const Q2 = P.proc1.d.q2_slope.rows; need(!q2err(Q2).length, 'Q2: ' + q2err(Q2).slice(0, 3).join('; '));
const steep = {}; for (const r of Q2) { const k = [r.dir, r.archetype, r.dt, r.V].join('|'); (steep[k] ??= {})[r.grade] = r.cls === 'HOLD'; }
const mono = Object.values(steep).every(g => { const v = [2, 5, 8, 12, 16].map(x => g[x]); return v.every((h, i) => !h || v.slice(0, i).every(Boolean)); });
const top = k => { const g = steep[k]; return Math.max(0, ...[2, 5, 8, 12, 16].filter(x => g[x])); };
const order = Object.keys(steep).filter(k => k.endsWith('V_BASE')).every(k => top(k) >= top(k.replace('V_BASE', 'V_F3b')) && top(k.replace('V_BASE', 'V_F3b')) >= top(k.replace('V_BASE', 'V_F3a')));
// 6. Q3 coast metrics from 0.1 s samples; ordering d_40 (distance at 40 s): F3a >= F3b >= BASE (less coast brake coasts further).
const q3err = rs => rs.filter(r => { const h = r.trace.find(p => p[1] <= r.kmh / 2), f = r.trace.find(p => p[1] <= 5); return (h?.[0] ?? null) !== r.t_half || (h?.[2] ?? null) !== r.d_half || (f?.[0] ?? null) !== r.t_5kmh || r.trace.at(-1)[1] !== r.kmh_40 || r.trace.at(-1)[0] < 40 - E; }).length;
const Q3 = P.proc1.d.q3_coast.rows, q3k = (r, V, rs = Q3) => rs.find(x => x.archetype === r.archetype && x.dt === r.dt && x.speed === r.speed && x.V === V);
const q3order = rs => rs.filter(r => r.V === 'V_BASE').every(r => { const a = q3k(r, 'V_F3a', rs), b = q3k(r, 'V_F3b', rs); return a.d_40 >= b.d_40 - 0.01 && b.d_40 >= r.d_40 - 0.01; });
need(!q3err(Q3), `Q3 recomputation ${q3err(Q3)}`); need(q3order(Q3), 'Q3 coast ordering F3a >= F3b >= BASE');
// 7. Q5 orientation classes from full-resolution traces; Q4 handbrake control (V_F1a must not change handbrake rows).
const ocls = t => { const up = Math.min(...t.map(p => p[1])), h = Math.min(...t.map(p => p[4])), j = Math.max(...t.map(p => Math.abs(p[5]))), pi = Math.max(...t.map(p => Math.abs(p[2])));
    return up < 0 || (h === 0 && j > 3) ? 'FLIP' : h < 4 || pi >= 0.1 ? 'PITCH_UP' : 'STABLE'; };
const Q5 = P.proc1.d.q5_orient.rows; need(Q5.every(r => ocls(r.trace) === r.cls), 'Q5 orientation recomputation');
const Q4 = P.proc1.d.q4_corner.rows, hb = Q4.filter(r => r.thr === 'handbrake' && r.V === 'V_F1a').filter(r => r.dg !== Q4.find(x => x.thr === 'handbrake' && x.V === 'V_BASE' && x.archetype === r.archetype && x.dt === r.dt && x.kmh === r.kmh).dg).length;
need(!hb, `Q4 handbrake control: ${hb} V_F1a rows differ`);
// 8. Negative controls on copies (each must be detected) and positive controls.
const C = x => JSON.parse(JSON.stringify(x)), pick = f => C(traced.find(f)), L = r => r.cls === 'LOCKED' && r.V === 'V_BASE';
const controls = { truncated_trace: (r => (r.trace = r.trace.filter(p => p[0] <= r.tR + 0.8 + r.dt), own(r).length > 0))(pick(L)),
    wrong_time_origin: (r => (r.tR += 0.5, own(r).length > 0))(pick(L)), sign_error: (r => (r.w08 = -r.w08, own(r).length > 0))(pick(L)),
    unit_error_kmh: (r => (r.trace.forEach(p => { p[3] /= 3.6; }), own(r).length > 0))(pick(L)),
    dropped_adverse_row: !complete(R1.filter((r, i) => i !== R1.findIndex(L))),
    speed_masked_recovery: (r => { const b = base(r); r.kmh08 = 0.5 * b.kmh08; return eff(r) === 'RECOVERED_SPEED_MASKED'; })(C(R1.find(r => r.V === 'V_F3a' && r.cls === 'RECOVERED' && base(r).cls === 'LOCKED'))),
    mismatched_substeps_marked_ok: (r => (r.mm = 1, r.cls_status = 'OK', own(r).length > 0))(pick(L)),
    slope_sign_swapped: q2err(C(Q2).map(r => (r.trace.forEach(p => { p[1] = -p[1]; }), r))).length > 0,
    uphill_downhill_swapped: q2err(C(Q2).map(r => (r.dir = r.dir === 'uphill' ? 'downhill' : 'uphill', r))).length > 0,
    factor_label_swapped: !q3order(C(Q3).map(r => (r.V = r.V === 'V_BASE' ? 'V_F3a' : r.V === 'V_F3a' ? 'V_BASE' : r.V, r))) };
for (const [k, v] of Object.entries(controls)) need(v, `negative control not detected: ${k}`);
const mon = R1.filter(r => r.part === 'P1' && r.speed === 'top' && r.case === 'dig_L' && r.archetype === 'MONSTER');
const positive = { MONSTER_digL_top_BASE_LOCKED: mon.filter(r => r.V === 'V_BASE').every(r => r.cls === 'LOCKED'), MONSTER_digL_top_F3a_RECOVERED: mon.filter(r => r.V === 'V_F3a').every(r => eff(r) === 'RECOVERED'),
    slope_hold_monotonic_in_grade: mono, slope_hold_BASE_ge_F3b_ge_F3a: order };
for (const [k, v] of Object.entries(positive)) need(v, `positive control: ${k}`);
// 9. Noise: Q1 over 3 seeds x 3 processes (digests, class flips, w22/kmh08 spread); Q2-Q5 class flips over processes.
const groups = new Map(); for (const p of PROCS) for (const r of Q1(P[p].d)) { const k = `${key(r)}|${r.V}`; groups.has(k) || groups.set(k, []); groups.get(k).push({ ...r, p }); }
const noise = { q1_groups: groups.size, q1_multi_digest: 0, q1_class_flips: [], q1_max_dw22: 0, q1_max_dkmh08: 0, step_mismatch: PROCS.flatMap(p => Q1(P[p].d).filter(r => r.mm).map(r => `${p}|${key(r)}|${r.V}|${r.seed}`)) };
for (const [k, rs] of groups) { const ok = rs.filter(r => !r.mm); if (new Set(rs.map(r => r.dg)).size > 1) noise.q1_multi_digest++; if (new Set(rs.map(r => r.cls)).size > 1) noise.q1_class_flips.push(k);
    if (ok.length) { noise.q1_max_dw22 = Math.max(noise.q1_max_dw22, Math.max(...ok.map(r => r.w22)) - Math.min(...ok.map(r => r.w22))); noise.q1_max_dkmh08 = Math.max(noise.q1_max_dkmh08, Math.max(...ok.map(r => r.kmh08)) - Math.min(...ok.map(r => r.kmh08))); } }
for (const k of Object.keys(N)) noise[k + '_class_flips'] = P.proc1.d[k].rows.filter((r, i) => r.cls !== undefined && PROCS.some(p => P[p].d[k].rows[i].cls !== r.cls)).length;
const report = { rows_q1_expected: EXP.length, traced: traced.length, invalid, transitions: trans, new_locked_or_marginal: newBad, lists, f3_gas_control_differences: gasDiff, controls, positive, noise, fails };
if (OUT) fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
console.log('CONTROLS', JSON.stringify(controls)); console.log('POSITIVE', JSON.stringify(positive));
console.log('NOISE', JSON.stringify({ ...noise, q1_class_flips: noise.q1_class_flips.length, step_mismatch: noise.step_mismatch.length }), 'INVALID', invalid.length, 'NEW_BAD', newBad.length);
for (const f of fails) console.log('FAIL', f);
console.log('RESULT:', fails.length ? 'FAIL' : 'PASS'); process.exit(fails.length ? 1 : 0);
