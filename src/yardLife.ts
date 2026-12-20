import * as T from 'three'
import {serviceCrew,yardFixtures} from './yardService'
import {craneSite,yardCargo} from './yardAccess'
import {Kit,type Finishes,type XZ,type V} from './kit'
import type {StreetLife} from './life'
import {type HeightField,touch} from './data'

const navy=0x23323d,brass=0xe9aa37,orange=0xc16a33,steel=0x43515b,ivory=0xefe6cf,tyre=0x252728
const axle=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI*.5)

// The crane travels a short distance on the quay rails. Separate the hoist
// and cable transforms so the hook stays attached throughout the lift.
function crane(group:T.Group,palette:Finishes,h:HeightField){
 const frame=new T.Group(),k=new Kit(palette,h),base=new Kit(palette,h)
 const {x,z,angle}=craneSite,grade=h.at(x,z)
 const rails=base.face([x-5.28,z+10.77],[x+5.28,z-10.77])
 for(const d of [-3.2,3.2]){
  rails.box(12,grade-.14,d,23,.65,.91,0x978e80)
  rails.box(12,grade+.23,d,23,.16,.23,steel)
 }
 group.add(base.flush('Dry dock · tracks'))
 for(const u of [-3.2,3.2]){
  for(const v of [-4,4]){
   k.box(u,.74,v,.74,.79,3.53,steel)
   for(const t of [-1,1])k.put('rod',u,.51,v+t,.89,.87,.89,tyre,'matte',
    new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2))
   k.beam([u,.86,v],[u*.58,9.24,v*.58],.68,brass,'matte','box')
   k.beam([u,1.17,v],[u*.53,8.9,-v*.58],.23,orange,'matte','box')
  }
  k.box(u,1,0,.54,.53,8.5,brass)
  k.box(0,9.67,u,7.8,1.11,.71,brass)
 }
 k.box(0,9.55,0,7.5,.54,6.7,steel)
 k.pole(0,9.8,0,5.3,1.4,navy,'matte','tube')
 k.box(-.9,11.42,0,12.3,.73,7.42,orange)
 k.box(-4.6,13.24,0,4.5,3.26,6.3,navy)
 for(let i=0;i<8;i++)k.box(-6.9,12.21+i*.3,0,.21,.14,5.9,steel)
 k.box(2.73,13.15,-3,3.22,3.33,2.13,brass)
 k.box(2.73,13.66,-3,3.29,1.74,2.23,0x25414e,0,'glass')
 k.box(2.73,14.93,-3,3.74,.26,2.55,ivory)
 for(const v of [-1.66,1.66]){
  k.beam([-6,12,v],[0,27,v],.49,brass,'matte','box')
  k.beam([3,12,v],[0,27,v],.49,brass,'matte','box')
  k.beam([0,27,v],[27,30,v*.36],.081,steel,'matte','box')
  k.beam([0,27,v],[42,33,v*.17],.093,steel,'matte','box')
  k.beam([-6,12,v],[0,27,-v],.099,orange,'matte','box')
 }
 // Tapered lattice boom with triangular bracing on all four faces.
 const point=(i:number,j:number):V=>{
  const s=i/14,half=1.48-1.06*s
  return [3+39*s,15+s*18+(j<2?half:-half),j===0||j===3?half:-half]
 }
 for(let i=0;i<14;i++)for(let j=0;j<4;j++){
  const a=point(i,j),b=point(i,(j+1)%4)
  k.beam(a,point(i+1,j),.24,brass,'matte','box')
  k.beam(a,b,.15,orange,'matte','box')
  k.beam(i%2?a:b,point(i+1,i%2?(j+1)%4:j),.135,brass,'matte','box')
 }
 k.box(42,33,0,1.67,1.48,1.18,steel)
 k.box(42,33.91,0,.36,.37,.37,0xff5d37,0,'dusk')
 frame.add(k.flush('Dry dock · lattice crane'))
 const lift=new Kit(palette,h),wire=new Kit(palette,h)
 for(const v of [-.32,.32])wire.box(0,-.5,v,.053,1,.053,tyre)
 lift.box(0,0,0,1.24,1.37,1.13,brass)
 for(const v of [-.58,.58])for(const u of [-.34,.34])lift.box(u,0,v,.27,1.38,.035,navy)
 lift.box(0,-.89,0,.36,.8,.36,steel)
 lift.put('ring',0,-1.59,0,1.21,1.21,1.21,steel)
 const winch=wire.flush('Dry dock · lift cables',false),hook=lift.flush('Dry dock · hook',false)
 frame.add(winch,hook)
 frame.rotation.y=angle
 group.add(frame)
 return (t:number)=>{
  const depth=15+5*Math.sin(t*.19),travel=craneSite.travel*Math.sin(t*.097)
  winch.scale.y=depth
  winch.position.set(42,33,0)
  hook.position.set(42,33-depth,0)
  frame.position.set(x+Math.sin(angle)*travel,grade,z+Math.cos(angle)*travel)
 }
}

function liftTruck(palette:Finishes,h:HeightField){
 const k=new Kit(palette,h)
 k.box(-.26,.72,0,2.26,.66,1.19,brass)
 k.box(-1.11,1.06,0,.65,.64,1.11,orange)
 k.box(-.45,1.38,0,.31,.86,.61,navy)
 k.box(-.27,1.46,0,.36,.49,.46,0xd2662d)
 k.put('ball',-.24,1.86,0,.32,.38,.31,0xaa7858)
 k.put('ball',-.24,2,0,.39,.22,.39,brass)
 k.box(-.12,1.97,0,.29,.035,.37,brass)
 for(const v of [-.23,.23]){
  k.beam([-.27,1.61,v],[.11,1.41,v],.13,navy,'matte','box')
  k.beam([.11,1.41,v],[.31,1.57,v],.115,navy,'matte','box')
 }
 k.box(-.28,2.3,0,1.79,.13,1.31,tyre)
 for(const v of [-.53,.53]){
  for(const x of [-.93,.55]){
   k.put('rod',x,.342,v,.68,.25,.68,tyre,'matte',axle)
   k.put('rod',x,.342,v,.31,.275,.31,orange,'matte',axle)
   k.box(x,1.67,v,.087,1.24,.078,tyre)
  }
  k.box(.97,1.37,v,.13,2.53,.13,steel)
  k.box(1.66,.39,v*.64,1.35,.12,.15,navy)
  k.box(.94,2.22,v,.13,.19,.19,ivory,0,'dusk')
 }
 k.box(1,2.4,0,.16,.21,1.18,steel)
 k.box(1.64,.53,0,1.09,.16,1.1,0x886647)
 k.box(1.64,1.05,0,1.02,.92,1.06,0xc39a6a)
 for(const x of [1.35,1.93])k.box(x,1.05,0,.04,.94,1.08,steel)
 k.box(-.72,2.45,.35,.186,.19,.186,orange,0,'dusk')
 return k.flush('Yard · lift truck',false)
}

function freight(group:T.Group,palette:Finishes,h:HeightField){
 const freight=new Kit(palette,h)
 const boxes=[0x9d5044,0x396774,0xb59a73,0x8a8b7b,0x375469,0x857559]
 for(const [i,[x,z]] of yardCargo.entries()){
  const base=h.at(x,z)
  for(let j=0;j<1+(i%3);j++){
   const y=base+1.28+2.59*j,color=boxes[(i+j*3)%boxes.length]
   freight.box(x,y,z,12.2,2.58,2.43,color)
   for(const s of [-1,1]){
    freight.box(x,y+s*1.21,z,12.32,.15,2.53,color)
    freight.box(x+s*6,y,z,.16,2.55,2.55,steel)
    for(const u of [-.83,-.34,.34,.83])freight.box(x+s*6.15,y,z+u,.092,2.27,.078,0xbbbbab)
   }
   for(let j=0;j<28;j++)freight.box(x-5.71+j*.42,y,z+1.226,.14,2.33,.081,color)
  }
 }
 group.add(freight.flush('Yard · freight apron'))
 const trucks=[liftTruck(palette,h),liftTruck(palette,h)]
 group.add(...trucks)
 return (time:number,pos:T.Vector3)=>{
  for(const [i,tr] of trucks.entries()){
   const a=.173*time+i*Math.PI,x=1086+21*Math.cos(a),z=-971+7.4*Math.sin(a)
   tr.position.set(x,h.at(x,z),z)
   tr.rotation.y=Math.atan2(-7.4*Math.cos(a),-21*Math.sin(a))
   // As with passing traffic, keep the camera out of the opaque body.
   // Recheck even with the clock frozen for reduced motion.
   const c=Math.cos(tr.rotation.y),s=Math.sin(tr.rotation.y),dx=pos.x-x,dz=pos.z-z
   const along=dx*c-dz*s,across=dx*s+dz*c
   tr.visible=pos.y-tr.position.y>2.9||Math.abs(across)>.92||along< -1.6||along>2.5
  }
 }
}

// Reuse the city's textured body scans and gait shader. Arrivals file
// toward the Yard in the morning and leave through the same portals at dusk.
function shift(group:T.Group,life:StreetLife){
 const actors=new T.Group(),m=new T.Matrix4(),scale=new T.Vector3(),tint=new T.Color()
 const routes:XZ[][]=[[[245,-963.8],[305,-964.5]],[[1118,-776],[1117,-851]],[[1324,-1433],[1322,-1368]],[[1074,-950],[1144,-947]]]
 const count=touch?5:8
 actors.visible=false
 const meshes=[5,6,9].flatMap(id=>{
  const body=life.meshes[id]
  if(!body)return []
  const mesh=new T.InstancedMesh(body.geometry,body.material,count)
  mesh.frustumCulled=false;mesh.count=0
  mesh.name='Yard · shift change'
  actors.add(mesh)
  return [mesh]
 })
 const shade=new T.InstancedMesh(life.contact.geometry,life.contact.material,count)
 shade.renderOrder=1;shade.frustumCulled=false
 actors.add(shade)
 group.add(actors)
 return (pos:T.Vector3,time:number,minute:number)=>{
  const am=minute>=450&&minute<540,pm=minute>=960&&minute<1050
  actors.visible=false
  if(!meshes.length||(!am&&!pm))return false
  for(const [[x,z],[u,v]] of routes){
   if(Math.hypot((x+u)/2-pos.x,(z+v)/2-pos.z,pos.y)>128)continue
   actors.visible=true
   for(const mesh of meshes)mesh.count=0
   const len=Math.hypot(u-x,v-z),theta=Math.atan2(u-x,v-z)+(am?0:Math.PI)
   for(let j=0;j<count;j++){
    const mesh=meshes[j%meshes.length],stride=(time*1.34+(j+.25)*len/count+Math.sin(4.3*j)*1.3)%len
    const t=am?stride/len:1-stride/len,side=.56*Math.sin(j*5.34)
    const a=x+(u-x)*t+(v-z)*side/len,b=z+(v-z)*t-(u-x)*side/len
    const y=life.streets.heights.at(a,b),height=1.67+.068*(j%4)
    const phase=stride*Math.PI/(height*.394)
    mesh.setColorAt(mesh.count,tint.setRGB(.5,.16*Math.sin(phase),Math.cos(phase)))
    mesh.setMatrixAt(mesh.count++,m.makeRotationY(theta).scale(scale.setScalar(height)).setPosition(a,y+.026,b))
    shade.setMatrixAt(j,m.makeRotationY(theta).scale(scale.set(1,1,.81)).setPosition(a,y+.049,b))
   }
   for(const mesh of meshes){
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   }
   shade.instanceMatrix.needsUpdate=true
   return true
  }
  return false
 }
}

export function yardActivity(group:T.Group,palette:Finishes,h:HeightField){
 const rail=new T.Group(),cargo=new T.Group()
 const hoist=crane(rail,palette,h),truck=freight(cargo,palette,h)
 group.add(rail,cargo)
 const fixtures=yardFixtures(group,palette,h)
 let service:ReturnType<typeof serviceCrew>|undefined
 let seconds=0,commute:ReturnType<typeof shift>|undefined
 return {
  staff(life:StreetLife){commute=shift(group,life);service=serviceCrew(group,life)},
  update(pos:T.Vector3,dt:number,minute:number,enabled:boolean){
   const d=Math.hypot(pos.x-665,pos.z+1115,pos.y)
   const ambient=Math.hypot(pos.x-1086,pos.z+971,pos.y)
   rail.visible=d<1100
   cargo.visible=ambient<(touch?280:420)
   if(enabled)seconds+=Math.min(.08,Math.max(0,dt))
   if(rail.visible)hoist(seconds)
   if(cargo.visible)truck(seconds,pos)
   fixtures(pos)
   const active=service?.(pos,seconds,minute)
   const walkers=commute?.(pos,seconds,minute)
   return enabled&&(d<410||ambient<180||!!walkers||!!active)
  }
 }
}
