// Run from the repository root. Inspect real packed terrain and footprints,
// including the adjacent bridge. No browser, network or re-generated city.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {createServer} from 'vite'
const app=await createServer({appType:'custom',configFile:false,cacheDir:'tmp/domino/test-vite',
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}})
const original=globalThis.matchMedia
try{
 globalThis.matchMedia=()=>({matches:false})
 const load=name=>app.ssrLoadModule('/src/'+name+'.ts')
 const unpack=name=>inflateSync(readFileSync('public/world/'+name+'.bin'))
 const {HeightField,Streets,contains}=await load('data')
 const {adjustDomino,dominoBins,dominoTrees,dominoSolids}=await load('domino')
 const {williamsburgBridgeSolids}=await load('williamsburgBridgeLayout')
 const {site}=await load('dominoSite')
 const height=new HeightField(new Int16Array(),[],new Int16Array(Uint8Array.from(unpack('wburg-terrain')).buffer))
 const rows=JSON.parse(unpack('williamsburg')).buildings
 const sources=rows.filter(b=>dominoBins.has(b[0]))
 const district=JSON.parse(readFileSync('data/northWalks.json'))
 assert.deepEqual(new Set(sources.map(r=>r[0])),new Set([3335796,3425049,3425050,3425051,3424711,3426897,3426634]))
 const existing=rows.map(b=>b[0])
 adjustDomino(rows,height)
 assert.deepEqual(rows.slice(0,existing.length).map(b=>b[0]),existing)
 const once=JSON.stringify(rows)
 adjustDomino(rows,height)
 assert.equal(JSON.stringify(rows)===once,true,'repeated adjustment changed row indices or geometry')
 const obstacles=dominoSolids(height)
 const scenery=rows.filter(b=>dominoBins.has(b[0]))
 const streets=new Streets([...rows,...obstacles,...williamsburgBridgeSolids(height)],height)
 for(const [id,,bottom,top,,,,rings] of [...obstacles,...scenery]){
  assert.ok(top>bottom,id+' invalid elevation')
  for(const ring of rings){
   assert.ok(ring.every(Number.isFinite))
   let area=0
   for(let n=0;n<ring.length;n+=2)area+=ring[n]*ring[(n+3)%ring.length]-ring[n+1]*ring[(n+2)%ring.length]
   assert.ok(area>.03,id+' invalid winding or negligible area')
  }
 }
 const route=[[1289.43,-2400.15],[1264.58,-2410.89],[1241.09,-2456.09],[1200.85,-2470.05],
  [1254.89,-2627.01],[1310.66,-2790.78],[1351.28,-2776.68],[1382.75,-2815.51],[1427.32,-2800.43]]
 const local=points=>points.map(p=>site(...p))
 const checks={waterfront:route,reverse:[...route].reverse(),
  kent:local([[33,203],[33,0],[32.1,-220.4]]),river:local([[-42,154],[-43,47],[-43,-138]]),
  square:local([[-42,84],[-9,84],[-9,48]]),southThird:local([[33,47.3],[-43,47.3],[-51,41],[-74,41]]),
  refinery:local([[33,-48],[-43,-48],[-43,0],[-29,0]]),
  grand:local([[-75,-173],[-32,-173],[-15,-220],[32,-220]])}
 let samples=0,maxRise=0,minHeight=Infinity
 for(const [name,points] of Object.entries(checks)){
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,n=Math.ceil(Math.hypot(dx,dz)/.17)
   let last=height.at(x,z)
   for(let j=0;j<=n;j++){
    const u=x+j*dx/n,v=z+j*dz/n,y=height.at(u,v)
    const block=streets.blockAt(u,v,y+1.72,.32)
    assert.ok(!block,name+' enters '+block?.[0]+' at '+[u,v])
    assert.ok(contains(district.boundary,u,v),name+' leaves walkable district at '+[u,v])
    assert.ok(y>.14&&Math.abs(y-last)<.31,name+' grade discontinuity at '+[u,v])
    samples++;maxRise=Math.max(maxRise,Math.abs(y-last));minHeight=Math.min(minHeight,y);last=y
   }
  }
 }
 const solid=(u,v,h)=>streets.solid(...site(u,v),h)
 for(const [u,v] of [[-70.6,60.55],[-57.5,60.55],[-54,-73],[-56,0],[-78.9,52],[0,0],[17,84]])assert(solid(u,v,height.at(...site(u,v))+1.72),[u,v]+' missing obstacle')
 for(const [x,z] of [[1304.06,-2768.72],[1254.89,-2627.01]])assert(streets.free(x,z))
 assert(!solid(-58,-150,5)&&solid(-58,-150,7.6),'catwalk clearance')
 assert(!solid(8,-182,70)&&solid(8,-182,100),'Ten Grand opening')
 assert(!solid(54,85,33)&&solid(54,85,48),'325 Kent skybridge')
 assert(solid(-23,0,84.7)&&!solid(-23,0,85.3),'chimney rim')
 assert(solid(0,24,75.3)&&!solid(0,24,76),'barrel vault')
 const trees=dominoTrees()
 assert.deepEqual(trees,dominoTrees())
 assert(trees.length>=55&&trees.every(([x,z])=>height.at(x,z)>.14))
 console.log({bins:dominoBins.size,volumes:scenery.length,obstacles:obstacles.length,trees:trees.length,samples,maxRise,minHeight})
}finally{globalThis.matchMedia=original;await app.close()}
