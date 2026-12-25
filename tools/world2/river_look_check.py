"""T-032 L1 S2c-2 browser check: the river looks like a natural river and visibly flows downstream.

Run at the repo root with Playwright 1.55.0 and Chromium on PATH:
    python3 tools/world2/river_look_check.py [--base SHA] [--shots DIR] [PROFILE ...]

For every profile the same cameras are rendered twice: once with the baseline js/world2/water.js
(served from git, everything else from the working tree) and once with the head. Gates apply to the head;
the baseline numbers are printed next to them.
  1 speed:    top-down camera over x = -300 (calm) and x = -872 (rapids); two frames 0.25 s apart via
              world2.update(..., 0.25) (the shared uTime); luminance profile of a 6 m strip along the
              centre line, resampled in arc metres; 1-D normalised cross-correlation -> shift.
              Calm 0.8-2.0 m/s, rapids 3.0-6.0 m/s, shift downstream (+). Also after 10 h of play time.
  2 colour:   mean sRGB of the river pixels (|cross| <= 0.5) top-down at x = -300, game default sun
              (gated) and Sunny Noon (reported): G >= B >= R - 10, hue 70-170, HSV saturation 0.10-0.40,
              luma 0.28-0.55 (Rec. 709 weights on the sRGB values, 0..1).
  3 contrast: luma standard deviation inside the same mask 0.015-0.10.
  4 budgets:  PHONE_LOW and DESKTOP_HIGH, paired baseline/head: draw calls, triangles, geometries,
              textures identical at the water_check poses; world2.updateMs p95 <= 4 ms, max <= 8 ms.
The water mist (a separate mesh drifting at its own speed) is hidden only while the speed frames are read.
"""
import argparse
import base64
import http.server
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright
from hw2_check import INIT, PROFILES, Quiet, SAVE
from water_check import BUDGET_EVAL, POSES, TIMING_EVAL

# main 2a57842 (code identical to release vh-2026-12-17-03, c218179): the last commit before S2c-2.
BASE_SHA = '2a57842d1fefc66b330aa1f70976ea83bbb69820'
QUERY = '?world=2&fps=1'
BUDGET_QUERY = '?world=2&fps=1&city=1&house=1&kit=1&light=1'
DT = 0.25
LONG_T = 36000.0  # 10 h of play

MEASURE = """async ({dt, longT}) => {
    const { camera, renderer, scene, world2: w, applySkyPreset } = __VH;
    const W = await import(new URL('js/world2/water.js', location.href).href);
    const T = __VH.THREE;
    const gl = renderer.getContext();
    const river = scene.children.find(m => m.name === 'W2 water river');
    const mist = scene.children.find(m => m.name === 'W2 water mist');
    const uTime = river.material.uniforms.uTime;
    const out = { level: 0, depth: 0, flow: [0, 0], kind: '' };
    const savedPos = camera.position.clone(), savedQuat = camera.quaternion.clone();

    function topDown(x0, height) {
        const zc = W.riverCenter(x0);
        w.prime(x0, zc);
        const lvl = w.waterAt(x0, zc, out).level;
        camera.position.set(x0, lvl + height, zc);
        camera.rotation.set(-Math.PI / 2, 0, 0);
        camera.updateMatrixWorld(true);
        w.update(x0, zc, 0);
        return { zc, lvl };
    }
    function grab() {
        renderer.render(scene, camera);
        const W_ = gl.drawingBufferWidth, H_ = gl.drawingBufferHeight;
        const px = new Uint8Array(W_ * H_ * 4);
        gl.readPixels(0, 0, W_, H_, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return { W: W_, H: H_, px };
    }
    const luma = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    function sampleLuma(img, sx, sy) {
        const x = Math.min(img.W - 1.001, Math.max(0, sx - 0.5)), y = Math.min(img.H - 1.001, Math.max(0, sy - 0.5));
        const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
        const L = (a, b) => { const k = (b * img.W + a) * 4; return luma(img.px[k], img.px[k + 1], img.px[k + 2]); };
        return (L(i, j) * (1 - fx) + L(i + 1, j) * fx) * (1 - fy) + (L(i, j + 1) * (1 - fx) + L(i + 1, j + 1) * fx) * fy;
    }
    // Screen positions of a 6 m wide strip along the centre line, on the real water surface.
    function stripPoints(xa, xb) {
        const v = new T.Vector3(), pts = [];
        let arc = 0, prev = null;
        for (let x = xa; x <= xb + 1e-6; x += 0.05) {
            const zc = W.riverCenter(x);
            if (prev) arc += Math.hypot(x - prev[0], zc - prev[1]);
            prev = [x, zc];
            const dz = (W.riverCenter(x + 0.05) - W.riverCenter(x - 0.05)) / 0.1;
            const n = Math.hypot(1, dz), ox = -dz / n, oz = 1 / n;
            const row = [];
            for (let o = -3; o <= 3.0001; o += 0.5) {
                const px = x + ox * o, pz = zc + oz * o;
                const r = w.waterAt(px, pz, out);
                if (!r || r.kind === 'sea') continue;
                v.set(px, r.level, pz).project(camera);
                if (Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) continue;
                row.push([v.x, v.y]);
            }
            pts.push({ arc, row });
        }
        return pts;
    }
    function profile(img, pts) {
        const s = [], l = [];
        for (const p of pts) {
            if (p.row.length < 8) continue;
            let sum = 0;
            for (const [nx, ny] of p.row) sum += sampleLuma(img, (nx + 1) / 2 * img.W, (ny + 1) / 2 * img.H);
            s.push(p.arc); l.push(sum / p.row.length);
        }
        // Resample uniformly in arc metres (ds = 0.05 m).
        const ds = 0.05, u = [];
        let j = 0;
        for (let a = s[0]; a <= s.at(-1); a += ds) {
            while (j < s.length - 2 && s[j + 1] < a) j++;
            const t = (a - s[j]) / Math.max(1e-9, s[j + 1] - s[j]);
            u.push(l[j] + (l[j + 1] - l[j]) * Math.min(1, Math.max(0, t)));
        }
        // High-pass: remove the static large-scale shading (cascade foam, slope light) with a 6 m box mean.
        const half = 60, hp = new Array(u.length);
        let acc = 0, lo = 0, hi = -1;
        for (let i = 0; i < u.length; i++) {
            while (hi < Math.min(u.length - 1, i + half)) acc += u[++hi];
            while (lo < i - half) acc -= u[lo++];
            hp[i] = u[i] - acc / (hi - lo + 1);
        }
        return hp;
    }
    // B(s) ~ A(s - d): best k maximises corr(A[i], B[i + k]).
    function xcorr(A, B, maxShift, minOverlap) {
        const ds = 0.05, K = Math.round(maxShift / ds), n = Math.min(A.length, B.length);
        const r = new Map();
        for (let k = -K; k <= K; k++) {
            const i0 = Math.max(0, -k), i1 = Math.min(n, n - k);
            if ((i1 - i0) * ds < minOverlap) continue;
            let ma = 0, mb = 0;
            for (let i = i0; i < i1; i++) { ma += A[i]; mb += B[i + k]; }
            ma /= i1 - i0; mb /= i1 - i0;
            let sab = 0, saa = 0, sbb = 0;
            for (let i = i0; i < i1; i++) {
                const a = A[i] - ma, b = B[i + k] - mb;
                sab += a * b; saa += a * a; sbb += b * b;
            }
            r.set(k, sab / Math.sqrt(saa * sbb + 1e-12));
        }
        let best = 0, bk = 0;
        for (const [k, v] of r) if (v > best) { best = v; bk = k; }
        const rm = r.get(bk - 1), rp = r.get(bk + 1);
        let frac = 0;
        if (rm !== undefined && rp !== undefined) {
            const den = rm - 2 * best + rp;
            if (den < 0) frac = 0.5 * (rm - rp) / den;
        }
        return { shift: (bk + frac) * ds, peak: best, flat: r.get(0) };
    }
    function speedAt(x0, xa, xb, height, maxShift, minOverlap, t0) {
        topDown(x0, height);
        if (t0 !== undefined) uTime.value = t0;
        const pts = stripPoints(xa, xb);
        const A = profile(grab(), pts);
        w.update(camera.position.x, camera.position.z, dt);
        const B = profile(grab(), pts);
        const c = xcorr(A, B, maxShift, minOverlap);
        return { x0, window: [xa, xb], speed: +(c.shift / dt).toFixed(3), shiftM: +c.shift.toFixed(3),
                 peak: +c.peak.toFixed(3), r0: +(c.flat ?? 0).toFixed(3), samples: A.length, uTime: +uTime.value.toFixed(3) };
    }
    function colourAt(x0, height) {
        const { lvl } = topDown(x0, height);
        const img = grab();
        const inv = camera.projectionMatrixInverse, cw = camera.matrixWorld;
        const v = new T.Vector3(), o = camera.position;
        let n = 0, sr = 0, sg = 0, sb = 0, sl = 0, sl2 = 0;
        for (let j = 0; j < img.H; j += 2) {
            for (let i = 0; i < img.W; i += 2) {
                v.set((i + 0.5) / img.W * 2 - 1, (j + 0.5) / img.H * 2 - 1, 0.5).applyMatrix4(inv).applyMatrix4(cw).sub(o);
                const t = (lvl - o.y) / v.y;
                const x = o.x + v.x * t, z = o.z + v.z * t;
                const cross = (z - W.riverCenter(x)) / W.riverWidth(x);
                if (Math.abs(cross) > 0.5) continue;
                const k = (j * img.W + i) * 4, r = img.px[k], g = img.px[k + 1], b = img.px[k + 2];
                const L = luma(r, g, b);
                n++; sr += r; sg += g; sb += b; sl += L; sl2 += L * L;
            }
        }
        const R = sr / n, G = sg / n, B = sb / n, mx = Math.max(R, G, B), mn = Math.min(R, G, B);
        let hue = 0;
        if (mx > mn) {
            if (mx === R) hue = 60 * (((G - B) / (mx - mn)) % 6);
            else if (mx === G) hue = 60 * ((B - R) / (mx - mn) + 2);
            else hue = 60 * ((R - G) / (mx - mn) + 4);
        }
        if (hue < 0) hue += 360;
        const mean = sl / n;
        return { pixels: n, rgb: [+R.toFixed(1), +G.toFixed(1), +B.toFixed(1)], hue: +hue.toFixed(1),
                 sat: +((mx - mn) / Math.max(mx, 1e-6)).toFixed(3), luma: +mean.toFixed(3),
                 lumaStd: +Math.sqrt(Math.max(0, sl2 / n - mean * mean)).toFixed(4),
                 sunY: +river.material.uniforms.uSunDir.value.y.toFixed(3) };
    }

    const res = {};
    res.colourGame = colourAt(-300, 30);
    mist.visible = false;
    res.calm = speedAt(-300, -320, -280, 30, 12, 16);
    res.rapid = speedAt(-872, -886, -858, 26, 12, 11);
    res.calmLong = speedAt(-300, -320, -280, 30, 12, 16, longT);
    res.rapidLong = speedAt(-872, -886, -858, 26, 12, 11, longT);
    mist.visible = true;
    if (typeof applySkyPreset === 'function') applySkyPreset(1);
    res.colourNoon = colourAt(-300, 30);
    camera.position.copy(savedPos); camera.quaternion.copy(savedQuat); camera.updateMatrixWorld(true);
    return res;
}"""

SHOT = """({name, dt}) => {
    const { camera, renderer, scene, world2: w } = __VH;
    const out = { level: 0, depth: 0, flow: [0, 0], kind: '' };
    const lv = (x, z) => w.waterAt(x, z, out)?.level ?? w.heightAt(x, z);
    const zc = x => { let best = 0, z0 = 0; for (let z = 300; z <= 520; z += 0.5) { const r = w.waterAt(x, z, out);
        if (r && r.kind !== 'sea') { best++; z0 += z; } } return best ? z0 / best : 360; };
    let pos, look, rot = null;
    if (name === 'topdown_m300' || name === 'motion_a' || name === 'motion_b') {
        const c = zc(-300); pos = [-300, lv(-300, c) + 30, c]; rot = [-Math.PI / 2, 0, 0];
    } else if (name === 'rapids_m870') {
        const c = zc(-872); pos = [-872, lv(-872, c) + 26, c]; rot = [-Math.PI / 2, 0, 0];
    } else if (name === 'bank_eye') {
        const c = zc(-300), y = w.heightAt(-300, c - 34);
        pos = [-300, Math.max(y, lv(-300, c)) + 1.7, c - 34]; look = [-262, lv(-262, c) , c + 4];
    } else if (name === 'bridge') {
        const y = w.heightAt(0, 468); pos = [0, y + 5, 458]; look = [0, y + 1, 488];
    } else if (name === 'lagoon') {
        const y = w.heightAt(150, 300); pos = [150, y + 16, 300]; look = [320, 0, 470];
    }
    w.prime(pos[0], pos[2]);
    camera.position.set(...pos);
    if (rot) camera.rotation.set(...rot); else camera.lookAt(...look);
    camera.updateMatrixWorld(true);
    w.update(pos[0], pos[2], dt);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
}"""


def open_page(browser, url, profile, baseline, query=QUERY, viewport=(640, 360)):
    device = profile.split('_')[0]
    ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, service_workers='block',
                              user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    page = ctx.new_page()
    page.set_default_timeout(240000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
    if baseline:
        body = subprocess.check_output(['git', 'show', BASE_SHA + ':js/world2/water.js'])
        page.route('**/js/world2/water.js*', lambda route, request=None, *, b=body: route.fulfill(
            body=b, content_type='text/javascript'))
    page.goto(url + query, wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2')
    page.wait_for_load_state('networkidle')
    page.wait_for_function('!!__VH.PLAYER.mixer && !!__VH.STATE.ferrariLOD')
    page.evaluate('new Promise(requestAnimationFrame)')
    return ctx, page, errors


def gates(m):
    """Return a list of (gate, ok, detail) for one measurement set."""
    c = m['colourGame']
    r, g, b = c['rgb']
    return [
        ('1_speed_calm', 0.8 <= m['calm']['speed'] <= 2.0, m['calm']['speed']),
        ('1_speed_rapid', 3.0 <= m['rapid']['speed'] <= 6.0, m['rapid']['speed']),
        ('1_speed_calm_10h', 0.8 <= m['calmLong']['speed'] <= 2.0, m['calmLong']['speed']),
        ('1_speed_rapid_10h', 3.0 <= m['rapidLong']['speed'] <= 6.0, m['rapidLong']['speed']),
        ('1_correlation_peak', min(m[k]['peak'] for k in ('calm', 'rapid', 'calmLong', 'rapidLong')) >= 0.5,
         [m[k]['peak'] for k in ('calm', 'rapid', 'calmLong', 'rapidLong')]),
        ('2_colour_order_G>=B>=R-10', g >= b >= r - 10, c['rgb']),
        ('2_colour_hue_70_170', 70 <= c['hue'] <= 170, c['hue']),
        ('2_colour_sat_0.10_0.40', 0.10 <= c['sat'] <= 0.40, c['sat']),
        ('2_colour_luma_0.28_0.55', 0.28 <= c['luma'] <= 0.55, c['luma']),
        ('3_luma_std_0.015_0.10', 0.015 <= c['lumaStd'] <= 0.10, c['lumaStd']),
    ]


def look(browser, url, profile):
    res = {}
    for side in ('baseline', 'head'):
        ctx, page, errors = open_page(browser, url, profile, side == 'baseline')
        try:
            res[side] = page.evaluate(MEASURE, dict(dt=DT, longT=LONG_T))
        finally:
            res[side + 'Errors'] = list(errors)
            ctx.close()
    print(profile, 'MEASURE', json.dumps(res), flush=True)
    ok = not res['headErrors'] and not res['baselineErrors']
    if res['headErrors'] or res['baselineErrors']:
        print(profile, 'errors', res['baselineErrors'], res['headErrors'], flush=True)
    for (name, hok, hv), (_, bok, bv) in zip(gates(res['head']), gates(res['baseline'])):
        print(f"{profile} [{'PASS' if hok else 'FAIL'}] {name}: head={json.dumps(hv)} baseline={json.dumps(bv)}"
              f" ({'baseline passes' if bok else 'baseline fails'})", flush=True)
        ok &= hok
    n = res['head']['colourNoon']
    print(f"{profile} [INFO] 2_colour_noon: head={json.dumps(n)} baseline={json.dumps(res['baseline']['colourNoon'])}",
          flush=True)
    return ok


def budgets(browser, url, profile):
    out = {}
    for side in ('baseline', 'head'):
        ctx, page, errors = open_page(browser, url, profile, side == 'baseline', query=BUDGET_QUERY, viewport=(480, 270))
        try:
            out[side] = dict(poses=page.evaluate(BUDGET_EVAL, POSES), timing=page.evaluate(TIMING_EVAL),
                             errors=list(errors))
        finally:
            ctx.close()
    keys = ('totalCalls', 'totalTris', 'geometries', 'textures', 'waterCalls', 'waterTris', 'waterTextures')
    b, h = out['baseline'], out['head']
    same = all(hp[k] == bp[k] for hp, bp in zip(h['poses'], b['poses']) for k in keys)
    table = {k: [[p[k] for p in b['poses']], [p[k] for p in h['poses']]] for k in keys}
    table.update(poses=[p['id'] for p in h['poses']], updateP95=[b['timing']['p95'], h['timing']['p95']],
                 updateMax=[b['timing']['max'], h['timing']['max']])
    print(profile, 'PAIRED', json.dumps(table), flush=True)
    ok = same and h['timing']['p95'] <= 4 and h['timing']['max'] <= 8 and not h['errors'] and not b['errors']
    if profile == 'PHONE_LOW':
        ok &= all(p['waterTextures'] == 0 for p in h['poses'])
    print(f"{profile} [{'PASS' if ok else 'FAIL'}] 4_budgets_identical_and_updateMs", flush=True)
    return ok


def shots(browser, url, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for side in ('baseline', 'head'):
        ctx, page, errors = open_page(browser, url, 'DESKTOP_HIGH', side == 'baseline', viewport=(1280, 720))
        for name, dt in (('topdown_m300', 0), ('bank_eye', 0), ('rapids_m870', 0), ('bridge', 0), ('lagoon', 0),
                         ('motion_a', 0), ('motion_b', 0.5)):
            png = page.evaluate(SHOT, dict(name=name, dt=dt))
            target = out / f'{side}_{name}.png'
            target.write_bytes(base64.b64decode(png.split(',', 1)[1]))
            print('SHOT', target, flush=True)
        assert not errors, errors
        ctx.close()


def main():
    global BASE_SHA
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=BASE_SHA)
    ap.add_argument('--shots')
    ap.add_argument('--no-budgets', action='store_true')
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    BASE_SHA = a.base
    profiles = a.profiles or PROFILES
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc',
                  '--disable-dev-shm-usage'])
        passed = True
        for profile in profiles:
            passed &= look(browser, url, profile)
            if profile in ('PHONE_LOW', 'DESKTOP_HIGH') and not a.no_budgets:
                passed &= budgets(browser, url, profile)
        if a.shots:
            shots(browser, url, a.shots)
        browser.close()
    print('RESULT:', 'PASS' if passed else 'FAIL')
    sys.exit(int(not passed))


if __name__ == '__main__':
    main()
