"""T-048: browser gates of the crowds (?people=1): how many, how soon, at what cost. The people themselves: people_check.py.

cd1  density: three places in the heart and three at the edge of every city, day and night, ten seconds after the player came:
     heart >= 90 % of the table, edge within 25 % of it (never stricter than one person), at most one more than the table (somebody just walked in); and along a
     line from heart to edge the wanted number changes by at most 5 % of the table (two people) for each 5 m.
cd2  arrival: the game's own teleportTo() between places of a loaded city, and into a city that has to load everything: seconds
     until 90 % of the wanted people are there, real time, from the jump or from when the city stands: <= 5 s.
cd3  costs at the busiest place of every city, all cities loaded, day and night, eight directions, the one with most triangles
     and the one with most draws: people alone (limits), script time; scene (without the player and the cars, as the city gates
     count it) and bare (the same without people) are told, not judged: some cities are over 90 draws or 550,000 triangles alone.
cd4  looks: the nearest two equal looks, the nearest two of the same person, how many are in company, seated, standing.
cd5  what is seen on a pavement: three places in the heart of every city, four headings each, day, counted in pixels, the middle of three
     pictures 4 s apart: [people, of them
     within 20 m, metres of pavement there of 54]. PHONE_MED: at least 25 and 8 wherever the view goes along a pavement or over a square.
maps the map of heart and edge of every city, into --out.      shots  one street in the heart of every city, day and night, into --out, with
     the people within 60 m and the time of a frame there. The view is the longest way one can walk from the place, so a checkout
     without T-048 (run this file from inside it) gives the same views; --sheet BEFORE,AFTER puts two such folders side by side.
Usage: python3 tools/world2/crowd_check.py [--only cd1,cd2] [--city cbd,old] [--out DIR] [PROFILE ...]    CHROMIUM=<path>
"""
import argparse
import base64
import http.server
import json
import os
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

import people_check as pc
import people_walk_check as walk

# inside 60 m: heart, edge; draws and triangles of the people; triangles of the scene
TABLE = dict(PHONE_LOW=(48, 14, 14, 100000, 260000), PHONE_MED=(130, 30, 24, 260000, 550000), TABLET_MED=(140, 32, 40, 170000, 550000), DESKTOP_HIGH=(220, 50, 70, 420000, 9e9))
MEMORY = dict(PHONE_LOW=30, PHONE_MED=42, TABLET_MED=52.4, DESKTOP_HIGH=104.4)      # MiB of pictures and skeletons: 8 more than before T-048
OPEN = 24      # of 54: metres of pavement or square on three rays of the view between 2 and 20 m
HEART = dict(cbd=[(-56, -48), (-230, -30), (100, 0)], old=[(-75, 625), (-92, 800), (-338, 1050)], bay=[(1052, 2046), (905, 2130), (790, 2160)],
             resort=[(-1428, 6), (-1480, -310), (-1423, 300)], tokyo=[(818, -1262), (990, -1370), (1290, -1100)], west=[(1172, 948), (998, 907), (1298, 727)])
EDGE = dict(cbd=[(-530, -180), (-380, -540), (310, -600)], old=[(-428, 1200), (202, 1200), (322, 1110)], bay=[(1330, 2220), (1360, 2160), (520, 2280)],
            resort=[(-1390, -550), (-1270, -100), (-1270, 290)], tokyo=[(570, -740), (840, -740), (1800, -920)], west=[(1538, 1387), (1658, 997), (698, 787)])

HELP = r"""() => {
    G.near = () => { const p = G.at(); return G.P.crowd ? G.P.crowd.people.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 60 && !(q.fade <= 0.5)).length : 0; };
    G.cars = on => { for (const v of __VH.WORLD.vehicles) for (const m of [v.chassisGroup, ...v.wheelMeshes]) m.visible = on; };
    G.spot = (x, z) => { let b = null, d = 1e9; const p = G.P.city.place; for (let r = 0; r < 40 && !b; r += 2) for (let a = 0; a < 6.28; a += 0.4) { const u = x + r * Math.sin(a), v = z + r * Math.cos(a), y = p.floorAt(u, v); if (y !== null && p.walkAt(u, v, y)) { b = [u, v]; break; } } return b || [x, z]; };
    G.jump = (x, z) => { __VH.teleportTo(x, z, 0); const p = G.at(); G.look([p.x, p.y + 2, p.z - 5, p.x, p.y, p.z + 3]); };
    G.run = async (seconds, dt = 1 / 30) => { for (let i = 0; i < seconds / dt; i++) { G.tick(dt, i % 60 === 0); if (i % 5 === 0) await G.wait(1); } };
}"""

DENSITY = r"""async ([x, z, hour]) => {
    G.hour(hour); const [u, v] = G.spot(x, z); G.jump(u, v + 30); await G.run(0.1); G.jump(u, v); await G.run(10); const C = G.P.crowd, p = G.P.city.place;
    return {at: [Math.round(u), Math.round(v)], heart: +p.heart(u, v).toFixed(3), dark: +C.dark(u, v).toFixed(3), wanted: G.P.stats.wanted, count: G.near(), beyond: C.people.length - G.near()};
}"""
LINE = r"""([a, b]) => { const C = G.P.crowd, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5), night = G.P.night; let was = null, most = 0; for (let i = 0; i <= n; i++) { const w = C.wanted(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (was !== null) most = Math.max(most, Math.abs(w - was)); was = w; } return most; }"""


def cities(a):
    return a.city.split(',') if a.city else walk.CITIES


def cd1(a, page):
    heart, edge = TABLE[a.profile][:2]
    rows, ok = {}, True
    for c in cities(a):
        page.evaluate('a => G.go(...a)', [c, *HEART[c][0]])
        got = rows[c] = dict(heart=[], edge=[])
        for kind, places, table in (('heart', HEART[c], heart), ('edge', EDGE[c], edge)):
            for x, z in places:
                for hour in (12.5, 23):
                    r = page.evaluate(DENSITY, [x, z, hour])
                    want = table * r['dark']
                    good = want * .9 - .5 <= r['count'] <= want + 1.5 and r['heart'] >= .98 if kind == 'heart' else abs(r['count'] - want) <= max(1, want * .25) and r['heart'] <= .06
                    got[kind].append([r['at'], r['count'], round(want, 1), r['beyond']] + ([] if good else ['BAD', r['heart']]))
                    ok = ok and good
        got['step'] = page.evaluate(LINE, [HEART[c][0], EDGE[c][0]])
        ok = ok and got['step'] <= max(2, heart * .05)
    return ok, rows


ARRIVE = r"""async ([id, x, z]) => {
    // Frames as the game has them: real time, as many as this machine makes, at most 60 a second.
    const c = G.W[id], [u, v] = G.P.city?.id === id ? G.spot(x, z) : [x, z]; G.jump(u, v); let t0 = c.settled && G.P.city?.id === id ? performance.now() : 0, last = performance.now(), n = 0; const start = last, y = G.at().y;
    while (performance.now() - start < 90000) {
        const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t; G.at().set(u, y, v); if (!c.settled && n % 8 === 0) S.draw(); G.tick(dt); n++; if (!t0 && c.settled) t0 = performance.now();
        if (t0 && G.P.city?.id === id && G.P.crowd && G.P.stats.wanted && G.near() >= 0.9 * G.P.crowd.wanted(u, v)) return {seconds: +((performance.now() - t0) / 1000).toFixed(2), count: G.near(), wanted: G.P.stats.wanted, looks: G.P.crowd.bodies.size};
        await G.wait(Math.max(1, 16 - (performance.now() - t)));
    }
    return {seconds: 99, stats: {...G.P.stats}, state: G.P.city?.state, settled: c.settled};
}"""


def cd2(a, page):
    rows, ok = {}, True
    for c in cities(a):
        got = [page.evaluate(ARRIVE, [c, *HEART[c][0]])]      # everything has to come first
        for x, z in (HEART[c][1], EDGE[c][0], HEART[c][2], HEART[c][0]):
            got.append(page.evaluate(ARRIVE, [c, x, z]))
        rows[c] = dict(first=got[0], jumps=[[g['seconds'], g.get('count'), g.get('wanted')] for g in got[1:]])
        ok = ok and all(g['seconds'] <= 5 for g in got)
    return ok, rows


COST = r"""async ([x, z, hour]) => {
    const i = __VH.renderer.info, count = v => { G.look(v); i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; }, K = G.P.kit;
    G.hour(hour); const [u, w] = G.spot(x, z); G.jump(u, w); await G.run(4); const y = G.floor(u, w), views = [], out = {draws: 0, triangles: 0, scene: 0, sceneTriangles: 0, bare: 0, bareTriangles: 0, whole: 0, inside: 0, drawn: 0, shared: 0, shadows: 0};
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, s = Math.sin(a), c = Math.cos(a), v = [u - s * 4, y + 2.6, w - c * 4, u + s * 8, y + 1, w + c * 8]; G.look(v); S.draw(); S.draw(); G.look(v); G.P.attach(__VH.renderer, __VH.camera); views.push([G.P.stats.triangles, G.P.stats.draws, v]); }
    const pick = new Set([views.reduce((a, b) => b[0] > a[0] ? b : a)[2], views.reduce((a, b) => b[1] > a[1] ? b : a)[2]]);
    for (const v of pick) {
        G.look(v); S.draw(); S.draw(); const whole = count(v); G.cars(false); __VH.PLAYER.group.visible = false; const on = count(v), s = {...G.P.stats}; K.group.visible = false; const off = count(v); K.group.visible = true; __VH.PLAYER.group.visible = true; G.cars(true);
        const m = (k, q) => { out[k] = Math.max(out[k], q); }; m('draws', on[0] - off[0]); m('triangles', on[1] - off[1]); m('scene', on[0]); m('sceneTriangles', on[1]); m('bare', off[0]); m('bareTriangles', off[1]); m('whole', whole[0]); m('inside', s.inside); m('drawn', s.drawn); m('shared', s.shared); m('shadows', s.shadows);
    }
    const t = [[], []]; for (let k = 0; k < 400; k++) { const p = G.at(), a = performance.now(); G.P.update(p.x, p.z, p.x, p.z, 1 / 60); const b = performance.now(); G.P.attach(__VH.renderer, __VH.camera); t[0].push(performance.now() - a); t[1].push(b - a); if (k % 40 === 0) await G.wait(1); } for (const q of t) q.sort((a, b) => a - b);
    return {...out, ms: +t[0][200].toFixed(2), ms95: +t[0][380].toFixed(2), msMax: +t[0][399].toFixed(1), MB: +G.P.textureMB.toFixed(1)};
}"""


def cd3(a, page):
    L, rows, ok = TABLE[a.profile], {}, True
    page.evaluate('async () => { for (const c of ["cbd", "old", "bay", "resort", "tokyo", "west"]) if (G.W[c]?.load) await G.W[c].load(); }')
    for c in walk.CITIES:      # every city has been there once
        page.evaluate('a => G.go(...a)', [c, *HEART[c][0]])
    for c in cities(a):
        page.evaluate('a => G.go(...a)', [c, *HEART[c][0]])
        got = [page.evaluate(COST, [*HEART[c][0], hour]) for hour in (12.5, 21.5)]
        w = rows[c] = {k: max(g[k] for g in got) for k in got[0]}
        # What the people themselves cost decides; the scene is told beside it, because some cities are over the limit without anybody.
        w['sceneFits'] = w['scene'] <= 90 and w['sceneTriangles'] <= L[4]
        w['good'] = w['draws'] <= L[2] and w['triangles'] <= L[3] and w['inside'] <= L[0] and w['ms'] <= 4 and w['MB'] <= MEMORY[a.profile]
        ok = ok and w['good']
    return ok, rows


LOOKS = r"""async () => {
    const C = G.P.crowd, R = {equal: 1e9, person: [], group: 0, seated: 0, standing: 0, ring: 0, n: 0, sizes: [0, 0, 0, 0]};
    for (let r = 0; r < 12; r++) { await G.run(5); const L = C.people.filter(p => p.dist < 60); let person = 1e9;
        for (let i = 0; i < C.people.length; i++) for (let j = 0; j < i; j++) { const p = C.people[i], q = C.people[j]; if (p.id !== q.id) continue; const d = Math.hypot(p.x - q.x, p.z - q.z); person = Math.min(person, d); if (p.v === q.v) R.equal = Math.min(R.equal, d); }
        R.person.push(person); for (const p of L) { R.n++; const team = p.lead || L.some(q => q.lead === p); if (team) R.group++; if (p.circle) R.ring++; else if (p.mode === 'sit') R.seated++; else if (p.mode === 'stand' && !team) R.standing++; } }
    R.person.sort((a, b) => a - b); R.person = +R.person[6].toFixed(1); for (const k of ['group', 'ring', 'seated', 'standing']) R[k] = +(R[k] / R.n).toFixed(2); R.equal = R.equal > 1e8 ? null : +R.equal.toFixed(1); delete R.sizes; return R;
}"""


def cd4(a, page):
    rows, ok = {}, True
    for c in cities(a):
        page.evaluate('a => G.go(...a)', [c, *HEART[c][0]])
        page.evaluate('() => G.hour(13)')
        r = rows[c] = page.evaluate(LOOKS)
        ok = ok and (r['equal'] is None or r['equal'] >= 25) and r['group'] + r['ring'] >= .2
    return ok, rows


# Every person a box of a colour of its own behind the real scene: who has at least six pixels in a picture of 960 x 540 is seen.
SEEN = r"""async ([x, z, hour]) => { const three = [];
    const T = __VH.THREE, R = __VH.renderer, cam = __VH.camera, K = G.P.kit, p = G.P.city.place, W = 960, H = 540; G.hour(hour); const [u, w] = G.spot(x, z); G.jump(u, w); await G.run(10); const y = p.floorAt(u, w), open = [], foot = [];
    for (let k = 0; k < 48; k++) { const a = k * Math.PI / 24; let n = 0, f = 0; for (const b of [-0.12, 0, 0.12]) for (let d = 2; d < 50; d++) { const q = u + d * Math.sin(a + b), v = w + d * Math.cos(a + b), h = p.floorAt(q, v); if (h === null || Math.abs(h - y) > 4 || G.P.city.nav.hidden(u, y + 1.6, w, q, h + 1.6, v)) break; const g = p.walkAt(q, v, h); n += g ? 1 : 0.4; if (g && d < 20) f++; } open.push(n); foot.push(f); }
    const best = open.indexOf(Math.max(...open)); for (let round = 0; round < 3; round++) { await G.run(4); const L = G.P.crowd.people, box = new T.InstancedMesh(new T.BoxGeometry(0.4, 1.6, 0.3), new T.MeshBasicMaterial({fog: false, toneMapped: false}), L.length), m = new T.Matrix4(), c = new T.Color(), rt = new T.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), views = []; box.frustumCulled = false;
    let scene = K.group; while (scene.parent) scene = scene.parent; L.forEach((q, i) => { box.setMatrixAt(i, m.makeTranslation(q.x, q.y - q.dy + 0.85, q.z)); box.setColorAt(i, c.setRGB(((i >> 4) + 1) / 24, ((i & 15) + 1) / 24, 1, T.LinearSRGBColorSpace)); });
    for (let k = 0; k < 4; k++) {
        const a = (best + k * 12) * Math.PI / 24, s = Math.sin(a), e = Math.cos(a), v = [u - s * 1.5, y + 2.3, w - e * 1.5, u + s * 14, y + 0.9, w + e * 14]; G.look(v); S.draw(); G.look(v); K.group.visible = __VH.PLAYER.group.visible = false; scene.add(box); box.updateMatrixWorld();
        R.setRenderTarget(rt); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, px); R.setRenderTarget(null); scene.remove(box); K.group.visible = __VH.PLAYER.group.visible = true;
        const n = {}; for (let i = 0; i < px.length; i += 4) if (px[i + 2] > 250) { const r = px[i] / 255 * 24 - 1, g = px[i + 1] / 255 * 24 - 1; if (Math.abs(r - Math.round(r)) < 0.06 && Math.abs(g - Math.round(g)) < 0.06) { const id = Math.round(r) * 16 + Math.round(g); n[id] = (n[id] || 0) + 1; } }
        let all = 0, near = 0; for (const i in n) if (n[i] >= 6 && L[i]) { all++; if (Math.hypot(L[i].x - u, L[i].z - w) < 20) near++; } views.push([all, near, foot[(best + k * 12) % 48]]);
    }
    box.geometry.dispose(); box.material.dispose(); box.dispose(); rt.dispose(); three.push(views); }
    const mid = (k, i) => three.map(v => v[k][i]).sort((a, b) => a - b)[1]; return three[0].map((v, k) => [mid(k, 0), mid(k, 1), v[2]]);
}"""


def cd5(a, page):
    rows, ok = {}, True
    for c in cities(a):
        page.evaluate('a => G.go(...a)', [c, *HEART[c][0]])
        rows[c] = [page.evaluate(SEEN, [x, z, 14]) for x, z in HEART[c]]
        # Four headings a place; one that looks at a wall, water or across a carriageway (less than OPEN) is told, not judged.
        ok = ok and all(v[2] < OPEN or v[0] >= 25 and v[1] >= 8 for p in rows[c] for v in p)
    return ok, rows


def cd6(a, page):
    # At the wheel the player's body stays where they got in: the people round the car must stay the same people.
    c = cities(a)[0]
    page.evaluate('a => G.go(...a)', [c, *HEART[c][0]])
    r = page.evaluate(r"""async ([x, z]) => {
        const S0 = __VH.STATE, P = G.P, was = S0.mode, C = P.city.crowd; S0.mode = 'CAR'; P.update(x + 40, z, x, z, 1 / 30);
        const removed = C.stats.removed, before = C.people.length;
        for (let i = 0; i < 90; i++) { P.update(x + 40, z, x, z, 1 / 30); if (i % 5 === 0) await G.wait(1); }
        S0.mode = was; return {before, after: C.people.length, removed: C.stats.removed - removed};
    }""", HEART[c][0])
    return r['removed'] <= r['before'] * 0.25 and r['after'] >= r['before'] * 0.8, r


MAP = r"""() => { const p = G.P.city.place, [x0, z0, x1, z1] = p.box, m = 2.5, w = Math.ceil((x1 - x0) / m), h = Math.ceil((z1 - z0) / m), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + (i + 0.5) * m, z = z0 + (j + 0.5) * m, o = (j * w + i) * 4, y = p.floorAt(x, z), k = y !== null && p.walkAt(x, z, y) ? 1 : 0.28, q = p.heart(x, z); d.data[o] = (60 + 195 * q) * k; d.data[o + 1] = (90 + 240 * q * (1 - q)) * k; d.data[o + 2] = (200 * (1 - q) + 30) * k; d.data[o + 3] = 255; }
    g.putImageData(d, 0, 0); return {box: [x0, z0, x1, z1], png: c.toDataURL('image/png')}; }"""


def maps(a, page):
    from io import BytesIO

    from PIL import Image, ImageDraw
    out = Path(a.out or 'crowd_shots')
    out.mkdir(parents=True, exist_ok=True)
    sheet, side = Image.new('RGB', (1500, 1040), (16, 18, 26)), 480
    for i, c in enumerate(walk.CITIES):
        page.evaluate('a => G.go(...a)', [c, *HEART[c][0]])
        r = page.evaluate(MAP)
        im = Image.open(BytesIO(base64.b64decode(r['png'].split(',')[1]))).convert('RGB')
        k = side / max(im.size)
        im = im.resize((round(im.width * k), round(im.height * k)))
        d, (x0, z0, x1, _) = ImageDraw.Draw(im), r['box']
        s = im.width / (x1 - x0)
        for places, colour in ((HEART[c], 'white'), (EDGE[c], 'yellow')):
            for x, z in places:
                u, v = (x - x0) * s, (z - z0) * s
                d.ellipse((u - 60 * s, v - 60 * s, u + 60 * s, v + 60 * s), outline=colour)
        X, Y = 10 + i % 3 * 500, 30 + i // 3 * 510
        sheet.paste(im, (X, Y))
        ImageDraw.Draw(sheet).text((X, Y - 16), f'{c}: orange = heart, blue = edge; rings = 60 m round the places of cd1', fill='white')
    sheet.save(out / 'maps.png', optimize=True)
    return True, dict(out=str(out / 'maps.png'))


VIEW = r"""async ([x, z, hour]) => {
    G.hour(hour); const [u, w] = G.spot(x, z), p = G.P.city.place, y = p.floorAt(u, w); G.jump(u, w + 30); await G.run(0.1); G.jump(u, w); __VH.PLAYER.group.visible = false; let best = -1, yaw = 0;
    for (let k = 0; k < 48; k++) { const a = k * Math.PI / 24; let n = 0; for (const b of [-0.12, 0, 0.12]) for (let d = 2; d < 50; d += 1) { const q = u + d * Math.sin(a + b), v = w + d * Math.cos(a + b), h = p.floorAt(q, v); if (h === null || Math.abs(h - y) > 4) break; n += p.walkAt(q, v, h) ? 1 : 0.4; } if (n > best) { best = n; yaw = a; } }
    const s = Math.sin(yaw), c = Math.cos(yaw), v = [u - s * 1.5, y + 2.3, w - c * 1.5, u + s * 14, y + 0.9, w + c * 14]; G.look(v); await G.run(14); G.look(v); for (let i = 0; i < 6; i++) { G.look(v); G.tick(1 / 60); G.look(v); S.draw(); await G.wait(30); }
    const gl = __VH.renderer.getContext(), px = new Uint8Array(4), t = [], q = []; for (let i = 0; i < 60; i++) { const a = performance.now(); G.tick(1 / 60); q.push(performance.now() - a); if (i % 3) continue; G.look(v); const b = performance.now(); S.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - b); }
    for (const l of [t, q]) l.sort((a, b) => a - b); G.look(v); S.draw(); const png = document.querySelector('#game-canvas').toDataURL('image/jpeg', 0.9); __VH.PLAYER.group.visible = true;
    return {png, view: v.map(n => +n.toFixed(1)), near: G.near(), script: +q[30].toFixed(2), picture: +t[10].toFixed(1)};
}"""


STREET = dict(cbd=1, old=1, bay=1)      # there the first place is a square, not a street


def shots(a, page):
    out, rows = Path(a.out or 'crowd_shots'), {}
    out.mkdir(parents=True, exist_ok=True)
    for c in cities(a):
        page.evaluate('a => G.go(...a)', [c, *HEART[c][0]])
        for name, hour in (('day', 14), ('night', 21.5)):
            r = page.evaluate(VIEW, [*HEART[c][STREET.get(c, 0)], hour])
            (out / f'{c}-{name}.jpg').write_bytes(base64.b64decode(r.pop('png').split(',')[1]))
            rows[f'{c}-{name}'] = r
            (out / f'{c}-{name}.json').write_text(json.dumps(r))
    return True, rows


def sheet(before, after, out):
    from PIL import Image, ImageDraw
    out.mkdir(parents=True, exist_ok=True)
    for name in ('day', 'night'):
        im = Image.new('RGB', (1300, 6 * 384), (16, 18, 26))
        d = ImageDraw.Draw(im)
        for i, c in enumerate(walk.CITIES):
            for k, (folder, word) in enumerate(((before, 'before'), (after, 'after'))):
                r = json.loads((folder / f'{c}-{name}.json').read_text())
                im.paste(Image.open(folder / f'{c}-{name}.jpg').resize((640, 360)), (k * 660, i * 384 + 20))
                d.text((k * 660 + 4, i * 384 + 5), f"{c} {name}, {word}: {r['near']} people within 60 m", fill='white')
        im.save(out / f'{name}.jpg', quality=82, optimize=True)


GATES = dict(cd1=cd1, cd2=cd2, cd3=cd3, cd4=cd4, cd5=cd5, cd6=cd6, maps=maps, shots=shots)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='cd1,cd2,cd3,cd4,cd5,cd6')
    ap.add_argument('--out')
    ap.add_argument('--city')
    ap.add_argument('--sheet')
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    if a.sheet:
        return sheet(*map(Path, a.sheet.split(',')), Path(a.out or 'crowd_shots'))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), pc.Cut)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url, ok = f'http://127.0.0.1:{server.server_port}/index.html', True
    with sync_playwright() as pw:
        exe = os.environ.get('CHROMIUM')
        a.browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'])
        for profile in a.profiles or ['PHONE_MED']:
            for name in a.only.split(','):
                a.profile = profile
                try:
                    ctx, page, errors, _ = walk.session(a, profile, viewport=(960, 540) if name == 'shots' else (480, 222))
                    page.evaluate(HELP)
                    good, row = GATES[name](a, page)
                    good = good and not errors
                    row['errors'] = errors[:3]
                    ctx.close()
                except Exception as e:      # noqa: BLE001 - a gate that breaks is a failed gate
                    good, row = False, dict(error=str(e)[:900])
                ok = ok and good
                print(('PASS ' if good else 'FAIL ') + name + ' ' + profile + ' ' + json.dumps(row, ensure_ascii=False), flush=True)
        a.browser.close()
    print('RESULT:', 'PASS' if ok else 'FAIL', flush=True)
    raise SystemExit(0 if ok else 1)


if __name__ == '__main__':
    main()
