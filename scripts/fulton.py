"""Verify Fulton Mall commercial controls and place dated DOT shelters on public sidewalks.
Keep original public records in the ignored cache. No embedded photographs.
"""
from geo import *
from shapely.geometry import MultiPoint

# The corridor is about 28 degrees south of grid east. Front.positive points north on the south side.
A=np.array([.88526,.46510]);N=np.array([-.46510,.88526])
origin=np.array([-264.84,16.54])
IDs=['307491','302433','302945']
fronts=[3000374,3000385,3429047,3000440,3000441,3000443,3329437,3000444,
 3000400,3413889,3332518,3000447,3388462,3000323,3335899]
def get(key,where):
 path=cache/f'fulton-{key}.json'
 if not path.exists():
  import requests
  url='https://data.cityofnewyork.us/resource/'+key+'.json'
  r=requests.get(url,params={'$where':where,'$limit':1000},timeout=40)
  r.raise_for_status()
  assert isinstance(r.json(),list) and len(r.json())<1000
  path.write_bytes(r.content)
 return load(path)
def records():
 selected=get('gkb8-hn5i',"upper(main_street) like 'FULTON%'")
 asset={p['bus_stop_id']:p for p in selected if p['bus_stop_id'] in IDs}
 loc=get('t4f2-8md7',"upper(on_street) like 'FULTON%'")
 stops=[p for p in loc if p.get('busstopid') in IDs]
 for key in IDs:
  assert int(asset[key]['num_of_shelters'])==len([q for q in stops if q['busstopid']==key]),key
  assert asset[key]['shelter_in_service'] and not asset[key]['bench'] and not asset[key]['leaning_bar']
  assert asset[key]['routes']==('B025, B038, B038 LTD, B052' if key=='302945' else 'B025, B026, B038, B038 LTD, B052')
 return asset,stops
def xy(x,z):
 return np.array([x,z])
def uv(x,z):
 d=xy(x,z)-origin
 return tuple(float(d@t) for t in [A,N])
def slab(p,width,depth):
 return Polygon([p+A*x*width*.5+N*y*depth*.5 for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]])
def front(m,i):
 p=next(b for b in m if b[0]==i and b[9])
 assert p[7] and p[3]-p[2]>5
 r=np.reshape(p[7][0],(-1,2));sign=1 if p[8].split()[0].isdigit() and int(p[8].split()[0])%2==0 else -1
 if i==3332518:sign=1
 result=[]
 for n,(a,b) in enumerate(zip(r,np.roll(r,-1,axis=0))):
  vec=b-a;size=np.linalg.norm(vec)
  if size<2 or np.dot(A,vec)*sign<.95*size:continue
  u,v=uv(*((a+b)*.5))
  if abs(v-(0 if sign==1 else -25))>5:continue
  result.append([n,*b.tolist(),*a.tolist()])
 assert result, (i,p[8])
 return result
def build():
 asset,stops=records()
 m=load(cache/'model.json');street=load(cache/'street-model.json')
 parts={str(k):front(m,k) for k in fronts}
 paths=[LineString([p[:2] for p in points]) for points in load(out/'paths.json')]
 path=shapely.union_all(paths)
 # The standing camera at Hoyt, route footprints, traffic and other fixture clearance.
 bounds=box(-464,-161,-27,144)
 def area(name):
  geos=[]
  for f in load(cache/(name+'.json'))['features']:
   if not f['geometry']:continue
   g=project(f['geometry'])
   if g.intersects(bounds):geos.append(g if g.is_valid else shapely.make_valid(g))
  return shapely.union_all(geos)
 sidewalks=area('walks')
 roads=area('roads')
 corridor=sidewalks.difference(roads.buffer(.05)).buffer(.03)
 shapely.prepare(corridor)
 fixtures=[];lamp=[];guards=[]
 for b in m:
  if not b[9]:continue
  r=np.reshape(b[7][0],(-1,2))
  if np.min(r[:,1])>201 or np.max(r[:,1])< -192 or np.min(r[:,0])>10 or np.max(r[:,0])<-515:continue
  fixtures.append(Polygon(r).buffer(.27))
 places=load(data/'places.json')
 cameras=[places['Fulton Mall'][:2],[-243,5],[-154,67.8]]
 for x,z in cameras:
  assert corridor.contains(Point(x,z)),f'outside sidewalk {x},{z}'
  fixtures.append(Point(x,z).buffer(1.1))
 for v in street.values():
  for k,radius in [('f',.34),('s',2.7),('p',.54),('v',2.68)]:
   for a in v[k]:
    x,z=a[1:3] if k=='f' else a[:2]
    if not bounds.contains(Point(x,z)): continue
    fixtures.append(Point(x,z).buffer(radius,quad_segs=6))
    u,w=uv(x,z)
    if k=='f' and a[0]=='lamp' and a[4] and 'FULTON' in a[4].upper() and -210<u<240:lamp.append(a)
 trees=load(cache/'tree-model.json')
 tlist=[]
 for x,z,d,*_ in trees:
  u,v=uv(x,z)
  if not (-210<u<244 and -32<v<4):continue
  tlist.append([x,z,d]);fixtures.append(Point(x,z).buffer(.68,quad_segs=6))
 feas=shapely.union_all(fixtures);shapely.prepare(feas)
 sheds=[];limits=[];surfaces=[]
 for s in sorted(stops,key=lambda p:p['shelter_id']):
  key=s['busstopid'];x,z=xz(*s['location1']['coordinates']);loc=xy(x,z)
  # orient front toward bus lane. On the northern side the street is southeast.
  sign=-1 if asset[key]['strt_side']=='S' else 1
  find=None
  for width in [4.67,4.22,3.81]:
   offsets=sorted((du*du+dv*dv,du,dv) for du in np.arange(-7.0,7.01,.2) for dv in np.arange(-4.6,4.61,.2))
   for d2,du,dv in offsets:
    mid=loc+A*du+N*dv
    body=slab(mid,width,1.49)
    if not corridor.contains(body) or feas.intersects(body) or path.distance(body)<.74:continue
    if any(p.distance(body)<.69 for p in surfaces):continue
    find=[s['shelter_id'],key,*[round(float(v),3) for v in mid],width,sign]
    print(key,s['shelter_id'],[round(float(v),2) for v in loc],find[2:4],'offset',round(math.sqrt(d2),3),'walk',round(path.distance(body),3),flush=True)
    sheds.append(find);surfaces.append(body)
    limits.append([key,s['shelter_id'],round(math.sqrt(d2),3),round(path.distance(body),3)])
    break
   if find:break
  if not find:print('No fit',key,s['shelter_id'],x,z,uv(x,z))
 for x,z,diameter in tlist:
  mid=xy(x,z);g=slab(mid,1.81,1.125)
  if path.distance(g)<.54 or any(g.distance(a)<.36 for a in surfaces):continue
  if not sidewalks.buffer(.1).contains(g):continue
  nearby=[p for p in fixtures if g.intersects(p) and p.distance(Point(x,z))>.015]
  if nearby:continue
  guards.append([x,z,round(diameter)])
 lamps=[[x,z,ang] for key,x,z,ang,label in lamp]
 print('lamp positions',lamps)
 print('tree guards',len(guards))
 print('edges',[(k,len(v)) for k,v in parts.items()])
 print('minimum frontage clearance',min((path.distance(LineString([r[1:3],r[3:5]])),i) for i in parts for r in parts[i]))
 return {'fronts':parts,'shelters':sheds,'trees':guards,'lights':lamps},limits
if __name__=='__main__':
 d,checks=build()
 if '--write' in sys.argv:write(data/'fulton.json',d)
 if '--verify' in sys.argv or '--live' in sys.argv:
  assert d==load(data/'fulton.json'),'Generated controls differ. Inspect source updates before --write.'
  assert len(checks)==5 and min(r[-1] for r in checks)>=.74
  write(root/'evidence/fulton-sites.json',{'shelters':checks,'lights':len(d['lights']),'treeEnclosures':len(d['trees']),'surfaces':sum(map(len,d['fronts'].values()))})

# Keep the run-time check beside its GIS controls. It works against dev and
# production without adding debugging methods to the scene.
AUDIT_JS=r"""
import {setup} from './tests/browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const baseUrl=process.env.APP||'http://127.0.0.1:5178'
const all=[]
for(const phone of [false,true]){
 const sim=await setup({phone,wk:phone,baseUrl})
 const {p,go,id,tick,end,view,errors,warnings,failed}=sim
 const hit=target=>phone?target.tap({timeout:4500}):target.click({timeout:4500})
 const place=async name=>{
  await id('places','.location')
  await p.locator('#query').fill(name)
  const top=p.locator('#results .place').first()
  assert.equal(await top.getAttribute('aria-label'),name)
  await hit(top);await tick(820)
  const clear=await p.evaluate(()=>{
   const {nav,streets}=window.bk
   return nav.mode==='walk'&&!nav.paused&&!streets.solid(nav.pos.x,nav.pos.z,nav.pos.y,.31)
  })
  assert.ok(clear,'Unable to stand at '+name)
  return await view()
 }
 try{
  const ready=await go()
  const pos=await place('Fulton Mall')
  const result=await p.evaluate(()=>{
   const {scene,streets,stats}=window.bk
   const mall=scene.getObjectByName('Fulton Mall')
   const children=[],low=[]
   mall.traverse(m=>{
    if(!m.isMesh)return
    const n=m.count??1
    const tris=(m.geometry.index?.count??m.geometry.attributes.position.count)*n/3
    const a=m.instanceMatrix?.array
    if(!m.geometry.attributes.position.array.every(Number.isFinite))throw Error('Invalid vertex')
    if(a){
     if(!a.every(Number.isFinite))throw Error('Invalid placement')
     for(let q=0;q<n*16;q+=16){
      const u=a[q+12],v=a[q+14]
      const bottom=a[q+13]-.5*(Math.abs(a[q+1])+Math.abs(a[q+5])+Math.abs(a[q+9]))
      if(bottom-streets.heights.at(u,v)>2.16)continue
      const shape=[]
      for(let i=-.5;i<=.5;i++)for(let j=-.5;j<=.5;j++)for(let k=-.5;k<=.5;k++){
       shape.push([u+i*a[q]+j*a[q+4]+k*a[q+8],v+i*a[q+2]+j*a[q+6]+k*a[q+10]])
      }
      low.push(shape)
     }
    }
    children.push({name:m.name,n,tris})
   })
   const tiers=streets.blocks.filter(r=>[3335899,3413889,3000400].includes(r[0]))
   return {children,tiers,low,stats:stats()}
  })
  const {tiers,children,low}=result
  const entry={browser:phone?'Playwright WebKit touch simulation at 390×844 and 844×390':'Chrome desktop 1360×840',readyMs:ready,
   meshes:children.length,triangles:children.reduce((a,b)=>a+b.tris,0),parts:children.reduce((a,b)=>a+b.n,0),
   positions:{mall:pos},tiers,low,children,errors,warnings,failed}
  if(phone)await sim.shot('fulton-wk-hoyt')
  entry.positions.wheeler=await place('The Wheeler')
  if(phone){
   await sim.shot('fulton-wk-place')
   await p.setViewportSize({width:844,height:390})
   await tick(470)
   assert.deepEqual(await view(),entry.positions.wheeler)
   await sim.shot('fulton-wk-wheeler')
   await id('fly');await tick(70)
   assert.equal(await p.evaluate(()=>window.bk.nav.mode),'fly')
   await id('walk')
   await place('Fulton Mall')
  }
  await id('home')
  await tick(130)
  assert.equal(await p.evaluate(()=>window.bk.nav.mode),'walk')
  console.log(entry.browser,entry.meshes,'mesh batches',entry.triangles,'triangles',low.length,'low volumes',errors,failed)
  assert.ok(entry.triangles<(phone?53000:66000))
  assert.ok(entry.meshes<=24)
  assert.equal(errors.length,0)
  all.push(entry)
 }finally{await end()}
}
fs.writeFileSync('cache/fulton-live.json',JSON.stringify(all))
"""
def live():
 import subprocess
 subprocess.run(['node','--input-type=module','-e',AUDIT_JS],cwd=root,check=True)
 paths=shapely.union_all([LineString([p[:2] for p in points]) for points in load(out/'paths.json')])
 report=load(cache/'fulton-live.json')
 for result in report:
  shapes=[MultiPoint(r).convex_hull for r in result.pop('low')]
  lower=shapely.union_all(shapes)
  gap=paths.distance(lower)
  print('walking path clearance',gap,'m')
  assert gap>=.31,('blocked route',gap)
  result.update(lowInstances=len(shapes),routeClearanceM=round(gap,4))
  blocks=result.pop('tiers')
  volumes={}
  for bid in [3335899,3413889,3000400]:
   levels=[b for b in blocks if b[0]==bid]
   assert len([b for b in levels if b[9]])==1
   assert len(levels)>1
   shapes=[Polygon(np.reshape(r[7][0],(-1,2))) for r in levels]
   original=shapes[next(k for k,b in enumerate(levels) if b[9])]
   seq=[]
   for i,(b,r) in enumerate(zip(levels,shapes)):
    assert r.is_valid and r.exterior.is_ccw and b[3]>b[2],(bid,i)
    assert original.buffer(.02).contains(r),(bid,i,'outside original footprint')
    for j in range(i):
     if min(b[3],levels[j][3])-max(b[2],levels[j][2])>1e-4:
      assert r.intersection(shapes[j]).area<.02,(bid,i,j,'same-height overlap')
    seq.append({'baseM':b[2],'roofM':b[3],'areaM2':round(r.area,2)})
   if bid==3335899:
    assert abs(max(b[3] for b in levels)-99.72)<.01
    assert max(s.area for b,s in zip(levels,shapes) if b[3]>93.69)<500
   volumes[str(bid)]=seq
  result.update(shells=volumes)
 (root/'evidence/fulton-audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
if __name__=='__main__' and '--live' in sys.argv:live()
