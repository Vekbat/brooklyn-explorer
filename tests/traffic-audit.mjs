// Run with the integrated app on 5178, or set APP to the production preview URL.
import {setup} from './browser.mjs'
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'

const baseUrl=process.env.APP||'http://127.0.0.1:5178'
const data=JSON.parse(readFileSync('data/traffic.json'))
const lengths=data.routes.map(({path})=>{
 let s=0
 for(let i=2;i<path.length;i+=2)s+=Math.hypot(path[i]-path[i-2],path[i+1]-path[i-1])
 return +s.toFixed(2)
})
const results={baseUrl,scenarios:[]}
const frames=[
 ['turn',6.5,13,109,2.6,120,-5],
 ['bond',10.5,13,117,1.72,168,-7],
 ['flatbush',14.5,111,105,1.72,121,-7],
 ['junction',25,118,122,61,25,-80]
]

function simulate({bikeConflicts,variable}){
 const {life,streets,traffic}=window.bk
 const fresh=()=>{const t=new traffic.constructor(life,streets);t.enabled=true;return t}
 const tr=fresh(),lanes=tr.lanes
 const perRoute=lanes.map(l=>({name:l.data.name,lengthM:+l.length.toFixed(2),fleet:l.cars.length,passed:0,recycled:0,stopped:0}))
 const last=new Map()
 let gap=Infinity,low=0,high=0,top=0,overlap=0,peak=0,stale=0,badMatrix=0,frame=0
 const start=performance.now()
 while(tr.seconds<(variable?300:1200)){
  const dt=variable?[1/59,1/28,1/20,.067,.019][frame%5]:.05
  tr.update(115,115,24,dt)
  frame++
  if((lanes[1].occupied()||lanes[2].occupied())&&lanes[0].occupied())overlap++
  peak=Math.max(peak,tr.count)
  if(tr.contact.count!==tr.count)stale++
  for(const lane of lanes){
   const out=perRoute[lane.index]
   let ahead=Infinity
   for(const car of lane.cars){
    if(car.s<0)continue
    gap=Math.min(gap,ahead-car.s)
    ahead=car.s
    top=Math.max(top,car.v)
    const previous=last.get(car)
    if(previous&&previous.s<=car.s){
     const accel=(car.v-previous.v)/dt
     low=Math.min(low,accel);high=Math.max(high,accel)
     if(previous.s<=lane.data.gate[0]&&car.s>lane.data.gate[0])out.passed++
     if(previous.v>0&&car.v===0)out.stopped++
    }else if(previous)out.recycled++
    last.set(car,{s:car.s,v:car.v})
   }
  }
  if(frame%17===0)for(const m of tr.meshes){
   if(!m)continue
   const array=m.instanceMatrix.array
   if(m.count>m.instanceMatrix.count)badMatrix++
   for(let k=0;k<m.count;k++){
    const i=k*16
    const px=array[i+12],pz=array[i+14],py=array[i+13],facing=Math.atan2(array[i+8],array[i+10])
    if(!Number.isFinite(px+pz+py+facing)||Math.abs(py-streets.heights.at(px,pz)-.025)>.001)badMatrix++
    let found=false
    for(const lane of lanes)for(const car of lane.cars){
     if(found||car.s<0||tr.meshes[car.kind]!==m)continue
     const pt={},a={},b={}
     lane.point(car.s,pt)
     if(Math.hypot(px-pt.x,pz-pt.z)>.001)continue
     lane.point(car.s-1.15,a);lane.point(car.s+1.15,b)
     if(Math.cos(facing-Math.atan2(b.x-a.x,b.z-a.z))>.999)found=true
    }
    if(!found)badMatrix++
   }
  }
 }
 const runtimeMs=+(performance.now()-start).toFixed(1)
 const shared=tr.meshes.filter(Boolean).every((m)=>life.meshes.some(s=>s&&m.geometry===s.geometry&&m.material===s.material))
 const layer=tr.group.children.every(m=>m.layers.mask===1)
 const removed=bikeConflicts.every(([x,z])=>!life.all.some(a=>a.kind>=10&&a.x===x&&a.z===z))
 const staticMatches=tr.contact.geometry===life.contact.geometry&&tr.contact.material===life.contact.material
 const observer=fresh(),lane=observer.lanes[0],p={}
 lane.point(786,p)
 const car=lane.cars.find(c=>Math.abs(c.s-762)<.1)
 for(let i=0;i<600;i++)observer.update(p.x,p.z,streets.heights.at(p.x,p.z)+1.72,.05)
 const held=lane.closest-car.s
 for(let i=0;i<120;i++)observer.update(p.x,p.z-7,streets.heights.at(p.x,p.z-7)+1.72,.05)
 const resumed=car.s>786
 const endCase=fresh(),endLane=endCase.lanes[0],first=endLane.cars[0]
 endLane.point(endLane.length,p)
 for(let i=0;i<1200;i++)endCase.update(p.x,p.z,streets.heights.at(p.x,p.z)+15,.05)
 const heldExit=endLane.cars[0]===first&&Math.abs(first.s-endLane.length)<.1&&first.v===0
 const startCase=fresh(),startLane=startCase.lanes[0]
 startLane.point(0,p)
 for(let i=0;i<1200;i++)startCase.update(p.x,p.z,streets.heights.at(p.x,p.z)+15,.05)
 const heldEntry=startLane.cars.some(c=>c.s<0)
 const now=tr.seconds
 tr.enabled=false
 const off=!tr.update(115,115,24,.05)&&!tr.group.visible&&tr.seconds===now
 tr.enabled=true
 const highCull=!tr.update(115,115,380,.05)&&!tr.group.visible&&tr.seconds===now
 const farCull=!tr.update(-1200,-980,30,.05)&&!tr.group.visible&&tr.seconds===now
 return {step:variable?'variable':'50 ms',simulatedSeconds:Math.round(now),frame,runtimeMs,perRoute,
  minGapM:+gap.toFixed(3),minAccel:+low.toFixed(3),maxAccel:+high.toFixed(3),peakMps:+top.toFixed(3),
  conflictFrames:overlap,peakUnculled:peak,badMatrix,stale,shared,staticMatches,layer,removed,
  observedGapM:+held.toFixed(3),resumed,heldExit,heldEntry,off,highCull,farCull}
}

async function still(t,frame){
 const [name,seconds,...pose]=frame
 await t.p.evaluate(({seconds,pose})=>{
  const k=window.bk,tr=k.traffic
  k.place(...pose);k.nav.paused=true
  tr.seconds=0
  tr.lanes=new tr.constructor(k.life,k.streets).lanes
  for(let i=0;i<Math.round(seconds*30);i++)tr.update(k.cam.position.x,k.cam.position.z,k.cam.position.y,1/30)
 },{seconds,pose})
 await t.tick(900)
 const metrics=await t.p.evaluate(()=>{
  const {traffic,nav}=window.bk
  const batches=traffic.group.children.filter(m=>m.visible)
  return {time:+traffic.seconds.toFixed(2),cars:traffic.count,draws:batches.length,
   triangles:batches.reduce((v,m)=>v+m.count*(m.geometry.index.count/3),0),pose:[nav.pos.x,nav.pos.z,nav.h,nav.yaw,nav.pitch]}
 })
 assert.equal(metrics.time,seconds)
 assert.ok(metrics.cars>0&&metrics.draws<=9)
 await t.shot('traffic-'+name)
 return {name,...metrics}
}

for(const phone of [false,true]){
 const t=await setup({baseUrl,phone,wk:phone,width:phone?390:1360,height:phone?844:820,scale:phone?2:1,reduce:phone})
 const {p,id,tick}=t
 try{
  await t.go()
  await p.waitForFunction(()=>window.bk.traffic&&window.bk.life.generation>0)
  const scenario={browser:phone?'simulated touch WebKit':'desktop Chrome',frames:[]}
  const enabled=()=>p.evaluate(()=>window.bk.traffic.enabled)
  const elapsed=()=>p.evaluate(()=>window.bk.traffic.seconds)
  assert.equal(await enabled(),!phone)
  await id('help')
  const switchState=()=>p.locator('button[data-action=traffic]').getAttribute('aria-checked')
  assert.equal(await switchState(),String(!phone))
  const before=await elapsed()
  await id('traffic')
  assert.equal(await enabled(),phone)
  assert.equal(await switchState(),String(phone))
  await tick(240)
  assert.equal(await elapsed(),before)
  if(!phone){
   await id('close');await tick(180)
   assert.equal(await elapsed(),before)
   assert.equal(await p.evaluate(()=>window.bk.traffic.group.visible),false)
   await id('help');await id('traffic')
  }
  await id('close')
  await tick(340)
  assert.ok(await elapsed()>before)
  scenario.toggle='passed'
  if(!phone){
   results.simulations=[]
   for(const variable of [false,true]){
    const metrics=await p.evaluate(simulate,{bikeConflicts:data.bikeConflicts,variable})
    console.log(metrics)
    assert.deepEqual(metrics.perRoute.map(r=>r.lengthM),lengths,'served path geometry differs from data/traffic.json')
    assert.equal(metrics.conflictFrames+metrics.stale+metrics.badMatrix,0)
    assert.ok(metrics.minGapM>=7.39&&metrics.maxAccel<=1.64&&metrics.minAccel>=-2.86)
    assert.ok(metrics.observedGapM>=5&&metrics.observedGapM<5.1)
    assert.ok(metrics.perRoute.every(r=>r.passed>0&&r.stopped>0&&r.recycled>0))
    for(const k of ['shared','staticMatches','layer','removed','resumed','heldExit','heldEntry','off','highCull','farCull'])assert.equal(metrics[k],true,k)
    results.simulations.push(metrics)
   }
   await p.addStyleTag({content:'#ui{display:none!important}'})
   for(const frame of frames)scenario.frames.push(await still(t,frame))
   await p.emulateMedia({reducedMotion:'reduce'})
   await tick(270)
   assert.equal(await enabled(),false)
   scenario.reducedMotion='switched off on preference change'
  }else{
   scenario.reducedMotion='off by default, explicit opt-in checked'
   scenario.frames.push(await still(t,['portrait',8.8,15,113,1.72,147,-5]))
   await p.setViewportSize({width:844,height:390});await tick(300)
   await p.evaluate(()=>window.bk.nav.paused=false)
   await id('help');await id('traffic')
   assert.equal(await enabled(),false)
   await id('traffic');await id('close')
   assert.equal(await enabled(),true)
   scenario.frames.push(await still(t,['landscape',14.5,111,105,1.72,121,-7]))
  }
  scenario.errors=t.errors;scenario.warnings=t.warnings;scenario.failed=t.failed
  assert.deepEqual([...t.errors,...t.failed],[])
  console.log(scenario)
  results.scenarios.push(scenario)
 }finally{await t.end()}
}
writeFileSync('evidence/traffic-qa.json',JSON.stringify(results,null,2)+'\n')
