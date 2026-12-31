// T-059 stage B (?places=1): what stands in the desert, as a part of ../index.js that comes and goes with it.
//
//   pieces   one for each item of plan.js, in three grades, in one buffer (../../tokyo/arena.js): what is solid and what is cut out, one draw each,
//            and a list of them for the shadow map. The far grade of all is always there.
//   movers   rotors of the turbines, the wheel of the windpump, tumbleweeds, cars: one instanced mesh a kind
//   pool     the water of the motel (../../fountains.js)
// Boxes that stop anybody go to the list of ../index.js; each counts only while the piece that shows it is there in its middle or near grade.
import { groundAt } from '../land.js';
import { WIND } from '../plan.js';
import { setFloors, yardAt } from './plan.js';
import { createMaterials, layerTexture, signTexture, lightMaterials, mirrorSky } from '../../westcoast/material.js';
import { geometry } from '../../westcoast/geo.js';
import { createArena, createBatch } from '../../tokyo/arena.js';
import { createFountains } from '../../fountains.js';
import { fleet, KINDS } from './traffic.js';
import { place as peopled, holds } from './people.js';

let seed = 5; const chance = () => (seed = Math.imul(seed, 48271) % 2147483647, (seed & 0xffffff) / 16777216);
const hyp = Math.hypot, HUB = [46.9, 3.4], PUMP = [9.15, 0.45];
// By profile: how far the near and the middle form reach, vertices and indices of the buffer, texels of layers and signs, share of the cars, tumbleweeds.
export const LEVELS = { PHONE_LOW: [22, 90, 190e3, 290e3, 128, 512, 0.6, 5], PHONE_MED: [46, 170, 320e3, 480e3, 256, 512, 1, 9], TABLET: [70, 260, 420e3, 680e3, 256, 1024, 1, 10], IGPU: [70, 260, 420e3, 680e3, 256, 1024, 1, 10], DESKTOP: [130, 480, 720e3, 1150e3, 256, 1024, 1, 14] };
const TONES = [0xe8dcc0, 0xa8322a, 0x3f7f8c, 0x2f4f7a, 0xd8b45a, 0x6a8a6c, 0xc86a34, 0x9aa4a8, 0x7a2f3a, 0x3a3e44, 0xb8c8c0, 0xd8d4c8];

// The solid material for things that are drawn many times and move: the texture sticks to the thing, the paint of a car has its own colour.
function moving(T, M) {
    const m = M.solid.clone(), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('places: the shared shader has changed: ' + a.slice(0, 50)); return s.replace(a, b); }; m.name = 'W2 places movers'; for (const k in M.solid.uniforms) m.uniforms[k] = M.solid.uniforms[k]; let v = M.solid.vertexShader;
    v = swap(v, '    vec3 at = position, side = normal;\n#endif', '    vec3 at = ( instanceMatrix * vec4( position, 1.0 ) ).xyz, side = mat3( instanceMatrix ) * normal;\n#endif'); v = swap(v, 'vTone = color.rgb;', 'vTone = color.rgb;\n#ifdef USE_INSTANCING_COLOR\n    if ( aMat.y > 7.5 && aMat.y < 8.5 && aMat.w < 60.0 ) vTone *= instanceColor;\n#endif\n');
    v = swap(v, 'vec3 a = abs( worldNormal );', 'vec3 a = abs( normal );'); v = swap(v, 'a.y > 0.7 ? vec2( worldPosition.x, - worldPosition.z ) : vec2( dot( worldPosition.xz, vec2( worldNormal.z, - worldNormal.x ) ), worldPosition.y )', 'a.y > 0.7 ? vec2( position.x, - position.z ) : vec2( dot( position.xz, vec2( normal.z, - normal.x ) ), position.y )'); m.vertexShader = v; m.fragmentShader = M.solid.fragmentShader; m.onBeforeRender = M.solid.onBeforeRender; return m;
}

export function installPlaces({ T, C, scene, physicsWorld, material, profile, device, low, sunVector, sunLight, bodyCap, sky, player, playing, vehicles, state: land, stats, addWalls, walls, wake, ground, near: boxes, crowd }) {
    const [FINE, ROUGH, VERTICES, INDICES, SIZE, SIGNS, SHARE, WEEDS] = LEVELS[profile] || LEVELS[device === 'PHONE' ? 'PHONE_MED' : device] || LEVELS.TABLET, AHEAD = [Math.min(30, 12 + FINE * 0.2), Math.min(70, 30 + ROUGH * 0.15)], WANT = [FINE, ROUGH], spent = stats.spent;
    const my = stats.places = { ready: false, pending: 0, overflow: 0, coarse: 0, vertices: 0, peakVertices: 0, peakIndices: 0, triangles: 0, ranges: 0, shade: 0, solids: 0, cars: 0, worker: true, loadMs: 0 };
    let kit = null, gen = 0, renderer = null, view = null, hemi = null, began = 0, clock = 0;

    // ---- jobs: a worker of its own for the pieces, another one that paints first
    let workers = [null, null], serial = 0, slow = [], current = null, jobs = null, sorry = false; const waiting = new Map(), here = w => { slow.push(w); }, stop = () => { workers.forEach(w => w && w.terminate()); workers = [null, null]; };
    function job(name, args, lane = 0) {
        if (!sorry && !workers[lane]) {
            try { const w = workers[lane] = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'desert places' }); w.onmessage = ({ data }) => { const q = waiting.get(data.id); if (!q) return; waiting.delete(data.id); if (data.error) { console.error('places job', data.error); here(q); } else q.done(data.value); }; w.onerror = e => { e.preventDefault?.(); stop(); sorry = true; my.worker = false; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; w.postMessage({ id: 0, job: 'start', args: { state: land() } }); }
            catch (_) { sorry = true; my.worker = false; }
        }
        return new Promise(done => { const q = { name, args, done }; if (workers[lane]) { const id = ++serial; waiting.set(id, q); workers[lane].postMessage({ id, job: name, args }); } else here(q); });
    }
    function slice(ms) {
        const t0 = performance.now(); while (slow.length || current) {
            if (!jobs) { if (jobs === null) { jobs = false; import('./jobs.js').then(m => { jobs = m.JOBS; }); } return; } if (!current) { const w = slow.shift(); current = { w, it: jobs[w.name](w.args || {}) }; }
            let r; try { r = current.it.next(); } catch (e) { console.error('places job', e); current = null; continue; } if (r.done) { current.w.done(r.value.value); current = null; } if (performance.now() - t0 > ms) return;
        }
    }

    // ---- loading. What runs between two yields of steps() is one slice of the main thread.
    let step = ''; async function build() { const mine = ++gen, it = steps(); for (let v; ;) { const t0 = performance.now(), r = it.next(v); spent(performance.now() - t0, 'places ' + step); if (r.done) return; v = await (r.value || new Promise(next => setTimeout(next, 4))); if (mine !== gen) return; } }
    const still = (m, name, order) => { m.name = 'W2 places ' + name; m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = order; kit.group.add(m); return m; };
    function* steps() {
        began = performance.now(); step = 'start'; const plan = job('plan', {}, 0), layers = job('layers', { size: SIZE }, 1), signs = job('signs', { size: SIGNS }, 1), glow = job('glow', {}, 0), shapes = ['rotor', 'wheel', 'weed', ...KINDS].map(kind => job('moving', { kind, near: !low }, 1)); yield;
        const P = yield plan; step = 'plan'; kit = { group: new T.Group(), plan: P, pieces: Array.from({ length: P.count }, (_, id) => ({ id, part: [null, null, null], ask: 0, late: 0, d: 1e9, b: null, solid: false })), far: [], done: [], asked: 0, arena: null, open: false, compiled: false, dirty: true, mats: null, textures: [], movers: {}, bodies: [], weeds: [] }; kit.group.name = 'W2 places'; setFloors(P.floors);
        const far = []; for (let i = 0; i < P.count; i += 24) far.push(job('pieces', { lod: 0, ids: kit.pieces.slice(i, i + 24).map(q => q.id) }, 0)); yield;
        { step = 'walls'; const L = []; let k = 0; P.own.forEach((n, id) => { for (let i = 0; i < n; i++, k += 7) { const w = Array.from(P.solids.subarray(k, k + 7)); w.of = kit.pieces[id]; L.push(w); } }); addWalls(L); my.solids = L.length; yield; }
        if (crowd) { step = 'people'; crowd.add('desert', peopled(P, walls(), i => kit?.fleet ? kit.fleet.go(i) : false)); yield; }
        step = 'materials'; const M = kit.mats = createMaterials(T, true, low, null), S = M.shared; kit.time = S.uTime; yield; step = 'layers'; const l = yield layers, tex = t => { kit.textures.push(t); return t; }, sharp = device === 'DESKTOP' ? 8 : low ? 1 : device === 'PHONE' ? 2 : 4; S.uLayers.value = tex(layerTexture(T, l, SIZE, sharp)); yield; const s = yield signs; step = 'signs'; S.uSigns.value = tex(signTexture(T, s, SIGNS, sharp)); yield;
        const g = yield glow; step = 'glow'; { const t = new T.DataTexture(g.data, g.w, g.h, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; S.uGlow.value = tex(t); S.uGlowAt.value.set(...g.at); ground(t, g.at); } yield;
        step = 'movers'; const mat = kit.moving = moving(T, M), counts = [P.mills.length, P.pumps.length, WEEDS, ...KINDS.map(() => 14)]; for (let i = 0; i < counts.length; i++) {
            const p = yield shapes[i], name = ['rotor', 'wheel', 'weed', ...KINDS][i], m = still(new T.InstancedMesh(geometry(T, p, new T.Sphere(new T.Vector3(), 1e5)), mat, counts[i]), name, -4); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; m.tris = p.index.length / 3; m.receiveShadow = true; m.castShadow = !low && i !== 2; m.customDepthMaterial = kit.depth ||= new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.setColorAt(0, new T.Color(1, 1, 1)); m.instanceColor.array.fill(1); m.instanceColor.setUsage(T.DynamicDrawUsage); for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) a.onUpload(function () { this.array = null; }); kit.movers[name] = m; yield;
        }
        kit.fleet = fleet(P.lanes, SHARE); kit.tones = TONES.map(c => new T.Color(c)); my.cars = kit.fleet.cars.length; yield;
        step = 'pool'; { const q = P.pool, features = [{ id: 'motel', kind: 'pool', x: q[0], y: q[1], z: q[2], ry: q[5], hx: q[3], hz: q[4], basin: q[6], lamp: 3, near: 60 }], data = yield job('water', { features, low }, 1); kit.water = createFountains(T, { shared: S, features, data, low, name: 'places', order: -1 }); S.uTime = kit.water.time; for (const m of kit.water.materials) m.fragmentShader = m.fragmentShader.replace('uNight * ( 0.55 + 1.6', 'uNight * ( 3.4 + 1.6');      // lamps in its walls
            for (const m of [M.solid, M.leaf, mat]) m.uniforms.uTime = S.uTime; for (const m of kit.water.meshes) { m.updateMatrixWorld(true); m.raycast = () => {}; kit.group.add(m); m.visible = false; } } yield;
        for (const q of far) for (const v of yield q) kit.far.push(v); kit.left = P.count; kit.loaded = true;
    }
    function open() {
        const gl = renderer.getContext(), M = kit.mats; if (!kit.arena) { kit.arena = createArena(T, gl, VERTICES, INDICES); return; } const g = kit.arena.geometry, n = kit.pieces.length;
        kit.solid = still(createBatch(T, g, M.solid, 'solid', n), 'solid', -8); kit.leaf = still(createBatch(T, g, M.leaf, 'leaf', n), 'leaf', -5); kit.solid.receiveShadow = kit.leaf.receiveShadow = true;
        kit.bulk = still(createBatch(T, g, kit.ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 'shade', n), 'shade', -7); kit.bulk.castShadow = true; kit.bulk.customDepthMaterial = M.depth; kit.bulk.ranges = 0; kit.bulk.onBeforeShadow = () => { kit.bulk._multiDrawCount = kit.bulk.ranges; }; kit.bulk.onBeforeRender = () => { kit.bulk._multiDrawCount = 0; };
        kit.open = true; scene.add(kit.group); if (renderer.compile) renderer.compile(kit.group, view, scene);
    }
    const linked = () => { for (const m of [kit.mats.solid, kit.mats.leaf, kit.moving, ...kit.water.materials]) { const p = renderer.properties?.get(m).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) return false; } return true; };

    // ---- which grade of each piece is wanted, asked for, put into the buffer, let go
    const outside = (b, x, z) => hyp(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[2] - z, 0, z - b[5]));
    const put = v => { const a = kit.arena.put(v.a); if (!a) return null; const b = kit.arena.put(v.b); if (!b) { kit.arena.drop(a); return null; } return [a, b]; };
    // Colliders of a piece follow its picture.
    function solid(q) { const on = !!(q.part[0] || q.part[1]); if (on !== q.solid) { q.solid = on; wake(); } }
    function release(q, l) { if (q.part[l]) { for (const p of q.part[l]) kit.arena.drop(p); q.part[l] = null; kit.dirty = true; solid(q); } }
    // Near what drives or walks, too: a camera may look at it from afar.
    function sweep(x, z, u, v) {
        let pending = kit.far.length + kit.done.length + kit.asked; for (const q of kit.pieces) { if (!q.b) continue; const d = q.d = Math.min(outside(q.b, x, z), outside(q.b, u, v)); for (let l = 1; l >= 0; l--) { if (q.part[l]) { if (d > WANT[l] + AHEAD[l] + 14) release(q, l); } else { if (l && d < WANT[1]) pending++; if (d < WANT[l] + AHEAD[l] && !(q.ask & 1 << l) && kit.asked < 14 && !(q.late > clock && (!l || d > WANT[1] * 0.6))) { q.ask |= 1 << l; kit.asked++; const mine = gen; job('pieces', { lod: 2 - l, ids: [q.id] }, l).then(([p]) => { if (mine !== gen) return; kit.asked--; kit.done.push([q, l, p]); }); if (d < WANT[l]) pending++; } } } } my.pending = pending;
    }
    // No room: the farthest piece that is drawn finely goes back to its middle grade. Walls stand from the middle grade on, so that one comes first:
    // for it a middle grade beyond its reach, kept only for the way back, goes too.
    function room(q, l) { let w = null, g = 0; for (const p of kit.pieces) { if (p === q || w && p.d <= w.d) continue; if (p.part[0] && p.part[1] && (l === 1 || p.d > q.d)) { w = p; g = 0; } else if (l === 1 && !p.part[0] && p.part[1] && p.d > WANT[1] && p.d > q.d) { w = p; g = 1; } } if (!w) return false; release(w, g); w.late = clock + (g ? 1.5 : 5); return true; }
    function upload(ms) {
        const t0 = performance.now(); let n = 0; while (kit.far.length && (n === 0 || performance.now() - t0 < ms)) { const v = kit.far.shift(), q = kit.pieces[v.id]; q.part[2] = put(v); if (!q.part[2]) my.overflow++; q.b = v.box[0] < 1e8 ? v.box.map((e, i) => e + (i < 3 ? -1 : 1)) : null; n++; kit.left--; kit.dirty = true; if (!kit.left) my.loadMs = performance.now() - began; }
        // The nearest of what has come first.
        if (kit.done.length > 1) kit.done.sort((a, b) => a[0].d - b[0].d); while (kit.done.length && (n === 0 || performance.now() - t0 < ms)) { const [q, l, v] = kit.done.shift(); q.ask &= ~(1 << l); n++; if (q.d > WANT[l] + AHEAD[l] + 14) continue; let p = put(v); for (let t = 0; !p && t < (l ? 60 : 12) && room(q, l); t++) p = put(v); if (!p) { if (l) my.overflow++; else my.coarse++; q.late = clock + (l ? 0.5 : 5); continue; } q.part[l] = p; for (let e = 0; e < 3; e++) { q.b[e] = Math.min(q.b[e], v.box[e] - 1); q.b[e + 3] = Math.max(q.b[e + 3], v.box[e + 3] + 1); } kit.dirty = true; solid(q); }
        my.vertices = kit.arena.V.used; my.peakVertices = Math.max(my.peakVertices, my.vertices); my.peakIndices = Math.max(my.peakIndices, kit.arena.I.used);
    }

    // ---- what moves
    const place = (a, o, x, y, z, ry, tilt = 0, k = 1) => { const c = Math.cos(ry), s = Math.sin(ry), e = Math.cos(tilt), f = Math.sin(tilt); a[o] = c * k; a[o + 1] = 0; a[o + 2] = -s * k; a[o + 3] = 0; a[o + 4] = -s * f * k; a[o + 5] = e * k; a[o + 6] = -c * f * k; a[o + 7] = 0; a[o + 8] = s * e * k; a[o + 9] = f * k; a[o + 10] = c * e * k; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; };      // turned by ry, nose up by tilt
    const spinAt = (a, o, x, y, z, ry, t) => { const c = Math.cos(ry), s = Math.sin(ry), e = Math.cos(t), f = Math.sin(t); a[o] = c * e; a[o + 1] = f; a[o + 2] = -s * e; a[o + 3] = 0; a[o + 4] = -c * f; a[o + 5] = e; a[o + 6] = s * f; a[o + 7] = 0; a[o + 8] = s; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; };      // turned about its own axis z by t, then by ry
    let sees = null; const box6 = new Float64Array(6), inView = (x, y, z, r) => { box6[0] = x - r; box6[1] = y - r; box6[2] = z - r; box6[3] = x + r; box6[4] = y + r; box6[5] = z + r; return !sees || sees(box6); }, done = (m, n) => { m.count = n; m.visible = n > 0 && !kit.quiet; m.instanceMatrix.needsUpdate = true; };
    let angle = 0; const stops = Array.from({ length: 5 }, () => [0, 0, 0, 0]), who = { x: 0, z: 0 }, used = [0, 0, 0];
    function movers(dt, eye, gust) {
        angle = (angle + dt * (0.75 + 0.5 * gust)) % (Math.PI * 2); for (const [name, list, up, out, rate, far] of SPINS) { const m = kit.movers[name], L = kit.plan[list]; let n = 0; for (let i = 0; i < L.length; i++) { const [x, y, z, ry] = L[i], X = x + Math.sin(ry) * out, Z = z + Math.cos(ry) * out; if (hyp(X - eye.x, Z - eye.z) > far || !inView(X, y + up, Z, up > 20 ? 20 : 2)) continue; spinAt(m.instanceMatrix.array, n++ * 16, X, y + up, Z, ry, angle * rate + i * 0.9); } done(m, n); }
        // They stop for the player on foot and for real cars on the road.
        const p = player?.position, walking = playing?.mode !== 'CAR'; let n = 0; if (p && walking) { const o = stops[n++]; o[0] = p.x; o[1] = p.z; o[2] = 0.5; o[3] = 1; } if (vehicles) for (let i = 0; i < vehicles.length && n < stops.length; i++) { const c = vehicles[i].chassisBody; if (!c || Math.abs(c.position.x - eye.x) + Math.abs(c.position.z - eye.z) > 260) continue; const o = stops[n++]; o[0] = c.position.x; o[1] = c.position.z; o[2] = 2.2; o[3] = 1; } while (n < stops.length) stops[n++][3] = 0;
        kit.fleet.step(Math.min(dt, 0.1), stops); used[0] = used[1] = used[2] = 0; for (const c of kit.fleet.cars) { if (hyp(c.x - eye.x, c.z - eye.z) > 430 || !inView(c.x, c.y + 1, c.z, 3)) continue; const m = kit.movers[KINDS[c.kind]]; if (used[c.kind] >= 14) continue; const n = used[c.kind]++; place(m.instanceMatrix.array, n * 16, c.x, c.y + 0.02, c.z, c.ry, c.pitch); const t = kit.tones[c.tone], a = m.instanceColor.array; a[n * 3] = t.r; a[n * 3 + 1] = t.g; a[n * 3 + 2] = t.b; } KINDS.forEach((k, i) => { const m = kit.movers[k]; m.instanceColor.needsUpdate = true; done(m, used[i]); });
        solidCars(); weeds(dt, eye, gust);
    }
    const SPINS = [['rotor', 'mills', HUB[0], HUB[1], 1, 1500], ['wheel', 'pumps', PUMP[0], PUMP[1], 2.6, 260]];
    // The moving cars next to the player or to the driven car are bodies as well: what one sees is what one meets.
    const POOL = 3, NEAR = 24; let order = [];
    function solidCars() {
        const p = who; order.length = 0; for (const c of kit.fleet.cars) { const d = hyp(c.x - p.x, c.z - p.z); if (d < NEAR) { c.far = d; order.push(c); } } order.sort((a, b) => a.far - b.far); for (let i = 0; i < POOL; i++) {
            const c = order[i]; let b = kit.bodies[i]; if (!c) { if (b?.on) { physicsWorld.removeBody(b); b.on = false; if (bodyCap) bodyCap.live--; } continue; } if (!b) { b = kit.bodies[i] = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: material || undefined }); b.addShape(new C.Box(new C.Vec3(0.95, 0.62, 2.4))); b.desert = true; b.on = false; }
            if (!b.on) { if (bodyCap && bodyCap.live >= bodyCap.max) continue; physicsWorld.addBody(b); b.on = true; if (bodyCap) bodyCap.live++; } b.position.set(c.x, c.y + 0.8, c.z); b.quaternion.setFromAxisAngle(UP, c.ry); b.velocity.set(Math.sin(c.ry) * c.v, 0, Math.cos(c.ry) * c.v); b.cityBlock = undefined; b.aabbNeedsUpdate = true;
        }
    }
    const UP = new C.Vec3(0, 1, 0);
    // Balls of twigs that the wind rolls along, in hops; they come from upwind, out of sight, and go round no house: one that meets a wall starts anew.
    function weeds(dt, eye, gust) {
        const m = kit.movers.weed, L = kit.weeds; let n = 0; while (L.length < WEEDS) L.push({ x: 1e9, z: 0, s: 0, r: 0.8 + 0.5 * ((L.length * 37 % 11) / 11), y: 0, h: 0, v: 0, t: 0 }); for (let i = 0; i < WEEDS; i++) {
            const w = L[i], dx = w.x - eye.x, dz = w.z - eye.z, along = dx * WIND[0] + dz * WIND[1]; if (Math.abs(dx) + Math.abs(dz) > 190 || along > 110) { const side = (chance() - 0.5) * 150, back = w.x > 1e8 ? chance() * 160 - 80 : 60 + chance() * 40; w.x = eye.x - WIND[0] * back - WIND[1] * side; w.z = eye.z - WIND[1] * back + WIND[0] * side; w.h = 0; w.v = 0; w.s = 0; w.t = chance() * 6; if (blocked(w.x, w.z)) { w.x = 1e7; continue; } }
            const f = (0.4 + gust) * 4.6 * (0.7 + 0.6 * ((i * 29 % 17) / 17)); w.t += dt; const wob = Math.sin(w.t * 0.7 + i) * 0.9, vx = WIND[0] * f - WIND[1] * wob, vz = WIND[1] * f + WIND[0] * wob; w.x += vx * dt; w.z += vz * dt; if (blocked(w.x, w.z)) { w.x = 1e7; continue; } const base = groundOf(w.x, w.z); w.v -= 9.8 * dt; w.h += w.v * dt; if (w.h <= 0) { w.h = 0; w.v = 1.2 + 2.2 * gust * Math.abs(Math.sin(w.t * 1.7 + i * 2)); } w.s = Math.min(1, w.s + dt * 0.8); const r = 0.5 * w.r * w.s; if (!inView(w.x, base + r + w.h, w.z, 1)) continue; const ry = Math.atan2(vx, vz), a = m.instanceMatrix.array; place(a, n * 16, w.x, base + r * 0.9 + w.h, w.z, ry, -w.t * f / 0.55, w.r * w.s); n++;
        } done(m, n);
    }
    const groundOf = (x, z) => groundAt(x, z), blocked = (x, z) => { if (!Number.isFinite(x) || Math.abs(x) > 1e6) return true; const h = yardAt(x, z); if (h.e < 3) return true; for (const w of boxes()) { const c = Math.cos(w[4]), s = Math.sin(w[4]), dx = x - w[0], dz = z - w[1]; if (Math.abs(dx * c - dz * s) < w[2] + 0.6 && Math.abs(dx * s + dz * c) < w[3] + 0.6) return true; } return false; };

    // ---- the lists of a frame
    const partFor = (q, d) => d < FINE && q.part[0] || d < ROUGH && q.part[1] || q.part[1] || q.part[0] || q.part[2];
    function lists(eye, see) { const { solid: K, leaf: L } = kit; K.begin(); L.begin(); for (const q of kit.pieces) { if (!q.b || !see(q.b)) continue; const d = outside(q.b, eye.x, eye.z), p = partFor(q, d); if (p) { K.add(p[0].i, p[0].m, d); L.add(p[1].i, p[1].m, d); } } K.end(); L.end(); K.visible = K._multiDrawCount > 0; L.visible = L._multiDrawCount > 0; my.triangles = K.triangles + L.triangles; my.ranges = K._multiDrawCount + L._multiDrawCount; }
    const cast = { on: false, x: 0, z: 0, u: 0, v: 0 }; let shadeDirty = true;
    function shades() {
        const V = kit.mats.shared.uSunDir.value, on = !!(sunLight && sunLight.castShadow && sunLight.visible && V.y > 0.03 && !(device === 'PHONE' && kit.mats.shared.uNight.value > 0.6)), at = on ? sunLight.target.position : V; if (!shadeDirty && on === cast.on && Math.abs(at.x - cast.x) + Math.abs(at.z - cast.z) < 3 && Math.abs(V.x - cast.u) + Math.abs(V.z - cast.v) < 0.004) return;
        shadeDirty = false; cast.on = on; cast.x = at.x; cast.z = at.z; cast.u = V.x; cast.v = V.z; const s = kit.bulk; s.begin(); if (on) { const half = (sunLight.shadow.camera.right || 70) + 5, tx = at.x, tz = at.z, l = hyp(V.x, V.z) || 1, ux = V.x / l, uz = V.z / l; for (const q of kit.pieces) { const b = q.b, p = q.part[1] || q.part[2]; if (!b || !p) continue; const long = Math.min(90, (b[4] - b[1]) * l / V.y), x0 = b[0] - half, x1 = b[3] + half, z0 = b[2] - half, z1 = b[5] + half; if (tx > x0 - Math.max(0, ux) * long && tx < x1 + Math.max(0, -ux) * long && tz > z0 - Math.max(0, uz) * long && tz < z1 + Math.max(0, -uz) * long) s.add(p[0].i, p[0].m, q.id); } } s.end(false); s.ranges = s._multiDrawCount; s.visible = s.ranges > 0; my.shade = s.triangles;
    }
        return {
        start: () => build().catch(e => { console.error('places', e); }), stats: my, levels: [FINE, ROUGH], get kit() { return kit; }, get group() { return kit?.group; }, get plan() { return kit?.plan; }, get settled() { return my.ready && !my.pending; },
        // A frame of the game: x, z the player, u, v the car.
        update(dt, x, z, u, v, force) {
            if (slow.length || current) slice(3); if (!kit?.loaded || force || !renderer) return; clock += dt; kit.water.tick(dt); const car = playing?.mode === 'CAR'; who.x = car ? u : x; who.z = car ? v : z; const S = kit.mats.shared; lightMaterials(S, sunVector, sunLight, hemi || (hemi = scene.children.find(o => o.isHemisphereLight)), scene.fog); if (sky) mirrorSky(S, sky);
            if (!kit.open) open(); else if (kit.compiled || linked()) { kit.compiled = true; const e = view.position; upload(my.ready ? 1.4 : 3); sweep(e.x, e.z, u, v); if (!kit.left && !my.pending) my.ready = true; kit.water.update(e.x, e.z); for (const m of kit.water.meshes) m.visible = !kit.left && !kit.quiet; movers(dt, e, stats.gust); }
        },
        attach(r, camera, see, moved) { renderer = r; view = camera; sees = see; if (!kit?.open || !kit.compiled) return; if (moved || kit.dirty) { lists(camera.position, see); shadeDirty ||= kit.dirty; kit.dirty = false; } shades(); },
        holds,
        zebra: i => kit?.fleet ? kit.fleet.go(i) : false,
        quiet(on) { if (kit) { kit.quiet = on; if (on) for (const k in kit.movers) kit.movers[k].visible = false; } },
        dispose() {
            gen++; waiting.clear(); slow = []; current = null; stop(); if (jobs) import('./jobs.js').then(m => { if (!kit) m.forgetPlaces(); }); setFloors(null); if (kit) { for (const b of kit.bodies) if (b?.on) { physicsWorld.removeBody(b); if (bodyCap) bodyCap.live--; } scene.remove(kit.group); kit.arena?.dispose(); for (const k in kit.movers) { kit.movers[k].geometry.dispose(); kit.movers[k].dispose(); } kit.water?.dispose(); for (const m of kit.water?.materials || []) m.dispose(); for (const t of kit.textures) t.dispose(); if (kit.mats) for (const k in kit.mats) if (kit.mats[k]?.isMaterial) kit.mats[k].dispose(); for (const m of [kit.moving, kit.ghost, kit.depth]) m?.dispose(); kit = null; } my.ready = false; my.pending = 0; my.triangles = my.vertices = 0;
        }
    };
}
