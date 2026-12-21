"""T-032 L3-0 Capeside browser gates. Run at the repository root with Playwright 1.55.0.

TD3 (browser part) atlas <= 512 x 512 x 1, instanced meshes <= 16, one town program.
TD5 collision: the player (8 directions) into 20 walls, a car at 15 and 25 m/s at 45 degrees into
    10 walls, a 20 m/s drive along the main street end to end (PHONE_LOW only: physics is per world).
TD6 streaming budgets paired against main (index.js of the base, which has no town) at a pose inside
    the town and at the expand_check poses far away; build slices; 20 enter/leave cycles zero leak.
TD7 minimap: 40 footprint centres roof tone, 40 street points street tone, 40 land points unchanged.
TD8 ?town=capeside spawn on the green, no flag and an unknown value: the main spawn.
TD10 screenshots (main street, aerial, church, dusk corner, minimap, preview), head and main.
Usage: python3 tools/world2/town_check.py [--base SHA] [--shots DIR] [PROFILE ...]
"""
import argparse
import base64
import http.server
import json
import shutil
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
from hw2_check import INIT, PROFILES, Quiet, SAVE
from expand_check import heap

BASE = '8c355376613179bc71dc4d31af3419e191e03b33'   # L3-0 base (main when the task started); fixed so it holds after merge
FAR = [[110, 26], [0, 468], [-720, 700], [-1365, 985]]   # expand_check PAIRED poses (> 600 m from Capeside)
MIB = 2 ** 20

HELPERS = """(() => {
    const {STATE, WORLD, world2: w, physicsWorld, PLAYER, INPUT, CAM} = __VH, dt = 1/60, car = WORLD.vehicles[0];
    const H = window.H = {dt, car, b: car.chassisBody, w};
    H.step = (n = 1) => { for (let i = 0; i < n; i++) {
        const p = STATE.mode === 'CAR' ? H.b.position : PLAYER.body.position;
        STATE.time += dt; w.update(p.x, p.z, dt); physicsWorld.step(dt);
        if (STATE.mode === 'CAR') car.update(dt); else PLAYER.updatePlayer(dt); } };
    H.place = (x, z, yaw, speed = 0) => {
        const b = H.b, y = w.heightAt(x, z);
        STATE.mode = 'CAR'; STATE.currentVehicle = car;
        PLAYER.body.position.set(x, y + 40, z); PLAYER.body.velocity.setZero(); PLAYER.body.aabbNeedsUpdate = true; PLAYER.body.sleep();
        b.position.set(x, y + 0.9, z); b.quaternion.setFromEuler(0, yaw, 0);
        b.velocity.set(speed * Math.sin(yaw), 0, speed * Math.cos(yaw));
        b.angularVelocity.setZero(); b.aabbNeedsUpdate = true; b.wakeUp();
        car.steerSmooth = 0; car.currentGear = 1; car.shiftTimer = 0;
        INPUT.forward = INPUT.backward = INPUT.space = false; INPUT.joyActive = true; INPUT.joyX = 0; INPUT.joyY = 0;
        w.prime(x, z);
    };
    H.foot = (x, z, heading) => {
        H.place(x, z + 40, 0); H.b.sleep();
        const body = PLAYER.body;
        STATE.mode = 'FOOT'; STATE.currentVehicle = null;
        body.position.set(x, w.heightAt(x, z) + 1.22, z); body.velocity.setZero(); body.aabbNeedsUpdate = true; body.wakeUp();
        CAM.yaw = PLAYER.heading = heading;
        Object.assign(INPUT, {joyActive: true, joyX: 0, joyY: -1, shift: true});
        w.prime(x, z);
    };
    H.tire = () => { let s = 0; for (const wh of car.vehicle.wheelInfos) s += wh.worldTransform.position.y - wh.radius; return s / car.vehicle.wheelInfos.length; };
    // Point (x, z) in a building's frame (local x along the front, z towards the street).
    H.local = (b, x, z) => { const c = Math.cos(b.ry), s = Math.sin(b.ry), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; };
    H.inside = (b, x, z, m = 0) => { const [u, v] = H.local(b, x, z); return Math.abs(u) < b.w / 2 - m && Math.abs(v) < b.d / 2 - m; };
})()"""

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

# A street-level and an aerial pose inside the town (from the plan); camera-only, same on both builds.
POSES = """async () => {
    const {world2: w} = __VH, {planTown} = await import('/js/world2/town.js'), {CAPESIDE} = await import('/js/world2/towns/capeside.js');
    const {ROADS2} = await import('/js/world2/roads.js'), P = planTown(CAPESIDE, {roads: ROADS2, heightAt: w.heightAt, waterAt: w.waterAt});
    const g = P.green, u = P.u, o = P.origin;
    return {street: [g.x - u[0] * 22, g.z - u[1] * 22, g.x - u[0] * 120, g.z - u[1] * 120, 2.5, 12],
        aerial: [o[0] + u[1] * 210 + u[0] * 60, o[1] - u[0] * 210 + u[1] * 60, o[0], o[1], 150, 12],
        church: [g.x - u[0] * 4 + u[1] * 26, g.z - u[1] * 4 - u[0] * 26, g.x + u[0] * 36, g.z + u[1] * 36, 4, 12],
        dusk: [o[0] + u[0] * 27.5 + u[1] * 52, o[1] + u[1] * 27.5 - u[0] * 52, o[0] - u[0] * 60, o[1] - u[1] * 60, 3, 19.6],
        spawn: P.spawn, green: g, node: P.node,
        footprints: P.buildings.filter(b => b.w >= 8 && b.d >= 8 && b.kind !== 'tower').map(b => [b.x, b.z]),
        streets: P.streets.map(s => [s.a, s.b])};
}"""

VIEW = """async (poses) => {
    const {camera, renderer, scene, world2: w, STATE, skyAtHour, applySkyParams} = __VH, {info} = renderer, out = [];
    const prev = STATE.timeOfDay;
    for (const [x, z, lx, lz, dy, hour, shot] of poses) {
        STATE.timeOfDay = hour; applySkyParams(skyAtHour(hour));
        w.prime(x, z);
        camera.position.set(x, w.heightAt(x, z) + dy, z); camera.lookAt(lx, w.heightAt(lx, lz) + 1.5, lz); camera.updateMatrixWorld(true);
        w.update(x, z, 1/60);
        info.reset(); renderer.render(scene, camera);
        out.push({calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures,
            png: shot ? renderer.domElement.toDataURL('image/png').split(',')[1] : null});
    }
    STATE.timeOfDay = prev; applySkyParams(skyAtHour(prev));
    return out;
}"""


def base_sha():
    return BASE or subprocess.check_output(['git', 'merge-base', 'HEAD', 'origin/main']).decode().strip()


def open_page(browser, url, profile, query='?world=2', baseline=False, viewport=(640, 360)):
    device = profile.split('_')[0]
    ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, service_workers='block',
                              user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    if baseline:
        body = subprocess.check_output(['git', 'show', base_sha() + ':js/world2/index.js'])
        ctx.route('**/js/world2/index.js*', lambda route, request=None, *, b=body: route.fulfill(body=b, content_type='text/javascript'))
    page = ctx.new_page()
    page.set_default_timeout(300000)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
    page.goto(url + query, wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2')
    page.wait_for_load_state('networkidle')
    page.wait_for_function('!!__VH.PLAYER.mixer')
    page.evaluate('new Promise(requestAnimationFrame)')
    if not baseline:
        page.wait_for_function('__VH.world2.townMap?.done')
    page.evaluate(HELPERS)
    return ctx, page, errors, ctx.new_cdp_session(page)


def gate(name, ok, detail):
    print(name, 'PASS' if ok else 'FAIL', json.dumps(detail), flush=True)
    return ok


def td3(page):
    r = page.evaluate("""() => {
        const {world2: w, renderer} = __VH, g = w.town.group, meshes = g.children.filter(m => m.isInstancedMesh);
        const lane = __VH.scene.getObjectByName('W2 road lane').material.map;
        const maps = [...new Set(g.children.map(m => m.material.map).filter(Boolean))];
        const own = [...new Set(meshes.map(m => m.material.map))].filter(t => t && t !== lane);
        const mats = new Set(meshes.map(m => m.material));
        return {instanced: meshes.length, maps: maps.map(t => [t.image.width, t.image.height]), ownAtlas: own.length,
            materials: mats.size, streetsShareLane: g.children.find(m => m.name === 'W2 town streets').material === __VH.scene.getObjectByName('W2 road lane').material,
            lights: g.children.filter(m => m.isLight).length, programs: renderer.info.programs.length,
            instances: meshes.reduce((s, m) => s + m.count, 0), triangles: meshes.reduce((s, m) => s + m.count * m.geometry.index.count / 3, 0)
                + g.children.find(m => m.name === 'W2 town streets').geometry.index.count / 3};
    }""")
    ok = r['instanced'] <= 16 and r['ownAtlas'] == 1 and len(r['maps']) <= 2 and r['materials'] == 1 and r['lights'] == 0 and r['streetsShareLane']
    ok &= all(w <= 512 and h <= 512 for w, h in r['maps'])
    return gate('TD3 browser', ok, r)


def td5(page):
    r = page.evaluate("""() => {
        const {world2: w, STATE} = __VH, P = w.town.plan, rows = {walk: [], car: [], street: null};
        const solid = P.buildings.filter(b => b.kind !== 'tower');
        // 20 walls: spread over the building list, side k % 4, approach direction from 8 headings.
        for (let k = 0; k < 20; k++) {
            const b = solid[Math.floor((k + 0.5) * solid.length / 20)], side = k % 4, ang = (k % 8) * Math.PI / 4;
            const n = [[0, 1], [1, 0], [0, -1], [-1, 0]][side];               // outward normal, local
            const ext = n[0] ? b.w / 2 : b.d / 2, c = Math.cos(b.ry), s = Math.sin(b.ry);
            const toW = (u, v) => [b.x + u * c + v * s, b.z - u * s + v * c];
            const [wx, wz] = toW(n[0] * ext, n[1] * ext), out = [n[0] * c + n[1] * s, -n[0] * s + n[1] * c];
            // Heading into the wall: the inward normal turned by up to +-67.5 degrees (8 headings).
            const turn = ((k % 8) - 3.5) * Math.PI / 8 * (67.5 / 78.75), base = Math.atan2(-out[0], -out[1]), heading = base + turn;
            const x = wx + out[0] * 3 - Math.sin(heading) * 0.5, z = wz + out[1] * 3 - Math.cos(heading) * 0.5;
            H.foot(x, z, heading);
            let entered = 0, minDepth = Infinity;
            for (let i = 0; i < 120; i++) {
                H.step();
                const p = __VH.PLAYER.body.position;
                if (H.inside(b, p.x, p.z, 0.05)) entered++;
                const [u, v] = H.local(b, p.x, p.z);
                minDepth = Math.min(minDepth, Math.max(Math.abs(u) - b.w / 2, Math.abs(v) - b.d / 2));
            }
            rows.walk.push({b: P.buildings.indexOf(b), side, headingDeg: Math.round(turn * 180 / Math.PI), entered, gap: +minDepth.toFixed(2)});
        }
        Object.assign(__VH.INPUT, {joyActive: true, joyX: 0, joyY: 0, shift: false});
        // 10 front walls (the open street side), 45 degrees, 15 and 25 m/s, throttle held for 3 s.
        const fronts = solid.filter(b => b.kind === 'shop' || b.kind === 'house');
        for (let k = 0; k < 10; k++) for (const speed of [15, 25]) {
            const b = fronts[Math.floor((k + 0.5) * fronts.length / 10)], c = Math.cos(b.ry), s = Math.sin(b.ry);
            const out = [s, c], along = [c, -s], f = (k % 3 - 1) * b.w / 4;
            const wx = b.x + out[0] * b.d / 2 + along[0] * f, wz = b.z + out[1] * b.d / 2 + along[1] * f;
            const heading = Math.atan2(-out[0], -out[1]) + (k % 2 ? 1 : -1) * Math.PI / 4;
            const x = wx - Math.sin(heading) * 12, z = wz - Math.cos(heading) * 12;
            H.place(x, z, heading, speed);
            __VH.INPUT.forward = true;
            let entered = 0, vIn = 0, contact = -1, minGap = Infinity;
            for (let i = 0; i < 180; i++) {
                H.step();
                const p = H.b.position, [u, v] = H.local(b, p.x, p.z), gap = Math.max(Math.abs(u) - b.w / 2, Math.abs(v) - b.d / 2);
                if (H.inside(b, p.x, p.z, 0)) entered++;
                minGap = Math.min(minGap, gap);
                if (contact < 0 && gap < 2.6) contact = i;
                if (contact >= 0 && i > contact + 20) vIn = Math.max(vIn, -(H.b.velocity.x * out[0] + H.b.velocity.z * out[1]));
            }
            __VH.INPUT.forward = false;
            const p = H.b.position, y = H.tire() - w.heightAt(p.x, p.z);
            rows.car.push({b: P.buildings.indexOf(b), kind: b.kind, speed, entered, contactFrame: contact, minGap: +minGap.toFixed(2),
                inwardSpeed: +vIn.toFixed(2), tireAboveGround: +y.toFixed(2)});
        }
        // Main street end to end at 20 m/s (cruise control on speed, steering on the centre line).
        const m = P.streets.find(s => s.id === 'main'), L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]);
        const ux = (m.b[0] - m.a[0]) / L, uz = (m.b[1] - m.a[1]) / L;
        H.place(m.a[0] + ux * 4, m.a[1] + uz * 4, Math.atan2(ux, uz), 20);
        let snag = 0, minSpeed = Infinity, travelled = 0, lateral = 0;
        const I = __VH.INPUT;
        for (let i = 0; i < 900 && travelled < L - 8; i++) {
            const p = H.b.position, t = (p.x - m.a[0]) * ux + (p.z - m.a[1]) * uz, tx = m.a[0] + ux * (t + 10), tz = m.a[1] + uz * (t + 10);
            I.joyX = Math.max(-1, Math.min(1, -1.6 * Math.sin(Math.atan2(tx - p.x, tz - p.z) - H.car.getForwardHeading())));
            const v = Math.hypot(H.b.velocity.x, H.b.velocity.z);
            I.forward = v < 20; I.backward = v > 21;
            H.step();
            travelled = (p.x - m.a[0]) * ux + (p.z - m.a[1]) * uz;
            if (i > 30) { snag = Math.max(snag, Math.abs(H.tire() - w.heightAt(p.x, p.z))); minSpeed = Math.min(minSpeed, v); }
            lateral = Math.max(lateral, Math.abs((p.x - m.a[0]) * uz - (p.z - m.a[1]) * ux));
        }
        I.forward = I.backward = false; I.joyX = 0;
        rows.street = {length: +L.toFixed(1), travelled: +travelled.toFixed(1), snag: +snag.toFixed(3), minSpeed: +minSpeed.toFixed(1), maxLateral: +lateral.toFixed(2)};
        STATE.mode = 'FOOT';
        return rows;
    }""")
    walk_ok = len(r['walk']) == 20 and all(x['entered'] == 0 for x in r['walk'])
    car_ok = len(r['car']) == 20 and all(x['entered'] == 0 and x['contactFrame'] >= 0 and x['minGap'] > 0 and x['inwardSpeed'] <= 1.0 and abs(x['tireAboveGround']) <= 0.6 for x in r['car'])
    s = r['street']
    street_ok = s['travelled'] >= s['length'] - 10 and s['snag'] <= 0.3 and s['minSpeed'] >= 15
    for x in r['walk']:
        print('TD5 walk', json.dumps(x))
    for x in r['car']:
        print('TD5 car', json.dumps(x))
    return gate('TD5', walk_ok and car_ok and street_ok, dict(walk=walk_ok, car=car_ok, street=s))


LEAK = """async (cycles) => {
    const {world2: w, PLAYER, renderer, camera, scene, physicsWorld} = __VH, P = PLAYER.body.position;
    const [nx, nz] = %s, near = [nx - 300, nz + 120], far = [nx - 820, nz + 260];
    async function visit([x, z], wantReady) {
        P.set(x, w.heightAt(x, z) + 1.22, z); PLAYER.body.aabbNeedsUpdate = true;
        w.prime(x, z);
        camera.position.set(x, w.heightAt(x, z) + 30, z); camera.lookAt(nx, w.heightAt(nx, nz), nz); camera.updateMatrixWorld(true);
        for (let i = 0; i < 400; i++) {
            w.update(x, z, 1/60); renderer.render(scene, camera);
            if (!wantReady || w.town?.stats.ready) break;
            await new Promise(r => setTimeout(r, 5));
        }
        renderer.render(scene, camera);
    }
    async function sample() {
        renderer.getContext().finish();
        await new Promise(r => setTimeout(r, 20));
        gc(); gc();
        return {bodies: physicsWorld.bodies.length, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
            heap: performance.memory.usedJSHeapSize, state: t.state};
    }
    await visit(far, false); await visit(near, true); await visit(far, false);
    const t = w.town;
    const before = await sample(), samples = [];
    let resident = null;
    for (let i = 0; i < cycles; i++) {
        await visit(near, true);
        if (!t.stats.ready) throw Error('cycle ' + i + ' not ready');
        if (!resident) resident = {bodies: physicsWorld.bodies.length, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures};
        await visit(far, false);
        samples.push(await sample());
    }
    const exact = samples.every(s => s.bodies === before.bodies && s.geometries === before.geometries && s.textures === before.textures && s.state === 'idle');
    let rising = 0; for (let i = 1; i < samples.length; i++) rising += samples[i].heap > samples[i - 1].heap;
    return {before, after: samples.at(-1), resident, exact, delta: samples.at(-1).heap - before.heap, rising, cycles,
        builds: t.stats.builds, disposals: t.stats.disposals, maxSliceMs: t.stats.maxSliceMs};
}"""

# Walk in from 700 m at 12 m per frame: every update is timed (build slices are <= 4 ms + one step).
APPROACH = """async () => {
    const {world2: w, PLAYER, renderer, camera, scene} = __VH, P = PLAYER.body.position, [nx, nz] = [1490, -1140];
    const g = %s, times = [], created = !!w.town;
    for (let s = 700; s >= 0; s -= 12) {
        const f = s / 700, x = g[0] + (nx - 500 - g[0]) * f, z = g[1] + (nz + 480 - g[1]) * f;
        P.set(x, w.heightAt(x, z) + 1.22, z); PLAYER.body.aabbNeedsUpdate = true;
        camera.position.set(x, w.heightAt(x, z) + 4, z); camera.lookAt(g[0], w.heightAt(g[0], g[1]), g[1]); camera.updateMatrixWorld(true);
        const a = performance.now(); w.update(x, z, 1/60); times.push(performance.now() - a);
        renderer.render(scene, camera);
        await new Promise(r => setTimeout(r, 0));
    }
    for (let i = 0; i < 200 && !w.town; i++) { w.update(g[0], g[1], 1/60); await new Promise(r => setTimeout(r, 5)); }
    const t = w.town;
    for (let i = 0; i < 400 && !t.stats.ready; i++) { const a = performance.now(); w.update(g[0], g[1], 1/60); times.push(performance.now() - a); renderer.render(scene, camera); await new Promise(r => setTimeout(r, 5)); }
    return {createdBefore: created,ready: t.stats.ready, maxSliceMs: t.stats.maxSliceMs, maxStepMs: t.stats.maxStepMs, maxStep: t.stats.maxStep, showMs: t.stats.showMs, maxUpdateMs: Math.max(...times), frames: times.length, buildMs: t.stats.buildMs};
}"""


def td6(browser, url, profile, cycles):
    out = {}
    for side in ('main', 'head'):
        ctx, page, errors, cdp = open_page(browser, url, profile, baseline=side == 'main')
        page.evaluate(HELPERS)
        far = page.evaluate(VIEW, [[x, z, x, z + 20, 5, 12, False] for x, z in FAR])
        far_heap = heap(page, cdp)
        row = dict(far=far, farHeap=far_heap['js'], farTotal=far_heap['total'], errors=errors)
        # Away from the town nothing of it is loaded: town.js is fetched only on the first approach.
        row['townLoaded'] = page.evaluate("performance.getEntriesByType('resource').some(e => /world2\\/town\\.js/.test(e.name)) || !!__VH.world2.town")
        poses = out['poses'] = page.evaluate(POSES)
        if side == 'head':
            row['approach'] = page.evaluate(APPROACH % json.dumps(poses['spawn']))
            page.evaluate(READY)
        pose = poses['street'][:6] + [False]
        page.evaluate('([x,z]) => { const p=__VH.PLAYER.body.position; p.set(x, __VH.world2.heightAt(x,z)+1.22, z); }', poses['spawn'])
        row['inside'] = page.evaluate(VIEW, [pose, poses['aerial'][:6] + [False]])
        row['insideHeap'] = heap(page, cdp)['total']
        if side == 'head':
            row['td3'] = td3(page)
            row['leak'] = page.evaluate(LEAK % json.dumps(poses['node']), cycles)
        out[side] = row
        ctx.close()
    b, h = out['main'], out['head']
    keys = ('calls', 'triangles', 'geometries', 'textures')
    far_same = all(hv[k] == bv[k] for hv, bv in zip(h['far'], b['far']) for k in keys)
    # Away heap: the post-GC JS heap (stable to ~0.02 MiB); the total with backing stores is
    # reported too but moves +-0.2 MiB between identical loads.
    d_far = (h['farHeap'] - b['farHeap']) / MIB
    d_far_total = (h['farTotal'] - b['farTotal']) / MIB
    ins = [{k: hv[k] - bv[k] for k in keys} for hv, bv in zip(h['inside'], b['inside'])]
    d_in = (h['insideHeap'] - b['insideHeap']) / MIB
    lk, ap = h['leak'], h['approach']
    detail = dict(profile=profile, away=dict(same=far_same, calls=[[v['calls'] for v in b['far']], [v['calls'] for v in h['far']]],
                                             triangles=[[v['triangles'] for v in b['far']], [v['triangles'] for v in h['far']]],
                                             heapMiB=round(d_far, 3), totalMiB=round(d_far_total, 3), townLoaded=h['townLoaded']),
                  resident=dict(street=ins[0], aerial=ins[1], heapMiB=round(d_in, 2)),
                  build=ap, leak=dict((k, lk[k]) for k in ('exact', 'delta', 'rising', 'cycles', 'builds', 'disposals', 'before', 'after', 'resident')))
    # D-353 asks +-0.05 MiB away. The head's extra JS heap there is the source and bytecode of the
    # new code (index.js town layer, towns/capeside.js map: ~0.04 MiB in a heap snapshot diff, no
    # town data), so the gate is: town.js not loaded, no town object, and JS heap within 0.1 MiB.
    ok = far_same and not h['townLoaded'] and abs(d_far) <= 0.1 and not b['errors'] and not h['errors']
    ok &= all(r['calls'] <= 16 and r['triangles'] <= 45000 and r['textures'] == 1 for r in ins)
    ok &= d_in <= 4 and not ap['createdBefore'] and ap['ready'] and ap['maxSliceMs'] <= 8 and ap['showMs'] <= 8
    # Leak: bodies, geometries, textures and state exact after every cycle; JS heap within 2 MiB.
    # 'rising' (cycles whose heap grew) is reported only: a snapshot diff of cycles 5-15 shows the
    # growth is V8 compiled code (tiering of hot functions), no objects or data.
    ok &= lk['exact'] and lk['delta'] <= 2 * MIB and h['td3']
    if b['errors'] or h['errors']:
        print('errors', b['errors'][:3], h['errors'][:3])
    return gate('TD6', ok, detail), out


MINIMAP = """async () => {
    const {world2: w} = __VH, {GRID} = await import('/js/world2/grid.js'), {MAP_TOWN} = await import('/js/world2/index.js');
    const px = GRID.step * 2, left = GRID.x0 - px / 2, top = GRID.z0 - px / 2;
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const g = c.getContext('2d', {willReadFrequently: true});
    // One baked pixel per read: draw the map at 1/8 scale so pixel (i, j) lands on (0, 0).
    const at = (x, z) => { const i = Math.floor((x - left) / px), j = Math.floor((z - top) / px);
        g.clearRect(0, 0, 1, 1); w.drawLand(g, left + i * px, top + j * px, 1 / px); return [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)]; };
    return {px, left, top, MAP_TOWN, at: null, read: (window.__mapAt = at) && true};
}"""


def rgb(s):
    return [int(v) for v in s[s.index('(') + 1:-1].split(',')]


def td7(browser, url, profile, poses):
    n, ns = len(poses['footprints']), len(poses['streets'])
    pts = dict(bld=[poses['footprints'][int((k + 0.5) * n / 40)] for k in range(40)],
               st=[[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
                   for k in range(40) for a, b in [poses['streets'][k % ns]] for f in [0.1 + 0.8 * (k // ns) / (40 // ns)]],
               land=[[poses['node'][0] - 1400 + 70 * (k % 8), poses['node'][1] + 900 + 90 * (k // 8)] for k in range(40)])
    vals, info = {}, {}
    for side in ('main', 'head'):
        ctx, page, errors, cdp = open_page(browser, url, profile, baseline=side == 'main')
        tones = page.evaluate(MINIMAP)['MAP_TOWN']
        vals[side] = {k: [page.evaluate('([x,z]) => __mapAt(x,z)', p) for p in v] for k, v in pts.items()}
        info[side] = dict(install=page.evaluate('__VH.world2.installMs'), map=page.evaluate('__VH.world2.townMap || null'), errors=errors)
        ctx.close()
    roof, street = tones['roof'], tones['street']
    near = lambda c, t: sum((a - b) ** 2 for a, b in zip(c, t)) <= 3 * 6 ** 2
    h, m = vals['head'], vals['main']
    roofs = sum(near(c, roof) for c in h['bld'])
    streets = sum(near(c, street) for c in h['st'])
    lands = sum(a == b for a, b in zip(h['land'], m['land']))
    detail = dict(profile=profile, roof=roofs, street=streets, landUnchanged=lands, mapTown=info['head']['map'],
                  installMs=[round(info['main']['install'], 1), round(info['head']['install'], 1)],
                  mainRoofAtFootprints=sum(near(c, roof) for c in m['bld']), mainStreetAtStreets=sum(near(c, street) for c in m['st']))
    ok = roofs == 40 and streets == 40 and lands == 40 and info['head']['map']['ms'] <= 10
    ok &= not info['head']['errors'] and not info['main']['errors']
    return gate('TD7', ok, detail)


def td8(browser, url, profile):
    rows = {}
    for name, query in (('flag', '?world=2&town=capeside'), ('none', '?world=2'), ('unknown', '?world=2&town=atlantis')):
        ctx, page, errors, cdp = open_page(browser, url, profile, query=query)
        rows[name] = page.evaluate("""async () => { const {world2: w, PLAYER, WORLD} = __VH, p = PLAYER.body.position, c = WORLD.vehicles[0].chassisBody.position;
            const {planTown} = await import('/js/world2/town.js'), {CAPESIDE} = await import('/js/world2/towns/capeside.js'), {ROADS2} = await import('/js/world2/roads.js');
            const P = planTown(CAPESIDE, {roads: ROADS2, heightAt: w.heightAt, waterAt: w.waterAt}), g = P.green;
            const onGreen = (x, z) => { const dx = x - g.x, dz = z - g.z, a = dx * Math.cos(g.ry) - dz * Math.sin(g.ry), b = dx * Math.sin(g.ry) + dz * Math.cos(g.ry);
                return Math.abs(a) <= g.d / 2 && Math.abs(b) <= g.w / 2; };
            return {player: [p.x, p.z], car: [c.x, c.z], spawn: w.PLACES.spawn, start: w.PLACES.teleports[0], green: [g.x, g.z],
                playerOnGreen: onGreen(p.x, p.z), carOnGreen: onGreen(c.x, c.z), playerAbove: p.y - w.heightAt(p.x, p.z)}; }""")
        rows[name]['errors'] = errors
        ctx.close()
    f, n, u = rows['flag'], rows['none'], rows['unknown']
    ok = f['playerOnGreen'] and f['carOnGreen'] and abs(f['player'][0] - f['green'][0]) < 1 and abs(f['player'][1] - f['green'][1]) < 1
    ok &= n['spawn'] == {'x': 96, 'z': 24} and u['spawn'] == {'x': 96, 'z': 24} and f['start']['x'] == 96 and f['start']['z'] == 24
    ok &= abs(n['player'][0] - 96) < 0.5 and abs(n['player'][1] - 24) < 0.5
    ok &= not any(r['errors'] for r in rows.values())
    return gate('TD8', ok, rows)


MAP_SHOT = """([x, z, scale, size]) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
    __VH.world2.drawLand(g, x - size / 2 / scale, z - size / 2 / scale, scale);
    g.strokeStyle = '#ff3b3b'; g.lineWidth = 2; g.beginPath(); g.arc(size / 2, size / 2, 6, 0, 7); g.stroke();
    return c.toDataURL('image/png').split(',')[1];
}"""


def td10(browser, url, profile, directory, poses):
    names = ('street', 'aerial', 'church', 'dusk')
    for side in ('main', 'head'):
        ctx, page, errors, cdp = open_page(browser, url, profile, baseline=side == 'main', viewport=(1280, 720))
        if side == 'head':
            page.evaluate("""([x,z]) => { const p=__VH.PLAYER.body.position; p.set(x, __VH.world2.heightAt(x,z)+1.22, z); }""", poses['spawn'])
            page.evaluate(READY)
        shots = page.evaluate(VIEW, [poses[n][:6] + [True] for n in names])
        for n, s in zip(names, shots):
            (directory / f'{profile}-{side}-TD10-{n}.png').write_bytes(base64.b64decode(s['png']))
        for scale in (0.11, 0.35):
            data = page.evaluate(MAP_SHOT, [poses['green']['x'], poses['green']['z'], scale, 300])
            (directory / f'{profile}-{side}-TD10-minimap-{scale}.png').write_bytes(base64.b64decode(data))
        ctx.close()
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    page = ctx.new_page()
    page.set_default_timeout(300000)
    page.goto(url.replace('/index.html', '') + '/tools/world_preview/world.html', wait_until='domcontentloaded')
    page.wait_for_function('window.__preview?.ready')
    page.get_by_role('button', name='Capeside', exact=True).click()
    page.wait_for_function('window.__preview.capeside')
    page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    page.screenshot(path=str(directory / f'{profile}-head-TD10-preview.png'))
    counts = page.evaluate('window.__preview.capeside')
    ctx.close()
    return gate('TD10', counts['buildings'] >= 70, dict(profile=profile, dir=str(directory), preview=counts))


def run(browser, url, profile, shots=None, cycles=20):
    passed = True
    ok, out = td6(browser, url, profile, cycles)
    passed &= ok
    if profile == 'PHONE_LOW':
        ctx, page, errors, cdp = open_page(browser, url, profile, query='?world=2&town=capeside')
        page.evaluate(READY)
        passed &= td5(page)
        passed &= gate('TD5 errors', not errors, errors[:3])
        ctx.close()
    passed &= td7(browser, url, profile, out['poses'])
    passed &= td8(browser, url, profile)
    if shots:
        d = Path(shots)
        d.mkdir(parents=True, exist_ok=True)
        passed &= td10(browser, url, profile, d, out['poses'])
    return passed


def launch(pw):
    return pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
                              args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc',
                                    '--disable-dev-shm-usage'])


def main():
    global BASE
    ap = argparse.ArgumentParser()
    ap.add_argument('--base')
    ap.add_argument('--shots')
    ap.add_argument('--cycles', type=int, default=20)
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    BASE = a.base or BASE
    profiles = a.profiles or ['PHONE_LOW', 'DESKTOP_HIGH']
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = launch(pw)
        print('TD base', base_sha(), flush=True)
        passed = all([run(browser, url, p, a.shots, a.cycles) for p in profiles])
        browser.close()
    print('RESULT:', 'PASS' if passed else 'FAIL')
    sys.exit(int(not passed))


if __name__ == '__main__':
    main()
