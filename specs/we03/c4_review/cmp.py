import sys, json, time
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
preset, arm, count, scen = sys.argv[1:5]; count = int(count)
q = {"B": f"?we03stream={count}&we03slod=2&we03sreplay={scen}", "C": f"?we03stream={count}&we03slod=auto&we03sreplay={scen}", "M": ""}[arm]
H = W.load_harness(); url = W.serve(W.REPO)
SETUP_M = """([count, scen, preset]) => { window.__PRESET=preset; const vh=__VH, pol=vh.we03c4.getPolicy();
 const mp=Object.freeze({...pol, radii:(p)=>pol.radii(p)?Object.freeze({entry:650,retention:750}):null});
 const ctl=vh.we03c3.createController({three:vh.THREE, scene:vh.scene, renderer:vh.renderer, camera:vh.camera, terrainHeight:vh.__th, we03:vh.we03, we03c1:vh.we03c1, we03c2:vh.we03c2, we03c2b:vh.we03c2b,
  getPreset:()=>window.__PRESET, getPlayerPosition:()=>vh.getActivePosition(), clock:()=>performance.now(), raf:(f)=>requestAnimationFrame(f), cancelRaf:(i)=>cancelAnimationFrame(i), lodPolicy:mp});
 window.__ctlM=ctl; return ctl.start({count, lod:'auto', replay:scen}); }"""
JS = """async (dur) => { const v=__VH, r=v.renderer, rows=[]; const snapF=()=>window.__ctlM?window.__ctlM.snapshot():v.we03c3.snapshot();
 const grp=()=>{ let g=null; v.scene.traverse(o=>{ if(o.name==='we03_c2_fixture') g=o; }); return g; };
 const disposed=new WeakSet(), seen=new WeakSet(); let bad={disposedRef:0, dup:0, noGeom:0, renders:0};
 const orig=r.render; let depth=0;
 r.render=function(sc,cam){ if(depth===0){ const g=grp(); bad.renders++; if(g){ const names=new Set(); for(const m of g.children){ if(!m.geometry){bad.noGeom++;continue;} if(!seen.has(m.geometry)){seen.add(m.geometry); m.geometry.addEventListener('dispose',function h(){disposed.add(this);});} if(disposed.has(m.geometry)) bad.disposedRef++; if(names.has(m.name)) bad.dup++; names.add(m.name);} } }
   depth++; try { return orig.apply(this, arguments); } finally { depth--; } };
 const end=performance.now()+dur; let firstReady=null; const t0=performance.now();
 while(performance.now()<end){ r.info.autoReset=false; r.info.reset(); window.__animate(performance.now());
   const g=grp(), s=snapF(); if(firstReady===null && s.state==='READY') firstReady=performance.now()-t0;
   const lod=s.lod?s.lod.committedByLod:null;
   rows.push({calls:r.info.render.calls, tri:r.info.render.triangles, geo:r.info.memory.geometries, tex:r.info.memory.textures, fx:g?g.children.length:0, l0:lod?lod[0]:null, l1:lod?lod[1]:null, l2:lod?lod[2]:null});
   await new Promise(res=>setTimeout(res,50)); }
 r.render=orig;
 const ok=rows.filter(x=>x.fx>0), mx=(k,a=rows)=>a.length?Math.max(...a.map(x=>x[k])):0, md=(k,a=rows)=>{if(!a.length)return 0;const b=a.map(x=>x[k]).sort((p,q)=>p-q);return b[b.length>>1];};
 const s=snapF(), st=s.stats||{}, ls=s.lod?s.lod.stats:null;
 return {frames:rows.length, firstReadyMs:firstReady&&Math.round(firstReady), maxFx:mx('fx'), medFx:md('fx',ok), medCalls:md('calls',ok), maxCalls:mx('calls'), medTri:md('tri',ok), maxTri:mx('tri'), maxGeo:mx('geo'), maxTex:mx('tex'),
   maxL0:mx('l0'), maxL1:mx('l1'), endLod:s.lod?s.lod.committedByLod:null, probe:bad, state:s.state, lastError:s.lastError,
   initMs:st.initMs, maxPopInMs:st.maxPopInMs&&Math.round(st.maxPopInMs), maxUnitMs:st.maxUnitMs, overruns:st.overruns, maxQueueWaitMs:st.maxQueueWaitMs&&Math.round(st.maxQueueWaitMs), stale:st.staleCompletions, failures:st.failures,
   handles:s.activeHandleCount, geomB:s.estimatedGeometryBytes, texB:s.estimatedTextureBytes,
   rep: ls?{commits:ls.commits, up:ls.upgrades, down:ls.downgrades, stale:ls.staleCompletions, rejected:ls.staleCommitRejected, fail:ls.failures, exh:ls.exhausted, maxLatMs:Math.round(ls.maxLatencyMs), cd:ls.cooldownSuppressed, hy:ls.hysteresisSuppressed}:null }; }"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url, preset)
    page.goto(url + "/index.html" + q, wait_until="domcontentloaded", timeout=120000)
    page.wait_for_function("window.__VH && window.__VH.WORLD && window.__VH.WORLD.showcaseSiteA && window.__VH.WORLD.showcaseSiteA.atlas", timeout=150000)
    if arm == "M": print("startM", page.evaluate(SETUP_M, [count, scen, preset]), file=sys.stderr)
    res = page.evaluate(JS, 60000)
    print(json.dumps({"preset":preset,"arm":arm,"count":count,"scen":scen,**res,"errors":errs[:2]}), flush=True)
    b.close()
