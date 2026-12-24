from pathlib import Path
import json, sys, shutil
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

profiles=['PHONE_LOW','PHONE_MED','TABLET_MED','DESKTOP_HIGH']
variants=['Trimesh','Heightfield']
html=Path('index.html').read_text()
def inject(profile,s1):
    source=html.splitlines()
    def line(suffix):
        index, = (i for i, text in enumerate(source) if text.endswith(suffix))
        return index
    device,level=profile.split('_')
    source[line("const PROFILE = (DEVICE === 'DESKTOP' && isIntegratedGPU) ? 'IGPU' : DEVICE;")]=f"const PROFILE='{device}';"
    source[line('let initialQuality = QUALITY_CONFIG.devices[PROFILE].defaultLevel;')]=f"let initialQuality='{level}';"
    if s1:
        source[line('physicsWorld.addBody(groundBody);')]=''
        source[line('spawnNPCPedestrians();')]=''
        first,last=line('buildRealisticWorld();'),line('spawnVehicles();')
        source[first:last+1]=['']*(last-first+1)
    source[line('initTreeColliders();')]="""
        import {setup} from './tools/world2/check.js';
        window.test=setup({C:CANNON,profile:PROFILE+'_'+initialQuality,Broadphase:CitySweepBroadphase,
          scene,camera,renderer,render:()=>STATE.usePostFX && composer?composer.render():renderer.render(scene,camera),
          legacyHeight:terrainHeight,ground:groundBody,legacyWorld:physicsWorld,npcs:DENSITY.npcs,s1:%s});
        await new Promise(()=>{});
    """%json.dumps(s1)
    return '\n'.join(source)

def measure(browser,profile,s1):
    page=browser.new_page(viewport={'width':480,'height':270},service_workers='block')
    page.on('pageerror',lambda e: print(e.stack,flush=True))
    page.on('console',lambda m: print(m.text[:300],flush=True) if m.type=='error' else None)
    def serve(route):
        url=urlparse(route.request.url)
        path=Path(url.path.lstrip('/')).resolve()
        if url.hostname!='localhost' or not path.is_relative_to(Path.cwd()): return route.abort()
        if url.path=='/index.html': return route.fulfill(body=inject(profile,s1),content_type='text/html')
        if path.is_file(): return route.fulfill(path=path)
        route.fulfill(status=404)
    page.route('**/*',serve)
    page.goto('http://localhost/index.html'+('?world=2' if s1 else '?world=1'),wait_until='commit')
    page.wait_for_function('!!window.test',timeout=120000)
    ev=page.evaluate
    data={}
    if s1:
        data['bench']=ev('test.bench()')
        client=page.context.new_cdp_session(page)
        events=[]
        client.on('Tracing.dataCollected',lambda d:events.extend(d['value']))
        for v in variants:
            a=data[v]={}
            for _ in range(3): a['stream']=ev('v=>test.route(v)',v)
            a['drive']=ev('v=>test.drive(v)',v)
            a['leak']=ev('v=>test.leak(v)',v)
            ev('gc()')
            events.clear()
            client.send('Tracing.start',{'categories':'devtools.timeline,v8','transferMode':'ReportEvents'})
            r=a['rays']=ev('v=>test.rays(v)',v)
            done=[]
            client.once('Tracing.tracingComplete',lambda e:done.append(True))
            client.send('Tracing.end')
            while not done: page.wait_for_timeout(20)
            pauses=[e['dur']/1000 for e in events if e['name'] in ('MinorGC','MajorGC') and 'dur' in e]
            r.update(gc=len(pauses),gcMs=sum(pauses),maxGC=max(pauses,default=0),aabbPerRay=int(v=='Heightfield'))
            print(profile,v,a,flush=True)
    data['views']=ev('test.views()')
    if not s1:
        for v in variants:
            data[v]=[ev('args=>test.paired(...args)',[v,h,matched])
                     for matched in (True,False) for h in (False,True)]
            print(profile,v,[a['median'] for a in data[v]],flush=True)
    page.context.close()
    return data

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
        args=['--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc','--disable-dev-shm-usage'])
    for p in sys.argv[1:] or profiles:
        for mode in ['s1','legacy']:
            result=measure(b,p,mode=='s1')
            Path(f'/tmp/{p}-{mode}.json').write_text(json.dumps(result,indent=2))
    b.close()
