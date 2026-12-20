import {setup,report} from './browser.mjs'
import assert from 'node:assert/strict'
const t=await setup({wk:process.argv.includes('wk'),phone:process.argv.includes('phone'),reduce:false})
try{
 await t.go()
 const result=await t.p.evaluate(()=>{
  const {nav:n,hud,streets}=window.bk
  n.changed=()=>{};n.notice=()=>{}
  const names=hud.places
  const bad=[],blocked=[],hop=[]
  let total=0,frames=0,largest=0,maxRaise=0
  for(const a of names)for(const b of names){
   if(a===b)continue
   n.jump(a.point,a.title,true)
   if(!n.jump(b.point,b.title)){blocked.push([a.title,b.title]);continue}
   if(!n.fits(n.pos.x,n.pos.z,n.pos.y,n.mode==='walk'))throw Error('Invalid departure '+a.title+' → '+b.title)
   let count=0,glitch=0,addr
   const v=n.pos.clone()
   while(n.tween&&count<1000){
    v.copy(n.pos)
    n.step(1/90)
    const {x,y,z}=n.pos
    if(!n.fits(x,z,y,n.mode==='walk')||streets.solid(x,z,y,.08)||!Number.isFinite(x+y+z+n.pitch+n.yaw)){
      if(!addr)addr=[x,y,z].map(v=>+v.toFixed(3))
      glitch++
    }
    const delta=n.pos.distanceTo(v)
    if(delta>largest)largest=delta
    if(delta>55)hop.push([a.title,b.title,count,Math.round(delta)])
    maxRaise=Math.max(y,maxRaise)
    count++;frames++
   }
   if(n.tween||n.mode!==b.point.mode||Math.hypot(n.pos.x-b.point.x,n.pos.z-b.point.z)>.01)throw Error('Missed '+b.title)
   if(glitch)bad.push({from:a.title,to:b.title,glitch,first:addr})
   total++
  }
  return {total,frames,largest,maxRaise,bad,blocked,hop:hop.slice(0,40)}
 })
 report('flyovers'+(t.wk?'-wk':'')+(t.phone?'-phone':''),result)
 console.log(result.total,result.frames,'bad',result.bad.length,'blocked',result.blocked.length,'hop',result.hop.length,'maxY',result.maxRaise,'largest',result.largest)
 console.log(result.bad.slice(0,5))
 assert.equal(result.total,70*69)
 assert.deepEqual(t.errors,[])
 assert.equal(result.blocked.length+result.bad.length+result.hop.length,0,'Glitch in destination flight')
}finally{await t.end()}
