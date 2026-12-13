// Direct route, water, camera, UI and motion checks for the integrated build.
// Usage: APP=http://127.0.0.1:5178 node tests/ferry-browser.mjs
import {setup} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const course=JSON.parse(fs.readFileSync('data/ferry.json','utf8'))
const opts=process.argv.slice(2),wk=opts.includes('wk'),wide=opts.includes('wide')
const id=wk?wide?'landscape':'portrait':'chrome'
const root=process.env.APP||'http://127.0.0.1:5178'
const t=await setup({wk,phone:wk,width:wk?wide?844:390:1600,height:wk?wide?390:844:900,scale:wk?2:1,baseUrl:root})
const p=t.p
const snap=()=>p.evaluate(()=>{
 const {nav,ferry:f,cam,traffic}=window.bk
 const n=f.near.geometry.index.count/3,far=f.far.geometry.index.count/3
 const center=f.body.position.clone()
 center.y+=3.38;center.project(cam)
 return {place:nav.label,reduced:nav.reduced,paused:nav.paused,traffic:traffic.enabled,
   distance:f.distance,clock:f.clock,boat:f.body.position.toArray(),attitude:f.body.quaternion.toArray(),
   visible:f.group.visible,lod:f.near.visible?'near':'far',nearTriangles:n,farTriangles:far,
   wakeTriangles:f.wake.mesh.geometry.index.count/3,center:center.toArray(),camera:cam.position.toArray()}
})
async function visit(){
 await t.id('places','.location')
 await p.locator('#query').fill('NYC Ferry')
 assert.equal(await p.locator('#results [data-action=place-0]').count(),1)
 await t.id('place-0')
 await p.waitForFunction(()=>window.bk.nav.label==='NYC Ferry'&&!window.bk.nav.tween)
 await t.tick(830)
}
const results={id,wk,baseUrl:root,viewport:p.viewportSize()}
try{
 console.log(id,'ready',await t.go())
 await visit()
 const reduced=await snap()
 assert(reduced.reduced&&!reduced.traffic&&reduced.visible&&reduced.lod==='near')
 assert.equal(reduced.boat[1],-1.58)
 assert(Math.abs(reduced.center[0])<.075&&Math.abs(reduced.center[1])<.075)
 await t.shot('ferry-'+id)
 await t.tick(390)
 assert.deepEqual(await snap(),reduced)
 results.reduced=reduced
 console.log('reduced OK')
 await t.id('help')
 await t.id('traffic')
 const engaged=await snap()
 assert(engaged.paused&&engaged.traffic)
 await t.tick(320)
 assert.deepEqual(await snap(),engaged)
 await t.id('close')
 await p.waitForFunction(start=>window.bk.ferry.distance>start+2,reduced.distance,{timeout:15000})
 const moving=await snap()
 assert(moving.clock>0&&Math.abs(moving.boat[1]+1.58)<.071)
 results.moving=moving
 await t.id('help')
 const paused=await snap()
 assert(paused.visible&&paused.paused&&paused.clock>=moving.clock)
 await t.tick(612)
 assert.deepEqual(await snap(),paused)
 await t.id('traffic')
 await t.id('close')
 const still=await snap()
 await t.tick(310)
 assert(still.visible&&!still.traffic&&!still.paused&&still.distance===paused.distance)
 assert.deepEqual(await snap(),still)
 results.paused=paused
 results.still=still
 await visit()
 const recalled=await snap()
 assert(recalled.visible&&Math.abs(recalled.center[0])<.075&&Math.abs(recalled.center[1])<.075)
 results.recalled=recalled
 console.log('motion OK')
 // Exercise the actual spline and both camera lead settings at 10 cm
 // intervals. The water polygon alone must contain every point.
 results.corridor=await p.evaluate(length=>{
  const {nav,cam,ferry:f,hud}=window.bk
  const water=new Path2D(),r=nav.coverage.river,ctx=document.createElement('canvas').getContext('2d')
  water.moveTo(r[0],r[1])
  for(let i=2;i<r.length;i+=2)water.lineTo(r[i],r[i+1])
  water.closePath()
  const view=hud.places.find(place=>place.title==='NYC Ferry')
  const start=f.distance,far=cam.clone(),steps=Math.ceil(length*10)
  far.position.y=5000 // Skip the wake while sweeping the route.
  for(const moving of [false,true]){
   f.update(far,0,moving)
   for(let i=0;i<steps;i++){
    f.distance=length*i/steps;f.arrange()
    for(const {x,z} of [f.body.position,f.deckPose().pos,view.point]){
     if(!ctx.isPointInPath(water,x,z))throw Error('Outside river at '+f.distance+' m: '+[x,z,moving])
    }
   }
  }
  f.distance=start;f.arrange();f.update(cam,0,false)
  return {steps,length}
 },course.length)
 const inspection=await p.evaluate(()=>{
  const {ferry:f,nav,cam,hud,streets}=window.bk
  const s=f.distance,t=f.clock
  const ship=()=>hud.places.find(i=>i.title==='NYC Ferry').point
  const test={near:0,far:0,culled:false,sampled:0,steady:true,passages:0,wraps:0,docked:0,departed:false,
    minBase:1000,maxBase:-1000,maxHeave:0,maxPitch:0,maxRoll:0,maxFrameStep:0,
    minCameraDistance:1e6,obstructedCameras:0,badWake:0,maxWakeTerrain:-1000}
  const c=cam.clone()
  const lod=r=>{
   c.position.copy(f.body.position);c.position.y+=r
   f.update(c,0)
   return [f.group.visible,f.near.visible,f.far.visible]
  }
  const close=lod(43),distant=lod(642),outside=lod(3150)
  test.near=close[0]&&close[1]&&!close[2]
  test.far=distant[0]&&!distant[1]&&distant[2]
  test.culled=!outside[0]
  // Advance the actual integrator at ten substeps/s. At each second,
  // re-check the live water surface, pose, chase camera and ribbon.
  c.position.copy(cam.position)
  const held=f.body.position.clone(),atRest=f.body.position.clone()
  let previous=f.distance
  for(let i=0;i<10000;i++){
   c.position.copy(f.body.position);c.position.y+=27
   const running=f.update(c,.1)
   test.maxFrameStep=Math.max(test.maxFrameStep,held.distanceTo(f.body.position))
   held.copy(f.body.position)
   if(i%10===0||!running){
    test.sampled++
    const {x,y,z}=f.body.position
    const base=streets.heights.at(x,z)
    test.minBase=Math.min(test.minBase,base);test.maxBase=Math.max(test.maxBase,base)
    test.maxHeave=Math.max(test.maxHeave,Math.abs(y+1.58))
    test.maxPitch=Math.max(test.maxPitch,Math.abs(f.body.rotation.z))
    test.maxRoll=Math.max(test.maxRoll,Math.abs(f.body.rotation.x))
    const v=ship(),floor=nav.floor(v.x,v.z,v.absolute)
    if(!nav.fits(v.x,v.z,v.absolute)||floor>-.8)test.obstructedCameras++
    test.minCameraDistance=Math.min(test.minCameraDistance,Math.hypot(v.x-x,v.z-z))
    if(f.distance<previous){
     if(previous>4800&&f.distance<10)test.wraps++
     else test.steady=false
    }
    if(f.dwell>0&&f.distance===693&&f.speed===0)test.docked++
    if(test.docked&&f.distance>694)test.departed=true
    if(f.distance!==previous)test.passages++
    previous=f.distance
    for(let j=0;j<f.wake.xyz.count;j++){
     const x=f.wake.xyz.getX(j),y=f.wake.xyz.getY(j),z=f.wake.xyz.getZ(j)
     test.maxWakeTerrain=Math.max(test.maxWakeTerrain,streets.heights.at(x,z))
     if(Math.abs(y+1.544)>.0001||!Number.isFinite(x+z))test.badWake++
    }
   }
   if(!running)break
  }
  atRest.copy(f.body.position)
  const end=f.distance
  for(let i=0;i<20;i++)f.update(c,0)
  test.driftAtRest=atRest.distanceTo(f.body.position);test.end=end;test.endSpeed=f.speed
  f.distance=s;f.clock=t;f.update(cam,0)
  return test
 })
 console.log('audit',inspection)
 results.audit=inspection
 assert(inspection.near&&inspection.far&&inspection.culled)
 assert(inspection.maxHeave<.071&&inspection.maxFrameStep<.9&&inspection.maxBase<-.8&&inspection.steady)
 assert(inspection.obstructedCameras===0&&inspection.badWake===0&&inspection.maxWakeTerrain<-.8&&inspection.endSpeed>0&&inspection.driftAtRest===0)
 assert(inspection.wraps>=1&&inspection.docked>=4&&inspection.departed)
 assert(inspection.passages>980)
 results.errors=t.errors;results.warnings=t.warnings;results.failed=t.failed
 assert.deepEqual(t.errors,[])
 fs.writeFileSync('evidence/ferry-'+id+'.json',JSON.stringify(results,null,2)+'\n')
 console.log(id,'OK')
}finally{await t.end()}
