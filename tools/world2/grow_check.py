#!/usr/bin/env python3
"""T-050 stage 1 browser gates of downtown west (?grow=1). Numbers without a browser: grow_check.mjs.

  off     without the flag no file of js/world2/grow/ is loaded and the scene is the merge base's: state, collisions, floors, map, travel menu
  budget  draws and triangles of the scene at every view of grow_views.json, day and night, without the player's car: [view,
          draws, triangles without the older cities behind the walls and hills (their meshes are drawn there on main too), then with them]
  old     the same at places of downtown as it is on main, with and without the new quarter, side by side
  drive   by car from the start in downtown along every new street, the park drive and the road in the south-west, both ways
  gate    on foot through all four gates of the stadium on to the pitch, round it and out; through the lanes, market and park
  walls   on foot and by car into the walls of the new buildings, the camera backed against them (the code of cbd_check.py)
  floors  the floor under feet and wheels is the paving one sees; nobody stands in the ground
  heap    memory with the flag against without it, and after leaving; longest slice of work while arriving
  black   no black, non-finite or flickering picture at any view, day and night
  frame   frame times at old views with the flag against without it, in turn
  shots   pictures of every view, day and night, to --out
`python3 tools/world2/grow_check.py --only drive,gate PHONE_MED` from the root of the repository; drive, walls, black and frame take --part 0/3; CHROMIUM names the browser."""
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
import cbd_check as cb
import town_black_check as tb
import town_check as tc
from expand_check import heap
from hw2_check import Quiet

HERE = Path(__file__).parent
VIEWS = json.loads((HERE / 'grow_views.json').read_text())
FLAG, WITHOUT, MIB = '?grow=1', '?', 2 ** 20
# Draws and triangles of a view inside the new quarter.
LIMIT = dict(PHONE_LOW=(90, 260000), PHONE_MED=(90, 550000), TABLET_MED=(90, 650000))
# Old views: what a player sees of downtown on main; the heaviest ones of cbd_check.py and the ones that look west.
OLD_VIEWS = dict(core=[-240, 4, -105, -180, 25, -220], lantern=[-300, 4, -283, -300, 14, -340], roundabout=[-180, 250, 330, -180, 20, -220], over=[-180, 250, -60, -180, 0, -240], avenue_west=[-300, 4, -280, -560, 12, -281],
                 willow=[-560, 4, -282, -700, 10, -290], roofs_west=[-240, 60, -160, -700, 20, -240], south_west=[-468, 4, 72, -700, 12, 60], central_park=[-424, 4, -172, -420, 3, -215], edge=[-715, 4, -160, -800, 8, -160])
SETUP = """(() => {
    const {world2: w, camera, PLAYER, renderer, STATE, skyAtHour, applySkyParams} = __VH, C = window.C = {};
    C.hour = h => { STATE.timeOfDay = h; applySkyParams(skyAtHour(h)); };
    C.wait = ms => new Promise(r => setTimeout(r, ms));
    C.floor = (x, z, y) => w.deckHeightAt(x, z, y) ?? w.heightAt(x, z);
    C.eye = v => Array.isArray(v) ? v : v.eye ? [...v.eye, ...v.to] : [v.p[0], C.floor(v.p[0], v.p[2]) + v.p[1], v.p[2], v.p[3], C.floor(v.p[3], v.p[5]) + v.p[4], v.p[5]];
    C.fov = 62;
    C.set = v => { if (camera.fov !== C.fov) { camera.fov = C.fov; camera.updateProjectionMatrix(); } PLAYER.body.position.set(v[0], v[1] - 1.55, v[2]); PLAYER.group.visible = false; camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); };
    const cities = () => ['cbd', 'old', 'resort', 'bay', 'tokyo', 'west'].map(k => w[k]).filter(Boolean);
    C.settled = () => cities().every(c => c.settled || c.state === 'idle');
    C.view = async v => { let calm = 0; for (let i = 0; i < 9000 && calm < 6; i++) { C.set(v); w.update(v[0], v[2], 1 / 60); C.set(v); if (i % 8 === 0) S.draw(); calm = C.settled() ? calm + 1 : 0; if (calm < 6) await C.wait(1); } if (calm < 6) throw Error('not settled ' + cities().map(c => c.state)); C.set(v); w.update(v[0], v[2], 0); C.set(v); S.draw(); };
    C.car = on => { for (const m of [H.car.chassisGroup, ...H.car.wheelMeshes]) m.visible = on; };
    C.count = () => { const i = renderer.info; i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; };
})()"""
BUDGET = """async views => { const rows = []; S.scan = false; C.car(false);
  for (const [name, v] of views) for (const night of [0, 1]) { C.hour(night ? 21.5 : 13); C.fov = v.fov || 62; await C.view(C.eye(v)); C.count(); const all = C.count(), far = ['resort', 'old', 'bay', 'tokyo', 'west'].map(k => __VH.world2[k]?.group).filter(g => g?.visible); for (const g of far) g.visible = false; C.count(); const own = C.count(); for (const g of far) g.visible = true; rows.push([name + (night ? ' night' : ' day'), ...own, ...all]); }
  return {rows, stats: {...__VH.world2.cbd.stats, step: undefined}}; }"""


def session(a, profile, query=FLAG, viewport=(844, 390), serve=None):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query, viewport=viewport, serve=serve)
    want = profile.split('_')[1]
    got = page.evaluate("name => { const {STATE} = __VH; for (let k = 0; k < 4 && STATE.quality !== name; k++) document.getElementById('pill-quality').click(); STATE.qualityManual = true; return STATE.quality; }", want)
    assert got == want, got
    page.evaluate(tb.SETUP)
    page.evaluate(SETUP)
    return ctx, page, errors, cdp


def budget(a, profile):
    names = a.view.split(',') if a.view else list(VIEWS)
    ctx, page, errors, _ = session(a, profile)
    r = page.evaluate(BUDGET, [[n, VIEWS[n]] for n in names])
    ctx.close()
    calls, triangles = LIMIT.get(profile, (90, 650000))
    # Views that look into older districts are measured against main (gate old).
    own = [q for q in r['rows'] if not q[0].startswith(('from_core', 'aerial'))]
    over = [q for q in own if q[1] > calls or q[2] > triangles]
    return not over and not r['stats']['overflow'] and not errors, dict(limit=[calls, triangles], worst=[max(q[1] for q in own), max(q[2] for q in own)], over=over,
        # The limit is judged on downtown, land and sky; the skylines of the other cities, which are in the picture's angle even behind houses, are counted in the second pair.
        columns='view, draws and triangles without the other cities (judged), draws and triangles of the whole scene (reported)', wholeOver=[[q[0], *q[3:]] for q in own if q[3] > calls or q[4] > triangles], **r, errors=errors[:3])


def old(a, profile):
    got = {}
    for side, query in (('main', WITHOUT), ('grow', FLAG)):
        ctx, page, errors, _ = session(a, profile, query)
        got[side] = {q[0]: q[3:] for q in page.evaluate(BUDGET, [[n, v] for n, v in OLD_VIEWS.items() if not a.view or n in a.view.split(',')])['rows']}
        ctx.close()
    rows = [[n, *got['main'][n], *got['grow'][n]] for n in got['main']]
    calls, triangles = LIMIT.get(profile, (90, 650000))
    bad = [q for q in rows if (q[3] > max(calls, q[1] + 8)) or q[4] > max(triangles, q[2] + 60000) or q[4] - q[2] > 60000 or q[3] - q[1] > 8]
    return not bad, dict(columns='view, main draws, main triangles, branch draws, branch triangles', bad=bad, more=[max(q[3] - q[1] for q in rows), max(q[4] - q[2] for q in rows)], rows=rows)


def shots(a, profile):
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    ctx, page, errors, _ = session(a, profile, viewport=tuple(map(int, a.size.split('x'))))
    page.add_style_tag(content='body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important } canvas { visibility: visible }')
    counts = []
    for n in (a.view.split(',') if a.view else VIEWS):
        for tag, hour in (('day', 13), ('night', 21.5)):
            if a.hours and tag not in a.hours:
                continue
            r = page.evaluate('async ([v, h]) => { S.scan = false; C.car(false); C.hour(h); C.fov = v.fov || 62; await C.view(C.eye(v)); const n = C.count(); S.draw(); return [n, __VH.renderer.domElement.toDataURL("image/jpeg", 0.9)]; }', [VIEWS[n], hour])
            (out / f'{n}_{tag}.jpg').write_bytes(base64.b64decode(r[1].split(',')[1]))
            counts.append([n, tag, *r[0]])
    ctx.close()
    return not errors, dict(counts=counts, errors=errors[:3])


# ---- off: what the scene is without the flag, against the merge base of this branch and main.
def merge_base():
    return subprocess.run(['git', 'merge-base', 'HEAD', 'origin/main'], capture_output=True, text=True, check=True).stdout.strip()


def old_files():
    sha = merge_base()
    out = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=M', sha, '--', 'js/world2'], capture_output=True, text=True, check=True).stdout.split()
    return {f: sha for f in out}


STATE = (bc.STATE.replace('near = [340, 1460, 1800, 2470]', 'near = [-1200, -500, -760, 330]').replace("[k, b, s] of [['bay', near, 6]", "[k, b, s] of [['here', near, 7]")
         .replace("['bay', 900, 2130, 1.7]", "['here', -960, -220, 2]").replace('[[905, 2060], [700, 1980], [1220, 2080], [905, 2330], [96, 24]]', '[[-960, -280], [-720, -160], [-1100, 60], [-780, 240], [96, 24]]')
         .replace("out.towns =", "let n = 0; __VH.scene.traverse(() => n++); out.sceneObjects = n; out.bodies = __VH.physicsWorld.bodies.length; const city = w.cbd.plan; out.plan = h(new TextEncoder().encode(JSON.stringify([city.cells, city.roads, city.lines, city.signals, city.buildings]))); out.props = Object.keys(city.props).map(k => h(new Uint8Array(city.props[k].data.buffer))).join(' '); out.towns ="))
assert "'here', near, 7" in STATE and "'here', -960" in STATE and '[-1100, 60]' in STATE


def off(a, profile):
    rows, files = {}, {}
    for side, query, serve in (('head', WITHOUT, None), ('grow0', '?grow=0', None), ('main', WITHOUT, old_files())):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        a.browser.new_context = patched
        try:
            ctx, page, errors, _ = session(a, profile, query, viewport=(480, 222), serve=serve)
            rows[side] = dict(**page.evaluate(STATE), files=len(set(seen)), errors=errors[:2])
        finally:
            a.browser.new_context = new
        files[side] = sum('/grow/' in u for u in seen)
        ctx.close()
    different = [(side, k, rows[side][k], rows['main'][k]) for side in ('head', 'grow0') for k in rows['main'] if rows[side][k] != rows['main'][k]]
    return not different and not any(files.values()), dict(different=[d[:2] for d in different], sample=different[:3], growFilesLoaded=files, values=len(rows['main']))


# ---- drive: every street of the quarter, the park drive and the road in the south-west, both ways, in the right-hand lane. The
# wheel holds the line; whatever stands in the way slows the car or is hit, whatever floats or gapes shows under the tyres.
LINES = """const V = [[-1080, -640, 200], [-960, -640, -400], [-960, -160, 200], [-840, -640, 200], [-720, -640, 200]], R = [-640, -520, -400, -160, -40, 80, 200], roads = __VH.world2.cbd.plan.roads.filter(r => !r.m && (r.id.startsWith('park-') || r.id === 'south-west'));
    const lines = [...V.map(([x, a, b]) => ({id: `x ${x} ${a}`, pts: [[x, a], [x, b]], side: x === -720 ? 2.3 : 2.3, v: 16})), ...R.map(z => ({id: `z ${z}`, pts: [[-600, z], [-1080, z]], side: 2.3, v: 16})), {id: 'z -280', pts: [[-600, -280], [-840, -280]], side: 2.3, v: 16}, ...roads.map(r => ({id: r.id, pts: r.path, side: 1.7, v: 9}))];
"""
RIDE = """async ([part, parts]) => {
    const {world2: w, INPUT} = __VH, b = H.b, out = []; let hits = [];
    """ + LINES + """
    const hear = e => { const o = e.body; if (o && o.type === 2) { const n = e.contact.ni; if (Math.abs(n.y) < 0.5) hits.push([+b.position.x.toFixed(1), +b.position.z.toFixed(1)]); } }; b.addEventListener('collide', hear);
    const jobs = lines.flatMap(l => [l, {...l, id: l.id + ' back', pts: l.pts.slice().reverse()}]).filter((_, i) => i % parts === part);
    for (const {id, pts, side, v: fast} of jobs) {
        // The lane: the centre line moved to the right.
        const S = [0]; for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const long = S.at(-1);
        const P = u => { let i = 1; while (i < S.length - 1 && S[i] < u) i++; const a = pts[i - 1], c = pts[i], l = S[i] - S[i - 1], t = (u - S[i - 1]) / l, x = (c[0] - a[0]) / l, z = (c[1] - a[1]) / l; return [a[0] + (c[0] - a[0]) * t - z * side, a[1] + (c[1] - a[1]) * t + x * side, x, z]; };
        let u = 3, q = P(u), n = 0, slow = 99, gap = 0, step = 0, was = null, loose = 0, at = null, wide = 0; const steps0 = 45;
        H.place(q[0], q[1], Math.atan2(q[2], q[3]), fast * 0.7); b.position.y = C.floor(q[0], q[1], 99) + 0.8; w.prime(q[0], q[1]); hits = [];
        while (u < long - 3 && n++ < 9000) {
            q = P(Math.min(long, u + 6)); const v = b.velocity, k = Math.hypot(v.x, v.z), yaw = Math.atan2(q[0] - b.position.x, q[1] - b.position.z); INPUT.forward = k < fast;
            b.quaternion.setFromEuler(0, yaw, 0); v.x = Math.sin(yaw) * k; v.z = Math.cos(yaw) * k; H.step();
            let best = 1e9, bu = u; for (let d = u - 1; d < u + 3; d += 0.25) { const p = P(Math.max(0, Math.min(long, d))), e = Math.hypot(p[0] - b.position.x, p[1] - b.position.z); if (e < best) { best = e; bu = d; } } u = Math.max(u, bu);
            if (n < steps0) { hits = []; continue; }
            wide = Math.max(wide, best); const y = C.floor(b.position.x, b.position.z, b.position.y), g = Math.abs(H.tire() - y); if (g > gap) { gap = g; at = [+b.position.x.toFixed(1), +b.position.z.toFixed(1)]; } if (g > 0.12) loose++;
            if (was !== null) step = Math.max(step, Math.abs(y - was)); was = y; if (k < slow) slow = k;
            if (n % 240 === 0) await C.wait(0);
        }
        out.push({id, done: u >= long - 3, metres: Math.round(long), slow: +slow.toFixed(1), gap: +gap.toFixed(3), at, step: +step.toFixed(3), loose: +(loose / n).toFixed(3), wide: +wide.toFixed(2), hits: hits.length, first: hits[0]});
    }
    b.removeEventListener('collide', hear); INPUT.forward = INPUT.joyActive = false; return out;
}"""


def drive(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(RIDE, [part, parts])
    ctx.close()
    bad = [q for q in r if not q['done'] or q['hits'] or q['gap'] > 0.2 or q['step'] > 0.08 or q['loose'] > 0.03 or q['slow'] < 5 or q['wide'] > 2]
    return bool(r) and not bad and not errors, dict(part=a.part, bad=bad, runs=len(r), metres=sum(q['metres'] for q in r), worstGap=max(q['gap'] for q in r), worstStep=max(q['step'] for q in r), slowest=min(q['slow'] for q in r), errors=errors[:3])


# ---- gate: on foot through each gate on to the pitch and out through the one opposite, round the pitch, through lanes, yards, market and park.
FEET = """async () => {
    const {world2: w} = __VH, city = w.cbd.plan, {CENTRE: [X, Z]} = await import('/js/world2/grow/stadium.js'), PATHS = {}, out = {};
    PATHS['stadium south to north'] = [[X, Z + 106], [X, Z + 56], [X + 12, Z + 48], [X, Z], [X - 12, Z - 48], [X, Z - 56], [X, Z - 106]]; PATHS['stadium north to south'] = PATHS['stadium south to north'].slice().reverse();
    PATHS['stadium east to west'] = [[X + 106, Z], [X + 60, Z], [X, Z], [X - 60, Z], [X - 90, Z]]; PATHS['stadium west to east'] = [[X - 90, Z], [X - 60, Z], [X, Z], [X + 60, Z], [X + 106, Z]];
    PATHS['round the pitch'] = [[X - 25, Z - 42], [X + 25, Z - 42], [X + 25, Z + 42], [X - 25, Z + 42], [X - 25, Z - 42]];
    for (const c of city.cells) if (c.type === 'W') { const [x0, x1, z0, z1] = c.slab; if (c.lane) { const l = c.lane; PATHS['lane ' + c.id] = l.X ? [[x0 + 1, l.at], [x1 - 1, l.at]] : [[l.at, z0 + 1], [l.at, z1 - 1]]; } if (c.yard) PATHS['yard ' + c.id] = [[c.gate, z1 - 1], [c.gate, c.yard[3] - 2], [c.gate, (c.yard[2] + c.yard[3]) / 2], [c.gate, z1 - 1]]; }
    const k = city.cells.find(c => c.type === 'K'), [x0, x1, z0, z1] = k.slab; PATHS.market = [[k.cx, z1 - 1], [k.cx, z0 + 58], [k.cx - 8, z0 + 40], [k.cx, z0 + 32], [k.cx, z0 + 6], [k.cx, z0 + 1]];
    for (const r of city.roads) if (r.id.startsWith('walk-')) PATHS['park ' + r.id] = r.pts;
    for (const id in PATHS) { out[id] = M.walk(PATHS[id], C.floor(...PATHS[id][0], 99), null, 9000); await C.wait(0); }
    // Every pitch, seat and pavement has its floor: standing still in the middle one stands on the grass.
    M.foot(X, Z, 0); M.stop(); H.step(60); out.pitch = {done: Math.abs(__VH.PLAYER.body.position.y - 1.22 - C.floor(X, Z, 99)) < 0.08, low: 0, end: [X, +(__VH.PLAYER.body.position.y - 1.22).toFixed(2), Z], n: 60}; return out;
}"""


def gate(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(bc.MOVE)
    r = page.evaluate(FEET)
    ctx.close()
    bad = {k: v for k, v in r.items() if not v['done'] or v['low'] < -0.12}
    return not bad and len(r) > 20 and not errors, dict(paths=len(r), bad=bad, lowest=min(v['low'] for v in r.values()), errors=errors[:3])


# ---- walls: the gates of cbd_check.py for buildings (run and drive into them, camera backed against them) on those of the quarter.
def walls(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = cb.session(a, profile, FLAG, viewport=(320, 148), baseline=False)
    page.evaluate("() => { const {buildings: B, cells} = __VH.world2.cbd.plan; C.sample = () => B.filter(b => b.type === 'works' && cells[b.cell].type === 'W').filter((b, i) => i % 3 === 0); }")
    q = [6, part, parts]
    w, d, c = page.evaluate(cb.WALK, q), page.evaluate(cb.RIDE.replace("const streets = city ?", "const streets = city ? [] : false ?"), q), page.evaluate(cb.FOLLOW, q)
    ctx.close()
    return w['walls'] > 20 and not w['entered'] and not w['stuck'] and not w['notReached'] and not d['entered'] and not c['inside'] and not errors, dict(part=a.part, walk=w, crashes=d['crashes'], drivenIn=d['entered'], camera=c, errors=errors[:3])


# ---- floors: the height the game reports against the highest paving, grass or terrain drawn there.
FLOORS = """async () => {
    const F = await import('/js/world2/cbd/far.js'), {world2: w} = __VH, city = w.cbd.plan, it = F.groundSteps(city); let r; do r = it.next(); while (!r.done); const g = r.value, pos = g.pos, idx = g.i;
    const CELL = 4, X0 = -1200, Z0 = -700, W = 130, D = 240, buckets = new Map(), T = [];
    for (let k = 0; k < g.n; k += 3) { const v = [0, 1, 2].map(q => { const i = idx[k + q] * 3; return [pos[i], pos[i + 1], pos[i + 2]]; }), x0 = Math.min(v[0][0], v[1][0], v[2][0]), x1 = Math.max(v[0][0], v[1][0], v[2][0]), z0 = Math.min(v[0][2], v[1][2], v[2][2]), z1 = Math.max(v[0][2], v[1][2], v[2][2]);
        const area = Math.abs((v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) - (v[2][0] - v[0][0]) * (v[1][2] - v[0][2])); if (area < 1e-4 || x1 < X0 || x0 > X0 + W * CELL) continue; const t = T.push(v) - 1;
        for (let i = Math.floor((x0 - X0) / CELL); i <= (x1 - X0) / CELL; i++) for (let j = Math.floor((z0 - Z0) / CELL); j <= (z1 - Z0) / CELL; j++) { const b = i * 1000 + j; buckets.get(b)?.push(t) ?? buckets.set(b, [t]); } }
    const drawn = (x, z) => { let y = w.meshHeightAt(x, z); for (const t of buckets.get(Math.floor((x - X0) / CELL) * 1000 + Math.floor((z - Z0) / CELL)) || []) { const [a, b, c] = T[t], d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]), p = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, q = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (p >= 0 && q >= 0 && p + q <= 1) y = Math.max(y, p * a[1] + q * b[1] + (1 - p - q) * c[1]); } return y; };
    const inside = (x, z) => city.buildings.some(b => x > b.r[0] - 0.5 && x < b.r[1] + 0.5 && z > b.r[2] - 0.5 && z < b.r[3] + 0.5), out = {points: 0, off: 0, worst: 0, sample: [], where: {}};
    for (let x = -1163.3; x < -716; x += 3.7) for (let z = -646.1; z < 216; z += 3.9) { if (inside(x, z) || Math.hypot(x + 973, z + 280) < 100) continue; out.points++; const e = C.floor(x, z, 99) - drawn(x, z); if (Math.abs(e) > 0.12) { out.off++; const k = Math.floor(x / 20) * 20 + ',' + Math.floor(z / 60) * 60; out.where[k] = (out.where[k] || 0) + 1; if (out.sample.length < 12) out.sample.push([+x.toFixed(1), +z.toFixed(1), +e.toFixed(2)]); } out.worst = Math.max(out.worst, Math.abs(e)); }
    return out;
}"""


def floors(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(FLOORS)
    ctx.close()
    # Kerbs: a sample on the edge itself reads one side or the other.
    return r['points'] > 10000 and r['off'] <= r['points'] * 0.004 and not errors, dict(**r, errors=errors[:3])


# ---- heap: standing in the quarter with the flag against the same place without it; nothing stays after leaving; slices while arriving.
STAY = "async p => { S.scan = false; await C.view(C.eye(p)); await C.wait(300); }"
AWAY = "async () => { const w = __VH.world2; w.prime(1800, -900); for (let i = 0; i < 4000 && w.cbd.state !== 'idle'; i++) { C.set([1800, 60, -900, 1700, 20, -900]); w.update(1800, -900, 1 / 60); S.draw(); await C.wait(1); } if (w.cbd.state !== 'idle') throw Error('stays ' + w.cbd.state); await C.wait(200); }"
COUNTS = "() => { const m = __VH.renderer.info.memory; return [__VH.physicsWorld.bodies.length, m.geometries, m.textures]; }"


def memory(a, profile):
    out = {}
    for side, query in (('main', WITHOUT), ('grow', FLAG)):
        ctx, page, errors, cdp = session(a, profile, query, viewport=(320, 148))
        place, rows, counts = [-860, 20, -160, -960, 5, -240], [], []
        for _ in range(3):
            page.evaluate(STAY, place)
            inside = min(heap(page, cdp)['total'] for _ in range(2)) / MIB
            gpu = page.evaluate("() => { let n = 0; const seen = new Set(), size = (a, k, g) => a.array ? a.array.byteLength : a.count * (k === 'index' ? g.attributes.position.count > 65535 ? 4 : 2 : ['normal', 'color', 'aMat'].includes(k) ? 4 : a.itemSize * 4); __VH.world2.cbd.group.traverse(o => { const g = o.geometry; if (!g || seen.has(g)) return; seen.add(g); for (const k in g.attributes) n += size(g.attributes[k], k, g); if (g.index) n += size(g.index, 'index', g); }); return n / 1048576; }")
            texture = page.evaluate("() => { let t; __VH.world2.cbd.group.traverse(o => { t ||= o.material?.uniforms?.uLayers?.value; }); return t.image.width * t.image.height * t.image.depth * 4 * 4 / 3 / 1048576; }")
            slice_ = page.evaluate('() => __VH.world2.cbd.stats.maxSliceMs')
            page.evaluate(AWAY)
            rows.append([round(inside, 2), round(min(heap(page, cdp)['total'] for _ in range(2)) / MIB, 2), round(gpu, 2), round(slice_, 1)])
            counts.append(page.evaluate(COUNTS))
        out[side] = dict(columns='inside MiB, after leaving MiB, geometry of downtown MiB, longest slice ms', rows=rows, counts=counts, texture=texture, errors=errors[:3])
        ctx.close()
    # All of it: the heap, what the graphics card holds of downtown's geometry and its texture layers.
    total = {k: median(r[0] + r[2] for r in v['rows']) + v['texture'] for k, v in out.items()}
    more = total['grow'] - total['main']
    gone = out['grow']['counts']
    leak = out['grow']['rows'][-1][1] - out['grow']['rows'][1][1]
    return more <= 40 and leak < 1 and gone[1] == gone[2] and not out['grow']['errors'], dict(moreMiB=round(more, 2), leftPerVisitMiB=round(leak, 2), **out)


# ---- black: points all over the quarter, four headings each, four hours of the day: no black or broken picture, no surfaces that fight for the same depth.
def black(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(400, 185))
    points = page.evaluate('l => l.map(v => C.eye(v).slice(0, 3))', [v for n, v in VIEWS.items()])
    r = page.evaluate(bc.STILLS, [points, part, parts])
    ctx.close()
    return not (r['nonFinite'] or r['black'] or r['glErrors'] or r['changed'] or r['flips']) and not errors, dict(part=a.part, **r, errors=errors[:3])


# ---- frame: the same old views with and without the flag, in two pages of one browser, in turn.
FRAME = """async ([views, count]) => { const out = [], gl = __VH.renderer.getContext(), px = new Uint8Array(4), w = __VH.world2; S.scan = false; C.hour(13);
    for (const v of views) { const e = C.eye(v); await C.view(e); for (let i = 0; i < 3; i++) S.draw(); const ms = []; for (let i = 0; i < count; i++) { const t = performance.now(); w.update(e[0], e[2], 1 / 60); C.set(e); S.draw(); __VH.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); } out.push(ms); } return out; }"""


def frame(a, profile):
    names = a.view.split(',') if a.view else ['core', 'lantern', 'avenue_west', 'roofs_west', 'central_park', 'willow']
    part, parts = map(int, a.part.split('/'))
    names = names[part::parts]
    pages = {side: session(a, profile, query, viewport=(480, 222)) for side, query in (('main', WITHOUT), ('grow', FLAG))}
    got = {k: [[] for _ in names] for k in pages}
    for k in range(4):
        for side in (('main', 'grow'), ('grow', 'main'))[k % 2]:
            for i, ms in enumerate(pages[side][1].evaluate(FRAME, [[OLD_VIEWS[n] for n in names], 8])):
                got[side][i] += ms
    for p in pages.values():
        p[0].close()
    rows = [[n, round(median(got['main'][i]), 1), round(median(got['grow'][i]), 1)] for i, n in enumerate(names)]
    ratio = sum(r[2] for r in rows) / sum(r[1] for r in rows)
    return ratio <= 1.1, dict(ratio=round(ratio, 3), columns='view, main ms, branch ms (medians, software renderer)', rows=rows)


GATES = dict(off=off, budget=budget, old=old, drive=drive, gate=gate, walls=walls, floors=floors, heap=memory, black=black, frame=frame, shots=shots)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(k for k in GATES if k != 'shots'))
    p.add_argument('--view', default='')
    p.add_argument('--part', default='0/1')
    p.add_argument('--out', default='/tmp/grow_shots')
    p.add_argument('--size', default='960x540')
    p.add_argument('--hours', default='')
    p.add_argument('--frames', type=int, default=30)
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
