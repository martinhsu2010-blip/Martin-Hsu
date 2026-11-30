# Claude independent T-018C2a test-mode probe: activation, READY, render cost at a fixed view over B1, teardown to baseline, fail-closed flags.
import json, sys, time
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); base = W.serve("/home/claude/c2pr"); out = {}
VIEW = r"""async () => { const V=__VH, R=V.renderer, C=V.camera;
  const snap=()=>JSON.parse(JSON.stringify(V.we03c2.snapshot()));
  for (let i=0;i<600 && V.we03c2.snapshot().state==='INITIALIZING';i++) await new Promise(r=>setTimeout(r,50));
  const s1=snap(); const grp=V.scene.getObjectByName('we03_c2_fixture');
  C.position.set(80,140,800); C.lookAt(80,0,1000); C.updateMatrixWorld();
  const ai=R.info.autoReset; R.info.autoReset=false; R.info.reset(); V.scene.remove(grp); R.render(V.scene,C); const off={calls:R.info.render.calls,tri:R.info.render.triangles};
  V.scene.add(grp); R.info.reset(); R.render(V.scene,C); const on={calls:R.info.render.calls,tri:R.info.render.triangles}; R.info.autoReset=ai;
  const memReady={...R.info.memory}; const td=V.we03c2.teardown('PROBE'); R.render(V.scene,C);
  return {ready:s1.state, init:s1.initDurationMs, meshes:s1.fixtureMeshCount, byProto:s1.objectsByPrototype, analytic:s1.analyticResidentTriangles, texBytes:s1.estimatedTextureBytes,
    fixtureView:{off,on,addedCalls:on.calls-off.calls,addedTri:on.tri-off.tri}, memReady, memAfter:{...R.info.memory}, teardown:td, after:snap(), groupLeft:!!V.scene.getObjectByName('we03_c2_fixture')}; }"""
FLAG = r"""() => { const s=__VH.we03c2.snapshot(); return {state:s.state, mode:s.mode, err:s.lastError, group:!!__VH.scene.getObjectByName('we03_c2_fixture'), rafActive:s.rafActive}; }"""
with sync_playwright() as pw:
    for preset, q in (("TABLET_MED", "we03test=120&we03lod=0"), ("DESKTOP_HIGH", "we03test=120&we03lod=0"), ("PHONE_LOW", "we03test=57&we03lod=2")):
        b = W.launch(pw); ctx, page, errs = W.open_game(H, b, base + "/index.html?" + q + "&z=", preset)
        out[preset + " " + q] = page.evaluate(VIEW); out[preset + " " + q]["errors"] = errs[:3]; b.close()
    for q in ("", "we03test=50", "we03test=40&we03test=40", "we03lod=1", "we03test=40&we03lod=3"):
        b = W.launch(pw); ctx, page, errs = W.open_game(H, b, base + "/index.html?" + q + "&z=", "TABLET_MED"); time.sleep(2)
        out["flag[" + q + "]"] = page.evaluate(FLAG); b.close()
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, base + "/index.html?we03test=40&z=", "IGPU_MED"); time.sleep(2)
    out["unsupported IGPU_MED"] = page.evaluate(FLAG); b.close()
json.dump(out, open("/home/claude/c2rev/testmode.json", "w"), indent=1)
for k, v in out.items():
    print(k, json.dumps({x: v.get(x) for x in ("ready", "init", "meshes", "analytic", "texBytes", "fixtureView", "state", "err", "group")})[:400])
