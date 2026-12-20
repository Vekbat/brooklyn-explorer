import * as T from 'three'
import {clamp,touch,type Streets} from './data'
import type {StreetLife} from './life'
import routes from '../data/traffic.json'

// The four placements occupy the painted bike strip on Bond, even with motion off.
export const obstructsBondBikeLane=(x:number,z:number)=>routes.bikeConflicts.some(([a,b])=>x===a&&z===b)

type Route=Omit<typeof routes.routes[number],'gate'>&{gate?:number[]}
// Independent short streets, outside the signal reservation at Flatbush.
// Control points follow the street pack's physical IDs and travel direction.
// The compact-car envelope is clear of road edges, bicycle strips, fixtures
// and parked vehicles at 10 cm intervals (scripts/traffic.py: audit).
const localRoutes:Route[]=[
 // 68067 TF, the one-way road west of the plaza. Stay north of Fulton.
 {name:'Albee Square northbound',path:[-42.4,115.6,-33.784,-107.585],waits:[],limits:[]},
 // 58922 FT into 58972/58971/58970 FT. Turn south from Plymouth,
 // slow for the cobbles and yield before Water and Front.
 {name:'Plymouth → Washington',path:[
  -568.32,-1428.97,-562.53,-1428.272,-561.222,-1428.133,-559.943,-1427.823,
  -558.716,-1427.349,-557.562,-1426.717,-556.501,-1425.939,-555.551,-1425.029,
  -554.729,-1424.002,-554.048,-1422.875,-553.522,-1421.669,-553.158,-1420.405,
  -552.964,-1419.104,-552.942,-1417.788,-556.93,-1355.59,-560.24,-1280.46,
  -563.92,-1201.1],waits:[[70,15],[145,4]],limits:[[0,25,3.4],[63,99,3.8],[139,174,3.8]]},
 // 207582/42699/42697 TW then 42696/42695/42694 FT. Keep to the
 // southbound carriageway west of Borough Hall and its pedestrian plaza.
 {name:'Court Street southbound',path:[
  -635.404,-292.012,-643.2,-266.905,-655.044,-228.804,-665.125,-201.038,
  -674.362,-172.963,-714.642,-67.216,-734.24,-14.215],
  waits:[[52,13],[110,26],[224,8]],limits:[[87,137,4.95]]}
]
type Sight={x:number,y:number,z:number,s:number,blocked:boolean}
type Car={s:number,v:number,cruise:number,kind:number,length:number,tint:number,clear:number,sight?:Sight}
type XY={x:number,z:number}
const sedan=[2,5,7,6]
const mixed=[0,1,6,5,4,7,3,2,5,1,3]
const size=[4.76,4.61,4.54,4.60,3.84,4.65,4.76,4.46]
const compact=[0,0,4.26,0,0,4.36,4.32,4.2]
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
const smooth=T.MathUtils.smoothstep
const range=touch?151:205

/** Arc lengths in metres. Positive progress follows the direction of travel on every route. */
class Lane{
 cars:Car[]=[]
 distances=[0]
 length=0
 closest=0
 distance2=Infinity
 range:number
 compact:boolean
 constructor(public data:Route,public index:number){
  const local=!data.gate
  this.range=local?128:range
  this.compact=local||index===0
  const p=data.path
  for(let i=2;i<p.length;i+=2){
   this.length+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
   this.distances.push(this.length)
  }
  const count=local?Math.round(this.length/46):[13,16,13][index],spacing=this.length/count
  const kinds=this.compact?sedan:mixed
  const start=local?spacing*.19:[762,650,712][index]%spacing
  for(let i=count-1;i>=0;i--){
   const kind=kinds[(i+index*3)%kinds.length]
   const cruise=(local?4.85:index?8.1:6.58)+Math.sin(i*7.3+index)*.58
   const length=(this.compact?compact:size)[kind]
   this.cars.push({s:start+i*spacing,v:cruise,cruise,kind,length,clear:-1,tint:.34+.41*((i*17)%23)/23})
  }
 }
 point(s:number,out:XY){
  const p=this.data.path,a=this.distances
  let l=0,r=a.length-1
  while(l+1<r){
   const mid=(l+r)>>1
   if(a[mid]<=s)l=mid;else r=mid
  }
  const t=clamp((s-a[l])/(a[r]-a[l]),0,1)
  out.x=p[l*2]+t*(p[r*2]-p[l*2])
  out.z=p[l*2+1]+t*(p[r*2+1]-p[l*2+1])
 }
 project(x:number,z:number){
  const p=this.data.path,a=this.distances
  this.distance2=Infinity
  for(let i=0;i<a.length-1;i++){
   const j=i*2,dx=p[j+2]-p[j],dz=p[j+3]-p[j+1]
   const u=x-p[j],w=z-p[j+1],t=clamp((u*dx+w*dz)/(dx*dx+dz*dz),0,1)
   const d=(u-t*dx)**2+(w-t*dz)**2
   if(d<this.distance2){
    this.distance2=d;this.closest=a[i]+(a[i+1]-a[i])*t
   }
  }
 }
 occupied(){
  if(!this.data.gate)return false
  const [a,b]=this.data.gate
  return this.cars.some(c=>c.s<b&&(c.s>a||c.clear===a))
 }
 advance(dt:number,time:number,opposite:boolean,observer:boolean,canExit:boolean,canEnter:boolean){
  const {gate,waits,limits}=this.data
  const t=time%38
  // Opposing routes have a clearance interval, then wait as long as anyone is in the box.
  const green=this.index===0?(t>=21&&t<35?35-t:0):(t<18?18-t:0)
  let ahead=Infinity
  for(const car of this.cars){
   if(car.s<0)continue
   let stop=Math.min(ahead-7.4,canExit?Infinity:this.length)
   if(observer&&this.closest>=car.s)stop=Math.min(stop,this.closest-5.05)
   // Decide just before the comfortable braking point. Once committed, finish the
   // crossing even if the phase changes. The perpendicular flow still sees a reservation.
   const decision=1.3+car.v*car.v/4.1
   if(gate&&car.s<=gate[0]&&car.clear!==gate[0]){
    const toGate=gate[0]-car.s
    if(opposite||green<1+toGate/Math.max(3,car.v)||ahead<gate[1]+8)
     stop=Math.min(stop,gate[0])
    else if(toGate<=decision)car.clear=gate[0]
   }
   for(const [s,offset] of waits){
    if(s<car.s||s-car.s>36||car.clear===s)continue
    const phase=(time+offset)%39
    if(phase<12||phase>37.5)stop=Math.min(stop,s)
    else if(s-car.s<=decision)car.clear=s
   }
   const space=Math.max(0,stop-car.s)
   // v² = u² + 2as. Both curves and queues give a speed constraint in advance.
   let target=Math.min(car.cruise,Math.max(0,Math.sqrt(4.1*space)-2.05*dt))
   for(const [from,to,limit] of limits){
    if(car.s<=to)target=Math.min(target,Math.sqrt(limit*limit+3.5*Math.max(0,from-car.s)))
   }
   const next=clamp(target,car.v-dt*2.85,car.v+dt*1.63)
   const ds=(car.v+next)*dt*.5
   car.s+=Math.min(space,ds)
   car.v=ds>=space?0:next
   ahead=car.s
  }
  // Travel ends only beyond the view. Park at the last stop if someone watches the exit,
  // and leave a slot empty while the upstream entry point is on screen.
  const first=this.cars[0]
  if(first.s>=this.length&&canExit){
   first.s=-1;first.v=0;first.clear=-1
   this.cars.push(this.cars.shift()!)
  }
  if(canEnter&&ahead>32){
   const next=this.cars.find(c=>c.s<0)
   if(next){next.s=0;next.v=next.cruise}
  }
 }
}

function batch(source:T.InstancedMesh,count:number){
 const m=new T.InstancedMesh(source.geometry,source.material,count)
 m.name='Traffic '+source.name
 m.frustumCulled=false
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 // Layer 0 receives the baked sun cascades, but never deposits a stale car shadow there.
 m.layers.set(0)
 m.count=0;m.visible=false
 return m
}

export class Traffic{
 group=new T.Group()
 enabled=false
 camera?:T.PerspectiveCamera
 lanes=routes.routes.map((route,i)=>new Lane(route,i))
 localLanes=localRoutes.map((route,i)=>new Lane(route,routes.routes.length+i))
 meshes:(T.InstancedMesh|undefined)[]=[]
 private capacity:number[]=Array(size.length).fill(0)
 contact:T.InstancedMesh
 seconds=0
 count=0
 private frustum=new T.Frustum()
 private sphere=new T.Sphere()
 private transform=new T.Matrix4()
 private v=new T.Vector3()
 private q=new T.Quaternion()
 private wheelbase=new T.Quaternion()
 private scale=new T.Vector3()
 private color=new T.Color()
 private p={x:0,z:0}
 private a={x:0,z:0}
 private b={x:0,z:0}
 constructor(public life:StreetLife,public streets:Streets){
  this.group.name='Illustrative street traffic'
  for(const lane of [...this.lanes,...this.localLanes])for(const car of lane.cars)this.capacity[car.kind]++
  this.contact=batch(life.contact,this.capacity.reduce((a,b)=>a+b))
  this.contact.renderOrder=1
  this.group.add(this.contact)
  this.group.visible=false
 }
 private inView(x:number,z:number,height:number,r:number){
  if(!this.camera)return true
  this.sphere.center.set(x,height+.91,z)
  this.sphere.radius=r
  return this.frustum.intersectsSphere(this.sphere)
 }
 private nearEnd(lane:Lane,at:number,x:number,z:number){
  lane.point(at,this.p)
  const u=this.p.x,w=this.p.z
  if((u-x)**2+(w-z)**2>(lane.range+4)**2)return false
  const h=this.streets.heights.at(u,w)
  // Short streets can turn into view from behind a building. Use the
  // whole compact car's render bounds here. Unlike cached moving-car
  // sightlines, a new arrival is stationary at the moment we test it.
  const entry=!at&&!lane.data.gate
  if(!this.inView(u,w,h,entry?3.6:7))return false
  if(entry&&this.camera){
   const d=Math.hypot(u-x,w-z)
   if(d>32&&this.blocked(x,z,this.camera.position.y,u,w,h,d,3.25))return false
  }
  return true
 }
 // A car behind a full building should not keep the main render loop awake.
 // Test a broad silhouette including motion up to the next check. Thin poles, corners
 // and the last several metres next to the car are left to the depth buffer.
 private screened(car:Car,x:number,z:number,y:number,u:number,w:number,h:number,d:number){
  let sight=car.sight
  if(sight&&(sight.x-x)**2+(sight.y-y)**2+(sight.z-z)**2<.36&&Math.abs(sight.s-car.s)<2.5)return sight.blocked
  if(!sight)car.sight=sight={x,y,z,s:car.s,blocked:false}
  sight.x=x;sight.y=y;sight.z=z;sight.s=car.s
  sight.blocked=this.blocked(x,z,y,u,w,h,d)
  return sight.blocked
 }
 private blocked(x:number,z:number,y:number,u:number,w:number,h:number,d:number,radius=5.5){
  const dx=(u-x)/d,dz=(w-z)/d
  for(let a=7;a<d-6;a+=11){
   const tx=x+dx*a,tz=z+dz*a,ty=y+.65+(h+2.5-y)*a/d
   if(!this.streets.solid(tx,tz,ty,0))continue
   const r=.8+radius*a/d
   if(this.streets.solid(tx+dz*r,tz-dx*r,ty,0)&&this.streets.solid(tx-dz*r,tz+dx*r,ty,0))return true
  }
  return false
 }
 private render(lane:Lane,car:Car,x:number,z:number,y:number){
  if(car.s<0)return false
  const range=lane.range
  const src=this.life.meshes[10+car.kind]
  if(!src)return false
  lane.point(car.s,this.p)
  const u=this.p.x,w=this.p.z,terrain=this.streets.heights
  const r2=(x-u)**2+(z-w)**2
  if(r2>=range*range)return false
  const floor=terrain.at(u,w)
  const d2=r2+(y-floor)**2
  if(d2>=range*range||!this.inView(u,w,floor,3.6))return false
  if(this.camera&&r2>32**2&&this.screened(car,x,z,y,u,w,floor,Math.sqrt(r2)))return false
  lane.point(car.s-1.15,this.a);lane.point(car.s+1.15,this.b)
  const yaw=Math.atan2(this.b.x-this.a.x,this.b.z-this.a.z)
  let fade=1-smooth(Math.sqrt(d2),range-37,range)
  if(r2<16&&y-floor<3.1){
   // Free navigation may enter the car's footprint. Avoid a view inside its opaque shell.
   const dx=x-u,dz=z-w,s=Math.sin(yaw),c=Math.cos(yaw)
   const clear=Math.max(Math.abs(dx*s+dz*c)-car.length*.5,Math.abs(dx*c-dz*s)-1.1,y-floor-2.05)
   fade*=smooth(clear,0,.65)
  }
  if(fade<.006)return false
  let m=this.meshes[car.kind]
  if(!m){
   m=batch(src,this.capacity[car.kind])
   m.setColorAt(0,this.color.setRGB(1,1,1))
   m.instanceColor!.setUsage(T.DynamicDrawUsage)
   this.meshes[car.kind]=m
   this.group.add(m)
  }
  // All eight normalized GLBs face +Z. Fit the body and its contact to the local grade.
  const pitch=(terrain.at(u,w+1.2)-terrain.at(u,w-1.2))/2.4
  const roll=(terrain.at(u+1.2,w)-terrain.at(u-1.2,w))/2.4
  this.q.setFromAxisAngle(Y,yaw)
  this.q.premultiply(this.wheelbase.setFromAxisAngle(X,-Math.atan(pitch)))
  this.q.premultiply(this.wheelbase.setFromAxisAngle(Z,Math.atan(roll)))
  this.v.set(u,floor+.025,w)
  this.scale.setScalar(car.length)
  m.setColorAt(m.count,this.color.setRGB(car.tint,fade,1))
  m.setMatrixAt(m.count++,this.transform.compose(this.v,this.q,this.scale))
  this.v.y+=.027
  const footprint=Math.sqrt(fade)
  this.scale.set((lane.compact?2.5:2.87)*footprint,1,car.length*1.32*footprint)
  this.contact.setMatrixAt(this.contact.count++,this.transform.compose(this.v,this.q,this.scale))
  this.count++
  return car.v>.001
 }
 update(x:number,z:number,y:number,dt:number):boolean{
  const previous=this.count
  this.count=0
  this.group.visible=false
  if(!this.enabled||document.hidden||y>range+35)return false
  const altitude=y-this.streets.heights.at(x,z)
  if(altitude>range)return false
  const streams=this.lanes.concat(this.localLanes)
  for(const lane of streams)lane.project(x,z)
  if(!streams.some(l=>l.distance2<(l.range+12)**2))return false
  if(this.camera){
   this.camera.updateMatrixWorld()
   this.frustum.setFromProjectionMatrix(this.transform.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse))
  }
  this.contact.count=0
  for(const m of this.meshes)if(m)m.count=0
  const step=clamp(dt,0,.085)
  this.seconds+=step
  let moving=false
  const eastWest=this.lanes[0].occupied(),northSouth=this.lanes[1].occupied()||this.lanes[2].occupied()
  for(const lane of streams){
   if(!lane.data.gate&&lane.distance2>(lane.range+12)**2)continue
   if(step>0)lane.advance(step,this.seconds,lane.index?eastWest:northSouth,altitude<3.1&&lane.distance2<2.07**2,
     !this.nearEnd(lane,lane.length,x,z),!this.nearEnd(lane,0,x,z))
   if(lane.distance2>lane.range*lane.range)continue
   for(const car of lane.cars)if(this.render(lane,car,x,z,y))moving=true
  }
  for(const m of this.meshes)if(m){
   m.visible=m.count>0
   if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true}
  }
  this.group.visible=this.contact.visible=this.count>0
  if(this.count)this.contact.instanceMatrix.needsUpdate=true
  return (moving&&step>0)||this.count!==previous
 }
}
