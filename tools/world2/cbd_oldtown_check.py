"""T-032 L3b-2 browser gates of the old town of ?cbd=1. Run at the repository root, Playwright 1.55.0.
The static gates (layout, floors, furniture, geometry, shops, CB13, the network of CB14) are in cbd_oldtown_check.mjs.

`plan`     the browser and node, whose sin() and hypot() differ in the last digits, make the same town: every house, front,
           shop and piece of furniture. The static gates run in node and speak for the game only then.
`off`      without the flag the same files, terrain, water, floors, minimap, draw calls and heap as BASE; with it the
           old town, its entry in the travel menu and no town of World 2 lost.
`drive`    CB14: every drivable lane and every street driven both ways with parked cars at the kerb: no contact, no step.
`walk`     CB14: every built foot passage walked from end to end, the walks of the park, the arcades.
`keepout`  CB14: a car steered from the streets at both mouths of every passage and on into it stays outside.
`walls`    houses, buildings of the squares and basins stop a runner and a car; dropped on a roof one stays on it.
`frames`   no black, non-finite or flickering frame and no camera in a house: stills at four hours, a drive along
           both embankments and up the boulevards, a walk through the passages, a flight.
`budget`   draw calls and triangles of both cities together: 32 views on the south bank, 12 across the river, day and
           night; atlases, planning at load.
`memory`   retained heap of both cities, and after leaving (without the browser's own compiled code); ten trips give back bodies, geometries and textures.
`build`    longest slice (median of 11 arrivals) and hitch while the old town and its near level appear. A frame of the
           software renderer moves by up to 100 ms with nothing going on (`idleMs`), so each frame of an arrival is
           the median of 7 arrivals, and the hitch is the worst of those; the worst single frames (`raw`) and the
           first arrival, which compiles the shaders, are printed too.
`load`     planning on the main thread while the page loads, against BASE (median of 3).
`both`     ?cbd=1&resort=1 together (T-037): heights, floors, water, minimap, camera, towed cars and the travel menu are in each
           town what they are with its own flag alone; a lost graphics context and trips between the towns leave nothing.
`cost`     frame time of the worst view against the worst of downtown's demo block (medians of interleaved rounds).
Usage: python3 tools/world2/cbd_oldtown_check.py [--only drive,walk] [--part 0/2] [--baseline] [PROFILE ...]
--baseline serves the js/world2 of BASE: every gate must fail there.
"""
import argparse
import http.server
import json
import re
import subprocess
import sys
import threading
from statistics import median

from playwright.sync_api import sync_playwright
import bay_check as bc
import cbd_check as cc
import town_check as tc
import town_black_check as tb
from expand_check import heap
from hw2_check import Quiet

BASE = subprocess.check_output(['git', 'rev-parse', '3f3b65b']).decode().strip()
MIB, FLAG = 2 ** 20, '?world=2&cbd=1'

# x, eye above the floor, z -> look at (also above the floor). South bank: squares, streets, lanes, passages, park, roofs.
SOUTH = [[-94, 2, 585, -92, 12, 720], [-92, 1.7, 708, -92, 4, 600], [-150, 1.7, 655, -60, 8, 640], [-92, 1.7, 795, -92, 12, 860], [-62, 1.7, 868, -110, 8, 820], [-92, 1.7, 900, -92, 12, 1150],
         [-92, 1.7, 1040, -92, 6, 700], [-280, 1.7, 760, -330, 14, 790], [-350, 1.7, 740, -310, 12, 800], [150, 1.7, 716, 190, 8, 760], [205, 1.7, 778, 170, 6, 740], [182, 1.7, 880, 182, 4, 985],
         [182, 1.7, 935, 182, 3, 1000], [240, 1.7, 985, 228, 2, 1030], [182, 1.7, 1085, 182, 8, 960], [-458, 1.7, 680, -455, 6, 640], [322, 1.7, 688, 322, 6, 650], [380, 1.7, 612, 200, 8, 610],
         [-500, 1.7, 592, -300, 8, 600], [-92, 1.7, 1085, -92, 25, 1172], [60, 1.7, 872, 160, 6, 900], [-318, 1.7, 1026, -318, 8, 960], [68.5, 1.8, 664.4, 87.8, 3, 665], [64, 1.8, 752, 44.1, 3, 734.2],
         [-245.8, 1.7, 630.7, -238.9, 3, 640.5], [380.7, 1.7, 787.1, 371.2, 3, 779.9], [275.9, 1.7, 721.6, 279.1, 3, 710], [-92, 45, 560, -92, 0, 800], [182, 50, 860, 182, 0, 1000], [-90, 190, 480, -90, 5, 800],
         [420, 70, 640, 100, 0, 860], [-480, 60, 700, -150, 0, 820]]
# From the other bank, the water, the island, downtown's roofs and the air.
ACROSS = [[-480, 1.7, 341, -300, 14, 640], [-300, 1.7, 341, -200, 14, 640], [-92, 1.7, 341, -92, 14, 640], [60, 1.7, 341, -60, 14, 640], [200, 1.7, 341, 320, 10, 640], [340, 1.7, 341, 150, 14, 640],
          [-92, 2.4, 430, -92, 14, 640], [150, 2.4, 470, 60, 14, 640], [-250, 2, 408, -250, 12, 600], [-90, 60, 330, -90, 8, 700], [300, 90, 300, 0, 0, 800], [-60, 130, -45, -60, 0, 700]]

HELP = """(() => {
    const {world2: w, camera, PLAYER, renderer, STATE, skyAtHour, applySkyParams, physicsWorld} = __VH, C = window.C = {}, P = PLAYER.body.position;
    if (!w.old) throw Error('no old town (world2.old is ' + w.old + ')');
    const old = w.old;
    C.hour = h => { STATE.timeOfDay = h; applySkyParams(skyAtHour(h)); };
    C.wait = ms => new Promise(r => setTimeout(r, ms));
    C.floor = (x, z, y) => w.deckHeightAt(x, z, y) ?? w.heightAt(x, z);
    C.set = v => { P.set(v[0], v[1] - 1.55, v[2]); PLAYER.group.visible = false; camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); };
    C.abs = v => { const f = (x, z) => Math.max(C.floor(x, z), 0.2); return [v[0], v[1] + f(v[0], v[2]), v[2], v[3], v[4] + f(v[3], v[5]), v[5]]; };
    C.settled = () => old.settled && (!w.cbd || w.cbd.state === 'idle' || w.cbd.settled);
    C.until = async (test, what = 'the old town') => { for (let i = 0; i < 6000 && !test(); i++) { w.update(P.x, P.z, 1 / 60); if (i % 5 === 0) S.draw(); await C.wait(1); } if (!test()) throw Error('timeout: ' + what + ' ' + old.state + ' ' + JSON.stringify(old.stats)); };
    C.view = async v => { C.set(v); w.update(v[0], v[2], 1 / 60); C.set(v); S.draw(); await C.until(() => { C.set(v); return C.settled(); }); C.set(v); w.update(v[0], v[2], 0); C.set(v); };
    C.count = () => { const i = renderer.info; i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; };
    C.leave = async () => { P.set(1800, w.heightAt(1800, -900) + 1.22, -900); camera.position.set(1800, 60, -900); w.prime(1800, -900); await C.until(() => old.state === 'idle' && (!w.cbd || w.cbd.state === 'idle'), 'leaving'); S.draw(); };
    C.enter = async (x = -75, z = 625) => { P.set(x, C.floor(x, z) + 1.3, z); camera.position.set(x, C.floor(x, z) + 5, z); w.update(x, z, 1 / 60); await C.until(C.settled, 'entering'); S.draw(); };
    // Inside a house or a building of the squares, moved in by m?
    C.solid = (x, y, z, m = 0) => old.plan.prisms.find(t => { if (y < t.y0 || y > t.y1 || Math.hypot(t.x - x, t.z - z) > t.r) return false; for (let i = 0; i < t.planes.length; i += 3) if (t.planes[i] * x + t.planes[i + 1] * z - t.planes[i + 2] > -m) return false; return true; });
    C.free = (x, z, r, y = C.floor(x, z), but = '') => !old.spots.some(g => { if (Math.hypot(g.x - x, g.z - z) > g.r + r) return false; const a = g.items; for (let i = 0; i < a.length; i += 7) { if (g.kinds[i / 7] === but || a[i + 1] + a[i + 4] < y + 0.05 || a[i + 1] - a[i + 4] > y + 2) continue; const dx = x - a[i], dz = z - a[i + 2], c = Math.cos(a[i + 6]), s = Math.sin(a[i + 6]); if (Math.abs(dx * c - dz * s) < a[i + 3] + r && Math.abs(dx * s + dz * c) < a[i + 5] + r) return true; } return false; });
    C.r = v => +v.toFixed(2);
})()"""

MOVE = """(() => {
    const {world2: w, PLAYER, INPUT, CAM} = __VH, P = PLAYER.body.position, M = window.M = {hits: []};
    // Every touch of the car's body with something that stands: houses, furniture, parked cars.
    H.b.addEventListener('collide', e => { if (e.body.oldIndex !== undefined) M.hits.push([C.r(H.b.position.x), C.r(H.b.position.z)]); });
    M.stop = () => { INPUT.forward = INPUT.backward = INPUT.joyActive = INPUT.shift = false; INPUT.joyY = 0; };
    M.car = (x, z, yaw, v, y) => { H.place(x, z, yaw, v); const b = H.b; b.position.y = (y ?? C.floor(x, z)) + 0.9; b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); PLAYER.body.position.y = b.position.y + 40; b.aabbNeedsUpdate = true; w.prime(x, z); };
    M.foot = (x, z, yaw, y) => { H.foot(x, z, yaw); P.y = (y ?? C.floor(x, z)) + 1.22; PLAYER.body.velocity.setZero(); PLAYER.body.previousPosition.copy(P); PLAYER.body.interpolatedPosition.copy(P); PLAYER.body.aabbNeedsUpdate = true; w.prime(x, z); };
    M.walk = (pts, limit = 4000, near = 1.2) => {
        M.foot(pts[0][0], pts[0][1], Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])); let n = 0, low = 99, i = 1, still = 0, last = [P.x, P.z];
        // Straight at the next point; round a post or a table as a person does: a step to the side, then the other.
        let best = 1e9, held = 0;
        for (; i < pts.length && n < limit; n++) {
            const dx = pts[i][0] - P.x, dz = pts[i][1] - P.z, d = Math.hypot(dx, dz); if (d < near) { i++; best = 1e9; held = 0; continue; }
            if (d < best - 0.04) { best = d; held = 0; } else held++;
            CAM.yaw = Math.atan2(dx, dz) + (held > 15 ? (held % 120 < 60 ? 1.15 : -1.15) : 0); H.step(); low = Math.min(low, P.y - 1.22 - C.floor(P.x, P.z, P.y - 1.22));
            if (n % 60 === 59) { if (Math.hypot(P.x - last[0], P.z - last[1]) < 0.6 && ++still > 8) break; last = [P.x, P.z]; }
        }
        INPUT.joyY = 0;
        return {done: i >= pts.length, low: C.r(low), end: [P.x, P.z].map(C.r), n};
    };
    // Along a line at v m/s, steered at a point 6 m ahead; at(u) = [x, z] on the way.
    M.ride = (at, long, v) => {
        const b = H.b, p0 = at(0), p1 = at(3); M.car(p0[0], p0[1], Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), v); let u = 0, n = 0, step = 0, slow = 99, where = null, inside = null; M.hits.length = 0;
        while (u < long - 3 && n++ < 9000) {
            INPUT.forward = b.velocity.length() < v; H.step();
            for (let k = 0; k < 8 && u < long - 3; k++) { const p = at(u), q = at(u + 0.5), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = ((b.position.x - p[0]) * (q[0] - p[0]) + (b.position.z - p[1]) * (q[1] - p[1])) / l; if (d <= 0) break; u += Math.max(0.05, Math.min(d, 1)); }
            const p = at(Math.min(long, u + 5)), yaw = Math.atan2(p[0] - b.position.x, p[1] - b.position.z), k = Math.hypot(b.velocity.x, b.velocity.z);
            b.quaternion.setFromEuler(0, yaw, 0); b.angularVelocity.setZero(); b.velocity.x = Math.sin(yaw) * k; b.velocity.z = Math.cos(yaw) * k;
            if (n > 60) { if (k < slow) slow = k; const y = Math.abs(H.tire() - C.floor(b.position.x, b.position.z)); if (y > step) { step = y; where = [C.r(b.position.x), C.r(b.position.z)]; } if (!inside && C.solid(b.position.x, b.position.y, b.position.z, 0.3)) inside = [C.r(b.position.x), C.r(b.position.z)]; if (k < 0.6 && n > 300) break; }
        }
        return {done: u >= long - 3.5, slow: C.r(slow), step: C.r(step), at: step > 0.3 ? where : 0, inside, hits: M.hits.slice(0, 3), touches: M.hits.length};
    };
})()"""


def old_files(sha=BASE):
    out = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=M', sha, '--', 'js/world2'], capture_output=True, text=True, check=True).stdout.split()
    return {f: sha for f in out}


def session(a, profile, query=FLAG, viewport=(480, 222), help=True, baseline=None):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query, viewport=viewport, serve=old_files() if (a.baseline if baseline is None else baseline) else None)
    bc.preset(page, profile)
    page.evaluate(tb.SETUP)
    if help:
        page.evaluate(HELP)
    return ctx, page, errors, cdp


def parts(a):
    return tuple(map(int, a.part.split('/')))


# ---- plan: the town of the browser and that of node, number by number.
PLAN = """C => ({houses: C.houses.map(h => [h.id, h.kind, h.front, h.floors, h.x, h.z, ...(h.door || []), h.shop ? h.shop.trade : 0, h.shop ? h.shop.name : 0, h.shop ? h.shop.variant : 0]),
    passages: C.passages.map(p => [p.id, p.w, p.length, (p.over || []).length, (p.lights || []).length]), ...C.props})"""


def plan(a, profile):
    ctx = a.browser.new_context()
    page = ctx.new_page()
    page.goto(a.url.replace('index.html', 'tools/world_preview/island.html'), wait_until='commit')
    here = page.evaluate("async url => (" + PLAN + ")((await import(url)).planCity())", a.url.replace('index.html', 'js/world2/oldtown/plan.js'))
    ctx.close()
    code = "import(require('path').resolve('js/world2/oldtown/plan.js')).then(m => console.log(JSON.stringify((" + PLAN + ")(m.planCity()))))"
    node = json.loads(subprocess.check_output(['node', '-e', code]))

    def same(p, q):
        if isinstance(p, list) or isinstance(q, list):
            return isinstance(p, list) and isinstance(q, list) and len(p) == len(q) and all(map(same, p, q))
        return abs(p - q) < 1e-3 if all(isinstance(v, (int, float)) for v in (p, q)) else p == q

    counts = {k: [len(here[k]), len(node[k])] for k in node}
    other = {k: [v for v in zip(here[k], node[k]) if not same(*v)][:2] for k in node}
    return all(p == q for p, q in counts.values()) and not any(other.values()) and len(node['houses']) > 1000, dict(browserAndNode=counts, different={k: v for k, v in other.items() if v})


# ---- off: one page of this branch without the flag against one of BASE.
def off(a, profile):
    state = bc.STATE.replace('[340, 1460, 1800, 2470]', '[-640, 500, 560, 1360]').replace("['bay', 900, 2130, 1.7]", "['bay', -60, 930, 1.4]").replace('[905, 2060], [700, 1980], [1220, 2080], [905, 2330], [96, 24]', '[-90, 640], [180, 980], [-400, 1200], [-90, 420], [96, 24]')
    assert state.count('-640, 500') == 1 and state.count('-60, 930') == 1 and state.count('[-90, 640]') == 1
    rows, files = {}, {}
    for side, query in (('head', '?world=2'), ('main', '?world=2'), ('cbd0', '?world=2&cbd=0')):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        a.browser.new_context = patched
        try:
            ctx, page, errors, cdp = session(a, profile, query, help=False, baseline=side == 'main')
            rows[side] = dict(**page.evaluate(state), files=len(set(seen)), errors=errors[:2])
        finally:
            a.browser.new_context = new
        files[side] = sum('/oldtown/' in u for u in seen)
        ctx.close()
    heaps = {'head': [], 'main': []}
    for side in ('main', 'head', 'head', 'main', 'main', 'head', 'head', 'main'):
        ctx, page, _, cdp = session(a, profile, '?world=2', help=False, baseline=side == 'main')
        heaps[side].append(min(heap(page, cdp)['total'] for _ in range(3)) / MIB)
        ctx.close()
    ctx, page, errors, _ = session(a, profile)
    flagged = page.evaluate("""() => { const {world2: w} = __VH, t = w.PLACES.teleports.find(t => t.id === 'OLDTOWN'); return {menu: !!t, onSquare: !!t && w.deckHeightAt(t.x, t.z) > 2, towns: w.TOWNS.map(t => t.id).join(' ')}; }""")
    ctx.close()
    different = sorted({k for side in ('head', 'cbd0') for k in rows['main'] if rows[side][k] != rows['main'][k]})
    delta = round(median(heaps['head']) - median(heaps['main']), 3)
    ok = not different and not any(files.values()) and abs(delta) <= 0.05 and flagged['menu'] and flagged['onSquare'] and flagged['towns'] == rows['main']['towns'] and not errors
    return ok, dict(different=different, sample=[(rows['head'][k], rows['main'][k]) for k in different[:3]], oldtownFiles=files, heapDeltaMiB=delta, flag=flagged, main=rows['main'], errors=errors[:3])


# ---- both: the old town and the cliff town of T-037 in one world, against pages with one of the flags and with none.
# What a page says about the ground: everything that index.js mixes from the parts of the towns, on a grid over the island.
GROUND = """() => {
    const {world2: w} = __VH, out = {h: [], deck: [], low: [], near: [], camera: [], level: [], depth: []}, n = v => v === null || v === undefined || v !== v ? -9999 : Math.round(v * 1000);
    for (let x = -1965; x < 720; x += 11) for (let z = -1565; z < 1570; z += 11) {
        const h = w.heightAt(x, z), q = w.waterAt(x, z);
        out.h.push(n(h)); out.deck.push(n(w.deckHeightAt(x, z))); out.low.push(n(w.deckHeightAt(x, z, 0.4))); out.near.push(n(w.deckHeightAt(x, z, h + 0.6))); out.camera.push(n(w.meshHeightAt(x, z))); out.level.push(q ? n(q.level) : -9999); out.depth.push(q ? n(q.depth) : -9999);
    }
    return out;
}"""
# Streets, passages and squares of both towns: the player there, the camera behind him at eight headings, above and under the ground.
CAMERA = """async which => {
    const {world2: w, camera, PLAYER, STATE} = __VH, P = PLAYER.body.position, spots = [], out = [], r = v => +v.toFixed(3); S.scan = false; STATE.mode = 'FOOT'; STATE.currentVehicle = null;
    if (which === 'old') { const L = await import('/js/world2/oldtown/land.js'); for (const s of L.STREETS) for (let i = 2; i < s.line.length - 1; i += 5) spots.push(s.line[i]); for (const p of (await import('/js/world2/oldtown/plan.js')).planCity().passages.filter((_, i) => i % 9 === 0)) spots.push([(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2]); }
    else { const L = await import('/js/world2/resort/land.js'); for (const s of L.streets) if (s.k !== 'pier') for (let i = 3; i < s.p.length; i += 40) spots.push([s.p[i][0], s.p[i][2], s.p[i][1]]); }
    let moved = 0, under = 0, inside = 0; const town = which === 'old' ? w.old : w.resort;
    for (const [n, [x, z, y]] of spots.entries()) {
        const f = w.deckHeightAt(x, z, y === undefined ? undefined : y + 0.3) ?? w.heightAt(x, z), a = n * 0.785 + 0.3, up = [2.4, 0.4, -1.5][n % 3]; P.set(x, f + 1.22, z); PLAYER.group.visible = false;
        for (let k = 0; k < 2; k++) { camera.position.set(x - Math.sin(a) * 5.5, f + up + 1.2, z - Math.cos(a) * 5.5); camera.lookAt(x, f + 1.5, z); camera.updateMatrixWorld(true); const was = camera.position.clone(); S.draw(); if (camera.position.distanceTo(was) > 0.01) moved++; }
        const c = camera.position; out.push(r(c.x), r(c.y), r(c.z)); if (which === 'old' && C.solid && C.solid(c.x, c.y, c.z, 0.02)) inside++;
        const g = which === 'old' ? w.deckHeightAt(c.x, c.z) ?? w.heightAt(c.x, c.z) : w.heightAt(c.x, c.z); if (c.y < g + 0.4) under++;
    }
    return {spots: spots.length, moved, under, inside, at: out};
}"""
# Cars dropped into the water, towed by the game's own rule, then left alone for a second.
TOW = """async points => {
    const {world2: w} = __VH, b = H.b, out = [], r = v => +v.toFixed(2);
    for (const [x, z] of points) {
        const q = w.waterAt(x, z); if (!q) { out.push(['dry']); continue; }
        M.car(x, z, 0.4, 0, q.level); const start = w.swim.stats.recoveries; let i = 0; for (; i < 2400 && w.swim.stats.recoveries === start; i++) H.step();
        if (w.swim.stats.recoveries === start) { out.push(['lost', r(b.position.x), r(b.position.y), r(b.position.z)]); continue; }
        const p = [r(b.position.x), r(b.position.z)]; for (let k = 0; k < 60; k++) H.step();
        out.push([...p, r(H.tire() - C.floor(b.position.x, b.position.z, b.position.y)), (w.waterAt(b.position.x, b.position.z)?.level ?? -99) > H.tire() + 0.05 ? 'wet' : 'dry']); await C.wait(0);
    }
    M.stop(); return out;
}"""
RIVER_CARS, HARBOUR_CARS = [[-420, 440], [-180, 470], [60, 440], [330, 480], [-92, 540]], [[-1540, 60], [-1600, -60], [-1640, 330], [-1640, -540], [-1580, 20]]
# The map of the menu, one town in it (the box of the cliff town ends before the mouth of the great river, which belongs to ?cbd=1).
MAP = """box => { const w = __VH.world2, c = document.createElement('canvas'), m = 1.4; c.width = c.height = 640; const g = c.getContext('2d', {willReadFrequently: true}); w.drawLand(g, box[0] - 320 * m, box[1] - 320 * m, 1 / m); let h = 2166136261; for (const v of g.getImageData(0, 0, 640, 640).data) h = Math.imul(h ^ v, 16777619); return h >>> 0; }"""
# By the travel menu's own function to a town: the player ends on its square, on the floor.
GO = """async id => { const {world2: w, PLAYER, teleportTo, STATE} = __VH, t = w.PLACES.teleports.find(t => t.id === id), P = PLAYER.body.position; STATE.mode = 'FOOT'; STATE.currentVehicle = null; teleportTo(t.x, t.z, t.h || 0); const town = id === 'OLDTOWN' ? w.old : w.resort;
    await C.until(() => town.settled && (!w.cbd || w.cbd.state === 'idle' || w.cbd.settled), id); INPUT0(); for (let i = 0; i < 60; i++) H.step(); S.draw();
    return {at: [P.x, P.z].map(C.r), feet: C.r(P.y - 1.22 - C.floor(P.x, P.z, P.y - 1.22)), black: +S.black().toFixed(3), old: w.old ? w.old.state : null, resort: w.resort ? w.resort.state : null, cbd: w.cbd ? w.cbd.state : null}; }"""
COUNTS = """() => { const {world2: w, physicsWorld, renderer} = __VH; return {bodies: physicsWorld.bodies.length, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, states: [w.cbd, w.old, w.resort].map(t => t ? t.state : null)}; }"""


# The names on the map of the menu, one place after the other chosen.
LABELS = """async () => { const out = {}; document.getElementById('radar-canvas').click(); document.getElementById('radar-canvas').parentElement.click(); await C.wait(400);
    for (const id of ['OLDTOWN', 'RESORT', 'OLDTOWN']) { const b = document.querySelector(`[data-map-location="${id}"]`); b.click(); await C.wait(150); out[id] = [b.textContent, document.getElementById('wm-sel-name').textContent, document.getElementById('wm-sel-icon').textContent]; } return out; }"""
AWAY = "async () => { const w = __VH.world2, P = __VH.PLAYER.body.position; P.set(1800, w.heightAt(1800, -900) + 1.22, -900); __VH.camera.position.set(1800, 60, -900); w.prime(1800, -900); await C.until(() => [w.cbd, w.old, w.resort].every(t => t.state === 'idle'), 'leaving'); S.draw(); }"
FLAGS = dict(both='?world=2&cbd=1&resort=1', cbd=FLAG, resort='?world=2&resort=1', none='?world=2')


# Four independent parts: --part 0/4 the ground and the menu, 1/4 the old town, 2/4 the cliff town, 3/4 all at once.
def both(a, profile):
    part, n = parts(a)
    steps = [(both_ground, 'both cbd resort none'), (both_old, 'both cbd'), (both_resort, 'both resort'), (both_together, 'both cbd')][part::n]
    helps = HELP.replace("if (!w.old) throw Error('no old town (world2.old is ' + w.old + ')');", 'window.INPUT0 = () => { const I = __VH.INPUT; I.joyActive = I.forward = I.backward = I.shift = false; I.joyY = 0; };').replace('const old = w.old;', 'const old = w.old || w.resort;')
    out, bad, errors = {}, [], []
    for step, names in steps:
        pages = {}
        for name in names.split():
            ctx, page, e, _ = session(a, profile, FLAGS[name], viewport=(280, 130), help=False)
            if name != 'none':
                page.evaluate(helps)
                page.evaluate(MOVE)
            pages[name] = (ctx, page, e)
        step(lambda name, js, arg=None: pages[name][1].evaluate(js, arg), out, bad, pages['both'][1])
        for ctx, _, e in pages.values():
            errors += e
            ctx.close()
    return not bad and not errors, dict(part=a.part, bad=bad, **out, errors=errors[:3])


# Where one flag changes a value, the page with both has it; elsewhere nothing changes.
def both_ground(run, out, bad, page):
    G, rows = {name: run(name, GROUND) for name in ('both', 'cbd', 'resort', 'none')}, {}
    for k in G['none']:
        wrong = clash = by_cbd = by_resort = 0
        for b, c, r, p in zip(G['both'][k], G['cbd'][k], G['resort'][k], G['none'][k]):
            by_cbd += c != p
            by_resort += r != p
            clash += c != p and r != p and c != r
            wrong += b != (c if c != p else r)
        rows[k] = dict(cbd=by_cbd, resort=by_resort, bothChange=clash, wrong=wrong)
        if wrong or clash:
            bad.append('ground ' + k)
    out['ground'] = dict(points=len(G['none']['h']), **rows)
    if not rows['h']['cbd'] or not rows['h']['resort']:
        bad.append('ground: a flag does nothing')
    menu = out['menu'] = {name: run(name, '__VH.world2.PLACES.teleports.map(t => [t.id, t.icon, Math.round(t.x), Math.round(t.z)].join(" "))') for name in G}
    if menu['both'] != menu['cbd'] + menu['resort'][1:] or len(menu['both']) < 3:
        bad.append('menu')
    out['labels'] = page.evaluate(LABELS)
    if any(len(set(v[:2])) != 1 for v in out['labels'].values()) or len({v[0] for v in out['labels'].values()}) != 2:
        bad.append('labels')


# One town, reached by the menu's own way: there, on the floor; camera, towed cars and map as with one flag.
def both_town(run, out, bad, town, alone, spot, cars, box):
    r = out[town] = dict(arrive=run('both', GO, town), alone=run(alone, GO, town))
    if r['arrive']['at'] != r['alone']['at'] or abs(r['arrive']['feet']) > 0.06 or r['arrive']['black'] > 0.1:
        bad.append(town + ' arrive')
    r['map'] = [run(n, MAP, box) for n in ('both', alone)]
    cam = [run(n, CAMERA, spot) for n in ('both', alone)]
    r['camera'] = dict(**{k: cam[0][k] for k in ('spots', 'moved', 'under', 'inside')}, differ=sum(abs(p - q) > 0.002 for p, q in zip(cam[0]['at'], cam[1]['at'])))
    tow = [run(n, TOW, cars) for n in ('both', alone)]
    r['towed'] = dict(both=tow[0], same=tow[0] == tow[1])
    if r['map'][0] != r['map'][1]:
        bad.append(town + ' map')
    if r['camera']['differ'] or r['camera']['under'] or r['camera']['inside'] or not r['camera']['moved']:
        bad.append(town + ' camera')
    if not r['towed']['same'] or any(len(t) != 4 or abs(t[2]) > 0.12 or t[3] != 'dry' for t in tow[0]):
        bad.append(town + ' tow')
        r['towed']['alone'] = tow[1]


def both_old(run, out, bad, page):
    both_town(run, out, bad, 'OLDTOWN', 'cbd', 'old', RIVER_CARS, [-74, 930])


def both_resort(run, out, bad, page):
    both_town(run, out, bad, 'RESORT', 'resort', 'resort', HARBOUR_CARS, [-1610, -80])


# Both towns there at once: the west of the old town lies within the cliff town's reach. Then a lost graphics context
# (every town is given up and built again) and trips between the towns and away from them.
def both_together(run, out, bad, page):
    page.evaluate(GO, 'OLDTOWN')
    views = [[-458, 1.7, 680, -900, 12, 500], [-500, 1.7, 592, -300, 8, 600], [-92, 60, 480, -1300, 20, 100], [-480, 60, 700, -150, 0, 820]]
    together = """async v => { for (let i = 0; i < 4000 && !(__VH.world2.old.settled && __VH.world2.resort.settled); i++) { await C.view(C.abs(v)); await C.wait(2); } C.hour(15); await C.view(C.abs(v)); const w = __VH.world2; return {count: C.count(), black: +S.black().toFixed(3), states: [w.cbd, w.old, w.resort].map(t => t.state)}; }"""
    rows = out['together'] = [page.evaluate(together, v) for v in views]
    for r, v in zip(rows, views):
        r['withoutTheCliffTown'] = run('cbd', "async v => { C.hour(15); await C.view(C.abs(v)); return C.count(); }", v)
    if any(r['states'][1:] != ['ready', 'ready'] or r['black'] > 0.1 for r in rows):
        bad.append('together')
    # The levels of detail have hysteresis: what is drawn depends on where one came from. So both sides are a fresh arrival.
    page.evaluate(AWAY)
    fresh = page.evaluate(together, views[3])
    page.evaluate("() => { window.gone = null; const w = __VH.world2; __VH.renderer.domElement.addEventListener('webglcontextrestored', () => { gone = [w.cbd, w.old, w.resort].map(t => t.state); }); window.ext = __VH.renderer.getContext().getExtension('WEBGL_lose_context'); ext.loseContext(); }")
    page.wait_for_timeout(400)
    page.evaluate('ext.restoreContext()')
    page.wait_for_function('window.gone', timeout=20000)
    page.wait_for_timeout(300)
    again = page.evaluate(together, views[3])
    lost = out['contextLost'] = dict(statesAtOnce=page.evaluate('gone'), drawnBefore=fresh['count'], drawnAfter=again['count'], black=again['black'], statesAfter=again['states'])
    if lost['statesAtOnce'] != ['idle'] * 3 or again['states'][1:] != ['ready', 'ready'] or again['black'] > 0.1 or lost['drawnBefore'] != lost['drawnAfter']:
        bad.append('context')
    trips = out['trips'] = []
    for _ in range(3):
        page.evaluate(GO, 'OLDTOWN')
        page.evaluate(GO, 'RESORT')
        page.evaluate(AWAY)
        trips.append(page.evaluate(COUNTS))
    if any(t != trips[0] for t in trips[1:]) or trips[0]['states'] != ['idle'] * 3:
        bad.append('trips')


# ---- CB14: lanes and streets.
DRIVE = """async ([part, parts]) => {
    const L = await import('/js/world2/oldtown/land.js'), out = [], T = L.STREETS, cars = __VH.world2.old.plan.props.car;
    const jobs = T.flatMap(s => [1, -1].map(dir => ({s, dir})));
    for (const [n, {s, dir}] of jobs.entries()) {
        if (n % parts !== part) continue;
        // On the side without parked cars where the lane is narrow, on the right elsewhere; the side changes over 14 m.
        const pt = u => { u = Math.max(0, Math.min(s.length, u)); if (s.loop) u %= s.length; let i = 1; while (i < s.s.length - 1 && s.s[i] < u) i++; const j = i % s.line.length, t = (u - s.s[i - 1]) / (s.s[i] - s.s[i - 1] || 1), a = s.line[i - 1], b = s.line[j], p = s.n[i - 1], q = s.n[j]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
        const mine = cars.filter(c => L.lineGap(s, c[0], c[1]) < s.h).map(c => { let best = 1e9, bu = 0, side = 0; for (let u = 0; u < s.length; u += 1) { const p = pt(u), d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < best) { best = d; bu = u; side = Math.sign((c[0] - p[0]) * p[2] + (c[1] - p[1]) * p[3]); } } return [bu, side]; });
        const wide = s.h >= 4.4, base = wide ? s.h / 2 - 1.25 : 0, R = [];         // offset of the way along the normal
        for (let u = 0; u <= s.length + 1; u += 1) { let l = 0, r = 0; for (const [cu, side] of mine) if (Math.abs(cu - u) < 6.5) side > 0 ? r++ : l++; R.push(wide ? 0 : r && l ? 0 : r ? -(s.h - 2.3) : l ? s.h - 2.3 : 0); }
        const soft = R.map((_, i) => { let q = 0, k = 0; for (let j = Math.max(0, i - 4); j <= Math.min(R.length - 1, i + 4); j++) { q += R[j]; k++; } return q / k; });
        const from = 3, long = s.length - 6 - (s.loop ? 4 : 0), at = v => { const u = dir > 0 ? from + v : s.length - from - v - (s.loop ? 4 : 0), p = pt(u), o = wide ? base * dir : soft[Math.max(0, Math.min(soft.length - 1, Math.round(u)))]; return [p[0] + p[2] * o, p[1] + p[3] * o]; };
        const r = M.ride(at, long, s.kind === 'lane' ? 7 : 11);
        out.push({id: s.id + (dir > 0 ? '+' : '-'), lane: s.kind === 'lane', metres: Math.round(long), cars: mine.length, ...r});
        await C.wait(0);
    }
    M.stop(); return out;
}"""


def drive(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(DRIVE, list(parts(a)))
    ctx.close()
    bad = [q for q in r if not q['done'] or q['touches'] or q['step'] > 0.3 or q['inside'] or q['slow'] < 2]
    lanes = [q for q in r if q['lane']]
    return len(lanes) >= 10 // parts(a)[1] and not bad and not errors, dict(part=a.part, runs=len(r), lanes=len(lanes), laneMetres=sum(q['metres'] for q in lanes), metres=sum(q['metres'] for q in r), parkedCarsPassed=sum(q['cars'] for q in r), worstStep=max(q['step'] for q in r), slowest=min(q['slow'] for q in r), bad=bad[:12], errors=errors[:3])


WALK = """async ([part, parts]) => {
    const L = await import('/js/world2/oldtown/land.js'), city = (await import('/js/world2/oldtown/plan.js')).planCity(), out = {passages: 0, metres: 0, walks: 0, bad: []};
    for (const [n, q] of city.passages.entries()) {
        if (n % parts !== part) continue;
        const at = s => [q.a[0] + (q.b[0] - q.a[0]) * s, q.a[1] + (q.b[1] - q.a[1]) * s], l = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), P = Array.from({length: Math.max(3, Math.ceil(l / 6))}, (_, k, m = Math.max(3, Math.ceil(l / 6))) => at(k / (m - 1)));
        if (!C.free(...P[0], 0.36)) P[0] = at(1.5 / l); if (!C.free(...P[0], 0.36)) P[0] = at(3 / l);
        const r = M.walk(P, 2400, 1.5); out.passages++; out.metres += l;
        if (!r.done || r.low < -0.3) out.bad.push(['passage', q.id, C.r(l), r, P[0].map(C.r)]);
        if (n % 8 === 0) await C.wait(0);
    }
    if (part === 0) {
        const s = L.SQ.park, W = city.walks.park, r = L.SQ.river, ring = (R, a0, a1, c) => Array.from({length: 49}, (_, k) => { const a = (a0 + (a1 - a0) * k / 48) * Math.PI / 180; return [c.x + R * Math.cos(a), c.z + R * Math.sin(a)]; });
        const more = {ring: ring(W.ring, 0, 360, s), crossX: [[s.x - W.lawn, s.z], [s.x - W.plaza, s.z], ...ring(W.plaza - 2.5, 180, 0, s), [s.x + W.lawn, s.z]], crossZ: [[s.x, s.z - W.lawn], [s.x, s.z - W.plaza], ...ring(W.plaza - 2.5, 270, 90, s), [s.x, s.z + W.lawn]]};
        for (const k in more) { const q = M.walk(more[k], 9000, 1.6); out.walks++; if (!q.done || q.low < -0.3) out.bad.push([k, q]); }
    }
    out.metres = Math.round(out.metres); M.stop(); return out;
}"""


def walk(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(WALK, list(parts(a)))
    ctx.close()
    return r['passages'] > 5 and not r['bad'] and not errors, dict(part=a.part, **{**r, 'bad': [len(r['bad']), *r['bad'][:12]]}, errors=errors[:3])


# From the streets round each mouth a car is steered at it and on into the passage, at 7 and 14 m/s.
KEEPOUT = """async ([part, parts]) => {
    const {world2: w, INPUT} = __VH, city = (await import('/js/world2/oldtown/plan.js')).planCity(), L = await import('/js/world2/oldtown/land.js'), b = H.b, out = {passages: 0, mouths: 0, runs: 0, awayFromStreets: 0, inside: []};
    const roads = L.STREETS.flatMap(s => s.line.flatMap((p, i) => [-0.45, 0, 0.45].map(k => [p[0] + s.n[i][0] * s.h * k, p[1] + s.n[i][1] * s.h * k])));
    // Nothing but posts in the way of a car from p to q?
    const open = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let s = 0; s <= l; s += 1.2) { const x = p[0] + (q[0] - p[0]) * s / l, z = p[1] + (q[1] - p[1]) * s / l; if (C.solid(x, C.floor(x, z) + 1, z, -0.9) || !C.free(x, z, 1, C.floor(x, z), 'bollard')) return false; } return true; };
    for (const [n, q] of city.passages.entries()) {
        if (n % parts !== part) continue; out.passages++;
        for (const [a, e] of [[q.a, q.b], [q.b, q.a]]) {
            const l = Math.hypot(e[0] - a[0], e[1] - a[1]), u = [(e[0] - a[0]) / l, (e[1] - a[1]) / l], from = roads.map(p => { const d = Math.hypot(a[0] - p[0], a[1] - p[1]); return [d > 5 && d < 32 ? ((a[0] - p[0]) * u[0] + (a[1] - p[1]) * u[1]) / d - d * 0.008 : -9, p]; }).filter(r => r[0] > 0.15).sort((x, y) => y[0] - x[0]).slice(0, 25).map(r => r[1]).filter(p => open(p, a)).slice(0, 2);
            if (!from.length) { out.awayFromStreets++; continue; } out.mouths++;
            for (const p of from) for (const v of [7, 14]) {
                M.car(p[0], p[1], Math.atan2(a[0] - p[0], a[1] - p[1]), v); out.runs++; let past = false;
                for (let i = 0; i < 210; i++) {
                    INPUT.forward = b.velocity.length() < v; const s = (b.position.x - a[0]) * u[0] + (b.position.z - a[1]) * u[1], o = Math.abs(-(b.position.x - a[0]) * u[1] + (b.position.z - a[1]) * u[0]); if (s > -1) past = true;
                    const t = past ? [a[0] + u[0] * (s + 6), a[1] + u[1] * (s + 6)] : a, yaw = Math.atan2(t[0] - b.position.x, t[1] - b.position.z), k = Math.hypot(b.velocity.x, b.velocity.z); b.quaternion.setFromEuler(0, yaw, 0); b.angularVelocity.setZero(); if (k > 2) { b.velocity.x = Math.sin(yaw) * k; b.velocity.z = Math.cos(yaw) * k; } H.step();
                    if (s > Math.min(l / 2, 7) && s < l - 2 && o < q.w / 2 && b.position.y < C.floor(b.position.x, b.position.z) + 1.6) { out.inside.push([q.id, v, C.r(s), ...p.map(C.r)]); break; }
                }
            }
        }
        if (n % 6 === 0) await C.wait(0);
    }
    M.stop(); return out;
}"""


def keepout(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(KEEPOUT, list(parts(a)))
    ctx.close()
    return r['runs'] > 20 and not r['inside'] and not errors, dict(part=a.part, **{**r, 'inside': [len(r['inside']), *r['inside'][:12]]}, errors=errors[:3])


WALLS = """async ([part, parts]) => {
    const {world2: w, PLAYER, INPUT} = __VH, P = PLAYER.body.position, b = H.b.position, out = {houses: 0, foot: 0, car: 0, entered: [], roofs: 0, fell: [], specials: 0, basins: 0, basin: []};
    const plan = (await import('/js/world2/oldtown/plan.js')).planCity();
    const push = (id, tx, tz, nx, nz, only = false) => {
        const yaw = Math.atan2(-nx, -nz);
        for (const o of [2.2, 3.5, 5]) if (C.free(tx + nx * o, tz + nz * o, 0.45) && !C.solid(tx + nx * o, C.floor(tx + nx * o, tz + nz * o) + 1, tz + nz * o)) { M.foot(tx + nx * o, tz + nz * o, yaw + 0.25); out.foot++; for (let i = 0; i < 90; i++) { H.step(); if (C.solid(P.x, P.y - 0.4, P.z, 0.12)) { out.entered.push([id, 'foot', C.r(P.x), C.r(P.z)]); break; } } break; }
        for (const v of [15, 25]) { const turn = v === 15 ? 0.7 : -0.7, h = [Math.sin(yaw + turn), Math.cos(yaw + turn)]; for (const d of [9, 6]) { const sx = tx - h[0] * d, sz = tz - h[1] * d; if (!C.free(sx, sz, 2.3) || C.solid(sx, C.floor(sx, sz) + 1, sz) || w.waterAt(sx, sz)) continue; M.car(sx, sz, yaw + turn, v); out.car++; for (let i = 0; i < 70; i++) { INPUT.forward = true; H.step(); if (C.solid(b.x, b.y, b.z, 0.15)) { out.entered.push([id, v, C.r(b.x), C.r(b.z)]); break; } } break; } }
    };
    let n = 0; for (const h of plan.houses) {
        if (h.level || !h.F.length || n++ % (parts * 6) !== part) continue; out.houses++;
        const i = h.front, a = h.P[i], e = h.P[(i + 1) % h.P.length], l = Math.hypot(e[0] - a[0], e[1] - a[1]), nx = (e[1] - a[1]) / l, nz = -(e[0] - a[0]) / l, d = h.kind === 'arcade' ? 3.4 : 0;
        push(h.id, (a[0] + e[0]) / 2 - nx * d, (a[1] + e[1]) / 2 - nz * d, nx, nz);
        await C.wait(0);
    }
    for (const [k, o] of plan.special.entries()) { if (k % parts !== part || ['hall', 'gate', 'bandstand'].includes(o.kind)) continue; out.specials++; for (let q = 0; q < 4; q++) { const a = o.ry + q * Math.PI / 2, r = q % 2 ? o.hx : o.hz; push(o.id, o.x + Math.sin(a) * r, o.z + Math.cos(a) * r, Math.sin(a), Math.cos(a)); } }
    // A person wades in a basin and stays on its floor, a car does not get in.
    for (const [k, f] of plan.water.entries()) { if (k % parts !== part) continue; out.basins++; for (let q = 0; q < 4; q++) { const a = q * 1.57 + 0.4, r = f.r + 1.6, x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r; if (!C.free(x, z, 0.45)) continue; M.foot(x, z, Math.atan2(f.x - x, f.z - z)); for (let i = 0; i < 100; i++) { H.step(); if (P.y - 1.22 < f.y - 0.5) { out.basin.push([f.id, 'sunk', C.r(P.y - 1.22 - f.y)]); break; } } const sx = f.x + Math.cos(a) * (r + 6), sz = f.z + Math.sin(a) * (r + 6); if (!C.free(sx, sz, 2.3)) continue; M.car(sx, sz, Math.atan2(f.x - sx, f.z - sz), 12); out.car++; for (let i = 0; i < 80; i++) { INPUT.forward = true; H.step(); if (Math.hypot(b.x - f.x, b.z - f.z) < f.r * 0.5 && b.y < f.y + 1.2) { out.basin.push([f.id, 'car']); break; } } } }
    M.stop(); return out;
}"""


def walls(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(WALLS, list(parts(a)))
    ctx.close()
    ok = r['foot'] >= 40 and r['car'] >= 25 and not r['entered'] and not r['basin'] and not errors
    return ok, dict(part=a.part, **{**r, 'entered': [len(r['entered']), *r['entered'][:10]]}, errors=errors[:3])


# ---- frames
LOOP = """async ([kind, dtMs, part, parts]) => {
    const {world2: w, STATE, CAM, PLAYER, renderer, camera} = __VH, gl = renderer.getContext(), L = await import('/js/world2/oldtown/land.js'), R = await import('/js/world2/river/plan.js'), city = (await import('/js/world2/oldtown/plan.js')).planCity(), get = id => L.STREETS.find(s => s.id === id).line.map(p => [p[0], p[1]]), rev = P => P.slice().reverse();
    const bank = (side, back, from, to) => { const P = []; for (let x = from; from < to ? x <= to : x >= to; x += from < to ? 14 : -14) { const f = R.frame(side, x); P.push([f.x - f.nx * back, f.z - f.nz * back]); } return P; };
    // Long ways in pieces of about 300 m, so that parts take the same time.
    const cut = P => { const out = [[P[0]]]; let l = 0; for (let i = 1; i < P.length; i++) { l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); out.at(-1).push(P[i]); if (l > 300 && i < P.length - 3) { out.push([P[i]]); l = 0; } } return out; };
    const legs = kind === 'car' ? [bank('S', 6.8, -500, 360), bank('N', 6.8, 360, -500), rev(get('quay')), get('axis-n'), get('axis-s'), get('east-blvd'), get('park-ring'), get('west-blvd'), get('lane-2'), get('lane-5')].flatMap(cut)
        : kind === 'foot' ? city.passages.filter((q, i) => q.length > 26 && i % 9 === 0).map(q => [q.a, q.b]).concat([Array.from({length: 40}, (_, k) => { const a = k / 39 * Math.PI, s = L.SQ.river; return [s.x + 63 * Math.cos(a), s.z + 63 * Math.sin(a)]; })])
        : [[[-560, 480], [-300, 640], [-92, 560], [200, 640], [420, 800], [182, 985], [-92, 1100], [-420, 900], [-400, 560], [100, 420]]];
    const v = {car: 13, foot: 6, air: 45}[kind], out = {kind, metres: 0, frames: 0, nonFinite: 0, black: 0, worstBlack: 0, glErrors: 0, cameraInside: 0, flashes: 0, passed: 0, worstFlash: 0, sample: []}, mean = () => { let sum = 0; for (let j = 0; j < S.px.length; j += 16) sum += S.px[j] + S.px[j + 1] + S.px[j + 2]; return sum / (S.px.length / 16) / 765; };
    let t = 0;
    for (const [n, PATH] of legs.entries()) {
        if (kind !== 'air' && n % parts !== part) continue;
        const S0 = [0]; for (let i = 1; i < PATH.length; i++) S0.push(S0[i - 1] + Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]));
        const at = u => { let i = 1; while (i < S0.length - 1 && S0[i] < u) i++; const a = PATH[i - 1], b = PATH[i], l = S0[i] - S0[i - 1] || 1, t = Math.min(1, (u - S0[i - 1]) / l); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])]; };
        const u0 = kind === 'air' ? S0.at(-1) * part / parts : 0, u1 = kind === 'air' ? S0.at(-1) * (part + 1) / parts : S0.at(-1), light = [], pose = [];
        const [sx, sz, sy] = at(u0); await C.enter(sx, sz); if (kind !== 'air') { kind === 'car' ? M.car(sx, sz, sy, v) : M.foot(sx, sz, sy); M.stop(); } CAM.initialized = false; out.metres += Math.round(u1 - u0);
        for (let u = u0, k = 0; u < u1; u += v * dtMs / 1000, k++, t += dtMs / 1000) {
            const [x, z, yaw] = at(u), y = C.floor(x, z, 6); C.hour(n % 2 ? 21.5 : 15 + 7 * (u - u0) / (u1 - u0));
            if (kind === 'car') { const b = H.b; b.position.set(x, y + 0.8, z); b.quaternion.setFromEuler(0, yaw, 0); b.velocity.set(v * Math.sin(yaw), 0, v * Math.cos(yaw)); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true; }
            else { PLAYER.body.position.set(x, kind === 'air' ? 60 : y + 1.4, z); PLAYER.body.velocity.setZero(); PLAYER.heading = yaw; PLAYER.body.aabbNeedsUpdate = true; }
            CAM.yaw = yaw + 0.8 * Math.sin(t * 0.7); CAM.lastInput = STATE.time; S.bad = 0;
            if (kind === 'air') { w.update(x, z, dtMs / 1000); const h = 75 + 30 * Math.sin(t * 0.4); camera.position.set(x, h, z); camera.lookAt(-60, 10, 830); camera.updateMatrixWorld(true); S.draw(); } else S.tick(dtMs);
            const black = S.black(); light.push(mean()); pose.push([camera.position.clone(), camera.quaternion.clone()]);
            out.frames++; out.worstBlack = Math.max(out.worstBlack, +black.toFixed(3)); if (gl.getError()) out.glErrors++; if (S.bad) out.nonFinite++; if (black >= 0.25) out.black++;
            const p = camera.position, inside = kind !== 'air' && C.solid(p.x, p.y, p.z, 0.05); if (inside) out.cameraInside++;
            if ((S.bad || black >= 0.25 || inside) && out.sample.length < 6) out.sample.push([n, Math.round(u), +black.toFixed(3), S.bad, inside ? [p.x, p.y, p.z].map(C.r) : 0]);
            // A frame that differs from both of its neighbours is a flash, unless the same place drawn again looks the same:
            // then something stands close to the lens there (a lantern of a passage, a tree).
            const i = k - 1, d = i > 0 ? [light[i] - light[i - 1], light[i] - light[i + 1]] : [0, 0], f = d[0] * d[1] > 0 ? Math.min(Math.abs(d[0]), Math.abs(d[1])) : 0;
            if (f > 0.1) { const keep = pose[k]; camera.position.copy(pose[i][0]); camera.quaternion.copy(pose[i][1]); camera.updateMatrixWorld(true); S.draw(); S.black(); if (Math.abs(mean() - light[i]) < 0.04) out.passed++; else { out.flashes++; out.sample.push(['flash', n, i, +f.toFixed(3)]); } camera.position.copy(keep[0]); camera.quaternion.copy(keep[1]); camera.updateMatrixWorld(true); }
            out.worstFlash = Math.max(out.worstFlash, +f.toFixed(3));
            if (k % 8 === 0) await C.wait(0);
        }
    }
    M.stop(); return out;
}"""


# The still views step aside until no parasol is within 2 m: cloth nearer than the near plane is cut there, and the cut moves
# with the near plane as surfaces do that fight for one depth.
CLEAR = """async v => {
    const P = (await import('/js/world2/oldtown/plan.js')).planCity().props, near = (x, z) => [...P.bistro, ...P.square].some(e => Math.hypot(e[0] - x, e[1] - z) < 2);
    return v.map(C.abs).map(([x, y, z]) => { let k = 0; while (near(x + 0.5 * k, z) && k < 40) k = k > 0 ? -k : 1 - k; return [x + 0.5 * k, y, z]; });
}"""


def frames(a, profile):
    """--kind stills,car,foot,air. Every kind is cut into the same number of parts."""
    part, n = parts(a)
    ctx, page, errors, _ = session(a, profile, viewport=(400, 185))
    page.evaluate(MOVE)
    r = {}
    for kind in a.kind.split(','):
        if kind == 'stills':
            pts = page.evaluate(CLEAR, SOUTH + ACROSS)
            r[kind] = page.evaluate(bc.STILLS, [pts, part, n])
        else:
            r[kind] = page.evaluate(LOOP, [kind, dict(car=160, foot=200, air=160)[kind], part, n])
    ctx.close()
    ok = not errors and not any(q.get(k) for q in r.values() for k in ('nonFinite', 'black', 'glErrors', 'flashes', 'flips', 'changed', 'cameraInside'))
    return ok, dict(part=a.part, **r, errors=errors[:3])


# ---- budget: what both cities and the river add to a view.
BUDGET = """async ([views, hours]) => {
    const {world2: w} = __VH, rows = [];
    for (const v of views.map(C.abs)) { await C.view(v); for (const h of hours) {
        C.hour(h); C.set(v); w.update(v[0], v[2], 0); C.set(v); C.count(); const G = [w.old.group, w.cbd.group].filter(Boolean), was = G.map(g => g.visible), all = C.count(); w.old.group.visible = false; const one = C.count(); G.forEach(g => { g.visible = false; }); const off = C.count(); G.forEach((g, i) => { g.visible = was[i]; });
        rows.push({view: [v[0], +v[1].toFixed(1), v[2]], hour: h, calls: all[0] - off[0], triangles: all[1] - off[1], old: [all[0] - one[0], all[1] - one[1]]});
    } }
    const layers = new Set(); let size = 0, area = 0;
    for (const g of [w.old.group, w.cbd.group]) g?.traverse(o => { for (const u of Object.values(o.material?.uniforms || {})) if (u.value?.isDataArrayTexture) { if (!layers.has(u.value)) area += u.value.image.depth / 16; layers.add(u.value); size = Math.max(size, u.value.image.width * 4); } });
    return {rows, atlases: area, atlas: size, overflow: w.old.stats.overflow, full: w.old.stats.full, dropped: w.old.stats.dropped, planMs: w.old.stats.planMs, worker: w.old.stats.worker, sectors: w.old.stats.sectors};
}"""


# Texture arrays: 3.25 atlases instead of the 3 of the task, decided by the owner on 2026-12-24: T-036 added two layers with
# the rooms of the shops to downtown's array (32 + 2) and to the old town's (16 + 2).
def budget(a, profile):
    low, part, n = profile == 'PHONE_LOW', *parts(a)
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390))
    r = page.evaluate(BUDGET, [(SOUTH + ACROSS)[part::n], [16, 21.5]])
    ctx.close()
    worst = dict(calls=max(v['calls'] for v in r['rows']), triangles=max(v['triangles'] for v in r['rows']))
    ok = worst['calls'] <= 90 and worst['triangles'] <= (260000 if low else 550000) and not r['overflow'] and not r['dropped'] and r['atlases'] <= 3.25 and r['atlas'] <= (512 if low else 1024) and not errors
    top = sorted(r['rows'], key=lambda v: -v['triangles'])[:3] + sorted(r['rows'], key=lambda v: -v['calls'])[:3]
    return ok, dict(part=a.part, worst=worst, views=len(r['rows']) // 2, top=top, atlas=[r['atlases'], r['atlas']], overflow=[r['overflow'], r.get('full')], dropped=r['dropped'], planMs=round(r['planMs']), worker=r['worker'], errors=errors[:3])


# ---- memory
TRIP = """async (stops) => {
    const {world2: w, PLAYER, camera, physicsWorld, renderer} = __VH, p = PLAYER.body.position, out = [], old = () => !w.old || w.old.settled, cbd = () => !w.cbd || w.cbd.settled || w.cbd.state === 'idle';
    for (const [name, x, z, y] of stops) {
        p.set(x, Math.max(w.deckHeightAt(x, z) ?? -9, w.heightAt(x, z)) + 1.22, z); camera.position.set(x, y, z); if (name === 'far') w.prime(x, z); let n = 0;
        const done = () => name === 'far' ? (!w.old || w.old.state === 'idle') && (!w.cbd || w.cbd.state === 'idle') : old() && cbd() && (w.old || w.cbd ? true : n > 130);
        while (n++ < 25 || !done()) { if (n > 6000) throw Error('timeout ' + name + ' ' + w.old?.state + ' ' + w.cbd?.state); w.update(p.x, p.z, 1 / 60); if (n % 5 === 0) S.draw(); await new Promise(r => setTimeout(r, 1)); }
        const m = renderer.info.memory; out.push({name, bodies: physicsWorld.bodies.length, geometries: m.geometries, textures: m.textures, old: w.old?.state});
    }
    return out;
}"""
FAR, TOWN = ['far', 1800, -900, 60], ['old', -75, 625, 9]


def kept(cdp):
    """(objects and buffers, compiled code) of a heap snapshot in bytes. The page's functions go on being optimised for many
    visits and the browser keeps a list of its long tasks: both grow with time, not with what the town left behind."""
    chunks, take = [], lambda e: chunks.append(e['chunk'])
    cdp.on('HeapProfiler.addHeapSnapshotChunk', take)
    cdp.send('HeapProfiler.collectGarbage')
    cdp.send('HeapProfiler.takeHeapSnapshot', {'reportProgress': False})
    cdp.remove_listener('HeapProfiler.addHeapSnapshotChunk', take)
    snap = json.loads(''.join(chunks))
    fields, kinds = snap['snapshot']['meta']['node_fields'], snap['snapshot']['meta']['node_types'][0]
    nodes, names, n = snap['nodes'], snap['strings'], len(fields)
    kind, name, size = (fields.index(k) for k in ('type', 'name', 'self_size'))
    browser = {i for i, q in enumerate(names) if re.search(r'Performance|TimingInfo|TaskAttribution', q[:120])}
    out = [0, 0]
    for i in range(0, len(nodes), n):
        if nodes[i + name] not in browser or kinds[nodes[i + kind]] == 'string':
            out[kinds[nodes[i + kind]] == 'code'] += nodes[i + size]
    return out


def memory(a, profile):
    ctx, page, errors, cdp = session(a, profile, viewport=(320, 148), help=False)
    page.evaluate("if (!__VH.world2.old) throw Error('no old town')")
    for _ in range(3):
        page.evaluate(TRIP, [TOWN, FAR])
    pick = lambda r: {k: r[-1][k] for k in ('bodies', 'geometries', 'textures')}
    before, h0, rows, there = pick(page.evaluate(TRIP, [FAR])), bc.settled(page, cdp), [], []
    first = kept(cdp)
    inside = None
    for k in range(a.cycles):
        inside = page.evaluate(TRIP, [TOWN])
        if k < 4:
            there.append((bc.settled(page, cdp) - h0) / MIB)
        rows.append((pick(page.evaluate(TRIP, [FAR])), round((bc.settled(page, cdp) - h0) / MIB, 3)))
    last = kept(cdp)
    # What stays all the time with the flag (plans, floors): against the page without it.
    ctx0, page0, _, cdp0 = session(a, profile, '?world=2', viewport=(320, 148), help=False)
    page0.evaluate(TRIP, [FAR])
    always = (h0 - bc.settled(page0, cdp0)) / MIB
    ctx0.close()
    ctx.close()
    total, after = always + median(there), (last[0] - first[0]) / MIB
    ok = all(r[0] == before for r in rows) and total <= 45 and after <= 0.25 and inside[0]['geometries'] > before['geometries'] + 10 and inside[0]['bodies'] > before['bodies'] and not errors
    return ok, dict(cycles=len(rows), bothCitiesMiB=round(total, 2), alwaysMiB=round(always, 2), whileThereMiB=[round(x, 2) for x in there], afterMiB=round(after, 3), compiledCodeMiB=round((last[1] - first[1]) / MIB, 3), withCompiledCode=[r[1] for r in rows], before=before, inside=pick(inside), last=rows[-1][0], errors=errors[:3])


# ---- build: seven arrivals from 1.6 km away. A frame is known by what the town consists of after it and by its place among
# the frames with the same town, so the same work is compared over the arrivals; `matched` is the share of frames seen in 4 of 7.
APPEAR = """async () => {
    const {world2: w, renderer, PLAYER, camera} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), P = PLAYER.body.position, out = [], median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
    const see = () => { camera.position.set(P.x, 40, P.z + 10); camera.lookAt(-92, 20, 700); camera.updateMatrixWorld(true); };
    const frame = () => { const a = performance.now(); w.update(P.x, P.z, 1 / 60); see(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; };
    const what = () => { let n = 0, on = 0; for (const o of w.old.group?.children || []) { n++; if (o.visible) on++; } return [w.old.state, w.old.stats.ready, n, on, w.old.kit?.queue.length].join(); };
    const far7 = [], near7 = [], still = [];
    const book = (all, rows, m) => { const seen = {}, o = {}; for (const [ms, key] of rows) { const n = seen[key] = (seen[key] || 0) + 1; o[key + '#' + n] = ms - m; } all.push(o); };
    const worst = all => { const by = {}; let n = 0, hit = 0, top = -Infinity; for (const o of all) for (const k in o) { (by[k] ||= []).push(o[k]); n++; } for (const k in by) if (by[k].length >= 4) { hit += by[k].length; top = Math.max(top, median(by[k])); } return [C.r(top), C.r(hit / n)]; };
    S.scan = false;
    for (let k = 0; k < 7; k++) {
        await C.leave(); P.set(-92, 45, 2520); w.prime(-92, 2520); see(); for (let i = 0; i < 6; i++) frame();
        P.set(-92, 45, 2170); w.old.stats.maxSliceMs = 0; const ms = []; for (let i = 0; i < 6000 && !w.old.stats.ready; i++) { const t = frame(); ms.push([t, what()]); await C.wait(1); }
        const far = []; for (let i = 0; i < 9; i++) far.push(frame());
        P.set(-92, 12, 760); const come = []; w.update(P.x, P.z, 1 / 60); for (let i = 0; i < 6000 && (i < 3 || !w.old.settled); i++) { const t = frame(); come.push([t, what()]); await C.wait(1); }
        const there = []; for (let i = 0; i < 9; i++) there.push(frame());
        const a = median(far), b = median(there), max = rows => Math.max(...rows.map(q => q[0])); book(far7, ms, a); book(near7, come, b); still.push(...far.map(t => t - a), ...there.map(t => t - b));
        out.push({frames: ms.length, nearFrames: come.length, hitch: C.r(max(ms) - a), nearHitch: C.r(max(come) - b), slice: C.r(w.old.stats.maxSliceMs), step: w.old.stats.maxStep, ready: w.old.stats.ready});
    }
    S.scan = true;
    const f = worst(far7), c = worst(near7); still.sort((p, q) => p - q);
    return {rounds: out, firstHitchMs: out[0].hitch, hitchMs: f[0], nearHitchMs: c[0], matched: [f[1], c[1]], idleMs: C.r(still[Math.floor(still.length * 39 / 40)]), raw: [median(out.map(r => r.hitch)), median(out.map(r => r.nearHitch))], maxSliceMs: median(out.map(r => r.slice)), fillMs: C.r(w.old.stats.maxFillMs), planMs: Math.round(w.old.stats.planMs), worker: w.old.stats.worker};
}"""


# The longest slice of an arrival (far town, then a jump into its middle), eleven arrivals, nothing drawn meanwhile: the
# software renderer takes all cores, and a pause of the machine is not a slice (as in cbd_river_check.py).
SLICES = """async rounds => {
    const {world2: w, PLAYER, camera} = __VH, P = PLAYER.body.position, s = w.old.stats, out = [];
    S.scan = false;
    for (let k = 0; k < rounds; k++) {
        P.set(1800, w.heightAt(1800, -900) + 1.22, -900); w.prime(1800, -900); P.set(-92, 45, 2170); camera.position.set(-92, 40, 2180); camera.lookAt(-92, 20, 700); camera.updateMatrixWorld(true); s.maxSliceMs = 0;
        for (let n = 0; n < 4000 && !s.ready; n++) { w.update(P.x, P.z, 1 / 60); await C.wait(2); }
        P.set(-92, 12, 760); camera.position.set(-92, 14, 770); camera.updateMatrixWorld(true);
        for (let n = 0; n < 4000 && (n < 3 || !w.old.settled); n++) { w.update(P.x, P.z, 1 / 60); await C.wait(2); }
        out.push([C.r(s.maxSliceMs), s.maxStep, s.ready && w.old.settled]);
    }
    S.scan = true; return out.sort((p, q) => p[0] - q[0]);
}"""


def build(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390))
    r = page.evaluate(APPEAR)
    r['slicesWhileDrawing'] = r.pop('maxSliceMs')
    slices = page.evaluate(SLICES, 11)
    r['sliceMs'] = slices[5][0]
    ctx.close()
    ok = r['sliceMs'] <= 4 and all(x[2] for x in slices) and r['hitchMs'] <= 100 and r['nearHitchMs'] <= 100 and min(r['matched']) >= 0.6 and all(q['ready'] for q in r['rounds']) and not errors
    return ok, dict(**r, slices=[x[:2] for x in slices], errors=errors[:3])


def load(a, profile):
    """Planning on the main thread while the page loads: terrain and downtown's plan (the old town plans in the worker) against BASE."""
    errors, there = [], True
    plans = {'head': [], 'main': []}
    for side in ('main', 'head') * 3:
        ctx, page, e, _ = session(a, profile, help=False, baseline=side == 'main' or a.baseline)
        plans[side].append(page.evaluate('__VH.world2.cbd.stats.planMs + __VH.world2.bakeMs'))
        if side == 'head':
            there &= page.evaluate('!!__VH.world2.old')
        errors += e
        ctx.close()
    ratio = median(plans['head']) / median(plans['main'])
    return ratio <= 1.6 and there and not errors, dict(oldTown=there, ratio=round(ratio, 2), **{k: [round(x) for x in v] for k, v in plans.items()}, errors=errors[:3])


COST = """async ([views, n]) => { const {renderer} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), out = []; S.scan = false; for (const v of views.map(C.abs)) { const ms = []; await C.view(v); S.draw(); S.draw();
    for (let i = 0; i < n; i++) { const t = performance.now(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); } out.push(ms.sort((a, b) => a - b)[n >> 1]); } return out; }"""


def cost(a, profile):
    pages = {}
    for side in ('demo', 'old'):
        ctx, page, errors, _ = cc.session(a, profile, viewport=(844, 390), baseline=True, old=cc.OLD) if side == 'demo' else session(a, profile, viewport=(844, 390))
        page.evaluate('C.enter(-60, -45)' if side == 'demo' else 'C.enter()')
        page.evaluate('C.hour(17.6)')
        pages[side] = (ctx, page, errors)
    part, n = parts(a)
    views, rows = (SOUTH + ACROSS)[part::n], {'demo': [], 'old': []}
    for _ in range(a.rounds):
        rows['demo'].append(pages['demo'][1].evaluate(cc.COST, [cc.VIEWS, 5]))
        rows['old'].append(pages['old'][1].evaluate(COST, [views, 5]))
    med = {k: [round(sorted(r[i] for r in v)[len(v) // 2], 1) for i in range(len(v[0]))] for k, v in rows.items()}
    errors = [e for p in pages.values() for e in p[2]]
    for p in pages.values():
        p[0].close()
    ratio = max(med['old']) / max(med['demo'])
    return ratio <= 2 and not errors, dict(part=a.part, ratio=round(ratio, 3), worstDemo=max(med['demo']), worst=max(med['old']), at=views[med['old'].index(max(med['old']))][:3], old=med['old'], errors=errors[:3])


GATES = dict(plan=plan, off=off, both=both, drive=drive, walk=walk, keepout=keepout, walls=walls, frames=frames, budget=budget, memory=memory, build=build, load=load, cost=cost)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(GATES))
    p.add_argument('--part', default='0/1')
    p.add_argument('--kind', default='stills,car,foot,air')
    p.add_argument('--rounds', type=int, default=3)
    p.add_argument('--cycles', type=int, default=10)
    p.add_argument('--baseline', action='store_true')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url, ok = f'http://127.0.0.1:{server.server_port}/index.html', True
    with sync_playwright() as pw:
        a.browser = tc.launch(pw)
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                try:
                    good, detail = GATES[name](a, profile)
                except Exception as e:   # a gate that cannot run has failed
                    good, detail = False, dict(error=str(e).split('\n')[0][:300])
                ok &= tc.gate(name.upper(), bool(good), dict(profile=profile, **detail))
        a.browser.close()
    server.shutdown()
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
