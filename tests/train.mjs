// Exercise the actual pointer, touch, keyboard and traffic controls, then
// sample the whole crossing at 0.5 m intervals in the running renderer.
import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const wk=process.argv.includes('wk'),name='train-'+(wk?'webkit-touch':'chrome')
const t=await setup({wk,phone:wk,scale:wk?2:1})
const {p,id,tick}=t
const log={errors:t.errors,failed:t.failed,shots:[],stops:[]}
const shot=async place=>{await tick(235);await t.shot(name+'-'+place);log.shots.push(place)}
async function controls(selector){
 await p.waitForSelector(selector+':visible')
 const buttons=await p.locator(selector+' button:visible').evaluateAll(list=>list.map(b=>{
  const {x,y,width:w,height:h,right,bottom}=b.getBoundingClientRect()
  return {id:b.dataset.action,inside:x>=0&&y>=0&&bottom<=innerHeight&&right<=innerWidth&&
   b.contains(document.elementFromPoint(x+w/2,y+h/2)),h}
 }))
 assert(buttons.length&&buttons.every(b=>b.inside&&b.h>=40),JSON.stringify(buttons))
 return buttons.map(b=>b.id)
}
async function board(){
 assert.deepEqual(await controls('#boarding'),['board-train'])
 await id('board-train')
 await aboard()
}
async function aboard(){
 await p.waitForFunction(()=>window.bk.nav.ride==='train')
 assert.deepEqual(await controls('#ride'),['rideSpeed','leave'])
 assert(await p.locator('#movement').isHidden())
 assert.equal(await p.locator('#ride strong').textContent(),'D train')
 const s=await p.evaluate(()=>{
  const {nav:n,traffic}=window.bk,r=n.rides
  return [r.rate,r.roll,r.pitch,n.fits(n.pos.x,n.pos.z,n.pos.y),traffic.enabled,r.train.train.count]
 })
 assert.deepEqual(s,[1,0,0,true,true,8])
}
async function off(){
 await p.waitForFunction(()=>!window.bk.nav.ride)
 const state=await p.evaluate(()=>{
  const {nav:n,bridgeFloor}=window.bk,{x,y,z}=n.pos
  return {mode:n.mode,x,z,h:y-bridgeFloor(x,z,y),walk:n.fits(x,z,y,true),fly:n.fits(x,z,y),d:n.coverage.edge(x,z).d}
 })
 assert(state.mode==='walk'&&state.walk&&Math.abs(state.h-1.72)<.005&&state.d===0,JSON.stringify(state))
 log.stops.push(state)
}
try{
 await t.go()
 await p.evaluate(()=>{location.hash='manhattan-bridge-path'})
 await p.waitForFunction(()=>window.bk.nav.label==='Manhattan Bridge path')
 assert(await p.evaluate(()=>{const n=window.bk.nav;return n.mode==='walk'&&n.coverage.edge(n.pos.x,n.pos.z).d>160}))
 await board()
 await shot('cab')
 log.cab=await p.evaluate(()=>{
  const {nav:n,cam}=window.bk,train=n.rides.train
  const panes=train.group.getObjectByName('D train · cab glazing')
  const {position,pigment}=train.train.geometry.attributes
  let saloonEnd=-Infinity,partition=0
  for(let j=0;j<position.count;j++){
   if(pigment.getW(j)===2)saloonEnd=Math.max(saloonEnd,position.getX(j))
   if(pigment.getW(j)===7)partition=position.getX(j)
  }
  const project=y=>train.body.localToWorld(n.pos.clone().set(11.05,y,0)).project(cam).y
  return {glass:panes.visible&&panes.children.every(m=>m.material.transparent&&!m.material.depthWrite),
   sides:panes.children.map(m=>Math.sign(m.position.z)),saloonEnd,partition,
   opening:(project(3.21)-project(2.18))*.5}
 })
 assert(log.cab.glass&&log.cab.partition>log.cab.saloonEnd&&log.cab.partition<9.5)
 assert.deepEqual(log.cab.sides,[-1,1])
 assert(log.cab.opening>.67,JSON.stringify(log.cab))
 for(const [turn,label] of [[90,'side'],[90,'partition'],[-180,null]]){
  await p.evaluate(dx=>window.bk.nav.turn(dx*window.bk.nav.zoom,0),turn)
  if(label)await shot(label)
 }
 await id('rideSpeed');await id('rideSpeed')
 const u=await p.evaluate(()=>window.bk.nav.rides.train.u)
 await p.waitForFunction(u=>window.bk.nav.rides.rate===4&&window.bk.nav.rides.train.u>u+8,u,{timeout:6000})
 await id('help')
 const paused=await p.evaluate(()=>window.bk.nav.rides.train.u)
 await tick(180)
 assert.equal(await p.evaluate(()=>window.bk.nav.rides.train.u),paused)
 await id('close')
 await p.keyboard.down('ArrowLeft');await tick(370);await p.keyboard.up('ArrowLeft')
 assert(await p.evaluate(()=>window.bk.nav.yaw<157&&window.bk.nav.ride==='train'))
 if(wk){
  await p.setViewportSize({width:844,height:390})
  await shot('landscape');await controls('#ride')
  assert.equal(await p.evaluate(()=>window.bk.nav.zoom),1)
 }
 await id('leave');await off();await shot('path')
 assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),false,'restore reduced motion after automatic traffic opt-in')
 await p.evaluate(()=>{location.hash='manhattan-bridge'})
 await p.waitForFunction(()=>window.bk.nav.label==='Manhattan Bridge')
 await board()
 log.crossing=await p.evaluate(()=>{
  const {nav:n,cam,bridgeFloor}=window.bk,r=n.rides,rail=r.train
  r.board('train')
  const v=n.pos.clone(),old=v.clone()
  let count=0,maxStep=0
  const sample=()=>{
   const {x,y,z}=n.pos
   if(n.coverage.edge(x,z).d!==0||!n.fits(x,z,y)||y>500)throw Error('Invalid cab at '+rail.u)
   const end=rail.body.localToWorld(v.set(10.06,2.61,0))
   if(end.distanceTo(n.pos)>.001)throw Error('Detached camera')
   // Calculate the pedestrian path independently from the surveyed axis.
   const t=rail.u+10.06,a=.3876,b=.9218,l=Math.hypot(a,b)
   const X=-542.55+(a*t-b*17.38)/l,Z=-1565.26+(b*t+a*17.38)/l
   const deck=bridgeFloor(X,Z)
   if(deck===undefined||!n.fits(X,Z,deck+1.72,true)||n.coverage.edge(X,Z).d!==0)throw Error('Unsafe path at '+rail.u)
   if(count)maxStep=Math.max(maxStep,old.distanceTo(n.pos))
   old.copy(n.pos);count++
  }
  sample()
  for(let j=1;j<1800;j++){
   rail.update(cam,.5/16.2,true)
   r.follow();sample()
  }
  if(Math.abs(rail.u-439.5)>.0001)throw Error('Unexpected crossing length')
  return {count,maxStep}
 })
 assert(log.crossing.count===1800&&log.crossing.maxStep<.51)
 await off()
 await board();await p.keyboard.press('Escape');await off()
 await board();await id('help');await id('traffic');await id('close');await off()
 assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),false)
 // Put the stationary express broadside to the north footpath, leaving a
 // clear line from the viewer over the rail. Board by tapping its steel skin.
 if(wk)await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>{
  const {nav:n,cam,hud}=window.bk,r=n.rides,v=r.train
  v.u=-139;v.update(cam,.001,false)
  const local=(x,y,z)=>v.body.localToWorld(n.pos.clone().set(x,y,z))
  const view=local(12,6,-23),aim=local(2,2.52,-1.49).sub(view).normalize()
  n.jump({x:view.x,z:view.z,absolute:view.y,h:6,mode:'fly',yaw:Math.atan2(aim.x,-aim.z)*180/Math.PI,pitch:Math.asin(aim.y)*180/Math.PI},'',true)
  hud.setTime(1110);hud.dismiss()
 })
 await shot('exterior')
 const {width,height}=p.viewportSize()
 if(wk)await p.touchscreen.tap(width/2,height/2)
 else await p.mouse.click(width/2,height/2)
 await aboard()
 assert(await p.evaluate(()=>window.bk.nav.rides.train.u> -140))
 await shot('night')
 await id('leave');await off()
 // Pick a real body ray in the last 130 metres, where boarding previously
 // rewound the entire crossing. A departing train beyond the exit is scenery.
 log.latePick=await p.evaluate(()=>{
  const {nav:n,cam}=window.bk,r=n.rides,v=r.train
  const pick=u=>{
   v.u=u;v.update(cam,.001,false)
   const local=(x,y,z)=>v.body.localToWorld(n.pos.clone().set(x,y,z))
   n.pos.copy(local(2,2.53,-7))
   return r.pick(local(2,2.53,-1.49).sub(n.pos).normalize(),10)
  }
  const gone=pick(452),late=pick(374)
  return {gone,late,u:v.u,ride:n.ride}
 })
 assert(!log.latePick.gone&&log.latePick.late&&log.latePick.ride==='train'&&Math.abs(log.latePick.u-374)<.1,JSON.stringify(log.latePick))
 await p.waitForFunction(()=>!window.bk.nav.ride,null,{timeout:20000});await off()
 assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),false)
 // A user's explicit traffic setting survives boarding and disembarking.
 await id('help');await id('traffic');await id('close')
 await board();await id('leave');await off()
 assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),true)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.waitForFunction(()=>!window.bk.nav.reduced)
 await id('board-train')
 await p.waitForFunction(()=>window.bk.nav.ride==='train'&&Math.abs(window.bk.nav.rides.roll)>.0003)
 log.sway=await p.evaluate(async()=>{
  const {nav:n,cam}=window.bk,r=n.rides
  const rolls=[]
  for(let i=0;i<12;i++){
   await new Promise(requestAnimationFrame)
   if(Math.abs(r.train.sway-r.roll)>1e-8||Math.abs(cam.rotation.z-r.roll)>1e-8)throw Error('Cab roll detached')
   rolls.push(r.roll)
  }
  return {min:Math.min(...rolls),max:Math.max(...rolls),pitch:r.pitch}
 })
 assert(log.sway.max-log.sway.min>.00008&&Math.abs(log.sway.pitch)>.001,JSON.stringify(log.sway))
 await id('leave');await off()
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
 log.ok=true;console.log(name,log.crossing,log.stops.length,'safe exits')
}catch(e){log.problem=String(e);await t.shot(name+'-failure');throw e}
finally{report(name,log);await t.end()}
