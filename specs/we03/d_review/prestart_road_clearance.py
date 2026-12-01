import sys, json
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); url = W.serve(W.REPO)
JS = """() => { const vh=__VH, RN=vh.ROAD_NET, C=vh.we03c2.getConstants(), pts=[]; const seen=new Set();
 const walk=(v,d)=>{ if(!v||typeof v!=='object'||seen.has(v)||d>6) return; seen.add(v);
   if(Number.isFinite(v.x)&&Number.isFinite(v.z)) pts.push([v.x,v.z,Number.isFinite(v.lat)?v.lat:(Number.isFinite(v.half)?v.half:6)]);
   for(const k of Object.keys(v)) walk(v[k],d+1); };
 walk(RN,0);
 // densify consecutive points in arrays
 const dense=[]; for(let i=0;i<pts.length;i++){ dense.push(pts[i]); const a=pts[i], b=pts[i+1]; if(b){ const L=Math.hypot(b[0]-a[0],b[1]-a[1]); if(L<60) for(let s=4;s<L;s+=4){ const f=s/L; dense.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.max(a[2],b[2])]); } } }
 const objs=vh.we03c2.getCanonicalObjects(120), out=[];
 for(const o of objs){ const P=C.PROTOS[o.proto], cx=(o.b[0]+o.b[2])/2, cz=(o.b[1]+o.b[3])/2, hw=P.w/2, hd=P.d/2;
   let best=Infinity; for(const [x,z,lat] of dense){ const dx=Math.max(Math.abs(x-cx)-hw,0), dz=Math.max(Math.abs(z-cz)-hd,0); const d=Math.hypot(dx,dz)-lat; if(d<best) best=d; }
   // avenues
   /* avenues skipped */
   out.push([o.id, +best.toFixed(1)]); }
 out.sort((a,b)=>a[1]-b[1]); return {npts:pts.length, ndense:dense.length, closest:out.slice(0,12), avX:RN.avenuesX, avHalf:RN.avenueHalf, avZ:RN.avenueZ}; }"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url, "PHONE_MED")
    print(json.dumps(page.evaluate(JS))); b.close()
