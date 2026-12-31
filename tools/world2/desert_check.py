#!/usr/bin/env python3
"""T-059 stage A browser gates of the northwest desert (?desert=1). Numbers without a browser: desert_check.mjs.

  off      with desert=0 no file of js/world2/desert/ is loaded and the scene is that of the merge base with main: state, collisions,
           floors, water, map, travel menu. (With the flag the land outside its region is compared by desert_check.mjs.)
  drive    the car, with wheel and pedals only, over every road and out of all four exits onto the older roads, and back (--part 0/10 .. 9/10:
           five tours, two ways; with --places 0/14 .. 13/14, the back street and the yards too): no touch, no step, never off the paving, never slower than a walk
  solid    walls of the canyon, buttes, the ridge, the tunnel, boulders against a runner and a car on sampled headings (--part): nobody gets
           into the rock that is drawn, nobody falls through; the camera stays outside
  sand     from the driving camera, day, dusk and night: how many pixels the flying sand changes, that it moves, the plume of a car by speed,
           puffs under running feet, none outside the region and none in the tunnel
  budget   draws, triangles and frame time in the canyon and at the other views, sand on and off, against downtown on the same profile
           (phones in the canyon: at most 1.25)
  arrive   coming near for the first time and through the canyon at 30 m/s (--part: a stretch of the way): longest slice of work, longest update, bodies, overflow
  leave    five visits: nothing is left behind
  black    no black, non-finite or flickering picture, day, dusk and night
  offline  one visit online, then a start without network and a visit
  paved    every meeting of roads, 120 m each way along each of them, every metre and at five places across: seen from straight above the topmost
           thing drawn is paving, at the height where wheels stand, and no solid body stands over it; once with everything loaded, once for a
           player who has just driven there while the neighbours still load (--part: which of the 18 meetings, 20 with --places)
  clear    along every road of the desert and those it meets: whatever is solid has something to see in the same place; both ways as above
  yards    (only with --places) every yard of the places, a point every 1.4 m: on top lies its own paving or gravel or a thing of the places, nothing
           solid across the way in from the road; both ways as in `paved` (--part of 32: 16 yards, settled and just arrived)
  walls    (only with --places) a runner and a car against the boxes of the places: nobody gets into one, nobody falls through (--part)
  people   (only with --places) half a minute of the town, the motel and the open road: people about, more in the town, nobody in a wall, cars
           keep apart, stop for the player and for people at a zebra, no car jumps
  travel   (only with --places) the landmark of the map (?map2=1): its pin travels to the main street; one stands there on the pavement, free on
           all sides; without ?places=1 there is no such pin
  shots    pictures of every view to --out (--size, --hours, --view)
With --places everything runs with ?places=1 (stage B) and its own views; `off` always compares both the game without the desert and the game
without the places.
`python3 tools/world2/desert_check.py --only drive --part 0/8 PHONE_MED` from the root of the repository; CHROMIUM names the browser. The
renderer is software (SwiftShader): its frame times are only good for comparing two places."""
import argparse
import base64
import http.server
import json
import os
import subprocess
import sys
import threading
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright

import bay_check as bc
import desert_roads as roads
import grow_check as gc
import hill_check as hc
import town_black_check as tb
import town_check as tc
from hw2_check import Quiet

VIEWS = json.loads((Path(__file__).parent / 'desert_views.json').read_text())
FLAG = '?desert=1&palace=0'      # without the halls of the castle, which the desert never sees
PLACES_VIEWS = json.loads((Path(__file__).parent / 'desert_places_views.json').read_text())
CITIES = "['cbd', 'resort', 'old', 'uptown', 'hill', 'bay', 'north', 'tokyo', 'desert']"

HELP = hc.HELP.replace("['cbd', 'resort', 'old', 'uptown', 'hill', 'bay']", CITIES)
assert HELP.count(CITIES) == 2
MORE = """async () => {
    const D = C.D = await import('/js/world2/desert/plan.js'), L = C.L = await import('/js/world2/desert/land.js'), G = C.G = await import('/js/world2/desert/line.js'), {ROAD, JOINS, older} = D;
    if (globalThis.__PLACES) { C.P = await import('/js/world2/desert/places/plan.js'); C.still = () => { const c = __VH.world2.desert.places?.kit?.fleet; if (c) c.cars.length = 0, c.routes.forEach(r => { r.line.length = 0; }); }; }
    // Metres from the paving of the desert, of an older road or a street; 0 on it.
    C.gap = (x, z) => { let e = 1e9; for (const h of D.near(x, z)) if (h.d < 1e8) e = Math.min(e, D.outside(h, x, z)); return Math.max(0, Math.min(e, L.oldAt(x, z), D.MORE.gap ? D.MORE.gap(x, z) : 1e9)); };
    const line = (r, a, b) => { const out = [], s = Math.sign(b - a); for (let q = a; s * (b - q) > 0; q += s) { const p = G.along(r, q); out.push([p.x, p.z]); } const p = G.along(r, b); out.push([p.x, p.z]); return out; }, at = (r, x, z) => G.nearest(r, x, z).q, J = (id, end) => JOINS.find(j => j.r.id === id && j.end === end), on = (o, r, end) => { const p = G.along(r, end ? r.len : 0); return at(o, p.x, p.z); };
    const T = await import('/js/world2/tokyo/net.js'), wind = T.streets.find(s => s.id === 'windridge').p.map(p => [p[0], p[1]]).filter(p => p[0] > 392 && p[0] < 500), {canyon: c, main: m, north: n, flats: f, south: s, rim: k, knoll: o, gate: g} = ROAD, port = older.coast, qp = on(port, n, 1), qc = on(older.cliffs, c, 0), qf = on(older.cove, f, 1), qm = on(older.cape, m, 0);
    // Four tours that together use every road and every exit. A turn cuts the corner by 7 m.
    // The third one comes along the coast road and through the bend into the cape road, where an invisible rail stood until the fix of stage A.
    const e = 7; C.tours = [
        ['coast road, canyon, tunnel, Tokyo', [line(older.cliffs, Math.max(0, qc - 50), qc - e), line(c, e, c.len - e), line(m, on(m, c, 1) + e, m.len), wind]],
        ['downtown, flats, coast road', [Array.from({length: 40}, (_, i) => [-120, -842 - i]), line(s, s.len, e), line(f, on(f, s, 0) + e, f.len - e), line(older.cove, qf + e, Math.min(older.cove.len, qf + 50))]],
        ['cape road, main street, port', [line(L.land.lines[0], 150, 30), [[-716, -1511]], line(older.cape, 22, qm - e), line(m, e, on(m, n, 0) - e), line(n, e, n.len - e), line(port, qp + e, Math.min(port.len, qp + 60))]],
        ['mesa loop, flats, canyon, knoll road', [line(k, e, k.len - e), line(f, on(f, k, 1) - e, e), line(c, on(c, f, 0) + e, c.len - e), line(m, on(m, c, 1) - e, on(m, o, 1) + e), line(o, o.len - e, 0)]],
        ['gate road', [line(g, 0, g.len - e), line(m, on(m, g, 1) - e, on(m, g, 1) - 90)]]];
    // Stage B: down the main street, round the back street, and across the yards of the diner, the pumps and the motel behind their planters.
    if (C.P) { const b = ROAD.back, q0 = on(m, b, 0), q1 = on(m, b, 1), yard = (q, u) => { const p = G.along(m, q); return [p.x - p.nx * u, p.z - p.nz * u]; }; C.tours.push(['main street, back street', [line(m, q0 - 90, q0 - e), line(b, e, b.len - e), line(m, q1 + e, q1 + 70)]], ['across the yards', [line(m, 330, 356), [yard(371, 7.5), yard(377, 13.4), yard(417.5, 13.4), yard(425, 7.5)], line(m, 437, 455), [yard(471, 7.5), yard(476.5, 14), yard(517.5, 14), yard(525, 7.5)], line(m, 533, 540), [yard(553.5, 7), yard(556, 11), yard(557.5, 17), yard(562, 20), yard(568.5, 18), yard(573, 12), yard(609, 11.9), yard(617, 7.5)], line(m, 630, 690)], 5.5]); }
    C.way = (i, back) => { let out = C.tours[i][1].flat(); if (back) out.reverse();
        const even = P => { const o = [P[0]]; let left = 1; for (let i = 1; i < P.length; i++) { let [x, z] = o.at(-1), [u, v] = P[i], d = Math.hypot(u - x, v - z); while (d >= left) { x += (u - x) / d; z += (v - z) / d; o.push([x, z]); d = Math.hypot(u - x, v - z); } } return o; };
        let E = even(out); for (let n = 0; n < 24; n++) E = E.map((p, i) => i && i < E.length - 1 ? [0, 1].map(k => (E[i - 1][k] + 2 * p[k] + E[i + 1][k]) / 4) : p); E = even(E);
        if (C.tours[i][2]) return E;      // down the middle: the lanes of the yards
        return E.map((p, i) => { const a = E[Math.max(0, i - 2)], b = E[Math.min(E.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * 2.2, p[1] + (b[0] - a[0]) / l * 2.2]; }); };
    // A view: numbers above the ground there.
    C.eye = v => { const y = (x, z, h) => C.floor(x, z) + h; return v[6] === 'land' ? [v[0], y(v[0], v[2], v[1]), v[2], v[3], y(v[3], v[5], v[4]), v[5]] : v.slice(0, 6); };
}"""

DRIVE = """async ([tour, back]) => {
    const {INPUT} = __VH, L = C.L, W = C.way(tour, back), b = H.b, slowest = 6, still = C.still || (() => {}), n = W.length, out = {tour: C.tours[tour][0], back, metres: n}, at = i => W[Math.max(0, Math.min(n - 1, i))]; C.hits.length = 0;
    await C.view([W[0][0], C.floor(...W[0]) + 3, W[0][1], W[8][0], C.floor(...W[8]), W[8][1]]);
    C.car(...W[0], Math.atan2(W[4][0] - W[0][0], W[4][1] - W[0][1]), 6, C.floor(...W[0])); let u = 0, step = 0, stepAt = 0, slow = 99, top = 0, wide = 0, wideAt = 0, air = 0, time = 0, gap = 0, gapAt = 0;
    for (let k = 0; k < 60000 && u < n - 6; k++) {
        const v = Math.hypot(b.velocity.x, b.velocity.z), yaw = 2 * Math.atan2(b.quaternion.y, b.quaternion.w); let best = 1e9; for (let i = u; i < Math.min(n, u + 12); i++) { const d = Math.hypot(W[i][0] - b.position.x, W[i][1] - b.position.z); if (d < best) { best = d; u = i; } }
        const A = at(u + 6), B = at(u + 16), D = at(u + 26), t1 = Math.atan2(B[0] - A[0], B[1] - A[1]), t2 = Math.atan2(D[0] - B[0], D[1] - B[1]), bend = Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1))) / 10, want = Math.min(C.tours[tour][2] || 19, Math.max(slowest, Math.sqrt(3.2 / Math.max(bend, 1e-3))));
        const l = C.tours[tour][2] ? 4 : Math.round(5 + v * 0.32), p = at(u + l), d = Math.hypot(p[0] - b.position.x, p[1] - b.position.z), t = Math.atan2(p[0] - b.position.x, p[1] - b.position.z) - yaw, a = Math.atan(2.8 * 2 * Math.sin(t) / d); INPUT.joyActive = true; INPUT.joyX = -Math.max(-1, Math.min(1, a / (0.5 * Math.max(0.42, 1 - v / 78)))); INPUT.forward = v < want; INPUT.backward = v > want + (C.tours[tour][2] ? 0.5 : 1.5); INPUT.joyY = INPUT.forward ? -1 : INPUT.backward ? 1 : 0;
        still(); H.step(); time += 1 / 60; if (k % 40 === 0) await C.wait(0); if (k < 90) continue; top = Math.max(top, v); if (v < slow) slow = v; if (best > wide) { wide = best; wideAt = W[u]; }
        const f = C.floor(b.position.x, b.position.z, b.position.y), y = Math.abs(H.tire() - f); if (y > step) { step = y; stepAt = W[u]; } if (y > 0.25) air++; if (L.holds(b.position.x, b.position.z)) { const g = C.gap(b.position.x, b.position.z); if (g > gap) { gap = g; gapAt = W[u]; } }
        if (v < 0.5 && k > 600) break;
    }
    C.stop(); const r2 = p => p && p.map(C.r); return {...out, reached: u, done: u >= n - 6, seconds: Math.round(time), kmhTop: Math.round(top * 3.6), kmhSlow: Math.round(slow * 3.6), aside: C.r(wide), asideAt: r2(wideAt), wheelFromFloor: C.r(step), at: r2(stepAt), framesOver25cm: air, metresOffPaving: C.r(gap), offAt: r2(gapAt), touches: C.hits.length, where: C.hits.slice(0, 4)};
}"""

# Against what is drawn: how deep the middle of a body gets behind the surface of the rock at the height of the body.
SOLID = """async ([part, parts]) => {
    const {INPUT, PLAYER} = __VH, {D, G, L} = C, R = await import('/js/world2/desert/rock.js'), w = __VH.world2, P = PLAYER.body.position, b = H.b.position, out = {foot: 0, car: 0, camera: 0, entered: [], fell: [], cameraIn: []}, jobs = [], c = D.ROAD.canyon, TAU = 2 * Math.PI, T = D.TUNNEL;
    // [name, start, heading, how far into rock a point is (metres; <= 0: free)]
    for (let q = 46; q < c.len - 40; q += 16) for (const s of [-1, 1]) { if (L.wallAt(q, s) < 0.5) continue; const p = G.along(c, q), turn = ((q / 16 | 0) % 3 - 1) * 0.6, yaw = Math.atan2(p.nx * s + p.tx * turn, p.nz * s + p.tz * turn), o = 8, inn = (x, y, z) => { const n = G.nearest(c, x, z), side = n.o < 0 ? -1 : 1, a = G.along(c, n.q); return L.wallAt(n.q, side) < 0.5 || n.q < 30 || n.q > c.len - 30 ? -9 : n.d - R.faceAt(n.q, side, Math.max(0.3, y - a.y)); }; jobs.push(['canyon ' + q + (s < 0 ? ' left' : ' right'), p.x + p.nx * s * o, p.z + p.nz * s * o, yaw, inn]); }
    // A start inside the wall of the canyon (behind its face, below its top) is no start.
    const walled = (x, z) => { const n = G.nearest(c, x, z), side = n.o < 0 ? -1 : 1; return L.wallAt(n.q, side) > 0.02 && n.d > R.faceAt(n.q, side, 1) - 2 && L.groundAt(x, z) < L.capY(n.q, side) - 3 && n.d < 70; };
    for (const e of R.BODIES) { R.place(e); const n = e.kind === 1 ? 4 : e.kind === 3 ? 28 : 10, cs = Math.cos(e.ry || 0), sn = Math.sin(e.ry || 0), polar = (x, z) => { const u = x - e.x, v = z - e.z, a = u * cs + v * sn, h = -u * sn + v * cs; return [Math.hypot(a, h), (Math.atan2(h, a) + TAU) % TAU]; }, inn = (x, y, z) => { const [r, g] = polar(x, z), t = (y - e.base) / R.topOf(e, Math.cos(g)); return t > 1 || e.kind === 3 && Math.abs((x - T.x) * T.nx + (z - T.z) * T.nz) < T.half + 14.5 ? -9 : R.skin(e, g, Math.max(0, t)) - r; };
        for (let k = 0; k < n; k++) { const g = k / n * TAU + 0.1, r = R.skin(e, g, 0.03) + 11, u = Math.cos(g) * r, v = Math.sin(g) * r, x = e.x + u * cs - v * sn, z = e.z + u * sn + v * cs; if (!L.holds(x, z) || D.rockGap(x, z) < 5 && e.kind !== 3 || walled(x, z)) continue; jobs.push([['butte', 'hoodoo', 'tower', 'ridge'][e.kind] + ' ' + [e.x | 0, e.z | 0] + ' at ' + k, x, z, Math.atan2(e.x - x, e.z - z) + (k % 3 - 1) * 0.15, inn]); } }
    // The lining of the tunnel, from within.
    for (let q = T.q0 + 6; q < T.q1 - 4; q += 9) for (const s of [-1, 1]) { const m = D.ROAD.main, p = G.along(m, q), yaw = Math.atan2(p.nx * s + p.tx * 0.7, p.nz * s + p.tz * 0.7); jobs.push(['tunnel ' + (q | 0), p.x, p.z, yaw, (x, y, z) => { const n = G.nearest(m, x, z); return n.q < T.q0 || n.q > T.q1 ? -9 : n.d - T.half; }]); }
    for (let i = part; i < jobs.length; i += parts) {
        const [name, x, z, yaw, inn] = jobs[i], y = C.floor(x, z); if (i === part) await C.view([x, y + 3, z, x + 3, y + 2, z]); w.prime(x, z); for (let k = 0; k < 200 && !w.desert.kit?.walls; k++) { w.update(x, z, 1 / 60); await C.wait(3); }
        for (const kind of ['foot', 'car']) {
            if (kind === 'foot') { C.foot(x, z, yaw, y); out.foot++; } else { C.car(x, z, yaw, 17, y); out.car++; } let deep = -9, low = 0; const p = kind === 'foot' ? P : b;
            for (let k = 0; k < (kind === 'foot' ? 200 : 75); k++) { if (kind === 'foot') { INPUT.joyY = -1; INPUT.shift = true; } else INPUT.forward = true; H.step(); deep = Math.max(deep, inn(p.x, p.y, p.z)); low = Math.max(low, C.floor(p.x, p.z, p.y) - p.y); }
            C.stop(); INPUT.shift = false; if (deep > 0.35) out.entered.push([kind, name, C.r(deep)]); if (low > 0.4) out.fell.push([kind, name, C.r(low)]);
            // The camera of one who stands with his back to the rock.
            if (kind === 'foot' && w.desert.kit) { const e = {x: p.x + Math.sin(yaw) * 6, y: p.y + 1.4, z: p.z + Math.cos(yaw) * 6}; w.desert.clampCamera(e, p.x, p.y + 1.55, p.z); out.camera++; const d = inn(e.x, e.y, e.z); if (d > 0.5) out.cameraIn.push([name, C.r(d)]); }
        } if (i % 8 < parts) await C.wait(0);
    } return out;
}"""

SAND = """async views => {
    const w = __VH.world2, {INPUT} = __VH, d = w.desert, cv = document.getElementById('game-canvas'), g = document.createElement('canvas').getContext('2d', {willReadFrequently: true}); g.canvas.width = 240; g.canvas.height = 111; S.scan = false;
    const grab = () => { S.draw(); g.drawImage(cv, 0, 0, 240, 111); return g.getImageData(0, 0, 240, 111).data; }, diff = (a, b, t = 7) => { let n = 0; for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > t * 2) n++; return C.r(n / (a.length / 4) * 100); }, run = (v, n) => { for (let i = 0; i < n; i++) { w.update(v[0], v[2], 1 / 60); C.set(v); } }, rows = [];
    for (const [name, v0] of views) for (const hour of [13, 18.4, 23]) { C.hour(hour); const v = C.eye(v0); await C.view(v); run(v, 30); const a = grab(); d.quiet(true); const b = grab(); d.quiet(false); run(v, 24); const c = grab(); d.quiet(true); const e = grab(); d.quiet(false); rows.push([name, hour, diff(a, b), diff(a, c), diff(b, e)]); }
    C.hour(15); const f = C.D.ROAD.flats, q0 = f.len * 0.45, plume = {}, sand = d.kit.sand; { const p = C.G.along(f, q0); await C.view([p.x - p.tx * 9, p.y + 3, p.z - p.tz * 9, p.x, p.y + 1.5, p.z]); } for (const speed of [4, 12, 24, 36]) { const p = C.G.along(f, q0); C.car(p.x, p.z, Math.atan2(p.tx, p.tz), speed, C.floor(p.x, p.z)); __VH.STATE.mode = 'CAR'; const n0 = sand.stats.puffs, a = sand.mesh.geometry.attributes.iB.array; for (let k = 0; k < 50; k++) { H.b.velocity.x = p.tx * speed; H.b.velocity.z = p.tz * speed; H.step(); } let s = 0; const first = sand.amounts.clouds + sand.amounts.each * 3; for (let i = 0; i < sand.amounts.ring; i++) s = Math.max(s, sand.mesh.geometry.attributes.iA.array[(first + i) * 4 + 3] > d.kit.mats.shared.uTime.value - 50 / 60 ? a[(first + i) * 4 + 3] : 0); plume[speed] = [sand.stats.puffs - n0, C.r(s)]; } C.stop();
    const p = C.G.along(f, q0), n0 = sand.stats.puffs; C.foot(p.x + p.nx * 12, p.z + p.nz * 12, Math.atan2(p.tx, p.tz), C.floor(p.x + p.nx * 12, p.z + p.nz * 12)); for (let k = 0; k < 90; k++) { INPUT.joyY = -1; INPUT.shift = true; H.step(); } C.stop(); INPUT.shift = false; const feet = sand.stats.puffs - n0;
    // Nothing of it outside the region or inside the tunnel.
    const T = C.D.TUNNEL, t = C.G.along(C.D.ROAD.main, T.q), none = {}; for (const [k, v] of [['tunnel', [t.x, t.y + 2, t.z, t.x + t.tx * 20, t.y + 2, t.z + t.tz * 20]], ['downtown', [-120, C.floor(-120, -700) + 2, -700, -120, C.floor(-120, -700) + 2, -660]]]) { await C.view(v); const a = grab(); d.quiet(true); const b = grab(); d.quiet(false); none[k] = diff(a, b); }
    return {columns: 'view, hour, % of pixels the sand changes, % that differ after 0.4 s, the same without what flies (bands on the ground)', rows, plume, plumeColumns: 'puffs in 50 frames, largest', feet, none, wind: [d.wind.stats.level, C.r(d.stats.gust)]};
}"""

ARRIVE = """async ([part, parts]) => {
    const w = __VH.world2, all = C.way(0, false), W = all.slice(Math.floor(all.length * part / parts), Math.floor(all.length * (part + 1) / parts) + 10), h = w.desert; C.set([1500, 60, 900, 1400, 40, 900]); w.prime(1500, 900); for (let i = 0; i < 3000 && h.state !== 'idle'; i++) { w.update(1500, 900, 1 / 60); await C.wait(1); } S.draw(); h.stats.maxSliceMs = 0; h.stats.maxStep = '';
    let worst = 0, at = null, over = 0, frames = 0; const list = [], own = [];
    for (let u = 0; u < W.length - 9; u += 0.5) { const p = W[Math.floor(u)], q = W[Math.floor(u) + 8], y = C.floor(p[0], p[1]); C.set([p[0], y + 2.2, p[1], q[0], y + 1.5, q[1]]); const t = performance.now(); w.update(p[0], p[1], 1 / 60); const d = performance.now() - t; list.push(d); own.push(h.stats.slices.at(-1) || 0); frames++; if (d > worst) { worst = d; at = p.map(C.r); } if (d > 50) over++; if (frames % 24 === 0) { S.draw(); await C.wait(1); } else if (frames % 2) await C.wait(0); }
    list.sort((a, b) => a - b); own.sort((a, b) => a - b); const s = h.stats; return {frames, longestUpdateMs: C.r(worst), at, over50ms: over, p99: C.r(list[Math.floor(frames * 0.99)]), desert: {longestSliceMs: C.r(s.maxSliceMs), slice: s.maxStep, p99: C.r(own[Math.floor(frames * 0.99)]), loadMs: Math.round(s.loadMs), worker: s.worker, bodies: s.peak, dropped: s.dropped, overflow: s.overflow, vertices: s.peakVertices, indices: s.peakIndices}};
}"""

LEAVE = """async v => {
    const w = __VH.world2, i = __VH.renderer.info.memory, rows = [], far = async () => { C.set([1500, 60, 900, 1400, 40, 900]); w.prime(1500, 900); for (let n = 0; n < 3000 && ['desert', 'resort', 'north', 'tokyo', 'cbd', 'hill', 'uptown', 'old'].some(k => w[k] && w[k].state !== 'idle'); n++) { w.update(1500, 900, 1 / 60); await C.wait(1); } S.draw(); }; await far();
    for (let k = 0; k < 5; k++) { await C.view(C.eye(v)); S.draw(); const inside = [i.geometries, i.textures, __VH.physicsWorld.bodies.length]; await far(); rows.push([w.desert.state, ...inside, i.geometries, i.textures, __VH.physicsWorld.bodies.length]); } return rows;
}"""


def session(a, profile, query=None, viewport=(480, 222), serve=None):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query or FLAG, viewport=viewport, serve=serve)
    bc.preset(page, profile)
    page.evaluate(tb.SETUP)
    page.evaluate(HELP)
    page.evaluate(MORE)
    return ctx, page, errors, cdp


def part(a):
    return tuple(map(int, a.part.split('/')))


def eyes(a):
    names = a.view.split(',') if a.view else list(VIEWS)
    k, n = part(a)
    return names[k::n]


STATE = gc.STATE.replace('near = [-1200, -500, -760, 330]', 'near = [-1600, 520, -2000, -820]').replace("['here', -960, -220, 2]", "['here', -480, -1400, 2]").replace('[[-960, -280], [-720, -160], [-1100, 60], [-780, 240], [96, 24]]', '[[-480, -1100], [-1330, -1100], [40, -1700], [330, -1340], [96, 24]]')
assert '-1600, 520' in STATE and "'here', -480" in STATE and '[-480, -1100]' in STATE
# The districts load a piece at a time, on main as well: the resort's water came in time for the picture, or not, and the forest near the start stood in
# the scene when it was counted, or not. So before anything is counted, and at each view, all that is near gets there first, with the clock standing still.
CALM = """const there = () => Object.values(w).every(d => !d || typeof d !== 'object' || !('settled' in d) || !/ready|loading|building/.test(d.state) || d.state === 'ready' && d.settled);
    const calm = async (x, z) => { let quiet = 0; for (let k = 0; k < 4000 && quiet < 8; k++) { w.update(x, z, 0); quiet = there() ? quiet + 1 : 0; if (quiet || k % 8 === 0) S.draw(); await new Promise(r => setTimeout(r, 20)); } out.unsettled += quiet < 8; };
    out.unsettled = 0; { const p = __VH.PLAYER.body.position; await calm(p.x, p.z); }
    const grid ="""
for old, new in (('const grid =', CALM), ('out.views = [[', 'out.views = []; for (const [x, z] of [['), ('.map(([x, z]) => { const i = renderer.info; w.prime(x, z);', ') { const i = renderer.info; w.prime(x, z);'),
                 ('camera.updateMatrixWorld(true); S.draw(); i.autoReset = false;', 'camera.updateMatrixWorld(true); await calm(x, z); i.autoReset = false;'),
                 ('return [i.render.calls, i.render.triangles]; });', 'out.views.push([i.render.calls, i.render.triangles]); }')):
    assert STATE.count(old) == 1, old
    STATE = STATE.replace(old, new)


def off(a, profile):
    """Without the desert, and with it but without the places: the game of the merge base in both."""
    ok, out = True, {}
    for query, folder in (('?palace=0&desert=0', '/desert/'), ('?palace=0', '/desert/places/')):
        good, out[query] = same(a, profile, query, folder)
        ok = ok and good
    return ok, out


def same(a, profile, query, folder):
    rows, files = {}, {}
    for side in ('head', 'main'):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        a.browser.new_context = patched
        try:
            changed = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=M', gc.merge_base(), '--', 'js'], capture_output=True, text=True, check=True).stdout.split()
            ctx, page, errors, _ = gc.session(a, profile, query, viewport=(480, 222), serve={f: gc.merge_base() for f in changed} if side == 'main' else None)
            page.evaluate(hc.LOADED)
            rows[side] = dict(**page.evaluate(STATE), files=len(set(seen)), errors=errors[:2])
            ctx.close()
        finally:
            a.browser.new_context = new
        files[side] = sum(folder in u for u in seen)
    different = [(k, rows['head'][k], rows['main'][k]) for k in rows['main'] if rows['head'][k] != rows['main'][k]]
    return not different and not any(files.values()) and not rows['main']['unsettled'], dict(different=[d[0] for d in different], sample=different[:3], filesLoaded=files, values=len(rows['main']))


def drive(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    k, n = part(a)
    rows = [page.evaluate(DRIVE, [t, bool(d)]) for t, d in [(t, d) for t in range(7 if a.places else 5) for d in (0, 1)][k::n]]
    ctx.close()
    ok = all(r['done'] and not r['touches'] and r['wheelFromFloor'] <= 0.3 and r['metresOffPaving'] < 1 and r['kmhSlow'] >= 7 for r in rows)
    return bool(rows) and ok and not errors, dict(part=a.part, rows=rows, errors=errors[:3])


def solid(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(SOLID, list(part(a)))
    ctx.close()
    return r['foot'] * part(a)[1] > 200 and not r['entered'] and not r['fell'] and not r['cameraIn'] and not errors, dict(part=a.part, **r, errors=errors[:3])


def sand(a, profile):
    ctx, page, errors, _ = session(a, profile)
    r = page.evaluate(SAND, [[k, VIEWS[k]] for k in ('drive', 'canyon')])
    ctx.close()
    p = r['plume']
    ok = all(row[2] > (1.0 if row[0] == 'drive' else 0.4) and row[3] > 1 for row in r['rows']) and p['4'][0] < p['24'][0] and p['4'][1] < p['12'][1] < p['36'][1] and r['feet'] > 2 and not any(v > 0.2 for v in r['none'].values())
    return ok and not errors, dict(**r, errors=errors[:3])


CANYON = ('canyon', 'canyon_low', 'arch', 'wall', 'main_east', 'main_west', 'diner', 'fuel', 'motel', 'pool', 'junkyard')      # and the town


def budget(a, profile):
    phone = profile.startswith('PHONE')
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390) if phone else (640, 360))
    town = {k: [v[0], None, *v[2:]] for k, v in hc.DOWNTOWN.items()}
    rows, base = [], []
    page.evaluate('() => { S.scan = false; C.hour(16.8); }')
    for name in list(town) + eyes(a) + list(town):      # downtown before and after: a machine is not equally fast all the time
        if name in town:
            v = town[name]
            v = page.evaluate('v => [v[0], C.floor(v[0], v[2]) + 1.7, v[2], v[3], C.floor(v[0], v[2]) + v[4], v[5]]', v)
        else:
            v = page.evaluate('v => C.eye(v)', VIEWS[name])
        # The sun's shadow map is drawn round the place looked at, as it is round the player.
        page.evaluate("""v => { let sun; __VH.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) sun ||= o; });
            if (sun) { const t = sun.target, dx = v[0] - t.position.x, dz = v[2] - t.position.z; t.position.x += dx; t.position.z += dz; sun.position.x += dx; sun.position.z += dz; t.updateMatrixWorld(); sun.updateMatrixWorld(); } return C.view(v); }""", v)
        calls, triangles = page.evaluate('() => (C.count(), C.count())')
        ms = round(page.evaluate('C.time(9)'), 1)
        if name in town:
            base.append([name, calls, triangles, ms])
            continue
        rows.append([name, calls, triangles, ms, *page.evaluate("() => { const d = __VH.world2.desert; d.quiet(true); C.set(VIEW); const n = C.count(), t = C.time(9), s = d.stats.triangles; d.quiet(false); return [n[0], C.r(t), s, d.stats.shade]; }".replace('VIEW', json.dumps(v)))])
    ctx.close()
    worst = max(r[3] for r in base)
    ms = [r[3] for r in rows if r[0] in CANYON] or [0]
    ratio = max(ms) / worst
    return (not phone or ratio <= 1.25) and not errors, dict(profile=profile, part=a.part, columns='view, draw calls, triangles, frame ms (software renderer); without flying sand: draw calls, ms; triangles of the desert, of its shadows', downtown=base, desert=rows, worstOfDowntownMs=worst, canyonRatio=round(ratio, 2), ratioOfMedians=round(median(ms) / median(r[3] for r in base), 2), errors=errors[:3])


def arrive(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(ARRIVE, list(part(a)))
    ctx.close()
    h = r['desert']
    return h['longestSliceMs'] <= 50 and not h['dropped'] and not h['overflow'] and h['bodies'] <= 80 and not errors, dict(**r, errors=errors[:3])


def leave(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(LEAVE, VIEWS['drive'])
    ctx.close()
    return all(q[0] == 'idle' for q in r) and r[1][4:] == r[-1][4:] and not errors, dict(columns='state, then geometries, textures, bodies: inside, after leaving', rows=r, errors=errors[:3])


def black(a, profile):
    ctx, page, errors, _ = session(a, profile)
    k, n = part(a)
    points = page.evaluate('V => V.map(v => C.eye(v).slice(0, 3))', [VIEWS[v] for v in ('canyon_low', 'drive', 'tunnel_in', 'red_gate', 'salt', 'town')])
    r = page.evaluate(bc.STILLS, [points, k, n])
    ctx.close()
    return not (r['nonFinite'] or r['black'] or r['glErrors'] or r['changed'] or r['flips']) and not errors, dict(part=a.part, **r, errors=errors[:3])


def offline(a, profile):
    device, quality = profile.split('_')
    ctx = a.browser.new_context(viewport=dict(width=320, height=148), user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    page, errors = ctx.new_page(), []
    page.set_default_timeout(90000)
    page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.add_init_script("localStorage.setItem('vh_settings', JSON.stringify({quality: '%s', qualityDevice: '%s'}))" % (quality, device))
    page.goto(a.url + FLAG, wait_until='commit')
    page.wait_for_function('() => navigator.serviceWorker.controller && window.__VH?.world2?.desert')
    there = '() => __VH.teleportTo(-420, -1512, 0)'
    page.evaluate(there)
    page.wait_for_function('() => __VH.world2.desert.settled')
    want = sorted('./' + str(p) for p in Path('js/world2/desert').glob('*.js')) + (sorted('./' + str(p) for p in Path('js/world2/desert/places').glob('*.js')) if a.places else []) + ['./textures/polyhaven/rock_face/rock_face_diff_1k.jpg', './textures/polyhaven/rock_face/rock_face_nor_gl_1k.jpg']
    missing = want
    for _ in range(40):
        missing = page.evaluate('async files => { const hit = await Promise.all(files.map(f => caches.match(f, {ignoreSearch: true}))); return files.filter((f, i) => !hit[i]); }', want)
        if not missing:
            break
        page.wait_for_timeout(250)
    ctx.set_offline(True)
    page.goto(a.url + FLAG, wait_until='commit')
    page.wait_for_function('() => window.__VH?.world2?.desert')
    page.evaluate(there)
    page.wait_for_function('() => __VH.world2.desert.settled')
    r = page.evaluate('() => { const h = __VH.world2.desert; return {state: h.state, worker: h.stats.worker, triangles: h.stats.triangles, sprites: h.kit.sand.stats.sprites}; }')
    ctx.close()
    return not missing and r['state'] == 'ready' and r['worker'] and not errors, dict(files=len(want), notCachedAfterOneVisit=missing, offline=r, errors=errors[:3])


def probe(a, profile):
    """A session whose shaders can also say what lies on top seen from above (desert_roads.py)."""
    real = a.browser.new_context

    def context(**k):
        c = real(**k)
        c.add_init_script(roads.INIT)
        return c
    a.browser.new_context = context
    try:
        ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    finally:
        a.browser.new_context = real
    page.evaluate(roads.SETUP)
    page.evaluate(roads.PICTURE)
    page.evaluate('() => { S.scan = false; }')
    return ctx, page, errors


def paved(a, profile):
    k, n = part(a)
    out, ok = {}, True
    ctx, page, errors = probe(a, profile)
    for name in page.evaluate('() => R.joins.map(j => j.name)')[k::n]:
        for arrived in (False, True):
            r = page.evaluate(roads.STATIONS, [[name], arrived, 24])[name]
            ok = ok and not r['notPaving'] and not r['walls'] and r['points'] > 1000
            out[f"{name}, {'just arrived' if arrived else 'settled'}"] = {k: v for k, v in r.items() if v not in ([], 0) and k != 'ms'}
    ctx.close()
    return ok and not errors, dict(profile=profile, part=a.part, meetings=out, errors=errors[:3])


def clear(a, profile):
    k, n = part(a)
    out, ok = {}, True
    ctx, page, errors = probe(a, profile)
    for arrived in (False, True):
        r = page.evaluate(roads.SOLIDS, [k, n, arrived])
        ok = ok and all(v['unseen'] == 0 for v in r.values()) and sum(v['boxes'] for v in r.values()) > 0
        out['just arrived' if arrived else 'settled'] = r
    ctx.close()
    return ok and not errors, dict(profile=profile, part=a.part, roads=out, errors=errors[:3])


def yards(a, profile):
    k, n = part(a)
    out, ok = {}, True
    ctx, page, errors = probe(a, profile)
    for arrived in (False, True):      # 16 yards in two states: 32 rows
        r = page.evaluate(roads.YARDS, [[y for y in range(16) if (y * 2 + arrived) % n == k], arrived])
        if not r:
            continue
        ok = ok and all(not v['wrong'] and not v['across'] and v['seen'] >= 0.9 * v['points'] for v in r.values())
        out['just arrived' if arrived else 'settled'] = r
    ctx.close()
    return ok and bool(out) and not errors, dict(profile=profile, part=a.part, yards=out, errors=errors[:3])


# Every box of the places higher than 1.2 m, from two sides: 7 m away, straight at it, on foot at a run and in the car.
WALLS = """async ([part, parts]) => {
    const {INPUT, PLAYER, physicsWorld, CANNON} = __VH, w = __VH.world2, P = PLAYER.body.position, b = H.b.position, out = {foot: 0, car: 0, camera: 0, skipped: 0, entered: [], fell: [], cameraIn: []}; await C.view([-300, C.floor(-300, -1512) + 3, -1512, -280, C.floor(-280, -1512) + 2, -1512]); const F = w.desert.places.plan.solids, n = F.length / 7;
    const inn = (i, x, y, z) => { const k = i * 7, c = Math.cos(F[k + 4]), s = Math.sin(F[k + 4]), u = x - F[k], v = z - F[k + 1]; return y > F[k + 6] || y < F[k + 5] ? -9 : Math.min(F[k + 2] - Math.abs(u * c - v * s), F[k + 3] - Math.abs(u * s + v * c)); }, deepest = (x, y, z) => { let d = -9; for (let i = 0; i < n; i++) if (Math.abs(F[i * 7] - x) < 40 && Math.abs(F[i * 7 + 1] - z) < 40) d = Math.max(d, inn(i, x, y, z)); return d; };
    // How near the fixed boxes of the rest of the world are (a cliff behind a board): nothing starts in them.
    const others = (x, y, z) => { let d = 99; const v = new CANNON.Vec3(), q = new CANNON.Quaternion(); for (const o of physicsWorld.bodies) { if (o.mass) continue; const e = o.shapes[0]?.halfExtents; if (!e || o.shapes.length > 1 || Math.abs(o.position.x - x) > 60 || Math.abs(o.position.z - z) > 60) continue; v.set(x - o.position.x, y - o.position.y, z - o.position.z); o.quaternion.inverse(q); q.vmult(v, v); d = Math.min(d, Math.hypot(Math.max(0, Math.abs(v.x) - e.x), Math.max(0, Math.abs(v.y) - e.y), Math.max(0, Math.abs(v.z) - e.z))); } return d; };
    const jobs = []; for (let i = 0; i < n; i++) { const k = i * 7, h = F[k + 6] - F[k + 5]; if (h < 1.2 || F[k + 6] < C.floor(F[k], F[k + 1]) + 1.2 || F[k + 5] > C.floor(F[k], F[k + 1]) + 0.6) continue; for (const s of [1, -1]) { const side = F[k + 2] > F[k + 3], a = F[k + 4], o = (side ? F[k + 3] : F[k + 2]) + 7, nx = side ? Math.sin(a) : Math.cos(a), nz = side ? Math.cos(a) : -Math.sin(a), x = F[k] + nx * o * s, z = F[k + 1] + nz * o * s; if (deepest(x, C.floor(x, z) + 1, z) > -1.6) continue; jobs.push([i, x, z, Math.atan2(-nx * s, -nz * s) + 0.12 * ((i % 3) - 1)]); } }
    for (let j = part; j < jobs.length; j += parts) {
        const [i, x, z, yaw] = jobs[j], y = C.floor(x, z); w.prime(x, z); C.set([x, y + 2, z, F[i * 7], y + 1, F[i * 7 + 1]]); for (let k = 0; k < 600 && (k < 12 || !w.desert.settled); k++) { w.update(x, z, 1 / 60); if (k % 5 === 0) S.draw(); await C.wait(3); }
        for (const kind of ['foot', 'car']) { C.still(); if (kind === 'car' && deepest(x, y + 1, z) > -2.7 || others(x, y + 1, z) < (kind === 'car' ? 2.7 : 0.4)) { out.skipped++; continue; } if (kind === 'foot') { C.foot(x, z, yaw, y); out.foot++; } else { C.car(x, z, yaw, 15, y); out.car++; } let deep = -9, low = 0; const p = kind === 'foot' ? P : b;
            for (let k = 0; k < (kind === 'foot' ? 130 : 60); k++) { if (kind === 'foot') { INPUT.joyY = -1; INPUT.shift = true; } else INPUT.forward = true; C.still(); H.step(); deep = Math.max(deep, deepest(p.x, p.y + 0.2, p.z)); low = Math.max(low, C.floor(p.x, p.z, p.y) - p.y); }
            C.stop(); INPUT.shift = false; const name = [i, C.r(F[i * 7]), C.r(F[i * 7 + 1])]; if (deep > 0.12) out.entered.push([kind, ...name, C.r(deep)]); if (low > 0.4) out.fell.push([kind, ...name, C.r(low)]);
            if (kind === 'foot') { const e = {x: p.x + Math.sin(yaw) * 5, y: p.y + 1.4, z: p.z + Math.cos(yaw) * 5}; w.desert.clampCamera(e, p.x, p.y + 1.55, p.z); out.camera++; const d = Math.min(deepest(e.x, e.y - 0.15, e.z), deepest(e.x, e.y + 0.15, e.z));      // skimming the top or the underside of a box is not in it
                if (d > 0.4) out.cameraIn.push([...name, C.r(d)]); }
        } if (j % 8 < parts) await C.wait(0);
    } return {...out, jobs: jobs.length, overflow: w.desert.places.stats.overflow, dropped: w.desert.stats.dropped};
}"""


def walls(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(WALLS, list(part(a)))
    ctx.close()
    return r['foot'] > 0 and not r['entered'] and not r['fell'] and not r['cameraIn'] and not r['overflow'] and not r['dropped'] and not errors, dict(part=a.part, **r, errors=errors[:3])


PEOPLE = """async ([name, x, z, u, v, hour]) => {
    const w = __VH.world2, P = w.people, e = [x, C.floor(x, z) + 2.2, z, u, C.floor(u, v) + 1.4, v]; C.hour(hour); await C.view(e, 60000); const step = async (n, dt = 1 / 15, each) => { for (let k = 0; k < n; k++) { w.update(x, z, dt); C.set(e); if (k % 6 === 0) { await C.wait(2); } if (k % 24 === 0) S.draw(); each?.(k); } };
    const t0 = performance.now(); while (performance.now() - t0 < (name === 'open road' ? 9000 : 60000) && !(P.city?.id === 'desert' && P.city.state === 'ready')) await step(8); await step(60);
    const pl = w.desert.places, F = pl.plan.solids, f = pl.kit.fleet, out = {name, state: P.city?.state, city: P.city?.id, inAWall: 0, where: [], modes: {}, jump: 0, closest: 99, hitPeople: 0, crossed0: P.crowd?.stats.crossed}; let last = f.cars.map(c => [c.x, c.z]);
    await step(450, 1 / 15, k => {
        f.cars.forEach((c, i) => { out.jump = Math.max(out.jump, Math.hypot(c.x - last[i][0], c.z - last[i][1])); last[i] = [c.x, c.z]; for (const d of f.cars) if (d !== c && c.a === d.a) out.closest = Math.min(out.closest, Math.hypot(c.x - d.x, c.z - d.z)); });
        if (!P.crowd) return; for (const p of P.crowd.people) for (const c of f.cars) { const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)) < 2.3 && Math.abs(dx * Math.cos(c.ry) - dz * Math.sin(c.ry)) < 0.9 && c.v > 1) out.hitPeople++; }
        if (k % 15) return; for (const p of P.crowd.people) { out.modes[p.mode] = (out.modes[p.mode] || 0) + 1; if (p.mode === 'sit') continue; for (let i = 0; i < F.length; i += 7) { const a = p.x - F[i], b = p.z - F[i + 1]; if (Math.abs(a) > 30 || Math.abs(b) > 30) continue; const c = Math.cos(F[i + 4]), s = Math.sin(F[i + 4]); if (Math.abs(a * c - b * s) < F[i + 2] - 0.05 && Math.abs(a * s + b * c) < F[i + 3] - 0.05 && F[i + 6] > p.y + 0.5 && F[i + 5] < p.y + 1.4) { out.inAWall++; if (out.where.length < 5) out.where.push([C.r(p.x), C.r(p.z), p.mode]); } } } });
    out.people = P.crowd?.people.length || 0; out.crossed = P.crowd ? P.crowd.stats.crossed - out.crossed0 : 0; delete out.crossed0; out.jump = C.r(out.jump); out.closest = C.r(out.closest);
    // The player stands in the way of a car: does it stop?
    const c = f.cars.find(c => c.a === f.routes[0].a && c.v > 6); if (c) { const i = (Math.floor(c.s / 2) + 18) % c.n, X = c.a[i * 4], Z = c.a[i * 4 + 2]; const Y = C.floor(X, Z); __VH.PLAYER.body.position.set(X, Y + 1, Z); __VH.STATE.mode = 'FOOT'; let near = 99; for (let k = 0; k < 160; k++) { __VH.PLAYER.body.position.set(X, Y + 1, Z); C.set([X, Y + 2, Z, X + 5, Y + 1, Z]); w.update(X, Z, 1 / 20); if (k % 6 === 0) await C.wait(1); near = Math.min(near, Math.hypot(c.x - X, c.z - Z)); } out.stoppedMetresBefore = C.r(near); out.speedThen = C.r(c.v); } return out;
}"""


def people(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    rows = [page.evaluate(PEOPLE, v) for v in (['town', -396, -1502, -440, -1500, 14], ['motel at dusk', -165, -1516, -130, -1533, 19.5], ['open road', -560, -1020, -500, -1016, 14])[part(a)[0]::part(a)[1]]]
    ctx.close()
    ok = all(not r['inAWall'] and r['jump'] < 2.2 and r['closest'] > 4.8 and r['hitPeople'] == 0 and r.get('stoppedMetresBefore', 9) > 2.2 for r in rows)
    ok = ok and all(r['people'] >= (10 if profile == 'PHONE_LOW' else 20) for r in rows if r['name'] != 'open road') and all(r['people'] < 12 for r in rows if r['name'] == 'open road')
    return ok and not errors, dict(rows=rows, errors=errors[:3])


TRAVEL = """async () => {
    for (let k = 0; k < 400 && !document.querySelector('.m2 .pin'); k++) await C.wait(50); const w = __VH.world2, pin = document.querySelector('.m2 .pin[data-key=dust]'), out = {pins: document.querySelectorAll('.m2 .pin').length, pin: !!pin, places: w.desertPlaces}; if (!pin) return out;
    pin.click(); await C.wait(100); const go = [...document.querySelectorAll('.m2 button')].find(b => /^(傳送|Travel)$/.test(b.textContent.trim())); out.button = go?.textContent; out.name = document.querySelector('.m2')?.innerText.match(/[^\\n]*(塵溪鎮|Dust Creek)[^\\n]*/)?.[0]; go.click(); await C.wait(300);
    const P = __VH.PLAYER.body.position, at = [P.x, P.z]; out.at = at.map(C.r); for (let k = 0; k < 900 && !(w.desert?.settled && k > 40); k++) { w.update(...at, 1 / 60); if (k % 6 === 0) S.draw(); await C.wait(5); }
    out.loaded = [C.r(P.x), C.r(P.z)]; __VH.STATE.mode = 'FOOT'; C.stop(); C.still(); for (let k = 0; k < 120; k++) H.step(); out.mode = __VH.STATE.mode; out.stands = [C.r(P.x), C.r(P.y - C.floor(P.x, P.z)), C.r(P.z)]; const h = C.P.yardAt(P.x, P.z); out.pavement = h.e < 0 && C.P.slabAt(h.y, h.q, h.u); out.free = 9; for (const b of w.desert.places.plan.solids.length ? w.desert.kit.walls : []) { const c = Math.cos(b[4]), s = Math.sin(b[4]), x = P.x - b[0], z = P.z - b[1]; if (b[6] > P.y - 0.5) out.free = Math.min(out.free, Math.max(Math.abs(x * c - z * s) - b[2], Math.abs(x * s + z * c) - b[3])); } out.free = C.r(out.free); return out;
}"""


def travel(a, profile):
    ctx, page, errors, _ = session(a, profile, query=FLAG + '&map2=1')
    r = page.evaluate(TRAVEL)
    ctx.close()
    ctx, page, more, _ = session(a, profile, query='?palace=0&map2=1')
    without = page.evaluate(TRAVEL)
    ctx.close()
    ok = r['pin'] and r['pavement'] and r['free'] > 1 and abs(r['stands'][1]) < 1.6 and not without['pin'] and without['pins'] == r['pins'] - 1
    return ok and not errors and not more, {**r, 'without': without, 'errors': (errors + more)[:3]}


def shots(a, profile):
    w, h = map(int, a.size.split('x'))
    ctx, page, errors, _ = session(a, profile, viewport=(w, h))
    Path(a.out).mkdir(parents=True, exist_ok=True)
    page.evaluate('() => { S.scan = false; }')
    for hour in [float(x) for x in a.hours.split(',')]:
        for name in eyes(a):
            page.evaluate('h => C.hour(h)', hour)
            page.evaluate("""async v => { const c = __VH.camera; c.fov = v[7] || 60; c.updateProjectionMatrix(); const e = C.eye(v); await C.view(e, 120000); for (let i = 0; i < 40; i++) __VH.world2.update(e[0], e[2], 1 / 30); C.set(e); }""", VIEWS[name])
            data = page.evaluate("() => { S.draw(); S.draw(); return document.getElementById('game-canvas').toDataURL('image/jpeg', 0.92); }")
            (Path(a.out) / f'{name}_{profile}_{hour:g}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
    ctx.close()
    return not errors, dict(out=a.out, views=eyes(a), errors=errors[:3])


GATES = dict(off=off, drive=drive, solid=solid, sand=sand, budget=budget, arrive=arrive, leave=leave, black=black, offline=offline, paved=paved, clear=clear, yards=yards, walls=walls, people=people, travel=travel, shots=shots)
WITH_PLACES = ('yards', 'walls', 'people', 'travel')


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default='')
    p.add_argument('--view', default='')
    p.add_argument('--part', default='0/1')
    p.add_argument('--out', default='/tmp/desert_shots')
    p.add_argument('--size', default='960x540')
    p.add_argument('--hours', default='16')
    p.add_argument('profiles', nargs='*')
    p.add_argument('--places', action='store_true')
    a = p.parse_args()
    if a.places:
        global FLAG
        FLAG = '?places=1&palace=0'
        VIEWS.update(PLACES_VIEWS)
    a.only = a.only or ','.join(k for k in GATES if k != 'shots' and (a.places or k not in WITH_PLACES))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url, ok = f'http://127.0.0.1:{server.server_port}/index.html', True
    with sync_playwright() as pw:
        exe = os.environ.get('CHROMIUM')
        a.browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'])
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                try:
                    good, row = GATES[name](a, profile)
                except Exception as e:      # noqa: BLE001 - a gate that breaks is a failed gate
                    good, row = False, dict(error=str(e)[:900])
                ok = ok and good
                print(('PASS ' if good else 'FAIL ') + name + ' ' + profile + ' ' + json.dumps(row, ensure_ascii=False), flush=True)
        a.browser.close()
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
