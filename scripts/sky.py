"""Re-pack a CC0 HDR probe into an 8-bit, exposure-compressed lighting lookup."""
from geo import *
import cv2
from PIL import Image
hdr=root/'public/material/winter_sky.hdr'
if not hdr.exists():hdr=cache/'winter_sky.hdr'
im=cv2.imread(str(hdr),cv2.IMREAD_UNCHANGED)[:,:,::-1]
# extended sRGB curve and gentle highlight compression for the atmosphere
print('sky colour at zenith, middle, horizon, average',[(im[y].mean(0)).round(3) for y in [0,440,980]])
rgb=np.clip(im*1.62,0,80)
a=np.power(rgb/(rgb+.68),1/2.22)
Image.fromarray((a*255).astype('uint8')[:1024]).save(root/'public/material/sky.webp',quality=94)
