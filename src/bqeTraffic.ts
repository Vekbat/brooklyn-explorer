import * as T from 'three'
import {touch} from './data'
import type {StreetLife} from './life'
import {toRoad,toWorld} from './bqeLayout'
import {stations} from '../data/bqeCut.json'

export function section(u:number){
 let j=1
 while(j<stations.length-1&&stations[j][0]<u)j++
 const a=stations[j-1],b=stations[j],p=(u-a[0])/(b[0]-a[0])
 const mix=(i:number)=>a[i]+p*(b[i]-a[i])
 const split=5.15*T.MathUtils.smoothstep(u,754,899)
 // Follow the existing Bedford trench under the first deck. Recycling
 // traffic beneath a bridge at each end hides the joins from above.
 if(u<156)return {low:-13.22,high:13.22,center:0,split:0,floor:4.67+.00025*(u-57)**2}
 return {low:mix(1),high:mix(2),center:mix(3),split,floor:mix(4)}
}

const reach=touch?175:250
const kinds=[2,5,6],sizes=[4.54,4.65,4.76]
const count=13,period=856
const cars=Array.from({length:count*6},(_,i)=>{
 const side=i%2?1:-1,lane=Math.floor(i/2)%3
 return {side,offset:(Math.floor(i/6)+.31*Math.sin(i*1.7)+.15*(i%6))*period/count,
  speed:side*(19.6-2.4*lane+(side>0?.41:0)),lane:2.8+3.6*lane,kind:(i+Math.floor(i/7))%3,
  tint:.25+.6*((i*5)%13)/13}
})

export function motorway(group:T.Group){
 const traffic=new T.Group(),meshes:T.InstancedMesh[]=[]
 const obj=new T.Object3D(),color=new T.Color(),sphere=new T.Sphere(new T.Vector3(),3.7)
 const m=new T.Matrix4(),frustum=new T.Frustum()
 traffic.name='BQE · through traffic'
 group.add(traffic)
 let elapsed=0
 function batch(source:T.InstancedMesh){
  const mesh=new T.InstancedMesh(source.geometry,source.material,cars.length)
  mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  traffic.add(mesh)
  return mesh
 }
 return (pos:T.Vector3,dt:number,enabled:boolean,life:StreetLife,cam:T.PerspectiveCamera)=>{
  const was=traffic.visible
  traffic.visible=false
  if(!enabled||pos.y>reach+20)return was
  const [u,v]=toRoad(pos.x,pos.z)
  if(u<64-reach||u>920+reach||Math.abs(v)>reach+36)return was
  if(!meshes.length){
   if(!kinds.every(i=>life.meshes[10+i]))return was
   for(const i of kinds)meshes.push(batch(life.meshes[10+i]!))
   meshes.push(batch(life.contact))
  }
  for(const mesh of meshes)mesh.count=0
  const contact=meshes[kinds.length]
  cam.updateMatrixWorld()
  frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  elapsed+=dt
  for(const {offset,speed,side,lane,kind,tint} of cars){
   const s=64+T.MathUtils.euclideanModulo(offset+speed*elapsed,period)
   if(Math.abs(s-u)>reach)continue
   const laneV=(r:ReturnType<typeof section>)=>r.center+side*(r.split+lane)
   const row=section(s),[x,z]=toWorld(s,laneV(row))
   sphere.center.set(x,row.floor+.86,z)
   const d=pos.distanceTo(sphere.center)
   if(d>=reach||!frustum.intersectsSphere(sphere))continue
   const front=section(s+side),back=section(s-side)
   const [fx,fz]=toWorld(s+side,laneV(front)),[bx,bz]=toWorld(s-side,laneV(back))
   const mesh=meshes[kind],fade=1-T.MathUtils.smoothstep(d,reach-32,reach)
   obj.position.set(x,row.floor+.025,z)
   obj.rotation.set(-Math.atan2(front.floor-back.floor,2),Math.atan2(fx-bx,fz-bz),0,'YXZ')
   obj.scale.setScalar(sizes[kind]);obj.updateMatrix()
   mesh.setColorAt(mesh.count,color.setRGB(tint,fade,1))
   mesh.setMatrixAt(mesh.count++,obj.matrix)
   obj.position.y+=.027
   obj.scale.set(2.86*Math.sqrt(fade),1,sizes[kind]*1.32*Math.sqrt(fade));obj.updateMatrix()
   contact.setMatrixAt(contact.count++,obj.matrix)
  }
  for(const mesh of meshes){
   mesh.visible=mesh.count>0
   if(!mesh.visible)continue
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
  traffic.visible=contact.count>0
  return traffic.visible||was
 }
}
