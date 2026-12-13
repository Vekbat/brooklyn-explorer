"""Reconstruct the Lower Manhattan shore in the local East-Up-South frame.

Independent distant scenery. The viewer uses data/eastbank.json directly.
"""
from geo import *
import argparse, sys, hashlib, zlib
from datetime import datetime
from zoneinfo import ZoneInfo
import requests
from concurrent.futures import ThreadPoolExecutor

work=root/'evidence'
src=data/'eastbank.json'
strip=Polygon([(-3330,-975),(-2380,-1960),(-1560,-2440),(-500,-3180),(440,-3480),(460,-2780),(-550,-2260),(-1250,-1790),(-2230,-699),(-2860,-550)])
service='https://data.cityofnewyork.us/resource/'
inputs={
 'battery':('5zhs-2jue','the_geom,bin,doitt_id,construction_year,ground_elevation,height_roof,last_edited_date',''),
 'pier':('6hbv-tek4','the_geom,source_id,sub_code,elevation,status',''),
 'elevated':('r9cu-9r7b','the_geom,source_id,sub_code,name,status',''),
 'fdr':('inkn-q76z','the_geom,physicalid,full_street_name,streetwidth,number_total_lanes,trafdir,from_level_code,to_level_code', " AND (upper(full_street_name) like '%FDR%' OR upper(full_street_name) like '%FRANKLIN D%' OR upper(full_street_name) like '%SOUTH STREET%')"),
}
def fetch(k,force=False):
 key,fields,extra=inputs[k]
 name=work/('eastbank-'+k+'.json')
 if name.exists() and not force:return load(name)
 url=service+key+'.geojson'
 geom=transform(ll,box(-2467,-1120,-2400,-1080) if k=='battery' else strip)
 where="intersects(the_geom, '"+shapely.to_wkt(geom,rounding_precision=7)+"')"+extra
 r=requests.get(url,params={'$where':where,'$select':fields,'$limit':4000},timeout=50)
 if not r.ok:print(r.text[:400])
 r.raise_for_status()
 features=r.json()['features']
 assert 0<len(features)<4000, (k,len(features))
 rows=dict(url=url,query=where,select=fields,retrieved=str(datetime.now(ZoneInfo('America/New_York')).date()),features=features)
 print('Got',k,len(features))
 write(name,rows)
 return rows

def layer(k):
 for f in fetch(k)['features']:
  yield project(f['geometry']),f['properties']

def landline():
 return max(polygons(next(g for g,p in features('land') if p['boroname']=='Manhattan')),key=lambda p:p.area)

def masses():
 for lo,h,r,b,typ,k in json.loads(zlib.decompress((out/'skyline.bin').read_bytes())):
  if k:
   g=Polygon(np.array(r).reshape(-1,2))
   if g.centroid.within(strip):yield g,b,round(lo+h,1)

def chart(x,z,X,Z,scale,label):
 from PIL import Image, ImageDraw
 im=Image.new('RGB',(int((X-x)*scale),int((Z-z)*scale)),'#6888ad')
 d=ImageDraw.Draw(im)
 pt=lambda a:((a[0]-x)*scale,(a[1]-z)*scale)
 def fill(g,c):
  for a in polygons(g.intersection(box(x,z,X,Z))):
   d.polygon(list(map(pt,a.exterior.coords)),fill=c,outline='#444452')
 fill(landline(),'#dcd3bc')
 for a,p in layer('pier'):
  if p['sub_code']!='280040':fill(a,'#c9aa6c')
 for a,p in layer('elevated'):fill(a,'#a4a1ac')
 for a,p in layer('fdr'):
  d.line(list(map(pt,shapely.get_coordinates(a))),fill='#dd4114',width=1)
 for a,b,h in masses():
  fill(a,'#777864')
  if a.centroid.within(box(x,z,X,Z)) and a.area>350:d.text(pt(a.centroid.coords[0]),str(b),fill='#fff',anchor='mm')
 for x1 in range(math.ceil(x/50)*50,X,50):
  for z1 in range(math.ceil(z/50)*50,Z,50):
   a,b=pt((x1,z1))
   d.line([(a-3,b),(a+3,b)],fill='#314359')
   d.line([(a,b+3),(a,b-3)],fill='#314359')
   if x1%100==0 and z1%100==0:d.text((a+3,b-3),str(x1)+','+str(z1),fill='#10213c',stroke_width=1,stroke_fill='#e5e4dc')
 im.save(work/('eastbank-'+label+'.png'))

def charts():
 # QA references only. OTI is credited under CC BY 4.0 in docs/EASTBANK.md.
 import ortho
 for x,z,X,Z,scale,label in [
   (-2920,-1430,-1900,-810,1.5,'south'),
   (-2040,-1940,-1142,-1210,1.5,'market'),
   (-1460,-2380,50,-1790,1,'north')]:
  chart(x,z,X,Z,scale,label)
 for x,z,w,h,scale,name in [
   (-2715,-1268,460,320,2,'terminal'),(-2250,-1545,420,470,2,'lower'),
   (-1860,-1740,380,340,3,'seaport'),(-1560,-2220,855,378,1.5,'north')]:
  im=ortho.read(x,z,w,h,(int(w*scale),int(h*scale)),19)
  im.save(work/('eastbank-oti-'+name+'.jpg'),quality=94)

def coords(g):
 r=np.round(np.asarray(g.exterior.coords)[:-1],2)
 return r.reshape(-1).tolist()

def road():
 # A single through section following the two main carriageways. The
 # southbound centerline follows the water side of the island toward the
 # terminal. The last 800 m use the measured transportation structure outline.
 viaduct=next(g for g,p in layer('elevated') if p['source_id']=='21230000025.0')
 segments=[shapely.get_coordinates(g) for g,p in layer('fdr') if p['full_street_name']=='FRANKLIN D ROOSEVELT DR' and p['trafdir']=='TF']
 spine=sorted([tuple(v) for s in segments for v in s if -2218<v[0]<-806])
 spine=[(-2215.,-1250.)]+spine
 spine=sorted(set(spine))
 spine+=[(-770.,-2074.),(-690.,-2090.),(-543.,-2119.),(-152.,-2179.),(29.,-2195.)]
 line=LineString(spine).simplify(.22)
 assert line.is_simple
 surfA,surfB=(np.load(cache/(k+'.npy'),mmap_mode='r') for k in ('seaport','surface'))
 def estimate(x,z):
  for grid,start in [(surfA,3200),(surfB,2304)]:
   i,j=round((x+start)*2),round((z+start)*2)
   if min(i,j)<4 or max(i,j)>len(grid)-5:continue
   a=grid[j-4:j+5,i-4:i+5]
   if np.count_nonzero(a>0)>36:return float(np.median(a[a>0]))
  return float('nan')
 # Feet of the existing upper bridge structures and ramps produce higher
 # returns. Use the through alignment for the road passing beneath them.
 controls=np.array([[-2215,2.13],[-2183,3.33],[-2135,6.51],[-2100,8.78],[-2086,9.28],[-2039,9.67],[-1962,10.13],[-1832,11.04],[-1787,10.97],[-1696,10.38],[-1649,10.19],[-1552,9.43],[-1480,9.02],[-1438,9.26],[-1340,10.01],[-1270,10.45],[-1154,10.58],[-1120,10.5],[-1070,9.42],[-970,9.02],[-820,9.80],[-720,10.32],[-470,11.52],[-420,11.8],[-270,11.02],[-120,10.05],[-20,4.9],[30,3.12]])
 samples=[]
 cuts=[]
 for s in np.linspace(0,line.length,math.ceil(line.length/17.5)+1):
  p=line.interpolate(s)
  l=line.interpolate(max(0,s-11));r=line.interpolate(min(line.length,s+11))
  dist=l.distance(r)
  u,v=(l.y-r.y)/dist,(r.x-l.x)/dist
  at=lambda t:(p.x+t*u,p.y+t*v)
  hits=shapely.get_coordinates(LineString([at(-44),at(44)]).intersection(viaduct))
  lo,hi=-7,15.8
  for i in range(0,len(hits)-1,2):
   a,b=(u*(x-p.x)+v*(z-p.y) for x,z in hits[i:i+2])
   if a<1 and b>4:
    lo,hi=max(-9.9,a),min(20.5,b)
  level=float(np.interp(p.x,controls[:,0],controls[:,1]))
  cx,cz=at((hi+lo)*.5)
  half=np.clip((hi-lo)*.5,10.55,13.4)
  cuts.append([*at((hi+lo)*.5-half),*at((hi+lo)*.5+half),level])
  actual=estimate(cx,cz)
  if np.isfinite(actual):samples.append(abs(actual-level))
 assert len(samples)>70 and np.median(samples)<.35
 cuts=np.round(cuts,2).tolist()
 deck=shapely.union_all([Polygon([a[:2],a[2:4],b[2:4],b[:2]]) for a,b in zip(cuts,cuts[1:])])
 overlap=deck.intersection(viaduct).area/deck.area
 assert overlap>.93
 return cuts,dict(measuredSections=len(samples),structureCoveragePercent=round(100*overlap,1),
  medianAbsoluteDifferenceM=round(float(np.median(samples)),3),returnsWithinHalfMetre=sum(d<.5 for d in samples),
  minElevationM=round(min(x[-1]for x in cuts),2),maxElevationM=round(max(x[-1]for x in cuts),2),spineM=round(line.length,1))

def build():
 rows={b:(g,h) for g,b,h in masses()}
 battery,prop=next(layer('battery'))
 assert prop['bin']=='1000003' and 1000003 not in rows
 assert all(i in rows for i in (1085792,1075697,1087760,1090738,1090548))
 # Retain the angular perimeter, unify pier decks with the land and close
 # narrow seams. Building outlines are excluded from the hydrographic decks.
 island=landline()
 limit=box(-3250,-3080,350,-800)
 pieces=[island.intersection(limit)]
 pile=[]
 for g,p in layer('pier'):
  if p['sub_code']=='280040' or p['source_id']=='0.0':continue
  if p['sub_code']=='282000':
   if g.area>610:pieces.append(g.intersection(limit))
   continue
  pieces.append(g)
  if p['sub_code']=='281000':pile.extend(coords(z.simplify(.8)) for z in polygons(g))
 union=shapely.union_all(pieces).buffer(1.05,join_style=2).buffer(-1.05,join_style=2)
 base=max(polygons(union),key=lambda g:g.area)
 base=Polygon(base.exterior).simplify(.61)
 assert base.is_valid
 plate=coords(base)
 assert Polygon(np.asarray(plate).reshape(-1,2)).is_valid
 runs=road()
 bank=next(polygons(battery)).simplify(.42)
 assert all(bank.intersection(g).area<1 for g,h in rows.values() if bank.intersects(g))
 result=dict(island=plate,slips=pile,fdr=runs[0],battery=coords(bank))
 stats=dict(shoreVertices=len(plate)//2,slips=len(pile),sections=len(runs[0]),fit=runs[1],
   batteryFootprintM2=round(battery.area,2),baseElevFt=prop['ground_elevation'],heightFt=prop['height_roof'],
   existing={b:h for b,(g,h) in rows.items() if b in (1085792,1075697,1087760,1090738,1090548)})
 return result,stats

def check_controls(r):
 g=Polygon(np.asarray(r['island']).reshape(-1,2))
 assert g.is_valid and g.area>1e6
 for name in ['battery','island']:
  ring=Polygon(np.asarray(r[name]).reshape(-1,2))
  assert ring.is_valid
 battery=Polygon(np.asarray(r['battery']).reshape(-1,2))
 assert 5000<battery.area<5400 and g.intersection(battery).area/battery.area>.94
 for b in [(-2160,-1078),(-1901,-1281),(-1575,-1618),(-1672,-1472),(-1621,-1531)]:
  assert g.contains(Point(*b)),b
 for b in [(-1950,-1210),(-1770,-1473),(-1695,-1577),(-1306,-1800)]:
  assert g.distance(Point(*b))>3,b
 cuts=r['fdr']
 assert len(cuts)>130
 all_sections=[]
 for a,b in zip(cuts,cuts[1:]):
  x,z,X,Z,h=a
  y,w,Y,W,k=b
  quad=Polygon([(x,z),(X,Z),(Y,W),(y,w)])
  assert 17<math.hypot(X-x,Z-z)<28 and quad.is_valid and 220<quad.area<520,(a,b,quad.area)
  assert 2<=h<=12.5 and abs(k-h)<1.55
  all_sections.append(quad)
 assert sum(q.area for q in all_sections)-shapely.union_all(all_sections).area<.01
 if (out/'skyline.bin').exists():
  ids={b for lo,h,r,b,typ,k in json.loads(zlib.decompress((out/'skyline.bin').read_bytes()))}
  assert 1000003 not in ids,'Battery Maritime now covered. Remove custom mass.'
  assert all(b in ids for b in [1085792,1075697,1087760,1090738,1090548])

def audit(stats):
 for key in inputs:
  obj=fetch(key)
  meta=load(cache/(inputs[key][0]+'.metadata.json'))
  stats[key]={k:v for k,v in obj.items() if k!='features'}
  stats[key].update(count=len(obj['features']),name=meta['name'],
   portalUpdated=str(datetime.fromtimestamp(meta['rowsUpdatedAt'],ZoneInfo('America/New_York')).date()),
   digest=hashlib.sha256((work/('eastbank-'+key+'.json')).read_bytes()).hexdigest())
 (work/'eastbank-survey.json').write_text(json.dumps(stats,indent=2)+'\n')

if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('--write',action='store_true')
 p.add_argument('--report',action='store_true')
 p.add_argument('--check',action='store_true')
 p.add_argument('--fetch',action='store_true',help='cache missing NYC vector extracts and exit')
 p.add_argument('--maps',action='store_true',help='write QA plots and projected OTI reference frames')
 p.add_argument('--refresh',action='store_true',help='update all four extracts before processing')
 args=p.parse_args()
 work.mkdir(exist_ok=True)
 if args.fetch or args.refresh:
  with ThreadPoolExecutor(3) as pool:list(pool.map(lambda k:fetch(k,args.refresh),inputs))
 if args.fetch:sys.exit(0)
 if args.maps:charts()
 if args.check:check_controls(load(src));print('Shoreline, FDR and skyline controls verified')
 else:
  obj,stats=build()
  print(json.dumps(stats,indent=2))
  check_controls(obj)
  if args.write:write(src,obj)
  else:assert obj==load(src),'Review changes before --write'
  if args.report:audit(stats)

