#!/usr/bin/env python3
"""T-051 stage 1 browser gates of Palm Harbour (?east=1). Numbers without a browser: east_check.mjs.

  off     without the flag no file of js/world2/east/ is loaded and the scene is the merge base's: state, floors, bodies, map, travel menu
  budget  draws and triangles of the scene at every view of east_views.json, day and night, without the player's car
  old     the same at places of the neighbouring cities, without and with the district, side by side
  drive   by car on every new street, both ways, and through every join to Golden Shore and the bay city
  walls   on foot and by car into the walls of the new buildings; the feet stay on the ground
  floors  the floor under feet and wheels is the ground one sees; pools can be left again
  heap    memory with the flag against without it, and after leaving; longest slice of work while arriving
  black   no black or non-finite picture at any view, day and night
  people  the pedestrians: 90 s standing, walking and running with them, day and night; nobody on the road, in a wall, in water,
          off the floor, stuck, or appearing in view (the same measures as gate pw1 of people_walk_check.py)
  shots   pictures of every view, day and night, to --out
`python3 tools/world2/east_check.py --only drive,walls PHONE_MED` from the root of the repository; CHROMIUM names the browser."""
import json
import sys
from pathlib import Path

import grow_check as gc

HERE = Path(__file__).parent
gc.VIEWS = json.loads((HERE / 'east_views.json').read_text())
gc.FLAG, gc.WITHOUT = '?east=1', '?'
gc.session.__defaults__ = (gc.FLAG, *gc.session.__defaults__[1:])
# PHONE_LOW 320k -> 330k (D-411): the farther people of D-410 add about 6k to one view; Martin allows some performance slack.
gc.LIMIT = dict(PHONE_LOW=(110, 330000), PHONE_MED=(110, 700000), TABLET_MED=(110, 800000))
gc.SETUP = gc.SETUP.replace("'tokyo', 'west']", "'tokyo', 'west', 'east']")

# Views of the older cities, near the district and looking at it: what they cost without and with it.
gc.OLD_VIEWS = dict(gs_e5=[1080, 4, 1720, 1090, 4, 1800], gs_e88=[1536, 4, 1700, 1536, 6, 1800], gs_e80=[1594, 4, 1700, 1600, 6, 1800], gs_hill=[1330, 60, 1560, 1450, 5, 1900], gs_beach=[1980, 6, 1560, 1960, 6, 1800],
                    gs_north=[1500, 30, 1300, 1500, 10, 1900], bay_crescent=[1240, 4, 2090, 1400, 8, 2080], bay_boulevard=[1400, 5, 2290, 1520, 8, 2270], bay_roofs=[1180, 90, 2200, 1500, 5, 2050], bay_heart=[1015, 7, 2092, 1400, 20, 2050], vice=[1938, 5, 1700, 1936, 10, 1840])
gc.BUDGET = """async views => { const rows = [], crowd = [];
  const full = async v => { const w = __VH.world2, P = w.people; if (!w.east || !P) return; for (let i = 0; i < 400; i++) { const s = P.stats; if (i > 60 && P.city?.id !== 'east') break; if (P.city?.id === 'east' && P.city.state === 'ready' && !P.city.order.length && s.inside >= s.wanted * 0.8) break; w.update(v[0], v[2], 1 / 60); if (i % 10 === 0) { C.set(v); S.draw(); } await new Promise(r => setTimeout(r, 1)); } C.set(v); }; S.scan = false; C.car(false);
  for (const [name, v] of views) for (const night of [0, 1]) { C.hour(night ? 21.5 : 13); C.fov = v.fov || 62; await C.view(C.eye(v)); await full(C.eye(v)); C.count(); const all = C.count(); crowd.push(__VH.world2.people?.stats.inside || 0); rows.push([name + (night ? ' night' : ' day'), ...all, ...all]); }
  const e = __VH.world2.east; return {rows, crowd: [Math.min(...crowd), Math.max(...crowd)], stats: e ? {...e.stats, slices: undefined} : {overflow: 0}}; }"""


def budget(a, profile):
    names = (a.view.split(',') if a.view else list(gc.VIEWS))
    part, parts = map(int, a.part.split('/'))
    names = names[part::parts]
    ctx, page, errors, _ = gc.session(a, profile)
    r = page.evaluate(gc.BUDGET, [[n, gc.VIEWS[n]] for n in names])
    ctx.close()
    calls, triangles = gc.LIMIT[profile]
    rows = [q[:3] for q in r['rows']]
    over = [q for q in rows if q[1] > calls or q[2] > triangles]
    return not over and not r['stats']['overflow'] and not errors, dict(limit=[calls, triangles], worst=[max(q[1] for q in rows), max(q[2] for q in rows)], over=over, people=r['crowd'], rows=rows, stats=r['stats'], errors=errors[:3])


# ---- off
gc.STATE = (gc.STATE.replace('near = [-1200, -500, -760, 330]', 'near = [1060, 2060, 1700, 2350]').replace("['here', -960, -220, 2]", "['here', 1500, 2000, 3]")
            .replace('[[-960, -280], [-720, -160], [-1100, 60], [-780, 240], [96, 24]]', '[[1500, 2000], [1700, 1850], [1300, 1900], [1900, 1900], [96, 24]]'))
assert "'here', 1500" in gc.STATE and '[1300, 1900]' in gc.STATE


def off(a, profile):
    rows, files, loads = {}, {}, 0
    # main itself holds 274 objects after most loads and 275 after some (1 of 9 measured): when that count is the only
    # difference both sides are loaded again and the least count of each is compared. Every other value has to be right each time.
    sides = {'main': ('?', gc.old_files()), 'head': ('?', None), 'east0': ('?east=0', None)}
    order = ['main', 'head', 'east0']
    while order:
        side = order.pop(0); query, serve = sides[side]; loads += 1
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        a.browser.new_context = patched
        try:
            ctx, page, errors, _ = gc.session(a, profile, query, viewport=(480, 222), serve=serve)
            row = dict(**page.evaluate(gc.STATE), files=len(set(seen)), errors=errors[:2])
            row['sceneObjects'] = min(row['sceneObjects'], rows.get(side, row)['sceneObjects']); rows[side] = row
        finally:
            a.browser.new_context = new
        files[side] = sum('/world2/east/' in u for u in seen)
        ctx.close()
        if side != 'main' and loads < 9 and [k for k in rows['main'] if rows[side][k] != rows['main'][k]] == ['sceneObjects']:
            order[:0] = ['main', side]
    different = [(side, k, rows[side][k], rows['main'][k]) for side in ('head', 'east0') for k in rows['main'] if rows[side][k] != rows['main'][k]]
    return not different and not any(files.values()), dict(different=[d[:2] for d in different], sample=different[:3], eastFilesLoaded=files, values=len(rows['main']), loads=loads)


# ---- drive: every street from end to end, both ways, on the right; round the islands of the roundabouts; and through each join
# from 60 m inside the neighbour to 60 m inside the district and back.
gc.LINES = """const N = await import('/js/world2/east/net.js'), W = await import('/js/world2/westcoast/net.js'), {ROADS2} = await import('/js/world2/roads.js'), lines = [];
    const lane = s => s.half > 9 ? 4.6 : s.half > 7 ? 3.2 : s.half > 4.5 ? 1.5 : s.half > 4 ? 0.5 : 0;
    const path = (M, s, a, b, side) => { const out = [], n = Math.max(1, Math.round(Math.abs(b - a) / 4)); for (let i = 0; i <= n; i++) { const p = M.along(s, a + (b - a) * i / n), d = Math.sign(b - a); out.push([p.x + p.nx * side * d, p.z + p.nz * side * d]); } return out; };
    const round = P => { for (const j of N.junctions) if (j.round) { const R = 14.2, near = p => Math.hypot(p[0] - j.x, p[1] - j.z), i = P.findIndex(p => near(p) < 17); if (i < 0) continue; let k = P.length - 1; while (near(P[k]) >= 17) k--; if (i === 0) { P.splice(0, k + 1); continue; } if (k === P.length - 1) { P.splice(i); continue; } const ang = p => Math.atan2(p[1] - j.z, p[0] - j.x); let a = ang(P[i]), b = ang(P[k]); while (b > a) b -= Math.PI * 2; const arc = [], n = Math.max(2, Math.round((a - b) * R / 3)); for (let q = 1; q < n; q++) { const t = a + (b - a) * q / n; arc.push([j.x + Math.cos(t) * R, j.z + Math.sin(t) * R]); } P.splice(i, k - i + 1, ...arc); } return P; };
    const add = (id, there, back, v) => { lines.push({id, pts: round(there), side: 0, v}); lines.push({id: id + ' back', pts: round(back), side: 0, v}); };
    for (const s of N.streets) { const a = Math.max(3, s.skip), b = s.len - 3, k = lane(s); add(s.id, path(N, s, a, b, k), path(N, s, b, a, k), s.half > 7 ? 16 : s.half > 4.5 ? 13 : 9); }
    for (const [from, to] of [['s5', 'drive'], ['s88', 'ridge'], ['s80', 'crest']]) { const s = N.byId[to], w = W.byId[from], T = [...path(W, w, w.len - 60, w.len, 0).slice(0, -1), ...path(N, s, 1, s.skip + 40, 0)]; add('join ' + from, T, T.slice().reverse(), 9); }
    for (const [from, to, at] of [['freeway', 'drive', 1], ['southcoast', 'shore', 1], ['vice', 'court', 1]]) { const s = N.byId[to], w = W.byId[from], T = [...path(N, s, s.len - 60, s.len - 1, 0), ...path(W, w, 1, 90, 0)]; const k = from === 'southcoast' ? 3.4 : 0, A = [...path(N, s, s.len - 40, s.len - 1, k), ...path(W, w, 4, 90, k)], B = [...path(W, w, 90, 4, k), ...path(N, s, s.len - 1, s.len - 40, k)]; add('join ' + from, k ? A : T, k ? B : T.slice().reverse(), 11); void at; }
    { const r = ROADS2.find(q => q.id === 'C19–C20#0'), s = N.byId.shore, R = r.pts.slice(0, 5).reverse(), T = [...R, ...path(N, s, 3, 26, 0)]; add('join C19', T.map(p => p), T.slice().reverse(), 10); }
    { const B = (await import('/js/world2/bay/streets.js')).STREETS.lane.pts, T = [...B.slice(-7), ...path(N, N.byId.avenue, 3, 60, 0)]; add('join crescent', T, T.slice().reverse(), 10); }
"""
gc.RIDE = gc.RIDE.replace(gc.RIDE[gc.RIDE.index('const V = [['):gc.RIDE.index('const hear')], gc.LINES + '    ').replace("lines.flatMap(l => [l, {...l, id: l.id + ' back', pts: l.pts.slice().reverse()}])", 'lines')


# ---- walls: run into the four sides of every third building, drive into its front, look at it with the camera behind the wall.
WALLS = """async ([part, parts]) => {
    const P = await import('/js/world2/east/plan.js'), {world2: w, PLAYER, STATE, INPUT} = __VH, list = P.loadPlan().houses.filter((h, i) => i % 3 === 0).filter((h, i) => i % parts === part), out = {runs: 0, entered: [], under: [], crashes: 0, camera: []};
    const inside = (h, x, y, z, m) => { const dx = x - h.x, dz = z - h.z, c = Math.cos(h.ry), s = Math.sin(h.ry), u = dx * c - dz * s, v = dx * s + dz * c; return P.masses(h).some(b => u > b[0] + m && u < b[1] - m && v > b[4] + m && v < b[5] - m && y > h.y + b[2] && y < h.y + b[3]); };
    for (const h of list) { if (!w.east.plan) { H.foot(h.x, h.z + h.d, 0); w.prime(h.x, h.z); for (let i = 0; i < 9000 && !w.east.plan; i++) { w.update(h.x, h.z, 1 / 60); await C.wait(4); } if (!w.east.plan) throw Error('no plan'); } const c = Math.cos(h.ry), s = Math.sin(h.ry), at = (u, v) => [h.x + u * c + v * s, h.z - u * s + v * c];
        for (const [u, v, U, V] of [[0.2 * h.w, 5, 0.2 * h.w, -4], [0, -h.d - 5, 0, -h.d + 4], [h.w / 2 + 4, -h.d / 2, 0, -h.d / 2], [-h.w / 2 - 4, -h.d / 2, 0, -h.d / 2]]) {
            const a = at(u, v), b = at(U, V); if (!Number.isFinite(C.floor(...a, 99))) continue; H.foot(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])); w.prime(...a); PLAYER.body.position.y = C.floor(...a, 99) + 1.25; out.runs++; let low = 9;
            for (let n = 0; n < 130; n++) { PLAYER.body.velocity.x = (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]) * 5; PLAYER.body.velocity.z = (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]) * 5; H.step(); const p = PLAYER.body.position; low = Math.min(low, p.y - 1.22 - C.floor(p.x, p.z, p.y)); }
            const p = PLAYER.body.position; if (inside(h, p.x, p.y, p.z, 0.3)) out.entered.push([h.i ?? h.kit, +h.x.toFixed(), +h.z.toFixed(), u | 0, v | 0]); if (low < -0.3) out.under.push([+h.x.toFixed(), +h.z.toFixed(), +low.toFixed(2)]);
            const e = new p.constructor(...[0, 0, 0]), f = at(U, V); e.x = f[0]; e.z = f[1]; e.y = p.y + 0.6; w.east.clampCamera(e, p.x, p.y + 0.4, p.z); if (inside(h, e.x, e.y, e.z, 0.05)) out.camera.push([+h.x.toFixed(), +h.z.toFixed(), u | 0]);
        }
        const a = at(0, 14), y = Math.atan2(h.x - a[0], h.z - a[1]); H.place(a[0], a[1], y, 14); H.b.position.y = C.floor(...a, 99) + 0.8; for (let n = 0; n < 110; n++) H.step(); out.crashes++; if (inside(h, H.b.position.x, H.b.position.y, H.b.position.z, 0.6)) out.entered.push(['car', +h.x.toFixed(), +h.z.toFixed()]); await C.wait(0);
    } return out; }"""


def walls(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = gc.session(a, profile, viewport=(320, 148))
    r = page.evaluate(WALLS, [part, parts])
    ctx.close()
    return r['runs'] > 10 and not r['entered'] and not r['under'] and not r['camera'] and not errors, dict(part=a.part, **r, errors=errors[:3])


# ---- floors: the island's own terrain never shows through the district or stands open beside it; a swimmer leaves every pool.
FLOORS = """async () => { const L = await import('/js/world2/east/land.js'), P = await import('/js/world2/east/plan.js'), {world2: w, PLAYER} = __VH, out = {points: 0, through: 0, worst: -9, sample: [], pools: 0, left: 0, stuck: []}, pools = P.loadPlan().houses.filter(h => h.pool).map(h => h.pool), [x0, z0, x1, z1] = L.BOX;
    for (let x = x0; x < x1; x += 5.3) for (let z = z0; z < z1; z += 5.7) { const y = L.surfaceAt(x, z); if (y === null || pools.some(p => Math.hypot(p.x - x, p.z - z) < 9)) continue; out.points++; const e = w.heightAt(x, z) - y; void e; const t = w.meshHeightAt(x, z) - y; out.worst = Math.max(out.worst, t); if (t > 0.02) { out.through++; if (out.sample.length < 10) out.sample.push([+x.toFixed(), +z.toFixed(), +t.toFixed(2)]); } }
    for (const p of pools.filter((_, i) => i % 8 === 0)) { out.pools++; const a = [p.x, p.z], c = Math.cos(p.ry), s = Math.sin(p.ry), b = [p.x + s * (p.hz + 5), p.z + c * (p.hz + 5)]; M.foot(a[0], a[1], 0); w.prime(...a); const r = M.walk([a, b], p.y - 1.2, null, 1500); if (Math.hypot(PLAYER.body.position.x - p.x, PLAYER.body.position.z - p.z) > p.hz) out.left++; else out.stuck.push([+p.x.toFixed(), +p.z.toFixed(), JSON.stringify(r).slice(0, 80)]); await C.wait(0); } return out; }"""


def floors(a, profile):
    ctx, page, errors, _ = gc.session(a, profile, viewport=(320, 148))
    page.evaluate(gc.bc.MOVE)
    r = page.evaluate(FLOORS)
    ctx.close()
    return r['points'] > 5000 and not r['through'] and not r['stuck'] and not errors, dict(**r, errors=errors[:3])


# ---- heap: standing in the middle with the flag against without it, and after leaving.
AWAY = "async () => { const w = __VH.world2; w.prime(-400, 0); for (let i = 0; i < 6000 && (w.east && w.east.state !== 'idle'); i++) { C.set([-400, 60, 0, -300, 20, 0]); w.update(-400, 0, 1 / 60); S.draw(); await C.wait(1); } if (w.east && w.east.state !== 'idle') throw Error('stays'); await C.wait(200); }"


def memory(a, profile):
    out = {}
    for side, query in (('main', '?'), ('east', gc.FLAG)):
        ctx, page, errors, cdp = gc.session(a, profile, query, viewport=(320, 148))
        rows, counts = [], []
        for _ in range(3):
            page.evaluate(gc.STAY, [1500, 20, 2080, 1600, 5, 1980])
            inside = min(gc.heap(page, cdp)['total'] for _ in range(2)) / gc.MIB
            stats = page.evaluate("() => { const e = __VH.world2.east; return e ? {slice: e.stats.maxSliceMs, step: e.stats.maxStep, vertices: e.stats.peakVertices, overflow: e.stats.overflow, room: e.levels.at(-1)} : null; }")
            page.evaluate(AWAY)
            # The people of the place one went to are still arriving, more or fewer at each visit: gone before the count, on both sides.
            page.evaluate("() => { __VH.world2.people?.close(); S.draw(); }")
            rows.append([round(inside, 2), round(min(gc.heap(page, cdp)['total'] for _ in range(2)) / gc.MIB, 2)])
            counts.append(page.evaluate(gc.COUNTS))
        out[side] = dict(columns='inside MiB, after leaving MiB', rows=rows, counts=counts, stats=stats, errors=errors[:3])
        ctx.close()
    more = gc.median(r[0] for r in out['east']['rows']) - gc.median(r[0] for r in out['main']['rows'])
    leak = out['east']['rows'][-1][1] - out['east']['rows'][1][1]
    gone = out['east']['counts']
    # What the graphics card holds: 32 bytes a vertex and 1.56 indices of 4 bytes.
    s = out['east']['stats']
    return more <= 40 and leak < 1 and gone[1] == gone[2] and not s['overflow'] and not out['east']['errors'], dict(moreHeapMiB=round(more, 2), leftPerVisitMiB=round(leak, 2), bufferMiB=round(s['room'] * (32 + 1.56 * 4) / gc.MIB, 1), **out)


for name in ('gate', 'frame'):
    gc.GATES.pop(name)

# Walkers come and go by chance and cost up to ten draws: out of the picture on both sides here (budget counts them).
def old(a, profile):
    keep = gc.BUDGET
    gc.BUDGET = keep.replace("C.count(); const all", "{ const g = __VH.world2.people?.kit?.group; if (g?.parent) g.parent.remove(g); } C.count(); const all", 1)
    assert gc.BUDGET != keep
    views, (part, parts) = gc.OLD_VIEWS, map(int, a.part.split('/'))
    gc.OLD_VIEWS = {n: v for i, (n, v) in enumerate(views.items()) if i % parts == part}
    try:
        return gc_old(a, profile)
    finally:
        gc.BUDGET, gc.OLD_VIEWS = keep, views


def people(a, profile):
    import people_walk_check as walk
    helps = walk.HELP.replace("else { const d = id === 'west' ? 'westcoast/' : 'tokyo/'", "else { const d = id === 'east' ? 'east/' : id === 'west' ? 'westcoast/' : 'tokyo/'")
    assert helps != walk.HELP
    ctx, page, errors, _ = gc.session(a, profile, '?people=1&east=1', viewport=(480, 222))
    page.set_default_timeout(600000)
    page.evaluate(helps)
    total, first = dict(inside=[], bad=[]), True
    for x, z, seconds, how, hour in [(1891, 2063, 40, 'stand', 12), (1540, 2100, 60, 'walk', 21.5), (1700, 2010, 30, 'run', 15), (1450, 1850, 40, 'walk', 10)]:
        if first:
            page.evaluate('a => G.go(...a)', ['east', x, z])
        else:
            page.evaluate("async a => { G.put(...a); for (let i = 0; i < 60; i++) { G.tick(1 / 60, i % 20 === 0); await G.wait(2); } await G.full('east'); }", [x, z])
        first, r = False, page.evaluate(walk.SIM, ['east', seconds, how, hour])
        for q in ('samples', 'road', 'solid', 'water', 'off', 'stuck', 'overlap', 'pops', 'twins', 'seats'):
            total[q] = total.get(q, 0) + r[q]
        total['bad'] += r['bad']
        total['inside'].append([r['minIn'], r['mean'], r['maxIn']])
    # Over the line and back: 90 m before it and 60 m behind it the people are those of the ground one stands on.
    total['line'] = page.evaluate("""async () => { const L = await import('/js/world2/east/land.js'), out = [], x = 1536; let z = 1700; while (L.depthIn(x, z) < 0) z++;
        for (const d of [-90, 60, -90]) { G.put(x, z + d); for (let i = 0; i < 1500 && !(i > 60 && G.P.city?.state === 'ready' && G.P.stats.inside > 0 && G.P.city.id === (d > 0 ? 'east' : 'west')); i++) { G.tick(1 / 60, i % 20 === 0); await G.wait(2); } out.push(G.P.city?.id || ''); } return out; }""")
    ctx.close()
    return total['samples'] >= 1000 and total['line'] == ['west', 'east', 'west'] and not any(total[q] for q in ('road', 'solid', 'water', 'off', 'stuck', 'overlap', 'pops', 'twins')) and not errors, dict(**total, errors=errors[:3])


gc_old = gc.GATES['old']
gc.GATES.update(old=old, off=off, budget=budget, walls=walls, floors=floors, heap=memory, people=people)

if __name__ == '__main__':
    gc.main()
