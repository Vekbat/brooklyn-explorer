"""Check the public streets, paths, tile extents and shipped ground samples."""
import numpy as np
import shapely
from PIL import Image

from geo import LineString, box, data, features, load, out
from wburg_ground import tiles
from wburg_terrain import district, WilliamsburgTerrain


def main():
    h = WilliamsburgTerrain()
    plan = load(data/'williamsburg.json')
    walks = load(data/'northWalks.json')
    expansion = load(data/'wburg-ground.json')
    old = {tuple(t) for t in load(out/'sectors.json')}
    new = {tuple(t) for t in expansion['tiles']}
    assert not old & new and new == set(tiles())-old
    detail = shapely.union_all([box(i*256-128, j*256-128, i*256+128, j*256+128) for i, j in new | old])
    assert detail.covers(district().buffer(365))
    for i, j in tiles():
        key = f'{i}_{j}'
        mask = 'wburg-'+key if key in expansion['revised'] else key
        for filename, mode in [(key+'.webp', 'RGB'), (mask+'.png', 'RGBA')]:
            with Image.open(out/'ground'/filename) as im:
                im.load()
                assert im.size == (1024, 1024) and im.mode == mode, filename
    print(len(new), 'new pairs,', len(expansion['revised']), 'updated masks')

    def audit(name, lines):
        length = peak = count = 0
        for line in lines:
            for g in shapely.get_parts(line):
                if g.length < .01:
                    continue
                coords = np.array(shapely.segmentize(g, .20).coords)
                heights = np.array([h(x, z) for x, z in coords])
                delta = np.abs(np.diff(heights))
                assert heights.min() > .12, (name, coords[heights.argmin()])
                assert delta.max() <= .160001, (name, coords[delta.argmax()], delta.max())
                assert detail.covers(g)
                length += g.length
                peak = max(peak, delta.max())
                count += len(delta)
        assert count > 0
        print(f'{name}: {length:.1f} m, {count} steps, max {peak*100:.2f} cm per 20 cm')

    for key in ('outward', 'returning'):
        audit(key, [LineString(np.array(plan[key]).reshape(-1, 2))])
    audit('Actual walks', [LineString(route) for route in walks['routes']])
    # Ground streets and paths only. The separate bridge and ferry routes
    # have no walkable ground at their mid-river centreline samples.
    area = district().buffer(28)
    audit('Ground streets and paths', [g.intersection(area) for g, p in features('wburg/streets')
                                       if not p['nonped'] and p['rw_type'] in ('1','6','10','13')
                                       and g.intersects(area)])
    for x in range(2156, 2189):
        assert 12.2 <= h(x, -1914) <= 12.8
    c, s = np.cos(.334), np.sin(.334)
    for u in [-78, -74, -68]:
        audit('Domino promenade', [LineString([(1324.8+u*c-v*s, -2602.75+u*s+v*c)
                                               for v in [-210, 169]])])


if __name__ == '__main__':
    main()
