import * as T from 'three'
import {type Block,type HeightField,touch} from '../data'
import {type Front,Kit,Finishes} from '../kit'

export type Scene={root:T.Group,kit:()=>Kit}
export type Add=(ring:number[],bottom:number,top:number,ground?:boolean)=>void
export const sides=[-1,1]
export const steel=0x343d40,cream=0xe1d7c0

export function frame(k:Kit,x:number,z:number,dx:number,dz:number){
 return k.face([x,z],[x+dx,z+dz])
}
export function rect(f:Front,u:number,d:number,w:number,l:number){
 return [...f.xz(u-w/2,d-l/2),...f.xz(u+w/2,d-l/2),
         ...f.xz(u+w/2,d+l/2),...f.xz(u-w/2,d+l/2)]
}
export function volume(f:Front,add:Add|undefined,u:number,d:number,w:number,l:number,h:number){
 const y=f.h(u,d)
 add?.(rect(f,u,d,w,l),y-.65,y+h,true)
 return y
}
export function batch(root:T.Group,k:Kit,title:string,range=0,shadow=true){
 const group=k.flush(title,shadow)
 if(!range){root.add(group);return}
 const lod=new T.LOD(),box=new T.Box3().setFromObject(group)
 box.getCenter(lod.position)
 group.position.copy(lod.position).negate()
 lod.name=title
 lod.addLevel(group,0)
 lod.addLevel(new T.Group(),box.getSize(new T.Vector3()).length()*.5+range*(touch?.74:1),.08)
 root.add(lod)
}
export function obstacles(height:HeightField){
 const rows:Block[]=[]
 const add:Add=(r,low,top,ground=false)=>{
  rows.push([-93100-rows.length,14,low,top,1,0,0,[r],'',ground?1:0])
 }
 // A frame needs only HeightField for xz and grade work. No material lookup.
 return {rows,add,kit:new Kit(new Finishes({}),height)}
}
