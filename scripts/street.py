"""Derive curb, crosswalk, furnishing, tree and entrance placements. Locations of dressing are inferred."""
from geo import *
from changes import ground_shells
from city import pack,rnd,chunk,geom
from terrain import Terrain,sections
import collections, zlib
rng=np.random.default_rng(6247)
def core_distance():
 # R8, 2 m per code, 10 m per texel. South increases with row index.
 # Cover the entire flyable world, including the East River and Canal St.
 xy=-3328+(np.arange(512)+.5)*10
 x,z=np.meshgrid(xy,xy)
 d=shapely.distance(core,shapely.points(x,z))
 pixels=np.clip(np.rint(d/2),0,255).astype(np.uint8)
 assert np.isfinite(d).all() and pixels.min()==0 and pixels.max()==255
 (out/'coredist.bin').write_bytes(zlib.compress(pixels.tobytes(),9))

def compile_street():
 roads=[g for g,p in features('roads') if p['sub_code']!='350030']
 walks=[g for g,p in features('walks')]+[g for g,p in features('plazas')]
 buildings=[g for g,p in features('buildings') if p['feature_code']!='2110' and extent.buffer(15).intersects(g)]
 h=Terrain()
 blocks=STRtree(buildings)
 road=shapely.union_all(roads,grid_size=.01)
 walk=shapely.union_all(walks,grid_size=.01)
 shapely.prepare(road);shapely.prepare(walk);shapely.prepare(extent)
 def clear(p,r=.25):
  return len(blocks.query(p,predicate='dwithin',distance=r))==0
 parts={};forestry=[];mta=[];lines=[];streets=[]
 def push(k,x,z,row):
  a,b=chunk(x,z)
  key=f'{a}_{b}'
  if key not in parts:parts[key]=collections.defaultdict(list)
  parts[key][k].append(row)
 def linepieces(g):
  if g.geom_type in ['LineString','LinearRing']:yield g
  elif hasattr(g,'geoms'):
   for item in g.geoms:yield from linepieces(item)
 roadCurbs=walk.boundary.intersection(road.buffer(.22,quad_segs=2)).intersection(extent).simplify(.17)
 for l in linepieces(roadCurbs):
  if l.length<.5:continue
  l=shapely.segmentize(l,4.7)
  p=l.centroid
  push('c',p.x,p.y,[rnd(x) for coord in l.coords for x in coord])
 print('curbs',round(roadCurbs.length),'m',flush=True)
 for g,p in features('trees'):
  if p['tpstructure']!='Full' or p['tpcondition']=='Dead':continue
  if not extent.intersects(g) or not clear(g,.24):continue
  x,z=g.coords[0]
  if h(x,z)<.12:continue
  dbh=min(55,max(2.4,float(p['dbh'] or 6)))
  evergreen={'Pinus':1,'Picea':1,'Cedrus':1,'Juniperus':2,'Thuja':2,'Ilex':3}.get((p['genusspecies'] or '').split(' ')[0],0)
  forestry.append([rnd(x),rnd(z),round(dbh,1),int(evergreen),int(walk.contains(g)),int(p['objectid'])%10733])
 print('trees',len(forestry),flush=True)
 # Keep original centrelines as screen-map data. Reject motorway, ramp, tunnel and overpass dressing.
 cross=set()
 for geo,p in features('streets'):
  for l in linepieces(geo):
   if not extent.intersects(l):continue
   label=p['stname_label'] or p['full_street_name'] or ''
   if p['rw_type'] in ['1','2','3','4','9','6','14']:lines.append([label,[rnd(x) for pt in l.simplify(.6).coords for x in pt],p['rw_type'],int(p.get('streetwidth') or 0)])
   if p['rw_type']!='1' or p['nonped']=='Y' or l.length<13 or p['carto_display_level'] not in ('10','13',None):continue
   w=float(p['streetwidth'] or 28)*ft
   n=int(p['number_travel_lanes'] or 1)
   total=int(p['number_total_lanes'] or n)
   way={'FT':1,'TF':-1,'TW':0}.get(p['trafdir'],0)
   pid=int(p['physicalid'])
   streets.append(l)
   for a,b in zip(l.simplify(.8).coords,list(l.simplify(.8).coords)[1:]):
    x,z=a;dx=b[0]-x;dz=b[1]-z
    length=math.hypot(dx,dz)
    if length<10:continue
    dx/=length;dz/=length
    def pt(s,t=0):return Point(x+dx*s-dz*t,z+dz*s+dx*t)
    mid=pt(length*.5)
    if not road.contains(mid):continue
    vec=LineString([pt(length*.5,-21),pt(length*.5,21)])
    line=next((seg for seg in linepieces(vec.intersection(road)) if seg.distance(mid)<.005),None)
    if line is None:continue
    left,right=sorted((q[1]-z)*dx-(q[0]-x)*dz for q in (line.coords[0],line.coords[-1]))
    width=right-left
    if width<3.5 or width>35 or abs(left)>20.99 or abs(right)>20.99:continue
    off=(left+right)/2
    major=n>=2 or width>11.5
    crosswalk=[]
    if length>28:
     for end in [False,True]:
      pad=9.1 if major else 7.55
      s=(length-pad) if end else pad
      loc=pt(s,off)
      key=(round(loc.x/4),round(loc.y/4))
      ok=road.contains(loc) and all(road.contains(pt(s,t)) for t in [left+.75,right-.75]) and key not in cross
      if ok and walk.distance(loc)>8.9:ok=False
      if ok:cross.add(key)
      crosswalk.append(int(ok))
    else:crosswalk=[0,0]
    row=[rnd(x),rnd(z),rnd(b[0]),rnd(b[1]),rnd(left),rnd(right),n,way,int(major),pid,label,*crosswalk]
    push('r',mid.x,mid.y,row)
    # Sidewalk furniture at the edge of the actual mapped pavement.
    for sign,bound in [(-1,left),(1,right)]:
     if length<26:continue
     for s in np.arange(12.5,length-10.4,33):
      d=bound+sign*.76
      u=pt(s,d)
      if not walk.contains(u) or not clear(u,1.):continue
      yaw=math.atan2(dx,dz)
      toRoad=math.atan2(sign*dz,-sign*dx)
      what='signal' if abs(s-12.5)<.2 and (major or pid%4==1) else 'lamp'
      if sign<0 and what=='lamp' and not major:continue
      push('f',u.x,u.y,[what,rnd(u.x),rnd(u.y),round(toRoad,4),label])
      hydrant=pt(s+4.5,d)
      if walk.contains(hydrant) and pid%2==(sign+1)//2 and clear(hydrant):push('f',hydrant.x,hydrant.y,['hydrant',rnd(hydrant.x),rnd(hydrant.y),round(toRoad,4),''])
     if length<40:continue
     for s in np.arange(15+rng.uniform(1,5),length-14,7.1):
      if rng.uniform()>.52 or total<=n or 'FULTON ST' in label or 'FLEET ST' in label:continue
      t=bound-sign*1.34
      a1=pt(s,t)
      if not all(road.contains(pt(s+sf,t+tf)) for sf in (-2.45,2.45) for tf in (-.84,.84)):continue
      if not clear(a1,1.45):continue
      theta=math.atan2(dx,dz)+(0 if (way==1 or (not way and sign>0)) else math.pi)
      push('v',a1.x,a1.y,[rnd(a1.x),rnd(a1.y),round(theta,4),int(rng.integers(0,8))])
     # Ordinary activity is simulated. Keep all characters off the roadway.
     for s in np.arange(12+rng.uniform(0,10),length-9,rng.uniform(13,24) if major else rng.uniform(24,43)):
      u=pt(s,bound+sign*rng.uniform(1.37,2.87))
      if not walk.contains(u) or not clear(u,1.4):continue
      angle=math.atan2(dx,dz)+rng.normal(0,.21)+(math.pi if rng.uniform()>.51 else 0)
      push('p',u.x,u.y,[rnd(u.x),rnd(u.y),round(angle,4),int(rng.integers(0,10))])
 print('roads',len(streets),'crossings',len(cross),flush=True)
 streetIndex=STRtree(streets)
 for p in load(cache/'subway.json'):
  if p['borough']!='B' or p['entrance_type']!='Stair':continue
  x,z=xz(float(p['entrance_longitude']),float(p['entrance_latitude']))
  q=Point(x,z)
  if not extent.contains(q) or not clear(q,1.):continue
  l=streets[streetIndex.nearest(q)]
  at=l.interpolate(l.project(q))
  dx=x-at.x;dz=z-at.y
  a=math.atan2(dx,dz)
  if road.contains(q):continue
  mta.append([rnd(x),rnd(z),round(a,4),p['stop_name'],p['daytime_routes']])
  push('s',x,z,mta[-1])
 # Keep the original seeded placement stream stable between survey revisions.
 supplements=list(ground_shells())
 new=STRtree(supplements)
 def outside(x,z,r=.52):
  return not len(new.query(Point(x,z),predicate='dwithin',distance=r))
 for t in parts.values():
  for k,i,r in [('f',1,.32),('v',0,1.46),('p',0,.51),('s',0,.86)]:t[k]=[q for q in t[k] if outside(q[i],q[i+1],r)]
 forestry=[q for q in forestry if outside(*q[:2],.39)]
 blocks=STRtree(buildings+supplements)
 # Store the long side facing a public sidewalk for each street frontage.
 for i,b in enumerate(load(cache/'model.json')):
  bid,sty,base,top,floor,seed,retail,rings,addr,ground=b
  if not ground or sty in [5,8,9,14] or top-base<4.2:continue
  coords=np.asarray(rings[0]).reshape(-1,2);best=[]
  for a,c in zip(coords,np.roll(coords,-1,axis=0)):
   dx,dz=c-a;length=math.hypot(dx,dz)
   if length<3.2:continue
   x,z=(c+a)*.5
   if not extent.contains(Point(x,z)):continue
   nx,nz=dz/length,-dx/length
   for d in [1.,2.4,4.,6.,8.5]:
    q=Point(x+d*nx,z+d*nz)
    if walk.contains(q):
     if clear(q,.27) and clear(Point(x+nx*.51,z+nz*.51),.18):
      best.append((d,-length,[i,*c.tolist(),*a.tolist(),d]))
     break
  for t in sorted(best)[:(2 if retail else 1)]:
   a=t[2];push('a',(a[1]+a[3])*.5,(a[2]+a[4])*.5,a)
 print('subway',len(mta),'tiles',len(parts),'totals', {k:sum(len(v[k]) for v in parts.values()) for k in 'acfrpvs'},flush=True)
 pack(out/'street.bin',parts)
 pack(out/'trees.bin',forestry)
 pack(out/'atlas.bin',{'roads':lines,'parks':[geom(one.simplify(2)) for g,p in features('parks') for one in polygons(g) if g.area>700 and g.intersects(extent)],'zones':{k:[geom(p.simplify(.5)) for p in polygons(g)] for k,g in districts.items()},
  'boundary':[geom(g.simplify(1)) for g in polygons(extent)],
  'core':[geom(g.simplify(.25)) for g in polygons(core)]})
 core_distance()
 write(cache/'street-model.json',parts)
 write(cache/'tree-model.json',forestry)
if __name__=='__main__':compile_street()
