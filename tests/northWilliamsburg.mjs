/** Exercise the district in the bundled city, without source caches or a GPU. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {rolldown} from 'rolldown'
import sharp from 'sharp'

const source=await rolldown({input:'williamsburg-check',plugins:[{
 name:'williamsburg-check',resolveId(id){if(id==='williamsburg-check')return id},
 load(id){if(id==='williamsburg-check')return `
  export * from './src/northWilliamsburg'
  export {solids as southSolids} from './src/southWilliamsburg'
  export {Streets,HeightField,contains} from './src/data'
  export {bedfordSolids} from './src/bedford'
  export {williamsburgBridgeSolids} from './src/williamsburgBridgeLayout'
  export {Finishes} from './src/kit'
  export {PerspectiveCamera} from 'three'`}
}]})
const {output}=await source.generate({format:'es'})
await source.close()
const phone=process.argv.includes('phone')
globalThis.matchMedia=()=>({matches:phone})
globalThis.fetch=async url=>new Response(readFileSync('public'+url))
const {build,solids,meekerFloor,parkTrees,places,route,entrances,bins,adjust,Streets,HeightField,contains,
 southSolids,bedfordSolids,williamsburgBridgeSolids,Finishes,PerspectiveCamera}=await import(
 'data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'))
const read=name=>JSON.parse(readFileSync('data/'+name+'.json'))
const pack=name=>JSON.parse(inflateSync(readFileSync('public/world/'+name+'.bin')))
const packs=['williamsburg','east','fullwburg'].map(pack)
const rows=[...pack('buildings'),...packs.flatMap(p=>p.buildings)]
const height=await HeightField.open(),survey=read('northWilliamsburg')
const {boundary,zones}=read('fullWalks')
const old=read('eastWalks').boundary
const inside=(x,z)=>zones.Williamsburg.some(r=>contains(r,x,z))
assert.deepEqual([...bins].sort(),[3061641,3071205,3329918])
for(const id of bins)assert.equal(rows.filter(b=>b[0]===id).length,1,'missing or segmented BIN '+id)
adjust(rows,height)
const extra=solids(height)
const neighbors=[...bedfordSolids(height),...williamsburgBridgeSolids(height),...southSolids(height)]
assert.equal(new Set([...neighbors,...extra].map(b=>b[0])).size,new Set(neighbors.map(b=>b[0])).size+extra.length)
const world=new Streets([...rows,...neighbors,...extra],height)
const local=new Streets(extra,height)
for(const [id,,lo,hi,,,,[ring]] of extra){
 assert(hi>lo&&Number.isFinite(hi-lo)&&ring.length===8&&ring.every(Number.isFinite),'invalid volume '+id)
}
const free=(x,z,why)=>{
 const h=height.at(x,z)
 const hit=world.blockAt(x,z,h+1.72,.41)??world.blockAt(x,z,undefined,.41)
 assert(!hit&&h>.12&&contains(boundary,x,z),[why,x,z,h,hit?.[0]].join(' '))
 return h
}
const stations=[pack('street'),...packs.map(p=>p.street)].flatMap(p=>Object.values(p).flatMap(t=>t.s))
assert.deepEqual(entrances,survey.entrances)
assert.equal(entrances.length,23)
assert.equal(survey.lifts.length,3)
for(const [i,[x,z,a,name,lines]] of entrances.entries()){
 assert(!stations.some(([u,v])=>Math.hypot(u-x,v-z)<3.5),'duplicate '+name)
 assert(lines==='G L'||lines==='L'||lines==='G')
 const b=local.blockAt(x,z)
 assert(b&&b[9]&&survey.lifts.includes(i)===(b[3]-b[2]>4),name)
 const end=survey.lifts.includes(i)?1.35:2.34
 for(let t=4.9;t>end+.5;t-=.12)free(x-t*Math.cos(a),z+t*Math.sin(a),name)
}
assert.equal(Object.keys(places).length,12)
for(const [name,[x,z,h,yaw,pitch]] of Object.entries(places)){
 assert(inside(x,z)&&!contains(old,x,z)&&h===1.72,'view outside new land '+name)
 const eye=free(x,z,name)+h
 const [,[a,b]]=survey.clear[entrances.length+Object.keys(places).indexOf(name)]
 const d=Math.hypot(a-x,b-z)
 for(let t=.1;t<d*.8;t+=.1){
  const u=x+t*Math.sin(yaw*Math.PI/180),v=z-t*Math.cos(yaw*Math.PI/180)
  const hit=world.blockAt(u,v,eye+t*Math.tan(pitch*Math.PI/180),.08)
  assert(!hit,[name,'sightline',t,hit?.[0]].join(' '))
 }
}
assert.equal(Object.values(survey.courts).flat().length,12)
assert(survey.courts['Bedford Playground'].length===2&&survey.courts['Marcy Park South'].length===1)
for(const [x,z,dx,dz,l] of Object.values(survey.courts).flat()){
 free(x,z,'centre court')
 for(const s of [-1,1])assert(local.solid(x+dx*s*(l/2-.43),z+dz*s*(l/2-.43)),'hoop support')
}
for(const [x,z] of [[1834.8,-3331],[2634,-2689],[2522,-2563],[2680,-3221],[1826,-3485]])free(x,z,'public crossing')
for(const [x,z] of [[2634,-2689],[2522,-2563]])assert(local.roof(x,z,.1,0)>height.at(x,z)+6,'missing overhead deck')
assert(local.roof(1834.8,-3331,.1,0)>height.at(1834.8,-3331)+5)
// The OTI geometry follows a grade break. The deck itself should stay
// close to level and cross Metropolitan without a pier in the street.
const bents=survey.meeker.filter(r=>r.length===6).map(([x,z,a,b])=>[(x+a)/2,(z+b)/2])
for(let i=1;i<bents.length;i++){
 const [x,z]=bents[i],[a,b]=bents[i-1]
 assert(Math.hypot(a-x,b-z)<40,'unsupported Meeker span at '+[x,z])
}
assert(local.solid(2495,-2531),'missing southern abutment')
for(const [x,z] of [[2473.2,-2527.44],[2494.39,-2509.14]]){
 const road=meekerFloor(x,z)
 assert(Math.abs(road-10.45)<.03)
 assert(local.solid(x,z,road-.5),'walk through approach '+[x,z])
 assert(!local.solid(x,z,road+1.72),'raised lane blocked '+[x,z])
}
assert.equal(meekerFloor(2522,-2563),undefined,'do not raise the crossing below Meeker')
const apron=local.roof(2492,-2527,.05,0)
assert(apron>11&&apron<12.5,'deck height at grade break '+apron)
const masks=new Map()
async function pixel(x,z){
 const i=Math.floor((x+128)/256),j=Math.floor((z+128)/256),key=i+'_'+j
 if(!masks.has(key))masks.set(key,await sharp('public/world/ground/'+key+'.png').raw().toBuffer())
 const offset=4*(Math.floor(4*(x-i*256+128))+1024*Math.floor(4*(z-j*256+128)))
 return masks.get(key).subarray(offset,offset+3)
}
for(const name of ['Bedford Playground','Sternberg Park','Marcy Park South']){
 for(const [x,z,dx,dz,l,w] of survey.courts[name]){
  for(const u of [-l/2,0,l/2])for(const v of [-w/2,0,w/2])
   assert.equal((await pixel(x+u*dx-v*dz,z+u*dz+v*dx))[0],255,'asphalt pad at '+name)
 }
}
for(const [x,z] of [[1732,-3420],[1757,-3543],[1937,-3612],[1762,-3456.25],[1762,-3455.75],...parkTrees()]){
 assert.equal((await pixel(x,z))[2],255,'riverbank planting at '+[x,z])
 free(x,z,'park tree or meadow')
}
for(const [x,z] of [[1825,-3338],[1805,-3418],[1966,-3608],[1840,-3456.25],[1840,-3455.75]]){
 assert((await pixel(x,z))[1]>127,'path at '+[x,z])
}
// Step down from the two spires to the nave, and from the glass upper
// level at Wythe to the terrace and the street-facing brick parapet.
const roof=(x,z)=>world.roof(x,z,.09,0)-height.at(x,z)
for(const [x,z] of [[3267.74,-1787.1],[3285.56,-1789.64]])assert(roof(x,z)>60)
assert(roof(3279.56,-1767.98)>28&&roof(3279.56,-1767.98)<32)
assert(roof(2107.9,-3447.09)>37&&roof(2107.9,-3447.09)<40)
assert(roof(2102.14,-3451.76)>33&&roof(2102.14,-3451.76)<37)
assert(roof(2114.49,-3441.74)>22&&roof(2114.49,-3441.74)<25)
for(let i=1;i<route.length-1;i++){
 const [a,b]=route[i-1],[x,z]=route[i],[c,d]=route[i+1]
 const cosine=((x-a)*(c-x)+(z-b)*(d-z))/(Math.hypot(x-a,z-b)*Math.hypot(c-x,d-z))
 assert(cosine>Math.cos(135*Math.PI/180),'walk doubles back at '+[x,z])
}
assert.deepEqual(route[0],read('northWalks').routes[0].at(-1))
assert(contains(old,...route[0])&&inside(...route.at(-1)))
function sample(path,step,fn){
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],[X,Z]=path[j],d=Math.hypot(X-x,Z-z),n=Math.ceil(d/step)
  for(let i=0;i<n;i++)fn(x+(X-x)*i/n,z+(Z-z)*i/n,d/n)
 }
 fn(...path.at(-1),0)
}
let length=0,added=0,maxStep=0,samples=0
for(const path of [route,[...route].reverse()]){
 let prev
 sample(path,.2,(x,z,d)=>{
  const h=free(x,z,'route')
  maxStep=Math.max(maxStep,Math.abs(h-(prev??h)))
  if(path===route){length+=d;if(inside(x,z))added+=d}
  prev=h;samples++
 })
}
assert(length>3600&&added>3500&&maxStep<.16,JSON.stringify({length,added,maxStep}))
for(const path of [read('southWilliamsburg').route,...read('northWalks').routes,...Object.values(read('eastRoutes'))])
 sample(path,.2,(x,z)=>assert(!local.solid(x,z,height.at(x,z)+1.72,.41)&&!local.solid(x,z),[x,z].join(',')))
globalThis.document={createElement:()=>({getContext:()=>({scale(){},fillText(){},fillRect(){},beginPath(){},arc(){},fill(){}})})}
const root=build(new Finishes({}),height,rows)
root.updateMatrixWorld(true)
let instances=0,draws=0,worst=0
root.traverse(o=>{
 if(!o.isMesh)return
 draws++
 for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite),o.name)
 if(o.isInstancedMesh){
  instances+=o.count
  assert(o.instanceMatrix.array.every(Number.isFinite)&&o.instanceColor.array.every(Number.isFinite),o.name)
 }
})
const camera=new PerspectiveCamera()
for(const [x,z] of Object.values(places)){
 camera.position.set(x,height.at(x,z)+1.72,z)
 camera.updateMatrixWorld(true)
 root.traverse(o=>{if(o.isLOD)o.update(camera)})
 let visible=0
 root.traverseVisible(o=>{if(o.isMesh)visible++})
 worst=Math.max(worst,visible)
}
// The most expensive façade and photovoltaic details must leave the
// draw list at a distance while the custom skyline remains visible.
camera.position.set(0,50,0)
camera.updateMatrixWorld(true)
root.traverse(o=>{if(o.isLOD)o.update(camera)})
const visible=new Set()
root.traverseVisible(o=>visible.add(o.name))
for(const title of ['Bushwick Inlet · solar array, glazing and path','Wythe · windows and mullions','Most Holy Trinity · portals and tracery']){
 const lod=root.getObjectByName(title)
 assert(lod?.isLOD&&!lod.levels[0].object.visible,'distant geometry still active '+title)
}
for(const title of ['NYC footprint · 3061641','NYC footprint · 3329918','Montrose · nave and spires'])
 assert(visible.has(title),'missing distant silhouette '+title)
assert(instances>2500&&worst<60&&worst<draws*.55,JSON.stringify({instances,worst,draws}))
console.log({phone,length,added,maxStep,samples,entries:entrances.length,solids:extra.length,instances,draws,worst})
