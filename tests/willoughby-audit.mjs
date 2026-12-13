/** Geometry-only check. No browser, GPU or network. Images are captured separately. */
import * as T from 'three'
import {transformWithOxc} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'

const views=[
 ['eye388',-198,-69,1.72,282,12],['eye100',-148,-125,1.72,185,13],['eye55',-321,-137,1.72,350,15],
 ['eye111',-131,-132,1.72,322,25],['eye1',-706,-573,1.72,203,20],['eyeLib',-686,-510,1.72,251,18],
 ['roof388',-255,1,190,27,-15],['north',-227,-381,160,171,-19],
 ['1north',-650,-647,83,207,-3],['111full',-83,-95,68,311,12],['55cant',-268,-86,88,322,-2],
 ['cluster',-50,99,206,315,-31],['west',-493,-381,150,299,-17],['east',-44,-308,155,204,-17],
 ['roofava',-80,-193,212,219,-23],['55roof',-258,-213,155,228,-23],['111roof',-83,-55,139,326,-21],
 ['388aerial',-128,-16,114,302,-7],['388far',-414,30,150,67,-9],['1west',-819,-527,119,88,-12],['1roof',-674,-508,159,315,-34]
]
const modules=new Map()
async function compile(file,keys,args){
 const p='src/'+file+'.ts'
 if(!modules.has(file)){
  const {code}=await transformWithOxc(readFileSync(p,'utf8'),p)
  const src=code.replace(/^import .*$/gm,'').replace(/^export (\{.*\};?)$/gm,'').replace(/^export /gm,'')
  modules.set(file,src)
 }
 return new Function(...Object.keys(args),modules.get(file)+'\nreturn {'+keys.join(',')+'};')(...Object.values(args))
}
const input=inflateSync(readFileSync('public/world/buildings.bin'))
const dem=inflateSync(readFileSync('public/world/terrain.bin'))
// Geometry checks require placeholder canvas dimensions for the lettering planes.
// This stub does not validate rendered pixels, physical interaction or frame rate.
const document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
const {HeightField,Streets}=await compile('data',['HeightField','Streets'],{T,matchMedia:()=>({matches:false}),navigator:{maxTouchPoints:0}})
const kit=await compile('kit',['Kit','Front','Finishes','random'],{T,common:'',document,un:value=>({value})})
const terrain=new HeightField(new Int16Array(dem.buffer,dem.byteOffset,dem.length/2))
const out=[]
for(const touch of [false,true]){
 const {willoughby,adjustWilloughby}=await compile('willoughby',['willoughby','adjustWilloughby'],{T,touch,...kit})
 const rows=JSON.parse(input)
 adjustWilloughby(rows)
 const group=willoughby(new kit.Finishes({}),terrain,rows)
 const streets=new Streets(rows,terrain)
 group.updateMatrixWorld(true)
 const totals={draws:0,triangles:0,instances:0}
 const count=(m,stats)=>{
  if(!m.isMesh)return
  const n=m.count||1
  stats.draws++
  stats.instances+=n
  stats.triangles+=n*(m.geometry.index?.count||m.geometry.attributes.position.count)/3
 }
 group.traverse(m=>{
  if(m.isInstancedMesh){
   assert.ok(m.instanceMatrix.array.every(Number.isFinite),m.name)
   assert.ok(m.instanceColor.array.every(Number.isFinite),m.name)
   assert.ok(Number.isFinite(m.boundingSphere.radius)&&m.boundingSphere.radius<233,m.name)
  }
  count(m,totals)
 })
 assert.equal(group.children.length,15)
 const cam=new T.PerspectiveCamera(touch?83:69,touch?390/844:1340/840,.08,12600)
 const f=new T.Frustum(),m=new T.Matrix4()
 const check=(x,z,h,heading,pitch)=>{
  cam.position.set(x,h+terrain.at(x,z),z)
  cam.rotation.set(pitch*Math.PI/180,-heading*Math.PI/180,0,'YXZ')
  cam.updateMatrixWorld()
  f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const lod of group.children)lod.update(cam)
  const stats={triangles:0,draws:0,instances:0}
  group.traverseVisible(mesh=>{
   if(mesh.isMesh&&f.intersectsObject(mesh))count(mesh,stats)
  })
  return stats
 }
 const samples=views.map(([name,x,z,h,a,p])=>({name,solid:streets.solid(x,z,terrain.at(x,z)+h,.19),...check(x,z,h,a,p)}))
 const sweep=[]
 for(let x=-890;x<=140;x+=56)for(let z=-640;z<=250;z+=56)for(const h of [1.72,65,160,295])sweep.push(check(x,z,h,Math.atan2(-219-x,z+110)*180/Math.PI,h>180?-27:8))
 const peak={triangles:Math.max(...sweep.map(i=>i.triangles)),draws:Math.max(...sweep.map(i=>i.draws))}
 console.log(touch?'Touch':'Desktop',totals,'sweep',sweep.length,peak,'blocked',samples.filter(a=>a.solid))
 out.push({touch,totals,samples,sweep:sweep.length,peak})
}
writeFileSync('evidence/willoughby-qa.json',JSON.stringify(out,null,2)+'\n')
assert.ok(out.every(r=>r.samples.every(s=>!s.solid)))
