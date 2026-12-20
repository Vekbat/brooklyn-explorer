// Browser regression for the shared map, surfaced routes and route collision rules.
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'

const phone=process.argv.includes('phone')
const t=await setup({wk:phone,phone,width:phone?382:1170,height:phone?580:780})
const {p}=t
try{
 await t.go()
 const evidence=await p.evaluate(()=>{
  const {nav:n,land,hud,chart}=window.bk
  const details=new Set(land.sections.map(s=>s.key)),errors=[],walks=[]
  const fail=(...args)=>{if(errors.length<12)errors.push(args)}
  for(const [x,z] of [[1975,-1480],[2060,-1640],[2240,-2080]]){
   if(n.fits(x,z,n.floor(x,z)+1.72,true))fail('BQE trench',x,z)
  }
  const x=2473.2,z=-2527.44
  if(Math.abs(n.floor(x,z)-10.45)>.04||!n.fits(x,z,n.floor(x,z)+1.72,true)||
    n.fits(x,z,n.streets.heights.at(x,z)+1.72,true))fail('Meeker embankment')
  for(const place of hud.places.slice(72)){
   const {x,z}=place.point
   if(!n.coverage.inside(x,z)||!n.fits(x,z,n.floor(x,z)+1.72,true))fail('view',place.title,x,z)
   if(chart.district(x,z)!==place.sub)fail('label',place.title,chart.district(x,z))
  }
  const stations=q=>chart.addressMatches(q).filter(r=>r.sub.startsWith('Subway'))
  const flushing=stations('flushingav')
  if(flushing.length!==2||!flushing.some(s=>s.sub.includes('M J'))||!flushing.some(s=>s.sub.includes('· G ·')))
   fail('Flushing Av should have two stations',flushing)
  if(stations('flushingave').length!==2||stations('metropolitanavestation').length!==1)
   fail('Spelled-out station names')
  if(stations('grahamav').length!==1)fail('Graham Av has duplicate stairs')
  for(const key of ['hewesst','grahamav','montroseav','broadway','lorimerst','grandst']){
   if(!chart.addressMatches(key).some(r=>r.sub.startsWith('Subway')))fail('station',key)
  }
  for(const route of [9,10])for(const rev of [false,true]){
   n.route('Walk','walk',hud.paths[route],rev,true)
   const length=n.trail.length,count=Math.ceil(length/.2)
   let maxStep=0,prev
   for(let j=0;j<=count;j++){
    const d=length*j/count,[x,z]=n.sampleTrail(d)
    const key=Math.floor((x+128)/256)+'_'+Math.floor((z+128)/256)
    n.follow(d,.05)
    if(!n.playing||!n.fits(x,z,n.floor(x,z)+1.72,true)||Math.hypot(n.pos.x-x,n.pos.z-z)>.001){
     fail('blocked',route,d,x,z,n.streets.blockAt(x,z,n.floor(x,z)+1.72,.32)?.[0])
     break
    }
    if(!details.has(key)||!n.coverage.inside(x,z)){fail('gap',route,x,z,key);break}
    if(j)maxStep=Math.max(maxStep,Math.abs(n.pos.y-prev))
    prev=n.pos.y
   }
   walks.push({route,rev,length,count,maxStep})
  }
  return {errors,walks}
 })
 console.log(evidence)
 assert.deepEqual(evidence.errors,[])
 assert(evidence.walks.every(w=>w.maxStep<.16&&w.length>(w.route===9?2200:3500)))
 for(const [width,height,name,route,title] of phone?
  [[382,580,'Lee Avenue',9,'Lee Avenue to Broadway'],[594,368,'Graham Avenue',10,'Bedford to Montrose']]:
  [[1170,780,'McCarren Park',10,'Bedford to Montrose']]){
  await p.setViewportSize({width,height})
  await t.id('places','.location')
  await p.locator('#query').fill(name)
  const first=p.locator('#results .place').first()
  assert.equal(await first.getAttribute('aria-label'),name)
  if(phone)await first.tap()
  else await first.click()
  await p.waitForFunction(name=>window.bk.nav.label===name&&!window.bk.nav.tween,name)
  await t.id('map',phone?'.mapIcon':'.mini')
  await t.id('fitMap','#panel ')
  assert(await p.evaluate(()=>{
   const {chart}=window.bk,{x,z,scale}=chart.mapCam,map=document.querySelector('#bigMap')
   return chart.atlas.core.every(r=>r[0].every((v,i)=>Math.abs(v-(i%2?z:x))*scale<(i%2?map.clientHeight:map.clientWidth)/2))
  }))
  await t.id('close','#panel ')
  await t.id('places','.location')
  await t.id('routes','#panel ')
  assert.deepEqual(await p.locator('.journeys article .primary').evaluateAll(buttons=>buttons.slice(0,2).map(b=>b.dataset.action)),['route-9-go','route-10-go'])
  await t.id('route-'+route+'-back','#panel ')
  await p.waitForFunction(title=>window.bk.nav.trail?.title===title&&window.bk.nav.playing,title)
  console.log('PASS',name,width,height,'map fit and reverse walk')
 }
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
}finally{await t.end()}
