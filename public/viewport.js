// On the Duo cover display Safari paints beyond the visual viewport only
// when the layout viewport explicitly includes its side and bottom bars.
// Keep the interactive layer in the unobscured part of that larger canvas.
(function bindViewport(){
 if(!navigator.maxTouchPoints || !/iPhone/.test(navigator.userAgent))return
 const root=document.documentElement
 const meta=document.querySelector('meta[name=viewport]')
 const original=meta.content
 let frame=0,settle=0
 function sync(){
  const w=outerWidth,h=outerHeight
  const cover=Math.min(screen.width,screen.height)===466 && Math.max(screen.width,screen.height)===678
   && Math.min(w,h)===466 && Math.max(w,h)===678
   && !matchMedia('(display-mode: standalone)').matches
  if(cover && ((w>h)!==(innerWidth>innerHeight) || (visualViewport && visualViewport.scale!==1)))return
  if(!cover || w-innerWidth!==84){
   if(root.hasAttribute('data-duo')){
    root.removeAttribute('data-duo')
    for(const key of ['world-w','world-h','play-w','play-h','play-x'])root.style.removeProperty('--'+key)
    meta.content=original
    window.scrollTo(0,0)
   }
   return
  }
  const x=screen.orientation?.type==='landscape-primary'?w-innerWidth:0
  // A stable layout square covers either orientation. Swapping the meta
  // dimensions on rotation makes Safari clip the extended pixels again.
  const content='width=678, height=678, initial-scale=1, minimum-scale=1, viewport-fit=cover'
  if(meta.content!==content)meta.content=content
  root.dataset.duo=w>h?'wide':'tall'
  root.style.setProperty('--world-w',w+'px')
  root.style.setProperty('--world-h',h+'px')
  root.style.setProperty('--play-w',innerWidth+'px')
  root.style.setProperty('--play-h',innerHeight+'px')
  root.style.setProperty('--play-x',x+'px')
  // With the side bar on the left, Safari's visual origin is inset.
  if(scrollX!==x || scrollY)window.scrollTo(x,0)
 }
 function schedule(){
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(sync)
  // During rotation WebKit can publish the new inner and outer bounds in
  // separate frames, without a resize event for the final outer bounds.
  clearTimeout(settle)
  settle=window.setTimeout(sync,450)
 }
 sync()
 for(const event of ['DOMContentLoaded','resize','orientationchange','pageshow','focusout'])addEventListener(event,schedule)
 screen.orientation?.addEventListener('change',schedule)
 visualViewport?.addEventListener('resize',schedule)
})()
