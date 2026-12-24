// T-036 gates of the shops that need no browser. Usage: node tools/world2/shops_check.mjs [S1,S5]   (repository root)
// S1  read back from the meshes, not from the plans: what is painted on a shopfront (trade, width, variant) and the
//     name on the board over it. Every name has one trade and hangs over a shop of that trade; at least 14 trades in
//     both cities together and 8 in each; two shops whose ends are less than 6 m apart never have the same trade.
// S5  the sets before the shops: before a shop of a trade they belong to, on level pavement, 2.6 m clear of doors, 2 m
//     of crossings, off every road; a walking strip of 1.8 m between set and wall (or, at the wall, outside the set)
//     without any solid thing; every piece of every kind stands on the ground or on another piece; each is solid.
import { floating } from './cbd_float.mjs';
import { bakeTerrain } from '../../js/world2/terrain.js';
import { ROADS2, JUNCTIONS } from '../../js/world2/roads.js';

let failed = 0;
const only = (process.argv[2] || '').split(',').filter(Boolean), wanted = g => !only.length || only.includes(g);
const gate = (name, ok, detail) => { console.log(name, ok ? 'PASS' : 'FAIL', JSON.stringify(detail)); if (!ok) failed++; };
const load = f => import(`../../js/world2/${f}.js`);
let S, C, G, P, BP, BL, BC, BS, BD;
try { [S, C, G, P, BP, BL, BC, BS, BD] = await Promise.all(['shops', 'cbd/city', 'cbd/geometry', 'cbd/plan', 'bay/plan', 'bay/land', 'bay/jobs', 'bay/shapes', 'bay/geo'].map(load)); }
catch (e) { for (const g of ['S1', 'S5']) if (wanted(g)) gate(g, false, { error: String(e.message).slice(0, 140) }); process.exit(1); }

const down = C.planCity(bakeTerrain({ roads: ROADS2, junctions: JUNCTIONS }).heightAt), bay = BP.planCity(), BASE = down.base;
const run = it => { for (const _ of it); };
// ---- shopfronts and boards of both cities out of their meshes: { trade, variant, ends: [[x, z], [x, z]], n, of }, { name, x, z }.
function downtown() {
    const fronts = [], boards = [];
    for (const b of down.buildings) {
        const g = new G.Geo(9000), base = BASE + (b.lift || 0); run(G.shell(g, [b], BASE, true)); const shell = g.count; run(G.detail(g, [b], BASE, null));
        for (let i = 0; i < g.count; i++) {
            const l = g.mat[i * 4], k = g.mat[i * 4 + 1], at = j => [g.pos[j * 3], g.pos[j * 3 + 1], g.pos[j * 3 + 2]], uv = j => [g.tex[j * 2], g.tex[j * 2 + 1]];
            if (l === P.LAYER.SHOP && k === 2 && i < shell && i + 3 < shell) {
                const [u, v] = uv(i), [u1, v1] = uv(i + 1), code = Math.floor(v + 1e-4); if (v1 !== v || uv(i + 3)[1] !== v + 1 || u1 - u !== code % 8) continue;
                const a = at(i), c = at(i + 1); fronts.push({ trade: Math.floor(u / 16), variant: code >> 3, ends: [[a[0], a[2]], [c[0], c[2]]], of: b.id }); i += 3;
            } else if ((l === P.LAYER.SIGNS || l === P.LAYER.SIGNS + 1) && k === 1 && i + 3 < g.count) {
                const c = [0, 1, 2].map(q => (at(i)[q] + at(i + 2)[q]) / 2), t = [0, 1].map(q => (uv(i)[q] + uv(i + 2)[q]) / 2);
                if (c[1] < base + 6) boards.push({ name: P.SIGNS[(l - P.LAYER.SIGNS) * 8 + 2 * (3 - Math.floor(t[1] * 4)) + Math.floor(t[0] * 2)], x: c[0], z: c[2] }); i += 3;
            }
        }
    }
    return { fronts, boards };
}
function seaside() {
    const fronts = [], boards = [];
    for (const b of [...bay.buildings, ...bay.low]) {
        const g = new BD.Mesh(30000), found = []; b.kind === 'opera' ? BS.opera(g, { ...b, y: BL.WALK }, false, true) : b.kind ? BS.pavilion(g, { ...b, y: BL.WALK }, false, true) : BS.tower(g, b, false, true);
        for (let i = 0; i < g.count; i += 2) {
            if (g.mat[i * 4 + 1] !== 3) continue;
            const u = g.tex[i * 2], trade = Math.floor(u / 64 + 1e-4), x = u - 64 * trade, wide = g.mat[i * 4] / 10, code = g.mat[i * 4 + 2], p = [g.pos[i * 3], g.pos[i * 3 + 2]];
            const s = found.at(-1); if (s && wide < 25.45 && x > 1e-3 || s && wide > 25.45) { s.ends[1] = p; s.line.push(p); } else found.push({ line: [p],  trade, variant: code % 64 >> 4, sign: code < 64 ? BP.SHOPS[code % 16] : null, ends: [p, p], of: b.id, wide });
            const q = found.at(-1); if (q.trade !== trade) q.mixed = true;
        }
        for (const s of found) { fronts.push(s); if (s.sign) boards.push({ name: s.sign, trade: s.trade }); if (s.wide < 25.45 && Math.hypot(s.ends[0][0] - s.ends[1][0], s.ends[0][1] - s.ends[1][1]) > s.wide + 0.1) s.mixed = true; }
    }
    return { fronts, boards };
}
const front = (p, f) => { const l = f.line || f.ends; let d = 99; for (let i = 1; i < l.length; i++) d = Math.min(d, off(p, [l[i - 1], l[i]])); return d; };
const off = (p, [a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
const cities = { cbd: downtown(), bay: seaside() };

if (wanted('S1')) {
    const out = { table: S.NAMES, wrong: [], alike: [], mixed: 0 }, all = new Set(); let ok = true;
    for (const [id, { fronts, boards }] of Object.entries(cities)) {
        const use = {}, names = new Set(), variants = {};
        for (const f of fronts) { const t = S.TRADES[f.trade]; use[t] = (use[t] || 0) + 1; all.add(t); (variants[t] ||= new Set()).add(f.variant); if (f.mixed || !(f.variant < S.VARIANTS) || !t) out.mixed++; }
        for (const b of boards) { names.add(b.name); const trade = b.trade ?? fronts.reduce((o, f) => { const d = off([b.x, b.z], f.ends); return d < o[0] ? [d, f.trade] : o; }, [3.3, -1])[1]; if (S.TRADES[trade] !== S.NAMES[b.name]) out.wrong.push([id, b.name, S.TRADES[trade] || 'no shop']); }
        const cells = new Map(); fronts.forEach((f, i) => { for (const e of f.ends) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const k = [Math.floor(e[0] / 6) + u, Math.floor(e[1] / 6) + v].join(); if (!cells.has(k)) cells.set(k, new Set()); cells.get(k).add(i); } });
        for (const c of cells.values()) { const l = [...c]; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { const a = fronts[l[i]], b = fronts[l[j]]; if (a.trade === b.trade && a.ends.some(p => b.ends.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 5.99))) out.alike.push([id, a.of, b.of, S.TRADES[a.trade]]); } }
        out[id] = { shops: fronts.length, boards: boards.length, names: names.size, trades: Object.keys(use).length, use, variations: Math.min(...Object.values(variants).map(v => v.size)) };
        ok &&= fronts.length > 100 && boards.length > 100 && out[id].trades >= 8;
    }
    for (const k of ['wrong', 'alike']) out[k] = [out[k].length, ...out[k].slice(0, 6)];
    out.trades = all.size;
    // TOPS says how high the window displays reach: nothing painted above it, or the shader would cut it off.
    const n = 256, d = new Uint8Array(n * n * 8); for (const _ of S.paintShops(d, n, 0)) void _;
    out.cutDisplays = S.TRADES.filter((t, i) => { for (let y = Math.ceil(S.TOPS[t] / S.TILE.show * 32 + 0.01); y < 32; y++) for (let x = 0; x < 64; x++) if (d[(n * n + ((4 + (i >> 2)) * 32 + y) * n + (i % 4) * 64 + x) * 4 + 3] > 20) return true; return false; });
    gate('S1', ok && !out.cutDisplays.length && all.size >= 14 && !out.wrong[0] && !out.alike[0] && !out.mixed, out);
}

if (wanted('S5')) {
    const out = {}; let ok = true;
    const D = down.props.set.data, sets = { cbd: Array.from({ length: D.length / 5 }, (_, i) => [D[i * 5], D[i * 5 + 2], D[i * 5 + 3], S.SET_KINDS[D[i * 5 + 4]]]), bay: bay.props.set.map(([x, z, ry, k]) => [x, z, ry, S.SET_KINDS[k]]) };
    const solids = { cbd: C.colliders(down).map(g => ({ ...g, y: 0 })), bay: BC.solids(bay).map(g => ({ ...g, prisms: [], y: BL.WALK })) };
    const doors = { cbd: down.buildings.map(b => ({ x: b.entrance.x, z: b.entrance.z, n: b.entrance.n })), bay: bay.doors }, zebra = { cbd: down.crossings, bay: bay.crossings };
    const level = { cbd: (x, z) => down.floorAt(x, z), bay: (x, z) => BL.floorAt(x, z) }, paved = { cbd: (x, z) => down.pavedAt(x, z) === P.CBD.walk, bay: (x, z) => bay.kerbed(x, z) };
    const inside = (R, x, z) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > z) !== (R[j][1] > z) && x < (R[j][0] - R[i][0]) * (z - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
    for (const id of ['cbd', 'bay']) {
        const r = out[id] = { sets: sets[id].length, kinds: {}, trade: [], ground: [], road: [], door: [], crossing: [], strip: [], solid: [] };
        const block = (x, z) => { for (const g of solids[id]) { if (Math.hypot(g.x - x, g.z - z) > g.r + 1) continue; const a = g.items; for (let i = 0; i < a.length; i += 7) { const lift = id === 'cbd' ? down.lift(x, z) : BL.WALK; if (a[i + 1] + a[i + 4] < lift + 0.1 || a[i + 1] - a[i + 4] > lift + 1.8) continue; const dx = x - a[i], dz = z - a[i + 2], c = Math.cos(a[i + 6]), s = Math.sin(a[i + 6]); if (Math.abs(dx * c - dz * s) < a[i + 3] && Math.abs(dx * s + dz * c) < a[i + 5]) return true; } for (const [p] of g.prisms) if (inside(p, x, z)) return true; } return false; };
        for (const [x, z, ry, kind] of sets[id]) {
            const s = S.SET[kind], c = Math.cos(ry), q = Math.sin(ry), at = (u, v) => [x + u * c + v * q, z - u * q + v * c], h = s.deep / 2, where = [kind, +x.toFixed(1), +z.toFixed(1)]; r.kinds[kind] = (r.kinds[kind] || 0) + 1;
            const best = cities[id].fronts.reduce((o, f) => { const d = front(at(0, -h), f); return d < o[0] ? [d, f] : o; }, [9, null]);
            if (!best[1] || !S.SETS[S.TRADES[best[1].trade]].includes(kind) || (s.wall ? best[0] > 0.3 : best[0] < 1.8)) r.trade.push([...where, S.TRADES[best[1]?.trade], +best[0].toFixed(2)]);
            const y0 = level[id](x, z);
            for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 0, 1]) { const p = at(u * s.hx, v * h), y = level[id](...p); if (!paved[id](...p)) r.road.push(where); else if (y === null || Math.abs(y - y0) > 0.02) r.ground.push([...where, y, y0]); }
            for (const d of doors[id]) { const dx = x - d.x, dz = z - d.z, n = dx * d.n[0] + dz * d.n[1], e = Math.abs(dx * d.n[1] - dz * d.n[0]); if (n > -0.5 && n < 3.5 && e < s.hx + 1.6) r.door.push([...where, +e.toFixed(1)]); }
            for (const k of zebra[id]) for (const e of [k.a, k.b]) if (Math.hypot(e[0] - x, e[1] - z) < 2 + s.hx) r.crossing.push(where);
            const from = s.wall ? h + 0.02 : -h - 1.8, to = s.wall ? h + 1.8 : -h - 0.02;
            strip: for (let v = from; v <= to + 1e-6; v += (to - from) / 9) for (let u = -s.hx; u <= s.hx + 1e-6; u += s.hx / 4) { const p = at(u, v); if (!paved[id](...p) || block(...p)) { r.strip.push([...where, +u.toFixed(2), +v.toFixed(2), paved[id](...p) ? 'solid' : 'no pavement']); break strip; } }
            for (const [u, v] of S.SET_SOLID[kind]) if (!block(...at(u, v))) r.solid.push(where);
        }
        const bad = ['trade', 'ground', 'road', 'door', 'crossing', 'strip', 'solid']; ok &&= r.sets >= 60 && Object.keys(r.kinds).length >= 8 && bad.every(k => !r[k].length); for (const k of bad) r[k] = r[k].length ? [r[k].length, ...r[k].slice(0, 4)] : 0;
    }
    // Each kind as the shader shows it: its parts of its meshes.
    out.floating = []; out.triangles = {};
    for (const fine of [true, false]) for (const kind of S.SET_KINDS) {
        const pos = [], index = []; let n = 0;
        for (const mesh of S.poolsOf(kind)) { const g = S.setGeo(new G.Geo(4000), mesh, () => ({ l: 0, k: 0, p: 20, c: [1, 1, 1] }), fine); if (fine) out.triangles[mesh] = g.n / 3; for (let i = 0; i < g.n; i += 3) if (S.setMask(kind) - 8 >> Math.floor(g.mat[g.i[i] * 4 + 2] / 10) & 1) for (let k = 0; k < 3; k++) index.push(n + g.i[i + k]); for (let i = 0; i < g.count * 3; i++) pos.push(g.pos[i]); n += g.count; }
        const f = floating(pos, index, 0, index.length, () => 0.02); if (!index.length || f.loose.length) out.floating.push([kind, fine, index.length / 3, f.loose[0]?.lo]);
        const lo = Math.min(...index.map(i => pos[i * 3 + 1])); if (lo > 0.03 || lo < -0.03) out.floating.push([kind, fine, 'foot at ' + lo]);
        const wide = Math.max(...index.map(i => Math.abs(pos[i * 3]))); if (wide > S.SET[kind].hx + 0.45) out.floating.push([kind, 'wide ' + wide.toFixed(2)]);
    }
    out.mostTriangles = Object.entries(out.triangles).reduce((s, [m, t]) => s + t * S.SET_CAP[m], 0);
    gate('S5', ok && !out.floating.length && out.mostTriangles <= 15000, out);
}
process.exit(failed ? 1 : 0);
