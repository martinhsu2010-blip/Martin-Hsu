"""T-032 MD memory diet browser gates. Run from the repository root with Playwright 1.55.0.

MD1 retained heap, paired main vs head in the same browser (post-GC; JS heap, ArrayBuffer backing
    stores and a heap snapshot's JSArrayBufferData printed separately) on PHONE_LOW and DESKTOP_HIGH
    at spawn and the expand_check paired poses: head total at least 3.0 MiB below main.
MD4 world2.updateMs p95 <= 4 ms and max <= 8 ms (hw2 STREAM route), bake time <= +5 % (median
    of the paired loads is printed; the Node bench in memory_check.mjs is the gate), and 600
    frames at the spawn add < 0.5 MiB of retained JS heap.
MD5 owner table: every retained ArrayBuffer backing store > 64 KiB with its retainer path.
MD7 screenshots (spawn, a coast view, the Capeside street) head and main, pixel diff printed.
TB1 town visuals on DESKTOP_HIGH unchanged (head vs main, street and aerial, pixel diff <= 1 %).
TB3 every ?townfx bit renders the town without errors (PHONE_MED).
TB fragment-cost estimate (town vs road layer) at 6 poses.
Install peak: the largest post-task JS heap + backing during installWorld2 (sampled), head vs main.
Usage: python3 tools/world2/memory_check.py [--base SHA] [--shots DIR] [--skip-town] [PROFILE ...]
"""
import argparse
import base64
import http.server
import json
import shutil
import subprocess
import sys
import threading
from collections import defaultdict
from pathlib import Path

from playwright.sync_api import sync_playwright
from hw2_check import INIT, Quiet, SAVE, STREAM

BASE = '8a6cddd4524c95bffe012a7bc157c0299236a86d'  # main when T-032 MD started; fixed so it holds after merge
PAIRED = [[110, 26], [0, 468], [-720, 700], [-1365, 985]]  # expand_check paired poses
QUERY = '?world=2&fps=1&city=1&house=1&kit=1&light=1'
MIB = 2 ** 20
FILES = ['index.js', 'terrain.js', 'chunks.js', 'clipmap.js', 'water.js', 'roadmesh.js', 'rails.js', 'town.js']


def git(*a):
    return subprocess.check_output(['git', *a])


def open_page(browser, url, profile, main=False, query=QUERY, viewport=(640, 360)):
    device = profile.split('_')[0]
    ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, service_workers='block',
                              user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    page = ctx.new_page()
    page.set_default_timeout(240000)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
    page.add_init_script(PEAK)
    if main:
        for f in FILES:
            body = git('show', BASE + ':js/world2/' + f)
            page.route('**/js/world2/' + f + '*', lambda route, request=None, *, b=body: route.fulfill(body=b, content_type='text/javascript'))
    page.goto(url + query, wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2')
    page.wait_for_load_state('networkidle')
    page.wait_for_function('!!__VH.PLAYER.mixer')
    page.evaluate('__VH.world2.ready')
    page.evaluate('new Promise(requestAnimationFrame)')
    return ctx, page, errors, ctx.new_cdp_session(page)


# Install peak: sample JS heap every 2 ms from the first module script (performance.memory with
# --enable-precise-memory-info; backing stores are not in usedJSHeapSize, so the peak of the bake's
# typed arrays is measured in Node, memory_check.mjs).
PEAK = """window.__peak = {max: 0}; (function tick() {
    const m = performance.memory; if (m && m.usedJSHeapSize > __peak.max) __peak.max = m.usedJSHeapSize;
    if (!window.__VH?.world2?.installMs) setTimeout(tick, 2);
})();"""


def heap(page, cdp):
    page.evaluate('gc(); gc();')
    u = cdp.send('Runtime.getHeapUsage')
    js, back = u['usedSize'], u.get('backingStorageSize', 0)
    return {'js': js, 'backing': back, 'total': js + back}


def snapshot(cdp):
    """A heap snapshot: JSArrayBufferData total and the retainer path of each buffer > 64 KiB."""
    chunks = []
    cdp.on('HeapProfiler.addHeapSnapshotChunk', lambda e: chunks.append(e['chunk']))
    cdp.send('HeapProfiler.collectGarbage')
    cdp.send('HeapProfiler.takeHeapSnapshot', {'reportProgress': False})
    snap = json.loads(''.join(chunks))
    meta = snap['snapshot']['meta']
    nf, ef = meta['node_fields'], meta['edge_fields']
    ntypes, etypes = meta['node_types'][0], meta['edge_types'][0]
    N, E, S = snap['nodes'], snap['edges'], snap['strings']
    nl, el = len(nf), len(ef)
    i_type, i_name, i_size, i_ec = nf.index('type'), nf.index('name'), nf.index('self_size'), nf.index('edge_count')
    e_type, e_name, e_to = ef.index('type'), ef.index('name_or_index'), ef.index('to_node')
    count = len(N) // nl
    first = [0] * (count + 1)
    for n in range(count):
        first[n + 1] = first[n] + N[n * nl + i_ec] * el
    retainers = defaultdict(list)
    for n in range(count):
        for e in range(first[n], first[n + 1], el):
            t = etypes[E[e + e_type]]
            if t in ('weak', 'shortcut'):
                continue
            name = E[e + e_name]
            label = S[name] if t not in ('element', 'hidden') else '[%d]' % name
            retainers[E[e + e_to] // nl].append((n, label, t))
    name = lambda n: S[N[n * nl + i_name]]
    kind = lambda n: ntypes[N[n * nl + i_type]]
    total, big = 0, []
    for n in range(count):
        if name(n) == 'system / JSArrayBufferData':
            size = N[n * nl + i_size]
            total += size
            if size > 64 * 1024:
                big.append((size, n))
    rows = []
    for size, n in sorted(big, reverse=True):
        # Walk up the most informative retainers: prefer property edges, skip internal ones.
        path, cur, seen = [], n, {n}
        for _ in range(14):
            rs = [r for r in retainers[cur] if r[0] not in seen and kind(r[0]) not in ('synthetic',)]
            if not rs:
                break
            rs.sort(key=lambda r: (r[2] != 'property', r[2] == 'internal', name(r[0]).startswith('system')))
            parent, label, t = rs[0]
            seen.add(parent)
            nm = name(parent)
            if kind(parent) == 'closure':
                nm = 'fn ' + nm
            elif kind(parent) == 'object' and nm in ('Object', 'system / Context'):
                nm = nm
            path.append('%s.%s' % (nm[:40], label[:30]))
            cur = parent
            if t == 'context' or nm in ('Window', 'Window / ', 'Mesh', 'InstancedMesh', 'Scene', 'Group'):
                pass
        rows.append({'bytes': size, 'path': ' <- '.join(path[:9])})
    return {'arrayBufferData': total, 'big': rows}


def owners(page):
    """In-page owners: typed arrays reachable from the scene and the world2 handles."""
    return page.evaluate("""() => {
        const {scene, world2: w} = __VH, out = [];
        const seen = new Set();
        const add = (owner, name, a, why) => { if (!a || !a.buffer || seen.has(a.buffer) || a.buffer.byteLength < 65536) return;
            seen.add(a.buffer); out.push({owner, name, bytes: a.buffer.byteLength, why}); };
        scene.traverse(o => {
            const g = o.geometry; if (!g) return;
            for (const [k, at] of Object.entries(g.attributes)) add(o.name || o.type, k, (at.data || at).array, (at.data || at).usage === 35048 ? 'dynamic' : 'static');
            if (g.index) add(o.name || o.type, 'index', g.index.array, 'static');
            if (o.instanceMatrix) add(o.name || o.type, 'instanceMatrix', o.instanceMatrix.array, 'static');
            if (o.instanceColor) add(o.name || o.type, 'instanceColor', o.instanceColor.array, 'static');
        });
        return out.sort((a, b) => b.bytes - a.bytes);
    }""")


def side(browser, url, profile, main):
    ctx, page, errors, cdp = open_page(browser, url, profile, main=main)
    rows = {}
    page.evaluate('([x, z]) => { __VH.world2.prime(x, z); }', [96, 24])
    rows['spawn'] = heap(page, cdp)
    snap = snapshot(cdp)
    rows['spawn']['arrayBufferData'] = snap['arrayBufferData']
    for x, z in PAIRED:
        page.evaluate("""([x, z]) => { const {world2: w, camera, renderer, scene, PLAYER} = __VH;
            PLAYER.body.position.set(x, w.heightAt(x, z) + 1.22, z); w.prime(x, z); w.update(x, z, 1/60);
            camera.position.set(x, Math.max(0, w.heightAt(x, z)) + 5, z - 10); camera.lookAt(x, w.heightAt(x, z), z + 20);
            camera.updateMatrixWorld(true); renderer.render(scene, camera); }""", [x, z])
        rows['%d,%d' % (x, z)] = heap(page, cdp)
    info = page.evaluate('({bake: __VH.world2.bakeMs, install: __VH.world2.installMs, peakJs: __peak.max})')
    stream = page.evaluate(STREAM)
    # 600 frames at the spawn: retained JS heap growth (per-frame allocations that survive).
    frames = page.evaluate("""async () => { const {world2: w, renderer, scene, camera, PLAYER} = __VH;
        const p = PLAYER.body.position, step = () => { w.update(p.x, p.z, 1/60); renderer.render(scene, camera); };
        w.prime(96, 24); p.set(96, w.heightAt(96, 24) + 1.22, 24);
        for (let i = 0; i < 120; i++) step();
        gc(); gc(); const a = performance.memory.usedJSHeapSize;
        for (let i = 0; i < 600; i++) { p.x = 96 + 30 * Math.sin(i / 60); step(); }
        gc(); gc(); return performance.memory.usedJSHeapSize - a; }""")
    own = owners(page) if not main else None
    ctx.close()
    return dict(rows=rows, snap=snap, info=info, p95=stream['p95'], max=stream['max'], frames=frames, owners=own, errors=errors)


def md(browser, url, profile):
    m = side(browser, url, profile, True)
    h = side(browser, url, profile, False)
    table = []
    for k in m['rows']:
        a, b = m['rows'][k], h['rows'][k]
        table.append(dict(pose=k, mainMiB=round(a['total'] / MIB, 2), headMiB=round(b['total'] / MIB, 2),
                          dMiB=round((b['total'] - a['total']) / MIB, 2),
                          jsMiB=[round(a['js'] / MIB, 2), round(b['js'] / MIB, 2)],
                          backingMiB=[round(a['backing'] / MIB, 2), round(b['backing'] / MIB, 2)],
                          **({'arrayBufferDataMiB': [round(a['arrayBufferData'] / MIB, 2), round(b['arrayBufferData'] / MIB, 2)]}
                             if 'arrayBufferData' in a else {})))
    for r in table:
        print(profile, 'MD1', json.dumps(r), flush=True)
    worst = max(r['dMiB'] for r in table)
    ok1 = worst <= -3.0 and not m['errors'] and not h['errors']
    print(profile, 'MD1', 'PASS' if ok1 else 'FAIL', json.dumps(dict(worstDeltaMiB=worst)), flush=True)
    for s, r in (('main', m), ('head', h)):
        print(profile, 'MD5', s, 'snapshot >64KiB', json.dumps(r['snap']['big']), flush=True)
    print(profile, 'MD5 owners', json.dumps(h['owners']), flush=True)
    md4 = dict(bakeMs=[round(m['info']['bake']), round(h['info']['bake'])], installMs=[round(m['info']['install']), round(h['info']['install'])],
               p95=[round(m['p95'], 3), round(h['p95'], 3)], max=[round(m['max'], 3), round(h['max'], 3)],
               frames600KiB=[round(m['frames'] / 1024, 1), round(h['frames'] / 1024, 1)],
               installPeakJsMiB=[round(m['info']['peakJs'] / MIB, 2), round(h['info']['peakJs'] / MIB, 2)])
    # 600 frames: < 0.5 MiB retained, or (main already above it on a profile) no more than main + 64 KiB.
    ok4 = h['p95'] <= 4 and h['max'] <= 8 and (h['frames'] < 0.5 * MIB or h['frames'] <= m['frames'] + 64 * 1024)
    print(profile, 'MD4', 'PASS' if ok4 else 'FAIL', json.dumps(md4), flush=True)
    if m['errors'] or h['errors']:
        print('errors', m['errors'][:3], h['errors'][:3])
    return ok1 and ok4


# ---------------------------------------------------------------- TB (town) and MD7 screenshots
TOWN_POSES = """async () => {
    const {world2: w} = __VH, {planTown} = await import('/js/world2/town.js'), {CAPESIDE} = await import('/js/world2/towns/capeside.js');
    const {ROADS2} = await import('/js/world2/roads.js'), P = planTown(CAPESIDE, {roads: ROADS2, heightAt: w.heightAt, waterAt: w.waterAt});
    const g = P.green, u = P.u, o = P.origin;
    // street, aerial, church (town_check TD10), a dusk corner at the default 17.6 h, a driver's view
    // down the main street and the approach from outside the town.
    return [['street', g.x - u[0] * 22, g.z - u[1] * 22, g.x - u[0] * 120, g.z - u[1] * 120, 2.5, 12],
        ['aerial', o[0] + u[1] * 210 + u[0] * 60, o[1] - u[0] * 210 + u[1] * 60, o[0], o[1], 150, 12],
        ['church', g.x - u[0] * 4 + u[1] * 26, g.z - u[1] * 4 - u[0] * 26, g.x + u[0] * 36, g.z + u[1] * 36, 4, 12],
        ['dusk', o[0] + u[0] * 27.5 + u[1] * 52, o[1] + u[1] * 27.5 - u[0] * 52, o[0] - u[0] * 60, o[1] - u[1] * 60, 3, 17.6],
        ['drive', g.x - u[0] * 60, g.z - u[1] * 60, g.x + u[0] * 40, g.z + u[1] * 40, 1.4, 17.6],
        ['approach', o[0] - u[0] * 260, o[1] - u[1] * 260, o[0], o[1], 6, 17.6]];
}"""

READY = """async () => {
    const {world2: w, PLAYER, renderer, scene, camera} = __VH, ready = () => w.town && w.town.stats.ready;
    for (let i = 0; i < 2000 && !ready(); i++) {
        const p = PLAYER.body.position;
        w.update(p.x, p.z, 1/60);
        if (!w.town) await new Promise(r => setTimeout(r, 5));
        if (w.town && w.town.state === 'ready' && !ready()) { renderer.render(scene, camera); await new Promise(r => setTimeout(r, 5)); }
    }
    if (!ready()) throw Error('town not ready: ' + (w.town && w.town.state));
    return w.town.stats;
}"""

# One render per pose, read in the same task. Simulation time is frozen (STATE.time) so water and
# sky animation are the same on both builds.
SHOT = """async ([name, x, z, lx, lz, dy, hour]) => {
    const {camera, renderer, scene, world2: w, STATE, skyAtHour, applySkyParams} = __VH, {info} = renderer;
    STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour)); STATE.time = 1000;
    w.prime(x, z);
    camera.position.set(x, w.heightAt(x, z) + dy, z); camera.lookAt(lx, w.heightAt(lx, lz) + 1.5, lz); camera.updateMatrixWorld(true);
    w.update(x, z, 0);
    info.reset(); renderer.render(scene, camera);
    return {name, calls: info.render.calls, triangles: info.render.triangles, programs: renderer.info.programs.length,
        png: renderer.domElement.toDataURL('image/png')};
}"""

# Fragment-cost estimate: fragments shaded per layer (additive 1/255 per fragment, no depth test, so
# overdraw counts) and visible pixels (depth-tested), times the per-fragment work of its material:
# lights in the light loop + texture fetches (map, and shadow taps when it receives shadows).
COST = """async ([x, z, lx, lz, dy, hour]) => {
    const {camera, renderer, scene, world2: w, STATE, skyAtHour, applySkyParams, THREE: T0} = __VH;
    const T = T0 || (await import('/libs/three/build/three.module.js'));
    STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour));
    w.prime(x, z);
    camera.position.set(x, w.heightAt(x, z) + dy, z); camera.lookAt(lx, w.heightAt(lx, lz) + 1.5, lz); camera.updateMatrixWorld(true);
    w.update(x, z, 0); renderer.render(scene, camera);
    const size = renderer.getDrawingBufferSize(new T.Vector2()), rt = new T.WebGLRenderTarget(size.x, size.y);
    const town = w.town && w.town.group, roads = scene.children.filter(o => o.name.startsWith('W2 road ') && o.visible);
    const lights = []; scene.traverseVisible(o => { if (o.isLight && !o.isAmbientLight) lights.push(o); });
    const shadowLights = lights.filter(l => l.castShadow).length;
    const taps = {0: 1, 1: 4, 2: 9, 3: 25}[renderer.shadowMap.type] ?? 4;
    const add = new T.MeshBasicMaterial({color: new T.Color(1 / 255, 0, 0), blending: T.AdditiveBlending, depthTest: false, depthWrite: false});
    const cover = new T.MeshBasicMaterial({color: 0xff0000});
    const pass = (objs, mat) => {
        const keep = new Map(); scene.traverse(o => { if (o.isMesh || o.isLine || o.isPoints || o.isSprite) keep.set(o, o.visible); });
        for (const o of keep.keys()) o.visible = false;
        for (const g of objs) g.traverse(o => { if (keep.has(o)) o.visible = keep.get(o); let p = o; while (p) { p.visible = true; p = p.parent; } });
        for (const g of objs) g.traverse(o => { if (keep.has(o)) o.visible = keep.get(o); });
        const bg = scene.background, fog = scene.fog, cs = renderer.outputColorSpace;
        scene.background = null; scene.fog = null; scene.overrideMaterial = mat; renderer.outputColorSpace = T.LinearSRGBColorSpace;
        renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
        const px = new Uint8Array(size.x * size.y * 4); renderer.readRenderTargetPixels(rt, 0, 0, size.x, size.y, px);
        renderer.setRenderTarget(null); scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; renderer.outputColorSpace = cs;
        for (const [o, v] of keep) o.visible = v;
        let sum = 0, n = 0; for (let i = 0; i < px.length; i += 4) { sum += px[i]; n += px[i] > 0; } return {sum, n};
    };
    const layer = (objs, material, receive) => {
        if (!objs.length) return null;
        const f = pass(objs, add), c = pass(objs, cover);
        const fetch = (material && material.map ? 1 : 0) + (receive && renderer.shadowMap.enabled ? taps * shadowLights : 0);
        const perFragment = (material && (material.isMeshLambertMaterial || material.isMeshStandardMaterial) ? lights.length : 0) + fetch;
        return {fragments: f.sum, overdraw: +(f.sum / Math.max(1, f.n)).toFixed(2), pixels: c.n, lights: lights.length, fetches: fetch, perFragment, cost: f.sum * perFragment};
    };
    const tm = town && town.children.find(m => m.isInstancedMesh);
    const out = {town: town ? layer([town], tm.material, tm.receiveShadow) : null,
        road: layer(roads, roads[0] && roads[0].material, roads[0] && roads[0].receiveShadow), shadowType: renderer.shadowMap.type,
        shadowLights, taps, frame: size.x * size.y};
    rt.dispose(); add.dispose(); cover.dispose();
    if (out.town && out.road) out.townOverRoad = +(out.town.cost / Math.max(1, out.road.cost)).toFixed(2);
    return out;
}"""

DIFF = """async ([a, b]) => {
    const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; });
    const [x, y] = await Promise.all([load(a), load(b)]);
    const c = document.createElement('canvas'); c.width = x.width; c.height = x.height;
    const g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(x, 0, 0); const p = g.getImageData(0, 0, c.width, c.height).data;
    g.clearRect(0, 0, c.width, c.height); g.drawImage(y, 0, 0); const q = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0, max = 0; for (let i = 0; i < p.length; i += 4) {
        const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i+1] - q[i+1]), Math.abs(p[i+2] - q[i+2]));
        if (d > 8) n++; if (d > max) max = d; }
    return {changed: +(n / (p.length / 4)).toFixed(5), maxChannel: max};
}"""

MD7_POSES = [['spawn', 96, 24, 136, 24, 6, 12], ['coast-east', 1870, 0, 2270, 0, 45, 12]]


def town_page(browser, url, profile, main=False, fx=None, viewport=(640, 360), extra=''):
    q = QUERY + '&town=capeside' + extra + ('' if fx is None else '&townfx=%d' % fx)
    ctx, page, errors, cdp = open_page(browser, url, profile, main=main, query=q, viewport=viewport)
    page.evaluate(READY)
    return ctx, page, errors


def save(shots, name, png):
    if shots:
        Path(shots, name + '.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))


def tb1_md7(browser, url, profile, shots):
    """Head vs main at the town poses (TB1 on DESKTOP_HIGH) and the MD7 poses."""
    out = {}
    # DESKTOP_HIGH: the head's default town (TB1: unchanged look). Phones: the head with ?townfx=0,
    # main's town path, so the paired shots isolate the terrain and memory changes (MD7); the
    # default phone town (no receiveShadow) is an intended change, TB3 covers it.
    fx = None if profile.startswith('DESKTOP') else 0
    # T-034: the base has no sky of its own, so the pair is taken with sky=0 (exactly main's sky: sky_check.py K7).
    for side in ('main', 'head'):
        ctx, page, errors = town_page(browser, url, profile, main=side == 'main', fx=None if side == 'main' else fx, extra='&sky=0')
        poses = page.evaluate(TOWN_POSES)
        rows = [page.evaluate(SHOT, p) for p in poses[:2] + poses[3:4]]
        rows += [page.evaluate(SHOT, p) for p in MD7_POSES]
        out[side] = dict(rows=rows, errors=errors)
        ctx.close()
    ctx, page, _ = town_page(browser, url, profile)
    res = []
    for a, b in zip(out['main']['rows'], out['head']['rows']):
        d = page.evaluate(DIFF, [a['png'], b['png']])
        save(shots, '%s-%s-main' % (a['name'], profile), a['png'])
        save(shots, '%s-%s-head' % (b['name'], profile), b['png'])
        res.append(dict(pose=a['name'], calls=[a['calls'], b['calls']], triangles=[a['triangles'], b['triangles']], **d))
    ctx.close()
    for r in res:
        print(profile, 'shot', json.dumps(r), flush=True)
    errs = out['main']['errors'] + out['head']['errors']
    town = [r for r in res if r['pose'] in ('street', 'aerial', 'dusk')]
    md7 = [r for r in res if r['pose'] in ('spawn', 'coast-east', 'street')]
    ok7 = all(r['changed'] <= 0.01 and r['calls'][0] == r['calls'][1] for r in md7) and not errs
    print(profile, 'MD7', 'PASS' if ok7 else 'FAIL', json.dumps(md7), flush=True)
    ok = ok7
    if profile == 'DESKTOP_HIGH':
        ok1 = all(r['changed'] <= 0.01 and r['calls'][0] == r['calls'][1] and r['triangles'][0] == r['triangles'][1] for r in town) and not errs
        print(profile, 'TB1', 'PASS' if ok1 else 'FAIL', json.dumps(town), flush=True)
        ok &= ok1
    if errs:
        print('errors', errs[:3])
    return ok


FX = [0, 1, 2, 4, 8, 16, 31]


def tb3(browser, url, profile):
    ok, rows = True, []
    for fx in FX + [None]:
        ctx, page, errors = town_page(browser, url, profile, fx=fx)
        poses = page.evaluate(TOWN_POSES)
        info = page.evaluate("""() => { const t = __VH.world2.town, g = t.group, m = g.children.filter(o => o.isInstancedMesh);
            return {fx: t.fx, instanced: m.length, instances: m.reduce((s, o) => s + o.count, 0), receiveShadow: m.some(o => o.receiveShadow),
                basic: !!m[0].material.isMeshBasicMaterial, streets: g.children.find(o => o.name === 'W2 town streets').visible}; }""")
        shot = page.evaluate(SHOT, poses[4])
        cost = page.evaluate(COST, poses[4][1:])
        r = dict(townfx=fx, **info, calls=shot['calls'], triangles=shot['triangles'], townCost=cost['town'] and cost['town']['cost'],
                 errors=len(errors))
        rows.append(r)
        print(profile, 'TB3', json.dumps(r), flush=True)
        good = not errors and info['instanced'] > 0
        if fx is not None:
            good &= info['fx'] == fx and info['receiveShadow'] == (not fx & 1) and info['basic'] == bool(fx & 2) and info['streets'] == (not fx & 4)
        ok &= good
        ctx.close()
    print(profile, 'TB3', 'PASS' if ok else 'FAIL', flush=True)
    return ok


def tb_cost(browser, url, profile):
    ctx, page, errors = town_page(browser, url, profile)
    poses = page.evaluate(TOWN_POSES)
    rows = []
    for p in poses:
        c = page.evaluate(COST, p[1:])
        rows.append(dict(pose=p[0], **c))
        print(profile, 'TBcost', json.dumps(rows[-1]), flush=True)
    ctx.close()
    return not errors


def main():
    global BASE
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=BASE)
    ap.add_argument('--shots')
    ap.add_argument('--skip-town', action='store_true')
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    BASE = a.base
    if a.shots:
        Path(a.shots).mkdir(parents=True, exist_ok=True)
    profiles = a.profiles or ['PHONE_LOW', 'DESKTOP_HIGH']
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc', '--disable-dev-shm-usage'])
        passed = True
        for profile in profiles:
            passed &= md(browser, url, profile)
            if not a.skip_town:
                passed &= tb1_md7(browser, url, profile, a.shots)
                passed &= tb_cost(browser, url, profile)
        if not a.skip_town:
            passed &= tb3(browser, url, 'PHONE_MED')
            passed &= tb_cost(browser, url, 'PHONE_MED')
        browser.close()
    print('RESULT:', 'PASS' if passed else 'FAIL')
    sys.exit(int(not passed))


if __name__ == '__main__':
    main()
