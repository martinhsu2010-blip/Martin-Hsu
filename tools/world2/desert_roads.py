"""T-059 stage A fix: what is drawn on the roads and what stands on them, for desert_check.py (gates `paved` and `clear`).
With the places of stage B (?places=1) the same for their yards: YARDS below, and lines through them for SOLIDS.

The districts keep their meshes in buffers of the graphics card only, so no ray of three.js can meet them. The ray from above is therefore a
picture from above: the game makes its lists of a frame for the driving camera as always; then the same scene is drawn once more straight
down, from 2.2 m over the road (a crown of a tree higher than that is no lid on it), and every pixel says which mesh is on top there, which layer of its material, and how high it lies. INIT
adds that second output to every shader at the moment it is compiled; nothing changes while no such picture is taken.

The island's own roads (`W2 road ...`) are drawn with a polygon offset of -5 slopes. For somebody at the wheel (eye 2.3 m, 10 m ahead) that lets them
win over ground up to 11 cm higher, and more farther away; seen straight down it would do nothing. In the picture they are therefore lifted by 4 cm,
what the offset gives 4 m ahead; the height that counts as theirs stays the true one."""

INIT = """(() => {
    const P = window.__PROBE = {on: false, id: 0, lift: false, by: 0}, G = WebGL2RenderingContext.prototype, at = new WeakMap(), source = G.shaderSource, use = G.useProgram, ext = G.getExtension;
    G.shaderSource = function (s, t) {
        if (/layout\\(location = 0\\) out highp vec4 pc_fragColor/.test(t) && /void\\s+main\\s*\\(\\s*(void)?\\s*\\)/.test(t)) { const m = /varying\\s+(highp\\s+)?vec4[^;]*\\bvMat\\b/.test(t); t = t.replace(/void\\s+main\\s*\\(\\s*(void)?\\s*\\)/, 'uniform highp int uProbe;\\nvoid mainOfGame()') + '\\nvoid main() { mainOfGame(); if ( uProbe > 0 ) pc_fragColor = vec4( float( uProbe ) / 255.0, ' + (m ? 'floor( vMat.x + 0.5 ) / 255.0, floor( vMat.y + 0.5 ) / 255.0' : '0.0, 0.0') + ', gl_FragCoord.z ); }'; }
        return source.call(this, s, t);
    };
    G.useProgram = function (p) { this.__p = p; return use.call(this, p); };
    // Before each draw: which mesh it is. 0: it is no part of the ground (the car, people, water, dust): not drawn in such a picture.
    const ready = gl => { const p = gl.__p; if (!p) return true; let l = at.get(p); if (l === undefined) at.set(p, l = {u: gl.getUniformLocation(p, 'uProbe'), v: 0}); const v = P.on ? P.id : 0; if (l.u && l.v !== v) { gl.uniform1i(l.u, v); l.v = v; } if (P.on) { if (!v || !l.u) return false; gl.disable(gl.BLEND); if (P.lift) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, -P.by * 2097152); } } return true; };
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const f = G[k]; G[k] = function (...a) { if (ready(this)) f.apply(this, a); if (P.on && P.lift) this.polygonOffset(-5, -2); }; }
    G.getExtension = function (n) { const e = ext.call(this, n); if (n === 'WEBGL_multi_draw' && e && !e.__probe) { const gl = this; e.__probe = true; for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) { const f = e[k]; if (f) e[k] = function (...a) { if (ready(gl)) f.apply(e, a); }; } } return e; };
})()"""

SETUP = """async () => {
    const T = await import('three'), {renderer, scene, camera, world2: w, physicsWorld} = __VH, P = window.__PROBE, {D, G, L} = C, R = window.R = {}, N = 256, SPAN = 52, UP = 2.6, DOWN = 5.4;
    // ---- the lines: every meeting with 120 m of each road that comes to it. Older roads as their own files have them.
    const I = await import('/js/world2/roads.js'), TK = await import('/js/world2/tokyo/net.js'), RS = await import('/js/world2/resort/land.js'), island = id => I.ROADS2.find(r => r.id === id), coast = RS.streets.find(s => s.n === 'coastN'), old = {
        coastN: [coast.p.map(p => [p[0], p[2]]), coast.half ?? coast.w / 2], windridge: [TK.streets.find(s => s.id === 'windridge').p.map(p => [p[0], p[1]]), i => 5 - 1.5 * Math.min(1, i / 70)], cape: [island('C0–C1#0').pts, 10], port: [island('C2–C3#0').pts, 10], lane: [island('Northgate–Knoll#0').pts, 5],
        knoll: [island('Knoll–Windridge#0').pts.slice(0, D.BUTTS.find(b => b[0] === 'knoll')[3]), 5], gate: [island('Northgate–Windridge#0').pts.slice(0, D.BUTTS.find(b => b[0] === 'gate')[3]), 5], downtown: [[[-120, -884.6], [-120, -764]], 5] }; for (const r of D.roads) old[r.id] = [Array.from({length: Math.ceil(r.len) + 1}, (_, i) => { const p = G.along(r, Math.min(i, r.len)); return [p.x, p.z]; }), r];
    const FAR = 120, even = pts => { const o = [pts[0]]; let left = 1; for (let i = 1; i < pts.length; i++) { let [x, z] = o.at(-1), [u, v] = pts[i], d = Math.hypot(u - x, v - z); while (d >= left) { x += (u - x) / d; z += (v - z) / d; o.push([x, z]); d = Math.hypot(u - x, v - z); } } return o; };
    for (const k in old) old[k][0] = even(old[k][0]);
    // From (x, z) along road k, as far as 120 m one way (1) or the other (-1): [x, z, unit vector to the right, half the paving].
    R.arm = (k, x, z, way) => { const [pts, h] = old[k]; let b = 1e9, i0 = 0; pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < b) { b = d; i0 = i; } }); const out = []; for (let i = i0, n = 0; pts[i] && n <= FAR; i += way, n++) { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; out.push([pts[i][0], pts[i][1], -(c[1] - a[1]) / l * way, (c[0] - a[0]) / l * way, typeof h === 'number' ? h : typeof h === 'function' ? h(i) : D.halfAt(h, i)]); } return out; };
    const J = (name, x, z, ...arms) => ({name, x, z, arms: arms.map(([k, way]) => [k, R.arm(k, x, z, way)]).filter(a => a[1].length > 8)}), end = (id, e) => { const r = D.ROAD[id], p = G.along(r, e ? r.len : 0); return [p.x, p.z]; };
    R.joins = [J('main street and cape road', ...end('main', 0), ['main', 1], ['cape', 1], ['cape', -1]), J('coast road and cape road', -704, -1504, ['coastN', 1], ['cape', 1]), J('main street and Tokyo', ...end('main', 1), ['main', -1], ['windridge', 1]), J('knoll road and its lane', ...end('knoll', 0), ['knoll', 1], ['knollOld', 1]), J('gate road and its lane', ...end('gate', 0), ['gate', 1], ['gateOld', 1]),
        J('port road and coast road', ...end('north', 1), ['north', -1], ['port', 1], ['port', -1]), J('port road over the lane', 48, -1696, ['north', 1], ['north', -1], ['lane', 1], ['lane', -1]), J('canyon road and coast road', ...end('canyon', 0), ['canyon', 1], ['coastN', 1], ['coastN', -1]), J('flats loop and coast road', ...end('flats', 1), ['flats', -1], ['coastN', 1], ['coastN', -1]), J('south road and downtown', -120, -884.6, ['south', -1], ['downtown', 1]),
        J('crossing of the town', ...end('canyon', 1), ['canyon', -1], ['main', 1], ['main', -1]), J('main street and port road', ...end('north', 0), ['north', 1], ['main', 1], ['main', -1]), J('main street and knoll road', ...end('knoll', 1), ['knoll', -1], ['main', 1], ['main', -1]), J('main street and gate road', ...end('gate', 1), ['gate', -1], ['main', 1], ['main', -1]), J('canyon road and flats loop', ...end('flats', 0), ['flats', 1], ['canyon', 1], ['canyon', -1]), J('flats loop and south road', ...end('south', 0), ['south', 1], ['flats', 1], ['flats', -1]), J('flats loop and mesa loop west', ...end('rim', 0), ['rim', 1], ['flats', 1], ['flats', -1]), J('flats loop and mesa loop east', ...end('rim', 1), ['rim', -1], ['flats', 1], ['flats', -1])];
    if (D.ROAD.back) R.joins.push(J('main street and back street west', ...end('back', 0), ['back', 1], ['main', 1], ['main', -1]), J('main street and back street east', ...end('back', 1), ['back', -1], ['main', 1], ['main', -1]));      // stage B
}""".replace("""const FAR = 120""", """// (the older lanes: two roads share a name)
    old.knollOld = [island('Knoll–Windridge#0').pts.slice(0, D.BUTTS.find(b => b[0] === 'knoll')[3]).reverse(), 5]; old.gateOld = [island('Northgate–Windridge#0').pts.slice(0, D.BUTTS.find(b => b[0] === 'gate')[3]).reverse(), 5];
    const FAR = 120""").replace("""knoll: [island('Knoll–Windridge#0').pts.slice(0, D.BUTTS.find(b => b[0] === 'knoll')[3]), 5], gate: [island('Northgate–Windridge#0').pts.slice(0, D.BUTTS.find(b => b[0] === 'gate')[3]), 5], """, "")

PICTURE = """() => {
    const {renderer, scene, camera, world2: w} = __VH, P = window.__PROBE, R = window.R, N = 256, LIFTED = /^W2 road (freeway|coast|lane|mountain|decals)/; let T = null;
    // Is it paving? [name of the mesh, layers of its material (aMat.x), kinds (aMat.y)]; null: any.
    const PAVED = [[/^W2 road (freeway|coast|lane|mountain|decals)/, null, null], [/^W2 desert ground/, [2], null], [/^W2 resort (coast|land|ground)/, [0, 1], null], [/^W2 tokyo solid/, null, [7, 13]], [/^W2 north (asphalt|marks|lines|over)/, null, null], [/^W2 (cbd|river) ground/, [9], null], [/^W2 cbd mark/, null, null], [/^W2 (old|uptown)/, [1, 9], null], [/^W2 town .*(road|street|ground|paving)/, null, null]];
    R.paved = (name, a, b) => PAVED.some(([n, x, y]) => n.test(name) && (!x || x.includes(a)) && (!y || y.includes(b)));
    // The mesh of each draw, by a number: the renderer calls this for every one.
    const names = R.names = ['']; const number = new Map(), draw = renderer.renderBufferDirect; renderer.renderBufferDirect = function (cam, sc, geometry, material, object, group) { if (P.on) { let ours = null; for (let o = object; o && o !== scene; o = o.parent) if (/^W2 /.test(o.name)) { ours = object.name || o.name; break; } if (!ours || /water|sand$|mist|jets|halo|sky|lights|wire|shade|places (sedan|pickup|fins|weed)$/.test(ours) || material.transparent && !/decals|marks|lines/.test(ours)) P.id = 0; else { if (!number.has(ours)) { number.set(ours, names.length); names.push(ours); } P.id = number.get(ours); P.lift = LIFTED.test(ours); if (P.id > 255) throw Error('too many meshes'); } } return draw.call(this, cam, sc, geometry, material, object, group); };
    R.open = async () => { T = await import('three'); R.cam = new T.Camera(); R.cam.isPerspectiveCamera = false; R.cam.matrixAutoUpdate = R.cam.matrixWorldAutoUpdate = false; R.rt = new T.WebGLRenderTarget(N, N, {minFilter: T.NearestFilter, magFilter: T.NearestFilter}); R.px = new Uint8Array(N * N * 4); };
    // What lies on top at the points Q ([x, z, y of the floor]) as the camera of the game has it now: [name, layer, kind, height above the floor].
    R.look = (Q, UP = 2.2, DOWN = 5.8, lift = 0.015, wide = 0) => {       // wide: the highest thing within so many pixels
        P.by = lift;
        let sx = 0, sz = 0, sy = 0; const n = Q.length; for (const q of Q) { sx += q[0]; sz += q[1]; sy += q[2]; } sx /= n; sz /= n; sy /= n; let a = 1e-6, b = 0, c = 1e-6, d = 0, e = 0, reach = 1; for (const q of Q) { const x = q[0] - sx, z = q[1] - sz, y = q[2] - sy; a += x * x; b += x * z; c += z * z; d += x * y; e += z * y; reach = Math.max(reach, Math.abs(x), Math.abs(z)); } a += n; c += n; reach += 0.6;
        const k = a * c - b * b, gx = (d * c - e * b) / k, gz = (a * e - b * d) / k, m = R.cam;
        // Right = x, up of the picture = -z, depth along a plane that leans as the road does.
        m.matrixWorld.set(1, 0, 0, sx, 0, 0, 1, sy + UP, 0, -1, 0, sz, 0, 0, 0, 1); m.matrixWorldInverse.copy(m.matrixWorld).invert(); const span = UP + DOWN;
        // z of clip space from the height over the plane: h = v.z - gx v.x + gz v.y, where v = place seen from the camera.
        m.projectionMatrix.set(1 / reach, 0, 0, 0, 0, 1 / reach, 0, 0, 2 * gx / span, -2 * gz / span, -2 / span, -1, 0, 0, 0, 1); m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
        const fog = scene.fog, auto = renderer.shadowMap.autoUpdate, was = renderer.getRenderTarget(), back = scene.background, call = scene.onBeforeRender; renderer.shadowMap.autoUpdate = false; scene.background = null; scene.onBeforeRender = () => {}; const clear = renderer.autoClear, col = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha(); renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(R.rt); P.on = true; try { renderer.render(scene, m); } finally { P.on = false; } renderer.readRenderTargetPixels(R.rt, 0, 0, N, N, R.px);
        renderer.setRenderTarget(was); renderer.setClearColor(col, alpha); renderer.autoClear = clear; renderer.shadowMap.autoUpdate = auto; scene.background = back; scene.onBeforeRender = call; scene.fog = fog;
        if (wide) return Q.map(q => { const a = Math.floor(((q[0] - sx) / reach * 0.5 + 0.5) * N), b = Math.floor((-(q[1] - sz) / reach * 0.5 + 0.5) * N); let best = [undefined, 0, 0, -99]; for (let j = Math.max(0, b - wide); j <= Math.min(N - 1, b + wide); j++) for (let i = Math.max(0, a - wide); i <= Math.min(N - 1, a + wide); i++) { const o = (j * N + i) * 4, h = sy + gx * (q[0] - sx) + gz * (q[1] - sz) + UP - R.px[o + 3] / 255 * span - q[2]; if (R.px[o] && h > best[3]) best = [names[R.px[o]], R.px[o + 1], R.px[o + 2], h]; } return best; });
        return Q.map(q => { const i = Math.floor(((q[0] - sx) / reach * 0.5 + 0.5) * N), j = Math.floor((-(q[1] - sz) / reach * 0.5 + 0.5) * N), o = (j * N + i) * 4, p = R.px, plane = sy + gx * (q[0] - sx) + gz * (q[1] - sz), y = plane + UP - p[o + 3] / 255 * span - (LIFTED.test(names[p[o]]) ? lift : 0); return [names[p[o]], p[o + 1], p[o + 2], y - q[2]]; });
    };
}"""

STATIONS = """async ([names, arrived, step]) => {
    const {camera, world2: w, physicsWorld, CANNON} = __VH, R = window.R, T = await import('three'), v = new T.Vector3(), out = {}, ray = new CANNON.RaycastResult(), A = new CANNON.Vec3(), B = new CANNON.Vec3(); await C.view([-300, 40, -1380, -260, 38, -1380], 120000); if (!R.cam) await R.open();
    const busy = () => ['desert', 'resort', 'tokyo', 'north'].some(d => w[d] && (/loading|building/.test(w[d].state) || w[d].state !== 'idle' && w[d].settled === false)), floor = (x, z) => C.floor(x, z), pause = () => new Promise(r => setTimeout(r, 0));
    // Everything far away let go, then along the road to the place at 30 m/s, twice as fast as the clock: the neighbours are still loading.
    const leave = async (x, z) => { C.set([x, 60, z, x + 100, 40, z]); w.prime(x, z); for (let n = 0; n < 4000 && ['desert', 'resort', 'north', 'tokyo'].some(k => w[k] && w[k].state !== 'idle' && !(w[k].state === 'ready' && k !== 'desert')); n++) { w.update(x, z, 1 / 60); await C.wait(1); } };
    for (const j of R.joins.filter(j => !names.length || names.includes(j.name))) {
        const bad = [], seen = new Map(), walls = new Map(); let points = 0, stations = 0, high = 0, states = '';
        const mark = (list, key, row) => { if (!list.has(key)) list.set(key, row); };
        // Points over the paving of the corners: on the paving of any two of the roads, or within its rounded edge.
        const corner = []; for (let a = -24; a <= 24; a += 1.5) for (let b = -24; b <= 24; b += 1.5) { const x = j.x + a, z = j.z + b; let e = 1e9; for (const h of C.D.near(x, z)) if (h.d < 1e8) e = Math.min(e, C.D.outside(h, x, z)); if (e < -0.6) corner.push([x, z]); }
        const jobs = []; for (const [k, P] of j.arms) for (let i = 0; i < P.length - 4; i += step) for (const to of [1, -1]) if (to > 0 || i >= step) jobs.push([k, P, i, to]);
        let last = null; const clock = {settle: 0, look: 0, walls: 0}; for (const [k, P, i, to] of jobs) { let t0 = performance.now(); const lap = n => { const t = performance.now(); clock[n] += t - t0; t0 = t; };
            const here = P[i], next = P[Math.max(0, Math.min(P.length - 1, i + 6 * to))], l = Math.hypot(next[0] - here[0], next[1] - here[1]) || 1, ux = (next[0] - here[0]) / l, uz = (next[1] - here[1]) / l, y = floor(here[0], here[1]) + 2.3;
            const set = () => C.set([here[0], y, here[1], here[0] + ux * 30, floor(here[0] + ux * 30, here[1] + uz * 30) + 1.2, here[1] + uz * 30]);
            if (arrived && last !== P && i === 0 && to > 0) { // a new road of this meeting: come from afar, over this road
                const far = P.at(-1), dx = far[0] - j.x, dz = far[1] - j.z, m = Math.hypot(dx, dz) || 1; await leave(j.x > -500 ? -2600 : 2600, j.z > -1300 ? 1500 : -2300);
                for (let s = 700; s > 120; s -= 0.5) { const x = j.x + dx / m * s, z = j.z + dz / m * s, h = Math.max(0, floor(x, z)) + 2.3; C.set([x, h, z, x - dx, h - 1, z - dz]); w.update(x, z, 1 / 60); if (s % 4 === 0) await C.wait(16); if (s % 40 === 0) S.draw(); } S.draw(); states += k + ': ' + ['desert', 'resort', 'north', 'tokyo', 'cbd', 'old'].filter(n => w[n]).map(n => n + ' ' + w[n].state + (w[n].settled ? '' : '..')).join(', ') + '; '; }
            last = P; if (!arrived) { set(); w.prime(here[0], here[1]); for (let n = 0; n < 400 && (n < 3 || busy() || !w.desert.settled || w.resort && w.resort.state === 'ready' && !w.resort.settled || w.tokyo && w.tokyo.state === 'ready' && !w.tokyo.settled); n++) { w.update(here[0], here[1], 1 / 60); set(); if (n % 8 === 0) S.draw(); await C.wait(2); } } else for (let n = 0; n < 6; n++) { w.update(here[0], here[1], 1 / 60); set(); await C.wait(2); }
            set(); S.draw(); stations++;
            lap('settle');
            // The road ahead, on through the meeting into the others.
            const Q = [], add = (x, z, s) => { const f = floor(x, z); v.set(x, f, z).project(camera); if (v.z < 1 && v.z > -1 && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97) Q.push([x, z, f, s]); }, line = (p, s) => { const h = p[4]; for (const o of [0, 0.5 * h, -0.5 * h, h - 0.7, 0.7 - h]) add(p[0] + p[2] * o, p[1] + p[3] * o, s); };
            if (to > 0) for (let q = i + 3; q < P.length && q < i + 100; q++) line(P[q], q - i); else { for (let q = i - 3; q >= 0; q--) line(P[q], i - q); for (const [m, O] of j.arms) if (O !== P) for (let q = 0; q < O.length && q + i < 100; q++) line(O[q], q + i); }
            if (i <= 40) for (const c of corner) add(c[0], c[1], Math.hypot(c[0] - here[0], c[1] - here[1]));
            for (let from = 0; from < 100; from += 34) { const q = Q.filter(p => p[3] >= from && p[3] < from + 34); if (q.length < 3) continue; const r = R.look(q, 2.2, 5.8, 0.04); r.forEach(([name, a, b, dy], n) => { points++; high = Math.max(high, Math.abs(dy)); if (R.paved(name, a, b) && Math.abs(dy) < 0.3) return; mark(seen, Math.round(q[n][0]) + ',' + Math.round(q[n][1]), [C.r(q[n][0]), C.r(q[n][1]), name || 'nothing', a, b, C.r(dy), 'seen from ' + k + ' ' + Math.round(q[n][3]) + ' m away']); }); }
            lap('look');
            // What a body meets over the paving round here: along the road and across it, at the height of a shin and of a chest.
            if (to > 0) { const chk = (p, q) => { for (const up of [0.45, 1.1]) { A.set(p[0], floor(p[0], p[1]) + up, p[1]); B.set(q[0], floor(q[0], q[1]) + up, q[1]); ray.reset(); physicsWorld.raycastClosest(A, B, {skipBackfaces: false}, ray); const b = ray.body; if (ray.hasHit && b.type === CANNON.Body.STATIC && ray.shape && ray.shape.halfExtents) mark(walls, Math.round(ray.hitPointWorld.x) + ',' + Math.round(ray.hitPointWorld.z), [C.r(ray.hitPointWorld.x), C.r(ray.hitPointWorld.z), Object.keys(b).filter(k => /Group|Index/.test(k)).join() || 'body']); } };
                for (let q = i; q < Math.min(P.length - 1, i + step + 2); q++) { const a = P[q], b = P[q + 1], at = (p, o) => [p[0] + p[2] * o, p[1] + p[3] * o]; for (const f of [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]) chk(at(a, f * (a[4] - 0.6)), at(b, f * (b[4] - 0.6))); chk(at(a, 0.6 - a[4]), at(a, a[4] - 0.6)); chk(at(a, a[4] - 0.6), at(a, 0.6 - a[4])); } if (i === 0) for (let n = 1; n < corner.length; n++) if (Math.abs(corner[n][0] - corner[n - 1][0]) < 0.1 && corner[n][1] - corner[n - 1][1] < 1.6) chk(corner[n - 1], corner[n]); }
            lap('walls'); if (stations % 6 === 0) await pause();
        }
        const near = [...seen.values()]; out[j.name] = {stations, points, ms: Object.values(clock).map(Math.round), notPaving: near.length, sample: near.slice(0, 5).concat(near.slice(-3)), by: Object.entries(near.reduce((o, r) => { const k = r[2] + ' ' + r[3] + ' ' + r[4] + (Math.abs(r[5]) >= 0.3 ? ' at another height' : ''); o[k] = (o[k] || 0) + 1; return o; }, {})), walls: walls.size, wallsAt: [...walls.values()].slice(0, 6), ...(arrived ? {states} : {})};
    } return out;
}"""


# Whatever stops somebody must be there to see: along every road of the desert, the coast road and 120 m of each older road that meets them, every 16 m, the
# solid boxes round the player, each seen from above at places along its middle: something at least half as high as the box (half of 2 m for
# those taller than a man) has to be drawn there, at half of the places at least.
SOLIDS = """async ([part, of, arrived]) => {
    const {world2: w, physicsWorld, CANNON} = __VH, R = window.R, D = C.D, G = C.G, T = await import('three'), q = new T.Quaternion(), turn = new T.Quaternion(), v = new T.Vector3(), out = {}; await C.view([-300, 40, -1380, -260, 38, -1380], 120000); if (!R.cam) await R.open();
    const busy = () => ['desert', 'resort', 'tokyo', 'north'].some(d => w[d] && (/loading|building/.test(w[d].state) || w[d].state !== 'idle' && w[d].settled === false)), floor = (x, z) => C.floor(x, z), lines = [...D.roads.map(r => [r.id, r]), ['coast road', C.L.land.lines?.[0] || null], ...['cape', 'coast', 'lane'].map(k => ['older ' + k, D.older[k]])].filter(l => l[1]);
    // Through each yard of the places along its road, 13 m in and then every 24 m farther from it.
    if (C.P) { for (const y of C.P.yards) for (let u = 13; u < y.deep; u += 24) lines.push(['yard ' + y.name, {len: y.q1 - y.q0, at: s => { const p = G.along(y.r, y.q0 + s); return {...p, x: p.x + p.nx * y.s * u, z: p.z + p.nz * y.s * u}; }}]); }
    const along = (r, s) => r.at ? r.at(s) : G.along(r, s);
    const jobs = []; for (const [k, r] of lines) for (let a = 0; a < r.len; a += 260) jobs.push([k, r, a, Math.min(r.len, a + 260)]);
    for (const [k, r, a, b] of jobs.filter((_, i) => i % of === part)) {
        const o = out[k] ||= {stations: 0, boxes: 0, unseen: 0, where: []}, done = new Set(), first = along(r, a);
        if (arrived) { C.set([first.x > -500 ? -2600 : 2600, 60, 1500, 0, 40, 0]); w.prime(first.x > -500 ? -2600 : 2600, 1500); for (let n = 0; n < 1500 && ['desert', 'resort', 'north', 'tokyo'].some(d => w[d] && w[d].state === 'loading'); n++) { w.update(first.x > -500 ? -2600 : 2600, 1500, 1 / 60); await C.wait(1); } w.prime(first.x, first.z); C.set([first.x, first.y + 2.3, first.z, first.x + first.tx * 30, first.y + 1.2, first.z + first.tz * 30]); for (let n = 0; n < 900 && !(w.desert.state === 'ready' && w.desert.settled); n++) { w.update(first.x, first.z, 1 / 60); if (n % 8 === 0) S.draw(); await C.wait(4); } }      // the desert itself is there 700 m ahead; its neighbours not yet
        for (let s = a; s <= b; s += 16) {
            const p = along(r, s), y = floor(p.x, p.z), set = () => C.set([p.x, y + 2.3, p.z, p.x + p.tx * 30, y + 1.2, p.z + p.tz * 30]); set();
            if (!arrived) w.prime(p.x, p.z); for (let n = 0; n < (arrived ? 32 : 400) && (arrived || n < 3 || busy()); n++) { w.update(p.x, p.z, 1 / 60); set(); if (n % 8 === 0) S.draw(); await C.wait(arrived ? 16 : 2); } set(); S.draw(); o.stations++;
            const Q = [], own = []; for (const B of physicsWorld.bodies) { if (B.type !== CANNON.Body.STATIC) continue; for (let i = 0; i < B.shapes.length; i++) { const h = B.shapes[i].halfExtents; if (!h) continue; const c = B.pointToWorldFrame(B.shapeOffsets[i]); if (Math.hypot(c.x - p.x, c.z - p.z) > 16 + Math.max(h.x, h.z)) continue; const f = y, key = [c.x, c.y, c.z].map(n => Math.round(n * 10)).join(); if (done.has(key) || c.y + h.y < f + 0.3 || c.y - h.y > f + 2) continue; done.add(key); q.copy(B.quaternion).multiply(turn.copy(B.shapeOrientations[i])); const m = own.push({x: c.x, z: c.z, top: c.y + h.y, f, h, n: 0, up: []}) - 1;
                for (let e = -2; e <= 2; e++) { const at = []; for (const g of [-1, 0, 1]) { v.set(h.x >= h.z ? e / 2.6 * h.x : g / 2.2 * h.x, h.y, h.x >= h.z ? g / 2.2 * h.z : e / 2.6 * h.z).applyQuaternion(q); const x = c.x + v.x, z = c.z + v.z; if (Math.hypot(x - p.x, z - p.z) < 24) at.push([x, z, floor(x, z), m]); } const up = v.y + c.y - floor(c.x + v.x, c.z + v.z); if (at.length && up > 0.3) { own[m].n++; own[m].up.push(up); at.forEach(t => t.push(own[m].n)); Q.push(...at); } } } }
            if (!Q.length) continue; const best = new Map(), see = (q, wide, up, down) => q.length && R.look(q, up, down, 0.015, wide).forEach(([name, , , dy], i) => { const k = q[i][3] + ':' + q[i][4]; if (name && dy > (best.get(k)?.[0] ?? -99)) best.set(k, [dy, name]); }), thin = own.map(b => Math.max(b.h.x, b.h.z) < 0.4), tall = own.map(b => b.top - b.f > 3); see(Q.filter(t => !thin[t[3]] && !tall[t[3]]), 1, 5, 6); see(Q.filter(t => !thin[t[3]] && tall[t[3]]), 1, 45, 12);
            thin.forEach((t, m) => { if (t) see(Q.filter(p => p[3] === m), 8, 5, 6); });      // a post is thinner than a pixel of the wide picture: a picture of its own
            const judge = (b, m) => { let ok = 0, high = -99, list = []; for (let n = 1; n <= b.n; n++) { const t = best.get(m + ':' + n); if (!t) continue; high = Math.max(high, t[0]); list.push(C.r(t[0])); if (t[0] >= Math.max(0.12, 0.5 * Math.min(b.up[n - 1], 2))) ok++; } return [ok * 2 >= b.n || ok && thin[m], high, list]; };
            // What lies beside or behind was not in the picture: turn to it.
            own.forEach((b, m) => { if (!b.n) return; o.boxes++; let [ok, high, list] = judge(b, m); if (!ok) { C.set([p.x, y + 2.3, p.z, b.x, Math.max(y, Math.min(b.top, y + 6)), b.z]); S.draw(); see(Q.filter(t => t[3] === m), thin[m] ? 8 : 1, tall[m] ? 45 : 5, tall[m] ? 12 : 6); [ok, high, list] = judge(b, m); if (!ok && !tall[m]) { for (let n = 1; n <= b.n; n++) see(Q.filter(t => t[3] === m && t[4] === n), 4, 5, 6); [ok, high, list] = judge(b, m); } } if (ok) return; o.unseen++; if (o.where.length < 8) o.where.push([C.r(b.x), C.r(b.z), 'top ' + C.r(b.top - b.f), 'drawn to ' + C.r(high), list.join(' '), 'half ' + C.r(b.h.x) + ' ' + C.r(b.h.z)]); });
        }
    } return out;
}"""


# The yards of the places: each whole yard, a point every 1.4 m, seen from above as in STATIONS from the road beside it, both ways: on top there must
# be its own surface (paving, a kerbed pavement, or its gravel), or something of the places that stands or lies there; never the ground of the desert
# or grass, and nothing solid may cross the way in from the road: a ray across the edge of the paving at the height of a shin and of
# a chest meets no body but those of things of the places, and those `clear` looks at.
YARDS = """async ([which, arrived]) => {
    const {camera, world2: w, physicsWorld, CANNON} = __VH, R = window.R, G = C.G, P = C.P, T = await import('three'), v = new T.Vector3(), out = {}, ray = new CANNON.RaycastResult(), A = new CANNON.Vec3(), B = new CANNON.Vec3(); await C.view([-300, 40, -1380, -260, 38, -1380], 120000); if (!R.cam) await R.open();
    const floor = (x, z) => C.floor(x, z), busy = () => !w.desert.settled || w.desert.state !== 'ready';
    const F = w.desert.places.plan.solids, own = p => { for (let i = 0; i < F.length; i += 7) if (Math.abs(F[i] - p.x) < 0.05 && Math.abs(F[i + 1] - p.z) < 0.05) return true; return false; };      // a parked car, a planter: `clear` sees to those
    for (const y of P.yards.filter((_, i) => which.includes(i))) {
        const at = (q, u) => { const p = G.along(y.r, q); return [p.x + p.nx * y.s * u, p.z + p.nz * y.s * u]; }, bad = new Map(), across = new Map(), seen = new Set(), all = []; for (let q = y.q0 + 0.8; q < y.q1 - 0.6; q += 1.4) for (let u = 0.5; u < y.deep - 0.8; u += 1.4) { const [x, z] = at(q, u); all.push([x, z, all.length]); }
        const jobs = []; for (let q = Math.max(2, y.q0 - 6); q < y.q1 + 14; q += 22) for (const d of [1, -1]) for (const u of y.deep > 32 ? [2, y.deep * 0.5] : [2]) jobs.push([Math.min(q, y.r.len - 2), d, u]);
        if (arrived) { const p = at(y.q0, 0), far = p[0] > -500 ? -2600 : 2600; C.set([far, 60, 1500, 0, 40, 0]); w.prime(far, 1500); for (let n = 0; n < 2500 && w.desert.state !== 'idle'; n++) { w.update(far, 1500, 1 / 60); await C.wait(1); }
            const a = G.along(y.r, Math.max(0, y.q0 - 6)); for (let s = 700; s > 0; s -= 0.5) { const x = a.x - a.tx * s, z = a.z - a.tz * s; C.set([x, Math.max(0, floor(x, z)) + 2.3, z, a.x, a.y + 1.5, a.z]); w.update(x, z, 1 / 60); if (s % 4 === 0) await C.wait(16); if (s % 40 === 0) S.draw(); } }
        for (const [q, d, u] of jobs) {
            const [x, z] = at(q, u), [a, b] = at(Math.max(0, Math.min(y.r.len, q + 14 * d)), u + 9), h = floor(x, z) + 2.3, set = () => C.set([x, h, z, a, floor(a, b) + 0.6, b]); set(); if (!arrived) w.prime(x, z); for (let n = 0; n < (arrived ? 26 : 500) && (arrived || n < 3 || busy()); n++) { w.update(x, z, 1 / 60); set(); if (n % 8 === 0) S.draw(); await C.wait(arrived ? 16 : 2); } set(); S.draw();
            const Q = []; for (const p of all) { const e = Math.hypot(p[0] - x, p[1] - z); if (e > 40) continue; const f = floor(p[0], p[1]); if ([[0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]].some(([a, b]) => Math.abs(floor(p[0] + a, p[1] + b) - f) > 0.3)) { seen.add(p[2]); continue; }      // right on the edge of a porch
                v.set(p[0], f, p[1]).project(camera); if (v.z < 1 && v.z > -1 && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97) Q.push([p[0], p[1], f, e, p[2]]); }
            for (let from = 0; from < 40; from += 20) { const L = Q.filter(p => p[3] >= from && p[3] < from + 20); if (L.length < 3) continue; R.look(L, 2.2, 5.8, 0.04).forEach(([name, l, k, dy], i) => { seen.add(L[i][4]); if (name && /^W2 places/.test(name) || /^W2 (person|people)/.test(name || '')) return; const fine = R.paved(name, l, k) || /^W2 desert ground/.test(name || '') && (l === 3 || l === 1 && (y.top === 'gravel' && k > 200)); if (fine && Math.abs(dy) < 0.3) return; const key = Math.round(L[i][0]) + ',' + Math.round(L[i][1]); if (!bad.has(key)) bad.set(key, [C.r(L[i][0]), C.r(L[i][1]), name || 'nothing', l, k, C.r(dy)]); }); }
            if (d > 0) for (let e = q - 13; e < q + 13; e += 0.9) { if (e < y.q0 + 1 || e > y.q1 - 1) continue; const edge = C.D.edgeAt(y.r, e, y.s), a = at(e, edge - 1.5), b = at(e, edge + 0.3); for (const up of [0.45, 1.1]) { A.set(a[0], floor(...a) + up, a[1]); B.set(b[0], floor(...b) + up, b[1]); ray.reset(); physicsWorld.raycastClosest(A, B, {skipBackfaces: false}, ray); if (ray.hasHit && ray.body.type === CANNON.Body.STATIC && !own(ray.body.position)) across.set(Math.round(e), [C.r(ray.hitPointWorld.x), C.r(ray.hitPointWorld.z)]); } }
        }
        out[y.name] = {road: y.r.id, points: all.length, seen: seen.size, wrong: bad.size, sample: [...bad.values()].slice(0, 6), across: across.size, at: [...across.values()].slice(0, 4), drawn: w.desert.places.stats.ranges};
    } return out;
}"""
