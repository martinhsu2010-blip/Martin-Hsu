"""T-037 browser gates of the ?resort=1 cliff town. The plan itself is checked in resort_check.mjs (Node).
Run at the repository root, Playwright 1.55.0. Software renderer: frame times are only compared with each other.

rs1   flag off: files, terrain, water, floors, roads, minimap, towns, draw calls and heap as BASE (main).
rs3   every drivable street and both coast roads driven both ways: arrives, no contact, wheels on the floor.
rs4   every stair lane walked up and down; a car cannot get onto any of them.
rs5   houses, walls and landmarks stop a runner and a car.
rs7   swimming from the harbour and the coves, climbing out on the slips and beaches, quay walls hold.
rs8   0 black, non-finite or flickering frames: stills day to night, a drive, a walk, a trip over the water.
rs9   budgets, slices, hitch, retained heap, leaving; `cost`: worst frame against the cbd demo block.
rs9leak ten leave/return cycles give back every body, geometry and texture.
Usage: python3 tools/world2/resort_check.py [--only rs3,rs4] [--part 0/3] [PROFILE ...]   (default PHONE_MED)
CHROMIUM=<path> uses that browser.
"""
import argparse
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
import cbd_check as cc
import town_check as tc
from expand_check import heap
from hw2_check import Quiet

BASE = 'da21a4850bcb779c04ec15b5bfdf0a7c0b8544f8'
MIB, FLAG = 2 ** 20, '?world=2&resort=1'
VIEWS = json.loads((Path(__file__).parent / 'resort_views.json').read_text())
FAR, HERE = ['far', 1800, -900, 60], ['resort', -1428, 6, 9]


def old_files():
    out = subprocess.run(['git', 'diff', '--name-only', '--diff-filter=M', BASE, '--', 'js/world2'], capture_output=True, text=True, check=True).stdout.split()
    return {f: BASE for f in out}


HELP = bc.HELP.replace("no bay city (world2.bay is ' + w.bay", "no cliff town (world2.resort is ' + w.resort").replace('bay', 'resort').split('// Inside a building')[0].replace(
    'C.enter = async (x = 1052, z = 2046) => { const p = PLAYER.body.position; p.set(x, 6, z); camera.position.set(x, 9, z);',
    'C.enter = async (x = -1428, z = 6) => { const p = PLAYER.body.position, y = C.floor(x, z); p.set(x, y + 1.3, z); camera.position.set(x, y + 4, z);') + """
    C.floor = (x, z, y) => w.deckHeightAt(x, z, y) ?? w.heightAt(x, z);
    // Inside a house or landmark (moved in by m)? The prisms that stop the camera: x, z, r, y0, y1, four planes.
    C.solid = (x, y, z, m = 0) => { const S = resort.plan?.shields; if (!S) return null; for (let k = 0; k < S.length; k += 17) { if (y < S[k + 3] || y > S[k + 4] || Math.hypot(S[k] - x, S[k + 1] - z) > S[k + 2]) continue; let hit = true; for (let i = k + 5; i < k + 17 && hit; i += 3) if (S[i] * x + S[i + 1] * z - S[i + 2] > -m) hit = false; if (hit) return {id: k / 17}; } return null; };
    C.free = (x, y, z, r) => !resort.spots.some(g => { if (Math.hypot(g.x - x, g.z - z) > g.r + r) return false; const a = g.items; for (let i = 0; i < a.length; i += 7) { if (a[i + 1] + a[i + 4] < y + 0.25 || a[i + 1] - a[i + 4] > y + 1.8) continue; const dx = x - a[i], dz = z - a[i + 2], c = Math.cos(a[i + 6]), s = Math.sin(a[i + 6]); if (Math.abs(dx * c - dz * s) < a[i + 3] + r && Math.abs(dx * s + dz * c) < a[i + 5] + r) return true; } return false; }) && !C.solid(x, y + 1, z, -r);
    C.town = async () => { const L = await import('/js/world2/resort/land.js'), {along} = await import('/js/world2/resort/net.js'), at = (s, q, o = 0) => { const c = along(s, Math.max(0, Math.min(s.length, q))), l = Math.hypot(c.dx, c.dz) || 1; return {x: c.x - c.dz / l * o, y: c.y, z: c.z + c.dx / l * o, ux: c.dx / l, uz: c.dz / l}; }; return {L, at, streets: L.streets}; };
    // Views of resort_views.json; `walk`: heights above the floor of the town.
    C.eye = v => v.walk ? [v.p[0], C.floor(v.p[0], v.p[2]) + v.p[1], v.p[2], v.p[3], C.floor(v.p[3], v.p[5]) + v.p[4], v.p[5]] : v.p;
})()"""
# The car waits high above the map while the player walks (H.foot leaves it 40 m to the south, where a stair may be).
MOVE = bc.MOVE + """;(() => { const foot = M.foot, park = H.b; M.foot = (...a) => { foot(...a); park.position.y += 160; park.previousPosition.copy(park.position); park.aabbNeedsUpdate = true; park.sleep(); }; })()"""


def session(a, profile, query=FLAG, viewport=(480, 222), help=True, main=False):
    ctx, page, errors, cdp = tc.open_page(a.browser, a.url, profile, query=query, viewport=viewport, serve=old_files() if main else None)
    bc.preset(page, profile)
    page.evaluate(bc.tb.SETUP)
    if help:
        page.evaluate(HELP)
    return ctx, page, errors, cdp


# ---- rs1
STATE = (bc.STATE.replace('near = [340, 1460, 1800, 2470]', 'near = [-1900, -900, -800, 700]').replace("[k, b, s] of [['bay', near, 6]", "[k, b, s] of [['west', near, 7]")
         .replace("['bay', 900, 2130, 1.7]", "['west', -1500, -60, 2]").replace('[[905, 2060], [700, 1980], [1220, 2080], [905, 2330], [96, 24]]', '[[-1430, 6], [-1520, -330], [-1380, 280], [-1200, 200], [-1000, 900], [96, 24]]')
         .replace("out.towns =", "const R = await import('/js/world2/roads.js'); out.roads = h(new TextEncoder().encode(JSON.stringify([R.ROADS2, R.JUNCTIONS]))); let n = 0; __VH.scene.traverse(() => n++); out.sceneObjects = n; out.bodies = __VH.physicsWorld.bodies.length; out.towns ="))


def rs1(a, profile):
    rows, files = {}, {}
    for side, query in (('head', '?world=2'), ('main', '?world=2'), ('resort0', '?world=2&resort=0'), ('world1', '?world=1&resort=1')):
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
                ctx, page, errors, cdp = session(a, profile, query, help=False, main=side == 'main')
                rows[side] = dict(**page.evaluate(STATE), files=len(set(seen)), errors=errors[:2])
        finally:
            a.browser.new_context = new
        files[side] = sum('/resort/' in u for u in seen)
        ctx.close()
    ctx, page, errors, _ = session(a, profile)
    flagged = page.evaluate('() => !!__VH.world2.resort && __VH.world2.PLACES.teleports.some(t => t.id === "RESORT")')
    ctx.close()
    different = sorted({k for side in ('head', 'resort0') for k in rows['main'] if rows[side][k] != rows['main'][k]})
    return not different and not any(files.values()) and flagged and not errors, dict(different=different, sample=[(rows['head'][k], rows['main'][k]) for k in different[:3]], townFilesLoaded=files, main=rows['main'], flagLoads=flagged, errors=errors[:3])


def rs1heap(a, profile):
    heaps = dict(head=[], main=[])
    for side in ('main', 'head', 'head', 'main', 'main', 'head', 'head', 'main'):
        ctx, page, _, cdp = session(a, profile, '?world=2', help=False, main=side == 'main')
        page.evaluate(STATE)
        heaps[side].append(min(heap(page, cdp)['total'] for _ in range(3)) / MIB)
        ctx.close()
    delta = round(median(heaps['head']) - median(heaps['main']), 3)
    return abs(delta) <= 0.05, dict(heapDeltaMiB=delta, heapMiB={k: [round(x, 3) for x in v] for k, v in heaps.items()})


# ---- rs3: the chassis tells every contact with the town. Steered at a point ahead, as RIDE of bay_check.py.
RIDE = """async ([part, parts]) => {
    const {world2: w, INPUT} = __VH, b = H.b, out = [], {L, at, streets} = await C.town(), jobs = streets.map((s, i) => ({s, i})).filter(({s}) => !['step', 'pier', 'mole'].includes(s.k)); let hits = [];
    const hear = e => { const o = e.body; if (o && (o.resortIndex !== undefined)) { const p = e.contact, q = p.bi === b ? p.ri : p.rj; hits.push([+(b.position.x + q.x).toFixed(1), +(b.position.y + q.y).toFixed(1), +(b.position.z + q.z).toFixed(1)]); } }; b.addEventListener('collide', hear);
    const all = jobs.flatMap(j => [1, -1].map(dir => ({...j, dir})));
    for (const {s, i, dir} of all.filter((_, k) => k % parts === part)) {
        const coast = s.n === 'coastN' || s.n === 'coastS', long = s.length, fast = coast || s.k === 'prom' ? 14 : s.k === 'main' ? 11 : 8.5, off = coast ? 2 : s.k === 'main' ? 1.2 : s.k === 'prom' ? 1.9 : s.k === 'mole' ? 0 : 0.35;
        const P = u => { const c = at(s, dir > 0 ? u : long - u, dir * off); return [c.x, c.z, dir * c.ux, dir * c.uz, c.y]; };
        let u = 5, [x, z, ux, uz, y] = P(u); M.car(x, z, Math.atan2(ux, uz), 7, w.deckHeightAt(x, z, y + 0.3) ?? y); hits = []; let n = 0, slow = 99, gap = 0, where = null, stuck = null, inside = null, wide = 0;
        while (u < long - 6 && n++ < 13000) {
            INPUT.forward = b.velocity.length() < fast; H.step();
            for (let k = 0; k < 6 && u < long - 6; k++) { const p = P(u), q = (b.position.x - p[0]) * p[2] + (b.position.z - p[1]) * p[3]; if (q <= 0) break; u += Math.max(0.05, q); }
            const p = P(u + 4), yaw = Math.atan2(p[0] - b.position.x, p[1] - b.position.z), k = Math.hypot(b.velocity.x, b.velocity.z), here = P(u);
            // Heading set by hand, pitch and roll left to the wheels.
            const f = b.quaternion.vmult(new b.position.constructor(0, 0, 1)), now = Math.atan2(f.x, f.z), d = Math.atan2(Math.sin(yaw - now), Math.cos(yaw - now)), turn = new b.quaternion.constructor(0, Math.sin(d / 2), 0, Math.cos(d / 2)); turn.mult(b.quaternion, b.quaternion); b.angularVelocity.y = 0; b.velocity.x = Math.sin(yaw) * k; b.velocity.z = Math.cos(yaw) * k;
            wide = Math.max(wide, Math.hypot(b.position.x - here[0], b.position.z - here[1]));
            if (n > 60) { if (k < slow) { slow = k; stuck = [+b.position.x.toFixed(1), +b.position.z.toFixed(1)]; } const g = w.deckHeightAt(b.position.x, b.position.z, here[4] + 0.6) ?? w.heightAt(b.position.x, b.position.z), e = Math.abs(H.tire() - g); if (e > gap) { gap = e; where = [+b.position.x.toFixed(1), +b.position.z.toFixed(1), +H.tire().toFixed(2), +g.toFixed(2)]; } if (!inside && C.solid(b.position.x, b.position.y, b.position.z, 0.3)) inside = [+b.position.x.toFixed(1), +b.position.z.toFixed(1)]; }
            if (n % 400 === 0) await C.wait(0);
        }
        out.push({id: (s.n || s.k + i) + (dir > 0 ? '+' : '-'), metres: Math.round(long), done: u >= long - 6, slow: +slow.toFixed(1), stuck: slow < 3 ? stuck : 0, gap: +gap.toFixed(2), where: gap > 0.35 ? where : 0, inside, wide: +wide.toFixed(1), hits: hits.length, at: hits.slice(0, 2)});
    }
    M.stop(); b.removeEventListener('collide', hear); return out;
}"""


def rs3(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(RIDE, [part, parts])
    ctx.close()
    bad = [q for q in r if not q['done'] or q['slow'] < 3 or q['gap'] > 0.35 or q['inside'] or q['hits']]
    return bool(r) and not bad and not errors, dict(part=a.part, bad=bad, runs=len(r), metres=sum(q['metres'] for q in r), worstGap=max(q['gap'] for q in r), slowest=min(q['slow'] for q in r), errors=errors[:3])


# ---- rs4
STAIRS = """async ([part, parts]) => {
    const {world2: w, PLAYER, INPUT} = __VH, {at, streets, L} = await C.town(), out = {walks: 0, low: 9, bad: [], cars: 0, noRoom: 0, got: []}, b = H.b;
    const list = streets.map((s, i) => ({s, i})).filter(({s}) => s.k === 'step');
    for (const {s, i} of list.filter((_, k) => k % parts === part)) {
        const N = Math.max(2, Math.ceil(s.length / 2.5)), pts = Array.from({length: N + 1}, (_, k) => { const c = at(s, 0.6 + (s.length - 1.2) * k / N, 0.72); /* beside the stone in the middle */ return [c.x, c.z, c.y]; });
        for (const P of [pts, pts.slice().reverse()]) { const r = M.walk(P, P[0][2], null, 60 * (8 + s.length)); out.walks++; out.low = Math.min(out.low, r.low); if (!r.done || r.low < -0.5 || Math.abs(r.end[1] - P.at(-1)[2]) > 0.8) out.bad.push([i, P === pts ? 'up' : 'down', r, P.at(-1).map(v => +v.toFixed(1))]); }
        // A car sent at each end from the street before it.
        for (const e of [0, 1]) {
            const c = at(s, e ? s.length : 0), d = e ? 1 : -1; let start = null; for (const back of [7, 5.5, 4.2]) { const x = c.x + d * c.ux * back, z = c.z + d * c.uz * back, y = w.deckHeightAt(x, z, c.y + 0.8); if (y !== null && Math.abs(y - c.y) < 1.4 && C.free(x, y + 0.2, z, 0.9)) { start = [x, z, y]; break; } }
            if (!start) { out.noRoom++; continue; }
            const yaw = Math.atan2(c.x - start[0], c.z - start[1]); M.car(start[0], start[1], yaw, 11, start[2]); out.cars++; let far = 0, edge = 0; while (edge < 26) { const q = at(s, e ? s.length - edge : edge); if (L.net.depth(q.x, q.z, j => j < streets.length && ['step', 'mole', 'pier'].includes(streets[j].k)) <= -0.7) break; edge += 0.3; }
            for (let k = 0; k < 150; k++) { INPUT.forward = true; H.step(); const q = -((b.position.x - c.x) * d * c.ux + (b.position.z - c.z) * d * c.uz), side = Math.abs((b.position.x - c.x) * c.uz - (b.position.z - c.z) * c.ux); if (side < 3 && q > far && (q < edge || L.net.owner(b.position.x, b.position.z)?.id === i)) far = q; }
            if (far > edge + 2.2) out.got.push([i, e, +far.toFixed(1), +edge.toFixed(1), +c.x.toFixed(1), +c.z.toFixed(1)]);
        }
        await C.wait(0);
    }
    M.stop(); out.gotCount = out.got.length; out.badCount = out.bad.length; out.got = out.got.slice(0, 12); out.bad = out.bad.slice(0, 8); return out;
}"""


def rs4(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(STAIRS, [part, parts])
    ctx.close()
    return r['walks'] > 0 and not r['badCount'] and not r['gotCount'] and not errors, dict(part=a.part, **r, errors=errors[:3])


# ---- rs5
WALLS = """async ([part, parts, every]) => {
    const {world2: w, PLAYER, INPUT} = __VH, P = PLAYER.body.position, b = H.b.position, S = w.resort.plan.shields, out = {foot: 0, car: 0, entered: []}; let n = 0;
    for (let k = 0; k < S.length; k += 17 * every) {
        if (n++ % parts !== part) continue;
        for (let i = k + 5, t = 0; i < k + 17 && t < 1; i += 3) {
            // From the middle of a side, 3 m and 7 m before it, on ground that is free and level with the foot of the wall.
            const nx = S[i], nz = S[i + 1], c = S[i + 2] - (nx * S[k] + nz * S[k + 1]), wx = S[k] + nx * c, wz = S[k + 1] + nz * c, far = o => { const x = wx + nx * o, z = wz + nz * o, y = w.deckHeightAt(x, z); return y !== null && y > S[k + 3] - 0.5 && y < S[k + 4] - 2 && C.free(x, y + 0.2, z, o > 5 ? 1 : 0.45) ? [x, z, y] : null; }, yaw = Math.atan2(-nx, -nz), a = far(2.6), d = far(6.5);
            if (a) { t++; M.foot(a[0], a[1], yaw + 0.25, a[2]); out.foot++; for (let q = 0; q < 80; q++) { H.step(); if (C.solid(P.x, P.y - 0.4, P.z, 0.06)) { out.entered.push([k / 17, 'foot', +P.x.toFixed(1), +P.z.toFixed(1)]); break; } } }
            if (d) { M.car(d[0], d[1], yaw + 0.3, 18, d[2]); out.car++; for (let q = 0; q < 70; q++) { INPUT.forward = true; H.step(); if (C.solid(b.x, b.y, b.z, 0.12)) { out.entered.push([k / 17, 'car', +b.x.toFixed(1), +b.z.toFixed(1)]); break; } } }
        }
        if (n % 40 === 0) await C.wait(0);
    }
    M.stop(); return out;
}"""


def rs5(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(WALLS, [part, parts, 3])
    ctx.close()
    return r['foot'] >= 40 and r['car'] >= 15 and not r['entered'] and not errors, dict(part=a.part, foot=r['foot'], car=r['car'], entered=len(r['entered']), at=r['entered'][:8], errors=errors[:3])


# ---- rs7
SWIM = """async () => {
    const {world2: w, PLAYER, STATE, INPUT} = __VH, {at, streets, L} = await C.town(), P = PLAYER.body.position, out = {runs: [], quay: []}, bad = [], name = n => streets.find(s => s.n === n);
    const go = (id, pts, y, test) => { let wet = 0; const old = H.step; H.step = (...a) => { old(...a); const q = w.waterAt(P.x, P.z); if (q && P.y - 1.22 < q.level - 0.3) wet++; }; const r = M.walk(pts, y, () => -99, 5200); H.step = old; const ok = test(r, wet); out.runs.push([id, r.done, r.end, wet]); if (!ok) bad.push([id, r, wet]); };
    // Up the two slips, from the middle of the harbour.
    for (const n of ['slipN', 'slipS']) { const s = name(n), up = [1.02, 0.8, 0.5, 0.2, 0].map(t => { const c = at(s, s.length * t); return [c.x, c.z]; }); go(n + ' out', [[-1560, -30], ...up], -1.2, (r, wet) => r.done && r.end[1] > 2.4 && wet > 60); go(n + ' in', [...up.slice().reverse(), ...(n === 'slipN' ? [[-1525, -118], [-1560, -100]] : [[-1520, 45], [-1545, 30]])], 2.9, (r, wet) => r.done && r.end[1] < 0 && wet > 60); }
    // The two beaches: down the sand into the sea, 60 m out and back; and by the mouth of the harbour out to sea and back.
    const B = {south: [[-1586, 312], [-1606, 320], [-1636, 346], [-1690, 352]], north: [[-1592, -520], [-1612, -524], [-1640, -530], [-1690, -535]]};
    for (const [id, p] of Object.entries(B)) { const y = C.floor(...p[0]); go(id + ' beach out', p, y, (r, wet) => r.done && wet > 60); go(id + ' beach in', p.slice().reverse(), -1.2, (r, wet) => r.done && r.end[1] > 0.2 && wet > 60); }
    go('mouth out', [[-1600, -30], [-1690, -36], [-1760, -36]], -1.2, (r, wet) => r.done && wet > 200); go('mouth in', [[-1760, -36], [-1690, -36], [-1600, -30]], -1.2, (r, wet) => r.done && wet > 200);
    // Quays, moles and jetties: a swimmer cannot get under or through them.
    for (let k = 0; k < 30; k++) { const s = k < 18 ? name('prom') : k < 24 ? name('moleN') : name('moleS'), u = k < 18 ? (k + 0.5) / 18 : ((k - 18) % 6 + 0.5) / 6, c = at(s, s.length * u), dx = -1590 - c.x, dz = -30 - c.z, l = Math.hypot(dx, dz), x = c.x + dx / l * (s.half + 6), z = c.z + dz / l * (s.half + 6); if (!w.waterAt(x, z) || L.floorAt(x, z) !== null || !C.free(x, -1, z, 0.5)) continue; M.foot(x, z, Math.atan2(-dx, -dz), -1.2); let deep = 0; for (let q = 0; q < 150; q++) { H.step(); const o = L.surfaceAt(P.x, P.z); if (o !== null && o > 1 && P.y - 1.22 < o - 1.2 && C.solid(P.x, P.y, P.z) || (L.net.depth(P.x, P.z) > 1.2 && P.y - 1.22 < 1)) deep++; } out.quay.push(deep); if (deep) bad.push(['quay', k, +P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1), deep]); }
    // Far out: the swimmer is held inside the open water of the town.
    M.foot(-1900, -30, -Math.PI / 2, -1.2); for (let q = 0; q < 900; q++) H.step(); out.farthest = +P.x.toFixed(1); if (P.x < -1960 || !Number.isFinite(P.y)) bad.push(['held', P.x]);
    out.landing = w.resort ? L.landing(-1700, -30) : null; M.stop(); out.quay = out.quay.length; return {...out, bad};
}"""


def rs7(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    page.evaluate(MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(SWIM)
    ctx.close()
    return not r['bad'] and r['quay'] >= 12 and not errors, dict(**r, errors=errors[:3])


# ---- rs8: STILLS of bay_check.py on this town; LOOP: [kind, ms per frame, part, parts].
STILLS = bc.STILLS.replace('[x, y, z] = p;', '[x, y, z] = C.eye(p);')
LOOP = """async ([kind, dtMs, part, parts]) => {
    const {world2: w, STATE, CAM, PLAYER, renderer, camera} = __VH, gl = renderer.getContext(), {L, at, streets} = await C.town(), by = (n, rev) => { const s = streets.find(s => s.n === n), a = Array.from({length: Math.ceil(s.length / 4) + 1}, (_, i) => { const c = at(s, i * 4); return [c.x, c.z, c.y]; }); return rev ? a.reverse() : a; };
    // Through all quarters: coast road, white village, east side, cathedral square, hill town, harbour front, moles.
    const PATH = {car: [...by('coastN').slice(-40), ...by('mainN'), ...by('mainE'), ...by('mainS'), ...by('endsS', true), ...by('ring1', true), ...by('link2', true), ...by('prom', true).filter(p => p[1] < 40), ...by('moleN')],
        foot: [...by('white3'), ...by('white1').slice(10, 50), ...streets.filter(s => s.k === 'step').slice(8, 11).flatMap(s => Array.from({length: Math.ceil(s.length / 2)}, (_, i) => { const c = at(s, i * 2); return [c.x, c.z, c.y]; }))],
        boat: [[-1520, -30, 0], [-1600, -40, 0], [-1700, -36, 0], [-1780, -60, 0], [-1740, -260, 0], [-1720, -420, 0], [-1690, -540, 0], [-1780, -420, 0], [-1800, 0, 0], [-1730, 260, 0], [-1690, 340, 0]]}[kind];
    const S0 = [0]; for (let i = 1; i < PATH.length; i++) { const d = Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]); S0.push(S0[i - 1] + (d > 40 && kind !== 'boat' ? 0.01 : d)); }
    const pos = u => { let i = 1; while (i < S0.length - 1 && S0[i] < u) i++; const a = PATH[i - 1], b = PATH[i], l = S0[i] - S0[i - 1] || 1, t = Math.min(1, (u - S0[i - 1]) / l); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1]), a[2] + (b[2] - a[2]) * t]; };
    const v = {car: 20, foot: 8, boat: 16}[kind], long = S0.at(-1), u0 = long * part / parts, u1 = long * (part + 1) / parts, out = {kind, metres: Math.round(u1 - u0), frames: 0, nonFinite: 0, black: 0, worstBlack: 0, glErrors: 0, cameraInside: 0, jumps: 0, flashes: 0, worstFlash: 0, sample: []}, light = [];
    let [x, z] = pos(u0); await C.enter(x, z); if (kind !== 'boat') { kind === 'car' ? M.car(x, z, pos(u0)[2], v, pos(u0)[3]) : M.foot(x, z, pos(u0)[2], pos(u0)[3]); M.stop(); } CAM.initialized = false;
    for (let u = u0, k = 0; u < u1; u += v * dtMs / 1000, k++) {
        const [x, z, yaw, h] = pos(u), y = kind === 'boat' ? 0 : w.deckHeightAt(x, z, h + 0.4) ?? h, t = u / v; C.hour(14 + 8 * ((u - u0) / (u1 - u0)));
        if (kind === 'car') { const b = H.b; b.position.set(x, y + 0.8, z); b.quaternion.setFromEuler(0, yaw, 0); b.velocity.set(v * Math.sin(yaw), 0, v * Math.cos(yaw)); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true; }
        else { PLAYER.body.position.set(x, y + 1.4, z); PLAYER.body.velocity.setZero(); PLAYER.heading = yaw; PLAYER.body.aabbNeedsUpdate = true; }
        CAM.yaw = yaw + 0.6 * Math.sin(t * 0.7); CAM.lastInput = STATE.time; S.bad = 0;
        if (kind === 'boat') { w.update(x, z, dtMs / 1000); const a = yaw + 1.3 * Math.sin(t * 0.25); camera.position.set(x, 2.6 + Math.sin(t) * 0.4, z); camera.lookAt(x + Math.sin(a) * 20, 6, z + Math.cos(a) * 20); camera.updateMatrixWorld(true); S.draw(); } else S.tick(dtMs);
        const lit = () => { let sum = 0; for (let j = 0; j < S.px.length; j += 16) sum += S.px[j] + S.px[j + 1] + S.px[j + 2]; return sum / (S.px.length / 16) / 765; }, black = S.black(); light.push(lit());
        // A jump in brightness: the same view drawn again has to look the same. A lamp or an awning close to the camera does, a broken frame does not.
        if (k && Math.abs(light[k] - light[k - 1]) > 0.06) { S.draw(); S.black(); const f = Math.abs(lit() - light[k]); out.jumps++; out.worstFlash = Math.max(out.worstFlash, +f.toFixed(3)); if (f > 0.02) { out.flashes++; if (out.sample.length < 9) out.sample.push(['flash', k, +f.toFixed(3), +light[k].toFixed(3), +light[k - 1].toFixed(3)]); } }
        out.frames++; out.worstBlack = Math.max(out.worstBlack, +black.toFixed(3)); if (gl.getError()) out.glErrors++; if (S.bad) out.nonFinite++; if (black >= 0.25) out.black++;
        const p = camera.position, inside = kind !== 'boat' && C.solid(p.x, p.y, p.z, 0.05); if (inside) out.cameraInside++;
        if ((S.bad || black >= 0.25 || inside) && out.sample.length < 6) out.sample.push([Math.round(u), +x.toFixed(1), +z.toFixed(1), +black.toFixed(3), S.bad, inside ? 'inside' : '']);
        if (k % 8 === 0) await C.wait(0);
    }
    M.stop(); return out;
}"""


def rs8(a, profile):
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


# ---- rs9
BUDGET = bc.BUDGET.replace('w.bay', 'w.resort').replace('const [i, v] of', 'let [i, v] of').replace('C.view(v)', 'C.view(v = C.eye(v))')
APPEAR = (bc.APPEAR.replace('w.bay', 'w.resort').replace('camera.position.set(P.x, 40, P.z - 10); camera.lookAt(905, 60, 2050);', 'const inside = P.x < -1200; camera.position.set(P.x + 6, inside ? P.y + 3 : 70, P.z + 4); camera.lookAt(-1430, inside ? P.y : 25, -30);')
          .replace('P.set(905, 45, 200); w.prime(905, 200);', 'P.set(-150, 45, -30); w.prime(-150, -30);').replace('P.set(905, 45, 420);', 'P.set(-420, 45, -30);').replace('P.set(905, 12, 2020);', 'P.set(-1440, 4.2, 14);'))
# The atlas: one array texture; its texels in units of 1024 x 1024 (three such are allowed).
LIMIT = dict(PHONE_LOW=(90, 260000), other=(90, 550000))


def rs9(a, profile):
    calls, triangles = LIMIT.get(profile, LIMIT['other'])
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = session(a, profile, viewport=(844, 390))
    r = page.evaluate(BUDGET, list(VIEWS.values())[part::parts])
    ctx.close()
    names = list(VIEWS)[part::parts]
    for n, v in zip(names, r['rows']):
        v['name'] = n
    worst = dict(calls=max(v['calls'] for v in r['rows']), triangles=max(v['triangles'] for v in r['rows']))
    ok = worst['calls'] <= calls and worst['triangles'] <= triangles and not r['dropped'] and r['atlases'] <= 3 and (r['atlas'] / 1024) ** 2 <= 3 and not errors
    top = sorted(r['rows'], key=lambda v: -v['triangles'])[:5] + sorted(r['rows'], key=lambda v: -v['calls'])[:3]
    return ok, dict(part=a.part, limit=[calls, triangles], worst=worst, views=len(r['rows']), top=[[v['name'], v['calls'], v['triangles'], v['near'], v['sectors']] for v in top], atlas=dict(arrays=r['atlases'], of1024=round((r['atlas'] / 1024) ** 2, 2)), woodsLeftFar=r['overflow'], droppedBodies=r['dropped'], planMs=round(r['planMs']), worker=r['worker'], errors=errors[:3])


def rs9heap(a, profile):
    ctx, page, errors, cdp = session(a, profile, viewport=(844, 390))
    page.evaluate('C.leave()')
    for _ in range(2):
        page.evaluate('C.enter()')
        page.evaluate('C.leave()')
    before, there, gone = heap(page, cdp)['total'], [], []
    for _ in range(4):
        page.evaluate('C.enter()')
        there.append(heap(page, cdp)['total'])
        page.evaluate('C.leave()')
        gone.append(heap(page, cdp)['total'])
    mem = dict(residentMiB=round((median(there) - before) / MIB, 2), afterMiB=round((median(gone) - before) / MIB, 3), visits=[round((x - before) / MIB, 3) for x in gone])
    ctx.close()
    return mem['residentMiB'] <= 45 and mem['afterMiB'] <= 0.25 and not errors, dict(heap=mem, errors=errors[:3])


def rs9show(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(480, 222))
    show = page.evaluate(APPEAR)
    ctx.close()
    return show['maxSliceMs'] <= 4 and show['hitchMs'] <= 100 and show['nearHitchMs'] <= 100 and not errors, dict(show=show, errors=errors[:3])


def rs9load(a, profile):
    """Work of the page's main thread in installWorld2 (planning at load) with and without the flag, from a CPU profile;
    the town itself is planned in a worker. Also the time from the start of the page until the player can move."""
    rows = dict(flag=[], main=[])
    for side in ('main', 'flag', 'flag', 'main', 'main', 'flag'):
        ctx = a.browser.new_context(viewport=dict(width=320, height=148), device_scale_factor=1, has_touch=True, is_mobile=True)
        page = ctx.new_page()
        cdp = ctx.new_cdp_session(page)
        cdp.send('Profiler.enable')
        cdp.send('Profiler.start')
        page.goto(a.url + (FLAG if side == 'flag' else '?world=2'))
        page.wait_for_function('window.__VH && __VH.world2', timeout=120000)
        ready = page.evaluate('async () => { await __VH.world2.ready; return performance.now(); }')
        prof = cdp.send('Profiler.stop')['profile']
        nodes, below, ms = {n['id']: n for n in prof['nodes']}, set(), 0
        todo = [i for i, n in nodes.items() if n['callFrame']['functionName'] == 'installWorld2']
        while todo:
            i = todo.pop()
            below.add(i)
            todo += nodes[i].get('children', [])
        for i, d in zip(prof['samples'], prof['timeDeltas']):
            ms += d / 1000 if i in below else 0
        rows[side].append((round(ms), round(ready), page.evaluate('() => __VH.world2.resort ? __VH.world2.resort.stats.planMs : 0') if side == 'flag' else 0))
        ctx.close()
    mid = lambda side, k: sorted(r[k] for r in rows[side])[1]
    ratio = mid('flag', 0) / max(1, mid('main', 0))
    return ratio <= 1.6, dict(planMs=dict(flag=mid('flag', 0), main=mid('main', 0), ratio=round(ratio, 2)), workerPlanMs=mid('flag', 2), playableMs=dict(flag=mid('flag', 1), main=mid('main', 1)), rows=rows)


def cost(a, profile):
    pages = {}
    for side in ('demo', 'resort'):
        ctx, page, errors, _ = cc.session(a, profile, viewport=(844, 390), baseline=True, old=cc.OLD) if side == 'demo' else session(a, profile, viewport=(844, 390))
        page.evaluate('C.enter(-60, -45)' if side == 'demo' else 'C.enter()')
        page.evaluate('C.hour(17.6)')
        pages[side] = (ctx, page, errors)
    part, parts = map(int, a.part.split('/'))
    names = list(VIEWS)[part::parts]
    one = """async ([v, n]) => { const {renderer} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), ms = []; S.scan = false; await C.view(C.eye(v)); S.draw(); S.draw();
        for (let i = 0; i < n; i++) { const t = performance.now(); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); } return ms.sort((a, b) => a - b)[n >> 1]; }"""
    # Every view once, then the four slowest again and again, in turn with the demo block.
    see = lambda n, k: pages['resort'][1].evaluate(one, [VIEWS[n], k])
    first = {n: see(n, 3) for n in names}
    slow = sorted(names, key=lambda n: -first[n])[:4]
    rows = dict(demo=[], resort=[])
    for _ in range(a.rounds):
        rows['demo'].append(pages['demo'][1].evaluate(cc.COST, [cc.VIEWS, 5]))
        rows['resort'].append([see(n, 5) for n in slow])
    med = {k: [round(sorted(r[i] for r in v)[len(v) // 2], 1) for i in range(len(v[0]))] for k, v in rows.items()}
    errors = [e for p in pages.values() for e in p[2]]
    for p in pages.values():
        p[0].close()
    ratio = max(med['resort']) / max(med['demo'])
    return ratio <= 2 and not errors, dict(part=a.part, ratio=round(ratio, 3), worstDemo=max(med['demo']), worstResort=max(med['resort']), views=len(names), slowest=dict(zip(slow, med['resort'])), errors=errors[:3])


TRIP = bc.TRIP.replace("name === 'bay' ? w.bay ?", "name === 'resort' ? w.resort ?").replace('w.bay', 'w.resort')


def rs9leak(a, profile):
    def cycles(query, main):
        ctx, page, errors, cdp = session(a, profile, query, viewport=(320, 148), help=False, main=main)
        for _ in range(4):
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
    ok = all(r[0] == b['before'] for r in b['rows']) and median(net) <= 0.25 and b['inside']['geometries'] > b['before']['geometries'] + 10 and not b['errors']
    return ok, dict(cycles=len(net), netHeapMiB=net, before=b['before'], inside=b['inside'], after=b['rows'][-1][0], errors=b['errors'])


GATES = dict(rs1=rs1, rs1heap=rs1heap, rs3=rs3, rs4=rs4, rs5=rs5, rs7=rs7, rs8=rs8, rs9=rs9, rs9heap=rs9heap, rs9show=rs9show, rs9load=rs9load, rs9leak=rs9leak, cost=cost)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(GATES))
    p.add_argument('--part', default='0/1')
    p.add_argument('--what', default='stills,car,foot,boat')
    p.add_argument('--rounds', type=int, default=3)
    p.add_argument('--cycles', type=int, default=10)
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
