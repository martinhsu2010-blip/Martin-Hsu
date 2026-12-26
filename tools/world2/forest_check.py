#!/usr/bin/env python3
"""T-045 browser gates of the forest (?world=2&forest=1). Numbers without a browser: forest_check.mjs.

  off     without the flag the game is the merge base: state, collisions, heights, draws, files (also with the five cities)
  ride    the car drives every road both ways at speed, over each join on to the older road, through junctions, over both bridges
  walk    a runner leaves the road into the wood and is stopped by trunks; swims in the reservoir and gets out; walks the dam
  stills  no black, non-finite, flickering or changing picture at any view, day, dusk and night
  drive   the same ways with nothing but the wheel and the pedals; ride and drive also take every turn of every junction
  cover   what a tree covers at 30 to 250 m against its full model, and where one form changes over to the next (all 16 shapes)
  budget  draws and triangles of the scene at every view of forest_views.json, day and night, without the player's car
          (whole frame with the car 8 m before the eye, car and scene are printed); car: what it costs in the west city and Tokyo
  heap, show, leak   memory while there and after leaving, time of arrival, three visits without a rest
  frame   p95 of 90 frames at every view of the forest, day and night, run alone, against the worst street view of the west-coast city
  all     every city and the forest at once, against the same limits
`python3 forest_check.py --only ride --part 0/4 PHONE_MED`; CHROMIUM names the browser."""
import argparse
import http.server
import json
import math
import os
import subprocess
import sys
import threading
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright
import resort_check as rc
import tokyo_check as t
from expand_check import heap
from hw2_check import Quiet

FLAG, VIEWS = '?world=2&forest=1', json.loads((Path(__file__).parent / 'forest_views.json').read_text())
FIVE = '?world=2&cbd=1&bay=1&resort=1&tokyo=1&west=1'
_base = subprocess.run(['git', 'merge-base', 'HEAD', 'origin/main'], capture_output=True, text=True).stdout.strip()


def wood(text):
    """A page script of the Tokyo gates, for the forest."""
    for a, b in (('/js/world2/tokyo/', '/js/world2/forest/'), ('tokyo', 'forest'), ('x = 800, z = -1195', 'x = 1040, z = -14.4')):
        text = text.replace(a, b)
    return text


t.BASE, t.FLAG, t.VIEWS, t.HERE = _base or 'origin/main', FLAG, VIEWS, ['forest', 1040, -14.4, 9]
t.HELP, t.BUDGET, t.ARRIVE, t.TRIP, t.city = wood(t.HELP), wood(t.BUDGET), wood(t.ARRIVE), wood(t.TRIP), lambda text: text.replace('resort', 'forest')
t.session.__defaults__ = (FLAG,) + t.session.__defaults__[1:]
assert '/js/world2/forest/net.js' in t.HELP and 'w.forest' in t.BUDGET + t.ARRIVE + t.TRIP and 'tokyo' not in t.HELP + t.BUDGET + t.ARRIVE + t.TRIP
t.ARRIVE = t.ARRIVE.replace('t.stats.bodiesMade && t.spots', 't.kit?.solids').replace('Math.round(t.stats.planMs)', 'Math.round(t.stats.loadMs)')
assert 't.kit?.solids' in t.ARRIVE
# Every view is counted twice: the whole frame with the player's car standing 8 m before the eye, as somebody who drives sees it,
# and the same frame without the car (`scene`: what this task draws, and what the gates of the cities count, whose views are far
# from where the car is parked). The limits are for the scene (Martin, 2026-12-26); whole frame, car and scene are all printed.
CAR = """window.CAR = {
    // Body and wheels to a place d metres before the eye, on the ground, looking away from it.
    put(e, d = 8) { const c = H.car, T = __VH.THREE, b = c.chassisGroup, was = new T.Matrix4().compose(b.position, b.quaternion, b.scale).invert(), rel = c.wheelMeshes.map(m => { const q = new T.Matrix4().compose(m.position, m.quaternion, new T.Vector3(1, 1, 1)); return CAR.rel?.[m.uuid] || q.premultiply(was); }); CAR.rel ||= Object.fromEntries(c.wheelMeshes.map((m, i) => [m.uuid, rel[i]]));
        const l = Math.hypot(e[3] - e[0], e[5] - e[2]) || 1, x = e[0] + (e[3] - e[0]) / l * d, z = e[2] + (e[5] - e[2]) / l * d; b.position.set(x, C.floor(x, z) + 0.62, z); b.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(e[3] - e[0], e[5] - e[2])); const now = new T.Matrix4().compose(b.position, b.quaternion, b.scale), s = new T.Vector3(); c.wheelMeshes.forEach((m, i) => { new T.Matrix4().multiplyMatrices(now, rel[i]).decompose(m.position, m.quaternion, s); });
        // In the game the light's shadow follows the car, which is therefore drawn a second time; it must here as well.
        const L = __VH.scene.children.find(o => o.isDirectionalLight && o.castShadow), y = b.position.y, from = L.position.clone().sub(L.target.position); L.target.position.set(x, y, z); L.position.copy(L.target.position).add(from); L.target.updateMatrixWorld(true); L.updateMatrixWorld(true); CAR.show(true); },
    show(on) { for (const m of [H.car.chassisGroup, ...H.car.wheelMeshes]) m.visible = on; },
    async ready() { for (let i = 0; i < 600 && !__VH.STATE.ferrariLOD; i++) await C.wait(20); return !!__VH.STATE.ferrariLOD; }
};"""
t.HELP = t.HELP + ';' + CAR
_a = 'C.count(); const [calls, triangles] = C.count();'
assert t.BUDGET.count(_a) == 1 and t.BUDGET.count('triangles, own:') == 1 and t.BUDGET.count('const {world2: w} = __VH') == 1
t.BUDGET = t.BUDGET.replace('const {world2: w} = __VH', "if (!await CAR.ready()) throw new Error('no car model'); const {world2: w} = __VH").replace(_a, 'CAR.put(C.eye(v)); C.count(); const full = C.count(); CAR.show(false); C.count(); const [calls, triangles] = C.count();').replace('triangles, own:', 'triangles, full, own:').replace('t.group.visible = true; overflow', 't.group.visible = true; CAR.show(true); overflow')


# ---- off
STATE = (rc.STATE.replace('near = [-1900, -900, -800, 700]', 'near = [330, 1990, -680, 440]').replace("['west', near, 7]", "['here', near, 9]")
         .replace("['west', -1500, -60, 2]", "['here', 900, -40, 5]").replace('[[-1430, 6], [-1520, -330], [-1380, 280], [-1200, 200], [-1000, 900], [96, 24]]', '[[900, -40], [1560, -110], [1290, 230], [700, 300], [1225, -430], [96, 24]]'))
assert '900, -40, 5' in STATE and '[1225, -430]' in STATE and "['here', near, 9]" in STATE
SIDES = (('head', '?world=2'), ('main', '?world=2'), ('forest0', '?world=2&forest=0'), ('five', FIVE), ('fiveMain', FIVE), ('default', ''), ('defaultMain', ''))
PAIRS = (('head', 'main'), ('forest0', 'main'), ('five', 'fiveMain'), ('default', 'defaultMain'))


def off(a, profile):
    part, parts = map(int, a.part.split('/'))
    rows, files, wrong, errs = {}, {}, [], []
    want = {s for i, p in enumerate(PAIRS) if i % parts == part for s in p}
    for side, query in SIDES:
        if side not in want:
            continue
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            return c
        a.browser.new_context = patched
        try:
            ctx, page, errors, _ = t.session(a, profile, query, help=False, main='ain' in side)
            rows[side] = dict(**page.evaluate(STATE), files=len(set(seen)), errors=errors[:2])
        finally:
            a.browser.new_context = new
        files[side] = sum('/forest/' in u for u in seen)
        ctx.close()
    for side, base in PAIRS:
        if side in rows:
            wrong += [(side, k, rows[side][k], rows[base][k]) for k in rows[base] if rows[side][k] != rows[base][k]]
    return not wrong and not any(files.values()) and not errs, dict(part=a.part, different=[w[:2] for w in wrong], sample=wrong[:3], compared=sorted(rows), values=len(next(iter(rows.values()))), forestFilesLoaded=files)


# ---- ride: over the join on to what is there, and back; every turn from one arm of a junction into another; both bridges to
# their far ends. A way is a centre line; the car keeps 2 m to the right of it. `ride` holds the car on the line (as the gates of
# the cities do) and so finds what stands in the way at full speed; `drive` only turns the wheel and works the pedals.
RIDE = """async ([part, parts, ids, free]) => {
    const {world2: w, INPUT} = __VH, b = H.b, out = [], {L, N} = await C.town(), {ROADS2, JUNCTIONS, DECKS} = await import('/js/world2/roads.js'), net = w.forest.net, V = b.position.constructor; let hits = []; const joined = [], nothing = [];
    const hear = e => { const o = e.body; if (o && o.type === 2 && (o.shapes[0].halfExtents)) { const n = e.contact.ni; if (Math.abs(n.y) < 0.5) hits.push([+b.position.x.toFixed(1), +b.position.z.toFixed(1), o.forest ?? 'other']); } }; b.addEventListener('collide', hear);
    // What else there is to drive on: streets of the cities that are on, roads of the island that are left, as they are drawn.
    const lines = []; for (const [c, dir] of [['tokyo', 'tokyo'], ['west', 'westcoast']]) if (w[c]) { const M = await import(`/js/world2/${dir}/net.js`); for (const s of M.streets) if (s.k === 'link') lines.push([s.id, Array.from({length: Math.ceil(s.len / 2) + 1}, (_, i) => { const a = M.along(s, Math.min(s.len, i * 2)); return [a.x, a.z]; }), 60, s.half]); }
    if (w.cbd) { const {planCity} = await import('/js/world2/cbd/city.js'), c = planCity(() => 0); for (const s of c.streets) if (s.a[1] === -160 && s.b[1] === -160) lines.push(['downtown ' + s.id, Array.from({length: 61}, (_, i) => [s.a[0] + (s.b[0] - s.a[0]) * i / 60, -160]), 60, s.half]); for (const o of c.roads) lines.push(['downtown road ' + o.id, o.path, 60, 4]); }
    let left = {roads: ROADS2, junctions: JUNCTIONS, decks: DECKS}; if (w.tokyo) left = (await import('/js/world2/tokyo/land.js')).cut(left.roads, left.junctions, left.decks); if (w.west) left = (await import('/js/world2/westcoast/land.js')).cut(left); left = L.cut(left, {cbd: !!w.cbd, tokyo: !!w.tokyo, west: !!w.west});
    for (const o of left.roads) lines.push([o.id, o.pts, DECKS.some(d => d.id === o.id) ? 400 : 60, o.half]);
    for (const l of lines) { const p = l[1], q = []; for (let i = 1; i < p.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 2)); for (let k = 0; k < n; k++) q.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / n, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / n]); } q.push([...p.at(-1)]); l[1] = q; }
    // Beyond an end: the line within 30 cm that goes on in the same direction (5 degrees), 60 m of it, or a whole bridge.
    const beyond = (r, e) => { const i = e ? r.n : 0, k = e ? r.n - 1 : 1, x = r.x[i], z = r.z[i], l = Math.hypot(x - r.x[k], z - r.z[k]), ux = (x - r.x[k]) / l, uz = (z - r.z[k]) / l; if (!(e ? r.to : r.from)?.join) return []; let best = null;
        for (const [id, p, reach] of lines) { let c = [9, 0]; p.forEach((q, n) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < c[0]) c = [d, n]; }); if (c[0] > 1.1) continue; for (const s of [-1, 1]) { const P = []; for (let n = c[1] + s, m = 0; p[n] && m < reach; n += s) { if ((p[n][0] - x) * ux + (p[n][1] - z) * uz < 0.6) continue; const f = P.at(-1) || [x, z]; m += Math.hypot(p[n][0] - f[0], p[n][1] - f[1]); P.push([p[n][0], p[n][1]]); } if (P.length < 2) continue; const h = Math.hypot(P[1][0] - x, P[1][1] - z), t = ((P[1][0] - x) * ux + (P[1][1] - z) * uz) / h; if (t > 0.985 && (!best || t > best[0])) best = [t, P, id]; } }
        if (!best) { nothing.push([r.id, e]); return []; } let m = 0; best[1].forEach((q, n) => { const f = n ? best[1][n - 1] : [x, z]; m += Math.hypot(q[0] - f[0], q[1] - f[1]); }); joined.push([r.id, best[2], Math.round(m)]); return best[1]; };
    const ways = []; for (const r of net.roads) { if (r.len < 40 || ids && !ids.includes(r.id)) continue; const mid = []; for (let i = 0; i <= r.n; i++) mid.push([r.x[i], r.z[i]]);
        const line = [...beyond(r, 0).reverse(), ...mid, ...beyond(r, 1)], fast = r.cls === 'highway' ? 33.4 : 22.3; ways.push({id: r.id + '+', line, fast}, {id: r.id + '-', line: line.slice().reverse(), fast}); }
    const paved = (x, z) => { for (const n of N.near(net, x, z)) if (n.d < N.halfAt(n.r, n.q) + 0.05) return true; if (net.junctions.some(j => N.paved(j, x, z))) return true; for (const [, p, , h] of lines) for (let i = 1; i < p.length; i++) { const a = p[i - 1], u = p[i][0] - a[0], v = p[i][1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); if (Math.hypot(x - a[0] - t * u, z - a[1] - t * v) < h + 0.05) return true; } return false; };
    // Turns: in along one arm, round the middle, out along the other; the widest bend that keeps a car's width on the paving.
    // Two arms less than 30 degrees apart are a fork: from one to the other is turning back, which no line 2 m from another can
    // show. It is driven with the wheel, as wide as the car needs, and judged by the paving and not by the line.
    if (!ids || ids.includes('turns')) for (const j of net.junctions) for (const a of j.arms) for (const c of j.arms) if (a !== c) { let line; for (const part of [1, 0.8, 0.65, 0.5, 0.35, 0.25]) { line = []; const ma = Math.min(a.len - 1, (a.mouth + 3) * part), mc = Math.min(c.len - 1, (c.mouth + 3) * part), la = Math.min(a.len, 60), lc = Math.min(c.len, 60); for (let u = la; u > ma; u -= 2) line.push(j.at(a, u)); const p = j.at(a, ma), q = j.at(c, mc); for (let i = 0; i <= 16; i++) { const t = i / 16; line.push([(1 - t) * (1 - t) * p[0] + 2 * t * (1 - t) * j.x + t * t * q[0], (1 - t) * (1 - t) * p[1] + 2 * t * (1 - t) * j.z + t * t * q[1]]); } for (let u = mc + 2; u < lc; u += 2) line.push(j.at(c, u)); if (line.every((q, i) => { const e = line[i + 1]; if (!e) return true; const l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, ux = (e[0] - q[0]) / l, uz = (e[1] - q[1]) / l; return [0.7, 2, 3.3].every(o => paved(q[0] - uz * o, q[1] + ux * o)); })) break; } ways.push({id: j.id + ' ' + a.r.id + (a.s > 0 ? '+' : '-') + ' > ' + c.r.id + (c.s > 0 ? '+' : '-'), line, fast: 13, turn: true, back: (() => { const p = j.at(a, 20), q = j.at(c, 20); return Math.abs(Math.atan2((p[0] - j.x) * (q[1] - j.z) - (p[1] - j.z) * (q[0] - j.x), (p[0] - j.x) * (q[0] - j.x) + (p[1] - j.z) * (q[1] - j.z))) < Math.PI / 6; })()}); }
    for (const [k, {id, line, fast, turn: bends, back}] of ways.entries()) {
        if (k % parts !== part) continue; const wheel = free || back, S = [0]; for (let i = 1; i < line.length; i++) S.push(S[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const long = S.at(-1); let at = 0;
        const P = u => { u = Math.max(0, Math.min(long, u)); while (at > 0 && S[at] > u) at--; while (at < S.length - 2 && S[at + 1] < u) at++; const a = line[at], c = line[at + 1], l = S[at + 1] - S[at] || 1, t = (u - S[at]) / l, ux = (c[0] - a[0]) / l, uz = (c[1] - a[1]) / l; return [a[0] + (c[0] - a[0]) * t - uz * 2, a[1] + (c[1] - a[1]) * t + ux * 2, ux, uz]; };
        const grip = wheel ? 3.6 : 6.5, limit = u => { let v = fast; for (const q of [4, 12, 24, 40]) { const a = P(u + q - 6), c = P(u + q + 6), d = Math.abs(Math.atan2(a[2] * c[3] - a[3] * c[2], a[2] * c[2] + a[3] * c[3])); if (d > 0.02) v = Math.min(v, Math.sqrt(grip * 12 / d) + q * (wheel ? 0.12 : 0.22)); } return v; };
        let u = 4; const s = P(u); M.car(s[0], s[1], Math.atan2(s[2], s[3]), 10, w.deckHeightAt(s[0], s[1]) ?? w.heightAt(s[0], s[1])); hits = []; let y = b.position.y - 0.9, n = 0, top = 0, slow = 99, gap = 0, where = null, stuck = null, wide = 0, air = 0, far = 0, bump = 0, off = 0, offAt = null;
        while (u < long - 8 && n++ < 9000) {
            const v = limit(u), k0 = Math.hypot(b.velocity.x, b.velocity.z); INPUT.forward = k0 < v; H.step();
            for (let k = 0; k < 6 && u < long - 8; k++) { const p = P(u), q = (b.position.x - p[0]) * p[2] + (b.position.z - p[1]) * p[3]; if (q <= 0) break; u += Math.max(0.05, q); }
            const here = P(u), k = Math.min(Math.hypot(b.velocity.x, b.velocity.z), wheel ? 99 : v + 1), f = b.quaternion.vmult(new V(0, 0, 1)), now = Math.atan2(f.x, f.z);
            if (wheel) { const l = 5 + k * 0.32, p = P(u + l), d = Math.hypot(p[0] - b.position.x, p[1] - b.position.z), t = Math.atan2(p[0] - b.position.x, p[1] - b.position.z) - now, a = Math.atan(2.8 * 2 * Math.sin(t) / d); INPUT.joyActive = true; INPUT.joyX = -Math.max(-1, Math.min(1, a / (0.5 * Math.max(0.42, 1 - k / 78)))); INPUT.backward = k > v + 1; }
            else { const p = P(u + 5), yaw = Math.atan2(p[0] - b.position.x, p[1] - b.position.z), d = Math.atan2(Math.sin(yaw - now), Math.cos(yaw - now)), turn = new b.quaternion.constructor(0, Math.sin(d / 2), 0, Math.cos(d / 2)); turn.mult(b.quaternion, b.quaternion); b.angularVelocity.y = 0; b.velocity.x = Math.sin(yaw) * k; b.velocity.z = Math.cos(yaw) * k; }
            // The four corners of the car stay on paving.
            if (n % 6 === 0 && u > 8) for (const [i, o] of [[1.5, 0.9], [1.5, -0.9], [-1.5, 0.9], [-1.5, -0.9]]) { const g = Math.atan2(f.x, f.z), x = b.position.x + Math.sin(g) * i + Math.cos(g) * o, z = b.position.z + Math.cos(g) * i - Math.sin(g) * o; if (!paved(x, z)) { off++; offAt ||= [+x.toFixed(1), +z.toFixed(1)]; } }
            wide = Math.max(wide, Math.hypot(b.position.x - here[0], b.position.z - here[1])); if (n > 60) { top = Math.max(top, k); if (k < slow) { slow = k; stuck = [+b.position.x.toFixed(1), +b.position.z.toFixed(1)]; } const g = w.deckHeightAt(b.position.x, b.position.z, y + 0.6) ?? w.heightAt(b.position.x, b.position.z), e = H.tire() - g; if (Math.abs(e) > 0.12) air++; if (Math.abs(e) > gap) { gap = Math.abs(e); where = [+b.position.x.toFixed(1), +b.position.z.toFixed(1), +H.tire().toFixed(2), +g.toFixed(2)]; } bump = Math.max(bump, Math.abs(g - y) - k / 60 * 0.13); y = g; } else y = w.deckHeightAt(b.position.x, b.position.z, y + 0.6) ?? w.heightAt(b.position.x, b.position.z);
            far = n; if (n % 400 === 0) await C.wait(0);
        }
        out.push({id, metres: Math.round(long), done: u >= long - 8, kmh: Math.round(top * 3.6), slow: Math.round(slow * 3.6), stuck: slow < 4 ? stuck : 0, gap: +gap.toFixed(3), step: +bump.toFixed(3), where: gap > 0.2 ? where : 0, loose: +(air / far).toFixed(4), wide: +wide.toFixed(1), hits: hits.length, at: hits.slice(0, 2), off, offAt, turn: !!bends, back: !!back}); INPUT.joyActive = false; INPUT.joyX = 0; INPUT.backward = false;
    }
    INPUT.joyActive = false; INPUT.joyX = 0; INPUT.backward = false; M.stop(); b.removeEventListener('collide', hear); return {runs: out, joined, nothing};
}"""


def ride(a, profile, free=False):
    part, parts = map(int, a.part.split('/'))
    query = a.query or FLAG
    ctx, page, errors, _ = t.session(a, profile, query, viewport=(320, 148))
    page.evaluate(t.MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(RIDE, [part, parts, a.view.split(',') if a.view else None, free])
    ctx.close()
    nothing, joined, r = r['nothing'], r['joined'], r['runs']
    # Without downtown the highway begins where the freeway of today does, with no road before it (the spec keeps that start).
    if 'cbd=1' not in query:
        nothing = [q for q in nothing if q != ['highway', 0]]
    # On the ground: never more than 20 cm from it, and away from it by more than 12 cm in less than 1 of 50 steps; on paving all
    # the way. Tight turns are slow.
    bad = [q for q in r if not q['done'] or q['slow'] < (8 if q['turn'] or free else 14) or q['gap'] > 0.2 or q['step'] > 0.05 or q['loose'] > 0.02 or q['hits'] or q['wide'] > (99 if q['back'] else 4.2 if q['turn'] else 3.2) or q['off']]
    return bool(r) and not bad and not nothing and not errors, dict(part=a.part, bad=bad[:8], badCount=len(bad), endsWithoutRoad=nothing, runs=len(r), turns=sum(q['turn'] for q in r), metres=sum(q['metres'] for q in r), worstGap=max(q['gap'] for q in r), worstStep=max(q['step'] for q in r), widest=max(q['wide'] for q in r), top=max(q['kmh'] for q in r), slowest=min(q['slow'] for q in r), goesOnTo=joined, errors=errors[:3])


def drive(a, profile):
    return ride(a, profile, True)


WALK = """async () => {
    const {world2: w, PLAYER} = __VH, P = PLAYER.body.position, {L, N} = await C.town(), F = w.forest, K = F.kit, net = F.net, out = {walks: 0, trunks: 0, passed: 0, swims: 0, bad: []}, D = await import('/js/world2/forest/data.js'), {CLASSES, SOLID} = await import('/js/world2/forest/plan.js');
    // Straight at trunks, slowly enough to be stopped: nobody goes through.
    const S = K.solids, trees = []; for (let i = 0; i < S.length / SOLID; i += 997) if (S[i * SOLID] < 3) trees.push(i);
    for (const i of trees.slice(0, 24)) { const x = S[i * SOLID + 1], z = S[i * SOLID + 3], r = CLASSES[S[i * SOLID]][0]; let a = -1; for (let k = 0; k < 12 && a < 0; k++) { const q = k * Math.PI / 6; let ok = true; for (let j = 0; j < S.length / SOLID && ok; j++) if (j !== i && Math.hypot(S[j * SOLID + 1] - x - 1.6 * Math.cos(q), S[j * SOLID + 3] - z - 1.6 * Math.sin(q)) < 1.5) ok = false; if (ok && !w.waterAt(x + 3 * Math.cos(q), z + 3 * Math.sin(q))) a = q; } if (a < 0) continue;
        const from = [x + 3 * Math.cos(a), z + 3 * Math.sin(a)], to = [x - 3 * Math.cos(a), z - 3 * Math.sin(a)]; M.foot(from[0], from[1], Math.atan2(to[0] - from[0], to[1] - from[1])); __VH.CAM.yaw = Math.atan2(to[0] - from[0], to[1] - from[1]); let near = 9; for (let k = 0; k < 90; k++) { H.step(); near = Math.min(near, Math.hypot(P.x - x, P.z - z)); } out.trunks++; if (near < r + 0.1) { out.passed++; out.bad.push(['trunk', +x.toFixed(1), +z.toFixed(1), +near.toFixed(2), r]); } }
    // Along the verge of every road the feet stay on the ground.
    for (const r of net.roads) for (const s of [-1, 1]) { const pts = []; for (let q = 30; q < Math.min(r.len - 30, 150); q += 3) { const a = N.along(r, q), o = s * (N.halfAt(r, q) + 1.4); pts.push([a.x + a.nx * o, a.z + a.nz * o]); } if (pts.length < 6 || r.bridge) continue; const g = M.walk(pts, null, null, 2400); out.walks++; if (g.low < -0.4) out.bad.push(['verge', r.id, s, g]); }
    // Into the reservoir from the shore, 30 m out, and back on land.
    for (const deg of [150, 200, 250, 60, 100]) { const [x, z] = L.shoreAt(deg * Math.PI / 180), l = Math.hypot(x - D.LAKE.x, z - D.LAKE.z), ux = (D.LAKE.x - x) / l, uz = (D.LAKE.z - z) / l, line = []; for (let k = -5; k <= 32; k += 3) line.push([x + ux * k, z + uz * k]); let wet = 0, deep = 0; const old = H.step; H.step = (...a) => { old(...a); const q = w.waterAt(P.x, P.z); if (q && P.y - 1.22 < q.level - 0.2) { wet++; deep = Math.max(deep, q.depth); } }; const a = M.walk(line, null, () => -99, 3000), b = M.walk(line.slice().reverse(), D.LAKE.level - 1.2, () => -99, 3000); H.step = old; out.swims++; if (!a.done || !b.done || wet < 40 || deep < 1.2 || b.end[1] < D.LAKE.level - 0.3) out.bad.push(['swim', deg, a, b, wet, +deep.toFixed(2)]); }
    { const line = L.damLine(14).slice(1, -1), r = M.walk(line, L.DAM_TOP, null, 4000); out.dam = r; if (!r.done || r.low < -0.4 || Math.abs(r.end[1] - L.DAM_TOP) > 0.4) out.bad.push(['dam', r]); }
    M.stop(); return out;
}"""


def walk(a, profile):
    ctx, page, errors, _ = t.session(a, profile, viewport=(320, 148))
    page.evaluate(t.MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(WALK)
    ctx.close()
    return r['trunks'] >= 12 and r['swims'] == 5 and not r['bad'] and not errors, dict(**r, errors=errors[:3])


def stills(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = t.session(a, profile, viewport=(400, 185))
    r = page.evaluate(t.STILLS, [list(VIEWS.values()), part, parts])
    ctx.close()
    bad = [q for q in ('nonFinite', 'black', 'glErrors', 'changed', 'flips') if r.get(q)]
    return not errors and not bad, dict(part=a.part, bad=bad, **r, errors=errors[:3])


# ---- cover: one tree of each shape alone in the wood
SPOT = (1130, 16.5)      # beside the highway
ONE = """
export function* trees() { const n = VARIANTS.length, list = new Float32Array(n * TREE), first = new Uint32Array(CELLS + 1), c = cellOf(%f, %f); for (let i = 0; i < n; i++) list.set([%f, foot(%f, %f) - 0.1, %f, 1, 0.7, 0.01, 0.5, i], i * TREE); first.fill(n, c + 1); return { list, first }; }
""" % (*SPOT, SPOT[0], *SPOT, SPOT[1])


def alone(a, profile, viewport):
    """The game with the plan of the woods replaced by one tree of each shape at SPOT (K.start picks which is there)."""
    source, new = (Path(__file__).parents[2] / 'js/world2/forest/plan.js').read_text().replace('export function* trees(', 'function* woods(') + ONE, a.browser.new_context

    def patched(**kw):
        c = new(**{**kw, 'device_scale_factor': 1})
        c.route('**/js/world2/forest/plan.js*', lambda route: route.fulfill(body=source, content_type='text/javascript'))
        return c
    a.browser.new_context = patched
    try:
        ctx, page, errors, _ = t.session(a, profile, viewport=viewport)
    finally:
        a.browser.new_context = new
    return ctx, page, errors


# What a tree covers is drawn before black and before white: the difference is what shows through. `form` puts one form of the
# tree there whatever the distance; without it the game's own lists and shaders decide.
COVER = """async ([x, z, tall]) => {
    for (let i = 0; i < 400 && !__VH.STATE.ferrariLOD; i++) await C.wait(20); await C.enter(x - 30, z - 8); const {world2: g, camera, renderer, THREE: T, PLAYER, scene} = __VH, F = g.forest, K = F.kit, cell = F.cellOf(x, z), M = K.mats, U = M.shared, P = await import('/js/world2/forest/plan.js'), y = P.foot(x, z);
    S.scan = false; C.hour(13); S.draw(); const many = U.uSoft.value ? 4 : 0, size = 512, rt = new T.WebGLRenderTarget(size, size, {samples: many, type: T.UnsignedByteType}), px = [0, 1].map(() => new Uint8Array(size * size * 4)), parts = [K.near, K.mid, K.distant], keep = U.uReach.value.clone(), eye = new T.PerspectiveCamera(20, 1, 0.3, 600), old = scene.background;
    const inCity = K.group.children.map(c => c.visible), away = [];
    const shot = () => { const was = renderer.getRenderTarget(), tone = renderer.toneMapping, auto = renderer.shadowMap.autoUpdate, clear = new T.Color(), a = renderer.getClearAlpha(); renderer.getClearColor(clear); renderer.toneMapping = T.NoToneMapping; renderer.shadowMap.autoUpdate = false; const kids = scene.children.map(c => c.visible), fog = scene.fog; scene.children.forEach(c => { if (!c.isLight) c.visible = c === K.group; }); scene.fog = fog; scene.background = null; K.group.children.forEach(c => { c.userData.on = c.visible; c.visible = c.visible && parts.includes(c); });
        for (const i of [0, 1]) { renderer.setClearColor(i ? 0xffffff : 0, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, eye); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px[i]); }
        K.group.children.forEach(c => { c.visible = c.userData.on; }); scene.children.forEach((c, i) => { c.visible = kids[i]; }); scene.background = old; renderer.setRenderTarget(was); renderer.toneMapping = tone; renderer.shadowMap.autoUpdate = auto; renderer.setClearColor(clear, a);
        const a0 = new Float32Array(size * size), c = [0, 0, 0]; let sum = 0; for (let i = 0; i < size * size; i++) { const k = i * 4, v = 1 - Math.max(0, px[1][k + 1] - px[0][k + 1]) / 255; if (v < 0.004) continue; a0[i] = v; sum += v; for (let q = 0; q < 3; q++) c[q] += px[0][k + q]; } return {sum, a: a0, c: c.map(q => q / Math.max(sum, 1))}; };
    // The eye stands at 1.5 m, d metres off in the direction of the road; the picture is always as high as the tree, at the size
    // it has on a screen 390 lines high with the game's camera (62 degrees).
    const look = (d, h) => { eye.position.set(x - d, y + 1.5, z); const lines = size, wide = 2 * Math.atan(Math.tan(31 * Math.PI / 180) * lines / 390) * 180 / Math.PI; eye.fov = wide; eye.aspect = 1; eye.updateProjectionMatrix(); eye.lookAt(x, y + h * 0.45, z); eye.updateMatrixWorld(true); };
    const put = d => { PLAYER.body.position.set(x - d, y, z); camera.position.copy(eye.position); camera.quaternion.copy(eye.quaternion); camera.fov = eye.fov; camera.aspect = 1; camera.near = eye.near; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); g.update(x - d, z, 0); K.dirty = true; F.attach(renderer, camera); };
    const rows = [], [NEAR, MID] = F.levels, was = [camera.fov, camera.aspect, camera.near];
    for (let v = 0; v < 16; v++) { K.start.fill(v, 0, cell + 1); K.start.fill(v + 1, cell + 1); K.under.clear(); const h = tall[v], row = {v};
        const form = (d, f) => { look(d, h); put(d); U.uReach.value.set(f === 0 ? 1e4 : -99, f === 1 ? 1e4 : f === 0 ? -99 : -99, keep.z, keep.w); for (const [m, on] of [[K.near, f === 0], [K.mid, f === 1]]) { m.list.array.set([K.places[v * 4], K.places[v * 4 + 1], K.places[v * 4 + 2]], 0); m.list.clearUpdateRanges(); m.list.needsUpdate = true; m.n = on ? 1 : 0; m.geometry.instanceCount = m.n; m.visible = on; } K.distant.visible = f === 2; const s = shot(); U.uReach.value.copy(keep); return s; };
        const own = d => { look(d, h); put(d); return shot(); };
        // Covered share of the picture at each distance, times distance squared: what the same tree covers if none of it thins out.
        const full = form(30, 0).sum * 900; row.at = {}; for (const d of [30, 60, 100, 150, 250]) row.at[d] = +(own(d).sum * d * d / full).toFixed(3); row.nearAt = {}; for (const d of [30, 150]) row.nearAt[d] = +(form(d, 0).sum * d * d / full).toFixed(3);
        // One form against the next where they change over: how much more or less they cover, how much of the outline is the
        // same, how the colour differs (0 to 1).
        row.change = [[NEAR - 2, 0, 1], [MID - 4, 1, 2]].map(([d, p, q]) => { const a = form(d, p), b = form(d, q); let i = 0, u = 0; for (let k = 0; k < a.a.length; k++) { i += Math.min(a.a[k], b.a[k]); u += Math.max(a.a[k], b.a[k]); } return {at: d, covers: +(b.sum / a.sum).toFixed(3), same: +(i / u).toFixed(3), colour: +(Math.max(...a.c.map((c, k) => Math.abs(c - b.c[k]))) / 255).toFixed(3)}; });
        // And the game's own change, 40 cm at a time over both, against the full model at the same distance: the most the cover
        // jumps from one step to the next, and the least of it.
        let jump = 0, least = 9, before = 0, at = 0; for (let d = NEAR - 8; d <= MID + 4; d += d < NEAR + 4 || d > MID - 10 ? 0.4 : 2) { const s = own(d).sum / form(d, 0).sum; least = Math.min(least, s); if (before && Math.abs(s - before) > jump) { jump = Math.abs(s - before); at = d; } before = s; } row.jump = +jump.toFixed(3); row.jumpAt = +at.toFixed(1); row.least = +least.toFixed(3); rows.push(row); await C.wait(0); }
    [camera.fov, camera.aspect, camera.near] = was; camera.updateProjectionMatrix(); rt.dispose(); S.scan = true; return {rows, levels: [NEAR, MID], samples: many};
}"""


def cover(a, profile):
    ctx, page, errors = alone(a, profile, (480, 270))
    tall = [22, 23.6, 25.3, 27.6, 29.6, 31.7, 11.8, 12.7, 13.5, 25.8, 27.6, 29.5, 17.5, 19.5, 16.5, 17.6]
    r = page.evaluate(COVER, [*SPOT, tall])
    ctx.close()
    names = [f'{k} {i + 1}' for k, n in (('spruce', 3), ('tall', 3), ('fir', 3), ('pine', 3), ('aspen', 2), ('birch', 2)) for i in range(n)]
    rows, bad = r.pop('rows'), []
    for q in rows:
        q['v'] = names[q['v']]
        if not all(0.8 <= q['at'][d] <= 1.4 for d in ('30', '60', '100', '150', '250')) or q['jump'] > 0.08 or q['least'] < 0.78 or any(not 0.8 <= c['covers'] <= 1.25 or c['colour'] > 0.1 for c in q['change']):
            bad.append(q['v'])
    return not bad and not errors, dict(**r, bad=bad, rows=rows, errors=errors[:3])


def budget(a, profile):
    calls, triangles = t.LIMIT.get(profile, t.LIMIT['other'])
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = t.session(a, profile, viewport=(844, 390))
    r = page.evaluate(t.BUDGET, list(VIEWS.items())[part::parts])
    ctx.close()
    rows = r.pop('rows')
    over = [v['name'] for v in rows if v['calls'] > calls or v['triangles'] > triangles]
    return not over and not r['overflow'] and not r['dropped'] and not errors, dict(part=a.part, limit=[calls, triangles], judged='scene without the car', scene=[max(v['calls'] for v in rows), max(v['triangles'] for v in rows)], wholeFrame=[max(v['full'][k] for v in rows) for k in (0, 1)], car=[max(v['full'][0] - v['calls'] for v in rows), max(v['full'][1] - v['triangles'] for v in rows)], over=over, views=len(rows), top=[[v['name'], *v['full'], v['calls'], v['triangles']] for v in sorted(rows, key=lambda v: -v['full'][0])[:4]], **r, errors=errors[:3])


# The same car in the same place in front of street views of the west city and Tokyo, with the forest off.
def car(a, profile):
    out = {}
    for city, query, file, names in (('west', '?world=2&west=1', 'westcoast_views.json', ('A spire avenue', 'G park fountain')), ('tokyo', '?world=2&tokyo=1', 'tokyo_views.json', ('A neon avenue', 'B old street'))):
        views = json.loads((Path(__file__).parent / file).read_text())
        with elsewhere(city):
            ctx, page, errors, _ = t.session(a, profile, query, viewport=(844, 390))
        out[city] = page.evaluate("async views => { if (!await CAR.ready()) throw new Error('no car model'); const rows = []; for (const [n, v] of views) { C.hour(13); await C.view(C.eye(v)); CAR.put(C.eye(v)); C.count(); const full = C.count(); CAR.show(false); C.count(); rows.push([n, 'whole', full, 'scene', C.count()]); } return rows; }", [[n, v] for n, v in views.items() if n in names])
        ctx.close()
    return True, dict(limit=t.LIMIT.get(profile, t.LIMIT['other']), **out)


class elsewhere:
    """Page helpers for another city while its session opens."""
    def __init__(self, city):
        self.city = city

    def __enter__(self):
        self.old = t.HELP
        if self.city != 'forest':
            t.HELP = t.HELP.replace('forest', self.city).replace('/js/world2/west/', '/js/world2/westcoast/')

    def __exit__(self, *_):
        t.HELP = self.old


# ---- frame
# After 40 frames of warming up every frame after the first three of a view counts, in each view by day and by night, the player's car in the picture at both places.
FRAME = """async ([views, city, count]) => {
    const {world2: w, renderer} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), out = []; S.scan = false; if (!await CAR.ready()) throw new Error('no car model');
    // Warming up: what the game still does after loading falls into 40 frames of the first view that are not measured.
    const warm = views.length ? [[...views[0], 40]] : []; for (const [n, v, h, idle] of [...warm, ...views]) {
        C.hour(h); const e = C.eye(v), g = city ? w.west : w.forest; C.set(e); w.prime(e[0], e[2]); for (let i = 0; i < 4000 && !g.settled; i++) { C.set(e); w.update(e[0], e[2], 1 / 60); S.draw(); await C.wait(1); } CAR.put(e); await C.wait(1200);      // the workers and the collector have finished
        const ms = []; for (let i = 0; i < (idle || count) + 3; i++) { if (i % 10 === 3) await C.wait(5); const a = performance.now(); w.update(e[0], e[2], 1 / 60); C.set(e); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 2) ms.push(performance.now() - a); }
        if (!idle) out.push([n, h, ms.map(q => +q.toFixed(1))]);
    }
    S.scan = true; return out;
}"""
ROUNDS = 3
STREETS = ('A spire avenue', 'I boulevard neon', 'C palm boulevard', 'H cable car street', 'B hill street', 'hill street east', 'F wharf')


def frame(a, profile):
    """Give --part i/n for a share of the views of both places; the numbers of all shares belong together (each is printed)."""
    part, parts = map(int, a.part.split('/'))
    west = json.loads((Path(__file__).parent / 'westcoast_views.json').read_text())
    # Three rounds, the two places in turn, so that a hiccup of the machine does not fall on one view alone; every frame counts.
    rows, worst, all_ = {}, {}, {'west': {}, 'forest': {}}
    for _ in range(ROUNDS):
        for name, query, views, names in (('west', '?world=2&west=1', west, STREETS), ('forest', FLAG, VIEWS, tuple(VIEWS))):
            todo = [[n, views[n], h] for n in names for h in (13, 21.5)][part::parts]
            with elsewhere(name):
                ctx, page, errors, _ = t.session(a, profile, query, viewport=(844, 390))
            for n, h, ms in page.evaluate(FRAME, [todo, name == 'west', a.frames]):
                all_[name].setdefault((n, h), []).extend(ms)
            ctx.close()
    for name, got in all_.items():
        rows[name] = [[n, h, round(median(ms), 1), round(sorted(ms)[math.ceil(0.95 * len(ms)) - 1], 1), round(max(ms), 1)] for (n, h), ms in got.items()]
        worst[name] = max(rows[name], key=lambda q: q[3])
    return worst['forest'][3] <= worst['west'][3], dict(part=a.part, frames=a.frames * ROUNDS, worst=worst, columns='view, hour, median, p95, max', each=rows, views={k: len(v) for k, v in rows.items()})


def tidy(gate, resident):
    def run(a, profile):
        ok, row = gate(a, profile)
        if resident and 'heap' in row:
            ok = row['heap']['residentMiB'] <= 25 and row['heap']['afterMiB'] <= 0.25 and not row['errors']
        return ok, row
    return run


def every(a, profile):
    ctx, page, errors, cdp = t.session(a, profile, FIVE + '&forest=1', viewport=(844, 390))
    pick = [n for i, n in enumerate(VIEWS) if n in ('golden highway', 'highway curve', 'junction I12', 'tokyo gate', 'shore west', 'river west', 'over the hills', 'east end')]
    r = page.evaluate(t.BUDGET, [[n, VIEWS[n]] for n in pick])
    total = round(min(heap(page, cdp)['total'] for _ in range(2)) / t.MIB, 1)
    ctx.close()
    rows = r['rows']
    limit, scene, whole = t.LIMIT.get(profile, t.LIMIT['other']), [max(v['calls'] for v in rows), max(v['triangles'] for v in rows)], [max(v['full'][k] for v in rows) for k in (0, 1)]
    return scene[0] <= limit[0] and scene[1] <= limit[1] and not r['overflow'] and not errors, dict(limit=limit, scene=scene, wholeFrame=whole, car=[max(v['full'][0] - v['calls'] for v in rows), max(v['full'][1] - v['triangles'] for v in rows)], forest=[max(v['own'] for v in rows), max(v['ownTriangles'] for v in rows)], views=[[v['name'], *v['full'], v['calls'], v['triangles'], v['own'], v['ownTriangles']] for v in rows], heapMiB=total, overflow=r['overflow'], errors=errors[:3])


GATES = dict(off=off, ride=ride, drive=drive, walk=walk, stills=stills, cover=cover, budget=budget, car=car, heap=tidy(t.tk9heap, True), show=t.tk9show, leak=t.tk9leak, frame=frame, all=every)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(GATES))
    p.add_argument('--part', default='0/1')
    p.add_argument('--frames', type=int, default=30, help='frame: frames a view in each of three rounds')
    p.add_argument('--cycles', type=int, default=3)
    p.add_argument('--view', default='')
    p.add_argument('--query', default='')
    p.add_argument('--all', action='store_true', help='ride, drive: with every city')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    a.baseline = False
    a.query = a.query or (FIVE + '&forest=1' if a.all else '')
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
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
