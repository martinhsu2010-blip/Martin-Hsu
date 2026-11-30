# T-018C2b pre-start (Claude scratch): own-property renderer.render wrapper on direct and PostFX paths, nested Water calls, restore identity.
import json, sys
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
JS = r"""() => { const V=__VH, R=V.renderer, cam=V.camera, proto=R.render, desc0=Object.getOwnPropertyDescriptor(R,'render');
 const before={own:Object.prototype.hasOwnProperty.call(R,'render'), same:R.render===proto};
 const log={main:0,nested:0,otherTop:0,cams:new Set()}; let depth=0;
 const P=cam.position.clone(), Q=cam.quaternion.clone();
 R.render=function(scene,c){ const top=depth===0; depth++; let saved=null;
   try{ if(top&&c===cam){ log.main++; saved=[cam.position.clone(),cam.quaternion.clone()]; cam.position.set(80,8,1000); cam.lookAt(80,6,1040); cam.updateMatrixWorld(); }
        else if(top) log.otherTop++; else { log.nested++; log.cams.add(c&&c.type); }
        return proto.call(this,scene,c);
   } finally { depth--; if(saved){ cam.position.copy(saved[0]); cam.quaternion.copy(saved[1]); cam.updateMatrixWorld(); } } };
 const usePost=!!V.STATE.usePostFX; const t0=performance.now();
 for(let i=0;i<3;i++){ window.__animate(t0+33*(i+1)); }
 const restored='per-frame restore in finally (camera is re-posed by the game every frame)';
 R.render=proto; const d1=Object.getOwnPropertyDescriptor(R,'render'); const after={own:Object.prototype.hasOwnProperty.call(R,'render'), same:R.render===proto, descSame:!!desc0&&d1.writable===desc0.writable&&d1.enumerable===desc0.enumerable&&d1.configurable===desc0.configurable};
 return {preset:V.STATE.quality, usePost, before, log:{...log,cams:[...log.cams]}, restored, after}; }"""
H = W.load_harness(); url = W.serve("/home/claude/martin-hsu"); out = []
with sync_playwright() as pw:
    for preset in ("PHONE_LOW", "PHONE_MED", "DESKTOP_HIGH"):
        b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url, preset)
        out.append({"preset": preset, **page.evaluate(JS), "errors": errs[:2]}); b.close()
print(json.dumps(out))
