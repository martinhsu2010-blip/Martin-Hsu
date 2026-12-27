#!/usr/bin/env python3
"""T-050 stage 2 browser gates of the uptown quarter, the vineyards and the brook park (?grow=1&uptown=1). Numbers without a browser: uptown_check.mjs.

  off     without uptown=1 no file of js/world2/uptown/ is loaded and the scene is that of the merge base with main, with grow, without it,
          and with uptown=1 alone: state, collisions, floors, water, map, travel menu
  budget  draws and triangles of every view of uptown_views.json, day and night, without the player's car (columns: see grow_check.py)
  old     the same at places of downtown and of the old town as they are on main, with and without the new quarter, side by side
  drive   every street, the villa road, the park road over both bridges and the joins with the old town, both ways, parked cars at the kerb
  route   by car from the start in downtown over the park road, through uptown, up the villa road, out into the old town and back over the quay
  foot    every foot passage from end to end, the paths and bridges of the park, round the square; wading through the brook
  keepout a car steered into the foot passages stays outside
  walls   houses, minster, villas, basins, bridge parapets and dry-stone walls stop a runner and a car
  camera  the camera behind the player never ends in a house or under the ground
  heap    memory with the flag against without it, and after leaving; longest slice of work while arriving
  black   no black, non-finite or flickering picture, day and night
  frame   frame times at old views with the flag against without it, in turn
  shots   pictures of every view to --out
`python3 tools/world2/uptown_check.py --only drive,foot --part 0/3 PHONE_MED` from the root of the repository; CHROMIUM names the browser."""
import json
import subprocess
from pathlib import Path
from statistics import median

import bay_check as bc
import grow_check as gc
import town_check as tc
from expand_check import heap

# cbd_oldtown_check.py asks git for its old base commit when it is loaded; a shallow clone does not have it, and nothing here needs it.
_ask = subprocess.check_output
subprocess.check_output = lambda cmd, **kw: b'none' if cmd[:2] == ['git', 'rev-parse'] else _ask(cmd, **kw)
import cbd_oldtown_check as oc  # noqa: E402
subprocess.check_output = _ask

HERE = Path(__file__).parent
FLAG, WITHOUT, MIB = '?grow=1&uptown=1', '?grow=1&uptown=0', 2 ** 20
gc.VIEWS = json.loads((HERE / 'uptown_views.json').read_text())
gc.FLAG, gc.WITHOUT = FLAG, WITHOUT
gc.session.__defaults__ = (FLAG, *gc.session.__defaults__[1:])      # its default was read before the line above
gc.SETUP = gc.SETUP.replace("['cbd', 'old',", "['cbd', 'old', 'uptown',")
# Old views: downtown's south-west and river, the old town's west, a few that look right at the new quarter.
gc.OLD_VIEWS = dict(core=[-240, 4, -105, -180, 25, -220], roundabout=[-180, 250, 330, -180, 20, -220], south_west=[-468, 4, 72, -700, 12, 60], corner=[-572, 4, 190, -640, 6, 300], bank=[-480, 4, 341, -640, 8, 560], river=[-300, 4, 341, -560, 10, 700],
                    old_quay=[-500, 5, 592, -300, 8, 600], old_west=[-470, 6, 700, -548, 10, 760], old_square=[-92, 5, 708, -92, 8, 600], old_dome=[182, 8, 935, 182, 6, 1000], old_roofs=[-480, 60, 700, -150, 0, 820], old_look_west=[-330, 60, 900, -640, 10, 860])

# ---- the gates of the old town (cbd_oldtown_check.py) in the new quarter: its plan comes from node, its land from uptown/land.js.
PLAN = "import('./js/world2/uptown/build.js').then(async m => { await m.quarter(); const c = (await import('./js/world2/oldtown/plan.js')).planCity(), U = await import('./js/world2/uptown/map.js'); console.log(JSON.stringify({houses: c.houses.map(h => ({id: h.id, kind: h.kind, P: h.P, F: h.F, front: h.front, level: h.level})), passages: c.passages.map(p => ({id: p.id, a: p.a, b: p.b, w: p.w})), special: c.special.map(o => ({id: o.id, kind: o.kind, x: o.x, z: o.z, ry: o.ry, hx: o.hx, hz: o.hz, boxes: o.boxes})), water: c.water, paths: U.PATHS})); })"
LAND = """async plan => { const a = await import('/js/world2/oldtown/land.js'), U = await import('/js/world2/uptown/land.js'); window.UP = plan;
    window.UL = {...U, lineGap: a.lineGap, STREETS: [...U.STREETS, ...U.ROADS, ...U.OUT, ...a.JOINS]}; }"""


def own(js):
    for a, b in (("await import('/js/world2/oldtown/land.js')", 'window.UL'), ("(await import('/js/world2/oldtown/plan.js')).planCity()", 'window.UP'), ('world2.old.', 'world2.uptown.'), ('w.old', 'w.uptown'), ('(x = -75, z = 625)', '(x = -583, z = 836)')):
        js = js.replace(a, b)
    return js


def session(a, profile):
    a.baseline = False
    ctx, page, errors, _ = oc.session(a, profile, FLAG, viewport=(320, 148), help=False)
    page.wait_for_function('() => __VH.world2.uptown', timeout=60000)
    page.evaluate(own(oc.HELP))
    page.evaluate(oc.MOVE)
    page.evaluate(LAND, json.loads(subprocess.check_output(['node', '-e', PLAN], cwd=HERE.parent.parent)))
    page.evaluate('C.enter()')
    return ctx, page, errors


def part(a):
    return list(map(int, a.part.split('/')))


def drive(a, profile):
    ctx, page, errors = session(a, profile)
    r = page.evaluate(own(oc.DRIVE), part(a))
    ctx.close()
    bad = [q for q in r if not q['done'] or q['touches'] or q['step'] > 0.3 or q['inside'] or q['slow'] < 2]
    return bool(r) and not bad and not errors, dict(part=a.part, runs=len(r), metres=sum(q['metres'] for q in r), parkedCarsPassed=sum(q['cars'] for q in r), worstStep=max(q['step'] for q in r), slowest=min(q['slow'] for q in r), bad=bad, errors=errors[:3])


# One drive on streets only: start in downtown, park road, upper ring, villa road, on round the ring, westgate, the old town; then the quay back.
ROUTE = """async () => {
    const S = Object.fromEntries(UL.STREETS.map(s => [s.id, s])), line = (id, from, to) => { const s = S[id], q = p => UL.along(s, p[0], p[1])[0], a = from ? q(from) : 0, b = to ? q(to) : s.length, n = Math.ceil(Math.abs(b - a) / 2), dir = Math.sign(b - a), cars = __VH.world2.uptown.plan.props.car, side = q => { if (s.h >= 4.4) return dir * (s.h / 2 - 1.25); if (!cars) return 0; let l = 0, r = 0; const [x, z, nx, nz] = UL.walk(s, q); for (const c of cars) { const d = Math.hypot(c[0] - x, c[1] - z); if (d < 9 && UL.lineGap(s, c[0], c[1]) < s.h) (c[0] - x) * nx + (c[1] - z) * nz > 0 ? r++ : l++; } return r && l ? 0 : r ? 2.3 - s.h : l ? s.h - 2.3 : 0; }; return Array.from({length: n + 1}, (_, k) => { const q = a + (b - a) * k / n, [x, z, nx, nz] = UL.walk(s, q), o = (side(q - 3) + side(q) + side(q + 3)) / 3; return [x + nx * o, z + nz * o]; }); };
    const end = (id, e) => e ? S[id].line.at(-1) : S[id].line[0], road = __VH.world2.cbd.plan.roads.find(r => r.id === 'south-west'), ways = {};
    ways.up = [...line('park-street'), ...line('ring-out', end('park-street', 1), end('villa-road', 0)), ...line('villa-road')]; ways.down = [...line('ring-out', end('villa-road', 1), end('westgate', 1)), ...line('westgate', end('westgate', 1), end('westgate', 0)), ...line('join-westgate')];
    ways.quay = [...line('join-quay', end('join-quay', 1), end('join-quay', 0)), ...line('quay-west'), ...line('park-street', end('park-street', 1), end('park-street', 0))]; const out = {};
    for (const id in ways) { const P = []; for (const p of ways[id]) { const n = P.length, q = P[n - 1], o = P[n - 2]; if (n && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4 || o && Math.hypot(p[0] - q[0], p[1] - q[1]) < 6 && (p[0] - q[0]) * (q[0] - o[0]) + (p[1] - q[1]) * (q[1] - o[1]) < 0) continue; P.push(p); }      // no step back where the lanes of two streets cross
        // Nor the point in the middle of the crown when the lanes on both sides of it already meet.
        for (let i = 1; i < P.length - 1; i++) { const u = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]], v = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]], a = Math.hypot(...u), b = Math.hypot(...v); if (Math.min(a, b) < 3 && u[0] * v[0] + u[1] * v[1] < 0.2 * a * b) { P.splice(i, 1); i = Math.max(0, i - 2); } }
        const Q = [0]; for (let i = 1; i < P.length; i++) Q.push(Q[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
        const at = u => { let i = 1; while (i < Q.length - 1 && Q[i] < u) i++; const t = Math.min(1, (u - Q[i - 1]) / (Q[i] - Q[i - 1])); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
        let gap = 0; for (let i = 1; i < P.length; i++) gap = Math.max(gap, Q[i] - Q[i - 1]); out[id] = {metres: Math.round(Q.at(-1)), jump: C.r(gap), ...M.ride(at, Q.at(-1), 9)}; }
    void road; M.stop(); return out;
}"""


def route(a, profile):
    ctx, page, errors = session(a, profile)
    r = page.evaluate(ROUTE)
    ctx.close()
    # Over the crown of a junction the way jumps from one lane to another: more than a street's width would be a gap in the streets.
    return all(q['done'] and not q['touches'] and not q['inside'] and q['jump'] < 12 and q['step'] <= 0.3 for q in r.values()) and not errors, dict(**r, errors=errors[:3])


FOOT = """async () => {
    const out = {}, c = UL.MINSTER, ring = (r, a0, a1, n = 40) => Array.from({length: n + 1}, (_, k) => { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; return [c.x + r * Math.cos(a), c.z + r * Math.sin(a)]; }), ways = Object.fromEntries(UP.paths.map((p, i) => ['path ' + i, p]));
    for (const i in UP.paths) ways['path back ' + i] = UP.paths[i].slice().reverse();
    ways['round the fountain'] = ring(11.6, 0, 360); ways['round the square'] = ring(27.6, -80, 80); ways.arcade = ring(34.8, -70, -20);
    for (const b of UL.BRIDGES) for (const d of [-1, 1]) { const w = b.street ? b.street.h + 0.8 : 0; ways['bridge ' + b.id + d] = b.path.map(p => [p[0] + p[2] * w * d, p[1] + p[3] * w * d]); if (d < 0) ways['bridge ' + b.id + d].reverse(); }
    for (const k in ways) { out[k] = M.walk(ways[k], 6000, 1.5); await C.wait(0); }
    // Through the brook: wading, on its bed, and out on the other side.
    const w = __VH.world2, P = __VH.PLAYER.body.position; out.wade = []; for (const i of [22, 34]) { const b = UL.brook[i], q = UL.brook[i + 1], l = Math.hypot(q[0] - b[0], q[1] - b[1]), n = [-(q[1] - b[1]) / l, (q[0] - b[0]) / l], e = d => [b[0] + n[0] * d, b[1] + n[1] * d]; const r = M.walk([e(-7), e(7)], 1500, 1), at = w.waterAt(b[0], b[1]); out.wade.push({...r, depth: at && C.r(at.depth), kind: at && at.kind}); }
    M.stop(); void P; return out;
}"""


def foot(a, profile):
    ctx, page, errors = session(a, profile)
    r = page.evaluate(own(oc.WALK).replace("if (part === 0) {", "if (false) {"), part(a))
    more = page.evaluate(FOOT) if part(a)[0] == 0 else {}
    ctx.close()
    wade = more.pop('wade', [])
    bad = {k: v for k, v in more.items() if not v['done'] or v['low'] < -0.3}
    return r['passages'] > 5 and not r['bad'] and not bad and all(w['done'] and w['depth'] and w['depth'] > 0.2 for w in wade) and not errors, dict(part=a.part, **r, ways=len(more), badWays=bad, wade=wade, errors=errors[:3])


def keepout(a, profile):
    ctx, page, errors = session(a, profile)
    r = page.evaluate(own(oc.KEEPOUT), part(a))
    ctx.close()
    return r['runs'] > 5 and not r['inside'] and not errors, dict(part=a.part, **{**r, 'inside': [len(r['inside']), *r['inside'][:12]]}, errors=errors[:3])


# Every n-th wall of the open land and each parapet: run and drive at it from both sides; on its other side afterwards means through it.
STONE = """async ([part, parts]) => {
    const {INPUT, PLAYER} = __VH, P = PLAYER.body.position, b = H.b.position, out = {pieces: 0, foot: 0, car: 0, through: []}, all = UP.special.flatMap(o => (o.boxes || []).map(q => ({kind: o.kind, x: o.x + (o.kind === 'villa' ? 0 : q[0]), z: o.z + (o.kind === 'villa' ? 0 : q[1]), hx: q[2], ry: q[6] || 0, y1: q[5]}))).filter(o => ['bridge', 'terrace', 'fence'].includes(o.kind) && o.hx > 0.9 && o.hx < 2.6);
    const count = {bridge: 0, terrace: 0, fence: 0}, every = {bridge: 4, terrace: 40, fence: 16};
    for (const o of all) { if (count[o.kind]++ % (every[o.kind] * parts) !== part * every[o.kind]) continue; out.pieces++; const n = [Math.sin(o.ry), Math.cos(o.ry)];
        for (const s of [1, -1]) { const at = d => [o.x + n[0] * d * s, o.z + n[1] * d * s], side = q => ((q.x - o.x) * n[0] + (q.z - o.z) * n[1]) * s, along = q => Math.abs((q.x - o.x) * n[1] - (q.z - o.z) * n[0]), yaw = Math.atan2(-n[0] * s, -n[1] * s);
            const top = o.y1, a = at(1.6), fa = Math.max(C.floor(a[0], a[1]), C.floor(...at(0.5))); if (o.kind === 'bridge' && fa < top - 1.6) continue;      // under the arches
            if (fa < top - 0.7 && fa > top - 3 && C.free(a[0], a[1], 0.4)) { M.foot(a[0], a[1], yaw); INPUT.shift = false; out.foot++; for (let i = 0; i < 70; i++) { H.step(); if (side(P) < -0.15 && along(P) < o.hx) { out.through.push([o.kind, 'foot', C.r(o.x), C.r(o.z)]); break; } } }
            const c = at(5), fc = C.floor(c[0], c[1]); if (Math.abs(fc - fa) < 1 && fa < top - 0.7 && C.free(c[0], c[1], 2.2) && !UL.waterAt(c[0], c[1])) { M.car(c[0], c[1], yaw, 14); out.car++; for (let i = 0; i < 90; i++) { INPUT.forward = true; H.step(); if (side(b) < -2.6 && along(b) < o.hx && b.y < top + 0.4) { out.through.push([o.kind, 'car', C.r(o.x), C.r(o.z)]); break; } } } }
        if (out.pieces % 6 === 0) await C.wait(0); }
    M.stop(); return out;
}"""


def walls(a, profile):
    ctx, page, errors = session(a, profile)
    js = own(oc.WALLS).replace("['hall', 'gate', 'bandstand'].includes(o.kind)", "!['minster', 'villa', 'tiered'].includes(o.kind)").replace("const plan = window.UP;", "const plan = window.UP; for (const o of plan.special) if (o.kind === 'villa') { o.hx = 7; o.hz = 4.6; }")
    r = page.evaluate(js, part(a))
    s = page.evaluate(STONE, part(a))
    ctx.close()
    return r['foot'] >= 20 and r['car'] >= 12 and not r['entered'] and not r['basin'] and not s['through'] and s['foot'] > 10 and not errors, dict(part=a.part, **{**r, 'entered': [len(r['entered']), *r['entered'][:10]]}, stone={**s, 'through': [len(s['through']), *s['through'][:10]]}, errors=errors[:3])


def camera(a, profile):
    ctx, page, errors = session(a, profile)
    r = page.evaluate(own(oc.CAMERA).replace("which === 'old' ? w.uptown : w.resort", 'w.uptown').replace('w.deckHeightAt(c.x, c.z) ??', 'w.deckHeightAt(c.x, c.z, c.y) ??'), 'old')
    ctx.close()
    r.pop('at')
    return r['spots'] > 60 and not r['inside'] and not r['under'] and not errors, dict(**r, errors=errors[:3])


# ---- off: the scene without uptown=1 against the merge base, and uptown=1 without grow.
STATE = (gc.STATE.replace('near = [-1200, -500, -760, 330]', 'near = [-940, -480, 200, 1310]').replace("['here', -960, -220, 2]", "['here', -700, 760, 2.2]").replace('[[-960, -280], [-720, -160], [-1100, 60], [-780, 240], [96, 24]]', '[[-606, 853], [-820, 1000], [-700, 390], [-500, 600], [96, 24]]'))
assert '-940, -480' in STATE and "'here', -700" in STATE and '[-606, 853]' in STATE


def off(a, profile):
    rows, files = {}, {}
    pairs = [('grow', '?grow=1&uptown=0&coast=0'), ('plain', '?uptown=0&coast=0'), ('alone', '?grow=0&uptown=1&coast=0')]
    pairs = pairs[part(a)[0]::part(a)[1]]
    for name, query in pairs:
        for side in ('head', 'main'):
            seen, new = [], a.browser.new_context

            def patched(**kw):
                c = new(**kw)
                c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
                return c
            a.browser.new_context = patched
            try:
                ctx, page, errors, _ = gc.session(a, profile, query, viewport=(480, 222), serve=gc.old_files() if side == 'main' else None)
                rows[name, side] = dict(**page.evaluate(STATE), files=len(set(seen)), errors=errors[:2])
            finally:
                a.browser.new_context = new
            files[name + ' ' + side] = sum('/uptown/' in u for u in seen)
            ctx.close()
    different = [(n, k, rows[n, 'head'][k], rows[n, 'main'][k]) for n, _ in pairs for k in rows[n, 'main'] if rows[n, 'head'][k] != rows[n, 'main'][k]]
    return not different and not any(files.values()), dict(part=a.part, different=[d[:2] for d in different], sample=different[:3], uptownFilesLoaded=files, values=len(rows[pairs[0][0], 'main']))


# ---- heap: standing in the quarter with the flag against the same place without it.
AWAY = "async () => { const w = __VH.world2; w.prime(1800, -900); const busy = () => w.cbd.state !== 'idle' || w.old.state !== 'idle' || w.uptown && w.uptown.state !== 'idle'; for (let i = 0; i < 4000 && busy(); i++) { C.set([1800, 60, -900, 1700, 20, -900]); w.update(1800, -900, 1 / 60); S.draw(); await C.wait(1); } if (busy()) throw Error('stays'); for (let i = 0; i < 5; i++) { C.set([1800, 60, -900, 1700, 20, -900]); w.update(1800, -900, 1 / 60); await C.wait(1); } await C.wait(200); }"
GPU = "() => { let n = 0; const seen = new Set(), w = __VH.world2, size = (a, k, g) => a.array ? a.array.byteLength : a.count * (k === 'index' ? g.attributes.position.count > 65535 ? 4 : 2 : ['normal', 'color', 'aMat'].includes(k) ? 4 : a.itemSize * 4); for (const c of [w.cbd, w.old, w.uptown]) c && c.group && c.group.traverse(o => { const g = o.geometry; if (!g || seen.has(g)) return; seen.add(g); for (const k in g.attributes) n += size(g.attributes[k], k, g); if (g.index) n += size(g.index, 'index', g); }); const t = w.uptown?.kit?.leaves?.image; if (t) n += t.width * t.height * t.depth * 16 / 3; return n / 1048576; }"


def memory(a, profile):
    out = {}
    for side, query in (('main', WITHOUT), ('uptown', FLAG)):
        # Without pedestrians on either side: they come with any city, whichever one stands in.
        ctx, page, errors, cdp = gc.session(a, profile, query + '&people=0', viewport=(320, 148))
        rows, counts = [], []
        for _ in range(3 if side == 'main' else 7):
            page.evaluate(gc.STAY, [-640, 30, 900, -700, 8, 850])
            inside = min(heap(page, cdp)['total'] for _ in range(2)) / MIB
            gpu = page.evaluate(GPU)
            here = page.evaluate(gc.COUNTS)
            slices = page.evaluate("() => { const w = __VH.world2; return [w.old, w.uptown].map(c => c ? +c.stats.maxSliceMs.toFixed(1) : null); }")
            page.evaluate(AWAY)
            rows.append([round(inside, 2), round(min(heap(page, cdp)['total'] for _ in range(2)) / MIB, 2), round(gpu, 2), *slices, here[2]])
            counts.append(page.evaluate(gc.COUNTS))
        out[side] = dict(columns='inside MiB, after leaving MiB, geometry and own textures MiB, longest slice of the old town ms, of uptown ms, textures', rows=rows, counts=counts, errors=errors[:3])
        ctx.close()
    total = {k: median(r[0] + r[2] for r in v['rows']) for k, v in out.items()}
    more, gone = total['uptown'] - total['main'], out['uptown']['counts']
    left = [r[1] for r in out['uptown']['rows']]      # one visit differs from the next by 2 MiB: the last three against three before
    leak = (sum(left[-3:]) - sum(left[1:4])) / 9
    return more <= 40 and leak < 1 and gone[1] == gone[-1] and not out['uptown']['errors'], dict(moreMiB=round(more, 2), leftPerVisitMiB=round(leak, 2), **out)


frame_names = ['core', 'corner', 'river', 'old_square', 'old_roofs', 'old_look_west']


def frame(a, profile):
    a.view = a.view or ','.join(frame_names)
    ok, data = gc.frame(a, profile)
    return ok, dict(worstView=max((round(r[2] / r[1], 3), r[0]) for r in data['rows']), **data)


# The limits are those of the new quarter with land and sky: every other city, downtown included, is counted in the second pair.
gc.BUDGET = gc.BUDGET.replace("['resort',", "['cbd', 'resort',")
assert "'cbd', 'resort'" in gc.BUDGET

gc.GATES = dict(off=off, budget=gc.budget, old=gc.old, drive=drive, route=route, foot=foot, keepout=keepout, walls=walls, camera=camera, heap=memory, black=gc.black, frame=frame, shots=gc.shots)
_ = (bc, tc)

if __name__ == '__main__':
    gc.main()
