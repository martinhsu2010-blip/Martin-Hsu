// T-046 stage 1: the north coast in the real game (?world=2&north=1), in the views of the reference sheet and of north_views.json,
// drawn by hand with the game's own sky, light, fog, bloom and colour grade while the game stands still. Each view is
// also searched for values that are no numbers: one such pixel grows to a black square in the bloom.
//   node tools/world2/north_game_check.mjs [PROFILE] [--views hero,quay | all] [--hours 8.5,0] [--shots DIR]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const load = () => { for (const at of [import.meta.url, '/']) try { return createRequire(at)('playwright'); } catch { /* the next place */ } throw new Error('playwright is not installed'); };
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; }, profile = args[0] && !args[0].startsWith('--') ? args[0] : 'PHONE_MED', shots = opt('shots', '');
const root = fileURLToPath(new URL('../../', import.meta.url)), TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { let f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await load().chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// The game tells a phone from a tablet by the short side of the window: a phone starts small and is enlarged afterwards.
const [device, level] = profile.split('_'), small = { width: 932, height: 430 }, full = { width: 1440, height: 840 }, ctx = await browser.newContext({ viewport: device === 'PHONE' ? small : full, serviceWorkers: 'block', userAgent: { PHONE: 'Android Mobile', TABLET: 'iPad', DESKTOP: 'Desktop' }[device] }), page = await ctx.newPage(), errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); }); page.on('pageerror', e => errors.push(String(e.stack || e).slice(0, 400)));
try {
    await page.goto(`http://127.0.0.1:${server.address().port}/?world=2${opt('query', '&north=1')}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__VH?.world2 && window.__VH.STATE.time > 0, null, { timeout: 40000 });
    await page.setViewportSize(full);
    const info = await page.evaluate(async level => {
        const V = __VH, { THREE, scene, STATE, renderer, camera } = V; for (let k = 0; k < 4 && STATE.quality !== level; k++) document.getElementById('pill-quality').click(); STATE.qualityManual = true;
        const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js'), draw = EffectComposer.prototype.render; let composer = null; EffectComposer.prototype.render = function (...a) { composer = this; return draw.apply(this, a); };
        await new Promise(r => { const n = STATE.time; const wait = () => STATE.time > n && (composer || !STATE.usePostFX) ? r() : setTimeout(wait, 30); wait(); });
        window.requestAnimationFrame = () => 0; await new Promise(r => setTimeout(r, 300)); V.applyQualitySetting();     // the game stands still, at full resolution; the frames below are drawn by hand
        const sun = new THREE.Vector3(), sunLight = scene.children.find(o => o.isDirectionalLight && o.castShadow);
        const views = { ...await (await fetch('/tools/world2/north_preview/views.json')).json(), ...await (await fetch('/tools/world2/north_views.json')).json() }; let north = null; const W2 = V.world2;
        const N = [480, 280], target = new THREE.WebGLRenderTarget(...N, { type: THREE.FloatType }), pixels = new Float32Array(N[0] * N[1] * 4);
        window.portGame = { views: Object.keys(views),
            broken() { renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, ...N, pixels); renderer.setRenderTarget(null); let n = 0; for (const v of pixels) if (!Number.isFinite(v)) n++; return n; },
            info: () => ({ quality: STATE.quality, passes: composer ? composer.passes.filter(p => p.enabled).map(p => p.constructor.name) : [], fog: scene.fog.density, exposure: renderer.toneMappingExposure, sun: sunLight.intensity, hour: STATE.timeOfDay }),
            async install(name) { north = W2.north; if (!north) return 'off'; await north.settle(); return north.stats.state; },
            shot(view, hour) {
                STATE.dayCycle = true; STATE.timeOfDay = hour; const p = V.skyAtHour(hour); V.applySkyParams(p, true); sun.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - p.elevation), THREE.MathUtils.degToRad(p.azimuth));
                const v = views[view], e = new THREE.Vector3(...v.eye), to = new THREE.Vector3(...v.to), d = to.clone().sub(e).normalize(), at = e.clone().addScaledVector(d, Math.min(90, e.distanceTo(to)));
                camera.fov = v.fov; camera.position.copy(e); camera.up.set(0, 1, 0); camera.lookAt(to); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); const me = V.PLAYER?.body; window.__me = !!me; if (me) me.position.set(e.x, e.y - 1.55, e.z); W2.prime(e.x, e.z); for (let i = 0; i < 3; i++) { W2.update(e.x, e.z, 1 / 60); camera.position.copy(e); camera.lookAt(to); }
                sunLight.target.position.set(at.x, 3, at.z); sunLight.position.set(at.x + sun.x * 175, 3 + Math.max(0.35, sun.y) * 175, at.z + sun.z * 175); sunLight.updateMatrixWorld(); sunLight.target.updateMatrixWorld();
                north?.attach(renderer, camera); for (let i = 0; i < 2; i++) STATE.usePostFX && composer ? composer.render() : renderer.render(scene, camera); return renderer.domElement.toDataURL('image/jpeg', 0.88);
            } };
        return portGame.info();
    }, level);
    console.log(JSON.stringify(info)); console.log('port', await page.evaluate(n => portGame.install(n), profile));
    for (const hour of opt('hours', '8.5,0').split(',').map(Number)) for (const v of opt('views', 'hero,quay') === 'all' ? await page.evaluate(() => portGame.views) : opt('views', 'hero,quay').split(',')) {
        const data = await page.evaluate(([v, h]) => portGame.shot(v, h), [v, hour]); const n = await page.evaluate(() => portGame.broken()); console.log(`      ${v} ${hour} h: ${n} broken values`); if (n) errors.push(`${v} ${hour}: ${n} values are no numbers`);
        if (shots) { fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(path.join(shots, `${v}_${String(hour).replace('.', '_')}h.jpg`), Buffer.from(data.split(',')[1], 'base64')); } }
} catch (e) { errors.push(String(e.stack || e).slice(0, 900)); }
console.log(errors.length ? 'FAIL ' + errors.slice(0, 5).join('\n') : 'PASS  no errors, no broken values'); await browser.close(); server.close(); process.exitCode = errors.length ? 1 : 0;
