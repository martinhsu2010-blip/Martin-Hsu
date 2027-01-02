// T-041 stage 2: the pedestrians. One instance for the whole world; it follows the city the player is in and starts only when
// that city is complete. ../index.js: update() each frame, attach() before each picture, close() when the graphics are lost.
//
//   near    the full body (7,000 - 9,800 triangles), moved every frame, blinks, has a shadow
//   middle  3,800 triangles, 30 poses a second
//   far     1,750 triangles, 12 poses a second
//   shared  900 triangles, 8 - 24 poses a second (far.js)
// The nearest few (near, middle) are one draw each with one material; all others together are one draw (T-048), and a soft
// patch under the feet of everybody is one more.
import { loadClips, loadBody, createBones, createMaterial, createDepth, picture, texture, pose } from './body.js';
import { JOBS, ROSTER, lin, looksOf } from './cast.js';
import { createFar, loadFar } from './far.js';
import { placeOf } from './places.js';
import { createNav } from './nav.js';
import { createCrowd, phases, REACH } from './crowd.js';

// T-055 (?bodies=1, off by default): people are solid, react to being struck, and are heard; bodies.js. Without it none of that is fetched.
const BODIES = new URLSearchParams(globalThis.location?.search).get('bodies') === '1' ? await import('./bodies.js').catch(e => { console.error('bodies', e); return null; }) : null;
export const FILES = ['index', 'body', 'cast', 'places', 'nav', 'crowd', 'far', ...(BODIES ? BODIES.FILES : [])].map(f => 'people/' + f + '.js');
// inside 60 m in the heart of a city and at its edge; more between 60 and 90 m; bodies in memory; size of the pictures; how many
// nearest have the sharp ones; near and middle bodies (lean: middle ones where the city itself needs most of the draws); shadows
export const LEVELS = {
    PHONE_LOW: { people: 60, edge: 18, beyond: 40, bodies: 13, size: 512, sharp: 1, near: 2, mid: 5, tile: 128 }, PHONE_MED: { people: 170, edge: 38, beyond: 250, bodies: 16, size: 512, sharp: 2, near: 4, mid: 10, lean: 2, shadow: 3 },
    TABLET: { people: 185, edge: 42, beyond: 310, bodies: 17, size: 512, sharp: 3, near: 8, mid: 14, shadow: 5, tile: 160 }, DESKTOP: { people: 270, edge: 60, beyond: 340, bodies: 17, size: 1024, sharp: 0, near: 14, mid: 2, shadow: 10 }
};
const NEAR = [12.5, 15], MID = [29, 32], WARM = [1.0, 0.74, 0.48], RATE = [0, 1 / 30];
const hyp = Math.hypot, wait = ms => new Promise(r => setTimeout(r, ms));
const root = new URL('../../../models/people/', import.meta.url).href;

export function installPeople({ THREE: T, scene, profile = '', player, state, sunVector = null, sunLight = null, sky = null, waterAt = null, shores = null, cities, seed = 41, audio = null, vehicles = null }) {
    const device = profile.split('_')[0], L = LEVELS[profile] || LEVELS[device === 'PHONE' ? 'PHONE_MED' : device] || LEVELS.TABLET, extra = L.beyond, rows = L.people + extra, near0 = L.near + L.mid;
    const stats = { ms: 0, attachMs: 0, inside: 0, total: 0, drawn: 0, triangles: 0, textureMB: 0, bytes: 0, files: 0, loads: 0, disposals: 0, over: 0, blocked: 0, maxLoadMs: 0, shared: 0, arrivedMs: 0 };
    let gen = 0, city = null, kit = null, kept = null, lastX = NaN, lastZ = NaN, night = 0, dust = null, solid = null, limit = 1, since = -1;      // since: seconds after an arrival that still waits for its people
    const voice = BODIES?.createVoice({ audio }) || null;
    const custom = new Map();      // places of cities this folder does not know: id -> place

    // ---- what stays from city to city: materials (their programs), the patch
    function materials() {
        if (kept) return kept;
        const bones = createBones(T, rows), group = new T.Group(); group.name = 'W2 people'; group.matrixAutoUpdate = false; group.matrixWorldAutoUpdate = false;
        const list = Array.from({ length: near0 }, () => {
            const m = createMaterial(T, bones); const mesh = new T.Mesh(undefined, m); mesh.name = 'W2 person'; mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = true; mesh.renderOrder = -4;
            const v = { mesh, range: [0, 0], far: [0, 0], who: null }; mesh.onBeforeRender = () => { mesh.geometry.setDrawRange(v.range[0], v.range[1]); };
            if (L.shadow) { mesh.customDepthMaterial = createDepth(T, bones, m.people.uRow); mesh.onBeforeShadow = () => { mesh.geometry.setDrawRange(v.far[0], v.far[1]); }; }
            group.add(mesh); return v;
        });
        const S = 32, a = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const d = hyp(i - 15.5, j - 15.5) / 15.5, k = Math.max(0, 1 - d); a[(j * S + i) * 4 + 3] = 255 * k * k * (3 - 2 * k) * 0.62; }
        const dark = new T.DataTexture(a, S, S, T.RGBAFormat); dark.magFilter = dark.minFilter = T.LinearFilter; dark.needsUpdate = true;
        const plane = new T.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2); const patch = new T.InstancedMesh(plane, new T.MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }), rows);
        patch.name = 'W2 people patch'; patch.frustumCulled = false; patch.matrixAutoUpdate = patch.matrixWorldAutoUpdate = false; patch.renderOrder = 1; patch.count = 0; group.add(patch);
        if (BODIES) group.add((dust = BODIES.createDust(T)).mesh);
        return kept = { bones, group, list, patch, compiled: 0, far: null };
    }

    // ---- loading: the clips and one body after the other, some milliseconds apart, only once the city stands
    const blob = async name => { const r = await fetch(root + name); if (!r.ok) throw Error(name + ' ' + r.status); const b = await r.blob(); stats.bytes += b.size; stats.files++; return b; };
    function keepDry(place) {
        if (!waterAt || place.dry) return;
        const walk = place.walkAt, wet = (x, z, y) => (waterAt(x, z)?.level ?? -1e9) > y - 0.02;
        place.walkAt = place.dry = (x, z, y = place.floorAt(x, z)) => walk(x, z, y) && !wet(x, z, y) &&
            (place.pools || !(wet(x + 0.4, z, y) || wet(x - 0.4, z, y) || wet(x, z + 0.4, y) || wet(x, z - 0.4, y)));
    }
    async function open(id, inst) {
        const mine = ++gen, k = city = { id, inst, state: 'loading', place: null, nav: null, crowd: null, clips: null, bodies: new Map(), order: [], x: NaN, z: NaN }; stats.loads++;
        const place = custom.get(id) || await (shores ? shores.people(id, async () => id.startsWith('shore:') ? null : placeOf(id, inst)) : placeOf(id, inst)); if (mine !== gen) return; if (shores) place.id = id;
        keepDry(place); k.place = place; k.nav = createNav(place);
        const clips = await loadClips(root); if (mine !== gen) return; k.clips = clips; stats.bytes += clips.bytes; stats.files++; 
        const timed = f => { const t0 = performance.now(), r = f(); stats.maxLoadMs = Math.max(stats.maxLoadMs, performance.now() - t0); return r; }, steps = phases(clips); while (!timed(() => steps.next()).done) { await wait(12); if (mine !== gen) return; }
        kit = timed(materials);
        k.crowd = createCrowd({ place, nav: k.nav, clips, seed, inside: L.people, extra, edge: L.edge }); scene.add(kit.group); if (BODIES) solid = BODIES.createBodies({ crowd: k.crowd, nav: k.nav, place, clips, dust, voice, vehicles: vehicles || [], audio, waterAt, most: device === 'PHONE' && profile !== 'PHONE_MED' ? 4 : 8, seed });
        const R = ROSTER[place.cast], ids = Object.keys(R).sort((a, b) => R[b] * (JOBS[b] === 'beach' ? 0.5 : JOBS[b] ? 3 : 1) - R[a] * (JOBS[a] === 'beach' ? 0.5 : JOBS[a] ? 3 : 1)).slice(0, L.bodies); let next = 0; kit.far = createFar(T, kit.bones, ids.length, rows, L.tile); kit.group.add(kit.far.mesh); since = Math.max(since, 0);
        place.begin?.({ T, crowd: k.crowd, nav: k.nav, clips, kit, level: L, profile, scene });      // T-060: a place with plans of its own for its people
        k.state = 'open';
        const one = async () => {
            while (next < ids.length && mine === gen) {
                const who = ids[next++], files = [loadBody(T, root, who), blob('cast/' + who + '.webp'), blob('cast/' + who + '.mask.webp'), loadFar(root, who)]; let b, image, mask, far;
                try { [b, image, mask, far] = await Promise.all(files); } catch (e) { console.warn('people', who, e); continue; }
                const small = await picture(image, L.size), cloth = await picture(mask, 256); if (mine !== gen) { b.geometry.dispose(); small.close?.(); cloth.close?.(); return; }
                stats.bytes += b.bytes + far.bytes; stats.files += 2; b.far = far; b.tile = -1; b.file = image; b.map = texture(T, small, true, device === 'DESKTOP' ? 8 : 4); b.mask = texture(T, cloth, false); b.big = null; b.lum = b.mean.map(c => c ? 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] : 1); b.tiny = 0;
                // Sent to the graphics card one a frame, before anybody wears it.
                k.order.push(b); await wait(since >= 0 ? 8 : 30);
            }
        };
        await Promise.all([one(), one(), one()]); if (mine === gen) k.state = 'ready';
    }
    function close() {
        gen++; if (!city) return; const k = city; city = null; stats.disposals++; shown.length = 0;      // or those last on screen keep the whole city alive
        solid?.close(); solid = null; if (k.crowd) k.crowd.clear(); k.place?.end?.(); for (const b of [...k.bodies.values(), ...k.order]) { b.geometry.dispose(); b.map.dispose(); b.mask.dispose(); b.big?.dispose?.(); }
        if (kit) { scene.remove(kit.group); if (kit.far) { kit.group.remove(kit.far.mesh); kit.far.dispose(); kit.far = null; } for (const v of kit.list) { v.who = null; v.mesh.visible = v.mesh.castShadow = false; v.mesh.geometry = EMPTY; const u = v.mesh.material.people; u.uPeople.value = u.uMask.value = null; } kit.patch.count = 0; kit.bones.texture.dispose(); kit.bones.texture.needsUpdate = true; }
        kit = null; stats.inside = stats.total = stats.drawn = stats.triangles = 0; stats.textureMB = 0; lastX = NaN; since = -1;
    }
    const EMPTY = new T.BufferGeometry();

    // ---- each frame
    const within = (b, x, z, m) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m;
    // Both quarters use the same cast. Extend the running nav when the second plan
    // arrives, so walkers, seats, meshes and fades survive crossing in either direction.
    async function join(k, id, inst) {
        k.joining = true;
        const other = await placeOf(id, inst);
        if (city !== k || inst.state === 'idle') { k.joining = false; return; }
        keepDry(other);
        k.crowd.addSeats(other);
        const p = k.place, west = id === 'uptown', line = (west ? other : p).box[2];
        for (const name of ['floorAt', 'walkAt', 'route', 'heart']) {
            const first = p[name], second = other[name];
            p[name] = (x, z, y) => (x < line) === west ? second(x, z, y) : first(x, z, y);
        }
        for (const name of ['lamps', 'cafes', 'seats', 'crossings']) p[name] = p[name].concat(other[name]);
        p.box = p.box.map((v, i) => i < 2 ? Math.min(v, other.box[i]) : Math.max(v, other.box[i]));
        k.nav.extend(other, line, west);
        k.towns = { old: west ? k.inst : inst, uptown: west ? inst : k.inst, line };
    }
    function choose(x, z) {
        const list = cities(), up = list.find(([id]) => id === 'uptown')?.[1];
        const ready = inst => inst?.settled && inst.state === 'ready';
        const own = list.find(([, inst]) => inst?.holds?.(x, z, 0));
        const town = up && x < up.box[2] && (city?.towns || within(up.box, x, z, 0)) ? 'uptown' : 'old';
        if (city?.place && !own && (city.id === 'old' || city.id === 'uptown')) {
            if (city.towns) {
                city.inst = city.towns[town]; city.id = city.place.id = town;
            } else if (!city.joining && city.crowd) {
                const other = list.find(([id]) => id === (city.id === 'old' ? 'uptown' : 'old'));
                if (other && ready(other[1])) join(city, ...other).catch(e => console.error('people', e));
            }
        }
        if (city?.place && (!within(city.place.box, x, z, 170) || city.inst.state === 'idle' ||
            (city.inst.holds ? !city.inst.holds(x, z, 25) : own && ready(own[1])))) close();
        if (city) return;
        for (const [id, inst] of own ? [own] : list) {
            if (!ready(inst) || inst.holds && !own || id === 'old' && town === 'uptown' && ready(up)) continue;
            if (id === 'forest' ? !inst.kit : !inst.spots ||
                !within(id === 'cbd' && inst.plan?.grow ? [-1130, -760, 420, 330] : BOXES[id] || inst.box || [0, 0, 0, 0], x, z, 60)) continue;
            open(id, inst).catch(e => { console.error('people', e); if (city?.inst === inst && !city.place) close(); });
            return;
        }
    }
    let asked = 0;
    function update(x, z, u, v, dt) {
        // (x, z) is where the player's body is, (u, v) the car's; at the wheel the body stays behind.
        const t0 = performance.now(), driving = state.mode === 'CAR', px = driving ? u : x, pz = driving ? v : z; // A city that has been unloaded has no plan any more: its people go in the same frame.
        if ((city?.towns && (px < city.towns.line) !== (city.id === 'uptown')) || (asked -= dt) <= 0 || city?.inst.state === 'idle') { asked = 0.4; choose(px, pz); }
        const k = city; if (!k?.crowd || !(dt > 0)) { voice?.hush(); stats.ms = performance.now() - t0; return; }
        const { nav, crowd: C } = k, me = C.me, y = player.position.y; dt = Math.min(dt, 0.1);
        const leap = lastX === lastX && hyp(px - lastX, pz - lastZ) > Math.max(12, 60 * dt); if (leap) { since = 0; C.clear(); k.place.clear?.(); }
        const still = leap || !(lastX === lastX), vx = still ? 0 : (px - lastX) / dt, vz = still ? 0 : (pz - lastZ) / dt;
        // At the wheel the crowd is laid out round a point ahead of the car, so that the street is peopled before one gets there.
        const lead = driving ? Math.min(1.6, 45 / (hyp(vx, vz) || 1)) : 0; me.on = !driving; me.x = px + vx * lead; me.z = pz + vz * lead; me.vx = vx; me.vz = vz; me.y = y;
        const c = C.car; c.on = driving && hyp(vx, vz) > 0.5; c.x = px; c.z = pz; c.vx = vx; c.vz = vz;
        if (me.on) block(C, dt); solid?.before(px, pz, me, dt, leap); lastX = px; lastZ = pz;
        const coming = since >= 0, done = nav.work(coming ? 5 : 1.2, me.x, me.z, coming ? 64 : REACH.far + 8); nav.trim(me.x, me.z);
        night = sunVector ? Math.min(1, Math.max(0, (0.12 - sunVector.y) / 0.2)) : sky?.night ? 1 : 0; C.setNight(night);
        const wanted = Math.max(1, Math.round(limit * C.wanted(me.x, me.z))); stats.wanted = C.localGoal(wanted);
        // Who arrives finds the street full at once, as soon as enough of the bodies are there; nobody is put in before that.
        if (coming) { since += dt; const all = k.state === 'ready' && !k.order.length; if (done && (all || C.bodies.size >= Math.min(L.bodies, since > 3 ? 5 : 9))) { if (C.fill(wanted, since, 2)) { stats.arrivedMs = Math.round(since * 1000); since = -1; } } }
        if (since < 0) k.place.step?.(dt, wanted); stats.inside = since >= 0 ? 0 : C.update(dt, wanted); solid?.after(px, pz, hyp(vx, vz), night, dt); stats.total = C.people.length;
        stats.ms = performance.now() - t0;
    }
    // The player does not walk through people: what the step went into somebody is taken back, never more than that, so no wall
    // is in the way of it. No bodies in the physics: a car is not stopped.
    function block(C, dt) {
        const p = player.position, w = player.velocity; let hit = false; C.me.push = false;
        for (const q of C.people) {
            const dx = p.x - q.x, dz = p.z - q.z, d = hyp(dx, dz); if (d > 1 || d < 1e-4 || Math.abs(p.y - q.y - 1) > 1.7 || q.held?.state === 'down' || q.soft) continue; const nx = dx / d, nz = dz / d, in0 = w.x * nx + w.z * nz;
            if (in0 < -0.2) { C.me.push = true; const l = hyp(w.x, w.z); C.me.px = w.x / l; C.me.pz = w.z / l; }
            if (d > 0.58) continue; if (solid && in0 < -0.6) solid.touch(q, -in0, nx, nz);
            const mx = p.x - lastX, mz = p.z - lastZ, into = mx * nx + mz * nz; if (into < 0 && lastX === lastX && hyp(mx, mz) < 1) { p.x -= nx * into; p.z -= nz * into; hit = true; }
            if (in0 < 0) { w.x -= nx * in0; w.z -= nz * in0; hit = true; }
        }
        // Between two people what one gives back may go into the other: then the whole step is taken back.
        if (hit && lastX === lastX) for (const q of C.people) { const d = hyp(p.x - q.x, p.z - q.z); if (d < 0.55 && q.held?.state !== 'down' && !q.soft && Math.abs(p.y - q.y - 1) < 1.7 && d < hyp(lastX - q.x, lastZ - q.z) - 1e-4 && hyp(p.x - lastX, p.z - lastZ) < 1) { p.x = lastX; p.z = lastZ; w.x = w.z = 0; break; } }
        if (hit) { stats.blocked++; C.me.x = p.x; C.me.z = p.z; } void dt;
    }

    const planes = new Float32Array(24), matrix = new T.Matrix4();
    function frustum(camera) { const m = matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements; for (let i = 0; i < 6; i++) { const s = i & 1 ? 1 : -1, r = i >> 1, a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r], l = hyp(a, b, c) || 1; planes[i * 4] = a / l; planes[i * 4 + 1] = b / l; planes[i * 4 + 2] = c / l; planes[i * 4 + 3] = d / l; } }
    const inView = p => { for (let i = 0; i < 24; i += 4) if (planes[i] * p.x + planes[i + 1] * (p.y + 0.95) + planes[i + 2] * p.z + planes[i + 3] < -1.15) return false; return true; };
    function dress(p, i) {      // a person takes one of the near meshes
        const v = kit.list[i], m = v.mesh, b = p.body, u = m.material.people, c = p.dye; v.who = p; p.slot = i; m.geometry = b.geometry; u.uRow.value = p.row; u.uPeople.value = b.big?.isTexture ? b.big : b.map; u.uMask.value = b.mask; u.uMean.value.set(b.lum[0], b.lum[1]); v.far = b.ranges[2];
        u.uTop.value.set(c[0], c[1], c[2], c[3]); u.uLow.value.set(c[4], c[5], c[6], c[7]);
    }
    const colours = p => { const [top, low] = looksOf(p.id)[p.v]; return [top, low].flatMap(h => h ? [...lin(h), 1] : [0, 0, 0, 0]); };
    // Light of the lamps and signs at somebody's place, for the night.
    function lampLight(k, p) { const a = k.place.lamps; let s = k.place.base + (k.place.glow ? k.place.glow(p.x, p.z) : 0); for (let i = 0; i < a.length; i += 3) { const d = (a[i] - p.x) ** 2 + (a[i + 2] - p.z) ** 2; if (d < 196) s += 0.62 * (1 - d / 196) ** 2 / (1 + d * 0.05); } return Math.min(1, s); }
    const byDistance = (a, b) => a.rank - b.rank, shown = [];
    let clock = 0, last = 0, turn = 0;
    function attach(renderer, camera) {
        const k = city; if (!k?.crowd || !kit) return; const t0 = performance.now(), dt = Math.min(0.1, last ? (t0 - last) / 1000 : 0.016), C = k.crowd; voice?.listen(camera); last = t0; clock += dt;
        camera.updateMatrixWorld(); frustum(camera); const e = camera.position; const ex = 2 * (e.x - C.eye.x), ez = 2 * (e.z - C.eye.z), far = hyp(ex, ez) > 3; C.eye.dx = far ? 0 : ex; C.eye.dz = far ? 0 : ez; C.eye.x = e.x; C.eye.y = e.y; C.eye.z = e.z; C.eye.planes = planes;
        if (kit.compiled < 2 && k.order.length) {      // the programs first, in the background
            if (!kit.compiled) { kit.compiled = 1; const m = kit.list[0].mesh, b = k.order[0], u = m.material.people; m.geometry = b.geometry; u.uPeople.value = b.map; u.uMask.value = b.mask; m.visible = true; kit.far.show(true); renderer.initTexture(kit.patch.material.map); renderer.compile(kit.group, camera, scene); m.visible = false; kit.far.show(false); }
            const ok = [kit.list[0].mesh.material, kit.patch.material, kit.far.material].every(m => { const P = renderer.properties?.get(m).programs; if (P) for (const q of P.values()) if (q.isReady && !q.isReady()) return false; return true; }); if (ok) kit.compiled = 2; else return;
        }
        if (k.order.length && (since >= 0 || ++turn % 3 === 0)) { const b = k.order[0]; if (!b.tiny) { renderer.initTexture(b.map); b.tiny = 1; } else if (b.tiny === 1) { renderer.initTexture(b.mask); b.tiny = 2; } else { kit.far.enter(renderer, b.tile = k.bodies.size, b); k.order.shift(); k.place.fit?.(k.clips, b); k.bodies.set(b.id, b); C.bodies.set(b.id, b); } }
        // Who has a mesh of his own keeps it against others who are hardly nearer.
        shown.length = 0; for (const p of C.people) { p.dye ||= colours(p); p.seen = inView(p); p.eye = hyp(p.x - e.x, p.z - e.z); p.veil = Math.min(p.fade, (REACH.sight - p.eye) / 6); p.rank = p.eye - (p.slot >= 0 ? p.lod ? 1.5 : 3 : 0); if (p.seen && p.veil > 0.01) shown.push(p); else p.drawn = false; }
        shown.sort(byDistance);
        const trim = k.place.fewer ? k.place.fewer(C.me.x, C.me.z) : 0, shadows = trim ? Math.min(L.shadow || 0, 1) : L.shadow;
        const spare = profile === 'PHONE_LOW' && (k.place.spare || trim && k.place.close), close = spare ? spare[0] : L.near, most = spare ? spare[0] + spare[1] : L.near + (L.lean && k.place.lean ? L.lean : k.place.shore && L.people < 100 ? 2 : L.mid - (L.mid > 10 ? trim : 0)); let near = 0, own = 0, n = 0, triangles = 0, cast = 0; const data = kit.bones.data, S = kit.patch.instanceMatrix.array, shared = kit.far; let sent = false;
        for (const p of shown) { const l = near < close && own < most && p.eye < NEAR[p.slot >= 0 && p.lod === 0 ? 1 : 0] ? 0 : own < most && p.eye < MID[p.slot >= 0 ? 1 : 0] ? 1 : 2; if (l === 0) near++; if (l < 2) own++; p.lod = l; p.keeps = l < 2; }
        for (let i = 0; i < near0; i++) { const v = kit.list[i], p = v.who; if (p && !(p.slot === i && p.keeps && p.drawn && C.people.includes(p))) { if (p.slot === i) p.slot = -1; v.who = null; v.mesh.visible = v.mesh.castShadow = false; } }
        let open = 0; shared.begin();
        for (const p of shown) {
            const l = p.lod, b = p.body; p.dirty += dt; if (!p.drawn || p.bend && l < 2 || p.dirty >= (l < 2 ? RATE[l] : p.eye < 30 ? 1 / 24 : p.eye < 60 ? 1 / 12 : 1 / 8)) { pose(data, kit.bones.row(p.row), k.clips.parent, b, p.a, p.ta, p.b, p.tb, p.b ? p.mix * p.mix * (3 - 2 * p.mix) : 0); k.place.shape?.(data, kit.bones.row(p.row), p); if (p.bend) solid.bent(data, kit.bones.row(p.row), p); p.dirty = 0; sent = true; } p.drawn = true;
            if (night > 0.01) { if ((p.lampT = (p.lampT || 0) - dt) <= 0) { p.lampT = 0.35; p.glowTo = lampLight(k, p); if (!p.glow) p.glow = p.glowTo; } p.glow += (p.glowTo - p.glow) * Math.min(1, 4 * dt); }
            const glow = night > 0.01 ? p.glow * night : 0;
            if (l === 2) shared.put(p, b.tile, glow, p.veil, p.plain = p.eye > (p.plain ? 28 : 31));
            else {
                if (p.slot < 0) { while (kit.list[open].who) open++; dress(p, open); }
                const v = kit.list[p.slot], m = v.mesh, r = b.ranges[l], phone = !(p.act === 'text' || p.act === 'call' || p.act === 'photo') && !(p.b && (p.b.name === 'text' || p.b.name === 'call')) ? 36 : 0; v.range[0] = r[0]; v.range[1] = r[1] - phone; triangles += v.range[1] / 3;
                const x = m.matrixWorld.elements, c = Math.cos(p.yaw), s = Math.sin(p.yaw); x[0] = c; x[2] = -s; x[8] = s; x[10] = c; x[12] = p.x; x[13] = p.y; x[14] = p.z; m.visible = true;
                const u = m.material.people; if (l === 0) { const t = (clock + p.blink * 7) % (3.1 + p.blink * 0.4); u.uBlink.value = t < 0.16 ? 1 - Math.abs(t - 0.08) / 0.08 : 0; } else u.uBlink.value = 0;
                u.uGlow.value.setRGB(WARM[0] * glow, WARM[1] * glow, WARM[2] * glow); u.uFade.value = p.veil;
                const big = b.big?.isTexture ? b.big : b.map; if (u.uPeople.value !== big) u.uPeople.value = big;
                const shade = !!shadows && l === 0 && cast < shadows && !!sunLight?.castShadow; if (shade) { cast++; triangles += v.far[1] / 3; } m.castShadow = shade;
            }
            if (p.veil < 0.5) continue;
            // The patch lies on the slope of the ground.
            const o = n * 16, q = p.mode === 'sit' ? 0.7 : 0.78; if ((p.slopeT = (p.slopeT || 0) - dt) <= 0) { p.slopeT = p.eye < 30 ? 0.25 : 1; const y1 = k.nav.yAt(p.x + 0.5, p.z), y0 = k.nav.yAt(p.x - 0.5, p.z), z1 = k.nav.yAt(p.x, p.z + 0.5), z0 = k.nav.yAt(p.x, p.z - 0.5); p.gx = Math.abs(y1 - y0) < 0.5 ? y1 - y0 : 0; p.gz = Math.abs(z1 - z0) < 0.5 ? z1 - z0 : 0; }
            S.fill(0, o, o + 16); S[o] = q; S[o + 1] = p.gx * q; S[o + 5] = 1; S[o + 9] = p.gz * q; S[o + 10] = q; if (p.seat?.[4] || p.held?.long) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); S[o] = c * q; S[o + 2] = -s * q; S[o + 1] = (p.gx * c - p.gz * s) * q; S[o + 8] = s * 1.9; S[o + 10] = c * 1.9; S[o + 9] = (p.gx * s + p.gz * c) * 1.9; } S[o + 12] = p.x; S[o + 13] = p.y - p.dy + 0.018; S[o + 14] = p.z; S[o + 15] = 1; n++;
        }
        triangles += shared.end(); stats.shared = shared.count; const more = k.place.drawn?.(shown, renderer, camera, planes, night, dt);      // T-060: what they carry, who sits in the rides
        kit.patch.count = n; kit.patch.visible = n > 0; if (n) kit.patch.instanceMatrix.needsUpdate = true; if (sent) kit.bones.texture.needsUpdate = true;
        stats.drawn = shown.length; stats.draws = own + cast + shared.draws + (n ? 1 : 0) + (more?.draws || 0); stats.triangles = triangles + n * 2 + (more?.triangles || 0); stats.shadows = cast;
        sharpen(k, renderer); stats.attachMs = performance.now() - t0;
    }
    // The nearest have the picture in full size; as many as the profile allows are kept.
    function sharpen(k) {
        if (!L.sharp) return; let n = 0; const want = []; for (const p of shown) if (p.eye < 8 && !want.includes(p.body) && want.length < L.sharp) want.push(p.body);
        for (const b of k.bodies.values()) if (b.big) n++;
        for (const b of want) if (!b.big) {
            if (n >= L.sharp) { let old = null; for (const o of k.bodies.values()) if (o.big?.isTexture && !want.includes(o)) old = o; if (!old) return; old.big.dispose(); old.big = null; for (const v of kit.list) if (v.mesh.geometry === old.geometry) v.mesh.material.people.uPeople.value = old.map; }
            const mine = gen; b.big = 'coming'; picture(b.file, 1024).then(i => { if (mine !== gen || b.big !== 'coming') { i.close?.(); return; } b.big = texture(T, i, true, 4); }).catch(() => { b.big = null; }); return;
        }
    }
    const megabytes = () => { let s = 0; if (city) for (const b of city.bodies.values()) { s += 4 / 3 * 4 * (b.map.size ** 2 + b.mask.size ** 2); if (b.big?.isTexture) s += 4 / 3 * 4 * 1024 * 1024; } return kit ? (s + kit.bones.data.byteLength + 4096 + (kit.far ? kit.far.bytes : 0)) / 1048576 : 0; };
    // The floor one sees under the player, for index.html; null outside of the city.
    const footAt = (x, z, y) => city?.place && within(city.place.box, x, z, 0) ? city.place.floorAt(x, z, y) : null;
    return {
        update, attach, close, footAt, stats, LEVEL: L, rows, get textureMB() { return megabytes(); }, get city() { return city; }, get crowd() { return city?.crowd; }, get kit() { return kit; }, get night() { return night; }, get bodies() { return solid; }, voice,
        // Other cities: people.add('name', place, () => instance). See places.js for what a place is.
        add(id, place) { custom.set(id, place); BOXES[id] = place.box; }, set limit(v) { limit = v; }, get limit() { return limit; },
        jump() { since = 0; if (city?.crowd) { city.crowd.clear(); city.place.clear?.(); } }
    };
}
// Where each city lies: people start only inside.
const BOXES = { cbd: [-700, -760, 420, 330], old: [-548, 590, 400, 1304], bay: [340, 1800, 1460, 2470], resort: [-1760, -660, -1190, 450], tokyo: [360, -2060, 2110, -520], west: [560, 20, 2100, 1700] };
