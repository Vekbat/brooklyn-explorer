"""Locate NYC address points relative to city sidewalk data for local text search.
The result is an exterior viewpoint, not a claim about an individual entrance.
"""
from geo import *
from changes import ground_shells
from city import pack,rnd
from shapely.ops import nearest_points
from collections import Counter
def generate():
 shells=[g for g,p in features('buildings') if p['feature_code']!='2110' and extent.intersects(g)]
 shells.extend(ground_shells())
 wall=STRtree(shells)
 ground=[g.buffer(-.83,quad_segs=2) for layer in ['walks','plazas'] for g,p in features(layer) if extent.intersects(g)]
 ground=[g for g in ground if g.area>3.2]
 walks=STRtree(ground)
 model=load(cache/'model.json')
 bns={str(b[0]) for b in model if b[9]}
 index={};stats=Counter()
 for loc,p in features('addresses'):
  if loc.geom_type!='Point' or not extent.contains(loc):continue
  street=' '.join((p['full_street_name'] or '').split())
  num=(p['house_number'] or '').strip()
  if not num or not street or not num[0].isdigit() or p['bin'] not in bns:continue
  label=num+' '+street
  near=wall.nearest(loc)
  if shells[near].distance(loc)>5:continue
  def spot(i):
   path=ground[i]
   dist=path.distance(loc)
   if dist>21:return None
   a=nearest_points(path,loc)[0]
   if dist<2.6:
    # Move in from the curb-side edge, staying inside the mapped sidewalk.
    u,v=a.x-loc.x,a.y-loc.y
    if dist>.03:
     b=Point(loc.x+u*2.65/dist,loc.y+v*2.65/dist)
     c=nearest_points(path,b)[0]
     if c.distance(loc)>dist:a=c
   if a.distance(loc)<.6 or len(wall.query(a,predicate='dwithin',distance=.97)):return None
   return a
  a=spot(walks.nearest(loc))
  if a is None:
   options=[v for i in walks.query(loc,predicate='dwithin',distance=17) if (v:=spot(i)) is not None]
   if not options:
    stats['no_clear_path']+=1
    continue
   a=min(options,key=lambda v:loc.distance(v))
  dx=loc.x-a.x;dz=loc.y-a.y
  yaw=math.degrees(math.atan2(dx,-dz))
  v=[label,rnd(a.x),rnd(a.y),round(yaw,1),int(p['bin'])]
  if label in index:stats['aliases']+=1
  else:index[label]=v
 # These have a model-specific, verified perspective or an alternate public name.
 for label,bin,x,z,yaw in [('7 DEKALB AVE',3397861,14.75,60.84,-14),('70 FLEET ST',3397861,14.75,60.84,-14),('9 DEKALB AVE',3000370,42.3,109.8,355)]:
  index[label]=[label,x,z,yaw,bin]
 for name,bn,x,z in [('55 WILLOUGHBY ST',3430308,-321,-141.6),('47 WILLOUGHBY ST',3430308,-328,-141.85),('89 DEKALB AVE',3429317,277,117.2)]:
  pt=Point(x,z);a=nearest_points(pt,ground[walks.nearest(pt)])[1]
  if pt.distance(a)<3 and not len(wall.query(a,predicate='dwithin',distance=.9)):
   index[name]=[name,rnd(a.x),rnd(a.y),2,bn]
 # Later structures can precede a matching municipal address-point update.
 for name,bn,x,z,yaw in [
   ('386 FLATBUSH AVE EXTENSION',3000369,109.31,110.31,-49),('33 DEKALB AVE',3000369,116.84,125.91,-32),
   ('275 ATLANTIC AVE',3000605,-668,212,85),('362 LIVINGSTON ST',3335900,205,382,207),
   ('370 LIVINGSTON ST',3335904,232,394,207),('372 LIVINGSTON ST',3430019,247,402,207),
   ('150 LAWRENCE ST',3430710,-283,-69,268),('88 SCHERMERHORN ST',3002706,-619,53,204),
   ('131 CONCORD ST',3430709,-274,-745,3),('127 CONCORD ST',3430709,-276,-745,3),
   ('354 DEAN ST',3429497,271,853,206),('68 CLINTON AVE',3430484,1149,-504,261),
   ('556 BALTIC ST',3429322,-4,1067,207),('526 BALTIC ST',3395579,-106,1015,207),
   ('95 ROCKWELL PL',3430142,329,415,83),('555 FULTON ST',3000364,35,152,26),('1 3 AVE',3430062,251,527,117),('376 SCHERMERHORN ST',3430062,262,505,114)]:
  pt=Point(x,z)
  candidates=[nearest_points(pt,ground[i])[1] for i in walks.query(pt,predicate='dwithin',distance=10)]
  spots=[p for p in candidates if not len(wall.query(p,predicate='dwithin',distance=1.13))]
  if spots:
   a=min(spots,key=pt.distance)
   index[name]=[name,rnd(a.x),rnd(a.y),yaw,bn,{3000605:28,3335900:34,3335904:33,3430019:31,3430710:27,3002706:28,3430062:30,3000369:29 if name.startswith('386') else 10}.get(bn,10)]
  else:print('Review approach',name)
 pack(out/'addresses.bin',list(index.values()))
 print('Verified usable sidewalk approaches',len(index),stats)
 for key in ('7 DEKALB AVE','9 DEKALB AVE','100 WILLOUGHBY ST','388 BRIDGE ST','214 DUFFIELD ST','122 PACIFIC ST','55 WILLOUGHBY ST','89 DEKALB AVE'):print(key,index.get(key))
if __name__=='__main__':generate()
