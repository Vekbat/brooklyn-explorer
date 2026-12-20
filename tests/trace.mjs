import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const T=await setup({wk:process.argv.includes('wk'),phone:process.argv.includes('phone'),reduce:false})
const {p,go,end}=T
try{
 console.log('ready',await go())
 const trace=await p.evaluate(()=>{
  const {nav:n,streets,chart,hud}=window.bk
  const sections=[]
  const poses=[]
  const paths=hud.paths
  const xyz=(p)=>[p.x,p.y,p.z].map(v=>Number(v.toFixed(2)))
  const sample=()=>{
   const {x,y,z}=n.pos
   return {xyz:xyz(n.pos),floor:+n.floor(x,z,y).toFixed(2),wall:streets.solid(x,z,y,.2),district:chart.district(x,z)}
  }
  n.changed=()=>{}
  n.menu=()=>{}
  n.notice=msg=>console.log(msg)
  for(let index=0;index<paths.length;index++){
   for(const rev of [false,true]){
    const walking=index!==3
    n.route('trace',walking?'walk':'fly',paths[index],rev,true)
    const count=Math.ceil(n.trail.length/(walking?.20:.52))
    const step=n.trail.length/count
    const pass=new Set()
    const failures=[],bad=[]
    let high=0,hop=0,mx=0,hiSpot=[],hopSpot=[],mind=999,clipped=0
    for(let i=0;i<=count;i++){
     const t=i*step,prev=n.pos.clone()
     n.follow(t,step/(walking?3.8:63))
     const {x,y,z}=n.pos
     if(!n.playing){failures.push(['stopped',t,sample()]);break}
     const change=Math.abs(y-prev.y),dist=Math.hypot(x-prev.x,z-prev.z)
     if(change>high){high=change;hiSpot=xyz(n.pos)}
     if(dist>hop){hop=dist;hopSpot=xyz(n.pos)}
     if(i%10===0)pass.add(chart.district(x,z))
     const v=streets.solid(x,z,y,.16)
     if(v)clipped++
     if((v||!n.fits(x,z,y,walking)||walking&&!n.validLand(x,z)||change>(walking?.32:1.5)||dist>step+.012)&&bad.length<5)bad.push([t.toFixed(2),sample(),change.toFixed(3),dist.toFixed(3)])
     if(!Number.isFinite(x+y+z+n.yaw+n.pitch))throw Error('Invalid pose')
     mx=Math.max(mx,Math.abs(n.pitch));mind=Math.min(mind,n.h)
    }
    sections.push({index,rev,count,step,meters:n.trail.length,pass:[...pass],arrived:sample(),failures,bad,clipped,high,hiSpot,hop,hopSpot,mind})
   }
  }
  n.stopTrail()
  for(const s of hud.places){
   n.home()
   n.jump(s.point,s.title,false)
   let steps=0,inside=0,first
   while(n.tween&&steps<300){
    n.step(1/60);steps++
    if(streets.solid(n.pos.x,n.pos.z,n.pos.y,.04)){
     inside++
     if(!first)first=sample()
    }
   }
   const d=Math.hypot(n.pos.x-s.point.x,n.pos.z-s.point.z)
   poses.push({name:s.title,stats:sample(),d,steps,inside,first})
  }
  const walkout=[]
  for(const [x,z,a] of [[110,107,93],[138,107,93],[168,111,93.3],[-31,134,80],[-472,385,293]]){
   n.jump({x,z,mode:'walk',h:1.72,yaw:a,pitch:2},'',true)
   n.keys.add('KeyW')
   const front=sample()
   const pass=[front]
   for(let i=0;i<3000;i++){
    n.step(1/30)
    if(i%300===299)pass.push(sample())
   }
   walkout.push({pass})
   n.keys.clear()
  }
  return {sections,poses,walkout,addressCount:chart.addresses.length}
 })
 report(T.wk?'trace-wk':'trace',trace)
 for(const r of trace.sections)console.log(r.index,r.rev,Math.round(r.meters),r.pass,r.clipped,'max dy',r.high.toFixed(3),r.hiSpot,r.hop.toFixed(2),'issues',r.failures.length,r.bad.length)
 for(const u of trace.poses)if(u.d>.2||u.inside||u.stats.wall)console.log('destination',u.name,u.stats.xyz,'snap',u.d,'clipping',u.inside,u.first?.xyz)
 for(const u of trace.walkout)console.log('walk',u.pass[0].xyz,'to',u.pass.at(-1).xyz,[...new Set(u.pass.map(v=>v.district))])
 console.log('addresses',trace.addressCount)
 assert.equal(trace.sections.length,18)
 for(const s of trace.sections){
  assert.equal(s.failures.length+s.bad.length+s.clipped,0,JSON.stringify(s))
  assert.ok(s.mind>1.68)
  assert.ok(s.meters>[880,1500,1250,3200,5000,4400,2900,2300,2200][s.index])
 }
 for(const v of trace.poses)assert.ok(!v.stats.wall&&!v.inside&&v.d<1,JSON.stringify(v))
 assert.ok(trace.walkout.some(w=>w.pass[0].district==='Downtown Brooklyn'&&w.pass.at(-1).district==='Fort Greene'&&w.pass.at(-1).xyz[0]-w.pass[0].xyz[0]>300))
 assert.ok(trace.addressCount>11000)
 assert.deepEqual(T.errors,[])
}finally{await end()}
