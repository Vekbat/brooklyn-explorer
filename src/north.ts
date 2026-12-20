import type {Atlas} from './data'
import {contains} from './data'
import district from '../data/williamsburg.json'
import walks from '../data/northWalks.json'
import full from '../data/fullWalks.json'
import east from '../data/eastWalks.json'
import routes from '../data/eastRoutes.json'
import {yardRoute} from './yardAccess'
import {insideBedfordCut} from './bedfordCut'
import {insideBqeCut} from './bqeLayout'

// Keep campus address matching separate from access. Free roaming does
// not require adding industrial delivery addresses to place search.
export function insideYard(x:number,z:number){
 return x>=176&&x<1740&&z< -748&&z>=-2010&&east.zones['Brooklyn Navy Yard'].some(r=>contains(r,x,z))
}

export function restrictedGround(x:number,z:number){
 return insideBedfordCut(x,z)||insideBqeCut(x,z)
}

export function connectNorth(atlas:Atlas){
 atlas.core=[full.boundary]
 for(const [name,rings] of Object.entries(district.zones))atlas.zones[name]=[name==='Wallabout'?walks.wallabout:rings]
 for(const zones of [east.zones,full.zones])for(const [name,parts] of Object.entries(zones))(atlas.zones[name]??=[]).push(...parts)
}
export const northWalks=[...walks.routes,routes.south,routes.hill,[...routes.navy.slice(0,-1),...yardRoute]]
export const reservedProps=new Set(walks.reserved.map(([x,z])=>x+','+z))
export const schaeferPier=walks.pier
