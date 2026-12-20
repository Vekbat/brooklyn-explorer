"""Trace the three eastern walks at half-metre pitch, avoiding mapped walls."""
from geo import data, features, load, write, np, shapely, Polygon, LineString, STRtree, box
from affine import Affine
from rasterio.features import rasterize
from scipy.ndimage import distance_transform_edt
from skimage.graph import route_through_array

def layer(name):
    return STRtree([g for prefix in ('','wburg/','east/') for g,p in features(prefix+name)
                    if name!='buildings' or p['feature_code']!='2110'])

def main():
    walks,roads,blocks=map(layer,['walks','roads','buildings'])
    access=load(data/'yardAccess.json')
    # Keep the guided walks on the street side of the fences. Players can
    # leave them freely at any of the gates.
    fence=Polygon(np.asarray(load(data/'yardFence.json')).reshape(-1,2))
    obstacles=[Polygon(load(data/'kentLot.json')),fence]
    obstacles.extend(LineString([a,b]).buffer(.6) for a,b in [
        ((1952.72,-1353.81),(1924.42,-1387.45)),((1943.29,-1330.81),(1914.17,-1364.95))])
    def trace(anchors):
        result=[]
        for start,end in zip(anchors,anchors[1:]):
            line=LineString([start,end])
            region=line.buffer(44).envelope
            l,t,r,b=region.bounds
            def mask(tree,extra=()):
                geoms=[*tree.geometries[tree.query(region)],*extra]
                return rasterize(geoms,out_shape=(int((b-t)*2),int((r-l)*2)),dtype='uint8',
                                 transform=Affine(.5,0,l-.25,0,.5,t-.25)).astype(bool)
            free=distance_transform_edt(~mask(blocks,obstacles))*.5
            cost=np.where(mask(walks),1.,np.where(mask(roads),2.8,5.))
            cost+=np.maximum(0,2-free)**2*3
            cost[free<1.15]=np.inf
            def index(p):
                return round((p[1]-t)*2),round((p[0]-l)*2)
            try:
                path,_=route_through_array(cost,index(start),index(end))
            except ValueError as error:
                raise RuntimeError((start,end,free[index(start)],free[index(end)])) from error
            pts=list(LineString([(l+j*.5,t+i*.5) for i,j in path]).simplify(.58).coords)
            result.extend([start,*pts[1:-1]])
        # Two independently traced sections can double back to touch a
        # street-centre control point. Remove only unobstructed hairpins.
        smooth=[]
        for pt in [*result,anchors[-1]]:
            while len(smooth)>1:
                a,b=map(np.asarray,smooth[-2:])
                v=b-a
                d=pt-b
                if v@d>-.32*np.linalg.norm(v)*np.linalg.norm(d): break
                chord=LineString([a,pt])
                if chord.length>30 or len(blocks.query(chord,predicate='dwithin',distance=1.2)): break
                if any(chord.distance(g)<1.2 for g in obstacles): break
                smooth.pop()
            smooth.append(pt)
        return np.round(smooth,2).tolist()
    # Approach from inside Vinegar Hill across the former unassigned strip.
    navy=trace([[162,-1397],[154,-1248],[152,-1213],[174,-1169],[188,-1142],[210,-1083],access['route'][0]])
    south=trace([access['route'][-1],[1519,-1256],[1721,-1047],[1788,-996],[1856,-944],
                 [1914,-903],[1927,-830],[2187,-891],[2153,-1089],[1948,-1338],[1920,-1374],
                 [1785,-1532],[1620,-1719],[1560,-1829],[1442,-1805],[1409,-1537],access['route'][-1]])
    hill=trace([[1271,806],[1354,830],[1303,496],[1278,334],[1254,171],[1219,-62],
                [1471,-98],[1520,-106],[1511,-171],[1456,-260],[1478.54,-287.96],[1199,-237],[1144,-555],[1113,-749]])
    print([round(LineString(r).length) for r in [navy,south,hill]])
    write(data/'eastRoutes.json',dict(navy=navy,south=south,hill=hill))

if __name__=='__main__':
    main()
