// Software WebGL can take several seconds per frame. Wait for app state
// instead of the short gesture deadlines used by the hardware QA suite.
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'

const targets=process.env.CI_BROWSER?[process.env.CI_BROWSER]:['chromium','webkit']
for(const engine of targets)for(const phone of [false,true]){
 assert(['chromium','webkit'].includes(engine))
 const wk=engine==='webkit'
 const sizes=phone?[[380,580],[580,380]]:[[1024,680]]
 const t=await setup({wk,phone,width:sizes[0][0],height:sizes[0][1]})
 const {p}=t
 const activate=async selector=>{
  const button=p.locator(selector)
  if(phone)await button.tap()
  else await button.click()
 }
 try{
  console.log(wk?'WebKit':'Chromium',phone?'simulated touch':'desktop')
  p.setDefaultTimeout(90000)
  p.on('crash',()=>console.error('Browser crashed'))
  p.on('console',m=>{if(m.type()==='warning')console.warn(m.text().slice(0,160))})
  await p.goto(t.baseUrl,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>document.querySelector('#boot button')||
   window.bk?.land.loaded>0&&window.bk.life.generation&&window.bk.timing.frames>0,
   null,{timeout:180000,polling:500})
  const phase=await p.locator('#phase').textContent()
  assert.equal(await p.locator('#boot button').count(),0,phase)
  console.log('Scene ready',await p.evaluate(()=>window.bk.timing.frames))
  assert.equal(await p.locator('#where').textContent(),'City Point')
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height})
   await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&Math.abs(window.bk.cam.aspect-w/h)<.001,[width,height])
   const place=width>height?'Boerum Hill':'7 DeKalb'
   await activate('.location[data-action=places]')
   await p.locator('#query').fill(place)
   await activate('#results .place[aria-label="'+place+'"]')
   await p.waitForFunction(name=>window.bk.nav.label===name&&!window.bk.nav.paused&&!window.bk.nav.tween,place)
   assert.equal(await p.locator('#where').textContent(),place)
   await activate(phone?'.mapIcon[data-action=map]':'.mini[data-action=map]')
   const scale=await p.evaluate(()=>window.bk.chart.mapCam.scale)
   await activate('[data-action=nextZoom]')
   assert(await p.evaluate(()=>window.bk.chart.mapCam.scale)>scale)
   await activate('#panel [data-action=close]')
   await p.locator('#panel').waitFor({state:'hidden'})
   console.log('PASS',width,height,place,'search and map zoom')
  }
  await p.waitForFunction(()=>!window.bk.land.active&&!window.bk.life.pending)
  assert.deepEqual(t.errors,[])
  assert.deepEqual(t.failed,[])
 }finally{await t.end()}
}
