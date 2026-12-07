import sys, json, functools, threading, hashlib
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
JS = """() => { const out = []; __VH.scene.traverse(o => { if (!o.isInstancedMesh) return;
  let h = 0; const a = o.instanceMatrix.array; for (let i = 0; i < a.length; i += 7) h = (h * 31 + Math.round(a[i] * 1000)) | 0;
  out.push([o.count, o.geometry.attributes.position.count, h, o.visible, (o.name || '')]); }); return out; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
    ctx = b.new_context(device_scale_factor=1, service_workers='block', **DEVICES[device]); ctx.add_init_script(init)
    p = ctx.new_page(); p.goto('http://127.0.0.1:%d/index.html' % srv.server_port, wait_until='domcontentloaded', timeout=60000)
    p.wait_for_function(READY.split(' && __VH.WORLD.showcaseSiteA')[0], timeout=120000)
    if preset != 'PHONE_LOW': p.wait_for_function('window.__phDone === true', timeout=120000)
    p.wait_for_timeout(2000)
    s = []
    for _ in range(3):
        s.append(p.evaluate(JS)); p.wait_for_timeout(1000)
    ch = [i for i in range(len(s[0])) if len({json.dumps(x[i]) for x in s}) > 1]
    print(preset, 'instanced', len(s[0]), 'changing', [(i, s[0][i][0], s[0][i][1], s[0][i][4]) for i in ch])
    b.close()
