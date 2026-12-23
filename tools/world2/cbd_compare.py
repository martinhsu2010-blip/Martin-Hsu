"""T-032 L3a: side-by-side stills of the ?cbd=1 downtown, before (the code of BASE) and after.

Both sides: the game's own composer, PHONE_MED, the same window, hour, lens and camera.
Usage: python3 tools/world2/cbd_compare.py [--out DIR] [--only park_above,mansions] (needs Pillow; repository root)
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

BASE = '1714067d43d5c0adc363b03549069f157a3239d7'   # main before L3a-4 (core_*, screenshot2, square_night: made with main before L3a-3)
SIZE = (844, 390)
# name: (hour, camera -> target)
SHOTS = dict(
    mansions=(15.0, [250, 22, -348, 300, 3, -402]),
    mansion_street=(15.0, [236, 4, -552, 262, 10, -590]),
    suburb_street=(15.0, [-481, 4, 168, -470, 7, 230]),
    park_near=(15.0, [-420, 2.4, -160, -420, 1.4, -215]),
    park_path=(15.0, [-60, 2.6, -436, -60, 2.4, -460]),
    park_above=(15.0, [-384, 24, -160, -424, 2, -225]),
    park_avenue=(15.0, [-60, 4, -418, -60, 3, -460]),
    skyline=(16.5, [-820, 60, 330, -250, 60, -200]),
    core_day=(16.0, [-240, 5, -345, -236, 22, -430]),
    core_night=(21.0, [-240, 5, -345, -236, 22, -430]),
    screenshot2=(17.6, [22, 3.6, -420, -38, 16, -330]),
    square_night=(21.0, [-295, 4, -284, -300, 14, -340]),
    suburb=(15.0, [-540, 75, 70, -640, 0, 190]),
    aerial=(15.0, [-180, 250, 330, -180, 0, -200]),
)
DRAW = """async ([p, hour]) => {
    const {camera, STATE, skyAtHour, applySkyParams, PLAYER, world2: w, renderer} = __VH;
    STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour)); S.scan = false;
    for (let i = 0; i < 6; i++) {
        PLAYER.body.position.set(p[0], p[1] - 1.55, p[2]);
        for (let k = 0; k < 9000 && (!k || !w.cbd.settled); k++) w.update(p[0], p[2], 1 / 60);
        PLAYER.group.visible = false;
        camera.position.set(p[0], p[1], p[2]); camera.lookAt(p[3], p[4], p[5]); camera.updateMatrixWorld(true); if (i) S.draw();
    }
    return renderer.domElement.toDataURL('image/png').split(',')[1];
}"""


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', default='tools/world2/cbd_compare')
    p.add_argument('--only', default='mansions,mansion_street,suburb,suburb_street,park_near,park_path,park_above,park_avenue,skyline,aerial')
    a = p.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/index.html'
    files = subprocess.run(['git', 'ls-tree', '-r', '--name-only', BASE, 'js/world2/cbd', 'js/world2/index.js'], capture_output=True, text=True, check=True).stdout.split()
    with sync_playwright() as pw:
        browser, pages = tc.launch(pw), []
        for serve in ({f: BASE for f in files if f.endswith('.js')}, None):
            page = tc.open_page(browser, url, 'PHONE_MED', query='?world=2&cbd=1', viewport=SIZE, serve=serve)[1]
            page.evaluate(tb.SETUP)
            pages.append(page)
        for name in a.only.split(','):
            hour, pose = SHOTS[name]
            images = [Image.open(io.BytesIO(base64.b64decode(page.evaluate(DRAW, [pose, hour])))).convert('RGB') for page in pages]
            w, h = images[0].size
            sheet = Image.new('RGB', (2 * w + 8, h + 28), (16, 18, 22))
            for i, (im, text) in enumerate(zip(images, (f'BEFORE  main {BASE[:7]}  {hour} h', f'AFTER  T-032 L3a-4  {hour} h'))):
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
