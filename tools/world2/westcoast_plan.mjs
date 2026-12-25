#!/usr/bin/env node
// T-040: draws the plan of the west-coast city once and writes js/world2/westcoast/houses.js. The family of a house is drawn from
// weights that fall with the distance from six centres (plan.js), so that no district ends at a line. --check: is it up to date?
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('../../js/world2/westcoast/', import.meta.url), file = new URL('houses.js', dir), before = (() => { try { return readFileSync(file, 'utf8'); } catch { return ''; } })();
if (!before.includes('export const HOUSES')) writeFileSync(file, "export const HOUSES = '', PLOTS = '', MARKS = {};\n");
const { streets, along, halfAt, Hash, bounds, WALKWAYS, walkHash, onWalk, CURB } = await import(new URL('net.js', dir));
const { groundY, depthIn, sandX, pierAt } = await import(new URL('land.js', dir)), { PARKS, MARKS: TARGET } = await import(new URL('data.js', dir));
const { KITS, FAMILY, FAMILIES, LOW } = await import(new URL('kits.js', dir)), { weights, corridor, drift, noise, cornersOf, plotOf, openSlope, apart, settle, floorHeight, clamp } = await import(new URL('plan.js', dir)), { WIDE } = await import(new URL('signs.js', dir)), { random } = await import(new URL('geo.js', dir));
const hyp = Math.hypot, rnd = random(20401), R = (a, b) => a + (b - a) * rnd(), taken = new Hash(24), solid = [], houses = [], plots = [], marks = {};
const claim = Q => { taken.add(solid.length, ...bounds(Q)); solid.push(Q); };
// Free ground: off the pavements, inside the line of the city, off the sand, dry, outside the parks and the corridor of the later bridge.
function free(Q, o = {}) {
    const [x0, z0, x1, z1] = bounds(Q); for (const i of taken.in(x0, z0, x1, z1)) if (!apart(Q, solid[i])) return false;
    for (const i of walkHash.in(x0, z0, x1, z1)) if (!apart(Q, WALKWAYS[i])) return false;
    for (let i = 0; i < 4; i++) for (const t of [0, 0.5]) { const a = Q[i], b = Q[(i + 1) % 4], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (depthIn(x, z) < 5 || x > sandX(z) - (o.sand ?? 5.5) || corridor(x, z) < 1 || groundY(x, z) < (o.dry ?? 0.7) || pierAt(x, z, 2)) return false; if (!o.park && PARKS.some(p => hyp(x - p.x, z - p.z) < p.r + 1)) return false; }
    return true;
}
// ---- what stands once: the free place nearest to where the reference shows it
function seek(id, [tx, tz], w, d, turns, o = {}) {
    let best = null; for (const ry of turns) for (let u = -90; u <= 90; u += 3) for (let v = -90; v <= 90; v += 3) { const e = hyp(u, v); if (best && e >= best.e) continue; const s = Math.sin(ry), c = Math.cos(ry), r = { x: tx + u + s * d / 2, z: tz + v + c * d / 2, ry, w, d }; if (o.test && !o.test(r)) continue; if (free(cornersOf(r, 0.6), o)) best = { e, r }; }
    if (!best) { console.log('no place for', id); return null; } claim(cornersOf(best.r, 0.6)); console.log(`${id}: ${best.e.toFixed(0)} m from the reference`); return best.r;
}
const flat = (r, lim) => { const g = [[-1, 0], [1, 0], [-1, -1], [1, -1], [0, -0.5]].map(([a, b]) => { const c = Math.cos(r.ry), s = Math.sin(r.ry), u = a * r.w / 2, v = b * r.d; return groundY(r.x + u * c + v * s, r.z - u * s + v * c); }); return Math.max(...g) - Math.min(...g) < lim; };
const mark = (id, ...a) => { const r = seek(id, ...a); if (r) marks[id] = { x: +r.x.toFixed(2), z: +r.z.toFixed(2), ry: +r.ry.toFixed(4), w: r.w, d: r.d }; };
mark('fountain', TARGET.fountain, 26, 26, [0], { park: 1, test: r => flat(r, 1.6) });
mark('observatory', TARGET.observatory, 54, 30, [0, 0.4, 0.8, 1.2, 1.57], { park: 1, test: r => flat(r, 5) });
mark('letters', TARGET.hillLetters, 74, 5, [0.97, 0.75, 1.2, 0.5, 1.45]);
mark('market', [1912, 512], 46, 12, [0, 0.15, -0.15, Math.PI], { dry: 0.6 });
const spire = seek('spire', TARGET.spireTower, 40, 42, [Math.PI / 2, -Math.PI / 2, 0, Math.PI], { park: 1, test: r => flat(r, 2.2) });

// ---- houses
const SIZE = { vict: [6.7, 8.6, 10, 13], bung: [9.2, 12.6, 9.5, 12], span: [12, 16, 10.5, 13], apts: [12.5, 18.5, 11, 14], cott: [6.6, 8.6, 8, 10.5], shop: [8, 13, 12, 16], ware: [12.5, 18, 16, 22], mid: [13, 20, 14, 18], tower: [22, 32, 22, 30] };
const cross = (x, z, tx, tz, w) => Math.abs(groundY(x + tx * w / 2, z + tz * w / 2) - groundY(x - tx * w / 2, z - tz * w / 2)) / w;
function scores(x, z, ave, grade) {
    const w = weights(x, z), n = k => 0.55 + 0.9 * drift(x, z, k), D = w.downtown, V = w.victorianHills, W = w.wharf, B = w.boulevards, S = w.signHill, C = w.beach, flatShop = grade < 0.05 ? 1 : grade < 0.075 ? 0.35 : 0, big = grade < 0.07 ? 1 : 0;
    return { tower: D > 0.42 ? 4.5 * (D - 0.36) ** 1.2 * (ave ? 1.5 : 1) * n(1) * big : 0, mid: (D * 1.9 + B * (ave ? 0.4 : 0.1) + W * 0.12) * n(2) * big, shop: (ave ? B * 1.7 + 0.55 + D * 0.5 + C * 0.9 + V * 0.3 : B * 0.3 + D * 0.35 + W * 0.3 + 0.04) * n(3) * flatShop,
        vict: (V * 2.1 * (ave ? 0.5 : 1) + 0.1 + D * 0.12) * n(4), bung: (0.42 + B * 0.7) * (1 - V * 0.55) * (1 - D * 0.9) * (1 - C * 0.6) * (ave ? 0.45 : 1) * n(5), span: (S * 2.6 + 0.1) * (1 - D) * (ave ? 0.5 : 1) * n(6), apts: (0.28 + B * 0.6 + C * 0.5 + D * 0.15 + V * 0.15) * n(7) * (grade < 0.1 ? 1 : 0.2), cott: C * 2.4 * (ave ? 0.45 : 1) * n(8), ware: W * 2.1 * n(9) * (grade < 0.08 ? 1 : 0) };
}
const near = new Hash(40), around = (x, z, r) => [...near.in(x - r, z - r, x + r, z + r)].map(i => houses[i]).filter(h => hyp(h.x - x, h.z - z) < r);
const draw = (o, r) => { let t = 0; for (const k in o) t += o[k]; r *= t; for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o).at(-1); };
// Variety: a kit does not come back within 26 m (blocks: 40 m), a colour not within 15 m in the same family, a sign not within 90 m.
function dress(f, x, z, w) {
    const A = around(x, z, 90), list = FAMILY[f].filter(k => { const p = KITS[k].p; return w >= (p.min || 0) && w <= (p.max || 99) && p.id !== 'spire'; }), away = k => Math.min(99, ...A.filter(h => h.kit === k).map(h => hyp(h.x - x, h.z - z))), far = list.map(k => [k, away(k)]), good = far.filter(q => q[1] > (f === 'mid' || f === 'apts' ? 45 : f === 'tower' ? 88 : 27)), pool = good.length ? good : [far.reduce((a, b) => b[1] > a[1] ? b : a)], kit = pool[Math.floor(rnd() * pool.length)][0], K = KITS[kit];
    const col = [...K.cols.keys()].map(c => [c, Math.min(60, ...A.filter(h => h.f === f && h.col === c).map(h => hyp(h.x - x, h.z - z))) + 22 * rnd()]).sort((a, b) => b[1] - a[1])[0][0], used = new Map(); for (const h of A) if (h.s !== undefined && 'shop ware mid tower'.includes(h.f)) for (let i = 0; i < 4; i++) used.set((h.s + i * 7) % 48, 1); let s = Math.floor(rnd() * 48); for (let i = 0; i < 48 && used.has(s); i++) s = (s + 11) % 48;
    return { kit, col, roof: Math.floor(rnd() * K.roofs.length), s: f === 'shop' || f === 'ware' || f === 'mid' || f === 'tower' ? s : Math.floor(rnd() * 48) };
}
function heights(h) { const p = KITS[h.kit].p, D = weights(h.x, h.z).downtown, f = h.f, q = rnd(); h.n = f === 'vict' ? (q < 0.55 ? 2 : 3) : f === 'bung' ? 1 : f === 'span' ? p.low ? 1 : 2 : f === 'mid' ? Math.round(clamp(3 + 7.5 * D + 2.5 * q, 4, 11)) : f === 'tower' ? 1 : p.upper ? 2 : p.n || 1; const fh = floorHeight(f) || 3; h.h = f === 'tower' ? 62 + 150 * clamp((D - 0.42) / 0.55, 0, 1) ** 1.5 * (0.55 + 0.45 * q) + 16 * q : f === 'mid' ? 4.6 + (h.n - 1) * fh + 1.2 : f === 'shop' ? fh + 0.55 + (h.n - 1) * 3.15 + 2 : h.n * fh + ({ vict: 3.4, bung: 3, span: 2.8, apts: 1.4, cott: 2.6, ware: 3 }[f]); }
function yardOf(f, kit) { const p = KITS[kit].p; return f === 'vict' ? (p.garage ? R(4.9, 5.5) : R(3.2, 4.2)) : f === 'bung' ? R(5.2, 7) : f === 'span' ? R(5.4, 7.2) : f === 'apts' ? (p.form === 'motel' ? 9.6 : p.form === 'dingbat' ? 2.2 : p.form === 'gallery' ? 4 : R(3.2, 4.2)) : f === 'cott' ? (p.stilts ? 5.6 : R(4.4, 5.4)) : f === 'shop' ? 0.1 : f === 'ware' ? R(0.4, 1.6) : f === 'mid' ? 0.3 : R(4, 7); }
const sideOf = f => { const a = rnd() < 0.5, [u, v] = { vict: [0.3, 0.9], bung: [3.05, 0.85], span: [3.1, 1.2], apts: [0.9, 0.9], cott: [0.7, 0.7], shop: [0, 0], ware: [0.6, 0.6], mid: [0.15, 0.15], tower: [1.5, 1.5] }[f]; return a ? [u, v] : [v, u]; };
function row(s, d, fill) {
    const ave = s.k === 'ave', o0 = q => halfAt(s, q) + s.walk + 0.12; let q = 2, miss = 0; const end = s.len - 2;
    while (q < end) {
        const a = along(s, q + 5), px = a.x + a.nx * d * (o0(q) + 8), pz = a.z + a.nz * d * (o0(q) + 8), g = cross(px, pz, a.tx, a.tz, 12), sc = scores(px, pz, ave, g); let done = false;
        for (let t = 0; t < (fill ? 6 : 5) && !done; t++) {
            if (fill) { sc.tower = 0; sc.mid *= 0.3; sc.apts *= 0.4; } const f = draw(sc, rnd()), [w0, w1, d0, d1] = SIZE[f], k0 = fill ? 0 : rnd(), D = dress(f, px, pz, w0 + (w1 - w0) * k0), p = KITS[D.kit].p; let w = Math.max(p.min || 0, Math.min(p.max || 99, w0 + (w1 - w0) * k0)), dd = R(d0, d1); if (p.marquee) w = Math.max(w, 12); if (p.form === 'motel') w = Math.max(w, 16); const yard = yardOf(f, D.kit), [l, r] = sideOf(f), W = w + l + r; if (q + W > end) { sc[f] *= 0.2; continue; }
            for (const cut of [1, 0.82]) {
                const qa = q, qb = q + W, A = along(s, qa), B = along(s, qb), M = along(s, (qa + qb) / 2), dx = B.x - A.x, dz = B.z - A.z, L = hyp(dx, dz), tx = dx / L, tz = dz / L, nx = -tz * d, nz = tx * d; let off = 0; for (const z of [A, B, M]) off = Math.max(off, (z.x + z.nx * d * o0(q) - M.x) * nx + (z.z + z.nz * d * o0(q) - M.z) * nz);
                // The house looks to the street; its x runs to the right of who looks at it.
                const ry = Math.atan2(-nx, -nz), c = Math.cos(ry), sn = Math.sin(ry), mid = (l - r) / 2, h = { x: M.x + nx * (off + yard) + c * mid, z: M.z + nz * (off + yard) - sn * mid, ry, w, d: dd * cut, f, ...D, yard, l, r, seed: Math.floor(rnd() * 32000) };
                h.x = Math.round(h.x * 12) / 12; h.z = Math.round(h.z * 12) / 12; h.ry = Math.round(ry * 5000) / 5000; for (const k of ['w', 'd', 'yard']) h[k] = Math.round(h[k] * 50) / 50; for (const k of ['l', 'r']) h[k] = Math.round(h[k] * 20) / 20;
                if (!free(cornersOf(h, 0, h.yard - 0.1, 0.4, h.l, h.r))) continue; heights(h); h.h = Math.round(h.h * 50) / 50; settle(h); const lim = LOW.has(f) && f !== 'shop' && f !== 'ware' ? 4.4 : f === 'ware' ? 2.2 : f === 'shop' ? 2.4 : 3; if (-h.low > lim || h.entry.stair && h.entry.stair.z1 > h.yard + 0.6) continue;
                near.add(houses.length, h.x, h.z, h.x, h.z); houses.push(h); claim(plotOf(h)); q = qb + (f === 'vict' || f === 'shop' || f === 'mid' ? 0.04 : 0.25); done = true; break;
            }
            sc[f] *= 0.35;
        }
        if (!done) { q += 2.5; miss++; } else if (!fill && !ave && rnd() < 0.13) q += R(3, 9);
    }
    void miss;
}
if (spire) { const h = { ...spire, w: 36, d: 38, h: 236, f: 'tower', kit: FAMILY.tower[0], col: 1, roof: 0, n: 1, s: 27, seed: 1206, yard: 2, l: 0, r: 0 }; h.x = Math.round(h.x * 12) / 12; h.z = Math.round(h.z * 12) / 12; h.ry = Math.round(h.ry * 5000) / 5000; settle(h); near.add(0, h.x, h.z, h.x, h.z); houses.push(h); }
// ---- lots without a house: 0 car park, 1 petrol station, 2 drive-in diner, 3 food trucks, 4 court for ball games
const SPECIAL = [[1, 24, 19, [980, 1300]], [1, 24, 19, [1330, 1180]], [1, 24, 19, [1700, 900]], [2, 28, 21, [1060, 1200]], [2, 28, 21, [1760, 1120]], [3, 24, 13, [1810, 1000]], [3, 24, 13, [1330, 800]], [3, 24, 13, [1790, 560]], [0, 26, 17, [1400, 980]], [0, 26, 17, [1050, 760]], [0, 26, 17, [900, 1230]], [4, 26, 16, [1210, 1310]], [4, 26, 16, [1450, 1100]]];
for (const [kind, w, d, at] of SPECIAL) {
    let best = null; for (const s of streets) if (s.k === 'ave' || kind !== 1 && kind !== 2 && s.k === 'street') for (let q = 14; q < s.len - 14; q += 5) { const a = along(s, q); if (hyp(a.x - at[0], a.z - at[1]) > 260) continue; for (const o of [1, -1]) { const e = halfAt(s, q) + s.walk + 0.35, r = { x: a.x + a.nx * o * e, z: a.z + a.nz * o * e, ry: Math.atan2(-a.nx * o, -a.nz * o), w, d, kind }, m = hyp(r.x - at[0], r.z - at[1]); if (best && m >= best.m || !flat(r, 1.5) || !free(cornersOf(r, 0, 0.1))) continue; best = { m, r }; } }
    if (best) { const r = best.r; r.x = Math.round(r.x * 12) / 12; r.z = Math.round(r.z * 12) / 12; r.ry = Math.round(r.ry * 5000) / 5000; plots.push(r); claim(cornersOf(r)); } else console.log('no lot of kind', kind);
}
const order = streets.filter(s => s.k !== 'link').sort((a, b) => (a.k === 'ave' ? 0 : 1) - (b.k === 'ave' ? 0 : 1)); for (const fill of [false, true]) for (const s of order) for (const d of [1, -1]) row(s, d, fill);
for (let i = houses.length - 1; i >= 0; i--) { const h = houses[i], k = h.d / 2; if (openSlope(h.x, h.z, marks.letters) || openSlope(h.x - Math.sin(h.ry) * k, h.z - Math.cos(h.ry) * k, marks.letters)) houses.splice(i, 1); }
// Neighbours that still look alike get another colour.
let same = 0; const twin = h => around(h.x, h.z, 24).some(o => o !== h && o.kit === h.kit && o.col === h.col); near.map.clear(); houses.forEach((h, i) => near.add(i, h.x, h.z, h.x, h.z)); for (const h of houses) for (let k = 0; k < 9 && twin(h); k++) h.col = (h.col + 1) % KITS[h.kit].cols.length; for (const h of houses) if (twin(h)) same++;
const pack = rows => Buffer.from(Int16Array.from(rows.flat()).buffer).toString('base64');
const HOUSES = pack(houses.map(h => [h.x * 12, h.z * 12, h.ry * 5000, h.w * 50, h.d * 50, h.h * 50, h.kit | FAMILIES.indexOf(h.f) << 8, h.col | h.roof << 8, h.n | h.s << 8, h.seed, h.yard * 50, Math.round(h.l * 20) | Math.round(h.r * 20) << 8].map(Math.round))), PLOTS = pack(plots.map(p => [p.x * 12, p.z * 12, p.ry * 5000, p.w * 50, p.d * 50, p.kind].map(Math.round)));
const text = `// Written by tools/world2/westcoast_plan.mjs: every house as 12 numbers of 16 bits (plan.js reads them), the open lots, what stands once.\nexport const HOUSES = '${HOUSES}';\nexport const PLOTS = '${PLOTS}';\nexport const MARKS = ${JSON.stringify(marks)};\n`;
const count = {}; for (const h of houses) count[h.f] = (count[h.f] || 0) + 1; const kinds = new Set(houses.filter(h => LOW.has(h.f)).map(h => h.kit)), vari = new Set(houses.filter(h => LOW.has(h.f)).map(h => h.kit + ':' + h.col));
console.log(`${houses.length} houses`, count, `${kinds.size} kinds of low house, ${vari.size} with their colours; twins ${same}; lots ${plots.length}; ${(text.length / 1024).toFixed(0)} KB`); void noise; void onWalk; void CURB; void WIDE;
if (process.argv.includes('--check')) { if (before !== text) { console.error('houses.js is out of date'); writeFileSync(file, before); process.exit(1); } console.log('houses.js is up to date'); } else writeFileSync(file, text);
