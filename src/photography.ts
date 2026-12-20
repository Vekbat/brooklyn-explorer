import {Camera,ChevronLeft,Crosshair,Grid3X3,Images,Minus,Plus,Sun,X} from 'lucide'
import {touch} from './data'
import type {Hud} from './hud'
import {clockTime,firstMinute,lastMinute} from './light'
import {Lapse,copy,surface} from './photography/lapse'
import {actions,get,icon,panel,type View} from './photography/panel'
import {print,Roll,type Print} from './photography/roll'
import {direction,guide,nearby,subjects,type Subject} from './photography/shots'
import './photography.css'

const key='brooklyn.city.shots.v1'
const duration=6000
const keys=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyC','ShiftLeft','ShiftRight',
 'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Minus','Equal'])
function control(action:string,label:string,glyph:typeof Camera){
 return `<button data-photo="${action}" aria-label="${label}" title="${label}">${icon(glyph,20)}</button>`
}
function caption(el:HTMLElement,text:string){if(el.textContent!==text)el.textContent=text}

export class Photography{
 private album?:Roll
 private completed=new Set<string>()
 private preview?:Print
 private subject?:Subject
 private restore?:()=>void
 private overlay?:HTMLElement
 private recording?:{clip:Lapse,title:string,start:number,progress:number,finishing:boolean}
 private pending=false
 private processing=false
 private lastCheck=-Infinity
 private locked?:Subject
 private grid=false
 private get nav(){return this.hud.nav}
 get active(){return !!this.restore}
 constructor(private hud:Hud){
  window.addEventListener('keydown',e=>{
   if(!this.active||e.metaKey||e.ctrlKey||e.altKey)return
   const input=e.target instanceof HTMLInputElement
   if(!this.recording&&!input&&keys.has(e.code))return
   e.stopImmediatePropagation()
   if(e.key==='Escape'){e.preventDefault();this.stop();return}
   if(!this.recording&&!(e.target instanceof HTMLButtonElement)&&!input&&
    (e.code==='Space'||e.code==='Enter')){
    e.preventDefault()
    if(!e.repeat)this.shutter()
   }
  },true)
  // A short tap when composing in Fly shouldn't turn into a landing.
  this.nav.canvas.addEventListener('pointerup',e=>{
   const p=this.nav.canvasPointers.get(e.pointerId)
   if(this.active&&p)p.multi=true
  },true)
  this.nav.canvas.addEventListener('pointerdown',()=>{
   if(this.overlay&&!this.recording)get(this.overlay,'.cameraExports').hidden=true
  })
  const cancel=()=>this.stop()
  window.addEventListener('hashchange',cancel,true)
  window.addEventListener('pagehide',cancel)
  window.addEventListener('blur',cancel)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
  this.nav.canvas.addEventListener('webglcontextlost',cancel)
  window.addEventListener('resize',()=>{
   if(!this.recording)return
   this.stop()
   this.hud.notify('Recording cancelled after resize')
  })
 }
 private readChecks(){
  try{
   const ids=JSON.parse(localStorage.getItem(key)||'[]')
   if(Array.isArray(ids))for(const s of subjects)if(ids.includes(s.id))this.completed.add(s.id)
  }catch{/* Session-only progress. */}
 }
 render(area:HTMLElement){
  this.readChecks()
  const selected=this.preview
  this.preview=undefined
  panel(area,this.hud,this.album??=new Roll(),this.completed,s=>this.camera(s),v=>this.record(v),selected)
 }
 private library(selected?:Print){
  this.stop()
  this.preview=selected
  this.hud.handle('photos')
 }
 private begin(){
  const h=this.hud,n=this.nav
  if(this.active||h.game.active)return
  if(n.ride){h.notify('Disembark first to use the camera');return}
  const pose=n.view(),pivot=n.pivot.clone()
  const state={mode:n.mode,yaw:n.yaw,pitch:n.pitch,radius:n.radius,zoom:n.zoom,
   tween:n.tween,trail:n.trail,playing:n.playing,freeLook:n.freeLook,detour:n.detour}
  const {label,labelX,labelZ}=n,{minute,aligned}=h.light
  const hidden=h.hidden,nyc=h.ui.querySelector('[data-action=nyc]')?.getAttribute('aria-pressed')==='true'
  h.close()
  if(hidden)h.handle('hide')
  h.beginPhotos()
  n.tween=undefined;n.trail=undefined;n.detour=n.playing=n.freeLook=false
  n.photoMode=true
  if(n.mode==='orbit')n.mode='fly'
  n.changed()
  this.restore=()=>{
   n.clear()
   n.photoMode=false;n.paused=!!h.panel
   // Restore even an in-progress flight, orbit anchor or route exactly.
   n.pos.set(pose.x,pose.absolute!,pose.z)
   Object.assign(n,state)
   n.pivot.copy(pivot)
   n.setLabel(label,labelX,labelZ,pose.widePortrait)
   n.lens();n.sync()
   h.endPhotos(minute,aligned)
   if(nyc)h.handle('nyc')
   if(hidden&&!h.hidden&&!h.panel)h.handle('hide')
   n.changed()
   if(!h.panel)n.canvas.focus({preventScroll:true})
  }
  h.ui.classList.add('composing')
  const root=this.overlay=document.createElement('section')
  root.id='cameraView'
  root.ariaLabel='Photography'
  h.ui.append(root)
  return root
 }
 stop(){
  const restore=this.restore
  if(!restore)return
  this.restore=undefined
  this.recording?.clip.cancel()
  this.recording=undefined
  this.pending=this.processing=false
  this.locked=this.subject=undefined
  this.overlay?.remove();this.overlay=undefined
  this.hud.ui.classList.remove('composing','recording')
  restore()
 }
 private camera(subject?:Subject){
  const root=this.begin()
  if(!root)return
  const n=this.nav,h=this.hud
  this.subject=subject
  if(subject)n.jump(subject.station.point,subject.station.title,true)
  root.innerHTML=`
   <div class="cameraFrame" aria-hidden="true">
    <div class="frameGrid"></div>
    <div class="focusTarget"><i></i><i></i><i></i><i></i></div>
   </div>
   <div class="cameraTitle pane">
    ${control('album','Photo roll',ChevronLeft)}
    <div><strong></strong><small></small></div>
    ${subject?control('guide','Frame this subject',Crosshair):''}
    ${control('grid','Rule of thirds',Grid3X3)}${control('exit','Exit camera',X)}
   </div>
   <div class="cameraDock">
    <div class="cameraExports pane" hidden><button data-photo="last" aria-label="Review latest photo"></button><div class="printExport"></div></div>
    <div class="cameraLight pane" hidden>${icon(Sun,15)}<input type="range" aria-label="Photo time" min="${firstMinute}" max="${lastMinute}" step="1"></div>
    <output class="cameraInfo" aria-live="off"></output>
    <div class="cameraTools pane">
     ${control('light','Adjust sunlight',Sun)}${control('minus','Zoom out',Minus)}
     <button data-photo="snap" title="Take photo (Space)" aria-label="Take photo"></button>
     ${control('plus','Zoom in',Plus)}${control('roll','Open photo roll',Images)}
    </div>
   </div>`
  const grid=get(root,'[data-photo=grid]')
  const showGrid=()=>{
   grid.setAttribute('aria-pressed',String(this.grid))
   get(root,'.frameGrid').hidden=!this.grid
  }
  showGrid()
  const slider=get<HTMLInputElement>(root,'input')
  slider.value=String(Math.round(h.light.minute))
  slider.onpointerdown=()=>{h.light.scrubbing=true}
  slider.oninput=()=>{h.setTime(slider.valueAsNumber)}
  slider.onchange=slider.onpointerup=slider.onpointercancel=slider.onlostpointercapture=()=>{h.light.scrubbing=false}
  const bar=get(root,'.cameraLight')
  const light=get(root,'[data-photo=light]')
  light.setAttribute('aria-expanded','false')
  root.addEventListener('click',e=>{
   const b=(e.target as Element).closest('button')
   if(!b)return
   if(e.detail)b.blur()
   switch(b.dataset.photo){
    case 'album':case 'roll':this.library();break
    case 'exit':this.stop();break
    case 'grid':this.grid=!this.grid;showGrid();break
    case 'light':
     bar.hidden=!bar.hidden
     light.setAttribute('aria-expanded',String(!bar.hidden))
     get(root,'.cameraExports').hidden=true
     break
    case 'plus':case 'minus':n.dolly(b.dataset.photo==='plus'?1.22:1/1.22);break
    case 'guide':
     if(subject){n.clear();guide(n,subject);this.lastCheck=-Infinity}
     break
    case 'snap':this.shutter();break
   }
  })
  this.lastCheck=-Infinity
  this.update(performance.now())
 }
 private shutter(){
  if(this.pending||this.processing)return
  this.pending=true
  // Request a fresh frame even at rest with reduced motion enabled.
  this.hud.light.dirty=true
 }
 private compose(){
  const root=this.overlay!,n=this.nav
  const s=this.subject??subjects.find(p=>nearby(n,p)&&!direction(n,p))
  const hint=s?direction(n,s):''
  this.locked=s&&!hint?s:undefined
  root.classList.toggle('inFrame',!!this.locked)
  const target=get(root,'.focusTarget')
  target.hidden=!s
  if(s)target.style.top=(50-50*s.vertical)+'%'
  caption(get(root,'strong'),s?.title??'Free camera')
  caption(get(root,'small'),this.processing?'Developing…':s?
   hint||(this.completed.has(s.id)?'Shot collected':'In frame · Take photo'):
   touch?'Drag to look · Pinch to zoom':'Drag to look · WASD to move')
  const time=clockTime(this.hud.light.minute)
  caption(get(root,'.cameraInfo'),time+'   /   '+n.zoom.toFixed(2)+'×')
  get(root,'input').setAttribute('aria-valuetext',time)
 }
 private capture(){
  const root=this.overlay!,n=this.nav,world=n.canvas
  this.pending=false;this.processing=true
  const s=this.locked
  const {x,z}=n.pos,title=s?.title??this.hud.currentName
  const subtitle=this.hud.chart.district(x,z)+' · '+clockTime(this.hud.light.minute)
  const thumb=surface(world,320)
  copy(thumb,world)
  const poster=thumb.toDataURL('image/jpeg',.86)
  world.toBlob(blob=>{
   if(this.overlay!==root)return
   this.processing=false
   if(!blob){this.hud.notify('Couldn’t save this frame. Try again.');return}
   let persistent=true
   if(s){
    this.readChecks()
    this.completed.add(s.id)
    try{localStorage.setItem(key,JSON.stringify([...this.completed]))}catch{persistent=false}
   }
   const p=print(title,subtitle,poster,blob)
   const album=this.album!
   void album.change(p).then(()=>{
    if(this.overlay===root&&(!album.persistent||!persistent))this.hud.notify('Session only · Download to keep')
   })
   get(root,'.cameraLight').hidden=true
   get(root,'[data-photo=light]').setAttribute('aria-expanded','false')
   const tray=get(root,'.cameraExports')
   tray.hidden=false
   const last=get(tray,'[data-photo=last]'),img=new Image()
   img.src=poster;img.alt=title
   last.replaceChildren(img)
   last.onclick=()=>this.library(p)
   actions(get(tray,'.printExport'),p,this.hud)
   this.lastCheck=-Infinity
  },'image/png')
 }
 private record(v:View){
  const root=this.begin()
  if(!root)return
  const h=this.hud,n=this.nav,p=v.point
  const legacy=p.mode==='walk'&&!n.validLand(p.x,p.z,p.absolute)
  if(!n.jump(legacy?{...p,mode:'fly'}:p,v.title,true)){
   this.stop();h.notify('This view is no longer available');return
  }
  n.zoom=v.zoom??1;n.lens();n.recover()
  n.paused=true;h.light.scrubbing=true;h.setTime(firstMinute)
  h.ui.classList.add('recording')
  root.innerHTML=`<div class="cameraTitle pane"><div><strong></strong><small role="status">Preparing the light…</small></div>
   <button data-photo="cancel">Cancel</button><progress max="1" value="0" aria-label="Recording"></progress></div>`
  get(root,'strong').textContent=v.title
  get(root,'button').onclick=()=>this.library()
  if(n.reduced)root.classList.add('still')
  this.recording={clip:new Lapse(n.canvas),title:v.title,start:performance.now()+650,progress:0,finishing:false}
 }
 update(now:number){
  if(!this.active)return
  if(this.hud.panel||document.hidden){this.stop();return}
  const r=this.recording
  if(r){
   if(r.finishing||now<r.start)return
   r.progress=Math.min(1,(now-r.start)/duration)
   const minute=firstMinute+(lastMinute-firstMinute)*r.progress
   this.hud.setTime(minute)
   get<HTMLProgressElement>(this.overlay!,'progress').value=r.progress
   caption(get(this.overlay!,'small'),clockTime(minute)+' · Recording')
  }else if(this.pending||now-this.lastCheck>=60){
   this.lastCheck=now
   this.compose()
  }
 }
 afterRender(){
  if(!this.active||document.hidden)return
  try{
   if(this.pending)this.capture()
   const r=this.recording
   if(!r||r.finishing)return
   const now=performance.now(),root=this.overlay!
   // On reduced motion, hold a sharp still over the changing world. Only
   // the timestamp advances until the viewer deliberately plays the movie.
   root.classList.toggle('still',this.nav.reduced)
   if(this.nav.reduced&&!root.querySelector('canvas')){
    const poster=surface(this.nav.canvas,1280)
    copy(poster,this.nav.canvas)
    root.prepend(poster)
   }
   if(now<r.start)return
   r.clip.frame(this.nav.canvas,r.progress)
   if(r.progress<1||now-r.start<duration+300)return
   r.finishing=true
   caption(get(root,'small'),'Finishing time-lapse…')
   void r.clip.finish().then(file=>{
    if(!file||this.recording!==r)return
    const p=print(r.title,'Sun time-lapse · 7:30 AM – 6:30 PM',r.clip.poster,file)
    void this.album!.change(p)
    this.library(p)
   }).catch(()=>{if(this.recording===r)this.failed()})
  }catch{this.failed()}
 }
 private failed(){
  this.stop()
  this.hud.notify('Couldn’t capture this view. Try again.')
 }
}
