// WebKit on the host machine exercises streaming and rotation. It cannot
// reproduce the memory ceiling or tab eviction policy of a physical iPhone.
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'

const portrait={width:382,height:580},landscape={width:594,height:368}
const t=await setup({wk:true,phone:true,reduce:false,...portrait})
const {p}=t
let loads=0
p.on('load',()=>loads++)
try{
 const ready=await t.go()
 console.log('Cold start (ms)',ready)
 const started=Date.now(),minutes=10
 let samples=0,peak=0
 async function sample(){
  const {lost,loaded,frames,geometries}=await p.evaluate(()=>{
   const {land,renderer,timing}=window.bk
   return {lost:renderer.getContext().isContextLost(),loaded:land.loaded,
    frames:timing.frames,geometries:renderer.info.memory.geometries}
  })
  assert(!lost&&loaded<=8&&frames>0)
  assert.equal(loads,1,'Page reloaded')
  assert.deepEqual(t.errors,[])
  peak=Math.max(peak,geometries)
  samples++
 }
 for(const route of [9,10]){
  await p.evaluate(i=>{
   const {nav,hud}=window.bk
   nav.speed=4
   nav.route('Williamsburg','walk',hud.paths[i],false,true)
  },route)
  let last=-1,rotated=false
  for(;;){
   await t.tick(3000)
   await sample()
   const [d,length,playing]=await p.evaluate(()=>{const n=window.bk.nav;return [n.progress,n.trail.length,n.playing]})
   assert(d>last,'Route stalled at '+d)
   last=d
   if(!rotated&&d>=length*.5){
    await p.setViewportSize(route===9?landscape:portrait)
    rotated=true
   }
   if(!playing){assert.equal(d,length);break}
  }
  console.log('Completed route',route,Math.round(last),'metres after',Math.round((Date.now()-started)/1000),'s')
 }
 let i=0
 while(Date.now()-started<minutes*60000){
  await p.evaluate(i=>{
   const b=window.bk,places=b.hud.places
   const {x,z,h,yaw,pitch}=places[i%4===3?0:72+(i*7)%20].point
   b.place(x,z,h,yaw,pitch)
  },i++)
  await t.tick(3500)
  await sample()
 }
 assert.deepEqual(t.failed,[])
 console.log('PASS',Math.round((Date.now()-started)/1000),'seconds',{samples,loads,peak})
}finally{await t.end()}
