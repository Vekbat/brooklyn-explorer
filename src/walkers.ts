import type {Streets} from './data'
import type {Furnishing} from './streets'
import type {Tree} from './trees'
import {fleetApproach} from './fleet'

// Metres in the city grid. These are illustrative groups, not attendance data.
// The last value, when present, is clear walking distance either side of a
// midpoint. Heading is measured from +Z, just like the normalized figure GLBs.
export type Guest=[x:number,z:number,heading:number,style:number,walk?:number]
export const visitors:Guest[]=[
 // The broad apron between the cafe tables and the City Point entrance.
 [-19.47,99.38,1.56,9,6],
 // The apron on the Brooklyn side of the glass pavilion.
 [-803.2,-1478.2,2.36,0],[-802.31,-1477.9,2.87,8],[-801.96,-1479, -1.76,6],
 [-798.7,-1473.7,1.55,5,7],[-788.5,-1476.9,-2.48,1],[-787.45,-1477.4,-2.52,9],
 [-783.24,-1479.1,-2.58,4],[-777.9,-1486.85,3.11,6,8],[-809.5,-1483.2,.25,3],
 // Borough Hall, on the broad paving north of the Portico.
 [-632.24,-230.92,1.2,0],[-631.02,-231.13,-1.2,8],[-619.2,-229.7,1.61,9,8],
 [-615.32,-225.9,2.85,4],[-615.7,-227,.3,5],[-607.85,-235.24,-1.24,7],
 [-623.5,-241.8,1.58,6,7],[-604.8,-224.2,-1.59,3],[-631.2,-224.1,1.23,1],
 // Water Street is between the named views and the bridge. Place people
 // on the two far corners, leaving the crossing and the photo corridor clear.
 [-562.54,-1361.47,2.79,1],[-563.49,-1362.58,2.91,0],[-550.46,-1363.07,-2.62,8],
 [-550.18,-1364.2,-2.91,4],[-561.86,-1375.7,3.09,6,6],
 // Washington Street south of Water Street.
 [-564.3,-1335.7,2.68,1],[-565.2,-1335.2,2.62,4],[-550.9,-1339.2,-2.47,0],
 [-551.65,-1325.3,-.046,9,6],[-564.9,-1321.6,3.09,5,8],[-563.5,-1336.4,2.71,8],
 // Fulton Ferry, Cadman Plaza, the marquee at BAM, Barclays and the Fulton Mall.
 [-1034.2,-1367.8,-1.96,1],[-1033.3,-1368.1,-1.88,5],[-1047.51,-1364.77,-1.69,7],
 [-619.9,-782.34,3.1,0],[-621.2,-782.22,2.74,4],[-621.6,-759.4,.04,9,7],
 [485.5,462.21,-1.69,7],[488.3,461.87,-1.64,5,5],[468.6,436.4,-.38,8],
 [555.34,831.99,1.15,0],[554.3,831.8,1.71,1],[574.7,839.76,1.13,6,7],
 [-192.42,48.72,1.14,8],[-193.47,48.14,1.07,4],[-168.76,47.32,1.08,0],
 // Junior's, the two shopping streets and Hudson Avenue.
 [108.5,125.4,-1.59,1],[107.45,125.7,1.29,5],[119.3,138.9,.34,7],
 [-1068,-468.88,1.21,4],[-1067.1,-468.6,-1.95,1],[-1068,-454.95,1.22,6,5],
 [156.1,-1377.46,2.9,0],[155.6,-1376.62,2.75,1],[166.73,-1371.8,-.056,5,6]
]
// Summit terrace in the landmark frame. The granite plinth is ±8.5 m and
// the benches are at ±17 m. Leave both and the centre of the approach clear.
const parkAngle=41.08*Math.PI/180,c=Math.cos(parkAngle),s=Math.sin(parkAngle)
for(const [u,d,yaw,k,distance] of [
 [-5.91,11.48,1.37,1],[-4.97,11.25,-1.2,0],[2.71,11.84,-2.84,4],[3.7,11.63,-2.96,8],
 [4.2,14.9,Math.PI/2,9,5.6],[-13,1,0,6,9],[15,-3,2.9,7],[3,-12,-1.58,5,9],
 [-6.7,-14.87,1.09,8],[11.52,-8.3,-.5,3],[-12.9,14,.74,0]
])visitors.push([631.29+c*u-s*d,-87.68+s*u+c*d,yaw-parkAngle,k,distance])

type Point={x:number,z:number}
type Road=Furnishing['r'][number]
export type Stroll={angle:number,reach:number,speed:number}
type Obstacle={x:number,z:number,r:number}
const key=(x:number,z:number)=>Math.floor(x/8)*2048+Math.floor(z/8)

// Cells include the obstacle's clearance, so each sampled point only needs
// one lookup, even along a cell edge. Used once to plan a walk, never per frame.
export class Sidewalks{
 private grid=new Map<number,Obstacle[]>()
 private roads=new Map<number,Road[]>()
 constructor(private streets:Streets,private mask:Uint8Array,tiles:Furnishing[],trees:Tree[],starts:Point[]){
  for(const [x,z,diameter] of trees)this.reserve(x,z,.64+Math.min(diameter*.013,.45))
  for(const {x,z} of starts)this.reserve(x,z,2.45)
  for(const t of tiles){
   for(const [,x,z] of t.f)this.reserve(x,z,.79)
   for(const [x,z] of t.s)this.reserve(x,z,2.75)
   for(const road of t.r){
    const [x,z,u,v,l,r]=road,pad=Math.max(-l,r)+4
    for(let i=Math.floor((Math.min(x,u)-pad)/8);i<=Math.floor((Math.max(x,u)+pad)/8);i++)
     for(let j=Math.floor((Math.min(z,v)-pad)/8);j<=Math.floor((Math.max(z,v)+pad)/8);j++){
      const cell=i*2048+j
      if(!this.roads.has(cell))this.roads.set(cell,[])
      this.roads.get(cell)!.push(road)
     }
   }
  }
 }
 reserve(x:number,z:number,r:number){
  const obstacle={x,z,r}
  for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++)
   for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++){
    const cell=i*2048+j
    if(!this.grid.has(cell))this.grid.set(cell,[])
    this.grid.get(cell)!.push(obstacle)
   }
 }
 free(x:number,z:number){
  const i=Math.floor(x)+2304,j=Math.floor(z)+2304
  if(i<0||i>=4096||j<0||j>=4096||this.mask[i+4096*j]>61||fleetApproach(x,z))return false
  const obstacles=this.grid.get(key(x,z))
  if(obstacles)for(const a of obstacles)if((x-a.x)**2+(z-a.z)**2<a.r*a.r)return false
  return this.streets.heights.at(x,z)>.14&&!this.streets.solid(x,z,undefined,.58)
 }
 // Locate only the block of the nearest lane, never the crossing.
 lane(x:number,z:number){
  let best:Road|undefined,near=Infinity
  for(const a of this.roads.get(key(x,z))??[]){
   const dx=a[2]-a[0],dz=a[3]-a[1],len=Math.hypot(dx,dz)
   const u=((x-a[0])*dx+(z-a[1])*dz)/len
   const d=Math.abs(((z-a[1])*dx-(x-a[0])*dz)/len)
   if(u>4&&u<len-4&&d<near){near=d;best=a}
  }
  return best
 }
 plan(x:number,z:number,yaw:number,reach?:number):Stroll|undefined{
  if(!reach){
   const a=this.lane(x,z)
   if(!a)return
   const dx=a[2]-a[0],dz=a[3]-a[1],len=Math.hypot(dx,dz)
   const u=((x-a[0])*dx+(z-a[1])*dz)/len
   const v=((z-a[1])*dx-(x-a[0])*dz)/len
   const fromCurb=Math.max(a[4]-v,v-a[5])
   if(fromCurb<1||fromCurb>3.4)return
   reach=Math.min(u-10,len-u-10,11)
   yaw=Math.atan2(dx,dz)+(Math.cos(yaw-Math.atan2(dx,dz))<0?Math.PI:0)
  }
  const dx=Math.sin(yaw),dz=Math.cos(yaw),h=this.streets.heights
  let distance=0
  for(let d=.5;d<=reach;d+=.5){
   const a=x+d*dx,b=z+d*dz,u=x-d*dx,v=z-d*dz
   if(!this.free(a,b)||!this.free(u,v)||Math.abs(h.at(a,b)-h.at(a-dx*.5,b-dz*.5))>.064||
      Math.abs(h.at(u,v)-h.at(u+dx*.5,v+dz*.5))>.064)break
   distance=d
  }
  if(distance<3.5)return
  for(let d=-distance;d<=distance;d+=.5)this.reserve(x+d*dx,z+d*dz,1.04)
  return {angle:yaw,reach:distance,speed:1.09+.2*Math.cos(x+z)}
 }
}
