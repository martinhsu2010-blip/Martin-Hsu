// T-032 L1 S2c-4: water depth physics for the player and the player's car. W2.update calls update() before
// physicsWorld.step; updatePlayer and vehicle.update rewrite the player's horizontal velocity and every
// wheel's engineForce after the step, so every rule below scales this frame's value and never accumulates.
import { installSplash } from './splash.js';

export const RULES = Object.freeze({
    minDepth: 0.05,
    wadeFrom: 0.25, wadeTo: 1.2, wadeCut: 0.62,     // horizontal speed 1 - 0.62 s(0.25, 1.2, d)
    stand: 1.22, float: 0.55,                        // centre above the bed / below the surface
    swimDepth: 1.8, swimCap: 2.0, jumpKill: 3.5,
    follow: 4, followMax: 3, followRate: 8,          // vy += (clamp((yT - y) * 4, -3, 3) - vy) * min(1, 8 dt)
    sinkDepth: 0.4, sinkDrag: 6,
    lagoonDrift: 0.5, riverDrift: 0.5 * 1.15, riverDepth: 0.4,
    carK0: 0.4, carK1: 2.2, carKFrom: 0.2, carKTo: 1.0,
    engineFrom: 0.35, engineTo: 0.9,
    carSinkDepth: 0.6, carSinkDrag: 5, carRest: 0.62,
    deep: 1.2, wait: 5, retry: 2,
    searchStep: 4, searchReach: 160, searchDirs: 16, shoreH: 0.6, slope: 0.25, lift: 1.15,
    splashDepth: 0.25, splashGap: 0.25, splashSpeed: 1.5, dropSpeed: 3,
});
const R = RULES;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const wadeFactor = d => 1 - R.wadeCut * ss(R.wadeFrom, R.wadeTo, d);
export const carDamping = d => R.carK0 + R.carK1 * ss(R.carKFrom, R.carKTo, d);
export const engineFactor = d => 1 - ss(R.engineFrom, R.engineTo, d);
export const swimTarget = (bed, level) => Math.max(bed + R.stand, level - R.float);

// lagoonCurrent(x, z, dir) is water.js's helper (passed in, so a harness that serves an older water.js still links).
export function installSwim({ THREE, CANNON, scene, physicsWorld, heightAt, waterAt, inLand, state, player,
    showBanner, onRecover, lagoonCurrent = () => 0, landing = null }) {
    const fx = installSplash(THREE, scene);
    const gravity = physicsWorld.gravity;
    const out = { level: 0, depth: 0, flow: [0, 0], kind: '' };
    const cam = { level: 0, depth: 0, flow: [0, 0], kind: '' };
    const dir = [0, 0];
    const tracks = new Map();
    const stats = { recoveries: 0, carTimer: 0 };
    let lastCar = null, clock = 0, lastRing = -1;
    const SLEEPING = CANNON.Body.SLEEPING;
    const track = body => {
        let t = tracks.get(body);
        if (!t) tracks.set(body, t = { wet: false, ring: 0, timer: 0 });
        return t;
    };
    const ring = (x, y, z) => {
        if (clock - lastRing < R.splashGap) return;
        lastRing = clock;
        fx.ring(x, y, z);
    };
    // Splash on entry and every 0.25 s while moving faster than 1.5 m/s in the water.
    function splash(t, p, v, level, wet) {
        if (!wet) { t.wet = false; return; }
        const speed = Math.sqrt(v.x * v.x + v.z * v.z);
        if (!t.wet) {
            t.wet = true;
            t.ring = clock;
            ring(p.x, level, p.z);
            const impact = Math.sqrt(speed * speed + v.y * v.y);
            if (impact >= R.dropSpeed) fx.drops(p.x, level, p.z, impact);
        } else if (speed > R.splashSpeed && clock - t.ring >= R.splashGap) {
            t.ring = clock;
            ring(p.x, level, p.z);
        }
    }

    function stepPlayer(body, dt) {
        if (body.sleepState === SLEEPING) return;
        const p = body.position;
        const r = waterAt(p.x, p.z, out);
        if (r === null || r.depth < R.minDepth) {
            const t = tracks.get(body);
            if (t) t.wet = false;
            return;
        }
        const d = r.depth, level = r.level, bed = level - d, v = body.velocity, t = track(body);
        if (p.y - R.stand >= level) { t.wet = false; return; } // above the water (jump, fall)
        const f = wadeFactor(d);
        v.x *= f;
        v.z *= f;
        if (d >= R.swimDepth) {
            const hs = Math.sqrt(v.x * v.x + v.z * v.z);
            if (hs > R.swimCap) { v.x *= R.swimCap / hs; v.z *= R.swimCap / hs; }
            if (v.y > R.jumpKill) v.y = 0;
        }
        const line = bed + R.stand;
        if (d >= R.sinkDepth && p.y < level && p.y > line + 0.01) {
            const yT = Math.max(line, level - R.float);
            v.y *= Math.exp(-R.sinkDrag * dt);
            // A plunge faster than the swim range (3 m/s) is slowed by the drag alone (dip ~ v / 6), then follows yT.
            if (Math.abs(v.y) <= R.followMax) v.y += (Math.min(R.followMax, Math.max(-R.followMax, (yT - p.y) * R.follow)) - v.y) * Math.min(1, R.followRate * dt);
            v.y -= gravity.y * dt; // no gravity pull below the surface: cancel the step's gravity
        }
        if (r.kind === 'sea') {
            const s = lagoonCurrent(p.x, p.z, dir);
            if (s > 0) { v.x += R.lagoonDrift * s * dir[0]; v.z += R.lagoonDrift * s * dir[1]; }
        } else if (r.kind === 'river' && d >= R.riverDepth) {
            v.x += R.riverDrift * r.flow[0];
            v.z += R.riverDrift * r.flow[1];
        }
        splash(t, p, v, level, d >= R.splashDepth);
    }

    // Nearest safe shore point: 16 directions, 4 m steps, up to 160 m.
    function recover(car) {
        const b = car.chassisBody, p = b.position;
        // T-032 L3b-1: between quay walls (?cbd=1) the car goes back to a clear place on the nearest walk.
        const quay = landing && landing(p.x, p.z);
        if (quay) {
            place(car, quay.x, quay.y + R.lift, quay.z, quay.yaw);
            stats.recoveries++;
            if (showBanner) showBanner(() => (document.documentElement.lang === 'en' ? 'Car towed back to shore' : '車輛已拖回岸邊'), () => '');
            if (onRecover) onRecover(quay.x, quay.z);
            return true;
        }
        for (let s = R.searchStep; s <= R.searchReach; s += R.searchStep) {
            for (let k = 0; k < R.searchDirs; k++) {
                const a = k * 2 * Math.PI / R.searchDirs, ca = Math.cos(a), sa = Math.sin(a);
                const x = p.x + ca * s, z = p.z + sa * s, h = heightAt(x, z);
                if (h < R.shoreH || waterAt(x, z, out) !== null) continue;
                const gx = (heightAt(x + 1, z) - heightAt(x - 1, z)) / 2, gz = (heightAt(x, z + 1) - heightAt(x, z - 1)) / 2;
                if (gx * gx + gz * gz > R.slope * R.slope || !inLand(x, z)) continue;
                const yaw = gx * gx + gz * gz > 4e-4 ? Math.atan2(gx, gz) : Math.atan2(ca, sa);
                place(car, x, h + R.lift, z, yaw);
                stats.recoveries++;
                if (showBanner) showBanner(() => (document.documentElement.lang === 'en' ? 'Car towed back to shore' : '車輛已拖回岸邊'), () => '');
                if (onRecover) onRecover(x, z);
                return true;
            }
        }
        return false;
    }
    // The wheel and suspension reset the game runs for a teleported car (resetTrafficBody, index.html).
    function place(car, x, y, z, yaw) {
        const body = car.chassisBody;
        body.position.set(x, y, z);
        body.quaternion.setFromEuler(0, yaw, 0);
        body.velocity.setZero(); body.angularVelocity.setZero(); body.force.setZero(); body.torque.setZero();
        body.previousPosition.copy(body.position); body.interpolatedPosition.copy(body.position);
        body.previousQuaternion.copy(body.quaternion); body.interpolatedQuaternion.copy(body.quaternion);
        body.aabbNeedsUpdate = true; body.updateAABB(); physicsWorld.broadphase.dirty = true;
        car.prevFwdSpeed = 0; car.smoothAccel = 0;
        if (car.chassisGroup) { car.chassisGroup.position.copy(body.position); car.chassisGroup.quaternion.copy(body.quaternion); }
        for (let i = 0; i < car.vehicle.wheelInfos.length; i++) {
            const wheel = car.vehicle.wheelInfos[i];
            wheel.engineForce = 0; wheel.brake = 0; wheel.steering = 0;
            wheel.suspensionLength = wheel.suspensionRestLength; wheel.suspensionForce = 0;
            wheel.suspensionRelativeVelocity = 0; wheel.deltaRotation = 0; wheel.raycastResult.reset();
            car.vehicle.updateWheelTransform(i);
            if (car.wheelMeshes && car.wheelMeshes[i]) {
                car.wheelMeshes[i].position.copy(wheel.worldTransform.position);
                car.wheelMeshes[i].quaternion.copy(wheel.worldTransform.quaternion);
            }
        }
    }

    function stepCar(car, dt) {
        const b = car.chassisBody;
        if (b.sleepState === SLEEPING) return;
        const p = b.position;
        const r = waterAt(p.x, p.z, out);
        if (r === null || r.depth < R.minDepth) {
            const t = tracks.get(b);
            if (t) { t.wet = false; t.timer = 0; }
            return;
        }
        const d = r.depth, level = r.level, bed = level - d, v = b.velocity, t = track(b);
        if (p.y - R.carRest < level) { // wheels in the water (not flying over it)
            const k = Math.exp(-carDamping(d) * dt);
            v.x *= k;
            v.z *= k;
            const e = engineFactor(d), wheels = car.vehicle.wheelInfos;
            if (e < 1) for (let i = 0; i < wheels.length; i++) wheels[i].engineForce = e > 0 ? wheels[i].engineForce * e : 0;
            if (d >= R.carSinkDepth && p.y > bed + R.carRest + 0.02) v.y *= Math.exp(-R.carSinkDrag * dt);
            splash(t, p, v, level, d >= R.splashDepth);
        } else t.wet = false;
        // Deep water below a dry deck must not start the five-second tow timer.
        const onDeck = p.y - R.carRest >= level && car.deckHeightAt && car.deckHeightAt(p.x, p.z, p.y) !== null;
        if (d >= R.deep && !onDeck) {
            t.timer += dt;
            if (t.timer >= R.wait) t.timer = recover(car) ? 0 : R.wait - R.retry;
        } else t.timer = 0;
        stats.carTimer = t.timer;
    }

    function update(dt, driving) {
        dt = Math.min(Math.max(dt, 0), 0.1);
        clock += dt;
        if (driving) {
            const car = state.currentVehicle;
            if (car && car.chassisBody && car.vehicle) { lastCar = car; stepCar(car, dt); }
        } else {
            if (lastCar) { const t = tracks.get(lastCar.chassisBody); if (t) t.timer = 0; lastCar = null; }
            stepPlayer(player, dt);
        }
        if (fx.active) fx.update(dt);
    }

    function prime() {
        for (const t of tracks.values()) { t.timer = 0; t.wet = false; }
        stats.carTimer = 0;
    }

    // Underwater tint from the final camera (scene.onBeforeRender). The camera is held >= heightAt + 0.6 above
    // a river and every river level is heightAt + 0.25, so only the sea (y < 0) or a cockpit camera can be under.
    let overlay = null, shown = -1;
    if (typeof document !== 'undefined' && document.body) {
        overlay = document.createElement('div');
        overlay.dataset.w2 = 'underwater';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:none;background:rgb(10,70,85);opacity:0';
        // First in the body: the touch controls (also z-index 30, later in the DOM) stay above the tint.
        document.body.prepend(overlay);
    }
    function underwater(position, cockpit) {
        if (!overlay) return;
        let a = 0;
        if (position.y < 0 || cockpit) {
            const r = waterAt(position.x, position.z, cam);
            if (r !== null) {
                const under = r.level - position.y;
                if (under > 0.05) a = 0.35 + 0.35 * Math.min(1, (under - 0.05) / 1.45);
            }
        }
        a = Math.round(a * 100) / 100;
        if (a !== shown) { shown = a; overlay.style.opacity = String(a); }
    }

    return { update, prime, stepPlayer, stepCar, underwater, fx, stats, RULES,
        get overlay() { return overlay; } };
}
