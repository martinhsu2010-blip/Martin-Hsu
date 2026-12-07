import sys, json, time, functools, threading
sys.path.insert(0, '/home/claude/martin-hsu/tools/test')
from we03_e2_browser_check import DEVICES, GPU_SPOOF, READY
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root = sys.argv[1]
class H(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
host = f"http://127.0.0.1:{srv.server_port}"
device, quality = sys.argv[2].split("_")
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
    ctx = b.new_context(device_scale_factor=1, service_workers="block", **DEVICES[device])
    ctx.add_init_script(f"localStorage.setItem('vh_settings',JSON.stringify({{quality:'{quality}',qualityDevice:'{device}',fpsCap:30}}));" + (GPU_SPOOF if device=="DESKTOP" else ""))
    p = ctx.new_page(); errs=[]
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.goto(host + "/index.html", wait_until="domcontentloaded", timeout=60000)
    p.wait_for_function("window.__VH && __VH.WORLD.vehicles.length && __VH.renderer", timeout=90000)
    p.wait_for_timeout(14000)
    out = p.evaluate("""() => { const o=window.__OBS; const c={}; if(o) o.ev.forEach(e=>c[e[0]]=(c[e[0]]||0)+1);
      const wi=__VH.WORLD.winInstanced; return {obs:!!o, counts:c, phDone:window.__phDone, wiCount:wi&&wi.count, bodies:__VH.physicsWorld.bodies.length, roofs:__VH.WORLD.roofs.length, blds:__VH.WORLD.buildings.length}; }""")
    print(sys.argv[2], json.dumps(out), "pageerrors:", errs)
    b.close()
