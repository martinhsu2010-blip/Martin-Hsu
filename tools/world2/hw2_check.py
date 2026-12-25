"""Run at the repo root with Playwright and Chromium on PATH. No game source replacement."""
import http.server
import json
from pathlib import Path
import re
import shutil
import statistics
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright

PROFILES = ['PHONE_LOW', 'PHONE_MED', 'TABLET_MED', 'DESKTOP_HIGH']
POINTS = [[404,470],[360,-320],[110,26],[0,0],[-310,-175],[-470,-780],
          [-620,560],[-440,520],[-980,690],[-1240,860],[-1365,985]]
SAVE = '{"owned":["SUPER"],"jumps":{"DT":1},"deliveries":8,"collectedCrates":[4],"rewardCooldowns":{},"cash":5213,"upgrade":3,"language":"zh-TW"}'
INIT = """
({profile, save}) => {
    const [device,quality] = profile.split('_');
    localStorage.setItem('vh_settings',JSON.stringify({quality,qualityDevice:device}));
    if (save !== null) localStorage.setItem('vh_save',save);
    const set = Storage.prototype.setItem;
    window.writes = [];
    Storage.prototype.setItem = function(k,v) { writes.push(k); return set.call(this,k,v); };
    if (device==='DESKTOP') {
        const p = WebGL2RenderingContext.prototype, get = p.getParameter;
        p.getParameter = function(k) { return k===37446 ? 'NVIDIA RTX 3060' : get.call(this,k); };
    }
    // Observe the real first animation callback, then hold subsequent frames for fixed steps.
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => {
        if (cb.name !== 'animate') return raf(cb);
        if (window.firstFrame) return 0;
        window.firstFrame = {primed:!!window.__VH?.world2?.chunks};
        window.__VH?.world2?.ready.then(()=>firstFrame.ready=true);
        return raf(now=>{
            firstFrame.ordered = firstFrame.ready && firstFrame.primed;
            cb(now);
            firstFrame.done=true;
        });
    };
    // The player's model and the first frame race each other, and the winner decides for good whether the
    // stand-in figure was uploaded (2 geometries more, 1 texture less): two loads of the same code then
    // differ. Always the usual order: the model after the first frame.
    const load = window.fetch.bind(window);
    window.fetch = async (...a) => {
        const r = await load(...a);
        if (/\\/(hero|Soldier)\\.glb/.test(a[0]?.url || String(a[0]))) while (!window.firstFrame?.done) await new Promise(f=>setTimeout(f,10));
        return r;
    };
}
"""
VIEW = """() => {
    const {camera,renderer,scene,__th:h,world2:w,STATE,WORLD,physicsWorld:pw}=__VH;
    const {info}=renderer;
    info.autoReset=false;
    gc(); gc();
    const views=[], rings=scene.children.filter(m=>m.name.startsWith('W2 terrain '));
    let calls=0, triangles=0;
    for(const m of rings) {
        if(!m.receiveShadow || m.castShadow || m.layers.mask!==1) throw Error('terrain flags');
        m.onAfterRender=()=>{calls++; triangles+=m.geometry.index.count/3};
    }
    let summitEast;
    for (const [x,z] of [[110,26],[0,468],[-720,700],[-1365,985]]) {
        if (w) w.prime(x,z);
        const y=h(x,z), east=x===-1365;
        camera.position.set(x,y+5,z-(east?0:10));
        camera.lookAt(x+(east?30:0),y+1,z+(east?0:20));
        if(![...camera.position,...camera.quaternion].every(Number.isFinite)) throw Error('pose');
        calls=triangles=0;
        info.reset();
        renderer.render(scene,camera);
        gc();
        views.push({calls:info.render.calls,triangles:info.render.triangles,...info.memory,
            heap:performance.memory.usedJSHeapSize,terrain:{calls,triangles,
                geometries:new Set(rings.map(m=>m.geometry)).size,
                textures:new Set(rings.map(m=>m.material.map)).size}});
        if(east) summitEast={calls:info.render.calls,y};
    }
    info.autoReset=true;
    return {views,summitEast,profile:STATE.profile,quality:STATE.quality,npcs:WORLD.pedestrians.length,firstFrame,
        bake:w?.bakeMs,chunks:w?.chunks,bodies:pw.bodies.length,errors:writes.filter(k=>k==='vh_save').length};
}"""
ROUTE = """points => {
    const {world2:w,STATE:s,physicsWorld:pw,PLAYER:p,WORLD:v,CANNON:C,INPUT:input,CAM,
        updateTrafficPhysics:update,toggleEnterExitCar:toggle,teleportTo:tp,renderer,ROAD_NET:r}=__VH;
    const h=w.heightAt, dt=1/60, car=v.vehicles[0], b=car.chassisBody;
    const check=(ok,msg)=>{if(!ok) throw Error(msg)};
    check(v.vehicles.length===1 && !v.cityV2 && !v.showcaseSiteA && !v.oceanMesh &&
        !v.midtownCrosswalks && !v.crateInstancedMesh && !v.ferrisWheel && !v.radarDish &&
        !r.ring && !r.terrainRoads.length && !r.ribbons.length && !r.routes.length &&
        !__VH.TREES.list.length && !__VH.STUNT.jumps?.length &&
        ['buildings','props','crates','pedestrians','policeUnits','yachts'].every(k=>!v[k].length),
        'legacy build');
    const step=()=>{
        update();
        pw.step(dt);
        p.updatePlayer(dt);
        car.update(dt);
    };
    const clearance=body=>body.position.y-h(body.position.x,body.position.z);
    let falls=0, foot=0, drive=0, snag=0, rays=0, hits=0;
    function monitor(body) {
        check(Number.isFinite(clearance(body)),'non-finite clearance');
        if(clearance(body)<-.2) falls++;
    }
    const teleports=[];
    for(const [x,z] of points) {
        tp(x,z); step(); monitor(p.body);
        teleports.push(clearance(p.body));
        check(Math.abs(clearance(p.body)-1.22)<.05,'teleport '+x);
    }
    check(h(...points[0])<=.05,'coast');
    tp(...points[0]);
    input.forward=input.shift=true;
    CAM.yaw=0;
    for(let i=0;i<60;i++){step();monitor(p.body)}
    // Ten continuous 60-frame walks across distinct boundaries at running speed.
    for(let i=0;i<10;i++){
        tp(-98,-260+i*64);
        for(let j=0;j<60;j++){
            const z=p.body.position.z;
            step();monitor(p.body);
            foot+=Math.floor(z/64)!==Math.floor(p.body.position.z/64);
        }
    }
    input.forward=input.shift=false;
    s.nearestVehicle=car;toggle();
    tp(0,-210);
    for(let i=0;i<120;i++) step();
    let origin=false;
    for(let i=0;i<600;i++) {
        const {z,y}=b.position;
        b.velocity.z=42;
        step();monitor(b);
        drive+=Math.floor(z/64)!==Math.floor(b.position.z/64);
        snag=Math.max(snag,Math.abs(y-b.position.y));
        origin ||= Math.abs(b.position.z)<1;
        check(p.body.sleepState===C.Body.SLEEPING && p.body.position.y===500,'unparked player');
        for(const wheel of car.vehicle.wheelInfos){rays++;hits+=wheel.raycastResult.hasHit}
    }
    for(const point of [[236,-40],[-120,60],[-120,-660],[-480,-240],[-900,-245],[60,720]]) {
        tp(...point);b.velocity.z=5;step();
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP'}));
        check(!s.wantedStars && !__VH.DELIVERY.job && !__VH.DELIVERY.depots.length,'legacy pursuit/job');
    }
    __VH.startMission('RACE');
    check(!__VH.MISSION.active,'mission');
    toggle();
    tp(-470,-650);step();
    s.nearestVehicle=null;
    toggle();
    const summoned=s.currentVehicle;
    const wheelMin=Math.min(...summoned.vehicle.wheelInfos.map(wheel=>{
        const q=summoned.chassisBody.pointToWorldFrame(wheel.chassisConnectionPointLocal);
        return q.y-wheel.suspensionRestLength-wheel.radius-h(q.x,q.z);
    }));
    toggle();
    tp(2800,100);p.body.velocity.x=2;const px0=p.body.position.x,pz0=p.body.position.z;update();
    const outward=p.body.velocity.x*(px0-p.body.position.x)+p.body.velocity.z*(pz0-p.body.position.z);
    check(p.body.position.x<=2593.55 && outward<=.001 && clearance(p.body)>=1.21 &&
        (p.body.aabbNeedsUpdate || Math.abs(p.body.aabb.upperBound.x-p.body.position.x-.42)<.001),'limit');
    return {teleports,foot,drive,origin,falls,snag,hits,rays,wheelMin,coast:h(...points[0])};
}"""
STREAM = """() => {
    const {world2:w,PLAYER:p,physicsWorld:pw,renderer}=__VH;
    const move=(x,z,prime)=>{
        p.body.position.set(x,w.heightAt(x,z)+1.22,z);
        p.body.aabbNeedsUpdate=true;
        __VH.camera.position.set(x,p.body.position.y+5,z-10);
        if(prime) w.prime(x,z);
        else w.update(x,z,1/60);
    };
    const times=[], rebuild=[0,0,0,0];
    let peak=0;
    for(let pass=0;pass<3;pass++) {
        move(-1200,-780,true);
        for(let i=1;i<=1200;i++) {
            move(-1200+i*1.2,-780+i*1.4,false);
            if(pass===2) {
                times.push(w.updateMs);
                peak=Math.max(peak,w.chunks);
                const {level,ms}=w.rebuild;
                if(level>=0) rebuild[level]=Math.max(rebuild[level],ms);
            }
        }
    }
    times.sort((a,b)=>a-b);
    function cycle(){
        for(let i=1;i<=20;i++) move(-735+64*Math.min(i,20-i),31,true);
    }
    const heap=()=>{gc();return performance.memory.usedJSHeapSize};
    const counts=()=>({bodies:pw.bodies.length,...renderer.info.memory,heap:heap()});
    move(-735,31,true);cycle();gc();gc();
    const before=counts(),samples=[];
    for(let i=0;i<60;i++){cycle();samples.push(heap())}
    const after=counts();
    return {rebuild,p95:times[1139],max:times.at(-1),peak,triangles:peak*512,before,after,samples,
        delta:after.heap-before.heap,delta30to60:samples[59]-samples[29],bigStep:Math.max(0,...samples.slice(29).map((v,i,a)=>i?v-a[i-1]:0)),
        exact:['bodies','geometries','textures'].every(k=>before[k]===after[k])};
}"""

# Reuse the S1 five-pair fixture on the actual legacy scene (including both Trimeshes).
PAIR = """async ([profile,hill])=>{
    const {setup}=await import('./tools/world2/check.js');
    const {CANNON:C,physicsWorld:w,__th:legacyHeight,WORLD}=__VH;
    const ground=w.bodies.find(b=>b.shapes[0]?.halfExtents?.x===2400);
    return setup({C,profile,Broadphase:w.broadphase.constructor,legacyWorld:w,ground,
        legacyHeight,npcs:WORLD.pedestrians.length,s1:false}).paired('Trimesh',hill,true);
}"""

def measure(browser, url, profile):
    device, quality = profile.split('_')
    ctx = browser.new_context(viewport={'width':480,'height':270}, service_workers='block',
        user_agent={'PHONE':'Android Mobile','TABLET':'iPad','DESKTOP':'Desktop'}[device])
    errors, warnings = [], []
    def visit(query, seed=None, baseline=False):
        # Each view gets its own page heap. The context keeps the same origin storage.
        page = ctx.new_page()
        page.set_default_timeout(180000)
        page.on('pageerror',lambda e: errors.append(e.stack))
        page.on('console',lambda m: (errors if m.type=='error' else warnings).append(m.text)
                if m.type in ('error','warning') else None)
        page.add_init_script('('+INIT+')('+json.dumps(dict(profile=profile, save=seed))+')')
        # This check measures the island's terrain against a build without any car model: no side loads it.
        if 'world=2' in query:
            page.route('**/models/ferrari.glb*', lambda route: route.fulfill(body=b'{}', content_type='model/gltf-binary'))
        if baseline:
            # Last released placeholder, before clipmaps. Same browser and camera path.
            for path in ('index.html','js/world2/index.js'):
                source=subprocess.check_output(['git','show','5d7db1d925e7a43bd756a5357ec1ab0710d64719:'+path])
                mime='text/html' if path.endswith('html') else 'text/javascript'
                page.route('**/'+path+'*',lambda route, request=None, *, body=source, kind=mime: route.fulfill(body=body,content_type=kind))
        page.goto(url+query, wait_until='domcontentloaded')
        page.wait_for_function('window.firstFrame?.done')
        # Compare the same loaded player model on both sides. Otherwise one
        # page can still hold the GLB decode buffers and the fallback meshes.
        page.wait_for_load_state('networkidle')
        page.wait_for_function('!!__VH.PLAYER.mixer')
        page.evaluate('new Promise(requestAnimationFrame)')
        assert not errors, errors
        assert page.evaluate('localStorage.vh_save') == SAVE, page.evaluate('localStorage.vh_save')
        return page
    page = visit('?world=1&fps=1', SAVE)
    legacy = page.evaluate(VIEW)
    print(profile,'legacy',json.dumps(legacy),flush=True)
    page.close()
    query='?world=2&fps=1&city=1&house=1&kit=1&light=1'
    page = visit(query, baseline=True)
    baseline=page.evaluate(VIEW)
    print(profile,'baseline',json.dumps(baseline),flush=True)
    page.close()
    page = visit(query)
    world = page.evaluate(VIEW)
    print(profile,'world',json.dumps(world),flush=True)
    for view,base in zip(world['views'],baseline['views']):
        t=view['terrain']
        assert not base['terrain']['calls'] and 4<=t['calls']<=(12 if device=='DESKTOP' else 8)
        assert 0<t['triangles']<=(40000 if device=='DESKTOP' else 30000)
        assert t['geometries']==4 and 1<=t['textures']<=2
        assert view['heap']-base['heap']<=4*1024**2, (view,base)
    assert world['firstFrame']['ordered'] and world['quality']==legacy['quality']==quality
    assert legacy['profile']==world['profile']==device
    assert world['bodies']==world['chunks']+2 and page.evaluate('!!__VH.diag')
    assert page.evaluate("""() => {
        const s=JSON.parse(localStorage.vh_save_w2);
        __VH.openGameHub('world-map');
        return s.language==='zh-TW' && s.cash===5213 && s.upgrade===3 && s.owned[0]==='SUPER' &&
            !s.deliveries && !s.collectedCrates.length && !Object.keys(s.jumps).length;
    }""")
    page.evaluate('new Promise(requestAnimationFrame)')
    page.evaluate('__VH.closeModals()')
    route=page.evaluate(ROUTE,POINTS)
    print(profile,'route',json.dumps(route),flush=True)
    assert not route['falls'] and route['origin'] and min(route['drive'],route['foot'])>=6
    assert route['hits']>=.99*route['rays'] and route['snag']<=.3 and route['wheelMin']>=0
    stream=page.evaluate(STREAM)
    print(profile,'stream',json.dumps(stream),flush=True)
    assert stream['exact'] and stream['delta']<=2097152 and stream['delta30to60']-stream['bigStep']<=64*1024
    assert page.evaluate("!writes.includes('vh_save') && writes.includes('vh_save_w2')")
    assert not errors, errors
    page.close()
    page = visit('?world=2&we03test=0')
    assert page.evaluate('!globalThis.__VH_W2_ACTIVE && !__VH.world2')
    assert sum('World 2 disabled' in w for w in warnings)==1
    ratios=[]
    for hill in (False,True):
        result=page.evaluate(PAIR,[profile,hill])
        print(profile,'physics',json.dumps(result),flush=True)
        pairs=result['pairs']
        assert len(pairs)>=5 and all(p['base']['bodies']==p['test']['bodies'] and
            p['base']['contacts']==p['test']['contacts']==4 for p in pairs)
        ratios.append(statistics.median(p['test']['ms']/p['base']['ms'] for p in pairs))
    assert not errors,errors
    ctx.close()
    cap,tri=(45,23000) if device=='DESKTOP' else (34,17500)
    return dict(physics=max(ratios)<=1.25,stream=max(stream['rebuild'])<=1.5 and stream['p95']<=4 and stream['max']<=8,
        chunks=stream['peak']<=cap and stream['triangles']<=tri,bake=world['bake']<=1000,
        views=all(a[k]<=b[k] for a,b in zip(world['views'],legacy['views'])
            for k in ('calls','triangles','heap','textures','geometries')))

def offline(browser,url):
    ctx=browser.new_context(viewport={'width':480,'height':270})
    page=ctx.new_page()
    page.set_default_timeout(180000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(e.stack))
    page.goto(url+'?world=2',wait_until='domcontentloaded')
    page.wait_for_function('window.__VH?.world2?.chunks>0')
    page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    page.wait_for_function('!!navigator.serviceWorker.controller')
    page.wait_for_function('''async () => (await Promise.all(['index','terrain','base','cresta-data','chunks','clipmap','water','grid'].map(
        f=>caches.match('./js/world2/'+f+'.js')))).every(Boolean)''')
    ctx.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('window.__VH?.world2?.chunks>0 && __VH.STATE.time>0')
    assert not errors, errors
    ctx.close()
    print('Offline PASS',flush=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

if __name__=='__main__':
    html=Path('index.html').read_text()
    assert not re.search(r"""localStorage\.setItem\(\s*['"]vh_save['"]""",html)
    assert 'localStorage.setItem(saveKey(),' in html
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/index.html'
        browser=pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc','--disable-dev-shm-usage'])
        passed=True
        for profile in sys.argv[1:] or PROFILES:
            if profile=='offline' or not sys.argv[1:] and profile==PROFILES[0]:
                offline(browser,url)
                if profile=='offline': continue
            checks=measure(browser,url,profile)
            print(profile,checks,flush=True)
            passed &= all(checks.values())
        browser.close()
        print('RESULT:', 'PASS' if passed else 'FAIL')
        sys.exit(int(not passed))
