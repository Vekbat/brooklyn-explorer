import * as T from 'three'
import {touch} from './data'

/** Time completed render submissions, including tile uploads in the next interval.
 * Back off on sustained slow frames and apply hysteresis before restoring resolution.
 * Cached browser compositing keeps the HUD responsive when the city is at rest.
 */
export class FramePacing {
 frames=0
 scale=1
 ratio=1
 last=-1e4
 activeUntil=performance.now()+3100
 steady=0
 window=0
 count=0
 misses=0
 resumed=true
 position=new T.Vector3()
 orientation=new T.Quaternion()
 fov=0
 constructor(private renderer:T.WebGLRenderer,private cam:T.PerspectiveCamera){}
 resize(){
  const budget=touch?1_080_000:4_250_000
  const {clientWidth:w,clientHeight:h}=this.renderer.domElement
  const cap=Math.min(devicePixelRatio,touch?1.55:1.36,Math.sqrt(budget/(w*h)))
  this.ratio=cap*this.scale
  this.renderer.setDrawingBufferSize(w,h,this.ratio)
  this.activeUntil=performance.now()+950;this.resumed=true
  this.window=this.count=this.misses=0
 }
 begin(now:number,active:boolean,panel:boolean,ripples:boolean){
  const dt=now-this.last
  if(document.hidden){this.resumed=true;return false}
  const camera=this.cam
  const changed=!this.position.equals(camera.position)||!this.orientation.equals(camera.quaternion)||this.fov!==camera.fov
  if(changed||active)this.activeUntil=Math.max(now+640,this.activeUntil)
  const dynamic=this.activeUntil>now
  const limit=panel?150:ripples?32:420
  if(!dynamic&&dt<limit){this.resumed=true;return false}
  if(dynamic&&dt<7.8)return false
  if(!this.resumed&&dynamic&&dt>2&&dt<210){
   this.count++;this.window+=dt
   if(dt>(touch?38:23.8))this.misses++
   if(this.window>1350){
    const mean=this.window/this.count
    const slow=mean>(touch?37.5:22.5)&&this.misses/this.count>.19
    const good=mean<(touch?28:18.3)&&this.misses/this.count<.04
    this.steady=good?this.steady+1:0
    const next=slow?Math.max(touch?.56:.62,this.scale-.125):this.steady>=4?Math.min(1,this.scale+.0625):this.scale
    if(next!==this.scale){this.steady=0;this.scale=next;this.resize()}
    this.count=this.window=this.misses=0
   }
  }
  this.position.copy(camera.position);this.orientation.copy(camera.quaternion);this.fov=camera.fov
  this.last=now;this.resumed=!dynamic;return true
 }
}
