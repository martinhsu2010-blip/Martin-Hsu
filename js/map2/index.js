import {icons,tabs,districts,landmarks} from './places.js';
import {style} from './style.js';
import {terrain} from './terrain.js';
import {compile,paint} from './layers.js';
import {mini} from './radar.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const flat=(_,z)=>z;
function element(parent,tag,cls='',html='') {
    const el=document.createElement(tag);
    el.className=cls;
    el.innerHTML=html;
    parent.append(el);
    return el;
}
function button(parent,cls,html,click) {
    const b=element(parent,'button',cls,html);
    b.type='button';
    b.onclick=click;
    return b;
}

export async function install(api) {
    const {world,STATE,getActivePosition,language}=api;
    const stats={updates:0,miniMs:0,maxSlice:0,draws:0};
    const start=performance.now();
    let slice=start;
    async function run(it) {
        let result;
        while(!(result=it.next()).done) {
            if(performance.now()-slice<8) continue;
            stats.maxSlice=Math.max(stats.maxSlice,performance.now()-slice);
            if(globalThis.scheduler?.yield) await scheduler.yield();
            else await new Promise(resolve=>setTimeout(resolve,0));
            slice=performance.now();
        }
        return result.value;
    }
    const land=await run(terrain(world,stats));
    const sources=world.drawLand.sources, local=[], big=[];
    async function build(row,i) {
        local[i]=await run(compile(row,flat));
        big[i]=await run(compile(row,land.project));
        stats.roads=big.map(b=>b.roads);
        stats.vertices=big.reduce((n,b)=>n+b.vertices,0)*2;
    }
    await build(['island',sources],0);
    for(let i=0;i<sources.layers.length;i++) await build(sources.layers[i],i+1);
    stats.buildMs=performance.now()-start;
    element(document.head,'style').textContent=style;
    const places=landmarks(api), en=()=>language()==='en', travel=()=>en()?'Travel':'傳送';
    const radar=mini(api,places,land,local,stats,travel);
    const panel=document.getElementById('world-map'), root=element(panel,'section','m2 screen');
    // The game's document-wide double-tap guard cancels the second button click.
    // Map gestures already own touch-action, including repeated zoom taps.
    root.addEventListener('touchend',e=>e.stopPropagation(),{passive:true});
    const canvas=element(root,'canvas'), g=canvas.getContext('2d');
    const labels=districts.slice(0,9).map(()=>element(root,'span','label'));
    const pins=places.map(p=>button(root,'pin','<i>'+icons[p.key]+'</i>',()=>select(p)));
    pins.forEach((el,i)=>el.dataset.key=places[i].key);
    const rail=element(root,'div','glass rail');
    const panels=['world-map','garage-modal','hub-world','settings-modal'];
    const controls=Object.values(tabs).map((svg,i)=>button(rail,i?'':'dark',svg,()=>i?api.openGameHub(panels[i]):reset()));
    const card=element(root,'div','glass card');
    const list=element(root,'div','glass list');
    list.hidden=card.hidden=true;
    const zoom=element(root,'div','glass zoom');
    controls.push(button(root,'glass close','✕',api.closeWorldMap),
        button(root,'glass places','☷',showList),
        button(zoom,'','＋',()=>zoomAt(1.5)),button(zoom,'','−',()=>zoomAt(1/1.5)),
        button(zoom,'','◎',()=>{ focus(getActivePosition()); select(null); }));
    let selected=null, cx,cy,scale,fit,w,h,tilt,ratio,pending=false,opened=false;
    const screenX=x=>w/2+(x-cx)*scale;
    const screenY=(x,z)=>h/2+(land.project(x,z)-cy)*scale*tilt;
    const distance=p=>{
        const a=getActivePosition(),d=Math.hypot(p.x-a.x,p.z-a.z);
        return d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
    };
    function position(el,x,y) {
        el.style.left=x+'px'; el.style.top=y+'px';
    }
    function select(p) {
        selected=p; list.hidden=true; card.hidden=!p;
        if(p) {
            card.replaceChildren();
            const row=element(card,'div','row');
            element(row,'i','',icons[p.key] || tabs.map);
            const text=element(row,'div');
            element(text,'strong').textContent=p.name;
            element(text,'small').textContent=(p.key?districts[p.d][en()?1:0]+' · ':'')+distance(p);
            const actions=element(card,'div','row');
            if(p.arrival) button(actions,'dark',travel(),()=>api.fastTravelTo(p.arrival));
            button(actions,'navigate',en()?'Navigate':'導航',()=>{
                api.setWaypoint(p.x,p.z,p.name);
                select(null);
            });
        }
        request();
    }
    function showList() {
        if(!list.hidden) { list.hidden=true; return; }
        select(null);
        list.replaceChildren();
        for(const p of places) button(list,'',icons[p.key]+p.name,()=>{ focus(p); select(p); });
        for(const t of api.FAST_TRAVEL) button(list,'',tabs.world+t.name,()=>api.fastTravelTo(t));
        if(STATE.waypoint) button(list,'',en()?'Clear waypoint':'清除導航',()=>{
            api.clearWaypoint(); select(null);
        });
        list.hidden=false;
    }
    function focus(p) {
        cx=p.x; cy=land.project(p.x,p.z);
        scale=Math.max(scale,.45);
    }
    function view(x,y,s) {
        cx=x; cy=y; scale=s;
        request();
    }
    function reset() {
        w=root.clientWidth; h=root.clientHeight;
        fit=Math.min(h/4250,(w-108)/4500);
        ratio=Math.min(devicePixelRatio,2,(STATE.quality==='LOW'?2048:4096)/Math.max(w,h));
        canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
        const names=en()?['Map','Garage','World','Settings','Close','Places','Zoom in','Zoom out','Centre']:
            ['地圖','車庫','世界','設定','關閉','地點清單','放大','縮小','置中'];
        controls.forEach((el,i)=>el.setAttribute('aria-label',names[i]));
        labels.forEach((el,i)=>el.textContent=districts[i][en()?1:0]);
        pins.forEach((el,i)=>el.setAttribute('aria-label',places[i].name));
        view(250,40,fit);
        select(null);
    }
    const tiltAt=s=>Math.sin((54-8*clamp((s-fit)/Math.max(.01,.43-fit),0,1))*Math.PI/180);
    function draw() {
        pending=false;
        if(!opened) return;
        const t=performance.now();
        tilt=tiltAt(scale);
        g.setTransform(ratio,0,0,ratio,0,0);
        paint(g,land.relief,big,cx,cy,scale,tilt,w,h);
        for(let i=0;i<labels.length;i++) {
            const [,,x,z]=districts[i];
            labels[i].hidden=scale>.23 || scale<.075;
            position(labels[i],screenX(x),screenY(x,z));
        }
        places.forEach((p,i)=>{
            const el=pins[i];
            position(el,screenX(p.x),screenY(p.x,p.z));
            el.classList.toggle('on',selected===p);
        });
        const p=getActivePosition(), wp=STATE.waypoint;
        g.strokeStyle='#1f2a44'; g.lineWidth=2.6;
        if(wp) {
            g.beginPath(); g.arc(screenX(wp.x),screenY(wp.x,wp.z),6,0,7);
            g.fillStyle='#fbbf24'; g.fill(); g.stroke();
        }
        g.translate(screenX(p.x),screenY(p.x,p.z)); g.rotate(Math.PI-api.getActiveHeading());
        g.fillStyle='white'; g.beginPath(); g.moveTo(0,-10); g.lineTo(8,9);
        g.lineTo(0,5); g.lineTo(-8,9); g.closePath(); g.fill(); g.stroke();
        if(selected) {
            const x=screenX(selected.x),y=screenY(selected.x,selected.z);
            const cw=card.offsetWidth,ch=card.offsetHeight;
            position(card,clamp(x+30+cw>w-54?x-30-cw:x+30,68,w-54-cw),
                clamp(y>ch+12?y-ch:y-6,8,h-ch-8));
        }
        stats.draws++;
        stats.drawMs=performance.now()-t;
    }
    function request() {
        if(!pending && opened) { pending=true; requestAnimationFrame(draw); }
    }
    const fingers=new Map();
    function refresh() {
        const visible=!panel.classList.contains('hidden') && api.radar.actions.open;
        if(visible===opened) return;
        opened=visible;
        fingers.clear();
        if(opened) { reset(); controls[0].focus({preventScroll:true}); }
    }
    new MutationObserver(refresh).observe(panel,{attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',()=>{ if(opened) reset(); });
    sources.changed=async row=>{
        slice=performance.now();
        await build(row,sources.layers.indexOf(row)+1);
        radar.invalidate(); request();
    };
    function zoomAt(f,x=w/2,y=h/2) {
        const next=clamp(scale*f,fit*.75,4);
        const delta=1/scale-1/next;
        view(cx+(x-w/2)*delta,cy+(y-h/2)*(1/(scale*tiltAt(scale))-1/(next*tiltAt(next))),next);
    }
    canvas.onwheel=e=>{
        e.preventDefault();
        zoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY);
    };
    let moved=false;
    canvas.onpointerdown=e=>{
        canvas.setPointerCapture(e.pointerId);
        fingers.set(e.pointerId,e);
        moved=fingers.size>1;
    };
    canvas.onpointermove=e=>{
        const old=fingers.get(e.pointerId);
        if(!old) return;
        const x=e.clientX,y=e.clientY,dx=x-old.clientX,dy=y-old.clientY;
        if(!moved && Math.hypot(dx,dy)<4) return;
        moved=true;
        fingers.set(e.pointerId,e);
        if(fingers.size===2) {
            const other=[...fingers.values()].find(v=>v!==e);
            const a=x-other.clientX,b=y-other.clientY;
            zoomAt(Math.hypot(a,b)/Math.max(1,Math.hypot(a-dx,b-dy)),x-a/2,y-b/2);
        }
        view(cx-dx/scale/fingers.size,cy-dy/(scale*tiltAt(scale)*fingers.size),scale);
    };
    canvas.onpointercancel=e=>fingers.delete(e.pointerId);
    canvas.onpointerup=e=>{
        if(!fingers.delete(e.pointerId) || moved) return;
        if(selected || !list.hidden) return select(null);
        const x=cx+(e.clientX-w/2)/scale;
        const z=land.ground(x,cy+(e.clientY-h/2)/(scale*tilt));
        select({x,z,name:en()?'Waypoint':'導航點'});
    };
    return {radar:radar.render,refresh,stats,places,view,project:land.project,ground:land.ground};
}
