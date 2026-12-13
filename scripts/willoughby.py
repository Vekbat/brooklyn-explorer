"""Read the actual TypeScript profiles against the local city geometry.

Run after the main GIS build. --verify also checks the 2017 surface samples,
occupancy evidence and presence of the five source addresses.
"""
from geo import *
import subprocess, zlib
BINS={3397720:'388 Bridge',3424451:'Avalon / AVA',3430308:'55 Willoughby',3427523:'111 Willoughby',3421378:'One Clinton'}
def blockpoly(record):
 rings=record[7]
 pts=lambda r:list(zip(r[::2],r[1::2]))
 return Polygon(pts(rings[0]),[pts(k) for k in rings[1:]])
def read(blocks):
 # Compile the same code as Vite. Only the profile function is invoked.
 script="""
 import {transformWithOxc} from 'vite'
 import {readFileSync} from 'node:fs'
 const p='src/willoughby.ts'
 const {code}=await transformWithOxc(readFileSync(p,'utf8'),p)
 const body=code.replace(/^import .*$/gm,'').replace(/^export (\\{.*\\};?)$/gm,'').replace(/^export /gm,'')
 const adjust=new Function(body+'\\nreturn adjustWilloughby;')()
 const records=JSON.parse(readFileSync(0,'utf8'))
 adjust(records)
 const first=JSON.stringify(records)
 adjust(records)
 if(JSON.stringify(records)!==first)throw new Error('Profile pass is not idempotent')
 process.stdout.write(first)
 """
 return json.loads(subprocess.run(['node','--input-type=module','-e',script],input=json.dumps(blocks).encode(),cwd=root,stdout=subprocess.PIPE,check=True).stdout)
def check():
 whole=json.loads(zlib.decompress((out/'buildings.bin').read_bytes()))
 src=[r for r in whole if r[0] in BINS]
 new=read(src)
 assert len(new)>len(src)
 for old,after in zip(src,new):
  assert (old[0],old[8],old[9])==(after[0],after[8],after[9]),old[0]
  if old[9]:assert old[7]==after[7],old[8]
 assert all(not row[9] for row in new[len(src):])
 others=[r for r in whole if r[0] not in BINS]
 oth=[blockpoly(r) for r in others]
 nearby=STRtree(oth)
 collisions=[]
 for i,row in enumerate(new):
  poly=blockpoly(row)
  assert poly.is_valid and poly.exterior.is_ccw and poly.area>3 and row[3]>row[2] and row[4]>0,(row[0],row[2],poly.wkt,poly.exterior.is_ccw)
  for j,r in enumerate(new):
   if j==i:continue
   if row[2]>=r[3] or row[3]<=r[2]:continue
   assert blockpoly(r).intersection(poly).area<.02,(i,j)
  if not row[9] and row[2]>14.5:
   supports=[blockpoly(r) for r in new if r[0]==row[0] and abs(row[2]-r[3])<.02]
   assert supports and shapely.union_all(supports).intersection(poly).area>poly.area*.45, (row[0],row[2])
  for idx in nearby.query(poly):
   r=others[idx]
   if row[2]>=r[3] or row[3]<=r[2]:continue
   common=oth[idx].intersection(poly).area
   if common>.02:collisions.append((row[0],row[2],r[0],round(common,3),row[9]))
 for bid,name in BINS.items():
  rows=sorted([r for r in new if r[0]==bid],key=lambda r:r[2])
  base=next(r for r in rows if r[9])
  print(f'{bid} {name:16s} {len(rows)} tiers, {base[2]:.2f} to {max(r[3] for r in rows):.2f} m NAVD88, {blockpoly(base).area:.0f} m² base')
 print('Touching neighboring records > 0.02 m²:',collisions)
 assert all(is_base or value<.13 for _,_,_,value,is_base in collisions)
 if '--verify' in sys.argv:
  elevation=np.load(cache/'surface.npy',mmap_mode='r')
  for x,z,e in [(-252,-77,30),(-217,-54,158),(-219,-57,172),(-219,-60,183),(-225,-74,190),(-174,-84,102),(-172,-103,194)]:
   i,j=4608+2*x,4608+2*z
   y=float(np.median(elevation[j-1:j+2,i-1:i+2]))
   print('Measured',x,z,'=',round(y,2),'m vs broad plane',e)
   assert abs(y-e)<3.1
  addresses=load(cache/'addresses.json')['features']
  owners=load(cache/'certificates.json')
  for bid,num in [(3397720,'388'),(3430308,'55'),(3427523,'111'),(3421378,'1')]:
   assert any(r['bin']==str(bid) and r['house_no']==num and r['c_of_o_status']=='CO Issued' for r in owners)
  for bid,num in [(3397720,'384'),(3397720,'388'),(3424451,'214'),(3424451,'100')]:
   assert any(r['properties']['bin']==str(bid) and r['properties']['house_number']==num for r in addresses)
  print('Current address aliases and occupancy record checks passed.')
if __name__=='__main__':check()
