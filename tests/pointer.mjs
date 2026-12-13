// Some window configurations on macOS report a shifted, scaled WebKit mouse
// in headless mode. Measure using trusted events on an unrelated test button.
// Native taps and app code remain untouched. Recheck after each viewport change.
import assert from 'node:assert/strict'
export async function pointer(p,wk){
 const screen=p.viewportSize()
 let point=(x,y)=>[x,y]
 let mapped=false
 if(wk){
  // A second headless window can have a different native origin after rotation.
  // Use a temporary full-viewport dialog here, then remove it before testing.
  const check=p
  await p.bringToFront()
  await check.evaluate(()=>{
   const modal=document.createElement('dialog'),button=document.createElement('button')
   modal.id='pointer-check'
   modal.style.cssText='position:fixed;inset:0;box-sizing:border-box;max-width:none;max-height:none;width:100vw;height:100vh;padding:0;border:0;margin:0;animation:none;transform:none'
   button.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;padding:0;margin:0;border:0;pointer-events:auto'
   button.id='target'
   button.textContent='Mouse calibration'
   modal.append(button)
   document.body.append(modal)
   modal.showModal()
   window.recordMouse=e=>{window.measured=[e.clientX,e.clientY,e.target.id,e.isTrusted]}
   addEventListener('pointerdown',window.recordMouse,true)
  })
  try{
   const {width:w,height:h}=screen
   const sample=async(x,y)=>{
    await check.evaluate(()=>window.measured=null)
    await check.mouse.click(x,y)
    const pos=await check.evaluate(()=>window.measured)
    assert.ok(pos?.[3],'No native pointer event')
    return pos
   }
   const x0=Math.round(w*.17),x1=Math.round(w*.83),y0=Math.round(h*.18),y1=Math.round(h*.82)
   const a=await sample(x0,y0),b=await sample(x1,y1)
   if(Math.hypot(a[0]-x0,a[1]-y0)>1.5||Math.hypot(b[0]-x1,b[1]-y1)>1.5){
    const sx=(b[0]-a[0])/(x1-x0),sy=(b[1]-a[1])/(y1-y0)
    assert.ok(sx>.1&&sy>.1&&sx<8&&sy<8)
    point=(x,y)=>[(x-a[0])/sx+x0,(y-a[1])/sy+y0]
    mapped=true
   }
   for(const [x,y] of [[w*.3,h*.7],[w*.7,h*.3]]){
    const probe=await sample(...point(x,y))
    assert.equal(probe[2],'target')
    assert.ok(Math.hypot(probe[0]-x,probe[1]-y)<2.6,JSON.stringify({x,y,probe}))
   }
   console.log('Verified native mouse',w,h,mapped?'mapped':'direct')
  }finally{
   await check.evaluate(()=>{
    removeEventListener('pointerdown',window.recordMouse,true)
    const modal=document.querySelector('#pointer-check')
    modal.close();modal.remove()
    delete window.measured;delete window.recordMouse
   })
  }
 }
 const click=async locator=>{
  if(!mapped)return locator.click()
  await p.bringToFront()
  await locator.waitFor({state:'visible'})
  await locator.scrollIntoViewIfNeeded()
  assert.ok(await locator.isEnabled())
  const box=await locator.evaluate(el=>{
   const a=el.getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2
   return {x,y,inside:el.contains(document.elementFromPoint(x,y))}
  })
  assert.ok(box.inside,'Click would miss '+locator)
  await p.mouse.click(...point(box.x,box.y))
 }
 return {mapped,click,move:(x,y,opts)=>p.mouse.move(...point(x,y),opts)}
}
