import {ArrowLeft,ArrowUp,ArrowUpRight,Check,ChevronDown,ChevronRight,Eye,Footprints,createElement} from 'lucide'
import {rad,touch} from './data'
import type {Hud} from './hud'
import {eye,type Shot} from './navigation'
import {buildingNotes} from './names'
import {catalogue,type FieldNote} from './fieldNotes/catalogue'
import {Markers} from './fieldNotes/markers'
import './fieldNotes.css'

const key='brooklyn.city.fieldnotes.v1'
const reach=5.5
const stamp='<svg class="fn-stamp" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9 22h14m-13 0v-7a6 6 0 0 1 12 0v7" stroke="currentColor" fill="none" stroke-linecap="round" stroke-width="2"/><path d="M13 20a3 3 0 0 1 6 0" fill="currentColor"/></svg>'
const icon=(glyph:typeof ArrowLeft,size=17)=>createElement(glyph,{width:size,height:size,'aria-hidden':'true'}).outerHTML
const distance=(note:FieldNote,x:number,z:number)=>Math.hypot(note.x-x,note.z-z)
const districts=[...new Set(catalogue.map(n=>n.district))]
const byId=new Map(catalogue.map(n=>[n.id,n]))

/** Uncollected stops start a short, straight walk. Only collected stops
 * offer the exact viewpoint. Both go through normal Places navigation. */
export function fieldView(n:FieldNote,found:boolean):Shot{
 const {x,z,yaw,pitch,approach}=n
 return found?{mode:'walk',h:eye,x,z,yaw,pitch}:
  {mode:'walk',h:eye,x:x-14*Math.sin(approach*rad),z:z+14*Math.cos(approach*rad),yaw:approach,pitch:-1}
}

export class FieldNotes{
 readonly group=new Markers()
 readonly total=catalogue.length
 get count(){return this.found.size}
 private found=new Set<string>()
 private persistent=true
 private prompt=document.createElement('button')
 private nearby?:FieldNote
 private pending?:FieldNote
 private fresh?:FieldNote
 private previous=''
 private lastX=Infinity
 private lastY=Infinity
 private lastZ=Infinity
 private get nav(){return this.hud.nav}

 constructor(private hud:Hud,private openPanel=()=>hud.handle('notes')){
  this.read()
  const b=this.prompt
  b.type='button';b.className='pane fn-prompt';b.hidden=true
  b.setAttribute('aria-keyshortcuts','N')
  hud.ui.querySelector('#hud')!.append(b)
  // WebKit can retarget a canvas tap to a just-revealed button.
  let pressed:FieldNote|undefined
  b.onpointerdown=()=>{pressed=this.nearby}
  b.onpointercancel=()=>{pressed=undefined}
  b.onclick=e=>{
   if(!e.detail||pressed===this.nearby)this.openNearby()
   pressed=undefined
  }
  addEventListener('keydown',e=>{
   if(e.code!=='KeyN'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement)return
   if(this.openNearby())e.preventDefault()
  })
 }
 private read(){
  if(!this.persistent)return
  try{
   const data=JSON.parse(localStorage.getItem(key)||'[]')
   if(Array.isArray(data))for(const id of data)if(byId.has(id))this.found.add(id)
  }catch(e){
   // A malformed record can be repaired on the next discovery.
   if(!(e instanceof SyntaxError))this.persistent=false
  }
 }
 private collect(n:FieldNote){
  this.read()
  if(this.found.has(n.id))return
  this.found.add(n.id)
  this.fresh=n
  if(this.persistent)try{localStorage.setItem(key,JSON.stringify([...this.found]))}
  catch{this.persistent=false}
 }
 private inactive(){
  const n=this.nav
  return n.mode!=='walk'||n.paused||n.photoMode||n.ride||n.tween||this.hud.hidden||this.hud.panel||document.hidden
 }
 private openNearby(){
  if(!this.nearby||this.prompt.hidden||this.inactive())return false
  if(!this.found.has(this.nearby.id)){
   // Keep the current street position and point down the walk.
   const delta=this.bearing(this.nearby)-this.nav.yaw
   this.nav.turn(delta*this.nav.zoom,(-1-this.nav.pitch)*this.nav.zoom)
   if(Math.cos(delta*rad)>.995)this.hud.notify(touch?'Push the stick up to walk':'Hold W to walk forward')
   this.nav.canvas.focus({preventScroll:true})
   return true
  }
  this.pending=this.nearby
  this.fresh=undefined
  this.openPanel()
  return true
 }
 private bearing(n:FieldNote){
  return Math.atan2(n.x-this.nav.pos.x,this.nav.pos.z-n.z)/rad
 }
 private scan(){
  const {x,y,z}=this.nav.pos
  if(this.lastX===x&&this.lastY===y&&this.lastZ===z)return
  this.lastX=x;this.lastY=y;this.lastZ=z
  let closest:FieldNote|undefined,range=17
  for(const n of catalogue){
   const d2=(n.x-x)**2+(n.z-z)**2
   if(d2>51*51)continue
   const floor=this.nav.floor(n.x,n.z),d=Math.sqrt(d2)
   // A bridge deck and the park below may share the same map position.
   if(Math.abs(floor+eye-y)>Math.max(2.4,d*.35))continue
   if(d<=reach&&!this.found.has(n.id))this.collect(n)
   const found=this.found.has(n.id)
   if(!found)this.group.place(n.id,n.x,floor,n.z,d)
   if(d<range&&(!found||d<=(n===this.fresh?10:reach))){range=d;closest=n}
  }
  this.group.finish()
  if(closest!==this.fresh)this.fresh=undefined
  this.nearby=closest
 }
 update(){
  const b=this.prompt
  if(this.inactive()){
   this.lastX=Infinity
   this.group.visible=false
   if(!b.hidden)b.hidden=true
   return
  }
  this.scan()
  const closest=this.nearby
  const uiBusy=closest&&(this.hud.inspected||this.nav.playing||this.hud.ui.querySelector(
   '#sunBar:not([hidden]),#speedMenu:not([hidden]),#boarding:not([hidden]),#note.show,#hint.show'))
  if(!closest||uiBusy){if(!b.hidden)b.hidden=true;return}
  const read=this.found.has(closest.id)
  const delta=this.bearing(closest)-this.nav.yaw
  const label=read?(closest===this.fresh?'Found':'Read'):Math.cos(delta*rad)>.98?'Walk ahead':'Face marker'
  const state=closest.id+read
  if(this.previous!==state){
   this.previous=state
   b.dataset.marker=closest.id
   b.setAttribute('aria-haspopup',read?'dialog':'false')
   b.innerHTML=stamp+'<span><small></small><strong></strong></span>'+
    (read?icon(ChevronRight):icon(ArrowUp))+(touch?'':'<kbd>N</kbd>')
   b.querySelector('strong')!.textContent=closest.place
   b.title=read?'Read field note':'Turn toward the brass marker'
  }
  const small=b.querySelector('small')!
  const caption=read?label+' · Field note':label+' · '+Math.round(distance(closest,this.nav.pos.x,this.nav.pos.z))+' m'
  if(small.textContent!==caption)small.textContent=caption
  if(!read)b.querySelector<SVGElement>('svg:nth-of-type(2)')!.style.transform='rotate('+delta+'deg)'
  if(b.hidden)b.hidden=false
 }
 private visit(n:FieldNote){
  const point=fieldView(n,this.found.has(n.id)),nav=this.nav
  if(!nav.fits(point.x,point.z,nav.floor(point.x,point.z)+eye,true)){
   this.hud.notify('That approach is blocked. Choose another marker.')
   return
  }
  this.hud.select({title:n.place,sub:n.district,point})
 }
 render(area:HTMLElement){
  this.read()
  const pending=this.pending
  this.pending=undefined
  const {x,z}=this.nav.pos
  const sorted=catalogue.slice().sort((a,b)=>distance(a,x,z)-distance(b,x,z))
  const first=sorted.find(n=>!this.found.has(n.id))
  const list=document.createElement('div')
  list.className='list fn-list'
  area.replaceChildren(list)
  const count=this.found.size
  list.innerHTML='<div class="fn-intro">'+stamp+'<h3>Stories found</h3><code>'+count+' / '+catalogue.length+'</code></div>'+
   '<div class="fn-progress"><i style="width:'+count/catalogue.length*100+'%"></i></div>'+
   '<p>'+(first?'Pick a starting point, then walk toward the brass marker to collect its story.':'All seven neighborhoods explored. Open any story to revisit its view.')+'</p>'+
   (this.persistent?'':'<p class="fn-status" role="status">Storage unavailable. Notes stay in this session.</p>')
  if(first){
   const next=document.createElement('button')
   next.className='fn-next';next.type='button'
   next.innerHTML=icon(Footprints,19)+'<span><small>Nearest new story</small><strong></strong></span>'+icon(ChevronRight)
   next.querySelector('strong')!.textContent=first.place
   next.onclick=()=>this.visit(first)
   list.append(next)
  }
  for(const district of districts){
   const notes=sorted.filter(n=>n.district===district)
   const total=notes.filter(n=>this.found.has(n.id)).length
   const group=document.createElement('details')
   group.dataset.district=district
   group.innerHTML='<summary>'+icon(ChevronDown,16)+'<span>'+district+'</span><code>'+total+' / '+notes.length+'</code>'+(total===notes.length?icon(Check):'')+'</summary>'
   for(const n of notes){
    const found=this.found.has(n.id)
    const row=document.createElement('button')
    row.type='button';row.className='fn-stop'
    row.dataset.fieldId=n.id;row.dataset.found=String(found)
    row.innerHTML=(found?icon(Check):icon(Footprints))+'<span><strong></strong><small></small></span>'+icon(ChevronRight,15)
    row.querySelector('strong')!.textContent=n.place
    row.querySelector('small')!.textContent=found?'Read · '+n.title:'Walk to marker'
    row.onclick=()=>found?this.story(n,list,row):this.visit(n)
    group.append(row)
   }
   list.append(group)
  }
  if(pending)this.story(pending,list)
 }
 private story(n:FieldNote,list:HTMLElement,from?:HTMLElement){
  const scroll=list.scrollTop
  list.hidden=true
  const page=document.createElement('article')
  page.className='list fn-story'
  const number=String(catalogue.indexOf(n)+1).padStart(2,'0')
  page.innerHTML='<button type="button" class="fn-back">'+icon(ArrowLeft)+'All field notes</button>'+
   '<div class="fn-page">'+stamp+'<code>'+n.district+' · '+number+'</code></div>'+
   '<h3 tabindex="-1"></h3><strong></strong><p></p>'+
   '<a target="_blank" rel="noopener noreferrer"></a>'+
   '<button type="button" class="accent fn-view">'+icon(Eye,19)+'See the view</button>'
  page.querySelector('h3')!.textContent=n.title
  page.querySelector('strong')!.textContent=n.place
  page.querySelector('p')!.textContent=n.story
  const link=page.querySelector('a')!
  link.href=n.url;link.append(n.source,createElement(ArrowUpRight,{width:15,height:15,'aria-hidden':'true'}))
  const view=page.querySelector<HTMLButtonElement>('.fn-view')!
  view.onclick=()=>this.visit(n)
  if(buildingNotes[n.place]){
   const tip=document.createElement('details')
   tip.innerHTML='<summary>What to look for</summary><p></p>'
   tip.querySelector('p')!.textContent=buildingNotes[n.place]
   view.after(tip)
  }
  page.querySelector<HTMLButtonElement>('.fn-back')!.onclick=()=>{
   page.remove();list.hidden=false;list.scrollTop=scroll
   ;(from??list.querySelector<HTMLElement>('button,summary'))?.focus({preventScroll:true})
  }
  list.after(page)
  page.querySelector('h3')!.focus({preventScroll:true})
 }
}
