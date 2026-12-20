"""Two-metre NAVD88 bare earth for Clinton Hill, stitched to both older grids."""
import zlib
import numpy as np
import rasterio
from rasterio import windows
from rasterio.enums import Resampling
from scipy import ndimage as ndi

from geo import cache, features, box, ft, out, x0, y0
from wburg_terrain import WilliamsburgTerrain

WEST, NORTH, EAST, SOUTH = 1664, -128, 2688, 1664
WIDTH, DEPTH = (EAST-WEST)//2+1, (SOUTH-NORTH)//2+1
PACK = out/'east-terrain.bin'


# Local repair in the north grid. The DEM follows the BQE trench here,
# seven metres below Bedford Avenue. Anchor both ends to the street grade.
BX, BZ, N = 1870, -1424, 65


def bedford(old):
    import fetch
    import shapely
    (cache/'east').mkdir(exist_ok=True)
    fetch.get('structures',box(1640,-1700,2280,-1000),'east/')
    deck = next(g for g,p in features('east/structures') if p['source_id']=='19230000020.0')
    x,z = np.meshgrid(BX+2*np.arange(N), BZ+2*np.arange(N))
    original = old.a[(z+3968)//2,(x-384)//2]*.02
    d = shapely.distance(deck,shapely.points(x,z))
    t = np.clip((d-7)/21,0,1)
    grade = 10.53-.03*(.648*(x-1933.45)+.762*(z+1359.13))
    fitted = grade+(original-grade)*t*t*(3-2*t)
    assert np.allclose(fitted[[0,-1]],original[[0,-1]])
    assert np.allclose(fitted[:,[0,-1]],original[:,[0,-1]])
    return np.rint(fitted*50).astype('<i2')


def build():
    # The new sheet is entirely inland and contained in the original NOAA DEM.
    with rasterio.open(cache/'nyc-dem.tif') as ds:
        assert ds.crs.to_epsg() == 6539
        win = windows.from_bounds(x0+(WEST-1)/ft, y0-(SOUTH+1)/ft,
                                  x0+(EAST+1)/ft, y0-(NORTH-1)/ft, ds.transform)
        h = ds.read(1, window=win, out_shape=(DEPTH, WIDTH), masked=True,
                    resampling=Resampling.average).filled(np.nan)*ft
    assert np.isfinite(h).all() and h.min() > -20 and h.max() < 120
    h = ndi.gaussian_filter(ndi.median_filter(np.clip(h, .55, 70), 3), .81)
    # Bound the axis gradient to 45% as in Williamsburg. Keep excavations
    # from pulling the walking surface down beside construction sites.
    lo = hi = h
    for axis in (0, 1):
        ramp = np.arange(h.shape[axis]).reshape((-1, 1) if axis == 0 else (1, -1))*.9
        for _ in range(2):
            lo = np.flip(np.minimum.accumulate(lo-ramp, axis)+ramp, axis)
            hi = np.flip(np.maximum.accumulate(hi+ramp, axis)-ramp, axis)
    h = (lo+hi)*.5
    old = WilliamsburgTerrain()
    original = old.base[(NORTH+2304)//2:(SOUTH+2304)//2+1, (WEST+2304)//2:]*.02
    t = np.clip((np.arange(original.shape[1])-16)/45, 0, 1)
    h[:, :len(t)] = original+(h[:, :len(t)]-original)*t*t*(3-2*t)
    # Fit the northern seam to centimetre precision without confining
    # neighbouring rows to a level shelf.
    t = np.linspace(1, 0, 17)[:, None]
    h[:len(t)] += (old.a[-1, (WEST-384)//2:]*.02-h[0])*t*t*(3-2*t)
    values = np.rint(h*50).astype('<i2')
    assert np.array_equal(values[0],old.a[-1,(WEST-384)//2:])
    assert np.array_equal(values[:,0],np.rint(original[:,0]*50))
    PACK.write_bytes(zlib.compress(values.tobytes()+bedford(old).tobytes(),9))
    print(PACK.name,values.shape,PACK.stat().st_size,'bytes')


class EastTerrain(WilliamsburgTerrain):
    def __init__(self):
        super().__init__()
        values = np.frombuffer(zlib.decompress(PACK.read_bytes()), '<i2')
        self.east = values[:DEPTH*WIDTH].reshape(DEPTH, WIDTH)
        i,j = (BX-384)//2,(BZ+3968)//2
        self.a = self.a.copy()
        self.a[j:j+N,i:i+N] = values[DEPTH*WIDTH:].reshape(N,N)

    def __call__(self,x,z):
        if not (WEST<=x<=EAST and NORTH<=z<=SOUTH):
            return super().__call__(x,z)
        a = self.east
        u,v = (x-WEST)/2,(z-NORTH)/2
        i,j = min(int(u),WIDTH-2),min(int(v),DEPTH-2)
        f,g = u-i,v-j
        return float(((a[j,i]*(1-f)+a[j,i+1]*f)*(1-g) +
                      (a[j+1,i]*(1-f)+a[j+1,i+1]*f)*g)*.02)


if __name__ == '__main__':
    build()
