"""Read back the T-026B deliverables, including rounded coordinates."""
import json
from math import dist, isclose
from pathlib import Path
from xml.etree import ElementTree

import shapely as sh

OUT = Path(__file__).parent / 'out'


def read(name):
    return json.loads((OUT / (name+'.json')).read_text())


def check_ports(network):
    lines = [sh.LineString(row['path']) for row in network['lines']]
    assert all(line.length > 0 and line.is_valid for line in lines)
    for node in network['nodes']:
        if 'arms' in node:
            ports = sum(node['arms'], [])
            assert len(node['arms']) == 2 and len(ports) in (3, 4)
        else:
            ports = node.get('ports') or node['merge']
        assert len({i for i, s in ports}) == len(ports)
        for i, s in ports:
            assert 0 <= i < len(lines) and 0 <= s <= lines[i].length+.001
            assert lines[i].interpolate(s).distance(sh.Point(node['xz'])) < 25


def check():
    for f in OUT.iterdir():
        assert f.stat().st_size <= 500*1024, f
        if f.suffix == '.svg':
            ElementTree.parse(f)
    foot, vehicle = read('pedestrian'), read('vehicle')
    check_ports(foot)
    check_ports(vehicle)
    assert [n['xz'] for n in foot['nodes']] == [n['xz'] for n in vehicle['nodes'] if 'ports' in n]
    assert sum('merge' in n for n in vehicle['nodes']) == 24
    assert len(vehicle['conflicts']['sameHeight']) == 33
    gaps = vehicle['conflicts']['rampGap']
    assert len(gaps) == 6 and all(round(g['gap'], 3) == 2.802 for g in gaps)
    for row in foot['lines']:
        for test in row['tests'].values():
            assert 0 <= test['minClear'] <= row['width']
            if row['target']:
                assert test['pass'] == (test['minClear'] >= row['target'])
    e = read('extents')
    area = sh.Polygon(e['reachable'][0], e['reachable'][1:])
    assert area.is_valid and area.area == e['areaM2']
    assert sh.Polygon(e['playable']).covers(area)
    for p in [e['seed'], *e['extremes'], *e['farthest']]:
        assert area.contains(sh.Point(p))
    assert all(isclose(dist(e['seed'], p), e['distance']) for p in e['farthest'])
    for steps in read('b2').values():
        for step in steps:
            assert isclose(step['before']-step['removed'], step['after'])
        assert steps[-1]['after'] == 246000
    probes = read('corridors')
    assert len(probes) == 13
    for row in probes:
        assert row['minY'] == min(row['heights']) and row['maxY'] == max(row['heights'])
        if row['name'] in ('X01', 'H02'):
            assert len(row['heights']) >= row['length'] and not any(row['heights'])
        else:
            x, z = row['path'][-1]
            assert isclose(((x+620)/280)**2+((z-560)/240)**2, 1, abs_tol=1e-7)
    print('PASS: T-026B graph ports, conflicts, widths, reach, B2 and terrain profiles')


if __name__ == '__main__':
    check()
