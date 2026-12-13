// Run from brooklyn-explorer after starting the local server on port 5178.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {setup} from './browser.mjs'
const plan=JSON.parse(fs.readFileSync('data/commons.json','utf8'))
const target=[-263.97,-365.38,1.72,134,7]
const out={}
for(const wk of [false,true]){
 const client=await setup({wk,phone:wk,scale:wk?2:1,width:wk?390:1360,height:wk?844:840,baseUrl:process.env.APP||'http://127.0.0.1:5178'})
 const {p,id,go,tick,view,shot,end,errors,failed,warnings}=client
 const record={errors,failed,warnings,checks:[],navigations:[],network:[]}
 p.on('framenavigated',frame=>{if(frame===p.mainFrame())record.navigations.push(frame.url())})
 p.on('requestfailed',request=>record.network.push({url:request.url(),reason:request.failure()?.errorText}))
 out[wk?'Simulated touch WebKit':'Chrome desktop']=record
 try{
  record.loadMs=await go()
  await p.waitForFunction(()=>window.bk.life.generation>0)
  record.loadedModels=await p.evaluate(()=>window.bk.life.meshes.filter(Boolean).length)
  assert.equal(record.loadedModels,18)
  const sceneAudit=await p.evaluate(plan=>{
   const {streets,scene,trees3d}=window.bk
   const root=scene.getObjectByName('Brooklyn Commons')
   if(!root)throw Error('Commons not present in scene')
   const [x,z]=plan.origin,[c,s]=plan.axis
   const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
   const result={meshes:0,allTriangles:0,allInstances:0,beds:0,benchRuns:0,trunkCount:0,paths:[]}
   root.traverse(m=>{
    if(m.isMesh){
     result.meshes++
     const n=m.isInstancedMesh?m.count:1
     result.allTriangles+=n*(m.geometry.index?.count??m.geometry.attributes.position.count)/3
     result.allInstances+=n
    }
   })
   for(const [u,v] of plan.trees){
    const [a,b]=at(u,v)
    if(trees3d.trees.some(t=>Math.hypot(a-t.x,b-t.z)<.05))result.trunkCount++
   }
   for(const [l,r] of plan.beds)if(streets.solid(...at((l+r)*.5,64)))result.beds++
   for(const [l,r,v] of plan.furniture)if(streets.solid(...at((l+r)*.5,v)))result.benchRuns++
   for(const [a,b,p,q] of [[-69,54.91,136,54.91],[36.9,72,36.9,-14.4],[-9,-9,-9,101]]){
    let blocked=0,delta=0,y
    for(let i=0;i<=800;i++){
     const [x,z]=at(a+(p-a)*i/800,b+(q-b)*i/800)
     const h=streets.heights.at(x,z)
     if(streets.solid(x,z,h+1.72,.32))blocked++
     if(i>0)delta=Math.max(delta,Math.abs(h-y))
     y=h
    }
    result.paths.push({a,b,p,q,blocked,maxStepM:+delta.toFixed(4)})
   }
   return result
  },plan)
  record.scene=sceneAudit
  assert.equal(sceneAudit.beds,5)
  assert.equal(sceneAudit.benchRuns,10)
  assert.equal(sceneAudit.trunkCount,plan.trees.length)
  assert.ok(sceneAudit.paths.every(a=>!a.blocked&&a.maxStepM<.63))
  for(const [width,height,label] of wk?[[390,844,'portrait'],[844,390,'landscape']]:[[1360,840,'desktop']]){
   await p.setViewportSize({width,height})
   await tick(180)
   const fromPlaces=await p.evaluate(()=>window.bk.hud.places.some(p=>/Brooklyn Commons/.test(p.title)))
   assert.ok(fromPlaces)
   if(fromPlaces){
    await id('places','.location')
    await p.locator('#query').fill('Brooklyn Commons')
    const b=p.locator('#results .place').first()
    if(wk)await b.tap();else await b.click()
   }else await p.evaluate(camera=>window.bk.place(...camera),target)
   await tick(900)
   const state=await p.evaluate(()=>{
    const b=window.bk,n=b.nav,box=n.pos
    return {name:n.label,mode:n.mode,collides:b.streets.solid(box.x,box.z,box.y,.32),view:b.view(),frame:b.stats()[0],
     overflow:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight}
   })
   assert.ok(!state.collides&&!state.overflow&&state.mode==='walk')
   assert.equal(state.name,'Brooklyn Commons Park')
   assert.ok(Math.hypot(state.view[0]-target[0],state.view[2]-target[1])<.1)
   await shot('commons-'+label)
   if(wk){
    const stick=await p.locator('#stick').boundingBox()
    const x=stick.x+stick.width/2,y=stick.y+stick.height/2
    await p.mouse.move(x,y)
    await p.mouse.down()
    await p.mouse.move(x,y-37,{steps:5})
    await tick(400)
    await p.mouse.up()
   }else{
    await p.keyboard.down('w')
    await tick(370)
    await p.keyboard.up('w')
   }
   const a=await view(),walked=Math.hypot(a[0]-state.view[0],a[2]-state.view[2])
   assert.ok(walked>.28)
   await p.mouse.move(width*.53,height*.45)
   await p.mouse.down()
   await p.mouse.move(width*.53-58,height*.45+11,{steps:6})
   await p.mouse.up()
   const yaw=Math.abs((await view())[3]-a[3])
   assert.ok(yaw>4)
   for(const mode of ['fly','orbit','walk']){
    await id(mode)
    await tick(120)
    assert.equal(await p.evaluate(()=>window.bk.nav.mode),mode)
   }
   record.checks.push({label,width,height,fromPlaces,state,walked:+walked.toFixed(3),turn:+yaw.toFixed(2),modes:['fly','orbit','walk']})
   console.log(label,{fromPlaces,walked,yaw})
  }
  record.culled=await p.evaluate(()=>{
   const {cam,scene}=window.bk
   const root=scene.getObjectByName('Brooklyn Commons')
   const far=cam.clone()
   far.position.set(800,400,700)
   far.updateMatrixWorld(true)
   root.updateMatrixWorld(true)
   for(const lod of root.children)lod.update(far)
   let n=0
   root.traverseVisible(m=>{if(m.isMesh)n++})
   return n===0
  })
  assert.ok(record.culled)
  assert.deepEqual(errors,[])
  assert.deepEqual(failed,[])
  assert.equal(record.navigations.length,1)
 }finally{
  fs.writeFileSync('evidence/commons-audit.json',JSON.stringify(out,null,2)+'\n')
  await end()
 }
}
