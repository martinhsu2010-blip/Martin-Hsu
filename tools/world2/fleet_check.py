"""T-042 stage 2: the fleet inside the game's Tokyo (nothing in the game loads it yet, these gates do).
Run at the repository root, Playwright 1.55.0, software renderer.

draws   draw calls and triangles each car adds at its three distances, shadow pass included; and of a full street.
lamps   every lamp answers to its own switch and to no other: head in front, tail and brake behind, indicators on their side, sign on the taxi, light in the bus.
shots   the street with all cars, day and night, into --out.
Usage: python3 tools/world2/fleet_check.py [--only draws,lamps] [--out DIR] [PROFILE ...]   (default PHONE_MED)
CHROMIUM=<path> uses that browser.
"""
import argparse
import base64
import http.server
import json
import os
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
import tokyo_check as tk
from hw2_check import Quiet

FLEET = """async () => {
    const {THREE: T, scene, camera, world2: w} = __VH, {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js'), M = await import(new URL('js/world2/cars/fleet.js', location.href).href), g = await new GLTFLoader().loadAsync('models/cars/fleet.glb'), {cars, source} = M.readFleet(T, g.scene), mat = M.fleetMaterial(T, source), F = window.F = {cars, mat, M, on: [], ids: Object.keys(cars)};
    __VH.PLAYER.group.visible = false; for (const v of __VH.WORLD.vehicles) v.setVisibility?.(false);
    F.clear = () => { for (const m of F.on) { m.parent?.remove(m); m.dispose(); m.geometry.dispose(); } F.on = []; };
    // rows: [car, matrix, colour, lamps, glow]; one mesh per shape, its wheels one more
    F.put = (rows, lod = 'near', to = scene) => { const by = new Map(); for (const r of rows) by.set(r[0], [...by.get(r[0]) ?? [], r]);
        for (const [id, R] of by) for (const part of lod === 'near' ? ['near', 'wheel'] : [lod]) { const at = part === 'wheel' ? cars[id].at : [new T.Matrix4()], m = M.fleetInstances(T, cars[id][part], mat, R.length * at.length); R.forEach((r, i) => at.forEach((q, j) => m.put(i * at.length + j, r[1].clone().multiply(q), r[2], r[3], r[4]))); m.computeBoundingSphere(); to.add(m); F.on.push(m); } };
    return F.ids;
}"""
STREET = """async h => { // the widest straight street: cars in their lanes, heading along it, keeping left
    const {THREE: T, world2: w, camera} = __VH, {L, N, at} = await C.town(), S0 = [...N.streets].filter(s => s.half >= 7 && s.len > 260); C.hour(h);
    const bend = (s, a, b) => { let m = 0; for (let q = a; q < b; q += 8) { const u = at(s, q, 0), v = at(s, q + 8, 0); m = Math.max(m, Math.acos(Math.min(1, u.ux * v.ux + u.uz * v.uz)), Math.abs(u.y - v.y) * .5); } return m; };
    const free = (s, a) => s.at.reduce((m, j) => Math.max(m, Math.min(j.b, a + 78) - Math.max(j.a, a)), 0); // no parked car of the city on the stretch
    const taken = (s, a) => { let n = 0; for (let q = a - 8; q < a + 34; q += 1.5) for (const o of [-.9, -.7, .7, .9]) { const c = at(s, q, o * s.half); if (C.solid(c.x, c.y + .7, c.z, .3)) n++; } return n; };
    let best = [1e9]; for (const s of S0) for (let a = 20; a + 60 < s.len; a += 7) { const v = bend(s, a, a + 40) * 3 + free(s, a) * .02 - Math.min(s.half, 11) * .05 + taken(s, a); if (v < best[0]) best = [v, s, a]; } return window.SPOT = {s: best[1], a: best[2]}, {half: best[1].half, id: best[1].id ?? best[1].name, a: best[2], score: best[0]};
}"""


def open_(a, profile, viewport=(480, 222)):
    ctx, page, errors, _ = tk.session(a, profile, viewport=viewport)
    page.evaluate(FLEET)
    return ctx, page, errors


def draws(a, profile):
    ctx, page, errors = open_(a, profile)
    r = page.evaluate("""async () => { const {THREE: T, renderer: R, camera, scene, world2: w} = __VH; await C.view([1100, 26, -1427, 1350, 26, -1515]); const y = C.floor(1100, -1427) + .01, rows = {}; camera.position.set(1086, y + 1.9, -1427); camera.lookAt(1120, y + .8, -1427); camera.updateMatrixWorld(true);
        const at = (x, z = 0) => new T.Matrix4().makeRotationY(.6).setPosition(1100 + x, y, -1427 + z), own = [R.info.autoReset]; R.info.autoReset = false; const f = () => { R.info.reset(); S.draw(); return [R.info.render.calls, R.info.render.triangles]; }; f(); const steady = () => { let p = f(), n = 0; for (let q = f(); n++ < 8 && (q[0] !== p[0] || q[1] !== p[1]); q = f()) p = q; return p; };
        // the sun's shadow box over the cars, as when the player drives there
        const sun = []; scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) sun.push(o); }); for (const l of sun) { const d = l.position.clone().sub(l.target.position); l.target.position.set(1114, y, -1427); l.position.copy(l.target.position).add(d); l.updateMatrixWorld(true); l.target.updateMatrixWorld(true); } R.shadowMap.needsUpdate = true;
        const shadow = [R.shadowMap.enabled, sun.length, sun[0]?.shadow.camera.right]; let base = steady();
        for (const id of F.ids) for (const l of ['near', 'mid', 'far']) { F.put([[id, at(12), [1, 1, 1]]], l); const q = steady(); F.clear(); rows[id + ' ' + l] = [q[0] - base[0], q[1] - base[1]]; }
        const street = []; for (let i = 0; i < 66; i++) street.push([F.ids[i % F.ids.length], at(14 + (i / 6 | 0) * 9, (i % 6 - 2.5) * 5), F.M.fleetColour(F.ids[i % F.ids.length], (i * .37) % 1)[1]]); for (const [l, a, b] of [['near', 0, 11], ['mid', 11, 33], ['far', 33, 66]]) F.put(street.slice(a, b), l); const q = steady(); F.clear(); const after = steady(); R.info.autoReset = own[0];
        return {shadow, base, rows, street: {cars: 66, draws: q[0] - base[0], triangles: q[1] - base[1]}, after}; }""")
    ctx.close()
    bad = [k for k, v in r['rows'].items() if not 0 < v[0] <= (4 if 'near' in k else 2)]
    return not bad and not errors and r['street']['draws'] <= 88, dict(bad=bad, **r, errors=errors[:3])


def lamps(a, profile):
    ctx, page, errors = open_(a, profile)
    r = page.evaluate("""async () => { const {THREE: T, renderer: R} = __VH, s = new T.Scene(), rt = new T.WebGLRenderTarget(240, 120), px = new Uint8Array(240 * 120 * 4), out = {}, bad = [], c = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60);
        const see = (id, back, L, G) => { const [w, h, l] = F.cars[id].size, k = Math.max(w / 2 + .3, h + .2); c.left = -k; c.right = k; c.top = k * .5; c.bottom = -k * .5; c.position.set(0, h / 2 + .05, back ? -30 : 30); c.lookAt(0, h / 2 + .05, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(true); F.put([[id, new T.Matrix4(), [0, 0, 0], L, G]], 'near', s); R.setRenderTarget(rt); R.setClearColor(0, 1); R.clear(); R.render(s, c); R.readRenderTargetPixels(rt, 0, 0, 240, 120, px); R.setRenderTarget(null); F.clear(); const r = {white: 0, red: 0, amberL: 0, amberR: 0, sum: 0};
            for (let i = 0; i < px.length; i += 4) { const [a, b, d] = [px[i], px[i + 1], px[i + 2]], x = (i / 4) % 240, left = back ? x < 120 : x >= 120; r.sum += a + b + d; if (a < 40) continue; if (b < a * .3) r.red++; else if (d < b * .62 && b < a * .85) r[left ? 'amberL' : 'amberR']++; else r.white++; } return r; };
        const o = [0, 0], ok = (v, t) => { if (!v) bad.push(t); };
        for (const id of F.ids) { const q = out[id] = {off: see(id, 0, [0, 0, 0, 0], o).sum + see(id, 1, [0, 0, 0, 0], o).sum, head: see(id, 0, [1, 0, 0, 0], o), headBack: see(id, 1, [1, 0, 0, 0], o), tail: see(id, 1, [0, .35, 0, 0], o), brake: see(id, 1, [0, 1, 0, 0], o), tailFront: see(id, 0, [0, 1, 0, 0], o), left: [see(id, 0, [0, 0, 1, 0], o), see(id, 1, [0, 0, 1, 0], o)], right: [see(id, 0, [0, 0, 0, 1], o), see(id, 1, [0, 0, 0, 1], o)], sign: see(id, 0, [0, 0, 0, 0], [1, 0]).sum, cabin: see(id, 0, [0, 0, 0, 0], [0, 1]).sum};
            ok(q.off === 0, id + ' glows when off'); ok(q.head.white > 20 && !q.head.red, id + ' head'); ok(q.headBack.sum < q.head.sum * .02, id + ' head seen behind'); ok(q.tail.red > 15, id + ' tail'); ok(q.brake.sum > q.tail.sum * 1.5, id + ' brake no brighter'); ok(q.tailFront.sum < q.brake.sum * .05, id + ' tail in front');
            for (const [k, g] of [['left', 'amberL'], ['right', 'amberR']]) { const n = g === 'amberL' ? 'amberR' : 'amberL'; q[k].forEach((v, i) => ok(v.sum > 300 && !v[n] && v.white < 40, `${id} ${k} ${i ? 'rear' : 'front'} ${JSON.stringify(v)}`)); } ok(id === 'taxi' ? q.sign > 5e4 : q.sign < 300, id + ' sign ' + q.sign); ok(id === 'bus' ? q.cabin > 1e5 : q.cabin < 1500, id + ' cabin ' + q.cabin); }
        return {bad, brakeToTail: Object.fromEntries(F.ids.map(i => [i, +(out[i].brake.sum / out[i].tail.sum).toFixed(2)]))}; }""")
    ctx.close()
    return not r['bad'] and not errors, dict(**r, errors=errors[:3])


def shots(a, profile):
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    ctx, page, errors = open_(a, profile, (1280, 720))
    spot = page.evaluate(STREET, 13)
    for tag, h in (('day', 13), ('night', 20.5)):
        for name, e in (('start', [-7.5, .0, 4.4, 9]), ('end', [31, .0, 4.6, 14]), ('low', [-5.5, .45, 1.5, 7])):
            d = page.evaluate("""async ([h, [q0, o0, up, q1]]) => { const {THREE: T, camera, world2: w} = __VH, {at} = await C.town(), {s, a} = SPOT, H = s.half, n = h > 18, rows = []; F.clear(); C.hour(h);
                // four lanes, three cars in each: two towards the viewer at the start of the street, two away
                const lanes = [[.68, 1, ['hatch', 'estate', 'truck']], [.25, 1, ['taxi', 'suv', 'van']], [-.25, -1, ['classic', 'sedan', 'pickup']], [-.68, -1, ['city', 'bus']]], long = {bus: 10.5, truck: 5.6, van: 5.2}, pos = {bus: 14.5};
                const paint = {sedan: 'silver', hatch: 'red', suv: 'black', classic: 'sky', city: 'beige', estate: 'navy', pickup: 'grey', van: 'white', truck: 'green'};
                for (const [o, dir, ids] of lanes) { let q = o === .25 || o === -.68 ? 1.5 : 0; for (const id of ids) { const len = (long[id] ?? 4.7) + 1.7, c = at(s, a + q + len / 2, o * H); q += len; rows.push([id, new T.Matrix4().makeRotationY(Math.atan2(c.ux * dir, c.uz * dir)).setPosition(c.x, c.y, c.z), F.M.fleetRgb(paint[id]) ?? [1, 1, 1], n ? [1, id === 'sedan' || id === 'van' ? 1 : .35, id === 'suv' || id === 'city' ? 1 : 0, 0] : [0, 0, 0, 0], n ? [1, 1] : [0, 0]]); } }
                F.put(rows); const e = at(s, a + q0, o0 * H), t = at(s, a + q1, 0); await C.view([e.x, 6, e.z, t.x, 5, t.z]); camera.position.set(e.x, e.y + up, e.z); camera.lookAt(t.x, t.y + .9, t.z); camera.fov = 50; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); S.draw(); S.draw(); return document.getElementById('game-canvas').toDataURL('image/png'); }""", [h, e])
            (out / f'street-{name}-{tag}.png').write_bytes(base64.b64decode(d.split(',')[1]))
    ctx.close()
    return not errors, dict(spot=spot, errors=errors[:3])


GATES = dict(draws=draws, lamps=lamps, shots=shots)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default='draws,lamps')
    p.add_argument('--out', default='fleet_shots')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    a.baseline = False
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url, ok = f'http://127.0.0.1:{server.server_port}/index.html', True
    with sync_playwright() as pw:
        exe = os.environ.get('CHROMIUM')
        a.browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                good, row = GATES[name](a, profile)
                ok = ok and good
                print(('PASS ' if good else 'FAIL ') + name + ' ' + profile + ' ' + json.dumps(row, ensure_ascii=False), flush=True)
        a.browser.close()
    print('RESULT: ' + ('PASS' if ok else 'FAIL'))
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
