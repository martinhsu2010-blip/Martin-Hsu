// T-035-1 gates of the bay city that need no browser. Usage: node tools/world2/bay_check.mjs [B2,B9]   (repository root)
// B2  footprints apart from each other, from every carriageway and listed road; furniture outside buildings and
//     (parked cars at kerbs apart) off the carriageway; doors clear; no piece of any tower, pavilion or piece of
//     furniture hangs in the air, no foundation over lower ground; 30-40 boats; two plans and builds are byte-identical, nothing random.
// B7  the towns the city replaces are in the registry under those ids; the others stay.
// B9  at least 10 clearly different tower forms, never the same form or colour side by side; five landmarks;
//     nothing over 120 m within 50 m of the approach line x = 1050; heights fall from the middle to both ends.
// B10 the water list of both cities; every jet leaves its nozzle upwards at v = sqrt(2 g h), lands in its own
//     basin and passes no wall or roof on its way; every basin has moving water.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { floating } from './cbd_float.mjs';
import { ROADS2, CROSS } from '../../js/world2/roads.js';
import { TOWNS } from '../../js/world2/towns/index.js';
import { heightFn } from '../../js/world2/terrain.js';
import * as SHOP from '../../js/world2/shops.js';

let failed = 0;
const only = (process.argv[2] || '').split(',').filter(Boolean), wanted = g => !only.length || only.includes(g);
const gate = (name, ok, detail) => { console.log(name, ok ? 'PASS' : 'FAIL', JSON.stringify(detail)); if (!ok) failed++; };
const load = f => import(`../../js/world2/${f}.js`);
let P, L, J, F, S, C, X, D, T;
try { [P, L, J, F, S, C, X, D, T] = await Promise.all(['bay/plan', 'bay/land', 'bay/jobs', 'fountains', 'bay/shapes', 'cbd/city', 'cbd/index', 'bay/props', 'bay/streets'].map(load)); }
catch (e) { for (const g of ['B2', 'B7', 'B9', 'B10']) gate(g, false, { error: String(e.message).slice(0, 140) }); process.exit(1); }

export const LISTED = ['Airport2–I14', 'F8–I18', 'I15–I17', 'I14–I18', 'I14–I17', 'Airport Town–I14', 'Cargo Park–I18', 'Vice Speedway–I18', 'Southgate–I17', 'C19–C20', 'C20–C21', 'C21–C22'];
const HALF = Object.fromEntries(Object.entries(CROSS).map(([k, l]) => [k, l.reduce((n, b) => n + b.w, 0) / 2])), G = 9.82;
const inside = (R, x, z) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > z) !== (R[j][1] > z) && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
const toLine = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
const edge = R => R.flatMap((a, i) => { const b = R[(i + 1) % R.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
const run = it => { let r; while (!(r = it.next()).done); return r.value.value; };
const city = P.planCity(), all = [...city.buildings, ...city.low], listed = ROADS2.filter(r => LISTED.includes(r.link));

if (wanted('B2')) {
    const out = { buildings: all.length, overlap: [], onRoad: [], onCarriageway: [], inBuilding: [], blockedDoors: [], hanging: [], loose: [], listed: new Set(listed.map(r => r.link)).size };
    all.forEach((a, i) => { for (const b of all.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 130 && P.overlap(a.podium, b.podium, 1)) out.overlap.push([a.id, b.id]); });
    // The ground 1.5 m before every wall: at the pavement, or where the foundation (1.8 m deep, 0.6 m to spare) reaches it.
    for (const b of all) { const low = Math.min(...edge(b.podium).map(p => { const l = Math.hypot(p[0] - b.x, p[1] - b.z), x = p[0] + (p[0] - b.x) / l * 1.5, z = p[1] + (p[1] - b.z) / l * 1.5; return L.floorAt(x, z) ?? L.landY(x, z, heightFn(x, z)); })); if (low < L.WALK - (b.part === 2 ? 1.2 : 0.2)) out.hanging.push([b.id, +low.toFixed(2)]); }
    for (const b of all) for (const p of edge(b.podium)) {
        for (const r of listed) for (let i = 1; i < r.pts.length; i++) if (toLine(p, r.pts[i - 1], r.pts[i]) < HALF[r.cls] + 0.5) out.onRoad.push([b.id, r.id]);
        if (b.part !== 2 && L.paved(...p) && !city.kerbed(...p)) out.onCarriageway.push([b.id, ...p.map(Math.round)]);
        for (const id in city.streets) { const s = city.streets[id]; if (T.project(s.pts, s.S, ...p)[1] < s.half + 0.5) out.onCarriageway.push([b.id, id]); }
    }
    // The raised bed in the middle of a boulevard: on its middle line, inside a run of lanes, 2 m from the end of it.
    const median = (x, z) => Object.keys(city.streets).some(id => { const s = city.streets[id]; if (s.type !== 3) return false; const [u, e] = T.project(s.pts, s.S, x, z); return Math.abs(e) < 0.7 && city.runs[id].some(([a, b, k]) => k === 'lanes' && b - a > 12 && u > a + 1.9 && u < b - 1.9); });
    for (const f of city.water) if (f.foot && !L.inLake(f.x, f.z)) { for (const p of edge(f.foot)) if (L.paved(...p) && !city.kerbed(...p)) out.onCarriageway.push([f.id, ...p.map(Math.round)]); for (const b of all) if (P.overlap(b.podium, f.foot, 0.3)) out.overlap.push([f.id, b.id]); }
    const size = { palm: 0.3, tree: 0.3, lamp: 0.2, post: 0.2, bench: 0.6, cafe: 1.1, planter: 0.6, bollard: 0.2, car: 1, signal: 0.2, bin: 0.3, set: 0.95 };
    let props = 0;
    for (const k in city.props) for (const [x, z] of city.props[k]) {
        props++;
        if (all.some(b => inside(b.podium, x, z))) out.inBuilding.push([k, Math.round(x), Math.round(z)]);
        if (k !== 'car' && k !== 'sunbed' && !median(x, z) && L.paved(x, z) && !city.kerbed(x, z)) out.onCarriageway.push([k, Math.round(x), Math.round(z)]);
        if (k !== 'car') for (const r of listed) for (let i = 1; i < r.pts.length; i++) if (toLine([x, z], r.pts[i - 1], r.pts[i]) < HALF[r.cls] - 0.6) out.onRoad.push([k, r.id, Math.round(x), Math.round(z)]);
    }
    // A moored boat lies along the quay: no part of its hull over the lower walk.
    const HULL = [[15, 4.2], [11, 3.4], [13, 4.6], [7.5, 2.5], [10, 5.2]]; out.boatOnWalk = [];
    for (const [x, z, ry, k] of city.boats) { const [l, w] = HULL[k], c = Math.cos(ry), s = Math.sin(ry), far = Math.max(...[-0.5, 0, 0.5].flatMap(u => [-0.5, 0.5].map(v => Math.abs(L.sd(x + u * l * c + v * w * s, z - u * l * s + v * w * c)[1])))); if (far > L.CANAL.half) out.boatOnWalk.push([Math.round(x), Math.round(z), +far.toFixed(1)]); }
    out.props = props; out.boats = city.boats.length; out.doors = city.doors.length;
    for (const d of city.doors) for (const k in size) for (const [x, z] of city.props[k]) { const dx = x - d.x, dz = z - d.z, a = dx * d.n[0] + dz * d.n[1], b = Math.abs(dx * d.n[1] - dz * d.n[0]); if (a > 0.1 && a < 3.2 && b < d.half * 0.6 + size[k]) out.blockedDoors.push([d.of, k, +a.toFixed(1), +b.toFixed(1)]); }
    // Pieces: a mesh is one or several welded parts, each of which must touch the ground or another part.
    const drop = (name, m, ground) => { const f = floating(m.pos, m.index, 0, m.index.length, ground); if (f.loose.length) out.loose.push([name, f.loose.length, f.loose.slice(0, 2).map(q => [q.lo, q.hi].map(v => Array.isArray(v) ? v.map(w => +w.toFixed(1)) : v))]); };
    let meshes = 0;
    const { Mesh } = await load('bay/geo');
    for (const b of all) for (const [near, fine] of [[false, false], [false, true], ...(b.part === 2 ? [] : [[true, true]])]) { const g = new Mesh(90000); for (const n of near ? [false, true] : [false]) b.kind === 'opera' ? S.opera(g, { ...b, y: L.WALK }, n, fine) : b.kind ? S.pavilion(g, { ...b, y: L.WALK }, n, fine) : S.tower(g, b, n, fine); drop(b.id + (near ? ' near' : fine ? ' far' : ' low'), g.pack(), () => L.WALK); meshes++; }
    for (const k of D.KINDS) for (const fine of [true, false]) { const g = D.prop(k, fine); if (k === 'shades') SHOP.setGeo(g, 'seats', () => ({ l: 0, k: 0, p: 20, c: [1, 1, 1] }), fine);      // a parasol stands in a table
        drop('prop ' + k, g.pack(), () => k.startsWith('boat') ? 0.35 : 0.02); meshes++; }
    out.meshes = meshes;
    const digest = () => { P.forgetCity(); const h = createHash('sha256'), c = P.planCity(); h.update(JSON.stringify([c.blocks, c.buildings, c.low, c.doors, c.water, c.props, c.boats])); for (const j of ['ground', 'works', 'skyline', 'shade']) { const g = run(J.JOBS[j]({ fine: true })); for (const k in g) if (ArrayBuffer.isView(g[k])) h.update(new Uint8Array(g[k].buffer, g[k].byteOffset, g[k].byteLength)); } return h.digest('hex').slice(0, 16); };
    out.digest = [digest(), digest()];
    const dir = new URL('../../js/world2/bay/', import.meta.url);
    out.random = [...readdirSync(dir).map(f => new URL(f, dir)), new URL('../fountains.js', dir)].reduce((n, f) => n + (readFileSync(f, 'utf8').match(/Math\.random|Date\.now|new Date/g) || []).length, 0);
    const lists = ['overlap', 'onRoad', 'onCarriageway', 'inBuilding', 'blockedDoors', 'hanging', 'loose', 'boatOnWalk'], ok = lists.every(k => !out[k].length) && out.digest[0] === out.digest[1] && !out.random && out.listed === LISTED.length && out.boats >= 30 && out.boats <= 40;
    for (const k of lists) out[k] = out[k].length ? [out[k].length, ...out[k].slice(0, 6)] : 0;
    gate('B2', ok, out);
}
if (wanted('B7')) {
    const ids = TOWNS.map(t => t.id), left = ids.filter(i => !L.REPLACES.includes(i));
    gate('B7', L.REPLACES.length === 2 && L.REPLACES.every(i => ids.includes(i)) && left.length === ids.length - 2, { replaced: L.REPLACES, left: left.length });
}
if (wanted('B9')) {
    const near = city.buildings.filter(b => b.part !== 2), forms = new Set(near.map(b => b.form)), twins = [], line = city.buildings.filter(b => b.h > 120 && b.x - Math.max(b.hx, b.hz) < 1100 && b.x + Math.max(b.hx, b.hz) > 1000 && Math.abs(b.x - 1050) < 50 + Math.max(b.w, b.q) / 2);
    let pairs = 0;
    city.buildings.forEach((a, i) => { for (const b of city.buildings.slice(i + 1)) { const gap = Math.hypot(a.x - b.x, a.z - b.z) - (Math.max(a.w, a.q) + Math.max(b.w, b.q)) / 2; if (gap > 30) continue; pairs++; if (a.form === b.form) twins.push([a.id, b.id, a.form]); } });
    const third = f => { const q = near.map(b => [Math.abs(L.sd(b.x, b.z, [0, 0])[0]), b.h]).filter(([s]) => f(s)).map(q => q[1]); return +(q.reduce((a, b) => a + b, 0) / q.length).toFixed(0); }, heights = [third(s => s < 180), third(s => s >= 180 && s < 330), third(s => s >= 330)];
    const landmarks = city.buildings.filter(b => b.landmark).map(b => [b.id, b.h]), tall = city.buildings.filter(b => !b.landmark).map(b => b.h);
    gate('B9', forms.size >= 10 && !twins.length && !line.length && landmarks.length === 5 && heights[0] > heights[2] && Math.max(...tall) <= 230, { towers: near.length, others: city.buildings.length - near.length, forms: [...forms], neighbours: pairs, twins, landmarks, onApproachLine: line.map(b => [b.id, b.h]), meanHeightMiddleToEnds: heights, highestOther: Math.max(...tall) });
}
if (wanted('B10')) {
    const cbd = C.planCity(() => 2.2), sets = { bay: city.water, cbd: X.waters(cbd, cbd.base).list }, out = {};
    let ok = true;
    for (const name in sets) {
        const kinds = {}, r = out[name] = { features: 0, kinds, pools: 0, sheets: 0, jets: 0, still: [], miss: [], hit: [], speed: 0, highest: 0 };
        const solid = name === 'bay' ? all.map(b => [b.podium, L.WALK + (b.podiumH || b.h)]) : cbd.buildings.map(b => [[[b.r[0], b.r[2]], [b.r[1], b.r[2]], [b.r[1], b.r[3]], [b.r[0], b.r[3]]], 1e3]);
        const open = sets[name].map(F.design), basins = open.flatMap(f => f.pools);
        sets[name].forEach((f, i) => {
            const o = open[i]; r.features++; kinds[f.kind] = (kinds[f.kind] || 0) + 1; r.pools += o.pools.length; r.sheets += o.sheets.length; r.jets += o.jets.length;
            // A pond or a swimming pool ripples and drifts; everything else also has jets or falling sheets.
            if (!o.jets.length && !o.sheets.length && !['pond', 'pool'].includes(f.kind)) r.still.push(f.id || f.kind);
            for (const j of o.jets) {
                r.speed = Math.max(r.speed, Math.abs(j.up - Math.sqrt(2 * G * j.h))); r.highest = Math.max(r.highest, j.h);
                const T = (j.up + Math.sqrt(j.up ** 2 + 2 * G * (j.y - j.land))) / G, x = j.x + j.dx * T, z = j.z + j.dz * T;
                if (!(j.up > 0 && T > 0 && T < 12) || !basins.some(p => Math.abs(p.y - j.land) < 0.12 && inside(p.ring, x, z))) r.miss.push([o.id, +x.toFixed(1), +z.toFixed(1), +j.land.toFixed(2)]);
                for (let k = 1; k < 24; k++) { const t = T * k / 24, px = j.x + j.dx * t, pz = j.z + j.dz * t, py = j.y + j.up * t - G * t * t / 2; if (solid.some(([R, top]) => py < top && inside(R, px, pz))) { r.hit.push([o.id, +px.toFixed(0), +pz.toFixed(0)]); break; } }
            }
        });
        ok &&= r.features > 0 && !r.still.length && !r.miss.length && !r.hit.length && r.speed < 0.02;
        r.speed = +r.speed.toFixed(4); for (const k of ['miss', 'hit']) r[k] = r[k].length ? [r[k].length, ...r[k].slice(0, 5)] : 0;
    }
    gate('B10', ok, out);
}
process.exit(failed ? 1 : 0);
