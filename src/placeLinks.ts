import type {Hud} from './hud'
import {destinations} from './navigation'

/** An explicit launch link selects a public preset. Navigation, address
 * searches and personal bookmarks never write to the URL. */
export function bindPlaceLinks(hud:Hud){
 // Keep the preset object so its camera can adapt to orientation or a moving ferry.
 const places=new Map(destinations.map(p=>[
  '#'+p.title.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-'),p
 ]))
 const opening=places.get(location.hash.toLowerCase())
 let linked=!!opening
 if(opening)hud.nav.jump(opening.point,opening.title,true)

 addEventListener('hashchange',event=>{
  if(event.newURL!==location.href)return
  if(!location.hash&&linked){
   linked=false
   hud.handle('goHome')
   return
  }
  const place=places.get(location.hash.toLowerCase())
  if(!place)return
  linked=true
  hud.dismiss()
  hud.handle('close')
  hud.select(place)
 })
}
