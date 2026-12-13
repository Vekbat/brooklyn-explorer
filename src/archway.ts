/** Pearl Street and the Manhattan Bridge Archway, December 13, 2026.
 * The local station is fixed by the crossing of the Water Street and
 * Manhattan Bridge centerlines. All heights are metres NAVD88.
 * Survey references and approximations are in docs/ARCHWAY.md. */
import * as T from 'three'
import {type Block, type HeightField, touch} from './data'
import {Finishes, Front, Kit, random, type XZ, type V} from './kit'
import {common} from './light'
const norm=Math.hypot(.3876,.9218),dx=.3876/norm,dz=.9218/norm
const cx=-542.55+238.53*dx,cz=-1565.26+238.53*dz
const rad=7.0104,portal=6.5024,half=23.1648,spring=11.015
const pale=0xc7b9a3,cap=0xb8a991,granite=0xaba08e,ledge=0x948a7b,iron=0x342f2b
const pi=Math.PI,sides=[-1,1]
const world=(u:number,d:number):XZ=>[cx+u*dx-d*dz,cz+u*dz+d*dx]
const frame=(kit:Kit)=>kit.face([cx,cz],world(1,0))
const bearing=Math.atan2(dx,dz)
const stoneVert=/*glsl*/`
 attribute vec3 coord;
 attribute vec4 tone;
 varying vec3 wp,localPos;
 varying vec4 pigment;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  localPos=coord; pigment=tone;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }
`
const stoneFrag=common+/*glsl*/`
 varying vec3 wp,localPos;
 varying vec4 pigment;
 float seam(float v,float size){
  float a=clamp(.71*fwidth(v),.00009,.42);
  return (1.-smoothstep(size-a,size+a,abs(fract(v+.5)-.5)))*(1.-smoothstep(.18,.42,a));
 }
 void main(){
  vec3 p=localPos;
  vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
  vec3 plane=abs(normalize(cross(dFdx(p),dFdy(p))));
  float d=length(wp-cameraPosition);
  float nearDetail=1.-smoothstep(36.,118.,d);
  float mode=pigment.a;
  vec3 color=pigment.rgb;
  float depth=(mode>5.5?0.:1.)*(1.-smoothstep(18.,26.,abs(p.z)))*(1.-smoothstep(6.91,7.17,abs(p.x)));
  vec2 st=plane.y>.71?p.xz:vec2(plane.z>plane.x?p.x:p.z,p.y);
  if(mode>3.5&&mode<5.5){
   // Antique block roadbed. Two flat granite walks run along its sides.
   bool small=mode<4.5&&abs(p.x)<4.08;
   vec2 scale=small?vec2(.258,.142):(mode>4.5?vec2(.344,.174):vec2(.876,.607));
   vec2 tile=p.xz/scale;
   tile.x+=floor(tile.y)*.5;
   float r=hash(floor(tile));
   color*=small?vec3(.784,.731,.683):vec3(.945,.921,.899);
   color+=(small?.193:.097)*(r-.5);
   float gaps=max(seam(tile.x,.014),seam(tile.y,.025));
   float bevel=max(seam(tile.x-.032,.015),seam(tile.y-.037,.026));
   color*=.96+.074*valueNoise(p.xz*2.7)+.064*valueNoise(p.xz*29.)*nearDetail;
   color*=1.-.438*gaps+.161*bevel;
   if(mode<4.5){
    float line=abs(abs(p.x)-4.08);
    color*=1.-.42*(1.-smoothstep(.013,.039,line));
    color*=.75+.25*(1.-smoothstep(3.8,6.8,abs(p.x)));
   }
  }else if(mode>5.5&&mode<6.5){
   vec2 brick=st/vec2(.217,.073);
   brick.x+=.5*floor(brick.y);
   float age=hash(floor(brick));
   float mortar=max(seam(brick.x,.016),seam(brick.y,.053));
   color*=.813+.164*age+.142*valueNoise(st*vec2(.75,.344));
   color+=mortar*vec3(.15,.188,.17);
   color*=.75+.25*smoothstep(4.4,6.38,p.y);
  }else if(mode>10.5){
   color*=.751+.249*seam(p.y/.078,.16);
  }else if(mode>7.5&&mode<8.5){
   color*=.681+.301*valueNoise(p.zy*28.+p.x*13.)+.252*valueNoise(p.xz*49.+p.y*27.);
  }else if(mode<3.5){
   if(mode>1.5&&mode<2.5)st=vec2(p.z,atan(max(0.,p.y-11.015),p.x)*7.0104);
   if(mode<2.5){
    bool smoothCut=mode>.5&&mode<1.5;
    float row=(st.y-.213)/(smoothCut?.669:.6096);
    float spread=1.42+.46*hash(vec2(floor(row),20.47));
    float col=st.x/spread+.473*floor(row);
    float a=hash(floor(vec2(col,row)));
    float joint=max(seam(row,smoothCut?.029:.017),seam(col,smoothCut?.0001:.006));
    float lip=max(seam(row-.038,.018),seam(col-.012,.006));
    color*=.945+(smoothCut?.065:.137)*(a-.5)+.128*lip-.412*joint;
    color+=vec3(.046,.017,-.006)*(a-.43);
   }
   vec2 streak=st*vec2(.93,.134);
   float grit=valueNoise(st*17.)-.5;
   float age=valueNoise(streak);
   float tarnish=valueNoise(streak*vec2(5.,.71));
   float drip=max(0.,.59-age)*max(0.,.83-tarnish);
   color*=.771+.254*age+.118*tarnish+.161*grit*nearDetail;
   color-=vec3(.246,.219,.181)*drip;
   color*=.62+.38*smoothstep(4.13,6.14+.522*age,p.y);
  }
  vec3 c=illuminate(color,wp,n,.925-.489*depth,visibility(wp,n));
  // Warm reflected light and grazing pools on the vault. The exterior shape,
  // portal depth and winter sun determine the actual shadow boundaries.
  float chamber=(mode>5.5?0.:1.)*(1.-smoothstep(6.96,7.44,abs(p.x)));
  float indoors=(1.-smoothstep(19.7,24.9,abs(p.z)))*chamber;
  vec2 surface=vec2(abs(p.x)-6.82,p.y-7.68);
  float runs=smoothstep(2.1,3.44,abs(p.z))*(1.-smoothstep(17.55,19.6,abs(p.z)));
  float fixtures=exp(-.58*length(surface))*pow(.5+.5*cos(2.19232*(abs(p.z)-.571)),2.)*runs;
  float ambient=(.16+.071*cos(p.z*.26)+.073*smoothstep(8.,15.,p.y));
  c+=color*vec3(1.,.634,.293)*(indoors*(ambient+fixtures*.465));
  if(mode>8.5&&mode<9.5)c=1.19*color;
  gl_FragColor=vec4(finish(c,wp),1.);
 }`

/** Local vertices keep the texture grain parallel to the ashlar courses. */
class Stonework{
 p:number[]=[]
 q:number[]=[]
 c:number[]=[]
 idx:number[]=[]
 constructor(public f:Front){}
 quad(a:V,b:V,c:V,d:V,color:number,kind=0){
  const i=this.q.length/3
  for(const v of [a,b,c,d]){
   this.q.push(...v);this.p.push(...this.f.at(...v))
   this.c.push((color>>16)/255,((color>>8)&255)/255,(color&255)/255,kind)
  }
  this.idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 solid(a:V[],b:V[],color:number,kind=0){
  this.quad(a[0],a[1],a[2],a[3],color,kind)
  this.quad(b[3],b[2],b[1],b[0],color,kind)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   this.quad(a[i],b[i],b[j],a[j],color,kind)
  }
 }
 box(x:number,y:number,d:number,w:number,h:number,length:number,color:number,kind=0){
  const points=(z:number):V[]=>[[x-w*.5,y-h*.5,z],[x+w*.5,y-h*.5,z],[x+w*.5,y+h*.5,z],[x-w*.5,y+h*.5,z]]
  this.solid(points(d-length*.5),points(d+length*.5),color,kind)
 }
 arch(origin:number,y:number,ri:number,ro:number,z:number,end:number,n:number,color:number,gap=.001,side=false){
  const point=(a:number,r:number,d:number):V=>side?[d,y+Math.sin(a)*r,origin+Math.cos(a)*r]:[origin+Math.cos(a)*r,y+Math.sin(a)*r,d]
  for(let j=0;j<n;j++){
   const a=pi*j/n+gap,b=pi*(j+1)/n-gap
   const span=(d:number)=>[point(a,ri,d),point(b,ri,d),point(b,ro,d),point(a,ro,d)]
   this.solid(span(z),span(end),j%5===0?color-0x060606:color,3)
  }
 }
 finish(name:string,shadows=true){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('coord',new T.Float32BufferAttribute(this.q,3))
  g.setAttribute('tone',new T.Float32BufferAttribute(this.c,4))
  g.setIndex(this.idx);g.computeBoundingSphere()
  const mat=new T.ShaderMaterial({vertexShader:stoneVert,fragmentShader:stoneFrag,uniforms:this.f.kit.palette.lights,side:T.DoubleSide})
  const m=new T.Mesh(g,mat);m.name=name
  if(shadows)m.layers.enable(1)
  this.f.kit.group.add(m)
 }
}
const avg=(a:number,b:number)=>(a+b)*.5
function tunnel(st:Stonework){
 const f=st.f
 // Each longitudinal surface is a whole strip. No internal cheek faces
 // between arc facets. The visible arch and the collision crown agree.
 const top=32.74
 for(const sign of sides){
  st.box(sign*(rad+18.46)/2,(top+1)*.5,0,18.46-rad,top-1,half*2,granite)
  // Two changes of radius correspond to the shallow returns at each portal.
  for(const q of sides){
   st.box(sign*(rad+portal)/2,(spring+1)*.5,q*(half-1),rad-portal+.005,spring-.98,2.04,cap)
   st.box(sign*(rad-.12),(spring+1)*.5,q*18.04,.29,spring-1.0,.83,cap)
  }
 }
 const v=(a:number,z:number):V=>[rad*Math.cos(a),spring+Math.sin(a)*rad,z]
 for(let i=0;i<44;i++){
  const a=pi*i/44,b=pi*(i+1)/44
  st.quad(v(a,-half),v(b,-half),v(b,half),v(a,half),0xbeb19c,2)
  for(const q of sides){
   const x=rad*Math.cos(a),y=rad*Math.cos(b)
   st.quad(v(a,q*half),v(b,q*half),[y,top,q*half],[x,top,q*half],granite)
  }
 }
 st.quad([-rad,top,-half],[rad,top,-half],[rad,top,half],[-rad,top,half],granite)
 for(const q of sides){
  st.arch(0,spring,portal,rad+.027,q*(half-2.02),q*(half+.02),36,cap,0)
  st.arch(0,spring,rad-.251,rad+.066,q*17.62,q*18.46,32,cap,.0007)
  st.arch(0,spring,rad-.147,rad+.031,q*3.09,q*3.66,32,cap,.0005)
  // Granite reveals, upper courses and individually modeled arch stones.
  const face=half*q
  st.arch(0,spring,portal-.027,portal+.412,face-q*.034,face+q*.245,32,pale,.0011)
  st.arch(0,spring,portal+.405,portal+2.21,face+q*.021,face+q*.446,39,cap,.0023)
  st.arch(0,spring,portal+2.205,portal+2.358,face+q*.129,face+q*.543,38,granite,.0006)
  for(const sign of sides){
   const x=12.95*sign,h=(spring+1)*.5
   st.box(x,h,face+.27*q,8.33,spring-1,.69,granite)
   st.box(x,(32.74+spring)*.5,face+.282*q,8.33,32.74-spring,.66,granite,1)
   for(const [y,height,w,d,c] of [[5.22,1.82,8.51,.964,ledge],[6.22,.208,8.85,1.251,pale],[6.51,.347,8.73,1.41,granite],[6.79,.178,8.6,1.11,pale],[7.28,.82,8.44,.97,ledge],[7.86,.344,8.73,1.23,cap],[8.158,.262,8.871,1.29,pale],[10.53,.39,8.696,1.14,cap],[10.91,.355,8.872,1.252,pale],[11.146,.195,8.867,1.417,ledge]]){
    st.box(x,y,face+.345*q,w,height,d,c,3)
   }
   for(const offset of [-3.24,3.24]){
    st.box(x+offset,21.87,face+.596*q,1.91,21.09,.621,0xa69480,1)
    st.box(x+offset,11.52,face+.749*q,2.15,.71,.765,cap)
   }
   // Inset vertical smooth panel and high single slit.
   st.box(x,21.86,face+.65*q,4.47,21.1,.26,0xa99780)
   st.box(x,27.34,face+.798*q,1.51,2.84,.096,0x393833,3)
   for(const a of sides){
    st.box(x+.797*a,27.34,face+.854*q,.135,2.953,.226,cap)
    st.box(x,27.34+1.52*a,face+.895*q,1.912,.189,.29,pale)
   }
   for(let j=-2;j<=2;j++)f.box(x+j*.239,27.34,face+.883*q,.041,2.681,.083,iron,'metal')
   for(let j=0;j<4;j++)f.box(x,26.31+j*.657,face+.88*q,1.37,.055,.077,iron,'metal')
   for(let j=0;j<8;j++)st.box(x-2.17+j*.618,31.49,face+.887*q,.336,1.313,.303,cap,3)
  }
  // From the anchorage the southern masonry wall continues to 59 Adams.
  st.box(29.47,17.34,q*21.65,22.0,30.4,4.23,0xa99b86)
  st.box(29.47,32.835,q*21.67,22.091,.744,4.62,pale)
  st.box(29.48,33.526,q*21.68,22.138,.657,4.72,granite)
  st.box(29.49,33.984,q*21.681,22.271,.269,4.962,pale,3)
  st.box(29.48,6.22,q*23.672,21.997,.317,.514,cap)
 }
 // Solid crosswall, over the modest-height storage building to the south.
 st.box(29.47,17.33,0,22.01,30.4,39.08,0xa99782)
 for(const sign of sides){
  const inner=rad*sign
  st.arch(0,9.71,2.63,3.18,inner-.01*sign,inner-.286*sign,21,cap,.0027,true)
  for(const q of sides){
   st.box(inner-.11*sign,6.819,q*2.907,.31,5.789,.577,cap)
   st.box(inner-.19*sign,9.591,q*2.904,.39,.324,.657,pale)
  }
 }
}

function arcade(st:Stonework){
 for(const q of sides){
  const box=(x:number,y:number,d:number,w:number,h:number,t:number,c:number,kind=0)=>st.box(x,y,d*q,w,h,t,c,kind)
  // The ends of every drum meet masonry. Omit the hidden end caps.
  const drum=(x:number,y:number,d:number,w:number,h:number,c:number)=>{
   const n=w<.5?6:touch?10:16
   const v=(i:number,a:number):V=>[x+w*.5*Math.sin(2*pi*i/n),a,d*q+w*.5*Math.cos(2*pi*i/n)]
   for(let i=0;i<n;i++)st.quad(v(i,y-.013),v(i+1,y-.013),v(i+1,y+h+.013),v(i,y+h+.013),c,3)
  }
  // Keep both narrow upper footways open. No stonework between offsets 15.7 and 19.0
  // between deck level and the underside of the gallery canopy.
  box(0,33.5,21.93,36.92,1.58,5.17,granite)
  for(const [y,w,t,h,c] of [[32.12,37.11,5.71,.26,cap],[32.37,37.32,5.899,.244,ledge],[32.654,37.49,6.12,.411,pale],[33.133,37.05,5.48,.547,cap],[34.188,37.12,5.66,.243,pale],[34.46,37.291,5.77,.273,granite]]){
   box(0,y,21.96,w,h,t,c,3)
  }
  for(const sign of sides){
   const x=12.61*sign
   const rr=2.528
   box(x,34.446,21.95,9.976,1.009,5.79,cap)
   const y=40.02
   for(const b of sides){
    const col=x+b*(rr+1.293)
    box(col,38.513,21.95,2.597,7.374,5.627,granite,1)
    box(col,35.269,21.95,2.82,.667,5.906,pale)
    box(col,40.066,21.95,2.835,.412,5.904,cap)
   }
   for(let i=0;i<16;i++){
    const a=pi*i/16,b=pi*(i+1)/16
    const point=(t:number,d:number):V=>[x+Math.cos(t)*rr,y+Math.sin(t)*rr,d*q]
    const strip=(d:number):V[]=>[point(a,d),point(b,d),[x+Math.cos(b)*rr,43.451,d*q],[x+Math.cos(a)*rr,43.451,d*q]]
    st.solid(strip(19.131),strip(24.744),granite)
   }
   st.arch(x,y,rr-.014,rr+.425,q*24.724,q*24.947,15,cap,.003)
   for(let i=-5;i<=5;i++)drum(x+i*.461,34.944,24.33,.262,1.12,pale)
   box(x,36.093,24.32,5.31,.204,.51,pale,3)
  }
  for(let j=0;j<5;j++){
   const x=(j-2)*3.549
   drum(x,34.498,23.051,2.522,.589,pale)
   drum(x,35.044,23.051,2.259,.287,cap)
   for(let i=0;i<9;i++)drum(x,35.31+.859*i,23.051,2.061-.031*i,.841,i%3===0?0xb2a48e:cap)
   drum(x,42.994,23.051,2.04,.26,pale)
   drum(x,43.221,23.051,2.331,.233,cap)
  }
  for(const [y,w,t,h,c] of [[43.544,35.639,6.128,.376,ledge],[43.891,36.175,6.452,.356,pale],[44.389,36.48,6.598,.727,cap],[44.829,36.983,6.873,.237,pale]]){
   box(0,y,21.888,w,h,t,c,3)
  }
  box(0,42.153,16.893,35.311,1.503,4.855,granite)
  for(const sign of sides){
   box(12.783*sign,45.261,21.866,8.239,.944,5.91,cap)
   box(12.783*sign,45.823,21.866,8.53,.226,6.17,pale,3)
  }
  for(let j=0;j<41;j++)box(-17.423+.872*j,33.555,24.745,.366,.539,.521,cap,3)
 }
}

type Stall={x:number,z:number,q:number,kind:number,seed:number}
const stalls:Stall[]=[]
for(const q of sides)for(const [j,d] of [-18.11,-14.64,-11.17,-7.7,-4.23,4.23,7.7,11.17,14.64,18.11].entries()){
 if(q===1&&j===4||q===-1&&j===7)continue
 stalls.push({x:q*4.928,z:d,q,kind:(j+(q>0?0:3))%5,seed:714+j*327+q*49})
}
const outside:Stall[]=[]
for(const [j,z] of [-1347.5,-1344.1,-1340.7,-1337.3,-1333.9,-1330.5,-1327.1].entries()){
 outside.push({x:-395.75-(z+1347.5)*.055,z,q:1,kind:j%5,seed:2085+j*597})
}
for(const [j,z] of [-1347.37,-1343.95,-1340.53,-1337.11,-1333.69].entries()){
 outside.push({x:-407.49+(z+1347.37)*.402,z,q:-1,kind:(j+2)%5,seed:2522+j*597})
}
const tree:XZ=[-401.51,-1346.73]
const post:XZ=[-401.05,-1344.68]
const planters:XZ[]=[[-410.06,-1349.32],[-405.6,-1350.22],[-397.01,-1349.97],[-393.45,-1349.94],[-402.01,-1330.61],[-395.37,-1324.32],[-400.27,-1324.55],[-396.66,-1314.72]]
const benches:XZ[]=[[-399.46,-1321.47],[-398.42,-1318.56],[-395.64,-1318.48]]
const exteriorAxis=(a:Stall):XZ=>a.q===1?[-.055,.9985]:[.373,.92784]
const exteriorFrame=(a:Stall,k:Kit)=>{
 const [x,z]=exteriorAxis(a)
 return k.face([a.x,a.z],[a.x+x,a.z+z])
}
const booth=(k:Kit,q:number,d:number)=>k.face(world(0,d),world(0,d+q))
const corners=(x:number,z:number,w:number,l:number,a:number,b:number)=>{
 const r:number[]=[]
 for(const [f,h] of [[-1,-1],[1,-1],[1,1],[-1,1]])r.push(x+.5*(w*f*a-l*h*b),z+.5*(w*f*b+l*h*a))
 return r
}

export function archwayCollisions(h:HeightField){
 const out:Block[]=[]
 const add=(ring:number[],low:number,top:number,ground=1)=>{
  out.push([-33930-out.length,14,low,top,1,0,0,[ring],'',ground])
 }
 const local=(u:number,d:number,w:number,t:number,low:number,high:number,ground=1)=>add(corners(...world(u,d),w,t,dx,dz),low,high,ground)
 for(const side of sides){
  const left=side<0?-18.46:rad,right=side<0?-rad:40.47
  local(avg(left,right),0,right-left,46.328,1,32.74)
  for(const q of sides){
   local(side*12.95,q*23.773,8.61,1.226,1,32.74)
   local(side*(portal+rad)/2,q*22.18,rad-portal,2.11,1,13.42)
   local(side*12.63,q*22.05,10.09,5.977,34.53,45.94,0)
  }
  // Reserve deck headroom and approximate cylindrical columns by narrow boxes.
  local(0,side*21.94,36.96,5.85,32.69,34.53,0)
  for(let j=-2;j<=2;j++)local(j*3.549,side*23.051,1.99,1.99,34.41,43.54,0)
  local(0,side*21.91,36.963,6.75,43.37,44.957,0)
  local(0,side*16.89,35.23,4.898,41.402,42.99,0)
  local(side*6.22,0,1.582,3.941,1,8.62)
  for(let j=-2;j<=2;j++)if(j!==0)local(j*1.95,side*23.38,.181,.181,1,h.at(...world(j*1.95,side*23.38))+1.46)
 }
 // Collision strips approximate the round vault. A high-level roof test
 // continues to see the masonry while a pedestrian below is clear.
 const n=32,span=2*rad/n
 for(let i=0;i<n;i++){
  const a=i*span-rad,b=a+span,side=Math.max(Math.abs(a),Math.abs(b))
  local((a+b)/2,0,span+.005,46.43,spring+Math.sqrt(Math.max(0,rad*rad-side*side))-.07,32.74,0)
 }
 // The portal returns have a smaller radius than the main barrel.
 for(const q of sides)for(let i=0;i<20;i++){
  const s=portal/10,u=s*(i-9.5),v=Math.abs(u)+s*.5
  local(u,q*(half-.91),s+.005,2.342,spring+Math.sqrt(Math.max(0,portal**2-v**2))-.07,20.282,0)
 }
 for(const a of stalls)local(a.x,a.z,2.737,3.025,2,h.at(...world(a.x,a.z))+2.05)
 for(const a of outside)add(corners(a.x,a.z,3.01,2.95,...exteriorAxis(a)),2,h.at(a.x,a.z)+2.86)
 for(const pt of planters)add(corners(...pt,1.42,1.42,1,0),2,h.at(...pt)+1.46)
 for(const pt of benches)add(corners(...pt,.724,2.248,.997,.067),2,h.at(...pt)+1.46)
 add(corners(...tree,3.263,3.268,1,0),2,h.at(...tree)+7.19)
 add(corners(...post,.756,.734,1,0),2,h.at(...post)+1.57)
 return out
}

export function archwayPeople(_h:HeightField):[number,number,number,number][]{
 const people:[number,number,number,number][]=[]
 for(const [u,d,ang,key] of [[2.75,-17.66,1,4],[-2.68,-14.45,-1,6],[-2.62,-12.96,-.9,3],[1.42,-10.1,.88,0],[2.73,-9.22,1.46,8],[-2.51,-4.9,-1.25,5],[2.09,-2.51,-.09,7],[-3.71,.666,-.26,1],[2.71,5.13,.1,3],[1.68,7.9,1.4,5],[-2.79,14.48,-.66,9],[-2.84,15.31,-.87,2],[1.65,18.4,1.42,1],[-5.08,-24.27,-.56,4],[5.26,-24.34,1.466,6]]){
  people.push([...world(u,d),bearing+ang,key])
 }
 for(const [x,z,yaw,key] of [[-399.89,-1345.36,1.881,2],[-398.03,-1341.44,1.74,6],[-399.34,-1343.24,-2.871,4],[-401.66,-1337.09,-1.334,7],[-399.2,-1334.51,1.58,1],[-399.67,-1328.48,2.571,9],[-403.57,-1348.31,1.408,3],[-403.67,-1346.17,1.706,0]])people.push([x,z,yaw,key])
 return people
}

function paving(st:Stonework){
 const f=st.f
 const axis=(u:number,d:number,h:number):V=>[u,f.h(u,d)+h,d]
 const step=(x:number,z:number):XZ=>[(x-cx)*dx+(z-cz)*dz,-(x-cx)*dz+(z-cz)*dx]
 // The plaza pinches at its southern tip. Follow the municipal curb turns
 // rather than continuing the sides of the shipping block through the street.
 const slices=[[-1351.514,-410.817,-1350.671,-391.946],[-1324.487,-401.541,-1324.487,-393.579],[-1322.793,-401.411,-1322.793,-393.682],[-1320.462,-401.473,-1320.462,-393.818],[-1312.163,-397.742,-1312.163,-394.273]]
 for(let i=1;i<slices.length;i++){
  const prev=slices[i-1],next=slices[i],steps=Math.ceil((next[0]-prev[0])/1.53)
  const p=(j:number,t:number):V=>{
   const [za,xa,zb,xb]=prev.map((v,m)=>T.MathUtils.lerp(v,next[m],j/steps))
   return axis(...step(T.MathUtils.lerp(xa,xb,t),T.MathUtils.lerp(za,zb,t)),.042)
  }
  for(let j=0;j<steps;j++)for(let s=0;s<12;s++){
   const a=s/12,b=(s+1)/12
   st.quad(p(j,a),p(j,b),p(j+1,b),p(j+1,a),0xb1aa9c,5)
  }
 }
 const v=(x:number,d:number):V=>{
  const flat=Math.abs(x)>4.08?.061:.043
  const blend=T.MathUtils.smoothstep(Math.abs(d),22.1,25)
  return axis(x,d,flat*(1.-blend)+.014*blend)
 }
 for(let d=-25;d<25;d++)for(let x=-7;x<7;x++){
  st.quad(v(x,d),v(x+1,d),v(x+1,d+1),v(x,d+1),0x999187,4)
 }
}

function detail(group:T.Group,child:T.Group,p:V,distance:number,far=new T.Group()){
 const lod=new T.LOD()
 lod.name=child.name+' detail'
 lod.position.set(...p);child.position.copy(lod.position).negate()
 far.position.copy(child.position)
 lod.addLevel(child,0);lod.addLevel(far,distance,.11)
 group.add(lod)
}

export function archway(palette:Finishes,h:HeightField){
 const group=new T.Group();group.name='Water Street and Pearl Street'
 const body=new Kit(palette,h),st=new Stonework(frame(body))
 tunnel(st);arcade(st)
 st.finish('Manhattan Bridge · Brooklyn anchorage')
 const distantKit=new Kit(palette,h),far=new Stonework(frame(distantKit))
 distant(far);far.finish('Archway silhouette')
 detail(group,body.flush('Colonnades'),[cx,19,cz],touch?384:582,distantKit.flush('Archway silhouette'))
 const facade=new Kit(palette,h);factory(facade)
 detail(group,facade.flush('56 Pearl'),[-403,16,-1367],touch?221:355)
 const near=new Kit(palette,h),ground=new Stonework(frame(near))
 paving(ground)
 ground.finish('Archway cobbles and Pearl Street Plaza',false)
 for(const q of sides)for(const a of [-2,-1,1,2]){
  const x=a*1.95,z=q*23.38,y=ground.f.h(x,z)
  ground.f.tube(x,y-.03,z,.186,.933,iron,'metal','crown')
  ground.f.tube(x,y+.881,z,.201,.091,0x766e5f,'metal','crown')
 }
 detail(group,near.flush('Archway granite'),[cx,6,cz],touch?145:222)
 const fine=new Kit(palette,h),lamps=new Festoon(),canvas=new Stonework(frame(fine))
 industrial(fine,lamps);pearlStreet(fine,lamps)
 for(const a of stalls)market(fine,canvas,a,false)
 for(const a of outside)market(fine,canvas,a,true)
 canvas.finish('Pearl Street canvas')
 contact(fine);lamps.finish(fine)
 detail(group,fine.flush('Pearl Street holiday market'),[-426,6,-1342],touch?108:165)
 return group
}

// Incandescent glass and a short falloff in a single batched draw. Depth is
// still tested per fragment so the stalls and the structure occlude the lights.
class Festoon{
 positions:number[]=[]
 uv:number[]=[]
 color:number[]=[]
 idx:number[]=[]
 bulb(at:V,c:number,r:number,stretch=1){
  const i=this.positions.length/3
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   this.positions.push(...at);this.uv.push(x,y,r,stretch)
   this.color.push((c>>16)/255,((c>>8)&255)/255,(c&255)/255)
  }
  this.idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 finish(k:Kit){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
  g.setAttribute('lamp',new T.Float32BufferAttribute(this.uv,4))
  g.setAttribute('pigment',new T.Float32BufferAttribute(this.color,3))
  g.setIndex(this.idx)
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    attribute vec4 lamp;
    attribute vec3 pigment;
    varying vec2 disc;
    varying vec3 bulb;
    void main(){
     vec4 model=modelViewMatrix*vec4(position,1.);
     disc=lamp.xy;
     model.xy+=lamp.xy*lamp.z*vec2(1.,lamp.w)*4.4;
     bulb=pigment*(1.-smoothstep(42.,82.,-model.z));
     gl_Position=projectionMatrix*model;
    }`,
   fragmentShader:`
    varying vec2 disc;
    varying vec3 bulb;
    void main(){
     float r=length(disc);
     gl_FragColor=vec4(bulb,(1.-smoothstep(.186,.256,r))*.91+.42*exp(-4.89*r)*(1.-smoothstep(.7,1.,r)));
    }`
  })
  const lights=new T.Mesh(g,m)
  lights.name='Glass bulbs · reflected light'
  k.group.add(lights)
 }
}
const bulbs=[0xffb044,0xf83022,0x5ed88b,0xffd47a,0x3e88f3,0xffbe38,0xf1487f]
function industrial(k:Kit,lamps:Festoon){
 const f=frame(k),brace=0x302c29
 for(const side of sides){
  // Steel standards and tie rods repurposed for the 2008 public space.
  const u=6.777*side
  for(const q of sides)for(let j=0;j<6;j++){
   const d=q*(3.437+2.866*j),y=f.h(u,d)
   f.box(u,y+1.871,d,.218,3.93,.152,brace,'metal')
   f.box(u-side*.519,y+3.801,d,1.251,.185,.139,brace,'metal')
   f.box(u-side*.871,y+3.687,d,.55,.123,.406,0x171512,'metal')
   f.box(u-side*.871,y+3.609,d,.456,.045,.361,0xf6ba81,'lit')
   f.box(u,y+.431,d,.347,.864,.32,0x534942)
   k.beam(f.at(u,y+3.022,d),f.at(u-side*.71,y+3.755,d),.087,brace,'metal','box')
   if(j<5)f.box(u,y+3.875,d+1.432*q,.127,.175,2.881,brace,'metal')
  }
 }
 for(let j=0;j<11;j++){
  const d=(j-5)*3.527
  const point=(i:number,v:number):V=>{
   const off=(i-9)/9
   return f.at(off*6.827,8.197-.907*(1-off*off)+v,d+.477*off)
  }
  for(let i=1;i<=18;i++){
   k.beam(point(i-1,0),point(i,0),.023,0x1d1916,'matte','box')
   if(i===18)continue
   if(!touch)k.beam(point(i,.011),point(i,-.08),.035,0x24201d,'matte','box')
   lamps.bulb(point(i,-.104),bulbs[(i+3*j)%bulbs.length],.043,1.32)
  }
 }
 // One curved concession kiosk at the central recess. The opposite recess
 // gets a small exhibition case. Neither projects into the walking aisle.
 for(const q of sides){
  const a=booth(k,q,0)
  const y=a.h(0,-6.29)
  if(q===-1){
   a.box(0,y+1.671,-6.434,3.62,3.484,.891,0x252826,'metal')
   for(let i=-1;i<=1;i++){
    const u=i*1.037
    a.box(u,y+1.674,-5.925,.939,2.502,.079,0xdcb487)
    a.box(u,y+1.73,-5.871,.802,2.32,.052,0x212d30)
    for(let j=0;j<6;j++)a.box(u,y+.944+.228*j,-5.834,.567+.131*Math.sin(2.1*j+i),.052,.029,j%2?0x99805a:0xdebd8a)
   }
   a.box(0,y+.266,-6.103,3.761,.535,1.36,0x5d4b39)
   a.box(0,y+3.495,-6.134,3.803,.192,1.43,0x211c17,'metal')
   continue
  }
  const rim=0xd6b381,oak=0x966442
  const point=(t:number,h:number,offset=0)=>a.at(1.701*Math.sin(t),y+h,-6.934+(1.445+offset)*Math.cos(t))
  a.box(0,y+1.931,-6.819,3.263,3.73,.224,0x985628)
  a.box(0,y+1.891,-6.633,2.677,1.46,.153,0x6d381d)
  for(let j=0;j<10;j++){
   const t=pi*(j/10-.5),v=t+.31416
   const band=(h:number,ht:number,th:number,c:number,offset=0)=>{
    const A=point(t,h,offset),B=point(v,h,offset)
    const x=k.face([A[0],A[2]],[B[0],B[2]])
    x.box(x.l/2,y+h,0,x.l+.018,ht,th,c)
   }
   band(.571,1.176,.132,j%3===1?0xb27b49:oak)
   band(1.138,.126,.255,rim)
   band(3.257,.346,.16,rim)
   band(3.478,.102,.253,oak)
   band(.114,.209,.213,0x684c34)
   if(j%2===1)k.beam(point(t,1.191),point(t,3.097),.109,rim,'matte','box')
  }
  a.box(0,y+3.126,-6.285,2.471,.191,1.044,0xe49c53,'lit')
  a.box(0,y+3.33,-6.295,2.756,.238,1.206,oak)
  a.box(0,y+3.268,-5.439,1.75,.273,.113,0x6f4329)
  k.text(a,0,y+3.28,-5.372,1.59,.195,'DUMBO STATION','#f8db9d')
  for(const x of [-.64,0,.64]){
   a.box(x,y+2.713,-6.044,.061,.681,.061,iron,'metal')
   lamps.bulb(a.at(x,y+2.346,-6.044),0xffb953,.112,1.18)
  }
 }
}


const textiles=[0x603831,0x27464c,0xb27749,0x6d2b2c,0x26313b,0x446365,0xbfa784,0x473a35,0x8e4237,0x658178,0x32313b]
const linen=[0xe6dbc6,0xb29579,0x3b5144,0xb44838,0x586065,0xc59966]
function market(k:Kit,st:Stonework,stand:Stall,plaza:boolean){
 const a=stand,q=a.q,r=random(a.seed)
 const f=plaza?exteriorFrame(a,k):k.face(world(a.x,a.z),world(a.x,a.z+1))
 const y=f.h(0)+.052
 const pick=(c:number[])=>c[Math.floor(c.length*r())]
 const matte=(x:number,h:number,d:number,w:number,ht:number,t:number,c:number)=>f.box(x,y+h,q*d,w,ht,t,c)
 const steel=(x:number,h:number,d:number,w:number,ht:number,t:number,c=iron)=>f.box(x,y+h,q*d,w,ht,t,c,'metal')
 const cord=(u:number,h:number,d:number,s:number,b:number,e:number,c:number)=>
  k.beam(f.at(u,y+h,q*d),f.at(s,y+b,q*e),.028,c,'metal','box')
 const front=(x:number,h:number,d:number):V=>{
  const [u,z]=f.xz(x,q*d)
  return [(u-cx)*dx+(z-cz)*dz,y+h,-(u-cx)*dz+(z-cz)*dx]
 }
 if(plaza){
  const h=2.112+.113*r(),w=1.515,d=1.446
  const c=pick([0xf2ecde,0xe3e1d8,0xece8de,0xd9d8d4,0xf3eddd])
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  const eave=(i:number,y:number,s=1)=>front(corners[i][0]*w*s,y,corners[i][1]*d*s)
  for(let j=0;j<4;j++){
   const v=(j+1)%4,x=corners[j][0],z=corners[j][1]
   steel(x*1.395,h/2-.041,z*1.348,.048,h+.187,.048,0x817c71)
   matte(x*1.395,.12,z*1.348,.189,.336,.189,0x78726a)
   st.quad(eave(j,h),eave(v,h),eave(v,h+.62,.114),eave(j,h+.62,.114),c,7)
   st.quad(eave(j,h),eave(v,h),eave(v,h-.179),eave(j,h-.179),c-0x0a0a0a,7)
   cord(x*1.395,h-.488,z*1.348,x*1.395,h-.073,z*.551,0x807d76)
  }
  st.quad(eave(0,h+.62,.114),eave(1,h+.62,.114),eave(2,h+.62,.114),eave(3,h+.62,.114),c,7)
  if(a.kind!==1&&a.kind!==4)st.quad(front(-1.374,.05,-1.332),front(1.374,.05,-1.332),front(1.374,h,-1.332),front(-1.374,h,-1.332),c-0x292822,7)
 }
 const fabric=pick(textiles)
 const rack=(off:number,w:number,d:number)=>{
  steel(off,1.803,d,w+.081,.043,.043,0x76736d)
  for(const s of sides){
   steel(off+s*w*.5,.904,d,.043,1.813,.043,0x77726c)
   steel(off+s*w*.5,.051,d,.081,.061,.599,0x433e36)
  }
  const n=touch?6:10
  for(let i=0;i<n;i++){
   const x=off+w*((i+.71+.11*r())/(n+.29)-.5),h=.287+.432*r()
   const c=pick(textiles),fold=.071*r()
   const face=(k:number,t:number,y:number):V=>front(x+k+.18*t,y,d+t)
   steel(x,1.751,d,.02,.128,.022)
   st.quad(face(-.084,.246,1.52),face(.004,0,1.712),face(.148,-.219,1.51),face(.087,-.174,h),c,7)
   st.quad(face(.087,-.174,h),face(-.049,.271,h+fold),face(-.128,.28,1.374),face(-.084,.246,1.52),c,7)
   st.quad(face(-.084,.246,1.52),face(-.128,.28,1.374),face(-.156,.291,h+.179),face(-.051,.297,h+.169),c+0x0e0d0c,7)
  }
 }
 if(a.kind===1){
  rack(-.566,1.53,.571);rack(.743,1.11,-.321)
  matte(.817,.214,.834,.863,.414,.761,0x865634)
  for(let i=0;i<4;i++)matte(.817+.091*r(),.459+i*.067,.793,.585,.072,.482,pick(textiles))
  return
 }
 if(a.kind===3)rack(0,2.332,-.711)
 else if(a.kind!==4){
  const c=pick(linen)
  matte(0,.761,-.921,2.472,.106,.512,0x67452c)
  for(const j of sides)steel(j*.991,.353,-.921,.084,.742,.418)
  if(a.kind===0){
   for(let i=-2;i<=2;i++){
    const u=.462*i,h=.421+.342*r()
    matte(u,.794+h*.5,-.975,.411,h,.049,0x43352c)
    matte(u,.794+h*.5,-.941,.372,h-.046,.023,0xe8d6b6)
    matte(u,.809+h*.51,-.923,.31,h-.149,.015,pick(textiles))
    if(!touch)matte(u+.051,.911+h*.50,-.912,.123,.119,.008,c)
   }
  }else{
   matte(0,1.136,-.992,1.911,.075,.478,0x6d5037)
   for(const x of sides)matte(.915*x,.951,-.992,.083,.318,.432,0x66462c)
   for(let i=-3;i<=3;i++){
    const h=.103+r()*.259
    matte(.205*i,1.177+h*.5,-.984,.122,h,.236,pick(linen))
   }
  }
 }
 const table=a.kind===4?.491:.807
 const w=2.377+.234*r()
 matte(0,table/2-.017,.772,w-.19,table-.072,.652,0x392d23)
 matte(0,table,.77,w,.081,.806,fabric)
 matte(0,table*.506,1.13,w*.992,table*.832,.036,fabric)
 for(const i of sides)matte(i*w*.478,table*.561,.776,.053,table*.822,.754,fabric)
 if(a.kind===0||a.kind===2){
  const stripe=pick(linen)
  for(let i=-1;i<=1;i++){
   matte(i*.779,table*.511,1.159,.171,table*.781,.023,stripe)
   matte(i*.779,table+.048,.771,.171,.023,.78,stripe)
  }
 }
 if(a.kind===2){
  for(let i=0;i<(touch?7:11);i++){
   const x=(i%6-2.5)*.347,z=.959-Math.floor(i/6)*.354,h=.169+.209*r()
   const c=pick([0x446257,0xb69159,0x554a43,0x334049])
   const [u,v]=f.xz(x,q*z)
   k.pole(u,y+table+.044,v,.133,h,c,'matte','rod')
   matte(x,table+h+.069,z,.069,.063,.063,0xd5c9be)
  }
 }else if(a.kind===4){
  for(let i=-2;i<=2;i++){
   const x=.488*i
   matte(x,.702,.774,.442,.356,.612,i%2?0x8f6846:0x775032)
   matte(x,.889,.774,.419,.036,.592,0x18120f)
   for(let j=0;j<(touch?3:6);j++){
    const h=.246+r()*.276
    matte(x,.742+h*.5,.54+.073*j,.371,h,.041,pick(linen))
   }
   matte(x,.734,1.086,.159,.095,.023,0xd3bb95)
  }
 }else{
  for(let i=-2;i<=2;i++){
   let b=table+.035
   const runs=(a.kind===3?3:1)+Math.floor(r()*3)
   for(let j=0;j<runs;j++){
    const ht=a.kind===3?.079:.041+.106*r()
    matte(.457*i+.044*r(),b+.5*ht,.848+.1*r(),.337+.08*r(),ht,.349+.065*r(),pick(a.kind===3?textiles:linen));b+=ht
   }
   if(!touch&&i%2)matte(.457*i,.911,.626,.262,.18,.063,0xe1cfa3)
  }
 }
 if(a.kind===3)for(let i=-1;i<=1;i++)matte(i*.623,.57,1.166,.279,.53,.031,pick(textiles))
}


function pearlStreet(k:Kit,lamps:Festoon){
 const r=random(73532169)
 const [x,z]=tree,y=k.terrain.at(x,z)+.046
 k.pole(x,y,z,.297,6.37,0x63432a,'bark')
 k.pole(x,y,z,1.63,.451,0x623d24,'matte','crown')
 k.pole(x,y+.318,z,1.71,.061,0x372c24,'metal','crown')
 // Winter fir. The shoots bend down from the trunk and turn back up at the
 // ends. Small changes of azimuth and length break up the outline of each tier.
 const fir=new Stonework(k.face(tree,[x+1,z]))
 const leaves=[0x273e2e,0x315443,0x2f4c3a,0x365c50,0x213c33,0x3c5640,0x2f4737]
 const leaf=()=>leaves[Math.floor(leaves.length*r())]
 const tiers=touch?16:19
 for(let j=0;j<tiers;j++){
  const level=j/(tiers-1)
  const count=Math.round((touch?19:24)-level*12)
  const R=1.832*(1-level*.93)**.884
  for(let i=0;i<count;i++){
   const a=(i+.297*r())*2*pi/count+j*2.4,s=Math.sin(a),c=Math.cos(a)
   const h=y+.81+5.799*level+.187*r()
   const L=R*(.863+.201*r()),w=Math.min(.41,L*.48)*(.862+.296*r())
   const p=(d:number,b:number,v:number):V=>[L*d*c-b*s,h+v,L*d*s+b*c]
   const tail=p(.016,0,.476),center=p(.658,0,.105),tip=p(1,0,.022+.19*r())
   for(const sign of sides){
    const a=p(.576,sign*w,-.158),b=p(.923,sign*w*.462,-.194)
    fir.quad(tail,center,tip,a,leaf(),8)
    fir.quad(center,tip,b,a,leaf(),8)
    for(let t=0;t<(touch?2:3);t++){
     const dist=.542+t*.153
     const spur=p(dist+.119,w*sign*(1.141-.237*t),-.137+.287*r())
     fir.quad(p(dist-.31,0,.171),p(dist,w*sign*.592,-.152),spur,p(dist+.059,w*sign*.487,.069+r()*.16),leaf()+0x090d07,8)
    }
   }
   if((j+i)%3===0&&j!==tiers-1){
    const v=p(.943,.031,.041)
    k.put('hedge',x+v[0],v[1],z+v[2],.119,.131,.121,[0xb34039,0xc68b39,0xc3bda3][Math.floor(r()*3)],'metal',a)
   }
  }
 }
 for(let i=0;i<373;i++){
  const t=i/373,h=1-Math.sqrt(1-t)
  const a=i*.369+h*12,radius=(1.702-.28*r())*(1-h*.933)**.884
  const u=x+radius*Math.cos(a),v=z+radius*Math.sin(a)
  lamps.bulb([u,y+.941+h*5.767+r()*.273,v],bulbs[Math.floor(r()*bulbs.length)],.039+.018*r(),1.324)
 }
 // A small, plain star. No character ornaments or reproduced holiday art.
 for(let i=0;i<5;i++){
  const a=i*pi*.4,b=a+pi*.2,c=a-pi*.2
  const h=y+7.007
  const v=(a:number,r:number):V=>[r*Math.sin(a),h+r*Math.cos(a),0]
  fir.quad([0,h,.061],v(b,.11),v(a,.257),v(c,.11),0xffca71,9)
 }
 lamps.bulb([x,y+7.009,z+.085],0xffac48,.067)
 fir.finish('Pearl Street evergreen')
 const postal=k.face(post,[post[0]+1,post[1]+.034])
 const h=postal.h(0)
 postal.box(0,h+.694,0,.684,1.347,.603,0xad2822)
 postal.box(0,h+.125,0,.732,.162,.656,0x743929)
 postal.box(0,h+1.401,0,.754,.107,.661,0xb33229)
 postal.box(0,h+1.239,.316,.452,.05,.034,0x171717)
 postal.box(0,h+1.276,.341,.495,.037,.091,0xc5904c,'metal')
 postal.box(0,h+.789,.314,.456,.298,.041,0xe1b663)
 postal.box(0,h+.792,.339,.417,.262,.019,0x6f2d23)
 k.text(postal,0,h+.798,.357,.369,.088,'LETTERS','#ffdea0')
 postal.box(0,h+1.813,-.069,.039,.841,.048,iron,'metal')
 postal.box(0,h+2.25,-.05,1.035,.216,.046,0x342f30)
 k.text(postal,0,h+2.253,-.015,.958,.126,'SANTA’S MAIL BOX','#ffe8bd')
 for(const [i,[x,z]] of planters.entries()){
  const h=k.terrain.at(x,z)+.038
  k.put('frustum',x,h+.44,z,1.289,.899,1.289,0x9c9589,'matte',new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pi))
  k.pole(x,h+.799,z,1.384,.189,0xb7ae9f,'matte','crown')
  k.pole(x,h+.982,z,1.229,.019,0x3c3528,'matte','crown')
  const tall=i===1||i===4||i===7
  if(tall){
   k.pole(x,h+.96,z,.085,2.232,0x624634,'bark','rod')
   for(let j=0;j<9;j++){
    const p=(t:number,v:number):V=>[x+t*Math.sin(j*2.4),h+v,z+t*Math.cos(j*2.4)]
    const b=p(.492+r()*.418,3.067+r()*.539)
    k.beam(p(0,2.018+.859*r()),b,.047,0x503929,'bark','twig')
    for(let m=0;m<3;m++)k.beam(b,[b[0]+r()-.5,b[1]+r()*.817,b[2]+r()-.5],.021,0x583d2e,'bark','twig')
   }
  }
  for(let j=0;j<(touch?3:6);j++){
   const a=j*2*pi/(touch?3:6)
   const u=x+.398*Math.sin(a),v=z+.398*Math.cos(a)
   if(j===0)k.shrub(u,h+1.149,v,.611,.521,.666,j===0?0x4c623e:0x637043,a)
   else k.put('hedge',u,h+1.146,v,.523,.519,.582,0x4e5c39,'foliage',a)
  }
 }
 for(const [x,z] of benches){
  k.box(x,k.terrain.at(x,z)+.231,z,.72,.498,2.253,0x9e9384,-.067)
 }
}


// The surviving mill at 56 Pearl / 155 Water (BIN 3000026). Its solid OTI
// shell remains the roof and collision volume. Only the elevations are added.
function factory(k:Kit){
 const a:XZ=[-410.22,-1355.62],b:XZ=[-395.62,-1354.98],c:XZ=[-394.66,-1376.83],d:XZ=[-419.59,-1377.92]
 const faces=[k.face(a,b),k.face(b,c),k.face(d,a),k.face(c,d)]
 const r=random(1891)
 for(const [i,f] of faces.entries()){
  const st=new Stonework(f)
  const panel=(x:number,y:number,d:number,w:number,h:number,c:number,mode=10)=>{
   const v=(s:number,t:number):V=>[x+s*w/2,y+t*h/2,d]
   st.quad(v(-1,-1),v(1,-1),v(1,1),v(-1,1),c,mode)
  }
  const brick=0x934f3f,red=0x9a4335,band=0x735750
  st.box(f.l/2,16.543,.042,f.l+.291,25.13,.203,brick,6)
  panel(f.l/2,6.615,.15,f.l+.294,4.945,red,6)
  for(const [y,h,z,t,c] of [[5.431,.108,.216,.185,0x954232],[9.23,.098,.196,.147,band],[21.113,.089,.167,.145,band],[28.623,.229,.189,.213,0x77463a],[28.881,.183,.207,.327,0x6d5749],[29.068,.162,.226,.41,0x8f7761]])st.box(f.l/2,y,z,f.l+.366,h,t,c,10)
  const count=[4,7,5,6][i],wide=i===0?2.891:i===1?2.982:i===2?3.461:3.851
  const offset=i===0?f.l-4*wide-.881:i===2?.871:(f.l-wide*count)/2
  for(let j=0;j<count;j++){
   const u=i===2?[2.263,5.414,8.367,11.011,15.672][j]:offset+wide*(j+.5)
   const width=i===2?[1.911,1.793,1.481,1.741,2.523][j]:wide*.719
   for(let level=i===3?2:0;level<6;level++){
    const door=level===0&&(i===0&&j===0||i===1&&j===6)
    const s=level===0?(door?4.207:5.528):9.278+(level-1)*3.952
    const top=level===0?8.603:s+2.956,ht=top-s
    const frame=level===0?0x332e2c:0xaaa295
    const shutter=!level&&i<2&&!door
    panel(u,avg(s,top),.164,width+.201,ht+.142,0x402a24)
    // Five stone sill courses and segmental brick hoods.
    if(!door)st.box(u,s-.045,.234,width+.152,.129,.196,level?0x918072:band,10)
    const steps=touch?5:7
    const point=(a:number,h:number,z:number):V=>[u+a*width*.57,top+.069+h+.194*(1-a*a),z]
    for(let n=0;n<steps;n++){
     const l=n/steps*2-1,x=(n+1)/steps*2-1
     st.quad(point(l,0,.266),point(x,0,.266),point(x,.243,.266),point(l,.243,.266),level?0x9a5846:red,6)
     st.quad(point(l,.213,.283),point(x,.213,.283),point(x,.291,.283),point(l,.291,.283),0x75443a,10)
     st.quad(point(l,0,.266),point(x,0,.266),[u+x*width*.57,top-.057,.192],[u+l*width*.57,top-.057,.192],0x4c302a,10)
    }
    if(door||i===1&&level===0&&j===3)st.box(u,top+.375,.293,.281,.345,.091,0x73392f,10)
    if(shutter){
     st.box(u,top-.114,.321,width+.16,.248,.311,0x453c35,10)
     panel(u,avg(s,top),.201,width,ht,0x342f2f,11)
     continue
    }
    f.box(u,avg(s,top),.191,width-.043,ht,.043,door?0x201815:0x25323e,'glass')
    const shade=r()<.66?r()*1.48:0
    if(level&&shade>.129)panel(u,top-shade/2,.222,width-.041,shade,r()<.4?0xb5a083:0x8a8176,10)
    for(const end of [-1,1])panel(u+end*(width/2-.028),avg(s,top),.244,.066,ht,frame)
    panel(u,top-1.039,.244,width,.069,frame)
    panel(u-(door?0:width*.131),avg(s,top)-.519,.241,.067,ht-1.039,frame)
    panel(u,top-.043,.238,width,.062,frame)
    if(door){
     panel(u,top-.546,.241,.077,.951,frame)
     for(let n=0;n<3;n++)panel(u,s+.161+n*.302,.25,width-.174,.19,0x453328)
     for(const t of sides)f.box(u+t*.112,s+1.41,.271,.043,.539,.092,0xb79357,'metal')
    }
   }
  }
  for(const x of [.123,f.l-.123])st.box(x,16.552,.158,.386,24.677,.134,brick,6)
  st.finish(['155 Water · four bays','56 Pearl · seven bays','Anchorage Place · five bays','Factory rear · six bays'][i])
 }
}


// Distant bridges retain a real perforation. The drum profiles, deep jambs,
// storefronts and market props leave the draw list when their LODs recede.
function distant(st:Stonework){
 st.box(-12.73,16.88,0,11.46,31.76,46.33,granite)
 st.box(23.74,16.88,0,33.48,31.76,46.33,granite)
 for(let i=0;i<10;i++){
  const a=i*pi/10,b=(i+1)*pi/10
  const row=(d:number):V[]=>[[7*Math.cos(a),spring+7*Math.sin(a),d],[7*Math.cos(b),spring+7*Math.sin(b),d],[7*Math.cos(b),32.74,d],[7*Math.cos(a),32.74,d]]
  st.solid(row(-half),row(half),granite)
 }
 for(const q of sides){
  st.box(0,33.36,q*22.071,37.081,2.231,5.761,cap)
  for(const s of sides){
   for(const x of [8.98,16.256])st.box(s*x,38.86,21.926*q,2.671,8.842,5.733,granite,1)
   st.box(s*12.612,43.998,q*21.93,10.128,3.602,6.139,cap)
  }
  for(let i=-2;i<=2;i++)st.box(i*3.549,38.821,q*23.051,1.977,8.758,1.961,cap,1)
  st.box(0,44.09,21.881*q,36.877,1.762,6.764,cap)
 }
}
function contact(k:Kit){
 const p:number[]=[],uv:number[]=[],idx:number[]=[]
 const mark=(f:Front,u:number,d:number,w:number,t:number,shade:number)=>{
  const start=p.length/3
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const x=u+i*w/2,z=d+j*t/2
   p.push(...f.at(x,f.h(x,z)+.078,z))
   uv.push(i,j,shade)
  }
  idx.push(start,start+1,start+2,start,start+2,start+3)
 }
 const f=frame(k)
 for(const s of stalls){
  mark(f,s.x-s.q*.75,s.z,1.84,3.27,.69)
  mark(f,s.x+s.q*.791,s.z,1.22,3.12,.447)
 }
 for(const s of outside){
  const a=exteriorFrame(s,k)
  mark(a,0,.144,4.064,4.26,.313)
  mark(a,0,s.q*.751,3.302,1.657,.507)
 }
 for(const q of sides)mark(f,6.292*q,0,2.669,5.036,.606)
 for(const pt of planters)mark(k.face(pt,[pt[0]+1,pt[1]]),0,0,1.942,1.963,.681)
 for(const pt of benches)mark(k.face(pt,[pt[0]+1,pt[1]]),0,0,1.491,2.898,.632)
 mark(k.face(tree,[tree[0]+1,tree[1]]),0,0,4.527,4.543,.615)
 mark(k.face(post,[post[0]+1,post[1]]),0,0,1.488,1.447,.524)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('blob',new T.Float32BufferAttribute(uv,3));g.setIndex(idx)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'attribute vec3 blob;varying vec3 v;void main(){v=blob;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 v;void main(){vec2 u=v.xy*v.xy;gl_FragColor=vec4(.035,.031,.029,v.z*(1.-smoothstep(.24,1.,length(u))));}'
 })
 const shade=new T.Mesh(g,m)
 shade.name='Soft contacts'
 k.group.add(shade)
}

