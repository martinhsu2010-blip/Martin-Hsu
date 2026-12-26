// The fleet of models/cars/fleet.glb: one material for all cars, body colours and lamps per car.
// Pictures (tools/cars/fleet): colour.a is the share of body paint (.1 none, 1 all: WebP drops the colour under a clear alpha); mask r white lamps, g red, b amber, r+g cabin light, r+b roof sign, a roughness.
// Nothing in the game loads this yet (T-042 stage 3 does).
export const FLEET_COLOURS = [ // name, linear rgb, share of the cars on the road
    ['white', [.80, .80, .78], 27], ['black', [.010, .010, .012], 20], ['silver', [.46, .47, .48], 14], ['grey', [.115, .120, .128], 13], ['navy', [.012, .028, .085], 8],
    ['red', [.34, .012, .014], 6], ['beige', [.46, .40, .30], 4], ['green', [.030, .085, .058], 3], ['sky', [.17, .31, .43], 3], ['brown', [.075, .038, .024], 2]
];
export const FLEET_MODELS = { // colours each model comes in; an empty list means it has its own livery
    hatch: ['white', 'black', 'silver', 'grey', 'red', 'navy', 'sky', 'beige'], sedan: ['white', 'black', 'silver', 'grey', 'navy', 'red', 'beige', 'brown'], estate: ['white', 'black', 'silver', 'grey', 'navy', 'green', 'red', 'brown'],
    suv: ['white', 'black', 'silver', 'grey', 'navy', 'red', 'green', 'beige'], city: ['white', 'sky', 'beige', 'silver', 'red', 'green', 'black', 'grey'], taxi: [], van: ['white', 'silver', 'grey', 'black', 'navy', 'red', 'sky', 'beige'],
    pickup: ['white', 'black', 'silver', 'grey', 'red', 'navy', 'green', 'brown'], truck: ['white', 'silver', 'navy', 'green', 'red', 'sky', 'grey', 'beige'], bus: [], classic: ['beige', 'red', 'sky', 'green', 'white', 'navy', 'black', 'grey']
};
// Small differences between two cars of one model: whose wheels it may wear, and what it may carry (the `rack` shape, one more draw).
export const FLEET_WHEELS = {hatch: ['hatch', 'taxi'], sedan: ['sedan', 'estate', 'taxi'], estate: ['estate', 'sedan'], suv: ['suv'], pickup: ['pickup']}, FLEET_RACK = {estate: .15, suv: .12, van: .35};
const RGB = new Map(FLEET_COLOURS.map(([n, c]) => [n, c]));
export function fleetColour(id, r) { // r 0..1 -> [name, rgb], in the shares above
    const set = FLEET_COLOURS.filter(([n]) => FLEET_MODELS[id].includes(n)); if (!set.length) return ['livery', [1, 1, 1]];
    let t = r * set.reduce((a, c) => a + c[2], 0); for (const [n, c, w] of set) if ((t -= w) < 0) return [n, c]; return set.at(-1).slice(0, 2);
}
export const fleetRgb = n => RGB.get(n);

// The material of the file, taught to read instance colour (body paint only) and `aLamp`: head, red (.35 tail, 1 brake), left, right indicator; `aGlow`: roof sign, cabin.
export function fleetMaterial(THREE, source) {
    const m = new THREE.MeshStandardMaterial({name: 'vh_fleet', map: source.map, emissiveMap: source.emissiveMap, emissive: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: 1});
    m.emissiveMap.colorSpace = THREE.NoColorSpace; m.map.anisotropy = 4;
    m.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLamp; attribute vec2 aGlow; varying vec4 vLamp; varying vec3 vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = aLamp; vGlow = vec3(aGlow, position.x);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLamp; varying vec3 vGlow;')
            .replace('#include <map_fragment>', 'vec4 fT = texture2D(map, vMapUv), fM = texture2D(emissiveMap, vEmissiveMapUv); diffuseColor.rgb = fT.rgb;')
            .replace('#include <color_fragment>', '#ifdef USE_COLOR\n diffuseColor.rgb = max(fT.rgb - (1. - vColor) * min(fT.rgb, vec3(clamp((fT.a - .1) / .9, 0., 1.))), 0.);\n#endif')
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(fM.a, .06);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 1. - smoothstep(.08, .115, fM.a);')
            .replace('#include <emissivemap_fragment>', `float fCab = min(fM.r, fM.g), fSign = smoothstep(.85, .95, min(fM.r, fM.b));
                vec3 fL = max(fM.rgb - vec3(max(fCab, fSign), fCab, fSign), 0.);
                totalEmissiveRadiance = vec3(1., .95, .86) * fT.rgb / max(max(fT.r, fT.g), .05) * fL.r * vLamp.x * 6. + vec3(1., .02, .012) * fL.g * (vLamp.y < .5 ? vLamp.y * 1.6 : vLamp.y * 5.) + vec3(1., .30, .015) * fL.b * (vGlow.z > 0. ? vLamp.z : vLamp.w) * 2.4
                    + vec3(1., .86, .62) * (fSign * vGlow.x * 1.6 + fCab * vGlow.y * .8);`);
    };
    m.customProgramCacheKey = () => 'vh_fleet'; return m;
}
// Many cars of one shape in one draw. put(i, matrix, rgb, lamps, glow)
export function fleetInstances(THREE, geometry, material, count) {
    const g = geometry.clone(), lamp = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4), glow = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2), c = new THREE.Color(); g.setAttribute('aLamp', lamp); g.setAttribute('aGlow', glow);
    const mesh = new THREE.InstancedMesh(g, material, count); mesh.castShadow = mesh.receiveShadow = true;
    mesh.put = (i, matrix, rgb = [1, 1, 1], l = [0, 0, 0, 0], s = [0, 0]) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, c.setRGB(...rgb)); lamp.setXYZW(i, ...l); glow.setXY(i, ...s); mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = lamp.needsUpdate = glow.needsUpdate = true; };
    return mesh;
}
// gltf.scene -> {car: {size, near, wheel, mid, far, at: [4 wheel matrices]}}; quantised places are folded into the geometry
export function readFleet(THREE, scene) {
    const cars = {}; scene.updateMatrixWorld(true); let source;
    const flat = (o, root) => { source ??= o.material; const g = new THREE.BufferGeometry(), M = root.matrixWorld.clone().invert().multiply(o.matrixWorld), P = o.geometry.attributes.position, p = new Float32Array(P.count * 3), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) v.fromBufferAttribute(P, i).applyMatrix4(M).toArray(p, i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', o.geometry.attributes.normal); g.setAttribute('uv', o.geometry.attributes.uv); g.setIndex(o.geometry.index); return g; };
    for (const car of scene.children) {
        const near = car.getObjectByName('near') ?? car.children.find(c => c.name.startsWith('near')), get = n => { let r; car.traverse(o => { if (!r && (o.name === n || o.name.startsWith(n + '_') && /^\d+$/.test(o.name.slice(n.length + 1)))) r = o; }); return r; }, wheels = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'].map(get);
        // quantisation scales the wheel nodes: keep the shape in the geometry and place and turn in the matrix
        const at = wheels.map((w, i) => { w.geometry.computeBoundingBox(); const c = w.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(w.matrixWorld); return new THREE.Matrix4().compose(new THREE.Vector3(c.x, c.y, c.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i % 2 ? Math.PI : 0), new THREE.Vector3(1, 1, 1)); });
        const wheel = flat(wheels[0], car); wheel.applyMatrix4(at[0].clone().invert()); cars[car.name] = {size: car.userData.size, livery: car.userData.livery, near: flat(get('body'), car), wheel, mid: flat(get('mid'), car), far: flat(get('far'), car), at};
        const rack = get('rack'); if (rack) cars[car.name].rack = flat(rack, car);
        for (const k of ['near', 'mid', 'far', 'wheel', 'rack']) cars[car.name][k]?.computeBoundingSphere();
    }
    return {cars, source};
}
