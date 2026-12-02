import sys, json, importlib.util
spec=importlib.util.spec_from_file_location('m','/home/claude/martin-hsu/tools/test/we03_e2_browser_check.py'); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
from playwright.sync_api import sync_playwright
plan=json.load(open('/home/claude/martin-hsu/specs/we03/fixture_plan.json'))
byid={o['id']:o['b'] for o in plan['objects']}
DEST={'E2_P1':(108,1013),'E2_P2':(190,960),'E2_N1':(-547,969),'E2_N2':(-454,-806)}
D12={'PHONE_LOW':250,'PHONE_MED':300,'TABLET_MED':350,'DESKTOP_HIGH':500}
S="""async (arg) => {
  const {boxes, ids, dests, visR, cases}=arg;
  const vh=__VH, e1=vh.we03e1, e2=vh.we03e2, w=vh.physicsWorld, C=vh.CANNON, frame=()=>new Promise(r=>requestAnimationFrame(r));
  const wait=async(p,ms,step=false)=>{ const t=performance.now()+ms; while(performance.now()<t){ if(p()) return true; if(step) w.step(1/60); await frame(); } return p(); };
  await wait(()=>e1.snapshot().c3 && e1.snapshot().c3.state==='READY', 120000);
  window.__resumeGame(); await frame(); await frame(); window.__pauseGame();
  const fd=(b,x,z)=>Math.hypot(Math.max(b[0]-x,0,x-b[2]), Math.max(b[1]-z,0,z-b[3]));
  const gy=(x,z)=>vh.__th(x,z);
  const actor=e2.createTestActor(C,{x:-454,y:gy(-454,-806)+1.35,z:-806,heading:0,linearFactor:[1,0,1],fixedRotation:true,recoveryPending:true,overturned:true});
  w.addBody(actor.body); e2.setActor(actor);
  await wait(()=>e1.snapshot().d.missingRequiredCount===0, 30000, true);
  let clk=1e4; const clock=()=>(clk+=16); const out=[];
  for (const [type,dn] of cases) {
    const [dx,dz]=dests[dn];
    const r=e2.request({type, destination:dn, clock, presentation:{begin(){},restore(){}}});
    // step until terminal, but record world state at the instant of the commit (first frame actor jumps)
    const x0=actor.body.position.x, z0=actor.body.position.z; let jumped=false, snap=null, n=0;
    while(n++<6000){ w.step(1/60); await frame(); const p=actor.body.position; if(Math.hypot(p.x-x0,p.z-z0)>5){ jumped=true; break; } const s=e2.snapshot(); if(s.state!=='PREPARING'&&s.state!=='READY') break; }
    // measure immediately, before any other frame
    const bodies=w.bodies.filter(b=>b.collisionFilterGroup===65);
    const missC=[], missV=[];
    for (const id of ids) { const b=boxes[id], d=fd(b,dx,dz); const cx=(b[0]+b[2])/2, cz=(b[1]+b[3])/2;
      if (d<=140 && !bodies.some(q=>Math.hypot(q.position.x-cx,q.position.z-cz)<3)) missC.push(id);
      if (d<=visR) { const o=vh.scene.getObjectByName('we03_c3_'+id); if(!(o && o.parent && o.visible!==false)) missV.push(id); } }
    out.push({type,dn,jumped,state:e2.snapshot().state,pos:[actor.body.position.x,actor.body.position.z],missC,missV,nC:ids.filter(id=>fd(boxes[id],dx,dz)<=140).length,nV:ids.filter(id=>fd(boxes[id],dx,dz)<=visR).length});
    await wait(()=>e2.snapshot().state!=='PREPARING'&&e2.snapshot().state!=='READY', 90000, true);
    for(let i=0;i<10;i++){w.step(1/60); await frame();}
  }
  return out;
}"""
cases=[[t,d] for d in DEST for t in ('FAST_TRAVEL','RESPAWN')]
with m.serve() as host, sync_playwright() as pw:
    exe=m.shutil.which("google-chrome") or m.shutil.which("chromium") or (pw.chromium.executable_path if m.Path(pw.chromium.executable_path).is_file() else None)
    for preset,q,cnt in (("PHONE_MED","?we03stream=57&we03slod=auto&we03collision=1&we03predict=1&we03destination=1",57),("TABLET_MED","?we03stream=60&we03slod=auto&we03collision=1&we03predict=1&we03destination=1",60)):
        ids=plan['sets'][str(cnt)]
        r=m.run(pw,exe,host,preset,q,S,{'boxes':{i:byid[i] for i in ids},'ids':ids,'dests':DEST,'visR':D12[preset],'cases':cases})
        for x in r: print(preset,json.dumps(x))
