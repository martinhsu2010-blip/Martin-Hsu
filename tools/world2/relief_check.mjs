// Run from the repo root with node --expose-gc tools/world2/relief_check.mjs.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { heightFn, bakeTerrain, GRID } from '../../js/world2/terrain.js';
import { originalHeightFn, baseHeightFn, offshore } from '../../js/world2/base.js';

const baseline = '19c773a95301bdb810a40a133ebbaed8bbd89ad4';
const load = source => import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const before = await load(execFileSync('git', ['show', baseline + ':js/world2/base.js']));
const source = readFileSync('js/world2/base.js', 'utf8');
// Time only field construction and inspect private samples without extending the game API.
const hasFields = source.includes('const dOld = field(');
const probe = hasFields && await load(source.replace('const dOld = field(', 'const start = performance.now(); const dOld = field(')
    .replace('const HILLS =', 'export const fieldMs = performance.now()-start; const HILLS =') + '\nexport { RS, beds };');
function gate(name, ok, values) {
    console.log(ok ? 'PASS' : 'FAIL', name, JSON.stringify(values));
    if (!ok) process.exitCode = 1;
}
const near = (a,b,t) => Math.abs(a-b) <= t;
// Independent reference masks from the approved prototype.
const NEWPOLY = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-958,-1800],[-550,-2000],[300,-2100],[1000,-2000],[1600,-1750],[1950,-1300],[2100,-700],[2050,-100],[2150,500],[2000,1200],[2150,1800],[1850,2250],[1300,2450],[600,2400],[-100,2250],[-645,1900],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
const OLD = [[-1450,-1000],[-1300,-1300],[-900,-1450],[-400,-1380],[100,-1450],[260,-1250],[330,-1000],[300,-600],[380,-300],[420,200],[395,620],[400,900],[560,1150],[520,1400],[300,1500],[0,1450],[-300,1500],[-700,1420],[-1100,1300],[-1400,1000],[-1500,500],[-1550,0],[-1520,-500]];
const unit = t => Math.min(1, Math.max(0, t));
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
const dOld = field(OLD); const dNew = field(NEWPOLY);
const S = 8, W = 570, H = 790, hn = new Float32Array(W*H);
let points=0, palma=0, s1=0, land=0, east=0, south=0;
for (let j=0; j<H; j++) for (let i=0; i<W; i++) {
    const x=X0+i*S, z=Z0+j*S, h=heightFn(x,z);
    hn[j*W+i]=h;
    if (dOld(x,z)<=60) {
        points++;
        // terrain.js and the additive Cresta delta are unchanged.
        palma=Math.max(palma,Math.abs(baseHeightFn(x,z)-before.baseHeightFn(x,z)));
        s1=Math.max(s1,Math.abs(originalHeightFn(x,z)-before.originalHeightFn(x,z)));
    }
    if (h>=0) land++;
    else if (dNew(x,z)<0) {
        if (Math.hypot((x-2090)/300,(z-300)/160)<1.6) east++;
        if (x>=0 && x<=1800 && z>=2000 && z<=2700) south++;
    }
}
gate('R1', points===89184 && Math.max(palma,s1)<=.02, {points,palma,s1});
const newLand = (i, j) => hn[j * W + i] >= 0 && dOld(X0 + i * S, Z0 + j * S) > 60 && dNew(X0 + i * S, Z0 + j * S) < 0;
let area = 0, hi = -1e9, slopeOk = 0, slopeN = 0; const hiAt = [0, 0];
const slopes = [];
for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    if (!newLand(i, j)) continue;
    area++;
    const gx = (hn[j * W + i + 1] - hn[j * W + i - 1]) / (2 * S), gz = (hn[(j + 1) * W + i] - hn[(j - 1) * W + i]) / (2 * S), s = Math.hypot(gx, gz);
    slopeN++; if (s <= 0.35) slopeOk++; slopes.push(s);
    const h = hn[j * W + i]; if (h > hi) { hi = h; hiAt[0] = X0 + i * S; hiAt[1] = Z0 + j * S; }
}
slopes.sort((a, b) => a - b);
// sea reachability: flood the below-zero cells from the map border; count components of water not reached
const lab = new Int32Array(W * H); let comps = 0; const lakes = [];
for (let s = 0; s < W * H; s++) {
    if (hn[s] >= 0 || lab[s]) continue;
    comps++; let n = 0, touches = false; const q = [s]; lab[s] = comps; let sx = 0, sz = 0;
    while (q.length) { const c = q.pop(), ci = c % W, cj = (c / W) | 0; n++; sx += ci; sz += cj;
        if (ci === 0 || cj === 0 || ci === W - 1 || cj === H - 1) touches = true;
        for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const ni = ci + a, nj = cj + b; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
            const k = nj * W + ni; if (!lab[k] && hn[k] < 0) { lab[k] = comps; q.push(k); } } }
    if (!touches) lakes.push({ cells: n, at: [Math.round(X0 + sx / n * S), Math.round(Z0 + sz / n * S)] });
}
const km = n => n*64/1e6;
gate('R2',near(km(area),8.1,.10) && near(km(land),13.93,.08),{new:km(area),total:km(land)});
const p99=slopes[Math.floor(.99*slopeN)];
gate('R3',slopeOk/slopeN>=.985 && p99<=.4 && hi<=80,{fraction:slopeOk/slopeN,p90:slopes[Math.floor(.9*slopeN)],p99,hi,hiAt});
const f = (v,n) => +v.toFixed(n);
const maxima = []; for (let j = 4; j < H - 4; j++) for (let i = 4; i < W - 4; i++) { const h = hn[j * W + i]; if (h < 40 || !newLand(i, j)) continue;
    let top = true; for (let b = -4; b <= 4 && top; b++) for (let a = -4; a <= 4; a++) if ((a || b) && hn[(j + b) * W + i + a] > h) { top = false; break; }
    if (top) maxima.push([Math.round(X0 + i * S), Math.round(Z0 + j * S), f(h, 1)]); }
const expected=[[1236,-420,78.3],[1640,1654,66.2],[-150,1950,53.9],[-300,-1760,62.9],[1450,-1560,51.5],[256,-1852,47.2]];
let cape=-Infinity;
for(let x=1620;x<=1860;x+=8) for(let z=-1680;z<=-1440;z+=8) cape=Math.max(cape,heightFn(x,z));
gate('R4',near(cape,15.7,3) && maxima.length===6 && expected.every(([x,z,h])=>
    maxima.some(([a,b,y])=>Math.hypot(a-x,b-z)<=24 && near(y,h,3))),{maxima,cape});

const {grid,heightAt}=bakeTerrain();
if (probe) {
    const bed=probe.beds(), samples=probe.RS.map(([x,z])=>heightAt(x,z));
    const error=Math.max(...samples.slice(30,91).map((v,i)=>Math.abs(v-bed[i+30])));
    gate('R5',samples.length===126 && bed.length===126 && bed.every((v,i)=>!i||v<=bed[i-1]) &&
        error<=.05 && samples[0]>=50 && samples[125]<0,{error,start:samples[0],mouth:samples[125]});
} else gate('R5',false,'missing river');
let lagoon=0;
for(let j=0;j<GRID.nz;j++) for(let i=0;i<GRID.nx;i++) {
    const x=GRID.x0+4*i,z=GRID.z0+4*j;
    if(x<1000 && z<1600 && grid[j*GRID.nx+i]<0 && offshore(x,z)===0) lagoon++;
}
gate('R6',near(km(east),.053,.010) && near(km(south),.097,.015) && lagoon===5828 && lakes.length===1 &&
    near(km(lakes[0].cells),.093,.005) && Math.hypot(lakes[0].at[0]-240,lakes[0].at[1]-459)<=40,
    {east:km(east),south:km(south),lakes,lagoon});
// Measure from the waterline through the sand, including both threshold crossings.
function beach(x,z,dx,dz) {
    let start, previous, step=0;
    for(let t=-120;t<=300;t++){
        const h=heightFn(x+t*dx,z+t*dz);
        if(h>=0) start ??= t;
        if(start!==undefined && previous!==undefined) step=Math.max(step,Math.abs(h-previous));
        if(h>=1.75) return {width:t-start,step};
        previous=h;
    }
    return {width:0,step};
}
const beaches=[beach(2300,-700,-1,0),beach(300,-2300,0,1),beach(900,2420,0,-1)];
let sandFar = 0, sandAt = null; // new-land cells with 0 <= h < 1.75 and no h < 0 cell within 96 m
for (let j = 12; j < H - 12; j++) for (let i = 12; i < W - 12; i++) {
    const h = hn[j * W + i]; if (h < 0 || h >= 1.75 || !newLand(i, j)) continue;
    let near = false; for (let b = -12; b <= 12 && !near; b++) for (let a = -12; a <= 12; a++) if (hn[(j + b) * W + i + a] < 0) { near = true; break; }
    if (!near) { sandFar++; sandAt ??= [Math.round(X0 + i * S), Math.round(Z0 + j * S)]; } }
gate('R7',!sandFar && beaches.every((b,i)=>near(b.width,[57,56,48][i],6) && b.step<=.2),{beaches,sandFar,sandAt});
let airport=0,city=0;
for(let x=880;x<=1220;x+=10) for(let z=420;z<=1680;z+=10) airport=Math.max(airport,Math.abs(heightFn(x,z)-7));
for(let x=400;x<=1400;x+=10) city=Math.max(city,Math.abs(heightFn(x,1940)-4.5));
gate('R11',airport<=.01 && city<=.2,{airport,city});
const bin=readFileSync('tools/world_preview/island_s2e2.bin');
let maxError=0;
for(let k=0;k<285*395;k++){
    const x=X0+16*(k%285), z=Z0+16*Math.floor(k/285);
    const i=(x-GRID.x0)/GRID.step, j=(z-GRID.z0)/GRID.step;
    const h=i<0 || i>=GRID.nx || j<0 || j>=GRID.nz ? heightFn(x,z) : heightAt(x,z);
    maxError=Math.max(maxError,Math.abs(h-bin.readInt16LE(2*k)/10));
}
// R12 (review fix): no cliffs. 2 m central-difference slope on the new land and at the south-west junction, bays included.
{ let m=0, at=null;
  const scan=(xa,xb,za,zb)=>{ for(let x=xa;x<=xb;x+=4) for(let z=za;z<=zb;z+=4){
      if(heightFn(x,z)<-0.5 && heightFn(x+2,z)<-0.5 && heightFn(x,z+2)<-0.5) continue; // open sea floor
      const g=Math.hypot(heightFn(x+2,z)-heightFn(x-2,z),heightFn(x,z+2)-heightFn(x,z-2))/4;
      if(g>m){ m=g; at=[x,z]; } } };
  scan(450,2200,-2100,2500); scan(-760,-560,1450,1850);
  gate('R12',m<=1.5,{maxSlope:+m.toFixed(3),at}); }
gate('R10',bin.length===285*395*2 && maxError<=.15,{maxError});
function run(fn){
    let sum=0;
    for(let k=0;k<100000;k++) sum+=fn(700+k%1350,-1800+k%3800);
    return sum;
}
function heap(){ global.gc(); return process.memoryUsage().heapUsed; }
run(baseHeightFn);
run(heightAt);
heap();
const initial=heap(), checksum=run(baseHeightFn), retained=heap()-initial;
const start=performance.now(), lookup=run(heightAt), us=(performance.now()-start)/100;
gate('R8',probe.fieldMs<=40 && retained<=2048 && us<=.5,{fieldMs:probe.fieldMs,retained,us,checksum,lookup});
