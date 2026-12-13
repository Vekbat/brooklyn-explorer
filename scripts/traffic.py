"""Build three illustrative car paths from the same projected data the street model uses.
Usage from the project root: .venv/bin/python scripts/traffic.py
Run after street.py and streetsurface.py. The checks fail closed before writing new paths.
"""
from geo import *
from scipy.ndimage import gaussian_filter1d
from shapely.affinity import rotate,translate
from collections import defaultdict

parts=load(cache/'street-model.json').values()
segments=[r for t in parts for r in t['r']]
lanes=load(data/'lanes.json')
# Some physical IDs span several straight segments. Here 174289 uses its southern end.
rows={r[9]:r for r in sorted(segments,key=lambda a:a[1])}
# Respect the client loader's normalization and allow for mirrored trim on a parked car.
lengths=[4.88,4.71,4.63,4.64,4.17,4.65,4.79,4.46]
ratios=[.43649,.46655,.42920,.45434,.55909,.42549,.42606,.44370]
# The four parked placements inside the modeled curbside cycle lane south of Fulton.
conflicts=[(-12.05,170.99),(-21.77,189.94),(-25.01,196.26),(-41.2,227.85)]

def point(pid,offset,station=0):
 """Right-hand offset from the drawn centerline, in source order. Negative station from end."""
 x,z,x2,z2=rows[pid][:4]
 a=math.atan2(x2-x,z2-z)
 if station<0:station+=math.hypot(x2-x,z2-z)
 return [x+math.sin(a)*station-math.cos(a)*offset,z+math.cos(a)*station+math.sin(a)*offset]

def curve(coords):
 # Round corners in metric arc length. Keep extra samples at turns instead of using a
 # spline on unevenly spaced intersections, which can drift into the adjacent lane.
 line=LineString(coords)
 points=shapely.get_coordinates(shapely.line_interpolate_point(line,np.arange(0,line.length,.25)))
 pts=gaussian_filter1d(points,7.8/.25,axis=0,mode='nearest')
 # Leave the end of each stream upstream of the pedestrian crossing if observed.
 path=LineString(pts[40:-67]).simplify(.006)
 return LineString(np.round(path.coords,3))

def paths():
 west=[(38179,2.45),(38180,2.55),(38181,2.62),(38182,2.46),(38183,2.42),
       (171572,2.46),(38185,2.83),(38186,2.95),(38187,2.43),(38188,2.2)]
 assert all(rows[i][7]==-1 for i,d in west+[(38190,0)])
 # Follow Bond south avoiding the Albee Square pedestrian area. Livingston permits
 # westbound private vehicles on the north side, two-way buses on the south side.
 assert rows[56307][7]==rows[56306][7]==1
 dekalb=[point(k,d) for k,d in west]+[
  point(38190,2.8,-1),point(38190,2.82),point(56306,-.53),
  point(56306,-.53,87),point(56306,-1.05,112.6),point(55241,-2.28,-26),
  point(55241,-2.28),point(55242,-2.3),point(55243,-2.29),point(55244,-2.27)]
 assert all(rows[i][7]==1 for i in (75888,75889,75890,75891,75892,145523,75894,148205,148629,60538))
 assert all(rows[i][7]==-1 for i in (174289,159917,145526,75481,148203,148627))
 assert all(rows[i][7]==0 for i in range(60528,60537))
 # The pair of divided carriageways at the extension merges onto a single centerline.
 south=[[-132,-541],[-101,-468],[-87.4,-427.97],[-37.28,-302.85],[-31.86,-288.64],
  point(75891,.78,28),point(75892,.05),point(75892,-.55,18),point(145523,-.19),
  point(75894,-.22),point(148205,.06),point(148629,.42),point(60538,1.01),
  point(60536,4.80),point(60535,4.82),point(60534,4.79),point(60533,4.78),
  point(60532,4.53),point(60530,4.52),point(60529,4.69),point(60528,4.82),point(60528,4.91,-3)]
 # End before the modeled Myrtle Avenue bike strip across the intersection.
 north=[[-10.2,-274],point(174289,-.33),point(159917,-.23),point(145526,.48),
  point(75481,.16),point(148203,-.3),point(148627,-.85),point(60536,-4.79),
  point(60535,-4.71),point(60534,-4.72),point(60533,-4.78),point(60532,-4.82),
  point(60530,-4.94),point(60529,-4.74),point(60528,-4.7),point(60528,-4.89,-3)]
 return [curve(dekalb),curve(south),curve(north[::-1])]

def rect(x,z,angle,length,width):
 return translate(rotate(box(-width/2,-length/2,width/2,length/2),-angle,use_radians=True),x,z)

def bike_strips():
 # Match src/streets.ts including the setbacks at crossings and white line thickness.
 for x,z,x2,z2,left,right,n,way,major,pid,label,start,end in segments:
  granite,l,r=lanes.get(str(pid),(0,0,0))
  if granite or not(l or r):continue
  a=math.atan2(x2-x,z2-z)
  u=13.49 if major else 10.83
  p=u if start else 1.2
  q=math.hypot(x2-x,z2-z)-(u if end else 1.2)
  if q<=p+1.5 or right-left<5.34:continue
  for s,code in [(1,l),(-1,r)]:
   if not code:continue
   gap=2.12 if code==1 and right-left>7.9 else .26
   wid=2.46 if code==3 else 1.59
   off=(left if s==1 else right)+(gap+wid*.5)*s
   u=(q+p)/2
   yield rect(x+math.sin(a)*u-math.cos(a)*off,z+math.cos(a)*u+math.sin(a)*off,a,q-p,wid+.12)

def obstacles(lines):
 window=shapely.union_all([l.buffer(21) for l in lines])
 shapely.prepare(window)
 def inside(x,z):return bool(shapely.contains_xy(window,x,z))
 road=shapely.union_all([g for g,p in features('roads') if p['sub_code']!='350030' and window.intersects(g)],grid_size=.01)
 obs=defaultdict(list)
 for layer in ['median','walks','plazas']:
  obs[layer]+=[g for g,p in features(layer) if window.intersects(g)]
 for b in load(cache/'model.json'):
  if not b[9]:continue
  g=Polygon(np.array(b[7][0]).reshape(-1,2))
  if window.intersects(g):obs['buildings'].append(g)
 for rings in load(data/'plaza-collisions.json'):
  obs['plaza'].append(Polygon(np.array(rings[0]).reshape(-1,2)))
 obs['bikes']=[g for g in bike_strips() if window.intersects(g)]
 blocked=[]
 for t in parts:
  for x,z,a,k in t['v']:
   if not inside(x,z):continue
   g=rect(x,z,a,lengths[k],lengths[k]*ratios[k])
   if (x,z) in conflicts:
    assert any(b.contains(Point(x,z)) for b in obs['bikes'])
    blocked.append((x,z))
   else:obs['parked'].append(g)
  for x,z,*rest in t['p']:
   if inside(x,z):obs['people'].append(Point(x,z).buffer(.56))
  for kind,x,z,a,k in t['f']:
   if inside(x,z):obs['fixtures'].append(Point(x,z).buffer(.35))
  for x,z,a,*rest in t['s']:
   if inside(x,z):obs['subway'].append(rect(x,z,a,2.2,4.96))
 assert set(blocked)==set(conflicts)
 for x,z,*rest in load(data/'plaza.json')['pedestrians']:obs['people'].append(Point(x,z).buffer(.56))
 for x,z,*rest in load(cache/'tree-model.json'):
  if inside(x,z):obs['trees'].append(Point(x,z).buffer(.61))
 obs['curbs']=[LineString(np.array(a).reshape(-1,2)).buffer(.094) for t in parts for a in t['c'] if len(a)>=4 and window.intersects(LineString(np.array(a).reshape(-1,2)))]
 shapely.prepare(road)
 return road,{k:STRtree(v) for k,v in obs.items() if v}

def audit(line,road,obs,compact):
 """Test padded oriented envelopes every decimetre, including both ends of each curve."""
 assert line.is_simple
 ts=np.linspace(0,line.length,math.ceil(line.length*10)+1)
 def xy(s):return shapely.get_coordinates(shapely.line_interpolate_point(line,np.clip(s,0,line.length)))
 pts=xy(ts)
 vx,vz=(xy(ts+1.15)-xy(ts-1.15)).T
 dx,dz=vx/np.hypot(vx,vz),vz/np.hypot(vx,vz)
 turn=np.abs(np.gradient(np.unwrap(np.arctan2(dx,dz)),ts))
 radius=1/turn.max()
 assert radius>5.7
 # Include an extra 8 cm per side and end, more than the travel between sample intervals.
 half,length=(1.02,2.28) if compact else (1.18,2.53)
 corners=np.stack([pts+np.column_stack((dx*a-dz*b,dz*a+dx*b)) for a,b in
  [(-length,-half),(length,-half),(length,half),(-length,half)]],axis=1)
 cars=shapely.polygons(corners)
 ok=shapely.contains(road,cars)
 assert ok.all(),('off pavement',pts[~ok][0])
 for k,tree in obs.items():
  ij=tree.query(cars,predicate='intersects')
  assert not ij.size,(k,pts[ij[0][0]],tree.geometries[ij[1][0]].bounds)
 print(len(ts),'padded body checks on',round(line.length,2),'m. Minimum effective radius',round(radius,2),'m',flush=True)

def compile_routes():
 lines=paths()
 road,obs=obstacles(lines)
 for i,line in enumerate(lines):audit(line,road,obs,i==0)
 assert lines[1].distance(lines[2])>8
 # Only one intersection between active flows. No permission for both axes at once.
 hits=[lines[0].intersection(l) for l in lines[1:]]
 assert all(p.geom_type=='Point' for p in hits)
 modes=[]
 for i,line in enumerate(lines):
  def at(x,z):return round(line.project(Point(x,z)),2)
  def before(pid,back=16,end=False):
   r=rows[pid]
   return round(at(*(r[2:4] if end else r[:2]))-back,2)
  if i==0:
   name='DeKalb → Bond → Livingston'
   gate=[before(38188,17.2),at(*hits[0].coords[0])+10]
   waits=[[before(38182),4],[before(38185),24],[before(38187),13],
          [before(56306,14),19],[before(55241,15,True),7],[before(55242),25]]
   bend=at(19,116)
   turn=at(-47.5,240)
   limits=[[bend-18,bend+13,4.1],[bend+13,turn-14,5.1],[turn-14,turn+14,3.2]]
  elif i==1:
   name='Flatbush southbound'
   gate=[before(148205,17),at(*hits[0].coords[0])+11]
   waits=[[before(75890),12],[before(145523),2],[before(148629),18],[before(60535),11],[before(60529),23]]
   limits=[]
  else:
   name='Flatbush northbound'
   gate=[before(148203,17),at(*hits[1].coords[0])+11]
   waits=[[before(60529),16],[before(60532),4],[before(60535),20],[before(148627),5],[before(145526),21]]
   limits=[]
  assert gate[1]>gate[0]+20 and all(0<w[0]<line.length for w in waits)
  modes.append(dict(name=name,gate=gate,waits=waits,limits=limits,path=np.array(line.coords).ravel().tolist()))
 write(data/'traffic.json',dict(bikeConflicts=conflicts,routes=modes))
 print('Saved',len(modes),'routes. Screened against',', '.join(obs),'and road surface.')
if __name__=='__main__':compile_routes()
