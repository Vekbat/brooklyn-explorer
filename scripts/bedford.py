"""Check the rendered controls against the original city and MTA extracts.
Run node tests/bedford.mjs --survey first. This does not change any world pack.
"""
import numpy as np
import shapely
from geo import Point, Polygon, box, bounds, cache, load, project, root, shape, xz

survey = load(root/'tmp/bedford/controls.json')
mta = [s for s in load(cache/'subway.json') if s['gtfs_stop_id'] == 'L08']
assert len(mta) == len(survey['bedfordEntrances']) == 9
points = [Point(xz(*s['entrance_georeference']['coordinates'])) for s in mta]
window = box(*bounds(box(1686, -3050, 2285, -2030)))


def local(name):
    cells = []
    for row in load(cache/'wburg'/(name+'.json'))['features']:
        raw = row['geometry']
        if not raw or not window.intersects(box(*shape(raw).bounds)):
            continue
        g = project(raw)
        cells.append(g if g.is_valid else shapely.make_valid(g))
    return shapely.union_all(cells)


roads, buildings, walks = [local(key) for key in ('roads', 'buildings', 'walks')]
stair = {b[0]: Polygon(np.reshape(b[7][0], (-1, 2))) for b in survey['extra']}
matched = set()
measurements = []
for i, (x, z, angle, name, line) in enumerate(survey['bedfordEntrances']):
    center = Point(x, z)
    match = min(range(len(mta)), key=lambda j: points[j].distance(center))
    assert match not in matched and name == mta[match]['stop_name'] and line == mta[match]['daytime_routes']
    assert mta[match]['entrance_type'] == ('Elevator' if i == 4 else 'Stair')
    matched.add(match)
    error = points[match].distance(center)
    assert error < 3.1, (i, error)
    base = stair[-72800-i]
    assert not base.intersects(roads) and not base.intersects(buildings), i
    assert not roads.contains(Point(survey['approaches'][i])), i
    # City walk polygons have cutouts around existing railings. Check the
    # narrowest adjacent passage between the building and road at each end.
    axis = np.array([np.cos(angle), -np.sin(angle)])
    right = np.array([-axis[1], axis[0]])
    span = []
    for d in (-2, -1, 0, 1, 2):
        u = np.array([x, z]) + axis*d
        free = [max(0, min(p.distance(roads), p.distance(buildings), p.distance(base)))
                for p in (Point(u+right*t) for t in np.arange(-4, 4.01, .05))]
        span.append(max(free)*2)
    assert min(span) >= .9, (i, span)
    measurements.append((error, base.distance(roads), base.distance(buildings), min(span)))
for x, z in ((2150.3, -2958.6), (1742.5, -2094.4), (2143.6, -2981.2)):
    point = Point(x, z)
    assert walks.contains(point) and not roads.contains(point) and not buildings.contains(point)
print('MTA shift, curb clearance, wall clearance, sampled open diameter (m)')
print(np.round(measurements, 2))
