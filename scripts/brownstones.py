"""Rebuild the Cobble Hill Park and Pacific Street survey controls.

Use the cached planimetrics, model, walk, LiDAR and terrain inputs prepared by
the city pipeline. New source geometry must be reviewed before updating.
"""
from geo import *
import zlib

park=next(g for g,p in features('parks') if p['parknum']=='B326')
walk=next(g for g,p in features('walks') if p['source_id']=='21380000627.0')
walk=max(polygons(walk),key=lambda p:p.area)
assert len(walk.interiors)==2
lawn,bed=sorted((Polygon(g) for g in walk.interiors),key=lambda p:-p.area)
assert 410<lawn.area<417 and 22<bed.area<26 and park.intersection(walk).area>697
c,s=math.cos(math.pi/8),math.sin(math.pi/8)
axes=np.array([[c,s],[-s,c]])
o=np.array(lawn.centroid.coords[0])
def world(u,v):return o+[u,v]@axes
def local(p):return (np.array(p)-o)@axes.T

def plate(vertices):
 return Polygon([world(x,z) for x,z in vertices]).buffer(1.28,quad_segs=3,join_style='round').buffer(-1.28,quad_segs=3,join_style='round')
# City walk geometry defines both entrances, the large turf opening and
# the garden beside Clinton. Fill the western play court from the orthophoto.
play=plate([(-31.05,-2.56),(-32.67,-3.5),(-34.3,-6.25),(-37.05,-8.09),(-39.66,-8.6),(-43.72,-7.4),(-46.71,-3.52),(-46.58,4.43),(-44.93,7.29),(-41.52,9.36),(-37.56,9.51),(-33.2,7.15),(-31.04,4.31),(-30.1,1)])
play=play.buffer(.73,quad_segs=5).buffer(-.73,quad_segs=5)
trees=[Point(*a[:2]) for a in load(cache/'tree-model.json') if park.distance(Point(*a[:2]))<.1]
treeCut=shapely.union_all([p.buffer(.64,quad_segs=5) for p in trees])
# This little circular planting is visible in LPC's south gate photograph.
island=Point(*world(-25.18,.66)).buffer(1.17,quad_segs=9)
brick=walk.difference(island).difference(treeCut)
play=play.difference(brick).difference(treeCut)
# Match the two triangles of each 2 m terrain square, so that centimeter-scale
# elevations in the pavers never intersect the turf on the central mound.
def tris(g):
 x,z,u,v=g.bounds
 xx,zz=np.meshgrid(np.arange(math.floor(x/2)*2,u,2),np.arange(math.floor(z/2)*2,v,2))
 q=np.stack([xx.ravel(),zz.ravel()],axis=1)[:,None,:]
 cells=shapely.polygons(np.concatenate((q+[[0,0],[2,0],[0,2]],q+[[2,2],[0,2],[2,0]])))
 shapely.prepare(g)
 tile=shapely.intersection(cells[shapely.intersects(g,cells)],g)
 parts=shapely.get_parts(shapely.constrained_delaunay_triangles(tile))
 xy=np.rint(shapely.get_coordinates(parts).reshape(-1,4,2)[:,:3]*100).astype('i')
 uv=xy[:,1:]-xy[:,:1]
 scale=uv[:,0,0]*uv[:,1,1]-uv[:,0,1]*uv[:,1,0]
 xy=xy[abs(scale)>1]
 flip=scale[abs(scale)>1]>0
 xy[flip]=xy[flip][:,::-1]
 assert abs(np.sum(abs(scale[abs(scale)>1]))/20000.-g.area)<.45
 verts,indices=np.unique(xy.reshape((-1,2)),axis=0,return_inverse=True)
 return [verts.ravel().tolist(),indices.ravel().tolist()]

def edge(g,eps):
 return np.round(local(g.simplify(eps).coords),3).tolist()
def loop(g,n):
 return [np.round(local(g.interpolate(j/n,normalized=True).coords[0]),3).tolist() for j in range(n)]
def create():
 # The paired houses opposite the eastern garden are oriented to Clinton.
 # Keep their ordinary building geometry and limit the carriage faces to the mews.
 blocks=load(cache/'model.json')
 fronts=[]
 for b in blocks:
  if not (3003222<=b[0]<=3003231 and b[9]):continue
  name=int(b[8].split()[0])
  poly=Polygon(np.asarray(b[7][0]).reshape(-1,2))
  rim=local(poly.exterior.coords)
  a,d=min(zip(rim,rim[1:]),key=lambda pair:np.average([x[1] for x in pair]))
  if d[0]>a[0]:a,d=d,a
  assert abs(a[1]-d[1])<.3 and 3.6<np.linalg.norm(d-a)<8.7
  refs=np.round(np.array([a,d])@axes+o,3).flatten()
  fronts.append([b[0],name,*refs.tolist()])
 assert len(fronts)==10 and len(set(f[0] for f in fronts))==10
 # Bollards are placed at even arc-length intervals along the surveyed lawn.
 return dict(origin=o.round(4).tolist(),brick=tris(brick),play=tris(play),
  lawn=loop(lawn.exterior,120),bed=edge(bed.exterior,.059),
  outer=edge(walk.exterior,.095),limit=edge(next(polygons(park)).exterior,.28),
  trees=np.round([local(p.coords[0]) for p in trees],2).tolist(),mews=sorted(fronts))

def checks(plan):
 assert plan==load(data/'brownstones.json')
 cloud=np.load(cache/'surface.npy',mmap_mode='r')
 def ret(u,v):
  x,z=np.array([-470.41,365.03])+np.array([u,v])@np.array([[.88838183,.45910535],[-.45910535,.88838183]])
  return float(cloud[int(z*2+4608),int(x*2+4608)])
 peak=max(ret(u,v) for u in np.arange(6.4,9.1,.2) for v in np.arange(1.2,3.3,.2))
 heights=[np.median([ret(u,v) for u in np.arange(7.25,8.7,.25) for v in np.arange(-15,-3,.5)]),
  np.median([ret(u,v) for u in np.arange(.9,14.5,.25) for v in np.arange(-8.51,-7.8,.2)])]
 assert 28.6<peak<31.21 and all(20.2<h<21.35 for h in heights)
 camera={'Pacific Street':[-464.49,389.31],'Cobble Hill Park':[-1077.6,318.54]}
 public=[g for g,p in features('walks') if g.intersects(park) or g.distance(Point(*camera['Pacific Street']))<1]
 routes=LineString(load(out/'paths.json')[2])
 # The fence is the closest part of the Pacific Street reconstruction to
 # the walking route. Include the opening in this conservative distance.
 frame=np.array([[.88838183,.45910535],[-.45910535,.88838183]])
 anchor=np.array([-470.41,365.03])
 rail=LineString(anchor+np.array([[.03,6.06],[15.41,6.06]])@frame)
 address=next(r for r in json.loads(zlib.decompress((out/'addresses.bin').read_bytes())) if r[4]==3000860)
 margin=rail.distance(Point(address[1:3]))
 assert rail.distance(routes)>10 and margin>.92
 confirm={}
 for k,(x,z) in camera.items():
  pt=Point(x,z)
  valid=[p for p in public if p.contains(pt)]
  assert valid,k
  confirm[k]={'district':next(n for n,g in districts.items() if g.contains(pt)),'position':[x,z],
   'walkInsideM':round(max(p.boundary.distance(pt) for p in valid),2),'distanceToRouteM':round(routes.distance(pt),2)}
 audit={'areaM2':dict(park=round(park.area,2),walk=round(walk.area,2),lawn=round(lawn.area,2),clintonBed=round(bed.area,2),play=round(play.area,2)),
 'churchFenceToRouteM':round(rail.distance(routes),2),'churchFenceToApproachM':round(margin,2),
 'parkTrees':len(trees),'pavementTris':int((len(plan['play'][1])+len(plan['brick'][1]))/3),
 'bellPeakM':round(peak,2),'ridgeM':[round(float(v),2) for v in heights],'mewsCount':len(plan['mews']),'poses':confirm}
 print(json.dumps(audit,indent=2));write(root/'evidence/brownstones-controls.json',audit)
if __name__=='__main__':
 existing=create()
 if '--write' in sys.argv:write(data/'brownstones.json',existing)
 checks(existing)
