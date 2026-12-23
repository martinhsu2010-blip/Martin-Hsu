// T-034: the sky of World 2 and everything that follows it: sun and moon light, hemisphere light,
// exposure, fog, reflection map. On by default; ?sky=0 never calls installSky.
//
// index.html keeps its own day cycle: every 0.25 s, and when a weather is chosen, applySkyParams writes
// the sun vector, the night values (windows, lamps, headlights) and its old colours. The sun vector and
// the night values stay. The colours are replaced before they are used: apply() runs at the start of
// World 2's update and again before the main camera draws, so no frame shows the old ones.
import { L, lookAt, sunAt, moonAt, weathers, SUNRISE, SUNSET } from './table.js';
import { bake, WIDTH, HEIGHT } from './clouds.js';
import { ROWS, fog, DOME_VERT, DOME_FRAG, ENV_VERT, ENV_FRAG } from './shaders.js';

export const SKY = { fog: 0.75, envGain: 0.45 };

export function installSky({ THREE: T, scene, camera = null, state, sunVector, sunLight, profile = '' }) {
    const start = performance.now(), lite = profile.endsWith('_LOW');
    const hemi = scene.children.find(o => o.isHemisphereLight), old = scene.children.find(o => o.material?.uniforms?.rayleigh);
    const look = new Float32Array(L.size), moon = new Float32Array(3), probe = new Float32Array(3), params = new Float32Array(ROWS * 4);

    // 1. Fog: two chunks of three's fragment shaders, and the shared parameters for every fogged built-in material (World 2's own
    // ShaderMaterials copy UniformsLib.fog). World 2 installs before the first frame, so nothing is compiled yet.
    const chunks = {}, C = T.ShaderChunk, libs = [T.UniformsLib.fog, ...Object.values(T.ShaderLib).map(s => s.uniforms).filter(u => u?.fogColor)];
    for (const name of ['fog_pars_fragment', 'fog_fragment']) chunks[name] = C[name];
    C.fog_pars_fragment = fog.pars(chunks.fog_pars_fragment);
    C.fog_fragment = fog.mix(chunks.fog_fragment);
    for (const u of libs) u.w2Sky = { value: params };

    // 2. The dome, and a small copy for the reflection map.
    const tex = new T.DataTexture(bake(), WIDTH, HEIGHT, T.RGBAFormat);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapNearestFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    tex.onUpdate = () => { tex.image.data = null; };   // 0.5 MiB; baked again if the context is lost
    const color = () => ({ value: new T.Color() }), vec4 = () => ({ value: new T.Vector4() }), w2Sky = { value: params };
    const uniforms = { w2Sky, uClouds: { value: tex }, uLit: color(), uShade: color(), uKey: { value: new T.Vector3() }, uDisc: vec4(), uMoon: vec4(), uCloud: vec4(), uDrift: vec4() };
    const dome = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.ShaderMaterial({ name: 'W2 sky', uniforms, vertexShader: DOME_VERT, fragmentShader: DOME_FRAG(lite), side: T.BackSide, depthWrite: false }));
    dome.name = 'W2 sky';
    dome.scale.setScalar(10000);
    dome.frustumCulled = false;
    dome.renderOrder = 1000;   // after everything opaque: only the visible sky is shaded
    scene.add(dome);
    // The reflection map has its own parameters: a little darker than the picture, never tone mapped.
    const envParams = new Float32Array(ROWS * 4), envScene = new T.Scene();
    const envUniforms = { w2Sky: { value: envParams }, uLit: color(), uShade: color(), uGround: color(), uCloud: uniforms.uCloud };
    const envDome = new T.Mesh(dome.geometry, new T.ShaderMaterial({ name: 'W2 sky env', uniforms: envUniforms, vertexShader: ENV_VERT, fragmentShader: ENV_FRAG, side: T.BackSide, depthWrite: false, toneMapped: false }));
    envDome.frustumCulled = false;
    envScene.add(envDome);
    if (old) old.visible = false;

    // 3. What the game wrote last (restored by dispose), and what this file wrote last.
    const values = () => ({ sun: new T.Color(), sunI: NaN, sky: new T.Color(), ground: new T.Color(), hemiI: NaN, fog: new T.Color(), density: NaN, ev: NaN });
    const game = values(), mine = values(), hemiBase = hemi ? hemi.intensity : 0;
    const air = scene.fog;   // the game's one fog object, also while something has taken it off the scene
    let renderer = null, density = air.density, weather = -1, night = false, disposed = false;
    const stats = { installMs: 0, applies: 0, env: 0, envMs: 0, hour: 0, weather: -1 };

    // Which look: the hour or the fixed weather whose sun the game applied. In the day cycle the clock is
    // followed between two applications; a sun vector that fits neither is looked up in the day's path.
    const close = (a, least) => a[0] * sunVector.x + a[1] * sunVector.y + a[2] * sunVector.z > least;
    const path = new Float32Array(720 * 3);
    for (let i = 0; i < 720; i++) sunAt(i / 30, path, i * 3);
    let lastX = NaN, lastY = NaN, lastZ = NaN, found = 0;
    function search() {
        if (sunVector.x === lastX && sunVector.y === lastY && sunVector.z === lastZ) return found;
        lastX = sunVector.x; lastY = sunVector.y; lastZ = sunVector.z;
        let best = -2;
        for (let i = 0; i < 720; i++) {
            const d = path[i * 3] * lastX + path[i * 3 + 1] * lastY + path[i * 3 + 2] * lastZ;
            if (d > best) { best = d; found = i / 30; }
        }
        return found;
    }
    function choose() {
        weather = -1;
        if (state.dayCycle !== false && close(sunAt(state.timeOfDay, probe), 0.9998)) { stats.hour = state.timeOfDay; return; }
        for (let i = 0; i < weathers.length; i++) if (close(weathers[i].sun, 0.999999)) { weather = i; return; }
        stats.hour = search();
    }

    const put = (to, at) => to.setRGB(look[at], look[at + 1], look[at + 2]);
    const row = (r, at, w) => { params[r * 4] = look[at]; params[r * 4 + 1] = look[at + 1]; params[r * 4 + 2] = look[at + 2]; params[r * 4 + 3] = w; };
    // Did the game write since apply()? Then those are its values.
    function remember() {
        const ev = renderer ? renderer.toneMappingExposure : NaN;
        let wrote = false;
        if (sunLight.intensity !== mine.sunI || !sunLight.color.equals(mine.sun) || !air.color.equals(mine.fog) || !hemi.color.equals(mine.sky)) {
            game.sun.copy(sunLight.color); game.sunI = sunLight.intensity; game.sky.copy(hemi.color); game.ground.copy(hemi.groundColor); game.fog.copy(air.color);
            if (renderer && ev !== mine.ev) game.ev = ev;
            wrote = true;
        }
        if (air.density !== mine.density) { density = air.density; wrote = true; }   // a new quality level
        return wrote || renderer !== null && ev !== mine.ev;
    }
    // The wind: tiles of the texture, wrapped here so the numbers stay small on the GPU.
    function drift() {
        const t = state.time || 0, storm = 1 + 2 * look[L.storm];
        uniforms.uDrift.value.set(t * 0.00045 % 1, t * 0.0007 % 1, t * 0.00022 * storm % 1, t * 0.00012 * storm % 1);
    }
    const done = new Float64Array(4);   // the clock and the sun of the last full application
    function apply() {
        if (disposed || !sunVector.lengthSq()) return;
        // Twice a frame: the second time, and while the clock stands still, only the clouds move.
        if (!remember() && done[0] === state.timeOfDay && done[1] === sunVector.x && done[2] === sunVector.y && done[3] === sunVector.z) { drift(); return; }
        done[0] = state.timeOfDay; done[1] = sunVector.x; done[2] = sunVector.y; done[3] = sunVector.z;
        choose();
        if (weather < 0) { lookAt(stats.hour, look); moonAt(stats.hour, moon); night = stats.hour < SUNRISE || stats.hour >= SUNSET; }
        else { look.set(weathers[weather].look); moon.set(weathers[weather].moon); night = moon[1] > 0; }
        mine.sunI = sunLight.intensity = look[L.sunI];
        mine.sun.copy(put(sunLight.color, L.sun));
        mine.sky.copy(put(hemi.color, L.hemi));
        put(hemi.groundColor, L.ground);
        hemi.intensity = look[L.hemiI];
        // The plain fog colour (materials without the sky fog, and the glass of downtown): the mean horizon.
        const f = air.color;
        f.setRGB(look[L.h] * 0.7 + look[L.g] * 0.3, look[L.h + 1] * 0.7 + look[L.g + 1] * 0.3, look[L.h + 2] * 0.7 + look[L.g + 2] * 0.3);
        mine.fog.copy(f);
        mine.density = air.density = density * SKY.fog;
        if (renderer) mine.ev = renderer.toneMappingExposure = look[L.ev];
        row(0, L.h, 1);
        row(1, L.m, params[7]);
        row(2, L.z, look[L.ev] / 0.6);
        row(3, L.g, look[L.halo]);
        params[16] = sunVector.x; params[17] = sunVector.y; params[18] = sunVector.z;
        params[19] = 0.11 * look[L.halo];
        const flat = Math.sqrt(sunVector.x * sunVector.x + sunVector.z * sunVector.z) || 1;
        params[20] = sunVector.x / flat; params[21] = sunVector.z / flat;
        params[22] = 1 - 0.75 * Math.min(1, Math.max(0, (sunVector.y - 0.05) / 0.4));   // a high sun warms no horizon
        put(uniforms.uLit.value, L.lit);
        put(uniforms.uShade.value, L.shade);
        uniforms.uDisc.value.set(look[L.disc], look[L.disc + 1], look[L.disc + 2], sunVector.y > -0.06 ? look[L.discI] : 0);
        uniforms.uMoon.value.set(moon[0], moon[1], moon[2], look[L.moon]);
        // The clouds' light wanders from the sun over the zenith to the moon while the moon gains strength.
        const m = look[L.moon] * look[L.moon] * (3 - 2 * look[L.moon]);
        uniforms.uKey.value.set(sunVector.x * (1 - m) + moon[0] * m, sunVector.y * (1 - m) + moon[1] * m + 3 * m * (1 - m), sunVector.z * (1 - m) + moon[2] * m).normalize();
        uniforms.uCloud.value.set(look[L.cu], look[L.ci], look[L.storm], look[L.stars]);
        drift();
        stats.applies++; stats.weather = weather;
    }

    // From World 2's update, before anything there reads the light; render() below looks at everything.
    function follow() { if (state.timeOfDay !== done[0] || sunLight.intensity !== mine.sunI) apply(); }

    // 4. The reflection map: the game's own PMREMGenerator call, at the game's own times, draws this sky.
    const P = T.PMREMGenerator.prototype, from = P.fromScene;
    let original = null, pmrem = null;
    function drawEnv(generator, sigma, rest) {
        const t = performance.now();
        apply();
        const gain = SKY.envGain * (1 + 2.3 * look[L.stars]);   // at night cars would turn black
        for (let i = 0; i < envParams.length; i++) envParams[i] = i < 16 && i % 4 < 3 ? params[i] * gain : params[i];
        envUniforms.uLit.value.copy(uniforms.uLit.value).multiplyScalar(gain);
        envUniforms.uShade.value.copy(uniforms.uShade.value).multiplyScalar(gain);
        put(envUniforms.uGround.value, L.ground).multiplyScalar(look[L.hemiI] * 0.35);
        const target = from.call(generator, envScene, sigma, ...rest);
        stats.env++; stats.envMs = performance.now() - t;
        return target;
    }
    P.fromScene = function (source, sigma, ...rest) {
        if (!source?.children?.[0]?.material?.uniforms?.rayleigh) return from.call(this, source, sigma, ...rest);
        original = source; pmrem = this;
        return drawEnv(this, sigma, rest);
    };

    // 5. Before the main camera draws (index.js calls it last in scene.onBeforeRender).
    const view = new T.Vector4(), rgb = [0, 0, 0], gameAt = [NaN, NaN], mineAt = [NaN, NaN];
    let cbdGroup = null, glass = null;
    function faceMoon(t) {
        const u = t.town?.group?.children[0]?.material?.uniforms?.uSunDir;
        if (u) u.value.copy(uniforms.uMoon.value);
    }
    function render(r, target, cbd, towns) {
        if (disposed) return;
        const begin = !renderer;
        if (begin) {
            renderer = r;
            game.ev = r.toneMappingExposure;
            r.domElement?.addEventListener?.('webglcontextrestored', () => { if (!disposed) { tex.image.data = bake(); tex.needsUpdate = true; } });
        }
        params[7] = target ? 0 : 1;
        apply();
        // The viewing direction of each pixel, for the fog: linear in its place on the screen.
        r.getCurrentViewport(view);
        const m = camera.matrixWorld.elements, q = camera.projectionMatrixInverse.elements, w = 2 / view.z, h = 2 / view.w;
        const x0 = q[12] - q[0] * (1 + w * view.x), y0 = q[13] - q[5] * (1 + h * view.y);
        for (let i = 0; i < 3; i++) {
            params[24 + i] = m[i] * q[0] * w;
            params[28 + i] = m[4 + i] * q[5] * h;
            params[32 + i] = m[i] * x0 + m[4 + i] * y0 - m[8 + i];
        }
        if (begin) {
            // The map drawn at start-up still shows the old sky: draw this one over it, in the game's own texture.
            const own = new T.PMREMGenerator(r), map = drawEnv(own, 0.04, []), to = scene.environment, was = r.getRenderTarget();
            own.dispose();
            if (to && to.image.width === map.width && to.image.height === map.height) {
                r.setRenderTarget(map);
                r.copyFramebufferToTexture(new T.Vector2(), to);
                r.setRenderTarget(was);
            }
            map.dispose();
        }
        const d = uniforms.uMoon.value, p = sunLight.position;
        if (p.x !== mineAt[0] || p.z !== mineAt[1]) { gameAt[0] = p.x; gameAt[1] = p.z; }   // index.html moved it
        if (night) {
            // The moon lights the scene: same distance and lowest height as index.html uses for the sun.
            const at = sunLight.target.position;
            p.set(at.x + d.x * 175, at.y + 175 * Math.max(0.35, d.y), at.z + d.z * 175);
            sunLight.updateMatrixWorld();
            mineAt[0] = p.x; mineAt[1] = p.z;
        }
        if (cbd && cbd.group !== cbdGroup) {
            cbdGroup = cbd.group;
            glass = cbdGroup?.getObjectByName('W2 cbd skyline')?.material.uniforms || null;
        }
        // Downtown's glass mirrors this sky, and at night its walls and the towns' face the moon.
        if (glass) {
            const cloud = 0.7 * look[L.cu];
            for (let i = 0; i < 3; i++) rgb[i] = (params[8 + i] + params[4 + i]) / 2 * (1 - cloud) + (look[L.lit + i] + look[L.shade + i]) / 2 * cloud;
            glass.uZenith.value.fromArray(rgb);
            if (night) glass.uSunDir.value.copy(d);
        }
        if (night) towns.forEach(faceMoon);
    }

    function dispose() {
        if (disposed) return;
        remember();
        disposed = true;
        Object.assign(C, chunks);
        params.fill(0);   // programs already built fall back to the plain fog colour
        for (const u of libs) delete u.w2Sky;
        scene.remove(dome);
        dome.geometry.dispose(); dome.material.dispose(); envDome.material.dispose(); tex.dispose();
        if (old) old.visible = true;
        if (sunLight.position.x === mineAt[0] && sunLight.position.z === mineAt[1]) { sunLight.position.x = gameAt[0]; sunLight.position.z = gameAt[1]; }
        sunLight.color.copy(game.sun); sunLight.intensity = game.sunI;
        hemi.color.copy(game.sky); hemi.groundColor.copy(game.ground); hemi.intensity = hemiBase;
        air.color.copy(game.fog); air.density = density;
        if (renderer) renderer.toneMappingExposure = game.ev;
        // The old sky's reflections until the game renews its map, which also frees this one.
        const back = original && pmrem ? from.call(pmrem, original, 0.04) : null;
        if (back) scene.environment = back.texture;
        P.fromScene = back ? function (...a) { back.dispose(); P.fromScene = from; return from.apply(this, a); } : from;
    }
    stats.installMs = performance.now() - start;
    return { apply, follow, render, dispose, stats, dome, look, L, params, moon, uniforms, get night() { return night; }, get hour() { return stats.hour; } };
}
