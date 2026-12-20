// Full game integration: gates, visitor links, working-yard access and motion.
// Run after starting Vite. APP can point to the built site.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setup} from './browser.mjs'
const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,reduce:false,baseUrl:process.env.APP||'http://127.0.0.1:5178'})
const {p,tick}=t
try{
 await t.go()
 await p.waitForFunction(()=>window.bk.life.generation)
 const checks=await p.evaluate(({lines,shuttle,navy})=>{
  const {nav,scene,land,chart}=window.bk
  const group=scene.getObjectByName('Brooklyn Navy Yard · visitor circuit')
  if(!group)throw Error('Missing Yard')
  let samples=0
  const sections=new Set(land.sections.map(s=>s.key))
  for(const path of [...lines,shuttle])for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,n=Math.ceil(Math.hypot(dx,dz)/.2)
   for(let j=0;j<=n;j++){
    const a=x+dx*j/n,b=z+dz*j/n
    if(!nav.fits(a,b,nav.floor(a,b)+1.72,true))throw Error('Visitor path closed '+[a,b])
    if(!sections.has(Math.floor((a+128)/256)+'_'+Math.floor((b+128)/256)))throw Error('Missing ground '+[a,b])
    samples++
   }
  }
  const ctx=document.createElement('canvas').getContext('2d')
  for(const [x,z] of [[1281,-769],[1105,-781],[350,-1164],[1640,-1065],[1065,-959],[1210,-1620],[1206,-1724]]){
   const point=nav.nearest(x,z)
   if(!point||point[0]!==x||point[1]!==z||!ctx.isPointInPath(chart.border,x,z,'evenodd'))
    throw Error('Open ground blocked '+[x,z])
  }
  for(const [x,z] of [[1290,-1454],[1311,-1438],[1622,-1120],[801,-804],[1087,-994]]){
   if(nav.fits(x,z,nav.floor(x,z)+1.72,true))throw Error('Walk through water or solid '+[x,z])
  }
  const labels=[]
  for(let i=1;i<navy.length;i++){
   const [x,z]=navy[i-1],dx=navy[i][0]-x,dz=navy[i][1]-z
   for(let j=0;j<100;j++){
    const label=chart.district(x+dx*j/100,z+dz*j/100)
    if(label!==labels.at(-1))labels.push(label)
   }
  }
  if(labels.join()!=='Vinegar Hill,Fort Greene')throw Error('Navy Street district flicker '+labels)
  const fleet=scene.getObjectByName('Yard · ferry homeport')
  if(!fleet||!fleet.children.length)throw Error('Missing moored ferries')
  let faces=0
  group.traverse(o=>{
   if(!o.geometry||o.name==='Yard · shift change')return
   faces+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
   if(o.instanceMatrix&&!o.instanceMatrix.array.every(Number.isFinite))throw Error(o.name)
  })
  return {samples,faces}
 },{...JSON.parse(readFileSync('data/yardAccess.json','utf8')),navy:JSON.parse(readFileSync('data/eastRoutes.json','utf8')).navy})
 console.log(checks)
 const scene=async(x,z,h,yaw,pitch,minute)=>{
  await p.evaluate(args=>{
   const {place,light,traffic}=window.bk
   traffic.enabled=true
   light.setMinute(args.pop());place(...args)
  },[x,z,h,yaw,pitch,minute])
  await tick(395)
 }
 const position=async name=>p.evaluate(name=>{
  const g=window.bk.scene.getObjectByName(name)
  if(!g)throw Error('Missing '+name)
  return g.position.toArray()
 },name)
 const staffing=()=>p.evaluate(()=>window.bk.scene.getObjectByName('Yard · shift change')?.parent.visible)
 for(const [w,h] of wk?[[390,844],[844,390]]:[[1360,840]]){
  await p.setViewportSize({width:w,height:h})
  await scene(605,-1010,1.72,33,11,650)
  const hook=await position('Dry dock · hook')
  await tick(350)
  assert.notDeepEqual(hook,await position('Dry dock · hook'))
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>window.bk.nav.reduced)
  const paused=await position('Dry dock · hook')
  await tick(250)
  assert.deepEqual(paused,await position('Dry dock · hook'))
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.waitForFunction(()=>!window.bk.nav.reduced)
  await scene(1084,-946,1.72,3,0,595)
  const lift=await position('Yard · lift truck')
  await tick(350)
  assert.notDeepEqual(lift,await position('Yard · lift truck'))
  // Stand at a moving truck's origin, then repeat at the mast with time stopped.
  const truck=()=>p.evaluate(()=>window.bk.scene.getObjectByName('Yard · lift truck').visible)
  const approach=async(mast)=>{
   await p.evaluate(mast=>{
    const {scene,place}=window.bk,tr=scene.getObjectByName('Yard · lift truck')
    const pt=tr.localToWorld(tr.position.clone().set(mast?.97:0,0,mast?.53:0))
    place(pt.x,pt.z,1.72,0,0)
   },mast)
   await p.waitForFunction(()=>!window.bk.scene.getObjectByName('Yard · lift truck').visible,null,{timeout:2000})
  }
  await approach(false)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>window.bk.nav.reduced)
  await scene(1084,-946,1.72,3,0,595)
  assert(await truck())
  await approach(true)
  await scene(1084,-946,1.72,3,0,595)
  assert(await truck())
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.waitForFunction(()=>!window.bk.nav.reduced)
  for(const minute of [480,750,990]){
   await scene(203,-967,1.72,90,1,minute)
   assert.equal(await staffing(),minute!==750)
  }
  console.log(w,h,'PASS gates, crane, forklift, shifts')
 }
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
}finally{await t.end()}
