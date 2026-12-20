// Check the shipped packs, not compiler caches or simplified fixtures.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {rolldown} from 'rolldown'
const source=await rolldown({input:'facades',plugins:[{
 name:'facades',resolveId(id){if(id==='facades')return id},
 load(id){if(id==='facades')return `
  export * from './src/williamsburgFacades'
  export {Streets,HeightField} from './src/data'
  export {Finishes} from './src/kit'
  export {PerspectiveCamera} from 'three'`}
}]})
const {output}=await source.generate({format:'es'})
await source.close()
const phone=process.argv.includes('phone')
globalThis.matchMedia=()=>({matches:phone})
globalThis.fetch=async url=>new Response(readFileSync('public'+url))
const {build,solids,bins,adjust,Streets,HeightField,Finishes,PerspectiveCamera}=await import(
 'data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
const pack=name=>JSON.parse(inflateSync(readFileSync('public/world/'+name+'.bin')))
const packs=['williamsburg','east','fullwburg'].map(pack)
const rows=[...pack('buildings'),...packs.flatMap(p=>p.buildings)]
const addresses=packs.flatMap(p=>p.addresses)
const height=await HeightField.open()
const targets=['355 MARCY AVE','228 N 12 ST','518 METROPOLITAN AVE','55 WYTHE AVE']
const entrances=targets.map(key=>addresses.find(a=>a[0]===key))
assert.deepEqual(entrances.map(a=>a[4]),[3061211,3061569,3062529,3399881])
assert.deepEqual([...bins].sort(),[3061211,3061568,3061569,3062529,3399881])
const original=rows.filter(b=>bins.has(b[0]))
assert.equal(original.length,11)
const before=JSON.stringify(original)
const house=b=>['142 LEONARD STREET','226 HUMBOLDT STREET','229 GRAHAM AVENUE','202 GRAHAM AVENUE'].includes(b[8])
const nearby=rows.filter(b=>!house(b))
const retail=nearby.map(b=>b[6])
adjust(rows,height)
assert.equal(JSON.stringify(original),before)
assert.deepEqual(nearby.map(b=>b[6]),retail)
const houses=rows.filter(house)
assert.equal(houses.length,20)
for(const b of houses)assert(b[1]===1&&!b[6]&&b[4]===4&&b[3]-b[2]>10&&!bins.has(b[0]),b[0])
const added=solids(height)
const world=new Streets([...rows,...added],height)
for(const [name,x,z] of entrances)assert(world.free(x,z),name)
for(const b of added)assert(!b[9]&&b[2]<b[3]&&b[7][0].every(Number.isFinite))
assert(world.solid(2501.65,-3166.05,40))
assert(world.solid(2496.5,-1361,25))
assert(!world.solid(2496.5,-1361,28))
globalThis.document={createElement:()=>({getContext:()=>({scale(){},fillText(){},fillRect(){}})})}
const root=build(new Finishes({}),height,rows),camera=new PerspectiveCamera()
root.updateMatrixWorld(true)
let count=0,worst=0,maxTriangles=0
root.traverse(o=>{
 if(!o.isMesh)return
 count++
 for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite),o.name)
 if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite)&&o.instanceColor.array.every(Number.isFinite),o.name)
})
for(const [name,x,z] of [['origin',0,0],...entrances]){
 camera.position.set(x,height.at(x,z)+1.72,z)
 camera.updateMatrixWorld(true)
 root.traverse(o=>{if(o.isLOD)o.update(camera)})
 let draws=0,triangles=0
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  draws++
  triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
 })
 if(name==='origin')assert.equal(draws,0)
 else assert(draws>=3,name)
 worst=Math.max(worst,draws);maxTriangles=Math.max(maxTriangles,triangles)
}
assert(worst<count&&worst<33&&maxTriangles<47000,JSON.stringify({count,worst,maxTriangles}))
console.log({phone,count,worst,maxTriangles,houses:houses.length,volumes:added.length})
