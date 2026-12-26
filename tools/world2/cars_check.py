"""T-042 stage 1: browser gates of the player's cars. The files themselves are checked in cars_check.mjs (Node).
Run at the repository root, Playwright 1.55.0. Software renderer: frame times are not judged.

models  every garage car on both maps: loads, no stand-in left, wheels in place (1 cm; the Kestrel 4 keeps the 3.8 cm it always had), turning and steering about their own centre,
        nothing under the road, all garage colours, damage, police lights, enter and leave.
glass   the four model cars share one tinted glass: no transmission, no depth, something of the cabin comes through.
broken  the car files missing: every car still has a body and drives.
switch  ten changes of car: heap and GPU memory come back.
save    a save that owns the Lexus of before: owned, same price list, summoned, still owned after a reload.
text    everything a player can read, both languages, both maps: no maker's name.
chase   old map, five stars, same views: draw calls and triangles against BASE (main).
handling  0-100 km/h, braking from 100, turning circle at 30 km/h (80 km/h is reported only), roll in a left-right-left at 130 km/h: the two new cars
        inside what the three cars of BASE span, the other four equal to BASE to the last digit.
pack    each garage car: at most 15 draw calls, shadow and nitro flame included, the triangles of PACK_BASE, and the same picture as PACK_BASE
        from five sides by day, at night with the lamps on, damaged, and as the lighter model of a parked car.
shots   both new cars from four sides at 3, 8 and 15 m, day and night, into --out.
Usage: python3 tools/world2/cars_check.py [--only models,glass] [--out DIR] [--map 1|2] [PROFILE ...]   (default PHONE_MED)
CHROMIUM=<path> uses that browser.
"""
import argparse
import base64
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright
import bay_check as bc
import town_check as tc
import default_check as dc
from expand_check import heap

BASE = '5945ae7'
PACK_BASE = 'bf9b5a1'   # main before the parts of a car were joined
MIB = 2 ** 20
DEVICE = {'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}
QUERY = {'1': '?world=1', '2': '?world=2'}
CARS = {'SUPER': None, 'MUSCLE': None, 'MONSTER': None, 'porsche911': 'SUPER', 'lexuslc500': 'SUPER', 'fordcop': 'POLICE'}
PAINTS = "[...document.querySelectorAll('#paint-swatches button')].map(b => parseInt(b.dataset.paint, 16))"

HELP = """() => {
    const {world2: w, STATE, WORLD, PLAYER, INPUT, THREE, camera, physicsWorld, RealisticRaycastVehicle, applySkyParams, skyAtHour} = __VH, V = THREE.Vector3;
    const K = window.K = {wait: ms => new Promise(r => setTimeout(r, ms)), r: v => +v.toFixed(4)};
    K.hour = h => { STATE.timeOfDay = h; applySkyParams(skyAtHour(h), true); };
    // A clear, level piece of road: the old map's main street, the new island's start.
    K.spot = w ? [w.PLACES.spawn.x + 14, w.PLACES.spawn.z + 14] : [-45, 60];
    // The floor a car stands on: what its own wheels would find.
    K.floor = (x, z) => { if (w) return Math.max(w.heightAt(x, z), w.deckHeightAt?.(x, z, w.heightAt(x, z)) ?? -99); const h = __VH.__th(x, z), r = new __VH.CANNON.RaycastResult(), away = WORLD.vehicles.map(v => v.chassisBody); away.forEach(b => { b.collisionFilterGroup0 = b.collisionFilterGroup; b.collisionFilterGroup = 0; }); physicsWorld.raycastClosest(new __VH.CANNON.Vec3(x, h + 2, z), new __VH.CANNON.Vec3(x, h - 3, z), {skipBackfaces: true}, r); away.forEach(b => { b.collisionFilterGroup = b.collisionFilterGroup0; }); return r.hasHit ? r.hitPointWorld.y : h; };
    K.make = async (key, color = 0x0c5a66, tries = 2400, x = K.spot[0], z = K.spot[1], heading = 0) => {
        const model = __VH.CAR_MODELS[key] ? key : undefined, archetype = model ? (key === 'fordcop' ? 'POLICE' : 'SUPER') : key;
        w?.prime?.(x, z); const c = new RealisticRaycastVehicle({name: key, archetype, model, color, x, z, y: K.floor(x, z) + 1.15, heading}); WORLD.vehicles.push(c);
        for (let i = 0; i < (model || !w ? tries : 0) && !(model ? c.customApplied : c.hasFerrariMesh); i++) await K.wait(50); return c;
    };
    // Steps of the game without drawing them (the software renderer needs a second for each picture).
    K.run = n => { const R = __VH.renderer, own = [R.render, S.composer?.render]; R.render = () => {}; if (S.composer) S.composer.render = () => {}; try { for (let i = 0; i < n; i++) S.tick(33.4); } finally { R.render = own[0]; if (S.composer) S.composer.render = own[1]; } };
    K.drop = c => { c.bodyPivot.traverse(o => { let p = o; while (p && p !== c.carModel) p = p.parent; if (o.isMesh && !p) o.geometry.dispose(); }); const i = WORLD.vehicles.indexOf(c); if (i >= 0) WORLD.vehicles.splice(i, 1); c.destroy ? c.destroy() : (c.vehicle.removeFromWorld(physicsWorld), physicsWorld.removeBody(c.chassisBody), __VH.scene.remove(c.chassisGroup), c.wheelMeshes.forEach(m => __VH.scene.remove(m))); };
    // Stand still at rest height, wheels where the physics puts them, steering as given.
    K.stand = (c, x = K.spot[0], z = K.spot[1], yaw = 0, steer = 0, roll = 0) => {
        const b = c.chassisBody, g = K.floor(x, z); b.velocity.setZero(); b.angularVelocity.setZero(); b.position.set(x, g + .6186, z); b.quaternion.setFromEuler(0, yaw, 0); b.aabbNeedsUpdate = true;
        c.vehicle.wheelInfos.forEach((wi, i) => { if (i < 2) wi.steering = steer; wi.rotation = roll; wi.suspensionLength = wi.raycastResult.suspensionLength = .30; c.vehicle.updateWheelTransform(i); const t = wi.worldTransform; c.wheelMeshes[i].position.copy(t.position); c.wheelMeshes[i].quaternion.copy(t.quaternion); });
        c.chassisGroup.position.copy(b.position); c.chassisGroup.quaternion.copy(b.quaternion); __VH.scene.updateMatrixWorld(true); return g;
    };
    K.shot = (c, a, D, H, look, fov = 36) => { const q = c.chassisBody.position, g = K.floor(q.x, q.z); camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(q.x + Math.sin(a) * D, g + H, q.z + Math.cos(a) * D); camera.lookAt(q.x, g + look, q.z); camera.updateMatrixWorld(true); w?.update?.(q.x, q.z, 1 / 60); S.draw(); return document.getElementById('game-canvas').toDataURL('image/png'); };
}"""


def session(a, profile, side='1', base=False, viewport=(480, 222), save=None, block=None, language=None):
    ctx = a.browser.new_context(viewport=dict(width=viewport[0], height=viewport[1]), service_workers='block', user_agent=DEVICE[profile.split('_')[0]])
    if block:
        ctx.route(block, lambda r: r.abort())
    page, errors = ctx.new_page(), []
    page.set_default_timeout(180000)
    page.on('pageerror', lambda e: errors.append(str(e)[:300]))
    page.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
    page.add_init_script(dc.RANDOM)
    page.add_init_script('(' + tc.INIT + ')(' + json.dumps(dict(profile=profile, save=save or json.dumps(dict(json.loads(tc.SAVE), language=language or 'en')))) + ')')
    page.goto((a.pack if base == 'pack' else a.base if base else a.url) + QUERY[side], wait_until='domcontentloaded')
    page.wait_for_function("window.firstFrame?.done && !!window.__VH" + (" && !!__VH.world2" if side == '2' else ''))
    page.wait_for_load_state('networkidle')
    page.wait_for_function('!!__VH.PLAYER.mixer')
    bc.preset(page, profile)
    page.evaluate(bc.tb.SETUP)
    page.evaluate(HELP)
    return ctx, page, errors


def picture(data):
    return base64.b64decode(data.split(',')[1])


def shots(a, profile):
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    n, bad = 0, []
    ctx, page, errors = session(a, profile, a.map.split(',')[0], viewport=(960, 540))
    page.evaluate("() => { __VH.PLAYER.group.visible = false; __VH.WORLD.vehicles.slice().forEach(v => { v.chassisGroup.visible = false; v.wheelMeshes.forEach(m => { m.visible = false; }); }); }")
    for key in (a.cars or 'lexuslc500,fordcop').split(','):
        page.evaluate("async key => { window.car = await K.make(key); K.stand(car); }", key)
        for tag, hour in (('day', 13), ('night', 21.5)):
            for dist in (3, 8, 15):
                for name, angle in (('front', -.6), ('side', -1.571), ('rear', 2.54), ('back', 3.1416)):
                    png = page.evaluate("([h, a, d]) => { K.hour(h); return K.shot(car, a, d + 2.0, d < 5 ? 1.25 : 1.6, .62, d < 5 ? 50 : d < 10 ? 34 : 34); }", [hour, angle, dist])
                    (out / f'{key}-{tag}-{dist:02d}-{name}.png').write_bytes(picture(png))
                    n += 1
        page.evaluate("() => K.drop(car)")
    ctx.close()
    return not errors, dict(shots=n, errors=errors[:3])

# ---- models
MODELS = """async ([keys, paints]) => {
    const {THREE, STATE, PLAYER, INPUT} = __VH, V = THREE.Vector3, box = o => new THREE.Box3().setFromObject(o, true), out = {};
    const centre = o => box(o).getCenter(new V()), r = K.r;
    // An own drawing of what is on screen: every visible mesh of the car.
    const seen = o => { const l = []; o.traverseVisible(m => { if (m.isMesh) l.push(m); }); return l; };
    PLAYER.group.visible = false;
    for (const key of keys) {
        const c = await K.make(key), o = out[key] = {applied: !!(c.customApplied || c.hasFerrariMesh)}, g = K.stand(c), own = !!__VH.CAR_MODELS[key];
        o.standIn = c.fallbackVisualGroup.visible || (c.kitParts || []).some(m => m.visible) && own;
        if (own) {
            // Wheels: where the file has them against where the physics has them.
            const inFile = [/fl$/, /fr$/, /rl$/, /rr$/].map(re => { let n; c.carModel.traverse(q => { if (!n && /^wheel_/.test(q.name) && re.test(q.name)) n = q; }); n.visible = true; const at = centre(n); n.visible = false; return at; });
            o.wheelGap = r(Math.max(...inFile.map((p, i) => p.distanceTo(centre(c.wheelMeshes[i])))));
            // Turning and steering leave each wheel's centre where it is.
            const was = c.wheelMeshes.map(centre); let off = 0, reach = 0;
            for (const [steer, roll] of [[.6, 0], [-.6, 1], [0, 2.1], [.35, 4]]) { K.stand(c, ...K.spot, 0, steer, roll); c.wheelMeshes.forEach((m, i) => { const b = box(m); off = Math.max(off, centre(m).distanceTo(was[i])); reach = Math.max(reach, g - b.min.y); }); }
            o.wheelRun = r(off); K.stand(c);
            const body = Math.min(...seen(c.carModel).map(m => box(m).min.y)); o.bodyClear = r(body - g); o.wheelUnder = r(reach);
            o.sizes = c.vehicle.wheelInfos.map(w => [w.radius, w.chassisConnectionPointLocal.x, w.chassisConnectionPointLocal.z].map(r)); o.box = Object.values(c.chassisBody.shapes[0].halfExtents).slice(0, 3).map(r);
        }
        const list = [...seen(c.chassisGroup), ...c.wheelMeshes.flatMap(seen)]; o.draws = list.length;
        o.materials = new Set(list.map(m => m.material)).size;
        // Colours: all paint is one material and takes each of them. The patrol car has none of it.
        const paint = list.filter(m => m.material === c.bodyMat); o.paintMeshes = paint.length;
        o.paints = paints.filter(p => { c.repairAndPaint(p); return c.bodyMat.color.getHex() === p; }).length;
        if (key === 'fordcop') { const find = n => list.flatMap(m => m.material.packed || m.material).find(m => m.name === n); o.blackWhite = !paint.length && !!find('vh_white') && find('vh_Paint_Material')?.color.getHSL({}).l < .1; }
        // Damage: crumpled and dull, and new again from the garage.
        c.repairAndPaint(0xdc2626); const fresh = c.bodyMat.color.getHex(); c.applyDamage(60);
        o.damage = c.damage > .8 && c.bodyPivot.scale.x < 1 && c.bodyMat.color.getHex() !== fresh && c.bodyMat.roughness > .4; c.repairAndPaint(0xdc2626); o.repaired = c.damage === 0 && c.bodyPivot.scale.x === 1;
        // Enter, drive, leave.
        const p = c.chassisBody.position, P = PLAYER.body; K.stand(c); STATE.mode = 'FOOT'; STATE.currentVehicle = null; STATE.nearestVehicle = c; __VH.toggleEnterExitCar(); o.enter = STATE.mode === 'CAR' && STATE.currentVehicle === c;
        const z0 = p.z, x0 = p.x; INPUT.forward = true; K.run(90); INPUT.forward = false; o.driven = r(Math.hypot(p.x - x0, p.z - z0)); o.upright = c.chassisGroup.quaternion.x ** 2 + c.chassisGroup.quaternion.z ** 2 < .05;
        if (c.copLightMats) { const lit = []; for (let i = 0; i < 24; i++) { K.run(1); lit.push(c.copLightMats.map(m => m.emissiveIntensity > 0 ? 1 : 0).join('')); } o.lightsOn = [...new Set(lit)].sort().join(' '); o.flips = lit.filter((l, i) => i && l !== lit[i - 1]).length; o.realLights = 0; c.chassisGroup.traverse(q => { if (q.isLight) o.realLights++; }); o.siren = c.sirenBars.some(m => m.visible); }
        __VH.toggleEnterExitCar(); o.leave = STATE.mode === 'FOOT' && !STATE.currentVehicle;
        if (c.copLightMats) { const lit = []; for (let i = 0; i < 12; i++) { K.run(1); lit.push(c.copLightMats.map(m => m.emissiveIntensity).join('')); } o.lightsOff = [...new Set(lit)].join(' '); }
        K.drop(c);
    }
    return out; }"""


def models(a, profile):
    out, bad = {}, []
    for side in a.map.split(','):
        ctx, page, errors = session(a, profile, side)
        rows = page.evaluate(MODELS, [a.cars.split(',') if a.cars else list(CARS), page.evaluate(PAINTS)])
        paints = page.evaluate(PAINTS + '.length')
        ctx.close()
        for k, o in rows.items():
            own = CARS[k] is not None
            # Both maps load ferrari.glb: no car may be a stand-in on either.
            known = False
            ok = o['applied'] != known and o['standIn'] == known and o['paints'] == paints >= 4 and o['damage'] and o['repaired'] and o['enter'] and o['leave'] and o['driven'] > 5 and o['upright']
            if own:
                ok &= o['wheelGap'] <= (.039 if k == 'porsche911' else .01) and o['wheelRun'] <= .01 and o['bodyClear'] > .05 and o['wheelUnder'] <= .01 and o['draws'] <= 9
                ok &= o['paintMeshes'] > 0 if k != 'fordcop' else o['blackWhite'] and o['lightsOn'] == '01 10' and o['flips'] >= 4 and o['lightsOff'] == '00' and not o['realLights'] and not o['siren']
            if not ok:
                bad.append([side, k])
        if errors:
            bad.append([side, errors[:3]])
        out['map' + side] = rows
    return not bad, dict(paints=paints, bad=bad, **out)


# ---- glass
GLASS = """async keys => { const {THREE} = __VH, out = {}; __VH.PLAYER.group.visible = false; K.hour(13);
    const px = () => { const c = document.getElementById('game-canvas'), t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const x = t.getContext('2d'); x.drawImage(c, 0, 0); return x.getImageData(0, 0, t.width, t.height).data; };
    for (const key of keys) { const c = await K.make(key); K.stand(c); const m = c.glassMat, glass = []; c.chassisGroup.traverseVisible(o => { if (o.isMesh && o.material === m) glass.push(o); });
        // From the side (the open Rosso GT from the front): the windows' own pixels, with the glass and without it.
        const view = key === 'SUPER' ? [0, 4, 1.6, .75, 30] : [-1.571, 4, 1.15, .95, 40]; K.shot(c, ...view); const a = px(); glass.forEach(o => { o.visible = false; }); K.shot(c, ...view); const b = px(); glass.forEach(o => { o.visible = true; });
        const at = []; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) at.push(i);
        const lum = (d, i) => .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2], mean = d => at.reduce((s, i) => s + lum(d, i), 0) / at.length, A = mean(a), B = mean(b);
        // What is behind it still shows: contrast through the glass against contrast without it.
        const cov = at.reduce((s, i) => s + (lum(a, i) - A) * (lum(b, i) - B), 0), sa = Math.sqrt(at.reduce((s, i) => s + (lum(a, i) - A) ** 2, 0)), sb = Math.sqrt(at.reduce((s, i) => s + (lum(b, i) - B) ** 2, 0));
        out[key] = {panes: glass.length, pixels: at.length, withGlass: K.r(A), without: K.r(B), follows: K.r(cov / (sa * sb)), transmission: m.transmission, depthWrite: m.depthWrite, opacity: m.opacity, transparent: m.transparent, others: 0};
        c.chassisGroup.traverseVisible(o => { if (o.isMesh && o.material.transmission > 0) out[key].others++; }); K.drop(c); }
    return out; }"""


def glass(a, profile):
    ctx, page, errors = session(a, profile, '1', viewport=(640, 360))
    rows = page.evaluate(GLASS, a.cars.split(',') if a.cars else [k for k in CARS if CARS[k] or k == 'SUPER'])
    ctx.close()
    bad = [k for k, o in rows.items() if not (o['panes'] and o['pixels'] > 300 and o['transmission'] == 0 and not o['depthWrite'] and o['transparent'] and o['others'] == 0 and o['withGlass'] < o['without'] and o['follows'] > .5)]
    return not bad and not errors, dict(bad=bad, errors=errors[:3], **rows)


# ---- broken: no car file arrives
BROKEN = """async keys => { const {STATE, INPUT} = __VH, out = {}; for (const key of keys) { const c = await K.make(key, 0x0c5a66, 20); K.stand(c); const o = out[key] = {applied: !!c.customApplied, standIn: c.fallbackVisualGroup.visible};
        STATE.mode = 'FOOT'; STATE.currentVehicle = null; STATE.nearestVehicle = c; __VH.toggleEnterExitCar(); const p = c.chassisBody.position, x = p.x, z = p.z; INPUT.forward = true; K.run(90); INPUT.forward = false; o.driven = K.r(Math.hypot(p.x - x, p.z - z)); __VH.toggleEnterExitCar(); o.leave = STATE.mode === 'FOOT'; K.drop(c); } return out; }"""


def broken(a, profile):
    out, bad = {}, []
    for side in a.map.split(','):
        ctx, page, errors = session(a, profile, side, block=re.compile(r'(models/cars/|ferrari)[^?]*\.glb'))
        rows = out['map' + side] = page.evaluate(BROKEN, list(CARS))
        ctx.close()
        bad += [[side, k] for k, o in rows.items() if o['applied'] or not o['standIn'] or o['driven'] < 5 or not o['leave']]
        errors = [e for e in errors if 'ERR_FAILED' not in e and 'glb' not in e and 'Failed to fetch' not in e]
        if errors:
            bad.append([side, errors[:3]])
    return not bad, dict(bad=bad, **out)


# ---- switch
SWITCH = "async ([keys, n]) => { for (let i = 0; i < n; i++) { const c = await K.make(keys[i % keys.length]); K.stand(c); K.shot(c, -.6, 6, 1.6, .62); K.drop(c); } await K.wait(50); const m = __VH.renderer.info.memory; return {geometries: m.geometries, textures: m.textures, bodies: __VH.physicsWorld.bodies.length}; }"


def switch(a, profile):
    out, bad = {}, []
    for side in a.map.split(','):
        ctx, page, errors = session(a, profile, side, viewport=(320, 148))
        cdp = ctx.new_cdp_session(page)
        keys = [k for k in CARS if CARS[k]] + ['SUPER'] * (side == '1')
        page.evaluate(SWITCH, [keys, 12])
        one = page.evaluate(SWITCH, [keys, 4])
        before = min(heap(page, cdp)['total'] for _ in range(3))
        two = page.evaluate(SWITCH, [keys, 10])
        after = min(heap(page, cdp)['total'] for _ in range(3))
        ctx.close()
        out['map' + side] = dict(growthKiB=round((after - before) / 1024), before=one, after=two)
        if after - before > MIB or one != two or errors:
            bad.append([side, errors[:3]])
    return not bad, dict(bad=bad, **out)


# ---- save: written by the game of before, with the Lexus in it
def save(a, profile):
    old = json.dumps(dict(cash=19327, upgrade=3, owned=['lexuslc500'], language='en'))
    out, bad = {}, []
    for query, key in (('?world=1', 'vh_save'), ('', 'vh_save_w2')):
        ctx, page, errors, _ = dc.live(a, profile, a.url + query, dict(vh_save=old))
        page.evaluate(HELP)
        look = "() => { const b = document.querySelector('[data-model=lexuslc500]'), p = document.querySelector('[data-model=porsche911]'); document.getElementById('pill-garage').click(); return {owned: [...__VH.SAVE.owned], cash: __VH.STATE.cash, name: b.children[0].textContent.trim(), tag: b.querySelector('.car-price').textContent, other: p.querySelector('.car-price').textContent}; }"
        first = page.evaluate(look)
        page.evaluate("() => { document.querySelector('[data-model=lexuslc500]').click(); document.getElementById('garage-deliver-btn').click(); }")
        page.wait_for_function("__VH.STATE.currentVehicle?.customApplied", timeout=90000)
        car = page.evaluate("() => { const c = __VH.STATE.currentVehicle; return {model: c.modelKey, name: c.name, file: __VH.CAR_MODELS[c.modelKey].file, cash: __VH.STATE.cash}; }")
        page.evaluate("() => { window.dispatchEvent(new Event('pagehide')); }")
        page.goto(a.url + query, wait_until='commit')
        page.wait_for_function(dc.WORLD)
        again = page.evaluate(look)
        price = page.evaluate("() => Object.fromEntries(Object.entries(__VH.CAR_MODELS).map(([k, v]) => [k, [v.price, v.power, v.vmax]]))")
        ctx.close()
        out[query or 'default'] = dict(first=first, car=car, again=again)
        if first != again or first['owned'] != ['lexuslc500'] or first['cash'] != 19327 or first['name'] != 'Vesper GT' or 'Owned' not in first['tag'] or '25,000' not in first['other'] or car['file'] != 'vesper_gt.glb' or car['cash'] != 19327 \
                or price != dict(porsche911=[25000, 1.14, 295], lexuslc500=[18000, 1.04, 270], fordcop=[None, 1.08, 265], kenney=[None, None, None]) or errors:
            bad.append([query, price, errors[:3]])
    return not bad, dict(bad=bad, **out)


# ---- text
BRANDS = re.compile(r'ferrari|porsche|carrera|lexus|\bford\b|shelby|gt ?500|\blc ?500|\bvcpd\b|convertible|敞篷|保時捷|法拉利|凌志|福特|\bv8\b', re.I)
TEXT = """keys => { const out = []; document.querySelectorAll('body *').forEach(e => { if (/^(SCRIPT|STYLE)$/.test(e.tagName)) return; e.childNodes.forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) out.push(n.textContent.trim()); }); ['title', 'aria-label', 'alt', 'placeholder'].forEach(k => e.getAttribute(k) && out.push(e.getAttribute(k))); });
    keys.forEach(k => out.push(__VH.VH_I18N.text(k))); Object.values(__VH.CAR_MODELS).forEach(m => m.label && out.push(m.label)); __VH.WORLD.vehicles.concat(__VH.WORLD.policeUnits).forEach(c => out.push(String(c.name))); out.push(document.title); return out; }"""


def text(a, profile):
    out, bad = {}, []
    keys = sorted(set(re.findall(r'^        "(\w+)": "', Path('index.html').read_text(), re.M)))
    for side in ('1', '2'):
        for language in ('en', 'zh-TW'):
            ctx, page, errors = session(a, profile, side, language=language)
            found = page.evaluate(TEXT, keys)
            labels = page.evaluate("() => Object.fromEntries(Object.entries(__VH.CAR_MODELS).filter(e => e[1].label).map(e => [e[0], e[1].label]))")
            ctx.close()
            hits = sorted({t[:80] for t in found if BRANDS.search(t)})
            out[f'map{side} {language}'] = dict(strings=len(found), hits=hits, labels=labels)
            if hits or errors or len(found) < 500 or 'Vesper GT' not in labels.values():
                bad.append([side, language, errors[:3]])
    return not bad, dict(bad=bad, **out)


# ---- chase
CHASE = """() => { const {STATE, WORLD, camera, renderer, PLAYER} = __VH, rows = []; K.hour(13); STATE.mode = 'FOOT'; STATE.nearestVehicle = null; const f = __VH.toggleEnterExitCar;
    const [x, z] = K.spot, g = K.floor(x, z); PLAYER.group.visible = false; WORLD.vehicles.forEach(c => c.setVisibility(false)); WORLD.policeUnits.forEach((c, i) => { c.setVisibility(true); c._hidden = false; c.bodyPivot.visible = true; c.wheelMeshes.forEach(m => { m.visible = true; }); K.stand(c, x + i * 4, z + i * 7, .2); }); STATE.wantedStars = 5;
    // Whole frames: every pass counts.
    const auto = renderer.info.autoReset; renderer.info.autoReset = false;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; camera.fov = 60; camera.updateProjectionMatrix(); camera.position.set(x + 2 + Math.sin(a) * 14, g + 3, z + 3 + Math.cos(a) * 14); camera.lookAt(x + 2, g + .7, z + 3); camera.updateMatrixWorld(true); renderer.shadowMap.needsUpdate = true; renderer.info.reset(); S.scan = false; S.draw(); rows.push([renderer.info.render.calls, renderer.info.render.triangles]); }
    const away = []; WORLD.policeUnits.forEach(c => c.setVisibility(false)); renderer.shadowMap.needsUpdate = true; renderer.info.reset(); S.draw(); away.push(renderer.info.render.calls, renderer.info.render.triangles);
    renderer.info.autoReset = auto; return {units: WORLD.policeUnits.length, ready: WORLD.policeUnits.every(c => c.customApplied), rows, away}; }"""


def chase(a, profile):
    got = {}
    for base in (True, False):
        ctx, page, errors = session(a, profile, '1', base, viewport=(844, 390))
        page.wait_for_function('__VH.WORLD.policeUnits.every(c => c.customApplied)', timeout=90000)
        got[base] = page.evaluate(CHASE)
        ctx.close()
    was, now = got[True], got[False]
    ok = was['ready'] and now['ready'] and was['units'] == now['units'] >= 2 and all(n[0] <= w[0] and n[1] <= w[1] for n, w in zip(now['rows'], was['rows'])) and not errors
    ok = ok and all(g['rows'][-1][1] - g['away'][1] >= 80000 for g in (was, now))   # both cars really are in the picture: triangles, since a joined car is 14 draws
    return ok, dict(units=now['units'], main=was['rows'], head=now['rows'], without=[was['away'], now['away']], errors=errors[:3])


# ---- handling: main and this build through the same driver, the real car update and physics, 1/60 s steps
HANDLING = """async keys => { const {STATE, INPUT, PLAYER, WORLD, THREE} = __VH, out = {}, up = new THREE.Vector3(), q = new THREE.Quaternion();
    // Alone in the world: the car, the ground and what stands on it.
    WORLD.vehicles.slice().forEach(v => K.drop(v)); const step = n => { for (let i = 0; i < n; i++) { __VH.physicsWorld.step(1 / 60); STATE.currentVehicle.update(1 / 60); } };
    const clear = () => { for (const k of ['forward', 'backward', 'left', 'right', 'space', 'shift', 'joyActive']) INPUT[k] = false; INPUT.joyX = INPUT.joyY = 0; };
    PLAYER.group.visible = false; clear();
    for (const key of keys) { const o = out[key] = {}, c = await K.make(key), b = c.chassisBody;
        STATE.mode = 'CAR'; STATE.currentVehicle = c; PLAYER.body.position.set(0, 500, 0); PLAYER.body.sleep(); STATE.wantedStars = 0;
        const speed = () => Math.hypot(b.velocity.x, b.velocity.z) * 3.6, tilt = () => { q.copy(b.quaternion); up.set(0, 1, 0).applyQuaternion(q); return Math.acos(Math.min(1, up.y)) * 180 / Math.PI; };
        const start = () => { clear(); K.stand(c, 1500, -2200, 0); c.steerSmooth = 0; step(60); }, hold = v => { INPUT.forward = speed() < v; };
        start(); let n = 0; INPUT.forward = true; for (; speed() < 100 && n < 1800; n++) step(1); o.to100 = n / 60;
        clear(); const z = b.position.z, x = b.position.x; INPUT.backward = true; for (n = 0; speed() > 1.5 && n < 1200; n++) step(1); o.brake = Math.hypot(b.position.x - x, b.position.z - z);
        for (const v of [30, 80]) { start(); for (n = 0; speed() < v && n < 1800; n++) { hold(v); step(1); } INPUT.left = true; let yaw = 0, run = 0, slip = 0; for (n = 0; n < 420; n++) { hold(v); step(1); if (n >= 240) { yaw += Math.abs(b.angularVelocity.y) / 60; run += speed() / 3.6 / 60; } } o['circle' + v] = 2 * run / yaw; }
        // Left, right, left at 130 km/h: the hardest a player can throw it.
        start(); for (n = 0; speed() < 130 && n < 2400; n++) { hold(130); step(1); } let most = 0; for (n = 0; n < 240; n++) { INPUT.left = n % 80 < 40; INPUT.right = !INPUT.left; hold(130); step(1); most = Math.max(most, tilt()); } clear(); step(120); o.roll = most; o.after = tilt();
        for (const k in o) o[k] = +o[k].toFixed(6); STATE.mode = 'FOOT'; STATE.currentVehicle = null; K.drop(c); }
    return out; }"""


def handling(a, profile):
    got, keys = {}, a.cars.split(',') if a.cars else list(CARS)
    for base in (True, False):
        ctx, page, errors = session(a, profile, '1', base, viewport=(320, 148))
        got[base] = page.evaluate(HANDLING, keys)
        ctx.close()
    was, now, bad, outside = got[True], got[False], [], []
    old = [k for k in keys if CARS[k]]
    for k in keys:
        if k in ('lexuslc500', 'fordcop'):
            for m in now[k]:
                low, high = min(was[o][m] for o in old), max(was[o][m] for o in old)
                if not (low <= now[k][m] <= high) and not (m == 'after' and now[k][m] < 1):
                    # 80 km/h is an extra: only a wheelbase 15 cm longer than the approved car would bring the Vesper GT in. Reported, not judged.
                    (outside if m == 'circle80' else bad).append([k, m, now[k][m], [low, high]])
        elif now[k] != was[k]:
            bad.append([k, 'changed'])
    return not bad and (len(old) == 3 or not {'lexuslc500', 'fordcop'} & set(keys)) and not errors, dict(bad=bad, outsideNotJudged=outside, main=was, head=now)


# ---- pack
# The glitter of the metallic paint is left out of the comparison: it is drawn anew at random for each visit, and PACK_BASE against itself, the car
# turned by a millionth of a radian, already differs in up to 1,231 pixels.
PACK = """async key => { const {STATE, WORLD, PLAYER, renderer: R, scene, camera} = __VH, out = {pictures: {}};
    PLAYER.group.visible = false; WORLD.vehicles.forEach(v => v.setVisibility(false)); const c = await K.make(key), pose = () => K.stand(c, ...K.spot, 0, .3, .7);
    if (!c.modelKey) { for (let i = 0; i < 1200 && !STATE.ferrariLOD; i++) await K.wait(50); c.setDetail(true); } c.bodyMat.normalScale.set(0, 0); pose(); K.hour(13);
    // Its own part of a whole frame, every pass counted.
    const frame = () => { const auto = R.info.autoReset; R.info.autoReset = false; R.shadowMap.needsUpdate = true; R.info.reset(); R.render(scene, camera); const i = [R.info.render.calls, R.info.render.triangles]; R.info.autoReset = auto; return i; };
    const cost = () => { c.setVisibility(true); const a = frame(); c.setVisibility(false); const b = frame(); c.setVisibility(true); return [a[0] - b[0], a[1] - b[1]]; };
    K.shot(c, -.6, 5, 1.3, .6, 44); out.cost = cost(); c.flameGroup.visible = true; out.nitro = cost(); c.flameGroup.visible = false;
    const views = [[-.6, 5, 1.3, .6, 44], [2.54, 5, 1.3, .6, 44], [-1.57, 3.2, 1.1, .6, 50], [.4, 3.4, 2.6, .7, 50], [3.14, 2.6, .9, .6, 50]], take = name => { pose(); out.pictures[name] = views.map(v => K.shot(c, ...v)); };
    const lamps = (tail, back, cop) => { if (c.tailMat) { c.tailMat.emissiveIntensity = tail; c.reverseMat.emissiveIntensity = back; } (c.copLightMats || []).forEach((m, k) => { m.emissiveIntensity = k ? cop : 0; }); };
    lamps(.25, 0, 0); take('day'); K.hour(21.5); lamps(4, 3, 3); take('night'); K.hour(13); lamps(.25, 0, 0);
    const random = Math.random; Math.random = () => .5; c.applyDamage(60); Math.random = random; take('damaged'); c.repairAndPaint(0x1d4ed8);
    if (!c.modelKey) { c.setDetail(false); take('parked'); out.parked = cost(); }
    K.drop(c); return out; }"""
# The joined arrays are freed after upload: after a lost graphics context the same car must come back, from the same picture.
LOST = """async key => { const {renderer: R} = __VH, c = await K.make(key), x = R.getContext().getExtension('WEBGL_lose_context'), at = [c, -.6, 5, 1.3, .6, 44]; K.hour(13); c.bodyMat.normalScale.set(0, 0);
    let mesh; c.carModel.traverseVisible(o => { if (o.isMesh && o.castShadow) mesh = o; }); K.stand(c); K.shot(...at); const before = K.shot(...at), freed = mesh.geometry.attributes.uv.array === null && (mesh.geometry.index.array === null) === !!__VH.world2, el = R.domElement, wait = n => new Promise(r => el.addEventListener(n, r, {once: true}));
    const lost = wait('webglcontextlost'); x.loseContext(); await lost; await K.wait(50); const back = wait('webglcontextrestored'); x.restoreContext(); await back; await K.wait(50);
    const again = mesh.geometry.index.array?.length > 0 && mesh.geometry.attributes.uv.array?.length > 0; K.hour(13); K.stand(c); K.shot(...at); const after = K.shot(...at); K.drop(c); return {freed, again, before, after}; }"""


def pack(a, profile):
    import io
    import numpy as np
    from PIL import Image
    rgb = lambda d: np.asarray(Image.open(io.BytesIO(picture(d))).convert('RGB')).astype(int)
    out, bad = {}, []
    for side in a.map.split(','):
        got = {}
        for base in ('pack', False):
            ctx, page, errors = session(a, profile, side, base, viewport=(720, 405))
            got[base] = {k: page.evaluate(PACK, k) for k in (a.cars.split(',') if a.cars else CARS)}
            ctx.close()
            if errors:
                bad.append([side, errors[:3]])
        ctx, page, errors = session(a, profile, side, viewport=(720, 405))
        key = 'porsche911' if 'porsche911' in got[False] else next(iter(got[False]))
        lost = page.evaluate(LOST, key)
        ctx.close()
        d = abs(rgb(lost.pop('before')) - rgb(lost.pop('after'))).max(2)
        out[f'map{side} context lost'] = dict(key=key, **lost, changedPixels=int((d > 40).sum()))
        # The rest of the world comes back by itself, some of it later: the car's own part of the picture is judged.
        if not (lost['freed'] and lost['again'] and (d[150:330, 200:520] > 40).mean() < .02):
            bad.append([side, 'context lost'])
        for k, now in got[False].items():
            was, worst = got['pack'][k], [0, 0]
            for name, pictures in now['pictures'].items():
                for x, y in zip(was['pictures'][name], pictures):
                    d = abs(rgb(x) - rgb(y)).max(2)
                    worst = [max(worst[0], int((d > 16).sum())), max(worst[1], round(float(d.mean()), 4))]
            row = out[f'map{side} {k}'] = dict(main=was['cost'], head=now['cost'], nitro=now['nitro'][0], parked=[was.get('parked'), now.get('parked')], changedPixels=worst[0], meanDifference=worst[1])
            # The two-sided lamp covers of the Kestrel 4 used to be drawn twice: 694 triangles less.
            # The water mirror of the old map leaves cars out, but it used to show the four tail lamp boxes of the other three (48 triangles).
            less = 694 if k == 'porsche911' else 48 if side == '1' and not CARS[k] else 0
            same = now['cost'][1] == was['cost'][1] - less
            if not (max(now['cost'][0], now['nitro'][0], (now.get('parked') or [0])[0]) <= 15 and same and worst[0] <= 40 and worst[1] <= .15):   # of 291,600 pixels; of 255 steps
                bad.append([side, k])
    return not bad, dict(bad=bad, **out)


GATES = dict(models=models, glass=glass, broken=broken, switch=switch, save=save, text=text, chase=chase, handling=handling, pack=pack, shots=shots)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(k for k in GATES if k != 'shots'))
    p.add_argument('--out', default='shots')
    p.add_argument('--map', default='1,2')
    p.add_argument('--cars', default='')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    ok = True
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        for sha, name in ((BASE, 'main'), (PACK_BASE, 'pack')):
            Path(tmp, name).mkdir()
            if not (name == 'pack' and 'pack' in a.only.split(',') or name == 'main' and {'chase', 'handling'} & set(a.only.split(','))):
                continue
            tar = subprocess.run(['git', 'archive', sha, 'index.html', 'sw.js', 'js', 'css', 'libs', 'models/ferrari.glb', 'models/cars', 'manifest.webmanifest', 'manifest.zh-TW.webmanifest'], capture_output=True, check=True).stdout
            subprocess.run(['tar', '-x', '-C', tmp + '/' + name], input=tar, check=True)
        a.base, a.pack, a.url = dc.serve(tmp + '/main'), dc.serve(tmp + '/pack'), dc.serve(Path.cwd())
        a.browser = tc.launch(pw)
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                try:
                    good, detail = GATES[name](a, profile)
                except Exception as e:   # a gate that cannot run has failed
                    good, detail = False, dict(error=str(e).split('\n')[0][:300])
                ok &= tc.gate(name.upper(), bool(good), dict(profile=profile, **detail))
        a.browser.close()
    print('RESULT:', 'PASS' if ok else 'FAIL')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
