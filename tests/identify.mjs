import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const wk=process.argv.includes('wk'),phone=process.argv.includes('phone')
const t=await setup({wk,phone,scale:phone?2:1})
const {p,go,tick,shot,view}=t
const suite='identify-'+(wk?'webkit':'chrome')+(phone?'-touch':'')
const inspected=[]
const select=async title=>{
 await p.evaluate(title=>{
  const {hud,nav}=window.bk
  const v=hud.places.find(item=>item.title===title)
  nav.jump(v.point,v.title,true)
 },title)
 await tick(105)
}
async function test(title,name,detail='',save=false){
 if(title)await select(title)
 const {width,height}=p.viewportSize(),before=await view()
 if(phone)await p.touchscreen.tap(width/2,height/2)
 else await p.mouse.click(width/2,height/2)
 const info=p.locator('#what')
 await info.waitFor({state:'visible',timeout:1800})
 const pick=await info.locator('strong').textContent()
 const context=await info.locator('small').textContent()
 assert.equal(pick,name)
 assert.ok(context.includes(detail),context)
 assert.deepEqual(await view(),before,'Selection must not move the camera')
 const layout=await info.evaluate(el=>{
  const r=el.getBoundingClientRect()
  const hit=[...document.querySelectorAll('#hud button,#stick')].filter(b=>{
   const q=b.getBoundingClientRect()
   return !el.contains(b)&&q.width&&q.height&&q.right>r.left&&q.left<r.right&&q.bottom>r.top&&q.top<r.bottom
  })
  return {w:innerWidth,h:innerHeight,inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1,overlaps:hit.map(b=>b.dataset.action||b.id)}
 })
 assert.ok(layout.inside)
 const note=await info.locator('p').textContent()
 if(!context.includes('Mapped lot'))assert.ok(note.length>0&&note.length<=90,note)
 assert.equal(await info.locator('.whatActions button:visible').count(),3)
 assert.deepEqual(layout.overlaps,[])
 inspected.push({title,name,context,layout})
 console.log(title,pick,context)
 if(save){await tick(525);await shot(suite+'-'+width)}
}
try{
 await go()
 await test('7 DeKalb','7 DeKalb Avenue','Fleet Street',true)
 await test('7 DeKalb from above','7 DeKalb Avenue','City Point')
 await select('Dime Savings Bank')
 await p.waitForSelector('.fn-prompt:visible')
 // Measure at the end of the tap, before a later frame can hide the prompt.
 await p.evaluate(()=>{
  const card=document.querySelector('#what')
  const observer=new MutationObserver(()=>{
   if(card.hidden)return
   window.promptWidthOnInspect=document.querySelector('.fn-prompt').offsetWidth
   observer.disconnect()
  })
  observer.observe(card,{attributeFilter:['hidden']})
 })
 await test(null,'Dime Savings Bank','Albee Square')
 assert.equal(await p.evaluate(()=>window.promptWidthOnInspect),0,'The notes prompt must clear immediately on inspection')
 const beforeShed=await p.evaluate(()=>window.bk.shed.visible)
 await t.id('bankShed');assert.equal(await p.evaluate(()=>window.bk.shed.visible),!beforeShed)
 await t.id('bankShed');await t.id('orbitBuilding')
 assert.equal(await p.evaluate(()=>window.bk.nav.mode),'orbit')
 await test('The Brooklyn Tower','The Brooklyn Tower','9 DeKalb')
 await t.id('overBuilding');assert.ok(await p.evaluate(()=>window.bk.nav.mode==='fly'&&window.bk.nav.h>20))
 await test('Brooklyn Point','Brooklyn Point')
 await t.id('saveBuilding')
 assert.equal(await p.locator('#viewName').inputValue(),'Brooklyn Point')
 await t.id('close')
 await test('Junior’s','Junior’s')
 await test('Fireboat House','Fulton Ferry Fireboat House','1 Water Street')
 await test('Boerum Hill','173 Bergen Street','Mapped lot')
 await test('The Archway','The Archway','Manhattan Bridge')
 await test('Fort Greene Park','Prison Ship Martyrs’ Monument')
 await p.evaluate(()=>window.bk.place(94,-15,113,-90,0))
 await test(null,'City Tower','City Point')
 await t.id('places','.location')
 assert.ok(await p.locator('#what').isHidden())
 await t.id('close')
 if(phone){
  for(const [width,height] of [[320,568],[668,320],[844,390]]){
   await p.setViewportSize({width,height})
   await tick(220)
   await test('Brooklyn Technical High School','Brooklyn Technical High School','Fort Greene',width===320||width===668)
  }
 }else{
  await select('Dime Savings Bank')
  await p.keyboard.press('i')
  assert.equal(await p.locator('#what strong').textContent(),'Dime Savings Bank')
  await t.id('home')
  await p.mouse.move(680,420);await p.mouse.down()
  await p.mouse.move(700,440);await p.mouse.move(680,420);await p.mouse.up()
  assert.ok(await p.locator('#what').isHidden(),'Dragging back to start is not a tap')
  await test('Junior’s','Junior’s')
 }
 await p.locator('#what').waitFor({state:'hidden',timeout:6100})
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
 console.log('pass',suite,inspected.length)
}finally{report(suite,{inspected,errors:t.errors,warnings:t.warnings,failed:t.failed});await t.end()}
