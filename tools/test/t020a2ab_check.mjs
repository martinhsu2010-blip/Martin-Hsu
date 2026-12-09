// T-020A2a + T-020A2b independent oracle (Spec v1.4, Manifest v1.1). Cap <= 190 lines.
import crypto from 'node:crypto'; import fs from 'node:fs'; import zlib from 'node:zlib';

const [, , DIR, OUT] = process.argv; if (!DIR) throw new Error('usage: <resultsDir> [reportOutJson]');
const PROCS = ['proc1', 'proc2', 'proc3'], BASES = ['base1', 'base2', 'base3'], ALL = [...PROCS, ...BASES], E = 1e-4;
const BASE_SHA = 'd1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082', CACHE = 'vh-2026-12-02-02';
const PARTS = [['q1_p1', 399], ['q1_p2', 1944], ['q1_p3a', 1944], ['q1_p3b', 162], ['q2_slope', 180], ['q3_coast', 72], ['q4_corner', 324], ['q5_orient', 198], ['q6_trans', 135], ['s0d_driven', 216]];
const fails = [], need = (c, m) => { if (!c) fails.push(m); }, cl = x => JSON.parse(JSON.stringify(x));
const ld = p => JSON.parse(fs.readFileSync(p, 'utf8')), ldGz = p => (need(fs.statSync(p).size < 900 * 1024, `>900KB: ${p}`), JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString()));
const sha = s => crypto.createHash('sha1').update(JSON.stringify(s)).digest('hex').slice(0, 16), dgOf = r => r.dg ?? sha(r.trace);
const rk = (fp, r) => [fp, r.archetype, r.dt, r.speed, r.kmh, r.case, r.thr, r.variant, r.seed, r.grade, r.dir, r.seq].map(x => x ?? '').join('|');
const clsOrd = c => ({ RECOVERED: 0, MARGINAL: 1, LOCKED: 2 }[c] ?? 9), binOf = y => (y = Math.abs(y), y <= 0.5 ? 0 : y <= 1 ? 1 : 2), preSp = r => Math.abs(r.yaw_rel) > 3;
const mov = (fp, r) => r.archetype === 'MONSTER' && (fp === 'q5_orient' || ((fp === 'q1_p2' || fp === 'q1_p3a') && r.thr === 'brake') || (fp === 'q6_trans' && r.seq === 'e'));
function loadSet(d, isHead) {
    const m = ld(`${d}/manifest.json`), map = new Map(), parts = {};
    need(m.meta.cache === CACHE && (isHead ? m.meta.mode === 'HEAD' && m.meta.index_sha256 !== BASE_SHA : m.meta.mode === 'BASE' && m.meta.index_sha256 === BASE_SHA), `${d}: meta`);
    for (const [fp, n] of PARTS) {
        const rows = m.files.filter(f => f.startsWith(fp)).flatMap(f => ldGz(`${d}/${f}`).rows);
        need(rows.length === n, `${d}/${fp}: count ${rows.length}!=${n}`);
        for (const r of rows) { const k = rk(fp, r); need(!map.has(k), `${d}: dup ${k}`); map.set(k, r); need(r.mm === 0 && r.step_status === 'OK', `${d}: mm ${k}`); }
        parts[fp] = rows;
    }
    need(parts.q1_p1.concat(parts.q1_p2, parts.q1_p3a, parts.q1_p3b).every(r => r.ok && !r.cap), `${d}: q1 ok/cap`);
    need(parts.q2_slope.every(r => r.foreign === 0) && parts.s0d_driven.every(r => r.reached), `${d}: q2/s0d valid`);
    const extra = isHead ? { cmd: ldGz(`${d}/cmd_trace.json.gz`).rows, neg075: ldGz(`${d}/neg_scale075.json.gz`).rows[0] } : {};
    return { m, map, parts, ...extra };
}
const D = Object.fromEntries(ALL.map(n => [n, loadSet(`${DIR}/${n}`, n.startsWith('proc'))]));
need(new Set(PROCS.map(p => D[p].m.meta.index_sha256)).size === 1, 'proc sha mismatch');
const s0cD = new URL('./t020a2_s0c_results/proc1/', import.meta.url), s0dD = new URL('./t020a2_s0d_results/proc1/', import.meta.url);
const s0cM = ld(new URL('manifest.json', s0cD)), s0dM = ld(new URL('manifest.json', s0dD));
need(s0cM.meta.index_sha256 === BASE_SHA && s0cM.meta.cache === CACHE && s0dM.meta.index_sha256 === BASE_SHA, 'S0c/S0d meta');
const s0cB = new Map(), s0cA = new Map(), s0dB = new Map(), s0dR = new Map();
for (const [fp] of PARTS.slice(0, 9)) for (const r of s0cM.files.filter(f => f.startsWith(fp)).flatMap(f => ldGz(new URL(f, s0cD)).rows))
    if (r.V === 'V_BASE') s0cB.set(rk(fp, r), r); else if (r.V === 'V_B1_1.10') s0cA.set(rk(fp, r), r);
for (const r of ldGz(new URL('r1_base.json.gz', s0dD)).rows) s0dB.set(rk('s0d_driven', r), r);
for (const r of ldGz(new URL('r2_variants.json.gz', s0dD)).rows) if (r.V === 'V_RAMP_030') s0dR.set(rk('s0d_driven', r), r);
function complete(rows, expN) { const s = new Set(rows.map((r, i) => rk(r._fp || 'p', r) + '|' + (r.seed ?? i))); return rows.length === expN && s.size === expN; }
function ownS0d(r, isHead = true) {
    const t = r.trace, err = []; if (!t?.length) return ['no trace']; if (!r.reached) err.push('unreached');
    const up = Math.min(...t.map(p => p[1])), h = Math.min(...t.map(p => p[4])), j = Math.max(...t.map(p => Math.abs(p[5]))), pi = Math.max(...t.map(p => Math.abs(p[2]))), ro = Math.max(...t.map(p => Math.abs(p[3])));
    const st = t.find(p => p[6] <= 0.05), cls = up < 0 || (h === 0 && j > 3) ? 'FLIP' : h < 4 || pi >= 0.1 ? 'PITCH_UP' : 'STABLE';
    if (cls !== r.cls || Math.abs(up - r.up_min) > E || h !== r.contact_min || Math.abs(pi - r.max_pitch) > E || Math.abs(ro - r.max_roll) > E) err.push('cls/orient');
    if ((st?.[0] ?? null) !== r.stop_t || (st?.[7] ?? null) !== r.stop_d || (st ? t.at(-1)[0] < st[0] + 0.5 - r.dt - E : t.at(-1)[0] < 25 - r.dt - E)) err.push('stop/len');
    let k = 0; const rawDt = r.dt === 0.01667 ? 1 / 60 : r.dt === 0.03333 ? 1 / 30 : r.dt;
    for (const p of t) { if (p[8] > 0 || p[9] > 0) { k++; const eb = isHead && r.archetype === 'MONSTER' ? +(100 * Math.min(1, k * rawDt / 0.30)).toFixed(2) : 100; if (Math.abs(p[8] - eb) > 0.02 || Math.abs(p[9] - eb) > 0.02) { err.push('brake'); break; } } else k = 0; }
    if ((r.mm > 0) !== (r.step_status === 'STEP_MISMATCH')) err.push('mm'); return err;
}
function movJudge(r, refA) {
    const err = []; if (!refA) return ['no_ref'];
    if (clsOrd(r.cls) > clsOrd(refA.cls)) err.push('worse_cls');
    if (binOf(r.yaw_rel) > binOf(refA.yaw_rel)) err.push('worse_bin');
    if (!preSp(refA) && preSp(r)) err.push('new_prespun');
    return err;
}
// 1. Cross-process stability + S0d own check + Manifest v1.1 parity
const instH = [...D.proc1.map.keys()].filter(k => new Set(PROCS.map(p => D[p].map.get(k).dg)).size > 1);
const instB = [...D.base1.map.keys()].filter(k => new Set(BASES.map(b => D[b].map.get(k).dg)).size > 1);
need(!instH.length && !instB.length, `cross-proc instability H=${instH.length} B=${instB.length}`);
need(JSON.stringify(D.proc1.cmd) === JSON.stringify(D.proc2.cmd) && JSON.stringify(D.proc1.cmd) === JSON.stringify(D.proc3.cmd), 'cmd instability');
const s0dTrErr = D.proc1.parts.s0d_driven.filter(r => r.seed === 1).flatMap(r => ownS0d(r).map(e => `${r.archetype}|${r.dt}|${r.speed}:${e}`));
need(D.proc1.parts.s0d_driven.filter(r => r.seed === 1).every(r => r.trace?.length) && !s0dTrErr.length, 's0d trace: ' + s0dTrErr.slice(0, 3));
const par = {};
for (const [fp] of PARTS.slice(0, 9)) {
    const p = { nmEq: 0, nmClean: 0, nmAccMm: 0, monStatEq: 0, monMov: 0 };
    for (const r of D.proc1.parts[fp]) {
        const k = rk(fp, r), rb = D.base1.map.get(k), sB = s0cB.get(k), ref = s0cA.get(k) || sB;
        if (!sB.mm) need(rb.dg === dgOf(sB), `BASE parity ${k}`);
        if (mov(fp, r)) { p.monMov++; continue; }
        if (r.archetype !== 'MONSTER') { if (ref.mm) { p.nmAccMm++; need(r.cls === ref.cls && r.mm === 0, `acc_mm ${k}`); } else { p.nmClean++; if (r.dg === dgOf(ref)) p.nmEq++; else need(false, `nm parity ${k}`); } }
        else { need(r.dg === dgOf(ref), `mon parity ${k}`); p.monStatEq++; }
    }
    par[fp] = p;
}
need(par.q1_p1.nmEq === 291 && par.q1_p2.nmEq === 1620 && par.q1_p3a.nmEq === 1618 && par.q1_p3a.nmAccMm === 2 && par.q1_p3b.nmEq === 108 && par.q2_slope.nmEq === 150 && par.q3_coast.nmEq === 60 && par.q4_corner.nmEq === 270 && par.q5_orient.nmEq === 165 && par.q6_trans.nmEq === 90, 'non-MONSTER parity');
need(par.q1_p1.monStatEq === 108 && par.q1_p2.monMov === 108 && par.q1_p3a.monMov === 108 && par.q1_p3b.monMov === 0 && par.q1_p3b.monStatEq === 54 && par.q5_orient.monMov === 33 && par.q6_trans.monMov === 9, 'MONSTER partition mismatch');
const s0dNmEq = D.proc1.parts.s0d_driven.filter(r => r.archetype !== 'MONSTER' && r.dg === s0dB.get(rk('s0d_driven', r)).dg).length;
const s0dMonEq = D.proc1.parts.s0d_driven.filter(r => r.archetype === 'MONSTER' && r.dg === s0dR.get(rk('s0d_driven', r)).dg).length;
const s0dBaseEq = D.base1.parts.s0d_driven.filter(r => r.dg === s0dB.get(rk('s0d_driven', r)).dg).length;
need(s0dNmEq === 180 && s0dMonEq === 36 && s0dBaseEq === 216, `s0d parity nm=${s0dNmEq} mon=${s0dMonEq} base=${s0dBaseEq}`);
// 2. §4.2 A gates + Q2/Q3/Q4 + MONSTER moving keys + §4.3 S0d thresholds + C2 slip proxy
const q1All = (d, p) => d.parts[p], bQ1 = ['q1_p1', 'q1_p2', 'q1_p3a', 'q1_p3b'].flatMap(p => q1All(D.base1, p).map(r => [p, r]));
const neut153 = bQ1.filter(([, r]) => r.seed === 1 && r.thr === 'neutral' && r.cls !== 'RECOVERED');
const m111 = new Map(); for (const [p, r] of bQ1) if (r.seed === 1 && r.thr === 'neutral') m111.set([p === 'q1_p3a' || p === 'q1_p3b' ? 'q1_p3' : p, r.archetype, r.dt, r.speed, r.case].join('|'), r);
const neut111 = [...m111.values()].filter(r => r.cls !== 'RECOVERED'), prot20 = bQ1.filter(([, r]) => r.seed === 1 && r.thr === 'brake' && r.cls === 'RECOVERED' && !preSp(r));
need(neut153.length === 153 && neut111.length === 111 && prot20.length === 20, `A baselines ${neut153.length}/${neut111.length}/${prot20.length}`);
const neutFail = neut153.flatMap(([p, r]) => [1, 2, 3].flatMap(sd => PROCS.filter(pr => D[pr].map.get(rk(p, { ...r, seed: sd })).cls !== 'RECOVERED' || D[pr].map.get(rk(p, { ...r, seed: sd })).kmh08 < 0.9 * D.base1.map.get(rk(p, { ...r, seed: sd })).kmh08)));
const newLM = bQ1.filter(([, r]) => r.thr === 'neutral' && r.cls === 'RECOVERED').filter(([p, r]) => PROCS.some(pr => D[pr].map.get(rk(p, r)).cls !== 'RECOVERED')).length;
const protOk = prot20.filter(([p, r]) => PROCS.every(pr => { const h = D[pr].map.get(rk(p, r)); return h.cls === 'RECOVERED' && !preSp(h); })).length;
need(!neutFail.length && !newLM && protOk === 20, `A gates fail=${neutFail.length} newLM=${newLM} prot=${protOk}`);
need(D.proc1.parts.q2_slope.every((r, i) => r.dg === D.base1.parts.q2_slope[i].dg) && D.proc1.parts.q3_coast.every((r, i) => r.dg === D.base1.parts.q3_coast[i].dg), 'Q2/Q3 parity');
for (const [i, h] of D.proc1.parts.q4_corner.entries()) {
    const b = D.base1.parts.q4_corner[i];
    if (h.thr !== 'neutral') need(h.dg === b.dg && (h.thr !== 'handbrake' || h.hb_ok), `Q4 ${h.thr}`);
    else need(Math.abs(h.yaw_rate - b.yaw_rate) <= 0.01 && (Math.abs(b.yaw_rate) <= 0.02 || Math.abs(h.yaw_rate - b.yaw_rate) / Math.abs(b.yaw_rate) <= 0.05) && h.radius_valid === b.radius_valid && (!h.radius_valid || Math.abs(h.radius_m - b.radius_m) / b.radius_m <= 0.05), 'Q4 neu');
}
const movP23 = ['q1_p2', 'q1_p3a'].flatMap(fp => D.proc1.parts[fp].filter(r => mov(fp, r)).map(r => ({ fp, r, refA: s0cA.get(rk(fp, r)) })));
const movErr = movP23.flatMap(({ fp, r, refA }) => movJudge(r, refA).map(e => `${rk(fp, r)}:${e}`));
const bCls = movP23.filter(x => clsOrd(x.r.cls) < clsOrd(x.refA.cls)).length, bBin = movP23.filter(x => binOf(x.r.yaw_rel) < binOf(x.refA.yaw_rel)).length;
need(!movErr.length, 'Q1 moving fail: ' + movErr.slice(0, 3));
const br432 = ['q1_p2', 'q1_p3a'].flatMap(fp => D.proc1.parts[fp].filter(r => r.seed === 1 && r.thr === 'brake')), agg = rs => [0, 1, 2].map(b => rs.filter(r => binOf(r.yaw_rel) === b).length);
const byArch432 = Object.fromEntries([...new Set(br432.map(r => r.archetype))].map(a => [a, agg(br432.filter(r => r.archetype === a))]));
const oOrd = c => ({ STABLE: 0, PITCH_UP: 1, FLIP: 2 }[c] ?? 9), q5M = D.proc1.parts.q5_orient.filter(r => r.archetype === 'MONSTER'), q5B = D.base1.parts.q5_orient.filter(r => r.archetype === 'MONSTER');
need(q5M.every(r => r.cls !== 'FLIP' && oOrd(r.cls) <= oOrd(s0cA.get(rk('q5_orient', r)).cls)) && q5M.filter(r => r.case === 'straight_stop').every(r => r.up_min >= 0.95), 'Q5 MONSTER fail');
const q6M = D.proc1.parts.q6_trans.filter(r => r.archetype === 'MONSTER' && r.seq === 'e'), q6B = D.base1.parts.q6_trans.filter(r => r.archetype === 'MONSTER' && r.seq === 'e');
need(q6M.every(r => !r.flip) && q6B.filter(r => r.flip).length === 3, 'Q6 MONSTER e fail');
const s0dMon = D.proc1.parts.s0d_driven.filter(r => r.archetype === 'MONSTER'), s0dMb = D.base1.parts.s0d_driven.filter(r => r.archetype === 'MONSTER');
const minUpM = Math.min(...s0dMon.map(r => r.up_min)), nfPairs = s0dMon.map(r => [r, D.base1.map.get(rk('s0d_driven', r))]).filter(([, b]) => b.cls !== 'FLIP');
const nfPct = nfPairs.map(([h, b]) => [h.speed, (h.stop_d - b.stop_d) / b.stop_d * 100]);
const bySpd = Object.fromEntries(['60', '100', '140', 'top'].map(s => { const x = nfPct.filter(([sp]) => sp === s).map(([, d]) => d); return [s, x.length ? { n: x.length, mean: +(x.reduce((a, b) => a + b, 0) / x.length).toFixed(2), max: +Math.max(...x).toFixed(2) } : { n: 0 }]; }));
need(s0dMon.every(r => r.cls !== 'FLIP') && minUpM >= 0.95 && nfPct.every(([, d]) => d <= 10) && Object.values(bySpd).every(v => !v.n || v.mean <= 10), 'S0d MONSTER fail');
const slipSum = { brk432_any: br432.filter(r => r.slip.rl || r.slip.rr).length, s0d_mon_any: s0dMon.filter(r => r.slip.rl || r.slip.rr).length, s0d_min_skid: +Math.min(...s0dMon.map(r => Math.min(r.slip.rl_min, r.slip.rr_min))).toFixed(4) };
// 3. §4.4 Independent arithmetic oracle on cmd_trace
function cmdErr(c) {
    if (c.name === 'isolation_and_drift') return c.s1.rampT > 0 && c.s1.owned && c.m2Before[0] == null && c.m2After[0] == null && c.m2After[1] === 3.1 && c.sAfterFoot.rampT === c.s1.rampT && c.sAfterFoot.brk0 === 35 && c.sDr.rampT === 0 && c.sDr.slip[0] === 0.85 && c.sDr.brakes[2] === 65 && Math.abs(c.driftScore - c.dt * 360) < 1e-9 ? [] : ['isolation_and_drift'];
    let rT = 0, tc = 0; const err = [];
    if (c.archetype !== 'MONSTER' && (c.hasRampEnd || c.rows.some(p => p.hasRampProp))) err.push('prop');
    for (const p of c.rows) {
        const dt = p.dt === 0.01667 ? 1 / 60 : p.dt === 0.03333 ? 1 / 30 : p.dt; tc += dt;
        const el = c.archetype === 'MONSTER' && !p.gas && p.brk && !p.hb && p.u_pre > 2.0; rT = el ? rT + dt : 0;
        const boost = !p.hb && ((!p.gas && p.brk && p.u_pre > 2.0) || (!p.gas && !p.brk));
        const expS = p.hb ? 0.85 : boost ? 3.1 * 1.10 : 3.1, expB = p.hb ? [0, 0, 65, 65] : p.gas ? (p.u_pre < -1.5 ? [90, 90, 90, 90] : [0, 0, 0, 0]) : p.brk ? (p.u_pre > 2.0 ? Array(4).fill(el ? 100 * Math.min(1, rT / 0.30) : 100) : [0, 0, 0, 0]) : [6, 6, 6, 6];
        if (Math.abs(p.t_cum - tc) > 1e-4) err.push('tc');
        if (Math.abs((p.rampT || 0) - rT) > 1e-9) err.push('rampT');
        if (p.brakes.some((b, i) => Math.abs(b - expB[i]) > 1e-9)) err.push('brake');
        if (p.slip.some(s => Math.abs(s - expS) > 1e-12) || p.owned !== boost) err.push('slip');
    }
    return [...new Set(err)];
}
const cmdFails = D.proc1.cmd.flatMap(c => cmdErr(c).map(e => `${c.name}:${e}`));
need(!cmdFails.length, 'cmd_trace: ' + cmdFails.slice(0, 5));
// 4. §4.8 Negative (18) & positive (5) controls
const pickC = n => cl(D.proc1.cmd.find(c => c.name === n));
const neg = {
    wrong_ramp_gate: (c => (c.rows[0].brakes = [100, 100, 100, 100], cmdErr(c).includes('brake')))(pickC('ramp_full_0.01667')),
    wrong_archetype: (c => (c.rows[0].brakes = [5.56, 5.56, 5.56, 5.56], cmdErr(c).includes('brake')))(pickC('non_mon_0.01667')),
    changed_reverse_brake: (c => (c.rows[8].brakes = [75, 75, 75, 75], cmdErr(c).includes('brake')))(pickC('bounds_0.01667')),
    lost_handbrake_override: (c => (c.rows[3].slip = [3.1 * 1.10, 3.1 * 1.10], cmdErr(c).includes('slip')))(pickC('hb_int_0.01667')),
    incorrect_first_frame_order: (c => (c.rows[0].brakes = [0, 0, 0, 0], cmdErr(c).includes('brake')))(pickC('ramp_full_0.01667')),
    wrong_030_duration: (c => (c.rows[0].brakes = Array(4).fill(100 / 9), cmdErr(c).includes('brake')))(pickC('ramp_full_0.01667')),
    fixed_dt_overcount: (c => (c.rows[1].rampT = 2 / 60, cmdErr(c).includes('rampT')))(pickC('mixed_dt')),
    per_wheel_or_substep_overcount: (c => (c.rows[0].rampT *= 4, cmdErr(c).includes('rampT')))(pickC('ramp_full_0.01667')),
    gate_by_100_or_31: (c => (c.rows[1].brakes = [100, 100, 100, 100], cmdErr(c).includes('brake')))(pickC('ramp_full_0.01667')),
    missing_reset_neutral: (c => (c.rows[3].rampT = 0.05, cmdErr(c).includes('rampT')))(pickC('rel_mid_0.01667')),
    missing_reset_gas: (c => (c.rows[3].rampT = 0.05, cmdErr(c).includes('rampT')))(pickC('gas_int_0.01667')),
    missing_reset_hb: (c => (c.rows[3].rampT = 0.05, cmdErr(c).includes('rampT')))(pickC('hb_int_0.01667')),
    missing_reset_speed_le2: (c => (c.rows[1].rampT = 1 / 60, cmdErr(c).includes('rampT')))(pickC('bounds_0.01667')),
    shared_state_between_vehicles: (c => (c.m2After[0] = 0.05, cmdErr(c).includes('isolation_and_drift')))(pickC('isolation_and_drift')),
    flip_or_mask_suppression: (r => (r.cls = 'STABLE', ownS0d(r, false).includes('cls/orient')))(cl(D.base1.parts.s0d_driven.find(r => r.seed === 1 && r.cls === 'FLIP'))),
    missing_row: !complete(D.proc1.parts.s0d_driven.slice(1), 216),
    class_bin_prespun_suppression: (x => movJudge({ ...x.r, cls: 'LOCKED' }, x.refA).includes('worse_cls'))(movP23[0]),
    rejected_scale075_regression: movJudge(D.proc1.neg075, s0cA.get('q1_p2|MONSTER|0.01667|140||dig_L|brake|imposed|1|||')).length > 0
};
const pos = { neut153: neut153.length === 153, prot20: protOk === 20, s0d_base_flip: s0dMb.filter(r => r.cls === 'FLIP').length === 15, q5_base_flip: q5B.filter(r => r.cls === 'FLIP').length === 6, q6_base_flip: q6B.filter(r => r.flip).length === 3 };
for (const [k, v] of [...Object.entries(neg), ...Object.entries(pos)]) need(v, `ctrl failed: ${k}`);
const rep = { par, s0dNmEq, s0dMonEq, s0dBaseEq, neut153: neut153.length, neut111: neut111.length, protOk, movP23: { n: movP23.length, betterCls: bCls, betterBin: bBin, err: movErr.length }, agg432: { base: agg(['q1_p2', 'q1_p3a'].flatMap(fp => D.base1.parts[fp].filter(r => r.seed === 1 && r.thr === 'brake'))), aOnly: agg(['q1_p2', 'q1_p3a'].flatMap(fp => [...s0cA.values()].filter(r => r.seed === 1 && r.part === (fp === 'q1_p2' ? 'P2' : 'P3') && r.variant === (fp === 'q1_p2' ? 'imposed' : 'driven') && r.thr === 'brake'))), head: agg(br432) }, byArch432, q5_flips: [q5B.filter(r => r.cls === 'FLIP').length, q5M.filter(r => r.cls === 'FLIP').length], q6_flips: [q6B.filter(r => r.flip).length, q6M.filter(r => r.flip).length], s0d_mon: { flips: [s0dMb.filter(r => r.cls === 'FLIP').length, s0dMon.filter(r => r.cls === 'FLIP').length], minUpM: +minUpM.toFixed(4), bySpd, maxPctAll: +Math.max(...nfPct.map(([, d]) => d)).toFixed(2) }, slipSum, neg_scale075: { cls: D.proc1.neg075.cls, yaw_rel: D.proc1.neg075.yaw_rel }, neg, pos, fails };
if (OUT) fs.writeFileSync(OUT, JSON.stringify(rep, null, 1));
console.log('PARITY', JSON.stringify(par), 'S0D', s0dNmEq, s0dMonEq, 'MOV', bCls, bBin, 'S0D_COST', JSON.stringify(bySpd), 'AGG432', JSON.stringify(rep.agg432));
console.log('NEG_CTRL', `${Object.values(neg).filter(Boolean).length}/${Object.keys(neg).length}`, 'POS_CTRL', `${Object.values(pos).filter(Boolean).length}/${Object.keys(pos).length}`);
for (const f of fails) console.log('FAIL', f); console.log('RESULT:', fails.length ? 'FAIL' : 'PASS'); process.exit(fails.length ? 1 : 0);
