"""Combine the old surveys in runtime order, then add the Williamsburg remainder."""

import math
from collections import Counter

import city
import east_city
from east_ground import expansion as east_expansion
from full_boundary import expansion
from full_terrain import FullTerrain
from geo import (
    LineString,
    Polygon,
    cache,
    data,
    extent,
    features,
    load,
    np,
    out,
    polygons,
    shapely,
)
from wburg_city import make_parts
from wburg_city_sources import context as north_context
from wburg_city_sources import polygon, unpack
from wburg_city_street import StreetSurvey, busy, streets


def layers(key):
    return features('fullwburg/' + key)


def previous(legacy):
    # Each earlier supplement may dress a building from any preceding pack.
    # Flatten their indices before deciding which frontages still need doors.
    packs = [unpack('williamsburg'), unpack('east')]
    for pack in packs:
        for t in pack['street'].values():
            for f in t['a']:
                f[0] = -1 - f[0] if f[0] < 0 else len(legacy) + f[0]
        legacy.extend(pack['buildings'])

    def read(key):
        base = unpack(key)
        for i, pack in enumerate(packs):
            if key == 'atlas':
                base['roads'].extend(pack['roads'])
            elif key == 'street':
                base.update({f'{i}/{k}': v for k, v in pack[key].items()})
            else:
                base.extend(pack[key])
        return base

    return read


def trim_party_walls(rows):
    # Survey simplification leaves thin slivers along shared walls. Resolve
    # substantive conflicts (>4 m²) at the lower roof, retaining both BINs.
    ground = [row for row in rows if row[9]]
    shapes = [polygon(row[7]) for row in ground]
    tree = shapely.STRtree(shapes)
    for i, j in tree.query(shapes).T:
        if i >= j or shapes[i].intersection(shapes[j]).area <= 4:
            continue
        low, high = sorted((i, j), key=lambda k: ground[k][3])
        parts = sorted(polygons(shapes[low].difference(shapes[high].buffer(0.01))), key=lambda g: -g.area)
        if not parts or sum(g.area for g in parts[1:]) > 1:
            raise ValueError(f'Review split building {ground[low][0]}')
        rings = city.geom(parts[0])
        clipped = polygon(rings)
        if not clipped.is_valid or clipped.intersection(shapes[high]).area > 0.01:
            raise ValueError(f'Review party wall {ground[low][0]}')
        ground[low][7] = rings
        shapes[low] = clipped


def buildings(legacy, terrain, context, public):
    lots = {p['bbl'].split('.')[0]: p for p in load(cache / 'fullwburg/lots.json')['features']}
    city.surface = np.load(cache / 'fullwburg/returns.npy', mmap_mode='r')
    prior = {(b[0], b[5]) for b in legacy}
    claimed = {b[0] for b in legacy}
    stats, rows = Counter(), []
    for g, p in layers('buildings'):
        if not context.intersects(g):
            continue
        bid, fid = int(p['bin']), int(p['doitt_id'])
        if (bid, fid % 65521) in prior:
            continue
        if bid != 3000000 and bid in claimed:
            raise ValueError(f'Review duplicated BIN {bid} at feature {fid}')
        claimed.add(bid)
        lot = lots.get(p['mappluto_bbl'], lots.get(p['base_bbl'], {}))
        for poly in polygons(g.simplify(0.19)):
            if poly.area >= 0.4:
                rows.extend(make_parts(poly, p, lot, terrain, stats, public=public, shift=(-3264, 2176)))
    trim_party_walls(rows)
    print('Building rows', len(rows), dict(stats), flush=True)
    return rows


def clearance(prior, result, paths):
    for name in ('northWilliamsburg', 'southWilliamsburg'):
        d = load(data / (name + '.json'))
        paths.append(LineString(d['route']))
        paths.extend(LineString(s) for s in d['clear'])
    # Reserve vehicle bodies as well as the point-props covered by the older
    # compiler. Test both bumpers against guided walks and structural clearances.
    keep = east_city.reservations(paths, prior, result)
    corridor = shapely.union_all([g.buffer(1.7) for g in paths])
    shapely.prepare(corridor)
    for parts in (prior('street'), result['street']):
        for tile in parts.values():
            for x, z, yaw, *_ in tile['v']:
                dx, dz = 1.65 * math.sin(yaw), 1.65 * math.cos(yaw)
                if corridor.intersects(LineString([(x - dx, z - dz), (x + dx, z + dz)])):
                    keep.append([x, z])
    return keep


def main():
    legacy = unpack('buildings')
    prior = previous(legacy)
    terrain = FullTerrain()
    public = expansion()
    context = public.buffer(300)
    existing = extent.union(north_context).union(east_expansion().buffer(300))
    for region in (context, public, existing):
        shapely.prepare(region)
    survey = StreetSurvey(
        context,
        existing,
        Polygon(),
        public,
        layers,
        layers,
        prior,
        busy | {'LEE AVE', 'DIVISION AVE', 'METROPOLITAN AVE', 'UNION AVE', 'DRIGGS AVE'},
        lambda x, z: x > 1100 and z < -420,
    )
    rows = buildings(legacy, terrain, context, public)
    walks = [g for key in ('walks', 'plazas') for g, _ in layers(key) if context.intersects(g)]
    result = streets(legacy, rows, terrain, walks, survey)
    # Flushing Av G descends here. The separate M/J stop has an elevated entrance.
    clear = east_city.subway(
        walks,
        legacy + rows,
        prior('street'),
        result['street'],
        controls=[(2795.92, -997.87, -2.39)],
        tolerance=2.05,
    )
    result['reserved'] = clearance(prior, result, clear)
    result['buildings'] = rows
    temp = out / 'fullwburg.part'
    city.pack(temp, result)
    temp.replace(out / 'fullwburg.bin')
    print('Pack', (out / 'fullwburg.bin').stat().st_size, 'bytes', flush=True)


if __name__ == '__main__':
    main()
