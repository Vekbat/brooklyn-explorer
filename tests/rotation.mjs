// Live hit tests with the East River route paused. Check actual gestures as
// well as all nine sample points per speed, before and after viewport changes.
import {setup,report} from './browser.mjs'
import {pointer} from './pointer.mjs'
import assert from 'node:assert/strict'
const wk=process.argv.includes('wk'),t=await setup({wk,phone:true,scale:2})
const {p,go,id,shot,tick}=t
const suite='rotation-'+(wk?'webkit':'chrome')
const results={engine:wk?'Playwright WebKit':'Chrome',sizes:[],errors:t.errors,failed:t.failed}
try{
 await go()
 await id('places','.location');await id('routes');await id('route-3-go')
 await tick(143)
 await id('resume')
 for(const [w,h,top=0,bottom=0,left=0,right=0] of [[320,560],[568,320],[640,320],[390,844],[844,390,0,21,59,59],[380,580],[580,380],[466,678],[678,466],[375,506,57,34],[320,480],[480,320],[320,568,38,20]]){
  await p.setViewportSize({width:w,height:h})
  await p.evaluate(([top,bottom,left,right])=>{
   const root=document.documentElement.style
   for(const [k,v] of [['t',top],['b',bottom],['l',left],['r',right]]){if(v)root.setProperty('--'+k,v+'px');else root.removeProperty('--'+k)}
  },[top,bottom,left,right])
  await tick(106)
  const before=await p.evaluate(()=>window.bk.nav.progress)
  const checks={w,h,insets:[top,bottom,left,right],points:0,clicks:0}
  for(const pace of [.5,1,2,4]){
   await id('speed')
   const hit=await p.evaluate(pace=>{
    const misses=[]
    let clicks=0
    for(const b of document.querySelectorAll('#speedMenu button,#hud button[data-action=home],#hud button[data-action=map],#vertical button,#stick,#seek,#trail button')){
     if(!b.offsetWidth||!b.offsetHeight)continue
     const r=b.getBoundingClientRect()
     const speed=b.parentElement.id==='speedMenu'
     for(const x of (speed?[.13,.5,.87]:[.5]))for(const y of (speed?[.19,.5,.81]:[.5])){
      const nx=r.x+r.width*x,ny=r.y+r.height*y,hit=document.elementFromPoint(nx,ny)
      if(!b.contains(hit))misses.push([b.dataset.action||b.id,nx,ny,hit?.outerHTML.slice(0,85)])
      clicks++
     }
    }
    const b=document.querySelector('[data-action="pace-'+pace+'"]')
    const a=b.getBoundingClientRect(),f=pace===2?.85:pace===1?.15:.5
    return {clicks,misses,x:a.x+f*a.width,y:a.y+a.height*.5}
   },pace)
   assert.deepEqual(hit.misses,[],JSON.stringify({w,h,pace,misses:hit.misses}))
   if(pace===.5&&[320,640,466,678].includes(w)&&!top)await shot(suite+'-'+w+'x'+h)
   await p.touchscreen.tap(hit.x,hit.y)
   const value=await p.evaluate(()=>[window.bk.nav.speed,window.bk.nav.progress,window.bk.nav.playing,!!window.bk.nav.trail])
   assert.deepEqual(value,[pace,before,false,true],JSON.stringify({w,h,pace,value}))
   checks.points+=hit.clicks;checks.clicks++
  }
  results.sizes.push(checks);console.log(w,h,checks.points)
 }
 // The active landscape flight keeps its top scrubber, while the first
 // canvas tap exclusively restores the faded navigation controls.
 await p.setViewportSize({width:844,height:390})
 await p.evaluate(()=>{const s=document.documentElement.style;s.setProperty('--l','59px');s.setProperty('--r','59px');s.setProperty('--t','10px');s.setProperty('--b','21px')})
 await tick(220)
 await id('resume')
 await p.waitForFunction(()=>document.getElementById('ui').classList.contains('passive'),null,{timeout:4800})
 const passive=await p.evaluate(()=>{
  const q=document.getElementById('trail').getBoundingClientRect()
  const a=document.querySelector('.location').getBoundingClientRect(),b=document.querySelector('.tools').getBoundingClientRect()
  const hidden=['#stick','.right','.dock'].every(s=>getComputedStyle(document.querySelector(s)).visibility==='hidden')
  return {hidden,inline:q.left>=a.right&&q.right<=b.left,clear:(innerHeight-q.bottom-21)/innerHeight}
 })
 assert(passive.hidden&&passive.inline&&passive.clear>=.7,JSON.stringify(passive))
 results.passive=passive
 await p.touchscreen.tap(422,195)
 assert(await p.evaluate(()=>window.bk.nav.playing&&!window.bk.nav.detour&&!document.getElementById('ui').classList.contains('passive')))
 await id('stop')
 await p.evaluate(()=>document.documentElement.removeAttribute('style'))
 const resize=async(width,height)=>{await p.setViewportSize({width,height});await tick(210)}
 await resize(380,580)
 const mouse=await pointer(p,wk)
 results.mapped=mouse.mapped
 await id('map','.mapIcon')
 const view=()=>p.evaluate(()=>({...window.bk.chart.mapCam,low:window.bk.chart.mapLow}))
 for(let j=0;j<3;j++)await id('nextZoom')
 const c=await p.locator('#bigMap').boundingBox()
 const x=c.x+c.width*.5,y=c.y+c.height*.48
 await mouse.move(x,y);await p.mouse.down();await mouse.move(x-43,y+31,{steps:5});await p.mouse.up()
 const old=await view()
 assert.ok(Math.abs(old.x+268)>3&&Math.abs(old.z+338)>3&&old.scale>old.low)
 await resize(580,380)
 const next=await view()
 assert.ok(Math.abs(next.scale-old.scale)<.000001&&Math.hypot(next.x-old.x,next.z-old.z)<.001,JSON.stringify({old,next}))
 await id('fitMap')
 await resize(380,580)
 const refit=await view()
 assert.ok(refit.x===-268&&refit.z===-338&&refit.scale===refit.low)
 results.map={old,next,refit}
 await id('close')
 assert.deepEqual(t.failed,[])
 assert.deepEqual(t.errors,[])
 console.log('Map preserved',old,next)
 results.ok=true
}finally{report(suite,results);await t.end()}
