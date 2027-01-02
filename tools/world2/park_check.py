#!/usr/bin/env python3
"""T-060 browser gates of Starlight Park (?park=1). Numbers without a browser: park_check.mjs.

  off      without park=1 the game is that of the merge base with main: state, collisions, floors, water, map, travel menu; no file of js/world2/park/
           is loaded. With park=1 floors and water outside of the region are the same as without. ONE DIFFERENCE IS INTENDED (LAWNS below)
  walk     on foot along every path from end to end and round every square (--part): never stopped, no step, no hole
  drive    the car, with wheel and pedals only, from the old town to the gate and along the parkway to both ends, over every joint, and in by the
           one side road and out by the other (--part 0..5/6)
  joints   where the roads of the park meet those of the island and of the old town: 120 m to each side of each joint, one ray a metre in four lines from
           above; the topmost surface is road, and no collider stands on it. Without the desert (desert=0) and with it. What moves on within 6 s is listed as `passing`
  solid    houses, stalls, rides and trees against a runner and the camera (--part)
  water    along the shore of every lake, pool and river: the edge one sees is within 0.3 m of the water one gets wet in, with coping or a bank outside of it
           everywhere; the water moves between two frames (--part)
  live     every ride moves by itself; the train stops at both stations; the fireworks at their hours only; travel to the gate; English signs
  show     at 19:30, 0:30 and 4:30 fireworks, searchlights, the light on the castle and the floats are there and move; at 12:00 none of them. Pauses between
           bursts, a bang for each. The lake by the castle is lit and mirrors lights in several colours. A float waits for a player and for a car in its way, never moves one that stands beside it, bears no one off
  station  on foot up the stairs of every station, along its deck to a gate and to its far end
  queue    on foot through the line of every large ride, in at the front, twice round, out by the ride
  budget   draws, triangles, textures and frame time at the views of park_views.json against downtown on the same profile (phones: the plaza at most 1.25, any other at most 1.35)
  arrive   coming near for the first time and along the main street and the paths at 15 m/s: longest slice of work, bodies, overflow
  leave    four visits: nothing is left behind
  black    no black, non-finite or flickering picture, day, dusk and night
  offline  one visit online, then a start without network and a visit
  ride     stage B: every ride, the cable car and the big wheels of the other cities, from the seat (--part): offered at its entrance, got on and off by keyboard, touch and
           gamepad in turn, a full cycle; the restraint is closed before it moves and opens only when it stands, "get off" is offered only then; no abrupt turn of the camera,
           the picture of coasters and tower at the exit; afterwards the player stands at the exit beside a path, collides again and walks away
  spins    the same for each of the small rides in the gaps, by way of "to the end"
  cut      a ride cut short: a journey on the map, lost graphics, the park gone, a reload, while it runs, while one gets on and at the top of the tower
  line     stage C: the player in the line of every ride (--part): joins at its arch by keyboard, touch and gamepad in turn, moves up between the fences, sits in the ride after
           25 s at most; the express pass at once; leaves by walking and by the button, is on foot and solid again; a journey and a car out of the line
  folk     stage C: who is there: staff in uniform at their posts, children, people in the seats of every ride near by, arms up on a drop, things in hands, the kerb full
           at the parade, eyes up at the fireworks; fewer children at night; the picture of the crowd counted
  cities   stage C: the crowd of every city, thirty seconds and more of it, with the people's code of the merge base and with this one: the same to the last digit
  crowded  stage C: budget with everybody there, in the plaza, beside and in a line, on a deck and from a seat, against a peopled downtown: on phones at most 1.25 in the plaza, in a line and riding, 1.35 elsewhere
  money    stage D: a ticket, too little cash (a free day pass, in the same press), the pass, food and games for nothing with an empty purse, the booth by keyboard, touch and
           gamepad; an older save and a damaged one; the whole stamp card and its rewards; all of it there after a reload
  eat      every dish (--part): bought, eaten to the end bite by bite, on foot again
  games    the duck gallery and the rings at every stall, by keyboard, touch and gamepad: shot, hit, counted, prize, away
  manor    the haunted manor: through all rooms and out of the other end, each fright once; gentle and driven off by the lantern; left from every room in the midst of a fright
  spots    the six photo spots: pose, picture, the prize for all of them
  broken   a journey, lost graphics, the park gone, a reload in the midst of each: nothing left behind, on foot and solid
  sound    fireworks computed offline: delay and loss by distance, whistle that climbs, deep blow, crackle, echo, four kinds unlike; organ, coaster, water, crowd, manor by place
  doing    budget of every activity against downtown: on phones at most 1.25
  seats    budget from the seat of every ride (--part): frame time at most 1.25 of downtown on phones
  shots    pictures of every view to --out (--size, --hours)
  (film    frames of every ride from the seat to --out, for the video of a pull request; boarding: the same of a line that gets into its ride)
`python3 tools/world2/park_check.py --only walk --part 0/4 PHONE_MED` from the root of the repository; CHROMIUM names the browser. The renderer is
software (SwiftShader): its frame times are only good for comparing two places."""
import argparse
import base64
import http.server
import json
import os
import subprocess
import sys
import threading
from collections import Counter
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright

import bay_check as bc
import grow_check as gc
import hill_check as hc
import town_black_check as tb
import town_check as tc
from hw2_check import Quiet

VIEWS = json.loads((Path(__file__).parent / 'park_views.json').read_text())
FLAG = '?park=1&palace=0'
HELP = hc.HELP.replace("'uptown', 'hill', 'bay']", "'uptown', 'hill', 'bay', 'park']").replace('w.hill?.stats', 'w.park?.stats')
assert HELP.count("'park']") == 2 and 'w.park?.stats' in HELP
# The sun's shadow map is drawn round the player: he stands where the view looks.
VIEW = """async v => { const d = Math.hypot(v[3] - v[0], v[5] - v[2]) || 1, q = Math.min(40, d) / d; await C.view(v, 90000); __VH.PLAYER.group.position.set(v[0] + (v[3] - v[0]) * q, v[1], v[2] + (v[5] - v[2]) * q); __VH.updateCameraAndLights(1 / 60); C.set(v); S.draw(); }"""


def session(a, profile, query=FLAG, viewport=(480, 222), serve=None):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query, viewport=viewport, serve=serve)
    bc.preset(page, profile)
    page.evaluate(tb.SETUP)
    page.evaluate(HELP)
    return ctx, page, errors, cdp


part, eyes = hc.part, lambda a: (a.view.split(',') if a.view else list(VIEWS))[part(a)[0]::part(a)[1]]

STATE = gc.STATE.replace('near = [-1200, -500, -760, 330]', 'near = [-640, 400, 1340, 2300]').replace("['here', -960, -220, 2]", "['here', -100, 1392, 1.7]").replace('[[-960, -280], [-720, -160], [-1100, 60], [-780, 240], [96, 24]]', '[[-100, 1392], [-262, 1580], [230, 1668], [70, 1990], [96, 24]]')
assert '-640, 400' in STATE and "'here', -100" in STATE and '[230, 1668]' in STATE
# Floors, water and terrain on a grid of 40 m over the island where the park is not.
ROUND = """async () => { const w = __VH.world2, P = await import('/js/world2/park/plan.js'), out = [], o = {level: 0, depth: 0, flow: [0, 0], kind: ''}; for (let z = -2080; z <= 2480; z += 40) for (let x = -1720; x <= 2280; x += 40) { if (P.inRing(P.REGION, x, z) || P.toRing(P.REGION, x, z) < 12) continue; const r = w.waterAt?.(x, z, o); out.push([x, z, +w.heightAt(x, z).toFixed(3), +(w.deckHeightAt(x, z, Infinity) ?? -99).toFixed(3), r ? +r.level.toFixed(3) : null].join()); } return out; }"""


# The one intended difference without the flag. inset() in js/world2/bay/ground.js moved the lawns of four blocks of Bay City outwards instead of inwards, so
# that they lay 3 to 5 m over the kerb and on the road I14-I18 and the city's streets. The review of #634 asked for the fix for everyone, not with ?park=1 only. It
# is a change of the picture alone: heights and colliders stay. The gate lets it pass where it belongs, and nowhere else: a triangle of Bay City's ground that only
# one side has must be grass or paving within 10 m of one of these blocks (what 5 m come to at a pointed corner).
LAWNS = ['crest', 'east', 'upper', 'verge']
GROUND = """async ids => { const {buildGround} = await import('/js/world2/bay/ground.js'), {planCity} = await import('/js/world2/bay/plan.js'), {Mesh, M} = await import('/js/world2/bay/geo.js'), city = planCity(), g = new Mesh(34000), V = [], I = [], v = g.vertex, i = g.index;
    g.vertex = function (p, ...r) { V.push([p, r[5]]); return v.call(this, p, ...r); }; g.index = function (k) { I.push(k); return i.call(this, k); }; for (const _ of buildGround(g, city)) void _;
    const rings = ids.map(id => [id, city.blocks.find(b => b.id === id).ring]), to = (R, x, z) => { let c = false, d = 1e9; R.forEach((a, k) => { const b = R[(k + 1) % R.length], u = b[0] - a[0], w = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * w) / (u * u + w * w || 1))); d = Math.min(d, Math.hypot(x - a[0] - u * t, z - a[1] - w * t)); if ((a[1] > z) !== (b[1] > z) && x < u * (z - a[1]) / w + a[0]) c = !c; }); return c ? 0 : d; }, rows = [];
    for (let k = 0; k < I.length; k += 3) { const T = [V[I[k]], V[I[k + 1]], V[I[k + 2]]], m = T[0][1], name = m === M.grass ? 'grass' : m === M.paving ? 'paving' : 'other'; let where = ''; if (name !== 'other') for (const [id, R] of rings) if (T.every(([p]) => to(R, p[0], p[2]) < 10.1)) { where = id; break; } rows.push([where, name, JSON.stringify(m), ...T.map(([p]) => p.map(q => q.toFixed(3)).join())].join(' ')); }
    return rows; }"""


def off(a, profile):
    rows, files, ground, loads, new = {}, {}, {}, 0, a.browser.new_context
    # main itself holds 274 objects after most loads and a few more after some: as in east_check.py, when that count is the only difference
    # both sides are loaded again and the least count of each is compared. Every other value has to be right each time.
    order = ['main', 'head']
    while order:
        side, loads = order.pop(0), loads + 1
        seen = []

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        a.browser.new_context = patched
        try:
            served = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=M', gc.merge_base(), '--', 'js'], capture_output=True, text=True, check=True).stdout.split()
            ctx, page, errors, _ = gc.session(a, profile, '?palace=0', viewport=(480, 222), serve={f: gc.merge_base() for f in served} if side == 'main' else None)
            row = dict(**page.evaluate(STATE), files=len(set(seen)), errors=errors[:2])
            row['sceneObjects'] = min(row['sceneObjects'], rows.get(side, row)['sceneObjects'])
            rows[side] = row
            files[side] = max(files.get(side, 0), sum('/world2/park/' in u for u in seen))
            if side == 'head':
                without = page.evaluate(ROUND)
            ground[side] = Counter(page.evaluate(GROUND, LAWNS))      # last: it plans the city once more, in the game's own modules
            ctx.close()
        finally:
            a.browser.new_context = new
        if side == 'head' and loads < 8 and [k for k in rows['main'] if rows['head'][k] != rows['main'][k]] == ['sceneObjects']:
            order = ['main', 'head']
    ctx, page, errors, _ = session(a, profile)
    with_ = page.evaluate(ROUND)
    ctx.close()
    different = [(k, rows['head'][k], rows['main'][k]) for k in rows['main'] if rows['head'][k] != rows['main'][k]]
    moved = [(p, q) for p, q in zip(without, with_) if p != q]
    changed = [t for t in ((ground['main'] - ground['head']) + (ground['head'] - ground['main'])).elements()]
    elsewhere, blocks = [t for t in changed if t.split(' ', 1)[0] not in LAWNS], sorted({t.split(' ', 1)[0] for t in changed})
    lawns = dict(reason='lawns of Bay City now end inside of their kerb, for everyone (they lay on I14-I18)', blocks=blocks, triangles=len(changed), changedElsewhere=len(elsewhere), of=sum(ground['head'].values()), examples=elsewhere[:3])
    return not different and not elsewhere and not any(files.values()) and not moved and len(without) == len(with_), dict(different=[d[0] for d in different], sample=different[:3], parkFilesLoaded=files, loads=loads, values=len(rows['main']), placesOutside=len(with_), changedOutside=len(moved), examples=moved[:4], intendedDifference=lawns, errors=errors[:3])


WALK = """async ([part, parts]) => {
    const {INPUT, PLAYER} = __VH, w = __VH.world2, P = PLAYER.body.position, L = await import('/js/world2/park/plan.js'), G = await import('/js/world2/park/land.js'), rows = []; // Each path from the rim of the square at its one end to that at its other; then round every square: a ride or a fountain stands in its middle, stairs
    // on the rim of that before the family coaster.
    const cut = l => { const sides = {}; let a = 1, b = l.len - 1; const inner = q => { const p = L.along(l, q); return L.PLAZAS.some(z => Math.hypot(p.x - z.x, p.z - z.z) < z.r - 2.2); }; while (a < b && inner(a)) a += 0.5; while (b > a && inner(b)) b -= 0.5; for (const z of L.PLAZAS) { const [s, d] = L.nearestOn(l, z.x, z.z), p = L.along(l, s); if (d < z.r) sides[z.id] = Math.sign(-(p.x - z.x) * p.tz + (p.z - z.z) * p.tx) || 1; } return {id: l.id, line: l, a, b, len: b - a, // Through a square one goes round what stands in its middle.
            at: q => { const p = L.along(l, Math.max(a, Math.min(b, q))); for (const z of L.PLAZAS) { const u = p.x - z.x, v = p.z - z.z, d = Math.hypot(u, v), r = z.r - 2.2; if (d >= r) continue; const side = (sides[z.id] ||= Math.sign(-u * p.tz + v * p.tx) || 1), c = -p.tz * side, e = p.tx * side, along = u * p.tx + v * p.tz, over = Math.sqrt(Math.max(0, r * r - along * along)); return {...p, x: z.x + p.tx * along + c * over, z: z.z + p.tz * along + e * over}; } return p; }}; },
        round = p => { const r = p.id === 'family' ? 4 : p.r - 2.2, len = 2 * Math.PI * r; return {id: 'round ' + p.id, a: 0, b: len, len, at: q => { const e = q / r; return {x: p.x + r * Math.cos(e), z: p.z + r * Math.sin(e), tx: -Math.sin(e), tz: Math.cos(e)}; }}; };
    const all = [...L.LINES.filter(l => l.kind === 'path').map(cut), ...L.PLAZAS.map(round)].filter(l => l.len > 8).sort((a, b) => b.len - a.len), mine = all.filter((_, i) => i % parts === part);
    for (const l of mine) { const s0 = l.a, s1 = l.b, a = l.at(s0), row = {path: l.id, metres: Math.round(l.len)}; let y = G.floorAt(a.x, a.z); await C.view([a.x, y + 3, a.z, a.x + a.tx * 9, y + 2, a.z + a.tz * 9]); C.foot(a.x, a.z, Math.atan2(a.tx, a.tz), y); let s = s0, still = 0, step = 0, sunk = 0, k = 0, fall = 0, lx = P.x, lz = P.z, ly = P.y, side = 0, detours = 0; const limit = l.len / 4 * 60 + 600;
        for (; k < limit && s < s1 - 1.5; k++) { let b = 1e9; for (let q = Math.max(s0, s - 3); q < Math.min(s1, s + 6); q += 0.5) { const p = l.at(q), d = Math.hypot(p.x - P.x, p.z - P.z); if (d < b) { b = d; s = q; } } const p = l.at(Math.min(s1, s + 4)); C.face(p.x - p.tz * side, p.z + p.tx * side); INPUT.joyY = -1; H.step(); if (k % 60 === 0) await C.wait(0); const v = Math.hypot(P.x - lx, P.z - lz); if (k > 30) { if (v < 0.01) still++; else still = 0; step = Math.max(step, Math.abs(P.y - ly)); const f = C.floor(P.x, P.z, P.y); sunk = Math.max(sunk, f + 1.22 - P.y); fall = Math.max(fall, P.y - 1.22 - f); } lx = P.x; ly = P.y; lz = P.z;
            // Fountains, the carousel, the wheel stand in the middle of squares: one goes round them.
            if (still > 12) { (row.stuckAt ||= []).length < 4 && row.stuckAt.push([C.r(P.x), C.r(P.z)]); side = side ? -side : 5; still = 0; detours++; if (detours > 40) break; } else if (side && k % 90 === 0) side = 0; }
        INPUT.joyY = 0; Object.assign(row, {arrived: s >= s1 - 1.5, seconds: Math.round(k / 60), detours, highestStep: C.r(step), sunk: C.r(sunk), overFloor: C.r(fall)}); if (!row.arrived) row.at = [C.r(P.x), C.r(P.y), C.r(P.z)]; rows.push(row); }
    return rows;
}"""


def walk(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    rows = page.evaluate(WALK, list(part(a)))
    ctx.close()
    return bool(rows) and all(r['arrived'] and r['sunk'] < 0.3 and r['overFloor'] < 0.8 for r in rows) and not errors, dict(part=a.part, rows=rows, errors=errors[:3])


# The way of hill_check.py's driver, along the roads of the park in the right-hand lane.
DRIVE = hc.DRIVE.replace("async ([back, castle]) => {", "async trip => { const castle = false;").replace("/js/world2/hill/land.js", "/js/world2/park/land.js").replace("castle ? await C.castleWay(back) : await C.way(back)", "await C.trip(trip)").replace("castle ? await import('/js/world2/hill/summit.js') : null", "await import('/js/world2/park/plan.js')").replace("let e = Y && Y.outside(x, z) < 1 ? 0 : 1e9; for (const h of L.near(x, z)) if (h.d < 1e8) e = Math.min(e, h.d - L.edgeAt(h.r, h.q, h.o < 0 ? -1 : 1)); return e;", "return Y.inRing(Y.REGION, x, z) ? Y.off(x, z, 'road path') : 0;")
assert 'C.trip(trip)' in DRIVE and "'road path'" in DRIVE and '/hill/' not in DRIVE
TRIPS = """() => { C.trip = async t => {
    const P = await import('/js/world2/park/plan.js'), l = id => P.lineOf(id).pts.map(p => [p[0], p[1]]), way = l('parkway'), link = l('link'), mid = way.reduce((b, p, i) => Math.hypot(p[0] + 97, p[1] - 1371) < Math.hypot(way[b][0] + 97, way[b][1] - 1371) ? i : b, 0);
    const {ROADS2} = await import('/js/world2/roads.js'), isle = (id, x, l) => ROADS2.find(r => r.id === id).pts.map(p => [p[0], p[1]]).filter(p => p[0] > x && p[0] < x + l).reverse(), at = p => way.reduce((b, q, i) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(way[b][0] - p[0], way[b][1] - p[1]) ? i : b, 0);
    // From the ring of the dome through the pavement of the old town; out to the island 100 m beyond the rim of the park.
    const town = [...Array.from({length: 12}, (_, i) => { const a = Math.PI / 2 + 0.6 - i * 0.045; return [-92 + 110 * Math.cos(a), 1172 + 110 * Math.sin(a)]; }), [-95.7, 1290], [-96, 1304], ...link.slice(2, -4)], bay = [...way.slice(mid + 6).filter(p => p[0] < 431), ...isle('C21–C22#19', 431, 100)], e = l('east'), b = l('bay'), side = (q, id) => [...q.filter(p => p[0] < 431).slice(6), ...isle(id, 431, 100)];
    let out = t === 0 ? [...town, ...bay] : t === 1 ? [...bay.reverse(), ...town.reverse()] : t === 2 ? [...town, ...way.slice(0, mid - 5).reverse()] : t === 3 ? [...way.slice(0, mid - 5), ...town.reverse()] : [...side(e, 'Airport Town–Cargo Park#0').reverse(), ...way.slice(at(e[0]) + 5, at(b[0]) - 5), ...side(b, 'I14–I18#0')]; if (t === 5) out.reverse(); out = out.slice(4, -4);
    const even = P => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { let [x, z] = o.at(-1), [u, v] = P[i], d = Math.hypot(u - x, v - z); while (d >= 1) { x += (u - x) / d; z += (v - z) / d; o.push([x, z]); d = Math.hypot(u - x, v - z); } } return o; };
    let E = even(out); for (let n = 0; n < 24; n++) E = E.map((p, i) => i && i < E.length - 1 ? [0, 1].map(k => (E[i - 1][k] + 2 * p[k] + E[i + 1][k]) / 4) : p); E = even(E);
    return E.map((p, i) => { const a = E[Math.max(0, i - 2)], b = E[Math.min(E.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * 2.2, p[1] + (b[0] - a[0]) / l * 2.2]; }); }; }"""


def drive(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(TRIPS)
    k, n = part(a)
    rows = {['townToBay', 'bayToTown', 'townToCoast', 'coastToTown', 'eastToBay', 'bayToEast'][t]: page.evaluate(DRIVE, t) for t in range(6) if t % n == k}
    ctx.close()
    ok = all(r['done'] and not r['touches'] and r['wheelFromFloor'] <= 0.3 and r['metresOffPaving'] < 1 for r in rows.values())
    return bool(rows) and ok and not errors, dict(**rows, errors=errors[:3])


# One ray a metre from above, as the picture shows it: the camera looks straight down, its near plane lies CLEAR metres over the road (crowns of trees and
# bridges are above it, all that a car could meet is below). The colour of the topmost surface decides; what must come out as grass and paving is measured
# in the same pictures (`known`). Rays between the metres look for colliders at three heights, both ways.
JOINTS = """async ([part, parts, debug]) => {
    const THREE = await import('three'), CANNON = await import('cannon-es'), P = await import('/js/world2/park/plan.js'), {ROADS2} = await import('/js/world2/roads.js'), {camera, physicsWorld} = __VH, w = __VH.world2, CLEAR = 5.5, UP = 48, out = {};
    const even = R => { const o = [[...R[0]]]; for (let i = 1; i < R.length; i++) { let [x, z] = o.at(-1), [u, v] = R[i], d = Math.hypot(u - x, v - z); while (d >= 1) { x += (u - x) / d; z += (v - z) / d; o.push([x, z]); d = Math.hypot(u - x, v - z); } } return o; }, line = id => P.lineOf(id).pts.map(p => [p[0], p[1]]), near = (R, x, z) => R.reduce((b, p, i) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(R[b][0] - x, R[b][1] - z) ? i : b, 0);
    const way = line('parkway'), both = p => { const i = near(way, ...p); return [way.slice(0, i + 1).reverse(), way.slice(i)]; }, isle = (id, x) => ROADS2.find(r => r.id === id).pts.map(p => [p[0], p[1]]).filter(p => p[0] > x).reverse(), ring = s => Array.from({length: 30}, (_, i) => { const t = Math.PI / 2 + s * (0.035 + i * 0.04); return [-92 + 110 * Math.cos(t), 1172 + 110 * Math.sin(t)]; });
    // [the joint, half the width between the lanes measured, its arms from the joint outwards]
    const link = line('link').filter(p => p[1] > 1304), ends = both(link.at(-1)), side = id => both(line(id)[0]).map(b => [...line(id).filter(p => p[0] < 431).reverse(), ...b]);
    const J = {link: [[-96, 1304], [...ends.map(b => [...link, ...b]), ...[-1, 1].map(s => [[-96, 1293], [-95.6, 1283], ...ring(s)])]], east: [[431, 1664], [...side('east'), isle('Airport Town–Cargo Park#0', 431)]], bay: [[431, 1957.5], [...side('bay'), isle('I14–I18#0', 431)]], parkway: [[431, 2128], [way.filter(p => p[0] < 431).reverse(), [...isle('C21–C22#19', 431), ...ROADS2.find(r => r.id === 'C21–C22#0').pts.map(p => [p[0], p[1]]).reverse()]]], west: [way[0], [way]]};
    const canvas = document.getElementById('game-canvas'), flat = document.createElement('canvas').getContext('2d', {willReadFrequently: true}), W = flat.canvas.width = canvas.width, H = flat.canvas.height = canvas.height, v = new THREE.Vector3(), ray = new CANNON.Ray(), hit = new CANNON.RaycastResult(), floor = (x, z) => w.deckHeightAt(x, z, Infinity) ?? w.heightAt(x, z);
    const shoot = async (x, z) => { const y = floor(x, z), n = camera.near, up = [x, y + UP, z, x, y, z - 0.5]; await C.view(up, 90000); camera.near = UP - CLEAR; camera.updateProjectionMatrix(); C.set(up); S.draw(); flat.drawImage(canvas, 0, 0, W, H); const D = flat.getImageData(0, 0, W, H).data; camera.near = n; camera.updateProjectionMatrix(); return (x, y, z) => { v.set(x, y, z).project(camera); const i = Math.round((v.x + 1) / 2 * W), j = Math.round((1 - v.y) / 2 * H), A = []; if (i < 1 || j < 1 || i > W - 2 || j > H - 2) return null; for (let q = 0; q < 9; q++) { const k = ((j - 1 + (q / 3 | 0)) * W + i - 1 + q % 3) * 4; A.push([D[k], D[k + 1], D[k + 2]]); } return [0, 1, 2].map(c => A.map(a => a[c]).sort((a, b) => a - b)[4]); }; };
    // What stands between two places: anything but the player and what moves by itself.
    const blocked = (A, B) => { ray.from.set(...A); ray.to.set(...B); hit.reset(); ray.intersectWorld(physicsWorld, {mode: CANNON.Ray.CLOSEST, skipBackfaces: false, result: hit}); const b = hit.body; return hit.hasHit && b !== __VH.PLAYER.body && b.type !== CANNON.Body.DYNAMIC ? b : null; };
    // Asphalt and white paint are grey, dark or light; setts and slabs are warm and light, grass is green, paint of a lane yellow; any other colour is no road. How warm setts look
    // on this profile is measured first.
    let setts = 1; const tint = c => Math.max(0, c[0] - c[2]) / Math.max(...c), what = c => { const [r, g, b] = c, t = tint(c); if (g > r * 1.08 && g > b * 1.15) return 'grass'; const top = Math.max(r, g, b); if (t < setts * 0.75) return top - Math.min(r, g, b) > Math.max(16, top * 0.3) ? 'other' : top < 122 ? 'road' : 'line'; if (r > 110 && t > setts * 1.4 && g > b * 1.12) return 'line'; return 'other'; };
    // Shadows would make setts as dark as asphalt.
    __VH.scene.traverse(o => { if (o.isDirectionalLight) o.castShadow = false; });
    const arms = Object.entries(J).flatMap(([id, [at, A]]) => A.map((a, n) => [id, n, at, a])).filter((_, i) => i % parts === part);
    __VH.STATE.timeOfDay = 12; C.hour(12);
    const SETTS = [[-60, 1294], [-130, 1296], [-100, 1392]]; for (const [x, z] of SETTS) setts = Math.min(setts, tint((await shoot(x, z))(x, floor(x, z), z)));
    for (const [id, n, at, arm] of arms) {
        const R = even([at, ...arm]).slice(0, 121), row = out[id + ' ' + n] = {metres: R.length - 1, rays: 0, road: 0, line: 0, bad: [], passing: [], bodies: []};
        for (let a = 0; a < R.length; a += 24) { const m = R[Math.min(R.length - 1, a + 12)], look = await shoot(...m), doubt = [];
            for (let i = a; i < Math.min(R.length, a + 24); i++) { const [x, z] = R[i], p = R[Math.max(0, i - 2)], q = R[Math.min(R.length - 1, i + 2)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l;
                for (const o of [-2.6, -1.2, 1.2, 2.6]) { const u = x + nx * o, t = z + nz * o, y = floor(u, t), c = look(u, y, t), k = c ? what(c) : 'unseen'; row.rays++; if (k === 'road' || k === 'line') row[k]++; else doubt.push([i, o, k, C.r(u), C.r(t), c, [u, y, t]]);
                    if (i + 1 < R.length) for (const h of [0.6, 1.2, 2.2]) for (const s of [0, 1]) { const e = R[i + 1], A = [u, y + h, t], B = [e[0] + nx * o, floor(e[0] + nx * o, e[1] + nz * o) + h, e[1] + nz * o], b = s ? blocked(B, A) : blocked(A, B); if (b) row.bodies.push([i, o, h, C.r(b.position.x), C.r(b.position.y), C.r(b.position.z), b.type]); } } }
            // What is no road gets a second look 6 s later: what lies there is still there; what only passed is listed apart.
            if (doubt.length) { for (let k = 0; k < 180; k++) w.update(m[0], m[1], 1 / 30); const again = await shoot(...m); for (const d of doubt) { const c = again(...d.pop()), k = c ? what(c) : 'unseen'; if (k === 'road' || k === 'line') { row[k]++; row.passing.push(d); } else row.bad.push(d); } } }
        row.badCount = row.bad.length; row.bodyCount = row.bodies.length; if (!debug) { row.bad = row.bad.slice(0, 6); row.passing = row.passing.slice(0, 6); row.bodies = row.bodies.slice(0, 4); }
    }
    const known = {}; for (const [k, x, z] of [['grass', 460, 1690], ['grass', 415, 1640], ...SETTS.map(p => ['other', ...p]), ['road', 480, 1666.2], ['road', 405, 1800]]) { const c = (await shoot(x, z))(x, floor(x, z), z); (known[k] ||= []).push([what(c), c]); }
    // A box put on the road for a moment is found by the same rays.
    { const y = floor(415, 1666) + 1, b = new CANNON.Body({mass: 0, shape: new CANNON.Box(new CANNON.Vec3(1, 1, 1)), position: new CANNON.Vec3(415, y, 1666)}); physicsWorld.addBody(b); b.updateAABB(); const m = blocked([413.5, y, 1666], [414.5, y, 1666]); physicsWorld.removeBody(b); known.body = [[m === b ? 'body' : 'missed', []]]; } out.known = known;
    return out;
}"""


def joints(a, profile):
    rows, ok = {}, True
    for name, query in (('park', FLAG + '&desert=0'), ('park and desert', FLAG + '&desert=1')):
        if a.with_ and a.with_ != name.split()[-1]:
            continue
        ctx, page, errors, _ = session(a, profile, query, viewport=(844, 390))
        page.evaluate('() => { S.scan = false; }')
        assert page.evaluate('() => [!!__VH.world2.park, !!__VH.world2.desert]') == [True, 'desert' in name]
        r = page.evaluate(JOINTS, [*part(a), a.view == 'all'])
        ctx.close()
        known = r.pop('known')
        ok = ok and bool(r) and not errors and all(k == q[0] for k, v in known.items() for q in v) and all(not v['badCount'] and not v['bodyCount'] and v['metres'] == 120 and len(v['passing']) < 6 for v in r.values())
        rows[name] = dict(arms=r, known=known, errors=errors[:3])
    return ok, rows


SOLID = """async ([part, parts]) => {
    const {INPUT, PLAYER} = __VH, w = __VH.world2, P = PLAYER.body.position, L = await import('/js/world2/park/plan.js'), G = await import('/js/world2/park/land.js'), out = {bodies: 0, foot: 0, camera: 0, entered: [], cameraIn: [], fell: []}; await C.view([-100, 20, 1500, -100, 18, 1560]); const S = w.park.kit.solids, n = S.length / 7; out.bodies = n;
    const box = (i, x, y, z, m) => { const k = i * 7, dx = x - S[k], dz = z - S[k + 2], c = Math.cos(S[k + 6]), s = Math.sin(S[k + 6]); return y > S[k + 1] && y < S[k + 1] + S[k + 4] && Math.abs(dx * c - dz * s) < S[k + 3] - m && Math.abs(dx * s + dz * c) < S[k + 5] - m; }, close = (x, z) => { const o = []; for (let i = 0; i < n; i++) if (Math.hypot(S[i * 7] - x, S[i * 7 + 2] - z) < Math.hypot(S[i * 7 + 3], S[i * 7 + 5]) + 8) o.push(i); return o; };
    const pick = []; for (let i = 0; i < n; i += 71) pick.push(i); for (let i = 0; i < n; i++) if (S[i * 7 + 3] > 5 && S[i * 7 + 4] > 1.5) pick.push(i); let t = -1;
    for (const i of pick) { t++; if (t % parts !== part) continue; const k = i * 7, c = Math.cos(S[k + 6]), s = Math.sin(S[k + 6]), top = S[k + 1] + S[k + 4]; for (const [nx, nz, half] of [[s, c, S[k + 5]], [-c, s, S[k + 3]]]) { if (half < 0.08) continue; const x = S[k] + nx * (half + 1.7), z = S[k + 2] + nz * (half + 1.7), y = G.floorAt(x, z, S[k + 1] + 1.2) ?? 0; if (top < y + 0.75 || S[k + 1] > y + 0.4 || L.offWater(x, z) < 0.6) continue; const near = close(x, z); if ([0.3, 1, 1.7].some(h => near.some(j => box(j, x, y + h, z, -0.42)))) continue;
        C.foot(x, z, Math.atan2(-nx, -nz) + 0.25, y); w.update(x, z, 1 / 60); out.foot++; for (let q = 0; q < 50; q++) { H.step(); const j = near.find(j => box(j, P.x, P.y - 0.2, P.z, 0.14)); if (j !== undefined) { out.entered.push([i, j, C.r(P.x), C.r(P.y), C.r(P.z), ...S.slice(j * 7, j * 7 + 7)].map(v => C.r(v))); break; } if (P.y - 1.22 < G.groundAt(P.x, P.z) - 0.6) { out.fell.push([C.r(P.x), C.r(P.y), C.r(P.z)]); break; } }
        const p = {x: x - nx * 5, y: y + 2.6, z: z - nz * 5}; w.park.clampCamera(p, x, y + 2.77, z); out.camera++; const j = close(p.x, p.z).find(j => box(j, p.x, p.y, p.z, 0.02)); if (j !== undefined) out.cameraIn.push([i, j, C.r(p.x), C.r(p.y), C.r(p.z)]); }
        if (t % 24 < parts) await C.wait(0); }
    return out;
}"""


def solid(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(SOLID, list(part(a)))
    ctx.close()
    return r['foot'] * part(a)[1] > 200 and not r['entered'] and not r['fell'] and not r['cameraIn'] and not errors, dict(part=a.part, **r, errors=errors[:3])


# The shores. What the graphics card holds is read back and looked at from straight above: along every line of every water one place each 1.5 m, and there a row
# of 5 cm steps from 1.5 m inside of the line to 1.5 m outside. `off`: between the outermost water one sees and the outermost water one gets wet in (waterAt).
# `bare`: within a metre outside there is neither coping nor bank nor a thing on it, or nothing at all. `moves`: the share of the picture of the water that is another one 0.4 s later.
WATER = """async ([part, parts]) => {
    const P = await import('/js/world2/park/plan.js'), {land} = await import('/js/world2/park/land.js'), {KIND} = await import('/js/world2/park/kit.js'), w = __VH.world2, k = w.park, gl = __VH.renderer.getContext(), canvas = document.getElementById('game-canvas'), out = {}, B = P.POOL;
    const lines = P.SHORES.map(s => [s.id, s.lines.map(([e, d0, way]) => { const n = Math.ceil(Math.PI * (e.rx + e.rz) / 1.5); return Array.from({length: n}, (_, i) => d => P.onRim(e, i / n * 2 * Math.PI, d0 + way * d)); }).flat()]);
    lines.push(['pool', [[[-1, -0.6], [-1, 1]], [[1, -0.6], [1, 1]], [[-1, 1], [1, 1]]].flatMap(([a, b]) => { const p = [B.x + a[0] * B.hx, B.z + a[1] * B.hz], q = [B.x + b[0] * B.hx, B.z + b[1] * B.hz], l = Math.hypot(q[0] - p[0], q[1] - p[1]), side = a[0] === b[0], n = Math.floor(l / 1.5); return Array.from({length: n - 1}, (_, i) => d => { const t = (i + 1) / n; return [p[0] + (q[0] - p[0]) * t + (side ? a[0] * d : 0), p[1] + (q[1] - p[1]) * t + (side ? 0 : d)]; }); })]);
    const stops = lines.flatMap(([id, L]) => { const G = []; for (const f of L) { const p = f(0); let g = G.find(g => Math.hypot(g.x - p[0], g.z - p[1]) < 24); if (!g) G.push(g = {id, x: p[0], z: p[1], list: []}); g.list.push(f); } return G; }).filter((_, i) => i % parts === part);
    // The triangles of the finest form that stands in the buffer, for the parts over a box, by squares of 1 m.
    const kit = () => k.kit, read = (target, name, at, n, T) => { const a = new T(n), b = kit().arena.geometry; gl.bindBuffer(gl.COPY_READ_BUFFER, name === 'index' ? b.index.buffer : b.attributes.position.buffer); gl.getBufferSubData(gl.COPY_READ_BUFFER, at, a); gl.bindBuffer(gl.COPY_READ_BUFFER, null); return a; };
    const around = (x0, z0, x1, z1) => { const cells = new Map(); for (const q of kit().parts) { if (q.kind === 3 || q.x1 < x0 || q.x0 > x1 || q.z1 < z0 || q.z0 > z1) continue; const p = q.form.find(f => f && f.m); if (!p) continue; const V = read(0, 'v', p.v * 32, p.n * 32, Uint8Array), F = new Float32Array(V.buffer), I = read(0, 'index', p.i * 4, p.m, Uint32Array);
        for (let i = 0; i < p.m; i += 3) { const T = [0, 1, 2].map(j => (I[i + j] - p.v) * 8), X = T.map(t => F[t]), Z = T.map(t => F[t + 2]), a = Math.max(x0, Math.min(...X)), b = Math.min(x1, Math.max(...X)), c = Math.max(z0, Math.min(...Z)), d = Math.min(z1, Math.max(...Z)); if (a > b || c > d) continue; const t = [X[0], Z[0], F[T[0] + 1], X[1], Z[1], F[T[1] + 1], X[2], Z[2], F[T[2] + 1], V[T[0] * 4 + 28]]; for (let u = Math.floor(a); u <= b; u++) for (let v = Math.floor(c); v <= d; v++) { const key = u * 8192 + v; let l = cells.get(key); if (!l) cells.set(key, l = []); l.push(t); } } }
        return (x, z) => { let y = -1e9, kind = -1; for (const [a, b, ya, c, d, yc, e, f, ye, g] of cells.get(Math.floor(x) * 8192 + Math.floor(z)) || []) { const D = (d - f) * (a - e) + (e - c) * (b - f); if (Math.abs(D) < 1e-9) continue; const p = ((d - f) * (x - e) + (e - c) * (z - f)) / D, q = ((f - b) * (x - e) + (a - e) * (z - f)) / D, r = 1 - p - q; if (p < -1e-4 || q < -1e-4 || r < -1e-4) continue; const h = p * ya + q * yc + r * ye; if (h > y) { y = h; kind = g; } } return [y, kind]; }; };
    for (const s of stops) {
        const row = out[s.id] ||= {places: 0, covered: 0, worst: 0, off: [], bare: []}, level = land.level[s.id + 'Water'], y = C.floor(s.x, s.z); await C.view([s.x + 3, y + 5, s.z + 3, s.x, y, s.z], 90000); const R = s.list.map(f => f(0)), look = around(Math.min(...R.map(p => p[0])) - 2, Math.min(...R.map(p => p[1])) - 2, Math.max(...R.map(p => p[0])) + 2, Math.max(...R.map(p => p[1])) + 2);
        for (const f of s.list) { row.places++; let wet = null, seen = null, over = 0; const at = C.r; for (let i = -30; i <= 30; i++) { const d = i / 20, [x, z] = f(d), [h, kind] = look(x, z); if (w.waterAt(x, z)) wet = d; if (kind === KIND.WATER && Math.abs(h - level) < 0.2) seen = d; else if (d > -0.6 && d < 0.05 && h > level - 0.3 && kind !== KIND.PAVING) over++; if (i > 1 && i < 20 && (kind < 0 || kind === KIND.GROUND && h < level + 0.6 || kind === KIND.WATER && h < level + 0.2)) { const b = row.bare.at(-1); if (!b || b[0] !== at(f(0)[0]) || b[1] !== at(f(0)[1])) row.bare.push([at(f(0)[0]), at(f(0)[1]), d, kind, at(h - level)]); } }
            if (over > 5) { row.covered++; continue; } if (wet === null && seen === null && s.id === 'pool') { row.dry = (row.dry || 0) + 1; continue; }      // the dry end of the beach
            const e = wet === null || seen === null ? 9 : Math.abs(wet - seen); row.worst = Math.max(row.worst, e); if (e > 0.3) row.off.push([at(f(0)[0]), at(f(0)[1]), wet, seen]); }
    }
    for (const row of Object.values(out)) { row.offCount = row.off.length; row.bareCount = row.bare.length; row.off = row.off.slice(0, 5); row.bare = row.bare.slice(0, 5); row.worst = C.r(row.worst); }
    // Two pictures 0.4 s apart, from 9 m above; the main street beside them stands still.
    const flat = document.createElement('canvas').getContext('2d', {willReadFrequently: true}); flat.canvas.width = canvas.width; flat.canvas.height = canvas.height; const still = {main_street: [-103, 1500]}; for (const s of P.SHORES) still[s.id] = s.id === 'river' ? P.onRim(s.e, 1.2, -6.5) : [s.e.x + s.e.rx * 0.45, s.e.z + s.e.rz * 0.35]; still.pool = [B.x, B.z + 8]; const moves = {};
    for (const [i, [id, [x, z]]] of Object.entries(still).entries()) { if (i && i % parts !== part) continue; const y = C.floor(x, z), v = [x, y + 9, z, x, y, z - 0.5]; await C.view(v, 90000); const shot = () => { C.set(v); S.draw(); flat.drawImage(canvas, 0, 0); return flat.getImageData(0, 0, canvas.width, canvas.height).data; }, a = shot(); for (let n = 0; n < 8; n++) w.update(x, z, 0.05); const b = shot(); let n = 0; for (let q = 0; q < a.length; q += 4) if (Math.abs(a[q] - b[q]) + Math.abs(a[q + 1] - b[q + 1]) + Math.abs(a[q + 2] - b[q + 2]) > 3) n++; moves[id] = C.r(n / (a.length / 4)); }
    return {shores: out, moves};
}"""


def water(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(WATER, list(part(a)))
    ctx.close()
    still = r['moves'].pop('main_street')
    ok = all(not s['offCount'] and not s['bareCount'] and s['places'] - s['covered'] > s['places'] * 0.5 for s in r['shores'].values()) and still < 0.05 and all(v > 0.25 for v in r['moves'].values())
    return ok and bool(r['shores']) and not errors, dict(part=a.part, **r, mainStreetMoves=still, errors=errors[:3])


LIVE = """async () => {
    const w = __VH.world2, out = {}, k = w.park, v = [-100, 17, 1500, -110, 17, 1610]; await C.view(v); const M = k.kit.motion.M, list = k.kit.motion.list, was = M.slice(), far = list.map(() => 0), stops = []; let clock = 0; const train = list.find(r => r.id === 'train'), b = train.from * 12; let lx = M[b + 3], lz = M[b + 11], still = 0;
    for (let i = 0; i < 9800; i++) { w.update(v[0], v[2], 0.05); clock += 0.05; list.forEach((r, j) => { if (i % 20) return; for (let q = r.from; q < r.from + r.count; q++) far[j] = Math.max(far[j], Math.hypot(...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(e => M[q * 12 + e] - was[q * 12 + e]))); }); const d = Math.hypot(M[b + 3] - lx, M[b + 11] - lz); lx = M[b + 3]; lz = M[b + 11]; if (d < 0.001) { if (++still === 60) stops.push([Math.round(lx), Math.round(lz)]); } else still = 0; if (i % 400 === 0) await C.wait(0); }
    out.rides = Object.fromEntries(list.filter(r => !r.id.startsWith('spin')).map(r => [r.id, C.r(far[list.indexOf(r)])])); const spins = list.map((r, j) => [r.id, far[j]]).filter(r => r[0].startsWith('spin')); out.smallRides = [spins.length, C.r(Math.min(...spins.map(r => r[1])))]; out.trainStops = stops; out.stoodStill = list.filter((r, j) => far[j] < 0.05 && r.id !== 'parade').map(r => r.id);
    out.fireworks = {}; for (const h of [12, 18.9, 19.1, 23.9, 0.1, 4.9, 6]) { __VH.STATE.timeOfDay = h; for (let i = 0; i < 40; i++) w.update(v[0], v[2], 0.05); out.fireworks[h] = k.kit.show.fire.visible; }
    // Beside the track, the lines and the big wheels: boxes come and go with the cars.
    __VH.STATE.timeOfDay = 12; out.carts = {}; const B = __VH.physicsWorld.bodies; for (const [id, x, z] of [['kart', -498, 1650], ['train', 75, 2246], ['cups', -430, 1532], ['wood', 155, 2027]]) { const had = B.length; let most = 0; k.update(x, z, x, z, true, 0); const s = k.stats.bodiesMade; for (let i = 0; i < 1800; i++) { k.update(x, z, x, z, false, id === 'train' ? 0.27 : 0.05); most = Math.max(most, k.stats.carts); if (i % 400 === 0) await C.wait(0); } out.carts[id] = [most, k.stats.bodiesMade - s, B.length - had]; }
    k.update(v[0], v[2], v[0], v[2], true, 0);
    const t = w.PLACES.teleports.find(t => t.id === 'PARK'); __VH.teleportTo(t.x, t.z, t.h || 0); const p = __VH.PLAYER.body.position; out.travel = [t.x, t.z, C.r(p.x), C.r(p.z), C.r(p.y - C.floor(p.x, p.z))]; out.label = t.label; const m = (await import('/js/map2/places.js')).landmarks({world: w, language: () => 'en'}).find(l => l.key === 'wheel' && l.x === -100); out.landmark = m ? [m.name, m.arrival.x, m.arrival.z] : null; return out;
}"""


def live(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(LIVE)
    ctx.close()
    ok = all(c[0] > 0 for c in r['carts'].values()) and not r['stoodStill'] and len({tuple(s) for s in r['trainStops']}) >= 2 and r['fireworks'] == {'12': False, '18.9': False, '19.1': True, '23.9': True, '0.1': True, '4.9': True, '6': False} and r['landmark'] and abs(r['travel'][2] - r['travel'][0]) < 6
    return ok and not errors, dict(**r, errors=errors[:3])


SHOW = """async hours => {
    const w = __VH.world2, k = w.park, kit = () => k.kit, R = await import('/js/world2/park/parade.js'), out = {}, wall = [-111, 24, 1575, -111, 24, 1628], bang = k.sound.bang; let bangs = 0; k.sound.bang = far => { bangs++; return bang(far); };
    const canvas = document.getElementById('game-canvas'), flat = document.createElement('canvas').getContext('2d', {willReadFrequently: true}); flat.canvas.width = canvas.width; flat.canvas.height = canvas.height;
    // The castle alone: what shines in front of it and behind it is left out, the sun stands still.
    const shot = () => { const S0 = kit().show, hide = [...S0.meshes, kit().mover], was = hide.map(m => m.visible), t = S0.materials.map(m => m.visible); S0.materials.forEach(m => { m.visible = false; }); kit().mover.material.visible = false; C.set(wall); S.draw(); S0.materials.forEach((m, i) => { m.visible = t[i]; }); kit().mover.material.visible = true; void was; flat.drawImage(canvas, 0, 0); const a = Math.round(canvas.width * 0.35), b = Math.round(canvas.height * 0.3); return flat.getImageData(a, b, Math.round(canvas.width * 0.3), Math.round(canvas.height * 0.55)).data; };
    for (const h of hours) {
        C.hour(h); await C.view(wall, 90000); C.hour(h); for (let i = 0; i < 200; i++) w.update(wall[0], wall[2], 0.05); const F = kit().motion.parade.floats, s0 = kit().show.stats, was = F.map(f => [f.x, f.z]), b0 = s0.bursts, g0 = bangs, A = shot(); let shown = 1e9, visible = 0, beams = 0, n = 0; s0.longestPause = 0;
        for (let i = 0; i < 1200; i++) { w.update(wall[0], wall[2], 0.05); shown = Math.min(shown, kit().motion.parade.stats.shown); visible += kit().show.fire.visible; beams += kit().show.beams.visible; n++; if (i === 40) { const B = shot(); let q = 0; for (let p = 0; p < A.length; p += 4) if (Math.abs(A[p] - B[p]) + Math.abs(A[p + 1] - B[p + 1]) + Math.abs(A[p + 2] - B[p + 2]) > 8) q++; out[h] = {castleChanges: C.r(q / (A.length / 4))}; } if (i % 200 === 0) await C.wait(0); }
        Object.assign(out[h], {fireworks: C.r(visible / n), searchlights: C.r(beams / n), bursts: s0.bursts - b0, bangs: bangs - g0, longestPause: C.r(s0.longestPause), floats: shown, metres: F.map((f, i) => C.r(Math.hypot(f.x - was[i][0], f.z - was[i][1])))}); }
    // The lake by the castle: how much of its surface is lit, and how much of that moves within a second. The same place at noon has neither lanterns' light nor streaks.
    const lake = [-35, 12.2, 1702, -50, 11, 1650], part = () => { C.set(lake); S.draw(); flat.drawImage(canvas, 0, 0); return flat.getImageData(Math.round(canvas.width * 0.15), Math.round(canvas.height * 0.56), Math.round(canvas.width * 0.8), Math.round(canvas.height * 0.3)).data; };
    for (const h of [22, 12]) { C.hour(h); await C.view(lake, 90000); C.hour(h); for (let i = 0; i < 80; i++) w.update(lake[0], lake[2], 0.05); const A = part(); for (let i = 0; i < 20; i++) w.update(lake[0], lake[2], 0.05); const B = part(); let lit = 0, moves = 0, tones = new Set(), n = A.length / 4; for (let p = 0; p < A.length; p += 4) { const m = Math.max(A[p], A[p + 1], A[p + 2]), l = Math.min(A[p], A[p + 1], A[p + 2]); if (m > 90) lit++; if (m > 60 && m - l > 40) tones.add([0, 1, 2].map(i => A[p + i] > (m + l) / 2 ? 1 : 0).join('')); if (Math.abs(A[p] - B[p]) + Math.abs(A[p + 1] - B[p + 1]) + Math.abs(A[p + 2] - B[p + 2]) > 24) moves++; } out['lake' + h] = {lit: C.r(lit / n), moves: C.r(moves / n), hues: tones.size, mirroredLights: kit().show.mirror.visible}; }
    k.sound.bang = bang; return out;
}"""

YIELD = """async () => {
    const {INPUT, PLAYER, physicsWorld} = __VH, w = __VH.world2, k = w.park, P = PLAYER.body.position, R = await import('/js/world2/park/parade.js'), G = await import('/js/world2/park/land.js'), out = {}; C.hour(22); await C.view([-104, 12, 1500, -110, 12, 1540]); C.hour(22);
    const F = k.kit.motion.parade.floats, run = async n => { for (let i = 0; i < n; i++) { H.step(); if (i % 60 === 0) await C.wait(0); } }, on = (f, u, v) => [f.x + u * Math.cos(f.a) + v * Math.sin(f.a), f.z - u * Math.sin(f.a) + v * Math.cos(f.a)], rel = f => { const x = P.x - f.x, z = P.z - f.z; return [x * Math.cos(f.a) - z * Math.sin(f.a), x * Math.sin(f.a) + z * Math.cos(f.a)]; }, pick = () => F.reduce((b, f) => f.v > 0.9 && Math.abs(f.z - 1525) < Math.abs(b.z - 1525) ? f : b, F[0]);
    INPUT.joyX = INPUT.joyY = 0; H.b.position.set(-100, 60, 1380); { const y = C.floor(-100, 1392); C.car(-100, 1392, 0, 0, y); C.stop?.(); }
    // Before it: it comes up, waits, and goes on once the player has left.
    { const f = pick(), [x, z] = on(f, 0, 14); C.foot(x, z, 0, G.groundAt(x, z), false); await run(20); const a = [P.x, P.y, P.z]; await run(1500); const [u, v] = rel(f); out.before = {moved: C.r(Math.hypot(P.x - a[0], P.z - a[2])), sank: C.r(a[1] - P.y), stands: f.v === 0, metresLeft: C.r(v - R.HALF[2]), aside: C.r(u)}; const s = f.s; const [p, q] = [P.x + 9.4 * Math.cos(f.a), P.z - 9.4 * Math.sin(f.a)]; C.foot(p - 4.7 * Math.cos(f.a) * 1, q + 4.7 * Math.sin(f.a) * 1, 0, G.groundAt(p, q), false); await run(600); out.before.wentOn = C.r(((f.s - s) + R.LENGTH) % R.LENGTH); }
    // Beside it while it goes by: not touched.
    { const f = pick(), [x, z] = on(f, 2.6, 9); C.foot(x, z, 0, G.groundAt(x, z), false); await run(20); const a = [P.x, P.z], s = f.s; await run(1100); out.beside = {moved: C.r(Math.hypot(P.x - a[0], P.z - a[1])), itWent: C.r(((f.s - s) + R.LENGTH) % R.LENGTH)}; }
    // Running against its side and its back for 5 s: a wall; one can leave again.
    out.against = []; for (const [u, v, name] of [[4, 0, 'side'], [0, -6.5, 'back'], [0, 7.5, 'front']]) { const f = pick(), [x, z] = on(f, u, v); C.foot(x, z, 0, G.groundAt(x, z), false); let in_ = 9, low = 9; for (let i = 0; i < 300; i++) { C.face(f.x, f.z); INPUT.joyY = -1; H.step(); const [a, b] = rel(f); in_ = Math.min(in_, Math.max(Math.abs(a) - R.HALF[0], Math.abs(b) - R.HALF[2])); low = Math.min(low, P.y - 1.22 - C.floor(P.x, P.z, P.y)); if (i % 60 === 0) await C.wait(0); } const b0 = [P.x, P.z]; const [e, g] = on(f, u * 5, v * 5); for (let i = 0; i < 120; i++) { C.face(e, g); INPUT.joyY = -1; H.step(); } INPUT.joyY = 0; out.against.push([name, C.r(in_), C.r(low), C.r(Math.hypot(P.x - b0[0], P.z - b0[1]))]); }
    // Put on its deck: it waits and does not bear one off. Then a car left standing in the lane.
    { const f = pick(), y = f.y + 2 * R.HALF[1]; C.foot(f.x, f.z, 0, y, false); await run(30); const a = [P.x, P.z]; await run(300); out.onTop = {moved: C.r(Math.hypot(P.x - a[0], P.z - a[1])), stands: f.v === 0, over: C.r(P.y - 1.22 - y)}; C.foot(-100, 1440, 0, G.groundAt(-100, 1440), false); }
    { const f = pick(), [x, z] = on(f, 0.6, 16), b = H.b; C.car(x, z, f.a + 0.4, 0, G.groundAt(x, z), false); C.stop?.(); await run(90); const a = [b.position.x, b.position.z]; await run(1500); const dx = b.position.x - f.x, dz = b.position.z - f.z; out.car = {moved: C.r(Math.hypot(b.position.x - a[0], b.position.z - a[1])), stands: f.v === 0, metresFromMiddle: C.r(Math.hypot(dx, dz))}; }
    out.yields = k.kit.motion.parade.stats.yields; out.floatBodies = k.stats.floats; const had = physicsWorld.bodies.filter(b => b.park === -2).length; C.hour(12); __VH.STATE.timeOfDay = 12; for (let i = 0; i < 300; i++) w.update(-104, 1520, 1 / 30); out.bodiesByNightAndDay = [had, physicsWorld.bodies.filter(b => b.park === -2).length]; return out;
}"""


def show(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(480, 222))
    hours = page.evaluate(SHOW, [19.5, 0.5, 4.5, 12])
    y = page.evaluate(YIELD)
    ctx.close()
    day, lake, lake12 = hours.pop('12'), hours.pop('lake22'), hours.pop('lake12')
    night = all(r['fireworks'] == 1 and r['searchlights'] == 1 and r['bursts'] >= 55 and r['bangs'] == r['bursts'] and 0 < r['longestPause'] <= 4 and r['castleChanges'] > 0.25 and r['floats'] >= 4 and min(r['metres']) > 3 for r in hours.values())
    noon = day['fireworks'] == day['searchlights'] == day['bursts'] == day['bangs'] == day['floats'] == 0 and day['castleChanges'] < 0.02 and max(day['metres']) == 0
    waits = y['before']['moved'] < 0.05 and y['before']['stands'] and y['before']['metresLeft'] > 0.5 and y['before']['wentOn'] > 2 and y['beside']['moved'] < 0.05 and all(q[1] > 0.1 and q[2] > -0.3 and q[3] > 1.5 for q in y['against']) and y['onTop']['stands'] and y['onTop']['moved'] < 0.1 and y['car']['moved'] < 0.1 and y['car']['stands'] and y['bodiesByNightAndDay'][1] == 0
    water_ = lake['lit'] > 0.15 and lake['moves'] > 0.25 and lake['hues'] >= 5 and lake['mirroredLights'] and not lake12['mirroredLights']
    return night and noon and waits and water_ and not errors, dict(lake=lake, lakeAtNoon=lake12, night=hours, noon=day, floats=y, errors=errors[:3])


QUEUE = """async () => {
    const {INPUT, PLAYER} = __VH, P = PLAYER.body.position, G = await import('/js/world2/park/land.js'), {layout} = await import('/js/world2/park/layout.js'), {QUEUE: Q, LANE: W} = await import('/js/world2/park/things.js'), rows = [], S = () => __VH.world2.park.kit.solids; await C.view([-100, 20, 1500, -100, 18, 1560]);
    // The signs' places from the layout the worker made: this page plans it once more, from the ground as it is.
    const L = layout().items.filter(i => i[0] === 'queue');
    for (const [, x, y, z, a, args] of L) { const at = (u, v) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)], e = Q.hx - Q.gap / 2, way = [[-Q.hx - 1.4, W], [-Q.hx, W], [e, W], [e, 0], [-e, 0], [-e, -W], [e, -W], [Q.hx + 1.4, -W]].map(p => at(...p)), [sx, sz] = way[0]; await C.view([sx, y + 3, sz, x, y + 1, z]); C.foot(sx, sz, a, G.floorAt(sx, sz) ?? y); let k = 0, n = 1, step = 0, ly = P.y; for (; k < 1500 && n < way.length; k++) { const p = way[n]; C.face(...p); INPUT.joyY = -0.6; H.step(); if (Math.hypot(P.x - p[0], P.z - p[1]) < 0.35) n++; if (k > 20) step = Math.max(step, Math.abs(P.y - ly)); ly = P.y; if (k % 60 === 0) await C.wait(0); } INPUT.joyY = 0; rows.push([args.ride, args.land, n === way.length, Math.round(k / 60), C.r(step)]); }
    return rows;
}"""


def queue(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    rows = page.evaluate(QUEUE)
    ctx.close()
    return len(rows) >= 14 and all(r[2] and r[4] < 0.25 for r in rows) and not errors, dict(columns='ride, land, came through, seconds, highest step', rows=rows, errors=errors[:3])


STATION = """async () => {
    const {INPUT, PLAYER} = __VH, P = PLAYER.body.position, G = await import('/js/world2/park/land.js'), {layout} = await import('/js/world2/park/layout.js'), M = await import('/js/world2/park/machines.js'), {quays, placeOf} = await import('/js/world2/park/stations.js'), rows = []; await C.view([-100, 20, 1500, -100, 18, 1560]); layout(); M.parts();
    for (const q of quays()) for (const u of q.stairs) { const back = -q.off - q.half, end = u > 0 ? -q.hx + 1 : q.hx - 1, way = [[u, back - q.h * 2 - 1.2], [u, back - q.h * 2], [u, back + 0.75], [end, back + 0.75]].map(p => placeOf(q, ...p)), [sx, sz] = way[0]; await C.view([sx, q.y + 3, sz, q.x, q.y, q.z]); C.foot(sx, sz, 0, G.floorAt(sx, sz) ?? q.y - q.h); const from = P.y; let k = 0, n = 1, step = 0, ly = P.y, on = 0; for (; k < 1800 && n < way.length; k++) { const p = way[n]; C.face(...p); INPUT.joyY = -0.6; H.step(); if (Math.hypot(P.x - p[0], P.z - p[1]) < 0.35) { n++; if (n === 3) on = P.y; } if (k > 20) step = Math.max(step, Math.abs(P.y - ly)); ly = P.y; if (k % 60 === 0) await C.wait(0); } INPUT.joyY = 0; rows.push([q.id, n === way.length, Math.round(k / 60), C.r(on - from), C.r(P.y - on), C.r(q.h), C.r(step)]); }
    return rows;
}"""


def station(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    rows = page.evaluate(STATION)
    ctx.close()
    return len(rows) == 7 and all(r[1] and 0.5 < r[3] < r[5] + 0.35 and abs(r[4]) < 0.05 and r[6] < 0.25 for r in rows) and not errors, dict(columns='station, came through, seconds, climbed, level along the deck, height of the deck, highest step', rows=rows, errors=errors[:3])


# From the air one sees the whole park at once: these are reported, the limit is for the places one walks to.
AIR = ('plan', 'air')


def budget(a, profile):
    phone = profile.startswith('PHONE')
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390) if phone else (640, 360))
    base, rows = [], []
    page.evaluate('h => { S.scan = false; C.hour(h); }', float(a.hours.split(',')[0]))
    for name in list(hc.DOWNTOWN) + eyes(a) + list(hc.DOWNTOWN):      # downtown before and after: a machine is not equally fast all the time
        town = name in hc.DOWNTOWN
        v = page.evaluate('v => [v[0], C.floor(v[0], v[2]) + 1.7, v[2], v[3], C.floor(v[0], v[2]) + v[4], v[5]]', hc.DOWNTOWN[name]) if town else VIEWS[name]
        page.evaluate(VIEW, v)
        # Stage C: with everybody there, downtown and in the park. Before that it would measure the few frames in which they are put into their places.
        page.evaluate(WARM)
        page.evaluate('v => C.set(v)', v)
        calls, triangles = page.evaluate('() => (C.count(), C.count())')
        ms = round(page.evaluate('C.time(9)'), 1)
        (base if town else rows).append([name, calls, triangles, ms] + ([] if town else page.evaluate('() => [__VH.world2.park.stats.triangles, __VH.world2.park.stats.shade, __VH.renderer.info.memory.textures]')))
    stats = page.evaluate('() => { const s = __VH.world2.park.stats; return {vertices: s.peakVertices, overflow: s.overflow, bodies: s.peak}; }')
    ctx.close()
    worst, ms = max(r[3] for r in base), [r[3] for r in rows if r[0] not in AIR] or [0]
    ratio, plaza = max(ms) / worst, max([r[3] for r in rows if r[0] == 'plaza'] or [0]) / worst
    return (not phone or ratio <= 1.35 and plaza <= 1.25) and not stats['overflow'] and not errors, dict(profile=profile, part=a.part, columns='view, draw calls, triangles, frame ms (software renderer); triangles of the park, of its shadows; textures', downtown=base, park=rows, worstOfDowntownMs=worst, ratio=round(ratio, 2), plazaRatio=round(plaza, 2), ratioOfMedians=round(median(ms) / median(r[3] for r in base), 2), **stats, errors=errors[:3])


ARRIVE = """async () => {
    const w = __VH.world2, L = await import('/js/world2/park/plan.js'), W = []; C.set([1500, 60, -900, 1400, 40, -900]); w.prime(1500, -900); for (let i = 0; i < 3000 && w.park.state !== 'idle'; i++) { w.update(1500, -900, 1 / 60); await C.wait(1); } S.draw();
    for (const [id, a, b] of [['link', 0, 60], ['path0', 0, 160], ['path1', 30, 150], ['path7', 0, 170], ['path11', 0, 500]]) { const l = L.lineOf(id); for (let s = a; s < Math.min(b, l.len); s += 0.25) { const p = L.along(l, s); W.push([p.x, p.z]); } }
    let worst = 0, at = null, over = 0, frames = 0; const list = [], h = w.park; for (let u = 0; u < W.length - 40; u++) { const p = W[u], q = W[u + 32], y = C.floor(p[0], p[1]); C.set([p[0], y + 1.8, p[1], q[0], y + 1.5, q[1]]); const t = performance.now(); w.update(p[0], p[1], 1 / 60); const d = performance.now() - t; list.push(d); frames++; if (d > 50) over++; if (d > worst) { worst = d; at = [u, h.stats.maxStep]; } if (frames % 60 === 0) S.draw(); await C.wait(frames % 4 ? 0 : 1); }
    list.sort((a, b) => a - b); const s = h.stats; return {frames, longestUpdateMs: C.r(worst), at, over50ms: over, p99: C.r(list[Math.floor(frames * 0.99)]), park: {longestSliceMs: C.r(s.maxSliceMs), slice: s.maxStep, loadMs: Math.round(s.loadMs), worker: s.worker, bodies: s.peak, dropped: s.dropped, overflow: s.overflow, vertices: s.peakVertices, full: s.full}};
}"""


def arrive(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(ARRIVE)
    ctx.close()
    h = r['park']
    return h['longestSliceMs'] <= 50 and not h['dropped'] and not h['overflow'] and h['bodies'] <= 70 and h['worker'] and not errors, dict(**r, errors=errors[:3])


LEAVE = hc.LEAVE.replace('[-1240, 201, 747, -1279, 203, 753]', '[-100, 17, 1500, -110, 17, 1610]').replace("['hill', 'resort', 'old', 'uptown', 'cbd']", "['park', 'hill', 'resort', 'old', 'uptown', 'cbd', 'bay']").replace('w.hill.state', 'w.park.state').replace('k < 5', 'k < 4').replace('n < 3000 && [', 'n < 3000 && (n < 4 || [').replace("!== 'idle'); n++", "!== 'idle')); n++")      # a journey unloads at once; the people of a place go in the next frame
assert 'w.park.state' in LEAVE and "['park'" in LEAVE and '[-100, 17' in LEAVE and '(n < 4 ||' in LEAVE and "'idle')); n++" in LEAVE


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
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.add_init_script("localStorage.setItem('vh_settings', JSON.stringify({quality: '%s', qualityDevice: '%s'}))" % (quality, device))
    page.goto(a.url + FLAG, wait_until='commit')
    page.wait_for_function('() => navigator.serviceWorker.controller && window.__VH?.world2?.park')
    there = "() => { const w = __VH.world2, t = w.PLACES.teleports.find(t => t.id === 'PARK'); __VH.teleportTo(t.x, t.z, 0); }"
    page.evaluate(there)
    page.wait_for_function('() => __VH.world2.park.settled')
    want = sorted('./' + str(p) for p in Path('js/world2/park').glob('*.js'))
    missing = want
    for _ in range(40):
        missing = page.evaluate('async files => { const hit = await Promise.all(files.map(f => caches.match(f, {ignoreSearch: true}))); return files.filter((f, i) => !hit[i]); }', want)
        if not missing:
            break
        page.wait_for_timeout(250)
    ctx.set_offline(True)
    page.goto(a.url + FLAG, wait_until='commit')
    page.wait_for_function('() => window.__VH?.world2?.park')
    page.evaluate(there)
    page.wait_for_function('() => __VH.world2.park.settled')
    r = page.evaluate('() => { const h = __VH.world2.park; return {state: h.state, worker: h.stats.worker, trees: h.stats.trees, items: h.stats.items}; }')
    ctx.close()
    return not missing and r['state'] == 'ready' and r['trees'] > 1000 and not errors, dict(files=len(want), notCachedAfterOneVisit=missing, offline=r, errors=errors[:3])


def shots(a, profile):
    w, h = map(int, a.size.split('x'))
    ctx, page, errors, _ = session(a, profile, viewport=(w, h))
    Path(a.out).mkdir(parents=True, exist_ok=True)
    page.evaluate('() => { S.scan = false; }')
    for hour in [float(x) for x in a.hours.split(',')]:
        for name in eyes(a):
            v = VIEWS[name]
            page.evaluate('h => C.hour(h)', hour)
            page.evaluate(VIEW, v)
            data = page.evaluate("v => { for (let i = 0; i < 90; i++) __VH.world2.update(v[0], v[2], 0.05); C.set(v); S.draw(); return document.getElementById('game-canvas').toDataURL('image/jpeg', 0.92); }", v)
            (Path(a.out) / f'{name}_{profile}_{hour:g}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
    ctx.close()
    return not errors, dict(out=a.out, views=eyes(a), errors=errors[:3])


# ---- stage B: from the seat
RIDER = """() => { const w = __VH.world2, R = w.rides, P = __VH.PLAYER.body.position, B = __VH.PLAYER.body, cam = __VH.camera, Z = window.Z = {R}, dt = 1 / 30;
    Z.posts = () => [...(w.park.kit?.posts || []), ...w.wheels.list]; Z.post = k => Z.posts().find(p => p.key === k); Z.step = s => { for (let t = 0; t < s; t += dt) w.update(P.x, P.z, dt); };
    Z.load = async () => { if (!Z.posts().some(p => p.key === 'steel')) { await C.view([4, 12, 1740, 10, 12, 1745], 90000); for (let i = 0; i < 200 && !Z.post('steel'); i++) { S.tick(60); await C.wait(10); } } };
    // To its entrance, until the ride is offered.
    Z.go = async key => { R.abort(true); const far = w.wheels.list.find(p => p.key === key); if (!far) await Z.load(); const p = Z.post(key), z = p.zones[0]; await C.view([z.x, z.y + 1.6, z.z, z.x + 4, z.y + 1.5, z.z + 4], 90000); for (let i = 0; i < 1500 && !p.ready(); i++) { w.update(z.x, z.z, dt); await C.wait(20); } await C.foot(z.x, z.z, 0, z.y, false); __VH.PLAYER.group.visible = true; for (let i = 0; i < 9; i++) S.tick(33); return R.prompt?.post.key; };
    // The same button by three ways. pad: the game's own way to it, through the button for cars.
    Z.pads = []; navigator.getGamepads = () => Z.pads; const button = on => ({pressed: !!on, touched: !!on, value: on ? 1 : 0}), pad = down => ({id: 'test', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, (_, i) => button(i === down)), timestamp: performance.now()});
    Z.press = how => { if (how === 'key') { dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyF', key: 'f', bubbles: true, cancelable: true})); dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyF', key: 'f'})); } else if (how === 'touch') { const b = document.getElementById('w2-ride-main'), q = b.getBoundingClientRect(), top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); if (b.hidden || q.height < 44 || !b.contains(top)) throw Error('the button cannot be touched: ' + top?.id); b.click(); } else { Z.pads = [pad(-1)]; for (let i = 0; i < 4; i++) S.tick(33); Z.pads = [pad(3)]; S.tick(33); S.tick(33); Z.pads = [pad(-1)]; S.tick(33); Z.pads = []; S.tick(33); } };
    Z.board = async (key, how) => { const offered = await Z.go(key); if (offered !== key) return {key, offered}; Z.press(how); if (R.phase === 'line') { for (let i = 0; i < 9; i++) w.update(P.x, P.z, dt); Z.press(how); } for (let i = 0; i < 300 && R.phase !== 'ride'; i++) { w.update(P.x, P.z, dt); if (i % 10 === 0) await C.wait(0); } return {key, how, phase: R.phase, car: __VH.STATE.mode}; };
    // Where he is set down: on the floor, near a path, nothing solid round him, and his legs carry him away.
    Z.away = async inPark => { const L = await import('/js/world2/park/plan.js'), g = w.deckHeightAt(P.x, P.z, P.y) ?? w.heightAt(P.x, P.z), o = {phase: R.phase, at: [C.r(P.x), C.r(P.z)], over: C.r(P.y - 1.22 - g), collides: B.collisionResponse, near: cam.near, controls: !document.body.classList.contains('w2-riding')}; if (inPark) o.offPath = C.r(L.off(P.x, P.z, 'path')); const x = P.x, y = P.y, z = P.z; o.walked = 0; for (let k = 0; k < 6 && o.walked < 1.5; k++) { const a = __VH.PLAYER.heading + Math.PI + k * 1.05; B.position.set(x, y, z); B.velocity.setZero(); __VH.CAM.yaw = a; __VH.INPUT.joyY = -1; __VH.INPUT.joyActive = true; for (let i = 0; i < 24; i++) S.tick(33); C.stop(); o.walked = Math.max(o.walked, C.r(Math.hypot(P.x - x, P.z - z))); } return o; };
    Z.stood = (o, inPark) => o.phase === 'foot' && o.collides && o.near > 0.3 && o.controls && Math.abs(o.over) < 0.3 && o.walked >= 1.5 && (!inPark || o.offPath < -0.4);
}"""
CYCLE = """async ([keys, hows]) => { const w = __VH.world2, {R} = Z, P = __VH.PLAYER.body.position, cam = __VH.camera, rows = [], dt = 1 / 30;
    for (const [n, key] of keys.entries()) { const how = hows[n % hows.length], row = await Z.board(key, how); rows.push(row); if (row.phase !== 'ride') { row.ok = false; continue; } const was = cam.quaternion.clone(), at = cam.position.clone(); let t = 0, went = 0, turn = 0, far = 0, loose = 0, early = 0, closed = 1, k = 0, shown = 0; const body = () => __VH.PLAYER.body;
        for (; t < 420 && R.on?.P; t += dt, k++) { w.update(P.x, P.z, dt); if (!R.on?.P) break; const still = R.on.P.standing; R.view(__VH.renderer); if (!still) { went += dt; if (went > 0.2) loose = Math.max(loose, R.gate); closed = Math.min(closed, R.gate); if (R.free) early++; }
            if (k > 2) { turn = Math.max(turn, cam.quaternion.angleTo(was) * 57.3); far = Math.max(far, cam.position.distanceTo(at)); } was.copy(cam.quaternion); at.copy(cam.position); if (R.picture?.want || k % 200 === 0) { const q = cam.quaternion.clone(); S.tick(33); if (!R.on?.P) break; shown++; was.copy(cam.quaternion); at.copy(cam.position); void q; } if (k % 90 === 0) await C.wait(0);
            // Whoever does not drive is called in by "to the end"; everybody else rides the whole of it.
            if (key === 'kart' && went > 40 && !still) R.jump(); if (went > 1 && R.free) break; if (!R.on.P.standing && k % 30 === 0) { const before = R.phase; R.act(); if (R.phase !== before) early++; } }
        Object.assign(row, {seconds: Math.round(t), turnDeg: C.r(turn), metresAFrame: C.r(far), gateWhileMoving: C.r(loose), offeredWhileMoving: early, free: R.free}); if (!R.free) { row.ok = false; R.abort(true); continue; } S.tick(33); Z.press(how); for (let i = 0; i < 60 && R.phase !== 'foot'; i++) w.update(P.x, P.z, dt); for (let i = 0; i < 10; i++) { S.tick(33); await C.wait(3); }
        const post = Z.post(key), inPark = !w.wheels.list.includes(post); row.picture = post.def.photo ? R.hud.photoOpen && !!R.hung : null; if (R.hud.photoOpen) R.hud.photo(null); row.after = await Z.away(inPark); row.ok = Z.stood(row.after, inPark) && row.car !== 'CAR' && turn < 14 && loose < 0.1 && !early && row.picture !== false; }
    return rows; }"""
RIDES_OF_ALL = ['steel', 'seaside', 'mine', 'cups', 'wood', 'harbour', 'drop', 'swing', 'flume', 'wheel', 'ship', 'kart', 'train', 'carousel', 'slides', 'bumper', 'family', 'tubes']
# The cable car: in through the door on foot, with eyes, hands and the plates in the cabin, out again at the other end.
CABLE = """async () => { const w = __VH.world2, P = __VH.PLAYER.body.position, W = (await import('/js/world2/hill/ride.js')).waiting(0), out = {}; await C.view([W[0], 20, W[1], W[0] + 3, 20, W[1]], 90000); for (let i = 0; i < 1500 && !w.hill?.kit?.open; i++) { w.update(W[0], W[1], 1 / 30); await C.wait(20); } const H = w.hill.ride, A = H.now; P.set(W[0], C.floor(W[0], W[1]) + 1.22, W[1]); __VH.PLAYER.group.visible = true; let t = 0; const put = (x, y, z) => { P.set(x, y, z); __VH.PLAYER.body.velocity.setZero(); };
    for (; t < 90 && H.inside < 0; t += 1 / 30) { w.update(P.x, P.z, 1 / 30); for (let i = 0; i < 10 && H.inside < 0; i++) { const k = i * 6; if (H.at[i] === 0 && A[k + 5] > 0.95) { put(A[k] - 0.3 * A[k + 4], A[k + 1] + 1.22, A[k + 2] + 0.3 * A[k + 3]); w.update(P.x, P.z, 1 / 30); } } }
    out.inside = H.inside; for (let i = 0; i < 40; i++) { S.tick(33); await C.wait(5); } const Q = Z.R.stand; out.body = Q.on && __VH.PLAYER.group.visible; out.parts = Z.R.seat.meshes?.length || 0; out.near = __VH.camera.near; let held = 0; for (let y = 0; y < 8; y++) { __VH.CAM.yaw = y * Math.PI / 4; for (let i = 0; i < 24; i++) S.tick(33); held = Math.max(held, Q.hold.L, Q.hold.R); } out.held = C.r(held);
    for (t = 0; t < 400 && H.inside >= 0; t += 1 / 30) { w.update(P.x, P.z, 1 / 30); const k = H.inside * 6; if (H.at[H.inside] === 1 && A[k + 5] > 0.95) { const s = A[k + 4], c = A[k + 3]; put(A[k] - s * 1.5, A[k + 1] + 1.22, A[k + 2] + c * 1.5); w.update(P.x, P.z, 1 / 30); } } for (let i = 0; i < 6; i++) S.tick(33); out.out = H.inside < 0; out.closed = !Q.on && __VH.camera.near > 0.3; out.ok = out.inside >= 0 && out.body && out.parts > 0 && out.near < 0.15 && out.held > 0.6 && out.out && out.closed; return out; }"""


def ride(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(480, 300))
    page.evaluate(RIDER)
    k, n = part(a)
    names = (a.view.split(',') if a.view else RIDES_OF_ALL)[k::n]
    hows = ['key', 'touch', 'pad']
    rows = page.evaluate(CYCLE, [names, hows[k % 3:] + hows[:k % 3]])
    if k == 0 and not a.view:
        rows.append(dict(key='cable', **page.evaluate(CABLE)))
    ctx.close()
    return bool(rows) and all(r.get('ok') for r in rows) and not errors, dict(part=a.part, rows=rows, errors=errors[:3])


SPINS = """async ([part, parts]) => { await Z.load(); const {R} = Z, w = __VH.world2, P = __VH.PLAYER.body.position, rows = [], keys = Z.posts().filter(p => p.key.startsWith('spin')).map(p => p.key).filter((_, i) => i % parts === part), hows = ['touch', 'key', 'pad']; for (const [n, key] of keys.entries()) { const how = hows[n % 3], r = await Z.board(key, how); rows.push(r); if (r.phase !== 'ride') { r.ok = false; continue; } Z.step(11); S.tick(33); r.moves = !R.on.P.standing; r.hidden = R.hides() >= 0; R.jump(); for (let i = 0; i < 150 && !R.free; i++) w.update(P.x, P.z, 1 / 30); r.free = R.free; S.tick(33); Z.press(how); for (let i = 0; i < 60 && R.phase !== 'foot'; i++) w.update(P.x, P.z, 1 / 30); S.tick(33); r.after = await Z.away(true); r.ok = r.moves && r.hidden && r.free && Z.stood(r.after, true); } return rows; }"""


def spins(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 200))
    page.evaluate(RIDER)
    rows = page.evaluate(SPINS, list(part(a)))
    ctx.close()
    bad = [r for r in rows if not r['ok']]
    return bool(rows) and not bad and not errors, dict(part=a.part, rides=len(rows), bad=bad, example=rows[:1], errors=errors[:3])


CUT = """async () => { const w = __VH.world2, {R} = Z, P = __VH.PLAYER.body.position, out = {}, T = w.PLACES.teleports.find(t => t.id === 'PARK'), clean = () => ({phase: R.phase, parts: !!R.seat.on, mates: R.mates.stats.shown, hides: R.hides(), key: sessionStorage.getItem('vh_park_ride')});
    const go = (x, z, h = 0) => { __VH.teleportTo(x, z, h); for (let i = 0; i < 6; i++) S.tick(33); };
    for (const [name, key, seconds] of [['while it runs', 'wood', 40], ['before it starts', 'steel', 2], ['at the top of the tower', 'drop', 33], ['in the kart', 'kart', 20]]) { await Z.board(key, 'key'); Z.step(seconds); S.tick(33); go(T.x, T.z, T.h); out['journey ' + name] = {...clean(), ...await Z.away(false), there: Math.hypot(P.x - T.x, P.z - T.z) < 12}; }
    await Z.go('cups'); Z.press('key'); if (R.phase === 'line') Z.press('key'); w.update(P.x, P.z, 1 / 30); go(T.x, T.z, T.h); out['journey while getting on'] = {...clean(), ...await Z.away(false), there: true};
    // So far that the park goes, and with it the ride.
    await Z.board('steel', 'key'); Z.step(30); go(140, 24); for (let i = 0; i < 400 && w.park.state !== 'idle'; i++) { w.update(P.x, P.z, 1 / 30); await C.wait(2); } out['journey far away'] = {...clean(), ...await Z.away(false), there: w.park.state === 'idle'};
    await Z.board('swing', 'key'); Z.step(34); S.tick(33); const high = P.y, gl = __VH.renderer.getContext().getExtension('WEBGL_lose_context'), c = __VH.renderer.domElement; await new Promise(r => { c.addEventListener('webglcontextlost', () => setTimeout(r, 30), {once: true}); gl.loseContext(); }); out['graphics lost'] = {...clean(), high: C.r(high)}; await new Promise(r => { c.addEventListener('webglcontextrestored', () => setTimeout(r, 30), {once: true}); gl.restoreContext(); }); for (let i = 0; i < 300 && w.park.state !== 'ready'; i++) { S.tick(33); await C.wait(20); } Object.assign(out['graphics lost'], await Z.away(true), {there: w.park.state === 'ready'});
    // Where he sits when the page is loaded anew.
    await Z.board('ship', 'key'); Z.step(40); out.exit = Z.post('ship').out; out.kept = sessionStorage.getItem('vh_park_ride'); return out; }"""
AGAIN = """async () => { for (let i = 0; i < 6; i++) S.tick(33); const P = __VH.PLAYER.body.position; return {phase: __VH.world2.rides.phase, at: [P.x, P.z], key: sessionStorage.getItem('vh_park_ride'), ...await Z.away(true)}; }"""


def cut(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(480, 300))
    page.evaluate(RIDER)
    out = page.evaluate(CUT)
    exit_ = out.pop('exit')
    kept = out.pop('kept')
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2')
    page.wait_for_function('!!__VH.PLAYER.mixer')
    page.evaluate(tc.HELPERS)
    page.evaluate(tb.SETUP)
    page.evaluate(HELP)
    page.evaluate(RIDER)
    again = page.evaluate(AGAIN)
    ctx.close()
    near = abs(again['at'][0] - exit_[0]) + abs(again['at'][1] - exit_[2]) < 3
    ok = all(r['phase'] == 'foot' and not r['parts'] and not r['mates'] and r['hides'] < 0 and not r['key'] and r['there'] and r['walked'] >= 1.5 and r['collides'] and r['near'] > 0.3 and r['controls'] for r in out.values())
    return ok and bool(kept) and near and again['phase'] == 'foot' and again['walked'] >= 1.5 and not errors, dict(rows=out, reload=again, exit=exit_, errors=errors[:3])


# A machine that others use too is slow for seconds at a time: downtown and the seats alike are measured five times with a pause between, the best counts.
BEST = """async () => { const A = []; for (let i = 0; i < 5; i++) { A.push(C.time(3)); await C.wait(200); } return Math.min(...A); }"""
SIT = """async ([key, seconds]) => { const r = await Z.board(key, 'key'); if (r.phase !== 'ride') return null; for (let t = 0; t < seconds; t += 2) { Z.step(2); await C.wait(20); } for (let i = 0; i < 40; i++) S.tick(33); C.count(); const [calls, triangles] = C.count(), ms = await (BEST)(), q = Z.R.seat; return [key, calls, triangles, C.r(ms), q.stats.triangles, q.stats.meshes, __VH.renderer.info.memory.textures, C.r(q.stats.maxMs), C.r(Z.R.photo.stats.ms)]; }""".replace("BEST", BEST)
WHEN = dict(steel=36, wood=34, family=22, mine=34, flume=70, train=70, wheel=60, carousel=24, drop=34, ship=34, swing=34, cups=30, kart=16, bumper=24, slides=14, tubes=40, seaside=50, harbour=50)


def seats(a, profile):
    phone = profile.startswith('PHONE')
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390) if phone else (640, 360))
    page.evaluate(RIDER)
    base, rows = [], []
    page.evaluate('() => { S.scan = false; C.hour(16); }')

    def downtown():
        for name in hc.DOWNTOWN:
            v = page.evaluate('v => [v[0], C.floor(v[0], v[2]) + 1.7, v[2], v[3], C.floor(v[0], v[2]) + v[4], v[5]]', hc.DOWNTOWN[name])
            page.evaluate(VIEW, v)
            calls, triangles = page.evaluate('() => (C.count(), C.count())')
            base.append([name, calls, triangles, round(page.evaluate(BEST), 1)])
    downtown()
    for key in (a.view.split(',') if a.view else list(WHEN))[part(a)[0]::part(a)[1]]:
        rows.append(page.evaluate(SIT, [key, WHEN[key]]) or [key, None, None, 1e9])
    page.evaluate('() => Z.R.abort(true)')
    downtown()
    ctx.close()
    worst, ms = max(r[3] for r in base), max(r[3] for r in rows)
    return (not phone or ms / worst <= 1.25) and not errors, dict(profile=profile, part=a.part, columns='ride, draw calls, triangles, frame ms (software renderer), triangles and meshes of the inside, textures, longest slice of building it (ms), time of the picture (ms)', downtown=base, rides=rows, worstOfDowntownMs=worst, ratio=round(ms / worst, 2), errors=errors[:3])


# Frames for a film: key:seconds to wait:seconds to film:pitch, 15 a second.
FILM = """async ([key, wait, seconds, pitch, arms]) => { if (Z.R.on?.post.key !== key) { const r = await Z.board(key, 'key'); if (r.phase !== 'ride') throw Error(JSON.stringify(r)); await C.wait(1500); } for (let t = 0; t < wait; t += 2) { Z.step(Math.min(2, wait - t)); await C.wait(5); } const out = [], c = document.getElementById('game-canvas'); if (arms) dispatchEvent(new KeyboardEvent('keydown', {code: 'Space'})); for (let i = 0; i < seconds * 30; i++) { if (pitch !== null) Z.R.turnHead(0, pitch); S.tick(33.33); if (i % 2 === 0) { out.push(c.toDataURL('image/jpeg', 0.9)); await C.wait(0); } } dispatchEvent(new KeyboardEvent('keyup', {code: 'Space'})); return out; }"""


def film(a, profile):
    out, (w, h), n = Path(a.out), map(int, a.size.split('x')), 0
    out.mkdir(parents=True, exist_ok=True)
    ctx, page, errors, _ = session(a, profile, viewport=(w, h))
    page.evaluate(RIDER)
    page.evaluate('h => { S.scan = false; C.hour(h); }', float(a.hours.split(',')[0]))
    for i, clip in enumerate(a.view.split(',')):
        key, wait, seconds, pitch, arms = (clip.split(':') + ['', ''])[:5]
        for j, d in enumerate(page.evaluate(FILM, [key, float(wait), float(seconds), float(pitch) if pitch else None, bool(arms)])):
            (out / f'{part(a)[0]:02d}_{i:02d}_{key}_{j:04d}.jpg').write_bytes(base64.b64decode(d.split(',')[1]))
            n += 1
    ctx.close()
    return not errors, dict(frames=n, errors=errors[:3])



# ---- stage C: visitors, staff and lines
WARM = """async () => { const most = 60000, w = __VH.world2, P = __VH.PLAYER.body.position, t0 = performance.now(), s = w.people.stats; let n = 0, seen = 0; while (performance.now() - t0 < most && seen < 40) { w.update(P.x, P.z, 1 / 20); if (++n % 5 === 0) { w.people.attach(__VH.renderer, __VH.camera); await C.wait(1); } if (w.people.city?.state === 'ready' && !w.people.city.order.length && s.total > 10 && s.arrivedMs) seen++; } return seen >= 40; }"""
LINE = """async ([keys, hows]) => { const w = __VH.world2, R = w.rides, P = __VH.PLAYER.body.position, B = __VH.PLAYER.body, rows = [], dt = 1 / 30, F = () => { __VH.PLAYER.updatePlayer(dt); w.update(P.x, P.z, dt); }, FC = await import('/js/world2/park/folk.js');
    const warm = WARM, ready = async key => { const o = await Z.go(key); await warm(); for (let i = 0; i < 400 && !R.prompt?.post.line?.(R.prompt.zone); i++) { F(); if (i % 20 === 0) await C.wait(1); } return o === key && !!R.prompt?.post.line?.(R.prompt.zone); };
    let clear = null; for (const [n, key] of keys.entries()) { const how = hows[n % hows.length], row = {key, how}; rows.push(row); if (!await ready(key)) { row.ok = false; row.offered = R.prompt?.post.key || null; continue; } clear ||= FC.createClear(w.park.kit.solids); const l = w.park.folk.visitors.lines.find(l => l.ride === key); row.people = l.q.length;
        // 1. All the way: it moves up, through no fence, and then he sits.
        Z.press(how); row.joined = R.phase === 'line'; let t = 0, jump = 0, wall = 0, moved = 0, ahead = 99, x = P.x, z = P.z, grew = 0, off = 0; for (; t < 30 && R.phase === 'line'; t += dt) { F(); if (R.phase !== 'line') break; const d = Math.hypot(P.x - x, P.z - z); jump = Math.max(jump, d); moved += d; if (t > 1 && !clear(P.x, P.z, P.y - 1.22, 0.1)) wall++; off = Math.max(off, Math.abs(P.y - 1.22 - C.floor(P.x, P.z, P.y))); x = P.x; z = P.z; const me = w.park.folk.visitors.me, a = l.q.findIndex(q => q.player); if (a > ahead) grew++; ahead = a; if (Math.round(t / dt) % 30 === 0) await C.wait(0); }
        row.seconds = C.r(t); row.metres = C.r(moved); row.longestStep = C.r(jump); row.throughFence = wall; row.overtaken = grew; row.offFloor = C.r(off); for (let i = 0; i < 300 && R.phase === 'in'; i++) { w.update(P.x, P.z, dt); if (i % 10 === 0) await C.wait(0); } row.sits = R.phase === 'ride'; row.left = !l.q.some(q => q.player); R.abort(true); for (let i = 0; i < 30; i++) F();
        // 2. Express pass.
        if (await ready(key)) { Z.press(how); for (let i = 0; i < 6; i++) F(); row.shown = R.hud.E.main.textContent; Z.press(how); let k = 0; for (; k < 300 && R.phase !== 'ride'; k++) { w.update(P.x, P.z, dt); if (k % 10 === 0) await C.wait(0); } row.express = R.phase === 'ride' ? C.r(k * dt) : null; R.abort(true); for (let i = 0; i < 30; i++) F(); }
        // 3. Out of it: by the button, then by walking off.
        if (await ready(key)) { Z.press('key'); for (let i = 0; i < 60; i++) F(); R.hud.E.skip.click(); row.button = R.phase === 'foot' && B.collisionResponse; for (let i = 0; i < 60; i++) F(); }
        if (await ready(key)) { Z.press('key'); for (let i = 0; i < 45; i++) F(); __VH.INPUT.joyY = -1; __VH.INPUT.joyActive = true; for (let i = 0; i < 30 && R.phase === 'line'; i++) F(); row.walked = R.phase === 'foot' && B.collisionResponse; C.stop(); }
        row.ok = row.joined && row.sits && row.left && row.seconds <= 25.1 && row.seconds > 1 && !row.throughFence && row.longestStep < 0.5 && row.offFloor < 0.4 && row.express !== null && row.express < 6 && row.button && row.walked; }
    // A journey and a car out of the line.
    if (await ready(keys[0])) { Z.press('key'); const T = w.PLACES.teleports.find(t => t.id === 'PARK'); F(); __VH.teleportTo(T.x, T.z, T.h); for (let i = 0; i < 6; i++) S.tick(33); rows.push({key: 'journey', ok: R.phase === 'foot' && B.collisionResponse && Math.hypot(P.x - T.x, P.z - T.z) < 12}); }
    if (await ready(keys[0])) { Z.press('key'); F(); const was = __VH.STATE.mode; __VH.STATE.mode = 'CAR'; R.update(dt); rows.push({key: 'car', ok: R.phase === 'foot' && B.collisionResponse}); __VH.STATE.mode = was; }
    return rows; }""".replace('WARM', WARM)
LINES_OF_ALL = ['steel', 'wheel', 'carousel', 'drop', 'bumper', 'cups', 'swing', 'ship', 'flume', 'mine', 'wood', 'family', 'kart', 'slides']


def line(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(480, 300))
    page.evaluate(RIDER)
    page.evaluate('() => { S.scan = false; C.hour(15); }')
    k, n = part(a)
    hows = ['key', 'touch', 'pad']
    rows = page.evaluate(LINE, [(a.view.split(',') if a.view else LINES_OF_ALL)[k::n], hows[k % 3:] + hows[:k % 3]])
    ctx.close()
    return bool(rows) and all(r.get('ok') for r in rows) and not errors, dict(part=a.part, longestWait=max(r.get('seconds', 0) for r in rows), rows=rows, errors=errors[:3])


FOLK = """async ([hour, x, z]) => { const w = __VH.world2, P = __VH.PLAYER.body.position, warm = WARM, y = C.floor(x, z); C.hour(hour); await C.view([x, y + 2, z, x + 8, y + 1.5, z + 9], 90000); const ok = await warm(), K = w.park.folk, A = w.people.city.crowd.people, o = {hour, people: w.people.stats.total, ready: ok, staff: {}, watching: 0, up: 0, scream: 0, seats: 0, most: 0, sky: 0, kerb: 0, queue: 0, moved: K.visitors.stats.moved};
    for (let i = 0; i < 900; i++) { w.update(P.x, P.z, 1 / 20); if (i % 3 === 0) { S.scan = false; w.people.attach(__VH.renderer, __VH.camera); const r = K.riders.stats; o.up = Math.max(o.up, r.up); if (r.scream > 0) o.scream++; o.most = Math.max(o.most, r.shown); o.sky = Math.max(o.sky, A.filter(p => p.held?.sky).length); o.kerb = Math.max(o.kerb, A.filter(p => p.held?.kerb).length); } if (i % 30 === 0) await C.wait(0); }
    for (const p of A) if (p.staff) o.staff[p.staff] = (o.staff[p.staff] || 0) + 1; o.children = A.filter(p => p.small).length; o.things = A.filter(p => p.carry).length; o.drawnThings = K.carry.stats.shown; o.riders = K.seats.seats?.filter(s => s.who).length; o.queue = K.visitors.lines.reduce((n, l) => n + l.q.length, 0); o.moved = K.visitors.stats.moved - o.moved; o.stats = {...K.visitors.stats}; o.draws = w.people.stats.draws; return o; }""".replace('WARM', WARM)


def folk(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(480, 300))
    page.evaluate('() => { S.scan = false; }')
    day, night = page.evaluate(FOLK, [15, 24, 1734]), page.evaluate(FOLK, [20, -100, 1520])
    gate, tower = page.evaluate(FOLK, [11, -99, 1415]), page.evaluate(FOLK, [16, -343, 1750])
    ctx.close()
    share = lambda o: o['children'] / max(1, o['people'])      # noqa: E731
    ok = (all(o['ready'] and o['staff'] and o['draws'] <= 24 for o in (day, night, gate, tower)) and day['queue'] >= (3 if 'LOW' in profile else 8) and day['moved'] > 0 and day['most'] > 0 and day['children'] > 0 and day['things'] > 0 and day['staff'].get('operator') and gate['staff'].get('gate')
          and night['kerb'] >= 2 and night['sky'] + night['kerb'] >= 4 and max(day['up'], tower['up']) > 0 and max(day['scream'], tower['scream']) > 0 and share(night) <= share(tower) + 0.02)
    return bool(ok) and not errors, dict(steel=day, mainStreetAtNight=night, gateInTheMorning=gate, tower=tower, errors=errors[:3])


# The same place, seed, bodies and steps with crowd.js and react.js of the merge base and of the head.
CITIES = r"""async ([id, x, z]) => { const st = await G.go(id, x, z), k = G.P.city, me = G.at(), now = await import('/js/world2/people/crowd.js'), was = await import('/js/world2/people_base/crowd.js'), nv = await import('/js/world2/people/nav.js'), place = {...k.place, crossings: k.place.crossings.map(c => ({...c, go: () => true}))}; void st;
    const go = M => { const nav = nv.createNav(place), C = M.createCrowd({place, nav, clips: k.clips, seed: 23, inside: 60, extra: 50, edge: 20}); for (const [b, body] of [...k.bodies].sort((a, b) => a[0] < b[0] ? -1 : 1)) C.bodies.set(b, body); const out = [], m = C.me; m.on = true; for (let i = 0; i < 1400; i++) { const a = i / 1400 * 6.283; m.x = me.x + 7 * Math.sin(a); m.z = me.z + 7 * Math.cos(a) - 7; m.y = me.y; m.vx = 0.9 * Math.cos(a); m.vz = -0.9 * Math.sin(a); nav.work(i ? 50 : 5000, m.x, m.z, 64); C.setNight(i > 700 ? 1 : 0); C.update(1 / 30, 60); if (i % 50 === 49) out.push(C.people.map(p => [p.id, p.v, p.x, p.y, p.z, p.yaw, p.a?.name, p.mode, p.act, p.t].join())); } return {text: JSON.stringify(out), n: C.people.length}; };
    const a = go(now), b = go(was); return {city: id, people: a.n, samples: 28, same: a.text === b.text, characters: a.text.length}; }"""


def cities(a, profile):
    import people_walk_check as walk
    base, rows = gc.merge_base(), []
    files = subprocess.run(['git', 'ls-tree', '--name-only', base, 'js/world2/people/'], capture_output=True, text=True, check=True).stdout.split()
    new = a.browser.new_context

    def patched(**kw):
        c = new(**kw)
        for f in files:
            body = subprocess.check_output(['git', 'show', base + ':' + f])
            c.route('**/' + f.replace('/people/', '/people_base/'), lambda route, request=None, *, b=body: route.fulfill(body=b, content_type='text/javascript'))
        return c
    a.browser.new_context = patched
    try:
        ctx, page, errors, _ = walk.session(a, profile)
    finally:
        a.browser.new_context = new
    names = (a.view.split(',') if a.view else walk.CITIES)[part(a)[0]::part(a)[1]]
    for c in names:
        rows.append(page.evaluate(CITIES, [c, *walk.PLACES[c][0]]))
    ctx.close()
    return bool(rows) and all(r['same'] and r['people'] > 20 for r in rows) and not errors, dict(base=base[:9], rows=rows, errors=errors[:3])


CROWDED = dict(plaza=[-98, None, 1560, -112, None, 1600], street=[-100, None, 1470, -106, None, 1600], line=[26, None, 1722, 16, None, 1733], deck=[36, 13.2, 1750, 28, 11.5, 1745], wheel=[256, None, 1648, 240, None, 1640], fairy=[-276, None, 1606, -262, None, 1598])


def crowded(a, profile):
    phone = profile.startswith('PHONE')
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390) if phone else (640, 360))
    page.evaluate(RIDER)
    page.evaluate('h => { S.scan = false; C.hour(h); }', float(a.hours.split(',')[0]))
    base, rows = [], []
    best = BEST

    def look(name, v):
        v = page.evaluate('v => [v[0], v[1] ?? C.floor(v[0], v[2]) + 1.7, v[2], v[3], v[4] ?? C.floor(v[3], v[5]) + 1.5, v[5]]', v)
        page.evaluate(VIEW, v)
        warm = page.evaluate(WARM)
        page.evaluate('v => C.set(v)', v)
        calls, triangles = page.evaluate('() => (C.count(), C.count())')
        return [name, calls, triangles, round(page.evaluate(best), 1), *page.evaluate('() => [__VH.world2.people.stats.total, __VH.world2.people.stats.drawn, __VH.world2.people.stats.draws, __VH.world2.people.stats.triangles, __VH.renderer.info.memory.textures, C.r(__VH.world2.people.stats.ms)]'), warm]
    town = lambda: [base.append(look(n, [v[0], None, v[2], v[3], None, v[5]])) for n, v in hc.DOWNTOWN.items()]      # noqa: E731
    town()
    for name in (a.view.split(',') if a.view else CROWDED):
        rows.append(look(name, CROWDED[name]))
    page.evaluate('async () => { await Z.go("steel"); }')
    page.evaluate(WARM)
    rows.append(page.evaluate("async () => { const w = __VH.world2, P = __VH.PLAYER.body.position; Z.press('key'); for (let i = 0; i < 200; i++) { __VH.PLAYER.updatePlayer(1 / 30); w.update(P.x, P.z, 1 / 30); } for (let i = 0; i < 4; i++) S.tick(33); C.count(); const [c, t] = C.count(), ms = await (BEST)(), s = w.people.stats; return ['standing in the line: ' + w.rides.phase, c, t, C.r(ms), s.total, s.drawn, s.draws, s.triangles, __VH.renderer.info.memory.textures, C.r(s.ms), true]; }".replace('BEST', best)))
    rows.append(page.evaluate("async () => { const w = __VH.world2, P = __VH.PLAYER.body.position; Z.press('key'); for (let i = 0; i < 300 && w.rides.phase !== 'ride'; i++) { w.update(P.x, P.z, 1 / 30); await C.wait(5); } Z.step(36); for (let i = 0; i < 20; i++) S.tick(33); C.count(); const [c, t] = C.count(), ms = await (BEST)(), s = w.people.stats; return ['in the seat: ' + w.rides.phase, c, t, C.r(ms), s.total, s.drawn, s.draws, s.triangles, __VH.renderer.info.memory.textures, C.r(s.ms), true]; }".replace('BEST', best)))
    page.evaluate('() => Z.R.abort(true)')
    town()
    ctx.close()
    worst, ratios = max(r[3] for r in base), {}
    for r in rows:
        ratios[r[0]] = round(r[3] / worst, 2)
    limit = {n: 1.25 if n in ('plaza', 'line') or ':' in n else 1.35 for n in ratios}      # the spec: plaza, a line, riding; then every other view
    return (not phone or all(ratios[n] <= limit[n] for n in ratios)) and all(r[-1] for r in rows + base) and not errors, dict(profile=profile, columns='view, draw calls, triangles, frame ms (software renderer), people, of them drawn, their draws and triangles, textures, ms of their step, all had come', downtown=base, park=rows, worstOfDowntownMs=worst, ratios=ratios, limits=limit, errors=errors[:3])


# Frames of a line getting into its ride, 15 a second: --view key, --size, --hours, seconds in --part as 0/n.
BOARD = """async ([v, seconds, wait, ride]) => { const w = __VH.world2, warm = WARM, P = __VH.PLAYER.body.position, out = [], c = document.getElementById('game-canvas'); const set = k => { const a = v[0], b = v[1] || a; C.set(a.map((q, i) => q + (b[i] - q) * k * k * (3 - 2 * k))); }; await C.view(v[0], 90000); await warm(); for (let t = 0; t < wait; t += 1 / 30) { w.update(P.x, P.z, 1 / 30); if (Math.round(t * 30) % 30 === 0) await C.wait(0); }
    const l = ride && w.park.folk.visitors.lines.find(l => l.ride === ride); for (const open of l ? [false, true] : []) for (let i = 0; i < 4000 && (l.state === 'open') !== open; i++) { w.update(P.x, P.z, 1 / 30); if (i % 30 === 0) await C.wait(0); }
    for (let i = 0; i < seconds * 30; i++) { set(Math.min(1, i / (seconds * 30))); w.update(P.x, P.z, 1 / 30); if (i % 2 === 0) { set(Math.min(1, i / (seconds * 30))); S.draw(); out.push(c.toDataURL('image/jpeg', 0.9)); await C.wait(0); } } return out; }""".replace('WARM', WARM)


def boarding(a, profile):
    out, (w, h), n = Path(a.out), map(int, a.size.split('x')), 0
    out.mkdir(parents=True, exist_ok=True)
    ctx, page, errors, _ = session(a, profile, viewport=(w, h))
    page.evaluate('h => { S.scan = false; C.hour(h); }', float(a.hours.split(',')[0]))
    for i, clip in enumerate(json.loads(a.view)):      # [[from, to], seconds, seconds before, the ride whose next stop it then waits for]
        for j, d in enumerate(page.evaluate(BOARD, clip)):
            (out / f'{part(a)[0]:02d}_{i:02d}_{j:04d}.jpg').write_bytes(base64.b64decode(d.split(',')[1]))
            n += 1
    ctx.close()
    return not errors, dict(frames=n, errors=errors[:3])


# ---- stage D: things to do, sound
# Y.hero: the three ways to the same button; Y.pad: one button of the pad while an activity has it (play.js reads the pad itself).
PLAYER_ = """async () => { const w = __VH.world2, P = __VH.PLAYER.body.position, R = Z.R, Y = window.Y = {R, W: w.park.wallet, get play() { return R.play; }, get plays() { return w.park.kit?.plays || []; }}; await Z.load(); for (let i = 0; i < 400 && !Y.plays.length; i++) { S.tick(60); await C.wait(10); } S.scan = false;
    Y.run = async s => { const n = Math.round(s * 30); for (let i = 0; i < n; i++) { if (i >= n - 1 || i % 45 === 22) S.tick(33.4); else w.update(P.x, P.z, 1 / 30); if (i % 15 === 0) await C.wait(0); } };
    Y.key = code => { dispatchEvent(new KeyboardEvent('keydown', {code, bubbles: true, cancelable: true})); dispatchEvent(new KeyboardEvent('keyup', {code})); };
    const button = on => ({pressed: !!on, touched: !!on, value: on ? 1 : 0}); Y.pad = n => { const set = d => { Z.pads = [{id: 'test', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, (_, i) => button(i === d)), timestamp: performance.now()}]; w.update(P.x, P.z, 1 / 30); }; set(-1); set(n); set(-1); Z.pads = []; w.update(P.x, P.z, 1 / 30); };
    Y.tap = el => { const q = el.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2, top = document.elementFromPoint(x, y); if (q.height < 40 || !el.contains(top)) throw Error('cannot be touched: ' + (el.id || el.textContent) + ' under ' + (top?.id || top?.className)); el.click(); };
    Y.main = how => how === 'pad' ? Y.pad(0) : how === 'touch' ? Y.tap(document.getElementById('w2-ride-main')) : Y.key('KeyF');
    Y.pick = (n, how) => { const M = Y.play.panel, L = [...M.E.root.querySelectorAll('button')].filter(b => b.offsetParent); if (how === 'touch') return Y.tap(L[n]); if (how === 'pad') { for (let i = 0; i < n; i++) Y.pad(13); return Y.pad(0); } Y.key('Digit' + (n + 1)); };
    Y.off = how => { if (how === 'pad') Y.pad(1); else if (how === 'touch') Y.tap(Y.play.panel.menuOpen ? [...Y.play.panel.E.root.querySelectorAll('button')].filter(b => b.offsetParent).at(-1) : document.getElementById('w2-ride-skip')); else Y.key('KeyE'); };
    Y.to = async p => { const z = p.zones[0], y = z.y ?? C.floor(z.x, z.z); await C.view([z.x, y + 1.6, z.z, z.x + 4, y + 1.5, z.z + 4], 90000); await C.foot(z.x, z.z, 0, y, false); __VH.PLAYER.group.visible = true; for (let i = 0; i < 12 && R.prompt?.post !== p; i++) { w.update(P.x, P.z, 1 / 30); if (i % 4 === 3) S.tick(33); } return R.prompt?.post === p; };
    Y.begin = async (p, how = 'key') => { const offered = await Y.to(p); S.tick(33); if (!offered) return false; Z.press(how); for (let i = 0; i < 90 && !(Y.play.step === 'run' && Y.play.fade < 0.02); i++) { w.update(P.x, P.z, 1 / 30); if (i % 8 === 0) { S.tick(33); await C.wait(4); } } return Y.play.on === p; };
    Y.end = async () => { for (let i = 0; i < 60 && R.phase === 'play'; i++) w.update(P.x, P.z, 1 / 30); S.tick(33); S.tick(33); return {phase: R.phase, left: !Y.play.on}; };
    Y.cash = v => { __VH.STATE.cash = v; }; Y.fresh = () => { __VH.SAVE.park = undefined; }; Y.near = (id, n = 0) => Y.plays.filter(p => p.id === id)[n]; return Y.plays.length; }"""


def playing(a, profile, viewport=(844, 390)):
    ctx, page, errors, _ = session(a, profile, viewport=viewport)
    page.evaluate(RIDER)
    page.evaluate(PLAYER_)
    return ctx, page, errors


MONEY = """async () => { const o = {}, W = Y.W, R = Y.R, kept = () => JSON.parse(localStorage.getItem(globalThis.__VH_W2_ACTIVE ? 'vh_save_w2' : 'vh_save'));
    // A save from before this stage: nothing of the park in it, and nothing of it is lost.
    const S0 = __VH.SAVE, before = JSON.stringify({...S0, park: undefined, cash: 0}); o.old = {hadNone: !('park' in S0) || S0.park !== undefined, cash: W.cash, stamps: W.stamps.length, pass: W.pass};
    Y.fresh(); Y.cash(100); const r = await Z.board('cups', 'key'); o.ticket = {phase: r.phase, cash: W.cash, fare: W.fare('cups'), pass: W.pass}; R.abort(true);
    // Too little: aboard all the same, with a pass for nothing; then no ride costs any more.
    Y.fresh(); Y.cash(2); const q = await Z.board('steel', 'touch'); o.poor = {phase: q.phase, cash: W.cash, pass: W.pass, hours: Math.round(W.left() / 36e5)}; R.abort(true); Y.cash(500); const s = await Z.board('ship', 'pad'); o.pass = {phase: s.phase, cash: W.cash}; R.abort(true);
    // An empty purse, food and games: on the house. Nothing ever refuses.
    Y.fresh(); Y.cash(0); await Y.begin(Y.plays.find(p => p.sign === 'popcorn')); Y.pick(0); await Y.run(0.4); o.food = {state: Y.play.now.state, cash: W.cash}; Y.off(); await Y.end(); await Y.begin(Y.near('toss')); Y.pick(0); await Y.run(0.5); o.game = {state: Y.play.now.state, cash: W.cash}; Y.off(); await Y.end(); await Y.begin(Y.near('manor')); o.manor = {state: Y.play.now?.state, cash: W.cash, pass: W.pass}; Y.off(); await Y.end();
    // At the booth: the card; the pass for the price, or for nothing.
    for (const [name, cash, how] of [['rich', 300, 'touch'], ['none', 10, 'key'], ['pad', 300, 'pad']]) { Y.fresh(); Y.cash(cash); await Y.to(Y.near('tickets')); S.tick(33); Z.press(how); await Y.run(0.2); const open = Y.play.panel.cardOpen; if (how === 'touch') Y.tap(Y.play.panel.E.card.querySelector('button')); else if (how === 'pad') Z.press('pad'); else Y.key('KeyF'); await Y.run(0.2); o['booth ' + name] = {open, cash: W.cash, pass: W.pass, phase: R.phase}; if (Y.play.panel.cardOpen) Y.play.card(false); }
    Y.cash(777); W.pay(7); const now = kept(); o.kept = {cash: now.cash, pass: now.park.until > Date.now(), rest: JSON.stringify({...now, park: undefined, cash: 0}) === before, shown: document.getElementById('hud-cash').textContent};
    // What may stand in a save by mistake does not stop anything.
    for (const bad of [null, 5, 'x', [], {until: 'x', stamps: 'no', prizes: [], photos: {}}, {until: -1, stamps: ['steel', 'steel', 'nothing'], best: null}]) { __VH.SAVE.park = bad; if (W.admit('steel').price > 100 || !Array.isArray(W.stamps) || W.stamps.length > 1) o.broken = JSON.stringify(bad); }
    Y.fresh(); return o; }"""
AGAIN_ = """() => ({cash: __VH.STATE.cash, park: __VH.SAVE.park?.stamps, pass: __VH.world2.park.wallet.pass, gold: __VH.SAVE.park?.gold, prizes: __VH.SAVE.park?.prizes, owned: __VH.SAVE.owned, jumps: __VH.SAVE.jumps})"""


def money(a, profile):
    ctx, page, errors = playing(a, profile)
    first = page.evaluate(AGAIN_)
    o = page.evaluate(MONEY)
    # All the fields of the card one after the other, through the wallet; the rewards; a reload.
    card = page.evaluate("""async () => { const {STAMPS, REWARDS} = await import('/js/world2/park/wallet.js'), {RIDES} = await import('/js/world2/park/rides.js'); Y.fresh(); Y.cash(0); const got = []; for (const id of STAMPS) { const r = Y.play.stamp(id); if (r.rewards.length) got.push([r.count, r.rewards.length]); if (Y.play.stamp(id)) got.push('twice'); } const ids = new Set(__VH.world2.park.kit.posts.map(p => p.id)); return {got, cash: Y.W.cash, gold: Y.W.pass, prizes: __VH.SAVE.park.prizes, unreachable: STAMPS.filter(id => id !== 'manor' && !ids.has(id)), without: [...ids].filter(id => !STAMPS.includes(id))}; }""")
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2?.park')
    again = page.evaluate(AGAIN_)
    ctx.close()
    ok = (o['old'] == {'hadNone': True, 'cash': 5213, 'stamps': 0, 'pass': None}) and o['ticket']['phase'] == 'ride' and o['ticket']['cash'] == 100 - o['ticket']['fare'] and not o['ticket']['pass'] and o['poor'] == {'phase': 'ride', 'cash': 2, 'pass': 'day', 'hours': 24} and o['pass'] == {'phase': 'ride', 'cash': 500}
    ok = ok and o['food'] == {'state': 'eat', 'cash': 0} and o['game'] == {'state': 'play', 'cash': 0} and o['manor'] == {'state': 'walk', 'cash': 0, 'pass': 'day'} and o['booth rich'] == {'open': True, 'cash': 240, 'pass': 'day', 'phase': 'foot'} and o['booth none'] == {'open': True, 'cash': 10, 'pass': 'day', 'phase': 'foot'} and o['booth pad'] == {'open': True, 'cash': 240, 'pass': 'day', 'phase': 'foot'}
    ok = ok and o['kept'] == {'cash': 770, 'pass': True, 'rest': True, 'shown': '770'} and 'broken' not in o and card['got'] == [[5, 1], [12, 1], [21, 1]] and card['gold'] == 'gold' and card['cash'] == 1100 and not card['unreachable'] and not card['without'] and again['cash'] == 1100 and len(again['park']) == 21 and again['pass'] == 'gold' and again['owned'] == first['owned'] == ['SUPER'] and again['jumps'] == first['jumps']
    return ok and not errors, dict(rows=o, card=card, reload=again, errors=errors[:3])


EAT = """async ([part, parts]) => { const {MENU, FOOD} = await import('/js/world2/park/toys.js'), rows = [], hows = ['key', 'touch', 'pad'], done = new Set(); let n = 0; for (const sign of Object.keys(MENU)) { const P = Y.plays.find(p => p.sign === sign); for (const [i, id] of MENU[sign].entries()) { if (done.has(id)) continue; done.add(id); if (n++ % parts !== part) continue; const how = hows[n % 3], r = {id, sign, how}; rows.push(r); if (!P) { r.ok = false; r.why = 'no stall'; continue; } const cash = Y.W.cash; r.begun = await Y.begin(P, how); const from = Y.play.stand.slice(); if (!r.begun) { r.ok = false; continue; } Y.pick(i, how); await Y.run(0.4); r.paid = cash - Y.W.cash; r.item = Y.play.now?.item; const M = Y.play.ACTS.meal, seen = new Set(); let t = 0; for (; t < 40 && Y.R.phase === 'play'; t += 0.2) { if (M.state === 'eat' && t % 2 < 0.2 && (!r.presses || !document.getElementById('w2-ride-main').hidden)) { Y.main(how); r.presses = (r.presses || 0) + 1; } await Y.run(0.2); seen.add(M.left.toFixed(2)); } r.seconds = +t.toFixed(1); r.bites = M.bites; r.shapes = seen.size; r.after = await Z.away(true); r.moved = +Math.hypot(r.after.at[0] - from[0], r.after.at[1] - from[2]).toFixed(2); r.ok = r.presses >= 1 && r.paid === FOOD[id][1] && r.item === id && r.bites === FOOD[id][2] && r.shapes >= 3 && Z.stood(r.after) && r.moved < 0.5; } } return rows; }"""


def eat(a, profile):
    ctx, page, errors = playing(a, profile)
    rows = page.evaluate(EAT, list(part(a)))
    ctx.close()
    return bool(rows) and all(r['ok'] for r in rows) and not errors, dict(part=a.part, eaten=[r['id'] for r in rows], bad=[r for r in rows if not r['ok']], example=rows[:1], errors=errors[:3])


# The gallery aims by turning the head at the nearest target, leading it; the other game waits for the right strength. And once each without a hit: a prize all the same? no: a word.
GAMES_ = """async () => { const o = {}, w = __VH.world2, P = __VH.PLAYER.body.position, hows = ['key', 'touch', 'pad'];
    for (const [n, post] of Y.plays.filter(p => p.id === 'gallery').entries()) { const how = hows[n % 3], begun = await Y.begin(post, how), G = Y.play.now, row = o['gallery ' + n] = {how, begun, ducks: G?.list.length}, cash = Y.W.cash; if (!begun) continue; Y.pick(0, how); await Y.run(0.3); row.paid = cash - Y.W.cash; const L = Y.play.look, eye = Y.play.host.eye; let t = 0; for (; t < 45 && G.state === 'play'; t += 1 / 30) { let best = null, d0 = 9; for (const q of G.list) { if (!q.on) continue; const x = q.x + (q.v || 0) * 0.16 * (q.kind === 2 ? 1 : 1), d = Math.abs(x) - q.kind; if (Math.abs(x) < 2.2 && d < d0) { d0 = d; best = [x, q.y + 0.1]; } } if (best) { const dx = best[0], dz = 2.62 + 1 - eye[2], dy = best[1] - eye[1]; L.yaw = Math.atan2(-dx, dz); L.pitch = Math.atan2(dy, Math.hypot(dx, dz)); if (Math.round(t * 30) % 16 === 0) Y.main(how); } w.update(P.x, P.z, 1 / 30); if (Math.round(t * 30) % 45 === 0) { S.tick(33); await C.wait(0); } } Object.assign(row, {seconds: Math.round(t), fired: G.fired, hits: G.hits, points: G.points, state: G.state, toy: !!G.toy}); Y.off(how); Object.assign(row, await Y.end()); row.prizes = Object.keys(__VH.SAVE.park?.prizes || {}).length; row.walked = (await Z.away(true)).walked; G.hits = G.fired = 0; }
    for (const [n, post] of Y.plays.filter(p => p.id === 'toss').entries()) { const how = hows[(n + 1) % 3], begun = await Y.begin(post, how), G = Y.play.now, row = o['toss ' + n] = {how, begun}; if (!begun) continue; Y.pick(0, how); await Y.run(0.6); let t = 0; for (; t < 60 && G.state === 'play'; t += 1 / 30) { Y.play.look.yaw = 0; const goal = (await import('/js/world2/park/games.js')).marks?.[0]; if (G.left && Math.abs(G.power - (Array.isArray(goal) ? goal[0] : goal ?? 0.5)) < 0.03) Y.main(how); w.update(P.x, P.z, 1 / 30); if (Math.round(t * 30) % 45 === 0) { S.tick(33); await C.wait(0); } } Object.assign(row, {seconds: Math.round(t), thrown: G.thrown, hits: G.hits, points: G.points, state: G.state}); Y.off(how); Object.assign(row, await Y.end()); row.walked = (await Z.away(true)).walked; G.hits = G.thrown = 0; }
    o.prizes = __VH.SAVE.park.prizes; o.best = __VH.SAVE.park.best; return o; }"""


def games(a, profile):
    ctx, page, errors = playing(a, profile, (568, 320))
    o = page.evaluate(GAMES_)
    ctx.close()
    prizes, best = o.pop('prizes'), o.pop('best')
    g, t = [r for k, r in o.items() if k.startswith('gallery')], [r for k, r in o.items() if k.startswith('toss')]
    ok = len(g) >= 3 and len(t) >= 4 and all(r['begun'] and r['phase'] == 'foot' and r['left'] and r['walked'] >= 1.2 for r in g + t) and all(r['state'] == 'menu' for r in g + t) and all(r['hits'] >= 8 and r['points'] >= 11 and r['seconds'] < 40 and r['paid'] == 5 for r in g) and all(r['hits'] >= 1 and r['thrown'] == 6 for r in t)
    return ok and sum(prizes.values()) >= 5 and not errors, dict(rows=o, prizes=prizes, best=best, errors=errors[:3])


MANOR_ = """async () => { const o = {}, w = __VH.world2, P = __VH.PLAYER.body.position, {WAY, SCARES, ROOMS, free} = await import('/js/world2/park/manor.js'), post = Y.near('manor'), I = __VH.INPUT; Y.fresh(); Y.cash(50);
    const through = async (gentle, drive) => { Y.play.host.calm = gentle; const r = {begun: await Y.begin(post, gentle ? 'touch' : 'key'), cash: Y.W.cash, hidden: !w.park.kit.group.visible}, M = Y.play.now; let i = 1, t = 0, heard = {...Y.play.sfx.stats}, widest = 0, black = 1; for (; t < 150 && Y.R.phase === 'play'; t += 1 / 30) { const [x, z] = WAY[Math.min(i, WAY.length - 1)], dx = x - M.at.x, dz = z - M.at.z; if (i < WAY.length - 1 && Math.hypot(dx, dz) < 0.3) { i++; continue; } let d = Math.atan2(dx, dz) - Y.play.look.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); Y.play.look.yaw += Math.max(-0.2, Math.min(0.2, d)); I.joyActive = true; I.joyX = 0; I.joyY = Math.abs(d) < 0.4 ? -1 : 0; if (drive && M.now && M.now.S.id !== 'party' && M.now.t > 0.4 && !M.now.off) Y.main('key'); if (!free(M.at.x, M.at.z) && M.at.z > 2) widest++; w.update(P.x, P.z, 1 / 30); if (Math.round(t * 30) % 25 === 0) { S.tick(33); await C.wait(0); } } I.joyActive = false; I.joyY = 0; Object.assign(r, {seconds: Math.round(t), scares: Object.keys(M.scares).length, skipped: M.skipped, inWalls: widest, phase: Y.R.phase, out: C.r(Math.hypot(P.x - post.out[0], P.z - post.out[2])), stamp: Y.W.stamps.includes('manor'), after: await Z.away(true)}); r.back = w.park.kit.group.visible; return r; };
    o.through = await through(false, false); o.gentle = await through(true, true);
    // Out of any room, by each of the ways, also in the middle of a fright.
    const places = [[0, 5, 'key'], [0, 20, 'touch'], [3.1, 30, 'pad'], [12, 33.3, 'key'], [20.8, 31.5, 'touch'], [22.3, 22, 'pad'], [22.3, 9, 'key']]; o.leave = []; for (const [x, z, how] of places) { Y.play.host.calm = false; const begun = await Y.begin(post), M = Y.play.now; M.go(x, z); await Y.run(0.5); const fright = M.now?.S.id, t0 = C.r(M.now?.t || 0); S.tick(33); Y.off(how); const e = await Y.end(), q = await Z.away(true); o.leave.push({x, z, how, begun, fright, ...e, ok: begun && !!fright && e.phase === 'foot' && Z.stood(q, true)}); }
    // The switch for the gentle way, inside.
    await Y.begin(post); const was = Y.play.host.calm; Y.key('KeyC'); o.key = Y.play.host.calm !== was; Y.tap(document.getElementById('w2-ride-comfort')); o.touch = Y.play.host.calm === was; Y.pad(2); o.pad = Y.play.host.calm !== was; o.kept = localStorage.getItem('vh_park_gentle'); Y.off(); await Y.end(); o.rooms = ROOMS.length; o.names = SCARES.length; o.frights = new Set(o.leave.map(r => r.fright)).size; return o; }"""


def manor(a, profile):
    ctx, page, errors = playing(a, profile)
    o = page.evaluate(MANOR_)
    ctx.close()
    ok = all(r['begun'] and r['scares'] == 7 and not r['inWalls'] and r['phase'] == 'foot' and r['out'] < 4 and r['stamp'] and r['hidden'] and r['back'] and r['after']['walked'] >= 1.5 for r in (o['through'], o['gentle'])) and o['through']['cash'] == 41 and o['gentle']['skipped'] >= 5 and all(r['ok'] for r in o['leave']) and o['frights'] == 7 and o['key'] and o['touch'] and o['pad']
    return ok and not errors, dict(rows=o, errors=errors[:3])


SPOTS = """async () => { const rows = [], hows = ['key', 'touch', 'pad']; for (const [n, post] of Y.plays.filter(p => p.id === 'snap').entries()) { const how = hows[n % 3], r = {id: post.snap.id, how, begun: await Y.begin(post, how)}; rows.push(r); const M = Y.play.now; if (!r.begun) continue; const was = M.pose_; if (how === 'pad') Y.pad(15); else Y.key('ArrowRight'); r.pose = M.pose_ !== was; S.tick(33); Y.main(how); for (let i = 0; i < 40 && Y.R.phase === 'play'; i++) await Y.run(0.2); for (let i = 0; i < 20 && !Y.R.hud.photoOpen; i++) { S.tick(33); await C.wait(20); } r.picture = Y.R.hud.photoOpen; const im = document.querySelector('#w2-ride-photo canvas'); r.image = im ? [im.width, im.height] : null; Y.R.hud.photo(null); r.kept = __VH.SAVE.park.photos.includes(r.id); r.after = await Z.away(true); r.ok = r.pose && r.picture && r.image?.[0] > 200 && r.kept && Z.stood(r.after, true); } return {rows, prizes: __VH.SAVE.park.prizes}; }"""


def spots(a, profile):
    ctx, page, errors = playing(a, profile)
    o = page.evaluate(SPOTS)
    ctx.close()
    return len(o['rows']) == 6 and all(r.get('ok') for r in o['rows']) and o['prizes'].get('owl3') == 1 and not errors, dict(**o, errors=errors[:3])


# Interrupted: a journey, a car, lost graphics, a reload, a letting go of the page; nothing of an activity is left.
BROKEN = """async () => { const o = {}, w = __VH.world2, P = __VH.PLAYER.body.position, T = w.PLACES.teleports.find(t => t.id === 'PARK'), state = () => ({phase: Y.R.phase, on: !!Y.play.on, menu: Y.play.panel.menuOpen, near: C.r(__VH.camera.near), fov: __VH.camera.fov, body: !document.body.classList.contains('w2-riding'), group: (w.park.kit?.group.visible ?? true) && !__VH.scene.children.some(q => !q.visible && /^W2 (resort|west|coast|bay)$/.test(q.name))}), go = (x, z, h = 0) => { __VH.teleportTo(x, z, h); for (let i = 0; i < 6; i++) S.tick(33); };
    const fine = async inPark => ({...state(), ...await Z.away(inPark)});
    for (const [name, id] of [['gallery', 'gallery'], ['toss', 'toss'], ['food', 'food'], ['manor', 'manor'], ['snap', 'snap']]) { const ok = await Y.begin(Y.near(id)); if (id === 'gallery' || id === 'toss' || id === 'food') Y.pick(0); await Y.run(0.6); go(T.x, T.z, T.h); o['journey from ' + name] = {begun: ok, there: Math.hypot(P.x - T.x, P.z - T.z) < 14, ...await fine(false)}; }
    await Y.to(Y.near('manor')); Z.press('key'); w.update(P.x, P.z, 1 / 30); go(T.x, T.z, T.h); o['journey while it begins'] = {begun: true, there: true, ...await fine(false)};
    await Y.begin(Y.near('manor')); await Y.run(0.5); go(140, 24); for (let i = 0; i < 400 && w.park.state !== 'idle'; i++) { w.update(P.x, P.z, 1 / 30); await C.wait(2); } o['journey far away'] = {begun: true, there: w.park.state === 'idle', ...await fine(false)};
    for (const id of ['manor', 'gallery']) { go(T.x, T.z, T.h); await Z.load(); for (let i = 0; i < 400 && !Y.plays.length; i++) { S.tick(60); await C.wait(10); } const ok = await Y.begin(Y.near(id)); await Y.run(0.4); const gl = __VH.renderer.getContext().getExtension('WEBGL_lose_context'), c = __VH.renderer.domElement; await new Promise(r => { c.addEventListener('webglcontextlost', () => setTimeout(r, 30), {once: true}); gl.loseContext(); }); const now = state(); await new Promise(r => { c.addEventListener('webglcontextrestored', () => setTimeout(r, 30), {once: true}); gl.restoreContext(); }); for (let i = 0; i < 300 && w.park.state !== 'ready'; i++) { S.tick(33); await C.wait(20); } o['graphics lost in ' + id] = {begun: ok, there: now.phase === 'foot', ...await fine(true)}; }
    for (let i = 0; i < 400 && !Y.plays.length; i++) { S.tick(60); await C.wait(10); } const again = await Y.begin(Y.near('manor')); o['once more afterwards'] = {begun: again, there: true, ...(Y.off(), await Y.end(), await fine(true))}; return o; }"""


def broken(a, profile):
    ctx, page, errors = playing(a, profile, (480, 300))
    o = page.evaluate(BROKEN)
    page.evaluate("async () => { await Y.begin(Y.near('manor')); await Y.run(0.5); }")
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2 && !!__VH.PLAYER.mixer')
    page.evaluate(tc.HELPERS)
    page.evaluate(tb.SETUP)
    page.evaluate(HELP)
    page.evaluate(RIDER)
    o['reload'] = dict(begun=True, there=True, on=False, menu=False, body=True, group=True, **page.evaluate('async () => { for (let i = 0; i < 6; i++) S.tick(33); return await Z.away(false); }'))
    ctx.close()
    bad = {k: r for k, r in o.items() if not (r['begun'] and r['there'] and r['phase'] == 'foot' and not r['on'] and not r['menu'] and r['near'] > 0.3 and r['collides'] and r['controls'] and r['group'] and r['walked'] >= 1.5)}
    return not bad and not errors, dict(ways=list(o), bad=bad, errors=errors[:3])


# What one hears: the pure fireworks offline, sample by sample; then the places in the park, as the sound is told of them.
HEAR = """async () => { const B = await import('/js/world2/park/booms.js'), SHOW = await import('/js/world2/park/show.js'), o = {speed: B.SPEED, climb: [B.UP, SHOW.RISE]}, rate = 24000;
    const take = async (far, what, seconds = 9) => { const c = new OfflineAudioContext(2, rate * seconds, rate), b = B.createBooms(c, c.destination); if (what.kind === undefined) b.launch(0, {far, pan: 0, ...what}); else b.burst(0, {far, pan: 0, size: 0.6, ...what}); const out = await c.startRendering(), d = out.getChannelData(0); let peak = 0, first = -1, energy = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); energy += v * v; if (v > peak) peak = v; } for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > peak * 0.05) { first = i / rate; break; } 
        // Energy by time and by pitch: a Fourier sum at chosen pitches over a window.
        const band = (t0, t1, lo, hi) => { let sum = 0; const n = 2048, a = Math.floor(t0 * rate), z = Math.min(d.length - n, Math.floor(t1 * rate)); for (let s = a; s < z; s += n) for (let f = lo; f < hi; f *= 1.19) { let re = 0, im = 0; for (let i = 0; i < n; i += 1) { const w = 0.5 - 0.5 * Math.cos(6.2832 * i / n), p = 6.2832 * f * (s + i) / rate; re += d[s + i] * w * Math.cos(p); im += d[s + i] * w * Math.sin(p); } sum += (re * re + im * im) / n; } return sum; };
        const loud = (t0, t1) => { let s = 0, n = 0; for (let i = Math.floor(t0 * rate); i < Math.min(d.length, t1 * rate); i++) { s += d[i] * d[i]; n++; } return Math.sqrt(s / n); }; return {peak, first, energy, band, loud, d}; };
    // The delay and the loss by the distance.
    const near = await take(40, {kind: 0, seed: 3}), mid = await take(340, {kind: 0, seed: 3}), far = await take(1020, {kind: 0, seed: 3}); o.delay = [near, mid, far].map(r => C.r(r.first)); o.peak = [near, mid, far].map(r => +r.peak.toFixed(3)); o.dull = [near, far].map(r => +(r.band(r.first, r.first + 0.8, 1500, 9000) / r.band(r.first, r.first + 0.8, 30, 250)).toFixed(7));
    // A blow that is deep, what crackles after it, and the echo after all that.
    o.deep = C.r(near.band(near.first, near.first + 0.7, 30, 220) / near.band(near.first, near.first + 0.7, 400, 9000)); const gl = await take(60, {kind: 1, seed: 5}); o.crackle = +(gl.loud(1, 2.2) / gl.loud(gl.first, gl.first + 0.4)).toFixed(3); o.echo = +(near.loud(4, 5.5) / near.loud(near.first, near.first + 0.4)).toFixed(5);
    // The four kinds are not alike, and neither are two of one kind.
    const shape = r => { const v = []; for (const [a, b] of [[0, 0.3], [0.3, 1], [1, 2.4]]) for (const [l, h] of [[30, 200], [200, 1200], [1200, 9000]]) v.push(Math.log10(1e-9 + r.band(r.first + a, r.first + b, l, h))); return v; }, kinds = [near, gl, await take(60, {kind: 2, seed: 7}), await take(60, {kind: 3, seed: 9})].map(shape); let least = 1e9; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) least = Math.min(least, Math.hypot(...kinds[i].map((v, k) => v - kinds[j][k]))); o.leastDifferenceOfKinds = C.r(least);
    // The whistle climbs: its loudest pitch early and later.
    const voices = {}; for (let s = 1; s < 30; s++) { const c = new OfflineAudioContext(1, 64, rate), b = B.createBooms(c, c.destination), k = b.launch(0, {far: 30, seed: s}); voices[k] = (voices[k] || 0) + 1; if (k === 0 && !o.rises) { const w = await take(30, {seed: s}, 4), top = (a, b) => { let best = 0, f0 = 0; for (let f = 500; f < 5000; f *= 1.05) { const e = w.band(a, b, f, f * 1.01); if (e > best) { best = e; f0 = f; } } return Math.round(f0); }; o.rises = [top(0.25, 0.45), top(1.0, 1.25)]; } } o.voices = voices; return o; }"""
PLACED = """async () => { const w = __VH.world2, A = w.park.sound, P = __VH.PLAYER.body.position, o = {}, L = await import('/js/world2/park/plan.js'); if (A.ctx?.state === 'suspended') await A.ctx.resume?.(); const at = async (x, z, hour = 12) => { C.hour(hour); await C.view([x, C.floor(x, z) + 1.7, z, x + 10, C.floor(x, z) + 1.7, z], 90000); P.set(x, C.floor(x, z) + 1.22, z); __VH.camera.position.set(x, C.floor(x, z) + 1.7, z); const top = {}; for (let i = 0; i < 400; i++) { w.update(x, z, 1 / 30); for (const k in A.stats.at) top[k] = Math.max(top[k] || 0, A.stats.at[k]); } return Object.fromEntries(Object.entries(top).map(([k, v]) => [k, +v.toFixed(3)])); };
    const C0 = L.PLAZA.carousel; o.carousel = []; for (const d of [22, 50, 120]) o.carousel.push((await at(C0.x + d * 0.6, C0.z + d * 0.8)).organ || 0); { // Beside the track of the steel coaster where its cars are at their fastest.
        const K = w.park.kit, car = K.cars.find(c => c.r.id === 'steel').r, was = {}; let best = [0]; await at(36, 1737); for (let i = 0; i < 3600; i++) { w.update(P.x, P.z, 1 / 30); const M = K.motion.M; for (const b of [0, car.count / 2]) { const k = (car.from + b) * 12, q = [M[k + 3], M[k + 7], M[k + 11]]; if (was[b]) { const v = Math.hypot(...q.map((c, j) => c - was[b][j])) * 30; if (v > best[0] && v < 60) best = [v, ...q]; } was[b] = q; } } o.fastest = C.r(best[0]); const e = __VH.camera.position, low = [A.stats.at.ride || 0]; let top = 0; for (let i = 0; i < 3600; i++) { w.update(best[1], best[3] + 9, 1 / 30); e.set(best[1], best[2] + 1, best[3] + 9); __VH.camera.updateMatrixWorld(true); top = Math.max(top, A.stats.at.ride || 0); low[0] = Math.min(low[0], A.stats.at.ride || 0); } o.coaster = C.r(top); o.coasterGone = C.r(low[0]); } o.water = (await at(-364, 1852)).water; o.quietLawn = (await at(-100, 1420)).water || 0; o.crowd = (await at(-100, 1555)).crowd; o.manor = (await at(-84, 2143, 22)).manor; await at(-100, 1540); for (let i = 0; i < 30 * 170; i++) w.update(P.x, P.z, 1 / 30); o.news = w.park.noise.stats.news; o.text = w.park.noise.stats.last; o.chimes = A.stats.chimes; o.calls = A.stats.calls; o.music = A.stats.notes; return o; }"""


def sound(a, profile):
    ctx, page, errors = playing(a, profile, (320, 200))
    page.mouse.click(160, 100)
    o = page.evaluate(HEAR)
    p = page.evaluate(PLACED)
    ctx.close()
    d = o['delay']
    ok = o['climb'][0] == o['climb'][1] and abs(d[1] - d[0] - 300 / 340) < 0.05 and abs(d[2] - d[0] - 980 / 340) < 0.08 and o['peak'][0] > 1.3 * o['peak'][1] > 1.6 * o['peak'][2] > 0 and o['dull'][1] < 0.4 * o['dull'][0] and o['deep'] > 1 and o['crackle'] > 0.04 and o['echo'] > 0.0005 and o['leastDifferenceOfKinds'] > 0.8 and o['rises'][1] > 1.3 * o['rises'][0] and len(o['voices']) == 3
    ok = ok and p['carousel'][0] > 2 * p['carousel'][1] > 0 and p['carousel'][2] == 0 and p['coaster'] > 0.4 and p['coasterGone'] < 0.1 and p['water'] > 0.3 and p['quietLawn'] < 0.05 and p['crowd'] > 0.1 and p['manor'] > 0.2 and p['news'] >= 2 and p['chimes'] >= 2 and p['calls'] >= 3 and p['music'] > 50
    return ok and not errors, dict(fireworks=o, places=p, errors=errors[:3])


# The budget where one plays, against downtown on the same profile; and what each costs to begin.
DOING = """async ([id, kind]) => { const p = Y.near(id), o = {}; const ok = await Y.begin(p); if (!ok) return [kind, null, null, 1e9, 0, 0]; if (id === 'gallery' || id === 'toss' || id === 'food') Y.pick(0); if (kind.includes('dining')) Y.play.now.go(3, 27); if (kind.includes('party')) Y.play.now.go(22.3, 11.5); await Y.run(kind.includes('party') ? 4 : 1.2); for (let i = 0; i < 4; i++) S.tick(33); C.count(); const [calls, triangles] = C.count(), ms = await (BEST)(); const row = [kind, calls, triangles, C.r(ms), Y.play.triangles, __VH.renderer.info.memory.textures, C.r(Y.play.stats.maxMs)]; Y.off(); await Y.end(); return row; }""".replace('BEST', BEST)


def doing(a, profile):
    phone = profile.startswith('PHONE')
    ctx, page, errors = playing(a, profile, (844, 390) if phone else (640, 360))
    page.evaluate('() => { C.hour(16); }')
    base, rows = [], []

    def downtown():
        for name in hc.DOWNTOWN:
            v = page.evaluate('v => [v[0], C.floor(v[0], v[2]) + 1.7, v[2], v[3], C.floor(v[0], v[2]) + v[4], v[5]]', hc.DOWNTOWN[name])
            page.evaluate(VIEW, v)
            calls, triangles = page.evaluate('() => (C.count(), C.count())')
            base.append([name, calls, triangles, round(page.evaluate(BEST), 1)])
    downtown()
    page.evaluate('async () => { await Z.load(); for (let i = 0; i < 400 && !Y.plays.length; i++) { S.tick(60); await C.wait(10); } }')
    for id_, kind in [('gallery', 'gallery'), ('toss', 'toss'), ('food', 'food'), ('snap', 'snap'), ('manor', 'manor'), ('manor', 'manor dining'), ('manor', 'manor party')]:
        rows.append(page.evaluate(DOING, [id_, kind]))
    downtown()
    ctx.close()
    worst = max(r[3] for r in base)
    ratios = {r[0]: round(r[3] / worst, 2) for r in rows}
    return (not phone or max(ratios.values()) <= 1.25) and not errors, dict(profile=profile, columns='activity, draw calls, triangles, frame ms (software renderer), triangles of what it brings, textures, longest step of play.js (ms)', downtown=base, rows=rows, worstOfDowntownMs=worst, ratios=ratios, errors=errors[:3])


GATES = dict(money=money, eat=eat, games=games, manor=manor, spots=spots, broken=broken, sound=sound, doing=doing, line=line, folk=folk, cities=cities, crowded=crowded, boarding=boarding, off=off, walk=walk, drive=drive, joints=joints, solid=solid, water=water, live=live, show=show, queue=queue, station=station, budget=budget, arrive=arrive, leave=leave, black=black, offline=offline, ride=ride, spins=spins, cut=cut, seats=seats, shots=shots, film=film)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(k for k in GATES if k not in ('shots', 'film', 'boarding')))
    p.add_argument('--view', default='')
    p.add_argument('--part', default='0/1')
    p.add_argument('--out', default='/tmp/park_shots')
    p.add_argument('--with', dest='with_', choices=['', 'park', 'desert'], default='', help='joints: only this set of flags')
    p.add_argument('--size', default='960x540')
    p.add_argument('--hours', default='16')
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
