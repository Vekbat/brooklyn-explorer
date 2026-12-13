/** Two public streetscapes. The Pacific Street crossing and belfry follow
 * orthophotography, footprints, and classified LiDAR. Cobble Hill Park gets its
 * public walk geometry from the city sidewalk polygons. See docs/BROWNSTONES.md. */
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Kit,Front,Finishes,type V,type XZ,random} from './kit'
import {common} from './light'
import plan from '../data/brownstones.json'
const church=3000860
export const brownstoneCustom=new Set([church])
export const brownstoneBins=new Set([church,...plan.mews.map(r=>r[0])])
const pi=Math.PI, sin=Math.sin,cos=Math.cos,tau=2*pi
const bisque=0xd4cfc0,buff=0xb3a087,edge=0xd5c5ac,shade=0x847569,cream=0xe2dbcc
const umber=0x684533,walnut=0x583427,iron=0x232629,brass=0xae915c
const lead=0x374140,verdigris=0x426754,green=0x1c3229,dust=0xb4ae9e,slate=0x49504d
const root:XZ=[-470.41,365.03],ax=.88838183,az=.45910535
const cp=(u:number,v:number):XZ=>[root[0]+u*ax-v*az,root[1]+u*az+v*ax]
const point=(u:number,y:number,v:number):V=>[root[0]+u*ax-v*az,y,root[1]+u*az+v*ax]
const [cx,cz]=plan.origin,cs=cos(pi/8),sn=sin(pi/8)
const park=(u:number,v:number):XZ=>[cx+u*cs-v*sn,cz+u*sn+v*cs]
const inPark=(p:number[])=>park(p[0],p[1])
const opaque=0x272e30
const churchFrame=(k:Kit,u=0,v=0,l=15.422)=>k.face(cp(u,v),cp(u+l,v))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

// Split the former flat cap into stepped conservative collider volumes. The
// original footprint and index stay intact so existing approaches still work.
export function adjustBrownstones(rows:Block[]){
 const b=rows.find(b=>b[0]===church&&b[9])
 if(!b)throw Error('Pacific Street church is missing. Review the updated city records.')
 if(rows.some(r=>r[0]===church&&!r[9]))return
 if(Math.abs(b[7][0][20]-root[0])>.1||Math.abs(b[7][0][21]-root[1])>.1)
  throw Error('Refresh the Pacific alignment after the footprint change.')
 b[3]=18.2;b[4]=2
 const add=(x:number,z:number,w:number,d:number,from:number,top:number)=>{
  const v=[cp(x,z),cp(x+w,z),cp(x+w,z+d),cp(x,z+d)]
  rows.push([church,12,from,top,1,b[5],0,[v.flat()],'',0])
 }
 add(3.89,-18,7.68,18.86,18.20,21.37)
 add(0,-11.79,3.89,7.35,18.20,21.11)
 add(11.57,-11.79,3.85,7.35,18.20,21.11)
 add(6.075,.86,3.054,2.6,18.20,27.68)
 add(6.773,1.16,1.658,1.994,27.68,29.82)
}
const vtx=/*glsl*/`
 attribute vec3 ink;
 attribute float role;
 varying vec3 wp,norm,base;
 varying float mode;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  norm=normal; mode=role; base=ink;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const pix=common+/*glsl*/`
 varying vec3 wp,norm,base;
 varying float mode;
 // Alternating pairs of right-angle pavers. Horizontal pairs start on a
 // four-course diagonal, the other cells belong to the vertical course.
 vec3 herringbone(vec2 m){
  vec2 p=mat2(.9238795,-.3826834,.3826834,.9238795)*m;
  p=mat2(.70710678,-.70710678,.70710678,.70710678)*p/.102;
  float fade=1.-smoothstep(.15,.94,max(length(dFdx(p)),length(dFdy(p))));
  vec2 a=floor(p);
  float t=mod(a.x-a.y,4.);
  vec2 q;
  vec2 start;
  if(t<2.){
   start=vec2(a.x-t,a.y);
   q=(p-start)*vec2(.5,1.);
  }else{
   start=vec2(a.x,a.y-(3.-t));
   q=(p-start)*vec2(1.,.5);
  }
  vec2 edges=min(q,1.-q)*(t<2.?vec2(2.,1.):vec2(1.,2.));
  float d=min(edges.x,edges.y);
  vec3 warm=base*(.92+.13*hash(start)+.075*(valueNoise(p*.046)-.48));
  warm*=.94+.106*valueNoise(p*4.);
  warm=mix(warm*vec3(.694,.771,.786),warm,smoothstep(.009,.046,d));
  return mix(base*.973,warm,fade);
 }
 void main(){
  vec3 n=normalize(norm)*(gl_FrontFacing?1.:-1.);
  vec3 c=base;
  if(mode>3.5){
   c*=.768+.202*valueNoise(wp.xz*.72)+.204*valueNoise(wp.xz*15.3);
   c+=.057*(valueNoise(wp.xz*105.)-.5);
  }else if(mode>2.5){
   c=herringbone(wp.xz);
  }else if(mode>1.5){
   vec2 horizontal=abs(n.x)>.784?vec2(-.344,.939):vec2(.9168,.3993);
   vec2 p=vec2(dot(wp.xz,horizontal),wp.y);
   p.y-=.013*valueNoise(p*6.);
   p/=vec2(.204,.068);
   p.x+=.5*mod(floor(p.y),2.);
   vec2 d=min(fract(p),1.-fract(p));
   float a=min(d.x*2.8,d.y);
   float lod=1.-smoothstep(.17,.87,max(length(dFdx(p)),length(dFdy(p))));
   float rag=.085*valueNoise(wp.xy*18.)-.0425;
   vec3 wall=base*(.875+.217*hash(floor(p))+.061*valueNoise(p*.23)+rag);
   wall=mix(mix(base,vec3(.62,.583,.52),.51),wall,smoothstep(.027,.094,a));
   c=mix(base*.931+vec3(.035),wall,lod);
   c*=.84+.16*smoothstep(10.86,12.6,wp.y);
  }else if(mode>.6){
   vec2 q=mat2(.88838183,-.45910535,.45910535,.88838183)*wp.xz;
   q=(abs(dot(n.xz,vec2(.88838,.4591)))>.42?q.yx:q)/vec2(.234,.143);
   q.x+=.5*mod(floor(q.y),2.);
   float fade=1.-smoothstep(.11,.91,max(length(dFdx(q)),length(dFdy(q))));
   float d=min(min(fract(q.x),1.-fract(q.x)),min(fract(q.y),1.-fract(q.y)));
   c*=1.+(-.131+.167*hash(floor(q))+.092*valueNoise(q*.101)-.188*(1.-smoothstep(.015,.065,d)))*fade;
  }else{
   c*=.944+.075*valueNoise(wp.yx*2.+wp.zy*3.)+.042*valueNoise(wp.yz*31.+wp.zx*51.);
  }
  vec3 light=illuminate(c,wp,n,.955,visibility(wp,n));
  gl_FragColor=vec4(finish(light,wp),1.);
 }`
class Skin{
 p:number[]=[];c:number[]=[];kind:number[]=[]
 tri(a:V,b:V,c:V,col:number,mode=0){
  this.p.push(...a,...b,...c)
  for(let j=0;j<3;j++){
   this.c.push((col>>16)&255,(col>>8)&255,col&255)
   this.kind.push(mode)
  }
 }
 quad(a:V,b:V,c:V,d:V,color:number,mode=0){
  this.tri(a,b,c,color,mode);this.tri(c,d,a,color,mode)
 }
 flush(k:Kit,name:string,flat=false){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('ink',new T.Uint8BufferAttribute(this.c,3,true))
  g.setAttribute('role',new T.Uint8BufferAttribute(this.kind,1))
  g.computeVertexNormals();g.computeBoundingSphere()
  const m=new T.ShaderMaterial({uniforms:k.palette.lights,vertexShader:vtx,fragmentShader:pix,
   side:T.DoubleSide,polygonOffset:flat,polygonOffsetFactor:flat?-.98:0,polygonOffsetUnits:flat?-2:0})
  const mesh=new T.Mesh(g,m);mesh.name=name
  if(!flat)mesh.layers.enable(1)
  k.group.add(mesh)
 }
}
function arch(f:Front,s:Skin,x:number,y:number,d:number,width:number,rise:number,trim:number,col:number,fill:number){
 const n=touch?5:9
 // Pointed two-centre lancets with a recessed glazed tympanum.
 for(const sign of [-1,1]){
  const p=(t:number,a:number,z:number)=>f.at(x+sign*(1-t*t)*(.5*width+a),y+t*(1.224-.224*t)*(rise+a),d+z)
  for(let j=0;j<n;j++){
   const t=j/n,u=(j+1)/n
   s.tri(f.at(x,y-.008,d),p(t,0,0),p(u,0,0),fill)
   s.quad(p(t,0,.102),p(t,trim,.102),p(u,trim,.102),p(u,0,.102),col)
   s.quad(p(t,0,-.029),p(t,0,.104),p(u,0,.104),p(u,0,-.029),shade)
   s.quad(p(t,trim,-.075),p(t,trim,.102),p(u,trim,.102),p(u,trim,-.075),buff)
  }
 }
}
function lancet(k:Kit,s:Skin,f:Front,x:number,low:number,d:number,w:number,h:number,vent=false){
 const rise=w*.69,y=low+h-rise
 arch(f,s,x,y,d,w,rise,.121,umber,vent?lead:0xb5b6a4)
 f.box(x,(y+low)/2,d-.058,w+.098,y-low,.157,vent?0x36251f:0x283732,vent?'matte':'glass')
 for(const side of [-1,1]){
  f.box(x+(w*.5+.045)*side,(y+low)*.5,d+.037,.118,y-low,.134,buff)
  f.box(x+(w*.5-.037)*side,(y+low)*.5,d+.058,.064,y-low,.071,opaque)
  f.box(x+(w*.5+.073)*side,y,d+.054,.188,.129,.156,walnut)
 }
 f.box(x,low-.067,d+.032,w+.34,.149,.251,edge)
 if(vent){
  for(let i=low+.048;i<y+rise-.027;i+=touch?.167:.107){
   const t=Math.max(0,(i-y)/rise)
   const span=w*(2*Math.sqrt(1.-t)-(1.-t))
   f.box(x,i,d+.067,span,.053,.101,0x47382b,'metal')
  }
 }else{
  f.box(x,(y+low)*.5,d+.052,.063,y-low,.088,cream)
  f.box(x,y-.045,d+.046,w,.094,.109,umber)
  f.box(x,low+(y-low)*.45,d+.063,w,.042,.094,buff)
 }
}
function peak(s:Skin,f:Front,l:number,r:number,eave:number,top:number,at:number,color:number,trim=umber){
 const x=(l+r)*.5
 s.tri(f.at(l,eave-.014,at),f.at(r,eave-.014,at),f.at(x,top,at),color)
 for(const u of [l,r]){
  f.kit.beam(f.at(u,eave+.034,at+.06),f.at(x,top,at+.06),.124,trim,'matte','box',.14)
 }
}
function portal(k:Kit,s:Skin,f:Front,u:number,y:number,d:number,w:number,large=false){
 const head=y+(large?2.526:2.36),rise=large?1.29:1.211
 const w2=.5*w
 f.box(u,(head+y)*.5,d+.072,w+.143,head-y,.159,0x352f25)
 for(const side of [-1,1]){
  const x=u+side*w*.245
  f.box(x,(head+y)*.5,d+.156,w*.475,head-y-.085,.118,large?0x705344:0xc9c6b7)
  for(let j=0;j<3;j++){
   f.box(x,y+.42+j*.72,d+.223,w*.365,.557,.045,large?0x432c20:0xaeac9c)
   f.box(x,y+.42+j*.72,d+.256,w*.335,.499,.04,large?0x594433:0xbcbdb2)
  }
  f.box(u+.065*side,y+1.02,d+.278,.035,.296,.048,brass,'metal')
  const off=w2+.138
  f.box(u+off*side,head-1.721,d+.138,.293,3.431,.259,umber)
  f.box(u+off*side,head-.056,d+.19,.372,.22,.301,edge)
  f.box(u+off*side,y+.064,d+.163,.338,.28,.314,walnut)
 }
 arch(f,s,u,head,d+.122,w+.027,rise,.136,walnut,0x3f382e)
 const v=large?1.26:.994
 for(const side of [-1,1]){
  k.beam(f.at(u+side*v,head-.037,d+.345),f.at(u,head+rise+.316,d+.345),.205,walnut,'matte','box',.223)
  k.beam(f.at(u+side*(v+.08),head+.012,d+.458),f.at(u,head+rise+.391,d+.458),.074,edge,'matte','box',.09)
 }
}

function pacific(k:Kit,q:Kit){
 const s=new Skin(),front=churchFrame(k),f=churchFrame(k,0,.753),belfry=churchFrame(k,0,3.389)
 const nave=7.68,cross=-8.14,high=20.93,low=17.76,spireX=7.607
 const span=(a:number,b:number)=>cp(a,b)
 // In plan, the crossing is a Latin cross. Mitre the slates into the four
 // valleys rather than intersecting two solid gables.
 const o=point(nave,high,cross)
 const xp=3.79,zp=3.78
 const panel=(a:V,b:V,c:V,d:V,shade:number)=>s.quad(a,b,c,d,shade,1)
 const roof=(x:number,y:number,z:number)=>point(x,y,z)
 for(const [sign,end,w] of [[-1,-18.03,-.085],[1,.938,15.52]]){
  const c=sign<0?0x454b47:0x51554f
  const eq=nave+sign*xp,v=cross+sign*zp
  for(const side of [-1,1]){
   const e=nave+side*xp,u=cross+side*zp
   panel(o,roof(nave,high,end),roof(e,low,end),roof(e,low,v),c)
   panel(o,roof(w,high,cross),roof(w,low,u),roof(eq,low,u),side===1?0x475049:0x414840)
   k.beam(o,roof(e,low,v),.099,lead,'metal','box')
   const a=roof(e,low,v)
   const boundary=sign===1?.085:-18
   s.quad(a,roof(w,low,v),roof(w,low,boundary),roof(e,low,boundary),0x545957,1)
  }
  k.beam(o,roof(nave,high,end),.118,lead,'metal','box')
  k.beam(o,roof(w,high,cross),.126,lead,'metal','box')
  const side=k.face(span(w,-18),span(w,.018))
  side.trim((low+8.51)*.5,0,low-8.51,.132,bisque)
  peak(s,side,18+cross-zp,18+cross+zp,low,high,sign*.023,cream,lead)
 }
 const back=churchFrame(k,0,-18.01)
 back.trim(13.31,.009,8.935,.131,bisque)
 peak(s,back,nave-xp,nave+xp,low,high,-.086,bisque,lead)
 front.trim(13.206,-.058,9.172,.168,bisque)
 f.box(nave,13.179,-.408,7.134,9.155,.81,cream)
 peak(s,f,3.871,11.493,17.711,high+.272,.038,cream)
 for(const v of [4.34,11.43]){
  f.box(v,13.271,-.348,.144,9.104,.885,edge)
  f.box(v,15.179,-.308,.212,.138,1.092,umber)
 }
 for(const [a,b] of [[0,4.329],[11.442,15.42]]){
  const width=b-a,x=a+.5*width
  const wing=churchFrame(k,a,-.001,width)
  peak(s,wing,-.02,width+.02,17.727,18.76,.055,bisque)
  for(const side of [-1,1])lancet(k,s,wing,.5*width+side*.898,15.275,.119,.701,1.876)
  for(const [y,c,h] of [[9.92,umber,.391],[12.65,umber,.126],[15.139,walnut,.16],[16.50,umber,.14]]){
   wing.trim(y,.068,h,.161,c)
  }
  wing.trim(15.207,.115,.074,.326,shade)
  // Round oculus above each pair of lancets.
  k.put('ring',...wing.at(width*.5,17.773,.17),1.05,1.05,.813,umber,'matte',wing.yaw)
  k.put('ball',...wing.at(width*.5,17.772,.133),.832,.832,.137,edge,'matte',wing.yaw)
  portal(k,s,front,x,10.613,.036,1.317)
  const ramp=a>1
  const length=ramp?5.99:2.29
  const bottom=front.h(x,length)
  if(ramp){
   const pitch=(10.678-bottom)/length
   for(let j=0;j<9;j++)front.box(x,10.527-pitch*(j+.5)*length/9,(j+.5)*length/9,1.514,.312,length/9+.005,dust)
  }else for(let j=0;j<6;j++)front.box(x,10.472-(10.627-bottom)*j/6,.482+j*.138,1.52,.29,.938+j*.276,0x9a8774)
  for(const sign of [-1,1]){
   const i=x+sign*.747
   const v=ramp?6.03:2.312
   const lower=front.h(i,v)
   k.beam(front.at(i,11.598,.477),front.at(i,lower+.939,v),.056,iron,'metal','box')
   const count=ramp?4:2
   for(let j=0;j<=count;j++){
    const z=mix(.478,v,j/count),ground=front.h(i,z)
    front.box(i,(mix(11.60,lower+.939,j/count)+ground)/2,z,.036,mix(11.60,lower+.939,j/count)-ground,.04,iron,'metal')
   }
  }
 }
 for(const x of [5.233,10.41]){
  lancet(k,s,f,x,11.08,.103,1.372,2.66)
  lancet(k,s,f,x,15.271,.109,.841,2.104)
 }
 for(const [y,h,color] of [[10.04,.412,umber],[12.605,.171,umber],[15.09,.263,umber],[15.244,.098,shade],[16.578,.135,umber]]){
  f.box(7.889,y,.083,7.05,h,.149,color)
 }
 const l=6.10,r=9.118,d=.58,start=8.197,top=26.067,half=1.509
 const cy=(d+3.395)*.5
 belfry.box(spireX,(start+top)*.5,-1.437,r-l,top-start,2.851,cream)
 const faces=[k.face(cp(l,3.395),cp(r,3.395)),k.face(cp(r,3.395),cp(r,d)),
  k.face(cp(r,d),cp(l,d)),k.face(cp(l,d),cp(l,3.395))]
 const cap=point(spireX,29.089,cy)
 for(const [i,face] of faces.entries()){
  const x=face.l/2
  if(i!==2){
   if(i===0){
    portal(k,s,face,x,10.423,.074,1.836,true)
    for(const sign of [-1,1]){
     const a=face.at(x+sign*1.416,13.138,1.219),b=face.at(x,14.947,1.219)
     panel(a,b,face.at(x,14.947,.128),face.at(x+sign*1.416,13.138,.128),0x494742)
     k.beam(a,b,.184,edge,'matte','box')
     face.tube(x+sign*1.207,10.213,.983,.194,2.793,cream,'matte','rod')
     for(const y of [10.671,12.863])face.box(x+sign*1.207,y,.983,.305,.214,.352,edge)
    }
   }else lancet(k,s,face,x,10.93,.046,1.142,2.754)
   lancet(k,s,face,x,16.24,.076,1.433,3.042)
   for(const side of [-1,1])for(let j=0;j<4;j++)
    face.box(x+side*1.178,16.342+j*.46,.039,.579,.03,.042,buff)
   if(i===1){
    face.box(x,17.269,.191,.143,1.861,.073,cream)
    face.box(x,17.594,.191,1.016,.138,.075,cream)
   }
  }
  for(const [y,h,p,c] of [[14.661,.268,.16,umber],[15.126,.311,.334,umber],
    [15.373,.178,.415,shade],[18.213,.171,.147,umber],[20.08,.237,.271,umber],[20.984,.43,.389,umber],
    [21.259,.128,.413,buff],[23.98,.136,.127,umber],[25.639,.313,.294,walnut],[26.071,.183,.384,buff]]){
    if(i===2&&y<21.1)continue
    face.trim(y,.078,h,p+.044,c)
  }
  for(let j=-1;j<=1;j++)face.box(x+j*.697,21.838,.065,.466,.392,.074,bisque)
  lancet(k,s,face,x,22.274,.089,1.582,2.738,true)
  peak(s,face,.117,face.l-.117,25.655,26.315,.21,edge,umber)
  const a=face.at(-.178,26.21,.164),b=face.at(face.l+.178,26.21,.164)
  s.tri(a,b,cap,verdigris,1)
  k.beam(a,cap,.114,0x527368,'metal','box')
  k.beam(a,b,.141,lead,'metal','box')
  if(!touch)for(let j=1;j<8;j++){
   const start=face.at(mix(-.16,face.l+.16,j/8),26.202,.167)
   q.beam(start,cap,.026,0x587365,'metal','box')
  }
 }
 const [x,z]=cp(spireX,cy)
 k.pole(x,29.049,z,.131,.718,verdigris,'metal')
 k.beam(point(spireX-.24,29.52,cy),point(spireX+.24,29.52,cy),.103,verdigris,'metal','box')
 // Stairs and sidewalk-edge gate. Preserve the public walk at v=6.4–8.5.
 const base=front.h(spireX,5.93)
 for(let j=0;j<6;j++){
  const depth=1.062+.287*j
  const y=mix(10.435,base,j/6)
  front.box(spireX,y-.144,3.31+depth*.5,2.753,.283,depth,0x896851)
  front.box(spireX,y-.023,3.31+depth,2.774,.046,.095,0xad947b)
 }
 for(const sign of [-1,1]){
  const x=spireX+sign*1.266
  k.beam(front.at(x,11.349,3.939),front.at(x,10.561,5.894),.065,iron,'metal','box')
  for(let j=0;j<7;j++)front.box(x,10.765-j*.128,3.941+j*.324,.041,1.164,.041,green,'metal')
 }
 const fence=churchFrame(q,0,6.013)
 for(const [a,b] of [[.068,6.002],[9.20,15.402]]){
  const n=Math.round((b-a)/(touch?.175:.128))
  for(let i=0;i<=n;i++){
   const u=mix(a,b,i/n),y=fence.h(u)
   fence.box(u,(y+11.819)*.5,.04,.03,11.823-y,.041,iron,'metal')
   if(!touch)q.pole(...fence.at(u,11.818,.04),.055,.129,iron,'metal','taper')
  }
  fence.box((a+b)*.5,11.564,.041,b-a,.05,.084,iron,'metal')
  fence.box((a+b)*.5,9.974,.04,b-a,.053,.074,iron,'metal')
 }
 for(const x of [.028,6.022,9.179,15.437]){
  const low=fence.h(x)
  fence.box(x,(low+12.002)/2,.059,.119,12.002-low,.122,iron,'metal')
  q.put('hedge',...fence.at(x,12.05,.057),.165,.237,.165,iron,'metal')
 }
 const gate=churchFrame(k,0,6.092)
 for(let i=0;i<20;i++){
  const a=pi*(.123+i*.754/20),b=pi*(.123+(i+1)*.754/20)
  const t=(a:number,h:number)=>gate.at(spireX+cos(a)*1.744,12.112+h+.688*sin(a),0)
  s.quad(t(a,-.204),t(b,-.204),t(b,.202),t(a,.202),0x252d2c)
 }
 const words=['PRIMERA','IGLESIA','BAUTISTA']
 for(const [i,u] of [6.56,7.59,8.621].entries()){
  const y=12.677-.125*Math.abs(i-1)
  const label=q.text(gate,u,y+.098,.034,1.017,.227,words[i],'#eedebf',null,'bold 117px Georgia')
  label.rotateZ([.288,0,-.288][i])
 }
 for(const i of [1.023,14.35]){
  const curb=front.h(i,2.31)
  for(let j=0;j<3;j++)q.put('hedge',...front.at(i,curb+.40+j*.042,2.4+j*.73),1.147,.836,1.044,0x425133,'foliage',j)
 }
 s.flush(k,'Pacific · fitted cross gables, louvers and lancets')
}

function patchground(h:HeightField,x:number,z:number){
 const a=2*Math.floor(x*.5),b=2*Math.floor(z*.5)
 const u=(x-a)*.5,v=(z-b)*.5
 return u+v<1?h.at(a,b)*(1-u-v)+h.at(a+2,b)*u+h.at(a,b+2)*v:
  h.at(a+2,b+2)*(u+v-1)+h.at(a+2,b)*(1-v)+h.at(a,b+2)*(1-u)
}
function parkPaths(k:Kit){
 const paving=new Skin()
 for(const [cells,c,mode] of [[plan.brick,0xa97a68,3],[plan.play,0x9b9280,4]] as const){
  const [a,idx]=cells
  const vertex=(i:number):V=>{
   const x=a[2*i]*.01,z=a[2*i+1]*.01
   return [x,patchground(k.terrain,x,z)+.033,z]
  }
  for(let j=0;j<idx.length;j+=3)paving.tri(vertex(idx[j]),vertex(idx[j+1]),vertex(idx[j+2]),c,mode)
 }
 paving.flush(k,'Cobble Hill · brick public paths',true)
}
// One silhouette draw outside the walking radius. The church is excluded
// from the city extrusion, so the pitched roof must remain in the skyline.
function pacificProfile(k:Kit){
 const s=new Skin()
 const volume=(l:number,r:number,a:number,b:number,lo:number,hi:number,c:number)=>{
  const p=[point(l,lo,a),point(r,lo,a),point(r,lo,b),point(l,lo,b)]
  const q=[point(l,hi,a),point(r,hi,a),point(r,hi,b),point(l,hi,b)]
  for(let i=0;i<4;i++)s.quad(p[i],p[(i+1)%4],q[(i+1)%4],q[i],c)
  s.quad(q[0],q[1],q[2],q[3],slate)
 }
 volume(0,15.42,-18,.065,8.1,17.76,bisque)
 const o=point(7.68,20.93,-8.14)
 for(const sign of [-1,1]){
  const x=7.68+sign*3.79,v=-8.14+sign*3.78
  const end=sign===1?.94:-18.12,w=sign===1?15.55:-.14
  for(const side of [-1,1]){
   const e=7.68+side*3.79,u=-8.14+side*3.78
   s.quad(o,point(7.68,20.93,end),point(e,17.76,end),point(e,17.76,v),slate)
   s.quad(o,point(w,20.93,-8.14),point(w,17.76,u),point(x,17.76,u),slate)
  }
  s.tri(point(3.89,17.76,end),point(11.47,17.76,end),point(7.68,20.93,end),bisque)
  s.tri(point(w,17.76,-4.36),point(w,17.76,-11.92),point(w,20.93,-8.14),bisque)
 }
 volume(3.89,11.47,.061,.936,8.13,17.754,cream)
 volume(6.102,9.12,.581,3.393,8.10,26.21,bisque)
 volume(5.983,9.27,.45,3.55,20.74,21.147,umber)
 volume(5.951,9.28,.379,3.574,25.673,26.16,umber)
 const rim=[[5.881,.302],[9.332,.302],[9.332,3.64],[5.881,3.64],[5.881,.302]]
 for(let j=0;j<4;j++){
  const [a,b]=rim[j],[x,z]=rim[j+1]
  s.tri(point(a,26.171,b),point(x,26.171,z),point(7.607,29.155,1.97),verdigris)
  const f=k.face(cp(mix(a,x,.25),mix(b,z,.25)),cp(mix(a,x,.75),mix(b,z,.75)))
  s.quad(f.at(0,22.247),f.at(f.l,22.247),f.at(f.l,24.756),f.at(0,24.756),walnut)
 }
 s.flush(k,'Pacific Street · distant profile')
 return k.flush('Pacific Street · distant')
}

function site(group:T.Group,center:V,kit:Kit,distance:number,label:string,far=new T.Group()){
 const lod=new T.LOD()
 const near=kit.flush(label)
 lod.name=label+' range';lod.position.set(...center)
 near.position.copy(lod.position).negate()
 far.position.copy(near.position)
 lod.addLevel(near,0);lod.addLevel(far,distance*(touch?.759:1),.085)
 group.add(lod)
}
export function brownstones(materials:Finishes,height:HeightField,rows:Block[],_fronts:number[][]){
 const group=new T.Group();group.name='Boerum Hill and Cobble Hill'
 const churchKit=new Kit(materials,height),churchIron=new Kit(materials,height)
 pacific(churchKit,churchIron)
 // The church body has a unique skyline. Keep its broad shell (and only its
 // broad shell) in the distance layer. The tower remains visible from the air.
 site(group,[-460,15,368],churchKit,267,'Pacific Street · 301',pacificProfile(new Kit(materials,height)))
 site(group,[-460,15,368],churchIron,188,'Pacific Street · gate')
 const path=new Kit(materials,height),detail=new Kit(materials,height)
 parkPaths(path)
 parkCourt(path,detail)
 verandah(path,detail,rows)
 playground(path,detail,rows)
 site(group,[cx,11,cz],detail,168,'Cobble Hill · garden hardware')
 site(group,[cx,11,cz],path,353,'Cobble Hill · paths')
 return group
}

function slab(k:Kit,s:Skin,a:XZ,b:XZ,w:number,depth:number,col:number,top=.104){
 const f=k.face(a,b)
 if(f.l<.025)return
 const hi=(u:number,d:number)=>f.at(u,k.terrain.at(...f.xz(u,d))+top,d)
 const lo=(u:number,d:number)=>f.at(u,k.terrain.at(...f.xz(u,d))+top-depth,d)
 const left=-w*.5,right=w*.5
 const u=f.l+.016
 s.quad(hi(-.016,left),hi(-.016,right),hi(u,right),hi(u,left),col)
 for(const side of [left,right])s.quad(hi(-.016,side),hi(u,side),lo(u,side),lo(-.016,side),col)
}
function border(k:Kit,s:Skin,path:number[][],width:number,height:number,color:number,omit:(p:number[],q:number[])=>boolean=()=>false){
 for(let i=0;i<path.length-1;i++){
  if(omit(path[i],path[i+1]))continue
  slab(k,s,inPark(path[i]),inPark(path[i+1]),width,height+.082,color,height)
 }
}
function ring(x:number,z:number,a:number,b:number,n:number):number[][]{
 return Array.from({length:n+1},(_,i)=>[x+cos(tau*i/n)*a,z+sin(tau*i/n)*b])
}
function planted(k:Kit,q:Kit,x:number,z:number,a:number,b:number,seed:number){
 const rng=random(seed)
 const n=Math.round((a+b)*(touch?4:6))
 const scatter=(u:number,v:number,w:number,h:number,i:number)=>{
  const [px,pz]=park(x+u,z+v)
  const ground=k.terrain.at(px,pz)
  k.put('hedge',px,ground+.008+h*.347,pz,w,h,w*(rng()*.281+.814),
   [0x464b2c,0x39462c,0x505236,0x445132,0x515838,0x675839][i%6],'foliage',rng()*pi)
 }
 const radius=a<2.2?.449:.796
 for(let i=0;i<n;i++){
  const t=tau*i/n
  const u=cos(t)*(a-radius*.46),v=sin(t)*(b-radius*.46)
  scatter(u,v,radius*(.929+rng()*.27),.432+rng()*.171,i)
  if(!touch&&i%2===1)scatter(u*.92,v*.92,radius*.8,.387+rng()*.386,i+2)
 }
 for(let i=0;i<n;i++){
  const t=tau*rng(),l=Math.sqrt(rng())*.76
  scatter(cos(t)*l*a,sin(t)*l*b,radius*(1.084+rng()*.295),.432+rng()*.437,i+4)
 }
 // Leafless hydrangea stems and desiccated flower heads down to the late
 // winter cut. Vary the density across the larger planted beds.
 const stems=Math.floor(a*b*(touch?1.1:2.2))+5
 for(let j=0;j<stems;j++){
  const t=tau*rng(),l=Math.sqrt(rng())*.83
  const [px,pz]=park(x+cos(t)*l*a,z+sin(t)*l*b)
  const y=q.terrain.at(px,pz)
  const end:V=[px+.171*(rng()-.5),y+.543+rng()*.496,pz+.219*(rng()-.5)]
  q.beam([px,y+.079,pz],end,.016,0x7d6549,'matte','box')
  if(j%3!==1)q.put('hedge',...end,.12+rng()*.064,.118,.129,j%2?0x8b6541:0xa7865e,'foliage',t)
 }
}
function bench(k:Kit,q:Kit,center:XZ,tangent:number,width=2.232){
 const side=Math.cos(tangent)*width*.5,along=Math.sin(tangent)*width*.5
 // Boards are level; the two cast legs are fitted independently to the slope.
 const f=k.face([center[0]-side,center[1]-along],[center[0]+side,center[1]+along])
 const y=f.h(width*.5)+.024
 const wood=0x354037
 for(let i=0;i<4;i++)f.trim(y+.454+.012*(i-2)**2,-.21+i*.131,.045,.12,wood)
 for(let i=0;i<3;i++)f.trim(y+.614+i*.164,-.247-i*.023,.144,.046,i===2?0x38463b:wood)
 for(const x of [.207,width-.207]){
  const py=f.h(x)-.07
  for(const sign of [-1,1]){
   const a=f.at(x,py,.163*sign),b=f.at(x,y+.448,.093*sign)
   q.beam(a,b,.053,iron,'metal','box',.063)
   f.box(x,py+.072,sign*.164,.151,.082,.13,iron,'metal')
  }
  f.box(x,y+.42,.016,.068,.066,.564,iron,'metal')
  q.beam(f.at(x,y+.428,-.243),f.at(x,y+1.016,-.342),.056,green,'metal','box')
  q.beam(f.at(x,y+.69,.146),f.at(x,y+.713,-.266),.056,green,'metal','box')
  q.beam(f.at(x,y+.68,.146),f.at(x,y+.489,.206),.051,iron,'metal','box')
  if(!touch)for(let j=0;j<=2;j++)f.box(x,y+.621+j*.162,-.222-j*.023,.026,.029,.015,0xa19d8b,'metal')
 }
}
function periodLamp(k:Kit,q:Kit,u:number,v:number){
 const [x,z]=park(u,v),y=k.terrain.at(x,z)
 k.pole(x,y-.092,z,.239,.614,green,'metal')
 k.pole(x,y+.471,z,.144,.753,green,'metal')
 k.pole(x,y+.944,z,.095,2.29,green,'metal')
 for(const [h,d,r] of [[.15,.247,.101],[.44,.268,.063],[1.127,.179,.074],[3.057,.212,.139],[3.151,.404,.059],[3.66,.442,.078]]){
  k.pole(x,y+h,z,d,r,green,'metal')
 }
 k.put('frustum',x,y+3.429,z,.389,.522,.389,0xddc69b,'dusk')
 for(let i=0;i<5;i++){
  const t=tau*i/5
  q.beam([x+.215*sin(t),y+3.74,z+.215*cos(t)],[x+.195*sin(t),y+3.161,z+.195*cos(t)],.026,iron,'metal','box')
 }
 k.put('cone',x,y+3.87,z,.465,.313,.465,0x253b32,'metal')
 k.pole(x,y+3.99,z,.048,.128,green,'metal')
}
function grille(k:Kit,q:Kit,s:Skin,a:XZ,b:XZ,h=1.189,spacing=3.336){
 const f=k.face(a,b)
 if(f.l<.21)return
 const n=Math.ceil(f.l/spacing)
 for(let i=0;i<n;i++){
  const x=f.l*i/n,u=f.l*(i+1)/n
  const start=f.h(x),end=f.h(u)
  f.box(x,start+h*.5,.011,.077,h+.111,.085,green,'metal')
  q.put('hedge',...f.at(x,start+h+.06,0),.09,.106,.093,0x283c32,'metal')
  const thick=h<.89?.027:.038
  for(const y of [.143,h-.108]){
   k.beam(f.at(x,start+y,0),f.at(u,end+y,0),thick,iron,'metal','box',thick+.012)
  }
  const count=Math.max(2,Math.round((u-x)/(touch?.192:.136)))
  for(let j=1;j<count;j++){
   const v=mix(x,u,j/count)
   const y=mix(start,end,j/count),r=h<.89?.011:.015
   const p=(u:number,z:number,d:number)=>f.at(v+u,y+z,d)
   const t=h<.89?.079:.052
   s.quad(p(-r,t,0),p(r,t,0),p(r,h-.031,0),p(-r,h-.031,0),iron)
   if(!touch)s.quad(p(0,t,-r),p(0,t,r),p(0,h-.031,r),p(0,h-.031,-r),0x293933)
   if(!touch||j%2===0)s.tri(p(-r*2,h-.051,0),p(r*2,h-.051,0),p(0,h+.024,0),iron)
  }
 }
 const foot=f.h(f.l)
 f.box(f.l,foot+h*.5,.011,.068,h+.095,.071,iron,'metal')
}
function parkCourt(k:Kit,q:Kit){
 const stone=new Skin(),ironwork=new Skin()
 const path=plan.outer
 const lawn=[...plan.lawn,plan.lawn[0]]
 border(k,stone,lawn,.139,.119,0xb6b4a5)
 border(k,stone,path,.161,.11,0xadab9f,(a,b)=>{
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
  return (x>41||x< -31.1||Math.abs(z)>11&&x< -23)
 })
 border(k,stone,plan.bed,.501,.182,0xc4bda8)
 border(k,stone,ring(-25.18,.66,1.18,1.18,24),.165,.133,dust)
 // Posts and chains along the oval, with the chain dipping between posts.
 for(let j=0;j<120;j+=3){
  const a=inPark(lawn[j]),b=inPark(lawn[j+3])
  const f=k.face(a,b)
  const y=f.h(0),y2=f.h(f.l)
  f.tube(0,y+.106,0,.066,.624,iron,'metal','rod')
  f.tube(0,y+.667,0,.109,.088,green,'metal','rod')
  q.put('hedge',...f.at(0,y+.793,0),.099,.131,.101,iron,'metal')
  if(!touch)f.tube(0,y+.088,0,.122,.118,iron,'metal','rod')
  const a0=(t:number)=>f.at(f.l*t,mix(y,y2,t)+.645-.333*(1.-Math.pow(t*2-1,2)),0)
  const n=touch?4:7
  for(let i=0;i<n;i++)k.beam(a0(i/n),a0((i+1)/n),.017,iron,'metal','box',.022)
 }
 const center=ring(.115,.02,6.264,2.837,24)
 for(let i=0;i<center.length-1;i++)grille(k,q,ironwork,inPark(center[i]),inPark(center[i+1]),.583,2.656)
 planted(k,q,.115,.02,6.08,2.665,560)
 planted(k,q,30.556,-.109,2.416,2.195,177)
 planted(k,q,-25.18,.66,1.041,1.05,22)
 // Seating follows the arc of the mapped public walk. Leave the pavement
 // free near address approaches and at each existing park tree.
 const pose=(u:number,v:number,a:number,w=2.254)=>{
  const place=park(u,v),theta=pi/8+a
  const pad=(i:number,d:number):V=>{
   const x=place[0]+i*cos(theta)-d*sin(theta),z=place[1]+i*sin(theta)+d*cos(theta)
   return [x,patchground(k.terrain,x,z)+.022,z]
  }
  const r=w*.5+.088
  for(let j=0;j<3;j++){
   const lo=mix(-r,r,j/3),hi=mix(-r,r,(j+1)/3)
   stone.quad(pad(lo,-.473),pad(hi,-.473),pad(hi,.594),pad(lo,.594),j%2?0x958577:0x9d8f7f,4)
  }
  bench(k,q,place,theta,w)
 }
 for(const [u,v,t] of [
  [-17.54,-5.07,-.711],[-14.843,-7.193,-.61],[-11.84,-8.746,-.475],[-8.251,-10.208,-.291],
  [-4.347,-11.16,-.133],[-1.026,-11.471,-.021],[2.448,-11.327,.071],[6.053,-10.844,.223],
  [9.427,-9.897,.321],[12.522,-8.631,.441],[15.421,-6.797,.641],[17.877,-4.981,.681],
  [-17.037,6.133,pi+.634],[-14.136,7.894,pi+.445],[-9.873,10.131,pi+.348],
  [-5.571,11.362,pi+.187],[2.794,11.734,pi-.07],[6.419,11.009,pi-.204],
  [9.641,9.931,pi-.361],[12.826,8.583,pi-.44],[16.04,6.645,pi-.581],
  [25.889,-10.238,-.561],[36.536,-7.278,1.089],[36.928,6.883,pi-.921],[24.293,7.873,pi+.923]
 ])pose(u,v,t)
 // The low city fence is set inboard of the property line. Gate piers
 // mark the mapped entrances on Congress, Clinton and Verandah Place.
 const gate=(u:number,v:number)=>{
  const [x,z]=park(u,v),y=k.terrain.at(x,z)
  for(const [dy,w,h,tint] of [[.72,.425,1.543,0xafa99b],[.163,.49,.416,shade],[1.447,.489,.141,dust],[1.539,.562,.087,0x8c8a7f]]){
   k.box(x,y+dy,z,w,h,w,tint,-pi/8)
  }
  k.put('cone',x,y+1.667,z,.733,.198,.733,dust,'matte',-pi/8)
 }
 const line=(a:number,b:number,c:number,d:number)=>grille(k,q,ironwork,park(a,b),park(c,d),1.119,3.539)
 line(-48.23,-11.729,-28.482,-12.578)
 line(-24.49,-12.736,41.113,-15.194)
 line(41.113,-15.194,41.601,-4.61)
 line(41.795,4.571,42.143,14.784)
 line(42.143,14.784,-23.719,13.418)
 line(-27.449,13.299,-47.998,13.242)
 line(-47.998,13.242,-48.23,-11.729)
 for(const [u,v] of [[-28.482,-12.578],[-24.49,-12.736],[41.601,-4.61],[41.795,4.571],[-23.719,13.418],[-27.449,13.299]])gate(u,v)
 for(const [u,v] of [[-22.514,-5.242],[-17.742,8.636],[10.827,-11.379],[22.811,6.092],[34.482,-10.426],[-31.537,6.46]])periodLamp(k,q,u,v)
 for(const [u,v] of [[-22.596,10.728],[22.302,-5.267],[39.51,4.512],[-28.236,-10.714]]){
  const [x,z]=park(u,v),y=k.terrain.at(x,z)
  k.pole(x,y-.063,z,.542,.79,0x555d58,'metal','rod')
  k.pole(x,y+.701,z,.589,.127,iron,'metal','rod')
  k.pole(x,y+.803,z,.447,.03,0x111918,'matte','rod')
 }
 stone.flush(k,'Cobble Hill · stone curbs',true)
 ironwork.flush(q,'Cobble Hill · pickets')
}

// The ten adjoining stable fronts are measured separately. The public survey
// supplies party-wall positions and cornice elevations. The window schedules
// approximate the photographed arrangement and keep the lane's low thresholds.
function verandah(k:Kit,q:Kit,rows:Block[]){
 const s=new Skin()
 const tint=[
  [0x935446,0x272d2b,0xb89e85,0x263c35,3],
  [0xbe7763,0x373a33,0xb7a48c,0x354138,4],
  [0xa6664c,0x17342c,0xcdbfa4,0x123b30,4],
  [0x994a39,0xddd7c7,0xc6b197,0x172536,3],
  [0xad6b58,0x22272a,0xb5a28e,0x2f3734,4],
  [0xae7058,0x2d3833,0xc6bbaa,0x24332f,4],
  [0xd0c5ac,0x263129,0xa5907f,0x23372b,3],
  [0xa4503a,0xc6c2b5,0xbba58f,0x254540,3],
  [0x974638,0x343636,0xbaa990,0x283637,4],
  [0xbb7059,0x2c3035,0xc6b498,0x233335,2]
 ]
 for(const [i,[bin,number,ax,az,bx,bz]] of plan.mews.entries()){
  const b=rows.find(r=>r[0]===bin&&r[9])
  if(!b)continue
  const [brick,trim,stone,door,n]=tint[i]
  const f=k.face([ax,az],[bx,bz]),fine=q.face([ax,az],[bx,bz]),w=f.l
  const y=f.h(w*.5),top=b[3],height=top-y
  const rng=random(bin)
  const plane=(x:number,low:number,d:number,width:number,h:number,c:number,mode=0)=>{
   const a=x-width*.5,t=x+width*.5
   s.quad(f.at(a,low,d),f.at(t,low,d),f.at(t,low+h,d),f.at(a,low+h,d),c,mode)
  }
  const edge=(x:number,low:number,d:number,w:number,h:number,c:number)=>{
   const u=x-.5*w
   plane(u+.025,low,d,.05,h,c);plane(u+w-.025,low,d,.05,h,c)
   plane(x,low,d,w,.053,c);plane(x,low+h-.053,d,w,.053,c)
  }
  const sill=(x:number,low:number,d:number,len:number,color:number)=>{
   f.box(x,low,d,len,.094,.176,color)
   plane(x,low-.114,d+.014,len,.073,0x574033)
  }
  const sash=(x:number,low:number,width:number,h:number,flowers=false)=>{
   plane(x,low-.041,.057,width+.113,h+.096,0x342d27)
   f.box(x,low+h*.5,.064,width-.034,h-.059,.036,[0x303637,0x293334,0x273133,0x444644][Math.floor(rng()*4)],'glass')
   edge(x,low,.094,width,h,trim)
   plane(x,low+h*.47,.104,width,.064,trim)
   if(number!==34&&number!==38){
    for(let j=1;j<3;j++)plane(x+(j/3-.5)*width,low,.097,.024,h,trim)
    for(let j=1;j<4;j+=2)plane(x,low+h*j/4,.099,width,.019,trim)
   }
   sill(x,low-.035,.117,width+.117,stone)
   f.box(x,low+h+.086,.093,width+.201,.181,.143,stone)
   if(flowers){
    fine.box(x,low-.109,.242,width*.947,.239,.34,0x3f3328)
    fine.box(x,low-.017,.425,width,.033,.043,iron,'metal')
    for(let j=0;j<5;j++){
     const a=x+width*(j-2)*.186
     q.put('hedge',...fine.at(a,low+.019+rng()*.073,.29),.286,.278,.262,j%2?0x495331:0x45432b,'foliage',rng()*pi)
    }
   }
  }
  const opening=(x:number,width:number,carriage:boolean)=>{
   const grade=f.h(x),base=grade+.057
   const full=height*(carriage?.338:.31)
   const leaf=carriage?full*.723:full*.823
   const frame=carriage?.082:.064
   const dark=carriage?0x182a23:0x131b1b
   plane(x,grade-.23,.051,width+.097,full+.344,0x322923)
   f.box(x,base+leaf*.5,.081,width-.062,leaf,.069,door)
   f.box(x,base+full+.105,.107,width+.273,.193,.143,stone)
   f.box(x,base+(full+leaf)*.5,.076,width-.086,full-leaf-.052,.051,0x2b3433,'glass')
   for(const d of [-1,1]){
    const u=x+d*(width-frame)*.5
    f.box(u,base+full/2,.108,frame,full,.11,trim)
    if(carriage)f.box(x+d*width*.5,grade+.768,.108,.068,1.513,.166,stone)
   }
   for(const h of [leaf,full])plane(x,base+h-.037,.146,width,.074,trim)
   if(carriage){
    plane(x,base,.155,.063,full,trim)
    for(const sign of [-1,1]){
     const cx=x+sign*width*.25,bay=width*.5-.132
     edge(cx,base+.109,.121,bay,leaf-.197,dark)
     for(const line of [-1,1]){
      const a=f.at(cx+line*(bay*.5-.061),base+.168,.146)
      const b=f.at(cx-line*(bay*.5-.061),base+leaf-.139,.146)
      q.beam(a,b,.044,door,'matte','box',.075)
     }
     for(let j=-1;j<=1;j++){
      plane(cx+j*bay*.25,base+leaf,.151,.029,full-leaf,trim)
      plane(cx+j*bay*.25,base+.115,.126,.013,leaf-.223,dark)
     }
     plane(cx,base+(leaf+full)/2,.154,bay,.034,trim)
    }
   }else{
    for(let j=0;j<2;j++)for(const side of [-1,1]){
     const h=leaf*(j?.546:.273),u=x+width*.197*side
     edge(u,base+leaf*(j?.381:.064),.126,width*.343,h,dark)
    }
    const lamp=x+width*.5+.173
    fine.box(lamp,base+1.94,.183,.125,.24,.16,0xddc69b,'dusk')
    for(const h of [-.137,.137])fine.box(lamp,base+1.94+h,.183,.163,.039,.19,iron,'metal')
    fine.box(x+.282,base+1.03,.165,.036,.122,.063,brass,'metal')
    fine.box(x,base+.788,.147,.238,.051,.047,brass,'metal')
   }
   f.box(x,grade+.016,.191,width+.123,.113,.397,stone)
  }
  plane(w/2,y-.758,.037,w,height+.754,brick,2)
  const cornice=number===26?0x9b8b70:number===28?0x66362a:trim
  f.trim(top-.18,.162,.311,.357,cornice)
  f.trim(top-.046,.251,.098,.532,number===26?buff:lead)
  f.trim(top-.381,.111,.089,.243,cornice)
  if(!touch)for(let j=0;j<Math.floor(w/.277);j++)fine.box(.155+j*.277,top-.32,.218,.089,.144,.17,cornice)
  if(i<9&&i%2===0)fine.tube(.078,y-.13,.145,.085,height-.282,lead,'metal','rod')
  const bays=number===26?[.145,.349,.556,.816].map(t=>t*w):
   Array.from({length:n},(_,j)=>(j+.5)*w/n)
  const width=Math.min(w/n*.565,number===26?.925:1.063)
  for(const j of [1,2]){
   const low=y+height*(j===1?.465:.752),h=height*(j===1?.171:.14)
   for(const [index,x] of bays.entries()){
    sash(x,low,width,h,j===1&&(number===28||number===36&&index!==1))
   }
  }
  const hasBarn=[22,26,30,32,38].includes(number)
  if(hasBarn)opening(w*.246,Math.min(2.715,w*.344),true)
  const entry=hasBarn?bays[n-1]:bays[0]
  opening(entry,.977,false)
  for(const [j,x] of bays.entries()){
   if(x===entry||hasBarn&&j<2)continue
   sash(x,y+height*.118,width,height*.179,(i+j)%3===1||number===26||number===28)
  }
  // Slim pavement across the fronts. Grade the paving separately so the two
  // ends of the lane meet the sidewalk without floating door thresholds.
  for(let j=0;j<4;j++){
   const corner=(t:number,d:number)=>f.at(w*t,f.h(w*t,d)+.039,d)
   s.quad(corner(j/4,0),corner((j+1)/4,0),corner((j+1)/4,1.053),corner(j/4,1.053),j%2?0xb3afa4:0xbab7ad)
  }
 }
 s.flush(k,'Verandah Place · stable fronts')
}

// Western end. The usable 2025 photographs show a climbing frame, yellow
// spiral and dolphin. Retain those observations until a dated as-built
// photograph confirms the replacement advertised by the park volunteers.
function playground(k:Kit,q:Kit,rows:Block[]){
 const s=new Skin()
 const underfoot=(a:number,b:number,dy:number):V=>{
  const [x,z]=park(a,b)
  return [x,patchground(k.terrain,x,z)+dy,z]
 }
 const ground=(a:number,b:number,c:number,d:number,tone:number,h=.045)=>{
  const n=Math.ceil((c-a)/.89),m=Math.ceil((d-b)/.89)
  const at=(i:number,j:number)=>underfoot(mix(a,c,i/n),mix(b,d,j/m),h)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   s.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),tone,4)
  }
 }
 ground(-27.59,11.503,-23.476,13.846,0xb5b0a2,.036)
 const disc=(u:number,v:number,r:number,dy:number,col:number)=>{
  const n=touch?22:32
  const pt=(i:number,f:number)=>underfoot(u+cos(tau*i/n)*r*f,v+sin(tau*i/n)*r*f,dy)
  for(let i=0;i<n;i++){
   s.tri(pt(0,0),pt(i,.49),pt(i+1,.49),col,4)
   s.quad(pt(i,.49),pt(i,1),pt(i+1,1),pt(i+1,.49),col,4)
  }
 }
 // The adjacent gable is a brick party wall, visible above the hedge.
 const back=rows.find(r=>r[0]===3003265&&r[9])
 if(back){
  const f=k.face(park(-50.682,-11.221),park(-50.103,2.744))
  const a=(t:number,y:number)=>f.at(t,y,-.084)
  s.quad(a(0,8.51),a(f.l,8.51),a(f.l,back[3]),a(0,back[3]),0x9e684d,2)
  f.trim(back[3]-.12,-.044,.257,.247,0x715648)
 }
 for(const [u,v,t] of [[-45.783,-3.53,-1.039],[-46.183,.386,-1.571],[-45.581,3.869,-2.004],
  [-42.539,-7.713,-.363],[-41.88,8.651,pi+.376],[-35.518,8.332,pi-.446]]){
  bench(k,q,park(u,v),pi/8+t,2.03)
 }
 for(let j=0;j<18;j++){
  const [x,z]=park(-47.717+j*.026,-9.97+j*1.185)
  k.put('hedge',x,k.terrain.at(x,z)+.507,z,1.791,1.384+j%4*.143,1.635,j%2?0x3b492f:0x4a5232,'foliage',j*.97)
 }
 const u=-43.17,v=-.453
 disc(u,v,2.411,.081,0xdcc39b)
 border(k,s,ring(u,v,2.482,2.482,touch?24:36),.261,.291,0xb3a18b)
 const center=underfoot(u,v,.079)
 const bronze=0x797969
 // Loft horizontal rings normal to the spine of the bronze dolphin.
 const dolphin=(a:number,b:number,d:number):V=>{
  const [x,z]=park(u+d,v-a)
  return [x,center[1]+b,z]
 }
 const spine=[[-.876,.743,.019],[-.731,.763,.076],[-.647,.793,.099],
  [-.54,.816,.174],[-.433,.772,.213],[-.321,.639,.192],[-.211,.409,.194],
  [-.141,.244,.218],[.015,.187,.212],[.211,.259,.191],[.527,.545,.127],
  [.768,.894,.067],[.828,1.091,.046],[.824,1.188,.021]]
 const m=touch?10:14
 const vertex=(j:number,i:number)=>{
  const prev=spine[Math.max(j-1,0)],next=spine[Math.min(j+1,spine.length-1)]
  const t=Math.atan2(next[1]-prev[1],next[0]-prev[0])
  const [x,y,r]=spine[j],a=cos(tau*i/m)*r
  return dolphin(x-sin(t)*a,y+cos(t)*a,sin(tau*i/m)*r)
 }
 for(let j=0;j<spine.length-1;j++)for(let i=0;i<m;i++)s.quad(vertex(j,i),vertex(j+1,i),vertex(j+1,i+1),vertex(j,i+1),bronze)
 for(const sign of [-1,1]){
  const fin=sign*.311
  s.tri(dolphin(.771,.929,0),dolphin(.857,1.202,fin),dolphin(.831,1.177,0),bronze)
  s.tri(dolphin(-.359,.566,sign*.14),dolphin(-.446,.073,sign*.349),dolphin(-.218,.361,sign*.109),0x57594c)
  q.put('hedge',...dolphin(-.55,.838,.171*sign),.038,.037,.023,iron,'metal')
 }
 const gold=0xe0b136,bracket=0x1e252b
 const sx=-38.43,sz=4.478
 disc(sx,sz,2.369,.052,0x8f5950)
 const y=underfoot(sx,sz,0)[1]
 const spider=(a:number,b:number,d:number):V=>{
  const [x,z]=park(sx+a,sz+d)
  return [x,y+b,z]
 }
 k.put('crown',...spider(0,.721,0),1.175,.117,1.19,bracket,'metal')
 for(let j=0;j<4;j++){
  const t=j*pi*.5+.527
  const leg=(r:number,h:number,a:number)=>spider(cos(t)*r+sin(t)*a,h,sin(t)*r-cos(t)*a)
  for(const side of [-1,1]){
   const series=[leg(1.69,-.053,side*.372),leg(.86,1.424,side*.372),leg(.718,1.53,side*.372),leg(.599,1.542,side*.372),leg(.331,1.328,side*.372),leg(.317,.763,side*.372)]
   for(let j=0;j<series.length-1;j++)q.beam(series[j],series[j+1],.041,gold,'matte',touch?'box':'rod')
  }
  for(let j=1;j<=5;j++)q.beam(leg(1.69-.161*j,.277*j,.38),leg(1.69-.161*j,.277*j,-.38),.035,gold,'matte',touch?'box':'rod')
 }
 k.pole(...spider(0,-.027,0),.171,.711,bracket,'metal')
 const mx=-39.13,mz=-5.38
 disc(mx,mz,2.297,.051,0x87594f)
 const gy=underfoot(mx,mz,0)[1]
 const stair=(u:number,h:number,v:number):V=>{
  const [x,z]=park(mx+u,mz+v)
  return [x,gy+h,z]
 }
 const platform=k.face(park(mx+.43,mz-.5),park(mx+.43,mz+.5))
 platform.box(.5,gy+1.135,0,1.032,.084,.941,bracket,'metal')
 for(const d of [-.386,.384]){
  for(const u of [.051,.868])k.pole(...stair(u,-.08,d),.095,2.382,bracket,'metal')
  q.beam(stair(1.761,.083,d),stair(.866,1.122,d),.067,bracket,'metal','box')
  q.beam(stair(1.781,.847,d),stair(.866,1.817,d),.052,gold,'matte')
  q.beam(stair(1.781,.028,d),stair(1.781,.874,d),.051,gold,'matte')
  for(const h of [1.467,1.865,2.199])q.beam(stair(.051,h,d),stair(.844,h,d),.041,gold,'matte')
 }
 for(let i=0;i<5;i++)platform.box(.5,gy+.239+i*.196,-1.243+.184*i,.796,.059,.207,slate,'metal')
 // Double edges follow the molded curve, ending in a short flat runout.
 const step=(t:number,r:number,h:number)=>{
  const a=t*3.636
  return stair(.056-r*sin(a),1.179-.922*(.5-.5*cos(t*pi))+h,.508-r*cos(a))
 }
 const n=touch?13:19
 for(let j=0;j<n;j++){
  const a=j/n,b=(j+1)/n
  s.quad(step(a,.164,0),step(a,.852,0),step(b,.852,0),step(b,.164,0),0xe8ad27)
  for(const r of [.164,.852]){
   s.quad(step(a,r,-.062),step(a,r,.208),step(b,r,.208),step(b,r,-.062),gold)
   if(!touch)k.beam(step(a,r,.208),step(b,r,.208),.051,0xe5b02c,'matte','box')
  }
 }
 s.flush(k,'Cobble Hill · west court, slide and sandpit')
}
