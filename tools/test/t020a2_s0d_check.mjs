// T-020A2-S0d independent oracle (D-186, S0d addendum v1.0). Test-only, cap <= 90 lines.
import crypto from 'node:crypto'; import fs from 'node:fs'; import zlib from 'node:zlib';

const [, , DIR, OUT] = process.argv; if (!DIR) throw new Error('usage: <resultsDir> [reportOutJson]');
const PROCS = ['proc1', 'proc2', 'proc3'], DTS = [0.01667, 0.03333, 0.05], SPDS = ['60', '100', '140', 'top'], E = 1e-4;
const ARCHS = ['SUPER_ferrari_default', 'MUSCLE', 'MONSTER', 'POLICE_fordcop_player', 'SUPER_porsche911', 'SUPER_lexuslc500'];
const VARS = ['V_BASE', 'V_SCALE_050', 'V_SCALE_075', 'V_FRONT_ONLY', 'V_REAR_ONLY', 'V_RAMP_015', 'V_RAMP_030'];
const BASE_SHA = 'd1a2f20abdd60f30f13187911d81e565f3a68d96860ace69b06d14b86a14a082', CACHE = 'vh-2026-12-02-02';
const sha = x => crypto.createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 16), fails = [], need = (c, m) => { if (!c) fails.push(m); };
const ldGz = u => JSON.parse(zlib.gunzipSync(fs.readFileSync(u)).toString()), ld = u => JSON.parse(fs.readFileSync(u, 'utf8'));
const ldQ5 = (dir, gz) => ld(new URL('manifest.json', dir)).files.filter(f => f.startsWith('q5')).flatMap(f => (gz ? ldGz : ld)(new URL(gz ? f : f + '.json', dir)).rows || []);
const s0c = new Map(ldQ5(new URL('./t020a2_s0c_results/proc1/', import.meta.url), true).filter(r => r.archetype === 'MONSTER' && r.V === 'V_BASE' && r.case === 'straight_stop').map(r => [`${r.dt}|${r.speed}`, r]));
const s0b = new Map(ldQ5(new URL('./t020a2_s0b_results/proc1/', import.meta.url), false).filter(r => r.archetype === 'MONSTER' && r.case === 'straight_stop').map(r => [`${r.dt}|${r.speed}`, r]));
const P = Object.fromEntries(PROCS.map(p => { const d = `${DIR}/${p}/`, m = ld(`${d}manifest.json`);
    return [p, { m, r0: ldGz(`${d}r0_gate.json.gz`), r1: ldGz(`${d}r1_base.json.gz`).rows, r2: ldGz(`${d}r2_variants.json.gz`).rows }]; }));
for (const p of PROCS) {
    const r0 = P[p].r0.rows; need(P[p].m.meta.index_sha256 === BASE_SHA && P[p].m.meta.cache === CACHE, `${p}: BASE hash/cache`);
    need(r0.length === 9 && r0.every(r => r.cls === s0c.get(r.k).cls && r.cls === s0b.get(r.k).cls && r.dgC === s0c.get(r.k).dg && r.dgB === sha(s0b.get(r.k).trace)), `${p}: R0 parity`);
}
const key = (r, v) => `${r.archetype}|${r.dt}|${r.speed}|${v ? r.V + '|' : ''}${r.seed}`;
const exp = (as, vs) => as.flatMap(a => DTS.flatMap(dt => SPDS.flatMap(s => (vs || ['']).flatMap(V => [1, 2, 3].map(sd => `${a}|${dt}|${s}|${vs ? V + '|' : ''}${sd}`)))));
const complete = (E0, rs, v) => { const c = new Map(); for (const r of rs) c.set(key(r, v), (c.get(key(r, v)) || 0) + 1); return rs.length === E0.length && E0.every(k => c.get(k) === 1); };
const r2As = P.proc1.m.r2_archetypes, EXP1 = exp(ARCHS, null), EXP2 = exp(r2As, VARS);
for (const p of PROCS) need(complete(EXP1, P[p].r1, false) && complete(EXP2, P[p].r2, true), `${p}: completeness`);
function own(r) {
    const t = r.trace, err = []; if (!t?.length) return ['no trace']; if (!r.reached) err.push('unreached');
    const up = Math.min(...t.map(p => p[1])), h = Math.min(...t.map(p => p[4])), j = Math.max(...t.map(p => Math.abs(p[5]))), pi = Math.max(...t.map(p => Math.abs(p[2]))), ro = Math.max(...t.map(p => Math.abs(p[3])));
    const st = t.find(p => p[6] <= 0.05), cls = !r.reached ? 'NOT_REACHED' : up < 0 || (h === 0 && j > 3) ? 'FLIP' : h < 4 || pi >= 0.1 ? 'PITCH_UP' : 'STABLE';
    if (cls !== r.cls || Math.abs(up - r.up_min) > E || h !== r.contact_min || Math.abs(pi - r.max_pitch) > E || Math.abs(ro - r.max_roll) > E) err.push('cls/orient');
    if ((st?.[0] ?? null) !== r.stop_t || (st?.[7] ?? null) !== r.stop_d || (st ? t.at(-1)[0] < st[0] + 0.5 - r.dt - E : t.at(-1)[0] < 25 - r.dt - E)) err.push('stop/len');
    let k = 0, act = 0; for (const p of t) { const [bf, br] = [p[8], p[9]]; if (bf > 0 || br > 0) { k++; act++;
        const f = Math.min(1, k * r.dt / (r.V === 'V_RAMP_015' ? 0.15 : 0.30)), expB = { V_BASE: [100, 100], V_SCALE_050: [50, 50], V_SCALE_075: [75, 75], V_FRONT_ONLY: [200, 0], V_REAR_ONLY: [0, 200] }[r.V] || [+(100 * f).toFixed(2), +(100 * f).toFixed(2)];
        if (Math.abs(bf - expB[0]) > 0.02 || Math.abs(br - expB[1]) > 0.02) { err.push('brake'); break; } } else k = 0; }
    if (!act || (r.mm > 0) !== (r.step_status === 'STEP_MISMATCH')) err.push('act/mm');
    return err;
}
const traced = [...P.proc1.r1, ...P.proc1.r2].filter(r => r.seed === 1), ownErr = traced.flatMap(r => own(r).map(e => `${r.part}|${key(r, 1)}:${e}`));
need(traced.every(r => r.trace) && !ownErr.length, 'own: ' + ownErr.slice(0, 4).join('; '));
const grp = (rs, v) => { const m = new Map(); for (const r of rs) { const k = key(r, v).replace(/\|\d+$/, ''); (m.get(k) || m.set(k, []).get(k)).push(r); } return m; };
const R1A = PROCS.flatMap(p => P[p].r1), R2A = PROCS.flatMap(p => P[p].r2);
need(R1A.every(r => r.reached && (r.mm > 0) === (r.step_status === 'STEP_MISMATCH')) && R2A.every(r => r.reached && (r.mm > 0) === (r.step_status === 'STEP_MISMATCH')), 'stored mm/reached');
const r1M = new Map(R1A.map(r => [key(r, 0), r])); need(R2A.filter(r => r.V === 'V_BASE').every(r => r.cls === r1M.get(key(r, 0)).cls && r.dg === r1M.get(key(r, 0)).dg), 'R1/R2 V_BASE parity');
const g1 = grp(R1A, 0), g2 = grp(R2A, 1), spr = (rs, f) => +(Math.max(...rs.map(f)) - Math.min(...rs.map(f))).toFixed(5);
const noise = {
    r1_groups: g1.size, r1_multi_dg: [...g1.values()].filter(a => new Set(a.map(r => r.dg)).size > 1).length, r1_flips: [...g1.values()].filter(a => new Set(a.map(r => r.cls)).size > 1).length, r1_mm: R1A.filter(r => r.mm > 0).length,
    r2_groups: g2.size, r2_multi_dg: [...g2.values()].filter(a => new Set(a.map(r => r.dg)).size > 1).length, r2_flips: [...g2.values()].filter(a => new Set(a.map(r => r.cls)).size > 1).length, r2_mm: R2A.filter(r => r.mm > 0).length,
    r2_max_stop_d_spread: +Math.max(...[...g2.values()].map(a => spr(a, r => r.stop_d))).toFixed(3), r2_max_up_spread: +Math.max(...[...g2.values()].map(a => spr(a, r => r.up_min))).toFixed(5)
};
const sum = rs => ({ rows: rs.length, F: rs.filter(r => r.cls === 'FLIP').length, P: rs.filter(r => r.cls === 'PITCH_UP').length, S: rs.filter(r => r.cls === 'STABLE').length, unreach: rs.filter(r => !r.reached).length,
    min_up: +Math.min(...rs.map(r => r.up_min)).toFixed(4), max_pitch: +Math.max(...rs.map(r => r.max_pitch)).toFixed(4), min_contact: Math.min(...rs.map(r => r.contact_min)) });
const r1Summary = Object.fromEntries(ARCHS.map(a => [a, sum(R1A.filter(r => r.archetype === a))]));
const r2B = new Map(R2A.filter(r => r.V === 'V_BASE').map(r => [key(r, 0), r])), r2Summary = {};
for (const a of r2As) for (const V of VARS) {
    const rs = R2A.filter(r => r.archetype === a && r.V === V), dAll = rs.map(r => (r.stop_d - r2B.get(key(r, 0)).stop_d) / r2B.get(key(r, 0)).stop_d * 100);
    const nf = rs.filter(r => r2B.get(key(r, 0)).cls !== 'FLIP'), dNf = nf.map(r => (r.stop_d - r2B.get(key(r, 0)).stop_d) / r2B.get(key(r, 0)).stop_d * 100);
    const bySpd = Object.fromEntries(SPDS.map(s => { const x = rs.filter(r => r.speed === s); return [s, { ...sum(x), mean_stop_d: +(x.reduce((q, r) => q + r.stop_d, 0) / x.length).toFixed(2) }]; }));
    r2Summary[`${a}|${V}`] = { ...sum(rs), max_stop_d_pct_all: V === 'V_BASE' ? 0 : +Math.max(...dAll).toFixed(2), max_stop_d_pct_nonflip: V === 'V_BASE' ? 0 : +Math.max(...dNf).toFixed(2),
        cost_gt20_all: V === 'V_BASE' ? 0 : dAll.filter(x => x > 20).length, cost_gt20_nonflip: V === 'V_BASE' ? 0 : dNf.filter(x => x > 20).length, bySpd };
}
const C = x => JSON.parse(JSON.stringify(x)), pick = f => C(traced.find(f));
const neg = {
    mislabelled_variant: (r => (r.V = 'V_BASE', own(r).includes('brake')))(pick(r => r.part === 'R2' && r.V === 'V_SCALE_075')),
    flipped_class: (r => (r.cls = 'PITCH_UP', own(r).includes('cls/orient')))(pick(r => r.part === 'R2' && r.cls === 'FLIP')),
    missing_row: !complete(EXP2, P.proc1.r2.slice(1), true),
    truncated_trace: (r => (r.trace = r.trace.slice(0, 5), own(r).includes('stop/len')))(pick(r => r.part === 'R2' && r.cls === 'FLIP')),
    wrong_stop_d: (r => (r.stop_d += 5, own(r).includes('stop/len')))(pick(r => r.part === 'R2' && r.V === 'V_BASE')),
    step_mismatch_marked_ok: (r => (r.mm = 1, r.step_status = 'OK', own(r).includes('act/mm')))(pick(r => r.part === 'R1'))
};
const pos = {
    r0_monster_140_top_flip: P.proc1.r0.rows.filter(r => r.k.endsWith('|140') || r.k.endsWith('|top')).every(r => r.cls === 'FLIP'),
    r1_monster_driven_flip: r1Summary.MONSTER.F > 0, r2_monster_front_only_flip: r2Summary['MONSTER|V_FRONT_ONLY'].F > 0
};
for (const [k, v] of Object.entries(neg)) need(v, `neg ctrl failed: ${k}`);
for (const [k, v] of Object.entries(pos)) need(v, `pos ctrl failed: ${k}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ r0: P.proc1.r0.summary, r2_archetypes: r2As, noise, r1Summary, r2Summary, neg, pos, fails }, null, 1));
console.log('NEG_CTRL', Object.values(neg).filter(Boolean).length + '/' + Object.keys(neg).length, 'POS_CTRL', Object.values(pos).filter(Boolean).length + '/' + Object.keys(pos).length);
console.log('NOISE', JSON.stringify(noise));
for (const a of ARCHS) console.log('R1', a, JSON.stringify(r1Summary[a]));
for (const [k, s] of Object.entries(r2Summary)) console.log('R2', k, `F=${s.F} P=${s.P} S=${s.S} minUp=${s.min_up} maxP=${s.max_pitch} maxStopΔ(all/nf)=${s.max_stop_d_pct_all}%/${s.max_stop_d_pct_nonflip}% cost20(all/nf)=${s.cost_gt20_all}/${s.cost_gt20_nonflip}`);
for (const f of fails) console.log('FAIL', f); console.log('RESULT:', fails.length ? 'FAIL' : 'PASS'); process.exit(fails.length ? 1 : 0);
