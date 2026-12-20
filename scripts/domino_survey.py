"""Audit Domino site controls against the Williamsburg survey, entirely offline."""
import argparse
from pathlib import Path

import numpy as np
from shapely.ops import transform

from geo import cache, ll, load, project, root
from wburg_terrain import WilliamsburgTerrain


BINS = {3335796, 3425049, 3425050, 3425051, 3424711, 3426897, 3426634}
C, S = np.cos(.334), np.sin(.334)
CLOUD = '20170504_992197.copc.laz'


def local(x, z, *unused):
    dx, dz = np.asarray(x)-1324.8, np.asarray(z)+2602.75
    return C*dx+S*dz, C*dz-S*dx


def footprints():
    found = set()
    print('BIN       area m²   local bounds (u_min, v_min, u_max, v_max)')
    for feature in load(cache/'wburg/buildings.json')['features']:
        number = int(feature['properties'].get('bin') or 0)
        if number in BINS:
            outline = transform(local, project(feature['geometry']))
            found.add(number)
            print(number, '%9.1f' % outline.area, np.round(outline.bounds, 2))
    if found != BINS:
        raise ValueError(f'Missing Domino footprints {BINS-found}')
    height = WilliamsburgTerrain()
    for x, z in [(1254.89, -2627.01), (1304.06, -2768.72)]:
        print('Stop (x, z)', (x, z), 'lon/lat', np.round(ll(x, z), 7),
              'ground m', round(height(x, z), 3))


def mill(cloud):
    import lidar

    heights = np.full((260, 240), -10, dtype=np.float32)
    lidar.rasterize(cloud, heights, 1260, -2670)
    u, v = local(*np.meshgrid(np.arange(240)*.5+1260.25, np.arange(260)*.5-2669.75))
    high = (abs(v) < 41) & (heights > 79)
    if not high.any():
        raise ValueError('No upper chimney returns. Check the tile and the datum.')
    print('Chimney >79 m, u and v ranges',
          np.round([u[high].min(), u[high].max(), v[high].min(), v[high].max()], 2))
    print('Highest return m NAVD88', round(float(heights[high].max()), 1))
    print('Selected 2 m slices, 60th/90th/95th/99th percentiles and maximum')
    for x in [-20, -12, -4, 0, 2, 6, 10, 14, 18]:
        band = (abs(v) < 41) & (u >= x) & (u < x+2)
        print(f'{x:3d}', np.round(np.percentile(heights[band], [60, 90, 95, 99, 100]), 1))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--lidar', type=Path, help='Explicit path to '+CLOUD)
    args = parser.parse_args()
    footprints()
    candidates = (cache/'lidar', root/'tmp/wburg-survey/cloud', root/'tmp/domino')
    source = args.lidar or next((d/CLOUD for d in candidates if (d/CLOUD).exists()), None)
    if source:
        mill(source)
    else:
        print('Roof check skipped. Supply --lidar with the local path to', CLOUD)
