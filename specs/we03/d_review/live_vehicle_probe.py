import sys, json
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); url = W.serve(W.REPO)
JS = """async (speed) => { const vh=__VH, pw=vh.physicsWorld, d=vh.we03d, raf=()=>new Promise(r=>requestAnimationFrame(r));
 const wait=async(p,ms)=>{const e=performance.now()+ms; while(performance.now()<e){ if(p()) return true; await raf(); } return p(); };
 let inStep=false, mid=0, adds=0, rems=0; const oStep=pw.step, oAdd=pw.addBody, oRem=pw.removeBody;
 pw.step=function(){ inStep=true; try { return oStep.apply(this,arguments); } finally { inStep=false; } };
 pw.addBody=function(b){ if(inStep) mid++; adds++; return oAdd.call(this,b); }; pw.removeBody=function(b){ if(inStep) mid++; rems++; return oRem.call(this,b); };
 const ok=await wait(()=>d.snapshot().state==='RUNNING',60000);
 const objs=vh.we03c2.getCanonicalObjects(40), o=objs.find(x=>x.id==='B1_R01_002'), cx=(o.b[0]+o.b[2])/2, cz=(o.b[1]+o.b[3])/2, y=vh.__th(cx,cz);
 const car=vh.WORLD.vehicles.find(v=>v.chassisBody.world===pw), cb=car.chassisBody;
 const ownedNear=()=>d.inspect().byId.some(([id])=>id===o.id);
 // park far away first so nothing near is required
 const place=(x)=>{ cb.position.set(x, vh.__th(x,cz)+2.0, cz); cb.quaternion.setFromAxisAngle(new vh.CANNON.Vec3(0,1,0), -Math.PI/2); cb.velocity.set(speed,0,0); cb.angularVelocity.set(0,0,0); cb.wakeUp(); };
 place(cx-1200); let t=performance.now(); for(let i=0;i<30;i++){ t+=16.7; window.__animate(t); await raf(); }
 const before=ownedNear(); place(cx-400); const log=[]; let hitX=null, minDist=1e9, ownedAtX=null;
 for(let i=0;i<600;i++){ t+=16.7; window.__animate(t); await raf();
   const x=cb.position.x, s=d.snapshot(); if(ownedAtX===null && ownedNear()) ownedAtX=+(cx-15-x).toFixed(1);
   minDist=Math.min(minDist, cx-15-x); if(hitX===null && cb.velocity.x < speed*0.5 && x>cx-80) hitX=+x.toFixed(2);
   if(i>20 && Math.abs(cb.velocity.x)<1 && x>cx-60) break; }
 const s1=d.snapshot(); const td=d.teardown('PROBE'); const s2=d.snapshot();
 // move away and let teardown finish
 place(cx-1500); cb.velocity.set(0,0,0); for(let i=0;i<40;i++){ t+=16.7; window.__animate(t); await raf(); }
 const s3=d.snapshot(); pw.step=oStep; pw.addBody=oAdd; pw.removeBody=oRem;
 return {ok, before, ownedAtGapM:ownedAtX, faceX:cx-15, hitX, finalX:+cb.position.x.toFixed(2), minGapM:+minDist.toFixed(2), midStep:mid, adds, rems,
   s1:{state:s1.state, owned:s1.ownedBodyCount, misses:s1.stats.readinessMisses, lat:s1.latency, cal:s1.calibration, prot:s1.protection, maxSpeed:+s1.maxSpeed.toFixed(1), radii:s1.radii, maxOwned:s1.stats.maxOwnedBodies, maxFrameMs:s1.stats.maxFrameMs, overruns:s1.stats.overruns, frames:s1.stats.frames},
   td, s2:{state:s2.state, owned:s2.ownedBodyCount, prot:s2.protection}, s3:{state:s3.state, owned:s3.ownedBodyCount, inWorld:s3.ownedBodiesInWorld, last:s3.lastCleanup}}; }"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url, sys.argv[1])
    page.goto(url + "/index.html?we03stream=40&we03collision=1", wait_until="domcontentloaded", timeout=120000)
    page.wait_for_function("window.__VH && window.__VH.WORLD && window.__VH.WORLD.showcaseSiteA && window.__VH.WORLD.showcaseSiteA.atlas", timeout=150000)
    for v in sys.argv[2:]:
        print(v, json.dumps(page.evaluate(JS, float(v))), flush=True)
        page.reload(); page.wait_for_function("window.__VH && window.__VH.WORLD && window.__VH.WORLD.showcaseSiteA && window.__VH.WORLD.showcaseSiteA.atlas", timeout=150000)
    print(errs[:3]); b.close()
