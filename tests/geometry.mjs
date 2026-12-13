// Offline validation of the exact binary assets consumed by the client.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {inflateSync} from 'node:zlib'
const base=(process.argv.includes('--dist')?'dist':'public')+'/world/'
const read=key=>JSON.parse(inflateSync(fs.readFileSync(base+key+'.bin')))
const blocks=read('buildings'),street=read('street'),skyline=read('skyline')
const area=a=>{let t=0;for(let i=0;i<a.length;i+=2)t+=a[i]*a[(i+3)%a.length]-a[i+1]*a[(i+2)%a.length];return t*.5}
const numeric=a=>Array.isArray(a)&&a.length>=6&&a.length%2===0&&a.every(Number.isFinite)
const atlas=read('atlas')
const totalArea=polys=>polys.reduce((a,rings)=>a+rings.reduce((b,r)=>b+area(r),0),0)
assert.ok(atlas.core.every(p=>p.every(numeric))&&Math.abs(totalArea(atlas.core)-5.625e6)<9000)
assert.ok(atlas.boundary.every(p=>p.every(numeric))&&Math.abs(totalArea(atlas.boundary)-9.265e6)<18000)
const field=inflateSync(fs.readFileSync(base+'coredist.bin'))
assert.equal(field.length,512*512)
const metres=(x,z)=>field[Math.floor((z+3328)/10)*512+Math.floor((x+3328)/10)]*2
assert.equal(metres(-31,130),0)
assert.equal(metres(-3000,-2850),510)
assert.ok(Math.abs(metres(1240,0)-92)<9)
const fail=[],flips=[],weak=[]
for(const [i,b] of blocks.entries()){
 const [id,style,lo,hi,n,seed,retail,rings,name,root]=b
 assert(n>0&&hi>lo&&Number.isFinite(hi-lo)&&seed>=0&&style>=0&&typeof name==='string'&&rings.length)
 for(const [j,a] of rings.entries()){
  assert(numeric(a))
  const signed=area(a)
  if(j===0?signed<=0:signed>=0)flips.push([i,id,j,signed])
  if(Math.abs(signed)<.02)weak.push([i,id,j,signed])
 }
}
let frontageCount=0
for(const tile of Object.values(street)) for(const [i,x,z,u,v] of tile.a){
 const b=blocks[i],a=b?.[7]?.[0]||[]
 let found=false
 for(let p=0;p<a.length;p+=2){
  if(a[p]===u&&a[p+1]===v&&a[(p+2)%a.length]===x&&a[(p+3)%a.length]===z){found=true;break}
 }
 if(!found||!b?.[9])fail.push([i,b?.[0],x,z])
 frontageCount++
}
for(const [lo,h,a,id] of skyline){
 assert(h>0&&Number.isFinite(lo)&&numeric(a))
 if(area(a)<=0)flips.push(['context',id,0,area(a)])
}
const coverage=JSON.parse(fs.readFileSync('docs/coverage.json'))
assert.equal(coverage.components,blocks.length)
assert.equal(coverage.distant,skyline.length)
const massing=skyline.filter(r=>r[4]===19)
assert(massing.length>0&&massing.length===coverage.contextLayers.inlandMassing)
const tile=r=>[r.filter((_,i)=>!(i%2)),r.filter((_,i)=>i%2)].map(q=>Math.floor((Math.min(...q)+Math.max(...q)+1024)/2048)).join('_')
const existing=new Set(skyline.filter(r=>r[4]!==19).map(r=>tile(r[2])))
assert(massing.every(r=>r[1]<=20&&existing.has(tile(r[2]))),'inland shells must reuse existing draws')
assert.equal(coverage.stats.represented,coverage.source)
for(const d of Object.values(coverage.districts))assert.equal(d.represented,d.sourceFeatures)
const changes=JSON.parse(fs.readFileSync('data/changes.json'))
for(const [id,site] of Object.entries(changes)){
 const parts=blocks.filter(b=>b[0]===+id)
 assert.equal(parts.filter(b=>b[9]).length,1,'Missing or duplicated parcel '+id)
 if(site.closed)assert(parts.length===1&&parts[0][1]===17)
}
const results={local:blocks.length,distant:skyline.length,frontageCount,mismatches:fail.length,reversed:flips.length,tiny:weak.length,sites:Object.keys(changes).length,trees:read('trees').length,addresses:read('addresses').length}
console.log(results)
for(const errors of [fail,flips,weak])if(errors.length)console.warn(errors.slice(0,12))
assert.deepEqual([fail.length,flips.length,weak.length],[0,0,0])
const paths=JSON.parse(fs.readFileSync(base+'paths.json'))
assert(paths.length===3&&paths.every(p=>p.length>20&&p.every(a=>a.every(Number.isFinite))))
if(process.argv.includes('--report')){
 fs.mkdirSync('evidence/logs',{recursive:true})
 fs.writeFileSync('evidence/logs/geometry.json',JSON.stringify(results,null,2))
}
