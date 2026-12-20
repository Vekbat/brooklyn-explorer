// The release uses the packed height sampler. Exercise it without a DEM cache or a browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rolldown} from 'rolldown'
const bundle=await rolldown({input:'bqe-check',plugins:[{
 name:'bqe-check',resolveId(id){if(id==='bqe-check')return id},
 load(id){if(id==='bqe-check')return `
  export * from './src/bqe'
  export * from './src/bqeLayout'
  export {section} from './src/bqeTraffic'
  export {restrictedGround} from './src/north'
  export {Finishes} from './src/kit'
  export {HeightField,Streets} from './src/data'
  export {InstancedMesh,BoxGeometry,MeshBasicMaterial,PerspectiveCamera} from 'three'
 `}
}]})
const {output}=await bundle.generate({format:'es'})
await bundle.close()
globalThis.fetch=async path=>new Response(readFileSync('public'+path))
globalThis.matchMedia=()=>({matches:process.argv.includes('phone')})
const {HeightField,Streets,restrictedGround,toWorld,openings,section,bqe,bqeSolids,Finishes,
 InstancedMesh,BoxGeometry,MeshBasicMaterial,PerspectiveCamera}=await import('data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
const height=await HeightField.open(),streets=new Streets(bqeSolids(height),height)
const {decks}=JSON.parse(readFileSync('data/bqeCut.json'))
const levels={21:16.5,22:15.4,23:13,24:12.5,25:10.45,26:9,27:8,28:8.85,29:7.45,38:8.55}
function free(x,z){
 return !restrictedGround(x,z)&&!streets.solid(x,z,height.at(x,z)+1.72,.32)
}
for(const [id,outline] of Object.entries(decks)){
 const [x,z]=toWorld(...[0,1].map(i=>outline.reduce((t,p)=>t+p[i]/4,0)))
 assert(free(x,z),'blocked deck '+id)
 assert(Math.abs(height.at(x,z)-levels[id])<.8,'incorrect deck height '+id)
}
for(const p of [[1975,-1480],[2060,-1640],[2240,-2080]])assert(restrictedGround(...p),'open trench '+p)
for(const {ring} of openings){
 const [a,b,c,d]=ring
 for(let s=1;s<30;s++)for(let t=1;t<30;t++){
  const coord=i=>((30-s)*((30-t)*a[i]+t*b[i])+s*((30-t)*d[i]+t*c[i]))/900
  assert(restrictedGround(...toWorld(coord(0),coord(1))))
 }
 for(const [p,q] of [[a,d],[b,c]]){
  const [x,z]=toWorld((p[0]+q[0])/2,(p[1]+q[1])/2)
  assert(streets.solid(x,z,height.at(x,z)+1.72,.32),'missing side rail')
 }
}

// Mapped approach centre lines in the shared road frame. Borinquen divides
// into two branches across the paired structures. Check both independently.
let worst=0
for(const path of [
 [[749.6,-50.3],[748.7,-2.7],[748.3,13.2],[747.3,59.3]],
 [[833,-46.7],[831,-1.8],[828.1,63.2]],
 [[913.8,-31.1],[907,0],[906.3,22.4],[904.3,66.5]],
 [[913.8,-31.1],[930.1,-4.8],[948.9,24.6],[974.6,69.4]],
 [[946,-46],[958.5,-7.6],[967,26],[975,63]]
]){
 const y=[]
 for(let j=1;j<path.length;j++){
  const [a,b]=path[j-1],[c,d]=path[j],steps=Math.ceil(Math.hypot(c-a,d-b)*2)
  for(let k=0;k<=steps;k++){
   const [x,z]=toWorld(a+(c-a)*k/steps,b+(d-b)*k/steps)
   assert(free(x,z),'obstructed street '+[x,z])
   y.push(height.at(x,z))
  }
 }
 for(let i=0;i<y.length;i++)worst=Math.max(worst,
  Math.min(Math.max(...y.slice(Math.max(0,i-110),i+1)),Math.max(...y.slice(i,i+111)))-y[i])
}
assert(worst<.5,'street dip '+worst)
for(let s=64;s<=920;s++){
 const {center,split,low,high}=section(s)
 assert(center-split-11.94>low&&center+split+11.94<high,'lane outside shoulder '+s)
}
const {group,update}=bqe(new Finishes({}),height)
const cam=new PerspectiveCamera(75,1,.08,5000)
cam.position.set(2208,72,-1985)
cam.lookAt(2208,0,-1985)
const stub=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),1)
const life={meshes:Array(18).fill(stub),contact:stub}
const advance=enabled=>update(cam.position,.06,enabled,life,cam)
assert(advance(true))
const traffic=group.getObjectByName('BQE · through traffic')
const before=traffic.children.map(m=>Array.from(m.instanceMatrix.array))
assert(traffic.visible&&traffic.children.at(-1).count>0)
assert(advance(true))
assert.notDeepEqual(traffic.children.map(m=>Array.from(m.instanceMatrix.array)),before)
advance(false)
assert(!traffic.visible&&!advance(false),'disabled traffic should sleep')
console.log('PASS BQE · 10 decks, 6 trench openings, 5 crossing paths, maximum dip',worst.toFixed(3),'m, motion and pause')
