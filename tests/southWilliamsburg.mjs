/** Run from the repo root. Add phone for the short touch draw distances. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {rolldown} from 'rolldown'

const source=await rolldown({input:'south-check',plugins:[{
 name:'south-check',resolveId(id){if(id==='south-check')return id},
 load(id){if(id==='south-check')return `
  export * from './src/southWilliamsburg'
  export {Streets,HeightField,contains} from './src/data'
  export {Finishes} from './src/kit'
  export {PerspectiveCamera} from 'three'
  export {williamsburgBridgeSolids} from './src/williamsburgBridgeLayout'
  export {solids as northSolids,entrances as northEntrances} from './src/northWilliamsburg'
  export {bedfordSolids} from './src/bedford'
  export {wallaboutSolids} from './src/wallabout'`}
}]})
const {output}=await source.generate({format:'es'})
await source.close()
const phone=process.argv.includes('phone')
globalThis.matchMedia=()=>({matches:phone})
globalThis.fetch=async path=>new Response(readFileSync('public'+path))
const {northSolids,northEntrances,route,places,entrances,build,bins,solids,adjust,Streets,HeightField,contains,Finishes,PerspectiveCamera,
 williamsburgBridgeSolids,bedfordSolids,wallaboutSolids}=await import('data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
const read=name=>JSON.parse(readFileSync('data/'+name+'.json'))
const pack=name=>JSON.parse(inflateSync(readFileSync('public/world/'+name+'.bin')))
const packs=['williamsburg','east','fullwburg'].map(pack)
const rows=[...pack('buildings'),...packs.flatMap(d=>d.buildings)]
const height=await HeightField.open(),extra=solids(height)
adjust(rows,height)
const previous=[...northSolids(height),...williamsburgBridgeSolids(height),...bedfordSolids(height),...wallaboutSolids(height)]
const streets=new Streets([...rows,...previous,...extra],height)
const index=new Streets(extra,height),buildings=new Streets(rows,height)
const {boundary,zones}=read('fullWalks'),old=read('eastWalks').boundary
const inside=(x,z)=>zones['South Williamsburg'].some(r=>contains(r,x,z))
assert.equal(bins.size,9)
for(const id of bins)assert.equal(rows.filter(b=>b[0]===id&&b[9]).length,1,'missing Lee BIN '+id)
assert.equal(new Set([...extra,...previous].map(b=>b[0])).size,new Set(previous.map(b=>b[0])).size+extra.length)
assert(extra.length>260)
for(const [id,,lo,hi,,,,[ring]] of extra){
 assert(lo<hi&&ring.length===8&&ring.every(Number.isFinite),'invalid geometry '+id)
 // Check the leading edges of canopies and cross-passages too. The
 // projecting north screen at Hewes is close to a row of buildings.
 for(let j=0;j<8;j+=2){
  const x=ring[j],z=ring[j+1],dx=ring[(j+2)%8]-x,dz=ring[(j+3)%8]-z
  const count=Math.ceil(Math.hypot(dx,dz)/.32)
  for(let n=0;n<count;n++)assert(!buildings.solid(x+dx*n/count,z+dz*n/count,undefined,.23),'building overlap '+id)
 }
}
// Guardrails stop a walking camera at the edge. Stay clear through
// the middle of the deck and along the opposing side streets.
for(const [a,b] of read('southWilliamsburg').rails){
 const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
 assert(index.solid(x,z,height.at(x,z)+1.72),'guardrail missing')
}
const free=(x,z,why)=>{
 const y=height.at(x,z),obstacle=streets.blockAt(x,z,y+1.72,.42)??streets.blockAt(x,z,undefined,.42)
 assert(!obstacle&&y>.12&&contains(boundary,x,z),[why,x,z,y,obstacle?.[0]].join(' '))
 return y
}
for(const [a,b] of [[[1999.2,-1576.3],[2037.7,-1530.5]],[[2086.3,-1803.6],[2189.1,-1794.1]],
 [[2086.3,-1803.6],[2146.2,-1730.5]]]){
 let last
 for(let j=0;j<=550;j++){
  const y=free(a[0]+j*(b[0]-a[0])/550,a[1]+j*(b[1]-a[1])/550,'deck crossing')
  if(last!==undefined)assert(Math.abs(y-last)<.16)
  last=y
 }
}
assert.equal(entrances.length,9)
const generic=[pack('street'),...packs.map(p=>p.street)].flatMap(p=>Object.values(p).flatMap(t=>t.s))
for(const name of ['Hewes St','Lorimer St','Flushing Av']){
 assert.equal(entrances.filter(e=>e[3]===name).length,name==='Flushing Av'?1:4)
 assert(!generic.some(e=>e[3]===name&&e[4].includes('J')),'duplicate staircase')
}
for(const [x,z,a,name] of entrances){
 const block=index.blockAt(x,z)
 assert(block,'missing mouth at '+name)
 free(x-4.9*Math.cos(a),z+4.9*Math.sin(a),name)
 for(let i=0;i<=10;i++)assert.equal(index.blockAt(x+i*Math.cos(a),z-i*Math.sin(a))?.[0],block[0])
}
for(const [x,z,a,name] of northEntrances){
 if(name==='Broadway')free(x-4.9*Math.cos(a),z+4.9*Math.sin(a),name)
}
for(const [name,[x,z,h,yaw,pitch]] of Object.entries(places)){
 assert(inside(x,z)&&h===1.72,'view beyond new South area '+name)
 free(x,z,name)
 for(let d=.2;d<=6;d+=.2){
  const X=x+d*Math.sin(yaw*Math.PI/180),Z=z-d*Math.cos(yaw*Math.PI/180)
  assert(!streets.solid(X,Z,height.at(x,z)+h+d*Math.tan(pitch*Math.PI/180),.13),'sightline '+name)
 }
}
assert(Object.keys(places).length>=8)
assert(read('eastRoutes').south.some(p=>String(p)===String(route[0])))
assert(contains(old,...route[0])&&inside(...route.at(-1)))
let samples=0,worst=0,length=0,newLength=0
for(const path of [route,[...route].reverse()]){
 let prev
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],[X,Z]=path[j],distance=Math.hypot(X-x,Z-z),n=Math.ceil(distance/.2)
  for(let i=0;i<n;i++){
   const u=x+(X-x)*i/n,v=z+(Z-z)*i/n,h=free(u,v,'walk')
   if(prev!==undefined)worst=Math.max(worst,Math.abs(h-prev))
   prev=h;samples++
   if(path===route){length+=distance/n;if(inside(u,v))newLength+=distance/n}
  }
 }
}
assert(length>2300&&newLength>length*.975&&worst<.16,JSON.stringify({length,newLength,worst}))
for(const path of [read('northWilliamsburg').route,...read('northWalks').routes,...Object.values(read('eastRoutes'))]){
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[X,Z]=path[i],n=Math.ceil(Math.hypot(X-x,Z-z)/.24)
  for(let j=0;j<=n;j++)assert(!index.solid(x+(X-x)*j/n,z+(Z-z)*j/n),'blocked adjacent walk')
 }
}
// No DOM needed beyond text rasterisation to exercise Three's instancing.
globalThis.document={createElement:()=>({getContext:()=>({scale(){},fillText(){},fillRect(){}})})}
const scene=build(new Finishes({}),height,rows)
scene.updateMatrixWorld(true)
let instances=0,glass=0,maxDraws=0
scene.traverse(o=>{
 if(!o.geometry)return
 for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite),o.name)
 if(o.instanceMatrix){instances+=o.count;assert(o.instanceMatrix.array.every(Number.isFinite),o.name)}
 if(o.name==='Lee Avenue · shop windows box glass')glass+=o.count
})
assert(glass>=45&&instances>4500,JSON.stringify({glass,instances}))
const camera=new PerspectiveCamera()
for(const [x,z] of Object.values(places)){
 camera.position.set(x,height.at(x,z)+1.72,z)
 camera.updateMatrixWorld(true)
 scene.traverse(o=>{if(o.isLOD)o.update(camera)})
 let calls=0
 scene.traverseVisible(o=>{if(o.isMesh)calls++})
 maxDraws=Math.max(calls,maxDraws)
}
assert(maxDraws<40,'South Williamsburg draw budget '+maxDraws)
console.log({phone,samples,metres:Math.round(length),newMetres:Math.round(newLength),step:worst,
 solids:extra.length,instances,maxDraws,views:Object.keys(places).length,stairs:entrances.length})
