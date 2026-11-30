# Claude independent probe: C2b on DESKTOP_HIGH (SSAO, 2 main renders/frame), real frames, restore, teardown, interruption.
import json, sys
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); url = W.serve("/home/claude/martin-hsu")
JS = r"""async () => { const V=__VH, R=V.renderer, cam=V.camera, d=V.we03c2b, orig=R.render, desc0=JSON.stringify(Object.getOwnPropertyDescriptor(R,'render'),(k,v)=>typeof v==='function'?'fn':v);
 for (let i=0;i<400 && V.we03c2.snapshot().state!=='READY';i++) await new Promise(r=>setTimeout(r,50));
 const out={c2:V.we03c2.snapshot().state}; const t0=performance.now(); let f=0; const frame=()=>window.__animate(t0+33*(++f));
 frame(); const p0=cam.position.clone(), pl0=V.PLAYER&&V.PLAYER.chassisBody?V.PLAYER.chassisBody.position.clone():null;
 out.start=d.start('S1_B1_border_sweep','accelerated'); d.setTime(30);
 const before=d.snapshot().mainRenderCalls; frame(); out.mainPerFrame=d.snapshot().mainRenderCalls-before;
 out.camAfterFrame=cam.position.distanceTo(p0)<50; out.pose=d.snapshot().pose;
 const s=new V.THREE.Vector3(); 
 // render once more and check the observed pose was used by reading the frustum through a probe: viewpoint far from player
 out.poseFarFromPlayer=pl0?Math.hypot(out.pose.x-pl0.x,out.pose.z-pl0.z):null;
 out.stop=d.stop(); out.identity=R.render===orig;
 out.start2=d.start('S6_high_speed_pass','accelerated'); V.we03c2.teardown('PROBE'); frame(); out.afterTeardown=d.snapshot(); out.identity2=R.render===orig;
 V.we03c2.activate({count:40,lod:2}); for (let i=0;i<400 && V.we03c2.snapshot().state!=='READY';i++) await new Promise(r=>setTimeout(r,50));
 out.start3=d.start('S2_B2_reversal','real_time'); frame(); await new Promise(r=>setTimeout(r,400)); frame(); out.interrupt=d.snapshot(); out.identity3=R.render===orig;
 out.descSame=JSON.stringify(Object.getOwnPropertyDescriptor(R,'render'),(k,v)=>typeof v==='function'?'fn':v)===desc0;
 out.player=pl0?V.PLAYER.chassisBody.position.distanceTo(pl0)<5:null; return out; }"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url + "/index.html?we03test=40&we03lod=2&z=", "DESKTOP_HIGH")
    r = page.evaluate(JS); r["errors"] = errs[:3]; print(json.dumps(r)); b.close()
