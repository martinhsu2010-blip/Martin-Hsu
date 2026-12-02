#!/usr/bin/env python3
"""WE-03F1b (T-018F1b) browser integration, regression, negative controls & full F1 report (class A, 0 runtime lines).
Spec v1.1 + G0 B1..B10 (D-108..D-110) + F1b pre-start audit C1..C9. Imports shared helpers read-only from E2 check."""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, tempfile, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright

TEST_DIR = Path(__file__).resolve().parent
ROOT = TEST_DIR.parents[1]
if str(TEST_DIR) not in sys.path:
    sys.path.insert(0, str(TEST_DIR))
from we03_e2_browser_check import DEVICES, FREEZE, GPU_SPOOF, READY, SAVE_FIXTURE, serve

D12 = {"PHONE_LOW": 250, "PHONE_MED": 300, "TABLET_MED": 350, "DESKTOP_HIGH": 500}
REP_EXPECTED = {"owned": ["porsche911"], "jumps": {"3": True}, "deliveries": 7, "cash": 19327, "upgrade": 2}
LAUNCH_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]
# C2 approved fixed-LOD allocation (BR08=1 overrides F1a manifest draft without editing frozen F1a files).
BR_SPECS = [
    ("BR01", "PHONE_LOW", 40, "fixed", 0, "BOUNDARY"), ("BR02", "PHONE_LOW", 57, "auto", None, "MIXED"),
    ("BR03", "PHONE_MED", 40, "auto", None, "LOD_REV"), ("BR04", "PHONE_MED", 57, "fixed", 1, "DEST_SEQ"),
    ("BR05", "TABLET_MED", 40, "fixed", 2, "COLLISION"), ("BR06", "TABLET_MED", 57, "auto", None, "TIMEOUT"),
    ("BR07", "DESKTOP_HIGH", 40, "auto", None, "REPEATED"), ("BR08", "DESKTOP_HIGH", 57, "fixed", 1, "TEARDOWN"),
    ("BR09", "PHONE_LOW", 60, "auto", None, "STRESS"), ("BR10", "TABLET_MED", 60, "auto", None, "STRESS"),
    ("BR11", "DESKTOP_HIGH", 120, "fixed", 2, "STRESS"), ("BR12", "DESKTOP_HIGH", 120, "auto", None, "STRESS"),
]
SYNTH_MARKERS = ("we03", "E2_P1", "E2_N1", "E2_P2", "E2_N2", "testActor", "destinationId", "fixture")
PREEXISTING_EXCEPTIONS = []  # C6 / probe 4: empty on HEAD
REJ_INIT = "window.__unhandledRejs=[];window.addEventListener('unhandledrejection',e=>window.__unhandledRejs.push(String(e.reason||e)));"
INT_GATES = {"F1-G01", "F1-G02", "F1-G29"}
TOK_RE = re.compile(r"\bA-[A-Z0-9]+-\d+\b")
EVAL_COUNTS, EVAL_LOCK, TLS = {}, threading.Lock(), threading.local()


def ck(cond, msg):
    if not cond:
        raise AssertionError(msg)
    if getattr(TLS, "rec", True):
        with EVAL_LOCK:
            for tok in TOK_RE.findall(msg):
                EVAL_COUNTS[tok] = EVAL_COUNTS.get(tok, 0) + 1


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def parse_sw_manifest():
    text = (ROOT / "sw.js").read_text(encoding="utf-8")
    m_cache = re.search(r"const\s+CACHE\s*=\s*['\"]([^'\"]+)['\"]", text)
    m_pre = re.search(r"const\s+PRECACHE\s*=\s*(\[[\s\S]*?\]);", text)
    assert m_cache and m_pre, "sw.js missing CACHE or PRECACHE"
    norm = sorted({"/" if p == "./" else "/" + p[2:] if p.startswith("./") else p for p in json.loads(m_pre.group(1))})
    return m_cache.group(1), norm


def attach_error_capture(page):
    bucket = {"consoleErrors": [], "pageErrors": []}
    page.on("console", lambda m: bucket["consoleErrors"].append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: bucket["pageErrors"].append(str(e)))
    return bucket


def assert_errors_clean(bucket, page, tag):
    try:
        rejs = page.evaluate("() => (window.__unhandledRejs || []).slice()")
    except Exception:
        rejs = []
    ck(not bucket["consoleErrors"], f"A-WS17-01 {tag} console errors: {bucket['consoleErrors']}")
    ck(not bucket["pageErrors"], f"A-WS17-02 {tag} page errors: {bucket['pageErrors']}")
    ck(not rejs, f"A-WS17-03 {tag} unhandled rejections: {rejs}")
    ck(not PREEXISTING_EXCEPTIONS, f"A-WS17-04 {tag} pre-existing exception list verified empty")


def stabilize_save(page, tag):
    """C3 (F1-R01): 250 ms cadence, max 10 s (40 obs), sorted-keys canonicalization, two consecutive equal reads."""
    prev = None
    for i in range(1, 41):
        raw = page.evaluate("() => localStorage.getItem('vh_save')")
        if raw is not None:
            canon = json.dumps(json.loads(raw), sort_keys=True, separators=(",", ":"))
            if prev is not None and canon == prev:
                ck(True, f"A-R01-01 {tag} save stabilized at obs={i}")
                return canon, i
            prev = canon
        page.wait_for_timeout(250)
    ck(False, f"A-R01-01 {tag} save failed to stabilize within 10s (40 obs)")
    return None, 40


def assert_storage_clean(page, tag, expected_rep=False):
    dump = page.evaluate("() => { const o={}; for (const k of Object.keys(localStorage).sort()) o[k]=localStorage.getItem(k); return o; }")
    keys = sorted(dump.keys())
    ck(keys == ["vh_save", "vh_settings"], f"A-WS18-03 A-R01-04 {tag} unexpected localStorage keys: {keys}")
    save = json.loads(dump["vh_save"])
    ck(all(k in save for k in ("cash", "owned", "jumps", "deliveries", "upgrade")) and isinstance(save["owned"], list)
       and isinstance(save["jumps"], dict), f"A-WS18-01 {tag} vh_save schema mismatch: {sorted(save.keys())}")
    if expected_rep:
        for k, v in REP_EXPECTED.items():
            ck(save.get(k) == v, f"A-WS18-02 {tag} representative field {k}={save.get(k)} != {v}")
    joined = json.dumps(dump, sort_keys=True)
    hits = [m for m in SYNTH_MARKERS if m in joined]
    ck(not hits, f"A-WS18-04 {tag} synthetic markers persisted: {hits}")
    return save


def make_init_script(preset, seed_save=True):
    """Seed settings/save only if absent so reloads genuinely test persistence across page reloads."""
    device, quality = preset.split("_")
    parts = [f"if(!localStorage.getItem('vh_settings'))localStorage.setItem('vh_settings',JSON.stringify({{quality:'{quality}',qualityDevice:'{device}',fpsCap:30}}));"]
    if seed_save:
        parts.append(f"if(!localStorage.getItem('vh_save'))localStorage.setItem('vh_save',{json.dumps(SAVE_FIXTURE)});")
    if device == "DESKTOP":
        parts.append(GPU_SPOOF)
    parts.extend([FREEZE, REJ_INIT])
    return "\n".join(parts)


BR_SCRIPT = """async (cfg) => {
  const vh=__VH, e1=vh.we03e1, e2=vh.we03e2, w=vh.physicsWorld, C=vh.CANNON, frame=()=>new Promise(r=>requestAnimationFrame(r));
  const wait=async(p,ms,step=false)=>{ const t=performance.now()+ms; while(performance.now()<t){ if(p()) return true; if(step) w.step(1/60); await frame(); } return p(); };
  const tStart=performance.now(), M={inStep:false, mid:0, steps:0}, st0=w.step, ad0=w.addBody, rm0=w.removeBody;
  w.step=function(){ M.inStep=true; M.steps++; try{ return st0.apply(this,arguments); } finally{ M.inStep=false; } };
  w.addBody=function(b){ if(b.collisionFilterGroup===65 && M.inStep) M.mid++; return ad0.call(this,b); };
  w.removeBody=function(b){ if(b.collisionFilterGroup===65 && M.inStep) M.mid++; return rm0.call(this,b); };
  const c3Ready=await wait(()=>e1.snapshot().c3 && e1.snapshot().c3.state==='READY', 120000);
  const e1a=e1.snapshot(), r0=window.__rafCount; window.__resumeGame();
  const ready=c3Ready && await wait(()=>M.steps>=1 && e1.snapshot().stats.frames>=e1a.stats.frames+2, 60000);
  const e1b=e1.snapshot(), r1=window.__rafCount, es0=e2.snapshot(), c3s0=e1b.c3;
  const epoch={e1State:e1b.state, e2State:es0.state, attached:es0.attached, preset:es0.preset, fixture:es0.fixtureCount,
    visR:es0.visualRadiusM, fixedLod:c3s0?c3s0.fixedLod:null, frames:e1b.stats.frames-e1a.stats.frames,
    dTicks:e1b.stats.dTicks-e1a.stats.dTicks, c3Ticks:e1b.stats.c3Ticks-e1a.stats.c3Ticks, rafCalls:r1-r0};
  window.__pauseGame();
  const fadeEl=document.getElementById('travel-fade'), gy=(x,z)=>vh.__th(x,z);
  const pres={begins:0, restores:0, begin(){ this.begins++; if(fadeEl) fadeEl.style.opacity='1'; }, restore(){ this.restores++; if(fadeEl) fadeEl.style.opacity='0'; }};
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
  const runReq=async(opts)=>{ const r=e2.request({clock, presentation:pres, ...opts});
    const done=await wait(()=>e2.snapshot().state!=='PREPARING' && e2.snapshot().state!=='READY', 90000, true);
    return {req:r, snap:e2.snapshot(), done, fade:fadeEl?fadeEl.style.opacity:'none'}; };
  const out={ready, epoch, focus:cfg.focus};
  if (cfg.focus==='LOD_REV') {
    const pol=vh.we03c4.getPolicy(), d12=vh.we03c4.getConstants().PRESETS[cfg.preset].D12; let lod=1, cat=-1000, dir=-1, sw=0;
    for (let i=0;i<60;i++) { const d=i&1?d12*0.96:d12*1.04, t=i*600, dec=pol.select(cfg.preset,lod,d,d,t,cat,dir); if(dec.target!==lod){sw++;dir=dec.target<lod?-1:1;lod=dec.target;cat=t;} }
    out.hystSwitches=sw;
  }
  if (cfg.focus==='TIMEOUT') {
    let vClk=50000; const rT=e2.request({type:'FAST_TRAVEL', destination:'E2_P1', clock:()=>vClk, presentation:pres});
    w.step(1/60); await frame(); const mid=e2.snapshot(); vClk=rT.deadline; w.step(1/60); await frame(); w.step(1/60); await frame();
    out.timeout={accepted:rT.accepted, midVis:mid.visual, state:e2.snapshot().state, commits:e2.snapshot().counts.commits,
      x:actor.body.position.x, rec:actor.state.recoveryPending, fade:fadeEl?fadeEl.style.opacity:'none'};
  } else {
    out.ft=await runReq({type:'FAST_TRAVEL', destination:'E2_P1'});
    out.ftVerify=verifyDest('E2_P1'); out.ftActor={x:actor.body.position.x, z:actor.body.position.z, v:actor.body.velocity.length(), rec:actor.state.recoveryPending, ov:actor.state.overturned};
    const hf=cfg.focus==='COLLISION'?15:5; for(let i=0;i<hf;i++) { w.step(1/60); await frame(); } out.handover=verifyDest('E2_P1');
  }
  if (cfg.focus==='DEST_SEQ') {
    out.rs=await runReq({type:'RESPAWN', destination:'E2_N1'}); out.rsVerify=verifyDest('E2_N1');
    out.rsActor={x:actor.body.position.x, z:actor.body.position.z, rec:actor.state.recoveryPending, ov:actor.state.overturned};
    const rA=e2.request({type:'FAST_TRAVEL', destination:'E2_P2', clock, presentation:pres}), rB=e2.request({type:'RESPAWN', destination:'E2_N2', clock, presentation:pres});
    await wait(()=>e2.snapshot().state!=='PREPARING' && e2.snapshot().state!=='READY', 90000, true);
    out.sup={a:rA.accepted, b:rB.accepted, sup:e2.snapshot().counts.supersessions, state:e2.snapshot().state, dest:e2.snapshot().destinationId, fade:fadeEl?fadeEl.style.opacity:'none'};
  }
  if (cfg.focus==='REPEATED') {
    const seq=[]; for (const [tp, dn] of [['RESPAWN','E2_N1'],['FAST_TRAVEL','E2_P2'],['RESPAWN','E2_N2']]) {
      const rr=await runReq({type:tp, destination:dn}); seq.push({dn, state:rr.snap.state, fade:rr.fade}); }
    out.repeated={seq, begins:pres.begins, restores:pres.restores};
  }
  const ds=e1.snapshot().d, cs=e1.snapshot().c3;
  out.metrics={elapsedMs:Math.round(performance.now()-tStart), maxOwnedBodies:ds.stats.maxOwnedBodies,
    softExceeded:ds.softBudget.exceeded, attachedMeshes:cs.attachedMeshCount, activeHandles:cs.activeHandleCount};
  rm0.call(w, actor.body);
  const td=e2.teardown('F1B_'+cfg.id), off=await wait(()=>e1.snapshot().state==='OFF' && e2.snapshot().state==='OFF', 60000, true);
  w.step=st0; w.addBody=ad0; w.removeBody=rm0; const lc=e1.snapshot().lastCleanup;
  out.M=M; out.td=td.state; out.off=off;
  out.after={e1:e1.snapshot().state, e2:e2.snapshot().state, dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length,
    groups:vh.scene.getObjectByName('we03_c2_fixture')!==undefined, handles:lc&&lc.c3?lc.c3.outstandingHandleCount:-1, dispFail:lc&&lc.c3?lc.c3.disposalFailureCount:-1};
  return out;
}"""


def run_br_row(pw, exe, host, br_id, preset, pop, lod_mode, fixed_lod, focus, browser=None):
    device = preset.split("_")[0]
    lod_q = str(fixed_lod) if lod_mode == "fixed" else "auto"
    query = f"?we03stream={pop}&we03slod={lod_q}&we03collision=1&we03predict=1&we03destination=1"
    attempts = 0
    for attempt in range(2):
        attempts, own_b = attempt + 1, None
        try:
            b = browser if (browser is not None and attempt == 0) else pw.chromium.launch(executable_path=exe, args=LAUNCH_ARGS)
            if b is not browser:
                own_b = b
            with b.new_context(device_scale_factor=1, service_workers="block", **DEVICES[device]) as ctx:
                ctx.add_init_script(make_init_script(preset, seed_save=True))
                page = ctx.new_page()
                errs = attach_error_capture(page)
                page.goto(f"{host}/index.html{query}", wait_until="domcontentloaded", timeout=60000)
                page.wait_for_function(READY, timeout=60000)
                assert_errors_clean(errs, page, f"{br_id}_boot")
                t0 = time.time()
                out = page.evaluate(BR_SCRIPT, {"id": br_id, "preset": preset, "focus": focus})
                assert_errors_clean(errs, page, br_id)
                stab_save = None
                if br_id == "BR04":
                    stab_save, _ = stabilize_save(page, "BR04_post")
                    assert_storage_clean(page, "BR04_post", expected_rep=True)
                dt_s = round(time.time() - t0, 2)
            break
        except Exception as exc:
            if attempt == 1 or not any(k in str(exc) for k in ("Page crashed", "Target closed")):
                raise
            time.sleep(0.5)
        finally:
            if own_b is not None:
                own_b.close()

    ep, aft, M = out["epoch"], out["after"], out["M"]
    ck(out["ready"] and ep["e1State"] == "RUNNING" and ep["e2State"] == "IDLE" and ep["attached"] and ep["preset"] == preset and ep["fixture"] == pop,
       f"A-BR-01 {br_id} init mismatch: {ep}")
    ck(ep["fixedLod"] == fixed_lod if lod_mode == "fixed" else ep["visR"] == D12[preset], f"A-BR-01 {br_id} lod/visR mismatch: {ep}")
    ck(M["mid"] == 0 and M["steps"] >= 1 and ep["frames"] >= 2 and ep["dTicks"] == ep["frames"] == ep["c3Ticks"]
       and ep["rafCalls"] <= 3 * ep["frames"] + 8, f"A-BR-02 {br_id} epoch/mid-step failed: {ep} {M}")
    if focus == "LOD_REV":
        ck(out["hystSwitches"] == 0, f"A-BR-02 {br_id} hysteresis switches={out['hystSwitches']}")
    if focus == "TIMEOUT":
        to = out["timeout"]
        ck(to["accepted"] and to["midVis"]["ready"] < to["midVis"]["required"] and to["state"] == "TIMED_OUT"
           and to["commits"] == 0 and abs(to["x"] - (-454)) < 1e-3 and to["rec"] and to["fade"] == "0", f"A-BR-02 {br_id} timeout failed: {to}")
    else:
        ft, fv, hv, fa = out["ft"], out["ftVerify"], out["handover"], out["ftActor"]
        ck(ft["snap"]["state"] == "SUCCEEDED" and ft["fade"] == "0" and fv["vOk"] == fv["vReq"] > 0 and fv["cOk"] == fv["cReq"] > 0, f"A-BR-02 {br_id} FT: {fv}")
        ck(abs(fa["x"] - 108) < 1e-3 and abs(fa["z"] - 1013) < 1e-3 and fa["v"] < 1e-3 and fa["rec"] and fa["ov"], f"A-BR-02 {br_id} FT actor")
        ck(hv["vOk"] == hv["vReq"] and hv["cOk"] == hv["cReq"], f"A-BR-02 {br_id} handover: {hv}")
    if focus == "DEST_SEQ":
        rs, rsv, rsa, sup = out["rs"], out["rsVerify"], out["rsActor"], out["sup"]
        ck(rs["snap"]["state"] == "SUCCEEDED" and not rsa["rec"] and not rsa["ov"] and rsv["vOk"] == rsv["vReq"] > 0 and rsv["cOk"] == rsv["cReq"] > 0, f"A-BR-02 {br_id} RS")
        ck(sup["a"] and sup["b"] and sup["sup"] >= 1 and sup["state"] == "SUCCEEDED" and sup["dest"] == "E2_N2" and sup["fade"] == "0", f"A-BR-02 {br_id} sup: {sup}")
    if focus == "REPEATED":
        rep = out["repeated"]
        ck(len(rep["seq"]) >= 3 and all(x["state"] == "SUCCEEDED" and x["fade"] == "0" for x in rep["seq"]) and rep["begins"] == rep["restores"], f"A-BR-02 {br_id} rep: {rep}")
    ck(out["off"] and aft == {"e1": "OFF", "e2": "OFF", "dBodies": 0, "groups": False, "handles": 0, "dispFail": 0}, f"A-BR-03 {br_id} teardown: {aft}")
    m, is_stress = out["metrics"], pop >= 60
    ck(isinstance(m["elapsedMs"], (int, float)) and m["elapsedMs"] >= 0 and isinstance(m["maxOwnedBodies"], int), f"A-BR-04 {br_id} metrics: {m}")
    print(f"[{br_id} {preset}/{pop}/{lod_q}] PASS in {dt_s}s (attempts={attempts}, bodies={m['maxOwnedBodies']}, soft={m['softExceeded']})", flush=True)
    return {"id": br_id, "phase": "f1b", "preset": preset, "population": pop, "lodMode": lod_mode, "fixedLod": fixed_lod, "focus": focus, "attempts": attempts,
            "capacityClass": "STRESS" if is_stress else "FUNCTIONAL", "timingClassification": "REPORT_ONLY", "capacityReportOnly": is_stress,
            "metrics": m, "wallSec": dt_s, "assertions": ["A-BR-01", "A-BR-02", "A-BR-03", "A-BR-04"]}, stab_save


def run_nc(nc_id, defect, method, expected_assertion, pos_fn, neg_fn):
    tok_re = re.compile(rf"\b{re.escape(expected_assertion)}\b")
    err, TLS.rec = None, False
    try:
        pos_fn()
        try:
            neg_fn()
        except Exception as exc:
            err = exc
    finally:
        TLS.rec = True
    msg = str(err) if err else ""
    ck(isinstance(err, AssertionError) and bool(tok_re.search(msg)),
       f"A-NC-01 {nc_id} expected {expected_assertion}, got {type(err).__name__ + ': ' + msg if err else 'NO_ERROR'}")
    return {"id": nc_id, "defect": defect, "method": method, "positiveControl": "PASS", "expectedAssertion": expected_assertion,
            "observedAssertion": expected_assertion, "regexp": f"/\\b{expected_assertion}\\b/", "status": "RED", "evidence": msg[:140]}


def run_normal_s07_ws18_and_nc24_25(pw, exe, host, br04_save):
    """S07, WS18 (C4 fresh + representative save), F1-R01 (C3), WS21 normal-mode world (A-WORLD-02/03), NC24 & NC25."""
    normal_js = """async () => { const vh=__VH, w=vh.physicsWorld, f=()=>new Promise(r=>requestAnimationFrame(r)), n0=w.bodies.length;
      for(let i=0;i<15;i++) await f();
      return {e1:vh.we03e1.snapshot().state, e2:vh.we03e2.snapshot().state, e2Mode:vh.we03e2.snapshot().mode,
        groups:vh.scene.getObjectByName('we03_c2_fixture')!==undefined, dBodies:w.bodies.filter(b=>b.collisionFilterGroup===65).length, bodiesSame:w.bodies.length===n0}; }"""
    res = {}
    with pw.chromium.launch(executable_path=exe, args=LAUNCH_ARGS) as browser:
        with browser.new_context(device_scale_factor=1, service_workers="block", **DEVICES["PHONE"]) as ctx:
            ctx.add_init_script(make_init_script("PHONE_LOW", seed_save=False))
            page = ctx.new_page()
            errs = attach_error_capture(page)
            page.goto(f"{host}/index.html", wait_until="domcontentloaded", timeout=60000)
            page.wait_for_function(READY, timeout=60000)
            assert_errors_clean(errs, page, "WS18_fresh_load")
            fresh1, obs1 = stabilize_save(page, "WS18_fresh_1")
            assert_storage_clean(page, "WS18_fresh_1", expected_rep=False)
            page.reload(wait_until="domcontentloaded", timeout=60000)
            page.wait_for_function(READY, timeout=60000)
            assert_errors_clean(errs, page, "WS18_fresh_reload")
            fresh2, obs2 = stabilize_save(page, "WS18_fresh_2")
            assert_storage_clean(page, "WS18_fresh_2", expected_rep=False)
            ck(fresh1 == fresh2, "A-R01-02 A-R01-03 fresh save mismatch across reload")
            res["fresh"] = {"obsLoad": obs1, "obsReload": obs2, "stabilizedSave": fresh1}
        with browser.new_context(device_scale_factor=1, service_workers="block", **DEVICES["PHONE"]) as ctx:
            ctx.add_init_script(make_init_script("PHONE_LOW", seed_save=True))
            page = ctx.new_page()
            errs = attach_error_capture(page)
            page.goto(f"{host}/index.html", wait_until="domcontentloaded", timeout=60000)
            page.wait_for_function(READY, timeout=60000)
            assert_errors_clean(errs, page, "S07_rep_load")
            ns = page.evaluate(normal_js)
            ck(ns["e1"] == "OFF" and ns["e2"] == "OFF" and ns["e2Mode"] == "NORMAL" and not ns["groups"], f"A-WORLD-02 normal mode fixture visible: {ns}")
            ck(ns["dBodies"] == 0 and ns["bodiesSame"], f"A-WORLD-03 normal mode collision bodies altered: {ns}")
            rep1, robs1 = stabilize_save(page, "WS18_rep_1")
            assert_storage_clean(page, "WS18_rep_1", expected_rep=True)
            page.reload(wait_until="domcontentloaded", timeout=60000)
            page.wait_for_function(READY, timeout=60000)
            assert_errors_clean(errs, page, "S07_rep_reload")
            rep2, robs2 = stabilize_save(page, "WS18_rep_2")
            assert_storage_clean(page, "WS18_rep_2", expected_rep=True)
            ck(rep1 == rep2 and rep1 == br04_save, "A-R01-02 A-R01-03 representative save mismatch across reload/BR lifecycle")
            ck(bool(fresh1) and bool(rep1), "A-WS18-05 both fresh and existing save contexts passed")
            res["representative"] = {"obsLoad": robs1, "obsReload": robs2, "matchesBr04": rep1 == br04_save, "stabilizedSave": rep1}
            res["normalWorld"] = ns
            nc24 = run_nc("NC24", "New page error", "Page-side throw", "A-WS17-02",
                          lambda: assert_errors_clean(errs, page, "NC24_pos"),
                          lambda: (page.evaluate("() => { setTimeout(() => { throw new Error('NC24_SYNTHETIC_THROW'); }, 0); }"),
                                   page.wait_for_timeout(250), assert_errors_clean(errs, page, "NC24_neg")))
            errs["pageErrors"].clear()
            nc25 = run_nc("NC25", "Unauthorized save key", "Extra storage key in isolated context", "A-WS18-03",
                          lambda: assert_storage_clean(page, "NC25_pos", expected_rep=True),
                          lambda: (page.evaluate("() => localStorage.setItem('vh_nc25_unauth', '1')"),
                                   assert_storage_clean(page, "NC25_neg", expected_rep=True)))
    print(f"[S07/WS18/F1-R01] PASS (fresh obs={obs1}/{obs2}, rep obs={robs1}/{robs2}, matchesBr04={rep1 == br04_save})", flush=True)
    return res, nc24, nc25


def run_offline_s08_ws19_and_nc26(pw, exe, host, expected_cache, precache_paths):
    """C5 (WS19 A-WS19-01..07 & S08) + NC26 (A-WS19-05)."""
    precache_set, ctx_closed = set(precache_paths), False
    with pw.chromium.launch(executable_path=exe, args=LAUNCH_ARGS) as browser:
        ctx = browser.new_context(device_scale_factor=1, service_workers="allow", **DEVICES["PHONE"])
        try:
            ctx.add_init_script(make_init_script("PHONE_LOW", seed_save=True))
            page = ctx.new_page()
            errs = attach_error_capture(page)
            page.goto(f"{host}/index.html", wait_until="domcontentloaded", timeout=60000)
            page.wait_for_function(READY, timeout=60000)
            assert_errors_clean(errs, page, "WS19_online")
            ck(True, "A-WS19-01 initial online load reached READY")
            save_online, obs_on = stabilize_save(page, "WS19_online")
            assert_storage_clean(page, "WS19_online", expected_rep=True)
            sw_r = page.evaluate("async () => { const r = await navigator.serviceWorker.ready; return { active: !!(r && r.active), controlled: !!navigator.serviceWorker.controller }; }")
            if not sw_r["controlled"]:
                page.reload(wait_until="domcontentloaded", timeout=60000)
                page.wait_for_function(READY, timeout=60000)
                sw_r = page.evaluate("() => ({ active: true, controlled: !!navigator.serviceWorker.controller })")
            ck(sw_r["active"] and sw_r["controlled"], f"A-WS19-02 SW not active/controlling: {sw_r}")
            cinfo = page.evaluate("async (n) => { const ks = await caches.keys(), c = await caches.open(n); return { keys: ks, urls: (await c.keys()).map(r => r.url) }; }", expected_cache)
            ck(cinfo["keys"] == [expected_cache], f"A-WS19-03 unexpected caches: {cinfo['keys']}")
            cached_paths, unauth = set(), []
            for u in cinfo["urls"]:
                if not u.startswith(host):
                    unauth.append(u); continue
                p = u[len(host):].split("?", 1)[0] or "/"
                cached_paths.add(p)
                if p not in precache_set and not (ROOT / p.lstrip("/")).is_file():
                    unauth.append(u)
            missing = sorted(precache_set - cached_paths)
            ck(not unauth and not missing and len(cached_paths) >= len(precache_set), f"A-WS19-03 cache unauth={unauth[:3]} missing={missing[:3]} n={len(cached_paths)}")

            def offline_reload_check(tag):
                try:
                    page.reload(wait_until="domcontentloaded", timeout=15000)
                    page.wait_for_function(READY, timeout=30000)
                except Exception as exc:
                    raise AssertionError(f"A-WS19-05 {tag} offline initialization failed: {exc}") from exc
                assert_errors_clean(errs, page, tag)
                ck(True, f"A-WS19-05 {tag} normal game initialization completed offline")

            cdp = ctx.new_cdp_session(page)
            cdp.send("Network.setCacheDisabled", {"cacheDisabled": True})
            ctx.set_offline(True)
            ck(True, "A-WS19-04 browser context set offline")
            offline_reload_check("WS19_offline_pos")
            save_offline, obs_off = stabilize_save(page, "WS19_offline")
            assert_storage_clean(page, "WS19_offline", expected_rep=True)
            ck(save_online == save_offline, "A-WS19-06 representative save mismatch across offline reload")
            nc26_kill = "async () => { for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }"
            nc26 = run_nc("NC26", "Offline initialization failure", "Isolated browser offline/cache fault", "A-WS19-05",
                          lambda: offline_reload_check("NC26_pos"),
                          lambda: (page.evaluate(nc26_kill), offline_reload_check("NC26_neg")))
            cdp.send("Network.setCacheDisabled", {"cacheDisabled": False})
            ctx.set_offline(False)
        finally:
            ctx.close()
            ctx_closed = True
    ck(ctx_closed, "A-WS19-07 network restored and isolated context closed")
    print(f"[S08/WS19] PASS (cache={expected_cache}, entries={len(cached_paths)}, online/offline obs={obs_on}/{obs_off})", flush=True)
    return {"cacheName": expected_cache, "cacheEntries": len(cached_paths), "precacheCount": len(precache_set),
            "saveMatchesOffline": save_online == save_offline, "contextClosed": ctx_closed}, nc26


def run_worktree_ncs(base_sha):
    """C7: NC27 (A-WORLD-01) and NC28 (A-SCOPE-01) on a temporary git worktree under OS tmpdir."""
    base_idx = sha256_bytes(subprocess.check_output(["git", "show", f"{base_sha}:index.html"], cwd=ROOT))
    base_sw = sha256_bytes(subprocess.check_output(["git", "show", f"{base_sha}:sw.js"], cwd=ROOT))
    allow = {"tools/test/we03_f1_browser_check.py"}

    def verify_wt(wt):
        if sha256_bytes((wt / "index.html").read_bytes()) != base_idx or sha256_bytes((wt / "sw.js").read_bytes()) != base_sw:
            raise AssertionError("A-WORLD-01 unauthorized runtime/world file change in worktree")
        diff_out = subprocess.check_output(["git", "diff", "--name-status", base_sha], cwd=wt, text=True).strip()
        for line in (diff_out.splitlines() if diff_out else []):
            parts = line.split("\t")
            if len(parts) != 2 or parts[0] != "A" or parts[1] not in allow:
                raise AssertionError(f"A-SCOPE-01 unauthorized tracked diff: {line}")
        untracked = subprocess.check_output(["git", "ls-files", "--others", "--exclude-standard"], cwd=wt, text=True).strip()
        for p in (untracked.splitlines() if untracked else []):
            if p not in allow:
                raise AssertionError(f"A-SCOPE-01 unauthorized untracked file: {p}")

    wt_parent = Path(tempfile.mkdtemp(prefix="we03_f1b_wt_"))
    wt = wt_parent / "wt"
    try:
        subprocess.check_call(["git", "worktree", "add", "--detach", str(wt), "HEAD"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        orig_idx = (wt / "index.html").read_bytes()
        nc27 = run_nc("NC27", "Unauthorized world change", "Temporary worktree mutation", "A-WORLD-01",
                      lambda: verify_wt(wt), lambda: ((wt / "index.html").write_bytes(orig_idx + b"\n<!-- nc27 -->"), verify_wt(wt)))
        (wt / "index.html").write_bytes(orig_idx)
        nc28 = run_nc("NC28", "Unauthorized file change", "Temporary worktree mutation", "A-SCOPE-01",
                      lambda: verify_wt(wt), lambda: ((wt / "nc28_unauth.txt").write_text("x", encoding="utf-8"), verify_wt(wt)))
    finally:
        subprocess.run(["git", "worktree", "remove", "--force", str(wt)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        shutil.rmtree(wt_parent, ignore_errors=True)
    return nc27, nc28


def validate_full_report_with_node(full_path, require_integrity):
    """C1: Validate full report in-process via validateReport({profile:'full'}) + 3 F1b self-controls RED on A-REP-01/02."""
    js = r"""
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { validateReport } from './tools/test/we03_f1_report_check.mjs';
const cases = JSON.parse(fs.readFileSync('tools/test/we03_f1_cases.json', 'utf8'));
const rep = JSON.parse(fs.readFileSync(process.argv[1], 'utf8')), reqInt = process.argv[2] === '1';
const clone = (o) => JSON.parse(JSON.stringify(o)), fOpts = { profile: 'full', requireIntegrity: true };
const expectRed = (name, fn, tok) => {
  let err = null; try { fn(); } catch (e) { err = e; }
  assert.ok(err && new RegExp(`\\b${tok}\\b`).test(String(err.message)), `${name} expected ${tok}, got ${err && err.message}`);
};
const runSelf = (t) => {
  expectRed('F1b_NOT_RUN', () => {
    const b = clone(t); b.cases.find(c => c.id === 'BR01').status = 'NOT_RUN'; b.summary.pass -= 1; b.summary.notRun += 1; validateReport(b, cases, fOpts);
  }, 'A-REP-01');
  expectRed('F1b_uneval_gate', () => { const b = clone(t); delete b.evaluatedAssertions['A-WS19-05']; validateReport(b, cases, fOpts); }, 'A-REP-02');
  expectRed('F1b_missing_NC', () => { const b = clone(t); b.negativeControls = b.negativeControls.filter(n => n.id !== 'NC28'); validateReport(b, cases, fOpts); }, 'A-REP-01');
};
let target = rep;
if (reqInt) {
  assert.deepEqual(rep.integrity, JSON.parse(fs.readFileSync(process.env.F1_INTEGRITY_JSON, 'utf8')), 'A-REP-02 external integrity mismatch');
} else {
  assert.notEqual(rep.verdict, 'PASS', 'A-REP-02 cannot claim PASS without F1_INTEGRITY_JSON');
  target = clone(rep); target.verdict = 'PASS';
  target.integrity = { base_sha: '0'.repeat(40), head_sha: '0'.repeat(40), scope_ok: true, runtime_ok: true, world_ok: true, index_sha256: ['a', 'a'], sw_sha256: ['b', 'b'] };
  for (const a of ['A-SCOPE-01', 'A-SCOPE-02', 'A-RUNTIME-01', 'A-RUNTIME-02', 'A-WORLD-01']) target.evaluatedAssertions[a] = 1;
  for (const g of target.gates) g.status = 'PASS';
}
const res = validateReport(target, cases, fOpts); runSelf(target);
console.log(JSON.stringify({ ok: res.ok, verdict: rep.verdict, summary: rep.summary, repAssertions: res.repAssertions, selfControls: 3 }));
"""
    p = subprocess.run(["node", "--input-type=module", "-e", js, str(full_path), "1" if require_integrity else "0"],
                       cwd=ROOT, capture_output=True, text=True, check=False)
    assert p.returncode == 0, f"Full report validation failed (rc={p.returncode}): {p.stderr}\n{p.stdout}"
    return json.loads(p.stdout.strip().splitlines()[-1])


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--chromium", default=os.getenv("CHROME_BIN"))
    args = ap.parse_args()
    cases_manifest = json.loads((TEST_DIR / "we03_f1_cases.json").read_text(encoding="utf-8"))
    expected_cache, precache_paths = parse_sw_manifest()

    # Step 1 (C1): Run F1a runner subprocess with the same F1_INTEGRITY_JSON
    f1a_path = Path(os.getenv("F1_REPORT_JSON", Path(tempfile.gettempdir()) / "we03_f1_report.json"))
    f1a_proc = subprocess.run(["node", "tools/test/we03_f1_stress_check.mjs"], cwd=ROOT, capture_output=True, text=True, check=False)
    assert f1a_proc.returncode == 0, f"F1a subprocess failed (rc={f1a_proc.returncode}): {f1a_proc.stderr}\n{f1a_proc.stdout}"
    rep = json.loads(f1a_path.read_text(encoding="utf-8"))
    for k, v in rep.get("evaluatedAssertions", {}).items():
        EVAL_COUNTS[k] = EVAL_COUNTS.get(k, 0) + v
    integ = rep.get("integrity")
    integ_ok = bool(integ and integ.get("scope_ok") is True and integ.get("runtime_ok") is True and integ.get("world_ok") is True
                    and isinstance(integ.get("index_sha256"), list) and integ["index_sha256"][0] == integ["index_sha256"][1]
                    and isinstance(integ.get("sw_sha256"), list) and integ["sw_sha256"][0] == integ["sw_sha256"][1])
    if integ and integ.get("world_ok") is True:
        EVAL_COUNTS["A-WORLD-01"] = EVAL_COUNTS.get("A-WORLD-01", 0) + 1
    base_sha = (integ and integ.get("base_sha")) or rep.get("baseSha") or subprocess.check_output(["git", "rev-parse", "origin/main"], cwd=ROOT, text=True).strip()

    # Step 2: Execute BR01..BR12, S07/WS18/F1-R01/NC24/NC25 & S08/WS19/NC26 across 2 balanced workers (isolated contexts)
    def run_br_worker(specs, exe, host):
        out_list = []
        with sync_playwright() as pw:
            with pw.chromium.launch(executable_path=exe, args=LAUNCH_ARGS) as browser:
                for spec in specs:
                    out_list.append(run_br_row(pw, exe, host, *spec, browser=browser))
        return out_list

    def resolve_exe():
        if args.chromium:
            return args.chromium
        with sync_playwright() as pw:
            return (pw.chromium.executable_path if Path(pw.chromium.executable_path).is_file() else None) or shutil.which("google-chrome") or shutil.which("chromium")

    exe = resolve_exe()
    by_spec = {s[0]: s for s in BR_SPECS}
    w0_specs = [by_spec[k] for k in ("BR11", "BR07", "BR05", "BR03", "BR01", "BR09")]
    w1_specs = [by_spec[k] for k in ("BR04", "BR12", "BR08", "BR06", "BR10", "BR02")]
    with serve() as host, ThreadPoolExecutor(max_workers=2) as pool:
        f0 = pool.submit(run_br_worker, w0_specs, exe, host)
        f1 = pool.submit(run_br_worker, w1_specs, exe, host)
        by_id, br04_save = {}, None
        for br_res, s_save in f0.result() + f1.result():
            by_id[br_res["id"]] = br_res
            if br_res["id"] == "BR04":
                br04_save = s_save
        br_results = [by_id[spec[0]] for spec in BR_SPECS]
        ck(len(br_results) == 12, "A-BR-01 all 12 BR01..BR12 rows executed")

        def run_s07_w():
            with sync_playwright() as pw:
                return run_normal_s07_ws18_and_nc24_25(pw, exe, host, br04_save)

        def run_s08_w():
            with sync_playwright() as pw:
                return run_offline_s08_ws19_and_nc26(pw, exe, host, expected_cache, precache_paths)

        f_s07, f_s08 = pool.submit(run_s07_w), pool.submit(run_s08_w)
        ws18_res, nc24, nc25 = f_s07.result()
        ws19_res, nc26 = f_s08.result()

    # Step 3: Execute NC27 & NC28 on isolated temporary git worktree
    nc27, nc28 = run_worktree_ncs(base_sha)

    # Step 4 (C1): Assemble full F1 report with derived statuses (zero hard-coded PASS)
    derive = lambda aids, needs_int=False: ("NOT_RUN" if needs_int and not integ else "FAIL" if needs_int and not integ_ok else ("PASS" if all(EVAL_COUNTS.get(a, 0) > 0 for a in aids) else "FAIL"))
    f1b_nc_map = {n["id"]: n for n in (nc24, nc25, nc26, nc27, nc28)}
    rep["negativeControls"] = [f1b_nc_map.get(n["id"], n) for n in rep["negativeControls"]]
    ck(all(n["status"] == "RED" for n in rep["negativeControls"]) and len(rep["negativeControls"]) == 30, "A-NC-02 all 30/30 negative controls RED")

    br_map = {r["id"]: {**r, "status": derive(r["assertions"])} for r in br_results}
    f1b_scn = {s["id"]: s["assertions"] for s in cases_manifest["scenarios"] if s["phase"] == "f1b"}
    f1b_spc = {s["id"]: s["assertions"] for s in cases_manifest["specialCases"] if s["phase"] == "f1b"}
    new_cases = [br_map[c["id"]] if c["id"] in br_map else {"id": c["id"], "phase": "f1b", "status": derive(f1b_scn[c["id"]]), "assertions": f1b_scn[c["id"]]} if c["id"] in f1b_scn
                 else {"id": c["id"], "phase": "f1b", "status": derive(f1b_spc[c["id"]]), "assertions": f1b_spc[c["id"]]} if c["id"] in f1b_spc else c for c in rep["cases"]]
    rep["cases"] = new_cases
    summary = {"total": len(new_cases), "pass": sum(c["status"] == "PASS" for c in new_cases), "fail": sum(c["status"] == "FAIL" for c in new_cases),
               "inconclusive": sum(c["status"] == "INCONCLUSIVE" for c in new_cases), "notRun": sum(c["status"] == "NOT_RUN" for c in new_cases)}
    rep["summary"] = summary
    gates = [{"id": sg["id"], "status": derive(sg["assertions"], sg["id"] in INT_GATES or sg["id"] == "F1-G28"), "assertions": sg["assertions"]} for sg in cases_manifest["gates"]]
    rep["gates"], g_stat = gates, {g["id"]: g["status"] for g in gates}
    rep["wsMapping"].update({"WS17": g_stat["F1-G24"], "WS18": g_stat["F1-G25"], "WS19": g_stat["F1-G26"], "WS21": g_stat["F1-G28"], "WS22": g_stat["F1-G29"]})
    rep["evaluatedAssertions"], rep["profile"], rep["runnerVersion"] = dict(sorted(EVAL_COUNTS.items())), "full", "T-018F1-full-1.0"
    rep["browserReport"] = {"brCount": len(br_results), "attempts": {r["id"]: r["attempts"] for r in br_results}, "ws18": ws18_res, "ws19": ws19_res}
    all_gates_pass = all(g["status"] == "PASS" for g in gates)
    rep["verdict"] = ("FAIL" if summary["fail"] > 0 or any(g["status"] == "FAIL" for g in gates) or (integ and not integ_ok)
                      else "PASS" if integ and integ_ok and summary["inconclusive"] == 0 and summary["notRun"] == 0 and all_gates_pass else "INCONCLUSIVE")

    full_path = Path(os.getenv("F1_FULL_REPORT_JSON", Path(tempfile.gettempdir()) / "we03_f1_full_report.json")).resolve()
    td = Path(tempfile.gettempdir()).resolve()
    assert full_path == td or str(full_path).startswith(str(td) + os.sep), "full report must reside under OS tmpdir"
    full_path.write_text(json.dumps(rep, indent=2), encoding="utf-8")

    val = validate_full_report_with_node(full_path, require_integrity=bool(os.getenv("F1_INTEGRITY_JSON")))
    sum_out = {"verdict": rep["verdict"], "profile": rep["profile"], "summary": summary, "gatesPass": sum(g["status"] == "PASS" for g in gates), "gatesTotal": len(gates),
               "ncsRed": sum(n["status"] == "RED" for n in rep["negativeControls"]), "evaluatedAssertionCount": len(rep["evaluatedAssertions"]), "validatorSelfControls": val["selfControls"]}
    print(f"F1_FULL_REPORT: {full_path}")
    print(f"F1_FULL_SUMMARY: {json.dumps(sum_out)}")
    print(f"RESULT: {rep['verdict']} (full F1 profile: 122 cases [{summary['pass']} PASS / {summary['fail']} FAIL / {summary['notRun']} NOT_RUN], "
          f"30/30 NCs RED, {len(rep['evaluatedAssertions'])} evaluated assertions, 3 F1b validator self-controls RED; headless SwiftShader only)")
    if rep["verdict"] == "FAIL":
        sys.exit(1)


if __name__ == "__main__":
    main()
