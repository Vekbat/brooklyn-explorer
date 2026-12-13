"""Reproject local May 2017 NOAA 9306 returns to a sparse 0.5 m highest-return surface.
A cell is a maximum, not a roof classification. Trees and construction are excluded later.
"""
from geo import *
import shapefile,requests,subprocess,laspy,concurrent.futures
from fetch import retrieve
from scipy.ndimage import maximum_filter,median_filter
base='https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/9306/'
folder=cache/'lidar'
folder.mkdir(exist_ok=True)
u=pyproj.Transformer.from_crs(4326,6347,always_xy=True)
v=pyproj.Transformer.from_crs(6347,6539,always_xy=True)
# historic project conversion from NAD83(2011) UTM 18N, NAVD88 metres
xfirst=-2304; zfirst=-2304; size=8192; resolution=.5
def cloud(p):
 fn=folder/p.record[0]
 if not fn.exists():
  part=fn.with_suffix('.partial')
  subprocess.run(['curl','--fail','--retry','4','--location','--silent','--show-error','--continue-at','-',p.record[2],'-o',str(part)],check=True)
  part.replace(fn)
 return fn
def tiles(area=None):
 idx=retrieve(base+'tileindex_2017_nyc_topobathy_m9306.zip',cache/'laz-index.zip',fmt='zip')
 g=transform(u.transform,transform(ll,area if area is not None else extent.buffer(100)))
 r=[i for i in shapefile.Reader(str(idx)).iterShapeRecords(bbox=g.bounds) if shape(i.shape.__geo_interface__).intersects(g)]
 r.sort(key=lambda p:shape(p.shape.__geo_interface__).distance(Point(*u.transform(*center))))
 return r
def rasterize(fn,arr,ox=xfirst,oz=zfirst):
 with laspy.open(fn) as f:
  print(fn.name,f.header.point_count,'pts',f.header.mins,f.header.maxs,flush=True)
  for pts in f.chunk_iterator(800000):
   valid=(np.array(pts.return_number)==1)&(np.array(pts.classification)!=7)&(np.array(pts.classification)!=18)
   x,y=v.transform(np.asarray(pts.x)[valid],np.asarray(pts.y)[valid])
   i=np.floor(((x-x0)*ft-ox)/resolution).astype('i');j=np.floor(((y0-y)*ft-oz)/resolution).astype('i')
   r=(i>=0)&(i<arr.shape[1])&(j>=0)&(j<arr.shape[0])
   np.maximum.at(arr,(j[r],i[r]),np.asarray(pts.z)[valid][r].astype('f'))
def pilot(arr):
 import cv2
 a=arr[4352:4864,4352:4864]
 a=median_filter(np.where(a<0,maximum_filter(a,3),a),size=3)
 print('City Point vertical',np.percentile(a,[10,50,90,99,100]))
 np.save(cache/'cp.npy',a)
 vis=cv2.applyColorMap(np.clip((a-10)*1.5,0,255).astype('uint8'),cv2.COLORMAP_TURBO)
 im=cv2.resize(vis,(1024,1024),interpolation=cv2.INTER_NEAREST)
 for x in range(-120,126,10):
  n=512+x*4
  cv2.line(im,(n,0),(n,1023),(95,100,110),1)
  cv2.line(im,(0,n),(1023,n),(95,100,110),1)
  for y in [0,512,980]:
   for p in [(n,y+15),(y,n)]:cv2.putText(im,str(x),p,0,.4,(255,255,255))
 cv2.imwrite(str(cache/'cp.png'),im)
if __name__=='__main__':
 a=np.full((size,size),-10,dtype='f')
 with concurrent.futures.ThreadPoolExecutor(2) as pool:
  for i,file in enumerate(pool.map(cloud,tiles())):
   rasterize(file,a)
   if i==0:pilot(a)
 pilot(a)
 np.save(cache/'surface.npy',a)
