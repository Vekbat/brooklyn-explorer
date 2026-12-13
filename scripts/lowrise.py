"""Check low buildings and garages for a visible face along a public sidewalk.
A tag describes the design used for one edge, not an observed business or use.
See docs/LOWRISE.md for selection and limitations.
"""
from geo import *
from terrain import Terrain
from shapely.ops import nearest_points
from collections import Counter
import argparse

def survey():
 props={(int(f['properties']['bin']),int(f['properties']['doitt_id'])%65521):f['properties'] for f in load(cache/'buildings.json')['features']}
 lots={f['bbl'].split('.')[0]:f for f in load(cache/'lots.json')['features']}
 blocks=load(cache/'model.json')
 polys=[Polygon(np.array(b[7][0]).reshape(-1,2)) for b in blocks]
 index=STRtree(polys)
 walk=STRtree([g for g,p in features('walks')])
 terrain=Terrain()
 entries=[]
 counts=Counter()
 for i,b in enumerate(blocks):
  bin,style,base,top,stories,seed,retail,rings,name,ground=b
  if style!=14 or not ground:continue
  prop=props.get((bin,seed),{})
  lot=lots.get(prop.get('mappluto_bbl'),{})
  cls=lot.get('bldgclass','')[:1]
  code=prop.get('feature_code')
  if code not in ('2100','5110') or bin in (3000200,3000199):continue
  outline=polys[i]
  if outline.area<12 or top-base<2.21 or top-base>6.5:continue
  # Garage explicitly mapped by OTI or assessed by DOF. A short building on
  # a mixed-use parcel may instead be a rear extension or a storage shed.
  shop=code=='2100' and (cls=='K' or retail and cls in ('R','S','C','D')) and outline.area>48
  kind=1 if shop else 2 if code=='5110' or cls=='G' else 3 if cls in ('E','F','U') else 4
  opts=[]
  def gap(x,z,tx,tz):
   a=Point(x+.16*tx,z+.16*tz)
   ray=LineString([a,(x+7.15*tx,z+7.15*tz)])
   result=10000
   for k in walk.query(ray,predicate='intersects'):
    section=ray.intersection(walk.geometries[k]);f=nearest_points(a,section)[1]
    trav=a.distance(f)
    if trav>6.9:continue
    if not len(index.query(LineString([a,f]) if trav>.01 else a,predicate='dwithin',distance=.062)):
     result=min(result,trav)
   return result
  for j,(a,c) in enumerate(zip(list(outline.exterior.coords),list(outline.exterior.coords)[1:])):
   x,z=a;dx,dz=c[0]-x,c[1]-z;d=math.hypot(dx,dz)
   if d<(3.45 if shop else 2.85) or d>96:continue
   if not extent.contains(Point(x+.5*dx,z+.5*dz)):continue
   gaps=[gap(x+t*dx,z+t*dz,dz/d,-dx/d) for t in (.204,.5,.796)]
   if max(gaps)>7.15:continue
   ys=[terrain(x+t*dx,z+t*dz) for t in np.linspace(0,1,7)]
   if min(ys)<.7 or max(ys)-min(ys)>min(1.8,.14*d) or top-max(ys)<(3.12 if shop else 2.1):continue
   if max(abs(y-base) for y in ys)>2.35:continue
   score=np.mean(gaps)-min(1.87,d*.114)
   opts.append((score,j,dx/d,dz/d,d,round(float(np.mean(gaps)),2)))
  selected=[]
  for score,j,u,v,length,setback in sorted(opts):
   if selected and (not shop or len(selected)>1 or abs(u*selected[0][0]+v*selected[0][1])>.45 or setback>4.1):continue
   entries.append([i,bin,seed,j,kind,setback])
   selected.append((u,v))
   counts[kind]+=1
 print('Inferred low-rise frontages',len(entries),'on',len({a[0] for a in entries}),'buildings',dict(counts))
 return entries

if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--write',action='store_true')
 args=parser.parse_args()
 result=survey()
 path=data/'lowrise.json'
 if args.write:write(path,result)
 else:assert result==load(path),'Review changed frontage selection before refreshing'

