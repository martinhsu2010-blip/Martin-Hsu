// Run from repository root with Node and Playwright. Serve local modules in memory.
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'road-light-'));
const origin = 'http://localhost';
async function run(browser) {
  console.log('Chromium',browser.version(),dir);
  const page = await browser.newPage({serviceWorkers:'block'});
  const errors = [];
  page.on('pageerror',e => errors.push(String(e)));
  page.on('console',msg => {
    if (msg.type()==='error') errors.push(msg.text());
  });
  await page.route('**/*',route => {
    const url = new URL(route.request().url());
    if (url.origin!==origin) return route.abort();
    const file = path.resolve('.'+url.pathname);
    if (!file.startsWith(process.cwd()+path.sep) || !fs.existsSync(file)) return route.fulfill({status:404});
    return route.fulfill({path:file});
  });
  async function capture(tier,mode,pose='drive',time='night',tone='warm') {
    const query = new URLSearchParams({tier,mode,pose,time,tone});
    await page.goto(origin+'/tools/proto_road_light/index.html?'+query);
    await page.waitForFunction(()=>window.result,null,{timeout:60000});
    if (errors.length) throw Error(errors.join('\n'));
    const id = [tier,mode,pose,time,tone].join('-');
    const [row,png] = await page.evaluate(()=>[window.result,document.querySelector('canvas').toDataURL()]);
    fs.writeFileSync(path.join(dir,id+'.png'),Buffer.from(png.split(',')[1],'base64'));
    console.log('| '+[tier,mode,pose,time,tone,...row].join(' | ')+' |');
    return row;
  }
  try {
    for (const tier of ['PHONE_LOW','PHONE_MED','TABLET_MED','DESKTOP_HIGH']) {
      const base = await capture(tier,'base');
      for (const mode of ['road','wet','lamps','edge','full','dynamic']) {
        const row = await capture(tier,mode);
        if (tier.startsWith('PHONE') && (row[1]-base[1]>30 || row[3]-base[3]>6)) throw Error('Lite budget exceeded');
      }
    }
    for (const pose of ['detail','coast','ridge']) {
      for (const mode of ['base','full']) await capture('PHONE_MED',mode,pose,'day');
    }
    await capture('PHONE_MED','full','drive','night','cool');
  } finally {
    if (errors.length) console.error(errors);
  }
}
chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']})
  .then(async browser => {
    try { await run(browser); } finally { await browser.close(); }
  }).catch(e => { console.error(e); process.exitCode = 1; });
