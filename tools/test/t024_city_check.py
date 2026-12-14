"""T-024 S0. Exercise the proposed resource layout in memory, before art."""
import argparse
from pathlib import Path
import shutil
import statistics
import subprocess
import sys

import t023_city_check as base


def spike():
    js = base.JS
    for old, new in [
        ('const scale = lite ? 0.5 : 1;', 'const scale = 1;'),
        ('const ec =', 'let etex = null; if (!lite) { const ec ='),
        ('const etex =', 'etex ='),
        ('etex.anisotropy = stex.anisotropy;', 'etex.anisotropy = stex.anisotropy; }'),
        ('resource.dispose();', 'resource?.dispose();'),
        ('VARIANTS = 2', 'VARIANTS = 4'),
        ('lite ? 130 : 230, NEAR_BIG = lite ? 200 : 340', 'lite ? 40 : 60, NEAR_BIG = NEAR'),
        ('LIVE_MAX = lite ? 12 : 24', 'LIVE_MAX = lite ? 8 : 16'),
        ('gen[t](helpers, w, d, h, s);', '''gen[t](helpers, w, d, h, s);
        // Front window frames and sills, one row per occupied upper floor.
        const bays = Math.max(1, Math.floor(w / 3.5)), pitch = w / bays;
        for (let y = 6; y + 1 < h; y += 3.4) for (let i=0; i<bays; i++) {
            const x = (i+.5)*pitch-w/2;
            for (const side of [-1,1]) {
                box('wall',0xeeeeee,x+side*pitch*.3,y,d/2+.06,.08,1.8,.12);
                box('wall',0xeeeeee,x,y+side*.95,d/2+.06,pitch*.6+.08,.1,.12);
            }
        }'''),
        ('const bigFacades = [], bigNear = [];', '''const bigFacades = [], bigNear = [];
    const tower = parcels.filter(b=>!b.infill && !b.noRoof && b.district==='CBD')
        .sort((a,b)=>b.h-a.h)[0];'''),
        ('kit.ry = ry;', '''if (b===tower && mode==='boxes') {
            K=kit;
            for (let i=0;i<3;i++) {
                const size = Math.min(b.w,b.d)*(.75-.2*i);
                for (const e of rectEdges(size,size))
                    facade(e,0,b.h+i*2,size,2,0,1,2,2,0xaaccff);
            }
            box('glow',0xffffff,0,b.h+6,0,4,.2,4);
            console.log('[T-023] S0 landmark',b.x,b.z);
        }
        kit.ry = ry;'''),
    ]:
        js = base.replace(js, old, new)
    return js


def run(browser, preset, js):
    high = preset == 'DESKTOP_HIGH'
    samples = []
    failures = []

    def check(key, values, limits):
        print(preset, key, values, 'limits', limits, flush=True)
        if any(v > limit for v, limit in zip(values, limits, strict=True)):
            failures.append(key)

    for i in range(3):
        with base.load(browser, preset, '?city=1', js=js) as page:
            samples.append(page.evaluate('window.ms'))
            if i < 2:
                continue
            page.evaluate(base.ORACLE)
            page.evaluate(base.replace(base.MEASURE, 'textures.size===3', 'textures.size===(C.lite?2:3)'))
            base.poly(page, preset)
            base.main_render(page)
            metrics = page.evaluate('test.walk()')
            print(preset, samples, metrics)
            check('MiB buffers/textures', [metrics['buffers'], metrics['textures']],
                  [40, 33] if high else [16, 11.5])
            for name, value, limit in [('install', statistics.median(samples), 600 if high else 400),
                                       ('max', metrics['max'], 25), ('p95', metrics['p95'], 4)]:
                try:
                    base.timing(name, value, limit)
                except AssertionError:
                    # Finish the pose table even when a CI timing exceeds its limit.
                    failures.append(name)
            poses = page.evaluate('test.poses()')
            assert len(poses) == 11
            for key, pose in {**poses, **base.SHORE}.items():
                frames = [base.capture(page, pose, key, on) for on in (False, True)]
                if key in poses:
                    limits = [6 if high else 4, 0] if key == 'aerial' else (
                        [60, 600000] if high else [30, 150000])
                    check(key, base.delta(frames[1], frames[0]), limits)
                if key in base.SHORE or key == 'aerial':
                    passes = [base.delta(frame, base.capture(page, pose, key, bool(j), ocean=False))
                              for j, frame in enumerate(frames)]
                    check(key+' reflection', base.delta(passes[1], passes[0]), [0, 40000 if high else 30000])
    return failures


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', required=True)
    parser.add_argument('--preset', choices=base.PRESETS)
    parser.add_argument('--artifacts', type=Path, required=True)
    args = parser.parse_args()
    source = subprocess.check_output(['git', 'show', args.base+':index.html'])
    assert source in (base.STRIPPED.encode(), base.HTML.encode())
    args.artifacts.mkdir(parents=True, exist_ok=True)
    sys.stdout = base.Log((args.artifacts/'report.txt').open('w'))
    js = spike()
    size = len(js.encode()) + sum(p.stat().st_size for p in Path('js/city').glob('*.js') if str(p)!=base.MODULE)
    print('S0 JS bytes', size, args.base)
    with base.sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                    args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        results = {p: run(browser, p, js) for p in ([args.preset] if args.preset else base.PRESETS)}
        browser.close()
    print(results)
    assert size <= 400*1024 and not any(results.values()), 'S0 budget'


if __name__ == '__main__':
    main()
