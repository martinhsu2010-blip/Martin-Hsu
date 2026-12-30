// T-057 stage C (?palace=1): the halls inside the castle as part of the mountain (../index.js), loaded only with that flag.
//
//   rooms      one mesh each, built in a worker when one comes near, put on the GPU one a frame
//   a frame    draws the room of the camera and those one sees from it through open doors (cells and doors of plan.js)
//   bodies     walls, columns, furniture and railings near the walker and at his height; floors come from plan.js
//   view.js    the camera
import { CELLS, GATES, ROUND_GATES, NAMES, FILES, ROOMS, WINDOWS, LUSTRES, TOWER_LAMPS, TURRET_LAMPS, MIRROR, ROUND, THRONE, LIBRARY, SET, G, V, OX, OZ, OY, T as TERRACE, TOWER, floorAt, solids, cellAt, air } from './plan.js';
import { CASTLE, WARD } from '../summit.js';
import { NAMES as OUTSIDE, BOUNDS } from './outside.js';
import { createView, addWalls, indoors, NEAR } from './view.js';
import { clampCamera as clampBy } from '../walls.js';
import { LID } from './lid.js';
import { createPaint, sheet, WINDOWS as PANES } from './paint.js';
export { FILES, floorAt };

const hyp = Math.hypot, REACH = { load: 170, drop: 300, walls: 6.5, most: 70 };
export function createPalace({ T, C, physicsWorld, material, bodyCap, player, state, device, low, scene, say, showBanner = null, audio = null, bare = false }) {
    const stats = { ready: false, linked: false, rooms: 0, get drawn() { return [...shown]; }, away: 0, triangles: 0, walls: 0, guard: 0, dropped: 0, mirrors: 0, chests: 0, hushed: 0, bodiesMade: 0, uploads: 0, worstUploadMs: 0, vertices: 0 }, group = new T.Group(), view = createView(); group.name = 'W2 palace'; group.matrixAutoUpdate = false;
    let worker = null, broken = false, serial = 0, jobs = null, live = 0, clock = 0, seen = 0; const waiting = new Map();
    function ask(name, args) {
        if (!worker && !broken) try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'palace' }); worker.onmessage = ({ data }) => { const q = waiting.get(data.id); waiting.delete(data.id); if (!q) return; if (data.error) { console.error('palace', data.error); q.done(null); } else q.done(data.value); }; worker.onerror = e => { e.preventDefault?.(); worker.terminate(); worker = null; broken = true; const all = [...waiting.values()]; waiting.clear(); all.forEach(here); }; } catch (_) { broken = true; }
        return new Promise(done => { const q = { name, args, done }; if (worker) { waiting.set(++serial, q); worker.postMessage({ id: serial, job: name, args }); } else here(q); });
    }
    // Without a worker: here, one job after the other.
    let chain = Promise.resolve(); const here = q => { chain = chain.then(async () => { jobs ||= (await import('./jobs.js')).JOBS; q.done(jobs[q.name](q.args)); await new Promise(r => setTimeout(r, 8)); }).catch(e => { console.error('palace', e); q.done(null); }); };

    // ---- rooms
    // quality: 3 desktop, 2 tablet, 1 phone, 0 a slow phone. Grade of the rooms, sizes of the sheets, share of the screen the floor mirrors.
    const quality = low ? 0 : device === 'PHONE' ? 1 : device === 'DESKTOP' ? 3 : 2, GRADE = [2, 1, 1, 0][quality], SHEETS = [[512, 512], [1024, 512], [1024, 1024], [2048, 1024]][quality], GLASSY = bare ? 0 : [0, 0, 0.5, 0.6][quality], LIST = bare ? CELLS : [...CELLS, 'terrace', 'lid terrace', 'lid library'];
    const rooms = new Map(LIST.map(id => [id, { id, mesh: null, asked: false }])), ready = []; let paint = null, skin = null, sheets = null, linked = false;
    function geometry(b) {
        const g = new T.BufferGeometry(), n = b.n, put = (name, A, size, k, count, norm) => g.setAttribute(name, new T.BufferAttribute(new A(b.data, n * k, n * count), size, norm));
        if (b.groups) { put('position', Float32Array, 3, 0, 3); put('uv', Float32Array, 2, 12, 2); put('normal', Int8Array, 4, 20, 4, true); put('color', Uint8Array, 4, 24, 4, true); put('aMat', Uint8Array, 4, 28, 4); b.groups.forEach(([, from, count], i) => g.addGroup(from, count, i)); }
        else { const F = new T.InterleavedBuffer(new Float32Array(b.data, 0, n * 8), 8), I8 = new T.InterleavedBuffer(new Int8Array(b.data, 0, n * 32), 32), U8 = new T.InterleavedBuffer(new Uint8Array(b.data, 0, n * 32), 32), A = T.InterleavedBufferAttribute; g.setAttribute('position', new A(F, 3, 0)); g.setAttribute('normal', new A(I8, 4, 12, true)); g.setAttribute('color', new A(U8, 4, 16, true)); }
        g.setIndex(new T.BufferAttribute(new Uint32Array(b.data, n * 32, b.m), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); return g;
    }
    const plainPaint = () => new T.ShaderMaterial({ name: 'W2 palace bare', vertexColors: true, vertexShader: 'varying vec3 vN, vC; void main() { vN = normal; vC = color.rgb; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'varying vec3 vN, vC; void main() { vec3 n = normalize( vN ); gl_FragColor = vec4( vC * vC * ( 0.62 + 0.24 * n.y + 0.16 * n.x + 0.1 * n.z ), 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    // What the shader knows of a room: its box, windows, lamps, the pattern under its lustre.
    function look(id) {
        const of = id === 'lid library' ? 'library' : id.endsWith('terrace') ? 'terrace' : id, R = ROOMS[of], v3 = (x, y, z) => ({ value: new T.Vector3(x, y, z) }), v4 = (...a) => ({ value: new T.Vector4(...a) }), lamps = (LUSTRES[of] || []).map(l => [l[0], l[1] + l[3] * 0.75, l[2], l[3]]); if (of === 'tower') lamps.push(...TOWER_LAMPS.slice(0, 3).map(l => [...l.slice(0, 3), 0.3])); if (of === 'turret') lamps.push(...TURRET_LAMPS.slice(0, 3).map(l => [...l.slice(0, 3), 0.3])); while (lamps.length < 3) lamps.push([0, 0, 0, 0]);
        if (!R) return { open: true, uBox0: v3(-60, TERRACE - 1, -60), uBox1: v3(60, 90, 90), uLamps: { value: lamps.map(l => new T.Vector4(...l)) }, uWin: { value: Array.from({ length: PANES }, () => new T.Vector4()) }, uSide: { value: [0, 0, 0, 0] }, uMed: v4(0, 0, 0, 0), uRows: v4(90, 91, 90, 91), uBays: v4(0, 60, 0, 60) };
        const box = R.r ? [R.x - R.r, 0, R.z - R.r, R.x + R.r, R.y1, R.z + R.r] : [R.x0, id === 'steps' || id === 'view' ? V : R.y0, R.z0, R.x1, of === 'library' ? LIBRARY.crown : of === 'throne' ? R.y1 + THRONE.nave * 0.8 : R.y1, R.z1], W = WINDOWS[of] || [], list = [], side = 'EWSN'.split('').map(k => { for (const w of W) if (w.side === k) list.push(new T.Vector4(w.s, w.y, w.w / 2, w.h)); return list.length; }); while (list.length < PANES) list.push(new T.Vector4()); if (list.length > PANES) throw new Error('palace windows');
        const star = of === 'hall' ? [ROUND.x, ROUND.z, ROUND.star, 1] : of === 'throne' ? [THRONE.cx, 48.9, 2.5, 1] : [0, 0, 0, 0], [rows, bays] = MIRROR[of]; return { gallery: of === 'hall', uBox0: v3(...box.slice(0, 3)), uBox1: v3(...box.slice(3)), uLamps: { value: lamps.slice(0, 3).map(l => new T.Vector4(...l)) }, uWin: { value: list }, uSide: { value: side }, uMed: v4(...star), uRows: v4(...rows), uBays: v4(...bays) };
    }
    function open() { if (bare) paint = plainPaint(); else { skin = createPaint(T, quality); paint = true; } group.position.set(bare ? 0 : OX, bare ? 0 : OY, bare ? 0 : OZ); group.updateMatrix(); group.matrixWorldNeedsUpdate = true; scene.add(group); }
    function load() {
        if (!bare && !sheets) { sheets = []; const mine = live, more = (job, size, key, o) => ask(job, { size }).then(d => { if (d && mine === live) ready.unshift([null, d, key, o]); }); more('clouds', 256, 'uNoise', { repeat: true, anisotropy: quality > 1 ? 4 : 1 }); more('relief', SHEETS[0], 'uRelief', { anisotropy: [1, 2, 8, 8][quality] }); more('pictures', SHEETS[1], 'uPictures', { anisotropy: [1, 2, 4, 4][quality] }); }
        for (const r of rooms.values()) if (!r.asked) { r.asked = true; const mine = live; ask('room', { id: r.id, lod: bare ? low ? 1 : 0 : GRADE, bare }).then(b => { if (b && mine === live) ready.push([r, b]); }); }
    }
    function put() {
        const e = ready.shift(); if (!e) return; const t = performance.now(), [r, b, key, o] = e; if (!paint) open();
        if (!r) { const q = sheet(T, b, o); skin.S[key].value = q; sheets.push(q); if (canvas) canvas.initTexture(q); }
        else {
            r.mesh = new T.Mesh(geometry(b), bare ? paint : r.paint = skin.make(look(r.id), b.groups.map(q => q[0]))); Object.assign(r.mesh, { name: 'W2 palace ' + r.id, matrixAutoUpdate: false, frustumCulled: false, visible: false, renderOrder: -9 }); r.mesh.raycast = () => {}; r.triangles = b.m / 3; stats.vertices += b.n; stats.rooms++;
            if (r.id.startsWith('lid')) hang(r); group.add(r.mesh); r.mesh.updateMatrixWorld(true);
        }
        stats.uploads++; stats.ready = stats.rooms === LIST.length && (bare || sheets.length === 3); stats.worstUploadMs = Math.max(stats.worstUploadMs, performance.now() - t);
    }
    // The program is made off the frame, before anything of it is shown.
    function link(camera) { if (linked || !canvas || !stats.ready) return linked; if (bare) return linked = true; if (!r0) { r0 = true; for (const r of rooms.values()) r.mesh.visible = true; canvas.compile(group, camera, scene); for (const r of rooms.values()) r.mesh.visible = false; return false; } for (const r of rooms.values()) for (const m of r.paint) { const p = canvas.properties?.get(m).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) return false; }
        // Then their points go to the graphics card, PIECE bytes in a frame: three.js sees the room, places and colours first (the program depends on them), the faces
        // last, and draws nothing of it.
        if (scene.overrideMaterial) return false; if (rest.length) { for (let sent = 0; rest.length && (!sent || sent + rest[0][1].array.byteLength <= PIECE); rest.shift()) { const [name, a] = rest[0]; if (name) warm.mesh.geometry.setAttribute(name, a); else warm.mesh.geometry.setIndex(a); sent += a.array.byteLength; } return false; }
        if (warm) { warm.mesh.visible = false; warm.mesh.geometry.setDrawRange(0, Infinity); } warm = null; for (const r of rooms.values()) if (!r.warm) { warm = r; r.warm = r.mesh.visible = true; const g = r.mesh.geometry; g.setDrawRange(0, 0); for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'color') { rest.push([name, g.attributes[name]]); g.deleteAttribute(name); } rest.push(['', g.index]); g.setIndex(null); return false; }
        return linked = stats.linked = true; }
    let canvas = null, r0 = false, warm = null; const rest = [], PIECE = 3e6;
    function drop() { live++; ready.length = 0; for (const r of rooms.values()) { r.asked = r.warm = false; if (r.mesh) { group.remove(r.mesh); r.mesh.geometry.dispose(); if (r.paint) for (const m of r.paint) m.dispose(); r.mesh = r.paint = null; } } if (paint) { scene.remove(group); if (bare) paint.dispose(); paint = skin = null; } if (sheets) { for (const t of sheets) t.dispose(); sheets = null; } if (glass) { glass.dispose(); glass = null; } linked = r0 = stats.linked = false; warm = null; rest.length = 0; if (worker) { worker.terminate(); worker = null; waiting.clear(); } stats.rooms = stats.vertices = 0; stats.ready = false; }

    // ---- light: by day what comes from the sky, by night the candles. The eye gets used to a room: exposure is taken out again.
    const white = new T.Vector3(), lum = c => c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
    function shine(S) {
        if (!skin || !S) return; const u = skin.S, e = 1 / Math.max(0.05, canvas.toneMappingExposure), sky = S.uSky.value, sun = S.uSunCol.value, n = S.uNight.value, day = Math.min(1, Math.max(0, (lum(sky) + lum(sun) * 0.35) / e / 1.0)) * (1 - 0.9 * n), k = Math.max(lum(sky), 1e-4); stats.day = day;
        white.set(sky.r / k, sky.g / k, sky.b / k).lerp(back.set(1.07, 1, 0.89), 0.85); u.uDay.value.copy(white).multiplyScalar(e * (0.05 + 1.0 * day)); u.uSkyIn.value.set(S.uHorizon.value.r, S.uHorizon.value.g, S.uHorizon.value.b).multiplyScalar(1.2); u.uLampC.value.set(1.0, 0.85, 0.64).multiplyScalar(e * (0.40 + 0.76 * n)); u.uSunL.value.copy(S.uSunDir.value).normalize(); u.uSunC.value.set(sun.r, sun.g, sun.b).multiplyScalar(n > 0.6 || S.uSunDir.value.y < 0.03 ? 0 : 1.1); u.uTime.value = S.uTime.value; const p = player?.position; if (p) u.uFoot.value.set(p.x - OX, p.y - OY - 1.22, p.z - OZ, !state || state.mode === 'FOOT' ? 1 : 0);
    }
    // ---- the polished floors: the rooms once more, upside down below their floor, at a part of the size, by the same camera.
    let glass = null; const size = new T.Vector2(), flip = new T.Matrix4(), keep = new T.Color(), FLOORS = { hall: G, banquet: G, throne: G, passage: G, view: V };
    function mirror(camera, cell, y) {
        const u = skin.S; u.uMirrorOn.value = 0; const h = FLOORS[cell]; if (!GLASSY || h === undefined || y < h + 0.2) return; canvas.getDrawingBufferSize(size); const target = canvas.getRenderTarget(); if (target) size.set(target.width, target.height); const w = Math.round(size.x * GLASSY), q = Math.round(size.y * GLASSY); if (!glass) glass = new T.WebGLRenderTarget(w, q, { type: T.HalfFloatType, generateMipmaps: false }); else if (glass.width !== w || glass.height !== q) glass.setSize(w, q);
        flip.makeTranslation(OX, OY + 2 * h, OZ); flip.elements[5] = -1; const list = []; for (const r of rooms.values()) if (r.mesh?.visible) { list.push(r); r.mesh.matrixWorld.multiplyMatrices(flip, r.mesh.matrix); } const eye = u.uEye.value.y; u.uEye.value.y = 2 * h - eye; u.uPlane.value = h; u.uFlip.value = 1; u.uMirror.value = null; const auto = scene.matrixWorldAutoUpdate, a = canvas.getClearAlpha(), clear = canvas.autoClear, shadow = canvas.shadowMap.autoUpdate; canvas.getClearColor(keep); const c = u.uSkyIn.value; canvas.setRenderTarget(glass); tint.setRGB(Math.min(1, c.x), Math.min(1, c.y), Math.min(1, c.z)); canvas.setClearColor(tint, 1); canvas.shadowMap.autoUpdate = false; canvas.autoClear = true; group.matrixWorldAutoUpdate = false; group.visible = true; canvas.clear(); canvas.render(group, camera); canvas.setRenderTarget(target); canvas.setClearColor(keep, a); canvas.autoClear = clear; canvas.shadowMap.autoUpdate = shadow; void auto;
        for (const r of list) r.mesh.matrixWorld.multiplyMatrices(group.matrixWorld, r.mesh.matrix); u.uEye.value.y = eye; u.uFlip.value = 0; u.uMirror.value = glass.texture; u.uMirrorOn.value = 1; u.uScreen.value.copy(size); stats.mirrors++;
    }
    const tint = new T.Color();

    // ---- the two chests: whoever comes up to one opens it. What is in it is his once; the save of the game remembers which are open.
    const chests = [['terrace', SET.terrace[0]], ['library', SET.library.find(q => q[0] === 'chest')]].map(([id, q]) => ({ id, x: q[1], z: q[2], yaw: q[3], y: q[4], lid: null, open: 0, wide: -1 })), saved = () => globalThis.__VH?.SAVE, taken = id => !!saved()?.palaceChests?.[id];
    function hang(r) { const c = chests.find(c => r.id === 'lid ' + c.id); c.lid = r.mesh; c.wide = -1; if (taken(c.id)) c.open = 1; }
    const hinge = new T.Matrix4(), turnBy = new T.Matrix4(), PRIZE = 5000;
    function treasure(dt) {
        const p = player && (!state || state.mode === 'FOOT') ? player.position : null; for (const c of chests) {
            if (!c.lid) continue; if (p && !c.open && hyp(p.x - OX - c.x, p.z - OZ - c.z) < 1.9 && Math.abs(p.y - OY - 1.22 - c.y) < 1) {
                c.open = 1e-3; stats.chests++; const S = saved(); if (!taken(c.id)) { if (state) state.cash += PRIZE; if (S) { (S.palaceChests ||= {})[c.id] = 1; S.cash = state?.cash ?? S.cash; try { localStorage.setItem(globalThis.__VH_W2_ACTIVE ? 'vh_save_w2' : 'vh_save', JSON.stringify(S)); } catch (_) { /* no store */ } } const hud = document.getElementById('hud-cash'); if (hud && state) hud.textContent = state.cash.toLocaleString(); showBanner?.(() => say(['Treasure chest', '寶箱']), () => say(NAMES[c.id]) + '  +$' + PRIZE.toLocaleString('en-US')); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => audio?.tone?.(f, 0.28, 'triangle', 0.05), i * 110)); }
            }
            if (c.open && c.open < 1) c.open = Math.min(1, c.open + dt * 1.3); if (c.wide === c.open) continue; c.wide = c.open; const e = c.open * c.open * (3 - 2 * c.open), s = Math.sin(c.yaw), k = Math.cos(c.yaw), hx = c.x + LID.z * s, hz = c.z + LID.z * k, hy = c.y + LID.y;
            hinge.makeTranslation(hx, hy, hz).multiply(turnBy.makeRotationAxis(axis.set(k, 0, -s), -1.9 * e)).multiply(turnBy.makeTranslation(-hx, -hy, -hz)); c.lid.matrix.copy(hinge); c.lid.matrixWorldNeedsUpdate = true;
        }
    }
    const axis = new T.Vector3();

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

    // Nobody sounds a car's horn in here: the button of the horn does nothing for one on foot in the halls.
    globalThis.addEventListener?.('click', e => { if (player && (!state || state.mode === 'FOOT') && group.parent && stats.rooms && e.target?.closest?.('#btn-horn') && indoors(player.position.x - OX, player.position.y - OY, player.position.z - OZ)) { e.stopImmediatePropagation(); stats.hushed++; } }, true);

    // ---- a frame
    // The rectangle a door or window fills in the picture; what lies behind the camera is cut off at its plane first.
    const corner = new T.Vector4(), rect = [0, 0, 0, 0], shown = new Set(), box8 = new Float64Array(32), CUT = 0.05, grow = (x, y, w) => { const u = x / w, v = y / w; if (u < rect[0]) rect[0] = u; if (v < rect[1]) rect[1] = v; if (u > rect[2]) rect[2] = u; if (v > rect[3]) rect[3] = v; }, rectOf = (g, m) => {
        rect[0] = rect[1] = 1e9; rect[2] = rect[3] = -1e9; for (let i = 0; i < 8; i++) { let x, z; const e = i & 1, f = i >> 1 & 1, y = i >> 2 ? g.y1 : g.y0; if (g.c) { const a = g.a * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), r = e ? g.r0 : g.r1, o = f ? g.half : -g.half; x = g.c.x + c * r - s * o; z = g.c.z + s * r + c * o; } else if (g.axis === 'x') { x = e ? g.w0 : g.w1; z = f ? g.a : g.b; } else { z = e ? g.w0 : g.w1; x = f ? g.a : g.b; } corner.set(OX + x, OY + y, OZ + z, 1).applyMatrix4(m); box8[i * 4] = corner.x; box8[i * 4 + 1] = corner.y; box8[i * 4 + 3] = corner.w; if (corner.w >= CUT) grow(corner.x, corner.y, corner.w); }
        for (let i = 0; i < 8; i++) for (let k = 1; k < 8; k <<= 1) { if (i & k) continue; const p = i * 4, q = (i | k) * 4, a = box8[p + 3] - CUT, b = box8[q + 3] - CUT; if (a * b < 0) { const t = a / (a - b); grow(box8[p] + (box8[q] - box8[p]) * t, box8[p + 1] + (box8[q + 1] - box8[p + 1]) * t, CUT); } }
        return rect; }, matrix = new T.Matrix4(), ALL = [...GATES, ...ROUND_GATES], back = new T.Vector3();
    const behind = (g, e) => { back.set(-e[8], -e[9], -e[10]); const x = g.c ? g.c.x + Math.cos(g.a * Math.PI / 180) * g.r1 : g.axis === 'x' ? (g.w0 + g.w1) / 2 : (g.a + g.b) / 2, z = g.c ? g.c.z + Math.sin(g.a * Math.PI / 180) * g.r1 : g.axis === 'x' ? (g.a + g.b) / 2 : (g.w0 + g.w1) / 2, y = (g.y0 + g.y1) / 2; return (OX + x - e[12]) * back.x + (OY + y - e[13]) * back.y + (OZ + z - e[14]) * back.z < -4.5; };
    // What is seen of the world from in here: the windows and open doors in the picture, each a rectangle in it. What lies in none of them is not drawn.
    const PANE = {}, holes = new Float32Array(4 * 96); let hole = 0, looking = false;
    for (const id of Object.keys(WINDOWS)) { const R = ROOMS[id]; PANE[id] = WINDOWS[id].map(w => { const x = w.side === 'E' || w.side === 'W', at = R[{ E: 'x1', W: 'x0', S: 'z1', N: 'z0' }[w.side]], out = w.side === 'E' || w.side === 'S' ? 0.1 : -0.1; return { axis: x ? 'x' : 'z', a: w.s - w.w / 2, b: w.s + w.w / 2, w0: Math.min(at, at + out), w1: Math.max(at, at + out), y0: w.y, y1: w.y + w.h, cells: [id, ''] }; }); }
    function through(g, x0, y0, x1, y1, e) { if (behind(g, e)) return; const r = rectOf(g, matrix), a = Math.max(x0, r[0]), b = Math.max(y0, r[1]), c = Math.min(x1, r[2]), d = Math.min(y1, r[3]); if (a >= c || b >= d) return; if (hole === 96) { hole = 1; holes[0] = holes[1] = -1; holes[2] = holes[3] = 1; return; } const k = hole++ * 4; holes[k] = a - 0.01; holes[k + 1] = b - 0.01; holes[k + 2] = c + 0.01; holes[k + 3] = d + 0.01; }
    function sees(X0, X1, Y0, Y1, Z0, Z1) {
        if (!looking) return true; let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (let i = 0; i < 8; i++) { corner.set(i & 1 ? X1 : X0, i & 2 ? Y1 : Y0, i & 4 ? Z1 : Z0, 1).applyMatrix4(matrix); if (corner.w < 0.05) return true; const u = corner.x / corner.w, v = corner.y / corner.w; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
        for (let k = 0; k < hole * 4; k += 4) if (x0 < holes[k + 2] && x1 > holes[k] && y0 < holes[k + 3] && y1 > holes[k + 1]) return true; return false;
    }
    // The towns round the mountain, each as a whole: from x to x, height to height, z to z. And cars that were left far away.
    const TOWNS = { 'W2 cbd': [-1000, 1000, -10, 330, -950, 900], 'W2 uptown': [-960, -240, -10, 110, 180, 1320], 'W2 old town': [-780, 580, -10, 130, -40, 1440], 'W2 resort': [-1720, -1140, -10, 130, -660, 430] }, away = [], FAR_TREES = new Set(['W2 cbd far trees', 'W2 uptown trees far']);      // (nor, on a slow phone, single trees a kilometre away behind a window)
    function towns() { if (looking) for (const o of scene.children) { if (!o.visible) continue; const b = TOWNS[o.name], p = o.position; if (b ? !sees(b[0], b[1], b[2], b[3], b[4], b[5]) : o.isGroup && !o.name && (p.x || p.z) && hyp(p.x - OX, p.z - OZ) > 500) { o.visible = false; away.push(o); } else if (b && low) for (const m of o.children) if (m.visible && FAR_TREES.has(m.name)) { m.visible = false; away.push(m); } } stats.away = away.length; }
    function visit(cell, x0, y0, x1, y1, depth, from, e) { if (cell) shown.add(cell); if (depth > 5) return; if (PANE[cell]) for (const g of PANE[cell]) through(g, x0, y0, x1, y1, e); for (const g of ALL) { if (g === from || !g.cells.includes(cell)) continue; const other = g.cells[g.cells[0] === cell ? 1 : 0]; if (!other) through(g, x0, y0, x1, y1, e); if (!other || behind(g, e)) continue; const r = rectOf(g, matrix), a = Math.max(x0, r[0]), b = Math.max(y0, r[1]), c = Math.min(x1, r[2]), d = Math.min(y1, r[3]); if (a >= c || b >= d) continue; visit(other, a, b, c, d, depth + 1, g, e); } }
    let near0 = 0;
    function attach(renderer, camera, shared) {
        canvas = renderer; looking = false; hole = 0;
        const inside = view.now.on && view.now.w > 0, near = inside ? NEAR : near0; if (inside && !near0) near0 = camera.near; if (near && camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); } if (!inside) near0 = 0;
        if (inside) hide(); if (!stats.rooms || !link(camera)) return; const e = camera.matrixWorld.elements, x = e[12] - OX, y = e[13] - OY, z = e[14] - OZ; camera.updateMatrixWorld(); matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); shown.clear(); const cell = cellAt(x, y, z), far = hyp(x - 5, z - 40); if (far < 130) visit(cell, -1, -1, 1, 1, 0, null, e); looking = inside && !!cell && !bare; towns(); if (!bare) { if (shown.has('library')) shown.add('lid library'); if (far < 90 && y > TERRACE - 3 && (cell === '' || cell === 'tower')) { shown.add('terrace'); shown.add('lid terrace'); } } stats.triangles = 0; for (const r of rooms.values()) if (r.mesh) { r.mesh.visible = shown.has(r.id); if (r.mesh.visible) stats.triangles += r.triangles; } let turn = 0; for (const id of shown) { const m = rooms.get(id)?.mesh; if (m) m.renderOrder = -9 + 0.01 * turn++; }      // the nearest first: its walls hide the others
        if (skin) { shine(shared); skin.S.uEye.value.set(x, y, z); if (!scene.overrideMaterial && inside) mirror(camera, cell, y); else skin.S.uMirrorOn.value = 0; }
        // The pass that draws the normals for the shade in corners knows another near plane: in here, where the shade is in the walls already, it sees nothing.
        if (inside && scene.overrideMaterial) { seen = camera.layers.mask; camera.layers.mask = 0; blind = camera; }
    }
    // The one who walks is not drawn while the camera is at his shoulder: in the narrow stairs it would look into his head.
    let own = null, hidden = null;
    function hide() { if (!player || !(view.now.d3 < 0.8)) return; if (!own?.parent) { own = null; const p = player.position; for (const o of scene.children) if (o.isGroup && o.visible && hyp(o.position.x - p.x, o.position.z - p.z) < 0.6 && Math.abs(o.position.y - p.y) < 1.6) { let skin = false; o.traverse(q => { if (q.isSkinnedMesh) skin = true; }); if (skin) { own = o; break; } } } if (own?.visible) { own.visible = false; hidden = own; } }
    let blind = null; const after = scene.onAfterRender; scene.onAfterRender = function (...a) { while (away.length) away.pop().visible = true; if (hidden) { hidden.visible = true; hidden = null; } if (blind) { blind.layers.mask = seen; blind = null; } after.apply(this, a); };
    function clampCamera(p, x, y, z, eye) {
        const foot = player && (!state || state.mode === 'FOOT'), dt = Math.min(0.1, clock); clock = 0; if (!foot || hyp(x - OX - 5, z - OZ - 40) > 48 || Math.abs(y - OY - 20) > 32) { view.now.on = false; view.now.w = 0; return hyp(x - OX, z - OZ - 40) < 60 ? clampBy(W, p, x, y, z) : false; }
        const look = view.place(p, x, y, z, player.position, dt); if (look && eye && view.now.w > 0) { eye.position.copy(p); eye.lookAt(look.x, look.y, look.z); } return true;
    }
    function update(x, z, u, v, dt, force) {
        clock += dt; const d = Math.min(hyp(x - CASTLE.x, z - CASTLE.z - 30), hyp(u - CASTLE.x, v - CASTLE.z - 30)); if (d > REACH.drop) { if (stats.rooms || worker) drop(); dropStones(); return; } if (d < REACH.load) load(); put(); if (d < 60 && !bare) treasure(dt);
        if (d < 60) { const p = player && (!state || state.mode === 'FOOT') ? player.position : null; if (p) { stones(p.x, p.y, p.z, force); guard(); } else { stones(u, OY + 1, v, force); good.on = false; } } else if (stats.walls) dropStones();
    }
    return { addWalls, sees, stats, group, view, update, attach, clampCamera, floorAt, placeAt, W, part: (g, lod) => ask(g.of ? 'outside' : 'part', { i: g.i, lod }), outside: [2, OUTSIDE, BOUNDS], liveBodies: () => [...bodies.values()].filter(b => b.on), dispose() { drop(); dropStones(); if (near0) near0 = 0; }, indoors: () => !!player && indoors(player.position.x - OX, player.position.y - OY, player.position.z - OZ), inside: id => rooms.get(id), device };
}
