// Compare image orientation, channels and registration when browser bitmap
// creation is available, missing or rejects options. Includes the canal sheet.
import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const wk=process.argv.includes('wk')
const T=await setup({wk,phone:wk,reduce:true})
const {p,go,tick}=T
const modes=['normal','rejected','missing'],reportOut=[],reference=new Map()
try{
 for(const mode of modes){
  const count=reportOut.length
  if(mode==='missing')await p.evaluate(()=>window.sessionStorage.setItem('qa-omit-bitmap','yes'))
  if(mode==='rejected')await p.addInitScript(()=>{
   if(window.sessionStorage.getItem('qa-omit-bitmap')){
    Object.defineProperty(window,'createImageBitmap',{value:undefined,configurable:true,writable:false})
    return
   }
   const original=window.createImageBitmap
   window.refusedCount=0
   window.createImageBitmap=function(blob,options,...rest){
    // Fail streamed WebP and PNG sheets. JPEG assets inside GLB files are
    // managed separately by GLTFLoader and have their own fallback behavior.
    if(blob instanceof Blob&&['image/webp','image/png'].includes(blob.type)&&options?.premultiplyAlpha==='none'&&options?.colorSpaceConversion==='none'){
     window.refusedCount++
     return Promise.reject(new Error('Simulated unsupported image options'))
    }
    return original.call(this,blob,options,...rest)
   }
  })
  await go()
  await p.waitForFunction(()=>{
   const b=window.bk,l=b.land
   return b.life.generation>0&&l.active===0&&l.revision===l.settledRevision&&l.loaded>=5
  })
  for(const region of ['center','approach']){
   if(region==='approach'){
    await p.evaluate(()=>{
     const b=window.bk,s=b.hud.places.find(x=>x.title==='Manhattan Bridge arch')
     b.nav.jump(s.point,s.title,true)
    })
    await p.waitForFunction(()=>window.bk.land.approach.material!==window.bk.land.far,null,{timeout:8000})
    await tick(200)
   }
   const result=await p.evaluate(region=>{
    const l=window.bk.land
    const read=(key,texture)=>{
     const source=texture.image,w=source.width,h=source.height
     const canvas=document.createElement('canvas')
     canvas.width=48;canvas.height=48
     const ctx=canvas.getContext('2d',{willReadFrequently:true})
     ctx.imageSmoothingEnabled=false
     ctx.drawImage(source,0,0,48,48)
     return {key,w,h,flip:texture.flipY,type:source.constructor.name,
      data:Array.from(ctx.getImageData(0,0,48,48).data)}
    }
    const images=[]
    if(region==='center'){
     for(const key of ['0_1','0_0']){
      const ground=l.sections.find(s=>s.key===key).material.uniforms
      const building=window.bk.bld.units.get(key).material.uniforms
      if(building.photo.value!==ground.photo.value)throw Error('Roof registration changed')
      images.push(read(key+'-aerial',ground.photo.value),read(key+'-mask',ground.classes.value))
     }
    }else images.push(read('approach',l.approach.material.uniforms.photo.value))
    return {images,props:window.bk.life.meshes.filter(Boolean).length,refused:window.refusedCount||0,gl:window.bk.renderer.getContext().getError()}
   },region)
   assert.equal(result.gl,0);assert.equal(result.props,18)
   if(mode==='rejected')assert.ok(result.refused>0)
   for(const {data,...im} of result.images){
    if(mode==='normal')reference.set(im.key,{data,...im})
    const ref=reference.get(im.key)
    const diffs=data.map((v,i)=>Math.abs(v-ref.data[i]))
    const mean=diffs.reduce((n,v)=>n+v,0)/diffs.length
    assert.ok(mean<1.3&&im.w===ref.w&&im.h===ref.h&&!im.flip,JSON.stringify([mode,im,mean]))
    assert.ok(new Set(data).size>12)
    if(mode!=='normal')assert.equal(im.type,'HTMLImageElement')
    reportOut.push({mode,...im,mean,peak:Math.max(...diffs)})
   }
  }
  console.log(mode,reportOut.length-count,'images')
 }
 assert.deepEqual(T.errors,[]);assert.deepEqual(T.failed,[]);assert.deepEqual(T.warnings,[])
 report('images-'+(wk?'webkit':'chrome'),reportOut)
}finally{await T.end()}
