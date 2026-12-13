// Recreate the Roebling Rink checks against an integrated local viewer.
// Touch WebKit emulates the viewport, taps and a synthetic joystick drag.
import {setup} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const baseUrl=process.env.APP||'http://127.0.0.1:5178'
const mode=process.argv[2]
const log=[]
for(const [suffix,wk,width,height] of [['chrome',false,1360,840],['portrait',true,390,844],['landscape',true,844,390]]){
 if(mode&&mode!==suffix)continue
 const t=await setup({wk,phone:wk,width,height,scale:wk?2:1,baseUrl})
 const {p,id,go,shot,tick}=t
 try{
  p.on('requestfailed',q=>console.error('Failed request',q.url(),q.failure()))
  // Vite can reload when another contributor edits an unrelated module.
  // Keep each page on the modules it loaded at launch during its input test.
  if(baseUrl==='http://127.0.0.1:5178')await p.routeWebSocket('ws://127.0.0.1:5178/**',()=>{})
  await go()
  await p.waitForFunction(()=>window.bk?.life?.generation>0)
  const choose=async()=>{
   await id('places')
   await p.locator('#query').fill('Roebling')
   const b=p.getByRole('button',{name:'Roebling Rink',exact:true})
   if(wk)await b.tap()
   else await b.click()
   await p.waitForFunction(()=>window.bk?.nav?.label==='Roebling Rink'&&!window.bk.nav.tween)
   await tick(750)
  }
  await choose()
  const r=await p.evaluate(()=>{
   const b=window.bk,n=b.nav,root=b.scene.getObjectByName('Roebling Rink')
   const len=Math.hypot(.6917,.7222),dx=.6917/len,dz=.7222/len
   const at=(u,d)=>[-960.25+u*dx-d*dz,-1454.4+u*dz+d*dx]
   const fits=(x,z,y)=>n.fits(x,z,y,true)
   const out={x:n.pos.x,y:n.pos.y,z:n.pos.z,yaw:n.yaw,pitch:n.pitch,mode:n.mode,
    fits:fits(n.pos.x,n.pos.z,n.pos.y),inside:root.getObjectByName('Scored ice')!=null,
    layers:root.children.map(o=>o.getCurrentLevel()),figures:0,triangles:0,meshes:0,walks:[],hazards:[]}
   root.traverse(o=>{
    if(!o.isMesh)return
    const count=o.isInstancedMesh?o.count:1
    if(o.name.startsWith('On ice · '))out.figures+=count
    out.triangles+=count*(o.geometry.index||o.geometry.attributes.position).count/3
    out.meshes++
   })
   const walk=(name,path,ref=5)=>{
    for(const reverse of [false,true]){
     const p=reverse?[...path].reverse():path
     let y=n.floor(...at(...p[0]),ref)+1.72,step=0,total=0,errors=0,first=null
     for(let i=1;i<p.length;i++){
      const [u,d]=p[i-1],[U,D]=p[i],count=Math.ceil(Math.hypot(U-u,D-d)/.125)
      for(let j=1;j<=count;j++){
       const a=u+(U-u)*j/count,e=d+(D-d)*j/count,[x,z]=at(a,e)
       const h=n.floor(x,z,y)+1.72
       const gap=Math.abs(h-y)
       if(!fits(x,z,h)||gap>.63){errors++;first??={a,e,h,y,gap}}
       step=Math.max(step,gap);y=h;total++
      }
     }
     out.walks.push({name,reverse,samples:total,errors,first,maxStep:+step.toFixed(4)})
    }
   }
   const stairs=[[75,6.67],[59.6,6.67]]
   walk('steps to south aisle and ice',[...stairs,[59.6,-5.13],[52,-5.13],[26,-5.13],[26,6.7],[54,6.7]])
   walk('steps to north aisle and ice',[...stairs,[59.6,-15.44],[25.45,-15.44],[25.45,-17.95],[54,-17.95]])
   walk('northeast stair and ice',[[71,-22.75],[59.6,-22.75],[59.6,-15.44],[25.45,-15.44]])
   walk('plaza northeast side',[[21,-21.78],[51,-21.78],[56,-25.1],[65,-25.1],[67,-21.78],[76,-18.96]])
   walk('plaza cross passage',[[16.28,-26.31],[16.28,11.02]])
   walk('under upper deck',[[42,-17.35],[42,6.01]])
   walk('upper boardwalk',[[95,0],[27,0]],43)
   const [x,z]=at(42,0)
   out.under=n.floor(x,z,5);out.over=n.floor(x,z)
   for(const [u,d] of [[56.84,-8],[23.92,-3],[34,-19.08],[41,7.75],[28.46,-19.59],[68.63,-29.34],[35,-19.08],[80,-12.86],[60.44,-9],[19.75,7.82],[10,3],[57.7,-21.78],[62,-23.57],[17.35,-29.27],[47.76,-24.54]]){
    const [a,e]=at(u,d)
    if(!b.streets.solid(a,e,n.floor(a,e,5)+1.72,.32))out.hazards.push([u,d])
   }
   out.pathHits=0;out.pathSamples=0
   const paths=b.hud.paths
   for(let k=0;k<paths.length;k++){
    const p=paths[k]
    for(let i=1;i<p.length;i++){
     const [a,e,h]=p[i-1],[A,E,H]=p[i],N=Math.ceil(Math.hypot(A-a,E-e))
     for(let j=1;j<=N;j++){
      const x=a+(A-a)*j/N,z=e+(E-e)*j/N,y=k===3?h+(H-h)*j/N:n.floor(x,z,5)+1.72
      for(const shell of b.streets.candidates(x,z))
       if(shell[0]<=-24500&&shell[0]>-24700&&y<shell[3]+.3&&b.streets.touches(shell,x,z,.32))out.pathHits++
      out.pathSamples++
     }
    }
   }
   return out
  })
  console.log(suffix,JSON.stringify(r))
  await shot('rink-'+suffix)
  assert.equal(r.mode,'walk')
  assert.equal(r.y,5.26)
  assert.equal(r.fits,true);assert.equal(r.inside,true)
  assert.ok(r.layers.every(x=>x===0))
  assert.equal(r.under,3.54);assert(r.over>38&&r.over<44)
  assert.equal(r.figures,wk?6:11)
  assert.deepEqual(r.hazards,[])
  assert.ok(r.walks.every(w=>w.errors===0),JSON.stringify(r.walks.filter(w=>w.errors)))
  assert.equal(r.pathHits,0)
  if(wk){
   await p.evaluate(()=>{
    const stick=document.querySelector('#stick'),box=stick.getBoundingClientRect()
    const drag=(action,y)=>stick.dispatchEvent(new PointerEvent('pointer'+action,{pointerId:27,
     pointerType:'touch',clientX:box.x+box.width/2,clientY:box.y+box.height/2+y,
     bubbles:true,button:action==='down'?0:-1,buttons:action==='up'?0:1,isPrimary:true}))
    drag('down',0);drag('move',-36)
    window.endStick=()=>drag('up',-36)
   })
   await tick(493)
   await p.evaluate(()=>window.endStick())
  }else{
   await p.keyboard.down('w');await tick(493);await p.keyboard.up('w')
  }
  const [x,y,z,yaw]=await t.view()
  r.moved=Math.hypot(x-r.x,z-r.z)
  assert(r.moved>.28&&y===5.26)
  await p.mouse.move(width*.6,height*.48);await p.mouse.down()
  await p.mouse.move(width*.6-80,height*.48+23,{steps:6});await p.mouse.up()
  r.turn=Math.abs((await t.view())[3]-yaw);assert(r.turn>6)
  await id('fly')
  await p.evaluate(()=>{
   const b=window.bk
   b.place(-919.80,-1428.07,6.5,316,-66)
  })
  assert.equal(await p.evaluate(()=>window.bk.nav.mode),'fly')
  await tick(350)
  if(wk)await p.touchscreen.tap(width*.5,height*.5)
  else await p.mouse.click(width*.5,height*.5)
  await tick(450)
  r.landed=await p.evaluate(()=>[window.bk.nav.mode,window.bk.nav.pos.y])
  assert.deepEqual(r.landed,['walk',5.26])
  const current=await t.view()
  assert(Math.hypot(current[0]+919.8,current[2]+1428.07)<5)
  await id('orbit');await tick(150)
  assert.equal(await p.evaluate(()=>window.bk.nav.mode),'orbit')
  await choose()
  if(!wk){
   await p.addStyleTag({content:'#ui{display:none!important}'})
   for(const [label,pose] of [['plaza',[-904.81,-1434.11,1.72,285,8]],['overlook',[-889.89,-1437.32,17.76,269,-20]],['gate',[-912.18,-1411.82,1.72,310,0]],['blade',[-919.80,-1428.07,1.72,316,4]]]){
    await p.evaluate(a=>window.bk.place(...a),pose)
    await tick(800);await shot('rink-'+label)
   }
  }
  await p.evaluate(()=>window.bk.nav.home())
  await tick(450)
  r.far=await p.evaluate(()=>window.bk.scene.getObjectByName('Roebling Rink').children.map(o=>o.getCurrentLevel()))
  assert(r.far.every(x=>x===1))
  r.errors=t.errors;r.failed=t.failed;r.warnings=t.warnings
  assert.deepEqual(t.errors,[]);assert.deepEqual(t.failed,[])
  log.push({...r,suffix,wk,width,height})
 }finally{
  await t.end()
 }
}
fs.writeFileSync('evidence/rink-check'+(mode?'-'+mode:'')+'.json',JSON.stringify(log,null,2)+'\n')
