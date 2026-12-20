// APP=http://127.0.0.1:5178 node tests/fieldNotes.mjs [wk]
// Run the desktop and simulated touch passes separately on shared machines.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalogue} from '../src/fieldNotes/catalogue.ts'
import {setup} from './browser.mjs'

const wk=process.argv.includes('wk')
const key='brooklyn.city.fieldnotes.v1'
const docs=readFileSync(new URL('../docs/FIELD-NOTES.md',import.meta.url),'utf8')
assert(catalogue.length>=60&&catalogue.length<=80)
for(const field of ['id','title','place','story'])assert.equal(new Set(catalogue.map(n=>n[field])).size,catalogue.length)
for(const n of catalogue){
 assert(n.source&&n.url.startsWith('https://')&&n.story.length>75&&n.story.length<370,n.id)
 assert(docs.split('\n').some(row=>row.includes('`'+n.id+'`')&&row.includes(n.url)),n.id+' missing evidence')
}
const t=await setup({wk,phone:wk,scale:wk?2:1})
const {p,id,go,end,errors,failed}=t
const click=async selector=>{
 const el=p.locator(selector)
 if(wk)await el.tap()
 else await el.click()
}
const shot=async name=>{
 if(process.env.FIELD_NOTES_SHOTS)await p.screenshot({path:process.env.FIELD_NOTES_SHOTS+'/'+name+'.png'})
}
const open=async()=>{
 await id('places','.location')
 await id('discover')
 await id('notes')
 await p.waitForSelector('.fn-list:visible')
}
const fit=async selector=>{
 const issues=await p.locator(selector).evaluate(el=>{
  const {x,y,width,height}=el.getBoundingClientRect()
  return {overflow:el.scrollWidth>el.clientWidth+1,offscreen:x<0||y<0||x+width>innerWidth+1||y+height>innerHeight+1}
 })
 assert.deepEqual(issues,{overflow:false,offscreen:false},selector)
}
const visible=()=>p.waitForSelector('.fn-prompt:visible')
const hidden=()=>p.waitForSelector('.fn-prompt',{state:'hidden'})
const stored=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'[]'),key)

try{
 await go()
 const audit=await p.evaluate(notes=>{
  const {nav:n,chart}=window.bk
  const issues=[]
  let samples=0,peak=0
  const old=n.view(),label=n.label
  for(const note of notes){
   const {id,x,z,district,approach}=note
   const heading=approach*Math.PI/180
   const point={x:x-14*Math.sin(heading),z:z+14*Math.cos(heading),h:1.72,mode:'walk',yaw:approach,pitch:-1}
   const inspect=(x,z,y)=>{
    samples++
    if(!n.coverage.inside(x,z)||!n.fits(x,z,y,true)||chart.district(x,z)!==district)issues.push({id,x,z,y})
   }
   inspect(point.x,point.z,n.floor(point.x,point.z)+1.72)
   n.jump(point,'',true)
   n.keys.add('KeyW')
   for(let i=0;i<70;i++){
    const prev=n.pos.y
    n.step(.2/3.33)
    inspect(n.pos.x,n.pos.z,n.pos.y)
    peak=Math.max(peak,Math.abs(n.pos.y-prev))
   }
   if(Math.hypot(n.pos.x-x,n.pos.z-z,n.pos.y-n.floor(x,z)-1.72)>.02)issues.push({id,reason:'walk deviated'})
  }
  n.jump(old,label,true)
  return {issues,samples,peak,districts:[...chart.districts.keys()].sort()}
 },catalogue)
 assert.deepEqual(audit.issues,[])
 assert(audit.peak<.63)
 assert.equal(audit.districts.length,7)
 assert.deepEqual([...new Set(catalogue.map(n=>n.district))].sort(),audit.districts)
 console.log('Street checks',audit)
 const layouts=wk?[[390,844,'wood'],[844,390,'bridge'],[340,700,'mill']]:[[1360,840,'dime']]
 const collected=[]
 for(const [width,height,marker] of layouts){
  await p.setViewportSize({width,height})
  const note=catalogue.find(n=>n.id===marker)
  await open()
  await fit('#panel');await fit('.fn-list')
  assert.equal(await p.locator('.fn-list details').count(),7)
  await shot(width+'-list')
  const details='details[data-district="'+note.district+'"]'
  await click(details+' summary')
  const row='[data-field-id="'+marker+'"]'
  assert.equal(await p.locator(row).getAttribute('data-found'),'false')
  await click(row)
  await visible()
  assert.deepEqual(await stored(),collected,'Choosing a starting point must leave the note undiscovered')
  await fit('.fn-prompt')
  assert.equal(await p.locator('.fn-prompt').getAttribute('data-marker'),marker)
  const ready=await p.evaluate(note=>{
   const {nav:n,scene}=window.bk
   const g=scene.getObjectByName('Brass field markers')
   const m=g?.getObjectByName(note.id)
   const v=m?.position.clone().project(n.camera)
   const r=document.querySelector('.fn-prompt').getBoundingClientRect()
   const conflicts=[...document.querySelectorAll('#stick,.location,.north,.tools,.corner,.dock,.right,#trail')].filter(el=>{
    const q=el.getBoundingClientRect()
    return q.width&&q.height&&r.x<q.right&&r.right>q.x&&r.y<q.bottom&&r.bottom>q.y
   })
   return n.mode==='walk'&&Math.abs(Math.hypot(n.pos.x-note.x,n.pos.z-note.z)-14)<.01&&
    g?.visible&&m?.visible&&Math.abs(v.x)<.1&&Math.abs(v.y)<.3&&m.material.depthTest&&conflicts.length===0
  },note)
  assert(ready,'Approach, framing or prompt hitbox failed at '+marker)
  await shot(width+'-walk')
  await p.keyboard.press('u');await hidden()
  await p.keyboard.press('u');await visible()
  await id('daylight');await hidden()
  await id('closeSun');await visible()
  await p.evaluate(()=>window.bk.nav.turn(25,0))
  if(wk)await click('.fn-prompt')
  else await p.keyboard.press('n')
  const facing=await p.evaluate(()=>window.bk.nav.yaw)
  assert(Math.abs(Math.sin((facing-note.approach)*Math.PI/360))<.001)
  if(wk){
   // Playwright's tap API sends up immediately. Hold a touch pointer on the
   // actual stick until the position enters the discovery radius.
   await p.locator('#stick').evaluate(el=>{
    const r=el.getBoundingClientRect()
    el.dispatchEvent(new PointerEvent('pointerdown',{pointerId:51,pointerType:'touch',clientX:r.x+r.width/2,clientY:r.y+6,bubbles:true}))
   })
  }else await p.keyboard.down('w')
  try{
   await p.waitForFunction(()=>document.querySelector('.fn-prompt small')?.textContent.startsWith('Found'),null,{timeout:15000})
  }finally{
   if(wk)await p.locator('#stick').dispatchEvent('pointerup',{pointerType:'touch',pointerId:51})
   else await p.keyboard.up('w')
  }
  collected.push(marker)
  assert.deepEqual(await stored(),collected)
  if(wk)await click('.fn-prompt')
  else await p.keyboard.press('n')
  await p.waitForSelector('.fn-story:visible')
  await hidden()
  await fit('.fn-story')
  assert.equal(await p.locator('.fn-story h3').textContent(),note.title)
  assert.equal(await p.locator('.fn-story a').getAttribute('href'),note.url)
  await shot(width+'-story')
  if(marker==='dime'||marker==='bridge'){
   await click('.fn-story details summary')
   assert(await p.locator('.fn-story details p').isVisible())
   await fit('.fn-story')
  }
  await click('.fn-back')
  await click(details+' summary')
  assert.equal(await p.locator(row).getAttribute('data-found'),'true')
  await click(row)
  await click('.fn-view')
  await p.waitForFunction(note=>Math.abs(window.bk.nav.pos.x-note.x)<.01&&!window.bk.nav.tween,note)
  assert.deepEqual(await stored(),collected)
  await id('fly');await hidden()
  assert.equal(await p.evaluate(()=>window.bk.scene.getObjectByName('Brass field markers').visible),false)
  console.log('Passed',width,height,marker)
 }
 await p.waitForFunction(()=>!window.bk.land.active)
 await go()
 await open()
 assert.equal(await p.locator('[data-field-id][data-found=true]').count(),collected.length)
 await id('close')
 await p.evaluate(key=>{
  const set=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){
   if(k===key)throw new DOMException('Test only','QuotaExceededError')
   return set.call(this,k,v)
  }
  window.bk.place(-636,-238,1.72,151,19)
 },key)
 await visible()
 await open()
 assert.equal(await p.locator('[data-field-id=hall]').getAttribute('data-found'),'true')
 assert.equal(await p.locator('.fn-status:visible').count(),1)
 assert.deepEqual(await stored(),collected)
 assert.deepEqual(errors.slice(0,5),[]);assert.deepEqual(failed.slice(0,5).map(s=>s.slice(0,160)),[])
 console.log('Reload and session fallback passed',wk?'WebKit':'Chromium')
}finally{await end()}
