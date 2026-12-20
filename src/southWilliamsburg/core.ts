import * as T from 'three'
import {type Block,type HeightField,touch} from '../data'
import {Kit,Finishes,type Front,type XZ} from '../kit'

// Keep the build and collision passes in the same coordinate frames. Only
// the build pass queues instances, lights, labels and distance groups.
export class District {
 readonly root=new T.Group()
 readonly blocks:Block[]=[]
 readonly palette:Finishes
 readonly draw:boolean
 constructor(readonly h:HeightField,materials?:Finishes){
  this.draw=!!materials
  this.palette=materials??new Finishes({})
  this.root.name='South Williamsburg'
 }
 kit(){return new Kit(this.palette,this.h)}
 add(k:Kit,name:string,[x,z]:XZ,range:number){
  if(!this.draw)return
  const group=k.flush(name),lod=new T.LOD()
  lod.position.set(x,this.h.at(x,z)+6,z)
  group.position.copy(lod.position).negate()
  lod.addLevel(group,0);lod.addLevel(new T.Group(),range*(touch?.74:1),.08)
  this.root.add(lod)
 }
 block(f:Front,u:number,d:number,w:number,t:number,lo:number,hi:number,ground=true){
  if(this.draw)return
  const a=u-w/2,b=u+w/2,l=d-t/2,r=d+t/2
  const ring=[...f.xz(a,l),...f.xz(b,l),...f.xz(b,r),...f.xz(a,r)]
  this.blocks.push([-911000-this.blocks.length,14,lo,hi,1,0,0,[ring],'',ground?1:0])
 }
}
export const sides=[-1,1]
