"""T-055: browser gates of the solid pedestrians (?bodies=1). actor.js, contact.js and voice.js without a browser: bodies_check.mjs.

bd1  flag off: the same files, objects, programs and the same people, step for step, as in the merge base with origin/main; with
     the flag six files more and everything still there.
bd2  each band of speed, by a real car body carried through people at 60, 30 and 10 frames a second, up to 150 km/h: what they do,
     how far they go, what the car loses (<= 8 % a person), that it is neither lifted nor turned.
bd3  on foot, through the game's own player: walking into somebody moves both and they look; running knocks down; the player never stands in them.
bd4  200 random hits in each city (pushes, cars, blows, shots; people who walk, stand, sit): from the hit until they are back in the
     crowd, every step: nobody in anything solid, in water, off the floor; lying, the whole length. At most 8 (PHONE_LOW 4) down at once.
bd5  afterwards: knocked down people get up and walk on, on the pavement; thrown ones lie longer and go only unseen; people
     within 12 m look, scream or run, others do not; seated ones get up first.
bd6  the game's own loop: the player's car driven by the physics engine into a group: thrown, the car goes on, straight, on its wheels.
bd7  voices with tones made here: <= 4 at once, none twice in 20 s, silent in the menu; no manifest: one question, silence, no error.
bd8  costs: milliseconds a frame of what T-055 adds, in the crowd and in a crash; what it allocates; draws.
shots  (only when asked for) the sequence of a knock down and of a throw, into --out.
Usage: python3 tools/world2/bodies_check.py [--only bd2,bd4] [--city cbd,old] [--out DIR] [PROFILE ...]    (default PHONE_MED)    CHROMIUM=<path>
"""
import argparse
import base64
import http.server
import io
import json
import math
import os
import struct
import subprocess
import threading
import wave
from pathlib import Path

from playwright.sync_api import sync_playwright

import people_walk_check as walk

ON, PLACE = '?people=1&bodies=1', walk.PLACES
MODULES = ['actor.js', 'bodies.js', 'contact.js', 'fall.js', 'react.js', 'voice.js']

HELP = r"""() => {
    const {WORLD, CANNON} = __VH, C = () => G.P.crowd; G.B = () => G.P.bodies; G.car = () => WORLD.vehicles[0]; G.up = new CANNON.Vec3(0, 1, 0);
    G.park = () => { for (const v of WORLD.vehicles) { v.chassisBody.position.set(0, -500, 0); v.chassisBody.velocity.set(0, 0, 0); } };
    G.run = async (seconds, dt = 1 / 30, f) => { for (let i = 0; i < seconds / dt; i++) { G.tick(dt); f?.(i * dt); if (i % 60 === 0) await G.wait(1); } };
    G.fresh = async (x, z) => { G.park(); G.P.jump(); G.put(x, z); for (let i = 0; i < 4000; i++) { G.tick(); const s = G.P.stats; if (i > 1 && s.inside >= s.wanted * 0.6) break; if (i === 3999) throw Error('people do not come'); await G.wait(2); } await G.run(1.5); };
    // Who came in the very last frame has no actor yet: he gets it at the start of the next one.
    G.clear = (p, r = 6) => !!p.actor && p.on && !p.held && !p.zebra && G.P.city.nav.kindAt(p.x, p.z) === 1 && G.P.city.nav.roomAt(p.x, p.z) >= r;
    G.nearest = f => { const at = G.at(); let b = null, d = 1e9; for (const p of C().people) { const e = Math.hypot(p.x - at.x, p.z - at.z); if (e < d && f(p)) { d = e; b = p; } } return b; };
    // A level strip of carriageway, 26 m by 4 m, with nothing solid on it.
    G.lane = async (x, z) => { const T = await G.truth(G.P.city.id); let lane = null; for (let r = 4; r < 40 && !lane; r += 3) for (let k = 0; k < 20 && !lane; k++) for (let m = 0; m < 16 && !lane; m++) {
        const u = x + r * Math.sin(k * 0.314), v = z + r * Math.cos(k * 0.314), a = m * Math.PI / 8, s = Math.sin(a), c = Math.cos(a), y = T.floor(u, v, 99); let ok = true; for (let d = -10; d <= 16 && ok; d += 0.5) for (const o of [-2, -1, 0, 1, 2]) { const e = u + s * d + c * o, f = v + c * d - s * o; if (Math.abs(T.floor(e, f, y) - y) > 0.12 || T.solid(e, y, f, 0.4)) { ok = false; break; } } if (ok) lane = [u, y, v, a]; }
        return lane; };
    // A real car body carried in a straight line over the place of p. f(step) after each frame.
    G.drive = (p, kmh, dt, a, off = 0, before = 9, after = 9, f) => {
        const b = G.car().chassisBody, v = kmh / 3.6, s = Math.sin(a), c = Math.cos(a), y = p.y + 0.75; let least = 1, run = 0, n = 0, turned = 0, lifted = 0; b.quaternion.setFromAxisAngle(G.up, a); b.position.set(p.x - s * before + c * off, y, p.z - c * before - s * off); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); G.tick(dt); b.velocity.set(s * v, 0, c * v);
        while (run < before + after && n++ < 3000) { const w = Math.hypot(b.velocity.x, b.velocity.z), m = G.B().contact.stats, t0 = m.touches; b.position.x += b.velocity.x * dt; b.position.z += b.velocity.z * dt; run += w * dt; G.tick(dt); const t = m.touches - t0, u = Math.hypot(b.velocity.x, b.velocity.z); if (t) least = Math.min(least, (u / w) ** (1 / t)); turned = Math.max(turned, Math.abs(b.velocity.x * c - b.velocity.z * s) / u, Math.hypot(b.angularVelocity.x, b.angularVelocity.y, b.angularVelocity.z)); lifted = Math.max(lifted, Math.abs(b.position.y - y), Math.abs(b.velocity.y)); f?.(n); }
        return {least, turned, lifted, end: Math.hypot(b.velocity.x, b.velocity.z) * 3.6};
    };
}"""


def opened(a, query=ON, viewport=(480, 222)):
    ctx, page, errors, _ = walk.session(a, a.profile, query=query, viewport=viewport)
    page.evaluate(HELP)
    return ctx, page, errors


# ---- bd1
WALK = r"""async () => { const C = G.P.crowd, k = G.P.city, {createCrowd} = await import('/js/world2/people/crowd.js'), at = G.at(), go = k.place.crossings.map(c => c.go); k.place.crossings.forEach(c => { c.go = null; });
    const D = createCrowd({place: {...k.place, crossings: []}, nav: k.nav, clips: k.clips, seed: 5, inside: 40, extra: 10}); for (const [id, b] of [...k.bodies].sort((a, b) => a[0] < b[0] ? -1 : 1)) D.bodies.set(id, b); D.me.x = at.x; D.me.z = at.z; D.me.on = true; D.car.on = false;
    for (let i = 0; i < 1500; i++) { if (i === 600) { D.car.on = true; D.car.x = at.x; D.car.z = at.z - 40; D.car.vx = 0; D.car.vz = 12; } D.car.z += 0.4; D.update(1 / 30, 40); } k.place.crossings.forEach((c, i) => { c.go = go[i]; });
    // Other cities go on loading for a while: counted when nothing has come for two seconds.
    const all = () => { let n = 0; __VH.scene.traverse(() => n++); return n * 1000 + __VH.renderer.info.programs.length; }; let n = 0; for (let i = 0, was = 0, same = 0; i < 90 && same < 5; i++) { for (let k = 0; k < 20; k++) G.tick(1 / 60, k === 0); await G.wait(400); const now = all(); same = now === was ? same + 1 : 0; was = now; } __VH.scene.traverse(() => n++); const s = JSON.stringify(D.people.map(p => [p.id, p.v, p.x, p.z, p.yaw, p.act, p.ta])); let h = 0; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0;
    return {walked: D.people.length + ':' + h, objects: n, programs: __VH.renderer.info.programs.length, bodies: !!G.P.bodies, group: G.P.kit.group.children.length}; }"""


def bd1(a):
    base = subprocess.check_output(['git', 'merge-base', 'HEAD', 'origin/main'], text=True).strip()
    changed = subprocess.check_output(['git', 'diff', '--name-only', '--diff-filter=M', base, '--', 'js', 'index.html'], text=True).split()
    rows = {}
    for side in ('main', 'off', 'on'):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0].split('/', 3)[3]) if not q.url.startswith(('blob:', 'data:')) else None)
            if side == 'main':
                for f in changed:
                    body = subprocess.check_output(['git', 'show', base + ':' + f])
                    c.route('**/' + f + '*', lambda route, request=None, *, body=body, f=f: route.fulfill(body=body, content_type='text/html' if f.endswith('html') else 'text/javascript'))
            return c
        a.browser.new_context = patched
        try:
            ctx, page, errors, _ = walk.session(a, a.profile, query=ON if side == 'on' else '?people=1')
        finally:
            a.browser.new_context = new
        page.evaluate('a => G.go(...a)', ['cbd', *PLACE['cbd'][0]])
        rows[side] = {**page.evaluate(WALK), 'errors': errors[:2], 'files': sorted({u for u in seen if u.startswith(('js/', 'audio/', 'models/people'))})}
        ctx.close()
    m, off, on = rows['main'], rows['off'], rows['on']
    files = [r.pop('files') for r in (m, off, on)]
    more = sorted(u.split('/')[-1] for u in set(files[2]) - set(files[1]))
    rows.update(base=base[:7], changed=len(changed), files=[len(f) for f in files], more=more)
    good = files[0] == files[1] and all(m[k] == off[k] for k in ('walked', 'programs', 'group', 'bodies')) and abs(m['objects'] - off['objects']) <= 4 and not off['errors']
    return good and on['bodies'] and set(MODULES) <= set(more) and not on['errors'], rows


# ---- bd2
BANDS = r"""async ([x, z]) => {
    const out = []; let log = []; const wire = () => { G.B().actors.on('hit', (a, e) => log.push([a.person, e.kind, e.result, e.speed])); }; await G.fresh(x, z); wire();
    for (const dt of [1 / 60, 1 / 30, 1 / 10]) for (const kmh of [5, 7, 10, 23, 30, 60, 100, 150]) for (let k = 0; k < 2; k++) {
        await G.fresh(x, z); const p = G.nearest(p => p.mode !== 'sit' && G.clear(p) && G.P.crowd.people.every(q => q === p || Math.hypot(q.x - p.x, q.z - p.z) > 0.9)); if (!p) { out.push([kmh, 'nobody']); continue; }
        // Alone and standing still: he would walk out of the way of a slow car, and run when others are struck first.
        for (const q of [...G.P.crowd.people]) if (q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 25) G.P.crowd.remove(q);
        log = []; const x0 = p.x, z0 = p.z, health = p.actor.health, off = k ? 0.6 : -0.2; let far = 0, top = 0, there = true; p.vx = p.vz = 0; G.B().react.enter(p, 'idle').dur = 99; const before = Math.min(7, 1.6 + kmh / 3.6 * 0.4), r = G.drive(p, kmh, dt, p.yaw + 0.15, off, before + 2.3, 10, () => { far = Math.max(far, Math.hypot(p.x - x0, p.z - z0)); top = Math.max(top, p.dy); there &&= !!log.length || G.P.crowd.people.includes(p); }), hits = log.filter(l => l[0] === p); G.park(); if (!there) { k--; continue; }      // the crowd took him away before the car came
        for (let i = 0; i < 45; i++) { G.tick(1 / 30); far = Math.max(far, Math.hypot(p.x - x0, p.z - z0)); }
        out.push({kmh, fps: Math.round(1 / dt), result: hits[0]?.[2] ?? null, times: hits.length, others: [...new Set(log.filter(l => l[0] !== p).map(l => l[2]))], far: +far.toFixed(1), top: +top.toFixed(2), health: Math.round(p.actor.health), kept: +r.least.toFixed(3), end: +r.end.toFixed(1), turned: +r.turned.toFixed(5), lifted: +r.lifted.toFixed(5)});
    } return out; }"""


def bd2(a):
    ctx, page, errors = opened(a)
    page.evaluate('a => G.go(...a)', ['cbd', *PLACE['cbd'][0]])
    r = page.evaluate(BANDS, PLACE['cbd'][0])
    ctx.close()
    want = lambda v: 'aside' if v < 8 else 'down' if v < 25 else 'thrown'
    bad = [q for q in r if not isinstance(q, dict) or q['kept'] < 0.92 - 1e-6 or q['turned'] > 1e-6 or q['lifted'] > 1e-6 or q['end'] < q['kmh'] * 0.5
           or q['result'] != want(q['kmh'])]
    table = {}
    for q in r:
        if isinstance(q, dict):
            t = table.setdefault(q['kmh'], dict(results=[], far=[], top=[], kept=1))
            t['results'].append(q['result']); t['far'].append(q['far']); t['top'].append(q['top']); t['kept'] = min(t['kept'], q['kept'])
    return not bad and len(r) == 48 and not errors, dict(cases=len(r), bands=table, bad=bad[:4], errors=errors[:2])


# ---- bd3: the player's body moved with the velocity the game gives it, against the crowd's own answer
FOOT = r"""async ([x, z]) => {
    const B = G.at(), v = __VH.PLAYER.body.velocity, dt = 1 / 60, out = []; await G.fresh(x, z);
    for (const speed of [1.7, 4.2, 6.6, 8.8]) for (let k = 0; k < 4; k++) {
        await G.fresh(x, z); const N = G.P.city.nav, p = G.nearest(p => p.mode !== 'sit' && G.clear(p, 7) && [0.8, 1.6, 2.4].every(d => N.roomAt(p.x + Math.sin(k * 1.57) * d, p.z + Math.cos(k * 1.57) * d) >= 5)); if (!p) continue;
        const s = -Math.sin(k * 1.57), c = -Math.cos(k * 1.57); if (__VH.STATE.mode !== 'FOOT') throw Error('not on foot'); v.set(0, 0, 0); for (let l = 9; l > 0.1; ) { const dx = p.x - s * 2.2 - B.x, dz = p.z - c * 2.2 - B.z, q = Math.min(1, 6 / (l = Math.hypot(dx, dz) || 0.01)); B.set(B.x + dx * q, p.y + 1.3, B.z + dz * q); G.P.update(B.x, B.z, B.x, B.z, dt); } let res = null, near = 9, look = 9, moved = 0, x0 = 0, z0 = 0, t = 0; const off = G.B().actors.on('hit', (a, e) => { if (a.person === p && !res) { res = e.result; x0 = p.x; z0 = p.z; } });
        for (let i = 0; (res || i < 900) && t < 160; i++) { if (!res) { const dx = p.x - B.x, dz = p.z - B.z, l = Math.hypot(dx, dz); v.x = dx / l * speed; v.z = dz / l * speed; } else if (t++ > 4) { v.x = v.z = 0; } B.x += v.x * dt; B.z += v.z * dt; G.P.update(B.x, B.z, B.x, B.z, dt); G.P.attach(__VH.renderer, __VH.camera); if (p.held?.state !== 'down') near = Math.min(near, Math.hypot(B.x - p.x, B.z - p.z)); if (res) { moved = Math.max(moved, Math.hypot(p.x - x0, p.z - z0)); const a = Math.atan2(B.x - p.x, B.z - p.z) - p.yaw; if (t < 60) look = Math.min(look, Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))); } }
        off(); out.push({speed, result: res, moved: +moved.toFixed(2), look: +look.toFixed(2), near: +near.toFixed(2)});
    } return out; }"""


def bd3(a):
    ctx, page, errors = opened(a)
    page.evaluate('a => G.go(...a)', ['cbd', *PLACE['cbd'][0]])
    r = page.evaluate(FOOT, PLACE['cbd'][0])
    ctx.close()
    bad = [q for q in r if q['result'] != ('down' if q['speed'] > 5.6 else 'stagger') or q['near'] < 0.4 or q['moved'] < 0.03 or q['speed'] < 5 and q['look'] > 0.5]
    return len(r) >= 12 and not bad and not errors, dict(cases=len(r), bad=bad[:5], sample=r[::3], errors=errors[:2])


# ---- bd4
MANY = r"""async ([id, x, z, count, most]) => {
    const T = await G.truth(id), R = (s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(11), L = [0.45, 0.85, -0.45, -0.85], dt = 1 / 30;
    await G.fresh(x, z); const C = G.P.crowd, N = G.P.city.nav, B = G.B(), r = {hits: 0, seated: 0, results: {}, samples: 0, solid: 0, lying: 0, water: 0, off: 0, worstOff: 0, most: 0, stuck: 0, bad: []}, was = new Map(); const bad = (k, p, e) => { r[k]++; if (r.bad.filter(b => b[0] === k).length < 4) r.bad.push([k, p.id, p.held?.state, p.held?.phase, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), e]); };
    // Where somebody was struck may itself be hard at a wall or a chair: counted from the first place that is free on.
    const check = p => {
        const h = p.held; if (h.up > 0) return; r.samples++; const y = p.y - p.dy; let w = was.get(p); if (!w || w.serial !== p.serial) was.set(p, w = {serial: p.serial, free: false, flat: false});
        if (T.solid(p.x, y, p.z, 0.02)) { if (w.free) bad('solid', p, 0); } else w.free = true; if (T.water(p.x, p.z, y)) bad('water', p, 0);
        if (h.state === 'down' && h.long && h.phase < 2 && Math.abs(Math.atan2(Math.sin(h.yaw - p.yaw), Math.cos(h.yaw - p.yaw))) < 0.1) for (const l of L) if (T.solid(p.x + Math.sin(p.yaw) * l, y, p.z + Math.cos(p.yaw) * l, 0)) { bad('lying', p, l); break; }
        const f = T.floor(p.x, p.z, y); if (f !== null && N.flatAt(p.x, p.z)) { const d = Math.abs(f - y); if (d < 0.05) w.flat = true; else if (w.flat && (w.t = (w.t || 0) + dt) > 0.25) { r.worstOff = Math.max(r.worstOff, d); bad('off', p, +(y - f).toFixed(3)); } if (d < 0.05) w.t = 0; }
    };
    for (let i = 0; r.hits < count && i < count * 60; i++) {
        if (i % 9 === 0) { const list = C.people.filter(p => p.dist < 40 && p.fade === 1 && (!p.held || R() < 0.15)); const p = list[Math.floor(R() * list.length)]; if (p?.actor) { const a = R() * 6.28, kind = ['push', 'vehicle', 'vehicle', 'vehicle', 'melee', 'shot'][Math.floor(R() * 6)], v = kind === 'vehicle' ? R() ** 1.5 * 45 : R() * 9, sat = p.mode === 'sit'; if (p.held === null || !p.held) was.delete(p); const e = p.actor.hit({source: {x: p.x - Math.sin(a) * 2, z: p.z - Math.cos(a) * 2, vx: Math.sin(a) * v, vz: Math.cos(a) * v}, kind, point: {x: p.x - Math.sin(a) + R() - 0.5, y: p.y + 1, z: p.z - Math.cos(a) + R() - 0.5}, impulse: {x: Math.sin(a) * v * 70, z: Math.cos(a) * v * 70}, damage: v}); if (e) { r.hits++; r.results[e] = (r.results[e] || 0) + 1; if (sat) r.seated++; } } }
        G.tick(dt); let down = 0; for (const p of C.people) if (p.held) { check(p); if (p.held.state === 'down' && p.held.phase < 2) down++; } r.most = Math.max(r.most, down); if (i % 60 === 0) await G.wait(1);
    }
    for (let i = 0; i < 30 * 40; i++) { G.tick(dt); for (const p of C.people) if (p.held) check(p); if (i % 60 === 0) await G.wait(1); }
    r.held = C.people.filter(p => p.held && p.held.state !== 'down').length; r.left = C.people.filter(p => p.held?.state === 'down').length; r.stats = {...B.react.stats}; r.worstOff = +r.worstOff.toFixed(3); return r; }"""


def bd4(a):
    rows, ok, most = {}, True, 4 if a.profile == 'PHONE_LOW' else 8
    ctx, page, errors = opened(a)
    for c in a.city.split(',') if a.city else walk.CITIES:
        page.evaluate('a => G.go(...a)', [c, *PLACE[c][0]])
        r = rows[c] = page.evaluate(MANY, [c, *PLACE[c][0], 200, most])
        ok = ok and r['hits'] >= 200 and r['solid'] == r['lying'] == r['water'] == r['off'] == 0 and r['most'] <= most and r['held'] <= 2
    ctx.close()
    return ok and not errors, {**rows, 'errors': errors[:3]}


# ---- bd5
AFTER = r"""async ([x, z]) => {
    const out = {up: [], thrown: [], near: {n: 0, react: 0, fled: 0}, far: {n: 0, react: 0}, seats: []}, dt = 1 / 30, src = (p, a, v) => ({source: {x: p.x - Math.sin(a) * 2.5, z: p.z - Math.cos(a) * 2.5, vx: Math.sin(a) * v, vz: Math.cos(a) * v}, kind: 'vehicle', point: {x: p.x - Math.sin(a), y: p.y + 0.6, z: p.z - Math.cos(a)}, impulse: {x: Math.sin(a) * v * 70, z: Math.cos(a) * v * 70}, damage: v});
    const alive = p => G.P.crowd.people.includes(p);
    for (let k = 0; k < 8; k++) {      // 18 km/h: down, up, angry or running, back in the crowd on the pavement
        await G.fresh(x, z); const p = G.nearest(p => p.mode === 'walk' && G.clear(p)), said = []; p.actor.hit(src(p, k * 0.8, 5)); let t = 0, up = 0, back = 0; for (; t < 45 && !back; t += dt) { G.tick(dt); if (!alive(p)) break; const s = p.actor.state; if (said.at(-1) !== s) said.push(s); if (!up && s !== 'down') up = t; if (!p.held) back = t; } if (Math.round(t) % 5 === 0) await G.wait(1);
        out.up.push({states: said.join('>'), up: +up.toFixed(1), back: +back.toFixed(1), pavement: G.P.city.nav.kindAt(p.x, p.z) !== 0, alive: alive(p)});
    }
    for (let k = 0; k < 5; k++) {      // 60 km/h: lies; stays while in view, goes when the player has turned away
        await G.fresh(x, z); const p = G.nearest(p => p.mode !== 'sit' && G.clear(p)), a = k * 1.3, eye = () => G.look([p.x + 4, p.y + 2.5, p.z + 4, p.x, p.y + 0.3, p.z]); eye(); const before = new Set(G.P.crowd.people.filter(q => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 11)), beyond = new Set(G.P.crowd.people.filter(q => Math.hypot(q.x - p.x, q.z - p.z) > 16)); p.actor.hit(src(p, a, 16.7)); const seen = new Set(), ran = new Set(), other = new Set(); let gone = 0, t = 0, dim = 1;
        for (; t < 32; t += dt) { G.tick(dt); eye(); if (t < 1.5) for (const q of G.P.crowd.people) if (q.held && q !== p) { if (before.has(q)) { seen.add(q); if (q.held.state === 'flee' || q.held.panic) ran.add(q); } if (beyond.has(q)) other.add(q); } if (alive(p)) dim = Math.min(dim, p.fade); if (!alive(p) && !gone) gone = t; } const state = alive(p) ? p.actor.state : 'gone'; const e = [p.x, p.y, p.z]; let away = 0;
        G.look([e[0] + 4, e[1] + 2.5, e[2] + 4, e[0] + 14, e[1] + 2, e[2] + 14]); for (let i = 0; i < 30 * 12 && !away; i++) { G.tick(dt); if (!alive(p)) away = i * dt; } await G.wait(1);
        out.near.n += before.size; out.near.react += seen.size; out.near.fled += ran.size; out.far.n += beyond.size; out.far.react += other.size; out.thrown.push({inView: gone ? 'gone after ' + gone.toFixed(1) : state, fade: dim, unseen: away ? 'gone after ' + away.toFixed(1) : 'still there'});
    }
    for (let k = 0; k < 6; k++) { await G.fresh(x, z); const p = G.nearest(p => p.mode === 'sit' && !p.held); if (!p) break; const y = p.y, v = [2, 5, 16][k % 3], s = [p.actor.state]; const r = p.actor.hit(src(p, 1 + k, v)); let first = null; for (let i = 0; i < 90; i++) { G.tick(dt); if (!p.held) break; const m = p.actor.state; if (s.at(-1) !== m) s.push(m); if (m === 'down' && first === null) first = +(i * dt).toFixed(2); } out.seats.push({v, r, states: s.join('>'), rise: first}); }
    return out; }"""


def bd5(a):
    ctx, page, errors = opened(a)
    page.evaluate('a => G.go(...a)', ['cbd', *PLACE['cbd'][0]])
    r = page.evaluate(AFTER, PLACE['cbd'][0])
    ctx.close()
    up = all(q['states'].startswith('down>') and 2.5 < q['up'] < 8 and q['back'] and q['pavement'] and q['alive'] for q in r['up'])
    thrown = all(q['inView'] == 'down' and q['fade'] == 1 and q['unseen'].startswith('gone') for q in r['thrown'])
    near, far = r['near'], r['far']
    seats = len(r['seats']) >= 3 and all(q['states'].startswith('sit>stagger') and (q['r'] == 'aside' or q['rise'] and q['rise'] >= 0.2) for q in r['seats'])
    r['verdict'] = dict(up=up, thrown=thrown, seats=seats)
    return up and thrown and seats and near['n'] >= 10 and near['react'] >= near['n'] * 0.9 and near['fled'] >= near['n'] * 0.3 and far['react'] == 0 and not errors, {**r, 'errors': errors[:2]}


# ---- bd6
LOOP = r"""async ([x, z]) => {
    const {STATE, PLAYER, INPUT} = __VH, out = []; const B = G.car().chassisBody;
    const lane = await G.lane(x, z); await G.fresh(x, z);
    if (!lane) return ['no lane'];
    for (const [kmh, group] of [[18, 1], [60, 1], [110, 1], [60, 0]]) {
        await G.fresh(x, z); const [px, py, pz, a] = lane, s = Math.sin(a), c = Math.cos(a), v = kmh / 3.6, log = [], offs = [G.B().actors.on('hit', (w, e) => log.push(e.result))], crowd = [];
        B.position.set(px - s * 8, py + 0.8, pz - c * 8); B.quaternion.setFromAxisAngle(G.up, a); B.velocity.set(0, 0, 0); B.angularVelocity.set(0, 0, 0); STATE.nearestVehicle = G.car(); __VH.toggleEnterExitCar(); if (STATE.currentVehicle !== G.car()) throw Error('another car'); const mode = STATE.mode;
        // Into the way of it, if they have moved while the car was put down; then only the engine moves the car.
        const before = G.B().before; if (!group) G.B().before = () => {}; for (let i = 0; i < 40; i++) S.tick(1000 / 60); if (group) { crowd.push(...G.P.crowd.people.filter(q => q.mode === 'walk' && !q.held && !q.lead && !q.zebra).sort((p, q) => p.dist - q.dist).slice(0, 3)); crowd.forEach((q, i) => { q.x = px + s * i * 1.3 + c * (i % 2 ? 0.5 : -0.5); q.z = pz + c * i * 1.3 - s * (i % 2 ? 0.5 : -0.5); q.y = py; }); } B.velocity.set(s * v, 0, c * v); let low = 9, high = -9, spin = 0, tilt = 0; const y0 = B.position.y, trace = [];
        let run = 0; for (let i = 0; i < 90 && run < 14; i++) { const m = [B.position.x, B.position.z]; S.tick(1000 / 60); run += Math.hypot(B.position.x - m[0], B.position.z - m[1]); low = Math.min(low, B.position.y - y0); high = Math.max(high, B.position.y - y0); spin = Math.max(spin, Math.abs(B.angularVelocity.y)); const f = B.quaternion, up = 1 - 2 * (f.x * f.x + f.z * f.z); tilt = Math.max(tilt, 1 - up); trace.push(Math.hypot(B.velocity.x, B.velocity.z) * 3.6); }
        out.push({kmh, group, mode, results: log, run: +run.toFixed(1), end: +trace.at(-1).toFixed(1), up: +high.toFixed(2), down: +low.toFixed(2), spin: +spin.toFixed(2), tilt: +tilt.toFixed(3), side: +Math.abs((B.position.x - px) * c - (B.position.z - pz) * s).toFixed(2)}); offs.forEach(f => f()); G.B().before = before; if (STATE.mode === 'CAR') { B.velocity.set(0, 0, 0); for (let i = 0; i < 5; i++) S.tick(1000 / 60); __VH.toggleEnterExitCar(); } await G.wait(1);
    } return out; }"""


def bd6(a):
    ctx, page, errors = opened(a)
    page.evaluate('a => G.go(...a)', ['cbd', *PLACE['cbd'][0]])
    r = page.evaluate(LOOP, PLACE['cbd'][0])
    ctx.close()
    ok = len(r) == 4 and all(isinstance(q, dict) and q['mode'] == 'CAR' for q in r)
    if ok:
        free = r[3]
        ok = all(q['results'] and q['end'] > q['kmh'] * 0.4 and q['up'] < free['up'] + 0.15 and q['spin'] < free['spin'] + 0.15 and q['tilt'] < free['tilt'] + 0.02 for q in r[:3]) and 'down' in r[0]['results'] and 'thrown' in r[1]['results'] and 'thrown' in r[2]['results'] and not free['results']
    return ok and not errors, dict(rows=r, errors=errors[:2])


# ---- bd7
def tone(hz, seconds):
    b, n = io.BytesIO(), int(16000 * seconds)
    with wave.open(b, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(16000)
        w.writeframes(b''.join(struct.pack('<h', int(9000 * math.sin(2 * math.pi * hz * i / 16000) * min(1, (n - i) / 800))) for i in range(n)))
    return b.getvalue()


HEAR = r"""async ([x, z]) => {
    const V = G.P.voice, B = G.B(), r = {before: V.stats.state}; window.dispatchEvent(new PointerEvent('pointerdown')); const ctx = window.__sound.at(-1); if (ctx?.state !== 'running') await ctx?.resume?.(); r.ctx = ctx?.state;
    for (let i = 0; i < 300 && !(V.stats.state === 'ready' || V.stats.state === 'silent'); i++) { G.tick(); await G.wait(10); } r.state = V.stats.state; r.clips = V.stats.clips; if (V.stats.state !== 'ready') { for (let i = 0; i < 60; i++) { G.tick(); await G.wait(2); } r.played = V.stats.played; return r; }
    const S0 = performance.now(), last = new Map(); r.most = 0; r.soon = 1e9; r.peak = 0; const an = ctx.createAnalyser(), d = new Float32Array(1024); for (let i = 0; i < 20 && !V.master; i++) { G.tick(); await G.wait(16); } V.master.connect(an); const start = AudioBufferSourceNode.prototype.start, names = new Map(); for (const l of ['chatter', 'bump', 'scream']) for (const s of ['m', 'f']) for (const c of V.clips[l][s]) names.set(c.buffer, c.name);
    AudioBufferSourceNode.prototype.start = function (...a) { const n = names.get(this.buffer); if (n) { const t = ctx.currentTime; if (last.has(n)) r.soon = Math.min(r.soon, t - last.get(n)); last.set(n, t); } return start.apply(this, a); };
    let k = 0; r.kinds = {}; while (performance.now() - S0 < 26000) { const near = G.P.crowd.people.filter(p => p.dist < 15); if (k % 4 === 0 && near.length) { const p = near[k % near.length]; V.say(['bump', 'scream', 'chatter'][k / 4 % 3], p); } if (k++ % 40 === 0) { const p = near.find(p => !p.held); p?.actor.hit({source: G.P.crowd.me, kind: 'push', point: {x: p.x, y: p.y + 1, z: p.z}, impulse: {x: 6.5 * 70, z: 0}, damage: 0}); } if (V.stats.last) r.kinds[V.stats.last.split(':')[0]] = 1; G.tick(1 / 30); r.most = Math.max(r.most, V.voices.filter(v => v.source).length); an.getFloatTimeDomainData(d); for (const v of d) r.peak = Math.max(r.peak, Math.abs(v)); await G.wait(30); }
    r.lines = last.size; r.played = V.stats.played; r.bed = V.stats.bed; const loud = async () => { let m = 0; for (let i = 0; i < 12; i++) { G.tick(); await G.wait(30); if (i > 7) { an.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Math.abs(v)); } } return +m.toFixed(4); };
    const D = document.getElementById('quick-actions'); D.showModal(); r.menu = await loud(); r.menuOn = V.voices.filter(v => v.source).length + (V.bed ? 1 : 0); D.close(); for (let i = 0; i < 40; i++) { G.tick(); await G.wait(20); } r.after = await loud(); r.contexts = window.__sound.length; r.peak = +r.peak.toFixed(3); r.soon = r.soon > 1e8 ? null : +r.soon.toFixed(1); return r; }"""


def bd7(a):
    rows, lists = {}, dict(bed=['bed.wav'], chatter=dict(m=['cm0.wav', 'cm1.wav'], f=['cf0.wav', 'cf1.wav']), bump=dict(m=['bm0.wav'], f=['bf0.wav']), scream=dict(m=['sm0.wav', 'sm1.wav'], f=['sf0.wav', 'gone.wav']), thud=['t0.wav'])
    for side in ('none', 'tones'):
        asked, said, new = [], [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)

            def serve(route, request=None):
                n = route.request.url.split('/')[-1].split('?')[0]
                asked.append(n)
                if side == 'none' or n == 'gone.wav':
                    return route.fulfill(status=404, body='')
                if n == 'manifest.json':
                    return route.fulfill(body=json.dumps(lists), content_type='application/json')
                return route.fulfill(body=tone(200 + 37 * (sum(n.encode()) % 17), 3 if n == 'bed.wav' else 0.25 if n[0] == 't' else 1.1), content_type='audio/wav')
            c.route('**/audio/people/**', serve)
            c.add_init_script("window.__sound = []; { const A = window.AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); window.__sound.push(this); } }; }")
            return c
        a.browser.new_context = patched
        try:
            ctx, page, errors = opened(a)
        finally:
            a.browser.new_context = new
        known = 'Failed to load resource'      # what the browser itself writes for a file that is not there
        page.on('console', lambda m: said.append(m.text) if m.type in ('error', 'warning') and 'WebGL' not in m.text else None)
        page.evaluate('a => G.go(...a)', ['cbd', *PLACE['cbd'][0]])
        rows[side] = {**page.evaluate(HEAR, PLACE['cbd'][0]), 'asked': len(asked), 'console': said[:3], 'lines_said': len(said), 'errors': [e for e in errors if known not in e][:2]}
        ctx.close()
    n, t = rows['none'], rows['tones']
    # The browser itself writes one line for a file that is not there; the game writes none.
    ok = n['state'] == 'silent' and n['asked'] == 1 and n['played'] == 0 and n['lines_said'] <= 1 and not n['errors']
    return ok and t['state'] == 'ready' and t['clips'] == 11 and 2 <= t['most'] <= 4 and t['lines_said'] <= 1 and (t['soon'] is None or t['soon'] >= 19.9) and t['peak'] > 0.005 and t['menu'] < 0.001 and t['menuOn'] == 0 and t['after'] > 0.001 and t['contexts'] == 1 and not t['errors'], rows


# ---- bd8
COST = r"""async ([x, z]) => {
    const B = () => G.B(), i = __VH.renderer.info, r = {}; await G.fresh(x, z); G.park();
    // What react.js does within the crowd's own loop is timed at its door.
    let inner = 0, bend = 0; const wrap = () => { const h = B().react.enter(G.P.crowd.people[0], 'idle'), P = Object.getPrototypeOf(h); if (!P.timed) { P.timed = true; const step = P.step; P.step = function (p, dt) { const t = performance.now(); step.call(this, p, dt); inner += performance.now() - t; }; } G.P.crowd.people[0].held.dur = 0; }; wrap(); const b0 = B().bent; B().bent = (a, b, c) => { const t = performance.now(); b0(a, b, c); bend += performance.now() - t; };
    const measure = async (seconds, f) => { const s = B().stats, l = [], k = []; for (let n = 0; n < seconds * 60; n++) { inner = bend = 0; f?.(n); G.tick(1 / 60); l.push(s.ms + inner); k.push(bend); if (n % 60 === 0) await G.wait(1); } const mean = a => a.reduce((p, q) => p + q, 0) / a.length, top = [...l].sort((a, b) => a - b); return {mean: +mean(l).toFixed(3), p95: +top[Math.floor(l.length * 0.95)].toFixed(3), most: +top.at(-1).toFixed(2), bend: +mean(k).toFixed(3)}; };
    r.people = G.P.crowd.people.length; r.quiet = await measure(12);
    const b = G.car().chassisBody, at = G.at(); let a = 0; r.cars = await measure(12, () => { const v = 9; a += v / 60 / 14; b.position.set(at.x + Math.sin(a) * 14, at.y - 0.6, at.z + Math.cos(a) * 14); b.velocity.set(Math.cos(a) * v, 0, -Math.sin(a) * v); b.quaternion.setFromAxisAngle(G.up, a + Math.PI / 2); }); r.crash = {...B().react.stats}; G.park();
    // Heap: what 200 frames of T-055 alone leave behind (no crowd, no drawing): numbers the engine puts on the heap, no arrays, objects or functions, the middle of nine; quiet, and with a car just gone through people.
    const none = {before() {}, after() {}}, heap = (e = B()) => { const me = G.P.crowd.me, l = []; for (let k = 0; k < 9; k++) { gc(); const h = performance.memory.usedJSHeapSize; for (let n = 0; n < 200; n++) { a += 0.01; b.position.x = at.x + Math.sin(a) * 14; b.position.z = at.z + Math.cos(a) * 14; e.before(at.x, at.z, me, 1 / 60, false); for (let i = 0; i < G.P.crowd.people.length; i++) { const p = G.P.crowd.people[i]; if (p.held && e !== none) p.held.step(p, 1 / 60); } e.after(at.x, at.z, 0, 0, 1 / 60); } l.push((performance.memory.usedJSHeapSize - h) / 200); } return Math.round(l.sort((p, q) => p - q)[4]); };
    await G.fresh(x, z); b.velocity.set(0, 0, 0); b.position.y = at.y + 20; r.bytes = {loop: heap(none), quiet: heap()}; r.held = [G.P.crowd.people.filter(p => p.held).length]; for (const p of G.P.crowd.people.filter(p => p.dist < 15).slice(0, 12)) p.actor?.hit({source: {x: at.x, z: at.z}, kind: 'vehicle', point: {x: p.x - 1, y: p.y, z: p.z}, impulse: {x: 700, z: 0}, damage: 1}); await G.run(0.5); r.held.push(G.P.crowd.people.filter(p => p.held).length); r.bytes.busy = heap(); G.park();
    // Draws: a crash in the middle of the view, dust and all, against the same picture before.
    await G.fresh(x, z); const p = G.nearest(p => p.mode !== 'sit' && G.clear(p)), eye = () => G.look([p.x + 5, p.y + 3, p.z + 5, p.x, p.y + 0.8, p.z]), count = () => { i.autoReset = false; i.reset(); eye(); S.draw(); i.autoReset = true; return i.render.calls; }; for (let n = 0; n < 5; n++) { G.tick(1 / 30); eye(); S.draw(); } const c0 = count(), o0 = G.P.stats.draws; const h = {source: {x: p.x - 2, z: p.z}, kind: 'vehicle', point: {x: p.x - 1, y: p.y + 0.6, z: p.z}, impulse: {x: 12 * 70, z: 0}, damage: 5}; p.actor.hit(h); let c1 = 0, o1 = 0, added = 0; const D = []; __VH.scene.traverse(m => { if (m.name === 'W2 people dust') D.push(m); }); for (let n = 0; n < 40; n++) { G.tick(1 / 30); const c = count(); if (c > c1) { c1 = c; o1 = G.P.stats.draws; } if (D[0].visible) { D[0].visible = false; added = Math.max(added, c - count()); D[0].visible = true; } } r.draws = {before: c0, most: c1, people: [o0, o1], dust: added}; return r; }"""


def bd8(a):
    ctx, page, errors = opened(a)
    page.evaluate('a => G.go(...a)', ['cbd', *PLACE['cbd'][0]])
    r = page.evaluate(COST, PLACE['cbd'][0])
    ctx.close()
    more = r['draws']['dust']      # the only thing of T-055 that is drawn; the rest is the street itself, where people come into view meanwhile, within the limits of the profile
    return r['quiet']['mean'] < 1 and r['cars']['mean'] < 1 and 1 <= more <= 2 and r['bytes']['quiet'] < 600 and r['bytes']['busy'] < 3000 and not errors, {**r, 'errors': errors[:2]}


# ---- shots: a slow and a fast car, the camera beside the road
SHOT = r"""async ([x, z, kmh, mood]) => {      // kmh > 0: a car; < 0: the player on foot
    const lane = await G.lane(x, z); await G.fresh(x, z); G.hour(13); const [px, py, pz, a] = lane, s = Math.sin(a), c = Math.cos(a), v = Math.abs(kmh) / 3.6, b = G.car().chassisBody, g = G.car().chassisGroup, P = __VH.PLAYER, near = G.P.crowd.people.filter(q => q.mode === 'walk' && !q.held && !q.lead && !q.zebra).sort((p, q) => p.dist - q.dist), p = near[0];
    p.x = px; p.z = pz; p.y = py; p.yaw = a + Math.PI + (kmh > 40 ? 2.9 : 0.3); p.vx = p.vz = 0; p.actor.attitude = mood; near.slice(1, 5).forEach((q, i) => { q.x = px + s * (4 - i * 3.4) + c * (3.6 + i % 2); q.z = pz + c * (4 - i * 3.4) - s * (3.6 + i % 2); q.y = py; q.yaw = a + Math.PI * (i % 2); });
    P.group.visible = kmh < 0; b.quaternion.setFromAxisAngle(G.up, a); const back = 2.7 + v * 0.35; b.position.set(px - s * back, py + 0.75, pz - c * back); let t = 0; if (kmh < 0) b.position.y = -500; const show = () => { g.position.set(b.position.x, b.position.y - 0.12, b.position.z); g.quaternion.copy(b.quaternion); g.updateMatrixWorld(true); G.car().wheelMeshes.forEach((m, i) => { const q = G.car().vehicle.wheelInfos[i]; if (!q) return; m.position.copy(q.chassisConnectionPointLocal); m.position.y -= q.suspensionRestLength; g.localToWorld(m.position); m.quaternion.copy(b.quaternion); m.visible = true; }); }; b.velocity.set(0, 0, 0); G.tick(1 / 60); b.velocity.set(kmh > 0 ? s * v : 0, 0, kmh > 0 ? c * v : 0);
    G.eye = () => { const f = Math.min(7, Math.max(0, (p.x - px) * s + (p.z - pz) * c) * 0.8), u = px + s * f, w = pz + c * f; G.look([u + c * -4.4 + s * 1.2, py + 1.7, w + s * 4.4 + c * 1.2, u, py + 0.6, w]); };
    G.to = T => { while (t < T) { t += 1 / 60; b.position.x += b.velocity.x / 60; b.position.z += b.velocity.z / 60; show(); if (kmh < 0 && t > 0.2 && !G.done) { G.done = 1; G.B().touch(p, v, -s, -c); } G.tick(1 / 60); if (kmh < 0) { P.group.position.set(px - s * 0.75, P.group.position.y, pz - c * 0.75); } G.eye(); } G.eye(); S.draw(); G.eye(); S.draw(); return document.querySelector('#game-canvas').toDataURL('image/jpeg', 0.92); }; G.done = 0; }"""


def shots(a):
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    for name, kmh, mood, times in (('knock', 18, 'hostile', (0.3, 0.75, 0.95, 1.6, 5.2, 5.8, 6.4, 8.2)), ('throw', 60, 'calm', (0.2, 0.42, 0.55, 0.75, 1.0, 1.5, 3.0, 6.0))):
        ctx, page, errors = opened(a, viewport=(800, 450))
        page.evaluate('a => G.go(...a)', ['cbd', *PLACE['cbd'][0]])
        page.evaluate(SHOT, [*PLACE['cbd'][0], kmh, mood])
        for i, t in enumerate(times):
            (out / f'{name}_{i + 1}_{t:.2f}s.jpg').write_bytes(base64.b64decode(page.evaluate('t => G.to(t)', t).split(',')[1]))
        ctx.close()
    return not errors, dict(files=len(list(out.glob('*.jpg'))))


GATES = dict(bd1=bd1, bd2=bd2, bd3=bd3, bd4=bd4, bd5=bd5, bd6=bd6, bd7=bd7, bd8=bd8, shots=shots)

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('profiles', nargs='*', default=['PHONE_MED'])
    p.add_argument('--only', default=','.join(g for g in GATES if g != 'shots'))
    p.add_argument('--city', default='')
    p.add_argument('--out', default='bodies_shots')
    a = p.parse_args()
    failed = []
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), walk.tk.Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        a.url = f'http://127.0.0.1:{server.server_port}/index.html'
        a.browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'])
        for a.profile in a.profiles:
            for name in a.only.split(','):
                try:
                    good, row = GATES[name](a)
                except Exception as e:
                    good, row = False, repr(e)[:1500]
                print(name, a.profile, 'PASS' if good else 'FAIL', json.dumps(row), flush=True)
                if not good:
                    failed.append(name + ' ' + a.profile)
        a.browser.close()
    if failed:
        raise SystemExit('failed: ' + ', '.join(failed))
