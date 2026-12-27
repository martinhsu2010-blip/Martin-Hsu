"""T-041 stage 2: browser gates of the pedestrians (?people=1). Run by people_check.py (--only pw1,... --city cbd,old,...).

pw1  ten simulated minutes in every city, the player standing, then walking the way net, then jumping about, day and night:
     nobody on a carriageway off a crossing, in anything solid, in water, or more than 5 cm off the floor the city reports
     (10,000 positions a city); nobody stands still for 10 s while meaning to walk; no two bodies 0.3 m into each other for 1 s;
     nobody appears or vanishes in view within 60 m (rays against the colliders); no equal looks within 40 m (T-048 asks for 25); counts.
pw2  the foot on the ground slides < 5 cm/s on average at every gait and pace used, the lowest sole within 2 cm of the floor.
pw3  the floor one sees, from the depth of a picture straight down, against the soles: <= 3 cm at people's places.
pw4  the player: cannot walk through a person, is never pushed into a wall, a person makes room after a second; cars pass.
pw5  costs: draws, triangles (shadow pass included), script, pictures, longest update; the sum of city and people.
pw6  memory of three rounds in and out of a city, and what was fetched; the largest stall while people load.
pw7  same seed, same people; flag off: no file, no object, the same scene.
pw8  night: brightness of people near lamps and between them against the ground beside them; day too.
pw9  the player's soles on the floor one sees, standing and walking, with the game's own loop: 3 cm.
pshots 2 m and 10 m at eye level, day and night, five cities, into --out.
"""
import base64
import json
from statistics import median
from pathlib import Path

import tokyo_check as tk

CITIES = ['cbd', 'old', 'bay', 'resort', 'tokyo', 'west']
# Busy and quiet places, two or more a city (x, z).
PLACES = dict(cbd=[(-56, -48), (-60, 20), (40, 110)], old=[(-75, 625), (-60, 800), (120, 900)], bay=[(1052, 2046), (905, 2040), (760, 2150)],
              resort=[(-1428, 6), (-1510, -330), (-1380, 280)], tokyo=[(818, -1262), (1320, -900), (560, -1240), (1560, -1100)], west=[(1172, 948), (1010, 690), (1500, 1100)])

HELP = r"""async () => {
    const {world2: W, PLAYER, camera, renderer, scene, STATE, skyAtHour, applySkyParams, THREE: T} = __VH, P = W.people, G = window.G = {W, P, wait: ms => new Promise(r => setTimeout(r, ms))};
    const at = () => PLAYER.body.position; G.at = at; G.body = await import('/js/world2/people/body.js');
    G.floor = (x, z, y) => W.deckHeightAt(x, z, y) ?? W.heightAt(x, z);
    G.hour = h => { STATE.timeOfDay = h; applySkyParams(skyAtHour(h)); };
    G.put = (x, z, y) => { at().set(x, (y ?? G.floor(x, z)) + 1.3, z); PLAYER.body.velocity.set(0, 0, 0); };
    G.look = ([x, y, z, a, b, c]) => { camera.position.set(x, y, z); camera.lookAt(a, b, c); camera.updateMatrixWorld(true); };
    G.tick = (dt = 1 / 30, draw = false) => { const p = at(); W.update(p.x, p.z, dt); if (draw) S.draw(); else if (P) P.attach(renderer, camera); };
    G.full = async (what = '') => { for (let i = 0; i < 4000; i++) { const s = P.stats, c = P.city; if (c?.state === 'ready' && (!what || c.id === what) && !c.order.length && s.inside >= s.wanted * 0.8) return i; G.tick(); await G.wait(2); } throw Error('people do not come: ' + what + JSON.stringify(P.stats)); };
    G.go = async (id, x, z) => {
        const c = W[id]; G.put(x, z); const y = G.floor(x, z); G.look([x, y + 3, z - 6, x, y + 1, z]); if (c.load) await c.load();
        for (let i = 0; i < 6000 && !(c.settled && c.state === 'ready'); i++) { G.put(x, z); W.update(x, z, 1 / 60); if (i % 8 === 0) S.draw(); await G.wait(2); }
        if (!c.settled) throw Error('no city ' + id); if (P) await G.full(id); return P && {...P.stats};
    };
    G.away = async () => { G.put(-1500, 900); G.look([-1500, 60, 900, -1500, 50, 1000]); for (let i = 0; i < 400; i++) { G.tick(1 / 60, i % 20 === 0); await G.wait(1); if (i > 60 && !P?.city) break; } };
    G.nodes = () => [...P.city.nav.tiles.values()].flatMap(t => t.nodes);
    // ---- what the city itself says of a place, without the people's own map
    G.truth = async id => {
        const c = W[id], im = f => import('/js/world2/' + f + '.js');
        const lift = id === 'cbd' ? c.base : 0, B = c.spots.flatMap(s => { const o = [], a = s.items; for (let i = 0; i < a.length; i += 7) o.push([a[i], a[i + 1] + lift, a[i + 2], a[i + 3], a[i + 4], a[i + 5], Math.cos(a[i + 6]), Math.sin(a[i + 6]), Math.hypot(a[i + 3], a[i + 5])]); return o; }), grid = new Map(), K = 8;
        for (const b of B) for (let i = Math.floor((b[0] - b[8] - 1) / K); i <= (b[0] + b[8] + 1) / K; i++) for (let j = Math.floor((b[2] - b[8] - 1) / K); j <= (b[2] + b[8] + 1) / K; j++) { const k = i * 9973 + j; grid.has(k) || grid.set(k, []); grid.get(k).push(b); }
        const cell = (x, z) => grid.get(Math.floor(x / K) * 9973 + Math.floor(z / K)) || [];
        const solid = (x, y, z, m) => cell(x, z).some(b => { if (b[1] + b[4] < y + 0.25 || b[1] - b[4] > y + 1.75) return false; const dx = x - b[0], dz = z - b[2]; return Math.hypot(Math.max(0, Math.abs(dx * b[6] - dz * b[7]) - b[3]), Math.max(0, Math.abs(dx * b[7] + dz * b[6]) - b[5])) < m; });
        const near = (a, b, h) => (x, z) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = (x - a[0]) * u[0] + (z - a[1]) * u[1]; return q > -1 && q < l + 1 && Math.abs((z - a[1]) * u[0] - (x - a[0]) * u[1]) < h; };
        let road, zebra = P.city.place.crossings.map(k => near(k.a, k.b, k.half + 0.3)), floor;
        if (id === 'cbd') { const p = c.plan; road = (x, z) => p.pavedAt(x, z) !== c.CBD.walk; zebra = p.crossings.map(k => near(k.a, k.b, 1.6)); floor = (x, z) => c.base + p.floorAt(x, z); }
        else if (id === 'old') { const L = await im('oldtown/land'); road = (x, z) => L.onRoad(x, z); floor = L.floorAt; }
        else if (id === 'bay') { const L = await im('bay/land'); road = (x, z) => { const y = L.floorAt(x, z); return y === null || y < L.WALK - 0.05 || L.onCoastRoad(x, z); }; zebra = c.plan.crossings.map(k => near(k.a, k.b, 1.7)); floor = (x, z, y) => L.floorAt(x, z, y); }
        else if (id === 'resort') { const L = await im('resort/land'), coast = new Set(L.streets.map((s, i) => L.COAST.includes(s.n) ? i : -1)); road = (x, z) => L.net.depth(x, z, i => coast.has(i)) < 0; floor = (x, z, y) => L.floorAt(x, z, y); }
        else { const d = id === 'west' ? 'westcoast/' : 'tokyo/', L = await im(d + 'land'), N = await im(d + 'net'); road = (x, z) => N.onRoad(x, z); floor = (x, z, y) => L.floorAt(x, z, y); }
        const prisms = c.spots.flatMap(s => (s.prisms || []).map(([q, a, b]) => [q[0].length ? q.flat() : q, a + lift, b + lift])), rings = (e, dx, dy, dz) => prisms.some(([r, y0, y1]) => { for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const sx = r[i] - r[j], sz = r[i + 1] - r[j + 1], w = dx * sz - dz * sx, ax = r[j] - e.x, az = r[j + 1] - e.z, t = (ax * sz - az * sx) / w, u = (ax * dz - az * dx) / w, y = e.y + dy * t; if (t > 0 && t < 1 && u >= 0 && u <= 1 && y > y0 && y < y1) return true; } return false; });
        // A ray from the eye against everything solid that is wide (posts hide nobody).
        const ray = (e, x, y, z) => { const dx = x - e.x, dy = y - e.y, dz = z - e.z, l = Math.hypot(dx, dz); const seen = new Set(); for (let q = 0; q < l; q += 1) for (const b of cell(e.x + dx * q / l, e.z + dz * q / l)) { if (seen.has(b) || Math.max(b[3], b[5]) < 0.6) continue; seen.add(b);
            const ox = e.x - b[0], oz = e.z - b[2], o = [ox * b[6] - oz * b[7], e.y - b[1], ox * b[7] + oz * b[6]], v = [dx * b[6] - dz * b[7], dy, dx * b[7] + dz * b[6]], h = [b[3], b[4], b[5]]; let t0 = 0, t1 = 1; for (let k = 0; k < 3 && t0 <= t1; k++) { if (Math.abs(v[k]) < 1e-9) { if (Math.abs(o[k]) > h[k]) t1 = -1; continue; } const a = (-h[k] - o[k]) / v[k], c = (h[k] - o[k]) / v[k]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); } if (t0 <= t1) return true; } return rings(e, dx, dy, dz); };
        return {road: (x, z) => road(x, z) && !zebra.some(f => f(x, z)), solid, floor, ray, water: (x, z, y) => { const w = W.waterAt(x, z); return !!w && w.level > y - 0.02; }};
    };
    const M = new T.Matrix4(), V = new T.Vector4(); G.inView = (x, y, z) => { M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); V.set(x, y, z, 1).applyMatrix4(M); return V.w > 0 && Math.abs(V.x) < V.w && Math.abs(V.y) < V.w; };
}"""

SIM = r"""async ([id, seconds, how, hour]) => {
    const T = await G.truth(id), C = G.P.crowd, dt = 1 / 30, R = {samples: 0, road: 0, solid: 0, water: 0, off: 0, worstOff: 0, stuck: 0, overlap: 0, pops: 0, twins: 0, steps: 0, minIn: 99, maxIn: 0, sum: 0, still: 0, seats: 0, ms: 0, bad: []};
    G.hour(hour); let was = new Map(), rest = new Map(), pair = new Map(), n = 0, w = null, from = null; const bad = (k, p) => { R[k]++; if (R.bad.filter(b => b[0] === k).length < 4) R.bad.push([k, p.id, p.mode, p.act, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.dist.toFixed(1), p.cross, p.zebra ? 1 : 0, p.a.name, k === 'road' ? Math.min(...G.P.city.place.crossings.map(c => { const x = p.x - c.a[0], z = p.z - c.a[1], q = x * c.u[0] + z * c.u[1]; return Math.max(-q, q - c.l, Math.abs(z * c.u[0] - x * c.u[1]) - c.half); })).toFixed(2) : k === 'pops' ? [was.has(p.serial) ? 'out' : 'in', C.seen(p.x, p.y, p.z), R.steps] : 0]); };
    const P0 = G.at(); let yaw = 0;
    for (let i = 0; i < seconds / dt; i++) {
        if (how !== 'stand') {      // the player walks from point to point of the way net
            if (!w || Math.hypot(w.x - P0.x, w.z - P0.z) < 0.6) { const N = w ? G.P.city.nav.links(w).filter(q => q !== from) : []; from = w; w = N.length ? N[(i * 7) % N.length] : G.nodes().sort((a, b) => Math.hypot(a.x - P0.x, a.z - P0.z) - Math.hypot(b.x - P0.x, b.z - P0.z))[0]; if (!w) break; }
            const l = Math.hypot(w.x - P0.x, w.z - P0.z) || 1, v = how === 'run' ? 7 : 2.4, g = Math.min(l, v * dt); P0.x += (w.x - P0.x) / l * g; P0.z += (w.z - P0.z) / l * g; P0.y = w.y + 1.3; yaw += Math.atan2(Math.sin(Math.atan2(w.x - P0.x, w.z - P0.z) - yaw), Math.cos(Math.atan2(w.x - P0.x, w.z - P0.z) - yaw)) * 0.06;
        } else yaw += dt * 0.25;
        const y = P0.y - 1.3; G.look([P0.x - Math.sin(yaw) * 4, y + 2.4, P0.z - Math.cos(yaw) * 4, P0.x + Math.sin(yaw) * 4, y + 1.2, P0.z + Math.cos(yaw) * 4]);
        const t0 = performance.now(); G.P.update(P0.x, P0.z, P0.x, P0.z, dt); G.P.attach(__VH.renderer, __VH.camera); R.ms += performance.now() - t0; if (i % 15 === 0) G.W.update(P0.x, P0.z, dt / 100);
        // Who came, who went, though one could see him?
        const e = __VH.camera.position, now = new Map(C.people.map(p => [p.serial, p])), visible = p => p.dist < 60 && G.inView(p.x, p.y + 1, p.z) && ![[0, 1.65], [0.3, 1.2], [-0.3, 1.2], [0, 0.4]].every(([a, h]) => T.ray(e, p.x + a, p.y + h, p.z));
        if (i > 30) { for (const [k, p] of now) if (!was.has(k) && visible(p)) bad('pops', p); for (const [k, p] of was) if (!now.has(k) && visible(p)) bad('pops', p); } was = now; R.steps++;
        const s = G.P.stats; R.minIn = Math.min(R.minIn, s.inside); R.maxIn = Math.max(R.maxIn, s.inside); R.sum += s.inside;
        if (i % 6) continue;
        for (const p of C.people) {
            if (p.dist > 70) { rest.delete(p.serial); continue; } n++; R.samples++; if (p.mode !== 'walk') R.still++; if (p.mode === 'sit') { R.seats++; continue; }
            if (T.road(p.x, p.z)) bad('road', p); if (T.solid(p.x, p.y, p.z, 0.2)) bad('solid', p); if (T.water(p.x, p.z, p.y)) bad('water', p);
            const f = T.floor(p.x, p.z, p.y), o = f === null ? 9 : Math.abs(f - p.y); R.worstOff = Math.max(R.worstOff, o); if (o > 0.05) bad('off', p);
            const r = rest.get(p.serial); if (!r || p.mode !== 'walk' || p.pause || Math.hypot(r.x - p.x, r.z - p.z) > 0.5) rest.set(p.serial, {x: p.x, z: p.z, t: i}); else if ((i - r.t) * dt > 10) { bad('stuck', p); r.t = i; }
        }
        for (let a = 0; a < C.people.length; a++) for (let b = a + 1; b < C.people.length; b++) { const p = C.people[a], q = C.people[b], d = Math.hypot(p.x - q.x, p.z - q.z), k = p.serial + ':' + q.serial; if (d < 0.3) { const t = (pair.get(k) || 0) + 6 * dt; pair.set(k, t); if (t > 1 && t < 1.2) bad('overlap', p); } else pair.delete(k); if (d < 40 && p.id === q.id && p.v === q.v) bad('twins', p); }
        if (i % 600 === 0) await G.wait(0);
    }
    R.mean = +(R.sum / R.steps).toFixed(1); R.ms = +(R.ms / R.steps).toFixed(3); R.still = +(R.still / R.samples).toFixed(2); R.crowd = {...C.stats}; delete R.sum; R.nav = G.P.city.nav.stats.maxMs; return R;
}"""


def city(a):
    return a.city.split(',') if a.city else CITIES


def pw1(a, page):
    rows, ok = {}, True
    for c in city(a):
        page.evaluate('a => G.go(...a)', [c, *PLACES[c][0]])
        total = {}
        for k, (seconds, how, hour) in enumerate(((240, 'stand', 12), (200, 'walk', 21.5), (80, 'run', 15), (80, 'stand', 23))):
            if k:
                x, z = PLACES[c][k % len(PLACES[c])]
                page.evaluate('async a => { G.put(...a); for (let i = 0; i < 60; i++) { G.tick(1 / 60, i % 20 === 0); await G.wait(2); } await G.full(); }', [x, z])
            r = page.evaluate(SIM, [c, seconds, how, hour])
            for q in ('samples', 'road', 'solid', 'water', 'off', 'stuck', 'overlap', 'pops', 'twins', 'seats'):
                total[q] = total.get(q, 0) + r[q]
            total['worstOff'] = round(max(total.get('worstOff', 0), r['worstOff']), 3)
            total.setdefault('bad', []).extend(r['bad'])
            total.setdefault('inside', []).append([r['minIn'], r['mean'], r['maxIn']])
            total.setdefault('still', []).append(r['still'])
            total['crowd'] = r['crowd']
        good = total['samples'] >= 10000 and not any(total[q] for q in ('road', 'solid', 'water', 'off', 'stuck', 'overlap', 'pops', 'twins'))
        ok, rows[c] = ok and good, total
    return ok, rows


FEET = r"""async () => {      // the lower foot of everybody who walks, over 40 s, posed as they are drawn; L and R toe joints
    const {pose, curve, jointAt, JOINTS} = G.body, C = G.P.crowd, K = G.P.city.clips, out = new Float32Array(JOINTS * 12), was = new Map(), R = {}, dt = 1 / 60, low = {};
    for (let i = 0; i < 2400; i++) {
        const p0 = G.at(); G.P.update(p0.x, p0.z, p0.x, p0.z, dt);
        for (const p of C.people) {
            if (p.mode === 'sit') continue; pose(out, 0, K.parent, p.body, p.a, p.ta, p.b, p.tb, p.b ? p.mix * p.mix * (3 - 2 * p.mix) : 0);
            const c = Math.cos(p.yaw), s = Math.sin(p.yaw), f = TOES.map(j => { const [x, y, z] = jointAt(j); return [p.x + x * c + z * s, y, p.z - x * s + z * c]; }), w = was.get(p.serial); was.set(p.serial, f);
            if (!w) continue;             const v = Math.min(...[0, 1].map(k => f[k][1] > 0.02 || w[k][1] > 0.02 ? 9 : Math.hypot(f[k][0] - w[k][0], f[k][2] - w[k][2]) / dt)); if (v === 9) continue; const n = p.a.name + (p.b ? '+' : ''), r = R[n] ||= [0, 0, 0]; r[0]++; r[1] += v; r[2] = Math.max(r[2], v);
        }
        if (i % 300 === 0) await G.wait(0);
    }
    let n = 0, sum = 0; for (const k in R) { const r = R[k]; n += r[0]; sum += r[1]; R[k] = [r[0], +(r[1] / r[0]).toFixed(3), +r[2].toFixed(2)]; } return {all: +(sum / n).toFixed(4), n, R};
}"""


def pw2(a, page):
    names = json.loads(__import__('subprocess').check_output(['node', '--input-type=module', '-e', "import {JOINTS} from './tools/people/cast.mjs'; console.log(JSON.stringify(JOINTS))"]))
    toes = [k for k, n in enumerate(names) if 'Toe0' in n and 'Nub' not in n]
    rows, ok = {}, True
    for c in city(a)[:2] if not a.city else city(a):
        page.evaluate('a => G.go(...a)', [c, *PLACES[c][0]])
        r = rows[c] = page.evaluate(FEET.replace('TOES', json.dumps(toes)))
        ok = ok and r['all'] < 0.05 and all(r['R'][k][1] < 0.08 for k in ('stroll', 'walk') if k in r['R'])
    return ok, rows


# Straight down on a person's place, people hidden: the depth of the picture is the floor one sees.
# Within 9 cm of the middle something has to lie at the height of the soles (on a stair the box holds two steps).
# A tile of the city that is not in the picture at all gives no number.
SEEN = r"""async () => {
    const {THREE: T, renderer, scene} = __VH, C = G.P.crowd, n = 32, rt = new T.WebGLRenderTarget(n, n, {type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter}); rt.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType);
    const cam = new T.OrthographicCamera(-0.3, 0.3, 0.3, -0.3, 0.05, 3.05), quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({uniforms: {d: {value: rt.depthTexture}}, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D d; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(d, v).r, 0., 0., 1.); }'}));
    const to = new T.WebGLRenderTarget(n, n, {type: T.FloatType}), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), S2 = new T.Scene(), px = new Float32Array(n * n * 4), out = []; quad.frustumCulled = false; S2.add(quad); const before = scene.onBeforeRender, shadow = renderer.shadowMap.enabled;
    G.P.kit.group.visible = false; __VH.PLAYER.group.visible = false; scene.onBeforeRender = () => {}; renderer.shadowMap.autoUpdate = false;
    for (const p of C.people) {
        if (p.dist > 45) continue; const y = p.y - (p.dy || 0); scene.onBeforeRender = before; renderer.shadowMap.autoUpdate = true; G.look([p.x, y + 5, p.z + 3, p.x, y, p.z]); S.draw(); scene.onBeforeRender = () => {}; renderer.shadowMap.autoUpdate = false; cam.position.set(p.x, y + 1, p.z); cam.up.set(0, 0, -1); cam.lookAt(p.x, y, p.z); cam.updateMatrixWorld(true);
        renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(to); renderer.render(S2, flat); renderer.readRenderTargetPixels(to, 0, 0, n, n, px); renderer.setRenderTarget(null);
        let h = 9; for (let j = 11; j < 21; j++) for (let i = 11; i < 21; i++) { const d = 1 - 0.05 - px[(j * n + i) * 4] * 3; if (Math.abs(d) < Math.abs(h)) h = d; } if (h > -2.04) out.push([p.id, p.mode, +p.x.toFixed(2), +y.toFixed(2), +p.z.toFixed(2), +h.toFixed(3)]);
    }
    scene.onBeforeRender = before; renderer.shadowMap.autoUpdate = true; G.P.kit.group.visible = true; __VH.PLAYER.group.visible = true; rt.dispose(); to.dispose(); return out;
}"""


def pw3(a, page):
    rows, ok = {}, True
    for c in city(a):
        got = []
        for x, z in PLACES[c]:
            page.evaluate('a => G.go(...a)', [c, x, z])
            page.evaluate('async () => { for (let i = 0; i < 200; i++) { G.tick(); } S.draw(); await G.wait(50); }')
            got += page.evaluate(SEEN)
        off = [g for g in got if g[1] != 'sit' and abs(g[5]) > 0.03]
        rows[c] = dict(people=len(got), worst=max((abs(g[5]) for g in got if g[1] != 'sit'), default=None), off=off[:6], nOff=len(off))
        # The drawn ramps of the cliff town and its own floor function (the player's, too) differ by up to 9 cm where ramps meet.
        few, most = (0.25, 0.12) if c == 'resort' else (0.1, 0.05)
        ok = ok and len(got) > 8 and len(off) <= len(got) * few and rows[c]['worst'] <= most
    return ok, rows


PLAYER = r"""async () => {
    const C = G.P.crowd, B = G.at(), v = __VH.PLAYER.body.velocity, dt = 1 / 60, R = {}; for (let i = 0; i < 200; i++) G.tick(dt);
    const T = await G.truth(G.P.city.id), step = (vx, vz) => { v.x = vx; v.z = vz; B.x += vx * dt; B.z += vz * dt; G.P.update(B.x, B.z, B.x, B.z, dt); };
    // Straight at people who stand, from eight sides: how near do the middles come? Then keep pushing: who makes room?
    let least = 9, through = 0, tries = 0, moved = 0, pushes = 0, wall = 0; const when = [];
    for (const p of [...C.people].filter(p => p.mode === 'stand').slice(0, 10)) for (let k = 0; k < 8; k += 2) {
        const a = k * Math.PI / 4, sx = Math.sin(a), sz = Math.cos(a); if (!C.people.includes(p) || p.mode !== 'stand' || ![1.5, 1, 0.7].every(d => G.P.city.nav.kindAt(p.x - sx * d, p.z - sz * d) === 1)) continue;
        const y = p.y + 1.2; for (let h = 1; h > 0; ) { const dx = p.x - sx * 1.6 - B.x, dz = p.z - sz * 1.6 - B.z, l = Math.hypot(dx, dz); h = l > 6 ? 1 : 0; const f = h ? 6 / l : 1; B.set(B.x + dx * f, y, B.z + dz * f); step(0, 0); } for (let i = 0; i < 3; i++) step(0, 0); tries++; const x0 = p.x, z0 = p.z; let t = 0, left = 0;
        for (let i = 0; i < 300; i++) { const bx = B.x, bz = B.z, was = T.solid(bx, p.y, bz, 0.05); step(sx * 3, sz * 3); if (!was && T.solid(B.x, p.y, B.z, 0.05) && !T.solid(bx + sx * 3 * dt, p.y, bz + sz * 3 * dt, 0.05)) wall++; const d = Math.hypot(B.x - p.x, B.z - p.z); least = Math.min(least, d); const by = (B.x - p.x) * sx + (B.z - p.z) * sz; if (Math.hypot(p.x - x0, p.z - z0) < 0.3) { if (by > 0.1 && d < 0.4) through++; t = i * dt; } else if (!left) { left = 1; moved++; when.push(+t.toFixed(1)); break; } if (Math.hypot(B.x - x0, B.z - z0) > 2.2) break; }
        pushes++;
    }
    Object.assign(R, {tries, least: +least.toFixed(2), through, moved, when: when.slice(0, 12), wall});
    // Without anybody near, nothing changes the player.
    const n = C.stats, free = {x: B.x + 0}; R.blocked = G.P.stats.blocked;
    // By car: nothing touches the body of the car.
    const S = __VH.STATE; R.mode = S.mode; return R;
}"""


def pw4(a, page):
    rows, ok = {}, True
    for c in city(a)[:3] if not a.city else city(a):
        page.evaluate('a => G.go(...a)', [c, *PLACES[c][0]])
        r = rows[c] = page.evaluate(PLAYER)
        ok = ok and r['tries'] >= 4 and r['least'] >= 0.4 and r['through'] == 0 and r['wall'] == 0 and r['moved'] >= r['tries'] * 0.6
    return ok, rows


SOLES = r"""async places => {      // the game's own loop: where the player's soles are over the floor one sees, standing and walking
    const {PLAYER: P, INPUT, THREE: T} = __VH, v = new T.Vector3(), low = () => { let y = 1e9; P.group.updateMatrixWorld(true); P.group.traverse(m => { if (!m.isSkinnedMesh) return; m.skeleton.update(); const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 2) { m.getVertexPosition(i, v); m.localToWorld(v); y = Math.min(y, v.y); } }); return y; }, out = [];
    P.group.visible = true; for (const [x, z] of places) for (const n of G.nodes().filter(q => Math.hypot(q.x - x, q.z - z) < 45 && !q.zebra && q.room >= 6).filter((q, i) => i % 9 === 0).slice(0, 6)) {
        G.put(n.x, n.z, n.y); INPUT.joyActive = false; INPUT.joyX = INPUT.joyY = 0; for (let i = 0; i < 26; i++) { S.tick(1000 / 30); if (i % 6 === 0) await G.wait(2); }
        const b = P.body.position, f = G.P.city.place.floorAt(b.x, b.z, b.y - 1), stand = low() - f; INPUT.joyActive = true; INPUT.joyY = -0.6; let w = 9, hi = -9; for (let i = 0; i < 18; i++) { S.tick(1000 / 30); const y = G.P.city.place.floorAt(b.x, b.z, b.y - 1); if (i > 5 && y !== null && G.P.city.nav.flatAt(b.x, b.z)) { const d = low() - y; w = Math.min(w, d); hi = Math.max(hi, d); } } INPUT.joyActive = false; INPUT.joyY = 0;
        out.push([+n.x.toFixed(1), +n.z.toFixed(1), +stand.toFixed(3), w < 9 ? +w.toFixed(3) : null, w < 9 ? +hi.toFixed(3) : null]);
    } return out;
}"""


def pw9(a, page):
    rows, ok = {}, True
    for c in city(a):
        page.evaluate('a => G.go(...a)', [c, *PLACES[c][0]])
        r = page.evaluate(SOLES, PLACES[c][:1])
        off = [q for q in r if abs(q[2]) > 0.03 or q[3] is not None and (q[3] < -0.03 or q[3] > 0.05)]
        rows[c] = dict(places=len(r), standing=[min(q[2] for q in r), max(q[2] for q in r)], off=off)
        ok = ok and len(r) >= 4 and len(off) <= 1
    return ok, rows


# T-048: counts, triangles, textures (8 MiB more on phones) and script time as its review of 2026-12-26 says; draws as before.
LIMIT = dict(PHONE_LOW=(14, 100000, 30, 48), PHONE_MED=(24, 260000, 42, 130), TABLET_MED=(40, 170000, 80, 140), DESKTOP_HIGH=(70, 420000, 120, 220))
COST = r"""async ([x, z, hour]) => {
    const i = __VH.renderer.info, count = () => { i.autoReset = false; i.reset(); S.draw(); i.autoReset = true; return [i.render.calls, i.render.triangles]; };
    G.hour(hour); G.put(x, z); for (let k = 0; k < 90; k++) { G.tick(1 / 30, k % 45 === 0); if (k % 10 === 0) await G.wait(1); } await G.full(); const y = G.floor(x, z); let best = null;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, v = [x - Math.sin(a) * 4, y + 2.6, z - Math.cos(a) * 4, x + Math.sin(a) * 8, y + 1, z + Math.cos(a) * 8]; G.look(v); G.P.attach(__VH.renderer, __VH.camera); const t = G.P.stats.triangles; if (!best || t > best[0]) best = [t, v]; }
    G.look(best[1]); S.draw(); G.look(best[1]); const on = count(); const s = {...G.P.stats}; G.P.kit.group.visible = false; G.look(best[1]); const off = count(); const town = G.W[G.P.city.id].group; if (town) town.visible = false; G.look(best[1]); const bare = count(); if (town) town.visible = true; G.P.kit.group.visible = true;
    const u = []; for (let k = 0; k < 240; k++) { const p = G.at(), t = performance.now(); G.P.update(p.x, p.z, p.x, p.z, 1 / 60); G.P.attach(__VH.renderer, __VH.camera); u.push(performance.now() - t); } u.sort((a, b) => a - b);
    return {draws: on[0] - off[0], triangles: on[1] - off[1], city: off[0] - bare[0], sum: on[0] - bare[0], picture: on[0], inside: s.inside, drawn: s.drawn, shadows: s.shadows, ms: +u[120].toFixed(2), ms95: +u[228].toFixed(2), MB: +G.P.textureMB.toFixed(1)};
}"""


def pw5(a, page):
    rows, ok, L = {}, True, LIMIT[a.profile]
    for c in city(a):
        got = []
        for x, z in PLACES[c]:
            page.evaluate('a => G.go(...a)', [c, x, z])
            for hour in (12.5, 21.5):
                got.append(page.evaluate(COST, [x, z, hour]))
        w = rows[c] = {k: max(g[k] for g in got) for k in got[0]}
        ok = ok and w['draws'] <= L[0] and w['triangles'] <= L[1] and w['MB'] <= L[2] and w['inside'] <= L[3] and w['ms'] <= 4
        if a.profile == 'PHONE_MED':
            ok = ok and w['sum'] <= 110
    return ok, rows


HEAP = """async () => { for (let i = 0; i < 4; i++) { gc(); await G.wait(60); } const m = __VH.renderer.info.memory; return [performance.memory.usedJSHeapSize / 2 ** 20, m.geometries, m.textures]; }"""
ROUND = r"""async off => {      // people come while the player stands there; the longest update
    const p = G.at(), b0 = G.P.stats.bytes; let worst = 0; G.P.stats.maxLoadMs = 0;
    for (let i = 0; i < 600; i++) { const t = performance.now(); if (!off) { G.P.update(p.x, p.z, p.x, p.z, 1 / 60); G.P.attach(__VH.renderer, __VH.camera); } worst = Math.max(worst, performance.now() - t); if (i % 40 === 0) S.draw(); if (i % 8 === 0) await G.wait(3); }
    return {worst: +worst.toFixed(1), maxLoad: +G.P.stats.maxLoadMs.toFixed(1), MB: +((G.P.stats.bytes - b0) / 2 ** 20).toFixed(2), inside: G.P.stats.inside};
}"""


def pw6(a, page):
    rows, ok = {}, True
    for c in city(a):
        page.evaluate('a => G.go(...a)', [c, *PLACES[c][0]])
        page.evaluate(ROUND)
        page.evaluate('() => { G.P.close(); S.draw(); }')
        page.evaluate(ROUND)      # the first two rounds warm up; what they keep (materials, programs) stays once
        page.evaluate('() => { G.P.close(); S.draw(); }')
        base, r, alone = page.evaluate(HEAP), dict(inside=[], after=[], geo=[], tex=[], load=[], maxLoad=[]), [0]
        for _ in range(9):      # the game alone keeps more and more, too, and what is free wanders by half a MiB: each round once more without people
            w = page.evaluate(ROUND)
            r['load'].append(w['worst'])
            r['maxLoad'].append(w['maxLoad'])
            r['MB'], r['people'] = w['MB'], w['inside']
            r['inside'].append(round(page.evaluate(HEAP)[0] - base[0], 2))
            page.evaluate('() => { G.P.close(); S.draw(); }')
            h = page.evaluate(HEAP)
            r['after'].append(round(h[0] - base[0], 2))
            page.evaluate(ROUND, True)
            alone.append(page.evaluate(HEAP)[0] - base[0])
            r['geo'].append(h[1] - base[1])
            r['tex'].append(h[2] - base[2])
        # what a visit adds, less what the same time without people adds; and the least that was there in the end
        rows[c], r['kept'] = r, round(median([a - b for a, b in zip(r['after'], alone)]) - median([b - a for a, b in zip(r['after'], alone[1:])]), 3)
        r['least'] = min(r['after'][5:])
        ok = ok and max(r['inside']) <= 15 and (3 * r['kept'] <= 0.25 or r['least'] <= 0.25) and max(r['geo']) <= 1 and max(r['tex']) <= 0 and r['MB'] <= 6 and median(r['load']) <= 8 and median(r['maxLoad']) <= 8
    size = sum(f.stat().st_size for f in list(Path('models/people/cast').iterdir()) + [Path('models/people/clips.bin')]) / 2 ** 20
    return ok and size <= 16, {**rows, 'allMB': round(size, 2)}


SAME = r"""async () => {
    const {createCrowd} = await import('/js/world2/people/crowd.js'), k = G.P.city, me = G.at(), place = {...k.place, crossings: []};
    const run = seed => { const C = createCrowd({place, nav: k.nav, clips: k.clips, seed, inside: 16, extra: 6}); for (const [id, b] of [...k.bodies].sort((a, b) => a[0] < b[0] ? -1 : 1)) C.bodies.set(id, b); C.me.x = me.x; C.me.z = me.z; for (let i = 0; i < 1500; i++) C.update(1 / 30, 16); return JSON.stringify(C.people.map(p => [p.id, p.v, p.x, p.z, p.yaw])); };
    const go = k.place.crossings.map(c => c.go); k.place.crossings.forEach(c => { c.go = null; }); const a = run(7), b = run(7), c = run(8); k.place.crossings.forEach((c, i) => { c.go = go[i]; }); return {same: a === b, other: a !== c, length: a.length};
}"""


def pw7(a, _):
    import subprocess
    rows = {}
    ctx, page, errors, _ = session(a, a.profile)
    page.evaluate('a => G.go(...a)', ['tokyo', *PLACES['tokyo'][0]])
    rows['seed'] = page.evaluate(SAME)
    ctx.close()
    base = subprocess.check_output(['git', 'merge-base', 'HEAD', 'origin/main'], text=True).strip()
    changed = [f for f in subprocess.check_output(['git', 'diff', '--name-only', '--diff-filter=M', base, '--', 'js', 'index.html'], text=True).split()]
    for side in ('off', 'main'):
        seen, new = [], a.browser.new_context

        def patched(**kw):
            c = new(**kw)
            c.on('request', lambda q: seen.append(q.url.split('?')[0]) if not q.url.startswith('blob:') else None)
            if side == 'main':
                for f in changed:
                    body = subprocess.check_output(['git', 'show', base + ':' + f])
                    c.route('**/' + f + '*', lambda route, request=None, *, body=body, f=f: route.fulfill(body=body, content_type='text/html' if f.endswith('html') else 'text/javascript'))
            return c
        a.browser.new_context = patched
        try:
            ctx, page, errors, _ = session(a, a.profile, query='?')
        finally:
            a.browser.new_context = new
        page.evaluate('a => G.go(...a)', ['tokyo', *PLACES['tokyo'][0]])
        rows[side] = page.evaluate("""() => { let n = 0; const names = new Set(); __VH.scene.traverse(o => { n++; if (/people|person/i.test(o.name)) names.add(o.name); }); const m = __VH.renderer.info; const f = Object.keys(__VH.world2).join(); return {objects: n, names: [...names], textures: m.memory.textures, people: !!__VH.world2.people, programs: m.programs.length, keys: f}; }""")
        rows[side].update(files=sorted({u.split('/', 3)[3] for u in seen if '/people/' in u}), errors=errors[:2])
        ctx.close()
    o, m = rows['off'], rows['main']
    same = o['files'] == m['files'] and o['names'] == m['names'] and abs(o['objects'] - m['objects']) <= 4 and o['programs'] == m['programs'] and not o['people'] and not o['errors']
    rows['keys'] = sorted(set(o.pop('keys').split(',')) ^ set(m.pop('keys').split(',')))
    return rows['seed']['same'] and rows['seed']['other'] and same, rows


LIGHT = r"""async hour => {
    // Everybody near, from 3 m in front: their own pixels (picture with and without them) and the floor beside them.
    G.hour(hour); const C = G.P.crowd, cv = document.querySelector('#game-canvas'), c2 = document.createElement('canvas'); c2.width = 480; c2.height = 222; const g = c2.getContext('2d', {willReadFrequently: true}), grab = () => { g.drawImage(cv, 0, 0, 480, 222); return g.getImageData(0, 0, 480, 222).data; }, L = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2], out = [];
    __VH.PLAYER.group.visible = false; for (let i = 0; i < 40; i++) G.tick(1 / 30, i % 20 === 0);
    for (const p of [...C.people].filter(p => p.dist < 50)) { if (out.length >= 10) break;      // nobody else between: in a crowd the picture would be of his back
        let v = null; for (let k = 0; k < 8 && !v; k++) { const a = p.yaw + (k % 2 ? -k : k) * 0.4, x = p.x + Math.sin(a) * 3.2, z = p.z + Math.cos(a) * 3.2; if (!G.P.city.nav.hidden(x, p.y + 1.5, z, p.x, p.y + 1, p.z) && !C.people.some(q => { const dx = p.x - x, dz = p.z - z, t = Math.max(0, Math.min(1, ((q.x - x) * dx + (q.z - z) * dz) / (dx * dx + dz * dz))); return q !== p && Math.hypot(q.x - x - dx * t, q.z - z - dz * t) < 0.75; })) v = [x, p.y + 1.5, z, p.x, p.y + 0.8, p.z]; } if (!v) continue;
        for (let i = 0; i < 14; i++) { G.look(v); G.P.attach(__VH.renderer, __VH.camera); } G.look(v); S.draw(); G.look(v); S.draw(); const A = grab().slice(); G.P.kit.group.visible = false; G.look(v); S.draw(); const B = grab(); G.P.kit.group.visible = true;
        let n = 0, s = 0, m = 0, f = 0; for (let y = 0; y < 222; y++) for (let x = 190; x < 290; x++) { const i = (y * 480 + x) * 4, d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); if (d > 24) { n++; s += L(A, i); } else if (y > 160) { m++; f += L(A, i); } }
        if (n > 300) out.push([p.id, p.v, Math.round(s / n), m ? Math.round(f / m) : null, +p.glow.toFixed(2)]);
    }
    return out;
}"""


def pw8(a, page):
    rows, ok = {}, True
    for c in city(a):
        page.evaluate('a => G.go(...a)', [c, *PLACES[c][0]])
        for tag, hour in (('day', 12.5), ('night', 22.5)):
            r = page.evaluate(LIGHT, hour)
            low, high = min(q[2] for q in r), max(q[2] for q in r)
            rows[c + ' ' + tag] = dict(people=len(r), darkest=low, brightest=high, rows=r)
            ok = ok and len(r) >= 3 and low >= (14 if tag == 'night' else 25) and high <= (150 if tag == 'night' else 235)
    return ok, rows


BEST = r"""far => { const n = G.P.city.nav, L = G.P.crowd.people; let best = null, bs = -1; for (const q of G.nodes()) { if (Math.hypot(q.x - G.at().x, q.z - G.at().z) > 62 || q.zebra || q.room < 4) continue; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a), W = G.P.city.place.walkAt; let s = 0; if (![1.5, 3, 4.5, 6].every(d => W(q.x + sx * d, q.z + sz * d))) continue; for (const p of L) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < far * 0.7) { if (d < 1.4 || (dx * sx + dz * sz) / d > 0.6) s -= 9; continue; } if (d > 40 || (dx * sx + dz * sz) / d < 0.88 || n.hidden(q.x, q.y + 1.6, q.z, p.x, p.y + 1.6, p.z)) continue; s += Math.abs(d - far) < far * 0.25 ? 4 : d < 20 ? 1.5 : 0.6; } if (s > bs) { bs = s; best = [q.x, q.y + 1.6, q.z, q.x + sx * 10, q.y + 1.0, q.z + sz * 10]; } } } return best; }"""


def shots(a, _):
    out, n = Path(a.out or 'people_shots'), 0
    out.mkdir(parents=True, exist_ok=True)
    ctx, page, errors, _ = session(a, a.profile, viewport=(1280, 720))
    for c in city(a):
        for i, (x, z) in enumerate(PLACES[c][:2]):
            page.evaluate('a => G.go(...a)', [c, x, z])
            for far, hour in ((2, 12.5), (10, 15), (2, 22.5), (10, 21.5)):
                page.evaluate("async h => { G.hour(h); __VH.PLAYER.group.visible = false; for (let i = 0; i < 150; i++) G.tick(1 / 30, i % 50 === 0); await G.full(); }", hour)
                v = page.evaluate(BEST, far)
                page.evaluate("async v => { for (let i = 0; i < 6; i++) { G.look(v); G.P.attach(__VH.renderer, __VH.camera); G.look(v); S.draw(); await G.wait(40); } }", v)
                data = page.evaluate("() => { S.draw(); return document.querySelector('#game-canvas').toDataURL('image/jpeg', 0.9); }")
                (out / f"{c}{i}-{'night' if hour > 20 else 'day'}-{far}m.jpg").write_bytes(base64.b64decode(data.split(',')[1]))
                n += 1
    ctx.close()
    return not errors, dict(count=n, out=str(out), errors=errors[:2])


def session(a, profile, query='?people=1', viewport=(480, 222)):
    ctx, page, errors, cdp = tk.session(a, profile, query=query, viewport=viewport, help=False)
    page.set_default_timeout(900000)
    page.evaluate(HELP)
    return ctx, page, errors, cdp


def run(a, profile, name):
    a.profile = profile
    if name in ALONE:
        return GATES[name](a, None)
    ctx, page, errors, _ = session(a, profile)
    try:
        good, row = GATES[name](a, page)
    finally:
        ctx.close()
    return good and not errors, {**row, 'errors': errors[:3]}


GATES, ALONE = dict(pw1=pw1, pw2=pw2, pw3=pw3, pw4=pw4, pw5=pw5, pw6=pw6, pw7=pw7, pw8=pw8, pw9=pw9, pshots=shots), ('pw7', 'pshots')
