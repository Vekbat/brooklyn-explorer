"""Footplates used by both the pedestrian routing graph and browser collisions."""
from geo import *
from shapely.affinity import scale,rotate

def barriers():
 p=load(data/'plaza.json')
 obstacles=[]
 for x,z,rx,rz in p['gardens']:
  obstacles.append(scale(Point(x,z).buffer(1),rx*1.05,rz*1.08))
 for u,x,z in p['planters']:obstacles.append(Point(x,z).buffer(.395+.073*(u%3)))
 for x,z,a,s in p['cafes']:
  obstacles.append(Point(x,z).buffer(.365))
  for angle in (a,a+2.713):
   obstacles.append(Point(x+.71*math.cos(angle),z+.71*math.sin(angle)).buffer(.31))
 for x,z in p['bins']:obstacles.append(Point(x,z).buffer(.325))
 for x,z,a,w in [*p['boxes'],p['size']]:
  d=.711 if w>4 else .53
  obstacles.append(rotate(box(x-.5*w,z-d,x+.5*w,z+d),-a,use_radians=True))
 for x,z,rx,rz,a,s,ang in p['seats']:
  pts=[(x+rx*math.cos(b),z+rz*math.sin(b)) for b in np.linspace(a,a+s,56)]
  obstacles.append(rotate(LineString(pts).buffer(.411),ang,origin=(x,z),use_radians=True))
 for t in range(1,17):
  if t not in (7,8,9,10):obstacles.append(Point(-38.3+28.14*t/16,116.66+14.76*t/16).buffer(.08))
 for t in range(5):
  obstacles.append(Point(-6.41+2.12*t,128.5).buffer(.41))
 shape=shapely.union_all(obstacles).simplify(.027)
 write(data/'plaza-collisions.json',[[[round(v,3) for p in ring.coords for v in p] for ring in [g.exterior,*g.interiors]] for g in polygons(shape)])
 return shape,[Point(x,z).buffer(.4) for x,z,a,k in p['pedestrians']]
if __name__=='__main__':barriers()
