// Check that progressive capture never publishes five old views plus one new
// view and that a mid-cycle lighting change discards previous samples.
import {setup,report} from './browser.mjs'
import assert from 'node:assert/strict'
const wk=process.argv.includes('wk'),t=await setup({wk,phone:wk,reduce:true})
try{
 const {p,go,tick}=t
 await go()
 await p.waitForFunction(()=>window.bk.life.generation>0&&!window.bk.land.active&&window.bk.light.uniforms.envTex.value)
 await tick(1250)
 let release
 let heldRequest=false
 const hold=new Promise(ok=>{release=ok})
 await p.route('**/world/ground/2_0.webp',async route=>{
  heldRequest=true
  await hold
  await route.continue()
 },{times:1})
 const data=await p.evaluate(async()=>{
  const b=window.bk,r=b.renderer,u=b.light.uniforms,render=r.render,gl=r.getContext()
  const next=()=>new Promise(ok=>requestAnimationFrame(ok))
  const partial=[],completed=[],faces=[]
  let target
  r.render=function(scene,cam){
   if(this.getRenderTarget()?.isWebGLCubeRenderTarget){
    target=this.getRenderTarget()
    faces.push([this.getActiveCubeFace(),!!target.texture.mipmapsAutoUpdate])
   }
   return render.call(this,scene,cam)
  }
  const sample=()=>{
   const bytes=[]
   for(let side=0;side<6;side++){
    const buf=new Uint8Array(16*16*4)
    r.readRenderTargetPixels(target,target.width/2-8,target.width/2-8,16,16,buf,side)
    for(const v of buf)bytes.push(v)
   }
   return bytes
  }
  const first=u.envTex.value
  b.hud.setTime(490)
  for(let i=0;i<3;i++){
   await next()
   partial.push(u.envTex.value===first)
  }
  b.hud.setTime(790)
  for(let i=0;i<6;i++){
   await next()
   completed.push(u.envTex.value!==first)
  }
  const stable=target.texture===u.envTex.value&&u.reflectOn.value===1&&u.probe.value===0
  const a=sample()
  const history=faces.slice()
  b.reflect()
  const c=sample()
  const diff=a.map((v,i)=>Math.abs(v-c[i]))
  const inUse=b.land.sections.filter(s=>!!s.material)
  const resources=inUse.map(s=>[s.material.uniforms.photo.value,s.material.uniforms.classes.value]).flat()
  const images=resources.map(v=>v.image)
  const sizes=images.map(v=>v.width)
  const bitmaps=images.filter(i=>i.constructor.name==='ImageBitmap')
  const offsets=inUse.map(s=>s.key)
  const orient=resources.every(v=>v.flipY===false)
  const center=u.probeCenter.value.distanceTo(b.cam.position)
  r.render=render
  b.place(-915.28,-1407.46,1.72,316.2,14)
  for(let i=0;i<120;i++){
   await next()
   if(b.land.loaded>0&&b.land.active===0&&u.probeCenter.value.distanceTo(b.cam.position)<.01)break
  }
  const published=u.probeCenter.value.distanceTo(b.cam.position)
  const held=b.land.sections.filter(s=>s.material&&offsets.includes(s.key)).length
  return {history,partial,completed,stable,meanDiff:diff.reduce((a,b)=>a+b)/a.length,peakDiff:Math.max(...diff),samples:a.length,distinct:new Set(a).size,
   sizes,bitmaps:bitmaps.length,disposed:bitmaps.filter(v=>!v.width).length,held,orient,center,published,gl:gl.getError()}
 })
 // A viewpoint outside the ground-tile selection must still reflect the
 // opposite bank, even if none of the previously loaded tiles can be reused.
 await p.evaluate(()=>{
  const b=window.bk;b.nav.home()
 })
 await p.waitForFunction(()=>{const l=window.bk.land;return l.sections[0].key==='0_1'&&l.loaded>0&&!l.active&&l.settledRevision===l.revision})
 await p.evaluate(()=>{
  const b=window.bk,s=b.hud.places.find(x=>x.title==='Manhattan Bridge arch')
  b.nav.jump(s.point,s.title,true)
 })
 await p.waitForFunction(()=>{
  const b=window.bk,l=b.land,u=b.light.uniforms
  return !l.loaded&&l.approach.material!==l.far&&u.probeCenter.value.distanceTo(b.cam.position)<.01
 },null,{timeout:4800}).catch(async e=>{
  console.log(await p.evaluate(()=>{const b=window.bk,l=b.land;return {loaded:l.loaded,active:l.active,keys:l.sections.filter(s=>s.material).map(s=>s.key),aproach:l.approach.material!==l.far,closest:l.sections[0].distance,center:b.light.uniforms.probeCenter.value.toArray(),pose:b.view()}}));throw e
 })
 await tick(1100)
 await p.evaluate(()=>{
  const b=window.bk
  window.previous=b.light.uniforms.envTex.value
  b.hud.setTime(495)
 })
 await p.waitForFunction(()=>window.bk.light.uniforms.envTex.value!==window.previous,null,{timeout:3000})
 data.arch=await p.evaluate(()=>{
  const b=window.bk
  return {tiles:b.land.loaded,minute:b.light.minute,error:b.light.uniforms.probeCenter.value.distanceTo(b.cam.position)}
 })
 assert.deepEqual(data.arch,{tiles:0,minute:495,error:0})
 // Hold the park's central tile until after the arrival pass is visible.
 try{
  await p.evaluate(()=>{
   const b=window.bk,s=b.hud.places.find(x=>x.title==='Fort Greene Park')
   b.nav.jump(s.point,s.title,true)
  })
  await p.waitForFunction(()=>{
   const b=window.bk,l=b.land
   return l.sections.some(s=>s.key==='2_0'&&s.loading)&&l.active===1&&l.loaded>0&&
     b.light.uniforms.probeCenter.value.distanceTo(b.cam.position)<.01
  },null,{timeout:5000})
  await tick(740)
  await p.evaluate(()=>{
   const b=window.bk,r=b.renderer,render=r.render
   window.previous=b.light.uniforms.envTex.value
   window.probeRevision=b.land.revision
   r.render=function(scene,cam){
    if(this.getRenderTarget()?.isWebGLCubeRenderTarget)window.probeTarget=this.getRenderTarget()
    return render.call(this,scene,cam)
   }
  })
  assert.ok(heldRequest)
 }finally{release()}
 await p.waitForFunction(()=>{
  const b=window.bk,l=b.land
  return l.revision>window.probeRevision&&l.revision===l.settledRevision&&
   b.light.uniforms.envTex.value!==window.previous&&window.probeTarget
 },null,{timeout:4500})
 data.park=await p.evaluate(()=>{
  const b=window.bk,r=b.renderer,l=b.land
  const sample=()=>{
   const pixels=[]
   for(let i=0;i<6;i++){
    const target=window.probeTarget,buf=new Uint8Array(16*16*4)
    r.readRenderTargetPixels(target,target.width/2-8,target.width/2-8,16,16,buf,i)
    pixels.push(...buf)
   }
   return pixels
  }
  const a=sample(),elapsed=l.sections.find(s=>s.key==='2_0').material.uniforms.entered.value
  b.reflect()
  const c=sample(),d=a.map((v,i)=>Math.abs(v-c[i]))
  return {elapsed,meanDiff:d.reduce((a,b)=>a+b)/d.length,peak:Math.max(...d),samples:d.length,gl:r.getContext().getError()}
 })
 assert.ok(data.park.elapsed>=.42&&data.park.meanDiff<.4&&data.park.gl===0,JSON.stringify(data.park))
 report('reflections-'+(wk?'webkit':'chrome'),data)
 console.log(data)
 assert.deepEqual(data.history,[0,1,2,0,1,2,3,4,5].map(i=>[i,i===5]))
 assert.ok(data.partial.every(Boolean)&&data.stable)
 assert.deepEqual(data.completed,[false,false,false,false,false,true])
 assert.ok(data.meanDiff<.4&&data.distinct>36)
 assert.ok(data.sizes.every(v=>v===1024||v===2048))
 assert.ok(data.orient&&data.held===0&&data.disposed===data.bitmaps)
 assert.ok(data.center<.01&&data.published<.01)
 assert.equal(data.gl,0)
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[]);assert.deepEqual(t.warnings,[])
}finally{await t.end()}
