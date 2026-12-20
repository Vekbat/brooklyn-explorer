"""Join the authored expansion and the shipped core. Find connected public walks."""
import json, zlib
from affine import Affine
from rasterio.features import rasterize
from scipy.ndimage import distance_transform_edt
from skimage.graph import route_through_array
from geo import data, out, load, write, np, shapely, Polygon, Point, LineString, features, STRtree, polygons

def pairs(flat):
    return np.asarray(flat).reshape(-1,2).tolist()

def polygon(rings):
    shell,*holes = map(pairs,rings)
    return Polygon(shell,holes)

def rings(poly):
    return [np.round(line.coords,2).reshape(-1).tolist() for line in (poly.exterior,*poly.interiors)]

plan = load(data/'williamsburg.json')
legacy = json.loads(zlib.decompress((out/'atlas.bin').read_bytes()))
fence = pairs(load(data/'yardFence.json'))
yard = Polygon([*fence,(1150,-1490),(800,-1460),(800,-790)])
# The surveyed block boundary cuts through the public plaza at Building 77.
# Extend only the walking and map rings to the actual returns on both sides.
forecourt = Polygon([*fence[:5],(1034,-756),(934,-761)])
wallabout = polygon(plan['zones']['Wallabout']).union(forecourt).difference(yard)
addition = polygon(plan['core']).union(forecourt).difference(yard)
old = shapely.union_all([polygon(p) for p in legacy['core']])
joined = old.union(addition)
assert joined.geom_type=='Polygon' and joined.is_valid
assert not joined.intersects(yard.buffer(-.01))
outward,returning = [pairs(plan[name]) for name in ('outward','returning')]
for route in (outward,returning):
    assert joined.covers(LineString(route))

def layer(key):
    return STRtree([g for prefix in ('','wburg/') for g,p in features(prefix+key)
                    if key!='buildings' or p['feature_code']!='2110'])

def main():
    walks,roads,blocks = map(layer,['walks','roads','buildings'])
    # Steer the camera away from trunks, fixtures and standing pedestrians.
    # These are soft constraints so a narrow sidewalk stays traversable.
    def pack(name):
        return json.loads(zlib.decompress((out/(name+'.bin')).read_bytes()))
    north_pack=pack('williamsburg')
    scenery=[row[:2] for row in pack('trees')+north_pack['trees']]
    for tile in [*pack('street').values(),*north_pack['street'].values()]:
        scenery.extend(row[1:3] for row in tile['f'])
        scenery.extend(row[:2] for row in tile['p'])
    objects=STRtree(shapely.points(scenery))
    def section(anchors):
        # Resolve short sections independently to bound memory at half-metre pitch.
        trace = []
        for start,end in zip(anchors,anchors[1:]):
            bounds=LineString([start,end]).buffer(42).envelope
            l,t,r,b=bounds.bounds
            l,t=np.floor([l,t])
            shape=(int((b-t)*2)+1,int((r-l)*2)+1)
            def mask(tree, extra=()):
                items=[*tree.geometries[tree.query(bounds)],*extra]
                return rasterize(items,out_shape=shape,transform=Affine(.5,0,l-.25,0,.5,t-.25),
                                 dtype='uint8',default_value=1).astype(bool)
            walk=mask(walks)
            clear=distance_transform_edt(~mask(blocks,[yard,Point(631.29,-87.68).buffer(7)]))*.5
            cost=np.where(walk,1+np.maximum(1.55-distance_transform_edt(walk)*.5,0)**2*.55,
                          np.where(mask(roads),3.5,11))
            cost+=np.maximum(2.5-clear,0)**2*4
            if len(objects.query(bounds)):
                cost+=np.maximum(1.1-distance_transform_edt(~mask(objects))*.5,0)**2*4
            cost[clear<=1.15]=np.inf
            def index(p):
                return (round((p[1]-t)*2),round((p[0]-l)*2))
            steps,_=route_through_array(cost,index(start),index(end))
            segment=LineString([(l+i*.5,t+j*.5) for j,i in steps]).simplify(.65)
            pts=list(segment.coords)
            pts[0],pts[-1]=start,end
            trace.extend(pts[:-1])
        return trace+[anchors[-1]]
    park=section([[646,-94],[729,-239],[777,-247],[1105,-231],[1060,-538],[1033.17,-760.87]])
    shared=section([outward[0],[1456,-729],[1712,-776],[1752,-960],[1721,-1047.5],[1522,-1256],[1343,-1469]])
    south=section([shared[-1],[1281,-1636],[1242,-1760],[1233,-2042],[1232,-2200],[1289.43,-2400.15]])
    waterfront=[[1264.58,-2410.89],[1241.09,-2456.09],[1200.85,-2470.05],[1254.89,-2627.01],
                [1310.66,-2790.78],[1351.28,-2776.68],[1382.75,-2815.51]]
    grand=section([[1427.32,-2800.43],[1705,-2671],[1827,-2617],[1980,-2804],[2135.5,-2972.7]])
    # Leave the NYCT stair clear on Bedford. Follow the building side of the
    # sidewalk instead of crossing the stair well on its long axis.
    def bedford_point(u,v):
        a=np.arctan2(61.48,50.19)
        return np.round([2134.83+np.cos(a)*u+np.sin(a)*v,
                         -2981.53-np.sin(a)*u+np.cos(a)*v],2).tolist()
    grand[-1:-1]=[bedford_point(-36,8.2),bedford_point(-19,8.2)]
    bedford=section([[1827,-2617],[1647,-2245],[1610,-2142],
                     [1561,-1839],[1617,-1722],shared[-1]])
    north=park[:-1]+shared[:-1]+south+waterfront+grand
    back=list(reversed(grand[grand.index([1827,-2617]):]))[:-1]+bedford[:-1]+shared[::-1]+park[-2::-1]
    for route in (north,back):
        line=LineString(route)
        print(round(line.length,1),'metres, off core',round(line.difference(joined).length,1),'m')
        assert line.distance(yard)>.4 and joined.covers(line)
    # A few points remain at fixed anchors or on simplified corners. Reserve
    # only those exact placements, leaving the rest of the street intact.
    both=shapely.union_all([LineString(north),LineString(back)])
    reserve=sorted(objects.query(both,predicate='dwithin',distance=.5))
    # Use the same pier as the terrain. Label the deck without extending
    # the walking limit across the surrounding water.
    pier, = [part for g,p in features('wburg/pier') if p['source_id']=='19280000172.0'
             for part in polygons(g)]
    write(data/'northWalks.json',dict(boundary=rings(joined),wallabout=rings(wallabout),pier=rings(pier),
                                     routes=[north,back],park=park,
                                     reserved=[scenery[i] for i in reserve]))
    print(round(joined.area/1e6,3),'km²')

if __name__=='__main__':
    main()
