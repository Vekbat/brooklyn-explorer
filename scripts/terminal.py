"""Atlantic survey overlays, massing checks and repeatable viewing positions.
All measurements in local east / south metres, height NAVD88.
"""
from geo import *
from scipy.ndimage import median_filter, maximum_filter
import argparse, json, zlib, datetime, subprocess

sites={3398156:'Barclays Center',3798063:'Atlantic Terminal pavilion',3348849:'Atlantic Terminal mall',3057470:'Atlantic Center mall',3795025:'Fort Greene Place crossing'}
def records():
 return json.loads(zlib.decompress((out/'buildings.bin').read_bytes()))
def surface(x,z,w,h):
 a=np.load(cache/'surface.npy',mmap_mode='r')
 r=a[z*2+4608:(z+h)*2+4608,x*2+4608:(x+w)*2+4608]
 return median_filter(np.where(r<0,maximum_filter(r,3),r),size=3)
def maps():
 import cv2
 from PIL import Image, ImageDraw
 from ortho import read
 rows=records()
 for label,x,z,w,h,scale in [('arena',495,800,275,228,4),('hub',420,630,355,245,3),('station',433,650,65,78,9)]:
  a=surface(x,z,w,h)
  t=56 if label=='arena' else 55 if label=='station' else 100
  img=cv2.applyColorMap(np.clip((a-13)*250/(t-13),0,255).astype('uint8'),cv2.COLORMAP_TURBO)
  img=Image.fromarray(img[:,:,::-1]).resize((scale*w,scale*h))
  for name,im in [('elev',img),('ortho',read(x,z,w,h,(w*scale,h*scale),19))]:
   dr=ImageDraw.Draw(im,'RGBA')
   def at(i,j):return ((i-x)*scale,(j-z)*scale)
   for b in rows:
    if b[9] and b[0] in sites:
     dr.polygon([at(*p) for p in np.array(b[7][0]).reshape(-1,2)],outline=(65,245,239,240),width=1)
   for u in range(10*round(x/10),x+w+1,10):
    dr.line((at(u,z),at(u,z+h)),fill=(250,235,182,83))
    if (u%20==0 or scale>4):
     for v in range(10*round(z/10),z+h,10):
      if u%80==0 or scale>4:dr.text(at(u,v),str(v),fill='white',stroke_width=1,stroke_fill='black')
    for v in (z,z+h-12/scale):dr.text(at(u,v),str(u),fill='white',stroke_width=1,stroke_fill='black')
   for v in range(10*round(z/10),z+h,10):
    dr.line((at(x,v),at(x+w,v)),fill=(250,235,182,83))
   im.save(cache/f'terminal-{label}-{name}.jpg',quality=94)
def measure():
 # Compare the uncompressed height samples with the fitted roof equation.
 a=surface(495,800,275,228)
 z,x=np.mgrid[800.:1028:.5,495.:770:.5]+.25
 r=math.radians(15.2)
 u=(x-661)*math.cos(r)+(z-933)*math.sin(r);v=(z-933)*math.cos(r)-(x-661)*math.sin(r)
 q=(a>40)&(a<59)&(abs(v)<57)&(abs(u)<57)
 c=(u-1.496)**2;d=(v+.048)**2
 model=58.313-.00440108*c-.00204394*d-.00000010484*c*c-.00000009666*d*d
 residual=np.abs(model[q]-a[q])
 assert np.median(residual)<.16 and np.percentile(residual,90)<.36
 return dict(returns=int(np.sum(q)),medianAbsErrorM=round(float(np.median(residual)),3),p90AbsErrorM=round(float(np.percentile(residual,90)),3))

def stats():
 return r"""
 const counts=[],draws=[],seen=new Set()
 group.traverse(m=>{
  if(!m.isMesh)return
  const g=m.geometry
  const n=(g.index?.count??g.attributes.position.count)*(m.count||1)/3
  for(const a of Object.values(g.attributes))if(a.array.some(v=>!Number.isFinite(v)))throw Error(m.name+' malformed geometry')
  for(const a of [m.instanceColor,m.instanceMatrix])if(a?.array.some(v=>!Number.isFinite(v)))throw Error(m.name+' malformed transforms')
  if(!Number.isInteger(n)||!n)throw Error(m.name+' triangles')
  seen.add(m.material)
  counts.push(n);draws.push([m.name||m.parent.name+' sign',n])
 })
 return {triangles:counts.reduce((x,y)=>x+y),draws,materials:seen.size,blocks:cells.filter(b=>[3398156,3798063,3348849,3057470,3795025].includes(b[0]))}
 """
def offline(phone):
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
   return {format:'module',shortCircuit:true,source:transformSync(url,readFileSync(new URL(url),'utf8')).code}
  }
 })
 globalThis.matchMedia=()=>({matches:MOBILE})
 globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})}
 const {terminal,adjustTerminal}=await import('./src/terminal.ts')
 const {Finishes}=await import('./src/kit.ts')
 const {HeightField,Streets}=await import('./src/data.ts')
 const get=key=>inflateSync(readFileSync('public/world/'+key+'.bin'))
 const cells=JSON.parse(get('buildings'))
 const bytes=get('terrain')
 const terrain=new HeightField(new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2))
 const before=cells.map(x=>[x[0],x[8]])
 adjustTerminal(cells)
 const result=JSON.stringify(cells)
 adjustTerminal(cells)
 if(result!==JSON.stringify(cells))throw Error('Rebuild changed geometry')
 if(before.some(([x,addr],i)=>cells[i][0]!==x||cells[i][8]!==addr))throw Error('Source indices changed')
 const streets=new Streets(cells,terrain)
 const tests=[
  ['Atlantic Terminal viewpoint',419.1,654.48,0,false],
  ['Arena viewpoint',564,835.45,0,false],
  ['Portrait arena viewpoint',558.97,802.1,0,false],
  ['Below bridge',591,742.5,0,false],
  ['Inside bridge',591,742.5,23,true],
  ['Subway headhouse',537,831,0,true],
  ['Canopy support',587,850,0,true],
  ['Below canopy',564,868,0,false],
  ['Canopy',564,868,26,true],
  ['Oculus opening',577.1,869.4,26,false],
  ['Station',454.2,676,0,true],
  ['Arena',615,901,0,true]
 ]
 for(const [label,x,z,y,solid] of tests){
  if(streets.solid(x,z,y||terrain.at(x,z)+1.72)!==solid)throw Error('Collision at '+label)
 }
 const group=terminal(new Finishes({}),terrain,cells)
 function audit(){
 """+stats()+r"""
 }
 process.stdout.write(JSON.stringify({...audit(),checks:tests.map(t=>t[0])}))
 """
 return json.loads(subprocess.check_output(['node','--input-type=module','-e',js.replace('MOBILE',str(phone).lower())],cwd=root,text=True))
def verify(phone):
 result=offline(phone)
 rows=result.pop('blocks')
 def shape(r):
  p=[np.asarray(ring).reshape(-1,2) for ring in r[7]]
  return Polygon(p[0],p[1:])
 obstacles=[b for b in records() if b[0] not in sites and 290<=b[7][0][0]<=910 and 540<=b[7][0][1]<=1200]
 result['rings']=len(rows)
 result['overlaps']=[]
 for i,b in enumerate(rows):
  p=shape(b)
  assert p.is_valid and p.exterior.is_ccw and p.area>.01 and b[3]>b[2],(b[0],b[2],shapely.is_valid_reason(p))
  for nb in obstacles+[q for q in rows[i+1:] if q[9] and b[9]]:
   if min(b[3],nb[3])-max(b[2],nb[2])<=.01:continue
   overlap=p.intersection(shape(nb)).area
   if overlap>.03:result['overlaps'].append([b[0],b[2],nb[0],nb[2],round(float(overlap),3)])
 print('phone' if phone else 'desktop',result['triangles'],len(result['draws']),result['overlaps'])
 assert not result['overlaps'],result['overlaps']
 assert len([b for b in rows if b[0]==3795025])==1,'Fort Greene Place bridge duplicate'
 return result

def sources():
 # Source edit time and survey age have different meanings. Keep both explicit.
 city=load(cache/'buildings.json')['features']
 cert=load(cache/'certificates.json')
 permits=load(cache/'permits.json')
 report={}
 for code,title in sites.items():
  fp=[b['properties'] for b in city if int(b['properties']['bin'])==code]
  assert len(fp)==1 and fp[0]['last_status_type']=='Constructed',title
  p=fp[0]
  dates=[datetime.datetime.strptime(r['c_of_o_issuance_date'].split()[0],'%m/%d/%y').date().isoformat()
   for r in cert if int(r['bin'])==code]
  issued=[r for r in permits if int(r['bin'])==code]
  report[code]=dict(name=title,edit=p['last_edited_date'][:10],sourceRoofFeet=float(p['height_roof']),
   status=p['last_status_type'],latestCO=max(dates,default=None),
   latestPermit=max((i['issued_date'][:10] for i in issued),default=None),
   recentPermitTypes=sorted({i['work_type'] for i in issued if i['issued_date'][:4]=='2026'}))
 return report

def viewpoints():
 bounds=box(370,620,600,879)
 paths=[(layer,g) for layer in ('walks','plazas') for g,_ in features(layer) if g.intersects(bounds)]
 result={}
 for title,x,z in [('Atlantic Terminal',419.1,654.48),('Barclays Center',564,835.45),('Barclays Center portrait',558.97,802.1)]:
  pt=Point(x,z)
  inside=[(pt.distance(g.boundary),layer) for layer,g in paths if g.covers(pt)]
  assert inside and max(inside)[0]>.68,(title,inside)
  distance,layer=max(inside)
  result[title]={'x':x,'z':z,'layer':layer,'edgeClearanceM':round(distance,3)}
 return result

def live(phone):
 js=r"""
 import {setup} from './tests/browser.mjs'
 import assert from 'node:assert/strict'
 const mobile=MOBILE
 const b=await setup({baseUrl:process.env.APP||'http://127.0.0.1:5178',phone:mobile,wk:mobile})
 const output={engine:mobile?'Simulated touch in Playwright WebKit':'Chrome desktop',views:[]}
 const {p}=b
 async function render(name){
  await b.tick(540)
  await p.waitForFunction(()=>!window.bk.land.active,null,{timeout:16000})
  await b.tick(420)
  const state=await p.evaluate(()=>{
   const {nav,land,scene,renderer}=window.bk
   const root=scene.getObjectByName('Atlantic Avenue')
   if(!root)throw Error('Missing Atlantic Avenue')
   let drawn=0,meshes=0
   root.traverseVisible(obj=>{
    if(!obj.isMesh)return
    const g=obj.geometry
    drawn+=(g.index?.count??g.attributes.position.count)*(obj.count||1)/3
    meshes++
   })
   const gl=renderer.getContext()
   return {width:innerWidth,height:innerHeight,mode:nav.mode,label:nav.label,
    view:window.bk.view(),solid:nav.streets.solid(nav.pos.x,nav.pos.z,nav.pos.y,.161),
    meshes,activeTriangles:drawn,glError:gl.getError(),lost:gl.isContextLost()}
  })
  assert.ok(!state.glError&&!state.lost&&!state.solid&&state.meshes>6,JSON.stringify(state))
  output.views.push({name,...state})
  await b.shot('terminal-'+name)
  return state
 }
 async function visit(label,name){
  await b.id('places','.location')
  await p.locator('#query').fill(label)
  const first=p.locator('#results .place').first()
  assert.equal(await first.getAttribute('aria-label',{timeout:4800}),label)
  if(mobile)await first.tap();else await first.click()
  const v=await render(name)
  assert.equal(v.label,label)
  assert.equal(v.mode,'walk')
  const [x,z,yaw]=label==='Atlantic Terminal'?[419.1,654.48,122]:v.height>v.width?[558.97,802.1,172]:[564,835.45,153]
  assert.ok(Math.abs(v.view[3]-yaw)<.06)
  assert.ok(Math.hypot(v.view[0]-x,v.view[2]-z)<.06)
 }
 try{
  await b.go()
  await p.waitForFunction(()=>window.bk.life.generation&&window.bk.land.active===0)
  await visit('Atlantic Terminal',mobile?'portrait-station':'station')
  await visit('Barclays Center',mobile?'portrait-arena':'arena')
  if(mobile){
   await b.id('up')
   await b.tick(200)
   assert.equal(await p.evaluate(()=>window.bk.nav.mode),'fly')
   await p.setViewportSize({width:844,height:390})
   await b.tick(570)
   await visit('Barclays Center','landscape-arena')
   await visit('Atlantic Terminal','landscape-station')
   await b.id('home')
   assert.equal(await p.evaluate(()=>window.bk.nav.label),'City Point')
  }else{
   await p.addStyleTag({content:'#ui{display:none!important}'})
   const samples=[
    ['eye',564,868,1.72,121,35],['flight',450,787,115,124,-22],
    ['wide',558.97,802.1,1.72,146,8],['center',587,838,1.72,53,13],
    ['bridge',594,791,1.72,354,9],['plaza',558,796,1.72,325,12],
    ['hub',412,672,1.72,88,17],['subway',564,861,1.72,318,4]
   ]
   for(const [name,...pos] of samples){
    await p.evaluate(args=>window.bk.place(...args),pos)
    const v=await render(name)
    assert.ok(Math.hypot(v.view[0]-pos[0],v.view[2]-pos[1])<.06)
   }
  }
  output.errors=b.errors;output.failed=b.failed;output.warnings=b.warnings
  assert.deepEqual(b.errors,[]);assert.deepEqual(b.failed,[])
  console.log('AUDIT '+JSON.stringify(output))
 }finally{await b.end()}
 """
 r=subprocess.run(['node','--input-type=module','-e',js.replace('MOBILE',str(phone).lower())],cwd=root,text=True,capture_output=True)
 if r.returncode:
  raise RuntimeError(r.stdout[-1500:]+'\n'+r.stderr[-2600:])
 out=json.loads(r.stdout.split('AUDIT ')[-1])
 print(out['engine'],len(out['views']),'views,',len(out['errors']),'errors')
 return out
def main():
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--maps',action='store_true',help='Annotate the GIS cache for inspection')
 parser.add_argument('--verify',action='store_true',help='Check packaged geometry and any available survey caches')
 parser.add_argument('--live',action='store_true',help='Render Places in desktop Chrome and touch WebKit')
 parser.add_argument('--phone-only',action='store_true',help='Render only the WebKit part of the live audit')
 args=parser.parse_args()
 evidence=root/'evidence'
 evidence.mkdir(exist_ok=True)
 if args.maps:maps()
 if args.verify:
  result={key:verify(m) for key,m in [('desktop',False),('touch',True)]}
  if (cache/'surface.npy').exists():result['survey']=measure()
  if all((cache/name).exists() for name in ['buildings.json','certificates.json','permits.json']):result['sources']=sources()
  if all((cache/name).exists() for name in ['walks.json','plazas.json']):result['destinations']=viewpoints()
  print(result.get('survey','No survey cache'),result.get('destinations','No pedestrian cache'))
  (evidence/'terminal-verification.json').write_text(json.dumps(result,indent=2)+'\n')
 if args.live or args.phone_only:
  for phone in ([True] if args.phone_only else [False,True]):
   result=live(phone)
   (evidence/('terminal-'+('webkit' if phone else 'chrome')+'.json')).write_text(json.dumps(result,indent=2)+'\n')
 if not any(vars(args).values()):parser.print_help()
if __name__=='__main__':main()
