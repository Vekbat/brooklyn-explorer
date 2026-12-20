// Metres east, up, south. The bridge chainage starts at the Brooklyn tower.
// On Broadway use distance from Marcy Av, with positive offsets to the south.
import type {Block,HeightField} from './data'
import type {V,XZ} from './kit'

export const sides=[-1,1]
export const span=1600*.3048
export const panel=span/80
export const anchor=panel*30
export const west=-1460,east=747,split=730
export class Alignment {
 readonly dx:number
 readonly dz:number
 readonly yaw:number
 constructor(readonly x:number,readonly z:number,slope:number){
  this.yaw=-Math.atan(slope)
  this.dx=Math.cos(this.yaw)
  this.dz=-Math.sin(this.yaw)
 }
 at(u:number,d=0):XZ{return [this.x+u*this.dx-d*this.dz,this.z+u*this.dz+d*this.dx]}
 point(u:number,y:number,d=0):V{
  const [x,z]=this.at(u,d)
  return [x,y,z]
 }
 ring(u:number,d:number,length:number,width:number):number[]{
  const a=u-length/2,b=u+length/2,l=d-width/2,r=d+width/2
  return [...this.at(a,l),...this.at(b,l),...this.at(b,r),...this.at(a,r)]
 }
}
export const bridge=new Alignment(1144,-2416.7,.3986)
export const broadway=new Alignment(2120,-1937,.4475)
export const center=1.4
export const roadSupports=[-1398,-1353,-1308,-1263,-1218,-1173,-1128,-1083,-1038,-993,-948,-903,-858,-813,-768,-737,
 235,267,308,343,376,413,448,482,516,557,591,626,660,699,718]
export const railSupports=[-109,-93,-77,-61,-45,-29,-13,13,31,81,96,124,146,167,188,207,234,258,282]
// Declared lengths/clearance constrain the unsampled middle of the channel.
// Outer road and the track bed diverge vertically on both approaches.
function profile(stations:XZ[],u:number){
 for(let i=1;i<stations.length;i++){
  const [a,y]=stations[i-1],[b,z]=stations[i]
  if(u<=b)return y+(z-y)*(u-a)/(b-a)
 }
 return stations[stations.length-1][1]
}
// Blend the last road segment into the local bare earth at Roebling Street.
const road:XZ[]=[[west,9.2],[-700,31.2],[-span,38.98],[0,38.98],[210,31.35],[395,25.8],[660,19.35],[705,17.48],[730,14.78],[east,15.38]]
const track:XZ[]=[[-1380,8.8],[-1260,13.6],[-755,32.8],[-685,35.9],[-span,40.3],[0,40.3],[192,36.1],[270,35.9],[565,27.35],[628,26.45],[704,26.4],[split,26.06]]
const crown=(u:number)=>1-(1+2*u/span)**2
export const roadY=(u:number)=>u> -span&&u<0?38.98+4.61*crown(u):profile(road,u)
export const trackY=(u:number)=>u> -span&&u<0?40.3+3.29*crown(u):profile(track,u)
export const width=(u:number)=>Math.abs(u+span/2)<span/2+anchor?18:
 u<0?18+Math.min(2.6,(-u-span-anchor)*.027):18+Math.min(2,(u-anchor)*.013)
export const stationY=(s:number)=>20.12-Math.max(0,s-54)*.011+Math.max(0,-s-65)*.007
export const platformY=21.47
// Offset the MTA reference points onto the sidewalk where they lie on the
// roadbed. The two largest corrections are 1.07 m north and 2.91 m south.
export const stairs:XZ[]=[[-89.67,10.42],[-87.98,-8.37],[-19.25,10.15],[-20.18,-7.72],[21.13,10.2],[20.4,-7.91]]
export const stairHalfWidth=(s:number,d:number)=>s< -75&&d<0?.84:1.05
export const lifts:XZ[]=[[-3.96,19.23],[-4.67,-13.55]]
export const ascent=(s:number)=>s<0?1:-1
export const stairRun=15.2
export const marcyEntrances:[number,number,number,string,string][]=stairs.map(([s,d])=>
 [...broadway.at(s,d),broadway.yaw+(ascent(s)>0?0:Math.PI),'Marcy Av','M J Z'])

// Samples along the turn off the viaduct and the reverse curve onto Broadway.
// Use the same chords, grades and bent positions in the scene and collision.
interface Chord {axis:Alignment;length:number;start:number;end:number;splay:number;splayEnd:number;pier:boolean}
export const turn:Chord[]=[]
const controls:V[]=[bridge.point(split,trackY(split)),[1840,25.65,-2139.7],[1856,25.16,-2131.6],
 [1873,24.62,-2119.6],[1890,24.03,-2104.3],[1907,23.5,-2085.7],[1924,22.83,-2067.4],
 [1941,22.1,-2049.5],[1958,21.38,-2031.4],[1970,20.99,-2018.9],[1982,20.66,-2007.4],
 [1993,20.55,-1998.8],[2004,20.52,-1992.2],broadway.point(-112,stationY(-112),center)]
for(let i=1;i<controls.length;i++){
 const [x,y,z]=controls[i-1],[x1,y1,z1]=controls[i]
 const axis=new Alignment(x,z,(z1-z)/(x1-x))
 turn.push({axis,length:Math.hypot(x1-x,z1-z),start:y,end:y1,
  splay:Math.min(1,Math.max(0,(i-8)/4)),splayEnd:Math.min(1,Math.max(0,(i-7)/4)),
  pier:[1,2,3,4,6,7,8,9,10,11].includes(i)})
}

// Surveyed descent between the bridge and the two Brooklyn street ends.
// Use the local terrain at the bottom of each ramp, including on rebuilds.
export function pathSections(q:number,height:HeightField){
 const line:V[]=[[anchor,roadY(anchor)+4.9,q*6.95],[204,37.1,q*7],[223,37.25,q*20.95],[267,35.2,q*21.35]]
 if(q>0)line.push([343,28.54,21.52],[400,24.54,21.61],[467,19.75,21.76],[526,height.at(...bridge.at(526,21.8))+.08,21.8])
 else line.push([342,30.96,-22.86],[469,25.2,-23.32],[550,21.83,-23.46],[680,18.47,-23.68],[741,height.at(...bridge.at(741,-23.8))+.08,-23.8])
 return line
}
export function williamsburgBridgeSolids(height:HeightField):Block[]{
 const result:Block[]=[]
 function solid(line:Alignment,u:number,d:number,l:number,w:number,y:number,top:number,ground=false){
  result.push([-42000-result.length,0,y,top,1,0,0,[line.ring(u,d,l,w)],'',+ground])
 }
 function post(line:Alignment,u:number,d:number,l:number,w:number,top:number){
  solid(line,u,d,l,w,height.at(...line.at(u,d))-.6,top,true)
 }
 // Short intervals keep the bounding boxes within a fraction of a metre
 // of the road surface, including the low opening over Driggs Avenue.
 for(let u=west;u<east;u+=8){
  const v=Math.min(east,u+8),mid=(u+v)/2
  const top=Math.max(roadY(u),roadY(v)),base=Math.min(roadY(u),roadY(v))-1.47
  solid(bridge,mid,0,v-u,width(mid)*2,base,top+.24)
  if(u<split&&u>=-1280){
   const end=Math.min(v,split)
   solid(bridge,(u+end)/2,0,end-u,7.8,Math.min(trackY(u),trackY(end))-1,Math.max(trackY(u),trackY(end))+.2)
  }
  if(v> -span-anchor&&u<anchor)for(const q of sides){
   solid(bridge,mid,q*10.21,v-u,.64,base,top+11.7)
   solid(bridge,mid,q*6.95,v-u,4.6,top+4.28,top+4.97)
  }
 }
 for(const t of [-span,0]){
  for(const q of sides){
   post(bridge,t,q*14.86,17,12.1,7.2)
   for(const side of sides)for(const a of sides){
    const d=q*(14.86+3.66*side)
    solid(bridge,t+a*panel,d,1.3,1.3,7,39.2)
    for(let y=39;y<99;y+=6){
     const f=(y-36)/60
     solid(bridge,t+a*(panel-3.6*f),d-q*4.5*f,1.65,1.73,y,y+6)
    }
   }
  }
  solid(bridge,t,0,9.2,34,98.4,103.1)
 }
 for(const u of [-span-199,197])post(bridge,u,0,35.2,43,roadY(u))
 for(const u of [-span-88,88])for(const a of sides)for(const q of sides)for(const d of [6.75,14.8])
  post(bridge,u+4.5*a,q*d,1.72,1.72,roadY(u)-.7)
 for(const u of roadSupports)for(const d of [-16,-4,4,16])post(bridge,u,d,1.14,1.07,roadY(u)-.8)
 for(const q of sides){
  const path=pathSections(q,height)
  for(let i=1;i<path.length;i++){
   const [u,y,d]=path[i-1],[v,z,e]=path[i],a=bridge.at(u,d),b=bridge.at(v,e)
   const axis=new Alignment(...a,(b[1]-a[1])/(b[0]-a[0]))
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(length/6)
   for(let j=0;j<n;j++){
    const start=y+(z-y)*j/n,end=y+(z-y)*(j+1)/n
    solid(axis,(j+.5)*length/n,0,length/n,3.62,Math.min(start,end)-.54,Math.max(start,end)+.18)
   }
  }
 }
 for(const c of turn){
  solid(c.axis,c.length/2,0,c.length+.68,c.splay>=1?12.39:10.7,Math.min(c.start,c.end)-1.45,c.start+.24)
  if(c.pier)for(const d of [-4.2,4.2])post(c.axis,0,d,.86,.85,c.start-.7)
 }
 for(let s=-112;s<286;s+=10)
  solid(broadway,s+5,center,10,12.4,stationY(s+10)-1.35,stationY(s)+.22)
 for(const s of railSupports)for(const q of sides)post(broadway,s,center+q*5.6,.76,.68,stationY(s)-.42)
 for(const q of sides){
  solid(broadway,0,center+q*7.52,149,4,platformY-1.1,platformY)
  solid(broadway,-17.5,center+q*9.42,114,.18,platformY,platformY+2.5)
  solid(broadway,-.5,center+q*7.52,77,4.43,24.04,25.22)
  solid(broadway,-66.5,center+q*7.52,13,4.43,24.04,25.22)
  solid(broadway,0,center+q*11.6,13.2,7,platformY-.95,25.55)
 }
 for(const [s,d] of stairs){
  const base=height.at(...broadway.at(s,d))
  for(let i=0;i<8;i++){
   const y=base+(platformY-base)*i/8
   solid(broadway,s+ascent(s)*(i+.5)*stairRun/8,d,stairRun/8,2*stairHalfWidth(s,d)+.16,y-.42,y+3.72,i<2)
  }
 }
 for(const [s,d] of lifts)post(broadway,s,d,3.2,3.67,26.5)
 return result
}
