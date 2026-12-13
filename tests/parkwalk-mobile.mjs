import { setup } from './browser.mjs'
import assert from 'node:assert/strict'
const ui=await setup({wk:true,phone:true,scale:2,baseUrl:process.env.APP||'http://127.0.0.1:5178'})
try{
 await ui.go()
 await ui.p.addStyleTag({content:'#ui{display:none!important}'})
 const poses=[['entry',497.9,123.4,1.72,354,7],['island',666.54,19.87,1.72,105,1],['wire',641,23.5,1.72,185,-5]]
 for(const [tag,width,height] of [['phone',390,844],['landscape',844,390]]){
  await ui.p.setViewportSize({width,height})
  for(const [subject,...pose] of poses){
   await ui.p.evaluate(arr=>window.bk.place(...arr),pose)
   await ui.tick(1270)
   const [x,,z]=await ui.view()
   assert(Math.abs(x-pose[0])<.1&&Math.abs(z-pose[1])<.1)
   await ui.shot('parkwalk-'+tag+'-'+subject)
  }
 }
 console.log(JSON.stringify({errors:ui.errors,warnings:ui.warnings,failed:ui.failed}))
 assert.equal(ui.errors.length,0)
}finally{await ui.end()}
