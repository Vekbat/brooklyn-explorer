// Exercise boarding with real buttons and pointer rays in the built scene.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const path=JSON.parse(readFileSync('data/buses.json','utf8'))
import {setup,report} from './browser.mjs'
const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,scale:wk?2:1,reduce:true})
const {p,tick,id}=t
const name='ride-'+(wk?'webkit-touch':'chrome')
const log={shots:[],errors:t.errors,failed:t.failed}
const select=async(hash,title)=>{
 await p.evaluate(h=>{location.hash=h},hash)
 await p.waitForFunction(title=>window.bk.nav.label===title&&!window.bk.nav.tween,title)
 await tick(270)
}
const state=()=>p.evaluate(()=>{
 const {nav:n,ferry:f,buses:b,traffic}=window.bk
 const r=n.rides,i=r.index
 const pose=n.ride&&(i<0?f.deckPose():b.cabPose(i))
 const {x,y,z}=n.pos
 return {kind:n.ride,mode:n.mode,rate:r.rate,roll:r.roll,pitch:r.pitch,yaw:n.yaw,heading:pose?.yaw,
  error:pose?.pos.distanceTo(n.pos),enabled:traffic.enabled,valid:n.fits(x,z,y,n.mode==='walk'),height:n.h,
  river:n.streets.heights.at(x,z)<0,d:f.distance,u:i>=0?b.rows[i].u:null}
})
const board=async kind=>{
 await p.waitForFunction(k=>window.bk.nav.ride===k,kind,{timeout:6000})
 await tick(280)
 const s=await state()
 assert(s.enabled&&s.error<1e-5&&s.rate===1,JSON.stringify(s))
 assert.equal(s.roll,0)
 assert.equal(s.pitch,0)
 assert(await p.locator('#ride').isVisible())
 assert(await p.locator('#movement').isHidden())
 log.shots.push(s)
 await t.shot(name+'-'+kind)
}
const off=async water=>{
 const s=await state()
 assert(!s.kind&&s.mode===(water?'fly':'walk')&&s.valid&&s.river===water,JSON.stringify(s))
 assert(water?s.height>8:Math.abs(s.height-1.72)<.01)
}
const pick=async ferry=>{
 const [x,y]=await p.evaluate(ferry=>{
  const {cam,buses,ferry:f}=window.bk
  const a=ferry?f.body:buses.rows[0].body
  const point=a.localToWorld(cam.position.clone().set(0,ferry?3.2:1.7,0)).project(cam)
  return [(1+point.x)*innerWidth/2,(1-point.y)*innerHeight/2]
 },ferry)
 assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]),'world','clear pointer at '+x+','+y)
 if(wk)await p.touchscreen.tap(x,y)
 else await p.mouse.click(x,y)
}
try{
 await t.go()
 await select('nyc-ferry','NYC Ferry')
 assert((await state()).enabled===false)
 assert(await p.locator('[data-action=board-ferry]').isVisible())
 await pick(true);await board('ferry')
 await id('rideSpeed');assert.equal((await state()).rate,2)
 await id('rideSpeed');assert.equal((await state()).rate,4)
 const before=await state()
 await p.keyboard.down('ArrowRight');await tick(610);await p.keyboard.up('ArrowRight')
 const look=await state()
 assert(look.d>before.d+1&&look.yaw>before.yaw+3&&look.kind==='ferry')
 await p.evaluate(()=>window.bk.nav.turn(360,0))
 assert(Math.abs((await state()).yaw-look.yaw-360)<4)
 if(wk){
  for(const [width,height] of [[844,390],[667,375],[390,844]]){
   await p.setViewportSize({width,height});await tick(210)
   assert(await p.evaluate(()=>[...document.querySelectorAll('#ride button')].every(b=>{
    const q=b.getBoundingClientRect()
    return q.x>=0&&q.right<=innerWidth&&q.bottom<=innerHeight&&q.height>=44&&b.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))
   })))
  }
 }
 await id('leave');await off(true)
 await select('ferry-gangway','Ferry gangway')
 await id('board-ferry');await board('ferry')
 await p.keyboard.press('Escape');await off(true)
 await select('nyc-ferry','NYC Ferry')
 await id('board-ferry');await board('ferry')
 await id('help');await id('traffic');await id('close');await off(true)
 assert(!(await state()).enabled)
 await select('fulton-mall-buses','Fulton Mall buses')
 await id('board-b25');await board('b25')
 log.curb=await p.evaluate(path=>{
  const {buses:b,nav:n}=window.bk
  const [ax,az]=path.axis,[ox,oz]=path.origin
  let checked=0,max=0
  for(let i=0;i<2;i++){
   const r=b.rows[i],prev=r.u
   for(let j=0;j<=844;j++){
    r.u=path.range[0]+.5*j
    const cab=b.cabPose(i).pos
    if(!n.fits(cab.x,cab.z,cab.y))throw Error('Invalid ride camera '+i+' at '+r.u)
    const {x,z}=b.curb(i),u=(x-ox)*ax+(z-oz)*az,lateral=(z-oz)*ax-(x-ox)*az
    if(!path.curbStops[i].includes(Math.round(u))||Math.abs(u-Math.round(u))>.001)throw Error('Not a surveyed curb')
    if((lateral-r.offset(u))*r.dir<3.7||!n.fits(x,z,n.floor(x,z)+1.72,true))throw Error('Blocked or wrong-side exit '+i+' at '+u)
    max=Math.max(max,Math.abs(u-r.u-r.dir*5.16));checked++
   }
   r.u=prev
  }
  return {checked,max}
 },path)
 assert(log.curb.max<19,JSON.stringify(log.curb))
 await id('rideSpeed');await id('rideSpeed')
 const u=(await state()).u
 await p.waitForFunction(u=>window.bk.buses.rows[0].u>u+.1,u,{timeout:18000})
 await p.keyboard.press('w');await off(false)
 await select('city-point','City Point')
 await select('fulton-mall-buses','Fulton Mall buses')
 assert(await p.evaluate(()=>[...document.querySelectorAll('#boarding button:not([hidden])')].every(b=>{
  const r=b.getBoundingClientRect()
  return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
 })),'Undo must not block either bus')
 await id('board-b52');await board('b52')
 await p.evaluate(()=>{
  const b=window.bk.buses.rows[1]
  b.u=b.end+.002;b.wait=0;b.next=b.stops.length;b.speed=.13
 })
 await p.waitForFunction(()=>!window.bk.nav.ride,null,{timeout:3000})
 await off(false)
 // Automatic exits must restore the reduced-motion preference. Opt back
 // into traffic explicitly before trying to select a bus in the street.
 assert.equal((await state()).enabled,false,'Traffic must pause again after the B52 ride')
 await id('help');await id('traffic');await id('close')
 assert.equal((await state()).enabled,true,'Enable visible buses for pointer boarding')
 // Return the first coach to its ordinary Hoyt dwell for a deterministic ray.
 await p.evaluate(()=>{
  const {nav,buses}=window.bk
  const r=buses.rows[0];r.u=r.stops[1];r.wait=5;r.speed=0;r.next=2
  nav.jump(window.bk.hud.places.find(a=>a.title==='Fulton Mall buses').point,'Fulton Mall buses',true)
 })
 await tick(375);await pick(false);await board('b25')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.waitForFunction(()=>!window.bk.nav.reduced)
 await tick(180)
 assert(await p.evaluate(()=>{
  const {nav:n,buses:b}=window.bk,q=b.cabPose(0)
  return Math.abs(n.rides.roll-q.roll*.2)<1e-7&&Math.abs(n.rides.pitch-q.pitch*.2)<1e-7
 }))
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForFunction(()=>!window.bk.nav.ride)
 await off(false)
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
 console.log(name,'passed',log.shots.length,'rides')
}finally{
 report(name,log)
 await t.end()
}
