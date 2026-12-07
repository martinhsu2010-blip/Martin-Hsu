import sys, json, functools, threading, time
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
JS = """() => { const V = __VH; const out = []; V.scene.traverse(o => { if (o.isInstancedMesh) out.push([o.visible, o.count, o.geometry.attributes.position.count, o.parent && o.parent.type, o.material && o.material.type, o.name || '', o.frustumCulled]); }); return out; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
    ctx = b.new_context(device_scale_factor=1, service_workers='block', **DEVICES[device]); ctx.add_init_script(init)
    p = ctx.new_page(); p.goto('http://127.0.0.1:%d/index.html' % srv.server_port, wait_until='domcontentloaded', timeout=60000)
    p.wait_for_function(READY.split(' && __VH.WORLD.showcaseSiteA')[0], timeout=120000)
    t0 = time.time(); snaps = []
    for _ in range(14):
        snaps.append((round(time.time() - t0, 1), p.evaluate(JS))); p.wait_for_timeout(500)
    n = len(snaps[0][1]); print(preset, 'instanced counts per snap', [len(s[1]) for s in snaps][:6])
    for i in range(min(len(s[1]) for s in snaps)):
        vis = [s[1][i][0] for s in snaps]
        if len(set(vis)) > 1: print('FLIP idx', i, 'vis timeline', ''.join('T' if v else 'F' for v in vis), snaps[0][1][i][1:])
    b.close()
