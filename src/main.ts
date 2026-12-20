import {bqe,bqeSolids} from './bqe'
import * as facades from './williamsburgFacades'
import * as south from './southWilliamsburg'
import * as north from './northWilliamsburg'
import {bedford,bedfordBins,adjustBedford,bedfordSolids,bedfordEntrances} from './bedford'
import {domino,dominoBins,adjustDomino,dominoTrees,dominoSolids} from './domino'
import {williamsburgBridge,williamsburgBridgeSolids,marcyEntrances} from './williamsburgBridge'
import {extendCity,reserveNorth,loadNorth} from './williamsburgData'
import {connectNorth} from './north'
import {clintonFacades,clintonSolids} from './clintonFacades'
import {gardenSolids,pratt} from './pratt'
import {yard} from './yard'
import {harborSolids} from './yardHarbor'
import {yardServiceSolids} from './yardService'
import {shuttleStop,shuttleStopSolids} from './shuttleStop'
import {cargoSolids} from './yardAccess'
import {wallabout,wallaboutSolids} from './wallabout'
import {lampPools} from './lamps'
import {bindPlaceLinks} from './placeLinks'
import {fleetTrees,fleetSolids} from './fleet'
import {Reflections} from './reflections'
import {fireboat,fireboatBins} from './fireboat'
import {concord,concordBins,adjustConcord} from './concord'
import {vinegar,adjustVinegar,vinegarBins} from './vinegar'
import {eastbank,adjustEastbank} from './eastbank'
import {medical,campusBarriers,campusTrees} from './medical'
import {commons,commonsPeople,adjustCommons,commonsBins,commonsTrees,commonsSolids} from './commons'
import {rink,rinkCollisions,rinkFloor,fillRink} from './rink'
import {archway,archwayCollisions,archwayPeople} from './archway'
import {brownstones,adjustBrownstones,brownstoneBins,brownstoneCustom} from './brownstones'
import {juniors,juniorsBin,juniorsCollisions} from './juniors'
import {fulton,adjustFulton,fultonBins} from './fulton'
import {civic,adjustCivic,civicBins} from './civic'
import {terminal,adjustTerminal,terminalBins,terminalCustom} from './terminal'
import {adjustRooflines,rooflineBins,mastEnvelope,contours} from './rooflines'
import {currentSites,currentBins} from './current'
import {adjustAtlantic,atlantic,atlanticBins,validAtlanticTree} from './atlantic'
import {parkwalk} from './parkwalk'
import {Buses,YardShuttle} from './buses'
import {Traffic} from './traffic'
import {Ferry} from './ferry'
import {sculptRoof,towerDetails} from './towerDetails'
import {willoughby,adjustWilloughby,willoughbyBins} from './willoughby'
import {ashland,adjustAshland,ashlandBins} from './ashland'
import {LastLight} from './lastLight'
import {Photography} from './photography'
import {FieldNotes} from './fieldNotes'
import {HistoryLayers} from './history'
import {Neighborhoods} from './neighborhoods'
import {Weather,type WeatherMode} from './weather'
import {Rides} from './rides'
import {FramePacing} from './pacing'
import barriers from '../data/plaza-collisions.json'
import {dumbo,adjustDumbo,dumboBins} from './dumbo'
import {temporary} from './albee'
import {River} from './river'
import {Hud} from './hud'
import {Chart,type Approach} from './chart'
import {Architecture} from './architecture'
import {canalBin,canalSolids,bridges,BridgeMotion,bridgeFloor,waterfrontVisitors,waterfrontTrees,adjustMarina} from './bridges'
import {landmarks,adjustLandmarks,landmarkFloor,validLandmarkTree} from './landmarks'
import {Navigation,shot} from './navigation'
import {Optics} from "./optics"
import {Streetscape,Furnishing} from './streets'
import {StreetLife} from './life'
import {Canopy,Tree} from './trees'
import {cityPoint} from "./citypoint"
import {Finishes} from "./kit"
import './style.css'
import * as T from 'three'
import {HeightField,Streets,texture,inkBoundary,records,Atlas,Block,Distant,touch,clamp} from './data'
import {Lighting} from './light'
import {Buildings} from './buildings'
import {Land} from './ground'
import {quayFloor} from './quaywalk'
import {loadQuays} from './quays'

const canvas=document.querySelector<HTMLCanvasElement>('#world')!
const boot=document.getElementById('boot')!
function status(text:string,n:number){
 document.querySelector('#phase')!.textContent=text
 document.querySelector('progress')!.value=n
}
function failure(reason:string){
 boot.classList.remove('hidden')
 status(reason,0)
 if(!boot.querySelector('button')){
  const btn=document.createElement('button');btn.textContent='Try again'
  btn.onclick=()=>location.reload();boot.firstElementChild?.append(btn)
 }
}
async function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})
 renderer.setClearColor(0x9cbfd6)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.08,12600)
 const timing=new FramePacing(renderer,cam)
 let lost=false
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();lost=true
  failure('3D graphics paused. Reload to restore the scene.')
 })
 const light=new Lighting(),optic=new Optics(light.uniforms.uDusk,light.uniforms.uFog),river=new River(light.uniforms)
 renderer.info.autoReset=false
 const [height,rows,far,sectors,landMap,furnish,allTrees,atlas,coast,paths,addresses,paintable,quays,survey]=await Promise.all([HeightField.open(),records<Block[]>('buildings'),records<Distant[]>('skyline'),fetch('/world/sectors.json').then(r=>r.json()),texture('world/land.png'),records<Record<string,Furnishing>>('street'),records<Tree[]>('trees'),records<Atlas>('atlas'),records<number[][][]>('coast'),fetch('/world/paths.json').then(r=>r.json()),records<Approach[]>('addresses'),inkBoundary(),loadQuays(),loadNorth(),light.load()])
 connectNorth(atlas)
 await extendCity(rows,far,furnish,allTrees,atlas,addresses,survey)
 for(const row of rows)if(row[0]===3335143&&row[9])row[8]='141 FLUSHING AVENUE'
 light.uniforms.paintable={value:paintable}
 status('Setting the skyline',55)
 adjustDomino(rows,height)
 adjustBedford(rows,height)
 south.adjust(rows,height)
 north.adjust(rows,height)
 facades.adjust(rows,height)
 const customNorth=new Set([...dominoBins,...bedfordBins,...south.bins,...north.bins,...facades.bins])
 adjustLandmarks(rows);adjustDumbo(rows);adjustAshland(rows);adjustWilloughby(rows);adjustAtlantic(rows);adjustRooflines(rows);adjustTerminal(rows);adjustCivic(rows);adjustFulton(rows);adjustBrownstones(rows);adjustCommons(rows);adjustVinegar(rows);adjustConcord(rows)
 const trees=allTrees.filter(validLandmarkTree).filter(validAtlanticTree)
 const plazaTrees:Tree[]=[[-31.9,110.7,16,0,0,5814],[-20.6,110.1,18,0,0,8693],[-4.6,111.9,21,0,0,1762]]
 const shells=rows.filter(b=>b[0]!==3413769&&b[0]!==3423335&&b[0]!==3400004)
 const obstacles=barriers.map((r,i)=>{
  const h=height.at(r[0][0],r[0][1])
  return [-10900-i,0,h-1,h+2.14,1,0,0,r,'',1] as Block
 })
 // Flight extends beyond the detailed walkable area. Give distant shells
 // in that range the same collision envelope as their visible volumes.
 const backdrop:Block[]=[]
 const distant=far.filter(b=>b[3]!==canalBin&&b[3]!==3400004&&!customNorth.has(b[3]))
 for(const [base,h,ring,id,style=1,ground=1] of distant){
  const x=ring[0],z=ring[1]
  if(x< -3340||x>4256||z< -4120||z>1890)continue
  backdrop.push([id,style,base,base+h,1,0,0,[ring],'',ground])
 }
 const materials=new Finishes(light.uniforms)
 const station=fireboat(rows,materials,height)
 const streets=new Streets([...shells,...backdrop,...obstacles,...fleetSolids(height),...station.extra,...canalSolids(),...mastEnvelope(),...campusBarriers(),...commonsSolids(height),...archwayCollisions(height),...rinkCollisions(),...juniorsCollisions(rows),...wallaboutSolids(height),...cargoSolids(height),...harborSolids(),...yardServiceSolids(height),...shuttleStopSolids(height),...gardenSolids(height),...clintonSolids(),
  ...dominoSolids(height),...bedfordSolids(height),...williamsburgBridgeSolids(height),...south.solids(height),...north.solids(height),...bqeSolids(height),...facades.solids(height)],height)
 reserveNorth(streets,furnish,trees,addresses)
 const bld=new Buildings(shells.filter(b=>!customNorth.has(b[0])&&!terminalCustom.has(b[0])&&!brownstoneCustom.has(b[0])&&!vinegarBins.has(b[0])&&!concordBins.has(b[0])&&!fireboatBins.has(b[0])).map(sculptRoof),distant,light.uniforms,height)
 adjustMarina(height)
 const land=new Land(adjustEastbank(height),bld,light.uniforms,sectors,landMap,quays)
 const street=new Streetscape(materials,streets,furnish,trees)
 const plantings=[...trees,...fleetTrees(),...plazaTrees,...campusTrees,...commonsTrees(),...waterfrontTrees(),...dominoTrees(),...north.parkTrees()]
 const trees3d=new Canopy(light.uniforms,plantings,height)
 Object.values(furnish)[0].p.push(...archwayPeople(height),...commonsPeople())
 light.sky(scene)
 const excluded=new Set([3000026,3396776,3397861,3396962,3000370,3430107,3000256,3338887,3059185,3059183,3388341,-3388341,3413769,3423335,3388339,...dumboBins,...ashlandBins,...willoughbyBins,...atlanticBins,...currentBins,...rooflineBins,...terminalBins,...civicBins,...fultonBins,...brownstoneBins,...commonsBins,...vinegarBins,...concordBins,...fireboatBins,juniorsBin,3335143,3400004,...customNorth])
 const fronts=Object.values(furnish).flatMap(t=>t.a)
 const architecture=new Architecture(materials,height,rows,fronts,excluded,atlas.zones)
 const neighborhoods=new Neighborhoods(materials,streets,rows,fronts,excluded,furnish,atlas)
 const shoreFloor=quayFloor(quays)
 const expressway=bqe(materials,height)
 scene.add(expressway.group)
 const navy=yard(materials,height,shoreFloor)
 scene.add(shuttleStop(materials,height),clintonFacades(materials,height,rows),pratt(materials,height),navy.group,neighborhoods.group,wallabout(materials,height,rows),williamsburgBridge(materials,height),
  domino(materials,height,rows),bedford(materials,height,rows),
  south.build(materials,height,rows),north.build(materials,height,rows),facades.build(materials,height,rows))
 const bridgeMotion=new BridgeMotion()
 const shed=temporary(materials,height)
 scene.add(station.group,eastbank(light.uniforms),vinegar(materials,height,rows),concord(materials,height,rows))
 scene.add(archway(materials,height),medical(materials,height),commons(materials,height,rows))
 scene.add(brownstones(materials,height,rows,fronts),juniors(materials,height,rows),fulton(materials,height,rows,fronts),civic(materials,height,rows),terminal(materials,height,rows),contours(materials,height),currentSites(materials,height,rows),atlantic(materials,height,rows),parkwalk(materials,height),shed,towerDetails(materials,height,rows),willoughby(materials,height,rows),ashland(materials,height,rows),dumbo(materials,height,rows),architecture.group,landmarks(materials,height,rows),bridges(materials,height,bridgeMotion))
 light.uniforms.lampMap.value=lampPools(furnish,materials.lanterns)
 const life=new StreetLife(streets,furnish,light.uniforms,waterfrontVisitors(),plantings,materials.lanterns)
 const skate=rink(materials,height)
 scene.add(skate)
 let glide:ReturnType<typeof fillRink>
 void life.load().then(()=>{glide=fillRink(skate,life);navy.staff(life)})
 scene.add(bld.group,land.group,land.quays,cityPoint(materials,height,rows),street.group,trees3d.group,life.group)

 const reflections=new Reflections(renderer,scene,light.uniforms)
 const weather=new Weather(light,trees3d,()=>{
  light.dirty=true;river.active=false;reflections.invalidate();timing.activeUntil=performance.now()+650
 })
 scene.add(weather.group)
 // Both counters only advance. Include the settled terrain even if the camera rests.
 const generation=()=>land.settledRevision+life.generation
 const reflect=()=>reflections.capture(cam.position,performance.now(),generation())
 const nav=new Navigation(cam,canvas,streets,(x,z,r)=>landmarkFloor(x,z,r)??bridgeFloor(x,z,r)??rinkFloor(x,z,r)??north.meekerFloor(x,z),atlas.core,shoreFloor)
 const traffic=new Traffic(life,streets)
 traffic.camera=cam;traffic.enabled=!nav.reduced
 const buses=new Buses(materials,streets,cam)
 const ferry=new Ferry(light.uniforms)
 const rides=new Rides(nav,traffic,buses,ferry,light.uniforms,new YardShuttle(materials,streets))
 scene.add(rides.shuttle.group,traffic.group,buses.group,ferry.group,rides.train.group)
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{
  nav.reduced=e.matches
  if(nav.reduced){
   traffic.enabled=false
   document.querySelector('[data-action=traffic]')?.setAttribute('aria-checked','false')
  }
 })
 const chart=new Chart(nav,atlas,coast,rows,fronts,addresses,[...Object.values(furnish).flatMap(t=>t.s),...bedfordEntrances,...marcyEntrances,...south.entrances,...north.entrances])
 let nextReflection=0
 const hud=new Hud(nav,chart,paths,on=>{
  shed.visible=on;light.dirty=true;river.active=false;reflections.invalidate()
 },traffic,light,(m,align)=>{
  light.setMinute(m,align);materials.syncClocks(light.minute)
  const now=performance.now()
  if(!light.scrubbing||now>=nextReflection){
   river.active=false;reflections.invalidate();nextReflection=now+350
  }
 },(mode:WeatherMode)=>weather.set(mode))
 const game=hud.game=new LastLight(hud,ferry,buses)
 const photos=hud.photos=new Photography(hud)
 const notes=hud.notes=new FieldNotes(hud,()=>hud.show('notes'))
 scene.add(notes.group)
 const historyLayers=hud.historyLayers=new HistoryLayers(hud)
 scene.add(historyLayers.group)
 function place(x:number,z:number,h:number,y:number,p:number){
  rides.clear();nav.stopTrail();nav.tween=undefined;nav.setPose(shot([x,z,h,y,p]));nav.setLabel('',x,z);nav.changed()
 }
 function resize(){
  if(lost||hud.discover.indoors)return
  cam.aspect=canvas.clientWidth/canvas.clientHeight;nav.lens();nav.fitEntry()
  timing.resize()
 }
 resize();addEventListener('resize',resize)
 new ResizeObserver(resize).observe(canvas)
 bindPlaceLinks(hud)
 const pos=cam.position
 let prev=performance.now(),raf=0,resumeAudio=false
 let revision=-1,skyTime=19
 // One street loop owns the outdoor camera. A room has its own renderer and
 // frame clock. Resume from the last street pose without simulating lost time.
 hud.discover.onChange=inside=>{
  if(inside){
   cancelAnimationFrame(raf)
   resumeAudio=hud.sound.enabled
   if(resumeAudio)void hud.toggleSound(false)
   return
  }
  if(lost)return
  if(resumeAudio)void hud.toggleSound(false)
  resize();prev=performance.now()
  raf=requestAnimationFrame(frame)
 }
 canvas.addEventListener('webglcontextlost',()=>{
  hud.close()
  if(hud.sound.enabled)void hud.toggleSound(false)
 })
 function frame(now:number){
  if(lost)return
  const dt=clamp((now-prev)/1000,0,.07);prev=now
  const arriving=!!nav.tween
  nav.step(dt)
  // Always resolve the final street-level selection on an animated arrival,
  // including the last few metres of a vertical descent.
  if(arriving&&!nav.tween)life.pending=true
  if(!nav.reduced&&!nav.paused&&!document.hidden)skyTime+=dt
  light.uniforms.uTime.value=skyTime
  const skating=!nav.reduced&&!nav.paused&&!document.hidden&&glide?.(pos,dt)
  const hadTraffic=traffic.group.visible,hadBuses=buses.group.visible
  const moving=traffic.update(pos.x,pos.z,pos.y,nav.paused?0:dt)
  const rolling=buses.update(traffic.enabled||game.downtown,nav.paused||!traffic.enabled?0:game.downtown&&game.step===0?dt*.06:dt,rides.index,rides.rate)
  const sailing=ferry.update(cam,nav.paused||!traffic.enabled?0:game.waterfront?dt*.18:dt,traffic.enabled,nav.ride==='ferry'?rides.rate:1)
  const walking=life.animate(dt,traffic.enabled&&!nav.paused&&!nav.reduced&&!document.hidden,cam)
  const crossing=bridgeMotion.update(cam,dt,!nav.paused&&!nav.reduced&&!document.hidden)
  const bqeMoving=expressway.update(pos,dt,traffic.enabled&&!nav.paused&&!nav.reduced&&!document.hidden,life,cam)
  const yardMoving=navy.update(pos,dt,light.minute,traffic.enabled&&!nav.paused&&!nav.reduced&&!document.hidden)
  const rail=rides.update(dt)
  rides.follow();game.update(now);hud.update(now)
  notes.update()
  const historyChange=historyLayers.update(now)
  photos.update(now)
  const snowing=weather.update(cam,dt,!nav.reduced&&!nav.paused&&!document.hidden)
  hud.sound.update(now,hud,ferry,buses,rides.train.group.visible?rides.train.body:undefined)
  if(!timing.begin(now,historyChange||reflections.pending||land.settledRevision!==land.revision||hadBuses!==buses.group.visible||hadTraffic!==traffic.group.visible||life.pending||land.active>0||land.revision!==revision||light.dirty||!!nav.tween||nav.playing,!!hud.panel,snowing||bqeMoving||yardMoving||rail||walking||crossing||skating||sailing||moving||rolling||river.active&&!nav.reduced)){
   raf=requestAnimationFrame(frame);return
  }
  revision=land.revision
  land.update(pos.x,pos.z,now,nav.reduced);bld.update(pos.x,pos.z)
  const rebuild=street.update(pos.x,pos.z,pos.y)
  const woods=trees3d.update(pos.x,pos.z,pos.y)
  const people=life.update(pos.x,pos.z,pos.y)
  const details=architecture.update(pos.x,pos.z,pos.y)
  const neighborhoodChange=neighborhoods.update(pos.x,pos.z,pos.y)
  if(people||woods||rebuild||details||neighborhoodChange)light.last.x=1e5
  materials.updateSprays(pos)
  light.uniforms.cameraAltitude.value=nav.h
  light.update(renderer,scene,cam)
  reflections.update(pos,now,generation(),!!nav.tween)
  river.update(renderer,scene,cam,land.group,now)
  renderer.info.reset();optic.render(renderer,scene,cam,timing.scale);timing.frames++
  game.afterRender()
  photos.afterRender()
  raf=requestAnimationFrame(frame)
 }
 ;(window as any).bk={bridgeFloor,ferry,buses,traffic,timing,renderer,river,shed,nav,hud,chart,atlas,architecture,neighborhoods,weather,scene,cam,light,optic,streets,bld,land,life,street,trees3d,place,reflect,view:()=>[...pos.toArray(),nav.yaw,nav.pitch],stats:()=>[renderer.info.render,renderer.info.memory,land.loaded]}
 status('Lighting the streets',86)
 frame(performance.now())
 if(!lost)boot.classList.add('hidden')
 setTimeout(()=>hud.helpHint(),720)
}
start().catch(e=>{
 console.error(e)
 failure('Brooklyn could not load. Check WebGL and the local server.')
})
