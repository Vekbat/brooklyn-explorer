import type {Block,HeightField} from './data'
import type {XZ} from './kit'
import access from '../data/yardAccess.json'

export const yardRoute=access.route as XZ[]
export const shuttleLoop=access.shuttle as XZ[]
export const yardLines=access.lines as XZ[][]

// A fork is a single physical object with separate directions on each face.
export const yardSigns:[XZ,XZ,string,string,string,string][]=[
 [[259,-960],[259,-956],'VISITOR LOOP','MORRIS AVE   ↑','SANDS GATE   ↑','NAVY STREET'],
 [[613,-1002],[617,-999],'DRY DOCK   ↖','BLDG 77   ↗','MORRIS AVE','SANDS GATE'],
 [[890,-945],[890,-941],'DOCK 72   ↖','KENT GATE   ↑','DRY DOCK','SANDS GATE'],
 [[1193,-931],[1193,-926],'KENT GATE   ←','PAULDING ST   ↓','DOCK 72','VISITOR LOOP'],
 [[1106,-793],[1110,-793],'MARKET ST   ↑','DOCK 72   ←','CLINTON GATE','FLUSHING AVE'],
 [[968,-923],[968,-919],'BUILDING 77','CLINTON   ↑','VISITOR LOOP','SANDS GATE'],
 [[1319,-1401],[1315,-1401],'MARKET ST   ↑','VISITOR LOOP','KENT GATE   ↑','KENT AVENUE']
]
export const craneSite={x:665,z:-1115,angle:-.456,travel:4.9}

// The rendering and the eye-height collision grid share each container stack.
export const yardCargo:XZ[]=[[1010,-971],[1025,-979],[1087,-994],[1100,-994],
 [1100,-990.7],[1074,-994],[1044,-978],[1116,-990]]
export const loadingFace:[XZ,XZ]=[[1031.76,-891.69],[976.7,-894.79]]
export function cargoSolids(height:HeightField):Block[]{
 const out=yardCargo.map<Block>(([x,z],i)=>{
  const y=height.at(x,z),a=x-6.18,b=x+6.18,c=z-1.28,d=z+1.28
  return [-79500-i,14,y-.5,y+(1+i%3)*2.59,1,0,0,[[a,c,b,c,b,d,a,d]],'',1]
 })
 // Building 77's doors and raised dock plates project beyond the footprint.
 const [[x,z],[u,v]]=loadingFace,len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
 const point=(s:number,t:number):XZ=>[x+dx*s-dz*t,z+dz*s+dx*t]
 const slab=(left:number,right:number,depth:number,top:number)=>{
  const ring=[...point(left,0),...point(right,0),...point(right,depth),...point(left,depth)]
  const y=height.at(...point((left+right)/2,1))
  out.push([-79500-out.length,14,y-.5,top,1,0,0,[ring],'',1])
 }
 slab(0,len,.88,9.7)
 for(let i=0;i<7;i++){
  const center=len*(i+.5)/7
  slab(center-2.83,center+2.83,2.58,height.at(...point(center,1))+2.04)
 }
 for(const [i,[a,b]] of yardSigns.entries()){
  const dx=b[0]-a[0],dz=b[1]-a[1],w=.105/Math.hypot(dx,dz)
  const edge=(p:XZ,t:number)=>[p[0]-dz*w*t,p[1]+dx*w*t]
  const y=height.at(a[0]+dx/2,a[1]+dz/2)
  out.push([-80000-i,14,y-.2,y+3,1,0,0,[[...edge(a,1),...edge(b,1),...edge(b,-1),...edge(a,-1)]],'',1])
 }
 // Reserve the swept footprint of the rolling gantry, including the bogies.
 // The machinery deck overhangs it, leaving walking clearance underneath.
 const crane=craneSite,c=Math.cos(crane.angle),s=Math.sin(crane.angle)
 const grade=height.at(crane.x,crane.z)
 const corner=(u:number,v:number)=>[crane.x+c*u+s*v,crane.z-s*u+c*v]
 function envelope(id:number,l:number,r:number,w:number,lo:number,hi:number){
  const d=w+crane.travel
  const ring=[...corner(l,-d),...corner(r,-d),...corner(r,d),...corner(l,d)]
  out.push([id,14,grade+lo,grade+hi,1,0,0,[ring],'',lo<=0?1:0])
 }
 envelope(-80010,-3.72,3.72,5.8,-.4,10)
 envelope(-80011,-7.1,5.3,4.25,9,15)
 return out
}
