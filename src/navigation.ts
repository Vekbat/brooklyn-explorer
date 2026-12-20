import * as T from 'three'
import {type Block,Streets,rad,clamp,touch} from './data'
import type {Rides} from './rides'
import {restrictedGround} from './north'
import {Coverage,flightPath,flightLimit,walkMargin} from './coverage'
import southWilliamsburg from '../data/southWilliamsburg.json'
import northWilliamsburg from '../data/northWilliamsburg.json'
import places from '../data/places.json'
import {ferryView} from './ferry'

export type Mode='walk'|'fly'|'orbit'
export type Shot={x:number,z:number,h:number,yaw:number,pitch:number,mode:Mode,absolute?:number,widePortrait?:boolean}
export type Trail={title:string,mode:Mode,points:number[][],length:number,offset:number[],end:number}
export const eye=1.72
const ceiling=500 // absolute metres, including restored aerial views
const short=(a:number)=>T.MathUtils.euclideanModulo(a+180,360)-180
export const reset:Shot={...shot(places['City Point'],'walk'),widePortrait:true}
export function shot(p:number[],m:Mode=p[2]<=2?'walk':'fly'):Shot{
 return {x:p[0],z:p[1],h:p[2],yaw:p[3],pitch:p[4],mode:m}
}
const streetEntry=shot(places['7 DeKalb'])
const narrowEntry=shot(places['7 DeKalb portrait'])
const tallEntry={...narrowEntry,yaw:narrowEntry.yaw+2}
const entranceView=()=>innerWidth<innerHeight*.55?tallEntry:innerWidth<innerHeight*1.36?narrowEntry:streetEntry
export const destinations:{title:string,point:Shot,sub:string}[]=[
 ['City Point',reset,'Albee Square'],
 ['Skyline',shot([-376,580,270,30,-14]),'Above Downtown Brooklyn'],
 ['7 DeKalb',streetEntry,'Fleet Street'],
 ['Fort Greene Park',shot(places['Fort Greene Park']),'Fort Greene'],
 ['Boerum Hill',shot(places['Boerum Hill']),'Bergen Street'],
 ['Brooklyn Heights',shot(places['Brooklyn Heights']),'Montague Street'],
 ['The Promenade',shot([-1192.6,-774.4,eye,12,0]),'Brooklyn Heights'],
 ['DUMBO',shot(places.DUMBO),'Washington Street'],
 ['Brooklyn Bridge',shot([-915.28,-1407.46,eye,316.2,14]),'Pedestrian walkway'],
 ['Fulton Ferry',shot([-1040,-1363,eye,28,13]),'Brooklyn Bridge Park'],
 ['Cobble Hill',shot(places['Cobble Hill']),'Strong Place'],
 ['Vinegar Hill',shot(places['Vinegar Hill']),'Hudson Avenue'],
 ['Bridge Plaza',shot(places['Bridge Plaza']),'Concord Street'],
 ['Fulton Mall',shot(places['Fulton Mall']),'Downtown Brooklyn'],
 ['Borough Hall',shot(places['Borough Hall']),'Downtown Brooklyn'],
 ['Brooklyn Paramount',shot(places['Brooklyn Paramount']),'Flatbush Avenue'],
 ['BAM',shot(places.BAM),'Lafayette Avenue'],
 ['Williamsburgh Savings Bank',shot([350,683,68,55,10]),'One Hanson Place'],
 ['Flatbush & DeKalb',shot(places['Flatbush & DeKalb']),'Downtown Brooklyn'],
 ["Jane’s Carousel",shot([-791.5,-1466,eye,355,6]),'Brooklyn Bridge Park'],
 ['The waterfront',shot([-1400,-1260,140,141,-27]),'Brooklyn Bridge Park'],
 ['Washington Street',shot([-557.3,-1346.8,eye,3.7,9]),'Manhattan Bridge view'],
 ['Olympia',shot([-736,-1171,80,48,-2]),'Above DUMBO'],
 ['Clocktower',shot([-681,-1506,83,159,-12]),'Above Main Street'],
 ['Dime Savings Bank',shot([-8,131,eye,27.7,14]),'Albee Square'],
 ['Lower Manhattan',shot([-1192.6,-774.4,eye,315,3]),'From Brooklyn Heights'],
 ['Manhattan Bridge',shot([-693,-1719,57,125,-6]),'Above the waterfront'],
 ['East River',shot([-1350,-1580,195,89,-16]),'Both bridges'],
 ['Atlantic Terminal',shot([419.1,654.48,eye,122,13]),'LIRR · Hanson Place'],
 ['Barclays Center',shot([564,835.45,eye,153,15]),'Atlantic Avenue plaza'],
 ['The Wheeler',shot([-243,5,eye,-165,33]),'422 Fulton Street'],
 ['Brooklyn General Post Office',shot([-619,-421,eye,50,17]),'Cadman Plaza East'],
 ['The Brook',shot([129.16,218.11,eye,-23.49,34]),'567 Fulton Street'],
 ['Brooklyn Point',shot([-120.23,-108.61,eye,99,46]),'Willoughby Street'],
 ['Cadman Plaza Park',shot([-621,-772,eye,333,4]),'Brooklyn War Memorial'],
 ['Junior’s',shot([116.84,125.91,eye,-32,10]),'Flatbush & DeKalb'],
 ['7 DeKalb from above',shot([-49,120,70,36,-6]),'City Point'],
 ['The Brooklyn Tower',shot([-231,405,195,38,1]),'9 DeKalb Avenue'],
 ['Primera Iglesia Bautista',shot([-464.49,389.31,eye,-.55,19]),'301 Pacific Street'],
 ['Cobble Hill Park',shot([-1077.6,318.54,eye,-67,3]),'Verandah Place'],
 ['Fulton Mall buses',shot([-210.33,36.42,eye,312.68,5]),'Hoyt Street · B25 and B52'],
 ['Brooklyn Technical High School',shot([505.51,222.52,eye,96,14]),'Fort Greene Place'],
 ['The Brooklyn Hospital Center',shot([449.9,141.32,eye,-14,11]),'121 DeKalb Avenue'],
 ['Roebling Rink',shot([-917.15,-1419.52,eye,309,8]),'Brooklyn Bridge Park'],
 ['The Archway',shot([-414.07,-1360.53,eye,247.19,15]),'Water Street · DUMBO'],
 ['Pearl Street Plaza',shot([-400.46,-1337.4,eye,-6,14]),'Holiday flea · DUMBO'],
 ['Brooklyn Commons Park',shot([-263.97,-365.38,eye,134,7]),'Myrtle Avenue · MetroTech'],
 ['New York Harbor',shot([-1480,-600,58,296,-3]),'Above Brooklyn Bridge Park'],
 ['NYC Ferry',shot(ferryView()),'East River · Fly'],
 ['Fireboat House',shot([-1010,-1348,eye,78,17]),'1 Water Street · Fulton Ferry'],
 ['Ferry gangway',shot([-1036.81,-1378.09,eye,306.4,1]),'Fulton Ferry Landing'],
 ['Manhattan Bridge path',shot([-778.34,-2081.184,eye,158,9]),'Looking toward Brooklyn'],
 ['Manhattan Bridge arch',shot([-1037.861,-2730.321,eye,158,14]),'Canal Street · Manhattan'],
 ['Wallabout',shot([1047,-762,eye,-50,12]),'Building 77 · Flushing Avenue'],
 ['South Williamsburg',shot([1281,-1636,eye,-16,4]),'Kent Avenue · Division Avenue'],
 ['Williamsburg Bridge',shot([1228,-2480,eye,240,19]),'Domino Park · East River'],
 ['Domino Park',shot([1254.89,-2627.01,eye,116,29.5]),'Sugar Refinery · East River'],
 ['Domino cranes',shot([1304.06,-2768.72,eye,45,20]),'Waterfront esplanade'],
 ['Williamsburg',shot([2150.3,-2958.6,eye,-51,1]),'Bedford Avenue · North 7th Street · L'],
 ['175 Broadway',shot([1742.5,-2094.4,eye,-12,23]),'Williamsburgh Savings Bank · Broadway'],
 ['Marcy Avenue',shot([2090,-1939.3,eye,111,4]),'Broadway · J M Z'],
 ['Navy Street',shot([154,-1248,eye,177,2]),'Vinegar Hill · Front Street to Sands Gate'],
 ['Brooklyn Navy Yard',shot([313,-968,eye,85,4]),'Sands Gate · Visitor walk'],
 ['Yard shuttle',shot([861,-922.4,eye,115,0]),'Brooklyn Navy Yard · Ride the loop'],
 ['Dry Dock',shot([605,-1010,eye,33,11]),'Brooklyn Navy Yard · Crane and tug'],
 ['Kent Gate',shot([1335,-1473,eye,-156,4]),'South Williamsburg · Barge Basin'],
 ['Bedford crossing',shot([1920,-1374,eye,140,1]),'South Williamsburg · Over the BQE'],
 ['Clinton Hill',shot([1240,7,eye,94,13]),'Clinton Avenue · Mansion row'],
 ['Pratt campus',shot([1551,9,eye,113,4]),'Sculpture garden · Clinton Hill'],
 ['Myrtle Avenue',shot([1478.54,-287.96,eye,-98,3]),'Clinton Hill · Myrtle Plaza'],
 ['Container yard',shot([1065,-959,eye,38,3]),'Brooklyn Navy Yard · Forklifts and cargo'],
 ['Kent freight lot',shot([1250,-1540,eye,8,3]),'South Williamsburg · Trailer rows'],
 ...Object.entries(southWilliamsburg.places).map(([title,p])=>[title,shot(p),'South Williamsburg']),
 ...Object.entries(northWilliamsburg.places).map(([title,p])=>[title,shot(p),'Williamsburg'])
].map(([title,point,sub])=>({
 title:title as string,sub:sub as string,
 get point(){
  if(title==='NYC Ferry'){const p=shot(ferryView());p.absolute=p.h-1.6;return p}
  if(title==='7 DeKalb')return entranceView()
  if(title==='Barclays Center' && innerWidth<innerHeight)return shot([558.97,802.1,eye,172,12])
  return point as Shot
 }
}))

type Surface=(x:number,z:number,ref?:number)=>number|undefined
type Tween={path:ReturnType<typeof flightPath>,duration:number,elapsed:number,start:Shot,end:Shot,arch:number,done?:()=>void}
const angles=(yaw:number,pitch:number)=>new T.Vector3(Math.sin(yaw*rad)*Math.cos(pitch*rad),Math.sin(pitch*rad),-Math.cos(yaw*rad)*Math.cos(pitch*rad))
export class Navigation{
 pos:T.Vector3
 yaw=reset.yaw
 pitch=reset.pitch
 mode:Mode='walk'
 speed=1
 zoom=1
 joystick={x:0,y:0}
 up=0
 keys=new Set<string>()
 moving=false
 paused=false
 photoMode=false
 reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 pivot=new T.Vector3()
 radius=42
 tween?:Tween
 rides?:Rides
 get ride(){return this.rides?.kind}
 trail?:Trail
 progress=0
 playing=false
 freeLook=false
 detour=false
 lastPose?:Shot
 private undoUntil=0
 private undoZoom=1
 private undoLabel=''
 label='City Point'
 private widePortrait=false
 private entry?:Shot
 labelX=reset.x
 labelZ=reset.z
 changed=()=>{}
 notice=(message:string,undo=false)=>{}
 inspect=(b:Block|undefined,x:number,z:number,y:number)=>false
 menu=(key:string)=>{}
 canvasPointers=new Map<number,{x:number,y:number,sx:number,sy:number,at:number,multi:boolean}>()
 coverage:Coverage
 private edgeWarned=false
 private pendingLook=new Set<string>()
 get h(){return this.pos.y-this.floor(this.pos.x,this.pos.z,this.pos.y)}
 constructor(public camera:T.PerspectiveCamera,public canvas:HTMLCanvasElement,public streets:Streets,public deck:Surface,core:number[][][],private bank:Surface){
  this.coverage=new Coverage(core)
  this.pos=camera.position
  this.jump(reset,'City Point',true)
  this.inputs()
 }
 view():Shot{return {x:this.pos.x,z:this.pos.z,h:this.h,yaw:this.yaw,pitch:this.pitch,mode:this.mode,absolute:this.pos.y,widePortrait:this.widePortrait||undefined}}
 floor(x:number,z:number,reference?:number){
  const d=this.deck(x,z,reference)
  return Math.max(d??-10,this.bank(x,z)??this.streets.heights.at(x,z))
 }
 validLand(x:number,z:number,ref?:number){
  if(restrictedGround(x,z))return false
  if((this.deck(x,z,ref)??0)>0)return true
  return this.coverage.edge(x,z,false).d<=walkMargin&&
   (this.bank(x,z)??this.streets.heights.at(x,z))>.14
 }
 minFlyAlt(d:number){return eye+clamp(d*.45,0,130)}
 flyFloor(x:number,z:number,ref?:number,d=this.coverage.edge(x,z).d){
  return this.floor(x,z,ref)+this.minFlyAlt(d)
 }
 fits(x:number,z:number,y:number,walk=false,d=walk?0:this.coverage.edge(x,z).d){
  if(!Number.isFinite(x+y+z)||y>ceiling)return false
  if(walk?!this.validLand(x,z,y):d>flightLimit+1e-8||d>0&&y<this.flyFloor(x,z,y,d)-.001)return false
  return !this.streets.solid(x,z,y,walk?.32:.17)
 }
 nearest(x:number,z:number,limit=64,ref?:number):[number,number]|null{
  if(restrictedGround(x,z))return null
  const good=(a:number,b:number)=>this.fits(a,b,this.floor(a,b,ref)+eye,true)
  if(good(x,z))return [x,z]
  for(let r=.5;r<limit;r+=.75){
   const n=24
   for(let i=0;i<n;i++){
    const a=x+r*Math.sin(i*2*Math.PI/n),b=z+r*Math.cos(i*2*Math.PI/n)
    if(good(a,b))return [a,b]
   }
  }
  return null
 }
 clear(){
  this.keys.clear();this.pendingLook.clear();this.joystick.x=this.joystick.y=0;this.up=0;this.canvasPointers.clear()
 }
 setLabel(title:string,x:number,z:number,widePortrait=false){
  this.label=title;this.labelX=x;this.labelZ=z;this.widePortrait=widePortrait
 }
 setPose(v:Shot){
  if(v.mode==='walk'&&!this.validLand(v.x,v.z,v.absolute))return
  this.mode=v.mode;this.yaw=v.yaw;this.pitch=clamp(v.pitch,-88,88)
  const {x,z}=v.mode==='walk'?v:this.coverage.limit(v.x,v.z)
  const base=this.floor(x,z,v.absolute)
  const min=v.mode==='walk'?eye:this.minFlyAlt(this.coverage.edge(x,z).d)
  this.pos.set(x,clamp(v.absolute??base+v.h,base+min,ceiling),z)
  if(this.mode==='orbit')this.anchor()
  this.sync()
 }
 // Reframe a preset on rotation only while its original pose is untouched.
 // Saved cameras, free movement and user zoom keep their exact position.
 fitEntry(){
  const from=this.entry
  if(!from||this.tween)return
  if(this.mode!==from.mode||this.pos.x!==from.x||this.pos.z!==from.z||this.yaw!==from.yaw||this.pitch!==from.pitch||this.zoom!==1){
   this.entry=undefined
   return
  }
  const to=entranceView()
  if(from===to)return
  this.entry=to;this.setPose(to);this.setLabel(this.label,to.x,to.z);this.changed()
 }
 jump(to:Shot,name='',immediate=false,done?:()=>void,preserveTrail=false){
  if(this.ride)this.rides!.clear()
  if(!preserveTrail)this.stopTrail()
  this.clear()
  const target={...to}
  if(target.mode==='walk'){
   const p=this.nearest(target.x,target.z,64,target.absolute)
   if(!p){this.notice('Choose a street or path inside the map');return false}
   target.x=p[0];target.z=p[1];target.h=eye;target.absolute=this.floor(...p,target.absolute)+eye
  }else{
   Object.assign(target,this.coverage.limit(target.x,target.z))
   const targetFloor=this.floor(target.x,target.z,target.absolute)
   target.absolute=clamp(target.absolute??targetFloor+target.h,this.flyFloor(target.x,target.z,target.absolute),ceiling)
   target.h=target.absolute-targetFloor
   if(!this.fits(target.x,target.z,target.absolute)){
    let roof=targetFloor+target.h
    for(const b of this.streets.candidates(target.x,target.z))roof=Math.max(roof,b[3])
    target.h=roof+12-targetFloor;target.absolute=roof+12
   }
  }
  this.entry=to===streetEntry||to===narrowEntry||to===tallEntry?to:undefined
  // Saved view titles are user-editable. Keep the lens with the shot and
  // recognize untagged bookmarks made at the opening viewpoint.
  if(name==='Yard shuttle')this.rides?.shuttle.park()
  this.setLabel(name,target.x,target.z,target.widePortrait??(target.x===reset.x&&target.z===reset.z))
  this.zoom=1;this.lens()
  this.tween=undefined
  const d0=Math.hypot(this.pos.x-target.x,this.pos.z-target.z)
  // Deck-only destinations cannot be approached or left through the air.
  // Cut directly between legal poses, as for a view under a cantilever.
  const deckOnly=(v:Shot)=>v.mode==='walk'&&this.coverage.edge(v.x,v.z).d>flightLimit
  const a=this.view()
  if(immediate||this.reduced||deckOnly(a)||deckOnly(target)||d0<1&&Math.abs(this.h-target.h)<.1){this.setPose(target);done?.();this.changed();return true}
  // Reserve vertical takeoff and approach, then fit a smooth arc over the roofs.
  // Invert the horizontal smoothstep at each ray sample to find its height.
  const path=flightPath(this.coverage,a,target),d=path.length
  const y0=this.pos.y,y1=target.absolute!
  let arch=d<5?0:Math.min(d*.42,405)
  const count=Math.ceil(d/.87)
  const phase=(x:number)=>.18+.64*(.5-Math.sin(Math.asin(1-2*x)/3))
  for(let j=0;j<count;j++){
   const f=(j+.5)/count
   const {x,z}=path.at(f)
   const k0=phase(j/count),k1=phase((j+1)/count)
   const terrain=this.floor(x,z,Math.min(y0,y1))
   const roof=this.streets.roof(x,z,Math.min(.69,d/count*.5+.185),terrain)
   const clear=roof+(roof>terrain?.86+Math.min(5,.04*d):eye)
   for(const k of [k0,k1])arch=Math.max(arch,(clear-T.MathUtils.lerp(y0,y1,k))/Math.sin(Math.PI*k))
  }
  // A saved view under a cantilever cannot take off or arrive straight through it.
  if(this.streets.roof(a.x,a.z,.12,y0)>y0||this.streets.roof(target.x,target.z,.12,y1)>y1){
   this.setPose(target);done?.();this.changed();return true
  }
  // Border streets can sit below the minimum flight altitude at takeoff.
  this.pos.y=Math.max(y0,this.flyFloor(a.x,a.z,y0))
  this.mode='fly'
  // Both easing curves have peak derivative 1.5. Bound the combined rate
  // including the middle 64% reserved for horizontal motion.
  const vertical=Math.abs(y1-y0)
  const normal=clamp(.53+Math.sqrt(d)*.029+(arch*.94+vertical)/900,.6,2.55)
  const maxRate=Math.hypot(2.25*d/.64,1.5*(Math.PI*arch+vertical))
  const duration=Math.max(normal,maxRate/4380)
  this.tween={path,start:a,end:target,duration,elapsed:0,arch,done}
  this.changed();return true
 }
 cancelTween(){
  if(!this.tween)return
  this.tween=undefined
  this.mode='fly';this.playing=false
  this.recover();this.changed()
 }
 home(){
  this.lastPose=this.view();this.undoZoom=this.zoom;this.undoLabel=this.label
  this.undoUntil=performance.now()+4000
  this.jump(reset,'City Point',true)
  this.notice('Back at City Point',true)
 }
 undo(){
  const previous=this.lastPose
  this.lastPose=undefined
  if(!previous||performance.now()>this.undoUntil)return
  this.jump(previous,this.undoLabel,true)
  this.zoom=this.undoZoom;this.lens()
  this.notice('View restored')
 }
 recover(){
  const {x,z}=this.pos
  if(this.mode==='walk'){
   const p=this.nearest(x,z,64,this.pos.y)
   if(!p){this.home();return}
   this.pos.set(p[0],this.floor(...p,this.pos.y)+eye,p[1])
  }else{
   const p=this.coverage.limit(x,z)
   this.pos.set(p.x,Math.max(this.pos.y,this.flyFloor(p.x,p.z,this.pos.y)),p.z)
   if(!this.fits(p.x,p.z,this.pos.y)){
    const rows=this.streets.candidates(p.x,p.z)
    this.pos.y=Math.min(ceiling,Math.max(this.pos.y,...rows.map(r=>r[3]))+3)
   }
  }
  if(this.mode==='orbit')this.anchor()
  this.sync()
 }
 cast(dir:T.Vector3,limit=1800,throughFurniture=false){
  const {x,y,z}=this.pos
  for(let d=.38;d<limit;d+=clamp(d*.009,.34,2.6)){
   const a=x+d*dir.x,b=z+d*dir.z,h=y+d*dir.y
   if(h<this.floor(a,b,y)+.09)return {a,b,d,h,ground:true,block:undefined}
   const block=this.streets.blockAt(a,b,h,.045)
   // Bollards, bike racks and planters have walking clearance envelopes
   // reaching to eye height. They should not hide a building behind them.
   if(throughFurniture&&block&&((block[0]<=-10900&&block[0]>-11000)||(block[0]<=-44100&&block[0]>-44200)))continue
   if(block)return {a,b,d,h,ground:false,block}
  }
  return null
 }
 anchor(){
  const v=angles(this.yaw,this.pitch)
  const r=this.cast(v,980)
  this.radius=clamp(r?.d??(this.h>40?290:52),1.35,1000)
  this.pivot.copy(this.pos).addScaledVector(v,this.radius)
  this.constrainPivot()
 }
 constrainPivot(){
  // Keep the orbit target close to the detailed edge, even for a sky ray.
  const p=this.coverage.limit(this.pivot.x,this.pivot.z,35)
  if(p.x===this.pivot.x&&p.z===this.pivot.z)return
  this.pivot.x=p.x;this.pivot.z=p.z
  this.lookAtPivot()
 }
 lookAtPivot(){
  const d=this.pivot.clone().sub(this.pos)
  this.radius=Math.max(1.2,d.length())
  this.yaw=Math.atan2(d.x,-d.z)/rad
  this.pitch=clamp(Math.asin(clamp(d.y/this.radius,-1,1))/rad,-88,88)
  this.sync()
 }
 aimOrbit(yaw:number,pitch:number,radius:number){
  const p=this.pivot.clone().addScaledVector(angles(yaw,pitch),-radius)
  for(let i=0;i<4;i++){
   const q=this.coverage.limit(p.x,p.z)
   if(q.x!==p.x||q.z!==p.z){
    radius=Math.max(1.2,radius-Math.hypot(p.x-q.x,p.z-q.z)-.1)
   }else{
    const min=this.flyFloor(p.x,p.z,p.y)
    if(p.y>=min-.001)break
    pitch=Math.asin(clamp((this.pivot.y-min)/radius,-.999,.999))/rad
   }
   p.copy(this.pivot).addScaledVector(angles(yaw,pitch),-radius)
  }
  if(!this.fits(p.x,p.z,p.y)||p.y<this.flyFloor(p.x,p.z,p.y)-.001)return
  this.pos.copy(p);this.yaw=yaw;this.pitch=pitch;this.radius=radius
 }
 turn(dx:number,dy:number){
  if(this.paused)return
  this.cancelTween()
  if(this.trail&&!this.detour&&!this.freeLook&&(dx||dy)){
   this.freeLook=true;this.changed()
  }
  const yaw=this.yaw+dx/this.zoom,pitch=clamp(this.pitch+dy/this.zoom,-88,88)
  if(this.mode==='orbit')this.aimOrbit(yaw,pitch,this.radius)
  else{this.yaw=yaw;this.pitch=pitch}
  this.sync()
 }
 dolly(factor:number){
  this.cancelTween()
  if(this.mode==='orbit')this.aimOrbit(this.yaw,this.pitch,clamp(this.radius/factor,1.2,1100))
  else{this.zoom=clamp(this.zoom*factor,.82,3.6);this.lens()}
 }
 lens(){
  const v=this.camera.aspect<.85?(this.widePortrait&&this.camera.aspect<.57?96:83):this.camera.aspect>1.92?62:69
  this.camera.fov=clamp(2*Math.atan(Math.tan(v*rad*.5)/this.zoom)/rad,18,100)
  this.camera.updateProjectionMatrix()
 }
 sync(){
  this.camera.rotation.set(this.pitch*rad+(this.rides?.pitch??0),-this.yaw*rad,this.rides?.roll??0,'YXZ')
  this.camera.updateMatrixWorld()
 }
 switch(mode:Mode,lift=false){
  if(this.ride)this.rides!.leave()
  this.cancelTween()
  if(mode===this.mode)return
  this.pauseForDetour()
  if(lift&&mode==='fly'&&this.h<eye+.5){
   const target={...this.view(),mode,h:25,absolute:undefined,pitch:Math.min(0,this.pitch)}
   this.jump(target,this.label,false,undefined,true)
   return
  }
  if(mode==='walk'){
   const v=this.nearest(this.pos.x,this.pos.z,90,this.pos.y)
   if(!v){this.notice('Move over land to walk');return}
   const dy=Math.max(0,this.h-3)
   const pitch=dy>20?clamp(this.pitch,-8,24):this.pitch
   const label=Math.hypot(this.labelX-v[0],this.labelZ-v[1])<42?this.label:''
   this.jump({x:v[0],z:v[1],h:eye,yaw:this.yaw,pitch,mode,absolute:this.floor(...v,this.pos.y)+eye},label,dy<=.2,undefined,true)
   return
  }
  this.mode=mode
  this.recover()
  this.changed()
 }
 ray(px:number,py:number){
  this.camera.updateMatrixWorld()
  const rect=this.canvas.getBoundingClientRect()
  return new T.Vector3((px-rect.left)/rect.width*2-1,1-(py-rect.top)/rect.height*2,.65).unproject(this.camera).sub(this.pos).normalize()
 }
 land(px:number,py:number,identifyOnly=false){
  if(this.paused||this.tween||this.ride)return
  const dir=this.ray(px,py),p=this.cast(dir,3300,true)
  if(!this.photoMode&&!identifyOnly&&this.rides?.pick(dir,p?.d??3300))return
  if(!this.photoMode&&this.inspect(p?.block,p?.a??0,p?.b??0,p?.h??0)||identifyOnly||this.mode==='walk')return
  if(!p||!p.ground||!this.validLand(p.a,p.b,this.pos.y)){this.notice('Tap open ground to land');return}
  this.pauseForDetour()
  this.jump({x:p.a,z:p.b,h:eye,mode:'walk',yaw:this.yaw,pitch:clamp(this.pitch,-6,12),absolute:this.floor(p.a,p.b,this.pos.y)+eye},'',false,undefined,true)
 }
 movement(dt:number){
  const axis=(a:string,b:string)=>Number(this.keys.has(a))-Number(this.keys.has(b))
  const shift=this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')
  const side=clamp(axis('KeyD','KeyA')+this.joystick.x,-1,1)
  const fwd=clamp(axis('KeyW','KeyS')-this.joystick.y,-1,1)
  const dy=clamp(axis('KeyE','KeyQ')+axis('Space','KeyC')+this.up,-1,1)
  const dx=axis('ArrowRight','ArrowLeft'),dp=axis('ArrowUp','ArrowDown')
  if(dt>0)this.pendingLook.clear()
  this.moving=!!(dx||dp||side||fwd||dy)
  if(!side&&!fwd)this.edgeWarned=false
  if(!side&&!fwd&&!dy&&this.mode==='fly'&&!this.tween&&!this.playing&&!this.ride){
   // A small settling motion reveals the soft boundary even after releasing
   // the stick. Stay still for reduced motion and away from the outer lip.
   const p=this.pos,a=this.coverage.edge(p.x,p.z)
   if(a.d>flightLimit-21&&!this.reduced){
    const f=Math.min(7*dt,(a.d-(flightLimit-22))*dt*.68)/a.d
    const x=p.x+(a.x-p.x)*f,z=p.z+(a.z-p.z)*f
    const y=Math.max(p.y,this.flyFloor(x,z,p.y))
    if(this.fits(x,z,y)){p.set(x,y,z);this.moving=true}
   }
  }
  if(!this.moving)return
  if(dx||dp)this.turn(dx*dt*77,dp*dt*61)
  if(!side&&!fwd&&!dy)return
  if(this.ride){this.rides!.leave();return}
  this.pauseForDetour()
  this.cancelTween()
  if(this.mode==='orbit'){
   this.aimOrbit(this.yaw+side*dt*53,clamp(this.pitch-dy*dt*31,-88,88),clamp(this.radius*Math.exp(-fwd*dt*this.speed),1.2,1100));return
  }
  if(dy>0&&this.mode==='walk')this.switch('fly')
  const walking=this.mode==='walk'
  const alt=this.h
  const factor=dt*this.speed*(shift?3.15:1)
  const velocity=walking?3.33:clamp(11+Math.max(alt,0)*.28,11,103)
  const dist=velocity*factor/Math.max(1,Math.hypot(side,fwd))
  const pitch=walking?0:this.pitch*rad,angle=this.yaw*rad
  let vx=(fwd*Math.cos(pitch)*Math.sin(angle)+side*Math.cos(angle))*dist
  let vz=(-fwd*Math.cos(pitch)*Math.cos(angle)+side*Math.sin(angle))*dist
  const vy=walking?0:fwd*dist*Math.sin(pitch)+dy*factor*Math.max(18,velocity)
  let atEdge=false
  if(!walking){
   const a=this.coverage.edge(this.pos.x,this.pos.z)
   if(a.d>flightLimit-40){
    const u=(this.pos.x-a.x)/a.d,v=(this.pos.z-a.z)/a.d
    const pull=T.MathUtils.smoothstep(a.d,flightLimit-40,flightLimit)
    const drag=pull*(Math.max(0,vx*u+vz*v)+dt*7)
    vx-=drag*u;vz-=drag*v
    atEdge=a.d>flightLimit-24
   }
  }
  // Even a sprint must sample the 0.34 m-wide flying eye and the 0.40 m
  // vertical clearance of canopy edges. Larger strides can skip a thin slab.
  const steps=Math.max(1,Math.ceil(Math.hypot(vx,vy,vz)/(walking?.33:.30)))
  const p=this.pos
  for(let i=0;i<steps;i++){
   if(vy){
    const y=clamp(p.y+vy/steps,this.flyFloor(p.x,p.z,p.y),ceiling)
    if(this.fits(p.x,p.z,y))p.y=y
   }
   const move=(a:number,b:number)=>{
    const d=walking?0:this.coverage.edge(a,b).d
    if(d>flightLimit+1e-8){
     atEdge=true
     return false
    }
    const floor=this.floor(a,b,p.y)+this.minFlyAlt(d)
    if(walking&&Math.abs(floor-p.y)>.63)return false
    const y=walking?floor:Math.max(p.y,floor)
    if(!this.fits(a,b,y,walking,d))return false
    p.set(a,y,b);return true
   }
   if(!move(p.x+vx/steps,p.z+vz/steps)){
    move(p.x+vx/steps,p.z);move(p.x,p.z+vz/steps)
   }
  }
  if(atEdge&&!this.edgeWarned)this.notice('Edge of modeled Brooklyn')
  this.edgeWarned=atEdge
 }
 step(dt:number){
  if(this.paused)return
  this.movement(dt)
  if(this.tween){
   const tr=this.tween,{start:a,end:b}=tr
   tr.elapsed+=dt
   const t=clamp(tr.elapsed/tr.duration,0,1),k=t*t*(3-2*t)
   const move=T.MathUtils.smoothstep(k,.18,.82)
   const p=tr.path.at(move)
   const {x,z}=this.coverage.limit(p.x,p.z)
   const height=T.MathUtils.lerp(a.absolute!,b.absolute!,k)+tr.arch*Math.sin(Math.PI*k)
   this.pos.set(x,clamp(height,this.flyFloor(x,z,height),ceiling),z)
   this.yaw=a.yaw+short(b.yaw-a.yaw)*k
   this.pitch=clamp(T.MathUtils.lerp(a.pitch,b.pitch,k)-Math.min(40,tr.arch*.19)*Math.sin(k*Math.PI),-88,88)
   if(t>=1){this.tween=undefined;this.setPose(b);tr.done?.();this.fitEntry();this.changed()}
  }else if(this.trail&&this.playing){
   this.progress=Math.min(this.trail.length,this.progress+dt*(this.trail.mode==='walk'?3.8:63)*this.speed)
   this.follow(this.progress,dt)
   if(this.progress>=this.trail.length){this.playing=false;this.notice('Route complete');this.changed()}
  }
  this.sync()
 }
 pauseForDetour(){
  if(!this.trail||this.detour)return
  this.detour=true;this.playing=false;this.changed()
 }
 facePath(){
  if(!this.trail||this.detour)return
  this.freeLook=false
  if(this.reduced||!this.playing)this.follow(this.progress,20)
  this.sync();this.changed()
 }
 rejoin(){
  const trail=this.trail
  if(!trail||!this.detour||this.tween)return
  const [x,z,h]=this.sampleTrail(this.progress)
  const {mode}=trail
  const target:Shot={x,z,h:mode==='walk'?eye:h-this.floor(x,z),yaw:this.heading(this.progress),pitch:mode==='walk'?2.8:-29,mode}
  this.jump(target,'',false,()=>{
   if(this.trail!==trail)return
   this.detour=false;this.freeLook=false;this.playing=true
   this.follow(this.progress,1)
  },true)
 }
 stopTrail(){
  if(!this.trail)return
  this.playing=false;this.freeLook=false;this.detour=false;this.trail=undefined;this.changed()
 }
 route(title:string,mode:Mode,points:number[][],rev=false,immediate=false){
  const raw=rev?points.slice().reverse():points.slice()
  // Air routes use absolute NAVD88 metres. A bridge deck must not displace the flight path.
  const path=mode==='fly'?new T.CatmullRomCurve3(raw.map(([x,z,y])=>new T.Vector3(x,y,z)),false,'centripetal').getPoints(410).map(p=>[p.x,p.z,p.y]):raw
  const offsets=[0]
  for(let i=1;i<path.length;i++)offsets.push(offsets[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
  const [x,z,h=eye]=path[0]
  const [u,v]=path[1]
  const yaw=Math.atan2(u-x,z-v)/rad,pitch=mode==='walk'?0:-29
  const begin=()=>{
   this.trail={title,mode,points:path,length:offsets[offsets.length-1],offset:offsets,end:path.length-1}
   this.progress=0;this.playing=true;this.follow(0,1)
  }
  this.jump({x,z,h:mode==='fly'?h-this.floor(x,z):h,yaw,pitch,mode},'',immediate,begin)
 }
 sampleTrail(s:number){
  const t=this.trail!
  s=clamp(s,0,t.length)
  let i=0
  while(i<t.end-1&&t.offset[i+1]<s)i++
  const f=(s-t.offset[i])/(t.offset[i+1]-t.offset[i]||1)
  return t.points[i].map((v,j)=>v+(t.points[i+1][j]-v)*f)
 }
 private heading(d:number){
  const walking=this.trail!.mode==='walk'
  const [x1,z1]=this.sampleTrail(d-(walking?2:33)),[x2,z2]=this.sampleTrail(d+(walking?9:142))
  return Math.atan2(x2-x1,z1-z2)/rad
 }
 follow(d:number,dt:number){
  const walking=this.trail!.mode==='walk'
  const [a,b,h=eye]=this.sampleTrail(d)
  const {x,z}=walking?{x:a,z:b}:this.coverage.limit(a,b)
  const floor=this.floor(x,z,this.pos.y)
  let y=floor+h
  if(walking&&(!this.validLand(x,z,y)||this.streets.solid(x,z,y,.16))){
   const ok=this.nearest(x,z,5)
   if(!ok){this.playing=false;this.notice('Path obstructed. Take over to continue.');return}
   this.pos.set(ok[0],this.floor(...ok)+eye,ok[1])
  }else{
   if(!walking)y=Math.max(h,floor+this.minFlyAlt(this.coverage.edge(x,z).d))
   this.pos.set(x,y,z)
  }
  if(!this.freeLook&&!this.canvasPointers.size){
   this.yaw+=short(this.heading(d)-this.yaw)*(1-Math.exp(-dt*2.8))
   this.pitch+=((walking?2.8:-29)-this.pitch)*(1-Math.exp(-dt*1.5))
  }
 }
 inputs(){
  const c=this.canvas
  const pinch=()=>{const [a,b]=Array.from(this.canvasPointers.values());return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
  c.addEventListener('contextmenu',e=>e.preventDefault())
  c.addEventListener('pointerdown',e=>{
   if(this.paused||e.button!==0)return
   if(document.pointerLockElement===c){this.land(innerWidth*.5,innerHeight*.5);return}
   if(document.pointerLockElement)return
   if(e.isTrusted)c.setPointerCapture(e.pointerId)
   this.canvasPointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,at:performance.now(),multi:false})
   if(this.canvasPointers.size>1)for(const a of this.canvasPointers.values())a.multi=true
  })
  c.addEventListener('pointermove',e=>{
   if(this.paused)return
   if(document.pointerLockElement===c){this.turn(e.movementX*.12,-e.movementY*.12);return}
   const a=this.canvasPointers.get(e.pointerId);if(!a)return
   const dx=e.clientX-a.x,dy=e.clientY-a.y,old=pinch()
   a.x=e.clientX;a.y=e.clientY
   if(!a.multi&&Math.hypot(a.x-a.sx,a.y-a.sy)>=5)a.multi=true
   if(this.canvasPointers.size>1){if(old>12)this.dolly(clamp(pinch()/old,.8,1.2));return}
   const v=e.pointerType==='touch'?.212:.145
   this.turn(dx*v,-dy*v)
  })
  c.addEventListener('pointerup',e=>{
   const a=this.canvasPointers.get(e.pointerId);this.canvasPointers.delete(e.pointerId)
   if(a&&!a.multi&&Math.hypot(e.clientX-a.sx,e.clientY-a.sy)<5&&performance.now()-a.at<430)this.land(e.clientX,e.clientY)
  })
  for(const ev of ['pointercancel','lostpointercapture'])c.addEventListener(ev,e=>this.canvasPointers.delete((e as PointerEvent).pointerId))
  c.addEventListener('wheel',e=>{e.preventDefault();if(!this.paused)this.dolly(Math.exp(-clamp(e.deltaY,-180,180)*.00155))},{passive:false})
  addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return
   if(e.code==='Escape'&&this.paused){this.menu('close');return}
   if(this.paused||e.target instanceof HTMLInputElement&&(e.target.type!=='range'||e.code.startsWith('Arrow')||e.code==='Home'||e.code==='End'))return
   if(e.code==='Space'&&e.target instanceof HTMLButtonElement)return
   if(this.ride&&['KeyW','KeyA','KeyS','KeyD','Escape'].includes(e.code)){
    e.preventDefault();this.rides!.leave();return
   }
   const bound=['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','KeyC','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight']
   if(bound.includes(e.code)){
    e.preventDefault()
    if(e.code.startsWith('Arrow')&&!this.keys.has(e.code))this.pendingLook.add(e.code)
    this.keys.add(e.code);return
   }
   if(e.repeat)return
   switch(e.code){
    case 'Digit1':this.switch('walk');break
    case 'Digit2':this.switch('fly');break
    case 'Digit3':this.switch('orbit');break
    case 'Home':case 'KeyR':e.preventDefault();this.home();break
    case 'KeyF':this.facePath();break
    case 'KeyZ':this.undo();break
    case 'KeyI':this.land(innerWidth*.5,innerHeight*.5,true);break
    case 'KeyL':this.switch('walk');break
    case 'KeyP':e.preventDefault();this.menu('places');break
    case 'KeyB':e.preventDefault();this.menu('bookmark');break
    case 'KeyH':case 'Slash':e.preventDefault();this.menu('help');break
    case 'KeyU':this.menu('hide');break
    case 'KeyM':
     if(document.pointerLockElement===c)document.exitPointerLock()
     else if(!touch&&c.requestPointerLock)c.requestPointerLock()?.catch(()=>this.notice('Drag the scene to look around'))
     break
    case 'Escape':this.stopTrail();this.cancelTween();this.menu('close');break
    case 'Equal':this.dolly(1.13);break
    case 'Minus':this.dolly(1/1.13);break
   }
  })
  addEventListener('keyup',e=>{
   this.keys.delete(e.code)
   // A tile upload can span an entire brief key press. Give an otherwise
   // unobserved arrow tap one frame of look input, including on a route.
   if(this.pendingLook.delete(e.code)){
    const dx=Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft')
    const dy=Number(e.code==='ArrowUp')-Number(e.code==='ArrowDown')
    this.turn(dx*77/60,dy*61/60)
   }
  })
  for(const event of ['blur','pagehide','resize'])addEventListener(event,()=>this.clear())
  document.addEventListener('pointerlockchange',()=>{
   // Acquiring lock ends a free drag. By the time the delayed release event
   // arrives a new, valid drag may already have begun in unlocked mode.
   if(document.pointerLockElement)this.canvasPointers.clear()
   c.classList.toggle('looking',document.pointerLockElement===c)
  })
  document.addEventListener('visibilitychange',()=>this.clear())
 }
}
