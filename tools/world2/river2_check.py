"""Paired W4, W7, W8. Run from root with Playwright 1.55.0 and --shots DIR."""
import argparse
import base64
import http.server
import json
from pathlib import Path
import shutil
import subprocess
import threading

from playwright.sync_api import sync_playwright
from hw2_check import INIT, PROFILES, Quiet, SAVE
from water_check import BUDGET_EVAL, POSES
from river_look_check import BUDGET_QUERY

BASE = '8a3aba03c1036e3d98c5afd649ee3db9e983fb25'
VIEWS = dict(river=[1560, -290, 14, 1696, -104], mouth=[1900, 120, 12, 1981, 230],
             east=[2450, 330, 60, 2090, 300], south=[900, 2900, 40, 900, 2350],
             wade=[1689, -108, 3.5, 1695.688, -104])
SHOT = """([x,z,dy,a,b,wade]) => {
    const {world2:w,camera,renderer,scene,PLAYER:p}=__VH;
    w.prime(x,z);
    const y=Math.max(0,w.heightAt(x,z))+dy, aim=Math.max(0,w.heightAt(a,b))+(wade?1:0);
    if(wade) {
        p.body.position.set(a,w.heightAt(a,b)-.25+1.22,b);
        p.group.position.copy(p.body.position); p.group.position.y-=.9;
        __VH.STATE.mode="FOOT"; p.group.visible=true; p.group.rotation.y=Math.PI;
        p.mixer.update(1/60); p.group.updateMatrixWorld(true);
        // Refresh the skinned pose after teleporting while animation frames are paused.
        p.group.traverse(m=>{ if(m.isSkinnedMesh) m.frustumCulled=false; });
    }
    camera.position.set(x,y,z); camera.lookAt(a,aim,b); camera.updateMatrixWorld(true);
    w.update(x,z,0);
    if(wade) renderer.render(scene,camera);
    renderer.render(scene,camera);
    return [y,aim,renderer.domElement.toDataURL()];
}"""
MAP = """() => {
    const c=document.createElement('canvas'); c.width=800; c.height=720;
    const g=c.getContext('2d'); g.imageSmoothingEnabled=false;
    __VH.world2.drawLand(g,1320,-400,1);
    const blue=g.getImageData(376,296,1,1).data[2];
    return [blue,c.toDataURL()];
}"""
OVERLAY = """() => {
    const w=__VH.world2, x=1695.688,z=-104, h=w.heightAt(x,z);
    const probe=(y,cockpit)=>{ w.swim.underwater({x,y,z},cockpit); return +w.swim.overlay.style.opacity; };
    return [probe(h+1.22,false),probe(h+.15,true),probe(h+1.22,false)];
}"""


def measure(browser, url, profile, side, folder):
    ctx = browser.new_context(viewport={'width': 480, 'height': 270}, service_workers='block',
                              user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad',
                                          'DESKTOP': 'Desktop'}[profile.split('_')[0]])
    page = ctx.new_page()
    page.set_default_timeout(240000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
    for name in ('water', 'base', 'index'):
        path = 'js/world2/' + name + '.js'
        body = subprocess.check_output(['git', 'show', BASE + ':' + path]).decode() if side == 'base' else Path(path).read_text()
        if name == 'index':
            call = body.split('const drawLand = ')[1].split(';')[0]
            body = body.replace('const drawLand = ' + call + ';', '''
                const times=[];
                for(let i=0;i<9;i++) {
                    const start=performance.now();
                    landMask(terrain.grid);
                    times.push(performance.now()-start);
                }
                window.maskMs=times.sort((a,b)=>a-b)[4];
                const drawLand = landMask(terrain.grid);'''.replace('landMask(terrain.grid)', call))
        page.route('**/' + path + '*', lambda route, request=None, *, data=body: route.fulfill(body=data, content_type='text/javascript'))
    page.goto(url + BUDGET_QUERY, wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2 && !!__VH.PLAYER.mixer && !!__VH.STATE.ferrariLOD')
    page.wait_for_load_state('networkidle')
    rows = page.evaluate(BUDGET_EVAL, POSES)
    calls = [r['totalCalls'] for r in rows]
    ms = page.evaluate('maskMs')
    blue, image = page.evaluate(MAP)
    overlay = page.evaluate(OVERLAY)
    print(profile, side, calls, 'maskMs', ms, 'blue', blue, 'overlay', overlay, flush=True)
    if folder and profile in ('PHONE_LOW', 'DESKTOP_HIGH'):
        page.set_viewport_size({'width': 960, 'height': 540})
        page.evaluate('new Promise(requestAnimationFrame)')

        def save(name, data):
            (folder / f'{profile}-{name}-{side}.png').write_bytes(base64.b64decode(data.split(',')[1]))
        if profile == 'DESKTOP_HIGH':
            save('map', image)
        for name, view in VIEWS.items():
            if profile == 'PHONE_LOW' and name != 'river':
                continue
            y, aim, png = page.evaluate(SHOT, [*view, name == 'wade'])
            print(name, view, y, aim, flush=True)
            save(name, png)
    ctx.close()
    assert not errors, errors
    return calls, ms, blue, overlay


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--shots', type=Path)
    parser.add_argument('profiles', nargs='*')
    args = parser.parse_args()
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    passed = True
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
                                     args=['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        for profile in args.profiles or PROFILES:
            b, h = [measure(browser, url, profile, side, args.shots) for side in ('base', 'head')]
            checks = dict(W4=b[0] == h[0], W7=h[1] <= b[1]+10,
                          W8=h[2] == 165 and h[3][0] == h[3][2] == 0 and h[3][1] >= .35)
            print(profile, checks, flush=True)
            passed &= all(checks.values())
        browser.close()
    return int(not passed)


if __name__ == '__main__':
    raise SystemExit(main())
