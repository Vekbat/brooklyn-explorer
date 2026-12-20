// Verify the modeled boundary, search coverage, live map and close-range effects.
import {setup,report} from './browser.mjs'
import assert from 'node:assert/strict'
const wk=process.argv.includes('wk'),phone=wk||process.argv.includes('phone')
const t=await setup({wk,phone,scale:phone?2:1,reduce:true})
const {p,tick,id}=t
const exhaustive=process.argv.includes('--addresses')
const suite='boundary-'+(wk?'webkit':'chrome')+(phone?'-touch':'')+(exhaustive?'-addresses':'')
const results={errors:t.errors,failed:t.failed,search:[]}
try{
 await t.go()
 results.boundary=await p.evaluate(()=>{
  const {nav:n,hud,light}=window.bk
  const original=n.view(),edge=(x,z)=>n.coverage.edge(x,z).d
  const checks=[]
  function check(value,reason){if(!value)throw Error(reason);checks.push(reason)}
  const field=light.uniforms.coreDist.value.image
  check(field.width===800&&field.height===640&&field.data.length===800*640,'single-channel field')
  check(n.coverage.inside(-31,130)&&n.coverage.inside(1320,0)&&!n.coverage.inside(1920,0),'exact core')
  check(n.validLand(1920,0)&&!n.validLand(1940,0)&&!n.validLand(2120,0),'street-width margin')
  for(const x of [1914,1940,1980,2020,2060]){
   const d=edge(x,0),min=n.streets.heights.at(x,0)+1.72+Math.min(130,d*.45)
   check(Math.abs(n.flyFloor(x,0)-min)<1e-5&&!n.fits(x,0,min-.2)&&n.fits(x,0,min+.2),'bowl at '+x)
  }
  for(const x of [2100,2160,2240,2320])check(edge(x,0)>160&&!n.fits(x,0,1400),'high outer limit '+x)
  const scenic=['NYC Ferry','East River','New York Harbor','The waterfront','Manhattan Bridge','The Promenade','Roebling Rink']
  for(const title of scenic){
   const p=hud.places.find(a=>a.title===title).point
   check(edge(p.x,p.z)<.001,title+' scenic corridor')
   const f=n.floor(p.x,p.z,p.absolute)
   check(Math.abs(n.flyFloor(p.x,p.z,p.absolute)-f-1.72)<1e-6,title+' eye height')
  }
  const fly=(x,h=212)=>({mode:'fly',x,z:0,h,yaw:90,pitch:0})
  n.jump(fly(0,1400),'',true)
  check(n.pos.y===500&&!n.fits(0,0,501)&&n.fits(0,0,500),'high bookmark and flight ceiling')
  n.jump(fly(2500,2),'',true)
  check(Math.abs(edge(n.pos.x,n.pos.z)-160)<.06&&n.h>=73.71,'project distant saved view')
  n.jump(fly(2000),'',true)
  const initial=n.pos.x
  n.keys.add('KeyW');n.keys.add('ShiftLeft')
  for(let i=0;i<65;i++)n.step(.04)
  n.keys.clear()
  const peak=edge(n.pos.x,n.pos.z)
  check(n.pos.x>initial&&peak>139&&peak<160,'damp outward motion')
  check(document.getElementById('note').textContent.includes('Edge of modeled Brooklyn'),'edge notice')
  const reduced=n.reduced
  n.reduced=false
  for(let i=0;i<20;i++)n.step(.04)
  check(edge(n.pos.x,n.pos.z)<peak-.8,'elastic return')
  n.reduced=reduced
  n.switch('orbit')
  check(edge(n.pivot.x,n.pivot.z)<=35.001,'bounded pivot')
  for(let j=0;j<90;j++){
   n.turn(6,-1.7)
   const {x,y,z}=n.pos
   if(edge(x,z)>160.001||y<n.flyFloor(x,z,y)-.01)throw Error('orbit escaped bowl')
  }
  const onShore=(x,z)=>['Lower Manhattan','Governors Island'].includes(window.bk.chart.district(x,z))
  for(const [name,x,z] of [
   ['FiDi',-2000,-1960],['South Street Seaport',-1600,-1800],['Chinatown',-1460,-2450],
   ['Civic Center',-2340,-2650],['Battery Park',-2830,-1260],['Governors Island',-3030,322]
  ]){
   check(onShore(x,z)&&!n.validLand(x,z)&&!n.fits(x,z,n.floor(x,z)+1.72,true),name+' walk')
   const p=n.coverage.limit(x,z)
   check(p.x>x&&!onShore(p.x,p.z)&&n.fits(p.x,p.z,450),name+' projection')
   for(const mode of ['fly','orbit']){
    n.jump({...fly(x,450),z,mode},'',true)
    check(!n.fits(x,z,450)&&n.pos.x===p.x&&n.pos.z===p.z,name+' '+mode)
    if(mode==='orbit')check(edge(n.pivot.x,n.pivot.z)<=35.001,name+' pivot')
   }
  }
  n.reduced=false
  for(const title of ['Manhattan Bridge path','Manhattan Bridge arch']){
   const q=hud.places.find(a=>a.title===title).point
   const p=n.coverage.limit(q.x,q.z)
   for(const [mode,lift] of [['fly',false],['fly',true],['orbit',false]]){
    n.jump(q,title)
    check(!n.tween&&n.mode==='walk'&&n.deck(q.x,q.z)>0&&n.fits(q.x,q.z,n.pos.y,true),title+' walk')
    check(!n.validLand(q.x+45,q.z)&&!n.fits(q.x,q.z,450),title+' deck only')
    n.switch(mode,lift)
    check(!n.tween&&n.mode===mode&&n.pos.x===p.x&&n.pos.z===p.z&&n.fits(p.x,p.z,n.pos.y),title+' '+mode)
    if(mode==='orbit'){
     for(let j=0;j<120;j++){
      n.turn(4,0);n.dolly(.95)
      const {x,y,z}=n.pos
      if(!n.fits(x,z,y)||onShore(x,z)||onShore(n.pivot.x,n.pivot.z))throw Error(title+' orbit escaped')
     }
    }else{
     n.keys.add('KeyW');n.step(.05);n.keys.clear()
     check(Math.hypot(n.pos.x-p.x,n.pos.z-p.z)>.1,title+' can leave edge')
    }
   }
   n.jump(q,title);n.jump(original,'City Point')
   check(!n.tween&&n.mode==='walk'&&n.pos.x===original.x,title+' return')
  }
  n.reduced=reduced
  n.jump(original,'City Point',true)
  return {checks:checks.length,peak}
 })
 console.log('boundary',results.boundary)
 await id('places','.location')
 const q=p.locator('#query')
 for(const [value,title,kind] of [
  ['68 Clinton Avenue','68 Clinton Ave','Clinton Hill'],['South 5th','S 5 Street','Street'],['North 7th Street','N 7 Street','Street'],
  ['141 Flushing','141 Flushing Ave','Wallabout'],
  ['Schermerhorn','Schermerhorn Street','Street'],['Court Street','Court Street','Street'],
  ['Montague','Montague Street','Street'],['MetroTech Roadway','MetroTech Roadway','Street'],
  ['MetroTech Walk','MetroTech Walk','Street'],['First Avenue','First Avenue','Street'],
  ['Hunts Lane','Hunts Lane','Street'],['Jay St-MetroTech','Jay St-MetroTech Station','Subway'],
  ['A train','Jay St-MetroTech Station','Subway'],['F','Jay St-MetroTech Station','Subway'],
  ['2','Hoyt St Station','Subway'],['MTA R','Borough Hall/Court St Station','Subway']
 ]){
  await q.fill(value)
  const matches=await p.evaluate(()=>{
   const {hud,nav:n}=window.bk
   return hud.page.map(row=>{
    const {x,z,absolute}=row.point
    const ok=hud.places.includes(row)||n.coverage.inside(x,z)&&n.fits(x,z,n.floor(x,z,absolute)+1.72,true)
    return {title:row.title,sub:row.sub,ok}
   })
  })
  assert(matches.some(e=>e.title===title&&e.sub.startsWith(kind)),JSON.stringify({value,matches}))
  assert(matches.every(e=>e.ok),JSON.stringify(matches.filter(e=>!e.ok)))
  results.search.push({value,first:matches[0].title,total:matches.length})
 }
 // Every distinct road, named walking path, station and train line in the
 // model plus a deterministic sample of address aliases. Match exact names,
 // since a differently named street with a common prefix can mask a miss.
 results.inventory=await p.evaluate(async exhaustive=>{
  const {chart:c,nav:n}=window.bk
  const streets=new Map(),stations=new Map(),lines=new Set()
  for(const entry of c.candidates){
   if(entry.lines){
    stations.set(entry.simple,entry.name+' Station')
    for(const line of entry.lines.toLowerCase().split(/\s+/))lines.add(line)
   }else streets.set(entry.simple,entry.name)
  }
  let count=0
  function find(query){
   const rows=c.addressMatches(query)
   for(const {point:{x,z},title} of rows){
    if(!n.coverage.inside(x,z)||!n.fits(x,z,n.floor(x,z)+1.72,true))throw Error('Invalid search landing for '+title)
    count++
   }
   return rows
  }
  for(const [q,title] of [...streets,...stations]){
   if(!find(q).some(r=>r.title===title))throw Error('Missing exact result for '+title)
  }
  for(const name of ['Little Street','First Avenue','Kay Ave']){
   if(![...streets.values()].includes(name))throw Error('Missing Yard approach '+name)
  }
  for(const q of lines){
   if(!find(q).some(r=>r.sub.startsWith('Subway')&&r.sub.split(' · ')[1].toLowerCase().split(' ').includes(q)))throw Error('Missing train '+q)
  }
  // The Pratt sculpture belongs on the lawn, clear of this entrance.
  const restored=c.addressMatches(c.addresses.find(a=>a.name==='207 Ryerson Street')?.simple).find(row=>row.title==='207 Ryerson Street')
  if(!restored||!n.fits(restored.point.x,restored.point.z,n.floor(restored.point.x,restored.point.z)+1.72,true))
   throw Error('207 Ryerson Street must be accessible')
  const addresses=exhaustive?c.addresses:c.addresses.filter((_,i)=>i%23===0)
  const first=count
  for(const [i,a] of addresses.entries()){
   find(a.simple)
   if(exhaustive&&i%240===0)await new Promise(resolve=>requestAnimationFrame(resolve))
  }
  return {streets:streets.size,stations:stations.size,lines:lines.size,addresses:addresses.length,landings:count,addressResults:count-first}
 },exhaustive)
 console.log('inventory',results.inventory)
 // Exclude the Yard's South Street. Directional aliases now share a
 // single index entry, e.g. 94 North 1 Street and 94 N 1 St.
 assert.equal(results.inventory.streets,323)
 assert.equal(results.inventory.stations,22)
 assert.equal(results.inventory.lines,17)
 assert.equal(results.inventory.addresses,exhaustive?24267:1056)
 // Numeric train-line queries also match house numbers. Count only the
 // address-query phase here, then verify the combined inventory separately.
 assert.equal(results.inventory.addressResults,exhaustive?21601:952)
 assert.equal(results.inventory.landings,exhaustive?22165:1516)
 for(const outside of ['1140 Bedford Avenue','556 Baltic Street']){
  await q.fill(outside)
  assert.equal(await p.locator('#results .place').count(),0)
 }
 await q.fill('Montague')
 await id('place-0');await tick(210)
 assert(await p.evaluate(()=>{
  const {nav:n,chart:c}=window.bk
  return n.label==='Montague Street'&&n.mode==='walk'&&c.visited.has('Brooklyn Heights')&&
   JSON.parse(localStorage.getItem('brooklyn.city.visited.v1')).includes('Brooklyn Heights')
 }))
 await id('places','.location');await id('map','#panel ')
 await tick(270);await t.shot(suite+'-map')
 assert(await p.evaluate(()=>{
  const {chart}=window.bk,ctx=document.getElementById('bigMap').getContext('2d')
  ctx.save();ctx.resetTransform()
  const test=ctx.isPointInPath(chart.border,-31,130,'evenodd')&&!ctx.isPointInPath(chart.veil,-31,130,'evenodd')&&
   ctx.isPointInPath(chart.veil,2120,0,'evenodd')&&chart.districts.size===12&&
   ctx.isPointInPath(chart.border,1320,0,'evenodd')&&
   ctx.isPointInPath(chart.border,2135,-2973,'evenodd')&&!ctx.isPointInPath(chart.veil,1033,-761,'evenodd')
  ctx.restore();return test
 }))
 await id('close')
 const center=async(kind,ground)=>{
  await p.evaluate(ground=>{
   const {nav:n,hud}=window.bk
   n.jump(ground?{x:-31,z:130,h:19,pitch:-88,yaw:0,mode:'fly'}:hud.places.find(r=>r.title==='7 DeKalb from above').point,'',true)
  },ground)
  if(!phone){const {width,height}=p.viewportSize();await p.mouse.move(width/2,height/2)}
  await p.waitForFunction(kind=>{
   const r=document.getElementById('reticle')
   return !r.hidden&&r.dataset.aim===kind
  },kind,{timeout:3500})
 }
 await center('land',true)
 await center('building',false)
 // Use the real postprocess pass at and immediately below the pacing threshold.
 const aa=await p.evaluate(()=>{
  const {optic,renderer,scene,cam}=window.bk
  return [.75,.74].map(scale=>{optic.render(renderer,scene,cam,scale);return optic.finish.uniforms.fxaa.value})
 })
 assert.deepEqual(aa,[phone,false]);results.fxaa=aa
 await p.evaluate(()=>{
  const {hud,nav:n}=window.bk
  n.jump(hud.places.find(r=>r.title==='Roebling Rink').point,'Roebling Rink',true)
 })
 const bodies=()=>p.evaluate(()=>{
  const {scene}=window.bk
  const bodies=[],mirror=scene.getObjectByName('Roebling Rink · soft reflections')
  scene.traverse(o=>{
   if(!o.name.startsWith('On ice ·'))return
   if(!mirror?.children.some(m=>m.instanceMatrix===o.instanceMatrix))throw Error('Reflections out of sync')
   for(let j=0;j<o.count;j++){
    const a=o.instanceMatrix.array,x=a[16*j+12],z=a[16*j+14]
    const u=(x+960.25)*.6917+(z+1454.4)*.7222,d=-(x+960.25)*.7222+(z+1454.4)*.6917
    if(u<23.92||u>56.84||d< -19.08||d>7.75)throw Error('Skater left ice')
    bodies.push([x,z])
   }
  })
  return bodies
 })
 const before=await bodies()
 assert.equal(before.length,phone?6:11)
 await tick(220);assert.deepEqual(await bodies(),before,'reduced motion')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.waitForFunction(()=>!window.bk.nav.reduced)
 await tick(320)
 const moving=await bodies()
 await tick(420)
 const after=await bodies()
 assert(after.every(([x,z],i)=>Math.hypot(x-moving[i][0],z-moving[i][1])>.1))
 await p.evaluate(()=>window.bk.nav.home())
 const frozen=await bodies()
 await tick(270);assert.deepEqual(await bodies(),frozen,'distance cull')
 results.skaters=after.length

 // Restore old bridge, fringe and Manhattan bookmarks after a real reload.
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForFunction(()=>window.bk.nav.reduced)
 const save=async title=>{
  await id('bookmark')
  await p.locator('#viewName').fill(title)
  const b=p.locator('#saveForm button[type=submit]')
  if(phone)await b.tap();else await b.click()
  await p.locator('#panel').waitFor({state:'hidden'})
 }
 const list=async()=>{await id('places','.location');await id('saved')}
 const camera=()=>p.evaluate(()=>({pose:window.bk.nav.view(),fov:window.bk.cam.fov}))
 const square=await camera()
 await save('My square')
 assert(await p.evaluate(()=>{
  const n=window.bk.nav
  n.jump({mode:'fly',x:-1038,z:-3030,h:225,yaw:160,pitch:-4},'',true)
  return n.pos.z> -2100&&n.fits(n.pos.x,n.pos.z,n.pos.y)
 }))
 const north=await camera()
 await save('North of Canal')
 await p.evaluate(()=>{
  const key='brooklyn.city.views.v1',saved=JSON.parse(localStorage.getItem(key))
  const old={title:'Old fringe',sub:'Walk',point:{mode:'walk',x:1320,z:0,h:1.72,yaw:90,pitch:0}}
  // Simulate a bookmark written before the bridge corridor was retired.
  Object.assign(saved[0].point,{x:-1038,z:-3030})
  saved.push(old,{...old,title:'Seaport',point:{...old.point,x:-1600,z:-1800,mode:'fly'}},
   {...old,title:'Invalid position',point:{...old.point,x:1e6}})
  localStorage.setItem(key,JSON.stringify(saved))
 })
 await p.reload({waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.bk?.land.loaded>0)
 await list()
 results.bookmarks=await p.locator('#results .place').evaluateAll(a=>a.map(v=>v.getAttribute('aria-label')))
 assert.deepEqual(results.bookmarks,['North of Canal','My square','Old fringe','Seaport'])
 await id('place-0');assert.deepEqual(await camera(),north)
 await list();await id('place-1');assert.deepEqual(await camera(),square)
 await list();await id('place-2')
 assert(await p.evaluate(()=>{
  const n=window.bk.nav
  const [x,z]=n.nearest(1320,0)
  return n.mode==='walk'&&n.pos.x===x&&n.pos.z===z&&n.fits(x,z,n.pos.y,true)
 }))
 await list();await id('place-3')
 assert(await p.evaluate(()=>{
  const n=window.bk.nav,{x,z}=n.coverage.limit(-1600,-1800)
  return n.mode==='fly'&&n.pos.x===x&&n.pos.z===z&&n.fits(x,z,n.pos.y)
 }))
 if(phone)assert(square.fov>north.fov)
 results.portraitFov=square.fov
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
 console.log(suite,'passed',results.search.length,'searches,',results.skaters,'skaters')
}finally{report(suite,results);await t.end()}
