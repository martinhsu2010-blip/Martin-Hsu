// Run at repository root: node tools/world2/road_route.mjs > js/world2/roads.js
import {readFileSync} from 'node:fs';
import {createWaterData} from '../../js/world2/water.js';
import {bakeTerrain,LAND} from '../../js/world2/terrain.js';
const old=JSON.parse(readFileSync('tools/world_preview/world.js','utf8').match(/const LAND = (\[.*?\]);/)[1]);
const stubs=[['East',391.1,-172.3,8],['F6',318.0,-840.4,6],
  ['F8',-319.5,1495.8,16],['SE',478.4,1022,11]];
const base=bakeTerrain({exact:true}),h=base.heightAt;
const probes=stubs.map(([id,x,z,i])=>{
  const [a,b]=old[i],[c,d]=old[i+1],length=Math.hypot(c-a,d-b);
  const dx=(d-b)/length,dz=(a-c)/length;
  return {id,x,z,dx,dz};
});
const {nx,x0,z0}=base.GRID;
const start=[900,-40],finish=[1100,-330],grade=.09;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const length=pts=>pts.slice(1).reduce((n,p,i)=>n+dist(p,pts[i]),0);
function smooth(pts) {
  for(let pass=0;pass<2;pass++) {
    const out=[pts[0]];
    for(let i=1;i<pts.length;i++) for(const t of [.25,.75]) out.push(mix(pts[i-1],pts[i],t));
    pts=[...out,pts.at(-1)];
  }
  const L=length(pts),n=Math.round(L/8);
  let stations=Array.from({length:n},(_,i)=>L*(i+1)/n),out;
  for(let pass=0;pass<10;pass++) {
    out=[pts[0]];
    for(let i=1,k=0,s=0;i<pts.length;i++) {
      const a=pts[i-1],b=pts[i],l=dist(a,b);
      while(k<n-1 && stations[k]<=s+l) out.push(mix(a,b,(stations[k++]-s)/l));
      s+=l;
    }
    out.push(pts.at(-1));
    const mean=length(out)/n;
    let error=0;
    stations=stations.map((v,i)=>v+(error+=mean-dist(out[i],out[i+1])));
  }
  // Restore the normal lead-out after corner cutting. Two chords cover
  // the full 12 m without introducing an undersized final sample.
  const stub=probes.find(s=>s.x===out[0][0]&&s.z===out[0][1]);
  if(stub&&out.length>3) for(let i=1;i<=2;i++) {
    const d=dist(out[0],out[i]);
    out[i]=[stub.x+stub.dx*d,stub.z+stub.dz*d];
  }
  return out;
}
class Queue {
  q=[];
  push(node) {
    const q=this.q;
    let i=q.length;
    while(i && q[(i-1)>>1].f>node.f) { q[i]=q[(i-1)>>1];i=(i-1)>>1; }
    q[i]=node;
  }
  pop() {
    const q=this.q,head=q[0],tail=q.pop();
    if(q.length) {
      let i=0;
      while(2*i+1<q.length) {
        let j=2*i+1;
        if(j+1<q.length && q[j+1].f<q[j].f) j++;
        if(q[j].f>=tail.f) break;
        q[i]=q[j];i=j;
      }
      q[i]=tail;
    }
    return head;
  }
}
// Traverse downhill. Track the feasible elevation interval as well as planar
// position: a longer traverse can arrive at the same point at a different y.
function* search(rate,margin,maxTurn) {
  const open=new Queue(),seen=new Map(),budget=1.6*dist(start,finish);
  const moves=[];
  for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++) if(Math.abs(i)===1||Math.abs(j)===1)
    moves.push([16*i,16*j,Math.hypot(i,j)*16]);
  open.push({p:finish,s:0,g:0,f:0,y:h(...finish),path:[finish]});
  let found=0;
  while(open.q.length) {
    const n=open.pop(),[x,z]=n.p;
    if(n.s+dist(n.p,start)>budget+22) continue;
    const key=[x,z,n.dir,Math.round(n.s/4),Math.round(n.y*2)].join();
    if(seen.has(key)) continue;
    seen.set(key,n.g);
    if(dist(n.p,start)<26) {
      const pts=smooth([...n.path,start].reverse());
      if(length(pts)<=budget) {
        yield pts;
        if(++found>=60) return;
      }
      continue;
    }
    for(const [dir,[dx,dz,l]] of moves.entries()) {
      if(n.dir!==undefined) {
        const [u,v,r]=moves[n.dir];
        if((u*dx+v*dz)/(l*r)<maxTurn) continue;
      }
      const p=[x+dx,z+dz],s=n.s+l,remain=dist(p,start);
      if(s+remain>budget+22 || p[0]<880 || p[0]>1300 || p[1]>-36 || p[1]<-496) continue;
      const H=h(...p),target=Math.max(n.y-rate*l,Math.min(n.y+rate*l,H));
      if(Math.abs(H-target)>margin || Math.abs(target-h(...start))>rate*(budget+22-s)) continue;
      if(n.path.slice(0,-1).some(q=>dist(p,q)<23)) continue;
      const slope=Math.abs(target-n.y)/l;
      const g=n.g+l*(1+20*Math.max(0,slope-.6*grade));
      open.push({p,s,g,dir,y:target,f:g+remain+20*Math.max(0,Math.abs(target-h(...start))-.6*grade*(budget+22-s)),path:[...n.path,p]});
    }
  }
}
// Evaluate trial beds on the exact Float32 grid. Restore all touched nodes
// before evaluating another path. Sol lies entirely east of OLD.
const {grid}=base;
const nearest=new Float64Array(grid.length).fill(Infinity),targetY=new Float64Array(grid.length);
function trial(pts,rate,ds=1,turn=0,cls='mountain') {
  const [half,blend,window,depth,limit,cross,detour]={
    mountain:[7,14,15,5.5,.09,.04,1.6],freeway:[17,24,40,8,.05,.02,1.35],
    lane:[5,12,15,4,.12,.04,1.5],coast:[10,14,25,5.5,.08,.02,1.35]
  }[cls],R=half+blend;
  const S=[0],Y=pts.map(p=>h(...p)),last=pts.length-1;
  for(let i=1;i<=last;i++) S.push(S[i-1]+dist(pts[i-1],pts[i]));
  const L=S[last],ratio=L/dist(pts[0],pts[last]);
  const ys=Y.map((y,i)=>{
    if(!i||i===last) return y;
    let sum=0,n=0;
    for(let j=0;j<=last;j++) if(Math.abs(S[j]-S[i])<=window) {sum+=Y[j];n++;}
    return sum/n;
  });
  const bend=pts.map(([x,z],i)=>{
    if(!i||i===last) return 0;
    return 1-((x-pts[i-1][0])*(pts[i+1][0]-x)+(z-pts[i-1][1])*(pts[i+1][1]-z))/((S[i]-S[i-1])*(S[i+1]-S[i]));
  });
  const caps=S.map((s,i)=>i===0?0:(s-S[i-1])*Math.min(i===last||i===1&&cls==='lane'?.045:rate,rate/(1+turn*Math.max(bend[i-1],bend[i]))));
  for(let i=1;i<last;i++) {
    const d=caps[i];
    ys[i]=Math.max(ys[i-1]-d,Math.min(ys[i-1]+d,ys[i]));
  }
  for(let i=last-1;i>=0;i--) {
    const d=caps[i+1];
    ys[i]=Math.max(ys[i+1]-d,Math.min(ys[i+1]+d,ys[i]));
  }
  if(Math.abs(ys[0]-Y[0])>1e-6) return null;
  const touched=[],original=[];
  let spacing=0;
  for(let i=1;i<=last;i++) {
    const [x,z]=pts[i-1],[u,v]=pts[i],a=u-x,b=v-z,l=S[i]-S[i-1];
    spacing=Math.max(spacing,Math.abs(l-8));
    for(let Z=Math.ceil((Math.min(z,v)-R)/4)*4;Z<=Math.max(z,v)+R;Z+=4)
      for(let X=Math.ceil((Math.min(x,u)-R)/4)*4;X<=Math.max(x,u)+R;X+=4) {
        const t=Math.min(1,Math.max(0,((X-x)*a+(Z-z)*b)/(l*l)));
        const r=(X-x-t*a)**2+(Z-z-t*b)**2,k=((Z-z0)*nx+X-x0)/4;
        if(r>=R*R||nearest[k]<=r) continue;
        if(nearest[k]===Infinity) touched.push(k);
        nearest[k]=r;
        targetY[k]=ys[i-1]+(ys[i]-ys[i-1])*t;
      }
  }
  const metrics={};
  function record(name,value,x,z,s) {
    if(!metrics[name]||metrics[name].value<value) metrics[name]={value,x,z,s};
  }
  for(const k of touched) {
    const t=Math.max(0,(Math.sqrt(nearest[k])-half)/blend);
    original.push(grid[k]);
    if(grid[k]>=.5 && (cls==='mountain'||!inside(old,x0+(k%nx)*4,z0+Math.floor(k/nx)*4))) grid[k]+=(targetY[k]-grid[k])*(1-t*t*(3-2*t));
    record('depth',Math.abs(grid[k]-original.at(-1)),x0+(k%nx)*4,z0+Math.floor(k/nx)*4);
  }
  const history=[];
  for(let i=1,j=0;i<=last;i++) {
    const [x,z]=pts[i-1],[u,v]=pts[i],l=S[i]-S[i-1],a=(u-x)/l,b=(v-z)/l;
    const sample=s=>{
      const t=s-S[i-1],X=x+a*t,Z=z+b*t,H=h(X,Z);
      record('error',Math.abs(H-ys[i-1]-(ys[i]-ys[i-1])*t/l),X,Z,s);
      record('cross',Math.abs(h(X-half*b,Z+half*a)-h(X+half*b,Z-half*a))/(2*half),X,Z,s);
      return H;
    };
    for(;j*ds<=S[i];j++) {
      const H=sample(j*ds);
      if(j*ds>=20) record('grade',Math.abs(H-history[j-20/ds])/20,x+a*(j*ds-S[i-1]),z+b*(j*ds-S[i-1]),j*ds);
      history.push(H);
    }
    sample(S[i]);
  }
  for(let j=0;j<touched.length;j++) {grid[touched[j]]=original[j];nearest[touched[j]]=Infinity;}
  const factors=[spacing/.5,ratio/detour,metrics.depth.value/depth,metrics.error.value/.05,metrics.cross.value/cross,metrics.grade.value/limit];
  const score=Math.max(...factors);
  return {L,ratio,rate,turn,spacing,metrics,score,pts};
}
let best,tries=0;
for(const [m,t] of [[1.8,0],[2.1,0],[2.5,0],[1.8,-.6],[2.2,-.6],[2.6,-.6]]) {
 for(const pts of search(.089,m,t)) for(const rate of [.089,.088,.087,.086,.085,.084]) for(const turn of [0,.6,1.2,2]) {
   const r=trial(pts,rate,1,turn);tries++;
   if(r && (!best||r.score<best.score)) best=r;
 }
 if(best) console.error(m,t,tries,JSON.stringify({...best,pts:undefined}));
}
if(!best||best.score>1) throw Error('Sol spur failed');
if(best) {
 const r=trial(best.pts,best.rate,1/64,best.turn);
 console.error('dense',JSON.stringify({...r,pts:undefined}));
}

// Only the first 25 nodes are eligible for relocation.
const towns=[[560,-1900],[-560,-1650],[1650,-1280],[1150,-1500],[880,-620],
 [700,300],[1560,-110],[1700,900],[1500,1350],[1650,2000],[-350,1700],
 [700,1650],[750,-1150],[1500,520],[1250,-950],[460,980],[500,-260],
 [1860,-760],[2020,1580],[140,-1420],[-180,2010],[1180,220],[220,1700],
 [500,-860],[1060,-1180],[900,-40],[880,1830],[1950,300],[1740,-1560],
 [1480,2200],[340,1990]];
const names=['Northgate','Knoll','Capeside','Ridgeview','Sol Village','Midvale',
 'Riverside','Eastfield','Downside','Southgate','West Rise','Airport Town',
 'Plainview','Farmgate','Foothill','Hillcrest','East Gate','Eastside Works',
 'Vice Land','Windridge','Vice Speedway','Solar Fields','Cargo Park','Northfield','Orchards'];

// Amendment 9. Bound the centre elevation on one bilinear subcell.
// Only use witnesses that lie in every candidate's 18 m platform.
const laneRadius=2*5+8;
function requiredDepth(x,z,size) {
 const ys=[h(x,z),h(x+size,z),h(x,z+size),h(x+size,z+size)];
 const lo=Math.min(...ys),hi=Math.max(...ys);
 if(hi<1.8) return {low:true};
 let required=0;
 for(let X=4*Math.ceil((x+size-laneRadius)/4);X<=x+laneRadius;X+=4) {
   const dx=Math.max(Math.abs(X-x),Math.abs(X-x-size));
   const half=Math.sqrt(laneRadius**2-dx*dx);
   const top=4*Math.floor((z+half)/4),bottom=4*Math.ceil((z+size-half)/4);
   if(bottom>top) continue;
   for(const Z of [top,bottom]) {
     const H=h(X,Z);
     if((H>hi+4.00001||H<lo-4.00001)&&H>=.5&&!inside(old,X,Z))
       required=Math.max(required,H-hi-1e-5,lo-H-1e-5);
   }
 }
 return {required};
}
const {waterAt}=createWaterData(base);
function inside(poly,x,z) {
 let yes=false;
 for(let i=0;i<poly.length;i++) {
   const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length];
   if((z>b)!==(z>d) && x<a+(z-b)*(c-a)/(d-b)) yes=!yes;
 }
 return yes;
}
// For each intersecting 4 m cell test all four corners: bilinear sea
// heights have no interior minimum. Include rivers via waterAt.
function dry(x,z) {
 if(h(x,z)<1.8 || !inside(LAND,x,z) || inside(old,x,z)) return false;
 for(let a=4*Math.floor((x-40)/4);a<=x+40;a+=4)
   for(let b=4*Math.floor((z-40)/4);b<=z+40;b+=4) {
     if(Math.max(0,Math.abs(a+2-x)-2)**2+Math.max(0,Math.abs(b+2-z)-2)**2>1600) continue;
     if(waterAt(a,b)||waterAt(a+4,b)||waterAt(a,b+4)||waterAt(a+4,b+4)) return false;
   }
 return true;
}
// Keep protected nodes unchanged, including where a platform touches OLD.
function plane(x,z) {
 const y=Math.fround(h(x,z)),R=laneRadius+12;
 let depth=0,slope=0;
 const flat=(a,b)=>inside(old,a,b)||h(a,b)<.5?h(a,b):y;
 for(let a=4*Math.ceil((x-R)/4);a<=x+R;a+=4)
   for(let b=4*Math.ceil((z-R)/4);b<=z+R;b+=4) {
     if((a-x)**2+(b-z)**2>R*R) continue;
     const H=h(a,b);
     const t=Math.max(0,(Math.hypot(a-x,b-z)-laneRadius)/12);
     const change=Math.abs(Math.fround(H+(y-H)*(1-t*t*(3-2*t)))-H);
     if(change>4 && !inside(old,a,b)) return;
     if(t>0) {depth=Math.max(depth,change);continue;}
     const Y=flat(a,b);
     depth=Math.max(depth,Math.abs(H-Y));
     if((a+4-x)**2+(b-z)**2<=laneRadius**2) slope=Math.max(slope,Math.abs(Y-flat(a+4,b))/4);
     if((a-x)**2+(b+4-z)**2<=laneRadius**2) slope=Math.max(slope,Math.abs(Y-flat(a,b+4))/4);
     if(depth>4||slope>.02) return;
   }
 return {depth,slope};
}
function relocate(i,keepOut=110) {
 const segments=FREE.flatMap(r=>r.pts.slice(1).map((p,i)=>[p,r.pts[i]]))
   .filter(([p])=>dist(p,towns[i])<keepOut+320);
 const tooClose=(x,z,size=0)=>segments.some(([[u,v],q])=>{
   if(Math.abs(u-x)>keepOut+size+9||Math.abs(v-z)>keepOut+size+9)return false;
   const dx=q[0]-u,dz=q[1]-v;
   const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
   return Math.hypot(x-u-t*dx,z-v-t*dz)<keepOut-size*Math.SQRT2;
 });
 const origin=towns[i],[u,v]=origin,id=names[i];
 const check=(x,z,searchRadius)=>{
   if(tooClose(x,z)||requiredDepth(x,z,0).required>4 || h(x,z)<1.8) return;
   const bed=plane(x,z);
   if(!bed || !dry(x,z)) return;
   const shift=dist(origin,[x,z]);
   return {id,x,z,origin,moved:shift>0,shift,searchRadius,...bed};
 };
 // Joint sites leave room for the approaches, away from the coast road
 // and on the side of the freeway serving the adjacent towns.
 const joint={Capeside:[1490,-1140],'Eastside Works':[1600,-750],
   'Vice Land':[1936,1864],'Vice Speedway':[-110,1780]}[id];
 if(joint){
   const shift=dist(origin,joint);
   if(shift<=300)return check(...joint,shift<=150?150:300);
 }
 const initial=check(u,v,150);
 if(initial) return initial;
 for(const radius of [150,300]) {
   const q=new Queue();
   function add(x,z,size) {
     const f=Math.hypot(Math.max(0,x-u,u-x-size),Math.max(0,z-v,v-z-size));
     if(f>radius || (radius===300 && f+Math.SQRT2*size<=150)) return;
     const b=requiredDepth(x,z,size);
     if(b.low || b.required>4||tooClose(x,z,size)) return;
     // Reject boxes entirely on the old island or sharing an immutable
     // old grid node far from their possible centre elevations.
     if(x<600 && z>-1500 && z<1600) {
       if(inside(old,x,z)&&inside(old,x+size,z)&&inside(old,x,z+size)&&inside(old,x+size,z+size)) return;
     }
     q.push({x,z,size,f});
   }
   for(let x=Math.floor((u-radius)/4)*4;x<=u+radius;x+=4)
     for(let z=Math.floor((v-radius)/4)*4;z<=v+radius;z+=4) add(x,z,4);
   let pick;
   while(q.q.length) {
     const {f,x,z,size}=q.pop();
     if(pick && f>pick.shift) break;
     if(size>1/16) {
       for(const a of [x,x+size/2]) for(const b of [z,z+size/2]) add(a,b,size/2);
       continue;
     }
     const d=dist(origin,[x,z]);
     if(d>radius || (pick && d>=pick.shift)) continue;
     const candidate=check(x,z,radius);
     if(candidate) pick=candidate;
   }
   if(pick) return pick;
 }
}
const fixed=(id,[x,z],kind)=>({id,x,z,kind,origin:[x,z],moved:false,shift:0,searchRadius:0});
const nodes=names.map((id,i)=>fixed(id,towns[i],'cross'));
for(const [i,id] of ['I12','I14','I15','I16','I17','I18'].entries()) nodes.push(fixed(id,towns[25+i],'interchange'));
nodes.push(fixed('I13',[800,1050],'interchange'));
// Preserve the part A connectivity graph independently of town shifts.
const point=n=>[n.x,n.z];
const links=[
  'Northgate–Windridge',
  'Northgate–Ridgeview',
  'Knoll–Windridge',
  'Northgate–Knoll',
  'Capeside–I16',
  'Capeside–Foothill',
  'Ridgeview–Orchards',
  'Ridgeview–Plainview',
  'Sol Village–Northfield',
  'Sol Village–Foothill',
  'Midvale–I12',
  'Midvale–Solar Fields',
  'Riverside–Solar Fields',
  'Riverside–I15',
  'Eastfield–Farmgate',
  'Eastfield–Downside',
  'Downside–Vice Land',
  'Southgate–I17',
  'Southgate–Vice Land',
  'West Rise–Vice Speedway',
  'West Rise–Cargo Park',
  'Airport Town–I14',
  'Airport Town–Cargo Park',
  'Plainview–Orchards',
  'Plainview–Northfield',
  'Farmgate–Solar Fields',
  'Foothill–Orchards',
  'Hillcrest–I13',
  'Airport Town–Hillcrest',
  'East Gate–I12',
  'Sol Village–East Gate',
  'Capeside–Eastside Works',
  'Foothill–Eastside Works',
  'Plainview–Windridge',
  'Vice Speedway–Cargo Park',
  'Solar Fields–I12',
  'Cargo Park–I18',
  'I14–I18',
  'Farmgate–I15',
  'Ridgeview–I16',
  'I14–I17',
  'Vice Speedway–I18',
  'Airport Town–I13'
];
for(const [id,x,z] of stubs) nodes.push(fixed(id,[x,z],'stub'));
nodes.push(fixed('Sol',finish,'terminal'),
 fixed('Airport1',[830,1400],'via'),fixed('Airport2',[860,1650],'via'));
const byId=new Map(nodes.map(n=>[n.id,n]));
const routes=[
 ['East','I12'],['I12','I15'],['F6','I16'],['I16','I15'],['I15','I17'],
 ['F8','I18'],['SE','I13'],['I13','Airport1'],['Airport1','Airport2'],['Airport2','I14']
].map(([a,b])=>({a:byId.get(a),b:byId.get(b),cls:'freeway'}));
const moves=[];
for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) if(Math.abs(a)===1||Math.abs(b)===1)
 moves.push([16*a,16*b,16*Math.hypot(a,b)]);
const cache=new Map();
const {river2Center,river2Width,river2EndX}=createWaterData(base);
function waterMargin(x,z) {
 const c=Math.cos(-.45),s=Math.sin(-.45),a=x-2090,b=z-300;
 return h(x,z)<1.8 || !!waterAt(x,z) ||
   (x>=1388-40&&x<=river2EndX+40&&Math.abs(z-river2Center(x))<=river2Width(x)+40) ||
   Math.hypot((a*c+b*s)/340,(b*c-a*s)/200)<1 ||
   Math.hypot((x-900)/640,(z-2500)/440)<1;
}
function terrainAt(x,z) {
 const k=x*10000+z;
 let t=cache.get(k);
 if(!t) {
   t={y:h(x,z),old:inside(old,x,z),wet:waterMargin(x,z)};
   cache.set(k,t);
 }
 return t;
}
// Keep a feasible road-height interval through the shoulders of each
// approach. Propagate it on the 16 m lattice, including the end platforms.
function climb(a,b,margin,cosine,rate=.119) {
 const A=point(a),B=point(b),budget=dist(A,B)*1.5;
 const open=new Queue(),seen=new Set(),Y=h(...B);
 const edges=new Map();
 open.push({x:a.x,z:a.z,s:0,g:0,f:0,y:h(...A),dir:-1});
 while(open.q.length) {
   const n=open.pop(),{x,z,dir}=n;
   const key=(x*10000+z)*16+dir;
   if(seen.has(key)) continue;
   seen.add(key);
   const left=Math.hypot(x-b.x,z-b.z);
   if(left<28 && Math.abs(n.y-Y)<=rate*left && n.s+left<=budget+12) {
     const path=[B];
     for(let p=n;p;p=p.prev) path.push([p.x,p.z]);
     const pts=smooth(path.reverse());
     if(length(pts)<=budget && pts.every(([x,z])=>!inside(old,x,z)&&!waterMargin(x,z)))return pts;
   }
   for(let j=0;j<moves.length;j++) {
     const [dx,dz]=moves[j],X=16*Math.round(x/16)+dx,Z=16*Math.round(z/16)+dz;
     const l=Math.hypot(X-x,Z-z),s=n.s+l,d=Math.hypot(X-b.x,Z-b.z);
     if(s+d>budget+12 || seen.has((X*10000+Z)*16+j))continue;
     if(dir>=0) {
       const [u,v,L]=moves[dir];
       if(u*dx+v*dz<cosine*l*L)continue;
     }
     if(blocks.some(r=>Math.hypot(X-a.x,Z-a.z)>28&&Math.hypot(X-b.x,Z-b.z)>28&&r.pts.some(([u,v])=>(u-X)**2+(v-Z)**2<(b.id==="I18"?18:24)**2)))continue;
     if(a.id==="Windridge" && b.id==="Plainview" && s<48 && Z< -1488) continue;
     if(a.id==='Vice Speedway') {
       if(b.id==='West Rise' ? s<65&&X>-150 : s<40&&X< -144) continue;
     }
     const t=terrainAt(X,Z);
     if(t.old||t.wet)continue;
     const k=(x*10000+z)*16+j;
     let bounds=edges.get(k);
     if(!bounds){
       bounds=[];
       for(const f of [.25,.5,.75,1]){
         const u=x+(X-x)*f,v=z+(Z-z)*f;
         const p=h(u+5*(Z-z)/l,v-5*(X-x)/l),q=h(u-5*(Z-z)/l,v+5*(X-x)/l);
         bounds.push([Math.max(p,q)-margin,Math.min(p,q)+margin,h(u,v)]);
       }
       edges.set(k,bounds);
     }
     let y=n.y,ok=true;
     for(let i=0;i<4;i++){
       const [lo,hi,H]=bounds[i];
       const cap=rate*Math.min(l/4,Math.max(0,n.s+l*(i+1)/4-26));
       y=Math.max(y-cap,Math.min(y+cap,H));
       if(y<lo || y>hi) {ok=false;break;}
     }
     if(!ok)continue;
     const g=n.g+l*(1+20*Math.max(0,Math.abs(y-n.y)/l-.072));
     open.push({x:X,z:Z,s,g,f:g+d,dir:j,prev:n,y});
   }
 }
}
function route({a,b,cls},allowDeck=false,extra=0,cap=Infinity) {
 const limit=cls==='coast'?.08:cls==='freeway'?.05:.12,cut=cls==='coast'?4:cls==='freeway'?8:4;
 const start=point(a),end=point(b),budget=dist(start,end)*(cls==='lane'?1.5:1.35);
 const stub=probes.find(t=>t.id===a.id);
 const lead=stub?[start,[a.x+stub.dx*24,a.z+stub.dz*24]]:[start];
 const src=lead.at(-1);
 const open=new Queue(),seen=new Map();
 open.push({p:src,s:length(lead),g:0,f:0,y:h(...src),wet:waterMargin(...src)});
 while(open.q.length) {
   const n=open.pop(),[x,z]=n.p,d=dist(n.p,end);
   const key=x*10000+z;
   if(seen.has(key)) continue;
   seen.set(key,n.g);
   if(d<=26 && n.s+d<=budget+12 && (allowDeck || Math.abs(n.y-h(...end))<=limit*d)) {
     const path=[end];
     for(let t=n;t.prev;t=t.prev) path.push(t.p);
     const pts=smooth([...lead,...path.reverse()]);
     if(length(pts)<=budget && pts.slice(1,-1).every(([u,v])=>!inside(old,u,v)&&(allowDeck||!waterMargin(u,v)))) return pts;
   }
   const ox=Math.round(x/16)*16,oz=Math.round(z/16)*16;
   for(const [dx,dz] of moves) {
     const u=ox+dx,v=oz+dz,l=Math.hypot(u-x,v-z),left=Math.hypot(u-b.x,v-b.z);
     if(n.s+l+left>budget+12||seen.has(u*10000+v)) continue;
     const t=terrainAt(u,v);
     if(cls==='coast'&&!coastal(u,v))continue;
     if(t.old||(!allowDeck&&t.wet)) continue;
     if(extra && [[extra,0],[-extra,0],[0,extra],[0,-extra]].some(([a,b])=>inside(old,u+a,v+b))) continue;
     const deck=t.wet||n.wet;
     if(!deck&&Math.abs(t.y-n.y)>cap*l) continue;
     const y=deck?t.y:Math.min(n.y+limit*l,Math.max(n.y-limit*l,t.y));
     if(Math.abs(y-t.y)>cut) continue;
     const g=n.g+l*(1+20*Math.max(0,Math.abs(y-n.y)/l-.6*limit)+(deck?100:0));
     open.push({p:[u,v],prev:n,g,f:g+left,s:n.s+l,y,wet:t.wet});
   }
 }
}
const blocks=[];
function findPath(r) {
 const wet=waterMargin(...point(r.a))||waterMargin(...point(r.b));
 let pts;
 if(!wet&&r.cls==='lane') {
   if([r.a,r.b].some(n=>['Vice Speedway','Northgate','Windridge'].includes(n.id))) {
     const [a,b]=h(...point(r.a))>h(...point(r.b))?[r.a,r.b]:[r.b,r.a];
     // Jointly selected approaches to the hilltop. Reserve the west
     // shoulder for West Rise, then use separate eastern traverses.
     const tuned=a.id==='Vice Speedway'?{
       'West Rise':[.119,2.35,.65,2],'Cargo Park':[.107,2.35,.4,2],I18:[.119,2.65,.65,.5]
     }[b.id]:a.id==='Northgate'&&b.id==='Windridge'?null:null;
     const choices=tuned?[tuned]:[2.35,2.7,3,3.1].flatMap(m=>[.65,.4,0].map(c=>[.119,m,c,1]));
     outer:for(const [rate,margin,cosine,turn] of choices) {
       pts=climb(a,b,margin,cosine,rate);
       r.turn=turn;
       if(pts) {
         if(a!==r.a)pts.reverse();
         blocks.push(r);console.error('CLIMB',a.id,b.id,margin,cosine,rate);
         break outer;
       }
     }
   }
   if(!pts)for(const cap of [.085,.095,.105,.115,.12]) {
     pts=route(r,false,0,cap)||route({...r,a:r.b,b:r.a},false,0,cap)?.reverse();
     if(pts) break;
   }
 }
 if(!pts&&!wet) pts=route(r)||route({...r,a:r.b,b:r.a})?.reverse();
 if(!pts&&!wet) for(const margin of [12,24,40]) {pts=route(r,false,margin);if(pts) break;}
 const deck=!pts;
 if(!pts) pts=route(r,true)||route({...r,a:r.b,b:r.a},true)?.reverse();
 const d=dist(point(r.a),point(r.b));
 console.error('PATH',r.cls,r.a.id,r.b.id,pts?length(pts).toFixed(2):'none',pts?(length(pts)/d).toFixed(3):'',deck?'deck?':'',pts?.filter(p=>waterMargin(...p)).length);
 r.pts=pts;
 if(pts && !pts.some(p=>waterMargin(...p))) {
   const t=trial(pts,r.cls==='lane'?.119:.049,1,1,r.cls);
   if(!t||t.score>1) console.error('TRIAL',r.a.id,r.b.id,JSON.stringify(t?.metrics));
 }
}

routes.forEach(findPath);
// Allocate the total length requirement across the long freeway links.
// Explore alternating traverses on the lattice, retaining only legal
// links; never count the mountain spur or a duplicate segment.
function alternate(r) {
 const A=point(r.a),B=point(r.b),D=dist(A,B),dx=B[0]-A[0],dz=B[1]-A[1];
 const stub=probes.find(p=>p.id===r.a.id);
 const lead=stub?[A,[A[0]+stub.dx*24,A[1]+stub.dz*24]]:[A];
 const controls=(t,k)=>[16*Math.round((A[0]+dx*t-dz*k)/16),16*Math.round((A[1]+dz*t+dx*k)/16)];
 let candidate;
 for(const frequency of (r.a.id==='I16'?[4,5,6,7,8,9]:[2,3,4,1,5])) for(const sign of [1,-1]) {
   for(const f of [.405,.425,.445,.385,.465,.365,.485]) {
     let way=Array.from({length:frequency},(_,i)=>{
       const k=sign*(i%2?-1:1)*f/frequency;
       return controls((i+.5)/frequency,k+(r.a.id==='I16'?.06:0));
     });
     if(r.a.id==='I16') {
       const w=16*Math.round(f*D/16/5.5);
       const k=16*(frequency-6);
       way=[[1760,-1312],[1664-w,-1008+k],[1712+w,-768],[1744-w,-528-k],[1888,-240+sign*48]];
     }
     if(r.a.id==='I13' && way[0][0]<800) continue;
     if(r.a.id==='I12') {
       way[way.length-1]=[1792,240];
       if(way[0][1]<0) way[0][1]+=32;
     }
     if(r.a.id==='I15') {
       if(frequency!==2) continue;
       way=[[1424,544+16*Math.round((f-.425)*50)],[1872,1760]];
       if(way[0][1]>544)continue;

     }
     if(r.a.id==='I16') way[2][0]=1840;
     if(r.a.id==='F8') {
       way=[[-288,1680],[160+16*frequency,1648],[304+sign*16,1920+16*Math.round((f-.365)*50)]];
       if(dist(way[2],B)<60) continue;
     }
     if(r.a.id==='F6') way.push([1664,-1504]);

     if(way.some(p=>inside(old,...p)||waterMargin(...p))) continue;
     const raw=lead.slice();
     let ok=true;
     for(const q of [...way,B]) {
       const [x,z]=raw.at(-1),a={x,z},b={x:q[0],z:q[1]};
       const wet=waterMargin(x,z)||waterMargin(...q);
       const segment=wet ? Array.from({length:Math.ceil(dist([x,z],q)/8)+1},(_,i)=>mix([x,z],q,i/Math.ceil(dist([x,z],q)/8))) : route({a,b,cls:'freeway'}) || (r.a.id==='I16' && route({a,b,cls:'freeway'},true));
       if(!segment){ok=false;break;}
       raw.push(...segment.slice(1).filter((_,i)=>i%3===2));
       if(dist(q,raw.at(-1))>1) raw.push(q);
     }
     if(!ok) continue;
     const pts=smooth(raw),L=length(pts);
     if(L>D*1.35 || L<=(candidate?.L||length(r.pts))) continue;
     if(pts.some((p,i)=>i>0&&(inside(old,...p)||Math.abs(dist(p,pts[i-1])-8)>.5))) continue;
     const deckAt=p=>waterMargin(...p)||['I15','I16'].some(id=>dist(p,point(byId.get(id)))<=41);
     let first=pts.findIndex(p=>!deckAt(p)),last=pts.findLastIndex(p=>!deckAt(p));
     if(first>=last || (r.a.id!=='I16' && pts.slice(first,last+1).some(p=>deckAt(p)))) continue;
     const run=pts.slice(first,last+1);
     const runs=[[]];
     for(const p of run) {
       if(deckAt(p)) {
         if(runs.at(-1).length) runs.push([]);
       } else runs.at(-1).push(p);
     }
     if(runs.some(g=>g.length<5 || length(g)>dist(g[0],g.at(-1))*1.35))continue;
     let score=Infinity,profile;
     for(const turn of [1,3,6,10,15,20]) {
       const trials=runs.map(g=>trial(g,.049,1,turn,'freeway'));
       if(trials.some(t=>!t)) continue;
       const worst=trials.sort((a,b)=>b.score-a.score)[0];
       if(worst.score<score) {score=worst.score;profile={turn,metrics:worst.metrics};}
       if(score<=1) break;
     }
     if(score>1) continue;
     candidate={L,pts,way,...profile,score};
     if(L>D*1.34) return candidate;
   }
 }
 return candidate;
}
for(const r of routes.slice(0,9)) {
 const c=alternate(r);
 console.error('ALT',r.a.id,r.b.id,JSON.stringify(c&&{...c,pts:undefined}));
 if(c) {r.pts=c.pts;r.turn=c.turn;}
}
console.error('TOTAL',routes.slice(0,10).reduce((n,r)=>n+length(r.pts),0));
const FREE=routes.slice(0,10);
// Open the two acute freeway forks before positioning the lane tangents.
function fan(r,reverse,angle,count){
 const pts=reverse?r.pts.slice().reverse():r.pts;
 const n=reverse?r.b:r.a;
 const a=angle*Math.PI/180;
 const lead=[0,42,56].map(d=>[n.x+d*Math.cos(a),n.z+d*Math.sin(a)]);
 const path=[...smooth([...lead,pts[count]]),...pts.slice(count+1)];
 r.pts=reverse?path.reverse():path;
}
fan(FREE[0],true,171,18);
fan(FREE[1],false,46,14);
fan(FREE[2],true,161,25);
fan(FREE[3],false,58,16);
const bend=FREE[2].pts;
bend.splice(130,10,...smooth([bend[129],bend[140]]).slice(1,-1));
for(let i=0;i<FREE.length;i++) for(let j=i+1;j<FREE.length;j++) {
 const a=FREE[i],b=FREE[j];
 const common=[a.a,a.b].filter(n=>n===b.a||n===b.b);
 const overlap=a.pts.filter(p=>!waterMargin(...p)&&!common.some(n=>dist(p,point(n))<=42)&&b.pts.some(q=>!waterMargin(...q)&&dist(p,q)<34));
 if(overlap.length) throw Error('Freeway overlap: '+a.a.id+' / '+b.a.id);
}

for(let i=0;i<names.length;i++) {
 const node=relocate(i) ?? relocate(i,80);
 console.error('SITE',names[i],JSON.stringify(node));
 if(!node) throw Error('No site within 300 m: '+names[i]);
 Object.assign(nodes[i],node);
}

for(const key of links) {
 const [a,b]=key.split('–').map(id=>byId.get(id));
 routes.push({a,b,cls:'lane'});
}
routes.slice(10).forEach(findPath);
function shoreDist(x,z) {
 let d=Infinity;
 for(let i=0;i<LAND.length;i++) {
  const [a,b]=LAND[i],[c,e]=LAND[(i+1)%LAND.length],u=c-a,v=e-b;
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
  d=Math.min(d,(x-a-t*u)**2+(z-b-t*v)**2);
 }
 return Math.sqrt(d);
}
function coastal(x,z) {
 const d=shoreDist(x,z);
 return d>=30 && d<=270 && inside(LAND,x,z) && !inside(old,x,z);
}
const coastPts=[[-704,-1504],[-784,-1712],[-512,-1856],[304,-1952],[960,-1856],
 [1552,-1696],[1672,-1640],[1740,-1560],[1788,-1456],[1808,-1404],[1824,-1328],[1856,-1232],[1952,-688],[1984,-96],[2048,464],[1920,1200],
 [1968,1584],[2048,1744],[1760,2128],[1488,2288],[1280,2304],[624,2256],[-48,2112],[-512,1808],[-560,1488]];
function coast(test) {
 for(let i=1;i<test.length;i++) {
  const via=k=>k===7?byId.get('I16'):fixed('C'+k,test[k],'via');
  const a=via(i-1),b=via(i),cls='coast';
  const wet=waterMargin(a.x,a.z)||waterMargin(b.x,b.z);
  const pts=i===7?smooth([point(a),[1720,-1625],point(b)]):
   i===8?smooth([point(a),[1808,-1558],point(b)]):
   [6,9].includes(i)?smooth([point(a),point(b)]):(!wet&&route({a,b,cls}))||route({a,b,cls},true);
  const run=pts?.filter(p=>!waterMargin(...p));
  let turn=i===22?4:2,r=run?.length>=5&&run.length===pts?.length?trial(run,.079,1,turn,cls):null;
  if(r&&r.score>1) for(const t of [4,6,10]) {
   const alt=trial(run,.079,1,t,cls);
   if(alt&&alt.score<r.score) {r=alt;turn=t;}
   if(r.score<=1) break;
  }
  if(!pts || pts.some(p=>!coastal(...p)&&!([6,7,8].includes(i)&&waterMargin(...p)))) throw Error('Invalid coast leg '+i);
  routes.push({a,b,cls,pts,turn});
  console.error('COAST',i,pts&&Math.round(length(pts)),pts&&pts.length-run.length,pts?.filter(p=>!coastal(...p)).length,r?.score,r?.score>1?JSON.stringify(r.metrics):'');
 }
}
coast(coastPts);
for(const r of routes.filter(t=>t.cls==='coast')) for(const f of FREE) {
 const hits=r.pts.filter(p=>dist(p,[1740,-1560])>55&&!waterMargin(...p)&&f.pts.some(q=>dist(p,q)<35&&!waterMargin(...q)));
 if(hits.length) throw Error('Coast contact: '+r.a.id+' / '+f.a.id);
}
routes.push({cls:'mountain',a:byId.get('I12'),b:byId.get('Sol'),pts:best.pts,turn:best.turn});
// Straight tangents through each rim, then blend to the terrain route.
// Bearings are measured clockwise from +x in the x,z plane.
function radial(node,degrees){
 const a=degrees*Math.PI/180;
 return [0,64,80,92].map(d=>[node.x+d*Math.cos(a),node.z+d*Math.sin(a)]);
}
const south=routes.find(r=>r.a.id==='C17');
south.pts=smooth([point(south.a),[2048,1800],[1890,1980],point(south.b)]);
const approaches={
 'Farmgate–I15':[null,81,[1790,475],[1920,424]],
 'Plainview–Orchards':[null,null,[800,-1140]],
 'Midvale–I12':[null,117], 'East Gate–I12':[null,229,[730,-202]],
 'Solar Fields–I12':[null,98,[1000,190]],
 'Airport Town–I14':[null,193], 'I14–I18':[165,340],
 'I14–I17':[22,210], 'Southgate–I17':[null,356],
 'Hillcrest–I13':[null,212,[439,899],[590,912]], 'Airport Town–I13':[null,90],
 'Cargo Park–I18':[null,147,[160,1900]], 'Vice Speedway–I18':[null,125,[-35,1815],[52,1870],[104,2016]],
 'Capeside–I16':[null,109,[1586,-1168],[1649,-1240],[1690,-1320]],
 'Ridgeview–I16':[null,212,[1380,-1360],[1580,-1370],[1625,-1490],[1635,-1570]],
 'West Rise–Cargo Park':[null,null,[-270,1718],[-100,1710],[40,1710]],
 'Vice Speedway–Cargo Park':[null,null,[-40,1778],[50,1790]],
 'Downside–Vice Land':[null,null,[1810,1460],[1850,1580],[1940,1700]],
 'Southgate–Vice Land':[null,null,[1810,1950]],
};
for(const r of routes){
 const spec=approaches[r.a.id+'–'+r.b.id];
 if(!spec)continue;
 const [a,b,...way]=spec;
 r.pts=smooth([...(a===null?[point(r.a)]:radial(r.a,a)),...way,
   ...(b===null?[point(r.b)]:radial(r.b,b).reverse())]);
}
const widths={mountain:7,lane:5,coast:10,freeway:17};
const speeds={mountain:45,lane:40,coast:80,freeway:110};
const CROSS={
 freeway:[{w:3,kind:'shoulder'},{w:3.75,kind:'lane',dir:-1},{w:3.75,kind:'lane',dir:-1},{w:3.75,kind:'lane',dir:-1},{w:1,kind:'shoulder'},{w:3.5,kind:'median'},{w:1,kind:'shoulder'},{w:3.75,kind:'lane',dir:1},{w:3.75,kind:'lane',dir:1},{w:3.75,kind:'lane',dir:1},{w:3,kind:'shoulder'}],
 coast:[{w:2.7,kind:'shoulder'},{w:3.65,kind:'lane',dir:-1},{w:3.65,kind:'lane',dir:-1},{w:3.65,kind:'lane',dir:1},{w:3.65,kind:'lane',dir:1},{w:2.7,kind:'shoulder'}],
 mountain:[{w:1.5,kind:'verge'},{w:1.85,kind:'shoulder'},{w:3.65,kind:'lane',dir:-1},{w:3.65,kind:'lane',dir:1},{w:1.85,kind:'shoulder'},{w:1.5,kind:'verge'}],
 lane:[{w:1.35,kind:'shoulder'},{w:3.65,kind:'lane',dir:-1},{w:3.65,kind:'lane',dir:1},{w:1.35,kind:'shoulder'}]
};
const roads=[],major=routes.filter(r=>r.cls!=='lane');
for(const r of routes) {
 const {pts,cls,a,b}=r;
 const link=[a.id,b.id].join('–');
 const skip=pts.map((p,i)=>{
   if(waterMargin(...p)||([a,b].some(n=>n.id==='I16')&&dist(p,[1740,-1560])<=(a.id==='F6'?50:a.id==='Capeside'?57:100))) return 'water';
   if(cls==='freeway' && ['I15','I16'].some(id=>dist(p,point(byId.get(id)))<=widths.freeway+24)) return 'water';
   if(cls==='freeway' && p[0]>=1388-48 && p[0]<=river2EndX+48 && Math.abs(p[1]-river2Center(p[0]))<=river2Width(p[0])+48) return 'water';
   if(cls==='lane') for(const f of major) {
     const shared=[a,b].find(n=>n===f.a||n===f.b);
     if(shared && dist(p,point(shared))<=42) continue;
     if(f.pts.some(q=>dist(q,p)<widths[f.cls]+(r.a.id==="Ridgeview"?20:r.b.id==="I18"?13:16) && !waterMargin(...q))) return 'cross';
   }
   return '';
 });
 const gaps=skip.slice(1).map((w,i)=>w||skip[i]);
 // Absorb isolated strip ends shorter than the junction platform into the
 // adjacent crossing. Never create an unconnected patch on top of a deck.
 if(cls==='lane') for(const rev of [false,true]) {
   if(rev) gaps.reverse();
   const k=gaps.findIndex(Boolean);
   if(k>0 && k*8<=48) gaps.fill(gaps[k],0,k);
   if(rev) gaps.reverse();
 }
 if(cls==='lane') for(let i=0;i<gaps.length;) {
   let j=i+1;
   while(j<gaps.length&&!!gaps[i]===!!gaps[j]) j++;
   if(!gaps[i] && i>0 && j<gaps.length && j-i<=2) gaps.fill('cross',i,j);
   i=j;
 }
 // Reserve the downhill abutment before grading the hillside. Extending
 // a finished cut here would remove more than a metre of fill.
 const reserve={'Airport Town–Hillcrest':9,'Downside–Vice Land':11}[link];
 if(reserve){
   const k=gaps.lastIndexOf('cross')+1;
   gaps.fill('cross',k,k+reserve);
   if(link==='Airport Town–Hillcrest')gaps.fill('cross',gaps.indexOf('cross')-16,gaps.indexOf('cross'));
 }
 for(let i=0;i<gaps.length;) {
   let j=i+1;
   while(j<gaps.length&&!!gaps[i]===!!gaps[j]) j++;
   const id=link+'#'+i;
   const run=pts.slice(i,j+1);
   const data={id,link,cls,pts:run,half:widths[cls],speed:speeds[cls],district:a.id,
     turn:r.turn||1,from:i===0?a.id:null,to:j===gaps.length?b.id:null};
   if(link==='Airport Town–Hillcrest'&&!i){data.context=pts.slice(0,j+17);data.offset=0;}
   if(reserve&&!gaps[i]&&i){data.context=pts.slice(i-reserve);data.offset=reserve;}
   if(!gaps[i]&&link==='F6–I16')data.rim=3.2;
   if(gaps[i]) {data.needsDeck=true;data.reason=gaps[i];}
   roads.push(data);
   i=j;
 }
}
const junctions=nodes.map(({id,x,z,kind,origin,moved,searchRadius})=>({
 id,x,z,origin,moved,searchRadius,kind:kind==='stub'?'merge':kind,
 roads:roads.filter(r=>r.from===id||r.to===id).map(r=>r.id)
})).filter(n=>n.kind!=='via'&&n.kind!=='terminal');
// Part B. Keep the original approach profiles as smoothing context when a
// ramp takes the last few stations. Only the surviving points get a bed.
const design=process.argv.includes('--beds')?structuredClone({roads,junctions}):null;
const ground=bakeTerrain({roads,junctions,exact:true});
const freeways=roads.filter(r=>r.cls==='freeway'&&!r.needsDeck);
function crossing(p,local=false){
 let d=Infinity,y,id;
 for(const f of freeways) for(let i=1;i<f.pts.length;i++){
  if(local&&(Math.abs(f.pts[i][0]-p[0])>30||Math.abs(f.pts[i][1]-p[1])>30))continue;
  const a=f.pts[i-1],b=f.pts[i],u=b[0]-a[0],v=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v)));
  const l=dist(p,mix(a,b,t));
  if(l<d){
   const Y=ground.profiles.get(f.id);
   d=l;y=Y[i-1]+t*(Y[i]-Y[i-1]);id=f.id;
  }
 }
 return {d,y,id};
}
function nearWater([x,z]){
 if(waterAt(x,z))return true;
 for(let i=0;i<48;i++)if(waterAt(x+12*Math.cos(i*Math.PI/24),z+12*Math.sin(i*Math.PI/24)))return true;
 return false;
}
// The greatest feasible profile has saturated slopes with a rounded crest.
// Shoot for the far end, then minimise peak grade by bisection.
function roof(P,A,B,floors,cap,step,checks,flatStart,flatEnd){
 const ds=P.slice(1).map((p,i)=>dist(p,P[i]));
 function valid(Y){
  return Y.every((y,i)=>y>=floors[i]-1e-9)&&checks.every(([i,t,y])=>Y[i]+t*(Y[i+1]-Y[i])>=y);
 }
 function shoot(g){
  let lo=-10,hi=ds.length+10;
  const Y=[A];
  for(let iter=0;iter<48;iter++){
   const c=(lo+hi)/2;
   for(let i=0;i<ds.length;i++)Y[i+1]=Y[i]+ds[i]*Math.max(-Math.min(g,flatEnd?(ds.length-i)*step:g),Math.min(g,flatStart?(i+1)*step:g,(c-i)*step));
   if(Y.at(-1)<B)lo=c;else hi=c;
  }
  return Math.abs(Y.at(-1)-B)<1e-7&&valid(Y)?Y:null;
 }
 let best=shoot(cap),low=0;
 if(!best)return null;
 for(let n=0;n<24;n++){
  const m=(low+cap)/2,y=shoot(m);
  if(y){best=y;cap=m;}else low=m;
 }
 // Round the crest into a plateau without changing either abutment.
 let top=Math.max(...best),bottom=Math.max(A,B,...floors),result=best;
 for(let k=0;k<14;k++){
  const level=(top+bottom)/2,Y=best.map(v=>Math.min(v,level));
  for(let n=0;n<180;n++)for(let i=1;i<ds.length;i++){
   const a=ds[i-1],b=ds[i];
   Y[i]=Math.min(Y[i],(b*Y[i-1]+a*Y[i+1]+step*a*b)/(a+b));
  }
  if(valid(Y)){result=Y;top=level;}else bottom=level;
 }
 return result;
}
const runs=roads.filter(r=>r.needsDeck);
// The two lane gaps originally followed the same polyline. Fan the five
// approaches out before the rim, keeping both endpoints and all land fixed.
const angles={'I12–I15':180,'I16–I15':283,'I15–I17':132,'Farmgate–I15':81,'Riverside–I15':231};
for(const r of runs){
 if(r.from==='I15'||r.to==='I15'){
  const a=angles[r.link]*Math.PI/180,at=s=>[1950+s*Math.cos(a),300+s*Math.sin(a)];
  const p=r.from==='I15'?r.pts.at(-1):r.pts[0];
  const approach=smooth([p,at(85),at(74),at(62),[1950,300]]);
  r.pts=r.from==='I15'?approach.reverse():approach;
 }
 if(r.reason==='water')r.kind=r.pts.some(nearWater)?'bridge':'causeway';
 // Hillcrest's nearest point misses the carriageway + 3 m. The
 // approach cut there changes the Part A grid by 2.714 m (RB3).
 else if(r.from||r.to||r.link==='East Gate–I12'||r.id==='Hillcrest–I13#10')r.reason='access';
 else {r.kind='overpass';r.over=crossing(r.pts[r.pts.length>>1]).id;}
}
function solve(group,probe=false){
 const first=group[0],last=group.at(-1),lane=first.kind==='overpass';
 const prev=roads[roads.indexOf(first)-1],next=roads[roads.indexOf(last)+1];
 const left=first.from?null:prev,right=last.to?null:next;
 const path=[...first.pts],cuts=[];
 for(const [i,r] of group.entries())if(i){
  const mid=roads[roads.indexOf(r)-1];
  if(!mid.needsDeck){
   const j=Math.floor(mid.pts.length/2);
   cuts.push(path.length-1+(r.reason==='water'?mid.pts.length-1:j));
   path.push(...mid.pts.slice(1));mid.absorbed=true;
  }else cuts.push(path.length-1);
  path.push(...r.pts.slice(1));
 }
 const level={I15:4,I16:3.2};
 const start=level[first.from]?6:0,end=level[last.to]?6:0;
 const L=lane&&left?left.pts.length-2:0,R=lane&&right?right.pts.length-2:0;
 const cache=new Map();
 function floor(p){
  if(cache.has(p))return cache.get(p);
  let y=ground.heightAt(...p)+.315;
  if(nearWater(p))y=Math.max(3.01,y);
  if(lane){
   const f=crossing(p);
   if(f.d<=20.5)y=Math.max(y,f.y+6.22);
  }
  cache.set(p,y);return y;
 }
 const tests=new Map();
 // Check both outside edges of the 0.9 m slab. Oblique crossings
 // occupy more of the approach than a centreline test would suggest.
 function samples(P,i){
  const p=P[i],q=P[i+1];
  if(!tests.has(p)){
   const line=[];
   for(let k=0;k<=64;k++){
    const t=k/64,mid=mix(p,q,t);
    let height=-Infinity;
    for(const offset of [-5.8,0,5.8]){
     const a=P[i-1]||p,b=P[i+2]||q;
     const [x,z]=mix([(a[1]-q[1])/dist(a,q),(q[0]-a[0])/dist(a,q)],
       [(p[1]-b[1])/dist(p,b),(b[0]-p[0])/dist(p,b)],t);
     const f=crossing([mid[0]+x*offset,mid[1]+z*offset],true);
     if(f.d<=20.1)height=Math.max(height,f.y+6.19);
    }
    if(Number.isFinite(height))line.push([t,height]);
   }
   tests.set(p,line);
  }
  return tests.get(p);
 }
 const limits=lane?[[.1,.015],[.12,.015],[.12,.03]]:[[first.cls==='freeway'?.05:first.cls==='lane'?.12:.08,.015]];
 for(const [cap,step] of limits)for(let n=0;n<=L+R;n++)for(let a=Math.max(0,n-R);a<=Math.min(n,L);a++){
  const b=n-a;
  if(a&&left.from&&length(left.pts.slice(0,-a))<18||b&&right.to&&length(right.pts.slice(b))<18)continue;
  const P=[...a?left.pts.slice(-1-a,-1):[],...path,...b?right.pts.slice(1,b+1):[]];
  const A=left?ground.profiles.get(left.id).at(-1-a):level[first.from],B=right?ground.profiles.get(right.id)[b]:level[last.to];
  const part=P.slice(start,P.length-end);
  const floors=part.map((p,i)=>!i||i===part.length-1||i===1&&!start&&dist(p,part[0])<=8||i===part.length-2&&!end&&dist(p,part.at(-1))<=8?-Infinity:floor(p));
  const checks=lane?part.slice(1).flatMap((q,i)=>samples(part,i).map(([t,y])=>[i,t,y])):[];
  const ys=roof(part,A,B,floors,cap,step,checks,start,end);
  if(!ys)continue;
  if(probe)return {a,b};
  const Y=[...Array(start).fill(A),...ys,...Array(end).fill(B)];
  for(const [r,k,m] of [[left,0,a],[right,b,b]])if(m){
   r.context=r.pts;r.offset=k;r.pts=r.pts.slice(k,r.pts.length-m+k);
  }
  const split=[0,...cuts.map(k=>k+a),P.length-1];
  group.forEach((r,i)=>{
   r.deck=true;r.pts=P.slice(split[i],split[i+1]+1);r.y=Y.slice(split[i],split[i+1]+1);
  });
  console.error('SPAN',first.id,a,b,cap,step,length(P),Math.max(...Y));
  return;
 }
 if(probe)return null;
 if(group.length!==1||!lane)throw Error('unreachable '+first.id);
 console.error('DEFER',first.id,L,R);
 first.reason='access';delete first.kind;delete first.over;
}
// If an abutment is pinned, try a small lateral correction inside the
// original gap before deferring. Preserve every land point and both seams.
for(const r of runs)if(r.kind==='overpass'&&['Plainview–Orchards','Solar Fields–I12'].includes(r.link)){
 const original=r.pts,[x,z]=original[0],[u,v]=original.at(-1),L=length(original);
 for(const shift of [0,2,-2,4,-4,6,-6,8,-8,10,-10,12,-12,14,-14,16,-16,18,-18,20,-20]){
  r.pts=!shift?original:smooth(original.map(([a,b],i)=>{
   const t=shift*Math.sin(i*Math.PI/(original.length-1))**2/L;
   return [a+t*(z-v),b+t*(u-x)];
  }));
  if(solve([r],true)){console.error('OFFSET',r.id,shift);break;}
  r.pts=original;
 }
}
for(const r of runs)if(r.kind&&!r.deck){
 const group=[r];
 while(true){
  const last=group.at(-1),i=roads.indexOf(last);
  const n=last.to?roads.find(q=>q.from===last.to&&q.cls===last.cls&&q.kind&&!q.deck):roads[i+2];
  if(!n||['I15','I16'].includes(last.to)||!n.kind||(!last.to&&last.link!==n.link))break;
  if(!last.to){
   const groundRun=roads[i+1].pts;
   if(length(groundRun)>=60){
    if(last.kind!=='overpass'||n.kind!=='overpass')break;
    const l=solve([last],true),r=solve([n],true);
    if(l&&r&&length(groundRun.slice(l.b,groundRun.length-r.a))>=60)break;
   }
  }
  group.push(n);
 }
 solve(group);
}
for(let i=roads.length-1;i>=0;i--)if(roads[i].absorbed)roads.splice(i,1);
// Add a quadratic ordinate measured from the tangent point. Its derivative
// reaches zero there, so the rest of the crest and the clearance survive.
for(const [i,r] of roads.entries())if(r.deck)for(const reverse of [false,true]){
 const land=roads[i+(reverse?1:-1)];
 if(!land||land.link!==r.link||land.needsDeck)continue;
 const k=j=>reverse?r.y.length-1-j:j;
 const grade=(r.y[k(1)]-r.y[k(0)])/dist(r.pts[k(1)],r.pts[k(0)]);
 const rise=r.link==='C21–C22'?.03:r.over?
   (land.pts.length===4?(reverse?.43:.41):r.link==='Downside–Vice Land'&&!reverse?.74:
     r.link==='Airport Town–Cargo Park'&&reverse?.72:.62):
   Math.max(0,Math.min(.38,grade*8+.08));
 const L=Math.min(land.pts.length===4?25:32,length(r.pts)-48*(r.from==='I16'||r.to==='I16'));
 if(L>0)for(let j=0,d=0;j<r.y.length&&d<L;j++){
   if(j)d+=dist(r.pts[k(j-1)],r.pts[k(j)]);
   r.y[k(j)]+=rise*Math.max(0,1-d/L)**2;
 }
 const side=reverse?'entry':'exit';
 land[side]=rise;
 // Grade the same approach in the pre-extension survey. Keep every
 // original station, including those replaced by the elevated ramp.
 if(design){
   const before=design.roads.find(a=>a.id===land.id);
   before[side]=rise;
   before[side+'Inset']=before.pts.length-land.pts.length;
 }
}
if(design){
 process.stdout.write(JSON.stringify(design));
}else{
const platforms=['I15','I16'].map(id=>({id,kind:'platform',cls:'freeway',half:42,
 pts:[point(byId.get(id))],y:[id==='I15'?4:3.2],from:id,to:id,needsDeck:true,deck:true}));
console.error('ROAD COUNT',roads.length,'deck',roads.filter(r=>r.needsDeck).length);
// Emit metric coordinates as decimals, including exact lattice positions.
// Keep integer indices and metadata distinct from distances in metres.
function coordinate(key,value) {
  const metres=key==='x'||key==='z'||(Array.isArray(this)&&this.length===2);
  return metres&&Number.isInteger(value)?JSON.rawJSON(value.toFixed(1)):value;
}
// Keep the large source one-byte while preserving the Unicode link IDs.
const output=(key,rows)=>'export const '+key+' = [\n'+rows.map(o=>'  '+JSON.stringify(o,coordinate).replaceAll('–','\\u2013')).join(',\n')+'\n];\n';
// Share station and profile arrays instead of parsing the deck data twice.
const deckSource=`export const DECKS = ROADS2.filter(r=>r.deck).map(({id,kind,cls,half,pts,y,over,from,to})=>
  ({id,kind,cls,half,pts,y,over,from,to})).concat(${JSON.stringify(platforms,coordinate)});
`;
process.stdout.write('// Generated by tools/world2/road_route.mjs\nexport const CROSS = '+JSON.stringify(CROSS)+';\n'+output('ROADS2',roads)+output('JUNCTIONS',junctions)+deckSource);
}
