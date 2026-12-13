import * as T from 'three'
import type {Navigation} from './navigation'
import type {Buses} from './buses'
import type {Ferry} from './ferry'
import {rad} from './data'

type Ride='ferry'|'b25'|'b52'

// Both vehicle rigs use +X forward, +Z starboard, and YZX rotation order.
export function passengerPose(body:T.Object3D,x:number,y:number,z:number){
 const pos=body.localToWorld(new T.Vector3(x,y,z))
 const e=body.matrixWorld.elements
 return {pos,yaw:Math.atan2(e[0],-e[2])/rad,pitch:Math.asin(e[1]),roll:Math.atan2(-e[9],e[5])}
}

export class Rides{
 kind?:Ride
 rate=1
 private heading=0
 pitch=0
 roll=0
 constructor(private nav:Navigation,private traffic:{enabled:boolean},private buses:Buses,private ferry:Ferry){
  nav.rides=this
 }
 get index(){return this.kind==='b25'?0:this.kind==='b52'?1:-1}
 get name(){return this.kind==='ferry'?'LUNCH BOX':this.kind?.toUpperCase()||''}
 pick(direction:T.Vector3,limit:number){
  const ray=new T.Raycaster(this.nav.pos,direction,0,Math.min(640,limit+.12))
  const f=this.ferry
  if(f.group.visible&&ray.intersectObject(f.near.visible?f.near:f.far,false).length){
   this.board('ferry');return true
  }
  const i=this.buses.pick(ray)
  if(i>=0){this.board(i===0?'b25':'b52');return true}
  return false
 }
 board(kind:Ride){
  const n=this.nav
  if(n.paused)return
  n.pauseForDetour();n.cancelTween();n.clear()
  this.kind=kind;this.rate=1
  this.traffic.enabled=true
  if(this.index>=0)this.buses.board(this.index)
  n.mode='fly';n.zoom=1
  n.setLabel('',n.pos.x,n.pos.z)
  this.follow(true)
  n.lens();n.changed()
 }
 follow(first=false){
  if(!this.kind)return
  const i=this.index,n=this.nav
  if(!this.traffic.enabled||i>=0&&this.buses.atEnd(i)){this.leave();return}
  const p=i<0?this.ferry.deckPose():this.buses.cabPose(i)
  n.pos.copy(p.pos)
  if(first){n.yaw=p.yaw+(i<0?27:0);n.pitch=i<0?-3:0}
  else n.yaw+=T.MathUtils.euclideanModulo(p.yaw-this.heading+180,360)-180
  this.heading=p.yaw
  this.pitch=n.reduced?0:p.pitch*.2
  this.roll=n.reduced?0:p.roll*.2
  n.sync()
 }
 clear(){
  this.kind=undefined;this.rate=1
  this.roll=this.pitch=0
 }
 leave(){
  if(!this.kind)return
  const n=this.nav,i=this.index
  this.clear()
  if(i<0){
   const p=this.ferry.body.localToWorld(new T.Vector3(-5,13,21))
   n.jump({mode:'fly',x:p.x,z:p.z,h:13,absolute:p.y,yaw:n.yaw,pitch:-9},'',true,undefined,true)
  }else{
   const curb=this.buses.curb(i)
   const [x,z]=n.nearest(curb.x,curb.z,12)??[-210.33,36.42]
   n.jump({mode:'walk',x,z,h:1.72,yaw:n.yaw,pitch:0},'Fulton Mall',true,undefined,true)
  }
 }
}
