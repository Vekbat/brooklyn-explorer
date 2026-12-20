"""Add the mainland remainder of the two Williamsburg neighborhoods."""

from east_boundary import rings, unring
from geo import Polygon, cache, data, load, polygons, project, shapely, write


def expansion():
    return shapely.union_all(
        [unring(p) for parts in load(data / 'fullWalks.json')['zones'].values() for p in parts]
    )


def build():
    base = unring(load(data / 'eastWalks.json')['boundary'])
    city = shapely.union_all(
        [project(f['geometry']).buffer(0) for f in load(cache / 'bk-nta.json')['features']]
    )
    survey = load(cache / 'all-neighborhoods.json')['features']
    joined, zones, targets = base, {}, {}
    for name in ('South Williamsburg', 'Williamsburg'):
        feature = next(
            f
            for f in survey
            if f['properties']['name'] == name
            and f['properties']['borough'] == 'brooklyn'
            and f['properties']['kind'] == 'neighborhood'
        )
        target = project(feature['geometry']).buffer(0).intersection(city)
        targets[name] = target
    # Exclude the isolated 152 m² fragment in the river. Join both
    # districts first as a small South parcel connects via the north.
    parts = sorted(polygons(shapely.union_all([base, *targets.values()])), key=lambda p: -p.area)
    assert sum(p.area for p in parts[1:]) < 160
    assert sum(Polygon(h).area for h in parts[0].interiors) < 1
    mainland = Polygon(parts[0].exterior)
    for name, target in targets.items():
        zones[name] = [
            rings(p)
            for p in polygons(target.difference(joined))
            if p.area > 1 and mainland.contains(p.representative_point())
        ]
        joined = joined.union(target)
    boundary = shapely.set_precision(mainland, 0.001).simplify(0.01)
    assert boundary.is_valid and boundary.buffer(0.02).covers(base)
    assert 13584000 < boundary.area < 13586000
    print(
        'Mainland m²',
        round(boundary.area),
        {k: round(sum(unring(p).area for p in v)) for k, v in zones.items()},
    )
    write(data / 'fullWalks.json', dict(boundary=rings(boundary), zones=zones))


if __name__ == '__main__':
    build()
