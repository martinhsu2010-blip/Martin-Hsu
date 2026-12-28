// T-056 browser gates. Run via ui2_check.py or supply a local server URL.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const require=createRequire(import.meta.url);
assert.equal(require('playwright/package.json').version,'1.55.0');
const [url='http://localhost:8100/',out]=process.argv.slice(2);
if(out) mkdirSync(out,{recursive:true});
const base='bb09743b90e03a649e837f2b03329188afaa9ab8';
const before=file=>execFileSync('git',['show',base+':'+file],{encoding:'utf8',maxBuffer:4e6});
const strip=s=>s.replace(/\/\/ === T032-WORLD2-INSTALL BEGIN ===[\s\S]*?\/\/ === T032-WORLD2-INSTALL END ===/,'');
assert.equal(strip(before('index.html')),strip(readFileSync('index.html','utf8')));
assert.ok(+execFileSync('git',['diff','--numstat',base,'--','index.html']).toString().split('\t')[0]<=15);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
const errors=[];
const shot=async(p,name)=>{ if(out) await p.screenshot({path:out+'/'+name+'.png'}); };
const frame=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
async function boot(query,baseline=false) {
    const p=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true,
        serviceWorkers:query==='?ui2=1'?'allow':'block'});
    p.setDefaultTimeout(120000);
    const files=p.loaded=new Set();
    p.on('request',r=>files.add(new URL(r.url()).pathname));
    p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    p.on('console',m=>{if(m.type()==='error') { console.error(m.text().slice(0,200)); errors.push(m.text().slice(0,200)); }});
    if(query!=='?ui2=1') await p.route('**/*',route=>route.continue());
    if(baseline) for(const file of ['index.html','js/world2/index.js'])
        await p.route(url+(file==='index.html'?'':file),route=>route.fulfill({body:before(file),
            contentType:file==='index.html'?'text/html':'text/javascript'}));
    await p.addInitScript(()=>{
        if(location.protocol==='about:') return;
        localStorage.vh_save ??= JSON.stringify({language:'zh-TW',cash:32246});
        localStorage.vh_settings ??= JSON.stringify({qualityDevice:'PHONE',quality:'MED'});
        // Freeze after the first complete game frame. Map input, workers, fades
        // and rAF still run. Exclude SwiftShader's unrelated 3D frame stalls.
        performance.setResourceTimingBufferSize(3000);
        const raf=requestAnimationFrame;
        window.requestAnimationFrame=cb=>raf(t=>{
            if(cb.name==='animate' && window.__VH?.world2 && !__VH.STATE.pauseRender) {
                __VH.renderer.info.autoReset=false;
                __VH.renderer.info.reset();
            }
            cb(t);
            if(cb.name==='animate' && window.__VH?.world2) __VH.STATE.pauseRender=true;
        });
    });
    await p.goto(url+query,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.__VH?.STATE.pauseRender && __VH.world2);
    await frame(p);
    await p.waitForTimeout(1200);
    await p.waitForLoadState('networkidle');
    assert.equal(await p.evaluate(()=>__VH.STATE.quality),'MED');
    return p;
}
async function capture(p) {
    return p.evaluate(files=>{
        const v=__VH,r=v.renderer.info.render;
        return {scene:[r.calls,r.triangles],save:v.SAVE.cash,
            files};
    },[...p.loaded].sort());
}
async function off(query,baseline) {
    const p=await boot(query,baseline);
    const result=await capture(p);
    assert.ok(!result.files.some(f=>/\/(map2|ui2)\//.test(f)));
    await p.addStyleTag({content:'#game-canvas{visibility:hidden}'});
    const cost=await hudCost(p);
    const hud=await p.locator('#game-hud').screenshot();
    await p.evaluate(()=>__VH.openGameHub());
    await frame(p);
    const hub=await p.locator('#quick-actions').screenshot();
    await p.close();
    console.log('off',baseline?'main':query,result.scene,cost);
    return {result,hud,hub};
}
// Sample against the source pavement, independently of graph nodes/links.
async function routes(p) {
    const result=await p.evaluate(async()=>{
        const {roadLines}=await import('./js/map2/layers.js');
        const {buildGraph,navigation}=await import('./js/map2/route.js');
        const graph=buildGraph({layers:[],roads:[0,100].map(x=>({pts:[[x,0],[x,50]]}))});
        let item;
        do item=graph.next(); while(!item.done);
        const test=navigation(item.value,{},{}),start={x:0,z:1};
        if(!test.plan(start,{x:100,z:1}).direct || test.plan(start,{x:0,z:9}).length!==8)
            throw Error('Disconnected or same-edge routing');
        const {map2:m,world2:w,STATE:s,PLAYER}=__VH,{places,nav,stats}=m;
        const sources=w.drawLand.sources,bins=new Map(),buildings=new Map();
        for(const [,map] of sources.layers) for(const [x,z,a,w,d] of map.buildings || []) {
            const r=Math.hypot(w,d)/2,c=Math.cos(a),s=Math.sin(a);
            for(let i=(x-r)>>6;i<=(x+r)>>6;i++) for(let j=(z-r)>>6;j<=(z+r)>>6;j++) {
                const key=i*256+j;
                if(!buildings.has(key)) buildings.set(key,[]);
                buildings.get(key).push((u,v)=>Math.abs((u-x)*c-(v-z)*s)<w/2 && Math.abs((u-x)*s+(v-z)*c)<d/2);
            }
        }
        for(const row of [['island',sources],...sources.layers]) {
            for(const [points,width,,loop,,deck] of roadLines(...row)) {
                for(let i=1;i<points.length+Number(!!loop);i++) {
                    const [x,z]=points[i-1],[u,v]=points[i%points.length],r=width/2+.002;
                    const dx=u-x,dz=v-z;
                    const on=(a,b)=>{
                        const t=Math.min(1,Math.max(0,((a-x)*dx+(b-z)*dz)/(dx*dx+dz*dz || 1)));
                        return (x+t*dx-a)**2+(z+t*dz-b)**2<=r*r;
                    };
                    on.deck=deck;
                    for(let j=(Math.min(x,u)-r)>>6;j<=(Math.max(x,u)+r)>>6;j++)
                        for(let k=(Math.min(z,v)-r)>>6;k<=(Math.max(z,v)+r)>>6;k++) {
                            const id=j*256+k;
                            if(!bins.has(id)) bins.set(id,[]);
                            bins.get(id).push(on);
                        }
                }
            }
        }
        let samples=0,misses=0,metres=0;
        const timings=[],distances=[],water=new Set(),checked=new Set();
        const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
        for(const [i,a] of places.entries()) for(const b of places.slice(i+1)) {
            const {points,length,direct}=nav.plan(a,b);
            timings.push(stats.routeMs);
            if(direct) throw Error('Disconnected '+a.key+' '+b.key);
            let total=distance(a,points[0])+distance(points.at(-1),b);
            for(let j=1;j<points.length;j++) {
                const u=points[j-1],v=points[j],length=distance(u,v);
                total+=length;
                const n=Math.max(1,Math.ceil(length/2));
                for(let k=0;k<=n;k++) {
                    const x=u.x+k*(v.x-u.x)/n,z=u.z+k*(v.z-u.z)/n;
                    samples++;
                    if(buildings.get((x>>6)*256+(z>>6))?.some(inside=>inside(x,z))) throw Error('Building at '+x+','+z);
                    const key=Math.round(x*10)*1e5+Math.round(z*10);
                    const roads=bins.get((x>>6)*256+(z>>6));
                    if(!checked.has(key)) {
                        checked.add(key);
                        const wet=w.waterAt(x,z);
                        if(wet && !roads?.some(on=>on.deck && on(x,z)) && wet.level>=(w.deckHeightAt(x,z,Infinity)??w.heightAt(x,z))) water.add([x,z]);
                    }
                    if(!roads?.some(on=>on(x,z))) misses++;
                }
            }
            if(Math.abs(total-length)>.001 || total<distance(a,b)-.001) throw Error('Incomplete route');
            metres+=length;
            distances.push(Math.round(length));
        }
        const pos=PLAYER.group.position,original=pos.clone();
        s.waypoint=places[0];
        nav.update(0);
        const route=nav.current,d=route.length,mid=route.points[route.points.length>>1];
        pos.x=mid.x; pos.z=mid.z;
        nav.update(100);
        if(route.length>=d) throw Error('No progress');
        pos.x=-1450; pos.z=1230;
        nav.update(999);
        if(route!==nav.current) throw Error('Rerouted too early');
        nav.update(1000);
        if(route===nav.current || nav.current.direct) throw Error('No reroute');
        pos.copy(original);
        s.waypoint=null; nav.update(1200);
        timings.sort((a,b)=>a-b);
        return {wet:water.size,nodes:stats.nodes,edges:stats.edges,pairs:timings.length,samples,misses,metres:Math.round(metres),
            min:Math.min(...distances),max:Math.max(...distances),medianMs:timings[timings.length>>1],
            p95Ms:timings[Math.floor(timings.length*.95)],maxMs:timings.at(-1),reroutes:stats.reroutes};
    });
    console.log('PHONE_MED routes',result);
    assert.equal(result.pairs,66);
    assert.equal(result.misses,0);
    assert.equal(result.wet,0);
    assert.ok(result.maxMs<50);
    assert.equal(result.reroutes,1);
}
async function layouts(p) {
    const issues=await p.evaluate(async()=>{
        const errors=new Set(),v=__VH;
        const hit=(a,b)=>a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom;
        const rect=el=>el.getBoundingClientRect();
        const all=s=>Array.from(document.querySelectorAll(s)).filter(el=>el.checkVisibility({visibilityProperty:true}));
        function inspect(page) {
            const elements=all(page?'#quick-actions button,#quick-actions input':'#touch-controls button,#radar-container,#joystick-zone,#status-card');
            const fixed=[];
            for(const el of elements) {
                const r=rect(el),key=page+' '+(el.id || el.getAttribute('aria-label') || el.innerText);
                if(r.width<44 || r.height<44) errors.add(key+' '+r.width+'x'+r.height);
                if(el.matches('button,input') && !el.getAttribute('aria-label') && !el.innerText.trim()) errors.add(key+' unnamed');
                if(el.closest('.pin,.u-cars,.u-scroll,.u-categories,#hub-world .u-page')) continue;
                if(r.x<0 || r.y<0 || r.right>innerWidth+.1 || r.bottom>innerHeight+.1) errors.add(key+' outside');
                for(const [id,b] of fixed) if(hit(r,b)) errors.add(key+' overlaps '+id);
                fixed.push([key,r]);
            }
            for(const el of all('.u-page,.u-scroll,.u-cars')) if(el.scrollWidth>el.clientWidth+1) errors.add(page+' overflow '+el.className);
            for(const el of all('.m2 .label')) if(all('.pin i').some(i=>hit(rect(i),rect(el)))) errors.add('label '+el.innerText);
        }
        for(const lang of ['zh-TW','en']) {
            v.changeLanguage(lang);
            v.closeModals();
            v.renderDrivingHUD(); inspect('');
            v.toggleEnterExitCar(); v.renderDrivingHUD(); inspect('');
            v.toggleEnterExitCar(); v.renderDrivingHUD();
            for(const name of ['world-map','garage-modal','hub-world','settings-modal']) {
                v.openGameHub(name);
                await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
                inspect(name);
                if(name==='settings-modal') for(const b of all('.u-categories button')) { b.click(); inspect(name); }
            }
            v.closeModals();
        }
        v.changeLanguage('zh-TW');
        return [...errors];
    });
    return issues;
}
async function screens(p) {
    const errors=[];
    for(const [width,height] of [[667,375],[390,844],[1024,768],[1440,900],[844,390]]) {
        await p.setViewportSize({width,height});
        await frame(p);
        const issues=await layouts(p);
        if(issues.length) errors.push([width,issues]);
    }
    assert.deepEqual(errors,[]);
    console.log('layout PASS, five viewports, zh-TW/en');
}
async function controls(p) {
    await p.evaluate(async()=>{
        const v=__VH,s=v.STATE,query=sel=>document.querySelector(sel);
        const assert=(ok,k)=>{if(!ok) throw Error(k);};
        const open=async panel=>{ v.openGameHub(panel); await Promise.resolve(); };
        function choose(key,i=0) { document.querySelectorAll('[data-control="'+key+'"] button')[i].click(); }
        const category=i=>document.querySelectorAll('.u-categories button')[i].click();
        const prefs=()=>JSON.parse(localStorage.vh_ui);
        await open('settings-modal');
        category(0);
        choose('quality'); assert(s.quality==='LOW','quality');
        choose('quality',1); choose('fps-cap',1); choose('camera',1); choose('fps');
        v.renderDrivingHUD();
        assert(s.quality==='MED' && s.fpsCap===60 && s.cameraMode===1 && !query('#u-fps').hidden,'display');
        category(1);
        const slider=query('.u-page input'),old=v.CAM.invertY;
        slider.value='1.7'; slider.dispatchEvent(new Event('input'));
        choose('cam-invert'); choose('turns');
        assert(v.CAM.sens===1.7 && v.CAM.invertY!==old && !prefs().turns && query('.u-page #desktop-hints'),'controls');
        category(2);
        choose('sound'); choose('radio',1);
        assert(query('#hud-radio').textContent==='BASS 86' && query('.u-switch').getAttribute('aria-checked')==='false','audio');
        choose('sound'); choose('radio',2);
        category(3); choose('language',1);
        assert(v.SAVE.language==='en' && query('.u-categories h2').textContent==='Settings','language');
        category(4); choose('debug-wire');
        assert(v.PHYS_DEBUG.on && query('.u-scroll p').textContent===query('#gpu-info').textContent,'advanced');
        choose('debug-wire');
        let switched=false;
        query('#world-switch').addEventListener('click',e=>{switched=true;e.stopImmediatePropagation();},{capture:true,once:true});
        query('.u-scroll .u-primary').click();
        assert(switched,'world switch');
        await open('hub-world');
        assert(v.world2.people.limit===1 && query('.u-page progress').max===s.totalCrates,'defaults');
        for(const [i,limit] of [[0,.35],[2,1],[1,.65]]) {
            choose('crowd',i); assert(v.world2.people.limit===limit,'crowd');
        }
        choose('sky',1); choose('sky',5);
        assert(!s.dayCycle && s.skyPreset===3,'night');
        choose('sky'); assert(s.dayCycle,'auto');
        const settings=JSON.parse(localStorage.vh_settings);
        assert(prefs().fps && !prefs().turns && prefs().crowd===.65 && settings.sens===1.7 && settings.fpsCap===60,'preferences');
        await open('garage-modal');
        const buttons=document.querySelectorAll('.u-cars button'),palette=document.querySelectorAll('.u-palette button');
        assert(buttons.length===6 && palette.length===7,'garage choices');
        buttons[4].click();
        assert(s.cash===32246,'confirmation');
        buttons[4].click();
        assert(s.cash===7246 && v.SAVE.owned.includes(s.selectedModel),'purchase');
        buttons[1].click();
        palette[1].click(); query('.u-upgrade').click();
        assert(s.upgradeLevel===2 && s.cash===6246 && s.selectedPaint===Number(palette[1].dataset.colour)
            && s.selectedArchetype===document.querySelectorAll('.car-archetype-btn')[1].dataset.car,'garage');
        query('.u-stock .u-primary').click();
        assert(s.mode==='CAR' && !query('#quick-actions').open,'summon');
    });
    console.log('settings, world and garage PASS');
}
async function step(p) {
    await p.evaluate(()=>{__VH.STATE.pauseRender=false;});
    await p.waitForFunction(()=>__VH.STATE.pauseRender);
    await frame(p);
}
async function pictures(p) {
    await p.evaluate(()=>{
        const v=__VH;
        v.toggleEnterExitCar();
        v.renderDrivingHUD();
        const a=v.map2.places.find(p=>p.key==='city').arrival;
        v.teleportTo(a.x,a.z,a.h,a.y());
        v.STATE.timeOfDay=12;
        v.DAY.acc=1;
        v.CAM.lastInput=v.STATE.time;
        v.CAM.yaw=a.h+1.12;
        v.CAM.zoom=.95;
        v.updateCameraAndLights(1);
    });
    await step(p);
    await p.evaluate(()=>__VH.updateCameraAndLights(1));
    await step(p);
    await p.waitForTimeout(3200);
    assert.equal(await p.locator('#btn-car-action-label').evaluate(el=>getComputedStyle(el).color),'rgb(31, 42, 68)');
    assert.equal((await hudCost(p)).writes,0);
    await shot(p,'hud');
    for(const [name,panel] of [['garage','garage-modal'],['settings','settings-modal'],['world','hub-world']]) {
        await p.evaluate(panel=>__VH.openGameHub(panel),panel);
        await frame(p);
        if(out) {
            await step(p);
            await shot(p,name);
        }
    }
    await p.evaluate(()=>__VH.closeModals());
    await frame(p);
}
async function mapInput(p) {
    await p.keyboard.press('m');
    await frame(p);
    await p.locator('[data-key=wheel]').tap();
    const card=await p.locator('.m2 .card small').textContent();
    await p.locator('.m2 .navigate').tap();
    await frame(p);
    const badge=await p.locator('.m2 .distance').innerText();
    assert.ok(badge && card.includes(badge));
    await p.waitForTimeout(3000);
    await shot(p,'route');
    await p.keyboard.press('Escape');
    await frame(p);
    await p.evaluate(()=>__VH.map2.radar(performance.now()+200));
    await shot(p,'minimap');
    await p.evaluate(()=>{__VH.toggleEnterExitCar();__VH.openGameHub();});
    await frame(p);
    await p.locator('.m2 .places').tap();
    await p.locator('.m2 .list button:last-child').tap();
    await frame(p);
    assert.ok(await p.evaluate(()=>!__VH.STATE.waypoint && !__VH.map2.nav.current));
    await p.touchscreen.tap(456,132);
    await frame(p);
    assert.ok(await p.evaluate(()=>__VH.STATE.waypoint && !!__VH.map2.nav.current));
    await p.keyboard.press('Escape');
    await frame(p);
    await p.evaluate(()=>{
        const v=__VH,p=v.PLAYER.body.position;
        v.STATE.waypoint={x:p.x,z:p.z,name:'Here'};
    });
    await step(p);
    assert.ok(await p.evaluate(()=>{__VH.map2.radar(performance.now()+200);return !__VH.STATE.waypoint && !__VH.map2.nav.current;}));
    await p.evaluate(()=>{
        const pad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
        const poll=()=>__VH.INPUT.pad.poll(1/60);
        Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true});
        const press=i=>{ poll(); pad.buttons[i].pressed=true; pad.buttons[i].value=1; poll(); pad.buttons[i].pressed=false; pad.buttons[i].value=0; poll(); };
        press(9); press(5);
        if(document.querySelector('#settings-modal').classList.contains('hidden')) throw Error('gamepad tabs');
        press(1);
        delete navigator.getGamepads;
        poll();
    });
    console.log('map tap, card, clear, arrival, keyboard, gamepad PASS');
}
async function hudCost(p) {
    return p.evaluate(()=>{
        const run=__VH.renderDrivingHUD,times=[];
        run();
        const observer=new MutationObserver(()=>{});
        observer.observe(document.body,{subtree:true,attributes:true,childList:true,characterData:true});
        for(let i=0;i<100;i++) run();
        const writes=observer.takeRecords().length;
        observer.disconnect();
        for(let i=0;i<9;i++) {
            const start=performance.now();
            for(let j=0;j<500;j++) run();
            times.push((performance.now()-start)*2);
        }
        return {writes,medianUs:times.sort((a,b)=>a-b)[4]};
    });
}
async function offline(p) {
    const files=['map2','ui2'].flatMap(dir=>readdirSync('js/'+dir).map(f=>'./js/'+dir+'/'+f));
    await p.evaluate(async files=>{
        await navigator.serviceWorker.ready;
        const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('vh-')));
        await cache.addAll(files);
    },files);
    const game=p.url();
    await p.goto('about:blank');
    await p.context().setOffline(true);
    await p.goto(game+'&fps=1',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.__VH?.map2 && __VH.STATE.pauseRender);
    await p.evaluate(()=>__VH.openGameHub('hub-world'));
    assert.ok(await p.evaluate(()=>__VH.diag && __VH.world2.people.limit===.65 && __VH.SAVE.language==='en'
        && __VH.STATE.cash===6246 && __VH.CAM.sens===1.7 && document.querySelector('[data-control=crowd] [aria-pressed=true]').innerText==='Medium'));
    await p.evaluate(()=>__VH.openGameHub());
    await p.waitForFunction(()=>__VH.map2.stats.draws>0);
    console.log('offline, FPS diagnostics and saved preferences PASS (simulated PRECACHE additions)');
}
// Full suite
try {
    const main=await off('?map2=0',true);
    for(const query of ['?map2=0']) {
        const other=await off(query,false);
        assert.deepEqual(other.result,main.result);
        for(const key of ['hud','hub']) assert.ok(other[key].equals(main[key]),key+' pixels');
    }
    const p=await boot('?ui2=1');
    const state=await capture(p);
    assert.deepEqual(state.scene,main.result.scene);
    assert.equal(await p.locator('.nearby').count(),0);
    const hud=await hudCost(p);
    console.log('on',state.scene,hud);
    assert.equal(hud.writes,0);
    await routes(p);
    await pictures(p);
    await mapInput(p);
    await screens(p);
    await controls(p);
    await offline(p);
    assert.deepEqual(errors,[]);
    console.log('RESULT: PASS T-056');
} finally { await browser.close(); }
