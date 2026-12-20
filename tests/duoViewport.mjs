// APP=http://127.0.0.1:4178 node tests/duoViewport.mjs
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'

// Playwright WebKit lacks Safari's side rail. Supply the screen and unobscured
// viewport readings separately. Leave CSS layout, viewport meta, canvas, camera
// and WebGL resolution entirely under the control of WebKit and the game.
const portrait={screen:[466,678],outer:[466,678],visible:[382,580],angle:0}
const landscape={screen:[466,678],outer:[678,466],visible:[594,368],angle:270}
const leftRail={...landscape,angle:90}
const unfolded={screen:[820,914],outer:[820,914],visible:[820,816],angle:0}
const phone={screen:[390,844],outer:[390,844],visible:[390,746],angle:0}
function simulateSafari(initial){
 Object.defineProperties(navigator,{
  userAgent:{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1'},
  platform:{value:'iPhone'},maxTouchPoints:{value:5}
 })
 let state=initial
 const pair=(target,x,y,key)=>Object.defineProperties(target,{
  [x]:{get:()=>state[key][0]},[y]:{get:()=>state[key][1]}
 })
 pair(screen,'width','height','screen')
 pair(window,'outerWidth','outerHeight','outer')
 pair(window,'innerWidth','innerHeight','visible')
 pair(visualViewport,'width','height','visible')
 Object.defineProperty(visualViewport,'scale',{value:1})
 Object.defineProperty(window,'orientation',{get:()=>state.angle===270?-90:state.angle})
 Object.defineProperties(screen.orientation,{
  angle:{get:()=>state.angle},
  type:{get:()=>state.angle===90?'landscape-primary':state.angle===270?'landscape-secondary':'portrait-primary'}
 })
 window.setDisplay=next=>{
  state=next
  screen.orientation.dispatchEvent(new Event('change'))
  dispatchEvent(new Event('orientationchange'))
  dispatchEvent(new Event('resize'))
 }
}
async function check(t,name,{visible,outer,angle},edge){
 const {p}=t
 const [w,h]=edge?outer:visible
 const x0=angle===90?outer[0]-visible[0]:0
 await p.waitForFunction(([w,h,x0])=>{
  const rect=document.querySelector('#world').getBoundingClientRect()
  const ui=document.querySelector('#ui').getBoundingClientRect()
  return rect.width===w&&rect.height===h&&Math.abs(window.bk.cam.aspect-w/h)<.001&&
   ui.left-rect.left===x0&&ui.width===innerWidth&&ui.height===innerHeight
 },[w,h,x0],{timeout:8000}).catch(async error=>{
  if(error.name!=='TimeoutError')throw error
  assert.fail(name+' expected '+w+'×'+h+', got '+await p.evaluate(()=>{
   const r=document.querySelector('#world').getBoundingClientRect()
   return JSON.stringify({width:r.width,height:r.height,aspect:window.bk.cam.aspect,
    toolsRight:document.querySelector('.tools').getBoundingClientRect().right})
  }))
 })
 const result=await p.evaluate(touch=>{
  const rect=selector=>{
   const {left,top,width,height}=document.querySelector(selector).getBoundingClientRect()
   return [left,top,width,height]
  }
  const controls=['.location','.tools','.north','#movement']
  if(touch)controls.push('.mapIcon','#stick')
  const gl=window.bk.renderer.getContext()
  return {canvas:rect('#world'),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
   controls:Object.fromEntries(controls.map(key=>[key,rect(key)])),
   meta:document.querySelector('meta[name=viewport]').content}
 },t.phone)
 const [left,top,width,height]=result.canvas
 assert.deepEqual([top,width,height],[0,w,h],name)
 assert(left===0||left===-x0,name+' canvas left '+left)
 const [bw,bh]=result.buffer
 assert(bw>0&&bh>0&&Math.abs(bw*h-bh*w)<w+h,name+' drawing buffer '+result.buffer)
 if(edge){
  const options=result.meta.split(',').map(x=>x.trim())
  for(const value of ['width=678','height=678','initial-scale=1','minimum-scale=1','viewport-fit=cover'])
   assert(options.includes(value),name+' missing '+value)
 }else assert.match(result.meta,/width=device-width/,name)
 for(const [key,[x,y,width,height]] of Object.entries(result.controls)){
  assert(width>0&&height>0&&x-left>=x0&&y>=0&&x-left+width<=x0+visible[0]&&y+height<=visible[1],
   name+' '+key+' outside playable viewport '+[x,y,width,height])
 }
 if(edge){
  await t.id('map','.mapIcon')
  const panel=await p.locator('#panel').boundingBox()
  assert(panel&&panel.x-left>=x0&&panel.y>=0&&panel.x-left+panel.width<=x0+visible[0]&&
   panel.y+panel.height<=visible[1],name+' map outside playable viewport '+JSON.stringify(panel))
  await t.id('close','#panel ')
  await p.locator('#panel').waitFor({state:'hidden'})
  await t.id('places','.location')
  await t.id('discover','#panel ')
  await t.id('enter-dime','#panel ')
  const room=p.locator('dialog.interior[open]')
  await room.waitFor()
  for(const selector of ['.interior-exit','.interior-stick']){
   const box=await room.locator(selector).boundingBox()
   assert(box&&box.x-left>=x0&&box.y>=0&&box.x-left+box.width<=x0+visible[0]&&box.y+box.height<=visible[1],
    name+' '+selector+' unreachable '+JSON.stringify(box))
  }
  await room.locator('.interior-exit').tap()
  await room.waitFor({state:'hidden'})
  await t.id('places','.location')
  await t.id('discover','#panel ')
  await t.id('photos','#panel ')
  await p.locator('[data-photo=free]').tap()
  const frame=await p.locator('.cameraFrame').boundingBox()
  assert.deepEqual(frame,{x:left,y:top,width,height},name+' camera overlay')
  await p.locator('[data-photo=exit]').tap({timeout:4000})
 }
 console.log('PASS',name,result.canvas,'buffer',result.buffer)
}
// Use the complete, stable layout square for the WebKit surface. A smaller physical
// surface would auto-scale the page and shift Playwright's tap coordinates.
const mobile=await setup({wk:true,phone:true,width:678,height:678,scale:3})
try{
 const {p}=mobile
 await p.addInitScript(simulateSafari,portrait)
 await mobile.go()
 await check(mobile,'Duo portrait',portrait,true)
 for(const [name,state,edge] of [
  ['Duo landscape right rail',landscape,true],['Duo landscape left rail',leftRail,true],
  ['Unfolded',unfolded,false],['Regular phone',phone,false]
 ]){
  await p.evaluate(next=>window.setDisplay(next),state)
  const [width,height]=edge?[678,678]:state.visible
  await p.setViewportSize({width,height})
  await check(mobile,name,state,edge)
 }
 assert.deepEqual(mobile.errors,[])
}finally{await mobile.end()}
const desktop=await setup({wk:true,width:1024,height:680})
try{
 await desktop.go()
 await check(desktop,'Desktop',{visible:[1024,680]},false)
 assert.deepEqual(desktop.errors,[])
}finally{await desktop.end()}
