// T-032 TB2 BK1: every town archetype has finite attributes and unit normals on every vertex.
// A zero normal becomes normalize(0) = NaN in the lit town materials; on presets with bloom
// (PHONE_MED and up) a few NaN pixels spread over the canvas and show as black frames.
// Usage: node tools/world2/town_black_check.mjs [town.js path or URL]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from '../../libs/three/build/three.module.js';

const file = process.argv[2] ? pathToFileURL(path.resolve(process.argv[2])).href : new URL('../../js/world2/town.js', import.meta.url).href;
const { ARCH, archetypeGeometry } = await import(file);
const { CAPESIDE } = await import(new URL('../../js/world2/towns/capeside.js', import.meta.url).href);
let bad = 0, vertices = 0;
ARCH.forEach((arch, i) => {
    const geo = archetypeGeometry(THREE, i, CAPESIDE.palette), n = geo.attributes.normal, p = geo.attributes.position, index = geo.index.array;
    const badVertex = v => { const l = Math.hypot(n.getX(v), n.getY(v), n.getZ(v)); return !(Math.abs(l - 1) < 1e-3); };
    let count = 0, infinite = 0, area = 0;
    for (const a of Object.values(geo.attributes)) infinite += a.array.reduce((s, x) => s + !Number.isFinite(x), 0);
    for (let v = 0; v < n.count; v++) count += badVertex(v);
    for (let t = 0; t < index.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(p, index[t + k]));
        if ([0, 1, 2].some(k => badVertex(index[t + k]))) area += new THREE.Triangle(a, b, c).getArea();
    }
    vertices += n.count;
    if (count || infinite) { bad++; console.log('BK1', arch.id, JSON.stringify({ badNormals: count, nonFinite: infinite, visibleAreaM2: +area.toFixed(2) })); }
});
console.log('BK1', bad ? 'FAIL' : 'PASS', JSON.stringify({ archetypes: ARCH.length, vertices, badArchetypes: bad }));
console.log('RESULT:', bad ? 'FAIL' : 'PASS');
process.exit(bad ? 1 : 0);
