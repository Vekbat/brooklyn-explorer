import * as T from 'three'
import type {Finishes,V,XZ} from './kit'
import {common,un} from './light'
import {clamp,touch,type Streets} from './data'
import {passengerPose} from './rides'
import {shuttleLoop} from './yardAccess'
import path from '../data/buses.json'

// +X is forward, +Z is the curb side. Lengths in metres.
const front=3.84,rear=-3.367,door=5.16,exit=-1.375,hub=.499
const [ax,az]=path.axis,[ox,oz]=path.origin
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
const radius=touch?149:196
const [startBend,endBend,bend]=path.westward
const smooth=T.MathUtils.smoothstep
const carbon=0x161c22,black=0x111417,chrome=0xbcc2c4,cream=0xf9f6ee,
 navy=0x143577,orange=0xffab21,steel=0x667280
const enamel=1,metal=2,lamp=3,stopLamp=4,display=5,number=6,pane=7

// A tiny bitmap alphabet keeps the destination readable at a distance and gives it
// discrete amber diodes at a stop, independent of the fonts on a phone.
const glyphs:Record<string,number[]>={
 ' ':[0,0,0,0,0,0,0],A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],
 C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],J:[7,2,2,2,2,18,12],
 K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],N:[17,25,25,21,19,19,17],
 O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],T:[31,4,4,4,4,4,4],
 W:[17,17,17,21,21,21,10],Y:[17,17,10,4,4,4,4],'2':[14,17,1,2,4,8,31],'5':[31,16,16,30,1,17,14]
}
function sign(west:boolean,shuttle=false){
 const canvas=document.createElement('canvas')
 canvas.width=640;canvas.height=80
 const c=canvas.getContext('2d')!
 c.fillStyle='#10151b';c.fillRect(0,0,640,80)
 function write(text:string,start:number,size:number){
  for(const char of text){
   for(let i=0;i<5;i++)for(let j=0;j<7;j++){
    if((glyphs[char][j]&(16>>i))===0)continue
    for(let a=0;a<size;a++)for(let b=0;b<2;b++){
     c.fillStyle='#ff9622';c.beginPath();c.arc((start+i*size+a+.5)*5,(1.5+2*j+b)*5,2.29,0,Math.PI*2);c.fill()
     c.fillStyle='#fff7ba';c.fillRect((start+i*size+a+.3)*5,(1.3+2*j+b)*5,2,2)
    }
   }
   start+=size*6
  }
 }
 write(shuttle?'NY':west?'B52':'B25',3,2)
 write(shuttle?'YARD LOOP':west?'DOWNTOWN BKLYN':'BROADWAY JCT',west?42:48,1)
 const t=new T.CanvasTexture(canvas)
 t.anisotropy=4
 return t
}

const vert=/*glsl*/`
 attribute vec3 tint;
 attribute vec2 detail;
 uniform float spin;
 uniform float opening;
 varying vec3 wp,wn,base,local;
 varying vec2 st;
 varying float coat;
 void main(){
  vec3 p=position,n=normal;
  if(detail.y>0.5&&detail.y<2.5){
    // Turn tread, rim, centre cap, and nuts on the same axle.
    float x=detail.y<1.5?3.84:-3.367;
    mat2 rotation=mat2(cos(spin),-sin(spin),sin(spin),cos(spin));
    p.xy=rotation*(p.xy-vec2(x,.499))+vec2(x,.499);
    n.xy=rotation*n.xy;
  }else if(detail.y>2.5){
    // Pivot the two leaves into the stairwell. The outside envelope never grows.
    float side=mod(detail.y,2.)>.5?1.:-1.;
    float pivot=detail.y<4.5?5.16+side*.567:-1.375+side*.567;
    float a=side*opening*1.49;
    mat2 swing=mat2(cos(a),sin(a),-sin(a),cos(a));
    p.xz=swing*(p.xz-vec2(pivot,1.251))+vec2(pivot,1.251);
    n.xz=swing*n.xz;
  }
  local=p;st=uv;base=tint;coat=detail.x;
  wp=(modelMatrix*vec4(p,1.)).xyz;
  wn=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const frag=common+/*glsl*/`
 uniform samplerCube envTex;
 uniform sampler2D board;
 uniform vec3 probeCenter;
 uniform float reflectOn,braking,fade,west,riding;
 varying vec3 wp,wn,base,local;
 varying vec2 st;
 varying float coat;
 vec3 paint(vec3 p){
  float x=p.x,y=p.y;
  if(west>1.5){
   // Yard fleet: deep marine hull, ivory upper body, brass waterline
   // and a pair of forward-raked recognition stripes over the rear axle.
   float aa=max(.004,fwidth(y));
   vec3 gold=vec3(1.,.69,.22),teal=vec3(.035,.46,.44);
   vec3 c=mix(vec3(.066,.176,.224),teal,smoothstep(.45-aa,.45+aa,y));
   c=mix(c,vec3(.96,.93,.84),smoothstep(1.08-aa,1.08+aa,y));
   c=mix(c,gold,1.-smoothstep(.044-aa,.044+aa,abs(y-1.01)));
   if(abs(p.z)>1.2){
    float rake=abs(x+4.69-.68*y);
    float w=max(.01,fwidth(rake));
    c=mix(c,gold,1.-smoothstep(.125-w,.125+w,abs(rake-.26)));
   }
   return c;
  }
  if(west<.5){
   float edge=max(.004,fwidth(y));
   float band=1.-smoothstep(.134-edge,.134+edge,abs(y-.975));
   return mix(vec3(.965,.965,.945),vec3(.045,.387,.708),band);
  }
  vec3 c=vec3(.063,.172,.399);
  vec3 gold=vec3(1.,.755,.074);
  if(x<-5.928||x>5.925)c=gold;
  if(abs(p.z)>1.22){
   // Swept waist stripe with thin pale-blue pinstripes either side of the axles.
   float q=smoothstep(-3.85,4.84,x);
   float d=y-(.385+2.38*q-.345*smoothstep(3.,6.,x));
   float s=max(.008,fwidth(d)*.65);
   c=mix(c,vec3(.095,.526,.854),1.-smoothstep(.053-s,.053+s,abs(d+.273)));
   c=mix(c,vec3(.925,.937,.92),1.-smoothstep(.033-s,.033+s,abs(d+.181)));
   c=mix(c,gold,1.-smoothstep(.111-s,.111+s,abs(d)));
   float u=x<0.?x+2.31:x-1.2;
   float a=y-.052*u*u-(x<0.?0.:.15);
   float f=abs(fract(a*5.5)-.5),af=fwidth(a)*5.5;
   float ink=mix(1.-smoothstep(.08-af,.08+af,f),.16,smoothstep(.34,.67,af));
   c=mix(c,x<0.?gold:vec3(.207,.67,.945),ink*smoothstep(1.6,5.4,abs(x))*(1.-smoothstep(.72,1.2,a)));
  }
  return c;
 }
 void main(){
  if(probe>.5)discard;
  if(fade<.999&&hash(floor(gl_FragCoord.xy))>fade)discard;
  vec3 n=normalize(wn),eye=normalize(cameraPosition-wp);
  if(dot(eye,n)<0.)n=-n;
  vec3 r=reflect(-eye,n);
  float v=visibility(wp,n);
  float f=pow(1.-sat(dot(eye,n)),3.);
  float glint=pow(sat(dot(r,sun)),108.)*v*daylight;
  float ao=.97-.32*(1.-smoothstep(.16,1.08,local.y));
  float opacity=1.;
  vec3 c;
  if(coat<2.5){
   vec3 body=coat>.5&&coat<1.5?paint(local):base;
   if(coat>.5&&coat<1.5){
    // Winter wheel spray accumulates on the rocker panels and along access seams.
    float tire=min(abs(local.x+3.367),abs(local.x-3.84));
    float grime=(1.-smoothstep(.20,.72,local.y))*(.57+.41*(1.-smoothstep(.62,1.62,tire)));
    if(grime>0.&&length(cameraPosition-wp)<34.){
     float speck=valueNoise(local.xy*vec2(65.,132.)+local.z);
     body=mix(body,vec3(.378,.337,.28),grime*(.147+.264*speck));
    }
   }
   c=illuminate(body,wp,n,ao,v);
   if(coat>.5)c+=glint*.45+.068*f+.031*max(0.,r.y);
   if(coat>1.5&&local.y<.84)c*=.856+.152*sat(.5+1.1*r.y);
   if(coat>1.5)c+=glint*.4+f*.14;
  }else if(coat<4.5)c=base*(coat<3.5?1.21:.58+.84*braking);
  else if(coat<6.5){
   vec2 uv=vec2(st.x*(coat<5.5?1.:.315),st.y);
   vec3 led=texture2D(board,uv).rgb;
   c=led*vec3(1.5,1.29,1.07)+vec3(.012,.014,.018);
  }else{
   vec3 sky=skyColor(r)*(.33+.67*smoothstep(-.24,.22,r.y));
   if(reflectOn>.5&&probe<.5){
     vec3 loc=wp-probeCenter;
     sky=mix(sky,textureCube(envTex,normalize(r+loc/max(38.,length(loc)*1.6))).rgb,1.-smoothstep(145.,380.,length(loc)));
   }
   c=mix(base,sky*vec3(.73,.866,.935),.46+f*.49)+vec3(1.,.96,.86)*glint;
   opacity=mix(.703+f*.258,.086+f*.21,riding);
   c*=.828+.165*smoothstep(1.16,1.88,local.y);
  }
  gl_FragColor=vec4(finish(c,wp),opacity);
 }`

// The coach, moving parts and lettering share one opaque draw. All glass is
// separate so it is possible to see the handrails, seats and driver through it.
class Surface {
 position:number[]=[];normal:number[]=[];color:number[]=[];uv:number[]=[];kind:number[]=[];index:number[]=[]
 quad(a:V,b:V,c:V,d:V,tint:number,coat:number,part:number){
  const first=this.position.length/3
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],p=d[0]-a[0],q=d[1]-a[1],r=d[2]-a[2]
  const x=v*r-w*q,y=w*p-u*r,z=u*q-v*p,l=Math.hypot(x,y,z)||1
  for(const vertex of [a,b,c,d]){
   this.position.push(...vertex);this.normal.push(x/l,y/l,z/l)
   this.color.push(tint>>16,(tint>>8)&255,tint&255)
   this.kind.push(coat,part)
  }
  this.uv.push(0,0,1,0,1,1,0,1)
  this.index.push(first,first+1,first+2,first,first+2,first+3)
 }
 geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.position,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.normal,3))
  g.setAttribute('tint',new T.Uint8BufferAttribute(this.color,3,true))
  g.setAttribute('detail',new T.Uint8BufferAttribute(this.kind,2))
  g.setAttribute('uv',new T.Uint8BufferAttribute(this.uv,2))
  g.setIndex(this.index)
  return g
 }
}
class Shell {
 solid=new Surface();glass=new Surface();part=0
 quad(a:V,b:V,c:V,d:V,tint:number,k=0){
  const target=k===pane?this.glass:this.solid
  target.quad(a,b,c,d,tint,k,this.part)
 }
 side(x:number,y:number,z:number,w:number,h:number,c:number,k=0){
  this.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],c,k)
 }
 end(x:number,y:number,z:number,w:number,h:number,c:number,k=0){
  const a=x>0?z+w:z,b=x>0?z:z+w
  this.quad([x,y,a],[x,y,b],[x,y+h,b],[x,y+h,a],c,k)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,k=0){
  const u=x+w/2,v=y+h/2,b=z+d/2,a=z-d/2
  x-=w/2;y-=h/2
  this.side(x,y,a,w,h,c,k);this.side(x,y,b,w,h,c,k)
  this.end(x,y,a,d,h,c,k);this.end(u,y,a,d,h,c,k)
  for(const y0 of [y,v])this.quad([x,y0,a],[x,y0,b],[u,y0,b],[u,y0,a],c,k)
 }
 bar(a:V,b:V,width:number,c:number,k=0){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const r=new T.Vector3().crossVectors(axis,Math.abs(axis.y)<.94?Y:Z).normalize().multiplyScalar(width/2)
  const t=new T.Vector3().crossVectors(axis,r)
  const pt=(p:V,i:number):V=>{
   const l=(i===0||i===3)?1:-1,m=i<2?1:-1
   return [p[0]+r.x*l+t.x*m,p[1]+r.y*l+t.y*m,p[2]+r.z*l+t.z*m]
  }
  for(let i=0;i<4;i++)this.quad(pt(a,i),pt(a,(i+1)%4),pt(b,(i+1)%4),pt(b,i),c,k)
 }
 wheel(x:number,s:number){
  this.part=x===front?1:2
  // Profile from inside shoulder to outside centre, revolved about the axle.
  const ring=(r:number,z:number,r2:number,z2:number,c:number,k:number)=>{
   const point=(a:number,r:number,z:number):V=>[x+Math.cos(a)*r,hub+Math.sin(a)*r,s*z]
   for(let i=0;i<32;i++){
    const a=i*Math.PI/16,b=(i+1)*Math.PI/16
    this.quad(point(a,r,z),point(b,r,z),point(b,r2,z2),point(a,r2,z2),c,k)
   }
  }
  ring(.362,.88,.478,.91,black,0)
  ring(.478,.91,hub,.935,0x212327,0)
  ring(hub,.935,hub,1.185,0x25282a,0)
  ring(hub,1.185,.476,1.215,0x1d2024,0)
  ring(.476,1.215,.421,1.235,0x292b2e,0)
  ring(.421,1.235,.354,1.239,0x222428,0)
  ring(.354,1.239,.311,1.219,0x25292b,0)
  ring(.311,1.219,.292,1.241,chrome,metal)
  ring(.292,1.241,.275,1.232,0x78818a,metal)
  const face=x===front?1.242:1.10
  ring(.275,1.232,.248,face,x===front?0x333b42:0xa4aab1,metal)
  ring(.248,face,.131,face,x===front?steel:0x91999b,metal)
  ring(.131,face,.11,face+.024,0x60666c,metal)
  ring(.11,face+.024,.093,face+.05,0x4c5459,metal)
  ring(.093,face+.05,.001,face+.05,0x363c42,metal)
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5
   const dot=(r:number,size:number,depth:number,c:number)=>{
    const point=(t:number):V=>[x+r*Math.cos(a)+size*Math.cos(t),hub+r*Math.sin(a)+size*Math.sin(t),s*depth]
    for(let j=0;j<2;j++){
     const u=j*Math.PI
     this.quad(point(u),point(u+Math.PI/3),point(u+2*Math.PI/3),point(u+Math.PI),c)
    }
   }
   dot(.213,.031,face+.003,black);dot(.146,.015,face+.004,chrome)
  }
  this.part=0
 }
 sidewall(s:number){
  const z=1.30*s,left=-5.90,right=5.755
  const skin=(a:number,b:number)=>{
   this.side(a,.279,z,b-a,.943,cream,enamel)
   this.side(a,.252,z,b-a,.036,0x393e44,metal)
   this.side(a,.289,z+.004*s,b-a,.017,steel,metal)
  }
  for(const x of [front,rear]){
   const arch=(a:number,r:number,d:number):V=>[x+Math.cos(a)*r,hub+r*Math.sin(a),s*d]
   for(let i=0;i<18;i++){
    const a=i*Math.PI/18,b=(i+1)*Math.PI/18
    const p=arch(a,.615,1.3),q=arch(b,.615,1.3)
    this.quad(p,q,[q[0],1.222,z],[p[0],1.222,z],cream,enamel)
    this.quad(p,q,arch(b,.572,1.313),arch(a,.572,1.313),0x393f43)
    this.quad(arch(a,.572,1.313),arch(b,.572,1.313),arch(b,.572,.873),arch(a,.572,.873),black)
   }
   for(const d of [-1,1])this.side(x+.594*d-.023,.254,z,.046,.255,carbon)
   this.box(x-.62,.291,s*1.08,.042,.288,.394,carbon)
   this.wheel(x,s)
  }
  skin(left,rear-.615)
  if(s>0){
   skin(rear+.615,exit-.59);skin(exit+.59,front-.615);skin(front+.615,door-.59)
  }else{
   skin(rear+.615,front-.615);skin(front+.615,right)
  }
  const waist=(a:number,b:number)=>{
   this.side(a,1.193,s*1.304,b-a,.029,carbon)
   this.side(a,1.226,s*1.304,b-a,.018,steel,metal)
  }
  const window=(a:number,b:number,board=false)=>{
   const w=b-a
   this.side(a,1.222,z,w,.081,black)
   this.side(a,2.353,z,w,.103,black)
   this.side(a,1.303,z,.043,1.05,black)
   this.side(b-.043,1.303,z,.043,1.05,black)
   this.side(a+.043,1.303,s*1.295,w-.086,.701,0x182732,pane)
   this.side(a+.043,2.004,z,w-.086,.036,carbon)
   this.side(a+.043,2.04,s*1.295,w-.086,.313,0x192933,pane)
   // Pair of silver clips and a narrow aluminium rail under the hopper glass.
   this.side(a+.043,2.011,s*1.303,w-.086,.006,steel,metal)
   for(const i of [.18,.82])this.side(a+w*i-.029,2.026,s*1.304,.058,.020,0xb1b6b9,metal)
   if(board){
    this.box(a+w/2,2.19,1.236,w-.114,.3,.06,black)
    this.side(a+.078,2.08,1.281,w-.156,.221,cream,display)
   }
  }
  this.side(left,1.222,z,.815,1.234,cream,enamel)
  this.side(left+.058,1.37,z+s*.005,.702,.965,carbon)
  for(let i=0;i<17;i++)this.side(left+.071,1.38+i*.056,z+s*.008,.67,.022,0x44505a,metal)
  window(-5.085,-3.55);window(-3.55,exit-.59);window(exit+.59,.883)
  window(.883,2.602);window(2.602,door-.59,s>0)
  if(s<0){
   window(exit-.59,exit+.59);window(door-.59,right);waist(left,right)
  }else{
   waist(left,exit-.59);waist(exit+.59,door-.59)
   for(const x of [door,exit])this.doors(x)
  }
  for(const x of [-5.255,-4.379,-2.39,-.12,1.548,2.977]){
   this.side(x,.323,s*1.303,.009,.86,0x5a6267)
   this.side(x-.143,.498,s*1.305,.08,.032,carbon)
   this.side(x-.14,.518,s*1.308,.072,.012,chrome,metal)
  }
  for(const x of [-5.72,-2.615,2.988,4.481]){
   this.side(x,.735,s*1.306,.104,.055,black)
   this.side(x+.009,.745,s*1.308,.087,.034,x< -5?0xe43827:orange,lamp)
  }
  this.side(left,2.456,z,right-left,.274,cream,enamel)
  this.side(left,2.452,s*1.306,right-left,.027,0x1e272e)
  this.side(left,2.48,s*1.31,right-left,.011,chrome,metal)
  this.quad([left,2.73,z],[right,2.73,z],[right,2.833,s*1.253],[left,2.833,s*1.253],cream,enamel)
  this.quad([left,2.833,s*1.253],[right,2.833,s*1.253],[right,2.90,s*1.14],[left,2.90,s*1.14],cream,enamel)
 }
 doors(x:number){
  for(const s of [-1,1]){
   this.box(x+s*.58,1.361,1.238,.04,2.185,.137,black)
   this.box(x+s*.56,1.348,.641,.026,1.988,.026,orange,metal)
   this.part=(x===door?3:5)+(s===1?0:1)
   const u=x+s*.279
   this.box(u,.385,1.255,.55,.17,.049,carbon)
   this.box(u,2.365,1.255,.55,.182,.049,carbon)
   this.box(u,1.231,1.255,.55,.147,.049,carbon)
   for(const k of [-1,1])this.box(u+k*.244,1.366,1.255,.062,1.82,.049,carbon)
   this.side(u-.215,.461,1.267,.43,.707,0x1c2e37,pane)
   this.side(u-.215,1.3,1.267,.43,.98,0x1c2e37,pane)
   this.box(u,1.046,1.194,.423,.031,.031,orange,metal)
   this.side(u-.25,.331,1.282,.50,.025,chrome,metal)
   this.part=0
  }
  this.box(x,.311,1.05,1.159,.072,.472,steel)
  this.box(x,.352,1.238,1.154,.016,.066,orange)
  this.box(x,2.462,1.191,1.198,.042,.217,black)
 }
 nose(){
  // Each cross-section closes onto the side skin with two progressively steeper cheeks.
  // Keep a swept windscreen and headsign outside the cab, clear of the wipers.
  const bands=[
   [.25,6.12,1.073,1.30],[1.137,6.076,1.073,1.30],[2.42,5.962,1.048,1.30],
   [2.73,5.93,1.048,1.30],[2.833,5.871,1.02,1.253],[2.9,5.755,.994,1.14]]
  for(let j=0;j<bands.length-1;j++){
   const [y,x,w,z]=bands[j],[v,u,d,e]=bands[j+1],k=j===1?pane:j===2?0:enamel
   this.quad([x,y,w],[x,y,-w],[u,v,-d],[u,v,d],j===1?0x19262f:black,k)
   for(const s of [-1,1]){
    const p:V=[x,y,s*w],q:V=[u,v,s*d],r:V=[x-.049,y,s*(z-.071)],t:V=[u-.049,v,s*(e-.071)]
    this.quad(p,q,t,r,j===1?0x1e2c34:black,k)
    this.quad(r,t,[5.755,v,s*e],[5.755,y,s*z],black,j===1||j===2?0:enamel)
   }
  }
  this.quad([5.971,2.446,1.01],[5.971,2.446,-1.01],[5.942,2.712,-1.01],[5.942,2.712,1.01],cream,display)
  this.bar([6.078,1.135,0],[5.966,2.424,0],.052,carbon)
  this.bar([6.067,1.1,-1.09],[6.067,1.1,1.09],.091,black)
  this.bar([5.968,2.42,-1.078],[5.968,2.42,1.078],.045,carbon)
  // Chamfered rubber bumper and the service-panel seams in the lower fascia.
  const edges=[[6.141,.205],[6.218,.244],[6.25,.292],[6.25,.409],[6.212,.464],[6.109,.483]]
  for(let j=0;j<edges.length-1;j++){
   const [x,y]=edges[j],[u,v]=edges[j+1]
   const point=(a:number,h:number,k:number):V=>[a,h,k*1.106]
   this.quad(point(x,y,1),point(x,y,-1),point(u,v,-1),point(u,v,1),j===4?0x42464d:0x22272d,metal)
   for(const k of [-1,1]){
    this.quad(point(x,y,k),[x-.192,y,k*1.265],[u-.192,v,k*1.265],point(u,v,k),0x22272d,metal)
    this.quad([x-.192,y,k*1.265],[5.825,y,k*1.287],[5.825,v,k*1.287],[u-.192,v,k*1.265],0x232830)
   }
  }
  this.box(6.034,.315,0,.184,.205,2.199,carbon)
  for(const s of [-1,1]){
   this.bar([6.117,.48,.603*s],[6.096,.919,.766*s],.011,0x43494d)
   this.bar([6.096,.919,.766*s],[6.097,.919,.445*s],.01,steel)
   this.bar([6.097,.919,.445*s],[6.088,1.055,.36*s],.01,steel)
   this.box(6.11,.639,.466*s,.02,.024,.024,steel,metal)
  }
  this.bar([6.089,1.055,-.36],[6.089,1.055,.36],.011,steel)
  this.box(6.094,.99,-.93,.038,.175,.315,carbon)
  this.box(6.119,.99,-.93,.015,.15,.298,0xe3a023,metal)
  this.end(6.129,1.04,-1.068,.277,.014,0x313e55)
  for(const z of [-1.04,-.82])this.end(6.132,1.013,z,.012,.012,steel)
  for(const s of [-1,1]){
   this.bar([6.127,.984,.58*s],[6.064,1.646,.117*s],.02,black)
   this.bar([6.118,.985,.624*s],[6.066,1.664,.141*s],.012,steel,metal)
   this.bar([6.102,1.386,.144*s],[6.037,1.955,.093*s],.024,carbon)
   this.box(6.133,.973,.601*s,.033,.041,.094,black)
   // Angular composite headlamp with reflector, LED strip and indicator.
   const lens=(x:number,e:number,c:number,k:number)=>{
    this.quad([x,.625+e,s*(.728+e)],[x,.645+e,s*(1.114-e)],[x,.838-e,s*(1.114-e)],[x,.736-e,s*(.778+e)],c,k)
   }
   lens(6.11,0,black,0);lens(6.115,.016,chrome,metal);lens(6.121,.032,0x9cabb9,metal)
   for(let i=0;i<3;i++)this.box(6.126,.693+i*.011,s*(.833+i*.102),.016,.043,.07,cream,lamp)
   this.end(6.116,.527,s*.985-.045,.09,.039,orange,lamp)
   // The driver-side mirror sits lower than the curb mirror.
   const y=s>0?2.117:1.545
   this.bar([5.827,y-.23,1.178*s],[6.119,y-.147,1.415*s],.033,carbon)
   this.bar([6.119,y-.147,1.415*s],[6.131,y+.041,1.433*s],.025,carbon)
   this.box(6.127,y,1.431*s,.079,.281,.161,black)
   this.end(6.081,y-.120,1.431*s-.065,.13,.24,0xa4c8d6,metal)
   this.end(6.17,y-.046,1.431*s-.062,.124,.032,cream)
   this.end(6.17,y-.006,1.431*s-.062,.124,.032,0xc73026)
  }
  for(const z of [-1,-.142,0,.142,1]){
   this.box(5.911,2.775,z,.055,.065,.115,steel,metal)
   this.end(5.942,2.753,z-.048,.096,.042,orange,lamp)
  }
 }
 tail(){
  this.end(-6.12,.252,-1.121,2.242,2.478,cream,enamel)
  for(const s of [-1,1]){
   this.quad([-6.12,.252,1.121*s],[-6.12,2.73,1.121*s],[-5.9,2.73,1.30*s],[-5.9,.252,1.30*s],cream,enamel)
   this.quad([-6.12,2.73,1.121*s],[-5.9,2.9,1.14*s],[-5.9,2.833,1.253*s],[-5.9,2.73,1.30*s],cream,enamel)
   this.bar([-6.134,.348,1.111*s],[-5.979,.348,1.238*s],.172,carbon)
   this.box(-6.128,1.561,.917*s,.016,2.19,.012,steel)
   this.end(-6.139,2.536,1.016*s-.062,.124,.048,0xfc4422,lamp)
   for(let i=0;i<4;i++){
    const y=.627+.186*i,z=1.015*s
    for(const [r,c,k] of [[.089,black,0],[.07,i===0?0xdae7e8:i===3?orange:0xff2512,i===0?0:stopLamp]]){
     const point=(t:number):V=>[-6.145+(r-.07)*.27,y+r*Math.sin(t),z+r*Math.cos(t)]
     for(let j=0;j<6;j++){
      const t=j*Math.PI/3
      this.quad(point(t),point(t+Math.PI/6),point(t+Math.PI/3),[-6.145+(r-.07)*.27,y,z],c,k)
     }
    }
   }
   for(let i=0;i<3;i++)this.end(-6.131,1.727+i*.21,1.015*s-.056,.112,.103,steel,metal)
  }
  this.quad([-6.12,2.73,-1.121],[-6.12,2.73,1.121],[-5.9,2.9,1.14],[-5.9,2.9,-1.14],cream,enamel)
  this.box(-6.137,.351,0,.226,.244,2.318,carbon)
  this.box(-6.214,.253,0,.056,.088,2.259,black)
  this.end(-6.146,.796,-.139,.274,.014,navy)
  for(const z of [-.777,.777]){
   this.end(-6.133,.591,z-.063,.126,.044,steel,metal)
   this.end(-6.137,.615,z-.05,.10,.012,carbon)
   this.end(-6.137,1.231,z-.042,.084,.034,steel,metal)
  }
  this.box(-6.183,.49,0,.09,.032,2.218,chrome,metal)
  this.end(-6.128,.624,-.197,.394,.215,steel)
  this.end(-6.132,.661,-.146,.292,.148,0xe6a320,metal)
  this.end(-6.134,1.327,-.934,1.868,.016,carbon)
  this.end(-6.135,1.338,-.236,.472,.057,0xff2913,stopLamp)
  this.end(-6.135,2.311,.234,.693,.331,black)
  this.end(-6.145,2.358,.284,.593,.235,cream,number)
  for(let i=0;i<4;i++)this.box(-6.134,2.355+i*.077,-.358,.025,.04,1.102,carbon)
  for(const z of [-.142,0,.142])this.end(-6.15,2.638,z-.052,.104,.041,0xf73b18,lamp)
 }
 roof(west:boolean){
  const c=west?navy:cream
  this.quad([-5.9,2.9,-1.14],[-5.9,2.9,1.14],[5.755,2.9,1.14],[5.755,2.9,-1.14],c)
  this.box(-.065,2.648,0,11.581,.373,2.27,0x414950)
  for(const x of [-3.55,.38,3.23]){
   const w=x<0?4.293:x<2?2.415:2.724,h=x<0?.388:x<2?.289:.177
   this.box(x,2.922,0,w,.088,2.279,0x49525a,metal)
   this.box(x,2.964+h*.5,0,w-.198,h,2.165,c)
   for(const s of [-1,1]){
    this.quad([x-w*.5,2.962,s*1.14],[x+w*.5,2.962,s*1.14],[x+w*.5-.104,2.964+h,s*1.07],[x-w*.5+.104,2.964+h,s*1.07],c)
    this.quad([x+s*w*.5,2.962,1.14],[x+s*w*.5,2.962,-1.14],[x+s*(w*.5-.104),2.964+h,-1.07],[x+s*(w*.5-.104),2.964+h,1.07],c)
   }
   if(x<0)for(const r of [-1,1]){
    this.box(x+r*.95,3.358,0,1.724,.018,1.92,steel,metal)
    for(let j=0;j<12;j++)this.box(x+r*.95+j*.132-.725,3.37,0,.081,.009,1.887,carbon)
   }
  }
  this.box(-1.124,3.016,0,.44,.155,.98,c)
  this.box(5.114,2.97,0,.751,.132,1.126,c)
 }
 rider(x:number,y:number,z:number,coat:number,skin:number,hair:number,lean:number){
  // Vary seated posture and winter clothing. Side windows resolve a silhouette, not a face.
  const shape=[[.17,.128],[.347,.18],[.562,.203],[.618,.077],[.665,.085],[.737,.102],[.81,.09],[.858,.026]]
  const point=(i:number,j:number):V=>{
   const [h,r]=shape[i],a=j*Math.PI/4
   return [x+.74*r*Math.cos(a)+lean*(h-.18),y+h,z+r*Math.sin(a)]
  }
  for(let i=0;i<shape.length-1;i++)for(let j=0;j<8;j++){
   const item=i<3?coat:i>5||j>=2&&j<6?hair:skin
   this.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),item)
  }
  for(const s of [-1,1]){
   const a=z+.163*s
   this.bar([x+lean*.33,y+.536,a],[x+.119,y+.304,a],.082,coat)
   this.bar([x+.119,y+.304,a],[x+.283,y+.27,z+.071*s],.073,coat)
  }
 }
 cabin(west:boolean){
  this.box(-.783,.429,0,10.295,.196,1.69,black)
  this.box(-.096,.368,0,11.706,.217,.765,0x282e33)
  this.box(-2.142,.531,0,.49,.13,1.429,0x414952)
  this.box(-2.263,.629,0,.252,.096,1.415,0x414952)
  this.box(-2.143,.689,0,.039,.019,1.408,orange)
  this.box(-.078,.409,0,11.695,.126,1.686,0x34373c)
  // Raised rear passenger compartment. Leave a clear vestibule at both entrances.
  this.box(-4.151,.663,0,3.532,.391,1.682,0x293239)
  this.box(3.864,.798,0,1.334,.647,1.682,0x24272c)
  this.box(5.074,.653,-.557,1.164,.381,1.204,0x282b2c)
  for(const s of [-1,1]){
   this.box(-.139,2.41,s*.911,11.413,.073,.326,0xc6ccc9)
   this.box(-.278,2.217,s*.583,10.181,.029,.029,orange,metal)
   for(const [a,b] of [[-5.783,rear-.617],[rear+.617,front-.617],[front+.617,5.716]])
    this.box((a+b)/2,.379,s*1.026,b-a,.058,.411,0x393f46)
   for(const x of [front,rear])this.box(x,1.134,s*1.041,1.231,.106,.493,0x34383b)
   for(const x of [-5.442,-4.588,-3.734,-2.88,-2.113,-1.346,-.579,.188,.955,1.722,2.489,3.32]){
    if(s===1&&x>=-2.2&&x<=-.54)continue
    const y=x< -2.2||x>3?.963:.761
    this.box(x,y+.148,.915*s,.449,.103,.453,0x1e4682)
    this.box(x-.18,y+.443,.915*s,.091,.575,.436,0x2c5593)
    this.box(x-.19,y+.733,.915*s,.062,.031,.395,chrome,metal)
   }
   if(s>0){
    this.rider(-4.511,.991,.896,0x28303b,0x87553a,0x2d221b,.195)
    this.rider(west?.209:-.543,.825,.889,0x674142,0x93644f,0x151615,.078)
    if(!west)this.rider(1.788,.791,.881,0x323838,0xd9aa84,0x66432c,.142)
   }else{
    this.rider(-2.858,.968,-.875,0x293d44,0xa96f4f,0x211c18,.155)
    this.rider(1.013,.823,-.92,0x323442,0x8d5e42,0x362d24,.103)
    if(west)this.rider(2.578,.854,-.893,0x764926,0xc7956b,0x34383d,.221)
   }
   for(const x of [-4.135,-2.227,-.543,1.027,2.646,4.421]){
    this.box(x,1.432,.592*s,.032,1.848,.032,orange,metal)
    for(const m of [-1,1]){
     const u=x+m*.282
     this.box(u,2.145,.582*s,.018,.159,.019,carbon)
     this.box(u,2.057,.582*s,.103,.023,.022,steel)
    }
   }
  }
  // Driver silhouette built directly from simple contours under the smoked windscreen.
  this.box(5.616,.959,-.635,.632,.368,1.012,0x272a2e)
  this.box(5.14,1.121,.057,.323,.742,.218,0x101a23)
  this.box(4.739,1.422,-.667,.103,.758,.521,carbon)
  const profile=[[1.054,.11],[1.391,.208],[1.604,.227],[1.675,.117],[1.702,.056],[1.742,.093],[1.86,.116],[1.919,.091],[1.956,.024]]
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<12;i++){
   const p=(k:number,t:number):V=>{
    const [y,r]=profile[k]
    return [4.971+Math.cos(t*Math.PI/6)*r*.774,y,-.637+Math.sin(t*Math.PI/6)*r]
   }
   this.quad(p(j,i),p(j,i+1),p(j+1,i+1),p(j+1,i),j<3?0x285b87:j<6?0x835a48:0x241f1d)
  }
  for(const s of [-1,1]){
   this.bar([4.961,1.564,-.637+.187*s],[5.206,1.356,-.637+.212*s],.099,0x204f7d)
   this.bar([5.206,1.356,-.637+.212*s],[5.431,1.433,-.637+.143*s],.081,0x835a48)
   this.bar([5.475,1.169,-.636],[5.436,1.41,-.637+.157*s],.038,carbon)
  }
 }
 constructor(west:boolean){
  this.sidewall(1);this.sidewall(-1);this.nose();this.tail();this.roof(west);this.cabin(west)
 }
}

function footprint(probe:T.IUniform){
 const g=new T.PlaneGeometry(14.6,4.7,10,4)
 const material=new T.ShaderMaterial({
  uniforms:{fade:un(1),probe},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 st;uniform float fade,probe;
   void main(){
    if(probe>.5)discard;
    vec2 p=(st-.5)*vec2(14.6,4.7);
    vec2 d=max(abs(p)-vec2(5.53,1.025),vec2(0.));
    float a=.50*(1.-smoothstep(.1,1.26,length(d)));
    float wheel=length(vec2(min(abs(p.x+3.367),abs(p.x-3.84)),abs(abs(p.y)-1.046)));
    a+=.35*(1.-smoothstep(.072,.407,wheel));
    gl_FragColor=vec4(.026,.027,.033,a*fade);
   }`
 })
 const mesh=new T.Mesh(g,material)
 mesh.frustumCulled=false;mesh.renderOrder=1
 return mesh
}

const dwell=8.5
class Coach {
 group=new T.Group()
 body=new T.Group()
 shade:ReturnType<typeof footprint>
 uniforms={riding:un(0),braking:un(0),fade:un(1),opening:un(0),spin:un(0)}
 u:number;speed:number;wait:number;next:number
 entering=false
 dir:number;lane:number;start:number;end:number;stops:number[]
 private heading=new T.Quaternion()
 private grade=new T.Quaternion()
 private lastU=Infinity
 private checkedU=Infinity
 private checkedFrom=new T.Vector3()
 private blocked=false
 constructor(public i:number,private materials:Finishes){
  this.dir=i===0?1:-1;this.start=path.range[i];this.end=path.range[1-i]
  this.lane=path.lanes[i];this.stops=path.stops[i]
  this.u=i===0?this.stops[1]:136.9;this.wait=i===0?dwell:0
  this.speed=i===0?0:5.2;this.next=i===0?2:0
  this.group.name=i===0?'B25 · Broadway Jct':'B52 · Downtown Bklyn'
  this.shade=footprint(materials.lights.probe)
  this.group.add(this.body,this.shade)
 }
 // The western block's measured lane center moves 35 cm toward the north curb.
 // The same curve and tangent orient the running gear, contact and clearance audit.
 offset(u:number){return this.lane-(this.i?smooth(-u,startBend,endBend)*bend:0)}
 protected build(shuttle=false){
  const {i,materials}=this
  const shell=new Shell(i===1)
  const uniforms={...materials.lights,...this.uniforms,west:un(shuttle?2:i),board:un(sign(i===1,shuttle))}
  for(const layer of [shell.solid,shell.glass]){
   const glass=layer===shell.glass
   const material=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,
    side:T.DoubleSide,transparent:glass,depthWrite:!glass,forceSinglePass:true})
   const mesh=new T.Mesh(layer.geometry(),material)
   mesh.name=glass?'Tinted glazing':'Body, interior and running gear'
   mesh.frustumCulled=false;mesh.renderOrder=glass?2:0
   this.body.add(mesh)
  }
 }
 // Skip completed occlusions, leaving partial views to the depth buffer. The width
 // test grows with distance from the viewer and allows for a broadside bus.
 screened(from:T.Vector3,to:T.Vector3,streets:Streets){
  const d=Math.hypot(to.x-from.x,to.z-from.z)
  if(d<36)return false
  if(this.checkedFrom.distanceToSquared(from)<.16&&Math.abs(this.checkedU-this.u)<2.1)return this.blocked
  this.checkedFrom.copy(from);this.checkedU=this.u;this.blocked=false
  const x=(to.x-from.x)/d,z=(to.z-from.z)/d
  for(let a=8;a<d-8;a+=11){
   const u=from.x+x*a,v=from.z+z*a,h=from.y+.59+(to.y+1.31-from.y)*a/d
   if(!streets.solid(u,v,h,0))continue
   const r=1.29+7.2*a/d
   if(streets.solid(u+z*r,v-x*r,h,0)&&streets.solid(u-z*r,v+x*r,h,0)){
    this.blocked=true;break
   }
  }
  return this.blocked
 }
 advance(dt:number,observer:number,canExit:boolean,canEnter:boolean){
  if(this.entering){
   if(!canEnter)return
   this.entering=false;this.u=this.start;this.next=0;this.speed=5.26
  }
  if(this.wait>0){
   this.wait=Math.max(0,this.wait-dt);return
  }
  const target=this.stops[this.next]??this.end
  const gap=(target-this.u)*this.dir
  const distance=(observer-this.u)*this.dir
  const free=Math.max(0,Math.min(gap,distance>=0?distance-8.1:Infinity))
  // Reserve this frame's trapezoidal travel when solving for braking speed.
  // This prevents an abrupt last metre when the renderer drops a frame.
  const slow=Math.sqrt(2.96*Math.max(0,free-.5*this.speed*dt)+(.74*dt)**2)-.74*dt
  const speed=clamp(Math.min(5.54,slow),this.speed-1.683*dt,this.speed+1.128*dt)
  const ds=Math.min(free,.5*(this.speed+speed)*dt)
  this.u+=this.dir*ds;this.speed=ds>=free?0:speed
  this.uniforms.braking.value=slow<5.56?1:0
  if(gap<=ds+1e-6){
   this.u=target;this.speed=0
   if(target===this.end)this.entering=canExit
   else {this.wait=dwell;this.next++}
  }
 }
 position(streets:Streets,fade:number){
  if(!this.body.children.length)this.build()
  const p=this.uniforms
  p.fade.value=this.shade.material.uniforms.fade.value=fade
  p.opening.value=smooth(this.wait,.41,1.4)*smooth(dwell-this.wait,.39,1.37)
  p.spin.value=((this.u-this.start)*this.dir/hub)%(Math.PI*2)
  p.braking.value=this.wait>0?1:p.braking.value
  if(this.lastU===this.u)return
  this.lastU=this.u
  const lane=this.offset(this.u)
  const x=ox+ax*this.u-az*lane,z=oz+az*this.u+ax*lane
  const t=this.i?clamp((-this.u-startBend)/(endBend-startBend),0,1):0
  const slope=bend*6*t*(1-t)/(endBend-startBend)
  const scale=this.dir/Math.sqrt(1+slope*slope)
  const dx=(ax-az*slope)*scale,dz=(az+ax*slope)*scale
  this.pose(streets,x,z,dx,dz)
 }
 protected pose(streets:Streets,x:number,z:number,dx:number,dz:number){
  this.heading.setFromAxisAngle(Y,Math.atan2(-dz,dx))
  const at=(u:number,v:number)=>streets.heights.at(x+u*dx-v*dz,z+u*dz+v*dx)
  // Keep the terrain contacts and shadow mesh aligned with the shorter shuttle.
  const {x:sx,z:sz}=this.body.scale
  const f=front*sx,r=rear*sx,w=1.046*sz
  const fl=at(f,-w),fr=at(f,w),rl=at(r,-w),rr=at(r,w)
  const pitch=(fr+fl-rr-rl)/(2*(f-r)),roll=(fr-fl+rr-rl)/(4*w)
  const y=(rl+rr)*.5-r*pitch
  this.group.position.set(x,y,z)
  this.body.position.y=.013
  this.body.quaternion.copy(this.heading).multiply(this.grade.setFromAxisAngle(Z,Math.atan(pitch)))
   .multiply(this.grade.setFromAxisAngle(X,-Math.atan(roll)))
  const g=this.shade.geometry,a=g.getAttribute('position'),uv=g.getAttribute('uv')
  for(let i=0;i<a.count;i++){
   const u=(uv.getX(i)-.5)*14.6*sx,v=(uv.getY(i)-.5)*4.7*sz
   a.setXYZ(i,u*dx-v*dz,at(u,v)-y+.053,u*dz+v*dx)
  }
  a.needsUpdate=true
 }
}

// The static cascades update only on camera/light changes. Project the coach
// onto a small terrain patch instead, so it cannot leave cached shadows behind.
function shuttleShadow(materials:Finishes,fade:T.IUniform){
 const g=new T.PlaneGeometry(1,1,18,10)
 const material=new T.ShaderMaterial({
  uniforms:{...materials.lights,fade,projectionOffset:un(new T.Vector2())},
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   varying vec2 uvGround;varying vec3 wp;
   void main(){uvGround=uv;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:common+`
   varying vec2 uvGround;varying vec3 wp;
   uniform vec2 projectionOffset;uniform float fade;
   void main(){
    if(probe>.5)discard;
    // A rectangle swept along the projected roof vector forms a hexagon.
    vec2 p=(uvGround-.5)*(vec2(9.,3.)+abs(projectionOffset));
    vec2 d=abs(p)-vec2(4.03,1.09)-abs(projectionOffset)*.5;
    vec2 n=normalize(vec2(-projectionOffset.y,projectionOffset.x));
    float side=abs(dot(n,p))-dot(abs(n),vec2(4.03,1.09));
    float mask=1.-smoothstep(-.08,.28,max(max(d.x,d.y),side));
    if(mask<=0.)discard;
    float light=visibility(wp,vec3(0.,1.,0.))*daylight*smoothstep(.02,.18,sun.y);
    gl_FragColor=vec4(.053,.075,.107,.44*light*mask*fade);
   }`
 })
 const mesh=new T.Mesh(g,material)
 mesh.frustumCulled=false;mesh.renderOrder=1
 return mesh
}

// Right-hand lane corrections (east, south in metres) at the ends of each
// straight in the surveyed course. The road painter uses asymmetric curbs,
// e.g. Market St's centre stripe is 3.26 m to the right of its reference line.
// Translate each entire rounded turn by the intersection of the two lane
// offsets, retaining its radius and tangents. Ease minor shifts at side streets.
const laneOffsets:V[]=[
 [0,1.24,.35],[9,-4.14,3.49],[18,-7.22,-.39],[27,.01,-.19],
 [36,-.04,1.14],[45,-1.28,2.52],[54,-1.45,-.86],[63,.05,-1.17],
 [72,.05,-1.34],[81,.09,-2.28],[90,0,-1.91],[99,-.16,-.83],[108,1.24,.35]
]
const course=shuttleLoop.map<XZ>(([x,z],i)=>{
 const j=Math.floor(i/9),[a,u,v]=laneOffsets[j]
 if(j===3||j===4||j===7||j===8||j===9){
  const [b,r,s]=laneOffsets[j+1],t=smooth(i,a,b-1)
  return [x+u+(r-u)*t,z+v+(s-v)*t]
 }
 return [x+u,z+v]
})
const cruise=6.4,ramp=3.2,layover=9
export class YardShuttle extends Coach {
 private offsets=[0]
 readonly length:number
 readonly cycleDuration:number
 private stop=0
 private clock=0
 private shadow:ReturnType<typeof shuttleShadow>
 distance=0
 constructor(materials:Finishes,private streets:Streets){
  super(0,materials)
  this.group.name='Navy Yard · visitor shuttle'
  this.group.visible=false
  this.body.scale.set(.67,.95,.87)
  this.shadow=shuttleShadow(materials,this.uniforms.fade)
  this.group.add(this.shadow)
  for(let i=1;i<course.length;i++){
   const [x,z]=course[i],a=course[i-1],length=Math.hypot(x-a[0],z-a[1])
   if(a[0]>871&&x<=871&&z> -920)this.stop=this.offsets[i-1]+length*(a[0]-871)/(a[0]-x)
   this.offsets.push(this.offsets[i-1]+length)
  }
  this.length=this.offsets.at(-1)!
  this.cycleDuration=this.length/cruise+ramp+layover
  this.park()
 }
 private sample(d:number){
  d=T.MathUtils.euclideanModulo(d,this.length)
  let i=1
  while(this.offsets[i]<d)i++
  const [x,z]=course[i-1],[a,b]=course[i],u=(d-this.offsets[i-1])/(this.offsets[i]-this.offsets[i-1])
  return [x+(a-x)*u,z+(b-z)*u]
 }
 park(){this.clock=.55;this.distance=this.stop}
 depart(){
  // Leave the actual coach where it is when boarding an in-progress loop.
  if(this.clock<layover)this.clock=Math.max(this.clock,layover-.18)
 }
 private projectShadow(dx:number,dz:number){
  const mesh=this.shadow,{sun,projectionOffset}=mesh.material.uniforms
  mesh.visible=sun.value.y>.02
  if(!mesh.visible)return
  const {x,y,z}=this.group.position,s=-2.82/Math.max(.16,sun.value.y)
  const u=s*(sun.value.x*dx+sun.value.z*dz),v=s*(sun.value.z*dx-sun.value.x*dz)
  projectionOffset.value.set(u,v)
  const g=mesh.geometry,a=g.getAttribute('position'),uv=g.getAttribute('uv')
  for(let i=0;i<a.count;i++){
   const r=(uv.getX(i)-.5)*(9+Math.abs(u))+u*.5,t=(uv.getY(i)-.5)*(3+Math.abs(v))+v*.5
   const px=r*dx-t*dz,pz=r*dz+t*dx
   a.setXYZ(i,px,this.streets.heights.at(x+px,z+pz)-y+.049,pz)
  }
  a.needsUpdate=true
 }
 update(cam:T.Vector3,dt:number,riding:boolean){
  if(!riding&&(cam.x<380||cam.x>1460||cam.z< -1320||cam.z> -560)){
   this.group.visible=false;return false
  }
  this.clock=(this.clock+dt)%this.cycleDuration
  const t=this.clock-layover,remaining=this.cycleDuration-this.clock
  const travel=t<0?0:t<ramp?cruise*t*t/(2*ramp):
   remaining<ramp?this.length-cruise*remaining*remaining/(2*ramp):cruise*(t-ramp*.5)
  this.distance=(this.stop+travel)%this.length
  const [x,z]=this.sample(this.distance)
  const close=Math.hypot(x-cam.x,z-cam.z)
  this.group.visible=riding||close<185
  if(!this.group.visible)return false
  if(!this.body.children.length)this.build(true)
  const [a,b]=this.sample(this.distance-2),[c,d]=this.sample(this.distance+2)
  const span=Math.hypot(c-a,d-b),dx=(c-a)/span,dz=(d-b)/span
  this.pose(this.streets,x,z,dx,dz)
  this.projectShadow(dx,dz)
  this.uniforms.riding.value=riding?1:0
  this.uniforms.opening.value=smooth(this.clock,0,.5)*smooth(-t,0,.5)
  this.uniforms.braking.value=t<=0||remaining<=ramp?1:0
  this.uniforms.spin.value=(travel/hub)%(Math.PI*2)
  // Fade only inside the coach envelope. A passenger stepping onto the
  // curb or a walker beside the doors should still see the whole vehicle.
  const u=cam.x-x,v=cam.z-z
  const clearance=Math.max(Math.abs(u*dx+v*dz)-4.13,Math.abs(v*dx-u*dz)-1.14,cam.y-this.group.position.y-3.1)
  const fade=riding?1:smooth(clearance,0,.49)*(1-smooth(close,155,185))
  this.uniforms.fade.value=this.shade.material.uniforms.fade.value=fade
  this.group.visible=fade>0
  return dt>0
 }
 view(){return passengerPose(this.body,5.66,2.06,.56)}
 exit(){return this.body.localToWorld(new T.Vector3(0,0,2.6))}
}

export class Buses {
 group=new T.Group()
 private rows:Coach[]=[]
 private frustum=new T.Frustum()
 private sphere=new T.Sphere()
 private matrix=new T.Matrix4()
 constructor(private materials:Finishes,private streets:Streets,private cam:T.PerspectiveCamera){
  this.group.name='Fulton Mall transit'
  this.group.visible=false
 }
 private seen(u:number,lane:number){
  const x=ox+ax*u-az*lane,z=oz+az*u+ax*lane
  this.sphere.center.set(x,this.streets.heights.at(x,z)+1.61,z)
  this.sphere.radius=8.22
  return this.sphere.center.distanceToSquared(this.cam.position)<(radius+2)**2&&this.frustum.intersectsSphere(this.sphere)
 }
 private prepare(){
  if(this.rows.length)return
  for(let i=0;i<2;i++){
   const row=new Coach(i,this.materials)
   this.rows.push(row);this.group.add(row.group)
  }
 }
 photoStop(){
  this.prepare()
  const r=this.rows[1]
  const before={u:r.u,speed:r.speed,wait:r.wait,next:r.next,entering:r.entering}
  Object.assign(r,{u:r.stops[0],speed:0,wait:dwell,next:1,entering:false})
  r.position(this.streets,1)
  return ()=>{Object.assign(r,before);r.position(this.streets,1)}
 }
 photoSubject(target:T.Vector3){
  const r=this.rows[1]
  target.copy(r.group.position);target.y+=1.78
 }
 pick(ray:T.Raycaster){
  if(!this.group.visible)return -1
  return this.rows.findIndex(r=>r.group.visible&&ray.intersectObject(r.body,true).length>0)
 }
 board(i:number){
  this.prepare()
  const r=this.rows[i]
  if(r.u===r.end)r.entering=true
  if(r.entering)r.advance(0,Infinity,true,true)
 }
 cabPose(i:number){
  this.prepare()
  const r=this.rows[i]
  r.position(this.streets,1)
  return passengerPose(r.body,5.66,2.06,.56)
 }
 atEnd(i:number){return this.rows[i].u===this.rows[i].end}
 curb(i:number){
  const r=this.rows[i],frontDoor=r.u+door*r.dir
  // Cross streets interrupt the two sidewalks. Use the verified exit
  // nearest the front door on this coach's side of the street.
  const u=path.curbStops[i].reduce((a,b)=>Math.abs(frontDoor-a)<=Math.abs(frontDoor-b)?a:b)
  const lane=r.offset(u)+r.dir*path.curbOffset
  return {x:ox+ax*u-az*lane,z:oz+az*u+ax*lane}
 }
 update(enabled:boolean,dt:number,rider=-1,rate=1){
  this.group.visible=false
  if(!enabled||document.hidden)return false
  const {x,y,z}=this.cam.position
  if(y>radius+36)return false
  const u=(x-ox)*ax+(z-oz)*az,v=(z-oz)*ax-(x-ox)*az
  const d=clamp(u,path.range[0],path.range[1])-u
  if(d*d+(v+11.706)**2>(radius+6)**2)return false
  const h=y-this.streets.heights.at(x,z)
  if(h>radius+3)return false
  this.cam.updateMatrixWorld()
  this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(this.cam.projectionMatrix,this.cam.matrixWorldInverse))
  if(!this.rows.length){
   // The opening Albee Square view faces away. Defer the scenario until
   // the corridor first enters the visitor's field of view.
   let near=false
   for(let j=0;j<6;j++){
    const u=path.range[0]+(path.range[1]-path.range[0])*(j+.5)/6
    this.sphere.center.set(ox+ax*u+az*11.706,13,oz+az*u-ax*11.706)
    this.sphere.radius=41
    if(this.frustum.intersectsSphere(this.sphere)&&this.cam.position.distanceToSquared(this.sphere.center)<(radius+41)**2){near=true;break}
   }
   if(!near)return false
   this.prepare()
  }
  const step=clamp(dt,0,.084)
  let moving=false
  for(const row of this.rows){
   const aboard=row.i===rider
   row.uniforms.riding.value=aboard?1:0
   if(aboard){
    for(let i=0;i<rate&&step>0&&row.u!==row.end;i++)row.advance(step,Infinity,false,false)
    row.position(this.streets,1)
    row.group.visible=this.group.visible=true
    moving=true
    continue
   }
   const lateral=Math.abs(v-row.offset(u))
   if(step>0){
    const clear=Math.abs(row.u-row.end)>1||!this.seen(row.end,row.offset(row.end))
    row.advance(step,lateral<2.04&&h<3.97?u:Infinity,clear,!row.entering||!this.seen(row.start,row.offset(row.start)))
   }
   row.group.visible=false
   if(row.entering||!this.seen(row.u,row.offset(row.u)))continue
   const fade=(1-smooth(this.sphere.center.distanceTo(this.cam.position),radius-28,radius))
    *smooth(Math.max(Math.abs(u-row.u)-6.25,lateral-1.446,h-3.37),.027,.491)
   if(fade<.003||row.screened(this.cam.position,this.sphere.center,this.streets))continue
   const previousDoor=row.uniforms.opening.value
   row.position(this.streets,fade)
   row.group.visible=this.group.visible=true
   // The application clock continues during the hold. Only swinging doors and
   // rolling wheels need the higher frame rate between camera movements.
   if(row.speed>0||row.uniforms.opening.value!==previousDoor)moving=true
  }
  return moving&&step>0
 }
}
