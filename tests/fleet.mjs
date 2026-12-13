// Keep the 7 DeKalb address and revolving door visible and preserve a clear
// exterior route beneath the glazed canopy, across desktop and phone layouts.
import {setup,report} from './browser.mjs'
import assert from 'node:assert/strict'
const wk=process.argv.includes('wk')
const url=new URL(process.env.APP||'http://127.0.0.1:4178/')
url.hash='7-dekalb'
const t=await setup({wk,phone:wk,width:wk?390:1440,height:wk?844:900,scale:wk?2:1,baseUrl:url.href})
const {p,tick,go}=t
const log={framing:[],errors:t.errors,failed:t.failed,warnings:t.warnings}
try{
 await go()
 await p.waitForFunction(()=>!window.bk.life.pending)
 await tick(650)
 const initial=await p.evaluate(()=>window.bk.nav.label)
 assert.equal(initial,'7 DeKalb')
 for(const [w,h] of wk?[[390,844],[844,390],[320,560],[466,678],[678,466],[380,580],[320,812]]:[[1440,900],[1100,720],[990,920],[1010,1010],[768,1024],[1600,745]]){
  await p.setViewportSize({width:w,height:h})
  await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&Math.abs(window.bk.cam.aspect-w/h)<1e-4,[w,h])
  const frame=await p.evaluate(()=>{
   const {nav:n,hud,cam,scene}=window.bk
   const dest=hud.places.find(v=>v.title==='7 DeKalb')
   const expected=dest.point
   if(n.pos.x!==expected.x||n.pos.z!==expected.z||n.yaw!==expected.yaw||n.pitch!==expected.pitch)throw Error('Stale framing on rotation '+JSON.stringify({w:innerWidth,h:innerHeight,actual:n.view(),expected}))
   if(!scene.getObjectByName('Fleet Street etched glass'))throw Error('Missing glass')
   cam.updateMatrixWorld()
   const project=(u,d,alt)=>{
    const x=4.48+u*.528352+d*.849025,z=69.12-u*.849025+d*.528352
    const v=cam.position.clone().set(x,n.floor(x,z)+alt,z).project(cam)
    return {x:+((1+v.x)*.5).toFixed(4),y:+((1-v.y)*.5).toFixed(4),front:v.z>0&&v.z<1}
   }
   const samples=[project(14.13,.403,2.087),project(15.55,.403,2.087),project(15,.403,2.49)]
   for(let i=0;i<25;i++){
    const a=i*Math.PI/24
    for(const h of [.16,2.624])samples.push(project(19.78+Math.cos(a)*1.16,.555+Math.sin(a)*1.16,h))
   }
   return {w:innerWidth,h:innerHeight,origin:[n.pos.x,n.pos.z],front:samples.every(v=>v.front),left:Math.min(...samples.map(p=>p.x)),right:Math.max(...samples.map(p=>p.x)),top:Math.min(...samples.map(p=>p.y)),bottom:Math.max(...samples.map(p=>p.y))}
  })
  log.framing.push(frame)
  console.log(frame.w,frame.h,frame.left,frame.right,frame.top,frame.bottom)
 }
 // An independent turn must survive changing to the opposite orientation.
 await p.evaluate(()=>window.bk.nav.turn(24,-6))
 const free=await t.view()
 const size=p.viewportSize()
 await p.setViewportSize({width:size.height,height:size.width})
 await p.waitForFunction(()=>Math.abs(window.bk.cam.aspect-innerWidth/innerHeight)<1e-4)
 await tick(95)
 log.turned=await t.view()
 assert.deepEqual(log.turned,free)
 log.walk=await p.evaluate(()=>{
  const {nav:n,streets}=window.bk
  const dx=.5283520136,dz=-.8490254117
  const pt=(u,d)=>[4.48+dx*u-dz*d,69.12+dz*u+dx*d]
  const ud=(x,z)=>[dx*(x-4.48)+dz*(z-69.12),-dz*(x-4.48)+dx*(z-69.12)]
  const solid=(u,d,h=1.72)=>{
   const [x,z]=pt(u,d)
   return streets.solid(x,z,n.floor(x,z)+h,.32)
  }
  const mustBlock=[[14.1,.838],[19.78,1.3],[24.69,.975],[19.63,2.63,4.54],[21.86,4.31],[26.21,4.26]]
  const mustClear=[[14.1,1.56],[19.78,2.32],[24.69,1.54],[19.63,2.63,3.7],[19.63,2.63,5.64]]
  let blocked=0,count=0
  for(let i=0;i<=400;i++){
   for(const d of [2.25,2.65,3.05]){
    count++
    if(solid(9+i*.05,d))blocked++
   }
  }
  // Drive the walk controller across the full frontage from both sides.
  const walk=(a,b,d)=>{
   const [x,z]=pt(a,d)
   const yaw=Math.atan2(dx,-dz)*180/Math.PI+(b>a?0:180)
   n.jump({x,z,h:1.72,yaw,mode:'walk',pitch:0},'',true)
   n.speed=1;n.keys.add('KeyW')
   const steps=Math.ceil(Math.abs(a-b)/3.33*90)
   let maxError=0
   for(let i=0;i<steps;i++){
    n.movement(1/90)
    const [u,v]=ud(n.pos.x,n.pos.z)
    maxError=Math.max(maxError,Math.abs(v-d),Math.abs(u-(a+Math.sign(b-a)*(i+1)*3.33/90)))
   }
   n.clear()
   return {steps,maxError}
  }
  const traversals=[walk(9.3,28.7,2.65),walk(28.7,9.3,2.65)]
  const vertical=(d,up,speed,dt,shift=false)=>{
   const [x,z]=pt(20,d)
   const h0=up?1.72:7
   n.jump({x,z,h:h0,yaw:0,mode:'fly',pitch:0},'',true)
   n.speed=speed
   n.keys.add(up?'KeyE':'KeyQ')
   if(shift)n.keys.add('ShiftLeft')
   const steps=[]
   for(let i=0;i<8;i++){
    n.step(dt)
    steps.push(+n.h.toFixed(3))
   }
   n.clear()
   return {d,up,speed,dt,shift,steps}
  }
  const flights=[]
  for(const up of [true,false]){
   for(const d of [2.5,3.91]){
    flights.push(vertical(d,up,4,.016),vertical(d,up,1,.064),vertical(d,up,4,.065,true))
   }
  }
  return {flights,blocked,count,missed:mustBlock.filter(p=>!solid(...p)),extra:mustClear.filter(p=>solid(...p)),traversals}
 })
 const {flights,...summary}=log.walk
 console.log(summary)
 for(const {d,up,steps} of flights){
  if(d<3.5)assert.ok(up?Math.max(...steps)<4.47:Math.min(...steps)>4.83,JSON.stringify({d,up,steps}))
  else assert.ok(up?steps.at(-1)>6:steps.at(-1)<1.74,JSON.stringify({d,up,steps}))
 }
 for(const s of log.framing)assert.ok(s.front&&s.left>.01&&s.right<.99&&s.top>.04&&s.bottom<.96,JSON.stringify(s))
 assert.equal(log.walk.blocked,0)
 assert.deepEqual(log.walk.missed,[])
 assert.deepEqual(log.walk.extra,[])
 for(const s of log.walk.traversals)assert.ok(s.maxError<.01)
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
 assert.deepEqual(t.warnings,[])
 log.ok=true
}finally{
 report('fleet-'+(wk?'webkit-touch':'chrome'),log)
 await t.end()
}
