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
 const i = s1.findIndex(d => Math.abs(d.px + 60) < 1e-6 && Math.abs(d.pz - 420) < 1e-6); const b = s2[i];
 const grp = ev.find(e => e[0] === 'B1')[1].groups.filter(g => g[1].includes(b.bodyMesh));
 const key = grp[0][0]; const mat = key.split('|')[0];
 const cand = []; V.scene.children.forEach(m => { if (m.isMesh && m.material && m.material.uuid === mat) cand.push([V.WORLD.cameraBlockers.includes(m), m.castShadow, m.receiveShadow, m.geometry.attributes.position.count]); });
 return { key: key.slice(0, 40), members: grp[0][1].length, sceneMeshesWithMaterial: cand }; }"""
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
