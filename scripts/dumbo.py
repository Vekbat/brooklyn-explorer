"""Inspect north-up city orthophotography, OTI contours and the 2017 surface.
No network or build step required once the source cache is present. Example:
.venv/bin/python scripts/dumbo.py olympia --ortho
"""
import math, argparse
from collections import Counter
from pathlib import Path
from geo import cache, out, root, np, load
from PIL import Image, ImageDraw
from scipy.ndimage import median_filter,maximum_filter
from shapely.geometry import Polygon, box
from terrain import Terrain
# Bounds bracket the public exterior features of interest in the model frame.
sites={
 'olympia':(-730,-1280,-610,-1190,8,3426503),
 'main':(-650,-1440,-550,-1350,9,3346104),
 'empire':(-811,-1450,-648,-1360,6,3000019),
 'washington':(-660,-1432,-465,-1260,5,3329425),
 'shore':(-95,-1820,366,-1430,2,0),
 'vinegar':(38,-1540,288,-1200,3,0),
 'north':(-1050,-1610,-300,-1100,1.6,0),
}
def shot(name,ortho=False,surface=False):
 x,z,X,Z,res,bid=sites[name]
 w,h=round((X-x)*res),round((Z-z)*res)
 rows=load(cache/'model.json')
 a=np.load(cache/'surface.npy',mmap_mode='r')
 cut=a[(z+2304)*2:(Z+2304)*2,(x+2304)*2:(X+2304)*2]
 dense=median_filter(np.where(cut<0,maximum_filter(cut,3),cut),3)
 if ortho or surface:
  if surface:
   import cv2
   rgb=cv2.applyColorMap(np.clip((dense+3)*2.5,0,255).astype('uint8'),cv2.COLORMAP_TURBO)
   im=Image.fromarray(rgb[:,:,::-1]).resize((w,h),Image.Resampling.NEAREST)
  else:
   im=Image.new('RGB',(w,h))
   for i in range(math.floor((x+128)/256),math.floor((X+128)/256)+1):
    for j in range(math.floor((z+128)/256),math.floor((Z+128)/256)+1):
     src=Image.open(out/'ground'/f'{i}_{j}.webp')
     im.paste(src.resize((round(256*res),round(256*res))), (round((i*256-128-x)*res),round((j*256-128-z)*res)))
  draw=ImageDraw.Draw(im,'RGBA')
  tick=10 if res>4 else (25 if res>=2 else 50)
  for start,end,flip in [(x,X,False),(z,Z,True)]:
   for value in range(int(math.ceil(start/tick))*tick,end,tick):
    v=round((value-start)*res)
    draw.line((0,v,w,v) if flip else (v,0,v,h),fill=(240,244,150,94))
    for off in (.0, .5):
     draw.text((int(w*off),v) if flip else (v,int(h*off)),str(value),fill='white',stroke_width=2,stroke_fill='black')
  path=root/'evidence'/('dumbo-'+name+('-height' if surface else '-ortho')+'.jpg')
  im.save(path,quality=94);print(path)
 else:
  field=Terrain()
  print(name,'range',x,z,X,Z,'ground at center',field((x+X)/2,(z+Z)/2), 'peak',float(dense.max()))
  print(Counter(np.rint(dense[dense>8]).astype(int).tolist()).most_common(18))
  for b in rows:
   pts=np.asarray(b[7][0]).reshape(-1,2)
   if b[0]!=bid and (not b[9] or not box(x,z,X,Z).contains(Polygon(pts).centroid)):continue
   print(b[:7],str(b[8]),pts.round(2).tolist())
  step=max(4,int((X-x)/28))
  print(' z/x', ' '.join(f'{i:5}' for i in range(x,X,step)))
  for j in range(z,Z,step):
   print(f'{j:4}',' '.join(f'{int(np.median(dense[(j-z)*2:(j-z)*2+4,(i-x)*2:(i-x)*2+4])):5}' for i in range(x,X,step)))
if __name__=='__main__':
 p=argparse.ArgumentParser()
 p.add_argument('site',choices=sites)
 p.add_argument('--ortho',action='store_true')
 p.add_argument('--surface',action='store_true')
 args=p.parse_args()
 shot(args.site,args.ortho,args.surface)
