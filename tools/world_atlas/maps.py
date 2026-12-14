"""SVG layers in survey coordinates, positive z down."""
from html import escape
from itertools import pairwise

import contourpy
import shapely as sh

from land import X, Z, REGIONS, SITE, COAST


def path(points):
    return 'M' + ' '.join(f'{x:.1f},{z:.1f}' for x, z in points)


def polygons(geom):
    return ''.join(path(r.coords)+'Z' for p in sh.get_parts(geom.simplify(.25))
                   if p.geom_type == 'Polygon' for r in [p.exterior, *p.interiors])


def bands(values, levels, colors):
    gen = contourpy.contour_generator(x=X, y=Z, z=values, fill_type='OuterOffset')
    for (low, high), color in zip(pairwise(levels), colors):
        arrays, offsets = gen.filled(low, high)
        for points, indices in zip(arrays, offsets):
            rings = ''.join(path(points[i:j])+'Z' for i, j in pairwise(indices))
            yield f'<path d="{rings}" fill="{color}"/>'


def draw(world, roads, slope, grades, free=None):
    title = 'Terrain and roads' if free is None else 'Free land in green'
    yield '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1600 -1100 2200 2500" fill-rule="evenodd">'
    yield f'<title>{title}</title><rect x="-1600" y="-1100" width="2200" height="2500" fill="#f3f1e7"/>'
    if free is None:
        yield from bands(world['heights'], [1, 5, 10, 20, 40, 60, 80, 100, 200],
                         ['#e0ebd6', '#ccddbc', '#bad2a8', '#9abd96', '#78a985', '#649170', '#487360', '#305748'])
        yield '<g opacity=".55">'
        yield from bands(slope, [15, 10000], ['#eb6545'])
        yield '</g>'
    else:
        yield f'<path d="{polygons(free)}" fill="#86c8a5"/>'
    for x, color in [(COAST, '#ead19c'), (world['waterX'], '#a6d8ea')]:
        yield f'<path d="M{x} -1100H600V1400H{x}Z" fill="{color}"/>'
    yield f'<path d="{polygons(SITE)}" fill="#ce5592"/>'
    for road in roads:
        color = {'ring': '#4530a5', 'spurs': '#df8122'}.get(road.kind, '#44525c')
        yield (f'<path d="{path(road.line.coords)}" fill="none" stroke="{color}" '
               f'stroke-width="{2*road.half}"><title>{escape(road.name)}</title></path>')
    for row in grades[:2]:
        yield f'<path d="{path(row["path"])}" stroke="#008695" fill="none" stroke-width="8"/>'
    yield '<g font-family="sans-serif" font-size="30" font-weight="bold" fill="#182947">'
    for name, (x, z, u, v) in REGIONS.items():
        yield f'<path d="M{x} {z}H{u}V{v}H{x}Z" fill="none" stroke="#182947" stroke-width="4" stroke-dasharray="16 8"/>'
        yield f'<text x="{x+10}" y="{v-12}" stroke="white" paint-order="stroke" stroke-width="5">{name}</text>'
    yield f'<text x="-1550" y="-1020">{title}</text>'
    yield '<path d="M-1550 1300v12h200v-12" fill="none" stroke="#182947" stroke-width="5"/>'
    yield '<text x="-1550" y="1285">200 m</text></g></svg>'
