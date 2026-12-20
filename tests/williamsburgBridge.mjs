// Run with APP pointing to the built viewer or Vite. Add wk for emulated touch.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {setup} from './browser.mjs'

const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,scale:wk?2:1,baseUrl:process.env.APP||'http://127.0.0.1:5178'})
const {p,tick,id}=t
try{
 await t.go()
 const summary=await p.evaluate(()=>{
  const {nav,place,streets,scene,chart,bridgeFloor}=window.bk
  const group=scene.getObjectByName('Williamsburg Bridge · Marcy Av')
  let draws=0,triangles=0,checks=0
  group.traverse(o=>{
   if(!o.geometry)return
   for(const attr of [...Object.values(o.geometry.attributes),o.instanceMatrix,o.instanceColor]){
    if(attr&&!attr.array.every(Number.isFinite))throw Error('Non-finite attribute in '+o.name)
   }
   draws++
   if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
  })
  const line=(x,z,slope)=>(u,d)=>[x+(u-slope*d)/Math.hypot(1,slope),z+(slope*u+d)/Math.hypot(1,slope)]
  const bridge=line(1144,-2416.7,.3986),el=line(2120,-1937,.4475)
  // Sample actual street-centre crossings at eye height, then run the walk
  // movement code in both directions to catch step and sliding failures.
  function walk(from,to){
   const dx=to[0]-from[0],dz=to[1]-from[1],length=Math.hypot(dx,dz),steps=Math.ceil(length/.225)
   nav.clear()
   place(...from,1.72,Math.atan2(dx,-dz)*180/Math.PI,0)
   nav.keys.add('KeyW')
   for(let i=1;i<=steps;i++){
    nav.step(length/(steps*3.33))
    if(Math.hypot(nav.pos.x-from[0]-dx*i/steps,nav.pos.z-from[1]-dz*i/steps)>.04)
     throw Error('Blocked street at '+[nav.pos.x,nav.pos.z,from,to])
    checks++
   }
   nav.clear()
  }
  for(const [axis,stations] of [[bridge,[143.2,289.9,395.4,538.2,681.2]],[el,[-125.38,0]]]){
   for(const u of stations){
    const a=axis(u,-28),b=axis(u,28)
    walk(a,b);walk(b,a)
   }
  }
  walk([1820.86,-2135.66],[1837.92,-2123.77])
  walk(el(-105,1.4),el(18,1.4))
  const blocked=(p,y)=>{
   if(!streets.solid(...p,y,.16))throw Error('Missing solid '+[...p,y])
  }
  for(const [u,y] of [[143.2,33.4],[289.9,28.6],[395.4,25.5],[538.2,21.78],[681.2,18.1]]){
   blocked(bridge(u,11),y)
   if(bridgeFloor(...bridge(u,11))!=null)throw Error('Unexpected bridge walk')
  }
  blocked(bridge(267,-16),16)
  blocked(bridge(88+4.5,6.75),14)
  blocked(bridge(197,0),20)
  blocked(el(-29,7),15)
  blocked(el(0,1.4),19.7)
  blocked([1907,-2085.7],22.94)
  const entries=chart.candidates.filter(c=>c.name==='Marcy Av'&&c.lines==='M J Z')
  for(const {x,z} of entries)if(!nav.fits(x,z,nav.floor(x,z)+1.72,true))throw Error('Blocked Marcy Av view')
  const observed=[[2033.89,-1964.11],[2042.67,-1979.6],[2098.28,-1935.6],[2104.63,-1952.05],
   [2136.31,-1921.72],[2141.85,-1935.89]]
  for(const {x,z,yaw} of entries){
   const a=yaw*Math.PI/180,u=x+4.9*Math.sin(a),v=z-4.9*Math.cos(a)
   const i=observed.findIndex(([east,south])=>Math.hypot(u-east,v-south)<3)
   if(i<0)throw Error('Entrance outside observed location '+[u,v])
   observed.splice(i,1)
   blocked([u,v],nav.floor(u,v)+1.72)
  }
  for(const [x,z] of [[2108.53,-1921.06],[2121.28,-1951.27]])blocked([x,z],nav.floor(x,z)+1.72)
  return {draws,triangles,checks,entrances:entries.length,
   lamps:group.getObjectByName('Williamsburg · necklace lights').geometry.attributes.position.count}
 })
 console.log(summary)
 assert(summary.draws<=30&&summary.triangles<190000&&summary.lamps>120)
 assert.equal(summary.entrances,6)
 const settle=async()=>{
  await p.waitForFunction(()=>!window.bk.land.active&&!window.bk.nav.tween&&!window.bk.light.dirty)
  await tick(220)
  const health=await p.evaluate(()=>{
   const {renderer,nav}=window.bk,gl=renderer.getContext(),{x,y,z}=nav.pos
   return [gl.getError(),gl.isContextLost(),nav.mode,nav.fits(x,z,y,true)]
  })
  assert.deepEqual(health,[0,false,'walk',true])
 }
 const capture=async name=>{
  if(!process.env.CAPTURE)return
  mkdirSync('tmp/wburg-bridge',{recursive:true})
  await p.screenshot({path:'tmp/wburg-bridge/'+p.viewportSize().width+'-'+name+'.jpg',quality:93})
 }
 for(const [width,height] of wk?[[390,844],[844,390]]:[[1360,840]]){
  await p.setViewportSize({width,height})
  for(const [query,title] of [['Williamsburg Bridge','Williamsburg Bridge'],['Marcy Av','Marcy Av Station']]){
   await id('places','.location')
   await p.locator('#query').fill(query)
   const item=p.locator('#results .place[aria-label="'+title+'"]')
   if(wk)await item.tap({timeout:6500});else await item.click({timeout:6500})
   await settle()
   assert.equal(await p.evaluate(()=>window.bk.nav.label),title)
   await capture(title.replaceAll(' ','-'))
   if(title==='Williamsburg Bridge'){
    for(const [time,weather] of [[1090,'winter'],[790,'fog'],[790,'snow'],[790,'winter']]){
     await p.evaluate(([time,weather])=>{
      window.bk.light.setMinute(time)
      window.bk.weather.set(weather)
     },[time,weather])
     await settle()
     await capture(weather+'-'+time)
    }
   }
  }
  console.log('Place selection, weather and night passed',width,height)
 }
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
}finally{await t.end()}
