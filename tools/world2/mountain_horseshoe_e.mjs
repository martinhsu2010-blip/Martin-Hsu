// T-032 S2a-0e. Survey, profiles, PNG and corridor tests from #428, #426, #424 and #421.
import {readFileSync,writeFileSync} from 'node:fs';
import {crc32,deflateSync} from 'node:zlib';
import * as C from '../../libs/cannon-es/cannon-es.js';
import {chunk} from '../../js/world2/chunks.js';
import {baseHeightFn,bakeTerrain} from '../../js/world2/terrain.js';
const variant=process.argv[2]??'E1';
const {abs,min,max,hypot,cos,sin,atan2,PI}=Math;
const deg=180/PI;
const configs={
  E1:[.012,268,34,.254,385,.153,198,83,34],
  E2:[.004,260,45,.245,388,.16,200,85,36],
  E3:[.014,272,30,.251,381,.156,199,84,35]
};
if(!Object.hasOwn(configs,variant)) throw Error('Use E1, E2 or E3');
// Start rate, constant-rate distance, ramp length, outer rate and end
// radius, inner rate, then radii at the south turn, top turn and finish.
const [initialRate,hold,ramp,fast,northR,slow,southR,topR,endR]=configs[variant];
const [transition,east,vistaStart,fade]={
  E1:[70,-995,300,78],E2:[80,-1015,285,96],E3:[90,-1025,270,60]
}[variant];
const radial=(x,z)=>hypot(x+1230,z-850);
const G=r=>r<=45?256:256-.45*(r-45);
const P=[],turns=[],pads=[[-1230,850,45,256]];
const spans=[];
let radius=radial(-735,700),theta=atan2(-150,495),dir=-1;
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
    if(k||!P.length) station(-1230+radius*cos(theta),850+radius*sin(theta),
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
    station(-1230+u*cos(theta)-v*sin(theta),850+u*sin(theta)+v*cos(theta),
      theta+dir*(a+PI/2),R,true);
  }
  const index=turns.length;
  if(index===0||index===1) {
    const x=index?-1230+mid*cos(theta):-1418+fade,z=index?850+mid*sin(theta):491+fade;
    pads.push([x,z,30,G(radial(x,z))+(index?2.95:0)]);
  }
  turns.push(first+N/2);
  spans.push({first,last:P.length-1,kind:'pin'});
  radius-=2*R*q;
  dir=-dir;
}
// Start close to the I5 contour. Integrate the speed transition with
// half-metre midpoint steps before switching to the radial parametrization.
for(let i=0;i<=2*(hold+ramp);i++) {
  const rate=s=>s<=hold?initialRate:initialRate+(fast-initialRate)*(s-hold)/ramp;
  if(i) {
    const u=rate(i/2-.25);
    theta-=.5*Math.sqrt(1-u*u)/(radius-.25*u);
    radius-=.5*u;
  }
  const u=rate(i/2),q=Math.sqrt(1-u*u);
  station(-1230+radius*cos(theta),850+radius*sin(theta),theta-Math.acos(-u),
    1/(q/radius+(i/2>hold?(fast-initialRate)/ramp/q:0)),false);
}
const rampEnd=P.length-1;
leg(northR,fast);
spans[0].first=0;
pin(fast);
leg(southR,slow,fast);
pin(slow);
leg(topR,slow);
pin(slow);
leg(endR,slow);

// Project feasible intervals in both directions before the candidate
// surface is constructed. Both edges always use the same horizontal deck.
const length=P.at(-1).s;
function original(p) {
  const {x,z,a,width}=p,dx=width/2*sin(a),dz=width/2*cos(a);
  return [baseHeightFn(x,z),baseHeightFn(x-dx,z+dz),baseHeightFn(x+dx,z-dz)];
}
for(const p of P) {
  p.lo=p.g-6; p.hi=p.g+6;
  if(p.x>-905) {
    const [c,l,r]=p.original=original(p),limit=p.hair?5:4;
    p.lo=max(p.lo,c-3,l-limit,r-limit);
    p.hi=min(p.hi,c+3,l+limit,r+limit);
  }
}
P[0].lo=P[0].hi=P[0].original[0];
P.at(-1).lo=P.at(-1).hi=256;
for(const step of [1,-1]) {
  for(let i=step>0?1:P.length-2;P[i];i+=step) {
    const p=P[i],q=P[i-step],reach=.12*abs(p.s-q.s);
    p.lo=max(p.lo,q.lo-reach);
    p.hi=min(p.hi,q.hi+reach);
  }
}
let grade=0,rise=0,deviation=0;
for(const [i,p] of P.entries()) {
  p.y=(p.lo+p.hi)/2;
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
// F2's approach is entirely on unchanged ground. Include it in the
// original-edge preflight. The western connector stays west of −905.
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
const feasible=turnPlacement && northEntry.pass && entry.pass && intervalGap<=1e-8 && length>=2000 && length<=3200 &&
  grade<=12+1e-8 && mean<=10 && deviation<=6+1e-8 &&
  legs.every(l=>l.kind==='pin'||(l.maxRate<=.26 && l.cruiseMin>=.15&&l.meanRate>=.15)) &&
  benches.every(b=>b.delta<=3&&b.y>=b.required);
console.log(JSON.stringify({variant,feasible,turnPlacement,entry,intervalGap,at:conflict.s,northEntry,length,grade,mean,deviation,legs,benches,pads,pins:turns.map(i=>P[i])}));
console.log(JSON.stringify({route:'summit',original:rows}));
console.log(JSON.stringify({route:'north',original:northRows}));
if(!feasible) process.exitCode=1;
if(!feasible||process.argv.includes('--plan')) {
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
  if(!run||abs(id-run.last-step)>1e-6||(['step','curvature','lookup','collider','pad-range'].includes(gate)&&z!==run.end[1])) {
    run={route,gate,area,limit,from:s,to:s,start:[x,z],peak:value,points:[]};
    list.push(run);
  }
  run.from=min(run.from,s); run.to=max(run.to,s);
  run.last=id; run.end=[x,z]; run.peak=max(run.peak,value);
  run.points.push([s,x,z,value,offset,x-offset*sin(heading),z+offset*cos(heading)]);
}
function cellFailure(route,gate,line,x,z,value,limit,spacing) {
  let nearest,best=Infinity;
  for(const p of line) {
    const d=(p.x-x)**2+(p.z-z)**2;
    if(d<best) { best=d; nearest=p; }
  }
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
  const slopes=[];
  let worstCurve,worstStep,peakX,peakZ,peak=-Infinity, high=0, veryHigh=0, cliffs=0, steep=0, steps=0, worst=0;
  let vista=0,park=0,north=0,suburb=0,edge=-Infinity,curve=0,bleed=0;
  for(let z=-1664;z<=1664;z+=4) {
    edge=max(edge,h(-845,z));
    for(let x=-1664;x<=1664;x+=4) {
      const y=h(x,z), d=abs(y-baseHeightFn(x,z));
      if(vistaDistance(x,z)<=0) vista=max(vista,d);
      if(hypot(x+620,z-560)<=170) park=max(park,d);
      if(z<=220) suburb=max(suburb,d);
      // Compare the massif alone north of the envelope, excluding the prescribed bed edit.
      if(z<=400) north=max(north,abs(y-ledge(x,z)));
      if(x> -905 && z>=460) bleed=max(bleed,d);
      if(x< -1450 || x> -845 || z<460 || z>1282 || offshore(x,z)) continue;
      if(y>peak) { peak=y; peakX=x; peakZ=z; }
      if(y>100) high++;
      if(y>150) veryHigh++;
      const cliff=x<=-1370;
      const e=h(x+4,z),w=h(x-4,z),s=h(x,z+4),n=h(x,z-4);
      const slope=hypot(e-w,s-n)/8;
      if(y>20) {
        slopes.push(slope);
        if(cliff) cliffs++;
        else if(slope>.6) steep++;
      }
      if(!cliff) {
        const step=max(abs(e-y),abs(s-y),abs(w-y),abs(n-y));
        if(step>worst) { worst=step; worstStep=[x,z]; }
        if(step>2.4) {
          steps++;
          cellFailure('terrain','step',P,x,z,step,2.4,4);
        }
      }
    }
  }
  const ranges=pads.map(([a,b,r])=>{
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
  return {worstCurve,worstStep,peak,padHeight:pads[0][3],peakX,peakZ,area:high*.000016,area150:veryHigh*.000016,median:slopes[N>>1],
    p90:slopes[Math.floor(.9*N)],steep:100*steep/(N-cliffs),steps,worst,cliff:100*cliffs/N,
    plateau:ranges[0],bench1:ranges[1],bench2:ranges[2],curve,vista,park,suburb,north,bleed,
    edge,source:h(-1080,380),drop:h(-886,362)-h(-874,362),run:12};
}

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
function measure(P,h,name) {
  const last=P.at(-1),length=last.s;
  const turns=[];
  let worstCross,worstEdge,edge=0,cross=0,grade=0,rise=0,bends=0,hairRadius=Infinity,radius=Infinity;
  let left=0,right=0,padLeft=0,padRight=0,wall=0,fall=0,run=0,heading=Infinity;
  for(let i=0;i<P.length;i++) {
    const p=P[i],q=P[i-1]||p,{x,z,a,s,hair,r}=p,ds=s-q.s;
    if(i && abs(atan2(sin(a-q.a),cos(a-q.a)))>ds/15+.001) throw Error('heading discontinuity '+s);
    if(i) grade=max(grade,100*abs(p.y-q.y)/ds);
    rise+=abs(p.y-q.y);
    const L=abs(p.y-p.left),R=abs(p.y-p.right);
    const area=zone(x,z,hair),limit=hair?5:4;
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
          fall=max(fall,run);
        }
        const lateral=abs(gz*cos(a)-gx*sin(a));
        if(lateral>transverse) { transverse=lateral; crossAt=k; }
        if(d<=20&&slope>wallSlope) { wallSlope=slope; wallAt=k; }
        if(lateral>cross) { cross=lateral; worstCross=[u,v,s,k]; }
        if(d<=20 && slope>.55) steep=true;
      }
      if(steep) p.wall=true;
    }
    if(transverse>.5) fail(name,'cross',area,i,1,.5,s,x,z,transverse,crossAt,a);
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
      heading=min(heading,(hi-lo)*deg);
    }
  }
  return {turns,worstCross,worstEdge,cross,length,sinuosity:length/hypot(last.x-P[0].x,last.z-P[0].z),heading,bends,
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
    const bands=[[0,188,203,156],[80,102,163,125],[150,84,123,106],
      [220,181,154,115],[300,255,247,223]];
    for(let j=0;j<H;j++) for(let i=0;i<width;i++) {
      const x=x0+i*scale,z=z0+j*scale,y=h(x,z);
      const w=h(x-scale,z),n=h(x,z-scale);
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
  const result={peakOnPad:t.peak<=t.padHeight+1e-8,peak:t.peak>=255,area:t.area>=.27,plateau:t.plateau<=1.5,
    bench1:t.bench1<=1.5,bench2:t.bench2<=1.5,ease:transition>=60,curve:t.curve<=.05,
    steps:t.steps===0,cliff:t.cliff<=20,vista:t.vista<=3,park:t.park<=3,
    suburb:t.suburb===0,north:t.north===0,envelope:t.bleed===0,
    waterfall:abs(t.drop-18)<1e-8 && t.run<=12};
  for(const [kind,{metrics:m}] of Object.entries(routes)) {
    const checks={width:routes[kind].P.every(p=>p.width>=(p.hair?18:15)),grade:m.grade<=12+1e-8,average:m.avg<=(kind==='summit'?10:8),radius:m.radius>=30,
      left:m.left<=4,right:m.right<=4,wall:m.wall<=15};
    Object.assign(checks,{cross:m.cross<=.5,fall:m.fall<=60});
    if(m.bends) Object.assign(checks,{hairRadius:m.hairRadius>=15,padLeft:m.padLeft<=5,padRight:m.padRight<=5});
    if(kind==='summit') Object.assign(checks,{length:m.length>=2000&&m.length<=3200,
      sinuosity:m.sinuosity>=2.2,heading:m.heading>=12,bends:m.bends>=3});
    for(const [key,value] of Object.entries(checks)) result[kind+'.'+key]=value;
  }
  return Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v?'PASS':'FAIL']));
}

function smoothMax(a,b) {
  const d=a-b;
  return d>=20?a:d<=-20?b:(a+b)/2+5+d*d/80;
}
// Compact weighted deck corrections on a cubic B-spline lattice. The
// nonnegative partition of unity bounds the full interpolant by its controls.
const field=new Map(),key=(i,j)=>i*1024+j,D=10;
for(let l=1;l<P.length;l++) {
  const {x,z,s,y,g}=P[l],ds=s-P[l-1].s;
  for(let i=Math.ceil((x-90)/D);i<=(x+90)/D;i++)
    for(let j=Math.ceil((z-90)/D);j<=(z+90)/D;j++) {
      const d=hypot(i*D-x,j*D-z);
      if(d>=90) continue;
      const k=key(i,j),w=ds*Math.exp(-.5*(d/18)**2)*ease(90,30,d);
      if(!field.has(k)) field.set(k,{total:0,weight:1});
      const c=field.get(k);
      c.total+=w*(y-g); c.weight+=w;
    }
}
let controlMax=0;
for(const [k,c] of field) {
  const v=c.total/c.weight;
  field.set(k,v); controlMax=max(controlMax,abs(v));
}
const residual=max(deviation,controlMax,...benches.map(b=>b.delta));
console.log(JSON.stringify({residual,controlMax,pass:residual<=8}));
if(residual>8) process.exit(1);
const weights=t=>[(1-t)**3/6,(4-6*t*t+3*t**3)/6,(1+3*t+3*t*t-3*t**3)/6,t**3/6];
function adjustment(x,z) {
  const i=Math.floor(x/D),j=Math.floor(z/D),u=weights(x/D-i),v=weights(z/D-j);
  let delta=0;
  for(let a=0;a<4;a++) for(let b=0;b<4;b++)
    delta+=u[a]*v[b]*(field.get(key(i+a-1,j+b-1))??0);
  return delta;
}
function mask(x,z) {
  const r=hypot(x+1120,z-720),a=atan2(z-720,x+1120);
  const vista=ease(vistaStart,410,r)*ease(700,640,r)*ease(.4,.66,a)*ease(variant==='E2'?1.72:1.9,1.44,a);
  return ease(-1450,-1450+fade,x)*ease(-905,east,x)*ease(460,460+fade,z)*ease(1282,1066,z)*(1-vista);
}
function h(x,z) {
  const base=ledge(x,z);
  if(x<=-1450||x>=-905||z<=460||z>=1282) return base;
  const flank=276.25-.45*radial(x,z)+adjustment(x,z);
  let y=-smoothMax(-256,-flank);
  // Finish with the summit so the other two fades cannot deform it.
  for(const [a,b,r,level] of [pads[1],pads[2],pads[0]])
    y+=(level-y)*ease(r+transition,r,abs(x-a))*ease(r+transition,r,abs(z-b));
  return base+mask(x,z)*(y-base);
}
const tie=spans[0].last,t=P[tie];
const turnX=variant==='E3'?-1250:-1280;
const turnZ=variant==='E3'?350:371;
const westControls=[I9,[-1420,100],[-1445,315],[-1340,350],[turnX,turnZ],[turnX,turnZ+66],
  [t.x-52*cos(t.a),t.z-52*sin(t.a)],[t.x,t.z]];
const approach=ridge(westControls,30);
chain(approach);
if(approach.some(p=>p.x>-905)) throw Error('Unexpected west approach entry');
profile(approach,h,t.y);
const south=approach.concat(P.slice(tie+1).map(p=>({...p,s:approach.at(-1).s+p.s-t.s})));
const routes={south:{P:south},north:{P:north},summit:{P}};
for(const [name,route] of Object.entries(routes)) {
  for(const p of route.P) {
    const dx=p.width/2*sin(p.a),dz=p.width/2*cos(p.a);
    p.left=h(p.x-dx,p.z+dz); p.right=h(p.x+dx,p.z-dz);
  }
  route.metrics=measure(route.P,h,name);
}
// Distinguish the residual supplied to the fit from remaining mismatches
// with the protected S1 surface after all masks. No second fit uses them.
const surveyData=survey(h,pads);
let gap={error:0},outside={error:0};
for(const p of P) {
  const ground=h(p.x,p.z),error=abs(ground-p.y);
  const item={error,s:p.s,x:p.x,z:p.z,deck:p.y,reference:p.g,ground};
  if(error>gap.error) gap=item;
  if(!mask(p.x,p.z)&&error>outside.error) outside=item;
}
const shared=south.slice(approach.length-1);
if(shared.some((p,i)=>abs(p.y-P[i+tie].y)>1e-7 || hypot(p.x-P[i+tie].x,p.z-P[i+tie].z)>1e-7))
  throw Error('Shared climb mismatch');
console.log(JSON.stringify({variant,pads,gap,outside,westControls,tie:[t.x,t.z,t.y,t.s],surveyData,metrics:Object.values(routes).map(r=>r.metrics),gates:gates(surveyData,routes)}));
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

// Refill the actual bake's Float32Array, leaving its interpolation closure intact.
const {grid,heightAt}=bakeTerrain();
for(let j=0;j<833;j++) for(let i=0;i<833;i++)
  grid[833*j+i]=h(i*4-1664,j*4-1664);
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
