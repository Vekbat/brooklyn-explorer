/** Williamsburg outdoor sites. Survey controls and scope in docs/northWilliamsburg.md. */
import * as T from 'three'
import {type HeightField,type Block} from './data'
import {Kit,type Finishes} from './kit'
import survey from '../data/northWilliamsburg.json'
import {obstacles} from './northWilliamsburg/layout'
import {meeker} from './northWilliamsburg/meeker'
import {parks} from './northWilliamsburg/parks'
import {stations} from './northWilliamsburg/transit'
import {landmarks} from './northWilliamsburg/landmarks'

export {meekerFloor} from './northWilliamsburg/meeker'
export {entrances} from './northWilliamsburg/transit'
export {bins,adjust} from './northWilliamsburg/landmarks'
export const routeTitle='Bedford to Montrose'
export const route:number[][]=survey.route
export const places:Record<string,number[]>=survey.places

export function solids(height:HeightField):Block[]{
 const {rows,add,kit}=obstacles(height)
 stations(kit,add)
 parks(kit,add)
 meeker(kit,add)
 landmarks(kit,[],add)
 return rows
}
export function build(materials:Finishes,height:HeightField,rows:Block[]):T.Group{
 const root=new T.Group(),kit=()=>new Kit(materials,height)
 const scene={root,kit}
 root.name='Williamsburg · Kent Avenue to Montrose'
 stations(kit(),undefined,scene)
 parks(kit(),undefined,scene)
 meeker(kit(),undefined,scene)
 landmarks(kit(),rows,undefined,scene)
 return root
}
export {parkTrees} from './northWilliamsburg/parks'
