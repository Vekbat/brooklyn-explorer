// Integration against the built viewer. tests/interiors.mjs covers the room
// geometry in isolation. Here, exercise the transition into and out of town.
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'

const wk=process.argv.includes('wk')
const {p,id,tick,go,view,end,errors,failed}=await setup({wk,phone:wk,scale:wk?2:1})
const frames=()=>p.evaluate(()=>window.bk.timing.frames)
const rooms=['dime','vault','bam','hanson','carousel']
try{
 await go()
 // A fixed street view avoids any intentional City Point reframing on resize.
 await id('places','.location')
 await p.locator('#query').fill('Dime Savings Bank')
 const stop=p.locator('#results .place[aria-label="Dime Savings Bank"]').first()
 if(wk)await stop.tap();else await stop.click()
 await p.waitForFunction(()=>window.bk.nav.label==='Dime Savings Bank'&&!window.bk.nav.tween)
 const original=await view()
 for(const [i,room] of rooms.entries()){
  await id('places','.location')
  await id('discover')
  const overflow=await p.locator('#panel').evaluate(el=>el.scrollWidth-el.clientWidth)
  assert.ok(overflow<=1,'Discover overflows by '+overflow)
  await id('enter-'+room,'#panel ')
  const dialog=p.locator('dialog.interior[open][data-interior="'+room+'"]')
  await dialog.waitFor({state:'visible',timeout:10000})
  await p.waitForFunction(()=>document.querySelector('dialog.interior canvas')?.width>300)
  const start=await frames()
  assert.equal(await p.evaluate(()=>window.bk.nav.paused),true)
  if(wk&&i===1)await p.setViewportSize({width:844,height:390})
  if(wk&&i===3)await p.setViewportSize({width:390,height:844})
  await p.keyboard.down('w')
  await tick(180)
  await p.keyboard.up('w')
  await p.keyboard.press('p')
  await p.keyboard.press('b')
  assert.equal(await p.locator('dialog[open]').count(),1)
  assert.equal(await frames(),start,'exterior kept rendering while indoors')
  assert.deepEqual(await view(),original)
  if(!wk&&i%2===0)await p.keyboard.press('Escape')
  else{
   const exit=dialog.locator('.interior-exit')
   if(wk)await exit.tap();else await exit.click()
  }
  await dialog.waitFor({state:'detached'})
  await p.waitForFunction(n=>!window.bk.nav.paused&&window.bk.timing.frames>n,start)
  assert.deepEqual(await view(),original)
  assert.equal(await p.evaluate(()=>window.bk.renderer.getContext().isContextLost()),false)
  console.log('Entered and returned from',room)
 }
 await id('fly')
 await p.waitForFunction(()=>window.bk.nav.mode==='fly')
 assert.deepEqual(errors,[])
 assert.deepEqual(failed,[])
}finally{await end()}
