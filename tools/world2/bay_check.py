"""T-035-1 browser gates of the ?bay=1 bay city and of the moving water of both cities. The plan itself is
checked in bay_check.mjs (Node). Run at the repository root, Playwright 1.55.0.

B1  flag off: files, terrain, water, floors, minimap, towns, draw calls and heap as BASE (main).
B3  every street and listed road driven both ways, over both canal crossings and the bridges; walls, quays,
    rails and basins stop a player and a car; stairs, ramps and swimmers' steps lead up.
B4  no black, non-finite or flickering frame: fixed views day to night, a walk and a drive.
B5  budgets: draw calls, triangles, atlases, heap, build slices, hitch, planning. `cost`: frame time against
    the cbd demo block (as cbd_check.py) and with the water hidden.
B6  ten leave/return cycles give back every body, geometry and texture, heap within 0.25 MiB.
B7  the two small towns are not there with the flag, and are as on main without it.
B8  ?cbd=1&bay=1: travel both ways, never both cities in full detail.
B9  every tower: mean daylight luminance at least 12 %.
B10 every fountain, pool and jet of both cities moves in 0.2 s and stands still with the clock stopped.
Usage: python3 tools/world2/bay_check.py [--only b3,b5] [--part 0/2] [--baseline] [PROFILE ...]
--baseline serves the js/world2 of BASE: B10 of the first city and every gate of the bay city must fail there.
"""
import argparse
import http.server
import json
import subprocess
import sys
from statistics import median
import threading

from playwright.sync_api import sync_playwright
import cbd_check as cc
import town_check as tc
import town_black_check as tb
from expand_check import heap
from hw2_check import Quiet

BASE = '0849b8d82063ef92d080e475a5a24511b93b9458'
MIB, FLAG = 2 ** 20, '?world=2&bay=1'
LISTED = ['Airport2–I14', 'F8–I18', 'I15–I17', 'I14–I18', 'I14–I17', 'Airport Town–I14', 'Cargo Park–I18', 'Vice Speedway–I18', 'Southgate–I17', 'C19–C20', 'C20–C21', 'C21–C22']


def old_files():
    """{path: BASE} for every js/world2 file of main that this branch changes."""
    out = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=M', BASE, '--', 'js/world2'], capture_output=True, text=True, check=True).stdout.split()
    return {f: BASE for f in out}


# x, y, z -> look at. Lake, plaza, ring walk, canal, corniche, streets, from the bay, from the airport, aerial.
VIEWS = [[1015, 7, 2092, 880, 60, 2010], [905, 11, 1993, 905, 7, 2060], [846, 11.2, 2050, 960, 12, 2040], [1062, 6.6, 2075, 960, 30, 2010], [822, 6.6, 1922, 795, 20, 1905], [830, 7, 2095, 760, 20, 2050],
         [884, 7, 1985, 884, 60, 1908], [845, 9, 2132, 1100, 14, 2168], [1090, 10, 2160, 860, 8, 2130], [930, 2.6, 2160, 1100, 10, 2170], [700, 2.6, 2120, 900, 10, 2150], [800, 7.5, 2232, 1010, 22, 2170],
         [1010, 6.6, 2262, 760, 30, 2160], [905, 7, 2215, 905, 40, 2100], [699, 6.6, 2060, 712, 16, 1985], [1150, 6.6, 2098, 1260, 20, 2130], [1250, 6.6, 2150, 1080, 40, 2060], [640, 6.6, 2130, 760, 40, 2060],
         [1030, 6.6, 1876, 960, 60, 1960], [740, 6.6, 1880, 900, 60, 2000], [840, 26, 2420, 930, 90, 2080], [600, 12, 2380, 860, 80, 2080], [1250, 14, 2400, 960, 80, 2080], [905, 5, 2330, 905, 60, 2060],
         [1050, 60, 1600, 960, 90, 2000], [930, 120, 1640, 930, 70, 2100], [700, 30, 1560, 880, 90, 2000], [905, 330, 2520, 905, 60, 2060], [905, 260, 2040, 905, 0, 2140], [1180, 150, 2230, 900, 30, 2060],
         [640, 170, 2220, 860, 30, 2060], [560, 60, 2000, 900, 50, 2060], [1290, 60, 2060, 900, 50, 2060], [980, 40, 2140, 860, 10, 2040], [905, 6.6, 2116, 905, 40, 1950], [1052, 6.6, 2046, 905, 30, 2040]]

HELP = """(() => {
    const {world2: w, camera, PLAYER, renderer, STATE, skyAtHour, applySkyParams} = __VH, C = window.C = {};
    if (!w.bay) throw Error('no bay city (world2.bay is ' + w.bay + ')');
    const bay = w.bay;
    C.hour = h => { STATE.timeOfDay = h; applySkyParams(skyAtHour(h)); };
    C.wait = ms => new Promise(r => setTimeout(r, ms));
    C.set = v => { PLAYER.body.position.set(v[0], v[1] - 1.55, v[2]); PLAYER.group.visible = false; camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); };
    C.settled = () => bay.settled;
    C.until = async (test, what = 'the bay city') => { for (let i = 0; i < 6000 && !test(); i++) { const p = PLAYER.body.position; w.update(p.x, p.z, 1 / 60); S.draw(); await C.wait(1); } if (!test()) throw Error('timeout: ' + what + ' ' + bay.state + ' ' + JSON.stringify(bay.stats)); };
    // The near level comes from another thread: wait for it.
    C.view = async v => { C.set(v); w.update(v[0], v[2], 1 / 60); C.set(v); S.draw(); await C.until(() => { C.set(v); return bay.settled; }); C.set(v); w.update(v[0], v[2], 0); C.set(v); };
    C.count = () => { const i = renderer.info; i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; };
    C.leave = async () => { const p = PLAYER.body.position; p.set(1800, w.heightAt(1800, -900) + 1.22, -900); camera.position.set(1800, 60, -900); w.prime(1800, -900); await C.until(() => bay.state === 'idle', 'leaving'); S.draw(); };
    C.enter = async (x = 1052, z = 2046) => { const p = PLAYER.body.position; p.set(x, 6, z); camera.position.set(x, 9, z); w.update(x, z, 1 / 60); await C.until(C.settled, 'entering'); S.draw(); };
    // Inside a building (its podium, or the shaft above it moved in by m)?
    const within = (P, x, z, m) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; if (!c || !m) return c; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / l < m) return false; } return true; };
    C.solid = (x, y, z, m = 0) => { const p = bay.plan; if (!p) return null; return [...p.buildings, ...p.low].find(b => y < 4.76 + (b.podiumH || b.h) && within(b.podium, x, z, m)); };
    C.free = (x, z, r) => !bay.spots.some(g => { if (Math.hypot(g.x - x, g.z - z) > g.r + r) return false; const a = g.items; for (let i = 0; i < a.length; i += 7) { if (a[i + 1] + a[i + 4] < 4.7) continue; const dx = x - a[i], dz = z - a[i + 2], c = Math.cos(a[i + 6]), s = Math.sin(a[i + 6]); if (Math.abs(dx * c - dz * s) < a[i + 3] + r && Math.abs(dx * s + dz * c) < a[i + 5] + r) return true; } return false; });
    C.floor = (x, z, y) => w.deckHeightAt(x, z, y) ?? w.heightAt(x, z);
})()"""


# A software renderer is so slow that the game steps its quality down by itself, sometimes before the test begins:
# back to the preset of the profile, with the same button as a player, who then keeps it.
PRESET = """name => { const {STATE} = __VH; for (let k = 0; k < 4 && STATE.quality !== name; k++) document.getElementById('pill-quality').click(); STATE.qualityManual = true; return STATE.quality; }"""


def preset(page, profile):
    got = page.evaluate(PRESET, profile.split('_')[1])
    assert got == profile.split('_')[1], got


def session(a, profile, query=FLAG, viewport=(480, 222), help=True, baseline=None):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query, viewport=viewport, serve=old_files() if (a.baseline if baseline is None else baseline) else None)
    preset(page, profile)
    page.evaluate(tb.SETUP)
    if help:
        page.evaluate(HELP)
    return ctx, page, errors, cdp


# ---- B1: one page of this branch without the flag against one of main.
STATE = """async () => {
    const {world2: w, camera, renderer} = __VH, h = a => { let v = 2166136261; for (const b of a) { v ^= b; v = Math.imul(v, 16777619); } return (v >>> 0).toString(16); }, out = {}, F = new Float32Array(26000);
    const grid = (f, box, step) => { let n = 0; F.fill(0); for (let x = box[0]; x <= box[1]; x += step) for (let z = box[2]; z <= box[3]; z += step) if (n < F.length) F[n++] = f(x, z) ?? -999; return h(new Uint8Array(F.buffer)) + ' ' + n; };
    const near = [340, 1460, 1800, 2470], all = [-3000, 3000, -3000, 3000], o = {level: 0, depth: 0, flow: [0, 0], kind: ''};
    for (const [k, b, s] of [['bay', near, 6], ['island', all, 40]]) { out['height ' + k] = grid(w.heightAt, b, s); out['deck ' + k] = grid((x, z) => w.deckHeightAt(x, z, w.heightAt(x, z)), b, s); out['mesh ' + k] = grid(w.meshHeightAt, b, s); out['water ' + k] = grid((x, z) => { const r = w.swim && w.waterAt(x, z, o); return r ? r.level * 100 + r.depth : null; }, b, s); }
    const c = document.createElement('canvas'); c.width = c.height = 700; const g = c.getContext('2d', {willReadFrequently: true});
    for (const [k, x, z, m] of [['bay', 900, 2130, 1.7], ['island', 0, 0, 9]]) { g.clearRect(0, 0, 700, 700); w.drawLand(g, x - 350 * m, z - 350 * m, 1 / m); out['minimap ' + k] = h(g.getImageData(0, 0, 700, 700).data); }
    out.towns = w.TOWNS.map(t => t.id).join(' '); out.places = w.PLACES.teleports.map(t => t.id).join(' ');
    out.views = [[905, 2060], [700, 1980], [1220, 2080], [905, 2330], [96, 24]].map(([x, z]) => { const i = renderer.info; w.prime(x, z); camera.position.set(x, w.heightAt(x, z) + 30, z + 40); camera.lookAt(x, w.heightAt(x, z), z - 60); camera.updateMatrixWorld(true); S.draw(); i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; });
    return out;
}"""


def b1(a, profile):
    rows, cityFiles = {}, {}
    for side, query in (('head', '?world=2'), ('main', '?world=2'), ('bay0', '?world=2&bay=0'), ('world1', '?world=1&bay=1')):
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
                page.wait_for_timeout(5000)
            else:
                ctx, page, errors, cdp = session(a, profile, query, help=False, baseline=side == 'main')
                rows[side] = dict(**page.evaluate(STATE), files=len(set(seen)), errors=errors[:2])
                rows[side]['heap'] = min(heap(page, cdp)['total'] for _ in range(3))
        finally:
            a.browser.new_context = new
        cityFiles[side] = sum('/bay/' in u or 'fountains.js' in u for u in seen)
        ctx.close()
    ctx, page, errors, _ = session(a, profile)   # the flag does load the city (this fails on main)
    flagged = page.evaluate('w => !!__VH.world2.bay && __VH.world2.PLACES.teleports.some(t => t.id === "BAY")')
    ctx.close()
    # One page is worth +-0.06 MiB of noise: both sides in turn, medians.
    heaps = {k: [rows[k].pop('heap') / MIB] for k in ('head', 'main')}
    rows['bay0'].pop('heap')
    for side in ('main', 'head', 'head', 'main', 'main', 'head', 'head', 'main'):
        ctx, page, _, cdp = session(a, profile, '?world=2', help=False, baseline=side == 'main')
        page.evaluate(STATE)
        heaps[side].append(min(heap(page, cdp)['total'] for _ in range(3)) / MIB)
        ctx.close()
    different = sorted({k for side in ('head', 'bay0') for k in rows['main'] if rows[side][k] != rows['main'][k]})
    delta = round(median(heaps['head']) - median(heaps['main']), 3)
    return not different and not any(cityFiles.values()) and abs(delta) <= 0.05 and flagged and not errors, dict(different=different, sample=[(rows['head'][k], rows['main'][k]) for k in different[:3]], cityFiles=cityFiles, heapDeltaMiB=delta, heapMiB={k: [round(x, 3) for x in v] for k, v in heaps.items()}, main=rows['main'], flagLoads=flagged)


# ---- B3. Bodies are put on the floors of the city (H.place and H.foot know only the terrain).
MOVE = """(() => {
    const {world2: w, PLAYER, INPUT, CAM, STATE} = __VH, P = PLAYER.body.position, M = window.M = {};
    M.stop = () => { INPUT.forward = INPUT.backward = INPUT.joyActive = INPUT.shift = false; INPUT.joyY = 0; };
    M.car = (x, z, yaw, v, y) => { H.place(x, z, yaw, v); const b = H.b; b.position.y = (y ?? C.floor(x, z)) + 0.9; b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); PLAYER.body.position.y = b.position.y + 40; b.aabbNeedsUpdate = true; w.prime(x, z); };
    M.foot = (x, z, yaw, y) => { H.foot(x, z, yaw); P.y = (y ?? C.floor(x, z)) + 1.22; PLAYER.body.velocity.setZero(); PLAYER.body.aabbNeedsUpdate = true; w.prime(x, z); };
    // Walks along the points at a run, steered at the next one; the least height of the feet over the floor and over want(x, z).
    M.walk = (pts, y, want = null, limit = 4000) => {
        M.foot(pts[0][0], pts[0][1], Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]), y); let n = 0, low = 99, i = 1, still = 0, last = [P.x, P.z];
        for (; i < pts.length && n < limit; n++) {
            const dx = pts[i][0] - P.x, dz = pts[i][1] - P.z; if (dx * dx + dz * dz < 1.2) { i++; continue; }
            CAM.yaw = Math.atan2(dx, dz); H.step(); low = Math.min(low, P.y - 1.22 - (want ? want(P.x, P.z) : C.floor(P.x, P.z, P.y - 1.22)));
            if (n % 60 === 59) { if (Math.hypot(P.x - last[0], P.z - last[1]) < 0.6 && ++still > 2) break; last = [P.x, P.z]; }
        }
        INPUT.joyY = 0; for (let k = 0; k < 20; k++) H.step();
        return {done: i >= pts.length, low: +low.toFixed(2), end: [P.x, P.y - 1.22, P.z].map(v => +v.toFixed(2)), n};
    };
})()"""

RIDE = """async ([part, parts, listed]) => {
    const {world2: w, INPUT} = __VH, {ROADS2} = await import('/js/world2/roads.js'), L = await import('/js/world2/bay/land.js'), {STREETS} = await import('/js/world2/bay/streets.js'), b = H.b, out = [], jobs = [];
    // Listed roads: the pieces inside the city and 230 m beyond it, joined where one ends at the start of the next.
    const inCity = (x, z) => L.paved(x, z) || Math.min(...L.GROUND.map(g => L.toEdge(g, x, z))) < 230;
    for (const link of listed) {
        const segs = ROADS2.filter(r => r.link === link).map(r => r.pts.slice()), chain = [];
        while (segs.length) { let P = segs.shift(), more = true; while (more) { more = false; for (let i = 0; i < segs.length; i++) { const q = segs[i], near = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]) < 3; if (near(P.at(-1), q[0])) P = [...P, ...q.slice(1)]; else if (near(P[0], q.at(-1))) P = [...q, ...P.slice(1)]; else if (near(P.at(-1), q.at(-1))) P = [...P, ...q.slice().reverse().slice(1)]; else if (near(P[0], q[0])) P = [...q.slice().reverse(), ...P.slice(1)]; else continue; segs.splice(i, 1); more = true; break; } } chain.push(P); }
        const cls = ROADS2.find(r => r.link === link).cls;
        for (const P of chain) { let run = []; const end = () => { if (run.length > 4) jobs.push({id: link, listed: true, pts: run, off: cls === 'freeway' ? 6.6 : cls === 'coast' ? 5.4 : 1.9}); run = []; }; for (const p of P) inCity(...p) ? run.push(p) : end(); end(); }
    }
    for (const id in STREETS) { const s = STREETS[id]; jobs.push({id, pts: s.pts, off: s.type === 3 ? 4.6 : s.type === 2 ? 2.6 : 2.1}); }
    const all = jobs.flatMap(j => [{...j, dir: '+'}, {...j, dir: '-', pts: j.pts.slice().reverse()}]);
    if (part < 0) return {listed: [...new Set(jobs.filter(j => j.listed).map(j => j.id))], runs: all.length, metres: jobs.map(j => [j.id, Math.round(j.pts.reduce((n, p, i) => i ? n + Math.hypot(p[0] - j.pts[i - 1][0], p[1] - j.pts[i - 1][1]) : 0, 0))])};
    for (const j of all.filter((_, i) => i % parts === part)) {
        const S = [0]; for (let i = 1; i < j.pts.length; i++) S.push(S[i - 1] + Math.hypot(j.pts[i][0] - j.pts[i - 1][0], j.pts[i][1] - j.pts[i - 1][1]));
        const long = S.at(-1), at = u => { u = Math.max(0, Math.min(long, u)); let i = 1; while (i < S.length - 1 && S[i] < u) i++; const t = (u - S[i - 1]) / (S[i] - S[i - 1] || 1), a = j.pts[i - 1], c = j.pts[i], l = S[i] - S[i - 1] || 1, ux = (c[0] - a[0]) / l, uz = (c[1] - a[1]) / l; return [a[0] + (c[0] - a[0]) * t - uz * j.off, a[1] + (c[1] - a[1]) * t + ux * j.off, ux, uz]; };
        let u = 4, [x, z, ux, uz] = at(u); const top = (x, z) => w.deckHeightAt(x, z) ?? w.heightAt(x, z);
        M.car(x, z, Math.atan2(ux, uz), 12, top(x, z)); let n = 0, slow = 99, gap = 0, where = null, stuck = null, inside = null, wide = 0;
        while (u < long - 6 && n++ < 8000) {
            INPUT.forward = b.velocity.length() < 16; H.step();
            // Progress along the line, then steered at a point 7 m ahead of it.
            for (let k = 0; k < 6 && u < long - 6; k++) { const p = at(u), q = (b.position.x - p[0]) * p[2] + (b.position.z - p[1]) * p[3]; if (q <= 0) break; u += Math.max(0.05, q); }
            const p = at(u + 7), yaw = Math.atan2(p[0] - b.position.x, p[1] - b.position.z), k = Math.hypot(b.velocity.x, b.velocity.z), here = at(u);
            b.quaternion.setFromEuler(0, yaw, 0); b.angularVelocity.setZero(); b.velocity.x = Math.sin(yaw) * k; b.velocity.z = Math.cos(yaw) * k;
            wide = Math.max(wide, Math.hypot(b.position.x - here[0], b.position.z - here[1]));
            if (n > 60) { if (k < slow) { slow = k; stuck = [+b.position.x.toFixed(1), +b.position.z.toFixed(1)]; } const y = Math.abs(H.tire() - top(b.position.x, b.position.z)); if (y > gap) { gap = y; where = [+b.position.x.toFixed(1), +b.position.z.toFixed(1), +H.tire().toFixed(2), +top(b.position.x, b.position.z).toFixed(2)]; } if (!inside && C.solid(b.position.x, b.position.y, b.position.z, 0.3)) inside = C.solid(b.position.x, b.position.y, b.position.z, 0.3).id; if (k < 1 && n > 400) break; }
        }
        out.push({id: j.id + j.dir, listed: !!j.listed, metres: Math.round(long), done: u >= long - 6, slow: +slow.toFixed(1), stuck: slow < 6 ? stuck : 0, gap: +gap.toFixed(2), where: gap > 0.3 ? where : 0, inside, wide: +wide.toFixed(1)});
    }
    M.stop(); return out;
}"""

# Buildings, basins and quays against a runner and a car; every flight, ramp, bridge and swimmers' step used once.
WALLS = """async ([part, parts]) => {
    const {world2: w, PLAYER, INPUT, CAM} = __VH, city = w.bay.plan, P = PLAYER.body.position, b = H.b.position, WALK = 4.76, out = {foot: 0, car: 0, entered: [], notReached: [], roof: [], basins: {}, basinCar: []};
    const list = [...city.buildings, ...city.low].filter((q, i) => i % parts === part);
    for (const q of list) {
        const R = q.podium, c = [q.x, q.z], sides = R.map((a, i) => [a, R[(i + 1) % R.length]]).filter(([a, e]) => Math.hypot(e[0] - a[0], e[1] - a[1]) > 5); let near = 99, tried = 0;
        for (const [a, e] of sides) for (const f of [0.28, 0.72]) {
            const l = Math.hypot(e[0] - a[0], e[1] - a[1]), tx = a[0] + (e[0] - a[0]) * f, tz = a[1] + (e[1] - a[1]) * f; let nx = (e[1] - a[1]) / l, nz = -(e[0] - a[0]) / l; if (nx * (tx - c[0]) + nz * (tz - c[1]) < 0) { nx = -nx; nz = -nz; }
            const yaw = Math.atan2(-nx, -nz);
            for (const o of [4.5, 2.2]) if (C.free(tx + nx * o, tz + nz * o, 0.5) && !C.solid(tx + nx * o, 5, tz + nz * o)) { M.foot(tx + nx * o, tz + nz * o, yaw + 0.3); out.foot++; tried++; let m = 99; for (let i = 0; i < 100; i++) { H.step(); if (C.solid(P.x, P.y - 0.6, P.z, 0.05)) { out.entered.push([q.id, 'foot']); break; } m = Math.min(m, (P.x - tx) * nx + (P.z - tz) * nz); } near = Math.min(near, m); break; }
            for (const v of [15, 25]) { const turn = f < 0.5 ? 0.75 : -0.75, h = [Math.sin(yaw + turn), Math.cos(yaw + turn)], sx = tx - h[0] * 9, sz = tz - h[1] * 9; if (!C.free(sx, sz, 2.4) || C.solid(sx, 5, sz) || w.waterAt(sx, sz)) continue; M.car(sx, sz, yaw + turn, v); out.car++; for (let i = 0; i < 80; i++) { INPUT.forward = true; H.step(); if (C.solid(b.x, b.y, b.z, 0.1)) { out.entered.push([q.id, v]); break; } } }
        }
        if (tried && near > 1.2) out.notReached.push([q.id, +near.toFixed(1)]);
        // Set down on the roof of the podium (or of a low building): it holds.
        if (q.kind !== 'opera') { const h = WALK + (q.podiumH || q.h), x = R[0][0] * 0.9 + c[0] * 0.1, z = R[0][1] * 0.9 + c[1] * 0.1; M.foot(x, z, 0, h + 0.6); INPUT.joyY = 0; for (let i = 0; i < 60; i++) H.step(); if (P.y - 1.22 < h - 0.25) out.roof.push([q.id, +(P.y - 1.22).toFixed(2), h]); }
    }
    city.water.filter((f, i) => f.foot && i % parts === part).forEach(f => {
        // A swimming pool lies flush in its deck: no wall to pass, so there a car may roll in but must stay on the floor of it.
        let through = 0, sunk = 0, wet = 0, runs = 0; const r = f.r0 + 1.4, flush = f.kind === 'pool';
        for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.2, x = f.x + Math.cos(a) * (r + 1), z = f.z + Math.sin(a) * (r + 1); if (!C.free(x, z, 0.5) || C.solid(x, 5, z)) continue; runs++;
            M.foot(x, z, Math.atan2(f.x - x, f.z - z)); for (let i = 0; i < 110; i++) { H.step(); if (P.y - 1.22 < 4.2) sunk++; if (w.waterAt(P.x, P.z)?.kind === 'pool') wet++; }
            const sx = f.x + Math.cos(a) * (r + 6), sz = f.z + Math.sin(a) * (r + 6); if (!C.free(sx, sz, 2.4) || C.solid(sx, 5, sz) || w.waterAt(sx, sz)) continue; M.car(sx, sz, Math.atan2(f.x - sx, f.z - sz), 12); out.car++; for (let i = 0; i < 80; i++) { INPUT.forward = true; H.step(); if (Math.hypot(b.x - f.x, b.z - f.z) < (f.r || Math.min(f.hx, f.hz)) * 0.5 && b.y < (flush ? 4.6 : 5.4)) { through++; break; } } }
        out.basins[f.id] = [runs, wet, sunk, through];
        if (sunk || through) out.basinCar.push(f.id);
    });
    M.stop(); return out;
}"""

PATHS = """async () => {
    const {world2: w, PLAYER, INPUT, CAM} = __VH, L = await import('/js/world2/bay/land.js'), P = PLAYER.body.position, {WALK, CANAL} = L, out = {stairs: [], ramps: [], arches: [], bridges: [], swims: [], walls: [], gaps: {}, ring: null, rim: []}, bad = [], ok = (kind, id, r, test) => { out[kind].push(r.end[1]); if (!test) bad.push([kind, id, r]); };
    for (const s of L.stairs) { const at = u => L.at(s.s + s.dir * u * L.STAIR.long, s.side * (CANAL.wall - 1.1)), up = [...[-0.64, -0.3, 0, 0.44].map(at), L.at(s.s + s.dir * 0.48 * L.STAIR.long, s.side * 27.2)]; let r = M.walk(up, CANAL.low); ok('stairs', 'up ' + s.s, r, r.done && r.end[1] > WALK - 0.4 && r.low > -0.45); r = M.walk(up.slice().reverse(), WALK); ok('stairs', 'down ' + s.s, r, r.done && r.end[1] < CANAL.low + 0.5 && r.low > -0.45); }
    for (const r0 of L.ramps) { const at = u => [r0.x + r0.n[0] * u, r0.z + r0.n[1] * u], pts = [r0.long + 3, r0.long * 0.6, r0.long * 0.3, -1.2].map(at), r = M.walk(pts, WALK); ok('ramps', Math.round(r0.x), r, r.done && r.end[1] > L.RING.y - 0.3 && r.low > -0.45); }
    { const pts = Array.from({length: 61}, (_, k) => L.ringAt(k / 60 * Math.PI * 2)), r = M.walk(pts, L.RING.y); out.ring = r; if (!r.done || r.low < -0.3 || r.end[1] < L.RING.y - 0.2) bad.push(['ring', r]); }
    for (const b of L.ARCHES) for (const q of [1, -1]) { const r = M.walk([-36, -18, 0, 18, 36].map(d => L.at(b.s, d * q)), WALK); ok('arches', b.id, r, r.done && r.low > -0.45); }
    for (const b of L.BRIDGES) for (const q of [1, -1]) { const r = M.walk([-29, -15, 0, 15, 29].map(d => L.at(b.s + q * (b.half - 1), d)), null); ok('bridges', b.id, r, r.done && r.low > -0.45); }
    // Swimmers: from the middle of the canal to each step and up; the longest way along a wall to a step.
    for (const s of L.swims) { const a = u => L.at(s.s + s.dir * u, s.side * (CANAL.half - 0.9)), r = M.walk([L.at(s.s, s.side * 12), a(-L.SWIM.long * 0.5 - 1), a(0), a(L.SWIM.long * 0.5 - 0.7), L.at(s.s + s.dir * (L.SWIM.long * 0.5 - 0.3), s.side * 22.4)], -1.4, () => -9, 2400); ok('swims', Math.round(s.s) * s.side, r, r.end[1] > CANAL.low - 0.3); }
    for (const q of [1, -1]) { const S = L.swims.filter(s => s.side === q).map(s => s.s).sort((a, b) => a - b); out.gaps[q > 0 ? 'inland' : 'sea'] = Math.round(Math.max(...S.slice(1).map((s, i) => (s - S[i]) / 2), S[0] - L.ENDS[0], L.ENDS[1] - S.at(-1)) - L.SWIM.long / 2); }
    // Against the walls: a swimmer into the quay below the lower walk, a runner on it into the upper wall, one along the edge of the upper walk.
    for (let s = -520; s < 560; s += 90) for (const q of [1, -1]) {
        const swim = L.at(s, q * 17), out_ = L.at(s, q * 40), yaw = Math.atan2(out_[0] - swim[0], out_[1] - swim[1]), o = [0, 0]; let deep = 0;
        for (const [d, y] of [[17, -1.4], [21.5, CANAL.low]]) { const p = L.at(s, q * d); M.foot(p[0], p[1], yaw, y); for (let i = 0; i < 150; i++) { H.step(); L.sd(P.x, P.z, o); const e = Math.abs(o[1]), feet = P.y - 1.22; if (e > 24.4 && feet < WALK - 0.8 || e > 20.7 && e < 23.5 && feet < CANAL.low - 0.6) deep++; } }
        out.walls.push(deep); if (deep) bad.push(['wall', s, q, deep]);
    }
    // The rim of the lake against a car and a runner.
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + 0.13, p = L.lakeEdge(a, 9), yaw = Math.atan2(L.LAKE.x - p[0], L.LAKE.z - p[1]), b = H.b.position; if (!C.free(...p, 2.4) || C.solid(p[0], 5, p[1])) continue; M.car(p[0], p[1], yaw, 14); let deep = 0; for (let i = 0; i < 90; i++) { INPUT.forward = true; H.step(); if (L.inLake(b.x, b.z, -2)) deep++; } out.rim.push(deep); if (deep) bad.push(['rim', k, deep]); }
    M.stop(); return {...out, walls: out.walls.length, rim: out.rim.length, bad};
}"""


def b3ride(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(RIDE, [part, parts, LISTED])
    found = page.evaluate(RIDE, [-1, 1, LISTED])
    ctx.close()
    bad = [q for q in r if not q['done'] or q['slow'] < 6 or q['gap'] > 0.3 or q['inside']]
    return bool(r) and not bad and len(found['listed']) == len(LISTED) and not errors, dict(part=a.part, bad=bad, driven=[[q['id'], q['metres'], q['slow'], q['gap']] for q in r], listed=len(found['listed']), runs=found['runs'], metres=found['metres'] if part == 0 else None, errors=errors[:3])


def b3walls(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(WALLS, [part, parts])
    ctx.close()
    ok = r['foot'] >= 15 and r['car'] >= 10 and not any(r[k] for k in ('entered', 'notReached', 'roof', 'basinCar')) and not errors
    return ok, dict(part=a.part, **r, errors=errors[:3])


def b3paths(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(PATHS)
    ctx.close()
    return not r['bad'] and max(r['gaps'].values()) <= 45 and not errors, dict(**r, errors=errors[:3])


# ---- B4: still views at four hours; a drive, a walk and a flight; every frame read back.
STILLS = """async ([points, part, parts]) => {
    const out = {views: 0, nonFinite: 0, black: 0, worstBlack: 0, glErrors: 0, changed: 0, flips: 0, worstFlip: 0, sample: []}, gl = __VH.renderer.getContext();
    for (const [i, p] of points.entries()) { if (i % parts !== part) continue; for (let k = 0; k < 4; k++) {
        C.hour([12, 17.6, 21.5, 6.6][(i + k) % 4]); const a = k * Math.PI / 2 + 0.5, [x, y, z] = p; await C.view([x, y, z, x + Math.sin(a) * 10, y + (k % 2 ? 3 : 0.5), z + Math.cos(a) * 10]);
        S.bad = 0; S.draw(); const black = S.black(), first = S.px.slice(); S.draw(); S.black(); let d = 0; for (let j = 0; j < first.length; j += 4) if (Math.abs(first[j] - S.px[j]) > 8) d++;
        // Twice the same instant must be the same picture. With the near plane 3 % closer too: only the rounding of the depth
        // changes, so what differs are surfaces that fight for the same depth.
        const cam = __VH.camera, was = cam.near; cam.near = was * 0.97; cam.updateProjectionMatrix(); S.draw(); S.black(); cam.near = was; cam.updateProjectionMatrix(); let e = 0; for (let j = 0; j < first.length; j += 4) if (Math.abs(first[j] + first[j + 1] + first[j + 2] - S.px[j] - S.px[j + 1] - S.px[j + 2]) > 60) e++; e /= first.length / 4; out.worstFlip = Math.max(out.worstFlip, +e.toFixed(4)); if (e > 0.004) { out.flips++; out.sample.push(['flip', x, z, k, +e.toFixed(3)]); }
        out.views++; out.worstBlack = Math.max(out.worstBlack, +black.toFixed(3)); if (S.bad) out.nonFinite++; if (black >= 0.25) out.black++; if (d > 20) out.changed++; if (gl.getError()) out.glErrors++;
        if ((S.bad || black >= 0.25 || d > 20) && out.sample.length < 5) out.sample.push([x, z, k, +black.toFixed(3), S.bad, d]);
    } }
    return out;
}"""

LOOP = """async ([kind, dtMs, part, parts]) => {
    const {world2: w, STATE, CAM, PLAYER, INPUT, renderer, camera} = __VH, gl = renderer.getContext(), L = await import('/js/world2/bay/land.js'), {STREETS} = await import('/js/world2/bay/streets.js');
    const rev = P => P.slice().reverse(), ring = Array.from({length: 40}, (_, k) => L.ringAt(k / 40 * Math.PI * 2)), PATH = {
        car: [...STREETS.boulW.pts, ...rev(STREETS.x1.pts).filter(p => p[1] > 2080 && p[1] < 2230), ...STREETS.drive.pts, ...STREETS.x3.pts.filter(p => p[1] < 2240)],
        foot: [[1052, 2046], [1010, 2046], [996, 2075], ...L.curve(27, 60, -80, 8), ...ring], air: [[560, 2330], [900, 2360], [1230, 2300], [1180, 2000], [905, 1900], [650, 1990], [905, 2040]]}[kind];
    const S0 = [0]; for (let i = 1; i < PATH.length; i++) S0.push(S0[i - 1] + Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]));
    const at = u => { let i = 1; while (i < S0.length - 1 && S0[i] < u) i++; const a = PATH[i - 1], b = PATH[i], l = S0[i] - S0[i - 1] || 1, t = Math.min(1, (u - S0[i - 1]) / l); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])]; };
    const v = {car: 22, foot: 8.5, air: 45}[kind], long = S0.at(-1), u0 = long * part / parts, u1 = long * (part + 1) / parts, out = {kind, metres: Math.round(u1 - u0), frames: 0, nonFinite: 0, black: 0, worstBlack: 0, glErrors: 0, empty: 0, cameraInside: 0, flashes: 0, worstFlash: 0, sample: []}, light = [];
    let [x, z] = at(u0); await C.enter(x, z); if (kind !== 'air') { kind === 'car' ? M.car(x, z, at(u0)[2], v) : M.foot(x, z, at(u0)[2]); M.stop(); } CAM.initialized = false;
    for (let u = u0, k = 0; u < u1; u += v * dtMs / 1000, k++) {
        const [x, z, yaw] = at(u), y = kind === 'foot' && L.inLake(x, z) ? L.RING.y : C.floor(x, z, 12), t = u / v; C.hour(15 + 7 * ((u - u0) / (u1 - u0)));
        if (kind === 'car') { const b = H.b; b.position.set(x, y + 0.8, z); b.quaternion.setFromEuler(0, yaw, 0); b.velocity.set(v * Math.sin(yaw), 0, v * Math.cos(yaw)); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true; }
        else { PLAYER.body.position.set(x, kind === 'air' ? 60 : y + 1.4, z); PLAYER.body.velocity.setZero(); PLAYER.heading = yaw; PLAYER.body.aabbNeedsUpdate = true; }
        CAM.yaw = yaw + 0.9 * Math.sin(t * 0.7); CAM.lastInput = STATE.time; S.bad = 0;
        if (kind === 'air') { w.update(x, z, dtMs / 1000); const h = 70 + 40 * Math.sin(t * 0.4); camera.position.set(x, h, z); camera.lookAt(905, 40, 2050); camera.updateMatrixWorld(true); S.draw(); } else S.tick(dtMs);
        const black = S.black(); let sum = 0; for (let j = 0; j < S.px.length; j += 16) sum += S.px[j] + S.px[j + 1] + S.px[j + 2]; light.push(kind === 'air' && w.bay.plan.buildings.some(b => Math.hypot(b.x - camera.position.x, b.z - camera.position.z) < Math.hypot(b.w, b.q) / 2 + 10) ? NaN : sum / (S.px.length / 16) / 765);       // a flight through or along a tower proves nothing about flashes
        out.frames++; out.worstBlack = Math.max(out.worstBlack, +black.toFixed(3)); if (gl.getError()) out.glErrors++; if (S.bad) out.nonFinite++; if (black >= 0.25) out.black++;
        const p = camera.position, inside = C.solid(p.x, p.y, p.z, 0.05); if (inside && kind !== 'air') out.cameraInside++;
        if ((S.bad || black >= 0.25 || inside && kind !== 'air') && out.sample.length < 5) out.sample.push([Math.round(u), +black.toFixed(3), S.bad, inside?.id || '']);
        if (k % 8 === 0) await C.wait(0);
    }
    // One frame that differs from both of its neighbours is a flash (a palm that passes 1 m before the lens gives up to 0.07).
    for (let i = 1; i < light.length - 1; i++) { const f = Math.min(Math.abs(light[i] - light[i - 1]), Math.abs(light[i] - light[i + 1])) * (Math.sign(light[i] - light[i - 1]) === Math.sign(light[i] - light[i + 1]) ? 1 : 0); if (!(f >= 0)) continue; out.worstFlash = Math.max(out.worstFlash, +f.toFixed(3)); if (f > 0.1) { out.flashes++; out.sample.push(['flash', i, +f.toFixed(3)]); } }
    M.stop(); return out;
}"""


def b4(a, profile):
    """Parts 0..parts-1: stills, then the three loops, each cut into the same number of parts."""
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(400, 185))
    page.evaluate(MOVE)
    r = dict(stills=page.evaluate(STILLS, [[v[:3] for v in VIEWS], part, parts]))
    if part % 3 == 0 or parts < 3:
        r['car'] = page.evaluate(LOOP, ['car', 100, part // 3, max(1, (parts + 2) // 3)])
    if part % 3 == 1 or parts < 3:
        r['foot'] = page.evaluate(LOOP, ['foot', 160, part // 3, max(1, (parts + 1) // 3)])
    if part % 3 == 2 or parts < 3:
        r['air'] = page.evaluate(LOOP, ['air', 100, part // 3, max(1, parts // 3)])
    ctx.close()
    ok = not errors and not any(q.get(k) for q in r.values() for k in ('nonFinite', 'black', 'glErrors', 'empty', 'flashes', 'flips', 'changed', 'cameraInside'))
    return ok, dict(part=a.part, **r, errors=errors[:3])


# ---- cost: the worst view of the bay city against the worst of the demo block; the lake with and without its water.
def cost(a, profile):
    pages = {}
    for side in ('demo', 'bay'):
        ctx, page, errors, _ = cc.session(a, profile, viewport=(844, 390), baseline=True, old=cc.OLD) if side == 'demo' else session(a, profile, viewport=(844, 390))
        page.evaluate('C.enter(-60, -45)' if side == 'demo' else 'C.enter()')
        page.evaluate('C.hour(17.6)')
        pages[side] = (ctx, page, errors, [])
    views = VIEWS[::2] if a.part == '0/2' else VIEWS[1::2] if a.part == '1/2' else VIEWS
    one = """async ([v, n]) => { const {renderer} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), ms = []; S.scan = false; await C.view(v); S.draw(); S.draw();
        for (let i = 0; i < n; i++) { const t = performance.now(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); } return ms.sort((a, b) => a - b)[n >> 1]; }"""
    demo = pages['demo'][1]
    rows = {'demo': [], 'bay': []}
    for _ in range(a.rounds):
        rows['demo'].append(demo.evaluate(cc.COST, [cc.VIEWS, 5]))
        rows['bay'].append([pages['bay'][1].evaluate(one, [v, 5]) for v in views])
    med = {k: [round(sorted(r[i] for r in v)[len(v) // 2], 1) for i in range(len(v[0]))] for k, v in rows.items()}
    errors = [e for p in pages.values() for e in p[2]]
    for p in pages.values():
        p[0].close()
    ratio = max(med['bay']) / max(med['demo'])
    return ratio <= 1.7 and not errors, dict(ratio=round(ratio, 3), worstDemo=max(med['demo']), worstBay=max(med['bay']), at=views[med['bay'].index(max(med['bay']))][:3], bay=med['bay'], errors=errors[:3])


# ---- B6, B8: trips between a far place, the bay city and downtown.
TRIP = """async (stops) => {
    const {world2: w, PLAYER, camera} = __VH, p = PLAYER.body.position, out = [];
    for (const [name, x, z, y] of stops) {
        p.set(x, w.heightAt(x, z) + 1.22, z); camera.position.set(x, y, z); if (name === 'far') w.prime(x, z); let both = 0, n = 0;
        const done = () => name === 'far' ? (!w.bay || w.bay.state === 'idle') && (!w.cbd || w.cbd.state === 'idle') : name === 'bay' ? w.bay ? w.bay.settled && (!w.cbd || w.cbd.state === 'idle') : n > 130 : w.cbd ? w.cbd.settled && (!w.bay || w.bay.state === 'idle') : n > 130;
        while (n++ < 25 || !done()) { if (n > 6000) throw Error('timeout ' + name + ' ' + w.bay?.state + ' ' + w.cbd?.state); w.update(p.x, p.z, 1 / 60); S.draw(); if (w.cbd?.stats.blocks > 0 && w.bay?.stats.sectors > 0) both++; await new Promise(r => setTimeout(r, 1)); }
        const m = __VH.renderer.info.memory, i = __VH.renderer.info; i.autoReset = false; i.reset(); S.draw(); i.autoReset = true;
        out.push({name, both, bodies: __VH.physicsWorld.bodies.length, geometries: m.geometries, textures: m.textures, calls: i.render.calls, triangles: i.render.triangles});
    }
    return out;
}"""
FAR, BAY, CITY = ['far', 1800, -900, 60], ['bay', 1052, 2046, 9], ['cbd', -60, -45, 40]


def settled(page, cdp):
    """WebGL wrappers go one or more collections later (up to 0.2 MiB, on main as well); what leaks stays in every
    reading. So the lowest of four, as cb8 of cbd_check.py."""
    low = heap(page, cdp)['total']
    for _ in range(3):
        page.evaluate('new Promise(r => setTimeout(r, 100))')
        low = min(low, heap(page, cdp)['total'])
    return low


def cycles(a, profile, query, stops, n, main=False):
    ctx, page, errors, cdp = session(a, profile, query, viewport=(320, 148), help=False, baseline=main or a.baseline)
    for _ in range(8):      # warm up code and caches
        page.evaluate(TRIP, stops)
    pick = lambda r: {k: r[-1][k] for k in ('bodies', 'geometries', 'textures')}
    before, h0, rows, last = pick(page.evaluate(TRIP, [stops[-1]])), settled(page, cdp), [], None
    for _ in range(n):
        last = page.evaluate(TRIP, stops)
        rows.append((pick(last), round((settled(page, cdp) - h0) / MIB, 3), sum(r['both'] for r in last)))
    ctx.close()
    return dict(before=before, inside=last[0], rows=rows, errors=errors[:3])


def b6(a, profile):
    b, m = cycles(a, profile, FLAG, [BAY, FAR], a.cycles), cycles(a, profile, '?world=2', [BAY, FAR], a.cycles, True)
    net = [round(x[1] - y[1], 3) for x, y in zip(b['rows'], m['rows'])]
    ok = all(r[0] == b['before'] for r in b['rows']) and max(net) <= 0.25 and b['inside']['geometries'] > b['before']['geometries'] + 10 and b['inside']['bodies'] > b['before']['bodies'] and not b['errors']
    return ok, dict(cycles=len(net), netHeapMiB=net, before=b['before'], inside=b['inside'], after=b['rows'][-1][0], errors=b['errors'])


def b8(a, profile):
    r = cycles(a, profile, '?world=2&cbd=1&bay=1', [BAY, CITY, FAR], a.cycles // 2 or 1)
    m = cycles(a, profile, '?world=2&cbd=1', [BAY, CITY, FAR], a.cycles // 2 or 1, True)
    net = [round(x[1] - y[1], 3) for x, y in zip(r['rows'], m['rows'])]      # what the bay city adds to the same trips on main; two cities apart, one trip is +-0.5 MiB of noise
    ctx, page, errors, cdp = session(a, profile, '?world=2&cbd=1&bay=1', viewport=(844, 390))
    places = page.evaluate('__VH.world2.PLACES.teleports.map(t => t.id)')
    start = page.evaluate('[__VH.world2.PLACES.spawn.x, __VH.world2.PLACES.spawn.z]')
    rows = page.evaluate(BUDGET, VIEWS[::4])['rows']
    ctx.close()
    ctx, page, e2, cdp2 = session(a, profile, '?world=2&cbd=1&bay=1', viewport=(844, 390), help=False)
    page.evaluate(TRIP, [BAY])
    h1 = heap(page, cdp2)['total']
    ctx.close()
    ctx, page, e3, cdp3 = session(a, profile, '?world=2', viewport=(844, 390), help=False)
    page.evaluate('w => __VH.world2.prime(1052, 2046)')
    h0 = heap(page, cdp3)['total']
    ctx.close()
    heapMiB = round((h1 - h0) / MIB, 2)
    worst = dict(calls=max(v['calls'] for v in rows), triangles=max(v['triangles'] for v in rows))
    ok = (all(q[0] == r['before'] and not q[2] for q in r['rows']) and median(net) <= 0.25 and 'BAY' in places and start[1] < 500 and heapMiB <= 55
          and worst['calls'] <= 85 and worst['triangles'] <= (250000 if profile == 'PHONE_LOW' else 520000) and not r['errors'] + errors + e2)
    return ok, dict(before=r['before'], rows=r['rows'], netHeapMiB=net, places=places, spawn=start, heapMiB=heapMiB, worst=worst, errors=(r['errors'] + errors + e2)[:3])


# ---- B7: the two towns that make room, with and without the flag.
GONE = """async () => {
    const {world2: w, PLAYER, camera} = __VH, {TOWNS} = await import('/js/world2/towns/index.js'), P = PLAYER.body.position, out = {listed: w.TOWNS.map(t => t.id), at: {}};
    for (const id of ['southgate', 'airport-town', 'capeside']) { const t = TOWNS.find(t => t.id === id), [x, z] = t.hub; P.set(x, w.heightAt(x, z) + 1.3, z); camera.position.set(x, w.heightAt(x, z) + 20, z); w.prime(x, z); for (let i = 0; i < 400 && !w.townOf(id); i++) { w.update(x, z, 1 / 60); await new Promise(r => setTimeout(r, 5)); if (w.bay && i > 60 && !w.TOWNS.some(q => q.id === id)) break; } out.at[id] = {town: !!w.townOf(id), district: w.districtAt?.(x, z)?.id ?? w.districtAt?.(x, z) ?? null}; }
    out.scene = []; __VH.scene.traverse(o => { if (/southgate|airport-town/i.test(o.name)) out.scene.push(o.name); });
    out.bodies = __VH.physicsWorld.bodies.filter(b => /southgate|airport-town/.test(String(b.town || b.name || ''))).length;
    return out;
}"""


def b7(a, profile):
    rows = {}
    for side, query in (('flag', FLAG), ('off', '?world=2')):
        ctx, page, errors, _ = session(a, profile, query, viewport=(320, 148), help=False)
        rows[side] = dict(**page.evaluate(GONE), errors=errors[:2])
        ctx.close()
    f, o, both = rows['flag'], rows['off'], ('southgate', 'airport-town')
    ok = not any(t in f['listed'] or f['at'][t]['town'] for t in both) and f['at']['capeside']['town'] and not f['scene'] and all(t in o['listed'] and o['at'][t]['town'] for t in both) and len(o['listed']) == len(f['listed']) + 2 and not f['errors'] + o['errors']
    return ok, dict(listed=[len(f['listed']), len(o['listed'])], flag=f['at'], off=o['at'], leftovers=f['scene'][:3], errors=f['errors'] + o['errors'])


# ---- B9: the mean linear luminance of the middle of every tower at noon and in the afternoon, from four sides,
# the near plane just in front of it so that no other house is in the way.
BRIGHT = """async ([part, parts]) => {
    const {world2: w, camera, renderer} = __VH, gl = renderer.getContext(), rows = [], lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, near = camera.near;
    await C.enter(); S.scan = false;
    for (const [i, b] of w.bay.plan.buildings.entries()) {
        if (i % parts !== part) continue; let sum = 0, n = 0, low = 1; const r = Math.hypot(b.w, b.q) / 2, d = r + 70;
        for (const h of [12, 16]) { C.hour(h); for (let k = 0; k < 4; k++) {
            const a = b.ry + k * Math.PI / 2, y = 4.76 + b.h * 0.55; camera.position.set(b.x + Math.sin(a) * d, y, b.z + Math.cos(a) * d); camera.lookAt(b.x, y, b.z); camera.near = d - r - 4; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); S.draw(); S.black();
            const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, half = Math.min(b.w, b.q) * 0.22 / (d * Math.tan(camera.fov * Math.PI / 360)) * H / 2; let s = 0, m = 0;
            for (let yy = Math.floor(H * 0.3); yy < H * 0.7; yy++) for (let xx = Math.floor(W / 2 - half); xx < W / 2 + half; xx++) { const j = (yy * W + xx) * 4; s += 0.2126 * lin(S.px[j]) + 0.7152 * lin(S.px[j + 1]) + 0.0722 * lin(S.px[j + 2]); m++; }
            s /= m; sum += s; n++; low = Math.min(low, s); } }
        rows.push([b.id, +(sum / n).toFixed(3), +low.toFixed(3)]);
    }
    camera.near = near; camera.updateProjectionMatrix(); S.scan = true;
    return rows;
}"""


def b9(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(BRIGHT, [part, parts])
    ctx.close()
    r.sort(key=lambda q: q[1])
    return bool(r) and r[0][1] >= 0.12 and not errors, dict(part=a.part, towers=len(r), darkest=r[:4], darkestSide=min(q[2] for q in r), errors=errors[:3])


# ---- B10: all fountains, pools and ponds of both cities, looked at one by one. The world but for the water is
# hidden; every surface, falling sheet and jet must change within 0.2 s, and nothing with the clock stopped.
WATER = """async (which) => {
    const {world2: w, camera, renderer, scene, THREE: T, PLAYER} = __VH, city = w[which], gl = renderer.getContext(), v = new T.Vector3(), out = {features: 0, pools: 0, sheets: 0, jets: 0, still: [], restless: [], hidden: [], unseen: 0};
    if (which === 'cbd') { await C2.enter(); } else await C.enter();
    // The list comes from the plan, so that it is the same list on a build without moving water.
    const WET = ['fountain', 'sphere', 'jet', 'basin', 'shore'], y0 = which === 'cbd' ? city.base : 4.76, all = which === 'cbd' ? city.plan.cells.flatMap(c => c.extras.filter(e => WET.includes(e.kind)).map(e => ({id: e.kind + ' ' + Math.round(e.x) + ' ' + Math.round(e.z), kind: e.kind, x: e.x, z: e.z, r: e.kind === 'shore' ? 14 : e.kind === 'fountain' ? 7 : e.r || e.hx || 4, y: y0 + (e.lift || 0)}))) : city.plan.water.map(f => ({...f, r: f.kind === 'parts' ? 0 : f.r0, y: f.y}));
    const F = await import('/js/world2/fountains.js').catch(() => null), sources = which === 'cbd' ? city.waters?.list : city.plan.water;
    const step = dt => { const p = PLAYER.body.position; city.update(p.x, p.z, p.x, p.z, false, dt); };
    const shot = () => { S.draw(); S.black(); return S.px.slice(); }, W = gl.drawingBufferWidth, Hh = gl.drawingBufferHeight;
    C2.hour(12);
    for (const [i, f] of all.entries()) {
        const d = F && sources ? F.design(sources[i]) : {pools: [], sheets: [], jets: []}; out.features++;
        // Views: the whole of a small feature; the lake and the cascade in the parts of their design.
        let seen = 0; const spots = f.r ? [[f.x, f.y, f.z, f.r]] : (() => { const P = d.pools.map(p => [p.x, p.y, p.z, Math.min(p.r || Math.max(p.hx || 8, p.hz || 8), 60)]); return P.length ? P.slice(0, 4) : [[f.x, f.y, f.z, 20]]; })();
        for (const [x, y, z, r] of spots) {
            PLAYER.body.position.set(x + r + 3, y + 1.3, z); const far = r * 1.7 + 4; camera.position.set(x + far * 0.5, y + far * 0.95, z + far * 0.6); camera.lookAt(x, y + 0.5, z); camera.updateMatrixWorld(true);
            for (let k = 0; k < 6; k++) { step(1 / 30); camera.updateMatrixWorld(true); }
            await (which === 'cbd' ? C2 : C).until(() => city.settled); camera.position.set(x + far * 0.5, y + far * 0.95, z + far * 0.6); camera.lookAt(x, y + 0.5, z); camera.updateMatrixWorld(true); step(0); step(0);
            const a = shot(); step(0); const b = shot(), wet = (which === 'cbd' ? city.water?.meshes : city.fountains.meshes) || [], was = wet.map(m => m.visible); wet.forEach(m => { m.visible = false; }); const dry = shot(); wet.forEach((m, j) => { m.visible = was[j]; }); step(0.2); const c = shot(), diff = (p, q, X, Y, R) => { let n = 0; for (let yy = Math.max(0, Y - R); yy <= Math.min(Hh - 1, Y + R); yy++) for (let xx = Math.max(0, X - R); xx <= Math.min(W - 1, X + R); xx++) { const j = (yy * W + xx) * 4; if (Math.abs(p[j] - q[j]) + Math.abs(p[j + 1] - q[j + 1]) + Math.abs(p[j + 2] - q[j + 2]) > 2) n++; } return n; };
            const on = (px, py, pz) => { v.set(px, py, pz).project(camera); const X = Math.round((v.x + 1) * W / 2), Y = Math.round((v.y + 1) * Hh / 2); return X > 3 && Y > 3 && X < W - 4 && Y < Hh - 4 && v.z < 1 ? [X, Y] : null; }, test = (kind, px, py, pz, R) => { const q = on(px, py, pz); if (!q || wet.length && diff(b, dry, ...q, 2) < 5) { out.unseen++; return; } out[kind]++; seen++; if (!diff(b, c, ...q, R)) out.still.push([f.id, kind, +px.toFixed(1), +pz.toFixed(1)]); };
            if (diff(a, b, W >> 1, Hh >> 1, W)) out.restless.push([f.id, diff(a, b, W >> 1, Hh >> 1, W)]);
            const inPool = p => { const n = p.ring.length, mx = p.ring.reduce((t, q) => t + q[0], 0) / n, mz = p.ring.reduce((t, q) => t + q[1], 0) / n; for (const u of [0.45, 0.85]) for (let k = 0; k < 8; k++) { const q = p.ring[Math.floor(k * n / 8)], X = mx + (q[0] - mx) * u, Z = mz + (q[1] - mz) * u; if (Math.hypot(X - x, Z - z) < r * 1.2) test('pools', X, p.y, Z, 6); } };
            if (!d.pools.length) test('pools', x, y + 0.4, z, 30);
            for (const p of d.pools) inPool(p);
            // Falling sheets: half way down, at five places of the lip.
            for (const s of d.sheets) for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) {
                const n = s.line.length - 1, i = Math.min(n - 1, Math.floor(u * n)), e = u * n - i, X = s.line[i][0] * (1 - e) + s.line[i + 1][0] * e, Z = s.line[i][1] * (1 - e) + s.line[i + 1][1] * e, h = s.centre ? Math.hypot(X - s.centre[0], Z - s.centre[1]) : 1, go = s.centre ? [(X - s.centre[0]) / h, (Z - s.centre[1]) / h] : s.dir, o = s.out * Math.sqrt((s.y0 - s.y1) / 9.82);
                if (Math.hypot(X - x, Z - z) < r * 1.3) test('sheets', X + go[0] * o, (s.y0 + s.y1) / 2, Z + go[1] * o, 4);
            }
            for (const j of d.jets) { const t = j.up / 9.82 * 0.8; if (Math.hypot(j.x - x, j.z - z) < r * 1.1) test('jets', j.x + j.dx * t, j.y + j.up * t - 4.91 * t * t, j.z + j.dz * t, 7); }
        }
        if (!seen) out.hidden.push(f.id);
    }
    out.stillCount = out.still.length; out.still = out.still.slice(0, 8);
    return out;
}"""


def b10(a, profile):
    """--city bay|cbd. On main the first city has no moving water and the bay city does not exist: both fail."""
    out, ok = {}, True
    for which in a.city.split(','):
        ctx, page, errors, _ = session(a, profile, '?world=2&bay=1' if which == 'bay' else '?world=2&cbd=1', viewport=(640, 296), help=which == 'bay')
        if which == 'cbd':
            page.evaluate(cc.HELP)
        page.evaluate('window.C2 = window.C')
        r = page.evaluate(WATER, which)
        ctx.close()
        good = r['features'] > 0 and not r['stillCount'] and not r['restless'] and not r['hidden'] and r['pools'] > 60 and r['sheets'] > 20 and r['jets'] > 100 and not errors
        ok = ok and good
        out[which] = dict(ok=good, **r, errors=errors[:2])
    return ok, out


# The fullest fountain views with and without the water meshes, interleaved, 45 s into the show on the lake (its dearest part).
def b10cost(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390))
    r = page.evaluate("""async ([views, n]) => {
        const {renderer} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), out = []; S.scan = false;
        for (const [i, v] of views.entries()) { C.hour(i % 2 ? 21 : 17); await C.view(v); const f = __VH.world2.bay.fountains, M = f.meshes; f.time.value = 1005; const shown = M.map(m => m.visible), t = [[], []]; for (let k = 0; k < 2 * n + 4; k++) { M.forEach((m, j) => { m.visible = k % 2 ? false : shown[j]; }); const a = performance.now(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k > 3) t[k % 2].push(performance.now() - a); } M.forEach((m, j) => { m.visible = shown[j]; }); const med = a => a.sort((p, q) => p - q)[a.length >> 1]; out.push({view: v.slice(0, 3), ms: +med(t[0]).toFixed(1), without: +med(t[1]).toFixed(1), ratio: +(med(t[0]) / med(t[1])).toFixed(3), shown: shown.filter(Boolean).length}); }
        return out; }""", [[VIEWS[i] for i in (0, 1, 33, 35, 28, 6)], 9])
    ctx.close()
    fullest = r[0]
    return max(q['ratio'] for q in r) <= 1.15 and not errors, dict(views=r, fullest=fullest, errors=errors[:3])


BUDGET = """async (views) => {
    const {world2: w} = __VH, rows = [];
    for (const [i, v] of views.entries()) {
        C.hour(i % 4 === 3 ? 21 : 16); await C.view(v); C.count();
        const g = w.bay.group, s = w.bay.stats, on = C.count(); g.visible = false; const off = C.count(); g.visible = true;
        rows.push({view: v.slice(0, 3), calls: on[0] - off[0], triangles: on[1] - off[1], near: s.nearTriangles, sectors: s.sectors});
    }
    const layers = new Set(); let size = 0;
    w.bay.group.traverse(o => { for (const u of Object.values(o.material?.uniforms || {})) if (u.value?.isDataArrayTexture) { layers.add(u.value); size = Math.max(size, u.value.image.width * Math.sqrt(u.value.image.depth)); } });
    return {rows, atlases: layers.size, atlas: size, overflow: w.bay.stats.overflow, dropped: w.bay.stats.dropped, planMs: w.bay.stats.planMs, worker: w.bay.stats.worker};
}"""

# Three arrivals from 1.6 km away: the slowest frame while everything appears against a steady frame there.
APPEAR = """async () => {
    const {world2: w, renderer, PLAYER, camera} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), P = PLAYER.body.position, out = [], median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
    const see = () => { camera.position.set(P.x, 40, P.z - 10); camera.lookAt(905, 60, 2050); camera.updateMatrixWorld(true); };
    const frame = () => { const a = performance.now(); w.update(P.x, P.z, 1 / 60); see(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; };
    S.scan = false;
    for (let k = 0; k < 3; k++) {
        await C.leave(); P.set(905, 45, 200); w.prime(905, 200); see(); for (let i = 0; i < 6; i++) frame();
        P.set(905, 45, 420); w.bay.stats.maxSliceMs = 0; const ms = []; for (let i = 0; i < 4000 && !w.bay.stats.ready; i++) { ms.push(frame()); await C.wait(1); }
        const far = []; for (let i = 0; i < 9; i++) far.push(frame());
        P.set(905, 12, 2020); const come = []; w.update(P.x, P.z, 1 / 60); for (let i = 0; i < 4000 && (i < 3 || !w.bay.settled); i++) { come.push(frame()); await C.wait(1); }
        const there = []; for (let i = 0; i < 9; i++) there.push(frame());
        out.push({frames: ms.length, hitch: +(Math.max(...ms) - median(far)).toFixed(1), nearHitch: +(Math.max(...come) - median(there)).toFixed(1), slice: +w.bay.stats.maxSliceMs.toFixed(2), step: w.bay.stats.maxStep, ready: w.bay.stats.ready});
    }
    S.scan = true;
    return {rounds: out, hitchMs: median(out.map(r => r.hitch)), nearHitchMs: median(out.map(r => r.nearHitch)), maxSliceMs: median(out.map(r => r.slice)), fillMs: +w.bay.stats.maxFillMs.toFixed(2)};
}"""


def b5(a, profile):
    """The atlas: 16 layers of 256 (128 on PHONE_LOW), and the two that T-036 allows for the shops."""
    low = profile == 'PHONE_LOW'
    ctx, page, errors, cdp = session(a, profile, viewport=(844, 390))
    r = page.evaluate(BUDGET, VIEWS)
    worst = dict(calls=max(v['calls'] for v in r['rows']), triangles=max(v['triangles'] for v in r['rows']))
    page.evaluate('C.leave()')
    for _ in range(2):
        page.evaluate('C.enter()')
        page.evaluate('C.leave()')
    # One reading is worth +-0.2 MiB of noise: medians of five visits (b6 watches ten for growth).
    before, there, gone = heap(page, cdp)['total'], [], []
    for _ in range(5):
        page.evaluate('C.enter()')
        there.append(heap(page, cdp)['total'])
        page.evaluate('C.leave()')
        gone.append(heap(page, cdp)['total'])
    mem = dict(residentMiB=round((median(there) - before) / MIB, 2), afterMiB=round((median(gone) - before) / MIB, 3), visits=[round((x - before) / MIB, 3) for x in gone])
    show = page.evaluate(APPEAR)
    ctx.close()
    ok = (worst['calls'] <= 85 and worst['triangles'] <= (250000 if low else 520000) and not r['overflow'] and not r['dropped'] and r['atlases'] <= 3 and r['atlas'] <= (128 if low else 256) * 18 ** 0.5 + 0.1
          and mem['residentMiB'] <= 34 and mem['afterMiB'] <= 0.25 and show['maxSliceMs'] <= 4 and show['hitchMs'] <= 100 and show['nearHitchMs'] <= 100 and r['planMs'] <= 300 and not errors)
    top = sorted(r['rows'], key=lambda v: -v['triangles'])[:4] + sorted(r['rows'], key=lambda v: -v['calls'])[:4]
    return ok, dict(worst=worst, views=len(r['rows']), top=top, atlas=[r['atlases'], r['atlas']], overflow=r['overflow'], dropped=r['dropped'], planMs=r['planMs'], worker=r['worker'], heap=mem, show=show, errors=errors[:3])


GATES = dict(b1=b1, b3ride=b3ride, b3walls=b3walls, b3paths=b3paths, b4=b4, b5=b5, cost=cost, b6=b6, b7=b7, b8=b8, b9=b9, b10=b10, b10cost=b10cost)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(GATES))
    p.add_argument('--part', default='0/1')
    p.add_argument('--rounds', type=int, default=3)
    p.add_argument('--cycles', type=int, default=10)
    p.add_argument('--baseline', action='store_true')
    p.add_argument('--city', default='bay,cbd')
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
