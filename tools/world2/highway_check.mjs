// T-058: use the module worker's flag path, then test the actual mesh jobs and driving surface.
import assert from 'node:assert/strict';
globalThis.name = 'woods:-990 shores highway hill';
const { highway: st, streets, net, floorAt, onHighway, HILL } = await import('../../js/world2/resort/land.js');
const { section, chunks, intervals, guarded } = await import('../../js/world2/resort/highway.js');
const { JOBS } = await import('../../js/world2/resort/jobs.js');
const { mapLayer } = await import('../../js/world2/resort/index.js');

assert.ok(HILL && st);
assert.equal(st.w, 22);
assert.equal(streets.find(s => s.n === 'coastN').w, 10);
assert.equal(section(st, 0).h, 5);
assert.equal(section(st, st.length).h, 10);
assert.ok(mapLayer().streets.some(r => r[4] === 11));
let last = 0, triangles = 0, far = 0, rails = 0;
for (let i = 0; i < chunks; i++) {
    for (const [a,b] of intervals(st, i, chunks)) {
        assert.equal(last, a.s);
        assert.ok(Math.abs(b.h-a.h) < .35);
        if (guarded(st,a.s)) rails += 2;
        last = b.s;
    }
    const job = JOBS.coast({part:i});
    let result;
    do result = job.next(); while (!result.done);
    const mesh = result.value.value;
    assert.ok(mesh.pos.every(Number.isFinite));
    assert.ok(mesh.index.every(k => k < mesh.count));
    assert.ok(mesh.coarse > 0 && mesh.coarse < mesh.index.length);
    triangles += mesh.index.length/3;
    far += mesh.coarse/3;
}
assert.equal(last, st.length);
for (let s = 0; s < last; s += .5) {
    const a = section(st,s);
    for (const o of [-1,-.65,0,.65,1]) {
        const [x,y,z] = a.at(o*(a.h-.8));
        const surface = s < 30 ? net.heightAt(x,z) : y;
        const floor = floorAt(x,z,y+.8);
        assert.ok(floor !== null && Math.abs(surface-floor) < .25, JSON.stringify({s,o,x,y,z,floor}));
        assert.ok(onHighway({x,y,z}));
        assert.ok(!onHighway({x,y:y-3,z}));
    }
}
console.log('PASS', { length:last, chunks, triangles, far, rails });
