"""Build Williamsburg ground textures, one-metre road coverage and distance fog."""
import argparse
import zlib
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
import rasterio.features as rf
import shapely
from affine import Affine
from PIL import Image

from geo import STRtree, box, cache, data, features, load, out, write
import ortho
from terrain import Layers, mask, texture
from wburg_terrain import WEST, NORTH, EAST, SOUTH, district


def tiles():
    # Same 300 m context + 65 m detail margin used on the original map.
    core = district()
    assert box(WEST, NORTH, EAST, SOUTH).covers(core.buffer(365))
    for i in range((WEST+128)//256, (EAST+128)//256):
        for j in range((NORTH+128)//256, (SOUTH+128)//256):
            rect = box(i*256-128, j*256-128, i*256+128, j*256+128)
            if rect.distance(core) < 365:
                yield i, j


class WilliamsburgLayers(Layers):
    def __init__(self, include_old=False):
        self.layers = {}
        for key in ('parks', 'walks', 'plazas', 'median', 'roads', 'buildings'):
            items = [g for g, _ in features('wburg/'+key)]
            # Asphalt in the freight lot, independent of the public road and
            # pedestrian masks. No traffic lanes are created inside the fence.
            if key=='roads':
                items.append(shapely.Polygon(load(data/'kentLot.json')))
            if include_old:
                # Both NYC queries omit polygons that straddle their bounds.
                # Rasterise the union in the overlap to retain whole sidewalks.
                items.extend(g for g, _ in features(key) if g.bounds[2] >= 620 and g.bounds[1] <= -115)
            self.layers[key] = STRtree(items)


def photos():
    # Prefetch only the sheets in the new context. ortho.read() also caches
    # a missing border tile if reprojection requires an extra pixel.
    old = {tuple(t) for t in load(out/'sectors.json')}
    (cache/'ortho').mkdir(exist_ok=True)
    wanted = set()
    for i, j in tiles():
        if (i, j) not in old:
            x, z = i*256, j*256
            rect = box(x-130, z-130, x+130, z+130)
            wanted.update(ortho.mercantile.tiles(*ortho.bounds(rect), 19))
    with ThreadPoolExecutor(4) as pool:
        for i, _ in enumerate(pool.map(ortho.get, sorted(wanted))):
            if i % 200 == 0:
                print(i, 'of', len(wanted), 'source tiles')


def ground():
    old = {tuple(t) for t in load(out/'sectors.json')}
    layers = WilliamsburgLayers()
    freight = shapely.Polygon(load(data/'kentLot.json'))
    new = []
    for i, j in tiles():
        if (i, j) in old:
            continue
        # texture() caches existing masks. Regenerate the freight surface
        # even when the source photos are already available locally.
        x,z=i*256-128,j*256-128
        if freight.intersects(box(x,z,x+256,z+256)):
            a=mask(layers,x,z,1024,None)
            a[:,:,3]=255-(a[:,:,3]//2)
            Image.fromarray(a).save(out/'ground'/f'{i}_{j}.png',compress_level=4)
        texture(layers, i, j)
        new.append((i, j))
        if len(new) % 10 == 0:
            print(len(new), 'pairs')
    merged = WilliamsburgLayers(include_old=True)
    revised = []
    for i, j in tiles():
        if (i, j) not in old:
            continue
        key = f'{i}_{j}'
        a = mask(merged, i*256-128, j*256-128, 1024, None)
        a[:, :, 3] = 255-(a[:, :, 3]//2)
        with Image.open(out/'ground'/f'{key}.png') as base:
            if np.array_equal(a, np.asarray(base)):
                continue
        revised.append(key)
        Image.fromarray(a).save(out/'ground'/f'wburg-{key}.png', compress_level=4)
    write(data/'wburg-ground.json', dict(tiles=new, revised=revised))
    print('Shared masks with added coverage:', revised)
    print(len(new), 'new ground tile pairs')


def road_mask():
    # A third 4096 by 2048 page. Transpose north/south into the longer
    # dimension, keeping one sample per metre and filtering within the page.
    roads = [g for g, p in features('wburg/roads') if p['sub_code'] != '350030']
    walks = [g for key in ('walks', 'plazas') for g, _ in features('wburg/'+key)]
    trees = [STRtree(roads), STRtree(walks)]
    size, ss = 2048, 5
    image = np.zeros((4096, size), dtype='uint8')
    for j in range(0, 3840, 128):
        x, z = 640, -3968+j
        rect = box(x, z, x+size, z+128)
        active = [(tree.geometries[i], value) for tree, value in zip(trees, [255, 0]) for i in tree.query(rect)]
        if not active:
            continue
        pixels = rf.rasterize(active, out_shape=(128*ss, size*ss), dtype='uint8',
                              transform=Affine(1/ss, 0, x, 0, 1/ss, z))
        image[j:j+128] = cv2.resize(pixels, (size, 128), interpolation=cv2.INTER_AREA)
    # Where a roadbed crosses this query's southern edge, preserve the
    # existing street survey through the overlap.
    old = np.frombuffer(zlib.decompress((out/'roadmask.bin').read_bytes()), 'u1').reshape(4096, 4096)
    previous = old[:2176, 2944:]
    overlap = image[1664:3840, :1152]
    np.maximum(overlap, previous, out=overlap)
    (out/'wburg-roadmask.bin').write_bytes(zlib.compress(image.T.tobytes(), 9))


def core_dist():
    # The base raster starts at (-3328,-3328). This addition begins at
    # (+352,-3968), aligned exactly to the same ten-metre pixel centres.
    x = 352+(np.arange(256)+.5)*10
    z = -3968+(np.arange(416)+.5)*10
    distance = shapely.distance(district(), shapely.points(*np.meshgrid(x, z)))
    assert np.isfinite(distance).all()
    pixels = np.clip(np.rint(distance/2), 0, 255).astype('uint8')
    (out/'wburg-coredist.bin').write_bytes(zlib.compress(pixels.tobytes(), 9))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage', nargs='?', default='all', choices=['all', 'photos', 'ground', 'masks'])
    stage = parser.parse_args().stage
    if stage in ('all', 'photos'):
        photos()
    if stage in ('all', 'ground'):
        ground()
    if stage in ('all', 'masks'):
        road_mask()
        core_dist()
