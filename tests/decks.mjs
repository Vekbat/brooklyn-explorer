// Check that a walkway over water is accessible from above but does not turn
// the river beneath into walkable ground. Test independent public controls.
import {setup,report} from './browser.mjs'
import assert from 'node:assert/strict'
const t=await setup({wk:process.argv.includes('wk'),phone:process.argv.includes('phone')})
const {p,id}=t
const audit=[]
try{
 await t.go()
 const bearing=(x,z,dx,dz,u,d)=>{
  const r=Math.hypot(dx,dz)
  return [x+(u*dx-d*dz)/r,z+(u*dz+d*dx)/r]
 }
 for(const [span,[x,z]] of [
  ['Brooklyn Bridge',bearing(-960.25,-1454.4,.6917,.7222,-151,0)],
  ['Manhattan Bridge',bearing(-542.55,-1565.26,.3876,.9218,-201,17.38)]
 ]){
  const place=y=>p.evaluate(([x,y,z])=>{
   const {nav:n}=window.bk
   n.setPose({x,z,h:1.72,absolute:y,yaw:0,pitch:-88,mode:'fly'})
   n.changed()
   return {terrain:n.streets.heights.at(x,z),surface:n.deck(x,z),valid:n.validLand(x,z,y),at:n.floor(x,z,y)}
  },[x,y,z])
  const state=()=>p.evaluate(()=>{
   const n=window.bk.nav
   return {mode:n.mode,h:n.h,y:n.pos.y,x:n.pos.x,z:n.pos.z}
  })
  const click=async()=>{
   const {width,height}=p.viewportSize()
   if(t.phone)await p.touchscreen.tap(width/2,height/2)
   else await p.mouse.click(width/2,height/2)
   return state()
  }
  const below=await place(12)
  const fromWater=await click()
  await id('walk')
  const switchedBelow=await state()
  assert.ok(below.surface>37&&below.terrain<0,span)
  assert.equal(below.valid,false)
  assert.equal(fromWater.mode,'fly')
  assert.equal(switchedBelow.mode,'fly')
  assert.equal(switchedBelow.y,12)
  const above=await place(below.surface+18)
  const landed=await click()
  assert.equal(above.valid,true)
  assert.equal(landed.mode,'walk')
  assert.ok(Math.abs(landed.h-1.72)<.005&&Math.abs(landed.y-below.surface-1.72)<.2)
  const raised=await p.evaluate(()=>{
   const {life,nav}=window.bk
   const list=life.all.filter(a=>a.kind<10&&a.m.elements[13]-nav.streets.heights.at(a.x,a.z)>5)
   const bad=list.filter(a=>{
    const y=a.m.elements[13]-.026
    return Math.abs(y-nav.floor(a.x,a.z,y+1.72))>.08||nav.streets.solid(a.x,a.z,y+1.6,.31)
   })
   return {count:list.length,offSurface:bad.length}
  })
  assert.ok(raised.count>60)
  assert.equal(raised.offSurface,0)
  audit.push({span,below,fromWater,switchedBelow,above,landed,raised})
  console.log('pass',span,raised)
 }
 assert.deepEqual(t.errors,[])
}finally{report('decks-'+(t.wk?'webkit':'chrome')+(t.phone?'-touch':''),audit);await t.end()}
