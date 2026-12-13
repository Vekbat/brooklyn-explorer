// Compare the same sidewalk cameras after a frontage or material edit.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {setup,report} from './browser.mjs'
const wk=process.argv.includes('wk'),phone=process.argv.includes('phone')
const prefix=process.argv.find(a=>a.startsWith('prefix='))?.slice(7)||'lowrise'
const blocks=JSON.parse(inflateSync(readFileSync('public/world/buildings.bin')))
const data=JSON.parse(readFileSync('data/lowrise.json','utf8'))
const entries=[]
const chosen=[3000693,3378524,3336007,3054787,3001226,3329397,3325926,3331759,3006352,3054149,3000112,3057994]
const kinds={},ids=new Set()
for(const [index,bin,seed,edge,style,gap] of data){
 const block=blocks[index]
 assert.equal(block[0],bin)
 assert.equal(block[5],seed)
 assert.equal(block[1],14)
 assert(block[9])
 const a=block[7][0],i=edge*2,j=(i+2)%a.length
 const x=a[j],z=a[j+1],u=a[i],v=a[i+1],w=Math.hypot(x-u,z-v)
 assert(w>=2.849&&w<=96&&gap>=0&&gap<7)
 assert([1,2,3,4].includes(style))
 const key=[index,edge].join('/')
 assert(!ids.has(key))
 ids.add(key)
 kinds[style]=(kinds[style]||0)+1
 const d=Math.min(13,Math.max(gap+1.5,6.7,w*.68))
 const dx=(u-x)/w,dz=(v-z)/w
 const yaw=Math.atan2(dz,dx)*180/Math.PI
 entries.push({index,bin,edge,style,width:w,name:block[8],cam:[(x+u)*.5-d*dz-dx*d*.294,(z+v)*.5+d*dx-dz*d*.294,1.72,yaw+16.385,6.2]})
}
if(!process.argv.includes('check')){
 const t=await setup({wk,phone,width:phone?390:1280,height:phone?844:800,scale:phone?2:1,reduce:true})
 try{
  await t.go()
  await t.p.addStyleTag({content:'#ui{display:none!important}'})
  const audit=await t.p.evaluate((entries)=>{
   const {nav,architecture}=window.bk
   const rows=[]
   for(const {bin,edge,cam:[x,z,h],index} of entries){
    const y=nav.floor(x,z)+h
    const inside=nav.fits(x,z,y)
    const mx=architecture.update(x,z,y)
    if(!Number.isFinite(architecture.triangles))throw Error('Non-finite budget')
    rows.push({bin,edge,index,inside,triangles:architecture.triangles})
   }
   return rows
  },entries)
  const rendered=[]
  for(const {bin,edge,name,cam} of entries){
   if(!chosen.includes(bin)||rendered.some(r=>r.bin===bin)||!audit.find(e=>e.bin===bin&&e.edge===edge)?.inside)continue
   await t.p.evaluate(cam=>window.bk.place(...cam),cam)
   await t.tick(605)
   await t.p.waitForFunction(()=>window.bk.land.active===0,null,{timeout:10500})
   await t.tick(254)
   console.log(bin,name)
   await t.shot(prefix+'-'+bin)
   rendered.push({bin,name,cam})
  }
  assert(rendered.length>=7)
  assert.deepEqual([...t.errors,...t.failed],[])
  report(prefix,{kinds,faces:data.length,buildings:new Set(data.map(d=>d[0])).size,peakTriangles:Math.max(...audit.map(e=>e.triangles)),rendered,errors:t.errors,failed:t.failed})
 }finally{await t.end()}
}else console.log('Low-rise wall alignment',kinds,entries.length,'sides')

