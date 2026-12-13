"""Generate a low-frequency skyline depth field from the same context shells.
The shader in src/buildings.ts looks up neighboring tower heights for light
and dark panes at long distances. Occupancy is based on planimetric coverage.
"""
import zlib
from affine import Affine
import rasterio.features as rf
from geo import *

def create():
    shells=json.loads(zlib.decompress((out/'skyline.bin').read_bytes()))
    records=[]
    for base,h,ring,bid,*_ in shells:
        pts=np.asarray(ring).reshape(-1,2)
        shape=Polygon(pts)
        if shape.area<2:continue
        records.append((shape,max(1,min(255,round((base+h)/2)))))
    # Scan low to high to store the tallest horizontal obstruction. Values
    # are in two metre steps. The pixel centers are 1.5 m inside the grid.
    order=sorted(records,key=lambda v:v[1])
    grid=rf.rasterize(order,out_shape=(2048,2048),transform=Affine(3,0,-3900,0,3,-3900),dtype='uint8')
    count=int(np.count_nonzero(grid))
    assert count>125000
    payload=zlib.compress(grid.tobytes(),9)
    (out/'neighbors.bin').write_bytes(payload)
    print('Skyline height cells',count,'source polygons',len(records),'bytes',len(payload))

if __name__=='__main__':create()
