/** Integrated street-level graphics, search and controls. Pass wk to test
 * portrait and landscape in touch WebKit. CAPTURE=1 writes local references. */
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'
const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,scale:wk?2:1,baseUrl:process.env.APP||'http://127.0.0.1:5178/'})
const {p,tick,id,go,view}=t
async function select(query,name){
 await id('places','.location')
 await p.locator('#query').fill(query)
 const choice=p.locator('#results button[aria-label="'+name+'"]').first()
 if(wk)await choice.tap({timeout:4200})
 else await choice.click({timeout:4200})
 await p.waitForFunction(()=>!window.bk.nav.tween)
}
async function shot(width,name){
 await tick(520)
 const frame=await p.evaluate(()=>{
  const {nav,scene}=window.bk
  const group=scene.getObjectByName('Williamsburg · Bedford Avenue')
  let calls=0,triangles=0
  group.traverseVisible(obj=>{
   if(!obj.geometry)return
   const g=obj.geometry
   for(const a of Object.values(g.attributes))if(!a.array.every(Number.isFinite))throw Error(obj.name)
   if(obj.instanceMatrix&&!obj.instanceMatrix.array.every(Number.isFinite))throw Error(obj.name)
   calls++
   triangles+=(g.index?.count??g.attributes.position.count)/3*(obj.count??1)
  })
  const {x,y,z}=nav.pos
  return {fits:nav.fits(x,z,y,true)&&nav.coverage.inside(x,z),calls,triangles,
   overflow:document.documentElement.scrollWidth>innerWidth,x,z}
 })
 assert(frame.fits&&!frame.overflow,JSON.stringify(frame))
 assert(frame.calls>6&&frame.calls<50&&frame.triangles>10000&&frame.triangles<80000,JSON.stringify(frame))
 if(process.env.CAPTURE)await p.screenshot({path:'tmp/bedford/'+width+'-'+name+'.jpg',quality:93})
 console.log(width,name,+frame.x.toFixed(2),+frame.z.toFixed(2),frame.calls,frame.triangles)
 return frame
}
async function walkAndTurn(){
 const before=await view()
 if(wk){
  await p.evaluate(()=>{
   const c=document.querySelector('#world')
   const stick=document.querySelector('#stick')
   const r=stick.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
   const send=(node,type,id,x,y)=>node.dispatchEvent(new PointerEvent('pointer'+type,{
    bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',isPrimary:id===1,
    button:type==='down'?0:-1,buttons:type==='up'?0:1,clientX:x,clientY:y}))
   const u=innerWidth*.64,v=innerHeight*.48
   send(c,'down',1,u,v)
   for(let i=1;i<7;i++)send(c,'move',1,u+i*11,v+1)
   send(c,'up',1,u+66,v+1)
   send(stick,'down',2,x,y)
   send(stick,'move',2,x,y+32)
   window.releaseStick=()=>send(stick,'up',2,x,y+32)
  })
 }else{
  await p.keyboard.down('s')
  await p.keyboard.down('ArrowRight')
 }
 await tick(440)
 if(wk)await p.evaluate(()=>window.releaseStick())
 else{await p.keyboard.up('s');await p.keyboard.up('ArrowRight')}
 const after=await view()
 assert(Math.hypot(after[0]-before[0],after[2]-before[2])>.12&&Math.abs(before[3]-after[3])>3,JSON.stringify({before,after}))
}
try{
 // Optional isolation from concurrent Vite hot reloads in a shared checkout.
 if(process.env.NO_HMR)await p.routeWebSocket("**/*",()=>{})
 await go()
 for(const [width,height] of wk?[[390,844],[844,390]]:[[1360,840]]){
  await p.setViewportSize({width,height})
  await p.waitForFunction(()=>Math.abs(window.bk.cam.aspect-innerWidth/innerHeight)<.0001)
  await p.evaluate(()=>{window.bk.weather.set('winter');window.bk.light.setMinute(790)})
  await select('Williamsburg','Williamsburg')
  const stop=await shot(width,'Williamsburg')
  assert(Math.hypot(stop.x-2146.2,stop.z+2961.88)<15)
  await walkAndTurn()
  await select('Bedford Av Station','Bedford Av Station')
  const stair=await shot(width,'L08')
  assert(Math.hypot(stair.x-2146.2,stair.z+2961.88)<45)
  const crossed=await p.evaluate(()=>{
   const {nav}=window.bk
   // Reproduce approaching the landing at eye level. The entry is scenery.
   const [x,z]=[nav.pos.x,nav.pos.z]
   nav.clear();nav.speed=1;nav.keys.add('KeyW')
   for(let i=0;i<160;i++)nav.movement(1/60)
   nav.clear()
   return Math.hypot(nav.pos.x-x,nav.pos.z-z)
  })
  assert(crossed>.6&&crossed<3.3,'station collision after '+crossed)
  await p.evaluate(()=>window.bk.place(2143.6,-2981.2,1.72,30,5))
  await shot(width,'lift')
  await p.evaluate(()=>{window.bk.weather.set('snow');window.bk.light.setMinute(1100)})
  await select('Williamsburg','Williamsburg')
  await shot(width,'snow')
  await p.evaluate(()=>{window.bk.light.setMinute(790);window.bk.weather.set('winter')})
  await select('175 Broadway','175 Broadway')
  const bank=await shot(width,'bank')
  assert(Math.hypot(bank.x-1735.57,bank.z+2125.35)<38)
  await p.evaluate(()=>{window.bk.weather.set('fog');window.bk.light.setMinute(1030)})
  await shot(width,'twilight')
  await p.evaluate(()=>{window.bk.weather.set('june');window.bk.light.setMinute(790);window.bk.place(1935,-2748,1.72,130,13)})
  await shot(width,'arches')
 }
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
}finally{await t.end()}
