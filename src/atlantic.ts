/** 275 Atlantic Avenue, construction massing as of Dec 2026. Exterior only.
 * Four DOF tax lot corners, local metres, clockwise, starting at State / Boerum.
 * Dated visual evidence and deliberate approximations in docs/ATLANTIC.md.
 */
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Finishes,Kit,type Front,type XZ,type V,random} from './kit'
const id=3000605
export const atlanticBins=new Set<number>([id])
export function validAtlanticTree([x,z]:readonly number[]){
 return Math.abs(x+504)>6||Math.abs(z-194)>2||
  (Math.hypot(x+507.64,z-193.21)>.35&&Math.hypot(x+499.8,z-194.83)>.35)
}
const parcel:XZ[]=[[-592.2908,155.8328],[-497.2699,197.234],[-522.9939,247.3181],[-617.7076,205.838]]
const breadth=103.52,depth=56.15,datum=11.51
// Interpolate in both directions to retain the 3.5-degree skew in the block.
function at(x:number,z:number):XZ{
 const u=x/breadth,v=z/depth
 const [a,b,c,d]=parcel
 return [0,1].map(i=>((1-u)*a[i]+u*b[i])*(1-v)+((1-u)*d[i]+u*c[i])*v) as XZ
}
type Skin='veil'|'panel'|'dark'|'return'|'steel'|'net'
type Point=[x:number,z:number,finish:Skin]
type Tier={lo:number,hi:number,points:Point[]}
const y=[0,16.2,36.7,47.9,67.4,86.8,97.1,103.33]
/** Multi-storey bays shift laterally around large dark reveals. The last
 * coordinate of each vertex describes the face to the next vertex. */
function profile(section:number):Tier{
 const low=section===0,mid=section===2||section===3,upper=section>=4
 const capped=section===6
 const west=section===1?1.96:2.64,east=section===1?101.36:100.44
 const n=section===1?1.74:2.42,s=section===1?54.44:53.65
 const nat:Skin=low?'steel':capped?'net':'veil'
 const end:Skin=low?'steel':section>=6?'net':'veil'
 const left=upper?32.4:mid?46.4:58.4,right=upper?58.21:mid?72.83:80.06
 const row:Point[]=[
  [west,n,low?'steel':end],[upper?32:43,n,'return'],[upper?32:43,n+3.4,'panel'],
  [upper?53:67,n+3.4,'return'],[upper?53:67,n,nat],
  [79.12,n,'return'],[79.12,n+3.71,'steel'],[84.36,n+3.71,'return'],[84.36,n,nat],[east,n,end],
  [east,17.23,'return'],[east-.89,17.23,'dark'],[east-.89,20.71,'return'],[east,20.71,section>=6?'net':'veil'],
  [east,s,'veil'],
  [right,s,'return'],[right,s-(low?1.5:8.79),'dark'],[right-5.64,s-(low?1.5:8.79),'panel'],
  [left+5.22,s-(low?1.5:8.79),'dark'],[left,s-(low?1.5:8.79),'return'],[left,s,low?'steel':capped?'net':'veil'],
  [west,s,low?'steel':end],[west,28.38,'return'],[west+2.76,28.38,'dark'],
  [west+2.76,22.47,'return'],[west,22.47,section===0?'veil':end]
 ]
 return {lo:datum+y[section],hi:datum+y[section+1],points:row}
}
const tiers=Array.from({length:7},(_,j)=>profile(j))
const outline=(tier:Tier)=>tier.points.map(([x,z])=>at(x,z))
const seed=275096
const fence=[at(1.63,1.51),at(101.88,1.51),at(101.88,54.54),at(1.63,54.54)]
// Never overwrite or renumber the source rows. A later OTI footprint should
// take precedence and be inspected before these supplementary tiers are reused.
export function adjustAtlantic(rows:Block[]){
 if(rows.some(b=>b[0]===id))return
 rows.push([id,13,datum,17.28,1,seed,0,[fence.flat()],'275 ATLANTIC AVENUE',1])
 for(const [i,t] of tiers.entries()){
  const ring=outline(t).flat(),lo=i?t.lo:17.28
  rows.push([id,13,lo,t.hi,Math.max(1,Math.round((t.hi-lo)/4.85)),seed+i+1,0,[ring],'',0])
 }
}
const cream=0xe1ded1,silver=0xb3acad,bronze=0x634e3e,stone=0x999694,graphite=0x2a2929
const screen=0x554434,steel=0x654835,orange=0xb95531
const pale=0xd9dad5
const pitch=2.405

/** A folded terracotta fin. The ridge travels from left to right and the
 * front normals change with height. A single instanced mesh serves all bays. */
class Ribs{
 matrices:number[]=[];colors:number[]=[]
 add(f:Front,x:number,lo:number,hi:number,w:number,tone:number){
  const p=new T.Vector3(...f.at(x,(lo+hi)*.5,.126))
  const mat=new T.Matrix4().makeRotationY(f.yaw)
  mat.scale(new T.Vector3(w,hi-lo,1.)).setPosition(p)
  this.matrices.push(...mat.elements)
  const c=new T.Color().setHex(tone,T.NoColorSpace)
  this.colors.push(c.r,c.g,c.b)
 }
 finish(k:Kit){
  const g=new T.BufferGeometry(),pos:number[]=[],ix:number[]=[]
  const quad=(a:V,b:V,c:V,d:V)=>{
   const i=pos.length/3;pos.push(...a,...b,...c,...d)
   ix.push(i,i+1,i+2,i+2,i+3,i)
  }
  const tri=(a:V,b:V,c:V)=>{
   const i=pos.length/3;pos.push(...a,...b,...c);ix.push(i,i+1,i+2)
  }
  const slice=(v:number)=>[[-.5,v,0],[-.5,v,.17],[v*.55,v,.34],[.5,v,.17],[.5,v,0]] as V[]
  const divisions=touch?1:2
  for(let i=0;i<divisions;i++){
   const a=slice(i/divisions-.5),b=slice((i+1)/divisions-.5)
   for(let j=0;j<4;j++)quad(a[j],a[j+1],b[j+1],b[j])
  }
  const lo=slice(-.5),hi=slice(.5)
  quad(lo[0],lo[4],lo[3],lo[1]);quad(hi[0],hi[1],hi[3],hi[4])
  tri(lo[1],lo[3],lo[2]);tri(hi[1],hi[2],hi[3])
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(ix);g.computeVertexNormals()
  const m=new T.InstancedMesh(g,k.palette.get('matte'),this.colors.length/3)
  m.instanceMatrix.array.set(this.matrices)
  m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(this.colors),3)
  m.layers.enable(1);m.computeBoundingSphere();m.name='Twisted pale fins'
  k.group.add(m)
 }
}

// Flush, nearly planar panel joints do not need six-sided boxes. Keep one
// instanced plane per joint for close views, omit them at skyline distance.
class Seams{
 matrices:number[]=[];colors:number[]=[]
 add(f:Front,x:number,y:number,d:number,w:number,h:number,tone:number){
  const p=new T.Vector3(...f.at(x,y,d))
  const mat=new T.Matrix4().makeRotationY(f.yaw)
  mat.scale(new T.Vector3(w,h,1)).setPosition(p)
  this.matrices.push(...mat.elements)
  const c=new T.Color().setHex(tone,T.NoColorSpace);this.colors.push(c.r,c.g,c.b)
 }
 finish(k:Kit){
  const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),k.palette.get('metal'),this.colors.length/3)
  m.instanceMatrix.array.set(this.matrices);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(this.colors),3)
  m.name='Curtain wall joints';m.computeBoundingSphere();k.group.add(m)
 }
}
function clad(k:Kit,close:Kit,fin:Ribs,joints:Seams,t:Tier,i:number){
 const points=outline(t),h=t.hi-t.lo,center=(t.hi+t.lo)*.5
 const r=random(275112+i)
 for(const [j,a] of points.entries()){
  const b=points[(j+1)%points.length],f=k.face(b,a),detail=close.face(b,a)
  const skin=t.points[j][2],l=f.l
  if(skin==='veil'){
   const n=Math.max(1,Math.round(l/pitch)),w=l/n
   f.trim(center,.071,h-.05,.124,0x0e2439,'glass')
   for(let q=0;q<=n;q++){
    const edge=q===0||q===n
    fin.add(f,w*q+(edge?(q===0?.185:-.185):0),t.lo,t.hi,edge?.44:w*.406,[cream,0xdcdacc,0xe4dfd3,0xe5e2d6][Math.floor(r()*4)])
   }
   const cuts=Math.max(1,Math.round(h/3.6))
   for(let j=1;j<cuts;j++){
    const u=t.lo+h*j/cuts
    joints.add(f,l*.5,u,.155,l,.034,bronze)
   }
   f.trim(t.lo+.218,.231,.393,.49,cream)
   detail.trim(t.lo+.033,.477,.091,.135,bronze,'metal')
   if(i===6)f.trim(t.hi-.126,.166,.283,.42,cream)
   continue
  }
  if(skin==='steel'){structure(f,detail,t.lo,t.hi,r);continue}
  if(skin==='net'){wrap(f,detail,t.lo,t.hi,r);continue}
  if(skin==='panel'){
   f.trim(center,.129,h,.22,0x123045,'glass')
   const bays=Math.round(l/1.66)
   for(let j=0;j<bays;j++)joints.add(f,(j+.5)*l/bays,center,.276,.057,h,graphite)
   for(let u=t.lo+2.64;u<t.hi;u+=2.64)joints.add(f,l*.5,u,.262,l,.057,graphite)
  }else{
   f.trim(center,.084,h-.056,.124,skin==='return'?0x443628:0x302929,'metal')
   const n=Math.max(1,Math.round(l/1.34))
   for(let j=0;j<n;j++)joints.add(f,(j+.5)*l/n,center,.179,.051,h,0xa69c83)
   for(let u=t.lo+.62;u<t.hi;u+=1.65)joints.add(f,l*.5,u,.163,l,.031,screen)
  }
 }
}
function structure(f:Front,close:Front,lo:number,hi:number,r:()=>number){
 const h=hi-lo,n=Math.max(1,Math.round(f.l/6.37)),levels=Math.max(1,Math.round(h/5.76))
 f.trim((lo+hi)*.5,.056,h,.078,0x2e2a28)
 for(let j=0;j<=n;j++){
  const x=j*f.l/n
  f.box(x,(lo+hi)*.5,.634,.48,h,.567,0xb0aaa1,'metal')
  close.box(x-.08,(lo+hi)*.5,.937,.235,h,.044,0x908984,'metal')
 }
 for(let j=0;j<levels;j++){
  const base=lo+j*h/levels
  f.trim(base+.052,.517,.47,.746,stone,'metal')
  if(j||lo>datum+3){
   close.trim(base-.29,.27,.398,.384,steel,'metal')
   close.trim(base+1.324,.774,.072,.071,silver,'metal')
   for(let u=0;u<n;u++){
    const w=f.l/n
    if(r()>.18)close.box((u+.5)*w,base+.767,.676,w-.18,.945,.027,r()<.2?0x91432b:0x733b2b)
    close.box((u+.5)*w,base+.69,.774,.049,1.31,.049,stone,'metal')
   }
  }
 }
 f.trim(hi-.294,.536,.579,1.076,0x67584a,'metal')
 close.trim(hi-.524,1.041,.087,.097,0x92715c,'metal')
}
function wrap(f:Front,close:Front,lo:number,hi:number,r:()=>number){
 const n=Math.max(1,Math.round(f.l/5.31))
 f.trim((lo+hi)*.5,.148,hi-lo,.232,0x7f3323)
 const bands=Math.max(1,Math.round((hi-lo)/4.99))
 for(let j=0;j<bands;j++){
  const bottom=lo+(hi-lo)*j/bands,h=(hi-lo)/bands
  f.trim(bottom+.23,.313,.431,.454,0x9f8876)
  for(let u=0;u<n;u++){
   const x=(u+.5)*f.l/n
   close.box(x,bottom+.5*h,.312,f.l/n-.093,h*(.813+r()*.108),.046,[orange,0x9e4328,0x993b28][Math.floor(r()*3)])
   close.box(x-f.l/n*.5,bottom+.5*h,.395,.094,h,.11,0xa78b75,'metal')
  }
 }
 close.trim(hi+.391,.307,.071,.081,orange,'metal')
 for(let q=0;q<=n;q++)close.box(q*f.l/n,hi+.25,.305,.058,.61,.059,graphite,'metal')
}
function decks(k:Kit,top:boolean){
 // Combine the obsolete-photo covers into two draw calls. Inset changes
 // require a dark soffit as well as an upward-facing slab.
 const pos:number[]=[],indices:number[]=[]
 for(const tier of tiers){
  // Remove coplanar segmentation vertices before converting to Float32.
  // Otherwise a sub-millimetre sliver can wind backwards at island scale.
  const points=outline(tier).filter(([x,z],i,ring)=>{
   const [a,b]=ring[(i+ring.length-1)%ring.length],[u,v]=ring[(i+1)%ring.length]
   return Math.abs((x-a)*(v-z)-(z-b)*(u-x))>.0001
  }),start=pos.length/3
  const p=points.map(([x,z])=>new T.Vector2(x,z))
  for(const [x,z] of points)pos.push(x,top?tier.hi+.068:tier.lo-.032,z)
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(p,[])){
   if(top)indices.push(start+a,start+c,start+b)
   else indices.push(start+a,start+b,start+c)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex(indices);g.computeVertexNormals()
 const m=new T.InstancedMesh(g,k.palette.get('matte'),1)
 m.setMatrixAt(0,new T.Matrix4());m.setColorAt(0,new T.Color().setHex(top?0xa59e94:0x594b40,T.NoColorSpace))
 m.name=top?'Decks':'Soffits';k.group.add(m)
}
function site(k:Kit){
 const corners=fence
 const r=random(275)
 const frontage=corners.map((a,i)=>k.face(corners[(i+1)%4],a))
 const depths=[3.36,3.65,4.2,2.96]
 for(const [i,f] of frontage.entries()){
  const d=depths[i]
  // Mitre the projected fascia at all four corners of the skew site.
  function extension(j:number){
   const prev=frontage[j]
   const dot=f.dx*prev.dx+f.dz*prev.dz
   return (depths[j]-d*dot)/(-f.dx*prev.dz+f.dz*prev.dx)
  }
  const first=extension((i+1)%4),last=f.l+extension((i+3)%4)
  const center=(first+last)*.5,len=last-first
  const bays=Math.round(f.l/4.77),w=f.l/bays
  const h=17.44+(i%2)*.026
  f.box(center,h-.126,d*.46,len+.075,.31,d+.54,0x685946,'metal')
  f.box(center,h+.474,d,len+.095,.94,.193,0xd1d2ce,'metal')
  f.box(center,h+.965,d,len+.14,.065,.242,0x959d9d,'metal')
  f.box(center,h-.33,d-.31,len-.36,.27,.207,0x7c7b78,'metal')
  const start=first+.45,alt=f.h(start,d-.31)-.083
  f.box(start,(h+alt)*.5,d-.31,.158,h-alt,.149,0x858c8c,'metal')
  f.box(start,alt+.74,d-.31,.18,1.54,.175,0xb9a070,'metal')
  k.beam(f.at(start,h-1.65,d-.31),f.at(start+1.46,h-.28,d-.31),.103,0x999d9d,'metal','box')
  f.trim(h-.321,.241,.31,.241,0x544b44,'metal')
  for(let j=0;j<bays;j++){
   const x=(j+.5)*w,z=f.h(x,0)-.266,top=h-.09
   f.box(x,(top+z)*.5,0,w+.032,top-z,.173,r()>.15?0x1e584a:0x254e46)
   f.box(x,z+.51,.116,w+.044,.56,.263,0x979286)
   f.box(x,top-.39,.121,w,.11,.094,0x385045,'metal')
   f.box(x,h-.33,d*.456,.076,.213,d+.53,0x5a5049,'metal')
   const u=x-w*.5+.144
   f.box(u,(top+z)*.5,.131,.101,top-z,.124,0x2d403a,'metal')
   f.box(u,h+.481,d+.091,.033,.912,.091,0xb0b3b2,'metal')
   const z0=f.h(x,d-.31)-.124
   f.box(x,(top+z0)*.5,d-.31,.124,top-z0,.133,0x979994,'metal')
   f.box(x,z0+.204,d-.31,.327,.209,.31,0x6c6761,'metal')
   f.box(x,z0+.73,d-.31,.166,.765,.18,0xb99c4b,'metal')
   for(const sign of [-1,1]){
    k.beam(f.at(x,top-1.61,d-.31),f.at(x+sign*1.52,top-.229,d-.31),.086,0x8c908e,'metal','box')
   }
   if(j%2===1)f.box(x,top-.37,1.16,1.23,.062,.145,0xbbae85,'lit')
  }
 }
}
function crane(k:Kit,near:Kit,u:number,v:number,az:number,lift:number,rise:number){
 const [x,z]=at(u,v)
 const cos=Math.cos(az),sin=Math.sin(az),ground=k.terrain.at(x,z)-.13
 const y=datum+lift
 const point=(s:number,t:number,h:number):V=>[x+s*cos-t*sin,y+h,z+s*sin+t*cos]
 const beam=(a:V,b:V,w:number,color=pale,kit=k)=>kit.beam(a,b,w,color,'metal','box')
 const box=(s:number,t:number,a:number,w:number,h:number,d:number,c:number)=>k.box(...point(s,t,a),w,h,d,c,-az,'metal')
 const c=0xb39038,deep=0x2f3235,brass=0xad8a39
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
 const rep=Math.round((y-ground)/3.42)
 const seg=(y-ground)/rep
 for(const [j,[a,b]] of corners.entries()){
  const [q,t]=corners[(j+1)%4]
  beam(point(a,b,ground-y),point(a,b,0),.205)
  for(let i=0;i<rep;i++){
   const z0=-i*seg
   beam(point(a,b,z0),point(q,t,z0),.099)
   if(i%2)beam(point(q,t,z0),point(a,b,z0-seg),.119)
   else beam(point(a,b,z0),point(q,t,z0-seg),.119)
   if(!touch&&i%2===0)beam(point(a,b,z0-seg*.5),point(q,t,z0-seg*.5),.066,0xc1c1bb,near)
  }
 }
 box(0,0,-.23,4.38,.38,3.8,deep)
 box(-1.9,0,.662,10.97,1.18,3.15,0x34383c)
 box(-5.75,0,1.96,3.37,2.33,3.25,0x464447)
 for(let i=0;i<3;i++)box(-6.8+i*.62,-.12,2.02,.57,2.62,3.52,0x514f4d)
 box(-.78,.35,1.89,3.34,1.345,2.424,deep)
 box(1.7,1.69,1.96,1.68,1.53,1.23,c)
 box(1.81,1.71,2.23,1.53,1.09,1.3,0x293941)
 for(const s of [-1,1]){
  box(-1.8,s*1.684,1.693,10.73,.068,.077,c)
  box(-1.8,s*1.684,1.356,10.73,.068,.077,c)
  for(let i=0;i<10;i++)box(-6.56+i*1.08,s*1.684,1.307,.071,.986,.071,brass)
  beam(point(-6.47,s,2.6),point(-3.76,s,10.81),.146,c)
  beam(point(.163,s,1.255),point(-3.76,s,10.81),.269,c)
 }
 beam(point(-3.76,-1,10.81),point(-3.76,1,10.81),.38,c)
 const d=rise*.436,parts=Math.round(rise/3.32)
 const boom=(t:number,side:number,back:number)=>point(2.28+d*t-back*.925,side,1.22+rise*t+back*.403)
 const ch=[[0,0],[1.012,1.62],[-1.012,1.62]]
 for(const [i,[s,h]] of ch.entries()){
  const [p,q]=ch[(i+1)%3]
  beam(boom(0,s,h),boom(1,s,h),.176)
  for(let j=0;j<parts;j++){
   const a=j/parts,b=(j+1)/parts,metal=j>parts-3?c:pale
   beam(boom(a,s,h),boom(a,p,q),.091,metal)
   if(j%2)beam(boom(a,s,h),boom(b,p,q),.113,metal)
   else beam(boom(a,p,q),boom(b,s,h),.113,metal)
  }
 }
 for(const i of [-1,1]){
  beam(point(-3.76,i*.95,10.81),boom(1,i*.99,1.62),.045,deep)
 }
 box(2.28+d,0,1.44+rise,2.08,1.39,2.11,c)
 const line=14
 beam(boom(1,0,0),point(2.28+d,0,rise-line),.04,deep)
 box(2.28+d,0,rise-line-.27,.446,.82,.428,brass)
}
function roof(k:Kit){
 // Exposed slab, section joints, pallets, short temporary edge rails.
 const h=datum+y.at(-1)!+.072,r=random(275334)
 const direction=-Math.atan2(parcel[1][1]-parcel[0][1],parcel[1][0]-parcel[0][0])
 function box(u:number,v:number,z:number,w:number,t:number,d:number,c:number){
  const [x,y]=at(u,v)
  k.box(x,h+z,y,w,t,d,c,direction)
 }
 for(let j=0;j<8;j++)box(51.67,8+j*5,.004,96,.013,.042,0x7a756e)
 for(let j=0;j<20;j++){
  const x=8+r()*86,z=10+r()*29,d=1.83+r()*2.38
  const count=1+Math.floor(r()*3)
  for(let i=0;i<count;i++)box(x,z,.158+i*.298,d,.278,1.35,r()>.22?0xb8b1a4:0x7c8283)
 }
 for(const [x,z,w,d,h] of [[18,18,13,8,2.53],[33,24,5,7,1.76],[71,19,7,6,2.45],[85,29,9,5,1.46]]){
  box(x,z,h*.5,w,h,d,0x848785);box(x,z,h+.079,w+.126,.15,d+.14,0xb0ada6)
 }
}
function localLOD(g:T.Group,range:number){
 const lod=new T.LOD(),center=new T.Box3().setFromObject(g).getCenter(new T.Vector3())
 lod.position.copy(center);g.position.copy(center).negate()
 lod.name=g.name+' detail';lod.addLevel(g,0);lod.addLevel(new T.Group(),range,.078)
 return lod
}
export function atlantic(materials:Finishes,height:HeightField,rows:Block[]){
 const group=new T.Group()
 group.name='Atlantic construction'
 if(!rows.some(b=>b[0]===id&&b[5]===seed))return group
 const main=new Kit(materials,height),detail=new Kit(materials,height),ribs=new Ribs(),joints=new Seams()
 for(const [i,t] of tiers.entries())clad(main,detail,ribs,joints,t,i)
 ribs.finish(main);joints.finish(detail);decks(main,true);decks(main,false)
 site(detail)
 roof(detail)
 crane(main,detail,2.994,25.4,.366,108.6,59)
 crane(main,detail,81.75,2.967,2.902,111.85,61)
 group.add(localLOD(main.flush('Atlantic silhouette'),touch?1270:2300))
 group.add(localLOD(detail.flush('Atlantic foreground'),touch?375:727))
 return group
}
