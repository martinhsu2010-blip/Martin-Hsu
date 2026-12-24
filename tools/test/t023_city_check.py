"""T-023 v1.4. Run from the repo root with --base MAIN_SHA."""
import argparse
import base64
from contextlib import contextmanager
from functools import lru_cache
import json
import mimetypes
import os
import sys
from pathlib import Path
import re
import shutil
import statistics
import subprocess
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright
from t022_site_a_v2_check import FIXTURE, INIT_SCRIPT, PRESETS, replace

ROOT = Path.cwd()
REF = ROOT / 'specs/T-023-reference'
MODULE = 'js/city/index.js'
HTML = Path('index.html').read_text()
JS = Path(MODULE).read_text()
POSES = (REF/'poses.js').read_text().replace('export function', 'function')
ASSIGN = (REF/'assign.js').read_text().replace('export function', 'function')
START = '        // === T023-CITY-INSTALL BEGIN ==='
END = '        // === T023-CITY-INSTALL END ===\n'
BLOCK = HTML[HTML.index(START):HTML.index(END)+len(END)]
STRIPPED = replace(HTML, BLOCK, '')
ORIGIN = 'https://t023.test/'
UA = {'TABLET': 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      'PHONE': 'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'}


@lru_cache(None)
def asset(name):
    path = (ROOT/name).resolve()
    if path.is_relative_to(ROOT) and path.is_file():
        return path.read_bytes()


@contextmanager
def load(browser, preset, query='', html=HTML, js=JS, fixture=False, expected='ready'):
    device, quality = preset.split('_')
    mobile = device != 'DESKTOP'
    context = browser.new_context(viewport=dict(width=1024, height=768), screen=dict(width=1024, height=540),
                                  is_mobile=mobile, has_touch=mobile, service_workers='block', user_agent=UA.get(device))
    page = context.new_page()
    init = f'({INIT_SCRIPT})({json.dumps([device, quality])});'
    if fixture:
        init += f'localStorage.vh_save=JSON.stringify({json.dumps(FIXTURE)});'
    page.add_init_script(init)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else
            print(m.text) if '[T-023]' in m.text else None)
    html = replace(html, 'window.__VH = { TREE_COLLIDERS',
                   'window.__VH = { PROFILE, cityDistrict, sunLight, composer, bloomPass, gradePass, DETAIL_LAYER, TREE_COLLIDERS')
    html = replace(html, 'loadPolyHavenModels();',
                   'window.ph = new Promise(resolve=>window.startPH=resolve).then(loadPolyHavenModels);')
    html = replace(html, '// === T022-SITE-A-V2 END ===', '''// === T022-SITE-A-V2 END ===
        STATE.pauseRender = true;
        window.mainCalls = 0;
        const prev = scene.onBeforeRender;
        window.originalHook = scene.onBeforeRender = function(r,s,c) {
            if(c===camera) window.mainCalls++;
            prev.apply(this,arguments);
        };
        window.initialVisibility = new Map();
        scene.traverse(o=>{if(o.isMesh)initialVisibility.set(o,[o.visible,o.layers.mask])});
        // Base addCash(0) persists these exact bytes after its 400 ms debounce.
        window.save0 = JSON.stringify({...SAVE,cash:STATE.cash,upgrade:STATE.upgradeLevel});
        window.t0 = performance.now();''')
    html = html.replace("WORLD.cityV2State = 'loading';", "WORLD.cityV2State = 'loading'; window.t0=performance.now();")
    html = html.replace("WORLD.cityV2State = 'ready';", "window.ms = performance.now()-window.installStart; WORLD.cityV2State = 'ready';")
    # Snapshot in the import continuation so asynchronous car/character loads cannot
    # change the original-mesh list between the two fingerprints. Exclude only
    # our synchronous hashing overhead from the 10 s clock, never import or install.
    html = html.replace('WORLD.cityV2 = ', """const probeStart=performance.now();
                (""" + ORACLE + """)();
                window.oldData=test.originals();

                window.oldPhysics=test.invariants();
                window.installStart=performance.now();
                window.probeCost=window.installStart-probeStart;
                WORLD.cityV2 = """)
    html = html.replace("WORLD.cityV2State = 'ready';", """WORLD.cityV2State = 'ready';
                window.readyTime=performance.now()-t0-(window.probeCost||0);
                (""" + ORACLE + """)();
                window.afterData=test.originals();
                window.afterPhysics=test.invariants();""")
    html = html.replace("console.warn('[T-023]", '''window.readyTime=performance.now()-t0-(window.probeCost||0);
                window.restored=[...initialVisibility].every(([o,[vis,mask]])=>o.visible===vis&&o.layers.mask===mask);
                console.warn('[T-023]''')
    def route(r):
        url = r.request.url
        if not url.startswith(ORIGIN):
            return r.abort()
        name = unquote(urlsplit(url).path[1:])
        if name.startswith('js/city/'):
            requests.append(name)
        if name == MODULE and js is None:
            return r.abort()
        data = html.encode() if name == 'index.html' else js.encode() if name == MODULE else asset(name)
        r.fulfill(status=200 if data is not None else 404, body=data or b'',
                  content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream')
    page.route('**/*', route)
    try:
        page.goto(ORIGIN+'index.html?world=1'+query.replace('?', '&', 1), wait_until='domcontentloaded', timeout=120000)
        assert page.evaluate('__VH.PROFILE+"_"+__VH.STATE.quality') == preset, errors
        if 'city=1' in query:
            page.wait_for_function("__VH.WORLD.cityV2State!=='loading'", polling=50, timeout=30000)
            status = page.evaluate('[__VH.WORLD.cityV2State, window.readyTime,window.ms]')
            print(preset, query, status, errors[:2], flush=True)
            assert status[0] == expected and status[1] <= 10000, status
        else:
            assert not requests, 'gate'
        yield page
        if 'city=1' not in query:
            assert not requests, 'gate'
        assert not [e for e in errors if not (js is None and 'ERR_FAILED' in e)], errors[:3]
    finally:
        context.close()


def grid(text, key):
    return json.loads(re.search(r'\b'+key+r'\s*=\s*(\[[^\]]+\])', text)[1])


X, Z = grid(STRIPPED, 'blockX'), grid(STRIPPED, 'blockZ')
ORACLE = '() => {\n'+POSES+ASSIGN.replace('hash','assignmentHash')+f'const X={X},Z={Z};'+r"""
const V=__VH, {WORLD:W, THREE:T, scene, camera, renderer, ROAD_NET:N, STATE, sunLight:sun}=V;
const C=W.cityV2, desktop=V.PROFILE==='DESKTOP';
function check(ok,msg){if(!ok)throw Error(msg)}
const nearest=(xs,x)=>xs.slice().sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];
const parcels=W.roofs.map(r=>{
    const district=r.infill?W.cityInfill.find(p=>p.x===r.x&&p.z===r.z).district:
        V.cityDistrict(nearest(X,r.x),nearest(Z,r.z));
    const t=assignType({...r,district});
    return {...r,district,t};
});
function roadNear(x,z){
    let best={d:Infinity};
    function candidate(dx,dz,half){
        const d=Math.hypot(dx,dz)-half;
        if(d<best.d) best={dx,dz,d};
    }
    for(const a of N.avenuesX) candidate(a-x,0,N.avenueHalf);
    if(x>=N.crossX0&&x<=N.crossX1)for(const b of N.crossZ)candidate(0,b-z,N.crossHalf);
    const v=new T.Vector3(x,0,z), q=new T.Vector3();
    for(const r of N.ribbons)for(let i=1;i<r.pts.length;i++){
        const a=r.pts[i-1],b=r.pts[i];
        new T.Line3(new T.Vector3(a.x,0,a.z),new T.Vector3(b.x,0,b.z)).closestPointToPoint(v,true,q);
        candidate(q.x-x,q.z-z,r.half);
    }
    return best;
}
function types(){
    check(W.cityV2 === C && C && !C.then && typeof C.stats==='function','handle');
    check(C.parcels.length===(desktop?704:840),'total');
    const counts=Array(10).fill(0);
    const result=C.parcels.map((b,i)=>{
        const r=parcels[i];
        check(['x','z','h','w','d','district'].every(k=>r[k]===b[k])&&!!r.infill===b.infill,'district');
        const {dx,dz}=roadNear(b.x,b.z);
        const face=Math.abs(dx)>Math.abs(dz)?Math.sign(dx)*Math.PI/2:dz>0?0:Math.PI;
        check(b.ry===face,'facing');
        counts[(b.infill?5:0)+Number(b.t[1])-1]++;
        return [b.t,b.ry];
    });
    check(counts.join()===(desktop?'27,18,12,6,87,102,150,45,175,82':'10,12,6,6,30,160,205,42,201,168'),'counts');
    check(result.every(([t],i)=>t===parcels[i].t),'assignment');
    return result;
}
const boards=parcels.filter(p=>!p.penthouse).sort((a,b)=>b.h-a.h).slice(0,4);
const rows=new Map();
for(const b of parcels)for(let z=Math.floor(b.z-b.d/2-2);z<=b.z+b.d/2+2;z++){
    if(!rows.has(z))rows.set(z,[]);
    rows.get(z).push(b);
}
function old({x,y,z},instance){
    if(y<=.35||y>=400)return false;
    const row=rows.get(Math.floor(z));
    if(!row)return false;
    for(const b of row){
        const pad=(b.infill||instance) ? .3 : 1.9;
        if(Math.abs(x-b.x)<=b.w/2+pad&&Math.abs(z-b.z)<=b.d/2+pad)
            return !boards.some(r=>Math.abs(x-r.x)<=Math.min(r.w-4,18)/2+.6&&
                z>=r.z+r.d/2-3&&z<=r.z+r.d/2-1&&y>=r.h-.5);
    }
    return false;
}
function leftovers(on){
    scene.updateMatrixWorld(true);
    let triangles=0,instances=0;
    const found=new Set(),v=new T.Vector3(),p=new T.Vector3(),mat=new T.Matrix4();
    scene.traverseVisible(o=>{
        if(!o.isMesh||!camera.layers.test(o.layers)||o.parent===C?.group)return;
        if(W.billboardMats.includes(o.material))found.add(o.material);
        const {index,attributes:{position:a}}=o.geometry;
        if(o.isInstancedMesh){
            new T.Box3().setFromBufferAttribute(a).getCenter(p);
            for(let i=0;i<o.count;i++){
                o.getMatrixAt(i,mat);
                if(mat.determinant()!==0&&old(v.copy(p).applyMatrix4(mat).applyMatrix4(o.matrixWorld),true)){ instances++; triangles+=(index||a).count/3; }
            }
        }else{
            for(let i=0;i<(index||a).count;i+=3){
                v.set(0,0,0);
                for(let j=i;j<i+3;j++)v.add(p.fromBufferAttribute(a,index?index.getX(j):j));
                if(old(v.divideScalar(3).applyMatrix4(o.matrixWorld),false))triangles++;
            }
        }
    });
    check(found.size===4,'billboard');
    check(on?triangles+instances===0:triangles>10000,'leftovers '+triangles+' '+instances);
    return [triangles,instances];
}
function hash(a){
    let h=2166136261;
    const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
    for(let i=0;i<bytes.length;i++)h=Math.imul(h^bytes[i],16777619);
    return h>>>0;
}
function originals(visibility=false){
    const list=[],seen=new Map();
    function attr(a){
        if(!a)return null;
        if(!seen.has(a))seen.set(a,[a.version??a.data.version,hash(a.array)]);
        return seen.get(a);
    }
    scene.traverse(o=>{
        if(!o.isMesh||o.parent===C?.group||o.userData.t023Remnant)return;
        list.push([o.id,attr(o.geometry.index),Object.values(o.geometry.attributes).map(attr),
            attr(o.instanceMatrix),attr(o.instanceColor),o.count,visibility?[o.visible,o.layers.mask]:null]);
    });
    return hash(new TextEncoder().encode(JSON.stringify(list)));
}
function invariants(){
    scene.updateMatrixWorld(true);
    const digest=v=>hash(new TextEncoder().encode(JSON.stringify(v)));
    const bodies=V.physicsWorld.bodies.map(b=>[b.type,b.mass,b.position,b.quaternion,b.shapeOffsets,
        b.shapeOrientations,b.shapes.map(s=>[s.type,s.radius,s.halfExtents,s.vertices,s.indices])]);
    const blockers=W.cameraBlockers.map(o=>[o.id,o.geometry.attributes.position.count,
        hash(o.geometry.attributes.position.array),o.matrixWorld.elements,o.layers.mask,
        o.instanceMatrix&&hash(o.instanceMatrix.array),o.instanceMatrix?.version]);
    check(blockers.length===16,'blockers');
    return [digest(W.roofs),digest(W.buildings),bodies.length,digest(bodies),digest(bodies.filter(b=>b[0]===2)),blockers];
}
function rays(){
    let seed=77;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const ray=new T.Raycaster(),out=[[],[]];
    ray.far=12;
    for(let i=0;i<2000;i++){
        ray.ray.origin.set(rand()*740-540,1+rand()*6,rand()*1360-680);
        const a=rand()*Math.PI*2;
        ray.ray.direction.set(Math.sin(a),rand()*.5-.25,Math.cos(a)).normalize();
        for(let k=0;k<=1;k++){
            if(k)ray.layers.enableAll();else ray.layers.set(0);
            out[k].push(ray.intersectObjects(W.cameraBlockers,false)[0]?.distance??-1);
        }
    }
    return out;
}
function poses(){scene.updateMatrixWorld(true);return t023Poses({parcels,roadNear},V)}
window.test={types,poses,originals,invariants,rays,leftovers};
}"""

MEASURE = r"""()=>{
const V=__VH,{scene,camera,renderer:R,STATE,WORLD:W,sunLight:s,composer}=V,C=W.cityV2,T=V.THREE;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const facade=o=>!!o.geometry.attributes.kind;
const roofs=W.roofs.filter(r=>!r.penthouse).sort((a,b)=>b.h-a.h).slice(0,4);
const heights=[4.4,4.6,0,4,4.2];
function layers(){
    let proxy=0,faces=0;
    for(const m of C.group.children){
        if(m.castShadow){
            proxy++;
            check(!camera.layers.test(m.layers)&&s.shadow.camera.layers.test(m.layers)&&
                m.count===C.parcels.length&&!m.material.colorWrite&&!m.material.depthWrite,'proxy');
        }else if(facade(m)){
            faces++;
            check(m.layers.mask===1,'facades');
        }else check(m.layers.mask===1<<V.DETAIL_LAYER,'detail');
    }
    check(faces===2&&proxy===Number(!C.lite),'layers');
}
function roofTest(){
    const mat=new T.Matrix4();
    for(const b of roofs){
        camera.position.set(b.x,2,b.z);
        for(let j=0;j<30;j++)C.updateLod(true);
        for(const o of C.group.children){
            if(!o.visible||o.castShadow||o.geometry.attributes.iStretch)continue;
            const limit=b.h+(facade(o)?0:1.2)+1e-4;
            if(o.isInstancedMesh){
                for(let i=0;i<o.count;i++){
                    o.getMatrixAt(i,mat);
                    const a=mat.elements;
                    if(Math.abs(a[12]-b.x)<=b.w/2+2&&Math.abs(a[14]-b.z)<=b.d/2+2)
                        check(a[13]+(Math.abs(a[1])+Math.abs(a[5])+Math.abs(a[9]))/2<=limit,'roof');
                }
            }else{
                const p=o.geometry.attributes.position;
                for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-b.x)<=b.w/2+1&&Math.abs(p.getZ(i)-b.z)<=b.d/2+1)
                    check(p.getY(i)<=limit,'roof');
            }
        }
    }
}
function ground(){
    const geo=C.group.children.filter(facade)[1].geometry.attributes.position;
    const ids=new Map(C.parcels.filter(b=>b.infill).map(b=>[b.x+','+b.z,b]));
    const done=new Set();
    for(const b of ids.values()){
        if(done.has(b))continue;
        camera.position.set(b.x,2,b.z);
        C.updateLod(true);
        for(const o of C.group.children){
            const stretch=o.geometry.attributes.iStretch;
            if(!stretch)continue;
            for(let i=0;i<o.count;i++){
                const a=o.instanceMatrix.array,x=a[16*i+12],z=a[16*i+14];
                const r=ids.get(x+','+z)||C.parcels.find(p=>Math.abs(p.x-x)<.001&&Math.abs(p.z-z)<.001);
                const h=Math.fround(heights[r.t[1]-1]);
                check(stretch.getX(i)===h,'stretch');
                done.add(r);
            }
        }
    }
    check(done.size===ids.size,'infill');
    for(const b of done){
        const h=heights[b.t[1]-1];
        let match=false;
        for(let i=0;i<geo.count;i+=6){
            if(Math.abs(geo.getX(i)-b.x)>b.w/2+.1||Math.abs(geo.getZ(i)-b.z)>b.d/2+.1)continue;
            if(Math.abs(Math.min(geo.getY(i),geo.getY(i+1),geo.getY(i+2))-h)<1e-5){match=true;break}
        }
        check(match,'ground '+b.t);
    }
    return done.size;
}
function memory(){
    const arrays=new Set();
    for(const m of C.group.children){
        for(const a of Object.values(m.geometry.attributes))arrays.add(a.array);
        if(m.geometry.index)arrays.add(m.geometry.index.array);
        if(m.instanceMatrix)arrays.add(m.instanceMatrix.array);
        if(m.instanceColor)arrays.add(m.instanceColor.array);
    }
    for(const r of scene.getObjectByName('T023-remnants').children){
        arrays.add((r.instanceMatrix||r.geometry.index).array);
        if(r.instanceColor)arrays.add(r.instanceColor.array);
    }
    return [...arrays].reduce((s,a)=>s+a.byteLength,0)/1048576;
}
function walk(){
    const times=[],sizes=[];
    for(let z=-660;z<=660;z+=60)for(const x of [-420,-120,110]){
        camera.position.set(x,2,z);
        for(let i=0;i<30;i++){
            const start=performance.now();
            C.updateLod(true);
            times.push(performance.now()-start);
        }
        sizes.push(memory());
        layers();
    }
    times.sort((a,b)=>a-b);
    const textures=new Set();
    for(const m of C.group.children){
        for(const t of [m.material.map,m.material.emissiveMap])if(t)textures.add(t);
        if(facade(m)){
            const shader={vertexShader:'',fragmentShader:'',uniforms:{}};
            m.material.onBeforeCompile(shader);
            textures.add(shader.uniforms.uNoise.value);
        }
    }
    check(textures.size===3,'atlas');
    let bytes=0;
    for(const t of textures){
        let {width:w,height:h}=t.image;
        for(;;){
            bytes+=4*w*h;
            if(!t.generateMipmaps||w*h===1)break;
            w=Math.max(w>>1,1);h=Math.max(h>>1,1);
        }
    }
    return {buffers:Math.max(...sizes),textures:bytes/1048576,max:times.at(-1),p95:times[Math.floor(.95*times.length)]};
}
R.setPixelRatio(1);R.setSize(1024,768);
composer.setPixelRatio(1);composer.setSize(1024,768);
function capture({p,l},hour,on,shot=false,ocean=true,night=null){
    if(C&&C.group.visible!==on)C.show(on);
    W.oceanMesh.visible=ocean;
    STATE.timeOfDay=hour;
    if(test.hour!==hour){V.applySkyParams(V.skyAtHour(hour),true);test.hour=hour;}
    V.gradePass.uniforms.uGrain.value=0;
    if(night!==null){STATE.night=night;V.bloomPass.enabled=false}
    camera.fov=62;camera.aspect=4/3;camera.updateProjectionMatrix();
    camera.position.set(...p);camera.lookAt(...l);camera.updateMatrixWorld(true);
    s.target.position.set(...l);s.position.copy(s.target.position).add(new T.Vector3(120,160,90));s.target.updateMatrixWorld();
    if(C)for(let i=0;i<30;i++)C.updateLod(true);
    const draw=()=>STATE.usePostFX?composer.render():R.render(scene,camera);
    R.info.autoReset=false;draw();R.info.reset();draw();
    const counters=[R.info.render.calls,R.info.render.triangles];
    R.info.autoReset=true;
    return {counters,image:shot?R.domElement.toDataURL():null};
}
Object.assign(test,{layers,roofTest,ground,walk,capture});
}"""

PRECISION = """()=>{
    const f=Math.f16round;
    if(!f)throw Error('Chromium Math.f16round unavailable');
    // The full domain consists of integers and the +0.5 rounding inputs.
    // Cache the actual Chromium conversions, including every intermediate.
    const rounded=Float32Array.from({length:4096},(_,i)=>f(i/2));
    function exact(x){if(rounded[x*2]!==x)throw Error('fp16 key '+x);return x}
    let total=0;
    const term=Array.from({length:31},(_,i)=>exact(exact(exact(Math.floor(exact(i+.5)))%31)*13));
    for(let kind=0;kind<10;kind++){
        exact(Math.floor(exact(kind+.5)));
        for(let seed=0;seed<900;seed++){
            const base=exact(Math.floor(exact(seed+.5))%397);
            for(let x=0;x<41;x++)for(let y=0;y<12;y++){
                const s=exact(exact(base+exact(exact(x%41)*7))+exact(exact(y%12)*83));
                for(let i=0;i<31;i++){
                    exact(exact(s+term[i])%2000);
                    total++;
                }
            }
        }
    }
    for(let x=0;x<23;x++)for(let y=0;y<7;y++)for(let id=0;id<2000;id++){
        const pk=exact(exact(exact(x%23)+exact(exact(y%7)*23))+exact(id%1800));
        for(let k=0;k<=5;k++)exact(pk+k);
    }
    for(let x=0;x<=20;x++)for(let y=0;y<40;y++)exact(exact(x%31)+exact(exact(y%61)*31));
    return total;
}"""

DIFF = """pose=>{
    const {WORLD:w,renderer:r}=__VH,mat=w.cityV2.group.children.find(o=>o.geometry.attributes.kind).material;
    const gl=r.getContext(),src=gl.shaderSource,old=mat.customProgramCacheKey;
    function image(){
        test.capture(pose,16.5,true);
        const bytes=new Uint8Array(1024*768*4);
        gl.readPixels(0,0,1024,768,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
        return bytes;
    }
    // Material.precision leaks to later programs in the bundled Three.js.
    // Force only the facade fragment shader. Shared uniforms must still
    // match their declarations in the highp vertex shader for linking.
    let forced=0;
    const a=image();
    gl.shaderSource=function(shader,code){
        if(code.includes('float fh(')&&gl.getShaderParameter(shader,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER){
            code=code.replace('precision highp float;', 'precision mediump float;')
                .replace('#define HIGH_PRECISION','#define MEDIUM_PRECISION')
                .replace('uniform mat4 viewMatrix;', 'uniform highp mat4 viewMatrix;')
                .replace('uniform vec3 cameraPosition;', 'uniform highp vec3 cameraPosition;')
                .replace(/struct DirectionalLightShadow [^}]+}/g,
                    block=>block.replace(/(vec2|float) shadow/g,'highp $1 shadow'));
            if(code.includes('precision mediump float;'))forced++;
        }
        src.call(gl,shader,code);
    };
    mat.customProgramCacheKey=()=> 'force-mediump'+pose.p.join();
    mat.needsUpdate=true;
    let b;
    try{b=image()}finally{
        gl.shaderSource=src;mat.customProgramCacheKey=old;mat.needsUpdate=true;
    }
    if(!forced||!a.some((x,i)=>i%4!==3&&x)||!b.some((x,i)=>i%4!==3&&x))throw Error('precision render');
    let diff=0;
    for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>8)diff++;
    return diff/(1024*768);
}"""

# Read the linear room emission before reflection. A second channel pair identifies
# the facade and its depth, so a nearer wall or prop cannot count as a window.
NIGHT = r"""pose=>{
    const {WORLD:w,THREE:T,scene,camera,renderer:r}=__VH,c=w.cityV2;
    const m=c.group.children.filter(o=>o.geometry.attributes.kind)[1];
    const a=m.geometry.attributes,mat=m.material,compile=mat.onBeforeCompile,key=mat.customProgramCacheKey;
    const target=new T.WebGLRenderTarget(1024,768);
    const buf=new Uint8Array(1024*768*4);
    mat.onBeforeCompile=function(sh){
        compile(sh);
        sh.fragmentShader=sh.fragmentShader.replace('vec3 gGlow;', 'float roomSample; vec3 gGlow;')
            .replace('vec3 glow = vec3(0.0);','roomSample=0.0; vec3 glow = vec3(0.0);')
            .replace('vec3 r = reflect(view, n);','roomSample=glow.r; vec3 r = reflect(view, n);')
            .replace(/}\s*$/, 'gl_FragColor=vec4(roomSample,0.0,gGlass,1.0); }');
    };
    mat.customProgramCacheKey=()=> 'roomSample-probe';mat.needsUpdate=true;
    const out=[];
    for(const night of [1,0]){
        test.capture(pose,night?23:13,true,false,true,night);
        r.setRenderTarget(target);r.render(scene,camera);r.setRenderTarget(null);
        r.readRenderTargetPixels(target,0,0,1024,768,buf);
        let cells=0,lit=0;
        const point=i=>new T.Vector3().fromBufferAttribute(a.position,i);
        const ray=new T.Raycaster();ray.layers.mask=camera.layers.mask;
        for(let i=0;i<a.position.count;i+=6){
            if(a.kind.getX(i)!==3)continue;
            const o=point(i+1),x=point(i+2).sub(point(i)),y=point(i).sub(o);
            if(Math.abs(o.x-pose.parcel[0])>7||Math.abs(o.z-pose.parcel[1])>7)continue;
            const nx=Math.max(1,Math.round(a.size.getX(i)/a.cell.getX(i)));
            const ny=Math.max(1,Math.round(a.size.getY(i)/a.cell.getY(i)));
            for(let u=0;u<nx;u++)for(let v=0;v<ny;v++){
                const center=o.clone().addScaledVector(x,(u+.5)/nx).addScaledVector(y,(v+.52)/ny);
                const ndc=center.clone().project(camera);
                if(Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z))>=1)continue;
                ray.setFromCamera(ndc,camera);
                const hit=ray.intersectObject(m,false)[0];
                if(!hit||hit.point.distanceTo(center)>.01)continue;
                const j=4*(Math.floor((ndc.x+1)*512)+1024*Math.floor((ndc.y+1)*384));
                if(buf[j+1]!==0||buf[j+2]!==255)continue;
                cells++;
                if(buf[j]>=80)lit++;
            }
        }
        out.push([lit,cells]);
    }
    mat.onBeforeCompile=compile;mat.customProgramCacheKey=key;mat.needsUpdate=true;target.dispose();
    return out;
}"""

SHORE = {'north': {'p':[360, 24, -360], 'l':[190, 4, -300]},
         'south': {'p':[380, 24, 350], 'l':[190, 4, 290]}}


def delta(a, b):
    return [x-y for x, y in zip(a, b)]


def budget(key, pair, desktop):
    limits = ((0, 20000) if key in SHORE or key == 'reflection' else
              (0, 0) if key == 'aerial' else (60, 350000) if desktop else (30, 0))
    assert all(x <= y for x, y in zip(pair, limits)), ('budget', key, pair, limits)


def capture(page, pose, key, on=False, out=None, ocean=True):
    data = page.evaluate('args=>test.capture(...args)', [pose, 15.5 if key == 'aerial' else 16.5,
                                                        on, out is not None, ocean])
    if out:
        (out/(key+'.png')).write_bytes(base64.b64decode(data['image'].split(',')[1]))
    return data['counters']


def prepare(p):
    p.evaluate(ORACLE)
    p.evaluate(MEASURE)


def poly(p, preset):
    # applyCustomModel resizes chassis colliders asynchronously. Compare all
    # bodies only after the same vehicle loads on the base and trial pages.
    # Characters and parked cars also replace their startup meshes. The
    # first pose and a fallback capture must see the same completed swaps.
    p.wait_for_function("""()=>!!(__VH.STATE.ferrariLOD && __VH.PLAYER.mixer &&
        __VH.WORLD.pedestrians.every(n=>n.mixer) &&
        __VH.WORLD.vehicles.every(v=>!v.modelKey||v.customApplied))""", polling=50, timeout=90000)
    p.evaluate('async()=>{startPH();await ph}')
    assert p.evaluate('!!window.__phDone') == (preset != 'PHONE_LOW')


def stability(p):
    p.evaluate('''async()=>{
        const left=10000-(performance.now()-t0);
        if(left>0)await new Promise(r=>setTimeout(r,left));
    }''')
    assert p.evaluate('localStorage.vh_save===save0'), 'save'


def baseline(browser, preset, html, poses=None, fixture=False, **opts):
    with load(browser, preset, html=html, fixture=fixture, **opts) as p:
        prepare(p)
        assert p.evaluate('''__VH.scene.onBeforeRender===originalHook&&!__VH.WORLD.cityV2&&
            !__VH.scene.getObjectByName("T023-remnants")&&!__VH.scene.getObjectByName("T023-city")''')
        poly(p, preset)
        if poses is None:
            poses = p.evaluate('test.poses()')
            print(preset, 'poses', json.dumps(poses), flush=True)
            assert len(poses) == 11
        inv = p.evaluate('test.invariants()')
        rays = p.evaluate('test.rays()')
        print('old triangles and instances', p.evaluate('test.leftovers(false)'))
        # Compare the same startup instant on both pages. Later asynchronous
        # model swaps can remove initial meshes even with animation paused.
        visibility = p.evaluate('Array.from(initialVisibility, ([o,[vis,mask]])=>[o.id,vis,mask])')
        frames = {k: capture(p, pose, k) for k, pose in poses.items()}
        stability(p)
        return poses, frames, inv, rays, visibility


def compare_rays(before, after):
    for mask, (a, b) in enumerate(zip(before, after)):
        hits = sum(x >= 0 for x in b)
        print('all layers' if mask else 'layer 0', hits, 'hits')
        assert len(a) == len(b) == 2000 and hits >= 50 and max(abs(x-y) for x, y in zip(a, b)) <= .01


def main_render(p):
    assert p.evaluate('''()=>{
        const {renderer:r,scene,camera}=__VH;
        const n=mainCalls;
        r.render(scene,camera);
        return mainCalls-n===1;
    }'''), 'chain'


def paired(p, preset, poses, out):
    desktop = preset == 'DESKTOP_HIGH'
    for k, pose in {**poses, **SHORE}.items():
        frames = [capture(p, pose, k, on, out if on and k in poses else None) for on in (False, True)]
        if k in poses:
            pair = delta(frames[1], frames[0])
            print(preset, k, frames, 'delta', pair, flush=True)
            budget(k, pair, desktop)
        if k in SHORE or k == 'aerial':
            passes = [delta(frames[i], capture(p, pose, k, bool(i), ocean=False)) for i in range(2)]
            print(preset, k, 'reflection', passes, delta(passes[1], passes[0]), flush=True)
            budget('reflection', delta(passes[1], passes[0]), desktop)
    assert len({(out/(k+'.png')).read_bytes() for k in poses}) == len(poses), 'duplicate screenshots'
    for name in ['B3', 'B4', 'B5']:
        diff = p.evaluate(DIFF, poses[name])
        print(name, 'mediump diff', diff)
        assert diff <= .02
    (lit, count), (day, total) = p.evaluate(NIGHT, poses['B5'])
    print('B5 lit', lit, count, day, total)
    assert count and total and .15 <= lit/count <= .7 and day/total <= .05


# A fresh page for mutations. Each edit is undone before testing the next one.
MUTATE = """()=>{
    const {WORLD:w,THREE:T,scene,camera,cityDistrict,physicsWorld}=__VH,c=w.cityV2;
    const rem=scene.getObjectByName('T023-remnants');
    const rejections=[];
    function reject(name,reason,fn){
        try{fn()}catch(e){
            if(!e.message.startsWith(reason))throw e;
            rejections.push(name);return;
        }
        throw Error('survived '+name);
    }
    function edit(o,key,value,name,reason,fn){
        const old=o[key];o[key]=value;
        try{reject(name,reason,fn)}finally{o[key]=old}
    }
    test.types();test.layers();test.roofTest();test.leftovers(true);
    const a=c.parcels.filter(p=>p.t==='A1');
    for(const b of a)b.t='A2';
    reject('missing type','counts',test.types);
    for(const b of a)b.t='A1';
    edit(a[0],'t','A2','one count off','counts',test.types);
    const b=c.parcels.find(p=>cityDistrict(p.x,p.z)!==p.district);
    edit(b,'district',cityDistrict(b.x,b.z),'parcel district','district',test.types);
    edit(w,'cityV2',Promise.resolve(c),'Promise handle','handle',test.types);
    const meshes=[];
    scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
    const board=meshes.find(m=>w.billboardMats.includes(m.material));
    edit(board,'visible',false,'billboard hidden','billboard',()=>test.leftovers(true));
    const proxy=c.group.children.find(o=>o.castShadow);
    edit(proxy.layers,'mask',1,'proxy on main','proxy',test.layers);
    const detail=c.group.children.find(o=>!o.castShadow&&!o.geometry.attributes.kind);
    edit(detail.layers,'mask',1,'detail off layer','detail',test.layers);
    const roof=c.parcels.find(b=>b.noRoof);
    const sign=new T.Mesh(new T.BoxGeometry(1,1,1).translate(roof.x,roof.h+2,roof.z));
    sign.layers.set(__VH.DETAIL_LAYER);c.group.add(sign);
    reject('roof sign','roof',test.roofTest);
    c.group.remove(sign);sign.geometry.dispose();sign.material.dispose();
    const original=rem.children.find(r=>r.visible&&!r.isInstancedMesh&&r.layers.test(camera.layers)
        &&r.userData.t023Remnant.layers.isEnabled(31)).userData.t023Remnant;
    edit(original.layers,'mask',1,'old mesh visible','leftovers',()=>test.leftovers(true));
    const data=test.originals(),position=original.geometry.attributes.position;
    edit(position.array,0,position.array[0]+1,'original edited','original',()=>{
        if(data!==test.originals())throw Error('original');
    });
    const inv=JSON.stringify(test.invariants());
    function same(){if(JSON.stringify(test.invariants())!==inv)throw Error('invariants')}
    const body=physicsWorld.bodies.find(o=>o.type===2);
    edit(body.position,'x',body.position.x+1,'collider changed','invariants',same);
    edit(w.cameraBlockers[0].layers,'mask',0,'blocker changed','invariants',same);
    // Insert one real rejected triangle into its own remnant's index.
    let tested=false;
    for(const r of rem.children){
        if(!r.visible||r.isInstancedMesh||!r.layers.test(camera.layers))continue;
        const g=r.geometry,src=r.userData.t023Remnant.geometry;
        const kept=new Set();
        for(let i=0;i<g.index.count;i+=3)kept.add(g.index.array.slice(i,i+3).join());
        for(let i=0;i<(src.index||src.attributes.position).count;i+=3){
            const tri=src.index?src.index.array.slice(i,i+3):[i,i+1,i+2];
            if(kept.has(tri.join()))continue;
            const before=g.index.array.slice(0,3);
            g.index.array.set(tri);
            try{reject('old remnant triangle','leftovers',()=>test.leftovers(true))}
            finally{g.index.array.set(before)}
            tested=true;break;
        }
        if(tested)break;
    }
    if(!tested)throw Error('no mixed remnant');
    return rejections;
}"""


def mutations(browser):
    from playwright.sync_api import Error
    preset = PRESETS[0]
    broken = replace(HTML, "new URLSearchParams(location.search).get('city') === '1'", 'true')
    try:
        with load(browser, preset, html=broken) as p:
            p.wait_for_function("__VH.WORLD.cityV2State==='ready'")
    except AssertionError as exc:
        assert str(exc) == 'gate', exc
        print('REJECT removed gate')
    else:
        raise AssertionError('gate survived')

    # Re-run real scans with independent faults switched on via the intercepted module.
    js = replace(JS, ' ? MAIN_MARGIN : BASE_MARGIN', ' && !window.narrow ? MAIN_MARGIN : BASE_MARGIN')
    js = replace(js, 'previous.apply(this, arguments);', 'if(!window.unchained)previous.apply(this, arguments);')
    js = replace(js, '(!phSeen && window.__phDone)', '(!window.skipPH && !phSeen && window.__phDone)')
    js = replace(js, 't - hideT >= 2000', '!window.skipPH && t - hideT >= 2000')
    with load(browser, preset, '?city=1', js=js) as p:
        prepare(p)
        p.evaluate('window.skipPH=true')
        poly(p, preset)
        main_render(p)
        def leftovers(name):
            try:
                p.evaluate('test.leftovers(true)')
            except Error as exc:
                assert 'Error: leftovers ' in str(exc), exc
                print('REJECT', name)
            else:
                raise AssertionError('survived '+name)
        leftovers('no PolyHaven re-scan')
        p.evaluate('''()=>{window.skipPH=false;window.narrow=true;
            __VH.WORLD.cityV2.show(false);__VH.WORLD.cityV2.show(true)}''')
        leftovers('main margin 0.3')
        p.evaluate('''()=>{window.narrow=false;
            __VH.WORLD.cityV2.show(false);__VH.WORLD.cityV2.show(true)}''')
        for name in p.evaluate(MUTATE):
            print('REJECT', name)
        p.evaluate('window.unchained=true')
        try:
            main_render(p)
        except AssertionError as exc:
            assert str(exc) == 'chain'
            print('REJECT previous hook omitted')
        else:
            raise AssertionError('hook survived')
        try:
            budget('A1', p.evaluate('()=>[61,0]'), True)
        except AssertionError as exc:
            assert exc.args[0][0] == 'budget'
            print('REJECT draw-call budget')
        else:
            raise AssertionError('budget survived')


def site_check(p):
    assert p.evaluate("""()=>{
        const {WORLD:w,scene}=__VH,s=w.showcaseSiteA,c=w.cityV2;
        if(s.v2State!=='ready'||s.v2.group.parent!==scene||!s.v2.group.visible)return false;
        for(const f of [s.footprints.buildingA,s.footprints.buildingB]){
            if(c.parcels.some(b=>b.x+b.w/2>=f.minX&&b.x-b.w/2<=f.maxX&&
                b.z+b.d/2>=f.minZ&&b.z-b.d/2<=f.maxZ))return false;
        }
        const state=()=>{
            const list=[];
            for(const g of [s.group,s.v2.group])g.traverse(o=>list.push([o.id,o.layers.mask,o.visible]));
            return JSON.stringify(list);
        };
        const first=state();
        c.show(false);const before=state();c.show(true);
        return first===before&&state()===before;
    }"""), 'Site A'
    main_render(p)


def timing(label, value, limit):
    print(label, f'{value:.2f} ms / {limit} ms', 'CI' if os.getenv('GITHUB_ACTIONS') else 'local advisory')
    if os.getenv('GITHUB_ACTIONS') == 'true':
        assert value <= limit, (label, value, limit)


def suite(browser, preset, out):
    desktop = preset == 'DESKTOP_HIGH'
    out.mkdir(parents=True, exist_ok=True)
    print('Starting', preset, flush=True)
    samples = []
    assignments = None
    for i in range(3):
        with load(browser, preset, '?city=1', fixture=i == 1) as p:
            prepare(p)
            samples.append(p.evaluate('window.ms'))
            assert p.evaluate('oldData===afterData'), 'original mesh edited'
            assert p.evaluate('JSON.stringify(oldPhysics)===JSON.stringify(afterPhysics)'), 'physics edited'
            current = p.evaluate('test.types()')
            if assignments is not None:
                assert assignments == current, 'repeatability'
            assignments = current
            if i == 0:
                print('§8.2 counts', [sum(t == k for t, _ in current) for k in sorted(set(t for t,_ in current))])
                print('§8.4 at install', p.evaluate('test.leftovers(true)'))
                print('§8.8 instances', p.evaluate('test.ground()'))
                p.evaluate('test.roofTest()')
                print('§8.10 fp16 combinations', p.evaluate(PRECISION))
            elif i == 1:
                stability(p)
                assert p.evaluate('JSON.parse(localStorage.vh_save).cash') == FIXTURE['cash']
            else:
                poly(p, preset)
                main_render(p)
                print('§8.4 first render', p.evaluate('test.leftovers(true)'))
                print('§8.4 manual scan', p.evaluate('(__VH.WORLD.cityV2.hideOld(),test.leftovers(true))'))
                metrics = p.evaluate('test.walk()')
                print('§6.3', preset, 'install', samples, 'walk', metrics, flush=True)
                timing('median install', statistics.median(samples), 400 if desktop else 250)
                timing('LOD max', metrics['max'], 25)
                timing('LOD p95', metrics['p95'], 4)
                assert metrics['buffers'] <= (24 if desktop else 12)
                assert metrics['textures'] <= (22 if desktop else 6)
                inv = p.evaluate('test.invariants()')
                rays = p.evaluate('test.rays()')
                p.wait_for_timeout(10000)
                main_render(p)
                print('§8.4 after 10s', p.evaluate('test.leftovers(true)'))
                stability(p)
    poses, frames, base_inv, base_rays, visual = baseline(browser, preset, STRIPPED)
    (out/'poses.json').write_text(json.dumps(poses, indent=2))
    assert base_inv == inv, ('§8.3', base_inv, inv)
    compare_rays(base_rays, rays)
    off = baseline(browser, preset, HTML, poses)
    assert off[1] == frames, ('§8.1 frames', frames, off[1])
    assert off[2] == base_inv, ('§8.1 invariants', base_inv, off[2])
    assert off[3] == base_rays, '§8.1 rays'
    assert off[4] == visual, '§8.1 initial visibility'
    print('§8.1 gate off', frames)
    with load(browser, preset, '?city=1') as p:
        prepare(p)
        poly(p, preset)
        assert p.evaluate('test.invariants()') == base_inv
        paired(p, preset, poses, out)
    with load(browser, preset, '?house=1&city=1') as p:
        site_check(p)
        print('§8.9 Site A PASS')
    refused = replace(JS, 'const cap = renderer.capabilities;',
                      "const cap = renderer.capabilities; cap.precision = 'mediump';")
    fault = replace(JS, 'scene.onBeforeRender = beforeRender;',
                    "scene.onBeforeRender = beforeRender; throw Error('after attach');")
    for label, js, status in [('precision', refused, 'refused'), ('import', None, 'failed'), ('install', fault, 'failed')]:
        with load(browser, preset, '?city=1', js=js, expected=status) as p:
            prepare(p)
            poly(p, preset)
            assert p.evaluate('''__VH.scene.onBeforeRender===originalHook&&!__VH.WORLD.cityV2&&
                !__VH.scene.getObjectByName("T023-remnants")&&!__VH.scene.getObjectByName("T023-city")''')
            assert p.evaluate('window.restored'), label
            assert p.evaluate('test.invariants()') == base_inv
            for k in ('B5','aerial'):
                frame = capture(p, poses[k], k)
                assert frame == frames[k], (label, k, frame, frames[k])
            print('§8.10/11', label, status)
    print('PASS', preset, flush=True)


class Log:
    def __init__(self, file):
        self.file = file

    def write(self, value):
        self.file.write(value)
        sys.__stdout__.write(value)
        self.flush()

    def flush(self):
        self.file.flush()
        sys.__stdout__.flush()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', required=True)
    parser.add_argument('--artifacts', type=Path, default=Path('/tmp/t023'))
    args = parser.parse_args()
    out = args.artifacts.resolve()
    assert not out.is_relative_to(ROOT), 'artifacts must be outside the checkout'
    out.mkdir(parents=True, exist_ok=True)
    sys.stdout = Log((out/'report.txt').open('w'))
    assert STRIPPED.encode() == subprocess.check_output(['git', 'show', args.base+':index.html'])
    assert HTML.index(START) == HTML.index('// === T022-SITE-A-V2 END ===\n')+len('// === T022-SITE-A-V2 END ===\n')
    assert grid(JS, 'BLOCK_X') == X and grid(JS, 'BLOCK_Z') == Z
    for path in Path('js/city').glob('*.js'):
        subprocess.run(['node', '--check', str(path)], check=True)
    with sync_playwright() as pw:
        flags = ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
        if os.environ.get('EGL_PLATFORM') == 'surfaceless':
            flags.extend(['--use-gl=angle', '--use-angle=gles-egl', '--ignore-gpu-blocklist'])
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags)
        print('Chromium', browser.version, args.base, flags)
        for preset in PRESETS:
            suite(browser, preset, out/preset)
        mutations(browser)
        browser.close()
    print('RESULT: PASS (headless)')


if __name__ == '__main__':
    main()
