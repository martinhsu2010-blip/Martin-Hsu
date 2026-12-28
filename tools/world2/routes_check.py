"""Run from the repo root with Playwright 1.55.0. Use --before on main with these two scripts copied in."""
import argparse
import http.server
import json
import os
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright
import crowd_check
import people_walk_check as walk

POINTS = dict(bay=(905, 2040), cbd=(-56, -48), stadium=(-808, -232), old=(-400, 700),
              uptown=(-700, 700), forest=(1210, 40), resort=(-1428, 6), tokyo=(818, -1262),
              west=(1172, 948), east=(1891, 2063), line=(-550, 700))


def atlas(folder, dest):
    """Text SVG, one pair per probe. No raster assets."""
    rows = []
    for i, name in enumerate(POINTS):
        if name == "line":
            continue
        layers = {}
        for night in (0, 1):
            path = folder / (name + ('-night' if night else '-day') + '.json')
            data = json.loads(path.read_text())
            s = data['summary']
            y = 76 + i * 275
            rows.append(f'<g transform="translate({12+night*254} {y})"><text y="-7">{name} · {s["total"]} people</text>')
            rows.append('<rect width="240" height="240" fill="#162436"/>')
            for key, color in [('streets', '#59667a'), ('walk', '#287d79')]:
                if night and layers[key] == data[key]:
                    rows.append(f'<use href="#{key}{i}"/>')
                    continue
                layers[key] = data[key]
                pixels = set(data[key])
                runs = []
                for j in range(240):
                    a = None
                    for b in range(241):
                        if b < 240 and j*240+b in pixels:
                            if a is None:
                                a = b
                        elif a is not None:
                            runs.append(f'M{a} {j}h{b-a}')
                            a = None
                token = '' if night else f' id="{key}{i}"'
                rows.append(f'<path{token} stroke="{color}" d="{"".join(runs)}"/>')
            for bad, color in [(False, '#ffdf8b'), (True, '#ff556b')]:
                dots = ''.join(f'M{(u-data["x"])/2+120:.1f} {(v-data["z"])/2+120:.1f}h.1'
                               for u, _, v, _, flags in data['persons'] if bool(flags) == bad)
                rows.append(f'<path stroke="{color}" stroke-width="2" stroke-linecap="round" d="{dots}"/>')
            rows.append('</g>')
    dest.write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 2810" font-family="sans-serif" font-size="12" fill="#152437">\n'
                    '<rect width="520" height="2810" fill="#f3f6f9"/><rect width="520" height="30" fill="#162436"/>'
                    '<text x="12" y="20" fill="#99a9c0">■ Street</text><text x="106" y="20" fill="#50bcb6">■ Walkable</text>'
                    '<text x="228" y="20" fill="#ffdf8b">● Person</text><text x="336" y="20" fill="#ff556b">● Flagged person</text>'
                    '<text x="12" y="46">DAY   /   480 m across</text><text x="266" y="46">NIGHT   /   north up</text>\n'
                    + '\n'.join(rows) + '\n</svg>\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cost', action='store_true', help='run existing eight-heading PHONE_MED cost probe')
    parser.add_argument('--before', action='store_true')
    parser.add_argument('--city', default=','.join(POINTS))
    parser.add_argument('--out', type=Path, default=Path('routes-out'))
    a = parser.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), walk.tk.Quiet)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    a.url = f'http://127.0.0.1:{server.server_port}/index.html'
    ok = True
    with sync_playwright() as pw:
        a.browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                       args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx, page, errors, _ = walk.session(a, 'PHONE_MED')
        if a.cost:
            page.evaluate(crowd_check.HELP)
            page.evaluate("() => G.go('cbd', -56, -48)")
            for hour in (12.5, 21.5):
                print(hour, page.evaluate(crowd_check.COST, [-56, -48, hour]), flush=True)
            ctx.close()
            if errors:
                print(errors[:5])
            return int(bool(errors))
        audit = Path(__file__).with_suffix('.mjs').read_text()
        for name in a.city.split(','):
            print('Loading', name, flush=True)
            for night in (0, 1):
                data = page.evaluate(audit, ['cbd' if name == 'stadium' else name, *POINTS[name], night, a.before])
                path = a.out / (name + ('-night' if night else '-day'))
                path.with_suffix('.json').write_text(json.dumps(data, separators=(',', ':')))
                print(path.name, data['summary'], flush=True)
                ok &= data['summary']['ok'] or a.before
        ctx.close()
        if errors:
            print(errors[:5])
            ok = False
    if a.city == ','.join(POINTS):
        atlas(a.out, a.out / 'routes.svg')
    print('RESULT:', 'PASS' if ok else 'FAIL')
    return int(not ok)


if __name__ == '__main__':
    raise SystemExit(main())
