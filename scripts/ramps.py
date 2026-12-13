"""Match historical DOT ramp surveys to current modeled curb edges.
Outputs an enriched street.bin. The original street-model.json remains intact.
Width is treated as inches, height and side flares are illustrative. No accessibility claim.
"""
from geo import *
from fetch import get,datasets
from city import pack,rnd
from terrain import Terrain
from collections import Counter,defaultdict
from affine import Affine
import zlib
import rasterio.features as rf
import cv2

def paintMask(road):
 # One byte per metre, averaged from 25 samples and bilinearly reconstructed in
 # the ink shader. Distance to the physical edge drives the alpha test.
 size,ss=4096,5
 image=np.zeros((size,size),dtype='uint8')
 geos=[p for p in polygons(road)]
 tree=STRtree(geos)
 for j in range(0,size,256):
  x,z=-2304,-2304+j
  active=[geos[i] for i in tree.query(box(x,z,x+size,z+256))]
  if active:
   mask=rf.rasterize(active,out_shape=(256*ss,size*ss),transform=Affine(1/ss,0,x,0,1/ss,z),dtype='uint8',default_value=255)
   image[j:j+256]=cv2.resize(mask,(size,256),interpolation=cv2.INTER_AREA)
 (out/'roadmask.bin').write_bytes(zlib.compress(image.tobytes(),9))

def main():
 datasets['ramps']='ufzp-rrqu'
 get('ramps')
 parts=load(cache/'street-model.json')
 curbs=[]
 index=[]
 for name,d in parts.items():
  for row in d['c']:
   index.append(name)
   curbs.append(LineString(np.asarray(row).reshape(-1,2)))
  d['c']=[]
 tree=STRtree(curbs)
 walks=shapely.union_all([g for k in ['walks','plazas'] for g,p in features(k)],grid_size=.01)
 roads=shapely.union_all([g for g,p in features('roads') if p['sub_code']!='350030'],grid_size=.01)
 shapely.prepare(walks);shapely.prepare(roads)
 # A mapped plaza can occupy the retired section of an older roadbed.
 paintMask(roads.difference(walks,grid_size=.017))
 h=Terrain()
 woody=STRtree([Point(*row[:2]) for row in load(cache/'tree-model.json')])
 result=Counter()
 years=Counter()
 reason=Counter()
 occupied=defaultdict(list)
 cuts=defaultdict(list)
 movements=[]
 def candidates(x,z):
  return [(i,j) for i in range(math.floor(x/3)-1,math.floor(x/3)+2) for j in range(math.floor(z/3)-1,math.floor(z/3)+2)]
 # Prefer recorded warning panels on closely spaced compound corners.
 rows=sorted(features('ramps'),key=lambda v:(v[1].get('dws_conditions')!='Good Condition',int(v[1]['rampid'])))
 for p,props in rows:
  if not extent.contains(p):continue
  years[str(props.get('geocyclora'))[:4]]+=1
  i=tree.nearest(p)
  line=curbs[i]
  if line.distance(p)>2.2:reason['over2.2mFromCurb']+=1;continue
  if line.length<1.28:reason['shortEdge']+=1;continue
  center=line.project(p)
  half=line.length
  def along(dist):
   if line.is_closed:dist%=half
   return np.array(line.interpolate(min(half,max(0,dist))).coords[0])
  pos=along(center);x,z=pos
  # Estimate the local curb tangent across a door-width arc, then face the sidewalk.
  t=along(center+.69)-along(center-.69)
  if np.linalg.norm(t)<.49:reason['ambiguousTurn']+=1;continue
  t=t/np.linalg.norm(t)
  n=np.array([-t[1],t[0]])
  test=lambda sign:walks.contains(Point(pos+n*sign*.66)) and roads.contains(Point(pos-n*sign*.45))
  if test(1):pass
  elif test(-1):n=-n;t=-t
  else:reason['noWalkRoadPair']+=1;continue
  width=float(props.get('ramp_width') or 0)*.0254
  if width<.79 or width>3.12:width=1.31
  width=min(width,2.36)
  # Keep the panel on the walk. Curved corners sometimes need a narrower face.
  def at(u,v):return Point(pos+u*t+v*n)
  while width>=.91 and not all(walks.covers(at(u,v)) for u in (-width*.476,0,width*.476) for v in (.28,.78,1.06)):
   width-=.12
  if width<.91:reason['incompatibleFlare']+=1;continue
  panel=Polygon([at(a*width,b) for a,b in [(-.5,.115),(.5,.115),(.5,.819),(-.5,.819)]])
  if len(woody.query(panel,predicate='dwithin',distance=.175)):
   reason['mappedTree']+=1;continue
  if any(panel.intersection(q).area>.015 for b in candidates(x,z) for q in occupied[b]):
   reason['intersectingPads']+=1;continue
  if max(abs(h(x,z)-h(*q)) for q in list(panel.exterior.coords))>.234:
   reason['steepOrDeck']+=1;continue
  occupied[(math.floor(x/3),math.floor(z/3))].append(panel)
  kind=props.get('dws_conditions','')
  formal=int(kind in ['Good Condition','Defective'])
  result['warning' if formal else 'concrete']+=1
  movements.append(float(p.distance(Point(x,z))))
  parts[index[i]].setdefault('u',[]).append([int(props['rampid']),rnd(x),rnd(z),round(t[0],5),round(t[1],5),rnd(width),formal])
  cut=Point(x,z).buffer(width*.5+.025,quad_segs=8)
  for j in tree.query(cut,predicate='intersects'):cuts[j].append(cut)
 for i,line in enumerate(curbs):
  g=line.difference(shapely.union_all(cuts[i])) if cuts[i] else line
  for segment in shapely.get_parts(g):
   if segment.geom_type=='LineString' and segment.length>.017:
    parts[index[i]]['c'].append([rnd(a) for q in segment.coords for a in q])
 # Screen the procedural corner props against the surveyed panel footprint.
 panels=STRtree([g for lst in occupied.values() for g in lst])
 removed=Counter()
 for cell in parts.values():
  for key in ['f','p']:
   keep=[]
   for prop in cell[key]:
    pt=Point(*(prop[1:3] if key=='f' else prop[:2]))
    if len(panels.query(pt,predicate='dwithin',distance=.249)):
     removed[prop[0] if key=='f' else 'pedestrian']+=1
    else:keep.append(prop)
   cell[key]=keep
 served=sum(result.values())
 assert served==len(movements) and served+sum(reason.values())==sum(years.values())
 audit=dict(proceduralExclusions=removed,input=sum(years.values()),captureYears=years,visualized=served,treatments=result,excluded=reason,medianCurbOffsetM=round(float(np.median(movements)),3),maxCurbOffsetM=round(max(movements),3))
 write(root/'docs/ramps.json',audit)
 pack(out/'street.bin',parts)
 print(audit)
if __name__=='__main__':main()
