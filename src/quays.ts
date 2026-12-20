/** Water-side geometry clipped to OTI's dry polygons. The same centimetre
 * contours at both resolutions keep a pier from changing shape on approach.
 * For walking on these same triangles see quaywalk.ts and docs/QUAYWALK.md. */
import * as T from 'three'
import {records} from './data'
import {common,type Uniforms} from './light'

type Tile=[cells:number[],xyz:number[],triangles:number[],edges:number[],seams:number[]]
export type QuayTiles=Record<string,Tile>

export async function loadQuays(){
 // The eastern pack includes the legacy cells at the shared tile boundary.
 const [base,yard]=await Promise.all([records<QuayTiles>('quays'),records<QuayTiles>('yard-quays')])
 return Object.assign(base,yard)
}

export function patchMask(tile?:Tile){
 if(!tile)return
 const mask=new Uint8Array(32*32)
 for(const i of tile[0])mask[i]=1
 return mask
}

/** Reuse the current tile's shader, imagery and materials. Each edited square
 * receives flat river underneath and a separate triangulation above it. */
export function appendQuay(tile:Tile,p:number[],uv:number[],idx:number[],x0:number,z0:number,n:number){
 const [cells,xyz,tris,,seams]=tile
 const v=(x:number,y:number,z:number)=>{
  const i=p.length/3
  p.push(x+x0,y,z+z0);uv.push(x/256,z/256)
  return i
 }
 // Keep water vertices separate so normal interpolation cannot tip the bank.
 const water=new Map<number,number>()
 const sea=(i:number)=>{
  const prev=water.get(i)
  if(prev!==undefined)return prev
  const k=v(i%33*8,-1.6,Math.floor(i/33)*8)
  water.set(i,k)
  return k
 }
 for(const j of cells){
  const i=j+(j>>5),a=sea(i),b=sea(i+1),c=sea(i+33),d=sea(i+34)
  idx.push(a,c,b,b,c,d)
 }
 const start=p.length/3
 for(let i=0;i<xyz.length;i+=3)v(xyz[i]*.01,xyz[i+1]*.01,xyz[i+2]*.01)
 for(const i of tris)idx.push(start+i)
 // Join the landward edge to its untouched neighbors. At 2 m resolution
 // both heights already agree except at the two ends of the study area.
 const join=(i:number)=>{
  const x=xyz[i*3]*.01,z=xyz[i*3+2]*.01
  const a=x*n/256,b=z*n/256,u=Math.min(n-1,Math.floor(a)),w=Math.min(n-1,Math.floor(b))
  const fx=a-u,fz=b-w,k=(u+(n+1)*w)*3+1,l=k+3*(n+1)
  const y=(1-fz)*(p[k]*(1-fx)+p[k+3]*fx)+fz*(p[l]*(1-fx)+p[l+3]*fx)
  return {x,z,y,h:xyz[i*3+1]*.01}
 }
 for(let j=0;j<seams.length;j+=2){
  const a=join(seams[j]),b=join(seams[j+1])
  const da=a.h-a.y,db=b.h-b.y
  if(Math.abs(da)<.0001&&Math.abs(db)<.0001)continue
  const t=v(a.x,a.y,a.z),l=v(a.x,a.h,a.z),r=v(b.x,b.y,b.z),d=v(b.x,b.h,b.z)
  // The visible side always faces the lower surface. Split the strip at
  // a profile crossing to keep each half's winding and normals consistent.
  if(da*db<0){
   const f=da/(da-db)
   const mid=v(a.x+f*(b.x-a.x),a.y+f*(b.y-a.y),a.z+f*(b.z-a.z))
   idx.push(t,mid,l,mid,r,d)
  }else idx.push(t,r,l,r,d,l)
 }
}

const vertex=/*glsl*/`
 varying vec3 wp,wn;
 varying vec2 course;
 void main(){
  wp=position;wn=normal;course=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`
const fragment=common+/*glsl*/`
 varying vec3 wp,wn;
 varying vec2 course;
 void main(){
  vec3 n=normalize(wn);
  float sunlight=visibility(wp,n);
  float at=course.x,down=course.y;
  vec2 p=vec2(at,wp.y);
  float rough=valueNoise(p*3.73);
  float low=valueNoise(p*.331);
  float mottling=valueNoise(vec2(at*3.29,wp.y*.81));
  float pixels=max(.001,length(fwidth(p)));
  float detail=1.-smoothstep(.086,.52,pixels);
  float salt=.67+.24*low+.105*rough+.053*mottling;
  float streak=valueNoise(p*vec2(3.27,.192));
  float highWater=wp.y+.127*rough+.138*low+.064*streak;
  float cap=1.-smoothstep(.164,.197+.4*pixels,down);
  float dark=1.-smoothstep(-1.23,-.29,highWater);
  float lichen=1.-smoothstep(.03,.46,abs(highWater+.489));
  float wet=1.-smoothstep(-1.48,.646,highWater);
  // Stone courses with staggered vertical joints and pale concrete coping.
  float row=floor((down-.181)/.615);
  vec2 v=vec2(at/2.217+row*.536,(down-.181)/.615);
  vec2 seam=min(fract(v),1.-fract(v))*vec2(2.217,.615);
  float gap=1.-smoothstep(.009,.029+pixels*.47,min(seam.x,seam.y));
  float fleck=valueNoise(p*27.5)-.5;
  float stone=hash(floor(v));
  vec3 c=mix(vec3(.323,.308,.274),vec3(.548,.525,.48),.37*low+.63*stone);
  c*=salt*(1.-.23*streak*smoothstep(.12,1.7,down));
  c*=1.+detail*(fleck*.263-gap*.38);
  c=mix(c,vec3(.24,.263,.177)*salt,.37*lichen+.16*wet);
  c=mix(c,vec3(.696,.674,.62)*salt,cap);
  c*=1.-.36*wet-.16*dark;
  c*=.77+.23*smoothstep(.137,1.19,down);
  c+=.025*detail*(rough-.41);
  float ao=.95-.23*dark;
  gl_FragColor=vec4(finish(illuminate(c,wp,n,ao,sunlight),wp),1.);
 }`
type Point=[number,number,number]
type Link={a:Point,b:Point,start:number,end:number,used:boolean}
export function quayWalls(tiles:QuayTiles,lights:Uniforms){
 const p:number[]=[],n:number[]=[],st:number[]=[],tri:number[]=[]
 const edges:Link[]=[]
 const next=new Map<number,Link>(),ends=new Set<number>()
 const key=(a:Point)=>a[0]*1e6+a[2]
 for(const [id,[,pts,,edge]] of Object.entries(tiles)){
  const [tx,tz]=id.split('_').map(Number)
  const at=(j:number):Point=>[(tx*256-128)*100+pts[3*j],pts[3*j+1],(tz*256-128)*100+pts[3*j+2]]
  for(let j=0;j<edge.length;j+=2){
   const a=at(edge[j]),b=at(edge[j+1])
   const e={a,b,start:key(a),end:key(b),used:false}
   edges.push(e);next.set(e.start,e);ends.add(e.end)
  }
 }
 // Cumulative distance along each waterline eliminates shifted stone joints
 // between triangles and across the boundaries of independently loaded tiles.
 const follow=(initial:Link)=>{
  let u=0,e:Link|undefined=initial
  while(e&&!e.used){
   e.used=true
   const a:Point=e.a,b:Point=e.b
   const x=a[0]*.01,y=a[1]*.01,z=a[2]*.01
   const X=b[0]*.01,Y=b[1]*.01,Z=b[2]*.01
   const dx=X-x,dz=Z-z,length=Math.hypot(dx,dz)
   const i=p.length/3
   p.push(x,y,z,x,-1.84,z,X,Y,Z,X,-1.84,Z)
   for(let t=0;t<4;t++)n.push(-dz/length,0,dx/length)
   st.push(u,0,u,y+1.84,u+length,0,u+length,Y+1.84)
   tri.push(i,i+1,i+2,i+2,i+1,i+3)
   u+=length;e=next.get(e.end)
  }
 }
 for(const e of edges)if(!ends.has(e.start))follow(e)
 for(const e of edges)if(!e.used)follow(e)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('normal',new T.Int16BufferAttribute(n.map(v=>Math.round(v*32767)),3,true))
 geo.setAttribute('uv',new T.Float32BufferAttribute(st,2))
 geo.setIndex(tri)
 const face=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:lights}))
 face.name='Brooklyn · bulkheads'
 return face
}
