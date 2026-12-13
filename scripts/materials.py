from geo import *
from fetch import retrieve
import requests
dest=root/'public/material'
dest.mkdir(exist_ok=True,parents=True)
# CC0 Poly Haven assets. Reproducible download without API credentials.
for item in ['asphalt_02','red_brick','concrete_pavement','withered_grass','winter_sky']:
 url='https://api.polyhaven.com/files/'+item
 meta=cache/(item+'.json')
 if not meta.exists():
  r=requests.get(url,headers={'User-Agent':'BrooklynExplorer/1.0 (non-commercial, local art study)'},timeout=20)
  r.raise_for_status()
  meta.write_bytes(r.content)
 m=load(meta)
 print(item,list(m.keys())[:12],flush=True)
 if item=='winter_sky':items=[('hdri','4k','hdr')]
 else:items=[('Diffuse','1k','jpg'),('nor_gl','1k','jpg')]
 for k,s,f in items:
  info=m[k][s][f]
  target=(cache if item=='winter_sky' else dest)/(item+('_n' if k=='nor_gl' else '')+'.'+f)
  print(info['url'],flush=True)
  retrieve(info['url'],target,fmt='bytes')
  assert target.stat().st_size==info['size']
