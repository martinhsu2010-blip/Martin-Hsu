#!/usr/bin/env python3
"""T-057 stage C browser gates of the halls inside the castle (?palace=1). Numbers without a browser: palace_check.mjs.

  walk     on foot, by the stick only, from the ward into every room, up both stairs, up the tower, along the wall and back out of the front door;
           the camera of the game follows: it is never outside of the air of the plan, never jumps
  cost     draw calls, triangles and frame time in every room against downtown; phones: no worse than 1.25 times
  cars     driven at every door: none gets in; the horn is not heard inside
  arrive   from the road into the castle at 30 m/s: what a frame's own work costs, no slice over 50 ms
  leave    five visits: geometries, textures and bodies are given back
  off      without the flag: the numbers of the base commit, no file of the halls is loaded, the front door stays shut
  offline  after one visit every file is in the cache and the halls open without a network; a chest stays open
  shots    pictures of the views of palace_views.json to --out (--hours, --size)
  video    the same walk frame by frame through the loop of the game, as PNGs to --out
`python3 tools/world2/palace_check.py --only walk PHONE_MED` from the root of the repository; CHROMIUM names the browser (software renderer)."""
import argparse
import base64
import http.server
import json
import os
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

import hill_check as hc
from hw2_check import Quiet

FLAG = '?hill=1&palace=1'
VIEWS_FILE = Path(__file__).parent / 'palace_views.json'

HELP = """async () => {
    const {world2: w, camera, PLAYER, INPUT, CAM, STATE} = __VH, Q = window.Q = {}, P = PLAYER.body.position, L = Q.plan = await import('/js/world2/hill/palace/plan.js'), {OX, OZ, OY, U, V, T, DOOR} = L, D = Math.PI / 180;
    Q.at = () => [C.r(P.x - OX), C.r(P.y - 1.22 - OY), C.r(P.z - OZ)];
    Q.halls = () => w.hill.halls;
    Q.ready = async () => { await C.view([OX + 10, OY + 4, OZ + 20, OX + 10, OY + 4, OZ + 34]); for (let i = 0; i < 3000 && !Q.halls().stats.ready; i++) { w.update(OX + 10, OZ + 20, 1 / 60); await C.wait(5); } return Q.halls().stats; };
    // And everything of them on the graphics card: before that nothing in here is drawn.
    Q.shown = async () => { await Q.ready(); for (let i = 0; i < 400 && !Q.halls().stats.linked; i++) { S.draw(); await C.wait(1); } if (!Q.halls().stats.linked) throw new Error('the rooms never got to the card'); };
    Q.put = (x, y, z, yaw = 0) => { C.foot(OX + x, OZ + z, yaw, OY + y, false); PLAYER.group.visible = true; w.update(OX + x, OZ + z, 1 / 60); };
    // The camera of the game (updateCameraAndLights and index.js) for a frame that is not drawn.
    Q.eye = () => { const t = [P.x, P.y + 1.55, P.z], a = CAM.yaw, b = CAM.pitch, d = 4.2, p = camera.position; p.set(t[0] - Math.sin(a) * Math.cos(b) * d, t[1] + Math.sin(b) * d, t[2] - Math.cos(a) * Math.cos(b) * d); w.hill.clampCamera(p, ...t); const f = w.deckHeightAt(p.x, p.z, Math.max(p.y, P.y - 1)); if (f !== null && f < P.y + 2.5) p.y = Math.max(p.y, f + 0.5); return [p.x - OX, p.y - OY, p.z - OZ]; };
    const wind = (h, c, r, down) => { const o = []; for (let a = h.from; a < h.to; a += 12) o.push(a); o.push(h.to); if (down) o.reverse(); return o.map(a => [c.x + r * Math.cos(a * D), c.z + r * Math.sin(a * D)]); }, around = (c, a, r) => [c.x + r * Math.cos(a * D), c.z + r * Math.sin(a * D)], stair = (s, down) => { const o = [0.02, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(t => { const p = L.stairAt(t); return [10 + s * p[0], p[1]]; }); return down ? o.reverse() : o; };
    // [name, level at its end, points]: the whole way.
    Q.route = [
        ['front door', 0.9, [[10, 27], [10, 31], [10, 34]]], ['hall', 0.9, [[10, 36.4]]],
        ['banquet', 0.9, [[7, 38.5], [-0.9, 42.5], [-0.9, DOOR], [-6, DOOR], [-11.4, DOOR], [-11.4, 50], [-19.6, 50], [-19.6, 33]]], ['stage', 1.4, [[-15.5, 33], [-15.5, 29]]], ['banquet out', 0.9, [[-15.5, 32.8], [-11.4, 33], [-11.4, DOOR], [-6, DOOR], [-0.9, DOOR], [-0.9, 42.5]]],
        ['throne', 0.9, [[1, 38], [19, 38], [20.9, 42.5], [20.9, DOOR], [24.7, DOOR], [28.5, DOOR], [28.5, 55]]], ['dais', 1.8, [[28.5, 58.6]]], ['throne out', 0.9, [[28.5, DOOR], [24.7, DOOR], [20.9, DOOR], [20.9, 42.5], [19, 38]]],
        ['right stair', U, [[13, 37.6], [11.4, 40.2], ...stair(1), [18, 56]]], ['gallery', U, [[21.1, 55.8], [21.1, DOOR], [24.7, DOOR]]], ['window gallery', V, [[24.7, 47], [24.7, 51.6], [27.5, 52], [31, 59], [31, 45]]], ['window gallery out', U, [[27.5, 51.8], [24.7, 51.6], [24.7, 47], [24.7, DOOR], [21.1, DOOR], [21.1, 55.8]]],
        ['gallery west', U, [[10, 58], [-1.1, 55.8], [-1.1, DOOR]]], ['library', V, [[-6, DOOR], [-11.4, DOOR], [-12, 48.8], [-15.5, 48.9], [-12, 48.6], [-12, 33], [-16, 32], [-20, 29.6], [-20, 28.4]]], ['bridge', V, [[-20, 24]]], ['tower', V, [[-20, 19]]],
        ['up to the terrace', T, [...wind(L.UPWARD, L.TOWER, 2.6), around(L.TOWER, 45, 3.2), around(L.TOWER, 45, 7)]], ['round the terrace', T, [[-14.9, 21], [-14.9, 12.9], [-14.9, 21], [-20, 21.5], [-25, 21], [-25.5, 16], [-25.1, 11]]],
        ['down to the ward', 0, [around(L.TOWER, 225, 7), around(L.TOWER, 225, 3.2), ...wind(L.DOWNWARD, L.TOWER, 2.6, true), ...[290, 250, 210, 170, 130, 95].map(q => around(L.TOWER, q, 2.6)), [-20, 19.4], [-20, 24.4]]],
        ['wall walk', 0, [[-24.5, 25], [-27.6, 28.5], [-27.6, 44], [-22.8, 58.2], [-12, 67.8], [8, 72.6], [25.4, 70], [35.3, 62.4], [38.3, 48.4], [36.9, 33.6], [31.5, 33.5]]],
        ['stair turret', 0, [around(L.TURRET, -50, 5), around(L.TURRET, -50, 1.8)]], ['side stair', V, [...wind(L.SIDE, L.TURRET, 1.7), [26.4, 41], [26.4, 44.2]]],
        ['window gallery again', U, [[27.2, 46], [27.2, 51.9], [24.7, 51.8], [24.7, 47], [24.7, DOOR], [21.1, DOOR], [21.1, 55.8], [10, 58], [2, 56]]], ['left stair', 0.9, [...stair(-1, true), [8, 40.7]]], ['out', 0, [[7.6, 38], [10, 36], [10, 31.5], [10, 26]]]
    ];
    // Walks to a point. Every frame is looked at.
    Q.log = null;
    Q.begin = () => Q.log = {frames: 0, camera: 0, cameraIn: [], nearest: 9, jump: 0, jumpAt: null, step: 0, sunk: 0, falls: 0, before: null, fast: 0, fastAt: null};
    Q.watch = async () => { const o = Q.log, e = Q.eye(), b = [P.x - OX, P.y - OY, P.z - OZ], d = Math.hypot(e[0] - b[0], e[1] - b[1] - 0.5, e[2] - b[2]); o.frames++; if (d < o.nearest) { o.nearest = d; o.nearestAt = Q.at(); } if (d < 0.9) o.close = (o.close || 0) + 1; if (w.hill.halls.view.now.on) { o.camera++; if (!L.air(...e, 0.13)) o.cameraIn.push([...e, ...Q.at()]); }
        if (o.before) { const [E, B, F] = o.before, m = Math.hypot(e[0] - E[0] - b[0] + B[0], e[1] - E[1] - b[1] + B[1], e[2] - E[2] - b[2] + B[2]), y = Math.abs(b[1] - B[1]); if (m > 0.5) (o.jumps ||= []).push([C.r(m), ...Q.at(), ...[0, 1, 2].map(i => C.r(E[i] - B[i])), ...[0, 1, 2].map(i => C.r(e[i] - b[i]))]); if (m > o.jump) { o.jump = m; o.jumpAt = [...Q.at(), C.r(d)]; } if (d - F > o.fast) { o.fast = d - F; o.fastAt = Q.at(); } o.step = Math.max(o.step, y); if (__VH.PLAYER._jmp.fallCount > o.count) o.falls++; } o.count = __VH.PLAYER._jmp.fallCount; o.before = [e, b, d]; };
    Q.turn = 0.09;
    Q.go = async (to, near = 0.3, each = Q.watch) => { let still = 0, last = 1e9; for (let k = 0; k < 2400; k++) { const x = OX + to[0], z = OZ + to[1], d = Math.hypot(P.x - x, P.z - z); if (d < near) return true; still = d > last - 0.004 ? still + 1 : 0; last = Math.min(d, last); if (still > 80) return false;
            // The player turns the camera with the way, as fast as a thumb does; the stick points where he goes.
            const yaw = Math.atan2(x - P.x, z - P.z), a = Math.atan2(Math.sin(yaw - CAM.yaw), Math.cos(yaw - CAM.yaw)); CAM.yaw += Math.max(-Q.turn, Math.min(Q.turn, a * 0.12)); const r = CAM.yaw - yaw; INPUT.joyActive = true; const pace = Math.min(1, 0.35 + d / 1.2); INPUT.joyX = Math.sin(r) * pace; INPUT.joyY = -Math.cos(r) * pace; H.step(); await each(); if (k % 90 === 0) await C.wait(0); } return false; };
}"""

WALK = """async ([run, from, to]) => {
    const rows = [], cash0 = __VH.STATE.cash, s = await Q.ready(), R = Q.route.slice(from, to); INPUT = __VH.INPUT; const first = from ? Q.route[from - 1] : null, a = first ? first[2].at(-1) : [10, 25]; Q.put(a[0], first ? first[1] : 0, a[1], 0); __VH.CAM.pitch = 0.21; Q.begin();
    for (const [name, level, points] of R) { INPUT.shift = run; let ok = true, at = null; for (const p of points) if (!await Q.go(p)) { ok = false; at = p; break; } const y = Q.at()[1]; rows.push({name, ok: ok && Math.abs(y - level) < 0.15, level: y, ...(ok ? {} : {at: Q.at(), wanted: at}), place: __VH.world2.districtAt(__VH.PLAYER.body.position.x, __VH.PLAYER.body.position.z)}); if (!ok) break; }
    INPUT.joyX = INPUT.joyY = 0; const o = Q.log; delete o.before; o.jumps = (o.jumps || []).slice(0, 14); for (const k of ['nearest', 'jump', 'step', 'fast']) o[k] = C.r(o[k]); o.inWall = o.cameraIn.length; o.cameraIn = o.cameraIn.filter((_, i) => i % Math.ceil(o.inWall / 6) === 0); return {rows, camera: o, guard: s.guard, chests: s.chests, won: __VH.STATE.cash - cash0, dropped: s.dropped, walls: s.walls, rooms: s.rooms};
}"""


# From places all over the halls: run and jump against whatever is there, in all directions. Nobody may get into a wall, over a railing or below the floor.
SOLID = """async ([k, n, seconds]) => {
    const {CAM, INPUT, PLAYER} = __VH, L = Q.plan, P = PLAYER.body.position, out = {spots: 0, runs: 0, frames: 0, metres: 0, inWall: [], below: [], over: [], stuck: [], camera: [], jumps: 0, rooms: {}}; await Q.ready(); const list = new Float64Array(24), spots = [];
    for (let x = -26; x < 34; x += 1.7) for (let z = 10; z < 64; z += 1.7) { const m = L.levels(x, z, list); for (let i = 0; i < m; i += 2) { const y = list[i]; let under = false; for (let j = 0; j < m; j += 2) under ||= list[j] > y && list[j + 1] <= y; if (under || !L.air(x, y + 1.22, z, 0.45)) continue; const id = L.cellAt(x, y + 1.22, z) || (y > 30 ? 'terrace' : ''); if (!id) continue; if (Q.halls().W.some(w => { const dx = L.OX + x - w[0], dz = L.OZ + z - w[1], c = Math.cos(w[4]), s = Math.sin(w[4]); return w[5] - L.OY < y + 1.6 && w[6] - L.OY > y + 0.3 && Math.abs(dx * c - dz * s) < w[2] + 0.5 && Math.abs(dx * s + dz * c) < w[3] + 0.5; })) continue; spots.push([x, y, z, id]); } }
    const mine = spots.filter((_, i) => i % n === k), t0 = performance.now(); let g = k * 0.37; const order = mine.map((_, i) => mine[(i * 7919) % mine.length]);
    for (let q = 0; performance.now() - t0 < seconds * 1000; q++) { const [x, y, z, id] = order[q % order.length]; if (q < order.length) out.spots++; out.runs++; out.rooms[id] = (out.rooms[id] || 0) + 1; g = (g + 0.618034) % 1; const yaw = g * 2 * Math.PI; Q.put(x, y, z, yaw); CAM.yaw = yaw; INPUT.shift = true; let last = [P.x, P.y, P.z], ground = last, far = 0;
        for (let f = 0; f < 130; f++) { INPUT.joyActive = true; const side = f % 60 < 30 ? 0.35 : -0.35; INPUT.joyX = f > 50 ? side : 0; INPUT.joyY = -1; INPUT.space = f % 45 === 20; if (INPUT.space) out.jumps++; H.step(); const X = P.x - L.OX, Y = P.y - L.OY, Z = P.z - L.OZ, e = Q.eye(); out.frames++; far += Math.hypot(P.x - last[0], P.z - last[2]); const at = [C.r(X), C.r(Y - 1.22), C.r(Z), id, C.r(x), C.r(y), C.r(z), C.r(yaw)];
            if (!L.air(X, Y, Z, 0.1, false)) { out.inWall.push(at); break; } if (!L.air(...e, 0.13)) out.camera.push([...e.map(C.r), ...at]); const fl = L.floorAt(P.x, P.z, P.y); if (fl !== null && P.y - 1.22 < fl - 0.35) { out.below.push(at); break; } if (P.y < ground[1] - 1.4 - 0.9 * Math.hypot(P.x - ground[0], P.z - ground[2])) { out.over.push([...at, 'from', C.r(ground[0] - L.OX), C.r(ground[1] - 1.22 - L.OY), C.r(ground[2] - L.OZ)]); break; } if (fl !== null && P.y - 1.22 < fl + 0.06) ground = [P.x, P.y, P.z]; last = [P.x, P.y, P.z]; }
        out.metres += far; if (far < 0.3) out.stuck.push([C.r(x), C.r(y), C.r(z), id, C.r(yaw)]); if (q % 6 === 0) await C.wait(0); }
    INPUT.joyX = INPUT.joyY = 0; INPUT.space = false; out.all = mine.length; out.guard = Q.halls().stats.guard; out.dropped = Q.halls().stats.dropped; out.metres = Math.round(out.metres); for (const i of ['inWall', 'below', 'over', 'stuck', 'camera']) { out[i + 'Count'] = out[i].length; out[i] = out[i].slice(0, 8); } return out;
}"""


# The same walk through the loop of the game, every so-many-th frame as a picture.
FILM = """async ([from, to, every, hour]) => { await Q.shown(); C.hour(hour); const first = from ? Q.route[from - 1] : null, a = first ? first[2].at(-1) : [10, 25]; Q.put(a[0], first ? first[1] : 0, a[1], 0); __VH.CAM.pitch = 0.21; Q.film = {left: Q.route.slice(from, to).flatMap(r => r[2]), every, n: 0, still: 0, last: 1e9}; }"""
SHOOT = """async count => { const F = Q.film, out = [], {CAM, INPUT, PLAYER} = __VH, P = PLAYER.body.position, cv = __VH.renderer.domElement; INPUT.shift = false;
    while (F.left.length && out.length < count) { const to = F.left[0], x = Q.plan.OX + to[0], z = Q.plan.OZ + to[1], d = Math.hypot(P.x - x, P.z - z); if (d < 0.3) { F.left.shift(); F.last = 1e9; F.still = 0; continue; } F.still = d > F.last - 0.004 ? F.still + 1 : 0; F.last = Math.min(F.last, d); if (F.still > 120) { F.stuck = Q.at(); F.left = []; break; }
        const yaw = Math.atan2(x - P.x, z - P.z), a = Math.atan2(Math.sin(yaw - CAM.yaw), Math.cos(yaw - CAM.yaw)); CAM.yaw += Math.max(-Q.turn, Math.min(Q.turn, a * 0.12)); const r = CAM.yaw - yaw, pace = Math.min(1, 0.35 + d / 1.2); INPUT.joyActive = true; INPUT.joyX = Math.sin(r) * pace; INPUT.joyY = -Math.cos(r) * pace;
        if (++F.n % F.every) { H.step(); Q.eye(); } else { S.tick(1000 / 60); S.draw(); out.push(cv.toDataURL('image/jpeg', 0.86).split(',')[1]); await C.wait(0); } }
    return {out, more: F.left.length > 0, stuck: F.stuck || null}; }"""


def session(a, profile, query=FLAG, viewport=(480, 222)):
    got = hc.session(a, profile, query=query, viewport=viewport)
    got[1].evaluate(HELP)
    return got


def walk(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    k, n = hc.part(a)
    count = page.evaluate('Q.route.length')
    r = page.evaluate(WALK.replace('INPUT = __VH.INPUT; ', 'const INPUT = __VH.INPUT; '), [a.run, count * k // n, count * (k + 1) // n])
    # Whoever comes to a chest opens it, once, for 5 000; there are none in the bare rooms.
    chests = 0 if 'palace=plain' in (a.query or '') else sum(x['name'] in ('library', 'round the terrace') for x in r['rows'])
    ctx.close()
    return r['chests'] == chests and r['won'] == 5000 * chests and all(x['ok'] for x in r['rows']) and not r['camera']['inWall'] and not r['guard'] and not r['dropped'] and not errors, dict(**r, errors=errors[:3])


def solid(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(SOLID, [*hc.part(a), a.seconds])
    ctx.close()
    return r['runs'] > 40 and not any(r[k + 'Count'] for k in ('inWall', 'below', 'over', 'camera')) and not r['dropped'] and not errors, dict(part=a.part, **r, errors=errors[:3])


def shots(a, profile):
    """Views in the axes of the castle: [eye x, y, z, looks at x, y, z], heights above the ward."""
    ctx, page, errors, _ = session(a, profile, query=a.query, viewport=tuple(map(int, a.size.split('x'))))
    views, (k, n) = json.loads(VIEWS_FILE.read_text()), hc.part(a)
    names = (a.view.split(',') if a.view else list(views))[k::n]
    out, rows = Path(a.out), {}
    out.mkdir(parents=True, exist_ok=True)
    page.evaluate('Q.shown()')
    for name in names:
        for hour in a.hours.split(','):
            page.evaluate("""async ([v, h]) => { const {OX, OZ, OY} = Q.plan, w = [OX + v[0], OY + v[1], OZ + v[2], OX + v[3], OY + v[4], OZ + v[5]]; C.hour(h); if (v[6]) { const c = __VH.camera; c.fov = v[6]; c.updateProjectionMatrix(); } await C.view(w); for (let i = 0; i < 40; i++) { __VH.world2.update(w[0], w[2], 1 / 60); if (i % 8 === 0) await C.wait(8); } C.set(w); S.draw(); }""", [views[name], float(hour)])
            data = page.evaluate("() => { S.draw(); S.draw(); return __VH.renderer.domElement.toDataURL('image/png').split(',')[1]; }")
            (out / f"{name}-{float(hour):04.1f}{a.tag}.png").write_bytes(base64.b64decode(data))
            rows[f'{name} {hour}'] = page.evaluate("() => { const s = Q.halls().stats; return [s.drawn.join(' '), ...C.count()]; }")
    ctx.close()
    return not errors, dict(views=rows, errors=errors[:3])


def video(a, profile):
    w, h = map(int, a.size.split('x'))
    ctx, page, errors, _ = session(a, profile, query=a.query, viewport=(w, h))
    k, n = hc.part(a)
    count = page.evaluate('Q.route.length')
    page.evaluate(FILM, [count * k // n, count * (k + 1) // n, a.every, float(a.hours.split(',')[0])])
    out, i, stuck = Path(a.out), 0, None
    out.mkdir(parents=True, exist_ok=True)
    while True:
        r = page.evaluate(SHOOT, 20)
        for b in r['out']:
            (out / f'{k}_{i:05d}.jpg').write_bytes(base64.b64decode(b))
            i += 1
        stuck = r['stuck']
        if not r['more']:
            break
    ctx.close()
    return not stuck and not errors, dict(part=a.part, frames=i, stuck=stuck, errors=errors[:3])



# Where one stands in each room; the terrace and the ward before the door with the open castle belong to it.
STAND = ('door_outside', 'hall', 'hall_stair', 'hall_gallery', 'banquet', 'throne', 'view', 'library', 'tower', 'passage', 'terrace')


def cost(a, profile):
    phone = profile.startswith('PHONE')
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390) if phone else (640, 360))
    views, (k, n), town, base, rooms = json.loads(VIEWS_FILE.read_text()), hc.part(a), {}, [], []
    page.evaluate('C.hour(16.8)')
    page.evaluate('Q.shown()')

    def measure(name, v, out):
        page.evaluate('v => C.view(v)', v)
        page.evaluate('v => { for (let i = 0; i < 6; i++) { __VH.world2.update(v[0], v[2], 1 / 60); S.draw(); } }', v)
        calls, triangles = page.evaluate('() => (C.count(), C.count())')
        out.append([name, calls, triangles, round(min(page.evaluate('C.time(1)') for _ in range(12)), 1), page.evaluate("() => Q.halls().stats.drawn.join(' ')")])

    def downtown():
        for name, v in hc.DOWNTOWN.items():
            if name not in town:
                town[name] = page.evaluate('v => [v[0], C.floor(v[0], v[2]) + 1.7, v[2], v[3], C.floor(v[0], v[2]) + v[4], v[5]]', [v[0], None, *v[2:]])
            measure(name, town[name], base)
    downtown()
    for name in STAND[k::n]:
        page.evaluate('Q.shown()')
        measure(name, page.evaluate('v => { const {OX, OZ, OY} = Q.plan; return [OX + v[0], OY + v[1], OZ + v[2], OX + v[3], OY + v[4], OZ + v[5]]; }', views[name][:6]), rooms)
    downtown()      # before and after: a machine is not equally fast all the time
    ctx.close()
    worst = max(q[3] for q in base)
    ratio = max(q[3] for q in rooms) / worst
    return (not phone or ratio <= 1.25) and not errors, dict(part=a.part, columns='view, draw calls, triangles, the fastest of 12 frames in ms (software renderer), rooms drawn', downtown=base, rooms=rooms, worstOfDowntownMs=worst, ratio=round(ratio, 2), errors=errors[:3])


ARRIVE = """async () => {
    const w = __VH.world2, {OX, OZ, OY} = Q.plan, H = Q.halls(); C.set([1500, 60, -900, 1400, 40, -900]); w.prime(1500, -900); for (let i = 0; i < 3000 && w.hill.state !== 'idle'; i++) { w.update(1500, -900, 1 / 60); await C.wait(1); } S.draw(); const idle = {rooms: H.stats.rooms, uploads: H.stats.uploads}, far = [OX + 420, OZ - 40]; let built = null, sent = 0, mostSent = 0, sentMs = 0, mostMs = 0, frames = 0, worst = 0, at = null, over = 0; const list = [], gl = __VH.renderer.getContext();
    for (const f of ['bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'generateMipmap']) { const was = gl[f]; gl[f] = function (...a) { const t = performance.now(); was.apply(this, a); sentMs += performance.now() - t; const q = a.find(v => v?.byteLength); if (q) sent += q.byteLength; }; }
    const draw = () => { sent = sentMs = 0; const own = H.stats.ready && !H.stats.linked; S.draw(); if (own) mostSent = Math.max(mostSent, sent); if (own) mostMs = Math.max(mostMs, sentMs); };
    for (let k = 0; k < 2400; k++) { const t0 = Math.min(1, k * 0.5 / 440), x = far[0] + (OX + 10 - far[0]) * t0, z = far[1] + (OZ + 26 - far[1]) * t0, d = Math.hypot(x - OX, z - OZ - 30); C.set([x, OY + 3, z, OX + 10, OY + 4, OZ + 40]); const t = performance.now(); w.update(x, z, 1 / 60); const ms = performance.now() - t; list.push(ms); frames++; if (ms > 50) over++; if (ms > worst) { worst = ms; at = [Math.round(d), w.hill.stats.maxStep]; } if (built === null && H.stats.uploads > idle.uploads) built = Math.round(d); if (k % 20 === 0 || H.stats.rooms && !H.stats.linked) draw(); await C.wait(4); if (t0 === 1 && H.stats.linked && k > 1000) { draw(); draw(); break; } }
    list.sort((a, b) => a - b); const s = H.stats; return {atRest: idle, firstRoomAtMetres: built, frames, longestUpdateMs: C.r(worst), at, over50ms: over, p99: C.r(list[Math.floor(frames * 0.99)]), halls: {ready: s.linked, mostSentToTheCardInAFrameMB: C.r(mostSent / 1e6), itsMs: C.r(mostMs), rooms: s.rooms, longestUploadMs: C.r(s.worstUploadMs), vertices: s.vertices}};
}"""


def arrive(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(ARRIVE)
    ctx.close()
    return r['halls']['ready'] and r['atRest']['rooms'] == 0 and (r['firstRoomAtMetres'] or 999) <= 175 and max(r['halls']['longestUploadMs'], r['halls']['itsMs']) <= 50 and 0 < r['halls']['mostSentToTheCardInAFrameMB'] <= 8 and not errors, dict(**r, errors=errors[:3])


LEAVE = """async () => {
    const w = __VH.world2, i = __VH.renderer.info.memory, rows = [], {OX, OZ, OY} = Q.plan; for (let k = 0; k < 5; k++) { await Q.shown(); const v = [OX + 10, OY + 2.5, OZ + 36, OX + 10, OY + 5, OZ + 58]; await C.view(v); S.draw(); S.draw(); const inside = [i.geometries, i.textures, Q.halls().stats.rooms]; C.set([1500, 60, -900, 1400, 40, -900]); w.prime(1500, -900); for (let n = 0; n < 3000 && ['hill', 'resort', 'old', 'uptown', 'cbd'].some(k => w[k] && w[k].state !== 'idle'); n++) { w.update(1500, -900, 1 / 60); await C.wait(1); } S.draw(); rows.push([w.hill.state, ...inside, i.geometries, i.textures, Q.halls().stats.rooms, Q.halls().stats.walls, __VH.physicsWorld.bodies.length]); } return rows;
}"""


def leave(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(LEAVE)
    ctx.close()
    return all(q[0] == 'idle' and q[3] and not q[6] and not q[7] for q in r) and r[1][4:] == r[-1][4:] and not errors, dict(columns='state; geometries, textures, rooms inside; geometries, textures, rooms, walls, bodies after leaving', rows=r, errors=errors[:3])


# A car at every door one can drive up to, from in front and at a slant, slow and fast, forwards and backwards.
CARS = """async () => {
    const s = await Q.ready(), {INPUT} = __VH, b = H.b, {OX, OZ, OY} = Q.plan, rows = []; const doors = [['front', 10, 34, 0, -1, 0], ['tower', -21.2, 23.6, -1, 0, 0], ['turret', 28.4, 37.2, 0.64, -0.77, 0]];
    for (const [name, x, z, nx, nz, y] of doors) for (const turn of [0, 0.25, -0.25]) for (const [speed, back] of [[6, 0], [16, 0], [5, 1]]) { const a = Math.atan2(nx, nz) + turn, d = name === 'front' ? 11 : 4.5, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, yaw = Math.atan2(-Math.sin(a), -Math.cos(a)) + (back ? Math.PI : 0); C.set([OX + px, OY + 4, OZ + pz, OX + x, OY + 2, OZ + z]);
        C.car(OX + px, OZ + pz, yaw, back ? -speed : speed, OY + y); let deep = 0, at = null; for (let i = 0; i < 200; i++) { INPUT[back ? 'backward' : 'forward'] = true; H.step(); const c = [b.position.x - OX, b.position.y - OY, b.position.z - OZ], id = Q.plan.cellAt(c[0], c[1] + 0.3, c[2]); if (id) { deep++; at = [id, ...c.map(C.r)]; } } INPUT.forward = INPUT.backward = false; C.stop(); rows.push([name, turn, back ? -speed : speed, deep, at || [C.r(b.position.x - OX), C.r(b.position.z - OZ)]]); await C.wait(0); }
    // The horn's button: heard in the court, not in the hall.
    const horn = document.getElementById('btn-horn'), hush = []; let heard = 0; horn.addEventListener('click', () => heard++); __VH.STATE.mode = 'FOOT'; for (const [px, py, pz] of [[10, 0, 26], [10, G0, 50], [-15.5, U0, 40]]) { __VH.PLAYER.body.position.set(OX + px, OY + py + 1.22, OZ + pz); const was = heard; horn.click(); hush.push(heard - was); }
    rows.push(['horn', 0, 0, hush.join() === '1,0,0' ? 0 : 1, hush]); return rows;
}""".replace('G0', '0.9').replace('U0', '12.3')


def cars(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(CARS)
    ctx.close()
    return not any(q[3] for q in r) and not errors, dict(columns='door, slant, speed, frames inside, where it ended', rows=r, errors=errors[:3])


# The mountain as it is by default, near the castle: what is there, what stops one, where one stands, what a place is called.
SHUT = """async () => {
    const w = __VH.world2, L = await import('/js/world2/hill/land.js'), {CASTLE, HIGH} = await import('/js/world2/hill/summit.js'), x0 = CASTLE.x, z0 = CASTLE.z; await C.view([x0 + 10, HIGH + 3, z0 + 18, x0 + 10, HIGH + 5, z0 + 40]); let floors = 0, n = 0; for (let x = -40; x <= 50; x += 0.75) for (let z = -10; z <= 90; z += 0.75) for (const y of [1.2, 11.1, 13.5, 35.8]) { const f = L.floorAt(x0 + x, z0 + z, HIGH + y); if (f !== null) { floors += f; n++; } }
    const {INPUT} = __VH, P = __VH.PLAYER.body.position; C.foot(x0 + 10, z0 + 27, 0, HIGH); for (let i = 0; i < 260; i++) { __VH.CAM.yaw = 0; INPUT.joyActive = true; INPUT.joyX = 0; INPUT.joyY = -1; H.step(); } INPUT.joyY = 0; const s = w.hill.stats;
    return {floors, n, triangles: s.triangles, vertices: s.vertices, walls: s.walls, built: s.built, atDoor: [C.r(P.x - x0), C.r(P.z - z0)], place: w.districtAt(x0 + 10, z0 + 30), halls: !!w.hill.halls, teleports: w.PLACES.teleports.map(t => t.id).join(), children: __VH.scene.children.map(o => o.name || o.type).sort().join()};
}"""


def off(a, profile):
    import subprocess
    rows, files, bad, base = {}, {}, [], hc.gc.merge_base()
    changed = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=M', base, '--', 'js', 'index.html'], capture_output=True, text=True, check=True).stdout.split()
    for side in ('head', 'main'):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0].split('/', 3)[-1]) if not q.url.startswith('blob:') else None)
            return c
        a.browser.new_context = patched
        try:
            ctx, page, errors, _ = hc.session(a, profile, query='?palace=0', viewport=(320, 148), serve={f: base for f in changed} if side == 'main' else None)
            rows[side] = page.evaluate(SHUT)
            bad += errors[:2]
            ctx.close()
        finally:
            a.browser.new_context = new
        files[side] = sorted(set(q for q in seen if 'js/' in q))
    different = [(k, str(v)[:200], str(rows['main'][k])[:200]) for k, v in rows['head'].items() if rows['main'][k] != v]
    return not different and files['head'] == files['main'] and not any('palace' in f for f in files['head']) and rows['head']['atDoor'][1] < 33.6 and not bad, dict(different=different, files=len(files['head']), filesDifferent=sorted(set(files['head']) ^ set(files['main'])), values={k: v for k, v in rows['head'].items() if k not in ('children', 'teleports')}, errors=bad)


OPEN = """async () => { const w = __VH.world2, L = await import('/js/world2/hill/palace/plan.js'), q = L.SET.library.find(q => q[0] === 'chest'); __VH.teleportTo(L.OX + 10, L.OZ + 26, 0); window.__near = () => { w.update(L.OX + 10, L.OZ + 26, 1 / 60); return w.hill.halls.stats.ready; }; window.__chest = () => { const P = __VH.PLAYER.body.position; P.set(L.OX + q[1], L.OY + q[4] + 1.24, L.OZ + q[2] - 1.2); __VH.PLAYER.body.velocity.set(0, 0, 0); return w.hill.halls.stats.chests; }; return true; }"""


def offline(a, profile):
    device, quality = profile.split('_')
    ctx = a.browser.new_context(viewport=dict(width=320, height=148), user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    page, errors = ctx.new_page(), []
    page.set_default_timeout(90000)
    page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.add_init_script("localStorage.setItem('vh_settings', JSON.stringify({quality: '%s', qualityDevice: '%s'}))" % (quality, device))
    page.goto(a.url + FLAG, wait_until='commit')
    page.wait_for_function('() => navigator.serviceWorker.controller && window.__VH?.world2?.hill?.halls')
    page.evaluate(OPEN)
    page.wait_for_function('() => __near()')
    cash = page.evaluate('__VH.STATE.cash')
    page.wait_for_function('() => __chest() === 1')
    won = page.evaluate('__VH.STATE.cash') - cash
    want, missing = sorted('./' + str(p) for p in Path('js/world2/hill').glob('**/*.js')), None
    for _ in range(40):
        missing = page.evaluate("async files => { const hit = await Promise.all(files.map(f => caches.match(f, {ignoreSearch: true}))); return files.filter((f, i) => !hit[i]); }", want)
        if not missing:
            break
        page.wait_for_timeout(250)
    ctx.set_offline(True)
    page.goto(a.url + FLAG, wait_until='commit')
    page.wait_for_function('() => window.__VH?.world2?.hill?.halls')
    page.evaluate(OPEN)
    page.wait_for_function('() => __near()')
    r = page.evaluate("async () => { const s = __VH.world2.hill.halls.stats, before = __VH.STATE.cash; for (let i = 0; i < 40; i++) { __chest(); await new Promise(r => setTimeout(r, 25)); } return {rooms: s.rooms, vertices: s.vertices, kept: before, wonAgain: __VH.STATE.cash - before, opened: s.chests, saved: __VH.SAVE.palaceChests}; }")
    ctx.close()
    return not missing and won == 5000 and r['kept'] == cash + 5000 and r['wonAgain'] == 0 and r['opened'] == 0 and r['rooms'] > 9 and not errors, dict(files=len(want), notCachedAfterOneVisit=missing, won=won, offline=r, errors=errors[:3])


GATES = dict(walk=walk, solid=solid, cars=cars, cost=cost, arrive=arrive, leave=leave, off=off, offline=offline, shots=shots, video=video)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default='walk')
    p.add_argument('--part', default='0/1')
    p.add_argument('--view', default='')
    p.add_argument('--parts', type=int, default=0, help='as so many processes at once')
    p.add_argument('--run', action='store_true')
    p.add_argument('--every', type=int, default=6, help='video: one picture for so many steps')
    p.add_argument('--seconds', type=float, default=40)
    p.add_argument('--out', default='/tmp/palace_shots')
    p.add_argument('--tag', default='')
    p.add_argument('--size', default='960x540')
    p.add_argument('--hours', default='16.8')
    p.add_argument('--query', default=FLAG)
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    if a.parts:      # the parts of a gate do not depend on each other
        import subprocess
        rest = [v for i, v in enumerate(sys.argv[1:]) if v != '--parts' and (i == 0 or sys.argv[i] != '--parts')]
        jobs = [subprocess.Popen([sys.executable, __file__, *rest, '--part', f'{k}/{a.parts}']) for k in range(a.parts)]
        sys.exit(max([j.wait() for j in jobs]))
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
