// node tools/test/gamepad_check.mjs <main SHA> — real Cannon and player vehicle.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { harness, html } from './traffic_harness.mjs';
import { createGamepad } from '../../js/input/gamepad.js';

const base = execFileSync('git', ['show', (process.argv[2] || 'origin/main') + ':index.html'],
    { encoding: 'utf8', maxBuffer: 4e6 });
const mock = { mapping: 'standard', axes: [0,0,0,0], buttons: Array.from({length:16}, () => ({value:0})) };
const pads = [mock];
navigator.getGamepads = () => pads;
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), {
    body: { classList: { toggle() {} } }, getElementById: () => ({ open:false })
});
const pad = createGamepad({ state:{mode:'CAR'}, notify() {} });
const dt = 1/60;
pad.poll(dt);

async function setup(source, input) {
    const h = await harness(source, 'DESKTOP_HIGH', 42);
    vm.runInContext(source.slice(source.indexOf('        const GEAR_RATIOS'), source.indexOf('        // 車身姿態', source.indexOf('        const GEAR_RATIOS'))), h);
    for (const v of h.WORLD.vehicles) v.vehicle.removeFromWorld(h.physicsWorld);
    h.WORLD.vehicles.length = 0;
    Object.assign(h, { AUDIO: { updateEngineSound() {}, playSFX() {} }, STUNT: { active:false },
        MISSION:{active:false}, claimReward:()=>0, showBanner() {}, INPUT:input });
    const car = new h.Vehicle({ name:'test', archetype:'SUPER', x:1500, z:-2350, heading:0 });
    car.flameGroup = new h.THREE.Group();
    Object.assign(h.STATE, { upgradeLevel:1, wantedStars:0, mode:'CAR', currentVehicle:car });
    car.isAI = false;
    h.WORLD.vehicles.push(car);
    return {h, car};
}
async function trace(source, input) {
    const {h,car} = await setup(source, input);
    const body = car.chassisBody, rows = [];
    for (let i=0; i<1200; i++) {
        Object.assign(input, { forward:i<540 || i>=900, backward:i>=540 && i<840,
            left:i>=90 && i<130, right:i>=310 && i<380, space:i>=450 && i<480, shift:i<60 });
        input.pad?.poll(dt);
        h.STATE.time += dt;
        h.physicsWorld.step(dt,dt,3);
        car.update(dt);
        rows.push([...body.position.toArray(), ...body.velocity.toArray(), body.velocity.length(),
            ...car.vehicle.wheelInfos.flatMap(w => [w.steering, w.engineForce, w.brake])]);
    }
    return rows;
}
const ref = await trace(base, {});
assert.deepEqual(await trace(html, {}), ref);
mock.axes[0] = .10;
assert.deepEqual(await trace(html, {pad}), ref);
console.log('PASS 1200 steps vs main, absent + drift: position, velocity, speed, steering and wheel forces identical');
const input = {pad};
const {car} = await setup(html, input);
const wheel = car.vehicle.wheelInfos[0];
function measure(axis, rt, lt, speed) {
    mock.axes[0] = axis;
    mock.buttons[7].value = rt;
    mock.buttons[6].value = lt;
    car.chassisBody.velocity.set(0,0,speed);
    pad.poll(dt);
    for (let i=0; i<20; i++) car.update(dt);
    return [wheel.engineForce, wheel.brake, wheel.steering];
}
input.forward = input.right = true;
const [engine,,steer] = measure(0,0,0,0);
input.forward = input.right = false;
input.backward = true;
const [,brake] = measure(0,0,0,5);
const [reverse] = measure(0,0,0,0);
input.backward = false;
for (const t of [.25,.5,.75,1]) {
    const raw = .05 + .95*t;
    const [gas,,angle] = measure(t,raw,0,0);
    const [,stop] = measure(0,0,raw,5);
    const [back] = measure(0,0,raw,0);
    for (const ratio of [gas/engine,stop/brake,back/reverse]) assert.ok(Math.abs(ratio-t)<1e-12);
    assert.ok(angle/steer > 0 && angle/steer <= t);
    if (t===1) assert.equal(angle,steer);
    console.log({t,gas,stop,back,angle});
}
// Loss of visibility must release even when no more animation frames run.
document.hidden = true;
document.dispatchEvent(new Event('visibilitychange'));
assert.equal(pad.brake, 0);
document.hidden = false;
document.dispatchEvent(new Event('visibilitychange'));
pad.poll(dt);
assert.equal(pad.brake, 0);
measure(0,0,0,0);
measure(1,1,0,0);
assert.equal(pad.gas, 1);
navigator.getGamepads = () => { throw new DOMException('blocked', 'SecurityError'); };
pad.poll(dt);
assert.equal(pad.gas, 0);
assert.equal(pad.steer, 0);
delete navigator.getGamepads;
pad.poll(dt);
console.log('PASS hidden, denied and unavailable Gamepad API');
console.log('RESULT: PASS');
