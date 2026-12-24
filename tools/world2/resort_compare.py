"""T-037: pictures of the cliff town (?resort=1), drawn by the game's own composer (PHONE_MED unless given).
Usage: python3 tools/world2/resort_compare.py [--out DIR] [--only aerial,sea] [--profile PHONE_MED] [--size 960x540]
(needs Pillow; repository root). x, y, z -> look at; `walk` views stand on the floor of the town: y is the eye above it.
"""
import argparse
import base64
import http.server
import io
import json
import threading
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright
import town_check as tc
import town_black_check as tb
from bay_check import preset
from hw2_check import Quiet

SHOTS = json.loads((Path(__file__).parent / 'resort_views.json').read_text())
DRAW = """async ([p, hour, eye]) => {
    const {camera, STATE, skyAtHour, applySkyParams, PLAYER, world2: w, renderer} = __VH, t = w.resort;
    STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour)); S.scan = false;
    const f = (x, z) => w.deckHeightAt(x, z) ?? Math.max(0, w.heightAt(x, z)), q = eye ? [p[0], f(p[0], p[2]) + p[1], p[2], p[3], f(p[3], p[5]) + p[4], p[5]] : p;
    const aim = () => { PLAYER.body.position.set(q[0], q[1] - 1.55, q[2]); PLAYER.body.velocity.setZero(); PLAYER.group.visible = false; camera.position.set(q[0], q[1], q[2]); camera.lookAt(q[3], q[4], q[5]); camera.updateMatrixWorld(true); };
    aim(); w.prime(q[0], q[2]); const wait = performance.now();
    for (let k = 0; k < 10 || t && !t.settled && performance.now() - wait < 120000; k++) { w.update(q[0], q[2], 1 / 60); aim(); if (k % 6 === 0) S.draw(); await new Promise(r => setTimeout(r, 3)); }
    for (let k = 0; k < 30; k++) w.update(q[0], q[2], 1 / 30);
    aim(); const i = renderer.info; i.autoReset = false; i.reset(); S.draw(); i.autoReset = true;
    return {png: renderer.domElement.toDataURL('image/png').split(',')[1], calls: i.render.calls, triangles: i.render.triangles, stats: t && t.stats};
}"""


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', default='tools/world2/resort_compare')
    p.add_argument('--only', default=','.join(SHOTS))
    p.add_argument('--profile', default='PHONE_MED')
    p.add_argument('--size', default='960x540')
    p.add_argument('--query', default='?world=2&resort=1')
    a = p.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        import os
        exe = os.environ.get('CHROMIUM')
        browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'])
        ctx, page, errors, _ = tc.open_page(browser, f'http://127.0.0.1:{server.server_port}/index.html', a.profile, query=a.query, viewport=tuple(map(int, a.size.split('x'))))
        preset(page, a.profile)
        page.evaluate(tb.SETUP)
        for name in a.only.split(','):
            s = SHOTS[name]
            r = page.evaluate(DRAW, [s['p'], s.get('hour', 15), s.get('walk', False)])
            Image.open(io.BytesIO(base64.b64decode(r['png']))).convert('RGB').save(out / f'{name}.jpg', quality=88)
            print(name, r['calls'], r['triangles'], json.dumps({k: r['stats'][k] for k in ('sectors', 'cells', 'nearTriangles', 'midTriangles', 'maxSliceMs', 'maxStep', 'worker', 'ready')}) if r['stats'] else '', flush=True)
        for e in errors[:6]:
            print('ERROR', e[:700])
        browser.close()


if __name__ == '__main__':
    main()
