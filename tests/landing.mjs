// Follow the full sloped gangway from both ends with the actual movement
// integrator. A camera can land over the pontoon but never on adjacent water.
import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const wk=process.argv.includes('wk'),phone=process.argv.includes('phone')
const t=await setup({wk,phone})
const suite='landing-'+(wk?'webkit':'chrome')+(phone?'-touch':'')
const {p}=t
try{
 await t.go()
 const result=await p.evaluate(()=>{
  const {nav,streets}=window.bk
  const l=Math.hypot(37.91,26.87),dx=-37.91/l,dz=-26.87/l
  const where=(s,d=-.46+.018*s)=>[-1044.6+dx*s-dz*d,-1384.39+dz*s+dx*d]
  const pose=(s,to)=>{
   const [x,z]=where(s),[a,b]=where(to)
   nav.jump({x,z,h:1.72,yaw:Math.atan2(a-x,z-b)*180/Math.PI,pitch:0,mode:'walk'},'',true)
   return [a,b]
  }
  const routes=[]
  for(const [a,b] of [[-10,47.62],[47.62,-10]]){
   const [gx,gz]=pose(a,b)
   nav.keys.add('KeyW')
   let missed=0,high=0,mind=100,span=0
   const total=Math.abs(b-a)*Math.hypot(1,.018),n=Math.ceil(total/.098)
   for(let i=0;i<n;i++){
    const prev=nav.pos.clone()
    nav.step(total/n/3.33)
    const {x,y,z}=nav.pos
    if(!nav.validLand(x,z,y)||streets.solid(x,z,y,.27)||Math.abs(nav.h-1.72)>.01)missed++
    high=Math.max(high,Math.abs(prev.y-y))
    span+=prev.distanceTo(nav.pos)
    mind=Math.min(mind,y-1.72)
   }
   nav.keys.clear()
   routes.push({n,missed,high,mind,span,residual:Math.hypot(nav.pos.x-gx,nav.pos.z-gz)})
  }
  const over=[[-10,-.64],[5,-.37],[24,.15],[47.62,.205]].map(([u,d])=>nav.deck(...where(u,d)))
  const dry=[[7,3.67],[10,-4.4],[37,6.3],[42,-6.41],[53,0]].map(([u,d])=>nav.validLand(...where(u,d)))
  const h=Math.hypot(14.52,9.93)
  const block=(u,d,y)=>streets.blockAt(-999.08+(14.52*u-9.93*d)/h,-1355.37+(9.93*u+14.52*d)/h,y,.03)?.[0]??null
  const sections=[block(2,-4,8),block(2,-4,16),block(9,-5.4,18),block(9,-5.4,23)]
  const [x,z]=where(31)
  nav.setPose({x,z,h:15,absolute:16,yaw:0,pitch:-89,mode:'fly'})
  nav.changed()
  return {routes,over,dry,sections}
 })
 const {width,height}=p.viewportSize()
 if(phone)await p.touchscreen.tap(width/2,height/2)
 else await p.mouse.click(width/2,height/2)
 result.landed=await p.evaluate(()=>window.bk.nav.view())
 report(suite,result)
 for(const r of result.routes){
  assert.equal(r.missed,0)
  assert(r.span>57&&r.high<.104&&r.residual<.02&&Math.abs(r.mind-1.12)<.001,JSON.stringify(r))
 }
 assert(result.over[0]>2.3&&result.over[1]>1.8&&result.over[2]===1.12&&result.over[3]===1.12)
 assert.deepEqual(result.dry,Array(5).fill(false))
 assert.deepEqual(result.sections,[3395552,null,3395552,null])
 assert.equal(result.landed.mode,'walk')
 assert(Math.abs(result.landed.absolute-2.84)<.016)
 assert.deepEqual(t.errors,[])
 console.log(suite,'PASS',result.routes[0].n*2,'steps',result.routes[0].span.toFixed(2),'m each way')
}finally{await t.end()}
