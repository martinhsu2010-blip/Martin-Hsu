// Run from the repository root with node --expose-gc tools/world2/river2_check.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { Session } from 'node:inspector/promises';
import * as THREE from '../../libs/three/build/three.module.js';
import * as CANNON from '../../libs/cannon-es/cannon-es.js';
import { bakeTerrain, LAND } from '../../js/world2/terrain.js';
import * as base from '../../js/world2/base.js';
import * as head from '../../js/world2/water.js';
import { installSwim, RULES, wadeFactor, carDamping, engineFactor } from '../../js/world2/swim.js';

const sha = '8a3aba03c1036e3d98c5afd649ee3db9e983fb25';
const source = file => execFileSync('git', ['show', sha + ':js/world2/' + file], {encoding:'utf8'});
const load = js => import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
const old = await load(source('water.js').replaceAll("'./", "'" + new URL('../../js/world2/', import.meta.url)));
const { RS } = await load(source('base.js') + '\nexport {RS};');
const terrain = bakeTerrain(), {heightAt: h} = terrain;
const install = mod => mod.installWater(THREE, new THREE.Scene(), terrain);
const b = install(old), a = install(head), at = a.waterAt;
const near = (v,w,t=1e-4) => assert(Math.abs(v-w)<=t, v+' vs '+w);
async function gate(name, fn) {
    try { console.log('PASS', name, await fn()); }
    catch (err) { process.exitCode=1; console.error('FAIL',name,err.message); }
}
await gate('W3 river 2 allocations', async () => {
    const out={level:.1,depth:.1,flow:[.1,.1],kind:'sea'}, flow=out.flow;
    const ax=new Float64Array(250), az=ax.slice();
    for(let i=0;i<250;i++) {
        const [x,z]=RS[18+i%100];
        ax[i]=x; az[i]=z+(i%3)*10;
    }
    function allocations() {
        for(let i=0;i<10000;i++) {
            const k=i%250;
            const r=at(ax[k],az[k],out);
            if(r && (r!==out || r.flow!==flow)) throw Error("allocation");
        }
    }
    for(let i=0;i<50;i++) allocations();
    const session=new Session(); session.connect();
    await session.post('HeapProfiler.enable');
    await session.post('HeapProfiler.startSampling',{samplingInterval:1024,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
    allocations();
    const {profile}=await session.post('HeapProfiler.stopSampling');
    session.disconnect();
    function bytes(n) {
        return (n.callFrame.url.endsWith('/water.js')?n.selfSize:0)+n.children.reduce((s,c)=>s+bytes(c),0);
    }
    const allocated=bytes(profile.head);
    assert.equal(allocated,0);
    return allocated;
});
await gate('W1', () => {
    let dot=1, err=0;
    for(let i=0;i<=12;i++) assert.equal(at(...RS[i].slice(0,2)),null);
    for(let i=24;i<=118;i++) {
        const [x,z]=RS[i], r=at(x,z);
        assert.equal(r?.kind,'river','centre '+i+' got '+r?.kind);
        assert.equal(r.depth,.5);
        err=Math.max(err,Math.abs(r.level-h(x,z)-.25));
        near(Math.hypot(...r.flow),1,1e-6);
        const dx=RS[i+1][0]-x, dz=RS[i+1][1]-z;
        dot=Math.min(dot,(dx*r.flow[0]+dz*r.flow[1])/Math.hypot(dx,dz));
    }
    assert(dot>=.99 && err<=1e-4);
    assert.deepEqual(base.RIVER2,RS);
    return {wet:95,dry:13,dot,err};
});
await gate('W2', () => {
    for(const [x,z,,w] of RS.slice(30,111)) for(const s of [-1,1]) {
        assert.equal(at(x,z+s*.9*w)?.kind,'river');
        assert.equal(at(x,z+s*1.1*w),null);
    }
    for(const [x,z] of [RS[125],[2090,300]]) assert.equal(at(x,z)?.kind,'sea');
    return '81 stations, both banks, two sea points';
});
const geo=a.meshes.river.geometry, prev=b.meshes.river.geometry;
let seed=123;
const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32;
await gate('W3', () => {
    const kinds=new Set();
    for(let i=0;i<20000;i++) {
        const x=i%10===0?-890+20*rand():-1664+3064*rand();
        const z=i%3===0?head.riverCenter(x)+40*rand()-20:5600*rand()-2800;
        const r=at(x,z);
        kinds.add(r?.kind);
        assert.deepEqual(r,b.waterAt(x,z));
    }
    assert.equal(kinds.size,4);
    for(const [name,attr] of Object.entries(prev.attributes))
        assert.deepEqual(geo.attributes[name].array.slice(0,attr.array.length),attr.array);
    assert.deepEqual(geo.index.array.slice(0,prev.index.count),prev.index.array);
    const fall=a.meshes.fall.geometry, oldFall=b.meshes.fall.geometry;
    for(const [name,attr] of Object.entries(oldFall.attributes))
        assert.deepEqual(fall.attributes[name].array,attr.array);
    assert.deepEqual(fall.index.array,oldFall.index.array);
    return {points:20000,vertices:prev.attributes.position.count};
});
function median(fn) {
    const times=[];
    for(let i=0;i<15;i++) {
        const start=performance.now(); fn(); times.push(performance.now()-start);
    }
    return times.sort((a,b)=>a-b)[7];
}
await gate('W4', () => {
    const p=geo.attributes.position, n=prev.attributes.position.count;
    const extra=(geo.index.count-prev.index.count)/3;
    assert(extra>0 && extra<=400,'extra triangles '+extra);
    assert(geo.index.array.slice(prev.index.count).every(i=>i>=n && i<p.count));
    let end=RS[18][0], k=18, err=0;
    while(end<1981) {
        while(RS[k+1][0]<end) k++;
        const [x,z]=RS[k], [u,v]=RS[k+1];
        if(h(end,z+(v-z)*(end-x)/(u-x))<.05) break;
        end+=.5;
    }
    near(a.river2EndX,end);
    assert.equal(extra,4*Math.ceil((end-RS[18][0])/8));
    a.prime(150,300);
    assert.equal(geo.drawRange.count,prev.index.count);
    assert(geo.boundingSphere.equals(prev.boundingSphere));
    a.prime(...RS[60].slice(0,2));
    assert.equal(geo.drawRange.count,geo.index.count);
    near(geo.attributes.uv.getX(n),geo.attributes.uv.getX(n-1));
    let arc=geo.attributes.uv.getX(n-1);
    const centerH=x=>h(x,head.river2Center(x));
    for(let i=n;i<p.count;i++) {
        const x=p.getX(i), z=p.getZ(i);
        const rowX=Math.min(end,RS[18][0]+8*Math.floor((i-n)/3));
        near(x,rowX);
        near(z,head.river2Center(rowX)+((i-n)%3-1)*head.river2Width(rowX));
        const slope=(centerH(rowX-8)-centerH(rowX+8))/16;
        const t=Math.min(1,Math.max(0,(slope-.02)/.06));
        near(geo.attributes.rapid.getX(i),.65*t*t*(3-2*t));
        if(i>n && (i-n)%3===0) {
            const last=RS[18][0]+8*((i-n)/3-1);
            arc+=Math.hypot(rowX-last,head.river2Center(rowX)-head.river2Center(last));
        }
        near(geo.attributes.uv.getX(i),arc,3e-4);
        err=Math.max(err,Math.abs(p.getY(i)-h(x,z)-.25));
        near(geo.attributes.alpha.getX(i),Math.min(1,(x-RS[18][0])/20,(end-x)/20));
    }
    near(p.getX(p.count-1),end);
    assert(err<=1e-4);
    const ms=[old,head].map(m=>median(()=>install(m)));
    assert(ms[1]<=ms[0]+5);
    return {extra,end,err,ms};
});
await gate('W5', () => {
    const swim=installSwim({THREE,CANNON,scene:new THREE.Scene(),physicsWorld:new CANNON.World(),heightAt:h,waterAt:at});
    function run([x,z],car) {
        const r=at(x,z), dt=1/60;
        assert.equal(r?.kind,'river');
        const body=new CANNON.Body({mass:1});
        body.position.set(x,h(x,z)+(car?RULES.carRest:RULES.stand),z);
        body.velocity.set(0,-1,1);
        if(car) {
            const wheel={engineForce:1};
            swim.stepCar({chassisBody:body,vehicle:{wheelInfos:[wheel]}},dt);
            near(body.velocity.z,Math.exp(-carDamping(.5)*dt));
            near(wheel.engineForce,engineFactor(.5));
            return [body.velocity.z,wheel.engineForce];
        }
        assert(r.depth>=RULES.riverDepth && body.position.y>r.level);
        swim.stepPlayer(body,dt);
        assert(body.velocity.x>0);
        near(body.velocity.x,RULES.riverDrift*r.flow[0]);
        near(body.velocity.z,wadeFactor(.5)+RULES.riverDrift*r.flow[1]);
        return [body.velocity.z-RULES.riverDrift*r.flow[1],body.velocity.x/r.flow[0]];
    }
    return [60,100].map(i=>{
        const values=run(RS[i],i===100), ref=run([-300,410],i===100);
        values.forEach((v,j)=>near(v,ref[j]));
        return values;
    });
});
function inside(x,z) {
    let hit=false;
    for(let i=0,j=LAND.length-1;i<LAND.length;j=i++) {
        const [a,b]=LAND[j], [c,d]=LAND[i];
        if((b>z)!==(d>z) && x-a<(c-a)*(z-b)/(d-b)) hit=!hit;
    }
    return hit;
}
await gate('W6', () => {
    function sea(x,z) {
        const r=at(x,z);
        assert.equal(r?.kind,'sea'); near(r.depth,-h(x,z)); assert.equal(r.level,0);
    }
    sea(2090,300);
    return [3311,6079].map((expected,south)=>{
        let count=0,deep=0;
        for(let x=south?0:1608;x<=(south?1800:2572);x+=4)
            for(let z=south?2000:44;z<=(south?2700:556);z+=4) {
                if(!south && Math.hypot((x-2090)/300,(z-300)/160)>=1.6) continue;
                if(h(x,z)>=0 || !inside(x,z)) continue;
                sea(x,z); count++;
                if(h(x,z)<-.5) deep++;
            }
        near(count,expected,.02*expected); assert(deep>=40);
        return {count,deep};
    });
});
await gate('W7', async () => {
    const xs=new Float64Array(10000), zs=xs.slice();
    for(let i=0;i<xs.length;i++) {
        const [x,z]=RS[18+i%100];
        xs[i]=i%20===0?x:i%5===1?-1080+1000*rand():-1650+4400*rand();
        zs[i]=i%20===0?z:i%5===1?head.riverCenter(xs[i]):5600*rand()-2800;
    }
    const out={level:.1,depth:.1,flow:[.1,.1],kind:'sea'}, flow=out.flow;
    function batch(fn) {
        for(let i=0;i<xs.length;i++) {
            const r=fn(xs[i],zs[i],out);
            if(r && (r!==out || r.flow!==flow)) throw Error('allocation');
        }
    }
    for(let i=0;i<40;i++) { batch(b.waterAt); batch(a.waterAt); }
    // Interleave batches so CPU load or clock changes affect both builds equally.
    const times=[[],[]], fns=[b.waterAt,a.waterAt];
    for(let round=0;round<41;round++) for(let side=0;side<2;side++) {
        const i=(side+round)%2, start=performance.now();
        for(let j=0;j<10;j++) batch(fns[i]);
        times[i].push(performance.now()-start);
    }
    const ms=times.map(t=>t.sort((x,y)=>x-y)[20]);
    const stats={ms,ratio:ms[1]/ms[0]};
    assert(stats.ratio<=1.2,JSON.stringify(stats));
    return stats;
});
