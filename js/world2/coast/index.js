// T-052: the coast at run time, only with ?coast=1 (../westcoast/land.js: COAST). Made and dropped with the city it belongs to.
import { beach } from './golden.js';
import { createSand, texture } from './sand.js';
import { createSea } from './sea.js';
import { createLight } from './light.js';

// Metres round the eye in which the light things are drawn whole.
const NEAR = { PHONE_LOW: 10, PHONE_MED: 34, TABLET_MED: 48, DESKTOP: 70 };
export function installCoast({ THREE: T, scene, profile, water, player, state, shores = null }) {
    const low = profile === 'PHONE_LOW', S = beach(), z0 = S.zs[0], z1 = S.zs.at(-1), ends = [z0, z1], out = [0, 0], frustum = new T.Frustum(), turned = new T.Matrix4(), inverse = new T.Matrix4(), stats = { ready: false, slices: [], maxSliceMs: 0 }; let kit = null, mine = 0, busy = false;
    const away = (x, z) => Math.hypot(Math.max(0, S.X[0] - 30 - x, x - 2200), Math.max(z0 - z, 0, z - z1));
    // Called by the city while it loads, once its materials are there; job: its workers.
    async function load(job, mats) {
        const gen = ++mine; busy = true; const [data, pics] = await Promise.all([job('coast', { low }), shores ? shores.take() : job('pictures', { size: low ? 256 : 512 }, 1)]); if (gen !== mine) { shores?.give(); return; } const step = async f => { const t0 = performance.now(), v = f(), ms = performance.now() - t0; stats.slices.push(ms); stats.maxSliceMs = Math.max(stats.maxSliceMs, ms); await new Promise(r => setTimeout(r, 4)); return v; };
        const P = shores ? pics : {}, sharp = /^DESK/.test(profile) ? 8 : low ? 1 : 2; const toss = () => shores ? shores.give() : Object.values(P).forEach(t => t.dispose()); if (!shores) for (const k in pics) { if (gen !== mine) return; P[k] = await step(() => texture(T, pics[k], sharp)); } if (gen !== mine) return void toss();
        if (shores) shores.mend(data.sand.at, S); const group = new T.Group(); group.name = 'W2 coast'; group.matrixAutoUpdate = false; const sand = await step(() => createSand(T, data.sand, mats.shared, P, water.meshes.sea.material.uniforms.uTime, low, S.zs)), sea = await step(() => createSea(T, data.water, mats.shared, P, water, ends, low, S.zs, shores && shores.ocean)), light = await step(() => createLight(T, data, mats, { near: NEAR[profile] || (/^PHONE/.test(profile) ? NEAR.PHONE_MED : /^DESK/.test(profile) ? NEAR.DESKTOP : NEAR.TABLET_MED), group, low }));
        if (gen !== mine) { light.dispose(); sea.twin.material.dispose(); for (const m of [sand, sea, ...sand.children, ...sea.children]) { m.geometry.dispose(); m.material.dispose(); } toss(); return; } group.add(sand, sea, sea.twin); group.visible = false; kit = { group, sand, sea, light, P, toss, asked: false }; busy = false;
    }
    function drop() { mine++; busy = false; stats.ready = false; if (!kit) return; kit.sea.join(false); scene.remove(kit.group); kit.light.dispose(); kit.sea.twin.material.dispose(); for (const m of [kit.sand, kit.sea, ...kit.sand.children, ...kit.sea.children]) { m.geometry.dispose(); m.material.dispose(); } kit.toss(); kit = null; }
    function update(dt) {
        if (!kit) return; const car = state?.mode === 'CAR' ? state.currentVehicle?.chassisBody : null, b = car || player; if (!b) return; const p = b.position; if (away(p.x, p.z) < 12) {
            if (car) { const q = car.quaternion, fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y), l = Math.hypot(fx, fz) || 1; kit.light.drive(p.x, p.y, p.z, fx / l, fz / l, car.velocity.x, car.velocity.z); }
            else if (kit.light.hold(p.x, p.y - 1.22, p.z, 0.32, out)) { p.x = out[0]; p.z = out[1]; }
        }
        kit.light.fly(Math.min(dt, 0.05));
    }
    // With the final camera, before the frame.
    function attach(renderer, camera, open) {
        if (!kit) return; if (!stats.ready) { // shown with the city, once its shaders are linked
            if (!open) return; if (!kit.asked) { kit.asked = true; scene.add(kit.group); renderer.compile?.(kit.group, camera, scene); return; } let wait = false; kit.group.traverse(o => { const p = o.material && renderer.properties?.get(o.material).programs; if (p) for (const q of p.values()) if (q.isReady && !q.isReady()) wait = true; }); if (wait) return; kit.group.visible = true; kit.sea.join(true); stats.ready = true; }
        const { x, y, z } = camera.position, d = Math.hypot(away(x, z), Math.max(0, y - 40)), form = d > 260 ? 'far' : 'near'; frustum.setFromProjectionMatrix(turned.multiplyMatrices(camera.projectionMatrix, inverse.copy(camera.matrixWorld).invert())); kit.sand.detail(form !== 'near', z, frustum); kit.sea.detail(form !== 'near', z, frustum); const things = d < 450; if (things !== kit.things) kit.light.show(kit.things = things); if (things) kit.light.look(frustum, z); if (form === 'near') kit.light.lists(camera); }
    return { load, drop, update, attach, stats, get kit() { return kit; }, get busy() { return busy; }, shore: S };
}
