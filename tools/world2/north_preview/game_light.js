// The light and the picture of the real game on the preview page: the sky of World 2 (js/world2/sky) with its sun, fog, exposure
// and reflection map, and the passes after it. The numbers per device and the colour grade are read from index.html itself, so
// they cannot drift from the game. Not here: the soft contact shadows (SSAO) of the desktop.
import { installSky } from '../../../js/world2/sky/index.js';
import { sunAt } from '../../../js/world2/sky/table.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

const find = (text, rule, what) => { const m = text.match(rule); if (!m) throw new Error('index.html changed: no ' + what); return m; };
export async function gameLight({ THREE, renderer, scene, camera, sun, hemi, sunVector, profile }) {
    const text = await (await fetch(new URL('../../../index.html', import.meta.url))).text(), level = profile.split('_')[1];
    const read = (name, code) => new Function('return (' + code + ')')();
    const preset = read('preset', find(text, new RegExp('\\b' + profile + ':\\s*(\\{[^}]*\\})'), 'preset ' + profile)[1]), range = read('range', find(text, /shadowRange:\s*(\{[^}]*\})/, 'shadowRange')[1])[level] || 110;
    const grade = read('grade', find(text, /const ViceGradeShader = (\{[\s\S]*?\n        \});/, 'ViceGradeShader')[1]), bloom = find(text, /new UnrealBloomPass\(\s*new THREE\.Vector2\([^)]*\),\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)/, 'bloom').slice(1).map(Number);
    scene.fog = new THREE.FogExp2(0xffffff, preset.fog); const state = { dayCycle: true, timeOfDay: 12, time: 0 }, sky = installSky({ THREE, scene, camera, state, sunVector, sunLight: sun, profile }), dir = [0, 0, 0];
    const mark = new THREE.Scene(); mark.add(new Sky()); const pmrem = new THREE.PMREMGenerator(renderer); let env = null;     // the game asks for its old sky here; World 2 answers with the new one
    const before = scene.onBeforeRender; scene.onBeforeRender = function (r, s, cam, target) { before.apply(this, arguments); if (cam === camera) sky.render(r, target, null, []); };
    let composer = null, fxaa = null; if (preset.bloom || preset.ssao || preset.smaa) {
        composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); if (preset.bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), ...bloom)); composer.addPass(new OutputPass()); composer.addPass(new ShaderPass(grade));
        if (preset.bloom && !preset.smaa && level === 'MED') composer.addPass(fxaa = new ShaderPass(FXAAShader)); }
    const size = () => { const pr = renderer.getPixelRatio(); composer?.setPixelRatio(pr); composer?.setSize(innerWidth, innerHeight); fxaa?.uniforms.resolution.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr)); }; size();
    sun.shadow.mapSize.set(preset.shadow, preset.shadow); Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range, near: 10, far: 420 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
    return { sky, preset, range, size, hour(h) { state.timeOfDay = h; sunAt(h, dir); sunVector.set(...dir); sky.apply(); env?.dispose(); env = pmrem.fromScene(mark, 0.04); scene.environment = env.texture; },
        // As updateCameraAndLights does it, on whole texels of the shadow map; the middle is what the eye looks at instead of the player.
        shadows(x, z, y) { const t = range * 2 / preset.shadow; x = Math.floor(x / t) * t; z = Math.floor(z / t) * t; const d = sunVector; sun.target.position.set(x, y, z); sun.position.set(x + d.x * 175, y + Math.max(0.35, d.y) * 175, z + d.z * 175); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); },
        draw() { composer ? composer.render() : renderer.render(scene, camera); } };
}
