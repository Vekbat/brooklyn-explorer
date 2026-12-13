import * as T from 'three'
import {touch} from './data'
import type {Uniforms} from './light'

/** One cube face per displayed frame. The published texture and its projection
 * center always come from the same completed six-face pass. */
export class Reflections {
 private readonly camera:T.CubeCamera
 private spare:T.WebGLCubeRenderTarget
 private index=0
 private last=-Infinity
 private generation=-1
 private dirty=true
 constructor(private r:T.WebGLRenderer,private scene:T.Scene,private u:Uniforms){
  const make=()=>new T.WebGLCubeRenderTarget(touch?192:384,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  this.camera=new T.CubeCamera(.45,4400,make())
  this.camera.coordinateSystem=r.coordinateSystem
  this.camera.updateCoordinateSystem()
  this.spare=make()
 }
 get pending(){return this.dirty||this.index!==0}
 invalidate(){
  this.index=0;this.dirty=true
 }
 private start(pos:T.Vector3,now:number,generation:number){
  this.last=now;this.generation=generation;this.dirty=false
  this.camera.position.copy(pos)
  this.camera.updateMatrixWorld(true)
 }
 private face(){
  const {camera:c,r,u}=this,target=c.renderTarget
  const prev=r.getRenderTarget(),face=r.getActiveCubeFace(),level=r.getActiveMipmapLevel()
  const previousTexture=u.envTex.value
  u.envTex.value=null;u.reflectOn.value=0;u.probe.value=1
  try{
   // Avoid sampling or downscaling a partially updated environment.
   target.texture.mipmapsAutoUpdate=this.index===5
   r.setRenderTarget(target,this.index)
   r.render(this.scene,c.children[this.index] as T.PerspectiveCamera)
  }finally{
   r.setRenderTarget(prev,face,level)
   target.texture.mipmapsAutoUpdate=true
   u.envTex.value=previousTexture;u.reflectOn.value=previousTexture?1:0;u.probe.value=0
  }
  if(++this.index!==6)return
  this.index=0
  u.probeCenter.value.copy(c.position)
  u.envTex.value=target.texture;u.reflectOn.value=1
  c.renderTarget=this.spare;this.spare=target
 }
 update(pos:T.Vector3,now:number,generation:number,transfer:boolean){
  // A cross-city flight needs its next local reflection at the destination.
  // Keep the published image while the camera flies across several blocks.
  if(transfer){this.invalidate();return}
  const delta=this.camera.position.distanceToSquared(pos)
  if(delta>96*96)this.invalidate()
  if(this.index===0){
   const stale=delta>24*24||generation!==this.generation
   if(!this.dirty&&(now-this.last<650||!stale))return
   this.start(pos,now,generation)
  }
  this.face()
 }
 // Synchronous capture used by the repeated-visit resource test.
 capture(pos:T.Vector3,now:number,generation:number){
  this.index=0
  this.start(pos,now,generation)
  for(let i=0;i<6;i++)this.face()
 }
}
