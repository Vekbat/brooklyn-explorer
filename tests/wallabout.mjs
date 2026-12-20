/** Run with node tests/wallabout.mjs. No browser or local server required. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {inflateSync} from 'node:zlib'
import {rolldown} from 'rolldown'

const fromDisk=name=>JSON.parse(fs.readFileSync('data/'+name+'.json','utf8'))
const fence=fromDisk('yardFence'),walk=fromDisk('williamsburg').outward
const source=await rolldown({input:'wallabout-check',plugins:[{
 name:'wallabout-check',resolveId(id){if(id==='wallabout-check')return id},
 load(id){if(id==='wallabout-check')return `
  export {wallaboutSolids} from './src/wallabout.ts'
  export {greenway} from './src/wallaboutGreenway.ts'
  export {Streets,HeightField} from './src/data.ts'
  export {restrictedGround} from './src/north.ts'`}
}]})
const {output}=await source.generate({format:'es'})
await source.close()
globalThis.matchMedia=()=>({matches:false})
const {wallaboutSolids,greenway,Streets,HeightField,restrictedGround}=await import(
 'data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
const bytes=inflateSync(fs.readFileSync('public/world/wburg-terrain.bin'))
const dem=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2)
assert.equal(dem.length,1153*1921)
const raw=inflateSync(fs.readFileSync('public/world/terrain.bin'))
const height=new HeightField(new Int16Array(raw.buffer,raw.byteOffset,raw.length/2),[],dem)
const blocks=wallaboutSolids(height)
const records=name=>JSON.parse(inflateSync(fs.readFileSync('public/world/'+name+'.bin')))
const north=records('williamsburg')
const buildings=[...records('buildings'),...north.buildings,...records('east').buildings]
const streets=new Streets(blocks,height),publicStreets=new Streets([...blocks,...buildings],height)
const eye=(x,z)=>height.at(x,z)+1.72
const summary={blocks:blocks.length}
assert.equal(new Set(blocks.map(b=>b[0])).size,blocks.length)
for(const b of blocks){
 assert.ok(b[2]<b[3]&&b[7][0].every(Number.isFinite),b[0]+' invalid obstacle')
}
function along(name,line,offsets,solid=false){
 let count=0
 for(let i=0;i+3<line.length;i+=2){
  const [x,z,u,v]=line.slice(i,i+4),d=Math.hypot(u-x,v-z),n=Math.ceil(d/.12)
  assert(d>0)
  for(let j=0;j<=n;j++)for(const side of offsets){
   const a=x+(u-x)*j/n-(v-z)*side/d,b=z+(v-z)*j/n+(u-x)*side/d
   assert.ok(Number.isFinite(eye(a,b)))
   assert.equal(streets.solid(a,b,eye(a,b),solid?0:.32),solid,name+' '+[a,b,side])
   if(!solid){
    assert.equal(restrictedGround(a,b),false,name+' yard '+[a,b])
    assert.equal(publicStreets.solid(a,b,eye(a,b),.32),false,name+' building '+[a,b])
   }
   count++
  }
 }
 summary[name]=count
}
// Walk through each signed gate with room to turn. The beam above the
// entrance still stops low flight and all other panels stay solid.
for(const [start,end] of [[0,5],[6,7],[8,13],[14,21],[22,28],[29,30]]){
 along('fence '+start,fence.slice(start*2,2*end+2),[0],true)
}
for(const i of [5,7,13,21,28]){
 const [a,b,u,v]=fence.slice(2*i,2*i+4),x=(a+u)/2,z=(b+v)/2,d=Math.hypot(u-a,v-b)
 const normal=t=>[x+t*(b-v)/d,z+t*(u-a)/d]
 along('gate '+i,[...normal(5),...normal(-15)],[-1,0,1])
 assert(streets.solid(x,z,Math.max(height.at(x,z),height.at(a,b),height.at(u,v))+3.1,.17),'gate beam '+i)
}
const west=fromDisk('yardAccess').west
for(const [a,b] of [[0,8],[9,12],[13,14]])along('western perimeter '+a,west.slice(a,b+1).flat(),[0],true)
const freight=fromDisk('kentLot')
for(const [i,[x,z]] of freight.slice(0,6).entries()){
 const [u,v]=freight[i+1]
 if(i!==2&&i!==4){along('freight fence '+i,[x,z,u,v],[0],true);continue}
 const mid=i===2?-1495:-1724
 const at=t=>[x+(t-z)*(u-x)/(v-z),t]
 along('freight fence south '+i,[x,z,...at(mid+5)],[0],true)
 along('freight fence north '+i,[...at(mid-5),u,v],[0],true)
 const [a,b]=at(mid)
 assert(streets.solid(a,b,Math.max(height.at(a,b),height.at(...at(mid-5)),height.at(...at(mid+5)))+3.1,.17),'freight beam '+i)
}
along('freight through walk',[1314,-1495,1282,-1495,1206,-1724,1238,-1724],[-1,0,1])
along('Kent sidewalk',[1317,-1476,1292,-1550,1259.5,-1650,1230,-1740],[-.45,0,.45])
along('greenway',greenway.flat(),[-1.4,0,1.4])
// Fixtures and trunks have no individual collision hull in the city model.
const fixtures=Object.values(records('street')).concat(Object.values(north.street)).flatMap(t=>t.f.map(f=>f.slice(1,3)))
const trees=[...records('trees'),...north.trees]
let clearance=Infinity
for(const [x,z] of [...trees,...fixtures]){
 if(x<930||x>1750||z> -700||z< -1475)continue
 for(let i=1;i<greenway.length;i++){
  const [a,b]=greenway[i-1],dx=greenway[i][0]-a,dz=greenway[i][1]-b
  const u=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  clearance=Math.min(clearance,Math.hypot(x-a-u*dx,z-b-u*dz))
 }
}
assert(clearance>1.86,'Greenway obstruction at '+clearance+' m from its center')
summary.fixtureClearance=clearance
const end=walk.findIndex((v,i)=>i%2===1&&v< -1470)
assert(end>26)
along('shared route',walk.slice(0,end+1),[-1.2,0,1.2])
along('Clymer',[1334,-1473.3,1408.8,-1537.2],[-3,0,3])
along('Flushing underpass',[1703.6,-783.1,1783.2,-799.7],[-6,0,6])
along('Kent underpass',[1759.3,-1025.4,1798,-993.8,1856.4,-943.8],[-7,0,7])
along('Vanderbilt underpass',[1062.2,-569.4,1067.7,-535.6],[-6,0,6])
for(const [x,z,y] of [[1065,-551.7,16.96],[1740.25,-790.75,11.56],[1792,-998.9,9.82]]){
 assert.ok(streets.solid(x,z,y,.17))
 assert.ok(!streets.solid(x,z,height.at(x,z)+4.2,.17))
}
for(const b of blocks.filter(b=>b[0]<=-76400&&b[9])){
 const [x,z,,,u,v]=b[7][0],a=(x+u)/2,c=(z+v)/2
 assert(streets.solid(a,c,eye(a,c),.32),b[0]+' support '+[a,c])
}
console.log('Wallabout',summary)
