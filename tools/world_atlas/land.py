"""Clip low-slope land against live footprints. Coordinates are x,z."""
import numpy as np
import shapely as sh

from capture import CANDIDATE_ROADS, REGIONS, PLAN

X = np.arange(-1600, 601, 20)
Z = np.arange(-1100, 1401, 20)
SITE = sh.box(*PLAN['site_a_protection']['bounds_internal'])
COAST = 230


def rectangle(b):
    x, z, w, d = (b[k] for k in ('x', 'z', 'w', 'd'))
    return sh.box(x-w/2, z-d/2, x+w/2, z+d/2)


def rotated(x, z, c, s, hx, hz, **metadata):
    return sh.Polygon([(x+c*u+s*v, z-s*u+c*v)
                       for u, v in [(hx, hz), (-hx, hz), (-hx, -hz), (hx, -hz)]])


def obstacles(roads, lots):
    features = {r.name: r.area for r in roads}
    features.update({'Site A': SITE, 'beach/sea': sh.box(COAST, Z[0], X[-1], Z[-1])})
    for key, fn in [('parcels', rectangle), ('protectedAreas', rectangle),
                    ('houses', lambda b: rotated(**b))]:
        for i, obj in enumerate(lots[key]):
            features[f'{key}[{i}]'] = fn(obj)
    return features


def terrain(world):
    heights = np.array(world['heights'])
    assert heights.shape == (len(Z), len(X))
    slope = 100*np.hypot(*np.gradient(heights, 20))
    # Bilinear surface on each tile. Its largest gradient is at a corner.
    dx, dz = np.diff(heights, axis=1)/20, np.diff(heights, axis=0)/20
    grades = 100*np.hypot(np.maximum(abs(dx[1:]), abs(dx[:-1])),
                          np.maximum(abs(dz[:, 1:]), abs(dz[:, :-1])))
    j, i = np.where(grades < 8)
    tiles = sh.coverage_union_all(sh.box(X[i], Z[j], X[i]+20, Z[j]+20))
    return slope, grades, tiles


def audit(data, roads, tiles):
    areas, free = {}, {}
    for profile, lots in data['lots'].items():
        if profile == 'PHONE_LOW' and lots == data['lots']['TABLET_MED']:
            continue
        features = obstacles(roads, lots)
        assert len({r.name for r in roads}) == len(roads)
        assert lots['trunkCount'] > 0
        trunks = {f"trunk[{t['id']}]": rotated(**t) for t in lots['trunks']}
        for row in data['grades']:
            if row['name'] not in CANDIDATE_ROADS:
                continue
            half = CANDIDATE_ROADS[row['name']]['corridor_half_width_m']
            corridor = sh.LineString(row['path']).buffer(half)
            row['half'] = half
            row.setdefault('contacts', {})[profile] = [
                key for key, geom in (features | trunks).items() if corridor.intersects(geom)]
        land = tiles.difference(sh.union_all(list(features.values())))
        assert land.is_valid and land.intersection(SITE).area == 0
        free[profile] = land
        areas[profile] = {'total': land.area}
        for name, bounds in REGIONS.items():
            areas[profile][name] = land.intersection(sh.box(*bounds)).area
    for row in data['grades']:
        row['length'] = sh.LineString(row['path']).length
    return areas, free
