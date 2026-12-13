"""Read the local NYC imagery, footprint and DOB caches to check the eastern towers.
Run with --maps for annotated reference tiles or --check for source validation.
"""
from geo import *
import datetime as dt
import argparse, subprocess, os
BINS={3429327:'Fulton',3429595:'Everly',3424477:'Paxton',3429537:'Alloy',3429042:'LIU field',3426373:'Willoughby',3429317:'Eighty Nine'}
evidence=root/'evidence'
def audit():
 rows=load(cache/'model.json')
 records=load(cache/'buildings.json')['features']
 co=load(cache/'certificates.json')
 report={}
 for bin,name in BINS.items():
  raw=[r['properties'] for r in records if int(r['properties']['bin'])==bin]
  house=[r for r in rows if r[0]==bin and r[9]]
  assert len(raw)==len(house)==1,(name,raw,house)
  p=raw[0]
  d=sorted(dt.datetime.strptime(r['c_of_o_issuance_date'].split()[0],'%m/%d/%y').date().isoformat() for r in co if int(r['bin'])==bin and r['job_type'].upper()=='NEW BUILDING')
  assert d,name+' lacks matched New Building CO'
  report[str(bin)]={'label':name,'address':house[0][8],'roof_ft':p['height_roof'],'record_edited':p['last_edited_date'],'status':p['last_status_type'],'ground_m':house[0][2],'source_top_m':house[0][3],'first_new_CO':d[0],'latest_new_CO':d[-1]}
  print(name,report[str(bin)])
 (evidence/'ashland-source-audit.json').write_text(json.dumps(report,indent=2)+'\n')
def maps():
 from ortho import read
 from PIL import ImageDraw
 rows=load(cache/'model.json')
 for title,x,z,w,h,scale,level in [('broadway',70,120,330,190,4,20),('campus',200,-120,180,260,4,20),('alloy',260,530,140,110,6,19)]:
  im=read(x,z,w,h,(w*scale,h*scale),level)
  dr=ImageDraw.Draw(im,'RGBA')
  def at(i,j):return ((i-x)*scale,(j-z)*scale)
  for i in range(x,x+w,10):
   dr.line((at(i,z),at(i,z+h)),fill=(203,195,187,108),width=1)
   for j in range(z,z+h,10):
    if i==x:
     dr.line((at(i,j),at(i+w,j)),fill=(203,195,187,108),width=1)
    if (j-z)%70==0:dr.text(at(i,j),str(i),fill='white',stroke_width=1,stroke_fill='black')
    if (i-x)%90==0 and (j-z)%70!=0:dr.text(at(i,j),str(j),fill='white',stroke_width=1,stroke_fill='black')
  for b in rows:
   if not b[9]:continue
   ring=list(zip(*[b[7][0][k::2] for k in [0,1]]))
   shape=Polygon(ring)
   if not shape.intersects(box(x,z,x+w,z+h)):continue
   pts=[at(*p) for p in ring]
   dr.line(pts+pts[:1],fill=(235,196,25,220) if b[0] in BINS else (55,199,235,175),width=2)
   if b[0] not in BINS:
    dr.text(at(shape.centroid.x,shape.centroid.y),str(b[0]),fill='#a4f7ff',stroke_width=1,stroke_fill='black')
  im.save(evidence/f'ashland-oti-{title}.jpg',quality=95)
def verify(offline=False):
 """Validate live plates and frustum-cullable detail groups independently of source QA."""
 js=r"""
 import {setup} from './tests/browser.mjs'
 const harness=await setup({baseUrl:process.env.APP||'http://127.0.0.1:5178'})
 try{
  await harness.go()
  const output=await harness.p.evaluate(async()=>{
   const {scene,streets}=window.bk
   const group=scene.getObjectByName('Ashland and Fulton')
   if(!group)throw Error('Ashland detail missing')
   const counts=[]
   const material=new Set()
   for(const b of group.children){
    let tris=0,meshes=0
    b.traverse(m=>{
     if(!m.isMesh)return
     meshes++
     tris+=(m.geometry.index?.count??m.geometry.attributes.position.count)*(m.count||1)/3
     if(m.instanceMatrix&&m.instanceMatrix.array.some(v=>!Number.isFinite(v)))throw Error('Instance matrix invalid')
     if(m.geometry.attributes.position.array.some(v=>!Number.isFinite(v)))throw Error('Geometry invalid')
     material.add(m.material)
    })
    counts.push({site:b.name,tris,meshes})
   }
   return {counts,materials:material.size,blocks:streets.blocks.filter(b=>{const r=b[7][0];return r[0]>10&&r[0]<500&&r[1]>-200&&r[1]<720})}
  })
  if(harness.errors.length>0)throw Error(harness.errors.join('\n'))
  process.stdout.write(JSON.stringify(output))
 }finally{await harness.end()}
 """
 if offline:
  # Transform the same TS modules in-process. No browser or dev server required.
  js=r"""
 import {readFileSync} from 'node:fs'
 import {registerHooks} from 'node:module'
 import {transformSync} from 'rolldown/experimental'
 import {inflateSync} from 'node:zlib'
 registerHooks({
  resolve(spec,ctx,next){
   if(spec.startsWith('./')&&!spec.endsWith('.ts')&&ctx.parentURL?.endsWith('.ts'))spec+='.ts'
   return next(spec,ctx)
  },
  load(url,ctx,next){
   if(!url.endsWith('.ts'))return next(url,ctx)
   const src=readFileSync(new URL(url),'utf8')
   return {format:'module',shortCircuit:true,source:transformSync(url,src).code}
  }
 })
 globalThis.matchMedia=()=>({matches:false})
 const {ashland,adjustAshland}=await import('./src/ashland.ts')
 const {Finishes}=await import('./src/kit.ts')
 const {HeightField}=await import('./src/data.ts')
 const cells=JSON.parse(inflateSync(readFileSync('public/world/buildings.bin')))
 const bytes=inflateSync(readFileSync('public/world/terrain.bin'))
 const terrain=new HeightField(new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2))
 const initial=cells.length
 const ordinal=cells.map(b=>[b[0],b[8]])
 adjustAshland(cells)
 const baseline=JSON.stringify(cells);adjustAshland(cells)
 if(baseline!==JSON.stringify(cells))throw Error('Idempotence')
 if(ordinal.some(([id,address],i)=>cells[i][0]!==id||cells[i][8]!==address))throw Error('Base assignment changed')
 const group=ashland(new Finishes({}),terrain,cells)
 const streets={blocks:cells}
 function audit(){
 """+js[js.index('   const counts=[]'):js.index('  })\n  if(harness.errors')]+r"""
 }
 const stats=audit()
 stats.newTiers=cells.length-initial
 process.stdout.write(JSON.stringify(stats))
 """
 raw=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=root,text=True))
 rows=raw.pop('blocks')
 groups={b:[p for p in rows if p[0]==b] for b in BINS}
 before={b[0]:b for b in load(cache/'model.json') if b[0] in BINS and b[9]}
 def shape(b):
  ext,*holes=[np.asarray(r).reshape((-1,2)) for r in b[7]]
  return Polygon(ext,holes)
 models=[shape(b) for b in rows]
 index=STRtree(models)
 assert len(raw['counts'])==len(BINS)
 raw['tiers']={}
 raw['within_site_overlaps']=[]
 raw['adjacent_overlaps']=[]
 for b,group in groups.items():
  base=group[0]
  assert sum(int(v[9]) for v in group)==1 and base[9],(b,'duplicate base')
  assert base[7:9]==before[b][7:9],(b,'source footprint changed')
  stats=[]
  for tier in group:
   assert tier[2]<tier[3] and tier[4]>0,(b,'invalid height')
   g=shape(tier)
   assert g.is_valid and g.exterior.is_ccw and g.area>.001,(b,g.wkt)
   lower=[shape(t) for t in group if abs(t[3]-tier[2])<.001]
   supports=round(g.intersection(shapely.union_all(lower)).area/g.area,4) if lower else None
   if not tier[9] and not lower:assert b==3426373 and tier[2]==29.18,(b,'unsupported')
   if supports is not None:assert supports>.85,(b,'unverified overhang fraction',supports)
   stats.append([tier[2],tier[3],round(g.area,2),supports])
   for j in index.query(g,predicate='intersects'):
    nb=rows[j]
    if nb is tier or max(tier[2],nb[2])>=min(tier[3],nb[3])-.001:continue
    area=g.intersection(models[j]).area
    if area>.05:
     if not tier[9]:raise ValueError(f'New tier overlaps existing structure {b} and {nb[0]}')
     name='within_site_overlaps' if b==nb[0] else 'adjacent_overlaps'
     raw[name].append([b,tier[2],nb[0],nb[2],round(area,3)])
  raw['tiers'][str(b)]=stats
 (evidence/('ashland-offline-audit.json' if offline else 'ashland-live-audit.json')).write_text(json.dumps(raw,indent=2)+'\n')
 print('Total site detail triangles',sum(v['tris'] for v in raw['counts']))
 print('Tiers [bottom, top, area, support]',raw['tiers'])
 print('Overlap [BIN, base, BIN, base, area]',raw['within_site_overlaps'],raw['adjacent_overlaps'])
 assert not raw['within_site_overlaps']
if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--maps',action='store_true')
 parser.add_argument('--check',action='store_true')
 parser.add_argument('--verify',action='store_true')
 parser.add_argument('--offline',action='store_true')
 args=parser.parse_args()
 if args.maps:maps()
 if args.check or not args.maps:audit()
 if args.verify:verify()
 if args.offline:verify(True)
