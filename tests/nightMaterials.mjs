// Isolate the actual draw calls. A darkening sky must not hide an unlit
// material, and genuine emissives should remain visible after sunset.
import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'

const wk=process.argv.includes('wk'),name='nightMaterials-'+(wk?'webkit-touch':'chrome')
const t=await setup({wk,phone:wk,scale:wk?2:1})
const {p}=t,log={errors:t.errors,failed:t.failed}
async function visit(title){
 await p.evaluate(title=>{
  const {nav,hud}=window.bk
  nav.jump(hud.places.find(q=>q.title===title).point,title,true)
  hud.dismiss()
 },title)
 await p.waitForFunction(()=>!window.bk.land.active&&!window.bk.life.pending&&!window.bk.light.dirty)
}
async function measure(kind){
 return p.evaluate(kind=>{
  const {cam,scene,light,renderer:r,optic,ferry,bridgeFloor}=window.bk
  const target=optic.ao.clone(),original=r.getRenderTarget()
  const width=512,height=320,pixels=new Uint8Array(width*height*4)
  target.depthBuffer=true
  target.setSize(width,height)
  const background=r.getClearColor({copy:c=>c.clone()}),alpha=r.getClearAlpha()
  const minute=light.minute,shade=light.uniforms.shadeOn.value
  const camera=cam.clone()
  camera.aspect=width/height;camera.updateProjectionMatrix()
  let panels
  const draw=mesh=>{
   r.clear();r.render(mesh,camera)
   r.readRenderTargetPixels(target,0,0,width,height,pixels)
   let sum=0
   for(let i=0;i<pixels.length;i+=4)sum+=.213*pixels[i]+.715*pixels[i+1]+.072*pixels[i+2]
   return Math.round(sum)
  }
  const pair=mesh=>[790,1110].map(m=>{light.setMinute(m);return draw(mesh)})
  try{
   r.setRenderTarget(target);r.setClearColor(0,1)
   light.uniforms.shadeOn.value=0
   if(kind==='wake')return pair(ferry.wake.mesh)
   if(kind==='canopy'){
    // Isolate the nine translucent panels by their dimensions. This also
    // catches the case where they are accidentally batched with the bulbs.
    scene.traverse(o=>{
     if(!o.isInstancedMesh||!o.instanceColor||o.geometry.type!=='BoxGeometry')return
     const matrix=o.instanceMatrix.array
     for(let j=0;j<o.count;j++){
      const i=j*16
      if(Math.abs(matrix[i+5]-.052)>.001||Math.abs(Math.hypot(matrix[i+8],matrix[i+10])-2.886)>.001)continue
      if(Math.hypot(matrix[i+12]-18,matrix[i+14]-51)>14)continue
      if(!panels){panels=o.clone(false);panels.count=0}
      const k=panels.count++
      panels.instanceMatrix.array.set(matrix.subarray(i,i+16),k*16)
      panels.instanceColor.array.set(o.instanceColor.array.subarray(j*3,j*3+3),k*3)
     }
    })
    if(panels?.count!==9)throw Error('Missing Fleet canopy panels')
    return pair(panels)
   }
   const mb=kind==='Manhattan',title=kind+' Bridge'
   const deck=scene.getObjectByName(title+' masonry and decks')
   const wires=deck.parent.getObjectByName('Suspension hangers and stays')
   const cable=pair(wires),beads=pair(scene.getObjectByName(title+' · necklace'))
   // Look straight down at a lamp and the gap half a bay away on each deck.
   // Moving the cab onto the pedestrian path must retain the same light.
   const bay=mb?1470*.3048/18:1595.5*.3048/16
   const a=mb?.3876:.6917,b=mb?.9218:.7222,l=Math.hypot(a,b)
   const walk=mb?17.38:1.03
   const sample=u=>{
    const x=(mb?-542.55:-960.25)+(a*u-b*walk)/l
    const z=(mb?-1565.26:-1454.4)+(b*u+a*walk)/l
    camera.position.set(x,bridgeFloor(x,z)+1.72,z)
    camera.rotation.set(-Math.PI/2,0,0)
    camera.fov=22;camera.updateProjectionMatrix()
    return draw(deck)
   }
   return {cable,beads,pool:sample(-4.5*bay),gap:sample(-4*bay)}
  }finally{
   light.setMinute(minute);light.uniforms.shadeOn.value=shade
   r.setRenderTarget(original);r.setClearColor(background,alpha)
   target.dispose();panels?.dispose()
  }
 },kind)
}
try{
 await t.go()
 for(const [title,kind] of [['Brooklyn Bridge','Brooklyn'],['Manhattan Bridge path','Manhattan'],['7 DeKalb','canopy'],['NYC Ferry','wake']]){
  await visit(title)
  log[kind]=await measure(kind)
 }
 console.log(name,log)
 for(const b of [log.Brooklyn,log.Manhattan]){
  assert(b.beads[1]>b.beads[0]+100,'The necklace must light up')
  assert(b.gap>0&&b.pool>b.gap*1.75,'Missing walkway light pools')
 }
 for(const [day,night] of [log.Brooklyn.cable,log.Manhattan.cable,log.canopy,log.wake])
  assert(day>1000&&night>0&&night<day*.56,JSON.stringify({day,night}))
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
 log.ok=true
}finally{report(name,log);await t.end()}
