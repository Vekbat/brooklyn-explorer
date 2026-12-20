// Run against the local production server, including from a freshly extracted archive.
// Only built-in Node modules are needed. No source assets or browser cache are used.
import assert from 'node:assert/strict'
import {get} from 'node:http'
import {relative,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readdir,readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'

const server = new URL(process.env.APP || 'http://127.0.0.1:4178/')
assert.equal(server.protocol, 'http:')
assert.equal(server.hostname, '127.0.0.1')
const root = new URL('../dist/', import.meta.url)
const all = new Set((await readdir(root, {recursive:true, withFileTypes:true}))
 .filter(d=>d.isFile()).map(d=>[relative(fileURLToPath(root),d.parentPath),d.name]
 .filter(Boolean).join(sep).split(sep).join('/')))
const request = (name,headers) => new Promise((resolve,reject)=>{
 const url = new URL(name === 'index.html' ? '/' : '/'+name.split('/').map(encodeURIComponent).join('/'),server)
 const q = get(url,{headers}, res=>{
  const chunks=[]
  res.on('data',d=>chunks.push(d))
  res.on('error',reject)
  res.on('end',()=>resolve({data:Buffer.concat(chunks), status:res.statusCode, h:res.headers}))
 })
 q.setTimeout(12000,()=>q.destroy(Error('Timeout '+name)))
 q.on('error',reject)
})
let resources=0, variants=0, cached=0, size=0, wire=0
for(const name of Array.from(all).sort()){
 if(name.endsWith('.gz'))continue
 const src = await readFile(new URL(name,root))
 const raw = await request(name,{'accept-encoding':'gzip;q=0, identity'})
 assert.equal(raw.status,200,name)
 assert.equal(raw.h['content-encoding'],undefined,name)
 assert.equal(Number(raw.h['content-length']),src.length,name)
 assert.ok(raw.data.equals(src),'Original changed '+name)
 assert.ok(raw.h.etag,name)
 size+=src.length
 resources++
 const headers={'accept-encoding':'gzip, deflate'}
 const file=await request(name,headers)
 assert.equal(file.status,200,name)
 assert.equal(file.h['content-type'],raw.h['content-type'],name)
 wire+=file.data.length
 if(all.has(name+'.gz')){
  assert.equal(file.h['content-encoding'],'gzip',name)
  assert.ok(file.data.equals(await readFile(new URL(name+'.gz',root))),'Variant changed '+name)
  assert.ok(gunzipSync(file.data).equals(src),'Compressed content changed '+name)
  assert.notEqual(file.h.etag,raw.h.etag,name)
  variants++
 }else assert.ok(file.data.equals(src),'Negotiated response changed '+name)
 const again=await request(name,{...headers,'if-none-match':file.h.etag})
 assert.equal(again.status,304,name)
 assert.equal(again.data.length,0,name)
 cached++
}
assert.equal(resources+variants,all.size)
assert.ok(variants>0 && all.has('index.html'))
console.log(JSON.stringify({resources,variants,cached,size,wire,files:all.size}))

// Optional integration check. Keep the default transport verifier usable in
// prebuilt copies on a machine with Node alone.
if(process.argv.includes('--browser')){
 const {setup,report}=await import('./browser.mjs')
 const wk=process.argv.includes('wk'),phone=wk||process.argv.includes('phone')
 const t=await setup({wk,phone,baseUrl:server.href})
 const paths=new Set(),external=[]
 await t.ctx.route('**/*',async route=>{
  const url=new URL(route.request().url())
  if(url.protocol==='data:'||url.protocol==='blob:')return route.continue()
  if(url.origin!==server.origin){
   external.push(url.origin)
   return route.abort()
  }
  paths.add(url.pathname)
  return route.continue()
 })
 try{
  await t.go()
  for(const [hash,title] of [['#roebling-rink','Roebling Rink'],['#nyc-ferry','NYC Ferry'],['#boerum-hill','Boerum Hill']]){
   await t.p.evaluate(h=>{location.hash=h},hash)
   await t.p.waitForFunction(title=>{
    const {nav,land,life}=window.bk
    return nav.label===title&&!nav.tween&&land.active===0&&!life.pending
   },title)
   await t.tick(180)
  }
  for(const key of ['atlas','coredist','buildings','skyline'])assert(paths.has('/world/'+key+'.bin'),key)
  // Exercise the lazy interior chunk offline and interrupt it with a public
  // link. The outdoor loop must resume before the new destination renders.
  await t.id('places','.location')
  await t.id('discover','#panel ')
  await t.id('enter-dime','#panel ')
  await t.p.waitForSelector('dialog.interior[open]')
  const before=await t.p.evaluate(()=>window.bk.timing.frames)
  await t.p.evaluate(()=>{location.hash='the-promenade'})
  await t.p.waitForFunction(before=>{
   const {nav,timing}=window.bk
   return !document.querySelector('dialog.interior')&&!nav.paused&&!nav.tween&&
    nav.label==='The Promenade'&&timing.frames>before
  },before)
  assert(paths.size>40)
  assert.deepEqual(external,[]);assert.deepEqual(t.failed,[]);assert.deepEqual(t.errors,[])
  report('local-playback-'+(wk?'webkit-touch':'chrome'),{resources,variants,cached,size,wire,requests:paths.size,external})
  console.log('Local assets only',paths.size,'requests')
 }finally{await t.end()}
}
