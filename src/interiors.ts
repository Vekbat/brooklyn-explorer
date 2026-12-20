// Import this module only on explicit entry. Nothing allocates a context on import.
import * as T from 'three'
import {Room} from './interiors/room'
import {dime,hanson} from './interiors/banks'
import {bam,vault} from './interiors/halls'
import {carousel} from './interiors/carousel'
import './interiors.css'

const rooms={
 dime:['Dime Savings Bank',dime],
 vault:['Brooklyn Bridge anchorage',vault],
 bam:['BAM lobby',bam],
 hanson:['One Hanson Place',hanson],
 carousel:['Jane’s Carousel',carousel]
} as const
export type InteriorId=keyof typeof rooms
const moves=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']
const clamp=T.MathUtils.clamp

/** Both the returned close function and the dialog controls call onExit exactly once. */
export function openInterior(id:InteriorId,onExit:()=>void):()=>void{
 const [title,build]=rooms[id]
 const dialog=document.createElement('dialog')
 dialog.className='interior';dialog.dataset.interior=id
 dialog.setAttribute('aria-labelledby','interior-title')
 dialog.setAttribute('aria-describedby','interior-hint')
 dialog.innerHTML=`<canvas aria-label="Walk through ${title}. Drag or use arrow keys to look around. Use WASD to walk." tabindex="0" autofocus></canvas>
  <div class="interior-name pane"><small>Interpretive reconstruction</small><strong id="interior-title">${title}</strong></div>
  <button type="button" class="interior-exit accent" aria-label="Exit ${title}">
   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H4V3h5M10 12h11m-5-5 5 5-5 5"/></svg>Exit
  </button>
  <div class="interior-stick" aria-hidden="true"><i></i></div>
  <div id="interior-hint" class="pane"><span><b>WASD</b> walk</span><span>Drag to look</span><span><b>Esc</b> exit</span></div>`
 const canvas=dialog.querySelector('canvas')!,stick=dialog.querySelector<HTMLElement>('.interior-stick')!
 const knob=stick.querySelector('i')!
 const touch=navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches
 if(touch){
  dialog.classList.add('with-stick')
  dialog.querySelector('#interior-hint')!.innerHTML='<span>Stick to walk</span><span>Drag to look</span>'
 }
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
 const room=new Room(),camera=room.camera,keys=new Set<string>()
 const controller=new AbortController(),{signal}=controller
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let closed=false,raf=0,last=0,look=-1,pad=-1,px=0,py=0,sx=0,sy=0
 function close(){
  if(closed)return
  closed=true
  controller.abort()
  cancelAnimationFrame(raf)
  canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null
  stick.onpointerdown=stick.onpointermove=stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=null
  dialog.close();dialog.remove()
  room.dispose();renderer.dispose();renderer.forceContextLoss()
  canvas.width=canvas.height=1
  onExit()
 }
 try{
  const start=build(room)
  room.finish()
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.needsUpdate=true
  camera.position.set(start.x,1.68,start.z)
  let yaw=start.yaw,pitch=start.pitch
  const enabled=(key:string)=>Number(keys.has(key))
  function turn(dx:number,dy:number){
   yaw-=dx
   pitch=clamp(pitch+dy,-1.44,1.5)
  }
  function schedule(){
   if(!closed&&!raf&&!document.hidden)raf=requestAnimationFrame(frame)
  }
  function frame(now:number){
   raf=0
   if(closed||document.hidden)return
   const dt=last?clamp((now-last)*.001,0,.066):1/60
   last=now
   turn((enabled('ArrowRight')-enabled('ArrowLeft'))*dt*1.45,(enabled('ArrowUp')-enabled('ArrowDown'))*dt*1.12)
   const right=enabled('KeyD')-enabled('KeyA')+sx,forward=enabled('KeyW')-enabled('KeyS')-sy
   const step=dt*3.25/Math.max(1,Math.hypot(right,forward)),p=camera.position
   const x=p.x+(right*Math.cos(yaw)-forward*Math.sin(yaw))*step
   const z=p.z-(right*Math.sin(yaw)+forward*Math.cos(yaw))*step
   if(!room.barriers.some(hit=>hit(x,p.z)))p.x=x
   if(!room.barriers.some(hit=>hit(p.x,z)))p.z=z
   p.y=1.68+room.height(p.x,p.z)
   camera.rotation.set(pitch,yaw,0,'YXZ')
   const spin=room.moving.parent&&!reduce.matches
   if(spin)room.moving.rotation.y+=dt*.102
   renderer.render(room.scene,camera)
   if(spin||keys.size||sx||sy)schedule()
   else last=0
  }
  function resetPad(){
   pad=-1;sx=sy=0
   knob.style.transform=''
  }
  function reset(){
   resetPad();look=-1;keys.clear();last=0
  }
  function resize(){
   reset()
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   camera.aspect=w/h
   camera.fov=clamp(65+(1.4-camera.aspect)*22,62,88)
   camera.updateProjectionMatrix()
   renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2200000/(w*h))))
   renderer.setSize(w,h,false)
   schedule()
  }
  function key(e:KeyboardEvent){
   e.stopImmediatePropagation()
   if(e.type==='keyup')keys.delete(e.code)
   if(e.altKey||e.ctrlKey||e.metaKey)return
   if(e.code==='Escape'||e.key==='Escape'){
    e.preventDefault()
    if(e.type==='keydown')close()
   }else if(moves.includes(e.code)){
    e.preventDefault()
    if(e.type==='keydown')keys.add(e.code)
    schedule()
   }
  }
  for(const name of ['keydown','keyup'] as const)window.addEventListener(name,key,{capture:true,signal})
  window.addEventListener('blur',reset,{signal})
  window.addEventListener('resize',resize,{signal})
  window.addEventListener('pagehide',reset,{signal})
  window.addEventListener('pageshow',resize,{signal})
  document.addEventListener('visibilitychange',()=>{
   reset();cancelAnimationFrame(raf);raf=0;schedule()
  },{signal})
  reduce.addEventListener('change',()=>{last=0;schedule()},{signal})
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()},{signal})
  dialog.addEventListener('close',close,{signal})
  dialog.querySelector('button')!.addEventListener('click',close,{signal})
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();close()},{signal})
  canvas.onpointerdown=e=>{
   if(look!==-1||e.button!==0)return
   look=e.pointerId;px=e.clientX;py=e.clientY
   if(e.isTrusted)canvas.setPointerCapture(look)
  }
  canvas.onpointermove=e=>{
   if(e.pointerId!==look)return
   const speed=e.pointerType==='touch'?.0045:.0027
   turn((e.clientX-px)*speed,(py-e.clientY)*speed)
   px=e.clientX;py=e.clientY
   schedule()
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(look===e.pointerId)look=-1}
  function steer(e:PointerEvent){
   if(e.pointerId!==pad)return
   const b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2
   const scale=Math.max(b.width*.32,Math.hypot(x,y))
   sx=x/scale;sy=y/scale
   knob.style.transform='translate('+sx*b.width*.29+'px,'+sy*b.height*.29+'px)'
   schedule()
  }
  stick.onpointerdown=e=>{
   if(pad!==-1)return
   pad=e.pointerId
   if(e.isTrusted)stick.setPointerCapture(pad)
   steer(e)
  }
  stick.onpointermove=steer
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(pad===e.pointerId)resetPad()}
  document.body.append(dialog)
  dialog.showModal()
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  resize()
  return close
 }catch(error){
  close()
  throw error
 }
}
