"""T-026 and T-026B. Run from the repository root."""
import argparse
from collections import Counter
import json
from pathlib import Path
from xml.etree import ElementTree

from capture import capture, PLAN, REGIONS
from graphs import blockers, graph, svg, extent_svg, profiles_svg
from land import terrain, audit, b2_steps, reach, COAST, X, Z
from maps import draw
from roads import inventory, conflicts

OUT = Path(__file__).parent / 'out'


def rounded(obj):
    if isinstance(obj, float):
        return round(obj, 6)
    if isinstance(obj, dict):
        return {k: rounded(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [rounded(v) for v in obj]
    return obj


def save(name, obj):
    if name == 'render.json':
        obj = json.dumps(rounded(obj), allow_nan=False, indent=2)
    elif name.endswith('.json'):
        # Keep each parcel/road or grid row together for review.
        obj = json.dumps(rounded(obj), ensure_ascii=False, allow_nan=False, separators=(',', ':'))
        obj = obj.replace('},{', '},\n{').replace('],[', '],\n[')
    if name.endswith('.svg'):
        ElementTree.fromstring(obj)
    content = (obj.rstrip()+'\n').encode()
    assert len(content) <= 500*1024, (name, len(content))
    (OUT / name).write_bytes(content)


def report(data, roads, findings, areas, slope):
    world = data['world']
    yield f"""# T-026 · World atlas

Run from the repository root with Python 3.12 and Chromium. Install dependencies with
`python -m pip install playwright numpy 'shapely>=2.1' contourpy` and run
`EGL_PLATFORM=surfaceless LP_NUM_THREADS=2 python -B tools/world_atlas/atlas.py`
on Linux with Mesa (omit the environment variables for SwiftShader). If no system Chromium is available,
run `python -m playwright install chromium` first.

[Terrain](terrain.svg) · [Desktop land](desktop.svg) · [Lite land](lite.svg) · [Render counters](render.json)

Coordinates in metres, +x right, +z down. Dashed outlines show WE-02, pink marks the
Site A reserve, purple the ring, orange the spurs and teal the X01/H02 planning lines.
Green on the land maps is the area left after exclusions. SVG outlines simplified
to 0.25 m for display. JSON coordinates rounded to six decimals.

## Terrain and land

[Grid](terrain.json) covers x −1600…600 and z −1100…1400 every 20 m, rows by increasing z.
Height comes from `window.__VH.__th`. Green terrain bands begin at 1, 5, 10, 20,
40, 60, 80 and 100 m. Red marks gradient magnitude above 15% ({int((slope>15).sum())}
of {slope.size} nodes, centred differences, one-sided at boundary).
The hill is centred at (−620, 560). Sand colour starts at the task cutoff x={COAST}.
The beach mesh starts at x=225 (|z| ≤ 1100). The water plane starts at x={world['waterX']}.
The terrain function alone does not locate water.

Free area uses 20 m tiles whose maximum bilinear corner grade is strictly below 8%.
Subtract the union of all road footprints including overhead decks, city parcels,
rotated suburb house rectangles, fillCityCoverage protectedAreas, the Site A protection
box and x ≥ 230. Areas in m² are estimates from this surface and the clipped geometry.
The grid can miss sub-tile slopes. Ground support and buildability were not tested.

| Profile | Whole grid | B1 | B2 | B3 |
|---|---:|---:|---:|---:|"""
    for key, row in areas.items():
        yield '| '+key+' | '+' | '.join(f'{v:,.1f}' for v in row.values())+' |'
    yield """
[Desktop](desktop.json) and [lite](lite.json) contain the ?city=1 parcels, Site A
footprints, houses and protected areas. Tablet and phone dumps matched. district is
the installed assignment, cityDistrict is evaluated at the parcel centre.
Billboard is the runtime noRoof flag. Indices are zero-based."""
    for k, lots in data['lots'].items():
        counts = Counter(p['district'] for p in lots['parcels'])
        boards = [i for i, p in enumerate(lots['parcels']) if p['billboard']]
        yield f"\n- {k} · {sum(counts.values())} parcels {dict(counts)}, billboards {boards}, {len(lots['houses'])} houses"
    yield """
## Corridors

[Profiles](corridors.json) ([SVG](corridors.svg)) use WE-01C build_centerline including fillets. Grades are
absolute height changes per horizontal distance at ≤1 m steps. Contacts use the
WE-01C corridor half-width and round caps against the same exclusions as land.
They include endpoint connections and rotated tree trunk proxies from TREE_COLLIDERS
(lot dumps retain only trunks reaching the corridor latitude range or farther along +z).
Foothill probes run radially from live road ends to the hillBump ellipse.
They measure terrain only. See [graph methods](../GRAPH-SCHEMA.md) for assumptions,
[B2 arithmetic](b2.json), [reach](extents.svg), [walks](pedestrian.svg) and [lanes](vehicle.svg).

| Path | Length m | Peak grade % | Contacts |
|---|---:|---:|---|"""
    for row in data['grades']:
        contacts = row.get('contacts', {})
        hits = ', '.join(sorted(set(sum(contacts.values(), [])))) if contacts else 'unmeasured'
        yield f"| {row['name']} | {row['length']:.3f} | {row['maxSlopePct']:.3f} | {hits or 'none'} |"
    edges = [item for item in findings['sameHeight'] if not item['centerlinesMeet']]
    edge_names = ', '.join(' × '.join(item['pair']) for item in edges)
    yield f"""
## Roads

[Inventory](roads.json) uses paved cross extents and plan centreline lengths,
including the closing ring segment. The roundabout uses its mid-radius.
The ring half-width is {world['ring'][0]['half']} m. createHighwayTexture(2, true)
marks two lanes per direction, 4.5 m gross per lane before divider and shoulders.
ROAD_NET has one ring traffic route per direction.

[Conflict candidates](conflicts.json) count connected overlap patches per pair.
Roads are flat-ended centreline buffers. A 1 m lattice plus one interior point
per patch samples linear centreline y at nearest station, zero for flat streets.
Banking, paint offsets, slab thickness, self-crossings and between-sample extrema
are unmeasured. Design intent cannot be inferred for remaining junctions.

- {len(findings['sameHeight'])} equal-height candidates (tolerance 1e−8 m), excluding
  avenue × cross, roundabout approaches and ramp taperS. In this build taperS spans
  each whole spur. This exclusion only applies to equal-height results.
  Pavement overlaps without a centreline meeting in the patch (1 µm tolerance)
  were found for {edge_names or 'no pairs'}.
- {len(findings['rampGap'])} spur pairs with plan edge gap below 6 m.
- {len(findings['lowClearance'])} patches with sampled 0 < |Δy| < 5 m above tolerance,
  including ramp approaches. Each record gives a minimum witness and maximum in band.

| Spur | Neighbour | Gap m |
|---|---|---:|"""
    for item in findings['rampGap']:
        a, b = item['pair']
        yield f"| {a} | {b} | {item['gap']:.3f} |"
    yield """
| Road | Width m | Length m |
|---|---:|---:|"""
    for r in roads:
        yield f'| {r.name} | {2*r.half:g} | {r.length:.2f} |'
    if not data['render']['DESKTOP_HIGH']:
        marker = '## Headless rendering'
        previous = (OUT/'report.md').read_text().split(marker, 1)[1]
        yield '\n'+marker+previous
        return
    yield f"""
## Headless rendering

Chromium {data['chromium']}, T-023 seed 5019, spoofed desktop GPU, pauseRender=true.
Each profile reuses the 11 base T-023 poses and three z-min edge views aimed
at region centres. [Raw data](render.json) records camera positions and targets,
renderer.info.render calls and triangles after a warm-up draw and reset,
and renderer.info.memory geometries and textures at each pose in sequence.
T-023 capture uses 1024×768 and includes active passes. Resource counts can
depend on browser and load order. No device FPS, offline or capacity estimates."""


def generate(data):
    OUT.mkdir(exist_ok=True)
    world = data['world']
    roads = inventory(world)
    findings = conflicts(roads)
    slope, grades, tiles = terrain(world)
    assert data['lots']['PHONE_LOW'] == data['lots']['TABLET_MED']
    assert data['props']['PHONE_LOW'] == data['props']['TABLET_MED']
    areas, free = audit(data, roads, tiles)
    for entry in PLAN['phases']['1']['engineering']['items']:
        if entry['id'] in ('X01', 'H02'):
            row = next(r for r in data['grades'] if r['name'] == entry['id'])
            assert round(row['length'], 3) == entry['length_m']
    profiles = {}
    steps = {}
    for preset in areas:
        lots = data['lots'][preset]
        steps[preset] = b2_steps(roads, lots, tiles)
        assert abs(steps[preset][-1]['after']-areas[preset]['B2']) < 1e-6
        profiles[preset] = blockers(lots, data['props'][preset])
    save('b2.json', steps)
    save('corridors.svg', '\n'.join(profiles_svg(data['grades'], steps['DESKTOP_HIGH'])))
    extents, area = reach(world, data['props']['DESKTOP_HIGH'], data['steep'])
    save('extents.json', extents)
    save('extents.svg', '\n'.join(extent_svg(extents, area)))
    vehicle, foot = graph(roads, world['roundabouts'][0], profiles, findings)
    for name, network in [('pedestrian', foot), ('vehicle', vehicle)]:
        save(name+'.json', network)
        save(name+'.svg', '\n'.join(svg(network, name == 'pedestrian')))
    save('corridors.json', data['grades'])
    if not data['render']['DESKTOP_HIGH']:
        save('report.md', '\n'.join(report(data, roads, findings, areas, slope)))
        return
    assert set(data['render']) == set(data['lots'])
    for frames in data['render'].values():
        for mode in ('base', '?city=1&house=1'):
            assert len(frames[mode]) == 14 and frames[mode].keys() == frames['poses'].keys()
            assert all(min(row.values()) > 0 for row in frames[mode].values())
    save('render.json', data['render'])
    save('roads.json', dict(roads=[r.row() for r in roads], roundabouts=world['roundabouts']))
    save('conflicts.json', findings)
    save('terrain.json', dict(x=X.tolist(), z=Z.tolist(), hill=world['hill'], waterX=world['waterX'],
                              heights=world['heights'], slopePct=slope.tolist(), tileMaxPct=grades.tolist(),
                              regions=REGIONS, site=PLAN['site_a_protection'], freeM2=areas))
    for name, preset in [('desktop', 'DESKTOP_HIGH'), ('lite', 'TABLET_MED')]:
        save(name+'.json', data['lots'][preset])
        save(name+'.svg', '\n'.join(draw(world, roads, slope, data['grades'], free[preset])))
    save('terrain.svg', '\n'.join(draw(world, roads, slope, data['grades'])))
    save('report.md', '\n'.join(report(data, roads, findings, areas, slope)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--graphs', action='store_true', help='reuse the existing T-026 render report')
    generate(capture(parser.parse_args().graphs))
