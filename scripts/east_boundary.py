"""Dissolve the new districts into the existing survey, keeping current labels."""
from geo import data, cache, load, project, write, polygons, Polygon, shapely, np

def unring(rings):
    shell, *holes = [np.asarray(r).reshape(-1, 2) for r in rings]
    return Polygon(shell, holes)

def rings(p):
    return [np.round(r.coords, 3).reshape(-1).tolist() for r in [p.exterior, *p.interiors]]

def district(file, field, name):
    f = next(f for f in load(cache/file)['features'] if f['properties'][field] == name)
    return project(f['geometry']).buffer(0)

def main():
    old = unring(load(data/'northWalks.json')['boundary'])
    # Flushing east to Bedford, then northwest to the existing BQE edge.
    wedge = Polygon([(1759.93,-794.85),(1783.20,-799.72),(1854.81,-815.05),
                     (1926.99,-830.26),(1996.35,-844.91),(2040.07,-854.14),
                     (2116.08,-870.02),(2195.47,-887.15),(2182.97,-968.65),
                     (2178.07,-1001.02),(2167.46,-1050.30),(2158.40,-1092.43),
                     (2106.55,-1156.32),(2054.25,-1217.88),(1999.83,-1281.73),
                     (1962.02,-1326.71),(1845,-1064),(1830,-1030),(1803,-940)])
    zones = {'Brooklyn Navy Yard':district('bk-nta.json','ntaname','Brooklyn Navy Yard'),
             'Clinton Hill':district('all-neighborhoods.json','name','Clinton Hill'),
             'South Williamsburg':wedge}
    joined = old
    result = {}
    for name, geom in zones.items():
        pieces = [p for p in polygons(geom.difference(joined)) if p.area>10]
        result[name] = [rings(p) for p in pieces]
        joined = joined.union(geom)
    # The two source maps disagree at Navy and Hudson. Carry the street grid
    # through that enclosed block instead of creating a new invisible wall.
    main_area = max(polygons(joined),key=lambda p:p.area)
    patches = [Polygon(h) for h in main_area.interiors if Polygon(h).area>100]
    assert len(patches)==1 and 8700 < patches[0].area < 8900
    result['Vinegar Hill'] = [rings(patches[0])]
    boundary = Polygon(main_area.exterior).simplify(.04,preserve_topology=True)
    assert boundary.is_valid and 9.52e6 < boundary.area < 9.54e6
    assert boundary.buffer(.1).covers(old)
    print(round(boundary.area), {k:round(sum(unring(p).area for p in v)) for k,v in result.items()})
    write(data/'eastWalks.json',dict(boundary=rings(boundary),zones=result))

if __name__=='__main__':
    main()
