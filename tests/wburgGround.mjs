// Offline runtime regression. Use real packed data and mesh construction.
// ImageBitmap and TextureLoader are stand-ins. Shader compilation needs a browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {createServer} from 'vite'
import * as T from 'three'

const read=name=>JSON.parse(readFileSync(name))
const walks=read('data/northWalks.json').routes
const city=read('data/williamsburg.json')
const phone=process.argv.includes('phone')
globalThis.matchMedia=()=>({matches:phone})
const server=await createServer({appType:'custom',configFile:false,cacheDir:'cache/wburg-test-vite',
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}})
const load=path=>server.ssrLoadModule('/src/'+path+'.ts')
const originalFetch=globalThis.fetch,originalImage=T.TextureLoader.prototype.loadAsync
const originalBitmap=globalThis.createImageBitmap
try{
 let decoded=0,disposed=0
 globalThis.fetch=async url=>new Response(readFileSync('public'+new URL(url,'http://localhost').pathname))
 T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
 globalThis.createImageBitmap=async blob=>{
  assert(blob.size>0)
  decoded++
  return {width:1024,height:1024,close(){disposed++}}
 }
 const {HeightField,inkBoundary,roadIndex,tileKey}=await load('data')
 const {Lighting}=await load('light')
 const {lampPools}=await load('lamps')
 const {Land}=await load('ground')
 const {insideBedfordCut}=await load('bedfordCut')
 const {loadQuays}=await load('quays')
 const {quayFloor}=await load('quaywalk')
 const shore=await loadQuays(),floor=quayFloor(shore)
 const {adjustEastbank}=await load('eastbank')
 const {Sidewalks}=await load('walkers')
 const light=new Lighting()
 const [height,road]=await Promise.all([HeightField.open(),inkBoundary(),light.load()])
 const {width,height:depth,depth:layers,data}=road.image
 assert.deepEqual([width,depth,layers,data.length],[4096,2048,4,4096*2048*4])
 assert.equal(road.format,T.RedFormat)
 const old=inflateSync(readFileSync('public/world/roadmask.bin'))
 for(const x of [-1700,-500,0,400,630])for(const z of [-1352,-258,-257,-256,-255,570]){
  assert.equal(data[roadIndex(x,z)],old[x+2304+(z+2304)*4096])
 }
 const oldHeight=new HeightField(height.data,height.islands)
 for(let z=-2176;z<=-128;z+=2)assert.equal(height.at(384,z),oldHeight.at(384,z))
 for(let x=384;x<=1664;x+=2)assert.equal(height.at(x,-128),oldHeight.at(x,-128))
 // The eastern grid shares both of its upper edges with the other two surveys.
 const northHeight=new HeightField(height.data,height.islands,height.north)
 for(let x=1664;x<=2688;x+=2)assert.equal(height.at(x,-128),northHeight.at(x,-128))
 for(let z=-128;z<=1664;z+=2)assert.equal(height.at(1664,z),oldHeight.at(1664,z))
 // The BQE trench stays below the crossing. Quantisation is one 2 cm step.
 for(let d=-20;d<=20;d++){
  const x=1933.45+.648*d,z=-1359.13+.762*d
  assert(Math.abs(height.at(x,z)-(10.53-.03*d))<=.02,'Bedford deck at '+[x,z])
 }
 assert(insideBedfordCut(1920,-1328)&&insideBedfordCut(1950,-1398))
 assert(!insideBedfordCut(1933.45,-1359.13))
 const eastMask=inflateSync(readFileSync('public/world/east-roadmask.bin'))
 // Both sides of the texture split have a filtering gutter.
 for(let z=-128;z<1664;z++){
  const a=roadIndex(2463,z),b=roadIndex(2464,z)
  assert.equal(data[a+1],data[b])
  assert.equal(data[b-1],data[a])
 }
 let painted=0
 for(let i=0;i<eastMask.length;i++){
  const x=1408+i%1280,z=-128+Math.floor(i/1280)
  assert.equal(data[roadIndex(x,z)],eastMask[i])
  if(x>=1792&&z>=0&&eastMask[i]>140)painted++
 }
 assert(painted>1000,'No road paint beyond the original survey')
 const fullMask=inflateSync(readFileSync('public/world/full-roadmask.bin'))
 assert.equal(fullMask.length,2048*4096)
 let northernRoads=0
 for(let j=0;j<256;j++)for(let i=0;i<1536;i++){
  const pixel=fullMask[(1792+j)*4096+i]
  assert.equal(data[roadIndex(i+1152,j-4224)],pixel)
  if(pixel>140)northernRoads++
 }
 assert(northernRoads>1000,'Missing north context roads')
 for(let i=0;i<1792*4096;i++){
  assert.equal(data[roadIndex(2688+Math.floor(i/4096),i%4096-4224)],fullMask[i])
 }
 assert(Math.abs(height.at(2011,-1551)-16.53)<.03)
 assert(Math.abs(height.at(2117,-1780)-15.4)<.03)
 const paths=new Sidewalks({heights:height,solid:()=>false},data,[],[],[])
 assert.equal(paths.free(2172,-1914),false)
 assert.equal(paths.free(1254.89,-2627.01),true)
 const markers=[[3490,-1097],[0,40],[2172,-1914],[2134,-2981],[1255,-2627]]
 const pools=lampPools({},markers).image
 assert.deepEqual([pools.width,pools.height],[3392,2880])
 for(const [x,z] of markers)assert(pools.data[Math.floor((z+3968)/2)*pools.width+Math.floor((x+2304)/2)]>190)
 const fog=light.uniforms.coreDist.value.image
 assert.deepEqual([fog.width,fog.height],[800,640])
 const distance=(x,z)=>fog.data[Math.floor((z+4608)/10)*fog.width+Math.floor((x+3328)/10)]*2
 assert.equal(distance(3280,-1814),0)
 assert.equal(distance(-31,130),0)
 assert.equal(distance(-3000,-2850),510)
 const land=new Land(adjustEastbank(height),{patch(){}},light.uniforms,read('public/world/sectors.json'),new T.Texture(),shore)
 const sections=new Map(land.sections.map(s=>[s.key,s]))
 assert.equal(land.sections.length,sections.size)
 assert.equal(land.h.at(2172,-1914),12.44)
 const keys=new Set()
 let samples=0,peak=0,now=0
 async function settle(x,z){
  for(let pass=0;pass<30;pass++){
   land.update(x,z,now+=500)
   if(!land.active&&land.revision===land.settledRevision)break
   await new Promise(done=>setImmediate(done))
  }
  const s=sections.get(tileKey(x,z))
  assert(s?.material?.defines.NEAR_GROUND&&s.mesh.visible&&s.mesh.geometry===s.near,s?.key+' failed to load')
  assert(land.loaded<=(phone?8:15)&&!land.active)
  assert.equal(land.revision,land.settledRevision)
  assert.equal(decoded-disposed,2*land.loaded)
  assert(!land.sections.some(t=>t.failed))
 }
 // Test a cold arrival and eviction in the inland overview cache.
 const inland=sections.get(tileKey(3456,-2048))
 for(let n=0;n<2;n++){
  await settle(3456,-2048)
  assert(inland.far.getAttribute('position').count>1000)
  await settle(0,0)
  assert(!inland.mesh.visible&&!inland.far.getAttribute('position')&&!inland.material)
 }
 // At the Kent lot and cargo apron the shared rim should be lit like
 // the adjoining surface, even when viewed across a near/far transition.
 for(const [x,z] of [[1216,-1664],[1180,-1152]]){
  await settle(x,z+2)
  for(const side of [-1,1]){
   const tile=sections.get(tileKey(x,z+side))
   for(const [g,n] of [[tile.near,128],[tile.far,32]]){
    const j=side<0?n:0,i=Math.round((x-tile.x+128)*n/256)
    const v=j*(n+1)+i,a=g.getAttribute('normal')
    assert(a.getY(v)>.97,'Skirt tilted a surface normal at '+[x,z,n,side,a.getY(v)])
   }
  }
 }
 const eastern=read('data/eastRoutes.json'),yard=read('data/yardAccess.json')
 // Tile centres are guaranteed to settle, including the outer context that
 // is not reached by a guided walk. Missing tile files fail inside fetch().
 for(const [i,j] of [...read('data/east-ground.json').tiles,...read('data/full-ground.json').tiles])await settle(i*256,j*256)
 const routes=[...walks,...Object.values(eastern),...yard.lines,yard.route,yard.shuttle,
  read('data/northWilliamsburg.json').route,read('data/southWilliamsburg.json').route]
 // Check all road-centreline samples and settled near ground on every tile of
 // the actual walk. Traverse in order so this exercises eviction and re-entry.
 for(const [index,line] of [city.outward,city.returning,...routes.map(r=>r.flat())].entries()){
  let previous,priorKey
  for(let k=2;k<line.length;k+=2){
   const x0=line[k-2],z0=line[k-1],dx=line[k]-x0,dz=line[k+1]-z0,n=Math.ceil(Math.hypot(dx,dz)/.2)
   for(let j=0;j<=n;j++){
    const x=x0+dx*j/n,z=z0+dz*j/n,key=tileKey(x,z),h=floor(x,z)??land.h.at(x,z)
    assert(!insideBedfordCut(x,z),'Route enters the BQE trench at '+[x,z])
    assert(sections.has(key),key+' missing')
    assert(h>.12&&distance(x,z)<=36,'Coverage '+[x,z,h,distance(x,z)])
    if(index<2)assert(data[roadIndex(x,z)]>=140,'Off road at '+[x,z])
    else if(key!==priorKey)await settle(x,z)
    if(previous!==undefined)peak=Math.max(peak,Math.abs(h-previous))
    previous=h;priorKey=key;keys.add(key);samples++
   }
  }
 }
 assert(peak<=.16&&disposed>0)
 console.log({phone,sections:sections.size,routeTiles:keys.size,samples,peak,decoded,disposed,resident:land.loaded})
}finally{
 T.TextureLoader.prototype.loadAsync=originalImage
 globalThis.fetch=originalFetch
 globalThis.createImageBitmap=originalBitmap
 await server.close()
}
