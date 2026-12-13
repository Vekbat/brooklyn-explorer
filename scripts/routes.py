"""Resolve public sidewalk viewpoints and continuous exploration paths on the local model.
These are virtual paths only. Temporary closures, signal timing and accessibility are not modeled.
"""
from geo import *
from changes import ground_shells
from plaza import barriers
from terrain import Terrain
from skimage.graph import route_through_array
import rasterio.features as rf
from affine import Affine
from scipy.ndimage import distance_transform_edt
from shapely.ops import nearest_points
from shapely.geometry import LineString
# Planned destinations on public walkways. Map small position errors back onto the walk layer.
points={
 'City Point':(-31,130,27.5,19.5),
 '7 DeKalb':(14.92,59.62,-9,5),
 '7 DeKalb portrait':(14.12,62.02,-5,7),
 'Flatbush & DeKalb':(109.31,110.31,-49,29),
 'Fulton Mall':(-183,55,-62,5),
 'Borough Hall':(-636,-238,151,19),
 'Fort Greene Park':(610,-68,46,24),
 'Brooklyn Paramount':(119.79,132.46,44,22),
 'BAM':(480.55,444.53,219,17),
 'Brooklyn Heights':(-1076,-476,291,3),
 'Boerum Hill':(-331.42,622.49,58,14),
 'Cobble Hill':(-1246.55,634.23,-56,11),
 'DUMBO':(-562.47,-1345.3,7,8),
 'Vinegar Hill':(157.3,-1383.82,128,13),
 'Bridge Plaza':(-21.47,-734.84,215,15),
}
def main():
 terrain=Terrain()
 walks=[g for layer in ['walks','plazas'] for g,p in features(layer)]
 roads=[g for g,p in features('roads')]
 buildings=[g for g,p in features('buildings') if p['feature_code']!='2110']
 buildings.extend(ground_shells())
 buildings.append(Point(631,-88).buffer(5))
 bi=STRtree(buildings)
 wi=STRtree(walks)
 verified={}
 for label,(x,z,y,p) in points.items():
  pt=Point(x,z)
  g=walks[wi.nearest(pt)]
  nearby=shapely.union_all([buildings[i] for i in bi.query(pt.buffer(24))])
  allowed=g.buffer(-.68).difference(nearby.buffer(1.2))
  where=nearest_points(pt,allowed)[1] if not allowed.is_empty else pt
  print(label,rnd(where.x),rnd(where.y),round(where.distance(pt),1),'offset',round(where.distance(nearby),1),'wall',flush=True)
  verified[label]=[rnd(where.x),rnd(where.y),1.72,y,p]
 write(data/'places.json',verified)
 # Rasterize the corridor inside the three test walks. Forbidding buildings is unconditional.
 x0,z0=-1330,-844
 scale=.5
 rows,cols=2860,4160
 def raster(gs):
  return rf.rasterize(gs,out_shape=(rows,cols),transform=Affine(scale,0,x0,0,scale,z0),dtype='uint8',default_value=1).astype(bool)
 mask=raster(buildings)
 pad=distance_transform_edt(~mask)*scale
 walk=raster(walks)
 rd=raster(roads)
 edge=distance_transform_edt(walk)*scale
 cost=np.where(walk,1+np.clip(1.62-edge,0,2)**2*.42,np.where(rd,3.8,14.)).astype('float32')
 cost+=np.maximum(1.6-pad,0)**2*5
 cost[pad<=1.2]=np.inf
 # Keep a clear walking line through modeled street furniture
 objects=load(cache/'street-model.json')
 obstacles=[]
 for d in objects.values():
  for type,x,z,a,label in d['f']:obstacles.append(Point(x,z).buffer(.7))
  for x,z,a,k in d['p']:obstacles.append(Point(x,z).buffer(.59))
  for x,z,a,k in d['v']:obstacles.append(Point(x,z).buffer(2.05))
 for x,z,*rest in load(cache/'tree-model.json'):obstacles.append(Point(x,z).buffer(.64))
 cost[raster(obstacles)]+=19
 # CP entrance and Dime columns, walkable plaza benches and planters
 plaza,peds=barriers()
 cost[raster([plaza.buffer(.76)])]=np.inf
 cost[raster([plaza.buffer(1.2),*(p.buffer(.66) for p in peds)])]+=30
 cost[raster([Point(x,z).buffer(r) for x,z,r in [(3,117,1.95),(22,106,1.02),(9,82,2.2),(7,91,3.1),(12,101,3.)]])]+=36
 def index(p):
  x,z=p
  i,j=int((x-x0)/scale),int((z-z0)/scale)
  if cost[j,i]<2:return j,i
  a=cost[j-32:j+33,i-32:i+33]
  dz,dx=np.mgrid[-32:33,-32:33]
  v,w=np.unravel_index((a+np.hypot(dz,dx)*.19).argmin(),a.shape)
  return j+v-32,i+w-32
 def path(labels):
  points=[]
  for a,b in zip(labels,labels[1:]):
   n,m=index(a),index(b)
   top=max(0,min(n[0],m[0])-100);bot=min(rows,max(n[0],m[0])+100)
   left=max(0,min(n[1],m[1])-100);right=min(cols,max(n[1],m[1])+100)
   p,c=route_through_array(cost[top:bot,left:right],(n[0]-top,n[1]-left),(m[0]-top,m[1]-left))
   points.extend([(x0+(left+i+.5)*scale,z0+(top+j+.5)*scale) for j,i in p])
  line=shapely.remove_repeated_points(LineString(points).simplify(.48))
  if not line.is_simple:raise ValueError('Backtracking on purpose-built path '+str(line.wkt[:450]))
  if plaza.distance(line)<.37:raise ValueError('Proposed path crosses placement at '+str(nearest_points(line,plaza)))
  print('plaza min. clearance',round(plaza.distance(line),2),'m')
  elevations=[terrain(*v) for v in shapely.segmentize(line,1).coords]
  print('length',int(line.length),'walk%',round(np.mean([walk[int((z-z0)/scale),int((x-x0)/scale)] for x,z in points])*100,1),'steepest 1 m step',round(max(abs(np.diff(elevations))),2),flush=True)
  return [list(p) for p in line.coords]
 start=(-31,134)
 routes=[
  path([start,(-22.8,124.5),(5,117),(17,110),(32,110),(100,107),(165,111),(338,119),(477,126),(497,123),(610,-68)]),
  path([start,(-102,98),(-199,47),(-365,-39),(-504,-112),(-575,-157),(-611,-251),(-657,-304),(-1083,-460),(-1233,-524),(-1275,-541)]),
  path([start,(-104,98),(-174,58),(-232,164),(-335,347),(-379,419),(-472,385),(-579,330),(-678,272),(-820,214),(-951,176)])]
 write(out/'paths.json',routes)
if __name__=='__main__':
 from city import rnd
 main()
