import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { catalog } from './catalog.js';

function oldLamps({ WORLD: w, scene, hideOld }) {
    const hidden = new Map();
    let complete = false;
    const original = o => w.oldLampMeshes.includes(o.userData.t023Remnant || o);
    function match(o) {
        if (!o.isInstancedMesh) return;
        // T-023 can split a batch before light installs. Its retained instances
        // inherit visibility from the source on the next city render.
        const source = o.userData.t023Remnant || o;
        if (source.material !== w.lightPoolMat && !original(o)) {
            if (!complete || source.count !== w.lampPositions.length) return;
            const a = source.instanceMatrix.array;
            for (let i = 0; i < source.count; i++) {
                const p = w.lampPositions[i], j = i*16+12;
                if (Math.abs(a[j]-p.x) > .001 || a[j+1] !== 0 || Math.abs(a[j+2]-p.z) > .001) return;
            }
        }
        if (!hidden.has(o)) hidden.set(o, [o.visible, o.layers.mask]);
        o.layers.set(31);
        o.visible = false;
    }
    function scan() {
        complete = !!window.__phDone;
        scene.traverse(match);
    }
    // A slow kit import can finish after PolyHaven. Let the city assign
    // the source and remnant layers before we snapshot the completed swap.
    if (window.__phDone) hideOld();
    scan();
    return {
        sync() { if (!complete && window.__phDone) scan(); },
        restore() {
            const replaced = [...hidden.keys()].some(o => o.material !== w.lightPoolMat && !original(o));
            for (const [o,[visible,mask]] of hidden) {
                o.layers.mask = mask;
                o.visible = visible && !(original(o) && (replaced || window.__phDone));
            }
            hidden.clear();
        }
    };
}

export function installLamps(ctx) {
    const { scene, camera, lite, STATE, PROFILE, DETAIL_LAYER, WORLD, lightHooks } = ctx;
    const all = catalog(ctx), cap = lite ? 120 : 240, range = lite ? 80 : 120;
    const group = new T.Group(), lights = [], nearest = new Array(cap);
    const objects = [], color = new T.Color();
    const up = new T.Vector3(0,1,0), normal = new T.Vector3(), rotation = new T.Quaternion();
    function batch(geometry, material) {
        const mesh = new T.InstancedMesh(geometry,material,cap);
        mesh.layers.set(DETAIL_LAYER);
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.count = 0;
        objects.push(mesh);
        group.add(mesh);
        return mesh;
    }
    const shaft = new T.CylinderGeometry(.07,.13,6.4,lite ? 4 : 8,1,true).translate(0,3.2,0);
    const arm = new T.BoxGeometry(1.9,.16,.36).translate(.85,6.4,0);
    const poles = batch(mergeGeometries([shaft,arm]),new T.MeshStandardMaterial({color:0x465361}));
    shaft.dispose();
    arm.dispose();
    const heads = batch(new T.BoxGeometry(1,.12,.36),new T.MeshBasicMaterial({toneMapped:false}));
    const material = WORLD.lightPoolMat.clone();
    const pools = batch(new T.PlaneGeometry(10,10).rotateX(-Math.PI/2),material);
    heads.setColorAt(0,color);
    pools.setColorAt(0,color);
    const height = lightHooks.terrainHeight;
    // Sample only once. The shaft remains vertical on banked roads.
    for (const p of all) {
        const x = p.x+3.5*p.dx, z = p.z+3.5*p.dz;
        if (p.slope) normal.set(height(x-.5,z)-height(x+.5,z),1,height(x,z-.5)-height(x,z+.5)).normalize();
        else normal.copy(up);
        rotation.setFromUnitVectors(up,normal);
        p.pole = new T.Matrix4().makeRotationY(Math.atan2(-p.dz,p.dx)).setPosition(p.x,p.y,p.z);
        p.head = new T.Matrix4().makeRotationFromQuaternion(rotation).multiply(p.pole)
            .setPosition(p.x+1.25*p.dx,p.y+6.26,p.z+1.25*p.dz);
        p.pool = new T.Matrix4().makeRotationFromQuaternion(rotation).setPosition(x,p.slope ? height(x,z)+.15 : .14,z);
    }
    function low() { return PROFILE === 'PHONE' && STATE.quality === 'LOW'; }
    function addLight() {
        const light = new T.PointLight(0xffffff,0,15);
        light.layers.set(DETAIL_LAYER);
        group.add(light);
        lights.push(light);
    }
    function configureLights() {
        const count = low() ? 0 : 2;
        while (lights.length < count) addLight();
        while (lights.length > count) {
            const light = lights.pop();
            group.remove(light);
            light.dispose();
        }
    }
    configureLights();
    const old = oldLamps(ctx);
    scene.add(group);
    let last = -Infinity;
    function update() {
        const c = camera.position;
        let count = 0;
        for (let i = 0; i < all.length; i++) {
            const p = all[i], d = (p.x-c.x)**2+(p.y-c.y)**2+(p.z-c.z)**2;
            if (d > (lite ? 280 : 420)**2 || (count === cap && d >= nearest[count-1].distance)) continue;
            let j = Math.min(count,cap-1);
            while (j && nearest[j-1].distance > d) {
                nearest[j] = nearest[j-1];
                j--;
            }
            p.distance = d;
            nearest[j] = p;
            if (count < cap) count++;
        }
        pools.count = 0;
        poles.count = heads.count = count;
        for (let i = 0; i < count; i++) {
            const p = nearest[i];
            poles.setMatrixAt(i,p.pole);
            heads.setMatrixAt(i,p.head);
            heads.setColorAt(i,color.setHex(p.color));
            if (p.distance <= range*range) {
                pools.setMatrixAt(pools.count,p.pool);
                pools.setColorAt(pools.count++,color);
            }
        }
        for (let i = 0; i < objects.length; i++) {
            const mesh = objects[i];
            mesh.instanceMatrix.needsUpdate = true;
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        }
    }
    function sync() {
        old.sync();
        configureLights();
        const now = performance.now();
        if (now-last >= 250) {
            update();
            last = now;
        }
        const glow = Math.max(0,(STATE.night-.2)*1.25);
        material.visible = glow > 0;
        material.opacity = glow*.8;
        heads.material.color.setScalar(.28+glow*.72);
        let used = 0;
        if (glow && !low()) for (let i = 0; i < poles.count && used < lights.length; i++) {
            const p = nearest[i], l = lights[used];
            l.position.setFromMatrixPosition(p.head);
            if (l.position.distanceToSquared(camera.position) > 18*18) continue;
            l.color.setHex(p.color);
            l.intensity = 42*glow;
            l.updateMatrixWorld();
            used++;
        }
        while (used < lights.length) lights[used++].intensity = 0;
    }
    function dispose() {
        scene.remove(group);
        old.restore();
        for (const o of objects) {
            o.dispose();
            o.geometry.dispose();
            o.material.dispose();
        }
        for (const l of lights) l.dispose();
    }
    return { all, poles, heads, pools, lights, update, sync, dispose };
}
