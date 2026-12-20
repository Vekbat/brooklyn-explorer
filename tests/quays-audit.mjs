// Pass --wk for simulated iOS-style touch WebKit, --quick for just the 5 landing views.
// Use APP to choose the production preview or the Vite dev server.
import {setup} from './browser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
const unpack=name=>JSON.parse(inflateSync(readFileSync('public/world/'+name+'.bin')))
const tiles=unpack('quays'),yard=unpack('yard-quays')
for(const [id,tile] of Object.entries(yard)){
 const prior=tiles[id]
 if(prior)for(const [i,a] of prior.slice(0,4).entries())assert.deepEqual(tile[i].slice(0,a.length),a)
 tiles[id]=tile
}
const stats={squareCount:0,triangleCount:0,wallCount:0,wallLength:0,maxSpan:0,overlap:0,minimumY:Infinity,maximumY:-Infinity}
const occupied=new Set(),exposed=new Set(),claimed=new Set()
for(const [key,[slots,P,T,E,S]] of Object.entries(tiles)){
 const [tx,tz]=key.split('_').map(Number)
 for(const i of slots){
  const wx=tx*256-128+i%32*8,wz=tz*256-128+(i>>5)*8
  assert(!(wx< -1478&&wz> -1744&&wz< -1032),'Unexpected overlap with Manhattan treatment')
  const key=wx+','+wz
  assert(!occupied.has(key));occupied.add(key)
 }
 stats.squareCount+=slots.length;stats.triangleCount+=T.length/3;stats.wallCount+=E.length/2
 assert([...P,...T,...E,...S].every(Number.isFinite))
 for(let i=0;i<P.length;i+=3){
  assert(P[i]>=0&&P[i]<=25600&&P[i+2]>=0&&P[i+2]<=25600&&P[i+1]>0)
  stats.minimumY=Math.min(stats.minimumY,P[i+1]*.01)
  stats.maximumY=Math.max(stats.maximumY,P[i+1]*.01)
 }
 const loc=i=>[tx*256-128+P[3*i]*.01,P[3*i+1]*.01,tz*256-128+P[3*i+2]*.01]
 const point=i=>[(tx*256-128)*100+P[3*i],P[3*i+1],(tz*256-128)*100+P[3*i+2]].join(',')
 // Shared edges must coincide in all three dimensions across tile boundaries.
 for(const boundary of [E,S])for(let j=0;j<boundary.length;j+=2){
  const side=point(boundary[j])+'|'+point(boundary[j+1])
  assert(!claimed.has(side))
  claimed.add(side)
 }
 for(let i=0;i<T.length;i+=3){
  for(let j=0;j<3;j++){
   const s=point(T[i+j]),t=point(T[i+(j+1)%3])
   if(!exposed.delete(t+'|'+s)){
    assert(!exposed.has(s+'|'+t))
    exposed.add(s+'|'+t)
   }
  }
  const [x,y,z]=loc(T[i]),[u,,v]=loc(T[i+1]),[a,,b]=loc(T[i+2])
  assert((u-x)*(b-z)<(a-x)*(v-z))
  // The first few meters of the gangway rest on the parapet. Check the span
  // over water and the full dock, including their lateral envelopes.
  const dx=(x+u+a)/3+1044.6,dz=(z+v+b)/3+1384.39,r=Math.hypot(37.91,26.87)
  const along=(-37.91*dx-26.87*dz)/r,offset=(26.87*dx-37.91*dz)/r
  if(along>=0&&along<=49.25&&Math.abs(offset)<(along<15.66?2.24:4.85))stats.overlap++
 }
 for(let i=0;i<E.length;i+=2){
  const [x,,z]=loc(E[i]),[u,,v]=loc(E[i+1]),span=Math.hypot(u-x,v-z)
  assert(span>0)
  stats.wallLength+=span;stats.maxSpan=Math.max(stats.maxSpan,span)
 }
}
assert.equal(exposed.size,claimed.size)
for(const side of exposed)assert(claimed.has(side),'Unsealed edge '+side)
assert(stats.squareCount>=2000&&stats.maxSpan<2.84&&stats.wallLength>12000)
assert.equal(stats.overlap,0,'Gridded shore reaches the floating ferry landing')
console.log(stats)
if(process.argv.includes('--static'))process.exit(0)
const wk=process.argv.includes('--wk'),quick=process.argv.includes('--quick')
const views=[
 ['1',-1080,-1365,9,59,-12],
 ['2',-1072,-1406,25,148,-26],
 ['3',-1026,-1379,72,315,-85],
 ['4',-1110,-1390,10,85,-3],
 ['5',-1026,-1448,7,171,-7],
 ['slip',-1083,-1364,4.2,134,-4],
 ['east',-1029,-1409,3.95,119,-4],
 ['carousel',-815,-1556,9,134,-8],
 ['cove',-627,-1570,12,148,-7],
 ['west',-435,-1622,14,142,-6],
 ['pier1',-1212,-1342,13,151,-9],
 ['pier2',-1464,-992,19,84,-7],
 ['pier3',-1554,-802,10,94,-7],
 ['marina',-1382,-567,55,268,-21],
 ['pier6',-1785,-250,17,79,-8],
 ['vinegar',27,-1704,15,138,-8],
 ['truss',-498,-1743,117,166,-26]
 ]
const t=await setup({wk,phone:wk,scale:wk?2:1,width:wk?390:1280,height:wk?844:800})
try{
 await t.go();await t.tick(650)
 const initial=await t.p.evaluate(()=>{
  const {renderer,land,scene}=window.bk
  const mesh=land.quays
  return {name:mesh?.name,positionCount:mesh?.geometry?.attributes.position.count,triangles:mesh?.geometry?.index.count/3,visible:scene.children.includes(mesh),tileCount:Object.keys(land.shore||{}).length,gl:renderer.getContext().getError()}
 })
 console.log(initial)
 assert.equal(initial.triangles,stats.wallCount*2)
 assert.equal(initial.tileCount,Object.keys(tiles).length)
 assert.equal(initial.visible,true)
 if(!wk)await t.p.addStyleTag({content:'#ui{display:none!important}'})
 const captured=[]
 for(const layout of wk?['portrait','landscape']:['chrome']){
  if(layout==='landscape')await t.p.setViewportSize({width:844,height:390})
  for(const [name,...pose] of views){
   if(quick&&name.length>1)continue
   if(wk&&name.length>1&&!['marina','east','carousel'].includes(name))continue
   await t.p.evaluate(pose=>window.bk.place(...pose),pose)
   await t.tick(535)
   await t.p.waitForFunction(()=>window.bk.land.active===0,null,{timeout:11000})
   await t.tick(190)
   const state=await t.p.evaluate(()=>{
    const {renderer,land}=window.bk
    return {error:renderer.getContext().getError(),near:land.loaded,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}
   })
   assert.equal(state.error,0)
   const file='quays-'+layout+'-'+name
   await t.shot(file)
   captured.push({file,pose,...state})
   console.log(file,state.draws,state.triangles)
  }
 }
 const log={views:captured,stats,initial,errors:t.errors,warnings:t.warnings,failed:t.failed}
 assert.deepEqual([...t.errors,...t.failed,...t.warnings],[])
 if(!quick)writeFileSync('evidence/quays-'+(wk?'webkit':'chrome')+'.json',JSON.stringify(log,null,2)+'\n')
}finally{await t.end()}
