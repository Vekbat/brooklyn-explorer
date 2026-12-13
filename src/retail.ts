import * as T from 'three'
import {type Front,Kit} from './kit'
import {common} from './light'

// Inferred merchandise behind tinted glazing. Abstract motifs are drawn in the
// fragment shader, including their own depth under refraction, without reused ads.
const vert=/*glsl*/`
 attribute float variant;
 varying vec2 st;
 varying vec3 wp;
 varying vec3 wn;
 varying float theme;
 void main(){
  wp=position;wn=normal;st=uv;theme=variant;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`
const frag=common+/*glsl*/`
 uniform samplerCube envTex;
 uniform vec3 probeCenter;
 uniform float reflectOn;
 varying vec2 st;
 varying vec3 wp;
 varying vec3 wn;
 varying float theme;
 float vignette(vec2 p){
  vec2 edge=min(p,1.-p);
  return smoothstep(-.01,.073,min(edge.x,edge.y));
 }
 float band(float p,float w){
  float aa=max(.003,fwidth(p));
  return 1.-smoothstep(w-aa,w+aa,abs(p));
 }
 vec3 windowWall(vec2 p,float style){
  vec3 back=vec3(.123,.156,.15);
  vec3 cream=vec3(.913,.854,.724);
  vec3 rust=vec3(.68,.277,.163);
  vec3 blue=vec3(.063,.31,.405);
  if(style<1.5){
   // Three changing display panels with original geometric, fabric-like patterns.
   float col=floor(p.x*3.);
   vec2 q=vec2(fract(p.x*3.),p.y);
   float c=floor(style+col);
   float light=step(.5,mod(c,2.));
   vec3 fabric=mix(rust,blue,light);
   vec2 uv=(q-.5)*vec2(.65,1.);
   float iris=length(uv-vec2(.05,.27));
   vec3 dye=mix(fabric*.56,fabric,smoothstep(-.6,.28,uv.y));
   dye=mix(dye,cream*.85,1.-smoothstep(.22,.228,iris));
   dye=mix(dye,fabric*.86,1.-smoothstep(.128,.14,iris));
   dye=mix(dye,cream*.83,band(uv.x-.53*sin(.71+uv.y*4.),.072));
   dye=mix(dye,vec3(.151,.153,.141),band(uv.y+.34-uv.x*.21,.035));
   dye*=.94+.12*valueNoise(q*vec2(32.,5.));
   float mat=vignette((q-.5)*vec2(1.03,1.31)+.5);
   back=mix(back,dye,mat);
  }else if(style<2.5){
   vec2 uv=(p-.5)*2.;

   float d=max(abs(uv.x),abs(uv.y));
   float m=fract(d*5.);
   vec3 c=mix(blue,rust,step(.45,fract(d*2.5)));
   c=mix(c,vec3(.894,.656,.238),step(.4,m));c=mix(c,cream,step(.598,m));
   float dots=smoothstep(.094,.26,length(fract(p*vec2(37.,49.))-.5));
   back=mix(cream,c,smoothstep(.17,.64,dots))*.88;
  }else if(style<3.5){
   vec2 q=(p-.5)*vec2(1.56,.905);
   vec3 ink=vec3(.127,.341,.348);
   float a=sin(q.x*8.6+cos(q.y*8.)*.7);
   float b=step(.24,fract((q.x-q.y*.51)*2.1));
   vec3 pattern=mix(ink,vec3(.608,.439,.246),b*.52);
   pattern=mix(pattern,cream*.674,smoothstep(.029,.043,abs(q.y+.26*a)-.08));
   back=mix(back,pattern,vignette(p*vec2(1.029,1.126)-vec2(.015,.063)));
  }else if(style<5.5){
   // Pendant shades, wires and light pools above a low wooden display plinth.
   vec2 m=p*vec2(1.,2.19);
   vec3 wall=mix(vec3(.12,.15,.171),vec3(.31,.22,.17),step(4.5,style));
   back=wall*(.63+.371*max(0.,1.-length(m-vec2(.5,1.1))));
   back*=.91+.055*valueNoise(m*vec2(46.,4.));
   back=mix(back,vec3(.102,.099,.09),band(p.x-.125,.009)+band(p.x-.876,.009));
   for(int i=0;i<3;i++){
    float f=float(i);
    float a=hash(vec2(f,style));
    vec2 q=m-vec2(.24+.262*f,1.69-a*.56);
    float d=length(q*vec2(.83,1.39));
    float w=.107+.061*a;
    back=mix(back,vec3(.112,.096,.074),band(q.x,.006)*step(.02,q.y));
    vec3 bulb=mix(vec3(.938,.545,.224),vec3(1.35,1.12,.778),1.-smoothstep(.002,.169,d));
    bulb*=.919+.081*sin(q.y*282.);
    back+=vec3(.372,.213,.085)*exp(-d*8.4);
    back=mix(back,bulb,1.-smoothstep(w-.007,w,d));
    vec3 light=vec3(.863,.571,.374)*(.16+.31*a);
    back+=light*exp(-abs(q.x)*6.3)*smoothstep(.06,.48,-q.y)*smoothstep(.21,.73,m.y);
   }
   float plinth=max(abs(m.x-.5)-.367,m.y-.434);
   vec3 plinthColor=mix(vec3(.212,.116,.091),vec3(.49,.377,.255),.32+.16*valueNoise(m*vec2(34.,3.)));
   back=mix(back,plinthColor,1.-smoothstep(-.006,.006,plinth));
   back+=vec3(.45,.31,.21)*band(m.y-.435,.016)*step(abs(m.x-.5),.372);
   for(int i=0;i<3;i++){
    float f=float(i);
    vec2 u=m-vec2(.323+.17*f,.435);
    float h=.19+.21*hash(vec2(f,theme));
    float r=abs(u.x)/(.064+.018*sin(u.y*18.));
    float rim=step(.0,u.y)*step(u.y,h)*(1.-smoothstep(.89,1.01,r));
    vec3 glaze=mix(blue,cream*.866,step(.34,hash(vec2(theme,f))))*(.48+.5*sqrt(max(0.,1.-r*r)));
    back=mix(back,glaze,rim);
   }
  }else if(style>8.5){
   // Continuous timber fluting behind a mid-height rail of winter garments.
   float groove=fract(p.x*31.);
   vec3 oak=vec3(.389,.245,.153)*(.839+.13*valueNoise(p*vec2(195.,7.)));
   back=mix(oak*.312,oak,smoothstep(.03,.21,groove))*(.442+.497*vignette(p));
   back=mix(back,vec3(.58,.56,.498),band(p.y-.681,.006));
   float rail=smoothstep(.099,.114,p.x)*(1.-smoothstep(.888,.911,p.x));
   vec2 q=vec2(p.x*5.,p.y);
   float a=hash(vec2(floor(q.x),theme));
   float x=fract(q.x)-.5;
   back=mix(back,vec3(.731,.604,.418),rail*band(x,.026)*step(.623,p.y)*step(p.y,.682));
   float cut=.629-.017*abs(x);
   float coat=step(.253+a*.127,p.y)*step(p.y,cut)*rail*smoothstep(.04,.21,(cut-p.y)*4.);
   vec3 fabric=mix(vec3(.511,.224,.157),vec3(.811,.728,.597),a);
   fabric=mix(fabric,vec3(.149,.228,.195),step(.718,a));
   fabric*=.745+.197*sin(4.88*x+.94)+.046*sin(19.*x+p.y*6.4);
   fabric*=.67+.33*smoothstep(.23,.61,p.y);
   back=mix(back,fabric,coat);
   back=mix(back,vec3(.171,.157,.137),band(p.y-.186,.054));
   back+=vec3(.293,.21,.144)*band(p.y-.224,.004);
  }else{
   // Lit retail shelving, spines and low counters at several depths.
   vec2 xy=p*vec2(3.,4.);
   vec2 uv=fract(xy);
   float id=hash(floor(xy)+theme);
   float columns=14.+floor(id*10.);
   float stripe=fract(uv.x*columns);
   float a=hash(vec2(floor(uv.x*columns)+id,theme+floor(xy.y)));
   vec3 c=mix(vec3(.483,.193,.143),vec3(.74,.655,.474),a);
   c=mix(c,vec3(.143,.287,.271),step(.84,a));
   c*=.65+.29*step(.13,stripe);
   c*=.664+.32*smoothstep(.025,.955,uv.y);
   c+=vec3(.313,.232,.144)*band(uv.y-.214,.018);
   back=mix(back*.67,c,step(uv.y,.52+a*.215));
   back=mix(back,vec3(.418,.289,.169),step(.94,uv.y));
   back+=vec3(.612,.423,.206)*band(uv.y-.897,.023)*step(.03,uv.x);
   back=mix(back,vec3(.184,.142,.1),1.-step(.03,uv.x));
   back=mix(vec3(.138,.117,.093),back,smoothstep(.075,.15,p.y));
  }
  return back*mix(.174,1.,vignette(p));
 }
 void main(){
  vec3 n=normalize(wn),eye=normalize(cameraPosition-wp);
  vec3 reflected=reflect(-eye,n);
  vec3 env=skyColor(reflected);
  if(reflectOn>.5&&probe<.5){
   vec3 loc=wp-probeCenter;
   env=textureCube(envTex,normalize(reflected+loc/max(43.,length(loc)*1.94))).rgb;
  }
  float q=max(.102,dot(n,eye));
  vec2 delta=vec2(dot(eye,vec3(n.z,0.,-n.x)),eye.y)/q;
  vec2 uv=st-delta*vec2(theme<3.5?.026:.112,theme<3.5?.026:.053);
  vec3 back=windowWall(uv,theme);
  vec3 c=mix(back,env*vec3(.696,.81,.884),.354+.518*pow(1.-q,3.3));
  float glow=band(st.y-.916,.006);
  c+=vec3(.89,.663,.315)*glow*step(3.7,theme);
  gl_FragColor=vec4(finish(c,wp),1.);
 }`
class Displays{
 pos:number[]=[];uv:number[]=[];normal:number[]=[];type:number[]=[];indices:number[]=[]
 add(f:Front,x:number,y:number,d:number,w:number,h:number,style:number){
  const i=this.type.length
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   this.pos.push(...f.at(x+(u-.5)*w,y+(v-.5)*h,d))
   this.uv.push(u,v);this.normal.push(-f.dz,0,f.dx);this.type.push(style)
  }
  this.indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 finish(k:Kit){
  const g=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',this.pos,3],['normal',this.normal,3],['uv',this.uv,2],['variant',this.type,1]] as const)g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  g.setIndex(this.indices)
  const m=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:k.palette.lights})
  const mesh=new T.Mesh(g,m);mesh.name='Display windows';k.group.add(mesh)
 }
}
export function shops(k:Kit){
 const d=new Displays()
 const front=k.face([-32.91,97.95],[-14.19,99.09]),east=k.face([-14.19,99.09],[4.46,69.11])
 const side=k.face([-30.7,66.9],[-32.91,97.95])
 const iron=0x313438,brass=0x82634c
 d.add(front,15.66,28.81,.536,5.27,12.17,1)
 d.add(front,4.65,24.19,.536,8.12,4.39,3)
 d.add(east,9.75,24.62,.536,13.23,5.01,3)
 d.add(east,25.93,27.6,.536,11.57,9.82,1)
 for(const f of [front,east,side]){
  const cols=Math.max(1,Math.round(f.l/1.48)),inc=f.l/cols
  const y=f.h(f.l*.5)
  for(let j=0;j<cols;j++){
   const x=inc*(j+.5)
   if(f===front&&x>6.1&&x<14)continue
   if(f===side){
    f.box(x,y+2.777,.205,inc,5.7,.334,0x18262b,'glass')
    f.box(x-inc*.5,y+2.849,.418,.08,5.74,.165,iron,'metal')
    f.box(x,y+3.991,.379,inc,.104,.186,iron)
   }
   if(j%5!==2)d.add(f,x,y+2.01,f===side?.396:.213,inc-.13,3.47,4+(j+(f===east?3:f===side?5:0))%7)
   f.box(x,f.h(x)+.32,f===side?.432:.27,inc,.48,.152,0x343434,'metal')
   f.box(x,y+4.451,.341,inc,.192,.276,iron,'metal')
   if(j%2===1)f.box(x,y+4.331,.436,.772,.033,.069,0xf4d199,'lit')
  }
 }
 // Module joints and shadow lines on the pale folded rainscreen.
 for(const f of [front,east,side]){
  f.trim(39.52,.096,.102,.38,0x272624,'metal')
  for(let i=0;i<41;i++)f.trim(18.71+i*.501,.047,.049,.074,i%4===0?0x807c78:0xaaa59a)
 }
 const corner=k.face([-29.57,51.12],[-30.69,66.9])
 corner.trim(25,.011,24.08,.347,0x3d4449)
 for(const f of [corner,side]){
  const pos=f===corner?f.l*.5:f.l*.51,y=f===corner?27.32:25.34,w=f===corner?13.18:16.18,h=f===corner?15.42:7.47
  f.box(pos,y,.278,w+1.11,h+1.02,.332,iron,'metal')
  d.add(f,pos,y,.477,w-.13,h-.28,f===corner?2:1)
  for(const s of [-1,1]){
   f.box(pos+s*w*.5,y,.746,.376,h+.37,.877,brass,'metal')
   f.box(pos,y+s*h*.5,.732,w,.453,.867,brass,'metal')
   f.box(pos+s*w*.5,y,1.219,.469,h+.89,.191,iron,'metal')
   f.box(pos,y+s*h*.5,1.219,w+.46,.48,.191,iron,'metal')
  }
  for(let j=-3;j<=3;j++)f.box(pos+j*w/8,y,.53,.078,h,.127,iron,'metal')
  for(let j=-2;j<=2;j++)f.box(pos,y+j*h/6,.53,w,.079,.147,iron,'metal')
 }
 const west=k.face([-23.36,-72.66],[-28.07,19.23])
 // The western checkerboard elevation mixes opaque illuminated panels and bronze reveals.
 for(let a=0;a<7;a++)for(let b=0;b<3;b++){
  const x=(a+.5)*west.l/7,y=13.4+b*8.93+2.35
  const depth=(a+b)%2===0?.4:.82
  const off=depth+.636
  if(b!==0&&(a+b)%2===0)d.add(west,x,y,off,west.l/7-1.66,4.62,1+a%3)
  if(b===0)d.add(west,x,y,off+.009,west.l/7-1.64,4.64,6+a%3)
  west.box(x,y+2.54,off,west.l/7-.77,.242,.391,brass,'metal')
  for(let j=-1;j<=1;j+=2)west.box(x+(west.l/7-.981)*.5*j,y,off,.256,5.225,.348,iron,'metal')
 }
 d.finish(k)
}
