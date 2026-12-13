import {pointer} from './pointer.mjs'
import assert from 'node:assert/strict'
import {setup,report} from './browser.mjs'
const wk=process.argv.includes('wk')
const t=await setup({wk,width:975,height:650})
const a=t.p,b=await t.ctx.newPage()
const pointerA=await pointer(a,wk),pointerB=await pointer(b,wk)
const click=(p,element)=>(p===a?pointerA:pointerB).click(element)
const key='brooklyn.city.views.v1'
const save=async(p,name)=>{
 await click(p,p.locator('[data-action=bookmark]:visible').first())
 await p.locator('#viewName').fill(name)
 await click(p,p.locator('#saveForm button[type=submit]'))
 await p.locator('#panel').waitFor({state:'hidden'})
}
const listing=async p=>{
 await click(p,p.locator('.location[data-action=places]'))
 await click(p,p.locator('[data-action=saved]'))
}
const titles=p=>p.locator('#results .place').evaluateAll(a=>a.map(v=>v.getAttribute('aria-label')))
const close=p=>click(p,p.locator('[data-action=close]:visible').first())
const open=async p=>{
 await p.goto(t.baseUrl,{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.bk?.land.loaded>0)
}
const result={}
try{
 await t.go()
 await a.evaluate(k=>{
  const pos=window.bk.nav.view()
  localStorage.setItem(k,JSON.stringify([{title:'Existing',point:pos,sub:'Brooklyn'},{title:'garbage'}]))
 },key)
 await open(b)
 await save(a,'A')
 await save(b,'B')
 await listing(a)
 assert.deepEqual(await titles(a),['B','A','Existing'])
 await save(b,'C')
 await a.locator('.place[aria-label=C]').waitFor({state:'visible',timeout:3600})
 await click(a,a.getByRole('button',{name:'Remove A',exact:true}))
 await close(a)
 await save(b,'D')
 await a.reload({waitUntil:'domcontentloaded'})
 await a.waitForFunction(()=>window.bk?.land.loaded>0)
 await listing(a)
 result.stored=await titles(a)
 assert.deepEqual(result.stored,['D','C','B','Existing'])
 await close(a)
 // A blocked storage API should retain a functional temporary list.
 await b.addInitScript(()=>Object.defineProperty(window,'localStorage',{get:()=>{throw Error('Disabled')}}))
 await open(b)
 await save(b,'Temporary')
 await listing(b)
 result.session=await titles(b)
 assert.deepEqual(result.session,['Temporary'])
 assert.equal(await b.evaluate(()=>window.bk.hud.persistent),false)
 assert.deepEqual(t.errors,[])
 console.log('PASS',result)
 report('notebook-'+(wk?'webkit':'chrome'),result)
}finally{await t.end()}
