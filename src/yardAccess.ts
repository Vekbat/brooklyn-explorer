import type {Block,HeightField} from './data'
import type {XZ} from './kit'
import access from '../data/yardAccess.json'

export const yardRoute=access.route as XZ[]
export const shuttleLoop=access.shuttle as XZ[]
export const yardLines=access.lines as XZ[][]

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
 return out
}
