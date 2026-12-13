// Run from the project directory. Both phone checks use simulated WebKit touch.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {setup} from './browser.mjs'

const baseUrl=process.env.APP??'http://127.0.0.1:5178'
const label='Lower Manhattan · piers and elevated waterfront'
const log={baseUrl,sessions:[]}
const output=()=>writeFileSync('evidence/eastbank-audit.json',JSON.stringify(log,null,2)+'\n')
for(const wk of [false,true]){
 const phone=wk,scale=wk?2:1
 const t=await setup({baseUrl,wk,phone,scale,width:wk?390:1440,height:wk?844:900})
 const {p,id,go,tick,shot,end}=t
 const session={engine:wk?'WebKit, simulated mobile with touch':'Chrome desktop',scale,
  errors:t.errors,warnings:t.warnings,failed:t.failed,views:[]}
 log.sessions.push(session)
 const wait=async()=>{
  await p.waitForFunction(()=>window.bk?.land.active===0&&!window.bk.light.dirty&&!window.bk.nav.tween,null,{timeout:18000})
  await tick(240)
 }
 const snap=async tag=>{
  await wait()
  const state=await p.evaluate(objName=>{
   const bk=window.bk,n=bk.nav,gl=bk.renderer.getContext()
   return {viewport:[innerWidth,innerHeight],camera:bk.view().map(x=>+x.toFixed(3)),
    zoom:+n.zoom.toFixed(2),visible:bk.scene.getObjectByName(objName).visible,mode:n.mode,
    clear:!n.streets.solid(n.pos.x,n.pos.z,n.pos.y,.16),pixelRatio:devicePixelRatio,
    activeReflection:bk.river.active,errors:gl.getError(),glLost:gl.isContextLost(),sun:bk.light.minute}
  },label)
  assert(state.clear&&state.activeReflection&&!state.errors&&!state.glLost,JSON.stringify(state))
  session.views.push({tag,...state})
  await shot('eastbank-'+tag)
  console.log('Captured',tag)
 }
 const place=async name=>{
  await id('places','.location')
  await p.locator('#query').fill(name)
  const b=p.locator('#results .place').first()
  assert.equal(await b.getAttribute('aria-label',{timeout:4000}),name)
  if(phone)await b.tap({timeout:4000});else await b.click({timeout:4000})
  await wait()
  assert.deepEqual(await p.evaluate(()=>[window.bk.nav.label,window.bk.nav.paused]),[name,false])
 }
 const hide=async hidden=>{
  // Compare against the original gridded shoreline in both "without" frames.
  await wait()
  await p.evaluate(({label,hidden})=>{
   const b=window.bk,raw=b.nav.streets.heights,fitted=b.land.h
   if(hidden){
    const saved=[]
    for(const tile of b.land.group.children){
     if(!tile.name.startsWith('Ground '))continue
     const g=tile.geometry,a=g.getAttribute('position')
     let backup
     for(let i=0;i<a.count;i++){
      const x=a.getX(i),z=a.getZ(i)
      if(x< -2176||x> -1478||z< -1736||z> -1032)continue
      const delta=raw.at(x,z)-fitted.at(x,z)
      if(!delta)continue
      backup??=a.array.slice()
      a.setY(i,a.getY(i)+delta)
     }
     if(backup){
      saved.push([g,backup]);a.needsUpdate=true;g.computeVertexNormals()
     }
    }
    window.restoreBank=()=>{
     for(const [g,backup] of saved){
      const a=g.getAttribute('position')
      a.array.set(backup);a.needsUpdate=true;g.computeVertexNormals()
     }
     delete window.restoreBank
    }
   }else window.restoreBank()
   b.scene.getObjectByName(label).visible=!hidden
   b.river.active=false;b.light.dirty=true
  },{label,hidden})
 }
 const pose=async(x,z,h,y,pitch,zoom=1)=>{
  await p.evaluate(({x,z,h,y,pitch,zoom})=>{
   const b=window.bk
   b.nav.zoom=zoom;b.nav.lens();b.place(x,z,h,y,pitch)
  },{x,z,h,y,pitch,zoom})
 }
 try{
  session.bootMs=await go()
  await p.waitForFunction(()=>window.bk.life.meshes.filter(Boolean).length===18,null,{timeout:22000})
  session.terrain=await p.evaluate(()=>{
   const b=window.bk,raw=b.nav.streets.heights,fitted=b.land.h
   let affected=0,outside=0,coarseAffected=0
   for(let x=-2176;x<=1664;x+=2)for(let z=-2176;z<=1664;z+=2){
    if(fitted.at(x,z)===raw.at(x,z))continue
    affected++
    if(x%8===0&&z%8===0)coarseAffected++
    if(x< -2176||x> -1478||z< -1736||z> -1032||fitted.at(x,z)!== -1.6)outside++
   }
   return {affected,coarseAffected,outside,sharedDEM:fitted.data===raw.data,
    originalAtPier:raw.at(-1712,-1528),renderAtPier:fitted.at(-1712,-1528)}
  })
  const terrain=session.terrain
  assert(terrain.affected>4000&&terrain.affected<5200&&terrain.coarseAffected>280&&terrain.outside===0)
  assert(terrain.sharedDEM&&terrain.originalAtPier>0&&terrain.renderAtPier=== -1.6)
  session.geometry=await p.evaluate(name=>{
   const b=window.bk,o=b.scene.getObjectByName(name),g=o.geometry,a=g.attributes
   const all=[];b.scene.traverse(obj=>{if(obj.name===name)all.push(obj.id)})
   const values=Object.values(a),v=a.position.array,ix=g.index.array
   let small=0,bad=0,min=1e6,max=-1e6
   for(let i=1;i<v.length;i+=3){min=Math.min(min,v[i]);max=Math.max(max,v[i])}
   for(let i=0;i<ix.length;i+=3){
    const h=ix[i]*3,j=ix[i+1]*3,k=ix[i+2]*3
    if(Math.max(h,j,k)>=v.length){bad++;continue}
    const x=v[j]-v[h],y=v[j+1]-v[h+1],z=v[j+2]-v[h+2]
    const X=v[k]-v[h],Y=v[k+1]-v[h+1],Z=v[k+2]-v[h+2]
    if(Math.hypot(y*Z-Y*z,z*X-Z*x,x*Y-X*y)<.0001)small++
   }
   return {meshCount:all.length,materials:Array.isArray(o.material)?o.material.length:1,
    groups:g.groups.length,positions:a.position.count,triangles:ix.length/3,indexBytes:ix.BYTES_PER_ELEMENT,
    bufferBytes:values.reduce((n,m)=>n+m.array.byteLength,ix.byteLength),
    finite:values.every(m=>m.array.every(Number.isFinite)),
    dimensions:values.every(m=>m.count===a.position.count),minY:min,maxY:max,small,bad}
  },label)
  const q=session.geometry
  console.log(session.engine,q)
  assert.equal(q.meshCount,1)
  assert(q.materials===1&&q.groups===0&&q.indexBytes===2&&q.triangles<20000)
  assert(q.finite&&q.dimensions&&q.minY< -1.58&&q.maxY>=45&&!q.small&&!q.bad)
  for(const [shape,width,height] of (wk?[['portrait',390,844],['landscape',844,390]]:[['desktop',1440,900]])){
   await p.setViewportSize({width,height})
   await place('Lower Manhattan')
   const info=await p.evaluate(()=>{
    const visible=Array.from(document.querySelectorAll('#hud button:not([hidden]),#stick')).filter(b=>b.offsetWidth&&b.offsetHeight)
    const fits=visible.every(b=>{
     const r=b.getBoundingClientRect()
     return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })
    return {fits,controls:visible.length,aspect:window.bk.cam.aspect}
   })
   assert(info.fits&&info.controls>8&&Math.abs(width/height-info.aspect)<.002,JSON.stringify(info))
   await snap(shape+'-promenade')
   if(wk){
    await id('fly')
    const lifted=await p.evaluate(()=>window.bk.nav.h)
    await id('up');await tick(160)
    assert.equal(await p.evaluate(()=>window.bk.nav.mode),'fly')
    assert(lifted>1.82&&await p.evaluate(h=>window.bk.nav.h>h,lifted))
    await id('down')
   }else{
    await p.mouse.move(width/2,height/2)
    for(let i=0;i<5;i++)await p.mouse.wheel(0,-171)
    await tick(160)
    assert(await p.evaluate(()=>window.bk.nav.zoom>2))
    await p.evaluate(()=>window.bk.nav.turn(39,-12))
    await hide(true);await snap('contrast-without')
    await hide(false);await snap('contrast-with')
   }
   await place('Brooklyn Bridge')
   await snap(shape+'-bridge')
   await pose(-1432,-1400,79,317,-15)
   if(!wk){await hide(true);await snap('seaport-without');await hide(false)}
   await snap(shape+'-seaport')
   await pose(-2402,-897,53,340,-11)
   await snap(shape+'-terminal')
   await pose(-1210,-1691,88,335,-16)
   await snap(shape+'-fdr')
   if(!wk){
    await pose(-1180,-1680,52,262,-3,1.8)
    await snap('bridge-lookout')
    await pose(-1687,-1430,31,358,-4)
    await snap('museum')
    await pose(-2052,-1008,105,312,-29)
    await snap('apron')
    await pose(-1147,-1614,53,280,-5)
    await p.evaluate(()=>{const b=window.bk;b.light.setMinute(955);b.river.active=false})
    await snap('late-day')
   }
   await t.home()
   await wait()
   assert.equal(await p.evaluate(()=>window.bk.nav.label),'City Point')
   if(shape==='portrait')await p.locator('#note.show').waitFor({state:'hidden',timeout:5000})
  }
  assert.deepEqual(session.errors,[])
  assert.deepEqual(session.failed,[])
  assert(!session.warnings.some(m=>/shader|webgl.*error|invalid_operation|out of memory/i.test(m)))
  session.passed=true
 }finally{
  await end()
  output()
 }
}
