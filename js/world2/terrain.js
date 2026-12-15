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
function valley(x,z,h) {
  if(z<100 || z>720 || x< -1300) return h;
  let i=1;
  while(i<RIVER.length-1 && RIVER[i][0]<x) i++;
  const a=RIVER[i-1], b=RIVER[i], p=RIVER[Math.max(0,i-2)], q=RIVER[Math.min(i+1,RIVER.length-1)];
  const dx=b[0]-a[0], t=unit((x-a[0])/dx);
  const center=a[1]+(b[1]-a[1])*t*t*(3-2*t)+dx*t*(1-t)*
    ((1-t)*(b[1]-p[1])/(b[0]-p[0])-t*(q[1]-a[1])/(q[0]-a[0]));
  const bed=52-8*ease(-1080,-880,x)-18*ease(-920,-840,x)
    -22*ease(-880,-700,x)-6.5*ease(-700,480,x);
  const width=12+14*ease(-800,-600,x)+14*ease(200,480,x);
  const d=Math.sqrt((z-center)**2+Math.min(0,x+1080)**2);
  return bed+(h-bed)*ease(width,width+175,d);
}

export function baseHeightFn(x,z) {
  const sea=offshore(x,z);
  if(sea>=160) return -29.4;
  const m=bump(x,z,-1120,720,420,2.2);
  const angle=Math.atan2(z-720,x+1120);
  let h=2.2+230*m*(1+.14*Math.sin(5*angle+.7)*(1-m))
    +40*bump(x,z,-1330,980,240)+30*bump(x,z,-900,1060,200);
  h+=70*bump(0,z,0,-1300,220)*ease(-1550,-1320,x)*ease(350,100,x);
  h+=60*bump(x,0,-1480,0,160)*ease(-750,-450,z)*ease(1150,850,z);
  h+=16*ease(-80,80,x)*ease(650,490,x)*ease(830,970,z)*ease(1400,1260,z);
  const city=3+9*unit((260-x)/960)+32*bump(x,z,-470,-780,340)
    +45*bump(x,z,-620,560,170)+10*bump(x,z,-250,780,260)+6*bump(x,z,-300,-150,350);
  const mask=ease(-845,-675,x)*ease(330,262,x)*ease(-1060,-940,z)*ease(900,1020,z);
  h=valley(x,z,h+(city-h)*mask);
  return h+(-29.4-h)*ease(0,160,sea);
}

export const heightFn=baseHeightFn;
export function bakeTerrain({roads=[],junctions=[]}={}) {
  if(roads.length || junctions.length) throw new Error('S1 accepts empty road data only');
  const n=833, grid=new Float32Array(n*n);
  for(let j=0;j<n;j++) for(let i=0;i<n;i++)
    grid[j*n+i]=heightFn(i*4-1664,j*4-1664);
  function heightAt(x,z) {
    const a=Math.min(n-1,Math.max(0,x*.25+416)), b=Math.min(n-1,Math.max(0,z*.25+416));
    const i=Math.min(n-2,a|0), j=Math.min(n-2,b|0), k=j*n+i;
    const u=a-i,v=b-j;
    return (1-v)*((1-u)*grid[k]+u*grid[k+1])+v*((1-u)*grid[k+n]+u*grid[k+n+1]);
  }
  function support(body,clearance) {
    const p=body.position, floor=heightAt(p.x,p.z)+clearance;
    if(p.y<floor) {
      p.y=floor;
      body.velocity.y=Math.max(0,body.velocity.y);
      body.aabbNeedsUpdate=true;
    }
  }
  return {grid,heightAt,support};
}
export { LAND };
