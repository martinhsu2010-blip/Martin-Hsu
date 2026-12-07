import json, sys, time, threading, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
sys.path.insert(0, "/home/claude/martin-hsu/tools/test")
from we03_e2_browser_check import DEVICES, GPU_SPOOF, READY
EXE = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"
ROOT = "/home/claude/martin-hsu"
EXPECT = {"PHONE_LOW": (22, 8), "PHONE_MED": (30, 10), "TABLET_LOW": (28, 8), "TABLET_MED": (32, 12),
          "TABLET_HIGH": (46, 14), "DESKTOP_MED": (40, 16), "DESKTOP_HIGH": (52, 16), "DESKTOP_ULTRA": (68, 24),
          "IGPU_LOW": (20, 8), "IGPU_MED": (34, 12), "IGPU_HIGH": (44, 14)}
class H(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class S(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True
srv = S(("127.0.0.1", 0), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
host = f"http://127.0.0.1:{srv.server_port}"
presets = sys.argv[1:] or list(EXPECT)
with sync_playwright() as pw:
    for preset in presets:
        dev, q = preset.split("_")
        device = "DESKTOP" if dev == "IGPU" else dev
        spoof = GPU_SPOOF if dev == "DESKTOP" else ""
        t0 = time.time()
        try:
            with pw.chromium.launch(executable_path=EXE, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]) as br:
                with br.new_context(device_scale_factor=1, service_workers="block", **DEVICES[device]) as ctx:
                    ctx.add_init_script("localStorage.setItem('vh_settings',JSON.stringify({quality:'%s',qualityDevice:'%s',fpsCap:30}));%s" % (q, dev, spoof))
                    p = ctx.new_page(); errs = []
                    p.on("pageerror", lambda e: errs.append(str(e)))
                    p.goto(host + "/index.html", wait_until="domcontentloaded", timeout=60000)
                    p.wait_for_function("window.__VH && __VH.WORLD && __VH.renderer && __VH.WORLD.winInstanced", timeout=120000)
                    r = p.evaluate("""() => { const v=__VH, gl=v.renderer.getContext(), e=gl.getExtension('WEBGL_debug_renderer_info');
                      return {quality:v.STATE.quality, pr:v.renderer.getPixelRatio(), ped:v.WORLD.pedestrians.length,
                        unmasked:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):null, phDone:!!window.__phDone,
                        winCount:v.WORLD.winInstanced.count, roofs:v.WORLD.roofs.length, bodies:v.physicsWorld.bodies.length}; }""")
                    time.sleep(8)
                    r["phDone_after8s"] = p.evaluate("!!window.__phDone")
                    r.update(preset=preset, errs=errs[:3], wall=round(time.time() - t0, 1), expect_npcs=EXPECT[preset][1])
        except Exception as ex:
            r = {"preset": preset, "error": str(ex)[:200]}
        print(json.dumps(r), flush=True)
