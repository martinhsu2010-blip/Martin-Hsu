"""T-022 v1.3. Run from repository root with --base SHA --artifacts DIR."""
import argparse
import base64
import http.server
import json
from pathlib import Path
import shutil
import statistics
import subprocess
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from t014b2_site_a_facade_check import INIT_SCRIPT

MODULE = '/js/site-a-v2.js'
PRESETS = ('DESKTOP_HIGH', 'TABLET_MED', 'PHONE_LOW')
FIXTURE = dict(cash=5000, owned=[], jumps={}, deliveries=2, upgrade=1,
               collectedCrates=[], rewardCooldowns={}, language='en')
VIEWS = [
    ([-528, 6, -792], [-528, 5.5, -777]),
    ([-494, 11, -786], [-475, 10, -807]),
    ([-501, 24, -745], [-501, 8, -795]),
]


def replace(src, old, new):
    assert src.count(old) == 1, old
    return src.replace(old, new)


def instrument(src):
    src = replace(src, 'loadPolyHavenModels();', 'window.ph = loadPolyHavenModels();')
    return replace(src, 'window.__VH = { TREE_COLLIDERS',
                   'window.__VH = { PROFILE, composer, showcaseFacadeAnisotropy, TREE_COLLIDERS')


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if path not in self.server.files:
            return super().do_GET()
        data = self.server.files[path].encode()
        self.send_response(200)
        self.send_header('Content-Type', 'text/javascript' if path == MODULE else 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


CHECKPOINTS = """async () => {
    const {physicsWorld, teleportTo} = __VH;
    function sample() {
        const bodies = physicsWorld.bodies;
        return [bodies.length, bodies.reduce((s,b)=>s+b.shapes.length,0), localStorage.vh_save];
    }
    const first = sample();
    teleportTo(-501,-790);
    let last = sample(), stable = 0;
    for (let i=0; i<600; i++) {
        await new Promise(requestAnimationFrame);
        const next = sample();
        stable = last[0]===next[0] && last[1]===next[1] ? stable+1 : 0;
        if (stable===60) return [first,next];
        last = next;
    }
    throw Error('physics did not stabilize');
}"""

STATUS = """() => {
    const {WORLD,PROFILE,STATE,scene} = __VH, s = WORLD.showcaseSiteA;
    const originals = ['buildingAShell','buildingARoof','buildingBShell','buildingBRoof']
        .map(k=>s.meshes[k].visible);
    return {preset: PROFILE+'_'+STATE.quality, state:s.v2State, handle:'v2' in s,
        active:s.group.visible, originals, near:s.near.group.visible,
        street:s.meshes.streetAsphalt.visible && s.meshes.streetSidewalks.visible,
        installed:!!scene.getObjectByName('showcase_site_a_v2'), ms:window.installMs};
}"""

BUDGET = """async () => {
    const {WORLD,PROFILE,scene,setShowcaseSiteAVisible,showcaseFacadeAnisotropy} = __VH;
    const site = WORLD.showcaseSiteA, {group} = site.v2;
    const {installHouses} = await import('./js/site-a-v2.js');
    if (installHouses({site}) !== site.v2 || group !== site.v2.group) throw Error('rebuilt');
    if (group.parent!==scene || !group.visible || !group.userData.noBatch) throw Error('group');
    let tris=0, shadows=0, buffers=0, textures=0, bytes=0;
    for (const m of group.children) {
        const g=m.geometry, t=(g.index || g.attributes.position).count/3;
        const detail=['signs','glow','spills'].includes(m.name);
        if (!m.isMesh || !m.userData.noBatch || m.layers.mask!==(detail?2:1) || !m.receiveShadow)
            throw Error(m.name+' flags');
        tris+=t;
        if (m.castShadow) shadows+=t;
        for (const a of Object.values(g.attributes)) buffers+=a.array.byteLength;
        if (g.index) buffers+=g.index.array.byteLength;
        const tex=m.material.map;
        if (tex) {
            if (tex.anisotropy!==showcaseFacadeAnisotropy()) throw Error('anisotropy');
            textures++;
            for (let n=tex.image.width; n>=1; n>>=1) bytes+=n*n*4;
        }
        const p=g.attributes.position;
        for (let i=0;i<p.count;i++)
            if (p.getY(i)<4.8 && p.getZ(i)>=-795 && p.getZ(i)<=-785) throw Error('road: '+m.name);
    }
    for (const on of [false,true]) {
        setShowcaseSiteAVisible(on);
        if(group.visible!==on || site.group.visible!==on || site.near.group.visible ||
            Object.entries(site.meshes).some(([k,m])=>k.startsWith('building') && m.visible))
            throw Error('visibility');
    }
    return {meshes:group.children.length,tris,shadows,buffers,textures,bytes};
}"""

FRAME = """([view,sky,shot]) => {
    const {renderer:r,scene,camera,STATE,composer,WORLD,applySkyPreset,updateShowcaseSiteALOD} = __VH;
    if (sky!==null) {
        // animate is paused. Mirror the normal transform sync before aiming the shadow camera.
        const {PLAYER} = __VH, car = STATE.currentVehicle;
        if (STATE.mode==='CAR' && car) car.chassisGroup.position.copy(car.chassisBody.position);
        else {
            PLAYER.group.position.copy(PLAYER.body.position);
            PLAYER.group.position.y -= 0.9;
        }
        applySkyPreset(sky);
        __VH.updateCameraAndLights(0);
    }
    camera.position.set(...view[0]);
    camera.lookAt(...view[1]);
    camera.updateMatrixWorld();
    updateShowcaseSiteALOD(true);
    const info=r.info, ocean=WORLD.oceanMesh, before=ocean.onBeforeRender, shadow=r.shadowMap.render;
    const read=()=>[info.render.calls,info.render.triangles];
    const shadowPass=[0,0], mirror=[0,0];
    function count(fn,out) {
        return function(...args) {
            const a=read(), result=fn.apply(this,args), b=read();
            for(let i=0;i<2;i++) out[i]+=b[i]-a[i];
            return result;
        };
    }
    ocean.onBeforeRender=count(before,mirror);
    r.shadowMap.render=count(shadow,shadowPass);
    const auto=info.autoReset;
    info.autoReset=false;
    info.reset();
    if (STATE.usePostFX && composer) composer.render();
    else r.render(scene,camera);
    const total=read(), main=total.map((n,i)=>n-mirror[i]-shadowPass[i]);
    info.reset();
    info.autoReset=auto;
    ocean.onBeforeRender=before;
    r.shadowMap.render=shadow;
    let objects=0,visible=0;
    scene.traverse(()=>objects++);
    scene.traverseVisible(o=>{if(o.isMesh) visible++});
    const group=WORLD.showcaseSiteA.v2?.group;
    if(group && (group.getObjectByName('spills').visible!==(STATE.night>0.01) ||
        group.getObjectByName('glass').material.uniforms.uNight.value!==STATE.night)) throw Error('night');
    return {total,main,shadowPass,mirror,objects,visible,...info.memory,programs:info.programs.length,
        png:shot?r.domElement.toDataURL():null};
}"""

# Read the actual shader in isolation into a floating point target. Alpha masks the background.
GLASS = """() => {
    const {THREE:T,renderer:r,camera,scene,WORLD} = __VH;
    const m=WORLD.showcaseSiteA.v2.group.getObjectByName('glass');
    const test=new T.Scene(), target=new T.WebGLRenderTarget(160,90,{type:T.FloatType});
    test.fog=scene.fog;
    test.add(m.clone());
    const alpha=r.getClearAlpha();
    r.setClearAlpha(0);
    r.setRenderTarget(target);
    r.render(test,camera);
    const data=new Float32Array(160*90*4);
    r.readRenderTargetPixels(target,0,0,160,90,data);
    r.setRenderTarget(null);
    r.setClearAlpha(alpha);
    target.dispose();
    let samples=0,lit=0;
    for(let i=0;i<data.length;i+=4) {
        if(!Number.isFinite(data[i]+data[i+1]+data[i+2]+data[i+3])) throw Error('invalid glass pixel');
        if(data[i+3]>0) {
            samples++;
            if(data[i]+data[i+1]+data[i+2]>0) lit++;
        }
    }
    if(!lit || r.getContext().getError()) throw Error('glass readback');
    return [samples,lit];
}"""


def run(browser, server, preset, query='', base=False, fault='', render=False, out=None, expected=None):
    device, quality = preset.split('_')
    mobile = device != 'DESKTOP'
    viewport = dict(width=800, height=450)
    ua = {'TABLET': 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
          'PHONE': 'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'}
    ctx = browser.new_context(viewport=viewport, screen=viewport, is_mobile=mobile, has_touch=mobile,
                              service_workers='block', user_agent=ua.get(device))
    ctx.add_init_script(f'({INIT_SCRIPT})({json.dumps([device, quality])});'
                        f"localStorage.setItem('vh_save',JSON.stringify({json.dumps(FIXTURE)}));")
    page = ctx.new_page()
    requests, errors, warnings = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda req: requests.append(req.url) if req.url.endswith(MODULE) else None)
    page.on('console', lambda msg: (errors if msg.type == 'error' else warnings).append(msg.text)
            if msg.type in ('error', 'warning') else None)
    if fault == 'network':
        page.route('**'+MODULE, lambda route: route.abort())
    path = '/base.html' if base else '/index.html'
    print(preset, path+query, fault, flush=True)
    try:
        page.goto(f'http://127.0.0.1:{server.server_port}{path}?world=1'+query.replace('?', '&', 1), wait_until='networkidle', timeout=120000)
        page.evaluate('async()=>{await window.ph; await document.fonts.ready}')
        page.wait_for_function("()=>window.__VH && __VH.WORLD.showcaseSiteA.v2State!=='loading'")
        status = page.evaluate(STATUS)
        assert status['preset'] == preset, status
        enabled = not base and query == '?house=1'
        hidden = 'showcase=0' in query
        failed = fault in ('network', 'build', 'early')
        ready = enabled and not failed
        assert len(requests) == int(enabled), ('request', requests)
        assert status['active'] == (not hidden) and status['street'], status
        assert status['originals'] == [not ready]*4, ('originals', status)
        assert status['near'] == (not ready and not hidden), ('near', status)
        assert status['installed'] == status['handle'] == ready, status
        if enabled:
            assert status['state'] == ('failed' if failed else 'ready'), (status, warnings)
        else:
            assert page.evaluate("!('v2State' in __VH.WORLD.showcaseSiteA)")
        assert sum('[T-022]' in w for w in warnings) == int(failed), warnings
        result = {'ms': status.get('ms'), 'frames': []}
        if ready:
            b = result['budget'] = page.evaluate(BUDGET)
            print('budget', b, 'ms', result['ms'], flush=True)
            assert b['meshes'] <= 7 and b['tris'] <= 50000
            assert b['shadows'] <= (45000 if device == 'DESKTOP' else 0)
            assert b['buffers'] <= 5000000 and b['textures'] <= 3 and b['bytes'] <= 7000000
        if render:
            result['points'] = page.evaluate(CHECKPOINTS)
            print('checkpoints', result['points'], flush=True)
            if expected:
                assert result['points'] == expected['points'], expected['points']
            for sky in [1, 3]:
                for i, view in enumerate(VIEWS):
                    shot = ready and i == 0
                    frame = page.evaluate(FRAME, [view, sky if i == 0 else None, shot])
                    png = frame.pop('png')
                    print(sky, i, frame, flush=True)
                    if expected:
                        ref = expected['frames'][len(result['frames'])]
                        if ready:
                            delta = frame['total'][0] - ref['total'][0]
                            assert delta <= 18, (delta, ref, frame)
                        else:
                            assert frame == ref, (frame, ref)
                    result['frames'].append(frame)
                    if shot:
                        (out / f'{preset}-{sky}.png').write_bytes(base64.b64decode(png.split(',')[1]))
                        print('glass', page.evaluate(GLASS), flush=True)
        if fault == 'network':
            errors = [e for e in errors if 'net::ERR_FAILED' not in e]
        assert not errors, errors
        assert not any('shader' in w.lower() or 'WebGLProgram' in w for w in warnings), warnings
        return result
    finally:
        ctx.close()


def suite(browser, server, out):
    def check(*args, **kwargs):
        return run(browser, server, *args, out=out, **kwargs)

    files = server.files
    source, module = files['/index.html'], files[MODULE]
    for preset in PRESETS:
        baseline = check(preset, base=True, render=True)
        paired = check(preset, '?house=1', base=True, render=True)
        active = check(preset, '?house=1', render=True, expected=paired)
        if preset == 'DESKTOP_HIGH':
            times = [active['ms']] + [check(preset, '?house=1')['ms'] for _ in range(4)]
            print('install ms', times, statistics.median(times), flush=True)
            assert statistics.median(times) <= 150, times
        for query in ['', '?house=0', '?house=yes']:
            check(preset, query, render=True, expected=baseline)
        check(preset, '?house=1&showcase=0')
        print('PASS', preset, flush=True)

    preset = 'PHONE_LOW'
    check(preset, '?house=1', fault='network')
    broken = replace(module, "    const sc = document.createElement('canvas');", "    throw Error('mid-build');")
    files[MODULE] = broken
    check(preset, '?house=1', fault='build')
    mutations = [
        ('gate', replace(source, "params.get('house') === '1'", 'true'), module, '', 'request'),
        ('shells', source, replace(module, 'mesh.visible = false;', 'mesh.visible = true;'), '?house=1', 'originals'),
        ('near', source, replace(module, 'near.visible = false;', 'near.visible = true;'), '?house=1', 'near'),
        ('early', source, replace(replace(broken, '        hideOriginals();\n        site.v2State',
                                         '        site.v2State'), '        const sync = build(',
                                  '        hideOriginals();\n        const sync = build('), '?house=1', 'originals')]
    for name, html, js, query, reason in mutations:
        files['/index.html'], files[MODULE] = html, js
        try:
            check(preset, query, fault=name)
        except AssertionError as exc:
            assert exc.args[0][0] == reason, exc
            print('PASS mutation rejected', name, reason)
        else:
            raise AssertionError('survived '+name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', required=True)
    parser.add_argument('--artifacts', type=Path, default=Path('/tmp/t022'))
    args = parser.parse_args()
    args.artifacts.mkdir(parents=True, exist_ok=True)
    subprocess.run(['node', '--check', MODULE[1:]], check=True)
    base = subprocess.check_output(['git', 'show', args.base+':index.html']).decode()
    html = Path('index.html').read_text()
    start = html.index('        // === T022-SITE-A-V2 BEGIN ===')
    end = html.index('\n', html.index('// === T022-SITE-A-V2 END ==='))+1
    assert html[:start]+html[end:] == base
    html = replace(html, 'installHouses({', 'const start = performance.now(); installHouses({')
    html = replace(html, 'showcaseFacadeAnisotropy });', 'showcaseFacadeAnisotropy }); window.installMs=performance.now()-start;')
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw:
        server.files = {'/base.html': instrument(base), '/index.html': instrument(html),
                        MODULE: Path(MODULE[1:]).read_text()}
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--enable-unsafe-swiftshader'])
        print('Chromium', browser.version)
        suite(browser, server, args.artifacts)
        print('RESULT: PASS')
