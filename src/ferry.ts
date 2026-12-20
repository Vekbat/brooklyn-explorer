/** East River, winter. One original aluminum passenger catamaran.
 * Local X is forward, +Z to starboard. The waterline is Y=0 in ship space.
 * The route follows open water between mapped piers. See docs/FERRY.md.
 */
import * as T from 'three'
import {clamp,touch} from './data'
import {common,un,type Uniforms} from './light'
import {passengerPose} from './rides'
import course from '../data/ferry.json'

type V=[number,number,number]
type Pair=[number,number]
const {length:distance,rows}=course
const landing=693
const sea=-1.58,tau=2*Math.PI
const last=rows.length-1,rate=last/distance,step=1/rate
function at(m:number){
 const s=T.MathUtils.euclideanModulo(m,distance)
 const u=s*rate,j=Math.min(last-1,Math.floor(u)),v=u-j
 const a=rows[j?j-1:last-1],b=rows[j],c=rows[j+1],d=rows[(j+2)%last]
 function axis(i:number){
  const start=a[i],end=d[i]
  const q=c[i]-start,k=2*start-5*b[i]+4*c[i]-end,e=3*(b[i]-c[i])+end-start
  return [b[i]+.5*v*(q+v*(k+v*e)),.5*(q+v*(2*k+3*v*e))*rate]
 }
 const [x,dx]=axis(0),[z,dz]=axis(1)
 const heading=Math.atan2(dz,dx)
 const speed=Math.min(b[2]+(c[2]-b[2])*v,Math.sqrt(.8*Math.abs(s-landing)))
 return {x,z,heading,dx:Math.cos(heading),dz:Math.sin(heading),speed}
}
let present=at(course.start)
let cruising=false
// Lead the moving boat slightly to allow time for a Places transition.
// Keep the view away from both upper pedestrian decks and trusses.
export function ferryView():number[]{
 const {x,z,dx,dz,speed}=present
 const narrow=innerWidth<innerHeight
 const lead=cruising?speed*1.78:0
 const d=narrow?(cruising?52:43.5):30.8
 const h=narrow?(cruising?15.2:13.6):10.85
 const tx=x+dx*lead,tz=z+dz*lead
 for(const [f,s] of [[.61,.793],[-.64,.769],[.66,-.751],[-.65,-.76],[.985,.173],[-.985,-.173],[.05,.999],[-.05,-.999]]){
  const a=tx+d*(f*dx-s*dz),b=tz+d*(f*dz+s*dx)
  if(Math.abs(-.7222*(a+960.25)+.6917*(b+1454.4))<22.5)continue
  if(Math.abs(-.9218*(a+542.55)+.3876*(b+1565.26))<26.5)continue
  return [a,b,h,Math.atan2(tx-a,b-tz)*360/tau,Math.atan2(3.38-h,d)*360/tau]
 }
 return [tx+.59*d,tz+.807*d,h,-36,-13]
}
const hull=0x1b4d86,keel=0x132633,rubber=0x1b2023,steel=0xabb3b6,shadow=0x2c3841
const white=0xf5f5f1,cool=0xd7dfe2,seat=0x425965,deck=0x919d9f,orange=0xe95431,red=0xce2e32
const glass=1,metal=2,paint=3,sign=4,flag=5,lens=6
const vertex=/*glsl*/`
 attribute vec3 tint;
 attribute float finishType;
 varying vec3 wp,wn,body,col;
 varying float surface;
 varying vec2 st;
 uniform float ferryClock;
 void main(){
  vec3 p=position;
  vec3 n=normal;
  if(finishType==5.){
   float swing=sin(uv.x*8.8-ferryClock*6.2+uv.y*1.47);
   float drape=sin(uv.x*3.77+uv.y*.76-ferryClock*3.4);
   p.z+=uv.x*(swing*.091+drape*.213);
   p.y+=uv.x*(drape*.061-.13);
   n=normalize(n+vec3(.4*swing*uv.x,0.,0.));
  }
  body=p;wp=(modelMatrix*vec4(p,1.)).xyz;wn=mat3(modelMatrix)*n;
  col=tint;st=uv;surface=finishType;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const fragment=common+/*glsl*/`
 varying vec3 wp,wn,body,col;
 varying float surface;
 varying vec2 st;
 uniform sampler2D badges;
 uniform float farFade;
 void main(){
  // Omit this moving hull from the city's slower planar and probe caches.
  if(cameraPosition.y< -1.59||probe>.5)discard;
  if(farFade<1.&&hash(gl_FragCoord.xy)>farFade)discard;
  vec3 n=normalize(wn);
  if(!gl_FrontFacing)n=-n;
  vec3 v=normalize(cameraPosition-wp),r=reflect(-v,n);
  vec3 base=col;
  float occlusion=.84+.16*smoothstep(-.25,1.57,body.y);
  if(surface==4.)base=texture2D(badges,st).rgb;
  if(surface==5.){
   vec3 stripe=mix(vec3(.86,.113,.132),vec3(.95,.928,.852),mod(floor(st.y*13.),2.));
   vec2 p=st*vec2(20.,11.);
   if(st.y<.538&&st.x<.422)stripe=mix(vec3(.071,.11,.238),vec3(.93),1.-smoothstep(.12,.267,length(fract(p)-.5)));
   base=stripe;
  }
  float vis=visibility(wp,n);
  vec3 c=illuminate(base,wp,n,occlusion,vis);
  float front=pow(1.-sat(dot(v,n)),3.);
  if(surface==1.||surface==2.||surface==3.){
   vec3 env=mix(vec3(.076,.139,.177),skyColor(r),smoothstep(-.21,.43,r.y));
   float glint=pow(sat(dot(r,sun)),255.)*vis;
   if(surface==1.){
    float inner=.032*valueNoise(body.xy*vec2(.74,6.));
    inner+=.013*sin(body.x*.87+body.z*.704);
    c=base+env*vec3(.275,.321,.353)*(.64+front)+inner;
    c*=.77+.23*smoothstep(-.18,.12,r.y);
    float cabin=smoothstep(.7,1.5,body.y)*(1.-smoothstep(3.35,4.8,body.y));
    c=mix(c,vec3(.918,.624,.317)+inner*2.,uDusk*cabin*(.54-.23*front));
    c+=glint*1.23;
   }else if(surface==2.)c=mix(c,env,.369)+.081*front+glint*.658;
   else c+=env*.075*front+glint*.414;
  }
  if(surface==6.)c=base*1.18;
  c*=1.-.219*(1.-smoothstep(-.03,.66,body.y));
  gl_FragColor=vec4(finish(c,wp),1.);
 }`
function markings(){
 const c=document.createElement('canvas')
 c.width=768;c.height=384
 const g=c.getContext('2d')!
 g.fillStyle='#f5f5f1';g.fillRect(0,0,c.width,c.height)
 g.fillStyle='#0ca5cb';g.beginPath();g.arc(139,124,111,0,tau);g.fill()
 g.fillStyle='#eaf8fa'
 for(const [w,h,y] of [[51,12,54],[83,17,77],[103,14,97]])g.fillRect(139-w/2,y,w,h)
 g.beginPath();g.moveTo(78,121);g.lineTo(139,106);g.lineTo(200,121)
 g.lineTo(192,169);g.quadraticCurveTo(167,146,139,169)
 g.quadraticCurveTo(113,146,86,169);g.closePath();g.fill()
 for(const y of [177,194]){
  g.strokeStyle='#eaf8fa';g.lineWidth=8;g.beginPath()
  g.moveTo(77,y);g.quadraticCurveTo(104,y-16,139,y+3)
  g.quadraticCurveTo(163,y-15,201,y);g.stroke()
 }
 g.textAlign='center';g.fillStyle='#142e4a'
 g.font='bold 85px Arial';g.fillText('NYC',139,313)
 g.font='bold 49px Georgia';g.fillText('LUNCH BOX',517,115)
 g.font='bold 43px Arial';g.fillText('LUNCH BOX',517,236)
 g.font='bold 22px Arial';g.fillText('NEW YORK, NY',517,277)
 const map=new T.CanvasTexture(c)
 map.flipY=false;map.anisotropy=touch?2:5
 return map
}
class Surface {
 xyz:number[]=[];normals:number[]=[];uv:number[]=[];rgb:number[]=[];kind:number[]=[];idx:number[]=[]
 quad(a:V,b:V,c:V,d:V,color:number,type=0,rect=[0,0,1,1]){
  const i=this.xyz.length/3
  const u=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),v=new T.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2])
  const n=u.cross(v).normalize()
  if(n.lengthSq()<.1)n.set(0,1,0)
  this.xyz.push(...a,...b,...c,...d)
  for(let i=0;i<4;i++){
   this.normals.push(n.x,n.y,n.z)
   this.rgb.push(color>>16,(color>>8)&255,color&255)
   this.kind.push(type)
  }
  const [x,y,X,Y]=rect
  this.uv.push(x,y,X,y,X,Y,x,Y)
  this.idx.push(i,i+1,i+2)
  if(d!==c)this.idx.push(i,i+2,i+3)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,t=0){
  const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2,k=z-d/2,l=z+d/2
  this.quad([a,v,l],[b,v,l],[b,u,l],[a,u,l],c,t)
  this.quad([b,v,k],[a,v,k],[a,u,k],[b,u,k],c,t)
  this.quad([b,v,l],[b,v,k],[b,u,k],[b,u,l],c,t)
  this.quad([a,v,k],[a,v,l],[a,u,l],[a,u,k],c,t)
  this.quad([a,v,k],[b,v,k],[b,v,l],[a,v,l],c,t)
  this.quad([a,u,l],[b,u,l],[b,u,k],[a,u,k],c,t)
 }
 rod(a:V,b:V,width:number,c=steel,t=metal,n=6,cap=false){
  const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
  const r=new T.Vector3(1,0,0)
  if(Math.abs(axis.x)>.85)r.set(0,1,0)
  r.cross(axis).normalize().multiplyScalar(width*.5)
  const s=new T.Vector3().crossVectors(r,axis)
  const point=(v:V,i:number):V=>[0,1,2].map(j=>v[j]+r.getComponent(j)*Math.cos(i*tau/n)+s.getComponent(j)*Math.sin(i*tau/n)) as V
  for(let i=0;i<n;i++){
   const p=point(a,i),q=point(a,i+1),v=point(b,i+1),w=point(b,i)
   this.quad(p,q,v,w,c,t)
   if(cap){this.quad(a,p,q,q,c,t);this.quad(b,v,w,w,c,t)}
  }
 }
 boxFrustum(lower:Pair[],upper:Pair[],low:number,hi:number,c:number,t=0){
  const bottom=lower.map(([x,z])=>[x,low,z] as V)
  const top=upper.map(([x,z])=>[x,hi,z] as V)
  const mid=(points:V[]):V=>[0,1,2].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length) as V
  const bx=mid(bottom),tx=mid(top)
  for(let i=0;i<bottom.length;i++){
   const j=(i+1)%top.length
   this.quad(bottom[i],bottom[j],top[j],top[i],c,t)
   this.quad(tx,top[i],top[j],top[j],c,t)
   this.quad(bx,bottom[j],bottom[i],bottom[i],c,t)
  }
 }
 build(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  g.setAttribute('normal',new T.Int16BufferAttribute(this.normals.map(n=>Math.round(32767*n)),3,true))
  g.setAttribute('tint',new T.Uint8BufferAttribute(this.rgb,3,true))
  g.setAttribute('finishType',new T.Uint8BufferAttribute(this.kind,1))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.idx);g.computeBoundingSphere()
  return g
 }
}


const sides=[1,-1]
// Two tapered waterline bodies and a shallow transverse platform. The tunnel
// between the aluminum hulls stays open when seen from near the water.
function ship(k:Surface,fine:boolean){
 const shell:V[]=[[-12.94,1.179,2.69],[-10,1.246,2.694],[-4.95,1.255,2.698],[2.85,1.255,2.699],[6.7,1.201,2.741],[8.91,1.055,2.86],[10.65,.762,3.061],[11.72,.416,3.33],[12.3,.155,3.499],[12.46,.055,3.533]]
 for(const s of sides){
  let previous:V[]=[]
  for(const [x,w,d] of shell){
   const rake=clamp((x-7)/5,0,1),taper=clamp((-11-x)*.512,0,1)
   const section:V[]=[[-1.83,-.54],[-1.38,-.794],[-.52,-.936],[.21,-.97],[1.62,-1],[1.62,1],[.34,.995],[-.53,.948],[-1.55,.75],[-1.83,.54]].map(([y,t])=>
    [x-(1.63-y)*(.482*rake-.245*taper),y+.21*taper+.13*rake,(d+w*t)*s])
   if(!previous.length||x>12.4){
    for(let i=1;i<section.length-1;i++)k.quad(section[0],section[i],section[i+1],section[i+1],i<4||i>7?keel:hull,paint)
   }
   if(previous.length)for(let i=0;i<section.length;i++){
    const j=(i+1)%section.length
    k.quad(previous[i],previous[j],section[j],section[i],i>1&&i<7?hull:keel,paint)
    if(fine&&i===5){
     const [a,_,z]=previous[6],[b,__,q]=section[6]
     k.rod([a,.34,z],[b,.34,q],.069,steel,metal,5)
    }
   }
   previous=section
  }
 }
 const edge:Pair[]=[[-12.91,-3.84],[-12.94,3.84],[8.83,3.84],[11.52,3.72],[12.588,3.28],[12.872,2.24],[12.888,-2.24],[12.588,-3.28],[11.52,-3.72],[8.83,-3.84]]
 const bottom=edge.map(([x,d])=>[x*.954,d*.89] as Pair)
 k.boxFrustum(bottom,edge,1.04,1.501,hull,paint)
 k.boxFrustum(edge,edge,1.501,1.713,rubber)
 k.boxFrustum(edge,edge,1.713,1.764,deck)
 for(const s of sides){
  k.box(-1.44,1.606,s*3.921,22.83,.19,.092,steel,metal)
  k.box(-1.44,1.522,s*3.921,22.83,.054,.116,rubber)
  k.box(-7.24,.496,s*3.967,11.05,.113,.062,steel,metal)
  k.box(-7.24,.432,s*3.968,11.06,.04,.062,shadow)
  k.box(9.88,1.751,s*3.735,2.94,.34,.25,rubber)
  if(fine)for(let j=0;j<5;j++)k.box(8.1-j*.76,1.831,s*3.594,.594,.139,.132,rubber)
 }
 k.box(-2.61,3.14,0,16.288,2.75,7.33,cool,paint)
 k.box(-2.34,4.541,0,19.633,.124,7.47,white,paint)
 k.box(-1.73,4.608,0,17.76,.055,7.226,deck)
 k.box(-2.74,4.63,0,17.57,.073,7.208,deck)
 for(const s of sides){
  const z=3.737*s,outside=3.817*s
  const side=(x:number,X:number,lo:number,LO:number,hi:number,HI:number,d:number,c:number,t=paint)=>
    k.quad([x,hi,d],[X,HI,d],[X,LO,d],[x,lo,d],c,t)
  // Sheer, sill, upper and lower profile of the swept window band.
  const form=[[-10.988,4.434,3.72,3.72],[-10.77,4.65,3.72,3.72],[-9.79,4.881,3.72,3.72],[-8.33,5.044,3.728,3.728],
   [-7.2,5.08,2.383,4.14],[-5.19,5.106,2.303,4.326],[-1.25,5.029,2.278,4.423],[1.36,4.88,2.278,4.288],
   [3.37,4.67,2.278,4.052],[5.73,4.228,2.301,3.758],[7.6,3.772,2.395,3.399],[9.28,3.227,2.772,2.953],
   [10.54,2.664,2.463,2.463],[11.61,1.828,1.805,1.805]]
  for(let j=0;j<form.length-1;j++){
   const [x,h,l,a]=form[j],[X,H,L,A]=form[j+1]
   if(j<3||j>=11)side(x,X,1.755,1.755,h,H,outside,white)
   else{
    side(x,X,1.755,1.755,l,L,outside,white)
    side(x,X,a,A,h,H,outside,white)
    const inside=3.65*s
    if(j<=8)side(x,X,l,L,a,A,z,0x111a23,glass)
    k.quad([x,a,outside],[X,A,outside],[X,A,inside],[x,a,inside],cool)
    k.quad([x,l,outside],[X,L,outside],[X,L,inside],[x,l,inside],steel)
    if(j<=8&&fine){
     const n=Math.ceil((X-x)/1.65)
     for(let i=0;i<n;i++){
      const t=i/n,u=t*(X-x)+x,low=l+(L-l)*t,high=a+(A-a)*t
      if(high-low>.14)k.box(u,(low+high)/2,z+s*.01,.042,high-low,.044,0x30373d,metal)
     }
    }
   }
   k.quad([x,h,outside],[X,H,outside],[X,H-.06,3.65*s],[x,h-.06,3.65*s],cool)
   if(x>5.53&&x<9){
    k.quad([x,h-.06,3.65*s],[X,H-.06,3.65*s],[X,A,3.65*s],[x,a,3.65*s],cool)
    k.quad([x,l,3.65*s],[X,L,3.65*s],[X,1.767,3.65*s],[x,1.767,3.65*s],cool)
   }else if(x>=9||j<3)side(x,X,1.76,1.76,h-.06,H-.06,3.65*s,cool)
   else if(h>4.65||H>4.65)side(x,X,4.57,4.57,h-.06,H-.06,3.65*s,cool)
  }
  // Aft funnels, with a flat dark opening.
  const fin=(a:number,b:number):Pair[]=>[[a,3.23*s],[b,3.23*s],[b,3.812*s],[a,3.812*s]]
  k.boxFrustum(fin(-10.33,-8.296),fin(-10.109,-9.234),4.661,6.989,white,paint)
  k.box(-9.631,7.004,3.559*s,.913,.075,.527,shadow)
  k.box(-9.631,7.044,3.559*s,.52,.076,.369,keel)
  if(fine){
   k.box(5.736,2.93,3.741*s,.169,1.819,.157,white,paint)
   for(const y of [2.55,2.791,3.053])k.rod([5.77,y,z],[y>3?8.532:8.787,y,z],y>3?.059:.033)
   const board=(x:number,y:number,w:number,h:number,rect:number[])=>{
    const left=x-s*w/2,right=x+s*w/2,Z=outside+.013*s
    k.quad([left,y+h/2,Z],[right,y+h/2,Z],[right,y-h/2,Z],[left,y-h/2,Z],white,sign,rect)
   }
   board(-9.701,3.326,1.729,2.172,[.003,.012,.358,.88])
   board(7.11,2.041,1.913,.367,[.421,.165,.928,.372])
  }
 }
 for(const [x,s] of [[5.594,1],[-10.824,-1]]){
  k.box(x,3.109,0,.106,2.666,7.35,cool,paint)
  for(const z of [-2.82,0,2.82]){
   const w=z===0?1.26:.848
   k.box(x+s*.071,2.884,z,.036,2.218,w,0x444c4e,metal)
   k.box(x+s*.096,2.884,z,.035,2.138,w-.057,white,paint)
   k.box(x+s*.121,3.179,z,.043,1.169,w-.237,0x111e25,glass)
   if(fine)k.box(x+s*.171,2.748,z-.27*w,.069,.043,.186,steel,metal)
  }
  for(const z of [-1.54,1.54]){
   k.box(x+s*.062,3.092,z,.036,1.686,1.392,steel,metal)
   k.box(x+s*.09,3.092,z,.031,1.614,1.299,0x11212c,glass)
  }
 }
 pilothouse(k,fine)
 if(fine)deckDetails(k)
 else{
  for(const side of sides)for(let j=0;j<7;j++)k.box(-7.72+j*.907,5.064,side*1.842,.283,.524,2.299,seat)
  k.rod([4.77,6.99,0],[4.77,8.99,0],.133,white,paint)
  k.rod([3.63,7.688,0],[5.483,7.688,0],.152,white,paint)
  for(const z of [-3.45,-2.56])k.rod([6.127,4.622,z],[9.65,1.817,z],.129,steel,metal)
 }
}
function pilothouse(k:Surface,fine:boolean){
 const contour=(front:number,w:number,aft=2.324):Pair[]=>[
  [aft,-w+.4],[aft,w-.4],[aft+.415,w],[front-.963,w],[front-.232,w*.695],[front,w*.278],
  [front,-w*.278],[front-.232,-w*.695],[front-.963,-w],[aft+.415,-w]]
 const sill=contour(6.882,2.063),head=contour(7.259,2.132)
 k.boxFrustum(contour(7.477,2.163),sill,4.626,5.548,white,paint)
 k.boxFrustum(sill,head,5.552,6.767,0x091723,glass)
 k.boxFrustum(contour(7.491,2.267,2.108),contour(7.378,2.127,2.159),6.772,7.002,white,paint)
 k.boxFrustum(contour(7.378,2.127,2.159),contour(6.299,1.017,3.297),7.002,7.254,white,paint)
 for(let i=0;i<head.length;i++){
  const [x,z]=sill[i],[a,b]=head[i]
  k.rod([x,5.509,z],[a,6.78,b],.107,0x273135,metal,5)
  if(i<2||i>8)continue
  const [u,v]=sill[i+1]
  k.rod([x,5.542,z],[u,5.542,v],.067,0x131c21,metal,5)
 }
 k.box(4.663,4.817,0,6.05,.387,2.943,cool)
 for(const s of sides){
  k.box(3.924,5.672,2.162*s,1.374,2.219,.104,white,paint)
  k.box(4.007,5.681,2.225*s,.811,1.964,.067,steel)
  k.box(4.007,5.681,2.274*s,.743,1.897,.037,white,paint)
  k.box(4.007,6.098,2.297*s,.578,.891,.044,0x172431,glass)
  k.box(3.206,6.079,2.113*s,.596,1.422,.138,white)
  k.box(4.775,6.127,2.159*s,.15,1.301,.09,white)
  if(fine){
   k.box(3.819,5.529,2.345*s,.206,.038,.073,shadow)
   k.rod([4.39,4.715,3.137*s],[6.55,4.715,3.137*s],.115,white)
   k.rod([1.422,5.166,3.575*s],[3.772,6.673,2.299*s],.235,white,paint)
   for(let i=0;i<2;i++){
    const z=(.681+1.012*i)*s
    k.rod([6.945-.24*i,5.646,z],[7.09-.176*i,6.16,z+.227*s],.038,shadow)
    k.rod([7.09-.176*i,6.16,z+.227*s],[7.313-.228*i,6.551,z-.016*s],.028,shadow)
   }
  }
 }
}


// Deck furniture, rails, stairs, communications mast and an articulated ensign.
function deckDetails(k:Surface){
 passengers(k)
 function rail(path:V[],h=1.044,count=4){
  for(let i=1;i<path.length;i++){
   const [x,y,z]=path[i-1],[a,b,c]=path[i],n=Math.ceil(Math.hypot(x-a,z-c)/1.48)
   for(let j=i===1?0:1;j<=n;j++){
    const t=j/n,X=x+(a-x)*t,Y=y+(b-y)*t,Z=z+(c-z)*t
    k.rod([X,Y,Z],[X,Y+h,Z],.049,steel,metal,5)
   }
   for(let j=1;j<=count;j++){
    const q=h*j/count
    k.rod([x,y+q,z],[a,b+q,c],j===count?.057:.029,steel,metal,5)
   }
  }
 }
 function ring(x:number,y:number,z:number){
  const p=(i:number):V=>[x+.289*Math.cos(i*tau/20),y+.289*Math.sin(i*tau/20),z]
  for(let i=0;i<20;i++)k.rod(p(i),p(i+1),.124,i%5?orange:white,0,7)
 }
 for(const s of sides){
  rail([[-10.812,1.781,3.594*s],[-12.62,1.781,3.594*s],[-12.62,1.781,2.713*s],[-12.62,1.781,.877*s]])
  rail([[10.572,1.78,3.474*s],[11.249,1.78,3.474*s],[12.338,1.78,2.97*s],[12.558,1.78,2.157*s],[12.558,1.78,.845*s]],1.081,5)
  rail([[-9.161,4.826,3.537*s],[-5.32,4.86,3.537*s],[.079,4.86,3.537*s],[3.73,4.593,3.537*s]],.984,3)
  ring(1.694,5.317,3.644*s)
  ring(11.815,2.409,3.264*s)
  for(const x of [-12.074,11.849]){
   k.box(x,1.8,s*2.52,.483,.116,.39,rubber)
   k.rod([x,1.841,s*2.52],[x,2.163,s*2.52],.182,shadow,metal,8)
   k.rod([x-.264,2.111,s*2.52],[x+.264,2.111,s*2.52],.103,shadow,metal,8,true)
  }
  for(let i=0;i<9;i++){
   const x=-7.938+i*1.034
   k.box(x,4.899,1.928*s,.239,.42,.196,steel,metal)
   k.box(x,5.036,1.928*s,.293,.083,2.246,shadow)
   for(let j=0;j<4;j++){
    const z=s*(1.057+j*.577)
    k.box(x,5.102,z,.417,.093,.51,seat)
    k.box(x-.201,5.348,z,.072,.483,.513,seat)
    k.box(x-.201,5.586,z,.074,.043,.449,0x6e8391)
   }
  }
  k.rod([3.61,7.134,1.008*s],[3.795,8.619,.122*s],.066,white)
  k.rod([4.21,7.193,1.218*s],[4.11,9.474,1.228*s],.037,steel)
  k.rod([5.96,7.089,1.593*s],[5.96,7.379,1.593*s],.174,shadow)
  k.rod([5.96,7.355,1.593*s],[5.96,7.508,1.593*s],.163,s>0?0x36cf9c:red,lens,8,true)
 }
 k.box(-9.56,5.049,0,.147,.735,6.927,white,paint)
 rail([[-9.558,5.414,-3.391],[-9.558,5.414,3.391]],.341,2)
 for(let j=0;j<14;j++){
  const x=9.852-j*.248,y=1.848+j*.208
  k.box(x,y,-2.912,.269,.065,1.109,steel,metal)
  k.box(x,y+.036,-2.912,.18,.014,.923,shadow)
 }
 for(const z of [-3.48,-2.328]){
  rail([[10,1.77,z],[6.507,4.65,z]],.949,3)
  k.rod([10,1.77,z],[6.507,4.65,z],.171,white)
 }
 k.quad([-9.642,5.33,-1.261],[-9.642,5.33,1.261],[-9.642,4.776,1.261],[-9.642,4.776,-1.261],white,sign,[.391,.494,.969,.815])
 k.rod([-11.94,1.76,0],[-12.37,5.84,0],.071,steel)
 for(let i=0;i<12;i++){
  const a=i/12,b=(i+1)/12
  k.quad([-12.35-1.234*a,5.76,0],[-12.35-1.234*b,5.76,0],[-12.274-1.234*b,5.035,0],[-12.274-1.234*a,5.035,0],red,flag,[a,0,b,1])
 }
 k.rod([3.84,7.182,0],[3.741,9.132,0],.173,white,paint,10)
 k.rod([3.741,9.045,0],[3.741,9.75,0],.051,steel,metal,7,true)
 k.rod([3.741,9.084,0],[3.741,9.226,0],.176,white,lens,10,true)
 k.box(3.769,8.643,0,.124,.118,2.097,white,paint)
 k.box(4.334,7.799,0,1.174,.094,.592,white,paint)
 k.rod([4.725,7.228,0],[4.725,8.064,0],.198,white,paint,8)
 k.rod([4.725,7.986,0],[4.725,8.227,0],.746,cool,paint,16,true)
 k.box(4.725,8.256,0,.195,.124,1.5,white)
}



// A few seated winter commuters give scale to the open deck. Each coat,
// scarf, knitted cap and profile is part of the same indexed hull mesh.
function passengers(k:Surface){
 const dark=0x282932
 // Row from stern, bench (+ starboard), seat, coat, beanie, face, gaze, lean.
 for(const [i,side,j,coat,hat,skin,a,lean] of [
  [7,1,3,0x253444,0xa84e30,0xa57152,.51,.045],
  [7,1,2,0x796354,0x2a292a,0xb27a5d,-.12,.118],
  [3,1,3,0x363440,0x9d926e,0x804e36,.97,.024],
  [1,-1,1,0x704737,0x373639,0xc58e70,.89,.087],
  [1,-1,0,0x384f4e,0x565a61,0x764e39,-.53,.041],
  [6,-1,3,0x242c34,0xd1b993,0xd8a184,-1.04,.064]
 ]){
  const x=-7.938+i*1.034,z=side*(1.057+j*.577)
  const local=(dx:number,y:number,dz:number):V=>[x+dx,y,z+dz]
  const section=(y:number,dx:number,w:number,d:number)=>{
   const points:Pair[]=[]
   for(let j=0;j<8;j++)points.push([x+dx+w*Math.cos(j*tau/8),z+d*Math.sin(j*tau/8)])
   return {y,points}
  }
  const band=(a:ReturnType<typeof section>,b:ReturnType<typeof section>,color:number)=>{
   for(let j=0;j<8;j++){
    const n=(j+1)%8,A=a.points[j],B=a.points[n],C=b.points[n],D=b.points[j]
    k.quad([A[0],a.y,A[1]],[B[0],a.y,B[1]],[C[0],b.y,C[1]],[D[0],b.y,D[1]],color)
   }
  }
  const lo=section(5.16,.063,.154,.187),hip=section(5.276,.041,.194,.216)
  const shoulder=section(5.634,.031+lean,.164,.223),neck=section(5.717,.033+lean,.108,.133)
  band(lo,hip,coat);band(hip,shoulder,coat);band(shoulder,neck,coat)
  const head=.081+lean
  const chin=section(5.708,head,.096,.091),ear=section(5.843,head,.121,.105)
  band(chin,ear,skin)
  const cap=section(5.833,head-.009,.141,.132),high=section(5.938,head-.024,.13,.111)
  band(cap,high,hat);band(high,section(5.989,head-.05,.027,.023),hat)
  k.rod(local(head,5.839,0),local(head,5.883,0),.295,hat,0,9)
  k.rod(local(head,5.748,.013),local(head-.031,5.863,0),.163,dark,0,7)
  k.rod(local(head,5.792,0),local(head+.134*Math.cos(a),5.784,.13*Math.sin(a)),.054,skin,0,6,true)
  k.rod(local(head-.045,5.656,0),local(head-.039,5.746,0),.31,i%2?dark:hat,0,9,true)
  for(const s of sides){
   const elbow=local(.103+lean,5.383,.233*s)
   k.rod(local(.036+lean,5.598,.187*s),elbow,.143,coat,0,7,true)
   k.rod(elbow,local(.307+lean,5.311,.103*s),.122,coat,0,6,true)
   k.rod(local(.288+lean,5.318,.101*s),local(.382+lean,5.318,.046*s),.089,dark,0,6,true)
   k.rod(local(.057,5.213,.105*s),local(.432,5.196,.126*s),.169,dark,0,7,true)
   k.rod(local(.422,5.201,.126*s),local(.407,4.748,.134*s),.126,dark,0,6,true)
   k.rod(local(.375,4.728,.134*s),local(.584,4.727,.136*s),.123,0x332e2a,0,6,true)
  }
 }
}

const wakeVertex=/*glsl*/`
 varying vec3 wp;
 varying vec2 st;
 void main(){
  st=uv;wp=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  gl_Position.z-=.000000309*gl_Position.w;
 }`
const wakeFragment=common+/*glsl*/`
 varying vec3 wp;
 varying vec2 st;
 uniform float passage;
 uniform float flow;
 uniform float farFade;
 uniform vec4 shipPose;
 uniform float ferryClock;
 // The skyline pass is cached when the eye stops. For the moving hull,
 // reflect the camera ray against three simplified ship-space envelopes
 // directly on the wake surface. The water breaks up detail at this scale.
 float entry(vec3 p,vec3 inv,vec3 a,vec3 b){
  vec3 u=(a-p)*inv,v=(b-p)*inv;
  vec3 low=min(u,v),high=max(u,v);
  float near=max(max(low.x,low.y),low.z);
  return near>=0.&&near<min(min(high.x,high.y),high.z)?near:1000.;
 }
 vec4 vessel(vec3 eye,float dist){
  vec2 f=shipPose.zw,s=vec2(-f.y,f.x);
  vec2 delta=wp.xz-shipPose.xy;
  vec3 p=vec3(dot(delta,f),0.,dot(delta,s));
  float fade=(1.-smoothstep(14.,22.,abs(p.z)))*(1.-smoothstep(23.,30.,abs(p.x)))*(1.-smoothstep(87.,211.,dist));
  if(fade<.001)return vec4(0.);
  vec2 uv=mat2(.88,.475,-.475,.88)*wp.xz;
  float a=valueNoise(uv*vec2(.144,.67)+ferryClock*vec2(.015,.22));
  float b=valueNoise(uv*vec2(.58,2.13)+ferryClock*vec2(.07,.82));
  float c=valueNoise(uv*vec2(1.61,6.32)-ferryClock*vec2(.03,.49));
  vec3 n=normalize(vec3((a-.5)*.073+(b-.5)*.11,1.,((a-.5)*.57+(b-.5)*.67+(c-.5)*.56)*.263));
  vec3 r=reflect(eye,n);
  if(r.y<.005)return vec4(0.);
  vec3 q=vec3(dot(r.xz,f),r.y,dot(r.xz,s));
  vec3 inv=1./(q+.000001);
  float hull=entry(p,inv,vec3(-12.85,-.08,-3.83),vec3(12.24,1.78,3.83));
  float saloon=entry(p,inv,vec3(-10.82,1.78,-3.77),vec3(6.35,4.86,3.77));
  float pilothouse=entry(p,inv,vec3(2.26,4.86,-2.16),vec3(7.43,7.14,2.16));
  float d=min(hull,min(saloon,pilothouse));
  vec3 hit=p+q*d;
  vec3 reflected=vec3(.68,.712,.756);
  if(d==hull)reflected=vec3(.037,.146,.267);
  reflected*=mix(vec3(1.),vec3(.23,.28,.36),sqrt(uNight));
  if((hit.y>2.28&&hit.y<4.11&&hit.x>-7.9)||(hit.y>5.56&&hit.y<6.74))
    reflected=mix(vec3(.079,.143,.186),vec3(.433,.289,.153),uDusk);
  float fres=.231+.43*pow(1.-sat(-eye.y),2.);
  return vec4(reflected,fade*fres*(1.-smoothstep(8.,22.,d)));
 }
 float belt(float t,float width){return exp(-t*t/(width*width));}
 void main(){
  if(cameraPosition.y< -1.59||probe>.5)discard;
  float aft=st.x;
  float lateral=abs(st.y);
  float wakeEnd=1.-smoothstep(28.,118.,aft);
  float after=max(0.,aft-24.);
  float bow=smoothstep(-1.25,2.5,aft);
  float stern=smoothstep(21.5,27.,aft);
  vec2 uv=vec2(aft-passage,st.y);
  float dist=distance(cameraPosition,wp);
  float micro=1.-smoothstep(63.,466.,dist);
  float a=valueNoise(uv*vec2(.327,.633));
  float b=valueNoise(uv*vec2(.754,1.771)+.831*a);
  float c=mix(.48,valueNoise(uv*vec2(3.87,4.383)-2.32*b),micro);
  float bands=a*.341+b*.428+c*.231;
  float fuzz=(bands-.5)*(2.451+after*.084);
  float outer=3.292+pow(max(aft,0.),.887)*.254;
  float curl=lateral-outer+fuzz*.619;
  float ridges=belt(curl,.656+.028*max(aft,0.))*(.92-.43*stern);
  ridges+=.21*belt(curl+1.16+.028*aft,.495+max(0.,aft)*.036);
  float pocket=belt(lateral-4.05+.56*fuzz,.895)*(1.-smoothstep(11.,32.,aft));
  float eddy=.78*belt(lateral-2.754+fuzz,1.44+.071*after)+.314*belt(lateral,3.86+.048*after);
  float trail=stern*eddy*(.86+.14*cos(after*1.09+b*8.9));
  float spray=clamp(ridges+pocket+trail,0.,1.18);
  float energy=flow*bow*wakeEnd*(1.-smoothstep(18.,24.,lateral));
  float torn=smoothstep(.08,1.03,bands*1.55+spray*.532-.363);
  float whiteness=clamp(spray*energy*(.236+1.084*torn),0.,.925);
  // Thin dark meniscus and soft blue body return under the moving hulls.
  float body=(1.-smoothstep(22.,29.,aft))*smoothstep(-2.4,3.,aft);
  float shade=body*(1.-smoothstep(3.75,5.853,lateral+fuzz))*.595;
  vec3 foam=mix(vec3(.276,.602,.644),vec3(1.,1.,.963),.472+.51*torn);
  foam*=mix(vec3(.738+.262*daylight),vec3(.171,.226,.302),sqrt(uNight));
  vec3 meniscus=mix(vec3(.056,.136,.213),vec3(.013,.031,.062),uNight);
  vec3 color=mix(meniscus,foam,sat(whiteness/max(.001,shade+whiteness)));
  float factor=(1.-smoothstep(1465.,2090.,dist))*farFade;
  float alpha=sat(whiteness+shade);
  if(dist<211.&&aft<47.&&alpha<.99){
   vec4 bodyReturn=vessel(normalize(wp-cameraPosition),dist);
   float extra=bodyReturn.a*(1.-alpha);
   color=(color*alpha+bodyReturn.rgb*extra)/max(.0001,alpha+extra);
   alpha+=extra;
  }
  gl_FragColor=vec4(finish(color,wp),factor*alpha);
 }`

// The wake is a ribbon sampled on the earlier track. It bends behind the
// transoms instead of slewing rigidly with the bow on every heading change.
class Trail {
 readonly count=touch?32:54
 xyz=new T.BufferAttribute(new Float32Array((this.count+1)*6),3).setUsage(T.DynamicDrawUsage)
 mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 constructor(lights:Uniforms){
  const geo=new T.BufferGeometry(),idx:number[]=[],uv:number[]=[]
  for(let i=0;i<=this.count;i++){
   const j=i*2,x=this.aft(i),w=24
   uv.push(x,-w,x,w)
   if(i<this.count)idx.push(j,j+1,j+3,j,j+3,j+2)
  }
  geo.setAttribute('position',this.xyz);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  const mat=new T.ShaderMaterial({vertexShader:wakeVertex,fragmentShader:wakeFragment,side:T.DoubleSide,
   transparent:true,depthWrite:false,uniforms:lights,forceSinglePass:true})
  this.mesh=new T.Mesh(geo,mat)
  this.mesh.name='East River · twin propeller wash'
  this.mesh.renderOrder=2
  geo.boundingSphere=new T.Sphere(new T.Vector3(),86)
 }
 private aft(i:number){return 138*Math.pow(i/this.count,1.32)-19.5}
 set(m:number){
  const center=at(m-47),origin=at(m)
  this.mesh.geometry.boundingSphere!.center.set(center.x,sea,center.z)
  for(let i=0;i<=this.count;i++){
   const aft=this.aft(i),w=24,j=2*i
   const u=11.914-aft,p=at(m+u)
   // Keep fresh wash parallel to both hulls through the turn. Older
   // wake bends along the travelled curve, not the current heading.
   if(aft<38){
    const h=1-T.MathUtils.smoothstep(aft,21,38)
    p.x+=(origin.x+u*origin.dx-p.x)*h;p.z+=(origin.z+u*origin.dz-p.z)*h
    p.dx+=(origin.dx-p.dx)*h;p.dz+=(origin.dz-p.dz)*h
   }
   this.xyz.setXYZ(j,p.x+p.dz*w,sea+.036,p.z-p.dx*w)
   this.xyz.setXYZ(j+1,p.x-p.dz*w,sea+.036,p.z+p.dx*w)
  }
  this.xyz.needsUpdate=true
 }
}

export class Ferry {
 group=new T.Group()
 body=new T.Group()
 near:T.Mesh
 far:T.Mesh
 wake:Trail
 clock=0
 distance=course.start
 speed=0
 dwell=0
 uniforms:Uniforms
 private laps=0
 private last=-Infinity
 private visible=true
 private radius=touch?2130:2510
 constructor(lights:Uniforms){
  this.uniforms={...lights,passage:un(course.start),shipPose:un(new T.Vector4()),flow:un(1),farFade:un(1),ferryClock:un(0),badges:un(markings())}
  const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,uniforms:this.uniforms})
  const geometry=(fine:boolean)=>{
   const g=new Surface()
   ship(g,fine)
   const mesh=new T.Mesh(g.build(),material)
   mesh.name=fine?'NYC Ferry · 26 m catamaran':'NYC Ferry · distance hull'
   return mesh
  }
  this.near=geometry(true);this.far=geometry(false)
  this.body.add(this.near,this.far)
  this.wake=new Trail(this.uniforms)
  this.group.name='NYC Ferry · East River'
  this.group.add(this.body,this.wake.mesh)
  this.arrange()
 }
 photoPass(still:boolean){
  const before={distance:this.distance,clock:this.clock,dwell:this.dwell}
  this.distance=still?810:769;this.dwell=0;this.arrange()
  return ()=>{Object.assign(this,before);this.arrange()}
 }
 deckPose(){
  // Clear of the bench backs and the wheelhouse, facing the Brooklyn shore.
  return passengerPose(this.body,1.14,6.49,2.96)
 }
 private arrange(){
  const m=this.distance,p=at(m)
  present=p;this.speed=p.speed
  const amplitude=clamp(this.speed/6.7,0,1)
  const t=this.clock
  const h0=at(m-step*.5),h1=at(m+step*.5)
  const yawRate=Math.sin(h1.heading-h0.heading)*p.speed/step
  const roll=.0069*Math.sin(1.573*t+.36)+.0042*Math.sin(2.88*t)-.167*yawRate
  const pitch=.00431*Math.sin(1.754*t)+.00321*Math.cos(1.251*t)+.0036*amplitude
  const heave=.046*Math.sin(t*1.582)+.022*Math.sin(t*2.346)
  this.body.position.set(p.x,sea+heave,p.z)
  this.body.rotation.set(roll,-p.heading,pitch,'YZX')
  this.uniforms.passage.value=m+this.laps*distance
  this.uniforms.shipPose.value.set(p.x,p.z,p.dx,p.dz)
  this.uniforms.ferryClock.value=t
  this.uniforms.flow.value=clamp(amplitude*1.27,0,1)
  if(this.wake.mesh.visible&&m!==this.last){
   this.wake.set(m);this.last=m
  }
 }
 private advance(dt:number){
  this.clock+=dt
  const hold=Math.min(this.dwell,dt)
  this.dwell-=hold;dt-=hold
  if(!dt)return
  // Integrate the last and first metres of the stop with constant
  // acceleration. A speed-only Euler step would strand the boat at zero.
  const m=this.distance,speed=at(m).speed
  const dock=Math.abs(m-landing)
  const eased=speed*speed>=.8*dock-1e-6
  if(m<landing&&eased&&speed<=.4*dt){
   this.distance=landing;this.dwell=5-(dt-speed/.4)
  }else{
   const ds=speed*dt+(eased?(m<landing?-.2:.2)*dt*dt:0)
   if(m+ds>=distance)this.laps++
   this.distance=(m+ds)%distance
  }
 }
 update(cam:T.PerspectiveCamera,dt:number,motion=dt>0,rate=1){
  cruising=motion
  if(motion&&dt>0){
   for(let i=0;i<rate;i++)this.advance(Math.min(dt,.1))
  }
  const r=this.body.position.distanceTo(cam.position)
  this.group.visible=r<this.radius
  this.uniforms.farFade.value=1-T.MathUtils.smoothstep(r,this.radius*.848,this.radius)
  const near=touch?178:285
  this.visible=r<(this.visible?near*1.085:near)
  this.near.visible=this.visible
  this.far.visible=!this.visible
  this.wake.mesh.visible=r<2095
  if(this.distance!==this.last||dt>0&&motion)this.arrange()
  return this.group.visible&&dt>0&&motion
 }
}
