"""T-032 L2a-2a browser evidence. Run at the repo root with Playwright 1.55.0."""
import argparse
import base64
import http.server
import json
import os
from pathlib import Path
import shutil
import subprocess
import threading
from importlib.metadata import version

from playwright.sync_api import sync_playwright

import town_check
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
    parser.add_argument('--rc7-only', action='store_true', help='only the RC7 access/timing part')
    parser.add_argument('--rc7-slow', type=int, help='synthetic head install slowdown in ms (RC7 evidence)')
    parser.add_argument('profiles', nargs='*')
    args = parser.parse_args()
    assert version('playwright') == '1.55.0'
    if args.rc7_slow is not None:
        os.environ['RC7_SLOW_MS'] = str(args.rc7_slow)
    args.shots.mkdir(parents=True, exist_ok=True)
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}'
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info',
                  '--js-flags=--expose-gc', '--disable-dev-shm-usage'])
        if args.rc7_only:
            for profile in args.profiles or PROFILES:
                check_access(browser, url, profile, args.shots)
            browser.close()
            return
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
                check_rails(browser, url, profile, args.shots)
                # T-032 L3-0 Capeside (TD3 browser, TD5-TD8, TD10): paired with the L3-0 base.
                if profile in ('PHONE_LOW', 'DESKTOP_HIGH'):
                    assert town_check.run(browser, url + '/index.html', profile, args.shots), 'town_check ' + profile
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
    poses = dict(sea=(1815,-1650,1740,-1560,70,True),
                 freeway=(1680,-1510,1740,-1560,28,True),
                 town=(1775,1985,1727,2077,95,True),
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
    # T-032 L3-1: install and bake are no longer compared with the L2a-C base alone (that gate
    # crept with every addition): paired against the PR's own base main, plus a cumulative cap.
    ok, detail = rc7_timing(browser, url, profile, b)
    print('RC7 timing', profile, 'PASS' if ok else 'FAIL', json.dumps(detail), flush=True)
    assert ok, 'RC7 timing'


# T-032 L3-1 RC7 timing: the old gate was `install <= L2a-C install + 100 ms` and `bake <= 1.30 x
# L2a-C bake` from one load each. Now: the head and the PR's base main load alternately three times
# each in one browser (base first), the minimum of each side is compared: install <= base + 60 ms,
# bake <= 1.15 x base; the cumulative caps against the L2a-C load stay: install <= +250 ms, bake
# <= 1.30 x. RC7_SLOW_MS=<n> (or --rc7-slow) adds a busy wait of n ms to the head's install (the
# synthetic slowdown that shows the gates catch it); RC7_BASE=<sha> overrides the PR base.
L2AC = 'e0b8d56'
RC7_PAIRED_MS, RC7_CUMULATIVE_MS, RC7_PAIRED_BAKE, RC7_CUMULATIVE_BAKE = 60, 250, 1.15, 1.30
INSTALL_LINE = 'installMs = performance.now() - installStart;'


def pr_base():
    if os.environ.get('RC7_BASE'):
        return os.environ['RC7_BASE']
    # A pull_request checkout is the merge commit: its first parent is the base main.
    parents = subprocess.check_output(['git', 'rev-list', '--parents', '-n', '1', 'HEAD']).decode().split()
    if len(parents) > 2:
        return parents[1]
    return subprocess.check_output(['git', 'merge-base', 'HEAD', 'origin/main']).decode().strip()


def tree_context(browser, profile, sha=None, slow=0):
    """A context serving js/world2/** from commit sha (None: the working tree), index.js slowed by slow ms."""
    ctx = context(browser, profile, False, None)
    files = (subprocess.check_output(['git', 'ls-tree', '-r', '--name-only', sha, 'js/world2']).decode().split()
             if sha else [])
    for path in files:
        data = subprocess.check_output(['git', 'show', f'{sha}:{path}'])
        if path == 'js/world2/index.js':
            continue
        ctx.route('**/'+path+'*', lambda route, request=None, *, body=data: route.fulfill(
            body=body, content_type='text/javascript'))
    index = (subprocess.check_output(['git', 'show', f'{sha}:js/world2/index.js']).decode() if sha
             else Path('js/world2/index.js').read_text())
    assert INSTALL_LINE in index
    if slow:
        index = index.replace(INSTALL_LINE, f'{{ const t = performance.now(); while (performance.now() - t < {slow}); window.__rc7Slow = {slow}; }} ' + INSTALL_LINE)
    ctx.route('**/js/world2/index.js*', lambda route, request=None, *, body=index: route.fulfill(
        body=body, content_type='text/javascript'))
    return ctx


def rc7_verdict(base, head, l2ac):
    """base, head: lists of {install, bake}; l2ac: one {install, bake}. Pure (the synthetic demos use it)."""
    bi, hi = min(r['install'] for r in base), min(r['install'] for r in head)
    bb, hb = min(r['bake'] for r in base), min(r['bake'] for r in head)
    d = dict(base=pr_base()[:12], installBase=round(bi, 1), installHead=round(hi, 1), pairedMs=round(hi - bi, 1),
             cumulativeMs=round(hi - l2ac['install'], 1), bakeRatio=round(hb / bb, 3), bakeCumulative=round(hb / l2ac['bake'], 3),
             samples=dict(base=[round(r['install']) for r in base], head=[round(r['install']) for r in head]),
             legacy='PASS' if head[-1]['install'] <= l2ac['install'] + 100 and head[-1]['bake'] <= 1.30 * l2ac['bake'] else 'FAIL')
    ok = (hi <= bi + RC7_PAIRED_MS and hi <= l2ac['install'] + RC7_CUMULATIVE_MS
          and hb <= RC7_PAIRED_BAKE * bb and hb <= RC7_CUMULATIVE_BAKE * l2ac['bake'])
    return ok, d


def rc7_timing(browser, url, profile, l2ac, slow=None):
    slow = int(os.environ.get('RC7_SLOW_MS', '0')) if slow is None else slow
    base, loads = pr_base(), {'base': [], 'head': []}
    for n in range(6):
        side = ('base', 'head')[n % 2]
        ctx = tree_context(browser, profile, base if side == 'base' else None, slow if side == 'head' else 0)
        page, errors = open_world_page(ctx, url+'/index.html', BUDGET_QUERY, profile)
        loads[side].append(page.evaluate('({install: __VH.world2.installMs, bake: __VH.world2.bakeMs, slow: window.__rc7Slow || 0})'))
        assert loads[side][-1]['slow'] == (slow if side == 'head' else 0), 'synthetic slowdown not applied'
        assert not errors, errors
        ctx.close()
    ok, detail = rc7_verdict(loads['base'], loads['head'], l2ac)
    detail['slowMs'] = slow
    return ok, detail


# T-032 L2a-3b: RD5 minimap roads and RD8 views, plus the part budgets against main.
MAIN_3B = '17b3e3bb8eff4799664a33c10d62dfe1b40728f4'
MASK_CALL = 'const drawLand = landMask(terrain.grid, water.river2EndX);'
MASK_HOOK = 'window.__landMask = () => landMask(terrain.grid, water.river2EndX);\n    ' + MASK_CALL
MINIMAP = """async (scales) => {
  const {world2:w} = __VH, {ROADS2, DECKS} = await import('/js/world2/roads.js');
  const active = ROADS2.filter(r => !r.needsDeck || DECKS.some(d => d.id === r.id));
  const near = (x, z) => { let m = Infinity;
    for (const r of active) for (let i = 1; i < r.pts.length; i++) {
      const [a, b] = r.pts[i-1], dx = r.pts[i][0]-a, dz = r.pts[i][1]-b;
      const t = Math.max(0, Math.min(1, ((x-a)*dx + (z-b)*dz) / (dx*dx + dz*dz)));
      m = Math.min(m, Math.hypot(x-a-t*dx, z-b-t*dz)); }
    return m; };
  const roads = [], lands = [];
  for (const r of active) {
    let s = 0;
    for (let i = 1; i < r.pts.length; i++) {
      const [a, b] = r.pts[i-1], l = Math.hypot(r.pts[i][0]-a, r.pts[i][1]-b);
      for (let t = Math.ceil((s - 30) / 150) * 150 + 30 - s; t < l; t += 150) roads.push([r.cls, a + (r.pts[i][0]-a)*t/l, b + (r.pts[i][1]-b)*t/l]);
      s += l;
    }
  }
  for (let x = -1600; x < 2600; x += 97) for (let z = -2800; z < 3400; z += 97) {
    if ([[0,0],[40,0],[-40,0],[0,40],[0,-40]].some(([u,v]) => w.heightAt(x+u, z+v) <= 3)) continue;
    if (near(x, z) > 60) lands.push(['land', x, z]);
  }
  const pick = list => Array.from({length: 40}, (_, i) => list[Math.floor((i + 0.5) * list.length / 40)]);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), out = {};
  for (const scale of scales) {
    const rows = [];
    for (const [kind, x, z] of [...pick(roads), ...pick(lands)]) {
      g.fillStyle = '#1b2433'; g.fillRect(0, 0, 64, 64);
      w.drawLand(g, x - 32.5/scale, z - 32.5/scale, scale);
      // A lane is 0.88 px wide on the radar: a road point is road-light anywhere in its 3x3 block
      // (land 80,116,85; river 70,130,165; sea 24,62,92). A land point is exactly land.
      const px = g.getImageData(31, 31, 3, 3).data, [R, G, B] = px.slice(16, 19);
      let light = false;
      for (let k = 0; k < 36; k += 4) light ||= px[k] >= 100 && px[k+1] >= 128;
      const ok = kind === 'land' ? Math.abs(R-80) <= 10 && Math.abs(G-116) <= 10 && Math.abs(B-85) <= 10 : light;
      rows.push([kind, Math.round(x), Math.round(z), [R, G, B], ok]);
    }
    out[scale] = {road: rows.filter(r => r[0] !== 'land' && r[4]).length, land: rows.filter(r => r[0] === 'land' && r[4]).length,
      roads: rows.filter(r => r[0] !== 'land').length, lands: rows.filter(r => r[0] === 'land').length, misses: rows.filter(r => !r[4]).slice(0, 6)};
  }
  const times = [];
  for (let i = 0; i < 9; i++) { const t = performance.now(); window.__landMask(); times.push(performance.now() - t); }
  let size; w.drawLand({drawImage: (img) => size = [img.width, img.height]}, 0, 0, 1);
  return {scales: out, maskMs: times.sort((a, b) => a - b)[4], size};
}"""
MAP_SHOT = """([x, z, scale, size]) => {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); g.fillStyle = '#1b2433'; g.fillRect(0, 0, size, size);
  __VH.world2.drawLand(g, x - size/2/scale, z - size/2/scale, scale);
  return c.toDataURL('image/png').split(',')[1];
}"""
RAIL_SHOT = """async () => {
  const {STATE,WORLD,world2:w,physicsWorld,PLAYER,INPUT,camera,renderer,scene,skyAtHour,applySkyParams} = __VH;
  const {DECKS} = await import('/js/world2/roads.js'), d = DECKS.find(d => d.id === 'C20–C21#0');
  const car = WORLD.vehicles[0], b = car.chassisBody, dt = 1/60, i = Math.floor(d.pts.length/2);
  const [x, z] = d.pts[i], [u, v] = d.pts[i+1], y = d.y[i], yaw = Math.atan2(u-x, v-z), out = yaw + Math.PI/2;
  const off = d.half - 1.5, hx = x + off*Math.sin(out), hz = z + off*Math.cos(out), head = out - Math.PI/4;
  STATE.mode = 'CAR'; STATE.currentVehicle = car; PLAYER.body.position.set(x, y + 40, z); PLAYER.body.sleep();
  b.position.set(hx - 6*Math.sin(head), y + 0.9, hz - 6*Math.cos(head)); b.quaternion.setFromEuler(0, head, 0);
  b.velocity.set(40*Math.sin(head), 0, 40*Math.cos(head)); b.angularVelocity.setZero(); b.aabbNeedsUpdate = true; b.wakeUp();
  w.prime(x, z);
  for (let k = 0; k < 240; k++) { INPUT.backward = k >= 30; STATE.time += dt; w.update(b.position.x, b.position.z, dt); physicsWorld.step(dt); car.update(dt); }
  INPUT.backward = false;
  const p = b.position;
  STATE.timeOfDay = 12; applySkyParams(skyAtHour(12));
  camera.position.set(p.x - 9*Math.sin(out) - 6*Math.sin(yaw), p.y + 3.5, p.z - 9*Math.cos(out) - 6*Math.cos(yaw));
  camera.lookAt(p.x + 1.5*Math.sin(out), p.y, p.z + 1.5*Math.cos(out));
  w.update(p.x, p.z, dt); car.update(0);
  renderer.render(scene, camera);
  return [renderer.domElement.toDataURL('image/png').split(',')[1], [p.x, p.y, p.z], y];
}"""


def check_rails(browser, url, profile, directory):
    shots = profile in ('PHONE_LOW', 'DESKTOP_HIGH')
    loads = {'main': [], 'head': []}
    results = {}
    # Two alternating loads per side; install time and heap use the lower sample.
    for n, side in enumerate(('main', 'head', 'main', 'head')):
        ctx = context(browser, profile, side == 'main', MAIN_3B)
        body = (subprocess.check_output(['git', 'show', f'{MAIN_3B}:js/world2/index.js']).decode() if side == 'main'
                else Path('js/world2/index.js').read_text())
        assert MASK_CALL in body
        body = body.replace(MASK_CALL, MASK_HOOK)
        ctx.route('**/js/world2/index.js*', lambda route, request=None, *, data=body: route.fulfill(
            body=data, content_type='text/javascript'))
        page, errors = open_world_page(ctx, url+'/index.html', BUDGET_QUERY, profile)
        cdp = ctx.new_cdp_session(page)
        mem = heap(page, cdp)['total']
        stats = page.evaluate(MEASURE)
        loads[side].append(dict(heap=mem, install=stats['install'], bake=stats['bake']))
        if n >= 2:
            calls = [r['totalCalls'] for r in page.evaluate(BUDGET_EVAL, POSES)]
            calls += page.evaluate(CHECK_ROAD_POSES, list(DECK_POSES.values()))['calls']
            extra = page.evaluate("""() => __VH.scene.children.filter(o=>o.name==='W2 structures')
                .reduce((n,o)=>n+o.geometry.index.count/3,0)""")
            minimap = page.evaluate(MINIMAP, [0.11, 0.35])
            before = heap(page, cdp)['total']
            page.evaluate('window.__keep = [__landMask(), __landMask(), __landMask(), __landMask()]')
            minimap['maskHeap'] = (heap(page, cdp)['total'] - before) / 4
            page.evaluate('window.__keep = null')
            results[side] = dict(calls=calls, triangles=stats['triangles'] + extra, lights=stats['lights'], minimap=minimap)
            if shots:
                prefix = directory / f'{profile}-{side}-RD8'
                for scale in (0.11, 0.35):
                    data = page.evaluate(MAP_SHOT, [1950, 300, scale, 280])
                    Path(f'{prefix}-minimap-{scale}.png').write_bytes(base64.b64decode(data))
                for name, pose in (('I14', (1000, 1880, 880, 1830, 60, True)), ('I15', DECK_POSES['I15'])):
                    data = page.evaluate(DECK_SHOT, [name, *pose])
                    Path(f'{prefix}-{name}.png').write_bytes(base64.b64decode(data))
                if side == 'head':
                    data, where, deck = page.evaluate(RAIL_SHOT)
                    Path(f'{prefix}-rail-stop.png').write_bytes(base64.b64decode(data))
                    print('RD8 rail stop', profile, where, deck, flush=True)
                    assert abs(where[1] - 0.9 - deck) < 1.5, 'car left the bridge in the RD8 view'
        assert not errors, errors
        ctx.close()
    b, h = results['main'], results['head']
    lb = {k: min(r[k] for r in loads['main']) for k in ('heap', 'install', 'bake')}
    lh = {k: min(r[k] for r in loads['head']) for k in ('heap', 'install', 'bake')}
    print('RD budgets', profile, json.dumps(dict(main=dict(b, **lb), head=dict(h, **lh))), flush=True)
    m = h['minimap']
    for scale, row in m['scales'].items():
        print('RD5', profile, scale, 'road', row['road'], '/', row['roads'], 'land', row['land'], '/', row['lands'],
              'main road', b['minimap']['scales'][scale]['road'], row['misses'], flush=True)
        assert row['roads'] == row['lands'] == 40 and row['road'] == 40 and row['land'] == 40
    assert m['size'] == b['minimap']['size']
    assert m['maskMs'] <= b['minimap']['maskMs'] + 30
    assert m['maskHeap'] <= b['minimap']['maskHeap'] + 1024**2
    print('RD5 PASS', profile, 'maskMs', m['maskMs'], 'vs', b['minimap']['maskMs'], 'maskHeap', m['maskHeap'], 'vs',
          b['minimap']['maskHeap'], 'size', m['size'], flush=True)
    assert all(x <= y for x, y in zip(h['calls'], b['calls'])), 'draw calls'
    assert h['triangles'] <= b['triangles'] + 2000, 'triangles'
    assert h['lights'] == b['lights']
    assert lh['heap'] <= lb['heap'] + 2 * 1024**2, 'heap'
    # L3-1: install time is gated by rc7_timing (paired against the PR's own base, +60 ms, and a cumulative
    # cap against L2a-C); against the fixed 3b build here only that cumulative cap applies (the +60 ms
    # against a fixed SHA is the creep the spec retired: it failed on PHONE_MED with the PR itself at -6.8 ms paired).
    assert lh['install'] <= lb['install'] + RC7_CUMULATIVE_MS, 'install'
    assert lh['bake'] <= 1.30 * lb['bake'], 'bake'
    print('RD budgets PASS', profile, flush=True)


if __name__ == '__main__':
    main()
