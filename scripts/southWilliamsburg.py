"""Fit South Williamsburg scenery to the city's local survey. See docs/southWilliamsburg.md."""
import argparse
import math
from affine import Affine
from rasterio.features import rasterize
from scipy.ndimage import distance_transform_edt
from skimage.graph import route_through_array
from geo import cache, data, load, features, write, np, shapely, xz, STRtree, Polygon, Point, LineString, box

def layer(name):
    return features('fullwburg/' + name)

def distance(tree, geom):
    return geom.distance(tree.geometries[tree.nearest(geom)])

def entries(roads, walls, walks):
    # MTA's reference points lie near the mouths. Shift perpendicular to
    # Broadway to fit both stringers and a 4.9 m station-search approach.
    offsets = {2414: (0, 1.44), 2422: (0, .18), 2567: (0, -1.12), 2597: (2.75, .54),
               2930: (0, .48), 2940: (0, .36), 3076: (0, .3), 3080: (0, .3)}
    result, clear = [], []
    for p in load(cache/'subway.json'):
        stop = p['gtfs_stop_id']
        if stop not in ('M12','M13','M14'):
            continue
        q = np.array(xz(*p['entrance_georeference']['coordinates']))
        if stop=='M12':
            # The north Flushing Avenue stair is the only M12 entrance
            # inside the boundary. Ascend west along the curb to Broadway.
            if np.linalg.norm(q-[3490.53,-1096.74])>1:
                continue
            yaw = .285-math.pi
        else:
            hewes = stop=='M14'
            yaw = -math.atan(.4475 if hewes else .735) + (math.pi if q[0] > (2500 if hewes else 3000) else 0)
        assert p['entry_allowed']=='YES' and p['entrance_type']=='Stair'
        u = np.array([math.cos(yaw), -math.sin(yaw)])
        v = np.array([-u[1], u[0]])
        if stop=='M12':
            m = np.array([3490.53,-1096.74])
        else:
            shift, width = offsets[round(q[0])]
            m = np.round(q+u*shift+v*width, 2)
        body = Polygon([m+u*a+v*b for a,b in [(-.13,-1.04),(10.5,-1.04),(10.5,1.04),(-.13,1.04)]])
        arrival = Point(m-4.9*u)
        for g in [body,arrival]:
            assert distance(walls,g)>.52 and distance(roads,g)>.08, (m, g, distance(roads,g), distance(walls,g))
        # Lindsay Triangle is mapped as a park, without a walk polygon.
        assert round(q[0])==2930 or distance(walks,arrival)==0
        result.append([*m,round(yaw,7),p['stop_name'],p['daytime_routes']])
        for d in [-.82,0,.82]:
            clear.append(np.round([m-5.45*u+d*v,m+10.8*u+d*v],2).tolist())
    assert len(result)==9
    return sorted(result),clear

def trace(walks,roads,walls,rails):
    # A shared point on the existing Bedford loop, Taylor and Lee, Middleton
    # Street, Union and Harrison, Bartlett, Throop and Broadway.
    via = [[1675.03,-1647.47],[1763,-1714],[1826,-1767],[1946,-1627],
           [2011,-1551],[2092,-1456],[2247,-1275],[2348,-1155],
           [2399,-1091],
           [2578,-1223],[2723,-1345],[2776,-1329],[2794,-1307],
           [2846,-1246],[3002,-1063],[3114,-1144],[3147,-1173],
           [3109,-1255],[3055,-1316],[3097,-1358]]
    # Avoid the curb lane between crossings. Each section is solved at
    # quarter-metre pitch, then pulled taut on continuous pavement.
    barriers = STRtree([*walls.geometries, *(LineString(r).buffer(.23) for r in rails)])
    route = []
    for start,end in zip(via,via[1:]):
        l,t,r,b = LineString([start,end]).buffer(22).envelope.bounds
        area = box(l,t,r,b)
        def mask(tree):
            shapes = list(tree.geometries[tree.query(area)])
            return rasterize(shapes, out_shape=(round((b-t)*4),round((r-l)*4)),
                             transform=Affine(.25,0,l-.125,0,.25,t-.125), dtype='uint8').astype(bool)
        def index(q):
            return round((q[1]-t)*4),round((q[0]-l)*4)
        walk = mask(walks)
        room = distance_transform_edt(~mask(barriers))*.25
        cost = np.where(walk,1.,np.where(mask(roads),2.55,4.))
        cost += np.maximum(0,1.6-room)**2*4 + np.maximum(0,.85-distance_transform_edt(walk)*.25)*walk*.32
        cost[room<1.05] = np.inf
        try:
            path,_ = route_through_array(cost,index(start),index(end))
        except ValueError as e:
            raise ValueError((start,end,room[index(start)],room[index(end)])) from e
        line = LineString([(l+j*.25,t+i*.25) for i,j in path]).simplify(.56)
        route.extend([start,*line.coords[1:-1]])
    route.append(via[-1])
    smooth = []
    for q in route:
        while len(smooth)>1:
            a,b = map(np.array,smooth[-2:])
            u,v = b-a,q-b
            chord = LineString([a,q])
            if u@v>-.18*np.linalg.norm(u)*np.linalg.norm(v) or chord.length>22 or distance(barriers,chord)<1.1:
                break
            smooth.pop()
        smooth.append(q)
    result = np.round(smooth,2).tolist()
    line = LineString(result)
    assert line.is_simple and distance(barriers,line)>.78, (line.is_simple,distance(barriers,line))
    return result


def elevated(clear, walls, route):
    # Connect the exact last rail joint in williamsburgBridge.ts. Chords
    # follow Broadway's main carriageway, excluding the Division slip.
    a = math.atan(.4475)
    start = [2120+288*math.cos(a)-1.4*math.sin(a), -1937+288*math.sin(a)+1.4*math.cos(a)]
    streets = {int(p['physicalid']):shapely.get_parts(g)[0] for g,p in layer('streets') if p['full_street_name']=='BROADWAY'}
    nodes = [start,*[list(streets[i].coords[-1]) for i in (43958,43961,43963,43976,43978,43980)]]
    # A short stretch of context over the station junction. No change to
    # the playable boundary.
    nodes.append(list(streets[43981].interpolate(28).coords[0]))
    crossings = [Point(g.coords[-1]) for i,g in streets.items() if i!=43954]
    keep = [LineString(x) for x in clear] + [LineString(route)]
    result = []
    for p,q in zip(nodes,nodes[1:]):
        chord = LineString([p,q])
        u = (np.array(q)-p)/chord.length
        v = np.array([-u[1],u[0]])
        supports = []
        for s in np.arange(8,chord.length-3,21):
            for shift in (0,3,-3,6,-6,9,-9):
                t = s+shift
                if t<3 or t>chord.length-3 or (supports and t-supports[-1]<11):
                    continue
                ctr = p + u*t
                if min(c.distance(Point(ctr)) for c in crossings)<9:
                    continue
                feet = [Point(ctr+v*offset) for offset in (-5.25,5.25)]
                if any(distance(walls,g)<1 or any(g.distance(k)<2.15 for k in keep) for g in feet):
                    continue
                supports.append(int(t))
                for g in feet:
                    clear.append(np.round([g.coords[0]-.55*u,g.coords[0]+.55*u],2).tolist())
                break
        result.append([*np.round(p,4),*np.round(q,4),*supports])
    return result

# View, aim point and vertical angle. Keep the sightline clear of generic
# objects for the first metres, without emptying an entire block.
views = {
    'Roebling Playground': [1763,-1709,1783,-1700,3],
    'Lee Avenue': [1946,-1627,1961,-1635,10],
    'Lee Avenue crossing': [2000,-1562,2027,-1535,2],
    'Middleton Playground': [2353,-1055,2357,-1088,2],
    'Hewes Street': [2513,-1747,2478,-1760,16],
    'De Hostos Playground': [2829,-1268,2851,-1311,1],
    'Lindsay Triangle': [2916,-1480,2947,-1471,13],
    'Bartlett Playground': [3119,-1142,3117,-1102,2]
}

def validate(result, roads, walks, walls):
    line = LineString(result['route'])
    def coverage(tree):
        return shapely.union_all(tree.geometries[tree.query(line)])
    on_walk = coverage(walks)
    assert line.difference(on_walk.union(coverage(roads))).is_empty
    assert on_walk.intersection(line).length > .87*line.length
    assert max(g.length for g in shapely.get_parts(line.difference(on_walk))) < 18
    assert distance(walls,line) > 1
    # Both sides of Lee and Division are the actual surveyed deck edges.
    decks = {p['source_id']:g for g,p in layer('structures')}
    for i,edge in enumerate(result['rails']):
        deck = decks[f'192300000{21+i//2}.0']
        assert deck.boundary.buffer(.09).covers(LineString(edge))
    # The nine custom exterior addresses follow OTI identifiers, not
    # guessed storefront order or the PLUTO primary address of a tax lot.
    points = {(p['house_number'],int(p['bin'])) for _,p in layer('addresses')
              if p['full_street_name']=='LEE AVE' and p.get('bin')}
    assert all((str(63+2*i),3060077-i) in points for i in range(9))
    for name,point in result['places'].items():
        if name.endswith('Playground') or name=='Lindsay Triangle':
            park = [g for g,p in layer('parks') if p['park_name']==name]
            assert min(g.distance(Point(point[:2])) for g in park)<4
    print(f'{line.length:.1f} m, sidewalks {line.intersection(on_walk).length:.1f} m, '
          f'minimum building clearance {distance(walls,line):.2f} m')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='verify the bundled data without overwriting it')
    args = parser.parse_args()
    roads,walks,walls = [STRtree([g for g,p in layer(k) if p.get('feature_code')!='2110'])
                         for k in ('roads','walks','buildings')]
    stairs,clear = entries(roads,walls,walks)
    # Edges of NYC DOT structures 21 and 22 facing the trench.
    rails = [[[2003.04,-1556.71],[2024.85,-1530.88]],[[2011.82,-1576.49],[2033.63,-1550.34]],
             [[2097.15,-1772.69],[2117.40,-1748.13]],[[2113.54,-1810.30],[2143.04,-1807.66]]]
    route = trace(walks,roads,walls,rails)
    axis = elevated(clear,walls,route)
    places = {}
    for name,(x,z,X,Z,pitch) in views.items():
        assert distance(walks,Point(x,z))==0 and distance(walls,LineString([(x,z),(X,Z)]))>1
        places[name] = [x,z,1.72,round(math.degrees(math.atan2(X-x,z-Z)),2),pitch]
        clear.append([[x,z],[x+(X-x)*.3,z+(Z-z)*.3]])
    result = dict(route=route,entrances=stairs,clear=clear+rails,rails=rails,axis=axis,places=places)
    validate(result,roads,walks,walls)
    path = data/'southWilliamsburg.json'
    if args.check:
        assert result==load(path), 'survey differs from the bundled route or station controls'
    else:
        write(path,result)

if __name__=='__main__':
    main()
