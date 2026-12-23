"""T-035-1: pictures of the bay city (?bay=1): the five approved sketches beside the game, more views of the
city, and two frame sequences of moving water (a lake jet; a park fountain of the first city, before and after).

The game's own composer, PHONE_MED; the same window, lens and hour on both sides of a sequence.
Usage: python3 tools/world2/bay_compare.py [--out DIR] [--only lake,park_sequence] (needs Pillow; repository root)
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
from bay_check import preset
from hw2_check import Quiet

BASE = 'b82d06657d5f15b8705512b115a3325e1dc168f7'   # main before T-035-1
REF = Path('specs/T-035-ref')
# name: (sketch or None, hour, camera -> target)
SHOTS = dict(
    aerial=('1-aerial', 15.0, [1262, 262, 2520, 872, 30, 2020]),
    plan=('2-plan', 13.0, [905, 1010, 2131, 905, 0, 2130]),
    lake=('3-fountain-lake', 16.8, [925, 11.9, 2083, 899, 62, 1955]),
    canal=('4-canal', 15.5, [806, 10.5, 2140, 1010, 22, 2160]),
    night=('5-night', 21.0, [690, 24, 2470, 930, 84, 2060]),
    street=(None, 15.0, [1200, 6.4, 2112, 1120, 15, 2095]),
    cafe=(None, 15.0, [1047, 6.4, 2071, 985, 13, 2024]),
    corniche_sunset=(None, 17.9, [846, 6.6, 2243, 1060, 24, 2200]),
    bay_night=(None, 21.0, [905, 16, 2440, 915, 92, 2060]),
    lake_night=(None, 21.0, [962, 12.0, 2075, 884, 44, 1975]),
)
SEQUENCES = dict(   # name: (query, hour, camera -> target, texts)
    lake_sequence=('?world=2&bay=1', 16.0, [905, 13, 1994, 893, 17, 2036], ('main: no city, no lake', 'T-035-1: jets of the lake')),
    park_sequence=('?world=2&cbd=1', 15.0, [-52.6, 11.9, -450.4, -60, 10.6, -460], ('main: still water', 'T-035-1: moving water')),
)
CLEAR = {'plan'}      # seen from 1 km up: only here the haze is taken off, and the label says so
DRAW = """async ([p, hour, frames, clear]) => {
    const {camera, STATE, skyAtHour, applySkyParams, PLAYER, world2: w, renderer} = __VH, city = w.bay || w.cbd, out = [];
    STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour)); S.scan = false;
    const aim = () => { PLAYER.body.position.set(p[0], 6, p[2]); PLAYER.group.visible = false; camera.position.set(p[0], p[1], p[2]); camera.lookAt(p[3], p[4], p[5]); camera.updateMatrixWorld(true); };
    aim(); w.prime(p[0], p[2]);
    const wait = performance.now();
    for (let k = 0; k < 10 || city && !city.settled && performance.now() - wait < 60000; k++) { w.update(p[0], p[2], 1 / 60); aim(); if (k % 8 === 0) S.draw(); await new Promise(r => setTimeout(r, 4)); }
    const water = w.bay ? w.bay.fountains : w.cbd?.water; if (water?.time) water.time.value = 1021;      // the finale of the show
    for (let k = 0; k < 40; k++) w.update(p[0], p[2], 1 / 30);
    for (let k = 0; k < frames; k++) { if (k) for (let j = 0; j < 9; j++) w.update(p[0], p[2], 1 / 60); aim(); const fog = __VH.scene.fog, was = fog && [fog.density, fog.near, fog.far]; if (clear && fog) { fog.density = 0; fog.near = 1e6; fog.far = 2e6; } S.draw(); if (clear && fog) [fog.density, fog.near, fog.far] = was; out.push(renderer.domElement.toDataURL('image/png').split(',')[1]); }
    return out;
}"""


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', default='tools/world2/bay_compare')
    p.add_argument('--only', default=','.join([*SHOTS, *SEQUENCES]))
    a = p.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/index.html'
    old = subprocess.run(['git', 'ls-tree', '-r', '--name-only', BASE, 'js/world2'], capture_output=True, text=True, check=True).stdout.split()

    def label(sheet, x, text):
        ImageDraw.Draw(sheet).text((x + 10, 8), text, fill=(240, 240, 240))

    with sync_playwright() as pw:
        browser, pages = tc.launch(pw), {}

        def shoot(query, size, pose, hour, frames=1, main=False, clear=False):
            key = (query, size, main)
            if key not in pages:
                pages[key] = tc.open_page(browser, url, 'PHONE_MED', query=query, viewport=size, serve={f: BASE for f in old if f.endswith('.js')} if main else None)[1]
                preset(pages[key], 'PHONE_MED')
                pages[key].evaluate(tb.SETUP)
            return [Image.open(io.BytesIO(base64.b64decode(i))).convert('RGB') for i in pages[key].evaluate(DRAW, [pose, hour, frames, clear])]

        for name in a.only.split(','):
            if name in SHOTS:
                ref, hour, pose = SHOTS[name]
                im = shoot('?world=2&bay=1', (1040, 650) if ref else (1120, 630), pose, hour, clear=name in CLEAR)[0]
                w, h = (820, 512) if ref else (1120, 630)
                sheet = Image.new('RGB', (2 * w + 8 if ref else w, h + 28), (16, 18, 22))
                if ref:
                    sheet.paste(Image.open(REF / f'{ref}.jpg').convert('RGB').resize((w, h), Image.LANCZOS), (0, 28))
                    label(sheet, 0, 'approved sketch')
                x = w + 8 if ref else 0
                sheet.paste(im.resize((w, h), Image.LANCZOS), (x, 28))
                label(sheet, x, f'T-035-1 in the game, PHONE_MED, {hour} h' + (', haze off for this view' if name in CLEAR else ''))
            else:
                query, hour, pose, texts = SEQUENCES[name]
                w, h = 460, 330
                sheet = Image.new('RGB', (4 * w + 24, 2 * (h + 28)), (16, 18, 22))
                for row, main in enumerate((True, False)):
                    for k, im in enumerate(shoot(query, (w, h), pose, hour, 4, main)):
                        sheet.paste(im, (k * (w + 8), row * (h + 28) + 28))
                        ImageDraw.Draw(sheet).text((k * (w + 8) + 10, row * (h + 28) + 8), f'{texts[row]}, {k * 0.15:.2f} s', fill=(240, 240, 240))
            sheet.save(out / f'{name}.jpg', quality=78, optimize=True, progressive=True)
            print(name, sheet.size, round((out / f'{name}.jpg').stat().st_size / 1024), 'KiB', flush=True)
        browser.close()


if __name__ == '__main__':
    main()
