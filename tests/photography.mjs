// APP=http://127.0.0.1:4178 node tests/photography.mjs [wk] [fallback]
// Exercise the library, viewfinder, downloads and media decoder on the real city.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {inflateSync} from 'node:zlib'
import sharp from 'sharp'
import {setup} from './browser.mjs'
const wk=process.argv.includes('wk'),fallback=process.argv.includes('fallback')
const t=await setup({wk,phone:wk,scale:wk?2:1,reduce:wk})
const {p,id,tick}=t
const name=(wk?'webkit':'chromium')+(fallback?'-animated':'')
const dir=process.env.PHOTO_EVIDENCE
const select=action=>'[data-photo="'+action+'"]:visible'
async function tap(query){
 const b=p.locator(query).first()
 if(wk)await b.tap({timeout:5000});else await b.click({timeout:5000})
}
const act=action=>tap(select(action))
async function proof(view){
 if(!dir)return
 await p.screenshot({path:dir+'/'+name+'-'+view+'.jpg',quality:88,scale:'css'})
}
async function open(){
 await id('places','.location')
 await id('discover','#panel ')
 await id('photos','#panel ')
 await p.waitForSelector('#panel[data-section=photos] .album')
}
async function save(title){
 await id('bookmark','.tools ')
 await p.locator('#viewName').fill(title)
 await tap('#saveForm .accent')
}
const state=()=>p.evaluate(()=>{
 const {nav:n,light:l,hud:h}=window.bk
 return [n.view(),n.label,n.zoom,l.minute,l.aligned,l.scrubbing,n.photoMode,n.paused,h.game.active,
  n.keys.size,n.up,n.joystick.x,n.joystick.y,localStorage.getItem('brooklyn.city.views.v1')]
})
async function layout(){
 const misses=await p.evaluate(()=>{
  const controls=document.querySelectorAll('#cameraView button,#cameraView input,.composing #stick,.composing #vertical button,.printTools button')
  const hits=[]
  const inset=side=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--'+side))||0
  for(const el of controls){
   const b=el.getBoundingClientRect()
   if(!b.width||!b.height)continue
   if(b.left<inset('l')||b.right>innerWidth-inset('r')||b.top<inset('t')||b.bottom>innerHeight-inset('b')||b.width<40||b.height<40||
    !el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))
    hits.push([el.id||el.dataset.photo||el.dataset.action,b.toJSON()])
  }
  return hits
 })
 assert.deepEqual(misses,[])
}
async function download(ext){
 const [file]=await Promise.all([p.waitForEvent('download',{timeout:9000}),act('download')])
 const buf=await fs.readFile(await file.path())
 assert.match(file.suggestedFilename(),ext)
 if(dir)await fs.writeFile(dir+'/'+name+'-'+file.suggestedFilename(),buf)
 return buf
}
async function png(){
 await p.waitForSelector('#cameraView [data-photo=download]')
 const buf=await download(/\.png$/),image=sharp(buf)
 const {width,height,format}=await image.metadata()
 assert.equal(format,'png')
 assert(width>250&&height>250)
 const stats=await image.stats()
 assert(stats.channels.slice(0,3).every(c=>c.max-c.min>65&&c.stdev>10),'Blank PNG')
 console.log('PNG',width,height,buf.length,'bytes')
}
async function record(){
 await act('lapse')
 const chooser=p.locator('.albumLapse select')
 assert.equal(await chooser.locator('option').count(),2)
 await chooser.selectOption({index:1})
 await act('record')
 await p.waitForFunction(()=>window.bk.nav.paused&&window.bk.nav.photoMode&&window.bk.light.minute>465)
 assert.equal(await p.evaluate(()=>window.bk.nav.label),'Day <one>')
}
function checkAnimation(buf){
 let n=0,count=0
 const samples=[]
 for(let i=8;i<buf.length;){
  const length=buf.readUInt32BE(i),type=buf.toString('ascii',i+4,i+8)
  const raw=buf.subarray(i+8,i+8+length)
  if(type==='acTL')count=raw.readUInt32BE()
  if(type==='fcTL')n++
  if(type==='IDAT'||type==='fdAT')samples.push(inflateSync(type==='fdAT'?raw.subarray(4):raw))
  i+=length+12
 }
 assert.equal(n,count)
 assert(n>=10&&samples.length===n&&!samples[0].equals(samples.at(-1)))
 console.log('Animated PNG',n,'decodable frames',buf.length,'bytes')
}
async function video(){
 const buf=await download(/\.(webm|mp4)$/)
 assert(buf.length>30_000)
 assert(buf.toString('ascii',4,8)==='ftyp'||buf.readUInt32BE()===0x1a45dfa3)
 // Sample the real exported file via the preview's object URL. Playback
 // through the end works for streamed WebM files without an index too.
 const samples=await p.locator('.printMedia video').evaluate(async v=>{
  const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true})
  c.width=50;c.height=35
  const take=()=>{
   ctx.drawImage(v,0,0,50,35)
   const g=ctx.getImageData(0,0,50,35).data.filter((_,i)=>i%4===1)
   return [v.currentTime,Math.max(...g)-Math.min(...g),g.reduce((a,b)=>a+b)/g.length]
  }
  v.muted=true;await v.play()
  const out=[]
  const deadline=performance.now()+14500
  for(const when of [.2,3,5.95]){
   while(!v.ended&&v.currentTime<when&&performance.now()<deadline)await new Promise(r=>setTimeout(r,65))
   out.push(take())
  }
  v.pause()
  return out
 })
 console.log('Video',buf.length,'bytes, [seconds, range, brightness]',samples)
 assert(samples.every(([,range])=>range>18))
 assert(samples[2][0]>4.7&&samples[1][2]-samples[2][2]>10,'Expected daylight to visibly become night')
}
try{
 if(dir)await fs.mkdir(dir,{recursive:true})
 if(fallback)await p.addInitScript(()=>Object.defineProperty(window,'MediaRecorder',{value:undefined}))
 await t.go()
 if(wk)await p.evaluate(()=>document.documentElement.style.cssText='--t:51px;--b:34px')
 await save('Day <one>')
 await id('daylight','.tools ')
 await tap('#sunBar [data-time="455"]')
 await p.waitForFunction(()=>!window.bk.nav.tween&&window.bk.light.aligned)
 await id('closeSun')
 await save('Second')
 const before=await state()
 await open()
 assert.equal(await p.locator('.album details').count(),7)
 assert.equal(await p.locator('[data-shot]').count(),14)
 await proof('library')
 await act('free');await act('grid');await act('plus');await act('light')
 await layout()
 await p.locator('.cameraLight input').fill('950')
 await p.waitForFunction(()=>window.bk.light.minute===950&&window.bk.nav.zoom>1)
 await act('light')
 await id('up','#vertical ')
 await p.waitForFunction(()=>window.bk.nav.mode==='fly')
 await p.keyboard.press('b');await p.keyboard.press('p')
 assert.equal(await p.locator('dialog[open]').count(),0)
 if(wk)await act('snap');else await p.keyboard.press('Space')
 await p.waitForSelector('#cameraView [data-photo=download]')
 await layout();await proof('free')
 await png()
 await p.keyboard.press('Escape')
 assert.deepEqual(await state(),before)
 await open()
 await p.waitForSelector('.filmstrip button')
 await tap('[data-shot=juniors]')
 await p.waitForFunction(()=>!document.querySelector('#cameraView').classList.contains('inFrame'))
 await act('snap')
 await p.waitForSelector('#cameraView [data-photo=download]')
 assert.equal(await p.evaluate(()=>localStorage.getItem('brooklyn.city.shots.v1')),null)
 await act('guide')
 await p.waitForSelector('#cameraView.inFrame')
 await act('snap')
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('brooklyn.city.shots.v1')||'[]').includes('juniors'))
 await proof('collected');await layout()
 await act('exit')
 assert.deepEqual(await state(),before)
 await open();await record()
 if(wk){
  await p.setViewportSize({width:844,height:390})
  await p.evaluate(()=>document.documentElement.style.cssText='--l:59px;--r:59px;--b:21px')
 }
 else await p.keyboard.press('Escape')
 await p.waitForSelector('#cameraView',{state:'detached'})
 assert.deepEqual(await state(),before)
 await open()
 if(wk){
  await act('free');await act('plus');await act('snap')
  await p.waitForSelector('#cameraView [data-photo=download]')
  await layout();await png();await proof('landscape')
  await act('roll')
 }
 await record();await proof('recording')
 await p.waitForSelector('.printViewer',{timeout:19000})
 await proof('review');await layout()
 assert.equal(await p.locator('.printViewer strong').innerText(),'Day <one>')
 if(fallback)checkAnimation(await download(/\.apng$/))
 else await video()
 await act('back')
 await id('close','#panel ')
 assert.deepEqual(await state(),before)
 // The roll, checks and original named views have independent lifetimes.
 await t.go()
 await open()
 await p.waitForSelector('.filmstrip button',{timeout:5000})
 assert.equal(await p.locator('[data-shot=juniors]').getAttribute('class'),'done')
 assert.equal(await p.locator('.albumHeading code').innerText(),'1 / 14')
 const size=await p.locator('.filmstrip button').count()
 assert(size>=4)
 // Verify the file handed to the phone's share API without opening a native
 // sheet or sending anything. The first item is the reloaded time-lapse.
 if(wk)await p.evaluate(()=>{
  Object.defineProperties(navigator,{
   canShare:{value:({files})=>files.length===1&&files[0] instanceof File},
   share:{value:async({files:[file],title})=>{
    window.sharedPrint={name:file.name,type:file.type,size:file.size,title}
    throw new DOMException('Dismissed','AbortError')
   }}
  })
 })
 await act('preview')
 if(wk){
  await layout()
  await act('share')
  const shared=await p.evaluate(()=>window.sharedPrint)
  assert.equal(shared.title,'Day <one>')
  assert(['video/mp4','video/webm','image/apng'].includes(shared.type))
  assert(shared.size>30000&&shared.name.endsWith('.'+shared.type.split('/')[1]))
  await p.waitForSelector('.printViewer [data-photo=download]:visible')
 }
 await act('delete');await act('delete')
 await p.waitForFunction(n=>document.querySelectorAll('.filmstrip button').length===n-1,size)
 assert.equal(await p.locator('.albumHeading code').innerText(),'1 / 14')
 await id('close','#panel ')
 assert.equal((await state()).at(-1),before.at(-1))
 await id('places','.location');await id('routes','#panel ');await id('sunset','#panel ')
 await p.waitForFunction(()=>window.bk.hud.game.active)
 await p.keyboard.press('Escape')
 assert(await p.evaluate(()=>!window.bk.nav.photoMode&&!window.bk.hud.game.active))
 assert.deepEqual(t.errors,[])
 // Disposing an inline movie aborts the browser's pending blob range reads.
 assert.deepEqual(t.failed.filter(url=>!url.startsWith('blob:')),[])
 console.log(name,'photography passed')
}catch(e){
 await proof('failure')
 throw e
}finally{await t.end()}
