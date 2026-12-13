// Optional silent tour captured directly from the running production viewer.
// Chromium hands the actual WebGL frames to a local H.264 encoder. The
// simulated clock is advanced at exactly 30 Hz, independent of encoding speed.
import {launchBrowser} from '../tests/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const args=process.argv.slice(2)
const draft=args.includes('--boards'),quick=args.includes('--quick')
const width=draft||quick?960:1920,height=width*9/16,fps=30
const base=process.env.APP||'http://127.0.0.1:4178'
const emit=args.find(a=>a.startsWith('out='))?.slice(4)||'Brooklyn-tour.mp4'
const clips=[
 // caption, geography, duration, camera poses [x, z, ground-relative h, yaw, pitch, magnification]
 ['City Point','DOWNTOWN BROOKLYN',4.6,[-31.70,130.91,1.72,23,12,1.11],[-31.44,130.83,1.72,29.3,23,1.06]],
 ['7 DeKalb','FLEET STREET',3.5,[14.61,60.79,1.72,-8.8,4.6,1.124],[14.994,59.53,1.72,-9.1,6.8,1.039]],
 ['Albee Square','CITY POINT',5.1,[-31.44,130.83,1.72,27.5,19.5,1.07],[-55,116,94,38,-4,1.15]],
 ['The Brooklyn Tower','DOWNTOWN SKYLINE',4.7,[-394,599,254,29,-14,1.16],[-353,568,280,31,-17,1.14]],
 ['Prison Ship Martyrs’ Monument','FORT GREENE PARK',3.8,[607.04,-64.7,1.72,48,22.41,1.02],[610.62,-68.12,1.72,45,25,1.015]],
 ['Bergen Street','BOERUM HILL',3.6,[-332,623.2,1.72,62,10,1.03],[-331,621.83,1.72,56,14,1.09]],
 ['Verandah Place','COBBLE HILL PARK',3.8,[-1076.85,319.31,1.72,-70,1,1.11],[-1078.23,317.79,1.72,-63,6,1.049]],
 ['The Promenade','BROOKLYN HEIGHTS',4,[-1192.6,-774.4,1.72,4,0,1.21],[-1191,-778.3,1.72,-11,1,1.17]],
 ['Fulton Ferry Landing','BROOKLYN BRIDGE PARK',4.2,[-1040,-1363,1.72,32,11,1.09],[-1039.19,-1366.2,1.72,22,15,1.03]],
 ['Washington Street','DUMBO',4.2,[-558.6,-1344.29,1.72,4.05,5,1.16],[-557.12,-1348.9,1.72,3.1,9.5,1.24]],
 ['Hudson Avenue','VINEGAR HILL',3.6,[156.84,-1383.78,1.72,130,8,1.03],[158.7,-1382.91,1.72,125,11,1.115]],
 ['Brooklyn Bridge','PEDESTRIAN WALKWAY',4.4,[-914.5,-1406.55,1.72,315.1,8,1.13],[-921.31,-1413.82,1.72,316.2,17,1.08]],
 ['Brooklyn','EAST RIVER',5.6,[-1615,-1794,172,112,-11,1.21],[-1551,-1728,212,116,-16,1.215]]
]
const selected=clips.filter((_,i)=>!args.some(a=>a.startsWith('only='))||args.includes('only='+i))
if(!selected.length)throw Error('No matching scene')
const metadata=[';FFMETADATA1','title=Brooklyn Explorer','comment=Exterior reconstruction of Brooklyn for December 13, 2026. Simulated winter light. Aerial imagery © City of New York, NYC OTI, March 2024. Reprojected, cropped and color adjusted. https://finder.nyc.gov/nyc-lib/tiles/index.html CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . NYC Open Data, MapPLUTO, MTA and NOAA. Materials and models from Poly Haven and Mint. See docs/SOURCES.md in Brooklyn Explorer.']
let frameNumber=0
for(const [name,,duration] of selected){
 const end=frameNumber+Math.round(duration*fps)
 metadata.push('[CHAPTER]','TIMEBASE=1/'+fps,'START='+frameNumber,'END='+end,'title='+name)
 frameNumber=end
}
const chapters='data:application/octet-stream;base64,'+Buffer.from(metadata.join('\n')+'\n').toString('base64')
const warmups=draft?24:33
const report=[]
const browser=await launchBrowser()
let encoder
try{
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference'})
 const p=await ctx.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 p.on('requestfailed',r=>errors.push(r.url()))
 await p.addInitScript(()=>{
  const original=window.requestAnimationFrame.bind(window)
  const q=[]
  window.tour={step:0,manual:false,time:0}
  window.requestAnimationFrame=fn=>original(t=>{
   if(window.tour.manual)q.push(fn)
   else fn(t)
  })
  window.tour.take=()=>{
   window.tour.time=performance.now()
   window.tour.manual=true
   window.requestAnimationFrame=fn=>q.push(fn)
  }
  window.tour.stepBy=(step)=>{
   window.tour.time+=step
   for(const f of q.splice(0))f(window.tour.time)
  }
 })
 await p.goto(base,{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.bk&&!window.bk.life.pending&&window.bk.land.loaded>0)
 await p.evaluate(async()=>{
  await Promise.all([document.fonts.load('600 56px "Inter Variable"'),document.fonts.load('500 24px "IBM Plex Mono"')])
  window.bk.hud.dismiss()
  const t=window.tour,b=window.bk
  t.board=document.createElement('canvas')
  t.board.width=innerWidth;t.board.height=innerHeight
  t.pen=t.board.getContext('2d',{alpha:false})
  t.pen.scale(innerWidth/1920,innerWidth/1920)
  b.timing.scale=1;b.timing.resize()
  b.timing.activeUntil=Infinity
  t.take()
 })
 await p.waitForTimeout(160)
 mkdirSync('cache/boards',{recursive:true})
 mkdirSync('evidence/logs',{recursive:true})
 if(!draft){
  encoder=spawn(process.env.FFMPEG||'ffmpeg',['-y','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-f','ffmetadata','-i',chapters,'-map','0:v:0','-map_chapters','1','-map_metadata','1','-an','-c:v','libx264','-crf',quick?'20':'18','-maxrate','18M','-bufsize','31M','-threads','4','-preset','medium','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',emit],{stdio:['pipe','ignore','inherit']})
  await once(encoder,'spawn')
 }
 const pictures=async(shot,i,j,num)=>{
  const [title,sub,duration,a,end]=shot
  const t=Math.max(0,j/Math.max(1,num-1))
  const f=t*.66+.34*t*t*(3-2*t)
  const at=a.map((v,k)=>v+(end[k]-v)*f)
  return p.evaluate(async({at,j,i,num,title,sub})=>{
   const b=window.bk,o=window.tour,pen=o.pen
   const [x,z,h,yaw,pitch,zoom]=at
   b.place(x,z,h,yaw,pitch)
   b.nav.zoom=zoom;b.nav.lens()
   b.nav.paused=j<0
   // Preload this frame's ground without advancing the simulation. Otherwise
   // a tile arriving between frames can leave a blurry patch in the film.
   if(j>=0){
    const since=performance.now()
    b.land.update(x,z,o.time+1000/30)
    while(b.land.active){
     if(performance.now()-since>12000)throw Error('Ground did not settle at '+title+' frame '+j)
     await new Promise(resolve=>setTimeout(resolve,18))
     b.land.update(x,z,o.time+1000/30)
    }
   }
   b.timing.resumed=true
   o.stepBy(1000/30)
   const cam=b.nav.pos
   const blocked=b.streets.solid(cam.x,cam.z,cam.y,.15)
   if(j<0)return {blocked,pending:b.land.active}
   pen.drawImage(b.renderer.domElement,0,0,1920,1080)
   const opacity=Math.max(0,Math.min(1,(j+1)/11,(num-j)/10))
   pen.save()
   pen.globalAlpha=num===3?1:opacity
   const grad=pen.createLinearGradient(0,1080,0,728)
   grad.addColorStop(0,'rgba(9,15,20,.70)');grad.addColorStop(1,'rgba(9,15,20,0)')
   pen.fillStyle=grad;pen.fillRect(0,716,1920,364)
   pen.shadowColor='rgba(0,0,0,.36)';pen.shadowBlur=8;pen.shadowOffsetY=2
   pen.fillStyle='#dfff68'
   pen.font='500 24px "IBM Plex Mono"';pen.letterSpacing='2.4px'
   pen.fillText(sub,78,921)
   pen.fillStyle='#ffffff';pen.letterSpacing='-1.9px'
   pen.font='600 61px "Inter Variable"'
   pen.fillText(title,76,996)
   pen.font='500 21px "IBM Plex Mono"';pen.letterSpacing='1.3px'
   pen.textAlign='right';pen.fillStyle='#f2f1ec'
   pen.fillText('3D RECONSTRUCTION   /   13 DEC 2026',1842,989)
   pen.restore()
   if(i===12&&num>3&&j>=num-17){
    pen.fillStyle='rgba(11,16,20,'+Math.min(1,(j-num+18)/17)+')'
    pen.fillRect(0,0,1920,1080)
   }
   return {img:o.board.toDataURL('image/jpeg',.97).split(',')[1],blocked,y:cam.y,pending:b.land.active}
  },{at,j,i,num,title,sub})
 }
 for(let i=0;i<clips.length;i++){
  const tag=String(i).padStart(2,'0'),shot=clips[i]
  const num=draft?3:Math.round(shot[2]*fps)
  if(args.some(a=>a.startsWith('only='))&&!args.includes('only='+i))continue
  for(let j=-warmups;j<0;j++){
   const state=await pictures(shot,i,j,num)
   if(state.pending)await p.waitForTimeout(23)
  }
  const data={chapter:shot[0],frames:num,pending:0,blocked:[],biggestStep:0}
  let y
  for(let j=0;j<num;j++){
   const r=await pictures(shot,i,j,num)
   if(!r.img)throw Error('No image')
   if(r.blocked)data.blocked.push(j)
   if(r.pending)data.pending++
   if(y!==undefined)data.biggestStep=Math.max(data.biggestStep,Math.abs(r.y-y))
   y=r.y
   const pic=Buffer.from(r.img,'base64')
   if(draft)writeFileSync('cache/boards/'+tag+'-'+j+'.jpg',pic)
   else if(!encoder.stdin.write(pic))await once(encoder.stdin,'drain')
  }
  report.push(data)
  console.log(tag,shot[0],num,'frames, blocked',data.blocked.length,'pending',data.pending,'max step',data.biggestStep.toFixed(3))
  if(errors.length)throw Error(errors.join(', '))
 }
 if(encoder){
  const done=once(encoder,'exit')
  encoder.stdin.end()
  if((await done)[0]!==0)throw Error('The H.264 encoder did not finish')
 }
 writeFileSync((draft?'cache/boards/control':'evidence/logs/tour')+'.json',JSON.stringify({fps,width,height,report},null,2)+'\n')
 if(report.some(r=>r.blocked.length))throw Error('Inspect a blocked camera')
}finally{
 if(encoder&&!encoder.stdin.writableEnded)encoder.stdin.end()
 await browser.close()
}
