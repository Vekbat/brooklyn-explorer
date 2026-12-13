// End-to-end check of the public destinations on the two touch layouts.
import {setup} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const {p,id,go,tick,view,end,errors,failed}=await setup({wk:true,phone:true,baseUrl:process.env.APP||'http://127.0.0.1:5178/'})
const visits=[]
try{
 await go()
 for(const [width,height] of [[390,844],[844,390]]){
  await p.setViewportSize({width,height});await tick(225)
  for(const [title,x,z] of [['Primera Iglesia Bautista',-464.49,389.31],['Cobble Hill Park',-1077.6,318.54]]){
   await id('places','.location')
   await p.locator('#query').fill(title)
   await p.getByRole('button',{name:title,exact:true}).tap({timeout:4500})
   await tick(575)
   const point=await view()
   const d=Math.hypot(x-point[0],z-point[2])
   assert.ok(d<.08)
   assert.equal(await p.evaluate(()=>window.bk.nav.mode),'walk')
   visits.push({width,height,title,point})
   console.log(width,height,title,d)
  }
 }
 assert.equal(errors.length,0)
 fs.writeFileSync('evidence/brownstones-places.json',JSON.stringify({visits,errors,failed},null,2)+'\n')
}finally{await end()}
