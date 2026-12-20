"""Add near-ground surfaces, road paint and edge shading to the east pack."""
import zlib
from concurrent.futures import ThreadPoolExecutor

import cv2
from PIL import Image
import rasterio.features as rf
from affine import Affine
from geo import STRtree, Polygon, box, data, features, load, np, out, shapely, write
import ortho
from terrain import Layers, mask, texture


def expansion():
    zones = load(data/'eastWalks.json')['zones']
    return shapely.union_all([Polygon(*split(rings)) for group in zones.values() for rings in group])


def split(rings):
    shell, *holes = [np.asarray(r).reshape(-1,2) for r in rings]
    return shell, holes


def tiles(core):
    extent = box(-2176,-2176,2688,1664).union(box(384,-3968,2688,-128))
    assert extent.covers(core.buffer(365)), 'Expansion leaves the terrain survey'
    for i in range(-2,11):
        for j in range(-10,7):
            rect = box(i*256-128,j*256-128,i*256+128,j*256+128)
            if rect.distance(core)<365:
                yield i,j


class EastLayers(Layers):
    def __init__(self):
        self.layers = {}
        for key in ('parks','walks','plazas','median','roads','buildings'):
            items = [g for prefix in ('','wburg/','east/') for g,_ in features(prefix+key)
                     if g.bounds[2]>370 and g.bounds[3]>-2444]
            self.layers[key] = STRtree(items)


def ground(core):
    north = load(data/'wburg-ground.json')
    prior = {tuple(t) for t in load(out/'sectors.json')+north['tiles']}
    new = sorted(set(tiles(core))-prior)
    wanted = set()
    for i,j in new:
        x,z = i*256,j*256
        wanted.update(ortho.mercantile.tiles(*ortho.bounds(box(x-130,z-130,x+130,z+130)),19))
    detail = shapely.union_all([box(i*256-128,j*256-128,i*256+128,j*256+128)
                                for i,j in prior.union(new)])
    assert detail.covers(core.buffer(365)), 'Missing near-ground tile'
    print(len(new),'new ground tiles',new)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(ortho.get,sorted(wanted)))
    layers = EastLayers()
    for i,j in new:
        # texture caches the tiles. Recreate the mask on every rebuild.
        (out/'ground'/f'{i}_{j}.png').unlink(missing_ok=True)
        texture(layers,i,j)
    revised = []
    for i,j in sorted(prior):
        if not (5<=i<=10 and -2<=j<=6):
            continue
        key = f'{i}_{j}'
        a = mask(layers,i*256-128,j*256-128,1024,None)
        a[:,:,3] = 255-a[:,:,3]//2
        old = 'wburg-'+key if key in north['revised'] else key
        with Image.open(out/'ground'/f'{old}.png') as base:
            if np.array_equal(a,np.asarray(base)):
                continue
        revised.append(key)
        Image.fromarray(a).save(out/'ground'/f'east-{key}.png',compress_level=4)
    write(data/'east-ground.json',dict(tiles=new,revised=revised))
    print('revised',revised)


def road_mask():
    # One metre per sample. Only the populated eastern strip is transmitted.
    layers = [('roads',255),('walks',0),('plazas',0)]
    trees = [(STRtree([g for prefix in ('','wburg/','east/') for g,p in features(prefix+key)
                       if g.bounds[2]>1400 and g.bounds[3]>-130 and p.get('sub_code')!='350030']),v)
             for key,v in layers]
    ss = 5
    image = np.zeros((1792,1280),dtype='uint8')
    for j in range(0,len(image),128):
        x,z = 1408,j-128
        rect = box(x,z,x+1280,z+128)
        shapes = [(tree.geometries[i],v) for tree,v in trees for i in tree.query(rect)]
        if not shapes:continue
        pixels = rf.rasterize(shapes,out_shape=(128*ss,1280*ss),dtype='uint8',
                              transform=Affine(1/ss,0,x,0,1/ss,z))
        image[j:j+128] = cv2.resize(pixels,(1280,128),interpolation=cv2.INTER_AREA)
    (out/'east-roadmask.bin').write_bytes(zlib.compress(image.tobytes(),9))


def core_dist(core):
    # Place in the same R8 texture as the two previous surveys.
    x = -648+(np.arange(356)+.5)*10
    z = -2608+(np.arange(440)+.5)*10
    distance = shapely.distance(core,shapely.points(*np.meshgrid(x,z)))
    assert np.isfinite(distance).all()
    pixels = np.clip(np.rint(distance/2),0,255).astype('uint8')
    (out/'east-coredist.bin').write_bytes(zlib.compress(pixels.tobytes(),9))


if __name__ == '__main__':
    core = expansion()
    ground(core)
    road_mask()
    core_dist(core)
