import type {Hud} from './hud'
import type {Buses} from './buses'
import type {Ferry} from './ferry'
import type {Object3D} from 'three'

type Layer={gain:GainNode,pan:StereoPannerNode}
type Voice='street'|'wind'|'river'|'diesel'|'brakes'|'train'|'ice'

// All audio is synthesised locally after an explicit gesture. Slow changes of
// level and pan avoid clicks as tiles unload or the listener changes direction.
export class CitySound {
 private ctx?:AudioContext
 private out?:GainNode
 private layers=new Map<Voice,Layer>()
 private next=0
 private horn=0
 private gull=0
 private chime=-1
 private hiss=0
 private lastBus=0
 enabled=false
 constructor(){
  document.addEventListener('visibilitychange',()=>this.visibility())
  addEventListener('pagehide',()=>{void this.ctx?.suspend().catch(()=>{})})
  addEventListener('pageshow',()=>this.visibility())
 }
 private visibility(){
  const ctx=this.ctx
  if(!ctx||ctx.state==='closed')return
  if(document.hidden||!this.enabled)void ctx.suspend().catch(()=>{})
  else void ctx.resume().catch(()=>{})
 }
 private build(){
  const ac=this.ctx=new AudioContext()
  const out=this.out=ac.createGain()
  out.gain.value=0;out.connect(ac.destination)
  const noise=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate)
  const buf=noise.getChannelData(0)
  for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
  const bed=(key:Voice,freq:number,q:number,rate:number,pulse:number)=>{
   const src=ac.createBufferSource(),filter=ac.createBiquadFilter()
   const gain=ac.createGain(),pan=ac.createStereoPanner()
   gain.gain.value=0
   src.buffer=noise;src.loop=true;src.playbackRate.value=rate
   filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q
   const cycle=ac.createOscillator(),swing=ac.createGain()
   cycle.frequency.value=pulse;swing.gain.value=.22*freq
   cycle.connect(swing).connect(filter.frequency);cycle.start()
   src.connect(filter).connect(gain).connect(pan).connect(out)
   src.start(0,Math.random()*4)
   this.layers.set(key,{gain,pan})
  }
  bed('wind',420,.77,.784,.114)
  bed('street',154,.65,1,.071)
  bed('river',1050,.91,.924,.29)
  bed('diesel',86,3.4,.87,2.64)
  bed('brakes',3570,.85,1.05,.32)
  bed('train',219,1.08,.907,5.1)
  bed('ice',2460,2,.964,.74)
 }
 private discard(){
  void this.ctx?.close().catch(()=>{})
  this.enabled=false;this.layers.clear()
  this.ctx=undefined;this.out=undefined
 }
 async toggle(){
  if(!this.ctx){
   // A browser can expose AudioContext but deny a node or audio output.
   // Leave the graph retryable and never update partially created voices.
   try{this.build()}catch(error){
    this.discard()
    throw error
   }
  }
  const ac=this.ctx!
  this.enabled=!this.enabled
  if(this.enabled){
   try{await ac.resume()}catch(error){this.discard();throw error}
   this.next=0
  }
  this.out!.gain.setTargetAtTime(this.enabled?.66:0,ac.currentTime,.045)
  if(!this.enabled)setTimeout(()=>{if(!this.enabled)this.visibility()},250)
  return this.enabled
 }
 // Partial, delay and decay are independent to keep the bell and horn distinct.
 private tone(hz:number,end:number,peak:number,seconds:number,side:number,delay=0){
  const ac=this.ctx!,o=ac.createOscillator(),g=ac.createGain(),p=ac.createStereoPanner()
  const t=ac.currentTime+delay
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+seconds*.68)
  p.pan.value=side;g.gain.setValueAtTime(.00001,t)
  g.gain.exponentialRampToValueAtTime(peak,t+Math.min(.09,seconds*.17))
  g.gain.exponentialRampToValueAtTime(.00001,t+seconds)
  o.connect(g).connect(p).connect(this.out!);o.start(t);o.stop(t+seconds+.03)
  o.onended=()=>{o.disconnect();g.disconnect();p.disconnect()}
 }
 update(now:number,h:Hud,ferry:Ferry,buses:Buses,train?:Object3D){
  if(!this.enabled||!this.ctx||document.hidden||now<this.next)return
  this.next=now+108
  const ac=this.ctx,t=ac.currentTime,n=h.nav,pos=n.pos,a=n.yaw*Math.PI/180
  const area=h.chart.district(pos.x,pos.z)
  const close=(x:number,z:number,span:number,y=4)=>1/(1+((pos.x-x)**2+(pos.z-z)**2+(pos.y-y)**2)/(span*span))
  const pan=(x:number,z:number)=>Math.min(.94,Math.max(-.94,((x-pos.x)*Math.cos(a)+(z-pos.z)*Math.sin(a))/Math.max(16,Math.hypot(x-pos.x,z-pos.z))))
  const layer=(name:Voice,gain:number,side=0,speed=.33)=>{
   const v=this.layers.get(name)!
   v.gain.gain.setTargetAtTime(gain*(n.paused?.37:1),t,speed)
   v.pan.pan.setTargetAtTime(side,t,.16)
  }
  const above=Math.min(1,Math.max(0,n.h/140))
  const river=/River|Harbor/.test(area)?1:Math.max(close(-1120,-951,290),close(-745,-1510,225),close(-1330,-450,230))
  const busy=/Downtown/.test(area)?1:/DUMBO|Fort Greene/.test(area)?.67:.44
  const engine=h.traffic.enabled
  layer('street',(.24+.35*busy)*(1-above*.91)*(1-river*.65)*(engine?1:.36)*(h.light.minute>1040?.7:1))
  layer('wind',.032+.17*above+.04*river)
  layer('river',.087*river*(1-above*.8))
  layer('ice',.092*close(-918,-1425,33)*(n.reduced?0:.55+.45*Math.sin(t*2.76)),pan(-918,-1425))
  const f=ferry.body.position,fp=pan(f.x,f.z),fv=engine?close(f.x,f.z,82):0
  let bus=0,bp=0
  if(engine&&buses.group.visible)for(const r of buses.group.children)if(r.visible){
   const {x,z}=r.position,v=close(x,z,28)
   if(v>bus){bus=v;bp=pan(x,z)}
  }
  if(bus>.31&&this.lastBus<=.31)this.hiss=t+1.3
  this.lastBus=bus
  layer('brakes',.06*bus*Math.max(0,this.hiss-t),bp,.08)
  layer('diesel',.88*fv+.65*bus,fv>bus?fp:bp)
  const rail=train?.position
  layer('train',rail&&engine?.65*close(rail.x,rail.z,105,rail.y):0,rail?pan(rail.x,rail.z):0,.15)
  if(n.paused||h.light.scrubbing)return
  if(fv>.08&&t>this.horn){
   this.horn=t+36
   for(const hz of [142,189,284])this.tone(hz,hz*.991,.026*Math.sqrt(fv),2.5,fp)
  }
  if(river>.41&&t>this.gull){
   this.gull=t+9+Math.random()*12
   for(let i=0;i<2;i++)this.tone(1110-i*68,648,.009*river,.48,-.6+.3*i,i*.41)
  }
  const m=Math.floor(h.light.minute)
  if(this.chime!==m&&m%60===0){
   const volume=close(-8,131,240)
   if(volume>.025)for(const ratio of [1,2.02,2.74,4.11])this.tone(392*ratio,391*ratio,.036*volume/ratio,3.8/Math.sqrt(ratio),pan(-8,131))
  }
  this.chime=m
 }
}
