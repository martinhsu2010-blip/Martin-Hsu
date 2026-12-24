#!/usr/bin/env python3
"""WE-03D (T-018D) browser gate (C-D14/C-D15, class A): live-world sessions on the real game physicsWorld. Normal mode inert (no D body,
session or rAF); invalid/duplicate/Control A/unsupported-preset URLs fail closed before allocation; the four supported presets start and tear
down; PHONE_MED 40 objects and TABLET_MED 120 objects (stress-only) with an instrumented physicsWorld.step (WS12: no D add/remove while step
runs), WS13 (duplicates 0, readiness misses 0, protected removals 0) and a group-64 probe (gravity compensated by linearFactor y=0, 2 x 1.5
x 4.5 m, 1,500 kg) blocked by a streamed D box at 82 / 167.36 m/s. Camera or replay poses are never used. Headless SwiftShader timings are
headless evidence only, not device FPS."""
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

# Inert/fail-closed checks; the game loop is frozen, D's own rAF (if any) still runs.
STATIC_SNAP = """async () => {
  const vh=__VH, w=vh.physicsWorld, d=vh.we03d, frames=async(n)=>{ for(let i=0;i<n;i++) await new Promise(r=>requestAnimationFrame(r)); };
  const n0=w.bodies.length; await frames(30);
  const s=d.snapshot();
  return {state:s.state, mode:s.mode, error:s.lastError, owned:s.ownedBodyCount||0, rafActive:!!s.rafActive, frozen:Object.isFrozen(d), inspect:d.inspect()===null,
    dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length, bodiesSame:w.bodies.length===n0, c3:vh.we03c3.snapshot().state, c3err:vh.we03c3.snapshot().lastError||null};
}"""

SMOKE = """async () => {
  const vh=__VH, w=vh.physicsWorld, d=vh.we03d, frames=async(n)=>{ for(let i=0;i<n;i++) await new Promise(r=>requestAnimationFrame(r)); };
  await frames(10); const a=d.snapshot(), td=d.teardown('SMOKE');
  for (let i=0;i<3000 && d.snapshot().state!=='OFF';i++) await frames(1);
  const b=d.snapshot();
  return {state:a.state, preset:a.preset, registered:a.registeredObjectCount, owned:a.ownedBodyCount, rafActive:a.rafActive, td:td.state, after:b.state, afterRaf:b.rafActive, dBodies:w.bodies.filter(x=>x.collisionFilterGroup===65).length, c3:vh.we03c3.snapshot().state};
}"""

# Live world: instrumented step (WS12), group-64 probe traversal (blocking), WS13 counters, teardown.
LIVE = """async (speeds) => {
  const vh=__VH, w=vh.physicsWorld, C=vh.CANNON, d=vh.we03d, frame=()=>new Promise(r=>requestAnimationFrame(r));
  const wait=async(p,ms)=>{ const e=performance.now()+ms; while(performance.now()<e){ if(p()) return true; await frame(); } return p(); };
  const M={inStep:false, steps:0, mid:0, adds:0, removes:0, dupFrames:0, maxPerFrame:0};
  const st=w.step, ad=w.addBody, rm=w.removeBody;
  w.step=function(){ M.inStep=true; M.steps++; try { return st.apply(this, arguments); } finally { M.inStep=false; } };
  w.addBody=function(b){ if (b.collisionFilterGroup===65) { if (M.inStep) M.mid++; M.adds++; } return ad.call(this,b); };
  w.removeBody=function(b){ if (b.collisionFilterGroup===65) { if (M.inStep) M.mid++; M.removes++; } return rm.call(this,b); };
  const running=await wait(()=>d.snapshot().state==='RUNNING' && M.steps>5, 60000);
  const dups=()=>{ const ins=d.inspect(), seen=new Set(); let bad=0; for (const b of w.bodies) if (b.collisionFilterGroup===65) { const k=b.position.x+'|'+b.position.z; if (seen.has(k) || !ins.owned.includes(b)) bad++; seen.add(k); } return bad; };
  const recs=d.inspect().records, t=recs.slice().sort((a,b)=>a.desc.pos[0]-b.desc.pos[0])[Math.floor(recs.length/2)].desc, face=t.pos[0]-t.he[0];
  const runs=[];
  for (const v of speeds) {
    const p=new C.Body({mass:1500, collisionFilterGroup:64, collisionFilterMask:64, linearDamping:0, angularDamping:0, allowSleep:false, fixedRotation:true});
    p.addShape(new C.Box(new C.Vec3(1,0.75,2.25))); p.linearFactor.set(1,0,1); p.position.set(face-400, t.pos[1]-t.he[1]+3, t.pos[2]); p.updateMassProperties();
    await frame(); ad.call(w,p); await frame(); p.velocity.set(v,0,0);
    const s0=d.snapshot(), t0=w.time; let maxX=-Infinity, touched=false, minVx=v, dup=0, k=0;
    while (w.time-t0 < 400/v+3 && k++<4000) { await frame(); maxX=Math.max(maxX,p.position.x); minVx=Math.min(minVx,p.velocity.x);
      if (w.contacts.some(c=>(c.bi===p&&c.bj.collisionFilterGroup===65)||(c.bj===p&&c.bi.collisionFilterGroup===65))) touched=true; dup+=dups(); if (p.position.x>face+60) break; }
    const s=d.snapshot(); await frame(); rm.call(w,p);
    runs.push({v, maxX, face, touched, minVx, dup, missesBefore:s0.stats.readinessMisses, misses:s.stats.readinessMisses, latency:s.latency, calibration:s.calibration, readiness:s.readiness, maxOwned:s.stats.maxOwnedBodies,
      maxPrepare:s.stats.maxPrepare, maxAdd:s.stats.maxAdd, maxRemove:s.stats.maxRemove, maxFrameMs:s.stats.maxFrameMs, overruns:s.stats.overruns, frames:s.stats.frames, removalBlocked:s.stats.removalBlocked});
  }
  const s=d.snapshot(), td=d.teardown('LIVE'), off=await wait(()=>d.snapshot().state==='OFF', 60000);
  const f=d.snapshot(); w.step=st; w.addBody=ad; w.removeBody=rm;
  return {running, preset:s.preset, fixture:s.fixtureCount, relevant:s.relevantBodyCount, maxOwned:s.stats.maxOwnedBodies, softExceeded:s.softBudget.exceeded, dupCount:s.duplicateBodyCount, ownership:s.stats.ownershipViolations,
    errors:s.stats.errors, invalidObs:s.stats.invalidObservations, M, runs, td:td.state, off, after:{state:f.state, rafActive:f.rafActive, dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length},
    observer:{sweeps:f.stats.observerSweeps, meanMs:f.stats.observerMs/Math.max(1,f.stats.observerSweeps), maxMs:f.stats.observerMaxMs, worldBodies:w.bodies.length}};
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
                    ctx.add_init_script(f"localStorage.setItem('vh_settings',JSON.stringify({{quality:'{quality}',qualityDevice:'{device}',fpsCap:30}}));" + (GPU_SPOOF if device == "DESKTOP" else "") + (FREEZE if freeze else ""))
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

def check_live(tag, r, fixture):
    assert r["running"] and r["fixture"] == fixture and r["relevant"] > 0, (tag, "D_LIVE_RUNNING", r)
    assert r["M"]["mid"] == 0 and r["M"]["adds"] > 0 and r["M"]["steps"] > 0, (tag, "WS12_MID_STEP", r["M"])
    assert r["dupCount"] == 0 and r["ownership"] == 0 and r["errors"] == 0, (tag, "WS13_DUP_OWNERSHIP", r)
    for x in r["runs"]:
        assert x["dup"] == 0 and x["misses"] == 0, (tag, "WS13_READINESS", x)
        assert x["touched"] and x["maxX"] < x["face"] and x["minVx"] < 0.5 * x["v"], (tag, "D_G35_LIVE_BLOCKING", x)
        assert x["latency"]["samples"] > 0 and x["latency"]["maxS"] <= 1.0 and x["calibration"] == "CALIBRATED", (tag, "C-D8_T_READY", x)
        assert x["maxPrepare"] <= 4 and x["maxAdd"] <= 4 and x["maxRemove"] <= 4, (tag, "D_G28_LIMITS", x)
    assert r["td"] in ("OFF", "TEARDOWN_PENDING") and r["off"] and r["after"] == {"state": "OFF", "rafActive": False, "dBodies": 0}, (tag, "D_G37_TEARDOWN", r)

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--chromium", default=os.getenv("CHROME_BIN"))
    args = ap.parse_args()
    with serve() as host, sync_playwright() as pw:
        exe = args.chromium or (pw.chromium.executable_path if Path(pw.chromium.executable_path).is_file() else None) or shutil.which("google-chrome") or shutil.which("chromium")
        normal = run(pw, exe, host, "PHONE_LOW", "", STATIC_SNAP)
        invalid = {q: run(pw, exe, host, "PHONE_LOW", q, STATIC_SNAP) for q in ("?we03collision=1", "?we03stream=40&we03collision=1&we03collision=1", "?we03stream=40&we03test=40&we03collision=1")}
        uns = run(pw, exe, host, "TABLET_LOW", "?we03stream=40&we03collision=1", STATIC_SNAP)
        smoke = {p: run(pw, exe, host, p, "?we03stream=40&we03collision=1", SMOKE, freeze=False) for p in ("PHONE_LOW", "TABLET_MED", "DESKTOP_HIGH")}  # teardown needs completed steps (C-D10/C-D11)
        live40 = run(pw, exe, host, "PHONE_MED", "?we03stream=40&we03collision=1&fps=1", LIVE, [82, 167.36], freeze=False)
        live120 = run(pw, exe, host, "TABLET_MED", "?we03stream=120&we03slod=auto&we03collision=1&fps=1", LIVE, [167.36], freeze=False)
    # D-G01 normal mode (class A): no D session, body, rAF; frozen export
    assert normal["state"] == "OFF" and normal["mode"] == "NORMAL" and normal["frozen"] and normal["inspect"] and normal["dBodies"] == 0 and not normal["rafActive"] and normal["bodiesSame"] and normal["c3"] == "OFF", ("D_G01_NORMAL", normal)
    # D-G02 fail closed before allocation; C3's own parsing unchanged
    exp = {"?we03collision=1": "COLLISION_WITHOUT_WE03STREAM", "?we03stream=40&we03collision=1&we03collision=1": "DUPLICATE_WE03COLLISION", "?we03stream=40&we03test=40&we03collision=1": "COLLISION_WITH_CONTROL_A"}
    for q, r in invalid.items():
        assert r["state"] == "FAILED" and r["error"] == exp[q] and r["dBodies"] == 0 and not r["rafActive"] and r["inspect"], ("D_G02_INVALID", q, r)
    assert invalid["?we03stream=40&we03test=40&we03collision=1"]["c3err"] == "STREAM_WITH_CONTROL_A", ("D_G02_C3_UNCHANGED", invalid)
    # D-G03 unsupported preset fails closed; supported presets start and tear down
    assert uns["state"] == "FAILED" and uns["error"] == "UNSUPPORTED_PRESET" and uns["dBodies"] == 0 and not uns["rafActive"], ("D_G03_UNSUPPORTED", uns)
    for p, r in smoke.items():
        assert r["state"] == "RUNNING" and r["preset"] == p and r["registered"] == 40 and r["rafActive"] and r["after"] == "OFF" and not r["afterRaf"] and r["dBodies"] == 0, ("D_G03_PRESET", p, r)
    check_live("PHONE_MED/40", live40, 40)
    check_live("TABLET_MED/120 (stress-only budget)", live120, 120)
    assert live40["preset"] == "PHONE_MED" and live120["preset"] == "TABLET_MED", (live40["preset"], live120["preset"])
    for tag, r in (("PHONE_MED/40", live40), ("TABLET_MED/120", live120)):
        print("LIVE", tag, json.dumps({"steps": r["M"]["steps"], "midStep": r["M"]["mid"], "dAdds": r["M"]["adds"], "dRemoves": r["M"]["removes"], "relevant": r["relevant"], "maxOwned": r["maxOwned"], "softExceeded": r["softExceeded"], "observerPerStep": r["observer"],
              "runs": [{k: x[k] for k in ("v", "touched", "misses", "calibration", "maxOwned", "maxFrameMs", "overruns", "frames")} | {"stopBeforeFace": round(x["face"] - x["maxX"], 2), "maxLatencyS": round(x["latency"]["maxS"], 4)} for x in r["runs"]]}))
    print("SMOKE:", {p: (r["state"], r["after"]) for p, r in smoke.items()}, "UNSUPPORTED:", uns["error"], "INVALID:", {q: r["error"] for q, r in invalid.items()})
    print("RESULT: PASS (WE-03D normal mode inert, invalid/Control A/unsupported fail closed, 4 presets start and tear down, live WS12 mid-step D mutations 0, WS13 duplicates/readiness misses 0, group-64 probe blocked by streamed boxes at 82/167.36 m/s; headless only)")

if __name__ == "__main__":
    main()
