import sys, json
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
H = W.load_harness(); url = W.serve(W.REPO)
JS = """() => { const vh=__VH, T=vh.THREE, out={};
 const reg=vh.we03c1.createAssetRegistry({three:T, clock:(()=>{let t=0;return()=>++t;})(), cacheLimits:{maxRecords:0,maxBytes:0}});
 const gd={}; for (const l of [0,1,2]) { const t0=performance.now(); gd[l]=vh.we03c2.buildPrototypeGeometryData('R02', l); out['buildMs'+l]=+(performance.now()-t0).toFixed(1); out['tri'+l]=gd[l].indices.length/3; }
 const acq=(l)=>reg.acquire({key:`GEOMETRY:we03c3/R02-mesh@1#lod${l}`, type:'GEOMETRY', descriptor:{variant:'lod'+l, proto:'R02'}, cachePolicy:'TRANSIENT',
   factory:(m)=>{ const g=m.geometry(), d=gd[l]; g.setAttribute('position',m.attribute(d.positions,3)); g.setAttribute('normal',m.attribute(d.normals,3)); g.setAttribute('uv',m.attribute(d.uvs,2)); g.setIndex(m.attribute(d.indices,1)); return g; }});
 const a2=acq(2), mesh=new T.Mesh(a2.resource, new T.MeshLambertMaterial()); vh.scene.add(mesh); mesh.position.set(-60,5,-40);
 let disposed=0; a2.resource.addEventListener('dispose',()=>disposed++);
 vh.renderer.render(vh.scene, vh.camera);
 const a1=acq(1); mesh.geometry=a1.resource; const rel=reg.release(a2.handle); out.releaseOld=rel&&rel.accepted!==undefined?rel.accepted:rel; out.oldDisposedAfterSwap=disposed;
 vh.renderer.render(vh.scene, vh.camera); out.renderOk=true; out.meshGeomIsNew=mesh.geometry===a1.resource;
 out.snap=reg.snapshot? (({records,handles})=>({records,handles}))(reg.snapshot()) : null;
 vh.scene.remove(mesh); reg.release(a1.handle); out.final=reg.snapshot? (({records,handles})=>({records,handles}))(reg.snapshot()):null;
 out.c3keys=Object.keys(vh.we03c3); out.c4=!!vh.we03c4; out.c3snap=vh.we03c3.snapshot(); return out; }"""
with sync_playwright() as pw:
    b = W.launch(pw); ctx, page, errs = W.open_game(H, b, url, "PHONE_MED")
    print(json.dumps(page.evaluate(JS)), errs[:2]); b.close()
