// Run from the project root. APP can point to the production preview.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {setup} from './browser.mjs'
const survey=JSON.parse(fs.readFileSync('tests/fixtures/concord-survey.json','utf8'))
const reports=[]
for(const wk of [false,true]){
 const tag=wk?'webkit':'chrome'
 const t=await setup({baseUrl:process.env.APP||'http://127.0.0.1:5178',wk,phone:wk,width:wk?390:1360,height:wk?844:840,scale:wk?2:1})
 const {go,p,id,shot,tick,end,errors,failed,warnings}=t
 const report={tag,views:[],errors,warnings,failed,failedReasons:[]}
 p.on('requestfailed',req=>report.failedReasons.push([req.url(),req.failure()?.errorText]))
 const frame=async(name,pose)=>{
  if(pose)await p.evaluate(pose=>window.bk.place(...pose),pose)
  await tick(888)
  await p.waitForFunction(()=>window.bk?.land.active===0)
  await tick(110)
  const state=await p.evaluate(()=>{
   const {scene,nav}=window.bk
   const group=scene.getObjectByName('Bridge Plaza · Concord Street')
   let triangles=0,batches=0,invalid=0
   group.traverseVisible(m=>{
    if(!m.isMesh)return
    batches++;triangles+=(m.count||1)*(m.geometry.index?.count||m.geometry.attributes.position.count)/3
    for(const data of [m.instanceMatrix?.array,m.geometry.attributes.position?.array])if(data&&!data.every(Number.isFinite))invalid++
   })
   const {x,z,h,pitch,yaw,mode}=nav.view()
   return {dimensions:[innerWidth,innerHeight],x,z,h,pitch,yaw,mode,triangles,batches,invalid,
     fits:nav.fits(x,z,nav.pos.y,mode==='walk'),overflow:document.documentElement.scrollWidth>innerWidth}
  })
  assert.equal(state.invalid,0)
  assert(state.fits&&!state.overflow,JSON.stringify(state))
  if(name==='distant')assert(state.triangles<3000&&state.batches===1)
  else assert(state.triangles>10000&&state.triangles<62000&&state.batches<16,JSON.stringify(state))
  report.views.push({name,...state})
  await shot('concord-'+tag+'-'+name)
  return state
 }
 try{
  report.firstFrameMs=await go()
  await tick(650)
  await id('places','.location')
  await p.locator('#query').fill('Bridge Plaza')
  await id('place-0')
  const named=await frame('named')
  assert.equal(named.x,-21.47);assert.equal(named.z,-734.77)
  assert.equal(named.yaw,215);assert.equal(named.pitch,15)
  const point=await p.evaluate(()=>{
   const {cam}=window.bk
   const ray=cam.position.clone().set(-29.87,15.12,-719.56).project(cam)
   return [(1+ray.x)*innerWidth*.5,(1-ray.y)*innerHeight*.5]
  })
  if(wk)await p.touchscreen.tap(...point)
  else await p.mouse.click(...point)
  await tick(165)
  report.identified=await p.locator('#what strong').innerText({timeout:1500})
  assert.match(report.identified,/194 Concord/i)
  await shot('concord-'+tag+'-identify')
  if(wk){
   await p.locator('#what').waitFor({state:'hidden',timeout:6000})
   await p.setViewportSize({width:844,height:390})
   await frame('landscape')
   await id('fly')
   assert.equal(await p.evaluate(()=>window.bk.nav.mode),'fly')
   await id('walk')
   assert.equal(await p.evaluate(()=>window.bk.nav.mode),'walk')
   await p.setViewportSize({width:340,height:700})
   await frame('narrow')
  }else{
   await frame('shutters',[-52,-723.12,1.72,26,8])
   await frame('houses',[-34,-734.2,1.72,212,10])
   await frame('return',[-19,-745,8,242,1])
   await frame('stoops',[-51,-723,1.72,127,14])
  }
  await frame('aerial',[-42,-710,59,0,-63])
  await frame('distant',[-42,-710,273,0,-83])
  report.contacts=await p.evaluate(survey=>{
   const {streets,nav,hud,chart}=window.bk
   const blocks=streets.blocks.filter(b=>survey.lots.some(l=>b[0]===l.bin))
   const misses=[],outside=[]
   for(const {building,bin,eaveM} of survey.lots){
    const b=blocks.find(q=>q[0]===bin&&q[9])
    if(!b){misses.push([building,'shell']);continue}
    const r=b[7][0],i=building===194?4:building===185?6:0,j=(i+r.length-2)%r.length
    const x=(r[i]+r[j])*.5,z=(r[i+1]+r[j+1])*.5+((building%2)?-.42:.42)
    const shell=streets.blockAt(x,z,streets.heights.at(x,z)+1.72,.01)
    const label=chart.lotById.get(bin)
    if(shell?.[0]!==bin||Math.abs(streets.roof(x,z,.01,0)-eaveM)>.31||!label?.startsWith(building+' '))misses.push([building,'front',label])
   }
   for(const {x,z} of survey.cameras)if(!nav.fits(x,z,nav.floor(x,z)+1.72,true))outside.push([x,z])
   let count=0,hits=0
   for(let i=0;i<hud.paths.length;i++){
    nav.route('Concord audit',i===3?'fly':'walk',hud.paths[i],false,true)
    for(let d=0;d<nav.trail.length;d+=.5){
     nav.follow(d,.1);count++
     const {x,y,z}=nav.pos
     if(blocks.some(b=>y<b[3]+.31&&streets.touches(b,x,z,.32)))hits++
    }
    nav.stopTrail()
   }
   return {volumes:blocks.length,footprints:blocks.filter(b=>b[9]).length,misses,outside,samples:count,hits,
    shedRoof:streets.roof(-24,-714,.05,0),mainRoof:streets.roof(-29,-714,.05,0)}
  },survey)
  const c=report.contacts
  assert.equal(c.footprints,8);assert.equal(c.volumes,9)
  assert.equal(c.misses.length+c.outside.length+c.hits,0,JSON.stringify(c))
  assert.equal(c.shedRoof,13.33)
  assert.equal(c.mainRoof,24.25)
  console.log(tag,named.triangles,named.batches,c,errors,warnings,report.failedReasons)
  assert.equal(errors.length+failed.length,0,JSON.stringify([errors,report.failedReasons]))
  reports.push(report)
 }finally{await end()}
}
fs.writeFileSync('evidence/concord-audit.json',JSON.stringify(reports,null,2)+'\n')
