"""Public CC0 model library. Only documented, no-account download links with explicit licenses."""
from geo import *
import requests,concurrent.futures,time
items={'people':['man-in-winter-coat','woman-in-winter-coat','walking-pedestrian-man','walking-pedestrian-woman','woman-with-shopping-bags','young-man-in-leather-jacket','realistic-young-woman-in-hoodie','man-in-raincoat','woman-in-raincoat','realistic-young-man-in-hoodie'],
       'cars':['yellow-taxi-cab','black-suv','blue-sedan-car','silver-crossover-suv','compact-cargo-van','black-sedan-car','burgundy-sedan-car','beige-sedan-car']}
folder=cache/'glbs'
folder.mkdir(exist_ok=True)
def get(slug):
 dest=folder/(slug+'.glb')
 if dest.exists():return
 url='https://mint.gg/free-3d-models/'
 md=requests.get(url+slug+'.md',timeout=30)
 md.raise_for_status()
 if 'CC0' not in md.text:raise Exception('Missing license '+slug)
 dest.with_suffix('.md').write_text(md.text)
 r=requests.get(url+'download/'+slug,timeout=90)
 r.raise_for_status()
 assert r.content[:4]==b'glTF',r.content[:50]
 dest.write_bytes(r.content)
 print(slug,len(r.content),flush=True)
 time.sleep(.4)
if __name__=='__main__':
 write(data/'props.json',items)
 with concurrent.futures.ThreadPoolExecutor(2) as e:list(e.map(get,sum(items.values(),[])))
