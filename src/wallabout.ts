/** Public street side of the Brooklyn Navy Yard. Survey and limits in docs/WALLABOUT.md. */
import * as T from 'three'
import lotLine from '../data/kentLot.json'
import line from '../data/yardFence.json'
import access from '../data/yardAccess.json'
import {type Block,type HeightField,touch} from './data'
import {type Finishes,Kit,type Front,type XZ} from './kit'
import {common} from './light'
import {bqe,bqeSolids} from './wallaboutBqe'
import {front77,industry,kentTrailers,freightLot} from './wallaboutFront'
import {path} from './wallaboutGreenway'

const fence:XZ[]=[]
for(let i=0;i<line.length;i+=2)fence.push([line[i],line[i+1]])
// The first six edges face Kent and the two ends of the lot. The
// remaining edges follow the water and close the landing exclusion.
const kentFence:XZ[]=lotLine.slice(0,7).map(([x,z])=>[x,z])
// The visitor circuit only opens these two portals on the original fence.
const visitorGates=new Set([5,28])
const west=access.west as XZ[]
const westGates=new Map([[8,'SANDS GATE'],[12,'CUMBERLAND GATE']])
const gates=new Map([
 [5,'CLINTON GATE'],[7,'STEINER STUDIOS'],[13,'NAVAL CEMETERY LANDSCAPE'],
 [21,'STEINER STUDIOS'],[28,'KENT GATE']
])
const iron=0x323838,stone=0xb3a797,chrome=0x939b99,navy=0x243746
const length=(a:XZ,b:XZ)=>Math.hypot(a[0]-b[0],a[1]-b[1])

export function wallaboutSolids(height:HeightField):Block[]{
 const out:Block[]=[]
 let panel=0
 for(const line of [fence,kentFence,west])for(let i=0;i+1<line.length;i++){
  const open=line===fence&&visitorGates.has(i)||line===west&&westGates.has(i)
  const a=line[i],b=line[i+1],l=length(a,b),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
  // Short overlapping panels follow the grade, including both gate leaves.
  // Segment 2 is the backstop at Building 77's glazed entrance.
  const point=(u:number,d:number):XZ=>[a[0]+u*dx-d*dz,a[1]+u*dz+d*dx]
  const n=open?1:Math.ceil(l/(line===west?15:7))
  for(let j=0;j<n;j++){
   const left=j*l/n-.16,right=(j+1)*l/n+.16
   const h=[left,(left+right)/2,right].map(u=>height.at(...point(u,0)))
   const wide=line===kentFence?.19:i===2?.45:i===10||i===11?.34:.19
   const r=[...point(left,-wide),...point(right,-wide),...point(right,wide),...point(left,wide)]
   const id=line===kentFence?-78000-out.length:-76000-panel++
   const top=Math.max(...h)
   out.push([id,14,open?top+2.59:Math.min(...h)-.6,top+(open?3.58:2.94),1,0,0,[r],'',open?0:1])
  }
 }
 // Low ledges still block the walking camera at eye height.
 const a=fence[2],b=fence[3],dx=(b[0]-a[0])/length(a,b),dz=(b[1]-a[1])/length(a,b)
 for(const mid of [12,31]){
  const r=[[-3,-.35],[3,-.35],[3,.35],[-3,.35]].flatMap(([u,v])=>
   [a[0]+dx*(u+mid)-dz*(9+v),a[1]+dz*(u+mid)+dx*(9+v)])
  const y=height.at(r[0],r[1])
  out.push([-76000-panel++,14,y-.24,y+1.75,1,0,0,[r],'',1])
 }
 for(const [i,{a,b}] of kentTrailers.entries()){
  const l=length(a,b),u=1.28*(a[1]-b[1])/l,v=1.28*(b[0]-a[0])/l
  const ring=[a[0]+u,a[1]+v,b[0]+u,b[1]+v,b[0]-u,b[1]-v,a[0]-u,a[1]-v]
  const y=height.at((a[0]+b[0])/2,(a[1]+b[1])/2)
  out.push([-77000-i,14,y-.6,y+3.87,1,0,0,[ring],'',1])
 }
 // Bridge IDs are local to the viaduct. Do not shift their range into
 // the Kent trailer IDs when the campus perimeter gains more panels.
 const viaduct:Block[]=[]
 bqeSolids(height,viaduct)
 return out.concat(viaduct)
}

// Batches are anchored in world space. A culled level has no traversal cost
// for its per-bay details, including text and fine wire.
function near(parent:T.Group,obj:T.Object3D,at:XZ,h:HeightField,radius:number,reach:number){
 const lod=new T.LOD()
 lod.position.set(at[0],h.at(...at),at[1])
 obj.position.copy(lod.position).negate()
 lod.addLevel(obj,0)
 lod.addLevel(new T.Group(),radius+reach*(touch?.68:1),.065)
 parent.add(lod)
}

function gate(f:Front,label:string,open=false){
 const k=f.kit,m=f.l/2,base=f.h(m),garden=label.startsWith('NAVAL')
 const top=Math.max(f.h(0),f.h(f.l),base)+3.3
 for(const u of [0,f.l]){
  const y=f.h(u)
  f.box(u,(top+y)/2-.17,0,.48,top-y+.38,.52,garden?0x7d5b3b:navy)
  f.box(u,top+.12,0,.58,.18,.62,stone)
  f.box(u,top-.17,.25,.28,.23,.19,0xffedbf,'dusk')
  k.palette.lanterns.push(f.xz(u,1.4))
 }
 if(!open)for(const side of [-1,1]){
  const u=m+side*m*.5
  f.box(u,base+.74,.1,m-.12,.32,.09,garden?0xa27145:navy)
  f.box(m+side*.088,base+1.35,.09,.15,2.58,.15,iron)
  k.beam(f.at(u-side*m*.47,base+.24,.038),f.at(u+side*m*.47,base+2.55,.038),.083,chrome,'matte','box')
  if(!garden)for(let j=0;j<Math.floor(m/1.1);j++){
   f.box(u-m*.5+.48+1.1*j,base+.75,.156,.49,.09,.026,0xdabb5c)
  }
 }
 f.trim(top-.29,0,.83,.43,garden?0x674630:navy)
 f.trim(top+.19,0,.13,.53,chrome)
 k.text(f,m,top-.29,.236,Math.min(f.l-.9,label.length*.43),.67,label,'#faefce',null,'bold 113px Arial',5)
 if(open)return
 if(garden){
  for(let i=0;i<17;i++)f.box((i+.5)*f.l/17,base+1.37,.05,.18,2.6,.08,i%2?0x8a6844:0x9e7651)
  return
 }
 // Glazed guard booth sits behind the closed line.
 const u=f.l*.23
 f.box(u,base+1.28,-4.45,2.55,2.98,3.3,0x60675f)
 f.box(u,base+1.88,-4.45,2.63,1.15,3.38,0x33464d,'glass')
 f.box(u,base+2.87,-4.45,3.43,.34,4.13,navy)
 for(const s of [-1,1]){
  f.box(u+s*1.16,base+1.91,-2.7,.096,1.16,.14,chrome)
  f.box(u+s*1.83,base+.61,-2.27,.19,1.24,.19,0xdba232)
 }
}

const wireVertex=/* glsl */`
 varying vec3 wp;
 varying vec3 local;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  local=normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const wireFragment=common+/* glsl */`
 varying vec3 wp;
 varying vec3 local;
 // Analytic area coverage for repeating wires. Avoid the picket and mesh
 // shimmer that a binary alpha test produces in a moving view.
 vec2 area(vec2 t,vec2 size){return floor(t)*size+min(fract(t),size);}
 void main(){
  vec2 st=local.xy;
  bool iron=local.z>.5;
  vec2 p=iron?st*vec2(6.4,.47):vec2(st.x+st.y,st.x-st.y)*9.5;
  vec2 w=max(fwidth(p),vec2(.001)),size=iron?vec2(.177,.032):vec2(.049);
  vec2 wire=(area(p+w*.5,size)-area(p-w*.5,size))/w;
  float alpha=(1.-(1.-wire.x)*(1.-wire.y));
  vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
  vec3 base=iron?vec3(.14,.16,.15):vec3(.305,.324,.315);
  vec3 c=illuminate(base,wp,n,.92,visibility(wp,n));
  gl_FragColor=vec4(finish(c,wp),alpha);
 }`

function edge(k:Kit,first:number,end:number,line=fence,entrances?:Map<number,string>){
 const p:number[]=[],uv:number[]=[],ix:number[]=[]
 for(let i=first;i<end;i++){
  if(line===fence&&i===2)continue
  const f=k.face(line[i],line[i+1]),label=line===fence?gates.get(i):undefined
  const portal=entrances?.get(i)??(line===fence&&visitorGates.has(i)?label:undefined)
  if(portal){gate(f,portal,true);continue}
  const hospital=line===fence&&(i===10||i===11),brick=line===fence&&i===12,board=line===fence&&i>=18&&i<=20
  const spacing=hospital||brick?4.15:3.23
  const n=Math.ceil(f.l/spacing),w=f.l/n
  for(let j=0;j<=n;j++){
   const u=j*w,y=f.h(u)
   if(!board&&!brick) {
    const b=p.length/3
    p.push(...f.at(u,y+(hospital?.87:.05)),...f.at(u,y+2.61))
    uv.push(u,0,+hospital,u,hospital?1.74:2.56,+hospital)
    if(j<n)ix.push(b,b+1,b+2,b+2,b+1,b+3)
   }
   if(!label||j===0||j===n){
    f.box(u,y+1.23,0,hospital||brick?.32:.095,2.95,hospital||brick?.41:.105,brick?0x764b39:iron)
    if(hospital||brick)f.box(u,y+2.78,0,.4,.17,.48,stone)
   }
   if(j===n)continue
   const y2=f.h(u+w),mid=(y+y2)/2
   const rail=(dy:number,width:number,color:number)=>{
    k.beam(f.at(u,y+dy),f.at(u+w,y2+dy),width,color,'matte','box')
   }
   if(hospital||brick||board){
    const high=hospital?.81:2.58
    f.box(u+w*.5,mid+high*.5-.16,0,w+.008,high+.32,hospital?.53:.255,
     hospital?(j%3?0x877966:0x948579):brick?0x935b44:j%5?0x4a5150:0x3a4140)
    f.box(u+w*.5,mid+high,0,w+.02,.17,hospital?.65:.34,board?0x717874:stone)
    if(brick||board)continue
   }
   rail(2.58,.079,iron)
   rail(hospital?1.03:.23,.056,iron)
  }
  if(label)gate(f,label)
 }
 if(p.length){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(uv,3))
  g.setIndex(ix)
  const m=new T.ShaderMaterial({uniforms:k.palette.lights,vertexShader:wireVertex,fragmentShader:wireFragment,
   side:T.DoubleSide,transparent:true,depthWrite:false})
  m.forceSinglePass=true
  const mesh=new T.Mesh(g,m)
  mesh.name='Yard · woven wire and ironwork'
  k.group.add(mesh)
 }
}

export function yardWest(k:Kit){
 edge(k,0,west.length-1,west,westGates)
}

export function wallabout(materials:Finishes,height:HeightField,rows:Block[]):T.Group{
 const group=new T.Group()
 group.name='Wallabout · Brooklyn Navy Yard'
 near(group,bqe(materials,height),[1410,-840],height,690,650)
 near(group,path(materials,height),[1350,-1060],height,530,310)
 const front=new Kit(materials,height),freight=new Kit(materials,height)
 front77(front,rows)
 near(group,front.flush("Building 77 · Flushing Avenue"),[1000,-833],height,69,420)
 industry(freight,freight.face(fence[23],fence[24]))
 near(group,freight.flush("Kent · container lot"),[1380,-1393],height,67,215)
 const lot=new Kit(materials,height)
 freightLot(lot)
 edge(lot,0,kentFence.length-1,kentFence)
 near(group,lot.flush('Kent Avenue · parked trailers'),[1257,-1617],height,185,295)
 for(const [start,end] of [[0,6],[6,9],[9,12],[12,16],[16,19],[19,22],[22,fence.length-1]]){
  const k=new Kit(materials,height),a=fence[start],b=fence[end]
  edge(k,start,end)
  near(group,k.flush('Navy Yard · perimeter '+start),[(a[0]+b[0])/2,(a[1]+b[1])/2],height,length(a,b)/2,285)
 }
 return group
}
