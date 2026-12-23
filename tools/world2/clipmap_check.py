"""B5 rendered leak route. Run from the repository root."""
import http.server
import json
import shutil
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
from hw2_check import INIT, Quiet, SAVE

ROUTE = """async road => {
    const {world2:w, PLAYER, renderer, camera, scene, physicsWorld}=__VH;
    const p=PLAYER.body.position;
    const points=[];
    // 640 m approach plus all 2,426.57 m of the released summit alignment.
    for(let x=-95;x>-735;x-=16) points.push([x,700]);
    for(let i=0;i<road.length;i+=16) points.push(road[i].slice(1,3));
    points.push(road.at(-1).slice(1,3));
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
        // Complete the GPU queue and let the browser retire work before measuring.
        renderer.getContext().finish();
        await new Promise(requestAnimationFrame);
        gc();
        gc();
        return {bodies:physicsWorld.bodies.length,...renderer.info.memory,
            heap:performance.memory.usedJSHeapSize};
    }
    cycle(); cycle();
    const before=await sample(), samples=[];
    steps.fill(0);
    for(let i=0;i<60;i++) {
        cycle();
        samples.push(await sample());
    }
    const delta=samples[59].heap-before.heap;
    let largest=0;
    for(let i=30;i<60;i++) largest=Math.max(largest,samples[i].heap-samples[i-1].heap);
    const growth=samples[59].heap-samples[29].heap-largest;
    const exact=samples.every(s=>['bodies','geometries','textures'].every(k=>s[k]===before[k]));
    return {before,after:samples[59],delta,largest,growth,exact,steps,frames:points.length*60};
}"""

def check(browser,url):
    page=browser.new_page(viewport={'width':128,'height':72},user_agent='Android Mobile',
                          service_workers='block')
    errors=[]
    page.on('pageerror',lambda e: errors.append(e.stack))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.add_init_script('('+INIT+')('+json.dumps(dict(profile='PHONE_LOW',save=SAVE))+')')
    page.goto(url+'?world=2',wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done',timeout=120000)
    result=page.evaluate(ROUTE,json.loads(Path('tools/world2/summit.json').read_text()))
    print(result,flush=True)
    assert not errors,errors
    assert result['exact'] and min(result['steps'])>=60
    assert result['delta']<=2*1024**2 and result['growth']<=64*1024
    page.close()
    print('RESULT: PASS B5')

if __name__=='__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc','--disable-dev-shm-usage'])
        check(browser,f'http://127.0.0.1:{server.server_port}/index.html')
        browser.close()
