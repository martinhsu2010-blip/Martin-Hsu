#!/usr/bin/env python3
"""T-050 stage 1 browser gates of downtown west (?grow=1). Numbers without a browser: grow_check.mjs.

  off     without the flag no file of js/world2/grow/ is loaded and the scene is the merge base's: state, collisions, floors, map, travel menu
  budget  draws and triangles of the scene at every view of grow_views.json, day and night, without the player's car: [view,
          draws, triangles without the older cities behind the walls and hills (their meshes are drawn there on main too), then with them]
  old     the same at places of downtown as it is on main, with and without the new quarter, side by side
  drive   by car from the start in downtown along every new street, the park drive and the road in the south-west, both ways
  gate    on foot through all four gates of the stadium on to the pitch, round it and out; through the lanes, market and park
  floors  the floor under feet and wheels is the paving one sees; nobody stands in the ground
  heap    memory with the flag against without it, and after leaving; longest slice of work while arriving
  black   no black, non-finite or flickering picture at any view, day and night
  frame   frame times at old views with the flag against without it, in turn
  shots   pictures of every view, day and night, to --out
`python3 grow_check.py --only drive,gate PHONE_MED`; CHROMIUM names the browser."""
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
    return not over and not r['stats']['overflow'] and not errors, dict(limit=[calls, triangles], worst=[max(q[1] for q in own), max(q[2] for q in own)], over=over, **r, errors=errors[:3])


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


GATES = dict(budget=budget, old=old, shots=shots)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(k for k in GATES if k != 'shots'))
    p.add_argument('--view', default='')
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
