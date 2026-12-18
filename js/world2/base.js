const LAND = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-958,-1800],[-550,-2000],[300,-2100],[1000,-2000],[1600,-1750],[1950,-1300],[2100,-700],[2050,-100],[2150,500],[2000,1200],[2150,1800],[1850,2250],[1300,2450],[600,2400],[-100,2250],[-645,1900],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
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

const OLD = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-400,-1380],[100,-1450],[260,-1250],[330,-1000],[300,-600],[380,-300],[420,200],[395,620],[400,900],[560,1150],[520,1400],[300,1500],[0,1450],[-300,1500],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
// ---- coarse signed distance fields (32 m, bilinear): positive outside, negative inside ----
const CS = 32, X0 = -1760, Z0 = -2900, CN = 150, CM = 200;
function segDist(poly, x, z) {
    let best = Infinity, inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[j], b = poly[i], dx = b[0] - a[0], dz = b[1] - a[1], u = x - a[0], v = z - a[1];
        if ((a[1] > z) !== (b[1] > z) && u < dx * v / dz) inside = !inside;
        const t = unit((u * dx + v * dz) / (dx * dx + dz * dz)), e = (u - t * dx) ** 2 + (v - t * dz) ** 2;
        if (e < best) best = e;
    }
    return inside ? -Math.sqrt(best) : Math.sqrt(best);
}
function field(poly) {
    const f = new Float32Array(CN * CM);
    for (let j = 0; j < CM; j++) for (let i = 0; i < CN; i++) f[j * CN + i] = segDist(poly, X0 + i * CS, Z0 + j * CS);
    return (x, z) => {
        const a = Math.min(CN - 1.001, Math.max(0, (x - X0) / CS)), b = Math.min(CM - 1.001, Math.max(0, (z - Z0) / CS));
        const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * CN + i;
        return (1 - v) * ((1 - u) * f[k] + u * f[k + 1]) + v * ((1 - u) * f[k + CN] + u * f[k + CN + 1]);
    };
}
const dOld = field(OLD); const dNew = field(LAND);

// ---- features (the design): hills, north ridge, second river, east bay, beach ----
const HILLS = [ // name, x, z, height m, radius m
    ['Mount Sol', 1236, -420, 68, 250, .4],
    ['South-east Down', 1640, 1654, 56, 230, 2.1],
    ['Southern Rise', -150, 1950, 45, 200, 4.0],
    ['Lighthouse Cape', 1740, -1560, 22, 100, 0.7],
    ['North Knoll', -300, -1760, 55, 200, 1.3],
    ['Ridge End', 1450, -1560, 42, 200, 5.2],
];
const RIDGE = { a: [200, -1850], b: [900, -1900], h: 35, w: 110 }; // low ridge along the north
const BAY = { x: 2090, z: 300, rx: 300, rz: 160, depth: 6, rot: -.45 };
const SBAY = { x: 900, z: 2500, rx: 600, rz: 400, depth: 7, rot: 0 }; // south bay (the Dubai-style waterfront city sits on its north shore)
const PLAT = [ // flat building platforms: centre, half size, height m, fade distance m
    { name: 'airport', cx: 1050, cz: 1050, hx: 170, hz: 630, h: 7, fade: 170 },
    { name: 'southCity', cx: 900, cz: 1940, hx: 580, hz: 115, h: 4.5, fade: 150 },
];
const R2 = [[1388,-380,26],[1517,-300,19],[1646,-160,13],[1768,-20,8],[1882,120,3.5],[1981,230,0.4]]; // x, z, bed
// Catmull-Rom sampling of the river centreline every ~7 m: [x, z, bed, width]
const RS = (() => {
    const out = [], P = [R2[0], ...R2, R2[R2.length - 1]];
    for (let s = 1; s < P.length - 2; s++) for (let t = 0; t < 1; t += 0.04) {
        const f = k => { const [p0, p1, p2, p3] = [P[s - 1][k], P[s][k], P[s + 1][k], P[s + 2][k]];
            return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
        out.push([f(0), f(1), f(2)]);
    }
    out.push(R2[R2.length - 1]);
    out.forEach((p, i) => p[3] = 9 + 9 * i / (out.length - 1));
    return out;
})();
const softmin = (a, b, k = 1.2) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));

function shape(x, z, inland, wNew) {
    const land = ease(60, 220, inland) * wNew;
    let d = 0;
    // 2. gentle rolling terrain (0 to 12.5 m), none on the beach
    d += (9 * (.5 + .5 * Math.sin(x / 520 + 1.3) * Math.sin(z / 460 + .4)) + 3.5 * (.5 + .5 * Math.sin(x / 190 + z / 230 + 2))) * ease(30, 150, inland) * wNew;
    // 3. six hills and a low ridge in the north
    if (land === 0) return d;
    for (let i = 0; i < HILLS.length; i++) {
        const hill = HILLS[i], dx = x - hill[1], dz = z - hill[2];
        const rr = hill[4] * hill[4], dd = dx * dx + dz * dz;
        // Beyond six radii the contribution is below 1e-22 metres.
        if (dd > 36 * rr) continue;
        const b = Math.exp(-1.6 * dd / rr);
        d += hill[3] * b * (1 + .24 * Math.sin(3 * Math.atan2(dz, dx) + hill[5]) * (1 - b)) * land;
    }
    { const ax = RIDGE.a[0], az = RIDGE.a[1], bx = RIDGE.b[0], bz = RIDGE.b[1], ex = bx - ax, ez = bz - az, t = unit(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez));
      const dd = (x - ax - t * ex) ** 2 + (z - az - t * ez) ** 2;
      d += RIDGE.h * Math.exp(-1.6 * dd / (RIDGE.w * RIDGE.w)) * ease(0, .08, t) * ease(1, .92, t) * land; }
    return d;
}

// bed of the second river: the design profile, kept 0.8 m under the terrain it crosses and never rising downstream
let BEDS = null;
function beds() {
    if (BEDS) return BEDS;
    const prof = RS.map(p => p[2]);
    BEDS = new Float64Array(RS.length);
    let run = Infinity;
    for (let i = 0; i < RS.length; i++) {
        const x = RS[i][0], z = RS[i][1], w = ease(60, 220, dOld(x, z)), inl = -dNew(x, z);
        run = Math.min(run, prof[i], 2.2 + shape(x, z, inl, w) - 0.8);
        BEDS[i] = run;
    }
    for (let i = 0; i < RS.length; i++) BEDS[i] = Math.max(0.4, BEDS[i]);
    return BEDS;
}

const bayCos = Math.cos(BAY.rot), baySin = Math.sin(BAY.rot);
function relief(x, z, h, sea) {
    if (sea >= 160) return h;
    // Entirely inside the old island, including the field interpolation footprint.
    if (x >= -1300 && x <= 250 && z >= -1150 && z <= 1100) return h;
    const old = dOld(x, z);
    const wNew = ease(60, 220, old), bw = ease(220, 380, old); // bw: the beach blend only starts 220 m from the old island, the same inside and outside the polygon (no cliff at the junction)
    if (wNew <= 0) return h;
    const inland = sea > 0 ? 0 : -dNew(x, z); // metres inside the new coast
    // 1. beach: the plain rises from ~0.9 m at the new coast to its own height over ~70 m
    { const b = sea === 0 ? ease(0, 70, inland) : 0; h = (0.9 + (h - 0.9) * b) * bw + h * (1 - bw); } // also outside, so the blend starts from 0.9 m at the edge
    if (inland > 30) h += shape(x, z, inland, wNew);
    if (inland > 30 && z > 250 && z < 2205) for (let i = 0; i < PLAT.length; i++) { // 3b. platforms
        const p = PLAT[i];
        const dx = Math.abs(x - p.cx) - p.hx, dz = Math.abs(z - p.cz) - p.hz;
        if (dx >= p.fade || dz >= p.fade) continue;
        const w = ease(p.fade, 0, Math.hypot(Math.max(0, dx), Math.max(0, dz))) * wNew * ease(30, 150, inland);
        h += (p.h - h) * w;
    }
    // 4. second river valley (nearest sample of the centreline)
    if (x > 1250 && x < 2150 && z > -520 && z < 340) {
        // Samples are ordered by x. No carve extends beyond 18 + 70 metres.
        let best = 88 * 88, k = -1;
        for (let i = 0; i < RS.length; i++) {
            const dx = x - RS[i][0];
            if (dx > 88) continue;
            if (dx < -88) break;
            const e = dx * dx + (z - RS[i][1]) ** 2;
            if (e < best) { best = e; k = i; }
        }
        if (k >= 0) {
            const bed = beds()[k], wd = RS[k][3], src = ease(0, .16, k / (RS.length - 1));
            if (h > bed) h += (bed + (h - bed) * ease(wd, wd + 70, Math.sqrt(best)) - h) * src;
        }
    }
    if (Math.abs(z - SBAY.z) < 1.4 * SBAY.rz && Math.abs(x - SBAY.x) < 1.4 * SBAY.rx) {
        const r = Math.hypot((x - SBAY.x) / SBAY.rx, (z - SBAY.z) / SBAY.rz);
        if (r < 1.4) h += (softmin(h, -SBAY.depth + (SBAY.depth + 5) * ease(0, 1.15, r)) - h) * ease(1.4, 1.1, r); // fades out: no cliff at r = 1.4
    }
    // The major radius bounds both axes of the rotated ellipse.
    if (Math.abs(x - BAY.x) < 1.4 * BAY.rx && Math.abs(z - BAY.z) < 1.4 * BAY.rx) {
        const bx = x - BAY.x, bz = z - BAY.z;
        const r = Math.hypot((bx * bayCos + bz * baySin) / BAY.rx, (-bx * baySin + bz * bayCos) / BAY.rz);
        if (r < 1.4) h += (softmin(h, -BAY.depth + (BAY.depth + 3) * ease(0, 1.25, r)) - h) * ease(1.4, 1.1, r);
    }
    return h;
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
  h = relief(x,z,h,sea);
  return h+(-29.4-h)*ease(0,160,sea);
}

// The frozen station solver and protected-area comparisons use the S1 bed.
export const originalHeightFn=(x,z)=>terrain(x,z,false);
export const baseHeightFn=(x,z)=>terrain(x,z,true);
export { LAND, RIVER, RS as RIVER2, offshore, ease };
