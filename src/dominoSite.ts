/** Controls in metres. U runs inland toward Kent, V south toward the bridge.
 * See docs/DOMINO.md for the register and the limits of the inferred massing. */
import * as T from 'three'
import {type Block, type HeightField, touch} from './data'
import {type XZ, type Kit, type V} from './kit'

export const c=Math.cos(.334), s=Math.sin(.334)
export function site(u:number,v:number):XZ{return [1324.8+c*u-s*v,-2602.75+s*u+c*v]}
export function point(u:number,y:number,v:number):V{
 const [x,z]=site(u,v)
 return [x,y,z]
}
export const frame=(k:Kit)=>k.face(site(0,0),site(1,0))
export function nearby(root:T.Group,batch:T.Group,u:number,v:number,range:number){
 const lod=new T.LOD()
 lod.position.set(...point(u,14,v))
 batch.position.copy(lod.position).negate()
 lod.addLevel(batch,0)
 lod.addLevel(new T.Group(),range*(touch?.78:1),.08)
 root.add(lod)
}
export function rectangle(x:number,z:number,r:number,b:number):XZ[]{
 return [[x,z],[r,z],[r,b],[x,b]]
}
export const mill=3335796, north=3425049, south=3425050, siteB=3425051, square=3426897, kiosk=3426634, kent=3424711
export const dominoBins=new Set([mill,north,south,siteB,square,kiosk,kent])
export const stack=[-22.78,.84] as XZ
export const spring=58.6, glassEdge=16.9
export const west=-20.35, east=20.8, end=38.1
export const vaultEnd=34.4
const shop=rectangle(-60.2,-76.7,-49.3,-69.6)
export const cranes=[-197.4,-183.3]
export const tanks=[-70.6,-65.6,-61.5,-57.5]
export const columns=Array.from({length:21},(_,i)=>-205+6.65*i)
export const mast:[number,number]=[-6,-106]
export const enum Skin { Glass, Porcelain, Sugar, Copper, Zinc, Balconies, Deck, Safety, Louvre, Shop }
interface Part {
 bin:number
 base:number
 top:number
 floors:number
 plan:XZ[]
 skin:Skin
 ground:boolean
}
export const parts:Part[]=[]
function tier(bin:number,base:number,top:number,floors:number,plan:XZ[],skin:Skin){
 parts.push({bin,base,top,floors,plan,skin,ground:base===0})
}
// Two porcelain towers, staggered diagonally across a common podium.
tier(south,0,24.4,6,[[-33.3,132.3],[22.5,131.7],[22.6,186.2],[3.3,186.4],[-33.1,153.5]],Skin.Porcelain)
function porcelain(x:number,z:number,w:number,d:number,n:number,h:number){
 tier(south,24.4,h,n,rectangle(x,z,x+w,z+d),Skin.Porcelain)
 tier(south,h,h+6.4,2,rectangle(x+1,z+1,x+w-1,z+d-1),Skin.Glass)
 tier(south,h+6.4,h+13,1,rectangle(x+3,z+3,x+w-3,z+d-3),Skin.Louvre)
}
porcelain(-33,132.4,24.3,21.3,34,130)
porcelain(3.25,161.4,19.2,24.75,46,165)
// Ten Grand and One South First. The narrower western wing and the taller
// crossbar intentionally leave an opening above the shared retail plinth.
tier(north,0,18.4,3,[[-10.2,-209],[20.4,-209.6],[21,-151],[-27.2,-151.3]],Skin.Sugar)
tier(north,18.4,94.3,21,[[-10.2,-209],[14,-209],[14,-190.4],[-15.5,-190.4]],Skin.Sugar)
tier(north,18.4,94.3,24,rectangle(-3.5,-176.5,20.4,-151.35),Skin.Sugar)
tier(north,89.8,94.3,1,rectangle(6,-190.4,13,-176.5),Skin.Glass)
tier(north,94.3,134.9,13,rectangle(-3.5,-206,20.4,-151.35),Skin.Sugar)
tier(north,134.9,139.1,1,rectangle(1,-199,16.8,-158),Skin.Louvre)
// 280 Kent in progress, December 2026. The south tower does not yet carry
// a completed facade. Keep the open concrete floors and orange edge screens.
tier(siteB,0,23,6,[[-36.3,-129],[21.6,-129.3],[21.9,-62.3],[-35.9,-62]],Skin.Deck)
tier(siteB,23,78,16,rectangle(-34,-128.7,19.7,-106.2),Skin.Balconies)
tier(siteB,78,130,15,rectangle(-34,-128.7,19.7,-106.2),Skin.Safety)
tier(siteB,130,150.6,6,rectangle(-34,-128.7,19.7,-106.2),Skin.Deck)
tier(siteB,23,30,2,rectangle(-33,-85,19.7,-63),Skin.Deck)
// 325 Kent. Model both sides of the courtyard, the suspended three storeys
// over the opening, and the successive setbacks toward Wythe.
tier(kent,0,15.2,3,rectangle(43.45,58.05,139.2,111.9),Skin.Copper)
for(const z of [58.05,94.9]){
 let x=139.2
 for(let i=0;i<=6;i++){
  const finish=i===6?43.45:x-9.75
  tier(kent,15.2,36.4+3.24*i,6+i,rectangle(finish,z,x,z+17),Skin.Zinc)
  x=finish
 }
}
tier(kent,46.12,55.84,3,rectangle(43.45,75.05,60.45,94.9),Skin.Zinc)
tier(kent,15.2,36.4,6,rectangle(122.4,75.05,139.2,94.9),Skin.Zinc)
// The source polygon includes *all* of the sunken plaza. Only the arcades
// along the Kent side are buildings. Leave three public approaches open.
tier(square,0,11.5,1,[[2,59],[22.9,59],[22.9,76],[13,76],[10,69],[2,64]],Skin.Shop)
tier(square,0,11.5,1,[[13,92],[22.9,92],[22.9,112],[1,112],[1,105],[10,100]],Skin.Shop)
tier(square,0,10.9,1,rectangle(15,77.5,23,90.5),Skin.Shop)
tier(kiosk,0,7,1,shop,Skin.Shop)

function body(bin:number,base:number,top:number,plan:XZ[],ground:boolean,name='',floors=1):Block{
 return [bin,14,base,top,floors,Math.abs(bin),0,[plan.flatMap(p=>site(...p))],name,Number(ground)]
}
// Retain row identity and order. Street furnishings and building pickers use
// positional references, including in blocks following the custom buildings.
export function adjustDomino(rows:Block[],height:HeightField){
 for(const bin of dominoBins){
  const old=rows.filter(b=>b[0]===bin)
  const name=bin===siteB?'280 KENT AVENUE':bin===kiosk?'TACOCINA':
   bin===square?'DOMINO SQUARE':old.find(b=>b[8])?.[8]??''
  const replacement=parts.filter(p=>p.bin===bin).map(p=>
   body(bin,p.ground?Math.min(...p.plan.map(q=>height.at(...site(...q))))-1:p.base,p.top,p.plan,p.ground,name,p.floors))
  if(bin===mill){
   replacement.push(body(bin,2,50.6,rectangle(west,-end,1.5,end),true,name,12),
    body(bin,2,39.4,rectangle(1.5,-end,east,end),true,name,9),
    body(bin,39.4,spring,rectangle(-glassEdge,-vaultEnd,glassEdge,vaultEnd),false,name,5),
    body(bin,2,84.8,rectangle(-25.85,-3.64,west,5.32),true,name,1),
    body(bin,74.8,76.5,rectangle(-3.45,-20,4.45,20),false,name),
    body(bin,50.6,64.5,rectangle(-20.8,10.3,-20.3,31.2),false,name))
   for(let i=0;i<6;i++){
    const a=i*Math.PI/12,r=glassEdge*Math.cos(a)
    replacement.push(body(bin,spring+glassEdge*Math.sin(a),spring+glassEdge*Math.sin(a+Math.PI/12),
       rectangle(-r,-vaultEnd,r,vaultEnd),false,name))
   }
  }
  // Height extracts can split a BIN into extra source tiers. Reuse any
  // surplus row as a subset of the same building, never the old envelope.
  for(let i=0;i<Math.max(old.length,replacement.length);i++){
   const part=replacement[i]??replacement[0]
   if(i<old.length)Object.assign(old[i],part)
   else rows.push(part)
  }
 }
}
export function obstruction(id:number,base:number,top:number,plan:XZ[],ground=true){
 return body(id,base,top,plan,ground)
}
