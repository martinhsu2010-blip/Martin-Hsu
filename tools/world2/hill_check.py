#!/usr/bin/env python3
"""T-057 stage A browser gates of the autumn mountain (?hill=1). Numbers without a browser: hill_check.mjs.

  off      without hill=1 (and with hill=1 but without a district it joins) no file of js/world2/hill/ is loaded and the scene is that of
           the merge base with main: state, collisions, floors, water, map, travel menu
  drive    the car, with wheel and pedals only, from the street of the cliff town over the summit to the vineyards (--part 0/2) and back
           (1/2): no touch, no step, no gap, never off the paving, never slower than a walk
  castle   the same up the drive of the castle, through its gatehouse and court and out by the east gate, and the other way round
  solid    walls of the castle and of the stations against a runner, a car and the camera, from all sides (--part)
  ride     on foot into a cabin of the cable car, up (--part 0/2) and down (1/2), out and to the road
  rails    a car steered at rails, lookout walls and the parapets of the decks from the road stays on it
  water    the stream and the sea at the foot of the falls; the sound of the falls by distance
  budget   draws, triangles and frame time at the views of hill_views.json against downtown on the same profile (phones: at most 1.25)
  arrive   coming near for the first time and along the whole road (--part) at 30 m/s: longest slice of work, longest update, bodies, overflow
  leave    five visits: nothing is left behind
  black    no black, non-finite or flickering picture, day, dusk and night
  cached   with the service worker as on a phone: the workers of the cliff town and the uptown quarter plan with the mountain as the page does
  offline  one visit online, then a start without network and a visit
  shots    pictures of every view to --out (--size, --hours)
`python3 tools/world2/hill_check.py --only drive --part 0/2 PHONE_MED` from the root of the repository; CHROMIUM names the browser. The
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
import grow_check as gc
import town_black_check as tb
import town_check as tc
from hw2_check import Quiet

VIEWS = json.loads((Path(__file__).parent / 'hill_views.json').read_text())
FLAG = '?hill=1&palace=0'      # the mountain alone; palace_check.py has the halls

HELP = """() => {
    const {world2: w, camera, PLAYER, renderer, STATE, skyAtHour, applySkyParams, physicsWorld, INPUT} = __VH, C = window.C = {}, P = PLAYER.body.position;
    C.r = v => +v.toFixed(2); C.wait = ms => new Promise(r => setTimeout(r, ms));
    C.hour = h => { STATE.timeOfDay = h; applySkyParams(skyAtHour(h)); };
    C.floor = (x, z, y) => w.deckHeightAt(x, z, y) ?? w.heightAt(x, z);
    C.set = v => { P.set(v[0], v[1] - 1.55, v[2]); PLAYER.body.velocity.setZero(); PLAYER.group.visible = false; camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); };
    C.quiet = () => ['cbd', 'resort', 'old', 'uptown', 'hill', 'bay'].every(k => !w[k] || w[k].state === 'idle' || w[k].settled);
    C.view = async (v, limit = 60000) => { const t0 = performance.now(); C.set(v); w.prime(v[0], v[2]); for (let i = 0; i < 40 || !C.quiet(); i++) { if (performance.now() - t0 > limit) throw Error('not settled: ' + ['cbd', 'resort', 'old', 'uptown', 'hill', 'bay'].map(k => k + ' ' + w[k]?.state + ' ' + w[k]?.settled) + ' ' + JSON.stringify({...w.hill?.stats, slices: 0})); w.update(v[0], v[2], 1 / 60); C.set(v); if (i % 12 === 0) S.draw(); await C.wait(4); } C.set(v); w.update(v[0], v[2], 1 / 60); C.set(v); S.draw(); S.draw(); return Math.round(performance.now() - t0); };
    C.count = () => { const i = renderer.info; i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; };
    // Time of a frame: all that is drawn, with the picture read back at the end so that nothing is still under way.
    C.time = n => { const gl = renderer.getContext(), px = new Uint8Array(4), A = [], was = S.scan; S.scan = false; for (let i = 0; i < n; i++) { const t = performance.now(); w.update(P.x, P.z, 1 / 60); S.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); A.push(performance.now() - t); } S.scan = was; return A.sort((a, b) => a - b)[n >> 1]; };
    // The way over the mountain in the right-hand lane: [x, z, level] every metre.
    C.way = async back => {
        const L = await import('/js/world2/hill/land.js'), R = await import('/js/world2/resort/land.js'), {up, loop, down} = L.ROAD, out = [], [a, b] = L.JOINS.map(j => j.q), T = R.HILL.street.p, U = (await import('/js/world2/uptown/map.js')).OPEN.find(o => o[0] === 'hill-gate')[2];
        const line = (r, q0, q1) => { const s = Math.sign(q1 - q0); for (let q = q0; s * (q1 - q) >= 0; q += s) { const p = L.along(r, q); out.push([p.x, p.z]); } };
        for (const p of T) out.push([p[0], p[2]]); line(up, 0, up.len - 5); if (!back) line(loop, a + 6, b - 6); else line(loop, loop.len + a - 6, b + 6); line(down, 5, down.len); for (const p of U) out.push([p[0], p[1]]); if (back) out.reverse();
        // One point a metre, then rounded where roads meet, then moved into the lane.
        const even = P => { const o = [P[0]]; let left = 1; for (let i = 1; i < P.length; i++) { let [x, z] = o.at(-1), [u, v] = P[i], d = Math.hypot(u - x, v - z); while (d >= left) { x += (u - x) / d; z += (v - z) / d; o.push([x, z]); d = Math.hypot(u - x, v - z); } } return o; };
        let E = even(out); for (let n = 0; n < 30; n++) E = E.map((p, i) => i && i < E.length - 1 ? [0, 1].map(k => (E[i - 1][k] + 2 * p[k] + E[i + 1][k]) / 4) : p); E = even(E);
        return E.map((p, i) => { const a = E[Math.max(0, i - 2)], b = E[Math.min(E.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = p[0] - (b[1] - a[1]) / l * 2.2, z = p[1] + (b[0] - a[0]) / l * 2.2; return [x, z]; });
    };
    C.car = (x, z, yaw, v, y) => { H.place(x, z, yaw, v); const b = H.b; b.position.y = y + 0.9; b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); PLAYER.body.position.y = b.position.y + 40; b.aabbNeedsUpdate = true; w.prime(x, z); };
    // From the ring road up the drive, round the bed on the bastion, through the gatehouse, round the fountain, out by the east gate and down to the
    // ring road again: [x, z] every metre, in the middle of the gates.
    C.castleWay = async back => {
        const L = await import('/js/world2/hill/land.js'), Y = await import('/js/world2/hill/summit.js'), {ascent: u, descent: d, loop} = L.ROAD, [a, b] = ['ascent', 'descent'].map(id => L.JOINS.find(j => j.r.id === id).q), out = [], line = (r, q0, q1) => { const s = Math.sign(q1 - q0); for (let q = q0; s * (q1 - q) >= 0; q += s) { const p = L.along(r, q); out.push([p.x, p.z]); } };
        line(loop, a - 40, a - 6); line(u, 6, u.len); for (const p of [[-22, -39.6], [-14, -41.2], [-8.5, -41], [-4, -38.8], [-1.1, -35], [0, -30.5], [0, -18.5], [1.6, -13.4], [6.6, -10], [13, -7], [20, -5], [27, -5]]) out.push([Y.CASTLE.x + p[0], Y.CASTLE.z + p[1]]); line(d, 0, d.len - 6); line(loop, b + 6, b + 40); if (back) out.reverse();
        const even = P => { const o = [P[0]]; let left = 1; for (let i = 1; i < P.length; i++) { let [x, z] = o.at(-1), [u, v] = P[i], d = Math.hypot(u - x, v - z); while (d >= left) { x += (u - x) / d; z += (v - z) / d; o.push([x, z]); d = Math.hypot(u - x, v - z); } } return o; };
        let E = even(out); for (let n = 0; n < 6; n++) E = E.map((p, i) => i && i < E.length - 1 ? [0, 1].map(k => (E[i - 1][k] + 2 * p[k] + E[i + 1][k]) / 4) : p); return even(E);
    };
    C.foot = (x, z, yaw, y, go = true) => { H.foot(x, z, yaw); H.b.position.y += 160; H.b.previousPosition.copy(H.b.position); H.b.aabbNeedsUpdate = true; H.b.sleep(); const b = PLAYER.body; b.position.set(x, y + 1.22, z); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.velocity.setZero(); b.aabbNeedsUpdate = true; PLAYER.resetJump(); INPUT.joyY = go ? -1 : 0; INPUT.shift = go; w.prime(x, z); };
    C.face = (x, z) => { __VH.CAM.yaw = PLAYER.heading = Math.atan2(x - P.x, z - P.z); };
    C.stop = () => { INPUT.forward = INPUT.backward = INPUT.joyActive = false; INPUT.joyX = INPUT.joyY = 0; };
    C.hits = []; H.b.addEventListener('collide', e => { if (e.body.type === 2 || e.body.mass === 0) { const n = e.contact.ni, up = Math.abs(n.y); if (up < 0.6) C.hits.push([C.r(H.b.position.x), C.r(H.b.position.z)]); } });
    C.off = async (x, z) => { const L = C.land ||= await import('/js/world2/hill/land.js'); let e = 1e9; for (const h of L.near(x, z)) if (h.d < 1e8) e = Math.min(e, h.d - L.edgeAt(h.r, h.q, h.o < 0 ? -1 : 1)); return e; };
}"""

DRIVE = """async ([back, castle]) => {
    const {INPUT} = __VH, L = C.land = await import('/js/world2/hill/land.js'), W = castle ? await C.castleWay(back) : await C.way(back), b = H.b, Y = castle ? await import('/js/world2/hill/summit.js') : null, slowest = castle ? 4 : 6, n = W.length, out = {metres: n}, at = i => W[Math.max(0, Math.min(n - 1, i))]; C.hits.length = 0;
    await C.view([W[0][0], C.floor(...W[0]) + 3, W[0][1], ...[W[8][0], C.floor(...W[8]), W[8][1]]]);
    C.car(...W[0], Math.atan2(W[4][0] - W[0][0], W[4][1] - W[0][1]), 6, C.floor(...W[0])); let u = 0, step = 0, stepAt = 0, slow = 99, top = 0, wide = 0, wideAt = 0, air = 0, time = 0, gap = 0; const off = (x, z) => { let e = Y && Y.outside(x, z) < 1 ? 0 : 1e9; for (const h of L.near(x, z)) if (h.d < 1e8) e = Math.min(e, h.d - L.edgeAt(h.r, h.q, h.o < 0 ? -1 : 1)); return e; };
    for (let k = 0; k < 60000 && u < n - 6; k++) {
        const v = Math.hypot(b.velocity.x, b.velocity.z), yaw = 2 * Math.atan2(b.quaternion.y, b.quaternion.w); let best = 1e9; for (let i = u; i < Math.min(n, u + 12); i++) { const d = Math.hypot(W[i][0] - b.position.x, W[i][1] - b.position.z); if (d < best) { best = d; u = i; } }
        // How sharp the way turns ahead decides the speed.
        const A = at(u + 6), B = at(u + 16), D = at(u + 26), t1 = Math.atan2(B[0] - A[0], B[1] - A[1]), t2 = Math.atan2(D[0] - B[0], D[1] - B[1]), bend = Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1))) / 10, want = Math.min(15, Math.max(slowest, Math.sqrt(3.2 / Math.max(bend, 1e-3))));
        const l = Math.round(castle ? 3.4 + v * 0.3 : 5 + v * 0.32), p = at(u + l), d = Math.hypot(p[0] - b.position.x, p[1] - b.position.z), t = Math.atan2(p[0] - b.position.x, p[1] - b.position.z) - yaw, a = Math.atan(2.8 * 2 * Math.sin(t) / d); INPUT.joyActive = true; INPUT.joyX = -Math.max(-1, Math.min(1, a / (0.5 * Math.max(0.42, 1 - v / 78)))); INPUT.forward = v < want; INPUT.backward = v > want + 1.5; INPUT.joyY = 0;
        H.step(); time += 1 / 60; if (k % 40 === 0) await C.wait(0); if (k < 90) continue; top = Math.max(top, v); if (v < slow) slow = v; if (best > wide) { wide = best; wideAt = W[u]; }
        const f = C.floor(b.position.x, b.position.z, b.position.y), y = Math.abs(H.tire() - f); if (y > step) { step = y; stepAt = W[u]; } if (y > 0.25) air++; if (L.holds(b.position.x, b.position.z)) gap = Math.max(gap, off(b.position.x, b.position.z));
        if (v < 0.5 && k > 600) break;
    }
    C.stop(); return {...out, reached: u, done: u >= n - 6, seconds: Math.round(time), kmhTop: Math.round(top * 3.6), kmhSlow: Math.round(slow * 3.6), aside: C.r(wide), asideAt: wideAt, wheelFromFloor: C.r(step), at: stepAt, framesOver25cm: air, metresOffPaving: C.r(Math.max(0, gap)), touches: C.hits.length, where: C.hits.slice(0, 4)};
}"""

# Round the castle and the stations, from outside and from within: against every wall at two slants, on foot and by car.
SOLID = """async ([part, parts]) => {
    const {INPUT, PLAYER, camera} = __VH, P = PLAYER.body.position, b = H.b.position, V = await import('/js/world2/hill/walls.js'), Y = await import('/js/world2/hill/summit.js'), L = await import('/js/world2/hill/land.js'), W = V.walls(), out = {walls: W.length, foot: 0, car: 0, camera: 0, entered: [], cameraIn: []}; await C.view([-1405, 262, 975, -1397, 262, 1000]);
    const inside = (x, y, z, m) => W.findIndex(w => { const dx = x - w[0], dz = z - w[1], c = Math.cos(w[4]), s = Math.sin(w[4]); return y > w[5] && y < w[6] && Math.abs(dx * c - dz * s) < w[2] - m && Math.abs(dx * s + dz * c) < w[3] - m; }), floor = (x, z, y) => L.floorAt(x, z, y) ?? L.groundAt(x, z);
    for (let i = part; i < W.length; i += parts) { const w = W[i], c = Math.cos(w[4]), s = Math.sin(w[4]);
        for (const [n, half, side] of [[0, w[3], 1], [0, w[3], -1], [1, w[2], 1], [1, w[2], -1]]) { const nx = (n ? c : s) * side, nz = (n ? -s : c) * side; if (half < 0.1) continue;
            const from = o => { const x = w[0] + nx * (half + o), z = w[1] + nz * (half + o), y = floor(x, z, (w[5] + w[6]) / 2); return y < w[6] - 0.7 && y > w[5] - 0.3 && [0.3, 1, 1.8].every(h => [0, 0.45, -0.45].every(e => inside(x + nz * e, y + h, z - nx * e, 0) < 0 && inside(x - nx * (o / 2) + nz * e, y + h, z - nz * (o / 2) - nx * e, 0) < 0)) ? [x, z, y] : null; }, a = from(1.6), d = i % 3 === 0 && from(5.5), yaw = Math.atan2(-nx, -nz);
            if (a) { C.foot(a[0], a[1], yaw + 0.3, a[2]); out.foot++; for (let q = 0; q < 55; q++) { H.step(); const k = inside(P.x, P.y - 0.2, P.z, 0.12); if (k >= 0) { out.entered.push([i, k, 'foot', C.r(P.x), C.r(P.y), C.r(P.z)]); break; } }
                // The camera behind someone who stands with his back to it.
                const p = {x: a[0] - nx * 5, y: a[2] + 2.6, z: a[1] - nz * 5}; __VH.world2.hill.clampCamera(p, a[0], a[2] + 1.55 + 1.22, a[1]); out.camera++; const k = inside(p.x, p.y, p.z, 0.02); if (k >= 0) out.cameraIn.push([i, k, C.r(p.x), C.r(p.y), C.r(p.z)]); }
            if (d) { C.car(d[0], d[1], yaw + 0.25, 14, d[2]); out.car++; for (let q = 0; q < 50; q++) { INPUT.forward = true; H.step(); const k = inside(b.x, b.y, b.z, 0.2); if (k >= 0) { out.entered.push([i, k, 'car', C.r(b.x), C.r(b.y), C.r(b.z)]); break; } } C.stop(); }
        } if (i % 24 < parts) await C.wait(0); }
    return out;
}"""

# On foot from the lay-by to the platform, into the first cabin that stands there with open doors, up (or down), out again and to the road.
RIDE = """async down => {
    const {INPUT, PLAYER} = __VH, w = __VH.world2, P = PLAYER.body.position, R = await import('/js/world2/hill/ride.js'), Y = await import('/js/world2/hill/summit.js'), L = await import('/js/world2/hill/land.js'), ride = w.hill.ride, out = {}, far = down ? 1 : 0, wait = R.waiting(far), other = R.waiting(1 - far), stop = f => f ? Y.onCable(Y.CABLE.len - Y.CABLE.stop, Y.CABLE.side) : Y.onCable(Y.CABLE.stop, -Y.CABLE.side), start = down ? [-1412, 943] : [-1308, 424], end = down ? [-1308, 424] : [-1412, 943];
    await C.view([start[0], C.floor(...start) + 3, start[1], wait[0], C.floor(...start) + 2, wait[1]]);
    const walk = async (to, near, limit) => { for (let k = 0; k < limit; k++) { C.face(...to); INPUT.joyY = -1; H.step(); if (k % 60 === 0) await C.wait(0); if (Math.hypot(P.x - to[0], P.z - to[1]) < near) { INPUT.joyY = 0; return true; } } INPUT.joyY = 0; return false; }, stand = () => { INPUT.joyY = 0; H.step(); };
    C.foot(...start, 0, C.floor(...start)); out.toPlatform = await walk(wait, 0.6, 1500); INPUT.shift = false; let t = 0; const open = f => { for (let i = 0; i < R.CABINS; i++) if (ride.at[i] === f && ride.now[i * R.POSE + 5] > 0.9) return true; return false; };
    // It has just come in: there is time to get in.
    for (; t < 3000 && open(far); t++) stand(); for (; t < 6000 && !open(far); t++) stand(); out.waited = Math.round(t / 60); out.boarded = await walk(stop(far), 0.35, 240) && ride.inside >= 0; if (!out.boarded) return {...out, at: [C.r(P.x), C.r(P.y), C.r(P.z)], inside: ride.inside}; const cabin = ride.inside; INPUT.joyY = 0; for (; t < 9999 && ride.now[cabin * R.POSE + 5] > 0; t++) stand();
    // Under way: he runs against the walls, jumps, and stays inside.
    let step = 0, rise = 0, high = -1e9, low = 1e9, n = 0, sunk = 0, clear = 99, eye = 0, lx = P.x, ly = P.y, lz = P.z; for (; n < 12000; n++) { const riding = ride.inside === cabin; if (!riding) break; __VH.CAM.yaw = n / 40; INPUT.joyY = n % 200 < 80 ? -1 : 0; INPUT.shift = true; INPUT.space = n % 500 === 300; H.step(); if (n % 60 === 0) await C.wait(0); step = Math.max(step, Math.hypot(P.x - lx, P.z - lz)); rise = Math.max(rise, Math.abs(P.y - ly)); lx = P.x; ly = P.y; lz = P.z; high = Math.max(high, P.y - 1.22); low = Math.min(low, P.y - 1.22); const k = cabin * R.POSE; { /* the game asks right after its own update of the cabins; here he has taken one more step */ const e = {x: P.x + 4, y: P.y + 3, z: P.z}, Q = ride.poses; w.hill.clampCamera(e, P.x, P.y + 1.55, P.z); const a = e.x - Q[k], b = e.z - Q[k + 2], h = e.y - Q[k + 1]; if (!(Math.abs(a * Q[k + 3] + b * Q[k + 4]) < R.BOX.long - 0.15 && Math.abs(-a * Q[k + 4] + b * Q[k + 3]) < R.BOX.wide - 0.15 && h > 1.4 && h < 2.2)) eye++; } sunk = Math.max(sunk, ride.now[k + 1] + 1.22 - P.y); clear = Math.min(clear, ride.now[k + 1] - L.groundAt(P.x, P.z)); if (ride.at[cabin] === 1 - far && ride.now[k + 5] > 0.9) break; }
    INPUT.space = false; INPUT.shift = false; Object.assign(out, {seconds: Math.round(n / 60), from: C.r(down ? high : low), to: C.r(down ? low : high), longestStep: C.r(step), highestStep: C.r(rise), sunkInFloor: C.r(sunk), cameraOutside: eye, stayedIn: ride.inside === cabin}); out.left = await walk(other, 0.5, 400) && ride.inside < 0; INPUT.shift = true; out.toRoad = await walk(end, 1.2, 1500); out.floor = C.r(P.y - 1.22 - C.floor(P.x, P.z, P.y)); return out;
}"""

RAILS = """async () => {
    const {INPUT} = __VH, L = C.land = await import('/js/world2/hill/land.js'), P = await import('/js/world2/hill/plan.js'), out = {tries: 0, through: []}, b = H.b, F = P.furniture(), jobs = [];
    for (const l of F.rails) for (let q = l.a + 14; q < l.b - 8; q += 130) jobs.push([l.r, q, l.side, 'rail']); for (const l of L.LOOKOUTS) for (const s of [-12, 0, 12]) jobs.push([l.r, l.q + s, l.side, 'wall']); for (const s of L.SPANS) for (const side of [-1, 1]) jobs.push([s.r, (s.a + s.b) / 2, side, s.kind]);
    for (const [r, q, side, kind] of jobs) { const p = L.along(r, q), yaw = Math.atan2(p.tx + p.nx * side * 1.2, p.tz + p.nz * side * 1.2), x = p.x - p.tx * 4, z = p.z - p.tz * 4; C.set([x, p.y + 4, z, p.x, p.y, p.z]); const y = L.floorAt(x, z, p.y + 1); __VH.world2.prime(x, z); for (let i = 0; i < 400 && !(C.quiet() && i > 3); i++) { __VH.world2.update(x, z, 1 / 60); await C.wait(3); }
        C.car(x, z, yaw, 13, y); out.tries++; let low = 0, far = -99; for (let k = 0; k < 110; k++) { INPUT.forward = true; H.step(); const h = L.near(b.position.x, b.position.z).find(h => h.r === r); if (h && h.d < 60) far = Math.max(far, h.d - L.edgeAt(r, h.q, h.o < 0 ? -1 : 1)); low = Math.max(low, (h ? L.heightOn(r, h.q) : p.y) - b.position.y); } C.stop(); if (low > 1.5 || far > 3.2) out.through.push([kind, r.id, Math.round(q), side, C.r(far), C.r(low)]); await C.wait(0); }
    return out;
}"""

WATER = """async () => {
    const w = __VH.world2, L = await import('/js/world2/hill/land.js'), W = await import('/js/world2/hill/water.js'), K = W.build(), o = {level: 0, depth: 0, flow: [0, 0], kind: ''}, rows = {}; await C.view([-1348, 250, 1160, -1337, 240, 1119]);
    const at = (x, z) => { const r = w.waterAt(x, z, o); return r ? [C.r(r.level), C.r(r.depth), r.kind] : null; }, [m, n] = [L.flow[20], L.flow[L.flow.length - 6]]; rows.stream = [at(...m), at(...n)]; rows.foot = at(L.FALL.x + L.FALL.tx * 50, L.FALL.z + L.FALL.tz * 50); rows.beside = at(m[0] + 9, m[1]);
    rows.loudness = [[-1348, 232, 1165], [-1350, 6, 1240], [-1345, 246, 1119], [-1300, 246, 950], [-1000, 90, 600], [-300, 5, 0]].map(p => C.r(W.loudness(...p, K.foot, K.lip))); const t0 = performance.now(), f = () => { S.scan = false; S.draw(); const c = document.getElementById('game-canvas'), g = document.createElement('canvas').getContext('2d', {willReadFrequently: true}); g.canvas.width = 160; g.canvas.height = 90; g.drawImage(c, 0, 0, 160, 90); S.scan = true; return g.getImageData(0, 0, 160, 90).data; };
    const v = [-1346, 60, 1275, -1351, 105, 1190]; await C.view(v); const a = f(); for (let i = 0; i < 20; i++) w.update(v[0], v[2], 1 / 60); C.set(v); const b = f(); let moved = 0; for (let y = 10; y < 70; y++) for (let x = 60; x < 100; x++) { const k = (y * 160 + x) * 4; if (Math.abs(a[k] - b[k]) > 12) moved++; } rows.pixelsMovedIn20Frames = moved; void t0; return rows;
}"""

ARRIVE = """async ([part, parts]) => {
    const w = __VH.world2, W = await C.way(false); C.set([1500, 60, -900, 1400, 40, -900]); w.prime(1500, -900); for (let i = 0; i < 3000 && w.hill.state !== 'idle'; i++) { w.update(1500, -900, 1 / 60); await C.wait(1); } S.draw();
    // The whole way at 30 m/s, a frame every sixtieth of a second, drawn every tenth: what each frame's own work costs without the drawing.
    let worst = 0, at = null, over = 0, frames = 0; const list = [], h = w.hill; const end = Math.floor((W.length - 9) * (part + 1) / parts); for (let u = Math.floor((W.length - 9) * part / parts); u < end; u += 0.5) { const p = W[Math.floor(u)], q = W[Math.floor(u) + 8], y = C.floor(p[0], p[1]); C.set([p[0], y + 2.2, p[1], q[0], y + 1.5, q[1]]); const t = performance.now(); w.update(p[0], p[1], 1 / 60); const d = performance.now() - t; list.push(d); frames++; if (d > 50) over++; if (d > worst) { worst = d; at = [Math.round(u), h.stats.maxStep]; } if (frames % 60 === 0) S.draw(); await C.wait(frames % 4 ? 0 : 1); }
    list.sort((a, b) => a - b); const s = h.stats; return {frames, longestUpdateMs: C.r(worst), at, over50ms: over, p99: C.r(list[Math.floor(frames * 0.99)]), hill: {longestSliceMs: C.r(s.maxSliceMs), slice: s.maxStep, loadMs: Math.round(s.loadMs), worker: s.worker, bodies: s.peak, dropped: s.dropped, overflow: s.overflow, vertices: s.peakVertices}};
}"""

LEAVE = """async () => {
    const w = __VH.world2, i = __VH.renderer.info.memory, rows = []; for (let k = 0; k < 5; k++) { await C.view([-1240, 201, 747, -1279, 203, 753]); const inside = [i.geometries, i.textures, __VH.physicsWorld.bodies.length]; C.set([1500, 60, -900, 1400, 40, -900]); w.prime(1500, -900); for (let n = 0; n < 3000 && ['hill', 'resort', 'old', 'uptown', 'cbd'].some(k => w[k] && w[k].state !== 'idle'); n++) { w.update(1500, -900, 1 / 60); await C.wait(1); } S.draw(); rows.push([w.hill.state, ...inside, i.geometries, i.textures, __VH.physicsWorld.bodies.length]); } return rows;
}"""


def session(a, profile, query=FLAG, viewport=(480, 222), serve=None):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query, viewport=viewport, serve=serve)
    bc.preset(page, profile)
    page.evaluate(tb.SETUP)
    page.evaluate(HELP)
    return ctx, page, errors, cdp


def part(a):
    return tuple(map(int, a.part.split('/')))


def eyes(a):
    names = a.view.split(',') if a.view else list(VIEWS)
    k, n = part(a)
    return names[k::n]


# ---- off
STATE = gc.STATE.replace('near = [-1200, -500, -760, 330]', 'near = [-1620, -724, 324, 1412]').replace("['here', -960, -220, 2]", "['here', -1170, 860, 1.7]").replace('[[-960, -280], [-720, -160], [-1100, 60], [-780, 240], [96, 24]]', '[[-1240, 747], [-1330, 330], [-900, 1118], [-1350, 1240], [96, 24]]')
assert '-1620, -724' in STATE and "'here', -1170" in STATE and '[-1240, 747]' in STATE


# The bridges of far towns arrive some time after the start: compared once all are there.
LOADED = '''async () => { const {world2: w} = __VH; await w.ready; await w.townsReady(); let last = null, same = 0; for (let i = 0; i < 80 && same < 6; i++) { let s = 0; for (let x = -3000; x <= 3000; x += 40) for (let z = -3000; z <= 3000; z += 40) s += w.deckHeightAt(x, z, w.heightAt(x, z)) ?? 0; same = s === last ? same + 1 : 0; last = s; await new Promise(r => setTimeout(r, 500)); } }'''


# Without the city and the towns there is no plan of streets to compare: floors, the water and where one can go.
BARE = '''() => { const {world2: w, scene, physicsWorld} = __VH, o = {level: 0, depth: 0, flow: [0, 0], kind: ''}; let s = 0, d = 0; for (let x = -3000; x <= 3000; x += 30) for (let z = -3000; z <= 3000; z += 30) { s += w.heightAt(x, z) + (w.deckHeightAt(x, z, 1e3) ?? 0); const r = w.waterAt(x, z, o); if (r) d += r.depth; } return {heights: s, water: d, teleports: w.PLACES.teleports.map(t => t.id).join(), objects: scene.children.length, bodies: physicsWorld.bodies.length, hill: !!w.hill}; }'''


def off(a, profile):
    pairs = [('plain', '?hill=0&highway=0&palace=0'), ('noGrow', '?grow=0&hill=1&highway=0&palace=0'), ('bare', '?world=2&hill=1&highway=0&palace=0'), ('noUptown', '?uptown=0&hill=1&highway=0&palace=0')]
    k, n = part(a)
    pairs, rows, files = pairs[k::n], {}, {}
    for name, query in pairs:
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
                page.evaluate(LOADED)
                rows[name, side] = dict(**page.evaluate(STATE if name != 'bare' else BARE), files=len(set(seen)), errors=errors[:2])
                ctx.close()
            finally:
                a.browser.new_context = new
            files[name + ' ' + side] = sum('/hill/' in u for u in seen)
    different = [(n, k, rows[n, 'head'][k], rows[n, 'main'][k]) for n, _ in pairs for k in rows[n, 'main'] if rows[n, 'head'][k] != rows[n, 'main'][k]]
    return not different and not any(files.values()), dict(part=a.part, different=[d[:2] for d in different], sample=different[:3], hillFilesLoaded=files, values=len(rows[pairs[0][0], 'main']))


def drive(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    k, n = part(a)
    rows = {('back' if d else 'there'): page.evaluate(DRIVE, [bool(d), False]) for d in (0, 1) if d % n == k}
    ctx.close()
    ok = all(r['done'] and not r['touches'] and r['wheelFromFloor'] <= 0.3 and r['metresOffPaving'] < 1 and r['kmhSlow'] >= 7 for r in rows.values())
    return bool(rows) and ok and not errors, dict(**rows, errors=errors[:3])


def castle(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    rows = {('down' if d else 'up'): page.evaluate(DRIVE, [bool(d), True]) for d in (0, 1)}
    ctx.close()
    ok = all(r['done'] and not r['touches'] and r['wheelFromFloor'] <= 0.3 and r['metresOffPaving'] < 1 and r['kmhSlow'] >= 7 for r in rows.values())
    return ok and not errors, dict(**rows, errors=errors[:3])


def solid(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(SOLID, list(part(a)))
    ctx.close()
    return r['foot'] * part(a)[1] > 200 and r['car'] * part(a)[1] > 20 and not r['entered'] and not r['cameraIn'] and not errors, dict(part=a.part, **r, errors=errors[:3])


def ride(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    k, n = part(a)
    rows = {('down' if d else 'up'): page.evaluate(RIDE, bool(d)) for d in (0, 1) if d % n == k}
    ctx.close()
    ok = all(r['toPlatform'] and r['boarded'] and r['stayedIn'] and r['left'] and r['toRoad'] and abs(r['to'] - r['from']) > 180 and r['longestStep'] < 0.4 and r['sunkInFloor'] < 0.05 and not r['cameraOutside'] for r in rows.values()) if rows and all(r['boarded'] for r in rows.values()) else False
    return ok and not errors, dict(**rows, errors=errors[:3])


def rails(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(RAILS)
    ctx.close()
    return r['tries'] > 30 and not r['through'] and not errors, dict(**r, errors=errors[:3])


def water(a, profile):
    ctx, page, errors, _ = session(a, profile)
    r = page.evaluate(WATER)
    ctx.close()
    loud = r['loudness']
    ok = all(s and s[2] == 'river' and 0.2 < s[1] < 1.6 for s in r['stream']) and r['foot'] and r['beside'] is None and loud[0] > 0.3 and loud[1] > 0.3 and loud[4] < 0.05 and loud[5] == 0 and r['pixelsMovedIn20Frames'] > 60
    return ok and not errors, dict(**r, errors=errors[:3])


DOWNTOWN = {'downtown street': [-240, 1.7, -105, -180, 12, -220], 'downtown roundabout': [-180, 1.7, 330, -180, 14, -220], 'downtown park': [-300, 1.7, -260, -420, 8, -200]}


# Where one drives, walks and stops. The other views are from the air, the sea and the open side of a cliff: they are reported with the time of
# the same picture without the mountain; the limit is for the road and the places along it.
ROADSIDE = ('town_gate', 'road_low', 'lookout_north', 'deck_up', 'lookout_harbour', 'road_mid', 'lookout_cliff', 'road_high', 'summit_loop', 'bridge_road', 'deck_down', 'vineyard_gate',
            'castle_entry', 'castle_gate', 'castle_court', 'castle_door', 'cable_harbour', 'cable_cabin', 'cable_summit', 'cable_terrace')


def budget(a, profile):
    phone = profile.startswith('PHONE')
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390) if phone else (640, 360))
    town = {k: [v[0], None, *v[2:]] for k, v in DOWNTOWN.items()}
    rows, base, outside = [], [], []
    page.evaluate('C.hour(16.8)')
    for name, v in list(town.items()) + [(k, VIEWS[k]) for k in eyes(a)] + list(town.items()):      # downtown before and after: a machine is not equally fast all the time
        if name in town:
            v = town[name] if town[name][1] is not None else page.evaluate('v => [v[0], C.floor(v[0], v[2]) + 1.7, v[2], v[3], C.floor(v[0], v[2]) + v[4], v[5]]', v)
        page.evaluate('v => C.view(v)', v)
        calls, triangles = page.evaluate('() => (C.count(), C.count())')
        ms = page.evaluate('C.time(9)')
        rest = None
        if name not in ROADSIDE and name not in town:
            rest = round(page.evaluate("() => { let g; __VH.scene.traverse(o => { if (o.name === 'W2 hill') g = o; }); g.visible = false; const t = C.time(9); g.visible = true; return t; }"), 1)
        (base if name in town else rows if name in ROADSIDE else outside).append([name, calls, triangles, round(ms, 1), page.evaluate('__VH.world2.hill.stats.triangles')] + ([rest] if rest else []))
    ctx.close()
    worst = max(r[3] for r in base)
    ms = [r[3] for r in rows or base]
    ratio = max(ms) / worst
    return (not phone or ratio <= 1.25) and not errors, dict(profile=profile, part=a.part, columns='view, draw calls, triangles, frame ms (software renderer), triangles of the mountain; outside: ms without the mountain', downtown=base, hill=rows, outside=outside, worstOfDowntownMs=worst, ratio=round(ratio, 2), ratioOfMedians=round(median(ms) / median(r[3] for r in base), 2), errors=errors[:3])


def arrive(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(ARRIVE, list(part(a)))
    ctx.close()
    h = r['hill']
    return h['longestSliceMs'] <= 50 and not h['dropped'] and not h['overflow'] and h['bodies'] <= 200 and not errors, dict(**r, errors=errors[:3])


def leave(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(LEAVE)
    ctx.close()
    return all(q[0] == 'idle' for q in r) and r[1][4:] == r[-1][4:] and not errors, dict(columns='state, then geometries, textures, bodies: inside, after leaving', rows=r, errors=errors[:3])


def black(a, profile):
    ctx, page, errors, _ = session(a, profile)
    k, n = part(a)
    r = page.evaluate(bc.STILLS, [[v[:3] for v in VIEWS.values()], k, n])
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
    page.wait_for_function('() => navigator.serviceWorker.controller && window.__VH?.world2?.hill')
    there = "() => { const w = __VH.world2, t = w.PLACES.teleports.find(t => t.id === 'HILL'); __VH.teleportTo(t.x, t.z, 0); }"
    page.evaluate(there)
    page.wait_for_function("() => __VH.world2.hill.settled")
    want = sorted('./' + str(p) for p in Path('js/world2/hill').glob('*.js'))
    missing = want
    for _ in range(40):
        missing = page.evaluate("async files => { const hit = await Promise.all(files.map(f => caches.match(f, {ignoreSearch: true}))); return files.filter((f, i) => !hit[i]); }", want)
        if not missing:
            break
        page.wait_for_timeout(250)
    ctx.set_offline(True)
    page.goto(a.url + FLAG, wait_until='commit')
    page.wait_for_function('() => window.__VH?.world2?.hill')
    page.evaluate(there)
    page.wait_for_function("() => __VH.world2.hill.settled")
    r = page.evaluate("() => { const h = __VH.world2.hill; return {state: h.state, worker: h.stats.worker, trees: h.stats.trees, triangles: h.stats.triangles}; }")
    ctx.close()
    return not missing and r['state'] == 'ready' and r['trees'] > 1000 and not errors, dict(files=len(want), notCachedAfterOneVisit=missing, offline=r, errors=errors[:3])


# What the workers of the game planned, taken from their answers, against the same plan made on the page, where ?hill=1 is known.
LISTEN = """(() => { const W = Worker, got = window.__plans = {}; window.Worker = class extends W { constructor(url, o) { super(url, o); this.addEventListener('message', ({data}) => { const v = data.value; if (v?.props?.vine) got.uptown = Array.from(v.props.vine.data || v.props.vine.flat()); if (v?.counts?.walls) got.resort = v.counts; }); } }; })()"""
CACHED = """async () => {
    const run = it => { let r; while (!(r = it.next()).done); return r.value.value; }, U = run((await (await import('/js/world2/uptown/build.js')).quarter()).plan({})), R = run((await import('/js/world2/resort/jobs.js')).JOBS.plan({})), {uptown: V, resort} = __plans, own = Array.from(U.props.vine.data || U.props.vine.flat()); let inRoad = 0;
    for (let i = 0; i < V.length; i += 7) if (Math.hypot(V[i] + 910, V[i + 1] - 1119) < 9) inRoad++;
    return {controller: !!navigator.serviceWorker.controller, flag: globalThis.__HILL === true, vines: [V.length / 7, own.length / 7], vinesMoved: V.length === own.length ? own.filter((v, i) => Math.abs(v - V[i]) > 0.01).length : -1, vinesInRoad: inRoad, cliffTown: resort, cliffTownOnPage: R.counts};
}"""


def cached(a, profile):
    device, quality = profile.split('_')
    ctx = a.browser.new_context(viewport=dict(width=320, height=148), user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    page, errors = ctx.new_page(), []
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.add_init_script("localStorage.setItem('vh_settings', JSON.stringify({quality: '%s', qualityDevice: '%s'}))" % (quality, device))
    page.add_init_script(LISTEN)
    for _ in range(2):      # the second visit comes out of the cache from its first file on
        page.goto(a.url + FLAG, wait_until='commit')
        page.wait_for_function('() => navigator.serviceWorker.controller && window.__VH?.world2?.hill')
    for x, z in ((-1315, 392), (-915, 1119)):
        page.evaluate('([x, z]) => { __VH.teleportTo(x, z, 0); __VH.world2.prime(x, z); }', [x, z])
        page.wait_for_function('() => __plans.%s' % ('resort' if x < -1200 else 'uptown'))
    r = page.evaluate(CACHED)
    ctx.close()
    ok = r['controller'] and r['flag'] and r['vines'][0] == r['vines'][1] and r['vinesMoved'] == 0 and r['vinesInRoad'] == 0 and r['cliffTown'] == r['cliffTownOnPage']
    return ok and not errors, dict(**r, errors=errors[:3])


def shots(a, profile):
    w, h = map(int, a.size.split('x'))
    ctx, page, errors, _ = session(a, profile, viewport=(w, h))
    Path(a.out).mkdir(parents=True, exist_ok=True)
    page.evaluate('() => { S.scan = false; }')
    for hour in [float(x) for x in a.hours.split(',')]:
        for name in eyes(a):
            page.evaluate('h => C.hour(h)', hour)
            page.evaluate('v => C.view(v)', VIEWS[name])
            data = page.evaluate("() => { S.draw(); return document.getElementById('game-canvas').toDataURL('image/jpeg', 0.9); }")
            (Path(a.out) / f'{name}_{profile}_{hour:g}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
    ctx.close()
    return not errors, dict(out=a.out, views=eyes(a), errors=errors[:3])


GATES = dict(off=off, drive=drive, castle=castle, solid=solid, ride=ride, rails=rails, water=water, budget=budget, arrive=arrive, leave=leave, black=black, cached=cached, offline=offline, shots=shots)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(k for k in GATES if k != 'shots'))
    p.add_argument('--view', default='')
    p.add_argument('--part', default='0/1')
    p.add_argument('--out', default='/tmp/hill_shots')
    p.add_argument('--size', default='960x540')
    p.add_argument('--hours', default='16.8')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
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
