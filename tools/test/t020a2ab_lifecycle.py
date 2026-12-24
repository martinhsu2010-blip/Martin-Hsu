"""T-020A2ab real-browser toggleEnterExitCar lifecycle & draw-call validator. Cap <= 120 lines."""
import argparse, functools, hashlib, http.server, json, os, re, subprocess, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

INIT_JS = "window.gameRandom=(()=>{let s=1234567;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296);})();Math.random=window.gameRandom;const _raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>fn.name==='animate'?(window.gameFrame=fn,0):_raf(fn);"
RTX_JS = "for(const P of [WebGLRenderingContext,WebGL2RenderingContext]){const g=P.prototype.getParameter;P.prototype.getParameter=function(k){return(k===37446||k===7937)?'NVIDIA GeForce RTX 3080':g.call(this,k);};}"
READY = "!!(window.__VH && window.gameFrame && __VH.WORLD?.vehicles?.length && __VH.renderer)"
LIFE_JS = """async () => {
    const V=__VH, W4=v=>v.vehicle.wheelInfos, spd=v=>v.chassisBody.quaternion.vmult(new V.CANNON.Vec3(0,0,1)).dot(v.chassisBody.velocity);
    let tNow=performance.now()+500; const step=(n=1,inp={})=>{ for(let i=0;i<n;i++){ Object.assign(V.INPUT,{forward:false,backward:false,left:false,right:false,space:false,shift:false,joyActive:false,joyX:0,joyY:0},inp); tNow+=1000/60; gameFrame(tNow); } };
    const phys=(n=1,inp={})=>{ for(let i=0;i<n;i++){ Object.assign(V.INPUT,{forward:false,backward:false,left:false,right:false,space:false,shift:false,joyActive:false,joyX:0,joyY:0},inp); V.STATE.time+=1/60; V.physicsWorld.step(1/60,1/60,3); V.WORLD.vehicles.forEach(v=>v.update(1/60)); } };
    step(1);
    const snap=v=>({ owned:!!v._a2RearGripOwned, hasOwned:'_a2RearGripOwned' in v, rampT:v._rampT??null, hasRamp:'_rampT' in v, slip:[W4(v)[2].frictionSlip,W4(v)[3].frictionSlip], brakes:W4(v).map(w=>w.brake), mode:V.STATE.mode, isCur:V.STATE.currentVehicle===v, pVis:V.PLAYER.group.visible, uz:+spd(v).toFixed(4) });
    const put=(v,lane=0)=>{ v.chassisBody.position.set(1500+lane*20,1.0,-1000); v.chassisBody.quaternion.set(0,0,0,1); v.chassisBody.velocity.set(0,0,0); v.chassisBody.angularVelocity.set(0,0,0); };
    const spawn=(arch,mod=null,lane=0)=>{ V.STATE.selectedArchetype=arch; V.STATE.selectedModel=mod; V.STATE.nearestVehicle=null; V.toggleEnterExitCar(); const c=V.STATE.currentVehicle; put(c,lane); phys(8); step(2); return c; };
    let exCnt=0; const exitWith=inp=>{ Object.assign(V.INPUT,{forward:false,backward:false,left:false,right:false,space:false,shift:false},inp); V.toggleEnterExitCar(); if(V.STATE.mode==='FOOT')exCnt++; };
    const cA=spawn('SUPER',null,0); step(2); const aNeuIn=snap(cA); exitWith({}); const aNeuPre=snap(cA); step(1); const aNeu1=snap(cA); step(2); const aNeu3=snap(cA); phys(56); step(1); const aNeu60=snap(cA);
    V.STATE.nearestVehicle=cA; V.toggleEnterExitCar(); put(cA,0); phys(75,{forward:true}); step(2,{backward:true}); const aBrkIn=snap(cA); exitWith({backward:true}); const aBrkPre=snap(cA); step(1); const aBrk1=snap(cA);
    V.STATE.nearestVehicle=cA; V.toggleEnterExitCar(); put(cA,0); phys(75,{forward:true}); Object.assign(V.MISSION,{active:true,mode:'DRIFT',score:0,timer:30}); step(4,{space:true,left:true}); const dScore=V.MISSION.score, aHbIn=snap(cA); exitWith({space:true,left:true}); const aHbPre=snap(cA); Object.assign(V.MISSION,{active:false,mode:'RACE',score:0,timer:0});
    V.STATE.nearestVehicle=cA; V.toggleEnterExitCar(); put(cA,0); step(2,{forward:true}); const aGasIn=snap(cA); exitWith({forward:true}); const aGasPre=snap(cA);
    const m1=spawn('MONSTER',null,1); phys(88,{forward:true}); step(2,{forward:true}); step(3,{backward:true}); const bMidIn=snap(m1); exitWith({backward:true}); const bMidPre=snap(m1);
    step(1,{backward:true}); const bMid1=snap(m1); step(2,{backward:true}); const bMid3=snap(m1); phys(56,{backward:true}); step(1,{backward:true}); const bMid60=snap(m1);
    V.STATE.nearestVehicle=m1; V.toggleEnterExitCar(); put(m1,1); phys(88,{forward:true}); step(2,{forward:true}); step(3,{backward:true}); exitWith({backward:true});
    V.STATE.nearestVehicle=m1; V.toggleEnterExitCar(); step(1,{backward:true}); const bReBeforePhysics=snap(m1);
    put(m1,1); phys(88,{forward:true}); step(2,{forward:true}); step(3,{backward:true}); exitWith({backward:true}); step(1,{backward:true}); V.STATE.nearestVehicle=m1; V.toggleEnterExitCar(); step(1,{backward:true}); const bReAfterPhysics=snap(m1);
    put(m1,1); phys(88,{forward:true}); step(2,{forward:true}); phys(24,{backward:true}); step(1,{backward:true}); const bSatIn=snap(m1); exitWith({backward:true}); const bSatPre=snap(m1); step(1); const bSat1=snap(m1);
    const inact={}; for(const [k,inp,md] of [['hb',{space:true},1],['gas',{forward:true},1],['rev',{forward:true},-1],['neu',{},0]]){ V.STATE.nearestVehicle=m1; V.toggleEnterExitCar(); put(m1,1); if(md>0)phys(20,{forward:true}); if(md<0){m1.chassisBody.velocity.set(0,0,-5);phys(1,{forward:true});} step(2,inp); const preIn=snap(m1); exitWith(inp); inact[k]=[preIn,snap(m1)]; }
    const m2=spawn('MONSTER',null,2); phys(88,{forward:true}); step(2,{forward:true}); step(2,{backward:true}); const m2In=snap(m2); exitWith({backward:true}); const m2Pre=snap(m2), m1AfterM2=snap(m1);
    const ai=V.WORLD.vehicles.filter(v=>v.isAI&&!v.isPolice&&v!==m1&&v!==m2&&v!==cA).slice(0,2).map(snap);
    const polAi=V.WORLD.vehicles.filter(v=>v.isPolice&&v!==m1&&v!==m2&&v!==cA).slice(0,2).map(snap);
    const pCar=spawn('POLICE','fordcop',3); phys(75,{forward:true}); step(2,{backward:true}); const polIn=snap(pCar); exitWith({backward:true}); const polPre=snap(pCar);
    return { aNeuIn,aNeuPre,aNeu1,aNeu3,aNeu60,aBrkIn,aBrkPre,aBrk1,aHbIn,aHbPre,dScore,aGasIn,aGasPre,bMidIn,bMidPre,bMid1,bMid3,bMid60,bReBeforePhysics,bReAfterPhysics,bSatIn,bSatPre,bSat1,inact,m2In,m2Pre,m1AfterM2,ai,polAi,polIn,polPre,exCnt };
}"""
DC_JS = """async () => {
    const {renderer:r,STATE:s,scene,WORLD:w,teleportTo}=__VH;
    const inv=()=>{const a=[];scene.traverse(o=>{if(o.isMesh)a.push(o.name+'|'+o.type+'|'+(o.geometry?.attributes?.position?.count||0));});return{meshes:a.length,content:JSON.stringify(a.sort())};};
    let prev='',st=0,cur; for(let i=0;i<150;i++){ const ready=w.vehicles.every(v=>v.customApplied||v.hasFerrariMesh); if(!ready){await new Promise(z=>setTimeout(z,200));continue;} cur=inv(); st=cur.content===prev?st+1:1; if(st>=3)break; prev=cur.content; await new Promise(z=>setTimeout(z,200)); }
    teleportTo(-60,0,-180); for(const v of w.vehicles){v.chassisBody.velocity.setZero();v.chassisBody.angularVelocity.setZero();for(let i=0;i<4;i++){v.vehicle.applyEngineForce(0,i);v.vehicle.setBrake(35,i);}}
    let tm=performance.now()+200,rows=[]; for(let i=0;i<5;i++){r.info.autoReset=false;r.info.reset();gameFrame(tm+=40);rows.push({preset:s.profile+'_'+s.quality,calls:r.info.render.calls,triangles:r.info.render.triangles,geometries:r.info.memory.geometries,textures:r.info.memory.textures,meshes:cur.meshes,content:cur.content});}
    if(rows[3].calls!==rows[4].calls||rows[3].triangles!==rows[4].triangles) throw Error('drawcalls unstable: '+JSON.stringify(rows)); return rows[4];
}"""
def serve(base_bytes, head_bytes):
    class H(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, p): return super().translate_path(re.sub(r'^/(base|head)(?=/)', '', p))
        def log_message(self, *a): pass
        def do_GET(self):
            clean = self.path.split('?')[0]
            if clean in ('/base/index.html', '/head/index.html'):
                b = base_bytes if clean.startswith('/base/') else head_bytes
                self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
            else: super().do_GET()
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); return srv
def run_page(b, host, url, preset='PHONE_LOW', js=LIFE_JS):
    prof, qual = preset.split('_')
    kw = dict(viewport={'width':844,'height':390}, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile') if prof=='PHONE' else (dict(viewport={'width':1024,'height':768}, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15') if prof=='TABLET' else dict(viewport={'width':1280,'height':720}))
    ctx = b.new_context(service_workers='block', **kw); ctx.add_init_script(INIT_JS + (RTX_JS if preset=='DESKTOP_HIGH' else '') + f"localStorage.setItem('vh_settings',JSON.stringify({{quality:{json.dumps(qual)},qualityDevice:{json.dumps(prof)},fpsCap:0}}));")
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(host) else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e))); p.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'GL Driver' not in m.text else None)
    p.goto(host + url, wait_until='domcontentloaded', timeout=120000); p.wait_for_function(READY, timeout=120000)
    res = p.evaluate(js); assert not errs, f'browser errors {url}: {errs}'; ctx.close(); return res
def check_life(B, H):
    err = []; ok = lambda c, m: err.append(m) if not c else None
    g31 = lambda s: abs(s[0]-3.1)<1e-9 and abs(s[1]-3.1)<1e-9; g341 = lambda s: abs(s[0]-3.1*1.10)<1e-9 and abs(s[1]-3.1*1.10)<1e-9
    ok(H['exCnt']>=10 and H['aNeuIn']['mode']=='CAR' and H['aNeuIn']['isCur'] and not H['aNeuIn']['pVis'] and H['aNeuPre']['pVis'], 'fake_lifecycle')
    for pre, a1 in [(H['aNeuPre'],H['aNeu1']),(H['aBrkPre'],H['aBrk1'])]:
        ok(pre['mode']=='FOOT' and not pre['isCur'] and not pre['owned'] and g31(pre['slip']), 'stale_A_after_exit')
        ok(g31(a1['slip']) and a1['brakes']==[35,35,35,35], 'changed_nonplayer_residual_brake')
    ok(H['aNeu3']['brakes']==[35,35,35,35] and H['aNeu60']['brakes']==[35,35,35,35] and H['aHbIn']['slip']==[0.85,0.85] and H['aHbPre']['slip']==[0.85,0.85] and not H['aHbPre']['owned'] and H['dScore']>0 and not H['aGasPre']['owned'] and g31(H['aGasPre']['slip']), 'A lifecycle mismatch')
    ok(0<H['bMidIn']['brakes'][0]<100 and H['bMidIn']['rampT']>0 and g341(H['bMidIn']['slip']), 'B mid-ramp inactive'); ok(H['bMidPre']['rampT']==0 and H['bMidPre']['brakes']==[100,100,100,100] and B['bMidPre']['brakes']==[100,100,100,100] and g31(H['bMidPre']['slip']) and not H['bMidPre']['owned'] and H['bMidPre']['mode']=='FOOT', 'stale_B_after_exit')
    for k in ('bMid1','bMid3','bMid60'): ok(H[k]['brakes']==B[k]['brakes'] and g31(H[k]['slip']) and H[k]['rampT']==0, f'changed_nonplayer_residual_brake ({k})')
    ok(abs((H['bMid1']['uz']-H['bMidPre']['uz'])-(B['bMid1']['uz']-B['bMidPre']['uz']))<0.05, 'changed_nonplayer_residual_brake (dv1)')
    ok(H['bSatIn']['brakes']==[100,100,100,100] and H['bSatIn']['rampT']>0.3 and H['bSatPre']['rampT']==0 and H['bSatPre']['brakes']==[100,100,100,100] and H['bSat1']['brakes']==[35,35,35,35], 'B sat exit')
    ok(H['inact']['hb'][1]['brakes']==[0,0,65,65] and H['inact']['hb'][1]['slip']==[0.85,0.85] and H['inact']['gas'][1]['brakes']==[0,0,0,0] and H['inact']['rev'][0]['brakes']==[90,90,90,90] and H['inact']['rev'][1]['brakes']==[90,90,90,90] and H['inact']['neu'][1]['brakes']==[6,6,6,6], 'B inactive exit clobber')
    ok(all(abs(x['rampT']-1/60)<1e-6 and abs(x['brakes'][0]-100*(1/60)/0.30)<0.05 for x in (H['bReBeforePhysics'],H['bReAfterPhysics'])) and H['m2Pre']['rampT']==0 and H['m1AfterM2']['rampT']==0, 'reentry/isolation')
    ok(all(not x['hasRamp'] and not x['hasOwned'] and g31(x['slip']) for x in H['ai']+H['polAi']) and g341(H['polIn']['slip']) and H['polIn']['brakes']==[100,100,100,100] and not H['polIn']['hasRamp'] and g31(H['polPre']['slip']), 'AI/police lifecycle')
    return err
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--base', default='ad9467d80e57b4a9e8231bbf2a56a29a30c8e190'); ap.add_argument('--out'); ap.add_argument('--drawcalls', action='store_true'); args = ap.parse_args()
    srv = serve(subprocess.check_output(['git', 'show', f'{args.base}:index.html']), Path('index.html').read_bytes()); host = f'http://127.0.0.1:{srv.server_address[1]}'
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        if args.drawcalls:
            out = {p: {'base': run_page(b,host,'/base/index.html?world=1&fps=1',p,DC_JS), 'head': run_page(b,host,'/head/index.html?world=1&fps=1',p,DC_JS)} for p in ('PHONE_LOW','DESKTOP_HIGH','PHONE_MED','TABLET_MED')}
            for p, d in out.items():
                assert d['base']['preset']==p and d['head']['preset']==p, (p, d)
                for k in ('base', 'head'): d[k]['content'] = hashlib.sha256(d[k]['content'].encode()).hexdigest()
            if args.out: Path(args.out).write_text(json.dumps({'presets': out}, indent=1)); print('DRAWCALLS_OK', len(out))
            else: print(json.dumps({'presets': out}))
            b.close(); srv.server_close(); return
        B, H = run_page(b, host, '/base/index.html?world=1'), run_page(b, host, '/head/index.html?world=1'); b.close(); srv.server_close()
    errs = check_life(B, H); cp = lambda x: json.loads(json.dumps(x))
    neg = {'stale_A_after_exit': (lambda x: (x['aBrkPre'].__setitem__('slip',[3.41,3.41]), any('stale_A' in e for e in check_life(B,x)))[1])(cp(H)), 'stale_B_after_exit': (lambda x: (x['bMidPre'].__setitem__('rampT',0.05), any('stale_B' in e for e in check_life(B,x)))[1])(cp(H)), 'changed_nonplayer_residual_brake': (lambda x: (x['bMid1'].__setitem__('brakes',[16.7]*4), any('residual_brake' in e for e in check_life(B,x)))[1])(cp(H)), 'fake_lifecycle': (lambda x: (x['aNeuPre'].__setitem__('pVis',False), any('fake_lifecycle' in e for e in check_life(B,x)))[1])(cp(H))}
    assert all(neg.values()), f'neg ctrl failed: {neg}'
    if args.out: Path(args.out).write_text(json.dumps({'base_sha': args.base, 'B': B, 'H': H, 'neg': neg, 'errs': errs}, indent=1))
    print('NEG_CTRL', f"{sum(neg.values())}/{len(neg)}"); print('FAILS', errs); print('RESULT:', 'FAIL' if errs else 'PASS'); sys.exit(1 if errs else 0)
if __name__ == '__main__': main()
