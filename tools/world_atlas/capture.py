"""Collect live game data using the T-023 seeded browser and render harness."""
import json
import os
import shutil
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools/test'))
import t023_city_check as city
from we01c_road_analyzer import CANDIDATE_ROADS, build_centerline

PLAN = json.loads((ROOT / 'specs/we02/district_plan.json').read_text())
REGIONS = {k: v['bounds_internal'] for k, v in PLAN['regions'].items()}
PATHS = {k: build_centerline(CANDIDATE_ROADS[k])['centerline_exact'] for k in ('X01', 'H02')}
for x, z in [(-600, 560), (-420, 560), (-700, 720)]:
    PATHS[f'Foothill {x},{z}'] = [[x, z], [-620, 560]]

# Expose a local variable in the intercepted response only.
HTML = city.replace(city.HTML, 'const protectedAreas = [[-60,0',
                    'const protectedAreas = window.atlasAreas = [[-60,0')
WORLD = """()=>{
    const {WORLD:w, ROAD_NET:n, __th:h}=window.__VH;
    const line=({name,half,lanes,pts,taperS,closed})=>({
        name,half,lanes,closed,taperS,xyz:pts.map(p=>[p.x,p.y??0,p.z,p.ringS])});
    const water=w.oceanMesh;
    return {
        hill:n.hill, waterX:water.position.x-water.geometry.parameters.width/2,
        heights:Array.from({length:126},(_,j)=>
            Array.from({length:111},(_,i)=>h(-1600+i*20,-1100+j*20))),
        avenues:n.avenuesX.map(x=>({name:'AVE '+x,half:n.avenueHalf,
            xyz:[[x,0,-n.avenueZ],[x,0,x< -340?n.hillAveZ:n.avenueZ]]})),
        crosses:n.crossZ.map(z=>({name:'Cross '+z,half:n.crossHalf,
            xyz:[[n.pavedCrossWest(z),0,z],[n.pavedCrossEast,0,z]]})),
        roundabouts:n.roundabouts,ribbons:n.ribbons.map(line),hillRoad:[line(n.hillRoad)],
        suburbRoads:n.suburbRoads.map(line),ring:[line(n.ring)],spurs:n.spurs.map(line),
        links:n.terrainRoads.filter(r=>r!==n.hillRoad&&!n.suburbRoads.includes(r)).map(line)
    };
}"""
LOTS = """()=>{
    const {WORLD:w,cityDistrict}=__VH;
    const trunks=__VH.TREE_COLLIDERS.entries.map(({tree,body},id)=>{
        const {x,z}=body.position, {x:hx,z:hz}=body.shapes[0].halfExtents;
        return {id,x,z,hx,hz,c:Math.cos(tree.rot),s:Math.sin(tree.rot)};
    });
    // Broad phase for X01/H02 only, including corridor caps and trunk half extents.
    return {trunks:trunks.filter(t=>t.z+Math.hypot(t.hx,t.hz)>=880-6),
        trunkCount:trunks.length,protectedAreas:window.atlasAreas,siteA:w.showcaseSiteA.footprints,
        houses:w.suburbHouses.map(({x,z,c,s,hx,hz})=>({x,z,c,s,hx,hz})),
        parcels:w.cityV2.parcels.map(({x,z,w,d,h,district,infill,noRoof,t})=>
            ({x,z,w,d,h,district,cityDistrict:cityDistrict(x,z),infill,billboard:!!noRoof,t}))};
}"""
GRADES = """paths=>Object.entries(paths).map(([name,path])=>{
    const h=__VH.__th;
    let maxSlopePct=-1, at;
    for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1], dx=path[i][0]-x,dz=path[i][1]-z;
        const length=Math.hypot(dx,dz), n=Math.ceil(length);
        let last=h(x,z);
        for(let j=1;j<=n;j++){
            const p=[x+dx*j/n,z+dz*j/n], y=h(...p);
            const slope=100*Math.abs(y-last)*n/length;
            if(slope>maxSlopePct){maxSlopePct=slope;at=p;}
            last=y;
        }
    }
    return {name,path,maxSlopePct,at};
})"""


def capture():
    result = dict(render={}, lots={})
    with sync_playwright() as pw:
        flags = ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
        if os.environ.get('EGL_PLATFORM') == 'surfaceless':
            flags += ['--use-gl=angle', '--use-angle=gles-egl', '--ignore-gpu-blocklist']
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags)
        result['chromium'] = browser.version
        for preset in city.PRESETS:
            frames = result['render'][preset] = {}
            for query in ('', '?city=1', '?city=1&house=1'):
                print(preset, query or 'base', flush=True)
                with city.load(browser, preset, query, html=HTML) as page:
                    assert page.evaluate('__VH.STATE.pauseRender')
                    if query == '?city=1':
                        lots = result['lots'][preset] = page.evaluate(LOTS)
                        assert len(lots['parcels']) == (704 if preset == 'DESKTOP_HIGH' else 840)
                        assert sum(b['billboard'] for b in lots['parcels']) == 4
                        continue
                    city.prepare(page)
                    city.poly(page, preset)
                    if not query:
                        if 'world' not in result:
                            result['world'] = page.evaluate(WORLD)
                            result['grades'] = page.evaluate(GRADES, PATHS)
                        poses = frames['poses'] = page.evaluate('test.poses()')
                        assert len(poses) == 11
                        for name, (x, z, u, v) in REGIONS.items():
                            poses['WE02_'+name] = dict(p=[(x+u)/2, 90, z], l=[(x+u)/2, 0, (z+v)/2])
                    else:
                        assert page.evaluate("__VH.WORLD.showcaseSiteA.v2State==='ready'")
                    rows = frames[query or 'base'] = {}
                    for key, pose in poses.items():
                        print(key, flush=True)
                        calls, triangles = city.capture(page, pose, key, bool(query))
                        rows[key] = dict(calls=calls, triangles=triangles,
                                         **page.evaluate('({...__VH.renderer.info.memory})'))
        browser.close()
    return result
