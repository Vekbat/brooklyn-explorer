import {launchBrowser} from './browser.mjs'
const opt=process.argv.slice(2)
const browser=await launchBrowser(opt.includes('wk'))
try{
const [width,height]=opt.includes('phone')?[390,844]:opt.includes('wide')?[1600,900]:[1280,800]
const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:opt.includes('phone'),isMobile:opt.includes('phone')})
const p=await ctx.newPage()
p.on('pageerror',e=>console.log('ERROR',e.message))
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,1700))})
p.on('requestfailed',q=>console.log('failed',q.url()))
const start=Date.now()
await p.goto(process.env.APP||'http://127.0.0.1:5178',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>window.bk&&window.bk.land.loaded>0,null,{timeout:30000})
console.log('ready',Date.now()-start)
if(!opt.includes('ui'))await p.addStyleTag({content:'#ui{display:none!important}'})
await p.waitForTimeout(1250)
for(const s of opt.filter(x=>x.includes(':')).length?opt.filter(x=>x.includes(':')):['start:']){
 const [name,args]=s.split(':')
 if(args){await p.evaluate(a=>window.bk.place(...a),args.split(',').map(Number));await p.waitForTimeout(1130)}
 console.log(name,await p.evaluate(()=>[window.bk.view(),window.bk.stats()]))
 await p.screenshot({path:'evidence/'+name+'.jpg',quality:94,timeout:15000})
}
}finally{await browser.close()}
