import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'

// Exercise the published guide itself. A renamed, duplicated or mistyped link fails here.
const guide=readFileSync(new URL('../docs/PLACES.md',import.meta.url),'utf8')
const links=[...guide.matchAll(/\[([^\]]+)\]\((?:https:\/\/brooklyn-explorer-3bhkj\.vercel\.app|http:\/\/127\.0\.0\.1:4178)\/(#[a-z0-9-]+)\)/g)].map(([,title,hash])=>({title,hash}))
assert.equal(links.length,72)
assert.equal(new Set(links.map(v=>v.hash)).size,72)
const wk=process.argv.includes('wk'),phone=process.argv.includes('phone')
const log='placeLinks-'+(wk?'webkit':'chrome')+(phone?'-touch':'')
const start=new URL(process.env.APP||'http://127.0.0.1:4178')
start.hash='7-dekalb'
const t=await setup({wk,phone,baseUrl:start.href,reduce:false,scale:phone?2:1})
const {p,id}=t
const out={links:[],views:[],errors:t.errors,failed:t.failed}
const change=hash=>p.evaluate(hash=>new Promise(resolve=>{
 if(hash===location.hash)throw Error('Expected a new fragment')
 addEventListener('hashchange',()=>resolve(!!window.bk.nav.tween),{once:true})
 if(hash==='back')history.back()
 else location.hash=hash
}),hash)
const at=async title=>{
 const s=await p.evaluate(title=>{
  const {nav:n,hud}=window.bk
  const target=hud.places.find(v=>v.title===title).point
  const {x,y,z}=n.pos
  return {hash:location.hash,label:n.label,shown:document.querySelector('#where').textContent,x,z,
   distance:Math.hypot(x-target.x,z-target.z),correctMode:n.mode===target.mode,valid:n.fits(x,z,y,n.mode==='walk'),
   busy:!!(n.tween||n.trail||n.playing||n.paused||hud.dialog.open||!document.querySelector('#speedMenu').hidden)}
 },title)
 assert.equal(s.label,title)
 assert.equal(s.shown,title)
 assert.ok(s.distance<.01&&s.correctMode&&s.valid&&!s.busy,JSON.stringify(s))
 return s
}
try{
 await t.go()
 const names=await p.evaluate(()=>window.bk.hud.places.map(v=>v.title))
 assert.deepEqual(links.map(v=>v.title).sort(),names.sort())
 out.start=await at('7 DeKalb')
 assert.equal(out.start.hash,'#7-dekalb')
 await t.home()
 assert.equal((await at('City Point')).hash,'#7-dekalb')

 // Interrupt the approach to a reverse walk while Places is open.
 await p.evaluate(()=>{const h=window.bk.hud;h.handle('route-0-back');h.handle('places')})
 assert.ok(await p.evaluate(()=>!!window.bk.nav.tween&&window.bk.nav.paused))
 assert.equal(await change('#washington-street'),true)
 await p.waitForFunction(()=>!window.bk.nav.tween,null,{timeout:10000})
 out.interrupted=await at('Washington Street')
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForFunction(()=>window.bk.nav.reduced)
 await change('')
 assert.equal((await at('City Point')).hash,'')
 await id('speed')
 assert.equal(await change('#7-dekalb-from-above'),false)
 await at('7 DeKalb from above')
 await change('back')
 out.back=await at('City Point')
 assert.equal(out.back.hash,'')
 await p.evaluate(()=>window.bk.hud.saved.push({...window.bk.hud.places[1],title:'Private stop'}))
 await id('places','.location')
 const original=await t.view()
 out.ignored=['#private-stop','#%E0%A4%A','#constructor','#__proto__','#-22,80,350','#7-dekalb?zoom=3','#unknown']
 for(const hash of out.ignored){
  await change(hash)
  assert.deepEqual(await t.view(),original)
  assert.equal(await p.evaluate(()=>window.bk.hud.panel),'places')
 }
 for(const {title,hash} of links){
  assert.equal(await change(hash),false)
  const actual=await at(title)
  assert.equal(actual.hash,hash)
  out.links.push({title,hash,distance:actual.distance})
 }
 // The Barclays camera is selected at navigation time for the current orientation.
 for(const [width,height] of [[678,466],[380,580]]){
  await p.setViewportSize({width,height})
  await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height])
  await change('#barclays-center')
  out.views.push({width,height,...await at('Barclays Center')})
  await change('#fort-greene-park')
  await at('Fort Greene Park')
 }
 assert.notEqual(out.views[0].x,out.views[1].x)
 await id('places','.location')
 await id('routes')
 await id('route-0-go')
 assert.ok(await p.evaluate(()=>!!window.bk.nav.trail))
 await change('#city-point')
 await at('City Point')
 await p.waitForFunction(()=>window.bk.land.active===0)
 assert.deepEqual(t.errors,[])
 assert.deepEqual(t.failed,[])
 out.ok=true
 console.log('PASS',log,out.links.length,'curated launches, Back, invalid fragments, transitions, routes and rotation')
}finally{report(log,out);await t.end()}
