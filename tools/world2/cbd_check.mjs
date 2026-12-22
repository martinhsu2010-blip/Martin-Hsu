// T-032 L3a-1 gates that need no browser. Usage: node tools/world2/cbd_check.mjs   (repository root)
// CB1 (part) finite attributes and unit normals of the static meshes and the furniture, both profiles;
//     the kit archetypes need Draco and are checked in cbd_check.py.
// CB3 layout: counts by type, heights, gaps, nothing on a carriageway, doors clear, colours.
// CB4 determinism: two plans and two builds are byte-identical, and match the recorded plan digest.
import { createHash } from 'node:crypto';
import * as T from '../../libs/three/build/three.module.js';

let failed = 0;
const gate = (name, ok, detail) => { console.log(name, ok ? 'PASS' : 'FAIL', JSON.stringify(detail)); if (!ok) failed++; };
let P, G;
try { [P, G] = [await import('../../js/world2/cbd/plan.js'), await import('../../js/world2/cbd/geometry.js')]; }
catch (e) { for (const g of ['CB1', 'CB3', 'CB4']) gate(g, false, { error: String(e.message).slice(0, 120) }); process.exit(1); }

const BASE = 2.2016, last = it => { let r; while (!(r = it.next()).done); return r.value; };
export function audit(g) {
    const { position: p, normal: n, uv, aMat } = g.attributes, out = { vertices: p.count, triangles: g.index.count / 3, bad: 0, maxNormalError: 0, index: 0, flat: 0 };
    for (let i = 0; i < p.count; i++) {
        if (![p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i), aMat.getX(i), aMat.getY(i)].every(Number.isFinite)) out.bad++;
        const e = Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1);
        out.maxNormalError = Math.max(out.maxNormalError, Number.isFinite(e) ? e : 9);
    }
    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    for (let i = 0; i < g.index.count; i += 3) {
        const [x, y, z] = [0, 1, 2].map(k => g.index.getX(i + k));
        if (Math.max(x, y, z) >= p.count) { out.index++; continue; }
        if (b.fromBufferAttribute(p, y).sub(a.fromBufferAttribute(p, x)).cross(c.fromBufferAttribute(p, z).sub(a)).length() < 1e-8) out.flat++;
    }
    out.maxNormalError = +out.maxNormalError.toFixed(4);
    return out;
}
const plan = P.planBlock();

// ---- CB1
{
    const rows = {};
    for (const fine of [true, false]) {
        const m = last(G.staticMeshes(plan, BASE, null, fine));
        for (const k in m) rows[k + (fine ? '' : ' low')] = audit(m[k].build(T));
        for (const id of G.PROPS) rows[id + (fine ? '' : ' low')] = audit(G.prop(id, fine).build(T));
        rows['crown' + (fine ? '' : ' low')] = audit(G.crown(fine).build(T));
    }
    // Signed bytes: a unit vector reads back within 1 %.
    gate('CB1 static', Object.values(rows).every(r => !r.bad && !r.index && !r.flat && r.maxNormalError < 0.01), rows);
}

// ---- CB3
{
    const B = plan.buildings, gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[1], b[0] - a[1]), Math.max(0, a[2] - b[3], b[2] - a[3]));
    const onRoad = (x, z, m) => plan.streets.some(s => { const along = s.a[1] === s.b[1], [t, d, t0, t1] = along ? [x, z - s.a[1], s.a[0], s.b[0]] : [z, x - s.a[0], s.a[1], s.b[1]]; return t > t0 && t < t1 && Math.abs(d) < s.half + m; });
    let minGap = Infinity, same = [];
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) {
        const g = gap(B[i].r, B[j].r);
        minGap = Math.min(minGap, g);
        if (g < 12 && (B[i].family === B[j].family || B[i].wall[1] === B[j].wall[1])) same.push([B[i].id, B[j].id]);
    }
    const bad = [];
    for (const b of B) {
        const [x0, x1, z0, z1] = b.r;
        // Footprint and every upper tier stay on the block, 2 m behind the kerb.
        for (const t of b.tiers) for (const [x, z] of t.poly) if (x < x0 - 1e-9 || x > x1 + 1e-9 || z < z0 - 1e-9 || z > z1 + 1e-9) bad.push(b.id + ' tier outside its footprint');
        for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) if (onRoad(x0 + (x1 - x0) * i / 20, z0 + (z1 - z0) * j / 20, 2 - 1e-9)) { bad.push(b.id + ' on a street'); i = 99; break; }
        for (let k = 1; k < b.tiers.length; k++) if (Math.abs(b.tiers[k].y0 - b.tiers[k - 1].y1) > 1e-9) bad.push(b.id + ' tiers do not stack');
    }
    for (const p of plan.props) {
        if (onRoad(p.x, p.z, 0.25)) bad.push(`${p.kind} on a carriageway ${p.x},${p.z}`);
        if (B.some(b => p.x > b.r[0] - 0.5 && p.x < b.r[1] + 0.5 && p.z > b.r[2] - 0.5 && p.z < b.r[3] + 0.5)) bad.push(`${p.kind} in a building ${p.x},${p.z}`);
        if (P.floorAt(p.x, p.z) !== P.CBD.walk) bad.push(`${p.kind} off the pavement ${p.x},${p.z}`);
        for (const e of plan.entrances) if (Math.hypot(p.x - e.x - e.n[0] * 1.5, p.z - e.z - e.n[1] * 1.5) < 1.2) bad.push(`${p.kind} in front of ${B[e.building].id}`);
    }
    for (let i = 0; i < plan.props.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(plan.props[i].x - plan.props[j].x, plan.props[i].z - plan.props[j].z) < 0.7) bad.push(`${plan.props[i].kind} inside ${plan.props[j].kind} ${plan.props[i].x},${plan.props[i].z}`);
    const count = (list, k) => list.reduce((o, e) => (o[e[k]] = (o[e[k]] || 0) + 1, o), {});
    const glass = B.filter(b => b.type === 'glass'), families = new Set(B.map(b => b.family)), kinds = count(plan.props, 'kind');
    const ok = B.length >= 12 && B.length <= 16 && glass.length >= 3 && glass.every(b => b.h >= 60 && b.h <= 160 && b.tiers.length >= 2) && B.filter(b => b.type === 'landmark').length === 1
        && minGap >= 1.5 && !same.length && !bad.length && families.size >= 5 && B.filter(b => b.helipad).length === 1 && ['lamp', 'tree', 'bench', 'bin', 'bollard'].every(k => kinds[k] >= 4)
        && P.floorAt(...plan.spawn) === P.CBD.walk;
    gate('CB3', ok, { buildings: B.length, types: count(B, 'type'), uses: count(B, 'use'), families: families.size, heights: B.map(b => +b.h.toFixed(1)), minGap: +minGap.toFixed(2), props: kinds, sameNeighbours: same, bad: bad.slice(0, 8), badCount: bad.length });
    console.log('| building | type | footprint m | height m | storeys | facade family |\n|---|---|---|---|---|---|');
    for (const b of B) console.log(`| ${b.id} | ${b.type} | ${b.w.toFixed(1)} x ${b.d.toFixed(1)} | ${b.h.toFixed(1)} | ${b.type === 'glass' ? Math.round(b.h / P.CBD.storey) : b.floors + 1} | ${b.family} |`);
}

// ---- CB4
{
    const digest = () => {
        const p = P.planBlock(), h = createHash('sha256').update(JSON.stringify([p, P.colliders(p), P.mapLayer(p), G.bands(p, BASE)]));
        const m = last(G.staticMeshes(p, BASE, null, true));
        for (const k in m) { const g = m[k].build(T); for (const a of [...Object.values(g.attributes), g.index]) h.update(new Uint8Array(a.array.buffer)); }
        return h.digest('hex');
    };
    const a = digest(), b = digest();
    let random = 0;
    const { readFileSync, readdirSync } = await import('node:fs'), dir = new URL('../../js/world2/cbd/', import.meta.url);
    for (const f of readdirSync(dir)) random += (readFileSync(new URL(f, dir), 'utf8').match(/Math\.random|Date\.now|new Date/g) || []).length;
    gate('CB4', a === b && !random, { digest: a.slice(0, 16), repeat: b.slice(0, 16), randomSources: random });
}
process.exit(failed ? 1 : 0);
