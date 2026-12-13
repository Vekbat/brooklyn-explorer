import {setup} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const poses={
 pacific:[-464.49,389.31,1.72,-.55,19],
 park:[-1077.6,318.54,1.72,-67,3],
 mews:[-1122.5,307.5,1.72,-146,15],
 bench:[-1090,302,1.72,-65,2],
 west:[-1126.55,297.97,1.72,-67,-5],
 aerial:[-1100,344,55,2,-56],
 city:[-31.44,130.83,1.72,27.5,19.5]
}
for(const [tag,wk,width,height] of [['desktop',false,1280,800],['portrait',true,390,844],['landscape',true,844,390]]){
 if(process.argv.length>2&&!process.argv.includes(tag))continue
 const {p,go,tick,id,shot,view,end,errors,failed,warnings}=await setup({wk,phone:wk,width,height,baseUrl:process.env.APP||'http://127.0.0.1:5178/'})
 try{
  const received=new Set(),failures=[]
  p.on('requestfinished',async req=>{const res=await req.response();if(res&&(res.ok()||res.status()===304))received.add(req.url())})
  p.on('requestfailed',req=>failures.push({url:req.url(),reason:req.failure()?.errorText}))
  // Freeze only the dev server's hot updates for this page. Other editors
  // may be saving modules while the three fixed camera sweeps are running.
  await p.routeWebSocket(url=>url.pathname==='/'&&url.searchParams.has('token'),ws=>{
   const source=ws.connectToServer()
   source.onMessage(msg=>{
    const type=JSON.parse(msg).type
    if(!['full-reload','update'].includes(type))ws.send(msg)
   })
  })
  const time=await go()
  let data={tag,device:wk?'touch-emulated WebKit':'Chrome',width,height,readyMs:time,poses:{},input:[]}
  for(const [label,pose] of Object.entries(poses)){
   if(wk&&['aerial','west'].includes(label))continue
   await p.evaluate(a=>window.bk.place(...a),pose)
   await tick(550)
   await p.waitForFunction(()=>window.bk&&window.bk.land.active===0&&window.bk.life.generation>0,undefined,{timeout:10000})
   await tick(700)
   const state=await p.evaluate(()=>{
    const bk=window.bk,root=bk.scene.getObjectByName('Boerum Hill and Cobble Hill')
    let triangles=0,calls=0,byGroup={},bad=[]
    root.traverseVisible(obj=>{
     if(!obj.isMesh)return
     const tri=(obj.geometry.index?.count??obj.geometry.attributes.position.count)/3*(obj.isInstancedMesh?obj.count:1)
     if(!obj.geometry.attributes.position.array.every(Number.isFinite)||!obj.matrixWorld.elements.every(Number.isFinite)||obj.isInstancedMesh&&!obj.instanceMatrix.array.every(Number.isFinite))bad.push(obj.name)
     triangles+=tri;calls++
     const label=obj.parent.name
     byGroup[label]=(byGroup[label]||0)+tri
    })
    const [x,y,z]=bk.view()
    return {eye:bk.view(),mode:bk.nav.mode,touch:matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1,
      clear:!bk.streets.solid(x,z,y,.35),churchParts:bk.streets.blocks.filter(b=>b[0]===3000860).length,
      context:!bk.renderer.getContext().isContextLost(),calls,triangles,byGroup,bad}
   })
   console.log(tag,label,state.triangles,state.calls,state.eye)
   data.poses[label]=state
   assert.equal(state.touch,wk)
   assert.equal(state.churchParts,6)
   assert.ok(state.clear&&state.context)
   assert.equal(state.bad.length,0)
   assert.ok(Math.hypot(state.eye[0]-pose[0],state.eye[2]-pose[1])<.08)
   assert.ok(state.triangles<(wk?63000:80000))
   if(label==='park'){
    assert.ok(state.byGroup['Cobble Hill · paths']>10000)
    const approach=await p.evaluate(()=>{
     const {chart,streets,nav}=window.bk
     const targets=chart.addresses.filter(a=>/^(301pacificst|(22|24|26|28|30|32|34|36|38|40)verandahpl)$/.test(a.simple))
     return targets.map(a=>{
      if(!a.point)return {calculated:true}
      const {x,z}=a.point,y=nav.floor(x,z)+1.72
      return {clear:!streets.solid(x,z,y,.32)}
     })
    })
    data.publishedApproaches=approach.filter(a=>a.clear).length
    assert.ok(data.publishedApproaches>=10&&approach.every(a=>a.clear||a.calculated))
   }
   if(label==='pacific')assert.equal(state.byGroup['Pacific Street · gate'],wk?1154:4094)
   if(label==='city'){
    assert.equal(state.byGroup['Cobble Hill · paths'],undefined)
    assert.equal(state.calls,1)
    assert.equal(state.triangles,82)
   }
   if(label!=='city')await shot('brownstones-'+tag+'-'+label)
   if(label==='park'){
    for(const mode of ['fly','walk','orbit','walk']){
     await id(mode)
     await tick(275)
     assert.equal(await p.evaluate(()=>window.bk.nav.mode),mode)
     data.input.push(mode)
    }
   }
  }
  data.errors=errors;data.warnings=warnings;data.retry=failures.filter(f=>received.has(f.url));data.failed=failed.filter(f=>!received.has(f))
  fs.writeFileSync('evidence/brownstones-'+tag+'.json',JSON.stringify(data,null,2)+'\n')
  assert.equal(errors.length,0)
  assert.deepEqual(data.failed,[])
 }finally{await end()}
}
