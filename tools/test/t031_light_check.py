"""T-031. From repo root: python3 tools/test/t031_light_check.py --preset PHONE_LOW --base SHA"""
import argparse
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import shutil
import subprocess

import t023_city_check as city

# Instrument the import boundary in intercepted responses only. Keep asynchronous
# model replacement under the existing T-023 harness's control.
PROBE = city.JS.replace('cityApi.light = installLight({', '''window.original = {
    masks: new Map(), material: lightHooks.gradePass.material, passes: lightHooks.composer.passes.length,
    threshold: lightHooks.bloomPass.threshold, hook: scene.onBeforeRender,
    exposure: lightHooks.skyAtHour(14).exposure
};
scene.traverse(o=>{
    if(o.isInstancedMesh)original.masks.set(o,o.layers.mask);
});
const start = performance.now();
cityApi.light = installLight(window.context031 = {''').replace(
    'DETAIL_LAYER, cityDistrict, lite, parcels, hideOld });',
    'DETAIL_LAYER, cityDistrict, lite, parcels, hideOld }); window.installTime = performance.now()-start;'
).replace("console.warn('[T-031]", "window.lightError = error.stack; console.warn('[T-031]")

PROBE_JS = r"""()=>{
const v=__VH, {WORLD:w,camera,scene,STATE:s,renderer:r,THREE:T}=v;
const api=w.cityV2.light, {all,poles,heads,pools,lights,update,sync}=api.lamps;
const old=window.original, h=context031.lightHooks;
const meshes=[poles,heads,pools];
function legacy(){
    const list=[];
    scene.traverse(o=>{
        if(!o.isInstancedMesh)return;
        const source=o.userData.t023Remnant||o;
        const data=source.instanceMatrix.array;
        if(w.oldLampMeshes.includes(source)||source.material===w.lightPoolMat||
           (source.count===w.lampPositions.length&&w.lampPositions.every(({x,z},i)=>
            Math.hypot(x-data[16*i+12],data[16*i+13],z-data[16*i+14])<.001)))list.push(o);
    });
    return list;
}
function inspect(){
    // Run the city hook first, exactly as the production render chain does.
    // It may split newly arrived PolyHaven batches on desktop.
    old.hook.call(scene,r,scene,camera);
    const objects=legacy(), points=[];
    for(const o of objects)if(!old.masks.has(o))old.masks.set(o,o.layers.mask);
    sync();
    scene.traverse(o=>{if(o.isPointLight && o.parent===poles.parent)points.push(o)});
    return {left:objects.filter(o=>o.visible||o.layers.mask!==0x80000000).length,legacy:objects.length,
        lights:points.length,passes:h.composer.passes.length-old.passes,
        buffers:meshes.reduce((n,m)=>n+m.instanceMatrix.array.byteLength+(m.instanceColor?.array.byteLength||0),0),
        triangles:poles.geometry.index.count/3, detail:meshes.every(o=>!o.castShadow&&o.layers.mask===1<<v.DETAIL_LAYER),
        sharedTexture:pools.material.map===w.lightPoolMat.map};
}
function verifySolids(){
    const {Vec3,Quaternion,Body}=v.CANNON;
    const lo=new Vec3(),hi=new Vec3(),center=new Vec3(),q=new Quaternion();
    for(const body of v.physicsWorld.bodies){
        if(body.type!==Body.STATIC)continue;
        body.shapes.forEach((shape,i)=>{
            if(!shape.halfExtents&&!shape.faces)return;
            body.pointToWorldFrame(body.shapeOffsets[i],center);
            body.quaternion.mult(body.shapeOrientations[i],q);
            shape.calculateWorldAABB(center,q,lo,hi);
            for(const p of all)if(p.y+.02<hi.y&&p.y+6.7>lo.y&&
                p.x>lo.x&&p.x<hi.x&&p.z>lo.z&&p.z<hi.z)throw Error('collider '+p.id);
        });
    }
}
verifySolids();
function mutants(){
    const group=poles.parent;
    const extra=new T.PointLight();
    group.add(extra);
    const point=inspect();
    group.remove(extra);
    extra.dispose();
    h.composer.passes.push({enabled:true});
    const pass=inspect();
    h.composer.passes.pop();
    const mesh=w.oldLampMeshes[0];
    mesh.visible=true;
    const leftover=inspect();
    mesh.visible=false;
    return [point,pass,leftover];
}
test.mutants=mutants;
function weather(){
    s.dayCycle=false;
    const values=[];
    for(let i=0;i<5;i++){
        s.skyPreset=i;
        v.applySkyPreset(i);
        scene.onBeforeRender(r,scene,camera);
        values.push([r.toneMappingExposure,s.night,h.hemiLight.intensity,scene.fog.density,h.bloomPass.threshold]);
    }
    s.dayCycle=true;
    s.timeOfDay=23;
    v.applySkyParams(v.skyAtHour(23),true);
    scene.onBeforeRender(r,scene,camera);
    return [values,s.night,s.usePostFX,h.gradePass.material===old.material];
}
function bench(){
    const times=[],frames=[];
    let active=0;
    for(let i=0;i<160;i++){
        const p=all[i*37%all.length];
        camera.position.set(p.x,p.y+2,p.z);
        const start=performance.now();
        update();
        times.push(performance.now()-start);
        const t=performance.now();
        sync();
        frames.push(performance.now()-t);
        active=Math.max(active,poles.count);
        if(poles.count!==heads.count || pools.count>poles.count)throw Error('instance counts');
        for(let j=0;j<pools.count;j++){
            const a=poles.instanceMatrix.array;
            if(Math.hypot(a[16*j+12]-p.x,a[16*j+13]-p.y-2,a[16*j+14]-p.z)>(context031.lite?80:120)+.001)
                throw Error('pool range');
        }
        for(const l of lights)if(l.intensity && l.position.distanceTo(camera.position)>18)throw Error('point range');
    }
    times.sort((a,b)=>a-b);
    frames.sort((a,b)=>a-b);
    return {active,frame:frames[152],p95:times[152],max:times.at(-1),install:window.installTime};
}
function rollback(){
    const objects=legacy(), ph=!!window.__phDone;
    let freed=0;
    for(const m of meshes)for(const x of [m,m.material,m.geometry])x.addEventListener('dispose',()=>freed++);
    s.dayCycle=true;s.timeOfDay=14;
    v.applySkyParams(v.skyAtHour(14),false);
    api.dispose();api.dispose();
    return {state:api.state, exposure:r.toneMappingExposure===old.exposure, hook:scene.onBeforeRender===old.hook,
        material:h.gradePass.material===old.material&&h.bloomPass.threshold===old.threshold,
        freed,removed:!poles.parent.parent, restored:objects.every(o=>o.layers.mask===old.masks.get(o)&&
            o.visible===(!ph||!w.oldLampMeshes.includes(o.userData.t023Remnant||o)))};
}
Object.assign(test,{inspect,weather,bench,rollback,all});
return all.map(({id,x,y,z,corner,slope,pool})=>[id,x,y,z,corner,slope,pool.elements[5]]);
}"""


def graph(rows, desktop):
    root = Path('tools/world_atlas/out')
    roads = json.loads((root/'roads.json').read_text())['roads']
    lines = json.loads((root/'pedestrian.json').read_text())['lines']
    parcels = json.loads((root/('desktop.json' if desktop else 'lite.json')).read_text())['parcels']
    assert 0 < len(rows) <= (1500 if desktop else 900)
    assert len(set(r[0] for r in rows)) == len(rows)
    counts = Counter(row[0].split('/')[0] for row in rows)
    assert counts['corner'] == 316 and min(counts[k] for k in ['avenue','cross','circle','curve']) > 0
    curves = set()
    corners = [(x,z) for _,x,_,z,c,*_ in rows if c]
    for ident,x,y,z,corner,slope,cosine in rows:
        assert all(math.isfinite(q) for q in [x,y,z,cosine])
        for line in lines:
            if line['target'] is None:
                continue
            a,b = line['path'][0],line['path'][-1]
            if min(a[0],b[0])-line['target']/2 < x < max(a[0],b[0])+line['target']/2 and (
                    min(a[1],b[1])-line['target']/2 < z < max(a[1],b[1])+line['target']/2):
                # T-026B straight strips terminate at their endpoints.
                if (a[0]==b[0] and min(a[1],b[1])<=z<=max(a[1],b[1])) or (
                        a[1]==b[1] and min(a[0],b[0])<=x<=max(a[0],b[0])):
                    raise AssertionError(('corridor',ident,x,z))
        assert not any(abs(p['x']-x)<=p['w']/2 and abs(p['z']-z)<=p['d']/2 for p in parcels), ident
        if not corner:
            assert all((x-u)**2+(z-v)**2>=144 for u,v in corners)
        kind,key,*_ = ident.split('/')
        if kind=='curve':
            curves.add(int(key))
            road=roads[21+int(key)]
            pts=road['xyz']
            assert any(abs(math.hypot(x-u,z-v)-road['half']-.65)<.55 for u,_,v in pts), ident
        elif kind=='avenue':
            assert abs(x-float(key))==12.5
        elif kind=='cross':
            assert math.isclose(abs(z-float(key)),14.15)
    assert curves.issuperset(range(8))
    assert any(row[5] and row[6]<.99999 for row in rows)
    return dict(counts)


def resources(d, desktop, low):
    assert d['left']==0 and d['legacy'] >= (3 if low else 4)
    assert d['lights']==(0 if low else 2) and d['passes']==0
    assert d['buffers']<=524288 and d['triangles']<=(60 if desktop else 30)
    assert d['detail'] and d['sharedTexture']
    assert d['active']<=(240 if desktop else 120)
    assert d['calls']<=(10 if desktop else 6) and d['tris']<=(100000 if desktop else 40000)
    assert d['reflection']==0


def validate(d, desktop, low):
    resources(d,desktop,low)
    assert d['install']<=(250 if desktop else 150) and d['frame']<=1
    assert d['max']<=25 and d['p95']<=(6 if desktop else 4)


def restored(d):
    assert d['state']=='disposed' and d['exposure'] and d['restored'] and d['material']
    assert d['hook'] and d['freed']==9 and d['removed']


def reject(check, *args):
    try:
        check(*args)
    except AssertionError:
        return
    raise AssertionError('mutation survived')


def run(browser, preset, base):
    desktop,low = preset=='DESKTOP_HIGH',preset=='PHONE_LOW'
    original = subprocess.check_output(['git','show',base+':js/city/index.js'],text=True)
    pose = dict(p=[351,7,445],l=[383,1,335])
    def reference(js, query):
        with city.load(browser,preset,query,js=js,fixture=True) as p:
            assert p.evaluate('!__VH.WORLD.cityV2?.light')
            city.prepare(p)
            city.poly(p,preset)
            shots = []
            for hour in (14,23):
                image=p.evaluate('a=>test.capture(a[0],a[1],true,true).image',[pose,hour])
                shots.append(hashlib.sha256(image.encode()).hexdigest())
            return shots,p.evaluate('test.rays()'),p.evaluate('test.invariants()')
    base_shots,rays,inv=reference(original,'?city=1')
    for flag in ['', '&light=0']:
        shots,_,_=reference(city.JS,'?city=1'+flag)
        assert shots==base_shots, ('base parity',flag)
    with city.load(browser,preset,'?light=1') as p:
        assert p.evaluate('!__VH.WORLD.cityV2')
    with city.load(browser,preset,'?city=1&light=1',js=PROBE,fixture=True) as p:
        assert p.evaluate('__VH.WORLD.cityV2.light.state')=='ready',p.evaluate('window.lightError')
        city.prepare(p)
        rows=p.evaluate(PROBE_JS)
        print('catalog',len(rows),graph(rows,desktop),flush=True)
        assert p.evaluate('test.inspect().left===0')
        city.poly(p,preset)
        current=p.evaluate('test.invariants()')
        assert current[4:]==inv[4:], ('static bodies or blockers',current[4:],inv[4:])
        city.compare_rays(rays,p.evaluate('test.rays()'))
        d=p.evaluate('test.inspect()')
        mutants=p.evaluate('test.mutants()')
        weather,night,fx,same=p.evaluate('test.weather()')
        assert len(set(a[0] for a in weather))==5 and night==1 and fx!=same
        if fx:
            assert min(a[4] for a in weather)>=1
        d.update(p.evaluate('test.bench()'))
        print('measurements',d,flush=True)
        poses=p.evaluate('test.poses()')
        diff=p.evaluate(city.DIFF,poses['B5'])
        assert diff<=.02,diff
        (lit,n),(day,m)=p.evaluate(city.NIGHT,poses['B5'])
        print('precision',diff,'B5',lit,n,day,m,flush=True)
        assert n and m and .15<=lit/n<=.7 and day/m<=.05
        def calls():
            return [p.evaluate('a=>test.capture(a[0],23,true,false,a[1]).counters',[pose,o]) for o in [True,False]]
        on=calls()
        rollback=p.evaluate('test.rollback()')
        print('rollback',rollback,flush=True)
        restored(rollback)
        off=calls()
        d.update(calls=on[0][0]-off[0][0],tris=on[0][1]-off[0][1],
                 reflection=(on[0][0]-on[1][0])-(off[0][0]-off[1][0]))
        city.stability(p)
        print('RESULTS',preset,json.dumps(d),flush=True)
        for mutated,key in zip(mutants,['lights','passes','left']):
            assert mutated[key]!=d[key],key
        for key in ['lights','passes','left','calls']:
            resources(d,desktop,low)
            value=11 if key=='calls' else next(m[key] for m in mutants if m[key]!=d[key])
            reject(resources,{**d,key:value},desktop,low)
        for key in ['exposure','restored']:
            reject(restored,{**rollback,key:False})
        moved=[rows[0].copy(),*rows[1:]]
        moved[0][1],moved[0][3]=-585.5,-800
        reject(graph,moved,desktop)
    mutated=city.JS.replace("new URLSearchParams(location.search).get('light') === '1'",'true')
    with city.load(browser,preset,'?city=1&light=0',js=mutated) as p:
        assert p.evaluate("__VH.WORLD.cityV2.light?.state==='ready'"),'gate mutant did not activate'
    print('PASS: gate, rollback, corridor, lights, pass, leftovers and budget mutants rejected')
    validate(d,desktop,low)


def sheet(path):
    """Reproduction notes belong with the generated images, outside the checkout."""
    from PIL import Image, ImageStat
    data=json.loads((path/'report.json').read_text())
    manifest=data['manifest']
    lines=['# T-031 contact sheet', '',
           'Columns follow 07:00, 14:00, 18:30 and 23:00. Rows use city then kit.',
           'Seed 5019, 480 × 270, vertical FOV 62°. Each label identifies the full-size PNG.',
           '', 'Pose | Camera | Target', '--- | --- | ---']
    for name,pose in manifest['poses'].items():
        lines.append(f"{name} | {pose['position']} | {pose['target']}")
    # Report-only display-space warmth proxy. A positive change means
    # a greater red-blue separation of highlights from shadows.
    values=[]
    for frame in data['frames']:
        with Image.open(path/frame['file']) as image:
            rgb=image.convert('RGB')
        luma=rgb.convert('L')
        key=ImageStat.Stat(rgb,luma.point(lambda v:255 if v>=160 else 0))
        fill=ImageStat.Stat(rgb,luma.point(lambda v:255 if v<96 else 0))
        if key.count[0] and fill.count[0]:
            values.append((key.mean[0]-key.mean[2])-(fill.mean[0]-fill.mean[2]))
    assert values
    lines.extend(['',f'Mean (R−B) difference between highlights (Y ≥ 160) and shadows (Y < 96) '
                  f'is {sum(values)/len(values):.3f} display levels across {len(values)} frames with both bands. '
                  'This proxy is informational.'])
    print(lines[-1])
    (path/'README.md').write_text('\n'.join(lines)+'\n')


def exposure(root):
    def collect(side):
        frames = {}
        for path in root.glob('*/'+side+'/report.json'):
            report = json.loads(path.read_text())
            assert bool(report.get('light')) == (side == 'light')
            for r in report['frames']:
                assert r['file'] not in frames
                frames[r['file']] = r
        return frames
    base, trial = collect('base'), collect('light')
    assert len(base)==288 and base.keys()==trial.keys()
    limits={'07:00':60,'14:00':90,'18:30':65}
    bright=white=dark=0
    failures=[]
    print('file | mean before/after | bright % | near white % | dark % | calls | triangles')
    for key in sorted(trial):
        a,b=base[key],trial[key]
        stats=['meanLuminance','brightPct','nearWhitePct','darkPct','calls','triangles']
        print(key,'|',' | '.join(f'{a[k]:.2f}/{b[k]:.2f}' for k in stats))
        desktop=b['preset']=='DESKTOP_HIGH'
        if b['calls']-a['calls']>(10 if desktop else 6) or b['triangles']-a['triangles']>(100000 if desktop else 40000):
            failures.append(('draw',key))
        if b['time']=='23:00':
            dark+=b['darkPct']>40
            ok=b['meanLuminance']>={'hill-road':25,'suburb-street':35}.get(b['pose'],12)
        else:
            bright+=b['brightPct']>15
            white+=b['nearWhitePct']>12
            ok=limits[b['time']]<=b['meanLuminance']<=190
        if not ok:
            failures.append(('luminance',key))
    print('bright nearWhite dark',bright,white,dark)
    assert not failures and bright<=10 and white<=10 and dark<=3, failures


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--sheet',type=Path)
    ap.add_argument('--reports',type=Path)
    ap.add_argument('--preset')
    ap.add_argument('--base')
    args=ap.parse_args()
    if args.sheet:
        sheet(args.sheet)
        raise SystemExit
    if args.reports:
        exposure(args.reports)
        raise SystemExit
    if not args.preset or not args.base:
        ap.error('provide --preset and --base')
    with city.sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
        run(browser,args.preset,args.base)
        browser.close()
