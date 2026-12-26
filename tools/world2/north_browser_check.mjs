// T-046 stage 1: the port in a browser. Draw calls and triangles of every view, day and night, against the limits; memory after
// leaving; pictures on request (without them a small window of the same shape: the counts are the same, the run is short).
//  node tools/world2/north_browser_check.mjs PROFILE [--env game|sample] [--views a,b] [--shots DIR] [--worker 0]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const load = () => { for (const at of [import.meta.url, '/']) try { return createRequire(at)('playwright'); } catch { /* the next place */ } throw new Error('playwright is not installed'); };
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; }, profile = args[0] && !args[0].startsWith('--') ? args[0] : 'PHONE_MED', env = opt('env', 'game'), shots = opt('shots', '');
const LIMIT = { PHONE_LOW: [90, 260000], PHONE_MED: [90, 550000], TABLET_MED: [90, 550000] }[profile] || null;     // of the whole scene; the port is one part of it
const root = fileURLToPath(new URL('../../', import.meta.url)), TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const server = http.createServer((q, r) => { let f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await load().chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] }), page = await browser.newPage({ viewport: shots ? { width: 1440, height: 840 } : { width: 480, height: 280 } });
let bad = 0; const say = (ok, name, text) => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${profile}  ${name}  ${text}`); }, errors = [];
page.on('console', m => { if (m.type() === 'error' && !/GPU stall|favicon|404/i.test(m.text())) errors.push(m.text().slice(0, 300)); }); page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
try {
    await page.goto(`http://127.0.0.1:${server.address().port}/tools/world2/north_preview/?clean&dpr=1&profile=${profile}&env=${env}&worker=${opt('worker', '1')}`);
    await page.waitForFunction(() => window.port, null, { timeout: 20000 });
    const s = await page.evaluate(async () => { const s = await port.ready(), a = s.slices.slice().sort((x, y) => x - y); return { load: s.loadMs, state: s.state, max: s.maxSliceMs, median: a[a.length >> 1] || 0 }; });
    say(s.state === 'whole' && s.median <= 4, 'build', `${s.load.toFixed(0)} ms, slices median ${s.median.toFixed(2)} ms, max ${s.max.toFixed(1)} ms`);
    const views = opt('views', '') ? opt('views', '').split(',') : await page.evaluate(() => Object.keys(port.views)); let most = [0, 0], where = ['', ''];
    for (const night of [false, true]) { await page.evaluate(n => port.light(n), night); for (const v of views) {
        const m = await page.evaluate(v => { port.go(v); port.draw(); return port.measure(); }, v), calls = m.calls + m.shadowCalls, tris = m.triangles + m.shadowTriangles, name = `${v} ${night ? 'night' : 'day'}`; console.log(`      ${name.padEnd(18)} draws ${m.calls} + shadow ${m.shadowCalls} = ${calls}   triangles ${m.triangles} + ${m.shadowTriangles} = ${tris}`);
        if (calls > most[0]) { most[0] = calls; where[0] = name; } if (tris > most[1]) { most[1] = tris; where[1] = name; }
        if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, `${v}_${night ? 'night' : 'day'}.jpg`), type: 'jpeg', quality: 84 }); } } }
    say(!LIMIT || most[0] <= LIMIT[0] && most[1] <= LIMIT[1], 'port alone, shadows included', `most draws ${most[0]} (${where[0]}), most triangles ${most[1]} (${where[1]})${LIMIT ? `; limit of the whole scene ${LIMIT}` : ''}`);
    // Leave and come back three times: nothing may stay behind.
    const m = await page.evaluate(async () => { const { north, renderer } = port, heap = async () => { for (let i = 0; i < 4; i++) { gc(); await new Promise(r => setTimeout(r, 60)); } return performance.memory.usedJSHeapSize / 1048576; }, look = async () => { port.draw(); return { heap: await heap(), geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures }; };
        const list = []; for (let i = 0; i < 4; i++) { north.dispose(); const away = await look(); await port.ready(); list.push([away, await look()]); } north.dispose(); list.push([await look()]); return list; });
    const [a, z] = [m[1][0], m[4][0]]; say(z.heap - a.heap <= 0.25 && z.geo <= a.geo && z.tex <= a.tex, 'leaves nothing behind', `heap ${a.heap.toFixed(2)} -> ${z.heap.toFixed(2)} MiB, geometries ${a.geo} -> ${z.geo}, textures ${a.tex} -> ${z.tex}`);
    const cost = m[1][1].heap - m[1][0].heap; say(cost <= 25 && m[1][1].tex - m[1][0].tex <= 5, 'memory while there', `heap +${cost.toFixed(2)} MiB, textures +${m[1][1].tex - m[1][0].tex}`);
} catch (e) { say(false, 'run', String(e.stack || e).slice(0, 600)); }
say(!errors.length, 'console', errors.slice(0, 3).join(' | ') || 'no errors'); await browser.close(); server.close(); process.exitCode = bad ? 1 : 0;
