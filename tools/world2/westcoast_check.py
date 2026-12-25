"""T-040 stage 1: browser gates of the ?west=1 city (the plan itself: westcoast_check.mjs, Node).
The gates, their page scripts and their limits are those of tokyo_check.py; only what is about the place is written here.
Run at the repository root, Playwright 1.55.0. Software renderer: frame times are only compared with each other.

wt1     flag off: files, terrain, water, floors, roads, minimap, towns, draw calls and heap as BASE (main).
wt3     every street, avenue and joint with the island's roads driven both ways: arrives, no contact, wheels on the floor (--part).
wt4     pavements, promenade, piers, terrace and the steps up to the houses' doors walked: no fall, no invisible wall (--part).
wt5     houses and landmarks stop a runner and a car; the following camera never stands in one (--part).
wt7     water: into the sea from the beach and out, in and out of the villas' pools and the fountain.
wt8     0 black, non-finite or flickering frames: stills day to night, a drive, a walk, a trip along the coast (--part, --what).
wt9     draw calls and triangles of every view, day and night; no block left out for want of room (--part).
wt9heap heap of the city on top of the rest, leaving gives it back (three rounds).
wt9show travel by the menu: time to a playable city, slices, hitches.
wt9leak leave/return cycles give back every body, geometry and texture.
all     cbd, bay, resort, tokyo and west together: budgets and heap (reported).
shots   the views of westcoast_views.json, day and night, into --out (--part, --view).
Usage: python3 tools/world2/westcoast_check.py [--only wt3,wt4] [--part 0/4] [PROFILE ...]   (default PHONE_MED)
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
import threading

from playwright.sync_api import sync_playwright
import resort_check as rc
import tokyo_check as t
from expand_check import heap
from hw2_check import Quiet

FLAG, VIEWS = '?world=2&west=1', json.loads((Path(__file__).parent / 'westcoast_views.json').read_text())
_base = subprocess.run(['git', 'merge-base', 'HEAD', 'origin/main'], capture_output=True, text=True).stdout.strip()


def city(text):
    """A page script of the Tokyo gates, for this city."""
    for a, b in (('/js/world2/tokyo/', '/js/world2/westcoast/'), ('tokyo', 'west'), ('x = 800, z = -1195', 'x = 1172, z = 948')):
        text = text.replace(a, b)
    return text


# The gates of tokyo_check.py with this city's flag, views and page scripts.
t.BASE, t.FLAG, t.VIEWS, t.HERE = _base or 'origin/main', FLAG, VIEWS, ['west', 1172, 948, 9]
t.HELP, t.RIDE, t.BUDGET, t.ARRIVE, t.TRIP, t.city = city(t.HELP), city(t.RIDE), city(t.BUDGET), city(t.ARRIVE), city(t.TRIP), lambda text: text.replace('resort', 'west')
t.session.__defaults__ = (FLAG,) + t.session.__defaults__[1:]      # its own flag is the default there
assert '/js/world2/westcoast/net.js' in t.HELP and 'x = 1172' in t.HELP and 'westIndex' in t.RIDE and 'w.west' in t.BUDGET + t.ARRIVE + t.TRIP and 'tokyo' not in t.HELP + t.RIDE + t.TRIP
# Narrow streets are driven in the middle of what the parked cars leave free.
t.RIDE = t.RIDE.replace('off = s.half > 6 ? 2.2 : 0.6', 'off = s.half > 6 ? 2.2 : 0.4 - dir * N.parkSide(s)').replace('{L, at, streets}', '{L, N, at, streets}')
assert 'N.parkSide' in t.RIDE
_a, _b = t.LOOP.index('const PATH = {car:'), t.LOOP.index('const S0 = [0]')
t.LOOP = city(t.LOOP[:_a]) + """const PATH = {car: [...by('sunset', 0, 0.75), ...by('cable', 1, 0), ...by('coast', 0.35, 0.8)],
        foot: [...by('s13', 1, 0), ...by('s37', 0, 1), ...by('s2', 0.1, 0.8)],
        boat: [[2080, 1520, 0], [2190, 1330, 0], [2230, 1150, 0], [2150, 1000, 0], [2090, 850, 0], [2060, 640, 0], [2010, 470, 0], [1990, 330, 0]]}[kind];
    """ + city(t.LOOP[_b:])
_a, _b = t.WALK.index('const named = '), t.WALK.index('for (const [id, pts] of Object.entries(named))')
t.WALK = city(t.WALK[:_a]) + """const ox = L.PIERS[0], X = (p, u, v = 0) => [p.a[0] + p.t[0] * u - p.t[1] * v, p.a[1] + p.t[1] * u + p.t[0] * v], line = (p, u0, u1, v = 0) => Array.from({length: 13}, (_, i) => X(p, u0 + (u1 - u0) * i / 12, v)), prom = []; for (let z = 870; z < 1530; z += 6) prom.push([L.sandX(z) - 1.7, z]);
        const named = {pier: [...line(L.PIERS[0], -3, L.PIERS[0].len, 0), ...line(L.PIERS[1], 1.5, 5, 0)], pierBack: [...line(L.PIERS[1], 5, 1.5, 0), ...line(L.PIERS[0], L.PIERS[0].len, -3, 0)], jetty0: line(L.PIERS[2], -1, L.PIERS[2].len - 11), jetty1: line(L.PIERS[3], -1, L.PIERS[3].len - 2), jetty2: line(L.PIERS[4], -1, L.PIERS[4].len - 9), promenade: prom};
        """ + city(t.WALK[_b:]).replace('M.stop(); out.metres', """void 0;
    // From the pavement up the stoop, over the porch to the door: every --every th house that has steps.
    out.doors = 0; const H = (await import('/js/world2/westcoast/plan.js')).loadPlan().houses.filter(h => h.entry && h.entry.stair); for (let i = part; i < H.length; i += parts * 9) {
        const h = H[i], e = h.entry, S = e.stair, c = Math.cos(h.ry), s = Math.sin(h.ry), W = (u, v) => [h.x + u * c + v * s, h.z - u * s + v * c], pts = [W(S.x, S.z1 + 1.1), W(S.x, S.z0 - 0.2), W(e.door, Math.min(0.75, S.z0 - 0.2))];
        const r = M.walk(pts, L.floorAt(...pts[0]) ?? h.y + S.y1, null, 700); out.doors++; const up = r.end[1] - h.y; if (Math.hypot(r.end[0] - pts[2][0], r.end[2] - pts[2][1]) > 1.7 || Math.abs(up) > 0.6 || r.low < -0.5) out.bad.push(['door', h.id, h.kit, +up.toFixed(2), r]); if (out.doors % 10 === 0) await C.wait(0);
    }
    M.stop(); out.metres""", 1)
# The parked cable car stands in one lane of its street: drive round it, between it and the kerb.
_a = 'const c = at(s, dir > 0 ? u : long - u, dir * off);'
assert t.RIDE.count(_a) == 1
t.RIDE = t.RIDE.replace(_a, "const q0 = dir > 0 ? u : long - u, by = s.id === 'cable' && dir < 0 ? Math.max(0, Math.min(1, (22 - Math.abs(q0 - 640)) / 12)) * 2.6 : 0, c = at(s, q0, dir * (off + by));")
# The spec limits phones (and tablets are held to the same); a desktop is measured and reported only.
t.LIMIT = {**t.LIMIT, 'DESKTOP_HIGH': (10 ** 6, 10 ** 9)}
# In a sharp corner the point beside the street jumps past the car: then it moves on by itself (`wide` still tells how far off it was).
_a = 'if (q <= 0) break; u +='
assert t.RIDE.count(_a) == 1 and t.RIDE.count('let n = 0, slow = 99,') == 1
t.RIDE = t.RIDE.replace(_a, 'if (q <= 0) { if (!k && ++idle > 40) { idle = 0; u += 1; } break; } idle = 0; u +=').replace('let n = 0, slow = 99,', 'let n = 0, idle = 0, slow = 99,')
# The way is looked for every 0.75 m, away from trees and shelters where the pavement leaves room.
for _p, _q in (('O = [0.5, 0.35, 0.65, 0.2, 0.8, 0.95]', 'O = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.95]'), ('q += 1.5) {', 'q += 0.75) {'), ('const t = last === null ? Math.abs(o - 0.5) : Math.abs(o - last);', 'const t = Math.abs(o - (last ?? 0.5)) + (C.free(c.x, c.y, c.z, 0.85) ? 0 : 1); if (last !== null && Math.abs(o - last) > 0.31) continue;'),
               ("if (!best || last !== null && best[0] > 0.45) { broken", "if (!best) { broken"), ('pts.length < 8', 'pts.length < 16'), ('out.metres += pts.length * 1.5', 'out.metres += pts.length * 0.75')):
    assert t.WALK.count(_p) == 1, _p
    t.WALK = t.WALK.replace(_p, _q)
assert 'out.doors' in t.WALK and "'s13'" in t.LOOP and 'tokyo' not in t.WALK + t.LOOP

t.SWIM = """async () => {
    const {world2: w, PLAYER} = __VH, {L, N, at} = await C.town(), P = PLAYER.body.position, out = {runs: 0, pools: 0}, bad = [], T = (await import('/js/world2/westcoast/plan.js')).loadPlan(), {poolsOf} = await import('/js/world2/westcoast/props.js'), {FOUNTAINS} = await import('/js/world2/westcoast/landmarks.js');
    const go = (id, pts, y, test, limit = 3000) => { let wet = 0, deep = 0; const old = H.step; H.step = (...a) => { old(...a); const q = w.waterAt(P.x, P.z); if (q && P.y - 1.22 < q.level - 0.2) { wet++; deep = Math.max(deep, q.depth); } }; const r = M.walk(pts, y, () => -99, limit); H.step = old; out.runs++; if (!test(r, wet, deep)) bad.push([id, r, wet, +deep.toFixed(2)]); return r; };
    // Off the promenade over the sand into the sea, 45 m out, and back.
    for (let z of [900, 960, 1060, 1260, 1380, 1480]) { let x; for (let k = 0; k < 40; k++, z += 1) { x = L.sandX(z); let ok = true; for (let u = -2; u < 90 && ok; u += 0.5) ok = C.free(x + u, C.floor(x + u, z), z, 0.55); if (ok) break; } const pts = []; for (let k = -2; k < 150; k += 6) { pts.push([x + k, z]); const q = w.waterAt(x + k - 12, z); if (q && q.depth > 1.2) break; } go('sea ' + z, pts, C.floor(...pts[0]), (r, wet, deep) => r.done && wet > 20 && deep > 1); pts.reverse(); go('beach ' + z, pts, -1, (r, wet) => r.done && wet > 20 && r.end[1] > 0.5); }
    // Every fourth pool: over the rim into the water, a round, out again by the nearest free side.
    const seen = poolsOf(T), list = seen.filter((_, i) => i % 4 === 0);
    for (const p of list) { const c = Math.cos(p.ry), s = Math.sin(p.ry), W = (u, v) => [p.x + u * c + v * s, p.z - u * s + v * c]; out.pools++; let ok = false, why = []; for (const [u, v] of [[p.hx + 0.9, 0], [-p.hx - 0.9, 0], [0, p.hz + 0.8], [0, -p.hz - 0.8]]) { if (!C.free(...((q) => [q[0], C.floor(...q), q[1]])(W(u, v)), 0.45)) continue; const a = W(u, v), f = C.floor(...a), q = [a, W(u * 0.4, v * 0.4), [p.x, p.z], W(u * 0.4, v * 0.4), a]; let wet = 0; const old = H.step; H.step = (...z) => { old(...z); const e = w.waterAt(P.x, P.z); if (e && P.y - 1.22 < e.level - 0.2) wet++; }; const r = M.walk(q, f, () => -99, 1500); H.step = old; if (r.done && wet > 5 && Math.abs(r.end[1] - f) < 0.5) { ok = true; break; } why.push([r.done, wet, +(r.end[1] - f).toFixed(2)]); } if (!ok) bad.push(['pool', +p.x.toFixed(1), +p.z.toFixed(1), why]); if (out.pools % 4 === 0) await C.wait(0); }
    // The fountain of the park: over the rim into the lower basin and out.
    for (const f of FOUNTAINS(T)) { let ok = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2, q = r => [f.x + r * Math.sin(a), f.z + r * Math.cos(a)], r = M.walk([q(f.r + 2.5), q(f.r - 0.9), q(f.r + 2.5)], C.floor(...q(f.r + 2.5)), () => -99, 900); ok += r.done; } out.fountainSides = ok; if (ok < 6) bad.push(['fountain', ok]); }
    M.stop(); return {...out, bad};
}"""


def wt7(a, profile):
    ctx, page, errors, _ = t.session(a, profile, viewport=(320, 148))
    page.evaluate(t.MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(t.SWIM)
    ctx.close()
    return not r['bad'] and r['pools'] >= 12 and not errors, dict(**r, errors=errors[:3])


# ---- wt1
STATE = (rc.STATE.replace('near = [-1900, -900, -800, 700]', 'near = [330, 2290, 270, 2140]').replace("['west', near, 7]", "['here', near, 13]")
         .replace("['west', -1500, -60, 2]", "['here', 1250, 1150, 5]").replace('[[-1430, 6], [-1520, -330], [-1380, 280], [-1200, 200], [-1000, 900], [96, 24]]', '[[1172, 948], [800, 700], [1700, 1500], [2000, 1160], [700, 1500], [96, 24]]'))
assert '1250, 1150, 5' in STATE and '[2000, 1160]' in STATE and "['here', near, 13]" in STATE
SIDES = (('head', '?world=2'), ('main', '?world=2'), ('west0', '?world=2&west=0'), ('others', '?world=2&cbd=1&bay=1&resort=1&tokyo=1'), ('othersMain', '?world=2&cbd=1&bay=1&resort=1&tokyo=1'), ('default', ''), ('defaultMain', ''), ('world1', '?world=1&west=1'))


def wt1(a, profile):
    part, parts = map(int, a.part.split('/'))
    rows, files, wrong = {}, {}, []
    pairs = (('head', 'main'), ('west0', 'main'), ('others', 'othersMain'), ('default', 'defaultMain'))
    want = {s for i, p in enumerate(pairs) if i % parts == part for s in p} | ({'world1'} if part == 0 else set())
    for side, query in SIDES:
        if side not in want:
            continue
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
                ctx, page, errors, cdp = t.session(a, profile, query, help=False, main='ain' in side)
                rows[side] = dict(**page.evaluate(STATE), files=len(set(seen)), errors=errors[:2])
        finally:
            a.browser.new_context = new
        files[side] = sum('/westcoast/' in u for u in seen)
        ctx.close()
    flagged, errors, five = True, [], None
    if part == 0:
        ctx, page, errors, _ = t.session(a, profile)
        flagged = page.evaluate('() => !!__VH.world2.west && __VH.world2.PLACES.teleports.some(t => /金岸城|Golden Shore/.test(t.label))')
        ctx.close()
        # With the default address (every other city) the flag adds this one and its name; the start stays downtown.
        ctx, page, more, _ = t.session(a, profile, '?west=1', help=False)
        five = page.evaluate('() => { const w = __VH.world2; return [["cbd", "old", "bay", "resort", "tokyo", "west"].every(c => !!w[c]), w.PLACES.teleports.map(t => t.label), w.PLACES.spawn.x < 400]; }')
        ctx.close()
        flagged, errors = flagged and five[0] and any(q in ('金岸城', 'Golden Shore') for q in five[1]) and five[2], errors + more
    for side, base in pairs:
        if side in rows:
            wrong += [(side, k, rows[side][k], rows[base][k]) for k in rows[base] if rows[side][k] != rows[base][k]]
    return not wrong and not any(files.values()) and flagged and not errors, dict(part=a.part, different=[w[:2] for w in wrong], sample=wrong[:3], compared=sorted(rows), values=len(next(iter(rows.values()))), cityFilesLoaded=files, flagLoads=flagged, withDefault=five, errors=errors[:3])


def shots(a, profile):
    out, (part, parts) = Path(a.out), map(int, a.part.split('/'))
    out.mkdir(parents=True, exist_ok=True)
    ctx, page, errors, _ = t.session(a, profile, viewport=(960, 540))
    n = 0
    for name, v in [(k, v) for k, v in VIEWS.items() if a.view in k][part::parts]:
        for tag, hour in ((('dusk', v['h']),) if 'h' in v else ()) + (('day', 13), ('night', 21.5)):
            data = page.evaluate("""async ([v, h]) => { C.hour(h); await C.view(C.eye(v)); S.draw(); return document.getElementById('game-canvas').toDataURL('image/jpeg', 0.9); }""", [v, hour])
            (out / f"{name.replace(' ', '-').replace(chr(39), '')}-{tag}.jpg").write_bytes(base64.b64decode(data.split(',')[1]))
            n += 1
    ctx.close()
    return not errors, dict(shots=n, errors=errors[:3])


def every(a, profile):
    """All large flags at once: reported against the same limits (budget of the city's own views, heap of the page)."""
    ctx, page, errors, cdp = t.session(a, profile, '?world=2&cbd=1&bay=1&resort=1&tokyo=1&west=1', viewport=(844, 390))
    rows = page.evaluate(t.BUDGET, [[n, v] for n, v in VIEWS.items() if v.get('ref') or 'bird' in n][:6])['rows']
    hall = []
    for stop in (['cbd', -60, -45, 40], ['west', 1172, 948, 9], ['tokyo', 800, -1195, 9], ['bay', 1052, 2046, 9], ['resort', -1428, 6, 9], ['west', 1172, 948, 9]):
        n = stop[0]
        r = page.evaluate("""async ([n, x, z, y]) => { const {world2: w, PLAYER, camera} = __VH, p = PLAYER.body.position; p.set(x, C.floor(x, z) + 1.3, z); camera.position.set(x, p.y + y, z); camera.lookAt(x + 40, p.y, z + 10); w.prime(x, z); for (let i = 0; i < 6000 && (i < 40 || !w[n].settled); i++) { w.update(p.x, p.z, 1 / 60); S.draw(); await C.wait(1); } C.count(); const all = C.count(), g = w.west.group, on = g && g.visible; if (on) g.visible = false; const rest = C.count(); if (on) g.visible = true; return [w[n].settled, ...all, all[0] - rest[0], all[1] - rest[1], __VH.physicsWorld.bodies.length, ['cbd', 'bay', 'resort', 'tokyo', 'west'].map(k => w[k]?.state)]; }""", stop)
        hall.append([n, *r, round(min(heap(page, cdp)['total'] for _ in range(2)) / t.MIB, 1)])
    ctx.close()
    calls, triangles = t.LIMIT.get(profile, t.LIMIT['other'])
    here = [h for h in hall if h[0] == 'west']
    worst = [max(max(v['calls'] for v in rows), max(h[2] for h in here)), max(max(v['triangles'] for v in rows), max(h[3] for h in here))]
    added = [max(h[4] for h in hall if h[0] != 'west'), max(h[5] for h in hall if h[0] != 'west')]
    return all(h[1] for h in hall) and worst[0] <= calls and worst[1] <= triangles and added[0] <= 6 and not errors, dict(limit=[calls, triangles], worstHere=worst, addedElsewhere=added, stops=hall, views=[[v['name'], v['calls'], v['triangles']] for v in rows], errors=errors[:3])


GATES = dict(wt1=wt1, wt3=t.tk3, wt4=t.tk4, wt5=t.tk5, wt7=wt7, wt8=t.tk8, wt9=t.tk9, wt9heap=t.tk9heap, wt9show=t.tk9show, wt9leak=t.tk9leak, all=every, shots=shots)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(k for k in GATES if k != 'shots'))
    p.add_argument('--part', default='0/1')
    p.add_argument('--what', default='stills,car,foot,boat')
    p.add_argument('--every', type=int, default=7)
    p.add_argument('--cycles', type=int, default=3)
    p.add_argument('--view', default='')
    p.add_argument('--out', default='westcoast_shots')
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
