"""Compact, editable city geometry with measured roof breaks and per-district auditing."""
from geo import *
from changes import edits, add_parts
from terrain import Terrain,sections
import zlib,collections,datetime,cv2
import shapely.affinity as affinity
from shapely.geometry.polygon import orient
from scipy import ndimage as ndi
overrides=load(data/'overrides.json')
def pack(path,obj):
 path.write_bytes(zlib.compress(json.dumps(obj,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode(),7))
def rnd(x):return round(float(x),2)
def ring(r):
 return [round(float(v),2) for p in r.coords[:-1] for v in p]
def geom(g):
 g=orient(g,sign=1)
 return [ring(g.exterior)]+[ring(r) for r in g.interiors if Polygon(r).area>2]
def style_for(lot,p,h,area,yr,s):
 lu=lot.get('landuse','')
 if area<35 or h<5.3:return 14
 if yr>1995:
  if h>65:return [3,4,4,7,11,10,3,4,11,7][s%10]
  return [3,4,10,1,3,2,3][s%7]
 if h>72:
  if yr<1942:return 12
  return 4 if s%2==0 else 3
 if 1940<yr<1996 and h>25:return 3 if lu in ['05','5','8','08'] else 1
 if lu in ['8','08']:return 12
 if lu in ['6','7','06','07'] or area>640 and yr<1940:return 2
 if area<=245 and h<20:return 0 if s%5 else 1
 return 1 if s%4 else 12
def get_year(p,lot):
 yr=int(float(p.get('construction_year') or '0')) or int(float(lot.get('yearbuilt') or '0'))
 return yr if yr>1600 else 1930
def to_segments(poly,lower,height,style,floorCount,p):
 # Recover setbacks of larger, pre-survey blocks from measured upper returns.
 # Ignore missing or conflicting clouds and extract only broad, stable tiers.
 if poly.area<345 or height<12 or style==14 or int(p.get('construction_year') or 0)>2017:return None
 x,z,X,Z=poly.bounds
 if max(X-x,Z-z)>290:return None
 i0,j0=int(x*2)+4606,int(z*2)+4606
 if min(i0,j0)<0 or max(X,Z)>1788:return None
 im=surface[j0:int(Z*2)+4611,i0:int(X*2)+4611]
 if not im.size:return None
 def pts(r):return np.rint(np.asarray(r.coords)*2+np.array([4607.5-i0,4607.5-j0])).astype('int32')
 mask=cv2.fillPoly(np.zeros(im.shape,np.uint8),[pts(r) for r in (poly.exterior,*poly.interiors)],1)
 inside=cv2.erode(mask,np.ones((4,4),np.uint8))!=0
 if inside.sum()<200:return None
 data=im[inside]
 roof=lower+height
 z95=np.percentile(data,95)
 if abs(z95-roof)>max(8,.17*height) or np.median(data)<lower+4:return None
 zlow=np.percentile(data,17)
 if z95-zlow<5.2:return None
 # Elevation modes provide reconstruction planes, then simplify with near-rectangular snapping.
 hist=np.bincount(np.clip(np.rint(data-lower).astype(int),0,410),minlength=412)
 hist=ndi.gaussian_filter1d(hist.astype(float),1.1)
 levels=[k+lower for k in range(4,408) if hist[k]>=hist[k-1] and hist[k]>hist[k+1] and hist[k]>.019*len(data) and k<height+7]
 if len(levels)<2 or levels[-1]-levels[0]<4.6:return None
 levels=levels[:5]
 if abs(levels[-1]-roof)<7:levels[-1]=roof
 elif levels[-1]<roof-7:return None
 if levels[0]<lower+3.5:return None
 pieces=[(poly,0,levels[0])]
 kernel=np.ones((5,5),np.uint8)
 for bottom,top in zip(levels,levels[1:]):
  if top-bottom<3:continue
  valid=((im>(top+bottom)*.5)&(mask!=0)).astype(np.uint8)
  clean=cv2.morphologyEx(cv2.morphologyEx(valid,cv2.MORPH_CLOSE,kernel),cv2.MORPH_OPEN,kernel)
  lines=cv2.findContours(clean,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]
  for line in lines:
   if cv2.contourArea(line)<max(120,.05*poly.area):continue
   arr=(np.array(cv2.approxPolyDP(line,2.45,True)).reshape(-1,2)+np.array([i0-4607.5,j0-4607.5]))*.5
   if len(arr)<3:continue
   h=Polygon(arr).buffer(0)
   if h.is_empty or h.area<24:continue
   rect=enclosing_rectangle(h)
   if rect.area>0 and h.area/rect.area>.905:h=rect
   q=h.intersection(poly).simplify(.63)
   for g in polygons(q):
    if g.area>29:pieces.append((g,bottom,top))
 if len(pieces)<2 or max(x[2] for x in pieces)<roof-7:return None
 return [[b,t,style,max(1,round((t-(b or lower))*floorCount/height)),g] for g,b,t in pieces]
def chunk(x,z):return (math.floor((x+128)/256),math.floor((z+128)/256))
def ground_at(x,z):return max(1.1,elev(x,z))
def parts(g,p,lot,stats):
 bid=p['bin']
 seed=int(p['doitt_id'])%65521
 year=get_year(p,lot)
 area=g.area
 floors=float(lot.get('numfloors') or 0)
 height=float(p['height_roof'] or '0')*ft
 if height<1.7 or height>510:
  stats['heightEstimated']+=1
  height=max(3.2,min(145,(floors if floors>0 and area>45 else 1.2)*3.21))
 x,z=g.representative_point().coords[0]
 b=ground_at(x,z)
 if b<1.2 and float(p['ground_elevation'] or 0)>0:b=float(p['ground_elevation'])*ft
 usage=int(float(lot.get('retailarea') or 0)>0)
 sty=style_for(lot,p,height,area,year,seed)
 floors=round(floors) if floors and 2.45<height/floors<5.15 else max(1,round(height/(3.2 if sty in [0,1,4,7,11] else 3.76)))
 o=overrides.get(bid,{})
 name=o.get('name') or lot.get('address') or p.get('name') or ''
 sty=o.get('style',sty)
 if 'parts' in o:
  tiers=[[a,c,s,n,Polygon(coords) if coords else g] for a,c,s,n,coords in o['parts']]
  stats['handShaped']+=1
 else:
  tiers=to_segments(g,b,height,sty,floors,p) if year<=2017 else None
  if tiers:stats['surveySegmented']+=1
  else:
   bottom=0
   if p['feature_code']=='2110':bottom=b+max(3,height-5)
   tiers=[[bottom,b+height,sty,floors,g]]
 # [bin, style, foot datum, roof datum, floors, facade seed, retail, rings, address, base flag]
 for n,(bottom,top,st,num,poly) in enumerate(tiers):
  if poly.geom_type!='Polygon' or poly.area<.4:continue
  yield [int(bid),st,rnd(bottom or b),rnd(top),num,seed,usage if n==0 else 0,geom(poly),name if n==0 else '',int(not bottom)]
def inspect_dob(records):
 certs=collections.defaultdict(list);perms=collections.defaultdict(list)
 for row in load(cache/'certificates.json'):
  if 'issued' not in row.get('c_of_o_status','').lower():continue
  dt=row.get('c_of_o_issuance_date','')[:8]
  try:dt=datetime.datetime.strptime(dt,'%m/%d/%y').date().isoformat()
  except:continue
  if dt<='2026-12-13':certs[row['bin']].append(dt)
 for row in load(cache/'dob.json'):
  if row.get('c_o_issue_date') and row['c_o_issue_date'][:10]<='2026-12-13':certs[row['bin_number']].append(row['c_o_issue_date'][:10])
 for row in load(cache/'permits.json'):
  if 'demolition' in row.get('work_type','').lower() and row['issued_date'][:10]<='2026-12-13':perms[row['bin']].append(row['issued_date'][:10])
 reports=[]
 for g,p in records:
  b=p['bin']
  if p['feature_code']!='2100' and b not in edits:continue
  if g.distance(Point(0,0))<500 or int(p['construction_year'] or 0)>=2024 or b in perms or b in edits:
   reports.append(dict(bin=b,lot=p['mappluto_bbl'],year=p['construction_year'],geometryEdit=p['last_edited_date'][:10],latestCO=max(certs[b],default=None),latestDemolitionPermit=max(perms[b],default=None),curated=b in overrides or b in edits))
 write(root/'docs/construction-audit.json',reports)
def build():
 lots={p['bbl'].split('.')[0]:p for p in load(cache/'lots.json')['features']}
 records=[(g,p) for g,p in features('buildings') if extent.buffer(60).intersects(g)]
 inspect_dob(records)
 allParts=[]
 ids=set()
 stats=collections.Counter()
 coverage={k:collections.Counter() for k in list(districts)[:7]}
 for k in districts:shapely.prepare(districts[k])
 for geo,p in records:
  fid=p['doitt_id']
  if fid in ids:continue
  ids.add(fid)
  zone=[k for k in coverage if districts[k].intersects(geo)]
  for k in zone:coverage[k]['sourceFeatures']+=1
  if p['bin'] in edits:
   stats['represented']+=1
   for k in zone:coverage[k]['represented']+=1
   continue
  g=geo.simplify(.19)
  lot=lots.get(p['mappluto_bbl'],lots.get(p['base_bbl'],{}))
  candidates=[]
  for one in polygons(g):
   if one.area>=.4:candidates+=list(parts(one,p,lot,stats))
  if candidates:
   stats['represented']+=1
   for k in zone:
    coverage[k]['represented']+=1
    coverage[k]['estimatedHeights']+=int(float(p['height_roof'] or 0)*ft<1.7)
  else:stats['degenerate']+=1
  allParts.extend(candidates)
 add_parts(allParts,records,stats,coverage,ground_at,geom)
 # Single footprint ID per main feature, never duplicated for a second neighborhood.
 outer=[]
 for g,p in features('skyline-buildings'):
  if p['doitt_id'] in ids:continue
  x,z=g.centroid.coords[0]
  if x<-6150 or z<-6150 or x>4080 or z>4080:continue
  h=float(p['height_roof'] or 0)*ft
  b=max(2.5,float(p['ground_elevation'] or 0)*ft)
  if (x*x+z*z)>3700**2 and h<50:continue
  for one in polygons(g.simplify(1.7)):
   if one.area>24:outer.append([round(b,1),round(h,1),ring(one.exterior),int(p['bin'])])
 print('stats',stats,'districts',coverage,'outer',len(outer),flush=True)
 write(root/'docs/coverage.json',dict(stats=stats,source=len(records),districts=coverage,components=len(allParts),distant=len(outer)))
 pack(out/'buildings.bin',allParts)
 pack(out/'skyline.bin',outer)
 write(cache/'model.json',allParts)
if __name__=='__main__':
 elev=Terrain()
 surface=np.load(cache/'surface.npy',mmap_mode='r')
 build()
