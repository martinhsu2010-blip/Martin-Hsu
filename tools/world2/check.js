import {bakeTerrain} from '../../js/world2/terrain.js';
import {stream} from '../../js/world2/chunks.js';

const now=()=>performance.now();
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
const poses=[[110,26],[0,468],[-720,700]];
const heap=()=>{gc();return performance.memory.usedJSHeapSize};
const variants=['Trimesh','Heightfield'];

export function setup({C,profile,Broadphase,renderer,scene,camera,render,legacyHeight,ground,legacyWorld,s1,npcs}) {
  const start=now();
  const terrain=s1?bakeTerrain({roads:[],junctions:[]}):null;
  const bake=now()-start;
  const heightAt=s1?terrain.heightAt:legacyHeight;
  function world() {
    const w=new C.World({gravity:new C.Vec3(0,-9.82,0)});
    w.broadphase=new Broadphase(w);
    return w;
  }
  function counts(w) {
    return {bodies:w.bodies.length,...renderer.info.memory,heap:heap()};
  }
  function views() {
    renderer.info.autoReset=false;
    return poses.map(([x,z])=>{
      const w=world();
      if(s1) stream(C,w,heightAt,profile).prime(x,z);
      const y=heightAt(x,z);
      camera.position.set(x,y+5,z-10);
      camera.lookAt(x,y+1,z+20);
      renderer.info.reset();
      render();
      const {calls,triangles}=renderer.info.render;
      return {x,z,calls,triangles,...counts(s1?w:legacyWorld)};
    });
  }
  function bench() {
    let checksum=0;
    const batches=[];
    for(let j=0;j<5;j++) {
      let seed=123+j;
      const t=now();
      for(let i=0;i<1e6;i++) {
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        checksum+=heightAt((seed&65535)*.049-1600,(seed>>>16)*.049-1600);
      }
      batches.push((now()-t)/1000);
    }
    return {bake,batches,us:median(batches),checksum};
  }
  function route(variant) {
    const w=world(), s=stream(C,w,heightAt,profile,variant);
    const times=[];
    let peak=0,pending=0;
    s.prime(-1200,-780);
    for(let i=1;i<=1200;i++) {
      const x=-1200+i*1.2,z=-780+i*1.4;
      const t=now();
      const ready=s.update(x,z);
      times.push(now()-t);
      if(!ready) pending++;
      peak=Math.max(peak,s.active.size);
    }
    times.sort((a,b)=>a-b);
    return {frames:times.length,p95:times[1139],max:times.at(-1),peak,triangles:peak*512,pending};
  }
  function leak(variant) {
    const w=world(), s=stream(C,w,heightAt,profile,variant);
    // 10 boundaries in each direction, including identical incoming hysteresis.
    function cycle() {
      for(let i=1;i<=20;i++) s.prime(-735+64*Math.min(i,20-i),31);
    }
    s.prime(-735,31);
    cycle();
    // Collect discarded warm-up worlds and their typed-array backing stores.
    gc();
    gc();
    // C4 (D-305 rule): 60 cycles, two gc() per sample like `before`.
    const before=counts(w),samples=[];
    for(let i=0;i<60;i++) {cycle();gc();samples.push(heap())}
    const after=counts(w);
    let largest=0;
    for(let i=30;i<60;i++) largest=Math.max(largest,samples[i]-samples[i-1]);
    return {before,after,samples,delta:samples[59]-before.heap,largest,
      growth:samples[59]-samples[29]-largest,
      exact:['bodies','geometries','textures'].every(k=>before[k]===after[k])};
  }
  function car(w,x,y,z) {
    const chassisBody=new C.Body({mass:1200,shape:new C.Box(new C.Vec3(.85,.2,1.8)),position:new C.Vec3(x,y+.61,z)});
    const v=new C.RaycastVehicle({chassisBody,indexRightAxis:0,indexUpAxis:1,indexForwardAxis:2});
    for(const a of [-.8,.8]) for(const b of [-1.35,1.35])
      v.addWheel({radius:.34,directionLocal:new C.Vec3(0,-1,0),axleLocal:new C.Vec3(-1,0,0),
        chassisConnectionPointLocal:new C.Vec3(a,0,b),suspensionRestLength:.3,
        suspensionStiffness:40,dampingRelaxation:2.5,dampingCompression:4.5,maxSuspensionTravel:.34});
    v.addToWorld(w);
    return v;
  }
  function drive(variant) {
    const w=world(),s=stream(C,w,heightAt,profile,variant);
    s.prime(110,-180);
    const v=car(w,110,heightAt(110,-180),-180),b=v.chassisBody;
    for(let i=0;i<120;i++) w.step(1/60);
    let misses=0,seams=0,jump=0,falls=0;
    for(let i=0;i<900;i++) {
      const {x,y,z}=b.position;
      s.update(x,z);
      b.velocity.z=18;
      w.step(1/60);
      if(Math.floor(z/64)!==Math.floor(b.position.z/64)) seams++;
      if(b.position.y<heightAt(b.position.x,b.position.z)) falls++;
      jump=Math.max(jump,Math.abs(y-b.position.y));
      for(const wheel of v.wheelInfos) if(!wheel.raycastResult.hasHit) misses++;
    }
    return {seams,misses,rays:3600,jump,falls};
  }
  function rays(variant) {
    const w=world(),s=stream(C,w,heightAt,profile,variant);
    s.prime(110,26);
    const y=heightAt(110,26),a=new C.Vec3(110,y+1,26),b=new C.Vec3(110,y-1,26);
    const result=new C.RaycastResult();
    let hits=0;
    for(let i=0;i<1000;i++) w.raycastClosest(a,b,{},result);
    const options={},t=now();
    for(let i=0;i<50000;i++) if(w.raycastClosest(a,b,options,result)) hits++;
    return {hits,ms:now()-t};
  }
  // Alternate order within pairs. Reuse the game's actual static terrain shapes.
  function paired(variant,hill,matched) {
    const {heightAt:h}=bakeTerrain();
    const x=hill?-620:110,z=hill?560:26;
    function run(next) {
      const w=world();
      const chunks=stream(C,w,h,profile,variant);
      if(next || matched) chunks.prime(x,z);
      const surfaces=[];
      if(!next) {
        const legacy=[ground];
        if(hill) for(const b of legacyWorld.bodies)
          if(b.shapes[0] instanceof C.Trimesh) legacy.push(b);
        if(hill && legacy.length!==3) throw Error('Legacy hill/suburb mesh count');
        // The control keeps the same surrounding colliders in both worlds.
        // Replace only the nearest N chunks with the N original ground bodies.
        if(matched) {
          const distance=c=>(c.x+32-x)**2+(c.z+32-z)**2;
          const nearest=[...chunks.active.values()].sort((a,b)=>distance(a)-distance(b));
          for(let i=0;i<legacy.length;i++) w.removeBody(nearest[i].body);
        }
        for(const b of legacy) {
          const body=new C.Body({shape:b.shapes[0],position:b.position});
          w.addBody(body);
          surfaces.push(body);
        }
      }
      const y=next?h(x,z):legacyHeight(x,z);
      const v=car(w,x,y,z);
      for(let i=0;i<npcs;i++) w.addBody(new C.Body({mass:70,shape:new C.Sphere(.4),
        position:new C.Vec3(x+5+i*2,y+1,z),type:C.Body.KINEMATIC}));
      for(let i=0;i<120;i++) w.step(1/60);
      const t=now();
      for(let i=0;i<1200;i++) w.step(1/60);
      const ms=now()-t;
      const contacts=v.wheelInfos.filter(({raycastResult:r})=>r.hasHit &&
        (next || surfaces.includes(r.body))).length;
      return {ms,bodies:w.bodies.length,contacts};
    }
    const pairs=[];
    for(let i=0;i<5;i++) {
      const [base,test]=i%2?[run(true),run(false)].reverse():[run(false),run(true)];
      pairs.push({base,test,ratio:test.ms/base.ms});
    }
    return {hill,matched,pairs,npcs,cars:1,median:median(pairs.map(p=>p.ratio))};
  }
  return {views,bench,route,leak,drive,rays,paired,variants};
}
