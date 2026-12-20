"""Continue the clipped shore east of the first survey, into Wallabout Bay."""
import json
import zlib
import numpy as np
import shapely
from geo import Polygon, box, features, out
from quays import cells, height_at, triangulate
from east_terrain import EastTerrain


def build():
    # The original quay pack ends around x=650, exactly two cells into
    # ground column 3. Skip every previously triangulated cell.
    west = json.loads(zlib.decompress((out/'quays.bin').read_bytes()))
    area = box(650,-2050,1328,-950)
    collar = area.buffer(45)
    land = [g.intersection(collar) for g,_ in features('land') if g.intersects(collar)]
    for layer in ('pier','wburg/pier'):
        land.extend(g.intersection(collar) for g,_ in features(layer)
                    if g.area>150 and g.intersects(collar))
    bank = shapely.union_all(land,grid_size=.01)
    bank = shapely.set_precision(bank.simplify(.102),.01)
    edge = bank.boundary.intersection(area)
    marked = cells(edge,Polygon())
    for (x,z),active in list(marked.items()):
        key = f'{x}_{z}'
        if key in west:
            active.difference_update(west[key][0])
        if not active:
            del marked[x,z]
    # height_at expects the original southwest projection. Replace the
    # overlapping part by the final Williamsburg DEM in that same frame.
    h = EastTerrain()
    north = h.a
    h.a = h.base.astype(np.float64)*.02
    h.a[64:1089,1344:] = north[-1025:,:705]*.02
    tiles,count = triangulate(bank,height_at(h),marked)
    print('Length',edge.length,dict(count))
    assert abs(count['wall metres']-edge.length)<edge.length*.02
    assert count['wall metres']>1000
    # Export complete tiles for the two shared cells of tile column 3.
    # This lets both the terrain mesh and the exact floor lookup consume
    # one dictionary without a second copy of the clipped polygons at runtime.
    for key in tiles.keys() & west.keys():
        slots,points,*indices = tiles[key]
        old_slots,old_points,*old_indices = west[key]
        assert not set(slots).intersection(old_slots)
        offset = len(old_points)//3
        tiles[key] = [old_slots+slots,old_points+points,
                      *(a+[i+offset for i in b] for a,b in zip(old_indices,indices))]
        # Remove the two mirrored skirts where the old and new caps meet.
        # They are now internal edges and must not create duplicate strips.
        _,xyz,_,_,seams = tiles[key]
        shared = {}
        for i,j in zip(seams[::2],seams[1::2]):
            a,b = tuple(xyz[3*i:3*i+3]),tuple(xyz[3*j:3*j+3])
            if (b,a) in shared:
                del shared[b,a]
            else:
                shared[a,b] = i,j
        seams[:] = [idx for pair in shared.values() for idx in pair]
    raw = json.dumps(tiles,separators=(',',':'),allow_nan=False).encode()
    (out/'yard-quays.bin').write_bytes(zlib.compress(raw,9))


if __name__ == '__main__':
    build()
