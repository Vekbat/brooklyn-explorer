import {setup} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const wk=process.argv.includes('wk'),wide=process.argv.includes('wide')
const id=wk?wide?'landscape':'portrait':'chrome'
const t=await setup({wk,phone:wk,width:wk?wide?844:390:1600,height:wk?wide?390:844:900,scale:wk?2:1,baseUrl:process.env.APP||'http://127.0.0.1:5178',reduce:false})
try{
 const p=t.p
 await t.go()
 let samples=[]
 for(let i=0;i<2;i++){
  await t.id('places','.location');await p.locator('#query').fill('NYC Ferry')
  await t.id('place-0')
  await p.waitForFunction(()=>window.bk.nav.label==='NYC Ferry'&&!window.bk.nav.tween,null,{timeout:22000})
  const read=()=>p.evaluate(()=>{
   const {ferry:f,nav,cam,traffic}=window.bk
   const center=f.body.position.clone()
   center.y+=3.38;center.project(cam)
   return {distance:f.distance,speed:f.speed,clock:f.clock,center:center.toArray(),enabled:traffic.enabled,reduced:nav.reduced}
  })
  const entered=await read()
  await t.shot('ferry-'+id+'-moving'+(i+1))
  await t.tick(820)
  const next=await read()
  console.log(id,i,entered,next)
  assert(!entered.reduced&&entered.enabled&&next.clock>entered.clock&&Math.abs(entered.center[0])<.61)
  samples.push({entered,next})
 }
 assert.deepEqual(t.errors,[])
 fs.writeFileSync('evidence/ferry-'+id+'-moving.json',JSON.stringify({samples,errors:t.errors,warnings:t.warnings,failed:t.failed},null,2)+'\n')
}finally{await t.end()}
