// T-053 browser gates. Run via map2_check.py or supply a local server URL.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const require=createRequire(import.meta.url);
assert.equal(require('playwright/package.json').version,'1.55.0');
const [url='http://localhost:8100/',out]=process.argv.slice(2);
if(out) mkdirSync(out,{recursive:true});
const base='c27b9a890ce460e10317fc315d6aa95cbef1b8ae';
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
        serviceWorkers:query==='?map2=1'?'allow':'block'});
    p.setDefaultTimeout(120000);
    const files=p.loaded=new Set();
    p.on('request',r=>files.add(new URL(r.url()).pathname));
    p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    p.on('console',m=>{if(m.type()==='error') { console.error(m.text().slice(0,200)); errors.push(m.text().slice(0,200)); }});
    if(query!=='?map2=1') await p.route('**/*',route=>route.continue());
    if(baseline) for(const file of ['index.html','js/world2/index.js'])
        await p.route(url+(file==='index.html'?'':file),route=>route.fulfill({body:before(file),
            contentType:file==='index.html'?'text/html':'text/javascript'}));
    await p.addInitScript(()=>{
        if(location.protocol==='about:') return;
        localStorage.vh_save=JSON.stringify({language:'zh-TW',cash:3500});
        localStorage.vh_settings=JSON.stringify({qualityDevice:'PHONE',quality:'MED'});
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
    assert.ok(!result.files.some(f=>f.includes('/map2/')));
    await p.addStyleTag({content:'#game-canvas{visibility:hidden}'});
    const hud=await p.locator('#game-hud').screenshot();
    await p.evaluate(()=>__VH.openGameHub());
    await frame(p);
    const hub=await p.locator('#quick-actions').screenshot();
    await p.close();
    console.log('off',baseline?'main':query,result.scene);
    return {result,hud,hub};
}
async function arrivals(p) {
    const results=await p.evaluate(async()=>{
        const v=__VH,w=v.world2,m=v.map2,phys=v.physicsWorld,C=v.CANNON;
        const wait=ms=>new Promise(r=>setTimeout(r,ms));
        const car=v.WORLD.vehicles[0], rows=[];
        const areas={tower:'tokyo',wheel:'west',wine:'uptown',dome:'west',stadium:'cbd',city:'cbd',anchor:'north',church:'resort',minster:'uptown',fountain:'old',opera:'bay',tree:'forest'};
        for(const p of m.places) {
            const a=p.arrival, district=w[areas[p.key]];
            for(const drive of [false,true]) {
                v.STATE.mode=drive?'CAR':'FOOT';
                v.STATE.currentVehicle=drive?car:null;
                const body=drive?car.chassisBody:v.PLAYER.body;
                v.openGameHub();
                await wait(30);
                document.querySelector('[data-key="'+p.key+'"]').click();
                document.querySelector('.card .dark').click();
                await wait(350);
                for(let i=0;i<400;i++) {
                    district.update(a.x,a.z,a.x,a.z,true);
                    if(district.stats.ready || district.state==='whole') break;
                    await wait(10);
                }
                district.update(a.x,a.z,a.x,a.z,true);
                const y=w.deckHeightAt(a.x,a.z,Infinity)??w.heightAt(a.x,a.z);
                const pos=body.position,water=w.waterAt(a.x,a.z)?.level??-Infinity;
                const near=phys.bodies.filter(b=>!b.mass && b.collisionResponse && b.shapes.some(s=>s instanceof C.Box) && b.position.distanceTo(pos)<b.boundingRadius+4);
                const contacts=[];
                phys.narrowphase.getContacts(near,near.map(()=>body),phys,contacts,[],[],[]);
                const err=Math.hypot(pos.x-a.x,pos.z-a.z,pos.y-y-(drive?1.35:1.2));
                const row=[p.key,drive,near.length,contacts.length,+err.toFixed(3),+y.toFixed(2),y>water,district.state];
                console.log(JSON.stringify(row));
                rows.push(row);
            }
        }
        return rows;
    });
    assert.equal(results.length,24);
    for(const row of results) {
        console.log(...row);
        assert.ok(['ready','whole'].includes(row[7]) && row[3]===0 && row[4]<.25 && row[5]>0 && row[6],JSON.stringify(row));
    }
}
async function run() {
    let main;
    if(!process.env.MAP_ONLY) {
        main=await off('?map2=0',true);
        for(const query of ['?map2=0']) {
            const other=await off(query,false);
            assert.deepEqual(other.result,main.result);
            for(const key of ['hud','hub']) assert.ok(other[key].equals(main[key]),key+' pixels');
        }
    }
    const p=await boot('?map2=1');
    const state=await capture(p);
    console.log('on',state.scene);
    if(main) assert.deepEqual(state.scene,main.result.scene);
    await testMap(p);
    console.log('input and layout PASS');
    await arrivals(p);
    assert.deepEqual(errors,[]);
    await offline(p);
    assert.deepEqual(errors,[]);
    console.log('RESULT: PASS T-053');
}
try { await run(); } finally { await browser.close(); }

async function testMap(p) {
    const metrics=await p.evaluate(()=>{
        const v=__VH,m=v.map2,s=m.stats,d=v.world2.drawLand.sources;
        const counts=[d.roads.filter(r=>!r.needsDeck || r.deck).length,...d.layers.map(([,a])=>a.streets?.length ?? a.roads?.length ?? 0)];
        const canvas=document.querySelector('#radar-container canvas:last-child'), g=canvas.getContext('2d');
        const start=performance.now()+200, n=s.updates;
        let north=0;
        const text=g.fillText.bind(g);
        g.fillText=(t,x,y)=>{if(t==='N') north=y; text(t,x,y);};
        const h=v.PLAYER.heading;
        v.PLAYER.heading=0; m.radar(start);
        const south=north;
        v.PLAYER.heading=Math.PI; m.radar(start+100);
        const up=north;
        g.fillText=text;
        v.PLAYER.heading=h;
        const pos=v.PLAYER.group.position, x=pos.x;
        for(let i=0;i<1000;i++) {
            pos.x=x+100*Math.sin(i*.005);
            m.radar(start+200+i*10);
        }
        pos.x=x; m.radar(start+10200);
        const z=500;
        return {...s,counts,south,up,updatesDelta:s.updates-n,
            roundTrip:m.ground(-1100,m.project(-1100,z))-z,avg:s.miniMs/s.updates};
    });
    console.log('PHONE_MED',metrics);
    assert.deepEqual(metrics.roads,metrics.counts);
    assert.ok(metrics.south>50 && metrics.up< -50 && metrics.updatesDelta===103);
    assert.ok(metrics.avg<2 && Math.abs(metrics.roundTrip)<.01);
    await shot(p,'minimap');
    const first=await p.evaluate(async()=>{
        const m=__VH.map2,t=performance.now();
        __VH.openGameHub();
        while(!m.stats.draws) await new Promise(r=>requestAnimationFrame(r));
        await new Promise(r=>requestAnimationFrame(r));
        return [performance.now()-t,m.stats.drawMs];
    });
    console.log('first frame, synchronous paint (ms)',first);
    assert.ok(first[0]<1500 && first[1]<100);
    const tap=async selector=>{ await p.locator(selector).tap({timeout:5000}); await frame(p); };
    await p.evaluate(()=>{
        const v=__VH;
        v.PLAYER.group.position.set(96,3,24);
        v.PLAYER.heading=Math.PI*5/6;
    });
    await tap('[data-key=tower]');
    await frame(p);
    await shot(p,'full');
    await tap('.m2 .navigate');
    assert.deepEqual(await p.evaluate(()=>[__VH.STATE.waypoint.x,__VH.STATE.waypoint.z]),[1570,-1680]);
    await tap('.m2 .places');
    await frame(p);
    await tap('.m2 .list button:last-child');
    assert.equal(await p.evaluate(()=>__VH.STATE.waypoint),null);
    await p.evaluate(()=>__VH.map2.view(-1050,560-100/Math.tan(46*Math.PI/180),390/900));
    await frame(p);
    await tap('[data-key=church]');
    await frame(p);
    await p.waitForFunction(()=>document.getElementById('center-banner').classList.contains('opacity-0'));
    await p.waitForTimeout(350);
    await shot(p,'hills');
    await p.touchscreen.tap(422,195); await frame(p);
    await p.touchscreen.tap(422,195); await frame(p);
    await tap('.m2 .navigate');
    assert.ok(await p.evaluate(()=>Math.abs(__VH.map2.project(-1050,__VH.STATE.waypoint.z)-463)<2));
    await p.evaluate(()=>{__VH.PLAYER.group.position.copy(__VH.PLAYER.body.position);});
    await p.keyboard.press('Escape');
    await p.keyboard.press('m');
    await frame(p);
    assert.ok(await p.locator('.m2.screen').isVisible());
    await p.keyboard.press('m');
    for(const [width,height] of [[667,375],[844,390],[1024,768],[1440,900],[390,844]]) {
        await p.setViewportSize({width,height});
        await frame(p);
        for(let drive=0;drive<2;drive++) {
            const bad=await p.evaluate(()=>{
                const rect=s=>document.querySelector(s).getBoundingClientRect(), errors=[];
                if(document.querySelector('.nearby')) errors.push('landmark bar');
                const a=rect('#radar-container');
                for(const s of ['#status-column','#joystick-zone','#steer-cluster','#context-controls','#drive-controls-cluster','#foot-controls-cluster','#zone-arrival']) {
                    const b=rect(s);
                    if(a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top && b.width*b.height) errors.push(['#radar-container',s]);
                }
                __VH.toggleEnterExitCar();
                return errors;
            });
            assert.deepEqual(bad,[],width+'x'+height);
        }
        await p.evaluate(()=>__VH.openGameHub());
        await frame(p);
        await p.evaluate(()=>document.querySelector('[data-key=wheel]').click());
        await frame(p);
        const b=await p.locator('.m2 .card').boundingBox();
        assert.ok(b && b.x>=60 && b.y>=0 && b.x+b.width<=width-46 && b.y+b.height<=height);
        await p.keyboard.press('Escape');
    }
    await p.setViewportSize({width:844,height:390});
    await p.evaluate(()=>__VH.changeLanguage('en'));
    await p.evaluate(()=>__VH.openGameHub());
    await frame(p);
    await tap('[data-key=tower]');
    assert.match(await p.locator('.m2 .card').innerText(),/Tokyo Tower/);
    await p.evaluate(()=>{__VH.DELIVERY.job={};});
    await tap('.m2 .card .dark');
    assert.ok(await p.locator('.m2.screen').isVisible());
    await p.evaluate(()=>{__VH.DELIVERY.job=null;__VH.closeModals();});
}
async function offline(p) {
    const files=readdirSync('js/map2').map(f=>'./js/map2/'+f);
    await p.evaluate(async files=>{
        await navigator.serviceWorker.ready;
        const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('vh-')));
        await cache.addAll(files); // simulate the maintainer's PRECACHE additions
    },files);
    // End the online session (including streaming workers) before disconnecting.
    const game=p.url();
    await p.goto('about:blank');
    await p.context().setOffline(true);
    await p.goto(game,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.__VH?.map2);
    await p.evaluate(()=>__VH.openGameHub());
    await p.waitForFunction(()=>__VH.map2.stats.draws>0);
    console.log('offline PASS',files);
}
