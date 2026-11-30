# T-018C2a pre-start (Claude scratch): WebGL2, R8 mask as aoMap + RGBA8 atlas through C1 in the game renderer; cleanup to baseline.
import json, sys
sys.path.insert(0, "/home/claude/martin-hsu/tools/we03")
import we03_baseline as W
from playwright.sync_api import sync_playwright
JS = r"""async () => {
 const V=__VH, T=V.THREE, R=V.renderer, gl=R.getContext();
 const reg=V.we03c1.createAssetRegistry({three:T, clock:()=>performance.now()});
 const mk=(fmt,w,h,ch)=>(m)=>{const t=m.texture('DataTexture',new Uint8Array(w*h*ch).fill(128),w,h,fmt,T.UnsignedByteType);
   Object.assign(t,{colorSpace:T.NoColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,flipY:false,needsUpdate:true});return t;};
 const td=(fmt,w,h)=>({width:w,height:h,format:fmt,type:T.UnsignedByteType,colorSpace:T.NoColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,flipY:false});
 const at=reg.acquire({key:'TEXTURE:c2pre/atlas@1',type:'TEXTURE',descriptor:td(T.RGBAFormat,1024,1024),factory:mk(T.RGBAFormat,1024,1024,4)});
 const mk8=reg.acquire({key:'TEXTURE:c2pre/mask@1',type:'TEXTURE',descriptor:td(T.RedFormat,512,512),factory:mk(T.RedFormat,512,512,1)});
 const mat=reg.acquire({key:'MATERIAL:c2pre/m@1',type:'MATERIAL',descriptor:{kind:'MeshLambertMaterial',textures:{map:'TEXTURE:c2pre/atlas@1',aoMap:'TEXTURE:c2pre/mask@1'}},deps:{map:at.handle,aoMap:mk8.handle},factory:(m,d)=>m.material('MeshLambertMaterial',{map:d.map,aoMap:d.aoMap,aoMapIntensity:0.5})});
 const geo=reg.acquire({key:'GEOMETRY:c2pre/box@1',type:'GEOMETRY',descriptor:{variant:'box'},factory:(m)=>{const b=new T.BoxGeometry(4,4,4);const g=m.geometry();for(const k of ['position','normal','uv'])g.setAttribute(k,m.attribute(b.attributes[k].array.slice(),b.attributes[k].itemSize));g.setIndex(m.attribute(b.index.array.slice(),1));b.dispose();return g;}});
 const mem0={...R.info.memory};
 const p=V.camera.position, dir=new T.Vector3(); V.camera.getWorldDirection(dir);
 const mesh=new T.Mesh(geo.resource,mat.resource); mesh.position.copy(p).addScaledVector(dir,10); V.scene.add(mesh);
 R.render(V.scene,V.camera); const mem1={...R.info.memory};
 const props=R.properties.get(mk8.resource); const uploaded8=!!(props&&props.__webglTexture), uploadedA=!!(R.properties.get(at.resource)||{}).__webglTexture;
 V.scene.remove(mesh); [mat,geo,mk8,at].forEach(x=>reg.release(x.handle)); reg.collect(); R.render(V.scene,V.camera);
 const mem2={...R.info.memory}, snap=reg.snapshot(), sd=reg.shutdown();
 return {webgl2:(typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext), estTexBytes:snap.estimatedTextureBytes, mem0,mem1,mem2, uploaded8, uploadedA, shutdown:sd.accepted, failures:snap.disposalFailureCount, profileQuality:V.STATE.quality};
}"""
H = W.load_harness(); url = W.serve("/home/claude/martin-hsu"); out = {}
with sync_playwright() as pw:
    for preset in ("PHONE_LOW", "TABLET_MED", "DESKTOP_HIGH"):
        b = W.launch(pw); ctx, page, errs, ms, ph = W.open_page(H, b, url, preset)
        out[preset] = page.evaluate(JS); out[preset]["errors"] = errs[:3]; b.close()
print(json.dumps(out, indent=1))
