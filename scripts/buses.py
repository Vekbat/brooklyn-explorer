"""Check two 40-foot buses against the modeled Fulton Mall and dated transit records.
Run after street.py, streetsurface.py, traffic.py and fulton.py. To recheck the
archived schedule, add --schedule while the reference GTFS is still available.
"""
from geo import *
from terrain import Terrain
import csv,io,zipfile,collections
from fetch import retrieve

A=np.array([.88526,.46510])
A/=np.linalg.norm(A)
N=np.array([-A[1],A[0]])
origin=np.array([-264.84,16.54])
lanes=[-10.02,-13.408]
ends=[-243,179]
# The measured painted centerline bends gently on the segment west of Smith Street.
westward=[170,208,.345]
def taper(u):
 start,finish,reach=westward
 t=np.clip((-u-start)/(finish-start),0,1)
 return -reach*t*t*(3-2*t),reach*6*t*(1-t)/(finish-start)
# Longitudinal positions of vehicle centres at dwell. Front door at +5.16.
stops=[[('302945',-142.44),('307491',46.02)], [('307492',110.07),('302433',-97.95)]]
lines=['B25','B52']
destinations=['BROADWAY JCT ALABAMA AV via FULTON','DOWNTOWN BKLYN TILLARY ST via GATES']
def uv(p):
 d=p-origin
 return np.array([d@A,d@N])
def xyz(u,v):return origin+A*u+N*v

def feed():
 stamps='20261213'
 src=retrieve('https://rrgtfsfeeds.s3.amazonaws.com/gtfs_b.zip',cache/'buses-gtfs.zip',fmt='zip')
 with zipfile.ZipFile(src) as z:
  def rows(name):return csv.DictReader(io.TextIOWrapper(z.open(name+'.txt'),encoding='utf-8-sig'))
  info=next(rows('feed_info'))
  assert info['feed_version']=='20261009','Use the archived Brooklyn GTFS for October 9, 2026'
  print('Reference timetable',info['feed_version'])
  # This check must not silently substitute a different trip vintage on refresh.
  assert info['feed_start_date']<=stamps<=info['feed_end_date'],'Schedule does not cover reference date'
  active={r['service_id'] for r in rows('calendar') if r['sunday']=='1' and r['start_date']<=stamps<=r['end_date']}
  for r in rows('calendar_dates'):
   if r['date']==stamps:
    (active.add if r['exception_type']=='1' else active.discard)(r['service_id'])
  trip={r['trip_id']:i for r in rows('trips') if r['service_id'] in active for i in [0,1] if r['route_id']==lines[i] and r['trip_headsign']==destinations[i]}
  runs=collections.defaultdict(list)
  ids={item[0] for route in stops for item in route}
  loc={r['stop_id']:r for r in rows('stops') if r['stop_id'] in ids}
  for r in csv.reader(io.TextIOWrapper(z.open('stop_times.txt'))):
   if r[0] in trip and r[3] in ids:runs[r[0]].append((int(r[4]),r[3]))
  for i,row in enumerate(stops):
   n=sum(1 for t,run in runs.items() if trip[t]==i and [j for _,j in sorted(run)]==[j for j,u in row])
   assert n>0,lines[i]
   print(lines[i],destinations[i],n,'scheduled trips with both stops')
   for key,u in row:
    r=loc[key]
    target=uv(np.array(xz(float(r['stop_lon']),float(r['stop_lat']))))
    delta=abs(target[0]-(u+5.16*(1-2*i)))
    assert delta<1.15,(r['stop_name'],delta)
    print(key,r['stop_name'],'longitudinal entrance offset',round(delta,2))
def rectangle(x,z,dirR,dirF,w,l):
 return Polygon([np.array([x,z])+a*dirR*w/2+b*dirF*l/2 for a,b in [(1,-1),(-1,-1),(-1,1),(1,1)]])
def audit():
 from traffic import rect,lengths,ratios,bike_strips,segments
 from shapely import STRtree
 line=LineString([xyz(u,-12) for u in ends])
 bounds=line.buffer(22)
 shapely.prepare(bounds)
 def near(p):return bounds.intersects(p)
 def local(x,z):return bounds.contains(Point(x,z))
 road=shapely.union_all([g for g,p in features('roads') if p['sub_code']!='350030' and near(g)],grid_size=.01)
 shapely.prepare(road)
 obs=collections.defaultdict(list)
 for layer in ['median','walks','plazas']:
  obs[layer]+=[g for g,p in features(layer) if near(g)]
 # The city's centerline can be off-center within the paved road. Check travel
 # direction and the midpoint of the measured road margins for every block.
 ids={39101,39100,39099,39097,39096,39095,39094}
 found=set()
 for x,z,x2,z2,left,right,n,way,major,pid,label,start,end in segments:
  if pid not in ids:continue
  assert label=='FULTON ST' and way==0,('segment',pid)
  f=np.array([x2-x,z2-z]);f/=np.linalg.norm(f)
  assert A@f>.999,('axis',pid)
  for q in [[x,z],[x2,z2]]:
   u,v=uv(np.array(q));mid=v+(left+right)/2
   assert lanes[0]-1.31>mid>lanes[1]+taper(u)[0]+1.31,('lane',pid,mid)
  found.add(pid)
 assert found==ids,'Missing road segment'
 print('Two-way city segments',sorted(found))
 crossings=[]
 for x,z,x2,z2,left,right,n,way,major,pid,label,start,end in segments:
  a=np.array([x,z]);b=np.array([x2,z2])
  if min(np.linalg.norm(a-origin),np.linalg.norm(b-origin))>385:continue
  f=(b-a)/np.linalg.norm(b-a);r=np.array([-f[1],f[0]])
  w=right-left;cross=4.39 if major else 3.28;d=9.1 if major else 7.55
  for p,active in [(a+d*f,start),(b-d*f,end)]:
   if not active:continue
   g=rectangle(*(p+r*(left+right)/2),r,f,w,cross)
   if near(g):crossings.append(g)
 for b in load(cache/'model.json'):
  if not b[9]:continue
  poly=Polygon(np.array(b[7][0]).reshape(-1,2))
  if near(poly):obs['buildings'].append(poly)
 for rings in load(data/'plaza-collisions.json'):obs['plaza furniture'].append(Polygon(np.array(rings[0]).reshape(-1,2)))
 for path in load(data/'traffic.json')['routes']:
  obs['moving vehicle lanes'].append(LineString(np.array(path['path']).reshape(-1,2)).buffer(2.8))
 # Perpendicular bike markings extend into the intersection at Smith.
 # Require a transverse crossing, never dwell on the marked strip.
 for g in bike_strips():
  if not near(g):continue
  coords=np.array(g.exterior.coords)
  edges=np.diff(coords,axis=0)
  edge=edges[np.argmax(np.linalg.norm(edges,axis=1))]
  if abs(edge@A)/np.linalg.norm(edge)>.38:obs['parallel bicycle lanes'].append(g)
  else:
   for i,row in enumerate(stops):
    for k,u in row:
     assert not g.intersects(rectangle(*xyz(u,lanes[i]),N,A,3.18,12.88)),('crossing dwell',k)
 for x,z,t,k in load(data/'plaza.json')['pedestrians']:
  if local(x,z):obs['people'].append(Point(x,z).buffer(.55))
 for c in load(cache/'street-model.json').values():
  for x,z,t,k in c['v']:
   if local(x,z):obs['parked vehicles'].append(rect(x,z,t,lengths[k],lengths[k]*ratios[k]))
  for x,z,t,k in c['p']:
   if local(x,z):obs['people'].append(Point(x,z).buffer(.55))
  for kind,x,z,t,k in c['f']:
   if local(x,z):obs['street furniture'].append(Point(x,z).buffer(.35))
  for x,z,t,*_ in c['s']:
   if local(x,z):obs['subway'].append(rect(x,z,t,2.2,4.96))
  for pts in c['c']:
   g=LineString(np.array(pts).reshape(-1,2))
   if near(g):obs['curbs'].append(g.buffer(.092))
 for x,z,d,*_ in load(cache/'tree-model.json'):
  if local(x,z):obs['tree trunks'].append(Point(x,z).buffer(max(.213,d*.0127+.057)))
 for _,sid,x,z,w,di in load(data/'fulton.json')['shelters']:
  obs['shelters'].append(rectangle(x,z,A,N,w,1.57))
  # Roof covers an open curb face. Only the side walls and back block boarding.
  obs['shelter walls'].append(rectangle(*(np.array([x,z])-N*.57*di),A,N,w,.18))
  for s in [-1,1]:
   obs['shelter walls'].append(rectangle(*(np.array([x,z])+s*A*(w/2-.078)),A,N,.198,1.33))
 for x,z,*_ in load(data/'fulton.json')['trees']:
  obs['tree surrounds'].append(rectangle(x,z,A,N,1.82,1.14))
 for coords in load(out/'paths.json'):obs['guided paths'].append(LineString(coords).buffer(.44))
 obstacles={key:STRtree(v) for key,v in obs.items() if v}
 # Precalculate disembarkation points, including on both sides of every
 # intersection. A fixed lateral step at a crossing lands in the carriageway.
 curbOffset=3.76
 curbStops=[]
 footway=shapely.union_all(obs['walks']+obs['plazas'],grid_size=.02).buffer(-.46)
 occupied=STRtree([g for name,geometries in obs.items() if name not in
   ('walks','plazas','guided paths','shelters') for g in geometries])
 for i,lane in enumerate(lanes):
  safe=[]
  for u in range(ends[0],ends[1]+1):
   p=Point(xyz(u,lane+i*taper(u)[0]+(1-2*i)*curbOffset))
   if not footway.contains(p) or road.distance(p)<.4:continue
   if occupied.query(p,predicate='dwithin',distance=.45).size:continue
   safe.append(u)
  assert safe and max(min(abs(u-v) for v in safe) for u in range(*ends))<18
  print(lines[i],len(safe),'checked curb exits')
  curbStops.append(safe)
 terrain=Terrain()
 for i,offset in enumerate(lanes):
  us=np.linspace(*ends,round((ends[1]-ends[0])/.1)+1)
  if i:us=us[::-1]
  sign=1-2*i
  lateral,grade=taper(us)
  pts=origin+us[:,None]*A+(offset+i*lateral[:,None])*N
  theta=np.arctan(i*grade)[:,None]
  F=np.cos(theta)*A+np.sin(theta)*N
  R=np.cos(theta)*N-np.sin(theta)*A
  # Outer bounds include fascia, bumper and glazing. Screen mirrors independently.
  for tag,half,a,b in [('body',1.39,-6.36,6.36),('mirrors',1.59,4.88,6.44)]:
   corners=np.stack([pts+sign*(F*u+R*v) for u,v in [(a,half),(b,half),(b,-half),(a,-half)]],axis=1)
   inner=((corners-origin)@N-offset)*(-sign)
   assert inner.max()<=1.59001,('opposing clearance',i,tag)
   shape=shapely.polygons(corners)
   occupied=shapely.contains(road,shape)
   assert occupied.all(),(tag,lines[i],'pavement',us[~occupied][:5])
   for name,tree in obstacles.items():
    hits=tree.query(shape,predicate='intersects')
    if hits.size:raise ValueError((tag,lines[i],name,len(hits[0]),us[hits[0][0]],tree.geometries[hits[1][0]].bounds))
   print(lines[i],tag,len(shape),'clear envelopes')
  for key,u in stops[i]:
   at_stop=rectangle(*xyz(u,offset),N,A,3.18,12.88)
   assert all(not g.intersects(at_stop) for g in crossings),('crosswalk dwell',key)
   point=Point(xyz(u+sign*5.16,offset+1.30*sign))
   gap=point.distance(road.boundary)
   assert .14<gap<.92,(key,gap)
   # First 0.61 m of sidewalk beyond the curb should be clear of fixed obstacles.
   for x in [5.16,-1.375]:
    p=xyz(u+sign*x,offset+1.30*sign)
    reach=Point(p).distance(road.boundary)+.61
    landing=rectangle(*(p+sign*N*reach*.5),A,N,1.10,reach)
    for k in ['street furniture','tree trunks','shelter walls','tree surrounds']:
     assert not obstacles[k].query(landing,predicate='intersects').size,('landing',key,k)
   print(key,'door gap',round(gap,3),'m, both landings clear of fixed obstructions')
  samples=pts[::4]
  def heights(q,r):return np.array([terrain(*p) for p in samples+sign*(F[::4]*q+R[::4]*r)])
  def level(u):return (heights(u,1.046)+heights(u,-1.046))*.5
  up=level(3.84);down=level(-3.367)
  pitch=(up-down)/7.207
  roll=sum((heights(u,1.046)-heights(u,-1.046)) for u in [3.84,-3.367])/4.184
  def floor(u,v):return down+pitch*(u+3.367)+v*roll
  diff=max(np.max(abs(floor(u,v)-heights(u,v))) for u in [3.84,-3.367] for v in [1.046,-1.046])
  print('peak roll/pitch',round(abs(roll).max(),3),round(abs(pitch).max(),3),'uncompensated wheel deflection',round(diff,3))
  assert np.max(abs(pitch))<.067 and np.max(abs(roll))<.081 and diff<.074
 assert lanes[0]-lanes[1]-2*1.59>.16
 print('Opposing mirror envelope separation',round(lanes[0]-lanes[1]-3.18,3),'m')
 print('checked',', '.join(obstacles))
 controls=dict(curbOffset=curbOffset,curbStops=curbStops,westward=westward,origin=origin.tolist(),axis=A.tolist(),range=ends,lanes=lanes,stops=[[u for k,u in route] for route in stops])
 if '--verify' in sys.argv:assert controls==load(data/'buses.json'),'Rebuild route controls'
 else:write(data/'buses.json',controls)
if __name__=='__main__':
 if '--schedule' in sys.argv:feed()
 audit()
