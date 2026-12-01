import sys, json, time
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
preset, mode, count, scen = sys.argv[1:5]
q = f"?we03test={count}&we03lod=2&we03replay={scen}" if mode == "A" else f"?we03stream={count}&we03slod=2&we03sreplay={scen}"
H = W.load_harness(); url = W.serve(W.REPO)
JS = """async (dur) => { const v=__VH, r=v.renderer, rows=[]; const end=performance.now()+dur;
 const grp=()=>{ let g=null; v.scene.traverse(o=>{ if(o.name==='we03_c2_fixture') g=o; }); return g; };
 while(performance.now()<end){ r.info.autoReset=false; r.info.reset(); window.__animate(performance.now());
   const g=grp(); let m=0; if(g) g.traverse(o=>{ if(o.isMesh) m++; });
   rows.push({calls:r.info.render.calls, tri:r.info.render.triangles, geo:r.info.memory.geometries, tex:r.info.memory.textures, fx:m});
   await new Promise(res=>setTimeout(res,50)); }
 const mx=k=>Math.max(...rows.map(x=>x[k])), md=k=>{const a=rows.map(x=>x[k]).sort((a,b)=>a-b);return a[a.length>>1];};
 const snap = v.we03c3 && v.we03c3.snapshot().state!=='OFF' ? v.we03c3.snapshot() : (v.we03c2 ? v.we03c2.snapshot() : null);
 return {frames:rows.length, maxCalls:mx('calls'), medCalls:md('calls'), maxTri:mx('tri'), maxGeo:mx('geo'), maxTex:mx('tex'), maxFixtureMeshes:mx('fx'), endFixtureMeshes:rows[rows.length-1].fx, snap}; }"""
with sync_playwright() as pw:
    b = W.launch(pw)
    t0 = time.time()
    ctx, page, errs = W.open_game(H, b, url + "/index.html" + q if False else url, preset) if False else (None, None, None)
    # open_game appends /index.html; pass query through a goto afterwards
    ctx, page, errs = W.open_game(H, b, url, preset)
    page.goto(url + "/index.html" + q, wait_until="domcontentloaded", timeout=120000)
    page.wait_for_function("window.__VH && window.__VH.WORLD && window.__VH.WORLD.showcaseSiteA && window.__VH.WORLD.showcaseSiteA.atlas", timeout=150000)
    load = round(time.time() - t0, 1)
    res = page.evaluate(JS, 45000)
    s = res.pop("snap") or {}
    keep = {k: s.get(k) for k in ("state","mode","attachedMeshCount","fixtureCount","lastError")}
    st = s.get("stats") or s.get("st") or {}
    for k in ("initMs","initFrames","initMaxUnitMs","maxFrameMs","maxUnitMs","overruns","maxPopInMs","maxQueueWaitMs","activations","evictions","staleCompletions","nonRetryable","failures"):
        if k in st: keep[k] = st[k]
        elif k in s: keep[k] = s[k]
    keep.pop("mode",None); print(json.dumps({"preset":preset,"arm":mode,"count":count,"scen":scen,"loadS":load,**res,**keep,"errors":errs[:2]}), flush=True)
    b.close()
