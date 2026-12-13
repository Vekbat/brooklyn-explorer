"""Acquire surrounding city silhouettes and LiDAR for older waterfront towers."""
from geo import *
from fetch import get
import lidar
from concurrent.futures import ThreadPoolExecutor
def survey():
 target=cache/'seaport.npy'
 if target.exists():return
 area=box(-3020,-2970,-1440,-1180)
 records=lidar.tiles(area)
 print('Seaport context',len(records),flush=True)
 a=np.full((4096,4096),-10,dtype='f')
 with ThreadPoolExecutor(2) as pool:
  for file in pool.map(lidar.cloud,records):
   lidar.rasterize(file,a,-3200,-3200)
 np.save(target,a)
def context():
 areas=[
 ('waterfront-',box(-3200,-3240,-820,-1085),'height_roof > 24'),
 ('midtown-',box(-2780,-8900,2400,-5880),'height_roof > 335'),
 ('nearby-',box(-2500,-2280,2510,2230),'height_roof > 40')]
 for prefix,area,query in areas:get('buildings',area,prefix,query)
if __name__=='__main__':
 with ThreadPoolExecutor(2) as pool:
  jobs=[pool.submit(f) for f in [survey,context]]
  for job in jobs:job.result()
