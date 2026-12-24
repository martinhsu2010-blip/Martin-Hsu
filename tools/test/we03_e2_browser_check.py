#!/usr/bin/env python3
"""WE-03E2 (T-018E2) browser integration gate (spec §31, C-E2-11/14, V6, class A).
Verifies normal-mode isolation + vh_save preservation, invalid/duplicate we03destination leaving valid E1 intact,
unsupported preset fail-closed, all 4 supported presets activation & teardown with single E1 epoch,
40/57 fixture destination preparation (real Three.js attached meshes, real cannon-es physicsWorld membership,
real approved car body 1x0.75x2.25 m, #travel-fade presentation adapter bound from test script & restored,
successful FAST_TRAVEL and RESPAWN with distinct recovery reset, supersession, mission-restriction change during prep,
injected visual timeout and collision timeout via controlled injected clock V6, repeated-request cleanup),
and 60/120 stress reporting. Does not depend on C2b live replay (C-E2-14). Headless SwiftShader evidence only."""
import argparse, functools, json, os, shutil, threading, time
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
READY = "window.__VH && __VH.WORLD.vehicles.length && __VH.renderer && __VH.WORLD.showcaseSiteA && __VH.WORLD.showcaseSiteA.atlas"
PHONE_UA = "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36"
DEVICES = {
    "PHONE": dict(viewport=dict(width=800, height=450), screen=dict(width=800, height=450), is_mobile=True, has_touch=True, user_agent=PHONE_UA),
    "TABLET": dict(viewport=dict(width=1024, height=680), screen=dict(width=1024, height=680), is_mobile=True, has_touch=True, user_agent="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Safari/537.36"),
    "DESKTOP": dict(viewport=dict(width=800, height=450), screen=dict(width=800, height=450), is_mobile=False, has_touch=False),
}
GPU_SPOOF = """for (const api of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!api) continue; const get = api.prototype.getParameter;
  api.prototype.getParameter = function (p) { return p === 37446 ? 'Test RTX discrete GPU' : get.call(this, p); }; }"""
FREEZE = """window.__rafCount = 0; window.__raf0 = requestAnimationFrame.bind(window); window.__gamePaused = true;
window.__resumeGame = () => { if (window.__gamePaused && window.gameFrame) { window.__gamePaused = false; window.__raf0(window.gameFrame); } };
window.__pauseGame = () => { window.__gamePaused = true; };
window.requestAnimationFrame = (fn) => { window.__rafCount++; if (fn.name === 'animate') { window.gameFrame = fn; if (window.__gamePaused) return 0; } return window.__raf0(fn); };"""
SAVE_FIXTURE = json.dumps({"owned": ["porsche911"], "jumps": {"3": True}, "deliveries": 7, "cash": 19327, "upgrade": 2}, separators=(",", ":"))

STATIC_SNAP = """async () => {
  const vh=__VH, w=vh.physicsWorld, frames=async(n)=>{ for(let i=0;i<n;i++) await new Promise(r=>requestAnimationFrame(r)); };
  const n0=w.bodies.length, keys0=Object.keys(localStorage).sort(), save0=localStorage.getItem('vh_save');
  await frames(20);
  const s2=vh.we03e2.snapshot(), s1=vh.we03e1.snapshot();
  const td=s1.state==='RUNNING' ? vh.we03e1.teardown('INVALID_E2_CLEANUP') : null;
  if (td) { const end=performance.now()+30000; while(vh.we03e1.snapshot().state!=='OFF' && performance.now()<end) { w.step(1/60); await frames(1); } }
  return {e2State:s2.state, e2Mode:s2.mode, e2Err:s2.lastError, e2Attached:s2.attached, frozen:Object.isFrozen(vh.we03e2), inspectNull:vh.we03e2.inspect()===null,
    e1State:s1.state, e1Err:s1.lastError, e1After:vh.we03e1.snapshot().state, dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length,
    bodiesSame:w.bodies.length===n0, groups:vh.scene.getObjectByName('we03_c2_fixture')!==undefined,
    saveSame:JSON.stringify(JSON.parse(localStorage.getItem('vh_save')))===JSON.stringify(JSON.parse(save0)),
    keysSame:JSON.stringify(Object.keys(localStorage).sort())===JSON.stringify(keys0)};
}"""

PRESET_SMOKE = """async () => {
  const vh=__VH, e1=vh.we03e1, e2=vh.we03e2, w=vh.physicsWorld, frame=()=>new Promise(r=>requestAnimationFrame(r));
  const wait=async(p,ms,step=false)=>{ const t=performance.now()+ms; while(performance.now()<t){ if(p()) return true; if(step) w.step(1/60); await frame(); } return p(); };
  const ready=await wait(()=>e1.snapshot().c3 && e1.snapshot().c3.state==='READY', 120000);
  window.__resumeGame(); await frame();
  const s0=e1.snapshot(), r0=window.__rafCount; await wait(()=>e1.snapshot().stats.frames>=s0.stats.frames+4, 60000);
  const s1=e1.snapshot(), r1=window.__rafCount, es=e2.snapshot();
  window.__pauseGame();
  const td=e2.teardown('PRESET_SMOKE'), off=await wait(()=>e1.snapshot().state==='OFF' && e2.snapshot().state==='OFF', 60000, true), f2=e2.snapshot();
  return {ready, preset:es.preset, e2State:es.state, attached:es.attached, visR:es.visualRadiusM,
    frames:s1.stats.frames-s0.stats.frames, dTicks:s1.stats.dTicks-s0.stats.dTicks, c3Ticks:s1.stats.c3Ticks-s0.stats.c3Ticks,
    rafCalls:r1-r0, td:td.state, off, after:{e2:f2.state, e1:e1.snapshot().state, dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length, groups:vh.scene.getObjectByName('we03_c2_fixture')!==undefined}};
}"""

INTEGRATION = """async (mode) => {
  const vh=__VH, e1=vh.we03e1, e2=vh.we03e2, w=vh.physicsWorld, C=vh.CANNON, frame=()=>new Promise(r=>requestAnimationFrame(r));
  const wait=async(p,ms,step=false)=>{ const t=performance.now()+ms; while(performance.now()<t){ if(p()) return true; if(step) w.step(1/60); await frame(); } return p(); };
  const save0=localStorage.getItem('vh_save'), M={inStep:false, mid:0, steps:0};
  const st0=w.step, ad0=w.addBody, rm0=w.removeBody;
  w.step=function(){ M.inStep=true; M.steps++; try{ return st0.apply(this,arguments); } finally{ M.inStep=false; } };
  w.addBody=function(b){ if(b.collisionFilterGroup===65 && M.inStep) M.mid++; return ad0.call(this,b); };
  w.removeBody=function(b){ if(b.collisionFilterGroup===65 && M.inStep) M.mid++; return rm0.call(this,b); };
  const c3Ready=await wait(()=>e1.snapshot().c3 && e1.snapshot().c3.state==='READY', 120000);
  window.__resumeGame();
  const ready=c3Ready && await wait(()=>M.steps>2, 60000);
  const e1a=e1.snapshot(), r0=window.__rafCount; await wait(()=>e1.snapshot().stats.frames>=e1a.stats.frames+4, 60000);
  const e1b=e1.snapshot(), r1=window.__rafCount, es0=e2.snapshot();
  const epoch={e2State:es0.state, attached:es0.attached, visR:es0.visualRadiusM, frames:e1b.stats.frames-e1a.stats.frames, dTicks:e1b.stats.dTicks-e1a.stats.dTicks, c3Ticks:e1b.stats.c3Ticks-e1a.stats.c3Ticks, rafCalls:r1-r0};
  window.__pauseGame();
  const fadeEl=document.getElementById('travel-fade');
  const pres={begins:0, restores:0, begin(){ this.begins++; if(fadeEl) fadeEl.style.opacity='1'; }, restore(){ this.restores++; if(fadeEl) fadeEl.style.opacity='0'; }};
  const gy=(x,z)=>vh.__th(x,z);
  const actor=e2.createTestActor(C, {x:-454, y:gy(-454,-806)+1.35, z:-806, heading:0.25, linearFactor:[1,0,1], fixedRotation:true, recoveryPending:true, overturned:true});
  ad0.call(w, actor.body); e2.setActor(actor);
  await wait(()=>e1.snapshot().d.missingRequiredCount===0, 30000, true);
  const fd=(b,x,z)=>Math.hypot(Math.max(b[0]-x,0,x-b[2]), Math.max(b[1]-z,0,z-b[3]));
  const verifyDest=(destId)=>{
    const d=e2.getConstants().DESTINATIONS[destId], objs=vh.we03c2.getCanonicalObjects(e1.snapshot().fixtureCount), visR=e2.snapshot().visualRadiusM;
    const c3i=e1.inspect().c3.inspect(), di=e1.inspect().d.inspect(), byId=new Map(di.byId), owned=new Set(di.owned);
    const meshes=new Set(c3i.group.children.filter(ch=>ch && ch.parent===c3i.group && ch.geometry && ch.material).map(ch=>ch.name));
    let vReq=0, vOk=0, cReq=0, cOk=0;
    for (const o of objs) {
      const dist=fd(o.b, d.x, d.z);
      if (dist<=visR) { vReq++; const r=c3i.chunkReg.getObject(o.id); if (r && r.visual_state==='ACTIVE' && meshes.has('we03_c3_'+o.id)) vOk++; }
      if (dist<=140) { cReq++; const b=byId.get(o.id); if (b && owned.has(b) && b.world===w && w.bodies[b.index]===b) cOk++; }
    }
    return {vReq, vOk, cReq, cOk};
  };
  let clk=10000; const clock=()=>(clk+=16);
  const runReq=async(opts)=>{ const r=e2.request({clock, presentation:pres, ...opts}); const done=await wait(()=>e2.snapshot().state!=='PREPARING' && e2.snapshot().state!=='READY', 90000, true); return {req:r, snap:e2.snapshot(), done, fade:fadeEl?fadeEl.style.opacity:'none'}; };
  const out={ready, preset:e2.snapshot().preset, fixture:e2.snapshot().fixtureCount, epoch};
  out.ft=await runReq({type:'FAST_TRAVEL', destination:'E2_P1'});
  if (window.gameFrame) window.gameFrame(performance.now());
  out.ftVerify=verifyDest('E2_P1');
  out.ftActor={x:actor.body.position.x, y:actor.body.position.y, z:actor.body.position.z, gy:gy(108,1013), v:actor.body.velocity.length(), rec:actor.state.recoveryPending, ov:actor.state.overturned};
  for(let i=0;i<15;i++) { w.step(1/60); await frame(); }
  out.handover=verifyDest('E2_P1');
  if (mode==='FULL') {
    out.rs=await runReq({type:'RESPAWN', destination:'E2_N1'});
    if (window.gameFrame) window.gameFrame(performance.now());
    out.rsVerify=verifyDest('E2_N1');
    out.rsActor={x:actor.body.position.x, z:actor.body.position.z, rec:actor.state.recoveryPending, ov:actor.state.overturned};
    const rA=e2.request({type:'FAST_TRAVEL', destination:'E2_P2', clock, presentation:pres});
    const rB=e2.request({type:'RESPAWN', destination:'E2_N2', clock, presentation:pres});
    await wait(()=>e2.snapshot().state!=='PREPARING' && e2.snapshot().state!=='READY', 90000, true);
    out.supersede={a:rA.accepted, b:rB.accepted, sup:e2.snapshot().counts.supersessions, state:e2.snapshot().state, dest:e2.snapshot().destinationId, x:actor.body.position.x, z:actor.body.position.z, fade:fadeEl?fadeEl.style.opacity:'none'};
    let blockCommit=false;
    const rM=e2.request({type:'FAST_TRAVEL', destination:'E2_P1', clock, presentation:pres, missionPolicy:{evaluate:(ctx)=>ctx.phase==='COMMIT' && blockCommit ? {allowed:false, reason:'DELIVERY_ACTIVE'} : {allowed:true}}});
    blockCommit=true;
    await wait(()=>e2.snapshot().state!=='PREPARING' && e2.snapshot().state!=='READY', 90000, true);
    out.missionChange={accepted:rM.accepted, state:e2.snapshot().state, reason:e2.snapshot().terminalReason, x:actor.body.position.x, fade:fadeEl?fadeEl.style.opacity:'none'};
    await wait(()=>{ const v=verifyDest('E2_P1'); return v.vOk===0 && v.cOk===0; }, 20000, true);
    let vClk=50000; const vClock=()=>vClk;
    actor.state.recoveryPending=true; actor.state.overturned=true;
    const rVT=e2.request({type:'FAST_TRAVEL', destination:'E2_P1', clock:vClock, presentation:pres});
    w.step(1/60); await frame();
    const vtMid=e2.snapshot(); vClk=rVT.deadline; w.step(1/60); await frame(); w.step(1/60); await frame();
    out.visTimeout={accepted:rVT.accepted, midVis:vtMid.visual, state:e2.snapshot().state, commits:e2.snapshot().counts.commits, x:actor.body.position.x, rec:actor.state.recoveryPending, fade:fadeEl?fadeEl.style.opacity:'none'};
    await wait(()=>verifyDest('E2_P2').cOk===0, 20000, true);
    let cClk=80000; const cClock=()=>cClk;
    const rCT=e2.request({type:'RESPAWN', destination:'E2_P2', clock:cClock, presentation:pres});
    w.step(1/60); await frame();
    const ctMid=e2.snapshot(); cClk=rCT.deadline; w.step(1/60); await frame(); w.step(1/60); await frame();
    out.colTimeout={accepted:rCT.accepted, midCol:ctMid.collision, state:e2.snapshot().state, commits:e2.snapshot().counts.commits, x:actor.body.position.x, rec:actor.state.recoveryPending, fade:fadeEl?fadeEl.style.opacity:'none'};
    const rep=[];
    for (const [tp, dn] of [['FAST_TRAVEL','E2_P1'],['RESPAWN','E2_N1'],['FAST_TRAVEL','E2_P2'],['RESPAWN','E2_N2']]) {
      const rr=await runReq({type:tp, destination:dn}); rep.push({dn, state:rr.snap.state, fade:rr.fade});
    }
    out.repeated={rep, begins:pres.begins, restores:pres.restores, bodies:w.bodies.length, meshes:e1.snapshot().c3.attachedMeshCount};
  }
  out.stress={maxOwned:e1.snapshot().d.stats.maxOwnedBodies, softExceeded:e1.snapshot().d.softBudget.exceeded};
  rm0.call(w, actor.body);
  const td=e2.teardown('INTEGRATION'), off=await wait(()=>e1.snapshot().state==='OFF' && e2.snapshot().state==='OFF', 60000, true);
  w.step=st0; w.addBody=ad0; w.removeBody=rm0;
  out.M=M; out.td=td.state; out.off=off;
  out.after={e2:e2.snapshot().state, e1:e1.snapshot().state, dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length, groups:vh.scene.getObjectByName('we03_c2_fixture')!==undefined,
    saveSame:JSON.stringify(JSON.parse(localStorage.getItem('vh_save')))===JSON.stringify(JSON.parse(save0))};
  return out;
}"""

@contextmanager
def serve():
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *_): pass
    class Srv(ThreadingHTTPServer): request_queue_size = 128; daemon_threads = True
    with Srv(("127.0.0.1", 0), functools.partial(Handler, directory=ROOT)) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try: yield f"http://127.0.0.1:{srv.server_port}"
        finally: srv.shutdown()

def run(pw, exe, host, preset, query, script, arg=None):
    device, quality = preset.split("_")
    for attempt in range(5):
        try:
            with pw.chromium.launch(executable_path=exe, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]) as browser:
                with browser.new_context(device_scale_factor=1, service_workers="block", **DEVICES[device]) as ctx:
                    ctx.add_init_script(f"localStorage.setItem('vh_settings',JSON.stringify({{quality:'{quality}',qualityDevice:'{device}',fpsCap:30}}));localStorage.setItem('vh_save',{json.dumps(SAVE_FIXTURE)});" + (GPU_SPOOF if device == "DESKTOP" else "") + FREEZE)
                    p, errors = ctx.new_page(), []
                    p.on("pageerror", lambda e: errors.append(str(e)))
                    p.goto(f"{host}/index.html?world=1" + query.replace("?", "&", 1), wait_until="domcontentloaded", timeout=60000)
                    p.wait_for_function(READY, timeout=60000)
                    assert not errors, f"{preset}{query} boot pageerrors: {errors}"
                    t0 = time.time(); out = p.evaluate(script, arg)
                    assert not errors, f"{preset}{query} pageerrors: {errors}"
                    print(f"[{preset}{query}] done in {time.time() - t0:.1f}s", flush=True)
                    return out
        except Exception as exc:
            if attempt == 4 or not any(k in str(exc) for k in ("Page crashed", "network error", "Timeout")): raise
            time.sleep(0.5)

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--chromium", default=os.getenv("CHROME_BIN"))
    args = ap.parse_args()
    Q40 = "?we03stream=40&we03slod=auto&we03collision=1&we03predict=1&we03destination=1"
    Q57 = "?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&we03destination=1"
    with serve() as host, sync_playwright() as pw:
        exe = args.chromium or (pw.chromium.executable_path if Path(pw.chromium.executable_path).is_file() else None) or shutil.which("google-chrome") or shutil.which("chromium")
        normal = run(pw, exe, host, "PHONE_LOW", "", STATIC_SNAP)
        bad_val = run(pw, exe, host, "PHONE_MED", "?we03stream=57&we03collision=1&we03predict=1&we03destination=2", STATIC_SNAP)
        bad_dup = run(pw, exe, host, "PHONE_MED", "?we03stream=57&we03collision=1&we03predict=1&we03destination=1&we03destination=1", STATIC_SNAP)
        uns = run(pw, exe, host, "TABLET_LOW", Q40, STATIC_SNAP)
        int40 = run(pw, exe, host, "PHONE_LOW", Q40, INTEGRATION, "BASIC")
        int57 = run(pw, exe, host, "PHONE_MED", Q57, INTEGRATION, "FULL")
        st60 = run(pw, exe, host, "TABLET_MED", "?we03stream=60&we03slod=auto&we03collision=1&we03predict=1&we03destination=1", INTEGRATION, "BASIC")
        st120 = run(pw, exe, host, "TABLET_MED", "?we03stream=120&we03slod=auto&we03collision=1&we03predict=1&we03destination=1", INTEGRATION, "BASIC")
        desk = run(pw, exe, host, "DESKTOP_HIGH", Q40, PRESET_SMOKE)
    assert normal["e2State"] == "OFF" and normal["e2Mode"] == "NORMAL" and normal["frozen"] and normal["inspectNull"] and normal["e1State"] == "OFF" and normal["dBodies"] == 0 and normal["bodiesSame"] and not normal["groups"] and normal["saveSame"] and normal["keysSame"], ("E2_NORMAL", normal)
    for tag, r, err in (("INVALID", bad_val, "INVALID_WE03DESTINATION"), ("DUPLICATE", bad_dup, "DUPLICATE_WE03DESTINATION")):
        assert r["e2State"] == "OFF" and r["e2Mode"] == "INVALID" and r["e2Err"] == err and r["e1State"] == "RUNNING" and r["e1After"] == "OFF" and r["saveSame"], (tag, r)
    assert uns["e1State"] == "FAILED" and uns["e1Err"] == "UNSUPPORTED_PRESET" and uns["e2State"] == "OFF" and uns["e2Err"] == "UNSUPPORTED_PRESET" and uns["dBodies"] == 0 and not uns["groups"], ("E2_UNSUPPORTED", uns)
    D12 = {"PHONE_LOW": 250, "PHONE_MED": 300, "TABLET_MED": 350, "DESKTOP_HIGH": 500}
    for p, ep in (("PHONE_LOW", int40["epoch"]), ("PHONE_MED", int57["epoch"]), ("TABLET_MED", st60["epoch"]), ("DESKTOP_HIGH", desk)):
        assert ep["e2State"] == "IDLE" and ep["attached"] and ep["visR"] == D12[p] and ep["frames"] >= 4 and ep["dTicks"] == ep["frames"] == ep["c3Ticks"] and ep["rafCalls"] <= 3 * ep["frames"] + 8, ("E2_PRESET_EPOCH", p, ep)
    assert desk["ready"] and desk["off"] and desk["after"] == {"e2": "OFF", "e1": "OFF", "dBodies": 0, "groups": False}, ("E2_DESK_TEARDOWN", desk)
    for tag, r in (("40/PHONE_LOW", int40), ("57/PHONE_MED", int57), ("60/stress", st60), ("120/stress", st120)):
        assert r["ready"] and r["M"]["mid"] == 0 and r["M"]["steps"] > 0 and r["off"] and r["after"] == {"e2": "OFF", "e1": "OFF", "dBodies": 0, "groups": False, "saveSame": True}, (tag, r)
        assert r["ft"]["snap"]["state"] == "SUCCEEDED" and r["ft"]["fade"] == "0" and r["ftVerify"]["vOk"] == r["ftVerify"]["vReq"] > 0 and r["ftVerify"]["cOk"] == r["ftVerify"]["cReq"] > 0, (tag, "FT", r["ft"], r["ftVerify"])
        assert abs(r["ftActor"]["x"] - 108) < 1e-3 and abs(r["ftActor"]["z"] - 1013) < 1e-3 and r["ftActor"]["v"] < 1e-3 and r["ftActor"]["rec"] and r["ftActor"]["ov"], (tag, "FT_ACTOR", r["ftActor"])
        assert r["handover"]["vOk"] == r["handover"]["vReq"] and r["handover"]["cOk"] == r["handover"]["cReq"], (tag, "V1_HANDOVER", r["handover"])
    assert int57["rs"]["snap"]["state"] == "SUCCEEDED" and int57["rs"]["fade"] == "0" and not int57["rsActor"]["rec"] and not int57["rsActor"]["ov"] and int57["rsVerify"]["vOk"] == int57["rsVerify"]["vReq"] and int57["rsVerify"]["cOk"] == int57["rsVerify"]["cReq"], ("RESPAWN", int57["rs"], int57["rsActor"])
    assert int57["supersede"]["a"] and int57["supersede"]["b"] and int57["supersede"]["sup"] >= 1 and int57["supersede"]["state"] == "SUCCEEDED" and int57["supersede"]["dest"] == "E2_N2" and int57["supersede"]["fade"] == "0", ("SUPERSEDE", int57["supersede"])
    assert int57["missionChange"]["accepted"] and int57["missionChange"]["state"] == "CANCELLED" and int57["missionChange"]["reason"] == "DELIVERY_ACTIVE" and abs(int57["missionChange"]["x"] - (-454)) < 1e-3 and int57["missionChange"]["fade"] == "0", ("MISSION", int57["missionChange"])
    c_before = int57["visTimeout"]["commits"]
    assert int57["visTimeout"]["accepted"] and int57["visTimeout"]["midVis"]["ready"] < int57["visTimeout"]["midVis"]["required"] and int57["visTimeout"]["state"] == "TIMED_OUT" and abs(int57["visTimeout"]["x"] - (-454)) < 1e-3 and int57["visTimeout"]["rec"] and int57["visTimeout"]["fade"] == "0", ("VIS_TO", int57["visTimeout"])
    assert int57["colTimeout"]["accepted"] and int57["colTimeout"]["midCol"]["ready"] < int57["colTimeout"]["midCol"]["required"] and int57["colTimeout"]["state"] == "TIMED_OUT" and int57["colTimeout"]["commits"] == c_before and abs(int57["colTimeout"]["x"] - (-454)) < 1e-3 and int57["colTimeout"]["rec"] and int57["colTimeout"]["fade"] == "0", ("COL_TO", int57["colTimeout"])
    assert all(x["state"] == "SUCCEEDED" and x["fade"] == "0" for x in int57["repeated"]["rep"]) and int57["repeated"]["begins"] == int57["repeated"]["restores"], ("REPEATED", int57["repeated"])
    print("STRESS:", json.dumps({"60": st60["stress"], "120": st120["stress"]}))
    print("RESULT: PASS (WE-03E2 normal mode inert + save intact, invalid/dup E2 preserves E1, unsupported fails closed, 4 presets single epoch + teardown, 40/57 real Three.js + cannon-es FAST_TRAVEL/RESPAWN/supersession/mission/visual+collision timeouts/repeated cleanup/#travel-fade restored, 60/120 stress; headless only)")

if __name__ == "__main__":
    main()
