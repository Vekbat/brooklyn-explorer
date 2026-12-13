// Run from the project root. Uses locally built geometry and terrain, with no browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {createServer} from 'vite'
import {Raycaster,Vector3} from 'three'
const phone=process.argv.includes('phone')
globalThis.matchMedia=()=>({matches:phone})
const server=await createServer({appType:'custom',configFile:false,cacheDir:'cache/parkwalk-vite',
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}})
try{
 const {parkwalk}=await server.ssrLoadModule('/src/parkwalk.ts')
 const {HeightField}=await server.ssrLoadModule('/src/data.ts')
 const {Finishes}=await server.ssrLoadModule('/src/kit.ts')
 const buf=inflateSync(readFileSync('public/world/terrain.bin'))
 const height=new HeightField(new Int16Array(buf.buffer,buf.byteOffset,buf.length/2))
 const group=parkwalk(new Finishes({}),height)
 group.updateMatrixWorld(true)
 const buffers=new Set(),lods=[]
 group.traverse(item=>{
  if(!item.isLOD)return
  let n=0,calls=0
  item.levels[0].object.traverse(part=>{
   if(!part.isMesh)return
   for(const attr of [...Object.values(part.geometry.attributes),part.geometry.index,part.instanceMatrix,part.instanceColor]){
    if(!attr)continue
    const {array}=attr
    if(!buffers.has(array.buffer)){
     for(let i=0;i<array.length;i++)assert(Number.isFinite(array[i]),part.name)
    }
    buffers.add(array.buffer)
   }
   n+=(part.geometry.index?.count??part.geometry.attributes.position.count)/3*(part.count??1)
   calls++
  })
  const {x,z}=item.position
  lods.push([x,z,item.levels[1].distance,n,calls])
 })
 // A 2 m grid, inflated by the half diagonal so no between-sample maximum
 // is missed. Ignore camera altitude and frustum clipping, which only reduce
 // the count. This includes every loaded LOD at normal camera zoom.
 let peak=0,draws=0,peakAt
 const margin=Math.SQRT2
 for(let x=280;x<=902;x+=2)for(let z=-306;z<=408;z+=2){
  let n=0,calls=0
  for(const [u,w,r,t,c] of lods)if((u-x)**2+(w-z)**2<=(r+margin)**2){n+=t;calls+=c}
  if(n>peak){peak=n;peakAt=[x,z]}
  draws=Math.max(draws,calls)
 }
 assert(peak<60000,'Park triangle limit')
 const routes=JSON.parse(readFileSync('public/world/paths.json'))
 assert.equal(routes.length,3)
 const meshes=['DeKalb flights','Hospital stair landings','Footpath aggregate and edging'].map(name=>group.getObjectByName(name))
 assert(meshes.every(o=>o?.isMesh))
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,2.4)
 const route=routes[0]
 let peakRise=0,submerged=0,missing=0,at,samples=0
 for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[u,v]=route[i]
  if(Math.max(x,u)<460)continue
  const n=Math.ceil(Math.hypot(x-u,z-v)/.15)
  for(let j=0;j<n;j++){
   const px=x+(u-x)*j/n,pz=z+(v-z)*j/n
   if(pz>121||px>573||px<480)continue
   samples++
   const ground=height.at(px,pz)
   ray.ray.origin.set(px,ground+2,pz)
   const hits=ray.intersectObjects(meshes,false)
   if(!hits.length){missing++;continue}
   const delta=hits[0].point.y-ground
   if(delta<-.03)submerged++
   if(delta>peakRise){peakRise=delta;at=[px,pz]}
  }
 }
 assert(samples>1600&&missing===0&&submerged===0&&peakRise<.29)
 console.log(JSON.stringify({touch:phone,lods:lods.length,
  typedBytes:[...buffers].reduce((n,b)=>n+b.byteLength,0),
  triangles:lods.reduce((v,r)=>v+r[3],0),upperBound:peak,upperBoundAt:peakAt,drawBound:draws,
  routeSamples:samples,missing,submerged,peakRise,at,minimumEyeHeight:1.72-peakRise},null,2))
}finally{await server.close()}
