"""T-032 L1 S2c-4 browser check: water depth physics (wading, swimming, sinking, current, car ford, stall,
sinking and recovery), splash effects, underwater overlay and the depth-based sea colour.

Run at the repo root with Playwright 1.55.0 and Chromium on PATH:
    python3 tools/world2/swim_check.py [--base SHA] [--shots DIR] [--no-budgets] [PROFILE ...]

Every profile loads the page twice: with the baseline js/world2/index.js, water.js and clipmap.js (served
from git, everything else from the working tree) and with the head. Gates apply to the head; the baseline
value is printed next to each one (on the baseline there is no water physics, so W2.swim is absent and the
direct swim steps used below are no-ops). The animate loop is held after the first frame (hw2_check INIT).

Bodies. "w2" runs call the real world2.update(x, z, 1/60) with the real PLAYER.body (STATE.mode FOOT) or the
real WORLD.vehicles[0] (STATE.mode CAR) and integrate them by hand in the order the game uses: W2.update, then
the step (gravity, v * dt), then the game's own per-frame rewrite (updatePlayer: horizontal velocity from the
input, snap to heightAt + 1.22 and zero a negative vy, the 6.2 m/s jump; vehicle.update: every wheel's
engineForce rewritten, here 2000 N full throttle or 0). limit() keeps every body within 40 m of the LAND
polygon, and the deepest water there is about 2.5 m (measured on every coast edge), so the d = 3 m and d = 5 m
cases run the same rule code through W2.swim.stepPlayer / stepCar (what W2.update calls for the focus body)
with a stub body at real sea positions just past the buffer. "e2e" runs drive the real game loop:
STATE.time += dt, updateTrafficPhysics() (which calls W2.update), physicsWorld.step(1/60, dt, 3),
PLAYER.updatePlayer(dt), every vehicle.update(dt), with INPUT.forward and CAM.yaw as the input.

Sites (found at run time, printed): east coast transects at z = -1000 and z = -350 (depth grows with x);
lagoon centreline riverCenter(x); river centre at x = -500.
  1 wading:  east coast contour points at d 0.1/0.5/0.9/1.3, 4.2 m/s along the contour each frame: 1 s
             displacement / 4.2 m >= 0.97, 0.86-0.92, 0.50-0.56, 0.36-0.42 (w2).
  2 swimming: d = 3 (stub) and the 38 m buffer point d ~2.4 (w2), running 8.8 m/s along the contour, with
             jump held: horizontal speed <= 2.1 m/s; |y - (level - 0.55)| <= 0.08 from 3 s on; y rise over the
             settled level <= 0.05 m.
  3 falling in: dropped from level + 6 onto d = 5 (stub): lowest y in [level - 2.2, level - 0.8], back within
             0.15 m of level - 0.55 within 4 s; onto d = 1.0 (w2): stands, y >= bed + 1.2 always.
  4 never stuck (e2e): start 38 m out on the Cresta-side edge 19 and the east-coast edges 9 and 12 (d ~1.8-2.3:
             the buffer edge is no deeper), and in the lagoon at x = 100 and x = 380 off the centreline toward -z
             at the first point within 40 m of dry ground; walk toward the nearest dry point: d < 0.25 within 30 s.
             Also from the lagoon centreline (info, 90 s: the shore is 70-100 m away there). On every run
             y >= bed + 1.2 always and floating (|y - (level - 0.55)| <= 0.3) while d >= 2.0 after 1 s.
  5 current: lagoon x = 100, no input: +x drift 0.30-0.55 m/s over 5-6 s; river x = -500 standing: drift
             along flow 0.4-0.7 m/s (w2).
  6 car ford and stall (w2, car): entering the lagoon along +x at 25 m/s, full throttle: speed 0.5 s after
             entry >= 60 % of entry speed; launched at d 0.85 along +x at 25 m/s: once d >= 0.9 every
             engineForce is 0 and speed <= 3 m/s within 4 s; river d 0.5: engine factor 0.82 +- 0.03,
             throttle off for 1 s at a fixed point: v / v0 = exp(-1.1) +- 5 %.
  7 car sinking and recovery (stub car = the real car through W2.swim.stepCar): dropped from level + 4 onto
             d = 3: |vy| <= 2.5 from 1 s after entry; reaches its rest height 0.6-2.5 s after entry; after 5 s
             at d >= 1.2 it is moved to h >= 0.6, waterAt null, <= 160 m, facing uphill, speed 0, every
             wheel suspensionLength == restLength, banner '車輛已拖回岸邊' written once; timer reset by
             W2.prime (fast travel) and by one frame on dry ground; 8 s at d ~1.0 never recovers.
  8 budgets: idle draw calls, triangles, geometries, textures, water calls/tris/textures identical to the
             baseline at the water_check poses (PHONE_LOW, DESKTOP_HIGH); 8 rings + 48 droplets alive:
             calls <= idle + 2, triangles <= idle + 400; updateMs p95 <= 4, max <= 8 with them alive;
             retained heap over 600 splash frames <= 32 KB; dry W2.update path retained heap over 1200 frames
             <= baseline + 4 KB; overlay opacity 0 above water, >= 0.35 at 0.1 m under, >= 0.65 at 1.5 m
             under, pointer-events none, z-index < 80.
  9 colour: top-down 10 m above the water at depth ~0.8, 2.5, 8 and >= 15 m on both transects, 1.5 m patch:
             luma strictly decreasing; hue 170-205 and HSV sat >= 0.30 at 0.8 and 2.5 m; 15 m B >= 1.8 R and
             luma <= 0.22; 0.8 m luma >= 0.33. Luma = Rec. 709 weights on sRGB (0..1).
 10 screenshots (--shots DIR, DESKTOP_HIGH, page screenshots so the DOM overlay shows).
"""
import argparse
import base64
import http.server
import json
from pathlib import Path
import shutil
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright
from hw2_check import INIT, PROFILES, Quiet, SAVE
from water_check import BUDGET_EVAL, POSES

# main 82e7759 (code identical to release vh-2026-12-18-02, 8c0d3b3; 82e7759 only adds the S2c-4 spec).
BASE_SHA = '82e7759'
BASE_FILES = ('js/world2/water.js', 'js/world2/clipmap.js', 'js/world2/index.js')
QUERY = '?world=2&fps=1'
# T-034: budgets are paired without the sky, which the baseline does not have; sky=0 draws exactly what main draws
# (sky_check.py K7) and the sky's own budget is sky_check.py B1-B7.
BUDGET_QUERY = '?world=2&fps=1&city=1&house=1&kit=1&light=1&sky=0'

COMMON = r"""
    const V = __VH, { world2: w, PLAYER, STATE, WORLD, CAM, INPUT, camera, scene, renderer, physicsWorld, THREE: T, CANNON: C } = V;
    const TM = await import(new URL('js/world2/terrain.js', location.href).href);
    const WM = await import(new URL('js/world2/water.js', location.href).href);
    const LAND = TM.LAND;
    const S = w.swim || null;
    const G = -physicsWorld.gravity.y;
    const DT = 1 / 60;
    const out = { level: 0, depth: 0, flow: [0, 0], kind: '' };
    // A copy: waterAt fills one shared object.
    const wat = (x, z) => {
        const r = w.waterAt(x, z, out);
        return r && r.depth >= 0.05 ? { level: r.level, depth: r.depth, flow: [r.flow[0], r.flow[1]], kind: r.kind } : null;
    };
    const depth = (x, z) => { const r = wat(x, z); return r ? r.depth : 0; };
    const H = (x, z) => w.heightAt(x, z);
    const r3 = v => Math.round(v * 1000) / 1000;
    // Polygon distance (negative inside) and outward normal of the nearest edge.
    function poly(x, z) {
        let inside = false, best = Infinity, nx = 0, nz = 0;
        for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
            const a = LAND[j], b = LAND[i], dx = b[0] - a[0], dz = b[1] - a[1], px = x - a[0], pz = z - a[1];
            if ((a[1] > z) !== (b[1] > z) && px < dx * pz / dz) inside = !inside;
            const t = Math.min(1, Math.max(0, (px * dx + pz * dz) / (dx * dx + dz * dz)));
            const u = px - t * dx, v = pz - t * dz, d = u * u + v * v;
            if (d < best) { best = d; nx = u; nz = v; }
        }
        const d = Math.sqrt(best);
        return { d: inside ? -d : d, inside };
    }
    // S2e-2 moved the shore west of x=2500 and put a bay at z=200.
    const coastZ = -1000;
    // First x along an east-coast transect where the depth reaches `target`.
    function eastX(z, target) {
        let x = 1950;
        while (x < 2800 && -H(x, z) < target) x += 0.05;
        return r3(x);
    }
    // Unit contour direction (perpendicular to the bed gradient).
    function contour(x, z) {
        const gx = H(x + 1, z) - H(x - 1, z), gz = H(x, z + 1) - H(x, z - 1), n = Math.hypot(gx, gz) || 1;
        return [-gz / n, gx / n];
    }
    const yawOf = (dx, dz) => Math.atan2(dx, dz);
    const car = WORLD.vehicles[0];
    const cb = car.chassisBody;
    function setYaw(body, yaw) { body.quaternion.setFromEuler(0, yaw, 0); }
    function fwdOf(body) { const f = body.quaternion.vmult(new C.Vec3(0, 0, 1)); return [f.x, f.z]; }
    const stubBody = () => ({ position: new C.Vec3(), velocity: new C.Vec3(), angularVelocity: new C.Vec3(),
        quaternion: new C.Quaternion(), type: C.Body.DYNAMIC, sleepState: 0, mass: 75 });
    // Hand integration shared by the w2 and stub runs (see the module docstring).
    function playerFrame(body, step, input, speed, jump) {
        step();
        const p = body.position, v = body.velocity;
        v.y -= G * DT;
        p.x += v.x * DT; p.y += v.y * DT; p.z += v.z * DT;
        v.x = input[0] * speed; v.z = input[1] * speed;
        const tH = H(p.x, p.z);
        if (p.y < tH + 1.22) { p.y = tH + 1.22; if (v.y < 0) v.y = 0; }
        if (jump && Math.abs(v.y) < 0.35 && p.y - tH < 1.25) v.y = 6.2;
        body.aabbNeedsUpdate = true;
    }
    function w2Player() {
        STATE.mode = 'FOOT';
        const body = PLAYER.body;
        return { body, step: () => w.update(body.position.x, body.position.z, DT) };
    }
    function stubPlayer() {
        const body = stubBody();
        return { body, step: () => { if (S) S.stepPlayer(body, DT); } };
    }
    function place(body, x, y, z, vx = 0, vy = 0, vz = 0) {
        body.position.set(x, y, z); body.velocity.set(vx, vy, vz);
        if (body.angularVelocity) body.angularVelocity.set(0, 0, 0);
        body.aabbNeedsUpdate = true;
    }
    function carFrame(step, throttle, rest) {
        step();
        const p = cb.position, v = cb.velocity, f = fwdOf(cb);
        let F = 0;
        for (const wi of car.vehicle.wheelInfos) F += wi.engineForce;
        const a = F / cb.mass;
        v.x += f[0] * a * DT; v.z += f[1] * a * DT;
        v.y -= G * DT;
        p.x += v.x * DT; p.y += v.y * DT; p.z += v.z * DT;
        const tH = H(p.x, p.z);
        if (p.y < tH + rest) { p.y = tH + rest; if (v.y < 0) v.y = 0; }
        cb.aabbNeedsUpdate = true;
        cb.wakeUp();
        for (let i = 0; i < 4; i++) car.vehicle.applyEngineForce(throttle ? 2000 : 0, i);
        return F;
    }
    function w2Car() {
        STATE.mode = 'CAR'; STATE.currentVehicle = car;
        return () => w.update(cb.position.x, cb.position.z, DT);
    }
    const stubCar = () => () => { if (S) S.stepCar(car, DT); };
    function footMode() { STATE.mode = 'FOOT'; }
"""

PHYS = r"""async () => {
""" + COMMON + r"""
    const res = {};
    const REST = 0.62; // chassis centre above the bed when resting on its wheels (measured: e2e car run)
    // --- 1 wading
    res.wading = [];
    for (const d of [0.1, 0.5, 0.9, 1.3]) {
        const x = eastX(coastZ, d), z = coastZ, dir = contour(x, z), P = w2Player();
        w.prime(x, z);
        place(P.body, x, H(x, z) + 1.22, z, dir[0] * 4.2, 0, dir[1] * 4.2);
        for (let i = 0; i < 60; i++) playerFrame(P.body, P.step, dir, 4.2, false);
        const moved = Math.hypot(P.body.position.x - x, P.body.position.z - z);
        res.wading.push({ d, x, depthEnd: r3(depth(P.body.position.x, P.body.position.z)), ratio: r3(moved / 4.2) });
    }
    // --- 2 swimming
    function swim(P, x, z) {
        const r = wat(x, z), level = r.level, dir = contour(x, z);
        place(P.body, x, Math.max(H(x, z) + 1.22, level - 0.55), z);
        let vmax = 0, settleErr = 0, ymax = -Infinity, ys = [];
        for (let i = 0; i < 300; i++) {
            const p0x = P.body.position.x, p0z = P.body.position.z;
            playerFrame(P.body, P.step, dir, 8.8, i >= 120);
            const hs = Math.hypot(P.body.position.x - p0x, P.body.position.z - p0z) / DT;
            if (i > 2) vmax = Math.max(vmax, hs);
            const lv = wat(P.body.position.x, P.body.position.z);
            const target = (lv ? lv.level : 0) - 0.55;
            if (i >= 180) settleErr = Math.max(settleErr, Math.abs(P.body.position.y - target));
            if (i >= 120) ymax = Math.max(ymax, P.body.position.y - target);
        }
        return { x, z, d: r3(r.depth), vmax: r3(vmax), settleErr: r3(settleErr), jumpRise: r3(ymax) };
    }
    {
        const x3 = eastX(coastZ, 3.0);
        res.swimStub = swim(stubPlayer(), x3, coastZ);
        // 38 m outside the polygon on the east coast transect.
        let xb = 1950; while (poly(xb, coastZ).d < 38) xb += 0.25;
        w.prime(xb, coastZ);
        res.swimW2 = swim(w2Player(), xb, coastZ);
        res.swimW2.poly = r3(poly(xb, coastZ).d);
    }
    // --- 3 falling in
    {
        const x5 = eastX(coastZ, 5.0), z = coastZ, P = stubPlayer(), level = 0;
        place(P.body, x5, level + 6, z);
        let ymin = Infinity, tBack = null, entered = null;
        for (let i = 0; i < 600; i++) {
            playerFrame(P.body, P.step, [0, 0], 0, false);
            const y = P.body.position.y;
            if (entered === null && y < level) entered = i;
            ymin = Math.min(ymin, y);
            if (entered !== null && ymin < level - 0.7 && tBack === null && Math.abs(y - (level - 0.55)) <= 0.15) tBack = (i - entered) * DT;
            if (tBack !== null && Math.abs(y - (level - 0.55)) > 0.15) tBack = null;
        }
        res.fall5 = { x: x5, d: r3(depth(x5, z)), ymin: r3(ymin - level), tBack: tBack === null ? null : r3(tBack) };
        const x1 = eastX(coastZ, 1.0), Q = w2Player();
        w.prime(x1, z);
        const r = wat(x1, z), bed = H(x1, z);
        place(Q.body, x1, r.level + 6, z);
        let low = Infinity, yEnd = 0;
        for (let i = 0; i < 240; i++) {
            playerFrame(Q.body, Q.step, [0, 0], 0, false);
            low = Math.min(low, Q.body.position.y - (H(Q.body.position.x, Q.body.position.z) + 1.2));
            yEnd = Q.body.position.y - bed;
        }
        res.fall1 = { x: x1, d: r3(r.depth), lowAboveBedLine: r3(low), yEndAboveBed: r3(yEnd) };
    }
    // --- 5 current
    {
        const P = w2Player(), x = 100, z = WM.riverCenter(100);
        w.prime(x, z);
        place(P.body, x, H(x, z) + 1.22, z);
        let x5 = 0, z5 = 0;
        for (let i = 0; i < 360; i++) {
            playerFrame(P.body, P.step, [0, 0], 0, false);
            if (i === 299) { x5 = P.body.position.x; z5 = P.body.position.z; }
        }
        res.lagoonDrift = { x, d: r3(depth(x, z)), vx: r3(P.body.position.x - x5), vz: r3(P.body.position.z - z5) };
        const xr = -500, zr = WM.riverCenter(-500), R = w2Player();
        w.prime(xr, zr);
        const fl = wat(xr, zr);
        const flow = [fl.flow[0], fl.flow[1]], kind = fl.kind;
        place(R.body, xr, H(xr, zr) + 1.22, zr);
        for (let i = 0; i < 60; i++) playerFrame(R.body, R.step, [0, 0], 0, false);
        const ax = R.body.position.x, az = R.body.position.z;
        for (let i = 0; i < 60; i++) playerFrame(R.body, R.step, [0, 0], 0, false);
        res.riverDrift = { kind, d: r3(fl.depth), along: r3((R.body.position.x - ax) * flow[0] + (R.body.position.z - az) * flow[1]) };
    }
    footMode();
    // --- 6 car ford and stall
    {
        const step = w2Car();
        let x = -12, z = WM.riverCenter(-12);
        w.prime(x, z);
        place(cb, x, H(x, z) + REST, z, 25, 0, 0); setYaw(cb, Math.PI / 2);
        for (let i = 0; i < 4; i++) car.vehicle.applyEngineForce(2000, i);
        let entryI = null, vEntry = 0, v05 = 0, dEntry = 0;
        for (let i = 0; i < 120; i++) {
            carFrame(step, true, REST);
            const sp = Math.hypot(cb.velocity.x, cb.velocity.z);
            if (entryI === null && depth(cb.position.x, cb.position.z) >= 0.05) { entryI = i; vEntry = sp; }
            if (entryI !== null && i === entryI + 30) { v05 = sp; dEntry = depth(cb.position.x, cb.position.z); }
        }
        res.ford = { entryX: entryI === null ? null : r3(-12 + 25 * entryI * DT), vEntry: r3(vEntry), v05: r3(v05), ratio: r3(v05 / Math.max(1e-6, vEntry)), dAt05: r3(dEntry) };
        x = -12; while (depth(x, WM.riverCenter(x)) < 0.85) x += 0.25;
        z = WM.riverCenter(x);
        w.prime(x, z);
        place(cb, x, H(x, z) + REST, z, 25, 0, 0); setYaw(cb, Math.PI / 2);
        for (let i = 0; i < 4; i++) car.vehicle.applyEngineForce(2000, i);
        let crossI = null, nonZero = 0, maxAfter4 = 0, deepFrames = 0;
        for (let i = 0; i < 600; i++) {
            const d = depth(cb.position.x, cb.position.z);
            const F = carFrame(step, true, REST);
            // F is the force the step used: the value W2.update left on the wheels this frame.
            if (d >= 0.9) {
                deepFrames++;
                if (crossI === null) crossI = i;
                if (F !== 0) nonZero++;
            }
            if (crossI !== null && i >= crossI + 240) maxAfter4 = Math.max(maxAfter4, Math.hypot(cb.velocity.x, cb.velocity.z));
        }
        res.stall = { startX: r3(x), crossX: crossI, deepFrames, nonZeroEngineFrames: nonZero, speedAfter4s: r3(maxAfter4) };
        const xr = -500, zr = WM.riverCenter(-500);
        w.prime(xr, zr);
        place(cb, xr, H(xr, zr) + REST, zr, 10, 0, 0); setYaw(cb, Math.PI / 2);
        for (let i = 0; i < 4; i++) car.vehicle.applyEngineForce(2000, i);
        step();
        const factor = car.vehicle.wheelInfos[0].engineForce / 2000;
        place(cb, xr, H(xr, zr) + REST, zr, 10, 0, 0);
        for (let i = 0; i < 4; i++) car.vehicle.applyEngineForce(0, i);
        for (let i = 0; i < 60; i++) { carFrame(step, false, REST); cb.position.x = xr; cb.position.z = zr; }
        res.river = { d: r3(depth(xr, zr)), engineFactor: r3(factor), v1s: r3(Math.hypot(cb.velocity.x, cb.velocity.z) / 10), expected: r3(Math.exp(-1.1)) };
    }
    // --- 7 car sinking and recovery
    {
        const banner = document.getElementById('banner-title');
        let writes = 0;
        const mo = new MutationObserver(() => { if (banner.textContent.includes('拖回')) writes++; });
        mo.observe(banner, { childList: true, characterData: true, subtree: true });
        const flush = () => new Promise(r => setTimeout(r, 0));
        footMode();
        const inner = stubCar();
        const x3 = eastX(coastZ, 3.0), z = coastZ, level = 0, bed = H(x3, z);
        place(cb, x3, level + 4, z); setYaw(cb, -Math.PI / 2);
        let entryI = null, bedI = null, vyMaxAfter1 = 0, recovered = null, frameI = 0;
        const start = [x3, z];
        // Read the recovered state right after the swim step, before the hand integration moves it again.
        const step = () => {
            const bx = cb.position.x, bz = cb.position.z;
            inner();
            if (!recovered && Math.hypot(cb.position.x - bx, cb.position.z - bz) > 5) {
                const p = cb.position, f = fwdOf(cb);
                recovered = { i: frameI, t: r3((frameI - (entryI ?? 0)) * DT), x: r3(p.x), z: r3(p.z), h: r3(H(p.x, p.z)), y: r3(p.y - H(p.x, p.z)),
                    water: !!w.waterAt(p.x, p.z, out), dist: r3(Math.hypot(p.x - start[0], p.z - start[1])),
                    uphill: r3(H(p.x + 6 * f[0], p.z + 6 * f[1]) - H(p.x - 6 * f[0], p.z - 6 * f[1])),
                    speed: r3(cb.velocity.length() + cb.angularVelocity.length()),
                    engine: car.vehicle.wheelInfos.map(wi => wi.engineForce),
                    susp: car.vehicle.wheelInfos.every(wi => wi.suspensionLength === wi.suspensionRestLength) };
            }
        };
        for (let i = 0; i < 900 && !recovered; i++) {
            frameI = i;
            carFrame(step, false, REST);
            const y = cb.position.y;
            if (entryI === null && y < level) entryI = i;
            if (entryI !== null && i >= entryI + 60) vyMaxAfter1 = Math.max(vyMaxAfter1, Math.abs(cb.velocity.y));
            if (entryI !== null && bedI === null && y <= bed + REST + 0.02) bedI = i;
        }
        await flush();
        const w1 = writes;
        for (let i = 0; i < 180; i++) carFrame(step, false, REST);
        await flush();
        res.sink = { x: x3, d: r3(-bed), entryFrame: entryI, bedT: bedI === null ? null : r3((bedI - entryI) * DT),
            vyMaxAfter1: r3(vyMaxAfter1), recovered, bannerWrites: w1, bannerWritesAfter3s: writes };
        // timer reset: fast travel
        const runDeep = (n) => { let moved = false; for (let i = 0; i < n; i++) { const bx = cb.position.x; carFrame(step, false, REST); if (Math.abs(cb.position.x - bx) > 5) moved = true; } return moved; };
        const toBed = () => { place(cb, x3, bed + REST, z); setYaw(cb, -Math.PI / 2); };
        toBed();
        const a1 = runDeep(180);
        w.prime(x3, z);
        const a2 = runDeep(180);
        const a3 = runDeep(150);
        toBed();
        const b1 = runDeep(180);
        place(cb, x3 - 40, H(x3 - 40, z) + REST, z); runDeep(1);
        toBed();
        const b2 = runDeep(180);
        const b3 = runDeep(150);
        // never below 1.2
        let xs = 0; while (depth(xs, WM.riverCenter(xs)) < 1.0) xs += 0.25;
        const zs = WM.riverCenter(xs);
        w.prime(xs, zs);
        place(cb, xs, H(xs, zs) + REST, zs);
        let shallowMoved = false;
        for (let i = 0; i < 480; i++) { carFrame(step, false, REST); cb.position.x = xs; cb.position.z = zs; if (Math.abs(cb.position.y - (H(xs, zs) + REST)) > 3) shallowMoved = true; }
        const xr = -500, zr = WM.riverCenter(-500);
        place(cb, xr, H(xr, zr) + REST, zr);
        let riverMoved = false;
        for (let i = 0; i < 480; i++) { const bx = cb.position.x; carFrame(step, false, REST); if (Math.abs(cb.position.x - bx) > 5) riverMoved = true; }
        await flush();
        mo.disconnect();
        res.timer = { primeReset: !a1 && !a2 && a3, dryReset: !b1 && !b2 && b3, shallowD: r3(depth(xs, zs)), shallowRecovered: shallowMoved, riverRecovered: riverMoved, bannerTotal: writes };
    }
    footMode();
    STATE.currentVehicle = null;
    return res;
}"""

E2E = r"""async () => {
""" + COMMON + r"""
    footMode();
    function frame() {
        STATE.time += DT;
        V.updateTrafficPhysics();
        physicsWorld.step(1 / 60, DT, 3);
        PLAYER.updatePlayer(DT);
        WORLD.vehicles.forEach(v => v.update(DT));
    }
    // 38 m outward from the middle of a LAND edge (or a given point).
    function edgeStart(i) {
        const a = LAND[i], b = LAND[(i + 1) % LAND.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
        return [mx + dz / L * 38, mz - dx / L * 38];
    }
    function shoreDir(x, z) {
        for (let r = 2; r <= 200; r += 2) for (let k = 0; k < 32; k++) {
            const a = k * Math.PI / 16, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
            if (H(px, pz) > 0.5 && !wat(px, pz)) return [Math.cos(a), Math.sin(a), r];
        }
        return null;
    }
    // The lagoon is inside the polygon (no buffer edge): start on x = const, moving off the centreline toward
    // -z, at the first point within 40 m of dry ground (the coast analogue); the centreline starts are info.
    function lagoonStart(x) {
        let z = WM.riverCenter(x);
        while (shoreDir(x, z)[2] > 40) z -= 1;
        return [x, z];
    }
    const sites = [['cresta_edge19', ...edgeStart(19)], ['east_edge9', ...edgeStart(9)], ['east_edge12', ...edgeStart(12)],
        ['lagoon_x100', ...lagoonStart(100)], ['lagoon_x380', ...lagoonStart(380)],
        ['info_lagoon_centre_x100', 100, WM.riverCenter(100)], ['info_lagoon_centre_x380', 380, WM.riverCenter(380)]];
    const res = { stuck: [] };
    const body = PLAYER.body;
    for (const [name, x, z] of sites) {
        const limitS = name.startsWith('info_') ? 90 : 30;
        const r = wat(x, z), dir = shoreDir(x, z);
        w.prime(x, z);
        const y0 = Math.max(H(x, z) + 1.22, (r ? r.level : 0) - 0.55);
        place(body, x, y0, z);
        PLAYER.heading = yawOf(dir[0], dir[1]);
        CAM.yaw = PLAYER.heading;
        INPUT.forward = true; INPUT.shift = false;
        let t = null, low = Infinity, floatErr = 0, floatFrames = 0;
        for (let i = 0; i < limitS * 60; i++) {
            frame();
            const p = body.position, d = depth(p.x, p.z);
            low = Math.min(low, p.y - (H(p.x, p.z) + 1.2));
            if (i >= 60 && d >= 2.0) { floatFrames++; floatErr = Math.max(floatErr, Math.abs(p.y - (wat(p.x, p.z).level - 0.55))); }
            if (d < 0.25) { t = (i + 1) * DT; break; }
        }
        INPUT.forward = false;
        res.stuck.push({ name, x: r3(x), z: r3(z), d0: r3(r ? r.depth : 0), poly: r3(poly(x, z).d), shoreM: dir[2], t: t === null ? null : r3(t), lowAboveBedLine: r3(low), floatFrames, floatErr: r3(floatErr) });
    }
    // Info: the real car dropped from level + 4 into the lagoon at x = 380 (d ~2.4).
    {
        const car = WORLD.vehicles[0], cb = car.chassisBody, x = 380, z = WM.riverCenter(380), bed = H(x, z);
        STATE.mode = 'CAR'; STATE.currentVehicle = car;
        w.prime(x, z);
        place(cb, x, 4, z); setYaw(cb, Math.PI / 2);
        let entry = null, vy1 = null, rest = null, low = Infinity;
        const trace = [];
        for (let i = 0; i < 300; i++) {
            frame();
            const y = cb.position.y;
            if (entry === null && y < 0) entry = i;
            if (entry !== null && i === entry + 60) vy1 = cb.velocity.y;
            low = Math.min(low, y - bed);
            if (i % 30 === 0) trace.push(r3(y - bed));
        }
        res.carDrop = { x, d: r3(-bed), entryFrame: entry, vyAt1s: vy1 === null ? null : r3(vy1), lowAboveBed: r3(low), restAboveBed: r3(cb.position.y - bed), trace };
        // Info: rest height on dry ground (the REST used by the hand-integrated car runs).
        const xd = 96, zd = 28;
        w.prime(xd, zd);
        place(cb, xd, H(xd, zd) + 1.15, zd);
        for (let i = 0; i < 180; i++) frame();
        res.carRestDry = r3(cb.position.y - H(cb.position.x, cb.position.z));
        footMode(); STATE.currentVehicle = null;
    }
    return res;
}"""

FX = r"""async () => {
""" + COMMON + r"""
    // L3-1: a town whose build started at an earlier pose (Midvale, ~300 m from the water poses) stays
    // resident at the lagoon poses (566-580 m < 650 m unload) and finishes its sliced build on later
    // updates: let it finish before a measurement, so every count, timing and heap sample sees one scene.
    const settleTowns = async (x, z) => {
        if (!w.townsReady) return;
        await w.townsReady();
        const busy = () => [...w.towns.values()].some(t => !t.stats.ready && t.state !== 'idle');
        for (let i = 0; i < 4000 && busy(); i++) w.update(x, z, DT);
    };
    const res = {};
    const info = renderer.info;
    footMode();
    // Overlay: camera above, 0.1 m and 1.5 m under the sea at the east coast d = 8 point.
    {
        const x = eastX(coastZ, 8), z = coastZ;
        w.prime(x, z);
        const el = [...document.querySelectorAll('div')].find(e => e.dataset && e.dataset.w2 === 'underwater') || null;
        const probe = y => {
            camera.position.set(x, y, z); camera.rotation.set(-0.3, 0, 0); camera.updateMatrixWorld(true);
            w.update(PLAYER.body.position.x, PLAYER.body.position.z, DT);
            renderer.render(scene, camera);
            if (!el) return null;
            return +getComputedStyle(el).opacity;
        };
        res.overlay = { found: !!el, above: probe(2), under01: probe(-0.1), under15: probe(-1.5), back: probe(3) };
        if (el) { const cs = getComputedStyle(el); res.overlay.pointer = cs.pointerEvents; res.overlay.z = +cs.zIndex; res.overlay.position = cs.position; }
    }
    // Splash cost at the lagoon pose.
    {
        const pose = { x: 150, z: 300 };
        await settleTowns(pose.x, pose.z);
        w.prime(pose.x, pose.z);
        const y = H(pose.x, pose.z);
        camera.position.set(150, y + 16, 300); camera.lookAt(320, 0, 470); camera.updateMatrixWorld(true);
        w.update(pose.x, pose.z, DT);
        info.autoReset = false;
        const count = () => { info.reset(); renderer.render(scene, camera); return { calls: info.render.calls, tris: info.render.triangles, points: info.render.points }; };
        const idle = count();
        let active = null;
        if (S && S.fx) {
            for (let k = 0; k < 8; k++) S.fx.ring(200 + k * 3, 0, 380 + k * 2);
            S.fx.drops(210, 0, 385, 20);
            w.update(pose.x, pose.z, DT);
            active = count();
            active.rings = S.fx.ringCount; active.drops = S.fx.dropCount;
        }
        info.autoReset = true;
        res.splash = { idle, active };
    }
    // updateMs with 8 rings and 48 droplets alive every frame.
    {
        const x = 150, z = 400, times = [];
        await settleTowns(x, z);
        w.prime(x, z);
        place(PLAYER.body, x, H(x, z) + 1.22, z);
        for (let i = 0; i < 420; i++) {
            if (S && S.fx) {
                if (S.fx.ringCount < 8) for (let k = S.fx.ringCount; k < 8; k++) S.fx.ring(x + k, 0, z + k);
                if (S.fx.dropCount < 48) S.fx.drops(x, 0, z, 20);
            }
            w.update(x, z, DT);
            if (i >= 120) times.push(w.updateMs);
        }
        times.sort((a, b) => a - b);
        res.timing = { p95: r3(times[Math.floor(times.length * 0.95)]), max: r3(times.at(-1)), rings: S && S.fx ? S.fx.ringCount : null, drops: S && S.fx ? S.fx.dropCount : null };
    }
    // Retained heap: 600 frames of repeated splashes; 1200 dry frames.
    {
        const heap = async (fn) => {
            fn(60);
            gc(); gc(); await new Promise(r => setTimeout(r, 0)); gc();
            const h0 = performance.memory.usedJSHeapSize;
            fn();
            gc(); gc(); await new Promise(r => setTimeout(r, 0)); gc();
            return performance.memory.usedJSHeapSize - h0;
        };
        const x = 150, z = 400;
        await settleTowns(x, z);
        res.heapSplash = S && S.fx ? await heap((n = 600) => {
            for (let i = 0; i < n; i++) {
                if (i % 7 === 0) { S.fx.ring(x, 0, z); S.fx.drops(x, 0, z, 12); }
                w.update(x, z, DT);
            }
        }) : null;
        const xd = 110, zd = 26;
        w.prime(xd, zd);
        place(PLAYER.body, xd, H(xd, zd) + 1.22, zd);
        camera.position.set(xd, H(xd, zd) + 6, zd - 10); camera.updateMatrixWorld(true);
        const dry = (n = 1200) => { for (let i = 0; i < n; i++) { PLAYER.body.position.x = xd + (i % 2) * 0.01; w.update(PLAYER.body.position.x, zd, DT); } };
        res.heapDryRuns = [await heap(dry), await heap(dry), await heap(dry)];
        res.heapDry = Math.min(...res.heapDryRuns);
    }
    return res;
}"""

COLOUR = r"""async () => {
""" + COMMON + r"""
    const gl = renderer.getContext();
    footMode();
    const luma = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    function hsv(r, g, b) {
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        let h = 0;
        if (mx > mn) {
            if (mx === r) h = 60 * (((g - b) / (mx - mn)) % 6);
            else if (mx === g) h = 60 * ((b - r) / (mx - mn) + 2);
            else h = 60 * ((r - g) / (mx - mn) + 4);
        }
        return { h: h < 0 ? h + 360 : h, s: mx > 0 ? (mx - mn) / mx : 0 };
    }
    const v3 = new T.Vector3();
    function patch(x, z) {
        w.prime(x, z);
        camera.position.set(x, 10, z); camera.rotation.set(-Math.PI / 2, 0, 0); camera.updateMatrixWorld(true);
        place(PLAYER.body, 96, H(96, 24) + 1.22, 24);
        w.update(x, z, 0);
        camera.position.set(x, 10, z); camera.rotation.set(-Math.PI / 2, 0, 0); camera.updateMatrixWorld(true);
        renderer.render(scene, camera);
        const W_ = gl.drawingBufferWidth, H_ = gl.drawingBufferHeight, px = new Uint8Array(W_ * H_ * 4);
        gl.readPixels(0, 0, W_, H_, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let n = 0, R = 0, Gs = 0, B = 0;
        for (let a = -0.75; a <= 0.7501; a += 0.25) for (let b = -0.75; b <= 0.7501; b += 0.25) {
            v3.set(x + a, 0, z + b).project(camera);
            const i = Math.floor((v3.x + 1) / 2 * W_), j = Math.floor((v3.y + 1) / 2 * H_), k = (j * W_ + i) * 4;
            n++; R += px[k]; Gs += px[k + 1]; B += px[k + 2];
        }
        return [R / n, Gs / n, B / n];
    }
    const rows = [];
    for (const target of [0.8, 2.5, 8, 15]) {
        let acc = [0, 0, 0];
        const pts = [];
        for (const z of [coastZ, -350]) {
            const x = eastX(z, target), c = patch(x, z);
            pts.push([x, z, r3(-H(x, z))]);
            acc = acc.map((v, i) => v + c[i] / 2);
        }
        const c = hsv(...acc);
        rows.push({ target, pts, rgb: acc.map(v => +v.toFixed(1)), luma: r3(luma(...acc)), hue: +c.h.toFixed(1), sat: r3(c.s) });
    }
    return rows;
}"""

SHOT = r"""async ({name, phase}) => {
""" + COMMON + r"""
    footMode();
    // The player waits on dry ground, hidden, unless the shot is about it.
    place(PLAYER.body, 96, H(96, 24) + 1.22, 24);
    PLAYER.group.visible = false;
    const show = (x, y, z, yaw) => { PLAYER.group.position.set(x, y - 0.9, z); PLAYER.group.rotation.y = yaw; PLAYER.group.visible = true; };
    let cam, look, rot = null;
    const xe = d => eastX(coastZ, d);
    if (name === 'sea_drive') { const x = xe(0.05) - 8; cam = [x, H(x, coastZ) + 3, coastZ]; look = [x + 100, 0, coastZ + 15]; }
    else if (name.startsWith('top_')) { const d = +name.slice(4); const x = xe(d); cam = [x, 10, coastZ]; rot = [-Math.PI / 2, 0, 0]; }
    else if (name === 'wading') { const x = xe(0.9); show(x, H(x, coastZ) + 1.22, coastZ, Math.PI); cam = [x - 6, H(x, coastZ) + 3.5, coastZ - 4]; look = [x, H(x, coastZ) + 1, coastZ]; }
    else if (name === 'swimming') { const x = xe(2.4); show(x, -0.55, coastZ, Math.PI / 2); cam = [x - 6, 2.2, coastZ - 3]; look = [x, -0.3, coastZ]; }
    else if (name === 'splash') {
        const x = xe(2.4); cam = [x - 8, 3, coastZ - 8]; look = [x, 0, coastZ];
        if (phase === 0 && S && S.fx) { for (let k = 0; k < 3; k++) S.fx.ring(x + k * 0.6, 0, coastZ); S.fx.drops(x, 0, coastZ, 9); }
    } else if (name === 'car_stall') {
        let x = 0; while (depth(x, WM.riverCenter(x)) < 0.85) x += 0.25;
        const z = WM.riverCenter(x), car = WORLD.vehicles[0];
        car.chassisBody.position.set(x, H(x, z) + 0.62, z); setYaw(car.chassisBody, Math.PI / 2);
        car.chassisGroup.position.copy(car.chassisBody.position); car.chassisGroup.quaternion.copy(car.chassisBody.quaternion); car.chassisGroup.updateMatrixWorld(true);
        cam = [x - 9, 2.6, z - 5]; look = [x, 0, z];
    } else if (name === 'under_03' || name === 'under_15') {
        const x = xe(8); cam = [x, name === 'under_03' ? -0.3 : -1.5, coastZ]; look = [x + 20, -1, coastZ];
    } else if (name === 'recovered') {
        const car = WORLD.vehicles[0], cbx = car.chassisBody;
        const x3 = xe(3.0);
        cbx.position.set(x3, H(x3, coastZ) + 0.62, coastZ); cbx.velocity.set(0, 0, 0);
        if (S) { for (let i = 0; i < 330; i++) { cbx.wakeUp(); S.stepCar(car, DT); } }
        const p = cbx.position;
        car.chassisGroup.position.copy(p); car.chassisGroup.quaternion.copy(cbx.quaternion); car.chassisGroup.updateMatrixWorld(true);
        const f = fwdOf(cbx);
        cam = [p.x - f[0] * 9 + 3, p.y + 3, p.z - f[1] * 9]; look = [p.x, p.y, p.z];
    }
    w.prime(cam[0], cam[2]);
    camera.position.set(...cam);
    if (rot) camera.rotation.set(...rot); else camera.lookAt(...look);
    camera.updateMatrixWorld(true);
    w.update(cam[0], cam[2], phase === 1 ? 1.0 : DT);
    camera.position.set(...cam);
    if (rot) camera.rotation.set(...rot); else camera.lookAt(...look);
    camera.updateMatrixWorld(true);
    renderer.render(scene, camera);
    return true;
}"""


def open_page(browser, url, profile, baseline, query=QUERY, viewport=(640, 360)):
    device = profile.split('_')[0]
    ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, service_workers='block',
                              user_agent={'PHONE': 'Android Mobile', 'TABLET': 'iPad', 'DESKTOP': 'Desktop'}[device])
    page = ctx.new_page()
    page.set_default_timeout(600000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.add_init_script('(' + INIT + ')(' + json.dumps(dict(profile=profile, save=SAVE)) + ')')
    if baseline:
        for path in BASE_FILES:
            body = subprocess.check_output(['git', 'show', BASE_SHA + ':' + path])
            page.route('**/' + path + '*', lambda route, request=None, *, b=body: route.fulfill(
                body=b, content_type='text/javascript'))
    page.goto(url + query, wait_until='domcontentloaded')
    page.wait_for_function('window.firstFrame?.done && !!window.__VH?.world2')
    page.wait_for_load_state('networkidle')
    # The car model and its low-poly copy land later; measuring in between would compare two different cars.
    page.wait_for_function('!!__VH.PLAYER.mixer && !!__VH.STATE.ferrariLOD')
    page.evaluate('new Promise(requestAnimationFrame)')
    return ctx, page, errors


def within(v, lo, hi):
    return v is not None and lo <= v <= hi


def phys_gates(p, e):
    wd = {r['d']: r['ratio'] for r in p['wading']}
    s3, s2 = p['swimStub'], p['swimW2']
    swim_ok = lambda s: s['vmax'] <= 2.1 and s['settleErr'] <= 0.08 and s['jumpRise'] <= 0.05
    f5, f1 = p['fall5'], p['fall1']
    ld, rd = p['lagoonDrift'], p['riverDrift']
    fo, st, rv = p['ford'], p['stall'], p['river']
    sk, tm = p['sink'], p['timer']
    rec = sk['recovered']
    stuck = e['stuck']
    return [
        ('1_wading', wd[0.1] >= 0.97 and within(wd[0.5], 0.86, 0.92) and within(wd[0.9], 0.50, 0.56) and
         within(wd[1.3], 0.36, 0.42), p['wading']),
        ('2_swimming_d3_stub', swim_ok(s3), s3),
        ('2_swimming_buffer_w2', s2['d'] >= 1.8 and swim_ok(s2), s2),
        ('3_falling_in_d5', within(f5['ymin'], -2.2, -0.8) and f5['tBack'] is not None and f5['tBack'] <= 4, f5),
        ('3_lands_d1', f1['lowAboveBedLine'] >= -0.001 and abs(f1['yEndAboveBed'] - 1.22) <= 0.02, f1),
        ('4_never_stuck_e2e', all(s['t'] is not None and s['t'] <= 30 for s in stuck if not s['name'].startswith('info_')) and
         all(s['lowAboveBedLine'] >= -0.001 and (s['floatFrames'] == 0 or s['floatErr'] <= 0.3) for s in stuck) and
         any(s['floatFrames'] > 0 for s in stuck), stuck),
        ('5_current_lagoon', within(ld['vx'], 0.30, 0.55), ld),
        ('5_current_river', rd['kind'] == 'river' and within(rd['along'], 0.4, 0.7), rd),
        ('6_car_ford', fo['ratio'] >= 0.6, fo),
        ('6_car_stall', st['deepFrames'] > 0 and st['nonZeroEngineFrames'] == 0 and st['speedAfter4s'] <= 3, st),
        ('6_car_river', within(rv['engineFactor'], 0.79, 0.85) and abs(rv['v1s'] / rv['expected'] - 1) <= 0.05, rv),
        ('7_car_sinking', sk['vyMaxAfter1'] <= 2.5 and within(sk['bedT'], 0.6, 2.5), {k: sk[k] for k in ('d', 'bedT', 'vyMaxAfter1')}),
        ('7_car_recovery', rec is not None and rec['h'] >= 0.6 and not rec['water'] and rec['dist'] <= 160 and
         rec['uphill'] >= 0 and rec['speed'] == 0 and rec['susp'] and sk['bannerWrites'] == 1 and
         sk['bannerWritesAfter3s'] == 1, dict(recovered=rec, banner=[sk['bannerWrites'], sk['bannerWritesAfter3s']])),
        ('7_timer_reset_and_no_false_recovery', tm['primeReset'] and tm['dryReset'] and not tm['shallowRecovered'] and
         not tm['riverRecovered'], tm),
    ]


def fx_gates(f):
    o, s, t = f['overlay'], f['splash'], f['timing']
    act = s['active']
    return [
        ('8_overlay', o['found'] and o['above'] == 0 and o['back'] == 0 and (o['under01'] or 0) >= 0.35 and
         (o['under15'] or 0) >= 0.65 and o.get('pointer') == 'none' and o.get('z', 99) < 80, o),
        ('8_splash_cost', act is not None and act['rings'] == 8 and act['drops'] == 48 and
         1 <= act['calls'] - s['idle']['calls'] <= 2 and act['tris'] - s['idle']['tris'] <= 400, s),
        ('8_updateMs_with_fx', t['rings'] == 8 and t['drops'] == 48 and t['p95'] <= 4 and t['max'] <= 8, t),
        ('8_heap_splash', f['heapSplash'] is not None and f['heapSplash'] <= 32768, f['heapSplash']),
    ]


def colour_gates(rows):
    by = {r['target']: r for r in rows}
    a, b, c, d = by[0.8], by[2.5], by[8], by[15]
    return [
        ('9_colour_luma_decreasing', a['luma'] > b['luma'] > c['luma'] > d['luma'], [r['luma'] for r in rows]),
        ('9_colour_shallow_turquoise', all(170 <= r['hue'] <= 205 and r['sat'] >= 0.30 for r in (a, b)),
         [[r['hue'], r['sat']] for r in (a, b)]),
        ('9_colour_deep_blue', d['rgb'][2] >= 1.8 * d['rgb'][0] and d['luma'] <= 0.22, d),
        ('9_colour_shallow_bright', a['luma'] >= 0.33, a),
    ]


def report(profile, head, base):
    ok = True
    for (name, hok, hv), (_, bok, bv) in zip(head, base):
        print(f"{profile} [{'PASS' if hok else 'FAIL'}] {name}: head={json.dumps(hv, ensure_ascii=False)} "
              f"baseline={json.dumps(bv, ensure_ascii=False)} ({'baseline passes' if bok else 'baseline fails'})", flush=True)
        ok &= bool(hok)
    return ok


def look(browser, url, profile):
    res = {}
    for side in ('baseline', 'head'):
        ctx, page, errors = open_page(browser, url, profile, side == 'baseline')
        try:
            res[side] = dict(colour=page.evaluate(COLOUR), phys=page.evaluate(PHYS), e2e=page.evaluate(E2E),
                             fx=page.evaluate(FX))
        finally:
            res[side + 'Errors'] = list(errors)
            ctx.close()
    ok = not res['headErrors'] and not res['baselineErrors']
    if not ok:
        print(profile, 'errors', res['baselineErrors'][:5], res['headErrors'][:5], flush=True)
    h, b = res['head'], res['baseline']
    ok &= report(profile, phys_gates(h['phys'], h['e2e']), phys_gates(b['phys'], b['e2e']))
    ok &= report(profile, fx_gates(h['fx']), fx_gates(b['fx']))
    ok &= report(profile, colour_gates(h['colour']), colour_gates(b['colour']))
    print(profile, 'COLOUR', json.dumps(dict(baseline=b['colour'], head=h['colour'])), flush=True)
    print(profile, 'INFO carDrop', json.dumps(dict(baseline=b['e2e']['carDrop'], head=h['e2e']['carDrop'])),
          'carRestDry', h['e2e']['carRestDry'], flush=True)
    dry = [b['fx']['heapDryRuns'], h['fx']['heapDryRuns']]
    dok = h['fx']['heapDry'] <= max(0, b['fx']['heapDry']) + 4096
    print(f"{profile} [{'PASS' if dok else 'FAIL'}] 8_dry_path_heap: baseline/head={dry}", flush=True)
    return ok and dok


def budgets(browser, url, profile):
    out = {}
    for side in ('baseline', 'head'):
        ctx, page, errors = open_page(browser, url, profile, side == 'baseline', query=BUDGET_QUERY, viewport=(480, 270))
        try:
            out[side] = dict(poses=page.evaluate(BUDGET_EVAL, POSES), errors=list(errors))
        finally:
            ctx.close()
    keys = ('totalCalls', 'totalTris', 'geometries', 'textures', 'waterCalls', 'waterTris', 'waterTextures')
    b, h = out['baseline'], out['head']
    same = all(hp[k] == bp[k] for hp, bp in zip(h['poses'], b['poses']) for k in keys)
    table = {k: [[p[k] for p in b['poses']], [p[k] for p in h['poses']]] for k in keys}
    table.update(poses=[p['id'] for p in h['poses']])
    print(profile, 'PAIRED_IDLE', json.dumps(table), flush=True)
    ok = same and not h['errors'] and not b['errors']
    print(f"{profile} [{'PASS' if ok else 'FAIL'}] 8_idle_budgets_identical", flush=True)
    return ok


def shots(browser, url, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    names = [('sea_drive', 0), ('top_0.8', 0), ('top_2.5', 0), ('top_8', 0), ('top_15', 0), ('wading', 0),
             ('swimming', 0), ('splash', 0), ('splash', 1), ('car_stall', 0), ('under_03', 0), ('under_15', 0),
             ('recovered', 0)]
    for side in ('baseline', 'head'):
        ctx, page, errors = open_page(browser, url, 'DESKTOP_HIGH', side == 'baseline', viewport=(1280, 720))
        for name, phase in names:
            page.evaluate(SHOT, dict(name=name, phase=phase))
            page.screenshot(path=str(out / f'{side}_{name}{"_1s" if phase else ""}.png'))
        print('SHOTS', side, sorted(p.name for p in out.glob(side + '_*.png')), flush=True)
        assert not errors, errors
        ctx.close()


def main():
    global BASE_SHA
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default=BASE_SHA)
    ap.add_argument('--shots')
    ap.add_argument('--no-budgets', action='store_true')
    ap.add_argument('profiles', nargs='*')
    a = ap.parse_args()
    BASE_SHA = a.base
    profiles = a.profiles or PROFILES
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),
            args=['--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc',
                  '--disable-dev-shm-usage'])
        passed = True
        for profile in profiles:
            passed &= look(browser, url, profile)
            if profile in ('PHONE_LOW', 'DESKTOP_HIGH') and not a.no_budgets:
                passed &= budgets(browser, url, profile)
        if a.shots:
            shots(browser, url, a.shots)
        browser.close()
    print('RESULT:', 'PASS' if passed else 'FAIL')
    sys.exit(int(not passed))


if __name__ == '__main__':
    main()
