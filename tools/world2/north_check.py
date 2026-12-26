#!/usr/bin/env python3
"""T-046 browser gates of the north coast (?world=2&north=1). Numbers without a browser: north_check.mjs.

  off     without the flag the game is the merge base: state, collisions, heights, water, sea shader, draws, files (also with every other city)
  ride    the car drives the three new roads both ways at speed and takes every turn of all six junctions, held on the line
  drive   the same ways with nothing but the wheel and the pedals
  walk    along the edge of the quay and through the gates on foot; off the quay into the sea and up every ladder; the car in the sea is towed out
  water   no sea under paving, sea right up to the wall, no floor missing at the edge of the quay
  stills  no black, non-finite, flickering or changing picture at any view, day, dusk and night
  budget  draws and triangles of the scene at every view, day and night, without the player's car; whole frame and car printed
  heap, show, leak   memory while there and after leaving; time of arrival and build slices; three visits
  once    every container and every tree is drawn exactly once
  frame   p95 of the frames at the views of the port against the worst street view of the west-coast city
  all     every city, the forest and the port at once, against the same limits
`python3 north_check.py --only ride --part 0/4 PHONE_MED`; CHROMIUM names the browser."""
import json
import math
import re
from pathlib import Path
from statistics import median

import forest_check as f
import resort_check as rc
import tokyo_check as t
from expand_check import heap

HERE = Path(__file__).parent
FLAG = '?world=2&north=1'
FIVE = '?world=2&cbd=1&bay=1&resort=1&tokyo=1&west=1&forest=1'
VIEWS = {**json.loads((HERE / 'north_preview/views.json').read_text()), **json.loads((HERE / 'north_views.json').read_text())}


def port(text):
    """A page script of the gates of the forest, for the port."""
    for a, b in (('/js/world2/forest/', '/js/world2/north/'), ('forest', 'north'), ('x = 1040, z = -14.4', 'x = 60, z = -1988.1')):
        text = text.replace(a, b)
    return text


t.FLAG, t.VIEWS, t.HERE = FLAG, VIEWS, ['north', 60, -1988.1, 9]
t.HELP, t.BUDGET, t.ARRIVE, t.TRIP, t.city = port(t.HELP), port(t.BUDGET), port(t.ARRIVE), port(t.TRIP), lambda text: text.replace('resort', 'north')
t.session.__defaults__ = (FLAG,) + t.session.__defaults__[1:]
_eye = re.search(r'C\.eye = v => .*?;\n', t.HELP)
t.HELP = t.HELP.replace(_eye.group(0), 'C.eye = v => v.eye ? [...v.eye, ...v.to] : v.p ? [v.p[0], C.floor(v.p[0], v.p[2]) + v.p[1], v.p[2], v.p[3], C.floor(v.p[3], v.p[5]) + v.p[4], v.p[5]] : v;\n')
t.HELP = t.HELP.replace('C.set = v => {', 'C.fov = 62; C.set = v => { if (camera.fov !== C.fov) { camera.fov = C.fov; camera.updateProjectionMatrix(); }')
assert 'w.north' in t.BUDGET + t.ARRIVE + t.TRIP and 'forest' not in t.HELP + t.BUDGET + t.ARRIVE + t.TRIP and 'C.fov = 62' in t.HELP
t.ARRIVE = t.ARRIVE.replace('t.kit?.solids', 't.liveBodies().length')
t.ARRIVE = t.ARRIVE.replace('if (!near && t.stats.ready)', 'if (!near && t.settled)')
assert 't.liveBodies().length' in t.ARRIVE and '!near && t.settled' in t.ARRIVE
# The views have a field of view of their own; the limits are for the scene, as in the forest's gates.
t.BUDGET = t.BUDGET.replace('C.hour(night ? 21.5 : 13);', 'C.hour(night ? 21.5 : 13); C.fov = v.fov || 62;')
t.BUDGET = t.BUDGET.replace('t.stats.overflow)', 't.stats.overflow || 0)')
assert 'C.fov = v.fov' in t.BUDGET


# ---- off
f.STATE = f.STATE.replace('near = [330, 1990, -680, 440]', 'near = [-820, 660, -2300, -1480]').replace("['here', 900, -40, 5]", "['here', 100, -1900, 5]").replace('[[900, -40], [1560, -110], [1290, 230], [700, 300], [1225, -430], [96, 24]]', '[[60, -1920], [-190, -1890], [520, -1920], [-560, -1650], [-760, -1600], [96, 24]]')
# The program of the sea as the graphics card gets it.
f.STATE = f.STATE.replace('out.roads = h(', "const seas = []; __VH.scene.traverse(o => { if (o.material?.uniforms?.uTime && /water|sea/i.test(o.name + o.material.name + Object.keys(o.material.uniforms))) seas.push(o.material.fragmentShader, Object.keys(o.material.uniforms).join()); }); out.sea = h(new TextEncoder().encode(seas.join())) + ' ' + seas.length; out.roads = h(", 1)
assert '100, -1900, 5' in f.STATE and '[-760, -1600]' in f.STATE and '-2300, -1480' in f.STATE and 'out.sea' in f.STATE
f.SIDES = (('head', '?world=2'), ('main', '?world=2'), ('north0', '?world=2&north=0'), ('six', FIVE), ('sixMain', FIVE), ('default', ''), ('defaultMain', ''))
f.PAIRS = (('head', 'main'), ('north0', 'main'), ('six', 'sixMain'), ('default', 'defaultMain'))


def off(a, profile):
    seen = []
    new = a.browser.new_context

    def patched(**kw):
        c = new(**kw)
        c.on('request', lambda q: seen.append(q.url) if '/world2/north/' in q.url else None)
        return c
    a.browser.new_context = patched
    try:
        ok, row = f.off(a, profile)
    finally:
        a.browser.new_context = new
    row.pop('forestFilesLoaded')      # the two sides with the forest load its files, as main does
    return not row['different'] and row['values'] > 10 and not seen, dict(**row, northFilesLoaded=len(seen))


# ---- ride. The loop that drives is the forest's; here are the ways: each new road, with 60 m of what lies beyond its ends through
# the junction there, and every turn from one arm of a junction into another.
_loop = f.RIDE[f.RIDE.index('    for (const [k, {id, line, fast, turn: bends, back}] of ways.entries()) {'):].replace("o.forest ?? 'other'", "o.north ?? 'other'")
RIDE = """async ([part, parts, ids, free]) => {
    const {world2: w, INPUT} = __VH, b = H.b, out = [], N = await import('/js/world2/north/net.js'), {land} = await import('/js/world2/north/land.js'), net = land.net, V = b.position.constructor, joined = [], nothing = []; let hits = [];
    const hear = e => { const o = e.body; if (o && o.type === 2 && (o.shapes[0].halfExtents)) { const n = e.contact.ni; if (Math.abs(n.y) < 0.5) hits.push([+b.position.x.toFixed(1), +b.position.z.toFixed(1), o.north ?? 'other']); } }; b.addEventListener('collide', hear);
    const ways = [], all = [...net.roads, ...Object.values(net.old)], mid = L => { const p = []; for (let i = 0; i <= L.n; i++) p.push([L.x[i], L.z[i]]); return p; };
    for (const L of net.roads) { const fast = L.id === 'port-main' ? 16.7 : 11.2; ways.push({id: L.id + '+', line: mid(L), fast}, {id: L.id + '-', line: mid(L).reverse(), fast}); }
    // The older roads right through the junctions, where the new paving lies on them.
    for (const [id, q] of [['coast', ['west', 'east']], ['cape', ['cape']]]) { const L = net.old[id], c = q.map(j => N.nearest(L, net.by[j].x, net.by[j].z, true).q), q0 = Math.max(0, Math.min(...c) - 90), q1 = Math.min(L.len, Math.max(...c) + 90), p = []; for (let u = q0; u <= q1; u += 2) { const a = N.along(L, u); p.push([a.x, a.z]); } ways.push({id: id + ' through+', line: p, fast: 22.3}, {id: id + ' through-', line: p.slice().reverse(), fast: 22.3}); }
    const paved = (x, z) => { for (const L of all) { const n = N.nearest(L, x, z, true); if (n.d < L.half + 0.05) return true; } return net.junctions.some(j => N.paved(j, x, z)); };
    for (const j of net.junctions) for (const a of j.arms) for (const c of j.arms) if (a !== c) {
        const room = k => k.s > 0 ? k.L.len - k.q0 : k.q0; let line; for (const part of [1, 0.8, 0.65, 0.5, 0.35, 0.25]) { line = []; const ma = (a.mouth + 3) * part, mc = (c.mouth + 3) * part, la = Math.min(room(a), 60), lc = Math.min(room(c), 60); for (let u = la; u > ma; u -= 2) line.push(j.at(a, u)); const p = j.at(a, ma), q = j.at(c, mc), m = [j.x, j.z]; for (let i = 0; i <= 14; i++) { const t = i / 14; line.push([0, 1].map(k => p[k] * (1 - t) ** 2 + 2 * m[k] * t * (1 - t) + q[k] * t * t)); } for (let u = mc + 2; u < lc; u += 2) line.push(j.at(c, u));
            // Wide enough for a car 2 m right of it all the way?
            let ok = true; for (let i = 1; i < line.length && ok; i++) { const l = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) || 1, ux = (line[i][0] - line[i - 1][0]) / l, uz = (line[i][1] - line[i - 1][1]) / l; for (const o of [0.9, 3.1]) if (!paved(line[i][0] - uz * o, line[i][1] + ux * o)) ok = false; } if (ok) break; }
        const turn = Math.abs(Math.atan2(Math.sin(c.th - a.th), Math.cos(c.th - a.th))); ways.push({id: j.id + ' ' + a.L.id + (a.s > 0 ? '+' : '-') + ' > ' + c.L.id + (c.s > 0 ? '+' : '-'), line, fast: 11.2, turn: true, back: turn < 0.9}); }
    if (ids) for (let i = ways.length; i--;) if (!ids.some(q => ways[i].id.startsWith(q))) ways.splice(i, 1);
""" + _loop


def ride(a, profile, free=False):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = t.session(a, profile, a.query or FLAG, viewport=(320, 148))
    page.evaluate(t.MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(RIDE, [part, parts, a.view.split(',') if a.view else None, free])['runs']
    ctx.close()
    # On the ground: never more than 20 cm from it, away from it by more than 12 cm in less than 1 of 50 steps, no step over 5 cm,
    # nothing hit, on paving all the way.
    bad = [q for q in r if not q['done'] or q['slow'] < (6 if q['turn'] or free else 14) or q['gap'] > 0.2 or q['step'] > 0.05 or q['loose'] > 0.02 or q['hits'] or q['wide'] > (99 if q['back'] else 4.2 if q['turn'] else 3.2) or q['off']]
    return bool(r) and not bad and not errors, dict(part=a.part, bad=bad[:8], badCount=len(bad), runs=len(r), turns=sum(q['turn'] for q in r), metres=sum(q['metres'] for q in r), worstGap=max(q['gap'] for q in r), worstStep=max(q['step'] for q in r), widest=max(q['wide'] for q in r), top=max(q['kmh'] for q in r), slowest=min(q['slow'] for q in r), errors=errors[:3])


def drive(a, profile):
    return ride(a, profile, True)


# ---- walk
WALK = """async () => {
    const {world2: w, PLAYER, INPUT, CAM} = __VH, P = PLAYER.body.position, {land, LADDERS, floorAt} = await import('/js/world2/north/land.js'), {PORT, GATES} = await import('/js/world2/north/plan.js'), out = {edge: [], gates: [], ladders: 0, bad: []}, X0 = PORT.x0, X1 = PORT.x1, F = PORT.face;
    // 1.6 m behind the edge, past bollards and ladders, both ways; then as near as the edge's kerb lets a runner.
    for (const [o, d] of [[2.3, 1], [2.3, -1]]) for (let k = 0; k < 6; k++) { const a = X0 + 6 + k * 98, pts = []; for (let i = 0; i <= 45; i++) pts.push([a + i * 2, F + o]); if (d < 0) pts.reverse(); const r = M.walk(pts, PORT.level, null, 3000); out.edge.push([a, d, r.done, r.low]); if (!r.done || r.low < -0.3) out.bad.push(['edge', a, d, r]); }
    for (const g of GATES) for (const s of [-1, 1]) for (const d of [1, -1]) { const pts = Array.from({length: 24}, (_, i) => [g.x + s * 5.2, -1984 - i * 2]); if (d < 0) pts.reverse(); const r = M.walk(pts, null, null, 3000); out.gates.push([g.x, s, d, r.done]); if (!r.done || r.low < -0.4) out.bad.push(['gate', g.x, s, d, r]); }
    // Over the edge at eleven places; then swimming to every ladder and up.
    for (const x of LADDERS) { const u = x + 9; M.foot(u, F + 2.4, Math.PI, PORT.level); CAM.yaw = Math.PI; let wet = 0; for (let k = 0; k < 240; k++) { CAM.yaw = Math.PI; H.step(); if (w.waterAt(P.x, P.z) && P.y < 1.6) wet++; } if (!wet) { out.bad.push(['fall', u, [P.x, P.y, P.z].map(v => +v.toFixed(2))]); continue; }
        // To a point before the ladder, then straight at it.
        let up = false; for (let k = 0; k < 2400 && !up; k++) { const far = Math.abs(P.x - x) > 0.7, tx = x, tz = far ? F - 4 : F + 3; CAM.yaw = Math.atan2(tx - P.x, tz - P.z); H.step(); up = P.z > F + 0.8 && P.y > PORT.level + 0.9; }
        out.ladders++; if (!up) out.bad.push(['ladder', x, [P.x, P.y, P.z].map(v => +v.toFixed(2))]); }
    // Off the ends of the quay on to the old beach: whoever is there can walk away.
    for (const [x, d] of [[X0 - 14, -1], [X1 + 14, 1]]) { const y = w.heightAt(x, -2030), r = M.walk(Array.from({length: 12}, (_, i) => [x + d * i * 2, -2030 + i]), y, null, 2400); out.beach ||= []; out.beach.push([x, +y.toFixed(2), r.done]); if (!r.done || y < 0) out.bad.push(['beach', x, y, r]); }
    // Swimming round the ship: nothing holds a swimmer; the hull stops one.
    { M.foot(170, F - 6, Math.PI, 0); let n = 0; for (let k = 0; k < 200; k++) { CAM.yaw = Math.PI; H.step(); n++; } out.hull = +P.z.toFixed(1); }
    M.stop(); return out;
}"""
# The car over the edge: it falls into the sea and the game's own rescue puts it on the road through the port.
SINK = """async () => {
    const {world2: w, INPUT} = __VH, b = H.b, out = [], {PORT} = await import('/js/world2/north/plan.js');
    for (const x of [-60, 120, 440]) { M.car(x, PORT.face + 9, Math.PI, 9, PORT.level); let wet = 0, low = 9, back = null; for (let k = 0; k < 1500 && !back; k++) { INPUT.forward = k < 60; H.step(); low = Math.min(low, b.position.y); if (w.waterAt(b.position.x, b.position.z) && b.position.y < 1) wet++; if (wet && b.position.z > PORT.face + 3 && b.position.y > PORT.level) back = k; if (k % 200 === 0) await C.wait(0); } out.push({x, wet, low: +low.toFixed(2), back, end: [b.position.x, b.position.y, b.position.z].map(v => +v.toFixed(1))}); }
    M.stop(); return out;
}"""


def walk(a, profile):
    ctx, page, errors, _ = t.session(a, profile, viewport=(320, 148))
    page.evaluate(t.MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(WALK)
    r['car'] = page.evaluate(SINK)
    ctx.close()
    return r['ladders'] >= 11 and not r['bad'] and all(q['wet'] and q['back'] for q in r['car']) and not errors, dict(**r, errors=errors[:3])


# ---- water
WATER = """async () => {
    const {world2: w} = __VH, {PORT} = await import('/js/world2/north/plan.js'), N = await import('/js/world2/north/net.js'), {land} = await import('/js/world2/north/land.js'), out = {under: 0, gap: 0, least: 99, floor: 0, sea: 0, bad: []}, o = {level: 0, depth: 0, flow: [0, 0], kind: ''};
    for (let x = PORT.x0; x <= PORT.x1; x += 2) { for (let z = PORT.face; z <= PORT.back; z += 2) { if (w.waterAt(x, z, o)) out.under++; const y = C.floor(x, z); if (Math.abs(y - PORT.level) > 0.02) out.floor++; } const q = w.waterAt(x, PORT.face - 0.4, o); if (!q) { out.gap++; out.bad.push([x, 'dry']); } else out.least = Math.min(out.least, q.depth); }
    for (const L of net_all(land)) for (let i = 0; i <= L.n; i++) for (const s of [-1, 0, 1]) { const a = N.along(L, L.s[i]), x = a.x + a.nx * s * L.half, z = a.z + a.nz * s * L.half; if (w.waterAt(x, z, o)) out.under++; if (!Number.isFinite(C.floor(x, z)) || C.floor(x, z) < 1) out.floor++; }
    // Away from the port the sea is where it was: the deep, the shoreline, the lagoon.
    for (const [x, z] of [[170, -2300], [-600, -2300], [900, -2300]]) if (w.waterAt(x, z, o)) out.sea++; return out;
    function net_all(l) { return l.net.roads; }
}"""


def water(a, profile):
    ctx, page, errors, _ = t.session(a, profile, viewport=(320, 148))
    r = page.evaluate(WATER)
    ctx.close()
    return not r['under'] and not r['gap'] and not r['floor'] and r['sea'] == 3 and r['least'] > 2 and not errors, dict(**r, errors=errors[:3])


def stills(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = t.session(a, profile, viewport=(400, 185))
    # From where a driver or a walker stands: the high views look down on the rest.
    r = page.evaluate(t.STILLS, [[v for v in VIEWS.values()], part, parts])
    ctx.close()
    bad = [q for q in ('nonFinite', 'black', 'glErrors', 'changed', 'flips') if r.get(q)]
    return not errors and not bad, dict(part=a.part, bad=bad, **r, errors=errors[:3])


# From behind the wheel every 50 to 130 m of the three new roads and the coast road, besides the views of the port.
ROAD_VIEWS = json.loads((HERE / 'north_road_views.json').read_text())
t.LIMIT['TABLET_MED'] = (90, 650000)      # T-049


def budget(a, profile):
    f.VIEWS = {**VIEWS, **ROAD_VIEWS}
    return f.budget(a, profile)


# ---- frame
FRAME = f.FRAME.replace('w.forest', 'w.north').replace('C.hour(h); const e', 'C.hour(h); if ("fov" in C) C.fov = v.fov || 62; const e')
assert 'w.north' in FRAME and 'C.fov = v.fov' in FRAME


def frame(a, profile):
    """Three rounds, the two places in turn; --part i/n takes a share of the views of both."""
    part, parts = map(int, a.part.split('/'))
    west, all_ = json.loads((HERE / 'westcoast_views.json').read_text()), {'west': {}, 'north': {}}
    street = ['hero', 'quay', 'lane', 'gate', 'corner', 'main_road', 'ramp_east', 'join_west_car', 'bank', 'join_east']
    for _ in range(f.ROUNDS):
        for name, query, views, names in (('west', '?world=2&west=1', west, f.STREETS), ('north', FLAG, VIEWS, street)):
            todo = [[n, views[n], h] for n in names for h in (13, 21.5)][part::parts]
            if name == 'west':      # its two heaviest streets are in every share: they are the limit
                hours = {h for i, h in enumerate((13, 21.5) * len(street)) if i % parts == part}
                todo = [[n, views[n], h] for n in ('A spire avenue', 'B hill street', 'hill street east') for h in sorted(hours)]
            old = t.HELP
            if name == 'west':
                t.HELP = t.HELP.replace('north', 'west').replace('/js/world2/west/', '/js/world2/westcoast/')
            try:
                ctx, page, errors, _ = t.session(a, profile, query, viewport=(844, 390))
            finally:
                t.HELP = old
            for n, h, ms in page.evaluate(FRAME, [todo, name == 'west', a.frames]):
                all_[name].setdefault((n, h), []).extend(ms)
            ctx.close()
    rows = {name: [[n, h, round(median(ms), 1), round(sorted(ms)[math.ceil(0.95 * len(ms)) - 1], 1), round(max(ms), 1)] for (n, h), ms in got.items()] for name, got in all_.items()}
    worst = {name: max(r, key=lambda q: q[3]) for name, r in rows.items()}
    # A single stalled frame decides a p95 of so few: the medians have to hold as well.
    middle = {name: max(q[2] for q in r) for name, r in rows.items()}
    return worst['north'][3] <= worst['west'][3] and middle['north'] <= middle['west'], dict(part=a.part, frames=a.frames * f.ROUNDS, medians=middle, worst=worst, columns='view, hour, median, p95, max', each=rows)


def every(a, profile):
    ctx, page, errors, cdp = t.session(a, profile, FIVE + '&north=1', viewport=(844, 390))
    pick = ('hero', 'quay', 'lane', 'aerial', 'gate', 'main_road', 'join_west_car', 'join_east', 'knoll')
    r = page.evaluate(t.BUDGET, [[n, VIEWS[n]] for n in pick])
    total = round(min(heap(page, cdp)['total'] for _ in range(2)) / t.MIB, 1)
    ctx.close()
    rows, limit = r['rows'], t.LIMIT.get(profile, t.LIMIT['other'])
    scene = [max(v['calls'] for v in rows), max(v['triangles'] for v in rows)]
    return scene[0] <= limit[0] and scene[1] <= limit[1] and not errors, dict(limit=limit, scene=scene, port=[max(v['own'] for v in rows), max(v['ownTriangles'] for v in rows)], views=[[v['name'], *v['full'], v['calls'], v['triangles'], v['own'], v['ownTriangles']] for v in rows], heapMiB=total, errors=errors[:3])


ONCE = """async views => { const w = __VH.world2, out = []; S.scan = false;
  for (const [name, v] of views) { await C.view([...v.eye, ...v.to]); const k = w.north.kit;
    for (const [what, set, all] of [['trees', [k.trees.dot, k.trees.far, k.trees.mid, k.trees.near], k.trees.n], ['containers', [k.boxes.far, k.boxes.near], k.boxes.n]]) {
      const at = new Set(); let n = 0; for (const m of set) if (m) for (let i = 0; i < m.count; i++) { n++; at.add([12, 13, 14].map(j => m.instanceMatrix.array[i * 16 + j]).join()); }
      if (n !== all || at.size !== all) out.push([name, what, all, n, at.size]); } }
  return out; }"""


def once(a, profile):
    """Sorting by distance and form leaves every container and every tree drawn exactly once."""
    ctx, page, errors, _ = t.session(a, profile, viewport=(320, 148))
    page.evaluate(t.MOVE)
    page.evaluate('C.enter()')
    bad = page.evaluate(ONCE, [[n, v] for n, v in VIEWS.items()])
    ctx.close()
    return not bad and not errors, dict(views=len(VIEWS), columns='view, what, planned, drawn, places', bad=bad, errors=errors[:3])


f.GATES.clear()
f.GATES.update(off=off, ride=ride, drive=drive, walk=walk, water=water, stills=stills, budget=budget, once=once, heap=f.tidy(t.tk9heap, True), show=t.tk9show, leak=t.tk9leak, frame=frame, all=every)
f.FIVE = FIVE.replace('&forest=1', '&north=1')      # for --all
if __name__ == '__main__':
    f.main()
