"""Clip the Brooklyn-side terrain to mapped land and pier outlines.
Output on the same 256 m tiles as terrain.py. Units in the pack are cm.
No change to the height field used for navigation or its source coverage.
"""
from geo import *
from terrain import Terrain,gridMin
from collections import Counter,defaultdict
from scipy import ndimage as ndi
from affine import Affine
import rasterio.features as rf
import zlib,hashlib

selection=Polygon([(-2112,-530),(-1536,-1088),(-1248,-1472),(-960,-1600),
 (-640,-1776),(-225,-1840),(650,-1840),(650,-834),(-676,-832),(-1080,472),(-2112,472)])
# Align with bridges.py's cut-out. Pontoon and gangway are separate meshes.
basin=Polygon([(-1642.2,-522.5),(-1544,-730),(-1455,-702),(-1405,-634),
 (-1399.5,-584),(-1402.5,-564.6),(-1462.55,-441.99)])
floating=Point(-1071,-1404)
def bank():
 a=selection.buffer(40)
 pieces=[g.intersection(a) for g,_ in features('land') if a.intersects(g)]
 removed=[]
 for g,p in features('pier'):
  if g.area<=150 or not a.intersects(g):continue
  if g.contains(floating):
   removed.append(g)
   continue
  pieces.append(g.intersection(a))
 assert len(removed)==1 and 380<removed[0].area<395
 trace=shapely.union_all(pieces,grid_size=.01).difference(basin)
 # Cap the landing at the two concrete parapets. The territory line sits
 # slightly beyond the mapped pier. Keep its interior and mooring fingers.
 cut=[]
 for (x,z),(u,v),before,after in [
    ((-1050,-1363),(-1039,-1392),.67,6.),
    ((-1039,-1392),(-998,-1365),6.,.31)]:
  d=math.hypot(u-x,v-z)
  dx,dz=(u-x)/d,(v-z)/d
  def p(t,r):return (x+dx*t+dz*r,z+dz*t-dx*r)
  cut.append(Polygon([p(-before,0),p(d+after,0),p(d+after,4.8),p(-before,4.8)]))
 trace=trace.difference(shapely.union_all(cut))
 result=shapely.set_precision(trace.simplify(.102),.01)
 # Verify continuous clearances over the water under both independent meshes.
 d=math.hypot(37.91,26.87)
 def ferry(u,v):
  return (-1044.6+(-37.91*u+26.87*v)/d,-1384.39-(26.87*u+37.91*v)/d)
 for a,b,w in [(0,16.3,2.24),(15.66,49.25,4.85)]:
  assert result.disjoint(Polygon([ferry(a,w),ferry(b,w),ferry(b,-w),ferry(a,-w)]))
 edge=result.boundary.intersection(selection)
 print('OTI boundary, m',round(edge.length,3),'removed pontoon, m²',round(removed[0].area,3),flush=True)
 return result,edge,removed[0]

# Correct only the extreme perimeter samples that were averaged with the
# river by the 2 m terrain filter. Keep all fully inland samples unchanged.
def height_at(terrain):
 a=terrain.a
 depth=ndi.distance_transform_edt(a>0)
 support=(depth>=2).astype(np.float32)
 value=ndi.gaussian_filter((a*support).astype(np.float32),1.87)
 weight=ndi.gaussian_filter(support,1.87)
 level=np.where(weight>.002,value/np.maximum(weight,1.e-7),1.58)
 near=np.where(depth>=2,a,np.clip(level,.77,3.65))
 def y(x,z):
  u,v=(x-gridMin)*.5,(z-gridMin)*.5
  i,j=int(u),int(v)
  px,pz=u-i,v-j
  h=(1-pz)*((1-px)*near[j,i]+px*near[j,i+1])+pz*((1-px)*near[j+1,i]+px*near[j+1,i+1])
  if -1052.1<x< -999 and -1394<z<-1357:
   ax=x+1039;az=z+1392
   t=(29*ax+11*az)/math.hypot(29,11)
   w=(41*az-27*ax)/math.hypot(41,27)
   if t>-.25 and w>-.25:h=min(h,2.256) if min(t,w)>3.5 else 2.26
  return int(round(100*h))
 return y

def cells(edge,remove):
 # Supercover the 8 m cells. Include a short inland collar so only dry edges
 # meet untouched grid cells. Narrow fingers remain vector polygons at distance.
 cuts=[edge.buffer(3.42,quad_segs=2)]
 if not remove.is_empty:cuts.append(remove.buffer(.8))
 tag=rf.rasterize(cuts,
   out_shape=(512,512),transform=Affine(8,0,gridMin,0,8,gridMin),all_touched=True)
 marked=defaultdict(set)
 for j,i in zip(*np.where(tag)):
  x,z=int(gridMin+i*8),int(gridMin+j*8)
  tx,tz=(x+128)//256,(z+128)//256
  assert -8<=tx<=6 and -8<=tz<=6
  marked[tx,tz].add(((x+128)%256)//8+32*(((z+128)%256)//8))
 return marked

def triangulate(area,levels,marked):
 print('Refreshing',sum(len(v) for v in marked.values()),'cells in',len(marked),'tiles',flush=True)
 keys={};adjacent={};count=Counter()
 for (tx,tz),active in sorted(marked.items()):
  ox,oz=tx*256-128,tz*256-128
  region=area.intersection(box(ox,oz,ox+256,oz+256),grid_size=.01)
  if region.geom_type=='GeometryCollection':region=shapely.union_all(list(polygons(region)))
  shapely.prepare(region)
  cells8=sorted(active);points=[];indices=[];walls=[];seals=[]
  key=f'{tx}_{tz}'
  keys[key]=[cells8,points,indices,walls,seals]
  unique={};pairs=[]
  def v(x,z):
   x,z=int(round(100*x)),int(round(100*z))
   value=unique.get((x,z))
   if value is None:
    value=unique[x,z]=len(unique)
    y=levels(x*.01,z*.01)
    assert y>0
    points.extend((x-100*ox,y,z-100*oz))
    pairs.append((x,z))
   return value
  def face(a,b,c):
   x,z=pairs[a];u,w=pairs[b];p,q=pairs[c]
   area2=(u-x)*(q-z)-(p-x)*(w-z)
   if area2==0:return
   # Clockwise in x,z means upward normal in the Three.js frame.
   if area2>0:b,c=c,b
   indices.extend((a,b,c));count['cap cm²×2']+=abs(area2)
   for s,t in [(a,b),(b,c),(c,a)]:
    edge=(pairs[s],pairs[t])
    rev=(edge[1],edge[0])
    if rev in adjacent:del adjacent[rev]
    else:
     assert edge not in adjacent
     adjacent[edge]=key,s,t
  corners=[(ox+8*(k%32)+2*i,oz+8*(k//32)+2*j) for k in cells8 for i in range(4) for j in range(4)]
  x,z=np.array(corners).T
  squares=shapely.box(x,z,x+2,z+2)
  dry=shapely.covers(region,squares)
  for x,z in np.array(corners)[dry]:
   a,b,c,d=v(x,z),v(x,z+2),v(x+2,z),v(x+2,z+2)
   face(a,b,c);face(c,b,d)
  wet=shapely.disjoint(region,squares)
  parts=shapely.intersection(squares[~dry&~wet],region,grid_size=.01)
  tris=shapely.get_parts(shapely.constrained_delaunay_triangles(parts))
  for t in shapely.get_coordinates(tris).reshape((-1,4,2)):
   face(v(*t[0]),v(*t[1]),v(*t[2]))
  count['squares']+=len(cells8)
  count['vertices']+=len(points)//3
  count['faces']+=len(indices)//3
 # Adjacent oppositely oriented edges have cancelled out. Classify remaining
 # edges by the presence of the neighboring 8 m cell, including across tiles.
 def exists(x,z):
  tx,tz=(x+12800)//25600,(z+12800)//25600
  return (x+12800)%25600//800+32*((z+12800)%25600//800) in marked.get((tx,tz),set())
 for ((x,z),(u,w)),(k,i,j) in sorted(adjacent.items()):
  tile=keys[k]
  seam=False
  if x==u and x%800==0:
   seam=not (exists(x-1,(z+w)//2) and exists(x+1,(z+w)//2))
  if z==w and z%800==0:
   seam=not (exists((x+u)//2,z-1) and exists((x+u)//2,z+1))
  tile[4 if seam else 3].extend([i,j])
  length=math.hypot(u-x,w-z)*.01
  if not seam:
   count['wall metres']+=length
   count['wall segments']+=1
  else:count['skirt segments']+=1
 return keys,count


def pack():
 area,edge,remove=bank()
 keys,count=triangulate(area,height_at(Terrain()),cells(edge,remove))
 assert count['wall metres']>12000
 assert abs(count['wall metres']-edge.length)<edge.length*.005
 raw=json.dumps(keys,separators=(',',':'),allow_nan=False).encode()
 payload=zlib.compress(raw,9)
 print('Cap area (m²)',count.pop('cap cm²×2')*.00005)
 print(dict(count),'bytes',len(payload),hashlib.sha256(payload).hexdigest())
 path=out/'quays.bin'
 if '--check' in sys.argv:
  assert payload==path.read_bytes(),'Source data changed. Refit and check the quays before use.'
 else:path.write_bytes(payload)
 if '--report' in sys.argv:
  write(root/'evidence/quays-survey.json',dict(triangles=count['faces'],vertices=count['vertices'],
   tileCount=len(keys),cellCount=count['squares'],segments=count['wall segments'],
   bankMetres=round(count['wall metres'],3),pontoonSqM=round(remove.area,3),
   bytes=len(payload),sha256=hashlib.sha256(payload).hexdigest()))

if __name__=='__main__':pack()
