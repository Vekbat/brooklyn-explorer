"""Bake waterfront paths and recreation hardstands into existing ground classes.

Coordinates in project metres, traced against the March 2024 city orthophoto.
The paths are illustrative centre lines. No new texture, shader or UV seam.
Run after full_ground, or independently on the checked-in PNGs.
"""
from hashlib import sha256

import cv2
import numpy as np
from affine import Affine
from PIL import Image
from rasterio.features import rasterize
from shapely import LineString, Polygon, box, union_all

from geo import data, load, out, write


def trail(width, *line):
    """Round the bends without moving the end connections."""
    p = np.asarray(line, dtype=float)
    for _ in range(3):
        ends = np.stack((.75*p[:-1]+.25*p[1:], .25*p[:-1]+.75*p[1:]), axis=1)
        p = np.vstack((p[0], ends.reshape(-1, 2), p[-1]))
    return LineString(p).buffer(width/2)


def surfaces():
    # Both banks of N 9th are in a single set of metric coordinates. Kent,
    # the N 10th service lane and the south market apron remain paved.
    johnson = Polygon([(1658,-3389),(1692,-3423),(1718,-3484),(1728,-3518),
                       (1891,-3386),(1819,-3298),(1797,-3315),(1802,-3323),
                       (1752,-3363),(1741,-3349),(1706,-3367),(1678,-3372)])
    inlet = Polygon([(1728,-3518),(1736,-3550),(1738,-3577),(1755,-3609),
                     (1766,-3577),(1934,-3439),(1891,-3386)])
    grove = Polygon([(1901,-3591),(1943,-3640),(2035,-3563),(1997,-3515)])
    # The N 11th yard is a cleared, partly hard-surfaced site in this
    # survey. Leave the concrete apron open. Follow its vegetated bank
    # and the narrow margins of the two waterfront service roads.
    bank = Polygon([(1738,-3578),(1771,-3661),(1781,-3662),(1789,-3656),
                    (1764,-3604),(1770,-3570)])
    verge = Polygon([(1788,-3676),(1795,-3681),(1902,-3595),(1912,-3583),
                     (1900,-3585),(1786,-3669)])
    service = Polygon([(1852,-3680),(1900,-3639),(1918,-3623),
                       (1897,-3596),(1830,-3651)])
    # Gravel event terrace, winding meadow paths and the N 8th gateway.
    paths = [
        Polygon([(1740,-3356),(1760,-3383),(1804,-3348),(1793,-3321)]),
        trail(8,(1838,-3327),(1761,-3390),(1753,-3396)),
        trail(4,(1690,-3374),(1694,-3393),(1696,-3422),(1718,-3430),
              (1738,-3457),(1755,-3455),(1768,-3431),(1760,-3393),
              (1720,-3400),(1700,-3383),(1693,-3388),(1694,-3393)),
        trail(3,(1695,-3424),(1723,-3419),(1737,-3396),(1735,-3372),(1750,-3357)),
        trail(3.1,(1746,-3455),(1744,-3472),(1740,-3478),(1750,-3494),(1757,-3502)),
        trail(6,(1744,-3458),(1716,-3469),(1725,-3481)),
        trail(4,(1749,-3449),(1793,-3430),(1802,-3418),(1877,-3358)),
        trail(4.5,(1816,-3436),(1797,-3419),(1784,-3399)),
        trail(3.2,(1657,-3390),(1694,-3417),(1714,-3452),(1723,-3480)),
        # Inlet sports field, northern promontory loop and the Kent walk.
        Polygon([(1756,-3496),(1805,-3546),(1890,-3476),(1848,-3423)]),
        trail(4,(1844,-3429),(1877,-3401),(1900,-3389)),
        trail(3.6,(1787,-3520),(1762,-3509),(1752,-3525),(1748,-3554),
              (1755,-3574),(1778,-3555),(1791,-3553),(1803,-3538)),
        trail(3.6,(1751,-3510),(1741,-3534),(1735,-3541)),
        trail(3.2,(1847,-3432),(1882,-3480),(1941,-3434)),
        trail(3.3,(1759,-3564),(1751,-3590),(1767,-3629),(1787,-3669),
              (1844,-3621),(1906,-3573),(1927,-3572)),
        # North 11th–12th pocket park. A perimeter walk loops back around
        # the central lawn, with smaller planting islands at its west end.
        trail(5,(1997,-3515),(1977,-3537),(1954,-3568),(1948,-3584),
              (1957,-3601),(1974,-3616),(1986,-3586),(2015,-3568),
              (2011,-3537),(1997,-3515)),
        trail(3,(1946,-3570),(1917,-3588),(1918,-3615),(1935,-3630),
              (1966,-3620),(1975,-3614)),
        trail(3,(1931,-3565),(1951,-3587),(1944,-3602),(1952,-3625)),
        trail(2.6,(1922,-3588),(1949,-3589),(1955,-3602)),
        trail(2.6,(1923,-3614),(1943,-3594),(1968,-3616)),
        trail(2.8,(1975,-3611),(1966,-3590),(1974,-3553),(1998,-3543),(2016,-3565)),
    ]
    # Court graphics are independent meshes. Match the actual asphalt pads
    # underneath, including the spaces between paired playing rectangles.
    pads = [
        Polygon([(1622,-1943),(1647,-1939),(1641,-1904),(1616,-1909)]),
        Polygon([(2976,-1666),(3009,-1670),(3014,-1628),(2982,-1624)]),
        Polygon([(2089,-1849),(2122,-1844),(2107,-1812),(2083,-1816)]),
    ]
    # From the end of the deck south to where the two BQE roadbeds split.
    # OTI's road polygons here are narrow strips of lanes on the embankment.
    shoulder = Polygon([(2473,-2533),(2500,-2510),(2413,-2405),(2394,-2417),
                        (2418,-2461),(2444,-2498)])
    return (union_all([johnson, inlet, grove, bank, verge]),
            union_all(paths), union_all(pads+[shoulder, service]))


def apply_surfaces():
    lawn, paths, asphalt = surfaces()
    versions = {}
    regions = [lawn, asphalt]
    # Compute the signed walk distance over a gutter on all four edges.
    # Adjacent sheets see the same off-tile paths when filtering each rim.
    pad = 12
    shape = (1024+2*pad,)*2
    for i in range(6, 13):
        for j in range(-14, -5):
            x,z = i*256-128, j*256-128
            if not any(g.intersects(box(x,z,x+256,z+256)) for g in regions):
                continue
            transform = Affine(.25,0,x-pad/4,0,.25,z-pad/4)
            def burn(area):
                return rasterize([area], out_shape=shape, dtype='uint8',
                                 transform=transform, default_value=1)
            def crop(grid):
                return grid[pad:-pad,pad:-pad]
            def dist(grid):
                return cv2.distanceTransform(grid, cv2.DIST_L2, 3)
            path = out/'ground'/f'{i}_{j}.png'
            tile = np.array(Image.open(path))
            grass = crop(burn(lawn)).astype(bool)
            road = crop(burn(asphalt)).astype(bool)
            walk = burn(paths)
            curb = np.clip(.5+.1*(dist(walk)-dist(1-walk)),0,1)*255
            tile[grass,0] = 0
            tile[grass,1] = crop(curb)[grass]
            tile[grass,2] = (1-crop(walk)[grass])*255
            tile[road,:3] = [255,0,0]
            Image.fromarray(tile).save(path, compress_level=4)
            versions[path.stem] = sha256(path.read_bytes()).hexdigest()[:12]
    # Several parks reuse tiles from older deployments with a day-long
    # browser cache lifetime. Change URLs only when those masks change.
    manifest = data / 'full-ground.json'
    write(manifest, dict(load(manifest), maskVersions=versions))


if __name__ == '__main__':
    apply_surfaces()
