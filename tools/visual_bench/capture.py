"""Render the T-028 matrix from the local checkout with headless Chromium."""
import argparse
import base64
import json
import shutil
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from PIL import Image, ImageDraw, ImageStat
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PRESETS = ['DESKTOP_HIGH', 'TABLET_MED', 'PHONE_LOW', 'PHONE_MED']
FLAGS = {'base': '', 'city': '?city=1', 'kit': '?city=1&kit=1'}
TIMES = {'07:00': 7, '14:00': 14, '18:30': 18.5, '23:00': 23}
POSES = {
    'far-skyline': ([540, 48, 120], [-60, 50, -90]),
    'mid-street': ([0, 3, -105], [8, 12, -235]),
    'close-storefront': ([120, 1.7, 70], [165, 7, 60]),
    'close-tower-base': ([31.5, 2, -169], [38, 5, -167]),
    'intersection': ([4, 2, -138], [-3, 0, -112]),
    'beach': ([351, 7, 445], [383, 1, 335]),
    'hill-road': ([-612, 63.3, 532.1], [-582, 67.5, 533.5]),
    'suburb-street': ([-1023.5, 8.5, -235.6], [-1052, 6.3, -244.4]),
    'aerial': ([260, 180, -40], [-120, 0, -120]),
}
MANIFEST = dict(seed=5019, fov=62, width=480, height=270,
                poses={k: dict(position=p, target=t) for k, (p, t) in POSES.items()})

INIT = """({device, quality, seed}) => {
    Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
    localStorage.vh_settings = JSON.stringify({qualityDevice: device, quality});
    if (device === 'DESKTOP') {
        for (const gl of [WebGLRenderingContext, WebGL2RenderingContext]) {
            const get = gl.prototype.getParameter;
            gl.prototype.getParameter = function(key) {
                return key === 0x9246 ? 'NVIDIA GeForce RTX 3080' : get.call(this, key);
            };
        }
    }
}"""

READY = """() => {
    if (!window.__VH) return false;
    const {STATE, WORLD, PLAYER} = __VH;
    return WORLD.cityV2State !== 'loading' && STATE.ferrariLOD && PLAYER.mixer &&
        WORLD.pedestrians.every(n => n.mixer) &&
        WORLD.vehicles.every(v => !v.modelKey || v.customApplied) &&
        (STATE.quality === 'LOW' || !!window.__phDone);
}"""

FRAME = """({position, target, fov, hour, flag}) => {
    const v = window.__VH;
    const {camera, scene, renderer: r, STATE, WORLD, composer, sunLight, sunVector} = v;
    if (!STATE.pauseRender || r.getContext().isContextLost()) throw Error('invalid render state');
    if (window.lastHour !== hour) {
        STATE.timeOfDay = hour;
        v.applySkyParams(v.skyAtHour(hour), true);
        window.lastHour = hour;
    }
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.position.set(...position);
    camera.lookAt(...target);
    camera.updateMatrixWorld(true);
    // Follow the game's moonlight elevation floor, centering shadows on the pose.
    const dir = sunVector.clone().normalize();
    dir.y = Math.max(0.35, dir.y);
    sunLight.target.position.set(position[0], 0, position[2]);
    sunLight.position.copy(sunLight.target.position).addScaledVector(dir, 175);
    sunLight.target.updateMatrixWorld();
    v.updateFacadeLOD(true);
    v.updateShowcaseSiteALOD(true);
    const city = WORLD.cityV2;
    // T-023 builds one nearby detail set per tick, with up to 24 live sets.
    if (city) for (let i = 0; i < 30; i++) city.updateLod(true);
    const draw = () => STATE.usePostFX ? composer.render(0) : r.render(scene, camera);
    draw();
    r.info.autoReset = false;
    r.info.reset();
    try { draw(); } finally { r.info.autoReset = true; }
    if (flag !== 'base' && WORLD.cityV2State !== 'ready') throw Error('city unavailable');
    if (flag === 'kit' && city.kit.state !== 'ready') throw Error('kit unavailable');
    const {calls, triangles} = r.info.render;
    const {geometries, textures} = r.info.memory;
    return {calls, triangles, geometries, textures, kitActive: city?.kit.active ?? 0,
            image: r.domElement.toDataURL()};
}"""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(ROOT))

    def log_message(self, *args):
        pass


def expose(route):
    # Expose the production composer and freeze before the first animation tick.
    response = route.fetch()
    marker = 'window.__VH = { TREE_COLLIDERS'
    html = response.text()
    if html.count(marker) != 1:
        raise RuntimeError('Check the __VH export in index.html')
    route.fulfill(response=response, body=html.replace(marker,
        'STATE.pauseRender = true; window.__VH = { PROFILE, composer, sunLight, sunVector, TREE_COLLIDERS'))


def measure(path):
    with Image.open(path) as image:
        rgb = image.convert('RGB')
    if rgb.size != (MANIFEST['width'], MANIFEST['height']):
        raise ValueError(f'Unexpected canvas size {rgb.size}')
    means = ImageStat.Stat(rgb).mean
    luminance = sum(c*w for c, w in zip(means, (.2126, .7152, .0722)))
    pixels = rgb.width * rgb.height
    counts = dict((color, n) for n, color in rgb.getcolors(pixels))
    bright = near_white = dark = 0
    for (r, g, b), count in counts.items():
        # Scale the same display luma by 10,000 for exact inclusive thresholds.
        luma = 2126*r + 7152*g + 722*b
        if luma >= 235 * 10_000:
            bright += count
        if luma <= 20 * 10_000:
            dark += count
        if max(r, g, b) >= 250:
            near_white += count
    return dict(meanLuminance=luminance, whitePct=100*counts.get((255,)*3, 0)/pixels,
                blackPct=100*counts.get((0,)*3, 0)/pixels,
                brightPct=100*bright/pixels, nearWhitePct=100*near_white/pixels,
                darkPct=100*dark/pixels)


def capture(browser, url, out, preset, flag, times=TIMES, poses=POSES, light=False):
    device, quality = preset.split('_')
    ua = {'PHONE': 'Mozilla/5.0 (Linux; Android 14; Mobile) Chrome/130.0 Mobile Safari/537.36',
          'TABLET': 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'}
    size = dict(width=MANIFEST['width'], height=MANIFEST['height'])
    errors = []
    with browser.new_context(viewport=size, user_agent=ua.get(device), has_touch=device != 'DESKTOP',
                             service_workers='block') as context:
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.route('**/index.html*', expose)
        params = dict(device=device, quality=quality, seed=MANIFEST['seed'])
        page.add_init_script(f'({INIT})({json.dumps(params)})')
        query = FLAGS[flag]
        if light:
            query += ("&" if query else "?") + "light=1"
        page.goto(url + "?world=1" + query.replace("?", "&", 1), timeout=120000)
        page.wait_for_function(READY, timeout=120000)
        actual = page.evaluate("__VH.PROFILE + '_' + __VH.STATE.quality")
        if actual != preset:
            raise RuntimeError(f'Expected {preset}, got {actual}')
        if light and flag != 'base' and not page.evaluate("__VH.WORLD.cityV2?.light?.state === 'ready'"):
            raise RuntimeError('light unavailable')
        frames = []
        for clock in times:
            hour = TIMES[clock]
            print(preset, flag, clock, flush=True)
            for name in poses:
                position, target = POSES[name]
                row = page.evaluate(FRAME, dict(position=position, target=target, fov=MANIFEST['fov'],
                                                hour=hour, flag=flag))
                if errors:
                    raise RuntimeError(errors)
                filename = f"{preset}-{flag}-{clock.replace(':', '')}-{name}.png"
                path = out / filename
                path.write_bytes(base64.b64decode(row.pop('image').split(',')[1]))
                frames.append(dict(preset=preset, flag=flag, pose=name, time=clock, file=filename,
                                   **row, **measure(path)))
        return frames


def save(out, frames, light=False):
    report = dict(manifest=MANIFEST, flags=FLAGS, frames=frames)
    if light:
        report['light'] = True
    (out / 'report.json').write_text(json.dumps(report, indent=2) + '\n')
    # One row per preset/flag/pose, one column per time.
    rows = {}
    times = list(dict.fromkeys(f['time'] for f in frames))
    for frame in frames:
        key = (frame['preset'], frame['flag'], frame['pose'])
        rows.setdefault(key, {})[frame['time']] = frame
    width, height = 320, 180
    sheet = Image.new('RGB', (width * len(times), (height + 26) * len(rows)), '#10151d')
    draw = ImageDraw.Draw(sheet)
    for i, (key, cells) in enumerate(rows.items()):
        for j, clock in enumerate(times):
            x, y = j * width, i * (height + 26)
            draw.text((x+6, y+6), '  '.join((*key, clock)), fill='white')
            with Image.open(out / cells[clock]['file']) as image:
                sheet.paste(image.resize((width, height), Image.Resampling.LANCZOS), (x, y+26))
    sheet.save(out / 'contact-sheet.png')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--light', action='store_true')
    parser.add_argument('--out', type=Path, required=True)
    for key, choices in [('presets', PRESETS), ('flags', FLAGS), ('times', TIMES), ('poses', POSES)]:
        parser.add_argument('--' + key, nargs='+', choices=list(choices), default=list(choices))
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    frames = []
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = p.chromium.launch(executable_path=shutil.which('chromium'),
                                    args=['--enable-unsafe-swiftshader'])
        try:
            for preset in args.presets:
                for flag in args.flags:
                    frames.extend(capture(browser, url, args.out, preset, flag, args.times, args.poses, args.light))
        finally:
            browser.close()
            server.shutdown()
    save(args.out, frames, args.light)


if __name__ == '__main__':
    main()
