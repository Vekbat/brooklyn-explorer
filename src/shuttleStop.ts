import {Kit,type Finishes,type XZ} from './kit'
import type {HeightField,Block} from './data'

// Parallel to the Building 77 apron. The doors open north onto the waiting
// strip, leaving the marked walking route on the south side of the coach.
const origin:XZ=[871,-920.5],angle=Math.atan2(8,136)
const dx=Math.cos(angle),dz=Math.sin(angle)
const point=(u:number,d:number):XZ=>[origin[0]+dx*u-dz*d,origin[1]+dz*u+dx*d]
const flag=-4.7
export function shuttleStopSolids(height:HeightField):Block[]{
 const y=height.at(...origin),blocks:Block[]=[]
 const slab=(u:number,d:number,w:number,b:number,bottom:number,top:number)=>{
  const ring=[...point(u-w/2,d-b/2),...point(u+w/2,d-b/2),...point(u+w/2,d+b/2),...point(u-w/2,d+b/2)]
  blocks.push([-81000-blocks.length,14,y+bottom,y+top,1,0,0,[ring],'',bottom<0?1:0])
 }
 slab(0,0,5.6,2.15,2.42,2.92)
 slab(0,-.83,5.1,.11,-.3,2.5)
 slab(0,-.42,3.7,.65,-.3,.99)
 for(const x of [-2.48,2.48])slab(x,-.16,.12,1.43,-.3,2.5)
 slab(flag,.9,.12,.12,-.3,3.2)
 slab(flag,.9,.12,.87,2.23,3.18)
 return blocks
}
export function shuttleStop(materials:Finishes,height:HeightField){
 const k=new Kit(materials,height),f=k.face(origin,point(1,0)),y=f.h(0)
 const navy=0x112d39,teal=0x087771,gold=0xffb13c,silver=0xb2c0bd
 // Folded steel canopy, edge lights, glazed back and two wind screens.
 f.box(0,y+2.68,0,5.6,.42,2.15,navy)
 f.box(0,y+2.89,0,5.64,.065,2.19,teal)
 f.box(0,y+2.5,0,5.62,.045,2.17,gold)
 for(const x of [-2.48,2.48]){
  f.box(x,y+1.32,-.15,.042,2.14,1.31,0x537480,'glass')
  f.box(x,y+1.12,-.15,.052,.052,1.31,teal)
  f.box(x,y+2.47,0,.19,.09,1.91,silver,'metal')
 }
 for(const x of [-2.48,0,2.48]){
  for(const d of x===0?[-.83]:[-.83,.5]){
   const h=f.h(x,d)
   f.box(x,(h+y+2.36)/2,d,.095,y+2.58-h,.095,navy)
   f.box(x,h+.08,d,.18,.18,.18,silver,'metal')
  }
  if(x){
   f.box(x/2,y+1.32,-.83,2.4,2.14,.035,0x5e7c85,'glass')
   f.box(x/2,y+1.12,-.83,2.4,.052,.044,teal)
   f.box(x/2,y+2.46,.49,2.04,.04,.095,0xfff3d0,'dusk')
  }
 }
 // Slatted bench with divider rails.
 for(let i=0;i<5;i++)f.box(0,y+.48,-.64+i*.109,3.64,.065,.099,0xae6943)
 for(let i=0;i<3;i++)f.box(0,y+.68+i*.11,-.67,3.64,.098,.055,0x975537)
 for(const x of [-1.7,-.6,.6,1.7]){
  f.box(x,y+.17,-.42,.067,.57,.3,navy)
  f.box(x,y+.45,-.42,.07,.059,.63,navy)
  f.box(x,y+.59,-.21,.054,.23,.054,silver,'metal')
  f.box(x,y+.69,-.45,.054,.054,.49,silver,'metal')
 }
 k.text(f,0,y+2.7,1.082,4.5,.33,'BROOKLYN   NAVY   YARD     /     SHUTTLE','#fff3db',null,'bold 115px Arial',7)
 const towardWest=(x:number)=>k.face(point(x,0),point(x,1))
 k.text(towardWest(-2.806),0,y+2.70,0,1.94,.34,'YARD LOOP','#fff3db',null,'bold 118px Arial',7)
 // Projecting flag reads from either approach, above pedestrian eye level.
 f.tube(flag,f.h(flag,.9)-.06,.9,.089,3.22,silver)
 f.box(flag,y+2.7,.9,.102,.97,.87,navy)
 f.box(flag,y+2.38,.9,.11,.315,.87,gold)
 for(const side of [-1,1]){
  const sideFace=k.face(point(flag+side*.06,.9),point(flag+side*.06,.9-side))
  k.text(sideFace,0,y+2.85,0,.81,.51,'NY','#fff6dc',null,'900 126px Arial')
  k.text(sideFace,0,y+2.38,0,.83,.23,'SHUTTLE','#112d39')
 }
 return k.flush('Navy Yard · shuttle shelter')
}
