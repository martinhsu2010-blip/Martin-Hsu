// WE-03C2b (T-018C2b) deterministic replay & observation checks: C2B-G01..G24, 1/60s oracle, FPS 15/30/60/120+irregular, 100 cycles, NC01-NC23.
import { fwdA2ab } from './t020a2ab_lock.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { html, root, section } from './collision_harness.mjs';

const BASE = '0510ef1f68b31ab2af8897010771adbf122a9174';
const C2A_END = '        // === WE03C2-FIXTURE END ===', BEGIN = '        // === WE03C2B-REPLAY BEGIN ===', END = '        // === WE03C2B-REPLAY END ===';
const bBlock = section(html, '        // === WE03B-CHUNK-REGISTRY BEGIN ===', '        // === WE03B-CHUNK-REGISTRY END ===');
const c1Block = section(html, '        // === WE03C1-ASSET-REGISTRY BEGIN ===', '        // === WE03C1-ASSET-REGISTRY END ===');
const c2Block = section(html, '        // === WE03C2-FIXTURE BEGIN ===', C2A_END), block = section(html, BEGIN, END);
const plan = JSON.parse(execFileSync('git', ['show', BASE + ':specs/we03/fixture_plan.json'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 }));

function makeMockThree(spy) {
    const bump = (k) => { if (spy) spy[k] = (spy[k] || 0) + 1; };
    class Vec3 { constructor(x = 0, y = 0, z = 0) { bump('V'); this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } }
    class Quat { constructor(x = 0, y = 0, z = 0, w = 1) { bump('Q'); this.x = x; this.y = y; this.z = z; this.w = w; } set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; } }
    class Mat4 {
        constructor(s = 0) { bump('M'); this.elements = new Float32Array(16); this.elements[0] = this.elements[5] = this.elements[10] = this.elements[15] = 1; this.elements[12] = s; }
        copy(m) { this.elements.set(m.elements); return this; }
        compose(p, q, s) {
            const e = this.elements, { x, y, z, w } = q, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
            e.set([(1 - yy - zz) * s.x, (xy + wz) * s.x, (xz - wy) * s.x, 0, (xy - wz) * s.y, (1 - xx - zz) * s.y, (yz + wx) * s.y, 0, (xz + wy) * s.z, (yz - wx) * s.z, (1 - xx - yy) * s.z, 0, p.x, p.y, p.z, 1]);
            return this;
        }
        invert() {
            const e = this.elements, [a0, a1, a2, , b0, b1, b2, , c0, c1, c2, , tx, ty, tz] = e;
            e.set([a0, b0, c0, 0, a1, b1, c1, 0, a2, b2, c2, 0, -(a0 * tx + a1 * ty + a2 * tz), -(b0 * tx + b1 * ty + b2 * tz), -(c0 * tx + c1 * ty + c2 * tz), 1]);
            return this;
        }
    }
    class Group { constructor() { this.children = []; this.name = ''; this.parent = null; } add(o) { o.parent = this; this.children.push(o); } remove(o) { const i = this.children.indexOf(o); if (i >= 0) { this.children.splice(i, 1); o.parent = null; } } }
    return { Vector3: Vec3, Quaternion: Quat, Matrix4: Mat4, Group, BufferAttribute: class {}, BufferGeometry: class { dispose() {} }, MeshLambertMaterial: class { dispose() {} }, DataTexture: class { dispose() {} }, Mesh: class {} };
}
function makeCam(three, x = 10, y = 5, z = -20) {
    const c = { position: new three.Vector3(x, y, z), quaternion: new three.Quaternion(0.1, 0.2, 0.3, 0.92736185), scale: new three.Vector3(1, 1, 1), matrix: new three.Matrix4(1), matrixWorld: new three.Matrix4(2), matrixWorldInverse: new three.Matrix4(3), matrixWorldNeedsUpdate: true, fov: 60, near: 0.25, far: 1800, layers: { mask: 1 } };
    c.matrix.compose(c.position, c.quaternion, c.scale); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    return c;
}
const snapCam = (c) => JSON.stringify([c.position.x, c.position.y, c.position.z, c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w, ...c.matrix.elements, ...c.matrixWorld.elements, ...c.matrixWorldInverse.elements, c.matrixWorldNeedsUpdate, c.fov, c.near, c.far, c.layers.mask]);
function loadStack(c2bSrc = block, search = '', spy = null) {
    let rafCalls = 0, lsWrites = 0, nextRaf = 1;
    const rafMap = new Map(), three = makeMockThree(spy);
    const scene = { children: [], add(o) { o.parent = this; this.children.push(o); }, remove(o) { const i = this.children.indexOf(o); if (i >= 0) { this.children.splice(i, 1); o.parent = null; } }, getObjectByName(n) { return this.children.find((c) => c.name === n) || null; } };
    const origRender = function origRenderFn(sc, cam) { return renderer._hook ? renderer._hook.call(this, sc, cam) : 'OK'; };
    const renderer = { render: origRender, _hook: null }, origDesc = Object.getOwnPropertyDescriptor(renderer, 'render'), camera = makeCam(three);
    const win = { __VH: { diag: { sentinel: 1 }, PLAYER: { x: 10, y: 0, z: 20 }, MISSION: { active: false }, STATE: { quality: 'LOW' }, scene, renderer, camera, __th: (x, z) => (x < -700 && z < -850 ? 3.84 : 0), THREE: three } };
    const raf = (fn) => { rafCalls += 1; const id = nextRaf++; rafMap.set(id, fn); return id; }, cancelRaf = (id) => rafMap.delete(id);
    const fakeLS = { setItem() { lsWrites += 1; }, getItem() { return null; }, removeItem() { lsWrites += 1; } };
    const res = new Function('window', 'location', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'PROFILE', `'use strict';\n${bBlock}\n${c1Block}\n${c2Block}\n${c2bSrc}\nreturn { bApi: WE03B_API, c1Api: WE03C1_API, c2Api: WE03C2_API, c2bApi: WE03C2B_API };`)(win, { search }, raf, cancelRaf, fakeLS, 'PHONE');
    return { ...res, win, three, scene, renderer, origRender, origDesc, camera, rafMap, getRafCalls: () => rafCalls, getLsWrites: () => lsWrites };
}

function oraclePose(name, t, thFn) {
    const sc = plan.replay_scenarios.find((s) => s.name === name), tc = Math.min(Math.max(t, 0), sc.sim_seconds);
    if (sc.kind === 'teleport_hold') {
        const idx = tc < 20 ? 0 : tc < 40 ? 1 : 2, reg = ['B1', 'B3', 'B2'][idx], stop = sc.stops[idx], os = plan.objects.filter((o) => o.region === reg);
        const cx = os.reduce((a, o) => a + (o.b[0] + o.b[2]) / 2, 0) / os.length, cz = os.reduce((a, o) => a + (o.b[1] + o.b[3]) / 2, 0) / os.length;
        return { x: stop[0], y: thFn(stop[0], stop[1]) + 8, z: stop[1], heading: Math.atan2(cx - stop[0], cz - stop[1]), pitch: -12 * Math.PI / 180 };
    }
    for (let i = 0, rem = sc.speed_mps * tc; i < sc.waypoints.length - 1; i++) {
        const a = sc.waypoints[i], b = sc.waypoints[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        if (rem < len || i === sc.waypoints.length - 2) {
            const f = Math.min(1, Math.max(0, rem / len)), x = a[0] + dx * f, z = a[1] + dz * f;
            return { x, y: thFn(x, z) + 8, z, heading: Math.atan2(dx, dz), pitch: -12 * Math.PI / 180 };
        }
        rem -= len;
    }
}

function checkStaticAndNormal(c2bSrc = block) {
    assert.equal(html.split(BEGIN).length - 1, 1, 'WE03C2B BEGIN once');
    assert.equal(html.split(END).length - 1, 1, 'WE03C2B END once');
    assert.equal(html.indexOf(BEGIN), html.indexOf(C2A_END) + C2A_END.length + 1, 'WE03C2B must follow WE03C2 END');
    const before = fwdA2ab(execFileSync('git', ['show', BASE + ':index.html'], { cwd: root, encoding: 'utf8', maxBuffer: 4e6 })), AUTHORIZED = ['WE03C3-VISUAL-LIFECYCLE', 'WE03C4-LOD-CONTROLLER', 'WE03D-COLLISION-LIFECYCLE', 'WE03E1-PREDICTIVE-SCHEDULER', 'WE03E2-DESTINATION-READINESS', 'T022-SITE-A-V2', 'T023-CITY-INSTALL', 'T032-WORLD2-INSTALL'] /* T-023 (D-282) */ /* T-022 (D-274) */;
    const strip = (t, name) => { const re = new RegExp('^[^\\n]*' + name + ' BEGIN[^\\n]*\\n[\\s\\S]*?^[^\\n]*' + name + ' END[^\\n]*\\n', 'gm'); assert.ok((t.match(re) || []).length <= 1, name + ' at most once'); return t.replace(re, ''); };
    const outsideWith = (h, auth) => auth.reduce(strip, strip(h, 'WE03C2B-REPLAY'));
    assert.equal(outsideWith(html, AUTHORIZED), before, 'Only WE03C2B-REPLAY may differ from BASE');
    {   // C2b-C12 five self-controls
        const clean = outsideWith(html, AUTHORIZED), anchor = '    </script>\n', pair = '        // === WE03C3-STREAM BEGIN ===\n        const x = 1;\n        // === WE03C3-STREAM END ===\n';
        assert.equal(outsideWith(clean.replace(anchor, pair + anchor), ['WE03C3-STREAM']), before, 'authorized section tolerated');
        assert.notEqual(outsideWith('// stray\n' + clean, AUTHORIZED), before, 'stray edit caught');
        assert.notEqual(outsideWith(clean.replace(anchor, pair + '        const s = 1;\n' + anchor), ['WE03C3-STREAM']), before, 'adjacent stray caught');
        assert.throws(() => outsideWith(clean.replace(anchor, pair + pair + anchor), ['WE03C3-STREAM']), /at most once/, 'duplicate rejected');
        assert.notEqual(outsideWith(clean.replace(anchor, '        // === WE03C3-STREAM BEGIN ===\n        const x = 1;\n' + anchor), ['WE03C3-STREAM']), before, 'unterminated BEGIN caught');
    }
    const banned = /\b(setInterval|setTimeout|fetch|localStorage|Math\.random|Date\.now|visibilitychange)\b/.exec(c2bSrc);
    assert.equal(banned, null, `C2B_NO_BANNED_TOKEN: ${banned && banned[0]}`);
    const st = loadStack(c2bSrc, '');
    assert.ok(st.win.__VH.we03c2b && Object.isFrozen(st.win.__VH.we03c2b) && Object.values(st.win.__VH.we03c2b).every((v) => typeof v === 'function'), 'C2B_EXPORT');
    assert.equal(st.renderer.render, st.origRender, 'C2B_G10_NORMAL_NO_WRAP');
    assert.deepEqual(Object.getOwnPropertyDescriptor(st.renderer, 'render'), st.origDesc, 'C2B_G10_NORMAL_NO_WRAP');
    assert.equal(st.getRafCalls(), 0, 'C2B_G10_NORMAL_NO_RAF');
    assert.equal(st.getLsWrites(), 0, 'C2B_G20_NO_PERSIST');
    const s1 = st.c2bApi.snapshot(), s2 = st.c2bApi.snapshot();
    assert.ok(s1 !== s2 && s1.state === 'OFF' && !s1.wrapperInstalled, 'C2B_G10_NORMAL_OFF');
    assert.equal(st.c2bApi.start('S1_B1_border_sweep', 'accelerated').reason, 'NORMAL_MODE_DISABLED', 'C2B_G10_NORMAL_NO_WRAP');
    const bad = loadStack(c2bSrc, '?we03replay=S1_B1_border_sweep');
    assert.ok(bad.c2bApi.snapshot().state === 'FAILED' && bad.c2bApi.snapshot().lastError === 'REPLAY_REQUIRES_WE03TEST' && bad.getRafCalls() === 0 && bad.renderer.render === bad.origRender, 'NC22_REPLAY_REQUIRES_TEST');
    assert.equal(st.c2bApi.parseReplayQuery('?we03test=40&we03replay=S2_B2_reversal').mode, 'INVALID');
    assert.equal(st.c2bApi.parseReplayQuery('?we03test=40&we03replay=S1_B1_border_sweep&we03replay=S6_high_speed_pass').mode, 'INVALID');
}

function checkScenariosAndOracle(c2bApi, thFn, dense = true) {
    assert.deepEqual(c2bApi.listScenarios(), plan.replay_scenarios, 'C2B_G01_CANONICAL');
    // Specific boundary gates first so NC04/NC05/NC06 report their exact named tags
    const s3 = c2bApi.samplePose('S3_B3_diagonal', 80);
    assert.ok(Math.abs(Math.hypot(s3.x - (-240), s3.z - (-510)) - (Math.hypot(500, 400) - 640)) <= 1e-6, 'C2B_G04_S3_SHORTFALL');
    const s5a = c2bApi.samplePose('S5_destination_switch', 19.999), s5b = c2bApi.samplePose('S5_destination_switch', 20), s5c = c2bApi.samplePose('S5_destination_switch', 40);
    assert.deepEqual([s5a.x, s5a.z], [240, 1080], 'C2B_G05_S5_HOLD');
    assert.deepEqual([s5b.x, s5b.z], [-490, -710], 'C2B_G05_S5_HOLD');
    assert.deepEqual([s5c.x, s5c.z], [-700, 945], 'C2B_G05_S5_HOLD');
    assert.ok(Math.abs(c2bApi.samplePose('S2_B2_reversal', 40).heading - Math.atan2(-600, 0)) <= 1e-9, 'C2B_G03_REVERSAL');
    assert.ok(Math.abs(c2bApi.samplePose('S1_B1_border_sweep', 500 / 12).heading - Math.atan2(-500, 0)) <= 1e-9, 'C2B_G03_REVERSAL');
    for (const sc of plan.replay_scenarios) {
        const times = [0, sc.sim_seconds, sc.sim_seconds + 5];
        const step = dense ? 1 : 60;
        for (let k = 0; k <= sc.sim_seconds * 60; k += step) times.push(k / 60);
        if (sc.name === 'S1_B1_border_sweep') times.push(500 / 12 - 1e-4, 500 / 12, 500 / 12 + 1e-4, 1000 / 12, 83.5);
        if (sc.name === 'S2_B2_reversal') times.push(40 - 1e-4, 40, 40 + 1e-4);
        if (sc.name === 'S5_destination_switch') times.push(19.9999, 20, 20.0001, 39.9999, 40, 40.0001, 59.9999);
        if (sc.name === 'S6_high_speed_pass') times.push(1760 / 68, 3520 / 68, 5280 / 68, 77.9);
        for (const t of times) {
            const p = c2bApi.samplePose(sc.name, t), o = oraclePose(sc.name, t, thFn);
            assert.ok(p.valid && Math.abs(p.x - o.x) <= 1e-6 && Math.abs(p.z - o.z) <= 1e-6 && Math.abs(p.y - o.y) <= 1e-6 && p.pitch === -12 * Math.PI / 180, `C2B_G02_ORACLE ${sc.name}@${t}`);
            assert.ok(Math.abs(p.heading - o.heading) <= 1e-9, `C2B_G03_REVERSAL ${sc.name}@${t}`);
        }
    }
    assert.equal(c2bApi.samplePose('NO_SUCH', 0).reason, 'INVALID_SCENARIO', 'C2B_G08_INVALID');
    assert.equal(c2bApi.samplePose('S1_B1_border_sweep', NaN).reason, 'INVALID_TIME', 'C2B_G08_INVALID');
    assert.equal(c2bApi.samplePose('S1_B1_border_sweep', -1).reason, 'INVALID_TIME', 'C2B_G08_INVALID');
}

function checkDriverLifecycle(c2bSrc = block, run100 = true) {
    const spy = { V: 0, Q: 0, M: 0 }, st = loadStack(c2bSrc, '', spy);
    const { three, scene, renderer, origRender, origDesc, camera, c2Api, c2bApi, win } = st;
    let nowMs = 1000, c2State = 'OFF', snapCalls = 0, fixtureGroup = null;
    const fakeC2 = { getCanonicalObjects: (n) => c2Api.getCanonicalObjects(n), parseTestQuery: (s) => c2Api.parseTestQuery(s), snapshot: () => { snapCalls += 1; return Object.freeze({ state: c2State, fixtureCount: 40 }); } };
    const mkGroup = () => { const g = new three.Group(); g.name = 'we03_c2_fixture'; scene.add(g); return g; };
    const drv = c2bApi.createReplayDriver({ three, renderer, scene, camera, terrainHeight: win.__VH.__th, we03c2: fakeC2, clock: () => nowMs, testMode: true, raf: (fn) => { const id = st.rafMap.size + 1; st.rafMap.set(id, fn); return id; }, cancelRaf: (id) => st.rafMap.delete(id) });

    const playerBefore = JSON.stringify(win.__VH.PLAYER);
    assert.equal(drv.start('S1_B1_border_sweep', 'accelerated').reason, 'FIXTURE_NOT_READY', 'C2B_G09_REQUIRES_READY');
    c2State = 'READY'; fixtureGroup = mkGroup();
    assert.equal(drv.start('BAD_SCEN', 'accelerated').reason, 'INVALID_SCENARIO', 'C2B_G08_INVALID');
    assert.equal(drv.start('S1_B1_border_sweep', 'bogus').reason, 'INVALID_MODE', 'C2B_G08_INVALID');

    // C2B-G06: FPS independence (15, 30, 60, 120 FPS + irregular schedule) vs oracle <= 1e-6 m
    const o40 = oraclePose('S2_B2_reversal', 40, win.__VH.__th);
    for (const dts of [[1000 / 15], [1000 / 30], [1000 / 60], [1000 / 120], [13, 47, 8, 91, 22, 19]]) {
        nowMs = 10000; assert.equal(drv.start('S2_B2_reversal', 'real_time').accepted, true);
        let seen = null; renderer._hook = (_sc, cam) => { seen = [cam.position.x, cam.position.y, cam.position.z]; };
        for (let k = 0, t = 0; t < 40000; k++) { t = Math.min(40000, t + dts[k % dts.length]); nowMs = 10000 + t; renderer.render(scene, camera); }
        assert.ok(Math.abs(seen[0] - o40.x) <= 1e-6 && Math.abs(seen[2] - o40.z) <= 1e-6, 'C2B_G06_FPS_INDEP');
        drv.stop();
        assert.ok(Object.hasOwn(renderer, 'render'), 'NC23_NO_DELETE_RESTORE');
        assert.equal(renderer.render, origRender, 'C2B_G17_RENDER_RESTORE');
        assert.deepEqual(Object.getOwnPropertyDescriptor(renderer, 'render'), origDesc, 'NC23_NO_DELETE_RESTORE');
    }

    // Accelerated mode + aux cam + nested + exception + zero-alloc/no-snapshot spy + descriptor restore
    const camBefore = snapCam(camera);
    const auxCam = makeCam(three, 99, 88, 77), auxBefore = snapCam(auxCam);
    assert.equal(drv.start('S1_B1_border_sweep', 'accelerated').accepted, true);
    assert.equal(drv.start('S2_B2_reversal', 'accelerated').reason, 'ALREADY_ACTIVE', 'C2B_G08_INVALID');
    assert.equal(drv.setTime(20).accepted, true);
    const snapBefore = snapCalls, allocBefore = { ...spy };
    let obsMain = null, obsAux = null, obsTopAux = null, nestedDone = false;
    renderer._hook = (_sc, cam) => { if (cam === auxCam) obsTopAux = [cam.position.x, cam.position.y, cam.position.z]; else obsMain = [cam.position.x, cam.position.y, cam.position.z]; };
    renderer.render(scene, auxCam);
    renderer.render(scene, camera);
    const o20 = oraclePose('S1_B1_border_sweep', 20, win.__VH.__th);
    assert.ok(Math.abs(obsMain[0] - o20.x) <= 1e-6 && Math.abs(obsMain[2] - o20.z) <= 1e-6, 'C2B_G07_MODE_AGREE');
    assert.ok(JSON.stringify(obsTopAux) === '[99,88,77]' && snapCam(auxCam) === auxBefore, 'C2B_G13_AUX_CAM');
    assert.equal(snapCam(camera), camBefore, 'C2B_G14_CAM_RESTORE');
    assert.equal(snapCalls, snapBefore, 'NC19_NO_PER_FRAME_SNAP');
    assert.deepEqual(spy, allocBefore, 'NC19_NO_PER_FRAME_ALLOC');
    renderer._hook = (sc, cam) => {
        if (cam === auxCam) { obsAux = [cam.position.x, cam.position.y, cam.position.z]; return 'AUX'; }
        if (!nestedDone) { nestedDone = true; renderer.render(sc, auxCam); renderer.render(sc, cam); }
    };
    renderer.render(scene, camera);
    assert.ok(JSON.stringify(obsAux) === '[99,88,77]' && snapCam(camera) === camBefore, 'C2B_G16_NESTED_RESTORE');
    assert.ok(drv.snapshot().mainRenderCalls === 2 && drv.snapshot().totalRenderCalls === 5, 'C2B_C10_MAIN_COUNT');

    renderer._hook = () => { throw new Error('INJECTED_BOOM'); };
    assert.throws(() => renderer.render(scene, camera), /INJECTED_BOOM/);
    assert.equal(snapCam(camera), camBefore, 'C2B_G15_EXC_RESTORE');
    renderer._hook = null;

    assert.equal(drv.stop().accepted, true);
    assert.equal(renderer.render, origRender, 'C2B_G17_RENDER_RESTORE');
    assert.deepEqual(Object.getOwnPropertyDescriptor(renderer, 'render'), origDesc, 'NC23_NO_DELETE_RESTORE');
    assert.equal(drv.stop().reason, 'ALREADY_OFF');

    // C2B-G18 / NC14 / NC21: fixture teardown stops replay and restores wrapper on next render
    const s2 = drv.start('S3_B3_diagonal', 'accelerated');
    scene.remove(fixtureGroup); renderer.render(scene, camera);
    assert.ok(drv.snapshot().state === 'FAILED' && drv.snapshot().interruptionReason === 'FIXTURE_GONE', 'C2B_G18_TEARDOWN_STOP');
    assert.equal(renderer.render, origRender, 'NC21_WRAPPER_REMOVED_ON_TEARDOWN');

    // C2B-G19 / NC15: stale session rejected
    fixtureGroup = mkGroup();
    const s3 = drv.start('S4_far_view_avenue', 'accelerated');
    assert.equal(drv.stop(s2.sessionId).reason, 'STALE_SESSION', 'C2B_G19_STALE_SESSION');
    assert.equal(drv.setTime(10, s2.sessionId).reason, 'STALE_SESSION', 'C2B_G19_STALE_SESSION');
    assert.equal(drv.snapshot().state, 'RUNNING', 'C2B_G19_STALE_SESSION');
    drv.stop(s3.sessionId);

    // T-018C2b1 (C2b-C7): T1 slow renders (300 ms, 900 ms), T3 900 ms pause (no interrupt), T2 1500 ms pause (INTERRUPTED)
    nowMs = 50000; drv.start('S1_B1_border_sweep', 'real_time');
    renderer._hook = () => { nowMs += 300; }; renderer.render(scene, camera); // 50000 -> 50300
    nowMs = 50316; renderer._hook = () => { nowMs += 900; }; renderer.render(scene, camera); // 50316 -> 51216
    assert.ok(drv.snapshot().state === 'RUNNING' && drv.snapshot().evidenceValid, 'T1_SLOW_RENDER_NO_INTERRUPT');
    nowMs = 51416; renderer._hook = null; renderer.render(scene, camera); // 200 ms after end (1100 ms after start)
    assert.ok(drv.snapshot().state === 'RUNNING' && drv.snapshot().evidenceValid, 'T1_SLOW_RENDER_NO_INTERRUPT');
    nowMs = 52316; renderer.render(scene, camera); // 900 ms pause between frames
    assert.ok(drv.snapshot().state === 'RUNNING' && drv.snapshot().evidenceValid, 'T3_PAUSE_900MS_NO_INTERRUPT');
    nowMs = 53816; renderer.render(scene, camera); // 1500 ms pause between frames
    assert.ok(drv.snapshot().state === 'FAILED' && drv.snapshot().interruptionReason === 'INTERRUPTED' && !drv.snapshot().evidenceValid && renderer.render === origRender, 'T2_PAUSE_1500MS_INTERRUPTS');
    nowMs = 60000; drv.stop(); drv._scheduleAuto('S1_B1_border_sweep');
    const stepAuto = () => { const [id, fn] = st.rafMap.entries().next().value; st.rafMap.delete(id); fn(); };
    stepAuto(); assert.equal(drv.snapshot().state, 'OFF');
    nowMs = 64900; stepAuto(); assert.equal(drv.snapshot().state, 'OFF');
    nowMs = 65000; stepAuto(); assert.ok(drv.snapshot().state === 'RUNNING' && drv.snapshot().scenario === 'S1_B1_border_sweep');
    drv.stop();
    drv._scheduleAuto('S1_B1_border_sweep'); drv.stop();
    assert.equal(st.rafMap.size, 0, 'C2B_G21_NO_LEAK');

    assert.equal(JSON.stringify(win.__VH.PLAYER), playerBefore, 'C2B_G20_PROD_ISO');
    assert.equal(st.getLsWrites(), 0, 'C2B_G20_NO_PERSIST');
    assert.equal(st.rafMap.size, 0, 'C2B_G21_NO_LEAK');
    if (run100) {
        const names = plan.replay_scenarios.map((s) => s.name);
        for (let i = 0; i < 100; i++) {
            assert.equal(drv.start(names[i % 6], 'accelerated').accepted, true);
            assert.equal(drv.setTime(10).accepted, true);
            renderer.render(scene, camera);
            assert.equal(drv.stop().accepted, true);
            assert.ok(renderer.render === origRender && st.rafMap.size === 0, 'C2B_G21_100_CYCLES');
        }
    }
}

function checkNegativeControls() {
    const patch = (pairs) => { let s = block; for (const [p, r] of pairs) { assert.ok(s.includes(p), `NC_ANCHOR missing: ${p}`); s = s.replace(p, r); } return s; };
    const runOra = (s) => { const st = loadStack(s, ''); checkScenariosAndOracle(st.c2bApi, st.win.__VH.__th, false); };
    const runDrv = (s) => checkDriverLifecycle(s, false), runNorm = (s) => checkStaticAndNormal(s);
    const cases = [
        ['NC01', 'C2B_G01_CANONICAL', () => runOra(patch([['[490, 1024]', '[495, 1024]']]))],
        ['NC02', 'C2B_G01_CANONICAL', () => runOra(patch([["'S1_B1_border_sweep', 'path', 84, 12", "'S1_B1_border_sweep', 'path', 85, 12"]]))],
        ['NC03', 'C2B_G06_FPS_INDEP', () => runDrv(patch([['const elapsed = Math.max(0, (now - st.startClock) / 1000);', 'const elapsed = st.mainRenderCalls / 60;']]))],
        ['NC04', 'C2B_G04_S3_SHORTFALL', () => runOra(patch([['const f = s.len > 0 ? Math.min(1, Math.max(0, (dist - s.cumStart) / s.len)) : 0;', 'const f = tc >= sc.sim_seconds ? 1 : (s.len > 0 ? Math.min(1, Math.max(0, (dist - s.cumStart) / s.len)) : 0);']]))],
        ['NC05', 'C2B_G05_S5_HOLD', () => runOra(patch([['x = sc.stops[idx][0]; z = sc.stops[idx][1];', 'x = sc.stops[idx][0] + (tc % 20); z = sc.stops[idx][1];']]))],
        ['NC06', 'C2B_G03_REVERSAL', () => runOra(patch([['if (dist < s.cumEnd || i === lastIdx)', 'if (dist <= s.cumEnd || i === lastIdx)']]))],
        ['NC07', 'C2B_G09_REQUIRES_READY', () => runDrv(patch([["if (!c2Snap || c2Snap.state !== 'READY') return reject('FIXTURE_NOT_READY');", 'if (false) return reject("FIXTURE_NOT_READY");']]))],
        ['NC08', 'C2B_G10_NORMAL_NO_WRAP', () => runNorm(patch([["if (rq0.mode === 'AUTO' && vh0)", "if (vh0 && vh0.renderer) vh0.renderer.render = function leak(){}; if (rq0.mode === 'AUTO' && vh0)"]]))],
        ['NC09', 'C2B_G13_AUX_CAM', () => runDrv(patch([['if (rCam !== camera || st.depth > 0 || st.sessionId !== mySession)', 'if (st.depth > 0 || st.sessionId !== mySession)']]))],
        ['NC10', 'C2B_G14_CAM_RESTORE', () => runDrv(patch([['rCam.position.copy(savedPos);', '']]))],
        ['NC11', 'C2B_G15_EXC_RESTORE', () => runDrv(patch([['return orig.apply(this, arguments);\n                        } finally {', 'const _r = orig.apply(this, arguments); rCam.position.copy(savedPos); rCam.quaternion.copy(savedQuat); rCam.matrix.copy(savedMat); rCam.matrixWorld.copy(savedWorld); rCam.matrixWorldInverse.copy(savedInv); rCam.matrixWorldNeedsUpdate = savedNeeds; st.depth -= 1; return _r;\n                        } catch (e) { st.depth -= 1; throw e; } finally { if (false) {'], ['rCam.matrixWorldNeedsUpdate = savedNeeds; st.lastRestoreOk = true;', 'rCam.matrixWorldNeedsUpdate = savedNeeds; st.lastRestoreOk = true; }']]))],
        ['NC12', 'C2B_G16_NESTED_RESTORE', () => runDrv(patch([['if (rCam !== camera || st.depth > 0 || st.sessionId !== mySession)', 'if (rCam !== camera || st.sessionId !== mySession)']]))],
        ['NC13', 'C2B_G17_RENDER_RESTORE', () => runDrv(patch([['renderer.render = st.origRender;', 'if (st.state === "FAILED") renderer.render = st.origRender;']]))],
        ['NC14', 'C2B_G18_TEARDOWN_STOP', () => runDrv(patch([["if (!st.fixtureGroup || st.fixtureGroup.parent !== scene) { abortRun('FIXTURE_GONE'); return orig.apply(this, arguments); }", 'if (false) { abortRun("FIXTURE_GONE"); }']]))],
        ['NC15', 'C2B_G19_STALE_SESSION', () => runDrv(patch([["if (expectedSessionId !== undefined && expectedSessionId !== st.sessionId) return reject('STALE_SESSION', false);", 'if (false) return reject("STALE_SESSION", false);']]))],
        ['NC16', 'C2B_G20_PROD_ISO', () => runDrv(patch([['st.depth += 1; st.mainRenderCalls += 1;', 'st.depth += 1; st.mainRenderCalls += 1; if (typeof window !== "undefined" && window.__VH && window.__VH.PLAYER) window.__VH.PLAYER.x = 999;']]))],
        ['NC17', 'C2B_G20_NO_PERSIST', () => assert.equal(loadStack(patch([['const idleSt = initState', 'if (typeof localStorage !== "undefined") localStorage.setItem("we03c2b_leak","1"); const idleSt = initState']]), '').getLsWrites(), 0, 'C2B_G20_NO_PERSIST')],
        ['NC18', 'C2B_G21_NO_LEAK', () => runDrv(patch([["const cancelAuto = () => { if (st.autoRafId && typeof cancelRaf === 'function') { cancelRaf(st.autoRafId); st.autoRafId = 0; } };", 'const cancelAuto = () => {};']]))],
        ['NC19a', 'NC19_NO_PER_FRAME_SNAP', () => runDrv(patch([['evalPoseInto(st.scenario, st.simTime, st.s5Headings, terrainHeight, st.pose);', 'if (we03c2 && we03c2.snapshot) we03c2.snapshot(); evalPoseInto(st.scenario, st.simTime, st.s5Headings, terrainHeight, st.pose);']]))],
        ['NC19b', 'NC19_NO_PER_FRAME_ALLOC', () => runDrv(patch([['evalPoseInto(st.scenario, st.simTime, st.s5Headings, terrainHeight, st.pose);', 'new three.Vector3(); evalPoseInto(st.scenario, st.simTime, st.s5Headings, terrainHeight, st.pose);']]))],
        ['NC20', 'C2B_G14_CAM_RESTORE', () => runDrv(patch([['rCam.matrixWorldInverse.copy(savedInv);', '']]))],
        ['NC21', 'NC21_WRAPPER_REMOVED_ON_TEARDOWN', () => runDrv(patch([['const abortRun = (reason) => { cancelAuto(); restoreWrapper();', 'const abortRun = (reason) => { cancelAuto();']]))],
        ['NC22', 'NC22_REPLAY_REQUIRES_TEST', () => runNorm(patch([["if (c2q.mode !== 'TEST') return inv('REPLAY_REQUIRES_WE03TEST');", 'if (false) return inv("REPLAY_REQUIRES_WE03TEST");']]))],
        ['NC23', 'NC23_NO_DELETE_RESTORE', () => runDrv(patch([['renderer.render = st.origRender;', 'delete renderer.render;']]))],
        ['NC24', 'T1_SLOW_RENDER_NO_INTERRUPT', () => runDrv(patch([['const elapsed = Math.max(0, (now - st.startClock) / 1000);', 'st.lastClock = now; const elapsed = Math.max(0, (now - st.startClock) / 1000);'], ["if (st.mode === 'real_time' && st.state === 'RUNNING') st.lastClock = clk();", '']]))],
        ['NC25', 'T3_PAUSE_900MS_NO_INTERRUPT', () => runDrv(patch([['INTERRUPT_MS = 1000', 'INTERRUPT_MS = 250']]))],
        ['NC26', 'T2_PAUSE_1500MS_INTERRUPTS', () => runDrv(patch([["if (!Number.isFinite(now) || (st.lastClock !== null && now - st.lastClock > INTERRUPT_MS)) { abortRun('INTERRUPTED'); return orig.apply(this, arguments); }", 'if (false) { abortRun("INTERRUPTED"); }']]))],
    ];
    for (const [id, tag, fn] of cases) {
        let caught = null; try { fn(); } catch (err) { caught = err; }
        assert.ok(caught instanceof assert.AssertionError, `${id} must fail via AssertionError, got: ${caught}`);
        assert.ok(String(caught.message).includes(tag), `${id} expected ${tag}, got: ${caught.message}`);
        console.log(`${id} RED (caught ${tag})`);
    }
}

checkStaticAndNormal();
const st0 = loadStack();
checkScenariosAndOracle(st0.c2bApi, st0.win.__VH.__th, true);
checkDriverLifecycle(block, true);
checkNegativeControls();
console.log('RESULT: PASS (WE-03C2b+C2b1 C2B-G01..G24, T1-T3, 1/60s oracle, FPS 15/30/60/120+irregular <=1e-6m, 100 cycles, NC01-NC26 all RED)');
