"""T-034: gates of the World 2 sky (js/world2/sky). Playwright 1.55.0, repository root.

python3 tools/world2/sky_check.py --part look   [--profile PHONE_LOW] [--from 0 --to 24] [--side main]   K1-K4
python3 tools/world2/sky_check.py --part smooth [--from 0 --to 24] [--side main]                           K5
python3 tools/world2/sky_check.py --part robust [--profile PHONE_LOW]                                      K6
python3 tools/world2/sky_check.py --part off                                                               K7
python3 tools/world2/sky_check.py --part frames [--profile PHONE_LOW]                                      budget: frame time (run it alone)
python3 tools/world2/sky_check.py --part cost   [--profile PHONE_LOW]                                      the other budgets

--side main runs the same gates on the code of BASE (the baseline that has to fail K1-K3).
Every picture is the game's own output (composer, grade and grain on MED, straight to the screen on LOW).
Milliseconds are headless SwiftShader values: only the ratio to main counts.
"""
import argparse
import http.server
import json
import statistics
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright

import town_black_check as tb
import town_check as tc
from hw2_check import Quiet

BASE = '42006c1abe72f5d74f3ad568e61ee83f7dfd7251'   # main when T-034 started
MAIN = {'js/world2/index.js': BASE}
QUERY = '?world=2&cbd=1'
WEATHER = ['sunset', 'noon', 'dusk', 'night', 'storm']
HOURS = sorted({float(h) for h in range(24)} | {h / 4 for h in range(20, 33)} | {h / 4 for h in range(68, 85)})
LIMIT = dict(burnt=0.015, burntSun=0.04, hueDay=(195, 225), satDay=0.25, hueNight=(205, 250), satNight=0.30,
             land=30, red=0.05, streetMean=0.10, streetContrast=0.30, thingMean=0.045, thingContrast=0.018, night=0.99,
             cell=8.0, light=0.03, flash=1.5, black=0.0)

# Views: towards the sun ('t') or away from it ('a'). The street looks along its own axis, whichever way fits better.
LIB = """(() => {
    const {THREE: T, camera, scene, renderer, STATE, PLAYER, WORLD, sunVector: _, skyAtHour, applySkyParams, applySkyPreset, updateCameraAndLights, world2: w} = __VH;
    const gl = renderer.getContext(), AZ = [145, 165, 125, 180, 200], EL = [7.5, 56, 2.2, -6.5, 22];
    const K = window.K = {az: 0, el: 0, px: null, names: null};
    const VIEWS = {city: [300, 70, 330, 9], land: [-900, null, 300, 11], coast: [404, null, 470, 11], skyline: [-820, 60, 330, 4], street: [-240, null, -345, 9]};
    K.time = (hour, weather = -1) => {
        STATE.dayCycle = weather < 0;
        if (weather < 0) { STATE.timeOfDay = hour; const p = skyAtHour(hour); applySkyParams(p); K.az = p.azimuth; K.el = p.elevation; }
        else { applySkyPreset(weather); K.az = AZ[weather]; K.el = EL[weather]; }
        if (w.cbd?.signalClock) w.cbd.signalClock.offset = 100.25 - performance.now() / 1000;   // the traffic lights of downtown follow the real clock
        if (K.eye) w.update(K.eye[0], K.eye[2], 1e-6);   // downtown follows in World 2's update; its water stands still (the waves start over after some seconds)
    };
    K.move = name => {
        const [x, y, z] = VIEWS[name];
        K.eye = [x, y === null ? Math.max(0, w.heightAt(x, z)) + 3 : y, z];
        PLAYER.body.position.set(x, K.eye[1], z); PLAYER.group.visible = false;
        // The ground follows the camera when a frame has time left: build all of it now, so no level arrives later on a busy machine.
        camera.position.set(...K.eye); w.prime(x, z);
        for (let k = 0; k < 9000 && (!k || (w.cbd && !w.cbd.settled)); k++) w.update(x, z, 1 / 60);
        K.name = name;
    };
    K.look = side => {
        const [x, y, z] = K.eye, a = K.az * Math.PI / 180, s = side === 'a' ? -1 : 1;
        let dx = s * Math.sin(a), dz = s * Math.cos(a);
        if (K.name === 'street') { dz = Math.abs(dz) > 0.02 ? Math.sign(dz) : -s; dx = 0; }
        if (K.name === 'skyline') { dx = 0.73; dz = -0.68; }
        camera.position.set(x, y, z);
        camera.lookAt(x + dx * 100, y + 100 * Math.tan(VIEWS[K.name][3] * Math.PI / 180), z + dz * 100);
        camera.updateMatrixWorld(true);
    };
    K.grab = () => {
        const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        if (!K.px || K.px.length !== W * H * 4) K.px = new Uint8Array(W * H * 4);
        renderer.setRenderTarget(null);
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, K.px);
        K.W = W; K.H = H;
        return K.px;
    };
    const skyMesh = () => scene.children.filter(o => o.name === 'W2 sky' || o.material?.uniforms?.rayleigh);
    // The distance of every pixel (metres), 65535 where the sky is; or only one object, everything else away.
    const depth = new T.ShaderMaterial({side: T.DoubleSide, vertexShader: `#include <common>
        varying float vD;
        void main() {
        #include <begin_vertex>
        #include <project_vertex>
        vD = - mvPosition.z; }`, fragmentShader: 'varying float vD; void main() { float d = min( floor( vD * 8. ), 65534. ); gl_FragColor = vec4( floor( d / 256. ) / 255., mod( d, 256. ) / 255., 0., 1. ); }'});
    let rt = null;
    K.depth = only => {
        const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, shown = [], clear = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha();
        if (!rt || rt.width !== W || rt.height !== H) { rt?.dispose(); rt = new T.WebGLRenderTarget(W, H); }
        const hide = only ? scene.children.filter(o => o !== only && !o.isLight) : skyMesh();
        for (const o of hide) if (o.visible) { shown.push(o); o.visible = false; }
        const shadow = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
        scene.overrideMaterial = depth; renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(rt); renderer.clear();
        renderer.render(scene, camera);
        const b = new Uint8Array(W * H * 4), d = new Float32Array(W * H);
        renderer.readRenderTargetPixels(rt, 0, 0, W, H, b);
        for (let i = 0; i < d.length; i++) d[i] = (b[i * 4] * 256 + b[i * 4 + 1]) / 8;
        scene.overrideMaterial = null; renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha); renderer.shadowMap.autoUpdate = shadow;
        for (const o of shown) o.visible = true;
        return d;
    };
    let bare = false;
    if (w.sky) { const u = w.sky.uniforms.uCloud.value, set = u.set; u.set = (cu, ci, storm, stars) => set.call(u, bare ? 0 : cu, bare ? 0 : ci, storm, stars); }
    // At once too: the sky writes the uniform only when something changed.
    let cover = null;
    K.cloudless = on => {
        bare = on;
        if (!w.sky) return;
        const v = w.sky.uniforms.uCloud.value;
        if (on) { cover = [v.x, v.y]; v.x = v.y = 0; } else if (cover) { [v.x, v.y] = cover; cover = null; }
    };
    const hsv = (r, g, b) => {
        const m = Math.max(r, g, b), n = Math.min(r, g, b), c = m - n;
        const h = c < 1e-6 ? 0 : m === r ? ((g - b) / c + 6) % 6 : m === g ? (b - r) / c + 2 : (r - g) / c + 4;
        return [h * 60, m ? c / m : 0, m / 255];
    };
    K.hsv = hsv;
    const lum = i => (0.2126 * K.px[i] + 0.7152 * K.px[i + 1] + 0.0722 * K.px[i + 2]) / 255;
    // One picture against its distances: burnt pixels, the upper sky, far land against the sky above it, and red
    // on distant towers (farther than 600 m, more than 2.6 degrees up: not the brick houses).
    K.judge = (d, far) => {
        const {px, W, H} = K, v = new T.Vector3(), inv = camera.matrixWorld, e = K.el * Math.PI / 180, a = K.az * Math.PI / 180;
        const sun = new T.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)), t = Math.tan(camera.fov * Math.PI / 360);
        const o = {tower: [0, 0, 0], burnt: 0, burntAll: 0, sky: 0, up: [0, 0, 0], upN: 0, black: 0, red: 0, farN: 0, land: [], dark: 0};
        const blue = STATE.usePostFX ? 228 : 250;   // the grade of index.html takes blue x 0.92: with 250 this could never fail
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const q = y * W + x, i = q * 4, r = px[i], g = px[i + 1], b = px[i + 2], isSky = d[q] > 8191;
            v.set((x * 2 / W - 1) * t * camera.aspect, (y * 2 / H - 1) * t, -1).normalize().transformDirection(inv);
            const angle = Math.acos(Math.min(1, v.dot(sun))) * 180 / Math.PI;
            if (r >= 250 && g >= 250 && b >= blue) { o.burntAll++; if (angle > 9) o.burnt++; }
            if (isSky) { o.sky++; if (r + g + b < 8) o.black++; if (v.y > 0.45) { o.up[0] += r; o.up[1] += g; o.up[2] += b; o.upN++; } }
            else if (d[q] > 600 && v.y > 0.045) { o.farN++; o.tower[0] += r; o.tower[1] += g; o.tower[2] += b; const [h, s] = hsv(r, g, b); if ((h > 345 || h < 15) && s > 0.4) o.red++; }
        }
        // The highest far point of every fourth column: 3 pixels of land against 3 of the sky just above.
        for (let x = 4; x < W - 4; x += 4) for (let y = H - 12; y > 8; y--) {
            const q = y * W + x;
            if (d[q] > 8191 || d[q - 4 * W] > 8191) continue;
            if (d[q] > far && d[q - 4 * W] > far) {
                const c = [0, 0, 0];
                for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) c[j] += (px[(q - (2 + k % 3) * W + (k / 3 | 0) - 1) * 4 + j] - px[(q + (3 + k % 3) * W + (k / 3 | 0) - 1) * 4 + j]) / 9;
                o.land.push(Math.hypot(...c));
            }
            break;
        }
        const n = W * H, u = o.up.map(c => c / Math.max(1, o.upN));
        o.land.sort((p, q) => p - q);
        return {burnt: o.burnt / n, burntAll: o.burntAll / n, sky: +(o.sky / n).toFixed(2), up: u.map(Math.round), upN: o.upN / n, hsv: hsv(...u), black: o.black / n,
            red: o.farN > 200 ? o.red / o.farN : 0, tower: o.farN > 200 ? hsv(...o.tower) : [180, 0, 0], farN: o.farN, land: o.land.length > 3 ? o.land[o.land.length >> 1] : null, landN: o.land.length};
    };
    // Mean luminance and contrast of a region of the picture.
    K.region = inside => {
        let n = 0, s = 0, s2 = 0;
        for (let q = 0; q < inside.length; q++) if (inside[q]) { const l = lum(q * 4); n++; s += l; s2 += l * l; }
        const m = s / Math.max(1, n);
        return {n, mean: m, contrast: Math.sqrt(Math.max(0, s2 / Math.max(1, n) - m * m))};
    };
    // The pavement of downtown with the player's car and the player on foot in front of the camera.
    K.stage = () => {
        const car = WORLD.vehicles[0], g = PLAYER.group;
        K.move('street'); K.look('t');
        const f = camera.getWorldDirection(new T.Vector3()).setY(0).normalize(), r = new T.Vector3(-f.z, 0, f.x), y = w.heightAt(K.eye[0], K.eye[2]);
        const put = (o, ahead, side, up, yaw) => { o.position.set(K.eye[0] + f.x * ahead + r.x * side, y + up, K.eye[2] + f.z * ahead + r.z * side); o.rotation.set(0, yaw, 0); o.visible = true; o.updateMatrixWorld(true); };
        const body = car.chassisGroup;
        return {put: () => { put(body, 11, 2.6, 0.55, Math.atan2(f.x, f.z)); put(g, 6, -1.4, 0.06, Math.atan2(f.x, f.z) + 2.6); }, body, g};
    };
    // A coarse picture (cells) for K5 and K6: grain and single stars vanish in the mean.
    K.cells = (nx = 16, ny = 8) => {
        const {W, H} = K, px = K.grab(), out = new Float32Array(nx * ny * 3), n = new Float32Array(nx * ny);
        for (let y = 0; y < K.H; y++) for (let x = 0; x < K.W; x++) {
            const c = (y * ny / K.H | 0) * nx + (x * nx / K.W | 0), i = (y * K.W + x) * 4;
            out[c * 3] += px[i]; out[c * 3 + 1] += px[i + 1]; out[c * 3 + 2] += px[i + 2]; n[c]++;
        }
        for (let c = 0; c < n.length; c++) for (let j = 0; j < 3; j++) out[c * 3 + j] /= n[c];
        return out;
    };
    K.diff = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
    K.sum = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m += Math.abs(a[i] - b[i]); return m / a.length; };
    // What the scene's lights add up to, for jumps no picture shows: sun colour x strength x direction, sky, exposure.
    K.lights = () => {
        const sun = scene.children.find(o => o.isDirectionalLight && o.castShadow), hemi = scene.children.find(o => o.isHemisphereLight);
        const d = sun.position.clone().sub(sun.target.position).normalize(), out = [];
        for (const c of [sun.color.r, sun.color.g, sun.color.b]) out.push(c * sun.intensity * d.x / 4, c * sun.intensity * d.y / 4, c * sun.intensity * d.z / 4);
        out.push(hemi.color.r * hemi.intensity / 4, hemi.color.g * hemi.intensity / 4, hemi.color.b * hemi.intensity / 4, renderer.toneMappingExposure);
        const f = scene.fog.color; out.push(f.r, f.g, f.b);
        return out;
    };
})()"""

LOOK = """([view, side, hour, weather]) => {
    if (K.name !== view) K.move(view);
    K.time(hour, weather); K.look(side);
    S.scan = false; S.draw(); K.grab();
    const d = K.depth(), r = K.judge(d, 1200);
    if (r.land === null) return r;
    // The haze takes the colour of the sky, not of a cloud in front of it: K3 compares without the clouds.
    K.cloudless(true); S.draw(); K.grab(); r.land = K.judge(d, 1200).land; K.cloudless(false);
    return r;
}"""

# K4: the whole street (nearer than 90 m), the car, the person: mean luminance, contrast, and how far each
# stands out from what is right around it.
STREET = """([hour, weather]) => {
    const st = K.stage();
    K.time(hour, weather); S.scan = false; st.put(); S.draw(); K.grab();
    const near = K.depth(), street = near.map(d => d < 90 ? 1 : 0), out = {street: K.region(street)};
    for (const [name, o] of [['car', st.body], ['person', st.g]]) {
        const root = (() => { let r = o; while (r.parent && !r.parent.isScene) r = r.parent; return r; })();
        const d = K.depth(root), W = K.W, H = K.H, inside = d.map((v, q) => v < 8191 && v < near[q] + 0.6 ? 1 : 0), ring = new Float32Array(d.length);
        for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) { const q = y * W + x; if (!inside[q] && (inside[q - 5] || inside[q + 5] || inside[q - 5 * W] || inside[q + 5 * W])) ring[q] = 1; }
        const a = K.region(inside), b = K.region(ring);
        out[name] = {...a, apart: Math.abs(a.mean - b.mean)};
    }
    st.g.visible = false;
    return out;
}"""

SMOOTH = """async ([from, to]) => {
    const out = {frames: 0, cell: [], light: [], max: 0, maxLight: 0};
    K.move('coast'); S.scan = false;
    // Towns and downtown load in the background and upload while frames are drawn: what appears during the run is no change of the sky.
    const {world2: w} = __VH;
    for (let i = 0; i < 20; i++) { await w.townsReady(); await new Promise(r => setTimeout(r, 60)); for (let k = 0; k < 10; k++) w.update(K.eye[0], K.eye[2], 1 / 60); K.time(from % 24); K.look('t'); S.draw(); }
    K.move('coast');
    let prev = null, before = null;
    for (let m = Math.round(from * 60); m <= to * 60; m++) {
        const h = (m / 60) % 24;
        // East to 8 h, west from 17 h, north between: a high sun that crosses the edge of the picture is no jump.
        K.time(h); STATE_TIME; K.az = m < 480 ? 80 : m < 1020 ? 0 : 270; K.look('t'); S.draw(); K.grab();
        const c = K.cells(), l = K.lights();
        if (prev && m !== 480 && m !== 1020) {
            const d = K.diff(c, prev), e = K.diff(l, before);
            if (d > out.max) out.max = d; if (e > out.maxLight) out.maxLight = e;
            out.cell.push([+d.toFixed(2), +h.toFixed(3)]); out.light.push([+e.toFixed(4), +h.toFixed(3)]);
        }
        prev = c; before = l; out.frames++;
    }
    for (const k of ['cell', 'light']) out[k] = out[k].sort((a, b) => b[0] - a[0]).slice(0, 4);
    return out;
}""".replace('STATE_TIME', '__VH.STATE.time = 100')

# K6: each event, then a frame at once (nothing updated in between), then the settled frame. A flash is a
# difference between the two; non-finite pixels are read before the bloom, black ones in the picture's sky.
ROBUST = """async (events) => {
    const {STATE, applyQualitySetting, applySkyParams, skyAtHour, world2: w, renderer} = __VH, out = {frames: 0, bad: 0, black: 0, worst: 0, at: null, glErrors: 0, quality: []};
    const gl = renderer.getContext(); while (gl.getError()) {}
    const frame = () => { S.scan = true; S.bad = 0; S.draw(); K.grab(); out.frames++; out.bad += S.bad; return K.cells(); };
    const start = STATE.quality;
    if (!S.composer) {
        // PHONE_LOW has not used its composer yet: one frame of the game with it, to get hold of it.
        const P = (await import('three/addons/postprocessing/EffectComposer.js')).EffectComposer.prototype, run = P.render;
        P.render = function (...a) { S.composer = this; return run.apply(this, a); };
        STATE.quality = 'MED'; applyQualitySetting(); S.tick(33);
        P.render = run; STATE.quality = start; applyQualitySetting();
    }
    K.move('city'); K.time(13); K.look('t');
    for (const [kind, v] of events) {
        if (kind === 'hour') { K.time(v); K.look('t'); }
        else if (kind === 'weather') { K.time(0, v); K.look('a'); }
        else if (kind === 'quality') { STATE.quality = v; applyQualitySetting(); out.quality.push([v, STATE.usePostFX]); }
        else if (kind === 'move') { K.move(v); K.look('t'); }
        const a = frame(), b = frame();
        // The game writes its own colours again (every 0.25 s), without a new reflection map: nothing may change.
        if (STATE.dayCycle) applySkyParams(skyAtHour(STATE.timeOfDay), false);
        const c = frame(), d = Math.max(K.diff(a, b), K.diff(b, c)), j = K.judge(K.depth(), 1200);
        out.black = Math.max(out.black, j.black);
        if (d > out.worst) { out.worst = +d.toFixed(2); out.at = [kind, v]; }
    }
    STATE.quality = start; applyQualitySetting();
    let e; while ((e = gl.getError())) out.glErrors++;
    return out;
}"""

VALUES = """() => {
    const {scene, renderer, THREE: T} = __VH, sun = scene.children.find(o => o.isDirectionalLight && o.castShadow), hemi = scene.children.find(o => o.isHemisphereLight), old = scene.children.find(o => o.material?.uniforms?.rayleigh);
    return {sun: sun.color.getHex(), sunI: sun.intensity, sunAt: sun.position.toArray().map(v => +v.toFixed(3)), sky: hemi.color.getHex(), ground: hemi.groundColor.getHex(), hemiI: hemi.intensity, fog: scene.fog.color.getHex(), density: scene.fog.density,
        ev: renderer.toneMappingExposure, oldSky: old.visible, dome: !!scene.getObjectByName('W2 sky'), chunks: T.ShaderChunk.fog_fragment.length + ' ' + T.ShaderChunk.fog_pars_fragment.length, fromScene: /rayleigh/.test(String(T.PMREMGenerator.prototype.fromScene)), uniform: 'w2Sky' in T.UniformsLib.fog};
}"""

FRAMES = """async (n) => { const {renderer} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), ms = [];
    for (let i = 0; i <= n; i++) { const t = performance.now(); S.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i) ms.push(performance.now() - t); } return ms; }"""
SKYVIEW = """([hour]) => { const {camera, renderer} = __VH; if (K.name !== 'city') K.move('city'); K.time(hour); S.scan = false;
    camera.position.set(300, 40, 330); camera.lookAt(-200, 240, -100); camera.updateMatrixWorld(true); S.draw(); S.draw();
    renderer.info.autoReset = false; renderer.info.reset(); S.draw(); const n = renderer.info.render.calls; renderer.info.autoReset = true;
    const d = K.depth(); let s = 0; for (const v of d) s += v > 8191; return {calls: n, textures: renderer.info.memory.textures, sky: +(s / d.length).toFixed(2)}; }"""

failed = []


def gate(name, ok, detail):
    if not ok:
        failed.append(name)
    print(name, 'PASS' if ok else 'FAIL', json.dumps(detail), flush=True)


def page_of(browser, url, profile, side='new', size=(480, 222), query=QUERY):
    ctx, page, errors, cdp = tc.open_page(browser, url, profile, query=query, viewport=size, serve=MAIN if side == 'main' else None)
    info = page.evaluate(tb.SETUP)
    page.evaluate(LIB)
    return ctx, page, errors, cdp, info


def hue(h, span):
    return span[0] <= h <= span[1]


def look(browser, url, a):
    ctx, page, errors, _, info = page_of(browser, url, a.profile, a.side)
    base = page_of(browser, url, a.profile, 'main')[1] if a.side == 'new' else None
    hours = [h for h in HOURS if a.start <= h < a.end]
    times = [(h, -1) for h in hours] + ([(0, i) for i in range(5)] if a.start == 0 else [])
    rows = []
    for view in ('city', 'land', 'coast', 'skyline'):
        for h, wx in times:
            for side in ('t', 'a') if view != 'skyline' else ('t',):
                r = page.evaluate(LOOK, [view, side, h, wx])
                rows.append((view, side, h if wx < 0 else WEATHER[wx], r))
    for p in (page, base):
        for _ in range(3 if p else 0):
            p.evaluate(STREET, [times[0][0], times[0][1]])   # downtown finishes loading
    street = [(h if wx < 0 else WEATHER[wx], page.evaluate(STREET, [h, wx]), base.evaluate(STREET, [h, wx]) if base else None) for h, wx in times]
    tag = f'{a.profile} {a.side} {a.start:g}-{a.end:g}h'
    worst = max(rows, key=lambda r: r[3]['burnt'])
    sun = max((r for r in rows if r[1] == 't'), key=lambda r: r[3]['burntAll'])
    gate(f'K1 burnt [{tag}]', worst[3]['burnt'] <= LIMIT['burnt'] and sun[3]['burntAll'] <= LIMIT['burntSun'],
         dict(pictures=len(rows), outsideSunPct=round(100 * worst[3]['burnt'], 2), at=worst[:3], towardsSunPct=round(100 * sun[3]['burntAll'], 2), sunAt=sun[:3], limitPct=[1.5, 4]))
    up = [(v, s, h, r) for v, s, h, r in rows if r['upN'] > 0.02 and h != 'storm']
    day = [r for r in up if r[2] == 'noon' or isinstance(r[2], float) and 10 <= r[2] <= 15]
    night = [r for r in up if r[2] == 'night' or isinstance(r[2], float) and (r[2] >= 21 or r[2] <= 4)]
    for name, some, span, sat in (('day 10-15 h', day, LIMIT['hueDay'], LIMIT['satDay']), ('night', night, LIMIT['hueNight'], LIMIT['satNight'])):
        if some:
            bad = [r[:3] + (r[3]['up'],) for r in some if not (hue(r[3]['hsv'][0], span) and r[3]['hsv'][1] >= sat)]
            gate(f'K2 blue {name} [{tag}]', not bad, dict(pictures=len(some), hue=[round(f(r[3]['hsv'][0] for r in some)) for f in (min, max)], minSat=round(min(r[3]['hsv'][1] for r in some), 2), limit=[*span, sat], bad=len(bad), first=bad[:2]))
    land = [r for r in rows if r[3]['land'] is not None]
    if not land:
        print('no far land', [(r[:3], r[3]['farN']) for r in rows][:12])
        return
    pink = [r[:3] for r in rows if (r[3]['tower'][0] > 345 or r[3]['tower'][0] < 15) and r[3]['tower'][1] > 0.4]   # mean colour of the distant towers
    far, red = max(land, key=lambda r: r[3]['land']), max(rows, key=lambda r: r[3]['red'])
    gate(f'K3 far land [{tag}]', far[3]['land'] <= LIMIT['land'] and red[3]['red'] <= LIMIT['red'] and not pink,
         dict(pictures=len(land), medianRgbDistance=round(statistics.median(r[3]['land'] for r in land), 1), worst=round(far[3]['land'], 1), at=far[:3], limit=LIMIT['land'], redTowers=len(pink), redPixelPct=round(100 * red[3]['red'], 2), redAt=red[:3], limitPct=5))
    low = dict(street=min(street, key=lambda r: r[1]['street']['mean']), flat=min(street, key=lambda r: r[1]['street']['contrast'] / r[1]['street']['mean']),
               car=min(street, key=lambda r: r[1]['car']['mean']), person=min(street, key=lambda r: r[1]['person']['mean']),
               carApart=min(street, key=lambda r: max(r[1]['car']['apart'], r[1]['car']['contrast'])), personApart=min(street, key=lambda r: max(r[1]['person']['apart'], r[1]['person']['contrast'])))
    seen = lambda k, r: max(r[1][k]['apart'], r[1][k]['contrast'])
    nights = [(k, h, round(n[k]['mean'] / m[k]['mean'], 2)) for h, n, m in street if m and (h == 'night' or isinstance(h, float) and (h >= 20 or h <= 5)) for k in ('street', 'car', 'person')]
    ok = (low['street'][1]['street']['mean'] >= LIMIT['streetMean'] and low['flat'][1]['street']['contrast'] / low['flat'][1]['street']['mean'] >= LIMIT['streetContrast']
          and min(low['car'][1]['car']['mean'], low['person'][1]['person']['mean']) >= LIMIT['thingMean'] and min(seen('car', low['carApart']), seen('person', low['personApart'])) >= LIMIT['thingContrast']
          and all(q >= LIMIT['night'] for *_, q in nights))
    gate(f'K4 readable [{tag}]', ok, dict(times=len(street), street=[low['street'][0], round(low['street'][1]['street']['mean'], 3)], relContrast=[low['flat'][0], round(low['flat'][1]['street']['contrast'] / low['flat'][1]['street']['mean'], 2)],
         car=[low['car'][0], round(low['car'][1]['car']['mean'], 3), round(seen('car', low['carApart']), 3)], person=[low['person'][0], round(low['person'][1]['person']['mean'], 3), round(seen('person', low['personApart']), 3)],
         pixels=[street[0][1]['car']['n'], street[0][1]['person']['n']], nightVsMain=sorted(nights, key=lambda r: r[-1])[:3]))
    gate(f'errors [{tag}]', not errors, errors[:3])
    if a.table:
        for r in rows:
            print(r[0], r[1], r[2], json.dumps({k: (round(v, 4) if isinstance(v, float) else v) for k, v in r[3].items() if k not in ('hsv', 'tower')}), [round(x, 2) for x in r[3]['hsv']])
        for r in street:
            print('street', r[0], json.dumps({s: {k: {n: round(v, 3) for n, v in o.items()} for k, o in x.items()} for s, x in (('new', r[1]), ('main', r[2] or {}))}))


def smooth(browser, url, a):
    page, errors = page_of(browser, url, a.profile, a.side, (320, 148))[1:3]
    r = page.evaluate(SMOOTH, [a.start, a.end])
    gate(f'K5 smooth [{a.profile} {a.side} {a.start:g}-{a.end:g}h]', r['max'] <= LIMIT['cell'] and r['maxLight'] <= LIMIT['light'] and not errors,
         dict(frames=r['frames'], maxCellOf255=round(r['max'], 2), worst=r['cell'][:3], limit=LIMIT['cell'], maxLight=round(r['maxLight'], 4), worstLight=r['light'][:3], limitLight=LIMIT['light'], errors=errors[:2]))


def robust(browser, url, a):
    page, errors, cdp = page_of(browser, url, a.profile, a.side)[1:4]
    jumps = [['hour', h] for h in (0, 5.55, 5.6, 12, 23.99, 0.01, 19.39, 19.41, 3, 18, 6, 21)]
    events = jumps[:6] + [['weather', i] for i in range(5)] + jumps[6:] + [['quality', 'LOW'], ['hour', 13], ['hour', 18.8], ['weather', 4], ['quality', 'MED'], ['hour', 13], ['weather', 2],
        ['move', 'coast'], ['move', 'street'], ['hour', 22], ['move', 'land'], ['weather', 3], ['move', 'city'], ['hour', 13]]
    r = page.evaluate(ROBUST, events)
    gate(f'K6 robust [{a.profile} {a.side}]', r['bad'] == 0 and r['black'] <= LIMIT['black'] and r['worst'] <= LIMIT['flash'] and r['glErrors'] == 0 and not errors,
         dict(events=len(events), frames=r['frames'], nonFinite=r['bad'], blackSky=r['black'], flash=r['worst'], at=r['at'], limit=LIMIT['flash'], glErrors=r['glErrors'], quality=r['quality'], errors=errors[:2]))
    if a.side == 'main':
        return
    # A lost context: the cloud texture has no CPU copy and is baked again. Straight up, only sky (downtown streams back slowly).
    up = "K.move('city'); K.time(13); __VH.camera.position.y = 300; __VH.camera.lookAt(-400, 700, 300); __VH.camera.updateMatrixWorld(true); __VH.STATE.time = 100; S.scan = false; S.draw(); K.grab();"
    page.evaluate("() => { " + up + " window.beforeLoss = K.cells(); window.ext = __VH.renderer.getContext().getExtension('WEBGL_lose_context'); ext.loseContext(); }")
    page.wait_for_function('__VH.renderer.getContext().isContextLost()')
    page.evaluate('() => ext.restoreContext()')
    page.wait_for_function('!__VH.renderer.getContext().isContextLost()')
    d = page.evaluate("async () => { for (let i = 0; i < 3; i++) { await new Promise(r => setTimeout(r, 300)); " + up + " } return [K.diff(K.cells(), beforeLoss), K.judge(K.depth(), 1200).sky]; }")
    gate(f'K6 context restore [{a.profile}]', d[0] <= 3, dict(maxCell=round(d[0], 2), limit=3, skyPart=d[1]))


def off(browser, url, a):
    changed = [f for f in subprocess.check_output(['git', 'diff', '--name-only', BASE, '--', 'index.html', 'js', 'libs', 'sw.js', 'css', 'assets']).decode().split()]
    changed += subprocess.check_output(['git', 'ls-files', '--others', '--exclude-standard', '--', 'js']).decode().split()
    # 1. Other maps: they load none of the changed files, so nothing they draw can differ.
    ctx = browser.new_context(viewport={'width': 480, 'height': 222}, service_workers='block', user_agent='Android Mobile')
    page, asked = ctx.new_page(), []
    page.on('request', lambda r: asked.append(r.url.split('?')[0].split('/', 3)[-1]))
    page.goto(url + '?world=1', wait_until='domcontentloaded')
    page.wait_for_function('!!window.__VH?.renderer?.info?.render?.frame', timeout=90000)
    hit = sorted(set(asked) & set(changed))
    gate('K7 other maps', not hit and len(changed) > 0, dict(changed=changed, requests=len(asked), loadedByTheOldMap=hit))
    ctx.close()
    # 2. sky=0 against main, and a disposed sky against main: values, and the picture pixel by pixel.
    # (views without the sea: its waves differ between two loads of main as well)
    shot = """([view, hour, wx]) => { if (K.name !== view) K.move(view); K.time(hour, wx); K.look('t'); __VH.STATE.time = 100; S.scan = false; for (let i = 0; i < 3; i++) S.draw(); return Array.from(K.grab()); }"""
    times = [(v, *t) for v in ('land', 'street') for t in ((13, -1), (18.8, -1), (22, -1), (0, 4))]
    # Everything the game still loads arrives (no request, texture or mesh for 3 s, however slow the machine is),
    # then the same frames on every page (traffic lights count updates).
    settle = """async () => {
        const {renderer, world2: w} = __VH, now = () => [performance.getEntriesByType('resource').length, renderer.info.memory.textures, renderer.info.memory.geometries].join();
        for (let last = '', quiet = 0, i = 0; quiet < 6 && i < 120; i++) { await w.townsReady(); await new Promise(r => setTimeout(r, 500)); quiet = now() === last ? quiet + 1 : 0; last = now(); }
        K.move('land'); K.time(20); K.look('t'); S.draw(); S.draw(); }"""
    main = page_of(browser, url, a.profile, 'main')[1]
    main.evaluate(settle)
    want = {t: (main.evaluate(shot, list(t)), main.evaluate(VALUES)) for t in times}
    for name, query, after in (('sky=0', QUERY + '&sky=0', None), ('disposed', QUERY, "() => __VH.world2.sky.dispose()")):
        ctx, page, errors, _, _ = page_of(browser, url, a.profile, 'new', query=query)
        page.evaluate(settle)
        if after:
            page.evaluate(after)
        worst, values = 0, []
        for t in times:
            got, v = page.evaluate(shot, list(t)), page.evaluate(VALUES)
            worst = max(worst, max(abs(p - q) for p, q in zip(got, want[t][0])))
            values += [(t, k, v[k], want[t][1][k]) for k in v if v[k] != want[t][1][k]]
        gate(f'K7 {name} is main', worst <= 2 and not values and not errors, dict(pictures=len(times), maxPixelDifference=worst, limit=2, valuesThatDiffer=values[:4], errors=errors[:2]))
        ctx.close()


def frames(browser, url, a):
    pages = [page_of(browser, url, a.profile, s, (844, 390)) for s in ('main', 'new')]
    for hour in a.at:
        at = [p[1].evaluate(SKYVIEW, [hour]) for p in pages]
        runs = []
        for run in range(3):
            ms = [[], []]
            for k in range(a.rounds):
                for i in ((0, 1) if k % 2 else (1, 0)):
                    ms[i] += pages[i][1].evaluate(FRAMES, 3)
            runs.append([statistics.quantiles(m, n=4)[0] for m in ms])   # lower quartile: other work on the machine only adds
        ratio = statistics.median(n / m for m, n in runs)
        gate(f'B1 frame time, sky view {hour:g} h [{a.profile}]', ratio <= 1.1, dict(ratio=round(ratio, 3), limit=1.1, runs=[[round(m, 1), round(n, 1)] for m, n in runs], unit='headless ms, main and new', skyPart=at[1]['sky']))


def cost(browser, url, a):
    pages = [page_of(browser, url, a.profile, s, (844, 390)) for s in ('main', 'new')]
    for hour in (13, 19, 22):
        at = [p[1].evaluate(SKYVIEW, [hour]) for p in pages]
        gate(f'B2 draw calls {hour} h [{a.profile}]', at[1]['calls'] <= at[0]['calls'] + 1, dict(main=at[0]['calls'], new=at[1]['calls'], limit='main + 1'))
    tex = pages[1][1].evaluate("() => { const i = __VH.world2.sky.uniforms.uClouds.value.image; return [i.width, i.height, i.data]; }")
    gate(f'B3 textures [{a.profile}]', at[1]['textures'] <= at[0]['textures'] + 1 and max(tex[:2]) <= 512 and tex[2] is None, dict(main=at[0]['textures'], new=at[1]['textures'], size=tex[:2], cpuCopy=tex[2]))
    heaps = [tc.heap(p[1], p[3])['total'] for p in pages]
    gate(f'B4 heap [{a.profile}]', heaps[1] - heaps[0] <= 2 * tc.MIB, dict(mainMiB=round(heaps[0] / tc.MIB, 2), deltaMiB=round((heaps[1] - heaps[0]) / tc.MIB, 2), limitMiB=2))
    # Reflection map: the same calls as on main (30 s of the day cycle), and what one costs including the GPU.
    env = """async () => { const {STATE, renderer, THREE: T, updateDayCycle, DAY} = __VH, P = T.PMREMGenerator.prototype, from = P.fromScene, gl = renderer.getContext(), px = new Uint8Array(4), ms = [];
        P.fromScene = function (...a) { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(), r = from.apply(this, a); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(performance.now() - t); return r; };
        STATE.dayCycle = true; STATE.timeOfDay = 16; DAY.acc = 0; DAY.lastEnvElev = 99; DAY.lastEnvTime = STATE.time;
        for (let i = 0; i < 1800; i++) { STATE.time += 1 / 60; updateDayCycle(1 / 60); }
        P.fromScene = from; ms.sort((a, b) => a - b); return {n: ms.length, median: +ms[ms.length >> 1].toFixed(1), max: +ms.at(-1).toFixed(1)}; }"""
    e = [p[1].evaluate(env) for p in pages]
    gate(f'B5 reflection map [{a.profile}]', e[1]['n'] <= e[0]['n'] and e[1]['median'] - e[0]['median'] <= 20 and e[1]['median'] <= max(20, e[0]['median'] * 1.1), dict(main=e[0], new=e[1], per='30 s of the day cycle', limitMs=20))
    # Nothing allocated per frame: heap growth of 20,000 frames of the sky's own work, without a collection.
    grown = pages[1][1].evaluate("""() => { const {world2: w, renderer, STATE} = __VH, m = () => performance.memory.usedJSHeapSize, towns = new Map(), n = 20000,
            run = () => { for (let i = 0; i < n; i++) { STATE.timeOfDay = i * 24 / n; w.sky.apply(); w.sky.render(renderer, null, w.cbd, towns); } }, out = [];
        STATE.dayCycle = true; run(); run();
        for (let k = 0; k < 5; k++) { gc(); const a = m(); run(); out.push((m() - a) / n); }
        return Math.min(...out); }""")
    gate(f'B6 allocation [{a.profile}]', grown <= 96, dict(bytesPerFrame=round(grown, 1), limit='96: a few numbers boxed by the engine, no object, array or closure'))
    for p in pages:
        p[0].close()
    installs = []
    for _ in range(3):
        ctx, page, *_ = page_of(browser, url, a.profile, 'new')
        installs.append(page.evaluate('__VH.world2.sky.stats.installMs'))
        ctx.close()
    gate(f'B7 install [{a.profile}]', statistics.median(installs) <= 50, dict(medianMs=round(statistics.median(installs), 1), runs=[round(i, 1) for i in installs], limitMs=50))


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--part', choices=['look', 'smooth', 'robust', 'off', 'frames', 'cost'], required=True)
    p.add_argument('--profile', default='PHONE_MED')
    p.add_argument('--side', choices=['new', 'main'], default='new')
    p.add_argument('--from', dest='start', type=float, default=0)
    p.add_argument('--to', dest='end', type=float, default=24)
    p.add_argument('--rounds', type=int, default=5)
    p.add_argument('--at', type=lambda v: [float(h) for h in v.split(',')], default=[13, 19, 22], help='hours of --part frames')
    p.add_argument('--table', action='store_true')
    a = p.parse_args()
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = tc.launch(pw)
        dict(look=look, smooth=smooth, robust=robust, off=off, frames=frames, cost=cost)[a.part](browser, f'http://127.0.0.1:{server.server_port}/index.html', a)
        browser.close()
    print('SKY CHECK', 'FAIL ' + ', '.join(failed) if failed else 'PASS')
    sys.exit(bool(failed))


if __name__ == '__main__':
    main()
