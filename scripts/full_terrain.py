"""NOAA elevation extension and street grades for the BQE overpasses."""

import zlib

import rasterio
from affine import Affine
import bqe
from east_terrain import EastTerrain
from geo import cache, features, ft, np, out, shapely, x0, y0
from rasterio import windows
from rasterio.enums import Resampling
from rasterio.features import rasterize
from scipy import ndimage as ndi
from wburg_terrain import URL

WEST, NORTH, EAST, SOUTH = 1152, -4224, 4480, -384
WIDTH, DEPTH = (EAST - WEST) // 2 + 1, (SOUTH - NORTH) // 2 + 1
PACK = out / 'full-terrain.bin'
folder = cache / 'fullwburg'


def download():
    with rasterio.Env(
        GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',
        GDAL_HTTP_MULTIPLEX='YES',
        GDAL_HTTP_MAX_RETRY='3',
        GDAL_HTTP_RETRY_DELAY='1',
    ):
        for number in [20, 21, 25, 26]:
            if (folder / f'sheet{number}.tif').exists():
                continue
            src = (
                cache / 'nyc-dem.tif'
                if number == 20
                else '/vsicurl/' + URL.replace('_025.', f'_{number:03d}.')
            )
            with rasterio.open(src) as ds:
                assert ds.crs.to_epsg() == 6539
                bounds = (
                    max(ds.bounds.left, x0 + 1100 / ft),
                    max(ds.bounds.bottom, y0 + 380 / ft),
                    min(ds.bounds.right, x0 + 4500 / ft),
                    min(ds.bounds.top, y0 + 4450 / ft),
                )
                w = windows.from_bounds(*bounds, ds.transform).round_offsets().round_lengths()
                path = folder / f'sheet{number}.tif'
                if not path.exists():
                    print('Reading', number, w, flush=True)
                    a = ds.read(1, window=w)
                    with rasterio.open(
                        path.with_suffix('.part'),
                        'w',
                        driver='GTiff',
                        width=w.width,
                        height=w.height,
                        count=1,
                        dtype=a.dtype,
                        nodata=ds.nodata,
                        transform=ds.window_transform(w),
                        crs=ds.crs,
                        compress='deflate',
                        predictor=3,
                        tiled=True,
                    ) as dst:
                        dst.write(a, 1)
                    path.with_suffix('.part').replace(path)


def sample():
    field = np.full((DEPTH, WIDTH), np.nan, dtype='f')
    cols = x0 + (WEST + 2 * np.arange(WIDTH)) / ft
    rows = y0 - (NORTH + 2 * np.arange(DEPTH)) / ft
    for n in (20, 21, 25, 26):
        with rasterio.open(folder / f'sheet{n}.tif') as ds:
            b = ds.bounds
            i = np.flatnonzero((cols >= b.left) & (cols < b.right))
            j = np.flatnonzero((rows > b.bottom) & (rows <= b.top))
            for start in range(j[0], j[-1] + 1, 128):
                stop = min(start + 128, j[-1] + 1)
                w = windows.from_bounds(
                    cols[i[0]] - 1 / ft,
                    rows[stop - 1] - 1 / ft,
                    cols[i[-1]] + 1 / ft,
                    rows[start] + 1 / ft,
                    ds.transform,
                )
                field[start:stop, i[0] : i[-1] + 1] = (
                    ds.read(
                        1,
                        window=w,
                        masked=True,
                        out_shape=(stop - start, len(i)),
                        resampling=Resampling.average,
                    ).filled(np.nan)
                    * ft
                )
    bad = ~np.isfinite(field) | (field < -20) | (field > 120)
    if bad.any():
        distance, nearest = ndi.distance_transform_edt(bad, return_indices=True)
        # NOAA leaves some cells offshore empty. Only interpolate small cracks on land.
        land = rasterize(
            [g for g, _ in features('land')],
            out_shape=bad.shape,
            transform=Affine(2, 0, WEST - 1, 0, 2, NORTH - 1),
        )
        assert not ((distance > 2) & (land > 0)).any(), 'Missing DEM on land'
        field[bad] = field[tuple(nearest[:, bad])]
    return field


def decks(h):
    # Street grades inferred from the two approaches on the 2017 DEM.
    # Fit the whole road structure, including the outward-facing footways.
    grades = {
        '19230000021.0': (2018.3, -1553.6, 16.5, -0.0064, -0.0077),
        '19230000022.0': (2117, -1780, 15.4, 0.006, 0.012),
    }
    for deck, props in features('fullwburg/structures'):
        if props['source_id'] not in grades:
            continue
        cx, cz, level, dx, dz = grades.pop(props['source_id'])
        j, i = (round(cz) - NORTH) // 2, (round(cx) - WEST) // 2
        patch = h[j - 36 : j + 37, i - 36 : i + 37]
        x, z = np.meshgrid(WEST + 2 * np.arange(i - 36, i + 37), NORTH + 2 * np.arange(j - 36, j + 37))
        d = shapely.distance(deck, shapely.points(x, z))
        t = np.clip((d - 7) / 18, 0, 1)
        grade = level + dx * (x - cx) + dz * (z - cz)
        patch[:] = grade + (patch - grade) * t * t * (3 - 2 * t)
    assert not grades


def build():
    download()
    surface = sample()
    h = ndi.gaussian_filter(ndi.median_filter(np.clip(surface, 0.55, 70), 3), 0.81)
    lo = hi = h
    for axis in (0, 1):
        ramp = np.arange(h.shape[axis]).reshape((-1, 1) if axis == 0 else (1, -1)) * 0.9
        for _ in range(2):
            lo = np.flip(np.minimum.accumulate(lo - ramp, axis) + ramp, axis)
            hi = np.flip(np.maximum.accumulate(hi + ramp, axis) - ramp, axis)
    land = [g for g, _ in features('land')]
    land.extend(g for g, _ in features('wburg/pier') if g.area > 150)
    dry = rasterize(land, out_shape=h.shape, transform=Affine(2, 0, WEST - 1, 0, 2, NORTH - 1))
    h = np.where(dry, (lo + hi) * 0.5, -1.6)
    # Match every old sample and taper its correction past both edges.
    row, col = (-3968 - NORTH) // 2, (2688 - WEST) // 2
    old = EastTerrain().a[: DEPTH - row, (WEST - 384) // 2 :] * 0.02
    delta = old - h[row:, : col + 1]
    t = np.linspace(1, 0, 17)
    t = t * t * (3 - 2 * t)
    h[row:, : col + 1] = old
    h[row:, col + 1 : col + 17] += delta[:, -1:] * t[1:]
    h[row - 16 : row, : col + 1] += delta[:1, :] * t[:0:-1, None]
    h[row - 16 : row, col + 1 : col + 17] += delta[0, -1] * t[:0:-1, None] * t[None, 1:]
    bqe.fit(h, WEST, NORTH)
    decks(h)
    values = np.rint(h * 50).astype('<i2')
    # Store only corrections to the existing Williamsburg grid. Difference
    # adjacent samples to compress even gently sloping streets efficiently.
    values[row:, : col + 1] -= np.rint(old * 50).astype('<i2')
    deltas = np.diff(values.reshape(-1), prepend=np.int16(0))
    PACK.write_bytes(zlib.compress(deltas.astype('<i2').tobytes(), 9))
    print(PACK.name, values.shape, PACK.stat().st_size, 'bytes')


class FullTerrain(EastTerrain):
    def __init__(self):
        super().__init__()
        deltas = np.frombuffer(zlib.decompress(PACK.read_bytes()), '<i2')
        self.full = deltas.cumsum(dtype='<i2').reshape(DEPTH, WIDTH)
        row, col = (-3968 - NORTH) // 2, (2688 - WEST) // 2
        self.full[row:, : col + 1] += self.a[: DEPTH - row, (WEST - 384) // 2 :]

    def __call__(self, x, z):
        if not (WEST <= x <= EAST and NORTH <= z <= SOUTH):
            return super().__call__(x, z)
        a = self.full
        u, v = (x - WEST) / 2, (z - NORTH) / 2
        i, j = min(int(u), WIDTH - 2), min(int(v), DEPTH - 2)
        f, g = u - i, v - j
        return float(
            (
                (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g)
                + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g
            )
            * 0.02
        )


if __name__ == '__main__':
    build()
