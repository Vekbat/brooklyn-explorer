import * as T from 'three'
import type {Navigation} from './navigation'
import {type Buses,YardShuttle} from './buses'
import type {Ferry} from './ferry'
import {rad} from './data'
import type {Uniforms} from './light'
import {Train} from './train'
import {trainTrack} from './bridges'

type Ride='shuttle'|'ferry'|'b25'|'b52'|'train'

// All vehicle rigs use +X forward, +Z starboard, and YZX rotation order.
export function passengerPose(body:T.Object3D,x:number,y:number,z:number){
 const pos=body.localToWorld(new T.Vector3(x,y,z))
 const e=body.matrixWorld.elements
 return {pos,yaw:Math.atan2(e[0],-e[2])/rad,pitch:Math.asin(e[1]),roll:Math.atan2(-e[9],e[5])}
}

export class Rides{
 kind?:Ride
 rate=1
 private heading=0
 private restoreStill=false
 private cabZoom=1
 pitch=0
 roll=0
 readonly train:Train
 constructor(private nav:Navigation,private traffic:{enabled:boolean},private buses:Buses,private ferry:Ferry,lights:Uniforms,readonly shuttle:YardShuttle){
  this.train=new Train(lights)
  nav.rides=this
 }
 get index(){return this.kind==='b25'?0:this.kind==='b52'?1:-1}
 get name(){return this.kind==='shuttle'?'Yard shuttle':this.kind==='train'?'D train':this.kind==='ferry'?'LUNCH BOX':this.kind?.toUpperCase()||''}
 pick(direction:T.Vector3,limit:number){
  const ray=new T.Raycaster(this.nav.pos,direction,0,Math.min(640,limit+.12))
  const f=this.ferry
  if(f.group.visible&&ray.intersectObject(f.near.visible?f.near:f.far,false).length){
   this.board('ferry');return true
  }
  if(this.train.pick(ray)){this.board('train',true);return true}
  if(this.shuttle.group.visible&&ray.intersectObject(this.shuttle.body,true).length){this.board('shuttle',true);return true}
  const i=this.buses.pick(ray)
  if(i>=0){this.board(i===0?'b25':'b52');return true}
  return false
 }
 board(kind:Ride,picked=false){
  const n=this.nav
  if(n.paused)return
  n.pauseForDetour();n.cancelTween();n.clear()
  if(!this.kind)this.restoreStill=n.reduced&&!this.traffic.enabled
  this.kind=kind;this.rate=1
  this.traffic.enabled=true
  if(kind==='train')this.train.board(picked)
  if(kind==='shuttle'){
   if(!picked)this.shuttle.depart()
   this.shuttle.update(n.pos,0,true)
  }
  if(this.index>=0)this.buses.board(this.index)
  n.mode='fly';n.zoom=this.cabZoom=1
  n.setLabel('',n.pos.x,n.pos.z)
  this.follow(true)
  n.lens();n.changed()
 }
 update(dt:number){
  const n=this.nav,aboard=this.kind==='train'
  const moving=!n.paused&&this.traffic.enabled&&!document.hidden
  const shuttle=this.kind==='shuttle'
  const movingBus=this.shuttle.update(n.pos,moving&&(shuttle||!n.reduced)?dt*(shuttle?this.rate:1):0,shuttle)
  if(!this.traffic.enabled)this.shuttle.group.visible=false
  const rolling=this.train.update(n.camera,moving?dt*(aboard?this.rate:1):0,aboard)
  if(!this.kind){
   this.pitch=0;this.roll=0
   if(moving&&!n.reduced&&n.mode==='walk'&&this.train.group.visible){
    const [x,z]=[n.pos.x,n.pos.z]
    const [a,,b]=trainTrack(this.train.u-80)
    if(n.pos.y>24&&Math.hypot(x-a,z-b)<115&&n.deck(x,z,n.pos.y)!==undefined){
     this.roll=this.train.sway*.49
     return true
    }
   }
  }
  return rolling||movingBus
 }
 follow(first=false){
  if(!this.kind)return
  const i=this.index,n=this.nav
  const rail=this.kind==='train'
  if(!this.traffic.enabled||rail&&this.train.atEnd||i>=0&&this.buses.atEnd(i)){this.leave();return}
  // In portrait spend more of the short windscreen's height on the view.
  // Keep the eye anchored, and leave a rider's own pinch zoom alone.
  if(rail){
   const zoom=n.camera.aspect<.85?1.24:1
   if(this.cabZoom!==zoom&&n.zoom===this.cabZoom){n.zoom=zoom;n.lens()}
   this.cabZoom=zoom
  }
  const p=this.kind==='shuttle'?this.shuttle.view():rail?passengerPose(this.train.body,10.06,2.61,0):i<0?this.ferry.deckPose():this.buses.cabPose(i)
  n.pos.copy(p.pos)
  if(first){n.yaw=p.yaw+(this.kind==='ferry'?27:0);n.pitch=this.kind==='ferry'?-3:0}
  else n.yaw+=T.MathUtils.euclideanModulo(p.yaw-this.heading+180,360)-180
  this.heading=p.yaw
  this.pitch=n.reduced?0:p.pitch*(rail?1:.2)
  this.roll=n.reduced?0:rail?this.train.sway:p.roll*.2
  n.sync()
 }
 clear(){
  if(this.restoreStill)this.traffic.enabled=false
  this.restoreStill=false
  this.kind=undefined;this.rate=1
  this.roll=this.pitch=0
 }
 leave(){
  if(!this.kind)return
  const n=this.nav,i=this.index,rail=this.kind==='train'
  if(this.kind==='shuttle'){
   const curb=this.shuttle.exit(),center=this.shuttle.group.position
   const point=n.nearest(curb.x,curb.z,2)??n.nearest(center.x,center.z,4)
   if(!point){n.notice('Stay aboard until the next clear stretch');return}
   this.clear()
   n.jump({mode:'walk',x:point[0],z:point[1],h:1.72,yaw:n.yaw,pitch:0},'Brooklyn Navy Yard',true,undefined,true)
   return
  }
  this.clear()
  if(rail){
   // There is no simulated station. Return directly to the pedestrian deck
   // opposite the cab. Never materialize on tracks or on Manhattan streets.
   const [x,,z]=trainTrack(this.train.u+10.06,17.38)
   n.jump({mode:'walk',x,z,h:1.72,yaw:158,pitch:-3},'Manhattan Bridge path',true,undefined,true)
  }else if(i<0){
   const p=this.ferry.body.localToWorld(new T.Vector3(-5,13,21))
   n.jump({mode:'fly',x:p.x,z:p.z,h:13,absolute:p.y,yaw:n.yaw,pitch:-9},'',true,undefined,true)
  }else{
   const curb=this.buses.curb(i)
   const [x,z]=n.nearest(curb.x,curb.z,12)??[-210.33,36.42]
   n.jump({mode:'walk',x,z,h:1.72,yaw:n.yaw,pitch:0},'Fulton Mall',true,undefined,true)
  }
 }
}
