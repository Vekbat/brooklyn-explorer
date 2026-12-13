import {clamp,contains,winding} from './data'

// The shore, open water, both spans and the small modeled Canal Street approach.
// Coordinates in metres east and south, following the ferry's full turning basin.
// This corridor widens the flight envelope only. It never grants walking clearance.
const river=[
 -2270,-1110,-1940,-1520,-1630,-1870,-1250,-2040,-900,-2180,-620,-2110,
 -200,-2045,225,-2110,510,-2110,520,-1810,295,-1695,-145,-1550,
 -660,-1445,-1060,-1250,-1270,-910,-1300,-520,-1540,-205,-1930,-125,-2300,-375
]
const crossings=[
 [-955,-1455,-1835,-2375,49],[-543,-1565,-1038,-2730,59]
]
export const flightLimit=350
export const walkMargin=28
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
 constructor(public polygons:number[][][]){}
 inside(x:number,z:number){return this.polygons.some(r=>contains(r,x,z))}
 edge(x:number,z:number,scenic=true):Edge{
  const hit={x,z,d:0}
  if(this.inside(x,z)||scenic&&winding(river,x,z))return hit
  hit.d=Infinity
  for(const polygon of this.polygons)for(const ring of polygon)closest(ring,x,z,hit)
  if(!scenic)return hit
  closest(river,x,z,hit)
  for(const [a,b,c,e,r] of crossings){
   const dx=c-a,dz=e-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
   const u=a+t*dx,v=b+t*dz,d=Math.hypot(u-x,v-z)
   if(d<=r)return {x,z,d:0}
   if(d-r<hit.d){hit.x=u+(x-u)*r/d;hit.z=v+(z-v)*r/d;hit.d=d-r}
  }
  return hit
 }
 // Legacy bookmarks used a rectangle. Keep them readable so navigation can
 // project them safely, and accept every point in the current flight envelope.
 canRestore(x:number,z:number){
  const legacy=x>=-3100&&x<=1750&&z>=-3000&&z<=1650
  return legacy||this.edge(x,z).d<=flightLimit+.001
 }
 // Projection onto the allowed offset keeps the direction of the camera intact.
 limit(x:number,z:number,margin=flightLimit){
  const p=this.edge(x,z)
  if(p.d<=margin)return {x,z}
  const f=margin/p.d
  return {x:p.x+(x-p.x)*f,z:p.z+(z-p.z)*f}
 }
}
