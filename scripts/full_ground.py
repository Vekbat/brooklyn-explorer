"""Stream new 256 m ground tiles, road paint limits and the connected fog field."""

import zlib

import cv2
import rasterio.features as rf
from affine import Affine
from east_boundary import unring
from full_sources import area, old, tiles
from geo import STRtree, box, data, features, load, np, out, shapely, write
from terrain import Layers, texture


def road_mask():
    # 1 m pixels. Transpose the long dimension into the GPU's 4096-wide row.
    trees = [
        (STRtree([g for g, p in features('fullwburg/' + key) if p.get('sub_code') != '350030']), value)
        for key, value in [('roads', 255), ('walks', 0), ('plazas', 0)]
    ]
    def raster(x, north, width, height):
        image = np.zeros((height, width), dtype='uint8')
        for j in range(0, height, 128):
            z = north + j
            rect = box(x, z, x + width, z + 128)
            shapes = [(tree.geometries[i], v) for tree, v in trees for i in tree.query(rect)]
            if shapes:
                pixels = rf.rasterize(
                    shapes, out_shape=(640, width * 5), dtype='uint8', transform=Affine(0.2, 0, x, 0, 0.2, z)
                )
                image[j : j + 128] = cv2.resize(pixels, (width, 128), interpolation=cv2.INTER_AREA)
        return image

    # Pack the north context strip in the unused bottom of the fourth page.
    page = np.zeros((2048, 4096), dtype='uint8')
    page[:1792] = raster(2688, -4224, 1792, 4096).T
    page[1792:, :1536] = raster(1152, -4224, 1536, 256)
    (out / 'full-roadmask.bin').write_bytes(zlib.compress(page.tobytes(), 9))


def core_dist():
    core = unring(load(data / 'fullWalks.json')['boundary'])
    x = -3328 + (np.arange(800) + 0.5) * 10
    z = -4608 + (np.arange(640) + 0.5) * 10
    distance = shapely.distance(core, shapely.points(*np.meshgrid(x, z)))
    assert np.isfinite(distance).all()
    pixels = np.clip(np.rint(distance / 2), 0, 255).astype('uint8')
    (out / 'full-coredist.bin').write_bytes(zlib.compress(pixels.tobytes(), 9))


class FullLayers(Layers):
    def __init__(self):
        self.layers = {
            key: STRtree([g for g, _ in features('fullwburg/' + key)])
            for key in ('parks', 'walks', 'plazas', 'median', 'roads', 'buildings')
        }


def ground():
    detail = shapely.union_all(
        [box(i * 256 - 128, j * 256 - 128, i * 256 + 128, j * 256 + 128) for i, j in old.union(tiles)]
    )
    assert detail.covers(area.buffer(365))
    assert all(5 <= i <= 17 and -16 <= j <= -2 for i, j in tiles)
    layers = FullLayers()
    for i, j in tiles:
        (out / 'ground' / f'{i}_{j}.png').unlink(missing_ok=True)
        texture(layers, i, j)
    write(data / 'full-ground.json', dict(tiles=tiles))


if __name__ == '__main__':
    ground()
    road_mask()
    core_dist()
    from parkSurfaces import apply_surfaces

    apply_surfaces()
