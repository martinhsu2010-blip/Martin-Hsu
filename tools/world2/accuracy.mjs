import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as C from '../../libs/cannon-es/cannon-es.js';
import {chunk,stream} from '../../js/world2/chunks.js';
import assert from 'node:assert/strict';
import {bakeTerrain,heightFn} from '../../js/world2/terrain.js';

// Reuse the exact S0 rasterizer and ground-only filter before adding F1.
const source=readFileSync('tools/world2_s0/grid.mjs','utf8');
function rasterize(source) {
  return runInNewContext(
  source.slice(source.indexOf('const src'),source.indexOf('function measure'))+
  '({samples,land,ribbon,cells,lines})',{readFileSync,runInNewContext,Math});
}
let {samples,land,ribbon,cells,lines}=rasterize(source);
function audit(step) {
  let over=0, coast=0;
  const old=runInNewContext(lines(4,38)+';height',{Math});
  const cache=new Map();
  function node(x,z) {
    const k=x*4000+z;
    if(!cache.has(k)) cache.set(k,Math.fround(old(x,z)));
    return cache.get(k);
  }
  for(const [x,z,y] of samples) {
    const a=Math.floor((x+1620)/step)*step-1620,b=Math.floor((z+1620)/step)*step-1620;
    const u=(x-a)/step,v=(z-b)/step;
    const hit=u+v<=1 ? (1-u-v)*node(a,b)+u*node(a+step,b)+v*node(a,b+step)
      : (u+v-1)*node(a+step,b+step)+(1-u)*node(a,b+step)+(1-v)*node(a+step,b);
    if(Math.abs(hit-y)>.15) {
      over++;
      if(!land(a,b)||!land(a+step,b)||!land(a,b+step)||!land(a+step,b+step)) coast++;
    }
  }
  return {step,over,coast,inland:over-coast};
}
const s0=[audit(4),audit(8)];
if(samples.length!==594215 || s0[0].over!==739 || s0[1].over!==2300) throw Error('S0 fixture drift');
// D-315 replaces the spiral and drops the west ridge road and Vista Drive west link.
// Keep the original S0 audit above intact.
({samples,land,ribbon,cells,lines}=rasterize(source
  .replace('lines(207,212)','lines(207,208),lines(211,212)')
  .replace('lines(234,245)','lines(234,242),lines(244,245)')));
cells.clear();
runInNewContext(lines(68,69)+'\n'+lines(195,197)+'\nribbon(path(RING,25),28)',{ribbon,Math});
const ring=cells.size;
const summit=JSON.parse(readFileSync(new URL('./summit.json',import.meta.url)));
ribbon(summit.map(([s,x,z])=>[x,z]),15);
for(const key of cells) samples.push([Math.floor(key/3240)-1619.5,key%3240-1619.5]);
const {heightAt,support:bakeSupport}=bakeTerrain();
// Check the real Cannon intersection, including vertex rounding, winding and cell selection.
const regions=new Map();
for(const point of samples) {
  const i=Math.floor(point[0]/64), j=Math.floor(point[1]/64), key=i*100+j;
  if(!regions.has(key)) regions.set(key,{x:i*64,z:j*64,points:[]});
  regions.get(key).points.push(point);
}
let lookup=0, collider=0,worst;
const w=new C.World(),from=new C.Vec3(),to=new C.Vec3(),result=new C.RaycastResult();
const options={skipBackfaces:true};
for(const region of regions.values()) {
  const body=chunk(C,heightAt,region.x,region.z,'Trimesh');
  w.addBody(body);
  for(const [x,z] of region.points) {
    const y=heightFn(x,z);
    from.set(x,y+2,z);
    to.set(x,y-2,z);
    assert(w.raycastClosest(from,to,options,result));
    const error=Math.abs(result.hitPointWorld.y-y);
    if(error>collider) worst=[x,z];
    lookup=Math.max(lookup,Math.abs(heightAt(x,z)-y));
    collider=Math.max(collider,error);
  }
  w.removeBody(body);
}

for(const variant of ['Trimesh','Heightfield']) {
  const world=new C.World(),s=stream(C,world,heightAt,'PHONE_MED',variant);
  s.prime(0,0);
  const b=new C.Body({mass:20,shape:new C.Box(new C.Vec3(1,1,1))});
  world.addBody(b);
  b.velocity.y=-10;
  bakeSupport(b,1);
  assert.equal(b.position.y,heightAt(0,0)+1);
  assert.equal(b.velocity.y,0);
  world.broadphase.dirty=false;
  s.prime(-1000,650);
  assert(world.broadphase.dirty);
  assert.equal([...s.active.values()].filter(c=>[0,-64].includes(c.x)&&[0,-64].includes(c.z)).length,4);
  s.update(-1000,650);
  assert.equal(b.sleepState,C.Body.SLEEPING);
}
console.log(JSON.stringify({s0,n:samples.length,ring,lookup,collider,worst,pass:lookup<=.1&&collider<=.15}));
