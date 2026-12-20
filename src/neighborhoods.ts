import * as T from 'three'
import {Atlas,Block,clamp,contains,Streets,touch} from './data'
import {Finishes,Front,Kit} from './kit'
import type {Furnishing} from './streets'
import {shopfront,shopMaterial,shopSigns,shopStreet,retailStreets} from './shopfronts'
import {backyard,lotBehind,Lot} from './backyards'

type Site={x:number,z:number,y:number,garden:boolean,face:Front,build:(fine:boolean)=>void}
type Batch={mesh:T.InstancedMesh,cost:number}
type Part={batch:Batch,matrices:Float32Array,colors:Float32Array}
type Packet={parts:Part[],cost:number}
type Request={site:Site,fine:boolean,priority:number}
const grid=(v:number)=>Math.floor(v/64)
const limit=touch?20500:41400

/** Extra detail for ordinary streets. The public frontage, exclusion list and
 * collision hash are shared with navigation and Architecture, never changed. */
export class Neighborhoods{
 group=new T.Group()
 triangles=0
 private kit:Kit
 private sectors=new Map<number,Site[]>()
 private batches=new Map<string,Batch>()
 private cache=new Map<Site,Packet[]>()
 private eye=new T.Vector3(Infinity,0,0)
 private shadow=this.eye.clone()
 private dirty=false
 constructor(materials:Finishes,streets:Streets,rows:Block[],fronts:number[][],excluded:Set<number>,furnish:Record<string,Furnishing>,atlas:Atlas){
  this.group.name='Neighborhood shops and gardens'
  const k=this.kit=new Kit(materials,streets.heights)
  const add=(site:Site)=>{
   const key=grid(site.x)*4096+grid(site.z)
   if(!this.sectors.has(key))this.sectors.set(key,[])
   this.sectors.get(key)!.push(site)
  }
  const roads=Object.values(furnish).flatMap(t=>t.r).filter(r=>retailStreets.has(r[10]))
  const signs=shopSigns(),lots:Lot[]=[]
  const district=(name:string,x:number,z:number)=>atlas.zones[name]?.some(p=>contains(p,x,z))
  for(const [i,x,z,u,v,setback] of fronts){
   const b=rows[i]
   if(!b?.[9]||excluded.has(b[0]))continue
   const f=k.face([x,z],[u,v]),cx=(x+u)*.5,cz=(z+v)*.5
   if(b[6]){
    if(f.l<4.05||f.l>78||b[3]-b[2]<5.3||setback>6)continue
    const street=shopStreet(f,roads,district('DUMBO',cx,cz),district('Fort Greene',cx,cz)||district('Clinton Hill',cx,cz))
    if(street<0||!atlas.core.some(p=>contains(p,cx,cz)))continue
    for(const shop of shopfront(f,b,street,streets,signs))add(shop)
   }else if((b[1]===0||b[1]===1)&&b[4]>=2&&b[4]<=5&&f.l>=4.3&&f.l<=9&&
    ['Boerum Hill','Cobble Hill','Fort Greene','Brooklyn Heights','Clinton Hill'].some(name=>district(name,cx,cz))){
    const lot=lotBehind(f,b,setback)
    if(lot)lots.push(lot)
   }
  }
  for(const site of backyard(lots,streets,atlas))add(site)
 }
 private batch(key:string){
  const existing=this.batches.get(key)
  if(existing)return existing
  const palette=this.kit.palette
  const hedge=key==='hedge',twig=key==='twig',box=key==='box'
  const g=box?new T.BoxGeometry():hedge?new T.IcosahedronGeometry(.5,0):
   twig?new T.CylinderGeometry(.115,.5,1,4,1,true):new T.PlaneGeometry()
  const cost=(g.index?.count??g.attributes.position.count)/3
  // A pane or sign always comes with at least one framing box.
  const maximum=Math.floor(limit/(box||hedge||twig?cost:12))
  const mat=box?palette.get('matte'):hedge?palette.get('foliage'):twig?palette.get('bark'):shopMaterial(palette,key)
  const mesh=new T.InstancedMesh(g,mat,maximum)
  mesh.name='Neighborhood '+key
  mesh.count=0
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(maximum*3),3)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  if(box||hedge||twig)mesh.layers.enable(1)
  mesh.frustumCulled=false
  this.group.add(mesh)
  const batch={mesh,cost}
  this.batches.set(key,batch)
  return batch
 }
 private build(site:Site,fine:boolean){
  site.build(fine)
  const parts:Part[]=[]
  let cost=0
  for(const {type,data,colors} of this.kit.pending.values()){
   const batch=this.batch(type)
   cost+=batch.cost*colors.length/3
   parts.push({batch,matrices:new Float32Array(data),colors:new Float32Array(colors)})
  }
  this.kit.pending.clear()
  return {parts,cost}
 }
 update(x:number,z:number,y:number):boolean{
  if((this.eye.x-x)**2+(this.eye.z-z)**2+(this.eye.y-y)**2<16)return false
  this.eye.set(x,y,z)
  const requests:Request[]=[],range=touch?110:148
  for(let i=grid(x-range);i<=grid(x+range);i++)for(let j=grid(z-range);j<=grid(z+range);j++){
   const sites=this.sectors.get(i*4096+j)
   if(!sites)continue
   for(const site of sites){
    const dx=x-site.x,dz=z-site.z,dy=y-site.y,f=site.face
    const along=clamp(dx*f.dx+dz*f.dz,-f.l*.5,f.l*.5)
    const behind=dz*f.dx-dx*f.dz<-.75
    const d=Math.hypot(dx-along*f.dx,dz-along*f.dz,dy)
    const garden=site.garden
    const far=garden?(dy>8?range-9:touch?44:61):(touch?74:104)*(behind?.52:1)
    const near=Math.min(far,garden?(touch?44:65):(touch?31:49))
    if(d<far)requests.push({site,fine:false,priority:d/far})
    if(d<near)requests.push({site,fine:true,priority:d/near+.05})
   }
  }
  requests.sort((a,b)=>a.priority-b.priority)
  const keep=new Map<Site,Packet[]>()
  for(const {mesh} of this.batches.values())mesh.count=0
  this.triangles=0
  for(const {site,fine} of requests){
   if(fine&&!keep.has(site))continue
   const packet=this.cache.get(site)?.[+fine]??this.build(site,fine)
   if(this.triangles+packet.cost>limit)continue
   if(!fine)keep.set(site,[packet])
   else keep.get(site)!.push(packet)
   for(const {batch:{mesh},matrices,colors} of packet.parts){
    mesh.instanceMatrix.array.set(matrices,mesh.count*16)
    mesh.instanceColor!.array.set(colors,mesh.count*3)
    mesh.count+=colors.length/3
   }
   this.triangles+=packet.cost
   if(this.triangles>limit-12)break
  }
  if(keep.size!==this.cache.size)this.dirty=true
  if(!this.dirty)for(const [site,parts] of keep){
   if(this.cache.get(site)?.length!==parts.length){this.dirty=true;break}
  }
  this.cache=keep
  for(const {mesh} of this.batches.values()){
   mesh.visible=mesh.count>0
   if(mesh.visible)for(const buffer of [mesh.instanceMatrix,mesh.instanceColor!]){
    buffer.clearUpdateRanges()
    buffer.addUpdateRange(0,mesh.count*buffer.itemSize)
    buffer.needsUpdate=true
   }
  }
  // Match Architecture’s shadow cadence, retaining pending changes across small moves.
  if(!this.dirty||this.shadow.distanceToSquared(this.eye)<18*18)return false
  this.dirty=false
  this.shadow.copy(this.eye)
  return true
 }
}
