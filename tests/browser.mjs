import {chromium,webkit} from 'playwright'
import fs from 'node:fs'
const base=process.env.APP||'http://127.0.0.1:4178'
// Playwright's headless shell can run WebGL on SwiftShader even on Macs
// with Metal available. Use the full bundled build with its new headless mode.
const missing=error=>/not found|doesn't exist|not installed|ENOENT|executable.*missing/i.test(String(error))
async function bundled(){
 try{return await chromium.launch({channel:'chromium',headless:true})}
 catch(error){
  if(!missing(error))throw error
  return chromium.launch({headless:true}) // installations with only the shell
 }
}
export async function launchBrowser(wk=false){
 if(process.env.BROOKLYN_XVFB==='1'){
  // Headed browsers on the Linux runner use Mesa through the virtual display.
  return wk?webkit.launch({headless:false}):chromium.launch({headless:false,
   args:['--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist','--enable-webgl']})
 }
 if(wk)return webkit.launch()
 if(process.env.BUNDLED_CHROMIUM)return bundled()
 try{return await chromium.launch({channel:'chrome',headless:true})}
 catch(error){
  if(!missing(error))throw error
  return bundled()
 }
}
export async function setup(opts={}){
 const {wk=false,phone=false,width=phone?390:1360,height=phone?844:840,scale=1,reduce=true,baseUrl=base}=opts
 const errors=[],warnings=[],failed=[]
 const browser=await launchBrowser(wk)
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:scale,hasTouch:phone,isMobile:phone,reducedMotion:reduce?'reduce':'no-preference'})
 const p=await ctx.newPage()
 const debug=!!process.env.DEBUG_APP
 p.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)})
 p.on('console',m=>{
  if(m.type()==='error'){errors.push(m.text().slice(0,800));console.log('Error',errors.at(-1))}
  if(m.type()==='warning'){warnings.push(m.text().slice(0,800));if(debug)console.log('WARN',warnings.at(-1))}
 })
 p.on('requestfailed',q=>{failed.push(q.url());if(debug)console.log('fail',q.url())})
 const id=async(action,selector='')=>{
  const b=p.locator((selector||'')+'[data-action="'+action+'"]:visible').first()
  if(phone)await b.tap({timeout:3600});else await b.click({timeout:3600})
 }
 const home=async()=>{
  if(phone){await id('places','.location');await id('goHome')}
  else await id('home')
 }
 const shot=async name=>{await p.screenshot({path:'evidence/'+name+'.jpg',quality:94,timeout:15000})}
 const go=async ()=>{
  const t=Date.now()
  await p.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:30000})
  await p.waitForFunction(()=>!!window.bk&&window.bk.land.loaded>0,null,{timeout:28000})
  return Date.now()-t
 }
 const view=()=>p.evaluate(()=>window.bk.view())
 const tick=async(ms=250)=>await p.waitForTimeout(ms)
 const end=async()=>{await browser.close()}
 return {browser,ctx,p,id,home,shot,go,view,tick,end,errors,warnings,failed,baseUrl,phone,wk}
}
export function report(name,values){
 fs.mkdirSync('evidence/logs',{recursive:true})
 fs.writeFileSync('evidence/logs/'+name+'.json',JSON.stringify(values,null,2)+'\n')
}
