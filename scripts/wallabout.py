"""Read-only fit checks against the Williamsburg survey and compiled base city."""
import json
import zlib

import numpy as np
import shapely
from shapely.geometry import LineString, Point

from geo import data, features, ft, load, out, root
from wburg_terrain import WilliamsburgTerrain


def check():
    # In wburg_city_sources the north raster starts at x=128 and z=-4096.
    returns = np.load(root/'tmp/wburg-survey/returns.npy', mmap_mode='r')

    def surface(x, z):
        i, j = int((x-128)*2), int((z+4096)*2)
        window = returns[j-5:j+5, i-5:i+5]
        samples = window[window > 0]
        assert samples.size >= 60, (x, z, samples.size)
        return float(np.median(samples))

    city = json.loads(zlib.decompress((out/'buildings.bin').read_bytes()))
    rows = [r for r in city if r[0] == 3335143]
    footprint, = [r for r in rows if r[9]]
    geom, record = next((g, p) for g, p in features('wburg/buildings') if p['bin'] == '3335143')
    assert record['name'] == '77'
    assert any(p['bin'] == '3335143' and p['house_number'] == '141'
               and p['full_street_name'] == 'FLUSHING AVE' and geom.covers(g)
               for g, p in features('wburg/addresses'))
    top = max(r[3] for r in rows)
    recorded = float(record['height_roof'])*ft
    assert abs(top-footprint[2]-recorded) < .05
    peak = surface(1002, -841)
    assert abs(peak-top) < .5
    print(f'77 · city roof height {recorded:.2f} m, model apex {top:.2f}, return {peak:.2f} m NAVD88')

    fence = LineString(np.array(load(data/'yardFence.json')).reshape(-1, 2))
    assert fence.is_simple and 1685 < fence.length < 1686
    assert LineString(fence.coords[2:4]).hausdorff_distance(
        LineString([(970.86, -791.05), (1025.92, -787.95)])) < .01
    assert geom.boundary.distance(Point(fence.coords[2])) < .01
    # Include the entrance gates, forecourt and returns to the waterfront.
    walks = shapely.union_all([g for g, _ in features('wburg/walks') if g.distance(fence) < 10])
    # The final waterfront return runs to the bulkhead, away from the sidewalk.
    frontage = LineString(fence.coords[:-1])
    assert 1627 < frontage.length < 1628
    offsets = [frontage.interpolate(i).distance(walks) for i in range(int(frontage.length))]
    print(f'Fence {fence.length:.2f} m, center to mapped sidewalk median {np.median(offsets):.2f} m, '
          f'90th percentile {np.percentile(offsets,90):.2f} m')
    assert np.percentile(offsets, 90) < 2.5
    # Buildings projecting into the fence locally also block the player.
    joints = {p['bin']: round(g.intersection(fence).length, 2)
              for g, p in features('wburg/buildings') if g.intersects(fence)}
    print('Footprint overlap lengths (m)', joints)
    assert set(joints) == {'3335143', '3335125', '3348100'}

    src = (root/'src/wallaboutBqe.ts').read_text()
    profile = json.loads(src.split('const profile=')[1].split('const half=')[0])
    terrain = WilliamsburgTerrain()
    errors = [abs(y-surface(x, z)) for x, z, y in profile]
    print(f'BQE center controls {len(profile)}, maximum fit difference {max(errors):.3f} m')
    assert max(errors) < .1
    for index in (2, 19, 25, 29):
        x, z, y = profile[index]
        ground = terrain(x, z)
        print(f'({x}, {z}) · deck {y:.2f}, ground {ground:.2f}, difference {y-ground:.2f} m')
        assert y-ground > 5.5


if __name__ == '__main__':
    check()
