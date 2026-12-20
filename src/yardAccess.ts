import {contains,extents} from './data'
import type {XZ} from './kit'
import access from '../data/yardAccess.json'

// Bounds checks keep the walk and map landing tests cheap away from the Yard.
const work=access.restricted.map(rings=>({rings,bounds:extents(rings[0])}))
export function restrictedYard(x:number,z:number){
 if(x<200||x>1735||z> -748||z< -2045)return false
 for(const {rings,bounds:{l:left,t:top,a:right,b:bottom}} of work){
  if(x>=left&&x<=right&&z>=top&&z<=bottom&&contains(rings,x,z))return true
 }
 return false
}

export const yardRoute=access.route as XZ[]
export const shuttleLoop=access.shuttle as XZ[]
export const yardLines=access.lines as XZ[][]
