import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = await mkdtemp(join(tmpdir(), 'mercer-'));
const profiles = [
  ['PHONE_LOW', 844, 390, 1],
  ['PHONE_MED', 844, 390, 1.5],
  ['TABLET_MED', 1024, 768, 1.5],
  ['DESKTOP_HIGH', 960, 540, 2]
];
const files = new Map(['index.html', 'corner.js', 'textures.js', '../../libs/three/build/three.module.js']
  .map(name => [new URL(name, 'http://localhost/tools/proto_materials/').pathname, new URL(name, import.meta.url)]));
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (!files.has(path)) return res.writeHead(path === '/favicon.ico' ? 204 : 404).end();
  res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'text/html');
  res.end(await readFile(files.get(path)));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/tools/proto_materials/index.html`;
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  console.error(browser.version(), out);
  console.log('| Profile | Buffer | Mode | Calls | Tris | MiB | Compile ms | Frame ms | Δ calls | Δ MiB | Fits |');
  console.log('|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|');
  for (const [profile, width, height, cap] of profiles) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    let base;
    for (const mode of ['base', 'glass', 'shop', 'surface', 'all', 'all-night']) {
      await page.goto(url + '?cap=' + cap + '&mode=' + mode.replace('-night', '&night=1'));
      await page.waitForFunction(() => window.measure !== undefined, null, { timeout: 30000 })
        .catch(e => { throw Error(errors.join('\n') || e.message); });
      const row = await page.evaluate(() => window.measure());
      assert.deepEqual(errors, []);
      base ??= row;
      const dc = row.calls - base.calls, dm = row.mib - base.mib;
      console.log('| ' + [profile, row.size.join('×'), mode, row.calls, row.triangles, row.mib.toFixed(3),
        row.compile.toFixed(1), row.ms.toFixed(1), dc, dm.toFixed(3),
        dc <= 30 && dm <= 6 ? 'yes' : 'no'].join(' | ') + ' |');
      await page.locator('canvas').screenshot({ path: join(out, profile + '-' + mode + '.png') });
    }
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
