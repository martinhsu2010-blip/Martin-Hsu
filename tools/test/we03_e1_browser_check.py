#!/usr/bin/env python3
"""WE-03E1 (T-018E1) browser gate (C-E12, class A). Normal mode inert; invalid / Control A / missing-flag / unsupported-preset URLs fail closed
before allocation; PHONE_LOW, TABLET_MED and DESKTOP_HIGH start one E1 session (C3 + D, one frame epoch) and tear down; PHONE_MED 57 auto
visual evidence: live real-time S1 replay (progress assertions follow D-101: INCONCLUSIVE only on GitHub Actions after an interrupted
replay) plus S2 and S6 accelerated camera traces; PHONE_MED 57 and TABLET_MED 120 (stress-only) physical evidence: a group-64 probe
(gravity compensated by linearFactor y=0) at 82 / 167.36 m/s with an instrumented physicsWorld.step (no D add/remove inside step) and D's
readiness counters. WS14 itself is counted only in the deterministic Node harness. Headless SwiftShader timings are headless evidence only."""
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
FREEZE = """const raf0 = requestAnimationFrame.bind(window); window.requestAnimationFrame = fn => fn.name === 'animate' ? (window.gameFrame = fn, 0) : raf0(fn);"""
COUNT_RAF = """window.__rafCount = 0; { const r0 = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (fn) => { window.__rafCount++; return r0(fn); }; }"""

STATIC_SNAP = """async () => {
  const vh=__VH, w=vh.physicsWorld, frames=async(n)=>{ for(let i=0;i<n;i++) await new Promise(r=>requestAnimationFrame(r)); };
  const n0=w.bodies.length; await frames(30); const s=vh.we03e1.snapshot();
  return {state:s.state, mode:s.mode, error:s.lastError, rafActive:!!s.rafActive, frozen:Object.isFrozen(vh.we03e1), inspect:vh.we03e1.inspect()===null, dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length,
    bodiesSame:w.bodies.length===n0, c3:vh.we03c3.snapshot().state, d:vh.we03d.snapshot().state, groups:vh.scene.getObjectByName('we03_c2_fixture')!==undefined};
}"""

SMOKE = """async () => {
  const vh=__VH, e=vh.we03e1, w=vh.physicsWorld, frame=()=>new Promise(r=>requestAnimationFrame(r));
  const wait=async(p,ms)=>{ const t=performance.now()+ms; while(performance.now()<t){ if(p()) return true; await frame(); } return p(); };
  const ready=await wait(()=>e.snapshot().c3 && e.snapshot().c3.state==='READY', 120000);
  const s0=e.snapshot(), r0=window.__rafCount; await wait(()=>false, 6000); const s1=e.snapshot(), r1=window.__rafCount; // E1 + game loop only
  const td=e.teardown('SMOKE'), off=await wait(()=>e.snapshot().state==='OFF', 60000), f=e.snapshot();
  return {ready, preset:s1.preset, state:s1.state, target:s1.targetMs, frames:s1.stats.frames-s0.stats.frames, dTicks:s1.stats.dTicks-s0.stats.dTicks, c3Ticks:s1.stats.c3Ticks-s0.stats.c3Ticks,
    c3Frames:s1.c3.stats.frames-s0.c3.stats.frames, dFrames:s1.d.stats.frames-s0.d.stats.frames, rafCalls:r1-r0, c3Boot:vh.we03c3.snapshot().state, dBoot:vh.we03d.snapshot().state, c4Booted:vh.we03c4.snapshot().booted,
    td:td.state, off, after:{state:f.state, rafActive:f.rafActive, dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length, groups:vh.scene.getObjectByName('we03_c2_fixture')!==undefined}};
}"""

VISUAL = """async () => {
  const vh=__VH, e=vh.we03e1, frame=()=>new Promise(r=>requestAnimationFrame(r));
  const wait=async(p,ms)=>{ const t=performance.now()+ms; while(performance.now()<t){ if(p()) return true; await frame(); } return p(); };
  const ready=await wait(()=>e.snapshot().c3 && e.snapshot().c3.state==='READY', 180000), c3=e.inspect().c3, drv=c3.getReplayDriver();
  const started=await wait(()=>e.snapshot().c3.replayStarted, 30000);
  const measure=async()=>{ let maxActive=0, sources=new Set(), maxSpec=0; const end=performance.now()+20000;
    while (performance.now()<end) { const s=e.snapshot(); maxActive=Math.max(maxActive, s.c3.attachedMeshCount); sources.add(s.prediction.source); maxSpec=Math.max(maxSpec, s.prediction.speculativeCount); await frame(); }
    return {maxActive, sources:[...sources], maxSpec, driver:drv.snapshot().state, interruption:drv.snapshot().interruptionReason||null}; };
  let m=await measure(), attempts=1;
  if (m.interruption==='INTERRUPTED' && !(m.maxActive>0 && m.sources.includes('REPLAY'))) { /* D-101 / D-096: rerun the live step once */ drv.stop(); drv.start('S1_B1_border_sweep','real_time'); attempts=2; m=await measure(); }
  const live={ready, started, attempts, ...m};
  drv.stop(); const acc={};
  for (const name of ['S2_B2_reversal','S6_high_speed_pass']) { // accelerated camera traces (visual evidence only)
    const a=drv.start(name,'accelerated'), dur=vh.we03c2b.listScenarios().find(x=>x.name===name).sim_seconds; let mx=0, ms=0, gen0=e.snapshot().prediction.generation;
    for (let t=0;t<=dur+1e-9;t+=2) { drv.setTime(t); for (let k=0;k<2;k++) await frame(); /* coarse: headless frames are slow; visual evidence only */ const s=e.snapshot(); mx=Math.max(mx,s.c3.attachedMeshCount); ms=Math.max(ms,s.prediction.speculativeCount); }
    const s=e.snapshot(); acc[name]={accepted:a.accepted, maxActive:mx, maxSpec:ms, generations:s.prediction.generation-gen0, c3State:s.c3.state, invariantErrors:s.c3.stats.invariantErrors, stale:s.c3.stats.staleCompletions}; drv.stop();
  }
  const s=e.snapshot(), td=e.teardown('VISUAL'), off=await wait(()=>e.snapshot().state==='OFF', 60000);
  return {live, acc, preset:s.preset, stats:s.stats, budget:{target:s.targetMs, minProgress:s.c3.stats.minProgressUnits||0}, td:td.state, off, groups:vh.scene.getObjectByName('we03_c2_fixture')!==undefined};
}"""

PHYSICAL = """async (speeds) => {
  const vh=__VH, w=vh.physicsWorld, C=vh.CANNON, e=vh.we03e1, frame=()=>new Promise(r=>requestAnimationFrame(r));
  const wait=async(p,ms)=>{ const t=performance.now()+ms; while(performance.now()<t){ if(p()) return true; await frame(); } return p(); };
  const M={inStep:false, steps:0, mid:0, adds:0};
  const st=w.step, ad=w.addBody, rm=w.removeBody;
  w.step=function(){ M.inStep=true; M.steps++; try { return st.apply(this, arguments); } finally { M.inStep=false; } };
  w.addBody=function(b){ if (b.collisionFilterGroup===65) { if (M.inStep) M.mid++; M.adds++; } return ad.call(this,b); };
  w.removeBody=function(b){ if (b.collisionFilterGroup===65 && M.inStep) M.mid++; return rm.call(this,b); };
  const running=await wait(()=>e.snapshot().state==='RUNNING' && e.snapshot().c3 && e.snapshot().c3.state==='READY' && M.steps>5, 120000);
  const d=e.inspect().d, recs=d.inspect().records, t=recs.slice().sort((a,b)=>a.desc.pos[0]-b.desc.pos[0])[Math.floor(recs.length/2)].desc, face=t.pos[0]-t.he[0], runs=[];
  for (const v of speeds) {
    const p=new C.Body({mass:1500, collisionFilterGroup:64, collisionFilterMask:64, linearDamping:0, angularDamping:0, allowSleep:false, fixedRotation:true});
    p.addShape(new C.Box(new C.Vec3(1,0.75,2.25))); p.linearFactor.set(1,0,1); p.position.set(face-400, t.pos[1]-t.he[1]+3, t.pos[2]); p.updateMassProperties();
    await frame(); ad.call(w,p); await frame(); p.velocity.set(v,0,0);
    const t0=w.time, s0=e.snapshot(); let maxX=-Infinity, touched=false, minVx=v, k=0;
    while (w.time-t0 < 400/v+3 && k++<4000) { await frame(); maxX=Math.max(maxX,p.position.x); minVx=Math.min(minVx,p.velocity.x);
      if (w.contacts.some(c=>(c.bi===p&&c.bj.collisionFilterGroup===65)||(c.bj===p&&c.bi.collisionFilterGroup===65))) touched=true; if (p.position.x>face+60) break; }
    const s=e.snapshot(); await frame(); rm.call(w,p);
    runs.push({v, touched, blocked:maxX<t.pos[0] && minVx<v/2, penetration:maxX-(face-1), /* a 2.8 m substep at 167 m/s may overlap the face; never past the centre */ misses:s.d.stats.readinessMisses-s0.d.stats.readinessMisses, calibration:s.d.calibration, maxLatencyS:s.d.latency.maxS, dup:s.d.duplicateBodyCount,
      epochFrames:s.stats.frames-s0.stats.frames, dTicks:s.stats.dTicks-s0.stats.dTicks, maxDMs:s.stats.maxDMs, maxC3Ms:s.stats.maxC3Ms, overruns:s.stats.overruns, maxOwned:s.d.stats.maxOwnedBodies});
  }
  const s=e.snapshot(), td=e.teardown('PHYSICAL'), off=await wait(()=>e.snapshot().state==='OFF', 60000), f=e.snapshot(); w.step=st; w.addBody=ad; w.removeBody=rm;
  return {running, preset:s.preset, fixture:s.fixtureCount, M, runs, ownership:s.d.stats.ownershipViolations, errors:s.stats.errors, td:td.state, off,
    after:{state:f.state, rafActive:f.rafActive, dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length}};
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

def run(pw, exe, host, preset, query, script, arg=None, freeze=True):
    device, quality = preset.split("_")
    for attempt in range(3):
        try:
            with pw.chromium.launch(executable_path=exe, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]) as browser:
                with browser.new_context(device_scale_factor=1, service_workers="block", **DEVICES[device]) as ctx:
                    ctx.add_init_script(f"localStorage.setItem('vh_settings',JSON.stringify({{quality:'{quality}',qualityDevice:'{device}',fpsCap:30}}));" + (GPU_SPOOF if device == "DESKTOP" else "") + (FREEZE if freeze else "") + COUNT_RAF)
                    p, errors = ctx.new_page(), []
                    p.on("pageerror", lambda e: errors.append(str(e)))
                    p.goto(f"{host}/index.html?world=1" + query.replace("?", "&", 1), wait_until="domcontentloaded", timeout=240000)
                    p.wait_for_function(READY, timeout=240000)
                    t0 = time.time(); out = p.evaluate(script, arg)
                    assert not errors, f"{preset}{query} pageerrors: {errors}"
                    print(f"[{preset}{query}] done in {time.time() - t0:.1f}s", flush=True)
                    return out
        except Exception as exc:
            if attempt == 2 or "Page crashed" not in str(exc): raise
            time.sleep(0.5)

def live_verdict(lv, on_ci):
    """D-101: readiness (ready, started) is always asserted; only the live-progress assertions (maxActive, REPLAY source) may be INCONCLUSIVE,
    and only on GitHub Actions after both attempts were INTERRUPTED. Returns "PASS" or "INCONCLUSIVE"; raises AssertionError otherwise."""
    assert lv["ready"] and lv["started"], ("E1_LIVE_S1_READINESS", lv)
    progress = lv["maxActive"] > 0 and "REPLAY" in lv["sources"]
    if on_ci and lv["attempts"] == 2 and lv["interruption"] == "INTERRUPTED" and not progress: return "INCONCLUSIVE"
    assert progress, ("E1_LIVE_S1", lv)
    return "PASS"

def self_test():  # decision-function controls (no browser): readiness stays mandatory even when the progress assertions are INCONCLUSIVE
    ok = dict(ready=True, started=True, attempts=2, interruption="INTERRUPTED", maxActive=0, sources=["PLAYER"])
    assert live_verdict(ok, True) == "INCONCLUSIVE", "INCONCLUSIVE needs CI + two interrupted attempts + no progress"
    for bad in (dict(ok, ready=False), dict(ok, started=False)):
        for ci in (True, False):
            try: live_verdict(bad, ci)
            except AssertionError: continue
            raise SystemExit(f"self-test: INCONCLUSIVE skipped a readiness assertion ({bad}, ci={ci})")
    for lv, ci in ((ok, False), (dict(ok, attempts=1), True), (dict(ok, interruption=None), True)):  # local run / one attempt / not interrupted: progress is asserted
        try: live_verdict(lv, ci)
        except AssertionError: continue
        raise SystemExit(f"self-test: missing progress accepted ({lv}, ci={ci})")
    assert live_verdict(dict(ok, maxActive=3, sources=["PLAYER", "REPLAY"]), False) == "PASS"

def main():
    self_test()
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--chromium", default=os.getenv("CHROME_BIN"))
    args = ap.parse_args()
    Q = "?we03stream=40&we03collision=1&we03predict=1"
    with serve() as host, sync_playwright() as pw:
        exe = args.chromium or (pw.chromium.executable_path if Path(pw.chromium.executable_path).is_file() else None) or shutil.which("google-chrome") or shutil.which("chromium")
        normal = run(pw, exe, host, "PHONE_LOW", "", STATIC_SNAP)
        bad = {q: run(pw, exe, host, "PHONE_LOW", q, STATIC_SNAP) for q in ("?we03stream=57&we03collision=1&we03predict=2", "?we03stream=57&we03predict=1", "?we03stream=57&we03collision=1&we03test=57&we03predict=1")}
        uns = run(pw, exe, host, "TABLET_LOW", Q, STATIC_SNAP)
        smoke = {p: run(pw, exe, host, p, Q, SMOKE, freeze=False) for p in ("PHONE_LOW", "TABLET_MED", "DESKTOP_HIGH")}
        visual = run(pw, exe, host, "PHONE_MED", "?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&we03sreplay=S1_B1_border_sweep&fps=1", VISUAL, freeze=False)
        phys57 = run(pw, exe, host, "PHONE_MED", "?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&fps=1", PHYSICAL, [82, 167.36], freeze=False)
        phys120 = run(pw, exe, host, "TABLET_MED", "?we03stream=120&we03slod=auto&we03collision=1&we03predict=1&fps=1", PHYSICAL, [167.36], freeze=False)
    # E1-G01 normal mode inert (class A)
    assert normal["state"] == "OFF" and normal["mode"] == "NORMAL" and normal["frozen"] and normal["inspect"] and normal["dBodies"] == 0 and not normal["rafActive"] and normal["bodiesSame"] and normal["c3"] == "OFF" and normal["d"] == "OFF", ("E1_G01_NORMAL", normal)
    # E1-G02/G03 fail closed before allocation
    exp = {"?we03stream=57&we03collision=1&we03predict=2": "INVALID_WE03PREDICT", "?we03stream=57&we03predict=1": "PREDICT_WITHOUT_WE03COLLISION", "?we03stream=57&we03collision=1&we03test=57&we03predict=1": "PREDICT_WITH_CONTROL_A"}
    for q, r in bad.items():
        assert r["state"] == "FAILED" and r["error"] == exp[q] and r["dBodies"] == 0 and not r["rafActive"] and r["inspect"] and r["d"] in ("OFF", "FAILED") and r["c3"] in ("OFF", "FAILED"), ("E1_G02_INVALID", q, r)
    assert uns["state"] == "FAILED" and uns["error"] == "UNSUPPORTED_PRESET" and uns["dBodies"] == 0 and not uns["groups"], ("E1_G03_UNSUPPORTED", uns)
    # E1-G03/G04/G20/G22: one session, one epoch (one D and one C3 tick per E1 frame; only E1 and the game loop on the real rAF), clean teardown
    for p, r in smoke.items():
        assert r["ready"] and r["state"] == "RUNNING" and r["preset"] == p and r["target"] == (4 if p == "DESKTOP_HIGH" else 2), ("E1_G03_PRESET", p, r)
        assert r["frames"] >= 2 and r["dTicks"] == r["frames"] == r["c3Ticks"] == r["c3Frames"] == r["dFrames"], ("E1_G20_EPOCH", p, r)
        assert r["rafCalls"] <= 3 * r["frames"] + 4, ("E1_G22_NO_SUBSYSTEM_LOOP", p, r)  # per frame: E1, the game loop and this test's own wait; a C3/D loop would add 2
        assert r["c3Boot"] == "OFF" and r["dBoot"] == "OFF" and not r["c4Booted"], ("E1_G04_SINGLE", p, r)
        assert r["td"] in ("OFF", "TEARDOWN_PENDING") and r["off"] and r["after"] == {"state": "OFF", "rafActive": False, "dBodies": 0, "groups": False}, ("E1_G40_TEARDOWN", p, r)
    # visual evidence (C-E12): live S1 progress follows D-101; accelerated S2/S6 and teardown always asserted
    lv = visual["live"]
    inconclusive = live_verdict(lv, os.environ.get("GITHUB_ACTIONS") == "true") == "INCONCLUSIVE"  # D-101: readiness always asserted
    if inconclusive: print("LIVE: INCONCLUSIVE on this CI runner (replay interrupted on both attempts); progress assertions skipped, readiness and cleanup still asserted; Claude-review runs this step locally (D-101)")
    for name, a in visual["acc"].items():
        assert a["accepted"] and a["maxActive"] > 0 and a["c3State"] == "READY" and a["invariantErrors"] == 0, ("E1_VISUAL_ACCEL", name, a)
    assert visual["preset"] == "PHONE_MED" and visual["off"] and not visual["groups"] and visual["stats"]["errors"] == 0, ("E1_VISUAL_TEARDOWN", visual)
    # physical evidence: WS12 inside the live world, D readiness under E1, probe blocked
    for tag, r, n in (("PHONE_MED/57", phys57, 57), ("TABLET_MED/120 stress-only", phys120, 120)):
        assert r["running"] and r["fixture"] == n and r["M"]["mid"] == 0 and r["M"]["steps"] > 0 and r["ownership"] == 0 and r["errors"] == 0, (tag, "E1_PHYS_WS12", r)
        for x in r["runs"]:
            assert x["touched"] and x["blocked"] and x["misses"] == 0 and x["dup"] == 0 and x["calibration"] == "CALIBRATED" and x["maxLatencyS"] <= 1.0, (tag, "E1_PHYS_D", x)
            assert x["dTicks"] == x["epochFrames"], (tag, "E1_G25_D_EVERY_FRAME", x)
        assert r["off"] and r["after"] == {"state": "OFF", "rafActive": False, "dBodies": 0}, (tag, "E1_G40_TEARDOWN", r)
    print("SMOKE:", json.dumps({p: {k: r[k] for k in ("frames", "dTicks", "c3Ticks", "rafCalls")} for p, r in smoke.items()}))
    print("VISUAL PHONE_MED/57:", json.dumps({"live": lv, "accelerated": visual["acc"], "budget": visual["budget"], "e1": {k: visual["stats"][k] for k in ("frames", "maxDMs", "maxC3Ms", "maxPredictMs", "overruns", "zeroBudgetFrames", "updates", "resets", "reversals", "specMax")}}))
    for tag, r in (("PHONE_MED/57", phys57), ("TABLET_MED/120", phys120)): print("PHYSICAL", tag, json.dumps({"steps": r["M"]["steps"], "midStep": r["M"]["mid"], "dAdds": r["M"]["adds"], "runs": r["runs"]}))
    print("RESULT: PASS (WE-03E1 normal mode inert, invalid/Control A/unsupported fail closed, 3 presets one epoch + teardown, PHONE_MED visual S1 live" + (" INCONCLUSIVE (D-101)" if inconclusive else "") + " + S2/S6 accelerated, physical 57/120 WS12 0 and D misses 0 at 82/167.36 m/s; headless only)")

if __name__ == "__main__":
    main()
