import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const t=await setup(),{p}=t
const test={}
try{
 await t.go()
 await p.evaluate(()=>window.bk.place(610,-68,33,0,-87))
 await p.mouse.move(658,414)
 await p.keyboard.press('m')
 await p.waitForFunction(()=>document.pointerLockElement?.id==='world',null,{timeout:4000})
 test.reticle=await p.evaluate(()=>getComputedStyle(document.getElementById('ui'),'::after').width)
 assert.equal(test.reticle,'5px')
 await p.mouse.down();await p.mouse.up()
 await p.waitForFunction(()=>window.bk.nav.mode==='walk',null,{timeout:4000})
 test.landing=await t.view()
 await p.evaluate(()=>{
  const {nav,hud}=window.bk
  const v=hud.places.find(p=>p.title==='7 DeKalb')
  nav.jump(v.point,v.title,true)
 })
 await p.mouse.down();await p.mouse.up()
 test.label=await p.locator('#what strong').textContent({timeout:2000})
 assert.equal(test.label,'7 DeKalb Avenue')
 await p.keyboard.press('m')
 await p.waitForFunction(()=>!document.pointerLockElement,null,{timeout:3300})
 const start=await t.view()
 await p.mouse.move(575,303);await p.mouse.down()
 await p.mouse.move(785,301,{steps:5});await p.mouse.up()
 const end=await t.view()
 test.drag=end[3]-start[3]
 assert.ok(Math.abs(test.drag-30.45)<.15,JSON.stringify(test))
 // The pointer can be released before the matching DOM event is dispatched.
 // Reproduce the ordering without depending on the browser's queue timings.
 await p.waitForFunction(()=>!document.getElementById('world').classList.contains('looking'))
 await p.mouse.move(593,315);await p.mouse.down()
 await p.mouse.move(615,315)
 test.atUnlock=await p.evaluate(()=>{
  const b=window.bk
  const before=b.nav.canvasPointers.size
  document.dispatchEvent(new Event('pointerlockchange'))
  return [before,b.nav.canvasPointers.size]
 })
 await p.mouse.move(803,315,{steps:5});await p.mouse.up()
 test.delayedEventDrag=(await t.view())[3]-end[3]
 assert.deepEqual(test.atUnlock,[1,1])
 assert.ok(Math.abs(test.delayedEventDrag-30.45)<.15,JSON.stringify(test))
 assert.equal(await p.evaluate(()=>window.bk.nav.canvasPointers.size),0)
 assert.deepEqual(t.errors,[])
 console.log('PASS',test)
 report('mouse-lock',test)
}finally{await t.end()}
