"""City v3. Reuse the T-023 oracles, fixture server, and paired capture protocol."""
import argparse
import base64
import json
import os
import shutil
import statistics
import subprocess
import sys
from pathlib import Path

import t023_city_check as base
from t023_city_check import (
    ROOT, HTML, JS, STRIPPED, SHORE, FIXTURE, PRECISION, PRESETS,
    replace, load, prepare, baseline, capture, delta, timing, main_render, site_check,
    stability, poly, compare_rays
)


def budget(key, pair, desktop):
    limits = ((0, 40000 if desktop else 30000) if key in SHORE or key == 'reflection' else
              (6 if desktop else 4, 0) if key == 'aerial' else
              (60, 600000) if desktop else (30, 150000))
    assert all(x <= y for x, y in zip(pair, limits, strict=True)), ('budget', key, pair, limits)


# Exercise actual generator output before merging, without exposing a production debug API.
def instrument(js):
    js = base.replace(js, 'K = newKit();', 'K = newKit(); K.blocks=[];')
    js = base.replace(js, "if (K.mode === 'boxes') K.sink",
                      "if(K.mode!=='geo') K.blocks.push([x,y,z,sx,sy,sz,ry]); if (K.mode === 'boxes') K.sink")
    js = base.replace(js, 'g.rotateY(e.ry); g.translate(x, y, z);',
                      'K.blocks.push([x,y,z,w,h,0,e.ry]); g.rotateY(e.ry); g.translate(x, y, z);')
    return base.replace(js, 'finishKit();', '''finishKit();
        if(mode!=='geo'){
            window.templates ||= new Map();
            const key=[t,w,d,h,s,variant,parcel?.landmark].join('/');
            templates.set(key,{key,t,w,d,h,mark:parcel?.landmark,glass:K.glass,blocks:K.blocks});
        }''')


DEFECTS = r"""()=>{
 const {WORLD:{cityV2:C},THREE:T,DETAIL_LAYER}=__VH;
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 const rejected=[];
 function reject(label,fn){
    try{fn()}catch(e){if(!e.message.startsWith(label))throw e; rejected.push(label);return}
    throw Error('survived '+label)
 }
 function inspect({key,t,w,h,d,glass,blocks}){
    const deck=glass.find(q=>q.flat);
    check(deck && Math.abs(deck.y0-h)<.05 && deck.w===w && deck.h===d,'deck '+key);
    for(let side=0;side<4;side++){
        let y=0;
        const alongX=side%2===0, sign=side<2?1:-1;
        for(const q of glass.filter(q=>!q.flat&&q.kind<5&&(4+Math.round(q.ry*2/Math.PI))%4===side)){
            check(Math.abs(q.w-(alongX?w:d))<=.01&&Math.abs(alongX?q.x:q.z)<.01&&
              Math.abs((alongX?q.z:q.x)-sign*(alongX?d:w)/2)<.01,'corner '+key);
            check(Math.abs(q.y0-y)<=.01&&q.h>0,'vertical '+key);
            y+=q.h;
        }
        check(Math.abs(y-h)<=.01,'vertical '+key);
    }
    const shell=[[-w/2,0,-d/2],[w/2,h,d/2]];
    const boxes=blocks.map(([x,y,z,a,b,c,r])=>{
        if(Math.abs(Math.sin(r))>.5)[a,c]=[c,a];
        return [[x-a/2,y-b/2,z-c/2],[x+a/2,y+b/2,z+c/2]];
    });
    const axes=[0,1,2], extent=(a,b,k)=>Math.min(a[1][k],b[1][k])-Math.max(a[0][k],b[0][k]);
    const attached=[shell], rest=new Set(boxes);
    for(const a of attached)for(const b of rest)if(axes.every(k=>extent(a,b,k)>=-.020001)){
        rest.delete(b);attached.push(b);
    }
    check(!rest.size,'floating '+key);
    const planes=[[],[],[],[],[],[]];
    for(const a of boxes){
        check(axes.some(k=>extent(a,shell,k)<=1e-6),'interior '+key);
        const out=Math.max(a[1][0]-w/2,-a[0][0]-w/2,a[1][2]-d/2,-a[0][2]-d/2);
        const limit=t==='A2'&&a[0][1]>=4.4?3.2:['B4','B5'].includes(t)&&a[1][1]<1?2:1.3;
        check(out<=limit+.00001&&Math.max(out,a[1][1]-h)>=.039999,'envelope '+key);
        for(const k of axes)for(let side=0;side<2;side++){
            const list=planes[2*k+side];
            for(const b of list){
                if(Math.abs(a[side][k]-b[side][k])>=.029999)continue;
                const area=Math.max(0,extent(a,b,(k+1)%3))*Math.max(0,extent(a,b,(k+2)%3));
                check(area<=.010001,'coplanar '+key);
            }
            list.push(a);
        }
    }
 }
 for(const t of templates.values())inspect(t);
 const shop=[...templates.values()].find(t=>t.t==='B1');
 function mutate(label,change){
    const kit=structuredClone(shop);change(kit);reject(label,()=>inspect(kit))
 }
 mutate('corner',k=>k.glass[0].w-=.2);
 mutate('vertical',k=>k.glass[0].y0+=.2);
 mutate('deck',k=>k.glass.find(q=>q.flat).y0--);
 mutate('floating',k=>k.blocks.find(a=>a[5]===.84)[2]+=2);
 mutate('coplanar',k=>k.blocks.push(k.blocks[0]));
 const core=C.group.getObjectByName('T024-core');
 check(core.layers.mask===1<<DETAIL_LAYER&&!core.material.transparent,'core layer');
 function parking(b){
    const a=b.core;
    check(a&&a.min.y===0&&a.max.y===(b.t==='B3'?b.h:13)&&
        a.min.x>=b.x-b.w/2+.3&&a.max.x<=b.x+b.w/2-.3&&
        a.min.z>=b.z-b.d/2+.3&&a.max.z<=b.z+b.d/2-.3,'core '+b.t);
 }
 const decks=C.parcels.filter(b=>['A4','B3'].includes(b.t));
 decks.forEach(parking);
 const camera=__VH.camera,matrix=new T.Matrix4(),save=camera.position.clone();
 for(const b of decks){
    camera.position.set(b.x,1.7,b.z);C.updateLod(true);
    const live=C.parcels.filter(p=>p.near);
    check(live.length<=(C.lite?8:16)&&live.every(p=>p.distance<=(C.lite?40:60)**2),'near cap');
    const active=decks.filter(p=>p.near);
    check(b.near&&core.visible&&core.count===active.length,'core instances');
    for(const [i,p] of active.entries()){
        core.getMatrixAt(i,matrix);
        const shape=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5)).applyMatrix4(matrix);
        check(shape.min.distanceTo(p.core.min)<.001&&shape.max.distanceTo(p.core.max)<.001,'core dimensions');
    }
 }
 camera.position.copy(save);C.updateLod(true);
 reject('core',()=>parking({...decks[0],core:null}));
 return [templates.size,decks.length,rejected];
}"""

RAYS = r"""poses=>{
 const {WORLD:{cityV2:C},THREE:T}=__VH;
 const boxes=[], a=C.group.children.filter(o=>o.geometry.attributes.kind);
 for(const infill of [false,true]){
    const attr=a[+infill].geometry.attributes;
    let i=0;
    // Read walls from the merged mesh, in the order they were written.
    const parcels=C.parcels.filter(b=>b.infill===infill);
    for(;i<attr.position.count;){
        const faces=[];
        while(attr.normal.getY(i)===0){
            const origin=new T.Vector3().fromBufferAttribute(attr.position,i+1);
            const normal=new T.Vector3().fromBufferAttribute(attr.normal,i);
            const tangent=new T.Vector3(normal.z,0,-normal.x);
            const width=attr.size.getX(i),height=attr.size.getY(i);
            faces.push({origin,normal,tangent,width,height,depth:attr.roomDepth.getX(i),
                nx:Math.max(1,Math.round(width/attr.cell.getX(i))),
                ny:Math.max(1,Math.round(height/attr.cell.getY(i))),kind:attr.kind.getX(i)});
            i+=6;
        }
        const center=new T.Vector3().fromBufferAttribute(attr.position,i).lerp(new T.Vector3().fromBufferAttribute(attr.position,i+4),.5);
        const b=parcels.find(b=>Math.hypot(b.x-center.x,b.z-center.z)<.01);
        const bounds=new T.Box3(new T.Vector3(b.x-b.w/2,0,b.z-b.d/2),new T.Vector3(b.x+b.w/2,b.h,b.z+b.d/2));
        boxes.push({b,bounds,faces});
        i+=6;
        while(i<attr.position.count && attr.kind.getX(i)>=5){
            if(attr.kind.getX(i)!==4+b.landmark)throw Error('crown kind');
            i+=24;
            if(attr.normal.getY(i)!==1)throw Error('open crown');
            i+=6;
        }
    }
 }
 function validate({b,faces}){
    for(const f of faces)if(!(f.depth>0&&f.depth<=(Math.abs(f.normal.x)>.5?b.w:b.d)-.5+1e-5))throw Error('room');
 }
 boxes.forEach(validate);
 let rejected=false;
 try{validate({...boxes[0],faces:[{...boxes[0].faces[0],depth:1e4}]})}catch(e){rejected=e.message==='room'}
 if(!rejected)throw Error('unclamped room survived');
 let seed=77,hits=0,coreHits=0;
 const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
 for(const [key,pose] of Object.entries(poses)){
    if(key==='aerial')continue;
    const camera=new T.PerspectiveCamera(62,4/3,.5,2600);
    camera.position.set(...pose.p);camera.lookAt(...pose.l);camera.updateMatrixWorld();
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const visible=boxes.filter(o=>frustum.intersectsBox(o.bounds));
    for(let i=0;i<500;){
        const {b,bounds,faces}=visible[Math.floor(rand()*visible.length)];
        const target=new T.Vector3(b.x+(rand()-.5)*b.w,.5+rand()*(b.h-1),b.z+(rand()-.5)*b.d);
        if(!frustum.containsPoint(target))continue;
        i++;
        const dir=target.clone().sub(camera.position).normalize();
        const ray=new T.Ray(camera.position,dir);
        const entry=ray.intersectBox(bounds,new T.Vector3());
        const exit=new T.Ray(target,dir).intersectBox(bounds,new T.Vector3());
        const f=faces.find(f=>f.normal.dot(dir)<0&&Math.abs(f.normal.dot(entry.clone().sub(f.origin)))<.0001&&
            entry.y>=f.origin.y-.0001&&entry.y<=f.origin.y+f.height+.0001);
        if(!f)throw Error('missing wall '+key);
        if(f.kind===4&&ray.intersectsBox(b.core)){coreHits++;continue}
        const cellW=f.width/f.nx, cellH=f.height/f.ny;
        const u=entry.clone().sub(f.origin).dot(f.tangent),v=entry.y-f.origin.y;
        const edge=(x,size,d)=>Math.abs(d)<1e-10?Infinity:((Math.floor(x/size)+(d>0?1:0))*size-x)/d;
        // Closed side, floor, ceiling or opaque back, whichever is nearest.
        const end=Math.min(edge(u,cellW,dir.dot(f.tangent)),edge(v,cellH,dir.y),-f.depth/dir.dot(f.normal));
        if(!(end>=0&&end<=entry.distanceTo(exit)+.0001))throw Error('escape '+key);
        hits++;
    }
 }
 if(!coreHits)throw Error('no parking core hits');
 return {hits,coreHits};
}"""

PIXELS = r"""()=>{
 const V=__VH,{WORLD:{cityV2:C},THREE:T,camera,renderer:r,STATE}=V;
 STATE.timeOfDay=23;V.applySkyParams(V.skyAtHour(23),true);STATE.night=1;
 V.gradePass.uniforms.uGrain.value=0;V.bloomPass.enabled=false;
 const target=new T.WebGLRenderTarget(256,256), buf=new Uint8Array(256*256*4);
 // Render against an unambiguous sky sentinel, without unrelated occluders.
 const scene=new T.Scene();
 scene.background=new T.Color(0xff00ff);
 const view=new T.PerspectiveCamera(20,1,.05,10);
 view.layers.mask=camera.layers.mask;
 const m=C.group.children.find(o=>o.geometry.attributes.kind);
 const copy=new T.Mesh(m.geometry,m.material);
 scene.add(copy);
 const a=m.geometry.attributes;
 let shots=0;
 for(let i=0;i<a.position.count&&shots<3;i+=6){
    if(a.kind.getX(i)!==2)continue;
    const center=new T.Vector3().fromBufferAttribute(a.position,i).lerp(new T.Vector3().fromBufferAttribute(a.position,i+4),.5);
    const n=new T.Vector3().fromBufferAttribute(a.normal,i);
    view.position.copy(center).addScaledVector(n,8);view.lookAt(center);
    scene.onBeforeRender=()=>V.scene.onBeforeRender(r,V.scene,camera);
    r.setRenderTarget(target);r.render(scene,view);r.setRenderTarget(null);
    r.readRenderTargetPixels(target,0,0,256,256,buf);
    for(let j=0;j<buf.length;j+=4)
        if(buf[j]===255&&buf[j+1]===0&&buf[j+2]===255)throw Error('sky in shop');
    shots++;
 }
 target.dispose();
 return shots;
}"""



VARIANTS = r"""()=>{
 const C=__VH.WORLD.cityV2;
 const required={
    A1:'mullion|spandrel|canopy|door|crown|plant screen',
    A2:'balcony|rail|canopy|pool|lounger|fin|name',
    A3:'eyebrow|fin|stepped crown|balcony|neon',
    A4:'beam|column|core|ribbon frame|canopy|sign frame',
    A5:'shop frame|balcony|rail|cornice|pilaster|shutter',
    B1:'shop frame|awning|sign|AC|side door',
    B2:'canopy|ribbon frame|fin|plant',
    B3:'beam|column|core|ramp|stair tower|P sign',
    B4:'eyebrow|fin|name|steps|frame',
    B5:'fire escape|tank|sill|lintel|frame'
 };
 const ps=C.parcels;
 function variants(ps){
    const result={};
    for(const t in required){
        const list=ps.filter(b=>b.t===t&&!b.landmark);
        const count=new Set(list.map(b=>b.variant)).size;
        if(count<(C.lite?Math.min(list.length,4):4))throw Error('variant '+t);
        result[t]=count;
    }
    return result;
 }
 function neighbours(ps){
    let pairs=0,same=0;
    for(let i=0;i<ps.length;i++)for(let j=0;j<i;j++){
        const a=ps[i],b=ps[j];
        if(a.ry!==b.ry||Math.hypot(a.x-b.x,a.z-b.z)>40)continue;
        pairs++;
        if(a.t===b.t&&a.variant===b.variant&&a.palette===b.palette)same++;
    }
    if(!pairs||same/pairs>.03)throw Error('neighbours');
    return [same,pairs];
 }
 for(const b of ps)for(const tag of required[b.t].split('|'))
    if(!b.elements.has(tag))throw Error('missing '+b.t+' '+tag);
 let rejected=0;
 try{variants(ps.map(b=>({...b,variant:0})))}catch(e){if(!e.message.startsWith('variant'))throw e;rejected++}
 try{neighbours(ps.map(b=>({...b,t:'B2',variant:0,palette:0})))}catch(e){if(e.message!=='neighbours')throw e;rejected++}
 if(rejected!==2)throw Error('variant mutations');
 return [variants(ps),neighbours(ps)];
}"""



IDENTITY = r"""()=>{
 const C=__VH.WORLD.cityV2;
 const all=C.parcels;
 function verify(list){
    if(list.filter(b=>b.landmark).length!==8)throw Error('landmark count');
    if(list.some(b=>b.noRoof&&b.landmark))throw Error('billboard');
    const out={};
    for(const [i,d] of ['CBD','HOTEL','OLD','MID'].entries()){
        const ps=list.filter(b=>b.district===d);
        const cx=ps.reduce((n,b)=>n+b.x,0)/ps.length,cz=ps.reduce((n,b)=>n+b.z,0)/ps.length;
        const main=ps.filter(b=>!b.infill&&!b.noRoof);
        const tallest=[...main].sort((a,b)=>b.h-a.h);
        const dist=b=>Math.hypot(b.x-cx,b.z-cz);
        const nearest=main.sort((a,b)=>dist(a)-dist(b))[0];
        for(const [j,b] of [tallest[0],nearest===tallest[0]?tallest[1]:nearest].entries()){
            if(b.landmark!==2*i+j+1)throw Error('landmark selection '+d);
            const length=Math.max(b.w,b.d)+18;
            const pos=[b.x+Math.sin(b.ry)*length,1.7,b.z+Math.cos(b.ry)*length];
            out[d+j]={p:pos,l:[b.x,Math.min(b.h*.56,length*.6),b.z],parcel:[b.x,b.z]};
        }
    }
    return out;
 }
 const out=verify(all);
 const clone=all.map(b=>({...b}));
 const mark=clone.find(b=>b.landmark);
 mark.noRoof=true;
 let rejected=0;
 try{verify(clone)}catch(e){if(e.message!=='billboard')throw e;rejected++}
 delete mark.landmark;
 try{verify(clone)}catch(e){if(e.message!=='landmark count')throw e;rejected++}
 if(rejected!==2)throw Error('landmark mutations');
 const fronts=new Map();
 for(const b of all){
    if(!(b.top>0)||b.noRoof&&b.top>1.2)throw Error('height');
    if(!fronts.has(b.street))fronts.set(b.street,[]);
    fronts.get(b.street).push(b);
 }
 let sets=0;
 for(const row of fronts.values()){
    row.sort((a,b)=>a.along-b.along);
    for(let i=4;i<row.length;i++){
        const h=row.slice(i-4,i+1).map(b=>b.top);
        if(Math.max(...h)-Math.min(...h)<=1)throw Error('skyline');
        sets++;
    }
 }
 if(!sets)throw Error('empty skyline');
 return [out,sets];
}"""

# Render the actual facade emission at night on a small target. Use normal
# views of each selected wall to sample cell centres without occluders.
NIGHT = r"""poses=>{
 const V=__VH,{WORLD:{cityV2:C},renderer:r,THREE:T,STATE}=V;
 const meshes=C.group.children.filter(m=>m.geometry.attributes.kind);
 const mat=meshes[0].material,compile=mat.onBeforeCompile,cache=mat.customProgramCacheKey;
 const target=new T.WebGLRenderTarget(256,256),pixels=new Uint8Array(256*256*4);
 STATE.night=1; V.scene.onBeforeRender(r,V.scene,V.camera);
 mat.onBeforeCompile=sh=>{
    compile(sh);
    sh.fragmentShader=sh.fragmentShader.replace(/}\s*$/,'gl_FragColor=vec4(gGlow.r,0.,gGlass,1.); }');
 };
 mat.customProgramCacheKey=()=> 't024-emission';mat.needsUpdate=true;
 const scene=new T.Scene(),out={};
 for(const [key,pose] of Object.entries(poses)){
    if(!pose.parcel)continue;
    const b=C.parcels.find(b=>b.x===pose.parcel[0]&&b.z===pose.parcel[1]);
    if(!b.landmark&&!['HOTEL','CBD'].includes(b.district))continue;
    const source=meshes[+b.infill],a=source.geometry.attributes;
    const g=new T.BufferGeometry();
    for(const [k,v] of Object.entries(a))g.setAttribute(k,v);
    const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;scene.add(mesh);
    let cells=0,lit=0,crown=0,best=-Infinity,wall;
    const view=new T.Vector3(...pose.p).sub(new T.Vector3(b.x,0,b.z)).normalize();
    const point=i=>new T.Vector3().fromBufferAttribute(a.position,i);
    function render(i){
        const w=a.size.getX(i),h=a.size.getY(i),center=point(i).lerp(point(i+4),.5);
        const camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,30);
        camera.position.copy(center).addScaledVector(new T.Vector3().fromBufferAttribute(a.normal,i),12);
        camera.lookAt(center);
        g.setDrawRange(i,6);
        r.setRenderTarget(target);r.render(scene,camera);r.setRenderTarget(null);
        r.readRenderTargetPixels(target,0,0,256,256,pixels);
    }
    for(let i=0;i<a.position.count;i+=6){
        if(a.normal.getY(i))continue;
        const p=point(i).lerp(point(i+4),.5);
        if(Math.abs(p.x-b.x)>b.w/2+.01||Math.abs(p.z-b.z)>b.d/2+.01)continue;
        const kind=a.kind.getX(i);
        if(kind>=5&&kind===4+b.landmark&&!crown){
            render(i); crown=pixels[4*(128*256+128)];
        }
        if(kind!==0&&kind!==1&&kind!==3)continue;
        const score=view.dot(new T.Vector3().fromBufferAttribute(a.normal,i))+.00001*p.y;
        if(score>best){best=score;wall=i}
    }
    if(wall===undefined){
        // Parking-only parcels have lit cells too.
        for(let i=0;i<a.position.count;i+=6)if(a.kind.getX(i)===4){
            const p=point(i).lerp(point(i+4),.5);
            if(Math.abs(p.x-b.x)<=b.w/2+.01&&Math.abs(p.z-b.z)<=b.d/2+.01){wall=i;break}
        }
    }
    render(wall);
    const nx=Math.max(1,Math.round(a.size.getX(wall)/a.cell.getX(wall)));
    const ny=Math.max(1,Math.round(a.size.getY(wall)/a.cell.getY(wall)));
    for(let x=0;x<nx;x++)for(let y=0;y<ny;y++){
        const j=4*(Math.floor((x+.5)*256/nx)+256*Math.floor((y+.52)*256/ny));
        if(pixels[j+2]===255){cells++;if(pixels[j]>=80)lit++}
    }
    if(b.landmark&&crown<80)throw Error('unlit crown '+key+' '+crown);
    if(['CBD','HOTEL'].includes(b.district)&&(!cells||4*lit<cells))throw Error('dark street '+key+' '+lit+'/'+cells);
    out[key]=[lit,cells,crown];
    scene.remove(mesh);
 }
 mat.onBeforeCompile=compile;mat.customProgramCacheKey=cache;mat.needsUpdate=true;target.dispose();
 return out;
}"""



STREET = r"""()=>{
 const {THREE:T,scene,WORLD:W,ROAD_NET:N,DETAIL_LAYER,physicsWorld}=__VH,C=W.cityV2;
 const m=C.group.getObjectByName('T024-paint'),junctions=m.userData.junctions;
 const pos=m.geometry.attributes.position, roads=[];
 scene.traverse(o=>{if(o.isMesh&&W.roadMaterials.includes(o.material))roads.push(o)});
 const check=(ok,reason)=>{if(!ok)throw Error(reason)};
 const ray=new T.Raycaster();ray.layers.enableAll();ray.ray.direction.set(0,-1,0);
 function height(x,z){
    ray.ray.origin.set(x,1,z);
    return ray.intersectObjects(roads,false).find(h=>h.point.y<1)?.point.y;
 }
 const expected=[];
 for(const x of [-240,-120,0,110])for(const z of N.crossZ){
    if(x===-120&&Math.abs(z)<150||N.roundabouts.some(r=>Math.hypot(x-r.x,z-r.z)<40))continue;
    if(z===-360&&[-120,0].includes(x))continue;
    const approaches=[];
    for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
        const half=dx?N.crossHalf:N.avenueHalf;
        const probe=(u,v)=>height(x+dx*v+dz*u,z+dz*v-dx*u);
        function valid(u,v,w,h){
            const y=probe(u,v);
            if(y===undefined)return false;
            for(const a of w)for(const b of [-h,h]){
                if(probe(u+a,v+b)===undefined)return false;
            }
            return true;
        }
        const stripes=[];
        for(let i=0;i<8;i++)stripes.push(2.6*(i-3.5)-.8,2.6*(i-3.5)+.8);
        if(valid(0,14,stripes,1.4)&&valid(half/2,17,[-half/2+.5,half/2-.5],.22))
            approaches.push([dx,dz]);
    }
    expected.push({x,z,approaches});
 }
 check(JSON.stringify(expected)===JSON.stringify(junctions),'approaches '+JSON.stringify(expected.filter((a,i)=>JSON.stringify(a)!==JSON.stringify(junctions[i])).slice(0,3)));
 const n=expected.reduce((s,b)=>s+b.approaches.length,0);
 check(m.parent===C.group&&m.layers.mask===1<<DETAIL_LAYER&&!m.castShadow&&m.material.polygonOffset&&!W.cameraBlockers.includes(m),'street mesh');
 check(pos.count===48*expected.length+54*n,'street vertex count');
 function vertex(i){
    const dy=pos.getY(i)-height(pos.getX(i),pos.getZ(i));
    check(dy>=0&&dy<=.03,'height '+[i,pos.getX(i),pos.getZ(i),dy]);
 }
 for(let i=0;i<pos.count;i++)vertex(i);
 C.show(false);check(!m.parent.visible,'street show');C.show(true);
 const material=C.group.children.find(o=>o.geometry.attributes.kind).material;
 const shader={vertexShader:'',fragmentShader:'#include <common>\n#include <color_fragment>',uniforms:{}};
 material.onBeforeCompile(shader);
 const source=shader.fragmentShader;
 const opaque=s=>check(!/\bdiscard\b/.test(s),'discard');
 opaque(source);
 const count=physicsWorld.bodies.length;
 const noCollider=()=>check(physicsWorld.bodies.length===count&&!physicsWorld.bodies.some(o=>o.mesh===m),'street body');
 noCollider();
 const rejected=[];
 function reject(name,fn){
    try{fn()}catch(e){if(!e.message.startsWith(name))throw e;rejected.push(name);return}
    throw Error('survived '+name)
 }
 reject('discard',()=>opaque(source+'\ndiscard;'));
 const y=pos.getY(0);pos.setY(0,y+2);reject('height',()=>vertex(0));pos.setY(0,y);
 const x=pos.getX(48);pos.setX(48,5000);reject('height',()=>vertex(48));pos.setX(48,x);
 physicsWorld.bodies.push({mesh:m});
 try{reject('street body',noCollider)}finally{physicsWorld.bodies.pop()}
 const views={};
 const candidates=expected.filter(b=>b.approaches.length&&Math.abs(b.z)<700);
 for(let i=0;i<3;i++){
    const {x,z,approaches}=candidates[Math.floor((i+.5)*candidates.length/3)];
    const [dx,dz]=approaches[0];
    views['cross'+i]={p:[x+dx*25,3,z+dz*25],l:[x+dx*12,0,z+dz*12]};
 }
 return [expected.length,n,rejected,views];
}"""


def site_mutation(browser):
    # Inject into the input to the actual production filter. Keep WORLD.roofs intact.
    synthetic = """[...WORLD.roofs,{x:(sites[0].minX+sites[0].maxX)/2,
        z:(sites[0].minZ+sites[0].maxZ)/2,w:8,d:8,h:14}].filter(outsideSite)"""
    js = replace(JS, 'WORLD.roofs.filter(outsideSite)', synthetic)
    for broken in (False,True):
        source = replace(js,'.filter(outsideSite)', '.filter(()=>true)') if broken else js
        with load(browser, 'DESKTOP_HIGH','?house=1&city=1',js=source) as p:
            try:
                site_check(p)
            except AssertionError as error:
                assert broken and str(error)=='Site A'
                print('REJECT synthetic Site A overlap')
            else:
                assert not broken, 'Site A mutation survived'


# Keep both day frames during the budget captures. Additional views are along
# the nearest-road normal on a different variant of the same type.
SHEET = r"""async poses=>{
 const {WORLD:{cityV2:C},STATE,renderer,composer}=__VH;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const rows=[];
 for(const [key,pose] of Object.entries(poses)){
    if(!/^[AB][1-5]$/.test(key))continue;
    const b=C.parcels.find(b=>b.x===pose.parcel[0]&&b.z===pose.parcel[1]);
    const other=C.parcels.filter(p=>p.t===key&&!p.landmark&&p.variant!==b.variant)
        .sort((a,b)=>Math.abs(a.h-24)-Math.abs(b.h-24))[0];
    const len=(Math.abs(Math.sin(other.ry))>.5?other.w:other.d)/2+(other.infill?14:24);
    rows.push([key+' · v'+b.variant,key,pose],[key+' · v'+other.variant,null,
        {p:[other.x+len*Math.sin(other.ry),1.7,other.z+len*Math.cos(other.ry)],l:[other.x,other.h*.39,other.z]}]);
 }
 for(const [key,pose] of Object.entries(poses))if(!/^[AB][1-5]$/.test(key))rows.push([key,key,pose]);
 if(rows.length!==32)throw Error('sheet rows');
 canvas.width=1440;canvas.height=64+rows.length*250;
 ctx.fillStyle='#101923';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.font='bold 18px sans-serif';ctx.fillStyle='#82ddd3';
 ['Day  /  off','Day  /  on','Night  /  off','Night  /  on'].forEach((s,i)=>ctx.fillText(s,126+i*328,40));
 renderer.setSize(512,384);composer.setSize(512,384);
 for(const [i,[label,key,pose]] of rows.entries()){
    const y=60+i*250;
    ctx.fillText(label,10,y+124);
    for(let j=0;j<4;j++){
        const shot=key&&j<2?test.days[key][j]:
            test.capture(pose,j<2?16.5:23,Boolean(j%2),true,true,j<2?0:1).image;
        const img=new Image();img.src=shot;await img.decode();
        ctx.drawImage(img,120+j*328,y,320,240);
    }
 }
 return canvas.toDataURL('image/jpeg',.91).split(',')[1];
}"""


def captures(p, preset, views, out):
    p.evaluate("""()=>{
        const cap=test.capture;
        test.days={};
        test.capture=(...args)=>{
            const name=test.labels[JSON.stringify(args[0])];
            const save=name&&args[4]===true&&args[1]>15&&args[1]<17;
            if(save)args[3]=true;
            const shot=cap(...args);
            if(save)(test.days[name]??=[])[+args[2]]=shot.image;
            return shot;
        };
    }""")
    p.evaluate("""poses=>{test.labels=Object.fromEntries(Object.entries(poses).map(([k,v])=>[JSON.stringify(v),k]))}""",views)
    base.paired(p,preset,views,out)
    data=p.evaluate(SHEET,views)
    (out/'contact.jpg').write_bytes(base64.b64decode(data))
    print('§10.10 contact sheet',preset,len(data))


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
                print('§8.10 fp16 combinations', p.evaluate(replace(PRECISION,'kind<10','kind<13')))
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
                timing('median install', statistics.median(samples), 600 if desktop else 400)
                timing('LOD max', metrics['max'], 25)
                timing('LOD p95', metrics['p95'], 4)
                assert metrics['buffers'] <= (40 if desktop else 16)
                assert metrics['textures'] <= (33 if desktop else 11.5)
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
    with load(browser, preset, '?city=1', js=instrument(JS)) as p:
        prepare(p)
        marks, groups = p.evaluate(IDENTITY)
        print('§10.3 tallest eligible and nearest district mean, next tallest on tie', marks, groups)
        intersections, approaches, rejected, crossings = p.evaluate(STREET)
        print('§10.8 intersections / approaches',intersections,approaches,rejected)
        views = {**poses, **marks, **crossings}
        (out/'views.json').write_text(json.dumps(views,indent=2))
        print('§10.3/5',p.evaluate(VARIANTS))
        print('§10.4', p.evaluate(DEFECTS))
        print('§10.4 rays', p.evaluate(RAYS, views))
        assert p.evaluate(PIXELS) == 3
        print('§10.7 lit, total, crown',p.evaluate(NIGHT, views))
    with load(browser, preset, '?city=1') as p:
        prepare(p)
        poly(p, preset)
        assert p.evaluate('test.invariants()') == base_inv
        captures(p, preset, views, out)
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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', required=True)
    parser.add_argument('--artifacts', type=Path, default=Path('/tmp/t024'))
    parser.add_argument('--preset', choices=PRESETS)
    parser.add_argument('--mutations', action='store_true')
    args = parser.parse_args()
    base.MEASURE = replace(base.MEASURE, 'textures.size===3', '''textures.size===(C.lite?2:3)
        && [...textures].filter(t=>t.image.width===2048&&t.image.height===1024).length===(C.lite?1:2)
        && [...textures].some(t=>t.image.width===64&&t.image.height===64)
        && (!C.lite||C.group.children.every(m=>!m.material.emissiveMap))''')
    base.budget = budget
    size = sum(path.stat().st_size for path in Path('js/city').glob('*.js'))

    assert size <= 400*1024
    out = args.artifacts.resolve()
    assert not out.is_relative_to(ROOT), 'artifacts must be outside the checkout'
    out.mkdir(parents=True, exist_ok=True)
    sys.stdout = base.Log((out/'report.txt').open('w'))
    print('JS bytes', size)
    assert not any(token in JS for token in ('https://','http://'))
    assert subprocess.check_output(['git', 'show', args.base+':index.html']) in (HTML.encode(),STRIPPED.encode())
    assert HTML.index(base.START) == HTML.index('// === T022-SITE-A-V2 END ===\n')+len('// === T022-SITE-A-V2 END ===\n')
    assert base.grid(JS, 'BLOCK_X') == base.X and base.grid(JS, 'BLOCK_Z') == base.Z
    for path in Path('js/city').glob('*.js'):
        subprocess.run(['node', '--check', str(path)], check=True)
    with base.sync_playwright() as pw:
        flags = ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
        if os.environ.get('EGL_PLATFORM') == 'surfaceless':
            flags.extend(['--use-gl=angle', '--use-angle=gles-egl', '--ignore-gpu-blocklist'])
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags)
        print('Chromium', browser.version, args.base, flags)
        for preset in ([args.preset] if args.preset else PRESETS):
            suite(browser, preset, out/preset)
        if args.mutations:
            base.mutations(browser)
            site_mutation(browser)
        browser.close()
    print('RESULT: PASS (headless)')


if __name__ == '__main__':
    main()
