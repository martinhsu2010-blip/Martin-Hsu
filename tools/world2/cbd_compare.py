"""T-032 L3a: side-by-side stills, the old city (?city=1&kit=1&light=1) against the ?cbd=1 downtown.

Both sides: the game's own composer, the same profile, window, hour and lens; comparable poses.
Usage: python3 tools/world2/cbd_compare.py [--out DIR] [--only street,night] (needs Pillow; repository root)
"""
import argparse
import base64
import http.server
import io
import json
import threading
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
import town_check as tc
import town_black_check as tb
from hw2_check import INIT, Quiet

# PHONE_MED. name: (window, hour, old city camera -> target, CBD camera -> target)
SHOTS = dict(
    street=((844, 390), 17.6, [-240, 4, -60, -240, 20, -160], [-116, 4, -45, -40, 17, -22]),
    shopfront=((844, 390), 17.6, [-233, 3.6, -70, -214, 7.5, -86], [-73, 3.6, -39.5, -55, 7.5, -28]),
    skyline=((844, 390), 17.6, [-60, 70, -290, -180, 60, -120], [60, 70, -150, -60, 60, 20]),
    rooftop=((844, 390), 15.0, [-240, 75, -20, -180, 40, -160], [-20, 75, -62, -60, 34, -6]),
    night=((844, 390), 21.0, [-240, 4, -60, -240, 20, -160], [-116, 4, -45, -40, 17, -22]),
    # L3a-2, the whole city: from 250 m, over the river, a core street, a garden street, the core at night.
    city_aerial=((844, 390), 15.0, [-180, 250, 330, -180, 0, -160], [-180, 250, 330, -180, 0, -200]),
    city_river=((844, 390), 17.0, [-150, 5, 470, -180, 50, -100], [-150, 5, 470, -180, 60, -100]),
    city_core=((844, 390), 16.0, [-240, 4, -105, -180, 25, -220], [-237, 4, -100, -190, 26, -220]),
    city_suburb=((844, 390), 16.0, [-420, 4, 60, -420, 6, -60], [-662, 4.2, 200, -560, 5, 204]),
    city_night=((844, 390), 21.0, [-240, 60, 60, -180, 40, -200], [-330, 60, -20, -180, 50, -230]),
)
# The items (a)-(g) of the spec, new block only: (caption, hour, camera -> target).
DETAILS = [
    ('(a) recessed windows, frames, sills, balconies', 17.6, [-30, 9, -39, -22, 11.5, -28.5]),
    ('(b) entrance, canopy, steps, string course', 17.6, [-108, 3.8, -40, -105.5, 5.6, -28]),
    ('(c) helipad, roof plant, mast', 16.0, [-42, 176, 34, -66, 140, -18]),
    ('(d) curtain wall: mullions, spandrels, sky', 15.0, [-46, 34, -58, -68, 44, -26]),
    ('(e) night windows, shops, signs', 21.5, [-12, 4, 20, -80, 9, 20]),
    ('(f) kerbs, markings, trees, benches', 15.0, [-14, 5.5, -45, -70, 3, -30]),
    ('(g) facade colour families, roofs', 15.0, [-128, 62, -74, -62, 18, 24]),
    ('(g) the lane', 15.0, [-104, 4, 19, -40, 9, 17]),
]
DRAW = """async ([p, hour, w2]) => {
    const {camera, STATE, skyAtHour, applySkyParams, PLAYER, world2: w, renderer} = __VH;
    STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour)); S.scan = false;
    for (let i = 0; i < (w2 ? 6 : 30); i++) {   // the old kit swaps its near level in over several frames
        PLAYER.body.position.set(p[0], p[1] - 1.55, p[2]);
        if (w2) w.update(p[0], p[2], 1 / 60); else { S.tick(34); STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour)); }
        PLAYER.group.visible = false;
        camera.position.set(p[0], p[1], p[2]); camera.lookAt(p[3], p[4], p[5]); camera.updateMatrixWorld(true); if (i > (w2 ? 0 : 27)) S.draw();
    }
    return renderer.domElement.toDataURL('image/png').split(',')[1];
}"""


def open_old(browser, url, profile, size):
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, service_workers='block', user_agent='Android Mobile')
    page = ctx.new_page()
    page.set_default_timeout(100000)
    page.add_init_script('(' + INIT.replace('if (window.firstFrame) return 0;', 'window.__animate = cb; if (window.firstFrame) return 0;') + ')(' + json.dumps(dict(profile=profile, save=None)) + ')')
    page.goto(url + '?city=1&kit=1&light=1', wait_until='domcontentloaded')
    page.wait_for_function("window.firstFrame?.done && window.__VH?.WORLD.cityV2State === 'ready' && __VH.WORLD.cityV2.kit.state !== 'loading'")
    assert page.evaluate("__VH.WORLD.cityV2.kit.state") == 'ready', 'the old kit did not load'
    page.wait_for_load_state('networkidle')
    page.evaluate(tb.SETUP)
    return ctx, page


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', default='tools/world2/cbd_compare')
    p.add_argument('--only', default=','.join([*SHOTS, 'details']))
    a = p.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/index.html'
    with sync_playwright() as pw:
        browser = tc.launch(pw)
        old = None
        new = tc.open_page(browser, url, 'PHONE_MED', query='?world=2&cbd=1', viewport=(844, 390))[1]
        new.evaluate(tb.SETUP)
        for name in a.only.split(','):
            if name == 'details':
                sheet = Image.new('RGB', (1248, 4 * 315), (16, 18, 22))
                for i, (text, hour, pose) in enumerate(DETAILS):
                    im = Image.open(io.BytesIO(base64.b64decode(new.evaluate(DRAW, [pose, hour, True])))).convert('RGB').resize((620, 287), Image.LANCZOS)
                    x, y = i % 2 * 628, i // 2 * 315
                    sheet.paste(im, (x, y + 24))
                    ImageDraw.Draw(sheet).text((x + 8, y + 7), text + f'  {hour} h', fill=(240, 240, 240))
                sheet.quantize(128, method=Image.Quantize.MAXCOVERAGE, kmeans=2, dither=Image.Dither.NONE).save(out / 'details.png', optimize=True)
                print(name, (out / 'details.png').stat().st_size, flush=True)
                continue
            old = old or open_old(browser, url, 'PHONE_MED', (844, 390))[1]
            _, hour, before, after = SHOTS[name]
            images = [Image.open(io.BytesIO(base64.b64decode(page.evaluate(DRAW, [pose, hour, w2])))).convert('RGB') for page, pose, w2 in ((old, before, False), (new, after, True))]
            w, h = images[0].size
            sheet = Image.new('RGB', (2 * w + 8, h + 28), (16, 18, 22))
            for i, (im, text) in enumerate(zip(images, (f'OLD CITY  ?city=1&kit=1&light=1  {hour} h', f'NEW DOWNTOWN  ?world=2&cbd=1  {hour} h'))):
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
