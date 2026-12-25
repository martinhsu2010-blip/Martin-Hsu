"""T-032 L3-0 Capeside browser gates. Run at the repository root with Playwright 1.55.0.

TD3 (browser part) atlas <= 512 x 512 x 1, instanced meshes <= 16, one town program.
TD5 collision: the player (8 directions) into 20 walls, a car at 15 and 25 m/s at 45 degrees into
    10 walls, a 20 m/s drive along the main street end to end (PHONE_LOW only: physics is per world).
TD6 streaming budgets paired against main (index.js of the base, which has no town) at a pose inside
    the town and at the expand_check poses far away; build slices; 20 enter/leave cycles zero leak.
TD7 minimap: 40 footprint centres roof tone, 40 street points street tone, 40 land points unchanged.
TD8 ?town=capeside spawn on the green, no flag and an unknown value: the main spawn.
TD10 screenshots (main street, aerial, church, dusk corner, minimap, preview), head and main.
T-032 L3-2 (new towns NEW: Northgate, Knoll):
TP1 the loader keeps <= 2 towns resident at every crowded spot (> 2 hubs within 650 m).
TP2 first approach from 700 m, walking and driving (PHONE_LOW): build step <= TOWN.sliceMs, slice
    <= 8 ms, collisions (TD5), JS heap back within 0.25 MiB after leaving; registry cost vs the PR base.
TP3 town_black_check BK2/BK3 on Northgate (PHONE_MED).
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

# L3-1: towns are addressed by id (w.townOf); w.town is the resident town nearest the player.
READY = """async (id = 'capeside') => {
    const {world2: w, PLAYER, renderer, scene, camera} = __VH, T = () => w.townOf(id), ready = () => T() && T().stats.ready;
    for (let i = 0; i < 2000 && !ready(); i++) {
        const p = PLAYER.body.position;
        w.update(p.x, p.z, 1/60);
        if (!T()) await new Promise(r => setTimeout(r, 5));
        if (T() && T().state === 'ready' && !ready()) { renderer.render(scene, camera); await new Promise(r => setTimeout(r, 5)); }
    }
    if (!ready()) throw Error('town ' + id + ' not ready: ' + (T() && T().state));
    return T().stats;
}"""

# A street-level and an aerial pose inside the town (from the plan); camera-only, same on both builds.
POSES = """async (id = 'capeside') => {
    const {world2: w} = __VH, {planTown} = await import('/js/world2/town.js'), m = await import('/js/world2/towns/' + id + '.js');
    const {ROADS2} = await import('/js/world2/roads.js'), P = planTown(m.TOWN || m.CAPESIDE, {roads: ROADS2, heightAt: w.heightAt, waterAt: w.waterAt});
    const g = P.green, u = P.u, o = P.origin;
    return {street: [g.x - u[0] * 22, g.z - u[1] * 22, g.x - u[0] * 120, g.z - u[1] * 120, 2.5, 12],
        aerial: [o[0] + u[1] * 210 + u[0] * 60, o[1] - u[0] * 210 + u[1] * 60, o[0], o[1], 150, 12],
        church: [g.x - u[0] * 4 + u[1] * 26, g.z - u[1] * 4 - u[0] * 26, g.x + u[0] * 36, g.z + u[1] * 36, 4, 12],
        dusk: [o[0] + u[0] * 27.5 + u[1] * 52, o[1] + u[1] * 27.5 - u[0] * 52, o[0] - u[0] * 60, o[1] - u[1] * 60, 3, 19.6],
        spawn: P.spawn, green: g, node: P.node, hub: P.origin, kinds: P.buildings.map(b => [b.kind, b.x, b.z, b.ry, b.w, b.d, b.baseY]),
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


def open_page(browser, url, profile, query='?world=2', baseline=False, viewport=(640, 360), serve=None):
    # serve: {path: SHA}, files taken from that commit (L3-2 TP2: the PR base's registry), or {path: bytes}.
    device = profile.split('_')[0]
    ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, service_workers='block',
                              user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    if baseline:
        body = subprocess.check_output(['git', 'show', base_sha() + ':js/world2/index.js'])
        ctx.route('**/js/world2/index.js*', lambda route, request=None, *, b=body: route.fulfill(body=b, content_type='text/javascript'))
    for path, sha in (serve or {}).items():
        body = sha if isinstance(sha, bytes) else subprocess.check_output(['git', 'show', sha + ':' + path])
        ctx.route('**/' + path + '*', lambda route, request=None, *, b=body: route.fulfill(body=b, content_type='text/javascript'))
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
    # The car model arrives on its own time; a paired heap or resource count taken across it is noise.
    if 'index.html' not in (serve or {}):
        page.wait_for_function('!!__VH.STATE.ferrariLOD')
    page.evaluate('new Promise(requestAnimationFrame)')
    if not baseline:
        page.wait_for_function('__VH.world2.townMap?.done')
    page.evaluate(HELPERS)
    return ctx, page, errors, ctx.new_cdp_session(page)


def gate(name, ok, detail):
    print(name, 'PASS' if ok else 'FAIL', json.dumps(detail), flush=True)
    return ok


def td3(page, id='capeside'):
    r = page.evaluate("""(id) => {
        const {world2: w, renderer} = __VH, g = w.townOf(id).group, meshes = g.children.filter(m => m.isInstancedMesh);
        const lane = __VH.scene.getObjectByName('W2 road lane').material.map;
        // The vertex-lit town material (phone default since D-360) is a ShaderMaterial: its atlas is the `map` uniform.
        const mapOf = m => m.material.map || m.material.uniforms?.map?.value;
        const maps = [...new Set(g.children.map(mapOf).filter(Boolean))];
        const own = [...new Set(meshes.map(mapOf))].filter(t => t && t !== lane);
        const mats = new Set(meshes.map(m => m.material));
        return {instanced: meshes.length, maps: maps.map(t => [t.image.width, t.image.height]), ownAtlas: own.length,
            materials: mats.size, streetsShareLane: g.children.find(m => m.name === 'W2 town streets').material === __VH.scene.getObjectByName('W2 road lane').material,
            lights: g.children.filter(m => m.isLight).length, programs: renderer.info.programs.length,
            instances: meshes.reduce((s, m) => s + m.count, 0), triangles: meshes.reduce((s, m) => s + m.count * m.geometry.index.count / 3, 0)
                + g.children.find(m => m.name === 'W2 town streets').geometry.index.count / 3};
    }""", id)
    ok = r['instanced'] <= 16 and r['ownAtlas'] == 1 and len(r['maps']) <= 2 and r['materials'] == 1 and r['lights'] == 0 and r['streetsShareLane']
    ok &= all(w <= 512 and h <= 512 for w, h in r['maps'])
    return gate('TD3 browser ' + id, ok, r)


def td5(page, id='capeside'):
    r = page.evaluate("""(id) => {
        const {world2: w, STATE} = __VH, P = w.townOf(id).plan, rows = {walk: [], car: [], street: null};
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
        const fronts = solid.filter(b => b.kind === 'shop' || b.kind === 'house' || b.kind === 'barn' || b.kind === 'hangar');
        for (let k = 0; k < 10; k++) for (const speed of [15, 25]) {
            const b = fronts[Math.floor((k + 0.5) * fronts.length / 10)], c = Math.cos(b.ry), s = Math.sin(b.ry);
            const out = [s, c], along = [c, -s], f = (k % 3 - 1) * b.w / 4;
            const wx = b.x + out[0] * b.d / 2 + along[0] * f, wz = b.z + out[1] * b.d / 2 + along[1] * f;
            const heading = Math.atan2(-out[0], -out[1]) + (k % 2 ? 1 : -1) * Math.PI / 4;
            const x = wx - Math.sin(heading) * 12, z = wz - Math.cos(heading) * 12;
            H.place(x, z, heading, speed);
            __VH.INPUT.forward = true;
            let entered = 0, vIn = 0, vAny = 0, contact = -1, minGap = Infinity;
            for (let i = 0; i < 180; i++) {
                H.step();
                const p = H.b.position, [u, v] = H.local(b, p.x, p.z), gap = Math.max(Math.abs(u) - b.w / 2, Math.abs(v) - b.d / 2);
                if (H.inside(b, p.x, p.z, 0)) entered++;
                minGap = Math.min(minGap, gap);
                if (contact < 0 && gap < 2.6) contact = i;
                if (contact >= 0 && i > contact + 20) {
                    // Speed into the wall counts while the wall is ahead of the car's nose (2.3 m along its
                    // velocity): a car deflected along the wall past its end drives on into the open.
                    const {x: vx, z: vz} = H.b.velocity, sp = Math.hypot(vx, vz) || 1, into = -(vx * out[0] + vz * out[1]);
                    vAny = Math.max(vAny, into);
                    if (Math.abs(H.local(b, p.x + vx / sp * 2.3, p.z + vz / sp * 2.3)[0]) <= b.w / 2) vIn = Math.max(vIn, into);
                }
            }
            __VH.INPUT.forward = false;
            const p = H.b.position, y = H.tire() - w.heightAt(p.x, p.z);
            rows.car.push({b: P.buildings.indexOf(b), kind: b.kind, speed, entered, contactFrame: contact, minGap: +minGap.toFixed(2),
                inwardSpeed: +vIn.toFixed(2), inwardPastEnd: +vAny.toFixed(2), tireAboveGround: +y.toFixed(2)});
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
    }""", id)
    walk_ok = len(r['walk']) == 20 and all(x['entered'] == 0 for x in r['walk'])
    car_ok = len(r['car']) == 20 and all(x['entered'] == 0 and x['contactFrame'] >= 0 and x['minGap'] > 0 and x['inwardSpeed'] <= 1.0 and abs(x['tireAboveGround']) <= 0.6 for x in r['car'])
    s = r['street']
    street_ok = s['travelled'] >= s['length'] - 10 and s['snag'] <= 0.3 and s['minSpeed'] >= 15
    for x in r['walk']:
        print('TD5 walk', id, json.dumps(x))
    for x in r['car']:
        print('TD5 car', id, json.dumps(x))
    return gate('TD5 ' + id, walk_ok and car_ok and street_ok, dict(walk=walk_ok, car=car_ok, street=s))


# L3-1: towns stream around their hubs (js/world2/towns/maps.js). LEAK visits `near` until every
# town in ids is built and shown, then `far` (>= 700 m from every hub: no instance changes there),
# cycles times; bodies, geometries and textures must return exactly, the JS heap within 2 MiB.
LEAK = """async ([ids, near, far, cycles]) => {
    const {world2: w, PLAYER, renderer, camera, scene, physicsWorld} = __VH, P = PLAYER.body.position;
    const T = id => w.townOf(id), allReady = () => ids.every(id => T(id)?.stats.ready);
    async function visit([x, z], wantReady) {
        P.set(x, w.heightAt(x, z) + 1.22, z); PLAYER.body.aabbNeedsUpdate = true;
        w.prime(x, z);
        camera.position.set(x, w.heightAt(x, z) + 30, z); camera.lookAt(near[0], w.heightAt(near[0], near[1]), near[1]); camera.updateMatrixWorld(true);
        for (let i = 0; i < 800; i++) {
            w.update(x, z, 1/60); renderer.render(scene, camera);
            if (!wantReady || allReady()) break;
            await new Promise(r => setTimeout(r, 5));
        }
        renderer.render(scene, camera);
    }
    async function sample() {
        renderer.getContext().finish();
        await new Promise(r => setTimeout(r, 20));
        gc(); gc();
        return {bodies: physicsWorld.bodies.length, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
            heap: performance.memory.usedJSHeapSize, state: ids.map(id => T(id)?.state ?? 'none'), towns: w.towns.size};
    }
    await visit(far, false); await visit(near, true); await visit(far, false);
    const before = await sample(), samples = [];
    let resident = null;
    for (let i = 0; i < cycles; i++) {
        await visit(near, true);
        if (!allReady()) throw Error('cycle ' + i + ' not ready: ' + ids.map(id => T(id)?.state));
        if (!resident) {
            const towns = [...w.towns.values()];
            resident = {bodies: physicsWorld.bodies.length, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
                towns: towns.length, built: towns.filter(t => t.stats.ready).length, townBodies: towns.reduce((s, t) => s + t.stats.live, 0), railBodies: w.rails.live};
        }
        await visit(far, false);
        samples.push(await sample());
    }
    const exact = samples.every(s => s.bodies === before.bodies && s.geometries === before.geometries && s.textures === before.textures
        && s.state.every(x => x === 'idle') && s.towns === before.towns);
    let rising = 0; for (let i = 1; i < samples.length; i++) rising += samples[i].heap > samples[i - 1].heap;
    return {ids, before, after: samples.at(-1), resident, exact, delta: samples.at(-1).heap - before.heap, rising, cycles,
        builds: ids.map(id => T(id).stats.builds), disposals: ids.map(id => T(id).stats.disposals), maxSliceMs: Math.max(...ids.map(id => T(id).stats.maxSliceMs))};
}"""

# Walk in from `start` (no town within reach) to the town's green at 12 m per frame: every update is
# timed (build slices are <= 4 ms + one step).
APPROACH = """async ([id, start, g]) => {
    const {world2: w, PLAYER, renderer, camera, scene} = __VH, P = PLAYER.body.position;
    const times = [], created = !!w.townOf(id), n = Math.ceil(Math.hypot(g[0] - start[0], g[1] - start[1]) / 12);
    for (let k = 0; k <= n; k++) {
        const f = k / n, x = start[0] + (g[0] - start[0]) * f, z = start[1] + (g[1] - start[1]) * f;
        P.set(x, w.heightAt(x, z) + 1.22, z); PLAYER.body.aabbNeedsUpdate = true;
        camera.position.set(x, w.heightAt(x, z) + 4, z); camera.lookAt(g[0], w.heightAt(g[0], g[1]), g[1]); camera.updateMatrixWorld(true);
        const a = performance.now(); w.update(x, z, 1/60); times.push(performance.now() - a);
        renderer.render(scene, camera);
        await new Promise(r => setTimeout(r, 0));
    }
    for (let i = 0; i < 200 && !w.townOf(id); i++) { w.update(g[0], g[1], 1/60); await new Promise(r => setTimeout(r, 5)); }
    const t = w.townOf(id);
    for (let i = 0; i < 400 && !t.stats.ready; i++) { const a = performance.now(); w.update(g[0], g[1], 1/60); times.push(performance.now() - a); renderer.render(scene, camera); await new Promise(r => setTimeout(r, 5)); }
    return {createdBefore: created, ready: t.stats.ready, maxSliceMs: t.stats.maxSliceMs, maxStepMs: t.stats.maxStepMs, maxStep: t.stats.maxStep, showMs: t.stats.showMs, maxUpdateMs: Math.max(...times), frames: times.length, buildMs: t.stats.buildMs};
}"""

# A land point >= 700 m from every hub, nearest to `near` among rings of 750-1500 m (deterministic).
FAR_FROM = """async (near) => {
    const {world2: w} = __VH, {MAPS} = await import('/js/world2/towns/maps.js'), hubs = Object.values(MAPS).map(m => m.hub);
    for (let R = 750; R <= 1500; R += 50) for (let k = 0; k < 72; k++) {
        const x = near[0] + R * Math.cos(k * Math.PI / 36), z = near[1] + R * Math.sin(k * Math.PI / 36);
        if (w.heightAt(x, z) > 2 && hubs.every(h => Math.hypot(h[0] - x, h[1] - z) >= 700)) return [x, z];
    }
    throw Error('no far point');
}"""


def maps():
    """The registry (ids, names, nodes, hubs, map layers) read from js/world2/towns/maps.js."""
    src = Path('js/world2/towns/maps.js').read_text()
    body = src[src.index('{', src.index('MAPS')):src.rindex('}') + 1]
    return json.loads(body)


def td6(browser, url, profile, cycles):
    out = {}
    hubs = {k: v['hub'] for k, v in maps().items()}
    far_ok = all(min(((x - h[0]) ** 2 + (z - h[1]) ** 2) ** 0.5 for h in hubs.values()) >= 650 for x, z in FAR)
    # T-034: the towns' budget, so without the sky, which the base does not have (sky=0 draws exactly what main
    # draws: sky_check.py K7). The sky's own texture, heap and draw calls are gated in sky_check.py B2-B4.
    for side in ('main', 'head'):
        ctx, page, errors, cdp = open_page(browser, url, profile, '?world=2&sky=0', baseline=side == 'main')
        page.evaluate(HELPERS)
        # T-041: only the head's approach brings the player into view, and its textures counted as the town's (Soldier 1, hero 4).
        page.evaluate('() => { __VH.PLAYER.group.visible = false; }')
        far = page.evaluate(VIEW, [[x, z, x, z + 20, 5, 12, False] for x, z in FAR])
        far_heap = heap(page, cdp)
        row = dict(far=far, farHeap=far_heap['js'], farTotal=far_heap['total'], errors=errors)
        # Away from every town nothing of them is loaded: town.js and the definitions come on the first approach.
        row['townLoaded'] = page.evaluate("performance.getEntriesByType('resource').some(e => /world2\\/town\\.js|towns\\/(?!index|maps)[a-z-]+\\.js/.test(e.name)) || !!__VH.world2.town")
        poses = out['poses'] = page.evaluate(POSES, 'capeside')
        if side == 'head':
            start = page.evaluate(FAR_FROM, poses['hub'])
            row['approach'] = page.evaluate(APPROACH, ['capeside', start, poses['spawn']])
            page.evaluate(READY, 'capeside')
        pose = poses['street'][:6] + [False]
        page.evaluate('([x,z]) => { const p=__VH.PLAYER.body.position; p.set(x, __VH.world2.heightAt(x,z)+1.22, z); }', poses['spawn'])
        if side == 'head':
            page.evaluate("async () => { const w = __VH.world2, p = __VH.PLAYER.body.position; for (let i = 0; i < 400; i++) { w.update(p.x, p.z, 1/60); __VH.renderer.render(__VH.scene, __VH.camera); await w.townsReady(); if ([...w.towns.values()].every(t => t.stats.ready || t.state === 'idle')) break; await new Promise(r => setTimeout(r, 5)); } }")
        row['inside'] = page.evaluate(VIEW, [pose, poses['aerial'][:6] + [False]])
        row['insideHeap'] = heap(page, cdp)['total']
        if side == 'head':
            row['residentTowns'] = page.evaluate("[...__VH.world2.towns].map(([id, t]) => [id, t.state])")
            row['td3'] = td3(page)
            far_pt = page.evaluate(FAR_FROM, poses['hub'])
            row['leak'] = page.evaluate(LEAK, [['capeside'], poses['spawn'], far_pt, cycles])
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
    detail = dict(profile=profile, away=dict(same=far_same, farFromHubs=far_ok, calls=[[v['calls'] for v in b['far']], [v['calls'] for v in h['far']]],
                                             triangles=[[v['triangles'] for v in b['far']], [v['triangles'] for v in h['far']]],
                                             heapMiB=round(d_far, 3), totalMiB=round(d_far_total, 3), townLoaded=h['townLoaded']),
                  resident=dict(street=ins[0], aerial=ins[1], heapMiB=round(d_in, 2), towns=h['residentTowns']),
                  build=ap, leak=dict((k, lk[k]) for k in ('exact', 'delta', 'rising', 'cycles', 'builds', 'disposals', 'before', 'after', 'resident')))
    # L3-0 asked +-0.05 MiB away (gated at 0.1: source and bytecode of the town layer); L3-1 TE2 allows
    # the registry (towns/index.js + maps.js: 13 map layers) +0.25 MiB. town.js and every definition
    # stay unloaded, no town object. Raised to 0.35 on 2026-12-24 by the owner: every task since L3-0 added a little to the
    # loader (up to 0.252 on DESKTOP_HIGH) and the same code reads 0.185-0.252 from run to run.
    ok = far_same and far_ok and not h['townLoaded'] and abs(d_far) <= 0.35 and not b['errors'] and not h['errors']
    # Resident at Capeside's street pose: with L3-1 Foothill (hub 230 m away) can be resident too, so
    # the gate is TE2's two-town budget: draw calls <= +28, triangles <= +90 k, textures <= +3, heap <= +3.2 MiB.
    # Textures: one atlas per resident town, plus the road lane texture when the town streets (which
    # share its material) are the first to show it at that pose.
    ok &= all(r['calls'] <= 28 and r['triangles'] <= 90000 and 1 <= r['textures'] <= 3 for r in ins)
    ok &= d_in <= 3.2 and not ap['createdBefore'] and ap['ready'] and ap['maxSliceMs'] <= 8 and ap['showMs'] <= 8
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


def land_points(n=40):
    """Land points >= 400 m from every hub (L3-0 used a fixed block 1.4 km from Capeside's node; with
    L3-1 towns there it would read town tones): a 70 x 90 m grid scanned from that block outwards."""
    hubs = [v['hub'] for v in maps().values()]
    node = maps()['capeside']['node']
    out = []
    for j in range(60):
        for i in range(40):
            x, z = node[0] - 1400 + 70 * i, node[1] + 900 - 90 * j
            if all(((x - h[0]) ** 2 + (z - h[1]) ** 2) ** 0.5 >= 400 for h in hubs):
                out.append([x, z])
            if len(out) == n:
                return out
    raise RuntimeError('no land points')


def td7(browser, url, profile, poses):
    LAND = land_points()
    n, ns = len(poses['footprints']), len(poses['streets'])
    pts = dict(bld=[poses['footprints'][int((k + 0.5) * n / 40)] for k in range(40)],
               st=[[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
                   for k in range(40) for a, b in [poses['streets'][k % ns]] for f in [0.1 + 0.8 * (k // ns) / (40 // ns)]],
               land=LAND)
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
            page.evaluate(READY, 'capeside')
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


# ------------------------------------------------------------------------------------ L3-1
FULL3, VILLAGE3 = ('capeside', 'plainview', 'airport-town'), ('ridgeview', 'midvale', 'farmgate')
PAIR = ('plainview', 'foothill')


def te3(browser, url, profile):
    """TE3: every town's stored layer reads roof and street tones in the minimap; ?town=<id> spawns on
    each green, no flag and an unknown id keep the main spawn."""
    reg = maps()
    pts = []
    for tid, m in reg.items():
        bl = [b for b in m['map']['buildings'] if b[3] >= 8 and b[4] >= 8]
        for k in range(6):
            b = bl[int((k + 0.5) * len(bl) / 6)]
            pts.append((tid, 'roof', b[0], b[1]))
        st = m['map']['streets']
        for k in range(6):
            ax, az, bx, bz = st[k % len(st)][:4]
            f = 0.2 + 0.6 * (k // len(st)) / max(1, (6 // len(st)))
            pts.append((tid, 'street', ax + (bx - ax) * f, az + (bz - az) * f))
    ctx, page, errors, cdp = open_page(browser, url, profile)
    tones = page.evaluate(MINIMAP)['MAP_TOWN']
    near = lambda c, t: sum((a - b) ** 2 for a, b in zip(c, t)) <= 3 * 6 ** 2
    rows = {}
    for tid, kind, x, z in pts:
        c = page.evaluate('([x,z]) => __mapAt(x,z)', [x, z])
        r = rows.setdefault(tid, {'roof': 0, 'street': 0})
        r[kind] += near(c, tones[kind])
    town_ms = page.evaluate('__VH.world2.townMap')
    ctx.close()
    ok_map = all(r['roof'] == 6 and r['street'] == 6 for r in rows.values()) and town_ms['ms'] <= 10 and not errors
    gate('TE3 minimap', ok_map, dict(profile=profile, towns=len(rows), perTown=rows, townMs=round(town_ms['ms'], 2), maskMs=round(town_ms['maskMs'], 1)))
    flags = {}
    for tid in list(reg) + ['atlantis', None]:
        q = '?world=2' + (f'&town={tid}' if tid else '')
        ctx, page, errors, cdp = open_page(browser, url, profile, query=q)
        r = page.evaluate("""(id) => { const {world2: w, PLAYER, WORLD} = __VH, p = PLAYER.body.position, c = WORLD.vehicles[0].chassisBody.position;
            const t = w.TOWNS.find(t => t.id === id), g = t && t.map.green;
            const on = (x, z) => { if (!g) return false; const dx = x - g[0], dz = z - g[1], a = dx * Math.cos(g[2]) - dz * Math.sin(g[2]), b = dx * Math.sin(g[2]) + dz * Math.cos(g[2]);
                return Math.abs(a) <= g[4] / 2 && Math.abs(b) <= g[3] / 2; };
            return {player: [p.x, p.z], spawn: w.PLACES.spawn, start: [w.PLACES.teleports[0].x, w.PLACES.teleports[0].z], onGreen: on(p.x, p.z), carOnGreen: on(c.x, c.z),
                resident: [...w.towns.keys()], built: !!(t && w.townOf(id) && w.townOf(id).stats.ready)}; }""", tid)
        r['errors'] = errors[:2]
        flags[tid or 'none'] = r
        ctx.close()
    ok = True
    for tid, r in flags.items():
        if tid in reg:
            ok &= r['onGreen'] and r['carOnGreen'] and r['built'] and tid in r['resident']
        else:
            ok &= r['spawn'] == {'x': 96, 'z': 24} and abs(r['player'][0] - 96) < 0.5 and abs(r['player'][1] - 24) < 0.5 and not r['resident']
        ok &= r['start'] == [96, 24] and not r['errors']
    gate('TE3 flags', ok, {k: {kk: v[kk] for kk in ('onGreen', 'carOnGreen', 'built', 'resident', 'errors')} for k, v in flags.items()})
    return ok_map and ok


PAIR_VIEW = """async ([ids, x, z]) => {
    const {world2: w, PLAYER, renderer, scene, camera, physicsWorld} = __VH, P = PLAYER.body.position;
    P.set(x, w.heightAt(x, z) + 1.22, z); PLAYER.body.aabbNeedsUpdate = true;
    w.prime(x, z);
    camera.position.set(x, w.heightAt(x, z) + 120, z + 160); camera.lookAt(x, w.heightAt(x, z), z); camera.updateMatrixWorld(true);
    for (let i = 0; i < 1500; i++) {
        w.update(x, z, 1/60); renderer.render(scene, camera);
        if (!ids.length || ids.every(id => w.townOf && w.townOf(id)?.stats.ready)) break;
        await new Promise(r => setTimeout(r, 5));
    }
    w.update(x, z, 1/60);
    const {info} = renderer; info.reset(); renderer.render(scene, camera);
    const towns = w.towns ? [...w.towns.values()] : [];
    return {calls: info.render.calls, triangles: info.render.triangles, textures: info.memory.textures, geometries: info.memory.geometries,
        bodies: physicsWorld.bodies.length, townBodies: towns.reduce((s, t) => s + t.stats.live, 0), railBodies: w.rails.live,
        resident: w.towns ? [...w.towns.keys()] : [], built: towns.filter(t => t.stats.ready).length};
}"""


def te2(browser, url, profile, cycles):
    """TE2: Plainview + Foothill resident together (budgets paired against main at the midpoint of the
    hubs), then 20 enter/leave cycles of the pair (zero leak)."""
    reg = maps()
    (ax, az), (bx, bz) = reg[PAIR[0]]['hub'], reg[PAIR[1]]['hub']
    mx, mz = (ax + bx) / 2, (az + bz) / 2
    out = {}
    for side in ('main', 'head'):
        ctx, page, errors, cdp = open_page(browser, url, profile, baseline=side == 'main')
        page.evaluate(HELPERS)
        before = heap(page, cdp)['total']
        row = page.evaluate(PAIR_VIEW, [list(PAIR) if side == 'head' else [], mx, mz])
        row['heap'] = heap(page, cdp)['total'] - before
        if side == 'head':
            far = page.evaluate(FAR_FROM, [mx, mz])
            row['leak'] = page.evaluate(LEAK, [list(PAIR), [mx, mz], far, cycles])
        row['errors'] = errors[:3]
        out[side] = row
        ctx.close()
    b, h = out['main'], out['head']
    lk = h['leak']
    d = dict(profile=profile, pose=[round(mx), round(mz)], resident=h['resident'], built=h['built'], calls=[b['calls'], h['calls']],
             triangles=[b['triangles'], h['triangles']], textures=[b['textures'], h['textures']], heapMiB=round((h['heap'] - b['heap']) / MIB, 2),
             townBodies=h['townBodies'], railBodies=h['railBodies'], bodies=[b['bodies'], h['bodies']],
             leak=dict((k, lk[k]) for k in ('exact', 'delta', 'rising', 'cycles', 'builds', 'disposals', 'resident', 'maxSliceMs')))
    ok = h['built'] == 2 and len(h['resident']) <= 2 and h['calls'] - b['calls'] <= 28 and (h['heap'] - b['heap']) <= 3.2 * MIB
    ok &= h['townBodies'] + h['railBodies'] <= 120 and lk['exact'] and lk['delta'] <= 2 * MIB and lk['resident']['towns'] <= 2
    ok &= not b['errors'] and not h['errors']
    return gate('TE2 pair', ok, d)


# TL1 poses from the plan in the page: a shed wall facing the sun and its opposite wall (uniform wood
# tile), a shop front for the night windows; luminance read from the frame right after the render.
LIGHT = """async ([hours]) => {
    const {world2: w, camera, renderer, scene, STATE, skyAtHour, applySkyParams, updateCameraAndLights} = __VH, t = w.townOf('capeside'), P = t.plan;
    const gl = renderer.getContext(), sun = scene.children.find(o => o.isDirectionalLight);
    const lum = (cx, cy, r) => { const n = 2 * r + 1, px = new Uint8Array(n * n * 4); gl.readPixels(cx - r, cy - r, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let L = 0, bright = 0; for (let i = 0; i < px.length; i += 4) { const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; L += l; bright += l >= 150; }
        return {L: L / (n * n), bright: bright / (n * n)}; };
    const look = (x, y, z, lx, ly, lz) => { camera.position.set(x, y, z); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld(true); w.update(x, z, 1/60); renderer.render(scene, camera); };
    const out = {};
    const prev = STATE.timeOfDay;
    for (const h of hours) {
        // applySkyParams sets sunVector (the town's sun); the sun light follows it in updateCameraAndLights.
        STATE.timeOfDay = h; applySkyParams(skyAtHour(h)); updateCameraAndLights(1/60);
        const [sx, sz] = P.spawn; w.prime(sx, sz); w.update(sx, sz, 1/60); renderer.render(scene, camera);
        const d = sun.position.clone().sub(sun.target.position), hz = Math.hypot(d.x, d.z) || 1, sh = [d.x / hz, d.z / hz];
        // Best shed wall: outward normals of local +-x and +-z (local x -> (cos ry, -sin ry), z -> (sin ry, cos ry)).
        let best = null;
        for (const b of P.buildings) if (b.kind === 'shed') for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = u * Math.cos(b.ry) + v * Math.sin(b.ry), nz = -u * Math.sin(b.ry) + v * Math.cos(b.ry), dot = nx * sh[0] + nz * sh[1];
            if (!best || dot > best.dot) best = {b, n: [nx, nz], ext: u ? b.w / 2 : b.d / 2, dot};
        }
        const W = renderer.domElement.width, H = renderer.domElement.height, cx = W >> 1, cy = H >> 1, r = Math.max(6, W >> 6);
        const wall = (sgn) => { const {b, n, ext} = best, y = b.baseY + 1.3, wx = b.x + sgn * n[0] * ext, wz = b.z + sgn * n[1] * ext;
            look(wx + sgn * n[0] * 1.6, y, wz + sgn * n[1] * 1.6, wx, y, wz); return lum(cx, cy, r); };
        const lit = wall(1), shade = wall(-1);
        // Shop front: camera 5 m out, at the shop-window height.
        const shop = P.buildings.find(b => b.kind === 'shop'), fn = [Math.sin(shop.ry), Math.cos(shop.ry)], fy = shop.baseY + 1.8;
        const fx0 = shop.x + fn[0] * shop.d / 2, fz0 = shop.z + fn[1] * shop.d / 2;
        look(fx0 + fn[0] * 5, fy, fz0 + fn[1] * 5, fx0, fy, fz0);
        const front = lum(cx, cy, Math.max(20, W >> 4));
        out[h] = {sunDot: +best.dot.toFixed(2), sunY: +(d.y / d.length()).toFixed(3), night: t.night.value, lit, shade, ratio: +(lit.L / Math.max(1, shade.L)).toFixed(3), front};
    }
    STATE.timeOfDay = prev; applySkyParams(skyAtHour(prev)); updateCameraAndLights(1/60);
    return {fx: t.fx, rows: out};
}"""

# TL2: the town program's fragment source, as compiled (three's prefix and chunks resolved).
SHADER = """() => {
    const {renderer} = __VH, gl = renderer.getContext();
    return renderer.info.programs.filter(p => /w2town/.test(p.cacheKey)).map(p => {
        const f = gl.getAttachedShaders(p.program).map(s => gl.getShaderSource(s)).find(x => /uNight/.test(x) && /gl_FragColor|pc_fragColor/.test(x)) || '';
        return {key: p.cacheKey.split(',').pop(), fetches: (f.match(/\\btexture2D\\s*\\(|\\btexture\\s*\\(/g) || []).length,
            derivatives: (f.match(/\\bdFd[xy]\\b|\\bfwidth\\b/g) || []).length, loops: (f.match(/\\bfor\\s*\\(|\\bwhile\\s*\\(/g) || []).length, bytes: f.length};
    });
}"""

# TL3: every ?townfx value 0-63 builds, compiles and renders a town without errors (in-page instances
# of Capeside; the resident one is disposed first).
FX_ALL = """async () => {
    const {world2: w, THREE, CANNON, scene, physicsWorld, renderer, camera} = __VH, m = await import('/js/world2/town.js');
    const d = (await import('/js/world2/towns/capeside.js')).CAPESIDE, hub = w.TOWNS.find(t => t.id === 'capeside').hub;
    const {ROADS2} = await import('/js/world2/roads.js'), gl = renderer.getContext(), sunVector = new THREE.Vector3(0.4, 0.8, 0.3);
    w.townOf('capeside')?.dispose();
    const rows = [];
    const g = w.TOWNS.find(t => t.id === 'capeside').map.spawn;
    camera.position.set(g[0], w.heightAt(g[0], g[1]) + 30, g[1] + 60); camera.lookAt(g[0], w.heightAt(g[0], g[1]), g[1]); camera.updateMatrixWorld(true);
    for (let fx = 0; fx < 64; fx++) {
        const t = m.installTown({THREE, CANNON, scene, physicsWorld, def: {...d, hub}, roads: ROADS2, heightAt: w.heightAt, waterAt: w.waterAt,
            profile: 'PHONE_LOW', sunVector, sunLight: scene.children.find(o => o.isDirectionalLight), fx});
        t.attach(renderer, camera);
        t.prime(g[0], g[1]);
        for (let i = 0; i < 400 && !t.stats.ready; i++) { t.update(g[0], g[1]); renderer.render(scene, camera); await new Promise(r => setTimeout(r, 2)); }
        renderer.render(scene, camera);
        rows.push({fx, ready: t.stats.ready, glError: gl.getError(), meshes: t.group ? t.group.children.length : 0});
        t.dispose();
    }
    return rows;
}"""


def te4(browser, url, profile, directory=None):
    """TE4: TL1 (fx 0 / 2 / 35 at day, dusk and night: lit wall vs shade wall, night windows; screenshots),
    TL2 (vertex-lit program: one texture fetch, no derivatives, no loops), TL3 (?townfx 0-63)."""
    hours = [16, 19.6, 23]
    rows, shots = {}, {}
    for fx in (0, 2, 35):
        ctx, page, errors, cdp = open_page(browser, url, profile, query=f'?world=2&town=capeside&townfx={fx}', viewport=(960, 540))
        page.evaluate(READY, 'capeside')
        rows[fx] = page.evaluate(LIGHT, [hours])
        if fx == 35:
            rows['shader'] = page.evaluate(SHADER)
        poses = page.evaluate(POSES, 'capeside')
        if directory:
            for h in hours:
                pose = poses['street'][:5] + [h, True]
                png = page.evaluate(VIEW, [pose])[0]['png']
                (directory / f'{profile}-head-TL1-fx{fx}-{h}.png').write_bytes(base64.b64decode(png))
        rows[f'errors{fx}'] = errors[:3]
        ctx.close()
    ctx, page, errors, cdp = open_page(browser, url, profile, query='?world=2&town=capeside')
    page.evaluate(READY, 'capeside')
    fx_rows = page.evaluate(FX_ALL)
    fx_errors = errors[:3]
    ctx.close()
    v = rows[35]['rows']
    day = v['16']
    # Night windows: the shop front's glowing panes (luminance >= 150) cover >= 20 % of the view at 23:00, none by day.
    ok1 = day['ratio'] >= 1.2 and v['23']['front']['bright'] >= 0.2 and v['23']['night'] == 1 and day['front']['bright'] <= 0.02
    ok1 &= all(rows[f'errors{fx}'] == [] for fx in (0, 2, 35))
    gate('TL1', ok1, dict(profile=profile, **{f'fx{fx}': {h: dict(ratio=r['ratio'], lit=round(r['lit']['L'], 1), shade=round(r['shade']['L'], 1),
        sunDot=r['sunDot'], frontL=round(r['front']['L'], 1), glow=round(r['front']['bright'], 3)) for h, r in rows[fx]['rows'].items()} for fx in (0, 2, 35)}))
    sh = [p for p in rows['shader'] if p['key'] == 'w2town-vlit']
    # Every compiled variant of the vertex-lit program (DESKTOP compiles two, e.g. with and without
    # instance colours) has one texture fetch, no derivatives and no loops.
    ok2 = len(sh) >= 1 and all(p['fetches'] == 1 and p['derivatives'] == 0 and p['loops'] == 0 for p in sh)
    gate('TL2', ok2, rows['shader'])
    ok3 = len(fx_rows) == 64 and all(r['ready'] and r['glError'] == 0 for r in fx_rows) and not fx_errors
    gate('TL3', ok3, dict(values=len(fx_rows), notReady=[r['fx'] for r in fx_rows if not r['ready']], glErrors=[r['fx'] for r in fx_rows if r['glError']], errors=fx_errors))
    return ok1 and ok2 and ok3


SHOT_TOWN = """async ([id, kind]) => {
    const {world2: w, PLAYER} = __VH, t = w.TOWNS.find(t => t.id === id), m = t.map, g = m.green, P = PLAYER.body.position;
    const [sx, sz] = m.spawn;
    P.set(sx, w.heightAt(sx, sz) + 1.22, sz); PLAYER.body.aabbNeedsUpdate = true;
    // The main street (streets[0]) seen from its green end; the first building of a kind from 40 m.
    const s = m.streets[0], ux = (s[0] - s[2]), uz = (s[1] - s[3]), L = Math.hypot(ux, uz);
    if (kind === 'street') return [s[2] + ux / L * 12, s[3] + uz / L * 12, s[2] + ux / L * 120, s[3] + uz / L * 120, 2.5, 12];
    const {planTown} = await import('/js/world2/town.js'), d = await import('/js/world2/towns/' + id + '.js'), {ROADS2} = await import('/js/world2/roads.js');
    const b = planTown(d.TOWN || d.CAPESIDE, {roads: ROADS2, heightAt: w.heightAt, waterAt: w.waterAt}).buildings.find(b => b.kind === kind);
    const fx = Math.sin(b.ry), fz = Math.cos(b.ry);
    const R = kind === 'hangar' ? 70 : 30, side = kind === 'hangar' ? 25 : 12;
    return [b.x + fx * (b.d / 2 + R) + fz * side, b.z + fz * (b.d / 2 + R) - fx * side, b.x, b.z, kind === 'hangar' ? 14 : 8, 12];
}"""


def te6(browser, url, profile, directory):
    """TE6 screenshots, head and main at the same poses: main streets (one full, three villages),
    Airport Town hangars, Farmgate barns, Plainview + Foothill from the air, minimap, preview."""
    reg = maps()
    views = [('capeside', 'street'), ('ridgeview', 'street'), ('midvale', 'street'), ('farmgate', 'street'),
             ('airport-town', 'hangar'), ('farmgate', 'barn'), ('northgate', 'street'), ('knoll', 'street'), ('northgate', 'chapel'), ('knoll', 'chapel')]
    (ax, az), (bx, bz) = reg[PAIR[0]]['hub'], reg[PAIR[1]]['hub']
    mx, mz = (ax + bx) / 2, (az + bz) / 2
    poses = None
    for side in ('head', 'main'):   # poses from the head (main has no registry)
        ctx, page, errors, cdp = open_page(browser, url, profile, baseline=side == 'main', viewport=(1280, 720))
        page.evaluate(HELPERS)
        if poses is None:
            poses = [page.evaluate(SHOT_TOWN, [tid, kind]) for tid, kind in views]
        for (tid, kind), pose in zip(views, poses):
            if side == 'head':
                page.evaluate('([x,z]) => { const p=__VH.PLAYER.body.position; p.set(x, __VH.world2.heightAt(x,z)+1.22, z); }', reg[tid]['map']['spawn'])
                page.evaluate(READY, tid)
            png = page.evaluate(VIEW, [pose + [True]])[0]['png']
            (directory / f'{profile}-{side}-TE6-{tid}-{kind}.png').write_bytes(base64.b64decode(png))
        page.evaluate(PAIR_VIEW, [list(PAIR) if side == 'head' else [], mx, mz])
        L = ((bx - ax) ** 2 + (bz - az) ** 2) ** 0.5
        px, pz = -(bz - az) / L, (bx - ax) / L          # across the pair, 300 m out, 220 m up
        # Camera only (VIEW would stream at the camera, where nearer towns would take a resident slot).
        png = page.evaluate('''([x, z, lx, lz]) => { const {camera, renderer, scene, world2: w, STATE, skyAtHour, applySkyParams, updateCameraAndLights} = __VH;
            STATE.timeOfDay = 12; applySkyParams(skyAtHour(12)); updateCameraAndLights(1/60);
            camera.position.set(x, w.heightAt(x, z) + 220, z); camera.lookAt(lx, w.heightAt(lx, lz), lz); camera.updateMatrixWorld(true);
            renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png').split(',')[1]; }''', [mx + px * 300, mz + pz * 300, mx, mz])
        (directory / f'{profile}-{side}-TE6-plainview-foothill-aerial.png').write_bytes(base64.b64decode(png))
        for scale in (0.11, 0.35):
            data = page.evaluate(MAP_SHOT, [mx, mz, scale, 360])
            (directory / f'{profile}-{side}-TE6-minimap-{scale}.png').write_bytes(base64.b64decode(data))
        ctx.close()
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720})
    page = ctx.new_page()
    page.set_default_timeout(300000)
    page.goto(url.replace('/index.html', '') + '/tools/world_preview/world.html', wait_until='domcontentloaded')
    page.wait_for_function('window.__preview?.ready')
    page.get_by_role('button', name='Plainview', exact=True).click()
    page.wait_for_function('window.__preview.towns')
    page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
    page.screenshot(path=str(directory / f'{profile}-head-TE6-preview.png'))
    counts = page.evaluate('window.__preview.towns')
    ctx.close()
    # The template's minimum (town_rules.mjs RULES).
    least = lambda tid: {'full': 70, 'village': 30, 'hamlet': 12}[Path(f'js/world2/towns/{tid}.js').read_text().split('template: "')[1].split('"')[0]]
    ok = len(counts) == len(reg) - 1 and all(c['buildings'] >= least(tid) for tid, c in counts.items())
    return gate('TE6', ok, dict(profile=profile, dir=str(directory), preview={k: v['buildings'] for k, v in counts.items()}))


# ------------------------------------------------------------------------------------ L3-2
NEW = ('northgate', 'knoll')
WARM = 'southgate'   # an L3-1 town far from both


def pr_base():
    """The commit this branch is compared with: CI's merge parent, else the merge base with main."""
    git = lambda *a: subprocess.check_output(['git', *a]).decode().split()
    parents = git('rev-list', '--parents', '-n', '1', 'HEAD')
    return parents[1] if len(parents) > 2 else git('merge-base', 'HEAD', 'origin/main')[0]


def placed(name, towns=NEW):
    missing = [t for t in towns if t not in maps()]
    return not missing or gate(name, False, 'not placed: ' + ', '.join(missing))


CROWDED = """async (spots) => {
    const {world2: w, PLAYER, physicsWorld} = __VH, P = PLAYER.body.position, rows = [];
    for (const [x, z] of spots) {
        P.set(x, w.heightAt(x, z) + 1.22, z); PLAYER.body.aabbNeedsUpdate = true;
        let most = 0;
        w.prime(x, z); most = Math.max(most, w.towns.size); await w.townsReady();
        for (let i = 0; i < 40; i++) { w.update(x, z, 1/60); most = Math.max(most, w.towns.size); if (i % 10 === 0) await new Promise(r => setTimeout(r, 0)); }
        const hubs = w.TOWNS.map(t => [t.id, Math.hypot(t.hub[0] - x, t.hub[1] - z)]).filter(t => t[1] < 650).sort((a, b) => a[1] - b[1]);
        rows.push({at: [x, z], inReach: hubs.length, resident: [...w.towns.keys()], most, bodies: physicsWorld.bodies.length,
            townBodies: [...w.towns.values()].reduce((s, t) => s + t.stats.live, 0), railBodies: w.rails.live});
    }
    return rows;
}"""


def tp1(browser, url, profile):
    """TP1: at every spot of a 100 m grid with > 2 hubs within 650 m, <= 2 towns are resident."""
    if not placed('TP1 residency'):
        return False
    hubs = [m['hub'] for m in maps().values()]
    spots = [(x, z) for x in range(-2600, 2601, 100) for z in range(-2600, 2601, 100)
             if sum((h[0] - x) ** 2 + (h[1] - z) ** 2 < 650 ** 2 for h in hubs) > 2]
    ctx, page, errors, cdp = open_page(browser, url, profile)
    rows = page.evaluate(CROWDED, spots)
    ctx.close()
    ok = all(r['most'] <= 2 and r['townBodies'] + r['railBodies'] <= 120 for r in rows) and not errors
    return gate('TP1 residency', ok, dict(profile=profile, spots=len(rows), mostInReach=max((r['inReach'] for r in rows), default=0),
                mostResident=max((r['most'] for r in rows), default=0), mostBodies=max((r['townBodies'] + r['railBodies'] for r in rows), default=0),
                worst=max(rows, key=lambda r: r['inReach'], default=None), errors=errors[:3]))


# First approach in real time steps (1/60 s) from 700 m to the green: on foot at 6 m/s or in the car
# at 30 m/s (positions follow the straight line; the world streams from them). Rendered every 10th
# frame and while the town builds or compiles. On the PR base (no such town) it is the same route.
FIRST = """async ([id, start, goal, speed, car]) => {
    const {world2: w, PLAYER, STATE, renderer, camera, scene} = __VH, m = w.TOWNS.find(t => t.id === id);
    const L = Math.hypot(goal[0] - start[0], goal[1] - start[1]), n = Math.ceil(L / speed * 60), created = !!w.townOf(id);
    const {TOWN} = await import('/js/world2/town.js');
    let readyAt = null, builtAt = null, maxUpdate = 0;
    if (car) H.place(start[0], start[1], Math.atan2(goal[0] - start[0], goal[1] - start[1]), speed);
    for (let k = 0; k <= n; k++) {
        const f = k / n, x = start[0] + (goal[0] - start[0]) * f, z = start[1] + (goal[1] - start[1]) * f, y = w.heightAt(x, z);
        const b = car ? H.b : PLAYER.body;
        b.position.set(x, y + (car ? 0.9 : 1.22), z); b.aabbNeedsUpdate = true;
        const a = performance.now(); w.update(x, z, 1/60); maxUpdate = Math.max(maxUpdate, performance.now() - a);
        const t = w.townOf(id), d = m && Math.round(Math.hypot(m.hub[0] - x, m.hub[1] - z));
        if (t && t.state !== 'idle' && builtAt === null) builtAt = d;
        if (t && t.stats.ready && readyAt === null) readyAt = d;
        if (k % 10 === 0 || t && t.state !== 'idle' && !t.stats.ready) {
            camera.position.set(x, y + 4, z); camera.lookAt(goal[0], w.heightAt(goal[0], goal[1]), goal[1]); camera.updateMatrixWorld(true);
            renderer.render(scene, camera);
            await new Promise(r => setTimeout(r, 0));
        }
    }
    if (!m) return null;
    const s = w.townOf(id).stats;
    return {createdBefore: created, metres: Math.round(L), frames: n + 1, buildFromM: builtAt, readyAtM: readyAt, ready: s.ready, builds: s.builds, sliceMs: TOWN.sliceMs,
        maxStepMs: s.maxStepMs, maxStep: s.maxStep, maxSliceMs: s.maxSliceMs, buildMs: s.buildMs, showMs: s.showMs, maxUpdateMs: maxUpdate, bodies: s.live};
}"""

# Leaves for `far` (every town disposed) and lets the disposed kit go.
LEAVE = """async (far) => {
    const {world2: w, PLAYER, STATE, renderer, scene, camera} = __VH, [x, z] = far, y = w.heightAt(x, z);
    STATE.mode = 'FOOT'; PLAYER.body.position.set(x, y + 1.22, z); PLAYER.body.velocity.setZero(); PLAYER.body.aabbNeedsUpdate = true;
    if (window.H) { H.b.position.set(x, y + 0.9, z + 6); H.b.aabbNeedsUpdate = true; H.b.sleep(); }
    w.prime(x, z); camera.position.set(x, y + 4, z); camera.updateMatrixWorld(true);
    for (let i = 0; i < 5; i++) { w.update(x, z, 1/60); renderer.render(scene, camera); await new Promise(r => setTimeout(r, 20)); }
    return [...w.towns.values()].filter(t => t.state !== 'idle').length;
}"""

# The start of the approach: 700 m from the hub, on land, the direction clearest of other hubs.
START = """([id]) => {
    const {world2: w} = __VH, m = w.TOWNS.find(t => t.id === id), others = w.TOWNS.filter(t => t.id !== id);
    let best = null, bd = -1;
    for (let k = 0; k < 72; k++) {
        const x = m.hub[0] + 700 * Math.cos(k * Math.PI / 36), z = m.hub[1] + 700 * Math.sin(k * Math.PI / 36);
        if (w.heightAt(x, z) < 2 || w.waterAt(x, z)) continue;
        const d = Math.min(...others.map(t => Math.hypot(t.hub[0] - x, t.hub[1] - z)));
        if (d > bd) { bd = d; best = [x, z]; }
    }
    return best;
}"""


def tp2(browser, url, profile):
    """TP2: first approach per new town on foot and by car, and the registry cost against the PR base."""
    if not placed('TP2'):
        return False
    passed, reg, base = True, maps(), pr_base()
    for tid in NEW:
        steps = []
        for mode, speed in (('walk', 6), ('drive', 30)):
            # Away heap, paired: the same page load, route and return with the PR base's registry (no
            # such town), so the first run of the route's own code and streaming is on both sides.
            # Both sides visit an L3-1 town first: the first town of a session loads and compiles the
            # shared town.js (+0.4-0.6 MiB more, the same for every town on main), which stays.
            grown, start, far = {}, None, None
            for side in ('head', 'base'):
                ctx, page, errors, cdp = open_page(browser, url, profile, serve={'js/world2/towns/maps.js': base} if side == 'base' else None)
                start = start or page.evaluate(START, [tid])
                far = far or page.evaluate(FAR_FROM, reg[tid]['hub'])
                w0 = page.evaluate(START, [WARM])
                page.evaluate(LEAVE, w0)
                page.evaluate(FIRST, [WARM, w0, reg[WARM]['map']['spawn'], 30, True])
                page.evaluate(LEAVE, far)
                before = heap(page, cdp)
                row = page.evaluate(FIRST, [tid, start, reg[tid]['map']['spawn'], speed, mode == 'drive'])
                busy = page.evaluate(LEAVE, far)
                after = heap(page, cdp)
                grown[side] = {k: (after[k] - before[k]) / MIB for k in ('js', 'total')}
                if side == 'head':
                    r, idle, errs = row, busy == 0, errors
                    page.evaluate('([x, z]) => { const p = __VH.PLAYER.body.position; p.set(x, __VH.world2.heightAt(x, z) + 1.22, z); }', reg[tid]['map']['spawn'])
                    page.evaluate(READY, tid)
                    solid = td5(page, tid)
                else:
                    errs = errs + errors
                ctx.close()
            r['routeHeapMiB'] = [round(grown[s]['js'], 3) for s in ('base', 'head')]
            r['awayHeapMiB'] = round(grown['head']['js'] - grown['base']['js'], 3)
            r['awayTotalMiB'] = round(grown['head']['total'] - grown['base']['total'], 3)
            ok = solid and not r['createdBefore'] and r['ready'] and r['builds'] == 1 and r['bodies'] > 0 and idle and not errs
            steps.append(r['maxStepMs'])
            ok &= r['maxSliceMs'] <= 8 and r['showMs'] <= 8 and r['awayHeapMiB'] <= 0.25
            passed &= gate(f'TP2 {mode}-in {tid}', ok, dict(profile=profile, start=[round(v) for v in start], collisions=solid, **r, errors=errs[:3]))
        # The two builds run the same steps: a step over the budget by itself is over in both (one
        # run alone can catch a GC pause or a descheduled thread).
        passed &= gate('TP2 step ' + tid, min(steps) <= r['sliceMs'], dict(maxStepMs=[round(s, 2) for s in steps], sliceMs=r['sliceMs']))
    rows = {'base': [], 'head': []}
    for _ in range(3):
        for side in rows:
            ctx, page, errors, cdp = open_page(browser, url, profile, serve={'js/world2/towns/maps.js': base} if side == 'base' else None)
            h = heap(page, cdp)
            rows[side].append(dict(js=h['js'], towns=page.evaluate('__VH.world2.TOWNS.length'), **page.evaluate('({ms: __VH.world2.townMap.ms, mask: __VH.world2.townMap.maskMs})')))
            ctx.close()
    low = lambda side, k: min(r[k] for r in rows[side])
    size = Path('js/world2/towns/maps.js').stat().st_size - len(subprocess.check_output(['git', 'show', base + ':js/world2/towns/maps.js']))
    d = dict(profile=profile, base=base[:12], towns=[rows['base'][0]['towns'], rows['head'][0]['towns']], sourceBytes=size,
             heapMiB=round((low('head', 'js') - low('base', 'js')) / MIB, 3), townMs=[round(low(s, 'ms'), 2) for s in rows], maskMs=[round(low(s, 'mask'), 1) for s in rows])
    return gate('TP2 registry', d['heapMiB'] + size / MIB <= 0.10 and low('head', 'ms') - low('base', 'ms') <= 5
                and low('head', 'mask') - low('base', 'mask') <= 5, d) and passed


def tp3(browser, url, span='0-60', town='northgate'):
    """TP3: BK2 (every shed from both ends) and BK3 (60 s drive through the real animate(), bloom on)
    of town_black_check.py with `town` in place of Capeside; PHONE_MED."""
    if not placed('TP3'):
        return False
    import town_black_check as bk
    profile, pages = 'PHONE_MED', bk.Pages(browser, url)
    rows = []
    ctx, page, errs = pages.open(profile, '?world=2&town=' + town, town_id=town)
    items = page.evaluate("id => __VH.world2.townOf(id).plan.buildings.filter(b => b.kind === 'shed').map(b => [b.x, b.z, b.ry, b.w])", town)
    # A town with few sheds adds its shops: the views need >= 4 buildings.
    items += page.evaluate("([id, n]) => __VH.world2.townOf(id).plan.buildings.filter(b => b.kind === 'shop').slice(0, n).map(b => [b.x, b.z, b.ry, b.w])", [town, max(0, 4 - len(items))])
    for b in items:
        for side in (1, -1):
            for dist in (8, 25):
                for aim in (0, 1):
                    r = page.evaluate(bk.SHOT, [b, side, dist, aim, False])
                    rows.append(dict(at=b[:2], side=side, dist=dist, aim=aim, bad=r['bad'], black=r['black']))
    ctx.close()
    bad = [r for r in rows if r['bad'] or r['black'] >= 0.25]
    ok = gate('TP3 BK2 ' + town, len(rows) >= 32 and not bad and not errs, dict(profile=profile, views=len(rows), nonFiniteViews=sum(r['bad'] > 0 for r in rows),
              blackViews=sum(r['black'] >= 0.25 for r in rows), worstBlack=max(r['black'] for r in rows), sample=bad[:3], errors=errs[:3]))
    ctx, page, errs = pages.open(profile, '?world=2&town=' + town, viewport=(480, 222), town_id=town)
    assert bk.DRIVE.count('capeside') == 3
    lo, hi = map(float, span.split('-'))
    r = page.evaluate(bk.DRIVE.replace('capeside', town), [lo, hi, 1000 / 30 + 0.01])
    ctx.close()
    good = not (r['nonFiniteFrames'] or r['blackFrames'] or r['empty'] or r['glErrors'] or r['townChildren'] or errs)
    return gate('TP3 BK3 ' + town, good, dict(profile=profile, **r, errors=errs[:3])) and ok


ONLY = None   # --only td6,te3,... (local runs); CI runs every gate
SPAN = '0-60'  # --span: seconds of TP3's BK3 drive (parts can run in parallel locally); CI drives all 60 s


def run(browser, url, profile, shots=None, cycles=20):
    want = lambda g: ONLY is None or g in ONLY
    passed, out = True, None
    if want('td6') or want('td7') or want('td10'):
        ok, out = td6(browser, url, profile, cycles)
        passed &= ok
    if profile == 'PHONE_LOW' and want('td5'):
        # TD5 for three towns of each template (L3-0: Capeside only).
        for tid in FULL3 + VILLAGE3:
            ctx, page, errors, cdp = open_page(browser, url, profile, query='?world=2&town=' + tid)
            page.evaluate(READY, tid)
            passed &= td5(page, tid)
            passed &= gate('TD5 errors ' + tid, not errors, errors[:3])
            ctx.close()
    if want('td7'):
        passed &= td7(browser, url, profile, out['poses'])
    if want('td8'):
        passed &= td8(browser, url, profile)
    if want('te2'):
        passed &= te2(browser, url, profile, cycles)
    if want('te3'):
        passed &= te3(browser, url, profile)
    if want('tp1'):
        passed &= tp1(browser, url, profile)
    if profile == 'PHONE_LOW' and want('tp2'):
        passed &= tp2(browser, url, profile)
    if profile == 'PHONE_LOW' and want('tp3'):
        passed &= tp3(browser, url, SPAN)            # opens its own PHONE_MED pages
    d = Path(shots) if shots else None
    if d:
        d.mkdir(parents=True, exist_ok=True)
    if want('te4'):
        passed &= te4(browser, url, profile, d)
    if d and want('td10'):
        passed &= td10(browser, url, profile, d, out['poses'])
    if d and want('te6'):
        passed &= te6(browser, url, profile, d)
    return passed


def launch(pw):
    return pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
                              args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc',
                                    '--disable-dev-shm-usage'])


def main():
    global BASE, ONLY, SPAN, NEW
    ap = argparse.ArgumentParser()
    ap.add_argument('--base')
    ap.add_argument('--shots')
    ap.add_argument('--cycles', type=int, default=20)
    ap.add_argument('--only')
    ap.add_argument('--span', default=SPAN)
    ap.add_argument('--new', help='TP2: these new towns only, e.g. knoll (parts can run in parallel locally)')
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    BASE = a.base or BASE
    SPAN = a.span
    NEW = tuple(a.new.split(',')) if a.new else NEW
    ONLY = set(a.only.split(',')) if a.only else None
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
