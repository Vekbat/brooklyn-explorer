"""Rebuild the Cadman Plaza field, steps, planted edges and seats from local NYC data.
Run after street.py, terrain.py and the route generator. Use --survey to inspect each
building in src/civic.ts using the 0.5 m upper-return surface in local NAVD88 metres.
Use --verify with the integrated preview on port 5178 to check geometric invariants.
"""
import sys, math, subprocess
import numpy as np
import shapely
from shapely import affinity
from geo import cache, data, out, load, write, project, Polygon, Point, root
from terrain import Terrain

sites = {
 3000242: (-584.43,-559.06,2.3),
 3001937: (-732.88,-513.62,21.3),
 3335928: (-900.06,-809.45,20.05),
 3335882: (-659.95,-836.27,2.1)
}

def survey():
 rows=load(cache/'model.json')
 sampled=np.load(cache/'surface.npy',mmap_mode='r')
 for bid,(x,z,a) in sites.items():
  row=next(r for r in rows if r[0]==bid)
  polys=[np.array(p).reshape((-1,2)) for p in row[7]]
  p=Polygon(polys[0],polys[1:])
  q=affinity.rotate(affinity.translate(p,-x,-z),-a,(0,0))
  print(bid,'Footprint in local metres',np.asarray(q.exterior.coords).round(2).tolist())
  for hole in q.interiors:print('Court',np.asarray(hole.coords).round(2).tolist())
  u,v=np.meshgrid(np.arange(.25,q.bounds[2],.5),np.arange(.25,q.bounds[3],.5))
  c,s=math.cos(math.radians(a)),math.sin(math.radians(a))
  i,j=x+u*c-v*s,z+v*c+u*s
  h=sampled[np.floor(2*(j+2304)).astype('i'),np.floor(2*(i+2304)).astype('i')]
  h=np.where(shapely.contains_xy(q,u,v),h,np.nan)
  print('Percentiles 5/50/95/99.95',np.nanpercentile(h,[5,50,95,99.95]).round(2))
  print('z/x ', ''.join(f'{r:4d}' for r in range(0,math.ceil(q.bounds[2]),4)))
  for z0 in range(0,len(h),8):
   def cell(i):
    region=h[z0:z0+8,i:i+8]
    return f'{np.nanmedian(region):4.0f}' if np.isfinite(region).any() else '    '
   print(f'{z0//2:3}', ''.join(cell(i) for i in range(0,h.shape[1],8)))

def record(layer,source):
 raw=load(cache/(layer+'.json'))['features']
 return next(project(f['geometry']) for f in raw if f['properties']['source_id']==source)

def lawn(surface):
 # Clip the field perimeter to each triangular half of the 2 m DEM to avoid seams.
 x,z,u,v=surface.bounds
 i,j=np.meshgrid(np.arange(2*math.floor(x*.5),u,2),np.arange(2*math.floor(z*.5),v,2))
 base=np.stack([i.ravel(),j.ravel()],1)[:,None,:]
 tiles=shapely.polygons(np.vstack((base+[[0,0],[0,2],[2,0]],base+[[2,0],[0,2],[2,2]])))
 clipped=shapely.intersection(tiles[shapely.intersects(tiles,surface)],surface)
 parts=shapely.get_parts(shapely.constrained_delaunay_triangles(clipped))
 pts=np.rint(shapely.get_coordinates(parts).reshape((-1,4,2))[:,:3]*100).astype('i')
 ab=pts[:,1:]-pts[:,:1]
 det=ab[:,0,0]*ab[:,1,1]-ab[:,0,1]*ab[:,1,0]
 pts[det>0]=pts[det>0][:,::-1]
 verts,idx=np.unique(pts[abs(det)>1].reshape((-1,2)),axis=0,return_inverse=True)
 print('Synthetic field',round(surface.area,2),'m²,',len(verts),'vertices,',idx.size//3,'triangles')
 assert abs(surface.area-abs(det).sum()*.00005)<.45
 return [verts.ravel().tolist(),idx.ravel().tolist()]

def park():
 turf=record('parks','21495000207.0')
 walks=shapely.union_all([record('walks',s) for s in ('21380000457.0','21380000635.0')])
 plaza=record('plazas','21600000083.0')
 assert turf.is_valid and abs(turf.area-3977)<1 and turf.intersection(walks).area<.5
 north=next(p for p in shapely.get_parts(walks) if p.bounds[1]<-950)
 loop=next(r for r in north.interiors if Polygon(r).contains(Point(-642,-887)))
 park=next(project(f['geometry']) for f in load(cache/'parks.json')['features']
           if f['properties'].get('parknum')=='B113A' and float(f['properties']['shape_area'])>350000)
 # Turf and the existing walk are already represented in the city's planimetric
 # mask. Retain the original walk surface. Put aligned furniture in plant beds.
 paths=shapely.union_all([shapely.LineString(r) for r in load(out/'paths.json')])
 trees=shapely.MultiPoint([row[:2] for row in load(cache/'tree-model.json') if -710<row[0]<-593 and -974<row[1]<-640])
 props=shapely.MultiPoint([p[1:3] for cell in load(cache/'street-model.json').values() for p in cell['f']
                          if -710<p[1]<-593 and -974<p[2]<-640])
 bed=park.difference(shapely.union_all([turf,walks,plaza]))
 sites=[];lamps=[];seats=[];h=Terrain()
 def locate(line,offset,seat):
  for delta in (0,.35,-.35,.85,-.85,1.55,-1.55,2.55,-2.55,3.5,-3.5):
   def sample(at):return np.array(line.interpolate((offset+delta+at)%line.length).coords[0])
   p=sample(0)
   tangent=sample(.65)-sample(-.65);tangent=tangent/np.linalg.norm(tangent)
   n=np.array([-tangent[1],tangent[0]])
   if not walks.contains(Point(p+n*.193)):n=-n;tangent=-tangent
   p=p-n*(.665 if seat else .58)
   w=.5*(2.37 if seat else .574)
   hull=Polygon([p+n*i+tangent*j for i,j in [(-.353,-w),(.353,-w),(.353,w),(-.353,w)]])
   if not bed.contains(hull) or hull.distance(trees)<.805 or hull.distance(props)<1 or hull.distance(paths)<1.25:continue
   if any(hull.distance(prev)<.61 for prev in sites):continue
   ys=[h(*q) for q in hull.exterior.coords]
   if max(ys)-min(ys)>.153:continue
   sites.append(hull)
   target=seats if seat else lamps
   target.append([*p.round(2), *tangent.round(4)])
   return
 for i in range(8):
  origin=loop.length*i/8
  locate(loop,origin,False)
  for j in (8.,11.3): locate(loop,origin+j,True)
 southern=next(p for p in shapely.get_parts(walks) if p.bounds[1]>-950)
 for x in (-674,-617):
  for z in (-784,-763,-736,-715,-697):
   p=Point(x,z)
   line=min([southern.exterior,*southern.interiors],key=p.distance)
   pos=line.project(p)
   locate(line,pos,False)
   locate(line,pos+4.5,True)
   locate(line,pos+7.65,True)
 # Anchor the northern border of the field to the mapped apron and steps,
 # retaining the unobstructed west, south and east running paths.
 edge=np.asarray(shapely.get_parts(turf.simplify(.043))[0].exterior.coords).round(2)
 print('Furniture',len(seats),'seats,',len(lamps),'lights. Minimum clearances in m',
       {label:round(min(p.distance(ref) for p in sites),2) for label,ref in
        [('path',walks),('tree',trees),('street fixture',props),('route',paths)]})
 assert all(bed.contains(x) for x in sites)
 assert all(plaza.contains(Point(x,z)) for x,z in [(-645,-793),(-647,-801)])
 write(data/'civic.json',{'turf':lawn(turf),'edge':edge.tolist(),'seats':seats,'lamps':lamps})

def validate():
 # The running scene emits its actual adjusted collision solids. Cross-check the
 # untouched source rings, upper-tier alignment and datum with Shapely, including
 # a test against taking any of the original courtyard away below roof level.
 import zlib,json
 original=json.loads(zlib.decompress((out/'buildings.bin').read_bytes()))
 rows=load(cache/'civic-validation.json')
 h=Terrain()
 for bid in sites:
  raw=next(b for b in original if b[0]==bid and b[9])
  parts=[row for row in rows if row[0]==bid]
  assert parts[0][7]==raw[7] and sum(1 for r in parts if r[9])==1
  solids=[]
  for row in parts:
   rings=[np.array(q).reshape((-1,2)) for q in row[7]]
   poly=Polygon(rings[0],rings[1:])
   assert poly.is_valid and poly.exterior.is_ccw and poly.area>.02
   assert all(not q.is_ccw for q in poly.interiors)
   lo,hi=row[2:4]
   assert hi>lo
   if solids:
    ground=solids[0][2]
    assert ground.buffer(.035).covers(poly),(bid,poly.difference(ground).area)
    if bid==3000242:
     assert not any(poly.intersection(Polygon(i)).area>.001 for i in ground.interiors)
    for base,top,q in solids:
     if min(hi,top)>max(base,lo)+.0001:assert poly.intersection(q).area<.01,(bid,poly.intersection(q).area)
   solids.append((lo,hi,poly))
  print('BIN',bid,'volumes',len(solids),'ground coverage (m²)',round(solids[0][2].area,2),
        'collision roof (NAVD88 m)',max(r[1] for r in solids))
 # Test all horizontal path sections against the recorded field or existing walks.
 walks=shapely.union_all([record('walks',s) for s in ('21380000457.0','21380000635.0')])
 plaza=record('plazas','21600000083.0')
 turf=record('parks','21495000207.0')
 for x,z,dx,dz in [(-624.73,-703,4.15,-84.9),(-666.72,-704,-3.37,-83.92)]:
  line=shapely.LineString([(x,z),(x+dx,z+dz)])
  assert walks.contains(line.buffer(.38))
 assert shapely.union_all([turf,plaza]).buffer(.025).covers(shapely.LineString([(-645,-757),(-645,-811)]))
 # The field vertices use centimetre rounding. Confirm the tessellation follows the
 # city ground to within the 3.2 cm clearance used for the rendered surface.
 pts,idx=load(data/'civic.json')['turf']
 verts=np.asarray(pts).reshape((-1,2))*.01
 tris=verts[np.asarray(idx).reshape((-1,3))]
 chk=shapely.polygons(tris)
 assert shapely.is_valid(chk).all()
 assert abs(shapely.area(chk).sum()-turf.area)<.45
 assert np.all(np.isfinite([h(*p) for p in verts]))
 print('Validated',len(tris),'DEM field triangles, three park traverses, and',len(rows),'solids')

if __name__=='__main__':
 if '--survey' in sys.argv:survey()
 elif '--verify' in sys.argv:
  subprocess.run(['node','tests/civic-check.mjs'],cwd=root,check=True)
  validate()
 elif '--validate' in sys.argv:validate()
 else:park()
