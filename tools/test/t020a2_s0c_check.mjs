// T-020A2-S0c independent oracle (S0c method addendum v1.0 section 6). Own metric/gate code; reads gzip/JSON raw traces.
// Usage: node tools/test/t020a2_s0c_check.mjs <resultsRoot with proc1 (traces) proc2 proc3> [oracle_report.json]
import fs from 'node:fs'; import zlib from 'node:zlib';

const ROOT = process.argv[2], OUT = process.argv[3], PROCS = ['proc1', 'proc2', 'proc3'], E = 1e-9, fails = [], need = (ok, m) => { if (!ok) fails.push(m); return ok; };
const ARCHS = ['SUPER_ferrari_default', 'MUSCLE', 'MONSTER', 'POLICE_fordcop_player', 'SUPER_porsche911', 'SUPER_lexuslc500'], DTS = [0.01667, 0.03333, 0.05];
const MULTS = ['1.05', '1.10', '1.15', '1.20', '1.25'], CANDS = [...MULTS.map(m => 'V_B0_' + m), ...MULTS.map(m => 'V_B1_' + m)], VARS = ['V_BASE', ...CANDS], GAS_V = ['V_BASE', 'V_B0_1.25', 'V_B1_1.25'];
const BASE_SHA = 'd1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082', CACHE = 'vh-2026-12-02-02', REL = { dig_L: 0.8, dig_R: 0.8, joy_full_release: 0.8, joy_full_deadzone: 0.8, joy_part_release: 0.8, reversal: 1.0 };
const REACH = { dig_L: 'DIGITAL', dig_R: 'DIGITAL', reversal: 'DIGITAL', joy_full_release: 'JOYSTICK_CARRYOVER', joy_full_deadzone: 'JOYSTICK_CARRYOVER', joy_part_release: 'SYNTHETIC' };
const rd = f => JSON.parse(f.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(f)).toString('utf8') : fs.readFileSync(f, 'utf8'));
const load = dir => { const m = rd(`${dir}/manifest.json`), d = {}; for (const f of m.files) { const j = rd(`${dir}/${f.endsWith('.gz') ? f : f + '.json'}`), k = f.replace(/(\.json\.gz|\.json)$/, '').replace(/_\d+$/, ''); d[k] ??= { ...j, rows: [] }; if (j.rows) d[k].rows.push(...j.rows); } return { m, d }; };
const P = Object.fromEntries(PROCS.map(p => [p, load(`${ROOT}/${p}`)])), S0 = load(new URL('./t020a2_s0_results/proc1', import.meta.url).pathname).d, S0B = load(new URL('./t020a2_s0b_results/proc1', import.meta.url).pathname).d;
const Q1 = d => ['q1_p1', 'q1_p2', 'q1_p3a', 'q1_p3b'].flatMap(k => d[k].rows), key = r => [r.part, r.archetype, r.dt, r.speed, r.case, r.thr, r.variant].join('|');
// 1. BASE identity, R0 parity (S0 75 anchors + S0b V_F1a P1/Q4), and S0 anchor reachability (10/6/9).
const s0p1 = new Map(S0.p1.rows.map(r => [[r.archetype, r.dt, r.speed, r.case, r.seed].join('|'), r])), s0bP1 = new Map(S0B.q1_p1.rows.filter(r => r.V === 'V_F1a').map(r => [[r.archetype, r.dt, r.speed, r.case, r.seed].join('|'), r])), s0bQ4 = new Map(S0B.q4_corner.rows.filter(r => r.V === 'V_F1a').map(r => [[r.archetype, r.dt, r.kmh, r.thr].join('|'), r]));
for (const p of PROCS) { const r0 = P[p].d.r0_gate, anc = r0.base_p1.filter(c => s0p1.get(c.k).cls === 'LOCKED');
    need(P[p].m.meta.index_sha256 === BASE_SHA && P[p].m.meta.cache === CACHE, `${p}: BASE hash/cache`);
    need(anc.length === 75 && anc.every(c => c.cls === 'LOCKED' && c.dw22 <= 1e-5 && c.dkmh08 <= 1e-3) && r0.base_p1.every(c => c.cls === s0p1.get(c.k).cls), `${p}: R0 BASE`);
    need(r0.f1a_p1.length === 399 && r0.f1a_p1.every(c => c.dg === s0bP1.get(c.k).dg) && r0.f1a_q4.length === 108 && r0.f1a_q4.every(c => c.dg === s0bQ4.get(c.k).dg), `${p}: R0 V_F1a`); }
const s0AncReach = { DIGITAL: 0, JOYSTICK_CARRYOVER: 0, SYNTHETIC: 0 }; for (const r of S0.p1.rows.filter(r => r.seed === 1 && r.cls === 'LOCKED')) s0AncReach[REACH[r.case]]++;
need(s0AncReach.DIGITAL === 10 && s0AncReach.JOYSTICK_CARRYOVER === 6 && s0AncReach.SYNTHETIC === 9, `reachability: ${JSON.stringify(s0AncReach)}`);
// 2. Completeness against own frozen loops (gas filter included).
function expected() { const L = [], add = (...a) => L.push(a.join('|'));
    for (const a of ARCHS) for (const dt of DTS) { for (const c of Object.keys(REL)) add('P1', a, dt, 'top', c, 'neutral', 'imposed');
        for (const s of ['140', 'p90', 'top']) for (const c of ['dig_L', 'dig_R', 'reversal', 'joy_part_release']) for (const t of ['neutral', 'gas', 'brake']) { add('P2', a, dt, s, c, t, 'imposed'); add('P3', a, dt, s, c, t, 'driven'); } }
    for (const r of S0.p1.rows.filter(r => r.seed === 1 && r.speed === '140')) add('P1', r.archetype, r.dt, '140', r.case, 'neutral', 'imposed');
    for (const [a, c] of [['MONSTER', 'dig_L'], ['SUPER_ferrari_default', 'joy_part_release'], ['MUSCLE', 'joy_part_release']]) for (const dt of DTS) for (const v of ['ref', 'dv-1', 'dv-0.5', 'dv+0.5', 'dv+1', 'shift1']) add('P3', a, dt, 'top', c, 'neutral', v);
    return L.flatMap(k => (k.includes('|gas|') ? GAS_V : VARS).flatMap(V => [1, 2, 3].map(s => `${k}|${V}|${s}`))); }
const EXP = expected(), complete = rs => { const c = new Map(); for (const r of rs) { const k = `${key(r)}|${r.V}|${r.seed}`; c.set(k, (c.get(k) || 0) + 1); } return rs.length === EXP.length && EXP.every(k => c.get(k) === 1); };
const NCNT = { q2_slope: 5 * 2 * 6 * 3 * 11, q3_coast: 6 * 3 * 4 * 11, q4_corner: 6 * 3 * 3 * 3 * 11 * 2, q5_orient: 6 * 3 * 11 * 11, q6_trans: 3 * 3 * 3 * 5 * 11, r4_exit: 4 };
for (const p of PROCS) { need(complete(Q1(P[p].d)), `${p}: Q1 completeness`); for (const [k, n] of Object.entries(NCNT)) need(P[p].d[k].rows.length === n, `${p}: ${k} count`); }
// 3. Independent trace recomputation (proc1) & stored checks (all 3 procs).
const cls3 = (maxW, meanW, maxLat) => maxW <= 0.05 && maxLat <= 2 ? 'RECOVERED' : meanW > 0.15 ? 'LOCKED' : 'MARGINAL';
function own(r) { const tR = +(REL[r.case] + (r.variant === 'shift1' ? r.dt : 0)).toFixed(5), tr = r.trace, err = [], f = x => tr.find(p => p[0] >= x - E);
    if (Math.abs(r.tR - tR) > 1e-4) err.push('tR'); const e8 = f(tR + 0.8), e22 = f(tR + 2.2), at = tr.filter(p => p[0] <= tR + E).at(-1);
    if (!e8 || !e22 || !at || e22[0] > tR + 2.2 + r.dt + 1e-4) return [...err, 'short trace'];
    const win = tr.filter(p => p[0] >= tR + 2.0 - E && p[0] <= e22[0] + E), a = win.map(p => Math.abs(p[1])), c = cls3(Math.max(...a), a.reduce((s, x) => s + x, 0) / a.length, Math.max(...win.map(p => Math.abs(p[2]))));
    let z = tr.length; while (z > 0 && tr[z - 1][5] <= 1e-6) z--; const tZ = z < tr.length ? tr[z][0] : null;
    if (win.length < Math.round(0.2 / r.dt) || c !== r.cls || tZ !== r.tZ || tZ == null || tZ > tR + 2.0 + E) err.push('win/cls/tZ');
    if (Math.abs(e8[1] - r.w08) > 1e-5 || Math.abs(e22[1] - r.w22) > 1e-5 || Math.abs(e8[3] - r.kmh08) > 1e-3 || Math.abs(at[3] - r.kmh_tR) > 1e-3 || Math.abs(e22[3] - r.kmh22) > 1e-3 || Math.abs(e22[2] - r.lat22) > 1e-3 || Math.abs(e22[4] - at[4] - r.yaw_rel) > 1e-4) err.push('endpoints');
    if (Math.abs(r.w08) > 1e-4 && Math.sign(e8[1]) !== Math.sign(r.w08)) err.push('sign');
    for (let i = 1; i < tr.length; i++) if (Math.abs(tr[i][4] - tr[i - 1][4]) > 4 * (tr[i][0] - tr[i - 1][0]) + 0.05) { err.push('heading'); break; }
    if ((r.val[0] <= 0.05 && r.val[1] >= 0.25 && !r.val[2] && !r.val[3]) !== r.ok || Math.min(...tr.map(p => p[7])) < r.val[1] - 1e-4 || (r.mm > 0) !== (r.step_status === 'STEP_MISMATCH') || (r.mm > 0 && r.cls_status === 'OK')) err.push('val/step');
    return err; }
const R1 = Q1(P.proc1.d), traced = R1.filter(r => r.trace); need(traced.length === R1.filter(r => r.seed === 1).length, 'proc1: seed-1 traces');
const rowErr = traced.flatMap(r => own(r).map(e => `${key(r)}|${r.V}: ${e}`)); need(!rowErr.length, 'Q1 own: ' + rowErr.slice(0, 4).join('; '));
for (const p of PROCS) need(Q1(P[p].d).every(r => r.cls === cls3(r.maxW, r.meanW, r.maxLat) && (r.mm > 0) === (r.step_status === 'STEP_MISMATCH')), `${p}: Q1 stored`);
const holdCls = e => Math.abs(e[1]) <= 0.5 && e[2] <= 0.1 ? 'HOLD' : e[2] > 1 ? 'ROLL' : 'CREEP';
const q2err = rs => rs.flatMap(r => { const e = r.trace.at(-1), x = []; if (holdCls(e) !== r.cls || e[0] < 10 - E) x.push('cls'); if (r.cls !== 'HOLD' && (e[1] >= 0 || Math.sign(e[3]) !== (r.dir === 'uphill' ? -1 : 1))) x.push('dir'); if (r.foreign) x.push('hit'); return x; });
const q3err = rs => rs.filter(r => { const h = r.trace.find(p => p[1] <= r.kmh / 2), f = r.trace.find(p => p[1] <= 5); return (h?.[0] ?? null) !== r.t_half || (h?.[2] ?? null) !== r.d_half || (f?.[0] ?? null) !== r.t_5kmh || r.trace.at(-1)[1] !== r.kmh_40 || r.trace.at(-1)[2] !== r.d_40 || r.trace.at(-1)[0] < 40 - E; }).length;
const q4err = rs => rs.filter(r => { const last = r.trace.filter(p => p[0] > 2 + E), w = last.reduce((s, p) => s + p[1], 0) / last.length, u = last.reduce((s, p) => s + p[2], 0) / last.length, rv = u * 3.6 > 5 && Math.abs(w) > 0.02, rad = rv ? +(u / Math.abs(w)).toFixed(2) : null;
    return Math.abs(w - r.yaw_rate) > 1e-4 || Math.abs(u * w - r.lat_acc) > 1e-2 || rv !== r.radius_valid || rad !== r.radius_m || (rv && Math.sign(w) !== (r.dir === 'L' ? 1 : -1)) || (r.thr === 'handbrake' && !r.hb_ok); }).length;
const ocls = t => { const up = Math.min(...t.map(p => p[1])), h = Math.min(...t.map(p => p[4])), j = Math.max(...t.map(p => Math.abs(p[5]))), pi = Math.max(...t.map(p => Math.abs(p[2]))); return up < 0 || (h === 0 && j > 3) ? 'FLIP' : h < 4 || pi >= 0.1 ? 'PITCH_UP' : 'STABLE'; };
const q5err = rs => rs.filter(r => { const s = r.trace.find(p => p[6] <= 0.05); return ocls(r.trace) !== r.cls || (s?.[0] ?? null) !== r.stop_t || (s?.[7] ?? null) !== r.stop_d; }).length;
const q6err = rs => rs.filter(r => { const t = r.trace, ws = t.map(p => p[1]), peak = +Math.max(...ws.map(Math.abs)).toFixed(5), rms = +Math.sqrt(ws.reduce((s, w) => s + w * w, 0) / ws.length).toFixed(5), up = Math.min(...t.map(p => p[3])), h = Math.min(...t.map(p => p[4])), end = t.at(-1)[0], needT = r.seq === 'b' ? 2.4 : r.seq === 'e' ? (r.t_stop ?? 25) + 1.5 : 2.0, m = r.V === 'V_BASE' ? 1 : +r.V.slice(5);
    const badSlip = t.some(([, , , , , sl, bf, br]) => br === 65 && bf === 0 ? sl !== 0.85 : (bf === 0 && br === 0 || bf === 90) ? sl !== 3.1 : (bf === 100 && br === 100) ? sl !== +(r.V.startsWith('V_B1_') ? 3.1 * m : 3.1).toFixed(4) : (bf === 6 && br === 6) && sl !== +(3.1 * m).toFixed(4));
    return Math.abs(peak - r.peak_w) > 1e-4 || Math.abs(rms - r.rms_w) > 1e-4 || up !== r.up_min || h !== r.contact_min || end < Math.min(25, needT) - E || badSlip; }).length;
const Q2 = P.proc1.d.q2_slope.rows, Q3 = P.proc1.d.q3_coast.rows, Q4 = P.proc1.d.q4_corner.rows, Q5 = P.proc1.d.q5_orient.rows, Q6 = P.proc1.d.q6_trans.rows, R4 = P.proc1.d.r4_exit.rows;
need(!q2err(Q2).length && !q3err(Q3) && !q4err(Q4) && !q5err(Q5) && !q6err(Q6), `Q2-Q6 recompute (${q2err(Q2).length}/${q3err(Q3)}/${q4err(Q4)}/${q5err(Q5)}/${q6err(Q6)})`);
need(R4.every(r => JSON.stringify(r.f60) === JSON.stringify(r.mode === 'handbrake' ? [0.85, 0.85] : r.V === 'V_B0_1.25' ? [3.875, 3.875] : [3.1, 3.1])), 'R4 persistence');
// 4. Identity controls, noise N (3 seeds x 3 procs), D-180 brake split & per-variant Spec v1.1 section 7 gates.
const byK = rs => new Map(rs.map(r => [`${key(r)}|${r.V}|${r.seed}`, r])), idx = byK(R1), base = r => idx.get(`${key(r)}|V_BASE|${r.seed}`), eff = (r, b = base(r)) => r.V !== 'V_BASE' && r.cls === 'RECOVERED' && b && r.kmh08 < 0.9 * b.kmh08 ? 'RECOVERED_SPEED_MASKED' : r.cls;
const q4Idx = new Map(Q4.map(r => [`${r.archetype}|${r.dt}|${r.kmh}|${r.thr}|${r.dir}|${r.V}`, r])), q5Idx = new Map(Q5.map(r => [`${r.archetype}|${r.dt}|${r.speed}|${r.case}|${r.V}`, r])), q6Idx = new Map(Q6.map(r => [`${r.archetype}|${r.dt}|${r.kmh}|${r.seq}|${r.V}`, r]));
const gasDiff = PROCS.reduce((s, p) => { const m = byK(Q1(P[p].d)); return s + Q1(P[p].d).filter(r => { const b = m.get(`${key(r)}|V_BASE|${r.seed}`); return r.thr === 'gas' && r.V !== 'V_BASE' && !r.mm && !b.mm && r.dg !== b.dg; }).length; }, 0);
const b0b1NeutDiff = PROCS.reduce((s, p) => { const m = byK(Q1(P[p].d)); return s + Q1(P[p].d).filter(r => { const b = m.get(`${key(r)}|${r.V.replace('B0', 'B1')}|${r.seed}`); return r.thr === 'neutral' && r.V.startsWith('V_B0_') && !r.mm && !b.mm && r.dg !== b.dg; }).length; }, 0);
const q4GasDiff = Q4.filter(r => { const b = q4Idx.get(`${r.archetype}|${r.dt}|${r.kmh}|gas|${r.dir}|V_BASE`); return r.thr === 'gas' && r.V !== 'V_BASE' && !r.mm && !b.mm && r.dg !== b.dg; }).length;
const q4HbDiff = Q4.filter(r => { const b = q4Idx.get(`${r.archetype}|${r.dt}|${r.kmh}|handbrake|${r.dir}|V_BASE`); return r.thr === 'handbrake' && r.V !== 'V_BASE' && !r.mm && !b.mm && r.dg !== b.dg; }).length;
const q5B0StraightDiff = Q5.filter(r => { const b = q5Idx.get(`${r.archetype}|${r.dt}|${r.speed}|straight_stop|V_BASE`); return r.case === 'straight_stop' && r.V.startsWith('V_B0_') && !r.mm && !b.mm && r.dg !== b.dg; }).length;
need(!gasDiff && !b0b1NeutDiff && !q4GasDiff && !q4HbDiff && !q5B0StraightDiff, `identity: gas=${gasDiff} b0b1=${b0b1NeutDiff} q4=${q4GasDiff}/${q4HbDiff} q5=${q5B0StraightDiff}`);
const q4SymMax = Math.max(...Q4.filter(r => r.dir === 'L' && r.thr !== 'handbrake').map(r => Math.abs(r.yaw_rate + q4Idx.get(`${r.archetype}|${r.dt}|${r.kmh}|${r.thr}|R|${r.V}`).yaw_rate)));
const steep = {}; for (const r of Q2) { const k = `${r.V}|${r.dir}|${r.archetype}|${r.dt}`; (steep[k] ??= {})[r.grade] = r.cls === 'HOLD'; }
const q2Mono = Object.values(steep).every(g => [2, 5, 8, 12, 16].map(x => g[x]).every((h, i, a) => !h || a.slice(0, i).every(Boolean)));
need(q2Mono && q4SymMax < 0.05, `q2Mono=${q2Mono} q4SymMax=${q4SymMax}`);
const allQ1 = PROCS.flatMap(p => Q1(P[p].d).map(r => ({ ...r, p }))), gQ1 = new Map(); for (const r of allQ1) { const k = `${key(r)}|${r.V}`; gQ1.has(k) || gQ1.set(k, []); gQ1.get(k).push(r); }
const noise = { q1_groups: gQ1.size, q1_multi_digest: 0, q1_class_flips: [], q1_max_dw22: 0, q1_max_dkmh08: 0, q1_base_N: { w08: 1e-5, w22: 1e-5, maxW: 1e-5, meanW: 1e-5, maxLat: 1e-3, kmh08: 1e-3 }, step_mismatch: allQ1.filter(r => r.mm).length, q2_q6_mm: {} };
for (const [k, rs] of gQ1) { const ok = rs.filter(r => !r.mm); if (new Set(rs.map(r => r.dg)).size > 1) noise.q1_multi_digest++; if (new Set(rs.map(r => r.cls)).size > 1) noise.q1_class_flips.push(k);
    if (ok.length) { noise.q1_max_dw22 = Math.max(noise.q1_max_dw22, Math.max(...ok.map(r => r.w22)) - Math.min(...ok.map(r => r.w22))); noise.q1_max_dkmh08 = Math.max(noise.q1_max_dkmh08, Math.max(...ok.map(r => r.kmh08)) - Math.min(...ok.map(r => r.kmh08)));
        if (rs[0].V === 'V_BASE') for (const m of Object.keys(noise.q1_base_N)) noise.q1_base_N[m] = Math.max(noise.q1_base_N[m], +(Math.max(...ok.map(r => r[m])) - Math.min(...ok.map(r => r[m]))).toFixed(6)); } }
for (const k of ['q2_slope', 'q3_coast', 'q4_corner', 'q5_orient', 'q6_trans']) { const ms = { q2_slope: ['disp_m', 'speed_ms'], q3_coast: ['d_40', 'kmh_40'], q4_corner: ['yaw_rate', 'speed_loss_kmh'], q5_orient: ['up_min', 'max_pitch'], q6_trans: ['peak_w', 'rms_w'] }[k];
    noise[k + '_flips'] = P.proc1.d[k].rows.filter((r, i) => r.cls !== undefined ? PROCS.some(p => P[p].d[k].rows[i].cls !== r.cls) : PROCS.some(p => P[p].d[k].rows[i].flip !== r.flip)).length;
    noise.q2_q6_mm[k] = PROCS.reduce((s, p) => s + P[p].d[k].rows.filter(r => r.mm).length, 0);
    noise[k + '_base_N'] = Object.fromEntries(ms.map(m => [m, Math.max(...P.proc1.d[k].rows.map((r, i) => r.V !== 'V_BASE' ? 0 : +(Math.max(...PROCS.map(p => P[p].d[k].rows[i][m])) - Math.min(...PROCS.map(p => P[p].d[k].rows[i][m]))).toFixed(6)))])); }
const neut153 = R1.filter(r => r.seed === 1 && r.V === 'V_BASE' && r.thr === 'neutral' && r.cls !== 'RECOVERED'), m111 = new Map();
for (const r of R1.filter(r => r.seed === 1 && r.V === 'V_BASE' && r.thr === 'neutral')) m111.set([r.part, r.archetype, r.dt, r.speed, r.case].join('|'), r);
const neut111 = [...m111.values()].filter(r => r.cls !== 'RECOVERED'), prot20 = R1.filter(r => r.seed === 1 && r.V === 'V_BASE' && r.thr === 'brake' && r.cls === 'RECOVERED' && Math.abs(r.yaw_rel) <= 3);
need(neut111.length === 111 && prot20.length === 20, `counts neut111=${neut111.length} prot20=${prot20.length}`);
const a2v11_baseNorm_w08_gt015 = R1.filter(r => r.seed === 1 && r.V === 'V_BASE' && r.thr === 'neutral' && r.cls === 'RECOVERED' && Math.abs(r.w08) > 0.15).length;
const protKeys = new Set(prot20.map(key)), brkBase = R1.filter(r => r.seed === 1 && r.V === 'V_BASE' && r.thr === 'brake'), q3Base = new Map(Q3.filter(r => r.V === 'V_BASE').map(r => [`${r.archetype}|${r.dt}|${r.speed}`, r])), varSummary = {}, q1Trans = {};
for (const r of R1.filter(r => r.seed === 1 && r.V !== 'V_BASE')) { const b = base(r), tk = `${r.part}${r.variant === 'driven' ? 'a' : r.part === 'P3' ? 'b' : ''}|${r.thr}|${r.V}|${b.cls}->${eff(r, b)}`; q1Trans[tk] = (q1Trans[tk] || 0) + 1; }
for (const V of CANDS) {
    const rem153 = [], rem111 = []; let newLM = 0, neutMasked = 0, brkMasked = 0, maxLossPct = 0, w08L = 0, w08M = 0, redL = 0, redM = 0, protOk = 0, newPreSpun = 0, curedLR = 0, curedTot = 0, brkRes = 0; const resReach = { DIGITAL: 0, JOYSTICK_CARRYOVER: 0, SYNTHETIC: 0 };
    for (const b of neut153) { const rs = gQ1.get(`${key(b)}|${V}`), r1 = rs.find(r => r.p === 'proc1' && r.seed === 1), vb = x => gQ1.get(`${key(b)}|V_BASE`).find(y => y.seed === x.seed && y.p === x.p);
        if (!rs.every(r => eff(r, vb(r)) === 'RECOVERED')) rem153.push({ k: key(b), reach: REACH[b.case], b_cls: b.cls, fails: rs.filter(r => eff(r, vb(r)) !== 'RECOVERED').map(r => `${r.p}/s${r.seed}:${eff(r, vb(r))}`) });
        if (Math.abs(r1.w08) <= 0.15) b.cls === 'LOCKED' ? w08L++ : w08M++;
        if (b.meanW > 0 && (b.meanW - r1.meanW) / b.meanW >= 0.5 && (b.meanW - r1.meanW) > 3 * noise.q1_base_N.meanW) b.cls === 'LOCKED' ? redL++ : redM++;
        if (r1.kmh08 < b.kmh08 && b.kmh08 > 5) maxLossPct = Math.max(maxLossPct, +((b.kmh08 - r1.kmh08) / b.kmh08 * 100).toFixed(3)); }
    for (const b of neut111) if (!gQ1.get(`${key(b)}|${V}`).every(r => eff(r, gQ1.get(`${key(b)}|V_BASE`).find(x => x.seed === r.seed && x.p === r.p)) === 'RECOVERED')) rem111.push(key(b));
    for (const [k, rs] of gQ1) if (k.endsWith('|' + V)) for (const r of rs) { const b = gQ1.get(`${key(r)}|V_BASE`).find(x => x.seed === r.seed && x.p === r.p); if (b.thr !== 'brake' && b.cls === 'RECOVERED' && r.cls !== 'RECOVERED') newLM++; if (eff(r, b) === 'RECOVERED_SPEED_MASKED') b.thr === 'brake' ? brkMasked++ : neutMasked++; }
    for (const b of brkBase) { const r = idx.get(`${key(b)}|${V}|1`), bPre = Math.abs(b.yaw_rel) > 3, rPre = Math.abs(r.yaw_rel) > 3; if (protKeys.has(key(b)) && r.cls === 'RECOVERED' && !rPre) protOk++; if (!bPre && rPre) newPreSpun++;
        if ((b.cls !== 'RECOVERED' || bPre) && r.cls === 'RECOVERED' && !rPre) { curedTot++; if (b.cls === 'LOCKED') curedLR++; } if (r.cls !== 'RECOVERED' || rPre) { brkRes++; resReach[REACH[b.case]]++; } }
    const q4n = Q4.filter(r => r.thr === 'neutral' && r.V === V), q4b = r => q4Idx.get(`${r.archetype}|${r.dt}|${r.kmh}|neutral|${r.dir}|V_BASE`);
    const q4MaxW = Math.max(0, ...q4n.filter(r => Math.abs(q4b(r).yaw_rate) > 0.02).map(r => Math.abs(r.yaw_rate - q4b(r).yaw_rate) / Math.abs(q4b(r).yaw_rate) * 100)), q4MaxR = Math.max(0, ...q4n.filter(r => r.radius_valid && q4b(r).radius_valid).map(r => Math.abs(r.radius_m - q4b(r).radius_m) / q4b(r).radius_m * 100));
    const q4MaxLoss = Math.max(0, ...q4n.map(r => q4b(r).speed_loss_kmh > 1 ? Math.abs(r.speed_loss_kmh - q4b(r).speed_loss_kmh) / q4b(r).speed_loss_kmh * 100 : 0)), q4Inv = Q4.filter(r => r.V === V && !r.radius_valid).length;
    const q2Hold = Math.min(...ARCHS.flatMap(a => DTS.map(dt => Math.max(0, ...Q2.filter(r => r.V === V && r.archetype === a && r.dt === dt && r.cls === 'HOLD').map(r => r.grade))))), q3MaxD40 = Math.max(...Q3.filter(r => r.V === V).map(r => { const b = q3Base.get(`${r.archetype}|${r.dt}|${r.speed}`); return b.d_40 > 1 ? Math.abs(r.d_40 - b.d_40) / b.d_40 * 100 : 0; }));
    const q5v = Q5.filter(r => r.V === V), q5b = r => q5Idx.get(`${r.archetype}|${r.dt}|${r.speed}|${r.case}|V_BASE`), q5NewFlip = q5v.filter(r => r.cls === 'FLIP' && q5b(r).cls !== 'FLIP').length, q5NewPitchStr = q5v.filter(r => r.case === 'straight_stop' && r.cls === 'PITCH_UP' && q5b(r).cls === 'STABLE').length, q5NewPitchBrk = q5v.filter(r => r.case !== 'straight_stop' && r.cls === 'PITCH_UP' && q5b(r).cls === 'STABLE').length;
    const q5StopPct = Math.max(0, ...q5v.filter(r => r.case === 'straight_stop' && q5b(r).cls !== 'FLIP' && q5b(r).stop_d > 1 && r.stop_d != null).map(r => Math.max(Math.abs(r.stop_d - q5b(r).stop_d) / q5b(r).stop_d, Math.abs(r.stop_t - q5b(r).stop_t) / q5b(r).stop_t) * 100));
    const q6v = Q6.filter(r => r.V === V), q6b = r => q6Idx.get(`${r.archetype}|${r.dt}|${r.kmh}|${r.seq}|V_BASE`), q6NewFlip = q6v.filter(r => r.flip && !q6b(r).flip).length, q6NewLowUp = q6v.filter(r => r.up_min < 0.25 && q6b(r).up_min >= 0.25).length;
    const q6Seq = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map(s => [s, { d_peak: +Math.max(...q6v.filter(r => r.seq === s).map(r => Math.abs(r.peak_w - q6b(r).peak_w))).toFixed(5), d_rms: +Math.max(...q6v.filter(r => r.seq === s).map(r => Math.abs(r.rms_w - q6b(r).rms_w))).toFixed(5) }]));
    const pass = !rem153.length && !newLM && !neutMasked && maxLossPct <= 5 && protOk === 20 && !newPreSpun && q4MaxW <= 5 && q4MaxR <= 5 && q2Hold >= 5 && q3MaxD40 <= 5 && !q5NewFlip && !q5NewPitchStr && q5StopPct <= 5 && !q6NewFlip && !q6NewLowUp;
    varSummary[V] = { y1_rec153: 153 - rem153.length, y1_rec111: 111 - rem111.length, rem153_cnt: rem153.length, rem153, newLM, neutMasked, brkMasked, maxLossPct, y2_w08_L: w08L, y2_w08_M: w08M, y2_red50_L: redL, y2_red50_M: redM, br_prot20: protOk, br_new_prespun: newPreSpun, br_cured_LR: curedLR, br_cured_tot: curedTot, br_res: brkRes, br_res_reach: resReach, q4_neut_w_pct: +q4MaxW.toFixed(3), q4_neut_r_pct: +q4MaxR.toFixed(3), q4_neut_loss_pct: +q4MaxLoss.toFixed(3), q4_inv_rad: q4Inv, q2_min_hold: q2Hold, q3_d40_pct: +q3MaxD40.toFixed(3), q5_new_flip: q5NewFlip, q5_new_pitch_straight: q5NewPitchStr, q5_new_pitch_brk: q5NewPitchBrk, q5_stop_pct: +q5StopPct.toFixed(3), q6_new_flip: q6NewFlip, q6_low_up: q6NewLowUp, q6Seq, pass };
}
// 5. Data-level negative controls (16) and positive controls (6) on deep copies.
const C = x => JSON.parse(JSON.stringify(x)), pick = f => C(traced.find(f)), L = r => r.cls === 'LOCKED' && r.V === 'V_BASE';
const neg = { truncated_trace: (r => (r.trace = r.trace.filter(p => p[0] <= r.tR + 0.8 + r.dt), own(r).length > 0))(pick(L)), wrong_time_origin: (r => (r.tR += 0.5, own(r).length > 0))(pick(L)), sign_error: (r => (r.w08 = -r.w08, own(r).length > 0))(pick(L)),
    unit_error_kmh: (r => (r.trace.forEach(p => { p[3] /= 3.6; }), own(r).length > 0))(pick(L)), dropped_adverse_row: !complete(R1.filter((_, i) => i !== R1.findIndex(L))),
    speed_masked_recovery: (r => { const b = base(r); r.kmh08 = 0.5 * b.kmh08; return eff(r) === 'RECOVERED_SPEED_MASKED'; })(C(R1.find(r => r.V === 'V_B0_1.25' && r.cls === 'RECOVERED' && base(r).cls === 'LOCKED'))),
    mismatched_substeps_marked_ok: (r => (r.mm = 1, r.step_status = 'OK', own(r).length > 0))(pick(L)), slope_sign_swapped: q2err(C(Q2.filter(r => r.cls !== 'HOLD').slice(0, 10)).map(r => (r.trace.forEach(p => { p[1] = -p[1]; }), r))).length > 0,
    uphill_downhill_swapped: q2err(C(Q2.filter(r => r.cls !== 'HOLD').slice(0, 10)).map(r => (r.dir = r.dir === 'uphill' ? 'downhill' : 'uphill', r))).length > 0,
    variant_label_swapped: q6err([(r => (r.V = 'V_BASE', r))(C(Q6.find(r => r.seq === 'a' && r.V === 'V_B0_1.25')))]) > 0, boost_on_gas_row: q6err([(r => (r.trace.find(p => p[6] === 0 && p[7] === 0)[5] = 3.875, r))(C(Q6.find(r => r.seq === 'c' && r.V === 'V_B0_1.25')))]) > 0,
    boost_on_handbrake_frame: q6err([(r => (r.trace.find(p => p[7] === 65)[5] = 3.875, r))(C(Q6.find(r => r.seq === 'd' && r.V === 'V_B0_1.25')))]) > 0, b1_acting_on_reverse: q6err([(r => (r.trace.at(-1)[5] = 3.875, r))(C(Q6.find(r => r.seq === 'e' && r.V === 'V_B1_1.25')))]) > 0,
    near_zero_radius_denom: q4err([(r => (r.trace.forEach(p => { p[1] = 0.005; }), r.radius_valid = true, r))(C(Q4.find(r => r.thr === 'neutral' && r.V === 'V_BASE')))]) > 0, mirrored_sign_q4: q4err([(r => (r.dir = 'R', r))(C(Q4.find(r => r.dir === 'L' && r.radius_valid)))]) > 0,
    truncated_q6_trace: q6err([(r => (r.trace = r.trace.slice(0, 5), r))(C(Q6.find(r => r.seq === 'a' && r.V === 'V_BASE')))]) > 0 };
for (const [k, v] of Object.entries(neg)) need(v, `neg ctrl failed: ${k}`);
const mon1 = R1.filter(r => r.part === 'P1' && r.speed === 'top' && r.case === 'dig_L' && r.archetype === 'MONSTER');
const pos = { MONSTER_digL_top_BASE_LOCKED: mon1.filter(r => r.V === 'V_BASE').every(r => r.cls === 'LOCKED'), MONSTER_digL_top_F1a_RECOVERED: P.proc1.d.r0_gate.f1a_p1.filter(r => r.k.startsWith('MONSTER|') && r.k.includes('|top|dig_L|')).every(r => r.cls === 'RECOVERED'),
    MONSTER_digL_top_B0_125_RECOVERED: mon1.filter(r => r.V === 'V_B0_1.25').every(r => eff(r) === 'RECOVERED'), BASE_prespun_brake_labelled: Math.abs(brkBase.find(r => r.part === 'P2' && r.archetype === 'MONSTER' && r.dt === 0.01667 && r.speed === '140' && r.case === 'dig_L').yaw_rel) > 3,
    protected20_exact: prot20.length === 20, reachability_25_anchors: s0AncReach.DIGITAL === 10 && s0AncReach.JOYSTICK_CARRYOVER === 6 && s0AncReach.SYNTHETIC === 9 };
for (const [k, v] of Object.entries(pos)) need(v, `pos ctrl failed: ${k}`);
const rep = { r0: P.proc1.d.r0_gate.summary, identity: { gasDiff, b0b1NeutDiff, q4GasDiff, q4HbDiff, q5B0StraightDiff }, q2Mono, q4SymMax: +q4SymMax.toFixed(5), a2v11_baseNorm_w08_gt015, noise, q1Trans, r4_exit: R4, varSummary, neg, pos, fails };
if (OUT) fs.writeFileSync(OUT, JSON.stringify(rep, null, 1));
console.log('NEG_CTRL', Object.values(neg).filter(Boolean).length + '/' + Object.keys(neg).length, 'POS_CTRL', Object.values(pos).filter(Boolean).length + '/' + Object.keys(pos).length);
console.log('NOISE', JSON.stringify({ ...noise, q1_class_flips: noise.q1_class_flips.length }));
for (const [V, s] of Object.entries(varSummary)) console.log(V, `rec153=${s.y1_rec153}/153 rec111=${s.y1_rec111}/111 newLM=${s.newLM} neutMsk=${s.neutMasked} brkMsk=${s.brkMasked} prot20=${s.br_prot20} br_cured=${s.br_cured_tot} q4w=${s.q4_neut_w_pct}% pass=${s.pass}`);
for (const f of fails) console.log('FAIL', f); console.log('RESULT:', fails.length ? 'FAIL' : 'PASS'); process.exit(fails.length ? 1 : 0);
