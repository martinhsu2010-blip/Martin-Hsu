// T-032 L3b-1: the great river as part of the streamed city (../cbd/index.js): built in its slices, shown one
// mesh per frame, disposed with it. The plan (plan.js) stays: terrain, colliders and floors are its business.
import { waterSteps, waterMaterials, upperMaterial } from './water.js';
import { weirSteps, weirChunks, weirWater, weirMaterials } from './weir.js';
import { bankSteps, bankChunks } from './banks.js';
import { lifeSteps, lifeChunks, boat } from './life.js';
export { installFleet } from './life.js';
import { SHEET } from './plan.js';
import { riverCenter, riverWidth } from '../water.js';
import { meshHeightAt } from '../clipmap.js';

// Metres from the camera to the edge of a chunk: boats and huts, then rails, tables and cordage as well.
const NEAR = { mid: 420, fine: 135, back: 20 };
// The stone of banks, weir and island: [metres from the river, smallest triangle drawn, m2].
const FAR = [[260, 2], [110, 0.3]];

// Near chunks: { key, x, z, r, mid(g, low) boats and huts, fine(g, low) what is only seen close by }.
function chunks() {
    const map = new Map(), at = (key, x, z) => { if (!map.has(key)) map.set(key, { key, mid: [], fine: [], pts: [] }); const c = map.get(key); c.pts.push([x, z]); return c; };
    bankChunks(at); weirChunks(at); lifeChunks(at);
    for (const c of map.values()) { const X = c.pts.map(p => p[0]), Z = c.pts.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); c.x = (x0 + x1) / 2; c.z = (z0 + z1) / 2; c.r = Math.hypot(x1 - x0, z1 - z0) / 2 + 20; }
    return [...map.values()];
}

// Sorts the triangles of a Geo into large, middle and small ones; returns the index counts of the first two sets.
function* bySize(g) {
    const { pos, i: index, n } = g, sets = [[], [], []], u = [0, 0, 0], v = [0, 0, 0];
    for (let k = 0; k < n; k += 3) {
        const a = index[k] * 3, b = index[k + 1] * 3, c = index[k + 2] * 3;
        for (let q = 0; q < 3; q++) { u[q] = pos[b + q] - pos[a + q]; v[q] = pos[c + q] - pos[a + q]; }
        const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
        sets[area >= FAR[0][1] ? 0 : area >= FAR[1][1] ? 1 : 2].push(index[k], index[k + 1], index[k + 2]);
        if (k % 9000 === 8997) yield;
    }
    let k = 0;
    for (const s of sets) { for (let q = 0; q < s.length; q++) index[k++] = s[q]; yield; }
    return [sets[0].length, sets[0].length + sets[1].length];
}

export function* riverSteps({ T, Geo, group, mats, city, base, heightAt, water, low, single, name }) {
    const add = m => { m.matrixAutoUpdate = false; group.add(m); return m; };
    const drop = function () { this.array = null; };
    let triangles = 0, r;
    name('stone');
    const g = new Geo(6000); yield;
    const s = new Geo(46000); yield;
    for (const _ of bankSteps(g, s, heightAt, city.props.lamp.data, base, low)) yield;
    yield* weirSteps(g, s, low); yield;
    yield* lifeSteps(g, s, low);
    const centre = new T.Sphere(new T.Vector3(-80, 2, 465), 640);
    triangles += g.triangles + s.triangles;
    yield; name('ground mesh');
    const land = add(new T.Mesh(g.build(T, centre), mats.ground));
    for (const a of [...Object.values(land.geometry.attributes), land.geometry.index]) a.onUpload(drop);
    land.name = 'W2 river ground'; land.receiveShadow = true; land.renderOrder = -1;
    yield; name('stone sort');
    const far = yield* bySize(s);
    yield; name('stone mesh');
    const stone = add(single(s.build(T, centre), mats.solid, 'river stone', centre, 0, { order: -2 }));
    yield;
    // Near chunks: what is seen far (mid) first in the index, so one draw range covers either.
    const near = [], scratch = new Geo(16000);
    for (const c of chunks()) {
        name('chunk ' + c.key);
        scratch.count = scratch.n = 0;
        for (const f of c.mid) { f(scratch, low); yield; }
        const mid = scratch.n;
        let k = 0;
        for (const f of c.fine) { f(scratch, low); if (++k % 3 === 0) yield; }
        if (!scratch.n) continue;
        yield; name('chunk mesh ' + c.key);
        const sphere = new T.Sphere(new T.Vector3(c.x, 2, c.z), c.r), mesh = add(single(scratch.build(T, sphere), mats.solid, 'river ' + c.key, sphere, 0, { order: -3 }));
        mesh.mid = mid; mesh.at = c; mesh.pooled = true;   // pooled: shown by count, see show()
        triangles += scratch.triangles;
        near.push(mesh);
        yield;
    }
    // Tour boats: one instanced mesh. Mapped by uv, so the paint does not swim over the moving hull.
    let tour = null;
    const turn = new T.Matrix4();
    if (!low) {
        name('tour mesh');
        const q = new Geo(4000);
        boat(q, 'tour', 0, 0, 0);
        for (let i = 0; i < q.count; i++) if (!q.mat[i * 4 + 1]) { q.mat[i * 4 + 1] = 1; q.mat[i * 4 + 3] = 0; }
        const geo = q.build(T);
        geo.setAttribute('iCell', new T.InstancedBufferAttribute(new Float32Array(8), 4));
        tour = add(new T.InstancedMesh(geo, mats.solid, 2));
        tour.name = 'W2 river tour'; tour.renderOrder = -3; tour.frustumCulled = false;
        for (let i = 0; i < 2; i++) tour.setColorAt(i, new T.Color(1, 1, 1));
        tour.instanceMatrix.setUsage(T.DynamicDrawUsage);
        triangles += q.triangles * 2;
        yield;
    }
    name('water');
    const own = mats.river || (mats.river = { ...waterMaterials(T, mats.shared, water, low), ...weirMaterials(T, mats.shared, water), upper: upperMaterial(T, {}, water.shared.flowMat) }); own.upper.uniforms = own.water.uniforms;
    const materials = Object.values(own), wake = own.water.uniforms;
    yield;
    const it = waterSteps({ T, city, bedAt: (x, z) => meshHeightAt(water.shared.grid, x, z), materials: own, low, name });
    while (!(r = it.next()).done) yield;
    const wet = r.value;
    own.fall.uniforms.uRipple.value = wet.ripple;
    add(wet.shore); add(wet.sheet);   // in this order: the sheet takes the place of the sea (onShow)
    yield;
    const waters = [wet.shore, wet.sheet, ...weirWater({ T, heightAt, water, materials: own, centre: riverCenter, width: riverWidth }).map(add)];
    waters[2].material = own.upper;      // the pool above the weir and, once the pictures are there, the whole ribbon
    wet.sheet.onShow = () => { water.shared.uRiver.value = 1; water.shared.ribbon.material = own.upper; };
    yield;

    let level = -1;
    function show(p) {
        const away = Math.hypot(Math.max(0, SHEET.x0 - p.x, p.x - SHEET.x1), Math.max(0, p.y - 8), Math.max(0, 335 - p.z, p.z - 612)), l = away > FAR[0][0] ? 0 : away > FAR[1][0] ? 1 : 2;
        if (l !== level) { level = l; stone.geometry.setDrawRange(0, l < 2 ? far[l] : Infinity); }
        for (const m of near) {
            const c = m.at, d = Math.hypot(p.x - c.x, Math.max(0, p.y - 6), p.z - c.z) - c.r + 20, k = low ? 0.62 : 1;
            const fine = d < NEAR.fine * k + (m.fine ? NEAR.back : 0), mid = m.mid > 0 && d < NEAR.mid * k + (m.count ? NEAR.back : 0);
            if (fine !== m.fine) { m.fine = fine; m.geometry.setDrawRange(0, fine ? Infinity : m.mid); }
            m.count = fine || mid ? 1 : 0;
            m.visible = !!m.shown && m.count > 0;
        }
    }
    // The fleet (below) says where the tour boats are; their wakes are drawn by the water.
    function sail(fleet) {
        if (!tour) return;
        for (let i = 0; i < 2; i++) {
            const b = fleet.boats[i];
            turn.makeRotationY(b.ry); turn.setPosition(b.x, b.bob, b.z);
            tour.setMatrixAt(i, turn);
            wake.uWake.value[i].set(b.x, b.z, Math.sin(b.ry), Math.cos(b.ry)); wake.uWay.value.setComponent(i, b.way);
        }
        tour.instanceMatrix.needsUpdate = true;
    }
    return {
        triangles, materials, near, tour, sheet: wet.sheet, waters,
        away: (x, z) => Math.hypot(Math.max(0, SHEET.x0 - x, x - SHEET.x1), Math.max(0, SHEET.z0 - z, z - SHEET.z1)),
        update(p, fleet) { show(p); if (fleet) sail(fleet); },
        dispose() {
            water.shared.uRiver.value = 0; water.shared.ribbon.material = water.shared.flowMat;
            for (const t of wet.textures) t.dispose();
            for (const m of materials) for (const k of ['uRipple', 'uMap', 'uCity', 'uLights']) if (m.uniforms[k]) m.uniforms[k].value = null;
        }
    };
}
