#!/usr/bin/env python3
"""WE-03B (T-018B) browser structural & zero-instance spy gate (BASE vs PR)."""
import argparse, functools, hashlib, json, os, shutil, subprocess, threading
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from t042_cars import with_cars

ROOT = Path(__file__).resolve().parents[2]
BASE = "f4e5782251ea7efa672354a136ed0d797087c1db"
PHONE = "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36"
VIEW = dict(width=800, height=450)
READY = "window.__VH && __VH.WORLD.vehicles.length && __VH.renderer"
RENDER_FIELDS = ("meshes", "calls", "triangles", "geometries", "textures", "materials")
PHYSICS_FIELDS = ("bodies", "shapes")

INIT_SCRIPT = """let seed=5019, gameSeed=5019;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
window.gameRandom=()=>((gameSeed=(Math.imul(gameSeed,1664525)+1013904223)>>>0)/4294967296);
const raf=requestAnimationFrame.bind(window);
window.requestAnimationFrame=fn=>fn.name==='animate' ? (window.gameFrame=fn,0) : raf(fn);
window.__we03Spy={hooked:false,instances:0,calls:0};
const origFreeze=Object.freeze;
Object.freeze=function(obj){
  if(obj && typeof obj==='object' && typeof obj.createChunkRegistry==='function' && typeof obj.worldToChunkIndex==='function'){
    window.__we03Spy.hooked=true;
    for(const k of Object.keys(obj)){
      const fn=obj[k];
      if(typeof fn==='function') obj[k]=function(...a){
        window.__we03Spy.calls+=1;
        if(k==='createChunkRegistry') window.__we03Spy.instances+=1;
        return fn.apply(this,a);
      };
    }
  }
  return origFreeze.call(this,obj);
};"""

MEASURE = """async () => {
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
  function probeRender(){
    r.info.reset();
    if(s.usePostFX && composer) composer.render(0); else r.render(scene,camera);
    const inv=inventory();
    return {inv,snap:snapFrom(inv)};
  }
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
  const settledSnap=last.snap;
  const t0=Math.ceil((performance.now()+100)/1000)*1000, rows=[];
  for(let i=0;i<120;i++){
    r.info.autoReset=false; r.info.reset(); gameFrame(t0+40*i);
    rows.push(snapFrom(last.inv));
  }
  const endInv=inventory();
  rows[rows.length-1]=snapFrom(endInv);
  const spyBefore={...window.__we03Spy};
  let standaloneDelta=null, spyAfter=null;
  if(__VH.we03){
    const pre=probeRender().snap, preKeys=Object.keys(localStorage).sort();
    const reg=__VH.we03.createChunkRegistry();
    reg.register({object_id:'t1',prototype_id:'R01',bounds:{minX:-10,minZ:-10,maxX:10,maxZ:10}});
    reg.queryAABB({minX:-20,minZ:-20,maxX:20,maxZ:20});
    const tok=reg.requestVisualLoad('t1').generation_token;
    reg.transitionVisualState('t1','LOADING'); reg.completeVisualEvent('t1','READY',tok); reg.remove('t1');
    const post=probeRender().snap, postKeys=Object.keys(localStorage).sort();
    standaloneDelta={pre,post,keysMatch:JSON.stringify(preKeys)===JSON.stringify(postKeys)};
    spyAfter={...window.__we03Spy};
  }
  return {settled:true,settledSnap,rows,content:last.inv.content,endContent:endInv.content,spyBefore,spyAfter,standaloneDelta};
}"""

@contextmanager
def serve():
    base, candidate = with_cars(subprocess.check_output(["git", "show", BASE + ":index.html"], cwd=ROOT)), (ROOT / "index.html").read_bytes()
    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self):
            parts = urlsplit(self.path).path.split("/", 2)
            if len(parts) == 3 and parts[1] in ("base", "pr") and parts[2] == "index.html":
                data = (base if parts[1] == "base" else candidate).replace(b"Math.random()", b"window.gameRandom()").replace(b"window.__VH = { TREE_COLLIDERS", b"window.__VH = { composer, persistSave, TREE_COLLIDERS")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            if len(parts) == 3 and parts[1] in ("base", "pr"): self.path = "/" + parts[2]
            if parts[1:] == ["base", "models/Soldier.glb"]: self.path = "/models/people/hero.glb"  # T-041: the same player on both sides
            super().do_GET()
        def log_message(self, *_): pass
    with ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=ROOT)) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try: yield f"http://127.0.0.1:{srv.server_port}"
        finally: srv.shutdown()

def new_ctx(browser, save=None):
    ctx = browser.new_context(viewport=VIEW, screen=VIEW, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent=PHONE, service_workers="block")
    ctx.add_init_script("if(!localStorage.getItem('vh_settings'))localStorage.setItem('vh_settings',JSON.stringify({quality:'LOW',qualityDevice:'PHONE',fpsCap:30}));")
    if save is not None: ctx.add_init_script("if(!localStorage.getItem('vh_save'))localStorage.setItem('vh_save'," + json.dumps(json.dumps(save)) + ");")
    ctx.add_init_script(INIT_SCRIPT)
    return ctx

def with_page(pw, exe, save, fn):
    for attempt in range(3):
        try:
            with pw.chromium.launch(executable_path=exe, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]) as browser:
                with new_ctx(browser, save) as ctx:
                    return fn(ctx.new_page())
        except Exception as exc:
            if attempt == 2 or "Page crashed" not in str(exc): raise

def run_side(pw, exe, host, target, save_fixture):
    def _run(p):
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(f"{host}/{target}/index.html?world=1", wait_until="domcontentloaded", timeout=240000)
        p.wait_for_function(READY, timeout=240000)
        p.wait_for_function("__VH.WORLD.vehicles.every(v=>v.customApplied || v.hasFerrariMesh)", timeout=240000)
        meta = p.evaluate("""() => ({hasWe03:!!__VH.we03, frozen:__VH.we03?Object.isFrozen(__VH.we03):false,
            funcsOnly:__VH.we03?Object.values(__VH.we03).every(v=>typeof v==='function'):false,
            hasDiag:!!__VH.diag, keys:Object.keys(localStorage).sort(),
            save:JSON.parse(localStorage.getItem('vh_save')), actual:__VH.SAVE})""")
        batch = p.evaluate(MEASURE)
        assert not errors, f"{target} pageerrors: {errors}"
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
    assert not b1_m["hasWe03"] and pr_m["hasWe03"] and pr_m["frozen"] and pr_m["funcsOnly"], pr_m
    assert not b1_m["hasDiag"] and not pr_m["hasDiag"], (b1_m, pr_m)
    assert b1_m["keys"] == b2_m["keys"] == pr_m["keys"] and b1_m["save"] == pr_m["save"] == pr_m["actual"] == save_fixture
    if not (b1["settled"] and b2["settled"] and pr["settled"]) or b1["content"] != b2["content"] or b1["content"] != pr["content"] or b1["endContent"] != pr["endContent"]:
        print("RESULT: INCONCLUSIVE (scene settlement or inventory mismatch)")
        raise SystemExit(2)
    for f in PHYSICS_FIELDS:
        v1, v2, vp = b1["settledSnap"][f], b2["settledSnap"][f], pr["settledSnap"][f]
        if v1 != v2:
            print(f"RESULT: INCONCLUSIVE (BASE/BASE repeat disagree on settled {f}: {v1} vs {v2})")
            raise SystemExit(2)
        assert v1 == vp, f"Physics regression on settled {f}: BASE={v1} PR={vp}"
    for f in RENDER_FIELDS:
        r1, r2, rp = [x[f] for x in b1["rows"]], [x[f] for x in b2["rows"]], [x[f] for x in pr["rows"]]
        if r1 != r2:
            print(f"RESULT: INCONCLUSIVE (BASE/BASE repeat disagree on {f})")
            raise SystemExit(2)
        assert r1 == rp, f"Structural regression on {f}: BASE={r1[-1]} PR={rp[-1]}"
    assert pr["spyBefore"] == {"hooked": True, "instances": 0, "calls": 0}, pr["spyBefore"]
    assert pr["spyAfter"]["instances"] == 1 and pr["spyAfter"]["calls"] > 0, pr["spyAfter"]
    assert pr["standaloneDelta"]["keysMatch"] and pr["standaloneDelta"]["pre"] == pr["standaloneDelta"]["post"]
    print("SPY:", pr["spyBefore"], "->", pr["spyAfter"])
    print("RESULT: PASS (WE-03B BASE/BASE reproducible, PR==BASE +0 on settled bodies/shapes & 120-frame render/save metrics, zero instances/calls in normal play)")

if __name__ == "__main__":
    main()
