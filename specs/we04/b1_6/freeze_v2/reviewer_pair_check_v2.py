import sys, json, functools, threading
sys.path.insert(0, '/home/claude/martin-hsu/tools/test')
from we03_e2_browser_check import DEVICES, READY
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
env = json.load(open('/home/claude/martin-hsu/specs/we04/b1_6/freeze/env_frozen.json'))
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
def serve(root):
    s = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=root))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s
JS = """() => { const H = (a, st) => { let h = 2166136261; for (let i = 0; i < a.length; i += st) h = Math.imul(h ^ (Math.round(a[i] * 1000) | 0), 16777619); return h >>> 0; };
 const V = __VH, r = {}, inst = [], meshes = [];
 const W = V.WORLD, dyn = new Set(), add = o => { if (o && o.traverse) o.traverse(c => dyn.add(c)); };
 [V.PLAYER && V.PLAYER.group, V.MISSION && V.MISSION.marker, V.PHYS_DEBUG && V.PHYS_DEBUG.group, W.ferrisWheel, W.radarDish, W.oceanMesh, W.dropGondola, W.carousel].forEach(add);
 (W.coasterCars || []).forEach(add); (W.pedestrians || []).forEach(n => add(n.group)); (W.yachts || []).forEach(add); (W.crates || []).forEach(c => add(c.mesh)); (W.fountainJets || []).forEach(add);
 ['crateInstancedMesh','barrelInstancedMesh','coneBaseInstancedMesh','coneBodyInstancedMesh','coneStripeInstancedMesh'].forEach(k => add(W[k]));
 (W.vehicles || []).forEach(c => { ['chassisGroup','bodyPivot','fallbackVisualGroup','flameGroup','modelTemplate','carModel'].forEach(k => add(c[k])); (c.wheelMeshes || []).forEach(add); (c.wheelClones || []).forEach(add); });

 V.scene.traverse(o => { if (dyn.has(o)) return; if (o.isInstancedMesh) inst.push(o); else if (o.isMesh) meshes.push(o); });
 r.nMesh = meshes.length; r.meshHash = meshes.reduce((h, o) => (h + Math.imul(H(o.matrixWorld.elements, 1) ^ (o.geometry.attributes.position.count * 7 + (o.visible ? 1 : 0) + (o.layers.mask | 0)), 2654435761)) >>> 0, 7);
 r.instStatic = inst.map(o => [o.count, o.geometry.attributes.position.count, H(o.instanceMatrix.array, 1), o.visible]);
 const st = V.physicsWorld.bodies.filter(b => b.mass === 0);
 r.nStatic = st.length; r.staticHash = st.reduce((h, b) => (Math.imul(h, 31) + H([b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], 1) + b.shapes.length + H(b.shapes.flatMap(s => s.halfExtents ? [s.halfExtents.x, s.halfExtents.y, s.halfExtents.z] : [s.radius || 0]), 1)) >>> 0, 11);
 r.roofs = V.WORLD.roofs.length; r.buildings = V.WORLD.buildings.length; r.blockers = (V.WORLD.cameraBlockers || []).length; r.nBodies = V.physicsWorld.bodies.length;
 r.zero = (() => { const w = V.WORLD.winInstanced, a = w.instanceMatrix.array; let z = 0; for (let i = 0; i < w.count; i++) if (a[i * 16] === 0 && a[i * 16 + 5] === 0) z++; return z; })();
 return r; }"""
def load(root, preset):
    device, quality = preset.split('_')
    init = env['init_script_template'].replace('%Q%', quality).replace('%D%', device) + (env['spoof_script'] if preset in env['spoof_applies_to'] else '')
    s = serve(root)
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        ctx = b.new_context(device_scale_factor=1, service_workers='block', **DEVICES[device]); ctx.add_init_script(init)
        p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
        p.goto('http://127.0.0.1:%d/index.html' % s.server_port, wait_until='domcontentloaded', timeout=60000)
        p.wait_for_function(READY.split(' && __VH.WORLD.showcaseSiteA')[0], timeout=120000)
        if preset != 'PHONE_LOW': p.wait_for_function('window.__phDone === true', timeout=120000)
        p.wait_for_timeout(1000)
        snaps = []
        for _ in range(3):
            snaps.append(p.evaluate(JS)); p.wait_for_timeout(1000)
        fp = p.evaluate(env['fingerprint_js']); b.close()
    s.shutdown()
    dyn = [i for i in range(len(snaps[0]['instStatic'])) if len({json.dumps(x['instStatic'][i]) for x in snaps}) > 1]
    last = snaps[-1]
    last['instStatic'] = sorted([x for i, x in enumerate(last['instStatic']) if i not in dyn], key=json.dumps)
    return dict(snap=last, dyn=dyn, fp={k: fp[k] for k in ('quality', 'pedestrians', 'windows', 'fpsCap')}, errs=errs,
                stable=all({k: v for k, v in x.items() if k != 'instStatic'} == {k: v for k, v in snaps[0].items() if k != 'instStatic'} for x in snaps))
preset, run = sys.argv[1], int(sys.argv[2])
order = ['ctrl', 'inst'] if run % 2 else ['inst', 'ctrl']
roots = {'ctrl': '/home/claude/b16/run_base_ctrl', 'inst': ('/home/claude/b16/run_base_ctrl' if len(sys.argv) > 3 else '/home/claude/b16/run_inst')}
res = {a: load(roots[a], preset) for a in order}
c, i = res['ctrl'], res['inst']
print(json.dumps(dict(pair='%s_r%d' % (preset, run), order=order, equal=c['snap'] == i['snap'], dyn_equal=c['dyn'] == i['dyn'], dyn=[c['dyn'], i['dyn']],
  fp_equal=c['fp'] == i['fp'], nonstatic_stable=[c['stable'], i['stable']], errs=[c['errs'], i['errs']],
  zero=[c['snap']['zero'], i['snap']['zero']], diffkeys=[k for k in c['snap'] if c['snap'][k] != i['snap'][k]])))
