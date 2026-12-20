import * as T from 'three'
import {createElement,Footprints,Send} from 'lucide'
import type {Hud} from './hud'
import {eye,shot} from './navigation'
import {pigment} from './history/drawing'
import {crossing} from './history/crossing'
import {elevated} from './history/elevated'
import './history.css'

const layers=[
 {
  id:'fulton',title:'Fulton Street El',year:'1940',place:'Elm Place',
  story:'When the downtown El closed in 1940, a florist hung a funeral wreath on a pillar outside his shop. Look for a wreath beneath the tracks.',
  walk:[-157,72,eye,57,14],fly:[-134,65,14,137,-15]
 },
 {
  id:'myrtle',title:'Myrtle Avenue El',year:'1950s',place:'Brooklyn Commons',
  story:'Conductors opened iron gates by hand at the ends of these wooden cars. The last trains between Bridge–Jay and Broadway ran in 1969.',
  walk:[-209,-312,eye,254,15],fly:[-222,-316,15,242,-18]
 },
 {
  id:'ferry',title:'Fulton Ferry',year:'1860s',place:'Fulton Ferry Landing',
  story:'Before the Brooklyn Bridge, a steam ferry linked two Fulton Streets across the East River. With a rudder at each end, the boat could head back without turning around.',
  walk:[-1081,-1407,eye,226,4],fly:[-1135,-1356,26,52,-19]
 }
] as const
type Layer=typeof layers[number]
type Key=Layer['id']
const icon=(shape:typeof Footprints)=>createElement(shape,{width:16,height:16,'aria-hidden':'true'}).outerHTML
const engraving=(id:Key)=>`<svg width="52" height="34" viewBox="0 0 52 34" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${id==='ferry'?
 '<path d="M2 22h48l-4 5H6zM8 22V12h36v10M6 12h40M12 12V7h7v5m14 0V7h7v5M23 12l-1-10h5l-1 10M5 30q4-2 8 0t8 0 8 0 8 0 8 0M12 16v3m4-3v3m20-3v3m4-3v3"/><circle cx="26" cy="21" r="5.8" fill="#172126"/><path d="m22 17 8 8m0-8-8 8m4-10v12m-6-6h12"/>':
 '<path d="M3 20h46M3 24h46M7 24v8m38-8v8M7 30l7-6m31 6-7-6M6 20V7h40v13M4 7h44l-3-3h-6l-2-2H15l-2 2H7zM6 15h40M10 7v8m32-8v8M13 10v2m4-2v2m4-2v2m5-2v2m5-2v2m4-2v2m4-2v2M7 20l4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 3-3"/>'}</svg>`

/** Optional, session-only overlays. No camera controls outside the sheet.
 * Mesh layer 2 keeps the stills out of shadow maps and reflection caches. */
export class HistoryLayers{
 readonly group=new T.Group()
 private selected=new Set<Key>()
 private models=new Map<Key,T.Group>()
 private material?:T.ShaderMaterial
 private dirty=false
 get active(){return this.selected.size>0}
 constructor(private hud:Hud){
  this.group.name='Historic reconstructions'
  this.group.visible=false
 }
 private set(layer:Layer,on:boolean){
  const {id}=layer
  if(this.selected.has(id)===on)return
  const {nav,light}=this.hud
  let model=this.models.get(id)
  if(!model){
   const ink=this.material??=pigment(light.uniforms)
   model=id==='ferry'?crossing(ink):elevated(id==='myrtle',nav.streets.heights,ink)
   model.name=layer.title
   this.models.set(id,model)
   this.group.add(model)
  }
  if(on)this.selected.add(id)
  else this.selected.delete(id)
  model.visible=on
  this.dirty=true
 }
 private visit(layer:Layer,mode:'walk'|'fly'){
  const point=shot([...layer[mode]]),{nav}=this.hud
  if(layer.id==='ferry'&&mode==='walk')point.widePortrait=true
  if(!nav.fits(point.x,point.z,nav.floor(point.x,point.z)+point.h,mode==='walk')){
   this.hud.notify('This viewpoint is blocked. Try the other view.')
   return
  }
  this.set(layer,true)
  this.hud.select({title:layer.title,sub:layer.place,point})
 }
 render(area:HTMLElement){
  const list=document.createElement('div')
  list.className='list history-list'
  list.innerHTML=`<div class="history-intro"><p>Approximate reconstructions over today’s city. Visit a view to turn its layer on.</p>
   <button type="button" data-history-off>All off</button></div>`
  const all=list.querySelector('button')!
  const refresh=()=>{
   all.disabled=!this.active
   for(const button of list.querySelectorAll<HTMLButtonElement>('[data-history-toggle]')){
    const on=this.selected.has(button.dataset.historyToggle as Key)
    button.setAttribute('aria-checked',String(on))
    button.textContent=on?'On':'Off'
   }
  }
  all.onclick=()=>{for(const layer of layers)this.set(layer,false);refresh()}
  for(const layer of layers){
   const row=document.createElement('article')
   row.dataset.history=layer.id
   row.innerHTML=`
    <div class="history-head">${engraving(layer.id)}
     <div><small>${layer.year}</small><h3>${layer.title}</h3></div>
     <button type="button" role="switch" aria-label="Show ${layer.title}" data-history-toggle="${layer.id}"></button></div>
    <p>${layer.story}</p>
    <div class="history-views">
     <button type="button" data-history-view="walk" aria-label="Walk at ${layer.place}">${icon(Footprints)}${layer.id==='ferry'?'Landing':'Street view'}</button>
     <button type="button" data-history-view="fly" aria-label="Fly above ${layer.title}">${icon(Send)}From above</button>
    </div>`
   row.querySelector('button')!.onclick=()=>{this.set(layer,!this.selected.has(layer.id));refresh()}
   for(const mode of ['walk','fly'] as const){
    row.querySelector<HTMLButtonElement>('[data-history-view='+mode+']')!.onclick=()=>this.visit(layer,mode)
   }
   list.append(row)
  }
  refresh()
  area.replaceChildren(list)
 }
 /** True for one frame after a change, including when the final layer turns off. */
 update(_now:number){
  const redraw=this.dirty
  this.dirty=false
  const {nav,game}=this.hud
  const show=this.active&&!game?.active
  const changed=show!==this.group.visible
  if(changed){
   this.group.visible=show
   if(show)nav.camera.layers.enable(2)
   else nav.camera.layers.disable(2)
  }
  if(show)for(const model of this.models.values()){
   if(!model.visible)continue
   for(const mesh of model.children as T.Mesh[]){
    const {center,radius}=mesh.geometry.boundingSphere!
    mesh.visible=center.distanceToSquared(nav.pos)<(radius+mesh.userData.reach)**2
   }
  }
  return redraw||changed
 }
}
