// Run from repo root with Playwright 1.55.0 and a local HTTP server.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
assert.equal(require('playwright/package.json').version, '1.55.0');
const browser = await chromium.launch({executablePath: process.env.CHROMIUM,
    args: ['--js-flags=--expose-gc','--enable-precise-memory-info','--enable-unsafe-swiftshader','--no-sandbox']});
try {
    async function open(url) {
        const page = await browser.newPage({userAgent:'Android Mobile',viewport:{width:480,height:270},serviceWorkers:'block'});
        page.on('console',m=>{if(m.text().startsWith('photo')) console.log(m.text());});
        page.on('pageerror', e => console.error(e.message));
        await page.addInitScript(() => {
            localStorage.setItem('vh_settings',JSON.stringify({quality:'LOW',qualityDevice:'PHONE'}));
            const raf = requestAnimationFrame.bind(window);
            window.requestAnimationFrame = cb => cb.name === 'animate' ? 0 : raf(cb);
        });
        page.setDefaultTimeout(180000);
        await page.goto(url+'?world=2');
        await page.waitForFunction(() => window.__VH?.world2?.chunks > 0);
        return page;
    }
    const page=await open(process.argv[2] || 'http://127.0.0.1:8080/');
    // Pair the same PHONE_LOW physics/update frames on two servers. No drawing
    // or asynchronous model loads inside timed batches. Retained heap after GC.
    async function frames() {
        const {STATE,WORLD,world2:w,physicsWorld,PLAYER} = __VH;
        const car = WORLD.vehicles[0], b=car.chassisBody, dt=1/60;
        STATE.mode='CAR';
        STATE.currentVehicle=car;
        PLAYER.body.position.set(0,500,0);
        PLAYER.body.sleep();
        const {x,z}=w.PLACES.spawn;
        if (!window.primed) {
            b.position.set(x+5,w.heightAt(x+5,z+4)+1.15,z+4);
            b.velocity.setZero();
            b.angularVelocity.setZero();
            b.quaternion.set(0,0,0,1);
            b.aabbNeedsUpdate=true;
            b.wakeUp();
            w.prime(b.position.x,b.position.z);
            window.primed=true;
        }
        const start=performance.now();
        for (let i=0;i<600;i++) {
            STATE.time+=dt;
            w.update(b.position.x,b.position.z,dt);
            physicsWorld.step(dt);
            car.update(dt);
        }
        return (performance.now()-start)/600;
    }
    if (process.env.BASE_URL) {
        const base=await open(process.env.BASE_URL);
        const ratios=[];
        for (let i=0;i<18;i++) {
            const order=i%2?[base,page]:[page,base], times=[];
            for (const p of order) times.push(await p.evaluate(frames));
            if (i<3) continue;
            if (i%2) times.reverse();
            ratios.push(times[0]/times[1]);
            console.log('D6 ms/frame',...times);
        }
        const median=ratios.sort((a,b)=>a-b)[7];
        console.log('D6 paired ratio',median);
        if (!(median<=1.03)) process.exitCode=1;
        await base.close();
    }
    const results = await page.evaluate(async () => {
        const {DECKS,ROADS2} = await import('/js/world2/roads.js');
        const {world2:w,PLAYER,STATE,WORLD,physicsWorld} = __VH;
        const car = WORLD.vehicles[0], dt = 1/60;
        const dist = ([x,z],[u,v]) => Math.hypot(x-u,z-v);
        function path(pts) {
            const s = [0];
            for (let i=1;i<pts.length;i++) s.push(s[i-1]+dist(pts[i-1],pts[i]));
            return {length:s.at(-1),at(t) {
                let i = 1;
                while (i<s.length-1 && t>s[i]) i++;
                const f = (t-s[i-1])/(s[i]-s[i-1]);
                return [i,f,...pts[i-1].map((x,k)=>x+f*(pts[i][k]-x))];
            }};
        }
        const {deckIndex} = await import('/js/world2/roadmesh.js');
        const seams = [], ends = [];
        for (const d of DECKS) {
            if (d.kind==='platform') continue;
            // Adjacent spans may share an endpoint. Check each footprint independently
            // as well as the installed index wherever the road continues on land.
            const single = deckIndex([d]);
            for (const end of [0,-1]) {
                const p = d.pts.at(end), ref = d.y.at(end);
                if (dist(p,[1950,300])<1e-5) continue;
                const inside = path(end ? [...d.pts].reverse() : d.pts);
                for (const offset of [0.5,2,17.5]) {
                    const q = inside.at(-offset).slice(2);
                    const installed=w.deckHeightAt(...q);
                    const other=installed===null?[]:DECKS.filter(a=>a!==d&&deckIndex([a])(...q)!==null).map(a=>a.id);
                    ends.push({id:d.id,end,offset,installed,other,pass:single(...q)===null && (installed===null || other.length>0)});
                }
                for (const r of ROADS2) {
                    if (DECKS.some(a=>a.id===r.id)) continue;
                    const pts = dist(p,r.pts[0])<1e-5 ? r.pts : [...r.pts].reverse();
                    if (dist(p,pts[0])>=1e-5) continue;
                    const road = path(pts);
                    const point = t => (t<0?inside:road).at(Math.abs(t)).slice(2);
                    const deck = t => w.deckHeightAt(...point(t),ref);
                    const h = t => deck(t) ?? w.heightAt(...point(t));
                    let hi = 0;
                    while (hi<road.length && deck(hi)!==null) hi+=0.1;
                    if (hi>=road.length) throw Error('Missing seam '+r.id);
                    let lo = hi-0.1;
                    for (let k=0;k<40;k++) {
                        const mid = (lo+hi)/2;
                        if (deck(mid)===null) hi=mid;
                        else lo=mid;
                    }
                    const jump = Math.abs(h(hi+0.01)-h(lo-0.01));
                    const slope = Math.abs((h(lo)-h(lo-3))-(h(hi+3)-h(hi)))/3;
                    const known = [].includes(d.id+'|'+r.id);
                    seams.push({id:d.id,end,road:r.id,s:lo,jump,slope,known,pass:jump<=0.06 && slope<=0.04});
                }
            }
        }
        const standing = [];
        function drop(id,x,z,y,driving,yaw) {
            STATE.mode = driving?'CAR':'FOOT';
            STATE.currentVehicle = driving?car:null;
            const b = driving?car.chassisBody:PLAYER.body;
            const other = driving?PLAYER.body:car.chassisBody;
            other.position.set(w.PLACES.spawn.x,30,w.PLACES.spawn.z);
            other.aabbNeedsUpdate = true;
            other.sleep();
            b.position.set(x,y+1.5,z);
            b.quaternion.setFromEuler(0,yaw,0);
            b.velocity.setZero();
            b.angularVelocity.setZero();
            b.aabbNeedsUpdate = true;
            b.wakeUp();
            const p = b.position;
            let wet = false;
            for (let i=0;i<180;i++) {
                STATE.time+=dt;
                w.update(p.x,p.z,dt);
                physicsWorld.step(dt);
                if (driving) car.update(dt);
                else PLAYER.updatePlayer(dt);
                const water = w.waterAt(p.x,p.z);
                const rules = w.swim.RULES;
                if (water && water.depth>=rules.minDepth &&
                    p.y-(driving?rules.carRest:rules.stand)<water.level) wet=true;
            }
            b.updateAABB();
            // The visible body (excluding tires) hangs below the collision box.
            // Record both planes so the freeway control exposes the difference.
            car.chassisGroup.updateMatrixWorld(true);
            const bodyBox=new __VH.THREE.Box3().setFromObject(car.carModel||car.fallbackVisualGroup);
            const collisionBottom=b.aabb.lowerBound.y;
            const bottom = driving?bodyBox.min.y:p.y-1.22, drift = Math.hypot(p.x-x,p.z-z);
            const tires = driving ? car.vehicle.wheelInfos.map(wheel=>wheel.worldTransform.position.y-wheel.radius) : [];
            standing.push({id,driving,y,bottom,collisionBottom,drift,wet,tires,
                pass:Math.abs(bottom-y)<=0.4 && drift<0.5 && !wet});
        }
        for (const d of DECKS) {
            const route = path(d.pts);
            for (const f of [0.5,0.25,0.75]) {
                const [i,t,x,z] = route.length ? route.at(route.length*f) :
                    [0,0,d.pts[0][0]+(2*f-1)*d.half,d.pts[0][1]];
                const y = i ? d.y[i-1]+t*(d.y[i]-d.y[i-1]) : d.y[0];
                const yaw=i?Math.atan2(d.pts[i][0]-d.pts[i-1][0],d.pts[i][1]-d.pts[i-1][1]):0;
                for (const driving of [true,false]) drop(d.id+'@'+f,x,z,y,driving,yaw);
            }
        }
        const under = [];
        for (const d of DECKS.filter(d=>d.over)) {
            const freeway = ROADS2.find(r=>r.id===d.over);
            const cross = ([a,b],[c,e])=>a*e-b*c;
            const sub = (a,b)=>a.map((v,k)=>v-b[k]);
            let hit,yaw;
            for (let i=1;i<d.pts.length;i++) for (let j=1;j<freeway.pts.length;j++) {
                const a=d.pts[i-1], b=freeway.pts[j-1];
                const u=sub(d.pts[i],a),v=sub(freeway.pts[j],b),delta=sub(b,a);
                const t=cross(delta,v)/cross(u,v), f=cross(delta,u)/cross(u,v);
                if (t>=0 && t<=1 && f>=0 && f<=1) { hit=a.map((q,k)=>q+t*u[k]); yaw=Math.atan2(...v); }
            }
            if (!hit) throw Error('No crossing '+d.id);
            for (const driving of [true,false]) {
                for (const offset of [-2.5,0,2.5]) {
                    const x=hit[0]+offset*Math.sin(yaw), z=hit[1]+offset*Math.cos(yaw);
                    const y=w.heightAt(x,z);
                    drop(d.id,x,z,y,driving,yaw);
                    const row=standing.pop();
                    row.offset=offset;
                    row.tireError=driving?Math.max(...row.tires.map(t=>Math.abs(t-y))):null;
                    under.push(row);
                }
            }
        }
        // D3. Use only throttle and steering after releasing the car from rest.
        const drives = [];
        function drive(id,approach,reverse=false) {
            const d=DECKS.find(d=>d.id===id);
            const points=reverse?[...d.pts].reverse():d.pts;
            const before=ROADS2.find(r=>r.id===approach);
            const incoming=!approach?points:dist(before.pts[0],points[0])<1e-5?[...before.pts].reverse():before.pts;
            const lead=path(incoming), span=path(points);
            const at=s=>s<0?lead.at(lead.length+s):span.at(s);
            const start=approach?-60:0;
            const [, ,x,z]=at(start), [, ,u,v]=at(start+5);
            const b=car.chassisBody,p=b.position;
            STATE.mode='CAR';
            STATE.currentVehicle=car;
            PLAYER.body.position.set(0,500,0);
            PLAYER.body.sleep();
            b.position.set(x,(w.deckHeightAt(x,z)??w.heightAt(x,z))+1.15,z);
            b.quaternion.setFromEuler(0,Math.atan2(u-x,v-z),0);
            b.velocity.setZero();
            b.angularVelocity.setZero();
            b.aabbNeedsUpdate=true;
            b.wakeUp();
            car.steerSmooth=0;
            car.currentGear=1;
            car.shiftTimer=0;
            w.prime(x,z);
            const input=__VH.INPUT;
            input.forward=true;
            input.joyActive=true;
            let s=start,peak=0,low=Infinity,off=0,stalled=0;
            for(let i=0;i<60*120;i++) {
                const speed=Math.hypot(b.velocity.x,b.velocity.z);
                peak=Math.max(peak,speed);
                const [, ,tx,tz]=at(s+Math.max(7,0.55*speed));
                const error=Math.atan2(tx-p.x,tz-p.z)-car.getForwardHeading();
                input.joyX=Math.max(-1,Math.min(1,-1.6*Math.sin(error)));
                STATE.time+=dt;
                w.update(p.x,p.z,dt);
                physicsWorld.step(dt);
                car.update(dt);
                const gap=t=>dist(at(t).slice(2),[p.x,p.z]);
                while (gap(s+0.1)<gap(s)) s+=0.1;
                if (s>=0) {
                    const [k,t]=span.at(Math.min(s,span.length));
                    const j=reverse?d.y.length-k:k-1;
                    const y=d.y[j]+t*(d.y[j+(reverse?-1:1)]-d.y[j]);
                    low=Math.min(low,p.y-y);
                    off=Math.max(off,gap(s));
                }
                stalled=speed<0.1?stalled+1:0;
                if (s>=span.length || stalled>180 || off>d.half+0.5 || low<-.5) break;
            }
            input.forward=input.joyActive=false;
            input.joyX=0;
            drives.push({id,reverse,s,length:span.length,peak,low,off,x:p.x,z:p.z,
                pass:s>=span.length && off<=d.half+0.5 && low>=-.5});
        }
        drive('I12–I15#159','I12–I15#0');
        drive('Ridgeview–Orchards#12','Ridgeview–Orchards#0');
        drive('Ridgeview–Orchards#12','Ridgeview–Orchards#22',true);
        drive('C20–C21#0','C19–C20#16');
        const trunk=ROADS2.filter(r=>r.link==='I16–I15');
        for(const end of [0,-1]){
            const leg=trunk.at(end);
            drive(leg.id,null,end===-1);
            drive(leg.id,trunk.at(end===0?1:-2).id,end===0);
        }
        return {seams,ends,standing,under,drives};
    });
    for (const [name,rows] of Object.entries(results)) {
        console.log(name,rows.filter(r=>r.pass).length,'/',rows.length);
        for (const row of rows) console.log(JSON.stringify(row));
        if (!rows.length || rows.some(r=>!r.pass)) process.exitCode=1;
    }
    const {DECKS,ROADS2}=await import('../../js/world2/roads.js');
    const expectedEnds=[],expectedSeams=[];
    for(const d of DECKS.filter(d=>d.kind!=='platform'))for(const end of [0,-1]){
        const [x,z]=d.pts.at(end);
        if(Math.hypot(x-1950,z-300)<1e-5)continue;
        for(const offset of [.5,2,17.5])expectedEnds.push([d.id,end,offset]);
        for(const r of ROADS2.filter(r=>!r.deck))
            if([r.pts[0],r.pts.at(-1)].some(([u,v])=>Math.hypot(x-u,z-v)<1e-5))
                expectedSeams.push([d.id,end,r.id]);
    }
    assert.equal(results.standing.length,DECKS.length*6);
    assert.equal(results.under.length,DECKS.filter(d=>d.over).length*6);
    assert.deepEqual(results.ends.map(r=>[r.id,r.end,r.offset]),expectedEnds);
    assert.deepEqual(results.seams.map(r=>[r.id,r.end,r.road]),expectedSeams);
    assert(results.seams.every(r=>!r.known&&r.pass));
    const legs=ROADS2.filter(r=>r.link==='I16–I15'&&r.deck&&(r.from==='I16'||r.to==='I15'));
    assert.equal(legs.length,2);
    for(const leg of legs)
        for(const reverse of [false,true])assert(results.drives.some(r=>r.id===leg.id&&r.reverse===reverse&&r.pass));
    await page.reload();
    await page.waitForFunction(()=>window.__VH?.world2?.chunks>0);
    await page.evaluate(capture=>window.capture=capture,!!process.env.SHOTS);
    // Real vehicle, at rest after three seconds, photographed with a test camera.
    for (const [name,id] of [['I15','I15'],['C20','C20–C21#0'],['overpass','Ridgeview–Orchards#12']]) {
        const result=await page.evaluate(async id=>{
            const {DECKS}=await import('/js/world2/roads.js');
            const d=DECKS.find(d=>d.id===id),i=Math.floor(d.pts.length/2);
            const [x,z]=d.pts[i], [u,v]=d.pts[i+1]||[x+1,z+0.3];
            const yaw=Math.atan2(u-x,v-z), y=d.y[i], dt=1/60;
            const {STATE,WORLD,world2:w,physicsWorld,renderer,camera,scene,PLAYER}=__VH;
            const car=WORLD.vehicles[0],b=car.chassisBody;
            STATE.mode='CAR';
            STATE.currentVehicle=car;
            PLAYER.body.sleep();
            b.position.set(x,y+1.5,z);
            b.velocity.setZero();
            b.angularVelocity.setZero();
            b.quaternion.setFromEuler(0,yaw,0);
            b.aabbNeedsUpdate=true;
            b.wakeUp();
            w.prime(x,z);
            function run(n) {
                for(let j=0;j<n;j++){
                    STATE.time+=dt;
                    w.update(b.position.x,b.position.z,dt);
                    physicsWorld.step(dt);
                    car.update(dt);
                }
            }
            run(180);
            if (id==='I15') {
                run(600);
                gc();
                gc();
                const before=performance.memory.usedJSHeapSize;
                run(600);
                gc();
                gc();
                window.heapDelta=performance.memory.usedJSHeapSize-before;
            }
            console.log('photo',id,JSON.stringify([b.position,b.quaternion,b.velocity,car.chassisGroup.position,car.bodyPivot.rotation.x]));
            if (Math.hypot(b.position.x-x,b.position.z-z)>=0.5 || Math.abs(b.position.y-y)>1)
                window.holdFailed=true;
            if (!window.capture) return;
            const side=d.over?10:6, back=d.over?6:5;
            camera.position.set(x+side*Math.cos(yaw)-back*Math.sin(yaw),y+(d.over?4:2.6),z-side*Math.sin(yaw)-back*Math.cos(yaw));
            camera.lookAt(x,y+0.6,z);
            __VH.applySkyPreset(1);
            camera.aspect=16/9;
            camera.updateProjectionMatrix();
            renderer.setPixelRatio(1);
            renderer.setSize(1280,720,false);
            renderer.render(scene,camera);
            return renderer.domElement.toDataURL();
        },id);
        if (result) writeFileSync(process.env.SHOTS+'/'+name+'.png', Buffer.from(result.split(',')[1],'base64'));
    }
    if (await page.evaluate(()=>window.holdFailed)) process.exitCode=1;
    const delta=await page.evaluate(()=>window.heapDelta);
    console.log('D6 retained bytes',delta);
    if (!(delta<524288)) process.exitCode=1;
} finally {
    await browser.close();
}
// T-032 L2a-3b rail and drive gates (RD2-RD4, RD7) run in the same CI job.
const drive = spawnSync(process.execPath, ['tools/world2/drive_all_check.mjs', process.argv[2] || 'http://127.0.0.1:8080/'], {stdio: 'inherit'});
if (drive.status !== 0) process.exitCode = 1;
