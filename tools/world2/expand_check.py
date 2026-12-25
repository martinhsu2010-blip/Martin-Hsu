"""T-032 L1 S2e-1 browser checks (E6) and paired budgets. Run from the repository root.

E6: four profiles; camera at three new-coast points: terrain 4 draw calls, sea present, no console
errors; then a 3 km teleport route over the new land (crosses ring snaps) for the B5 leak test.
Budgets: paired head vs baseline (same browser, same session) on PHONE_LOW and DESKTOP_HIGH:
draw calls / triangles / textures per pose identical, post-GC heap <= +6 MiB, W2.updateMs
p95 <= 4 ms and max <= 8 ms, bakeMs printed.
Usage: python3 tools/world2/expand_check.py [--base SHA] [--shots DIR] [PROFILE ...]
"""
import argparse
import base64
import http.server
import json
import shutil
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
from hw2_check import INIT, PROFILES, Quiet, SAVE, STREAM

BASE_SHA = '4fbcaa95bcdc9ee8f85c2fce5a97dfb0e5faba8b'
COAST = [('east', 2020, 0), ('north', 0, 2140), ('south', -300, -1900)]
# Screenshot poses: (name, x, z, look dx, look dz). (400,0) is the old east shore, now inland.
SHOTS = [('east', 2020, 0, 1, 0), ('north', 0, 2140, 0, 1), ('south', -300, -1900, 0, -1), ('old-shore', 400, 0, 1, 0)]
# The hw2 poses exist in both builds, so they pair head and baseline.
PAIRED = [[110, 26], [0, 468], [-720, 700], [-1365, 985]]
QUERY = '?world=2&fps=1&city=1&house=1&kit=1&light=1'

SHOT = """([x, z, dx, dz]) => {
    const {camera,renderer,scene,world2:w}=__VH;
    w.prime(x,z);
    const y=Math.max(0,w.heightAt(x,z));
    camera.position.set(x-150*dx,y+45,z-150*dz);
    camera.lookAt(x+250*dx,0,z+250*dz);
    camera.updateMatrixWorld(true);
    renderer.render(scene,camera);
    // Read the canvas in the same task as the render (no HUD, no preserveDrawingBuffer needed).
    return {h:w.heightAt(x,z),surface:w.surfaceAt(x,z),png:renderer.domElement.toDataURL('image/png')};
}"""

VIEW = """async ([poses, shots]) => {
    const {camera,renderer,scene,world2:w}=__VH;
    const {info}=renderer;
    info.autoReset=false;
    const rings=scene.children.filter(m=>m.name.startsWith('W2 terrain '));
    let calls=0, triangles=0;
    for(const m of rings) m.onAfterRender=()=>{calls++; triangles+=m.geometry.index.count/3};
    const sea=scene.children.find(m=>m.name==='W2 water sea');
    const views=[];
    for(const [x,z] of poses) {
        w.prime(x,z);
        w.update(x,z,1/60);
        const y=Math.max(0,w.heightAt(x,z));
        camera.position.set(x,y+(shots?40:5),z-(shots?60:10));
        camera.lookAt(x,y,z+20);
        camera.updateMatrixWorld(true);
        calls=triangles=0;
        let seaDrawn=0;
        if(sea) sea.onAfterRender=()=>{seaDrawn++};
        info.reset();
        renderer.render(scene,camera);
        gc(); gc();
        views.push({x,z,h:w.heightAt(x,z),surface:w.surfaceAt(x,z),calls:info.render.calls,triangles:info.render.triangles,
            textures:info.memory.textures,geometries:info.memory.geometries,terrain:{calls,triangles},
            sea:!!sea&&sea.visible,seaDrawn,heap:performance.memory.usedJSHeapSize});
    }
    for(const m of rings) m.onAfterRender=()=>{};
    if(sea) sea.onAfterRender=()=>{};
    info.autoReset=true;
    return {views,bake:w.bakeMs,extent:w.extent};
}"""

# 3.3 km over new land from the south-east to the north-east coast, then back:
# every 16 m, so every ring snap (64 m) is crossed many times.
LEAK = """async () => {
    const {world2:w, PLAYER, renderer, camera, scene, physicsWorld}=__VH;
    const p=PLAYER.body.position, points=[];
    for(let z=-1800;z<=1500;z+=16) points.push([1400+300*Math.sin(z/500),z]);
    const span=Math.hypot(points.at(-1)[0]-points[0][0],points.at(-1)[1]-points[0][1]);
    const steps=[0,0,0,0];
    // Chunks load within 3 ms per update, so a slow runner skips some and holds fewer bodies for one lap.
    // The clock stands still inside update(): every chunk loads when it is asked for, on any machine.
    function update(x,z) {
        const now=performance.now, t=now.call(performance);
        performance.now=()=>t;
        try { w.update(x,z,1/60); } finally { performance.now=now; }
    }
    function cycle() {
        w.prime(...points[0]);
        for(const [x,z] of points) {
            p.set(x,w.heightAt(x,z)+1.22,z);
            PLAYER.body.aabbNeedsUpdate=true;
            camera.position.set(x,p.y+6,z);
            camera.lookAt(x-20,p.y,z);
            update(x,z);
            if(w.rebuild.level>=0) steps[w.rebuild.level]++;
            renderer.render(scene,camera);
        }
    }
    async function sample() {
        const end=points.at(-1);
        w.prime(end[0],end[1]); // settle chunk streaming: on slow CI runners the loads lag the route (31 vs 30 bodies)
        renderer.getContext().finish();
        await new Promise(requestAnimationFrame);
        gc(); gc();
        return {bodies:physicsWorld.bodies.length,...renderer.info.memory,heap:performance.memory.usedJSHeapSize};
    }
    cycle(); cycle();
    const before=await sample(), samples=[];
    steps.fill(0);
    for(let i=0;i<30;i++) { cycle(); samples.push(await sample()); }
    const delta=samples.at(-1).heap-before.heap;
    let largest=0;
    for(let i=15;i<30;i++) largest=Math.max(largest,samples[i].heap-samples[i-1].heap);
    const growth=samples.at(-1).heap-samples[14].heap-largest;
    const exact=samples.every(s=>['bodies','geometries','textures'].every(k=>s[k]===before[k]));
    const land=points.filter(([x,z])=>w.heightAt(x,z)>=0).length;
    return {span,points:points.length,land,before,after:samples.at(-1),delta,largest,growth,exact,steps};
}"""


def open_page(browser, url, profile, baseline=False, viewport=(640, 360), extra=''):
    device = profile.split('_')[0]
    ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, service_workers='block',
                              user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    page = ctx.new_page()
    page.set_default_timeout(180000)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
    # This check compares terrain and coast with a build that has no car model on the island: neither side loads it.
    page.route('**/models/ferrari.glb*', lambda route: route.fulfill(body=b'{}', content_type='model/gltf-binary'))
    if baseline:
        for path in ('index.html', 'js/world2/index.js', 'js/world2/terrain.js', 'js/world2/base.js',
                     'js/world2/clipmap.js', 'js/world2/water.js', 'js/world2/chunks.js'):
            body = subprocess.check_output(['git', 'show', BASE_SHA + ':' + path])
            kind = 'text/html' if path.endswith('html') else 'text/javascript'
            page.route('**/' + path + '*', lambda route, request=None, *, b=body, k=kind: route.fulfill(body=b, content_type=k))
        page.route('**/models/Soldier.glb', lambda route: route.fulfill(path='models/people/hero.glb'))  # T-041: the same player on both sides
    page.goto(url + QUERY + extra, wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2')
    page.wait_for_load_state('networkidle')
    page.wait_for_function('!!__VH.PLAYER.mixer')
    page.evaluate('new Promise(requestAnimationFrame)')
    cdp = ctx.new_cdp_session(page)
    return ctx, page, errors, cdp


def heap(page, cdp):
    """Post-GC JS heap plus ArrayBuffer backing stores (the Float32 grid lives there)."""
    page.evaluate('gc(); gc();')
    u = cdp.send('Runtime.getHeapUsage')
    return {'js': u['usedSize'], 'backing': u.get('backingStorageSize', 0), 'embedder': u.get('embedderHeapUsedSize', 0),
            'total': u['usedSize'] + u.get('backingStorageSize', 0) + u.get('embedderHeapUsedSize', 0)}


def coast(browser, url, profile, shots):
    ctx, page, errors, _ = open_page(browser, url, profile)
    r = page.evaluate(VIEW, [[[x, z] for _, x, z in COAST], False])
    print(profile, 'coast', json.dumps(r), flush=True)
    # The three poses are new land (sea before S2e-1), seen with the sea plane present.
    ok = all(v['terrain']['calls'] == 4 and v['sea'] and v['h'] >= 0 for v in r['views'])
    if shots:
        for (name, x, z, dx, dz) in SHOTS:
            info = page.evaluate(SHOT, [x, z, dx, dz])
            png = base64.b64decode(info.pop('png').split(',', 1)[1])
            print(profile, 'shot', name, x, z, json.dumps(info), flush=True)
            (Path(shots) / f'coast-{name}-{profile}.png').write_bytes(png)
    leak = page.evaluate(LEAK)
    print(profile, 'leak', json.dumps(leak), flush=True)
    ok &= (leak['span'] >= 3000 and leak['land'] >= .9 * leak['points'] and leak['exact'] and min(leak['steps']) >= 30 and
           leak['delta'] <= 2 * 1024 ** 2 and leak['growth'] <= 64 * 1024)
    ok &= not errors
    if errors:
        print(profile, 'errors', errors, flush=True)
    ctx.close()
    return ok


def paired(browser, url, profile):
    # T-034: paired without the sky, which the baseline does not have; sky=0 draws exactly what main draws
    # (sky_check.py K7) and the sky's own budget is sky_check.py B1-B7.
    out = {}
    for side in ('baseline', 'head'):
        ctx, page, errors, cdp = open_page(browser, url, profile, baseline=side == 'baseline', extra='&sky=0')
        views = page.evaluate(VIEW, [PAIRED, False])
        mem = heap(page, cdp)
        stream = page.evaluate(STREAM)
        out[side] = dict(bake=views['bake'], views=views['views'], heap=mem,
                         p95=stream['p95'], max=stream['max'], errors=errors)
        ctx.close()
    b, h = out['baseline'], out['head']
    keys = ('calls', 'triangles', 'textures')
    same = all(hv[k] == bv[k] and hv['terrain'] == bv['terrain'] for hv, bv in zip(h['views'], b['views']) for k in keys)
    dheap = h['heap']['total'] - b['heap']['total']
    table = dict(profile=profile, bakeMs=[round(b['bake']), round(h['bake'])],
                 ratio=round(h['bake'] / b['bake'], 2),
                 calls=[[v['calls'] for v in b['views']], [v['calls'] for v in h['views']]],
                 triangles=[[v['triangles'] for v in b['views']], [v['triangles'] for v in h['views']]],
                 textures=[[v['textures'] for v in b['views']], [v['textures'] for v in h['views']]],
                 heapMiB=[round(b['heap']['total'] / 2 ** 20, 2), round(h['heap']['total'] / 2 ** 20, 2)],
                 jsHeapMiB=[round(b['heap']['js'] / 2 ** 20, 2), round(h['heap']['js'] / 2 ** 20, 2)],
                 dHeapMiB=round(dheap / 2 ** 20, 2),
                 updateP95=[round(b['p95'], 3), round(h['p95'], 3)], updateMax=[round(b['max'], 3), round(h['max'], 3)])
    print('PAIRED', json.dumps(table), flush=True)
    ok = (same and h['p95'] <= 4 and h['max'] <= 8 and h['bake'] <= 1500 and not h['errors'] and not b['errors'])
    if profile == 'PHONE_LOW':
        ok &= dheap <= 6 * 2 ** 20
    return ok


def main():
    global BASE_SHA
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=BASE_SHA)
    ap.add_argument('--shots')
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    BASE_SHA = a.base
    if a.shots:
        Path(a.shots).mkdir(parents=True, exist_ok=True)
    profiles = a.profiles or PROFILES
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc',
                  '--disable-dev-shm-usage'])
        passed = True
        for profile in profiles:
            ok = coast(browser, url, profile, a.shots)
            print(profile, 'E6', 'PASS' if ok else 'FAIL', flush=True)
            passed &= ok
            if profile in ('PHONE_LOW', 'DESKTOP_HIGH'):
                ok = paired(browser, url, profile)
                print(profile, 'budgets', 'PASS' if ok else 'FAIL', flush=True)
                passed &= ok
        browser.close()
    print('RESULT:', 'PASS' if passed else 'FAIL')
    sys.exit(int(not passed))


if __name__ == '__main__':
    main()
