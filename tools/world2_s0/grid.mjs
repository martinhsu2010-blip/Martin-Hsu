// Run from the repository root. Capture preview road ribbons without Three.js.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src = readFileSync('tools/world_preview/main.js','utf8').split('\n');
const lines = (a,b) => src.slice(a-1,b).join('\n');
const cells = new Set();
function ribbon(points,width) {
  // Unique 1 m cell centres inside the swept half-width.
  for (let i=1;i<points.length;i++) {
    const [a,b]=points[i-1], [c,d]=points[i], dx=c-a, dz=d-b, r=width/2;
    for(let x=Math.floor(Math.min(a,c)-r)+.5;x<=Math.max(a,c)+r;x++)
      for(let z=Math.floor(Math.min(b,d)-r)+.5;z<=Math.max(b,d)+r;z++) {
        const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
        if((x-a-t*dx)**2+(z-b-t*dz)**2<=r*r) cells.add((x+1619.5)*3240+z+1619.5);
      }
  }
}
const {height,roadH,land}=runInNewContext([
  lines(4,38),lines(68,69),lines(89,134),lines(178,183),lines(207,212),
  lines(234,245),'({height,roadH,land:(x,z)=>inPoly(x,z,LAND)})'
].join('\n'),{Math,ribbon,scene:{},gN:{},box:()=>[],parcels:{res:[]},instBoxes(){},label(){}});
const samples=[];
for(const key of cells) {
  const x=Math.floor(key/3240)-1619.5,z=key%3240-1619.5;
  if(!land(x,z))continue;
  const y=height(x,z);
  if(roadH(x,z)===y)samples.push([x,z,y]);
}
function measure(grid) {
  const cache=new Map(),errors=[];
  function node(x,z) {
    const k=x*4000+z;
    if(!cache.has(k))cache.set(k,Math.fround(height(x,z)));
    return cache.get(k);
  }
  let worst=null,max=-1;
  for(const [x,z,y] of samples) {
    const a=Math.floor((x+1620)/grid)*grid-1620,b=Math.floor((z+1620)/grid)*grid-1620;
    const u=(x-a)/grid,v=(z-b)/grid;
    // PlaneGeometry splits along the (0,1) to (1,0) diagonal.
    const hit=u+v<=1 ? (1-u-v)*node(a,b)+u*node(a+grid,b)+v*node(a,b+grid)
      : (u+v-1)*node(a+grid,b+grid)+(1-u)*node(a,b+grid)+(1-v)*node(a+grid,b);
    const e=Math.abs(hit-y);
    if(e>max){worst={x,z,y,hit};max=e}
    errors.push(e);
  }
  errors.sort((a,b)=>a-b);
  return {grid,n:errors.length,over015:errors.filter(x=>x>.15).length,
    p95:errors[Math.ceil(errors.length*.95)-1],max,worst};
}
console.log(JSON.stringify([4,8,12].map(measure),null,2));
