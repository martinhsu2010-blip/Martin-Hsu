"""Kit acceptance. Run from repo root with --preset and the released --base SHA."""
import argparse
import json
import os
from pathlib import Path
import shutil
from statistics import median
import subprocess

from playwright.sync_api import sync_playwright
import t023_city_check as city

POSES = {
    'street': dict(p=[120, 1.7, 70], l=[165, 7, 60]),
    'downtown': dict(p=[-120, 1.7, -60], l=[-180, 12, -60]),
    'coast': dict(p=[222, 9, -30], l=[165, 7, -60]),
    'aerial': dict(p=[260, 180, -40], l=[-120, 0, -120]),
}

# Count Water's nested scene render directly, excluding the ocean surface.
PROFILE = """()=>{
    const {WORLD:w, renderer:r, camera, scene}=__VH, city=w.cityV2;
    const draw=r.render, water=w.oceanMesh, before=water.onBeforeRender;
    let reflecting=false;
    water.onBeforeRender=function(...args){
        reflecting=true;
        try { return before.apply(this,args); } finally { reflecting=false; }
    };
    r.render=function(s,c){
        const info=r.info.render, a=info.calls, b=info.triangles;
        draw.apply(this,arguments);
        if(reflecting && s===scene && c!==camera)
            window.sea=[info.calls-a,info.triangles-b];
    };
    const times=[];
    for(let z=-660;z<=660;z+=60) for(const x of [-420,-120,110]){
        camera.position.set(x,2,z);
        for(let i=0;i<30;i++){
            const t=performance.now();
            city.updateLod(true);
            times.push(performance.now()-t);
        }
    }
    times.sort((a,b)=>a-b);
    let bytes=0;
    for(const m of city.group.children) if(m.userData.t025){
        if(m.material.map || m.castShadow)throw Error('unexpected texture or shadow');
        for(const a of [...Object.values(m.geometry.attributes),m.geometry.index])
            bytes+=a.array.byteLength;
    }
    return {MiB:bytes/1048576,p95:times[Math.ceil(.95*times.length)-1],max:times.at(-1)};
}"""


def measure(p, preset):
    city.prepare(p)
    city.poly(p, preset)
    # Include the first post-load facade swap in the timed walk.
    p.evaluate('__VH.WORLD.cityV2.hideOld()')
    stats = p.evaluate(PROFILE)
    frames = {}
    for name, pose in POSES.items():
        p.evaluate('window.sea=null')
        frame = city.capture(p, pose, name, True)
        sea, active = p.evaluate('[window.sea,__VH.WORLD.cityV2.kit?.active]')
        assert sea and sea[0] > 0, (name, sea)
        if active is not None:
            assert (active > 0) == (name != 'aerial'), (name, active)
        frames[name] = frame + sea
        print(name, frames[name], active, flush=True)
    return stats, frames


# Inspect every parcel in its own near set, including the return to mid.
WALK = """()=>{
    const {WORLD:w,camera,THREE:T}=__VH,C=w.cityV2,k=C.kit;
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const meshes=C.group.children.filter(m=>m.userData.t025);
    const [wall,glass,light,prop,card]=meshes;
    const facades=C.group.children.filter(m=>m.geometry.attributes.kind);
    const original=()=>facades.map(m=>m.geometry.attributes.position.array.slice());
    const far=()=>{camera.position.set(2000,400,2000);C.updateLod(true)};
    far();
    const checked=new Set(),initial=original(),variants={},crowns=new Set(),ray=new T.Raycaster();
    const hit=[],pos=new T.Vector3(),normal=new T.Vector3();
    let panes=0,peak=0;
    for(let index=0; index<C.parcels.length; index++){
        const b=C.parcels[index];
        camera.position.set(b.x,2,b.z);
        C.updateLod(true);
        const layout=k.layout[index];
        check(layout,'missing near layout '+index);
        (variants[b.t]??=new Set()).add(layout.variant);
        if(layout.crown!==undefined)crowns.add(layout.crown);
        check(b.kitNear && k.state==='ready' && k.active<=(C.lite?8:16),'near '+index);
        peak=Math.max(peak,k.active);
        check(layout.faces.every(f=>Math.abs(f.step/f.bayW-1)<=.15),'fit');
        const g=wall.geometry,a=g.attributes.position;
        let deck=false,top=0;
        for(let i=0;i<g.drawRange.count;i++){
            const j=g.index.getX(i),x=a.getX(j),y=a.getY(j),z=a.getZ(j);
            if(Math.abs(x-b.x)>b.w/2+.04||Math.abs(z-b.z)>b.d/2+.04)continue;
            top=Math.max(top,y);
            if(Math.abs(y-b.h)<.05 && g.attributes.normal.getY(j)>.99)deck=true;
        }
        check(deck && (!b.noRoof||top<=b.h+1.2),'roof '+index);
        // Probe one pane on each face for each variant of each type.
        if(!checked.has(b.t+layout.variant)){
            checked.add(b.t+layout.variant);
            const geo=glass.geometry, p=geo.attributes.position, n=geo.attributes.normal;
            const sides=new Set();
            wall.geometry.computeBoundingSphere();
            for(let i=0;i<geo.drawRange.count && sides.size<4;i+=3){
                const j=geo.index.getX(i);
                normal.fromBufferAttribute(n,j);
                const side=normal.x+2*normal.z;
                if(sides.has(side))continue;
                pos.set(0,0,0);
                for(let t=0;t<3;t++)pos.add(ray.ray.origin.fromBufferAttribute(p,geo.index.getX(i+t)));
                pos.divideScalar(3);
                if(Math.abs(pos.x-b.x)>b.w/2+.01||Math.abs(pos.z-b.z)>b.d/2+.01)continue;
                sides.add(side);
                ray.ray.origin.copy(pos).addScaledVector(normal,.22);
                ray.ray.direction.copy(normal).negate();
                ray.far=.219;
                hit.length=0;
                ray.intersectObjects([wall,...facades],false,hit);
                check(!hit.length,'blocked glass '+index);
                panes++;
            }
            check(sides.size===4,'four faces');
        }
    }
    far();
    check(!k.active && meshes.every(m=>!m.visible),'far');
    check(original().every((a,j)=>a.every((x,i)=>x===initial[j][i])),'restore');
    check(Object.keys(variants).length===10 && Object.values(variants).every(v=>v.size>=4),'variants');
    check(crowns.size===Math.min(8,C.parcels.filter(b=>b.t==='A1'&&!b.noRoof).length),'crowns');
    return {parcels:C.parcels.length,peak,panes,crowns:crowns.size};
}"""


# Exercise both the offset legacy windows and plinths below the old ground
# cutoff. Check the real ancillary layer, including its far/near restoration.
OVERLAY = """()=>{
    const {WORLD:w,THREE:T,scene,camera}=__VH, c=w.cityV2;
    const meshes=scene.getObjectByName('T023-remnants').children.filter(m=>
        m.material===w.windowShaderMat || m.material.name?.startsWith('modular_urban_apartments_facade_'));
    const ray=new T.Raycaster();
    ray.layers.mask=camera.layers.mask;
    ray.ray.direction.set(1,0,0);
    ray.far=1.5;
    function sample(near){
        camera.position.set(near?140:2000,1.75,-658);
        c.updateLod(true);
        let windows=0,base=0;
        for(const y of [.15,.3,1.75,6])for(const z of [-658,-660,-662]){
            ray.ray.origin.set(144,y,z);
            for(const hit of ray.intersectObjects(meshes,false)){
                if(hit.object.material===w.windowShaderMat)windows++;
                else base++;
            }
        }
        return [windows,base];
    }
    const far=sample(false), near=sample(true), again=sample(false);
    if(near.some(Boolean)||far.some((n,i)=>n!==again[i])||c.kit.state!=='ready')
        throw Error('legacy facade swap '+JSON.stringify({far,near,again}));
    return {far,near,again};
}"""


def validate(p, preset):
    city.main_render(p)
    p.evaluate('__VH.WORLD.cityV2.hideOld()')
    assert p.evaluate('test.leftovers(true)') == [0,0]
    overlay = p.evaluate(OVERLAY)
    print('legacy facade hits',overlay,flush=True)
    if preset == 'DESKTOP_HIGH':
        assert all(overlay['far']), overlay
    print('all parcels',p.evaluate(WALK),flush=True)
    diff = p.evaluate(city.DIFF, POSES['street'])
    print('mediump',diff,flush=True)
    assert diff <= .02


def failures(browser,preset):
    with city.load(browser,preset,'?kit=1') as p:
        assert p.evaluate('__VH.WORLD.cityV2===undefined')
    fault = city.JS.replace("import('../kit/index.js')","Promise.reject(Error('import fault'))")
    with city.load(browser,preset,'?city=1&kit=1&house=1',js=fault) as p:
        assert p.evaluate("__VH.WORLD.cityV2.kit.state==='failed'")
        city.site_check(p)


# Exercise the deferred work on each cold page, before the normal walk.
COLD = """()=>{
    const c=__VH.WORLD.cityV2,k=c.kit;
    if(k.active || k.layout.length || k.firstNear)throw Error('eager assembly');
    const t=performance.now();
    c.updateLod(false);
    const ms=performance.now()-t;
    if(k.state!=='ready'||!k.active||k.layout.filter(Boolean).length!==k.active)
        throw Error('first near update');
    return {...k.firstNear,ms};
}"""


def budget(args, baseline, reference, stats, trial, samples, stages, cold):
    preset = args.preset
    diff = {k:[x-y for x,y in zip(trial[k],reference[k])] for k in trial}
    street = [diff[k] for k in ('street','coast','downtown')]
    stats['max'] = max(stats['max'], *(s['ms'] for s in cold))
    stats.update(streetCalls=max(d[0] for d in street), aerialCalls=diff['aerial'][0],
                 streetTriangles=max(d[1] for d in street), seaCalls=max(d[2] for d in diff.values()),
                 seaTriangles=max(d[3] for d in diff.values()), install=median(samples))
    desktop = preset == 'DESKTOP_HIGH'
    limits = dict(zip(('streetCalls','aerialCalls','streetTriangles','seaCalls','seaTriangles','MiB','install','p95','max'),
                      (40,10,700000,5,60000,12,600,4,25) if desktop else (25,6,250000,3,30000,6,400,6,25)))
    stop = [k for k in limits if stats[k] > 1.25*limits[k]]
    report = dict(preset=preset,baseStats=baseline,base=reference,kit=trial,delta=diff,
                  samples=samples,stages=stages,cold=cold,stats=stats,limits=limits,stop=stop)
    print('S3',json.dumps(report),flush=True)
    args.artifacts.mkdir(parents=True,exist_ok=True)
    (args.artifacts/'report.json').write_text(json.dumps(report,indent=2))
    binding = set(limits)
    if not os.getenv('GITHUB_ACTIONS'):
        binding -= {'max','p95','install'}
    assert not binding.intersection(stop), stop
    assert all(stats[k] <= limits[k] for k in binding), stats


# Compose each pair at native resolution. Both views use the same WebGL
# capture code as the paired frame tests and the game's real sky/night hook.
SHEET = """({preset,views})=>{
    const {WORLD:{cityV2:city},STATE}=__VH;
    const sheet=document.createElement('canvas'), ctx=sheet.getContext('2d');
    sheet.width=2084;
    sheet.height=12+views.length*826;
    ctx.fillStyle='#111c29';
    ctx.fillRect(0,0,sheet.width,sheet.height);
    for(const [row,[name,pose]] of views.entries()){
        for(const [col,hour] of [14,23].entries()){
            const x=12+col*1036, y=12+row*826;
            test.capture(pose,hour,true);
            const active=city.kit.active;
            if(city.kit.state!=='ready'||(name.includes('Close') && !active))
                throw Error('missing near geometry');
            if(col===0 && STATE.night>.1 || col===1 && STATE.night<.9)
                throw Error('wrong sky '+STATE.night);
            ctx.fillStyle='#f5f8fa';
            ctx.font='bold 20px sans-serif';
            ctx.fillText(name,x+3,y+29);
            ctx.font='16px monospace';
            ctx.fillStyle='#93dece';
            ctx.textAlign='right';
            ctx.fillText(preset+'   /   '+hour+':00   /   '+active+' near',x+1020,y+29);
            ctx.textAlign='left';
            ctx.drawImage(__VH.renderer.domElement,x,y+46);
        }
    }
    return sheet.toDataURL('image/png').split(',')[1];
}"""


def sheets(p,preset,out):
    import base64
    # Main tower at the western CBD edge faces south on desktop, west on lite.
    tower = (dict(p=[-176,2,-127],l=[-180,5,-136]) if preset=='DESKTOP_HIGH'
             else dict(p=[-205,2,-176],l=[-196,5,-180]))
    groups = {
        'far': [('Far / skyline',POSES['aerial'])],
        'mid': [('Mid / Ocean Drive',dict(p=[288,31,-520],l=[165,12,-540]))],
        'close': [('Close / storefront',dict(p=[140,1.75,-658],l=[145.5,2.25,-660])),
                  ('Close / tower base',tower)]
    }
    out.mkdir(parents=True,exist_ok=True)
    (out/'poses.json').write_text(json.dumps(groups,indent=2))
    for name,views in groups.items():
        data = p.evaluate(SHEET,dict(preset=preset,views=views))
        (out/(name+'.png')).write_bytes(base64.b64decode(data))
        print('Sheet',preset,name,flush=True)


def run(browser, args):
    preset = args.preset
    base = subprocess.check_output(['git','show',args.base+':js/city/index.js'], text=True)
    manifest = json.loads(Path('assets/kit/manifest.json').read_text())
    expected = {k: [v['vertices'],v['triangles']] for k,v in manifest.items()}
    with city.load(browser,preset,'?city=1',js=base) as p:
        baseline, reference = measure(p, preset)
        rays = p.evaluate('test.rays()')
        before = p.evaluate('test.invariants()')
    samples, stages, cold = [], [], []
    for i in range(5):
        with city.load(browser,preset,'?city=1&kit=1') as p:
            kit = p.evaluate('()=>{const {state,counts,installMs,timing}=__VH.WORLD.cityV2.kit;return {state,counts,installMs,timing}}')
            assert kit['state'] == 'ready' and kit['counts'] == expected, kit
            samples.append(kit['installMs'])
            stages.append(kit['timing'])
            cold.append(p.evaluate(COLD))
            print('First near',json.dumps(cold[-1]),flush=True)
            print('install', samples[-1], 'ms', json.dumps(stages[-1]), flush=True)
            if i == 4:
                summary = {k: round(median(s[k] for s in stages), 3) for k in stages[0]}
                print('Breakdown', json.dumps(dict(summary,total=median(samples))), flush=True)
                stats, trial = measure(p, preset)
                budget(args,baseline,reference,stats,trial,samples,stages,cold)
                city.compare_rays(rays,p.evaluate('test.rays()'))
                after = p.evaluate('test.invariants()')
                assert before[:3]==after[:3] and before[4]==after[4]
                validate(p,preset)
                sheets(p,preset,args.artifacts)
    failures(browser,preset)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base',required=True)
    parser.add_argument('--preset',required=True,choices=city.PRESETS)
    parser.add_argument('--artifacts',type=Path,default=Path('/tmp/t025'))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                     args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        run(browser,parser.parse_args())
        browser.close()
