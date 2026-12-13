// Run on the built viewer. Pass "realtime" for one complete 90-second clock.
import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const wk=process.argv.includes('wk'),real=process.argv.includes('realtime')
const motion=process.argv.includes('motion')
const t=await setup({wk,phone:wk,scale:wk?2:1,reduce:!motion})
const {p,tick,id}=t
const name='lastLight-'+(wk?'webkit-touch':'chrome')+(motion?'-motion':'')+(real?'-real':'')
const log={shots:[],layouts:[],errors:t.errors,failed:t.failed}
async function start(run){
 await id('places','.location');await id('routes')
 assert.equal(await p.locator('[data-action^="route-"]').count(),8)
 await id(run);await tick(180)
 const state=await p.evaluate(()=>{
  const {hud,nav,light}=window.bk
  return {active:nav.photoMode&&hud.game.active&&light.scrubbing,label:nav.label,minute:light.minute,paused:nav.paused}
 })
 const first=run==='sunset'?935:450
 assert(state.active&&!state.paused&&state.minute>=first&&state.minute<first+2,JSON.stringify(state))
 assert.equal(state.label,run==='sunset'?'Ferry gangway':'City Point')
}
async function layout(width,height,insets,contact=false){
 await p.setViewportSize({width,height})
 await p.evaluate(insets=>{
  for(const [i,k] of ['t','b','l','r'].entries()){
   const s=document.documentElement.style
   if(insets[i])s.setProperty('--'+k,insets[i]+'px')
   else s.removeProperty('--'+k)
  }
 },insets)
 await tick(155)
 const result=await p.evaluate(({insets,contact})=>{
  const rects=[],miss=[],overlaps=[],outside=[]
  const [t,b,l,r]=insets
  const nodes=[...document.querySelectorAll(contact?'#panel button,#panel figure':'#finder button,#movement button,#stick')]
  for(const el of nodes){
   const q=el.getBoundingClientRect()
   if(!q.width||!q.height)continue
   const id=el.dataset.action||el.id||el.tagName
   if(q.top<t-.51||q.bottom>innerHeight-b+.51||q.left<l-.51||q.right>innerWidth-r+.51)outside.push(id)
   if(el.tagName!=='FIGURE'&&!el.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)))miss.push(id)
   for(const {id:other,q:p} of rects)if(q.x<p.right-.51&&q.right>p.x+.51&&q.y<p.bottom-.51&&q.bottom>p.y+.51)overlaps.push([id,other])
   rects.push({id,q})
  }
  const shutter=document.getElementById('shutter').getBoundingClientRect()
  return {width:innerWidth,height:innerHeight,outside,miss,overlaps,count:rects.length,contact,size:shutter.width}
 },{insets,contact})
 log.layouts.push(result)
 assert.deepEqual(result.miss,[],JSON.stringify(result))
 assert.deepEqual(result.outside,[],JSON.stringify(result))
 assert.deepEqual(result.overlaps,[],JSON.stringify(result))
 if(!contact)assert(result.size>=56&&result.count>=8)
}
const sizes=wk?[[390,844,[51,34,0,0]],[844,390,[0,21,59,59]],[667,375,[0,0,0,0]]]:[[1440,900,[0,0,0,0]]]
async function sheet(){
 await p.locator('dialog[data-section=contact][open]').waitFor({timeout:6500})
 const frames=await p.evaluate(async()=>{
  const items=[...document.querySelectorAll('.photos img')]
  await Promise.all(items.map(i=>i.decode()))
  return items.map(i=>{
   const canvas=document.createElement('canvas');canvas.width=40;canvas.height=40
   const ctx=canvas.getContext('2d');ctx.drawImage(i,0,0,40,40)
   const rgb=ctx.getImageData(0,0,40,40).data
   const values=rgb.filter((_,j)=>j%4===1)
   return {title:i.alt,range:Math.max(...values)-Math.min(...values),size:i.naturalWidth,time:i.parentElement.querySelector('time').textContent}
  })
 })
 assert.equal(frames.length,3)
 assert(frames.every(f=>f.range>28&&f.size>110),JSON.stringify(frames))
 log.shots.push(frames)
 assert.equal(await p.evaluate(()=>window.bk.light.minute),790)
}
try{
 await t.go()
 assert(await p.locator('#finder').isHidden())
 assert.equal(await p.locator('article.lastLight').count(),0)
 await start('sunset')
 await id('shutter')
 assert.equal(await p.evaluate(()=>window.bk.hud.game.step),0)
 const h=await p.evaluate(()=>window.bk.nav.pos.y)
 await id('lift')
 await p.waitForFunction(()=>!window.bk.nav.tween)
 assert(await p.evaluate(h=>window.bk.nav.mode==='fly'&&window.bk.nav.pos.y>=h+54.9,h))
 const pos=await t.view()
 await id('exitPhotos')
 assert.deepEqual(await t.view(),pos)
 assert(await p.evaluate(()=>window.bk.light.minute===790&&!window.bk.light.scrubbing&&!window.bk.nav.photoMode))
 await start('sunrise');await p.keyboard.press('Escape')
 assert(await p.locator('#finder').isHidden())
 assert.equal(await p.evaluate(()=>window.bk.light.minute),790)
 for(const run of ['sunset','sunrise']){
  await start(run)
  for(let i=0;i<3;i++){
   await layout(...sizes[i%sizes.length])
   await id('guide')
   await p.waitForFunction(()=>window.bk.hud.game.locked&&document.getElementById('finder').classList.contains('locked'),null,{timeout:4500})
   if(i===0){
    await p.evaluate(()=>window.bk.nav.turn(140,0))
    await p.waitForFunction(()=>!window.bk.hud.game.locked)
    await id('guide')
    await p.waitForFunction(()=>window.bk.hud.game.locked)
   }
   await tick(225)
   if(motion&&i===1&&run==='sunset'){
    const start=await p.evaluate(()=>window.bk.ferry.distance)
    await p.waitForFunction(start=>window.bk.ferry.distance>start+.16,start,{timeout:3000})
    log.moving=await p.evaluate(()=>({
     locked:window.bk.hud.game.locked,traffic:window.bk.traffic.enabled,
     elapsed:window.bk.hud.game.elapsed,distance:window.bk.ferry.distance
    }))
    assert(log.moving.traffic&&log.moving.locked&&log.moving.distance>start,JSON.stringify(log.moving))
   }
   if(i===1)await t.shot(name+'-'+run)
   if(wk||i===2)await id('shutter')
   else await p.keyboard.press(i?'Enter':'Space')
   await p.waitForFunction(k=>window.bk.hud.game.step===k,i+1,{timeout:4000})
  }
  await sheet()
  for(const [w,h,safe] of sizes)await layout(w,h,safe,true)
  if(run==='sunset'){
   await t.shot(name+'-sheet')
   await id('savePhotos')
   const views=await p.evaluate(()=>JSON.parse(localStorage.getItem('brooklyn.city.views.v1')))
   assert.equal(views.length,3)
   assert.deepEqual(views.map(v=>v.title),['Under the Span','Ferry Under the Span','Bridge Through Brick'])
   assert(views.every(v=>v.minute>=935&&v.minute<=970&&!('image' in v)))
  }else await id('close')
 }
 // Let sunset finish without a shutter. Exercise both the wall clock and
 // the three automatic captures, including a real-time variant for release QA.
 await p.emulateMedia({reducedMotion:'no-preference'})
 await start('sunset')
 const begin=Date.now()
 for(const s of [2,45,88,90]){
  if(!real)await p.evaluate(s=>{window.bk.hud.game.started=performance.now()-s*1000},s)
  await p.waitForFunction(s=>window.bk.hud.game.elapsed>=s,s,{timeout:54000})
  if(s===90)break
  await p.waitForFunction(k=>window.bk.hud.game.automatic.length>=k,s===2?1:s===45?2:3)
  const time=await p.evaluate(()=>window.bk.light.minute)
  assert(Math.abs(time-(935+s*35/90))<1.2)
 }
 await sheet();log.elapsed=Date.now()-begin
 if(real)assert(log.elapsed>87000&&log.elapsed<99000)
 assert.equal(new Set(log.shots[2].map(f=>f.time)).size,3)
 await id('close')
 await id('places','.location');await id('saved')
 assert.equal(await p.locator('#results .place').count(),3)
 await id('place-0')
 await p.waitForFunction(()=>!window.bk.nav.tween)
 assert.equal(await p.evaluate(()=>window.bk.nav.label),'Under the Span')
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
 console.log(name,'passed',log.layouts.length,'layouts and',log.shots.length,'contact sheets')
}finally{report(name,log);await t.end()}
