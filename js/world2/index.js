import { LAND, bakeTerrain } from './terrain.js';
import { stream } from './chunks.js';

const spawn = { x: 96, z: 24 };
export const PLACES = { spawn, teleports: [{ id: 'START', ...spawn, h: 0, icon: '📍' }] };
export const districtAt = () => 'world2_start';

// Until L1 S2, keep a 40 m buffer on the seaward side of the coast.
function limit(body, heightAt, clearance) {
    const p = body.position, v = body.velocity;
    let inside = false, best = Infinity, nx, nz;
    for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
        const a = LAND[j], b = LAND[i], dx = b[0] - a[0], dz = b[1] - a[1];
        const x = p.x - a[0], z = p.z - a[1];
        if ((a[1] > p.z) !== (b[1] > p.z) && x < dx * z / dz) inside = !inside;
        const t = Math.min(1, Math.max(0, (x * dx + z * dz) / (dx * dx + dz * dz)));
        const u = x - t * dx, w = z - t * dz, d = u * u + w * w;
        if (d < best) { best = d; nx = u; nz = w; }
    }
    if (inside || best <= 1600) return;
    const excess = 1 - 40 / Math.sqrt(best);
    p.x -= nx * excess;
    p.z -= nz * excess;
    p.y = Math.max(p.y, heightAt(p.x, p.z) + clearance);
    const out = Math.max(0, (nx * v.x + nz * v.z) / best);
    v.x -= nx * out;
    v.z -= nz * out;
    body.aabbNeedsUpdate = true;
}

function placeholder(THREE, heightAt) {
    const geometry = new THREE.PlaneGeometry(3328, 3328, 104, 104);
    geometry.rotateX(-Math.PI / 2);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x79905a, flatShading: true }));
}

function drawLand(ctx, x, z, scale) {
    ctx.fillStyle = '#507455';
    ctx.beginPath();
    for (let i = 0; i < LAND.length; i++) {
        const px = (LAND[i][0] - x) * scale, py = (LAND[i][1] - z) * scale;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
}

export function installWorld2({ THREE, CANNON, scene, physicsWorld, material, profile, player, state }) {
    // On a first visit the dynamic imports can precede service worker activation.
    // Replay those same-origin reads once under the worker for its runtime cache.
    const sw = navigator.serviceWorker;
    if (sw && !sw.controller) {
        sw.addEventListener('controllerchange', () => {
            for (const file of ['index.js', 'terrain.js', 'base.js', 'cresta-data.js', 'chunks.js']) {
                fetch(new URL(file, import.meta.url)).catch(() => {});
            }
        }, { once: true });
    }
    const start = performance.now();
    const { heightAt } = bakeTerrain();
    const bakeMs = performance.now() - start;
    const chunks = stream(CANNON, physicsWorld, heightAt, profile, 'Trimesh', material);
    const sleeping = new Set();
    const radius2 = chunks.load ** 2;
    let updateMs = 0;
    function update(x, z, dt) {
        const t = performance.now();
        const driving = state.mode === 'CAR';
        const focus = driving ? state.currentVehicle.chassisBody : player;
        limit(focus, heightAt, driving ? 0.17 : 1.22);
        x = focus.position.x;
        z = focus.position.z;
        // Record ownership before S1 sleeps distant bodies. Never unpark the driver.
        for (const body of physicsWorld.bodies) {
            if (body.type !== CANNON.Body.DYNAMIC) continue;
            if (driving && body === player) { sleeping.delete(body); continue; }
            const p = body.position;
            if ((p.x - x) ** 2 + (p.z - z) ** 2 > radius2) {
                if (body.sleepState !== CANNON.Body.SLEEPING) sleeping.add(body);
            } else if (sleeping.delete(body)) body.wakeUp();
        }
        chunks.update(x, z);
        updateMs = performance.now() - t;
    }
    const ready = Promise.resolve().then(() => {
        chunks.prime(spawn.x, spawn.z);
        scene.add(placeholder(THREE, heightAt));
    });
    const extent = Math.max(...LAND.map(([x, z]) => Math.max(Math.abs(x - spawn.x), Math.abs(z - spawn.z))));
    return { ready, PLACES, heightAt, prime: chunks.prime, update, districtAt, drawLand, extent, bakeMs,
        get chunks() { return chunks.active.size; },
        get tris() { return chunks.active.size * 512; },
        get updateMs() { return updateMs; } };
}
