// T-039: draws the plan of the city (js/world2/tokyo/houses.js) from the streets of data.js. Run after tokyo_net.mjs:
//   node tools/world2/tokyo_plan.mjs            writes the file
//   node tools/world2/tokyo_plan.mjs --check    fails if the file is not what the streets and kits give
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const DIR = new URL('../../js/world2/tokyo/', import.meta.url), OUT = fileURLToPath(new URL('houses.js', DIR)), CHECK = process.argv.includes('--check');
if (!fs.existsSync(OUT)) fs.writeFileSync(OUT, "export const HOUSES = '', PLOTS = '', MARKS = {};\n");
const { SQUARE, TOWER, WHEEL, DISTRICTS } = await import(new URL('data.js', DIR));
const { streets, along, halfAt, canal, WATER, canalAt, onWalk, onRoad, streetAt, Hash, bounds, CURB } = await import(new URL('net.js', DIR));
const { inside, toQuay, plane } = await import(new URL('land.js', DIR));
const { random } = await import(new URL('geo.js', DIR));
const { KITS, FAMILY, FAMILIES } = await import(new URL('kits.js', DIR));
const { weights, bright, corridor, cornersOf, apart, noise, clamp, ss, toLand, ROW } = await import(new URL('plan.js', DIR));
const hyp = Math.hypot;

function makePlan() {
    const t0 = Date.now(), rnd = random(39039), taken = new Hash(24), solid = [], houses = [];
    const claim = Q => { taken.add(solid.length, ...bounds(Q)); solid.push(Q); };
    const free = (r, side, front, back) => {
        const Q = cornersOf(r, side, front, back), c = Math.cos(r.ry), s = Math.sin(r.ry), nu = Math.max(2, Math.ceil(r.w / 4)), nv = Math.max(2, Math.ceil(r.d / 4));
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { if (i > 0 && i < nu && j > 0 && j < nv && (i + j) % 2) continue; const u = r.w * (i / nu - 0.5), v = 0.25 - (r.d + 0.25) * j / nv, x = r.x + u * c + v * s, z = r.z - u * s + v * c; if (onWalk(x, z) || !inside(x, z) || corridor(x, z) < 0.5) return false; const k = canalAt(x, z); if (k && k.e < WATER.walk + 0.4 && k.out < 8) return false; }
        for (const [x, z] of cornersOf(r, 0)) if (toLand(x, z) < 5 || toQuay(x, z) < 7) return false;
        for (const i of taken.in(...bounds(Q))) if (!apart(Q, solid[i])) return false;
        return true;
    };
    // ---- landmarks first
    const marks = {}, plot = (id, r, more = {}) => { marks[id] = { ...r, y: plane(r.x, r.z) + CURB, ...more }; claim(cornersOf(r, 1)); return marks[id]; };
    // The free place for a rectangle nearest to (x, z), turned to a street.
    const seek = (x, z, w, d, turns = 1, far = 260) => { for (let r = 0; r < far; r += 5) { const n = Math.max(1, Math.round(r * 1.1)); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, u = x + r * Math.sin(a), v = z + r * Math.cos(a), s = streetAt(u, v); if (!s || s.e < 0) continue; const p = along(s.s, s.q), side = (u - p.x) * p.nx + (v - p.z) * p.nz > 0 ? 1 : -1, ry = Math.atan2(-p.nx * side, -p.nz * side), o = s.d - s.e + s.s.walk + 0.8, R = { x: p.x + p.nx * side * o, z: p.z + p.nz * side * o, ry, w, d }; if (free(R, 0.6, 0, 0.6)) return R; if (turns > 1) { const q = { ...R, w: d, d: w }; if (free(q, 0.6, 0, 0.6)) return q; } } } return null; };
    const round = (id, x, z, r, more) => plot(id, { x, z: z + r, ry: 0, w: 2 * r, d: 2 * r }, { r, cx: x, cz: z, ...more });
    round('tower', TOWER[0], TOWER[1], 23); round('wheel', WHEEL[0], WHEEL[1], 17);
    // The railway: a straight viaduct through the electric quarter, over the streets, clear of the loop.
    { let best = null; const [cx, cz] = DISTRICTS.electric; for (let a = 0; a < 180; a += 6) for (const o of [0, 30, -30, 60, -60, 90, -90, 120, -120]) for (const m of [0, 50, -50, 100, -100]) { const t = a * Math.PI / 180, dx = Math.sin(t), dz = Math.cos(t), x = cx + dz * o + dx * m, z = cz - dx * o + dz * m; let bad = 0, on = 0; for (let q = -112; q <= 112; q += 4) { const u = x + dx * q, v = z + dz * q, k = canalAt(u, v); if (corridor(u, v) < 7 || !inside(u, v) || toLand(u, v) < 20 || k && k.e < 27) { bad = 1; break; } const s = streetAt(u, v); if (s && s.e < s.s.walk + 5) on++; } if (bad) continue; const score = on * 3 + Math.abs(o) * 0.05 + Math.abs(m) * 0.05; if (!best || score < best.score) best = { score, x, z, dx, dz }; } if (best) { const { x, z, dx, dz } = best, ry = Math.atan2(dz, -dx), r = { x: x + Math.sin(ry) * 5.2, z: z + Math.cos(ry) * 5.2, ry, w: 224, d: 10.4 }; marks.rail = { ...r, cx: x, cz: z, y: plane(x, z) + CURB, score: best.score }; claim(cornersOf(r, 1.4)); } }
    const [hx, hz] = DISTRICTS.hutong, [fx, fz] = DISTRICTS.finance, [bx, bz] = DISTRICTS.harbour;
    for (const [id, x, z, w, d, t] of [['temple', hx - 40, hz - 40, 34, 36, 2], ['courtyard', hx + 90, hz + 40, 26, 32, 1], ['market', 1960, -880, 44, 26, 1], ['yard', 1990, -1010, 52, 34, 2], ['plaza0', fx, fz, 40, 34, 1], ['plaza1', 1600, -1500, 38, 32, 1], ['plaza2', 1240, -1300, 34, 28, 1], ['park0', 1100, -1090, 40, 30, 1], ['park1', 640, -1080, 36, 28, 1], ['park2', 1180, -760, 36, 28, 1], ['court1', hx - 130, hz + 110, 24, 30, 1]]) { const r = seek(x, z, w, d, t); if (r) plot(id, r); }

    // ---- rows of buildings along both sides of every street
    const LAST = [];      // the last houses set, for the rule that neighbours differ
    const drawn = (x, z, depthRow) => {      // family of a building at (x, z)
        const w = weights(x, z), far = depthRow > 0; const T = [['neon', w.neon * 1.5], ['electric', w.electric * 1.35], ['mid', w.mid + 0.35 * w.finance + 0.25 * w.harbour + 0.2 * w.neon], ['old', w.hutong * 2.1], ['low', w.edge * 0.75 + (far ? 0.35 : 0)], ['ware', w.harbour * 0.55]];
        let s = 0; for (const t of T) s += t[1]; let r = rnd() * s; for (const [k, v] of T) if ((r -= v) < 0) return k; return 'mid';
    };
    const SIZE = { neon: [7, 13, 11, 16], electric: [8, 15, 11, 17], mid: [14, 26, 13, 19], old: [11, 21, 8, 11], low: [8, 13, 8, 11], ware: [18, 30, 16, 22], tower: [26, 38, 26, 36] };
    function height(f, x, z) {
        const w = weights(x, z), r = rnd(), town = clamp(0.25 + 0.7 * w.neon + 0.8 * w.finance + 0.55 * w.electric + 0.25 * w.harbour - 0.75 * w.hutong - 0.35 * Math.min(1, w.edge), 0.05, 1.2);
        if (f === 'old') return r < 0.22 ? 2 : 1; if (f === 'low') return r < 0.25 ? 3 : 2; if (f === 'ware') return r < 0.5 ? 1 : 2;
        if (f === 'mid') return Math.round(4 + (5 + 9 * r) * town); return Math.round(3 + (4 + 6 * r) * town);
    }
    function dress(h) {
        // Kit, colour and roof that no neighbour within 34 m on this row shares all of.
        const near = LAST.filter(o => (o.x - h.x) ** 2 + (o.z - h.z) ** 2 < 1700), list = FAMILY[h.f]; let best = null, bs = 1e9;
        for (let i = 0; i < 7; i++) { const kit = list[Math.floor(rnd() * list.length)], K = KITS[kit], col = Math.floor(rnd() * K.cols.length), roof = Math.floor(rnd() * K.roofs.length); if (K.min && h.w < K.min || K.max && h.w > K.max) continue; let s = rnd(); for (const o of near) { const d = Math.max(1, hyp(o.x - h.x, o.z - h.z)); if (o.kit === kit) s += 60 / d + (o.col === col ? 90 / d : 0) + (o.roof === roof ? 8 / d : 0) + (o.n === h.n ? 8 / d : 0); } if (s < bs) { bs = s; best = [kit, col, roof]; } }
        if (!best) { const kit = list[0]; best = [kit, Math.floor(rnd() * KITS[kit].cols.length), 0]; }
        [h.kit, h.col, h.roof] = best; h.seed = Math.floor(rnd() * 1e6); h.id = houses.length; h.y = plane(h.x, h.z) + CURB; houses.push(h); LAST.push(h); if (LAST.length > 900) LAST.splice(0, 200); claim(cornersOf(h, 0)); return h;
    }
    const gapOf = f => f === 'low' ? 2.6 : f === 'ware' ? 2 : f === 'old' ? 0.3 : 0.22;
    function row(s, side, off, depthRow, only = null) {
        let q = 3; const end = s.len - 3, W = s.walk;
        while (q < end) {
            const p = along(s, q), h = halfAt(s, q), o = h + W + off, x = p.x + p.nx * side * o, z = p.z + p.nz * side * o, step = depthRow ? 4 : 2;
            if (!inside(x, z)) { q += 6; continue; }
            const f = only || drawn(x, z, depthRow), [a, b, c, d] = SIZE[f], w0 = weights(x, z);
            if (only === 'tower' && w0.finance < 0.42) { q += 10; continue; }
            // Towards the country more and more gardens.
            const thin = f === 'low' ? 0.12 + 0.45 * ss((120 - toLand(x, z)) / 110) : f === 'old' ? 0.04 : f === 'tower' ? 0.1 : 0.03;
            if (rnd() < thin) { q += 6 + rnd() * 9; continue; }
            let done = false, w = a + (b - a) * rnd(), dp = c + (d - c) * rnd(); const n = only === 'tower' ? 1 : 3;
            for (let k = 0; k < n && !done; k++, w = Math.max(a * 0.86, w * 0.78), dp = Math.max(c * 0.72, dp * 0.84)) {
                const e = along(s, Math.min(s.len, q + w)), m = along(s, Math.min(s.len, q + w / 2)), P = [x, z], hE = halfAt(s, Math.min(s.len, q + w)) + W + off, Q = [e.x + e.nx * side * hE, e.z + e.nz * side * hE], l = hyp(Q[0] - P[0], Q[1] - P[1]); if (l < a * 0.7) break;
                const nx = -m.nx * side, nz = -m.nz * side; let tx = (Q[0] - P[0]) / l, tz = (Q[1] - P[1]) / l; if (tx * nz - tz * nx < 0) { tx = -tx; tz = -tz; } const ry = Math.atan2(-tz, tx), ox = Math.sin(ry), oz = Math.cos(ry);
                const back = f === 'low' ? 1.6 + 2.2 * noise(q, s.i, 3) : f === 'tower' ? 5 : f === 'mid' ? 0.5 * Math.floor(3 * noise(q, s.i, 4)) : 0.25 * Math.floor(3 * noise(q, s.i, 4));
                for (let push = 0; push < 2.4 && !done; push += 0.6) { const r = { x: (P[0] + Q[0]) / 2 - ox * (back + push), z: (P[1] + Q[1]) / 2 - oz * (back + push), ry, w: Math.min(l, w) - gapOf(f), d: dp }; if (free(r, f === 'tower' ? 3 : f === 'low' ? 0.9 : 0.08, depthRow ? 2.4 : f === 'tower' ? 3 : 0, f === 'tower' ? 3 : 0.5)) { const o = dress({ ...r, f, n: f === 'tower' ? 0 : height(f, r.x, r.z), row: depthRow, s: s.i }); if (f === 'tower') { const v = weights(r.x, r.z).finance; o.h = 62 + 150 * v * v * (0.55 + 0.6 * rnd()) + 40 * ss((260 - toQuay(r.x, r.z)) / 200) * v; } done = true; q += w + (f === 'low' ? 2 + 5 * rnd() : f === 'tower' ? 8 : 0.02); } }
            }
            if (!done) q += step;
        }
    }
    const order = streets.filter(s => s.k !== 'link').sort((a, b) => (b.k === 'ave') - (a.k === 'ave') || a.i - b.i);
    for (const s of order) for (const side of [1, -1]) row(s, side, 1, 0, 'tower');
    for (const s of order) for (const side of [1, -1]) row(s, side, 0.35, 0);
    for (const s of streets) if (s.k === 'link') for (const side of [1, -1]) row(s, side, 0.35, 0);
    for (const s of order) for (const side of [1, -1]) row(s, side, 19.5, 1);
    for (const s of order) for (const side of [1, -1]) row(s, side, 38, 2);
    // Walls of light round the scramble crossing, and at the corners of the bright streets.
    // Seen closely (every metre): a corner that reaches over a pavement makes the house a little smaller; and no neighbour is
    // the same in kit, colour, roof and height.
    const over = h => { const c = Math.cos(h.ry), s = Math.sin(h.ry), nu = Math.ceil(h.w * 2), nv = Math.ceil(h.d * 2); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { if (i > 0 && i < nu && j > 0 && j < nv) continue; const u = (h.w + 0.16) * (i / nu - 0.5), v = 0.08 - (h.d + 0.16) * j / nv, x = h.x + u * c + v * s, z = h.z - u * s + v * c; if (onWalk(x, z) || onRoad(x, z)) return true; } return false; };
    for (let i = houses.length - 1; i >= 0; i--) { const h = houses[i]; for (let k = 0; k < 7 && over(h); k++) { h.w -= 0.5; h.d -= 0.5; h.x -= Math.sin(h.ry) * 0.1; h.z -= Math.cos(h.ry) * 0.1; } if (over(h)) houses.splice(i, 1); }
    houses.forEach((h, i) => { h.id = i; }); for (const h of houses) for (let k = 0; k < 6 && houses.some(o => o.id < h.id && o.kit === h.kit && o.col === h.col && o.roof === h.roof && hyp(o.x - h.x, o.z - h.z) < 40); k++) { h.col = (h.col + 1) % KITS[h.kit].cols.length; if (k > 2) h.roof = (h.roof + 1) % KITS[h.kit].roofs.length; }
    for (const h of houses) { const d = hyp(h.x - SQUARE[0], h.z - SQUARE[1]); h.stage = !h.row && d < 62 && h.f !== 'low'; if (h.stage && h.f !== 'tower') { h.n = Math.max(h.n, 7 + Math.floor(noise(h.x, h.z, 8) * 4)); if (h.f === 'old') { h.f = 'neon'; h.kit = FAMILY.neon[h.id % FAMILY.neon.length]; h.col %= KITS[h.kit].cols.length; h.roof %= KITS[h.kit].roofs.length; } } h.glow = bright(h.x, h.z); h.h ||= KITS[h.kit].g + h.n * KITS[h.kit].fh; }

    // ---- what is left: fields and gardens towards the country, pocket gardens between the houses
    const fields = [], lots = [];
    for (let z = -1800; z < -520; z += 13) for (let x = 400; x < 2070; x += 13) { const u = x + 5 * noise(x, z, 1), v = z + 5 * noise(x, z, 2), e = toLand(u, v); if (!inside(u, v)) continue; const s = streetAt(u, v), ry = s ? Math.atan2(along(s.s, s.q).nx, along(s.s, s.q).nz) : 0, W = weights(u, v); if (e < 170 && W.edge > 1.0 && noise(u, v, 5) < 0.8) { let done = 0; for (const [w, d] of [[26, 22], [18, 16], [11, 11]]) { const r = { x: u + Math.sin(ry) * d / 2, z: v + Math.cos(ry) * d / 2, ry, w, d }; if (free(r, 0.7, 0.7, 0.7)) { fields.push({ ...r, y: plane(u, v) + CURB, kind: noise(u, v, 6) < 0.5 ? 0 : noise(u, v, 7) < 0.6 ? 1 : 2 }); claim(cornersOf(r, 0)); done = 1; break; } } if (done) continue; } for (const [w, d] of [[8, 8], [4.4, 4.4]]) { const r = { x: u + Math.sin(ry) * d / 2, z: v + Math.cos(ry) * d / 2, ry, w, d }; if (free(r, 0.4, 0.4, 0.4)) { lots.push({ ...r, y: plane(u, v) + CURB, kind: W.edge > 0.8 || W.hutong > 0.5 ? 'garden' : W.neon + W.electric > 0.7 ? 'park' : 'garden' }); claim(cornersOf(r, 0)); break; } } }
    return { houses, marks, fields, lots, ms: Date.now() - t0 };
}

const p = makePlan(), i16 = v => { v = Math.round(v); if (v < -32768 || v > 32767) throw new Error('out of range ' + v); return v; }, pack = rows => Buffer.from(Int16Array.from(rows.flat(), i16).buffer).toString('base64'), turn = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }, r2 = v => Math.round(v * 100) / 100;
const H = p.houses.map(h => [h.x * 12, h.z * 12, turn(h.ry) * 5000, h.w * 50, h.d * 50, h.h * 50, h.kit | FAMILIES.indexOf(h.f) << 8, h.col | h.roof << 8, Math.min(255, h.n) | h.row << 8 | (h.stage ? 4096 : 0), h.s, h.glow * 1000]);
if (H[0].length !== ROW) throw new Error('row');
const P = [...p.fields.map(f => [f, f.kind]), ...p.lots.map(f => [f, 10 + (f.kind === 'park' ? 1 : 0)])].map(([f, k]) => [f.x * 12, f.z * 12, turn(f.ry) * 5000, f.w * 50, f.d * 50, k]);
const M = {}; for (const k in p.marks) { const { x, z, ry, w, d, r, cx, cz } = p.marks[k]; M[k] = JSON.parse(JSON.stringify({ x: r2(x), z: r2(z), ry: Math.round(turn(ry) * 1e5) / 1e5, w, d, r, cx: cx && r2(cx), cz: cz && r2(cz) })); }
const text = `// Written by tools/world2/tokyo_plan.mjs. Do not edit.\nexport const HOUSES = '${pack(H)}';\nexport const PLOTS = '${pack(P)}';\nexport const MARKS = ${JSON.stringify(M)};\n`;
if (CHECK) { if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('houses.js is not what tokyo_plan.mjs writes'); process.exit(1); } console.log('PASS plan is reproduced'); }
else fs.writeFileSync(OUT, text);
const by = {}; for (const h of p.houses) by[h.f] = (by[h.f] || 0) + 1; console.log(p.houses.length, 'houses', JSON.stringify(by), new Set(p.houses.map(h => h.kit)).size, 'kits', p.fields.length, 'fields', p.lots.length, 'gardens', p.ms, 'ms', text.length, 'bytes');
