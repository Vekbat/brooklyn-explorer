import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk})
const {p}=t
const result={status:[],reloads:[],expectedConsoleErrors:t.errors,expectedAssetFailures:t.failed}
// The old WebGL scene still has frames and tiles until the new document commits.
// Subscribe before touching the retry button, then prove a new document replaced it.
const reload=async()=>{
 const origin=await p.evaluate(()=>performance.timeOrigin)
 await Promise.all([
  p.waitForEvent('domcontentloaded',{timeout:15000}),
  p.locator('#boot button')[wk?'tap':'click']()
 ])
 const fresh=await p.evaluate(old=>performance.timeOrigin!==old,origin)
 assert.ok(fresh,'Retry left the previous document active')
 result.reloads.push({newDocument:fresh})
}
try{
 const lost='**/world/buildings.bin'
 await p.route(lost,r=>r.fulfill({status:503,body:'QA offline'}),{times:1})
 await p.goto(t.baseUrl,{waitUntil:'domcontentloaded'})
 await p.locator('#boot button').waitFor({state:'visible',timeout:15000})
 result.status.push(await p.locator('#phase').textContent())
 const tile='**/world/ground/0_1.webp'
 await p.route(tile,r=>r.fulfill({status:503,body:'QA removed'}),{times:1})
 await reload()
 await p.waitForFunction(()=>window.bk&&window.bk.land.loaded>1&&!window.bk.land.active,null,{timeout:25000})
 const fallback=await p.evaluate(()=>{
  const b=window.bk,part=b.land.sections.find(s=>s.key==='0_1')
  const rough=!!part?.failed&&!part.material&&part.mesh.geometry===part.far
  if(rough)part.failed=performance.now()-32000
  return [rough,b.timing.frames,b.land.loaded]
 })
 assert.ok(fallback[0],JSON.stringify(fallback));result.fallback=fallback
 await p.waitForFunction(()=>!!window.bk.land.sections.find(s=>s.key==='0_1').material,null,{timeout:14000})
 result.status.push('Recovered near terrain after simulated 30 s retry interval')
 const loss=await p.evaluate(()=>{
  const api=window.bk.renderer.getContext().getExtension('WEBGL_lose_context')
  if(!api)return false
  api.loseContext();return true
 })
 if(loss){
  await p.locator('#boot button').waitFor({state:'visible',timeout:12000})
  result.status.push(await p.locator('#phase').textContent())
  await reload()
  await p.waitForFunction(()=>window.bk&&window.bk.timing.frames>3&&window.bk.land.loaded>0)
  const before=await t.view()
  await p.evaluate(()=>window.bk.place(610,-68,1.72,46,21))
  assert.ok(Math.abs((await t.view())[0]-before[0])>500)
  await t.home()
  await p.waitForFunction(expected=>{
   const b=window.bk
   return !b.renderer.getContext().isContextLost()&&b.nav.mode==='walk'&&
    b.view().every((v,i)=>Math.abs(v-expected[i])<.01)
  },before,{timeout:3600})
  result.restored=await t.view()
  result.status.push('Home worked after context loss and reload')
 }else result.status.push('No WEBGL_lose_context extension')
 result.ok=true
 console.log(result.status)
}finally{report('recovery-'+(wk?'webkit':'chrome'),result);await t.end()}
