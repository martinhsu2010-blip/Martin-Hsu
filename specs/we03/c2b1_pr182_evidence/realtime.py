import json, sys
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); url = W.serve("/home/claude/martin-hsu")
JS = r"""async () => { const V=__VH, d=V.we03c2b, sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
 const t0=performance.now(); let maxFrame=0, states=[];
 while (performance.now()-t0 < 26000) { const a=performance.now(); window.__animate(a); const f=performance.now()-a; if (f>maxFrame) maxFrame=f;
   const s=d.snapshot(); if (!states.length || states.at(-1).state!==s.state) states.push({at:Math.round(performance.now()-t0), state:s.state, reason:s.interruptionReason});
   await sleep(16); }
 const s=d.snapshot(); return {maxFrameMs:Math.round(maxFrame), states, final:{state:s.state, simTime:+s.simTime.toFixed(2), reason:s.interruptionReason, main:s.mainRenderCalls, wrap:s.wrapperInstalled, pose:s.pose}}; }"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url + "/index.html?we03test=120&we03lod=2&we03replay=S1_B1_border_sweep&fps=1&z=", "PHONE_MED")
    print(json.dumps(page.evaluate(JS))); print("errors", errs[:2]); b.close()
