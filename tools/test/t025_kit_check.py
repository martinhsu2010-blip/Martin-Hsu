"""S0b. Run from repo root with --preset and the released --base SHA."""
import argparse
import json
from pathlib import Path
import shutil
from statistics import median
import subprocess

from playwright.sync_api import sync_playwright
import t023_city_check as city

POSES = {
    'street': dict(p=[120, 1.7, 70], l=[165, 7, 60]),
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


def run(browser, args):
    preset = args.preset
    base = subprocess.check_output(['git','show',args.base+':js/city/index.js'], text=True)
    manifest = json.loads(Path('assets/kit/manifest.json').read_text())
    expected = {k: [v['vertices'],v['triangles']] for k,v in manifest.items()}
    with city.load(browser,preset,'?city=1',js=base) as p:
        baseline, reference = measure(p, preset)
    samples = []
    for i in range(5):
        with city.load(browser,preset,'?city=1&kit=1') as p:
            kit = p.evaluate('__VH.WORLD.cityV2.kit')
            assert kit['state'] == 'ready' and kit['counts'] == expected, kit
            samples.append(kit['installMs'])
            print('install',samples,flush=True)
            if i == 4:
                stats, trial = measure(p, preset)
    diff = {k:[x-y for x,y in zip(trial[k],reference[k])] for k in trial}
    street = [diff[k] for k in ('street','coast')]
    stats.update(streetCalls=max(d[0] for d in street), aerialCalls=diff['aerial'][0],
                 streetTriangles=max(d[1] for d in street), seaCalls=max(d[2] for d in diff.values()),
                 seaTriangles=max(d[3] for d in diff.values()), install=median(samples))
    desktop = preset == 'DESKTOP_HIGH'
    limits = dict(zip(('streetCalls','aerialCalls','streetTriangles','seaCalls','seaTriangles','MiB','install','p95','max'),
                      (40,10,700000,5,60000,12,600,4,25) if desktop else (25,6,250000,3,30000,6,400,6,25)))
    stop = [k for k in limits if stats[k] > 1.25*limits[k]]
    report = dict(preset=preset,baseStats=baseline,base=reference,kit=trial,delta=diff,
                  samples=samples,stats=stats,limits=limits,stop=stop)
    print('S0b',json.dumps(report),flush=True)
    args.artifacts.mkdir(parents=True,exist_ok=True)
    (args.artifacts/'report.json').write_text(json.dumps(report,indent=2))
    assert not stop, stop
    assert all(stats[k] <= limits[k] for k in limits), stats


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
