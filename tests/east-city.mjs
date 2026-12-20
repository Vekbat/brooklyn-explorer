// Validate the shipped city extension with its actual assembly and collision code.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {rolldown} from 'rolldown'

const base=process.argv.includes('--dist')?'dist':'public'
const pack=k=>JSON.parse(inflateSync(readFileSync(base+'/world/'+k+'.bin')))
const bundle=await rolldown({input:'east-check',plugins:[{
 name:'east-check',resolveId(id){if(id==='east-check')return id},
 load(id){if(id==='east-check')return `
  export {extendCity,reserveNorth} from './src/williamsburgData.ts'
  export {connectNorth,insideYard,restrictedGround} from './src/north.ts'
  export {Streets,HeightField,contains} from './src/data.ts'
  export {wallaboutSolids} from './src/wallabout.ts'
 `}
}]})
const {output}=await bundle.generate({format:'es'})
await bundle.close()
globalThis.matchMedia=()=>({matches:process.argv.includes('phone')})
globalThis.fetch=async path=>{
 assert.match(path,/^\/world\/[\w-]+\.bin$/)
 return new Response(readFileSync(base+path))
}
const {extendCity,reserveNorth,connectNorth,insideYard,restrictedGround,Streets,HeightField,contains,wallaboutSolids}=
 await import('data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))

const east=pack('east'),north=pack('williamsburg'),rows=pack('buildings'),far=pack('skyline')
const street=pack('street'),trees=pack('trees'),atlas=pack('atlas'),addresses=pack('addresses')
const items=(tiles,key)=>Object.values(tiles).flatMap(t=>t[key]??[])
const prior=new Set([...rows,...north.buildings].map(b=>b[0]))
const full=pack('fullwburg')
const newIDs=new Set(east.buildings.map(b=>b[0]))
const fullIDs=new Set(full.buildings.map(b=>b[0]))
assert(fullIDs.size>7300)
assert(!full.buildings.some(b=>prior.has(b[0])||newIDs.has(b[0])))
assert(newIDs.size>2800)
assert(!east.buildings.some(b=>prior.has(b[0])))
for(const [id,,lo,hi,n,,,rings] of [...east.buildings,...full.buildings]){
 assert(hi>lo&&n>0&&rings.length,'Vertical profile '+id)
 for(const [i,r] of rings.entries()){
  let a=0
  for(let j=0;j<r.length;j+=2)a+=r[j]*r[(j+3)%r.length]-r[j+1]*r[(j+2)%r.length]
  assert(r.length>=6&&r.length%2===0&&r.every(Number.isFinite)&&(i?a<-.04:a>.04),'Winding '+id)
 }
}
const oldRoads=new Set([...items(street,'r'),...items(north.street,'r')].map(r=>r[9]))
assert(!items(east.street,'r').some(r=>oldRoads.has(r[9])))
const originalRoads=new Set([...oldRoads,...items(east.street,'r').map(r=>r[9])])
assert(!items(full.street,'r').some(r=>originalRoads.has(r[9])))
const oldAtlas=new Set([...atlas.roads,...north.roads].map(r=>String(r[1])))
assert(!east.roads.some(r=>oldAtlas.has(String(r[1]))))
for(const r of east.roads)oldAtlas.add(String(r[1]))
assert(!full.roads.some(r=>oldAtlas.has(String(r[1]))))
const oldNames=new Set([...addresses,...north.addresses].map(r=>r[0]))
assert(!east.addresses.some(([name,x,z])=>oldNames.has(name)||insideYard(x,z)))
const priorNames=new Set([...oldNames,...east.addresses.map(r=>r[0])])
assert(!full.addresses.some(([name,x,z])=>priorNames.has(name)||insideYard(x,z)))
for(const k of ['p','v','f','u']){
 const i=k==='p'||k==='v'?0:1
 const pos=row=>String(row.slice(i,i+2))
 const old=new Set([...items(street,k),...items(north.street,k)].map(pos))
 for(const row of [...items(east.street,k),...items(full.street,k)]){
  const key=pos(row)
  assert(!old.has(key),'Duplicate '+k+' at '+key)
  old.add(key)
 }
}
connectNorth(atlas)
await extendCity(rows,far,street,trees,atlas,addresses)
assert(!far.some(b=>newIDs.has(b[3])||fullIDs.has(b[3])))
const heights=await HeightField.open()
const streets=new Streets([...rows,...wallaboutSolids(heights)],heights)
reserveNorth(streets,street,trees,addresses)
const fits=(x,z)=>atlas.core.some(r=>contains(r,x,z))&&streets.free(x,z)
const access=addresses.filter(r=>!oldNames.has(r[0]))
assert(access.filter(([name])=>priorNames.has(name)).length>1650)
assert(access.filter(([name])=>!priorNames.has(name)).length>7400)
for(const [name,x,z] of access)assert(fits(x,z),'Unreachable address '+[name,x,z])
const stairs=items(street,'s')
const count=(name,line)=>stairs.filter(s=>s[3]===name&&s[4]===line).length
assert.equal(count('Clinton-Washington Avs','C'),6)
assert.equal(count('Clinton-Washington Avs','G'),4)
assert.equal(count('Classon Av','G'),2)
for(const [x,z,yaw] of [...items(east.street,'s'),...items(full.street,'s')]){
 assert(fits(x,z)&&fits(x-4.9*Math.cos(yaw),z+4.9*Math.sin(yaw)),'Station arrival '+[x,z])
}
const props=[...trees,...items(street,'f').map(r=>r.slice(1)),...items(street,'p')]
for(const [x,z] of [...props,...items(street,'v'),...items(street,'u').map(r=>r.slice(1))])
 assert(!restrictedGround(x,z),'Floating prop in expressway trench '+[x,z])
for(const [x,z] of [...items(street,'p'),...items(street,'v')])assert(!insideYard(x,z),'Generic Yard traffic')
for(const [x,z] of props)assert(Math.hypot(x-1121,z+763)>7,'Clinton gate obstruction')
const reserved=new Set([...east.reserved,...full.reserved].map(p=>String(p)))
assert(!props.some(([x,z])=>reserved.has(String([x,z]))))
// Check the actual paths, not just the precomputed reservation list. This
// catches stale placement data whenever a guided route changes.
const routes=JSON.parse(readFileSync('data/eastRoutes.json'))
for(const route of Object.values(routes))for(let i=1;i<route.length;i++){
 const [x,z]=route[i-1],[u,v]=route[i],dx=u-x,dz=v-z
 const left=Math.min(x,u)-.5,right=Math.max(x,u)+.5,top=Math.min(z,v)-.5,bottom=Math.max(z,v)+.5
 for(const [a,b] of props){
  if(a<left||a>right||b<top||b>bottom)continue
  const t=Math.max(0,Math.min(1,((a-x)*dx+(b-z)*dz)/(dx*dx+dz*dz||1)))
  assert(Math.hypot(a-x-t*dx,b-z-t*dz)>.5,'Obstructed approach '+[a,b])
 }
}
const hill=([x,z])=>atlas.zones['Clinton Hill'].some(g=>contains(g,x,z))
const stats={buildings:newIDs.size,fullBuildings:fullIDs.size,addresses:access.length,trees:trees.filter(hill).length,
 people:items(street,'p').filter(hill).length,stairs:stairs.filter(hill).length,
 roads:east.roads.length,bikeLanes:Object.keys(east.lanes).length,reserved:reserved.size}
assert(stats.trees>1100&&stats.people>400&&stats.roads>200&&stats.bikeLanes>40)
console.log('East city',stats)
