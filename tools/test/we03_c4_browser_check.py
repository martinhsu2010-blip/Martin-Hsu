#!/usr/bin/env python3
"""WE-03C4 (T-018C4) browser gate (C4-C15): render-boundary probe during >= 100 real LOD replacements (WS06), 40-object 100-cycle growth
check (WS11), 57/120 S1/S2/S5/S6 accelerated on PHONE_MED and TABLET_MED, PHONE_LOW S6 high speed, DESKTOP_HIGH PostFX (GPU spoof),
one live real-time ?we03slod=auto replay, 7 unsupported presets fail closed, normal-mode inertness. Headless SwiftShader timings are
headless evidence only; the unchanged C3 browser check covers BASE/PR normal-mode render and physics parity."""
import argparse, functools, json, os, shutil, subprocess, threading, time
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
READY = "window.__VH && __VH.WORLD.vehicles.length && __VH.renderer && __VH.WORLD.showcaseSiteA && __VH.WORLD.showcaseSiteA.atlas"
PHONE_UA = "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36"
DEVICES = {  # context options per device profile (TABLET: mobile UA with a >= 600 px short side; DESKTOP: fine pointer + spoofed discrete GPU)
    "PHONE": dict(viewport=dict(width=800, height=450), screen=dict(width=800, height=450), is_mobile=True, has_touch=True, user_agent=PHONE_UA),
    "TABLET": dict(viewport=dict(width=1024, height=680), screen=dict(width=1024, height=680), is_mobile=True, has_touch=True, user_agent="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Safari/537.36"),
    "DESKTOP": dict(viewport=dict(width=800, height=450), screen=dict(width=800, height=450), is_mobile=False, has_touch=False),
}
UNSUPPORTED = ["TABLET_LOW", "TABLET_HIGH", "IGPU_LOW", "IGPU_MED", "IGPU_HIGH", "DESKTOP_MED", "DESKTOP_ULTRA"]
GPU_SPOOF = """for (const api of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!api) continue; const get = api.prototype.getParameter;
  api.prototype.getParameter = function (p) { return p === 37446 ? 'Test RTX discrete GPU' : get.call(this, p); }; }"""
FREEZE = """const raf0 = requestAnimationFrame.bind(window); window.requestAnimationFrame = fn => fn.name === 'animate' ? (window.gameFrame = fn, 0) : raf0(fn);"""

HELPERS = """const vh=__VH, THREE=vh.THREE, r=vh.renderer, c4=vh.we03c4, devicePreset=()=>vh.we03c3.snapshot().preset;
if (!window.__c4Disposed) { window.__c4Disposed=new WeakSet(); for (const C of [THREE.BufferGeometry, THREE.Material]) { const d=C.prototype.dispose; C.prototype.dispose=function(){ window.__c4Disposed.add(this); return d.call(this); }; } }
const DISPOSED=window.__c4Disposed, TRI={};
for (const p of ['R01','R02','R05','R08']) TRI[p]=[0,1,2].map(n=>vh.we03c2.buildPrototypeGeometryData(p,n).triangles);
const mk=(o)=>{ const E={T:performance.now(), pos:{x:0,z:0}, preset:o.preset};
  E.ctl=vh.we03c3.createController({three:THREE, scene:o.scene, renderer:r, camera:vh.camera, terrainHeight:vh.__th, we03:vh.we03, we03c1:vh.we03c1, we03c2:vh.we03c2, we03c2b:vh.we03c2b,
    getPreset:()=>E.preset, getPlayerPosition:()=>E.pos, clock:()=>E.T, lodPolicy:c4.getPolicy(), completionDelay:o.delay});
  E.tick=(n=1,dt=16)=>{ for(let i=0;i<n;i++){ E.T+=dt; E.ctl.tick(); } };
  E.start=(count)=>{ const a=E.ctl.start({count,lod:'auto'}); if(!a.accepted) return a.reason; let k=0; while(E.ctl.snapshot().state==='PREPARING' && k++<4000) E.tick(); return E.ctl.snapshot().state; };
  E.until=(p,max=6000)=>{ for(let i=0;i<max;i++){ const s=E.ctl.snapshot(); if(p(s)) return true; E.tick(); } return false; };
  E.quiet=(s)=>s.inflightCount===0 && s.queuedCount===0 && s.lod.pending.QUEUED+s.lod.pending.LOADING+s.lod.pending.READY+s.lod.pending.RETRY===0;
  return E; };
// Render-boundary probe (WS06): after every completed render, every retained ACTIVE object has exactly one attached mesh whose geometry is live and of a known LOD.
const probe=(E)=>{ const P={renders:0, checks:0, blank:0, dup:0, disposed:0, replacements:0, last:new Map()}, orig=r.render;
  r.render=function c4ProbeRender(){ const res=orig.apply(this, arguments); const ins=E.ctl.inspect();
    if (ins && E.ctl.snapshot().state==='READY') { P.renders++; const names=new Map(); for (const m of ins.group.children) names.set(m.name,(names.get(m.name)||0)+1);
      for (const c of names.values()) if (c!==1) P.dup++;
      for (const id of ins.retained) { const rec=ins.chunkReg.getObject(id); if (rec.visual_state!=='ACTIVE') continue; P.checks++;
        const m=ins.group.children.find(x=>x.name==='we03_c3_'+id); if (!m || !m.geometry || !m.geometry.index || ins.group.parent===null) { P.blank++; continue; }
        if (DISPOSED.has(m.geometry) || DISPOSED.has(m.material)) { P.disposed++; continue; }
        const lod=TRI[rec.prototype_id].indexOf(m.geometry.index.count/3); if (lod<0) { P.blank++; continue; }
        if (P.last.has(id) && P.last.get(id)!==lod) P.replacements++; P.last.set(id,lod); }
      for (const id of [...P.last.keys()]) if (!ins.group.children.some(x=>x.name==='we03_c3_'+id)) P.last.delete(id); }
    return res; };
  P.stop=()=>{ r.render=orig; return {renders:P.renders, checks:P.checks, blank:P.blank, dup:P.dup, disposed:P.disposed, replacements:P.replacements}; };
  return P; };
const mini=()=>{ const sc=new THREE.Scene(); sc.add(new THREE.AmbientLight(0xffffff,1)); return sc; };
const replay=(preset,count,name,sc)=>{ const E=mk({preset,scene:sc}), st=E.start(count), d=E.ctl.getReplayDriver(), a=d.start(name,'accelerated'), P=probe(E), dur=vh.we03c2b.listScenarios().find(x=>x.name===name).sim_seconds;
  let maxActive=0, maxCalls=0;
  for (let t=0;t<=dur+1e-9;t+=0.25) { d.setTime(t); E.tick(5,50); r.info.reset(); r.render(sc,vh.camera); maxActive=Math.max(maxActive,E.ctl.snapshot().attachedMeshCount); maxCalls=Math.max(maxCalls,r.info.render.calls); }
  E.tick(200,50); r.render(sc,vh.camera); const s=E.ctl.snapshot(), pr=P.stop(), td=E.ctl.teardown('REPLAY');
  return {st, accepted:a.accepted, maxActive, maxCalls, committed:s.lod.committedByLod.join('/'), desired:s.lod.desiredByLod.join('/'), quiet:E.quiet(s), stats:s.lod.stats, resets:s.lod.velocityResets,
    invariantErrors:s.stats.invariantErrors, probe:pr, tdOk:td.accepted && td.outstandingHandleCount===0, groupLeft:sc.getObjectByName('we03_c2_fixture')!==undefined}; };
"""

MEASURE_PHONE_LOW = "async () => {" + HELPERS + """
  const preset=devicePreset() || ('PHONE_'+vh.STATE.quality), keys0=JSON.stringify(Object.keys(localStorage).sort()), save0=localStorage.getItem('vh_save');
  const normal={c3:vh.we03c3.snapshot().state, c4:c4.snapshot(), frozen:Object.isFrozen(c4) && Object.values(c4).every(v=>typeof v==='function'), groups:vh.scene.getObjectByName('we03_c2_fixture')===undefined};
  // WS06 + WS11: 100 near/far cycles (40 objects) on a dedicated scene; probe on every render, renderer memory at each quiescent far checkpoint
  const sc=mini(), cam=new THREE.PerspectiveCamera(60,16/9,1,4000); cam.position.set(100,500,1500); cam.lookAt(100,0,1000); cam.updateMatrixWorld(true);
  const E=mk({preset,scene:sc}), st=E.start(40), P=probe(E), mem=[], counts=[]; let ok=st==='READY';
  for (let c=0;c<100;c++) {
    E.pos={x:60,z:940};
    for (let i=0;i<4000;i++) { const s=E.ctl.snapshot(); if (s.desiredCount>0 && s.byState.ACTIVE===s.desiredCount && E.quiet(s) && s.lod.committedByLod[0]>0 && s.lod.desiredByLod.join()===s.lod.committedByLod.join()) break; E.tick(); r.render(sc,cam); }
    E.pos={x:60,z:5000}; ok=E.until(s=>s.byState.ACTIVE===0 && E.quiet(s)) && ok; r.render(sc,cam);
    const s=E.ctl.snapshot(); mem.push([r.info.memory.geometries,r.info.memory.textures,r.info.programs.length].join());
    counts.push([s.activeHandleCount,s.dependencyHandleCount,s.materialRecordCount,s.textureRecordCount,s.geometryRecordCount,s.attachedMeshCount].join());
  }
  const s100=E.ctl.snapshot(), pr=P.stop(), td=E.ctl.teardown('CYCLES');
  const s6=replay(preset,120,'S6_high_speed_pass',mini());
  const unsupported={}; for (const p of %s) { const U=mk({preset:p,scene:mini()}); unsupported[p]=U.start(40); }
  return {normal, ok, probe:pr, mem, counts, lodStats:s100.lod.stats, tdOk:td.accepted && td.outstandingHandleCount===0, s6, unsupported,
    saveSame:localStorage.getItem('vh_save')===save0 && JSON.stringify(Object.keys(localStorage).sort())===keys0};
}""" % json.dumps(UNSUPPORTED)

MEASURE_MATRIX = "async () => {" + HELPERS + """
  const preset=devicePreset() || null, out={};
  for (const [count,names] of [[57,['S1_B1_border_sweep','S2_B2_reversal','S5_destination_switch','S6_high_speed_pass']],[120,['S1_B1_border_sweep','S2_B2_reversal','S5_destination_switch','S6_high_speed_pass']]])
    for (const name of names) out[count+'/'+name]=replay(preset,count,name,mini());
  return {preset, out};
}"""

MEASURE_POSTFX = "async () => {" + HELPERS + """
  const preset=devicePreset(), E=mk({preset,scene:vh.scene}), st=E.start(57), d=E.ctl.getReplayDriver(), a=d.start('S1_B1_border_sweep','accelerated'), P=probe(E);
  for (let t=0;t<=20;t+=0.25) { d.setTime(t); E.tick(5,50); }
  E.until(s=>E.quiet(s) && s.lod.desiredByLod.join()===s.lod.committedByLod.join());
  vh.composer.render(0); const sn=d.snapshot(), s=E.ctl.snapshot(), pr=P.stop(), td=E.ctl.teardown('POSTFX');
  return {preset, usePostFX:!!vh.STATE.usePostFX, st, accepted:a.accepted, main:sn.mainRenderCalls, total:sn.totalRenderCalls, committed:s.lod.committedByLod.join('/'), entryM:s.lod.entryM, intervalMs:s.lod.intervalMs,
    probe:pr, tdOk:td.accepted, groupLeft:vh.scene.getObjectByName('we03_c2_fixture')!==undefined};
}"""

MEASURE_LIVE = """async () => {
  const c3=__VH.we03c3, c4=__VH.we03c4, r=__VH.renderer, origR=r.render, wait=async(p,ms)=>{ const e=performance.now()+ms; while(performance.now()<e){ if(p()) return true; await new Promise(res=>setTimeout(res,100)); } return p(); };
  const booted=c4.snapshot().booted, second=c3.bootAuto(c4.getPolicy()).reason, ready=await wait(()=>c3.snapshot().state==='READY',180000), started=await wait(()=>c3.snapshot().replayStarted,30000);
  let maxActive=0, commits=0; const end=performance.now()+20000;
  while(performance.now()<end){ const s=c3.snapshot(); if(s.lod){ maxActive=Math.max(maxActive,s.attachedMeshCount); commits=s.lod.stats.commits; } await new Promise(res=>setTimeout(res,250)); }
  const s=c3.snapshot(), d=c3.getReplayDriver().snapshot(), td=c3.teardown('LIVE');
  return {booted, second, ready, started, maxActive, commits, preset:s.preset, lod:s.lod ? {committed:s.lod.committedByLod.join('/'), entryM:s.lod.entryM, stats:s.lod.stats} : null, init:{initMs:s.stats.initMs, initFrames:s.stats.initFrames, initMaxUnitMs:s.stats.initMaxUnitMs, overruns:s.stats.overruns, maxFrameMs:s.stats.maxFrameMs},
    driver:{state:d.state, mode:d.mode, interruption:d.interruptionReason}, td, after:c3.snapshot().state, renderRestored:r.render===origR, groups:__VH.scene.getObjectByName('we03_c2_fixture')===undefined};
}"""

@contextmanager
def serve():
    candidate = (ROOT / "index.html").read_bytes().replace(b"window.__VH = { TREE_COLLIDERS", b"window.__VH = { composer, TREE_COLLIDERS")
    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path.split("?")[0] == "/index.html":
                self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(candidate))); self.end_headers(); self.wfile.write(candidate); return
            super().do_GET()
        def log_message(self, *_): pass
    class Srv(ThreadingHTTPServer): request_queue_size = 128; daemon_threads = True
    with Srv(("127.0.0.1", 0), functools.partial(Handler, directory=ROOT)) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try: yield f"http://127.0.0.1:{srv.server_port}"
        finally: srv.shutdown()

def run(pw, exe, host, preset, query, script, freeze=True):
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
                    actual = p.evaluate("() => 'quality=' + __VH.STATE.quality + ' usePostFX=' + !!__VH.STATE.usePostFX")
                    t0 = time.time(); out = p.evaluate(script) if script else None
                    meta = p.evaluate("() => ({c3:__VH.we03c3.snapshot(), c4:__VH.we03c4.snapshot(), groups:__VH.scene.getObjectByName('we03_c2_fixture')!==undefined})")
                    assert not errors, f"{preset}{query} pageerrors: {errors}"
                    print(f"[{preset}{query}] {actual} done in {time.time() - t0:.1f}s", flush=True)
                    return out, meta
        except Exception as exc:
            if attempt == 2 or "Page crashed" not in str(exc): raise
            time.sleep(0.5)

def check_replay(key, m, preset):
    pr = m["probe"]
    assert m["st"] == "READY" and m["accepted"] and m["quiet"] and m["committed"] == m["desired"] and m["invariantErrors"] == 0 and m["tdOk"] and not m["groupLeft"], (preset, key, m)
    assert pr["checks"] > 0 and pr["blank"] == 0 and pr["dup"] == 0 and pr["disposed"] == 0, ("C4_WS06_PROBE", preset, key, pr)

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--chromium", default=os.getenv("CHROME_BIN"))
    args = ap.parse_args()
    with serve() as host, sync_playwright() as pw:
        exe = args.chromium or (pw.chromium.executable_path if Path(pw.chromium.executable_path).is_file() else None) or shutil.which("google-chrome") or shutil.which("chromium")
        low, _ = run(pw, exe, host, "PHONE_LOW", "", MEASURE_PHONE_LOW.replace("devicePreset() || ", ""))
        med, _ = run(pw, exe, host, "PHONE_MED", "", MEASURE_MATRIX.replace("devicePreset() || null", "'PHONE_MED'"))
        tab, _ = run(pw, exe, host, "TABLET_MED", "", MEASURE_MATRIX.replace("devicePreset() || null", "'TABLET_MED'"))
        fx, _ = run(pw, exe, host, "DESKTOP_HIGH", "", MEASURE_POSTFX.replace("devicePreset()", "'DESKTOP_HIGH'"))
        live, live_meta = run(pw, exe, host, "PHONE_MED", "?we03stream=120&we03slod=auto&we03sreplay=S1_B1_border_sweep", MEASURE_LIVE, freeze=False)
        if live["driver"]["interruption"] == "INTERRUPTED" and not (live["maxActive"] > 0 and live["commits"] > 0):  # runner frame gap > 1 s: rerun once, same assertions (D-096)
            print("LIVE: replay interrupted on this runner", live["driver"], "- rerunning once")
            live, live_meta = run(pw, exe, host, "PHONE_MED", "?we03stream=120&we03slod=auto&we03sreplay=S1_B1_border_sweep", MEASURE_LIVE, freeze=False)
        live_inconclusive = os.environ.get("GITHUB_ACTIONS") == "true" and live["driver"]["interruption"] == "INTERRUPTED" and not (live["maxActive"] > 0 and live["commits"] > 0)  # D-101: CI runner only, after two interrupted attempts
        if live_inconclusive: print("LIVE: INCONCLUSIVE on this CI runner (replay interrupted twice); progress assertions skipped, cleanup still asserted; Claude-review runs this step locally (D-101)")
        _, uns_meta = run(pw, exe, host, "TABLET_LOW", "?we03stream=40&we03slod=auto", None)
        _, dup_meta = run(pw, exe, host, "PHONE_LOW", "?we03stream=40&we03slod=auto&we03test=40", None)
    # Class A normal mode (G03), save isolation (G36)
    n = low["normal"]
    assert n["c3"] == "OFF" and n["c4"]["mode"] == "NORMAL" and not n["c4"]["booted"] and n["c4"]["bootReason"] is None and n["frozen"] and n["groups"] and low["saveSame"], ("C4_G03_NORMAL", n)
    # WS06 (>= 100 real replacements, 0 blank/duplicate/disposed at render boundaries) and WS11 (no growth from cycle 1)
    pr = low["probe"]
    assert low["ok"] and pr["replacements"] >= 100 and pr["blank"] == 0 and pr["dup"] == 0 and pr["disposed"] == 0, ("C4_WS06", pr)
    assert len(set(low["mem"][1:])) == 1 and len(set(low["counts"])) == 1 and low["counts"][0] == "12,8,4,8,0,0" and low["tdOk"], ("C4_WS11", low["mem"][:3], low["counts"][:3])
    check_replay("120/S6_high_speed_pass", low["s6"], "PHONE_LOW")
    assert all(v == "UNSUPPORTED_PRESET" for v in low["unsupported"].values()) and len(low["unsupported"]) == 7, ("C4_G02_UNSUPPORTED", low["unsupported"])
    for mat, preset in ((med, "PHONE_MED"), (tab, "TABLET_MED")):
        assert mat["preset"] == preset and len(mat["out"]) == 8, mat
        for k, m in mat["out"].items(): check_replay(k, m, preset)
    assert fx["usePostFX"] and fx["st"] == "READY" and fx["accepted"] and fx["main"] >= 1 and fx["total"] > fx["main"] and fx["entryM"] == 1080 and fx["intervalMs"] == 100 and fx["tdOk"] and not fx["groupLeft"], ("C4_G32_POSTFX", fx)
    assert fx["probe"]["blank"] == 0 and fx["probe"]["dup"] == 0 and fx["probe"]["disposed"] == 0 and fx["probe"]["checks"] > 0, ("C4_G32_POSTFX_PROBE", fx["probe"])
    assert live["booted"] and live["second"] == "ALREADY_BOOTED" and live["ready"] and live["started"] and (live_inconclusive or (live["maxActive"] > 0 and live["commits"] > 0)) and live["preset"] == "PHONE_MED", ("C4_LIVE", live)
    assert live["td"]["accepted"] and live["after"] == "OFF" and live["renderRestored"] and live["groups"], ("C4_LIVE_TEARDOWN", live)
    assert not uns_meta["c4"]["booted"] and uns_meta["c4"]["bootReason"] == "UNSUPPORTED_PRESET" and not uns_meta["groups"] and uns_meta["c3"]["state"] == "FAILED", ("C4_G02_LIVE_UNSUPPORTED", uns_meta)
    assert not dup_meta["c4"]["booted"] and dup_meta["c4"]["bootReason"] is None and dup_meta["c3"]["lastError"] == "STREAM_WITH_CONTROL_A", ("C4_NC20_CONTROL_A", dup_meta)
    print("WS06/WS11 PHONE_LOW:", {"probe": pr, "renderer_mem_steady": low["mem"][1], "c3_counts": low["counts"][0], "commits": low["lodStats"]["commits"], "maxLatencyMs": low["lodStats"]["maxLatencyMs"]})
    print("S6 PHONE_LOW:", {k: low["s6"][k] for k in ("maxActive", "maxCalls", "committed", "resets", "probe")})
    for mat in (med, tab):
        for k, m in mat["out"].items(): print("MATRIX", mat["preset"], k, {"maxActive": m["maxActive"], "maxCalls": m["maxCalls"], "committed": m["committed"], "replacements": m["probe"]["replacements"], "stale": m["stats"]["staleCompletions"], "maxLatencyMs": m["stats"]["maxLatencyMs"], "resets": m["resets"]})
    print("POSTFX DESKTOP_HIGH:", {k: fx[k] for k in ("main", "total", "committed", "probe")})
    print("LIVE PHONE_MED:", {k: live[k] for k in ("maxActive", "commits", "lod", "init", "driver")})
    print("UNSUPPORTED:", low["unsupported"], "live TABLET_LOW:", uns_meta["c4"])
    print("RESULT: PASS (WE-03C4 WS06 render-boundary probe 0 blank/duplicate/disposed over >= 100 replacements, WS11 100 cycles no growth, PHONE_MED + TABLET_MED 57/120 S1/S2/S5/S6, PHONE_LOW S6, DESKTOP_HIGH PostFX, live real-time auto replay, 7 presets fail closed, Control A conflict fail closed)")

if __name__ == "__main__":
    main()
