"""Recheck the Archway against the cached city layers and 2017 return grid.
Run .venv/bin/python scripts/archway.py after building the source cache.
Only the compact audit is written. No street or LiDAR data is changed.
"""
from geo import root, cache, load, features, np, shapely, box, Point, LineString, ll, json
from terrain import Terrain
from shapely.affinity import rotate

origin = np.array([-542.55, -1565.26])
direction = np.array([.3876, .9218])
direction /= np.linalg.norm(direction)
cross = np.array([-direction[1], direction[0]])
station = 238.53
center = origin + station * direction


def sample():
    terrain = Terrain()
    cloud = np.load(cache / 'surface.npy', mmap_mode='r')
    b = box(-503, -1407, -365, -1280)
    layers = {name: shapely.union_all([g.intersection(b) for g, _ in features(name) if b.intersects(g)])
              for name in ['plazas', 'walks', 'roads']}
    water = []
    for line, prop in features('streets'):
        if prop.get('full_street_name') != 'WATER ST' or not line.intersects(b):
            continue
        for pt in shapely.get_coordinates(line):
            local = np.array(pt[:2]) - center
            u, d = local @ direction, local @ cross
            if abs(d) < 33 and abs(u) < 3:
                water.append([*pt[:2], u, d])
    axis = np.unique(np.asarray(water).round(3), axis=0)
    axis = axis[axis[:, 3].argsort()]
    assert len(axis) >= 6 and abs(axis[:, 2]).max() < .8

    def get_point(p, layer):
        pt = Point(*p)
        assert layers[layer].contains(pt)
        return dict(xz=p, layer=layer, margin=round(layers[layer].boundary.distance(pt), 2),
                    lon_lat=np.round(ll(*p), 7).tolist(), ground=round(terrain(*p), 3))
    cameras = {
        'The Archway': get_point([-414.07, -1360.53], 'walks'),
        'Pearl Street Plaza': get_point([-400.46, -1337.4], 'plazas')
    }

    link = LineString([(-414.07,-1360.53),(-411.56,-1353.94),(-410.17,-1352.67),
                       (-399.11,-1351.98),(-398.74,-1348.51),(-398.91,-1340.66),(-400.46,-1337.4)])
    assert shapely.union_all([layers['plazas'], layers['walks']]).covers(link)

    # Restrict returns to the two outer faces, just outside the road decks.
    # The grid is a max of first returns per half-metre cell. These do not
    # measure the soffit or spring of the vault beneath the bridge.
    I, J = np.meshgrid(np.arange(3580, 3830), np.arange(1770, 2090))
    X = I * .5 + .25 - 2304 - center[0]
    Z = J * .5 + .25 - 2304 - center[1]
    U, D = X * direction[0] + Z * direction[1], X * cross[0] + Z * cross[1]
    H = cloud[J, I]
    samples = []
    for u0, u1 in [(-23, -20), (-17, -9), (-6, 6), (9, 17), (20, 28)]:
        for q in [-1, 1]:
            mask = (U >= u0) & (U < u1) & (D*q >= 20.4) & (D*q < 23.94) & (H > 0)
            hh = H[mask]
            assert len(hh)
            samples.append(dict(u=[u0, u1], portal='Pearl' if q == -1 else 'Adams', cells=len(hh),
                                p10_p50_p90=np.round(np.percentile(hh, [10, 50, 90]), 2).tolist()))

    # Test the temporary canopy outlines, including their overhangs.
    tents = [(-395.75-(z+1347.5)*.055, z, 93.16)
             for z in [-1347.5, -1344.1, -1340.7, -1337.3, -1333.9, -1330.5, -1327.1]]
    tents += [(-407.49+(z+1347.37)*.402, z, 68.08)
              for z in [-1347.37, -1343.95, -1340.53, -1337.11, -1333.69]]
    canopies = [rotate(box(x-1.515, z-1.446, x+1.515, z+1.446), rot) for x, z, rot in tents]
    assert all(layers['plazas'].contains(t) for t in canopies)
    gap = min(t.distance(g) for j, t in enumerate(canopies) for g in canopies[:j])
    assert gap > .35
    shell = next(b for b in load(cache / 'model.json') if b[0] == 3000026 and b[9])
    assert shell[4] == 6 and shell[7][0] == [-394.66, -1376.83, -395.62, -1354.98,
                                             -410.22, -1355.62, -419.59, -1377.92]
    return {
        'units': 'metres east and south, NAVD88 elevation. Lon/lat in WGS84.',
        'center': center.round(4).tolist(), 'center_ground': terrain(*center),
        'center_lon_lat': np.round(ll(*center), 7).tolist(),
        'city_water_street_x_z_u_d': axis.tolist(), 'max_axis_offset': float(abs(axis[:, 2]).max()),
        'side_face_returns': samples, 'camera_checks': cameras,
        'mapped_walk': {'length': round(link.length, 3), 'points': list(link.coords)},
        'canopies_in_plaza': len(canopies), 'minimum_canopy_separation': round(gap, 3),
        'factory': {'bin': shell[0], 'height_interval': shell[2:4], 'floors': shell[4],
                    'corners': shell[7][0]}
    }


if __name__ == '__main__':
    result = sample()
    output = root / 'evidence' / 'archway-survey.json'
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps(result, indent=2, allow_nan=False) + '\n')
    print(output)
