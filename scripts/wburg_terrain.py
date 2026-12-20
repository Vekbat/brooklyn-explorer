"""Append a two-metre DEM for Williamsburg without rewriting the Brooklyn grid."""
import zlib

import numpy as np
import rasterio
from affine import Affine
from rasterio import windows
from rasterio.enums import Resampling
from rasterio.features import rasterize
from scipy import ndimage as ndi

from geo import Polygon, box, cache, data, features, ft, load, out, x0, y0

# Aligned to whole 256 m ground tiles, including both endpoints of every edge.
WEST, NORTH, EAST, SOUTH = 384, -3968, 2688, -128
STEP = 2
WIDTH, DEPTH = (EAST-WEST)//STEP+1, (SOUTH-NORTH)//STEP+1
PACK = out/'wburg-terrain.bin'
URL = ('https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/'
       'dem/NYC_topobathy_BE_DEM_2017_9307/be_NYC_025.tif')


def old_dem():
    return np.frombuffer(zlib.decompress((out/'terrain.bin').read_bytes()), '<i2').reshape(2049, 2049)


def district():
    rings = load(data/'williamsburg.json')['core']
    shell, *holes = [np.asarray(r).reshape(-1, 2) for r in rings]
    return Polygon(shell, holes)


def north_sheet():
    # Only the southwest part of NOAA 025 is needed. Read GeoTIFF blocks
    # over HTTP ranges once, then work from a losslessly cropped local copy.
    target = cache/'wburg/north.tif'
    if target.exists():
        return target
    target.parent.mkdir(exist_ok=True)
    tmp = target.with_suffix('.part')
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIPLEX='YES',
                      GDAL_HTTP_MAX_RETRY='5', GDAL_HTTP_RETRY_DELAY='1'):
        with rasterio.open('/vsicurl/'+URL) as ds:
            window = windows.from_bounds(x0-160/ft, ds.bounds.bottom, x0+3000/ft,
                                         y0+4080/ft, ds.transform).round_offsets().round_lengths()
            a = ds.read(1, window=window)
            with rasterio.open(tmp, 'w', driver='GTiff', width=window.width, height=window.height,
                               count=1, dtype=a.dtype, nodata=ds.nodata, transform=ds.window_transform(window),
                               crs=ds.crs, compress='deflate', predictor=3, tiled=True) as dst:
                dst.write(a, 1)
    tmp.replace(target)
    return target


def dem():
    # Sample each sheet at the same grid centres even where the boundary
    # (200,000 US survey feet northing) falls between two rows.
    result = np.full((DEPTH, WIDTH), np.nan, dtype=np.float32)
    x = x0+(WEST-1)/ft
    rows = y0-(NORTH+STEP*np.arange(DEPTH))/ft
    for path in [north_sheet(), cache/'nyc-dem.tif']:
        with rasterio.open(path) as ds:
            assert ds.crs.to_epsg() == 6539
            valid = np.flatnonzero((rows > ds.bounds.bottom) & (rows <= ds.bounds.top))
            for start in range(valid[0], valid[-1]+1, 128):
                end = min(start+128, valid[-1]+1)
                top = rows[start]+1/ft
                win = windows.from_bounds(x, top-STEP*(end-start)/ft, x+STEP*WIDTH/ft, top, ds.transform)
                result[start:end] = ds.read(1, window=win, out_shape=(end-start, WIDTH),
                                             resampling=Resampling.average, masked=True).filled(np.nan)*ft
    bad = ~np.isfinite(result) | (result < -20) | (result > 120)
    if bad.any():
        assert not (bad & grid([g for g, _ in features('land')])).any(), 'Missing NOAA land cells'
        nearest = ndi.distance_transform_edt(bad, return_distances=False, return_indices=True)
        result[bad] = result[tuple(nearest[:, bad])]
    return result


def grid(geometries):
    return rasterize(geometries, out_shape=(DEPTH, WIDTH), dtype='uint8',
                     transform=Affine(STEP, 0, WEST-1, 0, STEP, NORTH-1)).astype(bool)


def esplanade(h, dry):
    # The 2017 scan predates Domino Park. Reconstruct a continuous quay
    # between the surviving 2.6–3.3 m grades, not its construction trenches.
    # Keep one complete cell beyond the railing so interpolation cannot
    # lower the outer promenade into the East River.
    z, x = np.ogrid[NORTH:SOUTH+1:STEP, WEST:EAST+1:STEP]
    c, s = np.cos(.334), np.sin(.334)
    u = (x-1324.8)*c+(z+2602.75)*s
    v = (z+2602.75)*c-(x-1324.8)*s
    dry |= (u >= -81) & (u <= -60) & (v >= -214) & (v <= 173)
    band = np.minimum.reduce([u+86, -u-15, v+221, 180-v])
    weight = np.clip(band/8, 0, 1)
    deck = np.interp(v, [-210, -135, -63, 0, 78, 150], [2.85, 3.1, 3.38, 3.25, 3.23, 2.68])
    target = deck+np.clip((u+55)/38, 0, 1)**2*.8
    h += (target-h)*weight*weight*(3-2*weight)


def decks(h, dry):
    # One surface is available for walking. At the Broadway and S 9 St
    # structures the bare-earth DEM follows the BQE trench, 6 m below
    # the usable street. Hold the deck grade, feather into both abutments.
    decks = [g for g, p in features('wburg/structures')
             if p['source_id'] in ('19230000023.0', '19230000024.0')]
    assert len(decks) == 2
    z, x = np.ogrid[NORTH:SOUTH+1:STEP, WEST:EAST+1:STEP]
    distance = ndi.distance_transform_edt(~grid(decks))*STEP
    weight = np.clip((22-distance)/17, 0, 1)
    grade = 12.5-.011*(x-2172)+.012*(z+1914)
    h += (grade-h)*weight*weight*(3-2*weight)

    # The South Williamsburg pier joins a mapped public path at its
    # eastern tip. Keep a complete grid cell under that narrow connection.
    for g, p in features('wburg/pier'):
        if p['source_id'] == '19280000172.0':
            dock = grid([g.buffer(2.9)])
            dry |= dock
            h[dock] = float(p['elevation'])*ft


def steiner_approach(h):
    # The old scan leaves a roof-shaped mound across the Kent-side driveway.
    # Interpolate the apron from its street grade, retaining the grade of the
    # neighbouring blocks. Work in local metres before 2 cm quantisation.
    patch = h[(-1396-NORTH)//STEP:(-1266-NORTH)//STEP,
              (1324-WEST)//STEP:(1456-WEST)//STEP]
    z, x = np.ogrid[-1396:-1266:STEP, 1324:1456:STEP]
    r = np.minimum.reduce([np.hypot(x-u, z-v) for u, v in
                           [(1420, -1333), (1373, -1331), (1362, -1350), (1386, -1295)]])
    patch[:] = np.minimum(patch, 3.35 + np.maximum(r-12, 0)*.045 + np.maximum(r-21, 0)*.32)


def build():
    from fetch import get
    (cache/'wburg').mkdir(exist_ok=True)
    get('pier', box(380, -3980, 2800, -80), 'wburg/')
    get('structures', box(1960, -2150, 2380, -1690), 'wburg/')
    surface = dem()
    land = [g for g, _ in features('land')]
    land.extend(g for g, _ in features('wburg/pier') if g.area > 150)
    dry = grid(land)
    land_height = np.clip(surface, .55, 70)
    h = ndi.gaussian_filter(ndi.median_filter(land_height, 3), .81)
    esplanade(h, dry)
    decks(h, dry)
    # LiDAR sees some raised tracks, walls and excavations next to sidewalks.
    # Bound each land-axis gradient by 0.45 m/m before 2 cm quantisation.
    # Use the midpoint of upper and lower envelopes to soften both cuts and fills.
    lo = hi = h
    for axis in (0, 1):
        ramp = np.arange(h.shape[axis]).reshape((-1, 1) if axis == 0 else (1, -1))*.9
        # Forward sweep, reverse, then repeat and restore the axis.
        for _ in range(2):
            lo = np.flip(np.minimum.accumulate(lo-ramp, axis)+ramp, axis)
            hi = np.flip(np.maximum.accumulate(hi+ramp, axis)-ramp, axis)
    h = np.where(dry, (lo+hi)*.5, -1.6)
    # Keep the original neighborhoods, including all curated repairs. Fade
    # into their heights away from the new blocks and match every shared edge.
    old = old_dem()
    row, col = (-2176-NORTH)//STEP, (1664-WEST)//STEP+1
    overlap = h[row:, :col]
    original = old[64:64+overlap.shape[0], (WEST+2304)//2:(WEST+2304)//2+col]*.02
    dist = ndi.distance_transform_edt(~grid([district()]))[row:, :col]*STEP
    j, i = np.ogrid[:len(overlap), :col]
    border = np.minimum(i, len(overlap)-1-j)*STEP
    edge = np.minimum(j, col-1-i)*STEP
    weight = np.clip(np.minimum(border/24, np.maximum((90-dist)/48, 1-edge/32)), 0, 1)
    weight = weight*weight*(3-2*weight)
    overlap[:] = original + (overlap-original)*weight
    steiner_approach(h)
    samples = np.rint(h*50).astype('<i2')
    payload = zlib.compress(samples.tobytes(), 9)
    temp = PACK.with_suffix('.part')
    temp.write_bytes(payload)
    temp.replace(PACK)
    print(f'{PACK.name} {samples.shape}, {len(payload)} bytes')


class WilliamsburgTerrain:
    """The runtime surface in local X/Z metres, including the older city."""
    def __init__(self):
        self.a = np.frombuffer(zlib.decompress(PACK.read_bytes()), '<i2').reshape(DEPTH, WIDTH)
        self.base = old_dem()

    def __call__(self, x, z):
        if WEST <= x <= EAST and NORTH <= z <= SOUTH:
            a = self.a
            u, v = (x-WEST)/STEP, (z-NORTH)/STEP
        else:
            a = self.base
            u = min(max((x+2304)/STEP, 0), 2047.99999)
            v = min(max((z+2304)/STEP, 0), 2047.99999)
        i, j = min(int(u), a.shape[1]-2), min(int(v), a.shape[0]-2)
        f, g = u-i, v-j
        return float(((a[j, i]*(1-f)+a[j, i+1]*f)*(1-g) +
                      (a[j+1, i]*(1-f)+a[j+1, i+1]*f)*g)*.02)


if __name__ == '__main__':
    build()
