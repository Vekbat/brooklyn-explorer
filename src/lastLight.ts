import * as T from 'three'
import {clockTime} from './light'
import {destinations,type Shot} from './navigation'
import type {Hud} from './hud'
import type {Buses} from './buses'
import type {Ferry} from './ferry'
import {rad,clamp} from './data'

type Run='sunset'|'sunrise'
type Frame={image:string,title:string,point:Shot,minute:number,zoom:number}
type Sight={title:string,place:string,focus:T.Vector3,reach:number,slack:number}
const station=(name:string)=>destinations.find(x=>x.title===name)!
const $=(id:string)=>document.getElementById(id)!
const seconds=90

export class LastLight{
 active=false
 run:Run='sunset'
 locked=false
 started=0
 elapsed=0
 private previous=0
 private aligned=false
 private hiddenAt=0
 private pending=false
 private sights:Sight[]=[]
 private photos:Frame[]=[]
 private automatic:Frame[]=[]
 private lastLockCheck=-Infinity
 private lastSecond=-1
 private lastPrompt=''
 private messageUntil=0
 private releaseScene?:()=>void
 private get n(){return this.hud.nav}
 get waterfront(){return this.active&&this.run==='sunset'}
 get downtown(){return this.active&&this.run==='sunrise'}
 get step(){return this.photos.length}
 private get target(){return this.sights[this.step]}
 private get startMinute(){return this.waterfront?935:450}
 constructor(private hud:Hud,private ferry:Ferry,private buses:Buses){
  document.addEventListener('visibilitychange',()=>{
   if(!this.active)return
   if(document.hidden)this.hiddenAt=performance.now()
   else if(this.hiddenAt){this.started+=performance.now()-this.hiddenAt;this.hiddenAt=0}
  })
  window.addEventListener('keydown',e=>{
   if(!this.active||e.ctrlKey||e.metaKey||e.altKey)return
   const press=e.code==='Space'||e.code==='Enter'
   if(press&&e.target instanceof HTMLButtonElement)return
   if(!press&&e.code!=='Escape'&&!['KeyB','KeyR','KeyZ','KeyH','Slash','KeyI','Home','KeyU','KeyP','KeyM'].includes(e.code))return
   e.preventDefault();e.stopImmediatePropagation()
   if(e.repeat)return
   if(e.code==='Escape')this.stop()
   if(press)this.shutter()
  },true)
 }
 start(run:Run){
  const n=this.n,h=this.hud
  h.close();h.dismiss();h.hideInspection()
  if(h.hidden)h.handle('hide')
  h.beginPhotos()
  this.previous=h.light.minute;this.aligned=h.light.aligned
  this.active=n.photoMode=true
  this.run=run;this.started=performance.now()
  this.hiddenAt=this.elapsed=this.messageUntil=0
  this.lastLockCheck=-Infinity;this.lastSecond=-1;this.lastPrompt=''
  this.locked=this.pending=false;this.photos=[];this.automatic=[]
  const sight=(title:string,place:string,x:number,y:number,z:number,reach:number,slack:number)=>
   ({title,place,focus:new T.Vector3(x,y,z),reach,slack})
  this.sights=this.waterfront?[
   sight('Under the Span','Roebling Rink',-928.23,5.06,-1429.17,68,8),
   sight('Ferry Under the Span','NYC Ferry',0,0,0,235,12),
   sight('Bridge Through Brick','Washington Street',-542.55,48.5,-1565.26,350,30)
  ]:[
   sight('B52 on Fulton','Fulton Mall',0,0,0,86,7),
   sight('The Dime clock','Dime Savings Bank',8.39,32.46,96.92,115,8),
   sight('One Hanson Place','Williamsburgh Savings Bank',447,144.46,608,550,20)
  ]
  // Stage the two moving subjects for this short illustrated sequence. The
  // visitor's normal traffic preference and vehicle positions survive the run.
  if(this.waterfront)this.releaseScene=this.ferry.photoPass(n.reduced||!h.traffic.enabled)
  else this.releaseScene=this.buses.photoStop()
  const start=station(this.waterfront?'Ferry gangway':'City Point')
  h.ui.classList.add('shooting')
  $('finder').hidden=false
  h.light.scrubbing=true;h.setTime(this.startMinute)
  n.jump(start.point,start.title,true)
  this.next()
  this.update(this.started)
 }
 private next(){
  this.locked=false;this.lastLockCheck=-Infinity;this.lastSecond=-1
  $('finder').classList.remove('locked')
  $('subject').textContent=this.target.title
  $('frameGuide').setAttribute('aria-label','Go to view for '+this.target.title)
  this.messageUntil=0
 }
 private focus(){
  const p=this.target.focus
  if(this.waterfront&&this.step===1){p.copy(this.ferry.body.position);p.y+=4.3}
  if(this.downtown&&this.step===0)this.buses.photoSubject(p)
  return p
 }
 guide(){
  if(!this.active||this.pending)return
  const n=this.n,t=this.target,subject=this.focus()
  const pose={...station(t.place).point}
  if(this.waterfront&&this.step===1){
   Object.assign(pose,{x:subject.x-64,z:subject.z+59,h:9,absolute:7.4,pitch:8})
  }
  const delta=subject.clone().sub(new T.Vector3(pose.x,pose.absolute??n.floor(pose.x,pose.z)+pose.h,pose.z))
  pose.yaw=Math.atan2(delta.x,-delta.z)/rad
  // Leave headroom for the spans and the upper faces of the two clock towers.
  if(this.downtown&&this.step>=1)
   pose.pitch=Math.atan2(delta.y,Math.hypot(delta.x,delta.z))/rad-4
  if(this.downtown&&this.step===0)pose.pitch=1
  n.jump(pose,t.place)
  this.messageUntil=0;this.lastLockCheck=-Infinity
 }
 lift(){
  if(!this.active||this.pending)return
  this.n.jump({...this.n.view(),mode:'fly',absolute:this.n.pos.y+55,pitch:-34},'')
 }
 private framed(p:T.Vector3,delta:T.Vector3,distance:number){
  const n=this.n
  if(n.tween||distance>this.target.reach||distance<2)return false
  if(this.waterfront&&this.step===2&&(Math.abs(n.pos.x+557)>19||n.pos.z< -1415||n.pos.z> -1230))return false
  if(this.waterfront&&this.step===1&&Math.abs(-.7222*(p.x+960.25)+.6917*(p.z+1454.4))>69)return false
  const v=p.clone().project(n.camera)
  if(v.z>1||v.z< -1||Math.abs(v.x)>.63||Math.abs(v.y)>.56)return false
  // Occlusion is measured along the subject ray, independent of the center
  // of the photograph. Leave room for the subject's own modeled envelope.
  const hit=n.cast(delta.normalize(),distance-this.target.slack,true)
  return !hit
 }
 update(now:number){
  if(!this.active||document.hidden)return
  this.elapsed=clamp((now-this.started)/1000,0,seconds)
  const minute=this.startMinute+35*this.elapsed/seconds
  this.hud.setTime(minute)
  const second=Math.ceil(seconds-this.elapsed)
  if(this.lastSecond!==second){
   $('countdown').textContent=second+'s · '+this.step+'/3'
   this.lastSecond=second
  }
  const clock=clockTime(minute)
  if($('photoTime').textContent!==clock)$('photoTime').textContent=clock
  if(now-this.lastLockCheck<70&&!this.pending)return
  this.lastLockCheck=now
  const n=this.n,p=this.focus(),v=p.clone().sub(n.pos),distance=v.length()
  $('bearing').style.transform='rotate('+(Math.atan2(v.x,-v.z)/rad-n.yaw)+'deg)'
  this.locked=this.framed(p,v,distance)
  $('finder').classList.toggle('locked',this.locked)
  const prompt=now<this.messageUntil?'Aim for green · Tap to guide':this.locked?'In frame · Take photo':n.tween?'On the way':Math.round(distance)+' m · Go to view'
  if(this.lastPrompt!==prompt){$('prompt').textContent=prompt;this.lastPrompt=prompt}
 }
 shutter(){
  if(!this.active||this.pending)return
  this.lastLockCheck=-Infinity
  this.update(performance.now())
  if(!this.locked){this.messageUntil=performance.now()+1450;return}
  this.pending=true
 }
 private capture(title:string):Frame{
  const n=this.n,c=document.createElement('canvas'),world=n.canvas
  // Sample the presented WebGL frame before its drawing buffer is discarded.
  const scale=Math.min(1,620/Math.max(world.width,world.height))
  c.width=Math.max(1,Math.round(world.width*scale));c.height=Math.max(1,Math.round(world.height*scale))
  c.getContext('2d')!.drawImage(world,0,0,c.width,c.height)
  return {image:c.toDataURL('image/jpeg',.9),point:n.view(),minute:Math.round(this.hud.light.minute),title,zoom:n.zoom}
 }
 afterRender(){
  if(!this.active||document.hidden)return
  if(this.pending){
   this.pending=false
   if(this.locked){
    this.photos.push(this.capture(this.target.title))
    if(this.step===3){this.finish();return}
    this.next()
   }
  }
  // An unsnapped outing still has a beginning, middle and end. Never
  // fabricate a match for the player or retain the images in local storage.
  const slot=this.automatic.length
  if(slot<3&&this.elapsed>=[1,44,87][slot]&&!this.n.tween)
   this.automatic.push(this.capture(this.waterfront?'Waterfront Sunset':'Downtown Sunrise'))
  if(this.elapsed>=seconds){
   const count=3-this.step
   for(let i=0;i<count;i++){
    const fallback=this.automatic[this.automatic.length-count+i]
    this.photos.push(fallback??this.capture('Brooklyn'))
   }
   this.finish()
  }
 }
 stop(){
  if(!this.active)return
  this.active=this.n.photoMode=false;this.pending=false
  this.releaseScene?.();this.releaseScene=undefined
  $('finder').hidden=true;this.hud.ui.classList.remove('shooting')
  this.n.clear();this.n.cancelTween()
  this.hud.endPhotos(this.previous,this.aligned)
  this.n.changed()
 }
 private finish(){
  this.stop()
  this.hud.show('contact')
 }
 sheet(area:HTMLElement){
  const strip=document.createElement('div')
  strip.className='photos'
  for(const f of this.photos){
   const item=document.createElement('figure'),img=document.createElement('img')
   img.alt=f.title;img.src=f.image
   const title=document.createElement('figcaption'),time=document.createElement('time')
   title.textContent=f.title;time.textContent=clockTime(f.minute)
   item.append(img,time,title);strip.append(item)
  }
  area.append(strip)
  area.insertAdjacentHTML('beforeend','<footer><button class="secondary" data-action="close">Keep Wandering</button><button class="accent" data-action="savePhotos">Save to Views</button></footer>')
 }
 save(){
  if(this.hud.panel!=='contact'||this.photos.length!==3)return
  const h=this.hud
  h.readSaved()
  h.saved.unshift(...this.photos.map(({point,title,minute,zoom})=>({
   title,minute,point,zoom,id:crypto.getRandomValues(new Uint32Array(4)).join('-'),
   sub:h.chart.district(point.x,point.z)+' · '+point.mode+' · '+clockTime(minute)
  })))
  h.store();h.close();h.notify(h.persistent?'Three views saved':'Three views saved for this session')
 }
}
