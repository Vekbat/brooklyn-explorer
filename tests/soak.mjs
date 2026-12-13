import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const args=process.argv.slice(2)
const T=await setup({wk:args.includes('wk'),phone:args.includes('phone'),reduce:false})
const {p,go,end,errors,failed,warnings}=T
try{
 const ready=await go()
 await p.waitForFunction(()=>!window.bk.life.pending)
 const list=await p.evaluate(()=>window.bk.hud.places.map(p=>[p.title,p.point]))
 const rounds=[],loops=Number(args.find(v=>v.startsWith('loops='))?.slice(6)||4)
 const selection=args.includes('full')?list:list.filter(([name],i)=>[0,1,3,4,5,8,9,10,11,14,16,21,22,24,27].includes(i))
 for(let i=0;i<loops;i++){
  const results=[]
  for(const [where,v] of selection){
   await p.evaluate(v=>window.bk.place(v.x,v.z,v.h,v.yaw,v.pitch),v)
   await p.waitForFunction(([x,z])=>{const {land}=window.bk;return land.active===0&&land.sections[0].distance===Math.hypot(x-land.sections[0].x,z-land.sections[0].z)},[v.x,v.z],{timeout:10000})
   // Street geometry streams in batches of two cells. Wait for all requested
   // cells and textures, then expose the same six reflection faces every time.
   // A random view of a partially uploaded scene isn't a stable memory sample.
   await p.evaluate(async()=>{
    const b=window.bk
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const start=performance.now()
    let last='',steady=0
    for(let i=0;i<90;i++){
     await frame()
     const key=[b.street.active.size,b.land.revision,b.land.loaded].join()
     steady=last===key&&b.land.active===0?steady+1:0;last=key
     if(steady>=3&&i>=6)break
     if(performance.now()-start>7500)throw Error('Streaming did not settle')
    }
    if(steady<3)throw Error('No stable frame')
    b.reflect()
    await frame()
   })
   const sample=await p.evaluate(()=>{
    const {renderer:r,nav,land,architecture}=window.bk
    const gl=r.getContext()
    return {geometry:r.info.memory.geometries,textures:r.info.memory.textures,programs:r.info.programs.length,tiles:land.loaded,tileGeometry:land.sections.filter(v=>v.near).length,streetCells:window.bk.street.active.size,packets:architecture.cache.size,error:gl.getError(),context:gl.isContextLost(),jsHeap:performance.memory?.usedJSHeapSize}
   })
   assert.equal(sample.error,0)
   assert.equal(sample.context,false)
   assert.ok(sample.tiles<=(T.phone?8:15))
   assert.equal(sample.tiles,sample.tileGeometry)
   results.push({where,...sample})
  }
  const summarize=key=>Math.max(...results.map(s=>s[key]))
  const peak=Object.fromEntries(['geometry','textures','programs','tiles','streetCells','packets',...(T.wk?[]:['jsHeap'])].map(k=>[k,summarize(k)]))
  console.log('round',i+1,results.length,peak)
  rounds.push({results,peak})
 }
 const outcome={ready,rounds,errors,failed,warnings}
 report('soak-'+(T.wk?'webkit':'chrome')+(T.phone?'-touch':''),outcome)
 for(const prop of ['geometry','textures','programs']){
  const initial=rounds[1].peak[prop],last=rounds.at(-1).peak[prop]
  assert.ok(last<=initial+Math.max(2,initial*.025),prop+' grew '+initial+' to '+last)
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(failed,[])
 assert.deepEqual(warnings,[])
}finally{await end()}
