import sys, json
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); url = W.serve(W.REPO)
JS = """async (v) => { const vh=__VH, e=vh.we03e1, raf=()=>new Promise(r=>requestAnimationFrame(r));
 const wait=async(p,ms)=>{const t=performance.now()+ms; while(performance.now()<t){ if(p()) return true; await raf(); } return p(); };
 await wait(()=>{const s=e.snapshot(); return s.c3&&s.c3.state==='READY'&&s.d&&s.d.state==='RUNNING';}, 90000);
 const objs=vh.we03c2.getCanonicalObjects(57), fd=(b,x,z)=>Math.hypot(Math.max(b[0]-x,0,x-b[2]),Math.max(b[1]-z,0,z-b[3]));
 const pb=vh.PLAYER.body, z=914, x0=-900, x1=900; let miss=0, checks=0, frames=0, maxSpec=0; const missIds=new Set();
 // move the player along z=914 (visual observer = player) at v m/s, wall clock, east then back west (reversal)
 pb.position.set(x0, vh.__th(x0,z)+1.5, z); pb.velocity.set(0,0,0); let firstMiss=null; { const e0=performance.now()+60000; while(performance.now()<e0){ window.__animate(performance.now()); await raf(); const c=e.snapshot().c3; if(c.queuedCount===0&&c.inflightCount===0&&c.byState.ACTIVE>=c.desiredCount) break; } }
 let t=performance.now(), x=x0, dir=1; const tEnd=t+2*((x1-x0)/v)*1000+500;
 while(performance.now()<tEnd){ const now=performance.now(), dt=(now-t)/1000; t=now; x+=dir*v*dt; if(x>x1){x=x1;dir=-1;} if(x<x0) break;
   pb.position.set(x, vh.__th(x,z)+1.5, z); pb.velocity.set(dir*v,0,0); window.__animate(now); await raf(); frames++;
   const s=e.snapshot(), insp=e.inspect(); if(!insp) continue; const reg=insp.c3.inspect().chunkReg, grp=insp.c3.inspect().group; const names=new Set(grp?grp.children.map(m=>m.name):[]);
   maxSpec=Math.max(maxSpec, s.prediction.speculativeCount||0);
   for(const o of objs){ if(fd(o.b,x,z)<=300){ checks++; const ok=reg.getObject(o.id).visual_state==='ACTIVE' && names.has('we03_c3_'+o.id); if(!ok){miss++; missIds.add(o.id); if(firstMiss===null) firstMiss={frame:frames,x:Math.round(x),id:o.id,d:Math.round(fd(o.b,x,z)),st:reg.getObject(o.id).visual_state};} } } }
 const s=e.snapshot(); const st=s.stats;
 return {firstMiss, frames, checks, miss, missIds:[...missIds].slice(0,8), maxSpec, gen:s.prediction.generation, reversals:st.reversals, epoch:{frames:st.frames,dTicks:st.dTicks,c3Ticks:st.c3Ticks}, maxDMs:st.maxDMs, maxC3Ms:st.maxC3Ms, maxPredictMs:st.maxPredictMs, zeroBudget:st.zeroBudgetFrames, overruns:st.overruns, c3:{state:s.c3.state, minProgress:s.c3.stats.minProgressUnits||0, maxPopIn:Math.round(s.c3.stats.maxPopInMs||0)}, d:{state:s.d.state, misses:s.d.stats.readinessMisses}, stored:s.stored}; }"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url, "PHONE_MED")
    page.goto(url + "/index.html?we03stream=57&we03slod=auto&we03collision=1&we03predict=1", wait_until="domcontentloaded", timeout=120000)
    page.wait_for_function("window.__VH && window.__VH.WORLD && window.__VH.WORLD.showcaseSiteA && window.__VH.WORLD.showcaseSiteA.atlas", timeout=150000)
    for v in sys.argv[1:]:
        print(v, json.dumps(page.evaluate(JS, float(v))), flush=True)
    b.close()
