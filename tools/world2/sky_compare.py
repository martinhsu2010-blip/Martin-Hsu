"""T-034: before (main when the task started) and after pictures of the World 2 sky.

Both sides: the game's own composer, PHONE_MED, the same window, hour, camera and moment. Left main, right new.
Usage: python3 tools/world2/sky_compare.py [--out DIR] [--only 05.8,sunset_drive] (needs Pillow; repository root)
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
from hw2_check import Quiet
from sky_check import MAIN, QUERY, WEATHER

SIZE, CELL = (844, 390), (720, 333)
# Views: eye, then a fixed target, or 't' / 'a': level, towards the sun or away from it.
CITY, CORE = ([420, 45, 330], [-100, 55, -150]), ([-240, 5, -345], [-236, 22, -430])
SEA, SEA_AWAY, LAND = ([404, 4, 470], 't'), ([404, 4, 470], 'a'), ([-900, None, 300], 't')
SHOTS = {
    '05.8': (5.8, CITY, LAND), '07.0': (7, CITY, SEA), '09.5': (9.5, CITY, CORE), '13.0': (13, CITY, CORE), '16.5': (16.5, CITY, SEA),
    '18.2': (18.2, CITY, SEA), '19.0': (19, CITY, SEA), '20.0': (20, CITY, SEA), '21.5': (21.5, CORE, SEA_AWAY),
    'sunset_drive': (18.8, 'drive', 'drive2'),
    **{f'weather_{n}': (i - 5, CITY, LAND if n == 'storm' else SEA_AWAY if n == 'night' else SEA) for i, n in enumerate(WEATHER)},
}
DRAW = """async ([eye, target, hour]) => {
    const {camera, STATE, skyAtHour, applySkyParams, applySkyPreset, PLAYER, world2: w, renderer, updateCameraAndLights} = __VH, wx = hour + 5;
    const apply = () => { STATE.dayCycle = hour >= 0; if (hour >= 0) { STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour)); } else applySkyPreset(wx); };
    apply(); S.scan = false; STATE.time = 100;
    if (typeof eye === 'string') {
        // The player's car in the right lane of an east-west street of downtown, the game's own camera behind it.
        const x = eye === 'drive' ? 150 : -150;
        H.place(x, -163, -Math.PI / 2, 14);
        for (let k = 0; k < 9000 && (!k || !w.cbd.settled); k++) w.update(x, -163, 1 / 60);
        __VH.CAM.initialized = false; __VH.CAM.yaw = -Math.PI / 2;
        for (let i = 0; i < 50; i++) { H.step(); updateCameraAndLights(1 / 60); }
        PLAYER.group.visible = false;
        for (let i = 0; i < 4; i++) S.draw();
        return renderer.domElement.toDataURL('image/png').split(',')[1];
    }
    if (STATE.mode === 'CAR') { STATE.mode = 'FOOT'; STATE.currentVehicle = null; }
    const p = skyAtHour(Math.max(0, hour)), az = (hour >= 0 ? p.azimuth : [145, 165, 125, 180, 200][wx]) * Math.PI / 180, s = target === 'a' ? -1 : 1;
    const y = eye[1] === null ? Math.max(0, w.heightAt(eye[0], eye[2])) + 3.5 : eye[1];
    for (let i = 0; i < 5; i++) {
        PLAYER.body.position.set(eye[0], y - 1.55, eye[2]);
        for (let k = 0; k < 9000 && (!k || !w.cbd.settled); k++) w.update(eye[0], eye[2], 1 / 60);
        PLAYER.group.visible = false; updateCameraAndLights(1 / 60);
        camera.position.set(eye[0], y, eye[2]);
        if (typeof target === 'string') camera.lookAt(eye[0] + s * Math.sin(az) * 100, y + 9, eye[2] + s * Math.cos(az) * 100); else camera.lookAt(...target);
        camera.updateMatrixWorld(true); if (i) S.draw();
    }
    return renderer.domElement.toDataURL('image/png').split(',')[1];
}"""


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', default='tools/world2/sky_compare')
    p.add_argument('--only', default=','.join(SHOTS))
    a = p.parse_args()
    out, names, got = Path(a.out), a.only.split(','), {}
    out.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        browser = tc.launch(pw)
        for side, serve in (('main', MAIN), ('new', None)):
            ctx, page, errors, _ = tc.open_page(browser, f'http://127.0.0.1:{server.server_port}/index.html', 'PHONE_MED', query=QUERY, viewport=SIZE, serve=serve)
            page.evaluate(tb.SETUP)
            for name in names:
                hour, *views = SHOTS[name]
                for row, v in enumerate(views):
                    png = page.evaluate(DRAW, [v, None, hour] if isinstance(v, str) else [*v, hour])
                    got[side, name, row] = Image.open(io.BytesIO(base64.b64decode(png))).convert('RGB').resize(CELL, Image.LANCZOS)
            assert not errors, errors[:3]
            ctx.close()
        browser.close()
    for name in names:
        sheet = Image.new('RGB', (CELL[0] * 2 + 6, CELL[1] * 2 + 6), 'white')
        for (side, n, row), im in got.items():
            if n == name:
                ImageDraw.Draw(im).text((8, 6), f'{"BEFORE (main)" if side == "main" else "AFTER"}  {name.replace("_", " ")}{"" if name[0].isalpha() else " h"}', fill='white', stroke_width=2, stroke_fill='black')
                sheet.paste(im, ((CELL[0] + 6) * (side == 'new'), (CELL[1] + 6) * row))
        sheet.save(out / f'{name}.jpg', quality=84, optimize=True)
        print(name, (out / f'{name}.jpg').stat().st_size // 1024, 'KiB')


if __name__ == '__main__':
    main()
