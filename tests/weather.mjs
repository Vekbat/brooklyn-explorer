// APP=http://127.0.0.1:4178 node tests/weather.mjs [wk]
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {setup,report} from './browser.mjs'

const wk=process.argv.includes('wk'),phone=wk||process.argv.includes('phone')
const name='weather-'+(wk?'webkit':'chrome')+(phone?'-touch':'')
const t=await setup({wk,phone,scale:phone?2:1})
const {p,id,tick}=t
const log={errors:t.errors,warnings:t.warnings,failed:t.failed,images:{},controls:[]}
const modes=['winter','snow','fog','june']
const bar='#sunBar '
const click=async selector=>{
 const button=p.locator(bar+selector)
 if(phone)await button.tap({timeout:5000})
 else await button.click({timeout:5000})
}
async function settle(){
 const frame=await p.evaluate(()=>window.bk.timing.frames)
 await p.waitForFunction(frame=>{
  const {light,land,timing}=window.bk
  return !light.dirty&&!land.active&&land.settledRevision===land.revision&&timing.frames>frame+1
 },frame,{timeout:12000})
}
async function pose(...args){
 await p.evaluate(a=>window.bk.place(...a),args)
 await settle()
}
async function controls(){
 const buttons=await p.locator(bar+'[data-weather]').evaluateAll(els=>els.map(b=>{
  const {x,y,width:w,height:h}=b.getBoundingClientRect()
  return {key:b.dataset.weather,w,h,visible:x>=0&&y>=0&&x+w<=innerWidth+1&&y+h<=innerHeight+1&&b.contains(document.elementFromPoint(x+w/2,y+h/2))}
 }))
 assert.deepEqual(buttons.map(b=>b.key).sort(),[...modes].sort())
 assert(buttons.every(b=>b.visible&&b.h>=40),JSON.stringify(buttons))
 log.controls.push({...p.viewportSize(),buttons})
}
async function check(mode){
 const state=await p.evaluate(()=>{
  const {light:{uniforms:u},weather,renderer}=window.bk
  const pressed=[...document.querySelectorAll('#sunBar [data-weather][aria-pressed=true]')].map(b=>b.dataset.weather)
  return {mode:weather.mode,visible:weather.group.visible,pressed,
   values:[u.uSnow.value,u.uFog.value,u.uSummer.value],gl:renderer.getContext().getError()}
 })
 assert.deepEqual(state,{mode,visible:mode==='snow',pressed:[mode],values:modes.slice(1).map(m=>Number(m===mode)),gl:0})
}
async function choose(mode){
 const sun=()=>p.evaluate(()=>[window.bk.light.minute,...window.bk.light.uniforms.sun.value.toArray()])
 const before=await sun()
 await click('[data-weather="'+mode+'"]')
 await settle();await check(mode)
 assert.deepEqual(await sun(),before,'weather preserves the December sun and time')
}
const capture=()=>p.screenshot({style:'#ui{visibility:hidden!important}',scale:'css',timeout:15000})
// Render just the tree sprites over black. Comparing the whole park would
// let a darkening sky mask branches that stay day-bright after sunset.
async function branchBrightness(){
 const values=await p.evaluate(()=>{
  const {trees3d,cam,renderer:r,optic,light}=window.bk
  const target=optic.ao.clone(),original=r.getRenderTarget()
  const {uNight,uDusk}=light.uniforms,night=uNight.value,dusk=uDusk.value
  const background=r.getClearColor({copy:c=>c.clone()}),alpha=r.getClearAlpha(),auto=r.autoClear
  target.setSize(384,256)
  const pixels=new Uint8Array(384*256*4)
  const brightness=(meshes,level)=>{
   uNight.value=uDusk.value=level
   r.clear()
   for(const m of meshes)if(m.visible)r.render(m,cam)
   r.readRenderTargetPixels(target,0,0,384,256,pixels)
   let total=0
   for(let i=0;i<pixels.length;i+=4)total+=pixels[i]+pixels[i+1]+pixels[i+2]
   return total
  }
  try{
   r.setRenderTarget(target);r.setClearColor(0,1);r.autoClear=false
   return [trees3d.far,trees3d.tips].map(ms=>[brightness(ms,0),brightness(ms,1)])
  }finally{
   uNight.value=night;uDusk.value=dusk
   r.setRenderTarget(original);r.autoClear=auto;r.setClearColor(background,alpha);target.dispose()
  }
 })
 for(const [day,night] of values)assert(day>1000&&night>0&&night<day*.66,JSON.stringify(values))
 return values
}
// A green lawn can mask a missing far atlas. Check the pixels contributed
// by the actual crowns and flakes with all other scene settings unchanged.
async function contribution(layer,original){
 const show=visible=>p.evaluate(([layer,visible])=>{
  const {trees3d,weather}=window.bk
  const mesh=layer==='flakes'?weather.group:trees3d.far[0]
  mesh.visible=visible
 },[layer,visible])
 await show(false)
 try{
  await settle()
  const background=await sharp(await capture()).removeAlpha().raw().toBuffer()
  let count=0
  for(let i=0;i<original.length;i+=3){
   const g=original[i+1],change=g-background[i+1]
   if(layer==='flakes'?change>24:Math.abs(change)>14&&g>original[i]+12&&g>original[i+2]+12)count++
  }
  return count
 }finally{await show(true)}
}
// Compare the actual WebGL image, including the ground, against the same
// camera in winter. Exclude the controls, which also change colour on tap.
async function image(label){
 const pixels=await capture()
 const {data,info}=await sharp(pixels).removeAlpha().raw().toBuffer({resolveWithObject:true})
 await sharp(pixels).jpeg({quality:94}).toFile('evidence/'+name+'-'+label+'.jpg')
 const n=info.width*info.height
 let green=0,grass=0,ground=0,mean=0,sq=0
 for(let j=0;j<n;j++){
  const r=data[j*3],g=data[j*3+1],b=data[j*3+2]
  const leaf=g>r+12&&g>b+12
  if(j<n*.55&&leaf)green++
  // At this park viewpoint, portrait shows paving beneath the lawn.
  if(j>=n*.56&&j<n*.78&&leaf)grass++
  if(j>=n*.7)ground+=g
  mean+=g;sq+=g*g
 }
 const result={green:green/n,grass:grass/n,ground:ground/(.3*n),contrast:Math.sqrt(sq/n-(mean/n)**2)}
 if(label==='snow'){
  // A vertical skirt touches the plaza at z=128. A dark bare stripe here
  // means the tile's side normals leaked into the snow coverage.
  let darkest=255
  for(let y=Math.floor(info.height*.59);y<info.height*.89;y++){
   let row=0,total=0
   for(let x=Math.floor(info.width*.2);x<info.width*.34;x++){row+=data[(y*info.width+x)*3+1];total++}
   darkest=Math.min(darkest,row/total)
  }
  result.darkest=darkest
  result.flakePixels=await contribution('flakes',data)
 }
 if(label==='overhead')result.leafPixels=await contribution('crowns',data)
 log.images[label]=result
 return result
}
const flakeTime=()=>p.evaluate(()=>window.bk.weather.group.children[0].material.uniforms.elapsed.value)
const canopy=()=>p.evaluate(()=>{
 const c=window.bk.trees3d
 const near=c.near.slice(0,5)
 const count=ms=>ms.reduce((n,m)=>n+m.count,0)
 return {
  wood:near.map(m=>m.geometry.uuid),tips:c.tips.map(m=>m.geometry.uuid),
  leaves:c.far[0].material.uniforms.leaves.value?.uuid??null,
  close:count(near),distant:count(c.far),
  shade:count(c.group.children.filter(m=>m.name==='June leaf shadows'&&m.visible)),
  aligned:near.every((m,i)=>m.count===c.tips[i].count&&m.instanceMatrix===c.tips[i].instanceMatrix)
 }
})
try{
 await t.go();await settle();await id('daylight','.tools ')
 await controls();await check('winter')
 assert.equal(await p.evaluate(()=>window.bk.weather.group.children.length),0)
 assert.equal((await canopy()).leaves,null)
 await t.shot(name+'-controls')
 await pose(-8,131,1.72,27.7,-9)
 const dry=await image('winter')
 await choose('snow')
 const snow=await image('snow')
 assert(snow.ground>dry.ground+18&&snow.darkest>snow.ground*.68,JSON.stringify({dry,snow}))
 assert(snow.flakePixels>12,JSON.stringify(snow))
 log.flakes=await p.evaluate(()=>{
  const {weather,cam}=window.bk,flakes=weather.group.children[0]
  return {count:flakes.geometry.attributes.position.count,draws:weather.group.children.length,
   depth:flakes.material.depthTest&&!flakes.material.depthWrite,still:!weather.update(cam,.1,false)}
 })
 assert(log.flakes.count>0&&log.flakes.count<=8000&&log.flakes.draws===1&&log.flakes.depth&&log.flakes.still)
 const frozen=await flakeTime();await tick(180);assert.equal(await flakeTime(),frozen)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.waitForFunction(v=>window.bk.weather.group.children[0].material.uniforms.elapsed.value>v,frozen,{timeout:5000})
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForFunction(()=>window.bk.nav.reduced)
 const stopped=await flakeTime();await tick(180);assert.equal(await flakeTime(),stopped)
 await click('[data-time="1020"]');await settle();await check('snow')
 await image('blue-hour')
 await click('[data-time="790"]')
 await choose('winter')
 await pose(-693,-1719,57,125,-6)
 const clear=await image('bridge')
 await choose('fog')
 const fog=await image('fog')
 assert(fog.contrast<clear.contrast*.92,JSON.stringify({clear,fog}))
 await pose(-1350,-1580,195,89,-16);await image('river')
 await choose('winter')
 await pose(640,-57,1.72,127,9)
 const bare=await canopy(),park=await image('park')
 log.branchBrightness=await branchBrightness()
 await choose('june')
 const june=await canopy(),green=await image('june')
 assert(june.aligned&&june.close>0&&june.close===june.shade&&june.leaves)
 assert.deepEqual(june.wood,bare.wood)
 assert.deepEqual(june.tips.slice(5),bare.tips.slice(5),'evergreens unchanged')
 assert(green.green>park.green+.06&&green.grass>park.grass+.03,JSON.stringify({green,park}))
 await pose(610,-68,133,22,-86)
 const far=await canopy()
 assert(far.close===0&&far.shade===0&&far.distant>0)
 const overhead=await image('overhead')
 await choose('winter')
 const dormant=await image('dormant')
 assert(overhead.leafPixels>1000&&overhead.green>dormant.green+.08,JSON.stringify({overhead,dormant}))
 if(phone){
  await p.setViewportSize({width:844,height:390});await tick(240);await controls()
  await t.shot(name+'-landscape')
 }
 await pose(640,-57,1.72,127,9)
 await choose('june')
 assert.deepEqual(await canopy(),june,'repeat visits reuse the same geometry and textures')
 if(phone)await image('june-landscape')
 await choose('snow')
 if(phone)await image('snow-landscape')
 await choose('fog')
 await choose('winter')
 const reset=await canopy()
 assert.deepEqual(reset.tips,bare.tips)
 assert.equal(reset.shade,0)
 assert.equal(await p.evaluate(()=>window.bk.weather.group.children.length),1)
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
 log.ok=true;console.log(name,log.flakes,log.images)
}catch(e){log.problem=String(e);await t.shot(name+'-failure');throw e}
finally{report(name,log);await t.end()}
