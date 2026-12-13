/** Hudson Avenue from Plymouth to Evans. The address, footprint and roof
 * controls are compiled by scripts/vinegar.py. See docs/VINEGAR.md. */
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Kit,Front,type Finishes,type V,type XZ,random} from './kit'
import {common} from './light'
import survey from '../data/vinegar.json'
type Plot=typeof survey[number]
const stone=0x988879,black=0x222624,iron=0x2b2927,brass=0xbf9257,oak=0x985329,cream=0xe9e2d0
const sides=[-1,1],mix=T.MathUtils.lerp
const tint=(c:number,s:number)=>new T.Color().setHex(c,T.NoColorSpace).multiplyScalar(s).getHex(T.NoColorSpace)
type Paint={brick:number,trim:number,join:number,sign:number,sash:number,shade:number}
const paint:Record<number,Paint>={
 49:{brick:0xa9543d,trim:0x4f4039,join:0x56352d,sign:0x53392b,sash:0x272422,shade:0x30261e},
 51:{brick:0xe0dfd6,trim:0x363331,join:0xe2ded2,sign:0xf0eee6,sash:0xd8d9d6,shade:0x3c3b39},
 53:{brick:0xc7ae86,trim:0xbba983,join:0x315547,sign:0x4c3c31,sash:0x29221e,shade:0x453932},
 55:{brick:0xe1bead,trim:0xa3686d,join:0x995d61,sign:0x8a5358,sash:0xd2b7a4,shade:0x965e63},
 57:{brick:0x93887d,trim:0xd1bd97,join:0x254038,sign:0x403d37,sash:0x302828,shade:0x8d8275},
 59:{brick:0xb2c8b6,trim:0x739580,join:0xe0cfaa,sign:0xd6c59e,sash:0xdcd6c8,shade:0xb1c6ae},
 50:{brick:0x9e4336,trim:0x714637,join:0x302e30,sign:0x333237,sash:0x272729,shade:0x3f3935},
 52:{brick:0xa84c32,trim:0x92644d,join:0x28546c,sign:0x2b4655,sash:0xd9cda6,shade:0x3f3831},
 54:{brick:0xad5037,trim:0xae8161,join:0x1f5441,sign:0x25553f,sash:0x2e2b28,shade:0x90322a}
}
const wet=(lot:Plot)=>lot.number===49?6:lot.number===51?1:[55,57,59,50].includes(lot.number)?2:0
export const vinegarBins=new Set(survey.map(s=>s.bin))
function frame(k:Kit,a:Plot){return k.face(a.origin as XZ,a.end as XZ)}

// Retain the full original footprint for the street and the lot lookup. The
// elevated colliders step over garage yards without making those yards towers.
export function adjustVinegar(rows:Block[]){
 for(const s of survey){
  const b=rows.find(b=>b[9]&&b[0]===s.bin)
  if(!b||!b[8].startsWith(s.number+' '))throw Error('Refresh Hudson Avenue controls after a change to BIN '+s.bin)
  if(rows.some(r=>r[0]===s.bin&&!r[9]))continue
  const [x,z]=s.origin,dx=s.end[0]-x,dz=s.end[1]-z,w=Math.hypot(dx,dz)
  const world=([u,v]:number[])=>[x+(dx*u+dz*v)/w,z+(dz*u-dx*v)/w]
  if(!b[7][0].some((v,i,r)=>i%2===0&&Math.hypot(v-x,r[i+1]-z)<.02))throw Error('Review changed footprint '+s.bin)
  const upper=s.parts.map(({run:[,,h,H]})=>Math.max(h,H))
  const min=Math.min(...upper)
  b[3]=min
  for(const [i,p] of s.parts.entries()){
   if(upper[i]-min<=.025)continue
   rows.push([b[0],b[1],min,upper[i],1,b[5],0,p.loops.map(loop=>[...loop].reverse().flatMap(world)),'',0])
  }
 }
}
const vs=/*glsl*/`
 attribute vec3 shade;
 attribute float surface;
 varying vec3 wp,wn,base;
 varying vec2 st;
 varying float kind;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  wn=normal;kind=surface;st=uv;base=shade;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }
`
const fs=common+/*glsl*/`
 uniform sampler2D brick;
 uniform sampler2D brickN;
 uniform samplerCube envTex;
 uniform vec3 probeCenter;
 uniform float reflectOn;
 varying vec3 wp,wn,base;
 varying vec2 st;
 varying float kind;
 float line(float d,float size,float aa){return 1.-smoothstep(size-aa,size+aa,abs(d));}
 void main(){
  vec3 c=base;
  vec3 n=normalize(wn);
  float mode=floor(kind+.5);
  float vis=visibility(wp,n);
  float dist=distance(cameraPosition,wp);
  float near=1.-smoothstep(84.,195.,dist);
  float grain=valueNoise(st*52.);
  float a=max(.0005,fwidth(st.y)*.55);
  vec3 eye=normalize(cameraPosition-wp);
  if(mode==5.){
   // Sash panes and curtains. The folded fabric sits behind the reflection.
   vec3 ref=reflect(-eye,n);
   vec3 env=skyColor(ref)*vec3(.79,.83,.88);
   if(reflectOn>.5&&probe<.5&&dist<195.){
    vec3 offset=wp-probeCenter;
    env=mix(env,textureCube(envTex,normalize(ref+offset/max(27.,length(offset)*1.97)),.57).rgb,near);
   }
   vec2 p=st+vec2(dot(eye.xz,vec2(-n.z,n.x)),eye.y)*.126/max(.35,abs(dot(eye,n)));
   float curtain=sin(p.x*43.+.16*sin(6.*p.y)+p.y*.18)+.32*sin(p.x*94.);
   float broad=sin(p.x*24.+.124*p.y);
   float seam=1.-.113*line(fract(p.x/.78+.01*sin(p.y))-.5,.012,.02);
   float roll=1.-.139*line(fract(p.y/.032)-.5,.14,min(a*25.,.47))*(1.-smoothstep(.004,.012,a))*step(.2,c.b-c.r);
   c*=mix(.97+.076*curtain,seam*roll*(.976+.081*curtain+.039*broad),step(.45,c.r));
   float f=pow(1.-sat(dot(n,eye)),4.);
   c=mix(illuminate(c,wp,n,.7,vis),env*vec3(.82,.88,.96),min(.92,.48+.4*f-.23*step(.45,c.r)));
   c+=vec3(1.,.863,.77)*pow(sat(dot(sun,ref)),235.)*vis*.45;
   gl_FragColor=vec4(finish(c,wp),1.);return;
  }
  if((mode==0.||mode==2.||mode==6.)&&near>.01){
   vec2 b=st/vec2(1.248,-1.48);
   vec3 detail=texture2D(brick,b).rgb;
   float l=dot(detail,vec3(.3,.5,.2));
   vec3 bn=2.*texture2D(brickN,b).rgb-1.;
   float raw=mode==2.?.39:1.;
   float rain=valueNoise(st*vec2(4.1,.58));
   float salt=valueNoise(st*.65)+.135*rain+.065*valueNoise(st*18.);
   float bare=mode==6.?1.:0.;
   vec2 cells=st/vec2(.208,.074);
   cells.x+=.5*mod(floor(cells.y),2.);
   c*=1.+near*(raw*(l-.438)*1.04+(rain-.5)*.101+(grain-.5)*.142);
   float edge=1.-smoothstep(.015,.066,a);
   float joint=min(abs(fract(cells.y)-.5)*.074,abs(fract(cells.x)-.5)*.208);
   float lime=1.-smoothstep(.002-a,.0065+a,joint);
   float chip=hash(floor(cells));
   c*=1.+near*(chip-.5)*.184*edge;
   c=mix(c,vec3(.661,.581,.508),lime*near*edge*raw*.511);
   float chalk=smoothstep(.765-.097*bare,.972-.103*bare,salt+.17*(chip+grain-1.)*edge);
   c=mix(c,c*.671+vec3(.344,.307,.281),chalk*near*(raw*.32+bare*.53));
   n=normalize(n+(vec3(n.z,0.,-n.x)*bn.x+vec3(0.,bn.y,0.))*.34*near);
  }else if(mode==1.){
   float course=fract(st.y/.145);
   c*=1.-.24*near*line(course-.086,.047,min(.163,a*5.6))+.06*near*line(course-.85,.08,.17);
   c*=.971+.039*grain+.045*hash(vec2(floor(st.y/.145),12.43));
  }else if(mode==7.){
   c*=.945+.093*valueNoise(st*.91)+.103*(grain-.5);
  }else if(mode==8.){
   vec2 tile=st/vec2(.311,.174);
   tile.x+=.5*mod(floor(tile.y),2.);
   c*=.917+.173*hash(floor(tile))-.164*line(fract(tile.y)-.12,.067,.087);
  }else if(mode==3.||mode==4.){
   float gap=line(fract(st.x/.936)-.5,.011,clamp(fwidth(st.x),.003,.22));
   c*=.84+.237*valueNoise(st*1.5)+.086*grain-gap*.20*near;
   if(mode==4.){
    vec2 tile=st/vec2(.267,.156);
    tile.x+=.5*mod(floor(tile.y),2.);
    c*=1.+(hash(floor(tile))-.5)*.19*near;
    c*=1.-.24*near*line(fract(tile.y)-.22,.073,.076);
   }
  }
  float ao=mix(.83,.97,smoothstep(8.4,11.,wp.y));
  gl_FragColor=vec4(finish(illuminate(c,wp,n,ao,vis),wp),1.);
 }`

class Skin{
 p:number[]=[];c:number[]=[];role:number[]=[];uv:number[]=[]
 tri(a:V,b:V,c:V,color:number,mode:number){
  const rgb=new T.Color().setHex(color,T.NoColorSpace)
  for(const [x,y,z] of [a,b,c]){
   this.p.push(x,y,z)
   this.c.push(rgb.r,rgb.g,rgb.b);this.role.push(mode)
   if(mode===3||mode===4)this.uv.push(x,z)
   else this.uv.push(Math.abs((b[0]-a[0])+(c[0]-a[0]))>Math.abs((b[2]-a[2])+(c[2]-a[2]))?x:z,y)
  }
 }
 quad(a:V,b:V,c:V,d:V,col:number,mode:number){
  this.tri(a,b,c,col,mode);this.tri(a,c,d,col,mode)
 }
 wall(f:Front,a:number,b:number,lo:number,hi:number,c:number,mode=0,d=0){
  if(b-a<.001||hi-lo<.001)return
  this.quad(f.at(a,lo,d),f.at(b,lo,d),f.at(b,hi,d),f.at(a,hi,d),c,mode)
 }
 mesh(palette:Finishes){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setAttribute('surface',new T.Float32BufferAttribute(this.role,1))
  g.setAttribute('shade',new T.Float32BufferAttribute(this.c,3))
  g.computeVertexNormals();g.computeBoundingSphere()
  const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:palette.lights}))
  m.name='Hudson Avenue · nine historic buildings'
  m.layers.enable(1)
  return m
 }
}

// Profile coordinates increase from left to right while facing Hudson, then
// into the lot. Preserve the narrow interior court and original party walls.
function shell(s:Plot,f:Front,S:Skin,belt:number){
 const n=s.number,color=paint[n].brick
 for(const [i,p] of s.parts.entries()){
  const [a,b,h,H]=p.run,roof=(v:number)=>mix(h,H,(v-a)/(b-a))
  const shape=p.loops.map(loop=>loop.map(([u,v])=>new T.Vector2(u,v)))
  const poly=shape.flat().map(({x,y})=>f.at(x,roof(y),-y))
  const pitched=Math.abs(H-h)/(b-a)>.24
  for(const [l,m,r] of T.ShapeUtils.triangulateShape(shape[0],shape.slice(1)))
   S.tri(poly[l],poly[m],poly[r],pitched?0x575351:n===51?0x928d80:0x736e66,pitched?4:3)
  for(const loop of p.loops)for(const [j,[u,v]] of loop.entries()){
   const [q,w]=loop[(j+1)%loop.length]
   if(!v&&!w)continue
   const seam=(Math.abs(v-w)<.0001)?
    Math.abs(v-a)<.0001?s.parts[i-1]?.run[3]:Math.abs(v-b)<.0001?s.parts[i+1]?.run[2]:null:null
   const corner=(!a&&((n===49&&u<.001&&q<.001)||(n===50&&u>f.l-.025&&q>f.l-.025)))
   const lo=corner?belt:seam??6.85
   if(lo>=Math.max(roof(v),roof(w))-.001)continue
   const south=n===54&&u<.055&&q<.055,north=n===51&&u<.055&&q<.055
   S.quad(f.at(u,lo,-v),f.at(q,lo,-w),f.at(q,roof(w),-w),f.at(u,roof(v),-v),south?0xa8674e:north?0x78726c:color,south?7:north?8:wet(s))
   if(corner){
    const side=n===49?f.kit.face(f.xz(u,-v),f.xz(0,-1.03)):f.kit.face(f.xz(f.l,-1.03),f.xz(q,-w))
    S.wall(side,0,side.l,6.85,belt,color,wet(s))
   }
  }
 }
 // Squat masonry flues and slate covers. The placement is schematic.
 for(const [u,v] of [[f.l-.4,n===51?5.4:6.7],...[49,53,55,57,59].includes(n)?[[.42,10.8]]:[]]){
  const [a,b,h,H]=s.parts.find(({run})=>v>=run[0]&&v<run[1])!.run
  const y=mix(h,H,(v-a)/(b-a))
  f.box(u,y+.41,-v,.57,1.4,.89,n===51?0x90604c:color)
  f.box(u,y+1.1,-v,.64,.14,.97,0x837666)
  for(const c of sides)f.tube(u,y+1.12,-v+c*.182,.24,.26,0x655b50,'metal','rod')
 }
}
function shutter(f:Front,x:number,y:number,d:number,w:number,h:number){
 f.box(x,y,d,w,h,.41,0xd5cfc0)
 f.box(x,y,d+.217,w-.058,h-.07,.023,0x514d45,'metal')
 for(let j=-2;j<=2;j++)f.box(x,y+j*h/6,d+.241,w-.054,.018,.026,0xadad9d,'metal')
 f.box(x-w*.37,y,d+.26,.046,h-.05,.024,stone)
}
// Actual recesses on the street wall. Reveals sit behind profiled lintels.
function sash(f:Front,F:Front,S:Skin,p:Paint,n:number,x:number,y:number,w:number,h:number,ac=false){
 const r=w*.5,mid=y+h*.5,j=n===51?.089:.053
 const blind=((Math.round(y*100+x*10)+n)%5+5)%5
 const cloth=[0x493930,0x3e372f,0x302a26,0x645b4e,0x8b8576][blind]
 S.wall(f,x-r,x+r,y,y+h,cloth,5,-.145)
 if(blind!==4)S.wall(f,x-r,x+r,y+h*(.55+blind*.071),y+h,[0x6f6b64,0x675c4a,0xb4b8af,0x968e78][blind],5,-.139)
 for(const a of sides){
  const d=n===51?.073:.01
  f.box(x+a*(r-.027),mid,-.065,.064,h+.04,.19,n===51?0xcbbda7:0x625347)
  F.box(x+a*(r-.078),mid,-.111,.047,h-.038,.052,p.sash)
  F.box(x,mid+a*(h*.5-.046),-.089,w,.079,.127,p.sash)
  if(n===51)f.box(x+a*(r+j*.4),mid,d,j,h+.073,.18,p.trim)
 }
 f.box(x,mid-.02,-.078,w-.041,.068,.069,p.sash)
 if(n===52)for(const a of sides){
  F.box(x+a*w*.139,mid,-.092,.019,h-.099,.041,p.sash)
  F.box(x,mid+a*h*.244,-.094,w-.056,.019,.04,p.sash)
 }
 const cap=n===52||n===54?0x7f6351:p.trim
 f.box(x,y-.033,.034,w+.183,.095,.195,cap)
 f.box(x,y+h+.071,.041,w+.245,n===51?.083:.165,.177,cap)
 if(n===49||n===51||n===55){
  F.box(x,y+h+.178,.081,w+.281,.058,.22,p.trim)
  F.box(x,y-.089,.008,w+.085,.062,.093,tint(cap,.65))
 }
 if(ac)shutter(F,x,y+.174,.103,.636,.36)
}
function cornice(f:Front,F:Front,n:number,top:number){
 const p=paint[n],w=f.l
 if(n>=57){
  f.trim(top-.28,.048,.67,.23,p.brick)
  f.trim(top-.71,.091,.1,.28,p.brick)
  for(let j=0;j<36;j++)F.box((j+.5)*w/36,top-.805,.071,.091,.18,.166,p.brick)
  for(const x of [.72,w-.72,w/2])f.box(x,top+.085,-.095,x===w/2?2.82:.51,.33,.33,p.brick)
  f.box(w/2,top+.232,-.08,2.844,.062,.39,p.trim)
  return
 }
 const h=n===51?.31:n===53?.72:n===55?.57:.44
 f.trim(top-h*.5,0,h,.192,p.shade)
 f.trim(top+.021,.131,.121,.445,tint(p.shade,1.08))
 f.trim(top-h-.018,.073,.076,.284,p.shade)
 F.trim(top-.11,.094,.065,.353,tint(p.shade,.7))
 if(n===53||n===55){
  for(let j=0;j<4;j++){
   const x=.21+(w-.42)*j/3
   F.box(x,top-h*.6,.14,.28,h*.93,.31,p.shade)
   F.box(x,top-h*.46,.23,.216,h*.72,.261,tint(p.shade,1.15))
   F.box(x,top-h*.37,.322,.262,.091,.118,p.trim)
   F.box(x,top-h-.107,.089,.216,.137,.231,p.shade)
  }
  if(n===53){
   f.trim(top+.093,.152,.047,.411,0x38504c)
   for(const a of sides)for(let j=1;j<=18;j++){
    const b=j%2?.24:.421
    F.box(w*.5+a*(w-b)*.5,top-h-.167-(j-1)*.363,.047,b,.331,.127,0xc1ae86)
   }
  }
 }
 const count=n===51?11:n===55?16:Math.round(w*4.21)
 for(let k=0;k<count;k++)F.box((k+.5)*w/count,top-(n===51?.225:.179),.136,n===51?.121:.1,n===51?.32:.129,.183,p.shade)
}
function upper(f:Front,F:Front,S:Skin,s:Plot,belt:number){
 const n=s.number,p=paint[n],w=f.l,top=s.parts[0].run[2]
 const leaves=n>=57?3:2,row=(top-belt-(leaves===3?.93:n===53?.904:n===51?.387:.62))/leaves
 const centers=n===53?[.166,.432,.814]:n===54?[.203,.51,.806]:[.186,.496,.805]
 const ys=[]
 let y=belt
 for(let i=0;i<leaves;i++){
  const last=i===leaves-1
  const h=Math.min((last?.56:.64)*row,last?1.72:1.973)
  const sill=belt+i*row+(row-h)*.497
  const width=w*(n===51?.145:n===53?.154:n===50?.149:.138)
  const x=centers.map(a=>a*w)
  S.wall(f,0,w,y,sill,p.brick,wet(s))
  let a=0
  for(const [j,u] of x.entries()){
   S.wall(f,a,u-width/2,sill,sill+h,p.brick,wet(s))
   sash(f,F,S,p,n,u,sill,width,h,((n===50||n===57)&&!i&&j===1)||(n===50&&last&&j===0)||(n===57&&last&&j===0)||(n===54&&last&&j===2))
   a=u+width/2
  }
  S.wall(f,a,w,sill,sill+h,p.brick,wet(s))
  y=sill+h
  ys.push(sill)
 }
 S.wall(f,0,w,y,top,p.brick,wet(s))
 cornice(f,F,n,top)
 return ys
}

// Storefront partitions are proportional readings from dated photographs.
// D = double-leaf, d = single-leaf, r = recessed pair, g = timber gallery,
// m = solid pier, w = glazed display. No business identity is inferred.
type Bay=[number,string,number?]
const bays:Record<number,Bay[]>={
 49:[[.36,'m'],[.64,'w'],[.93,'w'],[1,'m']],
 51:[[.026,'m'],[.31,'D'],[.672,'w',2],[.73,'m'],[.946,'d'],[1,'m']],
 53:[[.041,'m'],[.265,'d'],[.731,'w',2],[.959,'d'],[1,'m']],
 55:[[.039,'m'],[.193,'d'],[.245,'m'],[.493,'w'],[.711,'r'],[.958,'w'],[1,'m']],
 57:[[.053,'m'],[.231,'D'],[.278,'m'],[.68,'w',2],[.75,'m'],[.94,'d'],[1,'m']],
 59:[[.028,'m'],[.251,'D'],[.5,'g'],[.745,'r'],[1,'m']],
 50:[[.094,'m'],[.679,'w',4],[1,'m']],
 52:[[.054,'m'],[.23,'d'],[.295,'m'],[.705,'w',2],[.77,'m'],[.946,'d'],[1,'m']],
 54:[[.08,'m'],[.318,'D'],[.743,'w',3],[.934,'d'],[1,'m']]
}
function threshold(f:Front,x:number,y:number,w:number,wood:number){
 const g=f.h(x,.31),risers=Math.max(1,Math.min(3,Math.round((y-g)/.165)))
 const rise=(y-g)/risers
 for(let j=0;j<risers;j++){
  const top=y-j*rise,d=.273*(j+1),bottom=Math.min(g-.217,f.h(x,d)-.2)
  f.box(x,(top+bottom)*.5,d-.132,w+.095,top-bottom,.268,wood)
  f.box(x,top-.017,d-.115,w+.13,.043,.319,tint(wood,1.17))
 }
}
function entry(f:Front,F:Front,S:Skin,n:number,a:number,b:number,ground:number,head:number,key:string){
 const p=paint[n],col=n===53?oak:p.join
 const x=(a+b)*.5,w=b-a,d=key==='r'?-.41:n===57?-.281:-.144
 const count=key==='d'?1:2,step=n===57||n===51||n===59?.38:n===55?.115:.206
 const y=ground+step,end=Math.min(head-.28,y+2.235)
 const blank=n===59&&key==='r'
 S.wall(f,a,b,ground-.62,head,tint(p.join,.69),2,d-.04)
 f.box(x,y-.157,d*.5,w,.311,-d+.032,n===49||n===51?0x92533a:stone)
 for(const z of [a,b]){
  f.box(z,(head+ground)*.5,d*.5,.088,head-ground,-d+.116,p.join)
  F.box(z,(head+ground)*.5,.078,.149,head-ground,.063,tint(p.join,.881))
 }
 f.box(x,head-.045,d*.5,w,.087,-d+.052,p.join)
 f.box(x,end+.05,d+.079,w,.103,.187,p.join)
 S.wall(f,a+.054,b-.054,end,head-.074,0x292624,5,d-.015)
 if(n===52||n===55||n===59)F.box(x,(head+end)*.5,d+.096,.045,head-end,.055,p.join)
 for(let j=0;j<count;j++){
  const u=a+(j+.5)*w/count,l=w/count-.069
  const low=blank?end:n===52?end-.55:n===49?y+.57:n===57?y+.64:y+.861
  f.box(u,(y+end)*.5,d+.019,l,end-y,.064,col)
  for(const side of sides)F.box(u+side*(l*.5-.039),(y+end)*.5,d+.08,.078,end-y,.083,tint(col,.889))
  const panels=n===52?4:1
  for(let k=0;k<panels&&!blank;k++){
   const q=(l-.16)/panels
   S.wall(f,u-l*.5+.098+k*q,u-l*.5+.06+(k+1)*q,low,end-.166,n===55?0xbbb0a3:n===51?0x746558:0x312922,5,d+.059)
  }
  const divisions=blank?3:n===57||n===52?2:1
  for(let k=0;k<divisions;k++){
   const size=(low-y-.136)/divisions
   F.box(u,y+.086+size*(k+.5),d+.074,l-.147,size-.071,.062,tint(col,.679))
   F.box(u,y+.086+size*(k+.5),d+.109,l-.196,size-.133,.044,tint(col,.929))
  }
  F.box(u,end-.08,d+.08,l,.126,.082,col)
  if(!blank){
   const lock=u+(j?-1:1)*(l*.5-.077)
   F.box(lock,y+1.046,d+.132,.057,.207,.033,iron,'metal')
   F.box(lock,y+1.067,d+.177,.032,.138,.084,brass,'metal')
  }
 }
 threshold(f,x,y,w,n===49||n===51?0x92533a:stone)
}
function display(f:Front,F:Front,S:Skin,n:number,a:number,b:number,ground:number,head:number,count:number){
 const p=paint[n],x=(a+b)*.5,w=b-a,d=n===54||n===59?.223:n===49?.069:.007
 const low=ground+(n===54?.44:n===51?.979:n===52?.665:.764)
 const trans=head-(n===51?.27:n===49?.171:.548)
 S.wall(f,a,b,ground-.7,head,p.join,2,d-.158)
 f.box(x,(low+ground)*.5-.255,d,w,low-ground+.51,.165,p.join)
 for(const side of sides){
  f.box(x+side*w*.5,(head+ground)*.5,d*.5,.151,head-ground,d+.278,p.join)
  F.box(x+side*w*.5,(head+low)*.5,d+.159,.11,head-low,.064,tint(p.join,1.129))
  if(d>.2){
   const z=x+side*w*.5
   F.box(z,ground+.226,.151,.113,.509,.419,p.join)
  }
 }
 for(let j=0;j<count;j++){
  const l=a+j*w/count,r=l+w/count,u=(l+r)*.5
  const cloth=n===50?0x786961:n===51?0x82786b:n===57?0xbfbfb5:n===54?0x706051:0xd4c4ac
  S.wall(f,l,r,low,trans,cloth,5,d+.035)
  S.wall(f,l,r,trans,head,n===49?0x9d8d7e:0x302922,5,d+.035)
  if(j)f.box(l,(head+low)/2,d+.103,.084,head-low,.156,p.join)
  F.box(u,ground+(low-ground)*.5,d+.103,r-l-.159,low-ground-.144,.051,tint(p.join,.737))
  F.box(u,ground+(low-ground)*.5,d+.128,r-l-.249,low-ground-.246,.033,tint(p.join,.933))
  if(n===55||n===51){
   F.box(u,(head+trans)*.5,d+.083,.052,head-trans,.068,p.join)
   for(const sign of sides)F.box(u+(r-l)*sign*.36,(low+trans)*.5,d+.102,.035,trans-low,.045,p.join)
  }
 }
 f.box(x,low-.022,d+.109,w,.123,.213,p.join)
 f.box(x,trans,d+.115,w,.081,.15,p.join)
 f.box(x,head-.027,d+.075,w,.132,.171,p.join)
 if(n===51){
  const rand=random(151)
  for(let k=0;k<9;k++){
   const u=x-.899+rand()*1.72
   F.box(u,low+.178+rand()*1.27,d+.041+k*.003,.24+rand()*.093,.163+rand()*.163,.004,[0x8a574a,0x496066,0xb9aa92,0xc9b885,0x305749][k%5])
  }
 }
 if(n===50){
  for(let k=1;k<23;k++)F.box(a+w*k/23,(head+low)*.5,.219,.019,head-low,.02,iron,'metal')
  for(let j=1;j<5;j++)F.box(x,low+(head-low)*j/5,.215,w,.021,.033,iron,'metal')
 }
}
function shop(f:Front,F:Front,S:Skin,s:Plot,belt:number){
 const n=s.number,p=paint[n],w=f.l,head=belt-(n===49?.551:n===51?.397:.48)
 const corner=n===49||n===50
 const start=n===49?1.073:0,end=n===50?w-1.073:w
 if(corner){
  const door=n===49?f.kit.face(f.xz(0,-1.03),f.xz(start)):f.kit.face(f.xz(end),f.xz(w,-1.03))
  entry(door,F.kit.face(door.a,door.b),S,n,0,door.l,door.h(door.l*.5),head,'d')
  S.wall(door,0,door.l,head,belt,p.join)
  const u=n===49?.04:w-.04,ground=f.h(u)
  f.tube(u,ground-.14,.04,.171,head-ground+.23,p.join,'metal')
  for(const [height,dia,depth] of [[ground-.14,.256,.541],[ground+.36,.313,.057],[head-.29,.227,.136],[head-.161,.292,.077],[head-.094,.353,.114]])
   F.tube(u,height,.04,dia,depth,p.join,'metal','rod')
  f.box(u,(belt+head)/2,-.55,.338,belt-head,1.406,p.sign)
 }
 let a=start
 for(const [frac,type,count=1] of bays[n]){
  const b=Math.min(end,w*frac),x=(a+b)*.5,g=f.h(x,.21)
  if(type==='m'){
   const c=n===59?p.join:p.brick
   S.wall(f,a,b,6.85,belt,c,wet(s))
   f.box(x,g-.04,.031,b-a,.59,.133,n===50||n===52||n===54?c:stone)
   if(n===59||n===55)for(let k=0;k<7;k++)F.box(x,g+.453+.419*k,.021,b-a,.024,.04,tint(c,.759))
  }else if(type==='g'||type==='w')display(f,F,S,n,a,b,g,head,count)
  else entry(f,F,S,n,a,b,g,head,type)
  a=b
 }
 S.wall(f,start,end,head,belt,p.brick,wet(s))
 f.trim((head+belt)*.5,.067,belt-head,.257,p.sign)
 f.trim(belt+.017,.162,.079,.428,tint(p.sign,1.115))
 f.trim(head+.022,.112,.083,.343,tint(p.sign,.829))
 if(n===49||n===50||n===52||n===54){
  f.trim(head+.19,.259,.233,.36,p.sign)
  S.quad(f.at(0,head+.249,.492),f.at(w,head+.249,.492),f.at(w,belt+.062,.089),f.at(0,belt+.062,.089),n===49?0x483a32:0x363938,3)
  f.trim(head+.251,.461,.036,.071,black)
 }
 if(n===54)for(let j=0;j<19;j++)F.box((j+.5)*w/19,head-.061,.111,.118,.146,.167,p.sign)
 if(n===55)for(const frac of [.358,.841]){
  const x=frac*w,g=f.h(x)
  F.box(x,g+.727,.28,1.23,.216,.371,0x4c3430)
  for(let j=0;j<9;j++){
   const u=x+(j-4)*.134
   F.kit.put('hedge',...f.at(u,g+.859,.327),.218,.216,.276,0x364423,'foliage',j)
  }
 }
}

// Narrow iron flights and working landings. At 51 the top flight clears
// the low, lightly pitched roof. The longer flight at 59 faces Evans.
function escape(F:Front,x:number,w:number,landings:number[],top:number,ground:number){
 const steel=0x302e2c
 const rod=(a:number[],b:number[],d:number)=>F.kit.beam(F.at(a[0],a[1],a[2]),F.at(b[0],b[1],b[2]),d,steel,'metal','box')
 for(const [j,y] of landings.entries()){
  const upper=landings[j+1]??top+.225
  for(const sign of sides){
   const u=x+sign*(w*.5-.029)
   F.box(u,y-.053,.505,.059,.113,1.069,steel,'metal')
   F.box(u,y+.904,.504,.034,.036,1.073,steel,'metal')
   rod([u,y-.641,0],[u,y-.059,.862],.039)
   for(let i=0;i<6;i++)F.box(u,y+.444,.142+.171*i,.022,.926,.021,steel,'metal')
  }
  F.box(x,y-.04,1.022,w,.129,.061,steel,'metal')
  F.box(x,y+.905,1.033,w,.043,.043,steel,'metal')
  F.box(x,y-.052,.084,w,.11,.086,steel,'metal')
  const n=Math.ceil(w/.17)
  for(let i=0;i<n;i++){
   const u=x+w*((i+.5)/n-.5)
   F.box(u,y+.463,1.029,.018,.886,.021,steel,'metal')
   if(i<.65*n||j===0)F.box(u,y-.046,.509,.053,.048,.996,steel,'metal')
  }
  const a=x-w*.266,b=j===landings.length-1?a:x+w*.29
  for(const d of [.34,.899])rod([a,y,d],[b,upper,d],.043)
  const steps=Math.ceil((upper-y)/.25)
  for(let i=1;i<=steps;i++)F.box(mix(a,b,i/steps),mix(y,upper,i/steps),.621,a===b?.038:.131,.036,.589,steel,'metal')
  if(a!==b)rod([a,y+.621,.914],[b,upper+.629,.914],.03)
  if(j===0){
   const g=ground+1.563
   for(const u of [x+w*.259,x+w*.259+.472])F.box(u,(g+y)*.5,1.078,.033,y-g,.036,steel,'metal')
   for(let k=0;k<Math.floor((y-g)/.252);k++)F.box(x+w*.259+.235,g+k*.252,1.082,.492,.023,.027,steel,'metal')
  }
 }
}
function gable(f:Front,F:Front,S:Skin,s:Plot,ys:number[],belt:number){
 const n=s.number,p=paint[n],w=f.l
 if(n===51)escape(F,w*.757,1.693,[ys[0]-.227,ys[1]-.227],s.parts[0].run[2],f.h(w*.757))
 if(![49,50,59].includes(n))return
 const len=n===59?13.47:s.parts[0].run[1],left=n===49
 const wall=left?f.kit.face(f.xz(0,-len),f.xz(0)):f.kit.face(f.xz(w),f.xz(w,-len))
 const fine=F.kit.face(wall.a,wall.b)
 const windows=n===59?[1.668,7.332,8.716,11.664]:n===50?[2.82,7.21,10.9]:[2.665,5.741,9.466]
 for(const [i,y] of ys.entries())for(const [j,u] of windows.entries()){
  const blank=n===59&&(j===0||j===3)
  const h=i===ys.length-1?1.454:1.664
  if(blank){
   fine.box(u,y-.067,.052,1.139,.09,.174,p.trim)
   fine.box(u,y+h+.094,.052,1.3,.17,.167,p.trim)
   for(const sign of sides)fine.box(u+sign*.507,y+h*.5,.026,.088,h+.11,.061,p.brick)
   S.wall(wall,u-.489,u+.489,y,y+h,tint(p.brick,.825),2,.011)
  }else{
   const r=.482
   S.wall(wall,u-r,u+r,y,y+h,n===50?0x5e574d:0x3d362d,5,.036)
   fine.box(u,y+h*.5,.059,.993,.062,.051,p.sash)
   for(const sign of sides)fine.box(u+sign*r,y+h*.5,.062,.062,h,.116,p.sash)
   wall.box(u,y-.048,.07,1.128,.108,.191,p.trim)
   wall.box(u,y+h+.055,.053,1.16,.124,.149,p.trim)
  }
 }
 if(n===59){
  escape(fine,7.998,3.072,ys.map(y=>y-.264),24.77,wall.h(7.998))
  garageDoors(f.kit.face(f.xz(w,-len),f.xz(w,-22.97)),p.trim,0x796448)
 }else if(n===49||n===50){
  for(const u of n===49?[4.642,7.801,11.353]:[3.156,6.165,9.134]){
   const g=wall.h(u)
   S.wall(wall,u-.56,u+.56,g+.873,belt-.681,0x433834,5,.031)
   wall.box(u,g+.767,.081,1.271,.133,.198,p.trim)
   wall.box(u,belt-.593,.081,1.243,.131,.199,p.trim)
   for(let j=-3;j<=3;j++)fine.box(u+j*.143,(g+belt+.23)*.5,.103,.026,belt-g-1.498,.045,iron,'metal')
   // Low basement vents seated in the raised plinth.
   wall.box(u,g+.253,.03,.622,.29,.109,iron)
   for(let j=-2;j<=2;j++)fine.box(u+j*.113,g+.262,.094,.041,.291,.022,stone)
  }
 }
}
// Details identified separately in the LPC survey. Modern photographs take
// precedence for subsequent changes, notably the extra story at 53.
function garageDoors(f:Front,trim:number,wood:number){
 const span=f.l*.39
 for(const x of [f.l*.269,f.l*.731]){
  const g=f.h(x),head=g+2.91
  f.box(x,g+1.413,.021,span,3.011,.181,tint(wood,.66))
  for(const sign of sides){
   const u=x+sign*span*.249
   f.box(u,g+1.425,.123,span*.459,2.851,.093,wood)
   for(let i=0;i<3;i++)f.box(u,g+.376+i*.728,.178,span*.381,.603,.033,tint(wood,.829))
   f.box(u,g+2.453,.168,span*.39,.439,.051,0x423d37)
   f.box(u,g+2.45,.204,.056,.484,.064,wood)
   f.box(x+sign*.081,g+1.275,.224,.068,.203,.072,iron,'metal')
  }
  f.box(x,head+.104,.137,span+.269,.191,.261,trim)
 }
}
function bed(F:Front,x:number,w:number,brick:number,run=.463){
 const g=F.h(x,.29),y=g+.22
 F.box(x,g-.082,run*.5,w,.58,run,brick)
 F.box(x,y,run*.5,w+.017,.065,run+.02,tint(brick,1.098))
 F.box(x,y+.036,run*.5,w-.123,.038,run-.102,0x3d362a)
 const count=Math.ceil(w*3)
 for(let i=0;i<count;i++){
  F.kit.put('hedge',...F.at(x+w*((i+.5)/count-.5),y+.16,run*.484),.437,.421+.16*Math.sin(i*3.491),.412,i%2?0x404626:0x534938,'foliage',i)
 }
}
function external(f:Front,F:Front,S:Skin,s:Plot,ys:number[],belt:number){
 const w=f.l,n=s.number,c=paint[n]
 if(n===49||n===50){
  const door=n===49?F.kit.face(f.xz(0,-3.346),f.xz(0,-2.015)):F.kit.face(f.xz(w,-11.018),f.xz(w,-12.379))
  const g=door.h(door.l/2),head=g+2.859
  door.trim(g+1.471,.031,2.81,.191,tint(c.join,.843))
  door.trim(head+.146,.091,.17,.226,c.trim)
  S.wall(door,.175,door.l-.175,g+1.285,head-.197,0x392f2b,5,.137)
  for(const u of [.054,door.l-.054])door.box(u,g+1.416,.126,.13,2.901,.183,c.trim)
  door.box(.172,g+1.151,.21,.044,.194,.099,brass,'metal')
  threshold(door,door.l*.5,g+.302,door.l,stone)
  const garage=n===49?f.kit.face(f.xz(0,-23.143),f.xz(0,-14.212)):f.kit.face(f.xz(w,-13.81),f.xz(w,-21.575))
  garageDoors(garage,c.trim,n===49?0x594231:0x624e3b)
  if(n===49)bed(F,w*.467,2.689,0x874930)
  if(n===50){
   bed(F,w*.415,2.142,0x624332)
   const side=F.kit.face(f.xz(w),f.xz(w,-13.72))
   for(const y of [belt+.169,ys[1]-.411])for(const u of [.664,4.847,9.045,12.18]){
    for(const z of [-1,1])side.kit.beam(side.at(u-.108,y+z*.113,.059),side.at(u+.109,y-z*.112,.059),.032,iron,'metal','box')
   }
   // Number only, as shown beside the angled corner.
   F.box(w-.148-1.08,g+1.517,.023,.362,.169,.07,0x5e4128)
   F.kit.text(F,w-1.228,g+1.517,.061,.276,.14,'50','#ddbb7c')
  }
 }else if(n===52){
  bed(F,w*.357,1.434,0x944733,.547)
  bed(F,w*.646,1.064,0x914833,.547)
 }else if(n===54){
  const y=ys[1]-.296
  for(const frac of [.111,.448,.824]){
   const u=frac*w
   F.kit.beam(F.at(u,y,.009),F.at(u,y,.056),.177,0xb5987c,'matte','tube')
   F.kit.beam(F.at(u,y,.058),F.at(u,y,.084),.069,iron,'metal','rod')
  }
  for(let i=0;i<=3;i++){
   const u=w*(.318+.425*i/3)
   F.box(u,belt-.75,.335,.099,.507,.146,c.join)
   F.box(u,belt-.618,.331,.204,.183,.161,c.join)
  }
 }else if(n===55){
  F.trim(f.h(w*.5)+.006,.266,.113,.524,0x827968)
 }else if(n===57){
  const u=w*.263,y=f.h(u)+1.37
  F.box(u,y,.104,.316,.616,.183,iron,'metal')
  for(let j=0;j<3;j++)F.box(u,y-.124+.164*j,.206,.248,.026,.029,0x897866,'metal')
 }
}
function treeGuards(k:Kit){
 // Compact three-sided iron tree guards. The house-facing side stays open.
 for(const [x,z,side] of [[166.63,-1385.78,1],[165.83,-1373.34,1],[164.73,-1351.02,1],[157.24,-1379.33,-1],[156.78,-1371.11,-1]]){
  const world=(u:number,v:number,dh:number):V=>{
   const px=x+u*side-.046*v,pz=z+v+.046*u*side
   return [px,k.terrain.at(px,pz)+dh,pz]
  }
  const corners=[[-.369,-.756],[-.369,.756],[.486,.756],[.486,-.756]]
  for(const [u,v] of corners)k.beam(world(u,v,-.071),world(u,v,.363),.037,iron,'metal','box')
  for(const [a,b,n] of [[0,1,4],[1,2,2],[3,0,2]]){
   const point=(i:number,y:number)=>world(mix(corners[a][0],corners[b][0],i/n),mix(corners[a][1],corners[b][1],i/n),y)
   for(const y of [.065,.322])k.beam(point(0,y),point(n,y),.029,iron,'metal','box')
   for(let j=0;j<n;j++)for(const y of [.066,.322])k.beam(point(j,y),point(j+1,.388-y),.019,iron,'metal','box')
  }
 }
}
function streetside(k:Kit){
 const poles:XZ[]=[[166.54,-1382.96],[165.114,-1355.365]]
 const link=(a:V,b:V,sag:number,w:number)=>{
  const top=(t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-sag*4*t*(1-t),mix(a[2],b[2],t)]
  for(let j=0;j<9;j++)k.beam(top(j/9),top((j+1)/9),w,black,'metal','box')
 }
 for(const [i,[x,z]] of poles.entries()){
  const h=k.terrain.at(x,z)
  k.pole(x,h-.15,z,.237,9.378-i*.74,0x654834,'bark','rod')
  for(let j=0;j<3;j++)k.pole(x,h+6.732-j*.233,z,.257,.057,0x433932,'metal','rod')
  k.box(x-.061,h+5.798,z,.262,.389,.272,0x77786b)
  for(let j=0;j<2;j++)link([x,h+6.67-j*.23,z],[x+2.44,h+4.77+j*.34,z+(j?6.293:-4.761)],.531,.027)
 }
 for(let i=0;i<4;i++){
  const y=[17.044,15.292,14.95,14.814][i]
  link([poles[0][0],y,poles[0][1]],[poles[1][0],y-.277,poles[1][1]],[.984,.78,.812,1.093][i],i===1?.046:.021)
 }
 treeGuards(k)
 const grille=k.face([168.8,-1383.69],[168.76,-1382.84])
 const h=grille.h(0)
 for(let j=0;j<9;j++)grille.box((j+.5)*grille.l/9,h+1.138,-.21,.034,2.311,.052,iron,'metal')
 for(const y of [.218,1.92,2.171])grille.trim(h+y,-.22,.053,.061,iron,'metal')
}
// Keep silhouettes, roof planes and every street pane in the base mesh.
// Details are batched by material and cut off in two bounded distance bands.
export function vinegar(materials:Finishes,height:HeightField,rows:Block[]){
 const root=new T.Group(),S=new Skin(),base=new Kit(materials,height),near=new Kit(materials,height)
 root.name='Vinegar Hill · Hudson Avenue'
 for(const s of survey){
  if(!rows.some(b=>b[0]===s.bin&&b[9]))continue
  const f=frame(base,s),F=frame(near,s),n=s.number
  const belt=f.h(f.l*.5,.185)+(n===51?3.28:n>=57?4.061:n===53?3.82:3.628)
  shell(s,f,S,belt)
  const ys=upper(f,F,S,s,belt)
  shop(f,F,S,s,belt)
  gable(f,F,S,s,ys,belt)
  external(f,F,S,s,ys,belt)
 }
 streetside(near)
 root.add(S.mesh(materials))
 const group=(k:Kit,name:string,r:number)=>{
  const level=new T.LOD(),g=k.flush(name)
  level.position.set(162,14,-1370)
  g.position.copy(level.position).negate()
  level.addLevel(g,0);level.addLevel(new T.Group(),r,.071)
  root.add(level)
 }
 group(base,'Hudson · architectural projections',touch?154:225)
 group(near,'Hudson · cast iron, rails and shop fittings',touch?79:115)
 return root
}
