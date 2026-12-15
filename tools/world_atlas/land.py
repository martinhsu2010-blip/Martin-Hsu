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


def b2_steps(roads, lots, tiles):
    features = obstacles(roads, lots)
    remaining = sh.box(*REGIONS['B2'])
    steps = []
    for label in ['grade', 'roads', 'parcels', 'protectedAreas', 'houses', 'Site A', 'beach/sea']:
        before = remaining.area
        if label == 'grade':
            remaining = remaining.intersection(tiles)
        else:
            group = ([r.area for r in roads] if label == 'roads' else
                     [g for k, g in features.items() if k.split('[')[0] == label])
            remaining = remaining.difference(sh.union_all(group))
        steps.append(dict(test=label, before=before, removed=before-remaining.area,
                          after=remaining.area))
    return steps


def reach(world, props, steep):
    """Flood four-neighbour ground cells, preserving holes in the polygon."""
    from collections import deque

    planes = world['planes']
    ground = sh.box(*planes['ground']).intersection(sh.box(*planes['physics']))
    water = sh.box(*planes['water'])
    dry = ground.difference(water)
    step = 4
    x0, z0, x1, z1 = ground.bounds
    x = np.arange(x0+2, x1, step)
    z = np.arange(z0+2, z1, step)
    # Use the chassis half diagonal to allow any heading at a sample.
    radius = np.hypot(1.05, 2.28)
    allowed = sh.contains_xy(dry.buffer(-radius), x[None, :], z[:, None])
    for px, pz in steep:
        if x0 < px < x1 and z0 < pz < z1:
            allowed[int((pz-z0)//step), int((px-x0)//step)] = False
    blockers = [sh.box(*b) for b in props['boxes']] + [rotated(**t) for t in props['tree']]
    blockers.extend(sh.Point(rb['x'], rb['z']).buffer(rb['island']) for rb in world['roundabouts'])
    for obstacle in blockers:
        a, b, c, d = obstacle.bounds
        i, u = np.searchsorted(x, [a-radius, c+radius], side='left')
        j, v = np.searchsorted(z, [b-radius, d+radius], side='left')
        allowed[j:v, i:u] &= ~sh.intersects_xy(obstacle.buffer(radius), x[None, i:u], z[j:v, None])

    i, j = np.searchsorted(x, 0), np.searchsorted(z, 0)
    seed = [x[i], z[j]]
    assert allowed[j, i] and any(
        sh.LineString([(p[0], p[2]) for p in a['xyz']]).distance(sh.Point(seed)) < a['half']
        for a in world['avenues'])
    seen = np.zeros_like(allowed)
    seen[j, i] = True
    queue = deque([(j, i)])
    assert not (allowed[[0, -1]].any() or allowed[:, [0, -1]].any())
    while queue:
        j, i = queue.popleft()
        for v, u in ((j-1, i), (j+1, i), (j, i-1), (j, i+1)):
            if allowed[v, u] and not seen[v, u]:
                seen[v, u] = True
                queue.append((v, u))

    # Merge horizontal runs before polygonization.
    rows, cols = np.where(np.diff(seen, axis=1))
    left, right = x[cols[::2]]+2, x[cols[1::2]]+2
    top = z[rows[::2]]-2
    area = sh.union_all(sh.box(left, top, right, top+step)).simplify(0)
    assert area.is_valid and area.area == int(seen.sum())*step**2
    j, i = np.where(seen)
    points = np.column_stack((x[i], z[j]))
    distances = np.linalg.norm(points-seed, axis=1)
    extremes = [points[f(points[:, axis])].tolist() for axis in (0, 1) for f in (np.argmin, np.argmax)]
    coast = ground.intersection(water.boundary)
    return dict(planes=planes, coast=list(coast.coords), playable=list(dry.exterior.coords),
                seed=seed, cell=step, radius=radius, areaM2=area.area,
                reachable=[list(r.coords) for r in [area.exterior, *area.interiors]],
                farthest=points[distances == distances.max()].tolist(), distance=distances.max(),
                extremes=extremes), area
