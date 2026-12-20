import {route as southRoute,routeTitle as southTitle} from './southWilliamsburg'
import {route as northRoute,routeTitle as northTitle} from './northWilliamsburg'
import {northWalks} from './north'
import {CitySound} from './sound'
import {Discover} from './discover'
import type {FieldNotes} from './fieldNotes'
import type {Photography} from './photography'
import type {HistoryLayers} from './history'
import type {WeatherMode} from './weather'
import type {LastLight} from './lastLight'
import {type Lighting,clockTime,defaultMinute,firstMinute,lastMinute,fultonBearing} from './light'
import {identify,buildingNotes} from './names'
import {createElement,Volume2,VolumeX,Camera,Building2,ChevronDown,ChevronUp,ChevronRight,ArrowLeft,ArrowUpRight,Search,Plus,Minus,Play,Pause,Info,SquareArrowOutUpRight,Bookmark,BookmarkPlus,Maximize2,Minimize,RotateCcw,X,Footprints,Send,Orbit,Map,MapPin,EyeOff,Eye,Navigation2,Sun,LocateFixed,MousePointer2,ArrowUp,ArrowDown,Route,Undo2,Trash2,Keyboard,Check,HelpCircle} from 'lucide'
import {touch,clamp} from './data'
import {Navigation,Shot,destinations,Mode} from './navigation'
import {Chart,normalize,titleCase} from './chart'
type Symbol=typeof Bookmark
type Stop={id?:string,title:string,point:Shot,sub:string,zoom?:number,minute?:number,aligned?:boolean}
type Panel='contact'|'places'|'saved'|'routes'|'discover'|'notes'|'photos'|'history'|'entering'|'map'|'help'|'credits'|'bookmark'|'recover'
const tabs=['places','routes','saved','discover']
const glyph=(item:Symbol,size=20)=>{
 const el=createElement(item)
 el.setAttribute('width',''+size);el.setAttribute('height',''+size)
 el.setAttribute('stroke-width','1.8')
 el.setAttribute('aria-hidden','true')
 return el.outerHTML
}
const button=(action:string,label:string,icon:Symbol,cls='',content='',size=20)=>
 '<button type="button" data-action="'+action+'" title="'+label+'" aria-label="'+label+'" class="'+cls+'">'+glyph(icon,size)+content+'</button>'
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const icons={walk:Footprints,fly:Send,orbit:Orbit}
const key='brooklyn.city.views.v1'
// Older viewers discard a bookmark outside the original daylight window.
// Keep a valid dusk fallback on disk and the exact minute in the current HUD.
const legacyDusk=985
const speeds=[.5,1,2,4]
const clean=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const markup=(a:string[])=>a.join('')
const byPlace=(j:string)=>destinations.find(p=>p.title===j)!
const flight=[
 [-1078,-1070,142],[-996,-1260,127],[-857,-1453,139],[-721,-1538,155],[-524,-1600,160],[-308,-1630,146],[-90,-1644,143],
 [85,-1594,149],[199,-1472,145],[242,-1318,154],[211,-1186,170],[115,-1010,185],[28,-855,177],[-56,-709,171],[-187,-631,182],[-341,-641,176],[-527,-778,166],[-645,-908,177],[-749,-998,165]
]
const labels=[
 ['DeKalb Avenue','City Point to Fort Greene Park'],
 ['Fulton Mall & Borough Hall','City Point to the Promenade'],
 ['Brownstone streets','Downtown through Boerum Hill to Cobble Hill'],
 ['East River flight','Fulton Ferry, DUMBO, Vinegar Hill & Bridge Plaza'],
 ['To Williamsburg','Fort Greene Park to Bedford Avenue via Domino Park'],
 ['Back to Fort Greene','Bedford Avenue to the monument via Clymer Street'],
 ['The Bedford loop','Kent Gate, the BQE underpass, Flushing Avenue and Bedford Avenue'],
 ['Clinton Hill to the Yard','Fulton Street via Clinton Avenue, Pratt and Myrtle Plaza'],
 ['Through the Navy Yard','Hudson Avenue to Kent Gate via Navy Street and the working waterfront'],
 [southTitle,'From the Bedford loop across the BQE to the elevated tracks at Lorimer Street'],
 [northTitle,'From North 7th Street through the waterfront parks and under Meeker Avenue']
]
const pretty=(v:number)=>v.toLocaleString('en-US',{maximumFractionDigits:0})
const steps=(n:number)=>(n/1000).toFixed(1)+' km'
const question='How to explore'
export class Hud{
 sound=new CitySound()
 discover=new Discover(this)
 game!:LastLight
 photos!:Photography
 notes!:FieldNotes
 historyLayers!:HistoryLayers
 ui=$('ui')
 dialog:HTMLDialogElement
 panel?:Panel
 toast=0
 whatTimer=0
 inspected?:Shot
 private target?:{name:string,x:number,z:number,y:number,roof:number}
 private pointer?:{x:number,y:number}
 private aimTime=0
 private fadeTimer=0
 private passive=false
 private nycTime=false
 private lastNYC=-Infinity
 private clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
 hidden=false
 places:Stop[]=destinations
 saved:Stop[]=[]
 page:Stop[]=[]
 last={x:1e4,z:1e4,h:1e4,yaw:1e4,time:0,mode:'walk',progress:0}
 map= $<HTMLCanvasElement>('mini')
 persistent=true
 hintShown=false
 placesQuery=''
 currentName='City Point'
 activity=''
 showWorks=true
 constructor(public nav:Navigation,public chart:Chart,public paths:number[][][],public works:(v:boolean)=>void,public traffic:{enabled:boolean},public light:Lighting,public setTime:(minute:number,align?:boolean)=>void,private setWeather:(mode:WeatherMode)=>void){
  this.paths=[...paths,flight,...northWalks,southRoute,northRoute]
  this.readSaved()
  window.addEventListener('storage',e=>{
   if((e.key===key||e.key===null)&&this.persistent&&this.panel==='saved'){
    this.readSaved()
    this.page=this.saved.slice()
    this.renderPlaces(true)
   }
  })
  const modes=(Object.keys(icons) as Mode[]).map((k,i)=>{
   const t=['Walk','Fly','Orbit'][i]
   return button(k,t,icons[k],'mode','<span>'+t+'</span>',18)
  })
  const speedMarkup=speeds.map(s=>'<button data-action="pace-'+s+'" aria-label="Speed '+s+' times">'+s+'×</button>')
  const html=[
  '<div id="hud">',
   '<button data-action="places" aria-label="Explore places" class="pane location" aria-haspopup="dialog" title="Places, routes, saved views and Discover (P)">',
    '<img src="/mark.svg" alt="" width="36" height="36"><span><small id="district">DOWNTOWN BROOKLYN</small><strong id="where">City Point</strong></span>',glyph(ChevronDown,17),
   '</button>',
   '<nav class="pane tools" aria-label="View tools">',
   button('bookmark','Save this view',Bookmark),button('daylight','Light, weather and sound',Sun,'sunToggle'),button('help',question,HelpCircle),button('hide','Hide controls',EyeOff,'screen'),'</nav>',
   '<section id="sunBar" class="pane" aria-label="Light, weather and sound" hidden>',
   '<div class="sunRow"><output for="sunlight" id="sunHour"></output><small>DEC 13 · EST</small>',
   '<button data-action="nyc" aria-pressed="false" title="New York time, 7:30 AM to 6:30 PM">NYC time</button>',
   '<button data-action="audio" title="City sounds" aria-label="City sounds" role="switch" aria-checked="false">'+glyph(VolumeX,18)+'</button>',
   button('closeSun','Close daylight',X,'','',17),'</div>',
   '<input type="range" id="sunlight" min="'+firstMinute+'" max="'+lastMinute+'" step="1" aria-label="Simulated local time">',
   '<div class="sunPresets" role="group" aria-label="Light moments">',
   '<button data-time="455" title="Jump to Fulton Mall for composed sunrise" aria-label="7:35 AM Fulton Sunrise">Sunrise<small>7:35 AM</small></button>',
   '<button data-time="'+defaultMinute+'" title="Reset lighting here to 1:10 PM" aria-label="1:10 PM Default daylight">Default<small>1:10 PM</small></button>',
   '<button data-time="962" title="Jump to the Promenade for last light" aria-label="4:02 PM Promenade Last Light">Last light<small>4:02 PM</small></button>',
   '<button data-time="1020" title="Blue hour here" aria-label="5:00 PM Blue hour">Blue hour<small>5 PM</small></button>',
   '</div><div class="weather" role="group" aria-label="Weather and foliage">',
   '<button data-weather="winter" aria-pressed="true">Winter</button>',
   '<button data-weather="snow" aria-pressed="false">Snow</button>',
   '<button data-weather="fog" aria-pressed="false">Fog</button>',
   '<button data-weather="june" aria-pressed="false" aria-describedby="juneHint">June</button>',
   '</div><small id="juneHint" hidden>June leaves · December sun and skating</small></section>',
   '<button class="north pane" aria-label="Face north" title="Face north" data-action="north">',
   '<svg viewBox="0 0 56 56" width="54" height="54" aria-hidden="true"><g id="dial"><path d="M6 28h4m36 0h4M28 46v4" stroke="#e0eaedaa" stroke-width="1.35"/><text x="28" y="13" text-anchor="middle" font-size="10" font-weight="720" fill="#fcfcf9">N</text><path d="M28 15L34 29H22Z" fill="#dfff68"/><path d="M28 42L34 29H22Z" fill="#cbd4d7"/></g></svg></button>',
   '<aside class="corner"><button data-action="map" class="mini pane" aria-label="Open map" title="Open map"><canvas id="mini"></canvas><span>',glyph(Maximize2,15),'</span></button>',
   button('map','Open map',Map,'mapIcon pane'),'<button data-action="credits" class="credit">© City of New York</button></aside>',
   '<div id="stick" aria-label="Drag to move"><i></i></div>',
   '<div class="dock"><div id="movement" class="pane" role="group" aria-label="Navigation mode">',...modes,
   '<i></i><button data-action="speed" id="speed" aria-controls="speedMenu" aria-label="Movement speed" aria-expanded="false" title="Movement speed"><span id="pace">1×</span>',glyph(ChevronUp,14),'</button></div>',
   '<div class="pane" id="speedMenu" role="group" aria-label="Choose speed" hidden>',...speedMarkup,'</div></div>',
   '<div class="right">',
   '<span id="alt" hidden></span>',
   '<section class="pane" id="vertical">',button('up','Rise',ArrowUp),button('down','Descend',ArrowDown),'</section>',
   button('home','City Point',RotateCcw,'pane reset','<span>City Point</span>',18),'</div>',
   '<section id="boarding" class="pane" hidden aria-label="Board a vehicle">',
   '<button data-action="board-ferry">Board LUNCH BOX</button><button data-action="board-b25">Board B25</button><button data-action="board-b52">Board B52</button><button data-action="board-train">Board D train</button><button data-action="board-shuttle">Board Yard shuttle</button></section>',
   '<section id="ride" class="pane" aria-label="Passenger controls" hidden><strong></strong>',
   '<button data-action="rideSpeed" aria-label="Change ride speed">1×</button><button data-action="leave">Disembark</button></section>',
   '<section id="trail" class="pane" hidden>',
   button('resume','Pause route',Pause),'<div><strong id="routeName"></strong><input type="range" max="1000" value="0" id="seek" aria-label="Position on route"></div>',
   '<span id="dist"></span><button data-action="face" title="Face path (F)" hidden>Face path</button>',
   '<button data-action="rejoin" hidden></button>',button('stop','Leave route',X),'</section>',
   '<section id="what" class="pane" aria-label="Identified building" hidden>',
    '<header>',glyph(Building2,19),'<div aria-live="polite"><strong></strong><small></small></div>',
    '<button class="enter" aria-haspopup="dialog" hidden>Enter</button>',button('dismissCard','Dismiss building',X,'','',17),'</header>',
    '<p></p><div class="whatActions"><button data-action="orbitBuilding">Orbit</button><button data-action="overBuilding">Fly over</button><button data-action="saveBuilding">Save</button></div>',
    '<button data-action="bankShed" role="switch" class="toggle" hidden>Bank sidewalk shed<i></i></button></section>',
   '<div id="reticle" aria-hidden="true" hidden>',glyph(Building2,15),glyph(ArrowDown,14),'</div>',
   '<section id="finder" aria-label="Chasing Last Light" hidden>',
    '<div class="pane" id="photoBar"><button id="frameGuide" data-action="guide"><span id="bearing">',glyph(ChevronUp,23),'</span>',
    '<span><strong id="subject"></strong><small id="prompt"></small></span></button>',
    '<span class="photoClock"><strong id="photoTime"></strong><small id="countdown"></small></span>',
    button('exitPhotos','Leave Last Light',X,'','',19),'</div>',
    '<div id="ticks" aria-hidden="true"><i></i><i></i><i></i><i></i></div>',
    '<div class="photoTools"><button id="shutter" data-action="shutter" title="Take photo (Space)" aria-label="Take photo"></button>',
    '<button class="pane" data-action="lift" title="Lift 55 m">',glyph(ArrowUp,15),'Lift</button></div></section>',
   '<div class="hint" id="hint"></div></div>',
   button('hide','Show controls',Eye,'pane reveal'),
   '<div id="note" role="status" aria-live="polite"></div>',
   '<dialog id="panel" aria-label="Brooklyn explorer"></dialog>'
  ]
  this.ui.innerHTML=markup(html)
  this.dialog=$<HTMLDialogElement>('panel')
  this.map=$<HTMLCanvasElement>('mini')
  this.ui.classList.toggle('touch',touch)
  this.nav.changed=()=>this.refresh()
  this.nav.notice=(msg,undo)=>this.notify(msg,undo)
  this.nav.inspect=(block,x,z,y)=>{
   this.hideInspection()
   if(!block||this.hidden||this.panel)return false
   const label=identify(block,x,z,y)
   const lot=this.chart.lotById.get(block[0])
   const name=label?.[0]||(lot&&titleCase(lot))
   if(!name)return false
   this.sunlight(false)
   const n=$('what')
   const location=label?.[1]||this.chart.district(x,z)
   n.hidden=false
   n.querySelector('strong')!.textContent=name
   n.querySelector('small')!.textContent=label?location:'Mapped lot · '+location
   this.inspected=this.nav.view()
   this.target={name,x,z,y,roof:block[3]}
   const note=n.querySelector('p')!
   note.textContent=buildingNotes[name]||''
   note.hidden=!note.textContent
   const shed=n.querySelector<HTMLButtonElement>('[data-action=bankShed]')!
   this.discover.identify(n.querySelector<HTMLButtonElement>('.enter')!,name)
   shed.hidden=name!=='Dime Savings Bank'
   shed.setAttribute('aria-checked',String(this.showWorks))
   this.whatTimer=window.setTimeout(()=>{
    if(!n.matches(':has(:focus-visible)')&&(touch||!n.matches(':hover')))this.hideInspection()
   },4900)
   this.dismiss()
   return true
  }
  this.nav.menu=key=>this.handle(key)
  this.bind()
  this.bindSun();this.syncSun()
  this.refresh()
 }
 bind(){
  const nav=this.nav
  // WebKit may retarget the compatibility click after a touch reveals a card
  // directly beneath the finger. Only a new press can activate that card.
  if(touch){
   const location=this.ui.querySelector<HTMLButtonElement>('.location')!
   let held=0,reset=false,x=0,y=0
   const cancel=()=>clearTimeout(held)
   location.addEventListener('pointerdown',e=>{
    cancel();reset=false
    if(!e.isPrimary||e.button!==0)return
    x=e.clientX;y=e.clientY
    held=window.setTimeout(()=>{
     if(nav.paused)return
     reset=true;this.handle('home')
    },680)
   })
   location.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>9)cancel()})
   for(const type of ['pointerup','pointercancel','lostpointercapture'])location.addEventListener(type,cancel)
   for(const type of ['blur','resize','pagehide'])addEventListener(type,cancel)
   location.addEventListener('contextmenu',e=>e.preventDefault())
   location.addEventListener('click',e=>{
    if(reset&&e.detail){e.preventDefault();e.stopPropagation();reset=false}
   })
  }
  let pressedCanvas=false
  document.addEventListener('pointerdown',e=>{pressedCanvas=e.target===nav.canvas},true)
  this.ui.addEventListener('click',e=>{
   if(pressedCanvas&&e.detail>0){e.preventDefault();(e.target as HTMLElement).blur();return}
   const b=(e.target as HTMLElement).closest('button')
   if(!b?.dataset.action)return
   if(e.detail>0)b.blur()
   if(e.detail===0&&(b.dataset.action==='up'||b.dataset.action==='down')){
    nav.up=b.dataset.action==='up'?1:-1;nav.movement(.064);nav.up=0;nav.sync()
    return
   }
   this.handle(b.dataset.action)
  })
  this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close()})
  this.dialog.addEventListener('pointerdown',e=>{
   if(e.target===this.dialog){
    const r=this.dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)this.close()
   }
  })
  nav.canvas.addEventListener('pointermove',e=>{
   if(!touch&&!document.pointerLockElement)this.pointer={x:e.clientX,y:e.clientY}
  })
  nav.canvas.addEventListener('pointerleave',()=>{this.pointer=undefined})
  nav.canvas.addEventListener('pointerdown',e=>{
   // The first tap after fading restores the controls without landing.
   const pointer=nav.canvasPointers.get(e.pointerId)
   if(this.passive&&pointer)pointer.multi=true
   this.revealFlight()
  })
  const stick=$('stick')
  const knob=stick.querySelector('i')!
  let controller=-1
  const joystick=(e:PointerEvent)=>{
   if(controller!==e.pointerId)return
   e.preventDefault()
   const r=stick.getBoundingClientRect()
   let x=(e.clientX-r.left-r.width*.5)/(r.width*.32),y=(e.clientY-r.top-r.height*.5)/(r.width*.32)
   const len=Math.max(1,Math.hypot(x,y))
   x/=len;y/=len
   if(Math.hypot(x,y)<.12)x=y=0
   nav.joystick.x=x;nav.joystick.y=y
   knob.style.transform='translate('+x*r.width*.29+'px,'+y*r.width*.29+'px)'
  }
  stick.onpointerdown=e=>{
   if(controller!==-1)return
   controller=e.pointerId
   if(e.isTrusted)stick.setPointerCapture(controller)
   stick.classList.add('held');joystick(e)
  }
  stick.onpointermove=joystick
  const release=()=>{
   controller=-1;nav.joystick.x=nav.joystick.y=0
   knob.style.transform='';stick.classList.remove('held')
  }
  stick.onpointerup=stick.onlostpointercapture=stick.onpointercancel=e=>{if(e.pointerId===controller)release()}
  for(const [action,d] of [['up',1],['down',-1]] as const){
   const b=this.ui.querySelector<HTMLButtonElement>('[data-action='+action+']')!
   b.onpointerdown=e=>{
    if(!e.isPrimary&&nav.up)return
    if(e.isTrusted)b.setPointerCapture(e.pointerId)
    nav.up=d;b.classList.add('held')
    // Brief taps can begin and end before the next animation frame.
    nav.movement(.045);nav.sync()
   }
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(nav.up===d)nav.up=0;b.classList.remove('held')}
  }
  const clear=()=>{release();this.chart.cancelTouches();nav.up=0;this.ui.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))}
  addEventListener('blur',clear)
  addEventListener('pagehide',clear)
  this.dialog.addEventListener('close',clear)
  document.addEventListener('visibilitychange',clear)
  document.addEventListener('pointerdown',e=>{
   this.dismiss()
   if(!(e.target as Element)?.closest('.dock'))this.speed(false)
  })
  document.addEventListener('keydown',e=>{
   this.dismiss()
   if(e.code==='Escape')this.speed(false)
  })
  const seek=$<HTMLInputElement>('seek')
  seek.oninput=()=>{
   if(!nav.trail||nav.detour)return
   nav.playing=false
   nav.progress=nav.trail.length*seek.valueAsNumber/1000
   nav.follow(nav.progress,2);nav.sync();this.refresh()
  }
  seek.onchange=()=>seek.blur()
  addEventListener('resize',()=>{
   clear();this.hideInspection();this.revealFlight()
   this.update(performance.now(),true)
   if(this.panel==='map')requestAnimationFrame(()=>{if(this.panel==='map')this.chart.full($<HTMLCanvasElement>('bigMap'))})
  })
  requestAnimationFrame(()=>this.update(performance.now(),true))
 }
 private bindSun(){
  const slider=$<HTMLInputElement>('sunlight')
  const trigger=this.ui.querySelector('.sunToggle')!
  trigger.setAttribute('aria-controls','sunBar');trigger.setAttribute('aria-expanded','false')
  const scrub=()=>{
   this.nycTime=false
   this.setTime(slider.valueAsNumber);this.syncSun()
  }
  slider.onpointerdown=()=>{this.light.scrubbing=true}
  slider.oninput=scrub
  slider.onchange=()=>{scrub();slider.blur()}
  const release=()=>{this.light.scrubbing=false}
  slider.onpointerup=slider.onpointercancel=slider.onlostpointercapture=release
  addEventListener('blur',release)
  const modes=$('sunBar').querySelectorAll<HTMLButtonElement>('[data-weather]')
  for(const b of modes){
   b.onclick=()=>{
    const mode=b.dataset.weather as WeatherMode
    this.setWeather(mode)
    for(const option of modes)option.setAttribute('aria-pressed',String(option===b))
    $('juneHint').hidden=mode!=='june'
   }
  }
  for(const b of $('sunBar').querySelectorAll<HTMLButtonElement>('[data-time]')){
   b.onclick=()=>{
    this.nycTime=false
    const minute=Number(b.dataset.time)
    this.setTime(minute,minute===455);this.syncSun()
    if(this.nav.trail||this.nav.ride||minute===defaultMinute||minute===1020)return
    const place=byPlace(minute===455?'Fulton Mall':'The Promenade')
    const point={...place.point}
    if(minute===455){point.yaw=fultonBearing;point.pitch=4}
    if(minute===962){point.yaw=238;point.pitch=2}
    this.nav.jump(point,place.title)
   }
  }
 }
 private syncSun(){
  const minute=Math.round(this.light.minute),value=clockTime(minute)
  const slider=$<HTMLInputElement>('sunlight')
  slider.value=String(minute);slider.setAttribute('aria-valuetext',value+' EST')
  $('sunHour').textContent=value
  $('sunBar').querySelector('[data-action=nyc]')!.setAttribute('aria-pressed',String(this.nycTime))
  for(const opt of $('sunBar').querySelectorAll<HTMLButtonElement>('[data-time]')){
   opt.setAttribute('aria-pressed',String(!this.nycTime&&Number(opt.dataset.time)===minute&&(minute!==455||this.light.aligned)))
  }
 }
 private syncNYC(now:number){
  if(!this.nycTime||now-this.lastNYC<1000)return
  this.lastNYC=now
  const [h,m]=this.clock.format(new Date()).split(':').map(Number)
  const minute=clamp(h*60+m,firstMinute,lastMinute)
  if(minute!==this.light.minute||this.light.aligned)this.setTime(minute)
  this.syncSun()
 }
 private sunlight(open:boolean){
  $('sunBar').hidden=!open
  this.ui.querySelector('.sunToggle')!.setAttribute('aria-expanded',String(open))
  if(open){this.dismiss();this.syncSun()}
  else this.light.scrubbing=false
 }
 helpHint(){
  if(this.hintShown||this.hidden||this.nav.reduced||this.nav.photoMode)return
  const h=$('hint')
  h.innerHTML=touch?'Drag to look &nbsp;·&nbsp; Use the stick to move':markup(['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move','<i></i>',glyph(MousePointer2,14),' Drag to look','<i></i><kbd>E</kbd> Rise'])
  h.classList.add('show')
  this.hintShown=true
  setTimeout(()=>this.dismiss(),6800)
 }
 dismiss(){this.hintShown=true;$('hint').classList.remove('show')}
 hideInspection(){
  if(!this.inspected)return
  clearTimeout(this.whatTimer)
  this.inspected=undefined
  $('what').hidden=true
 }
 notify(message:string,undo=false){
  this.hideInspection()
  clearTimeout(this.toast)
  const n=$(this.panel?'panelNote':'note')
  if(!n)return
  n.textContent=message;n.classList.add('show')
  if(undo){
   const b=document.createElement('button')
   b.textContent='Undo';b.title='Undo (Z)';b.dataset.action='undo'
   n.append(b)
  }
  this.toast=window.setTimeout(()=>{
   n.classList.remove('show');n.querySelector('button')?.remove()
   if(undo)this.nav.lastPose=undefined
  },undo?4000:2600)
 }
 speed(open:boolean){
  if(open){this.dismiss();$('note').classList.remove('show')}
  $('speedMenu').hidden=!open
  $('speed').setAttribute('aria-expanded',String(open))
 }
 private revealFlight(){
  this.passive=false
  this.ui.classList.remove('passive')
  clearTimeout(this.fadeTimer)
  if(!touch||!this.nav.playing||this.nav.trail?.mode!=='fly')return
  this.fadeTimer=window.setTimeout(()=>{
   if(!this.nav.playing||this.panel||!$('speedMenu').hidden||innerHeight>540||innerHeight>=innerWidth)return
   this.passive=true;this.ui.classList.add('passive')
  },2700)
 }
 private aim(now:number){
  const r=$('reticle'),n=this.nav
  if(n.mode!=='fly'||n.photoMode||n.ride||n.tween||n.playing||this.inspected||this.panel){r.hidden=true;return}
  if(now-this.aimTime<95)return
  this.aimTime=now
  const p=(!document.pointerLockElement&&this.pointer)||{x:innerWidth/2,y:innerHeight/2}
  const hit=n.cast(n.ray(p.x,p.y),3300,true)
  const kind=hit?.block?'building':hit?.ground&&n.validLand(hit.a,hit.b,n.pos.y)?'land':''
  r.hidden=!kind
  r.dataset.aim=kind
  r.style.left=p.x+'px';r.style.top=p.y+'px'
 }
 refresh(){
  const nav=this.nav,trail=nav.trail
  this.ui.dataset.mode=nav.mode
  this.ui.querySelectorAll<HTMLButtonElement>('.mode').forEach(b=>b.setAttribute('aria-pressed',String(nav.mode===b.dataset.action)))
  this.ui.querySelectorAll<HTMLButtonElement>('#speedMenu button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.action==='pace-'+nav.speed)))
  $('pace').textContent=nav.speed+'×'
  $('ride').hidden=!nav.ride
  this.ui.classList.toggle('aboard',!!nav.ride)
  if(nav.ride){
   this.dismiss()
   $('ride').querySelector('strong')!.textContent=nav.rides!.name
   $('ride').querySelector('button')!.textContent=nav.rides!.rate+'×'
  }
  $('trail').hidden=!trail||!!nav.ride
  $('trail').classList.toggle('detour',nav.detour)
  $('trail').querySelector<HTMLButtonElement>('[data-action=face]')!.hidden=!nav.freeLook||nav.detour
  $('trail').querySelector<HTMLButtonElement>('[data-action=rejoin]')!.hidden=!nav.detour
  this.revealFlight()
  $('alt').hidden=nav.mode==='walk'
  this.ui.classList.toggle('routing',!!trail&&!nav.ride)
  if(trail){
   $('routeName').textContent=trail.title
   const play=this.ui.querySelector<HTMLButtonElement>('[data-action=resume]')!
   play.innerHTML=glyph(nav.playing?Pause:Play,19)
   play.title=nav.playing?'Pause route':'Play route'
   play.ariaLabel=play.title
  }
  this.update(performance.now(),true)
 }
 update(time:number,force=false){
  this.syncNYC(time)
  if(this.hidden)return
  const nav=this.nav,l=this.last
  this.aim(time)
  if(!force&&(time-l.time<64||this.panel))return
  const {x,z}=nav.pos
  const s=this.inspected
  if(s&&(nav.tween||s.mode!==nav.mode||Math.hypot(s.x-x,s.z-z,s.h-nav.h)>6||Math.abs(nav.yaw-s.yaw)>15||Math.abs(nav.pitch-s.pitch)>15))this.hideInspection()
  const moved=Math.hypot(x-l.x,z-l.z)
  if(!force&&moved<.12&&Math.abs(l.yaw-nav.yaw)<.11&&Math.abs(l.h-nav.h)<.25&&Math.abs(l.progress-nav.progress)<.14)return
  if(force||l.yaw!==nav.yaw)$('dial').setAttribute('transform','rotate('+(-nav.yaw)+' 28 28)')
  if(force||moved>=.12||l.mode!==nav.mode){
   const district=this.chart.district(x,z)
   if(!nav.tween)this.chart.visit(district)
   const named=nav.label&&Math.hypot(x-nav.labelX,z-nav.labelZ)<42
   const street=nav.mode==='walk'?this.chart.street(x,z):''
   const title=nav.ride?nav.rides!.name:named?nav.label:street||district
   const bus=title==='Fulton Mall buses'
   const train=title==='Manhattan Bridge'||title==='Manhattan Bridge path'
   const shuttle=title==='Yard shuttle'
   const showBoard=named&&!nav.ride&&!nav.trail&&!nav.tween&&(train||bus||shuttle||title==='NYC Ferry'||title==='Ferry gangway')
   $('boarding').hidden=!showBoard
   if(showBoard){
    this.dismiss()
    const actions=shuttle?['board-shuttle']:train?['board-train']:bus?['board-b25','board-b52']:['board-ferry']
    for(const b of $('boarding').querySelectorAll('button'))b.hidden=!actions.includes(b.dataset.action!)
   }
   this.currentName=title
   const kicker=district===title?'Brooklyn  /  NYC':district
   if($('district').textContent!==kicker)$('district').textContent=kicker
   if($('where').textContent!==title)$('where').textContent=title
  }
  if(nav.mode!=='walk')$('alt').textContent=pretty(Math.max(0,nav.h))+' m'
  if(nav.trail){
   if(nav.detour){
    const [u,v]=nav.sampleTrail(nav.progress)
    const dist=pretty(Math.hypot(u-x,v-z))
    const button=$('trail').querySelector<HTMLButtonElement>('[data-action=rejoin]')!
    button.textContent='Rejoin '+nav.trail.title+' ('+dist+' m)'
    button.title=button.textContent
   }
   const p=nav.progress/nav.trail.length
   $<HTMLInputElement>('seek').value=String(Math.round(1000*clamp(p,0,1)))
   $('dist').textContent=pretty(Math.max(0,nav.trail.length-nav.progress))+' m'
  }
  this.chart.mini(this.map,force)
  this.last={time,x,z,h:nav.h,yaw:nav.yaw,mode:nav.mode,progress:nav.progress}
 }
 select(place:Stop){
  this.photos.stop()
  this.game?.stop()
  this.close()
  const nav=this.nav
  if(place===destinations[0]){nav.home();return}
  // A pre-boundary bookmark may have been on the old 300 m walk fringe.
  // Keep its location available as a safe aerial view.
  const p=place.point,legacyWalk=place.id&&p.mode==='walk'&&!nav.validLand(p.x,p.z,p.absolute)
  nav.jump(legacyWalk?{...p,mode:'fly'}:p,place.title,false,()=>{
   if(legacyWalk)this.notify('Outside walking area · restored in Fly')
   if(place.minute!==undefined){this.nycTime=false;this.setTime(place.minute,place.aligned===true);this.syncSun()}
   if(place.zoom){nav.zoom=place.zoom;nav.lens()}
   nav.recover()
  })
 }
 close(){
  this.discover.exit()
  if(!this.panel)return
  this.panel=undefined;this.dialog.close();this.revealFlight()
  this.nav.clear()
  this.nav.paused=false
  this.nav.canvas.focus({preventScroll:true})
  this.update(performance.now(),true)
 }
 beginPhotos(){
  this.nycTime=false;this.sunlight(false)
  $('note').classList.remove('show')
 }
 endPhotos(minute:number,aligned:boolean){
  this.light.scrubbing=false;this.setTime(minute,aligned);this.syncSun()
 }
 async toggleSound(announce=true){
  try{
   const on=await this.sound.toggle()
   if(announce)this.notify(on?'City sounds on':'City sounds off')
  }catch{this.notify('Audio unavailable on this device')}
  for(const b of this.ui.querySelectorAll<HTMLButtonElement>('[data-action=audio]')){
   b.setAttribute('aria-checked',String(this.sound.enabled))
   if(!b.classList.contains('toggle'))b.innerHTML=glyph(this.sound.enabled?Volume2:VolumeX,18)
  }
 }
 handle(action:string){
  if(this.discover.indoors&&action!=='close'&&action!=='goHome')return
  const target=this.target
  if(action!=='bankShed')this.hideInspection()
  const nav=this.nav
  if(action!=='speed')this.speed(false)
  if(action.startsWith('pace-')){
   nav.speed=Number(action.slice(5));this.refresh();return
  }
  if(action.startsWith('place-')){this.select(this.page[Number(action.slice(6))]);return}
  if(action.startsWith('enter-')){void this.discover.enter(action);return}
  if(action.startsWith('route-')){
   const [,i,d]=action.split('-'),k=Number(i)
   this.photos.stop()
   this.close()
   nav.route(labels[k][0],k===3?'fly':'walk',this.paths[k],d==='back')
   return
  }
  if(action.startsWith('delete-')){
   const id=this.page[Number(action.slice(7))]?.id
   this.readSaved()
   const i=this.saved.findIndex(v=>v.id===id)
   if(id&&i>=0){this.saved.splice(i,1);this.store()}
   this.show('saved');return
  }
  switch(action){
   case 'close':this.close();this.sunlight(false);break
   case 'closeSun':this.sunlight(false);break
   case 'daylight':
    this.close();this.sunlight(!!$('sunBar').hidden);break
   case 'audio':void this.toggleSound();break
   case 'nyc':
    this.nycTime=!this.nycTime;this.lastNYC=-Infinity
    this.syncNYC(performance.now());this.syncSun();break
   case 'walk':case 'fly':case 'orbit':nav.switch(action,touch);break
   case 'board-shuttle':case 'board-b25':case 'board-b52':case 'board-ferry':case 'board-train':
    this.photos.stop();this.close();this.sunlight(false);nav.rides!.board(action.slice(6) as 'shuttle'|'b25'|'b52'|'ferry'|'train');break
   case 'rideSpeed':
    if(nav.ride){const r=nav.rides!;r.rate=r.rate===4?1:r.rate*2;this.refresh()}
    break
   case 'leave':nav.rides?.leave();break
   case 'sunset':case 'sunrise':this.photos.stop();this.game.start(action);break
   case 'exitPhotos':this.game.stop();break
   case 'shutter':this.game.shutter();break
   case 'guide':this.game.guide();break
   case 'lift':this.game.lift();break
   case 'savePhotos':this.game.save();break
   case 'face':nav.facePath();break
   case 'rejoin':nav.rejoin();break
   case 'undo':nav.undo();break
   case 'dismissCard':break
   case 'orbitBuilding':
    if(!target)return
    nav.pauseForDetour();nav.cancelTween()
    nav.switch('orbit');nav.pivot.set(target.x,target.y,target.z)
    nav.constrainPivot();nav.lookAtPivot();nav.changed();break
   case 'overBuilding':{
    if(!target)return
    const r=nav.yaw*Math.PI/180
    const x=target.x-35*Math.sin(r),z=target.z+35*Math.cos(r)
    const roof=Math.max(target.roof,nav.streets.roof(x,z,1,nav.floor(x,z)))
    nav.pauseForDetour()
    nav.jump({x,z,h:roof+33-nav.floor(x,z),mode:'fly',yaw:nav.yaw,pitch:-48},target.name,false,undefined,true)
    break
   }
   case 'saveBuilding':
    if(target){this.show('bookmark');const field=$<HTMLInputElement>('viewName');field.value=target.name;field.select()}
    break
   case 'home':nav.home();break
   case 'north':
    if(nav.trail&&!nav.detour){nav.freeLook=true;this.refresh()}
    nav.turn(-nav.yaw*nav.zoom,0)
    if(nav.mode==='orbit'&&Math.abs(nav.yaw)>.1)this.notify('A building blocks this rotation')
    break
   case 'speed':this.speed(!!$('speedMenu').hidden);break
   case 'nextZoom':this.chart.zoom(1.65,$<HTMLCanvasElement>('bigMap'));break
   case 'prevZoom':this.chart.zoom(1/1.65,$<HTMLCanvasElement>('bigMap'));break
   case 'fitMap':this.chart.full($<HTMLCanvasElement>('bigMap'),true);break
   case 'discover':case 'notes':case 'photos':case 'history':
   case 'help':case 'places':case 'routes':case 'saved':case 'map':case 'credits':case 'bookmark':
    if(action==='bookmark'&&nav.tween){this.notify('Wait for the camera to arrive');return}
    this.show(action);break
   case 'hide':
    this.close()
    this.hidden=!this.hidden;this.ui.classList.toggle('minimal',this.hidden)
    nav.clear();this.refresh();break
   case 'resume':
    if(!nav.trail)return
    if(nav.progress>=nav.trail.length)nav.progress=0
    nav.playing=!nav.playing;this.refresh();break
   case 'stop':nav.stopTrail();break
   case 'goHome':this.photos.stop();this.game.stop();this.close();nav.home();break
   case 'recover':this.close();nav.rides?.leave();nav.stopTrail();nav.cancelTween();nav.recover();nav.zoom=1;nav.lens();this.notify('Camera restored');break
   case 'traffic':{
    this.traffic.enabled=!this.traffic.enabled
    if(!this.traffic.enabled)nav.rides?.leave()
    this.dialog.querySelector('button[data-action=traffic]')?.setAttribute('aria-checked',String(this.traffic.enabled));break
   }
   case 'bankShed':case 'construction':{
    this.showWorks=!this.showWorks;this.works(this.showWorks)
    for(const b of this.ui.querySelectorAll('[data-action=construction],[data-action=bankShed]'))b.setAttribute('aria-checked',String(this.showWorks))
    break
   }
   case 'resetZoom':nav.zoom=1;nav.lens();this.close();break
  }
 }
 readSaved(){
  if(!this.persistent)return
  try{
   const data=JSON.parse(localStorage.getItem(key)||'[]')
   if(!Array.isArray(data))return
   const valid=data.filter(v=>{
    const p=v?.point
    return p&&['x','z','h','yaw','pitch'].every(k=>Number.isFinite(p[k]))&&
     this.nav.coverage.canRestore(p.x,p.z)&&['walk','fly','orbit'].includes(p.mode)&&
     (p.absolute===undefined||Number.isFinite(p.absolute))&&
     (p.widePortrait===undefined||typeof p.widePortrait==='boolean')&&
     (v.minute===undefined||Number.isInteger(v.minute)&&v.minute>=firstMinute&&v.minute<=lastMinute)&&
     (v.zoom===undefined||Number.isFinite(v.zoom)&&v.zoom>=.8&&v.zoom<=3.61)&&
     typeof v.title==='string'&&typeof v.sub==='string'
   })
   const counts=new globalThis.Map<string,number>()
   this.saved=valid.map(({nightMinute,...v}:Stop & {nightMinute?:unknown})=>{
    if(v.minute===legacyDusk&&typeof nightMinute==='number'&&Number.isInteger(nightMinute)&&nightMinute>legacyDusk&&nightMinute<=lastMinute)v.minute=nightMinute
    if(typeof v.id==='string'&&v.id.length>0&&v.id.length<90)return v
    // Stable identities for bookmarks created before IDs existed. Distinguish
    // even exact duplicates, then persist their IDs on the next local change.
    let h=2166136261
    for(const c of JSON.stringify(v))h=Math.imul(h^c.charCodeAt(0),16777619)
    const base='old-'+(h>>>0).toString(36),idx=counts.get(base)??0
    counts.set(base,idx+1)
    return {...v,id:base+'-'+idx}
   })
  }catch{this.persistent=false}
 }
 store(){
  if(!this.persistent)return
  try{
   const views=this.saved.map(v=>v.minute!==undefined&&v.minute>legacyDusk?{...v,minute:legacyDusk,nightMinute:v.minute}:v)
   localStorage.setItem(key,JSON.stringify(views))
  }
  catch{this.persistent=false}
 }
 show(kind:Panel){
  if(this.discover.indoors)return
  this.photos.stop()
  if(this.game?.active)this.game.stop()
  this.dismiss();this.sunlight(false)
  this.panel=kind
  if(document.pointerLockElement)document.exitPointerLock()
  this.nav.clear();this.nav.paused=true
  const d=this.dialog
  const library=tabs.includes(kind)
  const menu=library?'<nav class="tabs" aria-label="Explore Brooklyn">'+markup(tabs.map(k=>'<button data-action="'+k+'" aria-pressed="'+(kind===k)+'">'+k[0].toUpperCase()+k.slice(1)+'</button>'))+'</nav>':''
  const titles={contact:'Brooklyn Contact Sheet',places:'Explore Brooklyn',routes:'Explore Brooklyn',saved:'Explore Brooklyn',discover:'Explore Brooklyn',notes:'Field notes',photos:'Photo roll',history:'History',entering:'Walk inside',map:'Brooklyn',help:'How to explore',credits:'About this model',bookmark:'Save this view',recover:'Camera'}
  const back=kind==='map'?'places':kind==='credits'?'help':['notes','photos','history'].includes(kind)?'discover':''
  d.dataset.section=kind
  const mapBtn=library?(touch?button('goHome','Return to City Point',RotateCcw,'plain'):'')+button('map','Open map',Map,'plain'):''
  d.innerHTML='<header>'+(back?button(back,back==='discover'?'Back to Discover':'Back',ArrowLeft,'plain'):'')+'<h2>'+titles[kind]+'</h2>'+mapBtn+button('close','Close',X,'plain')+'</header>'+menu+'<div id="content"></div><div id="panelNote" role="status"></div>'
  if(!d.open)d.showModal()
  d.ariaLabel=titles[kind]
  const area=$('content')
  if(library||back==='discover'||kind==='entering'){
   d.querySelector<HTMLButtonElement>(library?'.tabs [aria-pressed=true]':'header button')?.focus({preventScroll:true})
  }
  if(kind==='contact')this.game.sheet(area)
  else if(kind==='discover')this.discover.render(area)
  else if(kind==='notes')this.notes.render(area)
  else if(kind==='photos')this.photos.render(area)
  else if(kind==='history')this.historyLayers.render(area)
  else if(kind==='places'){
   area.innerHTML='<label id="lookup">'+glyph(Search,18)+'<input type="search" id="query" aria-label="Place, street, address or subway" autocomplete="off" placeholder="Place, street, address or subway"></label><div class="list" id="results"></div>'
   const input=$<HTMLInputElement>('query')
   const filter=()=>{
    this.placesQuery=input.value
    const q=normalize(input.value)
    const places=this.places.filter(s=>normalize(s.title+' '+s.sub).includes(q)&&(!/^\d/.test(q)||normalize(s.title).startsWith(q)))
    const matches=this.chart.addressMatches(q)
    // Exact neighborhoods outrank similarly named landmarks, e.g. Williamsburg
    // versus Williamsburgh Savings Bank in Fort Greene.
    const leading=places.filter(p=>normalize(p.title).startsWith(q))
      .sort((a,b)=>Number(normalize(b.title)===q)-Number(normalize(a.title)===q))
    const rest=places.filter(p=>!leading.includes(p))
    this.page=!q?this.places:q.length===1?[...matches,...places]:[...leading,...matches,...rest]
    this.renderPlaces(false);$('results').scrollTop=0
   }
   input.oninput=filter
   input.onkeydown=e=>{if(e.key==='Enter'&&this.page.length){e.preventDefault();this.select(this.page[0])}}
   filter()
   if(!touch)input.focus()
  }else if(kind==='saved'){
   area.innerHTML='<div id="results" class="list"></div><footer>'+button('bookmark','Save current view',BookmarkPlus,'accent','Save current view',17)+'</footer>'
   this.readSaved()
   this.page=this.saved.slice()
   this.renderPlaces(true)
  }else if(kind==='routes'){
   // Feature the two Williamsburg walks without changing saved route IDs.
   const routes=Array.from(this.paths.keys())
   area.innerHTML='<div class="list journeys">'+routes.slice(9).concat(routes.slice(0,9)).map(i=>{
    const p=this.paths[i]
    let len=0
    for(let j=1;j<p.length;j++)len+=Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1])
    const rev='Reverse '+labels[i][0]
    return '<article><div>'+glyph(i===3?Send:Footprints,21)+'<strong>'+labels[i][0]+'</strong><code>'+steps(len)+'</code></div>'+
      '<p>'+labels[i][1]+'</p><div><button class="primary" data-action="route-'+i+'-go">'+glyph(Play,15)+'Start</button>'+
      '<button class="secondary" data-action="route-'+i+'-back" aria-label="'+rev+'">'+glyph(Undo2,15)+'Reverse</button></div></article>'
   }).join('')+
   '<article class="lastLight"><div>'+glyph(Camera,21)+'<strong>Last Light · 90 s</strong><code>3 photos</code></div>'+
   '<p>Find three views as the light changes. Tap a title for directions and press the shutter when the frame turns green. Every run ends with a contact sheet.</p>'+
   '<div><button class="primary" data-action="sunset">Waterfront Sunset<small>3:35 – 4:10 PM</small></button>'+
   '<button class="primary" data-action="sunrise">Downtown Sunrise<small>7:30 – 8:05 AM</small></button></div></article>'+
   '<p class="fine">Use the slider to skip ahead. Look around freely. Step away and use Rejoin to return. These paths are for the virtual model.</p></div>'
  }else if(kind==='map'){
   area.innerHTML='<div class="sheet"><canvas id="bigMap" aria-label="Street map"></canvas><div class="mapZoom pane">'+button('nextZoom','Zoom in',Plus)+button('prevZoom','Zoom out',Minus)+button('fitMap','Fit map',Maximize2,'','',18)+'</div></div>'+
    '<div class="mapFoot"><span>'+glyph(MapPin,15)+(touch?'Tap':'Click')+' to explore</span><button data-action="credits">© City of New York</button></div>'
   this.chart.attach($<HTMLCanvasElement>('bigMap'),place=>this.select(place))
  }else if(kind==='bookmark'){
   area.innerHTML='<form id="saveForm"><label for="viewName">View name</label><input type="text" maxlength="54" id="viewName" autocomplete="off" spellcheck="false" required><p>Views stay in this browser. Open Saved in the places menu to return to them.</p><div><button class="secondary" type="button" data-action="saved">Saved views</button><button type="submit" class="accent">'+glyph(Bookmark,17)+'Save view</button></div></form>'
   const input=$<HTMLInputElement>('viewName')
   input.value=this.currentName
   input.focus();input.select()
   $<HTMLFormElement>('saveForm').onsubmit=e=>{
    e.preventDefault()
    if(!input.value.trim()){input.focus();return}
    const title=input.value.trim(),v=this.nav.view(),zoom=this.nav.zoom
    this.readSaved()
    const id=crypto.getRandomValues(new Uint32Array(4)).join('-')
    this.saved.unshift({id,title,point:v,sub:this.chart.district(v.x,v.z)+' · '+v.mode+' · '+clockTime(this.light.minute),zoom,minute:Math.round(this.light.minute),aligned:this.light.aligned||undefined})
    this.store();this.close()
    this.notify(this.persistent?'View saved':'Saved for this session')
   }
  }else if(kind==='help'){
   const row=(a:string,b:string)=>'<div class="gesture"><span>'+a+'</span><strong>'+b+'</strong></div>'
   const phone=[
    row('Move','Left stick'),row('City Point','Hold location, or open its menu'),row('Look around','Drag the scene'),row('Zoom','Pinch'),row('Rise or descend','Fly, then hold ↑ or ↓'),row('Identify','Tap a building'),row('Land in Fly','Tap open ground'),row('Change speed','Press 1×')
   ].join('')
   const desk=[
    row('Move','W A S D'),row('Look around','Drag or arrow keys'),row('Rise or descend','E  /  Q'),row('Move faster','Hold Shift'),row('Zoom','Wheel or + / −'),row('Walk, fly or orbit','1  /  2  /  3'),row('Land in Fly','Click open ground'),row('Lock or release mouse','M  /  Esc'),
    row('Identify a building','Click or I at center'),row('Places or save view','P  /  B'),row('Hide controls','U'),row('City Point / undo','R / Z'),row('Face path','F')
   ].join('')
   area.innerHTML='<div class="list guide">'+(touch?phone:desk)+
    '<p>Open Discover in the places menu to find field notes, take photos, see historical layers or walk inside five buildings.</p>'+
    '<p>Building names follow the modeled exterior. A mapped lot may have several buildings and entrances.</p>'+
    '<p>Tap LUNCH BOX, a Fulton Mall bus or the D train on the Manhattan Bridge to board. Boarding starts traffic. Drag to look around, then choose Disembark or press Escape to leave.</p>'+
    '<p>Orbit turns around the point at the center of your view. Zoom to move closer. The compass turns you north.</p>'+
    '<div class="actions">'+button('recover','Restore camera',LocateFixed,'secondary','Restore camera',16)+button('goHome','City Point',RotateCcw,'secondary','City Point',16)+'</div>'+
    button('daylight','Light, weather and sound',Sun,'link','Light, weather and sound '+glyph(ChevronRight,17),18)+
    '<button data-action="audio" class="link toggle" role="switch" aria-checked="'+this.sound.enabled+'">City sounds<i></i></button>'+
    '<button data-action="traffic" class="link toggle" role="switch" aria-checked="'+this.traffic.enabled+'">Traffic, trains and ferry<i></i></button>'+
    '<button data-action="construction" class="link toggle" role="switch" aria-checked="'+this.showWorks+'">Bank sidewalk shed<i></i></button>'+
    button('credits','About this model',Info,'link','About this model '+glyph(ChevronRight,17),18)+
    button('hide','Hide controls',EyeOff,'link','Hide controls '+glyph(ChevronRight,17),18)+'</div>'
  }else if(kind==='credits'){
   const link=(href:string,text:string)=>'<a href="'+href+'" rel="noopener noreferrer" target="_blank">'+text+glyph(ArrowUpRight,13)+'</a>'
   area.innerHTML='<div class="list guide sources"><p class="time">'+glyph(Sun,19)+'Dec 13, 2026 · '+clockTime(this.light.minute)+' EST</p>'+
    '<p>Simulated winter light over twelve connected districts from Downtown Brooklyn to Clinton Hill and Williamsburg. Explore the Navy Yard and Kent freight lot on foot. The marked routes, gates and shuttle are fictional. You can walk, fly and orbit through one continuous local model.</p>'+
    '<h3>What’s measured</h3><p>'+link('https://data.cityofnewyork.us/d/5zhs-2jue','NYC building footprints')+' and city records available in December 2026 locate buildings and streets. '+link('https://www.fisheries.noaa.gov/inport/item/64728','2017 LiDAR')+' informs heights and setbacks. Some buildings have newer records.</p>'+
    '<h3>What’s estimated</h3><p>Façades, storefronts, roof details, trees, paths, vehicles and people include artistic reconstruction. Street traffic and the looping ferry passage are simulated. Use Help to pause them. Distant Jersey City uses 2014 LiDAR with selected updates. A 2026 public plaza video and permit records suggest a sidewalk shed at the Dime Savings Bank. Its size and duration are uncertain. Use Help to hide it.</p>'+
    '<h3>Imagery and maps</h3><p>© City of New York. '+link('https://finder.nyc.gov/nyc-lib/tiles/index.html','NYC OTI aerial imagery')+', March 14–24, 2024, reprojected and color adjusted under '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+'. NYC Open Data, MapPLUTO and MTA entrances.</p>'+
    '<p>'+link('https://github.com/chriswhong/nyc-neighborhood-boundaries','NYC Neighborhood Boundaries')+' contributors, derived from Zillow. Selected, projected and buffered boundaries under '+link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')+'.</p>'+
    '<p>Materials and sky from '+link('https://polyhaven.com/','Poly Haven')+'. Vehicles and people from '+link('https://mint.gg/free-3d-models','Mint')+'. CC0 assets. See '+link('/licenses.txt','software and font licenses')+' and docs/SOURCES.md for the full record.</p></div>'
  }
 }
 renderPlaces(saved:boolean){
  const rows=this.page.map((v,i)=>{
   const title=clean(v.title),sub=clean(v.sub)
   const label=sub.startsWith('Subway · ')&&this.page.some(other=>other!==v&&other.title===v.title)
    ?title+' · '+sub:title
   const k=v.point.mode==='walk'?MapPin:icons[v.point.mode]
   return '<div class="row"><button data-action="place-'+i+'" class="place" aria-label="'+label+'"><span class="chip">'+glyph(saved?Bookmark:k,18)+'</span><span><strong>'+title+'</strong><small>'+sub+'</small></span>'+
    (saved?'':glyph(ChevronRight,17))+'</button>'+(saved?button('delete-'+i,'Remove '+title,Trash2,'plain','',18):'')+'</div>'
  })
  $('results').innerHTML=rows.length?markup(rows):'<div class="empty">'+glyph(saved?Bookmark:Search,26)+'<h3>'+(saved?'No saved views yet':'No matching places')+'</h3><p>'+(saved?'Save a view to return to this camera position.':'Try a landmark, street, subway line or numbered address.')+'</p></div>'
 }
}
