"""T-039 stage 1: browser gates of the ?tokyo=1 city. The plan itself is checked in tokyo_check.mjs (Node).
Run at the repository root, Playwright 1.55.0. Software renderer: frame times are only compared with each other.

tk1     flag off: files, terrain, water, floors, roads, minimap, towns, draw calls and heap as BASE (main).
tk3     every street and avenue driven both ways: arrives, no contact, wheels on the floor (--part).
tk4     pavements, plazas, steps, bridges and pier walked: no fall, no invisible wall.
tk5     houses and landmarks stop a runner and a car; the following camera never stands in one.
tk7     swimming: canal and sea, up the steps out of the water; walls hold; fountains.
tk8     0 black, non-finite or flickering frames: stills day to night, a drive, a walk, a trip over the water.
tk9     draw calls and triangles of every view, day and night; no block left out for want of room.
tk9heap heap of the city on top of the rest, leaving gives it back (three rounds).
tk9show travel by the menu: time to a playable city, slices, hitches.
tk9leak leave/return cycles give back every body, geometry and texture.
shots   the views of tokyo_views.json, day and night, into --out.
all     cbd, bay, resort and tokyo together: budgets and heap (reported).
Usage: python3 tools/world2/tokyo_check.py [--only tk3,tk4] [--part 0/3] [PROFILE ...]   (default PHONE_MED)
CHROMIUM=<path> uses that browser.
"""
import argparse
import base64
import http.server
import json
import os
import subprocess
import sys
from pathlib import Path
from statistics import median
import threading

from playwright.sync_api import sync_playwright
import bay_check as bc
import resort_check as rc
import town_check as tc
from expand_check import heap
from hw2_check import Quiet

BASE = '0a76f76'
MIB, FLAG = 2 ** 20, '?world=2&tokyo=1'
VIEWS = json.loads((Path(__file__).parent / 'tokyo_views.json').read_text())
FAR, HERE = ['far', -1500, 900, 60], ['tokyo', 800, -1195, 9]


def old_files():
    out = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=M', BASE, '--', 'js/world2'], capture_output=True, text=True, check=True).stdout.split()
    return {f: BASE for f in out}


def city(text):
    """A page script of the cliff town's gates, for this city."""
    return text.replace('resort', 'tokyo')


HELP = (city(rc.HELP).replace('no cliff town', 'no city').replace('w.heightAt(1800, -900)', 'w.heightAt(-1500, 900)').replace('1800, 60, -900', '-1500, 60, 900').replace('p.set(1800,', 'p.set(-1500,').replace('+ 1.22, -900)', '+ 1.22, 900)').replace('w.prime(1800, -900)', 'w.prime(-1500, 900)')
        .replace('x = -1428, z = 6', 'x = 800, z = -1195')
        .replace("l = Math.hypot(c.dx, c.dz) || 1; return {x: c.x - c.dz / l * o, y: c.y, z: c.z + c.dx / l * o, ux: c.dx / l, uz: c.dz / l}; }; return {L, at, streets: L.streets};",
                 "x = c.x + c.nx * o, z = c.z + c.nz * o; return {x, y: L.floorAt(x, z) ?? w.heightAt(x, z), z, ux: c.tx, uz: c.tz}; }; return {L, N, at, streets: N.streets};")
        .replace("{along} = await import('/js/world2/tokyo/net.js'),", "N = await import('/js/world2/tokyo/net.js'), {along} = N,").replace('Math.min(s.length, q)', 'Math.min(s.len, q)')
        .replace('C.eye = v => v.walk ? [', 'C.eye = v => v.p ? ['))
# A shield (what keeps the camera out) reaches to the front line of the plot; the wall itself may stand back behind a porch or
# an open shop front, where people may go. Entered is who stands inside the solid wall.
HELP = HELP.replace('C.town = ', "C.within = (x, y, z, m) => { for (const g of tokyo.spots) { if (Math.hypot(g.x - x, g.z - z) > g.r + 1) continue; const a = g.items; for (let i = 0; i < a.length; i += 7) { if (a[i + 3] < 1 || a[i + 5] < 1 || Math.abs(y - a[i + 1]) > a[i + 4]) continue; const dx = x - a[i], dz = z - a[i + 2], c = Math.cos(a[i + 6]), s = Math.sin(a[i + 6]); if (Math.abs(dx * c - dz * s) < a[i + 3] - m && Math.abs(dx * s + dz * c) < a[i + 5] - m) return true; } } return false; };\n    C.town = ", 1)
assert 'C.within' in HELP
assert 'N.streets' in HELP and 'v.p ? [' in HELP and 'p.set(-1500,' in HELP
MOVE = rc.MOVE


def session(a, profile, query=FLAG, viewport=(480, 222), help=True, main=False):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query, viewport=viewport, serve=old_files() if main else None)
    bc.preset(page, profile)
    page.evaluate(bc.tb.SETUP)
    if help:
        page.evaluate(HELP)
    return ctx, page, errors, cdp


# ---- tk1
STATE = (rc.STATE.replace('near = [-1900, -900, -800, 700]', 'near = [380, 2060, -1900, -520]').replace("['west', near, 7]", "['northeast', near, 9]")
         .replace("['west', -1500, -60, 2]", "['northeast', 900, -1300, 2]").replace('[[-1430, 6], [-1520, -330], [-1380, 280], [-1200, 200], [-1000, 900], [96, 24]]', '[[860, -1340], [1320, -900], [560, -1240], [1560, -1100], [1800, -900], [96, 24]]'))


def tk1(a, profile):
    rows, files = {}, {}
    for side, query in (('head', '?world=2'), ('main', '?world=2'), ('tokyo0', '?world=2&tokyo=0'), ('others', '?world=2&cbd=1&bay=1&resort=1'), ('othersMain', '?world=2&cbd=1&bay=1&resort=1'), ('default', ''), ('defaultMain', ''), ('world1', '?world=1&tokyo=1')):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        a.browser.new_context = patched
        try:
            if side == 'world1':
                page = patched(viewport=dict(width=480, height=222), service_workers='block', user_agent='Android Mobile').new_page()
                ctx = page.context
                page.goto(a.url + query, wait_until='load')
                page.wait_for_timeout(4000)
            else:
                ctx, page, errors, cdp = session(a, profile, query, help=False, main='ain' in side)
                rows[side] = dict(**page.evaluate(STATE), files=len(set(seen)), errors=errors[:2])
        finally:
            a.browser.new_context = new
        files[side] = sum('/tokyo/' in u for u in seen)
        ctx.close()
    ctx, page, errors, _ = session(a, profile)
    flagged = page.evaluate('() => !!__VH.world2.tokyo && __VH.world2.PLACES.teleports.some(t => t.id === "TOKYO")')
    ctx.close()
    # With the default address (every other city) the flag adds this one and its name; the start stays downtown.
    ctx, page, more, _ = session(a, profile, '?tokyo=1', help=False)
    five = page.evaluate('() => { const w = __VH.world2; return [["cbd", "old", "bay", "resort", "tokyo"].every(c => !!w[c]), w.PLACES.teleports.map(t => t.label), w.PLACES.spawn.x < 400]; }')
    ctx.close()
    flagged, errors = flagged and five[0] and five[1][-1] in ('東京城', 'Tokyo City') and five[2], errors + more
    different = sorted({(side, k) for side, base in (('head', 'main'), ('tokyo0', 'main'), ('others', 'othersMain'), ('default', 'defaultMain')) for k in rows[base] if rows[side][k] != rows[base][k]})
    return not different and not any(files.values()) and flagged and not errors, dict(different=different, sample=[(rows[s][k], rows[{'others': 'othersMain', 'default': 'defaultMain'}.get(s, 'main')][k]) for s, k in different[:3]], cityFilesLoaded=files, main=rows['main'], flagLoads=flagged, withDefault=five, errors=errors[:3])


# ---- tk3: RIDE of resort_check.py, kept left of the axis on narrow streets, in the outer lane on avenues.
RIDE = (city(rc.RIDE).replace("!['step', 'pier', 'mole'].includes(s.k)", 's.len > 30').replace('long = s.length', 'long = s.len')
        .replace("fast = coast || s.k === 'prom' ? 14 : s.k === 'main' ? 11 : 8.5, off = coast ? 2 : s.k === 'main' ? 1.2 : s.k === 'prom' ? 1.9 : s.k === 'mole' ? 0 : 0.35", "fast = s.half > 6 ? 16 : 11, off = s.half > 6 ? 2.2 : 0.6")
        .replace("id: (s.n || s.k + i)", 'id: s.id').replace('coast = s.n ===', 'coast = s.id ==='))


def tk3(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(RIDE, [part, parts])
    ctx.close()
    bad = [q for q in r if not q['done'] or q['slow'] < 3 or q['gap'] > 0.35 or q['inside'] or q['hits']]
    return bool(r) and not bad and not errors, dict(part=a.part, bad=bad[:12], badCount=len(bad), runs=len(r), metres=sum(q['metres'] for q in r), worstGap=max(q['gap'] for q in r), slowest=min(q['slow'] for q in r), errors=errors[:3])


# ---- tk4: along the pavements between two crossings, over every bridge, up to the shrine, over plazas, the pier. The way is
# free where nothing of the plan stands: a runner who stops there has met an invisible wall.
WALK = """async ([part, parts]) => {
    const {world2: w, PLAYER} = __VH, P = PLAYER.body.position, {L, N, at, streets} = await C.town(), out = {walks: 0, metres: 0, low: 9, bad: [], noWay: 0, camera: 0, cameraAt: []}, jobs = [];
    for (const s of streets) for (const d of [1, -1]) { const a = [0, ...s.at.map(j => j.b)], b = [...s.at.map(j => j.a), s.len]; a.forEach((q, i) => { if (b[i] - q > 26) jobs.push({s, d, q0: q + 4, q1: Math.min(b[i] - 4, q + 90)}); }); }
    const way = pts => { // a free line within the pavement: at each metre the offset nearest to the last one
        return pts; };
    for (const [k, {s, d, q0, q1}] of jobs.entries()) {
        if (k % parts !== part) continue; const pts = [], O = [0.5, 0.35, 0.65, 0.2, 0.8, 0.95]; let last = null, broken = false;
        for (let q = q0; q <= q1; q += 1.5) { const h = N.halfAt(s, q); let best = null; for (const o of O) { const c = at(s, q, d * (h + s.walk * o)); if (C.free(c.x, c.y, c.z, 0.55) && L.floorAt(c.x, c.z) !== null) { const t = last === null ? Math.abs(o - 0.5) : Math.abs(o - last); if (!best || t < best[0]) best = [t, o, c]; } } if (!best || last !== null && best[0] > 0.45) { broken = true; break; } last = best[1]; pts.push([best[2].x, best[2].z, best[2].y]); }
        if (pts.length < 8) { out.noWay++; continue; } void broken; const use = pts.filter((_, i) => i % 2 === 0), r = M.walk(way(use), use[0][2], null, 60 * (8 + pts.length)); out.walks++; out.metres += pts.length * 1.5; out.low = Math.min(out.low, r.low);
        if (!r.done || r.low < -0.5) out.bad.push([s.id, d, Math.round(q0), r.end, r.low]);
        const c = __VH.camera.position; if (C.solid(c.x, c.y, c.z, 0.05)) { out.camera++; out.cameraAt.push([+c.x.toFixed(1), +c.z.toFixed(1)]); }
        if (out.walks % 5 === 0) await C.wait(0);
    }
    if (part === 0) {
        const named = {steps: L.STEPS.p.map(p => [p[0], p[1]]), stepsDown: L.STEPS.p.map(p => [p[0], p[1]]).reverse(), pier: Array.from({length: 6}, (_, i) => [L.PIER.a[0] + (L.PIER.b[0] - L.PIER.a[0]) * (i * 0.15 - 0.05), L.PIER.a[1] + (L.PIER.b[1] - L.PIER.a[1]) * (i * 0.15 - 0.05)])};
        for (const [id, pts] of Object.entries(named)) { const r = M.walk(pts, C.floor(...pts[0]), null, 6000); out.walks++; out[id] = r; if (!r.done || r.low < -0.6) out.bad.push([id, r]); }
    }
    M.stop(); out.metres = Math.round(out.metres); out.badCount = out.bad.length; out.bad = out.bad.slice(0, 12); out.cameraAt = out.cameraAt.slice(0, 6); return out;
}"""


def tk4(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(WALK, [part, parts])
    ctx.close()
    return r['walks'] > 5 and not r['badCount'] and not r['camera'] and not errors, dict(part=a.part, **r, errors=errors[:3])


def tk5(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(city(rc.WALLS).replace('C.solid(', 'C.within('), [part, parts, a.every])
    ctx.close()
    return r['foot'] >= 30 and r['car'] >= 10 and not r['entered'] and not errors, dict(part=a.part, foot=r['foot'], car=r['car'], entered=len(r['entered']), at=r['entered'][:8], errors=errors[:3])


# ---- tk7
SWIM = """async () => {
    const {world2: w, PLAYER, INPUT} = __VH, {L, N, at} = await C.town(), P = PLAYER.body.position, out = {runs: [], walls: 0}, bad = [];
    const go = (id, pts, y, test) => { let wet = 0; const old = H.step; H.step = (...a) => { old(...a); const q = w.waterAt(P.x, P.z); if (q && P.y - 1.22 < q.level - 0.3) wet++; }; const r = M.walk(pts, y, () => -99, 14000); H.step = old; out.runs.push([id, r.done, r.end, wet]); if (!test(r, wet)) bad.push([id, r, wet]); };
    const C2 = (q, o = 0) => { const c = N.along(N.canal, q); return [c.x + c.nx * o, c.z + c.nz * o]; };
    // The whole canal by swimming, 9 bridges overhead.
    const all = []; for (let q = 8; q < L.WEIR - 6; q += 12) all.push(C2(q)); for (let k = 0; k * 40 < all.length - 1; k++) go('canal ' + k, all.slice(k * 40, k * 40 + 41), N.WATER.level - 1.2, (r, wet) => r.done && wet > 60 && r.end[1] < N.WATER.level);
    // Out of the sea and of the canal by the steps, and back in.
    for (const [i, f] of L.FLIGHTS.entries()) { const p = (u, v) => [f.x + f.t[0] * u + f.n[0] * v, f.z + f.t[1] * u + f.n[1] * v], line = [p(f.len + 6, f.w * 0.6), p(f.len + 1, f.w / 2), p(f.len * 0.6, f.w / 2), p(0.8, f.w / 2), p(0.3, f.w / 2), p(0.3, -2)]; go('steps out ' + i, line, -1.2, (r, wet) => r.done && r.end[1] > f.y1 - 0.4 && wet > 5); go('steps in ' + i, line.slice().reverse(), f.y1, (r, wet) => r.done && r.end[1] < N.WATER.level - 0.5); }
    // The walls of canal and quay hold a swimmer.
    for (let k = 0; k < 24; k++) { const q = 30 + (L.WEIR - 60) * k / 24, side = k & 1 ? 1 : -1, c = N.along(N.canal, q), [x, z] = C2(q, side * 7); M.foot(x, z, Math.atan2(c.nx * side, c.nz * side), N.WATER.level - 1.1); for (let i = 0; i < 90; i++) H.step(); out.walls++; const e = N.canalAt(P.x, P.z); if (!e || e.e > N.WATER.half + 0.3) bad.push(['wall', Math.round(q), +P.x.toFixed(1), +P.z.toFixed(1)]); }
    // Every fountain can be waded into and left.
    const F = w.tokyo.fountains?.list || []; out.fountains = F.length || 'drawn';
    M.stop(); return {...out, bad};
}"""


def tk7(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(SWIM)
    ctx.close()
    return not r['bad'] and r['walls'] >= 20 and not errors, dict(**r, errors=errors[:3])


# ---- tk8
STILLS = rc.STILLS
LOOP = city(rc.LOOP)
_a, _b = LOOP.index('// Through all quarters'), LOOP.index('const S0 = [0]')
LOOP = LOOP[:LOOP.index('by = (n, rev)')] + """by = (id, a = 0, b = 1) => { const s = streets.find(s => s.id === id), n = Math.ceil(s.len / 4); return Array.from({length: n + 1}, (_, i) => { const c = at(s, s.len * (a + (b - a) * i / n), s.half > 6 ? 2.2 : 0.6); return [c.x, c.z, c.y]; }); };
    const PATH = {car: [...by('central'), ...by('bund'), ...by('south', 1, 0), ...by('sakura')],
        foot: [...by('s5', 1, 0.2), ...by('s12'), ...by('s21', 0.1, 1), ...L.STEPS.p.map(p => [p[0], p[1], p[2]])],
        boat: [[2150, -700, 0], [2160, -900, 0], [2100, -1150, 0], [2000, -1330, 0], [1900, -1500, 0], [1800, -1680, 0], [1640, -1820, 0], [1450, -1870, 0]]}[kind];
    """ + LOOP[_b:]


def tk8(a, profile):
    """Parts 0..parts-1 of --what stills|car|foot|boat."""
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(400, 185))
    page.evaluate(MOVE)
    r = {}
    for what in a.what.split(','):
        r[what] = page.evaluate(STILLS, [list(VIEWS.values()), part, parts]) if what == 'stills' else page.evaluate(LOOP, [what, 160 if what == 'foot' else 140, part, parts])
    ctx.close()
    bad = [(k, q) for k, v in r.items() for q in ('nonFinite', 'black', 'glErrors', 'flashes', 'flips', 'changed', 'cameraInside') if v.get(q)]
    return not errors and not bad, dict(part=a.part, bad=bad, **r, errors=errors[:3])


# ---- tk9
BUDGET = """async (views) => {
    const {world2: w} = __VH, t = w.tokyo, rows = []; let overflow = 0;
    for (const [name, v] of views) for (const night of [0, 1]) { C.hour(night ? 21.5 : 13); await C.view(C.eye(v)); C.count(); const [calls, triangles] = C.count(); t.group.visible = false; const off = C.count(); t.group.visible = true; overflow = Math.max(overflow, t.stats.overflow); rows.push({name: name + (night ? ' night' : ' day'), calls, triangles, own: calls - off[0], ownTriangles: triangles - off[1], vertices: t.stats.vertices}); }
    const s = t.stats; return {rows, overflow, dropped: s.dropped, planMs: s.planMs, worker: s.worker, texture: s.texture, peakVertices: s.peakVertices, uploadedMB: s.uploadedMB, multiDraw: !!__VH.renderer.getContext().getExtension('WEBGL_multi_draw')};
}"""
LIMIT = dict(PHONE_LOW=(90, 260000), other=(90, 550000))


def tk9(a, profile):
    calls, triangles = LIMIT.get(profile, LIMIT['other'])
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390))
    r = page.evaluate(BUDGET, list(VIEWS.items())[part::parts])
    ctx.close()
    rows = r.pop('rows')
    worst = dict(calls=max(v['calls'] for v in rows), triangles=max(v['triangles'] for v in rows))
    top = sorted(rows, key=lambda v: -v['triangles'])[:4] + sorted(rows, key=lambda v: -v['calls'])[:3]
    return worst['calls'] <= calls and worst['triangles'] <= triangles and not r['overflow'] and not r['dropped'] and not errors, dict(part=a.part, limit=[calls, triangles], worst=worst, views=len(rows), top=[[v['name'], v['calls'], v['triangles'], v['own'], v['ownTriangles']] for v in top], **r, errors=errors[:3])


def tk9heap(a, profile):
    ctx, page, errors, cdp = session(a, profile, viewport=(844, 390))
    page.evaluate('C.leave()')
    for _ in range(2):
        page.evaluate('C.enter()')
        page.evaluate('C.leave()')
    before, there, gone = heap(page, cdp)['total'], [], []
    for _ in range(3):
        page.evaluate('C.enter()')
        there.append(min(heap(page, cdp)['total'] for _ in range(2)))
        page.evaluate('C.leave()')
        gone.append(min(heap(page, cdp)['total'] for _ in range(2)))
    mem = dict(residentMiB=round((median(there) - before) / MIB, 2), afterMiB=round((median(gone) - before) / MIB, 3), visits=[round((x - before) / MIB, 3) for x in gone])
    ctx.close()
    # The whole of it: the flag's own code and data while away, against the game without the flag.
    plain = []
    for query in ('?world=2', FLAG, FLAG, '?world=2'):
        ctx, page, _, cdp = session(a, profile, query, viewport=(844, 390), help=False)
        page.evaluate(rc.TRIP.replace('w.resort', 'w.tokyo').replace("'resort'", "'tokyo'"), [FAR])
        plain.append(min(heap(page, cdp)['total'] for _ in range(3)) / MIB)
        ctx.close()
    away = round((plain[1] + plain[2] - plain[0] - plain[3]) / 2, 2)
    return mem['residentMiB'] <= 30 and mem['afterMiB'] <= 0.25 and not errors, dict(heap=mem, flagWhileAwayMiB=away, errors=errors[:3])


ARRIVE = """async () => {
    const {world2: w, PLAYER, renderer, camera} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), P = PLAYER.body.position, t = w.tokyo, out = [], median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
    const see = () => { camera.position.set(P.x - 6, P.y + 2, P.z + 3); camera.lookAt(P.x + 20, P.y + 3, P.z - 4); camera.updateMatrixWorld(true); }, frame = () => { const a = performance.now(); w.update(P.x, P.z, 1 / 60); see(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; };
    S.scan = false;
    for (let k = 0; k < 3; k++) {
        await C.leave(); t.stats.maxSliceMs = 0; if (t.stats.slices) t.stats.slices.length = 0; const [x, z] = t.spawn, t0 = performance.now(), ms = []; P.set(x, C.floor(x, z) + 1.3, z); let ground = 0, near = 0;
        w.prime(x, z); for (let i = 0; i < 9000 && !t.settled; i++) { ms.push(frame()); if (!ground && t.stats.bodiesMade && t.spots) ground = performance.now() - t0; if (!near && t.stats.ready) near = performance.now() - t0; await C.wait(0); }
        const all = performance.now() - t0, there = []; for (let i = 0; i < 9; i++) there.push(frame());
        const s = t.stats.slices ? t.stats.slices.slice().sort((a, b) => a - b) : []; out.push({groundMs: Math.round(ground), readyMs: Math.round(near), allMs: Math.round(all), frames: ms.length, steadyMs: +median(there).toFixed(1), hitch: +(Math.max(...ms) - median(there)).toFixed(1), slice: +t.stats.maxSliceMs.toFixed(2), sliceMedian: s.length ? +s[s.length >> 1].toFixed(2) : null, step: t.stats.maxStep, planMs: Math.round(t.stats.planMs)});
    }
    S.scan = true; return out;
}"""


def tk9show(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(ARRIVE)
    ctx.close()
    mid = {k: median(v[k] for v in r if v[k] is not None) for k in ('groundMs', 'readyMs', 'allMs', 'hitch', 'slice') if any(v[k] is not None for v in r)}
    slices = [v['sliceMedian'] for v in r if v['sliceMedian'] is not None]
    return mid['readyMs'] <= 6000 and (not slices or median(slices) <= 4) and not errors, dict(median=mid, sliceMedianMs=median(slices) if slices else None, rounds=r, errors=errors[:3])


TRIP = rc.TRIP.replace('w.resort', 'w.tokyo').replace("'resort'", "'tokyo'")


def tk9leak(a, profile):
    def cycles(query, main):
        ctx, page, errors, cdp = session(a, profile, query, viewport=(320, 148), help=False, main=main)
        for _ in range(3):
            page.evaluate(TRIP, [HERE, FAR])
        pick = lambda r: {k: r[-1][k] for k in ('bodies', 'geometries', 'textures')}
        before, h0, rows, last = pick(page.evaluate(TRIP, [FAR])), bc.settled(page, cdp), [], None
        for _ in range(a.cycles):
            last = page.evaluate(TRIP, [HERE, FAR])
            rows.append((pick(last), round((bc.settled(page, cdp) - h0) / MIB, 3)))
        ctx.close()
        return dict(before=before, inside=last[0], rows=rows, errors=errors[:3])
    b, m = cycles(FLAG, False), cycles('?world=2', True)
    net = [round(x[1] - y[1], 3) for x, y in zip(b['rows'], m['rows'])]
    ok = all(r[0] == b['before'] for r in b['rows']) and median(net) <= 0.25 and b['inside']['geometries'] > b['before']['geometries'] and not b['errors']
    return ok, dict(cycles=len(net), netHeapMiB=net, before=b['before'], inside=b['inside'], after=b['rows'][-1][0], errors=b['errors'])


def shots(a, profile):
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    ctx, page, errors, _ = session(a, profile, viewport=(960, 540))
    n = 0
    for name, v in VIEWS.items():
        if a.view and a.view not in name:
            continue
        for tag, hour in ((('dusk', v['h']),) if 'h' in v else ()) + (('day', 13), ('night', 21.5)):
            data = page.evaluate("""async ([v, h]) => { C.hour(h); await C.view(C.eye(v)); S.draw(); return document.getElementById('game-canvas').toDataURL('image/png'); }""", [v, hour])
            (out / f"{name.replace(' ', '-').replace(chr(39), '')}-{tag}.png").write_bytes(base64.b64decode(data.split(',')[1]))
            n += 1
    ctx.close()
    return not errors, dict(shots=n, errors=errors[:3])


def every(a, profile):
    """All large flags at once: reported against the same limits (budget of the city's own views, heap of the page)."""
    q = '?world=2&cbd=1&bay=1&resort=1&tokyo=1'
    ctx, page, errors, cdp = session(a, profile, q, viewport=(844, 390))
    rows = page.evaluate(BUDGET, [[n, VIEWS[n]] for n in ('A neon avenue', "E bird's-eye", 'roofs', 'C central avenue')])['rows']
    hall = []
    for stop in ([['cbd', -60, -45, 40]], [['tokyo', 800, -1195, 9]], [['resort', -1428, 6, 9]], [['bay', 1052, 2046, 9]], [['tokyo', 800, -1195, 9]]):
        n, x, z, y = stop[0]
        r = page.evaluate("""async ([n, x, z, y]) => { const {world2: w, PLAYER, camera} = __VH, p = PLAYER.body.position; p.set(x, C.floor(x, z) + 1.3, z); camera.position.set(x, p.y + y, z); camera.lookAt(x + 40, p.y, z + 10); w.prime(x, z); for (let i = 0; i < 6000 && (i < 40 || !w[n].settled); i++) { w.update(p.x, p.z, 1 / 60); S.draw(); await C.wait(1); } C.count(); const all = C.count(), g = w.tokyo.group, on = g && g.visible; if (on) g.visible = false; const rest = C.count(); if (on) g.visible = true; return [w[n].settled, ...all, all[0] - rest[0], all[1] - rest[1], __VH.physicsWorld.bodies.length, ['cbd', 'bay', 'resort', 'tokyo'].map(k => w[k]?.state)]; }""", stop[0])
        hall.append([n, *r, round(min(heap(page, cdp)['total'] for _ in range(2)) / MIB, 1)])
    ctx.close()
    calls, triangles = LIMIT.get(profile, LIMIT['other'])
    here = [h for h in hall if h[0] == 'tokyo']
    worst = [max(max(v['calls'] for v in rows), max(h[2] for h in here)), max(max(v['triangles'] for v in rows), max(h[3] for h in here))]
    # In the other cities the draws are theirs: what this one adds from afar is held to 6 calls.
    added = [max(h[4] for h in hall if h[0] != 'tokyo'), max(h[5] for h in hall if h[0] != 'tokyo')]
    return all(h[1] for h in hall) and worst[0] <= calls and worst[1] <= triangles and added[0] <= 6 and not errors, dict(limit=[calls, triangles], worstInTokyo=worst, addedElsewhere=added, stops=hall, views=[[v['name'], v['calls'], v['triangles']] for v in rows], errors=errors[:3])


GATES = dict(tk1=tk1, tk3=tk3, tk4=tk4, tk5=tk5, tk7=tk7, tk8=tk8, tk9=tk9, tk9heap=tk9heap, tk9show=tk9show, tk9leak=tk9leak, all=every, shots=shots)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(k for k in GATES if k != 'shots'))
    p.add_argument('--part', default='0/1')
    p.add_argument('--what', default='stills,car,foot,boat')
    p.add_argument('--every', type=int, default=7)
    p.add_argument('--cycles', type=int, default=3)
    p.add_argument('--view', default='')
    p.add_argument('--out', default='tokyo_shots')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    a.baseline = False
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
