"""Paired R8 budgets and optional R9/R10 captures. Run from repo root with --shots DIR."""
import argparse
import base64
import http.server
from pathlib import Path
import shutil
import threading

from playwright.sync_api import sync_playwright
import lagoon_depth_check as lagoon
from hw2_check import PROFILES, Quiet
from water_check import BUDGET_EVAL, POSES

lagoon.BASE_SHA = '19c773a95301bdb810a40a133ebbaed8bbd89ad4'
lagoon.BASE_FILES = ('js/world2/base.js', 'js/world2/water.js')
KEYS = ('totalCalls', 'totalTris', 'textures', 'geometries')
VIEWS = {
    'sol': (850, -420, 6, 1236, -420),
    'east-bay': (2450, 330, 160, 2090, 300),
    'river': (1500, -200, 40, 1882, 120),
    'beach': (2200, -700, 3, 2500, -700),
    'knoll': (-300, -1400, 8, -300, -1760),
    'south-bay': (900, 3000, 60, 900, 2150),
    'airport': (700, 1050, 40, 1050, 1050),
}
SHOT = """([x,z,dy,a,b,pose]) => {
    const {world2:w,camera,renderer,scene}=__VH;
    w.prime(x,z);
    const y=pose?.[0] ?? Math.max(0,w.heightAt(x,z))+dy;
    const aim=pose?.[1] ?? Math.max(0,w.heightAt(a,b));
    camera.position.set(x,y,z);
    camera.lookAt(a,aim,b);
    camera.updateMatrixWorld(true);
    w.update(x,z,0);
    renderer.render(scene,camera);
    return [[y,aim],renderer.domElement.toDataURL().split(',')[1]];
}"""


def captures(browser, url, folder):
    folder.mkdir(parents=True, exist_ok=True)
    poses = {}
    for side in ('head', 'base'):
        ctx, page, errors = lagoon.open_page(browser, url, 'DESKTOP_HIGH', side == 'base', viewport=(1280, 720))
        for name, view in VIEWS.items():
            poses[name], png = page.evaluate(SHOT, [*view, poses.get(name)])
            (folder / f'{name}-{side}.png').write_bytes(base64.b64decode(png))
        ctx.close()
        assert not errors, errors
    for preview, view in [('island', 'bay'), ('world', 'sbay')]:
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        page.goto(url.replace('index.html', f'tools/world_preview/{preview}.html'))
        page.wait_for_function('window.__preview?.ready', timeout=120000)
        for key in ('top', view):
            page.click(f'[data-v="{key}"]')
            page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            page.screenshot(path=folder / f'{preview}-{key}.png')
        page.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--shots', type=Path)
    args = parser.parse_args()
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
                                     args=['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        if args.shots:
            captures(browser, url, args.shots)
        passed = True
        for profile in PROFILES:
            pair = []
            for baseline in (True, False):
                ctx, page, errors = lagoon.open_page(browser, url, profile, baseline, lagoon.BUDGET_QUERY)
                rows = page.evaluate(BUDGET_EVAL, POSES)
                pair.append([[p[k] for k in KEYS] for p in rows])
                ctx.close()
                assert not errors, errors
            same = pair[0] == pair[1]
            print(profile, 'PASS' if same else 'FAIL', pair, flush=True)
            passed &= same
        browser.close()
        return int(not passed)


if __name__ == '__main__':
    raise SystemExit(main())
