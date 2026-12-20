// Offline collision and clearance checks using the same paths as navigation.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {inflateSync} from 'node:zlib'
import {rolldown} from 'rolldown'
const bundle=await rolldown({input:'yard-check',plugins:[{
 name:'yard-check',resolveId(id){if(id==='yard-check')return id},
 load(id){if(id==='yard-check')return `
   export * from './src/yardAccess.ts'
   export {wallaboutSolids} from './src/wallabout.ts'
   export {Streets,HeightField,contains} from './src/data.ts'`}
}]})
const {output}=await bundle.generate({format:'es'})
await bundle.close()
globalThis.matchMedia=()=>({matches:false})
const {restrictedYard,yardLines,yardRoute,shuttleLoop,wallaboutSolids,Streets,HeightField,contains}=
 await import('data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
const world=name=>inflateSync(fs.readFileSync('public/world/'+name+'.bin'))
const pack=name=>JSON.parse(world(name))
const heights=name=>new Int16Array(Uint8Array.from(world(name)).buffer)
const data=name=>JSON.parse(fs.readFileSync('data/'+name+'.json'))
const height=new HeightField(heights('terrain'),[],heights('wburg-terrain'))
const east=pack('east').buildings
const buildings=[...pack('buildings'),...pack('williamsburg').buildings,...east]
const streets=new Streets([...buildings,...wallaboutSolids(height)],height)
const {boundary}=data('eastWalks')
const {mapped,west}=data('yardAccess')
let steps=0,minHeight=Infinity,maxStep=0
for(const path of [...yardLines,yardRoute,shuttleLoop]){
 let prev
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],dx=path[j][0]-x,dz=path[j][1]-z,n=Math.ceil(Math.hypot(dx,dz)/.16)
  for(let i=0;i<=n;i++){
   const a=x+i/n*dx,b=z+i/n*dz,y=height.at(a,b),p=[a,b].join()
   assert(contains(boundary,a,b),'outside core '+p)
   assert(!restrictedYard(a,b),'work zone '+p)
   assert(!mapped.some(r=>contains(r,a,b)),'map closure '+p)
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
for(const [x,z] of [[211,-967],[218,-1034],[998,-786],[1121,-781],[1322,-1438],[694,-793]]){
 assert(!restrictedYard(x,z),'public frontage '+[x,z])
}
for(const [x,z] of [[1281,-769],[1290,-1454],[1622,-1120],[1105,-781],[801,-804],[350,-1164],[1311,-1438]]){
 assert(restrictedYard(x,z),'open work zone '+[x,z])
}
// Approaches from Navy and Flushing must stay clear while the inside of
// each fence panel blocks walk and landing. The two visitor gates open
// below their headers only.
let westSteps=0
for(let i=0;i<west.length-1;i++){
 const [x,z]=west[i],[u,v]=west[i+1],dx=u-x,dz=v-z,l=Math.hypot(dx,dz)
 if(i===8||i===12){
  const a=(x+u)/2,b=(z+v)/2,y=height.at(a,b)
  assert(!restrictedYard(a,b)&&!streets.solid(a,b,y+1.72,.32))
  assert(streets.solid(a,b,y+3.02,.17))
  continue
 }
 for(let d=1;d<l-1;d+=.12){
  const a=x+(dx*d+dz*.5)/l,b=z+(dz*d-dx*.5)/l
  assert(restrictedYard(a,b),'leak at west gate '+[i,a,b])
  westSteps++
 }
}
console.log('Yard', {steps,westSteps,minHeight,maxStep})
