/** Integrated graphics, route and input checks. Add "wk" for touch WebKit. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {setup} from './browser.mjs'
const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,scale:wk?2:1,baseUrl:process.env.APP||'http://127.0.0.1:5178'})
const {p,go,tick,view,errors}=t
const route=JSON.parse(fs.readFileSync('data/williamsburg.json','utf8')).outward
const segment=route.slice(0,route.findIndex((v,i)=>i%2===1&&v< -1470)+1)
const pulse=async()=>{
 const before=await view()
 if(wk){
  await p.evaluate(()=>{
   const s=document.querySelector('#stick'),box=s.getBoundingClientRect()
   const x=box.x+box.width/2,y=box.y+box.height/2
   const event=(node,action,i,u,v)=>node.dispatchEvent(new PointerEvent('pointer'+action,{
    bubbles:true,cancelable:true,pointerId:i,pointerType:'touch',isPrimary:i===1,
    button:action==='down'?0:-1,buttons:action==='up'?0:1,clientX:u,clientY:v}))
   const c=document.querySelector('#world'),w=innerWidth*.55,h=innerHeight*.45
   event(s,'down',1,x,y);event(c,'down',2,w,h)
   for(let i=1;i<=7;i++){
    event(s,'move',1,x,y-5*i);event(c,'move',2,w+8*i,h)
   }
   window.endWallaboutWalk=()=>{event(s,'up',1,x,y-35);event(c,'up',2,w+56,h)}
  })
 }else{
  await p.keyboard.down('w')
  await p.keyboard.down('ArrowRight')
 }
 await tick(470)
 if(wk)await p.evaluate(()=>window.endWallaboutWalk())
 else{await p.keyboard.up('w');await p.keyboard.up('ArrowRight')}
 const after=await view()
 assert(Math.hypot(after[0]-before[0],after[2]-before[2])>.18&&Math.abs(after[3]-before[3])>4,JSON.stringify({before,after}))
}

try{
 await go()
 const checked=await p.evaluate(route=>{
  const {nav,scene,place}=window.bk
  const group=scene.getObjectByName('Wallabout · Brooklyn Navy Yard')
  let meshes=0,triangles=0
  group.traverse(o=>{
   if(!o.geometry)return
   for(const a of Object.values(o.geometry.attributes))if(!a.array.every(Number.isFinite))throw Error(o.name)
   if(o.instanceMatrix&&!o.instanceMatrix.array.every(Number.isFinite))throw Error(o.name)
   meshes++
   triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
  })
  nav.clear()
  place(route[0],route[1],1.72,90,0)
  let moved=0
  const walk=points=>{
   for(const [x,z] of points){
    const dx=x-nav.pos.x,dz=z-nav.pos.z,d=Math.hypot(dx,dz)
    nav.yaw=Math.atan2(dx,-dz)*180/Math.PI
    const n=Math.ceil(d/.185)
    nav.keys.add('KeyW')
    for(let i=0;i<n;i++)nav.step(d/(3.33*n))
    nav.clear()
    if(Math.hypot(nav.pos.x-x,nav.pos.z-z)>.05)throw Error('Walk stopped '+[nav.pos.x,nav.pos.z]+' heading for '+[x,z])
    moved+=d
   }
  }
  const points=route.flatMap((x,i)=>i%2?[]:[[x,route[i+1]]])
  walk(points);walk(points.reverse())
  const outside=moved
  // Walk into the campus from both Steiner streets and the hospital
  // grounds. Both ends of the trailer lot must reach Kent Avenue.
  for(const approach of [
   [[1291,-753],[1292,-773]],
   [[1717,-863],[1698,-863]],
   [[1439,-1342],[1429,-1327]],
   [[1314,-1495],[1282,-1495],[1206,-1724],[1238,-1724]]
  ]){
   for(const [x,z] of approach){
    const landing=nav.nearest(x,z)
    if(!landing||landing[0]!==x||landing[1]!==z)throw Error('Landing shifted '+[x,z])
   }
   place(...approach[0],1.72,90,0)
   walk(approach)
   walk(approach.reverse())
  }
  return {meshes,triangles,moved:outside,access:moved-outside}
 },segment)
 console.log(checked)
 assert(checked.moved>2890&&checked.access>700&&checked.meshes>18&&checked.triangles>10000)
 for(const [width,height] of (wk?[[390,844],[844,390]]:[[1360,840]])){
  await p.setViewportSize({width,height})
  for(const [name,x,z,yaw,pitch,minute,mode] of [
   ['77',1043,-754,311,16,790,'winter'],
   ['Clinton',1100,-762.0,91,1,790,'winter'],
   ['Hospital',1532,-753,78,1,790,'winter'],
   ['Flushing',1704,-783,78,6,790,'winter'],
   ['Kent',1730.78,-1022,324,2,795,'snow'],
   ['Clymer',1387,-1404.1,306,2,1075,'winter'],
   ['Freight',1319,-1495,270,6,840,'winter'],
   ['Trailers',1253,-1580,34,0,840,'winter']
  ]){
   await p.evaluate(([x,z,yaw,pitch,minute,mode])=>{
    window.bk.light.setMinute(minute)
    window.bk.weather.set(mode)
    window.bk.place(x,z,1.72,yaw,pitch)
   },[x,z,yaw,pitch,minute,mode])
   await tick(575)
   const a=await view()
   assert(Math.hypot(a[0]-x,a[2]-z)<.02,name+' '+a)
   if(process.env.CAPTURE)await p.screenshot({path:'tmp/wallabout/'+width+'-'+name+'.jpg',quality:93})
   if(name==='Clinton')await pulse()
  }
  console.log('Walk and turn passed',width,height)
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(t.failed,[])
}finally{await t.end()}
