import sys, json, importlib.util, statistics
spec=importlib.util.spec_from_file_location('m','/home/claude/martin-hsu/tools/test/we03_e2_browser_check.py'); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
from playwright.sync_api import sync_playwright
LOCS=[(108,1013),(190,960),(-547,969),(-454,-806),(60,1000)]
JS="""async (locs) => {
  const vh=__VH, w=vh.physicsWorld, e1=vh.we03e1, frame=()=>new Promise(r=>requestAnimationFrame(r));
  const wait=async(p,ms)=>{ const t=performance.now()+ms; while(performance.now()<t){ if(p()) return true; await frame(); } return p(); };
  await wait(()=>{const s=e1.snapshot(); return s.c3&&s.c3.state==='READY';}, 120000);
  window.__resumeGame(); await frame(); window.__pauseGame();
  const res=[]; const o=w.step;
  for (const [x,z] of locs) {
    const pb=vh.PLAYER.body; pb.position.set(x, vh.__th(x,z)+1.5, z); pb.velocity.set(0,0,0);
    await wait(()=>e1.snapshot().d.missingRequiredCount===0, 40000);
    for(let i=0;i<20;i++){ w.step(1/60); await frame(); }
    const times=[]; w.step=function(){ const a=performance.now(); const r=o.apply(this,arguments); times.push(performance.now()-a); return r; };
    for(let i=0;i<150;i++){ w.step(1/60); await frame(); }
    w.step=o; times.sort((a,b)=>a-b);
    const shapes=w.bodies.reduce((n,b)=>n+b.shapes.length,0);
    vh.renderer.info.autoReset=false; vh.renderer.info.reset(); vh.renderer.render(vh.scene, vh.camera); const calls=vh.renderer.info.render.calls; vh.renderer.info.autoReset=true;
    res.push({x,z,med:times[times.length>>1],bodies:w.bodies.length,shapes,calls});
  }
  return res;
}"""
out={}
with sync_playwright() as pw:
    exe=m.shutil.which("google-chrome") or m.shutil.which("chromium") or (pw.chromium.executable_path if m.Path(pw.chromium.executable_path).is_file() else None)
    for preset,cnt in (("PHONE_LOW",40),("TABLET_MED",60),("DESKTOP_HIGH",40)):
        for arm,root,extra in (("base","/tmp/base_wt",""),("head","/home/claude/martin-hsu","&we03destination=1")):
            m.ROOT=root
            q=f"?we03stream={cnt}&we03slod=auto&we03collision=1&we03predict=1{extra}"
            with m.serve() as host:
                rs=[m.run(pw,exe,host,preset,q,JS,LOCS) for rep in range(2)]
            out[f"{preset}/{arm}"]=rs
            print(preset,arm,json.dumps([[round(r['med'],3) for r in rep] for rep in rs]),json.dumps([(r['bodies'],r['shapes'],r['calls']) for r in rs[0]]),flush=True)
for p in ("PHONE_LOW","TABLET_MED","DESKTOP_HIGH"):
    for i in range(len(LOCS)):
        b=statistics.median([out[f"{p}/base"][k][i]['med'] for k in range(2)]); h=statistics.median([out[f"{p}/head"][k][i]['med'] for k in range(2)])
        bb,hh=out[f"{p}/base"][0][i],out[f"{p}/head"][0][i]
        print(p,LOCS[i],f"ratio={h/b:.3f}", "dBodies",hh['bodies']-bb['bodies'],"dShapes",hh['shapes']-bb['shapes'],"dCalls",hh['calls']-bb['calls'])
