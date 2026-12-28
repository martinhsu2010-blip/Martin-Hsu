"""T-052 stage 1: browser gates of the coast (?coast=1). What needs no browser: coast_check.mjs (Node).
Run at the repository root, Playwright 1.55.0. Software renderer: frame times are only compared with each other.

cb1   flag off: files, terrain, water, floors, roads, minimap, draw calls, heap objects and pictures as BASE (main) (--part).
cb2   on foot and by car: promenade, dunes, sand, water and back; along the wet sand; what stops a car and what flies (--part).
cb3   people: on the sand, none in the sea, by day and at night, each on the floor or on what carries them.
cb4   waves: the picture moves with the time and stands still without it; no black, non-finite or flickering frame (--part).
cb5   draw calls and triangles of coast_views.json, people included, main beside branch (--part, --query, PROFILE).
cb6   leaving and coming back gives back every geometry, texture and body.
shots pictures of the views, noon, sunset and night, main beside branch, into --out (--view, --part).
Stage 2, the other beaches (?shores=1; coast_shores.json), --part over the beaches, --view for some of them:
cb7   flag off, and ?coast=0: files, world and pictures as main.
cb8   on foot and by car from the land over the sand to the water on every beach; what stops a car and what flies.
cb9   people on every beach by day and night, none in the sea.
cb10  waves on every beach: they move with the time and stand still without it.
cb11  draw calls and triangles of every beach and away from the coast, main beside branch; --time: frame times too.
cb12  beaches that come and go give everything back; what it costs to make one.
pictures  the views of every beach, noon, sunset, night, main beside branch, into --out.
Usage: python3 tools/world2/coast_check.py [--only cb2,cb3] [--part 0/4] [PROFILE ...]   (default PHONE_MED)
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
import westcoast_check as w

t, VIEWS = w.t, json.loads((Path(__file__).parent / 'coast_views.json').read_text())
CITY, FLAG = '?world=2&west=1&people=1', '?world=2&west=1&people=1&coast=1'
# Beach views: draws, triangles. Away from the coast: no more than this over main.
LIMIT = dict(PHONE_LOW=(110, 320000), PHONE_MED=(110, 700000), TABLET_MED=(110, 800000), DESKTOP_HIGH=(10 ** 6, 10 ** 9))
AWAY = (4, 30000)

TOOLS = """(() => {
    const {world2: w, PLAYER, camera, renderer, scene} = __VH, B = PLAYER.body.position, K = window.K = {};
    K.sun = null; scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) K.sun = o; });
    // The budgets are for the scene without the player's car.
    K.cars = []; for (const v of __VH.WORLD.vehicles) for (const o of [v.chassisGroup, ...(v.wheels || []).map(q => q.mesh || q.group || q), ...(v.wheelMeshes || [])]) if (o?.isObject3D) K.cars.push(o);
    K.bare = () => { for (const o of K.cars) o.visible = false; };
    // The player stands at the eye, the shadows round it as in the game; people: until the streets and the sand are full.
    K.at = async (v, people = true) => { let grown = performance.now(), most = 0; const [x, , z] = v.p, put = () => { B.x = x; B.z = z; B.y = C.floor(x, z) + 1.22; }; put(); await C.view(C.eye(v)); const Q = w.people, t0 = performance.now();
        const hour = __VH.STATE.timeOfDay; if (people && Q?.crowd && K.hour !== hour) { for (const p of [...Q.crowd.people]) Q.crowd.remove(p); w.update(B.x, B.z, 1 / 30); Q.crowd?.fill(Q.stats.wanted); } K.hour = hour;
        if (people && Q) while (performance.now() - t0 < 30000) { put(); w.update(B.x, B.z, 1 / 30); Q.attach(renderer, camera); const k = Q.city; if (k?.state === 'ready' && !k.order.length && Q.stats.inside >= Q.stats.wanted * 0.8 || !k && performance.now() - t0 > 4000) break; if (Q.stats.inside > most || k?.state !== 'ready') { most = Q.stats.inside; grown = performance.now(); } else if (performance.now() - grown > (most ? 2500 : 12000)) break; await C.wait(2); }
        for (let i = 0; i < 20; i++) { put(); w.update(B.x, B.z, 1 / 30); Q?.attach(renderer, camera); } await C.view(C.eye(v)); K.light(v); S.draw(); };
    K.light = v => { const L = K.sun; if (!L) return; const d = L.position.clone().sub(L.target.position); L.target.position.set(v.p[0], 0, v.p[2]); L.position.copy(L.target.position).add(d); L.target.updateMatrixWorld(); L.updateMatrixWorld(); };
    K.shot = (q = 0.9) => { S.draw(); return document.getElementById('game-canvas').toDataURL('image/jpeg', q); };
    // The picture as numbers, w x h.
    const c2 = document.createElement('canvas'), g2 = c2.getContext('2d', {willReadFrequently: true}); K.pixels = (W = 240, H = 111) => { S.draw(); c2.width = W; c2.height = H; g2.drawImage(document.getElementById('game-canvas'), 0, 0, W, H); return g2.getImageData(0, 0, W, H).data; };
    K.apart = (a, b, y0 = 0, y1 = 1) => { const n = a.length / 4, i0 = Math.floor(n * y0), i1 = Math.floor(n * y1); let s = 0, many = 0; for (let i = i0; i < i1; i++) { const d = Math.abs(a[i * 4] - b[i * 4]) + Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - b[i * 4 + 2]); s += d; if (d > 24) many++; } return [+(s / 3 / (i1 - i0)).toFixed(3), +(many / (i1 - i0)).toFixed(4)]; };
    scene.traverse(o => { const q = o.material?.uniforms?.uTime; if (q && o.name && /sea/i.test(o.name) && !K.time) K.time = q; });
})()"""


def session(a, profile, query=FLAG, viewport=(480, 222), main=False):
    ctx, page, errors, cdp = t.session(a, profile, query, viewport=viewport, main=main)
    page.evaluate(TOOLS)
    return ctx, page, errors, cdp


# Every clock of a shader stands still, so that two pages draw the same picture.
SAME = """async views => { const out = {}, still = () => { __VH.scene.traverse(o => { for (const m of [o.material].flat()) for (const k in m?.uniforms || {}) if (/time|clock|drift/i.test(k) && typeof m.uniforms[k].value === 'number') m.uniforms[k].value = 40; }); __VH.STATE.time = 40; for (const p of S.composer?.passes || []) for (const k in p.uniforms || {}) if (/time/i.test(k) && typeof p.uniforms[k].value === 'number') p.uniforms[k].value = 40; }; for (const [n, v] of views) for (const h of [13, 21.5]) { C.hour(h); await K.at(v, false); still(); const c = C.count(); still(); const p = K.pixels(); let x = ''; for (let i = 0; i < p.length; i++) if (i % 4 < 3) x += String.fromCharCode(p[i]); out[n + ' ' + h] = [c, btoa(x)]; } return out; }"""
GRAIN = (1.0, 0.01)      # two pages of main differ as well (grain, clouds): mean of 255, share of pixels off by more than 24


def apart(a, b):
    a, b = base64.b64decode(a), base64.b64decode(b)
    d = [abs(x - y) for x, y in zip(a, b)]
    return round(sum(d) / len(d), 3), round(sum(d[i] + d[i + 1] + d[i + 2] > 24 for i in range(0, len(d), 3)) / (len(d) / 3), 4)


def cb1(a, profile):
    part, parts = map(int, a.part.split('/'))
    pairs, rows, files, wrong, errors, pictures = [('?world=2&west=1', 'west'), ('?world=2&west=1&coast=0', 'coast0'), ('?coast=0', 'default')][part::parts], {}, {}, [], [], {}
    for query, name in pairs:
        for main in (False, True):
            seen, new = [], a.browser.new_context

            def patched(**kw):
                c = new(**kw)
                c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
                return c
            a.browser.new_context = patched
            try:
                ctx, page, more, _ = t.session(a, profile, query.replace('&coast=0', '') if main else query, help=False, main=main)
                rows[name, main] = dict(**page.evaluate(w.STATE), files=len(set(seen)))
                errors += more
            finally:
                a.browser.new_context = new
            ctx.close()
            files[name + (' main' if main else '')] = sum('/coast/' in u for u in seen)
            if name == 'west':      # the city's own tools want the page before anything has moved in it
                ctx, page, more, _ = session(a, profile, query, main=main)
                pictures[main] = page.evaluate(SAME, [[n, v] for n, v in VIEWS.items() if v.get('ref') or 'air' in n])
                errors += more
                ctx.close()
        wrong += [(name, k, rows[name, False][k], rows[name, True][k]) for k in rows[name, True] if rows[name, False][k] != rows[name, True][k]]
    off = {k: apart(pictures[False][k][1], v[1]) for k, v in pictures.get(True, {}).items()}
    wrong += [('picture', k, pictures[False][k][0], pictures[True][k][0], q) for k, q in off.items() if pictures[False][k][0] != pictures[True][k][0] or q[0] > GRAIN[0] or q[1] > GRAIN[1]]
    return not wrong and not any(files.values()) and not errors, dict(part=a.part, compared=[n for _, n in pairs], values=len(next(iter(rows.values()))), pictures=off, different=[q[:2] for q in wrong], sample=wrong[:3], coastFilesLoaded=files, errors=errors[:3])


MOVES = """async ([part, parts]) => {
    const {world2: w, INPUT, PLAYER} = __VH, L = await import('/js/world2/westcoast/land.js'), G = await import('/js/world2/coast/golden.js'), S = w.west.coast.shore, D = G.layout(), kit = w.west.coast.kit, b = H.b, P = PLAYER.body.position, out = {foot: 0, rides: 0, low: 9, gap: 0, flown: 0, stopped: 0, bad: []};
    const things = [...D.heavy.filter(p => p.k !== 'grass' && p.k !== 'shells'), ...D.light.filter(p => p.k !== 'towel')], wide = {tower: 5, bar: 7.5, net: 9, rack: 3, shower: 1.5, bin: 1.5}, free = (x, z, r) => !L.pierAt(x, z) && !L.pierAt(x, z + 4) && !L.pierAt(x, z - 4) && things.every(p => Math.hypot(p.x - x, p.z - z) > r + (wide[p.k] || 0.8)), Y = (x, z) => S.yAt(x, z);
    const rows = []; for (let z = 880; z < 1530; z += 1) { const x0 = L.sandX(z) + 1, x1 = S.waterline(z) + 2; let ok = true; for (let x = x0; x < x1 && ok; x += 0.8) ok = free(x, z, 1.9) && C.free(x, C.floor(x, z), z, 1.2); ok = ok && C.free(x0 - 2, C.floor(x0 - 2, z), z, 0.6); if (ok && (!rows.length || z - rows.at(-1) > 24)) rows.push(z); }
    const mine = rows.filter((_, i) => i % parts === part); out.rows = rows.length; if (rows.length < 6) out.bad.push(['few free rows', rows.length]);
    // On foot over dune and berm into the water and out.
    for (const z of mine) { const pts = []; for (let x = L.sandX(z) - 1; x < S.waterline(z) + 3; x += 3) pts.push([x, z]); const go = [...pts, ...pts.slice().reverse()], r = M.walk(go, C.floor(...pts[0]), null, 3500); out.foot++; out.low = Math.min(out.low, r.low); if (!r.done || r.low < -0.3) out.bad.push(['foot', z, r]); await C.wait(0); }
    // Along the wet sand.
    { const z0 = [885, 1000, 1195, 1360][part % 4], pts = []; for (let z = z0; z < z0 + 145; z += 4) if (!L.pierAt(S.waterline(z) - 3, z)) pts.push([S.waterline(z) - 3, z]); const r = M.walk(pts, Y(...pts[0]), null, 5000); out.along = r; if (!r.done || r.low < -0.3) out.bad.push(['along', r]); await C.wait(0); }
    const ST = __VH.STATE, ride = (x, z, yaw, v, far, y) => { const was = [ST.mode, ST.currentVehicle]; ST.mode = 'CAR'; ST.currentVehicle = {chassisBody: b}; M.car(x, z, yaw, v, y); let gap = 0, run = 0, slow = 99, n = 0, low = 99; const x0 = x, z0 = z, ux = Math.sin(yaw), uz = Math.cos(yaw); for (; n < 900 && run < far; n++) { INPUT.forward = Math.hypot(b.velocity.x, b.velocity.z) < v; H.step(); run = (b.position.x - x0) * ux + (b.position.z - z0) * uz; const s = Math.hypot(b.velocity.x, b.velocity.z), g = C.floor(b.position.x, b.position.z); if (n > 40) { slow = Math.min(slow, s); low = Math.min(low, H.tire() - g); gap = Math.max(gap, Math.abs(H.tire() - g)); } if (n > 90 && s < 0.4) break; } INPUT.forward = false; ST.mode = was[0]; ST.currentVehicle = was[1]; return {run: +run.toFixed(1), slow: +slow.toFixed(1), gap: +gap.toFixed(2), low: +low.toFixed(2), n, done: run >= far}; };
    // By car from the promenade over the dune to the wet sand, both ways.
    for (const z of mine) for (const dir of [1, -1]) { const a = L.sandX(z) + 3, e = S.waterline(z) - 5, far = e - a; if (far < 9) continue; const r = ride(dir > 0 ? a : e, z, dir * Math.PI / 2, 6, far); out.rides++; out.gap = Math.max(out.gap, r.gap); if (!r.done || r.low < -0.12 || r.gap > 0.6) out.bad.push(['ride', z, dir, r]); await C.wait(0); }
    // Light things give way: the car goes on, the thing has moved and lies on the sand.
    const kinds = ['umbrella', 'lounger', 'chair', 'cooler', 'bag'], light = kit.light; for (const k of kinds) { const list = light.items.filter(p => p.k === k); let r = null, p = null; for (let i = part * 7; i < list.length && !p; i++) { const q = list[i]; let ok = true; for (let u = -11; u <= 11 && ok; u++) ok = !L.pierAt(q.x, q.z + u) && D.heavy.every(o => o.k === 'grass' || o.k === 'shells' || Math.hypot(o.x - q.x, o.z - q.z - u) > 1.6 + (wide[o.k] || 0.8)) && q.x + 3 < S.waterline(q.z + u) && q.x - 3 > L.sandX(q.z + u); if (ok) p = q; } if (!p) { out.bad.push(['no free', k]); continue; } r = ride(p.x, p.z - 9, 0, 9, 17); for (let i = 0; i < 400; i++) H.step(); const o = light.loose.get(p.i); if (!r.done || !o || !o.rest || Math.hypot(o.p.x - p.x, o.p.z - p.z) < 0.5 || Math.abs(o.p.y - Y(o.p.x, o.p.z)) > 0.5) out.bad.push(['thrown', k, r, !!o, o && [o.rest, +(o.p.y - Y(o.p.x, o.p.z)).toFixed(2)]]); else out.flown++; await C.wait(0); }
    // Towers and bars do not: the car never comes through.
    for (const k of ['tower', 'bar']) for (const p of D.heavy.filter(q => q.k === k).filter((_, i) => i % parts === part)) { const c = Math.cos(p.ry), s = Math.sin(p.ry), post = k === 'tower' ? [-1.95, 2.55] : [0, 1.9], X = p.x + post[0] * c + post[1] * s, Z = p.z - post[0] * s + post[1] * c, far = k === 'tower' ? 8 : 12, r = ride(X, Z - far, 0, 8, far + 5); if (r.done) out.bad.push(['through', k, +p.x.toFixed(1), +p.z.toFixed(1), r]); else out.stopped++; await C.wait(0); }
    // A person is held off the light things: nobody stands in one.
    { const p = D.light.filter(q => q.k === 'cooler')[3 + part], r = M.walk([[p.x - 4, p.z], [p.x + 4, p.z]], Y(p.x - 4, p.z), null, 500), d = Math.hypot(r.end[0] - p.x, r.end[2] - p.z); out.held = [+d.toFixed(2), r.done]; if (d < 0.4) out.bad.push(['in the cooler', r]); }
    M.stop(); return out;
}"""


def cb2(a, profile):
    ctx, page, errors, _ = session(a, profile, '?world=2&west=1&coast=1', viewport=(320, 148))
    page.evaluate(t.MOVE)
    page.evaluate('C.enter(2010, 1060)')
    r = page.evaluate(MOVES, list(map(int, a.part.split('/'))))
    ctx.close()
    return not r['bad'] and not errors, dict(part=a.part, **r, errors=errors[:3])


FOLK = """async ([hours, near]) => {
    const {world2: w, PLAYER, renderer, camera} = __VH, L = await import('/js/world2/westcoast/land.js'), S = w.west.coast.shore, B = PLAYER.body.position, out = [], bad = [];
    for (const h of hours) { C.hour(h); const v = {p: near}; await K.at(v); const Q = w.people; let on = 0, sea = 0, off = 0, walk = 0, rest = 0, stand = 0, high = 0, most = 0; const seen = new Map();
        for (let i = 0; i < 360; i++) { B.x = near[0]; B.z = near[2]; B.y = C.floor(near[0], near[2]) + 1.22; w.update(B.x, B.z, 1 / 20); Q.attach(renderer, camera);
            if (i % 12 === 0) for (const p of Q.crowd.people) { const g = L.pierAt(p.x, p.z) ? null : S.waterline(p.z) - p.x; if (g === null || p.x < L.sandX(p.z) + 0.3 || !L.inside(p.x, p.z)) continue; seen.set(p, 1); if (g < 1.0 || S.yAt(p.x, p.z) < 0.03) { sea++; bad.push(['sea', h, p.act, +p.x.toFixed(1), +p.z.toFixed(1), +g.toFixed(2)]); } if (!p.seat && !p.fall) { const d = Math.abs(p.y - (C.floor(p.x, p.z, p.y))); most = Math.max(most, d); if (d > 0.12) { off++; bad.push(['height', h, p.act, +p.x.toFixed(1), +p.z.toFixed(1), +d.toFixed(2)]); } } }
            if (i % 60 === 0) await C.wait(1); }
        const acts = {}; for (const p of Q.crowd.people) { if (!(p.x > L.sandX(p.z) + 0.3) || L.pierAt(p.x, p.z) || !L.inside(p.x, p.z)) continue; on++; const k = p.mode === 'walk' ? 'walk' : p.act || p.mode || 'stand'; acts[k] = (acts[k] || 0) + 1; }
        out.push({hour: h, inside: Q.stats.inside, wanted: Q.stats.wanted, onTheSand: on, followed: seen.size, inTheSea: sea, offTheFloor: off, mostOffM: +most.toFixed(3), acts}); }
    return {rows: out, bad: [bad.length, ...bad.slice(0, 6)]};
}"""


def cb3(a, profile):
    ctx, page, errors, _ = session(a, profile, viewport=(320, 148))
    r = page.evaluate(FOLK, [[13, 21.5], VIEWS['walking height']['p']])
    ctx.close()
    day, night = r['rows']
    # The sand has its share of the crowd by day, and few at night; the crowd itself scales with the profile.
    good = not r['bad'][0] and day['onTheSand'] >= 0.3 * day['wanted'] and 1 <= night['onTheSand'] <= 0.4 * day['onTheSand'] and len(day['acts']) >= 5
    return good and not errors, dict(**r, errors=errors[:3])


WAVE = """async ([part, parts]) => {
    const {world2: w, renderer} = __VH, out = {still: [], move: [], frames: 0}, bad = [], {shore} = w.west.coast, {runUp} = await import('/js/world2/coast/shore.js'), views = VIEWS_.filter((_, i) => i % parts === part);
    for (const [n, v] of views) for (const h of [13, 18.6, 21.5]) { C.hour(h); await K.at(v, false); let last = null, mean = 0; const T = 50 + h, shot = q => { K.time.value = q; return new Uint8ClampedArray(K.pixels()); };
        const a = shot(T), b = shot(T), c = shot(T + 1.5), still = K.apart(a, b), move = K.apart(a, c), next = []; for (let k = 0; k < 8; k++) { const p = shot(T + k / 30); if (last) next.push(K.apart(last, p)[0]); last = p; let dark = 0; mean = 0; for (let i = 0; i < p.length; i += 4) { mean += p[i] + p[i + 1] + p[i + 2]; if (p[i] + p[i + 1] + p[i + 2] === 0) dark++; } mean /= p.length * 0.75; out.frames++; if (dark / (p.length / 4) > 0.02) bad.push(['black', n, h, +(dark / p.length * 4).toFixed(3)]); }
        out.still.push(still[0]); out.move.push([n, h, ...move, +Math.max(...next).toFixed(2), +mean.toFixed(1)]); if (still[0] > 0.02) bad.push(['stands not still', n, h, still]); if (/swash|waterline/.test(n) && move[1] < (h > 20 ? 0.002 : 0.02)) bad.push(['no motion', n, h, move]); if (Math.max(...next) > 3) bad.push(['flicker', n, h, next]); }
    // The line of the water runs up and back, a few metres, slower back than up.
    const z = 1022, line = []; for (let q = 0; q < 7.5; q += 0.05) line.push(runUp(z, q)); out.runUp = [Math.min(...line), Math.max(...line)].map(v => +v.toFixed(2)); if (out.runUp[1] - out.runUp[0] < 2) bad.push(['run-up', out.runUp]);
    return {...out, bad};
}"""


def cb4(a, profile):
    ctx, page, errors, _ = session(a, profile, '?world=2&west=1&coast=1', viewport=(480, 222))
    r = page.evaluate(WAVE.replace('VIEWS_', json.dumps([[n, v] for n, v in VIEWS.items() if not v.get('away')])), list(map(int, a.part.split('/'))))
    ctx.close()
    r['still'] = max(r['still'], default=0)
    return not r['bad'] and not errors, dict(part=a.part, **r, errors=errors[:3])


# Away from the coast the other cities go on loading for a while: counted when two looks 8 s apart agree.
COUNT = """async ([views, hours]) => { const out = []; for (const [n, v] of views) for (const h of hours) { C.hour(h); await K.at(v); K.bare(); let c = C.count(); if (v.away) for (const t0 = performance.now(); performance.now() - t0 < 60000;) { const t1 = performance.now(); while (performance.now() - t1 < 8000) { __VH.world2.update(v.p[0], v.p[2], 1 / 30); await C.wait(5); } await K.at(v); K.bare(); const d = C.count(), same = Math.abs(d[0] - c[0]) < 3 && Math.abs(d[1] - c[1]) < 9000; c = d; if (same) break; } const s = __VH.world2.people?.stats; out.push([n, h, ...c, s?.inside ?? 0, s?.draws ?? 0, Math.round(s?.triangles ?? 0)]); } return [out, K.cars.length]; }"""


def cb5(a, profile):
    part, parts = map(int, a.part.split('/'))
    views, hours, got, errors = [[n, v] for n, v in VIEWS.items() if a.view in n][part::parts], [float(h) for h in a.hours.split(',')], {}, []
    for main in (True, False):
        query = a.query + ('' if main else ('&' if a.query else '?') + 'coast=1')
        ctx, page, more, _ = session(a, profile, query, viewport=(844, 390), main=main)
        got[main], cars = page.evaluate(COUNT, [views, hours])
        errors += more
        ctx.close()
    calls, triangles = LIMIT[profile]
    rows, over = [], []
    for m, b in zip(got[True], got[False]):
        away = VIEWS[m[0]].get('away')
        rows.append(dict(view=m[0], hour=m[1], main=m[2:4], branch=b[2:4], people=[m[4], b[4]]))
        # People come and go: away from the coast they are left out of the comparison.
        if (b[2] - b[5] - m[2] + m[5] > AWAY[0] or b[3] - b[6] - m[3] + m[6] > AWAY[1]) if away else (b[2] > calls or b[3] > triangles):
            over.append(rows[-1])
        if away:
            rows[-1]['more'] = [b[2] - b[5] - m[2] + m[5], b[3] - b[6] - m[3] + m[6]]
    return not over and cars > 0 and not errors, dict(part=a.part, query=a.query, carsLeftOut=cars, limit=[calls, triangles], awayLimit=AWAY, over=over, rows=rows, errors=errors[:3])


LEAK = """async n => { const {world2: w, renderer, physicsWorld, scene} = __VH, out = []; for (let i = 0; i < n; i++) { await C.enter(2010, 1060); await K.at({p: [2010, 2, 1060, 2050, 0, 1040]}, false); const on = [w.west.coast.stats.ready, scene.children.some(o => o.name === 'W2 coast')]; await C.leave(); S.draw(); await C.wait(60); S.draw(); let k = 0; scene.traverse(() => k++); out.push([...on, scene.children.some(o => o.name === 'W2 coast'), renderer.info.memory.geometries, renderer.info.memory.textures, physicsWorld.bodies.length, k]); } return out; }"""


def cb6(a, profile):
    ctx, page, errors, _ = session(a, profile, '?world=2&west=1&coast=1', viewport=(320, 148))
    r = page.evaluate(LEAK, 4)
    ctx.close()
    return all(q[0] and q[1] and not q[2] for q in r) and r[1][3:] == r[2][3:] == r[3][3:] and not errors, dict(rounds=r, note='ready, in the scene, left behind; geometries, textures, bodies, objects', errors=errors[:3])


def shots(a, profile):
    out, (part, parts) = Path(a.out), map(int, a.part.split('/'))
    out.mkdir(parents=True, exist_ok=True)
    n, bad = 0, []
    for main in (False, True):
        ctx, page, errors, _ = session(a, profile, CITY if main else FLAG, viewport=(960, 540), main=main)
        for name, v in [(k, v) for k, v in VIEWS.items() if a.view in k and (a.view or v.get('ref'))][part::parts]:
            for tag, hour in (('noon', 13), ('sunset', 18.6), ('night', 21.5)):
                data = page.evaluate('async ([v, h]) => { C.hour(h); await K.at(v); return K.shot(); }', [v, hour])
                (out / f"{name.replace(' ', '-').replace(':', '')}-{tag}-{'main' if main else 'branch'}.jpg").write_bytes(base64.b64decode(data.split(',')[1]))
                n += 1
        bad += errors
        ctx.close()
    return not bad, dict(shots=n, errors=bad[:3])


# ---- stage 2: every other beach (?shores=1), views and addresses in coast_shores.json; each group of beaches with the cities it needs.
SHORES = json.loads((Path(__file__).parent / 'coast_shores.json').read_text())
# The helpers of the cities' checks, for any address.
ANY = """(() => {
    const {world2: w, camera, PLAYER, renderer, STATE, skyAtHour, applySkyParams} = __VH, C = window.C = {};
    C.towns = ['cbd', 'old', 'bay', 'resort', 'tokyo', 'west', 'forest', 'north', 'east', 'grow', 'uptown', 'shores'].map(k => w[k]).filter(q => q && 'state' in q);
    C.hour = h => { STATE.timeOfDay = h; applySkyParams(skyAtHour(h)); };
    C.wait = ms => new Promise(r => setTimeout(r, ms));
    C.set = v => { PLAYER.body.position.set(v[0], v[1] - 1.55, v[2]); PLAYER.group.visible = false; camera.position.set(v[0], v[1], v[2]); camera.lookAt(v[3], v[4], v[5]); camera.updateMatrixWorld(true); };
    C.settled = () => C.towns.every(q => q.state === 'idle' || q.settled !== false && q.state !== 'loading');
    C.until = async test => { const t0 = performance.now(); while (!test() && performance.now() - t0 < 400000) { const p = PLAYER.body.position; w.update(p.x, p.z, 1 / 60); S.draw(); await C.wait(5); } if (!test()) throw Error('timeout: ' + C.towns.map(q => q.state + q.settled)); };
    C.view = async v => { C.set(v); w.update(v[0], v[2], 1 / 60); C.set(v); S.draw(); await C.until(() => { C.set(v); return C.settled(); }); C.set(v); w.update(v[0], v[2], 0); C.set(v); };
    C.count = () => { const i = renderer.info; i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; };
    C.floor = (x, z, y) => w.deckHeightAt(x, z, y) ?? w.heightAt(x, z);
    C.eye = v => [v.p[0], Math.max(0, C.floor(v.p[0], v.p[2])) + v.p[1], v.p[2], v.p[3], C.floor(v.p[3], v.p[5]) + v.p[4], v.p[5]];
    C.ms = (n = 7) => { const gl = renderer.getContext(), px = new Uint8Array(4), T = []; for (let i = 0; i < n; i++) { const t0 = performance.now(); S.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push(performance.now() - t0); } return +T.sort((a, b) => a - b)[n >> 1].toFixed(1); };
})()"""


def anywhere(a, profile, query, viewport=(480, 222), main=False):
    ctx, page, errors, cdp = t.session(a, profile, query, viewport=viewport, main=main, help=False)
    page.evaluate(ANY)
    page.evaluate(TOOLS)
    return ctx, page, errors, cdp


def beaches(a, sandy=False):
    """The beaches of this part (--part, --view), those of one address together: [(address, [(name, beach), ...]), ...]."""
    part, parts = map(int, a.part.split('/'))
    names = [k for k in SHORES['beaches'] if a.view in k and not (sandy and k.startswith('Palm'))]
    groups = {}
    for k in names[part::parts]:
        groups.setdefault(SHORES['queries'][SHORES['beaches'][k]['query']], []).append((k, SHORES['beaches'][k]))
    return list(groups.items())


def each(a, profile, script, sandy=False, people=True, viewport=(320, 148), move=False):
    out, errors = {}, []
    for query, group in beaches(a, sandy):
        ctx, page, more, _ = anywhere(a, profile, query + ('&people=1' if people else '') + '&shores=1', viewport)
        if move:
            page.evaluate(t.MOVE)
        for name, beach in group:
            out[name] = page.evaluate(script, beach)
        errors += more
        ctx.close()
    return out, errors


def cb7(a, profile):
    """Flag off: every number of the world and the pictures of the beaches as on main; ?coast=0 turns stage 2 off as well."""
    part, parts = map(int, a.part.split('/'))
    wrong, files, errors, apart_, counted = [], {}, [], {}, 0
    for query, name in [('?world=2', 'island'), ('?world=2&bay=1', 'bay'), ('?world=2&resort=1', 'resort'), ('?world=2&west=1&coast=1', 'stage 1'), ('?world=2&bay=1&resort=1&shores=1&coast=0', 'coast=0'), ('', 'default')][part::parts]:
        rows, pictures = {}, {}
        for main in (False, True):
            seen, new = [], a.browser.new_context

            def patched(**kw):
                c = new(**kw)
                c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
                return c
            a.browser.new_context = patched
            address = query.replace('&shores=1&coast=0', '') if main else query
            try:
                ctx, page, more, _ = t.session(a, profile, address, help=False, main=main)
                rows[main] = dict(**page.evaluate(w.STATE), files=len(set(seen)))
                errors += more
            finally:
                a.browser.new_context = new
            ctx.close()
            files[name + (' main' if main else '')] = sorted({u.split('/coast/')[1] for u in seen if '/coast/' in u})
            views = [[k, b['views']['walking height']] for k, b in SHORES['beaches'].items() if b['query'] == name]
            if name == 'stage 1':      # Golden Shore itself, as it is by default
                views = [[k, v['p']] for k, v in VIEWS.items() if not v.get('away')][:4]
            if views:
                ctx, page, more, _ = anywhere(a, profile, address, main=main)
                pictures[main] = page.evaluate(SAME, [[k, dict(p=v)] for k, v in views])
                errors += more
                ctx.close()
        counted = len(rows[True])
        wrong += [(name, k, rows[False][k], rows[True][k]) for k in rows[True] if rows[False][k] != rows[True][k]]
        if files[name] != files[name + ' main']:
            wrong.append((name, 'files', files[name], files[name + ' main']))
        for k, v in pictures.get(True, {}).items():
            q = apart_[k] = apart(pictures[False][k][1], v[1])
            if pictures[False][k][0] != v[0] or q[0] > GRAIN[0] or q[1] > GRAIN[1]:
                wrong.append((name, 'picture', k, pictures[False][k][0], v[0], q))
    return not wrong and not errors, dict(part=a.part, values=counted, pictures=apart_, coastFiles=files, wrong=wrong[:4], errors=errors[:3])


# On foot from the land over the sand into the water and out; by car from the land to the wet sand; what stops it and what flies.
SANDS = """async beach => {
    const {world2: w, INPUT} = __VH, F = await import('/js/world2/coast/frame.js'), b = H.b, out = {foot: 0, rides: 0, low: 9, gap: 0, flown: 0, stopped: 0}, bad = [], mid = (beach.from + beach.to) / 2, at = (s, a) => F.place(s, a, [0, 0]), all = w.shores.list.filter(q => q.strand.a0 >= beach.from && q.strand.a1 <= beach.to);
    const near = async a => { const [x, z] = at(-8, a); await C.view([x, C.floor(x, z) + 1.7, z, x + 1, 1, z]); }, of = a => all.find(q => a >= q.strand.a0 && a < q.strand.a1);
    // Whether a row of the beach is free of things, not under a road on a bridge, and free of what the city has there.
    const clear = (a, from, to, r) => { const S = of(a)?.S; if (!S) return false; const k = of(a); for (let s = from; s <= to; s += 1) { const [x, z] = at(s, a); if ([-2, 0, 2].some(e => w.deckHeightAt(x + e, z) !== null && w.deckHeightAt(x + e, z) > w.heightAt(x + e, z) + 1)) return false; for (let i = 0; i < k.things.length; i += 3) if (Math.hypot(k.things[i] - x, k.things[i + 1] - z) < r + k.things[i + 2]) return false; for (const p of k.items) if (p.k !== 'towel' && Math.hypot(p.x - x, p.z - z) < r + 0.9) return false; for (const g of [...k.spots, ...(w.bay?.spots || []), ...(w.resort?.spots || [])]) for (let i = 0; i < g.items.length; i += 7) if (Math.hypot(g.items[i] - x, g.items[i + 2] - z) < r + Math.hypot(g.items[i + 3], g.items[i + 5]) && g.items[i + 1] + g.items[i + 4] > C.floor(x, z) + 0.2 && g.items[i + 1] - g.items[i + 4] < C.floor(x, z) + 2) return false; } return true; };
    const ride = (from, to, v, limit = 700) => { const [x, z] = from, dx = to[0] - x, dz = to[1] - z, far = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), ST = __VH.STATE, was = [ST.mode, ST.currentVehicle]; ST.mode = 'CAR'; ST.currentVehicle = {chassisBody: b}; M.car(x, z, yaw, v); let run = 0, gap = 0, n = 0; for (; n < limit && run < far; n++) { INPUT.forward = Math.hypot(b.velocity.x, b.velocity.z) < v; b.quaternion.setFromEuler(0, yaw, 0); b.angularVelocity.setZero(); H.step(); w.shores.update(b.position.x, b.position.z, b.position.x, b.position.z, false, 1 / 60); run = ((b.position.x - x) * dx + (b.position.z - z) * dz) / far; if (n > 40) gap = Math.max(gap, Math.abs(H.tire() - C.floor(b.position.x, b.position.z, b.position.y))); } M.stop(); ST.mode = was[0]; ST.currentVehicle = was[1]; const hit = run >= far ? 0 : __VH.physicsWorld.contacts.filter(c => c.bi === b || c.bj === b).map(c => { const o = c.bi === b ? c.bj : c.bi; return [o.mass, ...[o.position.x, o.position.y, o.position.z, b.position.x, b.position.z].map(v => +v.toFixed(1)), o.shapes.length]; }).slice(0, 2); return {hit, done: run >= far, gap: +gap.toFixed(2), run: +run.toFixed(1), far: +far.toFixed(1)}; };
    const step = (beach.to - beach.from) / 5, rows = []; for (let k = 0; k < 5; k++) { await near(beach.from + (k + 0.5) * step); for (let q = 0; q < step * 0.9; q += 1.5) { const a = beach.from + k * step + 4 + q, S = of(a)?.S; if (!S || S.waterline(a) - S.innerAt(a) < 9 || !clear(a, S.innerAt(a) + 0.5, S.waterline(a) + 2, 1.3)) continue; rows.push(a);
        const inner = S.innerAt(a) + (S.strand.wall ? 3.4 : S.strand.city === 'resort' ? 1.5 : -8), W = S.waterline(a), pts = []; for (let s = inner; s < W + 3; s += 3) pts.push(at(s, a)); const r = M.walk([...pts, ...pts.slice().reverse()], C.floor(...pts[0]), null, 2600); out.foot++; out.low = Math.min(out.low, r.low); if (!r.done || r.low < -0.3) bad.push(['foot', +a.toFixed(1), r]);
        const i2 = inner + (S.strand.wall ? 4 : 1.5), e = W - 5; if (e - i2 > (S.strand.city ? 4.5 : 7)) for (const [p, q] of [[at(i2, a), at(e, a)], [at(e, a), at(i2, a)]]) { const d = ride(p, q, 6); out.rides++; out.gap = Math.max(out.gap, d.gap); if (!d.done || d.gap > 0.6) bad.push(['ride', +a.toFixed(1), d]); } break; } }
    out.rows = rows.length; if (rows.length < Math.min(3, Math.floor((beach.to - beach.from) / 44))) bad.push(['few free rows', rows.length]);
    // A light thing gives way and lies on the sand afterwards; a tower does not.
    let tried = 0; for (const k of all) { const light = k.kit?.light; if (!light) continue; for (const p of k.items.filter(q => q.k === 'cooler' || q.k === 'chair')) { if (tried > 1) break; const a = p.a, i = k.items.indexOf(p); await near(a); const e = [Math.cos(p.ry), -Math.sin(p.ry)], A = [p.x - e[0] * 7, p.z - e[1] * 7], B2 = [p.x + e[0] * 5, p.z + e[1] * 5]; if (w.shores.over(...A) === null || w.shores.over(...B2) === null || k.spots.some(s => { for (let j = 0; j < s.items.length; j += 7) for (let u = -8; u <= 7; u++) if (Math.hypot(s.items[j] - p.x - e[0] * u, s.items[j + 2] - p.z - e[1] * u) < 2 + Math.hypot(s.items[j + 3], s.items[j + 5])) return true; return false; })) continue; tried++; ride(A, B2, 8, 300); for (let n = 0; n < 200; n++) light.fly(1 / 40); if (light.gone(i)) out.flown++; else bad.push(['not moved', p.k, +a.toFixed(1)]); } if (tried > 1) break; }
    for (const k of all) for (const s of k.spots) for (let j = 0; j < s.items.length && out.stopped < 1; j += 7) if (s.items[j + 1] + s.items[j + 4] > 1.4 && s.items[j + 1] - s.items[j + 4] < 0.6 && s.items[j + 4] > 0.5) { const [x, z] = [s.items[j], s.items[j + 2]], r = [0, 0]; if (!F.solve(x, z, Math.round(F.iOf(mid)), r) && !k.S.find(x, z, r)) continue; k.S.find(x, z, r); const n = F.toSea(r[1], [0, 0]), A = [x - n[1] * 9, z + n[0] * 9], B2 = [x + n[1] * 6, z - n[0] * 6]; if (w.shores.over(...A) === null || w.shores.over(...B2) === null) continue; await near(r[1]); const d = ride(A, B2, 8, 360); out.stopped++; if (d.done) bad.push(['through', d, x, z]); }
    M.stop(); return {...out, bad: [bad.length, ...bad.slice(0, 4)]};
}"""


def cb8(a, profile):
    rows, errors = each(a, profile, SANDS, sandy=True, people=False, move=True)
    return all(not r['bad'][0] for r in rows.values()) and not errors, dict(part=a.part, **rows, errors=errors[:3])


CROWD = """async beach => {
    const {world2: w, PLAYER, renderer, camera} = __VH, B = PLAYER.body.position, near = beach.views['walking height'], out = {}, bad = [];
    for (const h of [13, 21.5]) { C.hour(h); await K.at({p: near}); const Q = w.people, seen = new Set(); let sea = 0, off = 0, most = 0, sum = 0, looks = 0; const acts = {};
        for (let i = 0; i < 300; i++) { B.x = near[0]; B.z = near[2]; B.y = C.floor(near[0], near[2]) + 1.22; w.update(B.x, B.z, 1 / 20); Q.attach(renderer, camera); if (i % 12 === 0) { looks++; for (const p of Q.crowd.people) { const k = w.shores.list.find(q => q.S && !q.S.bare && q.S.at(p.x, p.z) !== null); if (!k) { const u = w.waterAt?.(p.x, p.z); if (u && u.kind === 'sea' && p.y < 0.2 && !p.seat) { sea++; bad.push(['at sea', h, +p.x.toFixed(1), +p.z.toFixed(1), +p.y.toFixed(2)]); } continue; } sum++; seen.add(p); const y = k.S.at(p.x, p.z), g = -k.S.where[0]; if (p.y < y + 0.1 && (g < 1 || y < 0.03)) { sea++; bad.push(['sea', h, p.act, +p.x.toFixed(1), +p.z.toFixed(1), +g.toFixed(2)]); } if (!p.seat && !p.fall) { const d = Math.abs(p.y - C.floor(p.x, p.z, p.y)); most = Math.max(most, d); if (d > 0.14) { off++; bad.push(['height', h, +p.x.toFixed(1), +p.z.toFixed(1), +d.toFixed(2)]); } } if (i === 288) { const m = p.mode === 'walk' ? 'walk' : p.act || p.mode || 'stand'; acts[m] = (acts[m] || 0) + 1; } } } if (i % 60 === 0) await C.wait(1); }
        out[h] = {people: Q.stats.inside, wanted: Q.stats.wanted, onTheSand: Math.round(sum / looks), followed: seen.size, inTheSea: sea, offTheFloor: off, mostOffM: +most.toFixed(3), acts}; }
    const [d, n] = [out[13], out[21.5]]; if (d.onTheSand < 12) bad.push(['empty by day', d.onTheSand]); if (n.onTheSand > 0.45 * d.onTheSand) bad.push(['full at night', n.onTheSand]); if (Object.keys(d.acts).length < 4) bad.push(['one thing only', d.acts]);
    return {day: d, night: n, bad: [bad.length, ...bad.slice(0, 5)]};
}"""


def cb9(a, profile):
    rows, errors = each(a, profile, CROWD, sandy=True)
    return all(not r['bad'][0] for r in rows.values()) and not errors, dict(part=a.part, **rows, errors=errors[:3])


# And the chart of the sea has no single row or column of shallow water in the deep: it would show as a line across the sea.
SURF = """async beach => { const bad = [], move = []; let still = 0; for (const [n, p] of Object.entries(beach.views).slice(1)) for (const h of [13, 18.6, 21.5]) { C.hour(h); await K.at({p}, false); const shot = q => { K.time.value = q; return new Uint8ClampedArray(K.pixels()); }, T = 50 + h, a = shot(T), b = shot(T), c = shot(T + 1.5), s = K.apart(a, b)[0], m = K.apart(a, c); let last = null, jump = 0, dark = 0; for (let k = 0; k < 6; k++) { const q = shot(T + k / 30); if (last) jump = Math.max(jump, K.apart(last, q)[0]); last = q; let d = 0; for (let i = 0; i < q.length; i += 4) if (q[i] + q[i + 1] + q[i + 2] === 0) d++; dark = Math.max(dark, d / (q.length / 4)); }
    still = Math.max(still, s); move.push([n, h, ...m, +jump.toFixed(2)]); if (s > 0.02) bad.push(['stands not still', n, h, s]); if (n === 'waterline' && (h > 20 ? m[0] < 0.1 : m[1] < (h > 15 ? 0.015 : 0.02))) bad.push(['no motion', n, h, m]); if (jump > 3) bad.push(['flicker', n, h, jump]); if (dark > 0.02) bad.push(['black', n, h, dark]); } let sea; __VH.scene.traverse(o => { if (o.name === 'W2 water sea') sea = o; }); const {data: A, width: nx, height: nz} = sea.material.uniforms.uChart.value.image, h = v => { const e = (v >> 10) & 31, m = v & 1023; return (v >> 15 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * m / 1024); }; let lines = 0; for (let k = nx; k < nx * (nz - 1); k++) for (const q of [1, nx]) if (h(A[k * 4]) > 30 && Math.min(h(A[(k - q) * 4 + 2]), h(A[(k + q) * 4 + 2])) > 6 && h(A[k * 4 + 2]) < Math.min(h(A[(k - q) * 4 + 2]), h(A[(k + q) * 4 + 2])) - 3) lines++; if (lines) bad.push(['shallow lines in the deep', lines]); return {still, move, lines, bad}; }"""


def cb10(a, profile):
    rows, errors = each(a, profile, SURF, people=False, viewport=(480, 222))
    return all(not r['bad'] for r in rows.values()) and not errors, dict(part=a.part, **rows, errors=errors[:3])


LOOK = """async ([views, hours, time]) => { const out = []; for (const [n, p, away] of views) for (const h of hours) { C.hour(h); await K.at({p}); K.bare(); const s = __VH.world2.people?.stats, c = C.count(); out.push([n, h, ...c, s?.inside ?? 0, s?.draws ?? 0, Math.round(s?.triangles ?? 0), time && h < 20 ? C.ms() : 0, !!away]); } return out; }"""


def cb11(a, profile):
    """Draw calls, triangles and, with --time, the time of a frame at every view of every beach, main beside branch, and away from the coast."""
    hours, rows, over, errors, (calls, triangles) = [float(h) for h in a.hours.split(',')], [], [], [], LIMIT[profile]
    jobs = [(q, [[n + ': ' + k, v, 0] for n, b in group for k, v in b['views'].items()]) for q, group in beaches(a)]
    part, parts = map(int, a.part.split('/'))
    for name, (group, p) in list(SHORES['away'].items())[part::parts]:
        if a.view in 'away: ' + name:
            jobs.append((SHORES['queries'][group], [['away: ' + name, p, 1]]))
    if a.time and part == 0:
        jobs.append(('?world=2&west=1&coast=1', [['Golden Shore: ' + k, VIEWS[k]['p'], 0] for k in ('from the car', 'walking height', 'waterline')]))
    if a.all:       # every city at once, as in the game: slow without a GPU, one page for all of them
        jobs = [('?people=1', [v for _, views in jobs for v in views if not v[0].startswith('Golden')])]
    for query, views in jobs:
        got = {}
        for main in (True, False):
            ctx, page, more, _ = anywhere(a, profile, query + ('' if a.all else '&people=1') + ('' if main else '&shores=1'), viewport=(844, 390), main=main)
            got[main] = page.evaluate(LOOK, [views, hours, a.time])
            errors += more
            ctx.close()
        for m, b in zip(got[True], got[False]):
            row = dict(view=m[0], hour=m[1], main=m[2:4], branch=b[2:4], people=[m[4], b[4]], **({'ms': [m[7], b[7]]} if m[7] else {}))
            if m[8]:
                row['more'] = [b[2] - b[5] - m[2] + m[5], b[3] - b[6] - m[3] + m[6]]
            rows.append(row)
            if (row['more'][0] > AWAY[0] or row['more'][1] > AWAY[1]) if m[8] else (b[2] > calls or b[3] > triangles):
                over.append(row)
    return not over and not errors, dict(part=a.part, limit=[calls, triangles], awayLimit=AWAY, over=over, rows=rows, errors=errors[:3])


# Beaches of the island come and go with the distance, those of a city with their city: what they cost to make, and what stays behind.
COME = """async beach => { const {world2: w, renderer, physicsWorld, scene} = __VH, out = [], p = beach.views['walking height'], Z = w.shores; for (let i = 0; i < 4; i++) { await K.at({p}, false); const live = Z.list.filter(b => b.kit).length, ms = Z.stats.loads.slice(-live), slice = +Z.stats.maxSliceMs.toFixed(1); await C.view([-300, 60, 300, -200, 20, 300]); for (let k = 0; k < 30; k++) { w.update(-300, 300, 1 / 10); S.draw(); await C.wait(3); } let n = 0; scene.traverse(() => n++); out.push([live, Z.list.filter(b => b.kit).length, renderer.info.memory.geometries, renderer.info.memory.textures, physicsWorld.bodies.length, n, Z.stats.live, ms, slice]); } return {rounds: out, chartMs: Math.round(Z.stats.chartMs), worker: Z.stats.worker}; }"""


def cb12(a, profile):
    a.view = a.view or 'north west'
    rows, errors = each(a, profile, COME, people=False)
    good = all(all(q[0] and not q[1] and not q[6] for q in r['rounds']) and r['rounds'][2][2:6] == r['rounds'][3][2:6] for r in rows.values())
    return good and not errors, dict(**rows, note='beaches there, left behind; geometries, textures, bodies, objects, bodies of beaches; [beach, ms to make], longest slice ms', errors=errors[:3])


def pictures(a, profile):
    """The three views of every beach at noon, sunset and night, main beside branch, into --out (--part, --view)."""
    out, n, bad = Path(a.out), 0, []
    out.mkdir(parents=True, exist_ok=True)
    for query, group in beaches(a):
        for main in (False, True):
            ctx, page, errors, _ = anywhere(a, profile, query + '&people=1' + ('' if main else '&shores=1'), viewport=(960, 540), main=main)
            for name, beach in group:
                for k, v in beach['views'].items():
                    for tag, hour in (('noon', 13), ('sunset', 18.6), ('night', 21.5)):
                        data = page.evaluate('async ([p, h]) => { C.hour(h); await K.at({p}); K.bare(); return K.shot(); }', [v, hour])
                        (out / f"{name.split(' (')[0].replace(' ', '-')}--{k.replace(' ', '-')}--{tag}--{'main' if main else 'branch'}.jpg").write_bytes(base64.b64decode(data.split(',')[1]))
                        n += 1
            bad += errors
            ctx.close()
    return not bad, dict(part=a.part, shots=n, errors=bad[:3])


GATES = dict(cb1=cb1, cb2=cb2, cb3=cb3, cb4=cb4, cb5=cb5, cb6=cb6, cb7=cb7, cb8=cb8, cb9=cb9, cb10=cb10, cb11=cb11, cb12=cb12, shots=shots, pictures=pictures)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(k for k in GATES if k not in ('shots', 'pictures')))
    p.add_argument('--part', default='0/1')
    p.add_argument('--view', default='')
    p.add_argument('--hours', default='13,21.5')
    p.add_argument('--query', default=CITY, help="cb5: the address without &coast=1; '' is the default address with every city")
    p.add_argument('--all', action='store_true', help='cb11: the default address, with every city (many minutes)')
    p.add_argument('--time', action='store_true', help='cb11: frame times as well; run it alone')
    p.add_argument('--out', default='coast_shots')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    a.baseline = False
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), w.Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url, ok = f'http://127.0.0.1:{server.server_port}/index.html', True
    with sync_playwright() as pw:
        exe = os.environ.get('CHROMIUM')
        a.browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'])
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                try:
                    good, row = GATES[name](a, profile)
                except Exception as e:      # noqa: BLE001 - a gate that breaks is a failed gate
                    good, row = False, dict(error=str(e)[:900])
                ok = ok and good
                print(('PASS ' if good else 'FAIL ') + name + ' ' + profile + ' ' + json.dumps(row, ensure_ascii=False), flush=True)
        a.browser.close()
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
