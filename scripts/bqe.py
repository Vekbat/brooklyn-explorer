"""BQE trench in Bedford's along/across frame. All distances in metres."""

from geo import LineString, Polygon, data, features, np, shapely, write

basis = np.array([[43, -101], [101, 43]]) / np.hypot(43, 101)
origin = np.array([1908, -1300])
# Stations, west/east retaining walls, median, bare-earth pavement and rim.
# North of S 5 the two carriageways splay out around the bridge approach.
# The pavement follows the DEM sampled between decks. The rim follows
# the two parallel service streets, interpolated across the excavation.
stations = np.array([
    [156, -13.22, 13.22, 0, 7.12, 13.5],
    [275, -12.5, 16, 1.7, 10.95, 16.5],
    [363, -12.5, 16, 1.7, 11.82, 17.0],
    [510, -11, 17, 3, 9.66, 15.5],
    [630, -9.5, 21.5, 6, 7.36, 13.1],
    [665, -9.5, 22.5, 6.5, 6.78, 12.5],
    [748, -10, 24.5, 7.25, 5.08, 10.45],
    [830, -20, 30, 8, 3.63, 9],
    [898, -20, 36, 9, 3.2, 8.45],
    [974, -23, 41, 9, 3.45, 7.9],
])


def fit(h, west, north):
    shapes = {
        int(p['source_id'][-4:-2]): g for g, p in features('fullwburg/structures')
        if p['source_id'].startswith('192300000') and p['source_id'].endswith('.0')
    }
    decks = {}
    for key in (21, 22, 23, 24, 25, 26, 27, 28, 29, 38):
        g = shapes[key].simplify(.6)
        uv = (np.array(g.exterior.coords[:-1]) - origin) @ basis.T
        assert uv.shape == (4, 2)
        decks[key] = uv.round(3).tolist()

    # Support the sidewalk right to the retaining wall. Keeping the two
    # structures on each side of Rodney on a shared grade also supports
    # the connecting street, absent from the individual bridge outlines.
    zi, xi = slice((-2260 - north)//2, (-1380 - north)//2), slice((1910 - west)//2, (2410 - west)//2)
    z, x = np.mgrid[zi, xi] * 2
    u, v = basis @ np.stack([x + west - origin[0], z + north - origin[1]]).reshape(2, -1)
    u, v = u.reshape(x.shape), v.reshape(z.shape)
    def profile(i):
        return np.interp(u, stations[:, 0], stations[:, i])
    edges = np.maximum.reduce([profile(1) - v, v - profile(2), 181 - u, u - 974])
    def blend(t):
        t = np.clip(t, 0, 1)
        return t*t*(3-2*t)
    weight = blend((19 - edges)/15) * blend((u - 156)/24)
    patch = h[zi, xi]
    crossfall = np.interp(u, [156, 665, 748, 830, 950], [0, -.005, -.012, -.018, -.031])
    grade = profile(5) + crossfall * (v - profile(3))
    patch += weight * (grade - patch)
    # S 5, S 4, S 3 and Borinquen. Fit the full surveyed outlines and
    # both approaches; a single common surface keeps paired decks flush.
    uv_decks = shapely.union_all([Polygon(decks[k]) for k in (25, 26, 27, 28, 29, 38)])
    mask = (u > 710) & (u < 1015) & (abs(v) < 80)
    d = shapely.distance(uv_decks, shapely.points(u[mask], v[mask]))
    patch[mask] += blend((22 - d)/16) * (grade[mask] - patch[mask])

    # Opening faces are the actual skew edges of each structure projected
    # to our walls. Keep Broadway/S 9 and S 3/Borinquen connected at grade.
    def edge(key, end):
        points = sorted(decks[key], key=lambda p: p[0])
        (a, b), (c, d) = points[2:] if end else points[:2]
        m = (c-a)/(d-b)
        return LineString([(a+m*(v-b), v) for v in (-55, 55)])
    def contact(left, right):
        return list(left.intersection(right).coords[0])
    walls = [LineString(stations[:, [0, side]]) for side in (1, 2)]
    cuts = []
    south = LineString([(156, -55), (156, 55)])
    for first, last in ((21, 21), (22, 22), (23, 24), (25, 25), (26, 26), (28, 29)):
        if first == 28:
            # Both halves of S 3 have the same exposed south fascia.
            north_edge = LineString([min(decks[28], key=lambda p:p[1]+p[0]),
                                     min(decks[27], key=lambda p:p[0]-p[1])])
        else:
            north_edge = edge(first, False)
        quad = [contact(w, line) for line in (south, north_edge) for w in walls]
        cuts.append(np.round(quad, 3).tolist())
        south = edge(last, True)
    write(data/'bqeCut.json', dict(decks=decks, cuts=cuts, stations=stations[:, :5].tolist()))
