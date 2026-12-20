// Offline collision and clearance checks using the same paths as navigation.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {inflateSync} from 'node:zlib'
import {rolldown} from 'rolldown'
const bundle=await rolldown({input:'yard-check',plugins:[{
 name:'yard-check',resolveId(id){if(id==='yard-check')return id},
 load(id){if(id==='yard-check')return `
   export * from './src/yardAccess.ts'
   export {harborSolids} from './src/yardHarbor.ts'
   export {yardServiceSolids,serviceWalks} from './src/yardService.ts'
   export {shuttleStopSolids} from './src/shuttleStop.ts'
   export {wallaboutSolids} from './src/wallabout.ts'
   export {Streets,HeightField,contains} from './src/data.ts'`}
}]})
const {output}=await bundle.generate({format:'es'})
await bundle.close()
globalThis.matchMedia=()=>({matches:false})
const {serviceWalks,yardSigns,craneSite,harborSolids,yardServiceSolids,shuttleStopSolids,cargoSolids,yardCargo,yardLines,yardRoute,shuttleLoop,wallaboutSolids,Streets,HeightField,contains}=
 await import('data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
const world=name=>inflateSync(fs.readFileSync('public/world/'+name+'.bin'))
const pack=name=>JSON.parse(world(name))
const heights=name=>new Int16Array(Uint8Array.from(world(name)).buffer)
const data=name=>JSON.parse(fs.readFileSync('data/'+name+'.json'))
const height=new HeightField(heights('terrain'),[],heights('wburg-terrain'))
const east=pack('east').buildings
const buildings=[...pack('buildings'),...pack('williamsburg').buildings,...east]
const streets=new Streets([...buildings,...wallaboutSolids(height),...cargoSolids(height),...harborSolids(),...yardServiceSolids(height),...shuttleStopSolids(height)],height)
const {boundary}=data('eastWalks')
const {west}=data('yardAccess')
for(const [[x,z],[a,b]] of serviceWalks){
 const steps=Math.ceil(Math.hypot(x-a,z-b)/.16)
 for(let j=0;j<=steps;j++){
  const u=x+(a-x)*j/steps,v=z+(b-z)*j/steps
  const hit=streets.blockAt(u,v,height.at(u,v)+1.72,.33)
  assert(!hit,'Worker walks through '+hit?.[0]+' at '+[u,v])
 }
}
for(const [a,b] of yardSigns){
 for(const t of [.05,.5,.95]){
  const x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1])
  assert(streets.solid(x,z,height.at(x,z)+1.72,.12),'Walk through wayfinding board '+[x,z,height.at(x,z)])
 }
}
const {x,z,travel,angle}=craneSite
for(const u of [-3.2,0,3.2])for(const t of [-travel,0,travel])for(const v of [-4,0,4]){
 const a=x+Math.cos(angle)*u+Math.sin(angle)*(v+t),b=z-Math.sin(angle)*u+Math.cos(angle)*(v+t)
 assert(streets.solid(a,b,height.at(a,b)+1.72),'Walk through crane at '+[a,b])
}
for(let i=0;i<=25;i++)assert(height.at(1439-i*.83,-1343+i*.56)<3.65,'Steiner driveway mound')
let steps=0,minHeight=Infinity,maxStep=0
for(const path of [...yardLines,yardRoute,shuttleLoop]){
 let prev
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],dx=path[j][0]-x,dz=path[j][1]-z,n=Math.ceil(Math.hypot(dx,dz)/.16)
  for(let i=0;i<=n;i++){
   const a=x+i/n*dx,b=z+i/n*dz,y=height.at(a,b),p=[a,b].join()
   assert(contains(boundary,a,b),'outside core '+p)
   assert(y>.14,'wet '+p)
   const hit=streets.blockAt(a,b,y+1.72,path===shuttleLoop?2.25:.6)
   assert(!hit,'collision '+hit?.[0]+' at '+p)
   if(prev!==undefined)maxStep=Math.max(maxStep,Math.abs(y-prev))
   prev=y;minHeight=Math.min(minHeight,y);steps++
  }
 }
}
assert(maxStep<.16,'abrupt grade '+maxStep)
assert.deepEqual(shuttleLoop[0],shuttleLoop.at(-1))
for(const [x,z] of [[211,-967],[218,-1034],[998,-786],[1121,-781],[1322,-1438],[694,-793],
 [1281,-769],[1105,-781],[350,-1164],[1065,-959],[1210,-1620],[1250,-1540],[1190,-1720]]){
 assert(contains(boundary,x,z)&&streets.free(x,z),'outdoor access '+[x,z])
}
for(const [x,z] of [...yardCargo,[1004.27,-893.88],[1004.37,-895.7],[1622,-1120],[801,-804]]){
 assert(streets.solid(x,z,height.at(x,z)+1.72,.32),'walk into cargo or building '+[x,z])
}
// Approaches from Navy and Flushing must stay clear while the inside of
// each fence panel blocks walk and landing. The two visitor gates open
// below their headers only.
let westSteps=0
for(let i=0;i<west.length-1;i++){
 const [x,z]=west[i],[u,v]=west[i+1],dx=u-x,dz=v-z,l=Math.hypot(dx,dz)
 if(i===8||i===12){
  const a=(x+u)/2,b=(z+v)/2,y=height.at(a,b)
  assert(!streets.solid(a,b,y+1.72,.32))
  assert(streets.solid(a,b,y+3.02,.17))
  continue
 }
 for(let d=1;d<l-1;d+=.12){
  const a=x+dx*d/l,b=z+dz*d/l
  assert(streets.solid(a,b,height.at(a,b)+1.72,.32),'leak at west gate '+[i,a,b])
  westSteps++
 }
}
console.log('Yard', {steps,westSteps,minHeight,maxStep})
