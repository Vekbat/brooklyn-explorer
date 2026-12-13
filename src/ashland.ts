/** Eastern Downtown and Fort Greene. Metres east, up (NAVD88), south.
 * Base ring and address references stay intact. See docs/ASHLAND.md for dates and confidence. */
import * as T from 'three'
import {type Block,type HeightField,rad,touch} from './data'
import {Kit,Front,type XZ,type V,Finishes,random,type Coating} from './kit'
import {common} from './light'

const fulton=3429327,everly=3429595,paxton=3424477,alloy=3429537,field=3429042,will=3426373,dekalb=3429317
export const ashlandBins=new Set([fulton,everly,paxton,alloy,field,will,dekalb])
const sites:Record<number,string>={
 [fulton]:'625 Fulton', [everly]:'The Everly', [paxton]:'The Paxton', [alloy]:'505 State',
 [field]:'LIU rooftop fields', [will]:'The Willoughby', [dekalb]:'Eighty Nine DeKalb'
}
type Poly=XZ[]
type Tier={ring:Poly,bottom:number,top:number,count:number,style:number,tag:string}
const orient=(p:Poly)=>{
 let area=0
 for(const [i,[x,z]] of p.entries()){
  const [u,v]=p[(i+1)%p.length]
  area+=x*v-z*u
 }
 return area>0?p:p.slice().reverse()
}
const coords=(b:Block):Poly=>{
 const a=b[7][0],pts:Poly=[]
 for(let i=0;i<a.length;i+=2)pts.push([a[i],a[i+1]])
 return orient(pts)
}
class Grid{
 angle:number;c:number;s:number
 constructor(public x:number,public z:number,deg:number){
  this.angle=deg*rad;this.c=Math.cos(this.angle);this.s=Math.sin(this.angle)
 }
 xy(x:number,z:number):XZ{return [this.x+x*this.c-z*this.s,this.z+x*this.s+z*this.c]}
 poly(points:Poly):Poly{return orient(points.map(([x,z])=>this.xy(x,z)))}
 rect(a:number,b:number,c:number,d:number){return this.poly([[a,b],[c,b],[c,d],[a,d]])}
 box(k:Kit,x:number,z:number,y:number,w:number,h:number,d:number,color:number,m:Coating='matte'){
  const [u,v]=this.xy(x,z);k.box(u,y,v,w,h,d,color,-this.angle,m)
 }
}
const F=new Grid(231.53,183.25,-6.49),E=new Grid(337.54,159.09,-6.2)
const P=new Grid(120.39,217.69,28),A=new Grid(310.74,590.35,27)
const W=new Grid(240.26,-73.52,-6.4),D=new Grid(250.29,65.11,-6.04)
const rt=19.62
function plates(base:Block):Tier[]{
 const id=base[0]
 const t:Tier[]=[]
 const add=(ring:Poly,bottom:number,top:number,count:number,style:number,tag:string)=>{
  t.push({ring,bottom,top,count,style,tag})
 }
 const street=(top:number,n:number,style=4)=>add(coords(base),base[2],top,n,style,'podium')
 switch(id){
 case fulton:{
  // The 2023 ZD1 uses GEO survey feet, including the reference plane near +29.41 ft.
  // The March mosaic shows a pair of unequal slabs joined by a narrow neck.
  street(27.25,5)
  add(F.rect(4.65,4.85,20.97,43.12),27.25,98.78,23,11,'west')
  add(F.rect(20.97,13.94,39.01,30.86),27.25,98.78,23,4,'link')
  add(F.rect(39.01,4.85,55.65,72.18),27.25,123.92,31,11,'east')
  add(F.rect(5.33,5.85,20.7,37.62),98.78,111.48,4,4,'west penthouse')
  add(F.rect(7.05,9.86,18.67,31.22),111.48,115.08,1,14,'screen')
  add(F.rect(40.02,6.12,54.9,58.53),123.92,133.34,3,4,'east penthouse')
  add(F.rect(40.02,8.9,54.9,49.48),133.34,139.68,2,4,'high penthouse')
  add(F.rect(40.62,12.14,54.04,38.07),139.68,142.72,1,14,'screen')
  break
 }
 case everly:{
  // Shallow retail branches front DeKalb on either side of the two holdouts.
  street(19.92,2,11)
  add(E.rect(3.04,3.68,23.96,48.1),19.92,179.92,47,11,'slab')
  add(E.rect(3.04,3.68,23.96,25.98),179.92,195.51,4,14,'screen')
  break
 }
 case paxton:{
  street(31.48,5,11)
  add(P.rect(.68,7.48,33.35,36.11),31.48,49.48,5,4,'office')
  add(P.rect(.77,12.34,33.33,33.8),49.48,140.35,29,11,'main')
  add(P.rect(.84,13.31,33.24,27.56),140.35,152.9,4,11,'main')
  add(P.rect(1.29,13.91,32.85,26.84),152.9,162.2,1,14,'screen')
  break
 }
 case alloy:{
  street(23.48,2,4)
  // Four successively relieved triangular floor plates. The south wall steps inward.
  add(A.poly([[.52,-.48],[10.92,-35.35],[59.56,-2.38],[58.85,-.43]]),23.48,58.88,11,4,'stack')
  add(A.poly([[2.05,-2.02],[11.09,-35.26],[59.18,-2.51],[58.88,-2.01]]),58.88,91.08,10,4,'stack')
  add(A.poly([[5.48,-4.25],[12.17,-34.25],[56.21,-4.2]]),91.08,123.28,10,4,'stack')
  add(A.poly([[8.93,-6.53],[13.25,-33.08],[51.95,-6.55]]),123.28,149.04,8,4,'stack')
  add(A.poly([[12.42,-8.84],[14.98,-30.81],[38.99,-13.84],[38.99,-8.84]]),149.04,155.38,2,4,'roof room')
  add(A.rect(17.55,-21.84,26.04,-10.13),155.38,160.16,1,14,'screen')
  break
 }
 case field:
  // BIN 3429042 is the one-level field podium. Its OTI height duplicates its neighbour.
  street(rt,1,14)
  break
 case will:{
  street(rt,2)
  add(W.poly([[0,0],[17.76,.67],[23.12,16.83],[27.4,16.83],[28,58.03],[25.43,59.88],[25.53,66.8],[9,66.86],[8.78,28.22]]),29.18,83.49,17,11,'lower')
  add(W.poly([[5.45,9.51],[16.15,9.51],[20.76,19.03],[25.88,19.03],[26.06,62.56],[9.11,62.56],[9.11,27.51]]),83.49,89.89,2,4,'recess')
  add(W.poly([[3.28,9.17],[19.45,9.17],[26.22,23.59],[26.46,66.42],[9.05,66.49],[8.92,27.53]]),89.89,127.64,12,11,'upper')
  add(W.rect(9.47,21.88,24.95,65.8),127.64,135.65,1,14,'screen')
  break
 }
 case dekalb:{
  // The June 2026 OTI attribute is 29 ft despite the 30-storey tower documented by RXR.
  street(24.38,3,4)
  const plated=(back:number,front:number,x0:number,x1:number)=>{
   const clip=x0<33.3&&x1>33.3&&back<13
   return D.poly(clip?[[x0,back],[33.18,back],[33.18,13.19],[x1,13.19],[x1,front],[x0,front]]:[[x0,back],[x1,back],[x1,front],[x0,front]])
  }
  add(plated(6.09,45.4,1.1,42.99),24.38,30.48,2,4,'step')
  add(plated(6.09,41.84,1.1,42.99),30.48,45.98,5,4,'step')
  add(plated(6.09,35.36,1.12,42.99),45.98,64.58,6,4,'step')
  add(plated(6.09,29.45,1.33,42.99),64.58,83.18,6,4,'step')
  add(plated(6.09,23.54,1.54,41.36),83.18,101.78,6,4,'step')
  add(plated(6.09,18.05,6.81,33.02),101.78,108.01,2,4,'step')
  add(D.rect(12.08,7.26,29.08,15.58),108.01,115,1,14,'screen')
  break
 }
 }
 return t
}
export function adjustAshland(rows:Block[]):void{
 // The atlas references the array by ordinal. Only append upper tiers.
 const done=new Set(rows.filter(b=>ashlandBins.has(b[0])&&!b[9]).map(b=>b[0]))
 if(done.has(will))done.add(field)
 for(const b of rows.slice()){
  const id=b[0]
  if(!b[9]||!ashlandBins.has(id)||done.has(id))continue
  const [base,...more]=plates(b)
  b[1]=base.style;b[3]=base.top;b[4]=base.count;b[6]=0
  for(const [i,p] of more.entries())rows.push([id,p.style,p.bottom,p.top,p.count,b[5]+i+1,0,[p.ring.flat()],'',0])
  done.add(id)
 }
}
function detail(k:Kit,b:Block,tiers:Tier[],material:T.ShaderMaterial){
 const id=b[0],skin=new Skin()
 const grid=id===fulton?F:id===everly?E:id===alloy?A:id===paxton?P:id===dekalb?D:W
 if(id===field)playingField(k,skin,tiers[0])
 else{
  retail(k,skin,tiers[0],id)
  for(const t of tiers){
   const screen=t.tag==='screen'
   const roofTone=screen?0x878887:id===will?0xaaa9a5:0xb6afa2
   skin.floor(t.ring,t.top+.049,roofTone,grid)
   if(screen)louvers(k,skin,t,id===everly?white:id===paxton?fog:zinc)
   else each(k,t.ring,f=>{
    f.trim(t.top+.167,-.113,.31,.203,slate,'metal')
    if(f.l>6&&((id===everly&&t.tag==='slab')||id===fulton&&t.tag==='podium'||id===dekalb&&t.tag==='step'&&f.dx>.76))guard(f,.31,f.l-.31,t.top+.041,-.1)
   })
  }
  if(id===fulton)twoTowers(k,skin,tiers)
  if(id===everly)theEverly(k,skin,tiers)
  if(id===paxton)thePaxton(k,skin,tiers)
  if(id===alloy)alloyBlock(k,skin,tiers)
  if(id===dekalb)eightyNine(k,skin,tiers)
  if(id===will)theWilloughby(k,skin,tiers)
 }
 skin.build(k,material)
}
export function ashland(materials:Finishes,height:HeightField,rows:Block[]):T.Group{
 const group=new T.Group();group.name='Ashland and Fulton'
 const material=new T.ShaderMaterial({vertexShader:panelVert,fragmentShader:panelFrag,uniforms:materials.lights,polygonOffset:true,polygonOffsetFactor:-.45,polygonOffsetUnits:-1})
 for(const b of rows){
  if(!b[9]||!ashlandBins.has(b[0]))continue
  const k=new Kit(materials,height)
  detail(k,b,plates(b),material)
  const shell=k.flush(sites[b[0]])
  const center=new T.Box3().setFromObject(shell).getCenter(new T.Vector3())
  const lod=new T.LOD()
  lod.position.copy(center);shell.position.copy(center).negate()
  lod.name=sites[b[0]]
  lod.addLevel(shell,0);lod.addLevel(new T.Group(),touch?524:815,.082)
  group.add(lod)
 }
 return group
}

// Material-specific surface patches only where the source orthophoto predates a
// roof, on louvres, or where the curtain wall changes into an opaque end wall.
// UV distances are metric. One indexed draw per building and no image textures.
const panelVert=/*glsl*/`
 attribute vec3 tint;
 attribute float kind;
 varying vec3 color,wp,wn;
 varying float form;
 varying vec2 st;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  wn=normal;color=tint;form=kind;st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const panelFrag=common+/*glsl*/`
 varying vec3 color,wp,wn;
 varying float form;
 varying vec2 st;
 float seam(float u,float w){
  float a=min(.29,.52*fwidth(u));
  return (1.-smoothstep(w-a,w+.002+a,abs(fract(u+.5)-.5)))*(1.-smoothstep(.19,.7,fwidth(u)));
 }
 float mark(float x,float width){return 1.-smoothstep(width,width+max(.02,fwidth(x)),abs(x));}
 void main(){
  vec3 c=color,n=normalize(wn);
  float d=distance(cameraPosition,wp);
  float vis=visibility(wp,n);
  float s=floor(form+.5);
  float detail=1.-smoothstep(155.,530.,d);
  if(s<.5){
   // Small concrete roof pavers with an occasional lengthwise slab joint.
   vec2 q=st/vec2(.92,.61);
   c*=.944+.065*hash(floor(q));
   c*=1.-.19*max(seam(q.x,.008),seam(q.y,.011));
   c*=1.-.12*max(seam(q.x/8.,.004),seam(q.y/12.,.004));
   c+=.046*valueNoise(st*.276)-.018;
  }else if(s<1.5){
   float flute=sin(st.x*47.2)*detail*(1.-smoothstep(.021,.162,fwidth(st.x)));
   c*=.985+.027*hash(floor(st/vec2(.88,3.398)))+.128*flute;
   c*=1.-.35*max(seam(st.x/.88,.012),seam(st.y/3.398,.005));
   n=normalize(n+vec3(n.z,0.,-n.x)*flute*.215);
  }else if(s<2.5){
   vec2 grid=st/vec2(1.26,2.44);
   c*=.93+.12*hash(floor(grid));
   float vertical=seam(grid.x,.022);
   float vent=.45+.55*seam(st.y/.162,.14);
   c*=.79+.34*vertical-.16*vent;
   c+=seam(grid.y,.014)*.12;
   c+=max(.0,sin(st.y*38.77))*.078*detail;
  }else if(s<3.5){
   // Muted winter appearance of artificial turf. Local field layout from OTI imagery.
   vec2 q=st-vec2(34.62,5.15);
   float lines=0.;
   float basepath=18.29;
   float infield=max(-min(q.x,q.y)-1.95,length(q)-27.54);
   float clay=min(infield,length(q)-3.6);
   c=mix(c,vec3(.45,.248,.173),1.-smoothstep(-.03,.16,clay));
   c*=.947+.048*step(.5,fract((q.y+3.)/9.))+.067*valueNoise(st*1.65);
   c+=vec3(.072)*valueNoise(st*24.)*detail;
   if(q.x>-.2&&q.y>-.2)lines=max(mark(q.x,.047),mark(q.y,.047));
   vec2 pitch=q-vec2(8.23);
   lines=max(lines,mark(length(pitch)-2.438,.043));
   lines=max(lines,mark(max(abs(q.x)-.494,abs(q.y)-.413),.039));
   if(abs(q.x-basepath)<.245&&min(abs(q.y-basepath),abs(q.y))<.245)lines=1.;
   if(abs(q.y-basepath)<.245&&abs(q.x)<.245)lines=1.;
   c=mix(c,vec3(.86,.87,.79),.86*lines);
  }else if(s<4.5){
   c*=.95+.069*hash(floor(st/vec2(.96,1.72)));
   c*=1.-max(seam(st.x/.96,.009),seam(st.y/1.72,.008))*.26;
   c*=.98+valueNoise(st*11.)*.032;
  }else if(s<5.5){
   // Narrow garage screening, with solid bands at columns.
   float panel=seam(st.x/6.26,.035);
   float reveal=max(.0,1.-seam(st.x/.173,.087));
   c*=mix(.66-.23*reveal,.97,panel);
   c*=.825+.21*smoothstep(.2,3.3,st.y);
   c+=.081*seam(st.y/1.63,.021);
  }
  vec3 shaded=illuminate(c,wp,n,.93,vis);
  gl_FragColor=vec4(finish(shaded,wp),1.);
 }`
class Skin{
 xyz:number[]=[];n:number[]=[];tint:number[]=[];kind:number[]=[];uv:number[]=[];index:number[]=[]
 vertex(p:V,n:V,u:number,v:number,c:number,s:number){
  this.xyz.push(...p);this.n.push(...n);this.uv.push(u,v)
  this.tint.push(((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255);this.kind.push(s)
 }
 floor(p:Poly,y:number,c:number,g:Grid,s=0,under=false){
  const outline=orient(p)
  const start=this.kind.length
  for(const [x,z] of outline){
   const dx=x-g.x,dz=z-g.z
   this.vertex([x,y,z],[0,under?-1:1,0],g.c*dx+g.s*dz,g.c*dz-g.s*dx,c,s)
  }
  const tri=T.ShapeUtils.triangulateShape(outline.map(([x,z])=>new T.Vector2(x,z)),[])
  for(const [a,b,d] of tri)this.index.push(start+a,start+(under?b:d),start+(under?d:b))
 }
 wall(f:Front,l:number,r:number,b:number,t:number,d:number,c:number,s:number){
  if(l>=r||b>=t)return
  const start=this.kind.length
  const n:V=[-f.dz,0,f.dx]
  for(const [u,v] of [[l,b],[r,b],[r,t],[l,t]])this.vertex(f.at(u,v,d),n,u-l,v-b,c,s)
  this.index.push(start,start+1,start+2,start,start+2,start+3)
 }
 build(k:Kit,mat:T.ShaderMaterial){
  if(!this.index.length)return
  const g=new T.BufferGeometry()
  for(const [name,data,num] of [['position',this.xyz,3],['normal',this.n,3],['tint',this.tint,3],['kind',this.kind,1],['uv',this.uv,2]] as const)g.setAttribute(name,new T.Float32BufferAttribute(data,num))
  g.setIndex(this.index);g.computeBoundingSphere()
  const m=new T.Mesh(g,mat);m.name='Terrace and cladding';k.group.add(m)
 }
}
const pearl=0xdbd9ce,white=0xc7c8c0,fog=0xafb6b5,zinc=0x979e9f,slate=0x596166
const dusk=0x292e33,dark=0x343e45,coal=0x161f24,blue=0x294456,bronze=0xba895a
const earth=0x554235,leaf=0x4b5136
function each(k:Kit,p:Poly,fn:(f:Front,j:number)=>void){
 p.forEach((a,i)=>{
  const f=k.face(p[(i+1)%p.length],a)
  if(f.l>.015)fn(f,i)
 })
}
function post(f:Front,x:number,y:number,t:number,offset:number,w:number,d:number,c:number,m:Coating='metal'){
 f.box(x,(y+t)*.5,offset,w,t-y,d,c,m)
}
function guard(f:Front,left:number,right:number,y:number,depth:number){
 const l=right-left,n=Math.ceil(l/2.2)
 f.box((left+right)*.5,y+1.04,depth,l+.051,.074,.071,zinc,'metal')
 f.box((left+right)*.5,y+.19,depth,l,.235,.144,slate)
 for(let i=0;i<=n;i++)post(f,left+i*l/n,y+.215,y+1.04,depth,.052,.063,slate)
}
function planters(k:Kit,g:Grid,x:number,z:number,y:number,w:number,d:number,seed:number){
 const rng=random(seed)
 g.box(k,x,z,y+.312,w,.624,d,slate)
 g.box(k,x,z,y+.559,w+.12,.16,d+.12,zinc)
 g.box(k,x,z,y+.664,w-.12,.12,d-.12,earth)
 const count=Math.min(18,Math.ceil(w*d*.82))
 for(let i=0;i<count;i++){
  const [u,v]=g.xy(x+(rng()-.5)*(w-.62),z+(rng()-.5)*(d-.62))
  k.put('hedge',u,y+.84,v,1.18+rng()*.49,.566+rng()*.66,1.15,leaf+(i%4)*0x080706,'foliage',rng()*6.28)
 }
}
function coveredPool(k:Kit,g:Grid,x:number,z:number,y:number,w:number,d:number){
 g.box(k,x,z,y+.137,w+.79,.272,d+.79,0xdddaca)
 g.box(k,x,z,y+.282,w,.052,d,0x3f6c74)
 const n=Math.ceil(d/1.09)
 for(let i=0;i<=n;i++)g.box(k,x,z+d*i/n-d*.5,y+.322,w+.23,.029,.05,slate)
 for(const side of [-1,0,1])g.box(k,x+side*w*.342,z,y+.343,.048,.024,d+.206,slate)
}
function louvers(k:Kit,skin:Skin,t:Tier,col:number){
 each(k,t.ring,f=>{
  skin.wall(f,0,f.l,t.bottom,t.top,.077,col,2)
  const n=Math.max(1,Math.round(f.l/2.51))
  for(let j=0;j<=n;j++)post(f,j*f.l/n,t.bottom,t.top,.144,.076,.111,col)
  f.trim(t.top-.102,.067,.234,.314,zinc,'metal')
  f.trim(t.bottom+.123,.068,.217,.285,dark)
 })
}
function windows(f:Front,t:Tier,horizontal:number,vertical:number,width:number,gap:number,step=2){
 const h=(t.top-t.bottom)/t.count
 const bays=Math.max(1,Math.round(f.l/1.54))
 for(let i=1;i<t.count;i++)f.trim(t.bottom+h*i,.064,gap,.18,horizontal,'metal')
 for(let j=0;j<=bays;j+=step)post(f,j*f.l/bays,t.bottom,t.top,.082,width,.197,vertical)
}
function retail(k:Kit,skin:Skin,t:Tier,id:number){
 const frame=id===fulton?0x292e37:id===everly?0xc5c8c6:id===paxton?0xa4825c:id===alloy?0x5a534b:0x333a41
 const y=t.bottom,lo=y+5.09
 each(k,t.ring,(f,j)=>{
  if(f.l<2)return
  const podium=id===fulton
  const active=
   id===fulton?[0,1,5].includes(j):
   id===everly?[3,8,10].includes(j):
   id===paxton?j===0||j===2:
   id===dekalb?j===4:
   id===alloy?j>0:
   id===will?j===0||j===8:false
  const top=t.top
  const floorH=(top-y)/t.count
  const n=Math.max(2,Math.round(f.l/4.74))
  const w=f.l/n
  f.trim(top-.153,.089,.314,.282,frame,'metal')
  const streetLevel=Math.min(f.h(.01),f.h(f.l))
  if(podium){
   for(let i=2;i<=t.count;i++)f.trim(y+i*floorH-.26,.123,.581,.277,frame,'metal')
   const bays=Math.max(1,Math.round(f.l/1.54))
   for(let i=0;i<=bays;i+=2){
    post(f,i*f.l/bays,y+floorH*2-.4,top,.117,.574,.299,frame)
   }
  }else{
   for(let i=1;i<t.count;i++)f.trim(y+i*floorH-.061,.116,.306,.296,frame,'metal')
  }
  if(!active||f.l<4.65)return
  const lower=Math.min(lo,y+floorH*(podium?2:1))
  // Glazed shopfronts, recessed transoms, entry reveals and projecting louvers.
  skin.wall(f,0,f.l,streetLevel-1.21,lower-.2,.034,0x313339,4)
  f.trim(lower-.26,.178,.417,.308,frame,'metal')
  f.trim(lower-.025,.246,.043,.526,zinc,'metal')
  for(let i=0;i<=n;i++){
   const u=i*w
   post(f,u,streetLevel-.21,podium||id===everly?top:lower,.187,.221,.36,frame)
   if(i===n)break
   const x=u+w*.5,y0=f.h(x)+.05
   const high=lower-y0-.42
   if(high<2.27)continue
   const door=(i+1)%4===2||n<=3&&i===1
   f.box(x,y0+high*.5,.162,w-.22,high,.131,door?0x19313d:blue,'glass')
   f.box(x,y0+.086,.22,w-.15,.174,.19,slate)
   for(const sign of [-1,1])post(f,x+sign*w*.186,y0,y0+high,.26,.07,.104,dusk)
   f.box(x,lower-.793,.258,w-.156,.089,.079,dusk)
   if(!door)continue
   const wD=Math.min(w-.38,2.48),c=id===everly?zinc:slate
   const hD=Math.min(2.61,high-.16)
   f.box(x,y0+hD+.05,.277,wD+.192,.135,.234,c,'metal')
   for(const side of [-1,1]){
    f.box(x+side*wD/4,y0+hD*.5,.262,wD/2-.058,hD-.025,.073,0x1f2d33,'glass')
    post(f,x+side*wD*.5,y0,y0+hD+.102,.293,.13,.177,c)
    post(f,x+side*.034,y0,y0+hD,.301,.052,.112,c)
    post(f,x+side*.127,y0+.762,y0+1.62,.368,.027,.044,white)
   }
   if(f.l>18&&i===1){
    f.box(x,y0+hD+.293,.956,w+.24,.159,1.86,frame,'metal')
    f.box(x,y0+hD+.204,1.697,w-.68,.048,.094,0xfbdfa7,'lit')
    for(const side of [-1,1])k.beam(f.at(x+side*w*.39,y0+hD+1.42,.18),f.at(x+side*w*.39,y0+hD+.381,1.692),.039,c)
   }
  }
 })
}
function balconies(f:Front,t:Tier){
 const h=(t.top-t.bottom)/t.count
 for(let i=0;i<t.count;i++){
  const y=t.bottom+i*h
  for(const side of [-1,1]){
   const x=f.l*.5+side*(f.l*.5-2.305)
   f.box(x,y+.075,.72,4.37,.159,1.476,0x95968d)
   f.box(x,y+.068,1.451,4.42,.175,.079,dusk,'metal')
   f.box(x,y+1.12,1.427,4.427,.057,.082,slate,'metal')
   f.box(x,y+.62,1.415,4.295,.883,.066,0x36464b,'glass')
   for(const dx of [-2.15,2.15]){
    f.box(x+dx,y+.616,.719,.089,1.04,1.456,dark,'metal')
   }
  }
 }
}
function twoTowers(k:Kit,skin:Skin,tiers:Tier[]){
 for(const t of tiers.slice(1)){
  if(t.tag==='screen')continue
  const main=t.tag==='west'||t.tag==='east'
  const east=t.tag==='east',color=east?0xbb8754:dark,accent=east?0xcfa47a:0x4d5357
  each(k,t.ring,(f,j)=>{
   const h=(t.top-t.bottom)/t.count
   f.trim(t.top-.074,.088,.227,.34,main?color:zinc,'metal')
   if(!main){
    if(t.tag==='link'&&(j===1||j===3))return
    windows(f,t,slate,zinc,.105,.194)
    return
   }
   if(j===0||j===2){
    if(j===2)balconies(f,t)
    else windows(f,t,slate,zinc,.108,.16,3)
    f.trim(t.bottom+.06,.079,.228,.191,slate)
    return
   }
   // Alternating beam and pier emphasis suggests the two basket-weave skins.
   const n=Math.max(2,Math.round(f.l/1.54))
   const repeat=f.l/n
   const lower=t.bottom
   const u0=2*repeat,u1=(n-2)*repeat
   const seam=lower+h*7
   for(let i=0;i<t.count;i++){
    const y=lower+i*h
    const strip=east&&i===7
    f.box(f.l*.5,y+.017,.154,u1-u0+(strip?.02:.323),strip?.195:.436,.302,strip?slate:color,'metal')
    f.box(f.l*.5,y-.216,.118,u1-u0,.053,.213,east?0x85592e:coal)
    if(touch||i%2===0)continue
    for(let q=2;q<n-3;q+=4){
     const x=q*repeat+repeat
     f.box(x,y+.03,.31,repeat*2-.262,.342,.046,accent,'metal')
    }
   }
   for(let q=2;q<=n-2;q+=2){
    const u=q*repeat
    const hasBreak=east&&q>2&&q<n-3
    post(f,u,hasBreak?seam+.1:lower,t.top,.116,.354,.261,q%4===0?accent:color)
    if(hasBreak)post(f,u,lower,seam-h*.81,.142,.304,.274,color)
   }
   for(const x of [.13,f.l-.13]){
    post(f,x,lower,t.top,.11,.254,.246,slate)
   }
  })
 }
 for(const [x,z,w,d] of [[7,51,3,12],[16,50,8,2],[25,64,12,2.7],[30,55,2.4,10],[43,80,7,2],[54,81,3,9],[30,38,8,2]]){
  planters(k,F,x,z,27.28,w,d,Math.round(x+z))
 }
 planters(k,F,47.1,69.48,123.95,12.51,2.02,623)
 planters(k,F,12.6,41.3,98.84,12.46,1.86,625)
}
function theEverly(k:Kit,skin:Skin,tiers:Tier[]){
 const t=tiers[1],top=tiers[2],h=(t.top-t.bottom)/t.count
 each(k,t.ring,(f,i)=>{
  if(i%2===0){
   const edge=i===0?1.32:2.16
   skin.wall(f,edge,f.l-edge,t.bottom,t.top,.084,0xb9bdbe,1)
   for(const x of [edge,f.l-edge])post(f,x,t.bottom,t.top,.116,.167,.218,white)
   for(let j=1;j<8;j++)post(f,edge+(f.l-edge*2)*j/8,t.bottom,t.top,.129,.134,.139,j%3===1?fog:slate)
   for(let j=0;j<t.count;j+=4)f.trim(t.bottom+j*h,.133,.064,.17,zinc,'metal')
  }else{
   const n=Math.round(f.l/1.54),w=f.l/n
   const left=(i===1?n-15:4)*w
   const right=left+10*w
   for(let j=0;j<=n;j+=2)post(f,j*w,t.bottom,t.top,.055,.089,.122,zinc)
   for(let j=0;j<=5;j++)post(f,left+j*2*w,t.bottom,t.top,.142,.558,.378,pearl)
   for(let j=1;j<=t.count;j++){
    f.trim(t.bottom+j*h-.07,.075,.157,.283,fog,'metal')
    f.box((left+right)/2,t.bottom+j*h-.094,.131,right-left+.55,.539,.312,pearl)
   }
  }
  f.trim(t.top-.035,.139,.29,.372,white,'metal')
 })
 each(k,top.ring,(f,j)=>{
  if(j%2===0)return
  const left=j===1?0:f.l-15.2
  for(let i=0;i<=5;i++)post(f,left+i*3.039,top.bottom,top.top,.196,.45,.31,white)
  f.trim(top.top-.965,.241,.307,.396,white)
 })
 coveredPool(k,E,13.41,35.78,t.top+.053,6.34,13.72)
 for(const x of [5.52,21.42])planters(k,E,x,45.74,t.top+.054,3.05,2.13,Math.round(x*2))
}
function thePaxton(k:Kit,skin:Skin,tiers:Tier[]){
 for(const t of tiers.slice(1)){
  const office=t.tag==='office'
  if(t.tag==='screen')continue
  const h=(t.top-t.bottom)/t.count
  each(k,t.ring,(f,j)=>{
   if(j%2===1){
    skin.wall(f,1.17,f.l-1.17,t.bottom,t.top,.068,0x6f7374,4)
    for(let v=0;v<=t.count;v++)f.trim(t.bottom+v*h,.072,.103,.179,zinc)
    post(f,1.2,t.bottom,t.top,.139,.393,.217,bronze)
    post(f,f.l-1.2,t.bottom,t.top,.139,.393,.217,bronze)
    return
   }
   const gold=office?0x8b765a:0xb49165
   for(let i=0;i<=8;i++){
    const u=i*f.l/8
    post(f,u,t.bottom,t.top,.141,office?.318:.592,.31,gold)
    if(i>0&&i<8)post(f,u-.226,t.bottom,t.top,.292,.056,.053,0xd3b08a)
   }
   for(let v=0;v<=t.count;v++){
    const y=t.bottom+v*h
    if(v%2===1&&v!==t.count){f.trim(y,.072,.105,.131,slate);continue}
    f.trim(y-.092,.149,.385,.365,0xb89261,'metal')
    f.trim(y-.314,.088,.067,.264,0x534537)
   }
  })
 }
 for(const [y,z] of [[31.54,3.04],[49.52,10.13],[140.4,31.44]]){
  for(let j=0;j<3;j++)planters(k,P,5.46+j*10.92,z,y,7.34,1.35,j*11+13)
 }
}
function alloyBlock(k:Kit,skin:Skin,tiers:Tier[]){
 for(const t of tiers.slice(1)){
  if(t.tag==='screen')continue
  each(k,t.ring,(f,i)=>{
   f.trim(t.top-.119,.048,.263,.25,0x544e43,'metal')
   if(f.l<2.25)return
   windows(f,t,dark,0x645a50,.071,.114,2)
   if(i===0){
    const start=t.tag==='roof room'?.81:1.562
    skin.wall(f,start,f.l-start,t.bottom,t.top,.124,0x7e7972,4)
    post(f,start,t.bottom,t.top,.15,.27,.272,dusk)
   }
   const bays=Math.round(f.l/1.54)
   for(let j=0;j<=bays;j+=6)post(f,j*f.l/bays,t.bottom,t.top,.104,.191,.217,0x4c443b)
  })
 }
 coveredPool(k,A,34.04,-11.04,155.48,5.26,3.44)
 planters(k,A,45.26,-8.72,149.1,4.74,1.36,288)
}
function eightyNine(k:Kit,skin:Skin,tiers:Tier[]){
 for(const t of tiers.slice(1)){
  if(t.tag==='screen')continue
  const h=(t.top-t.bottom)/t.count
  each(k,t.ring,(f,i)=>{
   const side=Math.abs(f.dz)>.85
   windows(f,t,slate,coal,.113,.157,3)
   if(f.l<2.8)return
   f.trim(t.top-.215,.106,.456,.364,0xbcbcb5,'metal')
   if(t.count>3)f.trim(t.top-h-.141,.132,.428,.362,0xbcbcb5,'metal')
   if(side&&f.l>13){
    const n=Math.max(1,Math.round(f.l/1.54))
    for(let j=n-4;j>2;j-=5)post(f,j*f.l/n,t.bottom,t.top,.121,.446,.238,dark)
   }
  })
 }
 for(const [z,y] of [[47.45,24.47],[39.68,46.04],[33.42,64.64],[27.24,83.24],[21.43,101.84]]){
  for(let j=0;j<3;j++)planters(k,D,10.71+j*10.93,z,y,6.94,1.29,Math.round(y)+j)
 }
 const f=k.face(D.xy(.41,48.61),D.xy(44.67,55.51))
 f.trim(23.89,.563,.49,1.34,slate,'metal')
 for(const u of [5.9,12.33,18.76,25.19,31.62,38.05]){
  const y=f.h(u,.63)
  f.tube(u,y-.05,.65,.52,23.79-y,0x393d40,'metal')
 }
}
function theWilloughby(k:Kit,skin:Skin,tiers:Tier[]){
 const lower=tiers[1],recess=tiers[2],upper=tiers[3]
 skin.floor(lower.ring,lower.bottom-.036,0x504c47,W,0,true)
 skin.floor(upper.ring,upper.bottom-.036,0x23262b,W,0,true)
 // Concrete fins bridge the gap between the playing field and the lower tower.
 for(const [x,z] of [[5,4],[12.95,4.1],[8.56,12.15],[18.21,12.45],[12,22],[24.03,22],[11.71,33],[24.03,33],[11.67,44],[24.03,44],[11.71,54],[24.03,54],[11.72,64],[22.74,64]]){
  W.box(k,x,z,(lower.bottom+rt)/2,.91,lower.bottom-rt,2.35,0xa7a6a0)
  W.box(k,x,z,lower.bottom-.42,1.128,.87,3.39,0xbdbbb1)
 }
 W.box(k,15.62,47.28,(lower.bottom+rt)*.5,8.58,lower.bottom-rt,14.49,dark)
 W.box(k,13.34,18.48,(lower.bottom+rt)*.5,8.83,lower.bottom-rt,17.15,slate)
 for(const t of [lower,recess,upper]){
  each(k,t.ring,(f,i)=>{
   windows(f,t,0x37404a,0x5b676d,.066,.214,2)
   f.trim(t.top-.273,.08,.506,.238,0xb4b9b7,'metal')
   f.trim(t.bottom+.248,.083,.496,.344,t===recess?coal:fog,'metal')
   if(f.l>28){
    const u=i===3?f.l-6.412:6.411
    post(f,u,t.bottom,t.top,.141,.587,.364,0xb9bdb9)
   }
  })
 }
 // The silver rectangular screen continues to a narrow parapet blade.
 W.box(k,24.96,43.05,132.38,.225,9.65,44.82,0x9da3a3, 'metal')
 W.box(k,25.13,43.05,129.01,.078,.095,34.93,0xf1dfb9, 'lit')
}
function playingField(k:Kit,skin:Skin,base:Tier){
 skin.floor(base.ring,rt+.038,0x73736f,W)
 skin.floor(W.rect(28.25,-2.14,90.56,96.82),rt+.109,0x466b4b,W,3)
 each(k,base.ring,(f,j)=>{
  if(f.l>20||j===21){
   skin.wall(f,0,f.l,base.bottom-1.16,rt,.083,0x9c9c96,5)
   f.trim(rt-.328,.219,.705,.468,slate,'metal')
   f.trim(base.bottom+1.148,.142,.33,.412,zinc)
   const n=Math.round(f.l/5.63)
   for(let i=0;i<=n;i++)post(f,i*f.l/n,base.bottom-1.41,rt,.232,.308,.362,fog)
  }
 })
 const rail:Poly=[[28,-2.58],[90.86,-2.58],[90.86,97.17],[27.91,97.17],[27.91,68.1],[27.91,-2.58]]
 for(let i=1;i<rail.length;i++){
  const f=k.face(W.xy(...rail[i-1]),W.xy(...rail[i]))
  const n=Math.ceil(f.l/5.58)
  f.trim(rt+.604,0,1.22,.24,0x254a4d)
  for(let m=0;m<=n;m++){
   const h=(m%4===0&&i!==5)?10.81:6.86
   f.tube(m*f.l/n,rt,0,.127,h,dark,'metal','rod')
   if(h>10&&m>0&&m<n&&i<4){
    f.box(m*f.l/n,rt+h-.307,0,2.41,.775,.281,dark,'metal')
    for(let a=0;a<4;a++)f.box(m*f.l/n+(a-1.5)*.587,rt+h-.295,.158,.456,.595,.083,0xc2c1aa)
   }
  }
  for(const h of [1.32,3.64,6.86])f.trim(rt+h,0,.039,.046,dark)
 }
 // Raised concrete spectator benches, dugout canopies and compact stair houses.
 for(const [x,z,w,d] of [[12,-8.16,10,6.14],[50.1,-6.47,14.22,4.87],[72.5,98.22,13.93,1.96],[36.94,98.22,13.92,1.96]]){
  W.box(k,x,z,rt+1.03,w,2.13,d,slate)
  W.box(k,x,z,rt+2.21,w+.24,.227,d+.198,zinc)
 }
 for(let j=0;j<5;j++)W.box(k,53.62,-.98-j*.62,rt+.39+j*.31,21.94,.298,.725,0xb5b2a9)
}
