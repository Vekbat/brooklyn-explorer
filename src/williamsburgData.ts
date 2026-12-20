import {records, type Atlas, type Block, type Distant, type Streets} from './data'
import type {Furnishing} from './streets'
import type {Tree} from './trees'
import type {Approach} from './chart'
import {insideYard,reservedProps} from './north'
import {greenway} from './wallaboutGreenway'
import {c,s,site} from './dominoSite'
import {broadway,stairs,ascent,stairRun} from './williamsburgBridgeLayout'
import lanes from '../data/lanes.json'

type Survey = Pick<Atlas, 'roads' | 'parks'> & {
 buildings: Block[]
 street: Record<string, Furnishing>
 trees: Tree[]
 addresses: Approach[]
 lanes: Record<string, number[]>
}

export const loadNorth=()=>records<Survey>('williamsburg')

function keep<T>(items:T[],test:(item:T)=>boolean){
 let n=0
 for(const item of items)if(test(item))items[n++]=item
 items.length=n
}

// Merge before the landmark passes, collision hash and frontage indices. The
// original rows retain their positions, including along the overlapping seam.
export async function extendCity(rows:Block[],far:Distant[],furnish:Record<string,Furnishing>,
 trees:Tree[],atlas:Atlas,addresses:Approach[],survey?:Survey):Promise<void>{
 const extra=survey??await loadNorth()
 const promoted=new Set(extra.buildings.map(b=>b[0]))
 keep(far,b=>!promoted.has(b[3]))
 const offset=rows.length
 for(const b of extra.buildings)rows.push(b)
 // One shared lot address would otherwise generate a search result from a
 // Navy Yard frontage even without a matching municipal address point.
 for(const b of rows)if(b[8]==='652 KENT AVENUE')b[8]=''
 keep(addresses,([name,x,z])=>!insideYard(x,z)&&!name.includes('BROOKLYN NAVY YARD')&&name!=='652 KENT AVE')
 addresses.push(...extra.addresses)
 atlas.roads.push(...extra.roads)
 atlas.parks.push(...extra.parks)
 trees.push(...extra.trees)
 // Streetscape reads the same lane dictionary when a street cell first opens.
 Object.assign(lanes,extra.lanes)
 for(const [key,tile] of Object.entries(extra.street)){
  // A negative index points to a previously undressed edge in the base pack.
  for(const f of tile.a)f[0]=f[0]<0?-f[0]-1:offset+f[0]
  const prior=furnish[key]
  if(!prior){furnish[key]=tile;continue}
  prior.a.push(...tile.a)
  prior.c.push(...tile.c)
  prior.r.push(...tile.r)
  prior.f.push(...tile.f)
  prior.v.push(...tile.v)
  prior.p.push(...tile.p)
  prior.s.push(...tile.s)
  if(tile.u)(prior.u??=[]).push(...tile.u)
 }
}

const [originX,originZ]=site(0,0)
function inPark(x:number,z:number){
 const u=(x-originX)*c+(z-originZ)*s
 const v=(z-originZ)*c-(x-originX)*s
 // Includes all bespoke planting beds, the promenade and Domino Square.
 return v>=-213&&v<=171&&u>=-82&&(u<=-21||(u<=23&&v>=54&&v<=114))
}

function onPath(x:number,z:number,r:number){
 if(x<929||x>1745||z< -1472||z> -736)return false
 for(let i=1;i<greenway.length;i++){
  const [ax,az]=greenway[i-1],[bx,bz]=greenway[i]
  const dx=bx-ax,dz=bz-az
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
  if((x-ax-t*dx)**2+(z-az-t*dz)**2<(1.58+r)**2)return true
 }
 return false
}

function nearMarcy(x:number,z:number){
 if(x<2020||x>2160||z< -1990||z> -1900)return false
 const u=(x-broadway.x)*broadway.dx+(z-broadway.z)*broadway.dz
 const v=(z-broadway.z)*broadway.dx-(x-broadway.x)*broadway.dz
 return stairs.some(([start,d])=>{
  const along=(u-start)*ascent(start)
  return along>=-1.5&&along<=stairRun+1.5&&Math.abs(v-d)<=1.13+1.5
 })
}

// Resolve the hand-built sites against their final collision geometries. This
// also trims existing props on the shared edge without modifying old packs.
export function reserveNorth(streets:Streets,furnish:Record<string,Furnishing>,trees:Tree[],addresses:Approach[]){
 function clear(x:number,z:number,r:number,h:number){
  if(x<920||x>2400||z< -3060||z> -544)return true
  if(onPath(x,z,r)||inPark(x,z)||nearMarcy(x,z))return false
  if(z< -2900&&x<2040||z> -1770&&z< -1480)return true
  const y=streets.heights.at(x,z)
  for(const b of streets.candidates(x,z)){
   if(b[3]<y+.08||(!b[9]&&b[2]>y+h))continue
   if(streets.touches(b,x,z,r))return false
  }
  return true
 }
 const reserved=(x:number,z:number)=>x>=600&&z<0&&reservedProps.has(x+','+z)
 keep(trees,([x,z])=>!reserved(x,z)&&clear(x,z,.43,9))
 keep(addresses,([,x,z])=>clear(x,z,.42,1.9))
 for(const t of Object.values(furnish)){
  keep(t.f,([kind,x,z])=>!reserved(x,z)&&clear(x,z,.48,kind==='hydrant'?1:9.6))
  keep(t.p,([x,z])=>!reserved(x,z)&&clear(x,z,.48,1.93))
  if(t.u)keep(t.u,([,x,z])=>clear(x,z,.36,.2))
  keep(t.v,([x,z,a])=>{
   // A single centre test misses narrow bridge supports beside a bumper.
   const dx=1.51*Math.sin(a),dz=1.51*Math.cos(a)
   return clear(x,z,1.35,2.2)&&clear(x-dx,z-dz,1.42,2.2)&&clear(x+dx,z+dz,1.42,2.2)
  })
 }
}
