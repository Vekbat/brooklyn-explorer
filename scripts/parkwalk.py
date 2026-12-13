"""Fit the Fort Greene footpath details to NYC planimetrics, in local metres.
Run after fetch.py, street.py and the route builder. See docs/PARKWALK.md.
"""
from geo import *
from shapely import affinity
from shapely.ops import nearest_points
from terrain import Terrain

def find_record(layer,field,key):
 return next(project(f['geometry']) for f in load(cache/(layer+'.json'))['features']
             if f['properties'][field]==key)

walk=find_record('walks','source_id','19380004286.0')
park=find_record('parks','parknum','B032')
assert walk.is_valid and len(walk.geoms)==1 and len(walk.geoms[0].interiors)==16
boundary=walk.boundary
def rect(x,z,w,d,angle):
 return affinity.rotate(box(x-w*.5,z-d*.5,x+w*.5,z+d*.5),angle)
# Existing alignments from landmarks.ts. Leave the monumental steps, terrace and courts intact.
courts=rect(636.98,48.39,88.72,36.86,24.62)
terrace=rect(631.29,-87.68,69,69,41.08)
stairs=affinity.rotate(box(518.29,-104.88,602.29,-70.48),43.83,(631.29,-87.68))
skip=shapely.union_all([terrace,stairs,courts])
# Follow the west hill and both forks around the tennis court. Keep the separate
# western stairs, lower plaza, ballfield and all adjacent street surfaces untouched.
area=Polygon([(481,-83),(529,-111),(561,-129),(592,-99),(554,-56),(582,-22),(718,1),
 (715,112),(674,124),(674,134),(651,134),(647,118),(574,114),(534,108),(510,122),(491,123),(487,74),
 (474,-17),(481,-83)]).difference(skip)
path=walk.intersection(area).intersection(park.buffer(-.35)).simplify(.052)
routes=shapely.union_all([LineString(a) for a in load(out/'paths.json')])
trees=shapely.MultiPoint([row[:2] for row in load(cache/'tree-model.json') if 435<row[0]<830 and -260<row[1]<149])
streets=load(cache/'street-model.json')
fixtures=shapely.MultiPoint([item[1:3] for tile in streets.values() for item in tile['f']
                            if 435<item[1]<830 and -260<item[2]<149])
plants=park.difference(walk.buffer(.055)).difference(skip.buffer(.5))
# The 2 m ground is a triangle mesh. Cut the asphalt film at the same diagonals
# to prevent intersections on the steep side of the hill. Deduplicate x,z in cm.
def pavement(surface):
 x,z,u,v=surface.bounds
 t,b=np.meshgrid(np.arange(2*math.floor(x*.5),u,2),np.arange(2*math.floor(z*.5),v,2))
 g=np.stack([t.ravel(),b.ravel()],axis=-1)[:,None,:]
 a=np.concatenate((g+[[0,0],[0,2],[2,0]],g+[[2,0],[0,2],[2,2]]))
 cells=shapely.polygons(a)
 shapely.prepare(surface)
 tiles=shapely.intersection(cells[shapely.intersects(surface,cells)],surface)
 tris=shapely.get_parts(shapely.constrained_delaunay_triangles(tiles))
 pts=np.rint(shapely.get_coordinates(tris).reshape((-1,4,2))[:,:3]*100).astype('i')
 uv=pts[:,1:]-pts[:,:1]
 area=uv[:,0,0]*uv[:,1,1]-uv[:,0,1]*uv[:,1,0]
 pts=pts[abs(area)>1]
 pts[area[abs(area)>1]>0]=pts[area[abs(area)>1]>0][:,::-1]
 verts,idx=np.unique(pts.reshape((-1,2)),axis=0,return_inverse=True)
 print('Pavement',round(surface.area,2),'m².',len(pts),'triangles and',len(verts),'vertices.')
 return [verts.ravel().tolist(),idx.ravel().tolist()]

def chains(g):
 if g.geom_type in ('LineString','LinearRing'):
  if g.length>1:yield g
 elif hasattr(g,'geoms'):
  for line in g.geoms:yield from chains(line)
def edges():
 # The positive normal points from grass into pavement. Certify a width
 # per segment for every randomly offset winter tuft, before any sampling.
 result=[]
 cut=area.intersection(park.buffer(-.42))
 for g in chains(boundary.intersection(cut)):
  p=np.round(np.asarray(g.simplify(.065).coords),2)
  def toward_path(p,q):
   unit=(q-p)/np.linalg.norm(q-p)
   return walk.contains(Point((p+q)/2+np.array([-unit[1],unit[0]])*.19))
  idx=np.argmax(np.sum(np.diff(p,axis=0)**2,axis=1))
  if not toward_path(p[idx],p[idx+1]):p=p[::-1]
  stride=[]
  for a,b in zip(p,p[1:]):
   u=b-a
   length=np.linalg.norm(u)
   if length<.04:continue
   n=np.array([u[1],-u[0]])/length
   width=0
   for d in (4.7,3.,1.9,1.2,.78,.43):
    q=Polygon([a+n*.17,b+n*.17,b+n*d,a+n*d])
    if plants.contains(q):
     width=d
     break
   stride.extend([float(a[0]),float(a[1]),width])
  if stride:result.append([*stride,float(p[-1,0]),float(p[-1,1])])
 print('Curbs',sum((len(v)-2)//3 for v in result),'segments.',len(result),'runs.')
 return result

def cross(z):
 g=walk.intersection(LineString([(488,z),(501.5,z)]))
 return [round(g.bounds[0],3),round(g.bounds[2],3)]

# Approximate centers from the March 2024 photograph, checked against the
# current walk, neighboring trunks and the simulated route. Positions inferred
# from the reference style alone are separated below.
bench_pts=[(635.4,9.9),(638.4,11.2),(668.1,17.3),(671.4,17.6),(674,18),
 (677,18.4),(680,18.2),(684,17.3),(687.5,16.7),(548.6,89.7),(528,-76),(531,-78)]
extra_seats=[(492,36),(501,50),(487,-18),(500,-62),(510,86),(573,25),(598,2),(697,84)]
lamps=[(514.5,-73.7),(544.25,91),(694.8,13.3),(687.5,40.3),(636.9,12.3),
 (500.6,106.9),(494,76),(501.25,55),(494.7,19),(488,-29.8),(501,-55.5),(554,-97),
 (573,46),(590,2.4),(666,18.7),(701.5,63.2),(675,111)]
bins=[(501,82),(486,-31),(526,-74),(546,91),(622,5.8),(689,16.8),(699,44.5)]
# Closest boundary for the requested side. Shift fixtures that would sit on
# top of a mapped tree, another fixture, a route or any part of a path.
occupied=[]
clearance=[]
h=Terrain()
def fixture(pt,kind):
 point=Point(pt)
 line=min(chains(boundary),key=point.distance)
 dist=line.project(point)
 for shift in [0,.24,-.24,.5,-.5,.9,-.9,1.4,-1.4,2,-2,2.65,-2.65,3.45,-3.45,4.25,-4.25]:
  d=(dist+shift)%line.length
  def at(u):return np.array(line.interpolate((d+u)%line.length).coords[0])
  unit=at(.84)-at(-.84)
  unit=unit/np.linalg.norm(unit)
  n=np.array([-unit[1],unit[0]])
  if not walk.contains(Point(at(0)+n*.24)):unit,n=-unit,-n
  off,w,t=[(.685,2.38,.7),(.61,.48,.48),(.62,.65,.65)][kind]
  x,z=np.round(at(0)-n*off,2)
  angle=math.atan2(unit[1],unit[0])
  piece=rect(x,z,w,t,math.degrees(angle))
  safe=(plants.contains(piece) and piece.distance(trees)>.82 and
        piece.distance(routes)>1.05 and piece.distance(fixtures)>1. and
        not any(piece.distance(p)<.18 for p in occupied))
  if not safe:continue
  if kind==0:
   slope=abs(h(*(np.array([x,z])+unit*.86))-h(*(np.array([x,z])-unit*.86)))
   if slope>.31:continue
  clearance.append(piece.distance(routes))
  occupied.append(piece)
  return [x,z,round(angle,5)]
 print('Skipped crowded position',pt)
def group(seq,kind):return [obj for pt in seq if (obj:=fixture(pt,kind))]
def build():
 benches=group(bench_pts+extra_seats,0)
 lights=group(lamps,1)
 litter=group(bins,2)
 # Beds with dormant stems visible in the western elbow by the tennis fork.
 beds=[]
 for x,z in [(565.25,79),(566.5,78),(568.5,76.5),(569.5,75.4),(571.4,73.5),
             (572.7,72.1),(573.9,70.2),(575,68.4),(576,66.6),(576.7,64.4),
             (678.4,25.7),(697.5,21.7),(697.1,43)]:
  p=Point(x,z)
  q=nearest_points(boundary,p)[0]
  v=np.array([x-q.x,z-q.y])
  if walk.contains(p):v=-v
  u,v=np.round(np.array([q.x,q.y])+v/np.linalg.norm(v)*1.42,2)
  bed=Point(u,v).buffer(1.13)
  if plants.contains(bed) and bed.distance(trees)>.16 and all(bed.distance(piece)>.48 for piece in occupied):
   beds.append([u,v])
 assert plants.contains(Point(689.55,30.3).buffer(3.5))
 wall=LineString([(501.25,121.88),(658.1,129.51)])
 assert wall.distance(routes)>2 and wall.distance(walk)>.42 and wall.distance(trees)>.8
 assert min(clearance)>1
 print('Seats, lamps, bins, dormant beds:',len(benches),len(lights),len(litter),len(beds))
 print('Smallest fixture to route clearance',round(min(clearance),3),'m')
 # Flight bounds resolved separately in the 2017 cloud.
 result=dict(stair=[cross(z) for z in range(91,124)],edges=edges(),
             paving=pavement(path),seats=benches,lamps=lights,bins=litter,beds=beds)
 write(data/'parkwalk.json',result)
if __name__=='__main__':build()
