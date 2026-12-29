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

// Bake all districts in game order, including the mountain *after* the resort.
// Check the worker's restored state as well as the terrain used by physics.
const { hillGround } = await import('../world_preview/hill_ground.js');
const { hill, terrain } = await hillGround(true);
const plan = await import('../../js/world2/hill/plan.js');
const { cell } = await import('../../js/world2/hill/ground.js');
const state = structuredClone(hill.state());
globalThis.name = 'highway hill';
hill.restore(state);
assert.ok(hill.land.coast, 'missing highway field in hill worker');

// Independent reference: 23 samples across the full 22 m, even in tapers.
// Bin them so we can test every actual terrain triangle at all three LODs.
const bins = new Map(), centres = [], cells = new Set();
const key = (i,j) => i*4096+j, bin = x => Math.floor(x/8);
let samples = 0, onHill = 0, highest = -Infinity;
const hits = { ground: 0, island: 0, lod: [0,0,0], trees: 0, under: 0 };
for (let i = 0; i <= Math.ceil(st.length); i++) {
    const a = section(st, Math.min(i, st.length));
    centres.push(a.at(0));
    for (let o = -11; o <= 11; o++) {
        const [x,y,z] = a.at(o), k = key(bin(x), bin(z));
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k).push([x,y,z]);
        samples++;
        for (const u of [-24,24]) for (const v of [-24,24]) cells.add(plan.cellOf(x+u,z+v));
        if (!hill.holds(x,z)) continue;
        onHill++;
        const excess = hill.groundAt(x,z) - y;
        highest = Math.max(highest,excess);
        if (excess >= 0) hits.ground++;
        if (terrain.heightAt(x,z) >= y) hits.island++;
    }
}
assert.ok(onHill > 15000);
const checked = [0,0,0];
for (let lod = 0; lod < 3; lod++) for (const id of cells) {
    const { n, m, data } = cell(id,lod);
    const f = new Float32Array(data,0,n*8), u = new Uint8Array(data), idx = new Uint32Array(data,n*32,m);
    for (let j = 0; j < m; j += 3) {
        const a = idx[j]*8, b = idx[j+1]*8, c = idx[j+2]*8;
        if (u[a*4+28] !== 0) continue; // ground, cliff and skirt
        const x = f[a], z = f[a+2], dx = f[b]-x, dz = f[b+2]-z, ex = f[c]-x, ez = f[c+2]-z;
        const det = dx*ez - dz*ex;
        if (Math.abs(det) < 1e-8) continue;
        for (let i = bin(Math.min(x,f[b],f[c])); i <= bin(Math.max(x,f[b],f[c])); i++)
            for (let k = bin(Math.min(z,f[b+2],f[c+2])); k <= bin(Math.max(z,f[b+2],f[c+2])); k++) {
                const list = bins.get(key(i,k));
                if (!list) continue;
                for (const [X,Y,Z] of list) {
                    const p = ((X-x)*ez-(Z-z)*ex)/det, q = (dx*(Z-z)-dz*(X-x))/det;
                    if (p < -1e-6 || q < -1e-6 || p+q > 1.000001) continue;
                    checked[lod]++;
                    if ((1-p-q)*f[a+1] + p*f[b+1] + q*f[c+1] >= Y) hits.lod[lod]++;
                }
            }
    }
}
assert.ok(checked.every(n => n > 500));

// Test actual placements, with extra clearance for crowns and fallen timber.
// No other road exclusions: this is the densest planting case.
const nearby = new Map();
for (const [x,,z] of centres) {
    for (let i = bin(x-20); i <= bin(x+20); i++) for (let j = bin(z-20); j <= bin(z+20); j++) {
        const k = key(i,j);
        if (!nearby.has(k)) nearby.set(k, []);
        nearby.get(k).push([x,z]);
    }
}
function inspect(list,kind,radius) {
    for (let j = 0; j < list.length; j += plan.TREE) {
        const x = list[j], z = list[j+2], points = nearby.get(key(bin(x),bin(z)));
        if (points?.some(([a,b]) => (x-a)**2+(z-b)**2 <= radius**2)) hits[kind]++;
    }
    return list.length/plan.TREE;
}
const trees = plan.trees();
let result;
do result = trees.next(); while (!result.done);
const treeCount = inspect(result.value.list,'trees',19);
let underCount = 0;
for (let id = 0; id < plan.PW*plan.PH; id++) underCount += inspect(plan.under(id),'under',15);
assert.ok(treeCount > 0 && underCount > 0);
console.log({samples,onHill,highest,checked,treeCount,underCount,hits});
assert.deepEqual(hits,{ ground: 0, island: 0, lod: [0,0,0], trees: 0, under: 0 });
console.log('PASS hill + highway clearance');
