# Usage: python3 leak_probe.py RUNS LEAK_BYTES PROFILE... (run from repo root)
import json, sys, shutil, re
from pathlib import Path
from urllib.parse import urlparse
sys.argv_saved=sys.argv; sys.argv=['x','NONE']
src=Path('tools/world2/run.py').read_text().split('with sync_playwright')[0]
exec(src)  # defines inject()
from playwright.sync_api import sync_playwright
runs,leak=int(sys.argv_saved[1]),int(sys.argv_saved[2]); profs=sys.argv_saved[3:]
import os; N=int(os.environ.get('N','60'))
check=Path('tools/world2/check.js').read_text()
# Works on the pre-change check.js (10 samples, one gc) and on the D-305 version (60 samples).
old=next(o for o in ['for(let i=0;i<10;i++) {cycle();samples.push(heap())}',
                     'for(let i=0;i<60;i++) {cycle();gc();samples.push(heap())}'] if o in check)
check=check.replace('function leak(variant) {','function leak(variant,N=10,L=0) {globalThis.__leak=[];')
check=check.replace(old,'for(let i=0;i<N;i++) {cycle();if(L)globalThis.__leak.push(new Array(L>>3).fill(i+.5));gc();samples.push(heap())}')
check=check.replace('return {before,after,samples,','return {before:before.heap,after,samples,')
out=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('google-chrome'),
        args=['--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc','--disable-dev-shm-usage'])
    for prof in profs:
      for r in range(runs):
        page=b.new_page(viewport={'width':480,'height':270},service_workers='block')
        def serve(route):
            url=urlparse(route.request.url); path=Path(url.path.lstrip('/')).resolve()
            if url.hostname!='localhost' or not path.is_relative_to(Path.cwd()): return route.abort()
            if url.path=='/index.html': return route.fulfill(body=inject(prof,True),content_type='text/html')
            if url.path=='/tools/world2/check.js': return route.fulfill(body=check,content_type='text/javascript')
            if path.is_file(): return route.fulfill(path=path)
            route.fulfill(status=404)
        page.route('**/*',serve)
        page.goto('http://localhost/index.html?world=2',wait_until='commit')
        page.wait_for_function('!!window.test',timeout=180000)
        for v in ['Trimesh','Heightfield']:
            for _ in range(3): page.evaluate('v=>test.route(v)',v)
            page.evaluate('v=>test.drive(v)',v)
            res=page.evaluate('a=>test.leak(...a)',[v,N,leak])
            out.append({'profile':prof,'run':r,'variant':v,'leak':leak,'before':res['before'],'samples':res['samples'],'exact':res['exact']})
            print(prof,r,v,res['samples'][-1]-res['before'],flush=True)
        page.close()
    b.close()
Path(sys.argv_saved[0]).with_name(f'samples_{leak}_{"_".join(profs)}.json').write_text(json.dumps(out))
