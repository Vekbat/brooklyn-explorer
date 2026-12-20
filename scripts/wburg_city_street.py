"""Attach NYC street, tree and sidewalk data to the additive city model."""
from collections import defaultdict
from dataclasses import dataclass
import math
from typing import Callable

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import nearest_points
from shapely.strtree import STRtree

from city import chunk, geom, rnd
from geo import data, extent, features, load, polygons
from streetsurface import bikeType, norm
from wburg_city_sources import context, core, polygon, supplementary, unpack

# The original street extraction omits some ground streets beneath elevated
# rail/highways (notably Flushing). Keep decks out of the ground survey.
at_grade = {'FLUSHING AVE', 'BROADWAY', 'ROEBLING ST'}
greenway = {'FLUSHING AVE', 'KENT AVE', 'WILLIAMSBURG ST W'}
busy = {'BROADWAY', 'BEDFORD AVE', 'N 7 ST', 'N 6 ST', 'GRAND ST', 'KENT AVE', 'BERRY ST'}
fence = LineString(np.array(load(data/'yardFence.json')).reshape(-1, 2))
# The added area is east/south of the fence. Close the western end well
# into the old context to reject shortcuts and private approach points.
yard = Polygon([*fence.coords, (1150, -1490), (800, -1460), (800, -790)])
public = core.difference(yard)
for region in [public, yard, context, extent]:
    shapely.prepare(region)


def lines(g):
    if g.geom_type in ('LineString', 'LinearRing'):
        if g.length > .03:
            yield g
    elif hasattr(g, 'geoms'):
        for part in g.geoms:
            yield from lines(part)


def xy(line):
    return [rnd(x) for pt in line.coords for x in pt]


def tile():
    return {k: [] for k in 'acfrpvsu'}


def close(index, p, r):
    return bool(len(index.query(p, predicate='dwithin', distance=r)))


@dataclass(frozen=True)
class StreetSurvey:
    # Callers supply the current coverage and prior ordered packs. In particular
    # the latter determine the negative indices for previously undressed shells.
    context: shapely.Geometry
    extent: shapely.Geometry
    yard: shapely.Geometry
    public: shapely.Geometry
    features: Callable
    supplementary: Callable
    unpack: Callable
    busy: set
    reservation: Callable


north = StreetSurvey(context, extent, yard, public, lambda key: features('wburg/'+key),
                     supplementary, unpack, busy, lambda x, z: 650 < x < 1720 and z < -180)


def approaches(survey, legacy, rows, walks, wall, terrain):
    # Search by matching BIN and public sidewalk. A point beside an unrelated
    # neighboring building or behind the Navy Yard fence must not qualify.
    index = {}
    known = {a[0] for a in survey.unpack('addresses')}
    buildings = {b[0]: polygon(b[7]) for b in legacy+rows if b[9] and b[0] != 3426897}
    inset = [g.buffer(-.79, quad_segs=2) for g in walks]
    paths = STRtree([g for g in inset if g.area > 3.2])
    for loc, p in survey.features('addresses'):
        if loc.geom_type != 'Point' or not survey.public.contains(loc):
            continue
        num = (p['house_number'] or '').strip()
        street = ' '.join((p['full_street_name'] or '').split())
        name = num + ' ' + street
        if not num[:1].isdigit() or not street or name in known or name in index:
            continue
        bid = int(p['bin'] or 0)
        if 'NAVY YARD' in name or name == '652 KENT AVE' or bid not in buildings:
            continue
        if buildings[bid].distance(loc) > 5:
            continue
        candidates = []
        for i in paths.query(loc, predicate='dwithin', distance=18):
            walk = paths.geometries[i]
            q = nearest_points(walk, loc)[0]
            d = q.distance(loc)
            if .03 < d < 2.65:
                beyond = Point(loc.x+(q.x-loc.x)*2.65/d, loc.y+(q.y-loc.y)*2.65/d)
                q = nearest_points(walk, beyond)[0]
            if q.distance(loc) < .6 or not survey.public.contains(q) or close(wall, q, 1):
                continue
            if terrain(q.x, q.y) > .15 and fence.distance(q) > 1.2:
                candidates.append(q)
        if candidates:
            q = min(candidates, key=loc.distance)
            yaw = math.degrees(math.atan2(loc.x-q.x, q.y-loc.y))
            index[name] = [name, rnd(q.x), rnd(q.y), round(yaw, 1), bid]
    return list(index.values())


def frontages(survey, legacy, rows, previous, wall, walk, push):
    # Index old shells only where the first street pass did not reach them.
    dressed = {a[0] for t in previous.values() for a in t['a']}
    for idx, b in enumerate(legacy+rows):
        if not b[9] or b[1] in (5, 8, 9, 14, 17) or b[3]-b[2] < 3.6:
            continue
        if idx < len(legacy) and (idx in dressed or not survey.context.intersects(polygon(b[7]))):
            continue
        ref = -1-idx if idx < len(legacy) else idx-len(legacy)
        ring = np.asarray(b[7][0]).reshape(-1, 2)
        choices = []
        for a, c in zip(ring, np.roll(ring, -1, axis=0)):
            dx, dz = c-a
            length = math.hypot(dx, dz)
            if length < 3.2:
                continue
            x, z = (a+c)*.5
            if survey.yard.contains(Point(x, z)):
                continue
            nx, nz = dz/length, -dx/length
            start = Point(x+nx*.43, z+nz*.43)
            for d in (1., 2.4, 4., 6., 8.5, 11.):
                q = Point(x+d*nx, z+d*nz)
                if not walk.contains(q):
                    continue
                if not close(wall, LineString([start, q]), .21):
                    # Favor a long, visible facade over a short side return.
                    choices.append((d-min(2.8, .13*length), -length,
                                    [ref, *c.tolist(), *a.tolist(), d]))
                break
        selected = []
        for _, _, f in sorted(choices):
            # Do not put a pair of doors on little adjacent segments of the
            # same facade. Retail and long corner buildings may face two streets.
            angle = math.atan2(f[3]-f[1], f[4]-f[2])
            if any(abs(math.cos(angle-a)) > .63 for a in selected):
                continue
            push('a', (f[1]+f[3])/2, (f[2]+f[4])/2, f)
            selected.append(angle)
            if len(selected) == (2 if b[6] or b[1] in (2, 3, 4, 11) else 1):
                break


def forestry(survey, wall, walk, road, terrain):
    prior = survey.unpack('trees')
    old = STRtree([Point(*a[:2]) for a in prior])
    trees, seen = [], set()
    for g, p in survey.features('trees'):
        if p['tpstructure'] != 'Full' or p['tpcondition'] == 'Dead':
            continue
        if not survey.context.contains(g) or survey.extent.contains(g) or close(wall, g, .29):
            continue
        x, z = g.coords[0]
        key = (rnd(x), rnd(z))
        if key in seen or terrain(x, z) < .15 or close(old, g, .45) or road.contains(g):
            continue
        if fence.distance(g) < .37:
            continue
        seen.add(key)
        dbh = min(55, max(2.4, float(p['dbh'] or 6)))
        evergreen = {'Pinus': 1, 'Picea': 1, 'Cedrus': 1, 'Juniperus': 2, 'Thuja': 2, 'Ilex': 3}
        species = evergreen.get((p['genusspecies'] or '').split(' ')[0], 0)
        trees.append([*key, round(dbh, 1), species, int(walk.contains(g)), int(p['objectid']) % 10733])
    return trees, STRtree([Point(*a[:2]) for a in prior+trees])


def curbs(survey, walk, road, woody, previous, terrain, push):
    # Split each curb at surveyed DOT ramps, using the same two-sided normal
    # test and panel layout as scripts/ramps.py.
    edges = walk.boundary.intersection(road.buffer(.22, quad_segs=2))
    edges = edges.intersection(survey.context).difference(survey.extent).simplify(.17)
    segments = [shapely.segmentize(g, 4.7) for g in lines(edges) if g.length > .5]
    curblines = STRtree(segments)
    old = {r[0] for t in previous.values() for r in t.get('u', [])}
    cuts, panels = defaultdict(list), []
    occupied = defaultdict(list)
    for p, attr in sorted(survey.supplementary('ramps'), key=lambda q: int(q[1]['rampid'])):
        ident = int(attr['rampid'])
        if ident in old or not survey.context.contains(p) or survey.extent.contains(p):
            continue
        line = segments[curblines.nearest(p)]
        if p.distance(line) > 2.2 or line.length < 1.4:
            continue
        u = line.project(p)
        pos = np.array(line.interpolate(u).coords[0])
        vec = np.array(line.interpolate(min(u+.69, line.length)).coords[0]) - np.array(line.interpolate(max(0, u-.69)).coords[0])
        if np.linalg.norm(vec) < .49:
            continue
        vec /= np.linalg.norm(vec)
        normal = np.array([-vec[1], vec[0]])
        if not walk.contains(Point(pos+.66*normal)):
            normal, vec = -normal, -vec
        if not walk.contains(Point(pos+.66*normal)) or not road.contains(Point(pos-.45*normal)):
            continue
        width = float(attr['ramp_width'] or 0)*.0254
        width = min(width, 2.36) if .79 < width < 3.12 else 1.31
        while width > .91:
            panel = Polygon([pos+vec*a*width+normal*b for a,b in
                             [(-.5, .115), (.5, .115), (.5, .82), (-.5, .82)]])
            if walk.covers(panel):
                break
            width -= .12
        if width <= .91 or close(woody, panel, .18):
            continue
        x, z = pos
        i, j = math.floor(x/3), math.floor(z/3)
        if any(panel.intersects(g) for a in range(i-1, i+2) for b in range(j-1, j+2)
               for g in occupied.get((a, b), [])):
            continue
        if max(abs(terrain(x, z)-terrain(*q)) for q in panel.exterior.coords) > .234:
            continue
        occupied[i, j].append(panel)
        panels.append(panel)
        warning = int(attr['dws_conditions'] in ('Good Condition', 'Defective'))
        push('u', x, z, [ident, rnd(x), rnd(z), round(vec[0], 5), round(vec[1], 5), rnd(width), warning])
        cut = Point(pos).buffer(width*.5+.025, quad_segs=8)
        for idx in curblines.query(cut, predicate='intersects'):
            cuts[idx].append(cut)
    for idx, line in enumerate(segments):
        if idx in cuts:
            line = line.difference(shapely.union_all(cuts[idx]))
        for part in lines(line):
            push('c', *part.centroid.coords[0], xy(part))
    return STRtree(panels)


def bike_lanes(survey):
    bikes = [(g, p) for g,p in survey.supplementary('bikes')
             if p['status'] == 'Current' and p['onoffst'] == 'ON' and not p['ret_date']]
    index = STRtree([g for g,p in bikes])

    def codes(mid, label, dx, dz):
        pair = [0, 0]
        if label in greenway:
            # wallaboutGreenway.ts draws the two-way path on the Yard side.
            # Preserve one protected lane on the waterfront north of Clymer.
            if label == 'KENT AVE' and mid.y <= -1473:
                pair[0 if dz < 0 else 1] = 3
            return pair
        for i in index.query(mid, predicate='dwithin', distance=6.25):
            g, p = bikes[i]
            if norm(label) != norm(p['street']):
                continue
            piece = min(lines(g), key=mid.distance)
            t = piece.project(mid)
            start, end = piece.interpolate(max(0, t-6)), piece.interpolate(t+6)
            dot = dx*(end.x-start.x)+dz*(end.y-start.y)
            if abs(dot) < .75*start.distance(end):
                continue
            for n, key in enumerate(('tf_facilit', 'ft_facilit')):
                side = n if dot > 0 else 1-n
                pair[side] = max(pair[side], bikeType(p[key]))
        return pair
    return codes


def road_segments(survey, old, road, walk, atlas):
    # The old atlas stores entire lines that intersect the old boundary.
    # Drawing those again creates competing labels in an otherwise shared tile.
    prior = {tuple(r[1]) for r in survey.unpack('atlas')['roads']}
    prior_ids = {r[9] for t in old.values() for r in t['r']}
    crosses = set()
    for g, p in survey.features('streets'):
        label = p['stname_label'] or p['full_street_name'] or ''
        kind = p['rw_type']
        pid = int(p['physicalid'])
        for line in lines(g):
            if not survey.context.intersects(line) or survey.yard.contains(line):
                continue
            path = xy(line.simplify(.6))
            if kind in ('1', '2', '3', '4', '6', '9', '14') and tuple(path) not in prior:
                atlas.append([label, path, kind, int(p['streetwidth'] or 0)])
                prior.add(tuple(path))
            if kind != '1' or p['nonped'] or pid in prior_ids or line.length < 13:
                continue
            if p['carto_display_level'] not in ('10', '13', None) and label not in at_grade:
                continue
            lanes = int(p['number_travel_lanes'] or 1)
            total = int(p['number_total_lanes'] or lanes)
            direction = {'FT': 1, 'TF': -1}.get(p['trafdir'], 0)
            points = list(line.simplify(.8).coords)
            for a, b in zip(points, points[1:]):
                length = math.dist(a, b)
                if length < 10:
                    continue
                dx, dz = (b[0]-a[0])/length, (b[1]-a[1])/length

                def at(s, t=0):
                    return Point(a[0]+dx*s-dz*t, a[1]+dz*s+dx*t)

                mid = at(length/2)
                if not road.contains(mid) or survey.yard.contains(mid) or not survey.context.contains(mid):
                    continue
                span = LineString([at(length/2, -21), at(length/2, 21)])
                crossing = next((l for l in lines(span.intersection(road)) if l.distance(mid) < .01), None)
                if crossing is None:
                    continue
                left, right = sorted((q[1]-a[1])*dx-(q[0]-a[0])*dz
                                     for q in (crossing.coords[0], crossing.coords[-1]))
                if not 3.5 < right-left < 35 or max(abs(left), abs(right)) > 20.99:
                    continue
                major = int(lanes >= 2 or right-left > 11.5)
                pad = 9.1 if major else 7.55
                flags = []
                for end, s in enumerate([pad, length-pad]):
                    centre = at(s, (left+right)/2)
                    key = (round(centre.x/4), round(centre.y/4))
                    ok = (length > 28 and key not in crosses and (b == points[-1] if end else a == points[0])
                          and all(road.contains(at(s, t)) for t in (left+.75, right-.75))
                          and walk.intersects(centre.buffer(10, quad_segs=3)))
                    if ok:
                        crosses.add(key)
                    flags.append(int(ok))
                row = [rnd(a[0]), rnd(a[1]), rnd(b[0]), rnd(b[1]), rnd(left), rnd(right),
                       lanes, direction, major, pid, label, *flags]
                yield row, length, dx, dz, mid, total, at


def dress_road(survey, old, road, walk, woody, wall, panels, terrain, push):
    # Reserve nearby pre-existing props and deduplicate across intersections.
    occupied = defaultdict(list)

    def reserve(q, radius, *, force=False):
        x, z = q.coords[0]
        i, j = math.floor(x/8), math.floor(z/8)
        if not force:
            for a in range(i-1, i+2):
                for b in range(j-1, j+2):
                    for u,v,r in occupied.get((a,b), []):
                        if (u-x)**2+(v-z)**2 < (radius+r)**2:
                            return False
        occupied[i,j].append((x, z, radius))
        return True

    for t in old.values():
        for k, col, r in [('f', 1, .85), ('v', 0, 2.6), ('p', 0, .55)]:
            for item in t[k]:
                if survey.reservation(item[col], item[col+1]):
                    reserve(Point(*item[col:col+2]), r, force=True)

    def on_walk(q, clearance, trunk):
        return (walk.contains(q) and not road.contains(q) and not survey.yard.contains(q)
                and not close(wall, q, clearance) and not close(woody, q, trunk)
                and fence.distance(q) > .8 and not close(panels, q, .36)
                and terrain(q.x, q.y) > .15)

    codes = bike_lanes(survey)
    routes, lanes = [], {}
    for row, length, dx, dz, mid, total, at in road_segments(survey, old, road, walk, routes):
        push('r', mid.x, mid.y, row)
        left, right, n, way, major, pid, label = row[4:11]
        pair = codes(mid, label, dx, dz)
        if any(pair):
            lanes[str(pid)] = [0, *pair]
        if length < 25:
            continue
        rng = np.random.default_rng(pid)
        for side, bound, lane in [(-1, left, pair[0]), (1, right, pair[1])]:
            toward = round(math.atan2(side*dz, -side*dx), 4)
            for station in np.arange(12.5, length-10, 32):
                kind = 'signal' if station == 12.5 and (major or pid % 4 == 1) else 'lamp'
                if side < 0 and not major and kind == 'lamp' and label not in survey.busy:
                    continue
                for shift in (0, 1.4, -1.3, 2.7):
                    u = at(station+shift, bound+side*.8)
                    if on_walk(u, 1., 1.18) and reserve(u, 1.6):
                        push('f', u.x, u.y, [kind, rnd(u.x), rnd(u.y), toward, label])
                        break
                if pid % 2 == (side+1)//2:
                    q = at(station+4.5, bound+side*.76)
                    if on_walk(q, .55, .78) and reserve(q, .52):
                        push('f', q.x, q.y, ['hydrant', rnd(q.x), rnd(q.y), toward, ''])
            if length < 36:
                continue
            if total > n and not lane and label not in greenway:
                t = bound-side*1.34
                for s in np.arange(16+rng.uniform(0, 4), length-15, 7.2):
                    if rng.random() > .49:
                        continue
                    q = at(s, t)
                    footprint = Polygon([at(s+u, t+v) for u,v in
                                         [(-2.49, -1.17), (2.49, -1.17), (2.49, 1.17), (-2.49, 1.17)]])
                    if (not road.covers(footprint) or walk.intersects(footprint) or survey.yard.intersects(footprint)
                            or close(wall, footprint, .28) or not reserve(q, 2.7)):
                        continue
                    angle = math.atan2(dx, dz)+(0 if way == 1 or (not way and side > 0) else math.pi)
                    push('v', q.x, q.y, [rnd(q.x), rnd(q.y), round(angle, 4), int(rng.integers(8))])
            step = rng.uniform(10, 17) if label in survey.busy else rng.uniform(14, 24) if major else rng.uniform(23, 39)
            for s in np.arange(12+rng.uniform(0, 9), length-9, step):
                for d in (rng.uniform(1.35, 2.85), 1.38, 2.42):
                    q = at(s, bound+side*d)
                    if on_walk(q, 1., 1.09) and reserve(q, .56):
                        angle = math.atan2(dx, dz)+rng.normal(0, .14)+(math.pi if rng.random() < .5 else 0)
                        push('p', q.x, q.y, [rnd(q.x), rnd(q.y), round(angle, 4), int(rng.integers(10))])
                        break
    return routes, lanes


def streets(legacy, rows, terrain, walks, survey=north):
    parts = defaultdict(tile)

    def push(kind, x, z, row):
        i, j = chunk(x, z)
        parts[f'{i}_{j}'][kind].append(row)

    previous = survey.unpack('street')
    shells = [polygon(b[7]) for b in legacy+rows if b[9] and b[0] != 3426897]
    wall = STRtree(shells)
    road = shapely.union_all([g for g,p in survey.features('roads')
                              if p['sub_code'] != '350030' and survey.context.intersects(g)], grid_size=.01)
    walk = shapely.union_all(walks, grid_size=.01)
    shapely.prepare(road)
    shapely.prepare(walk)
    trees, canopy = forestry(survey, wall, walk, road, terrain)
    print('Trees', len(trees), flush=True)
    panels = curbs(survey, walk, road, canopy, previous, terrain, push)
    print('Curb ramps', len(panels.geometries), flush=True)
    routes, lanes = dress_road(survey, previous, road, walk, canopy, wall, panels, terrain, push)
    frontages(survey, legacy, rows, previous, wall, walk, push)
    addresses = approaches(survey, legacy, rows, walks, wall, terrain)
    parks = [geom(one.simplify(2)) for g,p in survey.features('parks')
             if survey.context.intersects(g) and not survey.extent.intersects(g) and g.area > 700
             for one in polygons(g)]
    print('Approaches', len(addresses), 'parks', len(parks), 'atlas lines', len(routes),
          'bike segments', len(lanes), {k: sum(len(t[k]) for t in parts.values()) for k in tile()}, flush=True)
    return dict(street=parts, trees=trees, addresses=addresses, roads=routes, parks=parks, lanes=lanes)
