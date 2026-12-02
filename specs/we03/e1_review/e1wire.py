import sys, json
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); url = W.serve(W.REPO)
JS = """async () => { const vh=__VH; window.__PRESET='PHONE_MED'; const held={c3:null,d:null}, calls={c3:0,d:0,realRaf:0}; const R=window.requestAnimationFrame;
 const mk=(k)=>({raf:(fn)=>{held[k]=fn; return 1;}, cancelRaf:()=>{held[k]=null;}});
 const c3=vh.we03c3.createController({three:vh.THREE, scene:vh.scene, renderer:vh.renderer, camera:vh.camera, terrainHeight:vh.__th, we03:vh.we03, we03c1:vh.we03c1, we03c2:vh.we03c2, we03c2b:vh.we03c2b,
   getPreset:()=>'PHONE_MED', getPlayerPosition:()=>vh.getActivePosition(), clock:()=>performance.now(), lodPolicy:vh.we03c4.getPolicy(), ...mk('c3')});
 const d=vh.we03d.createController({CANNON:vh.CANNON, world:vh.physicsWorld, terrainHeight:vh.__th, we03:vh.we03, we03c2:vh.we03c2, getPreset:()=>'PHONE_MED', cpuClock:()=>performance.now(), ...mk('d')});
 const r1=d.start({count:57}), r2=c3.start({count:57, lod:'auto'}); const order=[];
 let t=performance.now();
 for(let i=0;i<300;i++){ await new Promise(r=>R(r)); calls.realRaf++;
   const fd=held.d, fc=held.c3; held.d=null; held.c3=null; if(fd){ order.push('d'); calls.d++; fd(); } if(fc){ order.push('c'); calls.c3++; fc(); }
   t+=16.7; window.__animate(t); }
 const s3=c3.snapshot(), sd=d.snapshot(); const okOrder=order.join('').replace(/dc/g,'').length===0;
 const td1=d.teardown('X'), td2=c3.teardown('X'); for(let i=0;i<10;i++){ const fd=held.d; held.d=null; if(fd) fd(); await new Promise(r=>R(r)); }
 return {r1:r1.accepted, r2:r2.accepted, calls, okOrder, c3:{state:s3.state, attached:s3.attachedMeshCount, lod:s3.lod&&s3.lod.committedByLod}, d:{state:sd.state, owned:sd.ownedBodyCount, frames:sd.stats.frames}, after:{c3:c3.snapshot().state, d:d.snapshot().state, heldC3:!!held.c3, heldD:!!held.d}}; }"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url, "PHONE_MED")
    print(json.dumps(page.evaluate(JS))); b.close()
