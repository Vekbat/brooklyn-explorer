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
