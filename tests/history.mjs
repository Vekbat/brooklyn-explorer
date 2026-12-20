// APP=http://127.0.0.1:4178 node tests/history.mjs [wk]
// Uses public controls and window.bk from the running app, including minified builds.
import assert from 'node:assert/strict'
import {setup} from './browser.mjs'

const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,scale:wk?2:1})
const {p,id,go,end,errors,failed}=t
const rows=[
 ['fulton','Fulton Street El',[-157,72],[-134,65]],
 ['myrtle','Myrtle Avenue El',[-209,-312],[-222,-316]],
 ['ferry','Fulton Ferry',[-1081,-1407],[-1135,-1356]]
]
const media=process.env.HISTORY_SHOTS
const take=async name=>{
 if(!media)return
 await p.waitForTimeout(390)
 await p.screenshot({path:media+'/'+name+'.jpg',quality:93})
}
const press=async selector=>{
 const button=p.locator(selector)
 if(wk)await button.tap()
 else await button.click()
}
const toggle=key=>press('[data-history-toggle='+key+']')
const open=async()=>{
 await id('places','.location')
 await id('discover')
 await id('history')
 await p.waitForSelector('.history-list:visible')
}
const read=()=>p.evaluate(()=>{
 const {historyLayers:h}=window.bk.hud
 return {active:h.active,visible:h.group.visible,enabled:h.group.children.filter(g=>g.visible).map(g=>g.name).sort()}
})
const check=async keys=>{
 await p.waitForFunction(active=>window.bk.hud.historyLayers.group.visible===active,!!keys.length)
 const names=rows.filter(([k])=>keys.includes(k)).map(([,title])=>title).sort()
 assert.deepEqual(await read(),{active:!!keys.length,visible:!!keys.length,enabled:names})
 for(const [key] of rows){
  assert.equal(await p.locator('[data-history-toggle='+key+']').getAttribute('aria-checked'),String(keys.includes(key)))
 }
}
const state=()=>p.evaluate(()=>{
 const {nav,streets,hud}=window.bk
 return [nav.view(),nav.coverage.polygons,streets.blocks.length,nav.trail?.title,nav.progress,hud.saved,hud.light.minute]
})
const layout=async()=>{
 const fit=await p.locator('.history-list').evaluate(el=>{
  const panel=el.closest('dialog').getBoundingClientRect()
  return panel.left>=0&&panel.top>=0&&panel.right<=innerWidth+1&&panel.bottom<=innerHeight+1&&el.scrollWidth<=el.clientWidth+1&&
   [...el.querySelectorAll('button')].every(b=>b.offsetHeight>=44&&b.offsetWidth>=44&&b.scrollWidth<=b.clientWidth+1&&b.textContent.trim())
 })
 assert(fit,'Panel or touch controls clipped')
 assert.match(await p.locator('.history-intro').innerText(),/approximate reconstructions/i)
 assert.equal(await p.locator('.history-list [role=switch]').count(),3)
}
try{
 await go()
 const initial=await state()
 assert.equal(await p.evaluate(()=>window.bk.hud.historyLayers.group.children.length),0,'Geometry should be lazy')
 for(const [width,height,minute] of wk?[[390,844,790],[844,390,1100]]:[[1360,840,790],[1360,840,1100]]){
  await p.setViewportSize({width,height})
  await p.evaluate(m=>window.bk.hud.setTime(m),minute)
  const prefix=width+'-'+minute+'-'
  await open()
  await check([]);await layout()
  const before=await state()
  await take(prefix+'panel')
  await toggle('fulton');await check(['fulton'])
  await toggle('myrtle');await toggle('ferry');await check(['fulton','myrtle','ferry'])
  await toggle('myrtle');await check(['fulton','ferry'])
  await id('discover');await id('history')
  await check(['fulton','ferry'])
  await press('[data-history-off]');await check([])
  assert.deepEqual(await state(),before,'Switches should only affect the exhibit')
  for(const [key,title,walk,fly] of rows){
   for(const [view,[x,z]] of [['walk',walk],['fly',fly]]){
    const frames=await p.evaluate(()=>window.bk.timing.frames)
    await press('[data-history='+key+'] [data-history-view='+view+']')
    await p.waitForFunction(({frames,title})=>{
     const {nav,hud,timing}=window.bk
     return !hud.panel&&!nav.tween&&nav.label===title&&timing.frames>frames+1&&hud.historyLayers.group.visible
    },{frames,title})
    const result=await p.evaluate(({title,x,z,view,minute})=>{
     const {hud,nav,cam,light}=window.bk
     const {group}=hud.historyLayers
     const model=group.children.find(g=>g.name===title)
     if(!model?.visible||nav.mode!==view||Math.hypot(nav.pos.x-x,nav.pos.z-z)>.01||light.minute!==minute)return 'arrival'
     if(!nav.fits(x,z,nav.pos.y,view==='walk')||nav.pos.y<nav.floor(x,z)+1.719)return 'collision'
     if(view==='walk'&&!nav.validLand(x,z,nav.pos.y))return 'off path'
     let center=0
     const point=nav.pos.clone()
     for(const mesh of model.children){
      if(!mesh.visible)continue
      const {material:m,geometry:g}=mesh
      if(!mesh.layers.test(cam.layers)||!m.transparent||!m.depthTest||m.depthWrite||mesh.castShadow)return 'material'
      const pos=g.getAttribute('position')
      for(let i=0;i<pos.count;i+=7){
       point.fromBufferAttribute(pos,i).project(cam)
       if(Math.abs(point.x)<.78&&Math.abs(point.y)<.72&&Math.abs(point.z)<=1)center++
      }
     }
     return center>=20?'ok':'off screen ('+center+')'
    },{title,x,z,view,minute})
    assert.equal(result,'ok',key+'/'+view+' '+result)
    await take(prefix+key+'-'+view)
    await open()
    await check([key]);await toggle(key);await check([])
   }
  }
  await id('close')
  console.log('History views passed',width,height,minute)
 }
 const resources=await p.evaluate(()=>{
  const {group}=window.bk.hud.historyLayers
  const meshes=group.children.flatMap(g=>g.children)
  return {layers:group.children.length,materials:new Set(meshes.map(m=>m.material)).size,
   finite:meshes.every(m=>m.geometry.attributes.position.array.every(Number.isFinite))}
 })
 assert.deepEqual(resources,{layers:3,materials:1,finite:true})
 await open();await toggle('fulton');await id('close')
 await id('places','.location');await id('routes');await id('sunrise')
 await p.waitForFunction(()=>window.bk.hud.game.active&&!window.bk.hud.historyLayers.group.visible)
 assert((await read()).active,'Last Light must preserve selection')
 await id('exitPhotos')
 await p.waitForFunction(()=>!window.bk.hud.game.active&&window.bk.hud.historyLayers.group.visible)
 await id('places','.location');await id('routes');await id('route-1-go')
 await open()
 const route=await state()
 assert(route[3],'Expected current route')
 await toggle('fulton');await check([])
 assert.deepEqual(await state(),route,'Removing a layer moved or stopped a route')
 assert.deepEqual(route.slice(1,3),initial.slice(1,3),'World boundary or building inventory changed')
 assert.deepEqual(route[5],initial[5],'Bookmarks changed')
 await id('close')
 assert.deepEqual(errors,[])
 assert.deepEqual(failed,[])
 console.log('History controls, resources, Last Light and route checks passed',resources)
}finally{await end()}
