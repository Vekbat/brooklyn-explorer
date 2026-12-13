// Compare the running viewer's boundary with the coast geometry, then drive
// directly at Manhattan. APP can point at either a local build or production.
import {setup,report} from './browser.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'

const coast=JSON.parse(inflateSync(readFileSync('public/world/coast.bin')))
const points=ring=>Array.from({length:ring.length/2},(_,i)=>ring.slice(i*2,i*2+2))
const edges=ring=>ring.map((a,i)=>[a,ring[(i+1)%ring.length]])
const side=([x,z],[a,b],[u,v])=>(a-x)*(v-z)-(b-z)*(u-x)
const contains=(ring,[x,z])=>edges(ring).reduce((inRing,[[a,b],[c,d]])=>
 (b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b)?!inRing:inRing,false)
function distance([x,z],[a,b],[c,d]){
 const u=c-a,v=d-b
 const f=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
 return Math.hypot(x-a-f*u,z-b-f*v)
}
// Disjoint simple rings cannot contain one another or have crossing edges.
// Their minimum distance is attained by a vertex and an opposing segment.
function clearance(ring,land){
 assert(!contains(land,ring[0])&&!contains(ring,land[0]))
 const segments=edges(land)
 let gap=Infinity
 for(const [a,b] of edges(ring))for(const [c,d] of segments){
  if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)throw Error('Shoreline crossed')
  gap=Math.min(gap,distance(a,c,d),distance(b,c,d),distance(c,a,b),distance(d,a,b))
 }
 return gap
}
const wk=process.argv.includes('wk'),name='shore-'+(wk?'webkit':'chrome')
const url=new URL(process.env.APP||'http://127.0.0.1:4178')
url.hash='east-river'
const t=await setup({wk,phone:wk,baseUrl:url.href}),{p}=t
const log={base:url.href,errors:t.errors,failed:t.failed,views:[]}
try{
 await t.go()
 const coverage=await p.evaluate(()=>window.bk.nav.coverage)
 const river=points(coverage.river),core=coverage.polygons.map(r=>points(r[0]))
 const places=await p.evaluate(()=>window.bk.hud.places.map(({title,point:{x,z}})=>({title,x,z})))
 for(const title of ['East River','Manhattan Bridge','The waterfront','New York Harbor','NYC Ferry']){
  const {x,z}=places.find(p=>p.title===title)
  assert(contains(river,[x,z]),title+' outside river')
 }
 for(const [key,at] of [['manhattan',[-2400,-1850]],['governors',[-3030,322]]]){
  const land=coast.map(r=>points(r[0])).find(r=>contains(r,at))
  const water=clearance(river,land),buffer=Math.min(...core.map(r=>clearance(r,land)))-160
  assert(water>=10&&buffer>=10,key+' proximity')
  log[key]={water,buffer}
 }
 // Compare the displacement with both candidate distances, including
 // cases where the raw river edge is closer but the expanded core wins.
 const projections=await p.evaluate(()=>{
  const c=window.bk.nav.coverage,rows=[]
  for(let x=-3100;x<=1750;x+=83)for(let z=-3000;z<=1650;z+=83){
   for(const margin of [35,160]){
    const q=c.limit(x,z,margin)
    const fixed=c.limit(q.x,q.z,margin)
    if(q.x!==fixed.x||q.z!==fixed.z||c.edge(q.x,q.z).d>margin+1e-7)throw Error('Invalid projection')
    rows.push([x,z,margin,Math.hypot(x-q.x,z-q.z)])
   }
  }
  return rows
 })
 const gap=(r,q)=>contains(r,q)?0:Math.min(...edges(r).map(([a,b])=>distance(q,a,b)))
 for(const [x,z,margin,d] of projections){
  const q=[x,z],inland=Math.min(...core.map(r=>gap(r,q)))
  const expected=Math.min(gap(river,q),Math.max(inland-margin,0))
  assert(Math.abs(d-expected)<1e-7,JSON.stringify({q,d,expected,margin}))
 }
 log.projections=projections.length
 for(const [width,height] of wk?[[390,844],[844,390]]:[[1360,840]]){
  await p.setViewportSize({width,height})
  await p.waitForFunction(()=>window.bk.nav.label==='East River'&&Math.abs(window.bk.cam.aspect-innerWidth/innerHeight)<.001)
  await t.tick(500)
  const framing=await p.evaluate(()=>{
   const {cam,nav:n}=window.bk
   if(n.mode!=='fly'||n.coverage.edge(n.pos.x,n.pos.z).d!==0)throw Error('Invalid East River view')
   return [[-960.25,65,-1454.4],[-542.55,70,-1565.26]].map(v=>cam.position.clone().set(...v).project(cam).toArray())
  })
  assert(framing.every(([x,y,z])=>Math.abs(x)<.96&&Math.abs(y)<.96&&z>0&&z<1),JSON.stringify(framing))
  await t.shot(name+'-'+width)
  const wall=await p.evaluate(()=>{
   const {nav:n,chart}=window.bk
   n.turn(-n.yaw,-n.pitch)
   n.keys.add('KeyW');n.keys.add('ShiftLeft')
   let stopped
   for(let i=0;i<150;i++){
    n.step(1/30)
    const {x,y,z}=n.pos
    if(!n.fits(x,z,y)||chart.district(x,z)==='Lower Manhattan')throw Error('Escaped the river')
    if(i===100)stopped=z
   }
   n.clear()
   const {x,z}=n.pos
   if(z!==stopped||z>=-1630||n.fits(x,z-.31,450))throw Error('Missed the hard stop at '+z)
   n.keys.add('KeyS');n.step(.05);n.clear()
   if(n.pos.z<=z)throw Error('Stuck at wall')
   return {x,z}
  })
  await p.evaluate(()=>{location.hash='manhattan-bridge-arch'})
  await p.waitForFunction(()=>window.bk.nav.label==='Manhattan Bridge arch')
  const arch=await p.evaluate(()=>{
   const n=window.bk.nav,p=n.pos.clone()
   if(n.mode!=='walk'||!n.deck(p.x,p.z)||n.fits(p.x,p.z,450))throw Error('Arch is walk-only')
   n.keys.add('KeyW')
   for(let i=0;i<20;i++)n.step(.05)
   n.clear()
   if(!n.deck(n.pos.x,n.pos.z)||n.pos.distanceTo(p)<3)throw Error('Walk blocked at arch')
   return n.view()
  })
  await t.id('fly')
  assert(await p.evaluate(()=>{
   const {nav:n,chart}=window.bk,{x,z,y}=n.pos
   return n.mode==='fly'&&!n.tween&&n.fits(x,z,y)&&chart.district(x,z)==='East River'
  }))
  log.views.push({width,height,framing,wall,arch})
  await p.evaluate(()=>{location.hash='east-river'})
 }
 await p.waitForFunction(()=>window.bk.nav.label==='East River'&&window.bk.land.active===0)
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
 console.log(name,log.manhattan,log.governors,log.views.map(v=>v.wall))
}finally{report(name,log);await t.end()}
