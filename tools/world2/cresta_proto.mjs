// T-032 S2a-0h. Survey, profiles, PNG and corridor tests from #434, #432, #430, #428, #426, #424 and #421.
import {readFileSync,writeFileSync} from 'node:fs';
import {crc32,deflateSync} from 'node:zlib';
import * as C from '../../libs/cannon-es/cannon-es.js';
import {chunk} from '../../js/world2/chunks.js';
import {baseHeightFn,bakeTerrain} from '../../js/world2/terrain.js';
const variant=process.argv[2]??'H1';
const trial=process.argv.includes('--trial');
const {abs,min,max,hypot,cos,sin,atan2,PI}=Math;
const deg=180/PI;
const configs={H1:[4,12,132],H2:[6,16,166],H3:[8,20,200]};
if(!Object.hasOwn(configs,variant)) throw Error('Use H1, H2 or H3');
const [w,inner,outer]=configs[variant];
const k=trial ? .50 : .48,D1=trial?24:inner,D2=trial?84:outer;
const OX=+(process.env.OX??-1350),OZ=+(process.env.OZ??875);
const PL=(process.env.PLAN??'.004,260,45,.245,388,.16,200,85,36').split(',').map(Number);
const [initialRate,hold,ramp,fast,northR,slow,southR,topR,endR,r3=.15,r4=.15]=PL;
const PADY=(process.env.PADY??'').split(',').filter(Boolean).map(Number);
const transition=80;
const radial=(x,z)=>hypot(x-OX,z-OZ);
// Deck interval reference only. The target cone below is independent.
const G=r=>r<=59?256:
  r<=165?256-(53.5/106)*(r-59):r<=205?202.5-.15*(r-165):
  r<=360?196.5-(80.5/155)*(r-205):r<=405?116-.18*(r-360):107.9-.59*(r-405);
const P=[],turns=[],pads=[[OX,OZ,45,256]];
const spans=[];
let radius=radial(-735,700),theta=atan2(700-OZ,-735-OX),dir=-1;
function station(x,z,a,r,hair) {
  const q=P.at(-1),rho=radial(x,z);
  P.push({x,z,a,r,hair,width:hair?18:15,rho,g:G(rho),s:q?q.s+hypot(x-q.x,z-q.z):0});
}
// Use radius as independent variable. Integrate dθ/dr with a midpoint
// rule. Speed ramps preserve tangency between legs and their circular returns.
function leg(end,p,initial=p) {
  const start=radius,first=max(0,P.length-1),N=Math.ceil((start-end)/p*2);
  const step=(start-end)/N;
  const speed=d=>d<10?p+(initial-p)*(1-d/10):p;
  for(let k=0;k<=N;k++) {
    const d=k*step,u=speed(d),q=Math.sqrt(1-u*u);
    if(k) {
      const m=speed(d-step/2);
      theta+=dir*step*Math.sqrt(1-m*m)/m/(radius-step/2);
    }
    radius=start-d;
    const derivative=d<10?(p-initial)/10:0;
    const curvature=q/radius+derivative*u/q;
    if(k||!P.length) station(OX+radius*cos(theta),OZ+radius*sin(theta),
      theta+dir*Math.acos(-u),1/abs(curvature),false);
  }
  spans.push({first,last:P.length-1,kind:'leg'});
}
function pin(p) {
  const R=15,angle=Math.acos(p),q=sin(angle),mid=radius-R*q;
  const first=P.length-1,N=2*Math.ceil(R*angle*2);
  for(let i=1;i<=N;i++) {
    const a=PI/2-angle+2*angle*i/N;
    const u=mid+R*cos(a),v=dir*R*(sin(a)-p);
    station(OX+u*cos(theta)-v*sin(theta),OZ+u*sin(theta)+v*cos(theta),
      theta+dir*(a+PI/2),R,true);
  }
  const index=turns.length;
  if(index===0||index===1) {
    const seg=P.slice(first+1);const cx=seg.reduce((a,p)=>a+p.x,0)/seg.length,cz=seg.reduce((a,p)=>a+p.z,0)/seg.length;
    pads.push([cx,cz,30,PADY[index]??null]);
  }
  turns.push(first+N/2);
  spans.push({first,last:P.length-1,kind:'pin'});
  radius-=2*R*q;
  dir=-dir;
}
// Turtle planner (Claude prototype): entry arc around O, then commands.
let TX=-735,TZ=700,TA=-1.8478;
const TCMD=JSON.parse(process.env.TURTLE??'[]');
let spanFirst=0;
function tstep(ds,R,hair){
  const am=TA+ds/(2*R);TX+=ds*cos(am);TZ+=ds*sin(am);TA+=ds/R;
  station(TX,TZ,TA,abs(R),hair);
}
station(TX,TZ,TA,639,false);
function tarc(len,R,hair=false){const n=Math.ceil(len/(hair?.5:1));for(let i=0;i<n;i++)tstep(len/n,R,hair);}
// entry: follow the circle of radius |OI5| until x<=-905
if(process.env.ENTRY==='circle'){while(TX>-905)tstep(1,-639.4,false);}
else if(process.env.ENTRY){const [L0,Ra,turnDeg]=JSON.parse(process.env.ENTRY);tarc(L0,1e7);tarc(abs(Ra)*turnDeg/deg,Ra);}
else {const R0=-radial(-735,700);while(TX>-905)tstep(1,R0,false);}
const rampEnd=P.length-1;
for(const c of TCMD){
  if(c[0]==='arc') tarc(c[1],c[2]);
  else if(c[0]==='pin'){
    const [_,deg_,R,padY]=c;
    spans.push({first:spanFirst,last:P.length-1,kind:'leg'});
    const first=P.length-1;
    const len=abs(R)*deg_/deg; tarc(len,R,true);
    turns.push(first+Math.round((P.length-1-first)/2));
    spans.push({first,last:P.length-1,kind:'pin'});spanFirst=P.length-1;
    if(padY!==undefined){
      const seg=P.slice(first+1),cx=seg.reduce((u,p)=>u+p.x,0)/seg.length,cz=seg.reduce((u,p)=>u+p.z,0)/seg.length;
      pads.push([cx,cz,30,padY]);
    }
  }
}
spans.push({first:spanFirst,last:P.length-1,kind:'leg'});
for(const q of (process.env.BENCH??'').split(';').filter(Boolean)){const [x,z,y]=q.split(',').map(Number);pads.push([x,z,30,y]);}
if(process.env.PDUMP)writeFileSync(process.env.PDUMP,JSON.stringify({P:P.map(p=>[p.x,p.z,NaN,0,0]),pads}));

// Project feasible intervals in both directions before the candidate
// surface is constructed. Both edges always use the same horizontal deck.
const length=P.at(-1).s;
function original(p) {
  const {x,z,a,width}=p,dx=width/2*sin(a),dz=width/2*cos(a);
  return [baseHeightFn(x,z),baseHeightFn(x-dx,z+dz),baseHeightFn(x+dx,z-dz)];
}
const E=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
function permit(x,z) {
  const north=400+60*E(-1240,-1120,x);
  const box=E(-1450,-1390,x)*E(-905,-965,x)*E(north,north+60,z)*E(1282,1222,z);
  if(!box) return 0;
  const r=hypot(x+1120,z-720),angle=atan2(z-720,x+1120);
  const vista=E(350,410,r)*E(700,640,r)*E(.46,.66,angle)*E(1.64,1.44,angle);
  return box*(1-vista);
}
const VC=[-1120,720];
function inVista(x,z){const r=hypot(x-VC[0],z-VC[1]),a=atan2(z-VC[1],x-VC[0]);return r>=410&&r<=640&&a>=.66&&a<=1.44;}
function inR(x,z){return x>=-1450&&x<=-905&&z>=400&&z<=1282&&!inVista(x,z);}
const BS=[];
{const add=(x,z)=>{if(x<-1380)return;BS.push({x,z,y:baseHeightFn(x,z),boundary:true});};
 for(let x=-1380;x<=-905;x+=4)add(x,400);
 const ZE=+(process.env.ZE??950);
 for(let z=404;z<=ZE;z+=4)if(!inVista(-905,z))add(-905,z);
}
// keep boundary stations away from the entry crossing (deck follows ground there)
const BSnear=(p,d)=>BS.some(b=>hypot(b.x-p.x,b.z-p.z)<d);
for(const p of P) {
  p.lo=-1e9; p.hi=1e9;
  if(p.x>-905) {
    const [c,l,r]=p.original=original(p),limit=p.hair?5:4;
    p.lo=max(p.lo,c-3,l-limit,r-limit);
    p.hi=min(p.hi,c+3,l+limit,r+limit);
  }
}
{const entry=P.filter(p=>p.x>-905);for(let i=BS.length-1;i>=0;i--)if(entry.some(p=>hypot(p.x-BS[i].x,p.z-BS[i].z)<40))BS.splice(i,1);}
const I9=[-1420,-200];
const north=ridge([I9,[-1350,-490],[-1290,-690],[-1380,-930],[-1160,-1000],[-920,-1090],[-640,-1180]],40);
function chain(line) {
  for(let i=1;i<line.length;i++) {
    const p=line[i],q=line[i-1];
    p.s=q.s+hypot(p.x-q.x,p.z-q.z);
  }
}
chain(north);
profile(north,baseHeightFn);
const {rows:northRows,...northEntry}=entryStats(north);
// Tangent circular splines. Keep exact chainage, heading and radius at each station.
function path() {
  const points=[];
  let length=0;
  function segment(span,r,hair,at) {
    const count=Math.ceil(span/1);
    for(let i=points.length?1:0;i<=count;i++) {
      const [x,z,a]=at(i/count);
      points.push({x,z,a,r,hair,width:hair?18:15,s:length+span*i/count});
    }
    length+=span;
  }
  function arc(x,z,r,a,sweep,hair=false) {
    segment(abs(sweep)*r,r,hair,t=>{
      const b=a+t*sweep;
      return [x+r*cos(b),z+r*sin(b),b+Math.sign(sweep)*PI/2];
    });
  }
  function line([x,z],[u,v]) {
    segment(hypot(u-x,v-z),Infinity,false,t=>[x+(u-x)*t,z+(v-z)*t,atan2(v-z,u-x)]);
  }
  return {points,arc,line};
}
// Fillet the ridge control polygon with tangent, fixed-radius bends.
function ridge(controls,r) {
  const p=path();
  let last=controls[0];
  for(let i=1;i<controls.length-1;i++) {
    const [x,z]=controls[i],[u,v]=controls[i-1],[w,t]=controls[i+1];
    const a=atan2(z-v,x-u),b=atan2(t-z,w-x);
    const turn=atan2(sin(b-a),cos(b-a)),side=Math.sign(turn);
    const trim=r*Math.tan(abs(turn)/2);
    const X=x-trim*cos(a),Z=z-trim*sin(a);
    if((X-last[0])*cos(a)+(Z-last[1])*sin(a)<0 || trim>hypot(w-x,t-z)) throw Error('fillet overlap');
    p.line(last,[X,Z]);
    p.arc(X-side*r*sin(a),Z+side*r*cos(a),r,a-side*PI/2,turn);
    last=[x+trim*cos(b),z+trim*sin(b)];
  }
  p.line(last,controls.at(-1));
  return p.points;
}

// Smallest uniform extra cut allowance (when endpoints permit) for a 12% profile with fixed endpoints.
// Lower cones propagated in both directions give the least feasible deck.
function profile(P,h,endY) {
  for(const p of P) {
    const {x,z,a,hair}=p, w=p.width/2, limit=hair?5:4;
    p.ground=h(x,z);
    p.left=h(x-w*sin(a),z+w*cos(a));
    p.right=h(x+w*sin(a),z-w*cos(a));
    p.lo=max(p.left,p.right)-limit;
    p.hi=min(p.left,p.right)+limit;
  }
  const start=P[0],end=P.at(-1);
  if(endY!==undefined) end.ground=endY;
  for(const [list,step] of [[P,1],[P,-1]]) {
    let prev;
    for(let i=step>0?0:list.length-1;list[i];i+=step) {
      const p=list[i];
      if(prev) {
        const dy=.12*abs(p.s-prev.s);
        p.lo=max(p.lo,prev.lo-dy);
        p.hi=min(p.hi,prev.hi+dy);
      }
      prev=p;
    }
  }
  let extra=0;
  for(const p of P) {
    const reach0=.12*p.s,reach1=.12*(end.s-p.s);
    p.floor=max(start.ground-reach0,end.ground-reach1);
    p.ceil=min(start.ground+reach0,end.ground+reach1);
    extra=max(extra,(p.lo-p.hi)/2,p.floor-p.hi,p.lo-p.ceil);
  }
  // Midpoint of the upper and lower feasible envelopes. If endpoints alone
  // exceed grade, show their linear connection and fail the actual grade.
  for(const p of P) p.y=p.floor>p.ceil+1e-8 ?
    start.ground+(end.ground-start.ground)*p.s/end.s :
    (max(p.floor,p.lo-extra)+min(p.ceil,p.hi+extra))/2;
  return extra;
}
// Tighten both endpoint intervals under all planar difference bounds.
// Repeat grade propagation and the complete spatial pass to closure.
function tighten(line) {
  for(let pass=0;pass<50;pass++) {
    let change=0;
    function relax(a,b,cap) {
      const lo=max(a.lo,b.lo-cap),hi=min(a.hi,b.hi+cap);
      change=max(change,lo-a.lo,a.hi-hi);
      a.lo=lo; a.hi=hi;
    }
    for(let i=0;i<line.length;i++) {
      const a=line[i];
      for(let j=0;j<i;j++) {
        const b=line[j],dx=a.x-b.x,dz=a.z-b.z;
        const d=designK*Math.sqrt(dx*dx+dz*dz);
        if(abs(a.lo-b.lo)<=d&&abs(a.hi-b.hi)<=d) continue;
        relax(a,b,d); relax(b,a,d);
      }
    }
    for(const step of [1,-1]) {
      for(let i=step>0?1:line.length-2;line[i];i+=step) {
        const a=line[i],b=line[i-step];
        relax(a,b,.12*abs(a.s-b.s));
      }
    }
    for(const p of line) if(p.lo>p.hi+1e-8) throw Error(JSON.stringify(p));
    if(change<1e-8) return;
  }
  throw Error('Constraint closure failed');
}
// Join at the first convergence, before the old near-crossing.
// Only the approach is new geometry. The ascent is stored once.
const tie=0,t=P[0];
const designK=.4799;
function reach(p,[x,z,r,y]) {
  if(y===null) return [-1e9,1e9];
  const d=hypot(max(0,abs(p.x-x)-r),max(0,abs(p.z-z)-r));
  if(d<=.51) return [y,y];
  return [y-designK*d,y+designK*d];
}
// Solve the adjacent grade intervals with the distances to the
// entire closed squares, including the edge between pad samples.
function solve(line,start,end) {
  if(line===P) for(const p of line) if(inR(p.x,p.z)) for(const b of BS) {
    const d=designK*hypot(p.x-b.x,p.z-b.z);
    p.lo=max(p.lo,b.y-d); p.hi=min(p.hi,b.y+d);
  }
  for(const p of line) {
    for(const pad of pads) {
      const [lo,hi]=reach(p,pad);
      p.lo=max(p.lo,lo); p.hi=min(p.hi,hi);
    }
  }
  for(const [p,y] of [[line[0],start],[line.at(-1),end]]) {
    p.lo=max(p.lo,y); p.hi=min(p.hi,y);
  }
  for(const step of [1,-1]) {
    for(let i=step>0?1:line.length-2;line[i];i+=step) {
      const p=line[i],q=line[i-step],dy=.12*abs(p.s-q.s);
      p.lo=max(p.lo,q.lo-dy); p.hi=min(p.hi,q.hi+dy);
    }
  }
  const conflict=line.reduce((p,q)=>q.lo-q.hi>p.lo-p.hi?q:p);
  if(conflict.lo>conflict.hi+1e-8) throw Error(JSON.stringify(conflict));
  if(line===P) tighten(line);
  for(const p of line) p.y=p.lo+(+(process.env.LAMBDA??.5))*(p.hi-p.lo);
  if(line===P&&process.env.TAUT){ // taut profile inside the closed intervals
    const lastE=line.findIndex(p=>p.x<=-905);for(let it=0;it<+(process.env.TAUT);it++)for(let i=1;i<lastE;i++){const p=line[i];
      const a=line[i-1],b=line[i+1],u=(p.s-a.s)/(b.s-a.s);p.y=min(p.hi,max(p.lo,a.y+u*(b.y-a.y)));}
  }
}
solve(P,P[0].original[0],256);
let grade=0,rise=0,deviation=0;
for(const [i,p] of P.entries()) {
  deviation=max(deviation,abs(p.y-p.g));
  if(i) {
    const q=P[i-1],dy=abs(p.y-q.y);
    grade=max(grade,100*dy/(p.s-q.s));
    rise+=dy;
    p.progress=(q.rho-p.rho)/(p.s-q.s);
    if(abs(atan2(sin(p.a-q.a),cos(p.a-q.a)))>(p.s-q.s)/15+.001) throw Error('tangent');
  }
}
const legs=spans.map(({first,last,kind})=>{
  const rates=P.slice(first+1,last+1).map(p=>p.progress);
  // §0d allows the first leg to start slower. Show its full range
  // as well as the minimum after the initial rate transition.
  const cruiseMin=min(...rates.slice(first===0?rampEnd:0));
  const ends=[P[first],P[last]].map(p=>[p.s,p.rho,p.y,p.g]);
  return {kind,ends,cruiseMin,minRate:min(...rates),maxRate:max(...rates),
    meanRate:(P[first].rho-P[last].rho)/(P[last].s-P[first].s),
    deviation:max(...P.slice(first,last+1).map(p=>abs(p.g-p.y)))};
});
const benches=pads.slice(1).map(([x,z,r,y])=>{
  const rho=radial(x,z);
  return {rho,y,delta:abs(y-G(rho)),required:256-.55*(rho-45-r)};
});
const mean=100*rise/length;
const turnPlacement=P.every(p=>!p.hair||p.x<=-905);
function entryStats(line) {
  const rows=line.filter(p=>p.x>-905).map(p=>{
    const [c,l,r]=p.original??original(p);
    return {s:p.s,x:p.x,z:p.z,width:p.width,deck:p.y,c,l,r};
  });
  const worst=k=>max(0,...rows.map(p=>abs(p.deck-p[k])));
  const pass=rows.every(p=>abs(p.deck-p.c)<=3+1e-8&&
    max(abs(p.deck-p.l),abs(p.deck-p.r))<=(p.width===18?5:4)+1e-8);
  return {count:rows.length,center:worst('c'),left:worst('l'),right:worst('r'),pass,rows};
}
const {rows,...entry}=entryStats(P);
const conflict=P.reduce((p,q)=>q.lo-q.hi>p.lo-p.hi?q:p);
const intervalGap=max(0,conflict.lo-conflict.hi);
const feasible=turnPlacement && northEntry.pass && entry.pass && intervalGap<=1e-8 && length>=2000 && length<=3200 &&
  grade<=12+1e-8 && mean<=10;
const bbox=[min(...P.map(p=>p.x)),max(...P.map(p=>p.z)),min(...P.map(p=>p.z))];
if(process.env.PDUMP)writeFileSync(process.env.PDUMP,JSON.stringify({P:P.map(p=>[p.x,p.z,p.y,p.lo,p.hi]),pads}));
console.log(JSON.stringify({bbox,variant,feasible,turnPlacement,entry,intervalGap,at:conflict.s,northEntry,length,grade,mean,deviation,legs,benches,pads,pins:turns.map(i=>P[i])}));
console.log(JSON.stringify({route:'summit',original:rows}));
console.log(JSON.stringify({route:'north',original:northRows}));
if(!feasible) process.exitCode=1;
if(!feasible||process.argv.includes('--plan')) {
  await new Promise(resolve=>process.stdout.write('',resolve));
  process.exit(process.exitCode??0);
}
// Ascending chord chainage. Add exact endpoints and the common tie as
// anchors so both routes constrain the identical shared ascent.
function resample(line,spacing=1) {
  const samples=[];
  let j=1;
  for(let s=0;s<line.at(-1).s;s+=spacing) {
    while(line[j].s<s) j++;
    const p=line[j-1],q=line[j],u=(s-p.s)/(q.s-p.s);
    samples.push({x:p.x+u*(q.x-p.x),z:p.z+u*(q.z-p.z),y:p.y+u*(q.y-p.y),s});
  }
  samples.push(line.at(-1));
  return samples;
}
// The shared ascent reuses the summit lattice, starting with the exact
// tie. Distinct road groups have no distance floor, even at junctions.
const summit=resample(P).filter(p=>inR(p.x,p.z)),branch=resample(north);
const groups={summit,north:branch};
const roads=[...summit,...branch];
function onPad(x,z,[a,b,r,y]) {
  const snap=d=>min(r,max(-r,Math.round(d)));
  return {x:a+snap(x-a),z:b+snap(z-b),y};
}
function certificate(A,B=A,floor=0) {
  let ratio=-1,witness;
  function check(a,b) {
    const dx=a.x-b.x,dz=a.z-b.z,dy=abs(a.y-b.y),d2=max(floor,dx*dx+dz*dz);
    if(d2===0&&dy===0) return;
    if(ratio<0||dy*dy>ratio*ratio*d2) {
      ratio=dy/Math.sqrt(d2);
      witness=[a,b].map(({x,z,y})=>[x,z,y]);
    }
  }
  for(let i=0;i<A.length;i++) {
    const a=A[i];
    if(B.pad) check(a,onPad(a.x,a.z,B.pad));
    else for(let j=A===B?i+1:0;j<B.length;j++) check(a,B[j]);
  }
  return {ratio,witness};
}
function reportPairs() {
  const pairs={},exact={};
  const names=Object.keys(groups);
  for(const [i,name] of names.entries()) {
    const line=groups[name];
    pairs[name]=certificate(line,line,1);
    exact[name]=certificate(line);
    for(const other of names.slice(i+1)) pairs[name+'-'+other]=certificate(line,groups[other]);
    for(const [j,pad] of pads.entries()) pairs[name+'-pad'+j]=certificate(line,{pad});
  }
  for(const [j,pad] of pads.entries()) for(let i=0;i<j;i++) {
    // Nearest square-lattice coordinates separate into x and z.
    const p=onPad(pad[0],pad[1],pads[i]);
    pairs['pads'+i+j]=certificate([p],{pad});
  }
  const largest=set=>max(...Object.values(set).map(c=>c.ratio));
  const minimum=largest(pairs),physical=max(minimum,largest(exact));
  return {pairs,exact,minimum,physical,nonempty:physical<=k};
}
const contacts=pads.filter(q=>q[3]!==null).map(([x,z,r,y])=>{
  const inside=p=>max(abs(p.x-x),abs(p.z-z))<=r;
  const dense=P.filter(inside),nodes=roads.filter(inside);
  if(!nodes.length&&!dense.length) return {count:0,y};
  if(!nodes.length||[...dense,...nodes].some(p=>abs(p.y-y)>1e-8))
    throw Error('Road must enter square at pad elevation');
  return {count:nodes.length,first:dense[0].s,last:dense.at(-1).s,y};
});
const cert=reportPairs();
cert.contacts=contacts;
console.log(JSON.stringify({variant,k,w,D1,D2,cert}));
if(!(cert.physical<=.48&&cert.nonempty)) process.exitCode=1;
if(process.exitCode||process.argv.includes('--pairs')) {
  await new Promise(resolve=>process.stdout.write('',resolve));
  process.exit(process.exitCode??0);
}
// Load the identical S1 module with only the local Palma bed amendment.
const src=readFileSync(new URL('../../js/world2/terrain.js',import.meta.url),'utf8')
  .replace('const bed=', 'let bed=')
  .replace('return bed+',`bed+=(44-18*ease(-886,-874,x)-bed)*ease(-946,-886,x)*ease(-814,-874,x)*ease(72,12,d);
  return bed+`)+'\nexport {offshore,ease};';
const {offshore,ease,baseHeightFn:ledge}=await import('data:text/javascript,'+encodeURIComponent(src));
// A range is contiguous in station index or along one grid row. Detail
// records retain every measured coordinate, even for isolated violations.
const failures=new Map();
function zone(x,z,hair=false) {
  if(x>-905) return 'entry';
  if(hair||pads.slice(1).some(([a,b,r])=>abs(x-a)<=r&&abs(z-b)<=r)) return 'hairpin pad';
  if(radial(x,z)<=100) return 'summit area';
  return 'mid-route';
}
function fail(route,gate,area,id,step,limit,s,x,z,value,offset=0,heading=0) {
  const key=[route,gate,area,limit].join('/');
  if(!failures.has(key)) failures.set(key,[]);
  const list=failures.get(key);
  let run=list.at(-1);
  if(!run||abs(id-run.last-step)>1e-6||(['ring-slope','ring-step','band','unchanged','step','curvature','lookup','collider','pad-range'].includes(gate)&&z!==run.end[1])) {
    run={route,gate,area,limit,from:s,to:s,start:[x,z],peak:value,points:[]};
    list.push(run);
  }
  run.from=min(run.from,s); run.to=max(run.to,s);
  run.last=id; run.end=[x,z]; run.peak=max(run.peak,value);
  run.points.push([s,x,z,value,offset,x-offset*sin(heading),z+offset*cos(heading)]);
}
// The failure map uses the nearest dense road station. Keep original
// order for ties while pruning distant subtrees with their XZ boxes.
const indexes=new WeakMap();
function cellFailure(route,gate,line,x,z,value,limit,spacing) {
  if(!indexes.has(line)) indexes.set(line,tree(line.map(({x,z,y,s,hair},i)=>({x,z,y,s,hair,i}))));
  let nearest,best=Infinity;
  function visit(n) {
    const dx=max(0,n.x0-x,x-n.x1),dz=max(0,n.z0-z,z-n.z1);
    if(dx*dx+dz*dz>best) return;
    if(n.points) {
      for(const p of n.points) {
        const d=(p.x-x)**2+(p.z-z)**2;
        if(d<best||(d===best&&p.i<nearest.i)) {best=d;nearest=p;}
      }
    } else if((n.axis==='x'?x:z)<n.split) {
      visit(n.left); visit(n.right);
    } else {
      visit(n.right); visit(n.left);
    }
  }
  visit(indexes.get(line));
  const area=zone(x,z,nearest.hair&&best<=81);
  fail(route,gate,area,x,spacing,limit,nearest.s,x,z,value);
}
function emitMap() {
  for(const runs of failures.values()) for(const {last,...run} of runs)
    console.log(JSON.stringify({failure:run}));
}
function vistaDistance(x,z) {
  const angle=atan2(z-720,x+1120), r=hypot(x+1120,z-720);
  return max(410-r,r-640,(.66-angle)*450,(angle-1.44)*450);
}
function survey(h,pads) {
  const slopes=[],protectedMap={};
  function protect(name,x,z,d,limit) {
    if(d<=limit) return;
    const runs=protectedMap[name]??=[];
    let r=runs.at(-1);
    if(!r||r[0]!==z||r[2]+4!==x) {
      r=[z,x,x,d,x]; runs.push(r);
    }
    r[2]=x;
    if(d>r[3]) { r[3]=d; r[4]=x; }
  }
  let unchanged=0,excess=0,changed=0;
  let worstCurve,worstStep,peakX,peakZ,peak=-Infinity, high=0, veryHigh=0, cliffs=0, steep=0, steps=0, worst=0;
  let vista=0,park=0,north=0,suburb=0,edge=-Infinity,curve=0,bleed=0;
  for(let z=-1664;z<=1664;z+=4) {
    edge=max(edge,h(-845,z));
    for(let x=-1664;x<=1664;x+=4) {
      const y=h(x,z), d=abs(y-baseHeightFn(x,z));
      if(vistaDistance(x,z)<=0) { vista=max(vista,d); protect('vista',x,z,d,0); }
      if(hypot(x+620,z-560)<=170) { park=max(park,d); protect('park',x,z,d,0); }
      if(z<=220) { suburb=max(suburb,d); protect('suburb',x,z,d,0); }
      // Compare the massif alone north of the envelope, excluding the prescribed bed edit.
      if(z<=400) { north=max(north,abs(y-ledge(x,z))); protect('north',x,z,abs(y-ledge(x,z)),0); }
      if(x> -905 && z>=460) { bleed=max(bleed,d); protect('bleed',x,z,d,0); }
      if(x< -1450 || x> -845 || z<460 || z>1282 || offshore(x,z)) continue;
      if(y>peak) { peak=y; peakX=x; peakZ=z; }
      if(y>100) high++;
      if(y>150) veryHigh++;
      const cliff=cliffFlag(x,z);
      const e=h(x+4,z),w=h(x-4,z),s=h(x,z+4),n=h(x,z-4);
      const slope=hypot(e-w,s-n)/8;
      if(y>20) {
        slopes.push(slope);
        if(cliff) cliffs++;
        else if(slope>.6) steep++;
      }
      if(!cliff) {
        for(const [dx,dz,value] of [[4,0,e],[0,4,s],[-4,0,w],[0,-4,n]]) {
          const step=abs(value-y),other=baseHeightFn(x+dx,z+dz);
          if(d>.05||abs(other-value)>.05) {
            changed++;
            if(step>worst) { worst=step; worstStep=[x,z]; }
            if(step>2.4) {
              steps++;
              cellFailure('terrain','step',P,x,z,step,2.4,4);
            }
          } else {
            const delta=step-abs(other-baseHeightFn(x,z));
            excess=max(delta,excess);
            if(delta>1e-9) {
              unchanged++;
              cellFailure('terrain','unchanged',P,x,z,delta,0,4);
            }
          }
        }
      }
    }
  }
  const surface=h;
  if(process.env.DUMP){const out=[];for(let z=-1300;z<=1350;z+=8){const row=[];for(let x=-1520;x<=-560;x+=8)row.push(+surface(x,z).toFixed(1));out.push(row)}writeFileSync(process.env.DUMP,JSON.stringify(out));}
  const ranges=pads.map(([a,b,r])=>{
    const cache=new Map();
    function h(x,z) {
      const key=Math.round(x-a)*1024+Math.round(z-b);
      if(!cache.has(key)) cache.set(key,surface(x,z));
      return cache.get(key);
    }
    let lo=Infinity,hi=-Infinity;
    for(let j=-r-transition;j<=r+transition;j++) for(let i=-r-transition;i<=r+transition;i++) {
      const x=a+i,z=b+j,y=h(x,z);
      if(max(abs(i),abs(j))<=r) { lo=min(lo,y); hi=max(hi,y); }
      else {
        const xx=h(x-1,z)+h(x+1,z)-2*y,zz=h(x,z-1)+h(x,z+1)-2*y;
        const xz=(h(x+1,z+1)+h(x-1,z-1)-h(x-1,z+1)-h(x+1,z-1))/4;
        const curvature=(abs(xx+zz)+hypot(xx-zz,2*xz))/2;
        if(curvature>.05) cellFailure('terrain','curvature',P,x,z,curvature,.05,1);
        if(curvature>curve) { curve=curvature; worstCurve=[x,z]; }
      }
    }
    // Locate flatness violations relative to the highest point of
    // the pad. The largest deficit equals the full range.
    if(hi-lo>1.5) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) {
      const x=a+i,z=b+j,deficit=hi-h(x,z);
      if(deficit>1.5) cellFailure('terrain','pad-range',P,x,z,deficit,1.5,1);
    }
    return hi-lo;
  });
  slopes.sort((a,b)=>a-b);
  const N=slopes.length;
  return {protectedMap,unchanged,excess,changed,worstCurve,worstStep,peak,padHeight:pads[0][3],peakX,peakZ,area:high*.000016,area150:veryHigh*.000016,median:slopes[N>>1],
    p90:slopes[Math.floor(.9*N)],steep:100*steep/(N-cliffs),steps,worst,cliff:100*cliffs/N,
    plateau:ranges[0],bench1:ranges[1],bench2:ranges[2],curve,vista,park,suburb,north,bleed,
    edge,source:h(-1080,380),drop:h(-886,362)-h(-874,362),run:12};
}

function measure(P,h,name) {
  const last=P.at(-1),length=last.s;
  const turns=[],fallRanges=[];
  let worstCross,worstEdge,worstExempt,exemptCross=0,edge=0,cross=0,grade=0,rise=0,bends=0,hairRadius=Infinity,radius=Infinity;
  let left=0,right=0,padLeft=0,padRight=0,wall=0,fall=0,run=0,heading=Infinity;
  for(let i=0;i<P.length;i++) {
    const p=P[i],q=P[i-1]||p,{x,z,a,s,hair,r}=p,ds=s-q.s;
    if(i && abs(atan2(sin(a-q.a),cos(a-q.a)))>ds/15+.001) throw Error('heading discontinuity '+s);
    if(i) grade=max(grade,100*abs(p.y-q.y)/ds);
    rise+=abs(p.y-q.y);
    const L=abs(p.y-p.left),R=abs(p.y-p.right);
    const area=zone(x,z,hair),limit=5;
    if(L>limit) fail(name,'left',area,i,1,limit,s,x,z,L,p.width/2,a);
    if(R>limit) fail(name,'right',area,i,1,limit,s,x,z,R,-p.width/2,a);
    let transverse=0,wallSlope=0,crossAt,wallAt;
    if(max(L,R)>edge) { edge=max(L,R); worstEdge=[x,z,s]; }
    if(hair) {
      if(!q.hair) {
        let sweep=0;
        for(let j=i;P[j]?.hair;j++) sweep+=(P[j].s-P[j-1].s)/P[j].r;
        turns.push(sweep*deg);
        if(sweep*deg>=150) bends++;
      }
      hairRadius=min(hairRadius,r);
      padLeft=max(padLeft,L); padRight=max(padRight,R);
    } else {
      radius=min(radius,r);
      left=max(left,L); right=max(right,R);
    }
    // Sample transverse sections of the 20 m buffer and the local fall line.
    for(let d=0;d<=25;d++) {
      let steep=false;
      for(const k of d?[-d,d]:[0]) {
        const u=x-k*sin(a),v=z+k*cos(a);
        const gx=(h(u+2,v)-h(u-2,v))/4,gz=(h(u,v+2)-h(u,v-2))/4;
        const slope=hypot(gx,gz);
        if(!d) {
          run=slope>1e-8 && abs(gx*cos(a)+gz*sin(a))>=cos(12/deg)*slope ? run+ds : 0;
          if(run>60) {
            const last=fallRanges.at(-1);
            if(last&&abs(last.to-q.s)<1e-6) Object.assign(last,{to:s,end:[x,z],run});
            else fallRanges.push({from:s-run,to:s,end:[x,z],run});
          }
          fall=max(fall,run);
        }
        const lateral=abs(gz*cos(a)-gx*sin(a));
        // s9.2 item 6 (D-315): cross slope is measured on modified ground only;
        // samples whose four gradient points equal the original (|h-ledge|<=0.05) are exempt.
        if([[2,0],[-2,0],[0,2],[0,-2]].every(([du,dv])=>abs(h(u+du,v+dv)-ledge(u+du,v+dv))<=.05)) {
          if(lateral>exemptCross) { exemptCross=lateral; worstExempt=[u,v,s,k]; }
          if(d<=20&&slope>wallSlope) { wallSlope=slope; wallAt=k; }
          if(d<=20 && slope>.55) steep=true;
          continue;
        }
        if(lateral>transverse) { transverse=lateral; crossAt=k; }
        if(d<=20&&slope>wallSlope) { wallSlope=slope; wallAt=k; }
        if(lateral>cross) { cross=lateral; worstCross=[u,v,s,k]; }
        if(d<=20 && slope>.55) steep=true;
      }
      if(steep) p.wall=true;
    }
    if(transverse>.5) fail(name,hair?'cross-hairpin':'cross-ordinary',area,i,1,.5,s,x,z,transverse,crossAt,a);
    if(p.wall) {
      wall+=ds;
      fail(name,'wall',area,i,1,.55,s,x,z,wallSlope,wallAt,a);
    }
    if(s+120<=length) {
      let lo=0,hi=0,b=0;
      for(let j=i+1;j<P.length;j++) {
        const da=P[j].a-P[j-1].a;
        b+=atan2(sin(da),cos(da))*min(1,(s+120-P[j-1].s)/(P[j].s-P[j-1].s));
        lo=min(lo,b); hi=max(hi,b);
        if(P[j].s>=s+120) break;
      }
      if((hi-lo)*deg<heading){heading=(hi-lo)*deg;p.__h=1;globalThis.__headingAt=[s,x,z];}
    }
  }
  return {headingAt:globalThis.__headingAt,turns,fallRanges,exemptCross,worstExempt,worstCross,worstEdge,cross,length,sinuosity:length/hypot(last.x-P[0].x,last.z-P[0].z),heading,bends,
    hairRadius,radius,grade,avg:100*rise/length,left,right,padLeft,padRight,
    wall:wall*100/length,fall};
}
// RGB PNG with an overview at 4 m/px and a detail at 1.5 m/px.
function draw(h,pads,routes) {
  const W=930,H=680,stride=3*W+1,raw=Buffer.alloc(stride*H);
  function view(left,width,x0,z0,scale) {
    function dot(i,j,color,r=0) {
      for(let u=i-r;u<=i+r;u++) for(let v=j-r;v<=j+r;v++) {
        if(u<0||u>=width||v<0||v>=H||(u-i)**2+(v-j)**2>r*r) continue;
        raw.set(color,v*stride+1+3*(left+u));
      }
    }
    let prev;
    const above=[];
    const bands=[[0,188,203,156],[80,102,163,125],[150,84,123,106],
      [220,181,154,115],[300,255,247,223]];
    for(let j=0;j<H;j++) for(let i=0;i<width;i++) {
      const x=x0+i*scale,z=z0+j*scale,y=h(x,z);
      const w=i?prev:h(x-scale,z),n=j?above[i]:h(x,z-scale);
      prev=above[i]=y;
      let color=[35,78,99];
      if(y>=0) {
        const k=bands.findIndex(b=>b[0]>y),a=bands[k-1],b=bands[k];
        const light=1+.24*Math.tanh((2*y-w-n)/scale);
        const line=[w,n].some(v=>Math.floor(v/20)!==Math.floor(y/20));
        color=[1,2,3].map(t=>min(255,(a[t]+(b[t]-a[t])*(y-a[0])/(b[0]-a[0]))*light*(line ? .67 : 1)));
      }
      if(abs(x+905)<scale && j%10<5) color=[255,255,244];
      if(scale<2) for(const [a,b,r] of pads)
        if(abs(max(abs(x-a),abs(z-b))-r)<1) color=[255,255,244];
      dot(i,j,color);
    }
    const pin=(x,z,color,r)=>dot(Math.round((x-x0)/scale),Math.round((z-z0)/scale),color,r);
    for(const [key,{P}] of Object.entries(routes)) {
      for(const outline of [true,false]) for(const {x,z} of P)
        pin(x,z,outline?[26,35,45]:key==='summit'?[255,196,58]:[119,241,255],outline?3:2);
      for(const p of [P[0],P.at(-1)]) {
        pin(p.x,p.z,[26,35,45],6); pin(p.x,p.z,[255,246,218],4);
      }
    }
    for(let i=20;i<=20+300/scale;i++) dot(i,H-20,[255,255,255],1);
  }
  view(0,265,-1580,-1350,4);
  view(270,660,-1530,310,1.5);
  png('horseshoe.png',W,H,raw);
}
function png(file,W,H,raw) {
  function chunk(type,data) {
    const b=Buffer.alloc(data.length+12);
    b.writeUInt32BE(data.length); b.write(type,4); data.copy(b,8);
    b.writeUInt32BE(crc32(b.subarray(4,-4)),b.length-4);
    return b;
  }
  const header=Buffer.from([0,0,0,0,0,0,0,0,8,2,0,0,0]);
  header.writeUInt32BE(W); header.writeUInt32BE(H,4);
  writeFileSync(new URL(file.replace('.png','-'+variant+'.png'),import.meta.url),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}

function gates(t,routes) {
  const result={peakOnPad:abs(t.peakX-OX)<=45&&abs(t.peakZ-OZ)<=45,cap:t.peak<=t.padHeight+1e-8,peak:t.peak>=255,area:t.area>=.27,plateau:t.plateau<=1.5,
    bench1:t.bench1<=1.5,bench2:t.bench2<=1.5,ease:transition>=60,curve:t.curve<=.05,
    ringStep:ring.final.step<=2.4,ringSlope:ring.final.slope<=.55,band:cert.nonempty,unchanged:t.unchanged===0,steps:t.steps===0,cliff:t.cliff<=20,vista:t.vista===0,park:t.park===0,
    suburb:t.suburb===0,north:t.north===0,envelope:t.bleed===0,
    waterfall:abs(t.drop-18)<1e-8 && t.run<=12};
  for(const [kind,{metrics:m}] of Object.entries(routes)) {
    const checks={width:routes[kind].P.every(p=>p.width>=(p.hair?18:15)),grade:m.grade<=12+1e-8,average:m.avg<=(kind==='summit'?10:8),radius:m.radius>=30,
      left:m.left<=5,right:m.right<=5,wall:m.wall<=15};
    Object.assign(checks,{cross:m.cross<=.5,fall:m.fall<=60});
    if(m.bends) Object.assign(checks,{hairRadius:m.hairRadius>=15,padLeft:m.padLeft<=5,padRight:m.padRight<=5});
    if(kind==='summit') Object.assign(checks,{length:m.length>=2000&&m.length<=3200,
      sinuosity:m.sinuosity>=2.2,heading:m.heading>=12,bends:m.bends>=3});
    for(const [key,value] of Object.entries(checks)) result[kind+'.'+key]=value;
  }
  return Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v?'PASS':'FAIL']));
}

// (west approach removed in proto v2)
const routes={north:{P:north},summit:{P}};
// Exact spatial index. Each node bounds the XZ distance and the full
// height range. Skip only nodes unable to improve either envelope.
function tree(line) {
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const p of line) {
    x0=min(x0,p.x); x1=max(x1,p.x); z0=min(z0,p.z); z1=max(z1,p.z);
    y0=min(y0,p.y); y1=max(y1,p.y);
  }
  const n={x0,x1,z0,z1,y0,y1};
  if(line.length<=12) n.points=line;
  else {
    const axis=x1-x0>z1-z0?'x':'z';
    line.sort((a,b)=>a[axis]-b[axis]);
    const i=line.length>>1;
    n.axis=axis; n.split=line[i][axis];
    n.left=tree(line.slice(0,i)); n.right=tree(line.slice(i));
  }
  return n;
}
function envelope(line,slope,flat) {
  const root=tree(line.slice());
  let upper,lower,nearest;
  function visit(n,x,z) {
    const dx=max(0,n.x0-x,x-n.x1),dz=max(0,n.z0-z,z-n.z1);
    const bound=slope*Math.sqrt(dx*dx+dz*dz);
    if(bound>=nearest&&n.y0+bound>=upper&&n.y1-bound<=lower) return;
    if(n.points) {
      for(const p of n.points) {
        const a=x-p.x,b=z-p.z,d=slope*Math.sqrt(a*a+b*b);
        nearest=min(nearest,d); upper=min(upper,p.y+d); lower=max(lower,p.y-d);
      }
    } else if((n.axis==='x'?x:z)<n.split) {
      visit(n.left,x,z); visit(n.right,x,z);
    } else {
      visit(n.right,x,z); visit(n.left,x,z);
    }
  }
  return (x,z)=>{
    upper=Infinity; lower=-Infinity; nearest=Infinity;
    for(const pad of flat) {
      const p=onPad(x,z,pad),a=x-p.x,b=z-p.z,d=slope*Math.sqrt(a*a+b*b);
      nearest=min(nearest,d); upper=min(upper,p.y+d); lower=max(lower,p.y-d);
    }
    visit(root,x,z);
    return {upper,lower,distance:nearest/slope};
  };
}
function smooth(a,b,width,sign) {
  return .5*(a+b+sign*Math.sqrt((a-b)**2+width*width));
}
function clampBand(T,{upper,lower},width) {
  return smooth(smooth(T,upper,width,-1),lower,width,1);
}
const band=envelope(roads,k,pads);
// ===== Claude proto v2 surface =====
// Zones: P keep ledge exactly; F free (sea side, west strip, rock face) filled by
// Laplace; B band: ledge clamped into the k-band of roads + pads + protected
// boundary stations. d=F-ledge is Gaussian smoothed (sigma SIG) and evaluated
// as a uniform cubic B-spline on the 4 m lattice; P cells return ledge exactly.
const RF=+(process.env.RF??40),SIG=+(process.env.SIG??5),RAMP=+(process.env.RAMP??12),ZEs=+(process.env.ZE??950);
function zoneOf(x,z){
  if(vistaDistance(x,z)<=0||hypot(x+620,z-560)<=170||z<=400||x>-905) return 'P';
  if(vistaDistance(x,z)<=RF||(x>-905-RF&&z>ZEs)) return 'F';
  const farPad=pads.every(([px,pz,pr])=>max(abs(x-px),abs(z-pz))>pr+(+process.env.PADBOX||105)),farRoad=band(x,z).distance>(+process.env.FREED||40);
  if(offshore(x,z)&&farPad&&farRoad) return process.env.SEALAP?'F':'S';
  if(x<-1450&&farPad&&farRoad) return 'F';
  return 'B';
}
const bandS=envelope(roads.concat(BS.map(b=>({x:b.x,z:b.z,y:b.y}))),k,
  pads.map(([x,z,r,y],i)=>[x,z,r+(i?4:6),y]));
const GX0=-1660,GZ0=352,GN=4,NX=203,NZ=271;
// least-squares plane y=a+bx+cz over summit stations inside R
const PL3=(()=>{const A=[[0,0,0],[0,0,0],[0,0,0]],B=[0,0,0];
  for(const p of summit){const v=[1,p.x,p.z];for(let i=0;i<3;i++){B[i]+=v[i]*p.y;for(let j=0;j<3;j++)A[i][j]+=v[i]*v[j];}}
  // solve 3x3
  const M=A.map((r,i)=>[...r,B[i]]);for(let i=0;i<3;i++){let q=i;for(let r=i+1;r<3;r++)if(abs(M[r][i])>abs(M[q][i]))q=r;[M[i],M[q]]=[M[q],M[i]];
   for(let r=0;r<3;r++)if(r!==i){const f=M[r][i]/M[i][i];for(let c=i;c<4;c++)M[r][c]-=f*M[i][c];}}
  return M.map((r,i)=>r[3]/r[i]);})();
if(process.env.DBG)console.error('plane',PL3);
const Zc=new Array(NX*NZ),Fv=new Float64Array(NX*NZ),Lg=new Float64Array(NX*NZ);
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  const x=GX0+GN*i,z=GZ0+GN*j,id=j*NX+i,zn=zoneOf(x,z),L=ledge(x,z);
  Zc[id]=zn;Lg[id]=L;
  if(zn==='B'){const b=bandS(x,z);const T=process.env.TLAM?b.lower+(+process.env.TLAM)*(b.upper-b.lower):process.env.TLEDGE?L:process.env.TW?(()=>{const [d0,d1]=process.env.TW.split(',').map(Number);const dd=band(x,z).distance,t=min(1,max(0,(dd-d0)/(d1-d0)));return b.lower+(b.upper-b.lower)*0.5*(1-t*t*(3-2*t));})():process.env.TLOW?b.lower:process.env.TMID?(b.upper+b.lower)/2:PL3[0]+PL3[1]*x+PL3[2]*z;Fv[id]=max(min(T,b.upper),b.lower);} else Fv[id]=L;
}
// Laplace fill of F cells (SOR); border cells fixed at ledge.
for(let it=0;it<1500;it++){let ch=0;
  for(let j=1;j<NZ-1;j++)for(let i=1;i<NX-1;i++){const id=j*NX+i;if(Zc[id]!=='F')continue;
    const v=(Fv[id-1]+Fv[id+1]+Fv[id-NX]+Fv[id+NX])/4,dv=1.8*(v-Fv[id]);Fv[id]+=dv;ch=max(ch,abs(dv));}
  if(ch<1e-4)break;}
// distance to P (chamfer) for the ramp mask
const dP=new Float64Array(NX*NZ).fill(1e9);
for(let id=0;id<NX*NZ;id++)if(Zc[id]==='P')dP[id]=0;
for(let pass=0;pass<2;pass++){
  const order=pass?[...Array(NX*NZ).keys()].reverse():[...Array(NX*NZ).keys()];
  for(const id of order){const i=id%NX,j=(id-i)/NX;
    for(const [di,dj] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]]){
      const a=i+di,b=j+dj;if(a<0||b<0||a>=NX||b>=NZ)continue;
      const c=dP[b*NX+a]+GN*hypot(di,dj);if(c<dP[id])dP[id]=c;}}}
// Gaussian smoothing of d, then ramp to zero at P.
const dRaw=Fv.map((v,id)=>v-Lg[id]),kr=Math.ceil(2.5*SIG/GN),kw=[];
for(let t=-kr;t<=kr;t++)kw.push(Math.exp(-((t*GN)**2)/(2*SIG*SIG)));
const ksum=kw.reduce((a,b)=>a+b,0);
const tmp=new Float64Array(NX*NZ),dS=new Float64Array(NX*NZ);
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){let a=0;for(let t=-kr;t<=kr;t++){const ii=min(NX-1,max(0,i+t));a+=kw[t+kr]*dRaw[j*NX+ii];}tmp[j*NX+i]=a/ksum;}
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){let a=0;for(let t=-kr;t<=kr;t++){const jj=min(NZ-1,max(0,j+t));a+=kw[t+kr]*tmp[jj*NX+i];}dS[j*NX+i]=a/ksum;}
const rampS=t=>{t=min(1,max(0,t));return t*t*(3-2*t);};
if(!process.env.OLDD){ // far from P smooth F itself (no ledge texture re-added)
  const BL=+(process.env.BLEND||30);
  const g1=new Float64Array(NX*NZ),g2=new Float64Array(NX*NZ);
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){let a=0;for(let t=-kr;t<=kr;t++){const ii=min(NX-1,max(0,i+t));a+=kw[t+kr]*Fv[j*NX+ii];}g1[j*NX+i]=a/ksum;}
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){let a=0;for(let t=-kr;t<=kr;t++){const jj=min(NZ-1,max(0,j+t));a+=kw[t+kr]*g1[jj*NX+i];}g2[j*NX+i]=a/ksum;}
  for(let id=0;id<NX*NZ;id++){const a=1-rampS(dP[id]/BL);dS[id]=(1-a)*(g2[id]-Lg[id])+a*dS[id];}
}
if(RAMP>0)for(let id=0;id<NX*NZ;id++)dS[id]*=rampS(dP[id]/RAMP);
const WP=Float64Array.from(dP,v=>1-rampS(v/max(RAMP,4)));
{let nanF=0,nanS=0,ex=null;for(let id=0;id<NX*NZ;id++){if(!isFinite(Fv[id])){nanF++;ex=ex??[GX0+GN*(id%NX),GZ0+GN*Math.floor(id/NX),Zc[id]];}if(!isFinite(dS[id]))nanS++;}
 if(process.env.DBG)console.error('NaN F',nanF,'S',nanS,ex);}
const isP=(x,z)=>zoneOf(x,z)==='P';
const zoneCache=new Map();
function h(x,z){
  if(x<GX0+8||x>GX0+GN*(NX-1)-8||z<GZ0+8||z>GZ0+GN*(NZ-1)-8) return ledge(x,z);
  if(isP(x,z)) return ledge(x,z);
  const u=(x-GX0)/GN,v=(z-GZ0)/GN,i=Math.floor(u),j=Math.floor(v);
  const wx=weights(u-i),wz=weights(v-j);let y=0,sl=0,wp=0;
  for(let m=0;m<4;m++)for(let n=0;n<4;n++){const id=(j+m-1)*NX+i+n-1,w_=wx[n]*wz[m];y+=dS[id]*w_;sl+=Lg[id]*w_;wp+=WP[id]*w_;}
  if(!process.env.OLDH){const Lx=ledge(x,z),H=sl+y+wp*(Lx-sl);if(abs(H-Lx)<0.05)return Lx;const inPad=abs(x-OX)<=45&&abs(z-OZ)<=45;return min(H,inPad?256:255.99);}
  if(abs(y)<(+process.env.SNAP||0.05)) return ledge(x,z);
  const inPad=abs(x-OX)<=45&&abs(z-OZ)<=45;
  return min(ledge(x,z)+y,inPad?256:255.99);
}
function cliffFlag(x,z){
  if(x<=-1370) return true;
  const R=+(process.env.FLAGR||16);for(let a=-R;a<=R;a+=4)for(let b=-R;b<=R;b+=4) if(a*a+b*b<=R*R){const q=zoneOf(x+a,z+b);if(q==='F'||q==='S') return true;}
  return false;
}
// Verify that every station collapses both bounds to its elevation and
// compare the index to direct enumeration at independent off-grid points.
if(process.argv.includes('--verify')) {
  let error=0;
  for(const p of roads) {
    const {lower,upper}=band(p.x,p.z);
    error=max(error,abs(lower-p.y),abs(upper-p.y));
  }
  for(const [x,z,r,y] of pads) for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++) {
    const {lower,upper}=band(x+i,z+j);
    error=max(error,abs(lower-y),abs(upper-y));
  }
  const brute=roads.slice();
  for(const [x,z,r,y] of pads) for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++) brute.push({x:x+i,z:z+j,y});
  for(let i=0;i<151;i++) {
    const x=-1500+((i*71)%950)+.5,z=-1200+((i*1471)%2500)+.5;
    const {lower,upper}=band(x,z);
    let lo=-Infinity,hi=Infinity,nearest=Infinity;
    for(const p of brute) {
      const d=k*hypot(x-p.x,z-p.z);
      nearest=min(nearest,d/k);
      lo=max(lo,p.y-d);hi=min(hi,p.y+d);
    }
    error=max(error,abs(lower-lo),abs(upper-hi),abs(nearest-band(x,z).distance));
  }
  console.log(JSON.stringify({variant,stations:brute.length,error}));
  if(error>1e-8) throw Error('Band verification failed');
  await new Promise(resolve=>process.stdout.write('',resolve));
  process.exit(0);
}
function mask(x,z) {
  const r=hypot(x+1120,z-720),a=atan2(z-720,x+1120);
  const vista=ease(285,410,r)*ease(700,640,r)*ease(.4,.66,a)*ease(1.72,1.44,a);
  return ease(-1450,-1354,x)*ease(-905,-1015,x)*ease(460,556,z)*ease(1282,1066,z)*(1-vista);
}
function rawTarget(x,z) {
  const base=ledge(x,z);
  const cone=smooth(256,274-.42*radial(x,z),20,-1);
  return base+mask(x,z)*(cone-base);
}
// Prepare a C2 target. Limit adjacent control differences before
// interpolation. Each partial derivative is then a convex combination
// of differences divided by D, even across the original mask boundaries.
const D=16,cols=55,latticeRows=69;
const weights=t=>[(1-t)**3/6,(4-6*t*t+3*t**3)/6,(1+3*t+3*t*t-3*t**3)/6,t**3/6];
function controls() {
  const c=Float64Array.from({length:cols*latticeRows},(_,i)=>
    rawTarget(-1584+D*(i%cols),320+D*Math.floor(i/cols)));
  for(let pass=0;pass<10000;pass++) {
    let worst=0;
    function balance(i,j) {
      const d=c[i]-c[j],excess=abs(d)-.55*D;
      if(excess<=0) return;
      worst=max(worst,excess);
      const change=Math.sign(d)*excess/2;
      c[i]-=change; c[j]+=change;
    }
    for(let i=0;i<c.length;i++) {
      if(i%cols) balance(i,i-1);
      if(i>=cols) balance(i,i-cols);
    }
    if(worst<1e-8) return c;
  }
  throw Error('Target relaxation did not converge');
}

const field=controls();
function target(x,z) {
  const a=ease(-1536,-1456,x)*ease(-760,-840,x)*ease(372,452,z)*ease(1368,1288,z);
  const base=ledge(x,z);
  if(!a) return base;
  const u=(x+1584)/D,v=(z-320)/D,i=Math.floor(u),j=Math.floor(v);
  const wx=weights(u-i),wz=weights(v-j);
  let y=0;
  for(let m=0;m<4;m++) for(let n=0;n<4;n++)
    y+=field[(j+m-1)*cols+i+n-1]*wx[n]*wz[m];
  return base+a*(y-base);
}
// The final protection pass keeps the prescribed Palma ledge in H.
// The eastern exclusion also covers Hill Park. The north boundary
// reaches z=460 on the x=-1120 transect and z=400 near the west tie.
function permission(x,z) {
  const north=400+60*ease(-1240,-1120,x);
  const box=ease(-1450,-1390,x)*ease(-905,-965,x)*ease(north,north+60,z)*ease(1282,1222,z);
  if(!box) return 0;
  const r=hypot(x+1120,z-720),angle=atan2(z-720,x+1120);
  const vista=ease(350,410,r)*ease(700,640,r)*ease(.46,.66,angle)*ease(1.64,1.44,angle);
  return box*(1-vista);
}
function limited(T,b,width=w) {
  return T+ease(D2,D1,b.distance)*(clampBand(T,b,width)-T);
}
function unprotected(x,z) {
  return limited(target(x,z),band(x,z));
}
function hOld(x,z) {
  const m=permission(x,z),base=ledge(x,z);
  if(!m) return base;
  return base+m*(unprotected(x,z)-base);
}
function edges(line,height) {
  const ordinary=[],returns=[];
  for(const p of line) {
    const dx=p.width/2*sin(p.a),dz=p.width/2*cos(p.a);
    p.left=height(p.x-dx,p.z+dz); p.right=height(p.x+dx,p.z-dz);
    (p.hair?returns:ordinary).push(abs(p.y-p.left),abs(p.y-p.right));
  }
  function stats(a) {
    a.sort((x,y)=>x-y);
    return {max:a.at(-1),p99:a[Math.ceil(.99*a.length)-1]};
  }
  return {ordinary:stats(ordinary),hairpin:stats(returns),all:stats(ordinary.concat(returns))};
}
// Include ring centres on all routes, even beyond the massif. Track
// unchanged terrain separately from changes and retain raw ring maxima.
function ringCheck() {
  const blank=()=>({count:0,step:0,slope:0,badStep:0,badSlope:0});
  const raw=blank(),final=blank(),changed=blank();
  function check(stats,x,z,step,slope,record) {
    stats.count++;
    if(step>stats.step) {stats.step=step;stats.stepAt=[x,z];}
    if(slope>stats.slope) {stats.slope=slope;stats.slopeAt=[x,z];}
    if(step>2.4) {
      stats.badStep++;
      if(record) cellFailure('terrain','ring-step',P,x,z,step,2.4,4);
    }
    if(slope>.55) {
      stats.badSlope++;
      if(record) cellFailure('terrain','ring-slope',P,x,z,slope,.55,4);
    }
  }
  // Three rolling rows include both neighbours at the survey boundary.
  function row(z) {
    const cells=[];
    for(let x=-1668;x<=-400;x+=4) {
      const b=band(x,z),T=target(x,z),a=limited(T,b),base=ledge(x,z);
      cells.push({d:b.distance,raw:a,h:base+permission(x,z)*(a-base),base});
    }
    return cells;
  }
  let prev=row(-1424),line=row(-1420);
  for(let z=-1420;z<=1440;z+=4) {
    const next=row(z+4);
    for(let i=1;i<line.length-1;i++) {
      const x=i*4-1668,p=line[i];
      if(p.d<=D1||p.d>=D2||offshore(x,z)) continue;
      if(x<=-1370&&z>=460&&z<=1282) continue;
      const l=line[i-1],r=line[i+1],n=prev[i],s=next[i];
      const step=f=>max(abs(p[f]-l[f]),abs(p[f]-r[f]),abs(p[f]-n[f]),abs(p[f]-s[f]));
      const slope=f=>hypot(r[f]-l[f],s[f]-n[f])/8;
      check(raw,x,z,step('raw'),slope('raw'),false);
      check(final,x,z,step('h'),slope('h'),!trial);
      if([p,l,r,n,s].some(q=>abs(q.h-q.base)>.05))
        check(changed,x,z,step('h'),slope('h'),false);
    }
    prev=line;line=next;
  }
  return {raw,final,changed};
}
// Fixed witnesses from #434 G2. These are controls for attribution,
// not new surface candidates. Reuse each geometry query across widths.
function controlsAtWitnesses() {
  const {grid,heightAt}=bakeTerrain();
  const tests=[1,4,6,8].map(width=>({mode:'global',width,run:0,longest:0}));
  tests.push({mode:'reach',width:w,run:0,longest:0},{mode:'protected',width:w,run:0,longest:0});
  const sample=(x,z)=>{
    const b=band(x,z),T=target(x,z),local=limited(T,b),H=ledge(x,z);
    return tests.map(({mode,width})=>mode==='global'?clampBand(T,b,width):
      mode==='reach'?local:H+permission(x,z)*(local-H));
  };
  for(const [i,p] of P.entries()) {
    const {x,z,a}=p;
    const [e,l,s,n]=[sample(x+2,z),sample(x-2,z),sample(x,z+2),sample(x,z-2)];
    tests.forEach((r,j)=>{
      const gx=(e[j]-l[j])/4,gz=(s[j]-n[j])/4,slope=hypot(gx,gz);
      r.run=slope>1e-8&&abs(gx*cos(a)+gz*sin(a))>=cos(12/deg)*slope?
        r.run+p.s-(P[i-1]??p).s:0;
      if(r.run>r.longest) {r.longest=r.run;r.end=p.s;}
    });
  }
  const x=-1163,z=756;
  for(const [i,test] of tests.entries()) {
    const y=(u,v)=>sample(u,v)[i];
    const xx=y(x-1,z)+y(x+1,z)-2*y(x,z),zz=y(x,z-1)+y(x,z+1)-2*y(x,z);
    const xz=(y(x+1,z+1)+y(x-1,z-1)-y(x-1,z+1)-y(x+1,z-1))/4;
    test.curve=(abs(xx+zz)+hypot(xx-zz,2*xz))/2;
    test.vista=y(-1064,1128)-baseHeightFn(-1064,1128);
    for(const [u,v,kind] of [[-1199.5,750.5,'lookup'],[-1038.5,985.5,'hit']]) {
      const a=64*Math.floor(u/64),b=64*Math.floor(v/64);
      for(let m=a;m<=a+64;m+=4) for(let n=b;n<=b+64;n+=4)
        grid[(416+n/4)*833+416+m/4]=y(m,n);
      const actual=y(u,v);
      if(kind==='lookup') test.lookup=abs(actual-heightAt(u,v));
      else {
        const world=new C.World(),hit=new C.RaycastResult();
        world.addBody(chunk(C,heightAt,a,b,'Trimesh'));
        if(!world.raycastClosest(new C.Vec3(u,actual+20,v),new C.Vec3(u,actual-20,v),
          {skipBackfaces:true},hit)) throw Error('Control ray missed');
        test.hit=abs(actual-hit.hitPointWorld.y);
      }
    }
  }
  // A deck edge inside the immutable northern region is independent
  // of the band's reach, slope and smoothing.
  const forced={};
  for(const [name,route] of Object.entries(routes)) {
    let peak=0;
    for(const p of route.P) for(const offset of [-p.width/2,p.width/2]) {
      const x=p.x-offset*sin(p.a),z=p.z+offset*cos(p.a);
      if(z>400) continue;
      const H=ledge(x,z),delta=abs(H-p.y);
      if(delta>peak) {
        peak=delta;
        forced[name]={s:p.s,x,z,offset,deck:p.y,H,delta};
      }
    }
  }
  // Match survey's directed near-original comparison for each control.
  // Report eligible counts separately because the set depends on h.
  for(const r of tests) Object.assign(r,{eligible:0,worse:0,excess:0});
  const cells=new Map();
  function cell(x,z) {
    const key=4096*x+z;
    if(!cells.has(key)) cells.set(key,{base:baseHeightFn(x,z),ys:sample(x,z)});
    return cells.get(key);
  }
  for(let z=460;z<=1280;z+=4) for(let x=-1368;x<=-848;x+=4) {
    if(offshore(x,z)) continue;
    const a=cell(x,z);
    for(const b of [cell(x-4,z),cell(x+4,z),cell(x,z-4),cell(x,z+4)]) {
      tests.forEach((r,i)=>{
        if(abs(a.ys[i]-a.base)>.05||abs(b.ys[i]-b.base)>.05) return;
        r.eligible++;
        const delta=abs(a.ys[i]-b.ys[i])-abs(a.base-b.base);
        if(delta>1e-9) r.worse++;
        r.excess=max(r.excess,delta);
      });
    }
  }
  const available=approach.at(-1).s-forced.south.s;
  const required=(t.y-forced.south.H-5)/.12;
  return {tests,forced,westTie:{available,required,shortfall:required-available}};
}
if(process.argv.includes('--probe')) {
  console.log(JSON.stringify(controlsAtWitnesses()));
  await new Promise(resolve=>process.stdout.write('',resolve));
  process.exit(0);
}
if(process.env.HPROBE){const [px,pz,st]=process.env.HPROBE.split(',').map(Number);for(let j=-4;j<=4;j++){let r='';for(let i=-4;i<=4;i++)r+=h(px+i*st,pz+j*st).toFixed(2).padStart(8)+zoneOf(px+i*st,pz+j*st);console.log(r);}process.exit(0);}
const ring=process.env.RING?ringCheck():{final:{step:0,slope:0},note:'skipped (proto v2)'};
const edgeSummary={},beforeMask={};
for(const [name,{P:line}] of Object.entries(routes)) {
  beforeMask[name]=edges(line,h);
  edgeSummary[name]=edges(line,h);
}
console.log(JSON.stringify({edgeSummary,beforeMask,ring}));
if(trial) {
  await new Promise(resolve=>process.stdout.write('',resolve));
  process.exit(0);
}
for(const [name,route] of Object.entries(routes)) route.metrics=measure(route.P,h,name);
const {grid,heightAt}=bakeTerrain();
const exact=new Float64Array(grid.length);
for(let j=0;j<833;j++) for(let i=0;i<833;i++)
  grid[833*j+i]=exact[833*j+i]=h(i*4-1664,j*4-1664);
const surveyData=survey((x,z)=>x%4||z%4?h(x,z):exact[(416+z/4)*833+416+x/4],pads);
const {protectedMap}=surveyData;
delete surveyData.protectedMap;
let gap={error:0},outside={error:0};
for(const p of P) {
  const ground=h(p.x,p.z),error=abs(ground-p.y);
  const item={error,s:p.s,x:p.x,z:p.z,deck:p.y,reference:p.g,ground};
  if(error>gap.error) gap=item;
  if(!mask(p.x,p.z)&&error>outside.error) outside=item;
}
console.log(JSON.stringify({variant,pads,gap,outside,surveyData,metrics:Object.values(routes).map(r=>r.metrics),gates:gates(surveyData,routes)}));
draw(h,pads,routes);
sections([turns[0],Math.round((turns[0]+turns[1])/2),turns[1]]);

function sections(indices) {
  const W=1200,H=400,stride=W*3+1,raw=Buffer.alloc(H*stride);
  for(const [panel,index] of indices.entries()) {
    const {x,z,a,y,s,width}=P[index];
    console.log(JSON.stringify({panel,x,z,s,y,width,left:P[index].left,right:P[index].right}));
    for(let col=0;col<400;col++) {
      const d=(col-200)/8,ground=h(x-d*sin(a),z+d*cos(a))-y;
      for(let row=0;row<H;row++) {
        const dy=(200-row)/8;
        let color=dy<ground?[51,106,99]:[23,42,59];
        if(abs(d)<=width/2 && dy*ground>0 && abs(dy)<abs(ground))
          color=ground>0?[206,94,70]:[75,171,207];
        if(col%40===0||row%40===0) color=color.map(v=>v+18);
        if(abs(dy-ground)<.18) color=[230,245,221];
        if(abs(d)<=width/2 && abs(dy)<.28) color=[255,195,52];
        if(abs(d)===width/2 && row%8<4) color=[255,238,199];
        if(panel && col<4) color=[255,255,255];
        raw.set(color,row*stride+1+3*(400*panel+col));
      }
    }
  }
  png('horseshoe-sections.png',W,H,raw);
}

function accuracy(points,name) {
  const cells=new Set(),regions=new Map();
  for(const {x,z,width} of points) {
    const r=width/2;
    for(let i=Math.floor(x-r);i<=x+r;i++) for(let j=Math.floor(z-r);j<=z+r;j++) {
      if(hypot(i+.5-x,j+.5-z)>r) continue;
      const id=i*4096+j;
      if(cells.has(id)) continue;
      cells.add(id);
      const a=Math.floor(i/64)*64,b=Math.floor(j/64)*64,k=a*4096+b;
      if(!regions.has(k)) regions.set(k,{a,b,samples:[]});
      regions.get(k).samples.push([i+.5,j+.5]);
    }
  }
  const world=new C.World(),from=new C.Vec3(),to=new C.Vec3(),hit=new C.RaycastResult();
  let lookup=0,collider=0,miss=0,worstLookup,worstHit;
  for(const {a,b,samples} of regions.values()) {
    const body=chunk(C,heightAt,a,b,'Trimesh');
    world.addBody(body);
    // Traverse by row so contiguous failing cells form one range.
    samples.sort((u,v)=>u[1]-v[1]||u[0]-v[0]);
    for(const [x,z] of samples) {
      const y=h(x,z),e=abs(heightAt(x,z)-y);
      if(e>.1) cellFailure(name,'lookup',points,x,z,e,.1,1);
      if(e>lookup) { lookup=e; worstLookup=[x,z]; }
      from.set(x,y+20,z); to.set(x,y-20,z);
      if(!world.raycastClosest(from,to,{skipBackfaces:true},hit)) { miss++; continue; }
      const d=abs(hit.hitPointWorld.y-y);
      if(d>.15) cellFailure(name,'collider',points,x,z,d,.15,1);
      if(d>collider) { collider=d; worstHit=[x,z]; }
    }
    world.removeBody(body);
  }
  return {n:cells.size,lookup,collider,miss,worstLookup,worstHit,pass:!miss&&lookup<=.1&&collider<=.15};
}
for(const [name,r] of Object.entries(routes)) {
  console.log(JSON.stringify({name,accuracy:accuracy(r.P,name)}));
  console.log(JSON.stringify({name,polyline:r.P.map(p=>[p.x,p.y,p.z,p.width])}));
}
emitMap();
console.log(JSON.stringify({protectedMap}));
