"""Verify the 275 Atlantic exterior against NYC's parcel, roads and existing model.
Default runs on the bundled local world, not the network. --refresh writes only
cache/atlantic-parcel.json. --live inspects the running renderer (APP optional).
"""
from geo import *
import argparse, subprocess, zlib

site=3000605
source='https://data.cityofnewyork.us/resource/i38t-6if2.geojson?bbl=3001750001'
frozen=[[-73.990308103413,40.689147248892],[-73.990007348517,40.689597526461],
        [-73.988883283148,40.689224600457],[-73.989187677376,40.688773615755]]
views=[[-668,212,1.72,85,28],[-556.12,259.57,1.72,2,34],[-665,368,103,33,-8],
       [-606,183,1.72,41,4],[-470.2,193.7,1.72,265,32],[-775,340,226,59,-25]]
def layer(key):return json.loads(zlib.decompress((out/(key+'.bin')).read_bytes()))
def invoke(script):
 return json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=root,text=True))
stats=r"""
 const detail=[]
 group.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,c=o.count||1
  const n=(g.index?.count??g.attributes.position.count)/3
  if(o.instanceMatrix&&o.instanceMatrix.array.some(x=>!Number.isFinite(x)))throw Error(o.name+' invalid placement')
  if(o.instanceColor&&o.instanceColor.array.some(x=>!Number.isFinite(x)))throw Error(o.name+' invalid color')
  if(o.instanceMatrix)for(let i=0;i<c;i++){
    const a=o.instanceMatrix.array.subarray(i*16,i*16+16)
    const det=a[0]*(a[5]*a[10]-a[6]*a[9])-a[4]*(a[1]*a[10]-a[2]*a[9])+a[8]*(a[1]*a[6]-a[2]*a[5])
    if(!(det>0))throw Error(o.name+' bad scale')
  }
  for(const a of Object.values(g.attributes))if(a.array.some(x=>!Number.isFinite(x)))throw Error(o.name+' bad geometry')
  if(!Number.isInteger(n)||n<1)throw Error(o.name+' triangles')
  if(o.name==='Decks'||o.name==='Soffits'){
   const up=o.name==='Decks'?1:-1
   const normal=g.attributes.normal.array
   for(let i=1;i<normal.length;i+=3)if(normal[i]!==0&&normal[i]*up<.997)throw Error(o.name+' bad normal')
  }
  detail.push([o.name,n*c,c])
 })
 return {detail,triangles:detail.reduce((a,x)=>a+x[1],0),blocks:cells.filter(b=>b[0]===3000605)}
"""
def offline(touch):
 js=r"""
 import {registerHooks} from 'node:module'
 import {readFileSync} from 'node:fs'
 import {inflateSync} from 'node:zlib'
 import {transformSync} from 'rolldown/experimental'
 registerHooks({
   resolve(s,c,next){if(s.startsWith('./')&&!s.endsWith('.ts')&&c.parentURL?.endsWith('.ts'))s+='.ts';return next(s,c)},
   load(url,c,next){if(!url.endsWith('.ts'))return next(url,c)
    return {format:'module',shortCircuit:true,source:transformSync(url,readFileSync(new URL(url),'utf8')).code}
   }
 })
 globalThis.matchMedia=()=>({matches:TOUCH})
 const {atlantic,adjustAtlantic,validAtlanticTree}=await import('./src/atlantic.ts')
 const {Finishes}=await import('./src/kit.ts'),{HeightField}=await import('./src/data.ts')
 const get=n=>inflateSync(readFileSync('public/world/'+n+'.bin'))
 const bytes=get('terrain')
 const field=new HeightField(new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2))
 const cells=JSON.parse(get('buildings'))
 const before=JSON.stringify(cells),count=cells.length
 adjustAtlantic(cells)
 if(before!==JSON.stringify(cells.slice(0,count)))throw Error('Existing records changed')
 const once=JSON.stringify(cells);adjustAtlantic(cells)
 if(once!==JSON.stringify(cells))throw Error('Repeated call changed geometry')
 const group=atlantic(new Finishes({}),field,cells)
 const removed=JSON.parse(get('trees')).filter(t=>!validAtlanticTree(t)).map(t=>t.slice(0,2))
 function audit(){
 """+stats+r"""
 }
 process.stdout.write(JSON.stringify({...audit(),removed}))
 """
 return invoke(js.replace('TOUCH',str(touch).lower()))
def live(phone):
 js=r"""
 import {setup} from './tests/browser.mjs'
 const b=await setup({wk:MOBILE,phone:MOBILE,baseUrl:process.env.APP||'http://127.0.0.1:5178'})
 try{
  await b.go()
  const result=await b.p.evaluate(()=>{
   const group=window.bk.scene.getObjectByName('Atlantic construction')
   const cells=window.bk.streets.blocks
   if(!group)throw Error('Construction shell missing')
 """+stats+r"""
  })
  for(const v of [[-668,212,1.72,85,28],[-665,368,103,33,-8]]){
   await b.p.evaluate(view=>window.bk.place(...view),v)
   await b.tick(1150)
   await b.p.waitForFunction(()=>window.bk.land.active===0)
   if(MOBILE){
    await b.shot('atlantic-wk-'+(v[2]>2?'sky':'portrait'))
    if(v[2]<2){
      await b.p.setViewportSize({width:844,height:390})
      await b.tick(720)
      await b.shot('atlantic-wk-wide')
    }
   }
  }
  if(b.errors.length||b.failed.length)throw Error([...b.errors,...b.failed].join(' '))
  process.stdout.write(JSON.stringify(result))
 }finally{await b.end()}
 """
 return invoke(js.replace('MOBILE',str(phone).lower()))
def geom(b):
 rings=[np.array(r).reshape(-1,2) for r in b[7]]
 return Polygon(rings[0],rings[1:])
def verify(live_check=False,refresh=False):
 assert abs(339*ft-103.33)<.003
 parcel=Polygon([xz(*a) for a in frozen])
 if refresh:
  import requests
  res=requests.get(source,timeout=60)
  res.raise_for_status()
  obj=res.json()
  assert len(obj['features'])==1
  write(cache/'atlantic-parcel.json',obj)
 path=cache/'atlantic-parcel.json'
 if path.exists():
  feature=load(path)['features'][0]
  assert feature['properties']['bbl']=='3001750001'
  assert project(feature['geometry']).hausdorff_distance(parcel)<.003
 report={'parcelSource':source,'parcelAreaSqM':round(parcel.area,2),'observations':{}}
 desktop,mobile=offline(False),offline(True)
 assert desktop['blocks']==mobile['blocks']
 blocks=desktop['blocks']
 assert len(blocks)==8 and len([v for v in blocks if v[9]])==1
 assert abs(blocks[-1][3]-blocks[0][2]-339*ft)<.003
 assert len(desktop['removed'])==2 and desktop['removed']==mobile['removed']
 for p in desktop['removed']:assert Point(p).distance(parcel)<1.2
 others=[geom(r) for r in layer('buildings') if -850<r[7][0][0]<-250 and -50<r[7][0][1]<500]
 nearby=STRtree(others)
 plates=[]
 prev=None
 for b in blocks:
  g=geom(b)
  assert g.is_valid and g.exterior.is_ccw and g.within(parcel)
  assert b[3]>b[2] and b[4]>0
  assert not len(nearby.query(g,predicate='intersects'))
  support=None
  if prev:
   assert abs(prev[3]-b[2])<.01
   support=round(g.intersection(geom(prev)).area/g.area,4)
   assert support>.85
  plates.append(dict(bottom=b[2],top=b[3],areaSqM=round(g.area,2),support=support))
  prev=b
 report['plates']=plates
 report['siteToNearestBuildingM']=round(parcel.distance(others[nearby.nearest(parcel)]),2)
 report['walkToSiteM']=[round(LineString(a).distance(parcel),2) for a in load(out/'paths.json')]
 assert min(report['walkToSiteM'])>1
 report['viewpoints']=views
 for x,z,h,*_ in views:
  if h<2:
   pt=Point(x,z)
   assert pt.distance(geom(blocks[0]))>.37
   assert pt.distance(others[nearby.nearest(pt)])>.37
 if (cache/'roads.json').exists():
  report['siteToRoadM']=round(min(g.distance(parcel) for g,r in features('roads') if g.distance(parcel)<20),3)
  assert report['siteToRoadM']>1.9
 if (cache/'walks.json').exists():
  assert any(g.covers(Point(-668,212)) for g,r in features('walks'))
  report['addressOnWalk']=True
 for name,result in [('desktop',desktop),('mobile',mobile)]:
  if live_check:
   check=live(name=='mobile')
   assert check['blocks']==result['blocks']
   assert check['triangles']==result['triangles']
   report['observations'][name]='matched live'
  assert result['triangles']<54000 and len(result['detail'])<=12
  result.pop('blocks')
  report[name]=result
  print(name,'triangles',result['triangles'],'meshes',len(result['detail']))
 print('Plate areas, supports',[(p['areaSqM'],p['support']) for p in plates])
 print('Nearest programmed walks (m)',report['walkToSiteM'])
 outp=root/'evidence'/('atlantic-live.json' if live_check else 'atlantic-audit.json')
 outp.parent.mkdir(exist_ok=True)
 outp.write_text(json.dumps(report,indent=2)+'\n')
if __name__=='__main__':
 ps=argparse.ArgumentParser(description=__doc__)
 ps.add_argument('--refresh',action='store_true')
 ps.add_argument('--live',action='store_true')
 args=ps.parse_args()
 verify(args.live,args.refresh)
