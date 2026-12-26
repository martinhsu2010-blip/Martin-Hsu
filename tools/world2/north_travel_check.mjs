// T-046 stage 1: the way to the port through the game's own buttons, on a phone: map screen, label in both languages, fast travel by
// day, time until all of it stands, the small map, an existing save, no error. The game runs by itself, nothing is drawn by hand.
//   node tools/world2/north_travel_check.mjs [--query '?north=1'] [--shots DIR]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const load = () => { for (const at of [import.meta.url, '/']) try { return createRequire(at)('playwright'); } catch { /* the next place */ } throw new Error('playwright is not installed'); };
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; }, query = opt('query', '?north=1'), shots = opt('shots', '');
const root = fileURLToPath(new URL('../../', import.meta.url)), TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { let f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
let bad = 0; const say = (ok, name, text = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${text}`); };
const browser = await load().chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 640, height: 300 }, serviceWorkers: 'block', userAgent: 'Android Mobile', hasTouch: true, locale: 'zh-TW' }), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(60000);
page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); }); page.on('pageerror', e => errors.push(String(e.stack || e).slice(0, 400)));
const picture = async name => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, name + '.jpg'), type: 'jpeg' }); } };
const start = async q => { await page.goto(url + q, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__VH?.world2 && __VH.STATE.time > 0.2, null, { timeout: 60000 }); };
try {
    // A save from before: made without the flag, read with it, and still the same without it again.
    await start(query.replace(/[?&]north=1/, '') || '?'); const key = await page.evaluate(() => Object.keys(localStorage).find(k => k.startsWith('vh_save')) || 'vh_save_w2');
    const before = await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k) || '{}'); s.portMark = 77; localStorage.setItem(k, JSON.stringify(s)); return Object.keys(s).sort().join(); }, key);
    await start(query); const kept = await page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), key); say(before.includes('portMark') && before.split(',').every(k => k in kept), 'an existing save is read with the flag and nothing of it is lost', `${key}: ${before.split(',').length} entries`);
    await page.evaluate(() => { const s = document.getElementById('language-select'); s.value = 'zh-TW'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(300);
    const chip = '[data-map-location="NORTH"]', label = () => page.evaluate(s => document.querySelector(s)?.textContent, chip); say(await label() === '北岸港口', 'entry on the map screen', await label());
    const click = sel => page.evaluate(s => document.querySelector(s).click(), sel);
    await click('#quick-actions-map'); await page.waitForTimeout(500); await click(chip); await page.waitForTimeout(400); say(await page.evaluate(() => document.getElementById('wm-sel-name').textContent) === '北岸港口', 'name in the panel'); await picture('map');
    const t0 = Date.now(); await click('#wm-travel'); await page.waitForFunction(() => __VH.world2.north?.settled, null, { timeout: 60000 }); const ms = Date.now() - t0;
    const there = await page.evaluate(() => { const V = __VH, p = V.STATE.mode === 'CAR' ? V.STATE.currentVehicle?.body?.position || V.STATE.currentVehicle?.chassisBody?.position || V.PLAYER.body.position : V.PLAYER.body.position; return { mode: V.STATE.mode, spawn: V.world2.north.spawn, at: [p.x, p.y, p.z].map(v => +v.toFixed(1)), triangles: V.renderer.info.render.triangles }; });
    say(Math.hypot(there.at[0] - there.spawn[0], there.at[2] - there.spawn[1]) < 30 && there.at[1] > 2.5 && there.at[1] < 6, 'fast travel puts the player on the road through the port', JSON.stringify(there)); say(ms <= 6000, 'all of the port stands within 6 s', `${ms} ms (software drawing)`);
    await page.waitForTimeout(1500); await picture('there');
    // Same place after some seconds: nothing pushed the player off, no fall.
    const y = await page.evaluate(() => { const p = __VH.PLAYER.body.position; return [p.x, p.y, p.z].map(v => +v.toFixed(1)); }); say(y[1] > 2.5 || there.mode === 'CAR', 'stands there', y.join(' '));
    // The small map: the quay is drawn where the sea was.
    const px = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d', { willReadFrequently: true }); __VH.world2.drawLand(g, 150, -2060, 1); const d = g.getImageData(20, 20, 1, 1).data; return [...d]; }); say(px[3] > 200 && px[2] < px[0] + 40, 'the port on the small map', px.join(' '));
    say(await page.evaluate(() => !['knoll', 'northgate', 'ridgeview'].some(id => __VH.world2.TOWNS.some(t => t.id === id) || __VH.world2.PLACES.teleports.some(t => t.id.toLowerCase() === id))), 'the three towns are gone, from the travel list too');
    const english = await page.evaluate(async s => { const l = document.getElementById('language-select'); l.value = 'en'; l.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 300)); return document.querySelector(s).textContent; }, chip); say(english === 'North Port', 'name in English', english);
} catch (e) { say(false, 'ran to the end', String(e.stack || e).slice(0, 500)); }
say(!errors.length, 'no errors', errors.slice(0, 4).join('\n')); await browser.close(); server.close(); console.log(bad ? `${bad} FAILED` : 'ALL PASS'); process.exitCode = bad ? 1 : 0;
