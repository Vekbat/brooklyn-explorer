import {setup,report} from './browser.mjs'
import {pointer} from './pointer.mjs'
import assert from 'node:assert/strict'
const wk=process.argv.includes('wk')
const t=await setup({wk,phone:true,scale:2})
const {p,ctx,id,go,tick,view,shot}=t
const suite='gestures-'+(wk?'webkit':'chrome')
const log={device:wk?'WebKit emulated touch with Playwright taps, browser drag and synthetic multi-pointer sequences':'Chrome emulated touch with CDP touch injection',passes:[],errors:t.errors}
const cdp=wk?null:await ctx.newCDPSession(p)
const box=async sel=>{const b=await p.locator(sel).first().boundingBox();return [b.x+b.width/2,b.y+b.height/2]}
let prior=[]
async function touches(group,cancel=false){
 const next=group.map(([x,y],i)=>({x,y,id:i+1}))
 if(!wk)await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':!next.length?'touchEnd':!prior.length?'touchStart':'touchMove',touchPoints:next})
 else await p.evaluate(({prior,next,cancel})=>{
  const event=(node,action,p)=>node.dispatchEvent(new PointerEvent('pointer'+action,{bubbles:true,cancelable:true,pointerId:p.id,pointerType:'touch',isPrimary:p.id===1,button:action==='down'?0:-1,buttons:action==='up'?0:1,clientX:p.x,clientY:p.y}))
  if(!prior.length){
   window.touchNodes=next.map(p=>document.elementFromPoint(p.x,p.y))
   next.forEach((v,i)=>event(window.touchNodes[i],'down',v))
  }else if(next.length)next.forEach((v,i)=>event(window.touchNodes[i],'move',v))
  else prior.forEach((v,i)=>event(window.touchNodes[i],cancel?'cancel':'up',v))
 },{prior,next,cancel})
 prior=next
}
const state=()=>p.evaluate(()=>{
 const {nav:n,chart:c}=window.bk
 return {mode:n.mode,v:window.bk.view(),h:n.h,zoom:n.zoom,joy:n.joystick,pointers:n.canvasPointers.size,up:n.up,map:c.mapCam.scale,scroll:[scrollX,scrollY],held:document.querySelectorAll('.held').length}
})
const released=async()=>{
 const s=await state()
 assert.equal(s.pointers+Math.abs(s.joy.x)+Math.abs(s.joy.y)+Math.abs(s.up)+s.held,0,JSON.stringify(s))
 assert.deepEqual(s.scroll,[0,0])
}
try{
 await go();await tick(1020)
 for(const [w,h] of [[390,844],[844,390],[380,580],[320,560],[667,320]]){
  const motion={w,h}
  await p.setViewportSize({width:w,height:h})
  await t.home()
  await tick(135)
  const [x,y]=await box('#stick')
  const cx=.56*w,cy=.46*h
  if(wk){
   // A real, captured pointer drag in addition to synthetic multi-pointer input.
   const mouse=await pointer(p,wk)
   const before=await view()
   await p.evaluate(()=>{window.testDrag=[];for(const k of ['pointerdown','pointerup'])addEventListener(k,e=>window.testDrag.push([e.target.id,e.clientX,e.clientY,e.isTrusted]),{capture:true,once:true})})
   await mouse.move(cx,cy);await p.mouse.down()
   await mouse.move(cx-59,cy+16,{steps:6});await p.mouse.up()
   motion.native=await p.evaluate(()=>window.testDrag)
   assert.deepEqual(motion.native.map(v=>[v[0],v[3]]),[['world',true],['world',true]])
   for(const [i,[,dx,dy]] of motion.native.entries())assert.ok(Math.hypot(dx-cx+i*59,dy-cy-i*16)<2.6,JSON.stringify(motion.native))
   motion.mapped=mouse.mapped
   motion.mouseTurn=(await view())[3]-before[3]
   assert.ok(Math.abs(motion.mouseTurn)>5)
   await t.home()
  }
  const first=await view()
  await touches([[x,y],[cx,cy]])
  for(let j=1;j<7;j++)await touches([[x,y-6.2*j],[cx+10.1*j,cy-j*3.9]])
  await tick(380);await touches([])
  const moved=await view()
  motion.walk=+Math.hypot(moved[0]-first[0],moved[2]-first[2]).toFixed(2)
  motion.turn=+(moved[3]-first[3]).toFixed(2)
  assert.ok(motion.walk>.38&&motion.turn>7,JSON.stringify(motion))
  await released()
  await t.home()
  await touches([[cx-26,cy],[cx+26,cy]])
  for(let j=1;j<=6;j++)await touches([[cx-26-j*6,cy],[cx+26+j*6,cy]])
  await touches([])
  motion.pinch=(await state()).zoom;assert.ok(motion.pinch>1.33,JSON.stringify(motion))
  await released()
  await t.home()
  assert.equal(await p.locator('#vertical').isVisible(),false)
  await id('fly')
  assert.ok(Math.abs((await state()).h-25)<.01)
  const up=await box('[data-action=up]')
  await touches([up]);await tick(270);await touches([],true)
  motion.rise=(await state()).h;assert.ok(motion.rise>25)
  await released()
  const down=await box('[data-action=down]')
  await touches([down]);await tick(132);await touches([])
  assert.ok((await state()).h<motion.rise)
  await t.home()
  await touches([[x,y],[cx,cy]])
  await touches([[x,y-28],[cx-59,cy]])
  await touches([],true)
  await released()
  const stopped=await view();await tick(140);assert.deepEqual(await view(),stopped)
  await id('map','.mapIcon')
  const mid=await box('#bigMap'),m0=(await state()).map
  await touches([[mid[0]-25,mid[1]],[mid[0]+25,mid[1]]])
  for(let j=1;j<=6;j++)await touches([[mid[0]-25-j*4,mid[1]],[mid[0]+25+j*4,mid[1]]])
  await touches([])
  motion.mapZoom=(await state()).map/m0
  assert.ok(motion.mapZoom>1.27)
  await id('close')
  await touches([[x,y]]);await touches([[x,y-36]])
  await p.setViewportSize({width:h,height:w});await tick(90);await touches([],true).catch(()=>{prior=[]})
  await released()
  log.passes.push(motion)
  console.log(motion)
 }
 await p.setViewportSize({width:390,height:844})
 await tick(185);await t.home();await id('fly')
 const before=await view(),at=await box('.location')
 await touches([at]);await tick(800);await touches([])
 assert.equal(await p.locator('#panel').isVisible(),false)
 assert.equal((await state()).mode,'walk')
 await id('undo')
 assert.deepEqual(await view(),before)
 await released()
 assert.deepEqual(t.errors,[])
 log.ok=true
}catch(e){
 log.failure=String(e);log.state=await state().catch(()=>null)
 await shot(suite+'-failure').catch(()=>{})
 throw e
}finally{report(suite,log);await t.end()}
