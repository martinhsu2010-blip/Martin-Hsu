// T-032 L1 S2c-4 Node checks: the depth rule table, the shared lagoon current constant and the dry path.
// Run from the repository root:
//   node --expose-gc tools/world2/swim_check.mjs
//  N1 swim.js rule functions follow the spec formulas: wading 1 - 0.62 s(0.25, 1.2, d), car damping
//     0.4 + 2.2 s(0.2, 1.0, d), engine 1 - s(0.35, 0.9, d), swim target max(bed + 1.22, level - 0.55)
//  N2 water.js exports lagoonCurrent(x, z, dir): 0.5x of it is the physics drift; its constants are the ones
//     the sea fragment shader uses (speed mix(1.0, 0.25, (x + 24.5) / 464.5), corridor mask), and it is 0
//     outside the corridor
//  N3 stepPlayer / stepCar on dry land and on null water change nothing and allocate nothing (100 000 calls,
//     retained heap <= 2 KB); splash.js builds no texture, at most 8 ring instances and 48 points
import assert from 'node:assert/strict';
import * as THREE from '../../libs/three/build/three.module.js';
import * as CANNON from '../../libs/cannon-es/cannon-es.js';
import { bakeTerrain, LAND } from '../../js/world2/terrain.js';

let failures = 0;
async function check(name, fn) {
    try {
        const d = await fn();
        console.log(`[PASS] ${name}`, d ? JSON.stringify(d) : '');
    } catch (err) {
        failures++;
        console.error(`[FAIL] ${name}: ${err.message}`);
    }
}
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const near = (a, b, tol, what) => assert(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);

const terrain = bakeTerrain();
const water = await import('../../js/world2/water.js');
let swim = null;
try { swim = await import('../../js/world2/swim.js'); } catch (err) { console.error('swim.js:', err.message); }

await check('N1_rule_table', () => {
    assert(swim, 'js/world2/swim.js missing');
    const { wadeFactor, carDamping, engineFactor, swimTarget } = swim;
    for (const d of [0, 0.1, 0.25, 0.5, 0.9, 1.2, 1.3, 3]) {
        near(wadeFactor(d), 1 - 0.62 * ss(0.25, 1.2, d), 1e-9, `wade ${d}`);
        near(carDamping(d), 0.4 + 2.2 * ss(0.2, 1.0, d), 1e-9, `damping ${d}`);
        near(engineFactor(d), 1 - ss(0.35, 0.9, d), 1e-9, `engine ${d}`);
    }
    assert.equal(engineFactor(0.9), 0);
    near(engineFactor(0.5), 0.82, 0.03, 'river engine factor');
    near(carDamping(0.5), 1.1, 0.005, 'river damping');
    near(swimTarget(-3, 0), -0.55, 1e-9, 'swim target at d 3');
    near(swimTarget(-1, 0), 0.22, 1e-9, 'swim target at d 1');
    return { wade: [0.1, 0.5, 0.9, 1.3].map(d => +wadeFactor(d).toFixed(3)), river: [+engineFactor(0.5).toFixed(3), +carDamping(0.5).toFixed(3)] };
});

await check('N2_lagoon_current_shared', () => {
    assert.equal(typeof water.lagoonCurrent, 'function', 'lagoonCurrent not exported from water.js');
    const dir = [0, 0];
    const s100 = water.lagoonCurrent(100, water.riverCenter(100), dir);
    near(s100, 1 - 0.75 * (100 + 24.5) / 464.5, 1e-6, 'surface speed at x 100');
    near(Math.hypot(dir[0], dir[1]), 1, 1e-9, 'unit direction');
    assert(dir[0] > 0.9, `direction ${dir}`);
    assert.equal(water.lagoonCurrent(100, water.riverCenter(100) + 200, dir), 0, 'outside the corridor');
    assert.equal(water.lagoonCurrent(-200, 0, dir), 0, 'west of the lagoon');
    assert.equal(water.lagoonCurrent(600, 470, dir), 0, 'east of the mouth');
    const scene = new THREE.Scene();
    water.installWater(THREE, scene, terrain, {});
    const f = scene.children.find(m => m.name === 'W2 water sea').material.fragmentShader;
    const L = water.LAGOON;
    for (const [k, v] of Object.entries({ LAGOON_X0: L.x0, LAGOON_LEN: L.len, LAGOON_V0: L.v0, LAGOON_V1: L.v1 })) {
        const m = new RegExp(`const float ${k} = (-?[0-9.]+);`).exec(f);
        assert(m, `${k} missing in the sea shader`);
        assert.equal(+m[1], v, `${k} shader ${m[1]} vs helper ${v}`);
    }
    assert(/mix\(LAGOON_V0, LAGOON_V1, clamp\(\(x - LAGOON_X0\) \/ LAGOON_LEN, 0\.0, 1\.0\)\)/.test(f), 'shader speed line does not use the constants');
    return { s100: +s100.toFixed(4), dir: dir.map(v => +v.toFixed(3)), LAGOON: L };
});

await check('N3_dry_path_and_fx', () => {
    assert(swim, 'js/world2/swim.js missing');
    const scene = new THREE.Scene();
    const data = water.createWaterData(terrain);
    const world = new CANNON.World();
    world.gravity.set(0, -9.82, 0);
    const player = new CANNON.Body({ mass: 75 });
    const S = swim.installSwim({ THREE, CANNON, scene, physicsWorld: world, heightAt: terrain.heightAt,
        waterAt: data.waterAt, inLand: () => true, state: { mode: 'FOOT' }, player });
    player.position.set(110, terrain.heightAt(110, 26) + 1.22, 26);
    player.velocity.set(4.2, -0.1, 1);
    const car = { chassisBody: new CANNON.Body({ mass: 1200 }), vehicle: { wheelInfos: [0, 1, 2, 3].map(() => ({ engineForce: 1500 })) } };
    car.chassisBody.position.set(112, terrain.heightAt(112, 28) + 0.6, 28);
    car.chassisBody.velocity.set(10, 0, 0);
    for (let i = 0; i < 2000; i++) { S.stepPlayer(player, 1 / 60); S.stepCar(car, 1 / 60); }
    assert.deepEqual([player.velocity.x, player.velocity.y, player.velocity.z], [4.2, -0.1, 1], 'dry player velocity changed');
    assert.deepEqual([car.chassisBody.velocity.x, car.vehicle.wheelInfos[0].engineForce], [10, 1500], 'dry car changed');
    const run = () => { for (let i = 0; i < 100000; i++) { S.stepPlayer(player, 1 / 60); S.stepCar(car, 1 / 60); } };
    run();
    if (global.gc) { global.gc(); global.gc(); }
    const h0 = process.memoryUsage().heapUsed;
    run();
    if (global.gc) { global.gc(); global.gc(); }
    const grown = process.memoryUsage().heapUsed - h0;
    assert(grown <= 2048, `retained heap grew by ${grown} B`);
    const fx = S.fx;
    for (const m of [fx.ringsMesh, fx.dropsMesh]) {
        assert(m && m.visible === false, 'fx mesh must start hidden');
        for (const u of Object.values(m.material.uniforms || {})) assert(!(u && u.value && u.value.isTexture), 'texture on fx');
        for (const v of Object.values(m.material)) assert(!(v && v.isTexture), 'texture on fx');
    }
    assert.equal(fx.ringsMesh.count, 0);
    assert(fx.ringsMesh.instanceMatrix.count === 8, 'ring instances');
    assert(fx.ringsMesh.geometry.index.count / 3 * 8 <= 400, 'ring triangles > 400');
    assert.equal(fx.dropsMesh.geometry.getAttribute('position').count, 48);
    for (let k = 0; k < 12; k++) fx.ring(0, 0, k);
    fx.drops(0, 0, 0, 30);
    assert.equal(fx.ringCount, 8);
    assert.equal(fx.dropCount, 48);
    for (let i = 0; i < 120; i++) fx.update(1 / 60);
    assert(fx.ringCount === 0 && fx.dropCount === 0 && !fx.ringsMesh.visible && !fx.dropsMesh.visible, 'fx did not go idle');
    return { retainedBytes: grown, ringTris: fx.ringsMesh.geometry.index.count / 3 * 8, gc: !!global.gc };
});

if (failures) {
    console.error(`RESULT: FAIL (${failures} check(s) failed)`);
    process.exit(1);
}
console.log('RESULT: PASS swim_check.mjs');
