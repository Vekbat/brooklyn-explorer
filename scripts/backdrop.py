"""Rebuild context without overlapping a single represented OTI feature.
The full landmark contours live in data/horizon.json. The lowest block of each
profile uses the mapped footprint, upper floors use measured or interpreted tiers.
"""
from geo import *
from city import geom,pack
from shapely import affinity
from collections import Counter
def rebuild():
 reserved=set(p['doitt_id'] for g,p in features('buildings') if extent.buffer(60).intersects(g))
 seen=set(reserved)
 cfg=load(data/'horizon.json')
 items=[]
 counts=Counter()
 custom=set()
 # Candidate rows remain separate until every higher-detail layer has claimed
 # its features. Only reuse existing 1,024 m batches in the distant renderer.
 inland=[]
 def tile(r):
  xs,zs=r[::2],r[1::2]
  return tuple(math.floor(((min(a)+max(a))*.5+512)/1024) for a in (xs,zs))
 # Append one ring in the same orientation as the main model.
 def add(r,base,high,bin,kind,ground):
  if r.is_empty or r.area<10 or high<=base:return
  xy=[round(f,1) for f in geom(r)[0]]
  if len(xy)<6:return
  items.append([round(base,1),round(high-base,1),xy,bin,kind,ground])
 for key in ['skyline-buildings','waterfront-buildings','nearby-buildings','midtown-buildings','island-buildings','liberty-buildings']:
  for g,p in features(key):
   id=p['doitt_id']
   if id in seen:continue
   x,z=g.centroid.coords[0];h=float(p['height_roof'] or 0)*ft
   if h<=3:continue
   if key=='skyline-buildings' and x*x+z*z>3700**2 and h<48:continue
   if key=='nearby-buildings':
    if h<20 and g.area<178:
     if x> -1530 and z> -1080 and g.area>=35 and 360<=core.distance(g)<=700:
      inland.append((g,p,h))
     continue
    if extent.distance(g)>490 and (h<28 or g.area<230):continue
   if key=='waterfront-buildings' and h<20 and g.area<90:continue
   if key=='midtown-buildings' and h<142:continue
   seen.add(id)
   b=max(2.5,float(p['ground_elevation'] or 0)*ft)
   bin=int(p['bin'])
   if bin==1000002:h=5.5
   yr=int(p['construction_year'] or 0)
   preset=cfg.get(str(bin))
   typ=20 if yr and yr<1942 else (21 if yr>1999 and h>72 else 23 if h<44 else (22,24,23,21)[bin%4])
   if preset:typ=preset['style']
   polys=sorted(polygons(g.simplify(.75 if preset else 1.65)),key=lambda g:-g.area)
   if not polys:continue
   last=len(items)
   for one in polys:
    top=preset['base'] if preset else b+h
    add(one,b,top,bin,typ,1)
   if len(items)==last:continue
   counts[key]+=1
   if preset and bin not in custom:
    custom.add(bin)
    for x1,z1,w,d,yaw,top,*alt in preset.get('tiers',[]):
     s=affinity.rotate(box(x1-w*.5,z1-d*.5,x1+w*.5,z1+d*.5),yaw)
     add(s,preset['base'],top,bin,(alt or [typ])[0],0)
     preset={**preset,'base':top}
    continue
   # For larger, older, non-landmark shells recover low podiums and crowns.
   if preset or yr>2017 or h<65 or g.area<450 or x<-3110 or x>-1390 or z<-3090 or z>-1150:continue
   g0=polys[0]
   sections=tiers(g0,b,h)
   if sections:
    items[last][1]=round(sections[0][1]-b,1)
    for low,hi,shape in sections[1:]:
     add(shape,low,hi,bin,typ,0)
    counts['additionalTiered']+=1
 from harbor import harbor_layers
 harbor_layers(add,counts)
 # Small OTI footprints occupy a thin inland band behind the detailed model.
 # Kind 19 uses a plain wall and roof, without the distant window grid.
 occupied={tile(r[2]) for r in items}
 bins={r[3] for r in items}
 for g,p,h in inland:
  id=p['doitt_id']
  if id in seen or int(p['bin']) in bins:continue
  base=max(2.5,float(p['ground_elevation'] or 0)*ft)
  before=len(items)
  for part in polygons(g.simplify(1.65)):
   if part.area<35:continue
   at=len(items)
   add(part,base,base+h,int(p['bin']),19,1)
   if len(items)>at and tile(items[-1][2]) not in occupied:items.pop()
  if len(items)>before:
   seen.add(id)
   counts['inlandMassing']+=1
 print('context layers',counts,'custom BINs',len(custom),'components',len(items),flush=True)
 assert len(custom)==len(cfg),(set(map(int,cfg))-custom)
 pack(out/'skyline.bin',items)
 f=root/'docs/coverage.json'
 coverage=load(f)
 coverage.update(distant=len(items),distantSourceFeatures=len(seen)-len(reserved),contextLayers=counts,contextProfiles=len(custom))
 write(f,coverage)
def tiers(poly,base,h):
 # Return the 2–4 broad levels with the most support in the May 2017 point cloud.
 import cv2
 from scipy.ndimage import gaussian_filter1d
 x,z,X,Z=poly.bounds;i=int(x*2)+6400;j=int(z*2)+6400
 if i<0 or j<0 or X>-1157 or Z>-1157:return
 im=a[j:int(Z*2)+6401,i:int(X*2)+6401]
 if not im.size:return
 vertices=(np.array(poly.exterior.coords)*2+[6400-i,6400-j]).astype('int32')
 mask=cv2.fillPoly(np.zeros(im.shape,'uint8'),[vertices],1)
 m=(mask>0)&(im>base+2)
 if m.sum()<500:return
 high=base+h
 if abs(np.percentile(im[m],96)-high)>max(9,.12*h):return
 area=np.sum(mask)
 freq=gaussian_filter1d(np.bincount(np.rint(im[m]).astype(int),minlength=610).astype(float),1.5)
 maxima=np.where((freq>np.roll(freq,1))&(freq>np.roll(freq,-1))&(freq>m.sum()*.012))[0]
 levels=[high]
 for y in sorted(maxima,key=lambda k:-freq[k]):
  if y<base+6 or y>high or any(abs(y-l)<9 for l in levels):continue
  levels.append(float(y))
  if len(levels)==4:break
 if len(levels)<2:return
 levels.sort()
 k=np.ones((7,7),np.uint8)
 result=[(base,levels[0],poly)]
 for y,top in zip(levels,levels[1:]):
  cut=cv2.morphologyEx(((im>(y+top)*.5)&m).astype('uint8'),cv2.MORPH_CLOSE,k)
  cut=cv2.morphologyEx(cut,cv2.MORPH_OPEN,k)
  outlines=cv2.findContours(cut,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]
  ok=False
  for q in outlines:
   if cv2.contourArea(q)<area*.055:continue
   r=((np.asarray(cv2.approxPolyDP(q,3.8,True)).reshape(-1,2)+[i-6399.5,j-6399.5])*.5)
   if len(r)<3:continue
   shape=Polygon(r).buffer(0)
   if shape.area<25:continue
   rect=enclosing_rectangle(shape)
   if rect.area>0 and shape.area/rect.area>.86:shape=rect
   for one in polygons(shape.intersection(poly).simplify(1.6)):
    if one.area<28:continue
    result.append((y,top,one));ok=True
  if not ok:return
 if len(result)>1:return result
if __name__=='__main__':
 a=np.load(cache/'seaport.npy',mmap_mode='r')
 rebuild()
