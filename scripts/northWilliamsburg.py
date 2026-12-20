"""Offline Williamsburg walk and exterior controls. See docs/northWilliamsburg.md."""
import math
from affine import Affine
from rasterio.features import rasterize
from scipy.ndimage import distance_transform_edt
from skimage.graph import route_through_array
from geo import (cache, data, load, write, project, features, xz, np, shapely, Point,
                 Polygon, LineString, STRtree, enclosing_rectangle)
from east_boundary import unring

# NYC sidewalk-aligned fits to MTA's entrance points. Angle points from
# the sidewalk towards the back of the stair or the lift (chart convention).
fits = {
    'L10': [(2845.362,-2578.323,1.69), (2849.291,-2544.989,1.7),
            (2832.383,-2582.991,1.69), (2834.142,-2553.276,0)],
    'L11': [(3247.106,-2623.017,-3.012), (3250.35,-2604.332,.12),
            (3269.62,-2631.362,1.69), (3280.682,-2607.949,.13)],
    'L12': [(3555.418,-2336.093,.3), (3559.688,-2317.186,.14), (3560.188,-2347.103,1.94)],
    'L13': [(3624.992,-1858.833,.13)],
    'G29': [(2643.326,-2549.102,1.71), (2664.1,-2529.215,1.71),
            (2640.718,-2525.657,1.1), (2679.316,-2572.187,0),
            (2664.948,-2303.508,.12), (2700.174,-2307.059,.12), (2661.906,-2545.148,1.71)],
    'G30': [(2742.871,-1612.956,2.46), (2762.784,-1577.975,1.6),
            (2780.833,-1611.834,.15), (2783.08,-1569.348,1.6)]
}

def district(name):
    return project(next(f for f in load(cache/'all-neighborhoods.json')['features']
                        if f['properties']['name']==name and f['properties']['borough']=='brooklyn'
                        and f['properties']['kind']=='neighborhood')['geometry']).buffer(0)

def near(tree,g,r=0):
    return tree.query(g,predicate='dwithin',distance=r)

def station_data(area,walks,roads,blocks,trees):
    entrances, lifts, bodies, clear = [], [], [], []
    source = {}
    for row in load(cache/'subway.json'):
        stop = row['gtfs_stop_id']
        q = Point(xz(*row['entrance_georeference']['coordinates']))
        if stop in fits and area.contains(q):
            source.setdefault(stop,[]).append((q,row))
    for stop, controls in fits.items():
        for x,z,a in controls:
            q,row = min(source[stop], key=lambda s:s[0].distance(Point(x,z)))
            source[stop].remove((q,row))
            assert q.distance(Point(x,z))<3.25 and row['entry_allowed']=='YES'
            lift = row['entrance_type']=='Elevator'
            if lift:
                lifts.append(len(entrances))
            entrances.append([x,z,a,row['stop_name'],row['daytime_routes']])
            u = np.array([math.cos(a),-math.sin(a)])
            d = np.array([-u[1],u[0]])
            l,w = (1.35,1.14) if lift else (2.34,.94)
            body = Polygon([[x,z]+i*l*u+j*w*d for i,j in [(1,1),(-1,1),(-1,-1),(1,-1)]])
            arrival = Point([x,z]-4.9*u)
            assert area.covers(body) and area.covers(arrival)
            assert len(walks.query(arrival,predicate='within'))
            assert not len(near(roads,body)) and not len(near(blocks,body,.27))
            assert not len(near(trees,body,.57)) and not len(near(trees,arrival,.99))
            assert not len(near(blocks,arrival,.74))
            bodies.append(body)
            clear.append(np.round([[x,z]-5*u,[x,z]+l*u],3).tolist())
        assert not source[stop]
    for i,g in enumerate(bodies):
        for j,h in enumerate(bodies):
            if i!=j:
                assert h.distance(g)>1 and h.distance(LineString(clear[i]))>.6
    return entrances,lifts,bodies,clear

def courts(area):
    result = {}
    for g,p in features('fullwburg/parks'):
        system = p['system'] or ''
        if 'BSKTBALL' not in system or not g.within(area):
            continue
        rect = np.asarray(enclosing_rectangle(g).exterior.coords)
        vectors = np.diff(rect,axis=0)
        lengths = np.linalg.norm(vectors,axis=1)
        a = vectors[np.argmax(lengths)]
        if a[0]<0:
            a = -a
        result.setdefault(p['park_name'],[]).append(np.round(
            [*rect[:4].mean(axis=0),*a/np.linalg.norm(a),max(lengths),min(lengths)],4).tolist())
    assert sum(map(len,result.values()))==12
    return result

# Start at Bedford/N 7, take N 8 to Kent, turn at N 11, take Wythe to
# N 12, then Union to Metropolitan, Graham south and Montrose west.
controls = [(2135.5,-2972.7),(2124,-2981.5),(2173,-3044),(2066.5,-3130),(1947,-3228.5),(1849,-3307.5),
            (1890,-3385),(1942,-3446),(1996.5,-3512.5),(2106,-3423),(2157.5,-3465),
            (2267,-3374.5),(2376.5,-3285.5),(2494.5,-3189),(2569,-3131),(2572.5,-3089),
            (2595,-2935.5),(2617,-2774),(2626,-2701),(2636,-2667),(2640,-2573),
            (2701,-2573),(2834,-2573.5),(2974,-2588.5),(3113,-2605.5),(3253,-2624),
            (3262.5,-2537.5),(3282.5,-2380),(3303,-2217.5),(3325,-2055),(3332.5,-1982),
            (3354,-1823),(3280,-1813.5)]

def trace(walks,roads,blocks,obstacles,trees):
    route=[]
    fixed = STRtree(obstacles)
    for start,end in zip(controls,controls[1:]):
        region=LineString([start,end]).buffer(36).envelope
        l,t,r,b=region.bounds
        def mask(tree):
            shapes=tree.geometries[tree.query(region)]
            size=(int((b-t)*2),int((r-l)*2))
            if not len(shapes):
                return np.zeros(size,dtype=bool)
            return rasterize(shapes,out_shape=size,dtype='uint8',
                             transform=Affine(.5,0,l-.25,0,.5,t-.25)).astype(bool)
        sidewalk=mask(walks)
        paved=sidewalk|mask(roads)
        free=distance_transform_edt(~(mask(blocks)|mask(fixed)))*.5
        cost=np.where(sidewalk,1.,2.4)
        cost+=np.maximum(0,1.6-distance_transform_edt(sidewalk)*.5)**2*.27
        cost+=np.maximum(0,2.3-free)**2*3
        cost+=np.maximum(0,1.25-distance_transform_edt(~mask(trees))*.5)**2*2
        cost[(free<1.25)|~paved]=np.inf
        def index(p):
            return round((p[1]-t)*2),round((p[0]-l)*2)
        for p in (start,end):
            assert np.isfinite(cost[index(p)]),(p,free[index(p)],paved[index(p)])
        path,_=route_through_array(cost,index(start),index(end))
        points=list(LineString([(l+j*.5,t+i*.5) for i,j in path]).simplify(.6).coords)
        route.extend([start,*points[1:-1]])
    # Walk straight across Metropolitan after passing the Graham stair.
    # Routing each leg independently creates an unnecessary reversal from
    # the curb back towards the station. The final line is validated below.
    route.remove((3253,-2624))
    return np.round([*route,controls[-1]],2).tolist()

def viaduct(walks,roads,blocks,trees,route):
    # Sample both edges of the OTI structure, not roadbeds below it.
    deck=next(g for g,p in features('fullwburg/structures') if p['source_id']=='10230000072.0')
    guide=LineString([(2484.5,-2519),(2522.5,-2563),(2572,-2620),(2628,-2682),
                      (2700,-2754),(2810,-2857),(2941,-2963),(3056,-3065),(3175,-3158),
                      (3330,-3278),(3455,-3376),(3530,-3443),(3605,-3507),(3709,-3589)])
    section=[]
    # Shift bents to either side of crossings. Uniform spacing alone left
    # unsupported runs of up to 75 m. Some shoulders need asymmetrical legs.
    shift = {26:31, 76:70, 226:213, 251:244, 476:479, 626:617, 801:810,
             1051:1046, 1226:1236, 1401:1399, 1426:1437}
    for nominal in np.arange(1,guide.length,25):
        s = shift.get(nominal, nominal)
        a,b=[np.asarray(guide.interpolate(max(0,t)).coords[0]) for t in (s-24,s+24)]
        v=(b-a)/np.linalg.norm(b-a)
        d=np.array([-v[1],v[0]])
        x=np.array(guide.interpolate(s).coords[0])
        chord=LineString([x-50*d,x+50*d]).intersection(deck)
        assert 23<chord.length<37
        p,q=np.asarray(chord.coords)[[0,-1]]
        mid=(p+q)/2
        def safe(offset):
            point=Point(mid+d*offset)
            return point.distance(route)>2.5 and not any(
                len(near(tree,point,1.4)) for tree in [roads,walks,blocks,trees])
        # No piers through cross streets. Offset the bent at the narrow
        # shoulders. The long clear spans include Metropolitan and Union.
        pair=[] if nominal==1 else next(([i,j] for i,j in [(-7,7),(-6,6),(-7,4),(-4,6),(-4,4),(-9,6),
                                     (-6,4),(-3,5),(-3,9),(-9,0),(-7,2),(-3,4)]
                   if safe(i) and safe(j)),[])
        section.append(np.round([*p,*q,*pair],3).tolist())
    supported = [np.mean(np.reshape(r[:4],(2,2)),axis=0)
                 for i,r in enumerate(section) if i==0 or len(r)==6]
    assert max(np.linalg.norm(np.diff(supported,axis=0),axis=1))<40
    return section

# Walking eye, target and vertical angle. Reserve the sightline as well as
# the spawn so parked vans cannot conceal the destination.
views = {
    'Marsha P. Johnson State Park':(1852.3,-3306.2,1834.8,-3331,7),
    'Bushwick Inlet Park':(1930.5,-3407.9,1915.65,-3417.75,11),
    'Wythe Hotel':(2096,-3410,2105,-3429,24),
    'McCarren Park':(2642,-3169,2674,-3210,-2),
    'Meeker Avenue':(2620,-2717,2635,-2693,9),
    'Metropolitan Avenue':(2660,-2573,2661.91,-2545.15,1),
    'Graham Avenue':(3251.96,-2623.65,3249.43,-2623.32,0),
    'Most Holy Trinity':(3280,-1813.5,3276.18,-1791.74,37),
    'Bedford Playground':(1632,-1908,1635,-1931,-2),
    'Marcy Park South':(2099,-1814,2100,-1838,0),
    'Sternberg Park':(3008,-1670,3001,-1656,1),
    'Bushwick Playground':(3677,-1169,3657,-1181,1)
}

def main():
    city=shapely.union_all([project(f['geometry']).buffer(0) for f in load(cache/'bk-nta.json')['features']])
    old=unring(load(data/'eastWalks.json')['boundary'])
    south=district('South Williamsburg').intersection(city)
    north=district('Williamsburg').intersection(city)
    delta=north.difference(old.union(south))
    area=north.union(south).union(old)
    walks,roads,blocks,trees=[STRtree([g for g,p in features('fullwburg/'+name)
                                     if p.get('feature_code')!='2110'])
                              for name in ('walks','roads','buildings','trees')]
    entrances,lifts,bodies,clear=station_data(area,walks,roads,blocks,trees)
    route=trace(walks,roads,blocks,bodies,trees)
    line=LineString(route)
    assert old.contains(Point(route[0])) and delta.contains(Point(route[-1]))
    assert area.contains(line) and not len(near(blocks,line,.86))
    assert all(line.distance(body)>.8 for body in bodies)
    def along(tree):
        return shapely.union_all(tree.geometries[tree.query(line,predicate='intersects')])
    pavement=along(walks)
    missing=line.difference(pavement.union(along(roads)))
    print(f'{line.length:.1f} m, {line.intersection(pavement).length:.1f} m sidewalk, {missing.length:.2f} m off pavement, {len(route)} vertices')
    assert missing.length<.01,missing
    assert line.intersection(pavement).length>line.length*.89
    places={}
    for name,(x,z,a,b,pitch) in views.items():
        assert delta.contains(Point(x,z)) and not len(near(blocks,Point(x,z),1.2)),name
        ray=LineString([(x,z),(a,b)])
        visible=LineString([(x,z),ray.interpolate(.91,normalized=True)])
        assert not len(near(blocks,visible,.15)),name
        clear.append([[x,z],[a,b]])
        places[name]=[x,z,1.72,round(math.degrees(math.atan2(a-x,z-b)),2),pitch]
    clear.append([[1829.83,-3324.87],[1839.77,-3337.13]])
    write(data/'northWilliamsburg.json',dict(places=places,route=route,entrances=entrances,lifts=lifts,
                                             clear=clear,courts=courts(delta),
                                             meeker=viaduct(walks,roads,blocks,trees,line)))

if __name__=='__main__':
    main()
