// APP=http://127.0.0.1:5178 node tests/quaywalk.mjs [wk]
import assert from 'node:assert/strict'
import {Ray,Vector3} from 'three'
import {setup,report} from './browser.mjs'

const wk=process.argv.includes('wk')
const t=await setup({wk,phone:wk,scale:wk?2:1})
const {p}=t
const suite='quaywalk-'+(wk?'webkit-touch':'chrome')
const result={layouts:[],errors:t.errors,failed:t.failed}
const edges=[
 {name:'carousel',x:-771.4567,z:-1492.6667,dx:1,steps:82,cap:2.283335,dem:.172318},
 {name:'pier',x:-1171.2767,z:-1071.9,dx:-1,steps:86,cap:2.91,dem:.177818},
 {name:'slip',x:-1166.5,z:-1081.5,dx:-1,steps:79,cap:-1.6,dem:2.34125}
]
const close=(v,w,eps=.0001)=>assert(Math.abs(v-w)<eps,`${v} differs from ${w}`)

// Cast an independent Three.js ray against actual Float32 draw buffers.
// Only triangles whose bounding box touches the test line are sent to Node.
function heightAt(triangles){
 const faces=triangles.map(face=>face.map(v=>new Vector3(...v)))
 const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3()
 return (x,z)=>{
  ray.origin.set(x,100,z)
  let top=-Infinity
  for(const [a,b,c] of faces)if(ray.intersectTriangle(a,b,c,true,hit))top=Math.max(top,hit.y)
  assert(Number.isFinite(top),`Missing ground at ${x}, ${z}`)
  return top
 }
}

async function walk(edge){
 const key=await p.evaluate(({x,z,dx})=>{
  const {nav}=window.bk
  nav.jump({x:x-8*dx,z,h:1.72,yaw:90*dx,pitch:-42,mode:'walk'},'',true)
  return Math.floor((x+128)/256)+'_'+Math.floor((z+128)/256)
 },edge)
 await p.waitForFunction(key=>{
  const s=window.bk.land.sections.find(s=>s.key===key)
  return s?.near&&s.near===s.mesh.geometry
 },key,{timeout:15000})
 const {near,far,samples,dem,valid,ground,released}=await p.evaluate(({key,edge,wk})=>{
  const {nav,land}=window.bk,{x,z}=edge
  const section=land.sections.find(s=>s.key===key)
  const slice=geo=>{
   const P=geo.attributes.position,I=geo.index.array,faces=[]
   for(let i=0;i<I.length;i+=3){
    const a=I[i],b=I[i+1],c=I[i+2]
    if(Math.min(P.getZ(a),P.getZ(b),P.getZ(c))>z||Math.max(P.getZ(a),P.getZ(b),P.getZ(c))<z)continue
    if(Math.min(P.getX(a),P.getX(b),P.getX(c))>x+9||Math.max(P.getX(a),P.getX(b),P.getX(c))<x-9)continue
    faces.push([a,b,c].map(j=>[P.getX(j),P.getY(j),P.getZ(j)]))
   }
   return faces
  }
  const input=down=>{
   if(!wk)return window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'KeyW'}))
   const stick=document.getElementById('stick'),r=stick.getBoundingClientRect()
   if(!r.width||!r.height)throw Error('Missing touch control')
   const send=(type,y)=>stick.dispatchEvent(new PointerEvent('pointer'+type,{
    pointerType:'touch',pointerId:7,isPrimary:true,buttons:type==='up'?0:1,bubbles:true,
    clientX:r.left+r.width/2,clientY:r.top+r.height*y
   }))
   if(down){send('down',.5);send('move',.1)}else send('up',.1)
  }
  const samples=[]
  input(true)
  for(let i=0;i<=100;i++){
   if(i)nav.step(.1/3.33)
   const {x,y,z}=nav.pos
   samples.push([x,y,z,nav.bank(x,z),nav.validLand(x,z,y)])
  }
  input(false)
  return {samples,near:slice(section.mesh.geometry),far:slice(section.far),
   dem:nav.streets.heights.at(x,z),valid:nav.validLand(x,z),ground:nav.floor(x,z),
   released:!nav.keys.size&&!nav.joystick.x&&!nav.joystick.y}
 },{key,edge,wk})
 const local=heightAt(near),overview=heightAt(far)
 close(dem,edge.dem);close(ground,edge.cap)
 close(local(edge.x,edge.z),edge.cap);close(overview(edge.x,edge.z),edge.cap)
 assert.equal(valid,edge.cap>0);assert(released)
 let maxError=0,maxStep=0,checked=0
 for(const [i,[x,y,z,patch,valid]] of samples.entries()){
  assert(valid);close(x,edge.x+edge.dx*(Math.min(i,edge.steps)/10-8));close(z,edge.z)
  if(i)maxStep=Math.max(maxStep,Math.abs(y-samples[i-1][1]))
  if(patch===undefined)continue
  const h=local(x,z)
  close(overview(x,z),h);close(y-1.72,h)
  maxError=Math.max(maxError,Math.abs(y-1.72-h));checked++
 }
 assert(checked>60&&maxStep<.04)
 const [stopX,stopY]=samples.at(-1)
 close(local(stopX+.1*edge.dx,edge.z),-1.6)
 return {...edge,dem,ground,valid,stopX,stopY,checked,maxError,maxStep}
}

try{
 await t.go()
 result.survey=await p.evaluate(()=>{
  const {land,nav}=window.bk
  let triangles=0,walls=0,maxError=0,water=0,landCells=0,unaffected=0,seams=0,ends=0
  for(const [key,[cells,P,T,W,S]] of Object.entries(land.shore)){
   const [tx,tz]=key.split('_').map(Number),ox=tx*256-128,oz=tz*256-128
   const mask=new Set(cells)
   for(let i=0;i<1024;i++){
    const h=nav.bank(ox+(i%32)*8+4,oz+(i>>5)*8+4)
    if(!mask.has(i)&&h===undefined)unaffected++
    else if(mask.has(i)&&h===-1.6)water++
    else if(mask.has(i)&&h>0)landCells++
    else throw Error('Unexpected coverage at '+key+' cell '+i)
   }
   for(let i=0;i<T.length;i+=3){
    const a=T[i]*3,b=T[i+1]*3,c=T[i+2]*3
    const mean=d=>(P[a+d]+P[b+d]+P[c+d])/300
    for(const d of [0,2]){
     const lo=Math.min(P[a+d],P[b+d],P[c+d]),hi=Math.max(P[a+d],P[b+d],P[c+d])
     if(hi>200*(1+Math.floor(lo/200)))throw Error('Cap crosses a 2 m bucket in '+key)
    }
    const h=nav.bank(ox+mean(0),oz+mean(2))
    maxError=Math.max(maxError,Math.abs(h-mean(1)));triangles++
   }
   // Look 1 mm to either side of each wall, including vertical grid lines.
   for(let i=0;i<W.length;i+=2){
    const a=W[i]*3,b=W[i+1]*3
    const x=ox+(P[a]+P[b])/200,z=oz+(P[a+2]+P[b+2])/200
    const dx=P[b]-P[a],dz=P[b+2]-P[a+2],f=.001/Math.hypot(dx,dz)
    if(nav.bank(x-dz*f,z+dx*f)!==-1.6||!(nav.bank(x+dz*f,z-dx*f)>0))
     throw Error('Wrong wall side at '+x+', '+z)
    maxError=Math.max(maxError,Math.abs(nav.bank(x,z)-(P[a+1]+P[b+1])/200));walls++
   }
   for(const i of new Set(S)){
    const x=ox+P[i*3]*.01,z=oz+P[i*3+2]*.01
    if(Math.abs(nav.streets.heights.at(x,z)-P[i*3+1]*.01)>.0001){
     if(x<652&&z<480)throw Error('Unexpected height seam at '+x+', '+z)
     ends++
    }
    seams++
   }
  }
  return {triangles,walls,maxError,water,landCells,unaffected,seams,ends}
 })
 const s=result.survey
 assert.equal(s.triangles,51280);assert.equal(s.walls,8726);assert(s.maxError<1e-7)
 assert.deepEqual([s.water,s.landCells,s.unaffected,s.seams,s.ends],[1453,1337,28954,5875,9])

 const decks=[
  ['apron',-1036.81,-1378.09,2.309],['gangway',-1051.30954,-1388.75829,1.74019],
  ['pontoon',-1071,-1404,1.12],['Manhattan Bridge',-636.48088,-1743.80987,46.30932],
  ['Pier 2',-1350,-985,3.255],['Pier 5',-1580,-456,3.55],
  ['promenade',-1192.6,-774.4,19.56683],['Brooklyn Bridge',-915.28,-1407.46,38.19259],
  ['rink under bridge',-915.28,-1407.46,3.54,5],['memorial',631.29,-87.68,32.325]
 ]
 result.decks=await p.evaluate(decks=>decks.map(([name,x,z,expected,ref])=>{
  const {nav}=window.bk
  return {name,expected,height:nav.floor(x,z,ref),valid:nav.validLand(x,z,ref)}
 }),decks)
 for(const d of result.decks){close(d.height,d.expected);assert(d.valid,d.name)}
 for(const viewport of wk?[{width:390,height:844},{width:844,height:390}]:[p.viewportSize()]){
  await p.setViewportSize(viewport)
  const layout={viewport,walks:[],landings:[]}
  result.layouts.push(layout)
  for(const e of edges)layout.walks.push(await walk(e))
  // Playwright's real browser click/tap in Fly mode must reject the slip
  // and land on the cap when aiming slightly inland at the other two sites.
  for(const e of edges){
   await p.evaluate(({x,z,dx})=>{
    const {nav}=window.bk
    nav.setPose({x,z,h:1.72,absolute:8,yaw:(nav.validLand(x,z)?-dx:dx)*90,pitch:-88,mode:'fly'})
    nav.changed()
   },e)
   const args=[viewport.width/2,viewport.height/2]
   if(wk)await p.touchscreen.tap(...args);else await p.mouse.click(...args)
   const v=await p.evaluate(()=>window.bk.nav.view())
   assert.equal(v.mode,e.cap>0?'walk':'fly',e.name)
   if(e.cap>0){close(v.h,1.72);close(v.absolute,e.cap+1.72,.03)}
   else close(v.absolute,8)
   layout.landings.push(v)
  }
  console.log(suite,viewport,'PASS',layout.walks.map(w=>[w.name,w.checked,w.maxError]))
 }
 assert.deepEqual([...t.errors,...t.failed],[])
 result.ok=true
}finally{report(suite,result);await t.end()}
