// Claude independent check of C2a geometry (T-018C2a review).
import fs from 'node:fs';
const html = fs.readFileSync('/home/claude/martin-hsu/index.html', 'utf8');
const B = '        // === WE03C2-FIXTURE BEGIN ===', E = '        // === WE03C2-FIXTURE END ===';
const src = html.slice(html.indexOf(B), html.indexOf(E) + E.length);
const api = new Function('window', 'location', `'use strict';\n${src}\nreturn WE03C2_API;`)({ __VH: {} }, { search: '' });
const ceil = { R01: [12000, 3000, 300], R02: [20000, 5000, 600], R05: [5000, 1200, 150], R08: [8000, 2000, 240] }, lo = [0.5, 0.4, 0];
const out = {};
for (const p of ['R01', 'R02', 'R05', 'R08']) {
  const row = []; let ext = [];
  for (const lod of [0, 1, 2]) {
    const g = api.buildPrototypeGeometryData(p, lod), P = g.positions, I = g.indices;
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
    const key = (i) => `${P[3*i].toFixed(4)},${P[3*i+1].toFixed(4)},${P[3*i+2].toFixed(4)}`;
    const seen = new Set(); let dup = 0, zero = 0, bad = 0;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t+1], c = I[t+2]; if (a*3 >= P.length || b*3 >= P.length || c*3 >= P.length) bad++;
      const k = [key(a), key(b), key(c)].sort().join('|'); if (seen.has(k)) dup++; seen.add(k);
      const ux = P[3*b]-P[3*a], uy = P[3*b+1]-P[3*a+1], uz = P[3*b+2]-P[3*a+2], vx = P[3*c]-P[3*a], vy = P[3*c+1]-P[3*a+1], vz = P[3*c+2]-P[3*a+2];
      const cx = uy*vz-uz*vy, cy = uz*vx-ux*vz, cz = ux*vy-uy*vx; if (Math.hypot(cx, cy, cz) < 1e-8) zero++;
    }
    const nan = [...P].some((v) => !Number.isFinite(v));
    const pct = g.triangles / ceil[p][lod];
    row.push({ lod, tri: g.triangles, pctCeil: +pct.toFixed(3), inTarget: pct <= 1 && pct >= lo[lod] && g.triangles >= 12, dup, zero, bad, nan, w: +(mx[0]-mn[0]).toFixed(3), d: +(mx[2]-mn[2]).toFixed(3), h: +(mx[1]-mn[1]).toFixed(3) });
  }
  const ws = row.map(r => r.w), ds = row.map(r => r.d), hs = row.map(r => r.h);
  out[p] = { row, ordered: row[0].tri > row[1].tri && row[1].tri > row[2].tri, dW: +(Math.max(...ws)-Math.min(...ws)).toFixed(3), dD: +(Math.max(...ds)-Math.min(...ds)).toFixed(3), dH: +(Math.max(...hs)-Math.min(...hs)).toFixed(3) };
}
// independent fixture comparison
const d = JSON.parse(fs.readFileSync('/home/claude/martin-hsu/specs/we03/fixture_plan.json', 'utf8'));
const emb = api.getCanonicalObjects(); let mism = [];
const setOf = (id) => [40, 57, 60, 120].find((n) => d.sets[String(n)] ? d.sets[String(n)].includes(id) : d.sets['set_' + n]?.includes(id));
const canon = new Map(d.objects.map((o) => [o.id, o]));
for (const e of emb) { const c = canon.get(e.id); if (!c) { mism.push(['missing', e.id]); continue; }
  for (const k of ['proto', 'region', 'kind', 'phase']) if (c[k] !== e[k] && !(k === 'phase' && c[k] == null && e[k] == null)) mism.push([e.id, k, c[k], e[k]]);
  if (JSON.stringify(c.b) !== JSON.stringify(e.b)) mism.push([e.id, 'b']);
  if (JSON.stringify(c.owner_chunk_128) !== JSON.stringify(e.owner_chunk_128)) mism.push([e.id, 'owner']);
  if (JSON.stringify(c.coverage_chunks_128) !== JSON.stringify(e.coverage_chunks_128)) mism.push([e.id, 'cov']);
  if ((c.classification ?? null) !== e.classification) mism.push([e.id, 'class', c.classification, e.classification]);
}
const sets = {}; for (const n of [40, 57, 60, 120]) sets[n] = api.getCanonicalObjects(n).map((o) => o.id).sort();
const setKeys = Object.keys(d.sets); const setMatch = {};
for (const k of setKeys) { const n = +k.replace(/\D/g, ''); setMatch[k] = JSON.stringify([...d.sets[k]].sort()) === JSON.stringify(sets[n]); }
console.log(JSON.stringify({ geometry: out, analytic120: [40,57,60,120].map(n => api.getCanonicalObjects(n).reduce((s, o) => s + api.buildPrototypeGeometryData(o.proto, 0).triangles, 0)), embedded: emb.length, mismatches: mism.slice(0, 5), mismatchCount: mism.length, setMatch, canonKeys: Object.keys(d.objects[0]) }, null, 0));
const syn = d.objects.filter((o) => o.kind === 'SYNTHETIC_ONLY'); const ex = d.placed_outside_intended_region;
const embMap = new Map(emb.map((e) => [e.id, e]));
const exIds = new Set(ex.map((x) => x.id || x[0] || x));
let irBad = [];
for (const e of emb) { const c = canon.get(e.id); const intended = c.intended_region ?? (exIds.has(e.id) ? (ex.find((x) => (x.id || x[0] || x) === e.id).intended_region ?? null) : null);
  if ((c.intended_region ?? null) !== (e.intended_region ?? null)) irBad.push([e.id, c.intended_region, e.intended_region]); }
console.log('SYNkeys', Object.keys(syn[0]), 'classMissing', syn.filter((o) => !('classification' in o)).length, 'intendedMismatch', irBad.length, irBad.slice(0, 3), 'exSample', JSON.stringify(ex[0]), ['SYN_B3_R01_001', 'SYN_B3_R05_001', 'SYN_B1_R08_001'].map((i) => [i, embMap.get(i)?.minSet, embMap.get(i)?.classification]));
