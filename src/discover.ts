import {BookOpen,Camera,Check,ChevronRight,DoorOpen,History,createElement} from 'lucide'
import type {Hud} from './hud'
import type {InteriorId} from './interiors'
import {subjects} from './photography/shots'
import './discover.css'

const rooms:{id:InteriorId,building:string,title:string,detail:string}[]=[
 {id:'dime',building:'Dime Savings Bank',title:'Dime Savings Bank',detail:'Domed banking hall'},
 {id:'vault',building:'Brooklyn Bridge',title:'Brooklyn Bridge',detail:'Brick vaults of the anchorage'},
 {id:'bam',building:'Brooklyn Academy of Music',title:'BAM lobby',detail:'Ticket windows and mezzanine'},
 {id:'hanson',building:'Williamsburgh Savings Bank',title:'One Hanson Place',detail:'Williamsburgh Savings Bank'},
 {id:'carousel',building:'Jane’s Carousel',title:'Jane’s Carousel',detail:'Glass pavilion on the East River'}
]
const icon=(shape:typeof Camera,size=18)=>createElement(shape,{width:size,height:size,'stroke-width':1.8,'aria-hidden':'true'}).outerHTML

export class Discover{
 private visited=new Set<InteriorId>()
 private closeRoom?:()=>void
 get indoors(){return !!this.closeRoom}
 onChange=(_inside:boolean)=>{}
 constructor(private hud:Hud){}
 exit(){this.closeRoom?.()}
 identify(button:HTMLButtonElement,building:string){
  const room=rooms.find(r=>r.building===building)
  button.hidden=!room
  if(!room){delete button.dataset.action;return}
  button.dataset.action='enter-'+room.id
  button.ariaLabel='Enter '+room.title
 }
 render(area:HTMLElement){
  const {notes,historyLayers}=this.hud
  const row=(key:string,symbol:typeof Camera,title:string,detail:string,badge='')=>
   `<button data-action="${key}" class="discover-link">
     <span class="chip">${icon(symbol,20)}</span>
     <span><strong>${title}</strong><small>${detail}</small></span>
     ${badge?'<code>'+badge+'</code>':''}${icon(ChevronRight,16)}</button>`
  const active=historyLayers.group.children.filter(layer=>layer.visible).length
  area.innerHTML=`<div class="list discover-list">
   <div>
   ${row('notes',BookOpen,'Field notes','Find brass markers on foot',notes.count+' / '+notes.total)}
   ${row('photos',Camera,'Photo roll','Camera, time-lapse · '+subjects.length+' shots')}
   ${row('history',History,'History','Lost railways and Fulton Ferry',active?active+' on':'')}
   </div>
   <section aria-labelledby="inside-title">
    <div class="discover-head"><h3 id="inside-title">Walk inside</h3><code>${this.visited.size} / ${rooms.length} visited</code></div>
    ${rooms.map(r=>{
     const seen=this.visited.has(r.id)
     return `<button data-action="enter-${r.id}" class="discover-room" aria-haspopup="dialog" aria-label="Enter ${r.title}, ${r.detail}${seen?', visited':''}">
      <span><strong>${r.title}</strong><small>${r.detail}</small></span>
      ${seen?icon(Check,16):''}${icon(DoorOpen)}</button>`
    }).join('')}
   </section>
   <p>These interiors are interpretive models. Exit to return to the same view outside.</p></div>`
 }
 async enter(action:string){
  const h=this.hud,nav=h.nav,room=rooms.find(r=>action==='enter-'+r.id)
  if(!room||this.indoors||h.game.active||h.panel==='entering')return
  h.show('entering')
  const loading=h.dialog.querySelector<HTMLElement>('#content')!
  loading.innerHTML='<p role="status">Opening '+room.title+'…</p><button class="secondary" data-action="close">Cancel</button>'
  // Closing, following a place link or starting a new visit invalidates the
  // old loading sheet even if the module request is still in flight.
  const interiors=await import('./interiors').catch(()=>undefined)
  if(!h.dialog.open||!loading.isConnected)return
  h.close()
  if(!interiors){h.notify('Interior unavailable. Check your connection and reload.');return}
  const onExit=()=>{
   if(!this.closeRoom)return
   this.closeRoom=undefined
   nav.clear();nav.paused=false
   this.onChange(false)
   nav.canvas.focus({preventScroll:true})
   h.refresh()
  }
  try{this.closeRoom=interiors.openInterior(room.id,onExit)}
  catch{h.notify('This interior couldn’t open. Try again from Discover.');return}
  nav.paused=true
  this.onChange(true)
  this.visited.add(room.id)
 }
}
