"""Prepare the bare-earth grid and tile masks. Source terms and vintages in docs/SOURCES.md."""
from geo import *
from PIL import Image
from scipy import ndimage as ndi
import cv2,zlib
from affine import Affine
import rasterio
from rasterio import features as rf, windows
import ortho
gridMin=-2304
gridMax=1792
width=2049
step=2
side=256
start=-8
end=6
def sections():
 return sorted([(i,j) for i in range(start,end+1) for j in range(start,end+1) if extent.buffer(65).intersects(box(i*side-128,j*side-128,i*side+128,j*side+128))],key=lambda ij:ij[0]**2+ij[1]**2)
def landforms():
 geos=[g.intersection(box(-6600,-6600,4300,4300)) for g,p in features('land')]
 # include occupied pier surfaces
 geos.extend(g for g,p in features('pier') if g.area>150)
 return [g for g in geos if not g.is_empty]
def height():
 land=landforms()
 lm=rf.rasterize(land,out_shape=(width,width),transform=Affine(2,0,gridMin-1,0,2,gridMin-1),dtype='uint8',default_value=1)
 # match 2 m samples with symmetric averaging around the exact projected coordinate
 with rasterio.open(cache/'nyc-dem.tif') as f:
  from rasterio.enums import Resampling
  a=np.zeros((width,width),dtype='f')
  for k in range(0,width,128):
   n=min(128,width-k)
   p=gridMin-1
   w=windows.from_bounds(x0+p/ft,y0-(p+(k+n)*step)/ft,x0+(p+width*step)/ft,y0-(p+k*step)/ft,f.transform)
   a[k:k+n]=f.read(1,window=w,out_shape=(n,width),resampling=Resampling.average)*ft
  bad=(a<-20)|(a>120)|(~np.isfinite(a))
  print('bad DEM',bad.sum(),flush=True)
  if np.any(bad): a[bad]=a[tuple(ndi.distance_transform_edt(bad,return_distances=False,return_indices=True)[:,bad])]
  a=np.where(lm,np.clip(a,.55,70),-2)
  # smooth isolated survey spikes while keeping the Brooklyn Heights bluff
  a=ndi.gaussian_filter(ndi.median_filter(a,3),.68)
  a=np.where(lm,np.maximum(a,.5),-1.6)
  np.save(cache/'before-grade.npy',np.rint(a*50).astype('<i2')*.02)
  from grade import repair
  a=repair(a,gridMin,step)
  h=np.rint(a*50).astype('<i2')
  (out/'terrain.bin').write_bytes(zlib.compress(h.tobytes(),9))
  np.save(cache/'height.npy',h*.02)
 # Outer skyline apron and water
 from harbor import jersey
 outer=rf.rasterize(land+[jersey()],out_shape=(2048,2048),transform=Affine(5,0,-6144,0,5,-6144),dtype='uint8',default_value=255)
 Image.fromarray(outer).save(out/'land.png',optimize=True)
 print('Terrain',a.min(),a.max(),a[1152,1152],flush=True)
class Terrain:
 def __init__(self):self.a=np.load(cache/'height.npy')
 def __call__(self,x,z):
  i=min(max((x-gridMin)/2,0),2047.999);j=min(max((z-gridMin)/2,0),2047.999)
  u=int(i);v=int(j)
  i-=u;j-=v
  a=self.a
  return float((a[v,u]*(1-i)+a[v,u+1]*i)*(1-j)+(a[v+1,u]*(1-i)+a[v+1,u+1]*i)*j)
class Layers:
 def __init__(self):
  self.layers={}
  for k in ['parks','parking','walks','plazas','median','roads','buildings']:
   items=list(features(k))
   self.layers[k]=STRtree([g for g,p in items])
 def get(self,key,b):
  tree=self.layers[key]
  return [tree.geometries[i] for i in tree.query(b,predicate='intersects')]
def mask(layers,x,z,sz,photo):
 r=sz/side
 pad=round(12*r)
 q=box(x-12,z-12,x+side+12,z+side+12)
 total=sz+pad*2
 def raster(k):
  layersHere=layers.get(k,q)
  if not layersHere:return np.zeros((total,total),np.uint8)
  return rf.rasterize(layersHere,out_shape=(total,total),transform=Affine(1/r,0,x-12,0,1/r,z-12),default_value=255,dtype='uint8')
 road=raster('roads'); plaza=raster('plazas');walk=np.maximum(raster('walks'),raster('median'))
 park=raster('parks')
 b=raster('buildings')
 # Signed distance to curb for micro-shadow, joint and ramp effects in the shader
 walk=np.maximum(walk,plaza)
 road[walk>0]=0
 dist=lambda im: cv2.distanceTransform(im,cv2.DIST_L2,3)/r
 curb=(np.clip((dist(walk)-dist(255-walk))*.40+.5,0,1)*255).astype('uint8')
 ao=(np.exp(-dist(255-b)*.55)*255).astype('uint8')
 green=cv2.bitwise_and(park,cv2.bitwise_not(walk|road))
 # RGB = pavement, walk signed distance, grass. Alpha = building proximity
 return np.stack([road,curb,green,ao],axis=-1)[pad:sz+pad,pad:sz+pad]
def texture(layers,i,j):
 x=i*side-128;z=j*side-128
 key=f'{i}_{j}'
 sz=1024
 level=20 if max(abs(i),abs(j))<=1 else 19
 dest=out/'ground'/f'{key}.webp'
 if not dest.exists():
  pic=ortho.read(x,z,side,side,2048 if level==20 else sz,level)
  pic.save(dest,'WEBP',quality=88,method=3)
 if not (out/'ground'/f'{key}.png').exists():
  a=mask(layers,x,z,sz,None)
  # Avoid RGBA premultiplication rounding in the browser by storing nonzero alpha
  a[:,:,3]=255-(a[:,:,3]//2)
  Image.fromarray(a).save(out/'ground'/f'{key}.png',compress_level=4)
def backdrop():
 # Outer orthophoto for lower Manhattan, waterfront and surroundings
 dest=Image.new('RGB',(4096,4096))
 for j in range(4):
  for i in range(4):
   pic=ortho.read(-6144+i*2560,-6144+j*2560,2560,2560,1024,17)
   dest.paste(pic,(i*1024,j*1024))
 dest.save(out/'outer.webp',quality=85,method=4)
if __name__=='__main__':
 mode=sys.argv[1] if len(sys.argv)>1 else 'full'
 (out/'ground').mkdir(exist_ok=True)
 if mode=='dem':height()
 elif mode=='outer':backdrop()
 else:
  if not (cache/'height.npy').exists():height()
  write(out/'sectors.json',sections())
  layers=Layers()
  for k,(i,j) in enumerate(sections()):
   if mode=='pilot' and k>=9:break
   texture(layers,i,j)
   if k%5==0:print(k,i,j,flush=True)
