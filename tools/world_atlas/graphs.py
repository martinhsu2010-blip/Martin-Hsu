"""Planning graphs derived from ROAD_NET, in survey x,z coordinates."""
from html import escape
from itertools import combinations

import numpy as np
import shapely as sh

from land import rectangle, rotated
from maps import path, polygons

ELEVATED = {'ring', 'spurs'}


def blockers(lots, props):
    groups = dict(parcel=list(map(rectangle, lots['parcels'])),
                  house=[rotated(**h) for h in lots['houses']],
                  tree=[rotated(**t) for t in props['tree']])
    for key, (dx, dz) in dict(lamp=(.16, .16), signal=(.14, .14), bench=(.26, .9),
                             bin=(.3, .3), parked=(1, 2.15)).items():
        groups[key] = [sh.box(x-dx, z-dz, x+dx, z+dz) for x, z, *_ in props[key]]
    return {k: sh.STRtree(v) for k, v in groups.items() if v}


def clearance(line, width, trees):
    hits = []
    for kind, tree in trees.items():
        ids = tree.query(line, predicate='dwithin', distance=width/2)
        if not len(ids):
            continue
        idx = min(ids, key=lambda i: (line.distance(tree.geometries[i]), i))
        edge = sh.shortest_line(line, tree.geometries[idx])
        hits.append(dict(kind=kind, index=int(idx), clear=2*edge.length,
                         xz=list(edge.coords[0]), count=len(ids)))
    return dict(minClear=min([width]+[h['clear'] for h in hits]), hits=hits)


def shifted(line, offset):
    # Preserve vertex order and closed seams even on tight bends.
    xy = np.asarray(line.coords)
    tangent = np.gradient(xy, axis=0)
    if line.is_closed:
        tangent[0] = tangent[-1] = xy[1]-xy[-2]
    normal = tangent[:, ::-1] * [-1, 1]
    return sh.LineString(xy + offset*normal/np.linalg.norm(normal, axis=1)[:, None])


def segments(roads, rb):
    island = sh.Point(rb['x'], rb['z']).buffer((rb['rIn']+rb['rOut'])/2, quad_segs=64)
    for r in roads:
        if r.kind == 'roundabout':
            yield r, r.line
        else:
            for part in sh.get_parts(r.line.difference(island) if r.line.intersects(island) else r.line):
                yield r, part


def intersections(parts, broken):
    for (i, (a, line)), (j, (b, other)) in combinations(enumerate(parts), 2):
        if a == b or {a.kind, b.kind} & ELEVATED:
            continue
        hit = line.intersection(other)
        if hit.is_empty:
            # Include T-junctions where a road ends inside the other strip.
            # Record near misses up to one avenue width, even off the deck.
            edge = sh.shortest_line(line, other)
            if edge.length > 24:
                continue
            p, q = map(sh.Point, edge.coords)
            dy = abs(a.elevations([p])[0]-b.elevations([q])[0])
            if dy <= .25 and a.area.intersects(b.area) and edge.length <= max(a.half, b.half):
                yield i, j, edge.interpolate(.5, normalized=True)
            else:
                broken.append(dict(pair=[a.name, b.name], edge=list(edge.coords), dy=dy,
                                   pavementGap=a.area.distance(b.area)))
            continue
        if hit.geom_type == 'MultiLineString':
            hit = sh.line_merge(hit)
        for g in sh.get_parts(hit):
            p = g.representative_point()
            dy = abs(a.elevations([p])[0]-b.elevations([p])[0])
            if dy <= .25:
                yield i, j, p
            else:
                broken.append(dict(pair=[a.name, b.name], edge=[list(p.coords[0])]*2,
                                   dy=dy, pavementGap=0))


def lanes(r):
    if r.kind in ('spurs', 'roundabout'):
        return [0]
    count = r.lanes or (4 if r.kind in ('avenues', 'crosses', 'ring') else 2)
    return [sign*r.half*(2*k+1)/count for sign in (1, -1) for k in range(count//2)]


def graph(roads, rb, profiles, findings):
    parts = list(segments(roads, rb))
    vehicle = dict(lines=[], nodes=[], broken=[], conflicts={k: findings[k] for k in ('sameHeight', 'rampGap')})
    foot = dict(lines=[], nodes=[])
    driving, walking = {}, {}
    for i, (r, line) in enumerate(parts):
        driving[i] = []
        for off in lanes(r):
            curve = shifted(line, off)
            if off < 0:
                curve = curve.reverse()
            driving[i].append((len(vehicle['lines']), curve))
            vehicle['lines'].append(dict(road=r.name, offset=off, path=list(curve.coords)))
        if r.kind in ELEVATED:
            continue
        walking[i] = []
        width = 5 if r.kind == 'avenues' else 3
        for side in ([1] if r.kind == 'roundabout' else [-1, 1]):
            offset = side*(r.half+width/2+(.2 if r.kind == 'ribbons' else 0))
            walk = shifted(line, offset)
            tests = {k: clearance(walk, width, trees) for k, trees in profiles.items()}
            target = dict(avenues=3, crosses=2.4).get(r.kind)
            if target:
                for test in tests.values():
                    test['pass'] = test['minClear'] >= target
            walking[i].append((len(foot['lines']), walk))
            foot['lines'].append(dict(road=r.name, offset=offset, width=width, target=target,
                                      path=list(walk.coords), tests=tests))

    def ports(lines, p):
        return [[idx, line.project(p)] for idx, line in lines]

    for i, j, p in intersections(parts, vehicle['broken']):
        vehicle['nodes'].append(dict(xz=list(p.coords[0]), ports=ports(driving[i]+driving[j], p)))
        # Each pair of opposite sidewalks forms one crossing. All ports at
        # this node share a junction, including the outer roundabout path.
        foot['nodes'].append(dict(xz=list(p.coords[0]), arms=[ports(walking[k], p) for k in (i, j)]))

    for i, (road, line) in enumerate(parts):
        if road.kind != 'spurs':
            continue
        for end in (0, -1):
            p = sh.Point(line.coords[end])
            direction = np.diff(np.asarray(line.coords), axis=0)[end]
            kind = ('ring',) if road.xyz[end, 1] else ('avenues', 'crosses')
            options = []
            for j, (other, _) in enumerate(parts):
                if other.kind not in kind:
                    continue
                for idx, lane in driving[j]:
                    s = lane.project(p)
                    tangent = np.subtract(lane.interpolate(s+.1).coords[0], lane.interpolate(max(0, s-.1)).coords[0])
                    if np.dot(direction, tangent) > 0:
                        options.append((lane.distance(p), idx, s))
            gap, idx, s = min(options)
            ramp = [driving[i][0][0], 0 if end == 0 else line.length]
            pair = [[idx, s], ramp] if end == 0 else [ramp, [idx, s]]
            node = dict(xz=list(p.coords[0]), merge=pair, gap=gap)
            vehicle['nodes'].append(node)
            if gap > road.half:
                vehicle['broken'].append(node)
    return vehicle, foot


def svg(graph, foot=False):
    yield '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1500 -960 1850 1920">'
    yield '<rect x="-1500" y="-960" width="1850" height="1920" fill="#f4f7fa"/>'
    for row in graph['lines']:
        color = '#166384' if row['offset'] >= 0 else '#508f53'
        if foot and any(t.get('pass') is False for t in row['tests'].values()):
            color = '#c54b32'
        curve = sh.LineString(row['path']).simplify(.25)
        yield (f'<path d="{path(curve.coords)}" stroke="{color}" stroke-width="2" fill="none">'
               f'<title>{escape(row["road"])}</title></path>')
    for node in graph['nodes']:
        x, z = node['xz']
        yield f'<circle cx="{x:.2f}" cy="{z:.2f}" r="5" fill="#412c6a"/>'
    if not foot:
        for hit in graph['broken']:
            if 'edge' in hit:
                yield f'<path d="{path(hit["edge"])}" stroke="#a70c68" stroke-width="6" stroke-linecap="round"/>'
        for hit in graph['conflicts']['sameHeight']:
            x, z = hit['xz']
            yield f'<circle cx="{x}" cy="{z}" r="10" stroke="#ca4523" stroke-width="3" fill="none"/>'
        for hit in graph['conflicts']['rampGap']:
            yield f'<path d="{path(hit["edge"])}" stroke="#e78200" stroke-width="12"/>'
    yield '</svg>'


def extent_svg(extents, area):
    yield '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2500 -2500 5000 5000">'
    for key, color in zip(('physics', 'ground', 'water', 'beach'), ('#ebeff2','#a2acb0','#82c6e2','#ffd284')):
        yield f'<path d="{polygons(sh.box(*extents["planes"][key]))}" fill="{color}"/>'
    yield f'<path d="{polygons(area)}" fill-rule="evenodd" fill="#218065" opacity=".72"/>'
    yield f'<path d="{path(extents["playable"])}" stroke="#172746" stroke-width="9" fill="none"/>'
    yield f'<path d="{path(extents["coast"])}" stroke="#2467c3" stroke-width="12" fill="none"/>'
    for x, z in extents['farthest']+[extents['seed']]:
        yield f'<circle cx="{x}" cy="{z}" r="26" fill="#cc4125"/>'
    yield '</svg>'


def profiles_svg(rows, steps):
    """Common vertical scale, each trace spans its own sample sequence."""
    yield '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 1050" font-family="sans-serif" fill="#183349">'
    yield '<rect width="1120" height="1050" fill="#f5f8fa"/>'
    yield '<text x="28" y="45" font-size="26" font-weight="bold">Terrain along each probe</text>'
    peak = max(r['maxY'] for r in rows)
    yield (f'<text x="28" y="76">Start to end by sample index · common height scale 0–{peak:.2f} m'
           ' · right column shows peak absolute grade</text>')
    for i, row in enumerate(rows):
        y = 140+i*58
        samples = row['heights']
        points = np.column_stack((np.linspace(370, 970, len(samples)), y-40*np.array(samples)/peak))
        curve = sh.LineString(points).simplify(.2)
        name = escape(row['name'].removeprefix('Foothill '))
        yield f'<text x="28" y="{y-10}">{name} · {row["length"]:.1f} m</text>'
        yield f'<path d="M370 {y}h600" stroke="#b8c9d1"/>'
        yield f'<path d="{path(curve.coords)}" stroke="#087970" stroke-width="2.5" fill="none"/>'
        yield f'<text x="1090" y="{y-10}" text-anchor="end">{row["maxSlopePct"]:.4f}%</text>'
    yield '<text x="28" y="902" font-size="24" font-weight="bold">B2 remaining area · m²</text>'
    for i, step in enumerate(steps):
        x = 28+153*i
        yield f'<text x="{x}" y="943">{step["test"]}</text>'
        yield f'<text x="{x}" y="973" font-weight="bold">{step["after"]:,.0f}</text>'
        yield f'<text x="{x}" y="1002" fill="#805331">−{step["removed"]:,.0f}</text>'
    yield '</svg>'
