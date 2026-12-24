"""T-032 L3b-2: pictures of the old town of ?cbd=1: the approved sketches beside the game, the same places by night,
both banks from the water, and the south bank before (the code of BASE) and after.

The game's own composer, PHONE_MED. Usage: python3 tools/world2/cbd_oldtown_compare.py [--out DIR] [--only aerial,plan]
(needs Pillow; repository root)
"""
import argparse
import base64
import http.server
import io
import threading
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
import town_check as tc
import town_black_check as tb
from bay_check import preset
from cbd_oldtown_check import BASE, FLAG, old_files
from hw2_check import Quiet

REF = Path('specs/T-032-L3b-ref')
# name: (sketch, hour, camera -> target). Heights are metres above the floor at that place.
SKETCH = dict(
    aerial=('aerial', 15.0, [-176, 78, 566, -84, 4, 730]),
    plan=('plan', 13.0, [-70, 1010, 868, -70, 0, 870]),
    axis=('axis', 15.0, [-92, 6, 776, -92, 20, 1172]),
    river_square=('river-square', 15.0, [-140, 9, 588, -78, 6, 690]),
    passage=('lane', 14.0, [337.6, 1.9, 736.3, 333, 2.9, 718.4]),
    drive_lane=('drive-lane', 15.0, [-172.6, 2.6, 749.6, -192.4, 2.4, 727.9]),
    market_park=('market-park', 15.0, [196, 104, 836, 180, 0, 975]),
    market_walk=('market-walk', 16.0, [182, 2.8, 934, 182, 5, 1000]),
)
# name: [(text, hour, camera -> target, code of BASE)]
MORE = dict(
    night=[('river square, 21.5 h', 21.5, [-60, 1.9, 681, -118, 7, 634], 0), ('foot passage, 21.5 h', 21.5, [3.4, 1.8, 770.9, -13.6, 2.8, 778.2], 0)],
    market_night=[('market park, 21.5 h', 21.5, [197, 1.9, 929, 226, 3.2, 947], 0), ('market park from above, 21.5 h', 21.5, [196, 74, 860, 180, 0, 980], 0)],
    banks=[('north bank from the water, 17.6 h', 17.6, [-150, 3, 452, -80, 26, 330], 0), ('south bank from the water, 17.6 h', 17.6, [-150, 3, 462, -80, 12, 640], 0)],
    before_after=[('south bank from downtown, main', 15.0, [-60, 7, 330, -110, 14, 640], 1), ('the same, L3b-2', 15.0, [-60, 7, 330, -110, 14, 640], 0)],
    shops=[(f'{what}, {hour} h', hour, view, 0) for what, hour, view in [
        ('bakery and bar (rooms and street sets of T-036)', 15.0, [-440.2, 1.7, 638.7, -444.8, 1.6, 632.7]), ('florist', 15.0, [-101, 1.7, 760.1, -108, 1.6, 763.1]),
        ('noodles', 21.5, [6.2, 1.7, 631, 13.3, 1.6, 628.4]), ('restaurant', 21.5, [-459.6, 1.7, 643.8, -464.3, 1.6, 637.8]),
        ('books', 21.5, [34.3, 1.7, 644, 28.3, 1.6, 639.3]), ('hotel', 21.5, [-23, 1.7, 712.2, -17, 1.6, 716.9])]],
    squares=[('church square, 15 h', 15.0, [-280, 2.2, 748, -330, 13, 785], 0), ('market square with hall, 15 h', 15.0, [146, 2.2, 716, 190, 5, 762], 0)],
)
CLEAR = {'plan'}      # seen from 1 km up: only here the haze is taken off, and the label says so
DRAW = """async ([v, hour, clear]) => {
    const {camera, STATE, skyAtHour, applySkyParams, PLAYER, world2: w, renderer, scene} = __VH, f = (x, z) => Math.max(0.2, w.deckHeightAt(x, z) ?? w.heightAt(x, z)), p = [v[0], v[1] + f(v[0], v[2]), v[2], v[3], v[4] + f(v[3], v[5]), v[5]];
    STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour)); S.scan = false;
    const aim = () => { PLAYER.body.position.set(p[0], 6, p[2]); PLAYER.group.visible = false; camera.position.set(p[0], p[1], p[2]); camera.lookAt(p[3], p[4], p[5]); camera.updateMatrixWorld(true); };
    aim(); w.prime(p[0], p[2]);
    const ready = c => !c || c.state === 'idle' || c.settled, t = performance.now();
    for (let k = 0; k < 12 || !(ready(w.cbd) && ready(w.old)) && performance.now() - t < 60000; k++) { w.update(p[0], p[2], 1 / 60); aim(); if (k % 8 === 0) S.draw(); await new Promise(r => setTimeout(r, 4)); }
    w.swim.fx.ringsMesh.visible = w.swim.fx.dropsMesh.visible = false;
    aim(); const fog = scene.fog, was = [fog.density, fog.near, fog.far], near = camera.near;
    if (clear) { fog.density = 0; fog.near = 1e6; fog.far = 2e6; camera.near = 100; camera.updateProjectionMatrix(); }       // depth is too coarse for paving 0.2 m above the land from 1 km
    S.draw(); S.draw(); [fog.density, fog.near, fog.far] = was; camera.near = near; camera.updateProjectionMatrix();
    return renderer.domElement.toDataURL('image/png').split(',')[1];
}"""


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', default='tools/world2/cbd_oldtown_compare')
    p.add_argument('--only', default=','.join([*SKETCH, *MORE]))
    a = p.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url, size = f'http://127.0.0.1:{server.server_port}/index.html', (820, 512)
    with sync_playwright() as pw:
        browser, pages = tc.launch(pw), {}

        def shoot(pose, hour, main=0, clear=False):
            if main not in pages:
                pages[main] = tc.open_page(browser, url, 'PHONE_MED', query=FLAG, viewport=size, serve=old_files() if main else None)[1]
                preset(pages[main], 'PHONE_MED')
                pages[main].evaluate(tb.SETUP)
            return Image.open(io.BytesIO(base64.b64decode(pages[main].evaluate(DRAW, [pose, hour, clear])))).convert('RGB').resize(size, Image.LANCZOS)

        for name in a.only.split(','):
            if name in SKETCH:
                ref, hour, pose = SKETCH[name]
                panels = [(Image.open(REF / f'{ref}.jpg').convert('RGB').resize(size, Image.LANCZOS), 'approved sketch'),
                          (shoot(pose, hour, clear=name in CLEAR), f'L3b-2 in the game, PHONE_MED, {hour} h' + (', far level, haze off for this view' if name in CLEAR else ''))]
            else:
                panels = [(shoot(pose, hour, main), text) for text, hour, pose, main in MORE[name]]
            sheet = Image.new('RGB', (2 * size[0] + 8, (len(panels) + 1) // 2 * (size[1] + 28)), (16, 18, 22))
            for k, (im, text) in enumerate(panels):
                x, y = k % 2 * (size[0] + 8), k // 2 * (size[1] + 28)
                sheet.paste(im, (x, y + 28))
                ImageDraw.Draw(sheet).text((x + 10, y + 8), text, fill=(240, 240, 240))
            sheet.save(out / f'{name}.jpg', quality=78, optimize=True, progressive=True)
            print(name, sheet.size, round((out / f'{name}.jpg').stat().st_size / 1024), 'KiB', flush=True)
        browser.close()
    server.shutdown()


if __name__ == '__main__':
    main()
