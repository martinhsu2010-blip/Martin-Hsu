const id=name=>document.getElementById(name);
const clean=text=>text.replace(/[\p{Extended_Pictographic}\uFE0F]/gu,'').trim();
export function drivingHUD(api,prefs,t) {
    const {STATE:s,vehicles,world,tr}=api;
    const card=id('status-card'),rpm=id('hud-rpm-bar'),nitro=id('hud-nitro-bar');
    const speed=id('hud-speed'),gear=id('hud-gear'),value=id('hud-rpm-text'),action=id('btn-car-action-label');
    card.append(id('hud-rpm-wrap'),id('hud-nitro-wrap'));
    id('btn-drive-nitro').querySelector('path').setAttribute('d','M12 2S5 11 5 15a7 7 0 0 0 14 0c0-4-7-13-7-13Z');
    const fps=document.createElement('output');
    fps.id='u-fps';
    fps.hidden=true;
    id('game-hud').append(fps);
    // Original translated notices may include a decorative emoji.
    const notices=new MutationObserver(records=>{
        for(const {target} of records) {
            if(target.children.length) continue;
            const text=clean(target.textContent);
            if(text!==target.textContent) target.textContent=text;
        }
    });
    for(const el of [id('banner-title'),id('banner-sub'),id('pursuit-status-label'),id('mission-title'),
        id('explore-picks-title'),id('desktop-hints')]) {
        for(const part of el.querySelectorAll('[data-i18n]')) part.textContent=clean(part.textContent);
        notices.observe(el,{childList:true,subtree:true});
    }
    let km=-1,r=-1,n=-1,g=null,zone=null,near,mode,lang,frames=0,stamp=0;
    return function render() {
        const pos=api.getActivePosition(),car=s.mode==='CAR'?s.currentVehicle:null;
        if(!car) {
            let closest=null,min=144;
            for(let i=0;i<vehicles.length;i++) {
                const v=vehicles[i];
                if(!v.chassisGroup.visible) continue;
                const p=v.chassisBody.position,d=(p.x-pos.x)**2+(p.z-pos.z)**2;
                if(d<min) { closest=v; min=d; }
            }
            s.nearestVehicle=closest;
        }
        const changed=lang!==api.language();
        if(mode!==s.mode || near!==s.nearestVehicle || changed) {
            mode=s.mode; near=s.nearestVehicle; lang=api.language();
            action.textContent=car?t('下車','Exit'):near?t('上車','Enter'):t('召喚跑車','Summon');
            id('btn-car-action').setAttribute('aria-label',!car && near?tr('enter')+near.name:action.textContent);
        }
        const k=Math.round(api.getActiveSpeed()*3.6);
        if(k!==km) speed.textContent=km=k;
        const next=car?(car.currentGear===-1?-1:k<1?0:car.currentGear):null;
        if(next!==g || changed) {
            g=next;
            gear.textContent=!car?tr('label_foot'):g===-1?'R':g?'G'+g:'N';
        }
        if(car) {
            const rev=Math.round(car.rpm),boost=Math.round(car.nitro);
            if(r!==rev) {
                r=rev; value.textContent=r+' RPM';
                rpm.style.width=Math.min(100,r/78)+'%';
            }
            if(n!==boost) { n=boost; nitro.style.width=n+'%'; }
        }
        const key=world.districtAt(pos.x,pos.z);
        if(zone!==key || changed) {
            zone=key;
            api.updateZoneArrival(key,tr(key));
        }
        if(prefs.fps && !window.__VH.diag) {
            const now=performance.now();
            if(fps.hidden) { fps.hidden=false; stamp=now; frames=0; }
            frames++;
            if(now-stamp>=500) {
                const text=Math.round(1000*frames/(now-stamp))+' FPS';
                if(text!==fps.textContent) fps.textContent=text;
                stamp=now; frames=0;
            }
        } else if(!fps.hidden) fps.hidden=true;
    };
}
