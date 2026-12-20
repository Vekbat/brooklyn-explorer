// Run against the Vite dev server, e.g. APP=http://127.0.0.1:5178 node tests/interiors.mjs [wk]
// Store the temporary fixture under ignored tmp/ so no test hooks or fixture files are shipped.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,unlinkSync} from 'node:fs'
import {setup} from './browser.mjs'

const wk=process.argv.includes('wk'),prefix=wk?'webkit':'chrome'
const dir='tmp/interior-lab'
mkdirSync(dir,{recursive:true})
const base=new URL(process.env.APP||'http://127.0.0.1:5178/')
const {p,browser,errors,warnings,failed}=await setup({
 wk,phone:wk,width:wk?390:1280,height:wk?844:800,scale:wk?2:1,reduce:true
})
const ids=['dime','vault','bam','hanson','carousel']
const external=[]
p.on('request',req=>{if(new URL(req.url()).origin!==base.origin)external.push(req.url())})
const stage=p.locator('dialog.interior'),canvas=stage.locator('canvas'),exit=stage.getByRole('button')
const pad=stage.locator('.interior-stick')
const view=()=>p.evaluate(()=>{
 const {camera:c,moving,barriers}=window.room,{x,y,z}=c.position
 return {x,y,z,yaw:c.rotation.y,pitch:c.rotation.x,spin:moving.rotation.y,solid:barriers.some(hit=>hit(x,z))}
})
async function size(width,height){
 await p.setViewportSize({width,height})
 await p.waitForFunction(([w,h])=>Math.abs(room.camera.aspect-w/h)<.001,[width,height])
 await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
 const b=await exit.boundingBox(),title=await stage.locator('.interior-name').boundingBox()
 assert.ok(b.height>=44&&b.width>=44&&b.x+b.width<=width&&b.y+b.height<=height)
 assert.ok(title.x+title.width<b.x&&title.y>=0)
 if(wk){
  const j=await pad.boundingBox(),h=await stage.locator('#interior-hint').boundingBox()
  assert.ok(j.width>=80&&j.x+j.width<=h.x&&j.y+j.height<=height)
 }
}
const shot=async name=>p.screenshot({path:dir+'/'+prefix+'-'+name+'.png'})
const pointer=(target,type,id,x,y)=>target.dispatchEvent('pointer'+type,{
 pointerType:'touch',pointerId:id,clientX:x,clientY:y,bubbles:true,button:0,buttons:type==='up'?0:1
})
async function walk(){
 const v=await view()
 if(wk){
  // Emulate two independent fingers in WebKit, then use a native tap for Exit.
  const b=await pad.boundingBox(),x=b.x+b.width/2,y=b.y+12
  await pointer(pad,'down',1,x,y)
  await pointer(canvas,'down',2,205,177)
  await pointer(canvas,'move',2,270,150)
  await p.waitForFunction(z=>Math.abs(room.camera.position.z-z)>.1,v.z)
  await pointer(canvas,'up',2,270,150)
  await pointer(pad,'up',1,x,y)
 }else{
  await p.keyboard.down('w')
  await p.waitForFunction(z=>Math.abs(room.camera.position.z-z)>.1,v.z)
  await p.keyboard.up('w')
  await p.mouse.move(541,426);await p.mouse.down();await p.mouse.move(626,402,{steps:4});await p.mouse.up()
 }
 await p.waitForFunction(yaw=>room.camera.rotation.y<yaw-.1,v.yaw)
 const moved=await view()
 assert.ok(!moved.solid&&moved.pitch>v.pitch&&moved.z<v.z)
}
async function still(){
 await p.waitForTimeout(100)
 const v=await view()
 await p.waitForTimeout(116)
 assert.deepEqual(await view(),v)
}
const fixture=dir+'/fixture-'+process.pid+'.html'
try{
 writeFileSync(fixture,`<!doctype html>
 <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <link rel="icon" href="data:,">
 <button id="enter">Enter</button>
 <script type="module">
 import '/src/style.css?import'
 window.escaped=[];window.exits=0
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>escaped.push(type+e.code))
 document.getElementById('enter').onclick=async()=>{
  const {openInterior}=await import('/src/interiors.ts')
  const {Room}=await import('/src/interiors/room.ts')
  if(!window.instrumented){
   const finish=Room.prototype.finish
   Room.prototype.finish=function(){
    finish.call(this)
    window.room=this
    window.remaining=new Set()
    this.scene.traverse(obj=>{
     if(!obj.isInstancedMesh)return
     for(const resource of [obj,obj.geometry,obj.material,obj.material.map]){
      if(!resource||remaining.has(resource))continue
      remaining.add(resource)
      resource.addEventListener('dispose',()=>remaining.delete(resource))
     }
    })
   }
   window.instrumented=true
  }
  window.closeScene=openInterior(location.hash.slice(1),()=>window.exits++)
 }
 </script>`)
 await p.goto(new URL(fixture,base).href)
 assert.equal(await canvas.count(),0)
 let runs=0
 for(const id of [...ids,'dime']){
  if(wk)await p.setViewportSize({width:390,height:844})
  await p.evaluate(id=>{location.hash=id;escaped.length=0},id)
  if(wk)await p.locator('#enter').tap()
  else await p.locator('#enter').click()
  await canvas.waitFor({timeout:6000})
  assert.equal(await stage.getAttribute('data-interior'),id)
  assert.match(await stage.innerText(),/interpretive reconstruction/i)
  const {width,height}=p.viewportSize()
  await size(width,height)
  assert.equal((await view()).solid,false)
  await shot(id)
  await p.keyboard.press('p');await p.keyboard.press('Home')
  await walk()
  await still()
  if(wk){
   const b=await pad.boundingBox()
   await pointer(pad,'down',4,b.x+15,b.y+40)
   await size(844,390)
   await still()
   await shot(id+'-landscape')
   await walk()
   await size(320,568)
   await still()
  }else{
   const heading=(await view()).yaw
   await p.keyboard.down('ArrowLeft')
   await p.waitForFunction(a=>room.camera.rotation.y>a+.04,heading)
   await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
   await still()
   await p.keyboard.up('ArrowLeft')
  }
  await p.keyboard.down('d')
  await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  await still()
  await p.keyboard.up('d')
  if(id==='bam'){
   // Both flights lead up onto a level landing. The middle aisle must stay level.
   const heights=await p.evaluate(()=>[room.height(0,-4),room.height(-8.5,-4),room.height(8.5,-4),room.height(0,-8)])
   assert.ok(heights[0]===0&&heights[1]>3&&heights[1]===heights[2]&&heights[3]===4.4)
  }
  if(id==='carousel'){
   assert.equal((await view()).spin,0)
   await p.emulateMedia({reducedMotion:'no-preference'})
   await p.waitForFunction(()=>room.moving.rotation.y>.02)
   await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
   })
   await still()
   const paused=await view()
   await p.evaluate(()=>{
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
   })
   await p.waitForFunction(a=>room.moving.rotation.y>a,paused.spin)
   await p.emulateMedia({reducedMotion:'reduce'})
   await still()
  }
  assert.deepEqual(await p.evaluate(()=>escaped),[])
  if(wk&&runs===ids.length)await p.evaluate(()=>closeScene())
  else if(wk)await exit.tap()
  else if(runs===ids.length)await exit.click()
  else await p.keyboard.press('Escape')
  await stage.waitFor({state:'detached'})
  assert.deepEqual(await p.evaluate(()=>{
   closeScene();closeScene()
   return [exits,remaining.size,room.scene.children.length,escaped.includes('keydownEscape')]
  }),[++runs,0,0,false])
  await p.keyboard.press('h')
  assert.ok(await p.evaluate(()=>escaped.includes('keydownKeyH')))
  console.log(prefix,id,'passed')
 }
 assert.deepEqual({errors,failed,external},{errors:[],failed:[],external:[]})
 console.log(prefix,'warnings',warnings)
}finally{await browser.close();unlinkSync(fixture)}
