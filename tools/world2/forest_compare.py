#!/usr/bin/env python3
"""T-045: pictures for the review, into tools/world2/forest_compare/.

  sheet   tree_sheet.png: every species and shape alone beside the road at 8, 30, 70 and 150 m with a car, drawn by the game itself
          (the plan of the woods is replaced by one tree of each shape in the same place; one is shown at a time)
  views   the driver's views of specs/T-045-ref/view_*.jpg, and some more, by day, at dusk and at night
`python3 forest_compare.py --only sheet`; CHROMIUM names the browser."""
import argparse
import base64
import http.server
import io
import os
import threading
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
import forest_check as f

OUT = Path(__file__).parent / 'forest_compare'
SPOT = (1130, 16.5)      # beside the highway; the eye stands on the road to the west
ONE = """
export function* trees() { const n = VARIANTS.length, list = new Float32Array(n * TREE), first = new Uint32Array(CELLS + 1), c = cellOf(%f, %f); for (let i = 0; i < n; i++) list.set([%f, foot(%f, %f) - 0.1, %f, 1, 0.7, 0.01, 0.5, i], i * TREE); first.fill(n, c + 1); return { list, first }; }
""" % (*SPOT, SPOT[0], *SPOT, SPOT[1])

SHOW = """async ([v, away, w, h, fov, hour]) => {
    const {world2: g, camera, renderer, PLAYER} = __VH, K = g.forest.kit, cell = g.forest.cellOf(%f, %f), [X, Z] = [%f, %f];
    K.start.fill(v, 0, cell + 1); K.start.fill(v + 1, cell + 1); K.dirty = true; K.under.clear();
    const N = g.forest.net.byId.highway, L = await import('/js/world2/forest/net.js'), n = L.nearest(N, X, Z), at = q => L.along(N, q), a = at(n.q - away), T = await import('/js/world2/forest/plan.js'), y0 = T.foot(X, Z), far = Math.sign(n.o), side = away < 40 ? n.o - far * 1.5 : far * 6.5, eye = [a.x + a.nx * side, 0, a.z + a.nz * side]; eye[1] = C.floor(eye[0], eye[2]) + 1.5;
    C.hour(hour); PLAYER.group.visible = false; const car = H.car.chassisGroup, c = at(n.q - (away < 12 ? 0.2 : 2)), o = n.o - far * (away < 12 ? 3.4 : 5.2); car.visible = true; H.car.wheelMeshes.forEach(m => { m.visible = false; }); car.position.set(c.x + c.nx * o, C.floor(c.x + c.nx * o, c.z + c.nz * o) + 0.62, c.z + c.nz * o); car.quaternion.setFromAxisAngle(new __VH.THREE.Vector3(0, 1, 0), Math.atan2(c.tx, c.tz) + 0.9);
    const tall = [23, 29, 12, 27, 18, 16][[0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5][v]], was = [camera.fov, camera.aspect], put = () => { PLAYER.body.position.set(eye[0], eye[1], eye[2]); camera.position.set(...eye); camera.fov = fov; camera.aspect = w / h; camera.updateProjectionMatrix(); camera.lookAt(X - (X - eye[0]) * 0.02, away < 12 ? y0 + 3.6 : y0 + 13.5, Z + (away < 12 ? 0 : -1.9)); camera.updateMatrixWorld(true); }; void tall;
    put(); g.update(eye[0], eye[2], 1 / 60); put(); S.draw(); for (let i = 0; i < 3000 && !g.forest.settled; i++) { put(); g.update(eye[0], eye[2], 1 / 60); put(); S.draw(); await C.wait(1); } put(); S.draw(); const url = renderer.domElement.toDataURL('image/png'); [camera.fov, camera.aspect] = was; camera.updateProjectionMatrix(); return url;
}""" % (*SPOT, *SPOT)
NAMES = {'spruce': '雲杉 Spruce', 'tall': '高雲杉 Tall spruce', 'fir': '小冷杉 Young fir', 'pine': '松 Lodgepole pine', 'aspen': '白楊 Aspen', 'birch': '樺 Birch'}
KINDS = [('spruce', 3), ('tall', 3), ('fir', 3), ('pine', 3), ('aspen', 2), ('birch', 2)]


def picture(data):
    return Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')


def sheet(a):
    w, h = 220, 300
    source = Path('js/world2/forest/plan.js').read_text().replace('export function* trees(', 'function* woods(') + ONE
    new = a.browser.new_context

    def patched(**kw):
        c = new(**{**kw, 'device_scale_factor': 1})
        c.route('**/js/world2/forest/plan.js*', lambda route: route.fulfill(body=source, content_type='text/javascript'))
        return c
    a.browser.new_context = patched
    try:
        ctx, page, errors, _ = f.t.session(a, 'PHONE_MED', viewport=(w * 2, h * 2))
    finally:
        a.browser.new_context = new
    page.evaluate("async ([x, z]) => { for (let i = 0; i < 400 && !__VH.STATE.ferrariLOD; i++) await C.wait(20); await C.enter(x - 30, z - 8); }", list(SPOT))
    rows = [(8, 62), (30, 58), (70, 28), (150, 13.5)]
    label = [f'{NAMES[k]} {i + 1}' for k, n in KINDS for i in range(n)]
    font = next((p for p in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/truetype/droid/DroidSansFallbackFull.ttf') if os.path.exists(p)), None)
    from PIL import ImageFont
    big = ImageFont.truetype(font, 15) if font else ImageFont.load_default()
    board = Image.new('RGB', (8 * w + 60, 2 * (len(rows) * h + 26)), 'white')
    pen = ImageDraw.Draw(board)
    for v in [int(q) for q in a.shapes.split(',')] if a.shapes else range(16):
        x, y = 60 + v % 8 * w, v // 8 * (len(rows) * h + 26)
        text = label[v] if font else label[v].split(' ', 1)[1]
        pen.text((x + 6, y + 4), text, 'black', big)
        for r, (away, fov) in enumerate(rows):
            board.paste(picture(page.evaluate(SHOW, [v, away, w, h, fov, 15.5])).resize((w - 2, h - 2), Image.LANCZOS), (x, y + 26 + r * h))
            if v % 8 == 0:
                pen.text((8, y + 26 + r * h + h // 2), f'{away} m', 'black', big)
    ctx.close()
    board.save(OUT / 'tree_sheet.png', optimize=True)
    print('tree_sheet.png', board.size, errors[:3])


VIEWS = {'view_autumn': ('golden highway', 13), 'view_pine_straight': ('pine straight', 13), 'view_curve': ('touge south', 13), 'night_highway': ('pine straight', 21.5), 'dusk_curve': ('highway curve', 17.6), 'reservoir': ('lake shore', 13), 'junction_I12': ('junction I12', 13), 'dam': ('dam', 13), 'touge_hairpin': ('touge hairpin', 13), 'bridge': ('bridge over the highway', 13), 'east_end': ('east end', 13), 'tokyo_gate': ('tokyo gate', 13)}


def views(a):
    todo = [(k, v) for k, v in VIEWS.items() if a.view in k]
    ctx, page, errors, _ = f.t.session(a, a.profile, a.query or f.FLAG, viewport=(1200, 675))
    for name, (view, hour) in todo:
        data = page.evaluate("async ([v, h]) => { C.hour(h); [H.car.chassisGroup, ...H.car.wheelMeshes].forEach(m => { m.visible = false; }); await C.view(C.eye(v)); S.draw(); return document.getElementById('game-canvas').toDataURL('image/png'); }", [f.VIEWS[view], hour])
        picture(data).save(OUT / f'{name}.jpg', quality=86)
    ctx.close()
    print(len(todo), 'views', errors[:3])


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--only', default='sheet,views')
    p.add_argument('--view', default='')
    p.add_argument('--shapes', default='')
    p.add_argument('--query', default='')
    p.add_argument('--profile', default='PHONE_MED')
    a = p.parse_args()
    a.baseline = False
    OUT.mkdir(exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), f.Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url = f'http://127.0.0.1:{server.server_port}/index.html'
    with sync_playwright() as pw:
        exe = os.environ.get('CHROMIUM')
        a.browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for name in a.only.split(','):
            dict(sheet=sheet, views=views)[name](a)
        a.browser.close()
