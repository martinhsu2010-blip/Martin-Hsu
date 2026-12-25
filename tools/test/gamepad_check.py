"""Run from repo root with Playwright 1.55.0. Screenshots go outside the repo."""
import os, shutil, tempfile, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

INIT = """profile => {
    const [device,quality] = profile.split('_');
    localStorage.setItem('vh_settings',JSON.stringify({quality,qualityDevice:device}));
    if (device==='DESKTOP') {
        const gl = WebGL2RenderingContext.prototype, get = gl.getParameter;
        gl.getParameter = function(k) { return k===37446 ? 'NVIDIA RTX 3060' : get.call(this,k); };
    }
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => {
        if(cb.name !== 'animate') return raf(cb);
        window.frame = cb;
        return 0;
    };
    window.pads = [];
    navigator.getGamepads = () => pads;
    window.mock = {index:0, id:'test', mapping:'standard', axes:[0,0,0,0],
        buttons:Array.from({length:16},()=>({value:0,pressed:false}))};
    window.poll = () => __VH.INPUT.pad.poll(1/60);
    window.button = (i,v) => { mock.buttons[i].pressed = v>.5; mock.buttons[i].value=v; poll(); };
    window.tap = i => { button(i,1); button(i,0); };
    window.plug = on => {
        pads.length=0;
        if (on) pads.push(mock);
        const event = new Event(on?'gamepadconnected':'gamepaddisconnected');
        event.gamepad=mock;
        dispatchEvent(event);
        poll();
    };
    window.id = name => document.getElementById(name);
    window.check = (ok,msg) => { if(!ok) throw Error(msg); };
    window.visible = () => ['joystick-zone','btn-steer-left','btn-steer-right','btn-drive-gas',
        'btn-drive-brake','btn-drive-drift','btn-drive-nitro','btn-foot-jump','btn-foot-sprint',
        'btn-horn','btn-car-action','radar-container','quick-actions'].map(k=>!!id(k).getClientRects().length);
}"""

ACTIONS = """() => {
    const {STATE:S, INPUT:I, CAM:C, PLAYER:P, WMAP:M} = __VH, p=I.pad;
    button(3,1); plug(true); poll(); check(S.mode==='FOOT','first press'); button(3,0);
    const held = i => { button(i,1); poll(); poll(); button(i,0); };
    const calls = {};
    for(const k of ['pill-radio','pill-cop-chase','btn-horn','pill-cam'])
        id(k).addEventListener('click',()=>calls[k]=(calls[k]||0)+1);
    const radio = id('hud-radio').textContent;
    held(15); check(id('hud-radio').textContent!==radio,'radio next');
    held(14); check(id('hud-radio').textContent===radio,'radio prev');
    held(12); check(calls['pill-cop-chase']===1,'police');
    held(5); check(calls['pill-cam']===1,'camera');
    tap(11); check(C.yaw===P.heading,'recenter');
    C.pitch=.3; const yaw=C.yaw;
    mock.axes[2]=1; for(let i=0;i<60;i++)poll();
    check(Math.abs(C.yaw-yaw+Math.PI*5/6*C.sens)<1e-8 && C.lastInput===S.time,'orbit');
    mock.axes[2]=0; mock.axes[3]=1; C.invertY=true; poll();
    check(C.pitch<.3,'invert'); mock.axes[3]=0;
    mock.axes[1]=-.34; button(0,1); P.updatePlayer(1/60);
    check(Math.abs(Math.hypot(P.body.velocity.x,P.body.velocity.z)-2.2)<1e-6,'analog sprint');
    mock.axes[1]=0; button(0,0);
    button(2,1); check(p.space,'jump'); poll(); check(!p.space,'jump repeat'); button(2,0);
    held(3); check(S.mode==='CAR','enter');
    held(10); check(calls['btn-horn']===1,'horn');
    mock.axes[0]=.1;
    dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
    id('btn-steer-left').dispatchEvent(new Event('touchstart'));
    poll(); check(I.forward && I.left && !p.steer,'mixed inputs');
    dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));
    id('btn-steer-left').dispatchEvent(new Event('touchend'));
    const drive = v => {mock.axes[0]=v; for(const i of [0,2,6,7])button(i,v);};
    const released = () => check(!p.gas&&!p.brake&&!p.shift&&!p.space&&!p.steer,'release');
    drive(1); check(p.gas&&p.brake&&p.shift&&p.space&&p.steer,'drive');
    dispatchEvent(new Event('blur')); poll(); released(); dispatchEvent(new Event('focus')); poll(); released();
    drive(0); drive(1); tap(9); released(); drive(0); tap(1);
    drive(1); plug(false); released(); drive(0); plug(true);
    drive(1); pads.length=0; poll(); released(); drive(0); plug(true);
    pads.push({id:'partial',index:1,mapping:'',axes:[0],buttons:[]});poll();
    pads[1].axes[0]=1;poll();check(p.steer===-1,'fallback');
    mock.axes[0]=-1;poll();check(p.steer===1,'last pad');pads.pop();mock.axes[0]=0;
    drive(1); held(3); released(); drive(0); check(S.mode==='FOOT','exit');
    tap(9); check(id('quick-actions').open,'menu'); tap(9);check(!id('quick-actions').open,'close');
    tap(8); check(M.open,'map');
}"""

PANELS = """() => {
    const {WMAP:M,STATE:S,SAVE,DELIVERY} = __VH;
    const start=M.cx, scale=M.scale;
    mock.axes[0]=1;poll();mock.axes[0]=0;tap(7);
    check(M.cx>start && M.scale>scale,'pan / zoom');tap(6);
    const tabs = [...document.querySelectorAll('[role=tab]')].filter(el=>el.getClientRects().length);
    const counts={};
    for (const tab of tabs) {
        check(tab.getAttribute('aria-selected')==='true','tab '+tab.id);
        const controls=[...document.querySelectorAll('#quick-actions button:not([role=tab]),#quick-actions select,#quick-actions input')]
            .filter(el=>!el.disabled && el.getClientRects().length);
        for(const el of controls){
            tap(13);
            check(document.activeElement===el && el.classList.contains('pad-focus'),'focus '+tab.id+' '+el.outerHTML.slice(0,70));
            let activated=false;
            const type=el.matches('select,input[type=range]')?'change':'click';
            // Observe every dispatch without navigating away, closing the hub or starting a job.
            const trap=e=>{ activated=true; e.preventDefault();e.stopImmediatePropagation(); };
            el.addEventListener(type,trap,true);tap(0);el.removeEventListener(type,trap,true);
            check(activated,'activate '+el.id);
            if(el.matches('select,input[type=range]'))tap(14);
            if(__VH.CAR_MODELS[el.dataset.model]?.price && !SAVE.owned.includes(el.dataset.model) && !counts.purchase) {
                S.cash=1e7; tap(0);check(el.dataset.confirm,'confirm');tap(0);
                check(SAVE.owned.includes(el.dataset.model),'purchase'); counts.purchase=1;
            }
        }
        counts[tab.id]=controls.length; tap(5);
    }
    check(counts.purchase,'no purchase');
    tap(4);check(id('pill-settings').getAttribute('aria-selected')==='true','LB');
    mock.axes[1]=1;poll();mock.axes[1]=0;poll();check(document.querySelector('.pad-focus'),'stick focus');
    tap(5);check(M.open,'return map');
    return counts;
}"""

TRAVEL = """() => {
    const {WMAP:M,STATE:S,DELIVERY} = __VH;
    const target=M.hits.find(h=>h.ft.id!=='SHOWCASE_SITE_A');
    check(target,'map destinations');
    M.cx=target.ft.x; M.cz=target.ft.z;
    dispatchEvent(new Event('resize'));
    tap(0);check(M.sel && M.sel.id===target.ft.id,'centre pick');
    tap(2);check(S.waypoint && S.waypoint.x===M.sel.x,'waypoint');
    DELIVERY.job={dest:target.ft}; tap(3);check(M.open && M.travelBlocked,'delivery guard');
    DELIVERY.job=null;tap(3);check(!M.open,'travel');
    plug(false);
    return [M.sel.x,M.sel.z];
}"""

def exercise(page):
    page.evaluate(ACTIONS)
    page.wait_for_function('window.__VH.WMAP.hits?.length && !__VH.WMAP.sel')
    print(page.evaluate(PANELS), flush=True)
    page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => resolve()))')
    x,z = page.evaluate(TRAVEL)
    page.wait_for_function('([x,z])=>Math.hypot(__VH.PLAYER.body.position.x-x,__VH.PLAYER.body.position.z-z)<.01',
                           arg=[x,z], timeout=15000)
    page.evaluate('() => {for(let i=0;i<100;i++){plug(true);plug(false)}}')
    session = page.context.new_cdp_session(page)
    def heap():
        session.send('HeapProfiler.collectGarbage')
        return session.send('Runtime.getHeapUsage')['usedSize']
    before = heap()
    page.evaluate('() => {for(let i=0;i<100;i++){plug(true);plug(false)}}')
    growth = heap()-before
    median = page.evaluate("""() => {
        plug(true);mock.axes[0]=.7;
        const samples=[];
        for(let n=0;n<101;n++){
            const t=performance.now();for(let i=0;i<1000;i++)poll();
            samples.push((performance.now()-t)/1000);
        }
        mock.axes[0]=0;plug(false);
        return samples.sort((a,b)=>a-b)[50];
    }""")
    print('median ms',median,'100 cycles heap delta bytes',growth,flush=True)
    assert growth <= 262144 and median <= .1

def run(browser,url,profile,world,out):
    device,quality=profile.split('_')
    w,h={'PHONE':(390,844),'TABLET':(768,1024),'DESKTOP':(900,1440)}[device]
    page=browser.new_page(viewport=dict(width=w,height=h),service_workers='block',
        user_agent={'PHONE':'Android Mobile','TABLET':'iPad','DESKTOP':'Desktop'}[device])
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.add_init_script('('+INIT+')("'+profile+'")')
    page.goto(url+('?world=1' if world=='old' else ''),timeout=180000)
    page.wait_for_function('window.frame && window.__VH',timeout=180000)
    assert page.evaluate('__VH.STATE.quality')==quality
    print(world,profile,flush=True)
    if device=='PHONE':
        exercise(page)
    for width,height in [(w,h),(h,w)]:
        page.set_viewport_size(dict(width=width,height=height))
        for mode in ['FOOT','CAR']:
            page.evaluate("""mode=>{if(__VH.STATE.mode!==mode)__VH.toggleEnterExitCar();
                frame(performance.now()+100);poll()}""",mode)
            before=page.evaluate('visible()')
            for on in [True,False]:
                page.evaluate('on=>plug(on)',on)
                now=page.evaluate('visible()')
                assert now==([False]*9+before[9:] if on else before),(mode,on,before,now)
                page.screenshot(path=out/f'{world}-{profile}-{width}-{mode}-{on}.png',timeout=120000)
        page.evaluate('__VH.toggleEnterExitCar()')
    assert not errors,errors
    page.close()

if __name__=='__main__':
    out=Path(tempfile.mkdtemp(prefix='gamepad-'))
    print(out,flush=True)
    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN') or shutil.which('chromium'),
            args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
        for world in ['old','new']:
            for profile in ['PHONE_MED','TABLET_MED','DESKTOP_HIGH']:
                run(browser,f'http://127.0.0.1:{server.server_port}/index.html',profile,world,out)
        browser.close()
        server.shutdown()
    print('RESULT: PASS',len(list(out.glob('*.png'))),'screenshots')
