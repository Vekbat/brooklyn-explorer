"""Audit Williamsburg controls against local NYC and NOAA survey caches.

Run after wburg_city_sources.py and the original MTA entrance download.
This is an offline QA helper. It does not regenerate geometry or fetch data.
"""
import math
import numpy as np

from geo import cache, load, root, xz

surface = np.load(root/'tmp/wburg-survey/returns.npy', mmap_mode='r')
assert surface.shape == (8192, 6144)
origin = np.array([1144., -2416.7])
axis = np.array([1., .3986])
axis /= np.linalg.norm(axis)
across = np.array([-axis[1], axis[0]])


def at(u, d=0):
    return origin + u*axis + d*across


def sample(x, z):
    return surface[((z+4096)*2).astype(int), ((x-128)*2).astype(int)]


def band(point, radius=1.6):
    # Lower quantiles minimize the influence of cable, vehicle and rail returns.
    t = np.arange(-radius, radius, .25)
    a = sample(point[0]+t[:, None], point[1]+t[None, :])
    return float(np.quantile(a[a > 0], .32))


def check_controls():
    for u in (-1600*.3048, 0):
        center = at(u)
        t = np.arange(-22., 22., .5)
        x, z = np.meshgrid(center[0]+t, center[1]+t)
        a = sample(x, z)
        j, i = np.where(a > 101)
        peaks = np.array([x[j, i].mean(), z[j, i].mean()])
        print('Tower', np.round(center, 2), 'high returns centroid',
              np.round(peaks, 2), 'max', round(a.max(), 2))
        assert len(i) >= 500 and np.linalg.norm(center-peaks) < 1.2

    # These are independent return samples along the same control axis.
    # LiDAR does not cover the middle of the navigation channel.
    for u, road, rail in [(30, 38., 39.9), (130, 34.5, 37.6), (290, 28.8, 35.6),
                          (390, 25.9, 32.6), (530, 22.5, 28.4), (670, 19., 26.5)]:
        y = band(at(u, 14))
        z = band(at(u))
        print(f'{u:4} m  road {y:5.2f}  track bed {z:5.2f}')
        assert abs(y-road) < .65 and abs(z-rail) < .75
    for x, z, h in [(1850, -2135, 25.36), (1907, -2085.7, 23.5),
                    (1982, -2007.4, 20.66), (2120, -1935.6, 20.12)]:
        y = band([x, z])
        print(f'Rail x {x} z {z}  y {y:.2f}')
        assert abs(y-h) < .7


def check_marcy():
    yaw = math.atan(.4475)
    c, s = math.cos(yaw), math.sin(yaw)
    entries = [p for p in load(cache/'subway.json') if p['gtfs_stop_id'] == 'M16']
    assert len(entries) == 8
    for row in entries:
        x, z = xz(float(row['entrance_longitude']), float(row['entrance_latitude']))
        u = c*(x-2120)+s*(z+1937)
        d = -s*(x-2120)+c*(z+1937)
        print(f"{row['entrance_type']:8}  {x:.2f} {z:.2f}  Broadway {u:.2f} {d:.2f}")


if __name__ == '__main__':
    check_controls()
    check_marcy()
