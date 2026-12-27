// T-032 L3b-1: joins the plan of the great river (plan.js) to the terrain and the water of World 2. ../terrain.js and
// ../water.js know nothing of it: with ?cbd=1 ../index.js calls these two after them, without it nothing here is loaded.
import { GRID } from '../grid.js';
import { meshGrid } from '../clipmap.js';
import { WEIR, SHEET, BOX, carve, waterAt } from './plan.js';
export * from './plan.js';

// Digs the bed of the river into a baked terrain, in place: the levels of the nodes inside BOX that carve() moves.
export function dig({ heights, quantum, offset }) {
    const { x0, z0, step, nx } = GRID;
    for (let z = Math.ceil(BOX.z0 / step) * step; z <= BOX.z1; z += step) for (let x = Math.ceil(BOX.x0 / step) * step; x <= BOX.x1; x += step) {
        const k = (z - z0) / step * nx + (x - x0) / step, h = offset + quantum * heights[k], y = carve(x, z, h);
        if (y !== h) heights[k] = Math.floor((y - offset) / quantum + 0.5);   // as quantize() in ../terrain.js: 0 m lies between two levels
    }
}

// waterAt of ../water.js with the great river in front: a record, null (dry: a walk or a quay above low ground), or
// what the ordinary rules say.
export function riverWaterAt(ordinary, heightAt) {
    const shared = { level: 0, depth: 0, flow: [0, 0], kind: 'sea' };
    return (x, z, out) => {
        const r = out === undefined ? shared : out;
        if (!r.flow) r.flow = [0, 0];
        const wet = waterAt(x, z, heightAt, r);
        return wet === false ? ordinary(x, z, out) : wet && r;
    };
}

// The meshes of ../water.js make room: the ribbon of the old river ends at the pool above the weir, and the sea
// leaves the rectangle of SHEET to the sheet of water.js as soon as that is drawn (uRiver).
export function joinWater(T, water, terrain) {
    const { sea, river, mist } = water.meshes, geo = river.geometry, { position, uv, alpha } = geo.attributes, index = geo.index.array;
    let last = 0;
    while (position.getX(last * 3 + 3) <= WEIR.from) last++;
    for (let v = 0; v < last * 3 + 3; v++) alpha.array[v] = 1;
    // Rows of three vertices; the second river of World 2 follows in the same buffers and stays.
    let end = last + 1;
    while (end * 3 < position.count && position.getX(end * 3) > position.getX(end * 3 - 3)) end++;
    for (let i = 0; i < index.length; i += 3) { const v = Math.max(index[i], index[i + 1], index[i + 2]); if (v >= last * 3 + 3 && v < end * 3) index[i + 1] = index[i + 2] = index[i]; }
    const f = n => n.toFixed(1), uniforms = sea.material.uniforms, uRiver = uniforms.uRiver = { value: 0 }, { uTime, uSunDir, uSunColor, uSkyColor } = uniforms;
    const cut = `
    if (uRiver > 0.5 && p.x > ${f(SHEET.x0)} && p.x < ${f(SHEET.x1)} && p.y > ${f(SHEET.z0)} && p.y < ${f(SHEET.z1)}) discard;`, line = 'vec2 p = vWorldPos.xz;';
    if (!sea.material.fragmentShader.includes(line)) throw Error('river: the shader of the sea has changed');
    sea.material.fragmentShader = sea.material.fragmentShader.replace('uniform float uTime;', 'uniform float uTime, uRiver;').replace(line, line + cut);
    water.waterAt = riverWaterAt(water.waterAt, terrain.heightAt);
    water.shared = {
        uTime, uRiver, grid: meshGrid(terrain), arc: uv.getX(last * 3), flowMat: river.material, ribbon: river, mist: mist.material,
        makeUniforms: () => ({ ...T.UniformsUtils.clone(T.UniformsLib.fog), uTime, uSunDir, uSunColor, uSkyColor })
    };
}
