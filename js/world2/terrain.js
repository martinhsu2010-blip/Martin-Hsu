import {baseHeightFn} from './base.js';
import {x0,z0,nx,nz,data} from './cresta-data.js';
import {GRID} from './grid.js';
export {LAND,baseHeightFn} from './base.js';
export {GRID} from './grid.js';

const delta=new Int16Array(nx*nz);
{
  const bytes=atob(data);
  if(bytes.length!==delta.length*2) throw Error('Invalid Cresta grid');
  for(let i=0;i<delta.length;i++)
    delta[i]=bytes.charCodeAt(2*i)|(bytes.charCodeAt(2*i+1)<<8);
}

// Catmull-Rom preserves node values and keeps slopes continuous across grid lines.
function cr(p0,p1,p2,p3,t) {
  return p1+.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)));
}
function node(i,j) {
  return delta[Math.min(nz-1,Math.max(0,j))*nx+Math.min(nx-1,Math.max(0,i))];
}
function row(i,j,u) {
  return cr(node(i-1,j),node(i,j),node(i+1,j),node(i+2,j),u);
}

export function heightFn(x,z) {
  const base=baseHeightFn(x,z);
  const a=(x-x0)/4,b=(z-z0)/4;
  if(a<0||b<0||a>nx-1||b>nz-1) return base;
  const i=Math.min(nx-2,a|0),j=Math.min(nz-2,b|0);
  const u=a-i,v=b-j;
  const cm=cr(row(i,j-1,u),row(i,j,u),row(i,j+1,u),row(i,j+2,u),v);
  return Math.min(256,base+cm/100);
}

const OLD=[[-1450,-1000],[-1300,-1300],[-900,-1450],[-400,-1380],[100,-1450],[260,-1250],[330,-1000],[300,-600],[380,-300],[420,200],[395,620],[400,900],[560,1150],[520,1400],[300,1500],[0,1450],[-300,1500],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
function protectedLand(x,z) {
  if(x>560 || z< -1450 || z>1500) return false;
  let inside=false;
  for(let i=0;i<OLD.length;i++) {
    const [a,b]=OLD[i],[c,d]=OLD[(i+1)%OLD.length];
    if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b)) inside=!inside;
  }
  return inside;
}
const beds={freeway:[24,40,.049],coast:[14,25,.079],lane:[12,15,.119],mountain:[14,15,.087]};
function profile(road,heightAt,hubs) {
  const {pts,cls,turn}=road,[,window,limit]=beds[cls],last=pts.length-1;
  const S=[0],Y=pts.map(([x,z])=>heightAt(x,z));
  for(let i=1;i<=last;i++) S.push(S[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const bend=pts.map(([x,z],i)=>!i||i===last?0:1-
    ((x-pts[i-1][0])*(pts[i+1][0]-x)+(z-pts[i-1][1])*(pts[i+1][1]-z))/((S[i]-S[i-1])*(S[i+1]-S[i])));
  const caps=S.map((s,i)=>i===0?0:(s-S[i-1])*Math.min(i===last||i===1&&cls==='lane'?.045:limit,
    limit/(1+turn*Math.max(bend[i-1],bend[i]))));
  const ys=Y.map((y,i)=>{
    if(!i||i===last) return y;
    let total=0,count=0;
    for(let j=Math.max(0,i-6);j<=Math.min(last,i+6);j++)
      if(Math.abs(S[j]-S[i])<=window) {total+=Y[j];count++;}
    return total/count;
  });
  if(road.rim)ys[last]=road.rim;
  const anchored=[];
  for(let i=0;i<=last;i++) {
    const [x,z]=pts[i];
    if(!i||i===last) {
      for(const hub of hubs.values()) {
        if(Math.hypot(x-hub.x,z-hub.z)<=hub.radius) { ys[i]=hub.y; break; }
      }
      anchored.push(i);
      continue;
    }
    for(const hub of hubs.values()) {
      if(Math.hypot(x-hub.x,z-hub.z)>hub.radius+8) continue;
      ys[i]=hub.y;
      anchored.push(i);
      break;
    }
  }
  // A smooth onset where a constant platform joins the centreline.
  for(const k of anchored) {
    if(k>0&&k<last) {
      caps[k]=Math.min(caps[k],.04*(S[k]-S[k-1]));
      caps[k+1]=Math.min(caps[k+1],.04*(S[k+1]-S[k]));
      if (cls==="lane") {
        if(k>1) caps[k-1]=Math.min(caps[k-1],.088*(S[k-1]-S[k-2]));
        if(k+2<=last) caps[k+2]=Math.min(caps[k+2],.088*(S[k+2]-S[k+1]));
      }
    }
  }
  for(let j=1;j<anchored.length;j++) {
    const a=anchored[j-1],b=anchored[j];
    if(b-a>1) {
      const left=a+1,right=b-1;
      if(a>0) ys[left]=ys[a]+(ys[left]-ys[a])*.4;
      if(b<last) ys[right]=ys[b]+(ys[right]-ys[b])*.4;
    }
    for(let i=a+1;i<b;i++) ys[i]=Math.max(ys[i-1]-caps[i],Math.min(ys[i-1]+caps[i],ys[i]));
    for(let i=b-1;i>a;i--) ys[i]=Math.max(ys[i+1]-caps[i+1],Math.min(ys[i+1]+caps[i+1],ys[i]));
  }
  // Limit the change of grade at lane bends, preserving all anchors.
  if(cls==='lane') for(let pass=0;pass<5;pass++) for(let j=1;j<anchored.length;j++) {
    for(let i=anchored[j-1]+1;i<anchored[j];i++) {
      const a=ys[i-1],b=ys[i+1],t=(S[i]-S[i-1])/(S[i+1]-S[i-1]);
      const mid=a+(b-a)*t;
      const lo=Math.max(a-caps[i],b-caps[i+1]),hi=Math.min(a+caps[i],b+caps[i+1]);
      if(lo<=hi) ys[i]=Math.max(lo,Math.min(hi,mid+.3*(ys[i]-mid)));
    }
  }
  return ys;
}
// Rasterise to a sparse list; defer writes until all profiles have read the
// same unmodified terrain. Stronger influence wins, then nearer centreline.
function carve(grid,heightAt,roads,junctions,profiles,fills) {
  const {x0,z0,nx}=GRID;
  const hubs=new Map(),byId=new Map(roads.map(r=>[r.id,r]));
  for(const j of junctions) {
    if(j.kind==='merge') continue; // OLD stubs have no platform.
    const links=j.roads.map(id=>byId.get(id));
    if(j.id==='I15'||j.id==='I16') {
      if(!links.every(r=>r.needsDeck)) throw Error(j.id+' has a surface approach');
      continue;
    }
    const radius=2*Math.max(...links.map(r=>r.half))+8;
    hubs.set(j.id,{x:j.x,z:j.z,y:heightAt(j.x,j.z),radius,blend:Math.max(...links.map(r=>beds[r.cls][0]))});
  }
  // Typed arrays avoid per-node objects, hash lookups and GC during baking.
  const weights=new Float32Array(grid.length),values=new Float32Array(grid.length);
  const assign=(X,Z,k,score,w,y)=>{
    if(score<=weights[k]||grid[k]<.5) return;
    if(!weights[k] && protectedLand(X,Z)) {weights[k]=Infinity;return;}
    weights[k]=score;
    values[k]=grid[k]+(y-grid[k])*w;
  };
  for(const r of roads) {
    if(r.needsDeck) continue;
    const {pts,half}=r,[blend]=beds[r.cls],R=half+blend;
    const ys=r.context?profile({...r,pts:r.context},heightAt,hubs).slice(r.offset,r.offset+pts.length):profile(r,heightAt,hubs);
    for(const first of [false,true]){
      const rise=first?r.entry:r.exit;
      if(!rise)continue;
      const end=first?(r.entryInset||0):ys.length-1-(r.exitInset||0);
      const next=end+(first?1:-1);
      ys[end]+=rise;
      if(ys.length-(r.entryInset||0)-(r.exitInset||0)>4)ys[next]+=.25*rise;
    }
    profiles.set(r.id,ys);
    if(r.cls!=='lane') {
      const last=pts.length-1,left=new Float32Array(pts.length),right=new Float32Array(pts.length);
      for(let i=0;i<=last;i++) {
        const [x,z]=pts[i],[a,b]=pts[i?i-1:i],[u,v]=pts[i<last?i+1:i];
        const inv=half/Math.hypot(u-a,v-b),rx=-(v-b)*inv,rz=(u-a)*inv;
        left[i]=ys[i]-heightAt(x-rx,z-rz);
        right[i]=ys[i]-heightAt(x+rx,z+rz);
      }
      fills.set(r.id,[left,right]);
    }
    for(let i=1;i<pts.length;i++) {
      const [x,z]=pts[i-1],[u,v]=pts[i],a=u-x,b=v-z,denom=a*a+b*b;
      for(let Z=Math.ceil((Math.min(z,v)-R)/4)*4;Z<=Math.max(z,v)+R;Z+=4)
        for(let X=Math.ceil((Math.min(x,u)-R)/4)*4;X<=Math.max(x,u)+R;X+=4) {
          const t=Math.min(1,Math.max(0,((X-x)*a+(Z-z)*b)/denom));
          const d2=(X-x-t*a)**2+(Z-z-t*b)**2;
          if(d2>=R*R) continue;
          const k=((Z-z0)*nx+X-x0)/4;
          if(grid[k]<.5) continue;
          const d=Math.sqrt(d2),f=Math.max(0,(d-half)/blend),w=1-f*f*(3-2*f);
          const score=Math.fround(d<=half?2-d/32:w);
          const seam=i===1&&t===0&&!r.entryInset&&r.entry||i===pts.length-1&&t===1&&!r.exitInset&&r.exit;
          const along=seam?((X-x)*a+(Z-z)*b)/denom:t;
          const taper=seam?Math.max(0,1-Math.max(0,Math.abs(along-t)*Math.sqrt(denom)-3)/10):1;
          // The freeway apron reaches into the river bank. Fade the
          // vertical curve back to the original bed before the outer verge.
          if(seam&&r.cls==='freeway'&&f>.5){
            const original=t===1?ys[i]-r.exit:ys[i-1]-r.entry;
            const mix=Math.min(1,(f-.5)*4);
            const y=ys[i-1]+along*(ys[i]-ys[i-1]);
            assign(X,Z,k,score,w,original*mix+(grid[k]+taper*(y-grid[k]))*(1-mix));
          }else assign(X,Z,k,score,w*taper,ys[i-1]+along*(ys[i]-ys[i-1]));
        }
    }
  }
  for(const {x,z,y,radius,blend} of hubs.values()) {
    const R=radius+blend;
    for(let Z=Math.ceil((z-R)/4)*4;Z<=z+R;Z+=4) for(let X=Math.ceil((x-R)/4)*4;X<=x+R;X+=4) {
      const k=((Z-z0)*nx+X-x0)/4,d=Math.sqrt((X-x)**2+(Z-z)**2);
      if(d>=R) continue;
      const t=Math.max(0,(d-radius)/blend),w=1-t*t*(3-2*t);
      assign(X,Z,k,d<=radius?3:w,w,y);
    }
  }
  for(let k=0;k<weights.length;k++) if(weights[k]>0&&weights[k]!==Infinity) grid[k]=values[k];
}

// T-032 MD: the baked grid is kept as Int16 levels offset + k * quantum (half the bytes of
// Float32). The quantum is the finest that spans the baked range with 65530 levels (the measured
// range -29.4..256 m gives 4.36 mm), so a node moves by at most quantum / 2 (2.2 mm): the
// tightest road-bed gate (roads_check A2, profile within 0.05 m) keeps 1.4 mm of its 2.0 mm
// Float32 margin, where 5 or 10 mm levels would not. The offset puts 0 m half-way between two
// levels: no node rounds onto the shore line and every node keeps the sign it had in Float32
// (sea <= 0 < land). quantize asserts both. Reads stay float (bilinear on the levels).
export function quantize(f) {
  let lo=Infinity,hi=-Infinity,zero=0;
  for(let k=0;k<f.length;k++){const v=f[k];if(v<lo)lo=v;if(v>hi)hi=v;if(v===0)zero++;}
  if(!Number.isFinite(lo+hi)) throw Error('Terrain grid is not finite');
  if(zero) throw Error(zero+' terrain nodes at exactly 0 m: a level offset would move them off the shore line');
  const quantum=Math.max(hi-lo,1)/65530,offset=(Math.round((lo+hi)/2/quantum)+.5)*quantum,inv=1/quantum;
  // Every node lies in [lo, hi], so its level is within +-32766: no per-node range test. The
  // level is floor(t + 0.5) (round half up), taken with |0 on the positive shifted value.
  const shift=32768.5-offset*inv;
  if((lo*inv+shift|0)-32768<-32768||(hi*inv+shift|0)-32768>32767) throw Error('Terrain range '+lo+'..'+hi+' does not fit Int16');
  const q=new Int16Array(f.length);
  for(let k=0;k<f.length;k++) q[k]=(f[k]*inv+shift|0)-32768;
  return {q,quantum,offset,range:[lo,hi]};
}

// exact: tools only (road_route.mjs evaluates trial beds by writing the grid): the live Float32
// bake and its float heightAt, as before T-032 MD. The game never passes it.
export function bakeTerrain({roads=[],junctions=[],exact=false}={}) {
  const {x0:gx,z0:gz,step,nx:w,nz:h}=GRID;
  // The Float32 bake lives in bakeFloat's own scope, so no closure returned here retains it.
  const baked=bakeFloat(roads,junctions);
  if(exact) return {...baked,support:supportOn(baked.heightAt),GRID};
  const {grid:f,profiles,fills}=baked;
  const {q,quantum,offset,range}=quantize(f);
  const r=1/step, ox=-gx*r, oz=-gz*r;
  // heightAt: one accessor for every reader. The weights sum to one, so the quantum and the
  // offset apply once to the interpolated level (small enough to inline into hot callers).
  // Node heights for Float32-grid code are fround(offset + quantum * level) (nodeAt, terrain.grid,
  // clipmap): the same numbers, so main's clipmap and water read bit-identical heights from either.
  const fr=Math.fround;
  function heightAt(x,z) {
    const a=Math.min(w-1,Math.max(0,x*r+ox)), b=Math.min(h-1,Math.max(0,z*r+oz));
    const i=Math.min(w-2,a|0), j=Math.min(h-2,b|0), k=j*w+i;
    const u=a-i,v=b-j;
    return offset+quantum*((1-v)*((1-u)*q[k]+u*q[k+1])+v*((1-u)*q[k+w]+u*q[k+w+1]));
  }
  const support=supportOn(heightAt);
  const nodeAt=k=>fr(offset+quantum*q[k]);
  // grid: a Float32 decode for the minimap bake and tools. The terrain does not keep it: it is
  // cached only until the current task ends, so a loop over terrain.grid[k] decodes once.
  let decoded=null;
  return {heights:q,quantum,offset,range,nodeAt,heightAt,support,GRID,profiles,fills,
    get grid() {
      if(!decoded) {
        decoded=new Float32Array(q.length);
        for(let k=0;k<q.length;k++) decoded[k]=offset+quantum*q[k];
        setTimeout(()=>{decoded=null;},0);
      }
      return decoded;
    }};
}

function supportOn(heightAt) {
  return function support(body,clearance) {
    const p=body.position, floor=heightAt(p.x,p.z)+clearance;
    if(p.y<floor) {
      p.y=floor;
      body.velocity.y=Math.max(0,body.velocity.y);
      body.aabbNeedsUpdate=true;
    }
  };
}

function bakeFloat(roads,junctions) {
  const {x0:gx,z0:gz,step,nx:w,nz:h}=GRID, grid=new Float32Array(w*h);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++)
    grid[j*w+i]=heightFn(gx+i*step,gz+j*step);
  const r=1/step, ox=-gx*r, oz=-gz*r;
  function heightAt(x,z) {
    const a=Math.min(w-1,Math.max(0,x*r+ox)), b=Math.min(h-1,Math.max(0,z*r+oz));
    const i=Math.min(w-2,a|0), j=Math.min(h-2,b|0), k=j*w+i;
    const u=a-i,v=b-j;
    return (1-v)*((1-u)*grid[k]+u*grid[k+1])+v*((1-u)*grid[k+w]+u*grid[k+w+1]);
  }
  const profiles=new Map(),fills=new Map();
  if(roads.length) carve(grid,heightAt,roads,junctions,profiles,fills);
  for(const road of roads) {
    const j=junctions.find(n=>n.kind==='merge'&&n.id===road.from);
    if(!j || road.needsDeck) continue;
    const {x,z}=j,[X,Z]=road.pts[1],l=Math.hypot(X-x,Z-z);
    const ys=profiles.get(road.id);
    solveStub(x,z,(X-x)/l,(Z-z)/l,ys[0],(ys[1]-ys[0])/l);
  }
  return {grid,heightAt,profiles,fills};
  // Feasibility pass for the first bilinear cell only. Adjacent nodes have
  // zero weight here. These four stubs have at most two free corners.
  function solveStub(x,z,dx,dz,y,grade) {
    const i=Math.floor((x-gx)/step),j=Math.floor((z-gz)/step);
    const a=gx+i*step,b=gz+j*step;
    const end=Math.min(((dx>0?a+step:a)-x)/dx,((dz>0?b+step:b)-z)/dz);
    const nodes=[];
    for(let v=0;v<=1;v++) for(let u=0;u<=1;u++) {
      const X=a+u*step,Z=b+v*step,k=(j+v)*w+i+u;
      if(protectedLand(X,Z) || grid[k]<.5 || Math.hypot(X-x,Z-z)>24) continue;
      nodes.push({X,Z,k,before:grid[k],base:heightFn(X,Z)});
    }
    if(!nodes.length) return;
    if(nodes.length!==2) throw Error('Unexpected stub cell at '+[x,z]);
    const rows=[];
    for(let n=0;n<=256;n++) {
      const s=end*n/256,X=x+dx*s,Z=z+dz*s;
      const [p,q]=nodes.map(t=>(1-Math.abs(X-t.X)/step)*(1-Math.abs(Z-t.Z)/step));
      rows.push([p,q,y+grade*s-heightAt(X,Z)]);
    }
    // Directly intersect the two linear inequalities for each sample with
    // the admissible cut/fill square. Bisect the maximum absolute residual.
    const lo0=nodes[0].base-8-nodes[0].before,hi0=nodes[0].base+8-nodes[0].before;
    const lo1=nodes[1].base-8-nodes[1].before,hi1=nodes[1].base+8-nodes[1].before;
    function feasible(e) {
      let poly=[[lo0,lo1],[hi0,lo1],[hi0,hi1],[lo0,hi1]];
      for(const [p,q,target] of rows) for(const sign of [-1,1]) {
        const out=[];
        let prev=poly.at(-1),d=sign*(p*prev[0]+q*prev[1]-target)-e;
        for(const cur of poly) {
          const f=sign*(p*cur[0]+q*cur[1]-target)-e;
          if((d>0)!==(f>0)) {
            const t=d/(d-f);
            out.push([prev[0]+t*(cur[0]-prev[0]),prev[1]+t*(cur[1]-prev[1])]);
          }
          if(f<=0) out.push(cur);
          prev=cur; d=f;
        }
        if(!out.length) return null;
        poly=out;
      }
      return poly[0];
    }
    let lo=0,hi=Math.max(...rows.map(r=>Math.abs(r[2]))),solution=[0,0];
    if(hi<=.05) return;
    for(let n=0;n<40 && hi>0;n++) {
      const mid=(lo+hi)/2,point=feasible(mid);
      if(point) { hi=mid; solution=point; }
      else lo=mid;
    }
    nodes.forEach((t,n)=>{ grid[t.k]=t.before+solution[n]; });
  }
}
