import {setup} from './browser.mjs'
const args=process.argv.slice(2)
const phone=args.includes('phone'),wide=args.includes('wide')
const wk=args.includes('wk')
const id=phone?wide?'landscape':'portrait':'chrome'
const t=await setup({wk,phone,width:phone?wide?844:390:1600,height:phone?wide?390:844:900,scale:phone?2:1,baseUrl:process.env.APP||'http://127.0.0.1:5178'})
try{
 console.log('Loaded',await t.go())
 const p=t.p
 const start=await p.evaluate(async()=>{
  const bk=window.bk
  const live=bk.hud.places.find(i=>i.title==='NYC Ferry')
  window.snap=(m,args)=>{
   const {nav,cam,ferry}=bk
   if(m!=null)ferry.distance=m
   ferry.group.visible=true
   if(m!=null)ferry.arrange()
   const [x,z,h,yaw,pitch]=args||[]
   const p=args?{x,z,h,yaw,pitch,mode:h<=2?'walk':'fly'}:live.point
   nav.jump(p,args?'':'NYC Ferry',true)
   ferry.update(cam,0)
   return {pose:bk.view(),boat:ferry.body.position.toArray(),speed:ferry.speed,near:ferry.near.visible,far:ferry.far.visible}
  }
  return {start:bk.ferry.distance,nt:bk.ferry.near.geometry.index.count/3,ft:bk.ferry.far.geometry.index.count/3}
 })
 console.log('geometry',start)
 const argsToShow=args.filter(i=>i.startsWith('only-')).map(i=>i.slice(5))
 const go=async(name,m,args)=>{
  // Optional 'only-landing' captures one named frame from the same state.
  if(argsToShow.length&&!argsToShow.includes(name))return
  console.log(name,await p.evaluate(([m,args])=>window.snap(m,args),[m,args]))
  await t.tick(1100)
  await t.shot('ferry-'+name)
 }
 await go('detail-'+id,null)
 if(!phone){
  await p.addStyleTag({content:'#ui{display:none!important}'})
  await go('profile',274.998,[-1523,-1281,5.1,346.1,-5.87])
  await go('stern',274.998,[-1545,-1305,6.5,103.24,-9.31])
  await go('bow',274.998,[-1508,-1309,3.5,248,-1.5])
  await go('above',274.998,[-1545,-1330,74,150,-66])
  await go('promenade',start.start,[-1192.6,-774.4,1.72,315,3])
  await go('landing',start.start,[-1046,-1386,6.7,272,5])
  await go('fulton',657,[-1040,-1363,1.72,306,5])
  await go('bridge',start.start,[-1098.59,-1598.84,1.72,230,-4])
  await go('river',start.start,[-1600,-1800,195,111,-15])
  await go('span',760)
  await go('downstream',3087)
 }
 console.log('errors',t.errors,t.warnings,t.failed)
}finally{await t.end()}
