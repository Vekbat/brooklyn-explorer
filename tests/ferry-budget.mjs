// Compares JavaScript update work. GPU render time is outside this sample.
import {setup} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const measurements=[]
for(const wk of [false,true]){
 const t=await setup({wk,phone:wk,scale:wk?2:1,baseUrl:process.env.APP||'http://127.0.0.1:5178'})
 try{
  await t.go()
  await t.p.evaluate(()=>{
   const {hud,nav}=window.bk
   nav.jump(hud.places.find(i=>i.title==='NYC Ferry').point,'NYC Ferry',true)
  })
  await t.tick(480)
  const sample=await t.p.evaluate(()=>{
   const {cam,ferry:f}=window.bk
   const v=cam.clone(),p=f.distance,c=f.clock
   const frames=3600
   const timed=(h,dt)=>{
    const start=performance.now()
    for(let i=0;i<frames;i++){
     v.position.copy(f.body.position)
     v.position.y+=h;f.update(v,dt)
    }
    const elapsedMs=performance.now()-start
    let visibleMeshes=0,triangles=0
    f.group.traverseVisible(o=>{
     if(o.isMesh){visibleMeshes++;triangles+=o.geometry.index.count/3}
    })
    return {frames,visibleMeshes,triangles,elapsedMs,meanUpdateMs:elapsedMs/frames}
   }
   const near=timed(37,.01667),far=timed(674,.01667),paused=timed(37,0),culled=timed(3000,.01667)
   f.distance=p;f.clock=c;f.update(cam,0)
   return {near,far,paused,culled}
  })
  assert.equal(sample.near.visibleMeshes,2)
  assert.equal(sample.far.visibleMeshes,2)
  assert.equal(sample.paused.visibleMeshes,2)
  assert.equal(sample.culled.visibleMeshes,0)
  assert.deepEqual(t.errors,[])
  measurements.push({browser:wk?'WebKit touch simulation':'Chrome desktop',...sample})
  console.log(measurements.at(-1))
 }finally{await t.end()}
}
fs.writeFileSync('evidence/ferry-budget.json',JSON.stringify(measurements,null,2)+'\n')
