#!/usr/bin/env python3
"""WE-03C2b (T-018C2b) browser gate: BASE/PR normal parity, PHONE_LOW direct & PHONE_MED PostFX, 6 scenarios, 20 cycles, 3 teardowns, 57/120 LOD2, exception/nested/preset/save isolation."""
import argparse, functools, hashlib, json, os, shutil, subprocess, threading, time
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from t042_cars import with_cars

ROOT = Path(__file__).resolve().parents[2]
BASE = "0510ef1f68b31ab2af8897010771adbf122a9174"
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
window.__c2bSpy={hooked:false,startCalls:0};
const origFreeze=Object.freeze;
Object.freeze=function(obj){
  if(obj && typeof obj==='object' && typeof obj.createReplayDriver==='function' && typeof obj.listScenarios==='function'){
    window.__c2bSpy.hooked=true;
    const origStart=obj.start;
    if(typeof origStart==='function') obj.start=function(...a){ window.__c2bSpy.startCalls+=1; return origStart.apply(this,a); };
  }
  return origFreeze.call(this,obj);
};"""

MEASURE_NORMAL = """async () => {
  const {renderer:r,STATE:s,physicsWorld:w,scene,camera,composer}=__VH;
  const origR=r.render, origD=Object.getOwnPropertyDescriptor(r,'render');
  __VH.teleportTo(-60,0,0); s.timeOfDay=12; r.info.autoReset=false;
  function inv(){
    const items=[], mats=new Set(), tex=new Set(), geoms=new Set();
    scene.traverse(o=>{ if(!o.isMesh) return; const g=o.geometry, ms=[].concat(o.material); if(g) geoms.add(g);
      items.push(JSON.stringify([o.name,o.type,g?.type,g?.attributes?.position?.count,g?.index?.count,o.count,ms.map(m=>[m.type,m.name])]));
      for(const m of ms){ mats.add(m); for(const v of Object.values(m)) if(v?.isTexture) tex.add(v); } });
    return {meshes:items.length,materials:mats.size,textures:tex.size,geometries:geoms.size,content:JSON.stringify(items.sort())};
  }
  const snap=(iv)=>({meshes:iv.meshes,materials:iv.materials,textures:iv.textures,geometries:iv.geometries,calls:r.info.render.calls,triangles:r.info.render.triangles,bodies:w.bodies.length,shapes:w.bodies.reduce((a,b)=>a+b.shapes.length,0)});
  let prev=null, streak=0, last=null, deadline=performance.now()+120000;
  while(performance.now()<deadline){
    r.info.reset(); if(s.usePostFX&&composer) composer.render(0); else r.render(scene,camera);
    const iv=inv(); last={inv:iv,snap:snap(iv)};
    const key=JSON.stringify(last.snap)+iv.content; streak=key===prev?streak+1:1; if(streak>=5) break; prev=key;
    await new Promise(res=>setTimeout(res,500));
  }
  if(streak<5) return {settled:false};
  const settledSnap=last.snap, t0=Math.ceil((performance.now()+100)/1000)*1000, rows=[];
  for(let i=0;i<120;i++){ r.info.autoReset=false; r.info.reset(); gameFrame(t0+40*i); rows.push(snap(last.inv)); }
  const endInv=inv(); rows[rows.length-1]=snap(endInv);
  const dAfter=Object.getOwnPropertyDescriptor(r,'render');
  return {settled:true,settledSnap,rows,content:last.inv.content,endContent:endInv.content,spy:{...window.__c2bSpy},
    c2bSnap:__VH.we03c2b?__VH.we03c2b.snapshot():null,
    renderSame:r.render===origR && !!origD && !!dAfter && dAfter.value===origD.value && dAfter.writable===origD.writable && dAfter.enumerable===origD.enumerable && dAfter.configurable===origD.configurable};
}"""

MEASURE_DIRECT = """async () => {
  const {renderer:r,STATE:s,scene,camera,THREE,we03c2:c2,we03c2b:c2b}=__VH;
  const origR=r.render, origD=Object.getOwnPropertyDescriptor(r,'render');
  const descOk=()=>{ const d=Object.getOwnPropertyDescriptor(r,'render'); return r.render===origR && !!d && d.value===origD.value && d.writable===origD.writable && d.enumerable===origD.enumerable && d.configurable===origD.configurable; };
  const camSnap=(c)=>JSON.stringify([c.position.x,c.position.y,c.position.z,c.quaternion.x,c.quaternion.y,c.quaternion.z,c.quaternion.w,...c.matrix.elements,...c.matrixWorld.elements,...c.matrixWorldInverse.elements,c.matrixWorldNeedsUpdate,c.fov,c.near,c.far]);
  const waitC2=async(want)=>{ const end=performance.now()+60000; while(performance.now()<end){ if(c2.snapshot().state===want) return true; await new Promise(res=>requestAnimationFrame(res)); } return c2.snapshot().state===want; };
  const waitBoot=await waitC2('READY');
  const pSnap=()=>{ const p=__VH.PLAYER, b=p.body, vb=__VH.WORLD.vehicles[0]?.chassisBody; return JSON.stringify([p.mode,b?.position?.x,b?.position?.y,b?.position?.z,b?.velocity?.x,b?.velocity?.y,b?.velocity?.z,vb?.position?.x,vb?.position?.y,vb?.position?.z,vb?.velocity?.x,vb?.velocity?.y,vb?.velocity?.z]); };
  const normSave=(s)=>{ const norm=(v)=>Array.isArray(v)?v.map(norm):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,norm(v[k])])):v; return JSON.stringify(norm(JSON.parse(s))); };
  const pBefore=pSnap(), saveBefore=normSave(localStorage.getItem('vh_save')), keysBefore=Object.keys(localStorage).sort();
  const baseRender=()=>{ const c0=camSnap(camera); r.render(scene,camera); return camSnap(camera)===c0; };
  baseRender();
  const scenOk=[];
  for(const sc of c2b.listScenarios()){
    const st=c2b.start(sc.name,'accelerated'); c2b.setTime(sc.sim_seconds*0.5);
    const c0=camSnap(camera); let seenPos=null; const prevOBR=scene.onBeforeRender;
    scene.onBeforeRender=(_r,_s,cam)=>{ if(cam===camera && !seenPos) seenPos=[cam.position.x,cam.position.y,cam.position.z]; };
    r.render(scene,camera); scene.onBeforeRender=prevOBR;
    const pose=c2b.samplePose(sc.name,sc.sim_seconds*0.5), sn=c2b.snapshot(), stopR=c2b.stop();
    scenOk.push({name:sc.name,ok:st.accepted && !!seenPos && Math.abs(seenPos[0]-pose.x)<=1e-5 && Math.abs(seenPos[2]-pose.z)<=1e-5 && camSnap(camera)===c0 && sn.mainRenderCalls===1 && sn.totalRenderCalls>=1 && stopR.accepted && descOk()});
  }
  const memPre20={g:r.info.memory.geometries,t:r.info.memory.textures};
  let cycles20Ok=true;
  for(let i=0;i<20;i++){
    if(!c2b.start('S1_B1_border_sweep','accelerated').accepted){ cycles20Ok=false; break; }
    c2b.setTime(i*2); if((i%4===0 || i===19) && !baseRender()) cycles20Ok=false;
    if(!c2b.stop().accepted || !descOk()) cycles20Ok=false;
  }
  const memPost20={g:r.info.memory.geometries,t:r.info.memory.textures};
  let tdCyclesOk=true;
  for(let i=0;i<3;i++){
    c2b.start('S2_B2_reversal','accelerated'); r.render(scene,camera); c2.teardown('TD_'+i); r.render(scene,camera);
    const sn=c2b.snapshot(); if(sn.state!=='FAILED' || sn.interruptionReason!=='FIXTURE_GONE' || !descOk()) tdCyclesOk=false;
    c2.activate({count:40,lod:2}); if(!(await waitC2('READY'))) tdCyclesOk=false;
  }
  const sizeOk={};
  for(const [cnt,scName] of [[57,'S1_B1_border_sweep'],[120,'S6_high_speed_pass']]){
    c2.teardown('SW_'+cnt); c2.activate({count:cnt,lod:2}); const rdy=await waitC2('READY');
    const a=c2b.start(scName,'accelerated'); c2b.setTime(15); const rest=baseRender(), sn=c2b.snapshot(); c2b.stop();
    sizeOk[cnt]=rdy && a.accepted && rest && sn.fixtureCount===cnt && sn.mainRenderCalls===1 && descOk();
  }
  c2b.start('S3_B3_diagonal','accelerated'); c2b.setTime(40);
  const c0=camSnap(camera), auxCam=new THREE.PerspectiveCamera(50,1,0.5,100); auxCam.position.set(5,6,7); auxCam.updateMatrixWorld(true);
  const aux0=camSnap(auxCam); let nestedRan=false;
  scene.onBeforeRender=(_r,_s,cam)=>{ if(cam===camera && !nestedRan){ nestedRan=true; r.render(scene,auxCam); r.render(scene,camera); } };
  r.render(scene,camera); scene.onBeforeRender=()=>{};
  const nestedOk=nestedRan && camSnap(camera)===c0 && camSnap(auxCam)===aux0;
  let excCaught=false;
  scene.onBeforeRender=(_r,_s,cam)=>{ if(cam===camera) throw new Error('BOOM_RENDER'); };
  try{ r.render(scene,camera); }catch(e){ excCaught=String(e).includes('BOOM_RENDER'); }
  scene.onBeforeRender=()=>{};
  const excOk=excCaught && camSnap(camera)===c0;
  s.quality='HIGH'; const autoOff=await waitC2('OFF'); r.render(scene,camera);
  const presetSn=c2b.snapshot(), presetOk=autoOff && presetSn.state==='FAILED' && presetSn.interruptionReason==='FIXTURE_GONE' && descOk();
  const checkSave=()=>normSave(localStorage.getItem('vh_save'))===saveBefore && JSON.stringify(Object.keys(localStorage).sort())===JSON.stringify(keysBefore);
  const saveSame=checkSave(), rawAfter=localStorage.getItem('vh_save'), mut=JSON.parse(rawAfter);
  mut.cash=(mut.cash||0)+1; localStorage.setItem('vh_save',JSON.stringify(mut));
  const saveMutDetected=!checkSave(); localStorage.setItem('vh_save',rawAfter);
  return {waitBoot,usePostFX:!!s.usePostFX,scenOk,cycles20Ok,memSame:JSON.stringify(memPre20)===JSON.stringify(memPost20),
    tdCyclesOk,sizeOk,nestedOk,excOk,presetOk,playerSame:pSnap()===pBefore,saveSame,saveMutDetected,descFinal:descOk()};
}"""
MEASURE_POSTFX = """async () => {
  const {renderer:r,STATE:s,camera,composer,we03c2:c2,we03c2b:c2b}=__VH;
  const origR=r.render, origD=Object.getOwnPropertyDescriptor(r,'render'), end=performance.now()+60000;
  while(performance.now()<end && c2.snapshot().state!=='READY') await new Promise(res=>requestAnimationFrame(res));
  const c0=JSON.stringify([camera.position.x,camera.position.y,camera.position.z,...camera.matrixWorldInverse.elements]);
  const a=c2b.start('S1_B1_border_sweep','accelerated'); c2b.setTime(20);
  if(composer) composer.render(0); else gameFrame(performance.now()+40);
  const sn=c2b.snapshot(), camRestored=JSON.stringify([camera.position.x,camera.position.y,camera.position.z,...camera.matrixWorldInverse.elements])===c0;
  c2b.stop(); const d=Object.getOwnPropertyDescriptor(r,'render');
  return {ready:c2.snapshot().state==='READY',usePostFX:!!s.usePostFX,accepted:a.accepted,main:sn.mainRenderCalls,total:sn.totalRenderCalls,
    camRestored,descOk:r.render===origR && !!d && d.value===origD.value && d.writable===origD.writable && d.enumerable===origD.enumerable && d.configurable===origD.configurable};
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
    class Srv(ThreadingHTTPServer): request_queue_size = 128; daemon_threads = True
    with Srv(("127.0.0.1", 0), functools.partial(Handler, directory=ROOT)) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try: yield f"http://127.0.0.1:{srv.server_port}"
        finally: srv.shutdown()
def with_page(pw, exe, save, quality, fn):
    for attempt in range(5):
        try:
            with pw.chromium.launch(executable_path=exe, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]) as browser:
                with browser.new_context(viewport=VIEW, screen=VIEW, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent=PHONE, service_workers="block") as ctx:
                    ctx.add_init_script(f"if(!localStorage.getItem('vh_settings'))localStorage.setItem('vh_settings',JSON.stringify({{quality:'{quality}',qualityDevice:'PHONE',fpsCap:30}}));")
                    if save is not None: ctx.add_init_script("if(!localStorage.getItem('vh_save'))localStorage.setItem('vh_save'," + json.dumps(json.dumps(save)) + ");")
                    ctx.add_init_script(INIT_SCRIPT)
                    return fn(ctx.new_page())
        except Exception as exc:
            if attempt == 4 or ("Page crashed" not in str(exc) and "network error" not in str(exc)): raise
            time.sleep(0.5)
def run_side(pw, exe, host, target, save, query="", quality="LOW", script=MEASURE_NORMAL):
    def _run(p):
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(f"{host}/{target}/index.html?world=1" + query.replace("?", "&", 1), wait_until="domcontentloaded", timeout=240000)
        p.wait_for_function(READY, timeout=240000)
        if script is MEASURE_NORMAL: p.wait_for_function("__VH.WORLD.vehicles.every(v=>v.customApplied || v.hasFerrariMesh)", timeout=240000)
        meta = p.evaluate("() => ({hasC2:!!__VH.we03c2,hasC2b:!!__VH.we03c2b,c2bFrozen:__VH.we03c2b?Object.isFrozen(__VH.we03c2b):false,c2bFuncs:__VH.we03c2b?Object.values(__VH.we03c2b).every(v=>typeof v==='function'):false,hasDiag:!!__VH.diag,keys:Object.keys(localStorage).sort(),save:JSON.parse(localStorage.getItem('vh_save'))})")
        out = p.evaluate(script)
        assert not errors, f"{target}{query} pageerrors: {errors}"
        if script is MEASURE_NORMAL:
            for k in ("content", "endContent"):
                if out.get(k) is not None: out[k] = hashlib.sha256(out[k].encode()).hexdigest()
            print(f"[{target}] settled={out['settled']} content={str(out['content'])[:12]} settledPhys={out['settledSnap']['bodies']}/{out['settledSnap']['shapes']} last={out['rows'][-1]}", flush=True)
        else:
            print(f"[{target}{query}/{quality}] done", flush=True)
        return meta, out
    return with_page(pw, exe, save, quality, _run)
def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--chromium", default=os.getenv("CHROME_BIN"))
    args = ap.parse_args()
    with serve() as host, sync_playwright() as pw:
        exe = args.chromium or (pw.chromium.executable_path if Path(pw.chromium.executable_path).is_file() else None) or shutil.which("google-chrome") or shutil.which("chromium")
        save_fx = with_page(pw, exe, None, "LOW", lambda p: (p.goto(f"{host}/base/index.html?world=1", wait_until="domcontentloaded", timeout=240000), p.wait_for_function(READY, timeout=240000), p.evaluate("() => { const {SAVE,STATE,persistSave}=__VH; const m=Object.keys(__VH.CAR_MODELS).find(k=>__VH.CAR_MODELS[k].price>0); Object.assign(SAVE,{owned:[m],jumps:{3:true},deliveries:7}); STATE.cash=19327; STATE.upgradeLevel=2; persistSave(); return JSON.parse(localStorage.getItem('vh_save')); }"))[2])
        b1_m, b1 = run_side(pw, exe, host, "base", save_fx)
        b2_m, b2 = run_side(pw, exe, host, "base", save_fx)
        pr_m, pr = run_side(pw, exe, host, "pr", save_fx)
        _, dm = run_side(pw, exe, host, "pr", save_fx, "?we03test=40&we03lod=2", "LOW", MEASURE_DIRECT)
        _, pm = run_side(pw, exe, host, "pr", save_fx, "?we03test=40&we03lod=2", "MED", MEASURE_POSTFX)
        _, bad = run_side(pw, exe, host, "pr", save_fx, "?we03replay=S1_B1_border_sweep", "LOW", "() => ({snap:__VH.we03c2b.snapshot(),save:JSON.parse(localStorage.getItem('vh_save'))})")
    assert not b1_m["hasC2b"] and pr_m["hasC2b"] and pr_m["c2bFrozen"] and pr_m["c2bFuncs"] and not pr_m["hasDiag"], pr_m
    assert b1_m["keys"] == b2_m["keys"] == pr_m["keys"] and b1_m["save"] == pr_m["save"] == save_fx
    if not (b1["settled"] and b2["settled"] and pr["settled"]) or b1["content"] != b2["content"] or b1["content"] != pr["content"] or b1["endContent"] != pr["endContent"]:
        print("RESULT: INCONCLUSIVE (scene settlement or inventory mismatch)"); raise SystemExit(2)
    for f in PHYSICS_FIELDS:
        v1, v2, vp = b1["settledSnap"][f], b2["settledSnap"][f], pr["settledSnap"][f]
        if v1 != v2: print(f"RESULT: INCONCLUSIVE (BASE/BASE settled {f}: {v1} vs {v2})"); raise SystemExit(2)
        assert v1 == vp, f"Physics regression {f}: BASE={v1} PR={vp}"
    for f in RENDER_FIELDS:
        r1, r2, rp = [x[f] for x in b1["rows"]], [x[f] for x in b2["rows"]], [x[f] for x in pr["rows"]]
        if r1 != r2: print(f"RESULT: INCONCLUSIVE (BASE/BASE render {f})"); raise SystemExit(2)
        assert r1 == rp, f"Render regression {f}: BASE={r1[-1]} PR={rp[-1]}"
    assert pr["renderSame"] and pr["spy"] == {"hooked": True, "startCalls": 0} and pr["c2bSnap"]["state"] == "OFF" and not pr["c2bSnap"]["wrapperInstalled"], pr
    assert dm["waitBoot"] and not dm["usePostFX"] and all(x["ok"] for x in dm["scenOk"]) and len(dm["scenOk"]) == 6, dm
    assert dm["cycles20Ok"] and dm["memSame"] and dm["tdCyclesOk"] and dm["sizeOk"] == {"57": True, "120": True}, dm
    assert dm["nestedOk"] and dm["excOk"] and dm["presetOk"] and dm["playerSame"] and dm["saveSame"] and dm["saveMutDetected"] and dm["descFinal"], dm
    assert pm["ready"] and pm["usePostFX"] and pm["accepted"] and pm["main"] == 1 and pm["total"] > pm["main"] and pm["camRestored"] and pm["descOk"], pm
    assert bad["snap"]["state"] == "FAILED" and bad["snap"]["lastError"] == "REPLAY_REQUIRES_WE03TEST" and not bad["snap"]["wrapperInstalled"] and bad["save"] == save_fx, bad
    print("DIRECT:", {k: dm[k] for k in ("usePostFX", "cycles20Ok", "memSame", "tdCyclesOk", "sizeOk", "nestedOk", "excOk", "presetOk", "playerSame", "saveSame", "saveMutDetected", "descFinal")})
    print("POSTFX:", pm)
    print("RESULT: PASS (WE-03C2b BASE/BASE reproducible, normal +0 physics/render & renderer identity, PHONE_LOW direct + PHONE_MED PostFX, 6 scenarios, 20 cycles, 3 teardowns, 57/120 LOD2, nested/exc/preset/save+NC isolated)")
if __name__ == "__main__":
    main()
