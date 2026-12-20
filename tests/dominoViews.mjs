// Complete city in an isolated Playwright origin. Never overwrite dist/ or the
// leader's build. APP may point to an existing local viewer instead.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {build} from 'vite'
import {setup} from './browser.mjs'

const tmp='tmp/domino'
fs.mkdirSync(tmp,{recursive:true})
const out=process.env.APP?null:await build({cacheDir:tmp+'/vite',build:{write:false,copyPublicDir:false},logLevel:'error'})
const built=new Map(out?.output.map(o=>[o.fileName,o]))
const paths=JSON.parse(fs.readFileSync('data/northWalks.json')).routes
const root=path.resolve('public')
async function local(route){
 const name=new URL(route.request().url()).pathname.slice(1)||'index.html'
 const obj=built.get(name)
 if(obj){
  const contentType=name.endsWith('.html')?'text/html':name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':'font/woff2'
  return route.fulfill({contentType,body:obj.type==='chunk'?obj.code:Buffer.from(obj.source)})
 }
 const file=path.resolve(root,name)
 return file.startsWith(root+path.sep)&&fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404})
}

for(const wk of [false,true]){
 if(process.argv.includes('desktop')&&wk||process.argv.includes('phone')&&!wk)continue
 const client=await setup({wk,phone:wk,width:wk?390:1300,height:wk?844:820,scale:wk?2:1,
  baseUrl:(process.env.APP||'http://localhost/')+'#domino-park'})
 const {p,go,tick,id,view,end,errors,failed}=client
 try{
  if(out)await p.route('http://localhost/**',local)
  await go()
  await p.waitForFunction(()=>window.bk.life.generation>0&&window.bk.nav.label==='Domino Park')
  const counts=await p.evaluate(routes=>{
   const {scene,cam,streets,nav}=window.bk
   const group=scene.getObjectByName('Domino Park')
   if(!group?.getObjectByName('Domino Sugar · river sign'))throw Error('Missing river sign')
   // Include neighbouring hand-built barriers and automatically generated
   // street elements in the walk check using the final Navigation instance.
   let samples=0
   for(const line of routes)for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i]
    if(x>1430||z> -2395||z< -2840)continue
    const n=Math.ceil(Math.hypot(x-u,z-v)/.18)
    for(let j=0;j<=n;j++){
     const a=x+(u-x)*j/n,b=z+(v-z)*j/n,y=nav.floor(a,b)+1.72
     if(!nav.fits(a,b,y,true))throw Error('Route blocked at '+[a,b,streets.blockAt(a,b,y,.32)?.[0]])
     samples++
    }
   }
   const count=eye=>{
    let calls=0,triangles=0
    group.traverse(o=>{if(o.isLOD)o.update(eye)})
    group.traverseVisible(o=>{
     if(!o.isMesh)return
     calls++
     triangles+=(o.isInstancedMesh?o.count:1)*(o.geometry.index?.count??o.geometry.attributes.position.count)/3
    })
    return {calls,triangles}
   }
   const far=cam.clone()
   far.position.set(0,20,0);far.updateMatrixWorld()
   return {samples,distant:count(far),near:count(cam)}
  },paths)
  assert(counts.samples>1500)
  assert(counts.near.calls<=32&&counts.near.triangles<(wk?105000:118000))
  assert(counts.distant.calls<=9&&counts.distant.triangles<11000)
  console.log(wk?'Simulated touch WebKit':'Chromium',counts)
  for(const [width,height] of wk?[[390,844],[844,390]]:[[1300,820]]){
   await p.setViewportSize({width,height})
   await tick(300)
   for(const [place,x,z] of [['Domino Park',1254.89,-2627.01],['Domino cranes',1304.06,-2768.72]]){
    await id('places','.location')
    await p.locator('#query').fill(place)
    const item=p.locator('#results .place').first()
    if(wk)await item.tap()
    else await item.click()
    await p.waitForFunction(place=>window.bk.nav.label===place&&!window.bk.nav.tween,place)
    await tick(700)
    const initial=await view()
    assert(Math.hypot(x-initial[0],z-initial[2])<.1)
    assert(await p.evaluate(()=>{
     const {nav:n}=window.bk
     return n.mode==='walk'&&n.fits(n.pos.x,n.pos.z,n.pos.y,true)&&document.documentElement.scrollWidth<=innerWidth
    }))
    await p.screenshot({path:tmp+'/'+place.replaceAll(' ','-')+'-'+width+'.jpg',quality:94})
    if(wk){
     // WebKit supplies real tap events for Places. Exercise the continuous
     // joystick path with a pointer drag in this same touch context.
     const q=await p.locator('#stick').boundingBox(),x=q.x+q.width/2,y=q.y+q.height/2
     await p.mouse.move(x,y);await p.mouse.down()
     await p.mouse.move(x,y-38,{steps:5});await tick(430);await p.mouse.up()
    }else{
     await p.keyboard.down('w');await tick(400);await p.keyboard.up('w')
    }
    const moved=await view(),distance=Math.hypot(moved[0]-x,moved[2]-z)
    assert(distance>.23,'No movement from '+place)
    await p.mouse.move(width*.54,height*.46);await p.mouse.down()
    await p.mouse.move(width*.54-58,height*.46+8,{steps:5});await p.mouse.up()
    await tick(160)
    assert(Math.abs((await view())[3]-initial[3])>4)
    console.log(width,height,place,'travelled',distance.toFixed(2),'m')
   }
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(failed,[])
 }finally{await end()}
}
