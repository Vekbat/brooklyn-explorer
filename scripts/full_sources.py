"""Fetch orthophotography for new tiles and rasterize LiDAR for roof profiles."""

from concurrent.futures import ThreadPoolExecutor

import lidar
import ortho
from full_boundary import expansion
from geo import bounds, box, cache, data, load, np, out
from wburg_city_sources import scratch

area = expansion()
old = {
    tuple(t)
    for t in load(out / 'sectors.json')
    + load(data / 'wburg-ground.json')['tiles']
    + load(data / 'east-ground.json')['tiles']
}
tiles = [
    (i, j)
    for i in range(3, 18)
    for j in range(-17, 0)
    if (i, j) not in old
    and box(i * 256 - 128, j * 256 - 128, i * 256 + 128, j * 256 + 128).distance(area) < 365
]
wanted = set()
for i, j in tiles:
    x, z = i * 256, j * 256
    wanted.update(ortho.mercantile.tiles(*bounds(box(x - 130, z - 130, x + 130, z + 130)), 19))


def photo():
    with ThreadPoolExecutor(4) as pool:
        for i, _ in enumerate(pool.map(ortho.get, sorted(wanted))):
            if i % 300 == 0:
                print('Ortho', i, len(wanted), flush=True)


def roof():
    lidar.folder = cache / 'fullwburg/cloud'
    lidar.folder.mkdir(exist_ok=True)
    previous = [cache / 'lidar', scratch / 'cloud', cache / 'east/cloud']

    def source(t):
        for directory in previous:
            f = directory / t.record[0]
            if f.exists():
                return f
        return lidar.cloud(t)

    a = np.full((8192, 7168), -10, dtype='f')
    with ThreadPoolExecutor(2) as pool:
        for f in pool.map(source, lidar.tiles(area.buffer(300))):
            lidar.rasterize(f, a, 960, -4480)
    np.save(cache / 'fullwburg/returns.npy', a)


if __name__ == '__main__':
    with ThreadPoolExecutor(2) as pool:
        results = [pool.submit(fn) for fn in (photo, roof)]
        for t in results:
            t.result()
