"""Use the city bike network to assign lane types and inferred sides to street segments.
Belgian block extent is an artistic interpretation of DOT and LPC project material.
"""
from geo import *
from fetch import datasets,get
import re,collections
from affine import Affine
import rasterio.features as rf
from PIL import Image
def norm(s):
 label=re.sub(r'\b(?:AVE|AVENUE)\b','AV',(s or '').upper())
 return re.sub(r'[^A-Z0-9]','',label.replace('STREET','ST').replace('PLACE','PL').replace('BOULEVARD','BLVD'))
def bikeType(name):
 if not name or name in ('Signed Route','Sidewalk','Wide Parking Lane','Shared'):return 0
 if name=='Protected':return 3
 if name.startswith('Curbside'):return 2
 if name.startswith('Conventional'):return 1
 return 0
def main():
 datasets['bikes']='mzxg-pwib'
 get('bikes')
 bikes=[(g,p) for g,p in features('bikes') if p['status']=='Current' and p['onoffst']=='ON' and p['ret_date']==None and p['street'] and (bikeType(p['ft_facilit']) or bikeType(p['tf_facilit']))]
 tree=STRtree([g for g,p in bikes])
 rows=load(cache/'street-model.json')
 roads=[a for t in rows.values() for a in t['r']]
 codes={};raster=[[],[],[]]
 for x,z,u,v,left,right,n,way,major,pid,label,start,end in roads:
  dx=u-x;dz=v-z;length=math.hypot(dx,dz)
  if length<.2:continue
  a,b=dx/length,dz/length
  mx,mz=(x+u)*.5,(z+v)*.5
  north=abs(dx)<abs(dz)
  # Approximate block ends trim the inferred restored surfaces to the older street grid.
  block=False
  if -1545<mz<-1165 and -904<mx<240:
   block=(label in ['WASHINGTON ST','MAIN ST','ADAMS ST','PEARL ST','DOCK ST'] and mz<-1191 or
    label in ['PLYMOUTH ST','WATER ST','FRONT ST'] and -820<mx<182 or
    label in ['GOLD ST','HUDSON AVE','LITTLE ST','EVANS ST','JOHN ST','BRIDGE ST'] and mz<-1248)
  sr=LineString([(x-a*3.6,z-b*3.6),(u+a*3.6,v+b*3.6)])
  vals=[0,0]
  if block:
   raster[int(north)].append(sr.buffer(max(abs(left),abs(right))+1.5,quad_segs=2))
  pt=Point(mx,mz)
  for i in tree.query(pt,predicate='dwithin',distance=6.25):
   g,p=bikes[i]
   if norm(p['street'])!=norm(label):continue
   parts=g.geoms if g.geom_type=='MultiLineString' else [g]
   line=min(parts,key=lambda v:pt.distance(v))
   q=line.project(pt)
   begin,end=(line.interpolate(max(0,q-6)),line.interpolate(min(line.length,q+6)))
   if begin.distance(end)<.24:continue
   align=(a*(end.x-begin.x)+b*(end.y-begin.y))/begin.distance(end)
   if abs(align)<.75:continue
   for s,dr in enumerate(['tf_facilit','ft_facilit']):
    side=s if align>0 else 1-s
    vals[side]=max(vals[side],bikeType(p[dr]))
  # As-built widths are unverified. Use a narrow 1.6 m granite strip in the historic area.
  if block:
   for j,d in enumerate(vals):
    if d<=0:continue
    off=right-1.03 if j==1 else left+1.03
    lane=LineString([(x-b*off,z+a*off),(u-b*off,v+a*off)])
    raster[2].append(lane.buffer(.83,quad_segs=2))
  if vals!=[0,0] or block:codes[str(pid)]=[int(block),*vals]
 # Red = east-west, green = north-south, blue = smoother granite strips
 w,h=3584,1536
 arr=np.stack([rf.rasterize(gs,out_shape=(h,w),default_value=255,transform=Affine(1/3,0,-912,0,1/3,-1620),dtype='uint8') for gs in raster],axis=-1)
 Image.fromarray(arr).save(out/'paving.png',compress_level=7)
 write(data/'lanes.json',codes)
 print(len(bikes),'current lane elements,',len(codes),'coded IDs',collections.Counter(a[0] for a in codes.values()),[len(a) for a in raster])
 for name in ('WASHINGTON ST','WATER ST','ADAMS ST','PLYMOUTH ST','DEKALB AVE','FULTON ST','GOLD ST'):
  print(name,collections.Counter(str(codes[str(r[9])]) for r in roads if r[10]==name and str(r[9]) in codes))
if __name__=='__main__':main()
