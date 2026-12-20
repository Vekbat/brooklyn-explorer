import {setup,report} from './browser.mjs'
import {groundBudget} from './groundBudget.mjs'
import assert from 'node:assert/strict'
const wk=process.argv.includes('wk'),phone=process.argv.includes('phone')
const suite='smoke-'+(wk?'webkit':'chrome')+(phone?'-touch':'')
const T=await setup({wk,phone,scale:phone?2:1,reduce:true})
const {p,id,go,tick,shot,view}=T
const tests={suite,viewports:[],steps:[],errors:T.errors,warnings:T.warnings,failed:T.failed}
const mark=s=>{tests.steps.push(s);console.log('pass',s)}
const at=()=>p.evaluate(()=>{
 const {nav:n,hud,chart:c}=window.bk
 return {mode:n.mode,h:n.h,zoom:n.zoom,inside:n.streets.solid(n.pos.x,n.pos.z,n.pos.y,.16),view:window.bk.view(),title:hud.currentName,district:c.district(n.pos.x,n.pos.z),label:n.label,playing:n.playing,status:hud.panel,paused:n.paused}
})
const activate=async selector=>{
 const btn=p.locator(selector).first()
 await btn.scrollIntoViewIfNeeded({timeout:3400})
 if(phone)await btn.tap({timeout:3300});else await btn.click({timeout:3300})
}
const to=async label=>{
 await id('places','.location')
 await p.locator('#query').fill(label)
 const first=p.locator('#results .place').first()
 const txt=await first.getAttribute('aria-label',{timeout:2300})
 await activate('#results .place')
 await tick(85)
 const state=await at()
 assert.ok(!state.paused&&!state.inside&&state.label===txt,JSON.stringify(state))
 return state
}
const near=(a,b,eps=.01)=>assert.ok(Math.abs(a-b)<eps,a+' not near '+b)
const same=(a,b)=>a.forEach((v,i)=>near(v,b[i]))
async function layout(w,h){
 await p.setViewportSize({width:w,height:h})
 await tick(150)
 const info=await p.evaluate(()=>{
  const visible=Array.from(document.querySelectorAll('#hud button:not([hidden]),#stick')).filter(b=>b.offsetWidth&&b.offsetHeight&&b.getClientRects().length)
  const buttons=visible.map(b=>{
   const {x,y,width,height}=b.getBoundingClientRect()
   const hit=document.elementFromPoint(x+width*.5,y+height*.5)
   return [b.dataset.action||b.id,Math.round(x),Math.round(y),Math.round(width),Math.round(height),!!hit&&b.contains(hit)]
  })
  return {w:innerWidth,h:innerHeight,s:[scrollX,scrollY],buttons,fov:window.bk.cam.fov,aspect:window.bk.cam.aspect}
 })
 tests.viewports.push(info)
 near(info.aspect,w/h,.01)
 for(const [key,x,y,width,height,hit] of info.buttons){
  assert.ok(x>=-1&&y>=-1&&x+width<=w+1&&y+height<=h+1&&hit,JSON.stringify([w,h,key,x,y,width,height,hit]))
 }
 assert.deepEqual(info.s,[0,0])
}
try{
 tests.loading=await go()
 await p.waitForFunction(()=>window.bk.life.generation&&window.bk.land.active===0)
 tests.ground=await groundBudget(p)
 const start=await at()
 tests.start=start
 await p.setViewportSize(phone?{width:390,height:844}:{width:1440,height:900})
 await tick(170)
 tests.framing=await p.evaluate(()=>{
  const {nav:n,cam}=window.bk
  cam.updateMatrixWorld()
  // The two edges of the City Point fascia at its actual height, both sides
  // of the Dime clock and the street entrance must all be inside the frame.
  const corners=[[-31.12,41.68,97.82],[-31.12,39.63,97.82],[-15.78,40.66,98.75],[-27.7,15.5,99],[7.78,32.46,95.9],[9.1,32.46,97.9]]
  return corners.map(([x,y,z])=>{
   const q=n.pos.clone().set(x,y,z).project(cam)
   return [q.x,q.y,q.z]
  })
 })
 assert(tests.framing.every(([x,y,z])=>Math.abs(x)<.94&&Math.abs(y)<.97&&z>0&&z<1),JSON.stringify(tests.framing))
 // A projected label can be fully in frame and still disappear behind
 // Fulton Street's nearest signal. Project its visor and pedestrian head
 // against the left edges of the two wordmarks, using streets.ts dimensions.
 tests.clearSigns=await p.evaluate(()=>{
  const {nav:n,cam}=window.bk
  const left=(x,y,z)=>n.pos.clone().set(x,y,z).project(cam).x
  const a=-.4858,base=n.streets.heights.at(-30.34,121.23)
  const head=(u,d,y)=>left(-30.34+Math.cos(a)*u+Math.sin(a)*d,base+y,121.23-Math.sin(a)*u+Math.cos(a)*d)
  return [left(-31.12,39.63,97.82)-head(.62,4.29,5.98),left(-25.88,17.21,99.05)-head(.245,.11,3.14)]
 })
 assert(tests.clearSigns.every(clearance=>clearance>.012),JSON.stringify(tests.clearSigns))
 assert.equal(start.mode,'walk');near(start.h,1.72);assert.equal(start.title,'City Point');assert.equal(start.district,'Downtown Brooklyn')
 const loaded=await p.evaluate(()=>[window.bk.life.meshes.filter(Boolean).length,window.bk.land.loaded,window.bk.chart.addresses.length,window.bk.nav.reduced])
 assert.equal(loaded[0],18)
 assert.ok(loaded[1]>=5&&loaded[2]>11000&&loaded[3]);tests.assets=loaded
 mark('cold load, styling, all props, ground detail and reduced motion')
 await layout(phone?390:1360,phone?844:840)
 if(!phone){
  await p.keyboard.press('p')
  assert.equal(await p.locator('#query').inputValue(),'')
  await p.keyboard.type('Brooklyn Heights')
  assert.equal(await p.locator('#query').inputValue(),'Brooklyn Heights')
  await p.keyboard.press('Enter')
  await tick(135)
  assert.equal((await at()).title,'Brooklyn Heights')
  await p.keyboard.press('b')
  assert.equal(await p.locator('#viewName').inputValue(),'Brooklyn Heights')
  await p.keyboard.type('Sidewalk')
  assert.equal(await p.locator('#viewName').inputValue(),'Sidewalk')
  await p.keyboard.press('Escape')
  await p.keyboard.press('r')
  await tick(145)
  assert.equal((await at()).title,'City Point')
  mark('typing after the P and B shortcuts')
 }
 if(!phone){
  await p.keyboard.down('w');await tick(380);await p.keyboard.up('w')
  assert.ok((await view())[2]<start.view[2]-.35)
  await p.keyboard.down('Shift');await p.keyboard.down('d');await tick(180);await p.keyboard.up('d');await p.keyboard.up('Shift')
  await p.mouse.move(516,368);await p.mouse.down();await p.mouse.move(758,438,{steps:8});await p.mouse.up()
  assert.ok((await view())[3]>start.view[3]+28)
  await p.mouse.wheel(0,-140);await tick(100)
  assert.ok((await at()).zoom>1.05)
  await p.keyboard.down('e');await tick(230);await p.keyboard.up('e')
  assert.equal((await at()).mode,'fly');assert.ok((await at()).h>2.5)
  const raised=(await at()).h
  await p.keyboard.down('q');await tick(80);await p.keyboard.up('q')
  assert.ok((await at()).h<raised)
  await p.keyboard.press('3');assert.equal((await at()).mode,'orbit')
  await p.keyboard.press('2');await p.keyboard.press('1')
  assert.equal((await at()).mode,'walk')
  await p.keyboard.press('r');same(await view(),start.view)
  await p.keyboard.press('p');assert.equal((await at()).status,'places')
  await p.keyboard.press('Escape');assert.equal((await at()).paused,false)
  await p.keyboard.press('u');assert.ok(await p.locator('.reveal').isVisible())
  await p.keyboard.press('u')
  mark('keyboard, drag, sprint, wheel, mode shortcuts and reset')
 }else{
  assert.ok(await p.locator('#vertical').isHidden())
  assert.ok(await p.locator('#hud [data-action=home]').isHidden())
  await id('fly');assert.equal((await at()).mode,'fly')
  near((await at()).h,25)
  await id('up');assert.ok((await at()).h>25)
  await id('down')
  assert.ok((await at()).h>1.68)
  await T.home();same(await view(),start.view)
  mark('touch ascent, descent and reset')
 }
 await id('fly');await id('speed');await id('pace-2')
 assert.equal(await p.locator('#pace').textContent(),'2×')
 await id('north');near((await view())[3],0)
 const v=await view()
 await id('orbit');same(await view(),v)
 await p.evaluate(()=>{const n=window.bk.nav;n.turn(3,-6);n.dolly(1.13)})
 const t=await view()
 assert.ok(t.some((x,i)=>Math.abs(x-v[i])>.05));assert.equal((await at()).inside,false)
 await id('fly');same(await view(),t)
 await id('walk');near((await at()).h,1.72)
 await T.home()
 await id('speed');await id('pace-1')
 mark('speed, north, orbit about a visible target, walk and fly at same heading')
 for(const text of ['7 DeKalb','Fort Greene Park','The Promenade','Boerum Hill','Brooklyn Heights','DUMBO','Cobble Hill','Vinegar Hill','Wallabout','South Williamsburg','Williamsburg','Bridge Plaza','Fulton Ferry','Brooklyn Bridge','Skyline']){
  const state=await to(text)
  assert.equal(state.label,text)
  assert.equal(state.mode,text==='Skyline'?'fly':'walk')
 }
 for(const text of ['9 dekalb avenue','55 Willoughby','122 pacific','70 fleet','89 dekalb','388 bridge st','7 dekalb avenue brooklyn ny','275 Atlantic','131 Concord','150 Lawrence','362 Livingston','88 Schermerhorn','1 3 Ave','1 Third Avenue','1 3rd ave']){
  const found=await to(text)
  assert.equal(found.mode,'walk');assert.ok(found.label.toLowerCase().startsWith(text.split(' ')[0]+' '))
 }
 await id('places','.location')
 for(const outside of ['68 Clinton Ave','556 Baltic','no such address 987']){
  await p.locator('#query').fill(outside)
  assert.ok(await p.locator('.empty').isVisible(),outside+' is outside the neighborhood union')
 }
 await id('close')
 mark('all ten districts, overlapping destinations and address aliases')
 // Put a ray through the park path from above and land with an actual pointer.
 await p.evaluate(()=>window.bk.place(610,-68,33,0,-87))
 await tick(160)
 const {width:w,height:h}=p.viewportSize()
 if(phone)await p.touchscreen.tap(w/2,h/2);else await p.mouse.click(w/2,h/2)
 await tick(120)
 const landed=await at();tests.landed=landed
 assert.equal(landed.mode,'walk');near(landed.h,1.72);assert.ok(!landed.inside)
 await p.evaluate(()=>window.bk.place(-1570,-1790,98,30,-88))
 if(phone)await p.touchscreen.tap(w/2,h/2);else await p.mouse.click(w/2,h/2)
 assert.equal((await at()).mode,'fly')
 await T.home()
 mark('open-ground click/tap lands at eye height and open water is rejected')
 await id('map',phone?'.mapIcon':'.mini')
 const base=await p.evaluate(()=>window.bk.chart.mapCam.scale)
 await id('nextZoom');assert.ok(await p.evaluate(()=>window.bk.chart.mapCam.scale)>base)
 await id('prevZoom');await id('fitMap')
 const choice=await p.evaluate(()=>{
  const b=document.querySelector('#bigMap').getBoundingClientRect(), spots=window.bk.chart.spots
  const spot=spots.find(v=>v.to.title==='Fort Greene Park')||spots.find(v=>v.y<b.height*.6&&v.to.title!=='City Point')
  return [b.left+spot.x,b.top+spot.y,spot.to.title]
 })
 if(phone)await p.touchscreen.tap(choice[0],choice[1]);else await p.mouse.click(choice[0],choice[1])
 assert.equal((await at()).label,choice[2])
 mark('map fit, zoom and selectable marker')
 await id('bookmark')
 const name='View & <park> "3"'
 await p.locator('#viewName').fill(name);await activate('#saveForm button[type=submit]')
 const saved=await view()
 await p.waitForFunction(()=>window.bk.land.active===0)
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.bk&&window.bk.land.loaded>0)
 await id('places','.location');await id('saved')
 assert.equal(await p.locator('.place').getAttribute('aria-label'),name)
 await id('place-0');same(await view(),saved)
 await id('places','.location');await id('saved');await id('delete-0')
 assert.ok(await p.locator('.empty').isVisible());await id('close')
 mark('named camera save, persistent restore after reload and remove')
 for(const [index,dir] of [[0,'go'],[3,'back']]){
  await id('places','.location');await id('routes');await id('route-'+index+'-'+dir);await tick(130)
  assert.ok((await at()).playing);assert.equal((await at()).mode,index===3?'fly':'walk')
  await p.keyboard.down('ArrowRight');await tick(110);await p.keyboard.up('ArrowRight')
  const held=await view();await tick(135)
  near((await view())[3],held[3])
  assert.ok(await p.evaluate(()=>window.bk.nav.playing&&window.bk.nav.freeLook))
  await id('north');near((await view())[3],0)
  await id('face')
  assert.equal(await p.evaluate(()=>window.bk.nav.freeLook),false)
  await id('resume');assert.equal((await at()).playing,false)
  await p.locator('#seek').evaluate(el=>{el.value='614';el.dispatchEvent(new Event('input',{bubbles:true}))})
  near(await p.evaluate(()=>window.bk.nav.progress/window.bk.nav.trail.length),.614)
  await id('resume');await tick(155)
  assert.ok(await p.evaluate(()=>window.bk.nav.progress/window.bk.nav.trail.length)>.614)
  await p.keyboard.down('w');await tick(165);await p.keyboard.up('w')
  const detour=await p.evaluate(()=>[window.bk.nav.detour,window.bk.nav.progress,window.bk.nav.playing])
  assert.ok(detour[0]&&!detour[2])
  await id('orbit');await tick(80)
  near(await p.evaluate(()=>window.bk.nav.progress),detour[1])
  assert.match(await p.locator('[data-action=rejoin]').innerText(),/^Rejoin .*\(.* m\)$/)
  await id('rejoin');await tick(90)
  assert.ok(await p.evaluate(()=>!window.bk.nav.detour&&window.bk.nav.playing))
  assert.ok(await p.evaluate(()=>window.bk.nav.progress)>detour[1])
  await id('stop');assert.ok(!await p.locator('#trail').isVisible())
 }
 mark('start, pause, scrub, play and stop guided walk and reverse flight')
 const beforeHome=await view()
 await T.home()
 if(phone)await id('undo')
 else await p.keyboard.press('z')
 same(await view(),beforeHome)
 assert.equal(await p.evaluate(()=>!!window.bk.nav.lastPose),false)
 mark('route free look, detour and resume, one-step Home undo')
 await T.home();await id('help')
 await id('construction');assert.ok(!await p.evaluate(()=>window.bk.shed.visible))
 await id('construction');assert.ok(await p.evaluate(()=>window.bk.shed.visible))
 await id('credits','.link')
 assert.ok((await p.locator('#content').textContent()).includes('2024'))
 await id('help','.plain');await id('hide','.link')
 assert.ok(await p.locator('.reveal').isVisible())
 await id('hide','.reveal');await id('help');await id('recover')
 assert.equal((await at()).paused,false);assert.ok(!(await at()).inside)
 await T.home()
 mark('construction toggle, credits, hide, reveal and camera recovery')
 if(phone){
  for(const [w,h] of [[844,390],[812,375],[668,320],[320,560],[375,667],[390,844]]){
   await id('fly');await layout(w,h)
   await id('places','.location');await id('routes');await id('route-1-go')
   await layout(w,h);await id('stop');await T.home()
  }
 }else{
  await layout(980,680);await layout(1440,900)
 }
 mark('resizing, all visible main controls reachable and page fixed')
 await p.waitForFunction(()=>window.bk.life.generation&&window.bk.land.active===0)
 await tick(250)
 assert.deepEqual(T.errors,[])
 tests.ok=true
 console.log('OK',suite,'steps',tests.steps.length,'assets',loaded,'uncompleted requests',tests.failed.length,'warnings',tests.warnings.length)
}catch(e){
 tests.problem=String(e);tests.current=await at().catch(()=>null)
 await shot(suite+'-failure').catch(()=>{})
 throw e
}finally{report(suite,tests);await T.end()}
