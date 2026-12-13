// Local, repeatable view and route checks against the integrated explorer.
import {setup} from './browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const survey=JSON.parse(fs.readFileSync('data/vinegar.json','utf8'))
const baseUrl=process.env.APP||'http://127.0.0.1:5178'
const pose=[157.3,-1383.82,1.72,128,13]
const audit=[]
for(const wk of [false,true]){
 const t=await setup({baseUrl,wk,phone:wk,width:wk?390:1360,height:wk?844:840,scale:wk?2:1})
 const {go,p,tick,id,shot,end,failed,warnings,errors}=t
 const engine=wk?'webkit':'chrome'
 const proof={engine,failed,warnings,errors,views:[]}
 const reasons=[]
 p.on('requestfailed',r=>reasons.push([r.url(),r.failure()?.errorText]))
 const frame=async (name,position)=>{
  if(position)await p.evaluate(q=>window.bk.place(...q),position)
  await tick(880)
  const obs=await p.evaluate(()=>{
   const {scene,nav}=window.bk
   const group=scene.getObjectByName('Vinegar Hill · Hudson Avenue')
   let tris=0,calls=0
   group.traverseVisible(m=>{
    if(!m.isMesh)return
    calls++
    tris+=(m.count||1)*(m.geometry.index?.count||m.geometry.attributes.position.count)/3
   })
   const {x,z,yaw,h,pitch,mode}=nav.view()
   return {size:[innerWidth,innerHeight],x,z,yaw,h,pitch,mode,tris,calls,
    fits:nav.fits(x,z,nav.pos.y,mode==='walk'),fitsWidth:document.documentElement.scrollWidth<=innerWidth}
  })
  assert(obs.fits&&obs.fitsWidth,'view blocked or page overflow '+name)
  if(name.endsWith('far'))assert(obs.tris<4000&&obs.calls<=2)
  else if(!name.endsWith('flight'))assert(obs.tris<76000&&obs.tris>20000&&obs.calls<17)
  proof.views.push({name,...obs})
  await shot('vinegar-'+engine+'-'+name)
 }
 try{
  proof.ready=await go();await tick(850)
  await id('places','.location')
  await p.locator('#query').fill('Vinegar Hill')
  await id('place-0')
  await frame('named')
  if(wk)await frame('portrait',pose)
  else await frame('street',pose)
  const target=await p.evaluate(()=>{
   const {cam}=window.bk,q=cam.position.clone().set(168.418,14.325,-1373.4).project(cam)
   return [(1+q.x)*innerWidth*.5,(1-q.y)*innerHeight*.5]
  })
  if(wk)await p.touchscreen.tap(...target)
  else await p.mouse.click(...target)
  await tick(180)
  proof.identified=await p.locator('#what strong').innerText({timeout:1400})
  assert.match(proof.identified,/53 Hudson/i)
  await shot('vinegar-'+engine+'-identify')
  if(wk){
   await p.setViewportSize({width:844,height:390})
   await frame('landscape',pose)
   await id('fly')
   assert.equal(await p.evaluate(()=>window.bk.nav.mode),'fly')
   await id('walk')
   assert.equal(await p.evaluate(()=>window.bk.nav.mode),'walk')
   await p.setViewportSize({width:340,height:700})
   await frame('narrow',pose)
  }
  await frame('flight',[112,-1320,72,43,-36])
  await frame('far',[164,-1350,252,345,-84])
  proof.geometry=await p.evaluate(survey=>{
   const {streets,nav,hud,scene}=window.bk
   const group=scene.getObjectByName('Vinegar Hill · Hudson Avenue')
   const volumes=streets.blocks.filter(b=>survey.some(s=>s.bin===b[0]))
   const floors=volumes.filter(b=>b[9])
   let invalid=0,misses=[],hit=[],roofMisses=[]
   group.traverse(m=>{
    if(!m.isMesh)return
    for(const a of [m.geometry.attributes.position.array,m.instanceMatrix?.array].filter(Boolean))
     for(const v of a)if(!Number.isFinite(v))invalid++
   })
   for(const s of survey){
    const x=(s.origin[0]+s.end[0])/2,z=(s.origin[1]+s.end[1])/2
    const sign=s.number%2?1:-1
    const id=streets.blockAt(x+sign*.4,z,streets.heights.at(x,z)+1.72,0)?.[0]
    if(id!==s.bin)misses.push(s.number)
    else hit.push(s.number)
    const top=streets.roof(x+sign*.5,z,.02,0)
    if(Math.abs(top-Math.max(...s.parts[0].run.slice(2)))>.1)roofMisses.push([s.number,top])
   }
   const shots=hud.places.filter(({point:{x,z}})=>Math.hypot(162-x,-1370-z)<66)
   const blocked=shots.filter(({point})=>!nav.fits(point.x,point.z,nav.floor(point.x,point.z)+point.h,point.mode==='walk'))
   const paths=[]
   for(let i=0;i<hud.paths.length;i++){
    nav.route('Vinegar audit',i===3?'fly':'walk',hud.paths[i],false,true)
    let steps=0,contacts=0,minGap=Infinity
    for(let dist=0;dist<nav.trail.length;dist+=.5){
     nav.follow(dist,.1);steps++
     const {x,y,z}=nav.pos
     if(volumes.some(b=>y<=b[3]+.31&&streets.touches(b,x,z,.32)))contacts++
     minGap=Math.min(minGap,Math.hypot(x-162,z+1370))
    }
    nav.stopTrail()
    paths.push({steps,contacts,minGap:Math.round(minGap)})
   }
   return {invalid,misses,hit,roofMisses,ground:floors.length,parts:volumes.length,shots:shots.map(s=>s.title),blocked:blocked.map(s=>s.title),paths}
  },survey)
  const g=proof.geometry
  assert.equal(g.invalid+g.misses.length+g.roofMisses.length+g.blocked.length,0,JSON.stringify(g))
  assert.equal(g.ground,9)
  assert(g.paths.length>=4&&g.paths.every(q=>q.contacts===0))
  assert.equal(errors.length,0,JSON.stringify(errors))
  proof.reasons=reasons
  console.log(engine,proof.identified,proof.views.map(v=>[v.name,v.tris,v.calls]),g,errors,reasons)
  audit.push(proof)
 }finally{await end()}
}
fs.writeFileSync('evidence/vinegar-audit.json',JSON.stringify(audit,null,2)+'\n')
