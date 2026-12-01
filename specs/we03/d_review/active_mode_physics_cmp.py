import sys, json
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); url = W.serve(W.REPO)
JS = """async (arm) => { const vh=__VH, pw=vh.physicsWorld, C=vh.CANNON, raf=()=>new Promise(r=>requestAnimationFrame(r)); let added=[];
 if (arm==='B') { const D=vh.we03d, descs=D.buildDescriptors(vh.we03c2.getCanonicalObjects(120), vh.we03c2.getConstants().PROTOS, vh.__th), P=D.getConstants().PARAMS;
   for (const d of descs) { const b=new C.Body({mass:0,type:C.Body.STATIC,collisionFilterGroup:P.GROUP,collisionFilterMask:P.MASK}); b.addShape(new C.Box(new C.Vec3(...d.he))); b.position.set(...d.pos); pw.addBody(b); added.push(b);} pw.broadphase.dirty=true; }
 const car=vh.WORLD.vehicles.find(v=>v.chassisBody.world===pw), cb=car.chassisBody; const cz=914;
 let t=performance.now(); const times=[]; const o=pw.step; pw.step=function(){ const a=performance.now(); const r=o.apply(this,arguments); times.push(performance.now()-a); return r; };
 for (let lap=0; lap<3; lap++) { cb.position.set(-500, vh.__th(-500,cz)+2, cz); cb.quaternion.setFromAxisAngle(new C.Vec3(0,1,0), -Math.PI/2); cb.velocity.set(60,0,0); cb.angularVelocity.set(0,0,0); cb.wakeUp();
   for (let i=0;i<150;i++){ t+=16.7; window.__animate(t); await raf(); } }
 pw.step=o; times.sort((a,b)=>a-b); const med=times[times.length>>1], p95=times[Math.floor(times.length*0.95)];
 const s=vh.we03d.snapshot(); return {arm, steps:times.length, medMs:+med.toFixed(3), p95Ms:+p95.toFixed(3), bodies:pw.bodies.length, dOwnedMax:s.stats?s.stats.maxOwnedBodies:null, dMaxFrameMs:s.stats?s.stats.maxFrameMs:null, dWorkMsPerFrame:s.stats&&s.stats.frames?+(s.stats.workMs/s.stats.frames).toFixed(3):null}; }"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url, "PHONE_MED")
    for rep in range(2):
        for arm, q in (("A",""),("B",""),("D","?we03stream=120&we03collision=1")):
            page.goto(url + "/index.html" + q, wait_until="domcontentloaded", timeout=120000)
            page.wait_for_function("window.__VH && window.__VH.WORLD && window.__VH.WORLD.showcaseSiteA && window.__VH.WORLD.showcaseSiteA.atlas", timeout=150000)
            print(json.dumps(page.evaluate(JS, arm)), flush=True)
    b.close()
