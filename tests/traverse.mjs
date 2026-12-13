// Moving camera timings with additional instrumentation for new ground tiles,
// reflection refreshes, and shadow renders. Use the release server, one browser at a time.
import {setup,report} from './browser.mjs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2),wk=args.includes('wk'),phone=args.includes('phone')
const T=await setup({width:phone?390:1440,height:phone?844:900,scale:phone?3:1,wk,phone,reduce:false})
const name=args.find(a=>a.startsWith('name='))?.slice(5)||'traverse-'+(wk?'webkit':'chrome')
try{
 const {p,go,tick}=T
 await go()
 await tick(940)
 const modes=args.includes('long')?['bridge','avenue','waterfront','boerum']:['bridge','avenue','waterfront']
 const runs={}
 for(const mode of modes){
  await p.evaluate(mode=>{
   const b=window.bk,n=b.nav
   b.hud.dismiss()
   n.clear();n.stopTrail()
   n.speed=1
   if(mode==='bridge')b.place(-915.28,-1407.46,1.72,316.2,14)
   else{
    const k=mode==='avenue'?0:mode==='boerum'?2:3
    n.route(mode,k===3?'fly':'walk',b.hud.paths[k],false,true)
    n.playing=false;n.speed=2
   }
  },mode)
  await tick(1570)
  runs[mode]=await p.evaluate(async({mode,ms})=>{
   const b=window.bk,n=b.nav,r=b.renderer,original=r.render
   const rows=[]
   let row={},t0,frame=b.timing.frames
   const start=n.pos.clone()
   r.render=function(scene,camera){
    const key=this.getRenderTarget()?.isWebGLCubeRenderTarget?'cube':camera.isOrthographicCamera&&scene===b.scene?'shadow':scene===b.scene?'world':'post'
    const t=performance.now()
    const result=original.call(this,scene,camera)
    row[key]=(row[key]||0)+performance.now()-t
    if(key==='cube')row.faces=(row.faces||0)+1
    return result
   }
   if(mode==='bridge')n.keys.add('KeyW')
   else n.playing=true
   await new Promise(resolve=>{
    const sample=t=>{
     if(t0===undefined)t0=t
     if(b.timing.frames!==frame){
      frame=b.timing.frames
      row.frame=frame;row.t=t;row.pos=n.pos.toArray().map(i=>Math.round(i*100)/100);row.revision=b.land.revision
      row.lag=performance.now()-t
      rows.push(row);row={}
     }
     if(t-t0<ms)requestAnimationFrame(sample)
     else resolve()
    }
    requestAnimationFrame(sample)
   })
   n.clear();n.playing=false;r.render=original
   const round=i=>Math.round(i*10)/10
   const a=rows.slice(1).map((v,i)=>({
     elapsed:round(v.t-rows[0].t),ms:round(v.t-rows[i].t),pos:v.pos,refresh:v.revision!==rows[i].revision,
     faces:v.faces||0,priorFaces:rows[i].faces||0,cube:round(v.cube||0),world:round(v.world||0),shadow:round(v.shadow||0),lag:round(v.lag)
   }))
   const sorted=a.map(v=>v.ms).sort((x,y)=>x-y)
   return {n:a.length,meters:round(mode==='bridge'?start.distanceTo(n.pos):n.progress),fps:round(a.length*1000/a.at(-1).elapsed),p95:sorted[Math.floor(a.length*.95)],p99:sorted[Math.floor(a.length*.99)],max:sorted.at(-1),faces:a.reduce((i,v)=>i+v.faces,0),ground:a.filter(v=>v.refresh).length,late:a.filter(v=>v.ms>34).length,over50:a.filter(v=>v.ms>50).length,worst:a.sort((x,y)=>y.ms-x.ms).slice(0,6)}
  },{mode,ms:args.includes('long')?22200:13200})
  const {worst,...result}=runs[mode]
  console.log(mode,JSON.stringify(result),JSON.stringify(worst.slice(0,2)))
  assert.ok(result.meters>(mode==='bridge'?26:mode==='waterfront'?810:53))
 }
 report(name,{runs,errors:T.errors,failed:T.failed,warnings:T.warnings})
 assert.deepEqual(T.errors,[]);assert.deepEqual(T.failed,[]);assert.deepEqual(T.warnings,[])
}finally{await T.end()}
