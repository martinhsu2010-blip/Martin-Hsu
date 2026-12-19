"""T-032 L2a-1 browser evidence. Run at the repo root with Playwright 1.55.0."""
import argparse
import http.server
import json
from pathlib import Path
import shutil
import subprocess
import threading
from importlib.metadata import version

from playwright.sync_api import sync_playwright
from hw2_check import PROFILES, Quiet
from water_check import BUDGET_EVAL, POSES, open_world_page
from river_look_check import BUDGET_QUERY
from expand_check import heap

BASE = '596950e719a5561defb02a18d380520e4d021c5f'
FILES = ['js/world2/index.js', 'js/world2/terrain.js', 'js/world2/clipmap.js',
         'tools/world_preview/world.js']
MEASURE = """() => {
  const {scene,world2:w,camera,renderer}=__VH;
  // Exercise the four class buffers before counting triangles and retained heap.
  for (const [x,z] of [[900,-40],[1660,-1588],[1584,674]]) {
    w.prime(x,z);
    camera.position.set(x,w.heightAt(x,z)+8,z);
    camera.lookAt(x+20,w.heightAt(x,z),z);
    renderer.render(scene,camera);
  }
  const roads=scene.children.filter(obj=>obj.name.startsWith('W2 road '));
  const maps=[...new Set(roads.map(obj=>obj.material.map))];
  if(roads.length && (w.surfaceAt(900,-40)!=='road' || w.surfaceAt(1950,300)==='road'))
    throw Error('surfaceAt junction/deck');
  return {classes:roads.map(obj=>obj.name),
    triangles:roads.reduce((sum,obj)=>sum+obj.geometry.index.count/3,0),
    maps:maps.map(t=>[t.image.width,t.image.height]),bake:w.bakeMs,install:w.installMs};
}"""
SHOT = """([x,z,u,v]) => {
  const {camera,renderer,scene,world2:w}=__VH;
  w.prime(x,z);
  camera.position.set(x,w.heightAt(x,z)+8,z);
  camera.lookAt(u,w.heightAt(u,v)+1,v);
  w.update(x,z,1/60);
  renderer.render(scene,camera);
  const layers=scene.children.filter(obj=>obj.name.startsWith('W2 road '));
  if(layers.length && !layers.some(obj=>obj.visible)) throw Error('missing road at camera');
  return renderer.domElement.toDataURL('image/png').split(',')[1];
}"""
CAMERAS = {'F6': (341,-842,366,-935), 'junction': (875,-65,912,-30),
           'farmland': (1584,674,1628,760), 'lighthouse': (1660,-1588,1590,-1658)}


def context(browser, profile, baseline, sha):
    size = (390, 844) if profile.startswith('PHONE') else (1280, 720)
    ctx = browser.new_context(viewport=dict(zip(('width', 'height'), size)), service_workers='block',
        user_agent={'PHONE':'Android Mobile','TABLET':'iPad','DESKTOP':'Desktop'}[profile.split('_')[0]])
    if baseline:
        for path in FILES:
            data = subprocess.check_output(['git', 'show', f'{sha}:{path}'])
            ctx.route('**/'+path+'*', lambda route, request=None, *, body=data: route.fulfill(
                body=body, content_type='text/javascript'))
    return ctx


def preview(ctx, url, baseline, path):
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url+'/tools/world_preview/world.html', wait_until='domcontentloaded')
    page.wait_for_function('window.__preview?.ready', timeout=120000)
    box = page.get_by_label('遊戲道路資料')
    if baseline:
        assert box.count() == 0
    else:
        box.check()
        assert box.is_checked()
    page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    page.screenshot(path=path)
    if not baseline:
        box.uncheck()
        assert not box.is_checked()
    assert not errors, errors
    page.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default=BASE)
    parser.add_argument('--shots', type=Path, required=True)
    parser.add_argument('--preview-only', action='store_true')
    parser.add_argument('profiles', nargs='*')
    args = parser.parse_args()
    assert version('playwright') == '1.55.0'
    args.shots.mkdir(parents=True, exist_ok=True)
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}'
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info',
                  '--js-flags=--expose-gc', '--disable-dev-shm-usage'])
        if not args.preview_only:
            # Same Chromium process, alternating order with one warm-up per variant.
            page = browser.new_page()
            src = subprocess.check_output(['git', 'show', f'{args.base}:js/world2/terrain.js'])
            page.route('**/baseline.js', lambda route: route.fulfill(body=src, content_type='text/javascript'))
            page.goto(url+'/js/world2/grid.js')
            timing = page.evaluate("""async()=>{
                const {ROADS2:roads,JUNCTIONS:junctions}=await import('./roads.js');
                const f=[(await import('./baseline.js')).bakeTerrain,(await import('./terrain.js')).bakeTerrain];
                const samples=[[],[]];
                for(let n=0;n<=5;n++) for(let j=0;j<2;j++){
                  let i=(n+j)%2;
                  const t=performance.now(); const r=f[i](i?{roads,junctions}:{});
                  const dt=performance.now()-t;
                  if(n)samples[i].push(dt);
                }
                const med=samples.map(a=>a.slice().sort((a,b)=>a-b)[2]);
                return {samples,med,ratio:med[1]/med[0]}
                }""")
            page.close()
            print('Chromium bake', timing, flush=True)
            assert timing['ratio'] <= 1.30
        for profile in args.profiles or PROFILES:
            results = []
            for side in ('base', 'head'):
                ctx = context(browser, profile, side == 'base', args.base)
                shots = profile in ('PHONE_LOW', 'DESKTOP_HIGH')
                prefix = args.shots / f'{profile}-{side}'
                if shots:
                    preview(ctx, url, side == 'base', f'{prefix}-preview.png')
                    print('preview', profile, side, 'PASS', flush=True)
                if not args.preview_only:
                    import base64
                    page, errors = open_world_page(ctx, url+'/index.html', BUDGET_QUERY, profile)
                    mem = heap(page, ctx.new_cdp_session(page))['total']
                    rows = page.evaluate(BUDGET_EVAL, POSES)
                    stats = page.evaluate(MEASURE)
                    loaded = heap(page, ctx.new_cdp_session(page))['total']
                    results.append(dict(stats, heap=mem, loaded=loaded, calls=[r['totalCalls'] for r in rows]))
                    if shots:
                        for name, pose in CAMERAS.items():
                            data = page.evaluate(SHOT, pose)
                            Path(f'{prefix}-{name}.png').write_bytes(base64.b64decode(data))
                    assert not errors, errors
                ctx.close()
            if results:
                b, h = results
                print(profile, json.dumps(results), flush=True)
                assert h['install'] <= (1500 if profile == 'DESKTOP_HIGH' else 3000)
                assert all(x<=y+4 for x,y in zip(h['calls'],b['calls']))
                assert h['heap'] <= b['heap']+6*1024**2
                assert h['loaded'] <= b['loaded']+6*1024**2
                assert len(h['classes']) == 4 and 0 < h['triangles'] <= 30000
                assert len(h['maps']) == 1 and max(h['maps'][0]) <= 256
        browser.close()


if __name__ == '__main__':
    main()
