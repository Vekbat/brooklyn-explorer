// Software WebGL can take several seconds per frame. Wait for app state
// instead of the short gesture deadlines used by the hardware QA suite.
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'
import {groundBudget} from './groundBudget.mjs'

const targets=process.env.CI_BROWSER?[process.env.CI_BROWSER]:['chromium','webkit']
// Linux WebKit can retain the portrait viewport after a headed window resize.
// Start each hosted WebKit orientation in a dedicated context. Local runs
// and hosted Chromium also exercise rotation in the existing context.
const screen=process.env.CI_SCREEN||'all'
assert(['all','desktop','portrait','landscape'].includes(screen))
for(const engine of targets)for(const phone of [false,true]){
 assert(['chromium','webkit'].includes(engine))
 const wk=engine==='webkit'
 const sizes=(phone?[[380,580],[580,380]]:[[1024,680]]).filter(([w,h])=>
  screen==='all'||screen===(!phone?'desktop':w<h?'portrait':'landscape'))
 if(!sizes.length)continue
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
   if(p.viewportSize().width!==width||p.viewportSize().height!==height)await p.setViewportSize({width,height})
   console.log('Viewport',width,height,await p.evaluate(()=>[innerWidth,innerHeight,window.bk.cam.aspect]))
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
   await activate('.location[data-action=places]')
   await p.locator('#query').fill('Williamsburg')
   const first=p.locator('#results .place').first()
   assert.equal(await first.getAttribute('aria-label'),'Williamsburg')
   await activate('#results .place:first-of-type[aria-label="Williamsburg"]')
   await p.waitForFunction(()=>window.bk.nav.label==='Williamsburg'&&!window.bk.nav.tween)
   assert(await p.evaluate(()=>{
    const {nav:n,hud,chart}=window.bk,{x,y,z}=n.pos
    return n.mode==='walk'&&n.fits(x,z,y,true)&&chart.district(x,z)==='Williamsburg'&&
      n.validLand(1281,-769)&&n.validLand(1210,-1620)&&!n.validLand(1290,-1454)&&hud.paths.length===11&&n.coverage.inside(3280,-1813)&&n.coverage.inside(2353,-1055)&&n.coverage.inside(165,-1190)&&n.coverage.inside(1550,180)
   }))
   console.log('PASS',width,height,place,'search, map zoom and Williamsburg arrival')
  }
  // A reduced-motion jump can finish one frame before the new ground
  // has been drawn. Wait for a linked near tile at the destination.
  await p.waitForFunction(()=>{
   const {land,life,renderer,nav}=window.bk
   return !land.active&&!life.pending&&land.sections.some(s=>s.material&&
    Math.hypot(nav.pos.x-s.x,nav.pos.z-s.z)<380&&
    renderer.properties.get(s.material).currentProgram?.program)
  })
  console.log('Ground texture units',JSON.stringify(await groundBudget(p)))
  // Exercise the night controls once per browser, without relying on frame
  // rate or an audio output device on a hosted software renderer.
  if(!phone){
   await activate('.tools [data-action=daylight]')
   assert(await p.evaluate(()=>!window.bk.hud.sound.ctx&&!window.bk.hud.sound.enabled))
   assert.equal(await p.locator('#sunBar [data-action=audio]').getAttribute('aria-checked'),'false')
   await p.locator('#sunlight').fill('1110')
   await p.waitForFunction(()=>window.bk.light.uniforms.uNight.value>.9&&!window.bk.light.dirty)
   await activate('#sunBar [data-action=closeSun]')
   await p.evaluate(()=>{location.hash='manhattan-bridge-path'})
   await activate('#boarding [data-action=board-train]')
   await p.waitForFunction(()=>window.bk.nav.ride==='train')
   await activate('#ride [data-action=leave]')
   await p.waitForFunction(()=>!window.bk.nav.ride&&window.bk.nav.mode==='walk')
   await p.waitForFunction(()=>!window.bk.land.active&&!window.bk.life.pending)
   console.log('PASS sound off at start, night lighting, D train boarding and exit')
  }
  assert.deepEqual(t.errors,[])
  assert.deepEqual(t.failed,[])
 }finally{await t.end()}
}
