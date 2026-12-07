import sys, json, functools, threading
sys.path.insert(0, '/home/claude/martin-hsu/tools/test')
from we03_e2_browser_check import DEVICES, READY
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root, preset = sys.argv[1:3]
env = json.load(open('/home/claude/martin-hsu/specs/we04/b1_6/freeze/env_frozen.json'))
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
device, quality = preset.split('_')
init = env['init_script_template'].replace('%Q%', quality).replace('%D%', device) + (env['spoof_script'] if preset in env['spoof_applies_to'] else '')
JS = """() => { const o = window.__OBS, ev = o.ev, V = __VH;
 const s1 = ev.filter(e => e[0] === 'S1').map(e => e[1]), s2 = ev.filter(e => e[0] === 'S2').map(e => e[1]);
 const i = s1.findIndex(d => Math.abs(d.px + 60) < 1e-6 && Math.abs(d.pz - 420) < 1e-6);
 const a = s1[i], b = s2[i], bodies = V.physicsWorld.bodies;
 const b1 = ev.find(e => e[0] === 'B1')[1].groups;
 const grp = b1.filter(g => g[1].includes(b.bodyMesh)).map(g => [g[0].slice(0, 8), g[1].length]);
 return { overflow: o.overflow, n: ev.length, seedIdx: i, bodyInWorld: bodies.includes(b.body), bodyMass: b.body.mass,
   half: [b.body.shapes[0].halfExtents.x, b.body.shapes[0].halfExtents.y, b.body.shapes[0].halfExtents.z], dims: [a.w, a.h, a.d],
   bodyDelta: b.bd1 - a.bd0, nightRange: [a.nw0, b.nw1], hvacRange: [a.hv0, b.hv1], blockerDelta: b.cb1 - a.cb0,
   blockerIsBodyMesh: V.WORLD.cameraBlockers.includes(b.bodyMesh), bodyMeshInBatchGroup: grp, bGroupChildren: b.bGroup.children.length,
   roof: V.WORLD.roofs[b.nr - 1] && [V.WORLD.roofs[b.nr - 1].x, V.WORLD.roofs[b.nr - 1].z], winRange: [a.wi0, b.wi1] }; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
    ctx = b.new_context(device_scale_factor=1, service_workers='block', **DEVICES[device]); ctx.add_init_script(init)
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto('http://127.0.0.1:%d/index.html' % srv.server_port, wait_until='domcontentloaded', timeout=60000)
    p.wait_for_function(READY.split(' && __VH.WORLD.showcaseSiteA')[0], timeout=120000)
    if preset != 'PHONE_LOW': p.wait_for_function('window.__phDone === true', timeout=120000)
    p.wait_for_timeout(1500)
    print(preset, json.dumps(p.evaluate(JS)), 'errs', errs)
    b.close()
