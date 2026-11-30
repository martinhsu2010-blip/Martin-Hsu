import json, sys, time
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); base = W.serve("/home/claude/c2pr")
JS = r"""async () => { const V=__VH, T=V.THREE, R=V.renderer, C=V.camera;
 for (let i=0;i<600 && V.we03c2.snapshot().state==='INITIALIZING';i++) await new Promise(r=>setTimeout(r,50));
 const grp=V.scene.getObjectByName('we03_c2_fixture'); C.position.set(80,140,800); C.lookAt(80,0,1000); C.updateMatrixWorld(); C.updateProjectionMatrix();
 const fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse));
 let vis=0, sum=0; grp.updateMatrixWorld(true);
 for (const m of grp.children) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const s=m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld); if (fr.intersectsSphere(s)) { vis++; sum+=m.geometry.index.count/3; } }
 const passes=[]; const orig=R.render.bind(R);
 const ai=R.info.autoReset; R.info.autoReset=false;
 const meas=(on)=>{ if(!on) V.scene.remove(grp); else V.scene.add(grp); R.info.reset(); R.render(V.scene,C); return {calls:R.info.render.calls,tri:R.info.render.triangles}; };
 const off=meas(false), on=meas(true); R.info.autoReset=ai;
 const sm=R.shadowMap; 
 let trans=[]; V.scene.traverse(o=>{ if(o.material){ const ms=Array.isArray(o.material)?o.material:[o.material]; for(const mm of ms) if(mm.transmission>0) trans.push(o.name||o.type); } });
 const s2=new T.Scene(); const one=grp.children[0]; s2.add(one.clone()); R.info.reset(); R.render(s2,C); const alone={calls:R.info.render.calls};
 return {trans:trans.slice(0,5), transCount:trans.length, alone, vis, sumGeomTri:sum, off, on, added:on.tri-off.tri, shadowEnabled:sm.enabled, shadowAuto:sm.autoUpdate, castShadow:grp.children.some(m=>m.castShadow), side:grp.children[0].material.side, wire:grp.children[0].material.wireframe};
}"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, base + "/index.html?we03test=120&we03lod=0&z=", "TABLET_MED")
    print(json.dumps(page.evaluate(JS))); b.close()
