"""T-032 L2a-2a browser evidence. Run at the repo root with Playwright 1.55.0."""
import argparse
import base64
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
         'js/world2/roads.js', 'js/world2/roadmesh.js', 'tools/world_preview/world.js']
MEASURE = """async () => {
  const {scene,world2:w,camera,renderer}=__VH;
  // Exercise all six road layers (4 classes, guard rails, junction decals).
  for (const [x,z] of [[900,-40],[1660,-1588],[1584,674],[1180,220],[1040,-215]]) {
    w.prime(x,z);
    camera.position.set(x,w.heightAt(x,z)+8,z);
    camera.lookAt(x+20,w.heightAt(x,z),z);
    renderer.render(scene,camera);
  }
  const roads=scene.children.filter(obj=>obj.name.startsWith('W2 road '));
  const maps=[...new Set(roads.map(obj=>obj.material.map).filter(Boolean))];
  if(roads.length && (w.surfaceAt(900,-40)!=='road' || w.surfaceAt(1950,300)==='road'))
    throw Error('surfaceAt junction/deck');
  let widenedOk=false;
  if(roads.length) {
    const mod=await import('/js/world2/roads.js');
    const fw=mod.ROADS2.find(r=>r.cls==='freeway'&&!r.needsDeck&&r.pts.length>10);
    if(fw) {
      const i=Math.floor(fw.pts.length/2),[x,z]=fw.pts[i],[u,v]=fw.pts[i+1];
      const l=Math.hypot(u-x,v-z),nx=-(v-z)/l,nz=(u-x)/l;
      widenedOk=w.surfaceAt(x+nx*15,z+nz*15)==='road'&&w.surfaceAt(x-nx*15,z-nz*15)==='road';
    }
  }
  const byName=Object.fromEntries(roads.map(obj=>[obj.name,obj]));
  const fwData=byName['W2 road freeway']?.userData||{};
  const railData=byName['W2 road rails']?.userData||{};
  const decalData=byName['W2 road decals']?.userData||{};
  return {classes:roads.map(obj=>obj.name),
    triangles:roads.reduce((sum,obj)=>sum+(obj.geometry.index?obj.geometry.index.count/3:0),0),
    maps:maps.map(t=>[t.image.width,t.image.height]),bake:w.bakeMs,install:w.installMs,
    lights:scene.children.filter(obj=>obj.isLight).length,
    lit:roads.length>0&&roads.every(obj=>!obj.material.isMeshBasicMaterial),
    offsetOk:roads.length>0&&roads.filter(obj=>obj.name!=='W2 road rails').every(obj=>obj.material.polygonOffset===true),
    widenedOk,
    userData:{median:fwData.medianStretches||0,medianLength:fwData.medianLength||0,
      rails:{stretches:railData.stretches||0,posts:railData.posts||0,laneStretches:railData.laneStretches??-1,byClass:railData.byClass||{}},
      decals:{junctions:decalData.junctions||0,zebras:decalData.zebras||0,stopLines:decalData.stopLines||0}}};
}"""
SHOT = """([x,z,u,v,dy=8,noon=false]) => {
  const {camera,renderer,scene,world2:w,STATE,skyAtHour,applySkyParams}=__VH;
  const prev=STATE.timeOfDay;
  if(noon) { STATE.timeOfDay=12; applySkyParams(skyAtHour(12)); }
  w.prime(x,z);
  camera.position.set(x,w.heightAt(x,z)+dy,z);
  camera.lookAt(u,w.heightAt(u,v)+(dy<4?1.2:1),v);
  w.update(x,z,1/60);
  renderer.render(scene,camera);
  const layers=scene.children.filter(obj=>obj.name.startsWith('W2 road '));
  if(layers.length && !layers.some(obj=>obj.visible)) throw Error('missing road at camera');
  const png=renderer.domElement.toDataURL('image/png').split(',')[1];
  if(noon) { STATE.timeOfDay=prev; applySkyParams(skyAtHour(prev)); }
  return png;
}"""
CHECK_ROAD_POSES = """(poses) => {
  const {camera,renderer,scene,world2:w,STATE,skyAtHour,applySkyParams}=__VH;
  const prev=STATE.timeOfDay;
  STATE.timeOfDay=12; applySkyParams(skyAtHour(12));
  const {info}=renderer,calls=[],stable=[];
  for(const [x,z,u,v,dy=8] of poses) {
    w.prime(x,z);
    const y=w.heightAt(x,z)+dy,ly=w.heightAt(u,v)+(dy<4?1.2:1);
    camera.position.set(x,y,z); camera.lookAt(u,ly,v);
    w.update(x,z,1/60);
    info.reset(); renderer.render(scene,camera);
    calls.push(info.render.calls);
    const visA=scene.children.filter(o=>o.name.startsWith('W2 road ')&&o.visible).map(o=>o.name).join(',');
    camera.position.set(x+.03,y+.03,z+.03); camera.lookAt(u,ly,v);
    renderer.render(scene,camera);
    const visB=scene.children.filter(o=>o.name.startsWith('W2 road ')&&o.visible).map(o=>o.name).join(',');
    stable.push(visA===visB);
  }
  STATE.timeOfDay=prev; applySkyParams(skyAtHour(prev));
  return {calls,stable};
}"""
CAMERAS = {
    'F6': (341, -842, 366, -935, 8, False),
    'junction': (875, -65, 912, -30, 8, False),
    'farmland': (1584, 674, 1628, 760, 8, False),
    'lighthouse': (1660, -1588, 1590, -1658, 8, False),
    'freeway_closeup': (1916, 1547, 1920, 1595, 2.5, True),
    'sol_mountain': (963, -97, 1001, -147, 6, True),
    'cross_junction': (674, 1624, 706, 1656, 12, True),
    'country_lane': (1584, 674, 1628, 760, 4, True),
}
ROAD_POSES = [CAMERAS[k] for k in ('F6', 'junction', 'lighthouse', 'freeway_closeup', 'sol_mountain', 'cross_junction')]


def git_has(sha, path):
    return subprocess.run(['git', 'cat-file', '-e', f'{sha}:{path}'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0


def context(browser, profile, baseline, sha):
    size = (390, 844) if profile.startswith('PHONE') else (1280, 720)
    ctx = browser.new_context(viewport=dict(zip(('width', 'height'), size)), service_workers='block',
        user_agent={'PHONE':'Android Mobile','TABLET':'iPad','DESKTOP':'Desktop'}[profile.split('_')[0]])
    if baseline:
        for path in FILES:
            if not git_has(sha, path):
                continue
            data = subprocess.check_output(['git', 'show', f'{sha}:{path}'])
            ctx.route('**/'+path+'*', lambda route, request=None, *, body=data: route.fulfill(
                body=body, content_type='text/javascript'))
    return ctx


def preview(ctx, url, baseline, sha, path):
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url+'/tools/world_preview/world.html', wait_until='domcontentloaded')
    page.wait_for_function('window.__preview?.ready', timeout=120000)
    box = page.get_by_label('遊戲道路資料')
    if baseline and not git_has(sha, 'js/world2/roads.js'):
        assert box.count() == 0
    else:
        box.check()
        assert box.is_checked()
    page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    page.screenshot(path=path)
    if not (baseline and not git_has(sha, 'js/world2/roads.js')):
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
                    preview(ctx, url, side == 'base', args.base, f'{prefix}-preview.png')
                    print('preview', profile, side, 'PASS', flush=True)
                if not args.preview_only:
                    page, errors = open_world_page(ctx, url+'/index.html', BUDGET_QUERY, profile)
                    mem = heap(page, ctx.new_cdp_session(page))['total']
                    rows = page.evaluate(BUDGET_EVAL, POSES)
                    road_pose_res = page.evaluate(CHECK_ROAD_POSES, ROAD_POSES)
                    stats = page.evaluate(MEASURE)
                    loaded = heap(page, ctx.new_cdp_session(page))['total']
                    results.append(dict(stats, heap=mem, loaded=loaded,
                        calls=[r['totalCalls'] for r in rows],
                        roadCalls=road_pose_res['calls'],
                        zfightStable=all(road_pose_res['stable'])))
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
                assert all(x <= y + 6 for x, y in zip(h['calls'], b['calls']))
                assert all(x <= y + 6 for x, y in zip(h['roadCalls'], b['roadCalls']))
                assert h['zfightStable']
                assert h['heap'] <= b['heap'] + 8 * 1024**2
                assert h['loaded'] <= b['loaded'] + 8 * 1024**2
                assert len(h['classes']) == 6 and 0 < h['triangles'] <= 90000
                assert 1 <= len(h['maps']) <= 2 and all(max(m) <= 512 for m in h['maps'])
                assert h['lights'] == b['lights'] and h['lit'] and h['offsetOk'] and h['widenedOk']
                assert h['userData']['median'] > 0
                assert h['userData']['rails']['stretches'] > 0 and h['userData']['rails']['posts'] > 0
                assert h['userData']['rails']['laneStretches'] == 0
                assert h['userData']['decals']['junctions'] == 25
            if not args.preview_only:
                check_decks(browser, url, profile, args.shots)
                check_access(browser, url, profile, args.shots)
        browser.close()


PART_A = '9805351458b71a41342fbc385b70895619cd4cc9'
DECK_POSES = {
    'I15': (1989, 392, 1950, 300, 36, True),
    'C20': (950, 2283, 915, 2272, 7.3, True),
    'I17': (1845, 393, 1850, 337, 16, True),
    'under': (1094, -1375, 1117, -1369, 2, True),
    'ramp': (1131, -1431, 1120, -1385, 16, True),
    'Plainview': (938, -1248, 880, -1240, 24, True),
    'Farmgate': (1560, 391, 1607, 425, 21, True),
    'C13': (2090, 270, 2015, 275, 25, True),
    'junction_fix': CAMERAS['cross_junction'],
    'airport_fix': (699, 1618, 700, 1650, 42, True),
}


DECK_SHOT = """([name,x,z,u,v,dy])=>{
  const {camera,renderer,scene,world2:w,STATE,skyAtHour,applySkyParams}=__VH;
  STATE.timeOfDay=12; applySkyParams(skyAtHour(12));
  w.prime(x,z);
  const fixed={I15:[36,4],C20:[dy,6.6],I17:[16,4],ramp:[16,18.5],C13:[25,4]};
  const [y,target]=fixed[name]||[w.heightAt(x,z)+dy,w.heightAt(u,v)+2];
  camera.position.set(x,y,z);camera.lookAt(u,target,v);
  w.update(x,z,1/60);
  renderer.render(scene,camera);
  return renderer.domElement.toDataURL('image/png').split(',')[1];
}"""


def check_decks(browser, url, profile, directory):
    # Install both sides before drawing or encoding any screenshots.
    results, pages = [], []
    for side in ('base', 'head'):
        ctx = context(browser, profile, side == 'base', PART_A)
        page, errors = open_world_page(ctx, url+'/index.html', BUDGET_QUERY, profile)
        mem = heap(page, ctx.new_cdp_session(page))['total']
        pages.append((side, ctx, page, errors, mem))
    for side, ctx, page, errors, mem in pages:
        prefix = directory / f'{profile}-{side}-RB'
        calls = [r['totalCalls'] for r in page.evaluate(BUDGET_EVAL, POSES)]
        road = page.evaluate(CHECK_ROAD_POSES, ROAD_POSES)
        stats = page.evaluate(MEASURE)
        if profile in ('PHONE_LOW', 'DESKTOP_HIGH'):
            for name, pose in DECK_POSES.items():
                data = page.evaluate(DECK_SHOT, [name,*pose])
                Path(f'{prefix}-{name}.png').write_bytes(base64.b64decode(data))
        extra = page.evaluate("""() => __VH.scene.children.filter(o=>o.name==='W2 structures')
            .reduce((n,o)=>n+o.geometry.index.count/3,0)""")
        results.append(dict(stats, heap=mem, calls=calls+road['calls'], extra=extra))
        assert not errors, errors
        if side == 'head':
            assert page.evaluate("typeof __VH.world2.deckHeightAt==='function'"), 'RB8 missing deck surface'
            assert all(road['stable'])
            if profile in ('PHONE_LOW', 'DESKTOP_HIGH'):
                page.goto(url+'/tools/world_preview/world.html')
                page.wait_for_function('window.__preview?.ready', timeout=120000)
                page.get_by_label('遊戲道路資料').check()
                assert page.get_by_text('待接路 (part C)', exact=False).count()
                for name in ('I15', 'C20-C21#0', 'Ridgeview-Orchards#12'):
                    page.get_by_role('button', name=name, exact=True).click()
                    page.wait_for_function('window.__preview.deckView === "'+name+'"')
                    page.screenshot(path=f'{prefix}-{name}-preview.png')
                print('RB9 PASS', profile, flush=True)
        ctx.close()
    b, h = results
    print('RB6', profile, json.dumps(results), flush=True)
    assert 0 < h['extra'] and h['triangles']+h['extra'] <= min(105000, b['triangles']+45000)
    assert h['maps'] == b['maps'] and h['lights'] == b['lights']
    assert h['heap'] <= b['heap'] + 4*1024**2
    assert all(x <= y+2 for x, y in zip(h['calls'], b['calls']))
    assert h['install'] <= (1500 if profile == 'DESKTOP_HIGH' else 3000)
    if profile == 'PHONE_LOW':
        assert h['install'] <= b['install']+300
    print('RB6 RB8 PASS', profile, flush=True)


def check_access(browser, url, profile, directory):
    poses = dict(sea=(1815,-1650,1740,-1560,45,True),
                 freeway=(1665,-1505,1740,-1560,22,True),
                 town=(1590,1890,1650,2000,105,True),
                 I14=(1000,1880,880,1830,60,True), ramp=DECK_POSES['ramp'])
    results, pages = [], []
    for side in ('main', 'head'):
        ctx = context(browser, profile, side == 'main', 'e0b8d56')
        page, errors = open_world_page(ctx, url+'/index.html', BUDGET_QUERY, profile)
        mem = heap(page, ctx.new_cdp_session(page))['total']
        pages.append((side, ctx, page, errors, mem))
    for side, ctx, page, errors, mem in pages:
        calls = page.evaluate(CHECK_ROAD_POSES, list(DECK_POSES.values()))['calls']
        stats = page.evaluate(MEASURE)
        extra = page.evaluate("""() => __VH.scene.children.filter(o=>o.name==='W2 structures')
            .reduce((n,o)=>n+o.geometry.index.count/3,0)""")
        results.append(dict(stats, heap=mem, calls=calls, extra=extra))
        if profile in ('PHONE_LOW', 'DESKTOP_HIGH'):
            for name, pose in poses.items():
                data = page.evaluate(DECK_SHOT, [name,*pose])
                (directory / f'{profile}-{side}-{name}.png').write_bytes(base64.b64decode(data))
        assert not errors, errors
        ctx.close()
    b, h = results
    print('RC7', profile, json.dumps(results), flush=True)
    assert all(x <= y+1 for x,y in zip(h['calls'], b['calls']))
    assert h['triangles']+h['extra'] <= 110000
    assert h['heap'] <= b['heap'] + 1024**2
    assert h['install'] <= b['install'] + 100
    assert h['bake'] <= 1.30*b['bake']


if __name__ == '__main__':
    main()
