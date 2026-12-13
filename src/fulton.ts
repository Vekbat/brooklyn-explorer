/** The Fulton bus mall. OTI and DOT geometry with interpreted shop windows.
 * The dated evidence, tenant references and uncertainties are in docs/FULTON.md. */
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Finishes,Front,Kit,type XZ,type Coating} from './kit'
import {common,un} from './light'
import controls from '../data/fulton.json'

const wheel=3335899
// These frontage records replace the generic storefront pass at the same BIN.
export const fultonBins=new Set(Object.keys(controls.fronts).map(Number))
const slate=0x24272c,steel=0x686967,zinc=0x919597,bronze=0x95795b,bone=0xd5c9b4,dusk=0x263536
const frame=(x:number,z:number):XZ=>[-264.84+.88525972*x-.46509702*z,16.54+.46509702*x+.88525972*z]
const ring=(pts:XZ[])=>pts.map(([u,v])=>frame(u,v)).flat()
const rect=(a:number,b:number,c:number,d:number)=>ring([[a,b],[c,b],[c,d],[a,d]])
type Plate=[number,number,number,number,number[]]
// The first roof steps down toward Pearl. The east wing remains on the
// street line. The curtain wall behind the cast iron is set back 6.8 metres.
const upper:Plate[]=[
 [38.41,57.86,12,4,ring([[7.1,42.3],[7.1,7.14],[29.94,7.14],[29.94,.03],[55.78,.03],[59.02,29.8],[57.51,29.83],[57.51,38.46],[83.91,38.46],[83.91,86.28],[79.45,91.25],[-1.62,91.25],[-1.62,79.38],[-5.31,73.97],[-5.12,66.41],[-5.79,57.31],[-13.36,57.19],[-13.14,42.32]])],
 [57.86,62.54,1,1,ring([[7.1,7.14],[29.94,7.14],[29.94,.03],[55.78,.03],[59.02,29.8],[57.51,29.83],[57.51,38.46],[83.91,38.46],[83.91,86.28],[79.45,90.78],[2.4,90.78],[2.4,42.42],[7.1,42.42]])],
 [62.54,68.63,14,1,ring([[7.1,7.14],[30.03,7.14],[30.03,14.69],[38.18,14.69],[38.18,38.6],[81.5,38.6],[81.5,84.21],[7.1,84.21]])],
 [68.63,78.39,4,2,ring([[7.1,7.14],[30.03,7.14],[30.03,14.69],[38.18,14.69],[38.18,47.01],[75.4,47.01],[75.4,77.02],[38.07,77.02],[38.07,84.02],[7.1,84.02]])],
 [78.39,83.32,4,1,ring([[7.1,7.14],[30.03,7.14],[30.03,14.69],[38.18,14.69],[38.18,76.99],[30.03,76.99],[30.03,83.12],[7.1,83.12]])],
 // A recessed occupied level, then two screened mechanical floors. The
 // roof control is 85.34 m above grade, not the pre-expansion 208 ft roof.
 [83.32,88.12,4,1,rect(7.41,26.37,25.88,77.04)],
 [88.12,93.68,14,1,ring([[9.67,28.36],[18.49,28.36],[18.49,54.79],[24.93,54.79],[24.93,76.11],[7.66,76.11],[7.66,45.35],[9.67,45.35]])],
 [93.68,99.72,14,1,ring([[10.18,29.3],[17.71,29.3],[17.71,55.31],[23.41,55.31],[23.41,73.46],[8.4,73.46],[8.4,59.12],[10.18,59.12]])]
]
export function adjustFulton(rows:Block[]){
 // Keep the raised front pavilion separate from the rear penthouse in
 // rooflines.json. Include its volume in the landing and collision model.
 const extra=rows.find(r=>r[0]===3413889&&r[3]===50.25&&!r[9])
 if(extra&&!rows.some(r=>r[0]===3413889&&r[5]===extra[5]+901)){
  const [,x,z,u,v]=controls.fronts['3413889'][0],dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
  const a=(t:number,w:number)=>[x+dx*t+dz*w/len,z+dz*t-dx*w/len]
  const cap=[...a(1/3,1.597),...a(2/3,1.597),...a(2/3,.019),...a(1/3,.019)]
  rows.push([3413889,14,50.25,55.65,1,extra[5]+901,0,[cap],'',0])
 }
 const corner=rows.find(r=>r[0]===3000400&&r[9])
 if(corner&&!rows.some(r=>r[0]===3000400&&!r[9])){
  corner[3]=36.31;corner[4]=5
  const rear=(top:number,polygon:number[])=>rows.push([3000400,14,36.31,top,1,corner[5]+1,0,[polygon],'',0])
  rear(41.31,[-217.32,-20.89,-206.55,-20.55,-206.95,-12.94,-217.39,-13.32])
  rear(39.68,[-232,-21.53,-217.51,-21.15,-217.71,-16,-232,-16.11])
 }
 const b=rows.find(r=>r[0]===wheel&&r[9])
 if(!b||rows.some(r=>r[0]===wheel&&!r[9]))return
 b[3]=38.41;b[4]=5;b[1]=12
 for(const [i,[lo,hi,style,floors,path]] of upper.entries())
  rows.push([wheel,style,lo,hi,floors,b[5]+i+1,0,[path],'',0])
}

// One local opaque decal atlas. Ordinary type is set at runtime. No store
// marks, advertisements or other photographs are packaged.
const decalVert=/*glsl*/`
 varying vec2 st;
 varying vec3 wp,wn;
 void main(){
  wp=position;wn=normal;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const decalFrag=common+/*glsl*/`
 uniform sampler2D ink;
 varying vec2 st;
 varying vec3 wp,wn;
 void main(){
  vec4 s=texture2D(ink,st);
  if(s.a<.42)discard;
  float vis=visibility(wp,wn);
  vec3 c=illuminate(s.rgb,wp,wn,1.,vis);
  gl_FragColor=vec4(finish(mix(c,s.rgb,.38),wp),1.);
 }`
class Planes{
 p:number[]=[];n:number[]=[];uv:number[]=[];index:number[]=[]
 quad(f:Front,x:number,y:number,d:number,w:number,h:number,u=0,v=0,U=1,V=1){
  const a=this.p.length/3
  for(const [xx,yy,i,j] of [[-1,-1,u,v],[1,-1,U,v],[1,1,U,V],[-1,1,u,V]]){
   this.p.push(...f.at(x+xx*w*.5,y+yy*h*.5,d));this.n.push(-f.dz,0,f.dx);this.uv.push(i,j)
  }
  this.index.push(a,a+1,a+2,a,a+2,a+3)
 }
 mesh(name:string,mat:T.ShaderMaterial){
  const g=new T.BufferGeometry()
  for(const [n,d,size] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2]] as const)g.setAttribute(n,new T.Float32BufferAttribute(d,size))
  g.setIndex(this.index);g.computeBoundingSphere()
  const m=new T.Mesh(g,mat);m.name=name;return m
 }
}
class Ink extends Planes{
 atlas=document.createElement('canvas')
 ctx:CanvasRenderingContext2D
 slots=new Map<string,[number,number]>()
 constructor(){
  super()
  const scale=touch?.5:1
  this.atlas.width=2048*scale;this.atlas.height=1024*scale
  this.ctx=this.atlas.getContext('2d')!;this.ctx.scale(scale,scale)
 }
 print(f:Front,x:number,y:number,d:number,w:number,h:number,title:string,c='#fff',font='700 52px Arial',space=0){
  const key=title+c+font+space
  if(!this.slots.has(key)){
   const i=this.slots.size,px=i%4*512,py=Math.floor(i/4)*64
   if(py>=1024)throw Error('Fulton lettering atlas is full')
   this.slots.set(key,[px,py])
   const ctx=this.ctx
   ctx.fillStyle=c;ctx.textBaseline='middle';ctx.textAlign='center';ctx.font=font;ctx.letterSpacing=space+'px'
   const width=ctx.measureText(title).width
   ctx.save();ctx.translate(px+256,py+34);ctx.scale(492/width,1);ctx.fillText(title,0,0);ctx.restore()
  }
  const [u,v]=this.slots.get(key)!
  this.quad(f,x,y,d,w,h,(u+5)/2048,1-(v+61)/1024,(u+507)/2048,1-(v+3)/1024)
 }
 done(p:Finishes){
  const tex=new T.CanvasTexture(this.atlas);tex.anisotropy=touch?3:7
  return this.mesh('Fulton · street lettering',new T.ShaderMaterial({vertexShader:decalVert,fragmentShader:decalFrag,uniforms:{...p.lights,ink:un(tex)}}))
 }
}

// View-dependent merchandise layers. Keep oblique views on the front
// reflection, and move the rails and the rear wall on separate ray planes.
const displayVert=decalVert.replace('varying vec2 st;', 'attribute float theme; varying float style; varying vec2 st;').replace('st=uv;', 'st=uv;style=theme;')
const displayFrag=common+/*glsl*/`
 uniform samplerCube envTex;
 uniform vec3 probeCenter;
 uniform float reflectOn;
 varying float style;
 varying vec2 st;
 varying vec3 wp,wn;
 float stripe(float x,float width){
  float a=clamp(fwidth(x),.002,.28);
  return 1.-smoothstep(width-a,width+a,abs(x));
 }
 float arch(vec2 q,float w,float h){
  return 1.-smoothstep(-.009,.009,length(vec2(q.x,max(0.,q.y-h)))-w);
 }
 vec3 shop(vec2 p,vec2 nearer,float phase){
  float ident=hash(vec2(phase,21.));
  vec3 cream=vec3(.891,.799,.65),rust=vec3(.75,.218,.105),blue=vec3(.112,.32,.415),olive=vec3(.28,.349,.232);
  vec3 oak=mix(vec3(.413,.259,.161),vec3(.506,.419,.337),ident);
  vec3 wall=oak*(.776+.117*valueNoise(p*vec2(176.,4.)));
  wall*=.72+.28*smoothstep(.01,.11,fract(p.x*14.));
  float level=mod(phase,10.);
  if(level<1.6){
    // Clothing rails and hangers.
    wall=mix(wall,vec3(.095,.11,.109),.59);
    wall=mix(wall,cream*.71,stripe(p.y-.75,.008));
    vec2 q=p*vec2(5.,1.);
    float r=hash(vec2(floor(q.x),phase));
    float a=abs(fract(q.x)-.5);
    vec3 fabric=mix(cream,blue,r);fabric=mix(fabric,rust,step(.863,r));
    fabric*=.784+.141*cos(a*12.84)+.06*sin(a*29.+q.y*3.21);
    float hanger=stripe(.723-p.y-a*.093,.006)+stripe(a,.019)*step(.71,p.y)*step(p.y,.75);
    wall=mix(wall,cream*.75,clamp(hanger,0.,1.));
    float edge=.704-a*.071;
    wall=mix(wall,fabric,step(p.y,edge)*step(.267+.17*r,p.y));
    wall=mix(wall,vec3(.115,.089,.067),stripe(p.y-.18,.06));
    if(level>.8){
     // A single garment on a nearer display rail.
     wall*=.396;
     vec2 g=vec2(abs(nearer.x-.5),nearer.y);
     float cap=.759-g.x*.227;
     float sleeve=step(.558,g.y)*step(g.x,.418+(.648-g.y)*.27);
     float body=max(step(g.x,.294-.043*sin(g.y*6.9)),sleeve);
     body*=step(g.y,cap)*step(.252+.063*ident,g.y);
     body*=smoothstep(.061,.079,length(vec2(g.x,.749-g.y)*vec2(.717,1.)));
     float lit=.87+.126*cos(22.*g.x+.911*g.y)+.073*sin(g.x*66.+g.y);
     vec3 dyed=mix(cream,rust,step(.529,ident));
     dyed=mix(dyed,blue,step(.82,ident));
     wall=mix(wall,dyed*lit,body);
     wall+=cream*.143*stripe(g.y-(.277+.063*ident),.006)*body;
     wall=mix(wall,cream*.671,stripe(g.x,.012)*step(.748,g.y)*step(g.y,.87));
     wall=mix(wall,cream*.541,stripe(g.y-.87,.009));
    }
  }else if(level<2.7){
    // Lit stepped shelving with shoes or small boxes.
    vec2 q=p*vec2(2.7,5.3),f=fract(q);
    float r=hash(floor(q)+phase);
    wall*=.54+.26*f.y;
    wall=mix(wall,cream*.49,stripe(f.y-.03,.058));
    wall+=vec3(.83,.63,.31)*stripe(f.y-.931,.021);
    float body=step(.116,f.y)*step(f.y,.311+.19*r+.139*step(f.x,.35))*step(.14,f.x)*step(f.x,.799);
    wall=mix(wall,mix(cream,blue,step(.49,r))*(.73+.31*f.y),body);
    wall=mix(wall,cream*.81,stripe(f.y-.161,.042)*step(.14,f.x)*step(f.x,.823));
  }else if(level<3.6){
    // Jewelry and warm pendant light. Counter at a shallower depth.
    wall*=.53;
    vec2 q=vec2(fract(p.x*2.)-.5,p.y);
    float h=.711+.074*ident;
    float glow=length((q-vec2(0.,h))*vec2(.58,1.9));
    wall+=vec3(.56,.362,.167)*exp(-glow*5.32);
    wall=mix(wall,vec3(.102,.085,.067),stripe(q.x,.01)*step(h,p.y));
    wall=mix(wall,vec3(1.22,.974,.678),1.-smoothstep(.106,.114,glow));
    wall=mix(wall,oak*.57,step(nearer.y,.254));
    wall=mix(wall,cream*.795,stripe(nearer.y-.244,.009));
    vec2 q2=vec2(fract(nearer.x*2.)-.5,(nearer.y-.256)*5.1);
    float neck=step(0.,q2.y)*step(q2.y,.89)*(1.-smoothstep(.026,.069,abs(q2.x)-(.34-.27*q2.y)));
    wall=mix(wall,cream*.7,neck);
    wall=mix(wall,vec3(.98,.837,.49),stripe(abs(q2.x)-.26*(q2.y-.302),.022)*neck);
  }else if(level<5.6){
    // Printed original abstraction behind glass, no advertising copy.
    vec2 uv=(p-.5)*vec2(.91,1.36);
    vec3 layer=mix(blue,rust,step(.37,ident));
    wall=mix(wall,layer,.89);
    wall=mix(wall,cream*.78,arch(uv+vec2(.16,.024),.323,.051));
    wall=mix(wall,olive*.81,arch(uv+vec2(.044,-.021),.226,.072));
    wall=mix(wall,cream*.94,1.-smoothstep(.148,.153,length(uv-vec2(.169,.286))));
    wall*=.958+.076*valueNoise(p*vec2(43.,12.));
  }else if(level<6.6){
    // A café counter, hanging lamps and a row of bar stools.
    wall*=.383;
    vec2 panel=fract(p*vec2(2.,1.));
    vec2 d=abs(panel-vec2(.5,.671));
    wall=mix(wall,cream*.69,step(d.x,.454)*step(d.y,.116));
    wall=mix(wall,rust*.86,step(d.x,.387)*step(d.y,.052));
    vec2 q=vec2(fract(nearer.x*2.)-.5,nearer.y);
    float y=.725+ident*.06;
    wall=mix(wall,vec3(.104,.08,.069),stripe(q.x,.014)*step(y,q.y));
    wall=mix(wall,vec3(1.16,.864,.49),1.-smoothstep(.076,.086,length((q-vec2(0.,y))*vec2(.54,1.))));
    wall=mix(wall,oak*.91,step(p.y,.345));
    wall=mix(wall,cream*.78,stripe(p.y-.345,.016));
    wall=mix(wall,vec3(.103,.097,.082),stripe(q.x,.038)*step(q.y,.171));
    wall=mix(wall,rust*.767,stripe(q.y-.181,.017)*step(abs(q.x),.27));
  }else if(level<7.6){
    // Upright electronics on a pale counter, with individual spotlights.
    vec2 q=fract(p*vec2(3.,2.))-vec2(.5,.5);
    float r=hash(floor(p*vec2(3.,2.))+phase);
    wall=mix(wall,cream,.59);
    wall+=vec3(.524,.467,.372)*stripe(q.y-.39,.012);
    wall=mix(wall,vec3(.146,.168,.184),step(abs(q.x),.21)*step(abs(q.y+.136),.191));
    wall=mix(wall,mix(blue,rust,r),step(abs(q.x),.184)*step(abs(q.y+.111),.136));
    wall=mix(wall,cream*.92,stripe(q.y+.35,.027));
  }else if(level<8.6){
    // Warm produce bins in front of cooler cases.
    vec2 q=fract(p*vec2(7.,6.));
    float r=hash(floor(p*vec2(7.,6.))+phase);
    wall*=.41;
    wall=mix(wall,cream*.73,stripe(q.y-.094,.046));
    wall=mix(wall,mix(rust,olive,step(.42,r)),step(q.x,.866)*step(q.y,.772)*step(.193,q.y));
    q=fract(nearer*vec2(8.,12.))-.5;
    float fruit=(1.-smoothstep(.403,.484,length(q)))*step(nearer.y,.364);
    wall=mix(wall,mix(vec3(.912,.621,.126),olive,step(.481,r))*(1.-.54*length(q)),fruit);
    wall=mix(wall,oak,step(nearer.y,.146));
  }else{
    // Fritted green glass on the low Bridge Street corner.
    vec2 q=abs(fract(p*vec2(7.,8.))-.5);
    float d=q.x+q.y;
    float tile=(1.-smoothstep(.277,.36,d))*step(.052,p.y)*step(p.y,.944);
    wall=mix(vec3(.081,.171,.162),vec3(.593,.815,.679),tile*.887);
  }
  float fade=smoothstep(-.025,.086,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));
  return mix(vec3(.058,.071,.074),wall,fade);
 }
 void main(){
  vec3 eye=normalize(cameraPosition-wp),n=normalize(wn);
  float f=clamp(dot(eye,n),.11,1.);
  vec3 r=reflect(-eye,n);
  vec3 env=skyColor(r);
  if(reflectOn>.5&&probe<.5){
    vec3 delta=wp-probeCenter;
    env=textureCube(envTex,normalize(r+delta/max(41.,length(delta)*1.93))).rgb;
  }
  if(style>99.){
    // Analytic round head under the curved stone arch.
    vec2 q=vec2(2.*st.x-1.,st.y);
    float radius=length(q);
    if(radius>1.)discard;
    vec3 c=mix(vec3(.148,.187,.205),env*vec3(.69,.776,.854),.627+.24*pow(1.-f,2.));
    float a=atan(q.y,q.x);
    float metal=max(stripe(radius-.933,.022),stripe(sin(a*5.)*radius,.018));
    c=mix(c,vec3(.165,.151,.119),metal*.807);
    gl_FragColor=vec4(finish(c,wp),1.);return;
  }
  vec2 slide=vec2(dot(eye,vec3(n.z,0.,-n.x)),eye.y)/f;
  vec3 back=shop(st-slide*vec2(.124,.082),st-slide*vec2(.063,.041),style);
  vec3 c=mix(back,env*vec3(.698,.765,.838),.28+.595*pow(1.-f,2.36));
  c+=vec3(.663,.569,.349)*stripe(st.y-.959,.009);
  gl_FragColor=vec4(finish(c,wp),1.);
 }`
class Windows extends Planes{
 themes:number[]=[]
 merchandise(f:Front,x:number,y:number,d:number,w:number,h:number,t:number){
  this.quad(f,x,y,d,w,h);this.themes.push(t,t,t,t)
 }
 finish(p:Finishes){
  const mesh=this.mesh('Fulton · shop windows',new T.ShaderMaterial({vertexShader:displayVert,fragmentShader:displayFrag,uniforms:p.lights}))
  mesh.geometry.setAttribute('theme',new T.Float32BufferAttribute(this.themes,1))
  return mesh
 }
}

function faceSlice(f:Front,a:number,b:number){return f.kit.face(f.xz(a),f.xz(b))}
function beam(f:Front,x:number,y:number,d:number,u:number,v:number,e:number,w:number,c:number,m:Coating='metal'){
 f.kit.beam(f.at(x,y,d),f.at(u,v,e),w,c,m,'box')
}
const fittings={
 3000374:['PANDA EXPRESS',0x7d3028,0x4f3c36,6,3.57],
 3000385:["Raising Cane’s",0x9b3027,0x392f28,6,5.39],
 3429047:['JD SPORTS',0x222329,0x303233,2,7.3],
 3000440:['GAP FACTORY',0x18314a,0x444244,0,6.1],
 3000441:['five below',0x17628b,0x363840,2,4.1],
 3000443:['PANDORA',0x232127,0x302d2b,3,3.8],
 3329437:['AMERICAN EAGLE',0x283443,0x383c3e,0,5.9],
 3000444:['446',0x353836,0x30302d,4,1.28],
 3000400:['RAINBOW',0x862745,0x282425,1,5.8],
 3332518:['T-Mobile',0x9f1e59,0x373438,7,4.72],
 3000447:['ALDO',0x232227,0x3d3838,2,3.32],
 3000323:['The Fresh Grocer',0x344f3b,0x292c2c,8,9.3],
} as const
type ShopSpec=readonly[string,number,number,number,number]
function shopfront(f:Front,b:Block,ink:Ink,windows:Windows,spec:ShopSpec,signOff=0){
 const [name,fascia,trim,style,span]=spec,mid=f.l/2,top=b[2]+5.2
 const h=f.h(mid),head=Math.max(h+3.31,top-1.52)
 const n=Math.max(3,Math.round(f.l/(f.l>26?2.12:1.69))),w=f.l/n
 const paired=n>=5&&(n%2===0||n>10)
 const center=Math.floor(n*.5),first=paired?center-1:center
 const opaque=fascia===0x232127
 const front=opaque?0xd8cdb6:fascia
 f.trim(top-.051,.13,.191,.37,0x252622,'metal')
 f.trim((head+top)*.5,.184,top-head+.073,.404,front,'matte')
 f.trim(head+.026,.233,.102,.47,trim,'metal')
 f.trim(head+.14,.327,.047,.205,opaque?bronze:0xb1b1a4,'metal')
 if(name&&name!=='H&M'){
  const wide=Math.min(span,f.l*.83)
  const color=opaque?'#292328':'#f7f1df'
  const font=opaque?'500 51px Arial':name==='446'?'bold 50px Georgia':'bold 53px Arial'
  ink.print(f,mid+signOff,(head+top)*.5+.015,.403,wide,Math.min(1.035,(top-head)*.826,wide*2.39/name.length),name,color,font,opaque?7:3.6)
 }
 const accent=opaque?bronze:trim
 for(let i=0;i<=n;i++){
  const x=i*w,g=f.h(x,.062)
  const end=i===0||i===n
  f.box(x,(g+head)*.5-.101,.111,end?.21:.074,head-g+.215,.243,trim,'metal')
  if(end||(!touch&&i%4===2))f.box(x,(g+head)*.5,.246,end?.078:.034,head-g,.082,accent,'metal')
  if(i===n)continue
  const u=x+w*.5,y=f.h(u,.151),door=i>=first&&i<=center
  if(door){
   const max=y+2.68
   f.box(u,y+1.294,.076,w-.095,2.79,.108,trim,'metal')
   f.box(u,y+1.389,.149,w-.213,2.394,.058,dusk,'glass')
   const hand=u+(paired&&i===center?-1:1)*(w*.5-.257)
   f.box(hand,y+1.238,.228,.043,.851,.069,opaque?bronze:zinc,'metal')
   if(!touch)for(const d of [-1,1])f.box(hand,y+1.238+d*.347,.198,.053,.036,.091,accent,'metal')
   f.box(u,y+.026,.187,w,.163,.471,0x999594)
   f.box(u,max,.13,w,.161,.246,trim,'metal')
   f.box(u,(head+max)*.5,.085,w-.118,head-max-.027,.059,0x25323b,'glass')
  }else{
   const sill=y+.327
   f.box(u,y+.064,.117,w,.521,.274,trim)
   f.box(u,sill,.165,w,.061,.264,accent,'metal')
   const pattern=(i+b[5])%7
   const pane=style<2?(pattern===0?5:pattern===1?2:pattern%2):style
   windows.merchandise(f,u,(sill+head)*.5,.062,w-.067,head-sill-.028,pane+10*(i%7)+b[5]%3*.098)
   if(i%4===0&&!touch)f.box(u,head-.067,.289,w*.47,.042,.141,0xecd8a8,'lit')
  }
 }
 const entry=(first+center+1)*w*.5,canopy=Math.min(f.l-.22,(paired?2:1)*w+1.73)
 f.box(entry,head-.11,.676,canopy,.137,1.422,0x344553,'glass')
 f.box(entry,head-.087,1.393,canopy,.142,.091,accent,'metal')
 for(const s of [-1,1]){
  const x=entry+canopy*.432*s
  f.box(x,head-.186,.683,.093,.123,1.436,accent,'metal')
  beam(f,x,head-.061,1.314,x,head+.739,.236,.044,zinc)
 }
 // Modest cantilevered address plaques read along the street as well as head-on.
 if(name&&f.l>7.7&&name!=='446'&&b[0]!==3000323){
  const center=f.l-.729,at=head-.094
  f.box(center,at+.668,.679,.102,.117,1.376,slate,'metal')
  f.box(center,at+.125,.906,.14,.926,1.068,front)
  for(const s of [-1,1]){
   const sign=f.kit.face(f.xz(center+s*.072,.906+s*.535),f.xz(center+s*.072,.906-s*.535))
   const text=name
   ink.print(sign,.535,at+.142,.012,.815,Math.min(.58,1.88/text.length),text,opaque?'#262323':name==='H&M'?'#9d1d30':'#f4ecd9','600 49px Arial')
  }
 }
}
function cornice(f:Front,b:Block){
 const top=b[3],light=b[1]===1?0xa49380:0x888987
 f.trim(top-.072,.151,.286,.392,0x54534b,'metal')
 f.trim(top-.397,.06,.347,.194,light)
 f.trim(b[2]+5.37,.197,.191,.37,light)
 if(b[1]===7||b[1]===4)return
 const segments=Math.round(f.l/(b[1]===2?3.26:2.48))
 if(segments<2||segments>17)return
 const w=f.l/segments,lo=b[2]+5.2,levels=Math.max(1,b[4]-1),unit=(top-lo)/levels
 for(let i=0;i<segments;i++){
  const x=(i+.5)*w
  for(let j=0;j<levels;j++){
   const y=lo+(j+.5)*unit
   f.box(x,y-unit*(b[1]===2?.35:.302),.072,w*(b[1]===2?.812:.64),.113,.22,light)
   if(!touch&&j===levels-1)f.box(x,y+unit*.304,.087,w*.678,.167,.223,0x877969)
  }
 }
}
function stores(k:Kit,rows:Block[],ink:Ink,windows:Windows){
 for(const [token,edges] of Object.entries(controls.fronts)){
  const id=+token
  if(id===wheel)continue
  const b=rows.find(r=>r[0]===id&&r[9])!
  const faces=edges.map(([,x,z,u,v])=>k.face([x,z],[u,v]))
  if(id===3000400){
   rainbow(faces[0],b,ink,windows)
  }else if(id===3413889){
   offerman(faces[0],b,ink,windows)
   bridgeCorner(faces[1],b,ink,windows)
  }else if(id===3388462){
   const f=faces[0]
   shopfront(faceSlice(f,0,11.86),b,ink,windows,['',0x303942,0x323236,2,4.12])
   shopfront(faceSlice(f,11.86,28.83),b,ink,windows,['AT&T',0x286c9c,0x54575a,7,3.93])
   shopfront(faceSlice(f,28.83,f.l),b,ink,windows,['CHIPOTLE',0x493026,0x483e32,6,6.17])
   cornice(f,b)
  }else if(id===3332518){
   const f=faces[0]
   shopfront(faceSlice(f,0,7.49),b,ink,windows,['',0x443329,0x312f2c,2,1])
   shopfront(faceSlice(f,7.49,19.37),b,ink,windows,fittings[id])
   shopfront(faceSlice(f,19.37,f.l),b,ink,windows,['',0x514540,0x474443,5,1])
   namm(f,b,ink,windows)
  }else{
   const f=faces[0],spec=fittings[id as keyof typeof fittings]
   if(!spec)continue
   shopfront(f,b,ink,windows,spec)
   cornice(f,b)
   if(id===3000444){
    const side=k.face([-204.3,81.81],[-190.52,55.59])
    shopfront(side,b,ink,windows,['',0x343634,0x393d3d,4,1])
    cornice(side,b)
    f.trim(b[2]+5.27,.271,.282,.57,0x736557,'metal')
   }
   if(id===3000323){
    const n=Math.floor(f.l/3.18),y=b[2]+6.91
    for(let i=0;i<n;i++)f.box((i+.5)*f.l/n,y,.181,2.79,3.24,.185,0x2d383b,'glass')
    f.trim(y+1.68,.263,.193,.475,0x496052,'metal')
   }
  }
 }
}

// Raised cast surrounds with a single curved glass opening underneath.
function arch(f:Front,x:number,y:number,d:number,r:number,c:number,display:Windows){
 const count=touch?7:12
 display.merchandise(f,x,y+r*.5,d-.067,2*r,r,100)
 for(let i=0;i<count;i++){
  const a=Math.PI*i/count,b=Math.PI*(i+1)/count
  beam(f,x+r*Math.cos(a),y+r*Math.sin(a),d,x+r*Math.cos(b),y+r*Math.sin(b),d,.12,c,'matte')
 }
 f.box(x,y+r+.058,d+.044,.2,.194,.198,0xeeeac6)
}
function historic(f:Front,display:Windows){
 const mint=0xb1b989,pale=0xd1d5a4,shadow=0x767c57,top=38.41
 f.trim(30.622,.132,15.656,.294,mint)
 for(const [y,depth,h,c] of [[23.48,.374,.286,pale],[24.01,.312,.51,mint],[24.37,.409,.128,pale],
  [28.42,.439,.175,pale],[28.73,.322,.282,mint],[29.01,.457,.119,pale],
  [33.1,.422,.198,shadow],[33.47,.357,.378,mint],[33.87,.593,.168,pale],
  [34.221,.619,.273,pale],[34.49,.491,.152,shadow],[38.2,.615,.257,pale],[top,.684,.117,shadow]]){
  f.trim(y,depth*.5,h,depth,c)
 }
 const width=f.l/9
 for(let j=0;j<=9;j++){
  const u=width*j
  if(j<9){
   const x=u+width*.5
   for(const [lo,h,w] of [[24.67,3.41,2.51],[29.33,3.26,2.31],[34.81,1.36,1.6]]){
    const c=lo+h*.5
    f.box(x,c,.301,w,h,.112,shadow)
    f.box(x,c,.379,w-.22,h-.047,.055,0x435354,'glass')
    f.box(x,c+.136,.442,w-.16,.126,.094,mint)
    f.box(x,lo,.442,w+.23,.19,.199,pale)
    if(lo<33){
     f.box(x,lo+h+.076,.404,w+.25,.211,.306,pale)
     f.box(x,lo+h+.248,.471,w+.43,.113,.269,mint)
     if(!touch)for(const s of [-1,1])f.box(x+s*(w*.5-.032),c,.413,.116,h,.101,mint)
    }else{
     arch(f,x,lo+h,.513,w*.5,pale,display)
     if(j%3===1){
      f.box(x,37.853,.434,2.928,.355,.637,pale)
      for(const s of [-1,1])beam(f,x,39.23,.664,x+s*1.66,38.32,.664,.218,pale,'matte')
      f.box(x,38.44,.414,2.377,.673,.566,mint)
     }
    }
   }
   for(let i=0;i<(touch?3:6);i++)f.box(u+(.5+i)*width/(touch?3:6),34.05,.526,.153,.246,.166,shadow)
  }
  const major=j%3===0
  for(const [base,h] of [[24.46,3.93],[29.04,4.01],[34.55,3.35]]){
   const w=major?.471:.263
   f.box(u,base+h*.5,.388,w,h,.338,mint)
   f.box(u,base+.165,.484,w+.17,.314,.337,pale)
   f.box(u,base+h-.199,.51,w+.224,.377,.396,pale)
   if(!touch){
    f.box(u,base+h*.5,.538,.111,h-.71,.136,pale)
    f.box(u,base+h-.475,.512,w+.115,.117,.27,shadow)
   }
  }
 }
}
function deco(f:Front){
 const dark=0x47382e,br=0x835940,light=0xa77047,pale=0xb4a18a
 f.trim(42.81,.174,39.83,.38,0x553e30)
 f.trim(52.73,.081,19.86,.284,dark)
 const module=f.l/3
 for(let j=0;j<3;j++){
  const x=(j+.5)*module
  const w=module-1.55
  f.box(x,42.176,.397,w,37.89,.151,0x322b2b)
  for(let i=0;i<3;i++){
   const u=x+(i-1)*w/3
   for(let y=0;y<7;y++){
    const v=25.384+y*5.096
    f.box(u,v,.522,w/3-.36,3.062,.159,0x252c37,'glass')
    f.box(u,v-.08,.647,w/3-.263,.138,.181,0x241f22,'metal')
    if(!touch){
     f.box(u,v,.645,.083,3.061,.152,slate,'metal')
     f.box(u,v-1.515,.65,w/3-.211,.126,.216,0x62574c,'metal')
    }
   }
  }
  for(const v of [27.91,48.14,58.47]){
   f.box(x,v,.521,w+.178,1.741,.274,pale)
   for(let j=0;j<3;j++)f.box(x+(j-1)*w/3,v,.677,w/3-.455,1.006,.102,0xa19079)
   f.box(x,v+.879,.619,w+.173,.151,.401,bone)
  }
  for(const s of [-1,1]){
   const u=x+s*w/6
   f.box(u,42.59,.592,.344,37.23,.516,br)
   f.box(u,42.59,.873,.106,37.21,.134,light)
  }
 }
 for(let i=0;i<=3;i++){
  const u=Math.max(.68,Math.min(f.l-.68,i*module))
  f.box(u,43.232,.476,1.519,39.796,.829,br)
  for(let j=-2;j<=2;j++){
   f.box(u+.285*j,43.081,.937,.174,39.774,.351,light)
   f.box(u+.285*j,61.923,1.065,.164,.447,.286,pale)
  }
  f.box(u,63.025,.683,1.672,.321,.983,light)
 }
 f.trim(60.47,.423,.357,.69,br)
 f.trim(61.618,.426,.118,.102,slate,'metal')
 if(!touch)for(let i=0;i<=69;i++)f.box(i*f.l/69,60.997,.463,.045,1.13,.042,slate,'metal')
 f.trim(23.31,.216,.404,.886,bone)
}
function podium(f:Front,ink:Ink){
 const k=f.kit,h=f.h(f.l*.5),top=23.29
 f.trim((top+h)*.5,.055,top-h+.287,.148,0x9e9485)
 f.trim(20.498,.408,5.019,.813,0xbfad92)
 for(const y of [18.132,21.683,22.953])f.trim(y,.82,.043,.109,0x756e60,'metal')
 for(let i=0;i<22;i++)f.box((i+.5)*f.l/22,20.495,.839,.035,4.967,.078,0x988c7b)
 const bays=11,w=f.l/bays
 for(let i=0;i<bays;i++){
  const x=w*(i+.5),y=f.h(x+.15),high=18.124-y
  const station=i===0
  f.box(x,y+high*.5,.175,w-.18,high+.144,.14,0x453e36)
  const trim=[0x7e766a,0x867e71,0x797169][i%3]
  f.box(x,y+high*.47,.278,w-.427,high-.08,.153,station?0x182226:trim,'metal')
  for(let j=0;j<(touch?8:16)&&!station;j++)f.box(x,y+high*(j+.4)/(touch?8:16),.364,w-.585,.039,.038,0x63594d,'metal')
  for(const s of [-1,1]){
   f.box(x+s*(w*.5-.145),y+high*.5,.371,.306,high+.271,.799,0x9b8d74)
   f.box(x+s*(w*.5-.14),y+.412,.531,.33,1.06,.577,0x47423e)
  }
  if(station){
   // MTA records an easement on this wall. No claim about its open hours.
   f.box(x,y+3.19,.508,w-.491,1.019,.331,0x171b1b)
   f.box(x,y+3.64,.679,w-.634,.029,.049,0xdbd5cb)
   ink.print(f,x-.62,y+3.256,.684,2.38,.553,'Hoyt St')
   for(let i=0;i<2;i++){
    const u=x+.997+i*.563
    k.beam(f.at(u,y+3.192,.674),f.at(u,y+3.192,.711),.461,0xba2a27,'matte','tube')
    ink.print(f,u,y+3.21,.724,.201,.377,String(i+2))
   }
   f.box(x,y+2.439,.371,w-.799,.085,.188,0xbab6a2)
   f.box(x,y+.128,.517,w-.883,.328,.28,0x787672)
  }
  f.box(x,17.999,.407,w-.281,.066,.59,0xd1bf99,'lit')
 }
 for(const i of [1,6,10]){
  const x=(i+.5)*w
  f.box(x,18.454,1.052,w+.176,.284,2.28,0x9a8b78)
  f.box(x,18.368,2.152,w+.181,.275,.169,0x45423e,'metal')
 }
}
function wheeler(k:Kit,ink:Ink,display:Windows){
 const f=k.face([-215.39,42.52],[-264.84,16.54])
 historic(faceSlice(f,25.86,f.l),display);deco(faceSlice(f,0,25.86));podium(f,ink)
 const cheek=k.face(frame(29.94,.03),frame(29.94,7.14))
 cheek.trim(50.26,.062,24.53,.213,0x764635)
 for(let j=0;j<5;j++)cheek.trim(39.66+j*4.71,.178,.056,.04,0x543126)
 for(let j=1;j<4;j++)cheek.box(j*cheek.l/4,50.26,.175,.045,24.526,.037,0x59362b)
 const inner=k.face(frame(30.056,7.1),frame(7.049,7.1))
 const low=38.41,hi=83.32
 inner.trim((low+hi)*.5,.183,hi-low,.418,0x263842,'glass')
 for(let j=0;j<=14;j++)inner.box(inner.l*j/14,(low+hi)*.5,.414,.078,hi-low,.124,0x262e31,'metal')
 for(let i=0;i<=9;i++){
  const y=low+i*(hi-low)/9
  inner.trim(y,.433,.269,.217,0x394045,'metal')
  inner.trim(y-.762,.393,.074,.123,0x2d3539,'metal')
 }
 for(const x of [.28,inner.l-.28])inner.box(x,(hi+low)*.5,.501,.651,hi-low+.761,1.297,0xabaaa2,'metal')
 inner.trim(hi-.014,.476,.722,1.477,0xb0b0a7,'metal')
 const stair=k.face(frame(38.17,14.62),frame(30.04,14.62))
 stair.trim(72.78,.163,20.97,.388,0x869b9d,'metal')
 for(let i=0;i<9;i++){
  const y=62.68+i*2.249
  const sign=i%2===0?1:-1
  beam(stair,4.08-sign*2.55,y,.367,4.08+sign*2.55,y+2.249,.367,.109,0x596668,'metal')
 }
 stair.trim(83.084,.373,.58,.773,0xa4a69d,'metal')
 for(let i=0;i<=9;i++)stair.trim(62.68+i*2.249,.414,.181,.209,steel,'metal')
 for(let i=0;i<=4;i++)stair.box(i*stair.l/4,72.758,.427,.104,20.986,.173,slate,'metal')
 const edge=k.face(frame(7.08,7.14),frame(7.08,83.12))
 edge.trim(60.83,.019,44.91,.097,0x39454e,'glass')
 for(let j=0;j<9;j++)edge.trim(39.02+j*4.978,.083,2.173,.126,0xa8a69f,'metal')
 edge.trim(82.919,.047,.99,.236,0xbdbcb7,'metal')
 for(let j=0;j<=18;j++)edge.box(edge.l*j/18,60.86,.154,.105,44.957,.124,steel,'metal')
 const terrace=k.face(frame(6.69,6.81),frame(29.74,6.81))
 for(const x of [5.67,13.37,18.923]){
  terrace.box(x,83.565,8.03,3.58,.439,7.632,0x78765d)
  terrace.box(x,83.671,8.03,3.28,.386,7.253,0x6f754f)
 }
 // Mechanical roof and guard measured in tower coordinates.
 const plant=k.face(frame(10.19,29.3),frame(10.19,55.31))
 plant.trim(96.61,.106,6.16,.227,0x727877,'metal')
 for(let j=0;j<(touch?7:15);j++)plant.trim(94.01+j*(touch?.824:.383),.229,.084,.061,0x464e4d,'metal')
 const rear=k.face(frame(7.1,83.09),frame(30.03,83.09))
 rear.trim(83.849,.027,1.086,.089,0x334047,'glass')
 const machinery=k.face(frame(40.18,49.19),frame(73.84,49.19))
 for(let i=0;i<5;i++){
  const u=3.11+i*6.085
  machinery.box(u,79.11,14.21,3.54,1.44,4.36,0x96958b,'metal')
  machinery.tube(u,79.83,14.21,2.69,.17,0x545a55,'metal','rod')
 }
 for(let j=0;j<4;j++){
  const v=29.538+j*5.268
  terrace.tube(9.428,99.451,v,3.23,.31,0x757870,'metal','rod')
  terrace.tube(9.428,99.757,v,2.567,.076,0x373935,'metal','rod')
 }
}

// DOT lists five shelter structures at three bus stops. Keep them open on
// the curb side. The asset register does not list benches or leaning bars.
const glassFrag=common+/*glsl*/`
 varying vec2 st;
 varying vec3 wp,wn;
 uniform samplerCube envTex;
 uniform vec3 probeCenter;
 uniform float reflectOn;
 void main(){
   vec3 n=gl_FrontFacing?wn:-wn,eye=normalize(cameraPosition-wp);
   vec3 r=reflect(-eye,n);
   vec3 c=skyColor(r);
   if(reflectOn>.5&&probe<.5){
     vec3 delta=wp-probeCenter;
     c=textureCube(envTex,normalize(r+delta/max(43.,length(delta)*2.34))).rgb;
   }
   float fr=pow(1.-abs(dot(eye,n)),3.7);
   float grime=valueNoise(vec2(st.x*236.,st.y*4.));
   vec3 albedo=mix(vec3(.205,.29,.315),c,.559+fr*.318);
   float alpha=.238+fr*.466+.042*grime+.084*(1.-smoothstep(0.,.15,st.y));
   gl_FragColor=vec4(finish(albedo,wp),alpha);
 }`
function shelters(k:Kit,ink:Ink){
 const glass=new Planes()
 for(const [,id,px,pz,width,dir] of controls.shelters){
  const x=+px,z=+pz,w=+width,half=w*.5
  const f=k.face([x,z],[x+.88526*(+dir),z+.4651*(+dir)])
  const h=f.h(0),lo=h+.199,hi=h+2.377
  const cross=id==='307491'?'Hoyt St':id==='302433'?'Jay St':'Smith St'
  const routes=id==='302945'?'B25   B38   B52':'B25   B26   B38   B52'
  // Bright metal perimeter, laminated roof, open curb face.
  f.box(0,hi+.059,0,w-.103,.044,1.414,0x869398,'glass')
  for(const s of [-1,1]){
   f.box(0,hi,s*.683,w,.158,.121,0x9a9d99,'metal')
   f.box(0,hi-.075,s*.656,w,.035,.108,0x515754,'metal')
   const u=(half-.078)*s
   f.box(u,hi,0,.157,.172,1.489,0x818787,'metal')
   for(const d of [-.567,.439]){
    const ground=f.h(u,d)-.023
    f.box(u,(hi+ground)*.5,d,.105,hi-ground,.119,0x777e7b,'metal')
    f.box(u,ground+.111,d,.187,.226,.191,0x575a57,'metal')
   }
   f.box(u,lo,-.061,.078,.055,1.037,steel,'metal')
   const side=k.face(f.xz(u,.447*s),f.xz(u,-.447*s))
   glass.quad(side,.514,(lo+hi)*.5,0,1.019,hi-lo)
  }
  const rail=half-.079
  f.box(0,lo,-.567,w-.12,.047,.083,steel,'metal')
  glass.quad(f,0,(lo+hi)*.5,-.567,w-.18,hi-lo)
  for(const s of [-1,1]){
   f.box(rail*s/3,(lo+hi)*.5,-.572,.049,hi-lo,.058,steel,'metal')
   f.box(rail*s/3,hi,0,.071,.13,1.417,steel,'metal')
  }
  // Street identity strip, enamel service list and slim interior lighting.
  f.box(0,hi-.034,.688,2.578,.263,.095,0x173856)
  ink.print(f,0,hi-.03,.739,1.967,.24,'Fulton St / '+cross)
  f.box(0,hi-.083,-.393,2.19,.033,.082,0xf1e6cc,'lit')
  const rear=k.face(f.xz(rail,-.654),f.xz(-rail,-.654))
  f.box(0,hi-.354,-.579,2.427,.507,.129,0x153f6f)
  for(const [plane,off,d] of [[f,0,-.509],[rear,rail,0]] as const){
   ink.print(plane,off,hi-.266,d,1.737,.209,'Fulton St / '+cross)
   ink.print(plane,off,hi-.481,d,1.587,.173,routes,'#ecefe9','bold 50px Arial',1)
  }
  // Narrow wind screen with visibility bands. No advertising or timetable.
  for(const y of [1.106,1.213]){
   f.box(0,h+y,-.567,w-.22,.018,.022,0xb3bcb7,'metal')
   for(const s of [-1,1])f.box(rail*s,h+y,-.051,.021,.018,.969,0xb3bcb7,'metal')
  }
 }
 const mat=new T.ShaderMaterial({vertexShader:decalVert,fragmentShader:glassFrag,
  uniforms:k.palette.lights,transparent:true,side:T.DoubleSide,depthWrite:false})
 mat.forceSinglePass=true
 k.group.add(glass.mesh('Fulton · shelter glazing',mat))
}
function treePits(k:Kit){
 for(const [x,z,diameter] of controls.trees){
  const f=k.face([x,z],[x+.88526,z+.4651]),h=f.h(0),c=0x29332f
  f.box(0,h+.009,0,1.706,.114,1.052,0x443831,'matte')
  for(const s of [-1,1]){
   f.box(0,h+.302,s*.535,1.786,.047,.045,c,'metal')
   f.box(.874*s,h+.302,0,.045,.047,1.09,c,'metal')
   for(const d of [-1,1]){
    const y=f.h(.874*s,.535*d)
    f.box(.874*s,(y+h+.266)*.5,.535*d,.052,h+.432-y,.052,c,'metal')
    if(!touch){
     f.box(.371*s,h+.168,.535*d,.021,.248,.025,c,'metal')
     f.box(.874*s,h+.168,.195*d,.021,.248,.026,c,'metal')
    }
   }
   if(diameter>4&&!touch)for(const d of [-1,0,1]){
    k.put('hedge',...f.at(.608*s,h+.126,.304*d),.409,.225,.361,d?0x4b4d33:0x343d24,'foliage')
   }
  }
 }
}

// Match the lamp cells in Streetscape so the ornaments disappear before
// the poles. Locations and number are an interpretation of the winter display.
function stars(group:T.Group,p:Finishes,terrain:HeightField){
 const cells=new Map<string,[Kit,number,number]>()
 for(const [x,z,a] of controls.lights){
  const i=Math.floor(x/148),j=Math.floor(z/148),key=i+'_'+j
  if(!cells.has(key))cells.set(key,[new Kit(p,terrain),(i+.5)*148,(j+.5)*148])
  const [k]=cells.get(key)!
  const f=k.face([x,z],[x+Math.cos(a),z-Math.sin(a)])
  const h=f.h(0),y=h+7.433,d=2.344
  f.box(0,h+8.403,d,.027,1.952,.027,0x303233,'lit')
  for(let i=0;i<10;i++){
   const a=(i+.17)*Math.PI/10
   const z=Math.sin(i*2.402)*.743
   const r=(i%2?.86:1.079)*Math.sqrt(1-z*z)
   const u=r*Math.cos(a),v=r*Math.sin(a)
   beam(f,-u,y-v,d-z,u,y+v,d+z,.042,i%2?0x718eac:0x99c3e4,'lit')
  }
  f.box(0,y,d,.163,.172,.162,0x526976,'lit')
 }
 for(const [k,x,z] of cells.values())detail(group,k.flush('Fulton · winter lights',false),x,23,z,touch?175:220)
}
function detail(group:T.Group,shell:T.Group,x:number,y:number,z:number,range:number){
 const lod=new T.LOD()
 lod.name=shell.name+' range';lod.position.set(x,y,z)
 shell.position.copy(lod.position).negate()
 lod.addLevel(shell,0);lod.addLevel(new T.Group(),range,.047);group.add(lod)
}
export function fulton(palette:Finishes,height:HeightField,rows:Block[],_fronts:number[][]){
 const group=new T.Group(),ink=new Ink(),panes=new Windows()
 group.name='Fulton Mall'
 const main=new Kit(palette,height)
 stores(main,rows,ink,panes)
 const site=new Kit(palette,height)
 wheeler(site,ink,panes)
 detail(group,site.flush('Fulton · The Wheeler'),-251,47,46,touch?445:690)
 shelters(main,ink);treePits(main)
 main.group.add(ink.done(palette),panes.finish(palette))
 detail(group,main.flush('Fulton · retail'),-238,21,14,touch?352:438)
 stars(group,palette,height)
 return group
}


// Three-part Romanesque arcade at 503–513 Fulton. The subdivision follows
// LPC 2169, with the crown height and wing roofs sampled separately.
function offerman(f:Front,b:Block,ink:Ink,display:Windows){
 const w=f.l/3,mid=f.l/2,base=b[2],pale=0xcdba9b,deep=0x877156
 const clay=0xac906c,red=0x633d32,stone=0xb89d7f,casework=0x544638
 const light=0xb3a38d,g=0x243645
 const box=(x:number,y:number,d:number,a:number,h:number,t:number,c:number)=>f.box(x,y,d,a,h,t,c)
 const horizontal=(x:number,w:number,y:number,h:number,d:number,c:number)=>box(x,y,d*.5,w,h,d,c)
 const ribbon=(y:number,h:number,d:number,c:number)=>horizontal(mid,f.l,y,h,d,c)
 const frameLight=(x:number,y:number,w:number,h:number,q:number,trim:number)=>{
  box(x,y,.241,w+.152,h+.139,.138,trim)
  f.box(x,y,.337,w,h,.069,g,'glass')
  f.box(x,y+.14,.389,w+.014,.103,.091,red,'metal')
  if(!touch&&q>0)for(let i=1;i<q;i++)f.box(x+w*(i/q-.5),y,.383,.069,h+.017,.058,red,'metal')
 }
 const canopyArc=(x:number,lo:number,top:number,r:number,trim:number,metal:number)=>{
  const y=(top+lo)*.5
  box(x,y,.257,r*2+.334,top-lo,.177,deep)
  f.box(x,y,.371,r*2-.03,top-lo,.111,g,'glass')
  arch(f,x,top,.533,r,trim,display)
  const count=r>3?5:r>1.2?3:1
  for(let i=1;i<count;i++){
   const u=r*(i*2/count-1),cap=Math.sqrt(Math.max(0,r*r-u*u))
   f.box(x+u,y+cap*.5,.531,.078,top-lo+cap,.097,metal,'metal')
  }
  for(const s of [-1,1]){
   box(x+s*r,y,.437,.236,top-lo,.419,clay)
   box(x+s*r,top-.031,.498,.359,.293,.58,pale)
   box(x+s*r,lo+.064,.492,.349,.266,.53,stone)
  }
  if(r>1.2){
   f.box(x,top,.528,r*2,.157,.111,metal,'metal')
   for(let j=0,n=touch?8:12;j<n;j++){
    const a=Math.PI*j/n,z=Math.PI*(j+1)/n
    beam(f,x+(r+.164)*Math.cos(a),top+(r+.164)*Math.sin(a),.41,
      x+(r+.164)*Math.cos(z),top+(r+.164)*Math.sin(z),.41,.233,clay,'matte')
   }
   box(x,top+r+.152,.527,.318,.448,.249,pale)
  }
 }
 // Granite and stainless retail below the original stone façade.
 shopfront(f,b,ink,display,['',0x70685e,0x50483e,1,0])
 for(const u of [w*.5,mid,f.l-w*.5]){
  const center=u===mid,wide=center?7.467:7.815
  f.box(u,base+4.44,.413,wide,1.316,.128,0x323d43,'glass')
  for(let i=0;i<=6;i++)f.box(u+wide*(i/6-.5),base+4.447,.498,.078,1.326,.097,0x746859,'metal')
  if(center){
   box(u,base+4.437,.553,6.753,1.114,.136,light)
   ink.print(f,u,base+4.451,.632,5.74,1.045,'OLD NAVY','#142b50','bold 53px Arial',3)
  }
 }
 ribbon(34.73,31.03,.207,stone)
 ribbon(19.837,.68,.636,light)
 ribbon(24.639,.376,.533,pale)
 ribbon(28.699,.613,.664,stone)
 ribbon(29.054,.239,.818,pale)
 ribbon(29.403,.392,.455,deep)
 for(const s of [-1,1]){
  const u=mid+s*w
  // The wide lower arches sit beneath a four-light gallery.
  for(let j=0;j<2;j++)canopyArc(u+(j-.5)*4.193,20.153,22.077,1.86,pale,casework)
  for(let j=0;j<4;j++)canopyArc(u+(j-1.5)*2.067,24.91,27.245,.781,pale,red)
  for(let j=0;j<2;j++){
   const x=u+(j-.5)*4.241
   for(let i=0;i<3;i++){
    const y=31.567+4.593*i
    for(const a of [-1,1])frameLight(x+a*.934,y,1.583,3.154,2,casework)
    box(x,y,.422,.234,4.521,.224,clay)
    box(x,y+1.812,.351,3.957,.298,.356,deep)
   }
   arch(f,x,42.334,.555,1.927,pale,display)
   for(const a of [-1,1])box(x+a*1.929,36.041,.388,.281,13.069,.387,pale)
   box(x,43.301,.558,.156,1.93,.149,stone)
  }
  horizontal(u,w,44.871,.655,.741,clay)
  horizontal(u,w,45.303,.211,.803,pale)
  horizontal(u,w,48.948,.441,.659,pale)
  horizontal(u,w,49.807,.368,.812,stone)
  horizontal(u,w,50.218,.271,.963,pale)
  for(let i=0;i<4;i++){
   const x=u+(i-1.5)*2.055
   frameLight(x,47.047,1.318,2.277,1,red)
   box(x,45.897,.437,1.786,.216,.412,pale)
  }
  const teeth=touch?8:17
  for(let i=0;i<teeth;i++)box(u+(i+.5-teeth*.5)*(w-.38)/teeth,49.395,.381,.257,.482,.421,deep)
 }
 canopyArc(mid,20.094,22.363,3.909,pale,red)
 for(let i=-1;i<=1;i++)frameLight(mid+i*2.389,27.336,1.923,1.207,1,red)
 for(let i=0;i<4;i++){
  const y=31.53+4.553*i
  for(let j=-1;j<=1;j++)frameLight(mid+2.571*j,y,2.182,3.142,2,casework)
  for(const a of [-1,1])box(mid+1.289*a,y,.442,.241,4.442,.339,clay)
  horizontal(mid,w-.796,y+1.812,.432,.541,deep)
 }
 arch(f,mid,46.733,.534,3.864,pale,display)
 for(const s of [-1,1]){
  box(mid+1.268*s,48.47,.523,.227,3.486,.238,red)
  box(mid+3.848*s,38.336,.412,.377,16.737,.396,pale)
 }
 horizontal(mid,w,50.91,.557,.681,pale)
 horizontal(mid,w,53.028,5.373,.212,stone)
 for(let i=-1;i<=1;i++)frameLight(mid+2.186*i,52.599,1.543,2.264,1,red)
 horizontal(mid,w,54.342,.519,.641,clay)
 horizontal(mid,w,55.592,.379,.806,pale)
 for(let j=0;j<(touch?10:18);j++)box(mid+(j+.5)*(w-1)/(touch?10:18)-w*.5+.5,54.971,.29,.211,.711,.402,deep)
 // Major compound piers and the paired stone finials.
 for(const s of [-1,1]){
  const x=mid+w*.5*s
  for(const [y,h,wd,d,c] of [[17.13,5.78,.994,.637,light],[24.33,8.958,.936,.618,stone],
    [41.959,26.426,.921,.642,stone],[41.947,26.365,.518,.86,pale],[52.283,6.201,.971,.679,pale]]){
   horizontal(x,wd,y,h,d,c)
  }
  for(const y of [20.176,28.92,45.277,50.12,54.516])horizontal(x,1.191,y,.352,.899,pale)
  f.tube(x,55.211,.244,.867,.898,pale,'matte','rod')
  f.tube(x,56.039,.244,1.011,.271,clay,'matte','rod')
  f.tube(x,56.293,.244,.664,1.041,clay,'matte','cone')
  f.tube(x,57.261,.244,.21,.618,bronze,'metal','rod')
  const end=mid+(mid-.273)*s
  horizontal(end,.638,34.704,31.123,.562,pale)
  horizontal(end,.341,34.704,30.866,.737,clay)
 }
}
function bridgeCorner(front:Front,b:Block,ink:Ink,windows:Windows){
 const side=front.kit.face([-186.84,-33.22],[-189.47,28.13])
 for(const f of [front,faceSlice(side,side.l-17.9,side.l)]){
  const h=b[2],c=0x9e9c91
  shopfront(f,b,ink,windows,['',0x395553,0x443f37,0,0])
  const n=Math.max(5,Math.round(f.l/2.39)),w=f.l/n
  for(let i=0;i<n;i++){
   const x=(i+.5)*w
   windows.merchandise(f,x,h+6.583,.16,w-.035,2.718,9)
   f.box(x,h+9.524,.077,w-.043,2.969,.149,0x273640,'glass')
   f.box(x-w*.5,h+8.067,.244,.067,5.813,.137,steel,'metal')
  }
  for(const y of [5.215,7.959,9.914,11.119])f.trim(h+y,.259,.17,.334,c,'metal')
  f.trim(25.947,.148,.786,.428,0xc8c3ae)
  if(f===front){
   f.box(f.l*.5,h+4.671,.4,f.l-.078,1.035,.215,0x244643,'glass')
   ink.print(f,f.l*.5,h+4.817,.52,3.32,1.627,'H&M','#c62a2c','bold 49px Arial')
  }
 }
}
function rainbow(front:Front,b:Block,ink:Ink,windows:Windows){
 const side=front.kit.face([-208.09,18.82],[-206.18,-20.8])
 const blue=0x255885
 for(const outer of [front,side]){
  const f=outer===front?front:faceSlice(side,0,14.784),h=b[2],half=f.l*.5
  shopfront(f,b,ink,windows,['',blue,0x343536,0,0])
  ink.print(f,half,h+4.456,.413,5.926,.986,'Rainbow','#f4f7f4','italic bold 50px Georgia')
  f.trim(h+8.742,.208,.842,.456,blue)
  f.trim(h+5.248,.247,.136,.531,0x7cb1c2,'metal')
  f.trim(h+9.229,.16,.158,.474,0x989686,'metal')
  const n=outer===front?5:6,w=f.l/n
  for(let i=0;i<n;i++){
   const x=(i+.5)*w
   windows.merchandise(f,x,h+6.734,.16,w-.041,3.178,1+10*i)
   f.box(x-w*.5,h+6.732,.199,.089,3.124,.216,slate,'metal')
  }
  for(const y of [h+9.42,35.861,36.364]){
   outer.trim(y,.112,.393,.599,0x918579)
   outer.trim(y+.238,.183,.104,.687,0x756851)
  }
  const count=outer===front?3:4
  for(let i=0;i<count;i++){
   const x=(i+.5)*f.l/count
   const y=h+15.867
   for(const v of [y-3.798,y]){
    f.box(x,v,.351,1.981,.137,.896,0x21436b)
    f.box(x,v-.224,.781,2.057,.433,.113,blue)
    for(const s of [-1,1])beam(f,x+s*.873,v-.179,.713,x+s*.873,v-.793,.043,.044,0x545b5d)
   }
  }
 }
}

// The Namm store turns from Fulton onto Hoyt through four short measured
// chords. The bronze window stacks and pier rhythm come from LPC 2170.
function namm(f:Front,b:Block,ink:Ink,windows:Windows){
 const q=b[7][0],pts:XZ[]=[]
 for(let j=9;j>=4;j--)pts.push([q[j*2],q[j*2+1]])
 const side=f.kit.face(pts[4],pts[5])
 const light=0xc5b69e,stone=0xafa188,brass=0x685641,green=0x3e514a
 shopfront(faceSlice(side,0,8.27),b,ink,windows,['',0x514540,0x474443,5,1])
 shopfront(faceSlice(side,8.27,side.l),b,ink,windows,['',0x2a3538,0x282928,6,1])
 function panels(wall:Front,count:number,interval:number,curve=false){
  const length=wall.l,w=length/count
  const first=22.374
  wall.trim(34.305,.092,23.366,.192,stone)
  wall.trim(20.884,.084,3.473,.168,0x545450)
  wall.trim(22.574,.197,.535,.446,light)
  wall.trim(22.922,.262,.174,.598,stone)
  wall.trim(26.773,.223,.261,.491,light)
  wall.trim(42.191,.186,.268,.403,stone)
  wall.trim(45.764,.198,.484,.491,light)
  wall.trim(46.148,.286,.297,.632,stone)
  if(curve){
   wall.trim(15.661,.189,3.591,.231,0x26434a,'glass')
   wall.trim(17.974,.246,1.573,.336,0x514540)
   wall.trim(17.229,.346,.105,.481,0x353633,'metal')
  }
  for(let j=0;j<count;j++){
   const x=w*(j+.5),v=w*(curve?.738:.604)
   wall.box(x,34.431,.221,v+.217,15.252,.163,green,'metal')
   for(let l=0;l<6;l++){
    const y=24.788+l*3.788
    wall.box(x,y,.314,v,l===5?2.326:2.678,.112,0x24343c,'glass')
    wall.box(x,y+.178,.412,v+.054,.113,.11,green,'metal')
    if(!touch&&l>0&&l<5)wall.box(x,y,.401,.069,2.686,.111,brass,'metal')
   }
   if(!touch){
    wall.box(x,20.746,.264,v+.12,2.514,.11,0x243039,'glass')
    wall.box(x,41.526,.419,.352,.447,.238,light)
   }
  }
  for(let j=0;j<=count;j++){
   const major=!curve&&(j%interval===0||j===count)
   const x=Math.min(wall.l-.164,Math.max(.164,j*w)),width=major?.852:curve?.314:.53
   const high=major?46.911:42.027
   wall.box(x,(high+first)*.5,.284,width,high-first,.597,light)
   if(major){
    wall.box(x,34.631,.558,.267,23.836,.198,stone)
    wall.box(x,46.618,.342,.982,.663,.745,light)
    wall.box(x,46.978,.342,.68,.138,.718,stone)
    if(j>0&&j<count)wall.box(x,20.541,.241,.829,3.818,.268,light)
   }
  }
  if(!curve)for(let j=0;j<count;j+=interval){
   const x=(j+interval*.5)*w
   wall.box(x,23.529,.599,w*interval-.493,.236,.85,stone)
   wall.box(x,24.286,.969,w*interval-.531,.076,.069,green,'metal')
   for(let i=0;i<=(touch?4:10);i++){
    const u=x+(i/(touch?4:10)-.5)*(w*interval-.667)
    wall.box(u,23.953,.97,.063,.724,.067,green,'metal')
   }
  }
 }
 panels(f,9,3)
 for(let i=0;i<4;i++)panels(f.kit.face(pts[i],pts[i+1]),1,1,true)
 panels(side,6,2)
 for(const x of [f.l/3,2*f.l/3]){
  f.tube(x,46.963,.366,.269,1.291,brass,'metal','rod')
  f.tube(x,48.216,.366,.414,.386,green,'metal','rod')
 }
}
