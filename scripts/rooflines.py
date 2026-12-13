"""Cadastral roof controls. Local frames fit to 2017 first returns and checked
against 2024 plan imagery. Every roof clips to its 2026 outer ground footprint.
All vertical numbers are absolute NAVD88 metre levels, not floor heights.
"""
from geo import *
from city import geom
from shapely import affinity
from shapely.geometry.polygon import orient


class Profile:
 def __init__(self,bid,x,z,degrees,top,floors,style):
  self.id=bid
  self.original=next(r for r in model if r[0]==bid and r[9])
  self.g=Polygon(*[np.array(self.original[7][0]).reshape(-1,2),[np.array(r).reshape(-1,2) for r in self.original[7][1:]]])
  self.pivot=x,z
  self.rot=degrees
  self.parts=[]
  a=self.original.copy();a[3]=top;a[4]=floors;a[1]=style
  self.parts.append(a)
  self.base=top
  self.tag=False
 def world(self,poly):return affinity.translate(affinity.rotate(poly,self.rot,origin=(0,0)),*self.pivot)
 def xy(self,x,z):return list(self.world(Point(x,z)).coords[0])
 def add(self,lo,hi,n,style,p):
  if isinstance(p,list):p=Polygon(p)
  if isinstance(p,tuple):p=box(*p)
  for g in polygons(self.world(p).intersection(self.g).simplify(.09)):
   if g.area<4:continue
   if not g.is_valid:raise ValueError(self.id)
   r=[self.id,style,lo,hi,n,self.original[5],0,geom(orient(g,sign=1)),'',0]
   self.parts.append(r)
  return self
 def surface_fit(self,levels):
  # Reconstruct the contiguous upper floor plates for two complex small
  # towers. Keep holes and courtyards that the baseline cadastre establishes.
  import cv2
  from scipy.ndimage import median_filter
  a,b,c,d=self.g.bounds
  u,v=round(a*2)-7,round(b*2)-7
  y=surface[v+4608:math.ceil(d*2)+4615,u+4608:math.ceil(c*2)+4615]
  yy,xx=np.indices(y.shape)
  inside=shapely.contains_xy(self.g,(xx+u+.5)*.5,(yy+v+.5)*.5)
  z=median_filter(y,3)
  lo=self.base;prev=self.g
  for top,style,count,at in levels:
   mask=((z>=at)&inside).astype('uint8')
   fill=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
   clean=cv2.morphologyEx(fill,cv2.MORPH_OPEN,np.ones((4,4),np.uint8))
   rings=cv2.findContours(clean,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0]
   parts=[]
   for r in rings:
    if cv2.contourArea(r)<150:continue
    q=cv2.approxPolyDP(r,2.39,True).reshape(-1,2)
    if len(q)<3:continue
    raw=Polygon((q+[u,v])*.5).buffer(0)
    frame=enclosing_rectangle(raw)
    if raw.area/frame.area>.948:raw=frame
    for g in polygons(raw.intersection(prev).simplify(.29)):
     if g.area<12:continue
     a=[self.id,style,lo,top,count,self.original[5],0,geom(g),'',0]
     self.parts.append(a)
     parts.append(g)
   assert parts
   lo=top;prev=shapely.union_all(parts)
  return self
 def export(self):
  seen=[]
  for r in self.parts:
   g=Polygon(np.array(r[7][0]).reshape(-1,2),[np.array(a).reshape(-1,2) for a in r[7][1:]])
   assert g.is_valid and 0<r[3]-r[2] and g.exterior.is_ccw and g.difference(self.g).area<.75,(self.id,r[:6],g.is_valid,g.difference(self.g).area)
   if not r[9]:
    support=shapely.union_all([u for z,lo,u in seen if z==r[2]])
    ok=g.intersection(support).area/g.area
    assert ok>.92,('unsupported',r[:6],ok)
    shared=sum(u.intersection(g).area for z,lo,u in seen if z>r[2] and lo<r[3])
    assert shared<1.,('overlap',r[:6],shared)
   seen.append((r[3],r[2],g))
  check[self.id]={'originalTop':self.original[3],'baseRoof':self.base,'highestRoof':max(r[3] for r in self.parts),'parts':len(self.parts)}
  # Residuals are a fit to the same returns that informed the design, not an
  # independent as-built measurement. Trees and equipment remain in the sample.
  a,b,c,d=self.g.bounds
  x,z=np.meshgrid(np.arange(math.floor(a)+.25,c,1.),np.arange(math.floor(b)+.25,d,1.))
  inside=shapely.contains_xy(self.g.buffer(-.64),x,z)
  x,z=x[inside],z[inside]
  actual=surface[np.floor(z*2+4608).astype(int),np.floor(x*2+4608).astype(int)].astype(float)
  keep=actual>self.original[2]+1.52
  before=np.abs(actual[keep]-self.original[3])
  pred=np.full(x.shape,float(self.base))
  for top,lo,g in seen:
   ix=shapely.contains_xy(g,x,z)
   pred[ix]=np.maximum(pred[ix],top)
  after=np.abs(actual[keep]-pred[keep])
  check[self.id].update(samples=len(before),originalMAE=round(before.mean(),2),reconstructedMAE=round(after.mean(),2),peakReturn=round(max(actual),2))
  assert np.mean(before)>np.mean(after)
  result[self.id]=self.parts

def build():
 # 29 Fort Greene Place. Keep the existing open courtyard; the southern
 # skylit auditorium is lower than the surrounding masonry wings.
 school=Profile(3058752,513.16,148.95,-8.43,30.24,4,12)
 school.add(30.24,37.23,2,12,(-1,-1,60,137.58))
 main=box(-1,-1,60,137.58).difference(box(19.44,85.1,39.52,118.38))
 school.add(37.23,55.64,4,12,main)
 school.add(55.64,60.7,1,12,(7.21,19.92,49.49,35.51))
 school.add(55.64,58.01,1,12,(0,66.68,57.5,84.67))
 school.add(58.01,76.8,4,12,(.128,68.24,15.68,83.44))
 school.add(60.7,63.3,1,14,(37.42,22.51,45.16,28.1))
 school.add(55.64,58.04,1,14,(9.62,123.19,23.57,131.62))
 school.export()
 # Medical campus. Distinguish the mid-century blocks, connecting halls,
 # park-facing high wings, low wings and roof plant from the large low canopy.
 # The lower glass emergency pavilion postdates the survey. OTI 2024
 # distinguishes its flat white lid from the older 3-storey brick wing.
 h=Profile(3058410,364.38,-15.53,-6.1,17.14,1,12)
 h.add(17.14,19.29,1,14,shapely.union_all([box(-1,-1,50,130),box(41,2,111,112)]))
 mask=shapely.union_all([box(-1,-1,50,130),box(41,2,111,111.58)])
 h.add(19.29,22.42,1,3,mask)
 h.add(22.42,25.36,1,3,(-1,-1,43.27,13.31))
 h.add(22.42,28.62,2,3,(22.86,13.48,79.72,91.71))
 h.add(22.42,28.62,2,3,(57.3,5.57,79.72,13.48))
 h.add(28.62,33.06,1,3,(23.0,23.23,79.72,70.4))
 h.add(33.06,36.38,1,1,(23.26,34.79,37.19,58.97))
 h.add(33.06,36.38,1,1,(46.59,32.52,62.33,57.54))
 h.add(33.06,38.07,1,14,(70.55,48.58,78.83,61.89))
 h.add(22.42,45.23,6,1,(79.72,5.57,110.48,111.58))
 h.add(45.23,52.08,2,1,[(79.72,5.57),(101.8,5.57),(101.8,48.96),(95.05,48.96),(95.05,102.71),(89.35,102.71),(89.35,93.92),(79.72,93.92)])
 h.add(52.08,56.36,1,3,[(79.72,6.51),(95,6.51),(95,84.36),(88.97,84.36),(88.97,63.05),(79.72,63.05)])
 h.add(56.36,65.66,2,14,(80.83,38.38,94.67,55.35))
 h.export()
 # The condominium record at 503 Fulton includes a low western volume.
 f=Profile(3413889,-187.11,-33.23,2.2,26.32,3,2)
 f.add(26.32,50.25,6,1,[(30.1,4),(63.1,4),(63.1,83),(12.84,83),(12.84,54.8),(17.29,54.8),(17.29,41.16),(30.1,41.16)])
 f.add(26.32,31.2,1,14,(6.47,4.03,22.36,29.11))
 f.add(31.2,37.46,1,14,(7.42,12.52,17.96,20.85))
 f.add(50.25,55.65,1,14,[(23.1,59.3),(42.4,59.3),(42.4,76.3),(23.1,68.38)])
 f.export()
 # 1 MetroTech / Brooklyn Commons. The central shaft is 50 m narrower
 # than the long podium, and the roof profile is not a single rectangle.
 j=Profile(3319418,-345.05,-298.30,1.88,31.23,4,3)
 j.surface_fit([(40.18,3,2,36),(89.7,4,12,63),(116.89,4,7,99),(125.78,14,2,121)])
 j.export()
 # 29 Flatbush. Main tower and terrace on a low, triangular podium.
 r=Profile(3412935,276.71,299.35,27.4,21.42,3,3)
 r.surface_fit([(32.47,3,3,26),(56.31,7,7,43),(116.68,4,19,86),(139.56,4,7,128),(149.1,14,2,144)])
 r.export()

if __name__=='__main__':
 surface=np.load(cache/'surface.npy',mmap_mode='r')
 model=load(cache/'model.json')
 check={};result={}
 build()
 write(data/'rooflines.json',result)
 write(root/'docs/rooflines.json',check)
 print(check)
