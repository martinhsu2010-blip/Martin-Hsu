"""T-032 L3b-1: side-by-side stills of the great river of ?cbd=1, before (the code of BASE) and after.

Both sides: the game's own composer, PHONE_MED, the same window, hour, lens and camera.
Usage: python3 tools/world2/cbd_river_compare.py [--out DIR] [--only weir,night] (needs Pillow; repository root)
"""
import argparse
import base64
import http.server
import io
import subprocess
import threading
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
import town_check as tc
import town_black_check as tb
from hw2_check import Quiet

BASE = subprocess.run(['git', 'rev-parse', '2311851'], capture_output=True, text=True, check=True).stdout.strip()   # main before L3b-1
SIZE = (844, 390)
# name: (hour, camera -> target); the first four are the views of specs/T-032-L3b-ref/river-before.jpg.
SHOTS = dict(
    quay=(15.0, [-100, 3.9, 341, -60, 1, 430]),
    lagoon=(15.0, [120, 3.9, 338, 260, 2, 480]),
    aerial=(15.0, [-380, 110, 250, 120, 0, 420]),
    west=(15.0, [-560, 30, 470, -200, 6, 420]),
    weir=(15.0, [-545, 7, 455, -612, 2, 412]),
    steps=(15.0, [-140, 5.4, 368, -112, 0.6, 342]),
    island=(15.0, [-168, 9, 420, -262, 2, 466]),
    boats=(15.0, [84, 2.2, 372, 34, 2, 350]),
    golden=(17.6, [150, 5, 430, -200, 10, 395]),
    water=(15.0, [-60, 0.7, 470, -190, 12, 345]),
    night=(21.5, [-60, 5, 560, -150, 8, 345]),
    night_quay=(21.5, [30, 3.9, 341, -90, 2, 440]),
)
DRAW = """async ([p, hour]) => {
    const {camera, STATE, skyAtHour, applySkyParams, PLAYER, world2: w, renderer} = __VH;
    STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour)); S.scan = false;
    for (let i = 0; i < 6; i++) {
        PLAYER.body.position.set(p[0], p[1] - 1.55, p[2]);
        for (let k = 0; k < 9000 && (!k || !w.cbd.settled); k++) w.update(p[0], p[2], 1 / 60);
        PLAYER.group.visible = false; w.swim.fx.ringsMesh.visible = w.swim.fx.dropsMesh.visible = false;   // no splash rings round the unseen player
        camera.position.set(p[0], p[1], p[2]); camera.lookAt(p[3], p[4], p[5]); camera.updateMatrixWorld(true); if (i) S.draw();
    }
    return renderer.domElement.toDataURL('image/png').split(',')[1];
}"""


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', default='tools/world2/river_compare')
    p.add_argument('--only', default=','.join(SHOTS))
    a = p.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/index.html'
    files = subprocess.run(['git', 'ls-tree', '-r', '--name-only', BASE, 'js/world2'], capture_output=True, text=True, check=True).stdout.split()
    with sync_playwright() as pw:
        browser, pages = tc.launch(pw), []
        for serve in ({f: BASE for f in files if f.endswith('.js')}, None):
            page = tc.open_page(browser, url, 'PHONE_MED', query='?world=2&cbd=1', viewport=SIZE, serve=serve)[1]
            page.evaluate('__VH.STATE.qualityManual = true')   # the same picture quality on both sides
            page.evaluate(tb.SETUP)
            pages.append(page)
        for name in a.only.split(','):
            hour, pose = SHOTS[name]
            images = [Image.open(io.BytesIO(base64.b64decode(page.evaluate(DRAW, [pose, hour])))).convert('RGB') for page in pages]
            w, h = images[0].size
            sheet = Image.new('RGB', (2 * w + 8, h + 28), (16, 18, 22))
            for i, (im, text) in enumerate(zip(images, (f'BEFORE  main {BASE[:7]}  {hour} h', f'AFTER  T-032 L3b-1  {hour} h'))):
                sheet.paste(im, (i * (w + 8), 28))
                ImageDraw.Draw(sheet).text((i * (w + 8) + 10, 8), text, fill=(240, 240, 240))
            # A palette of 128 colours per side: the film grain of the game does not compress otherwise.
            sheet = sheet.resize((1500, round(sheet.height * 1500 / sheet.width)), Image.LANCZOS)
            halves = [sheet.crop((x, 0, x + 750, sheet.height)).quantize(128, method=Image.Quantize.MAXCOVERAGE, kmeans=2, dither=Image.Dither.NONE) for x in (0, 750)]
            final = Image.new('P', sheet.size)
            final.putpalette((halves[0].getpalette()[:384] + [0] * 384)[:384] + (halves[1].getpalette()[:384] + [0] * 384)[:384])
            final.paste(halves[0], (0, 0))
            final.paste(halves[1].point(lambda i: i + 128), (750, 0))
            final.save(out / f'{name}.png', optimize=True)
            print(name, (out / f'{name}.png').stat().st_size, flush=True)
        browser.close()
    server.shutdown()


if __name__ == '__main__':
    main()
