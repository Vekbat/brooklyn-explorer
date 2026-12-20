import {clamp,contains,winding} from './data'

// Hard water boundary in metres east and south. Only the Brooklyn core
// receives a flight margin. Bridge walks use the modeled deck independently.
const river=[
 -2020,-1070,-1880,-1260,-1855,-1342,-1680,-1430,-1460,-1590,-1240,-1910,-1000,-1980,
 -680,-2020,-300,-1990,120,-2060,470,-2120,500,-1810,295,-1695,-145,-1550,
 -660,-1445,-1060,-1250,-1270,-910,-1300,-520,-1540,-205,-1850,-340,-2020,-720
]
export const flightLimit=160
export const walkMargin=28
const tolerance=1e-8
type Edge={x:number,z:number,d:number}

function closest(r:number[],x:number,z:number,hit:Edge){
 let best=hit.d*hit.d
 for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
  const u=r[i]-r[j],v=r[i+1]-r[j+1]
  const f=clamp(((x-r[j])*u+(z-r[j+1])*v)/(u*u+v*v||1),0,1)
  const a=r[j]+f*u,b=r[j+1]+f*v
  const d=(a-x)**2+(b-z)**2
  if(d<best){best=d;hit.x=a;hit.z=b}
 }
 hit.d=Math.sqrt(best)
}

export class Coverage{
 readonly river=river
 constructor(public polygons:number[][][]){}
 inside(x:number,z:number){return this.polygons.some(r=>contains(r,x,z))}
 edge(x:number,z:number,scenic=true):Edge{
  const hit={x,z,d:0}
  if(this.inside(x,z)||scenic&&winding(river,x,z))return hit
  hit.d=Infinity
  for(const polygon of this.polygons)for(const ring of polygon)closest(ring,x,z,hit)
  // An exact projection onto a river segment may round to either side
  // of the winding test. Include the segment itself without adding a halo.
  if(scenic){
   const water={x,z,d:Infinity}
   closest(river,x,z,water)
   if(water.d<tolerance)return {x,z,d:0}
  }
  return hit
 }
 // Legacy bookmarks used a rectangle. Keep them readable so navigation can
 // project them safely, and accept every point in the current flight envelope.
 canRestore(x:number,z:number){
  const legacy=x>=-3100&&x<=1750&&z>=-3000&&z<=1650
  // The previous bridge flight area allowed saved views north of the rectangle.
  const canal=z< -3000&&Math.hypot(x+1038,z+2730)<=409
  return legacy||canal||this.edge(x,z).d<=flightLimit+tolerance
 }
 // Compare distances to the actual boundaries, after expanding only the core.
 limit(x:number,z:number,margin=flightLimit){
  if(winding(river,x,z))return {x,z}
  const p=this.edge(x,z,false)
  if(p.d<=margin+tolerance)return {x,z}
  const water={x,z,d:Infinity}
  closest(river,x,z,water)
  if(water.d<tolerance)return {x,z}
  if(water.d<=p.d-margin)return {x:water.x,z:water.z}
  const f=margin/p.d
  return {x:p.x+(x-p.x)*f,z:p.z+(z-p.z)*f}
 }
}

// A flight between two valid positions can cross the Navy Yard. Projecting
// each frame separately changes banks abruptly at the middle of the Yard.
// Use public street bends to find a continuous route before measuring roofs.
type Position={x:number,z:number}
const bends=[
 [-920,-1130],[-220,-690],[660,-505],[1035,-739],[1455,-720],[1690,-797],
 [1710,-1025],[1360,-1470],[1240,-1810],[1570,-2060],[1550,-2480],[1810,-2700]
].map(([x,z])=>({x,z}))
const lengthXZ=(a:Position,b:Position)=>Math.hypot(b.x-a.x,b.z-a.z)
const mix=(a:Position,b:Position,f:number)=>({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f})
export function flightPath(coverage:Coverage,a:Position,b:Position){
 const north=(p:Position)=>p.x>620&&p.z< -420
 const direct={length:lengthXZ(a,b),at:(f:number)=>mix(a,b,f)}
 if(!north(a)&&!north(b))return direct
 function visible(u:Position,v:Position){
  // Leave a half-sample of headroom at bends. The final clamp still handles
  // bookmarks exactly on the outer flight limit.
  const n=Math.ceil(lengthXZ(u,v)/24)
  for(let i=1;i<n;i++){
   const p=mix(u,v,i/n)
   if(coverage.edge(p.x,p.z).d>flightLimit-12)return false
  }
  return true
 }
 if(visible(a,b))return direct
 // Prefer a single bend where possible. Consecutive points on the spine
 // connect in both directions, including flights inside the north district.
 const entry=bends.map(v=>visible(a,v)?lengthXZ(a,v):Infinity)
 const exit=bends.map(v=>visible(b,v)?lengthXZ(b,v):Infinity)
 let best=Infinity,way:Position[]=[]
 for(let i=0;i<bends.length;i++)for(const sign of [-1,1]){
  let d=entry[i]
  for(let j=i;j>=0&&j<bends.length&&d<best;j+=sign){
   if(j!==i)d+=lengthXZ(bends[j-sign],bends[j])
   if(d+exit[j]>=best)continue
   best=d+exit[j]
   way=bends.slice(Math.min(i,j),Math.max(i,j)+1)
   if(sign<0)way.reverse()
  }
 }
 if(!way.length)return direct
 // Round each turn inside the known clear area and parameterize by metres.
 // Both the roof sweep and the animation must sample exactly the same track.
 const corners=[a,...way,b],path=[a],offset=[0]
 for(let i=1;i<corners.length-1;i++){
  const u=corners[i-1],v=corners[i],w=corners[i+1]
  const before=lengthXZ(u,v),after=lengthXZ(v,w),radius=Math.min(before*.35,after*.35,95)
  if(radius<.01)continue
  const left=mix(v,u,radius/before),right=mix(v,w,radius/after)
  for(let j=0;j<=10;j++){
   const t=j/10
   path.push(mix(mix(left,v,t),mix(v,right,t),t))
  }
 }
 path.push(b)
 for(let i=1;i<path.length;i++)offset.push(offset[i-1]+lengthXZ(path[i-1],path[i]))
 const length=offset[offset.length-1]
 return {length,at(f:number){
  let i=1
  const d=length*f
  while(i<path.length-1&&offset[i]<d)i++
  return mix(path[i-1],path[i],(d-offset[i-1])/(offset[i]-offset[i-1]||1))
 }}
}
