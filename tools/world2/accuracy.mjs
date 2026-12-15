import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {bakeTerrain,heightFn} from '../../js/world2/terrain.js';

// Reuse the exact S0 rasterizer and ground-only filter before adding F1.
const source=readFileSync('tools/world2_s0/grid.mjs','utf8');
const {samples,land,ribbon,cells,lines}=runInNewContext(
  source.slice(source.indexOf('const src'),source.indexOf('function measure'))+
  '({samples,land,ribbon,cells,lines})',{readFileSync,runInNewContext,Math});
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
cells.clear();
runInNewContext(lines(68,69)+'\n'+lines(195,197)+'\nribbon(path(RING,25),28)',{ribbon,Math});
for(const key of cells) samples.push([Math.floor(key/3240)-1619.5,key%3240-1619.5]);
const {heightAt}=bakeTerrain();
let lookup=0, collider=0,worst;
// Both shapes split the x,z square on the same diagonal (Heightfield reverses z).
for(const [x,z] of samples) {
  const a=Math.floor(x/4)*4,b=Math.floor(z/4)*4,u=(x-a)/4,v=(z-b)/4;
  const y=heightFn(x,z),h=heightAt(x,z);
  const hit=(1-Math.max(u,v))*heightAt(a,b)+Math.min(u,v)*heightAt(a+4,b+4)
    +(u>v?(u-v)*heightAt(a+4,b):(v-u)*heightAt(a,b+4));
  if(Math.abs(hit-y)>collider) worst=[x,z];
  lookup=Math.max(lookup,Math.abs(h-y));
  collider=Math.max(collider,Math.abs(hit-y));
}
console.log(JSON.stringify({s0,n:samples.length,ring:cells.size,lookup,collider,worst,pass:lookup<=.1&&collider<=.15}));
