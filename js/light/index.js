import { installLamps } from './lamps.js';
// T-031. The game interpolates DAY_KEYS and also applies fixed weather directly.
const noon = { exposure: .36, sunIntensity: 3.1, fogColor: 0x91b5cb };
const sunset = { exposure: .77 };
const dusk = { exposure: .88 };
const night = { exposure: 1.14, hemiSky: 0x819ad4, hemiGround: 0x435176,
    fogColor: 0x263858, sunIntensity: 1.12, nightWindows: 1 };
const storm = { exposure: .83 };
const weather = [sunset, noon, dusk, night, storm];
const cycle = [night, night, dusk, dusk, sunset, noon, noon, sunset, dusk, night, night];

export function installLight(ctx) {
    const { lightHooks: h, STATE, scene, camera, WORLD, renderer } = ctx;
    const previous = scene.onBeforeRender;
    const saved = [];
    const api = { state: 'loading', dispose };
    const roads = WORLD.roadMaterials.map(m => [m, m.emissive.clone(), m.emissiveIntensity]);
    const ambient = h.hemiLight.intensity;
    let density = scene.fog.density, lastFog = density;
    let fx;

    function set(params, changes) {
        for (const key of Object.keys(changes)) {
            saved.push([params, key, params[key]]);
            params[key] = changes[key];
        }
    }
    function apply() {
        h.applySkyParams(STATE.dayCycle ? h.skyAtHour(STATE.timeOfDay) : h.SKY_PRESETS[STATE.skyPreset], false);
    }
    function restoreFX() {
        if (!fx) return;
        fx.grade.material = fx.original;
        fx.material.dispose();
        fx.bloom.threshold = fx.threshold;
        fx.bloom.strength = fx.strength;
        fx = null;
    }
    function sync() {
        // Cool diffuse fill for asphalt under compressed daylight. Fade it out
        // using the interpolated exposure, including direct sky applications.
        const fill = Math.max(0, (.8 - renderer.toneMappingExposure) / .44);
        const moon = Math.max(0, (STATE.night - .85) / .15);
        h.hemiLight.intensity = ambient + .95 * moon;
        if (lastFog !== scene.fog.density) density = scene.fog.density;
        lastFog = scene.fog.density = density * (1 + .32 * moon);
        for (let i = 0; i < roads.length; i++) roads[i][0].emissiveIntensity = .46 * fill + .032 * moon;
        if (fx && (!STATE.usePostFX || fx.grade !== h.gradePass)) restoreFX();
        if (!STATE.usePostFX) return;
        if (fx) {
            fx.material.uniforms.uDayFill.value = Math.max(0, fill - .25);
            return;
        }
        const grade = h.gradePass, bloom = h.bloomPass;
        const original = grade.material;
        const material = original.clone();
        material.uniforms = { ...grade.uniforms, uDayFill: { value: Math.max(0, fill - .25) } };
        // Compress highlights before vignette and grain in the existing output grade.
        material.fragmentShader = original.fragmentShader
            .replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform float uDayFill;')
            .replace('vec3(1.05, 1.0, 0.92)', 'vec3(1.025, 1.0, 0.965)')
            .replace('col, 1.08);', `col, 1.04);
                    col += 0.14 * col * (1.0 - col);
                    col += 0.18 * uDayFill * smoothstep(vec3(0.), vec3(.18), col)
                        * (1.0 - smoothstep(vec3(.35), vec3(.85), col));
                    col -= 0.17 * smoothstep(vec3(0.56), vec3(1.0), col);`);
        fx = { grade, original, material, bloom, threshold: bloom.threshold, strength: bloom.strength };
        grade.material = material;
        bloom.threshold = 1.1;
        bloom.strength = .18;
    }
    function beforeRender(renderer, root, cam) {
        previous.apply(this, arguments);
        if (cam === camera) {
            sync();
            api.lamps.sync();
        }
    }
    function dispose() {
        if (api.state === 'disposed') return;
        if (scene.onBeforeRender === beforeRender) scene.onBeforeRender = previous;
        api.lamps?.dispose();
        api.lamps = null;
        restoreFX();
        h.hemiLight.intensity = ambient;
        scene.fog.density = density;
        for (const [m, color, intensity] of roads) {
            m.emissive.copy(color);
            m.emissiveIntensity = intensity;
        }
        for (const [params, key, value] of saved) params[key] = value;
        apply();
        api.state = 'disposed';
    }
    try {
        for (const [m] of roads) m.emissive.setHex(0xb8c8df);
        h.SKY_PRESETS.forEach((p, i) => set(p, weather[i]));
        h.DAY_KEYS.forEach(({ p }, i) => set(p, cycle[i]));
        apply();
        sync();
        api.lamps = installLamps(ctx);
        scene.onBeforeRender = beforeRender;
        api.state = 'ready';
        return api;
    } catch (error) {
        dispose();
        throw error;
    }
}
