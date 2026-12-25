#!/usr/bin/env python3
"""WE-03C1 (T-018C1) browser structural, Site A isolation, real Three.js disposal (WS10/WS11) & spy gate."""
import argparse, functools, hashlib, json, os, shutil, subprocess, threading, time
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from t042_cars import with_cars

ROOT = Path(__file__).resolve().parents[2]
BASE = "04482eaaf2108e656078327e313f4dc00697b8ae"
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
window.__we03c1Spy={hooked:false,instances:0,calls:0};
const origFreeze=Object.freeze;
Object.freeze=function(obj){
  if(obj && typeof obj==='object' && typeof obj.createAssetRegistry==='function' && typeof obj.estimateTextureBytes==='function'){
    window.__we03c1Spy.hooked=true;
    for(const k of Object.keys(obj)){
      const fn=obj[k];
      if(typeof fn==='function') obj[k]=function(...a){
        window.__we03c1Spy.calls+=1;
        if(k==='createAssetRegistry') window.__we03c1Spy.instances+=1;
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
    spyBefore:{...window.__we03c1Spy},countBefore:__VH.we03c1?__VH.we03c1.getInstanceCount():null};
}"""

MEASURE_ISO = """() => {
  const {renderer:r,STATE:s,physicsWorld:w,scene,camera,composer,THREE,WORLD}=__VH;
  __VH.teleportTo(-60,0,0); s.timeOfDay=12; r.info.autoReset=false;
  const snapGame=()=>{
    r.info.reset(); if(s.usePostFX&&composer) composer.render(0); else r.render(scene,camera);
    let meshes=0; const mats=new Set(), tex=new Set(), geoms=new Set();
    scene.traverse(o=>{ if(!o.isMesh) return; meshes++; if(o.geometry) geoms.add(o.geometry); for(const m of [].concat(o.material)){ mats.add(m); for(const v of Object.values(m)) if(v?.isTexture) tex.add(v); } });
    return {meshes,materials:mats.size,textures:tex.size,geometries:geoms.size,calls:r.info.render.calls,triangles:r.info.render.triangles,bodies:w.bodies.length,shapes:w.bodies.reduce((a,b)=>a+b.shapes.length,0)};
  };
  const pre=snapGame(), preGameMem={geometries:r.info.memory.geometries,textures:r.info.memory.textures}, preKeys=Object.keys(localStorage).sort();
  const atlas=WORLD.showcaseSiteA.atlas, aRef=atlas.atlasTexture, mRef=atlas.maskTexture;
  const preSiteA={aVer:aRef.version,aSrc:aRef.source,mVer:mRef.version,mSrc:mRef.source};
  const canvas=document.createElement('canvas'); canvas.width=64; canvas.height=64;
  const isoR=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'low-power'}); isoR.setSize(64,64,false);
  const isoScene=new THREE.Scene(), isoCam=new THREE.PerspectiveCamera(60,1,0.1,100); isoCam.position.set(0,0,3);
  let clk=100, borrowedRejected=false, extDisposeRejected=false, matDisposeEvents=0;
  const reg=__VH.we03c1.createAssetRegistry({three:THREE,clock:()=>++clk});
  const td={width:16,height:16,format:THREE.RGBAFormat,type:THREE.UnsignedByteType,colorSpace:THREE.NoColorSpace,wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping,magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter,generateMipmaps:false,flipY:false};
  try{ reg.acquire({key:'TEXTURE:iso/bad@1',type:'TEXTURE',descriptor:td,factory:()=>aRef}); }catch(e){ borrowedRejected=e.code==='OWNERSHIP_REJECTED'; }
  const initIsoMem={geometries:isoR.info.memory.geometries,textures:isoR.info.memory.textures};
  const runCycle=(tag)=>{
    const g1=reg.acquire({key:`GEOMETRY:iso/g_${tag}@1`,type:'GEOMETRY',descriptor:{variant:'v'},factory:(m)=>{
      const g=m.geometry(); g.setAttribute('position',m.attribute(new Float32Array([0,0,0,1,0,0,0,1,0]),3)); g.setAttribute('uv',m.attribute(new Float32Array([0,0,1,0,0,1]),2)); return g;
    }});
    const g2=reg.acquire({key:`GEOMETRY:iso/g_${tag}@1`,type:'GEOMETRY',descriptor:{variant:'v'},factory:()=>{throw new Error('hit');}});
    if(tag==='init'){ try{ g1.resource.dispose(); }catch(e){ extDisposeRejected=e.code==='EXTERNAL_DISPOSE_REJECTED'; } }
    const t1=reg.acquire({key:`TEXTURE:iso/t_${tag}@1`,type:'TEXTURE',descriptor:td,factory:(m)=>Object.assign(m.texture('DataTexture',new Uint8Array(16*16*4),16,16,THREE.RGBAFormat,THREE.UnsignedByteType),{colorSpace:THREE.NoColorSpace,wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping,magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter,generateMipmaps:false,flipY:false,needsUpdate:true})});
    const m1=reg.acquire({key:`MATERIAL:iso/m1_${tag}@1`,type:'MATERIAL',descriptor:{kind:'MeshBasicMaterial',textures:{map:`TEXTURE:iso/t_${tag}@1`}},deps:{map:t1.handle},factory:(m,d)=>{ const mat=m.material('MeshBasicMaterial',{map:d.map}); mat.addEventListener('dispose',()=>{matDisposeEvents+=1;}); return mat; }});
    const m2=reg.acquire({key:`MATERIAL:iso/m2_${tag}@1`,type:'MATERIAL',descriptor:{kind:'MeshStandardMaterial',textures:{map:`TEXTURE:iso/t_${tag}@1`}},deps:{map:t1.handle},factory:(m,d)=>{ const mat=m.material('MeshStandardMaterial',{map:d.map}); mat.addEventListener('dispose',()=>{matDisposeEvents+=1;}); return mat; }});
    const mesh1=new THREE.Mesh(g1.resource,m1.resource), mesh2=new THREE.Mesh(g2.resource,m2.resource);
    isoScene.add(mesh1,mesh2); isoR.render(isoScene,isoCam);
    const peak={geometries:isoR.info.memory.geometries,textures:isoR.info.memory.textures,programs:isoR.info.programs?isoR.info.programs.length:null};
    isoScene.remove(mesh1,mesh2);
    reg.release(g1.handle); reg.release(g2.handle); reg.release(t1.handle); reg.release(m1.handle); reg.release(m2.handle);
    reg.collect(); isoR.render(isoScene,isoCam);
    return {peak,after:{geometries:isoR.info.memory.geometries,textures:isoR.info.memory.textures,programs:isoR.info.programs?isoR.info.programs.length:null},snap:reg.snapshot()};
  };
  const first=runCycle('init');
  let lastCyc=null; for(let c=0;c<100;c++) lastCyc=runCycle(`c${c}`);
  const shut=reg.shutdown(); isoR.dispose(); isoR.forceContextLoss();
  const post=snapGame(), postGameMem={geometries:r.info.memory.geometries,textures:r.info.memory.textures}, postKeys=Object.keys(localStorage).sort();
  const siteAIntact=(atlas.atlasTexture===aRef && aRef.version===preSiteA.aVer && aRef.source===preSiteA.aSrc && atlas.maskTexture===mRef && mRef.version===preSiteA.mVer && mRef.source===preSiteA.mSrc);
  return {borrowedRejected,extDisposeRejected,initIsoMem,firstPeak:first.peak,firstAfter:first.after,ws11After:lastCyc.after,ws11Snap:lastCyc.snap,
    matDisposeEvents,shutdownOk:shut.accepted,gameMemMatch:JSON.stringify(preGameMem)===JSON.stringify(postGameMem),preGameMem,postGameMem,
    pre,post,keysMatch:JSON.stringify(preKeys)===JSON.stringify(postKeys),siteAIntact,spyAfter:{...window.__we03c1Spy,instanceCount:__VH.we03c1.getInstanceCount()}};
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
    class Srv(ThreadingHTTPServer): request_queue_size = 128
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
            if attempt == 4 or "Page crashed" not in str(exc): raise
            time.sleep(0.5)

def run_side(pw, exe, host, target, save_fixture, script=MEASURE_NORMAL):
    def _run(p):
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(f"{host}/{target}/index.html?world=1", wait_until="domcontentloaded", timeout=240000)
        p.wait_for_function(READY, timeout=240000)
        p.wait_for_function("__VH.WORLD.vehicles.every(v=>v.customApplied || v.hasFerrariMesh)", timeout=240000)
        meta = p.evaluate("() => ({hasWe03:!!__VH.we03,we03Frozen:__VH.we03?Object.isFrozen(__VH.we03):false,we03Funcs:__VH.we03?Object.values(__VH.we03).every(v=>typeof v==='function'):false,hasC1:!!__VH.we03c1,c1Frozen:__VH.we03c1?Object.isFrozen(__VH.we03c1):false,c1Funcs:__VH.we03c1?Object.values(__VH.we03c1).every(v=>typeof v==='function'):false,hasDiag:!!__VH.diag,keys:Object.keys(localStorage).sort(),save:JSON.parse(localStorage.getItem('vh_save')),actual:__VH.SAVE})")
        batch = p.evaluate(script)
        assert not errors, f"{target} pageerrors: {errors}"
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
            return p.evaluate("""() => {
                const {SAVE,STATE,persistSave}=__VH;
                const m=Object.keys(__VH.CAR_MODELS).find(k=>__VH.CAR_MODELS[k].price>0);
                Object.assign(SAVE,{owned:[m],jumps:{3:true},deliveries:7});
                STATE.cash=19327; STATE.upgradeLevel=2; persistSave();
                return JSON.parse(localStorage.getItem('vh_save'));
            }""")
        save_fixture = with_page(pw, exe, None, _make_save)
        b1_m, b1 = run_side(pw, exe, host, "base", save_fixture)
        b2_m, b2 = run_side(pw, exe, host, "base", save_fixture)
        pr_m, pr = run_side(pw, exe, host, "pr", save_fixture)
        _, iso = run_side(pw, exe, host, "pr", save_fixture, MEASURE_ISO)
    assert b1_m["hasWe03"] and pr_m["hasWe03"] and pr_m["we03Frozen"] and pr_m["we03Funcs"], (b1_m, pr_m)
    assert not b1_m["hasC1"] and pr_m["hasC1"] and pr_m["c1Frozen"] and pr_m["c1Funcs"], pr_m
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
    assert pr["spyBefore"] == {"hooked": True, "instances": 0, "calls": 0} and pr["countBefore"] == 0, (pr["spyBefore"], pr["countBefore"])
    assert iso["spyAfter"]["instances"] == 1 and iso["spyAfter"]["instanceCount"] == 1, iso["spyAfter"]
    assert iso["borrowedRejected"] and iso["extDisposeRejected"] and iso["shutdownOk"] and iso["siteAIntact"] and iso["keysMatch"] and iso["gameMemMatch"], iso
    assert iso["firstPeak"]["geometries"] == iso["initIsoMem"]["geometries"] + 1 and iso["firstPeak"]["textures"] == iso["initIsoMem"]["textures"] + 1, iso
    assert iso["firstAfter"]["geometries"] == iso["initIsoMem"]["geometries"] and iso["firstAfter"]["textures"] == iso["initIsoMem"]["textures"], iso
    assert iso["ws11After"]["geometries"] == iso["initIsoMem"]["geometries"] and iso["ws11After"]["textures"] == iso["initIsoMem"]["textures"], iso
    assert iso["matDisposeEvents"] == 202 and iso["ws11Snap"]["geometryRecordCount"] == 0 and iso["ws11Snap"]["textureRecordCount"] == 0 and iso["ws11Snap"]["materialRecordCount"] == 0, iso
    assert all(iso["pre"][f] == iso["post"][f] for f in RENDER_FIELDS + PHYSICS_FIELDS), iso
    print("SPY:", pr["spyBefore"], "->", iso["spyAfter"])
    print("ISO:", {k: iso[k] for k in ("initIsoMem", "firstPeak", "firstAfter", "ws11After", "matDisposeEvents", "preGameMem", "postGameMem", "siteAIntact")})
    print("RESULT: PASS (WE-03C1 BASE/BASE reproducible, PR==BASE +0 settled physics & 120-frame render, isolated real Three.js WS10/WS11 100-cycle cleanup + Site A intact)")

if __name__ == "__main__":
    main()
