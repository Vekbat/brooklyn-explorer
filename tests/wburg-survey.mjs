// Exercise the exact browser merge, obstacle filtering and facade budgets offline.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {rolldown} from 'rolldown'

const phone=process.argv.includes('phone')
const root=process.argv.includes('--dist')?'dist':'public'
const read=key=>JSON.parse(inflateSync(readFileSync(root+'/world/'+key+'.bin')))
const source=await rolldown({input:'survey-check',plugins:[{
 name:'survey-check',resolveId(id){if(id==='survey-check')return id},
 load(id){if(id==='survey-check')return `
  export {Streets,HeightField,contains,inkBoundary} from './src/data.ts'
  export {extendCity,reserveNorth} from './src/williamsburgData.ts'
  export {connectNorth,insideYard} from './src/north.ts'
  export {greenway} from './src/wallaboutGreenway.ts'
  export {wallaboutSolids} from './src/wallabout.ts'
  export {adjustDomino,dominoBins} from './src/dominoSite.ts'
  export {dominoSolids,dominoTrees} from './src/dominoPark.ts'
  export {adjustBedford,bedfordBins,bedfordSolids} from './src/bedford.ts'
  export {williamsburgBridgeSolids,broadway,ascent,stairs,stairRun} from './src/williamsburgBridgeLayout.ts'
  export {Sidewalks} from './src/walkers.ts'
  export {Finishes} from './src/kit.ts'
  export {Architecture} from './src/architecture.ts'
  export {default as lanes} from './data/lanes.json'`}
}]})
const {output}=await source.generate({format:'es'})
await source.close()
globalThis.matchMedia=()=>({matches:phone})
globalThis.fetch=async path=>{
 assert.match(path,/^\/world\/[\w-]+\.bin$/)
 return new Response(readFileSync(root+path))
}
const api=await import('data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
const survey=read('williamsburg'),east=read('east'),rows=read('buildings'),far=read('skyline')
const furnish=read('street'),atlas=read('atlas'),trees=read('trees'),addresses=read('addresses')
const count=rows.length,old=rows.slice(),before=new Set(old.map(b=>b[0]))
const additions=new Set(survey.buildings.map(b=>b[0]))
const upgrades=far.filter(b=>additions.has(b[3])).length
const tileRows=(tiles,key)=>Object.values(tiles).flatMap(t=>t[key]??[])
const items=key=>tileRows(furnish,key)
const extra=key=>tileRows(survey.street,key)
const oldIds=new Set(items('r').map(r=>r[9]))
const oldRoads=new Set(atlas.roads.map(r=>String(r[1])))
const oldParks=new Set(atlas.parks.map(p=>String(p)))
assert(upgrades>100&&additions.size>4000)
assert(!survey.buildings.some(b=>before.has(b[0])))
assert(!extra('r').some(r=>oldIds.has(r[9])))
assert(!survey.roads.some(r=>oldRoads.has(String(r[1]))))
assert(!survey.parks.some(p=>oldParks.has(String(p))))
assert.equal(extra('s').length,0,'Custom station entrances only')
for(const b of survey.buildings){
 assert(b[3]>b[2]&&b[4]>=1&&b[7].length&&typeof b[8]==='string')
 for(const [n,ring] of b[7].entries()){
  let area=0
  for(let i=0;i<ring.length;i+=2)area+=ring[i]*ring[(i+3)%ring.length]-ring[i+1]*ring[(i+2)%ring.length]
  assert(ring.length>=6&&ring.length%2===0&&ring.every(Number.isFinite))
  assert(n===0?area>.04:area<-.04,'Winding for '+b[0])
 }
}
for(const id of [3062080,3430625,3063105,3430716,3063655,3429924,3429921,3429922]){
 assert.equal(survey.buildings.filter(b=>b[0]===id&&b[9]).length,1,'Recent shell '+id)
}
api.connectNorth(atlas)
await api.extendCity(rows,far,furnish,trees,atlas,addresses)
assert.equal(rows.length,count+survey.buildings.length+east.buildings.length)
assert(old.every((b,i)=>b===rows[i]),'The old positional indices must survive')
assert(!far.some(b=>additions.has(b[3])))
const fronts=items('a')
for(const [idx,x,z,u,v] of fronts){
 const b=rows[idx],r=b[7][0]
 assert(b[9]&&r.some((a,j)=>j%2===0&&a===u&&r[j+1]===v&&r[(j+2)%r.length]===x&&r[(j+3)%r.length]===z),
        'Frontage mismatch at '+idx)
}
for(const key of ['f','p','v','u']){
 const i=key==='f'||key==='u'?1:0
 const original=new Set(tileRows(read('street'),key).map(a=>a.slice(i,i+2).join()))
 for(const row of extra(key)){
  const xy=row.slice(i,i+2).join()
  assert(!original.has(xy),'Duplicated '+key+' at '+xy)
  original.add(xy)
 }
}
// Preserve five coincident points that predate the extension. No new ones.
const baseTreeLocations=new Set(read('trees').map(t=>t.slice(0,2).join()))
assert.equal(new Set(trees.map(t=>t.slice(0,2).join())).size,baseTreeLocations.size+survey.trees.length+east.trees.length)
for(const [name,x,z] of addresses){
 assert(!api.insideYard(x,z)&&!name.includes('NAVY YARD')&&name!=='652 KENT AVE',name)
}
for(const r of extra('r')){
 const name=r[10],x=(r[0]+r[2])/2,z=(r[1]+r[3])/2
 if(name==='FLUSHING AVE'&&x>934||name==='WILLIAMSBURG ST W'&&z>=-1051||name==='KENT AVE'&&z> -1473&&z< -1050){
  assert(!api.lanes[r[9]],'Duplicate greenway paint '+r[9])
 }
}
assert(Object.entries(survey.lanes).every(([k,v])=>String(api.lanes[k])===String(v)))
const height=await api.HeightField.open()
api.adjustDomino(rows,height)
api.adjustBedford(rows,height)
const custom=[...api.wallaboutSolids(height),...api.dominoSolids(height),
 ...api.bedfordSolids(height),...api.williamsburgBridgeSolids(height)]
const streets=new api.Streets([...rows.filter(b=>b[0]!==3400004),...custom],height)
api.reserveNorth(streets,furnish,trees,addresses)
const paths=new api.Sidewalks(streets,(await api.inkBoundary()).image.data,Object.values(furnish),trees,[])
const access=addresses.filter(a=>additions.has(a[4]))
assert(access.length>1550&&access.every(([,x,z])=>atlas.core.some(r=>api.contains(r,x,z))&&streets.free(x,z)))
const active=items('p').filter(([x,z])=>paths.free(x,z))
const stats={}
for(const name of ['Wallabout','South Williamsburg','Williamsburg']){
 const inside=([x,z])=>atlas.zones[name].some(r=>api.contains(r,x,z))
 const faces=fronts.filter(([,x,z,u,v])=>inside([(x+u)/2,(z+v)/2]))
 const crowd=active.filter(inside)
 const lamps=items('f').filter(([type,x,z])=>type==='lamp'&&inside([x,z]))
 assert(faces.length>=45&&crowd.length>=45&&lamps.length>=20,name)
 stats[name]={frontages:faces.length,people:crowd.length,lamps:lamps.length,
  trees:trees.filter(inside).length,addresses:addresses.filter(r=>inside(r.slice(1))).length}
}
// The renderer lets a camera pass through small props. Check both guided
// walks against the merged placements separately from building collisions.
const {routes}=JSON.parse(readFileSync('data/northWalks.json'))
const still=[...items('p'),...items('f').map(r=>r.slice(1)),...trees].filter(([x,z])=>x>600&&z<0)
for(const path of routes)for(let i=1;i<path.length;i++){
 const [a,b]=path[i-1],[c,d]=path[i],dx=c-a,dz=d-b
 const left=Math.min(a,c)-.5,right=Math.max(a,c)+.5,top=Math.min(b,d)-.5,bottom=Math.max(b,d)+.5
 for(const [x,z] of still){
  if(x<left||x>right||z<top||z>bottom)continue
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  assert(Math.hypot(x-a-t*dx,z-b-t*dz)>.5,'Guided walk obstruction '+[x,z])
 }
}
const props=[...items('v'),...items('p'),...items('f').map(r=>r.slice(1)),...trees]
for(const [x,z] of props){
 if(x<920||x>2450||z> -600||z< -3200)continue
 const u=(x-api.broadway.x)*api.broadway.dx+(z-api.broadway.z)*api.broadway.dz
 const v=(z-api.broadway.z)*api.broadway.dx-(x-api.broadway.x)*api.broadway.dz
 for(const [s,d] of api.stairs){
  const t=(u-s)*api.ascent(s)
  assert(t< -1.5||t>api.stairRun+1.5||Math.abs(v-d)>2.63,'Marcy stair conflict '+[x,z])
 }
 for(let i=1;i<api.greenway.length;i++){
  const [a,b]=api.greenway[i-1],[c,d]=api.greenway[i],dx=c-a,dz=d-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  assert(Math.hypot(x-a-t*dx,z-b-t*dz)>1.58,'Greenway obstruction '+[x,z])
 }
}
const planted=api.dominoTrees()
for(const [x,z] of trees)if(x>1090&&x<1500&&z< -2350&&z> -2850)
 assert(!planted.some(([a,b])=>(x-a)**2+(z-b)**2<1),'Duplicate park planting')
const excluded=new Set([...api.dominoBins,...api.bedfordBins,3335143,3400004])
const detail=new api.Architecture(new api.Finishes({}),height,rows,fronts,excluded,atlas.zones)
let peak=0
for(const [x,z] of [[1280,-747],[1421,-1535],[1720,-2190],[1437,-2800],[2134,-2982]]){
 detail.update(x,z,height.at(x,z)+1.72)
 assert(detail.triangles>0&&detail.triangles<=(phone?49500:99000),'Facade budget at '+[x,z])
 peak=Math.max(peak,detail.triangles)
}
console.log({phone,upgrades,buildings:additions.size,approaches:access.length,peak,stats})
