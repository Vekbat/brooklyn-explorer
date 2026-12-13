// Integrated Cadman Plaza desktop and touch checks. Run scripts/civic.py --verify
// to include independent Shapely containment and alignment checks of these rows.
import {setup} from './browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'

const ids=new Set([3000242,3001937,3335928,3335882])
const roots=JSON.parse(inflateSync(readFileSync('public/world/buildings.bin'))).filter(b=>ids.has(b[0])&&b[9])
assert.equal(roots.length,4)
const captures=[
 ['post','Brooklyn General Post Office',[-619,-421,1.72,50,17]],
 ['park','Cadman Plaza Park',[-621,-772,1.72,333,4]],
 ['memorial','',[-645,-777,1.72,2,5]],
 ['main-roof','',[-643,-397,102,42,-31]],
 ['pierrepont','',[-605,-390,96,294,-10]],
 ['clark','',[-827,-703,1.72,324,18]],
 ['station','',[-882.16,-723.24,1.72,20.05,4]],
 ['park-roof','',[-648,-691,57,1,-22]],
 ['clark-roof','',[-762,-681,85,306,-18]],
 ['gate','',[-554,-440.74,1.72,2.3,22]]
]
const log=[]
for(const mobile of [false,true]){
 const ui=await setup({wk:mobile,phone:mobile,scale:mobile?2:1,baseUrl:process.env.APP||'http://127.0.0.1:5178'})
 try{
  await ui.go()
  const {p}=ui
  const outcome=await p.evaluate(ids=>{
   const {scene,streets,nav,place}=window.bk
   const group=scene.getObjectByName('Cadman Plaza and Clark Street')
   const buffers=new Set(),layers=[]
   const rows=streets.blocks.filter(r=>ids.includes(r[0]))
   for(const lod of group.children){
    let calls=0,faces=0,bytes=0
    lod.traverse(mesh=>{
     if(!mesh.isMesh)return
     calls++
     faces+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3*(mesh.count??1)
     for(const attr of [...Object.values(mesh.geometry.attributes),mesh.geometry.index,mesh.instanceMatrix,mesh.instanceColor]){
      if(!attr||buffers.has(attr.array.buffer))continue
      if(!attr.array.every(Number.isFinite))throw Error(mesh.name+' non-finite')
      bytes+=attr.array.byteLength;buffers.add(attr.array.buffer)
     }
    })
    layers.push({name:lod.name,calls,faces,bytes,range:lod.levels[1].distance})
   }
   function path(name,x,z,yaw,length){
    place(x,z,1.72,yaw,0)
    const n=Math.ceil(length/.095),dt=length/(n*3.33),start=nav.pos.clone()
    let rise=0,eye=0,invalid=0,error=0
    for(const key of ['KeyW','KeyS']){
     const origin=nav.pos.clone()
     nav.keys.add(key)
     for(let i=0;i<n;i++){
      const y=nav.pos.y
      nav.step(dt)
      rise=Math.max(rise,Math.abs(nav.pos.y-y))
      if(!nav.fits(nav.pos.x,nav.pos.z,nav.pos.y,true))invalid++
      eye=Math.max(eye,Math.abs(nav.h-1.72))
     }
     nav.keys.delete(key)
     error=Math.max(error,Math.abs(Math.hypot(nav.pos.x-origin.x,nav.pos.z-origin.z)-length))
    }
    nav.step(.001)
    return {name,length,samples:n*2,largestStep:rise,eyeError:eye,invalid,error,returnError:start.distanceTo(nav.pos)}
   }
   const walks=[
    path('Synthetic field to memorial',-645,-757,0,54),
    path('East walk',-624.73,-703,2.8,85),
    path('West walk',-666.72,-704,357.7,84),
    path('Post Office west walk',-591.8,-465.28,2.3,90),
    path('Clark Street frontage',-903.48,-741.74,110.05,46)
   ]
   return {rows,layers,walks,summary:{
    layers:layers.length,triangles:layers.reduce((s,a)=>s+a.faces,0),calls:layers.reduce((s,a)=>s+a.calls,0),
    bytes:layers.reduce((s,a)=>s+a.bytes,0),walkSamples:walks.reduce((s,a)=>s+a.samples,0),
    maxDisplayStep:Math.max(...walks.map(a=>a.largestStep))
   }}
  },[...ids])
  console.log(mobile?'WebKit touch':'Desktop Chrome',outcome.summary)
  for(const b of roots){
   const same=outcome.rows.filter(r=>r[0]===b[0]&&r[9])
   assert.equal(same.length,1)
   assert.deepEqual(same[0][7],b[7])
  }
  for(const route of outcome.walks){
   assert(route.invalid===0&&route.largestStep<.1&&route.eyeError<.001&&route.error<.01&&route.returnError<.01,JSON.stringify(route))
  }
  assert.equal(outcome.summary.layers,8)
  if(!mobile)writeFileSync('cache/civic-validation.json',JSON.stringify(outcome.rows))
  delete outcome.rows
  const screens=[]
  for(const [tag,width,height] of mobile?[['phone',390,844],['landscape',844,390]]:[['desktop',1280,800]]){
   await p.setViewportSize({width,height});await ui.tick(200)
   const poses=[]
   for(const [key,label,pose] of mobile?captures.slice(0,3):captures){
    if(label){
     await ui.id('places','.location')
     await p.locator('#query').fill(label)
     const hit=p.locator('#results .place').first()
     assert.equal(await hit.getAttribute('aria-label',{timeout:4000}),label)
     await hit.scrollIntoViewIfNeeded()
     if(mobile)await hit.tap();else await hit.click()
    }else await p.evaluate(pose=>window.bk.place(...pose),pose)
    await ui.tick(1220)
    const state=await p.evaluate(()=>{
     const n=window.bk.nav
     return {label:n.label,mode:n.mode,pose:[n.pos.x,n.pos.z,n.h,n.yaw,n.pitch],fits:n.fits(n.pos.x,n.pos.z,n.pos.y,n.mode==='walk')}
    })
    for(const [i,x] of pose.entries())assert(Math.abs(x-state.pose[i])<.05,JSON.stringify({key,state}))
    assert(state.fits,JSON.stringify({key,state}))
    if(label)assert.equal(state.label,label)
    const style=await p.addStyleTag({content:'#ui{display:none!important}'})
    await ui.tick(120)
    await ui.shot('civic-'+tag+'-'+key)
    await style.evaluate(e=>e.remove())
    if(label){
     await ui.tick(70)
     await ui.id('fly');assert.equal(await p.evaluate(()=>window.bk.nav.mode),'fly')
     await ui.id('walk');assert.equal(await p.evaluate(()=>window.bk.nav.mode),'walk')
    }
    poses.push({key,...state})
   }
   screens.push({tag,width,height,poses})
   console.log(tag,poses.map(p=>p.key))
  }
  log.push({mobile,...outcome,screens,errors:ui.errors,failed:ui.failed,warnings:ui.warnings})
  assert.deepEqual(ui.errors,[])
  assert(!ui.failed.some(url=>url.includes('/world/')||url.includes('/material/')),JSON.stringify(ui.failed))
 }finally{await ui.end()}
}
writeFileSync('evidence/civic-results.json',JSON.stringify(log,null,2)+'\n')
