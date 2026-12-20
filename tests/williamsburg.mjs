// Check the live movement rules at walking resolution, including the independent
// street-centre survey. A snap to a nearby point must not conceal a blockage.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setup,report} from './browser.mjs'
import {groundBudget} from './groundBudget.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const wk=process.argv.includes('wk'),phone=process.argv.includes('phone')
const t=await setup({wk,phone,...(phone?{width:380,height:580,scale:2}:{})})
const {p,id}=t
const tag='north-'+(wk?'wk':'chrome')+(phone?'-phone':'')
try{
 console.log('boot',await t.go())
 await p.waitForFunction(()=>window.bk.life.generation&&!window.bk.land.active)
 const results=await p.evaluate(({plan,fence})=>{
  const {nav:n,land,hud,chart}=window.bk
  const details=new Set(land.sections.map(s=>s.key))
  const pairs=a=>a.flatMap((x,i)=>i%2?[]:[[x,a[i+1]]])
  const paths=[...hud.paths.slice(4,6),pairs(plan.outward),pairs(plan.returning)]
  const invalid=[],checks=[]
  const fail=(...a)=>{if(invalid.length<20)invalid.push(a)}
  if(paths.length!==4)fail('paths',paths.length)
  for(const [i,path] of paths.entries()){
   n.route('North', 'walk',path,false,true)
   const length=n.trail.length,count=Math.ceil(length/.2)
   let max=0,blocked=0,prev,misses=0
   const tiles=new Set()
   for(let j=0;j<=count;j++){
    const d=length*j/count,[x,z]=n.sampleTrail(d)
    const key=Math.floor((x+128)/256)+'_'+Math.floor((z+128)/256)
    tiles.add(key)
    n.follow(d,.05)
    const {y}=n.pos
    if(!n.playing||n.mode!=='walk'||!n.fits(x,z,n.floor(x,z)+1.72,true)||Math.hypot(n.pos.x-x,n.pos.z-z)>.001){
     if(!blocked++)fail('obstacle',i,d,x,z,n.streets.blockAt(x,z,n.floor(x,z)+1.72,.32)?.[0])
    }
    if(!details.has(key)||!n.coverage.inside(x,z)){
     if(!misses++)fail('missing tile or gap',i,d,x,z,key)
    }
    if(j)max=Math.max(max,Math.abs(y-prev))
    prev=y
   }
   if(max>.16||length<[5000,4400,3700,3200][i])fail('grade or length',i,max,length)
   checks.push({length,max,count,blocked,misses,tiles:tiles.size})
   n.stopTrail()
  }
  for(const [a,b] of [[0,1],[1,0]])if(Math.hypot(...paths[a].at(-1).map((x,i)=>x-paths[b][0][i]))>.01)fail('open loop',a)
  const line=pairs(fence)
  let probes=0
  for(let j=1;j<line.length;j++){
   const [a,b]=line[j-1],dx=line[j][0]-a,dz=line[j][1]-b,l=Math.hypot(dx,dz),m=Math.ceil(l/50)
   for(let k=0;k<m;k++){
    const x=a+dx*(k+.5)/m,z=b+dz*(k+.5)/m
    const u=x+dz/l,v=z-dx/l
    if([6,8,14,22,29].includes(j)){
     if(!n.fits(x,z,n.floor(x,z)+1.72,true)||!n.validLand(u,v))fail('closed visitor portal',j,x,z)
    }else if(!n.streets.solid(x,z,n.floor(x,z)+1.72,.32))fail('gate',j,x,z)
    probes++
   }
  }
  if(!n.coverage.inside(1220,-1050)||!n.fits(1220,-1050,120))fail('Yard flyover')
  for(const place of hud.places.slice(53,61)){
   const {x,z}=place.point
   if(!n.coverage.inside(x,z)||!n.fits(x,z,n.floor(x,z)+1.72,true))fail('viewpoint',place.title,x,z)
  }
  for(const [x,z] of [[998,-786],[996.56,-772.11],[1047,-762]]){
   if(!n.coverage.inside(x,z)||chart.district(x,z)!=='Wallabout'||chart.street(x,z)!=='Flushing Ave')
    fail('forecourt',x,z,chart.district(x,z),chart.street(x,z))
  }
  if(chart.district(1085,-1966)!=='South Williamsburg')fail('Schaefer Landing pier')
  if(chart.street(1327,-1450)==='Washington Ave')fail('internal gate road')
  if(n.validLand(1290,-1454))fail('Kent gate return')
  for(const [x,z] of [[1250,-1540],[1210,-1620],[1190,-1720]]){
   if(!n.fits(x,z,n.floor(x,z)+1.72,true))fail('freight lot blocked',x,z)
  }
  for(const [x,z] of [[1292,-1550],[1259.5,-1650],[1230,-1740]]){
   if(!n.fits(x,z,n.floor(x,z)+1.72,true))fail('Kent sidewalk closed',x,z)
  }
  const stations=['bedfordav','marcyav'].map(q=>chart.addressMatches(q).filter(p=>p.sub.startsWith('Subway')).map(p=>p.title))
  if(stations.some(s=>!s.length)||chart.addressMatches('brooklynnavyyard').length)fail('stations or Yard',stations)
  for(const q of ['kentave','bedfordave','183bedfordave']){
   const found=chart.addressMatches(q)
   if(!found.length)fail('public address',q)
  }
  n.jump({mode:'fly',x:1281,z:-769,h:42,yaw:0,pitch:-88},'',true)
  n.land(innerWidth/2,innerHeight/2)
  if(n.mode!=='walk'||Math.hypot(n.pos.x-1281,n.pos.z+769)>2)fail('Yard landing')
  n.jump({mode:'fly',x:1210,z:-1620,h:42,yaw:0,pitch:-88},'',true)
  n.switch('walk')
  if(n.mode!=='walk'||Math.hypot(n.pos.x-1210,n.pos.z+1620)>.01)fail('walk inside Kent lot')
  n.home()
  return {checks,probes,stations,invalid}
 },{plan:read('williamsburg'),fence:read('yardFence')})
 console.log(JSON.stringify(results))
 report(tag,results)
 for(const [width,height,title] of phone?[[380,580,'Domino Park'],[580,380,'Williamsburg']]:[[1360,840,'Domino Park'],[1360,840,'Williamsburg']]){
  await p.setViewportSize({width,height})
  await id('places','.location')
  await p.locator('#query').fill(title)
  const item=p.locator('#results .place[aria-label="'+title+'"]')
  if(phone)await item.tap();else await item.click()
  await p.waitForFunction(name=>window.bk.nav.label===name&&window.bk.nav.mode==='walk'&&!window.bk.nav.tween,title)
  await p.waitForFunction(()=>{const {land,nav}=window.bk;return !land.active&&land.sections.some(s=>s.material&&Math.hypot(s.x-nav.pos.x,s.z-nav.pos.z)<182)})
  await t.shot(tag+'-'+width+'-'+title.split(' ')[0])
  await groundBudget(p)
  await id('map',phone?'.mapIcon':'.mini')
  await p.waitForFunction(()=>window.bk.chart.spots.some(s=>s.to.title==='Williamsburg'))
  await t.shot(tag+'-'+width+'-map')
  await id('nextZoom','#panel ')
  await id('close','#panel ')
 }
 await id('places','.location')
 await id('routes','#panel ')
 await id('route-4-go','#panel ')
 await p.waitForFunction(()=>window.bk.nav.trail?.title==='To Williamsburg'&&window.bk.nav.playing)
 assert.deepEqual(results.invalid,[])
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
}finally{await t.end()}
