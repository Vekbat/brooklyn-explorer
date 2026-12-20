"""Generate the additive Williamsburg buildings, atlas and street pack."""
from collections import Counter

import numpy as np
import shapely
from shapely.affinity import rotate, translate
from shapely.geometry import Polygon, box
from shapely.strtree import STRtree

import city
from geo import cache, features, ft, load, out, polygons
from wburg_city_sources import (core, context, polygon, scratch, shift_x, shift_z,
                                supplementary, unpack)
from wburg_terrain import WilliamsburgTerrain
from wburg_city_street import streets

# Distinct podium and tower outlines interpreted from the March 2024 OTI
# orthophotography and 2017 returns. Heights are above grade, horizontal coordinates in metres.
# The rounded bank tower and the shifting Kent bays are deliberately simplified.
profiles = {
    # BIN: (podium height, podium storeys, facade, [upper outlines])
    # High return clusters above the broad terraces of the north waterfront.
    3398150: (11.8, 3, 4, [[(1518.5, -3216.5), (1513, -3209.5), (1510.5, -3196),
                            (1540.5, -3171.5), (1545, -3171.5), (1550.5, -3181),
                            (1548.5, -3195.5), (1523, -3217)]]),
    3397391: (25.5, 7, 3, [[(1700, -3286), (1705.5, -3277), (1705.5, -3267.5),
                            (1710.5, -3267.5), (1721, -3278.5), (1725, -3278.5),
                            (1733, -3268), (1737.5, -3268), (1742.5, -3275.5),
                            (1730.5, -3295.5), (1711.5, -3297)]]),
    3062888: (5.5, 1, 2, [[(1495.5, -2678.5), (1487.5, -2656.5), (1489, -2642.5),
                            (1515, -2635.5), (1525, -2668)]]),
    3323539: (24.6, 6, 3, [[(2116, -2060), (2127, -2087), (2152, -2077), (2141, -2049)]]),
    3425680: (10.6, 3, 3, [[(1510, -2523), (1518, -2550), (1549, -2539), (1540, -2512)]]),
    3418297: (21.6, 7, 4, [[(1149, -2142), (1153, -2158), (1173, -2151),
                            (1182, -2186), (1209, -2177), (1203, -2134)]]),
    3425676: (21.6, 7, 4, [[(1133, -2089), (1139, -2111), (1198, -2106), (1194, -2084)],
                            [(1125, -2049), (1130, -2077), (1208, -2066), (1206, -2038)]]),
}

# Filing numbers and base-lot BBLs for occupied or independently documented
# structures missing in the footprint survey. See docs/wburg-survey.md.
infill = {
    'B00707875-I1': ('3024040043', 18, 1),
    'B00739268-I1': ('3024170037', 19, 1),
    'B00688688-I1': ('3023790009', 32, 3),
    'B00785354-I1': ('3024700011', 19, 1),
    'B00563137-I1': ('3023270023', 34, 3),
}


def tiered(g, bid, h, floors, style, base, year, stats, shift):
    if bid in profiles:
        level, count, skin, outlines = profiles[bid]
        yield 0, base+level, skin, count, g
        for path in outlines:
            plan = Polygon(path)
            if bid == 3323539:
                plan = plan.buffer(-3, join_style='mitre').buffer(3, quad_segs=4)
            # Model broad shifts in the two recurring plans at 416/420 Kent.
            if bid in (3418297, 3425676):
                cx, cz = plan.centroid.coords[0]
                pattern = [(cx-5, cz-9), (cx+5, cz+9)]
                for i in range(3):
                    a, b = level+(h-level)*i/3, level+(h-level)*(i+1)/3
                    x, z = pattern[i % 2]
                    notch = rotate(box(x-7, z-6, x+7, z+6), 8)
                    for p in polygons(plan.intersection(g).difference(notch)):
                        if p.area > 15:
                            yield base+a, base+b, skin, 5, p
            else:
                plan = max(polygons(plan.intersection(g)), key=lambda p: p.area)
                yield base+level, base+h, skin, floors-count, plan
        stats['profiled'] += 1
        return
    # The bank's custom collision volume already includes its drum and dome.
    if bid != 3063558 and year <= 2017 and g.area >= 345 and h >= 12:
        # Reuse the original roof break detector with a translated LiDAR frame.
        shift_x, shift_z = shift
        tiers = city.to_segments(translate(g, shift_x, shift_z), base, h, style,
                                 floors, {'construction_year': year})
        if tiers:
            stats['surveySegmented'] += 1
            for low, top, skin, n, shape in tiers:
                yield low, top, skin, n, translate(shape, -shift_x, -shift_z)
            return
    yield 0, base+h, style, floors, g


def make_parts(g, p, lot, terrain, stats, *, public=core, shift=(shift_x, shift_z)):
    bid = int(p['bin'])
    seed = int(p['doitt_id']) % 65521
    year = city.get_year(p, lot)
    base = max(1.1, terrain(*g.representative_point().coords[0]))
    floors = float(lot.get('numfloors') or 0)
    h = float(p.get('height_roof') or 0)*ft
    if h < 1.7 or h > 510:
        # A small garage or Navy Yard utility structure does not inherit the
        # height of the largest building on its shared tax lot.
        count = floors if (g.area > 45 and p['feature_code'] == '2100'
                           and p['mappluto_bbl'] != '3020230001') else 0
        h = max(3.2, min(145, count*3.21))
        stats['heightEstimated'] += 1
    if bid == 3429275:  # The Sixth. CO filing B00624212-I1 conflicts with OTI.
        h, floors = 75*ft, 6
    if bid == 3427455:  # 135 South 3rd / 333 Bedford, CO B00850624-I1
        h, floors = 55*ft, 5
    style = city.style_for(lot, p, h, g.area, year, seed)
    retail = int(float(lot.get('retailarea') or 0) > 0)
    if style == 14 and retail and g.area > 45 and h >= 3.65:
        style = 2
    if bid == 3429925:  # B4: marked for construction. No evidence of full height.
        h, style, floors, retail = 2.64, 17, 1, 0
    if bid in (3429921, 3429922, 3429924):
        style = 3
    if bid == 3426897:  # Domino Square. Custom public plaza replaces this row.
        h, floors, style, retail = .18, 1, 17, 0
    floors = (round(floors) if floors and 2.45 < h/floors < 5.15 else
              max(1, round(h/(3.2 if style in (0, 1, 4, 7, 11) else 3.76))))
    name = lot.get('address') or ''
    if (not public.intersects(g) or p['mappluto_bbl'] == '3020230001'
            or style == 17 or bid == 3400004):
        name = ''
    for low, top, skin, n, shape in tiered(g, bid, h, floors, style, base, year, stats, shift):
        if shape.area < .4:
            continue
        yield [bid, skin, city.rnd(low or base), city.rnd(top), n, seed,
               retail if not low else 0, city.geom(shape), name if not low else '', int(not low)]


def add_infill(rows, terrain, lots, claimed, walks, stats):
    parcels = {p['bbl']: g for g, p in supplementary('infill-parcels')}
    jobs = {j['job_filing_number']: j for j in load(scratch/'jobs.json')}
    existing = STRtree([polygon(b[7]) for b in rows if b[9]])
    for filing, (bbl, depth, style) in infill.items():
        j = jobs[filing]
        bid = int(j['bin'])
        lot = lots.get(j['bbl'], {})
        if bid in claimed or j['job_type'] != 'New Building':
            raise ValueError(f'Revisit infill at {bbl}: conflicting survey or filing')
        if filing == 'B00563137-I1':
            assert lot['yearbuilt'] == '2024' and lot['bldgclass'] == 'K2'
        else:
            assert j['filing_status'] == 'CO Issued' and j['signoff_date'][:10] <= '2026-12-13'
        # Keep the street-facing portion of the tax lot and a rear setback.
        lot_shape = parcels[bbl].buffer(-.16, join_style='mitre')
        near = walks.geometries[walks.nearest(lot_shape)]
        plan = lot_shape.intersection(near.buffer(depth, quad_segs=4))
        nearby = [existing.geometries[i].buffer(.04) for i in existing.query(plan)]
        plan = max(polygons(plan.difference(shapely.union_all(nearby))), key=lambda g: g.area)
        assert plan.area > .37*lot_shape.area
        plan = plan.simplify(.09)
        base = terrain(*plan.representative_point().coords[0])
        name = j['house_no'] + ' ' + ' '.join(j['street_name'].split())
        rows.append([bid, style, city.rnd(base), city.rnd(base+float(j['proposed_height'])*ft),
                     int(j['proposed_no_of_stories']), bid % 65521, int(float(lot.get('retailarea') or 0)>0),
                     city.geom(plan), name, 1])
        stats['infill'] += 1


def buildings(legacy, terrain, walks, stats):
    lots = {f['bbl'].split('.')[0]: f for f in load(cache/'wburg/lots.json')['features']}
    city.surface = np.load(scratch/'returns.npy', mmap_mode='r')
    prior = {(b[0], b[5]) for b in legacy}
    claimed = {b[0] for b in legacy}
    rows, seen = [], set()
    shapely.prepare(context)
    shapely.prepare(core)
    for g, p in features('wburg/buildings'):
        fid, bid = int(p['doitt_id']), int(p['bin'])
        if fid in seen or not context.intersects(g):
            continue
        seen.add(fid)
        stats['surveyed'] += 1
        if (bid, fid % 65521) in prior:
            stats['shared'] += 1
            continue
        if bid in claimed:
            raise ValueError(f'Review duplicated BIN {bid} at feature {fid}')
        claimed.add(bid)
        lot = lots.get(p['mappluto_bbl'], lots.get(p['base_bbl'], {}))
        before = len(rows)
        for poly in polygons(g.simplify(.19)):
            if poly.area >= .4:
                rows.extend(make_parts(poly, p, lot, terrain, stats))
        if len(rows) == before:
            raise ValueError(f'No building for feature {fid}')
    add_infill(rows, terrain, lots, claimed, walks, stats)
    stats['rows'] = len(rows)
    return rows


def main():
    stats = Counter()
    terrain = WilliamsburgTerrain()
    legacy = unpack('buildings')
    walks = [g for k in ('walks', 'plazas') for g, _ in features('wburg/'+k) if context.intersects(g)]
    rows = buildings(legacy, terrain, STRtree(walks), stats)
    print('Structures', dict(stats), flush=True)
    result = streets(legacy, rows, terrain, walks)
    result['buildings'] = rows
    temp = out/'williamsburg.part'
    city.pack(temp, result)
    temp.replace(out/'williamsburg.bin')
    print('Pack', (out/'williamsburg.bin').stat().st_size, 'bytes', flush=True)


if __name__ == '__main__':
    main()
