/** From the repository root, node tests/archway-audit.mjs [chrome|webkit].
 * Dev default. Set APP=http://127.0.0.1:4178 for a local production session.
 * WebKit is desktop simulation, touch capability and DPR 2, not phone hardware.
 */
import {setup} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const baseUrl=process.env.APP||'http://127.0.0.1:5178'
const camera={
 'The Archway':[-414.07,-1360.53,247.19,15],
 'Pearl Street Plaza':[-400.46,-1337.4,-6,14]
}
const near=(a,b,tol=.02)=>assert.ok(Math.abs(a-b)<tol,a+' / '+b)
function probes(link){
 const {nav:n,streets:s,scene,life,hud}=window.bk
 const d=Math.hypot(.3876,.9218),dx=.3876/d,dz=.9218/d
 const w=(u,q)=>[-542.55+(238.53+u)*dx-q*dz,-1565.26+(238.53+u)*dz+q*dx]
 const at=(x,z)=>[(x+542.55)*dx+(z+1565.26)*dz-238.53,-(x+542.55)*dz+(z+1565.26)*dx]
 const arch=scene.getObjectByName('Water Street and Pearl Street')
 const result={batches:0,triangles:0,nonfinite:0,layers:{},obstructions:[],street:0,deck:0,solidAtSpring:0}
 arch.traverseVisible(o=>{
  if(!o.geometry)return
  result.batches++
  const tris=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
  result.triangles+=tris
  const id=o.parent.name||'other'
  result.layers[id]=(result.layers[id]??0)+tris
  for(const a of Object.values(o.geometry.attributes))if(!a.array.every(Number.isFinite))result.nonfinite++
  if(o.instanceMatrix&&!o.instanceMatrix.array.every(Number.isFinite))result.nonfinite++
 })
 const check=(u,q,reference,upper)=>{
  const [x,z]=w(u,q)
  const y=n.floor(x,z,reference)+1.72
  if(!n.fits(x,z,y,true)||!Number.isFinite(y)||upper!==(y>30)){
   if(result.obstructions.length<5)result.obstructions.push({u,q,x,z,y,reference})
  }
 }
 for(let i=-315;i<=315;i++)for(const u of [-.94,0,.94]){
  check(u,i/10,6,false);result.street++
 }
 for(const q of [-17.38,17.38])for(let i=-500;i<=500;i++)for(const offset of [-.95,0,.95]){
  check(i/10,q+offset,38,true);result.deck++
 }
 for(const side of [-1,1]){
  const [x,z]=w(side*7.42,0)
  if(s.solid(x,z,6,.32))result.solidAtSpring++
 }
 const [x,z]=w(0,0)
 result.ground=s.heights.at(x,z)
 result.clearance=[6,11,16.98,18.2,27.84].map(y=>n.fits(x,z,y,false))
 const run=(name,meters,backwards=false)=>{
  n.clear()
  const first=n.view()
  const k=backwards?'KeyS':'KeyW'
  let moved=0,step=0,stop=0,maxRise=0
  n.keys.add(k)
  for(let i=0;i<Math.round(meters/.037);i++){
   const {x,z,y}=n.pos
   n.step(1/90)
   const delta=Math.hypot(n.pos.x-x,n.pos.z-z)
   maxRise=Math.max(maxRise,Math.abs(n.pos.y-y))
   if(delta<.036)stop++
   moved+=delta;step++
  }
  n.clear()
  result[name]={start:at(first.x,first.z),end:at(n.pos.x,n.pos.z),step,moved,stop,maxRise,walk:n.mode==='walk'}
 }
 run('outward',76.0)
 run('return',76.0,true)
 result.link={steps:0,moved:0,miss:0}
 for(const [x,z] of link.slice(1)){
  n.yaw=Math.atan2(x-n.pos.x,n.pos.z-z)*180/Math.PI
  const distance=Math.hypot(x-n.pos.x,z-n.pos.z)
  const steps=Math.ceil(distance/.063)
  n.keys.add('KeyW')
  for(let i=0;i<steps;i++){
   const {x,z}=n.pos
   n.step(distance/(3.33*steps))
   result.link.moved+=Math.hypot(n.pos.x-x,n.pos.z-z)
   result.link.steps++
  }
  n.clear()
  result.link.miss=Math.max(result.link.miss,Math.hypot(n.pos.x-x,n.pos.z-z))
 }
 result.pedestrians=life.all.filter(p=>p.kind<10&&Math.hypot(p.x-x,p.z-z)<30).length
 result.routes=[]
 for(const [i,path] of hud.paths.entries()){
  const fly=i===3
  n.route('Archway check',fly?'fly':'walk',path,false,true)
  const t=n.trail
  let blocked=0,nearest=Infinity,closestAbove=Infinity
  for(let j=0;j<=Math.ceil(t.length);j++){
   n.follow(Math.min(t.length,j),.1)
   const p=n.pos
   const distance=Math.hypot(p.x-x,p.z-z)
   nearest=Math.min(nearest,distance)
   if(distance<60)closestAbove=Math.min(closestAbove,p.y)
   if(s.candidates(p.x,p.z).some(b=>b[0]<=-33930&&b[0]>-34300&&s.touches(b,p.x,p.z,.21)&&p.y>b[2]-.1&&p.y<b[3]+.3))blocked++
  }
  result.routes.push({i,mode:t.mode,samples:Math.ceil(t.length)+1,nearest,blocked,below60m:closestAbove===Infinity?null:closestAbove})
  n.stopTrail()
 }
 n.home()
 return result
}
async function run(wk){
 const engine=wk?'webkit':'chrome'
 const test=await setup({wk,phone:wk,scale:wk?2:1,baseUrl})
 const {go,p,shot,id,tick,view,end,errors,warnings,failed}=test
 const output={engine,baseUrl,viewports:[],errors,warnings,failed}
 const save=()=>fs.writeFileSync('evidence/archway-'+engine+'.json',JSON.stringify(output,null,2)+'\n')
 try{
  output.readyMs=await go()
  await p.waitForFunction(()=>window.bk.life.generation&&window.bk.land.loaded>4)
  const jump=async name=>{
   await id('places','.location')
   await p.locator('#query').fill(name)
   const b=p.locator('#results .place[aria-label="'+name+'"]')
   await b.waitFor({state:'visible',timeout:4700})
   if(wk)await b.tap({timeout:4600});else await b.click({timeout:4600})
   await tick(720)
   const state=await p.evaluate(()=>{
    const {nav:n,hud,chart}=window.bk
    return {...n.view(),label:n.label,title:hud.currentName,district:chart.district(n.pos.x,n.pos.z),fits:n.fits(n.pos.x,n.pos.z,n.pos.y,true)}
   })
   const [x,z,yaw,pitch]=camera[name]
   near(x,state.x);near(z,state.z);near(yaw,state.yaw);near(pitch,state.pitch);near(state.h,1.72)
   assert.equal(state.mode,'walk');assert.equal(state.fits,true);assert.equal(state.label,name)
   return state
  }
  const touch=(e,phase,x,y)=>e.dispatchEvent('pointer'+phase,{pointerType:'touch',pointerId:35,button:0,buttons:phase==='up'?0:1,clientX:x,clientY:y,bubbles:true,isPrimary:true})
  for(const [width,height,key] of (wk?[[390,844,'portrait'],[844,390,'landscape']]:[[1360,840,'desktop']])){
   await p.setViewportSize({width,height});await tick(240)
   const data={width,height,key}
   output.viewports.push(data)
   data.arch=await jump('The Archway')
   await p.waitForFunction(()=>!document.querySelector('#note.show'))
   await tick(230);await shot('archway-'+key+'-entrance');near((await view())[0],camera['The Archway'][0])
   if(!output.probes){
    const link=JSON.parse(fs.readFileSync('tests/fixtures/archway-survey.json','utf8')).mapped_walk
    output.probes=await p.evaluate(probes,link.points)
    console.log(JSON.stringify(output.probes))
    const q=output.probes
    assert.equal(q.nonfinite,0);assert.ok(q.batches>=8)
    assert.deepEqual(q.obstructions,[]);assert.equal(q.solidAtSpring,2)
    assert.deepEqual(q.clearance,[true,true,true,false,false])
    for(const run of [q.outward,q.return]){
     assert.equal(run.walk,true);assert.equal(run.stop,0);assert.ok(run.maxRise<.06);near(run.moved,76,.021)
    }
    near(q.link.moved,link.length,.01);assert.ok(q.link.miss<.01)
    assert.ok(q.routes.every(a=>!a.blocked))
    await tick(350)
    output.culled=await p.evaluate(()=>{
     const a=window.bk.scene.getObjectByName('Water Street and Pearl Street')
     const levels=[]
     a.traverse(v=>{if(v.isLOD)levels.push([v.name,v.getCurrentLevel()])})
     return levels
    })
    assert.ok(output.culled.every(a=>a[1]===1))
    await jump('The Archway')
   }
   const start=await view()
   if(wk){
    const stick=p.locator('#stick')
    const b=await stick.boundingBox()
    assert.ok(b&&b.width>40&&b.height>40)
    await touch(stick,'down',b.x+b.width/2,b.y+b.height*.2)
    await tick(540)
    await touch(stick,'up',b.x+b.width/2,b.y+b.height*.2)
   }else{
    await p.keyboard.down('w');await tick(490);await p.keyboard.up('w')
   }
   const moved=await view()
   data.forward=Math.hypot(moved[0]-start[0],moved[2]-start[2]);assert.ok(data.forward>.28)
   if(wk){
    const canvas=p.locator('body > canvas').first()
    await touch(canvas,'down',.4*width,.43*height)
    await touch(canvas,'move',.64*width,.51*height)
    await touch(canvas,'up',.64*width,.51*height)
   }else{
    await p.mouse.move(.4*width,.43*height);await p.mouse.down();await p.mouse.move(.64*width,.51*height,{steps:6});await p.mouse.up()
   }
   data.turned=(await view())[3]-moved[3];assert.ok(data.turned>12)
   for(const mode of ['fly','orbit','walk']){
    await id(mode);await tick(125);assert.equal(await p.evaluate(()=>window.bk.nav.mode),mode)
   }
   data.plaza=await jump('Pearl Street Plaza')
   await shot('archway-'+key+'-plaza')
   // A straight walk from Pearl Street encounters the tree or post envelope.
   data.toTree=await p.evaluate(()=>{
    const n=window.bk.nav
    n.keys.add('KeyW')
    for(let i=0;i<253;i++)n.step(1/90)
    n.clear()
    return {x:n.pos.x,z:n.pos.z,fits:n.fits(n.pos.x,n.pos.z,n.pos.y,true)}
   })
   assert.ok(data.toTree.fits&&data.toTree.z> -1345.42&&data.toTree.z< -1342.2)
   await jump('The Archway')
   await p.evaluate(()=>{
    const n=window.bk.nav
    n.keys.add('KeyW')
    for(let i=0;i<653;i++)n.step(1/90)
    n.clear();n.turn(0,-6)
   })
   await tick(740)
   await shot('archway-'+key+'-market')
   if(!wk){
    await p.evaluate(()=>window.bk.place(-450.66,-1345.17,1.72,67.19,11));await tick(690);await shot('archway-interior');near((await view())[0],-450.66)
    for(const q of [-17.38,17.38]){
     const pose=await p.evaluate(q=>{
      const r=Math.hypot(.3876,.9218),dx=.3876/r,dz=.9218/r
      window.bk.place(-542.55+218.53*dx-q*dz,-1565.26+218.53*dz+q*dx,1.72,157.194,1.5)
      return window.bk.view()
     },q)
     assert.ok(pose[1]>32);await tick(655)
     await shot('archway-deck-'+(q<0?'pearl':'adams'));near((await view())[0],pose[0])
    }
    await p.evaluate(()=>window.bk.place(-353,-1344,57,267,-18));await tick(810);await shot('archway-aerial');near((await view())[0],-353)
   }
   await test.home();await tick(220)
   assert.equal(await p.evaluate(()=>window.bk.nav.label),'City Point')
   save()
   console.log('passed',engine,width,height)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[])
  output.complete=true
 }finally{
  save();await end()
 }
}
for(const k of process.argv.length>2?process.argv.slice(2):['chrome','webkit'])await run(k==='webkit')
