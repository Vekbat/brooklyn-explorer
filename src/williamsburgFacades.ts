import * as T from 'three'
import type {Block,HeightField} from './data'
import {Kit,type Finishes} from './kit'
import {batch} from './northWilliamsburg/layout'
import {Skin} from './northWilliamsburg/skin'
import {armory,armoryCaps} from './williamsburgFacades/armory'
import {cathedral,cathedralCaps} from './williamsburgFacades/cathedral'
import {diner,vale} from './williamsburgFacades/commercial'
import type {Site,Add} from './williamsburgFacades/common'

const marcy=3061211,driggs=3061568,rectory=3061569,metropolitan=3062529,wythe=3399881
export const bins=new Set([marcy,driggs,rectory,metropolitan,wythe])

// PLUTO retail area belongs to a whole tax lot, not to every apartment
// wing on it. Use the individual footprint BINs and keep the city windows,
// residential door, roof, address and collision pipeline active.
const houses=new Set([
 3327882,3327879,3344259,3327878,3327883,3327881,
 3344926,3327884,
 3327889,3327888,3327887,3344974,3344948,3344971,
 3345008,3344998,3338402,3344992,3344982,3338398
])
export function adjust(rows:Block[],_height:HeightField){
 for(const b of rows)if(b[9]&&houses.has(b[0])){
  b[1]=1;b[6]=0
  // Two roofs with missing floor counts were clipped to a one-storey
  // minimum. The 2017 surface above the wings is at 23.9 and 23.3 m.
  if(b[4]===1&&(b[0]===3327884||b[0]===3344974)){
   b[3]=b[0]===3327884?23.9:23.3
   b[4]=4
  }
 }
}
export function solids(_height:HeightField):Block[]{
 const rows:Block[]=[]
 const add:Add=(ring,low,top)=>rows.push([-96100-rows.length,14,low,top,1,0,0,[ring],'',0])
 armoryCaps(add);cathedralCaps(add)
 return rows
}
export function build(materials:Finishes,height:HeightField,rows:Block[]){
 const root=new T.Group()
 root.name='Williamsburg · landmark exteriors'
 const parts=new Map<number,Block[]>()
 for(const b of rows)if(bins.has(b[0])){
  if(!parts.has(b[0]))parts.set(b[0],[])
  parts.get(b[0])!.push(b)
 }
 for(const list of parts.values())list.sort((a,b)=>a[2]-b[2])
 const site=(title:string,reach:number,fn:(s:Site)=>void)=>{
  const s={body:new Kit(materials,height),detail:new Kit(materials,height),skin:new Skin(),arches:new Skin(),nearArches:new Skin()}
  fn(s)
  // The hand-shaped roof and building skin outlive the smaller repeated
  // parts. Keep these as sibling LODs so both use world coordinates.
  const outline=new Kit(materials,height)
  outline.group.add(...s.body.group.children.filter(m=>m.layers.isEnabled(1)))
  if(s.arches.position.length)s.arches.finish(s.body,title+' · fanlights')
  if(s.nearArches.position.length)s.nearArches.finish(s.detail,title+' · reveals')
  batch(root,outline,title+' · silhouette',reach)
  batch(root,s.body,title,Math.min(960,reach*.41))
  batch(root,s.detail,title+' · street detail',128,false)
 }
 if(parts.has(marcy))site('Marcy Avenue Armory',2080,s=>armory(s,parts.get(marcy)!))
 if(parts.has(driggs)&&parts.has(rectory))site('Holy Transfiguration',2130,s=>cathedral(s,parts.get(driggs)!,parts.get(rectory)![0]))
 if(parts.has(wythe))site('The William Vale',3020,s=>vale(s,parts.get(wythe)!))
 if(parts.has(metropolitan))site("Kellogg’s Diner",1110,s=>diner(s,parts.get(metropolitan)![0]))
 return root
}
