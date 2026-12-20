// Run with APP pointing at the local Vite server. Pass wk for touch WebKit.
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'
const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,reduce:false})
const {p}=t
try{
 await t.go()
 await p.waitForFunction(()=>window.bk.scene.getObjectByName('Yard · delivery van'))
 const state=()=>p.evaluate(()=>{
  const {scene,streets,nav,light}=window.bk
  const van=scene.getObjectByName('Yard · delivery van')
  const crew=van.parent.children.filter(m=>m.name==='Yard · dock staff')
  let workers=0
  const positions=[]
  for(const m of [...crew,van]){
   if(m!==van)workers+=m.count
   for(let i=0;i<m.count;i++){
    const [x,y,z]=m.instanceMatrix.array.slice(i*16+12,i*16+15)
    if(!Number.isFinite(x+y+z)||!nav.fits(x,z,nav.floor(x,z)+1.72,true))throw Error('Staff blocked at '+[x,y,z])
    positions.push([x,y,z])
   }
  }
  const map=light.uniforms.lampMap.value.image
  const pool=(x,z)=>map.data[Math.floor((z+3968)/2)*map.width+Math.floor((x+2304)/2)]
  return {workers,positions,trucks:van.count,visible:van.parent.visible,
   solid:[[1031,-970],[619,-1024],[615,-1016],[1091,-962]].every(([x,z])=>streets.solid(x,z,nav.floor(x,z)+1.72)),
   pools:[pool(1091,-974),pool(616,-1028)],dusk:light.uniforms.uDusk.value}
 })
 for(const [width,height] of wk?[[390,844],[844,390]]:[[1360,840]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>{
   const {place,light,traffic}=window.bk
   traffic.enabled=true
   light.setMinute(720);place(1065,-959,1.72,38,3)
  })
  await p.waitForFunction(()=>window.bk.scene.getObjectByName('Yard · delivery van').count===1)
  const day=await state()
  assert(day.visible&&day.workers>=5&&day.solid)
  assert(day.pools.every(v=>v>125)&&day.dusk===0)
  await t.tick(500)
  assert.notDeepEqual(day.positions,(await state()).positions)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>window.bk.nav.reduced)
  const frozen=await state()
  await t.tick(350)
  assert.deepEqual((await state()).positions,frozen.positions)
  await p.evaluate(()=>window.bk.light.setMinute(1110))
  await p.waitForFunction(()=>window.bk.light.uniforms.uDusk.value>.9)
  await t.tick(350)
  const night=await state()
  assert(night.workers>0&&night.workers<day.workers&&night.trucks===1)
  await p.evaluate(()=>window.bk.place(605,-1010,1.72,33,11))
  await p.waitForFunction(()=>window.bk.scene.getObjectByName('Yard · delivery van').count===0)
  assert((await state()).workers>0)
  await p.evaluate(()=>window.bk.place(0,0,200,0,0))
  await p.waitForFunction(()=>!window.bk.scene.getObjectByName('Yard · delivery van').parent.visible)
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.waitForFunction(()=>!window.bk.nav.reduced)
  console.log(width,height,'PASS Yard service, lighting and motion',day.workers,night.workers)
 }
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
}finally{await t.end()}
