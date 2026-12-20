import {createElement,Check,Camera,ChevronDown,ChevronRight,Circle,Download,Film,Images,Play,Share,Sunset,Trash2} from 'lucide'
import type {Hud} from '../hud'
import {districts,subjects,type Subject} from './shots'
import {type Print,Roll,exportsFor,limit} from './roll'

export function icon(shape:typeof Camera,size=18){
 const el=createElement(shape)
 el.setAttribute('width',String(size));el.setAttribute('height',String(size))
 el.setAttribute('stroke-width','1.8');el.setAttribute('aria-hidden','true')
 return el.outerHTML
}
export const get=<E extends HTMLElement=HTMLElement>(root:HTMLElement,selector:string)=>root.querySelector<E>(selector)!
export type View=Hud['saved'][number]
export function actions(area:HTMLElement,p:Print,hud:Hud){
 const {format,share,download}=exportsFor(p)
 area.innerHTML=`<button data-photo="download" class="accent">${icon(Download,16)}Download ${format}</button>`
 get(area,'button').onclick=download
 if(share){
  area.insertAdjacentHTML('beforeend',`<button data-photo="share" class="secondary" title="Share" aria-label="Share">${icon(Share)}</button>`)
  get(area,'[data-photo=share]').onclick=async()=>{
   try{await share()}catch(e){
    if(!(e instanceof DOMException&&e.name==='AbortError'))hud.notify('Can’t share here. Download the file instead.')
   }
  }
 }
}

/** A preview belongs to one instance of the library sheet. Header actions,
 * Escape and visit links can all replace that sheet without a back click. */
function preview(area:HTMLElement,p:Print,hud:Hud,roll:Roll,back:()=>void){
 area.innerHTML=`<div class="printViewer">
  <div class="printInfo"><strong></strong><small></small></div>
  <div class="printMedia"></div>
  <div class="printTools"><button data-photo="back" class="plain" aria-label="Back to roll">${icon(Images)}</button>
   <div class="printExport"></div><button data-photo="delete" class="plain" aria-label="Delete from roll">${icon(Trash2)}</button>
  </div></div>`
 get(area,'strong').textContent=p.title
 get(area,'small').textContent=p.subtitle
 const wrap=get(area,'.printMedia')
 const url=URL.createObjectURL(p.file)
 let video:HTMLVideoElement|undefined
 if(p.file.type.startsWith('video/')){
  video=document.createElement('video')
  video.controls=true;video.playsInline=true;video.poster=p.poster;video.src=url
  video.setAttribute('aria-label',p.title);wrap.append(video)
 }else{
  const img=new Image()
  img.alt=p.title;wrap.append(img)
  if(p.file.type==='image/apng'&&hud.nav.reduced){
   img.src=p.poster
   wrap.insertAdjacentHTML('beforeend','<button class="pane">'+icon(Play)+'Play animation</button>')
   get(wrap,'button').onclick=()=>{img.src=url;get(wrap,'button').remove()}
  }else img.src=url
 }
 const cleanup=()=>{
  hud.dialog.removeEventListener('close',cleanup)
  observer.disconnect()
  if(video){video.pause();video.removeAttribute('src');video.load()}
  URL.revokeObjectURL(url)
 }
 const observer=new MutationObserver(()=>{if(!wrap.isConnected)cleanup()})
 observer.observe(hud.dialog,{childList:true,subtree:true})
 hud.dialog.addEventListener('close',cleanup)
 actions(get(area,'.printExport'),p,hud)
 get(area,'[data-photo=back]').onclick=back
 const remove=get(area,'[data-photo=delete]')
 remove.onclick=()=>{
  if(remove.textContent!=='Delete?'){
   remove.textContent='Delete?';remove.ariaLabel='Confirm deletion';return
  }
  void roll.change(p,true).then(()=>{
   if(!wrap.isConnected)return
   back()
   if(!roll.persistent)hud.notify('Removed for this session only')
  })
 }
 get(area,'[data-photo=back]').focus({preventScroll:true})
}

export function panel(area:HTMLElement,hud:Hud,roll:Roll,completed:Set<string>,
 camera:(s?:Subject)=>void,lapse:(v:View)=>void,chosen?:Print){
 const back=()=>panel(area,hud,roll,completed,camera,lapse)
 if(chosen){preview(area,chosen,hud,roll,back);return}
 hud.readSaved()
 const views=hud.saved.slice()
 const {x,z}=hud.nav.pos,local=hud.chart.district(x,z)
 const first=districts.find(d=>d.name===local)??districts[0]
 area.innerHTML=`<div class="list album">
  <div class="albumActions">
   <button data-photo="free" class="accent">${icon(Camera)}Free camera</button>
   <button data-photo="lapse" class="secondary" aria-expanded="false">${icon(Sunset)}Time-lapse</button>
  </div>
  <div class="albumLapse" hidden>
   <strong>Sun time-lapse</strong><p>Watch the light change from 7:30 AM to 6:30 PM in a six-second clip.</p>
   ${views.length?`<select aria-label="Saved view"></select><button class="primary" data-photo="record">${icon(Film)}Record time-lapse</button>`:
    '<button class="primary" data-action="bookmark">Save a view to get started</button>'}
  </div>
  <section class="filmstrip" aria-label="Recent captures" hidden></section>
  <div class="albumHeading"><h3>Neighborhood shots</h3><code>${completed.size} / ${subjects.length}</code></div>
  <div class="albumProgress" aria-hidden="true">${districts.map(d=>'<span>'+d.shots.map(s=>`<i class="${completed.has(s.id)?'done':''}"></i>`).join('')+'</span>').join('')}</div>
  <p>Pick a subject. Line it up until the frame turns green, then take the shot.</p>
  ${districts.map(d=>`<details${d===first?' open':''}>
   <summary><strong>${d.name}</strong><code>${d.shots.filter(s=>completed.has(s.id)).length} / 2</code>${icon(ChevronDown,16)}</summary>
   ${d.shots.map(s=>`<button data-shot="${s.id}" class="${completed.has(s.id)?'done':''}">
    ${completed.has(s.id)?icon(Check):icon(Circle,16)}<span><strong>${s.title}</strong><small>${s.hint}</small></span>${icon(ChevronRight,15)}
    </button>`).join('')}</details>`).join('')}
  <p class="albumWhere">The latest ${limit} captures stay in this browser. Download your favorites to keep them.</p>
 </div>`
 get(area,'[data-photo=free]').onclick=()=>camera()
 const toggle=get(area,'[data-photo=lapse]'),record=get(area,'.albumLapse')
 toggle.onclick=()=>{
  record.hidden=!record.hidden
  toggle.setAttribute('aria-expanded',String(!record.hidden))
  if(!record.hidden)record.scrollIntoView({block:'nearest'})
 }
 if(views.length){
  const select=get<HTMLSelectElement>(record,'select')
  for(const v of views)select.add(new Option(v.title+' · '+v.sub))
  get(record,'button').onclick=()=>lapse(views[select.selectedIndex])
 }
 for(const b of area.querySelectorAll<HTMLElement>('[data-shot]')){
  b.onclick=()=>camera(subjects.find(s=>s.id===b.dataset.shot))
 }
 const strip=get(area,'.filmstrip')
 void roll.ready.then(()=>{
  if(!strip.isConnected)return
  if(!roll.persistent)get(area,'.albumWhere').textContent='Session only. Download your favorites before leaving.'
  if(!roll.prints.length)return
  strip.hidden=false
  for(const p of roll.prints){
   const b=document.createElement('button'),img=new Image()
   b.dataset.photo='preview';b.ariaLabel='View '+p.title
   img.alt='';img.src=p.poster;b.append(img)
   if(p.file.type!=='image/png')b.insertAdjacentHTML('beforeend',icon(Play,14))
   b.onclick=()=>preview(area,p,hud,roll,back)
   strip.append(b)
  }
 })
}
