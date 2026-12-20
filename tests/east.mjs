// Regress the former gaps and board through real HUD controls in both orientations.
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'
const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,width:wk?380:1360,height:wk?580:840})
const {p,id}=t
try{
 await t.go()
 const sample=await p.evaluate(()=>{
  const {nav:n,hud,chart,land}=window.bk
  const tiles=new Set(land.sections.map(s=>s.key))
  const ctx=document.createElement('canvas').getContext('2d')
  for(const [x,z] of [[1210,-1620],[1281,-769],[1065,-959]]){
   if(!n.fits(x,z,n.floor(x,z)+1.72,true)||!ctx.isPointInPath(chart.border,x,z,'evenodd'))
    throw Error('Outdoor access '+[x,z])
  }
  // Cross from the last Yard waypoint to the existing Kent Avenue walk.
  for(let i=0;i<=80;i++){
   const x=1335+i*.1,z=-1473
   if(!n.validLand(x,z)||!n.fits(x,z,n.streets.heights.at(x,z)+1.65,true))
    throw Error('Kent Gate sidewalk interrupted '+x)
  }
  // Exercise manual movement without route following or nearest-point snaps.
  // Leave the painted circuit for the apron, then cross the entire freight lot.
  for(const path of [[[1065,-943],[1065,-959],[1084,-959]],
                     [[1314,-1495],[1282,-1495],[1206,-1724],[1238,-1724]]]){
   for(const points of [path,[...path].reverse()]){
    const [x,z]=points[0]
    n.jump({mode:'walk',x,z,h:1.72,yaw:0,pitch:0},'',true)
    n.keys.add('KeyW')
    for(const [a,b] of points.slice(1)){
     const dx=a-n.pos.x,dz=b-n.pos.z,d=Math.hypot(dx,dz),steps=Math.ceil(d/.16)
     n.yaw=Math.atan2(dx,-dz)*180/Math.PI
     for(let i=0;i<steps;i++)n.movement(d/(steps*3.33*n.speed))
     if(Math.hypot(n.pos.x-a,n.pos.z-b)>.01)throw Error('Free walk stopped '+[n.pos.x,n.pos.z,a,b])
    }
    n.keys.delete('KeyW')
   }
  }
  let navy=0,count=0
  for(const [k,path] of hud.paths.entries()){
   if(k<6)continue
   for(const rev of [false,true]){
    n.route('Expansion','walk',path,rev,true)
    let prev
    const steps=Math.ceil(n.trail.length/.2)
    for(let j=0;j<=steps;j++){
     const d=n.trail.length*j/steps,[x,z]=n.sampleTrail(d)
     n.follow(d,.05)
     const key=Math.floor((x+128)/256)+'_'+Math.floor((z+128)/256)
     if(!n.playing||!n.fits(x,z,n.pos.y,true)||Math.hypot(n.pos.x-x,n.pos.z-z)>.001||
        !tiles.has(key)||Math.abs(n.pos.y-prev)>.16)throw Error('Walk interrupted '+[k,d,x,z,key])
     if(k===8&&x>155&&x<202&&z> -1280&&z< -1150&&chart.district(x,z)==='Vinegar Hill'){
      if(!ctx.isPointInPath(chart.border,x,z,'evenodd'))throw Error('Open seam at Navy Street')
      navy++
     }
     prev=n.pos.y
     count++
    }
    n.stopTrail()
   }
  }
  n.home()
  return {navy,count}
 })
 assert(sample.navy>300&&sample.count>74000,JSON.stringify(sample))
 console.log('Route samples',sample)
 for(const [w,h] of wk?[[380,580],[580,380]]:[[1360,840]]){
  await p.setViewportSize({width:w,height:h})
  for(const title of ['Container yard','Kent freight lot']){
   await id('places','.location')
   await p.locator('#query').fill(title)
   await id('place-0','#results ')
   await p.waitForFunction(title=>window.bk.nav.label===title&&!window.bk.nav.tween,title)
   assert(await p.evaluate(()=>{
    const n=window.bk.nav,{x,y,z}=n.pos
    return n.mode==='walk'&&n.fits(x,z,y,true)
   }))
  }
  await id('places','.location')
  await p.locator('#query').fill('Yard shuttle')
  await id('place-0','#results ')
  await id('board-shuttle','#boarding ')
  await p.waitForFunction(()=>window.bk.nav.ride==='shuttle')
  const start=await t.view()
  await id('rideSpeed','#ride ')
  await t.tick(400)
  const current=await t.view()
  assert(Math.hypot(start[0]-current[0],start[2]-current[2])>.1)
  if(w>=h){
   await p.evaluate(()=>{
    const {nav:n}=window.bk,r=n.rides,s=r.shuttle
    const start=n.pos.clone(),t=s.length/6.4,steps=Math.ceil(t/.066)
    // A sloped test surface exposes both the axle samples and shadow extents.
    const contacts=[]
    s.pose({heights:{at:(x,z)=>{contacts.push([x,z]);return .06*x+.03*z}}},0,0,1,0)
    const {x:sx,z:sz}=s.body.scale
    for(const [i,[x,z]] of contacts.slice(0,4).entries()){
     if(Math.abs(x-(i<2?3.84:-3.367)*sx)>.001||Math.abs(Math.abs(z)-1.046*sz)>.001)
      throw Error('Shuttle axle contact')
    }
    const a=s.shade.geometry.getAttribute('position')
    if(Math.abs(Math.abs(a.getX(0))-7.3*sx)>.001||Math.abs(Math.abs(a.getZ(0))-2.35*sz)>.001||
       Math.abs(a.getY(0)-.06*a.getX(0)-.03*a.getZ(0)-.053)>.001)throw Error('Shuttle shadow on grade')
    r.rate=1
    for(let i=0;i<steps;i++){
     const prev=n.pos.clone()
     r.update(t/steps);r.follow()
     const {x,y,z}=n.pos
     if(n.pos.distanceTo(prev)>2||!n.fits(x,z,y,true))throw Error('Shuttle obstruction '+[x,y,z])
    }
    if(start.distanceTo(n.pos)>.001)throw Error('Open shuttle loop')
   })
  }
  await id('leave','#ride ')
  assert(await p.evaluate(()=>{
   const n=window.bk.nav,{x,y,z}=n.pos
   return !n.ride&&n.mode==='walk'&&n.fits(x,z,y,true)&&window.bk.chart.district(x,z)==='Brooklyn Navy Yard'
  }))
  await id('map',wk?'.mapIcon':'.mini')
  await p.waitForFunction(()=>window.bk.chart.spots.some(s=>s.to.title==='Brooklyn Navy Yard'))
  await t.shot('east-map-'+w)
  await id('close','#panel ')
  console.log('Passed',w,h,'shuttle and map')
 }
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
}finally{await t.end()}
