"""Append the new blocks to the two published city packs, preserving their indices."""
from collections import Counter
import math

import numpy as np
import shapely

import city
from east_city_sources import shift_x, shift_z, surface
from east_terrain import EastTerrain
from geo import (LineString, Point, Polygon, STRtree, cache, data, extent,
                 features, load, out, polygons, xz)
from wburg_city import make_parts
from wburg_city_sources import context as north_context, polygon, supplementary, unpack
from wburg_city_street import StreetSurvey, busy, streets


def layers(key):
    # Each extract includes whole features. Prefer the most recent survey at
    # an overlap, and visit each municipal identifier once across all three.
    field = {'trees': 'objectid', 'streets': 'physicalid', 'buildings': 'doitt_id',
             'ramps': 'rampid', 'bikes': 'bikeid'}.get(key, 'source_id')
    seen = set()
    for prefix in ('east/', 'wburg/', ''):
        if prefix == 'wburg/' and key in ('ramps', 'bikes'):
            records = supplementary(key)
        else:
            records = features(prefix + key)
        for g, props in records:
            ident = props.get(field)
            # One bicycle route or roadbed can span many records. Do not
            # discard adjacent segments just because the route ID is shared.
            if field == 'source_id' or key == 'bikes':
                ident = (ident, g.wkb)
            if ident is not None and ident in seen:
                continue
            seen.add(ident)
            yield g, props


def previous(north, offset):
    # Mirror extendCity's positional indices, including the additional
    # storefronts that Williamsburg attached to the original Brooklyn rows.
    for tile in north['street'].values():
        for front in tile['a']:
            i = front[0]
            front[0] = -1-i if i < 0 else offset+i

    def read(key):
        base = unpack(key)
        if key == 'atlas':
            base['roads'].extend(north['roads'])
        elif key == 'street':
            # Street compiler only iterates values. Keep overlapping tiles.
            base.update({'north/'+k: v for k, v in north['street'].items()})
        else:
            base.extend(north[key])
        return base

    return read


def buildings(legacy, terrain, context, public):
    lots = {p['bbl'].split('.')[0]: p for prefix in ('', 'wburg/', 'east/')
            for p in load(cache/(prefix+'lots.json'))['features']}
    city.surface = np.load(surface, mmap_mode='r')
    prior = {(b[0], b[5]) for b in legacy}
    claimed = {b[0] for b in legacy}
    count = len(claimed)
    stats, rows = Counter(), []
    for g, p in layers('buildings'):
        if not context.intersects(g):
            continue
        bid, fid = int(p['bin']), int(p['doitt_id'])
        if (bid, fid % 65521) in prior:
            continue
        if bid in claimed:
            raise ValueError(f'Review duplicated BIN {bid} at feature {fid}')
        claimed.add(bid)
        lot = lots.get(p['mappluto_bbl'], lots.get(p['base_bbl'], {}))
        before = len(rows)
        for poly in polygons(g.simplify(.19)):
            if poly.area >= .4:
                rows.extend(make_parts(poly, p, lot, terrain, stats,
                                       public=public, shift=(shift_x, shift_z)))
        if len(rows) == before:
            raise ValueError(f'No building for feature {fid}')
    print('Buildings', len(claimed)-count, len(rows), dict(stats), flush=True)
    return rows


def subway(walks, blocks, prior, parts, controls=None, tolerance=1.5):
    # Use existing stairs where they exist. At the four gaps the subway
    # survey picks the entrance and the municipal sidewalk fixes its yaw.
    # These centers are within 1.5 m of the MTA points. The last Classon
    # stair sits across the district line and is outside this expansion.
    controls = controls or [(1373.95, 852.67, -1.42), (1353.60, 845.23, 1.72),
                (1925.42, 226.08, .154), (1927.80, 245.55, -2.987)]
    known = [Point(*s[:2]) for t in prior.values() for s in t['s']]
    shell = STRtree([polygon(b[7]) for b in blocks if b[9]])
    paths = STRtree(walks)
    clear = []
    for p in load(cache/'subway.json'):
        if p['borough'] != 'B' or p['entrance_type'] != 'Stair':
            continue
        q = Point(*xz(float(p['entrance_longitude']), float(p['entrance_latitude'])))
        for x, z, yaw in controls:
            if q.distance(Point(x, z)) > tolerance:
                continue
            assert not any(q.distance(old) < 3 for old in known)
            dx, dz = math.cos(yaw), -math.sin(yaw)
            body = Polygon([(x+dx*u-dz*v, z+dz*u+dx*v)
                            for u, v in ((-2.34, -1.04), (-2.34, 1.04), (2.34, 1.04), (2.34, -1.04))])
            arrival = Point(x-4.9*dx, z-4.9*dz)
            for shape in (body, arrival):
                assert len(paths.query(shape, predicate='within'))
                assert not len(shell.query(shape, predicate='dwithin', distance=.5))
            i, j = city.chunk(x, z)
            parts[f'{i}_{j}']['s'].append([x, z, yaw, p['stop_name'], p['daytime_routes']])
            clear.extend([body, arrival])
    assert len(clear) == 2*len(controls)
    return clear


def reservations(paths, old, result):
    # Keep the camera line free on all guided walks, including shared tiles
    # from both earlier packs. Only the point keys go into east.bin.
    routes = [LineString(r) for r in load(data/'eastRoutes.json').values()]
    routes.extend(LineString(r) for r in load(data/'northWalks.json')['routes'])
    clear = shapely.union_all([g.buffer(.62) for g in routes+paths])
    shapely.prepare(clear)
    positions = [t[:2] for t in old('trees') + result['trees']]
    for tiles in (old('street'), result['street']):
        for tile in tiles.values():
            positions.extend(p[:2] for p in tile['p'])
            positions.extend(f[1:3] for f in tile['f'])
    return [p for p in positions if shapely.contains_xy(clear, *p)]


def main():
    north = unpack('williamsburg')
    legacy = unpack('buildings')
    prior = previous(north, len(legacy))
    legacy.extend(north['buildings'])
    terrain = EastTerrain()
    zones = {name: shapely.union_all([polygon(part) for part in rings])
             for name, rings in load(data/'eastWalks.json')['zones'].items()}
    yard = zones.pop('Brooklyn Navy Yard')
    public = shapely.union_all(list(zones.values()))
    context = public.union(yard).buffer(300)
    # The Yard gets custom circulation. Keep generic sidewalks, trees,
    # addresses and street furniture off the industrial aprons.
    existing = extent.union(north_context).union(yard)
    for region in (public, yard, context, existing):
        shapely.prepare(region)

    survey = StreetSurvey(context, existing, yard, public, layers, layers, prior,
                          busy | {'MYRTLE AVE', 'FULTON ST', 'DEKALB AVE', 'ATLANTIC AVE'},
                          lambda x, z: -200 < x < 2550 and -2360 < z < 1600)
    rows = buildings(legacy, terrain, context, public)
    walks = [g for key in ('walks', 'plazas') for g, _ in layers(key) if context.intersects(g)]
    result = streets(legacy, rows, terrain, walks, survey)
    clear = subway(walks, legacy+rows, prior('street'), result['street'])
    result['reserved'] = reservations(clear, prior, result)
    result['buildings'] = rows
    temp = out/'east.part'
    city.pack(temp, result)
    temp.replace(out/'east.bin')
    print('Pack', (out/'east.bin').stat().st_size, 'bytes', flush=True)


if __name__ == '__main__':
    main()
