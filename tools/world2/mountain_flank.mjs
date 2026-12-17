// T-032 S2a-0b. Survey, profiles and PNG helpers adapted from PR #421.
import {readFileSync,writeFileSync} from 'node:fs';
import {crc32,deflateSync} from 'node:zlib';
import * as C from '../../libs/cannon-es/cannon-es.js';
import {chunk} from '../../js/world2/chunks.js';
import {baseHeightFn,bakeTerrain} from '../../js/world2/terrain.js';

// Load the identical S1 module with only the local Palma bed amendment.
const src=readFileSync(new URL('../../js/world2/terrain.js',import.meta.url),'utf8')
  .replace('const bed=', 'let bed=')
  .replace('return bed+',`bed+=(44-18*ease(-886,-874,x)-bed)*ease(-920,-886,x)*ease(-840,-874,x)*ease(65,12,d);
  return bed+`)+'\nexport {offshore,ease};';
const {offshore,ease,baseHeightFn:ledge}=await import('data:text/javascript,'+encodeURIComponent(src));
const variant=process.argv[2]??'A';
if(!['A','B'].includes(variant)) throw Error('Use A or B');
const broad=variant==='B';
const transition=broad?28:60;
const {abs,min,max,hypot,cos,sin,atan2,PI}=Math;
const deg=180/PI;
function vistaDistance(x,z) {
  const angle=atan2(z-720,x+1120), r=hypot(x+1120,z-720);
  return max(410-r,r-640,(.66-angle)*450,(angle-1.44)*450);
}
function survey(h,pads) {
  const slopes=[];
  let peakX,peakZ,peak=-Infinity, high=0, veryHigh=0, cliffs=0, steep=0, steps=0, worst=0;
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
      if(x> -845 && z>=460) bleed=max(bleed,d);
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
        worst=max(worst,step);
        if(step>2.4) steps++;
      }
    }
  }
  const ranges=pads.map(([a,b,r])=>{
    let lo=Infinity,hi=-Infinity;
    for(let i=-r-transition;i<=r+transition;i++) for(let j=-r-transition;j<=r+transition;j++) {
      const x=a+i,z=b+j,y=h(x,z);
      if(max(abs(i),abs(j))<=r) { lo=min(lo,y); hi=max(hi,y); }
      else {
        const xx=h(x-1,z)+h(x+1,z)-2*y,zz=h(x,z-1)+h(x,z+1)-2*y;
        const xz=(h(x+1,z+1)+h(x-1,z-1)-h(x-1,z+1)-h(x+1,z-1))/4;
        curve=max(curve,(abs(xx+zz)+hypot(xx-zz,2*xz))/2);
      }
    }
    return hi-lo;
  });
  slopes.sort((a,b)=>a-b);
  const N=slopes.length;
  return {peak,padHeight:pads[0][3],peakX,peakZ,area:high*.000016,area150:veryHigh*.000016,median:slopes[N>>1],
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
  return {points,arc,line,reset:s=>length=s};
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

// Smallest uniform extra cut allowance (when endpoints permit) for a 9% profile with fixed endpoints.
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
        const dy=.09*abs(p.s-prev.s);
        p.lo=max(p.lo,prev.lo-dy);
        p.hi=min(p.hi,prev.hi+dy);
      }
      prev=p;
    }
  }
  let extra=0;
  for(const p of P) {
    const reach0=.09*p.s,reach1=.09*(end.s-p.s);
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
function measure(P,h) {
  const last=P.at(-1),length=last.s;
  let worstCross,worstEdge,edge=0,cross=0,grade=0,rise=0,bends=0,hairRadius=Infinity,radius=Infinity;
  let left=0,right=0,padLeft=0,padRight=0,wall=0,fall=0,run=0,heading=Infinity;
  for(let i=0;i<P.length;i++) {
    const p=P[i],q=P[i-1]||p,{x,z,a,s,hair,r}=p,ds=s-q.s;
    if(i) grade=max(grade,100*abs(p.y-q.y)/ds);
    rise+=abs(p.y-q.y);
    const L=abs(p.y-p.left),R=abs(p.y-p.right);
    if(max(L,R)>edge) { edge=max(L,R); worstEdge=[x,z,s]; }
    if(hair) {
      if(!q.hair) bends++;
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
        if(lateral>cross) { cross=lateral; worstCross=[u,v,s,k]; }
        if(d<=20 && slope>.55) steep=true;
      }
      if(steep) p.wall=true;
    }
    if(p.wall) wall+=ds;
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
  return {worstCross,worstEdge,cross,length,sinuosity:length/hypot(last.x-P[0].x,last.z-P[0].z),heading,bends,
    hairRadius,radius,grade,avg:100*rise/length,left,right,padLeft,padRight,
    wall:wall*100/length,fall};
}
const I9=[-1420,-200];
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
      if(abs(x+845)<scale && j%10<5) color=[255,255,244];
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
  png('mountain-flank.png',W,H,raw);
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
  const result={peakOnPad:t.peak<=t.padHeight+1e-8,peak:t.peak>=255,area:t.area>=.4,plateau:t.plateau<=1.5,
    bench1:t.bench1<=1.5,bench2:t.bench2<=1.5,ease:transition>=20,curve:t.curve<=.05,
    steps:t.steps===0,cliff:t.cliff<=20,vista:t.vista<=3,park:t.park<=3,
    suburb:t.suburb===0,north:t.north===0,envelope:t.bleed===0,
    waterfall:abs(t.drop-18)<1e-8 && t.run<=12};
  for(const [kind,{metrics:m}] of Object.entries(routes)) {
    const checks={width:routes[kind].P.every(p=>p.width>=(p.hair?18:15)),grade:m.grade<=9+1e-8,average:m.avg<=8,radius:m.radius>=30,
      left:m.left<=4,right:m.right<=4,wall:m.wall<=15};
    Object.assign(checks,{cross:m.cross<=.5,fall:m.fall<=60});
    if(m.bends) Object.assign(checks,{hairRadius:m.hairRadius>=15,padLeft:m.padLeft<=5,padRight:m.padRight<=5});
    if(kind==='summit') Object.assign(checks,{length:m.length>=3500&&m.length<=5500,
      sinuosity:m.sinuosity>=2.2,heading:m.heading>=12,bends:m.bends>=8});
    for(const [key,value] of Object.entries(checks)) result[kind+'.'+key]=value;
  }
  return Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v?'PASS':'FAIL']));
}

// Each wave starts and ends tangent to a cardinal direction.
function alignment() {
  const p=path(), turns=[];
  function leg(x,z,L,dir,n) {
    const k=2*PI*n/L,A=2.05;
    let prev=0;
    for(let j=0;j<=L;j++) {
      const a=k*j,u=PI*j/L,drift=x===-735?54:16;
      const dx=A*k*sin(a)-drift*PI/(2*L)*sin(u);
      const r=(1+dx*dx)**1.5/abs(A*k*k*cos(a)-drift*(PI/L)**2*cos(u)/2);
      const X=x+A*(1-cos(a))-drift*(1-cos(u))/2,Z=z+dir*j;
      if(!j && p.points.length) continue;
      const q=p.points.at(-1);
      const s=q?q.s+hypot(X-q.x,Z-q.z):0;
      p.points.push({x:X,z:Z,a:atan2(dir,dx),r,hair:false,width:15,s});
      prev=s;
    }
    p.reset(prev);
  }
  leg(-735,700,250,1,3);
  p.arc(-844.5,950,55.5,0,PI,true);
  for(let i=0;i<9;i++) {
    const x=-900-48*i,dir=i%2?1:-1,z=dir>0?620:950;
    leg(x,z,i===8?285:330,dir,4);
    if(i<8) {
      const start=p.points.length;
      p.arc(x-32,z+dir*330,16,0,dir*PI,true);
      turns.push(Math.floor((start+p.points.length-1)/2));
    }
  }
  p.arc(-1342,665,42,0,-PI/2);
  p.line([-1342,623],[-1360,623]);
  const P=p.points;
  for(const q of P) q.y=50+206*max(0,q.s-425)/(P.at(-1).s-425);
  return {P,turns};
}

// Gaussian-weighted deck heights on a local 4 m control lattice.
function terrain(P) {
  const pads=[[-1360,623,45,256],[-1260,broad?1084:1050,30,131],[-1080,broad?520:536,30,123]];
  const plane=x=>60+.45*(-900-x);
  const field=new Map(),key=(i,j)=>i*1024+j;
  for(const {x,z,y} of P) {
    for(let i=Math.ceil((x-116)/4);i<=(x+116)/4;i++)
      for(let j=Math.ceil((z-116)/4);j<=(z+116)/4;j++) {
        const d2=(4*i-x)**2+(4*j-z)**2;
        if(d2>116**2) continue;
        const k=key(i,j);
        if(!field.has(k)) field.set(k,{w:0,h:0,d:Infinity});
        const a=field.get(k),w=Math.exp(-d2/(2*29**2));
        a.w+=w; a.h+=w*(y-plane(x)); a.d=min(a.d,Math.sqrt(d2));
      }
  }
  const weights=t=>[(1-t)**3/6,(4-6*t*t+3*t**3)/6,(1+3*t+3*t*t-3*t**3)/6,t**3/6];
  function height(x,z) {
    const base=ledge(x,z);
    if(x<=-1450||x>=-845||z<=460||z>=1282) return base;
    const mask=ease(-1450,-1405,x)*ease(-845,broad?-878:-895,x)*ease(460,broad?490:505,z)*
      ease(1282,broad?1115:1080,z)*ease(0,70,vistaDistance(x,z))*ease(170,220,hypot(x+620,z-560));

    const i=Math.floor(x/4),j=Math.floor(z/4),u=weights(x/4-i),v=weights(z/4-j);
    let w=0,road=0;
    for(let a=0;a<4;a++) for(let b=0;b<4;b++) {
      const cell=field.get(key(i+a-1,j+b-1));
      if(!cell) continue;
      const f=u[a]*v[b]*ease(116,broad?45:30,cell.d);
      w+=f; road+=f*cell.h/cell.w;
    }
    const lift=max(0,119-base,plane(x)-24-.46*max(0,600-z,z-970)-base);
    const shoulder=broad?base+lift*ease(-960,-1050,x)*ease(460,570,z):base;
    const massif=shoulder+(plane(x)-24-shoulder)*w;
    const graded=shoulder*(1-w)+plane(x)*w+road;
    let h=min(256,max(massif,graded));
    if(broad) {
      const top=max(massif,graded);
      h=top- Math.log1p(Math.exp((top-256)/4))*4;
    }
    for(const [a,b,r,y] of pads)
      h+=(y-h)*ease(r+transition,r,abs(x-a))*ease(r+transition,r,abs(z-b));
    return base+mask*(h-base);
  }
  return {height,pads};
}
const {P,turns}=alignment();
const {height:h,pads}=terrain(P);
let tie=turns[0];
while(P[tie+1].hair) tie++;
const t=P[tie];
const south=ridge([I9,[-1420,100],[-1410,355],[-1320,420],[-975,435],[t.x,510],[t.x,t.z]],45);
const offset=south.at(-1).s-t.s;
for(const q of P.slice(tie+1)) south.push({...q,s:offset+q.s});
const north=ridge([I9,[-1365,-450],[-1330,-600],[-1290,-910],[-1170,-1000],[-900,-1080],[-640,-1180]],40);
const routes={south:{P:south},north:{P:north},summit:{P}};
// Fit and score on the exported polyline. Circular arc lengths are slightly
// longer than the chords and could allow >9% between successive vertices.
for(const {P:line} of Object.values(routes)) {
  for(let i=1;i<line.length;i++) {
    const p=line[i],q=line[i-1];
    p.s=q.s+hypot(p.x-q.x,p.z-q.z);
  }
}
profile(P,h);
profile(north,h);
const approach=south.slice(0,south.length-P.length+tie+1);
profile(approach,h,t.y);
for(let j=tie;j<P.length;j++) south[approach.length-1+j-tie].y=P[j].y;
for(const route of Object.values(routes)) {
  for(const p of route.P) {
    const dx=p.width/2*sin(p.a),dz=p.width/2*cos(p.a);
    p.left=h(p.x-dx,p.z+dz); p.right=h(p.x+dx,p.z-dz);
  }
  route.metrics=measure(route.P,h);
}
const surveyData=survey(h,pads);
const shared=south.slice(approach.length-1);
if(shared.some((p,i)=>abs(p.y-P[i+tie].y)>1e-7 || hypot(p.x-P[i+tie].x,p.z-P[i+tie].z)>1e-7))
  throw Error('Shared climb mismatch');
console.log(JSON.stringify({variant,surveyData,metrics:Object.values(routes).map(r=>r.metrics),gates:gates(surveyData,routes)}));
draw(h,pads,routes);
sections([turns[0],turns[3],turns[7]]);

function sections(indices) {
  const W=1200,H=400,stride=W*3+1,raw=Buffer.alloc(H*stride);
  for(const [panel,index] of indices.entries()) {
    const {x,z,a,y,s}=P[index];
    console.log(JSON.stringify({panel,x,z,s,y,plus9:P[index].left,minus9:P[index].right}));
    for(let col=0;col<400;col++) {
      const d=(col-200)/8,ground=h(x-d*sin(a),z+d*cos(a))-y;
      for(let row=0;row<H;row++) {
        const dy=(200-row)/8;
        let color=dy<ground?[51,106,99]:[23,42,59];
        if(abs(d)<=9 && dy*ground>0 && abs(dy)<abs(ground))
          color=ground>0?[206,94,70]:[75,171,207];
        if(col%40===0||row%40===0) color=color.map(v=>v+18);
        if(abs(dy-ground)<.18) color=[230,245,221];
        if(abs(d)<=9 && abs(dy)<.28) color=[255,195,52];
        if(abs(d)===9 && row%8<4) color=[255,238,199];
        if(panel && col<4) color=[255,255,255];
        raw.set(color,row*stride+1+3*(400*panel+col));
      }
    }
  }
  png('mountain-sections.png',W,H,raw);
}

// Refill the actual bake's Float32Array, leaving its interpolation closure intact.
const {grid,heightAt}=bakeTerrain();
for(let j=0;j<833;j++) for(let i=0;i<833;i++)
  grid[833*j+i]=h(i*4-1664,j*4-1664);
function accuracy(points) {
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
    for(const [x,z] of samples) {
      const y=h(x,z),e=abs(heightAt(x,z)-y);
      if(e>lookup) { lookup=e; worstLookup=[x,z]; }
      from.set(x,y+20,z); to.set(x,y-20,z);
      if(!world.raycastClosest(from,to,{skipBackfaces:true},hit)) { miss++; continue; }
      const d=abs(hit.hitPointWorld.y-y);
      if(d>collider) { collider=d; worstHit=[x,z]; }
    }
    world.removeBody(body);
  }
  return {n:cells.size,lookup,collider,miss,worstLookup,worstHit,pass:!miss&&lookup<=.1&&collider<=.15};
}
for(const [name,r] of Object.entries(routes)) {
  console.log(JSON.stringify({name,accuracy:accuracy(r.P)}));
  console.log(JSON.stringify({name,polyline:r.P.map(p=>[p.x,p.y,p.z,p.width])}));
}
