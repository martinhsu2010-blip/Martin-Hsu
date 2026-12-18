// T-032 L1 S2c-4 splash effects: up to 8 expanding rings (one InstancedMesh) and 48 droplets (one Points).
// Both are hidden while nothing splashes (0 draw calls); no texture, no light, no geometry rebuild.
const RINGS = 8, DROPS = 48, RING_LIFE = 0.9, DROP_LIFE = 0.8;

const RING_VERT = `
attribute float aLife;
varying float vAlpha;
void main() {
    vAlpha = 0.5 * (1.0 - aLife);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}`;
const RING_FRAG = `
varying float vAlpha;
void main() { gl_FragColor = vec4(0.86, 0.94, 1.0, vAlpha); }`;
const DROP_VERT = `
attribute float aLife;
varying float vAlpha;
void main() {
    vAlpha = 0.85 * (1.0 - aLife);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(70.0 / max(-mv.z, 0.1), 1.0, 24.0);
    gl_Position = projectionMatrix * mv;
}`;
const DROP_FRAG = `
varying float vAlpha;
void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = dot(c, c);
    if (r > 0.25) discard;
    gl_FragColor = vec4(0.95, 0.97, 1.0, vAlpha * (1.0 - 4.0 * r));
}`;

export function installSplash(T, scene) {
    const ringGeo = new T.RingGeometry(0.85, 1, 24, 1);
    ringGeo.rotateX(-Math.PI / 2);
    const ringLife = new Float32Array(RINGS);
    ringGeo.setAttribute('aLife', new T.InstancedBufferAttribute(ringLife, 1).setUsage(T.DynamicDrawUsage));
    const material = (vertexShader, fragmentShader) => new T.ShaderMaterial({
        vertexShader, fragmentShader, transparent: true, depthWrite: false, fog: false });
    const ringsMesh = new T.InstancedMesh(ringGeo, material(RING_VERT, RING_FRAG), RINGS);
    ringsMesh.name = 'W2 splash rings';
    ringsMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    ringsMesh.count = 0;
    ringsMesh.visible = false;
    ringsMesh.frustumCulled = false;
    ringsMesh.renderOrder = 3;
    const mat = ringsMesh.instanceMatrix.array;
    const ring = new Float32Array(RINGS * 4); // x, y, z, age

    const dropGeo = new T.BufferGeometry();
    const dropPos = new Float32Array(DROPS * 3), dropVel = new Float32Array(DROPS * 3), dropLife = new Float32Array(DROPS);
    dropGeo.setAttribute('position', new T.BufferAttribute(dropPos, 3).setUsage(T.DynamicDrawUsage));
    dropGeo.setAttribute('aLife', new T.BufferAttribute(dropLife, 1).setUsage(T.DynamicDrawUsage));
    dropGeo.setDrawRange(0, 0);
    const dropsMesh = new T.Points(dropGeo, material(DROP_VERT, DROP_FRAG));
    dropsMesh.name = 'W2 splash drops';
    dropsMesh.visible = false;
    dropsMesh.frustumCulled = false;
    dropsMesh.renderOrder = 3;
    scene.add(ringsMesh, dropsMesh);

    let rings = 0, drops = 0;
    function writeRing(i) {
        const k = i * 4, life = ring[k + 3] / RING_LIFE, s = 0.3 + 2.7 * (1 - (1 - life) * (1 - life)), m = i * 16;
        mat[m] = s; mat[m + 1] = 0; mat[m + 2] = 0; mat[m + 3] = 0;
        mat[m + 4] = 0; mat[m + 5] = 1; mat[m + 6] = 0; mat[m + 7] = 0;
        mat[m + 8] = 0; mat[m + 9] = 0; mat[m + 10] = s; mat[m + 11] = 0;
        mat[m + 12] = ring[k]; mat[m + 13] = ring[k + 1] + 0.03; mat[m + 14] = ring[k + 2]; mat[m + 15] = 1;
        ringLife[i] = life;
    }
    function flush() {
        ringsMesh.count = rings;
        ringsMesh.visible = rings > 0;
        ringsMesh.instanceMatrix.needsUpdate = true;
        ringGeo.attributes.aLife.needsUpdate = true;
        dropGeo.setDrawRange(0, drops);
        dropsMesh.visible = drops > 0;
        dropGeo.attributes.position.needsUpdate = true;
        dropGeo.attributes.aLife.needsUpdate = true;
    }
    function spawnRing(x, y, z) {
        // A full set replaces the oldest ring.
        let i = rings;
        if (rings === RINGS) {
            i = 0;
            for (let j = 1; j < RINGS; j++) if (ring[j * 4 + 3] > ring[i * 4 + 3]) i = j;
        } else rings++;
        const k = i * 4;
        ring[k] = x; ring[k + 1] = y; ring[k + 2] = z; ring[k + 3] = 0;
        writeRing(i);
        flush();
    }
    function spawnDrops(x, y, z, speed) {
        const n = Math.min(DROPS - drops, Math.round(speed * 3));
        for (let j = 0; j < n; j++, drops++) {
            const k = drops * 3, a = Math.random() * 2 * Math.PI, h = speed * 0.22 * Math.random();
            dropPos[k] = x + Math.cos(a) * 0.3; dropPos[k + 1] = y + 0.05; dropPos[k + 2] = z + Math.sin(a) * 0.3;
            dropVel[k] = Math.cos(a) * h; dropVel[k + 1] = Math.min(9, speed * 0.4) * (0.55 + 0.45 * Math.random()); dropVel[k + 2] = Math.sin(a) * h;
            dropLife[drops] = 0;
        }
        flush();
    }
    function update(dt) {
        for (let i = 0; i < rings;) {
            const k = i * 4;
            ring[k + 3] += dt;
            if (ring[k + 3] >= RING_LIFE) {
                rings--;
                const l = rings * 4;
                ring[k] = ring[l]; ring[k + 1] = ring[l + 1]; ring[k + 2] = ring[l + 2]; ring[k + 3] = ring[l + 3];
                continue;
            }
            writeRing(i++);
        }
        for (let i = 0; i < drops;) {
            const k = i * 3;
            dropLife[i] += dt / DROP_LIFE;
            if (dropLife[i] >= 1) {
                drops--;
                const l = drops * 3;
                dropPos[k] = dropPos[l]; dropPos[k + 1] = dropPos[l + 1]; dropPos[k + 2] = dropPos[l + 2];
                dropVel[k] = dropVel[l]; dropVel[k + 1] = dropVel[l + 1]; dropVel[k + 2] = dropVel[l + 2];
                dropLife[i] = dropLife[drops];
                continue;
            }
            dropVel[k + 1] -= 9.82 * dt;
            dropPos[k] += dropVel[k] * dt; dropPos[k + 1] += dropVel[k + 1] * dt; dropPos[k + 2] += dropVel[k + 2] * dt;
            i++;
        }
        flush();
    }
    return { ring: spawnRing, drops: spawnDrops, update, ringsMesh, dropsMesh,
        get active() { return rings > 0 || drops > 0; },
        get ringCount() { return rings; }, get dropCount() { return drops; } };
}
