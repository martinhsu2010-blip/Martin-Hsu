"""Collect live game data using the T-023 seeded browser and render harness."""
import json
from math import hypot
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


def paths(world):
    result = PATHS.copy()
    hill = world['hill']
    cx, cz = hill['cx'], hill['cz']
    approaches = [(world['hillRoad'][0], [0])]
    approaches.extend((road, [0, -1]) for road in world['suburbRoads'])
    approaches.extend((road, [-1]) for road in world['avenues'] if road['name'] in ('AVE -600', 'AVE -420'))
    for road, ends in approaches:
        for end in ends:
            x, _, z, *_ = road['xyz'][end]
            dx, dz = x-cx, z-cz
            radius = hypot(dx/hill['rx'], dz/hill['rz'])
            assert radius >= 1
            label = (road.get('name') or 'hillRoad') + (' end' if end else ' start')
            result['Foothill '+label] = [[x, z], [cx+dx/radius, cz+dz/radius]]
    return result


# Expose a local variable in the intercepted response only.
HTML = city.replace(city.HTML, 'const protectedAreas = [[-60,0',
                    'const protectedAreas = window.atlasAreas = [[-60,0')
for anchor, value in [('scene.add(groundMesh);', 'groundMesh'),
                      ('scene.add(beachMesh);', 'beachMesh'),
                      ('physicsWorld.addBody(groundBody);', 'groundBody')]:
    HTML = city.replace(HTML, anchor, f'{anchor} window.atlas_{value} = {value};')
HTML = city.replace(HTML, 'const parked = [];',
                    'const parked = []; window.atlasProps = {benches,bins,poles,parked};')
WORLD = """()=>{
    const {WORLD:w, ROAD_NET:n, __th:h}=window.__VH;
    const line=({name,half,lanes,pts,taperS,closed})=>({
        name,half,lanes,closed,taperS,xyz:pts.map(p=>[p.x,p.y??0,p.z,p.ringS])});
    const water=w.oceanMesh;
    const bounds=mesh=>{
        const {x,z}=mesh.position,{width,height}=mesh.geometry.parameters;
        return [x-width/2,z-height/2,x+width/2,z+height/2];
    };
    const {x,z}=atlas_groundBody.shapes[0].halfExtents;
    return {
        planes:{ground:bounds(atlas_groundMesh),beach:bounds(atlas_beachMesh),
                water:bounds(water),physics:[-x,-z,x,z]},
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
    const {benches,bins,poles,parked}=atlasProps;
    const boxes=[];
    for(const b of __VH.physicsWorld.bodies){
        if(b.mass || !b.collisionResponse) continue;
        b.shapes.forEach((shape,i)=>{
            if(!shape.halfExtents || !shape.collisionResponse) return;
            const p=b.pointToWorldFrame(b.shapeOffsets[i]);
            const lo=new __VH.CANNON.Vec3(), hi=lo.clone();
            shape.calculateWorldAABB(p,b.quaternion.mult(b.shapeOrientations[i]),lo,hi);
            const y=__VH.__th(p.x,p.z);
            if(hi.y>y+.4 && lo.y<y+1.8) boxes.push([lo.x,lo.z,hi.x,hi.z]);
        });
    }
    const props={boxes,bench:benches,bin:bins,signal:poles,parked,
        lamp:w.lampPositions.map(p=>[p.x,p.z]),tree:trunks};
    // Broad phase for X01/H02 only, including corridor caps and trunk half extents.
    return {props,trunks:trunks.filter(t=>t.z+Math.hypot(t.hx,t.hz)>=880-6),
        trunkCount:trunks.length,protectedAreas:window.atlasAreas,siteA:w.showcaseSiteA.footprints,
        houses:w.suburbHouses.map(({x,z,c,s,hx,hz})=>({x,z,c,s,hx,hz})),
        parcels:w.cityV2.parcels.map(({x,z,w,d,h,district,infill,noRoof,t})=>
            ({x,z,w,d,h,district,cityDistrict:cityDistrict(x,z),infill,billboard:!!noRoof,t}))};
}"""
GRADES = """paths=>Object.entries(paths).map(([name,path])=>{
    const h=__VH.__th;
    let maxSlopePct=-1, at;
    const heights=[h(...path[0])];
    for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1], dx=path[i][0]-x,dz=path[i][1]-z;
        const length=Math.hypot(dx,dz), n=Math.ceil(length);
        let last=h(x,z);
        for(let j=1;j<=n;j++){
            const p=[x+dx*j/n,z+dz*j/n], y=h(...p);
            const slope=100*Math.abs(y-last)*n/length;
            if(slope>maxSlopePct){maxSlopePct=slope;at=p;}
            heights.push(y); last=y;
        }
    }
    return {name,path,maxSlopePct,at,heights,minY:Math.min(...heights),maxY:Math.max(...heights)};
})"""


# Return sparse steep cells on the same 4 m lattice as the ground flood.
STEEP = """()=>{
    const {ROAD_NET:n,__th:h}=__VH, steep=[];
    for(const r of n.terrainRegions){
        for(let x=Math.floor((r.x0-20)/4)*4+2;x<r.x1+24;x+=4)
            for(let z=Math.floor((r.z0-20)/4)*4+2;z<r.z1+24;z+=4){
                if(Math.hypot(h(x+2,z)-h(x-2,z),h(x,z+2)-h(x,z-2))>4*.15)
                    steep.push([x,z]);
            }
    }
    return steep;
}"""


def capture(graphs_only=False):
    result = dict(render={}, lots={}, props={})
    with sync_playwright() as pw:
        flags = ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
        if os.environ.get('EGL_PLATFORM') == 'surfaceless':
            flags += ['--use-gl=angle', '--use-angle=gles-egl', '--ignore-gpu-blocklist']
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags)
        result['chromium'] = browser.version
        for preset in city.PRESETS:
            frames = result['render'][preset] = {}
            for query in (('?city=1',) if graphs_only else ('', '?city=1', '?city=1&house=1')):
                print(preset, query or 'base', flush=True)
                with city.load(browser, preset, query, html=HTML) as page:
                    assert page.evaluate('__VH.STATE.pauseRender')
                    if 'world' not in result:
                        result['world'] = page.evaluate(WORLD)
                        result['grades'] = page.evaluate(GRADES, paths(result['world']))
                        result['steep'] = page.evaluate(STEEP)
                    if query == '?city=1':
                        lots = result['lots'][preset] = page.evaluate(LOTS)
                        result['props'][preset] = lots.pop('props')
                        assert len(lots['parcels']) == (704 if preset == 'DESKTOP_HIGH' else 840)
                        assert sum(b['billboard'] for b in lots['parcels']) == 4
                        continue
                    city.prepare(page)
                    city.poly(page, preset)
                    if not query:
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
