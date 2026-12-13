import {setup} from './browser.mjs'
const args=process.argv.slice(2)
const phone=args.includes('phone'),wk=args.includes('wk')
const T=await setup({width:phone?390:1440,height:phone?844:900,scale:phone?2:1,wk,phone})
try{
 const {p,go,end,shot,tick}=T
 console.log('ready',await go())
 const places=await p.evaluate(()=>window.bk.hud.places.map(p=>[p.title,p.point]))
 const district=[
 ['Downtown',[-202,333,252,40,-31]],
 ['Heights',[-1694,-400,188,70,-22]],
 ['DUMBO',[-913,-1764,145,129,-26]],
 ['FortGreene',[833,412,206,319,-20]],
 ['Boerum',[-569,951,161,25,-22]],
 ['Cobble',[-1514,571,150,58,-25]],
 ['Vinegar',[407,-1710,149,236,-23]],
 ['WTC',[-1187,-788,1.72,315,2]],
 ['Manhattan',[-1134,-800,190,313,-7]],
 ['ManhattanAerial',[-191,-119,418,315,-16]],
 ['Flatbush',[48,328,160,22,-18]],
 ['BrooklynTower',[-231,405,195,38,1]],
 ['Roofline',[480,-46,282,262,-19]],
 ['Waterfront',[-1370,-1590,212,118,-18]]
 ]
 const cameras=[...places.map(([name,v],i)=>[String(i).padStart(2,'0')+'-'+name.replace(/[^a-zA-Z0-9]/g,''),[v.x,v.z,v.h,v.yaw,v.pitch]]),...district.map(([t,c])=>['A-'+t,c])]
 if(!args.includes('ui'))await p.addStyleTag({content:'#ui {display:none!important}'})
 await tick(1150)
 for(const [name,point] of cameras){
  if(args.some(v=>v.startsWith('match='))&&!args.some(v=>v.startsWith('match=')&&new RegExp(v.slice(6),'i').test(name)))continue
  await p.evaluate(({tag,pos})=>{
   const b=window.bk
   const destination=b.hud.places[Number(tag)]
   if(destination){
    if(!b.nav.jump(destination.point,destination.title,true))throw Error('Unreachable capture '+destination.title)
   }else b.place(...pos)
  },{tag:name.split('-')[0],pos:point})
  // Reduced motion normally omits transit. For its own guide photo, show
  // the real B25 at its opening Hoyt dwell without advancing the river clock.
  const transit=name.endsWith('-FultonMallbuses')
  const before=transit&&await p.evaluate(()=>{
   const {nav,traffic}=window.bk
   const state={paused:nav.paused,enabled:traffic.enabled}
   nav.paused=true;traffic.enabled=true
   return state
  })
  if(transit)await p.waitForFunction(()=>window.bk.buses.rows[0]?.group.visible)
  await tick(780)
  await p.waitForFunction(()=>window.bk.land.active===0,null,{timeout:10000})
  await tick(220)
  console.log(name)
  await shot((args.find(v=>v.startsWith('prefix='))?.slice(7)||'audit')+'-'+name)
  if(before)await p.evaluate(({paused,enabled})=>{
   window.bk.nav.paused=paused;window.bk.traffic.enabled=enabled
  },before)
 }
 console.log(T.errors,T.failed)
}finally{await T.end()}
