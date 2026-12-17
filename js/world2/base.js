const LAND = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-1000,-2050],[-500,-2450],[300,-2650],[1100,-2500],[1900,-2200],[2400,-1600],[2650,-800],[2550,100],[2650,900],[2400,1700],[2600,2400],[2200,3000],[1400,3250],[500,3150],[-300,2900],[-600,2300],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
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
// Result is min(distance, 160) outside; the box and inside tests only skip work.
const BOX = LAND.reduce((b,[x,z]) => [Math.min(b[0],x-160),Math.min(b[1],z-160),Math.max(b[2],x+160),Math.max(b[3],z+160)],
  [Infinity,Infinity,-Infinity,-Infinity]);
function offshore(x,z) {
  if(x<=BOX[0]||z<=BOX[1]||x>=BOX[2]||z>=BOX[3]) return 160;
  let inside=false, best=160*160;
  for(let i=0,j=LAND.length-1;i<LAND.length;j=i++) {
    const a=LAND[j], b=LAND[i];
    if((a[1]>z)!==(b[1]>z) && x-a[0]<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])) inside=!inside;
  }
  if(inside) return 0;
  for(let i=0,j=LAND.length-1;i<LAND.length;j=i++) {
    const a=LAND[j], b=LAND[i], dx=b[0]-a[0], dz=b[1]-a[1];
    const u=x-a[0], v=z-a[1];
    const t=unit((u*dx+v*dz)/(dx*dx+dz*dz));
    best=Math.min(best,(u-t*dx)**2+(v-t*dz)**2);
  }
  return Math.sqrt(best);
}

// Interpolate the monotone-x Palma centreline with shared endpoint tangents.
function valley(x,z,h,palma) {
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
  if(palma) bed+=(44-18*ease(-886,-874,x)-bed)*ease(-946,-886,x)*ease(-814,-874,x)*ease(72,12,d);
  return bed+(h-bed)*ease(width,width+175,d);
}

function terrain(x,z,palma) {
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
  // The Palma valley ends at the old coast (x 420-470): the old river mouth becomes a closed lagoon (D-326).
  { const g=h+(city-h)*mask, v=valley(x,z,g,palma); h=v+(g-v)*ease(420,470,x); }
  return h+(-29.4-h)*ease(0,160,sea);
}

// The frozen station solver and protected-area comparisons use the S1 bed.
export const originalHeightFn=(x,z)=>terrain(x,z,false);
export const baseHeightFn=(x,z)=>terrain(x,z,true);
export { LAND, RIVER, offshore, ease };
