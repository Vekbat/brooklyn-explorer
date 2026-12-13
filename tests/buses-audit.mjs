// Run from project root with APP pointed at the serving explorer. Add wk for
// simulated touch WebKit in portrait and landscape. No server is launched here.
import {setup} from './browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const path=JSON.parse(readFileSync('data/buses.json','utf8'))
const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,width:wk?390:1360,height:wk?844:840,scale:wk?2:1,reduce:true})
const {p,id,tick,shot}=t
const prefix='buses-'+(wk?'webkit':'chrome')
const log={errors:t.errors,failed:t.failed,warnings:t.warnings,layouts:[]}
try{
 log.ready=await t.go()
 await p.waitForFunction(()=>window.bk.life.generation>0&&!window.bk.land.active)
 assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),false)
 await id('places','.location')
 await p.locator('#query').fill('Fulton Mall buses')
 const chosen=p.locator('#results .place').first()
 assert.equal(await chosen.getAttribute('aria-label'),'Fulton Mall buses')
 if(wk)await chosen.tap();else await chosen.click()
 await p.waitForFunction(()=>window.bk.nav.label==='Fulton Mall buses')
 const [x,,z]=await t.view()
 assert.ok(Math.hypot(x+210.33,z-36.42)<.05)
 log.place=true
 await tick(700)
 assert.equal(await p.evaluate(()=>window.bk.buses.group.visible),false)
 await id('help');await id('traffic')
 assert.equal(await p.locator('[data-action=traffic]').getAttribute('aria-checked'),'true')
 assert.equal(await p.evaluate(()=>window.bk.nav.paused),true)
 await id('close')
 await p.waitForFunction(()=>window.bk.buses.rows[0]?.uniforms.opening.value>.7)
 for(const [width,height] of wk?[[390,844],[844,390]]:[[1360,840]]){
  await p.setViewportSize({width,height});await tick(310)
  await p.waitForFunction(()=>window.bk.buses.group.visible)
  const suffix=width<height?'portrait':'landscape'
  await shot(prefix+'-'+suffix)
  await id('help')
  const pos=()=>p.evaluate(()=>window.bk.buses.rows.map(r=>[r.u,r.speed,r.wait]))
  const a=await pos()
  await tick(270)
  assert.deepEqual(a,await pos())
  await id('traffic')
  assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),false)
  await p.waitForFunction(()=>!window.bk.buses.group.visible)
  await id('traffic')
  assert.equal(await p.evaluate(()=>window.bk.traffic.enabled),true)
  await id('close')
  await tick(275)
  assert.notDeepEqual(a,await pos())
  log.layouts.push({width,height,toggle:true,pause:true,resume:true})
 }
 log.audit=await p.evaluate(path=>{
  const b=window.bk,buses=b.buses
  b.nav.paused=true
  function check(condition,name){if(!condition)throw new Error(name)}
  const [ex,ez]=path.axis
  const look=(u,v,tu,tv,h=1.72)=>{
   const x=path.origin[0]+u*ex-v*ez,z=path.origin[1]+u*ez+v*ex
   b.place(x,z,h,Math.atan2((tu-u)*ex-(tv-v)*ez,(u-tu)*ez+(v-tv)*ex)*180/Math.PI,0)
  }
  function advance(n){
   for(let i=0;i<n;i++)buses.update(true,.05)
  }
  function set(r,u,speed,next){
   Object.assign(r,{u,speed,wait:0,next,entering:false})
  }
  const [east,west]=buses.rows
  look(east.u+12,east.lane+2.6,east.u,east.lane)
  east.wait=6.15
  buses.update(true,0)
  check(east.group.visible&&east.uniforms.opening.value===1,'open doors')
  check(!buses.update(true,.05),'idle frame pacing during dwell')
  east.wait=1.22
  check(buses.update(true,.05),'motion frame pacing while doors close')
  // Both buses travel 422 m, traverse both dwells and reach the end.
  // A stationary camera near each approach watches the terminal invisibility guard.
  const runs=[]
  for(const row of [east,west]){
   const dir=row.dir
   check(row.stops.every((u,i)=>u===path.stops[row.i][i]),'client route controls')
   check(row.lane===path.lanes[row.i]&&row.start===path.range[row.i]&&row.end===path.range[1-row.i],'client lane controls')
   set(row,row.start,5.26,0)
   const waits=[]
   let low=10,high=-10,peak=0,stopped=0,opened=0
   for(let i=0;i<3500;i++){
    const u=row.u,v=row.speed,w=row.wait
    look(row.u+12*dir,row.lane+2.6*dir,row.u,row.lane)
    buses.update(true,.05)
    const [from,to,shift]=path.westward
    const q=Math.max(0,Math.min(1,(-row.u-from)/(to-from)))
    const expected=row.lane-row.i*q*q*(3-2*q)*shift
    if(row.group.visible){
     const {x,z}=row.group.position
     check(Math.abs((z-path.origin[1])*ex-(x-path.origin[0])*ez-expected)<.00001,'terrain frame')
    }
    const ds=(row.u-u)*dir
    const a=(row.speed-v)/.05
    low=Math.min(low,a);high=Math.max(high,a);peak=Math.max(peak,row.speed)
    check(ds>=-1e-5&&ds<.28,'bounded progress')
    check(row.u>=path.range[0]&&row.u<=path.range[1],'range')
    if(!w&&row.wait>0)waits.push(row.u)
    if(row.wait>0){
     check(row.speed===0,'dwell')
     stopped++
     if(row.uniforms.opening.value>.9)opened++
    }else if(row.speed>0&&row.group.visible){
     check(row.uniforms.opening.value<.01,'closed before departure')
     const spin=(row.u-row.start)*dir/.499%(Math.PI*2)
     check(Math.abs(row.uniforms.spin.value-spin)<.00001,'wheel speed')
    }
    if(Math.abs(row.u-row.end)<1e-5)break
   }
   check(low>=-1.69&&high<=1.14&&peak<=5.55,'acceleration and speed '+[low,high,peak])
   check(waits.length===2&&waits.every((u,i)=>u===row.stops[i]),'scheduled stops')
   check(opened>=220&&stopped>=336,'boarding duration')
   check(row.u===row.end&&row.group.visible,'at visible terminal')
   advance(50)
   check(row.u===row.end&&row.group.visible&&!row.entering,'no on-camera departure')
   look(row.start+11*dir,row.lane+2.6*dir,row.start,row.lane)
   advance(50)
   check(row.entering&&!row.group.visible,'no on-camera spawn')
   look(-22,-7,-14,-7);advance(10)
   check(!row.entering&&Math.abs(row.u-row.start)<3,'offscreen entry')
   set(row,-70*dir,5.26,1)
   look(-40*dir,row.lane,-70*dir,row.lane)
   advance(270)
   const clearance=(-40*dir-row.u)*dir-6.25
   check(row.speed===0&&clearance>1.8&&clearance<1.95,'low observer clearance '+clearance)
   look(-40*dir,row.lane+3.5*dir,-70*dir,row.lane)
   advance(45)
   check(row.speed>2,'release')
   const u=row.u
   check(!buses.update(true,0)&&row.u===u,'pause')
   check(!buses.update(false,.05)&&row.u===u&&!buses.group.visible,'disabled')
   check(row.body.children.length===2,'geometry')
   const triangles=[...row.body.children,row.shade].map(m=>m.geometry.index.count/3)
   check(triangles.reduce((s,n)=>s+n,0)<12000,'triangle budget')
   let extent=0,width=0,top=0
   for(const mesh of row.body.children){
    const g=mesh.geometry
    for(const attribute of Object.values(g.attributes))check(attribute.array.every(Number.isFinite),'finite attributes')
    const p=g.getAttribute('position'),normal=g.getAttribute('normal')
    for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     extent=Math.max(extent,Math.abs(x));width=Math.max(width,Math.abs(z));top=Math.max(top,y)
     check(Math.abs(z)<1.315||(x>4.88&&x<6.44&&Math.abs(z)<1.516),'mirror envelope')
     check(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))>.99,'normal length')
    }
   }
   check(extent<=6.25&&top<3.38,'body envelope')
   const rounded=n=>Number(n.toFixed(4))
   runs.push({name:row.group.name,waits,stoppedSeconds:rounded(stopped*.05),openedSeconds:rounded(opened*.05),
    peak,minAccel:rounded(low),maxAccel:rounded(high),clearance:rounded(clearance),triangles,
    extents:[rounded(extent*2),rounded(width*2),rounded(top)]})
  }
  // Sweep a variable step sequence while looking away from both endpoints.
  look(-36,-6,-19,-7,6.2)
  const wraps=[0,0]
  const previous=buses.rows.map(r=>r.u)
  for(let n=0;n<6500;n++){
   const dt=.009+.076*((n*33)%97)/96
   buses.update(true,dt)
   for(const r of buses.rows){
    const k=r.i,du=(r.u-previous[k])*r.dir
    check(du<.47&&Number.isFinite(du),'variable steps')
    if(du<0){check(!r.group.visible&&du< -421,'wrap invisibility');wraps[k]++}
    previous[k]=r.u
   }
  }
  check(wraps.every(n=>n>=2),'repeated journeys '+wraps)
  for(const run of runs)run.wraps=wraps[runs.indexOf(run)]
  b.place(-1184,-805,283,27,0)
  check(!buses.update(true,.05)&&!buses.group.visible,'far')
  set(east,path.stops[0][1],0,2);east.wait=5.45
  set(west,127.95,5.54,0)
  look(116,-15.68,127,-13.408)
  b.nav.pitch=2;b.nav.sync()
  buses.update(true,0);b.light.dirty=true
  return runs
 },path)
 await tick(900)
 await shot(prefix+'-west')
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
 log.ok=true
 console.log(prefix,JSON.stringify(log))
}catch(e){
 log.problem=String(e)
 await shot(prefix+'-failure')
 throw e
}finally{
 writeFileSync('evidence/'+prefix+'.json',JSON.stringify(log,null,2)+'\n')
 await t.end()
}
