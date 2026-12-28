// T-032 S2a-0. Run with Node 24 from repo root. No game imports.
import {writeFileSync} from 'node:fs';
import {crc32,deflateSync} from 'node:zlib';

const transition=80;
const cases=[
  // id, x, z, sx, sz, k, amplitude, extra east corridor
  ['A',-1130,850,330,430,2.2,265,0],
  ['B',-1150,860,360,470,1.6,280,0],
  ['C',-1130,850,380,520,1.2,260,0],
  ['D',-1180,790,430,560,1.1,255,0],
  ['E',-1180,790,430,560,1.1,255,100]
];
// S1 copy from 8bddf7a. The null case is the unchanged reference.
const LAND = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-400,-1380],[100,-1450],[260,-1250],[330,-1000],[300,-600],[380,-300],[420,200],[395,620],[400,900],[560,1150],[520,1400],[300,1500],[0,1450],[-300,1500],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
const RIVER = [[-1080,380],[-990,350],[-900,360],[-820,368],[-740,375],[-660,400],[-560,450],[-440,455],[-330,410],[-210,415],[-90,460],[30,470],[150,440],[260,455],[360,470],[480,482]];

const unit = t => Math.min(1, Math.max(0,t));
function ease(a,b,x) {
  const t = unit((x-a)/(b-a));
  return t*t*(3-2*t);
}
function bump(x,z,a,b,r,k=1.6) {
  return Math.exp(-k*((x-a)**2+(z-b)**2)/(r*r));
}

// Zero inside the polygon. The outside blend has zero derivative on the edge.
function offshore(x,z) {
  let inside=false, best=160*160;
  for(let i=0,j=LAND.length-1;i<LAND.length;j=i++) {
    const a=LAND[j], b=LAND[i], dx=b[0]-a[0], dz=b[1]-a[1];
    const u=x-a[0], v=z-a[1];
    if((a[1]>z)!==(b[1]>z) && u<dx*v/dz) inside=!inside;
    const t=unit((u*dx+v*dz)/(dx*dx+dz*dz));
    best=Math.min(best,(u-t*dx)**2+(v-t*dz)**2);
  }
  return inside?0:Math.sqrt(best);
}

// Interpolate the monotone-x Palma centreline with shared endpoint tangents.
function valley(x,z,h,ledge) {
  if(z<100 || z>720 || x< -1300) return h;
  let i=1;
  while(i<RIVER.length-1 && RIVER[i][0]<x) i++;
  const a=RIVER[i-1], b=RIVER[i], p=RIVER[Math.max(0,i-2)], q=RIVER[Math.min(i+1,RIVER.length-1)];
  const dx=b[0]-a[0], t=unit((x-a[0])/dx);
  const center=a[1]+(b[1]-a[1])*t*t*(3-2*t)+dx*t*(1-t)*
    ((1-t)*(b[1]-p[1])/(b[0]-p[0])-t*(q[1]-a[1])/(q[0]-a[0]));
  let bed=52-8*ease(-1080,-880,x)-18*ease(-920,-840,x)
    -22*ease(-880,-700,x)-6.5*ease(-700,480,x);
  const width=12+14*ease(-800,-600,x)+14*ease(200,480,x);
  const d=Math.sqrt((z-center)**2+Math.min(0,x+1080)**2);
  if(ledge) bed+=(44-18*ease(-886,-874,x)-bed)*ease(-920,-886,x)*ease(-840,-874,x)*ease(65,12,d);
  return bed+(h-bed)*ease(width,width+175,d);
}

function baseHeightFn(x,z,c,ledge=!!c) {
  const sea=offshore(x,z);
  if(sea>=160) return -29.4;
  const m=bump(x,z,-1120,720,420,2.2);
  const angle=Math.atan2(z-720,x+1120);
  let h=2.2+230*m*(1+.14*Math.sin(5*angle+.7)*(1-m))
    +40*bump(x,z,-1330,980,240)+30*bump(x,z,-900,1060,200);
  h+=70*bump(0,z,0,-1300,220)*ease(-1550,-1320,x)*ease(350,100,x);
  h+=60*bump(x,0,-1480,0,160)*ease(-750,-450,z)*ease(1150,850,z);
  h+=16*ease(-80,80,x)*ease(650,490,x)*ease(830,970,z)*ease(1400,1260,z);
  const weight=c ? envelope(x,z,c) : 0;
  if(weight) {
    const [,cx,cz,sx,sz,k,H]=c;
    const g=Math.exp(-k*(((x-cx)/sx)**2+((z-cz)/sz)**2));
    const wave=(u,v,t)=>t*(1+.14*Math.sin(5*Math.atan2(v,u)+.7)*(1-t));
    h+=weight*(H*wave(x-cx,z-cz,g)-230*wave(x+1120,z-720,m));
  }
  const shift=c ? weight*c[7] : 0;
  const city=3+9*unit((260-x)/960)+32*bump(x,z,-470,-780,340)
    +45*bump(x,z,-620,560,170)+10*bump(x,z,-250,780,260)+6*bump(x,z,-300,-150,350);
  const mask=ease(-845,-675,x-shift)*ease(330,262,x)*ease(-1060,-940,z)*ease(900,1020,z);
  h=valley(x,z,h+(city-h)*mask,ledge);
  return h+(-29.4-h)*ease(0,160,sea);
}

const {abs,min,max,hypot,cos,sin,atan2,PI}=Math;
const deg=180/PI;
function vistaDistance(x,z) {
  const angle=atan2(z-720,x+1120), r=hypot(x+1120,z-720);
  return max(410-r,r-640,(.66-angle)*450,(angle-1.44)*450);
}
function envelope(x,z,c) {
  return ease(-1450,-1350,x)*ease(-845+c[7],-990+c[7],x)*
    ease(460,600,z)*ease(1282,1100,z)*ease(0,120,vistaDistance(x,z))*
    ease(170,240,hypot(x+620,z-560));
}
function build(c) {
  const [,cx,cz]=c;
  const pads=[[cx,cz,45],[-1280,1000,30],[-1030,640,30]];
  for(const p of pads) p.push(baseHeightFn(p[0],p[1],c));
  pads[0][3]+=2; // keep the observatory near the asymmetric spurs
  function height(x,z) {
    let h=baseHeightFn(x,z,c);
    for(let i=pads.length-1;i>=0;i--) {
      const [a,b,r,y]=pads[i];
      const w=ease(r+transition,r,abs(x-a))*ease(r+transition,r,abs(z-b));
      h+=w*(y-h);
    }
    return h;
  }
  return {height,pads};
}

function survey(c,h,pads) {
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
      if(z<=400) north=max(north,abs(y-baseHeightFn(x,z,null,true)));
      if(x> -845 && z>=460) bleed=max(bleed,d);
      if(x< -1450 || x> -845+c[7] || z<460 || z>1282 || offshore(x,z)) continue;
      if(y>peak) { peak=y; peakX=x; peakZ=z; }
      if(y>100) high++;
      if(y>150) veryHigh++;
      const cliff=x<=-1370 || (z<=520 && x>=-1200);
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
    const count=Math.ceil(span/2);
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
function climb([,x,z],dir,low,high,gap) {
  const p=path();
  let a=atan2(700-z,-735-x),r=hypot(700-z,-735-x);
  for(let i=0;i<9;i++) {
    const end=dir>0?high:low;
    p.arc(x,z,r,a,end-a);
    const dr=i===8?r/2:gap/2;
    p.arc(x+(r-dr)*cos(end),z+(r-dr)*sin(end),dr,end,dir*PI,true);
    r-=2*dr;
    a=end;
    dir=-dir;
  }
  return p.points;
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
function profile(P,h) {
  for(const p of P) {
    const {x,z,a,hair}=p, w=p.width/2, limit=hair?5:4;
    p.ground=h(x,z);
    p.left=h(x-w*sin(a),z+w*cos(a));
    p.right=h(x+w*sin(a),z-w*cos(a));
    p.lo=max(p.left,p.right)-limit;
    p.hi=min(p.left,p.right)+limit;
  }
  const start=P[0],end=P.at(-1);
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
  let grade=0,rise=0,bends=0,hairRadius=Infinity,radius=Infinity;
  let left=0,right=0,padLeft=0,padRight=0,wall=0,fall=0,run=0,heading=Infinity;
  for(let i=0;i<P.length;i++) {
    const p=P[i],q=P[i-1]||p,{x,z,a,s,hair,r}=p,ds=s-q.s;
    if(i) grade=max(grade,100*abs(p.y-q.y)/ds);
    rise+=abs(p.y-q.y);
    const L=abs(p.y-p.left),R=abs(p.y-p.right);
    if(hair) {
      if(!q.hair) bends++;
      hairRadius=min(hairRadius,r);
      padLeft=max(padLeft,L); padRight=max(padRight,R);
    } else {
      radius=min(radius,r);
      left=max(left,L); right=max(right,R);
    }
    // Sample transverse sections of the 20 m buffer and the local fall line.
    for(let d=0;d<=20;d+=4) {
      let steep=false;
      for(const k of d?[-d,d]:[0]) {
        const u=x-k*sin(a),v=z+k*cos(a);
        const gx=(h(u+2,v)-h(u-2,v))/4,gz=(h(u,v+2)-h(u,v-2))/4;
        const slope=hypot(gx,gz);
        if(!d) {
          run=slope>1e-8 && abs(gx*cos(a)+gz*sin(a))>=cos(12/deg)*slope ? run+ds : 0;
          fall=max(fall,run);
        }
        if(slope>.55) steep=true;
      }
      if(steep) { wall+=ds; break; }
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
  return {length,sinuosity:length/hypot(last.x-P[0].x,last.z-P[0].z),heading,bends,
    hairRadius,radius,grade,avg:100*rise/length,left,right,padLeft,padRight,
    wall:wall*100/length,fall};
}
const I9=[-1420,-200];
function search(c,h,kind) {
  let best, tested=0;
  function tryPath(P,controls) {
    tested++;
    const extra=profile(P,h);
    if(!best || extra<best.extra) best={P,extra,controls};
  }
  if(kind==='summit') {
    for(const dir of [1,-1]) for(const low of [-.85,-1.1,-1.35])
      for(const high of [.85,1.1,1.35]) for(const gap of [36,40,44]) {
        const P=climb(c,dir,low,high,gap);
        if(P.at(-1).s>=3500 && P.at(-1).s<=5500) tryPath(P,{dir,low,high,gap});
      }
  } else {
    for(const offset of [-20,0,20]) for(const r of [40,80]) {
      const points=kind==='south' ?
        [I9,[-1440+offset,100],[-1440+offset,400],[-1400+offset,720],c.slice(1,3)] :
        [I9,[-1380+offset,-700],[-1150+offset,-1150],[-900,-1260],[-640,-1180]];
      tryPath(ridge(points,r),{points,r});
    }
  }
  best.tested=tested;
  best.metrics=measure(best.P,h);
  return best;
}

// RGB PNG with an overview at 4 m/px and a detail at 1.5 m/px.
function draw(c,h,pads,routes) {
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
  function chunk(type,data) {
    const b=Buffer.alloc(data.length+12);
    b.writeUInt32BE(data.length); b.write(type,4); data.copy(b,8);
    b.writeUInt32BE(crc32(b.subarray(4,-4)),b.length-4);
    return b;
  }
  const header=Buffer.from([0,0,0,0,0,0,0,0,8,2,0,0,0]);
  header.writeUInt32BE(W); header.writeUInt32BE(H,4);
  writeFileSync(new URL('mountain-'+c[0]+'.png',import.meta.url),Buffer.concat([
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
    if(kind==='summit') Object.assign(checks,{length:m.length>=3500&&m.length<=5500,
      sinuosity:m.sinuosity>=2.2,heading:m.heading>=12,bends:m.bends>=8,
      hairRadius:m.hairRadius>=15,padLeft:m.padLeft<=5,padRight:m.padRight<=5,fall:m.fall<=60});
    for(const [key,value] of Object.entries(checks)) result[kind+'.'+key]=value;
  }
  return Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v?'PASS':'FAIL']));
}

for(const c of cases) {
  const {height,pads}=build(c),terrain=survey(c,height,pads),routes={};
  for(const kind of ['summit','south','north']) routes[kind]=search(c,height,kind);
  const report={id:c[0],pads,terrain,gates:gates(terrain,routes)};
  for(const [kind,{P,controls,metrics,tested}] of Object.entries(routes)) {
    report[kind]={controls,metrics,tested};
    console.log(JSON.stringify({id:c[0],kind,xyzWidth:P.map(p=>[p.x,p.y,p.z,p.width])}));
  }
  console.log(JSON.stringify(report));
  draw(c,height,pads,routes);
}
