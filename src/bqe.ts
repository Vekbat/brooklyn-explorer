import * as T from 'three'
import type {Block,HeightField} from './data'
import {Kit,type Finishes,type V} from './kit'
import {Skin} from './northWilliamsburg/skin'
import {openings,toWorld} from './bqeLayout'
import {motorway,section} from './bqeTraffic'
import {stations} from '../data/bqeCut.json'

// Each side faces into the cut. At Lee and Division, reuse the surveyed
// safety screens and collision strips in southWilliamsburg/parks.ts.
const walls=openings.flatMap(({ring,i})=>ring.map(([u,v],j)=>{
 const [s,t]=ring[(j+1)%4]
 const across=j%2===0
 const existing=j===0?i<3:j===2&&i<2
 return {a:toWorld(u,v),b:toWorld(s,t),across,existing,i,j}
})).filter(({i,j})=>i||j) // Bedford continues through this mouth.

export function bqeSolids(h:HeightField){
 const result:Block[]=[]
 for(const {a,b,existing} of walls){
  if(existing)continue
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),pieces=Math.ceil(l/10)
  const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
  const at=(s:number,v:number)=>[a[0]+dx*s-dz*v,a[1]+dz*s+dx*v] as const
  for(let i=0;i<pieces;i++){
   const m=l*i/pieces,n=l*(i+1)/pieces,y=h.at(...at(m,0)),z=h.at(...at(n,0))
   const ring=[...at(m,-.31),...at(n,-.31),...at(n,.08),...at(m,.08)]
   result.push([-931000-result.length,14,Math.min(y,z)-.42,Math.max(y,z)+2.09,1,0,0,[ring],'',1])
  }
 }
 return result
}

function structure(k:Kit,skin:Skin){
 for(const {a,b,across,existing} of walls){
  const f=k.face(a,b),n=Math.ceil(f.l/(across?2.15:3.45))
  for(let i=0;i<n;i++){
   const u=f.l*i/n,t=f.l*(i+1)/n,y=f.h(u),z=f.h(t)
   const surface=(low:number,high:number,d:number,e:number,color:number)=>{
    skin.quad(f.at(u,y+low,d),f.at(t,z+low,d),f.at(t,z+high,e),f.at(u,y+high,e),color)
   }
   if(across){
    surface(-.76,.06,-.02,-.02,0x888779)
    surface(-1.04,-.76,-.013,-.013,0x3f5154)
    surface(-1.04,-1.04,-.013,3,0x363935)
   }else{
    surface(-9.5,.04,0,0,i%3===0?0x898579:0x928c7d)
    surface(-9.5,-2.65,-.016,-.016,i%2?0x69695e:0x706e62)
    if(i%2===0)f.box(u,y-3.62,-.048,.19,7.44,.12,0x767264)
   }
   if(existing)continue
   // Coping, masonry upstand and continuous steel posts / tension rails.
   surface(-.24,.68,-.31,-.31,0x999385)
   surface(.68,.68,-.31,.08,0xd7ceba)
   surface(.68,-.34,.08,.08,0xaba393)
   f.box(u,y+1.37,-.127,.083,1.52,.094,0x434f51)
   for(const rise of [.84,1.49,2.08])
    k.beam(f.at(u,y+rise,-.127),f.at(t,z+rise,-.127),.063,0x536263,'matte','box')
   if(across)for(let j=1;j<8;j++){
    const s=u+(t-u)*j/8
    f.box(s,f.h(s)+1.46,-.127,.023,1.29,.023,0x56605d)
   }
  }
 }
}

// Seal the underpasses too. From a low viewpoint on one bridge the
// abutments of the next are visible through its portal, below the DEM.
function underpasses(h:HeightField,skin:Skin){
 for(const {ring,i} of openings){
  const next=openings[i+1]?.ring??[[974,-23],[974,41]]
  const corner=([u,v]:number[],depth:number):V=>{
   const [x,z]=toWorld(u,v)
   return [x,h.at(x,z)-depth,z]
  }
  const [a,b,c,d]=[ring[3],ring[2],next[1],next[0]]
  for(const [p,q] of [[a,d],[b,c]]){
   skin.quad(corner(p,.18),corner(q,.18),corner(q,10),corner(p,10),0x494941)
  }
  skin.quad(corner(a,.88),corner(b,.88),corner(c,.88),corner(d,.88),0x373938)
  if(!openings[i+1])skin.quad(corner(c,.18),corner(d,.18),corner(d,10),corner(c,10),0x242629)
 }
}

function highway(skin:Skin){
 // Continue the three 3.6 m lanes per side, flaring the two shoulders
 // towards S 4 where the carriageways diverge around the bridge approach.
 for(let start=156;start<stations.at(-1)![0];start+=6){
  const row=(u:number)=>{
   const {low,high,center,floor,split}=section(u)
   const at=(d:number,y:number):V=>{
    const [x,z]=toWorld(u,d)
    return [x,floor+y,z]
   }
   return {low,high,center,split,at}
  }
  const a=row(start),b=row(start+6)
  const lit=openings.some(({lo,hi})=>start+3>lo&&start+3<hi)
  skin.quad(a.at(a.low-1,0),b.at(b.low-1,0),b.at(b.high+1,0),a.at(a.high+1,0),lit?0x535351:0x343637)
  for(const sign of [-1,1]){
   const edge=(r:typeof a,v:number,y:number)=>r.at(r.center+sign*(r.split+v),y)
   const strip=(v:number,w:number,y:number,z:number,color:number)=>{
    skin.quad(edge(a,v,y),edge(a,w,z),edge(b,w,z),edge(b,v,y),color)
   }
   strip(.41,.18,0,.91,0xaaa491)
   strip(.18,0,.91,.91,0xd7cdb6)
   strip(.94,1.08,.025,.025,0xecaf34)
   strip(11.78,11.94,.025,.025,0xe7e0ce)
   if(start%12===0)for(const v of [4.6,8.2]){
    const m=row(start+3.46)
    skin.quad(edge(a,v,.025),edge(a,v+.14,.025),edge(m,v+.14,.025),edge(m,v,.025),0xe7e0ce)
   }
   if(a.split||b.split){
    const median=(r:typeof a)=>r.at(r.center,.65)
    skin.quad(edge(a,0,.91),median(a),median(b),edge(b,0,.91),0x606057)
   }
  }
 }
}

export function bqe(materials:Finishes,h:HeightField){
 const kit=new Kit(materials,h),skin=new Skin()
 structure(kit,skin)
 underpasses(h,skin)
 highway(skin)
 skin.finish(kit,'South Williamsburg · BQE retaining walls and lanes')
 const group=kit.flush('Brooklyn–Queens Expressway · Bedford to Borinquen')
 return {group,update:motorway(group)}
}
