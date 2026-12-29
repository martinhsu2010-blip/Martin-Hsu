// T-057 stage C (?palace=1): the halls inside the castle as part of the mountain (../index.js), loaded only with that flag.
//
//   rooms      one mesh each, built in a worker when one comes near, put on the GPU one a frame
//   a frame    draws the room of the camera and those one sees from it through open doors (cells and doors of plan.js)
//   bodies     walls, columns, furniture and railings near the walker and at his height; floors come from plan.js
//   view.js    the camera
import { CELLS, GATES, ROUND_GATES, NAMES, FILES, OX, OZ, OY, T as TERRACE, TOWER, floorAt, solids, cellAt, air } from './plan.js';
import { CASTLE, WARD } from '../summit.js';
import { NAMES as OUTSIDE, BOUNDS } from './outside.js';
import { createView, addWalls, indoors, NEAR } from './view.js';
import { clampCamera as clampBy } from '../walls.js';
export { FILES, floorAt };

const hyp = Math.hypot, REACH = { load: 170, drop: 300, walls: 6.5, most: 70 };
export function createPalace({ T, C, physicsWorld, material, bodyCap, player, state, device, low, scene, say, bare = false }) {
    const stats = { ready: false, rooms: 0, drawn: [], triangles: 0, walls: 0, guard: 0, dropped: 0, bodiesMade: 0, uploads: 0, worstUploadMs: 0, vertices: 0 }, group = new T.Group(), view = createView(); group.name = 'W2 palace'; group.matrixAutoUpdate = false;
    let worker = null, broken = false, serial = 0, jobs = null, live = 0, clock = 0, seen = 0; const waiting = new Map();
    function ask(name, args) {
        if (!worker && !broken) try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'palace' }); worker.onmessage = ({ data }) => { const q = waiting.get(data.id); waiting.delete(data.id); if (!q) return; if (data.error) { console.error('palace', data.error); q.done(null); } else q.done(data.value); }; worker.onerror = e => { e.preventDefault?.(); worker.terminate(); worker = null; broken = true; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; } catch (_) { broken = true; }
        return new Promise(done => { const q = { name, args, done }; if (worker) { waiting.set(++serial, q); worker.postMessage({ id: serial, job: name, args }); } else here(q); });
    }
    // Without a worker: here, one job after the other.
    let chain = Promise.resolve(); const here = q => { chain = chain.then(async () => { jobs ||= (await import('./jobs.js')).JOBS; q.done(jobs[q.name](q.args)); await new Promise(r => setTimeout(r, 8)); }).catch(e => { console.error('palace', e); q.done(null); }); };

    // ---- rooms
    const rooms = new Map(CELLS.map(id => [id, { id, mesh: null, asked: false }])), ready = []; let paint = null;
    function geometry(b) { const g = new T.BufferGeometry(), F = new T.InterleavedBuffer(new Float32Array(b.data, 0, b.n * 8), 8), I8 = new T.InterleavedBuffer(new Int8Array(b.data, 0, b.n * 32), 32), U8 = new T.InterleavedBuffer(new Uint8Array(b.data, 0, b.n * 32), 32), A = T.InterleavedBufferAttribute; g.setAttribute('position', new A(F, 3, 0)); g.setAttribute('uv', new A(F, 2, 5)); g.setAttribute('normal', new A(I8, 4, 12, true)); g.setAttribute('color', new A(U8, 4, 16, true)); g.setAttribute('aMat', new A(U8, 4, 28)); g.setIndex(new T.BufferAttribute(new Uint32Array(b.data.slice(b.n * 32)), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); return g; }
    function open() { paint = new T.ShaderMaterial({ name: 'W2 palace bare', vertexColors: true, vertexShader: 'varying vec3 vN, vC; void main() { vN = normal; vC = color.rgb; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'varying vec3 vN, vC; void main() { vec3 n = normalize( vN ); gl_FragColor = vec4( vC * vC * ( 0.62 + 0.24 * n.y + 0.16 * n.x + 0.1 * n.z ), 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); scene.add(group); }
    function load(d) { for (const r of rooms.values()) if (!r.asked) { r.asked = true; const mine = live; ask('room', { id: r.id, lod: low ? 1 : 0, bare }).then(b => { if (b && mine === live) ready.push([r, b]); }); } void d; }
    function put() { const e = ready.shift(); if (!e) return; const t = performance.now(), [r, b] = e; if (!paint) open(); r.mesh = new T.Mesh(geometry(b), paint); Object.assign(r.mesh, { name: 'W2 palace ' + r.id, matrixAutoUpdate: false, frustumCulled: false, visible: false, renderOrder: -9 }); r.mesh.raycast = () => {}; r.triangles = b.m / 3; group.add(r.mesh); stats.rooms++; stats.uploads++; stats.vertices += b.n; stats.ready = stats.rooms === CELLS.length; stats.worstUploadMs = Math.max(stats.worstUploadMs, performance.now() - t); }
    function drop() { live++; ready.length = 0; for (const r of rooms.values()) { r.asked = false; if (r.mesh) { group.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh = null; } } if (paint) { scene.remove(group); paint.dispose(); paint = null; } if (worker) { worker.terminate(); worker = null; waiting.clear(); } stats.rooms = stats.vertices = 0; stats.ready = false; }

    // ---- bodies
    const S = solids(), W = S.map(b => [OX + b[0], OZ + b[1], b[2], b[3], b[4], OY + b[5], OY + b[6]]), bodies = new Map(), close = [], turnUp = new C.Vec3(0, 1, 0); let atX = NaN, atY = 0, atZ = 0;
    const gap = (w, x, z) => { const dx = x - w[0], dz = z - w[1], c = Math.cos(w[4]), s = Math.sin(w[4]); return hyp(Math.max(0, Math.abs(dx * c - dz * s) - w[2]), Math.max(0, Math.abs(dx * s + dz * c) - w[3])); };
    const off = b => { physicsWorld.removeBody(b); b.on = false; stats.walls--; if (bodyCap) bodyCap.live--; };
    function stones(x, y, z, force) {
        if (!force && (x - atX) ** 2 + (z - atZ) ** 2 < 1 && Math.abs(y - atY) < 0.8) return; atX = x; atY = y; atZ = z; close.length = 0; for (let i = 0; i < W.length; i++) { const w = W[i]; if (w[6] < y - 2.6 || w[5] > y + 3) continue; const d = gap(w, x, z); if (d < REACH.walls) close.push([d, i]); } close.sort((a, b) => a[0] - b[0]); if (close.length > REACH.most) { stats.dropped++; close.length = REACH.most; } const keep = new Set(close.map(c => c[1])); let changed = false;
        for (const [i, b] of bodies) if (b.on && !keep.has(i)) { off(b); changed = true; }
        for (const [, i] of close) { let b = bodies.get(i); if (b?.on) continue; if (bodyCap && bodyCap.live >= bodyCap.max) { stats.dropped++; break; } if (!b) { const w = W[i]; b = new C.Body({ mass: 0, type: C.Body.STATIC, material: material || undefined }); b.addShape(new C.Box(new C.Vec3(w[2], (w[6] - w[5]) / 2, w[3]))); b.position.set(w[0], (w[5] + w[6]) / 2, w[1]); b.quaternion.setFromAxisAngle(turnUp, w[4]); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.previousQuaternion.copy(b.quaternion); b.interpolatedQuaternion.copy(b.quaternion); b.aabbNeedsUpdate = true; b.updateAABB(); b.cityBlock = { x: Math.floor(w[0] / 120), z: Math.floor(w[1] / 120), margin: 9 + Math.max(w[2], w[3]) }; b.hill = -2; stats.bodiesMade++; bodies.set(i, b); } b.on = true; changed = true; physicsWorld.addBody(b); stats.walls++; if (bodyCap) bodyCap.live++; }
        if (changed) physicsWorld.broadphase.dirty = true;
    }
    function dropStones() { for (const b of bodies.values()) if (b.on) off(b); bodies.clear(); atX = NaN; }
    // The last resort: someone who is in a wall for whatever reason goes back to where he was.
    const good = { x: 0, y: 0, z: 0, on: false };
    function guard() { const b = player, p = b.position, x = p.x - OX, y = p.y - OY, z = p.z - OZ; if (x < -27.5 || x > 35 || z < 8.5 || z > 66.5 || y < -1) { good.on = false; return; } if (air(x, y, z, 0.12, false)) { good.x = p.x; good.y = p.y; good.z = p.z; good.on = true; return; } if (!good.on || hyp(p.x - good.x, p.z - good.z) > 3) { good.on = false; return; } p.x = good.x; p.z = good.z; b.velocity.x = b.velocity.z = 0; b.aabbNeedsUpdate = true; stats.guard++; }

    // ---- where one is
    const ring = (x, z) => { let d = 1e9; for (let i = 1; i < WARD.length; i++) { const p = WARD[i - 1], q = WARD[i], u = q[0] - p[0], v = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v))); d = Math.min(d, hyp(x - p[0] - t * u, z - p[1] - t * v)); } return d; };
    function placeAt(x, z) { if (!player || hyp(player.position.x - x, player.position.z - z) > 4) return null; const u = x - OX, y = player.position.y - OY, v = z - OZ, id = cellAt(u, y, v); if (id) return say(NAMES[id]); if (y > TERRACE && hyp(u - TOWER.x, v - TOWER.z) < 10) return say(NAMES.terrace); return y > 0 && y < 4 && v > 22 && ring(u, v) < 4.2 ? say(NAMES.wall) : null; }

    // ---- a frame
    const corner = new T.Vector4(), rect = [0, 0, 0, 0], shown = new Set(), rectOf = (g, m) => {
        let x0 = 1, y0 = 1, x1 = -1, y1 = -1; for (let i = 0; i < 8; i++) { let x, z; const e = i & 1, f = i >> 1 & 1, y = i >> 2 ? g.y1 : g.y0; if (g.c) { const a = g.a * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), r = e ? g.r0 : g.r1, o = f ? g.half : -g.half; x = g.c.x + c * r - s * o; z = g.c.z + s * r + c * o; } else if (g.axis === 'x') { x = e ? g.w0 : g.w1; z = f ? g.a : g.b; } else { z = e ? g.w0 : g.w1; x = f ? g.a : g.b; } corner.set(OX + x, OY + y, OZ + z, 1).applyMatrix4(m); if (corner.w < 0.05) { rect[0] = rect[1] = -1; rect[2] = rect[3] = 1; return rect; } const u = corner.x / corner.w, v = corner.y / corner.w; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
        rect[0] = x0; rect[1] = y0; rect[2] = x1; rect[3] = y1; return rect; }, matrix = new T.Matrix4(), ALL = [...GATES, ...ROUND_GATES], back = new T.Vector3();
    const behind = (g, e) => { back.set(-e[8], -e[9], -e[10]); const x = g.c ? g.c.x + Math.cos(g.a * Math.PI / 180) * g.r1 : g.axis === 'x' ? (g.w0 + g.w1) / 2 : (g.a + g.b) / 2, z = g.c ? g.c.z + Math.sin(g.a * Math.PI / 180) * g.r1 : g.axis === 'x' ? (g.a + g.b) / 2 : (g.w0 + g.w1) / 2, y = (g.y0 + g.y1) / 2; return (OX + x - e[12]) * back.x + (OY + y - e[13]) * back.y + (OZ + z - e[14]) * back.z < -4.5; };
    function visit(cell, x0, y0, x1, y1, depth, from, e) { if (cell) shown.add(cell); if (depth > 5) return; for (const g of ALL) { if (g === from || !g.cells.includes(cell)) continue; const other = g.cells[g.cells[0] === cell ? 1 : 0]; if (!other || behind(g, e)) continue; const r = rectOf(g, matrix), a = Math.max(x0, r[0]), b = Math.max(y0, r[1]), c = Math.min(x1, r[2]), d = Math.min(y1, r[3]); if (a >= c || b >= d) continue; visit(other, a, b, c, d, depth + 1, g, e); } }
    let near0 = 0;
    function attach(renderer, camera) {
        const inside = view.now.on && view.now.w > 0, near = inside ? NEAR : near0; if (inside && !near0) near0 = camera.near; if (near && camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); } if (!inside) near0 = 0;
        if (inside) hide(); if (!stats.rooms) return; const e = camera.matrixWorld.elements, x = e[12] - OX, y = e[13] - OY, z = e[14] - OZ; camera.updateMatrixWorld(); matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); shown.clear(); if (hyp(x - 5, z - 40) < 130) visit(cellAt(x, y, z), -1, -1, 1, 1, 0, null, e); stats.triangles = 0; for (const r of rooms.values()) if (r.mesh) { r.mesh.visible = shown.has(r.id); if (r.mesh.visible) stats.triangles += r.triangles; } stats.drawn = [...shown];
        // The pass that draws the normals for the shade in corners knows another near plane: in here, where the shade is in the walls already, it sees nothing.
        if (inside && scene.overrideMaterial) { seen = camera.layers.mask; camera.layers.mask = 0; blind = camera; }
    }
    // The one who walks is not drawn while the camera is at his shoulder: in the narrow stairs it would look into his head.
    let own = null, hidden = null;
    function hide() { if (!player || !(view.now.d3 < 0.8)) return; if (!own?.parent) { own = null; const p = player.position; for (const o of scene.children) if (o.isGroup && o.visible && hyp(o.position.x - p.x, o.position.z - p.z) < 0.6 && Math.abs(o.position.y - p.y) < 1.6) { let skin = false; o.traverse(q => { if (q.isSkinnedMesh) skin = true; }); if (skin) { own = o; break; } } } if (own?.visible) { own.visible = false; hidden = own; } }
    let blind = null; const after = scene.onAfterRender; scene.onAfterRender = function (...a) { if (hidden) { hidden.visible = true; hidden = null; } if (blind) { blind.layers.mask = seen; blind = null; } after.apply(this, a); };
    function clampCamera(p, x, y, z, eye) {
        const foot = player && (!state || state.mode === 'FOOT'), dt = Math.min(0.1, clock); clock = 0; if (!foot || hyp(x - OX - 5, z - OZ - 40) > 48 || Math.abs(y - OY - 20) > 32) { view.now.on = false; view.now.w = 0; return hyp(x - OX, z - OZ - 40) < 60 ? clampBy(W, p, x, y, z) : false; }
        const look = view.place(p, x, y, z, player.position, dt); if (look && eye && view.now.w > 0) { eye.position.copy(p); eye.lookAt(look.x, look.y, look.z); } return true;
    }
    function update(x, z, u, v, dt, force) {
        clock += dt; const d = Math.min(hyp(x - CASTLE.x, z - CASTLE.z - 30), hyp(u - CASTLE.x, v - CASTLE.z - 30)); if (d > REACH.drop) { if (stats.rooms || worker) drop(); dropStones(); return; } if (d < REACH.load) load(d); put();
        if (d < 60) { const p = player && (!state || state.mode === 'FOOT') ? player.position : null; if (p) { stones(p.x, p.y, p.z, force); guard(); } else { stones(u, OY + 1, v, force); good.on = false; } } else if (stats.walls) dropStones();
    }
    return { addWalls, stats, group, view, update, attach, clampCamera, floorAt, placeAt, W, part: (g, lod) => ask(g.of ? 'outside' : 'part', { i: g.i, lod }), outside: [2, OUTSIDE, BOUNDS], liveBodies: () => [...bodies.values()].filter(b => b.on), dispose() { drop(); dropStones(); if (near0) near0 = 0; }, indoors: () => !!player && indoors(player.position.x - OX, player.position.y - OY, player.position.z - OZ), inside: id => rooms.get(id), device };
}
