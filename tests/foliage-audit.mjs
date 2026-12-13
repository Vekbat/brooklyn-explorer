// Local QA only. Run node tests/foliage-audit.mjs from the project root.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {setup} from './browser.mjs'

const baseUrl=process.env.APP||'http://127.0.0.1:5178'
const rows=JSON.parse(inflateSync(readFileSync('public/world/trees.bin')))
const kinds=[0,1,2,3].map(id=>rows.filter(r=>r[3]===id).length)
const summary={sourceCount:rows.length,kinds,checks:[]}
const poses=[
 ['park',610,-68,1.72,46,24],['evergreens',546,-79,1.72,305,16],
 ['juniper',-623,-853,1.72,84,10],['promenade',-1192.6,-774.4,1.72,12,0],
 ['air',833,412,206,319,-20],['top',610,-68,133,22,-86]
]

function probe(){
 const {trees3d:c,streets,cam}=window.bk
 const all=c.group.children
 const screen=all.filter(m=>m.layers.mask&1)
 const buffers=new Set()
 for(const m of all){
  const g=m.geometry
  for(const attr of [...Object.values(g.attributes),g.index,m.instanceMatrix,m.instanceColor])
   if(attr)buffers.add(attr.array.buffer)
 }
 const maps=[c.tips[0].material.uniforms.leaf.value,c.far[0].material.uniforms.crown.value]
 const memory={
  typedBytes:[...buffers].reduce((acc,b)=>acc+b.byteLength,0),
  rgbaBytesBeforeMipmaps:maps.reduce((acc,t)=>acc+t.image.width*t.image.height*4,0)
 }
 const inventory={total:c.trees.length,kinds:[0,0,0,0],raised:0,badPose:0,belowTerrain:0}
 for(const p of c.trees){
  const e=p.m.elements,grade=streets.heights.at(p.x,p.z)
  if(!e.every(Number.isFinite)||e[12]!==p.x||e[14]!==p.z||e[5]<=0)inventory.badPose++
  if(e[13]<grade-.0261)inventory.belowTerrain++
  if(e[13]>grade+.1)inventory.raised++
  inventory.kinds[p.tint.g]++
 }
 const tris=m=>(m.geometry.index?.count||m.geometry.getAttribute('position').count)/3
 const peak={close:0,color:0,all:0,far:0}
 const draws=a=>a.reduce((n,m)=>n+m.count*tris(m),0)
 const count=a=>a.reduce((n,m)=>n+m.count,0)
 const n=1440
 const t0=performance.now()
 for(let i=0;i<n;i++){
  c.update(-1410+64*(i%48),-1490+Math.floor(i/48)*85,20)
  peak.close=Math.max(peak.close,count(c.near))
  peak.color=Math.max(peak.color,draws(screen))
  peak.all=Math.max(peak.all,draws(all))
  peak.far=Math.max(peak.far,count(c.far))
 }
 const sweepUs=Math.round((performance.now()-t0)*1000/n)
 const overhead=[133,280,520].map(h=>{
  c.update(610,-68,h+streets.heights.at(610,-68))
  return {h,far:count(c.far),near:count(c.near),color:draws(screen)}
 })
 // Accumulate enough calls for WebKit's coarse clock on fast hardware.
 const walk=Array.from({length:1800},(_,i)=>[558+i*.052,-68,streets.heights.at(558+i*.052,-68)+1.72])
 const now=performance.now()
 let rebuilds=0
 for(let repeat=0;repeat<24;repeat++)for(const [x,z,y] of walk){
  if(c.update(x,z,y)&&repeat===0)rebuilds++
 }
 const walkUs=Math.round((performance.now()-now)*10000/(24*walk.length))/10
 c.update(cam.position.x,cam.position.z,cam.position.y)
 return {inventory,memory,peak,sweepUs,walkUs,rebuilds,overhead,
  wood:c.near.map(tris),tips:c.tips.map(tris)}
}

for(const [label,width,height,phone] of [['desktop',1280,800,false],['portrait',390,844,true],['landscape',844,390,true]]){
 const {p,go,tick,shot,end,id,errors,warnings,failed}=await setup({baseUrl,width,height,wk:phone,phone,scale:phone?3:1})
 try{
  await go()
  await tick(1300)
  const check={label,width,height,deviceScaleFactor:phone?3:1,simulatedWebKitTouch:phone}
  if(!phone){
   const keys=await p.evaluate(()=>window.bk.trees3d.trees.map(p=>[p.x,p.z,p.tint.g].join(',')))
   const locations=new Set(keys)
   const missing=rows.filter(r=>!locations.has([r[0],r[1],r[3]].join(',')))
   // The 275 Atlantic construction model also removes two specific trees.
   const landmark=missing.filter(([x,z])=>x>=580&&x<=700&&z>=-93&&z<=100)
   const atlantic=missing.filter(r=>!landmark.includes(r)).map(([x,z])=>[x,z])
   assert.equal(landmark.length,7)
   assert.deepEqual(atlantic,[[-507.64,193.21],[-499.8,194.83]])
   summary.skippedLandmarkZone=landmark.length
   summary.skippedAtlantic=atlantic.length
   summary.supplemental=keys.length-(rows.length-missing.length)
  }
  if(phone){
   await p.evaluate(()=>window.bk.place(610,-68,1.72,46,24))
   await id('fly')
   await tick()
   assert.equal(await p.evaluate(()=>window.bk.nav.mode),'fly')
   await id('walk')
   await tick()
   assert.equal(await p.evaluate(()=>window.bk.nav.mode),'walk')
   await p.addStyleTag({content:'#ui{display:none!important}'})
   for(const [name,...pose] of poses){
    await p.evaluate(args=>window.bk.place(...args),pose)
    await tick(1100)
    await shot('foliage-final-'+label+'-'+name)
   }
  }
  const stats=await p.evaluate(probe)
  Object.assign(check,stats,{errors,warnings,failed})
  assert.deepEqual(stats.inventory.kinds.slice(1),kinds.slice(1))
  assert.equal(stats.inventory.badPose+stats.inventory.belowTerrain,0)
  assert.ok(stats.inventory.raised>0)
  assert.equal(stats.peak.close,phone?15:37)
  assert.ok(stats.peak.all<(phone?73604:171724))
  assert.ok(stats.overhead.every(o=>o.near===0&&o.far>0))
  assert.deepEqual([...errors,...failed],[])
  summary.checks.push(check)
  console.log(label,stats.inventory,stats.peak,stats.overhead,stats.sweepUs,stats.walkUs,stats.rebuilds,warnings)
 }finally{await end()}
}
writeFileSync('evidence/foliage-qa.json',JSON.stringify(summary,null,2)+'\n')
