#!/usr/bin/env python3
"""T-045 browser gates of the forest (?world=2&forest=1). Numbers without a browser: forest_check.mjs.

  off     without the flag the game is the merge base: state, collisions, heights, draws, files (also with the five cities)
  ride    the car drives every road both ways at speed, over each join on to the older road, through junctions, over both bridges
  walk    a runner leaves the road into the wood and is stopped by trunks; swims in the reservoir and gets out; walks the dam
  stills  no black, non-finite, flickering or changing picture at any view, day, dusk and night
  budget  draws and triangles at every view of forest_views.json, day and night
  heap, show, leak   memory while there and after leaving, time of arrival, three visits without a rest
  frame   time of a frame at the forest's views against the worst street view of the west-coast city, in one page
  all     every city and the forest at once: reported
`python3 forest_check.py --only ride --part 0/4 PHONE_MED`; CHROMIUM names the browser."""
import argparse
import http.server
import json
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
# The player's parked car (some 50 to 120 draws, wherever it stands) is left out, as it is in the views of the other cities,
# which are far from where it is parked; `car` reports what it adds here.
_a = 'const [calls, triangles] = C.count();'
assert t.BUDGET.count(_a) == 1 and t.BUDGET.count('triangles, own:') == 1
t.BUDGET = t.BUDGET.replace(_a, 'const full = C.count(); const parts = [H.car.chassisGroup, ...H.car.wheelMeshes]; parts.forEach(m => { m.visible = false; }); C.count(); const [calls, triangles] = C.count();').replace('triangles, own:', 'triangles, car: full[0] - calls, own:').replace('t.group.visible = true; overflow', 't.group.visible = true; parts.forEach(m => { m.visible = true; }); overflow')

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


# ---- ride: over the join on to what is there, and back. A way is [x, z, y, speed] every 2 m along the right lane.
RIDE = """async ([part, parts, ids]) => {
    const {world2: w, INPUT} = __VH, b = H.b, out = [], {L, N} = await C.town(), {ROADS2} = await import('/js/world2/roads.js'), net = w.forest.net, V = b.position.constructor; let hits = []; const joined = [];
    const hear = e => { const o = e.body; if (o && o.type === 2 && (o.shapes[0].halfExtents)) { const n = e.contact.ni; if (Math.abs(n.y) < 0.5) hits.push([+b.position.x.toFixed(1), +b.position.z.toFixed(1), o.forest ?? 'other']); } }; b.addEventListener('collide', hear);
    // Beyond a join: the street of the city that comes out there, or the older road of that name, away from it, up to 60 m.
    const link = []; for (const [c, dir] of [['tokyo', 'tokyo'], ['west', 'westcoast']]) if (w[c]) { const M = await import(`/js/world2/${dir}/net.js`); for (const s of M.streets) if (s.k === 'link') link.push(q => M.along(s, q), s); }
    const beyond = (e, x, z, ux, uz) => { for (let i = 0; e?.join && i < link.length; i += 2) { const f = link[i], l = link[i + 1].len, best = [1e9, 0]; for (let q = 0; q <= l; q += 0.5) { const a = f(q), d = Math.hypot(a.x - x, a.z - z); if (d < best[0]) { best[0] = d; best[1] = q; } } if (best[0] > 3) continue; const a = f(best[1]), k = a.tx * ux + a.tz * uz > 0 ? 1 : -1, P = []; for (let q = 2; q <= 60; q += 2) { const g = best[1] + k * q; if (g < 0 || g > l) break; const c = f(g); P.push([c.x, c.z]); } if (P.length > 4) { joined.push([e.join, +best[0].toFixed(2), link[i + 1].id]); return P; } }
        const r = e?.join && ROADS2.find(r => r.id === e.join), P = []; if (!r) return e?.join && !/^I12/.test(e.join) ? [4, 8, 12, 16].map(k => [x + ux * k, z + uz * k]) : P; let k = 0; r.pts.forEach((p, i) => { if (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(r.pts[k][0] - x, r.pts[k][1] - z)) k = i; }); const q = r.pts[k + 1] && (r.pts[k + 1][0] - x) * ux + (r.pts[k + 1][1] - z) * uz > 0 ? 1 : -1; for (let i = k + q, l = 0; r.pts[i] && l < 60; i += q) { l += Math.hypot(r.pts[i][0] - r.pts[i - q][0], r.pts[i][1] - r.pts[i - q][1]); P.push(r.pts[i]); } return P; };
    const ways = []; for (const r of net.roads) { if (r.len < 40 || ids && !ids.includes(r.id)) continue; const mid = []; for (let i = 0; i <= r.n; i++) mid.push([r.x[i], r.z[i]]);
        const line = [...beyond(r.from, r.x[0], r.z[0], -r.tx[0], -r.tz[0]).reverse(), ...mid, ...beyond(r.to, r.x[r.n], r.z[r.n], r.tx[r.n], r.tz[r.n])], fast = r.cls === 'highway' ? 33.4 : 22.3; ways.push({id: r.id + '+', line, fast}, {id: r.id + '-', line: line.slice().reverse(), fast}); }
    for (const [k, {id, line, fast}] of ways.entries()) {
        if (k % parts !== part) continue; const S = [0]; for (let i = 1; i < line.length; i++) S.push(S[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const long = S.at(-1); let at = 0;
        const P = u => { u = Math.max(0, Math.min(long, u)); while (at > 0 && S[at] > u) at--; while (at < S.length - 2 && S[at + 1] < u) at++; const a = line[at], c = line[at + 1], l = S[at + 1] - S[at] || 1, t = (u - S[at]) / l, ux = (c[0] - a[0]) / l, uz = (c[1] - a[1]) / l; return [a[0] + (c[0] - a[0]) * t - uz * 2, a[1] + (c[1] - a[1]) * t + ux * 2, ux, uz]; };
        const limit = u => { let v = fast; for (const q of [4, 12, 24, 40]) { const a = P(u + q - 6), c = P(u + q + 6), d = Math.abs(Math.atan2(a[2] * c[3] - a[3] * c[2], a[2] * c[2] + a[3] * c[3])); if (d > 0.02) v = Math.min(v, Math.sqrt(6.5 * 12 / d) + q * 0.22); } return v; };
        let u = 4; const s = P(u); M.car(s[0], s[1], Math.atan2(s[2], s[3]), 10, w.deckHeightAt(s[0], s[1]) ?? w.heightAt(s[0], s[1])); hits = []; let y = b.position.y - 0.9, n = 0, top = 0, slow = 99, gap = 0, where = null, stuck = null, wide = 0, air = 0, far = 0, bump = 0;
        while (u < long - 8 && n++ < 9000) {
            const v = limit(u), k0 = Math.hypot(b.velocity.x, b.velocity.z); INPUT.forward = k0 < v; H.step();
            for (let k = 0; k < 6 && u < long - 8; k++) { const p = P(u), q = (b.position.x - p[0]) * p[2] + (b.position.z - p[1]) * p[3]; if (q <= 0) break; u += Math.max(0.05, q); }
            const p = P(u + 5), here = P(u), yaw = Math.atan2(p[0] - b.position.x, p[1] - b.position.z), k = Math.min(Math.hypot(b.velocity.x, b.velocity.z), v + 1);
            const f = b.quaternion.vmult(new V(0, 0, 1)), now = Math.atan2(f.x, f.z), d = Math.atan2(Math.sin(yaw - now), Math.cos(yaw - now)), turn = new b.quaternion.constructor(0, Math.sin(d / 2), 0, Math.cos(d / 2)); turn.mult(b.quaternion, b.quaternion); b.angularVelocity.y = 0; b.velocity.x = Math.sin(yaw) * k; b.velocity.z = Math.cos(yaw) * k;
            wide = Math.max(wide, Math.hypot(b.position.x - here[0], b.position.z - here[1])); if (n > 60) { top = Math.max(top, k); if (k < slow) { slow = k; stuck = [+b.position.x.toFixed(1), +b.position.z.toFixed(1)]; } const g = w.deckHeightAt(b.position.x, b.position.z, y + 0.6) ?? w.heightAt(b.position.x, b.position.z), e = H.tire() - g; if (Math.abs(e) > 0.12) air++; if (Math.abs(e) > gap) { gap = Math.abs(e); where = [+b.position.x.toFixed(1), +b.position.z.toFixed(1), +H.tire().toFixed(2), +g.toFixed(2)]; } bump = Math.max(bump, Math.abs(g - y) - k / 60 * 0.13); y = g; } else y = w.deckHeightAt(b.position.x, b.position.z, y + 0.6) ?? w.heightAt(b.position.x, b.position.z);
            far = n; if (n % 400 === 0) await C.wait(0);
        }
        out.push({id, metres: Math.round(long), done: u >= long - 8, kmh: Math.round(top * 3.6), slow: Math.round(slow * 3.6), stuck: slow < 4 ? stuck : 0, gap: +gap.toFixed(3), step: +bump.toFixed(3), where: gap > 0.2 ? where : 0, loose: +(air / far).toFixed(4), wide: +wide.toFixed(1), hits: hits.length, at: hits.slice(0, 2)});
    }
    M.stop(); b.removeEventListener('collide', hear); return {runs: out, joined};
}"""


def ride(a, profile):
    part, parts = map(int, a.part.split('/'))
    ctx, page, errors, _ = t.session(a, profile, a.query or FLAG, viewport=(320, 148))
    page.evaluate(t.MOVE)
    page.evaluate('C.enter()')
    r = page.evaluate(RIDE, [part, parts, a.view.split(',') if a.view else None])
    joined, r = r['joined'], r['runs']
    ctx.close()
    # On the ground: never more than 20 cm from it, and away from it by more than 12 cm in less than 1 of 50 steps.
    bad = [q for q in r if not q['done'] or q['slow'] < 14 or q['gap'] > 0.2 or q['step'] > 0.05 or q['loose'] > 0.02 or q['hits'] or q['wide'] > 3.2]
    return bool(r) and not bad and not errors, dict(part=a.part, bad=bad[:8], badCount=len(bad), runs=len(r), metres=sum(q['metres'] for q in r), worstGap=max(q['gap'] for q in r), worstStep=max(q['step'] for q in r), top=max(q['kmh'] for q in r), slowest=min(q['slow'] for q in r), cityStreets=joined, errors=errors[:3])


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


# ---- frame
FRAME = """async ([views, city]) => {
    const {world2: w, renderer, camera, PLAYER} = __VH, gl = renderer.getContext(), px = new Uint8Array(4), out = [], P = PLAYER.body.position; S.scan = false; for (let i = 0; i < 400 && !__VH.STATE.ferrariLOD; i++) await C.wait(20);
    const p95 = async v => { const e = C.eye(v), g = city ? w.west : w.forest; C.set(e); w.prime(e[0], e[2]); for (let i = 0; i < 4000 && !g.settled; i++) { C.set(e); w.update(e[0], e[2], 1 / 60); S.draw(); await C.wait(1); } const rounds = []; await C.wait(1500);      // the workers and the collector have finished
        // Three rounds of ten frames; the round the machine disturbed least counts, for both places alike.
        for (let k = 0; k < 3; k++) { const ms = []; await C.wait(5); for (let i = 0; i < 12; i++) { const a = performance.now(); w.update(e[0], e[2], 1 / 60); C.set(e); S.draw(); renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 1) ms.push(performance.now() - a); } ms.sort((a, b) => a - b); rounds.push([ms[5], ms[9]]); }
        return rounds.sort((a, b) => a[1] - b[1])[0]; };
    for (const [n, v, h] of views) { C.hour(h); const [m, q] = await p95(v); out.push([n, +m.toFixed(1), +q.toFixed(1)]); } S.scan = true; return out;
}"""


def frame(a, profile):
    west = json.loads((Path(__file__).parent / 'westcoast_views.json').read_text())
    street = [[n, v, 13] for n, v in west.items() if v.get('ref') or 'street' in n or 'sunset' in n][:7]
    rows = {}
    for name, query, views in (('west', '?world=2&west=1', street), ('forest', FLAG, [[n, v, 13] for n, v in list(VIEWS.items()) if n in ('golden highway', 'pine straight', 'highway curve', 'in the wood', 'lake shore', 'touge south', 'junction I12', 'summit road')])):
        help_, t.HELP = t.HELP, t.HELP.replace('forest', 'west') if name == 'west' else t.HELP
        t.HELP = t.HELP.replace('/js/world2/west/', '/js/world2/westcoast/')
        ctx, page, errors, _ = t.session(a, profile, query, viewport=(844, 390))
        t.HELP = help_
        rows[name] = page.evaluate(FRAME, [views, name == 'west'])
        ctx.close()
    worst = {k: max(v, key=lambda q: q[2]) for k, v in rows.items()}
    return worst['forest'][2] <= worst['west'][2], dict(worst=worst, median={k: median(q[1] for q in v) for k, v in rows.items()}, each=rows, views={k: len(v) for k, v in rows.items()})


def tidy(gate, resident):
    def run(a, profile):
        ok, row = gate(a, profile)
        if resident and 'heap' in row:
            ok = row['heap']['residentMiB'] <= 25 and row['heap']['afterMiB'] <= 0.25 and not row['errors']
        return ok, row
    return run


def every(a, profile):
    ctx, page, errors, cdp = t.session(a, profile, FIVE + '&forest=1', viewport=(844, 390))
    page.evaluate("async () => { for (let i = 0; i < 400 && !__VH.STATE.ferrariLOD; i++) await C.wait(20); }")
    pick = [n for i, n in enumerate(VIEWS) if n in ('golden highway', 'highway curve', 'junction I12', 'tokyo gate', 'shore west', 'river west', 'over the hills', 'east end')]
    r = page.evaluate(t.BUDGET, [[n, VIEWS[n]] for n in pick])
    total = round(min(heap(page, cdp)['total'] for _ in range(2)) / t.MIB, 1)
    ctx.close()
    rows = r['rows']
    return not errors, dict(limit=t.LIMIT.get(profile, t.LIMIT['other']), worst=[max(v['calls'] for v in rows), max(v['triangles'] for v in rows)], forest=[max(v['own'] for v in rows), max(v['ownTriangles'] for v in rows)], views=[[v['name'], v['calls'], v['triangles'], v['own'], v['ownTriangles']] for v in rows], heapMiB=total, overflow=r['overflow'], errors=errors[:3])


GATES = dict(off=off, ride=ride, walk=walk, stills=stills, budget=t.tk9, heap=tidy(t.tk9heap, True), show=t.tk9show, leak=t.tk9leak, frame=frame, all=every)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--only', default=','.join(GATES))
    p.add_argument('--part', default='0/1')
    p.add_argument('--cycles', type=int, default=3)
    p.add_argument('--view', default='')
    p.add_argument('--query', default='')
    p.add_argument('profiles', nargs='*')
    a = p.parse_args()
    a.baseline = False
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
