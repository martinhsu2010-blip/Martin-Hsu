import {tabs} from '../map2/places.js';
import {style} from './style.js';
import {drivingHUD} from './hud.js';

const id=name=>document.getElementById(name);
function add(parent,tag,cls='',text='') {
    const el=document.createElement(tag);
    el.className=cls;
    el.textContent=text;
    parent.append(el);
    return el;
}
function button(parent,cls,label,run) {
    const el=add(parent,'button',cls,label);
    el.type='button';
    el.setAttribute('aria-label',label);
    el.onclick=run;
    return el;
}
function change(name,value,event='change') {
    const el=id(name);
    el.value=value;
    el.dispatchEvent(new Event(event,{bubbles:true}));
}
function preferences() {
    let saved;
    try { saved=JSON.parse(localStorage.vh_ui); } catch {}
    return {fps:saved?.fps===true,turns:saved?.turns!==false,
        crowd:[.35,.65,1].includes(saved?.crowd)?saved.crowd:1};
}

export function install(api,radar) {
    const {STATE:s,world,language,tr,audio}=api,v=window.__VH;
    const t=(zh,en)=>language()==='en'?en:zh;
    const prefs=preferences();
    function apply() {
        radar.setTurns(prefs.turns);
        if(world.people) world.people.limit=prefs.crowd;
    }
    function save(key,value) {
        prefs[key]=value;
        apply();
        try { localStorage.vh_ui=JSON.stringify(prefs); } catch {}
    }
    apply();
    add(document.head,'style','',style);
    document.body.classList.add('ui2');
    const hud=drivingHUD(api,prefs,t);
    const dialog=id('quick-actions');
    const panels=['world-map','garage-modal','hub-world','settings-modal'].map(id);
    const rail=panels.map(el=>id(el.getAttribute('aria-labelledby')));
    rail.forEach((el,i)=>el.insertAdjacentHTML('beforeend',Object.values(tabs)[i]));
    const pages=panels.map((el,i)=>i?add(el,'section','u-page'):null);
    let category=0,muted=false,dawn=false;
    // The game normally resumes audio on every tap, including after a mute.
    const init=audio.init.bind(audio);
    audio.init=()=>{ if(!muted) init(); };
    function row(parent,key,label) {
        const r=add(parent,'div','u-row');
        r.dataset.control=key;
        add(r,'span','',label);
        return r;
    }
    function choices(parent,key,label,options,current,set) {
        const group=add(row(parent,key,label),'div','u-options');
        group.setAttribute('role','group');
        group.setAttribute('aria-label',label);
        function sync() {
            options.forEach(([value],i)=>group.children[i].setAttribute('aria-pressed',String(current()===value)));
        }
        for(const [value,text] of options) {
            const b=button(group,'',text,()=>{
                if(value!==current()) set(value);
                sync();
            });
            b.setAttribute('aria-label',label+' · '+text);
        }
        sync();
    }
    function toggle(parent,key,label,read,set) {
        const b=button(row(parent,key,label),'u-switch','',()=>{
            set(!read());
            sync();
        });
        b.setAttribute('aria-label',label);
        b.setAttribute('role','switch');
        function sync() { b.setAttribute('aria-checked',String(read())); }
        sync();
    }
    function settings(page) {
        const menu=add(page,'div','u-categories');
        add(menu,'h2','',t('設定','Settings'));
        const body=add(page,'div','u-scroll');
        const names=t(['畫面','操作','聲音','語言','進階'],['Display','Controls','Sound','Language','Advanced']);
        names.forEach((name,i)=>button(menu,'',name,()=>show(i)));
        function show(i) {
            category=i;
            names.forEach((_,j)=>menu.children[j+1].setAttribute('aria-pressed',String(i===j)));
            panels[2].append(hints);
            body.replaceChildren();
            body.scrollTop=0;
            if(i===0) {
                const levels={LOW:t('省電','Low'),MED:t('標準','Medium'),HIGH:t('高','High'),ULTRA:t('極高','Ultra')};
                choices(body,'quality',t('畫質','Quality'),api.levels.map(q=>[q,levels[q]]),()=>s.quality,q=>{
                    s.quality=q; s.qualityManual=true;
                    v.applyQualitySetting(); api.saveSettings();
                });
                choices(body,'fps-cap',t('幀率上限','Frame rate'),[[30,'30'],[60,'60'],[0,t('不限','Unlimited')]],
                    ()=>s.fpsCap,n=>change('fps-cap',n));
                choices(body,'camera',t('鏡頭視角','Camera'),t(['近','遠','引擎蓋','鳥瞰'],['Near','Far','Hood','Aerial']).map((x,i)=>[i,x]),
                    ()=>s.cameraMode,n=>{ s.cameraMode=n; });
                toggle(body,'fps',t('顯示 FPS','Show FPS'),()=>prefs.fps,x=>save('fps',x));
            } else if(i===1) {
                const r=row(body,'cam-sens',tr('camera_sensitivity'));
                const slider=id('cam-sens').cloneNode();
                slider.removeAttribute('id'); slider.className=''; slider.value=v.CAM.sens;
                slider.setAttribute('aria-label',tr('camera_sensitivity'));
                r.append(slider);
                const value=add(r,'b','',id('cam-sens-value').textContent);
                slider.oninput=()=>{
                    change('cam-sens',slider.value,'input');
                    value.textContent=id('cam-sens-value').textContent;
                };
                toggle(body,'cam-invert',t('上下視角反轉','Invert Y axis'),()=>v.CAM.invertY,()=>id('cam-invert').click());
                toggle(body,'turns',t('小地圖跟著車頭轉','Rotate minimap'),()=>prefs.turns,x=>save('turns',x));
                add(body,'p','',tr('on_foot_use_the_left_stick_driving_steer_on_the_left_gas_bra'));
                body.append(hints);
            } else if(i===2) {
                toggle(body,'sound',t('聲音','Sound'),()=>!muted,on=>{
                    muted=!on;
                    if(on) init();
                    else audio.ctx?.suspend();
                });
                choices(body,'radio',t('電台','Radio'),audio.stations.map((name,i)=>[i,name==='OFF'?t('關閉','Off'):name]),
                    ()=>audio.stationIndex,i=>audio.toggleStation(i-audio.stationIndex));
            } else if(i===3) {
                choices(body,'language',t('語言','Language'),[['zh-TW','繁體中文'],['en','English']],language,
                    lang=>change('language-select',lang));
            } else {
                toggle(body,'debug-wire',t('物理線框 (K)','Physics wireframe (K)'),()=>v.PHYS_DEBUG.on,()=>id('debug-wire').click());
                add(body,'p','',id('gpu-info').textContent);
                button(body,'u-primary',t('切換至舊地圖','Switch to old map'),()=>id('world-switch').click());
            }
        }
        show(category);
    }
    function environment(page) {
        add(page,'h2','',t('世界','World'));
        const sky=t(['夕陽','白天','黃昏','夜晚','風暴'],['Sunset','Day','Dusk','Night','Storm']);
        choices(page,'sky',t('時間','Time'),[[-1,t('自動','Auto')],[-2,t('清晨','Dawn')],...[1,0,2,3,4].map(i=>[i,sky[i]])],
            ()=>s.dayCycle?-1:dawn?-2:s.skyPreset,i=>{
                dawn=i===-2;
                if(i===-1) {
                    s.skyPreset=api.SKY_PRESETS.length-1;
                    id('pill-sky').click();
                } else {
                    s.dayCycle=false;
                    s.skyPreset=dawn?0:i;
                    if(i===-2) v.applySkyParams(v.skyAtHour(6.5),true);
                    else v.applySkyPreset(i);
                    api.updateSkyLabel();
                }
            });
        choices(page,'crowd',t('路上行人','Pedestrians'),[[.35,t('少','Few')],[.65,t('中','Medium')],[1,t('多','Many')]],
            ()=>prefs.crowd,x=>save('crowd',x));
        const crates=row(page,'crates',t('隱藏寶箱','Hidden crates'));
        add(crates,'b','',s.cratesCollected+' / '+s.totalCrates);
        const bar=add(page,'progress');
        bar.max=s.totalCrates; bar.value=s.cratesCollected;
        bar.setAttribute('aria-label',crates.textContent);
        page.append(picks);
    }
    // Forward purchases, four-second confirmation, paint, upgrades and
    // delivery to the original handlers. Only presentation lives here.
    const cars=Array.from(document.querySelectorAll('.car-archetype-btn'));
    const paints=Array.from(id('paint-swatches').children);
    function garage(page) {
        const title=add(page,'div','u-glass u-title');
        const name=add(title,'h2'),spec=add(title,'small');
        const cash=add(page,'div','u-glass u-money');
        const tools=add(page,'div','u-glass u-tools');
        add(tools,'small','',t('車色','Paint'));
        const palette=add(tools,'div','u-palette');
        const colours=t(['紅','藍','黃','綠','靛','白','黑'],['Red','Blue','Yellow','Green','Indigo','White','Black']);
        for(const i of [0,5,6,1,2,3,4]) {
            const b=button(palette,'','',()=>{ paints[i].click(); refresh(); });
            b.setAttribute('aria-label',colours[i]);
            b.dataset.colour=paints[i].dataset.paint;
            b.style.setProperty('--paint',b.dataset.colour.replace('0x','#'));
        }
        const upgrade=button(tools,'u-upgrade','',()=>{ id('upg-engine-btn').click(); refresh(); });
        const level=add(upgrade,'span'),price=add(upgrade,'b');
        const meter=add(tools,'div','u-level');
        for(let i=0;i<5;i++) add(meter,'i');
        const panel=add(page,'div','u-glass u-stock'),list=add(panel,'div','u-cars');
        const rows=cars.map(car=>{
            const b=button(list,'','',()=>{ car.click(); refresh(); });
            const label=car.children[0].textContent;
            add(b,'b','',label);
            add(b,'small','',car.children[1].textContent);
            add(b,'span');
            return b;
        });
        button(panel,'u-primary',t('召喚並駕駛','Summon & drive'),()=>id('garage-deliver-btn').click());
        function refresh() {
            cash.textContent='$'+s.cash.toLocaleString('en-US');
            cars.forEach((car,i)=>{
                const model=car.dataset.model || null,b=rows[i];
                const active=s.selectedArchetype===car.dataset.car && s.selectedModel===model;
                b.setAttribute('aria-pressed',String(active));
                if(active) {
                    name.textContent=b.firstChild.textContent;
                    spec.textContent=b.children[1].textContent;
                }
                const cost=car.querySelector('.car-price')?.textContent.replace('🔒 ','') || '';
                b.lastChild.textContent=active?t('使用中','In use'):cost;
                b.setAttribute('aria-label',b.innerText);
            });
            for(const b of palette.children) b.setAttribute('aria-pressed',String(Number(b.dataset.colour)===s.selectedPaint));
            level.textContent=t('渦輪與齒比 ','Turbo & gearing ')+'Lv.'+s.upgradeLevel+'/5';
            price.textContent=s.upgradeLevel===5?t('滿級','Max'):t('升級','Upgrade')+' $1,000';
            upgrade.setAttribute('aria-label',upgrade.textContent);
            Array.from(meter.children).forEach((el,i)=>el.classList.toggle('filled',i<s.upgradeLevel));
        }
        refresh();
        return refresh;
    }
    let refreshGarage;
    const hints=id('desktop-hints'),picks=id('explore-picks');
    // Frame the live car between the panels without moving the player or
    // changing the chase controls. Restore the full view on any exit.
    let framed=false;
    function frameCar() {
        const w=innerWidth,h=innerHeight;
        if(panels[1].classList.contains('hidden')) {
            if(framed) v.camera.clearViewOffset();
            framed=false;
            return;
        }
        const portrait=w<=600,zoom=portrait?1.65:1.25;
        const x=portrait?.5:.39,y=portrait?.27:.32;
        v.camera.setViewOffset(w,h,w*(.5-zoom*x),h*(.5-zoom*y),w*zoom,h*zoom);
        framed=true;
    }
    window.addEventListener('resize',frameCar);
    function render() {
        frameCar();
        const active=panels.findIndex(el=>!el.classList.contains('hidden'));
        const names=t(['地圖','車庫','世界','設定'],['Map','Garage','World','Settings']);
        rail.forEach((el,i)=>el.setAttribute('aria-label',names[i]));
        refreshGarage=null;
        if(active<1) return;
        const page=pages[active];
        panels[2].append(hints,picks);
        page.replaceChildren();
        if(active===1) refreshGarage=garage(page);
        if(active===2) environment(page);
        if(active===3) settings(page);
    }
    const tabsChanged=new MutationObserver(render);
    for(const panel of panels) tabsChanged.observe(panel,{attributes:true,attributeFilter:['class']});
    new MutationObserver(()=>refreshGarage?.()).observe(id('garage-modal').firstElementChild,{attributes:true,subtree:true,attributeFilter:['data-confirm']});
    id('language-select').addEventListener('change',render);
    dialog.addEventListener('touchend',e=>e.stopPropagation(),{passive:true});
    return hud;
}
