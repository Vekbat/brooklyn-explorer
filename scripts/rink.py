"""Read-only check of the proposed seasonal footprint in local survey metres.

Run from the project root after building the city caches. Outputs are
measurements for model review. The current installation was not surveyed.
"""
from geo import cache, features, ll, load, out
from terrain import Terrain
import numpy as np
from shapely.affinity import affine_transform
from shapely.geometry import LineString, Point, Polygon, box
from shapely import union_all

origin = np.array([-960.25, -1454.4])
along = np.array([.6917, .7222])
along /= np.linalg.norm(along)
across = np.array([-along[1], along[0]])


def at(u, d):
    return origin + u * along + d * across


def project(g):
    return affine_transform(g, [*along, *across, -along @ origin, -across @ origin])


ice = box(23.92, -19.08, 56.84, 7.75)
areas = {
    "ice": ice,
    "service": box(18.36, -1.61, 23.92, 10.87),
    "skate changing": box(56.84, -20.54, 66.84, 4.46),
    "southwest stairs": box(57.71, 4.46, 63.2, 7.54),
    "northeast stairs": box(57.71, -23.62, 63.2, -20.54),
    "rental": box(66.84, -16.33, 91.84, -9.39),
    "ticket booth": box(67.13, -30.84, 70.13, -27.84),
}
footprint = union_all(list(areas.values()))
envelope = Polygon([at(u, d) for u, d in footprint.envelope.buffer(15).exterior.coords])


def layers(name):
    return union_all([project(g) for g, _ in features(name) if g.intersects(envelope)])


def check():
    terrain = Terrain()
    walks, buildings = layers("walks"), layers("buildings")
    print("x, z in model metres", at(*ice.centroid.coords[0]).round(3))
    print("lon, lat", np.round(ll(*at(*ice.centroid.coords[0])), 7))
    print("Component / area in m² / percent on sidewalk-plaza polygons / ground range m")
    for name, g in areas.items():
        u, d, v, e = g.bounds
        y = [terrain(*at(a, b)) for a in np.linspace(u, v, 40) for b in np.linspace(d, e, 40)]
        print(f"{name:>16} {g.area:7.2f} {100 * g.intersection(walks).area / g.area:6.2f}%",
              f" {min(y):.3f}–{max(y):.3f}")
        if name == "ice":
            assert g.intersection(walks).area / g.area > .99
            assert max(y) < 3.54
    print("Mapped building overlap in m²", round(footprint.intersection(buildings).area, 3))
    print("Tower fence to ice in m", round(ice.bounds[0] - 10.34, 2))
    assert footprint.intersection(buildings).area < .01
    for i, route in enumerate(load(out / "paths.json")):
        dist = footprint.distance(project(LineString([p[:2] for p in route])))
        print(f"Guided walk {i+1} distance in plan {dist:.1f} m")
        assert dist > 1
    street = load(cache / "street-model.json")
    for key, values in (("trees", load(cache / "tree-model.json")),
                        ("parked cars", [a for t in street.values() for a in t["v"]]),
                        ("pedestrians", [p for t in street.values() for p in t["p"]])):
        hits = sum(1 for p in values if envelope.contains(Point(*p[:2]))
                   and footprint.buffer(.7).contains(project(Point(*p[:2]))))
        print(f"Overlapping cached {key} within 0.7 m", hits)
        assert not hits


if __name__ == "__main__":
    check()
