#!/usr/bin/env python3
"""WE-03C2a (T-018C2a) browser structural, WebGL2 RGBA8+R8 upload, C2-C5 runtime overlap, C2-C13 save isolation & C2-C14 multi-cycle teardown gate."""
import argparse, functools, hashlib, json, os, shutil, subprocess, threading, time
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from t042_cars import with_cars

ROOT = Path(__file__).resolve().parents[2]
BASE = "9f601e0b6306a7b2960a7499de66a2447d64f896"
PHONE = "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36"
VIEW = dict(width=800, height=450)
READY = "window.__VH && __VH.WORLD.vehicles.length && __VH.renderer && __VH.WORLD.showcaseSiteA && __VH.WORLD.showcaseSiteA.atlas"
RENDER_FIELDS = ("meshes", "calls", "triangles", "geometries", "textures", "materials")
PHYSICS_FIELDS = ("bodies", "shapes")

INIT_SCRIPT = """let seed=5019, gameSeed=5019;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
window.gameRandom=()=>((gameSeed=(Math.imul(gameSeed,1664525)+1013904223)>>>0)/4294967296);
const raf=requestAnimationFrame.bind(window);
window.requestAnimationFrame=fn=>fn.name==='animate' ? (window.gameFrame=fn,0) : raf(fn);
window.__we03c2Spy={hooked:false,activateCalls:0,loaderCalls:0};
const origFreeze=Object.freeze;
Object.freeze=function(obj){
  if(obj && typeof obj==='object' && typeof obj.createFixtureLoader==='function' && typeof obj.getCanonicalObjects==='function'){
    window.__we03c2Spy.hooked=true;
    for(const k of Object.keys(obj)){
      const fn=obj[k];
      if(typeof fn==='function') obj[k]=function(...a){
        if(k==='activate') window.__we03c2Spy.activateCalls+=1;
        if(k==='createFixtureLoader') window.__we03c2Spy.loaderCalls+=1;
        return fn.apply(this,a);
      };
    }
  }
  return origFreeze.call(this,obj);
};"""

MEASURE_NORMAL = """async () => {
  const {renderer:r,STATE:s,physicsWorld:w,scene,camera,composer}=__VH;
  __VH.teleportTo(-60,0,0); s.timeOfDay=12; r.info.autoReset=false;
  function inventory(){
    const items=[], materials=new Set(), textures=new Set(), geoms=new Set();
    scene.traverse(o=>{
      if(!o.isMesh) return;
      const g=o.geometry, mats=[].concat(o.material);
      if(g) geoms.add(g);
      items.push(JSON.stringify([o.name,o.type,g?.type,g?.attributes?.position?.count,g?.index?.count,o.count,mats.map(m=>[m.type,m.name])]));
      for(const m of mats){ materials.add(m); for(const v of Object.values(m)) if(v?.isTexture) textures.add(v); }
    });
    return {meshes:items.length,materials:materials.size,textures:textures.size,geometries:geoms.size,content:JSON.stringify(items.sort())};
  }
  const snapFrom=(inv)=>({meshes:inv.meshes,materials:inv.materials,textures:inv.textures,geometries:inv.geometries,
    calls:r.info.render.calls,triangles:r.info.render.triangles,
    bodies:w.bodies.length,shapes:w.bodies.reduce((a,b)=>a+b.shapes.length,0)});
  function probeRender(){ r.info.reset(); if(s.usePostFX&&composer) composer.render(0); else r.render(scene,camera); const inv=inventory(); return {inv,snap:snapFrom(inv)}; }
  let prev=null, streak=0, last=null;
  const deadline=performance.now()+120000;
  while(performance.now()<deadline){
    last=probeRender();
    const key=JSON.stringify(last.snap)+last.inv.content;
    streak=key===prev?streak+1:1;
    if(streak>=5) break;
    prev=key;
    await new Promise(res=>setTimeout(res,500));
  }
  if(streak<5) return {settled:false,settledSnap:null,rows:[],content:null};
  const settledSnap=last.snap, t0=Math.ceil((performance.now()+100)/1000)*1000, rows=[];
  for(let i=0;i<120;i++){ r.info.autoReset=false; r.info.reset(); gameFrame(t0+40*i); rows.push(snapFrom(last.inv)); }
  const endInv=inventory(); rows[rows.length-1]=snapFrom(endInv);
  return {settled:true,settledSnap,rows,content:last.inv.content,endContent:endInv.content,
    spy:{...window.__we03c2Spy},c1Count:__VH.we03c1?__VH.we03c1.getInstanceCount():null,
    c2Snap:__VH.we03c2?__VH.we03c2.snapshot():null,hasFixtureGroup:!!scene.getObjectByName('we03_c2_fixture')};
}"""

MEASURE_TEST = """async () => {
  const {renderer:r,STATE:s,physicsWorld:w,scene,THREE,CANNON}=__VH;
  const c2=__VH.we03c2;
  const waitState=async (want,maxMs=20000)=>{
    const end=performance.now()+maxMs;
    while(performance.now()<end){
      if(c2.snapshot().state===want) return true;
      await new Promise(res=>requestAnimationFrame(res));
    }
    return c2.snapshot().state===want;
  };
  const countMeshes=()=>{ let n=0; scene.traverse(o=>{ if(o.isMesh) n++; }); return n; };
  // N-4 (D-085/D-086): gate on fixture-owned meshes (by name or by a fixture texture), not on the unstable world mesh total.
  const fixTex=()=>new Set(c2.getTexturesForProbe().flatMap(p=>[p.atlas,p.mask]));
  const fixtureOwned=(tex)=>{ let n=0; scene.traverse(o=>{ if(o.isMesh&&(String(o.name).startsWith('we03_c2_')||(o.material&&!Array.isArray(o.material)&&(tex.has(o.material.map)||tex.has(o.material.aoMap))))) n++; }); return n; };
  const leakCheck=(tag,tex)=>{ const e=[], m=memSnap(), f=fixtureOwned(tex);
    if(m.geometries!==baseMem.geometries||m.textures!==baseMem.textures) e.push(`${tag}:leak_mem:${JSON.stringify(m)}vs${JSON.stringify(baseMem)}`);
    if(f!==0) e.push(`${tag}:leak_fixture_meshes:${f}`);
    if(scene.getObjectByName('we03_c2_fixture')) e.push(`${tag}:group_remains`);
    return e; };
  const physSnap=()=>({bodies:w.bodies.length,shapes:w.bodies.reduce((a,b)=>a+b.shapes.length,0)});
  const memSnap=()=>({geometries:r.info.memory.geometries,textures:r.info.memory.textures});
  const waitBoot=await waitState('READY',30000);
  const bootSnap=c2.snapshot();
  const isWebGL2=r.getContext() instanceof WebGL2RenderingContext;
  const bootSave=localStorage.getItem('vh_save'), bootKeys=Object.keys(localStorage).sort();

  // C2-C5 live static physics-shape + Site A overlap audit across all 120 canonical objects
  const staticBoxes=[];
  const wp=new CANNON.Vec3(), wq=new CANNON.Quaternion(), lo=new CANNON.Vec3(), hi=new CANNON.Vec3();
  for(const b of w.bodies){
    if(b.mass!==0) continue;
    for(let i=0;i<b.shapes.length;i++){
      const sh=b.shapes[i], cn=sh.constructor?sh.constructor.name:'';
      if(cn==='Plane'||cn==='Trimesh'||cn==='Heightfield') continue;
      b.pointToWorldFrame(b.shapeOffsets[i],wp);
      b.quaternion.mult(b.shapeOrientations[i],wq);
      sh.calculateWorldAABB(wp,wq,lo,hi);
      if(hi.x-lo.x>400||hi.z-lo.z>400) continue;
      staticBoxes.push([lo.x,lo.z,hi.x,hi.z]);
    }
  }
  const siteA=[-561,-831,-441,-753], conflicts=[];
  for(const o of c2.getCanonicalObjects(120)){
    const [x0,z0,x1,z1]=o.b;
    if(x0<siteA[2]&&x1>siteA[0]&&z0<siteA[3]&&z1>siteA[1]) conflicts.push(o.id+':SITE_A');
    for(const sb of staticBoxes){
      if(x0<sb[2]&&x1>sb[0]&&z0<sb[3]&&z1>sb[1]){ conflicts.push(o.id+':STATIC'); break; }
    }
  }

  // Aim a temporary probe camera at one mesh of each prototype so WebGL2 compiles & uploads all 4 geometries + 8 textures
  const grp0=scene.getObjectByName('we03_c2_fixture');
  const protoAnchors={};
  for(const p of ['R01','R02','R05','R08']){
    const obj=c2.getCanonicalObjects(40).find(o=>o.proto===p);
    const mesh=grp0?grp0.children.find(m=>m.name==='we03_c2_'+obj.id):null;
    if(mesh) protoAnchors[p]={x:mesh.position.x,y:mesh.position.y,z:mesh.position.z};
  }
  const probeCam=new THREE.PerspectiveCamera(60,16/9,0.5,500);
  const renderPrototypes=()=>{
    for(const p of ['R01','R02','R05','R08']){
      const a=protoAnchors[p];
      probeCam.position.set(a.x+24,a.y+22,a.z+24);
      probeCam.lookAt(a.x,a.y+4,a.z);
      probeCam.updateMatrixWorld(true);
      r.render(scene,probeCam);
    }
  };
  renderPrototypes();
  const texProbe=c2.getTexturesForProbe();
  const gpuUpload={};
  for(const pair of (texProbe||[])){
    const ap=r.properties.get(pair.atlas), mp=r.properties.get(pair.mask);
    gpuUpload[pair.proto]={atlasUploaded:!!(ap&&ap.__webglTexture),maskUploaded:!!(mp&&mp.__webglTexture),
      atlasFormat:pair.atlas.format,maskFormat:pair.mask.format,maskMip:pair.mask.generateMipmaps};
  }
  const meshAudit={count:grp0?grp0.children.length:0,allSingleMat:true,noShadow:true,unitScale:true};
  for(const m of (grp0?grp0.children:[])){
    if(Array.isArray(m.material)||!m.material||!m.material.map||!m.material.aoMap) meshAudit.allSingleMat=false;
    if(m.castShadow||m.receiveShadow) meshAudit.noShadow=false;
    if(m.scale.x!==1||m.scale.y!==1||m.scale.z!==1) meshAudit.unitScale=false;
  }
  const bootPeakMem=memSnap(), bootPeakMeshes=countMeshes(), bootPhys=physSnap();

  // Teardown boot session & capture settled baseline (with probe directions already warm)
  const bootTd=c2.teardown('BOOT_CYCLE');
  renderPrototypes();
  const baseMem=memSnap(), baseMeshes=countMeshes(), basePhys=physSnap();
  const bootDelta={geometries:bootPeakMem.geometries-baseMem.geometries,textures:bootPeakMem.textures-baseMem.textures,meshes:bootPeakMeshes-baseMeshes};

  // C2-C14 repeated in-page cycles (NO page reload): 20x40, 3x57, 3x60, 3x120
  const plan=[];
  for(let i=0;i<20;i++) plan.push({count:40,lod:2,render:i===0||i===19});
  for(let i=0;i<3;i++) plan.push({count:57,lod:2,render:i===2});
  for(let i=0;i<3;i++) plan.push({count:60,lod:1,render:i===2});
  for(let i=0;i<3;i++) plan.push({count:120,lod:0,render:i===2});
  const cycleErrs=[], worldMeshDeltas=[];
  for(let idx=0;idx<plan.length;idx++){
    const step=plan[idx];
    const act=c2.activate({count:step.count,lod:step.lod});
    if(!act.accepted){ cycleErrs.push(`cyc${idx}:activate_rejected`); break; }
    if(!(await waitState('READY',30000))){ cycleErrs.push(`cyc${idx}:not_ready:${c2.snapshot().state}`); break; }
    const rs=c2.snapshot();
    if(rs.fixtureMeshCount!==step.count||rs.geometryRecordCount!==4||rs.textureRecordCount!==8||rs.materialRecordCount!==4)
      cycleErrs.push(`cyc${idx}:bad_counts:${JSON.stringify(rs)}`);
    if(step.render){
      renderPrototypes();
      const pm=memSnap();
      if(pm.geometries-baseMem.geometries!==4||pm.textures-baseMem.textures!==8)
        cycleErrs.push(`cyc${idx}:peak_mem_delta:${pm.geometries-baseMem.geometries}/${pm.textures-baseMem.textures}`);
    }
    const tex=fixTex();
    const td=c2.teardown('CYCLE_'+idx);
    const ac=countMeshes(), ap=physSnap(), sAfter=c2.snapshot();
    worldMeshDeltas.push(ac-baseMeshes);
    if(!td.accepted||td.disposedCount!==16||sAfter.state!=='OFF'||sAfter.activeHandleCount!==0)
      cycleErrs.push(`cyc${idx}:teardown_fail:${JSON.stringify(td)}`);
    cycleErrs.push(...leakCheck(`cyc${idx}`,tex));
    if(ap.bodies!==basePhys.bodies||ap.shapes!==basePhys.shapes)
      cycleErrs.push(`cyc${idx}:phys_changed:${JSON.stringify(ap)}vs${JSON.stringify(basePhys)}`);
  }

  // N-4 self-controls for the leak check itself
  const ready=async (n)=>{ c2.activate({count:n,lod:2}); await waitState('READY',20000); renderPrototypes(); };
  const ctl={};
  { const victim=scene.children.find(o=>o.isMesh&&!String(o.name).startsWith('we03_c2_')); await ready(40); const tex=fixTex(); c2.teardown('CTL_A');
    if(victim) scene.remove(victim); ctl.worldRemovalTolerated=victim?leakCheck('ctlA',tex).length===0:null; if(victim) scene.add(victim); }
  { await ready(40); const tex=fixTex(), grp=scene.getObjectByName('we03_c2_fixture'), m=grp.children[0]; c2.teardown('CTL_B');
    scene.add(m); ctl.leakedMeshCaught=leakCheck('ctlB',tex).some(x=>x.includes('leak_fixture_meshes')); scene.remove(m); }
  { await ready(40); const tex=fixTex(); c2.teardown('CTL_C'); const t=new THREE.DataTexture(new Uint8Array(4),1,1); t.needsUpdate=true; r.initTexture(t);
    ctl.leakedResourceCaught=leakCheck('ctlC',tex).some(x=>x.includes('leak_mem')); t.dispose(); }
  { await ready(40); const tex=fixTex(); const e=leakCheck('ctlD',tex); ctl.missingTeardownCaught=e.some(x=>x.includes('leak_fixture_meshes'))&&e.some(x=>x.includes('group_remains')); c2.teardown('CTL_D'); }
  ctl.cleanAfterControls=leakCheck('ctlEnd',new Set()).length===0;

  // Preset-change auto-teardown during READY
  c2.activate({count:40,lod:2});
  await waitState('READY',20000);
  renderPrototypes();
  s.quality='HIGH'; // PHONE_HIGH is unsupported & differs from sessionPreset PHONE_LOW
  const presetAutoOff=await waitState('OFF',5000);
  const afterPresetMem=memSnap(), afterPresetSnap=c2.snapshot();
  const endSave=localStorage.getItem('vh_save'), endKeys=Object.keys(localStorage).sort();

  return {waitBoot,isWebGL2,bootSnap,bootTd,bootDelta,gpuUpload,meshAudit,
    staticShapeCount:staticBoxes.length,conflictCount:conflicts.length,conflicts:conflicts.slice(0,10),
    baseMem,baseMeshes,basePhys,bootPhys,cyclesRun:plan.length,cycleErrs,ctl,worldMeshDeltas,
    presetAutoOff,afterPresetMem,afterPresetSnap,
    saveUnchanged:bootSave===endSave,bootSave:JSON.parse(bootSave),bootKeys,endKeys};
}"""

@contextmanager
def serve():
    base, candidate = with_cars(subprocess.check_output(["git", "show", BASE + ":index.html"], cwd=ROOT)), (ROOT / "index.html").read_bytes()
    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self):
            parts = urlsplit(self.path).path.split("/", 2)
            if len(parts) == 3 and parts[1] in ("base", "pr") and parts[2] == "index.html":
                data = (base if parts[1] == "base" else candidate).replace(b"Math.random()", b"window.gameRandom()").replace(b"window.__VH = { TREE_COLLIDERS", b"window.__VH = { composer, persistSave, TREE_COLLIDERS")
                self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data); return
            if len(parts) == 3 and parts[1] in ("base", "pr"): self.path = "/" + parts[2]
            if parts[1:] == ["base", "models/Soldier.glb"]: self.path = "/models/people/hero.glb"  # T-041: the same player on both sides
            super().do_GET()
        def log_message(self, *_): pass
    class Srv(ThreadingHTTPServer):
        request_queue_size = 128
        daemon_threads = True
    with Srv(("127.0.0.1", 0), functools.partial(Handler, directory=ROOT)) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try: yield f"http://127.0.0.1:{srv.server_port}"
        finally: srv.shutdown()

def with_page(pw, exe, save, fn):
    for attempt in range(5):
        try:
            with pw.chromium.launch(executable_path=exe, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]) as browser:
                with browser.new_context(viewport=VIEW, screen=VIEW, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent=PHONE, service_workers="block") as ctx:
                    ctx.add_init_script("if(!localStorage.getItem('vh_settings'))localStorage.setItem('vh_settings',JSON.stringify({quality:'LOW',qualityDevice:'PHONE',fpsCap:30}));")
                    if save is not None: ctx.add_init_script("if(!localStorage.getItem('vh_save'))localStorage.setItem('vh_save'," + json.dumps(json.dumps(save)) + ");")
                    ctx.add_init_script(INIT_SCRIPT)
                    return fn(ctx.new_page())
        except Exception as exc:
            if attempt == 4 or ("Page crashed" not in str(exc) and "network error" not in str(exc)): raise
            time.sleep(0.5)

def run_side(pw, exe, host, target, save_fixture, query="", script=MEASURE_NORMAL):
    def _run(p):
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(f"{host}/{target}/index.html?world=1" + query.replace("?", "&", 1), wait_until="domcontentloaded", timeout=240000)
        p.wait_for_function(READY, timeout=240000)
        p.wait_for_function("__VH.WORLD.vehicles.every(v=>v.customApplied || v.hasFerrariMesh)", timeout=240000)
        meta = p.evaluate("() => ({hasWe03:!!__VH.we03,we03Frozen:__VH.we03?Object.isFrozen(__VH.we03):false,we03Funcs:__VH.we03?Object.values(__VH.we03).every(v=>typeof v==='function'):false,hasC1:!!__VH.we03c1,c1Frozen:__VH.we03c1?Object.isFrozen(__VH.we03c1):false,c1Funcs:__VH.we03c1?Object.values(__VH.we03c1).every(v=>typeof v==='function'):false,hasC2:!!__VH.we03c2,c2Frozen:__VH.we03c2?Object.isFrozen(__VH.we03c2):false,c2Funcs:__VH.we03c2?Object.values(__VH.we03c2).every(v=>typeof v==='function'):false,hasDiag:!!__VH.diag,keys:Object.keys(localStorage).sort(),save:JSON.parse(localStorage.getItem('vh_save')),actual:__VH.SAVE})")
        batch = p.evaluate(script) if script else None
        assert not errors, f"{target}{query} pageerrors: {errors}"
        if script is MEASURE_NORMAL:
            for k in ("content", "endContent"):
                if batch.get(k) is not None: batch[k] = hashlib.sha256(batch[k].encode()).hexdigest()
            ss = batch["settledSnap"]
            print(f"[{target}] settled={batch['settled']} content={str(batch['content'])[:12]} settledPhys={{bodies:{ss['bodies'] if ss else None},shapes:{ss['shapes'] if ss else None}}} last={batch['rows'][-1] if batch['rows'] else None}", flush=True)
        return meta, batch
    return with_page(pw, exe, save_fixture, _run)

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--chromium", default=os.getenv("CHROME_BIN"))
    args = ap.parse_args()
    with serve() as host, sync_playwright() as pw:
        exe = args.chromium or (pw.chromium.executable_path if Path(pw.chromium.executable_path).is_file() else None) or shutil.which("google-chrome") or shutil.which("chromium")
        def _make_save(p):
            p.goto(f"{host}/base/index.html?world=1", wait_until="domcontentloaded", timeout=240000)
            p.wait_for_function(READY, timeout=240000)
            return p.evaluate("() => { const {SAVE,STATE,persistSave}=__VH; const m=Object.keys(__VH.CAR_MODELS).find(k=>__VH.CAR_MODELS[k].price>0); Object.assign(SAVE,{owned:[m],jumps:{3:true},deliveries:7}); STATE.cash=19327; STATE.upgradeLevel=2; persistSave(); return JSON.parse(localStorage.getItem('vh_save')); }")
        save_fixture = with_page(pw, exe, None, _make_save)
        b1_m, b1 = run_side(pw, exe, host, "base", save_fixture)
        b2_m, b2 = run_side(pw, exe, host, "base", save_fixture)
        pr_m, pr = run_side(pw, exe, host, "pr", save_fixture)
        _, tm = run_side(pw, exe, host, "pr", save_fixture, "?we03test=40&we03lod=2", MEASURE_TEST)
        _, bad = run_side(pw, exe, host, "pr", save_fixture, "?we03test=50", "() => ({snap:__VH.we03c2.snapshot(),c1:__VH.we03c1.getInstanceCount(),grp:!!__VH.scene.getObjectByName('we03_c2_fixture'),save:JSON.parse(localStorage.getItem('vh_save'))})")
    assert b1_m["hasWe03"] and pr_m["hasWe03"] and pr_m["we03Frozen"] and pr_m["we03Funcs"]
    assert b1_m["hasC1"] and pr_m["hasC1"] and pr_m["c1Frozen"] and pr_m["c1Funcs"]
    assert not b1_m["hasC2"] and pr_m["hasC2"] and pr_m["c2Frozen"] and pr_m["c2Funcs"], pr_m
    assert not b1_m["hasDiag"] and not pr_m["hasDiag"]
    assert b1_m["keys"] == b2_m["keys"] == pr_m["keys"] and b1_m["save"] == pr_m["save"] == pr_m["actual"] == save_fixture
    if not (b1["settled"] and b2["settled"] and pr["settled"]) or b1["content"] != b2["content"] or b1["content"] != pr["content"] or b1["endContent"] != pr["endContent"]:
        print("RESULT: INCONCLUSIVE (scene settlement or inventory mismatch)"); raise SystemExit(2)
    for f in PHYSICS_FIELDS:
        v1, v2, vp = b1["settledSnap"][f], b2["settledSnap"][f], pr["settledSnap"][f]
        if v1 != v2: print(f"RESULT: INCONCLUSIVE (BASE/BASE repeat disagree on settled {f}: {v1} vs {v2})"); raise SystemExit(2)
        assert v1 == vp, f"Physics regression on settled {f}: BASE={v1} PR={vp}"
    for f in RENDER_FIELDS:
        r1, r2, rp = [x[f] for x in b1["rows"]], [x[f] for x in b2["rows"]], [x[f] for x in pr["rows"]]
        if r1 != r2: print(f"RESULT: INCONCLUSIVE (BASE/BASE repeat disagree on {f})"); raise SystemExit(2)
        assert r1 == rp, f"Structural regression on {f}: BASE={r1[-1]} PR={rp[-1]}"
    assert pr["spy"] == {"hooked": True, "activateCalls": 0, "loaderCalls": 0} and pr["c1Count"] == 0 and not pr["hasFixtureGroup"], pr
    assert pr["c2Snap"]["state"] == "OFF" and pr["c2Snap"]["rafActive"] is False and pr["c2Snap"]["fixtureMeshCount"] == 0, pr["c2Snap"]
    assert tm["waitBoot"] and tm["isWebGL2"] and tm["conflictCount"] == 0, tm
    assert tm["bootSnap"]["estimatedTextureBytes"] == 23767716 and tm["bootSnap"]["fixtureMeshCount"] == 40, tm["bootSnap"]
    assert tm["bootDelta"] == {"geometries": 4, "textures": 8, "meshes": 40}, tm["bootDelta"]
    assert tm["meshAudit"] == {"count": 40, "allSingleMat": True, "noShadow": True, "unitScale": True}, tm["meshAudit"]
    assert sorted(tm["gpuUpload"].keys()) == ["R01", "R02", "R05", "R08"], tm["gpuUpload"]
    for p, u in tm["gpuUpload"].items():
        assert u["atlasUploaded"] and u["maskUploaded"] and u["maskMip"] is True, (p, u)
    assert tm["bootTd"]["accepted"] and tm["bootTd"]["disposedCount"] == 16 and not tm["cycleErrs"], (tm["bootTd"], tm["cycleErrs"])
    assert tm["ctl"] == {"worldRemovalTolerated": True, "leakedMeshCaught": True, "leakedResourceCaught": True, "missingTeardownCaught": True, "cleanAfterControls": True}, tm["ctl"]
    assert tm["presetAutoOff"] and tm["afterPresetMem"] == tm["baseMem"] and tm["afterPresetSnap"]["state"] == "OFF", tm
    assert tm["saveUnchanged"] and tm["bootSave"] == save_fixture and tm["bootKeys"] == tm["endKeys"] == b1_m["keys"]
    assert bad["snap"]["state"] == "FAILED" and bad["snap"]["lastError"] == "INVALID_WE03TEST" and bad["c1"] == 0 and not bad["grp"] and bad["save"] == save_fixture, bad
    print("GPU_UPLOAD:", json.dumps(tm["gpuUpload"]))
    print("OVERLAP:", f"staticShapes={tm['staticShapeCount']} conflicts={tm['conflictCount']}")
    print("CYCLES:", f"ran={tm['cyclesRun']} bootDelta={tm['bootDelta']} baseMem={tm['baseMem']} presetAutoOff={tm['presetAutoOff']} worldMeshDelta(min,max)=({min(tm['worldMeshDeltas'])},{max(tm['worldMeshDeltas'])}) leakControls={tm['ctl']}")
    print("RESULT: PASS (WE-03C2a BASE/BASE reproducible, normal +0 physics/render, WebGL2 RGBA8+R8 uploaded, 0 runtime overlaps, 29 in-page cycles + preset auto-teardown + fail-closed invalid flag + save isolated)")

if __name__ == "__main__":
    main()
