import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const phone=process.argv.includes('phone'),wk=process.argv.includes('wk')
const log='daylight-'+(wk?'webkit':'chrome')+(phone?'-touch':'')
const t=await setup({wk,phone,width:phone?390:1440,height:phone?844:900,scale:phone?2:1})
const {p,go,id,tick,shot}=t
const out={errors:t.errors,console:t.warnings,failed:t.failed,samples:[],sizes:[]}
const act=async selector=>{const target=p.locator(selector);if(phone)await target.tap({timeout:5000});else await target.click({timeout:5000})}
const sample=async m=>{
 await p.waitForFunction(minute=>window.bk.light.minute===minute&&!window.bk.light.dirty,m,{timeout:3500})
 const v=await p.evaluate(()=>{
  const l=window.bk.light
  return [l.minute,...l.uniforms.sun.value.toArray(),l.uniforms.daylight.value,l.uniforms.uDusk.value]
 })
 if(m<=985)assert.ok(v[2]>-.025&&v[3]>0,'sun is within the winter daylight window')
 else assert.ok(v[2]<0&&v[3]>0,'sun has set in the southwest')
 out.samples.push(v)
 return v
}
const choose=async minute=>{
 await act('[data-time="'+minute+'"]')
 const v=await sample(minute)
 assert.equal(await p.locator('[data-time="'+minute+'"]').getAttribute('aria-pressed'),'true')
 return v
}
async function measure(){
 const check=await p.evaluate(()=>Array.from(document.querySelectorAll('#sunBar button, #sunlight')).map(el=>{
  const {x,y,width:w,height:h}=el.getBoundingClientRect()
  return {key:el.dataset.time||el.dataset.action||el.id,x,y,w,h,visible:x>=0&&y>=0&&x+w<=innerWidth+1&&y+h<=innerHeight+1&&el.contains(document.elementFromPoint(x+w/2,y+h/2))}
 }))
 assert(check.every(q=>q.visible&&q.h>=40),JSON.stringify(check))
 out.sizes.push({...p.viewportSize(),controls:check.length})
}
try{
 await go()
 await p.waitForFunction(()=>window.bk.life.generation>0&&!window.bk.land.active)
 const middle=await sample(790)
 assert(middle[1]<0&&middle[2]>.37&&middle[2]<.44)
 assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),false)
 await id('help')
 await id('traffic')
 assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),true)
 assert.equal(await p.locator('[data-action=traffic]').getAttribute('aria-checked'),'true')
 await id('traffic')
 assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),false)
 await id('close');await id('daylight','.tools ')
 assert.deepEqual(await p.evaluate(()=>[window.bk.nav.paused,window.bk.hud.dialog.open,document.querySelector('#sunBar').hidden]),[false,false,false])
 const before=await t.view()
 await p.keyboard.down('w');await tick(165);await p.keyboard.up('w')
 assert.ok(Math.abs((await t.view())[2]-before[2])>.1,'walking with sun bar open')
 await id('fly');await id('orbit');await p.keyboard.down('ArrowLeft');await tick(130);await p.keyboard.up('ArrowLeft')
 assert.ok(await p.locator('#sunBar').isVisible())
 assert.equal(await p.evaluate(()=>window.bk.nav.mode),'orbit')
 await id('nyc')
 assert.equal(await p.locator('[data-action=nyc]').getAttribute('aria-pressed'),'true')
 const ny=await p.evaluate(()=>new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).format(new Date()).split(':').map(Number))
 assert.ok(Math.abs(await p.evaluate(()=>window.bk.light.minute)-Math.min(1110,Math.max(450,ny[0]*60+ny[1])))<=1)
 await choose(790)
 await tick(250);await measure()
 assert.equal(await p.locator('#sunHour').textContent(),'1:10 PM')
 const clocks=()=>p.evaluate(()=>{
  const out=[];window.bk.scene.traverse(o=>{if(o.name==='Clock hands')out.push([...o.instanceMatrix.array])});return out
 })
 const noonClocks=await clocks()
 assert.ok(noonClocks.length>=9)
 const morning=await choose(455)
 assert.equal(await p.evaluate(()=>window.bk.nav.yaw),117.7)
 assert(Math.abs(Math.atan2(morning[1],-morning[3])*180/Math.PI-117.7)<.001)
 const morningClocks=await clocks()
 assert.ok(morningClocks.every((v,i)=>v.some((n,j)=>Math.abs(n-noonClocks[i][j])>.01)))
 assert(morning[1]>.7&&morning[2]<middle[2])
 await tick(240);await shot(log+'-morning')
 assert.equal(await p.locator('#sunHour').textContent(),'7:35 AM')
 const box=await p.locator('#sunlight').boundingBox()
 if(phone)await p.touchscreen.tap(box.x+box.width*.4,box.y+box.height/2)
 else {await p.locator('#sunlight').focus();await p.keyboard.press('ArrowRight')}
 await tick(300)
 const adjusted=await p.evaluate(()=>window.bk.light.minute)
 assert(phone?adjusted>580&&adjusted<750:adjusted===456,'slider '+adjusted)
 await sample(adjusted)
 const eve=await choose(962)
 assert(eve[1]<-.6&&eve[2]<.16)
 assert.equal(await p.locator('#sunHour').textContent(),'4:02 PM')
 for(const [width,height] of (phone?[[320,560],[844,390],[668,320],[390,844]]:[[924,663]])){
  await p.setViewportSize({width,height});await tick(250);await measure()
  if(width===844)await shot(log+'-landscape')
 }
 const gaps=await p.evaluate(async()=>{
  const l=window.bk.light,far=l.far.render,at=[]
  l.far.render=function(...args){at.push(performance.now());return far.apply(this,args)}
  l.scrubbing=true
  const el=document.querySelector('#sunlight')
  for(let i=0;i<24;i++){
   el.value=String(962+i);el.dispatchEvent(new Event('input'))
   await new Promise(r=>requestAnimationFrame(r))
  }
  l.far.render=far;l.scrubbing=false
  return at.slice(1).map((n,i)=>n-at[i])
 })
 assert.ok(gaps.length&&gaps.every(n=>n>=64),JSON.stringify(gaps))
 out.farIntervals=gaps
 const dusk=await sample(985)
 assert.ok(dusk[5]>.97&&middle[5]===0&&morning[5]>.5)
 assert.equal(await p.locator('#sunHour').textContent(),'4:25 PM')
 await t.shot(log+'-twilight')
 const baseView=await t.view()
 await choose(1020);await tick(210)
 assert.deepEqual(await t.view(),baseView,'Blue hour holds the same view')
 await shot(log+'-blue')
 await p.locator('#sunlight').focus();await p.keyboard.press('End')
 const night=await sample(1110)
 assert.ok(night[2]<-.25&&night[4]<.05&&night[5]>.99)
 assert.equal(await p.locator('#sunHour').textContent(),'6:30 PM')
 await shot(log+'-night')
 assert.equal(await p.evaluate(()=>window.bk.hud.sound.ctx===undefined),true,'no audio before opt-in')
 await id('audio','#sunBar ')
 await p.waitForFunction(()=>window.bk.hud.sound.enabled)
 await tick(260)
 assert.equal(await p.locator('#sunBar [data-action=audio]').getAttribute('aria-checked'),'true')
 out.sound=await p.evaluate(async()=>{
  const {ctx,out,layers}=window.bk.hud.sound
  const analyser=ctx.createAnalyser()
  out.connect(analyser)
  const signal=new Float32Array(analyser.fftSize)
  await new Promise(resolve=>setTimeout(resolve,200))
  analyser.getFloatTimeDomainData(signal)
  out.disconnect(analyser)
  return {voices:layers.size,state:ctx.state,peak:Math.max(...signal.map(Math.abs))}
 })
 assert(out.sound.state==='running'&&out.sound.voices===7&&out.sound.peak>.00001,JSON.stringify(out.sound))
 await id('audio','#sunBar ')
 await p.waitForFunction(()=>window.bk.hud.sound.ctx.state==='suspended',null,{timeout:4000})
 assert.equal(await p.evaluate(()=>window.bk.hud.sound.enabled),false)
 await id('bookmark')
 assert.ok(await p.locator('#sunBar').isHidden())
 await p.locator('#viewName').fill('December light');await act('#saveForm button[type=submit]')
 // The prior release removes bookmarks with minutes outside 450–985 when
 // saving its list. Keep the pose readable there and the new time lossless.
 const stored=await p.evaluate(()=>JSON.parse(localStorage.getItem('brooklyn.city.views.v1'))[0])
 assert.equal(stored.minute,985)
 assert.equal(stored.nightMinute,1110)
 assert.equal(await p.evaluate(()=>window.bk.hud.saved[0].minute),1110)
 await p.waitForFunction(()=>!window.bk.land.active)
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.bk?.land.loaded>0)
 await sample(790)
 await id('places','.location');await id('saved');await id('place-0')
 await sample(1110)
 await id('help');await id('daylight','.link');await choose(790);await id('closeSun')
 await p.waitForFunction(()=>!window.bk.land.active)
 assert.deepEqual(t.errors,[]);out.ok=true;console.log(log,out.samples,out.sizes)
}catch(e){await shot(log+'-failure');out.problem=String(e);throw e}
finally{report(log,out);await t.end()}
