"""T-041 stage 1: browser gates of the player character (models/people/hero.glb). The file itself: people_check.mjs (Node).
Run at the repository root, Playwright 1.55.0. "main" is index.html of BASE, whose player is Soldier.glb.

ph1  loads on the new and the old map: one model, two skinned meshes, the stand-in figure gone, Soldier.glb not fetched, saves
     untouched; Idle, Walk, Run bound and turned on by the unchanged blendLocomotion.
ph2  updatePlayer() on flat ground from 1.7 to 8.8 m/s: how fast the foot on the ground slides, against Soldier.glb;
     the lowest sole within 3 cm of the ground (idle, walk, run). Old map: on the new one the support clamp holds the
     group 0.15 m over the road and level with downtown pavements (ph5 compares it with main).
ph3  the body faces the way it travels, 8 directions, within 6 degrees.
ph4  hero.glb missing, dropped half way (full length announced), cut within its header or not a model: Soldier.glb takes its
     place, once; both missing: the stand-in stays, no error.
ph5  in and out of the car, travel by the menu, a jump, 20 s of the real loop: model shown and hidden with the body, never two.
ph6  draw calls (<= main + 1), triangles, textures and heap (<= main + 6 MiB) of the player.
shots  1.5 m and 4 m, front, side, back, day and night, idle, walk, run in the Tokyo city, into --out; the model covers > 1 % of each (a side view at 4 m: 1.6 %; no model: 0).
Usage: python3 tools/world2/people_check.py [--only ph1,ph2] [--out DIR] [PROFILE ...]   (default PHONE_MED)
CHROMIUM=<path> uses that browser.
"""
import argparse
import base64
import http.server
import json
import os
import subprocess
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
import people_walk_check as walk
from hw2_check import INIT, Quiet, SAVE

BASE, MIB = 'a8f3d7e', 2 ** 20
NEW, OLD = '?', '?world=1'

SETUP = r"""() => {
    const {PLAYER: P, THREE: T, INPUT, CAM, scene, __th} = __VH, v = new T.Vector3();
    const bones = {}; P.group.traverse(o => { if (o.isBone) bones[o.name] = o; });
    const pick = (...n) => { for (const k of n) if (bones[k]) return bones[k]; throw Error('no bone ' + n); };
    const L = pick('Bip01_L_Toe0', 'mixamorigLeftToeBase'), R = pick('Bip01_R_Toe0', 'mixamorigRightToeBase'), LH = pick('Bip01_L_Thigh', 'mixamorigLeftUpLeg'), RH = pick('Bip01_R_Thigh', 'mixamorigRightUpLeg');
    const H = window.H = {meshes: () => { const m = []; P.group.traverse(o => { if (o.isMesh) m.push(o); }); return m; }};
    H.at = b => b.getWorldPosition(new T.Vector3());
    // One frame of the game's own player code on flat ground, without the physics engine: velocity from updatePlayer, then moved.
    H.frame = dt => { P.updatePlayer(dt); P.group.updateMatrixWorld(true); const s = {l: H.at(L), r: H.at(R), x: P.group.position.x, y: P.group.position.y, z: P.group.position.z}; P.body.position.x += P.body.velocity.x * dt; P.body.position.z += P.body.velocity.z * dt; return s; };
    H.go = (speed, angle = 0) => { const run = speed > 4.2, mag = speed / (run ? 8.8 : 4.2); INPUT.shift = run; INPUT.joyActive = speed > 0; INPUT.joyX = Math.sin(angle) * mag; INPUT.joyY = -Math.cos(angle) * mag; CAM.yaw = 0; };
    H.flat = () => { const b = P.body.position, y = globalThis.__VH_W2_ACTIVE ? __th(b.x, b.z) + 1.22 : 0.9; b.y = y; P.body.velocity.set(0, 0, 0); };
    H.low = () => { let lo = 1e9; for (const m of H.meshes()) { m.skeleton.update(); const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); m.localToWorld(v); lo = Math.min(lo, v.y); } } return lo - P.group.position.y; };
    H.facing = () => { const a = H.at(LH), b = H.at(RH); return Math.atan2(b.z - a.z, -(b.x - a.x)); };      // forward = up x (left - right)
    H.model = () => ({kids: P.group.children.length, meshes: H.meshes().map(m => m.name), skinned: H.meshes().every(m => m.isSkinnedMesh), standIn: !!P.fallbackRig, shown: P.group.visible && H.meshes().every(m => m.visible),
        inScene: (() => { let n = 0; scene.traverse(o => { if (o === P.group) n++; }); return n; })(), clips: Object.fromEntries(Object.entries(P.actions).map(([k, a]) => [k, a.getClip().name]))});
}"""


class Page:
    def __init__(self, a, profile, query=NEW, main=False, serve=None, model=True, viewport=(480, 270)):
        self.ctx = a.browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, service_workers='block',
                                         user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[profile.split('_')[0]])
        self.errors, self.fetched = [], []
        if main:
            body = subprocess.check_output(['git', 'show', BASE + ':index.html'])
            self.ctx.route('**/index.html*', lambda route, request=None: route.fulfill(body=body, content_type='text/html'))
        for path, how in (serve or {}).items():
            self.ctx.route('**/' + path, lambda route, request=None, *, h=how, path=path: route.abort() if h is None else route.continue_(url=a.url.replace('index.html', 'cut/' + path)) if h is CUT else route.fulfill(**h))
        self.page = p = self.ctx.new_page()
        p.set_default_timeout(120000)
        p.on('pageerror', lambda e: self.errors.append(e.stack or str(e)))
        p.on('request', lambda r: self.fetched.append(r.url.split('/')[-1].split('?')[0]) if '.glb' in r.url else None)
        p.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
        p.goto(a.url + query, wait_until='domcontentloaded')
        p.wait_for_function('window.firstFrame?.done')
        p.wait_for_load_state('networkidle')
        if model:
            p.wait_for_function('!!__VH.PLAYER.mixer')
            p.evaluate(SETUP)

    def __call__(self, code, arg=None):
        return self.page.evaluate(code, arg)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.ctx.close()


def ph1(a, profile):
    row, ok = {}, True
    for query in (NEW, OLD):
        with Page(a, profile, query) as p:
            m = p('H.model()')
            m['fetched'] = sorted(f for f in p.fetched if f in ('hero.glb', 'Soldier.glb'))
            m['weights'] = p("""() => { const {PLAYER: P} = __VH; H.flat(); const out = {}; for (const [k, v] of [['Idle', 0], ['Walk', 1.7], ['Run', 6.6]]) { H.go(v); for (let i = 0; i < 90; i++) H.frame(1 / 60); out[k] = +P.actions[k].getEffectiveWeight().toFixed(2); } H.go(0); return out; }""")
            m['save'] = p('localStorage.vh_save') == SAVE
            m['errors'] = p.errors[:2]
            row[query] = m
            ok = ok and m['kids'] == 1 and m['meshes'] == ['Body', 'Head'] and m['skinned'] and m['shown'] and not m['standIn'] and m['inScene'] == 1 and m['fetched'] == ['hero.glb'] \
                and m['clips'] == dict(Idle='Idle', Walk='Walk', Run='Run') and min(m['weights'].values()) >= .9 and m['save'] and not p.errors
    return ok, row


# A toe joint lower than 2 cm above its height in the standing pose is on the ground (one pushed into it too). Between walk and
# run the two clips are mixed at whatever phases they happen to have, so those speeds are the mean of 8 starting phases.
SLIDE = r"""() => {
    const {PLAYER: P} = __VH, dt = 1 / 60, out = {}, run = P.actions.Run, walk = P.actions.Walk;
    H.flat(); H.go(0); P.actions.Idle.time = 0; const s = H.frame(0), stand = {l: s.l.y - s.y, r: s.r.y - s.y};
    for (const speed of [0, 1.7, 3, 4.2, 5.4, 6.6, 8.8]) {
        const phases = speed > 2.4 && speed < 6.5 ? 8 : 1; let mean = 0, low = 1e9, high = -1e9;
        for (let k = 0; k < phases; k++) {
            H.go(speed); for (let i = 0; i < 90; i++) H.frame(dt);
            walk.time = 0; run.time = k / phases * run.getClip().duration; let sum = 0, n = 0, q = H.frame(dt);
            for (let i = 0; i < (speed ? 240 : 2900); i++) {
                const f = H.frame(dt);
                for (const t of ['l', 'r']) if (f[t].y - f.y < stand[t] + 0.02 && q[t].y - q.y < stand[t] + 0.02) { sum += Math.hypot(f[t].x - q[t].x, f[t].z - q[t].z) / dt; n++; }
                if (i % (speed ? 6 : 58) === 0 && (phases === 1 || k % 2 === 0)) { const y = H.low(); low = Math.min(low, y); high = Math.max(high, y); }
                q = f;
            }
            mean += sum / n / phases;
        }
        out[speed] = {slide: +mean.toFixed(3), sole: [+low.toFixed(3), +high.toFixed(3)]};
    }
    H.go(0);
    return out;
}"""


def ph2(a, profile):
    with Page(a, profile, OLD) as p:
        hero = p(SLIDE)
        ground = p('+(__VH.PLAYER.group.position.y - Math.max(0, __VH.__th(__VH.PLAYER.body.position.x, __VH.PLAYER.body.position.z))).toFixed(3)')
    with Page(a, profile, OLD, main=True) as p:
        soldier = p(SLIDE)
    # Standing and walking a sole is always on the ground; running has a flight phase. A mix of walk and run dips, less than Soldier's.
    ok = all(hero[s]['slide'] <= soldier[s]['slide'] for s in hero if s != '0') and hero['0']['slide'] <= .03 and abs(ground) <= .03 \
        and all(abs(y) <= .03 for s in ('0', '1.7') for y in hero[s]['sole']) and all(abs(hero[s]['sole'][0]) <= .03 for s in ('6.6', '8.8')) \
        and all(hero[s]['sole'][0] >= min(-.03, soldier[s]['sole'][0]) for s in hero)
    return ok, dict(hero=hero, soldier=soldier, groupAboveGround=ground)


def ph3(a, profile):
    row, ok = {}, True
    for query in (NEW, OLD):
        with Page(a, profile, query) as p:
            r = p(r"""() => { const out = []; H.flat(); for (let k = 0; k < 8; k++) for (const v of [1.7, 8.8]) {
                H.go(v, k * Math.PI / 4); for (let i = 0; i < 90; i++) H.frame(1 / 60); let s = 0, c = 0; const a = H.frame(1 / 60); let b;
                for (let i = 0; i < 480; i++) { b = H.frame(1 / 60); const f = H.facing(); s += Math.sin(f); c += Math.cos(f); }
                let d = (Math.atan2(s, c) - Math.atan2(b.x - a.x, b.z - a.z)) * 180 / Math.PI; d = (d + 540) % 360 - 180; out.push(+d.toFixed(1)); } H.go(0); return out; }""")
            row[query] = r
            ok = ok and len(r) == 16 and max(map(abs, r)) <= 6
    return ok, row


CUT = 'cut'  # Cut.do_GET answers for this one: Playwright's fulfill always announces the length it sends.


class Cut(Quiet):
    def do_GET(self):
        if not self.path.startswith('/cut/'):
            return super().do_GET()
        data = Path(self.path[5:]).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'model/gltf-binary')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data[:len(data) // 2])
        self.close_connection = True


def ph4(a, profile):
    good = Path('models/people/hero.glb').read_bytes()
    row, ok = {}, True
    cases = {'missing': dict(status=404, body='no'), 'no network': None, 'dropped half way': CUT, 'cut in its header': dict(body=good[:20000], content_type='model/gltf-binary'), 'not a model': dict(body='<!doctype html><p>offline', content_type='text/html')}
    for name, how in cases.items():
        with Page(a, profile, OLD if name == 'missing' else NEW, serve={'models/people/hero.glb': how}) as p:
            m = p('H.model()')
            row[name] = dict(meshes=m['meshes'], kids=m['kids'], standIn=m['standIn'], errors=p.errors[:1])
            ok = ok and m['meshes'] == ['vanguard_Mesh', 'vanguard_visor'] and m['kids'] == 1 and not m['standIn'] and p.fetched.count('Soldier.glb') == 1 and not p.errors
    with Page(a, profile, NEW, serve={'models/people/hero.glb': None, 'models/Soldier.glb': None}, model=False) as p:
        both = p('(() => { const {PLAYER: P} = __VH; for (let i = 0; i < 60; i++) P.updatePlayer(1 / 60); return {standIn: !!P.fallbackRig, kids: P.group.children.length, mixer: !!P.mixer}; })()')
        row['both missing'] = dict(both, errors=p.errors[:1])
        ok = ok and both == dict(standIn=True, kids=1, mixer=False) and not p.errors
    return ok, row


PLAY = r"""async () => {
    const {PLAYER: P, STATE, WORLD, INPUT, CAM, toggleEnterExitCar: door, teleportTo, physicsWorld: pw, updateTrafficPhysics, world2: w} = __VH, log = {}, h = (x, z) => __VH.__th(x, z);
    const run = n => { let high = -1e9; for (let i = 0; i < n; i++) { updateTrafficPhysics(); pw.step(1 / 60); P.updatePlayer(1 / 60); WORLD.vehicles.forEach(v => v.update(1 / 60)); high = Math.max(high, P.group.position.y); } return high; };
    const near = () => { P.group.updateMatrixWorld(true); const b = P.body.position, m = H.meshes()[0], c = H.at(m.skeleton.bones[0]); return Math.hypot(c.x - b.x, c.z - b.z) < 0.5; };
    run(60); log.start = [P.group.visible, near()];
    const car = WORLD.vehicles[0], c = car.chassisBody.position; teleportTo(c.x + 3, c.z); run(60);
    STATE.nearestVehicle = car; door(); log.inCar = [STATE.mode, P.group.visible]; run(60);
    door(); run(60); log.out = [STATE.mode, P.group.visible, near(), Math.hypot(P.body.position.x - c.x, P.body.position.z - c.z) < 8];
    teleportTo(c.x + 60, c.z + 40); run(90); log.travel = near();
    const y = P.group.position.y; INPUT.space = true; const top = run(20); INPUT.space = false; run(120); log.jump = [+(top - y).toFixed(2), +(P.group.position.y - y).toFixed(2)];
    CAM.yaw = 0.7; INPUT.forward = true; run(600); INPUT.shift = true; run(600); INPUT.forward = INPUT.shift = false; run(60); log.walked = near();
    log.finite = [P.group.position.x, P.group.position.y, P.group.position.z].every(Number.isFinite); log.model = H.model().kids; log.above = +(P.group.position.y - h(P.body.position.x, P.body.position.z)).toFixed(2);
    return log;
}"""


def ph5(a, profile):
    row, ok = {}, True
    for query in (NEW, OLD):
        logs = []
        for main in (False, True):
            with Page(a, profile, query, main=main) as p:
                logs.append(p(PLAY))
                ok = ok and not p.errors
        hero = logs[0]
        sink = .17 if query == NEW else 0                                     # the model sits lower where the clamp holds the body
        row[query] = dict(hero=hero, mainAbove=logs[1]['above'], mainJump=logs[1]['jump'])
        jump_ok = (0.40 <= hero['jump'][0] <= 0.60) if query == NEW else (abs(hero['jump'][0] - logs[1]['jump'][0]) <= 0.05)
        ok = ok and hero['start'] == [True, True] and hero['inCar'] == ['CAR', False] and hero['out'] == ['FOOT', True, True, True] and hero['travel'] and hero['walked'] and hero['finite'] and hero['model'] == 1 \
            and jump_ok and hero['jump'][1] == logs[1]['jump'][1] and abs(hero['above'] + sink - logs[1]['above']) <= .011
    return ok, row


COST = r"""async () => {
    const {PLAYER: P, renderer: r, scene, camera, world2: w} = __VH, p = P.group.position, i = r.info;
    H.flat(); H.frame(1 / 60); camera.position.set(p.x + 1.5, p.y + 1.7, p.z + 3.5); camera.lookAt(p.x, p.y + 1, p.z); camera.updateMatrixWorld(true);
    i.autoReset = false; const draw = () => { r.shadowMap.needsUpdate = true; i.reset(); r.render(scene, camera); return [i.render.calls, i.render.triangles]; };
    draw(); const on = draw(); P.group.visible = false; draw(); const off = draw(); P.group.visible = true; draw(); i.autoReset = true;
    const heap = []; for (let k = 0; k < 5; k++) { await new Promise(f => setTimeout(f, 120)); gc(); heap.push(performance.memory.usedJSHeapSize); }
    return {draws: on[0] - off[0], triangles: on[1] - off[1], shadows: r.shadowMap.enabled, ...i.memory, programs: i.programs.length, heap: Math.min(...heap)};
}"""


def ph6(a, profile):
    def cost(main):
        with Page(a, profile, NEW, main=main) as p:
            return p(COST)
    runs = [(cost(False), cost(True)) for _ in range(2)]
    hero, main = runs[0]
    heap = [round((h['heap'] - m['heap']) / MIB, 2) for h, m in runs]
    row = dict(hero=hero, main=main, heapMiB=heap)
    return hero['draws'] <= main['draws'] + 1 and min(heap) <= 6, row


def shots(a, profile):
    import tokyo_check as tk
    out = Path(a.out or 'shots')
    out.mkdir(parents=True, exist_ok=True)
    ctx, page, errors, _ = tk.session(a, profile, query='?', viewport=(960, 720))
    page.evaluate('C.enter(838, -1262)')
    page.evaluate(SETUP)
    done = page.evaluate_handle('window.K = {}')
    page.evaluate(r"""() => { const {PLAYER: P, camera, renderer} = __VH; K.x = 838; K.z = -1262;
        K.shot = async (clip, dist, side, hour, played) => { C.hour(hour); H.go(0); P.body.position.set(K.x, C.floor(K.x, K.z) + 1.22, K.z); P.body.velocity.set(0, 0, 0); P.heading = 0.6;
            const v = {idle: 0, walk: 1.7, run: 6.6}[clip]; H.go(v, -0.6); for (let i = 0; i < 70; i++) { P.updatePlayer(1 / 60); } H.go(0);
            // Placed on the floor (updatePlayer holds the group 0.15 m above it on the road of this map).
            if (!played) P.group.position.set(K.x, C.floor(K.x, K.z) + 0.01, K.z); P.group.updateMatrixWorld(true);
            const a = P.heading + {front: 0.25, side: Math.PI / 2, back: Math.PI}[side], near = dist < 2, y = P.group.position.y, at = near ? 1.5 : 0.95, up = near ? 1.62 : 1.45, e = [K.x + Math.sin(a) * dist, y + up, K.z + Math.cos(a) * dist];
            const f = P.updatePlayer; P.updatePlayer = () => {}; await C.view([...e, K.x, y + at, K.z]); P.group.position.set(K.x, y, K.z);
            // C.view hides the player: take the picture without, then with, and count the pixels the model covers.
            const gl = renderer.getContext(), n = gl.drawingBufferWidth * gl.drawingBufferHeight * 4, px = on => { P.group.visible = on; S.draw(); S.draw(); renderer.setRenderTarget(null); const b = new Uint8Array(n); gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
            const off = px(false), on = px(true); let c = 0; for (let i = 0; i < n; i += 4) if (Math.abs(on[i] - off[i]) + Math.abs(on[i + 1] - off[i + 1]) + Math.abs(on[i + 2] - off[i + 2]) > 30) c++;
            P.updatePlayer = f; return +(400 * c / n).toFixed(1); }; }""")
    cover, todo = {}, [(t, h, c, d, v, False) for t, h in (('day', 13), ('night', 21.5)) for d in (1.5, 4) for c in ('idle', 'walk', 'run') for v in ('front', 'side', 'back')]
    todo += [('day-as-played', 13, 'idle', 4, v, True) for v in ('front', 'side')]  # at the height the game gives it
    for tag, hour, clip, dist, side, played in todo:
        name = f'{tag}-{dist}m-{clip}-{side}'
        cover[name] = page.evaluate('([c, d, s, h, p]) => K.shot(c, d, s, h, p)', [clip, dist, side, hour, played])
        data = page.evaluate("() => { S.draw(); return document.querySelector('canvas').toDataURL('image/jpeg', 0.9); }")
        (out / (name + '.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
    ctx.close()
    return len(cover) == 38 and min(cover.values()) > 1 and not errors, dict(count=len(cover), leastCover=min(cover.values()), mostCover=max(cover.values()), out=str(out), errors=errors[:2])


GATES = dict(ph1=ph1, ph2=ph2, ph3=ph3, ph4=ph4, ph5=ph5, ph6=ph6, shots=shots, **walk.GATES)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='ph1,ph2,ph3,ph4,ph5,ph6')
    ap.add_argument('--out')
    ap.add_argument('--city', help='pw gates: cbd,old,bay,resort,tokyo,west (default all)')
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Cut)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url, ok = f'http://127.0.0.1:{server.server_port}/index.html', True
    with sync_playwright() as pw:
        exe = os.environ.get('CHROMIUM')
        a.browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'])
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                try:
                    good, row = walk.run(a, profile, name) if name in walk.GATES else GATES[name](a, profile)
                except Exception as e:      # noqa: BLE001 - a gate that breaks is a failed gate
                    good, row = False, dict(error=str(e)[:900])
                ok = ok and good
                print(('PASS ' if good else 'FAIL ') + name + ' ' + profile + ' ' + json.dumps(row, ensure_ascii=False), flush=True)
        a.browser.close()
    print('RESULT:', 'PASS' if ok else 'FAIL', flush=True)
    raise SystemExit(0 if ok else 1)


if __name__ == '__main__':
    main()
