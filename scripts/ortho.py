"""NYC OTI true orthophotos, March 14–24, 2024. CC BY 4.0.
Keep a bounded, local imagery mosaic for this area. 256² source tiles, WGS84 Mercator.
"""
from geo import *
import io, time, requests, mercantile, threading, concurrent.futures
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates
url='https://tiles.arcgis.com/tiles/yG5s3afENB5iO9fj/arcgis/rest/services/NYC_Orthos_2024/MapServer'
thread=threading.local()
def get(t):
 path=cache/f'ortho/{t.z}-{t.x}-{t.y}.jpg'
 if path.exists():return
 if not hasattr(thread,'s'):thread.s=requests.Session()
 for i in range(6):
  try:
   r=thread.s.get(f'{url}/tile/{t.z}/{t.y}/{t.x}',timeout=22)
   r.raise_for_status()
   im=Image.open(io.BytesIO(r.content))
   im.verify()
   assert im.size==(256,256)
   temp=path.with_suffix('.part')
   temp.write_bytes(r.content)
   temp.replace(path)
   time.sleep(.12)
   return
  except Exception as e:
   if i==5:print('Tile failed',t,repr(e),flush=True);raise
   time.sleep(2**i)
def download(area,z):
 (cache/'ortho').mkdir(parents=True,exist_ok=True)
 tiles=list(mercantile.tiles(*bounds(area),z))
 tiles.sort(key=lambda t:Point(*xz(*mercantile.ul(t))).distance(Point(0,0)))
 print(f'{len(tiles)} tiles at z{z}',flush=True)
 with concurrent.futures.ThreadPoolExecutor(4) as pool:
  for i,r in enumerate(pool.map(get,tiles)):
   if i%100==0:print(i,flush=True)
def read(x,z,w,h,size,level=19):
 """A ground-plane raster at user resolution, north up, local state plane metres."""
 nx,ny=(size,size) if isinstance(size,int) else size
 xs=np.linspace(x,x+w,4);ys=np.linspace(z,z+h,4)
 a,b=ll(*np.meshgrid(xs,ys))
 n=256*2**level
 tx=(a+180)/360*n
 ty=(1-np.arcsinh(np.tan(np.deg2rad(b)))/math.pi)/2*n
 x1,y1=math.floor((tx.min()-1)/256),math.floor((ty.min()-1)/256)
 x2,y2=math.ceil((tx.max()+1)/256),math.ceil((ty.max()+1)/256)
 mosaic=np.zeros(((y2-y1)*256,(x2-x1)*256,3),np.uint8)
 for j in range(y1,y2):
  for i in range(x1,x2):
   path=cache/f'ortho/{level}-{i}-{j}.jpg'
   if not path.exists():get(mercantile.Tile(i,j,level))
   u,v=(i-x1)*256,(j-y1)*256
   mosaic[v:v+256,u:u+256]=np.array(Image.open(path).convert('RGB'))
 from scipy.interpolate import RectBivariateSpline
 t=np.arange(4)
 coords=[RectBivariateSpline(t,t,p, kx=2,ky=2)((np.arange(ny)+.5)*3/ny,(np.arange(nx)+.5)*3/nx) for p in [ty-y1*256-.5,tx-x1*256-.5]]
 return Image.fromarray(np.stack([map_coordinates(mosaic[:,:,i],coords,order=1,mode='nearest') for i in range(3)],axis=2))
if __name__=='__main__':
 mode=sys.argv[1] if len(sys.argv)>1 else 'full'
 if mode=='pilot':
  download(box(-160,-160,160,160),20)
  im=read(-120,-135,260,260,1560,20)
  im.save(cache/'city-ortho.jpg',quality=95)
  dr=ImageDraw.Draw(im)
  for i in range(-120,141,10):
   xx=(i+120)*6; yy=(i+135)*6
   dr.line((xx,0,xx,1560),fill='#aaaa77',width=1)
   dr.line((0,yy,1560,yy),fill='#aaaa77',width=1)
   for a in [0,550,1050,1510]:
    dr.text((xx,a),str(i),fill='white',stroke_width=2,stroke_fill='black')
    dr.text((a,yy),str(i),fill='white',stroke_width=2,stroke_fill='black')
  im.save(cache/'city-grid.jpg',quality=95)
 else:
  download(box(-2308,-2308,1796,1796),19)
  download(box(-536,-536,536,536),20)
  download(box(-6150,-6150,4102,4102),17)
