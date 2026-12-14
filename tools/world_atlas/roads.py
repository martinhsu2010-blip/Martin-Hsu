"""Plan footprints and sampled deck separations, in metres."""
from itertools import combinations
from math import pi

import numpy as np
import shapely as sh


class Road:
    def __init__(self, kind, data):
        self.kind = kind
        self.name = data.get('name') or kind
        self.half = data['half']
        self.taper = data.get('taperS')
        pts = data['xyz']
        if data.get('closed'):
            pts = pts + pts[:1]
        self.xyz = np.array([p[:3] for p in pts])
        self.line = sh.LineString(self.xyz[:, [0, 2]])
        self.stations = np.r_[0, np.cumsum(np.linalg.norm(np.diff(self.line.coords, axis=0), axis=1))]
        self.area = self.line.buffer(self.half, cap_style='flat')
        self.length = self.line.length
        if self.taper:
            self.ring_s = [p[3] for p in pts]
            assert self.taper == [min(self.ring_s), max(self.ring_s)], "Review taper coverage"
        self.lanes = data.get('lanes')

    def row(self):
        row = dict(name=self.name, kind=self.kind, half=self.half, width=2*self.half,
                   length=self.length, xyz=self.xyz.tolist())
        if self.lanes:
            row['lanes'] = self.lanes
        if self.taper:
            row.update(taperS=self.taper, ringS=self.ring_s)
        return row

    def elevations(self, points):
        if not self.xyz[:, 1].any():
            return np.zeros(len(points))
        s = sh.line_locate_point(self.line, points)
        return np.interp(s, self.stations, self.xyz[:, 1])


def inventory(world):
    roads = [Road(k, data) for k in ('avenues', 'crosses', 'ribbons', 'hillRoad',
                                    'suburbRoads', 'links', 'ring', 'spurs') for data in world[k]]
    assert len(world['spurs']) == 12
    for r in world['roundabouts']:
        radius = (r['rIn'] + r['rOut']) / 2
        center = sh.Point(r['x'], r['z'])
        circle = center.buffer(radius, quad_segs=64).exterior
        road = Road('roundabout', dict(half=r['rOut']-radius, xyz=[[x, 0, z] for x, z in circle.coords]))
        road.length = 2*pi*radius
        roads.append(road)
    return roads


def samples(area):
    # Include a point even in narrow lenses between lattice nodes.
    x, z, u, v = area.bounds
    xx, zz = np.meshgrid(np.arange(np.ceil(x), u), np.arange(np.ceil(z), v))
    inside = sh.contains_xy(area, xx, zz)
    return np.append(sh.points(xx[inside], zz[inside]), area.representative_point())


def conflicts(roads):
    found = dict(sameHeight=[], rampGap=[], lowClearance=[])
    for a, b in combinations(roads, 2):
        kinds = {a.kind, b.kind}
        if kinds in ({'avenues', 'crosses'}, {'roundabout', 'avenues'}, {'roundabout', 'crosses'}):
            continue
        pair = [a.name, b.name]
        if kinds == {'spurs'}:
            edge = sh.shortest_line(a.area, b.area)
            if edge.length < 6:
                found['rampGap'].append(dict(pair=pair, gap=edge.length, edge=list(edge.coords)))
        if not a.area.intersects(b.area):
            continue
        for part in sh.get_parts(a.area.intersection(b.area)):
            if part.area < 1e-8:
                continue
            junction = bool(sh.dwithin(a.line.intersection(b.line), part, 1e-6))
            pts = samples(part)
            ya, yb = a.elevations(pts), b.elevations(pts)
            dy = abs(ya-yb)
            same = dy <= 1e-8
            if 'spurs' in kinds:
                ramp = b if b.taper else a
                s = sh.line_locate_point(ramp.line, pts)
                rs = np.interp(s, ramp.stations, ramp.ring_s)
                same &= (rs < ramp.taper[0]) | (rs > ramp.taper[1])
            for key, mask in [('sameHeight', same), ('lowClearance', (dy > 1e-8) & (dy < 5))]:
                if mask.any():
                    i = np.flatnonzero(mask)[np.argmin(dy[mask])]
                    found[key].append(dict(pair=pair, centerlinesMeet=junction,
                                           xz=list(pts[i].coords[0]),
                                           y=[ya[i], yb[i]], dy=dy[i], maxDy=max(dy[mask])))
    return found
