import type {Atlas} from './data'
import {winding} from './data'
import freight from '../data/kentLot.json'
import fence from '../data/yardFence.json'
import district from '../data/williamsburg.json'
import walks from '../data/northWalks.json'

// Close the fence behind the Yard, well outside the street-width walking margin.
// In particular, never snap a tap on the private side to the nearest public road.
const yard=[...fence,1150,-1490,800,-1460,800,-790]
export function insideYard(x:number,z:number){
 return x>=800&&x<1740&&z< -748&&z>=-1490&&winding(yard,x,z)
}

// The freight lot across the slip from Kent Gate has a separate perimeter.
const lot=freight.flat()
export function restrictedGround(x:number,z:number){
 return insideYard(x,z)||(x>=1156&&x<=1315&&z>=-1740&&z<=-1457&&winding(lot,x,z))
}

export function connectNorth(atlas:Atlas){
 // A single dissolved ring avoids both a map seam and an even-odd hole where
 // the two surveys overlap at the public forecourt on Flushing Avenue.
 atlas.core=[walks.boundary]
 for(const [name,rings] of Object.entries(district.zones))atlas.zones[name]=[name==='Wallabout'?walks.wallabout:rings]
}
export const northWalks=walks.routes
export const reservedProps=new Set(walks.reserved.map(([x,z])=>x+','+z))
export const schaeferPier=walks.pier
