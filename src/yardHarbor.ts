import {type Block,type HeightField} from './data'
import {Kit,type Front,type XZ} from './kit'

// Local axes follow the long spine and fingers of the municipal pier
// footprint. Docks keep the clipped shore mesh as their walkable deck.
const angle=.3661,c=Math.cos(angle),s=Math.sin(angle)
const point=(u:number,d:number):XZ=>[589.3324+c*u-s*d,-1504.358+s*u+c*d]
const east=[0,13.2,26.6,39.5,52.8,66,79.3,92.6,106,119.1,132.2,145.7,158.8,172.1,185.3,198.4]
const tips=[25.7,25.4,25.7,25.3,25.7,25.5,26.1,26.2,25.9,26.2,25.9,26.2,27.6,26.7,26.5,26]
const west=[.2,14.1,27.7,41,54.6,68.4]
const occupied=[0,2,3,6,9,12,13]
const berth=(i:number)=>(east[i]+3.1+east[i+1])*.5
const navy=0x18384a,blue=0x2586a0,cream=0xe9e8da,steel=0x59676a,black=0x242d32,orange=0xe97635
export function harborSolids():Block[]{
 const blocks:Block[]=[]
 for(const i of occupied){
  const d=berth(i)
  const ring=[...point(1.8,d-4),...point(25,d-4),...point(31.2,d-3.4),
   ...point(31.2,d+3.4),...point(25,d+4),...point(1.8,d+4)]
  blocks.push([-80100-i,14,-2,7,1,0,0,[ring],'',1])
 }
 return blocks
}

// Twin-hull commuter launches. The strip windows, windscreen, upper bridge
// and deck railings share materials and instance batches across the fleet.
function launch(k:Kit,f:Front,d:number,tint:number){
 for(const side of [-1,1]){
  const v=d+side*2.84
  f.box(13.5,-.76,v,23.4,2.43,1.87,navy)
  k.put('prow',...f.at(28.2,-.76,v),6,2.43,1.87,navy,'matte',f.yaw)
  f.box(13.5,-.08,v+side*.95,23.45,.34,.14,tint)
  f.box(14,.56,d+side*3.9,24.2,.36,.2,black)
  f.box(14.2,2.41,d+side*3.51,19.5,1.5,.1,navy,'glass')
  for(let j=0;j<11;j++)f.box(5.3+j*1.79,2.41,d+side*3.58,.115,1.52,.08,cream)
  f.box(14.2,1.45,d+side*3.54,20.5,.37,.12,tint)
  f.box(20.4,4.89,d+side*2.67,6.35,1.22,.13,navy,'glass')
  for(const u of [18.9,21.8])f.box(u,4.89,d+side*2.75,.12,1.26,.08,cream)
  for(const u of [3,5,7,9,11,13,15])f.box(u,4.24,d+side*3.37,.063,1,.063,steel)
  for(const y of [4.2,4.71])f.box(9.85,y,d+side*3.37,13.8,.066,.075,cream)
  f.box(7,4.09,d+side*1.94,1.6,.72,.9,orange)
  f.box(24.07,5.62,d+side*2.87,.34,.19,.18,side>0?0x32cb95:0xe45633,'dusk')
  for(const u of [4,21]){
   k.beam(f.at(u,.9,d+side*3.84),f.at(u+2,1.66,d+side*5.4),.067,0x9e8565)
  }
 }
 f.box(14,.64,d,24,.68,7.75,cream)
 f.box(14.2,2.19,d,20.6,2.47,7.02,cream)
 f.box(24.57,2.51,d,.2,1.56,6.49,navy,'glass')
 for(const v of [-2,0,2])f.box(24.71,2.51,d+v,.13,1.59,.13,cream)
 f.box(14.1,3.58,d,22.9,.35,7.62,cream)
 f.box(20.5,4.66,d,6.88,1.94,5.37,cream)
 f.box(24,4.96,d,.21,1.28,5.31,navy,'glass')
 for(const v of [-1.3,1.3])f.box(24.14,4.96,d+v,.16,1.42,.16,cream)
 f.box(20.76,5.74,d,7.8,.28,5.84,tint)
 f.tube(19.5,5.86,d,.16,2.46,steel,'metal','rod')
 f.box(19.5,7.48,d,.4,.27,2.47,cream)
 f.tube(19.5,8.3,d,.22,.22,0xffb863,'dusk','rod')
 f.box(13,4.15,d,3.2,.85,3.06,steel)
 for(const v of [-1,0,1])f.box(13,4.6,d+v,2.76,.12,.53,black)
}

export function homeport(k:Kit){
 const f=k.face(point(0,0),point(1,0))
 for(const i of occupied)launch(k,f,berth(i),i%3?blue:0x28618a)
 // Edge bands stay below deck level where the shore ramps down. Leave
 // the middle of each 3 m finger completely clear for foot travel.
 function finger(tip:number,d:number,dir:number){
  const u=tip-dir*8
  f.box(tip,0,d,.19,3.22,3.2,navy)
  f.box(tip,1.48,d,.24,.21,3.2,orange)
  for(const side of [-1,1]){
   f.box(u,.02,d+side*1.55,16,3.14,.14,steel)
   f.box(u,1.36,d+side*1.55,16,.31,.24,black)
   f.box(u,1.57,d+side*1.46,16,.07,.15,cream)
   for(const t of [1.4,12.35]){
    f.box(tip-dir*t,1.7,d+side*1.18,.17,.3,.16,black)
    f.box(tip-dir*t,1.86,d+side*1.18,.67,.08,.13,black)
   }
  }
  f.tube(tip+dir*.21,-1.87,d,.51,4.29,black,'matte','rod')
  f.tube(tip+dir*.21,2.3,d,.53,.24,cream,'matte','rod')
 }
 east.forEach((v,i)=>finger(tips[i],v+1.55,1))
 west.forEach(v=>finger(-54.29,v+1.55,-1))
}

// The shore caps have a different elevation from the bare-earth grid.
type Floor=(x:number,z:number)=>number|undefined
export const pierEdges:[XZ,XZ][]=[
 [[648,-1329.8],[607,-1252]],[[643,-1211.4],[713.9,-1176.2]],
 [[488.8,-1467.5],[463.5,-1354.5]],[[537,-1277],[587,-1219]]
]
export function pierHardware(k:Kit,floor:Floor,[a,b]:[XZ,XZ]){
 const f=k.face(a,b)
 for(let u=5;u<f.l-3;u+=13){
  const p=f.xz(u,1.85),y=floor(...p)??k.terrain.at(...p)
  if(y<.1)continue
  f.box(u,y+.045,1.85,1.33,.15,.76,steel)
  for(const offset of [-.32,.32]){
   f.tube(u+offset,y+.06,1.85,.26,.39,black,'metal','rod')
   f.tube(u+offset,y+.45,1.85,.37,.1,0xf0ad46,'metal','rod')
  }
  if(u!==18)continue
  f.box(u,y+.75,1.85,.14,1.55,.14,steel)
  k.put('ring',...f.at(u,y+1.14,2),.98,.98,.98,orange,'matte',f.yaw)
  for(const t of [-.42,.42]){
   f.box(u+t,y+1.14,2,.14,.16,.15,cream)
   f.box(u,y+1.14+t,2,.16,.14,.15,cream)
  }
 }
}
