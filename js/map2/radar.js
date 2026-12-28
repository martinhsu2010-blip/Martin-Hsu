import {paint} from './layers.js';
import {icons} from './places.js';

const navy='#1f2a44', gold='#fbbf24';
export function mini(api,places,land,layers,stats,travel) {
    const host=document.getElementById('radar-container'), canvas=document.createElement('canvas');
    canvas.width=canvas.height=292;
    host.append(canvas);
    const g=canvas.getContext('2d',{willReadFrequently:true}), cache=document.createElement('canvas');
    cache.width=cache.height=768;
    const bg=cache.getContext('2d',{willReadFrequently:true}), scale=1.1;
    const card=document.createElement('div');
    card.className='m2 glass nearby';
    card.innerHTML='<i></i><div><strong></strong><small></small></div><button></button>';
    card.hidden=true;
    host.after(card);
    const button=card.lastChild, title=card.children[1].firstChild, sub=title.nextSibling;
    const distances=Array.from({length:251},(_,i)=>i+' m');
    const glyphs=places.map(p=>{
        const img=new Image();
        const svg=icons[p.key].replace('<svg','<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round"');
        img.src='data:image/svg+xml,'+encodeURIComponent(svg);
        return img;
    });
    let last=-Infinity,cx=Infinity,cy=Infinity,near=null,lang='',meters=-1;
    button.onclick=()=>api.fastTravelTo(near.arrival);
    function dot(x,y,r,c) {
        g.beginPath(); g.arc(x,y,r,0,7); g.fillStyle=c; g.fill();
    }
    function bake(pos) {
        cx=pos.x; cy=pos.z;
        paint(bg,land.flat,layers,cx,cy,scale*1.5,1,768,768);
    }
    bake(api.getActivePosition());
    function render(now) {
        if(document.hidden || api.radar.actions.open || now-last<100) return;
        last=now;
        const start=performance.now(), pos=api.getActivePosition();
        // Same forward (+Z) projection as getForwardHeading, without a temporary Vector3.
        const q=api.STATE.mode==='CAR' && api.STATE.currentVehicle?.chassisGroup.quaternion;
        const angle=(q?Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y)):api.getActiveHeading())-Math.PI;
        const c=Math.cos(angle),s=Math.sin(angle);
        if(Math.abs(pos.x-cx)>120 || Math.abs(pos.z-cy)>120) {
            bake(pos);
        }
        g.setTransform(2,0,0,2,146,146);
        g.save(); g.rotate(angle);
        g.drawImage(cache,(cx-pos.x)*scale-256,(cy-pos.z)*scale-256,512,512);
        for(let i=0;i<api.vehicles.length;i++) {
            const v=api.vehicles[i];
            if(v===api.STATE.currentVehicle || !v.chassisGroup.visible) continue;
            const p=v.chassisBody.position;
            dot((p.x-pos.x)*scale,(p.z-pos.z)*scale,v.isPolice?4:2.8,
                v.isPolice && Math.floor(api.STATE.time*10)%2===0?'#ef4444':'#38bdf8');
        }
        g.restore();
        let candidate=null, distance=250;
        for(let i=0;i<places.length;i++) {
            const p=places[i],dx=p.x-pos.x,dz=p.z-pos.z,d=Math.sqrt(dx*dx+dz*dz);
            if(d<=distance) { candidate=p; distance=d; }
            const x=(dx*c-dz*s)*scale,y=(dx*s+dz*c)*scale;
            if(Math.abs(x)>84 || y < -75 || y>101) continue;
            dot(x,y-16,13,'white'); dot(x,y-16,11.5,navy);
            g.beginPath(); g.moveTo(x-4,y-6); g.lineTo(x,y); g.lineTo(x+4,y-6); g.fill();
            if(glyphs[i].naturalWidth) g.drawImage(glyphs[i],x-8,y-24,16,16);
        }
        const wp=api.STATE.waypoint;
        if(wp) {
            const dx=wp.x-pos.x,dz=wp.z-pos.z,x=(dx*c-dz*s)*scale,y=(dx*s+dz*c)*scale;
            const r=Math.max(1,Math.abs(x)/59,Math.abs(y)/59,Math.hypot(x,y)/77);
            dot(x/r,y/r,7,navy); dot(x/r,y/r,5,gold);
            if(r>1) {
                g.save(); g.translate(x/r,y/r); g.rotate(Math.atan2(y,x));
                g.beginPath(); g.moveTo(11,0); g.lineTo(2,-4); g.lineTo(2,4); g.fill(); g.restore();
            }
        }
        dot(s*61,-c*61,8,navy);
        g.font='bold 10px sans-serif'; g.textAlign='center'; g.fillStyle='white'; g.fillText('N',s*61,-c*61+3.5);
        g.beginPath(); g.moveTo(0,-10); g.lineTo(8,9); g.lineTo(0,5); g.lineTo(-8,9); g.closePath();
        g.strokeStyle=navy; g.lineWidth=2.6; g.fill(); g.stroke();
        if(candidate!==near || lang!==api.language()) {
            near=candidate; lang=api.language(); card.hidden=!near;
            if(near) {
                card.firstChild.innerHTML=icons[near.key]; title.textContent=near.name;
                button.textContent=travel();
            }
        }
        if(near && meters!==Math.round(distance)) sub.textContent=distances[meters=Math.round(distance)];
        stats.updates++; stats.miniMs+=performance.now()-start;
    }
    return {render,invalidate(){ cx=Infinity; }};
}
