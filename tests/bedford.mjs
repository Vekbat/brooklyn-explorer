/** Offline checks of the delivered station coordinates and flight volumes. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {inflateSync} from 'node:zlib'
import {rolldown} from 'rolldown'

const source=await rolldown({input:'bedford-check',plugins:[{
 name:'bedford-check',resolveId(id){if(id==='bedford-check')return id},
 load(id){if(id==='bedford-check')return `
  export * from './src/bedford'
  export {Streets,HeightField,contains} from './src/data'`}
}]})
const {output}=await source.generate({format:'es'})
await source.close()
globalThis.matchMedia=()=>({matches:false})
const {bedfordEntrances,bedfordBins,bedfordSolids,adjustBedford,HeightField,Streets,contains}=await import(
 'data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
const read=file=>inflateSync(fs.readFileSync('public/world/'+file+'.bin'))
const data=JSON.parse(read('williamsburg'))
const bytes=read('wburg-terrain')
const ground=new HeightField(new Int16Array(),[],new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2))
const rows=[...JSON.parse(read('buildings')),...data.buildings]
const route=JSON.parse(fs.readFileSync('data/williamsburg.json'))
for(const bin of bedfordBins)assert.equal(rows.filter(b=>b[0]===bin&&b[9]).length,1,'ground footprint '+bin)
adjustBedford(rows,ground)
const extra=bedfordSolids(ground)
assert.equal(new Set(extra.map(b=>b[0])).size,extra.length)
for(const b of extra)assert(b[2]<b[3]&&b[7][0].every(Number.isFinite),'bad solid '+b[0])
const streets=new Streets([...rows,...extra],ground)
const solid=(x,z)=>streets.solid(x,z,ground.at(x,z)+1.72,.32)
const generated=[...Object.values(data.street),...Object.values(JSON.parse(read('street')))]
assert.equal(generated.flatMap(t=>t.s).filter(e=>e[3]==='Bedford Av').length,0,'duplicate entrance')
assert.equal(bedfordEntrances.length,9)
assert.equal(extra.filter(b=>b[0]<=-72800&&b[0]>-72809&&b[3]-b[2]>4).length,1,'lift')
const approaches=[]
for(const [i,[x,z,a,name,line]] of bedfordEntrances.entries()){
 assert.equal(name,'Bedford Av')
 assert.equal(line,'L')
 assert(contains(route.core,x,z),'station outside core '+i)
 assert.equal(streets.blockAt(x,z)?.[0],-72800-i,'wrong stair collider '+i)
 const u=x-4.9*Math.cos(a),v=z+4.9*Math.sin(a)
 assert(contains(route.core,u,v)&&!solid(u,v),'blocked station search '+i)
 approaches.push([+u.toFixed(3),+v.toFixed(3)])
}
for(const [x,z] of [[2150.3,-2958.6],[1742.5,-2094.4],[2143.6,-2981.2]]){
 assert(contains(route.core,x,z)&&!solid(x,z),'blocked view '+[x,z])
}
const roof=(x,z)=>streets.roof(x,z,.16,ground.at(x,z))
assert(roof(1740.5,-2136.7)>63,'lantern top')
assert(roof(1723.3,-2145)>39&&roof(1723.3,-2145)<42,'annex dome')
assert(roof(1716.7,-2141)<38,'roof beside annex')
// Keep extra clearance at the narrow passage between the stair railing
// and 183 Bedford, where a normal camera has a 32 cm collision radius.
const guided=JSON.parse(fs.readFileSync('data/northWalks.json')).routes[0]
const [a,b]=guided.slice(-3,-1)
for(let j=0;j<=170;j++){
 const x=a[0]+(b[0]-a[0])*j/170,z=a[1]+(b[1]-a[1])*j/170
 assert(!streets.solid(x,z,ground.at(x,z)+1.72,.5),'Bedford passage too tight at '+[x,z])
}
const obstacles=new Streets(extra,ground)
let samples=0
for(const path of [route.outward,route.returning]){
 for(let j=0;j+3<path.length;j+=2){
  const [x,z,X,Z]=path.slice(j,j+4),n=Math.ceil(Math.hypot(X-x,Z-z)/.2)
  for(let i=0;i<=n;i++){
   const u=x+(X-x)*i/n,v=z+(Z-z)*i/n
   assert(!obstacles.solid(u,v,ground.at(u,v)+1.72,.32),'route blocked at '+[u,v])
   samples++
  }
 }
}
if(process.argv.includes('--survey')){
 fs.mkdirSync('tmp/bedford',{recursive:true})
 fs.writeFileSync('tmp/bedford/controls.json',JSON.stringify({extra,approaches,bedfordEntrances}))
}
console.log({samples,stationApproaches:approaches.length,buildings:bedfordBins.size,solids:extra.length})
