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

// Part B. Recover the Part A network independently of the route generator.
const partA=await import('data:text/javascript;base64,'+execFileSync('git',
  ['show','9805351458b71a41342fbc385b70895619cd4cc9:js/world2/roads.js']).toString('base64'));
const {DECKS=[]}=await import('../../js/world2/roads.js');
const through=r=>r.reason==='cross';
const lengthOf=pts=>pts.slice(1).reduce((s,p,i)=>s+dist(p,pts[i]),0);
const design=JSON.parse(execFileSync(process.execPath,['tools/world2/road_route.mjs','--beds'],
  {stdio:['ignore','pipe','pipe']}));
const gaps=design.roads.filter(r=>r.needsDeck);
const hubs=junctions.filter(j=>j.kind==='interchange'&&j.roads.length&&
  j.roads.every(id=>roads.find(r=>r.id===id)?.deck));
const hubHeight=id=>id==='I15'?4:id==='I16'?Math.max(3,3.2):NaN;
const structures=new Map(DECKS.map(d=>[d.id,d]));
gate('RB1',()=>{
  const access=[];
  for(const g of gaps){
    const r=roads.find(a=>a.id===g.id),d=structures.get(g.id);
    assert(r?.needsDeck,g.id+' missing gap');
    if(g.reason==='water'||through(g)&&r.reason!=='access'){
      assert(r.deck&&d,g.id+' missing deck');
      assert(through(g)?d.kind==='overpass':['bridge','causeway'].includes(d.kind),g.id);
      assert.deepEqual(r.y,d.y);
      assert.deepEqual(r.pts,d.pts);
      for(const i of [0,-1]){
        const node=i===0?r.from:r.to;
        const neighbour=roads.find(a=>a!==r&&a.cls===r.cls&&(a.link===r.link||
          node&&!structures.has(node)&&node===(i===0?a.to:a.from))&&dist(a.pts.at(~i),r.pts.at(i))<=.01);
        if(structures.has(node))assert.equal(r.y.at(i),hubHeight(node));
        assert(neighbour||junctions.some(j=>j.id===node&&dist([j.x,j.z],r.pts.at(i))<=.01),r.id+' disconnected');
        if(neighbour)assert(Math.abs((neighbour.y??baked.profiles.get(neighbour.id)).at(~i)-r.y.at(i))<=.01,r.id+' seam');
      }
    }else{
      assert(!d&&!r.deck&&r.reason==='access',r.id+' expected access');
      assert.deepEqual(r.pts,g.pts);
      access.push([r.id,lengthOf(r.pts)]);
    }
  }
  const replacements={'C6–C7':'C6–I16','C7–C8':'I16–C8'};
  for(const j of partA.JUNCTIONS){
    const n=junctions.find(n=>n.id===j.id);
    assert.deepEqual(n.origin,j.origin);
    if(j.kind!=='cross')assert.deepEqual([n.x,n.z],[j.x,j.z]);
  }
  for(const link of new Set(partA.ROADS2.map(r=>r.link))){
    const chain=roads.filter(r=>r.link===(replacements[link]||link));
    assert(chain.length,link+' lost');
    const first=chain[0],last=chain.at(-1);
    assert.equal(first.from+'–'+last.to,replacements[link]||link);
    for(const [id,p] of [[first.from,first.pts[0]],[last.to,last.pts.at(-1)]]){
      const n=junctions.find(j=>j.id===id);
      if(n)assert.deepEqual(p,[n.x,n.z]);
      else for(const other of roads.filter(r=>r.from===id))assert.deepEqual(p,other.pts[0]);
    }
    for(let i=1;i<chain.length;i++){
      const a=chain[i-1],b=chain[i];
      assert.deepEqual(a.pts.at(-1),b.pts[0]);
      if(a.deck&&b.deck)assert.equal(a.y.at(-1),b.y[0]);
    }
    const pts=chain.flatMap(r=>r.pts);
    const shift=Math.max(...partA.ROADS2.filter(r=>r.link===link).flatMap(r=>r.pts)
      .map(p=>Math.min(...pts.map(q=>dist(p,q)))));
    if(shift>.01)console.log('rerouted',link,shift);
  }
  assert.equal(structures.get(roads.find(r=>r.link==='Farmgate–I15'&&r.to).id).kind,'bridge');
  console.log('access',access);
  assert.equal(access.length,roads.filter(r=>r.reason==='access').length);
  assert.deepEqual(DECKS.filter(d=>d.kind==='platform').map(d=>d.id).sort(),hubs.map(j=>j.id).sort());
  assert.equal(DECKS.length,[...roads,...DECKS.filter(d=>d.kind==='platform')]
    .filter(r=>r.needsDeck&&r.reason!=='access').length);
  assert.equal(structures.size,DECKS.length);
  for(const r of roads.filter(r=>r.needsDeck))assert(gaps.some(g=>g.id===r.id)&&
    (r.reason==='access'||r.deck&&structures.has(r.id)),r.id);

});
function freewayAt(p){
  let best=Infinity,hit;
  for(const f of surfaced.filter(a=>a.cls==='freeway')){
    const y=baked.profiles.get(f.id);
    for(let k=1;k<f.pts.length;k++){
      const [x,z]=f.pts[k-1],dx=f.pts[k][0]-x,dz=f.pts[k][1]-z;
      const u=Math.max(0,Math.min(1,((p[0]-x)*dx+(p[1]-z)*dz)/(dx*dx+dz*dz)));
      const d=dist(p,[x+u*dx,z+u*dz]);
      if(d<best){best=d;hit={id:f.id,d,y:y[k-1]+u*(y[k]-y[k-1])};}
    }
  }
  return hit;
}
gate('RB2',()=>{
  for(const g of gaps.filter(g=>through(g)&&roads.find(r=>r.id===g.id)?.reason!=='access')){
    const r=roads.find(a=>a.id===g.id);
    assert(r.deck&&r.y?.length===r.pts.length,g.id+' missing overpass profile');
    let clearance=Infinity;
    const normals=r.pts.map((p,i)=>{
      const a=r.pts[i-1]||p,b=r.pts[i+1]||p;
      return [(a[1]-b[1])/dist(a,b),(b[0]-a[0])/dist(a,b)];
    });
    for(let i=1;i<r.pts.length;i++)for(let k=0;k<=100;k++)for(const w of [-5.8,0,5.8]){
      const t=k/100;
      const p=r.pts[i-1].map((v,j)=>v+t*(r.pts[i][j]-v)+w*(normals[i-1][j]*(1-t)+normals[i][j]*t));
      const f=freewayAt(p);
      if(f.d<=20){
        assert.equal(f.id,r.over);
        clearance=Math.min(clearance,r.y[i-1]+t*(r.y[i]-r.y[i-1])-.9-f.y);
      }
    }
    assert(Number.isFinite(clearance)&&clearance>=5.2,r.id+' clearance '+clearance);
    console.log('overpass',r.id,'extension',lengthOf(r.pts)-lengthOf(g.pts),'clearance',clearance);
  }
  const maxGrade={};
  let minBoard=Infinity,maxStep=0;
  for(const r of DECKS){
    if(r.kind==='platform'){assert.equal(r.half,42);assert(r.y.every(v=>v===hubHeight(r.id)&&v>=3));continue;}
    let prev;
    for(let i=1;i<r.pts.length;i++){
      const [x,z]=r.pts[i];
      for(let k=0;k<32;k++)if(water(x+12*Math.sin(k*Math.PI/16),z+12*Math.cos(k*Math.PI/16))||water(x,z)){
        minBoard=Math.min(minBoard,r.y[i]);
        assert(r.y[i]>=3,r.id+' freeboard '+i);
      }
      if(lengthOf(r.pts.slice(0,i+1))>8&&lengthOf(r.pts.slice(i))>8)
        assert(r.y[i]>=baked.heightAt(x,z)+.3-1e-7,r.id+' terrain '+i);
      const grade=(r.y[i]-r.y[i-1])/dist(r.pts[i],r.pts[i-1]);
      assert(Math.abs(grade)<=limits[r.cls][1]+1e-10,r.id+' grade '+i);
      maxGrade[r.cls]=Math.max(maxGrade[r.cls]||0,Math.abs(grade));
      if(i>1)maxStep=Math.max(maxStep,Math.abs(grade-prev));
      prev=grade;
    }
  }
  console.log({minBoard,maxGrade,maxStep});
  assert(maxStep<=.0150000001);
});
const meshModule=await import('../../js/world2/roadmesh.js');
const spans=DECKS.filter(d=>d.kind!=='platform');
const beforeDecks=bakeTerrain(design);
gate('RB3',()=>{
  const {nx,x0,z0,step}=GRID;
  const extensions=spans.filter(d=>d.kind==='overpass').flatMap(d=>{
    const g=gaps.find(a=>a.id===d.id);
    const i=d.pts.findIndex(p=>dist(p,g.pts[0])<.01);
    return [d.pts.slice(0,i+1),d.pts.slice(d.pts.findIndex(p=>dist(p,g.pts.at(-1))<.01))];
  });
  assert(extensions.length,'no extended runs to audit');
  let cells=0,max=0;
  for(let k=0;k<baked.grid.length;k++){
    const delta=Math.abs(baked.grid[k]-beforeDecks.grid[k]);
    if(!delta)continue;
    const x=x0+(k%nx)*step,z=z0+Math.floor(k/nx)*step;
    cells++;max=Math.max(max,delta);
    assert(delta<=1&&base.grid[k]>=.5&&extensions.some(pts=>pts.some(([u,v],i)=>{
      if(!i)return false;
      const dx=pts[i-1][0]-u,dz=pts[i-1][1]-v;
      const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
      return Math.hypot(x-u-dx*t,z-v-dz*t)<=17.00001;
    })),JSON.stringify({x,z,delta}));
  }
  console.log('RB3 cells',cells,max);
  const oldWater=createWaterData(beforeDecks).waterAt,newWater=createWaterData(baked).waterAt;
  let seed=481;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<20000;i++){
    const x=x0+rand()*step*(nx-1),z=z0+rand()*step*(GRID.nz-1);
    assert.deepEqual(oldWater(x,z),newWater(x,z));
  }
  assert.equal(execFileSync('git',['show','9805351:js/world2/chunks.js'],{encoding:'utf8'}),readFileSync('js/world2/chunks.js','utf8'));
});
const supports=meshModule.planStructures?.(DECKS,baked.heightAt,roads);
gate('RB4',()=>{
  assert(supports?.length,'missing supports');
  for(const s of supports){
    for(const b of s.bents)for(const [x,y,z] of b.feet){
      assert(Math.abs(y-baked.heightAt(x,z)+.3)<1e-6,s.id+' floating');
      if(structures.get(s.id).over)assert(freewayAt([x,z]).d>=19,s.id+' pier in roadway');
    }
  }
  for(const d of spans.filter(d=>d.over))for(const p of [d.pts[0],d.pts.at(-1)])
    assert(freewayAt(p).d>=19+d.half+.8,d.id+' abutment in verge');
  console.log('bents',supports.reduce((n,s)=>n+s.bents.length,0));
});
gate('RB5',()=>{
  assert(meshModule.deckIndex,'missing deck index');
  const at=meshModule.deckIndex(DECKS);
  let seed=32;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const examples=[];
  for(let n=0;n<2000;n++){
    const d=spans[Math.floor(rand()*spans.length)],i=Math.floor(rand()*(d.pts.length-1)),t=rand();
    const [x,z]=d.pts[i].map((v,k)=>v+(d.pts[i+1][k]-v)*t),y=d.y[i]+(d.y[i+1]-d.y[i])*t;
    const value=at(x,z);
    assert(value!==null&&Math.abs(value-y)<=.01,d.id+' '+[x,z,value,y]);
    assert.equal(at(-1300+rand()*600,-1000+rand()*2000),null);
    examples.push([x,z]);
  }
  assert.equal(at(1950,300,NaN),4);
  assert.equal(at(1950,300,0),null);
  for(const d of spans.filter(d=>d.over)){
    const [i,f]=d.pts.map((p,i)=>[i,freewayAt(p)]).sort((a,b)=>a[1].d-b[1].d)[0];
    assert.equal(at(...d.pts[i],f.y),null,d.id+' under');
    assert(Math.abs(at(...d.pts[i],d.y[i])-d.y[i])<=.01,d.id);
  }
  function run(n){
    let sum=0;
    for(let i=0;i<n;i++){const p=examples[i%2000];sum+=at(p[0],p[1]);}
    return sum;
  }
  for(let j=0;j<500;j++)run(1000);
  const m=process.memoryUsage().heapUsed,t=performance.now();
  const sum=run(1e6),ms=performance.now()-t,bytes=process.memoryUsage().heapUsed-m;
  console.log('RB5',ms,bytes,sum);
  assert(ms<1500&&bytes<524288);
});
gate('RB7',()=>{
  assert(supports?.length,'missing structure plan');
  const totals={};
  for(const d of spans){
    const s=supports.find(s=>s.id===d.id),L=lengthOf(d.pts);
    const row=totals[d.kind]??={count:0,m:0};
    row.count++;row.m+=L;
    assert(Math.abs(s.length-L)<1e-6);
    const start=structures.get(d.from)?.half??0,end=L-(structures.get(d.to)?.half??0);
    assert(Math.abs(s.parapet-2*(end-start))<1e-6,d.id);
    const count=Math.ceil((end-start)/(d.cls==='freeway'?30:24));
    let expected=0;
    for(let k=1;k<count;k++){
      let u=start+k*(end-start)/count,i=1;
      while(u>dist(d.pts[i-1],d.pts[i])){u-=dist(d.pts[i-1],d.pts[i]);i++;}
      const t=u/dist(d.pts[i-1],d.pts[i]);
      const [x,z,y]=[...d.pts[i-1],d.y[i-1]].map((v,j)=>v+t*([...d.pts[i],d.y[i]][j]-v));
      if(y-.9>baked.heightAt(x,z)+2&&(!d.over||freewayAt([x,z]).d>=20+d.half))expected++;
    }
    assert.equal(s.bents.length,expected,d.id);
  }
  console.log('RB7',totals);
});

// L2a-C independent centreline measurements (include elevated freeways).
const baseline=await import('data:text/javascript;base64,'+execFileSync('git',
  ['show','e0b8d56:js/world2/roads.js']).toString('base64'));
const edges=r=>r.pts.slice(1).map((q,i)=>[r.pts[i],q]);
const highways=roads.filter(r=>r.cls==='freeway').flatMap(edges);
function closest([x,z],lines){
  let d=Infinity,angle;
  for(const [[a,b],[c,e]] of lines){
    const u=c-a,v=e-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    const l=(x-a-t*u)**2+(z-b-t*v)**2;
    if(l<d){d=l;angle=Math.atan2(v,u);}
  }
  return {d:Math.sqrt(d),angle};
}
const linksOf=(rows,link)=>rows.filter(r=>r.link===link);
const total=rs=>rs.reduce((s,r)=>s+lengthOf(r.pts),0);
gate('RC1',()=>{
  const access=roads.filter(r=>r.reason==='access');
  for(const r of access)console.log('residual',r.id,lengthOf(r.pts),Math.min(...r.pts.map(p=>closest(p,highways).d)));
  console.log('RC1',access.length,total(access));
  assert(access.length<=5||total(access)<=600,'access budget');
});
gate('RC2',()=>{
  for(const j of junctions.filter(j=>j.kind==='cross')){
    const d=closest([j.x,j.z],highways).d;
    console.log('town',j.id,dist(j.origin,[j.x,j.z]),d);
    assert(d>=110,j.id+' freeway distance '+d);
  }
  for(const r of roads.filter(r=>r.cls==='lane'&&r.from))
    assert(total(linksOf(roads,r.link))>=150||total(linksOf(baseline.ROADS2,r.link))<150,r.link);
});
gate('RC3',()=>{
  const bad=[];
  for(const j of junctions.filter(j=>j.kind==='interchange')){
    for(const r of roads.filter(r=>r.cls==='lane'&&j.roads.includes(r.id))){
      const pts=linksOf(roads,r.link).flatMap(s=>s.pts);
      if(r.to===j.id)pts.reverse();
      const [x,z]=pts[0],angle=p=>Math.atan2(p[1]-z,p[0]-x);
      const a=angle(pts[1]),edge=[x+42*Math.cos(a),z+42*Math.sin(a)];
      const deg=Math.acos(Math.abs(Math.cos(a-closest(edge,highways).angle)))*180/Math.PI;
      let straight=0;
      for(const p of pts.slice(1)){
        if(Math.abs(Math.sin(angle(p)-a))*dist(p,pts[0])>.01)break;
        straight=dist(p,pts[0]);
      }
      console.log('approach',j.id,r.id,deg,straight);
      if(deg<50||straight<60||r.reason==='access')bad.push(r.id);
    }
  }
  assert(!bad.length,bad.join(','));
});
gate('RC4',()=>{
  const n=junctions.find(j=>j.id==='I16'),at=meshModule.deckIndex(DECKS);
  assert.equal(n.roads.length,6,'I16 legs');
  assert.equal(at(n.x,n.z),3.2);
  assert.equal(roads.filter(r=>r.cls==='coast'&&n.roads.includes(r.id)).length,2);
  for(const id of n.roads){
    const r=structures.get(id);
    for(const p of r.pts.filter(p=>dist(p,[n.x,n.z])<=42))assert.equal(at(...p),3.2);
  }
  // Minimum distance of two closed segments is at an endpoint or intersection.
  const side=([[x,z],[u,v]],[a,b])=>(u-x)*(b-z)-(v-z)*(a-x);
  const segments=roads.flatMap(r=>edges(r).map(line=>{
    const [[x,z],[u,v]]=line,w=r.half+1.5;
    return {r,line,l:Math.min(x,u)-w,h:Math.max(x,u)+w,b:Math.min(z,v)-w,t:Math.max(z,v)+w};
  })).sort((a,b)=>a.l-b.l);
  const conflicts=new Set();
  for(let i=0;i<segments.length;i++){
    const a=segments[i],r=a.r;
    for(let j=i+1;j<segments.length&&segments[j].l<a.h;j++){
      const b=segments[j],s=b.r;
      if(r.cls===s.cls||a.b>=b.t||b.b>=a.t||r.over===s.id||s.over===r.id)continue;
      const shared=[r.from,r.to].find(id=>id&&(id===s.from||id===s.to));
      const hub=junctions.find(n=>n.id===shared);
      const crosses=a.line.every((p,k)=>side(a.line,b.line[k])*side(a.line,b.line[1-k])<0)&&
        side(b.line,a.line[0])*side(b.line,a.line[1])<0;
      const d=crosses?0:Math.min(...a.line.map(p=>closest(p,[b.line]).d),...b.line.map(p=>closest(p,[a.line]).d));
      if(d>=r.half+s.half+3)continue;
      if(hub&&[a,b].some(e=>e.line.some(p=>dist(p,[hub.x,hub.z])<=42)))continue;
      conflicts.add(r.id+'/'+s.id);
    }
  }
  assert(!conflicts.size,[...conflicts].join(','));
});
gate('RC6',()=>{
  const main=bakeTerrain({roads:baseline.ROADS2,junctions:baseline.JUNCTIONS});
  const oldWater=createWaterData(main).waterAt,newWater=createWaterData(baked).waterAt;
  let cells=0,max=0;
  for(let i=0;i<main.grid.length;i++)if(main.grid[i]!==baked.grid[i]){
    const x=GRID.x0+i%GRID.nx*GRID.step,z=GRID.z0+Math.floor(i/GRID.nx)*GRID.step;
    assert(!oldWater(x,z)&&!newWater(x,z),'water bed changed '+[x,z]);
    cells++;max=Math.max(max,Math.abs(main.grid[i]-baked.grid[i]));
    assert(base.grid[i]>=.5);
  }
  console.log('RC6',cells,max);
  assert(max<=Math.min(...Object.values(limits).map(v=>v[3])),'change vs main exceeds tightest A4 cap');
});
gate('RC5',()=>{
  const at=meshModule.deckIndex(DECKS);
  let seams=0,jump=0,slope=0;
  for(const d of spans)for(const end of [0,-1]){
    const p=d.pts.at(end),inside=d.pts.at(end?-2:1);
    for(const r of surfaced){
      const next=dist(p,r.pts[0])<1e-5?r.pts[1]:dist(p,r.pts.at(-1))<1e-5?r.pts.at(-2):null;
      if(!next)continue;
      const sample=(q,s)=>{
        const [x,z]=p.map((v,k)=>v+(q[k]-v)*s/dist(p,q));
        return at(x,z,d.y.at(end))??baked.heightAt(x,z);
      };
      jump=Math.max(jump,Math.abs(sample(inside,.01)-sample(next,.01)));
      slope=Math.max(slope,Math.abs(sample(inside,3)-d.y.at(end)+sample(next,3)-baked.heightAt(...p))/3);
      seams++;
    }
  }
  console.log('RC5',{seams,jump,slope});
  assert(seams&&jump<=.06&&slope<=.04);
});

// L2a-3b. RD1: the rail plan against an independent derivation from DECKS (own slab-edge
// offset, 0.05 m sampling with bisected run ends, own surface tests); RD6: lane/sidewalk graphs.
const railsPath='js/world2/rails.js', graphsPath='js/world2/graphs.js';
const railModule=existsSync(railsPath)?await import('../../js/world2/rails.js'):null;
const graphModule=existsSync(graphsPath)?await import('../../js/world2/graphs.js'):null;
const {DECKS:allDecks=[]}=existsSync(path)?await import('../../js/world2/roads.js'):{};
gate('RD1',()=>{
  assert(railModule,'missing js/world2/rails.js');
  const plan=railModule.planRails(allDecks,roads);
  const spansOnly=allDecks.filter(d=>d.kind!=='platform'),discs=allDecks.filter(d=>d.kind==='platform');
  const W=d=>d.half+.8;
  // Other drivable surfaces at the level of a point (flat-ended strips plus bend joints).
  function slab(d,x,y,z,w=W(d)) {
    for(let i=1;i<d.pts.length;i++){
      const [a,b]=d.pts[i-1],[u,v]=d.pts[i],l2=(u-a)**2+(v-b)**2,t=((x-a)*(u-a)+(z-b)*(v-b))/l2;
      if(t>=0&&t<=1&&Math.hypot(x-a-t*(u-a),z-b-t*(v-b))<w-.05&&(!d.y||Math.abs(y-d.y[i-1]-t*(d.y[i]-d.y[i-1]))<2.5))return true;
      if(i<d.pts.length-1&&Math.hypot(x-u,z-v)<w-.05&&(!d.y||Math.abs(y-d.y[i])<2.5))return true;
    }
    return false;
  }
  const atGrade=roads.filter(r=>!r.deck&&!r.needsDeck);
  const joined=d=>atGrade.filter(r=>[r.pts[0],r.pts.at(-1)].some(q=>[d.pts[0],d.pts.at(-1)].some(p=>dist(p,q)<1e-3)))
    .map(r=>({pts:r.pts.filter(q=>[d.pts[0],d.pts.at(-1)].some(p=>dist(p,q)<80)),half:r.half})).filter(r=>r.pts.length>1);
  function covered(self,x,y,z,roadsAt) {
    if(discs.some(p=>p!==self&&Math.hypot(x-p.pts[0][0],z-p.pts[0][1])<41.95&&Math.abs(y-p.y[0])<2.5))return true;
    if(spansOnly.some(d=>d!==self&&slab(d,x,y,z)))return true;
    return roadsAt.some(r=>slab({pts:r.pts},x,y,z,r.half));
  }
  function measure(points,self,roadsAt) {
    let total=0,prev=null,prevHit=null;
    const hit=p=>covered(self,p[0],p[1],p[2],roadsAt);
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.05));
      for(let k=i===1?0:1;k<=n;k++){
        const p=a.map((v,c)=>v+k/n*(b[c]-v)),h=hit(p);
        if(prev){
          let len=Math.hypot(p[0]-prev[0],p[2]-prev[2]);
          if(h!==prevHit){
            let lo=prev,hi=p;
            for(let q=0;q<12;q++){const m=lo.map((v,c)=>(v+hi[c])/2);if(hit(m)===prevHit)lo=m;else hi=m;}
            const part=Math.hypot(lo[0]-prev[0],lo[2]-prev[2]);
            len=prevHit?len-part:part;
          } else if(h) len=0;
          total+=len;
        }
        prev=p;prevHit=h;
      }
    }
    return total;
  }
  // Slab edge as the parapet rows in roadmesh: W along the neighbours' normal (no mitre).
  const edgeLine=(d,sign)=>d.pts.map((p,i)=>{
    const a=d.pts[Math.max(0,i-1)],b=d.pts[Math.min(d.pts.length-1,i+1)],l=dist(a,b);
    return [p[0]+sign*W(d)*(a[1]-b[1])/l,d.y[i],p[1]+sign*W(d)*(b[0]-a[0])/l];
  });
  let expected=0;const per={};
  for(const d of spansOnly){
    const roadsAt=joined(d);
    for(const sign of [-1,1]){
      const line=edgeLine(d,sign);
      const m=measure(line,d,roadsAt);expected+=m;per[d.id]=(per[d.id]||0)+m;
    }
  }
  for(const p of discs){
    const ring=[];
    for(let i=0;i<=4096;i++){const a=2*Math.PI*i/4096;ring.push([p.pts[0][0]+42*Math.cos(a),p.y[0],p.pts[0][1]+42*Math.sin(a)]);}
    const m=measure(ring,p,[]);expected+=m;per[p.id]=m;
  }
  console.log('RD1 rail length plan',plan.length.toFixed(2),'expected',expected.toFixed(2),'pieces',plan.pieces.length,'bodies',plan.groups.length);
  for(const id of Object.keys(per)) if(Math.abs((plan.perDeck[id]||0)-per[id])>.5) console.log('RD1 deck',id,(plan.perDeck[id]||0).toFixed(2),per[id].toFixed(2));
  assert(Math.abs(plan.length-expected)<=1,'rail length off by '+(plan.length-expected).toFixed(2));
  // Every rail centre point: on a deck edge or platform rim, never on another surface.
  let worst=0;const window_={};
  for(const {a,b,deck} of plan.pieces){
    const d=allDecks.find(d=>d.id===deck);
    for(let t=0;t<=1;t+=.25){
      const p=a.map((v,c)=>v+t*(b[c]-v));
      assert(!covered(d,p[0],p[1],p[2],d.kind==='platform'?[]:joined(d)),'rail across a surface at '+deck+' '+p.map(v=>v.toFixed(1)));
      const off=d.kind==='platform'?Math.abs(Math.hypot(p[0]-d.pts[0][0],p[2]-d.pts[0][1])-42):
        Math.min(...[-1,1].map(sign=>{const e=edgeLine(d,sign);return Math.min(...e.slice(1).map((q,i)=>{const s=e[i],l2=(q[0]-s[0])**2+(q[2]-s[2])**2,
          u=Math.max(0,Math.min(1,((p[0]-s[0])*(q[0]-s[0])+(p[2]-s[2])*(q[2]-s[2]))/l2));return Math.hypot(p[0]-s[0]-u*(q[0]-s[0]),p[2]-s[2]-u*(q[2]-s[2]));}));}));
      if(off>worst){worst=off;window_.at=[deck,p.map(v=>+v.toFixed(1))];}
    }
  }
  console.log('RD1 worst rail offset from the slab edge',worst.toFixed(3),JSON.stringify(window_.at));
  assert(worst<=.12,'rail away from the slab edge');
  // No rail on a non-deck road: every piece belongs to a deck span or a platform.
  assert(plan.pieces.every(p=>allDecks.some(d=>d.id===p.deck)));
  const RAIL=railModule.RAIL;
  assert(RAIL.thick===1&&RAIL.top===1.15&&RAIL.bottom===.3&&RAIL.load===120&&RAIL.hysteresis===20&&RAIL.max===100&&RAIL.friction===.1);
  assert(plan.pieces.every(({a,b})=>{const L=Math.hypot(b[0]-a[0],b[2]-a[2]);return L<=RAIL.straight+1e-6;}));
});
gate('RD6',()=>{
  assert(graphModule,'missing js/world2/graphs.js');
  const t=performance.now();
  const {LANE_GRAPH:L,SIDEWALK_GRAPH:S}=graphModule.buildGraphs();
  const bytes=JSON.stringify({LANE_GRAPH:L,SIDEWALK_GRAPH:S}).length;
  console.log('RD6 build ms',(performance.now()-t).toFixed(1),'lines',L.lines.length,'nodes',L.nodes.length,'walk lines',S.lines.length,'walk nodes',S.nodes.length,'bytes',bytes);
  assert(bytes<=600*1024,'graph JSON over 600 kB');
  const active=roads.filter(r=>!r.needsDeck||r.deck),len=p=>p.reduce((s,q,i)=>i?s+dist(q,p[i-1]):0,0);
  // Lines: one per lane band, deck flag and y on decks, none on an access gap.
  for(const r of roads.filter(r=>r.needsDeck&&!r.deck)) assert(!L.lines.some(l=>l.road===r.id),'lane on access gap '+r.id);
  for(const r of active){
    const lanes=cross[r.cls].filter(b=>b.kind==='lane'),mine=L.lines.filter(l=>l.road===r.id);
    assert.equal(mine.length,lanes.length,r.id);
    for(const l of mine){
      assert.equal(!!l.deck,!!r.deck,r.id+' deck flag');
      if(r.deck) assert(l.y.length===l.path.length && l.y.every(Number.isFinite));
    }
    const walks=S.lines.filter(l=>l.road===r.id);
    assert.equal(walks.length,r.cls==='freeway'?0:2,r.id+' sidewalks');
    for(const w of walks) assert(Math.abs(Math.abs(w.offset)-(r.half+1.5))<.01);
  }
  // Length per class vs ROADS2 (lanes x centre-line length) within 1 %.
  const by={};
  for(const r of active){by[r.cls]=by[r.cls]||[0,0];by[r.cls][0]+=len(r.pts)*cross[r.cls].filter(b=>b.kind==='lane').length;}
  for(const l of L.lines) by[l.cls][1]+=len(l.path);
  for(const [cls,[want,got]] of Object.entries(by)){console.log('RD6',cls,want.toFixed(0),got.toFixed(0));assert(Math.abs(got/want-1)<=.01,cls+' length');}
  // Ports at line ends; connections join an arriving line to a leaving line at the node.
  for(const n of L.nodes){
    for(const [i,s] of n.ports){const l=L.lines[i];assert(Math.abs(s)<1e-6||Math.abs(s-len(l.path))<.02,'port station');
      const end=s?l.path.at(-1):l.path[0];assert(dist(end,n.xz)<=40,'port far from node '+n.id);}
    for(const [a,b] of n.connections){assert(n.ports[a][1]>0&&n.ports[b][1]===0,'connection direction '+n.id);}
  }
  for(const j of junctions) assert(L.nodes.some(n=>n.id===j.id),'node for '+j.id);
  // One strongly connected component.
  const adj=L.lines.map(()=>[]),radj=L.lines.map(()=>[]);
  for(const n of L.nodes)for(const [a,b] of n.connections){adj[n.ports[a][0]].push(n.ports[b][0]);radj[n.ports[b][0]].push(n.ports[a][0]);}
  const reach=A=>{const s=new Set([0]),q=[0];while(q.length){const v=q.pop();for(const w of A[v])if(!s.has(w)){s.add(w);q.push(w);}}return s;};
  const f=reach(adj),r=reach(radj),strong=[...f].filter(x=>r.has(x)).length;
  console.log('RD6 strongly connected lines',strong,'/',L.lines.length);
  assert.equal(strong,L.lines.length,'lane graph not one component');
  // Lazy: index.js must not import graphs.js statically.
  assert(!/^import .*graphs\.js/m.test(readFileSync('js/world2/index.js','utf8')),'graphs.js imported at startup');
});
// T-032 L3-0 Capeside: the town's Node gates (TD1-TD4, TD9) run with this job.
gate('TD town_check.mjs',()=>execFileSync(process.execPath,['tools/world2/town_check.mjs'],{stdio:'inherit'}));
