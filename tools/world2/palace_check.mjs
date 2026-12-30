// T-057 stage C: gates of the halls inside the castle (?palace=1) that need no browser. Usage: node tools/world2/palace_check.mjs
// PA1 list of files, no chance, nothing from elsewhere; PA2 all rooms are one place: every room is reached through doors and stairs, and the
// ways up join the floors they should; PA3 every window is a hole in the wall outside as well; PA4 furniture stands on its floor, in its room,
// clear of doors and stairs, both chests can be reached; PA5 every room in three grades: whole numbers, lengths of normals, a family for each
// face, nothing outside its walls, triangles; PA6 with the halls shut the castle is what it was. The rest is walked: palace_check.py.
import { readdirSync, readFileSync } from 'node:fs';
import * as L from '../../js/world2/hill/palace/plan.js';
import * as castle from '../../js/world2/hill/castle.js';
import { FAMILIES, familyOf } from '../../js/world2/hill/palace/paint.js';

const out = [], gate = (id, ok, rows) => { out.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`); for (const [k, v] of Object.entries(rows)) console.log(`   ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`); };
// In the axes of the castle, heights above the ward; null where there is no floor.
const floor = (x, z, y) => { const f = L.floorAt(L.OX + x, L.OZ + z, L.OY + y + 0.72); return f === null ? null : f - L.OY; };
const hyp = Math.hypot, hash = A => { let h = 2166136261; const b = new Uint8Array(A); for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
const sums = () => castle.PART.map((_, i) => [0, 1, 2].map(l => hash(castle.part(i, l).data))).flat(), shut = sums(), wasOpen = castle.halls.open;
const { JOBS } = await import('../../js/world2/hill/palace/jobs.js'), { furnish } = await import('../../js/world2/hill/palace/rooms.js');

{
    const dir = new URL('../../js/world2/hill/palace/', import.meta.url), have = readdirSync(dir), text = have.map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n'), listed = L.FILES.map(f => f.replace('hill/palace/', '')), missing = have.filter(f => !listed.includes(f)), extra = listed.filter(f => !have.includes(f)), count = r => (text.match(r) || []).length, chance = count(/Math\.random|Date\.now/g), third = count(/https?:\/\//g);
    gate('PA1', !missing.length && !extra.length && !chance && !third && have.every(f => f.endsWith('.js')), { files: have.length, missing, extra, chance, third });
}
{   // Doors join rooms; '' is outdoors. A walker's floor on both sides of each door, and along every stair, never jumps by more than a step.
    const seen = new Set(['']), G = [...L.GATES, ...L.ROUND_GATES]; for (let more = true; more;) { more = false; for (const g of G) { const [a, b] = g.cells; if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); more = true; } } }
    const worst = { doors: 0, stairs: 0, tower: 0, turret: 0 }, step = (k, pts) => { let y = pts[0][2]; for (const [x, z] of pts) { const f = floor(x, z, y + 0.5); if (f === null) { worst[k] = 9; return y; } worst[k] = Math.max(worst[k], Math.abs(f - y)); y = f; } return y; };
    for (const g of L.GATES) { const m = (g.a + g.b) / 2, n = 40, p = Array.from({ length: n + 1 }, (_, i) => { const w = g.w0 - 0.5 + (g.w1 - g.w0 + 1) * i / n; return g.axis === 'x' ? [w, m] : [m, w]; }); const f = floor(...p[0], g.y0 + 0.5); if (f !== null) { p[0].push(f); step('doors', p); } }
    const top = {}; for (const s of [-1, 1]) top['stair ' + s] = +step('stairs', Array.from({ length: 101 }, (_, i) => { const p = L.stairAt(i / 100); return [L.HALL.cx + s * p[0], p[1], ...i ? [] : [L.G]]; })).toFixed(2);
    for (const [k, c, h, r] of [['tower', L.TOWER, L.UPWARD, 2.6], ['tower', L.TOWER, L.DOWNWARD, 2.6], ['turret', L.TURRET, L.SIDE, 1.7]]) { const pts = []; for (let a = h.from; a <= h.to; a += 2) pts.push([c.x + r * Math.cos(a * Math.PI / 180), c.z + r * Math.sin(a * Math.PI / 180), ...a === h.from ? [h.y0] : []]); top[`${k} ${h.y0}`] = +step(k, pts).toFixed(2); }
    gate('PA2', L.CELLS.every(c => seen.has(c)) && worst.doors < 0.46 && worst.stairs < 0.2 && worst.tower < 0.2 && worst.turret < 0.2 && Math.abs(top['stair 1'] - L.U) < 0.05 && Math.abs(top['stair -1'] - L.U) < 0.05, { rooms: L.CELLS.length, reached: [...seen].filter(Boolean).length, largestStep: worst, headOfEachStair: top });
}
{   // From inside a window straight out, on a grid over its opening: what of the castle is in the way. Panes are (one sees
   // them from outside only), bars and tracery may be, a wall may not.
    const tris = []; for (let i = 0; i < castle.PART.length; i++) { const b = JOBS.part({ i, lod: 0 }), f = new Float32Array(b.data, 0, b.n * 8), I = new Uint32Array(b.data, b.n * 32, b.m), kind = new Uint8Array(b.data, 0, b.n * 32); for (let k = 0; k < b.m; k += 3) if (kind[I[k] * 32 + 28] !== 10) tris.push([0, 1, 2].map(e => { const o = I[k + e] * 8; return [f[o] - L.OX, f[o + 1] - L.OY, f[o + 2] - L.OZ]; })); }
    const rows = {}, blind = []; let open = 0, all = 0; for (const id in L.WINDOWS) for (const w of L.WINDOWS[id]) {
        const R = L.ROOMS[id], x = w.side === 'E' || w.side === 'W', out = w.side === 'E' || w.side === 'S' ? 1 : -1, at = R[{ E: 'x1', W: 'x0', S: 'z1', N: 'z0' }[w.side]], A = x ? 2 : 0, D = x ? 0 : 2, lo = Math.min(at, at + out * 1.35), hi = Math.max(at, at + out * 1.35), near = tris.filter(t => t.some(p => p[D] > lo) && t.some(p => p[D] < hi) && t.some(p => p[A] > w.s - w.w / 2) && t.some(p => p[A] < w.s + w.w / 2) && t.some(p => p[1] > w.y) && t.some(p => p[1] < w.y + w.h)); let clear = 0, n = 0;
        for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const a = w.s + ((i + 0.5) / 6 - 0.5) * w.w * 0.84, y = w.y + (0.08 + 0.72 * (j + 0.5) / 8) * w.h; n++; if (!near.some(([p, q, r]) => { const c = (u, v) => (v[A] - u[A]) * (y - u[1]) - (v[1] - u[1]) * (a - u[A]), k0 = c(p, q), k1 = c(q, r), k2 = c(r, p); if (!(k0 >= 0 && k1 >= 0 && k2 >= 0 || k0 <= 0 && k1 <= 0 && k2 <= 0)) return false; const s = k0 + k1 + k2; if (Math.abs(s) < 1e-9) return false; const d = (r[D] * k0 + p[D] * k1 + q[D] * k2) / s; return d > lo && d < hi; })) clear++; }
        all++; if (clear / n > 0.6) open++; else blind.push([id, w.side, w.s, w.y, +(clear / n).toFixed(2)]); rows[id] = [...rows[id] || [], clear / n];
    }
    gate('PA3', !blind.length, { windows: all, open, blind, clearShareLeast: Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, +Math.min(...v).toFixed(2)])) });
}
{
    const bad = [], S = L.solids(); let n = 0; for (const id in L.SET) for (const [kind, x, z, yaw, y] of L.SET[id]) { n++; const f = floor(x, z, (y ?? L.G) + 0.5), cell = L.cellAt(x, (y ?? L.G) + 0.6, z), foot = y ?? (id === 'hall' ? f : L.G); if (f === null || Math.abs(f - foot) > 0.06 || cell !== (id === 'terrace' ? '' : id)) bad.push([id, kind, x, z, f, cell]); for (const g of L.GATES) { const [u, v] = g.axis === 'x' ? [z, x] : [x, z]; if (g.cells.includes(id) && Math.abs(g.y0 - foot) < 1.5 && u > g.a + 0.1 && u < g.b - 0.1 && v > g.w0 - 0.9 && v < g.w1 + 0.9) bad.push([id, kind, 'in the door', g.id]); } }
    const near = L.CHESTS.map(([, x, z, , y]) => { let best = 9; for (let a = 0; a < 6.28; a += 0.1) for (let r = 0.4; r < 1.9; r += 0.1) { const u = x + r * Math.cos(a), v = z + r * Math.sin(a), f = floor(u, v, y + 0.5); if (f !== null && Math.abs(f - y) < 0.1 && r < best && !S.some(b => { const dx = u - b[0], dz = v - b[1], c = Math.cos(b[4]), s = Math.sin(b[4]); return b[5] < y + 1.6 && b[6] > y + 0.2 && Math.abs(dx * c - dz * s) < b[2] + 0.36 && Math.abs(dx * s + dz * c) < b[3] + 0.36; })) best = r; } return +best.toFixed(2); });
    gate('PA4', !bad.length && near.every(d => d < 1.8), { pieces: n, solids: S.length, bad, chestReachedFromMetres: near });
}
{
    const rows = {}, bad = []; for (const id of [...L.CELLS, 'terrace', 'lid terrace', 'lid library']) for (const lod of [0, 1, 2]) {
        const b = furnish(id, lod), f = new Float32Array(b.data, 0, b.n * 8), s = new Int8Array(b.data, 0, b.n * 32), u = new Uint8Array(s.buffer, 0, b.n * 32), I = new Uint32Array(b.data, b.n * 32, b.m), R = L.ROOMS[id]; let nan = 0, dull = 0, off = 0, none = 0, wild = 0; const c = R && (R.r ? [R.x - R.r, R.z - R.r, R.x + R.r, R.z + R.r] : [R.x0, R.z0, R.x1, R.z1]);
        for (let i = 0; i < b.n; i++) { const o = i * 8, q = i * 32; for (const k of [0, 1, 2, 5, 6]) if (!Number.isFinite(f[o + k])) nan++; if (Math.abs(hyp(s[q + 12], s[q + 13], s[q + 14]) / 127 - 1) > 0.05) dull++; if (familyOf(u[q + 28], u[q + 29]) < 0) none++; if (c && (f[o] < c[0] - 2.8 || f[o] > c[2] + 2.8 || f[o + 2] < c[1] - 2.8 || f[o + 2] > c[3] + 2.8)) off++; } for (const i of I) if (i >= b.n) wild++;
        const sum = b.groups.reduce((n, g) => n + g[2], 0), follow = b.groups.every((g, i) => g[1] === (i ? b.groups[i - 1][1] + b.groups[i - 1][2] : 0)); if (nan || dull > b.n * 0.001 || off || none || wild || sum !== b.m || !follow) bad.push([id, lod, { nan, dull, off, none, wild, sum, m: b.m }]); (rows[id] ||= []).push(b.m / 3); if (!lod && hash(furnish(id, 0).data) !== hash(b.data)) bad.push([id, 'not the same twice']);
    }
    const total = l => Object.values(rows).reduce((n, r) => n + r[l], 0); gate('PA5', !bad.length && Object.values(rows).every(r => r[0] >= r[1] && r[1] >= r[2]) && total(2) < 330e3 && total(1) < 700e3 && total(0) < 1.4e6, { families: FAMILIES.length, bad, trianglesByGrade: rows, all: [total(0), total(1), total(2)] });
}
{   // jobs.js opens the halls for its own worker only; a castle built with them shut is the one of before.
    castle.halls.open = false; const again = sums(); gate('PA6', !wasOpen && again.join() === shut.join(), { shutByDefault: !wasOpen, blocks: shut.length, same: again.filter((h, i) => h === shut[i]).length });
}
console.log(out.every(Boolean) ? 'ALL PASS' : 'FAILED'); process.exit(out.every(Boolean) ? 0 : 1);
