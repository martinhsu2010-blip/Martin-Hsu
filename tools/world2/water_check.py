"""T-032 L1 S2c browser regression, D-320 compatibility, budget and screenshot check."""
import argparse
import http.server
import json
from pathlib import Path
import shutil
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright
from hw2_check import INIT, PROFILES, Quiet, SAVE

BASELINE_SHA = '0d17b4d37fe2a8b1c94f988f5d396b7b4a5140ca'
PRE_S2B_SHA = '5d7db1d925e7a43bd756a5357ec1ab0710d64719'

# Same 5 S2b poses + 2 new S2c poses (waterfall, lagoon), plus spiral from hw2_check.
POSES = [
    dict(id='city', x=110, z=26, cam=[110, 'y+5', 16], look=[110, 'y+1', 46], shot=True),
    dict(id='bridge', x=0, z=468, cam=[0, 'y+5', 458], look=[0, 'y+1', 488], shot=True),
    dict(id='spiral', x=-720, z=700, cam=[-720, 'y+5', 690], look=[-720, 'y+1', 720], shot=False),
    dict(id='summit_east', x=-1365, z=985, cam=[-1365, 'y+5', 985], look=[-1335, 'y+1', 985], shot=True),
    dict(id='south_cliff', x=-1280, z=1380, cam=[-1260, 42, 1500], look=[-1330, 115, 1120], shot=True),
    dict(id='west_rock', x=-1500, z=760, cam=[-1620, 48, 700], look=[-1380, 125, 950], shot=True),
    dict(id='waterfall', x=-860, z=361, cam=[-848, 'y+7', 361], look=[-884, 35, 361.8], shot=True),
    dict(id='lagoon', x=150, z=300, cam=[150, 'y+16', 300], look=[320, 0, 470], shot=True),
]

BROWSER_CONTRACTS = """() => {
    const { world2: w, scene, WORLD } = __VH;
    if (!w || typeof w.waterAt !== 'function') throw Error('world2.waterAt missing');
    if (typeof w.meshHeightAt !== 'function') throw Error('world2.meshHeightAt missing');
    if (WORLD.oceanMesh !== null) throw Error('WORLD.oceanMesh must remain null');

    const out = { level: 0, depth: 0, flow: [0, 0], kind: '' };
    // 1. Sea == (heightAt < 0)
    let seaCount = 0, dryCount = 0;
    for (let z = -1600; z <= 1600; z += 40) {
        for (let x = -1600; x <= 1600; x += 40) {
            const h = w.heightAt(x, z), r = w.waterAt(x, z, out);
            if (h < 0) {
                if (!r || r.kind !== 'sea' || r.level !== 0 || Math.abs(r.depth + h) > 1e-4)
                    throw Error(`Sea mismatch at (${x},${z}) h=${h}`);
                seaCount++;
            } else {
                if (r && r.kind === 'sea') throw Error(`False sea at (${x},${z}) h=${h}`);
                if (!r) dryCount++;
            }
        }
    }
    // 2. Meshes & ground conformance
    const sea = scene.children.find(m => m.name === 'W2 water sea');
    const river = scene.children.find(m => m.name === 'W2 water river');
    const fall = scene.children.find(m => m.name === 'W2 water fall');
    const mist = scene.children.find(m => m.name === 'W2 water mist');
    if (!sea || !river || !fall || !mist) throw Error('Missing W2 water mesh(es)');
    if (sea.layers.mask !== 1 || !sea.material.polygonOffset) throw Error('sea flags');
    if (river.layers.mask !== 1 || !river.material.polygonOffset ||
        river.material.polygonOffsetFactor !== -4 || river.material.polygonOffsetUnits !== -4)
        throw Error('river flags');
    if (mist.layers.mask !== 2 || !mist.isInstancedMesh || mist.count > 40 || mist.count < 1)
        throw Error('mist flags');

    // Sea 64 m camera-following snap check
    w.update(130, -190, 1 / 60);
    const sx0 = sea.position.x, sz0 = sea.position.z;
    if (sx0 % 64 !== 0 || sz0 % 64 !== 0 || sea.position.y !== 0) throw Error('sea 64 m snap');

    // 3. Browser V8 zero-allocation check over 10,000 calls
    const reused = { level: 0.1, depth: 0.1, flow: [0.1, 0.1], kind: 'sea' };
    const flowRef = reused.flow;
    for (let i = 0; i < 1000; i++) w.waterAt(-1000 + (i % 200) * 8, 360 + (i % 9) * 12, reused);
    gc(); gc();
    const h0 = performance.memory.usedJSHeapSize;
    let hits = 0;
    for (let i = 0; i < 10000; i++) {
        const r = w.waterAt(-1000 + (i % 200) * 8, 360 + (i % 9) * 12, reused);
        if (r !== null) {
            hits++;
            if (r !== reused || r.flow !== flowRef) throw Error('waterAt allocated new object/array');
        }
    }
    gc(); gc();
    const h1 = performance.memory.usedJSHeapSize;
    if (h1 - h0 > 16384) throw Error(`Retained heap grew by ${h1 - h0} B`);
    return { seaCount, dryCount, hits, heapDelta: h1 - h0, mistCount: mist.count };
}"""

BUDGET_EVAL = """poses => {
    const { camera, renderer, scene, world2: w, WORLD } = __VH;
    if (!w) throw Error('world2 missing');
    if (WORLD.oceanMesh !== null) throw Error('WORLD.oceanMesh not null');
    const rings = scene.children.filter(m => m.name.startsWith('W2 terrain '));
    const waters = scene.children.filter(m => m.name.startsWith('W2 water '));
    if (!waters.length) throw Error('No W2 water meshes in scene');

    let tCalls = 0, tTris = 0, wCalls = 0, wTris = 0;
    const prevT = rings.map(m => m.onAfterRender);
    const prevW = waters.map(m => m.onAfterRender);
    for (const m of rings) {
        m.onAfterRender = () => { tCalls++; tTris += m.geometry.index.count / 3; };
    }
    for (const m of waters) {
        m.onAfterRender = () => {
            wCalls++;
            const idx = m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;
            // Count submitted triangles, including distance-limited river draw ranges.
            const drawn = Math.min(idx, m.geometry.drawRange.count / 3);
            wTris += m.isInstancedMesh ? drawn * m.count : drawn;
        };
    }

    // Count distinct textures bound on any W2 water material / uniform
    const texSet = new Set();
    for (const m of waters) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
            for (const v of Object.values(mat)) if (v && v.isTexture) texSet.add(v.uuid);
            if (mat.uniforms) {
                for (const u of Object.values(mat.uniforms)) {
                    if (u && u.value && u.value.isTexture) texSet.add(u.value.uuid);
                }
            }
        }
    }

    const { info } = renderer;
    info.autoReset = false;
    const out = [];
    for (const pose of poses) {
        w.prime(pose.x, pose.z);
        const y = w.heightAt(pose.x, pose.z);
        const cy = pose.cam[1] === 'y+5' ? y + 5 : pose.cam[1] === 'y+7' ? y + 7 :
            pose.cam[1] === 'y+16' ? y + 16 : pose.cam[1];
        const ly = pose.look[1] === 'y+1' ? y + 1 : pose.look[1];
        camera.position.set(pose.cam[0], cy, pose.cam[2]);
        camera.lookAt(pose.look[0], ly, pose.look[2]);
        w.update(pose.x, pose.z, 1 / 60);
        tCalls = tTris = wCalls = wTris = 0;
        info.reset();
        renderer.render(scene, camera);
        out.push({
            id: pose.id,
            totalCalls: info.render.calls,
            totalTris: info.render.triangles,
            geometries: info.memory.geometries,
            textures: info.memory.textures,
            terrainCalls: tCalls,
            terrainTris: tTris,
            waterCalls: wCalls,
            waterTris: wTris,
            waterTextures: texSet.size,
        });
    }
    rings.forEach((m, i) => { m.onAfterRender = prevT[i]; });
    waters.forEach((m, i) => { m.onAfterRender = prevW[i]; });
    info.autoReset = true;
    return out;
}"""

LEGACY_EVAL = """poses => {
    const { camera, renderer, scene, __th: h } = __VH;
    const { info } = renderer;
    info.autoReset = false;
    const out = [];
    for (const pose of poses) {
        const y = h(pose.x, pose.z);
        const cy = pose.cam[1] === 'y+5' ? y + 5 : pose.cam[1] === 'y+7' ? y + 7 :
            pose.cam[1] === 'y+16' ? y + 16 : pose.cam[1];
        const ly = pose.look[1] === 'y+1' ? y + 1 : pose.look[1];
        camera.position.set(pose.cam[0], cy, pose.cam[2]);
        camera.lookAt(pose.look[0], ly, pose.look[2]);
        info.reset();
        renderer.render(scene, camera);
        out.push({
            id: pose.id,
            totalCalls: info.render.calls,
            totalTris: info.render.triangles,
            geometries: info.memory.geometries,
            textures: info.memory.textures,
        });
    }
    info.autoReset = true;
    return out;
}"""

TIMING_EVAL = """() => {
    const { world2: w, PLAYER: p, camera } = __VH;
    const times = [];
    for (let pass = 0; pass < 3; pass++) {
        const x0 = -1100, z0 = 360;
        p.body.position.set(x0, w.heightAt(x0, z0) + 1.22, z0);
        camera.position.set(x0, p.body.position.y + 6, z0 - 10);
        w.prime(x0, z0);
        for (let i = 1; i <= 900; i++) {
            const x = x0 + i * 1.5, z = z0 + Math.sin(i * 0.02) * 80;
            p.body.position.set(x, w.heightAt(x, z) + 1.22, z);
            p.body.aabbNeedsUpdate = true;
            camera.position.set(x, p.body.position.y + 6, z - 10);
            w.update(x, z, 1 / 60);
            if (pass === 2) times.push(w.updateMs);
        }
    }
    times.sort((a, b) => a - b);
    return { p95: times[Math.floor(times.length * 0.95)], max: times.at(-1) };
}"""


def open_world_page(ctx, url, query, profile, old_html_sha=None):
    page = ctx.new_page()
    page.set_default_timeout(180000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
    if old_html_sha:
        body = subprocess.check_output(['git', 'show', f'{old_html_sha}:index.html'])
        page.route('**/index.html*', lambda route, request=None, *, b=body: route.fulfill(
            body=b, content_type='text/html'))
    page.goto(url + query, wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done')
    page.wait_for_load_state('networkidle')
    # An old index.html loads no car model on the island; otherwise wait for it, so paired pages draw the same car.
    page.wait_for_function('!!__VH.PLAYER.mixer' + ('' if old_html_sha else ' && !!__VH.STATE.ferrariLOD'))
    page.evaluate('new Promise(requestAnimationFrame)')
    return page, errors


def check_old_index(browser, url):
    results = {}
    for label, sha in [('baseline_0d17b4d', BASELINE_SHA), ('pre_s2b_5d7db1d', PRE_S2B_SHA)]:
        ctx = browser.new_context(viewport={'width': 480, 'height': 270}, service_workers='block',
                                  user_agent='Android Mobile')
        page, errors = open_world_page(ctx, url, '?world=2', 'PHONE_LOW', old_html_sha=sha)
        assert not errors, f'{label} page errors: {errors}'
        state = page.evaluate("""() => {
            const { world2: w, scene, renderer, camera } = __VH;
            if (!w || typeof w.waterAt !== 'function') throw Error('waterAt missing under old index.html');
            const waters = scene.children.filter(m => m.name.startsWith('W2 water '));
            if (waters.length < 3) throw Error('water meshes missing under old index.html');
            w.update(96, 24, 1 / 60);
            renderer.render(scene, camera);
            return { waterMeshes: waters.length, seaAtMouth: w.waterAt(420, 470)?.kind };
        }""")
        assert state['seaAtMouth'] == 'sea', f'{label} unexpected waterAt: {state}'
        assert not errors, f'{label} post-render errors: {errors}'
        results[label] = state
        ctx.close()
    return results


def check_browser_contracts(browser, url, profile):
    device, _ = profile.split('_')
    ctx = browser.new_context(
        viewport={'width': 480, 'height': 270},
        service_workers='block',
        user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device],
    )
    page, err = open_world_page(ctx, url, '?world=2&fps=1', profile)
    assert not err, err
    try:
        info = page.evaluate(BROWSER_CONTRACTS)
        assert not err, err
        return info
    finally:
        ctx.close()


def check_budgets(browser, url, profiles):
    budget_table = {}
    for profile in profiles:
        device, _ = profile.split('_')
        ctx = browser.new_context(
            viewport={'width': 480, 'height': 270},
            service_workers='block',
            user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device],
        )
        try:
            leg_page, leg_err = open_world_page(ctx, url, '?world=1&fps=1', profile)
            assert not leg_err, leg_err
            legacy_poses = leg_page.evaluate(LEGACY_EVAL, POSES)
            leg_page.close()

            w2_page, w2_err = open_world_page(ctx, url, '?world=2&fps=1&city=1&house=1&kit=1&light=1', profile)
            assert not w2_err, w2_err
            w2_poses = w2_page.evaluate(BUDGET_EVAL, POSES)
            timing = w2_page.evaluate(TIMING_EVAL)
            assert not w2_err, w2_err
            w2_page.close()
        finally:
            ctx.close()

        for row, leg in zip(w2_poses, legacy_poses):
            assert row['terrainCalls'] == 4, f"{profile} {row['id']} terrainCalls={row['terrainCalls']} != 4"
            assert 1 <= row['waterCalls'] <= 6, f"{profile} {row['id']} waterCalls={row['waterCalls']} out of [1,6]"
            assert 0 < row['waterTris'] <= 8000, f"{profile} {row['id']} waterTris={row['waterTris']} out of (0,8000]"
            if profile == 'PHONE_LOW':
                assert row['waterTextures'] == 0, f"PHONE_LOW waterTextures={row['waterTextures']} != 0"
            else:
                assert row['waterTextures'] <= 1, f"{profile} waterTextures={row['waterTextures']} > 1"
            for key in ('totalCalls', 'totalTris', 'geometries', 'textures'):
                assert row[key] <= leg[key], f"{profile} {row['id']} {key}: world {row[key]} > legacy {leg[key]}"

        assert timing['p95'] <= 4.0 and timing['max'] <= 8.0, f"{profile} updateMs {timing}"
        budget_table[profile] = dict(poses=w2_poses, legacy=legacy_poses, timing=timing)
    return budget_table


def capture_screenshots(browser, url, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    saved = []
    for profile in ('TABLET_MED', 'DESKTOP_HIGH'):
        device, _ = profile.split('_')
        ctx = browser.new_context(
            viewport={'width': 1280, 'height': 720},
            service_workers='block',
            user_agent={'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device],
        )
        page, errors = open_world_page(ctx, url, '?world=2', profile)
        assert not errors, errors
        # Hide HUD overlays so terrain, coast, river and waterfall are unobstructed.
        page.add_style_tag(content="""
            body > *:not(#game-canvas) { display: none !important; }
        """)
        for pose in POSES:
            if not pose['shot']:
                continue
            page.evaluate("""pose => {
                const { camera, renderer, scene, composer, world2: w, applySkyPreset, PLAYER } = __VH;
                if (typeof applySkyPreset === 'function') applySkyPreset(1); // Sunny Noon for clear coast/water check
                const y = w.heightAt(pose.x, pose.z);
                const cy = pose.cam[1] === 'y+5' ? y + 5 : pose.cam[1] === 'y+7' ? y + 7 :
                    pose.cam[1] === 'y+16' ? y + 16 : pose.cam[1];
                const ly = pose.look[1] === 'y+1' ? y + 1 : pose.look[1];
                if (PLAYER?.body) {
                    PLAYER.body.position.set(pose.x, Math.max(y, 0) + 1.22, pose.z);
                    PLAYER.body.aabbNeedsUpdate = true;
                }
                w.prime(pose.cam[0], pose.cam[2]);
                camera.position.set(pose.cam[0], cy, pose.cam[2]);
                camera.lookAt(pose.look[0], ly, pose.look[2]);
                camera.updateMatrixWorld(true);
                w.update(pose.cam[0], pose.cam[2], 0.5);
                if (composer) composer.render();
                else renderer.render(scene, camera);
            }""", pose)
            target = out / f"{profile.lower()}_{pose['id']}.png"
            page.screenshot(path=str(target))
            saved.append(str(target))
        ctx.close()
    return saved


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('profiles', nargs='*', default=PROFILES)
    parser.add_argument('--screenshots', default=None)
    args = parser.parse_args()

    failures = []
    def step(name, fn):
        try:
            res = fn()
            print(f'[PASS] {name}', json.dumps(res) if isinstance(res, dict) and 'PHONE_LOW' not in res and 'TABLET_MED' not in res and 'DESKTOP_HIGH' not in res and 'PHONE_MED' not in res else '', flush=True)
            return res
        except Exception as exc:
            failures.append((name, str(exc)))
            print(f'[FAIL] {name}: {exc}', flush=True)
            return None

    # First run the Node geometry & zero-allocation suite
    def run_node():
        proc = subprocess.run(['node', '--expose-gc', 'tools/world2/water_check.mjs'],
                              capture_output=True, text=True)
        if proc.stdout.strip():
            print(proc.stdout.strip(), flush=True)
        if proc.stderr.strip():
            print(proc.stderr.strip(), flush=True)
        if proc.returncode != 0:
            raise RuntimeError('water_check.mjs failed')
        return {'node': 'PASS'}

    step('1_to_3_node_geometry_and_waterAt', run_node)

    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = pw.chromium.launch(
            executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info',
                  '--js-flags=--expose-gc', '--disable-dev-shm-usage'],
        )
        step('4_old_index_html_d320', lambda: check_old_index(browser, url))
        contracts = step('browser_waterAt_and_meshes', lambda: check_browser_contracts(browser, url, args.profiles[0]))
        if contracts:
            print('CONTRACTS', json.dumps(contracts), flush=True)
        table = step('5_water_budgets_and_timing', lambda: check_budgets(browser, url, args.profiles))
        if table:
            for prof, data in table.items():
                print('BUDGET', prof, json.dumps(data['timing']), json.dumps(data['poses']), flush=True)
        if args.screenshots and not failures:
            shots = capture_screenshots(browser, url, args.screenshots)
            print('SCREENSHOTS', json.dumps(shots), flush=True)
        browser.close()

    if failures:
        print(f'RESULT: FAIL ({len(failures)} step(s) failed)', flush=True)
        sys.exit(1)
    print('RESULT: PASS water_check.py', flush=True)


if __name__ == '__main__':
    main()
