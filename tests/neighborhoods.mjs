// Run against the integrated viewer. APP=http://127.0.0.1:5178 node tests/neighborhoods.mjs
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'

const shops={
 Montague:[-885,-400,1.72,15,8],
 Court:[-729.71,-32.43,1.72,-33,7],
 Smith:[-577.66,372.3,1.72,79,7],
 DeKalb:[1142.8,165.53,1.72,38,7],
 Myrtle:[982.37,-248.33,1.72,-26,7],
 DUMBO:[-649.68,-1334.71,1.72,54,8]
}
const gardens=[-160,572,32,100,-54]
const distant=[-376,580,270,30,-14]
for(const wk of [false,true]){
 const {p,go,id,tick,end,errors,failed}=await setup({wk,phone:wk,width:wk?390:1280,height:wk?844:800})
 try{
  await go()
  const check=async (name,pose,night=false)=>{
   await p.evaluate(([pose,night])=>{
    const {place,light,nav}=window.bk
    place(...pose);light.setMinute(night?1100:790);nav.changed()
   },[pose,night])
   await tick(280)
   const state=await p.evaluate(()=>{
    const {scene,cam,nav,light,renderer,streets}=window.bk
    const root=scene.getObjectByName('Neighborhood shops and gardens')
    if(!root)throw Error('Neighborhoods must be attached to the scene')
    const {x,y,z}=cam.position
    const counts={},invalid=[],labels=[]
    let triangles=0,calls=0
    root.traverseVisible(m=>{
     if(!m.isMesh)return
     const key=m.name.split(' ').at(-1)
     const transforms=m.instanceMatrix.array,colors=m.instanceColor.array
     if(!transforms.subarray(0,16*m.count).every(Number.isFinite)||!colors.subarray(0,3*m.count).every(Number.isFinite)
      ||m.count>m.instanceMatrix.count||m.count>m.instanceColor.count)invalid.push(key)
     if(key==='pane'||key==='sign'){
      if(m.material.uniforms.uDusk!==light.uniforms.uDusk||m.layers.mask!==1)invalid.push(key)
      if(key==='sign')for(let j=0;j<m.count;j++){
       const index=Math.round(255*colors[3*j])
       if(index<96)labels.push(index)
      }
     }
     counts[key]=m.count
     calls++
     triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*m.count/3
    })
    const gl=renderer.getContext()
    return {x,z,calls,triangles,counts,labels:new Set(labels).size,invalid,night:light.uniforms.uNight.value,
     clear:!streets.solid(x,z,y,.32),mode:nav.mode,context:!gl.isContextLost()&&gl.getError()===gl.NO_ERROR}
   })
   assert.ok(Math.hypot(state.x-pose[0],state.z-pose[1])<.1&&state.clear&&state.context,name)
   assert.deepEqual(state.invalid,[])
   assert.ok(state.calls<=5&&state.triangles<=(wk?20500:41400),name)
   assert.equal(state.night>.5,night)
   if(pose===distant)assert.equal(state.calls,0)
   else if(pose===gardens)assert.ok(state.counts.hedge>5&&state.counts.twig>5&&state.counts.box>20)
   else{
    assert.equal(state.mode,'walk')
    assert.ok(state.counts.pane>5&&state.counts.sign>2&&state.labels>=3,name)
   }
   console.log(wk?'WebKit touch':'desktop',name,state.calls,state.triangles)
   return state
  }
  const start=await check('Montague',shops.Montague)
  await id('fly');await tick(220)
  assert.equal(await p.evaluate(()=>window.bk.nav.mode),'fly')
  await id('walk');await tick(220)
  assert.equal(await p.evaluate(()=>window.bk.nav.mode),'walk')
  for(const name of ['Court','Smith','DeKalb','Myrtle','DUMBO']){
   if(wk&&name==='DeKalb')await p.setViewportSize({width:844,height:390})
   await check(name,shops[name],name==='Myrtle')
  }
  await check('Boerum Hill gardens',gardens)
  await check('above detail range',distant)
  const back=await check('Montague return at night',shops.Montague,true)
  assert.deepEqual(start.counts,back.counts)
  assert.equal(start.labels,back.labels)
  assert.deepEqual(errors,[])
  assert.deepEqual(failed,[])
 }finally{await end()}
}
