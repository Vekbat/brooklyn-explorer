import * as T from 'three'
import {Atlas,Block,contains,extents,Streets,winding} from './data'
import {Front,random} from './kit'

export type Lot={block:Block,face:Front,house:number,x:number,z:number,setback:number}
const along=(f:Front,x:number,z:number)=>(x-f.a[0])*f.dx+(z-f.a[1])*f.dz
const depth=(f:Front,x:number,z:number)=>(z-f.a[1])*f.dx-(x-f.a[0])*f.dz

// Only a full-width, outermost wall opposing the recorded public face can
// anchor a garden. Do not extrapolate through a mapped wing or light court.
export function lotBehind(front:Front,block:Block,setback:number):Lot|undefined{
 if(block[7].length!==1)return
 const p=block[7][0]
 let back=0
 for(let i=0;i<p.length;i+=2)back=Math.max(back,-depth(front,p[i],p[i+1]))
 if(back<9.5||back>23.8)return
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
  const x=p[i],z=p[i+1],u=p[j],v=p[j+1]
  if(Math.min(-depth(front,x,z),-depth(front,u,v))<back-.33)continue
  const a=along(front,x,z),b=along(front,u,v)
  if(a-b<Math.max(4.08,front.l*.74)||b<-.5||a>front.l+.5)continue
  const wall=front.kit.face([x,z],[u,v])
  const face=front.kit.face(wall.xz(.21),wall.xz(wall.l-.21))
  return {face,block,house:back,x:(x+u)*.5,z:(z+v)*.5,setback}
 }
}

// Clip a line segment against the proposed garden in the rear wall's frame.
// Also catches thin projections or road crossings between the sample points.
function crosses(f:Front,d:number,ax:number,az:number,bx:number,bz:number,margin=0){
 const x=along(f,ax,az),z=depth(f,ax,az),dx=along(f,bx,bz)-x,dz=depth(f,bx,bz)-z
 const lo=-margin,hi=f.l+margin,far=d+margin
 if(!dx&&(x<lo||x>hi)||!dz&&(z<lo||z>far))return false
 const a=dx?(lo-x)/dx:-Infinity,b=dx?(hi-x)/dx:Infinity
 const c=dz?(lo-z)/dz:-Infinity,e=dz?(far-z)/dz:Infinity
 return Math.max(0,Math.min(a,b),Math.min(c,e))<=Math.min(1,Math.max(a,b),Math.max(c,e))
}
function overlaps(f:Front,d:number,p:number[],clearance:number){
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
  if(crosses(f,d,p[j],p[j+1],p[i],p[i+1],clearance))return true
 }
 return false
}
const cell=(x:number)=>Math.floor(x/32)
function nearby<A>(items:Map<number,A[]>,x:number,z:number,range:number){
 const result:A[]=[]
 for(let i=cell(x-range);i<=cell(x+range);i++)for(let j=cell(z-range);j<=cell(z+range);j++){
  const part=items.get(i*4096+j)
  if(part)result.push(...part)
 }
 return result
}
function add<A>(items:Map<number,A[]>,x:number,z:number,item:A){
 const key=cell(x)*4096+cell(z)
 if(!items.has(key))items.set(key,[])
 items.get(key)!.push(item)
}

export function backyard(lots:Lot[],streets:Streets,atlas:Atlas){
 const ends=new Map<number,Lot[]>(),claimed=new Map<number,number[][]>()
 const roads=new Map<number,number[][]>()
 const parks=atlas.parks.map(p=>({p,...extents(p[0])}))
 for(const lot of lots)add(ends,lot.x,lot.z,lot)
 // Include lanes and paths omitted from rendered traffic, with a buffer for
 // sidewalks on both sides. Atlas street widths are in feet.
 for(const [,points,,width] of atlas.roads)for(let i=2;i<points.length;i+=2){
  const x=points[i-2],z=points[i-1],u=points[i],v=points[i+1]
  const margin=Math.max(3.8,width*.1524+3.2)
  const n=Math.ceil(Math.hypot(u-x,v-z)/18)
  for(let j=0;j<n;j++)add(roads,x+(u-x)*(j+.5)/n,z+(v-z)*(j+.5)/n,[x,z,u,v,margin])
 }
 const sites=[]
 for(const {face:f,block,house,x,z,setback} of lots){
  // Back-to-back rows share the space between the two street elevations.
  // Estimate a lot line halfway between fronts, bounded by a 100 ft parcel.
  let best=Infinity,d=0
  for(const opposite of nearby(ends,x,z,39)){
   if(f.dx*opposite.face.dx+f.dz*opposite.face.dz>-.975)continue
   const u=along(f,opposite.x,opposite.z)-f.l*.5,v=depth(f,opposite.x,opposite.z)
   if(Math.abs(u)>6||v<7||v>38||v+house+opposite.house<39||u*u+v>=best)continue
   best=u*u+v
   d=Math.min(16,30.48-house-setback*.72,(v+opposite.house-house)*.5-.34,v-.53)
  }
  if(d<4.6)continue
  const [cx,cz]=f.xz(f.l*.5,d*.5)
  const corners=[f.a,f.b,f.xz(f.l,d),f.xz(0,d)]
  if(!corners.every(([a,b])=>atlas.core.some(p=>contains(p,a,b))))continue
  if(nearby(roads,cx,cz,38).some(([a,b,c,e,m])=>crosses(f,d,a,b,c,e,m)))continue
  if(parks.some(({p,l,t,a,b})=>cx>l-10&&cx<a+10&&cz>t-10&&cz<b+10&&
    (contains(p,cx,cz)||overlaps(f,d,p[0],.24))))continue
  const outline=corners.flat()
  const bounds=extents(outline)
  const candidates=new Set<Block>()
  for(const a of [bounds.l,bounds.a])for(const b of [bounds.t,bounds.b]){
   for(const other of streets.candidates(a,b))candidates.add(other)
  }
  let clear=true
  for(const other of candidates){
   if(other===block||!other[9])continue
   if(contains(other[7],cx,cz)||overlaps(f,d,other[7][0],.11)){clear=false;break}
  }
  if(!clear||nearby(claimed,cx,cz,21).some(p=>overlaps(f,d,p,.09)||winding(p,cx,cz)))continue
  const heights=corners.map(([a,b])=>streets.heights.at(a,b))
  if(Math.max(...heights)-Math.min(...heights)>.96||Math.min(...heights)<.35)continue
  add(claimed,cx,cz,outline)
  const seed=(Math.imul(block[0],2654435761)^block[5])>>>0
  sites.push({x:cx,z:cz,y:f.h(0),garden:true,face:f,build:(fine:boolean)=>garden(f,d,seed,fine)})
 }
 return sites
}

function garden(f:Front,d:number,seed:number,fine:boolean){
 const k=f.kit,r=random(seed),w=f.l
 const wood=[0x83563b,0x735645,0x665a50,0x5c4937,0x73523d,0x837460][seed%6]
 const trim=seed%3?0x453b33:0x393f3a
 const left=r()<.5
 const pos=(u:number)=>left?u:w-u
 const h=1.22+r()*.46
 const fence=(a:number,b:number,x:number,z:number)=>{
  const edge=k.face(f.xz(a,b),f.xz(x,z))
  const n=Math.ceil(edge.l/3.9),pitch=edge.l/n
  for(let i=0;i<n;i++){
   const u=(i+.5)*pitch,y=edge.h(u)
   if(!fine)edge.box(u,y+h*.5-.19,0,pitch+.012,h+.38,.093,wood)
   else{
    edge.box(u,y+h,0,pitch,.065,.132,trim)
    edge.box(i*pitch,y+h*.5-.15,0,.148,h+.43,.148,trim)
   }
  }
 }
 fence(0,.038,0,d);fence(w,.038,w,d);fence(.047,d,w-.047,d)
 // A one-storey kitchen wing or a freestanding shed, never both on short lots.
 const wing=d>8&&w>4.89&&r()<.45,shed=!wing&&d>6&&r()<.54
 const width=Math.min(w*.51,2.76),len=Math.min(d*.36,3.39)
 if(wing||shed){
  const span=wing?width:1.89,deep=wing?len:1.76
  const u=pos(.29+span*.5),z=wing?deep*.5:d-.29-deep*.5
  const base=f.h(u,z),high=base+(wing?3.18:2.21)
  const face=wing?z+deep*.5:z-deep*.5
  if(!fine){
   f.box(u,(base+high)*.5-.29,z,span,high-base+.58,deep,wing?0x96654e:wood)
   f.box(u,high,z+(wing?.055:0),span+.21,.145,deep+(wing?.11:.2),trim)
   f.box(u,base+1.04,face,span*.51,2.14,.088,0x34403c)
  }else{
   for(const a of [-1,1])f.box(u+a*span*.234,base+1.065,face,.066,2.19,.154,0xc4af91)
   f.box(u,base+2.16,face,span*.54,.096,.168,0xc4af91)
   if(wing){
    f.box(u,base+1.51,face+.054,span*.36,.88,.048,0x3d575d)
    f.box(u,high+.118,z,span*.59,.135,deep*.45,0x687675)
   }else for(let j=0;j<4;j++)f.box(u+(j-1.5)*.44,high+.079,z,.039,.026,deep+.16,0x867d71)
  }
 }
 const tree=r()<.79&&d>6&&(!shed||w>4.82)
 const x=pos(w-1.59),z=d-1.72-r()*.72
 if(tree){
  const y=f.h(x,z),size=2.85+r()*2.42
  if(!fine){
   k.put('twig',...f.at(x,y+size*.37-.11,z),.211,size*.74+.22,.211,0x534234,'bark',f.yaw)
   for(let i=0;i<4;i++){
    const a=i*2.4+r()*.3,dx=Math.cos(a),dz=Math.sin(a)
    const start=f.at(x,y+size*(.36+i*.086),z)
    const tip=f.at(x+dx*.79,y+size*(.67+r()*.32),z+dz*.79)
    k.beam(start,tip,.096,0x5d4737,'bark','twig')
    if(seed%3!==1)k.put('hedge',...tip,1.29,1.54,1.24,[0x465438,0x354434,0x58603c,0x374b3b][i],'foliage',a)
    else for(const sign of [-1,1])k.beam(tip,[tip[0]+sign*.39,tip[1]+.47,tip[2]+dx*.41],.048,0x524438,'bark','twig')
   }
  }
 }
 // A small raised plot follows the local grade, leaving the path and
 // a paved apron by the kitchen. The terrain and collision grid stay intact.
 if(!fine&&d>6.5&&seed%6!==0){
  const span=w-.54-(shed?2.01:0),start=Math.min(d*.56,4.38)
  const len=d-start-.29,mid=start+len*.5,a=pos(w-.27-span*.5)
  const slopeX=(f.h(a+span*.5,mid)-f.h(a-span*.5,mid))/span
  const slopeZ=(f.h(a,mid+len*.5)-f.h(a,mid-len*.5))/len
  const grade=new T.Quaternion().setFromEuler(new T.Euler(-Math.atan(slopeZ),f.yaw,Math.atan(slopeX),'YXZ'))
  const tint=[0x646138,0x786849,0x565634,0x6b6547,0x71603f][seed%5]
  k.put('box',...f.at(a,f.h(a,mid)-.117,mid),span,.45,len,tint,'matte',grade)
  if(!shed&&w>4.3&&seed%3)for(let i=0;i<3;i++){
   const u=pos(.72),b=d-.75-i*.83
   k.put('hedge',...f.at(u,f.h(u,b)+.39,b),.89,.92+i*.13,.97,0x485035,'foliage',f.yaw)
  }
 }
 const length=Math.min(4.6,d*.43),bed=pos(w-.61)
 const middle=.46+length*.5,y=f.h(bed,middle)
 if(!fine){
  f.box(bed,y-.04,middle,.91,.56,length,wood)
  f.box(bed,y+.257,middle,.81,.043,length-.1,0x41372d)
  for(let i=0;i<3;i++){
   const span=length/3
   k.put('hedge',...f.at(bed,y+.36,.46+span*(.5+i)),.74,.45+r()*.64,span*.95,
    [0x4d582e,0x555932,0x354431,0x58653b][(seed+i)%4],'foliage',f.yaw)
  }
 }else{
  const x=pos(w-1.63)
  for(let j=0;j<4;j++){
   const z=.57+j*.879
   f.box(x,f.h(x,z)-.096,z,.91,.277,.792,0x998d79)
  }
 }
}
