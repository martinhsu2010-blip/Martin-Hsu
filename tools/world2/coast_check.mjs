// T-052 stage 1: gates of the coast (?coast=1) that need no browser. Usage: node tools/world2/coast_check.mjs [--only CO1,CO3] [--base <sha>]
// CO1 flag off: ground, floors, layout, colliders and the built squares of the beach are, number by number, those of the base (main).
// CO2 the floor from the promenade down into the water: no step, a slope for feet and wheels, the drawn sand is the floor.
// CO3 nothing floats and nothing is sunk; things keep clear of each other, of the pier and of the water.
// CO4 all of it has volume: every edge of a thing belongs to faces that look to both sides; near and far forms.
// CO5 waves: they come in, rise, break and run up; the same numbers in the shader and here.
// CO6 what stops a car; the tower's stairs and the bar's step can be climbed.
// CO7 people: where they may walk, poses that touch what they rest on.
// Every number is printed; exit code 1 if a gate fails.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url)), arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, ONLY = arg('--only', '').split(',').filter(Boolean), want = id => !ONLY.length || ONLY.includes(id);
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).trim(), out = [], gate = (id, ok, rows) => { out.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}`); for (const [k, v] of Object.entries(rows)) console.log(`   ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`); };
const hyp = Math.hypot, r3 = v => +v.toFixed(3), few = (a, n = 5) => [a.length, ...a.slice(0, n)];

if (want('CO1')) {
    const base = arg('--base') || git('merge-base', 'HEAD', 'origin/main'), dir = mkdtempSync(tmpdir() + '/coast-');
    try {
        writeFileSync(dir + '/base.tar', execFileSync('git', ['archive', base, 'js', 'libs/three'], { cwd: root, maxBuffer: 1 << 30 })); execFileSync('tar', ['-xf', 'base.tar'], { cwd: dir });
        writeFileSync(dir + '/hash.mjs', `import { createHash } from 'node:crypto'; const R = process.argv[2], at = f => import(R + 'js/world2/westcoast/' + f + '.js'), [L, P, props, S, J, G, places] = await Promise.all([at('land'), at('plan'), at('props'), at('solids'), at('jobs'), at('ground'), import(R + 'js/world2/people/cast.js')]);
const hash = v => createHash('sha256').update(JSON.stringify(v, (k, x) => ArrayBuffer.isView(x) ? Array.from(x) : x instanceof Map ? [...x] : typeof x === 'function' ? undefined : x)).digest('hex').slice(0, 16), o = {}, a = [], plan = P.loadPlan();
for (let z = 840; z < 1560; z += 3.7) for (let x = 1950; x < 2130; x += 1.9) a.push(L.surfaceAt(x, z), L.floorAt(x, z), L.groundY(x, z), L.inside(x, z)); o.floors = hash(a); o.layout = hash([...props.layout(plan).cells].sort((a, b) => a[0] - b[0])); o.colliders = hash(S.colliders(plan)); o.decks = hash(S.floors(plan)); o.files = L.FILES.length;
o.people = hash(['cbd', 'old', 'bay', 'resort', 'tokyo', 'west'].map(k => places.ROSTER[k])); const cells = plan.cells || G.CELLS || []; let n = 0; const B = []; for (const id of [...props.layout(plan).cells.keys()].sort((a, b) => a - b)) { const b = G.boxOf(id); if (b[2] < 1960 || b[0] > 2110 || b[3] < 850 || b[1] > 1550) continue; if (++n % 4) continue; for (const lod of [-1, 1, 2]) { const it = J.JOBS.cell({ id, lod }); let r; while (!(r = it.next()).done); B.push(hash(r.value.value)); } } o.squares = [n, hash(B)]; console.log(JSON.stringify(o));`);
        const run = r => execFileSync(process.execPath, [dir + '/hash.mjs', pathToFileURL(r + '/').href], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim(), a = run(dir), b = run(root.replace(/\/$/, '')); gate('CO1 flag off = base', a === b && JSON.parse(a).squares[0] > 10, { base, before: a, now: b });
    } finally { rmSync(dir, { recursive: true, force: true }); }
}

globalThis.__COAST = true;
const at = f => import('../../js/world2/' + f + '.js'), [L, P, solids, golden, shore, things, jobs, people, sand] = await Promise.all(['westcoast/land', 'westcoast/plan', 'westcoast/solids', 'coast/golden', 'coast/shore', 'coast/things', 'coast/jobs', 'coast/people', 'coast/sand'].map(at));
const S = golden.beach(), layout = golden.layout(), plan = P.loadPlan(), z0 = S.zs[0], z1 = S.zs.at(-1), job = (n, a) => { const it = jobs.JOBS[n](a); let r; while (!(r = it.next()).done); return r.value.value; };
const DATA = job('coast', { low: false }), LOW = job('coast', { low: true });

if (want('CO2')) {
    let step = [0], kerb = [0], slope = [0], gap = [0], n = 0, wet = 0, dry = [], join = [0]; for (let z = z0 + 0.5; z < z1 - 0.5; z += 1.7) {
        const x0 = L.sandX(z) - 0.7, W = S.waterline(z); let last = null; for (let x = x0; x < W + 6 && L.inside(x, z); x += 0.1) { if (L.pierAt(x, z)) { last = null; continue; } const y = L.surfaceAt(x, z); if (last !== null) { const d = Math.abs(y - last); if (x < L.sandX(z) + 0.6) { if (d > kerb[0]) kerb = [r3(d), r3(x), r3(z)]; } else if (d > step[0]) step = [r3(d), r3(x), r3(z)]; if (x > x0 + 3 && d / 0.1 > slope[0]) slope = [r3(d / 0.1), r3(x), r3(z)]; } last = y; n++; }
        if (L.inside(W + 1, z) && !(S.yAt(W - 1, z) > 0 && S.yAt(W + 1, z) < 0)) dry.push(r3(z)); else wet++;
    }
    // Along the beach as well; and the drawn net at points inside its triangles.
    for (let z = z0 + 1; z < z1 - 1; z += 0.25) for (const s of [2, 8, 15, 24]) { const x = S.waterline(z) - s; if (x < L.sandX(z) + 1.5) continue; const d = Math.abs(S.yAt(S.waterline(z) - s, z + 0.25) - S.yAt(x, z)); if (d > step[0]) step = [r3(d), r3(x), r3(z), 'along']; }
    const { pos, index, near } = DATA.sand; for (let k = 0; k < near; k += 3 * 7) { const [a, b, c] = [0, 1, 2].map(i => index[k + i] * 3), mid = i => (pos[a + i] * 0.5 + pos[b + i] * 0.3 + pos[c + i] * 0.2), d = Math.abs(S.yAt(mid(0), mid(2)) - mid(1)); if (d > gap[0]) gap = [r3(d), r3(mid(0)), r3(mid(2))]; }
    // Where the promenade ends and the sand begins.
    for (let z = z0 + 0.5; z < z1 - 0.5; z += 2.3) { const x = L.sandX(z) + golden.LIP, d = Math.abs(L.surfaceAt(x - 0.01, z) - L.surfaceAt(x + 0.01, z)); if (d > join[0]) join = [r3(d), r3(x), r3(z)]; }
    gate('CO2 floor from road to water', step[0] <= 0.08 && kerb[0] <= 0.15 && slope[0] <= 0.6 && gap[0] <= 0.02 && join[0] <= 0.05 && dry.length < 14, { samples: n, largestStepOver10cm: step, kerbOfThePromenadeAsOnMain: kerb, steepest: slope, drawnAgainstFloor: gap, promenadeToSand: join, rowsThatReachTheWater: wet, rowsWithout: few(dry) });
}
if (want('CO3')) {
    const bad = [], count = {}; for (const p of [...layout.heavy, ...layout.light]) { count[p.k] = (count[p.k] || 0) + 1; const y = S.yAt(p.x, p.z); if (Math.abs(p.y - y) > 0.002) bad.push(['height', p.k, r3(p.x), r3(p.z), r3(p.y - y)]); if (!(p.x > L.sandX(p.z)) || S.waterline(p.z) - p.x < 1.5) bad.push(['place', p.k, r3(p.x), r3(p.z)]); if (L.pierAt(p.x, p.z)) bad.push(['pier', p.k, r3(p.x), r3(p.z)]); }
    // Feet of the light things against the sand under them, tilted as light.js tilts them.
    const worst = {}; for (const p of layout.light) { const [near] = DATA.soft[p.k], e = p.k === 'cooler' || p.k === 'bag' ? 0.3 : 0.8, c = Math.cos(p.ry), s = Math.sin(p.ry), gx = p.k === 'umbrella' ? 0 : (S.yAt(p.x + e, p.z) - S.yAt(p.x - e, p.z)) / 2 / e, gz = p.k === 'umbrella' ? 0 : (S.yAt(p.x, p.z + e) - S.yAt(p.x, p.z - e)) / 2 / e; let low = 1e9, deep = 0, over = 0; for (let i = 0; i < near.count; i++) { const u = near.pos[i * 3], v = near.pos[i * 3 + 1], w = near.pos[i * 3 + 2]; if (v > 0.06) continue; const x = u * c + w * s, z = w * c - u * s, h = p.y + v + gx * x + gz * z - S.yAt(p.x + x, p.z + z); low = Math.min(low, h); if (v > -0.05) { deep = Math.min(deep, h); over = Math.max(over, h); } } const q = worst[p.k] ||= [0, 0, 0]; q[0] = Math.max(q[0], r3(low)); q[1] = Math.min(q[1], r3(deep)); q[2] = Math.max(q[2], r3(over)); }
    for (const [k, [low, deep, over]] of Object.entries(worst)) if (low > 0.02 || k !== 'umbrella' && (deep < -0.16 || over > 0.16)) bad.push(['feet', k, low, deep, over]);
    // Two things in one place (a towel by its umbrella may be near, not in it).
    const R = { umbrella: 0.05, towel: 0.4, cooler: 0.2, bag: 0.2, lounger: 0.35, chair: 0.35, tower: 2.4, bar: 4, rack: 1, bin: 0.4, shower: 0.6, net: 0.3 }, all = [...layout.heavy, ...layout.light].filter(p => R[p.k]); let close = 1e9; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (Math.abs(a.x - b.x) > 8 || Math.abs(a.z - b.z) > 8) continue; const d = hyp(a.x - b.x, a.z - b.z) - R[a.k] - R[b.k]; close = Math.min(close, d); if (d < 0) bad.push(['together', a.k, b.k, r3(a.x), r3(a.z), r3(d)]); }
    gate('CO3 nothing floats, nothing is sunk', !bad.length, { things: count, feetLowestDeepestHighest: worst, nearestPair: r3(close), wrong: few(bad) });
}
if (want('CO4')) {
    // Seen from 26 sides, the first face a ray meets must look at the eye: no paper that is missing from behind.
    const { Kit } = await at('westcoast/geo'), { scene } = await at('westcoast/pieces'), rows = {}, bad = []; const dirs = []; for (let i = -1; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = -1; k < 2; k++) if (i || j || k) { const l = hyp(i, j, k); dirs.push([(i + 0.13) / l, (j + 0.07) / l, (k + 0.11) / l]); }
    const WHO = arg('--who'); const test = (name, m, step) => { const seen = new Map(); const { pos, index } = m, T = []; let X = [1e9, 1e9, 1e9], Y = [-1e9, -1e9, -1e9]; for (let k = 0; k < index.length; k += 3) { const t = [0, 1, 2].map(i => [0, 1, 2].map(c => pos[index[k + i] * 3 + c])); T.push(t); for (const p of t) for (let c = 0; c < 3; c++) { X[c] = Math.min(X[c], p[c]); Y[c] = Math.max(Y[c], p[c]); } }
        const size = Y.map((v, i) => v - X[i]), mid = X.map((v, i) => (v + Y[i]) / 2), r = hyp(...size) / 2; let back = 0, front = 0; for (const d of dirs) { const l = hyp(d[0], d[2]) || 1, a = [d[2] / l, 0, -d[0] / l], b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]]; const n = 34, best = new Float64Array(n * n).fill(-1e9), side = new Int8Array(n * n), who = []; for (const t of T) { const P2 = t.map(p => { const q = p.map((v, i) => v - mid[i]), dot = w => q[0] * w[0] + q[1] * w[1] + q[2] * w[2]; return [(dot(a) / r + 1) * n / 2, (dot(b) / r + 1) * n / 2, dot(d)]; }), area = (P2[1][0] - P2[0][0]) * (P2[2][1] - P2[0][1]) - (P2[2][0] - P2[0][0]) * (P2[1][1] - P2[0][1]); if (Math.abs(area) < 1e-9) continue;
            const lo = i => Math.max(0, Math.ceil(Math.min(P2[0][i], P2[1][i], P2[2][i]) - 0.5)), hi = i => Math.min(n - 1, Math.floor(Math.max(P2[0][i], P2[1][i], P2[2][i]) - 0.5)); for (let y = lo(1); y <= hi(1); y++) for (let x = lo(0); x <= hi(0); x++) { const px = x + 0.5, py = y + 0.5, w1 = ((px - P2[0][0]) * (P2[2][1] - P2[0][1]) - (P2[2][0] - P2[0][0]) * (py - P2[0][1])) / area, w2 = ((P2[1][0] - P2[0][0]) * (py - P2[0][1]) - (px - P2[0][0]) * (P2[1][1] - P2[0][1])) / area; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue; const h = P2[0][2] + w1 * (P2[1][2] - P2[0][2]) + w2 * (P2[2][2] - P2[0][2]), k = y * n + x; if (h > best[k] + 1e-4 || h > best[k] - 1e-4 && area > 0) { if (h > best[k]) best[k] = h; side[k] = Math.sign(area); who[k] = t.map(p => p.map(r3)).join(' | '); } } }
            for (let k = 0; k < n * n; k++) if (side[k]) side[k] > 0 ? front++ : (back++, WHO && seen.set(who[k], (seen.get(who[k]) || 0) + 1)); }
        if (WHO === name) console.log([...seen].sort((a, b) => b[1] - a[1]).slice(0, 8)); const share = [front, back]; rows[name] = { triangles: index.length / 3, size: size.map(r3), wrongSide: r3(share[1] / (share[0] + share[1])) }; if (share[1] / (share[0] + share[1]) > step || Math.min(...size) < 0.04) bad.push([name, rows[name]]); };
    for (const [k, [near, far]] of Object.entries(DATA.soft)) { test(k, near, 0.03); test(k + ' far', far, 0.06); }
    for (const k of ['tower', 'bar', 'rack', 'shower', 'bin', 'net']) { const p = layout.heavy.find(q => q.k === k), g = new Kit(30000), c = scene(g, new Kit(2000), 2, 11, () => 0); g.push(p.x, p.y, p.z, p.ry); things.DRAW[k](c, p, 2); g.pop(); test(k, g.pack(), 0.03); }
    gate('CO4 volume', !bad.length, { ...rows, wrong: few(bad) });
}
if (want('CO5')) {
    const { WAVE, phaseOf, runUp, size } = shore, T = WAVE.T, up = [], z = 1050; for (let t = 0; t < 4 * T; t += 0.1) up.push(runUp(z, t)); const crest = (t, s0) => { let best = null; for (let s = s0; s < 130; s += 0.25) { const f = phaseOf(s, z, t) % 1; if (f < 0.02 || f > 0.985) { best = s; break; } } return best; }, a = crest(100, 25), b = crest(100.5, a - 6);
    const glsl = sand.WAVES, numbers = [WAVE.T, WAVE.run].every(v => glsl.includes(v % 1 ? String(v) : v + '.0')), columns = DATA.water.at; let shift = 0; { const { pos } = DATA.water, sp = DATA.sand.pos; const at = new Set(); for (let i = 0; i < sp.length; i += 3) at.add(sp[i] + ',' + sp[i + 2]); for (let i = 0; i < pos.length / 3; i++) if (columns[i * 2 + 1] && !at.has(pos[i * 3] + ',' + pos[i * 3 + 2])) shift++; }
    gate('CO5 waves', Math.min(...up) < 0.2 && Math.max(...up) > 3 && a > b && numbers && !shift, { periodS: T, runUpM: [r3(Math.min(...up)), r3(Math.max(...up))], crestGoesIn: [a, b], sameNumbersInShader: numbers, waterColumnsOffTheSand: shift, trianglesNearFar: { sand: [DATA.sand.near / 3, DATA.sand.far / 3], water: [DATA.water.near / 3, DATA.water.far / 3], waterLow: [LOW.water.near / 3, LOW.water.far / 3] }, sizes: [0, 1, 2, 3].map(n => r3(size(n, z))) });
}
if (want('CO6')) {
    const found = solids.colliders(plan), spots = Array.isArray(found) ? found : found.spots, n = {}, miss = [], hit = (x, y, z) => spots.some(s => { if (hyp(s.x - x, s.z - z) > s.r + 3) return false; const a = s.items; for (let k = 0; k < a.length; k += 7) { const dx = x - a[k], dz = z - a[k + 2], c = Math.cos(a[k + 6]), q = Math.sin(a[k + 6]); if (Math.abs(dx * c - dz * q) <= a[k + 3] && Math.abs(dx * q + dz * c) <= a[k + 5] && Math.abs(y - a[k + 1]) <= a[k + 4]) return true; } return false; });
    for (const p of layout.heavy) if (['tower', 'bar', 'net', 'rack', 'bin', 'shower'].includes(p.k)) { n[p.k] = (n[p.k] || 0) + 1; const c = Math.cos(p.ry), s = Math.sin(p.ry), at = { tower: [-1.95, 2.55], bar: [0, 1.9], net: [4.6, 0], rack: [0, 0], bin: [0, 0], shower: [0, 0] }[p.k]; if (!hit(p.x + at[0] * c + at[1] * s, p.y + 0.6, p.z - at[0] * s + at[1] * c)) miss.push([p.k, r3(p.x), r3(p.z)]); }
    const F = solids.floors(plan); L.setFloors(F); const climb = []; for (const p of layout.heavy) if (p.k === 'tower' || p.k === 'bar') { const c = Math.cos(p.ry), s = Math.sin(p.ry), [u, a, b] = p.k === 'tower' ? [1.5, -6.2, 0.2] : [0, 7, 3]; let y = null, step = 0, y0 = null; for (let i = 0; i <= 120; i++) { const v = a + (b - a) * i / 120, x = p.x + u * c + v * s, z = p.z - u * s + v * c, h = L.floorAt(x, z, y ?? 0.5 + p.y); if (y !== null) step = Math.max(step, Math.abs(h - y)); y = h; y0 ??= h; } climb.push([p.k, r3(step), r3(y - y0)]); }
    gate('CO6 what stops a car', !miss.length && climb.every(([k, s, h]) => s <= 0.3 && h > (k === 'tower' ? 1.6 : 0.2)), { stopped: n, without: few(miss), climbStepAndRise: climb });
}
if (want('CO7')) {
    const file = f => { const b = readFileSync(root + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, split = B => { const n = new Uint32Array(B, 0, 1)[0]; return [JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, n))), 4 + n]; };
    const { pose, jointAt } = await at('people/body'), B = file('models/people/clips.bin'), [head, from] = split(B), clips = { parent: Int8Array.from(head.parent) }; for (const sex of ['m', 'f']) { clips[sex] = {}; for (const [name, c] of Object.entries(head.sexes[sex].clips)) clips[sex][name] = { ...c, name, data: new Int16Array(B, from), seconds: c.n / c.fps }; }
    const ON = { lounge: 0.35 }, rows = {}, bad = [], matrix = new Float32Array(34 * 12), CAST = readdirSync(root + 'models/people/cast').filter(f => /^[A-Za-z]+_[A-Za-z0-9_]+\.bin$/.test(f) && !f.includes('.far')); for (const f of CAST) { const [h] = split(file('models/people/cast/' + f)), rest = new Float32Array(34 * 3), bind = new Float32Array(34 * 12); h.joints.forEach((j, i) => rest.set(j.slice(0, 3), i * 3)); const body = { sex: h.sex, rest, bind, scale: h.scale, lift: { ...h.lift } }; people.fit(clips, body);
        for (const k of people.RESTS) { let low = 1e9, high = -1e9, head_ = 0; for (let i = 0; i < 6; i++) { pose(matrix, 0, clips.parent, body, clips[h.sex][k], i * 0.6, null, 0, 0); for (let j = 0; j < 22; j++) { const y = jointAt(j)[1]; low = Math.min(low, y); high = Math.max(high, y); } head_ = jointAt(5)[1]; } const r = rows[k] ||= [9, -9, 9, -9]; r[0] = r3(Math.min(r[0], low)); r[1] = r3(Math.max(r[1], low)); r[2] = r3(Math.min(r[2], head_)); r[3] = r3(Math.max(r[3], head_)); } }
    // Joints lie 2 .. 14 cm above what carries them (that is the flesh round them); nothing goes through it.
    for (const [k, r] of Object.entries(rows)) if (r[0] - (ON[k] || 0) < -0.02 || r[1] - (ON[k] || 0) > 0.16) bad.push(['pose', k, r]);
    const place = people.peopled({ walkAt: (x, z) => x <= L.sandX(z) + 0.2, things: [] }, L, {}); let n = 0, sea = 0, low = 9; for (let z = z0 + 1; z < z1 - 1; z += 1.5) for (let x = L.sandX(z) + 0.5; x < L.sandX(z) + 120; x += 0.5) if (place.walkAt(x, z)) { n++; const y = S.yAt(x, z); low = Math.min(low, y); if (!(y > 0.02) || x > S.waterline(z)) sea++; }
    const used = {}; for (const s of place.rests) for (const q of s) used[q[4]] = (used[q[4]] || 0) + 1; if (sea || n < 5000 || Object.keys(used).length < 6) bad.push(['ground', n, sea]);
    gate('CO7 people', !bad.length, { bodies: CAST.length, lowestJointFromToHeadFromTo: rows, walkable: n, inTheSea: sea, lowestGround: r3(low), places: used, wrong: few(bad) });
}
process.exit(out.every(Boolean) ? 0 : 1);
