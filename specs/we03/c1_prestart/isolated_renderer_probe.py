# T-018C1 pre-start audit probe (Claude scratch): isolated WebGLRenderer inside the game page.
import json, sys
from pathlib import Path
REPO = Path(sys.argv[1]); sys.path.insert(0, str(REPO / "tools/we03"))
import we03_baseline as W
from playwright.sync_api import sync_playwright
JS = r"""() => {
 const V=__VH, T=V.THREE, R=V.renderer, atlas=V.WORLD.showcaseSiteA.atlas;
 const g0={...R.info.memory}, a0={v:atlas.version, s:atlas.source&&atlas.source.uuid};
 const cv=document.createElement('canvas'); cv.width=cv.height=64;
 const r=new T.WebGLRenderer({canvas:cv}); r.setSize(64,64,false);
 const sc=new T.Scene(), cam=new T.PerspectiveCamera(50,1,0.1,100); cam.position.z=3;
 const m0={...r.info.memory};
 const geo=new T.BoxGeometry(1,1,1);
 const tex=new T.DataTexture(new Uint8Array(16*16*4).fill(200),16,16,T.RGBAFormat,T.UnsignedByteType); tex.needsUpdate=true;
 const mats=[new T.MeshBasicMaterial({map:tex}), new T.MeshStandardMaterial({map:tex})];
 let disp=0; [geo,tex,...mats].forEach(o=>o.addEventListener('dispose',()=>disp++));
 for (let i=0;i<4;i++){const m=new T.Mesh(geo,mats[i%2]); m.position.x=i-1.5; sc.add(m);}
 r.render(sc,cam); const m1={...r.info.memory}, prog1=r.info.programs.length;
 sc.clear(); geo.dispose(); tex.dispose(); mats.forEach(m=>m.dispose()); r.render(sc,cam);
 const m2={...r.info.memory};
 // 100 cycles
 for(let k=0;k<100;k++){const g=new T.BoxGeometry(),t=new T.DataTexture(new Uint8Array(4),1,1);t.needsUpdate=true;const mt=new T.MeshBasicMaterial({map:t});sc.add(new T.Mesh(g,mt));r.render(sc,cam);sc.clear();g.dispose();t.dispose();mt.dispose();r.render(sc,cam);}
 const m3={...r.info.memory};
 r.dispose(); r.forceContextLoss();
 return {rev:T.REVISION, isolatedBefore:m0, afterRender:m1, programs:prog1, afterDispose:m2, after100:m3, disposeEvents:disp,
   gameBefore:g0, gameAfter:{...R.info.memory}, atlasSame: atlas===V.WORLD.showcaseSiteA.atlas && atlas.version===a0.v && (atlas.source&&atlas.source.uuid)===a0.s,
   gl:(()=>{const d=R.getContext().getExtension('WEBGL_debug_renderer_info');return d?R.getContext().getParameter(d.UNMASKED_RENDERER_WEBGL):null})()};
}"""
H = W.load_harness(); url = W.serve(REPO); out = {}
with sync_playwright() as pw:
    for preset in sys.argv[2].split(","):
        b = W.launch(pw); ctx, page, errs, ms, ph = W.open_page(H, b, url, preset)
        out[preset] = page.evaluate(JS); out[preset]["pageErrors"] = errs; out[preset]["phDone"] = ph
        b.close()
print(json.dumps(out, indent=1))
