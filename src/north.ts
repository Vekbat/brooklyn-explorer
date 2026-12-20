import type {Atlas} from './data'
import {contains,winding} from './data'
import freight from '../data/kentLot.json'
import district from '../data/williamsburg.json'
import walks from '../data/northWalks.json'
import east from '../data/eastWalks.json'
import routes from '../data/eastRoutes.json'
import {restrictedYard,yardRoute} from './yardAccess'
import {insideBedfordCut} from './bedfordCut'

// Keep campus address matching separate from access. Visitors can follow
// selected paths without pinning arbitrary industrial delivery addresses.
export function insideYard(x:number,z:number){
 return x>=176&&x<1740&&z< -748&&z>=-2010&&east.zones['Brooklyn Navy Yard'].some(r=>contains(r,x,z))
}

const lot=freight.flat()
export function restrictedGround(x:number,z:number){
 return insideBedfordCut(x,z)||restrictedYard(x,z)||(x>=1156&&x<=1315&&z>=-1740&&z<=-1457&&winding(lot,x,z))
}

export function connectNorth(atlas:Atlas){
 atlas.core=[east.boundary]
 for(const [name,rings] of Object.entries(district.zones))atlas.zones[name]=[name==='Wallabout'?walks.wallabout:rings]
 for(const [name,parts] of Object.entries(east.zones))(atlas.zones[name]??=[]).push(...parts)
}
export const northWalks=[...walks.routes,routes.south,routes.hill,[...routes.navy.slice(0,-1),...yardRoute]]
export const reservedProps=new Set(walks.reserved.map(([x,z])=>x+','+z))
export const schaeferPier=walks.pier
