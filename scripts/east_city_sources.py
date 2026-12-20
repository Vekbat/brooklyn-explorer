"""Build the roof return surface for the new land and its immediate context."""
from concurrent.futures import ThreadPoolExecutor

import numpy as np

from geo import box, cache, load, write
from wburg_city_sources import scratch as north_scratch

# Recenter the 0.5 m city.to_segments frame on x = [−384, 2560), z = [−2432, 1664).
shift_x, shift_z = -1920, 128
target = cache / 'east'
surface = target / 'returns.npy'


def returns():
    import lidar
    lidar.folder = target / 'cloud'
    lidar.folder.mkdir(parents=True, exist_ok=True)
    tiles = lidar.tiles(box(-192, -2350, 2540, 1610))
    names = [t.record[0] for t in tiles]
    index = target / 'returns.json'
    if index.exists() and names == load(index) and surface.exists():
        return

    def source(t):
        for directory in (cache / 'lidar', north_scratch / 'cloud'):
            file = directory / t.record[0]
            if file.exists():
                return file
        return lidar.cloud(t)

    image = np.full((8192, 5888), -10, dtype='f')
    with ThreadPoolExecutor(2) as pool:
        for file in pool.map(source, tiles):
            lidar.rasterize(file, image, -2304-shift_x, -2304-shift_z)
    np.save(surface, image)
    write(index, names)


if __name__ == '__main__':
    returns()
