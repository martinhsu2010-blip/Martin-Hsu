#!/usr/bin/env python3
"""Control-vs-control calibration (Claude-review diagnostic, outside executor cap).
Usage: cc_calibrate.py RUNTIME_DIR PRESET {physics|draw|terminal} [ENV_JSON]. Frozen: physics N=600 steps of 1/60 after terminal
predicate; draw = 30 consecutive frames after 20 s warmup, each read from a direct renderer.render(scene, camera) (coverage_browser.py method). Prints one JSON line. No FREEZE helper, no save."""
import sys, json, time, functools, threading
sys.path.insert(0, '/home/claude/martin-hsu/tools/test')
from we03_e2_browser_check import DEVICES, READY
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root, preset, mode = sys.argv[1:4]
env = json.load(open(sys.argv[4] if len(sys.argv) > 4 else 'env_frozen.json'))
N_STEPS, WARMUP_MS, FRAMES = 600, 20000, 30
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
device, quality = preset.split('_')
init = env['init_script_template'].replace('%Q%', quality).replace('%D%', device)
if preset in env['spoof_applies_to']:
    init += env['spoof_script']
def terminal(page):
    page.wait_for_function(READY.split(' && __VH.WORLD.showcaseSiteA')[0], timeout=120000)
    if preset != 'PHONE_LOW':
        page.wait_for_function('window.__phDone === true', timeout=120000)
    snaps = []
    for _ in range(3):
        snaps.append(page.evaluate(env['zero_count_js']))
        page.wait_for_timeout(1000)
    return snaps
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome',
                           args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
    ctx = b.new_context(device_scale_factor=1, service_workers='block', **DEVICES[device])
    ctx.add_init_script(init)
    page = ctx.new_page()
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto('http://127.0.0.1:%d/index.html' % srv.server_port, wait_until='domcontentloaded', timeout=60000)
    snaps = terminal(page)
    out = dict(preset=preset, mode=mode, zero_snaps=snaps, fingerprint=page.evaluate(env['fingerprint_js']), errors=errs)
    if mode == 'physics':
        out['ms'] = page.evaluate('(n) => { const w = __VH.physicsWorld, t = performance.now();'
                                  ' for (let i = 0; i < n; i++) w.step(1 / 60); return performance.now() - t; }', N_STEPS)
    if mode == 'draw':
        page.wait_for_timeout(WARMUP_MS)
        out['calls'] = page.evaluate('(n) => new Promise(res => { const a = []; const f = () => {'
                                     ' __VH.renderer.render(__VH.scene, __VH.camera); a.push(__VH.renderer.info.render.calls);'
                                     ' if (a.length >= n) res(a); else requestAnimationFrame(f); }; requestAnimationFrame(f); })',
                                     FRAMES)
    print(json.dumps(out))
    b.close()
