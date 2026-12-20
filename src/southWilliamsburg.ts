/** Outdoor additions only. Survey controls and limitations in docs/southWilliamsburg.md. */
import survey from '../data/southWilliamsburg.json'
import type {Block,HeightField} from './data'
import type {Finishes} from './kit'
import {District} from './southWilliamsburg/core'
import {crossings,parks} from './southWilliamsburg/parks'
import {broadway} from './southWilliamsburg/rail'
import {shops} from './southWilliamsburg/shops'

export {bins} from './southWilliamsburg/shops'
export {entrances} from './southWilliamsburg/rail'
export const places:Record<string,number[]>=survey.places
export const route:number[][]=survey.route
export const routeTitle='Lee Avenue to Broadway'

// The Lee shop meshes follow the unchanged OTI collision and address rows.
export function adjust(_rows:Block[],_height:HeightField):void{}
function district(height:HeightField,materials?:Finishes){
 const city=new District(height,materials)
 crossings(city)
 parks(city)
 broadway(city)
 return city
}
export function solids(height:HeightField):Block[]{return district(height).blocks}
export function build(materials:Finishes,height:HeightField,rows:Block[]){
 const city=district(height,materials)
 shops(city,rows)
 return city.root
}
