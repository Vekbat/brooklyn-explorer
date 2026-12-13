"""Small skyline features visible on the harbor horizon, not walkable terrain.
Use the USGS post-Sandy NE New Jersey survey for the opposite shore, and OTI
building footprints for the three New York islands. See docs/HARBOR.md.
"""
from geo import *
from fetch import retrieve,get
from lidar import u,v,cloud
import shapefile,laspy
import concurrent.futures
from scipy import ndimage as ndi
import rasterio.features as rf
from affine import Affine
from shapely import affinity

url='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/4921/'
left,top=-5450,-5640
def surveys():
 idx=retrieve(url+'tileindex_nj2014_usgs_cmgp_sandy_m4921.zip',cache/'nj-index.zip',fmt='zip')
 area=transform(u.transform,transform(ll,box(-5110,-4640,-3970,-2000)))
 with shapefile.Reader(str(idx)) as s:
  return sorted(s.iterShapeRecords(bbox=area.bounds),key=lambda a:a.record[0])

def acquire():
 get('buildings',box(-3800,-595,-2340,934),'island-')
 get('buildings',box(-5490,-1150,-4520,345),'liberty-')
 files=surveys()
 assert len(files)==3
 raster=cache/'nj-height.npy'
 if raster.exists():return
 a=np.zeros((4640,1610),dtype='f')
 with concurrent.futures.ThreadPoolExecutor(2) as pool:
  for file in pool.map(cloud,files):
   print('Projecting',file.name,flush=True)
   with laspy.open(file) as f:
    assert f.header.parse_crs().sub_crs_list[0].to_epsg()==6347
    for points in f.chunk_iterator(600000):
     ok=(np.array(points.return_number)==1)&(np.array(points.classification)!=7)&(np.array(points.classification)!=18)
     x,y=v.transform(np.asarray(points.x)[ok],np.asarray(points.y)[ok])
     i=np.floor((x-x0)*ft-left).astype('i')
     j=np.floor((y0-y)*ft-top).astype('i')
     valid=(i>=0)&(i<a.shape[1])&(j>=0)&(j<a.shape[0])
     np.maximum.at(a,(j[valid],i[valid]),np.asarray(points.z)[ok][valid].astype('f'))
 np.save(raster,a)
 print('New Jersey maximum',a.max())

# Distant New Jersey shore generalized from OTI March 2024, local metres.
def jersey():
 return Polygon([(-6650,-6500),(-3490,-6500),(-3416,-6082),(-3420,-5968),(-3590,-5710),
 (-3767,-5165),(-3575,-5157),(-3588,-5084),(-3784,-5122),(-3807,-5060),(-3666,-5009),(-3720,-4820),
 (-4041,-4747),(-4062,-4472),(-3812,-4406),(-3839,-4338),(-4063,-4385),(-4053,-4236),
 (-3680,-4185),(-3690,-4148),(-4064,-4201),(-4070,-4063),(-3952,-4047),(-3934,-3916),
 (-4409,-3933),(-4416,-3860),(-4150,-3827),(-4150,-3807),(-4409,-3837),(-4400,-3781),
 (-3929,-3732),(-3946,-3654),(-4311,-3693),(-4332,-3457),(-4093,-3425),(-4095,-3253),
 (-4181,-3254),(-4183,-3207),(-3925,-3164),(-3925,-3111),(-4192,-3135),(-4206,-2925),
 (-3960,-2894),(-3965,-2867),(-4205,-2893),(-4236,-2546),(-4227,-2445),(-4282,-2313),
 (-4389,-2310),(-4442,-2341),(-4597,-2349),(-4692,-2261),(-5011,-2288),(-5140,-2305),
 (-5560,-2357),(-5725,-2249),(-4739,-2134),(-4705,-2049),(-4352,-2000),(-4366,-1654),
 (-4674,-1689),(-4943,-1535),(-5328,-1316),(-5606,-919),(-5792,-689),(-6002,-225),
 (-6314,412),(-6631,1258)])

# Controls cover major additions since the March 2014 survey. The first row
# of each group is the estimated podium. Heights are NAVD88 metres.
revisions=[
  ('99 Hudson',7,[( -4408,-2713,91,66,31,20),(-4388,-2706,42,47,237,22),(-4387,-2707,36,40,260,22),(-4387,-2706,23,23,274,22)]),
  ('55 Hudson',7,[(-4432,-2543,106,63,32,23),(-4430,-2541,73,34,192,21),(-4431,-2542,36,22,201,21)]),
  ('50 Hudson',7,[(-4310,-2530,94,72,31,23),(-4306,-2530,69,39,125,22)])
]
def harbor_layers(add,counts):
 levels=np.load(cache/'nj-height.npy')
 # Reject narrow high returns such as cranes and masts. The contours support
 # silhouettes only. Retain breaks between towers and lower podiums.
 height=ndi.median_filter(levels,size=3)
 assert 232<float(height.max())<270
 def rect(r,t):
  x,z,w,d=r[:4]
  return affinity.rotate(box(x-w*.5,z-d*.5,x+w*.5,z+d*.5),t)
 reserve=shapely.union_all([rect(seq[0],t) for _,t,seq in revisions])
 limits=jersey().difference(reserve)
 layer=ndi.binary_closing(height>=23,structure=np.ones((5,5)))
 ids,count=ndi.label(layer)
 total=0
 for number,group in enumerate(ndi.find_objects(ids)):
  a,b=group
  if min(a.stop-a.start,b.stop-b.start)<10:continue
  mask=ids[group]==number+1
  if mask.sum()<200:continue
  ys=top+a.start;xs=left+b.start
  heights=height[group]
  t=Affine(1,0,xs,0,1,ys)
  def components(mask,limit):
   for g,val in rf.shapes(mask.astype('uint8'),mask=mask,transform=t):
    if val==0:continue
    s=shape(g)
    if s.area<limit:continue
    for q in polygons(s.buffer(0).simplify(2.7)):
     if q.area>=limit:yield Polygon(q.exterior)
  def section(mask,base,prior,depth):
   nonlocal total
   for p in components(mask,148 if depth else 183):
    for footprint in polygons(p.intersection(prior)):
     if footprint.area<140:continue
     take=mask&rf.rasterize([footprint],out_shape=mask.shape,transform=t,dtype='uint8').astype(bool)
     h=heights[take]
     h=h[h>max(22,base+2)]
     if h.size<124:continue
     low,main,high=np.percentile(h,[23,67,95])
     top=float(main if high-low<15 or depth==3 else min(high,low+1.8))
     if top-base<3:continue
     # 9-million range is a synthetic render identifier, never a city BIN.
     add(footprint,base,top,9400000+number,21 if main>90 and number%5 else 22 if main>50 else 23,1 if not depth else 0)
     total+=1
     if high>top+10 and depth<3:
      child=ndi.binary_closing(take&(heights>top+8),np.ones((4,4)))
      if child.sum()>=166:section(child,top,footprint,depth+1)
  section(mask,2.0,limits,0)
 counts['NJSurveyParts']=total
 for i,(name,angle,controls) in enumerate(revisions):
  y=2.6
  for j,c in enumerate(controls):
   add(rect(c,angle),y,c[4],9480000+i,c[5],int(j==0))
   y=c[4]
   counts['NJRevisedParts']+=1
 assert total>=104


def relief():
 # New York Harbor extends beyond the playable Brooklyn terrain. Project the
 # same bare-earth elevation data onto the larger island at a coarser pitch.
 import rasterio,zlib
 from rasterio import windows
 from rasterio.enums import Resampling
 areas=[q for g,_ in features('land') for q in polygons(g) if 50000<q.area<760000 and q.centroid.x<-2360 and -1200<q.centroid.y<950]
 assert len(areas)==3
 strips=[]
 with rasterio.open(cache/'nyc-dem.tif') as f:
  for q in areas:
   x,z,X,Z=q.bounds
   step=8
   x=int(x//step)*step-2*step
   z=int(z//step)*step-2*step
   w=math.ceil((X-x)/step)+3;d=math.ceil((Z-z)/step)+3
   low=x-step*.5;high=z-step*.5
   grid=rf.rasterize([q],out_shape=(d,w),transform=Affine(step,0,low,0,step,high),dtype='uint8').astype(bool)
   if q.centroid.x>-3750:
    win=windows.from_bounds(x0+low/ft,y0-(high+step*d)/ft,x0+(low+step*w)/ft,y0-high/ft,f.transform)
    field=np.clip(f.read(1,window=win,out_shape=(d,w),resampling=Resampling.average)*ft,1.52,31)
    # Keep major hill silhouettes and suppress isolated hard-edge artifacts.
    field=ndi.gaussian_filter(ndi.median_filter(field,3),.55)
   else:field=np.full((d,w),3.15 if z< -560 else 4.88)
   h=np.where(grid,field,-2.15)
   strips.append([x,z,step,w,d,np.rint(h*20).astype(int).ravel().tolist()])
   print('Island relief',x,z,w,d,round(float(h.max()),2),'m')
 raw=json.dumps(strips,separators=(',',':')).encode()
 (out/'islands.bin').write_bytes(zlib.compress(raw,9))

if __name__=='__main__':
 acquire()
 relief()
