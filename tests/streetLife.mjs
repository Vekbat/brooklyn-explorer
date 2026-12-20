// Real animated arrivals, clearance checks over the complete planned walks,
// and regression views of the winter streets, night fixtures and skyline.
import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
import sharp from 'sharp'
import {readFileSync} from 'node:fs'
const wk=process.argv.includes('wk'),name='streetLife-'+(wk?'webkit-touch':'chrome')
const t=await setup({wk,phone:wk,scale:wk?2:1,reduce:false})
const {p,id,tick}=t
const log={arrivals:[],traffic:[],errors:t.errors,failed:t.failed,shots:[]}
const settle=()=>p.waitForFunction(()=>{const b=window.bk;return b.life.generation&&!b.life.pending&&!b.land.active&&!b.nav.tween&&!b.light.dirty},null,{timeout:20000})
async function shot(label){await settle();await tick(230);await t.shot(name+'-'+label);log.shots.push(label)}
// Observe ordinary arrivals. No clock changes, lane resets or synthetic
// advancement. Face Court Street from the plaza and, on a narrow phone,
// turn left toward the Albee Square roadway outside the opening frame.
async function passing(laneName,turn=0){
 if(turn)await p.evaluate(dx=>window.bk.nav.turn(dx,0),turn)
 const result=await p.evaluate(async laneName=>{
  const {cam,nav,traffic}=window.bk
  const lane=traffic.localLanes.find(l=>l.data.name===laneName)
  const first=new Map(),start=performance.now(),v=cam.position.clone()
  let travel=0,peak=0
  do{
   await new Promise(requestAnimationFrame)
   if(!traffic.enabled||!traffic.group.visible)continue
   let visible=0
   for(const car of lane.cars){
    if(car.s<0)continue
    const m=traffic.meshes[car.kind],pt={}
    if(!m?.visible)continue
    lane.point(car.s,pt)
    for(let j=0;j<m.count;j++){
     v.fromArray(m.instanceMatrix.array,16*j+12)
     if(Math.hypot(pt.x-v.x,pt.z-v.z)>.003)continue
     v.y+=1
     if(v.distanceTo(cam.position)>105)continue
     v.project(cam)
     if(Math.abs(v.x)>=.99||Math.abs(v.y)>=.99||v.z<0||v.z>=1)continue
     visible++
     if(!first.has(car))first.set(car,car.s)
     travel=Math.max(travel,car.s-first.get(car))
    }
   }
   peak=Math.max(peak,visible)
  }while(travel<2&&performance.now()-start<10000)
  return {place:nav.label,laneName,peak,travel}
 },laneName)
 log.traffic.push(result)
 assert(result.peak>0&&result.travel>=2,JSON.stringify(result))
 await t.shot(name+'-passing-'+log.traffic.length)
 // After observing the live arrival, separately simulate two minutes at
 // the desktop sightline. A too-wide entry guard can strand the entire
 // fleet offscreen once the first group of cars has passed the camera.
 if(!wk){
  result.flow=await p.evaluate(laneName=>{
   const {traffic,cam,life,streets}=window.bk
   const tr=new traffic.constructor(life,streets)
   tr.camera=cam.clone();tr.enabled=true
   const lane=tr.localLanes.find(l=>l.data.name===laneName)
   const {x,y,z}=cam.position,previous=new Map()
   let gap=Infinity,arrivals=0
   for(let i=0;i<2400;i++){
    tr.update(x,z,y,.05)
    let ahead=Infinity
    for(const car of lane.cars){
     if(car.s<0)continue
     if(i>=1200&&previous.get(car)>car.s)arrivals++
     previous.set(car,car.s)
     gap=Math.min(gap,ahead-car.s);ahead=car.s
    }
   }
   return {gap,arrivals}
  },laneName)
  assert(result.flow.arrivals>1&&result.flow.gap>=7.399,JSON.stringify(result))
 }
 if(turn)await p.evaluate(dx=>window.bk.nav.turn(-dx,0),turn)
}
// A shader can compile yet never enter the instanced-car lighting branch.
// Count lit pixels in the road crop, clear of the HUD and distant windows.
async function lenses(label,red){
 const {data,info:{width,height,channels}}=await sharp('evidence/'+name+'-'+label+'.jpg').raw().toBuffer({resolveWithObject:true})
 let pixels=0
 for(let y=Math.ceil(height*.45);y<height*.58;y++)for(let x=Math.ceil(width*.15);x<width*.85;x++){
  const i=channels*(x+width*y),r=data[i],g=data[i+1],b=data[i+2]
  if(red?r>178&&g<65&&b<65:r>197&&g>175&&b>130)pixels++
 }
 assert(pixels>12,label+' missing visible lamps: '+pixels)
 return pixels
}
async function visit(title,label){
 await id('places','.location')
 await p.locator('#query').fill(title)
 const row=p.locator('#results .place[aria-label="'+title+'"]').first()
 if(wk)await row.tap();else await row.click()
 await p.waitForFunction(title=>window.bk.nav.label===title&&!!window.bk.nav.tween,title,{timeout:5000})
 await settle()
 const stats=await p.evaluate(()=>{
  const {life:l,nav:n,cam}=window.bk
  const v=n.pos.clone()
  const people=l.meshes.slice(0,10)
  let visible=0,total=0,closest=1e5
  for(const m of people)for(let j=0;j<m.count;j++){
   const a=m.instanceMatrix.array
   v.fromArray(a,j*16+12);v.y+=1
   const d=v.distanceTo(n.pos)
   closest=Math.min(d,closest);total++
   v.project(cam)
   if(d<50&&Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z<1&&v.z>0)visible++
  }
  return {title:n.label,visible,total,closest,walking:l.walkers.length,altitude:n.pos.y,selectedAt:l.lastH,mode:n.mode}
 })
 log.arrivals.push(stats)
 assert(stats.mode==='walk'&&Math.abs(stats.altitude-stats.selectedAt)<.001,JSON.stringify(stats))
 assert(stats.visible>=2&&stats.walking>0&&stats.closest>2,JSON.stringify(stats))
 assert(stats.total<=(wk?12:28))
 await shot(label)
}
const motion=()=>p.evaluate(()=>{
 const {life,scene,light}=window.bk
 const wheel=scene.getObjectByName('Jane’s Carousel · turntable')
 const first=life.walkers[0]
 return {angle:wheel.rotation.y,sky:light.uniforms.uTime.value,person:first?[...first.mesh.instanceMatrix.array.slice(first.index*16,first.index*16+16)]:null}
})
try{
 await t.go();await settle();await shot('opening')
 await passing('Albee Square northbound',wk?-39:0)
 const bike=JSON.parse(readFileSync('data/traffic.json')).bikeConflicts
 log.audit=await p.evaluate(bike=>{
  const {life,light,streets,scene,street,traffic}=window.bk
  const data=light.uniforms.lampMap.value.image,road=light.uniforms.paintable.value.image.data
  const lanterns=street.palette.lanterns
  if(data.width!==3392||data.height!==2880||data.data.byteLength!==3392*2880)throw Error('Expected one 3392 × 2880 R8 map')
  const intensity=(x,z)=>data.data[Math.floor((z+3968)/2)*data.width+Math.floor((x+2304)/2)]
  if(road.byteLength!==4096*2048*4)throw Error('Expected four R8 road pages')
  const roadAt=(x,z)=>{
   if(x>=2688&&x<4480&&z>=-4224&&z< -128)
    return road[(3*2048+Math.floor(x-2688))*4096+Math.floor(z+4224)]
   if(x>=1152&&x<2688&&z>=-4224&&z< -3968)
    return road[(3*2048+1792+Math.floor(z+4224))*4096+Math.floor(x-1152)]
   const north=x>=640&&x<2688&&z>=-3968&&z< -128
   const east=x>=1408&&x<2688&&z>=-128&&z<1664
   const layer=east?(x<2464?0:2):north?2:z< -256?0:1
   const u=Math.floor(east?(layer===0?x-1408+3000:x-2464+3841):north?z+3968:x+2304)
   const v=Math.floor(east?z+128:north?x-640:z+(layer?257:2303))
   if(u<0||u>=4096||v<0||v>=2048)throw Error('Outside street data at '+x+','+z)
   return road[(layer*2048+v)*4096+u]
  }
  const areas=[[-14,106,40],[-1192,-774,100],[631,-88,36],[-617,-222,32],[-621,-772,192]]
  const pools=areas.map(([x,z,r])=>lanterns.filter(([a,b])=>Math.hypot(a-x,b-z)<r&&intensity(a,b)>162).length)
  const necklace=['Manhattan','Brooklyn'].map(bridge=>scene.getObjectByName(bridge+' Bridge · necklace').geometry.attributes.position.count)
  let samples=0,walks=0,cabs=0,parked=0
  for(const a of life.all){
   if(a.kind>=10){
    if(bike.some(([x,z])=>a.x===x&&a.z===z))throw Error('Bike lane blocked')
    if(a.kind===10)cabs++
    parked++
   }
   const w=a.walk
   if(!w)continue
   walks++
   for(let s=-w.reach;s<=w.reach;s+=.5){
    const x=a.x+s*Math.sin(w.angle),z=a.z+s*Math.cos(w.angle)
    if(roadAt(x,z)>61||streets.solid(x,z,undefined,.58)||streets.heights.at(x,z)<=.14)
     throw Error('Blocked path '+x+','+z)
    samples++
   }
  }
  // Cross-check both edges of each new compact lane against the runtime
  // roadbed and collision data, including the Plymouth Street turn.
  let roadSamples=0
  for(const lane of traffic.localLanes){
   const a={},b={},pt={}
   for(let s=0;s<=lane.length;s+=.25){
    lane.point(s,pt);lane.point(s-1.15,a);lane.point(s+1.15,b)
    const yaw=Math.atan2(b.x-a.x,b.z-a.z)
    for(const d of [-1.02,1.02]){
     const x=pt.x+d*Math.cos(yaw),z=pt.z-d*Math.sin(yaw)
     if(roadAt(x,z)<140||streets.solid(x,z,streets.heights.at(x,z)+1,0))
      throw Error('Off road on '+lane.data.name+' at '+x+','+z)
     roadSamples++
    }
   }
  }
  return {pools,necklace,lanterns:lanterns.length,walks,samples,cabs,parked,roadSamples}
 },bike)
 assert(log.audit.walks>1000&&log.audit.cabs>0&&log.audit.cabs<log.audit.parked/10,JSON.stringify(log.audit))
 assert(log.audit.pools.every(n=>n>0)&&log.audit.necklace.every(n=>n>36),JSON.stringify(log.audit))
 assert(log.audit.roadSamples>5900)
 await visit('Fort Greene Park','park')
 await visit('Borough Hall','hall')
 await passing('Court Street southbound',81)
 if(wk)await p.setViewportSize({width:844,height:390})
 await visit('DUMBO','dumbo')
 await passing('Plymouth → Washington')
 await visit('Jane’s Carousel','carousel')
 const a=await motion();await tick(440);const b=await motion()
 assert(a.person&&b.person&&a.angle!==b.angle&&a.sky!==b.sky)
 assert.notDeepEqual(a.person,b.person)
 await id('help')
 const paused=await motion();await tick(300);assert.deepEqual(await motion(),paused)
 await id('close')
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForFunction(()=>window.bk.nav.reduced&&!window.bk.traffic.enabled)
 const still=await motion();await tick(440);assert.deepEqual(await motion(),still)
 await id('daylight','.tools ')
 await p.locator('#sunlight').focus();await p.keyboard.press('End')
 await p.waitForFunction(()=>window.bk.light.minute===1110)
 await id('closeSun');await shot('carousel-night')
 if(wk)await p.setViewportSize({width:390,height:844})
 for(const [title,label] of [['The Promenade','promenade-night'],['City Point','city-night'],['Fort Greene Park','park-night'],['Borough Hall','hall-night'],['DUMBO','dumbo-night']]){
  await p.evaluate(title=>{const {nav,hud}=window.bk;nav.jump(hud.places.find(q=>q.title===title).point,title,true)},title)
  await shot(label)
 }
 assert(await p.evaluate(wk=>{const b=window.bk;return b.light.uniforms.uNight.value===1&&b.light.uniforms.shadeOn.value===0&&!!b.optic.bloom===!wk},wk))
 await p.evaluate(()=>{
  const b=window.bk
  b.place(13,117,1.72,168,-7)
  const tr=b.traffic
  tr.enabled=true;tr.seconds=0;tr.lanes=new tr.constructor(b.life,b.streets).lanes
  for(let i=0;i<315;i++)tr.update(b.cam.position.x,b.cam.position.z,b.cam.position.y,1/30)
  b.nav.paused=true
 })
 await shot('traffic-night')
 assert(await p.evaluate(()=>window.bk.traffic.count>0))
 log.tailPixels=await lenses('traffic-night',true)
 await p.evaluate(()=>window.bk.place(10.37,131,1.72,32,-7))
 await shot('headlights')
 log.headPixels=await lenses('headlights',false)
 await p.evaluate(()=>{
  const b=window.bk
  b.nav.paused=false;b.hud.setTime(790);b.place(-120,133,900,115,-12)
 })
 await shot('inland')
 assert.equal(await p.evaluate(()=>window.bk.cam.position.y),500)
 await p.evaluate(()=>window.bk.place(-915.28,-1407.46,1.72,316.2,35))
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.waitForFunction(()=>!window.bk.nav.reduced)
 const flag=()=>p.evaluate(()=>window.bk.scene.getObjectByName('Brooklyn Bridge masonry and decks').material.uniforms.flagPhase.value)
 const before=await flag();await shot('flag')
 assert((await flag())>before)
 await p.evaluate(()=>{const b=window.bk;b.hud.setTime(1020);b.place(-1300,-1260,68,20,-8)})
 await shot('blue-hour')
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
 log.ok=true;console.log(name,log.audit,log.arrivals.map(q=>[q.title,q.visible,q.walking]))
}catch(e){log.problem=String(e);await t.shot(name+'-failure');throw e}
finally{report(name,log);await t.end()}
