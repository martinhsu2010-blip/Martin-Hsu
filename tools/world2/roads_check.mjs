// Run at repository root. Keep independent fixtures here, not in the generator.
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as C from '../../libs/cannon-es/cannon-es.js';
import {chunk} from '../../js/world2/chunks.js';
import {bakeTerrain,GRID} from '../../js/world2/terrain.js';
import {createWaterData} from '../../js/world2/water.js';

const old=JSON.parse(readFileSync('tools/world_preview/world.js','utf8').match(/const LAND = (\[.*?\]);/)[1]);
const stubs=[['East',391.1,-172.3,8],['F6',318.0,-840.4,6],
  ['F8',-319.5,1495.8,16],['SE',478.4,1022,11]];
const limits={freeway:[17,.05,24,8],coast:[10,.08,14,5.5],lane:[5,.12,12,4],mountain:[7,.09,14,5.5]};
const required=[...stubs.map(s=>s.slice(1,3)),[900,-40],[1950,300],[1740,-1560],[1480,2200],
  [340,1990],[800,1050],[830,1400],[860,1650],[880,1830]];
const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const base=bakeTerrain();
const h=base.heightAt,water=createWaterData(base).waterAt;
for(const [name,x,z,i] of stubs) {
  const [a,b]=old[i],[c,d]=old[i+1],len=Math.hypot(d-b,c-a);
  const point=s=>[x+s*(d-b)/len,z-s*(c-a)/len];
  const rise=h(...point(12))-h(x,z);
  console.log(name,'stub',point(0),h(x,z),'out',point(12),h(...point(12)),'grade %',100*rise/12);
}
const path='js/world2/roads.js';
const {ROADS2:roads=[],JUNCTIONS:junctions=[],CROSS:cross=null}=existsSync(path)?await import('../../js/world2/roads.js'):{};
const {planRoadFeatures}=existsSync('js/world2/roadmesh.js')?await import('../../js/world2/roadmesh.js'):{};
function gate(id,fn) {
  try { fn(); console.log(id,'PASS'); }
  catch(e) { console.error(id,'FAIL',e.message); process.exitCode=1; }
}
gate('A1',()=>{
  assert(roads.length && junctions.length,'missing ROADS2 and JUNCTIONS');
  assert.equal(new Set([...roads,...junctions].map(r=>r.id)).size,roads.length+junctions.length);
  let min=Infinity,max=0;
  for(const [id,x,z,i] of stubs) {
    const r=roads.find(r=>r.from===id&&r.cls==='freeway');
    const [a,b]=old[i],[c,d]=old[i+1];
    assert(r && dist(r.pts[0],[x,z])<1e-6,id+' stub');
    for(const [u,v] of r.pts.slice(1,3)) {
      assert(Math.abs((u-x)*(c-a)+(v-z)*(d-b))<1e-7,id+' normal');
      assert((u-x)*(d-b)-(v-z)*(c-a)>0,id+' outward');
    }
  }
  assert.equal(junctions.filter(n=>n.kind==='cross').length,25);
  for(const node of junctions) {
    assert(Array.isArray(node.origin)&&node.origin.length===2&&node.origin.every(Number.isFinite),node.id+' origin');
    const shift=dist(node.origin,[node.x,node.z]);
    assert.equal(node.moved,shift>0,node.id+' moved');
    assert(shift<=300,node.id+' relocation distance');
    if(node.moved) assert.equal(node.searchRadius,shift<=150?150:300,node.id+' search radius');
    if(node.moved) {
      assert(!required.some(p=>dist(p,node.origin)<=.5),node.id+' fixed node');
      assert(h(node.x,node.z)>=1.8 && water(node.x,node.z)==null,node.id+' land');
    }
  }
  for(const p of required) assert(roads.some(r=>r.cls==='freeway'&&
    [r.pts[0],r.pts.at(-1)].some(q=>dist(p,q)<=.5)),'missing endpoint '+p);
  const sol=roads.filter(r=>r.cls==='mountain');
  assert.equal(sol.length,1,'one continuous Sol spur');
  for(const p of [[900,-40],[1100,-330]]) assert(sol.some(r=>
    [r.pts[0],r.pts.at(-1)].some(q=>dist(p,q)<=.5)),'missing Sol endpoint '+p);
  for(const r of roads) {
    assert(r.id && limits[r.cls] && r.half===limits[r.cls][0] && r.speed>0 && r.district && r.pts.length>=2,r.id);
    for(let i=1;i<r.pts.length;i++) {
      const d=dist(r.pts[i-1],r.pts[i]);
      min=Math.min(min,d);max=Math.max(max,d);
      assert(Math.abs(d-8)<=.5,r.id+' spacing '+i);
    }
  }
  assert(cross && typeof cross==='object','missing CROSS export');
  const laneCounts={freeway:3,coast:2,mountain:1,lane:1};
  const validKinds=new Set(['lane','shoulder','median','verge']);
  for(const cls of ['freeway','coast','mountain','lane']) {
    const bands=cross[cls];
    assert(Array.isArray(bands)&&bands.length,cls+' CROSS missing');
    let sum=0,pos=-limits[cls][0],left=0,right=0;
    for(const b of bands) {
      assert(b && b.w>0 && validKinds.has(b.kind),cls+' bad band '+JSON.stringify(b));
      sum+=b.w;
      if(b.kind==='lane') {
        assert(b.w>=3.5&&b.w<=3.75,cls+' lane width '+b.w);
        const c=pos+b.w/2;
        assert(c<0?b.dir===-1:b.dir===1,cls+' lane dir at '+c);
        if(c<0) left++; else right++;
      }
      pos+=b.w;
    }
    assert(Math.abs(sum-2*limits[cls][0])<1e-9,cls+' CROSS sum '+sum);
    assert.equal(left,laneCounts[cls],cls+' left lanes');
    assert.equal(right,laneCounts[cls],cls+' right lanes');
  }
  console.log('A1 counts',roads.length,junctions.length,'spacing',min,max);
  assert(readFileSync(path).equals(execFileSync(process.execPath,['tools/world2/road_route.mjs'],{stdio:['ignore','pipe','pipe']})),'generator drift');
});
let baked;
gate('A2',()=>{
  baked=bakeTerrain({roads:roads.length?roads:[{id:'stub',cls:'freeway',half:17,pts:[[800,1050],[800,1058]]}],junctions});

  assert(roads.length,'no profiles');
  const maxima={};
  for(const r of roads.filter(r=>!r.needsDeck)) {
    const [half,limit]=limits[r.cls],ys=baked.profiles.get(r.id);
    const m=maxima[r.cls]??={profile:0,error:0,grade:0,cross:0};
    let s=0,next=0,history=[];
    for(let i=1;i<r.pts.length;i++) {
      const p=r.pts[i-1],q=r.pts[i],l=dist(p,q),dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l;
      m.profile=Math.max(m.profile,Math.abs(ys[i]-ys[i-1])/l);
      assert(Math.abs(ys[i]-ys[i-1])<=limit*l+1e-10,r.id+' profile grade '+i);
      for(;next<=s+l;next++) {
        const u=next-s,x=p[0]+u*dx,z=p[1]+u*dz,H=baked.heightAt,y=H(x,z);
        m.error=Math.max(m.error,Math.abs(y-(ys[i-1]+(ys[i]-ys[i-1])*u/l)));
        if(next>=20)m.grade=Math.max(m.grade,Math.abs(y-history[next-20])/20);
        m.cross=Math.max(m.cross,Math.abs(H(x-dz*half,z+dx*half)-H(x+dz*half,z-dx*half))/(2*half));
        assert(Math.abs(y-(ys[i-1]+(ys[i]-ys[i-1])*u/l))<=.05,r.id+' profile '+next);
        if(next>=20) assert(Math.abs(y-history[next-20])<=20*limit,r.id+' grade '+next);
        history.push(y);
        assert(Math.abs(H(x-dz*half,z+dx*half)-H(x+dz*half,z-dx*half))<=2*half*(['lane','mountain'].includes(r.cls)?.04:.02),r.id+' cross '+next);
      }
      s+=l;
    }
  }
  console.log('maxima',JSON.stringify(maxima));
});
gate('A2 platforms',()=>{
  assert(baked && junctions.length);
  const failed=[];let steepest=0;
  for(const n of junctions) {
    const links=n.roads.map(id=>roads.find(r=>r.id===id));
    assert(links.length&&links.every(Boolean),n.id+' connections');
    if(['I15','I16'].includes(n.id)) {
      assert(links.every(r=>r.needsDeck),n.id+' surface conflicts with deck');
      assert.equal(baked.heightAt(n.x,n.z),h(n.x,n.z));
      continue;
    }
    if(stubs.some(([id])=>id===n.id)) continue;
    const R=2*Math.max(...links.map(r=>r.half))+8;
    const {x,z}=n,within=(a,b)=>Math.hypot(a-x,b-z)<=R;
    let peak=0,pair;
    for(let a=Math.ceil((x-R)/4)*4;a<=x+R;a+=4)
      for(let b=Math.ceil((z-R)/4)*4;b<=z+R;b+=4) {
        if(!within(a,b)) continue;
        for(const [u,v] of [[a+4,b],[a,b+4]]) {
          if(!within(u,v)) continue;
          const slope=Math.abs(baked.heightAt(a,b)-baked.heightAt(u,v))/4;
          if(slope>peak) {peak=slope;pair=[[a,b],[u,v]];}
        }
      }
    steepest=Math.max(steepest,peak);
    if(peak>.02) failed.push({id:n.id,R,peak,pair});
  }
  console.log("Platform grade",steepest);
  assert(!failed.length,JSON.stringify(failed));
});
gate('A3',()=>{
  const ratios={},links=new Map(),deckSummary={};
  const totals={freeway:0,coast:0,lane:0,mountain:0};
  for(const r of roads) {
    const l=r.pts.slice(1).reduce((n,p,i)=>n+dist(p,r.pts[i]),0);
    totals[r.cls]+=l;
    const link=links.get(r.link)??{cls:r.cls,start:r.pts[0],length:0};
    link.end=r.pts.at(-1);link.length+=l;
    links.set(r.link,link);
    ratios[r.cls]=Math.max(ratios[r.cls]||0,l/dist(r.pts[0],r.pts.at(-1)));
    if(r.needsDeck) {
      console.log('needsDeck',r.id,l,r.reason);
      const dk=r.cls+'/'+r.reason;
      const entry=deckSummary[dk]??={count:0,length:0};
      entry.count++; entry.length+=l;
    }
    assert(l<=(r.cls==='mountain'?1.6:r.cls==='lane'?1.5:1.35)*dist(r.pts[0],r.pts.at(-1)),r.id+' detour');
  }
  for(const [id,{cls,start,end,length}] of links) {
    const ratio=length/dist(start,end);
    assert(ratio<=(cls==='mountain'?1.6:cls==='lane'?1.5:1.35),id+' link detour');
    ratios[cls]=Math.max(ratios[cls],ratio);
  }
  console.log('needsDeckSummary',JSON.stringify(deckSummary));
  console.log('lengths',JSON.stringify(totals),'ratios',JSON.stringify(ratios));
  assert(totals.freeway>=11700&&totals.freeway<=15800&&totals.coast&&totals.lane&&totals.mountain,'network length');
});
const surfaced=roads.filter(r=>!r.needsDeck);
gate('A4',()=>{
  assert(surfaced.length && baked,'no road beds to compare');
  const {nx,nz,x0,z0,step}=GRID,mask=new Float32Array(nx*nz);
  const scores=new Float32Array(mask.length),owner=[],depths={};
  function claim(k,d,radius,blend,cls,platform=false) {
    const t=Math.max(0,(d-radius)/blend);
    if(t>=1)return;
    const score=Math.fround(t===0?(platform?3:2-d/32):1-t*t*(3-2*t));
    if(score>scores[k]) {
      scores[k]=score; owner[k]=cls; mask[k]=limits[cls][3];
    }
  }
  for(const r of surfaced) for(let k=1;k<r.pts.length;k++) {
    const [a,b]=r.pts[k-1],[c,d]=r.pts[k],dx=c-a,dz=d-b,R=r.half+limits[r.cls][2];
    for(let z=Math.ceil((Math.min(b,d)-R-z0)/step);z<=(Math.max(b,d)+R-z0)/step;z++)
      for(let x=Math.ceil((Math.min(a,c)-R-x0)/step);x<=(Math.max(a,c)+R-x0)/step;x++) {
        const u=x0+x*step-a,v=z0+z*step-b,t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz)));
        claim(z*nx+x,Math.hypot(u-t*dx,v-t*dz),r.half,limits[r.cls][2],r.cls);
      }
  }
  for(const n of junctions) {
    if(stubs.some(([id])=>n.id===id)||['I15','I16'].includes(n.id)) continue;
    const links=n.roads.map(id=>roads.find(r=>r.id===id));
    const R=2*Math.max(...links.map(r=>r.half))+8+Math.max(...links.map(r=>limits[r.cls][2]));
    const {cls,half}=links.sort((a,b)=>b.half-a.half)[0];
    for(let a=Math.ceil((n.x-R-x0)/step);a<=(n.x+R-x0)/step;a++)
      for(let b=Math.ceil((n.z-R-z0)/step);b<=(n.z+R-z0)/step;b++)
        claim(b*nx+a,Math.hypot(x0+a*step-n.x,z0+b*step-n.z),2*half+8,limits[cls][2],cls,true);
  }
  let changed=0;
  for(let k=0;k<mask.length;k++) {
    if(Object.is(base.grid[k],baked.grid[k])) continue;
    changed++;
    depths[owner[k]]=Math.max(depths[owner[k]]||0,Math.abs(base.grid[k]-baked.grid[k]));
    const x=x0+k%nx*step,z=z0+Math.floor(k/nx)*step;
    let inside=false;
    old.forEach(([a,b],i)=>{
      const [c,d]=old[(i+1)%old.length];
      if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b)) inside=!inside;
    });
    assert(!inside && base.grid[k]>=.5 && mask[k] && Math.abs(base.grid[k]-baked.grid[k])<=mask[k],[x,z].join());
  }
  console.log('changed',changed,'depths',JSON.stringify(depths));
  assert(changed,'no terrain change');
  const after=createWaterData(baked).waterAt;
  let seed=32;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<20000;i++) {
    const x=x0+rand()*step*(nx-1),z=z0+rand()*step*(nz-1);
    assert.deepEqual(after(x,z),water(x,z));
  }
});
gate('A5',()=>{
  assert(surfaced.length,'no non-deck samples');
  for(const r of surfaced) for(const p of r.pts) assert(h(...p)>=1.8&&water(...p)==null,r.id+' water '+p);
});
gate('A6',()=>{
  for(const cls in limits) {
    const stretches=surfaced.filter(r=>r.cls===cls).sort((a,b)=>b.pts.length-a.pts.length);
    const count=cls==='mountain'?1:cls==='coast'?2:3;
    assert(stretches.length>=count,'missing '+cls+' stretches');
    const world=new C.World(),result=new C.RaycastResult(),H=baked.heightAt;
    let body,key,seams=0,peak=0,rays=0;
    function ray(x,z) {
      const a=Math.floor(x/64)*64,b=Math.floor(z/64)*64,y=H(x,z);
      if(key!==a+','+b) {
        if(body) world.removeBody(body);
        world.addBody(body=chunk(C,H,a,b,'Trimesh'));
        key=a+','+b;
      }
      assert(world.raycastClosest(new C.Vec3(x,y+2,z),new C.Vec3(x,y-2,z),{skipBackfaces:true},result),'miss '+[x,z]);
      rays++;peak=Math.max(peak,Math.abs(result.hitPointWorld.y-y));
      assert(Math.abs(result.hitPointWorld.y-y)<=.15,'collider '+[x,z]);
    }
    for(const [j,r] of stretches.entries()) for(let i=1;i<r.pts.length;i++) {
      const [a,b]=r.pts[i-1],[c,d]=r.pts[i];
      const steps=cls==='mountain'?128:16;
      for(let k=0;k<steps;k++) {
        const x=a+(c-a)*k/steps,z=b+(d-b)*k/steps;
        if(j<count) ray(x,z);
        if(seams<500 && Math.min(Math.abs(x-64*Math.round(x/64)),Math.abs(z-64*Math.round(z/64)))<=2) {
          ray(x,z); seams++;
        }
      }
    }
    console.log('rays',cls,rays,seams,peak);
    assert.equal(seams,500);
  }
});
gate('A7',()=>{
  assert(baked && roads.length,'no installed road bake to benchmark');
  function bench(H) {
    const t=performance.now();let sum=0;
    for(let i=0;i<1e6;i++) sum+=H(i%2300,i%3000-1500);
    assert(Number.isFinite(sum));
    return performance.now()-t;
  }
  // Warm up both paths, alternate order to balance drift, compare medians.
  function paired(run) {
    const samples=[[],[]];
    for(let n=0;n<=5;n++) for(let j=0;j<2;j++) {
      const index=(n+j)%2,ms=run(index);
      if(n) samples[index].push(ms);
    }
    return samples.map(row=>row.sort((a,b)=>a-b)[2]);
  }
  const [empty,installed]=paired(i=>{
    const t=performance.now();
    bakeTerrain(i?{roads,junctions}:{});
    return performance.now()-t;
  });
  const [before,after]=paired(i=>bench(i?baked.heightAt:h));
  console.log({empty,installed,bakeRatio:installed/empty,before,after,heightRatio:after/before});
  assert(installed<=1.30*empty && after<=1.1*before);
});
gate('A8',()=>{
  const previewSrc=readFileSync('tools/world_preview/world.js','utf8');
  assert(previewSrc.includes('遊戲道路資料'),'missing preview layer');
  assert(previewSrc.includes('CROSS'),'preview does not read CROSS');
  assert(typeof planRoadFeatures==='function','missing planRoadFeatures');
  assert(baked && baked.fills,'missing baked.fills');
  const byId=new Map(roads.map(r=>[r.id,r]));
  const platR=new Map();
  for(const j of junctions) if(j.kind!=='merge')
    platR.set(j.id,2*Math.max(...j.roads.map(id=>byId.get(id).half))+8);
  const feat=planRoadFeatures(roads,baked.profiles,junctions,baked.fills,cross);
  let expMedCount=0,expMedLen=0,expRailCount=0,expRailLen=0,expPosts=0;
  const expRailCls={freeway:0,coast:0,mountain:0};
  for(const r of surfaced) {
    const ys=baked.profiles.get(r.id),pts=r.pts,last=pts.length-1;
    const S=[0];
    for(let i=1;i<=last;i++) S.push(S[i-1]+dist(pts[i-1],pts[i]));
    const L=S[last],pF=platR.get(r.from)||0,pT=platR.get(r.to)||0;
    const outside=i=>{const mid=(S[i-1]+S[i])/2; return mid>=pF && L-mid>=pT;};
    if(r.cls==='freeway') {
      let run=0;
      for(let i=1;i<=last;i++) {
        if(outside(i)) run+=S[i]-S[i-1];
        else if(run>0) { expMedCount++; expMedLen+=run; run=0; }
      }
      if(run>0) { expMedCount++; expMedLen+=run; }
    }
    if(r.cls!=='lane') {
      const fL=[],fR=[];
      for(let i=0;i<=last;i++) {
        const [x,z]=pts[i],[a,b]=pts[i?i-1:i],[u,v]=pts[i<last?i+1:i];
        const inv=r.half/Math.hypot(u-a,v-b),rx=-(v-b)*inv,rz=(u-a)*inv;
        fL.push(ys[i]-h(x-rx,z-rz));
        fR.push(ys[i]-h(x+rx,z+rz));
      }
      for(const fills of [fL,fR]) {
        let run=0;
        for(let i=1;i<=last;i++) {
          if(outside(i) && (fills[i-1]+fills[i])/2>1.5) run+=S[i]-S[i-1];
          else if(run>0) { expRailCount++; expRailCls[r.cls]++; expRailLen+=run; expPosts+=Math.floor(run/4)+1; run=0; }
        }
        if(run>0) { expRailCount++; expRailCls[r.cls]++; expRailLen+=run; expPosts+=Math.floor(run/4)+1; }
      }
    }
  }
  const medLen=feat.median.reduce((s,m)=>s+m.length,0);
  assert(expMedCount>0 && feat.median.length===expMedCount && Math.abs(medLen-expMedLen)<1e-3,
    `median mismatch got ${feat.median.length}/${medLen.toFixed(2)} exp ${expMedCount}/${expMedLen.toFixed(2)}`);
  assert(feat.median.every(m=>byId.get(m.roadId)?.cls==='freeway'),'median on non-freeway');
  const railLen=feat.rails.reduce((s,m)=>s+m.length,0);
  const railPosts=feat.rails.reduce((s,m)=>s+m.posts,0);
  const railCls={freeway:0,coast:0,mountain:0};
  for(const m of feat.rails) {
    assert(m.cls!=='lane','rail on lane');
    railCls[m.cls]=(railCls[m.cls]||0)+1;
    const [fl,fr]=baked.fills.get(m.roadId),arr=m.side<0?fl:fr;
    for(let i=m.startIdx;i<=m.endIdx;i++) assert((arr[i-1]+arr[i])/2>1.5,'rail where fill<=1.5 '+m.roadId+'#'+i);
  }
  assert(expRailCount>0 && feat.rails.length===expRailCount && Math.abs(railLen-expRailLen)<1e-3 && railPosts===expPosts,
    `rail mismatch got ${feat.rails.length}/${railLen.toFixed(2)}/${railPosts} exp ${expRailCount}/${expRailLen.toFixed(2)}/${expPosts}`);
  assert.deepEqual(railCls,expRailCls);
  const expCross=junctions.filter(j=>j.kind==='cross'&&j.roads.every(id=>['coast','lane','mountain'].includes(byId.get(id)?.cls)));
  assert.equal(feat.decals.length,expCross.length,'decal junction count');
  const decalById=new Map(feat.decals.map(d=>[d.id,d]));
  for(const j of expCross) {
    const d=decalById.get(j.id);
    assert(d && d.apronR>0,j.id+' missing decal apron');
    const links=j.roads.map(id=>byId.get(id)).filter(r=>!r.needsDeck);
    const hasLC=links.some(r=>r.cls==='lane'||r.cls==='coast');
    if(hasLC) assert.equal(d.zebras.length,links.length,j.id+' zebra count');
    if(links.length) assert(d.stopLines.length>=1,j.id+' missing stop line');
  }
  console.log('RA8',JSON.stringify({median:[feat.median.length,+medLen.toFixed(1)],rails:[feat.rails.length,+railLen.toFixed(1),railPosts,railCls],decals:feat.decals.length}));
});
