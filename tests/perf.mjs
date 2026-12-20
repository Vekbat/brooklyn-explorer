import {setup,report} from './browser.mjs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const minute=Number(args.find(v=>v.startsWith('minute='))?.slice(7)??790)
assert(Number.isInteger(minute)&&minute>=450&&minute<=1110,'Use minute=450 through minute=1110')
const wk=args.includes('wk'),phone=args.includes('phone'),slow=args.includes('full')
const width=phone?390:args.includes('wide')?1696:1440,height=phone?844:args.includes('wide')?1104:900,scale=phone?3:args.includes('wide')?2:1
const T=await setup({wk,phone,width,height,scale,reduce:false})
const {p,go,tick,end}=T
const result={test:wk?'playwright-webkit':'chrome',simulatedPhone:phone,width,height,scale,minute}
try{
 result.coldMs=await go()
 result.readyMs=await p.evaluate(()=>+performance.now().toFixed(1))
 console.log('ready',result.coldMs)
 await p.evaluate(m=>window.bk.hud.setTime(m),minute)
 await p.waitForFunction(m=>window.bk.light.minute===m&&!window.bk.light.dirty,minute)
 await tick(2000)
 result.capabilities=await p.evaluate(()=>{
  const b=window.bk,g=b.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info')
  return [g.getParameter(e?.UNMASKED_RENDERER_WEBGL||g.RENDERER),g.getParameter(g.MAX_SAMPLES),navigator.userAgent,b.stats(),b.renderer.domElement.width,b.renderer.domElement.height]
 })
 console.log('GPU',result.capabilities[0])
 result.frames={}
 for(const mode of args.includes('basic')?['walk','aerial']:['walk','aerial','bridge','flight','park']){
  await p.evaluate(m=>{
   const b=window.bk,n=b.nav
   b.hud.dismiss()
   n.clear();n.stopTrail()
   if(m==='walk')b.nav.jump(b.hud.places[0].point,'City Point',true)
   if(m==='bridge')b.place(-915.28,-1407.46,1.72,316.2,14)
   if(m==='aerial')b.place(-376,580,270,30,-14)
   if(m==='flight')b.place(-1380,-1160,174,55,-19)
   if(m==='park')b.place(610,-68,1.72,46,21)
  },mode)
  await tick(960)
  const stats=await p.evaluate(async ({mode,duration,minute})=>{
   const b=window.bk,n=b.nav,frames=[]
   if(b.light.minute!==minute)throw Error('Sun time changed during '+mode)
   // RAF intervals are display-capped. Measure the synchronous main-thread
   // work from the pacing decision through submission, excluding GPU completion.
   const submissions=[],begin=b.timing.begin
   b.timing.begin=function(...args){
    const t=performance.now(),render=begin.apply(this,args)
    if(render)queueMicrotask(()=>submissions.push(performance.now()-t))
    return render
   }
   const data=[],pixels=new Set()
   let t0,t1,previous=b.timing.frames
   await new Promise((resolve,reject)=>{
    const start=performance.now()
    function read(t){
     if(b.timing.frames===previous){
      if(t-start>duration+3000){reject(Error('Renderer stalled'));return}
      requestAnimationFrame(read);return
     }
     previous=b.timing.frames
     const delta=t1===undefined?0:t-t1
     if(t0===undefined){t0=t;t1=t}
     else{
      frames.push(t-t1)
      pixels.add(b.renderer.domElement.width)
      data.push([b.renderer.info.render.triangles,b.renderer.info.render.calls,b.renderer.info.memory.textures,b.renderer.info.memory.geometries])
      t1=t
     }
     if(t-t0>=duration){resolve();return}
     if(mode==='flight'){n.keys.add('KeyW');n.turn(delta*.003,0)}
     else if(mode==='bridge')n.keys.add('KeyW')
     else n.turn(.31*Math.cos((t-t0)/1150),.078*Math.cos((t-t0)/800))
     requestAnimationFrame(read)
    }
    requestAnimationFrame(read)
   })
   b.timing.begin=begin
   n.clear()
   if(!submissions.length||b.light.minute!==minute)throw Error('Incomplete measurement for '+mode)
   submissions.sort((a,b)=>a-b)
   const round=v=>Math.round(v*10)/10
   const avg=frames.reduce((a,b)=>a+b,0)/frames.length
   frames.sort((a,b)=>a-b)
   const percentile=(p)=>round(frames[Math.floor(p*frames.length)])
   const max=(k)=>Math.max(...data.map(v=>v[k]))
   const submitP95ms=round(submissions[Math.floor(.95*submissions.length)])
   return {n:frames.length,elapsed:round(t1-t0),fps:round(1000/avg),avgMs:round(avg),p50ms:percentile(.5),p95ms:percentile(.95),p99ms:percentile(.99),worstMs:round(frames.at(-1)),over50ms:frames.filter(v=>v>50.01).length,maxDraws:max(1),maxTris:max(0),textures:max(2),geometry:max(3),widths:Array.from(pixels),submitP95ms}
  },{mode,duration:slow?7500:3350,minute})
  result.frames[mode]=stats
  console.log(mode,stats.fps,stats.p50ms,stats.p95ms,stats.worstMs,stats.maxTris,stats.widths)
 }
 result.errors=T.errors;result.warnings=T.warnings
 result.failed=T.failed
 report(args.find(v=>v.startsWith('name='))?.slice(5)||'perf-'+(wk?'webkit':'chrome')+(phone?'-touch':'-desktop')+(minute===790?'':'-'+minute),result)
 assert.deepEqual(T.errors,[])
 assert.deepEqual(T.failed,[])
}finally{await end()}
