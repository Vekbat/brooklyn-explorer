"""Extend the ground below the Manhattan Bridge approach.
Coarser DEM samples join the north rim of the Brooklyn mesh at z = -2176.
"""
from geo import *
import rasterio,zlib
from rasterio import windows
from rasterio.enums import Resampling
from rasterio.features import rasterize
from scipy import ndimage as ndi
from affine import Affine

def approach():
 x,z,step,w,d=-1664,-2944,4,321,193
 low,high=x-.5*step,z-.5*step
 with rasterio.open(cache/'nyc-dem.tif') as f:
  win=windows.from_bounds(x0+low/ft,y0-(high+step*d)/ft,x0+(low+step*w)/ft,y0-high/ft,f.transform)
  h=f.read(1,window=win,out_shape=(d,w),resampling=Resampling.average,boundless=True,fill_value=-999)*ft
 missing=(h< -12)|(h>45)|~np.isfinite(h)
 assert missing.mean()<.49
 nearest=ndi.distance_transform_edt(missing,return_distances=False,return_indices=True)
 h=np.where(missing,h[tuple(nearest)],h)
 h=ndi.gaussian_filter(ndi.median_filter(np.clip(h,.65,25.),3),.54)
 grid=rasterize([g for g,_ in features('land')],out_shape=(d,w),transform=Affine(step,0,low,0,step,high),dtype='uint8').astype(bool)
 h=np.where(grid,h,-1.6)
 j,i=np.indices(h.shape)
 # Preserve underpasses at the arch where the DEM includes raised masonry.
 # Lower just the support surface beneath separately drawn drive and plaza.
 dx,dz=x+i*step+542.55,z+j*step+1565.26
 axis=np.hypot(.3876,.9218)
 u=(dx*.3876+dz*.9218)/axis
 v=(dz*.3876-dx*.9218)/axis
 under=(u>=-1294)&(u<=-1184)&(np.abs(v-4.55)<np.where(u>-1224,22.,34.))
 cap=np.interp(u,[-1294,-1264,-1236,-1224,-1184],[18.05,18.49,19.21,19.24,19.69])
 h=np.where(under,np.minimum(h,cap-.14),h)
 # At the north edge of the elevation sheet and outside the model, ease
 # the background into the distant textured plane underneath it.
 a=np.clip(np.minimum(np.minimum(i,w-1-i),j)/22.,0.,1.)
 h=np.maximum(-1.6,h*a-1.6*(1.-a))
 # Match the 8 m main mesh vertex for vertex where the two reliefs meet.
 m=np.load(cache/'height.npy',mmap_mode='r')
 rim=m[64,(x+2304)//2:(x+2304)//2+(w-1)*2+1:4]
 h[-1,::2]=rim
 h[-1,1::2]=(rim[:-1]+rim[1:])*.5
 raw=json.dumps([x,z,step,w,d,np.rint(h*20).astype(int).ravel().tolist()],separators=(',',':')).encode()
 payload=zlib.compress(raw,9)
 target=out/'approach.bin'
 print('Manhattan Bridge relief',len(payload),'bytes',int(np.sum(missing)),'extrapolated of',h.size,'height samples')
 if '--check' in sys.argv:
  assert target.read_bytes()==payload
 else:target.write_bytes(payload)
def overhead():
 import ortho,io
 # Match the 1280 × 768 m relief mesh and the tile service in ortho.py.
 ortho.download(box(-1666,-2946,-382,-2174),18)
 photo=ortho.read(-1664,-2944,1280,768,(2560,1536),18)
 buf=io.BytesIO()
 photo.save(buf,format='WEBP',quality=87,method=5)
 target=out/'approach.webp'
 if '--check' in sys.argv:assert target.read_bytes()==buf.getvalue()
 else:target.write_bytes(buf.getvalue())
 print('Manhattan Bridge orthophoto',len(buf.getvalue()),'bytes')
if __name__=='__main__':
 approach()
 overhead()
