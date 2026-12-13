/**
 * DUMBO. These controls are in local east/south metres with NAVD88 elevations.
 * Source dates, evidence and known approximations are in docs/DUMBO.md.
 */
import * as T from 'three'
import {type Block,type HeightField,touch,rad} from './data'
import {Kit,Front,Finishes,type XZ,type V,random} from './kit'
import {common} from './light'

const olympia=3426503,clocktower=3346104,empire=3000019,gairWest=3329425,gairEast=3000088,robertGair=3344163,hardie=3388012
export const dumboBins=[olympia,clocktower,empire,gairWest,gairEast,robertGair,hardie]
const iron=0x353436,limestone=0xb9ae9a,cream=0xd8cdb7,plinth=0x9c9283,bronze=0x544a3e,coal=0x313537
const brick=0x985942,brickRed=0x834739,brickDark=0x653b30,cap=0x84837d,alloy=0x898b89,frost=0xc1cac9
const pi=Math.PI,mix=T.MathUtils.lerp
const sides=[-1,1]
// Negative identifiers distinguish these scenic additions from real BINs.
const groundNew=-3426503
type Poly=XZ[]
const orient=(p:Poly)=>{
 let area=0
 for(let j=0;j<p.length;j++){
  const a=p[j],b=p[(j+1)%p.length]
  area+=a[0]*b[1]-a[1]*b[0]
 }
 return area<0?p.slice().reverse():p
}
function points(b:Block){
 const p=b[7][0],out:Poly=[]
 for(let j=0;j<p.length;j+=2)out.push([p[j],p[j+1]])
 return out
}
function rectangle(x:number,z:number,w:number,d:number,angle:number):Poly{
 const a=angle*rad,c=Math.cos(a),s=Math.sin(a)
 return ([[-w,-d],[w,-d],[w,d],[-w,d]] as Poly).map(([u,v])=>[x+(u*c-v*s)*.5,z+(v*c+u*s)*.5])
}
function border(k:Kit,p:Poly,run:(f:Front,i:number)=>void){
 for(let j=0;j<p.length;j++){
  const a=p[j],b=p[(j+1)%p.length]
  if(Math.hypot(b[0]-a[0],b[1]-a[1])>.015)run(k.face(b,a),j)
 }
}
const clockBase=rectangle(-614.35,-1395.16,35.59,62.36,1.866)
const dialTower=rectangle(-623.08,-1394.55,18.94,17.93,1.866)
const dialLantern=rectangle(-623.08,-1394.55,7.45,6.79,1.866)
const eastAddition:Poly=[[-717.5,-1425.0],[-671.5,-1422.8],[-673.14,-1391.12],[-719,-1393.23]]
const westAddition:Poly=[[-791.4,-1427.2],[-752.4,-1425.3],[-753.1,-1410.9],[-724.0,-1409.5],[-725.28,-1382.9],[-793.35,-1386.1]]
const longAddition:Poly=[[-779.5,-1409.56],[-719.1,-1406.7],[-702.1,-1399.1],[-702.96,-1382.61],[-780.26,-1386.22]]
const waterEast:Poly=[[-718.8,-1429.79],[-661.47,-1427.08],[-663.33,-1387.63],[-689.53,-1388.87],[-689.67,-1386.05],[-697.33,-1386.41],[-698.07,-1370.9],[-721.53,-1372.0]]
// Hill West lists 26 stories. The split between the three tall podium
// levels and twenty-three stepped plates is estimated from the elevations.
const baseHeight=21.20,terraceTop=118.70,crownTop=127.56,nFloors=23,floorH=(terraceTop-baseHeight)/nFloors
// The southwest edge keeps the York Street angle. The northwest corner retires
// along the curved terrace line while the narrow east face stays almost vertical.
function plate(t:number,deck=false):Poly{
 const slide=t*(.625+.375*t)
 const tip=mix(-691.75,-655.75,slide)
 const nose=mix(-1256.75,-1241.39,slide)
 const angle=slide*.161
 const offset=deck?1:0
 const p:Poly=[]
 const q=(x:number,z:number)=>p.push([x,z])
 q(tip-offset*2.9,nose-offset*.61)
 q(tip+.56-offset*2.5,nose-1.86-offset*1.32)
 q(tip+2.18-offset*1.5,nose-3.39-offset*1.72)
 q(mix(-668.88,-648.4,slide),mix(-1259.79,-1246.35,slide)-offset*1.55)
 q(mix(-650,-643,slide),mix(-1258.82,-1246.74,slide)-offset*.74)
 q(-638.04,mix(-1258.1,-1246.86,slide)-offset*.25)
 q(-634.13,mix(-1256.43,-1246.17,slide))
 q(-630.83,mix(-1254.8,-1244.87,slide))
 q(-628.76,mix(-1253.75,-1243.4,slide))
 q(-628.44,-1230.61)
 q(-629.08,-1228.74)
 q(-630.89,-1227.54)
 q(-633.55,-1227.25)
 q(-639.13,-1228.14)
 q(-642.98,-1229.53)
 q(mix(-658.61,-647.1,slide),mix(-1235.72,-1233.68,slide))
 q(tip+4.46-offset*1.68,nose+6.44+angle+offset*.32)
 q(tip+1.17-offset*2.11,nose+2.76+angle+offset*.62)
 return p
}
// Only the broad, visible cylindrical roof forms identified in both the
// orthophoto and older survey. No internals or operational details.
const shoreForms=[
 [339.66,-1574.66,11.24,13.76],[333.47,-1544.59,11.0,13.51],
 [328.22,-1520.90,9.71,12.38],[351.42,-1515.65,9.54,12.06],
 [323.04,-1497.14,9.77,12.66],[345.98,-1491.91,9.67,12.38],
 [340.94,-1468.11,9.60,12.34],[336.20,-1443.60,9.47,12.52],
 [359.15,-1439.18,9.44,12.52],[364.93,-1462.91,9.68,12.30]
]
function circle(x:number,z:number,r:number):Poly{
 return Array.from({length:24},(_,i)=>[x+r*Math.cos(i*pi/12),z+r*Math.sin(i*pi/12)])
}
export function adjustDumbo(blocks:Block[]){
 if(blocks.some(b=>b[0]===groundNew))return
 for(const b of blocks.slice()){
  const id=b[0]
  if(!b[9]||!dumboBins.includes(id))continue
  const tier=(p:Poly,lo:number,hi:number,levels=1,style=14)=>{
   blocks.push([id,style,lo,hi,levels,b[5],0,[orient(p).flat()],'',0])
  }
  b[6]=0
  if(id===olympia){
   b[1]=14;b[3]=baseHeight;b[4]=3
   for(let i=0;i<nFloors;i++)tier(plate(i/(nFloors-1)),baseHeight+i*floorH,baseHeight+(i+1)*floorH)
   tier(plate(1),terraceTop,123.88)
  }
  if(id===clocktower){
   // The footprint includes the low connector along the east side.
   b[1]=14;b[3]=10.48;b[4]=2
   tier(clockBase,10.48,54.66,11)
   tier(dialTower,54.66,74.91,4)
   tier(rectangle(-623.08,-1394.55,11.65,10.48,1.866),74.91,79.97)
   tier(dialLantern,79.96,86.92)
  }
  if(id===empire){
   b[1]=14;b[3]=16.88;b[4]=4
   tier(waterEast,16.88,20.98)
   tier(westAddition,16.88,21.21)
   tier(eastAddition,20.98,26.1)
   tier(longAddition,21.21,26.22)
  }
  if(id===robertGair){
   b[1]=14;b[3]=28.5;b[4]=6
   tier(rectangle(-576.97,-1387.12,16,36.7,1.86),28.5,31.44,1,4)
   tier(rectangle(-577.8,-1386.8,8.03,16.68,1.86),31.44,34.21)
  }
  if(id===hardie){
   b[1]=14;b[3]=29.12;b[4]=6
   tier(rectangle(-530.27,-1388.12,2.27,2.1,1.86),29.12,39.32)
  }
  if(id===gairWest){b[1]=3;b[3]=43.17;b[4]=9
   tier([[-605.51,-1316.04],[-593.3,-1315.39],[-592.5,-1326.51],[-567.89,-1325.14],[-569.14,-1288.96],[-606.8,-1290.61]],43.17,46.32,1,3)
  }
  if(id===gairEast){b[1]=3;b[3]=42.2;b[4]=8}
 }
 for(const [i,[x,z,r,h]] of shoreForms.entries())blocks.push([groundNew-i,14,2.2,h,1,921+i,0,[circle(x,z,r-.18).flat()],'',1])
}

// One indexed surface per site. Local UVs stay in metres across spandrels,
// arched heads, weathered masonry, stepped floor plates and the roof screen.
const vertex=/*glsl*/`
 attribute vec3 pigment;
 attribute vec4 pattern;
 varying vec3 wp,wn,paint;
 varying vec2 st;
 varying vec4 spec;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  wn=normal;paint=pigment;spec=pattern;st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
const fragment=common+/*glsl*/`
 varying vec3 wp,wn,paint;
 varying vec2 st;
 varying vec4 spec;
 uniform sampler2D brick;
 uniform samplerCube envTex;
 uniform float reflectOn;
 uniform vec3 probeCenter;
 float line(float t,float width){
  float a=min(.48,.55*fwidth(t));
  float x=abs(fract(t+.5)-.5);
  return mix(1.-smoothstep(width-a,width+a+.001,x),min(1.,width*2.),smoothstep(.24,.9,fwidth(t)));
 }
 void main(){
  vec3 n=normalize(wn),ray=normalize(wp-cameraPosition);
  float face=sat(dot(n,-ray));
  float dist=distance(wp,cameraPosition);
  float detail=1.-smoothstep(85.,315.,dist);
  vec3 c=paint;
  float vis=visibility(wp,n);
  float k=floor(spec.x+.5);
  vec2 cell=st/spec.yz;
  float r=hash(vec2(spec.w,7.89));
  if(k==1.){
   vec3 col=texture2D(brick,vec2(st.x,-st.y)/1.72).rgb;
   vec2 course=st/vec2(.217,.0725);
   course.x+=.5*mod(floor(course.y),2.);
   float brickwork=1.-smoothstep(.47,1.35,fwidth(course.y));
   float joint=max(line(course.y,.051),line(course.x,.018));
   c*=.59+.84*dot(col,vec3(.51,.33,.16));
   c*=.927+.146*hash(floor(course));
   c*=1.-(.096*valueNoise(st*.14)+.095*valueNoise(st*.94));
   c=mix(c,vec3(.646,.559,.459),joint*brickwork*.68);
   c*=1.-.086*line(course.y-.11,.066)*brickwork;
  }else if(k==3.||k==4.){
   vec3 reflectDir=reflect(ray,n);
   vec2 id=floor(cell);
   float shade=hash(id+spec.w);
   reflectDir.y+=.012*shade+.0025*sin(cell.y*6.283185);
   vec3 sky=skyColor(reflectDir);
   if(probe<.5&&reflectOn>.5&&dist<382.){
    vec3 v=wp-probeCenter;
    vec3 sampleColor=textureCube(envTex,normalize(reflectDir+v/max(60.,length(v)*1.93))).rgb;
    sky=mix(sky,sampleColor,1.-smoothstep(200.,380.,length(v)));
   }else{
    sky=mix(vec3(.16,.206,.246),sky,smoothstep(-.11,.22,reflectDir.y));
   }
   float f=pow(1.-face,3.2);
   float faced=k==3.?1.:.6;
   vec3 inside=mix(vec3(.104,.115,.126),vec3(.362,.311,.245),step(.85,r))*(.83+.31*shade);
   float blind=step(.8,shade)*step(.68*r+.22,fract(cell.y));
   inside=mix(inside,vec3(.413,.387,.352),blind*.65);
   c=mix(inside,sky*paint,.375+.24*r+.29*f);
   c*=.895+.105*vis;
   c+=pow(sat(dot(reflectDir,sun)),461.)*vec3(1.,.85,.65)*.62*vis;
   float grid=max(line(cell.x,.026),line(cell.y,.021));
   grid=max(grid,line(cell.x*2.,.017)*.54*faced);
   if(k==4.)grid=max(grid,step(.76,fract(cell.x))*(.45+.42*step(.42,shade)));
   vec3 frame=k==3.?vec3(.135,.146,.153):vec3(.389,.413,.419);
   c=mix(c,illuminate(frame,wp,n,.86,vis),grid*mix(.6,1.,detail));
   gl_FragColor=vec4(finish(c,wp),1.);return;
  }else if(k==5.){
   float angle=fract(st.x/.31);
   c*=.62+.53*abs(2.*angle-1.);
   c*=1.-.26*line(st.x/.31,.1);
  }else if(k==6.){
   c*=1.-.27*max(line(cell.x,.019),line(cell.y,.015));
   c*=.96+.084*hash(floor(cell)+23.8);
  }else{
   c*=.925+.096*valueNoise(st*.64)+.059*valueNoise(st*7.)*detail;
  }
  gl_FragColor=vec4(finish(illuminate(c,wp,n,.94,vis),wp),1.);
 }`
type UV=[number,number]
class Shell{
 pos:number[]=[];norm:number[]=[];colors:number[]=[];st:number[]=[];pat:number[]=[];idx:number[]=[]
 constructor(public kit:Kit){}
 face(p:V[],uv:UV[],n:V,c:number,k=0,w=1,h=1,seed=0){
  const offset=this.pos.length/3
  for(let i=0;i<p.length;i++){
   this.pos.push(...p[i]);this.st.push(...uv[i]);this.norm.push(...n)
   this.colors.push(c>>16&255,c>>8&255,c&255);this.pat.push(k,w,h,seed)
  }
  for(let j=1;j<p.length-1;j++)this.idx.push(offset,offset+j,offset+j+1)
 }
 panel(f:Front,x:number,y:number,d:number,w:number,h:number,c:number,k=0,cols=1,rows=1,seed=0){
  const u=x-w*.5,v=x+w*.5,y0=y-h*.5,y1=y+h*.5
  this.face([f.at(u,y0,d),f.at(v,y0,d),f.at(v,y1,d),f.at(u,y1,d)],[[0,0],[w,0],[w,h],[0,h]],[-f.dz,0,f.dx],c,k,w/cols,h/rows,seed)
 }
 roof(p:Poly,y:number,col:number){
  const face=T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[])
  const first=this.pos.length/3
  for(const [x,z] of p){
   this.pos.push(x,y,z);this.st.push(x,z);this.norm.push(0,1,0)
   this.colors.push(col>>16&255,col>>8&255,col&255);this.pat.push(0,1,1,0)
  }
  for(const [a,b,c] of face)this.idx.push(first+a,first+c,first+b)
 }
 build(name:string,mat:T.ShaderMaterial){
  if(!this.pos.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
  g.setAttribute('pigment',new T.Uint8BufferAttribute(this.colors,3,true))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.st,2))
  g.setAttribute('pattern',new T.Float32BufferAttribute(this.pat,4))
  g.setIndex(this.idx);g.computeBoundingSphere()
  const m=new T.Mesh(g,mat)
  m.name=name+' panels';this.kit.group.add(m)
 }
}

type Site=(main:Kit,fine:Kit,skin:Shell,detail:Shell)=>void
export function dumbo(palette:Finishes,terrain:HeightField,blocks:Block[]):T.Group{
 const group=new T.Group();group.name='DUMBO and Vinegar Hill'
 const mat=new T.ShaderMaterial({uniforms:palette.lights,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
 function site(label:string,x:number,z:number,h:number,build:Site,distance=233){
  const main=new Kit(palette,terrain),fine=new Kit(palette,terrain)
  const skin=new Shell(main),detail=new Shell(fine)
  build(main,fine,skin,detail)
  skin.build(label,mat);detail.build(label+' details',mat)
  const broad=main.flush(label),near=fine.flush(label+' details',false)
  group.add(broad)
  if(near.children.length){
   const lod=new T.LOD();lod.position.set(x,h,z)
   near.position.copy(lod.position).negate()
   lod.addLevel(near,0);lod.addLevel(new T.Group(),distance*(touch?.67:1),.15)
   broad.add(lod)
  }
 }
 const b=(id:number)=>blocks.find(item=>item[0]===id&&item[9])
 const sail=b(olympia),stores=b(empire)
 if(sail)site('Olympia',-650,-1242,57,(m,k,s,d)=>olympiaSite(m,k,s,d,points(sail)),294)
 const clock=b(clocktower)
 if(clock)site('DUMBO Clocktower',-623,-1395,46,(m,k,s,d)=>clockSite(m,k,s,d,points(clock)),267)
 if(stores)site('Empire Stores',-731,-1401,15,(m,k,s,d)=>empireSite(m,k,s,d,points(stores)),262)
 site('Washington Street',-556,-1350,11,(m,k,s,d)=>{
  for(const id of [robertGair,hardie,gairWest,gairEast]){
   const row=b(id)
   if(row)washingtonSite(m,k,s,d,row)
  }
 },222)
 site('Vinegar Hill waterfront',342,-1511,9,shore)
 return group
}

function rails(f:Front,y:number,depth:number,height=1.03,c=iron,step=1.5){
 f.trim(y+height,depth,.073,.062,c,'metal')
 f.trim(y+.14,depth,.055,.046,c,'metal')
 const n=Math.ceil(f.l/step)
 for(let j=0;j<=n;j++)f.box(j*f.l/n,y+.5*height,depth,.04,height,.046,c,'metal')
}
function olympiaSite(m:Kit,k:Kit,s:Shell,d:Shell,p:Poly){
 const rand=random(330401)
 // Cast colonnades span the lower frontage. Their height follows the grade.
 border(m,p,(f,i)=>{
  const n=Math.max(1,Math.round(f.l/3.86)),pitch=f.l/n
  const e=k.face(f.a,f.b)
  const y0=4.38,y1=baseHeight
  s.panel(f,f.l/2,(y0+y1)/2,.043,f.l,y1-y0,0x696866)
  if(f.l>2.4){
   for(let j=0;j<n;j++){
    const x=(j+.5)*pitch,low=f.h(x)
    s.panel(f,x,(low+20.84)*.5,.107,pitch-.39,20.84-low,0x878f93,3,3,3,rand()*150)
    f.box(x,13.33,.19,pitch-.24,.83,.21,0x686864)
    f.box(x,17.14,.19,pitch-.24,.81,.21,0x686864)
    f.box(x-pitch*.5,(low+20.89)*.5,.24,.38,20.89-low,.48,0x969592)
    if(j%3===0){
     e.box(x,low+1.67,.14,pitch*.67,3.34,.14,coal,'metal')
     d.panel(e,x,low+1.67,.244,pitch*.6,3.16,0x969fa5,3,2,1,rand()*119)
     e.box(x,low+1.67,.269,.085,3.13,.11,0x615f58,'metal')
    }
   }
   f.trim(20.78,.2,.74,.69,0x858783)
   f.trim(21.22,.13,.185,.68,0xb1b0a7)
   if(i===12||i===4){
    const mid=.5*f.l,low=f.h(mid)
    e.box(mid,low+4.45,1.19,10.4,.25,2.68,0x353b3c,'metal')
    e.box(mid,low+4.609,1.19,10.47,.103,2.72,alloy,'metal')
    if(i===4)k.text(e,mid,low+4.98,.71,6.3,.72,'OLYMPIA','#e1dfd5','#474944','500 119px Arial',20)
   }
  }
 })
 // Each sculpted reach has an independent floor plate and a curved guard.
 for(let j=0;j<nFloors;j++){
  const t=j/(nFloors-1),y=baseHeight+j*floorH
  const shell=plate(t),deck=plate(t,true)
  s.roof(deck,y+.105,0xbab8af)
  s.roof(deck,y-.095,0x6a6e6d)
  border(m,shell,(f,i)=>{
   const e=k.face(f.a,f.b)
   const n=Math.max(1,Math.round(f.l/1.49))
   const back=i===8
   s.panel(f,f.l*.5,y+.5*floorH,.063,f.l+.023,floorH-.016,back?0x91918a:0xc0d1d8,back?6:4,back?5:n,1,rand()*1748)
   s.panel(f,f.l*.5,y+floorH-.21,.106,f.l+.08,.42,0x8e9494,0)
   if(!back&&f.l>1.4){
    for(let l=0;l<n;l++){
     const w=l%3===0?.138:.083
     e.box(l*f.l/n,y+floorH*.5,.14,w,floorH,.192,0x737978,'metal')
    }
    e.trim(y+.27,.117,.1,.16,0xb4b4ad,'metal')
   }
  })
  border(m,deck,(f,i)=>{
   const e=k.face(f.a,f.b)
   s.panel(f,f.l*.5,y,.073,f.l+.105,.27,0x939a9a)
   if(i<5||i>14){
    // Blue-grey laminated glass balustrades and a continuous alloy cap.
    s.panel(f,f.l*.5,y+.64,.036,f.l+.03,1.08,0x9dbac1,3,Math.max(1,Math.round(f.l/1.7)),1,35.1+t)
    e.trim(y+1.19,.054,.065,.125,0xc1c5bf,'metal')
    const n=Math.ceil(f.l/2)
    for(let l=0;l<n;l++)e.box(l*f.l/n,y+.62,.068,.045,1.19,.061,alloy,'metal')
   }
  })
 }
 const top=plate(1),crest=(x:number)=>crownTop+(x+628.1)*.109
 border(m,top,(f,i)=>{
  const l=crest(f.a[0]),r=crest(f.b[0])
  s.face([f.at(0,terraceTop,.094),f.at(f.l,terraceTop,.094),f.at(f.l,r,.094),f.at(0,l,.094)],
    [[0,0],[f.l,0],[f.l,r-terraceTop],[0,l-terraceTop]],[-f.dz,0,f.dx],0x8f9694,5)
  m.beam(f.at(0,l,.104),f.at(f.l,r,.104),.14,0x9fa4a4,'metal','box')
  f.trim(terraceTop,.077,.25,.28,0xc2c7c7,'metal')
 })
 s.roof(top,123.91,0x757672)
 for(const [x,z] of [[-641.7,-1242.38],[-641.24,-1235.32]]){
  m.pole(x,123.87,z,4.92,2.67,0x81684c,'matte','tube')
  m.pole(x,126.52,z,5.17,.74,0x82725c,'matte','cone')
  for(let h=124.12;h<126.7;h+=.6)k.pole(x,h,z,4.96,.056,0x373c3a,'metal','tube')
 }
 // Tennis terrace and pool are anchored to the 2024 roof imagery.
 const court=k.face([-647.35,-1219.84],[-647.35+Math.cos(.52),-1219.84+Math.sin(.52)])
 const y=baseHeight+.14
 court.box(0,y,0,30.86,.12,15.75,0x425769)
 court.box(0,y+.067,0,23.76,.022,10.95,0x3f596c)
 for(const side of sides){
  court.box(0,y+.098,5.475*side,23.85,.027,.083,cream)
  court.box(0,y+.098,4.112*side,23.85,.027,.08,cream)
  court.box(11.88*side,y+.098,0,.08,.028,10.97,cream)
  court.box(6.4*side,y+.098,0,.08,.028,8.25,cream)
  court.tube(0,y,side*6.04,.105,1.19,iron,'metal','rod')
 }
 court.box(0,y+.098,0,12.8,.028,.08,cream)
 court.box(0,y+1.123,0,.09,.055,12.2,cream)
 for(let j=1;j<8;j++)court.box(0,y+.108+j*.118,0,.037,.02,12.02,coal,'metal')
 for(let j=-5.96;j<6.;j+=.19)court.box(0,y+.618,j,.022,.97,.03,coal,'metal')
 const pool=k.face([-691,-1259.91],[-669,-1238.69])
 pool.trim(y+.01,0,.14,6.57,0xc6c1ac)
 pool.trim(y+.092,0,.07,5.86,0x6e9ea9,'glass')
 for(let j=0;j<8;j++){
  const u=(j+.5)*pool.l/8
  pool.box(u,y+.29,4.24,.89,.45,2.06,0xc4bdb0)
  pool.box(u,y+.56,4.24,.91,.13,1.86,0xe3dfd2)
 }
}

function shore(m:Kit,k:Kit,s:Shell,d:Shell){
 for(const [i,[x,z,r,h]] of shoreForms.entries()){
  const y=m.terrain.at(x,z)-1.9
  m.pole(x,y,z,r*2,h-y+.15,i%3===0?0xc3c0b5:0xb8b7ae,'matte','disc')
  m.pole(x,h+.07,z,r*2.02,.26,0xb7b7ad,'metal','disc')
  m.pole(x,h+.31,z,r*2,1.43,0xd3cec3,'matte','cone')
  m.pole(x,h+1.65,z,1.52,.26,0x8b8679,'matte','disc')
  for(let j=1;j<6;j++)k.pole(x,mix(y,h,j/6),z,r*2+.09,.082,0xa8a79c,'metal','disc')
 }
}

// A segmental or semicircular head. The spandrel is a wedge-built masonry
// band. The glass UVs continue up from the sash below the spring line.
function arch(s:Shell,f:Front,x:number,y:number,d:number,w:number,rise:number,thick:number,c:number,glass:number,seed:number,cols=3,course=0){
 const n=rise>1?16:10,half=w*.5
 const front:V=[-f.dz,0,f.dx]
 const pane:V[]=[],uv:UV[]=[]
 const arc=(i:number,t:number):UV=>[x-(half+t)*Math.cos(pi*i/n), y+(rise+t)*Math.sin(pi*i/n)]
 for(let i=0;i<=n;i++){
  const a=arc(i,0)
  pane.push(f.at(a[0],a[1],d+.025));uv.push([a[0]-x+half,a[1]-y])
  if(i===n)break
  const b=arc(i+1,0),c1=arc(i,thick),d1=arc(i+1,thick)
  const face=[a,b,d1,c1]
  s.face(face.map(a=>f.at(a[0],a[1],d+.085)),face,front,i%3===0?c-0x060605:c,course)
 }
 s.face(pane,uv,front,glass,3,w/cols,.93,seed)
}
function piers(f:Front,n:number,lo:number,hi:number,w:number,color:number){
 const bay=f.l/n
 for(let j=0;j<=n;j++){
  const u=j===0?w*.22:j===n?f.l-w*.22:bay*j
  f.box(u,(lo+hi)*.5,.192,w,hi-lo,.47,color)
  f.box(u,hi-.27,.206,w+.24,.58,.57,color)
  f.box(u,lo+.295,.24,w+.15,.59,.58,color)
 }
}
// Reinforced concrete factories. Keep the primary piers in the distant model,
// add deep sills and return jambs when the observer reaches the actual block.
function factory(m:Kit,k:Kit,s:Shell,d:Shell,f:Front,n:number,first:number,top:number,floors:number,chalk:number,stone:number,seed:number,clock=false,door=-1){
 const e=k.face(f.a,f.b),step=f.l/n,h=(top-first)/(floors-1),rand=random(seed)
 const baseline=Math.min(f.h(0),f.h(f.l))-.58
 const bay=step-(clock?.75:.89),pitch=clock?.72:.91
 s.panel(f,f.l*.5,(top+baseline)*.5,.055,f.l,top-baseline,stone)
 piers(f,n,baseline,top+.07,pitch,chalk)
 for(let j=0;j<n;j++){
  const u=(j+.5)*step,lo=f.h(u)-.08
  for(let row=0;row<floors;row++){
   const lobby=row===0
   const start=lobby?lo:first+(row-1)*h,end=lobby?first:start+h
   const w=lobby?bay-.09:bay-(clock?.55:.17)
   const bottom=start+(lobby?.18:clock?.87:.86)
   const arched=clock&&(row<=1||row===floors-1)
   const rise=lobby?.749:row===1?.529:.955
   const spring=end-(arched?rise+.565:lobby?.78:.465)
   const center=(bottom+spring)*.5
   if(spring-bottom<=.6)continue
   const refl=rand()*927
   const tint=lobby?0x919da1:clock?0x92a4ac:0x849397
   const columns=lobby?4:clock?3:4
   const entry=lobby&&j===door
   const height=spring-bottom
   s.panel(f,u,center,.096,w+.18,height+.21,iron)
   s.panel(f,u,center,.146,w,height,tint,3,columns,lobby?3:2,refl)
   if(arched){
    arch(s,f,u,spring,.145,w,rise,.244,chalk,tint,refl,columns)
    e.box(u,spring+rise+.077,.224,.351,.433,.293,chalk)
   }
   if(!lobby){
    // Dark horizontal reveals set the metal sash back between concrete piers.
    d.panel(e,u,bottom-.18,.147,w+.02,.16,0x736c60)
    e.box(u,bottom-.093,.188,w+.23,.151,.336,chalk)
    if(!arched)e.box(u,spring+.112,.205,w+.23,.183,.301,chalk)
    for(const side of sides)e.box(u+(w*.5+.055)*side,center,.204,.12,height+.19,.294,chalk)
    const mull=clock?2:1
    for(let h=1;h<=mull;h++)e.box(u+w*(-.5+h/(mull+1)),center,.168,.057,height,.087,iron,'metal')
    if(row>1){
     d.panel(e,u,start+.135,.101,bay-.24,.637,plinth)
     d.panel(e,u,start+.135,.14,bay-.38,.477,stone)
    }
   }else{
    for(const side of sides)e.box(u+side*(bay*.5-.036),center,.217,.15,height+.19,.39,iron,'metal')
    if(!arched)e.box(u,spring+.242,.231,bay-.02,.52,.38,iron,'metal')
    else e.box(u,spring-.035,.191,w,.086,.135,iron,'metal')
    e.box(u,lo+.135,.189,bay,.27,.46,plinth)
    if(entry){
     e.box(u,lo+1.52,.266,2.71,3.1,.29,iron,'metal')
     d.panel(e,u,lo+1.48,.44,2.49,2.86,0xbcb8aa,3,2,1,refl)
     e.box(u,lo+1.371,.493,.074,2.75,.085,bronze,'metal')
     for(const side of sides)e.box(u+side*.145,lo+1.27,.563,.049,1.31,.057,frost,'metal')
     e.box(u,lo+3.38,1.11,Math.min(4.84,step),.24,2.62,iron,'metal')
     e.box(u,lo+3.481,1.09,Math.min(4.89,step+.05),.071,2.72,cap,'metal')
     for(const side of sides)k.beam(e.at(u+side*1.51,lo+3.51,2.08),e.at(u+side*1.51,lo+4.45,.31),.044,iron,'metal')
    }
   }
  }
 }
 if(clock){
  for(let j=0;j<=n;j++){
   const u=j===0?pitch*.22:j===n?f.l-pitch*.22:step*j
   for(let y=f.h(u)+.28;y<first+h-.113;y+=.611)e.box(u,y,.432,pitch+.026,.036,.049,0x978c77)
  }
 }
 f.trim(first,.28,.52,.73,chalk)
 f.trim(first+h,.19,.21,.52,stone)
 f.trim(top,.294,.52,.83,chalk)
 e.trim(first-.343,.335,.156,.78,plinth)
 e.trim(top-.429,.38,.226,1.04,stone)
 e.trim(top+.252,.321,.16,.96,cream)
}
function clockSite(m:Kit,k:Kit,s:Shell,d:Shell,p:Poly){
 const pale=0xdbd2bf,sand=0xbeb4a2,patina=0x547571,copper=0x435652
 const roof=54.66
 border(m,clockBase,(f,i)=>{
  const n=[6,11,7,11][i]
  factory(m,k,s,d,f,n,8.71,54.73,12,pale,sand,1442+i,true,i===3?5:i===2?2:-1)
  const e=k.face(f.a,f.b)
  f.trim(55.87,-.045,2.05,.65,pale)
  f.trim(56.978,-.038,.218,.97,cream)
  for(let j=0;j<n;j++){
   const w=f.l/n,u=w*(j+.5)
   s.panel(f,u,55.93,.311,w-.72,1.38,sand)
   e.box(u,55.94,.335,w-.96,1.112,.081,0xd1c8b7)
   if(i===3&&(j===3||j===7)){
    m.put('ring',...f.at(u,55.93,.429),1.216,1.216,.611,pale,'matte',f.yaw)
   }
  }
 })
 // East connector beside the Robert Gair warehouse, including Water Street.
 border(m,p,(f,i)=>{
  if(i===7){
   const a=m.face(f.xz(f.l-6.31),f.b)
   factory(m,k,s,d,a,1,7.1,10.52,2,pale,sand,119,false,0)
  }else if(i===2||i===4||i===5||i===6){
   const count=Math.max(1,Math.round(f.l/5.3))
   factory(m,k,s,d,f,count,7.32,10.51,2,pale,sand,122+i)
  }
 })
 s.roof(clockBase,54.702,0x9b9b91)
 // Clock and alternating piers above the roofline. Hands track local time.
 border(m,dialTower,(f,i)=>{
  const e=k.face(f.a,f.b),l=f.l,u=l*.5
  s.panel(f,u,64.76,.05,l,20.3,pale)
  f.trim(56.27,.21,.84,.64,sand)
  f.trim(63.13,.28,.52,.92,sand)
  f.trim(63.49,.305,.225,1.22,cream)
  f.trim(73.98,.344,.64,1.14,sand)
  f.trim(74.61,.411,.624,1.33,pale)
  f.trim(74.976,.57,.31,1.56,copper,'metal')
  const bays=5,bay=l/bays
  for(let j=0;j<bays;j++){
   const b=bay*(j+.5),w=bay-1.146
   s.panel(f,b,59.295,.135,w,3.69,0x8298a3,3,3,3,j*13+i)
   arch(s,f,b,61.14,.135,w,w*.45,.214,sand,0x8298a3,i*7+j)
   e.box(b,57.402,.19,w+.41,.19,.42,sand)
   if(j===0||j===bays-1){
    s.panel(f,b,68.86,.128,bay-1.21,8.06,sand,6,1,3,4*i+j)
    for(let u=0;u<3;u++){
     const y=66.1+2.664*u
     s.panel(f,b,y,.203,bay-1.88,1.57,0x91a2a8,3,2,2,79*i+u)
     e.box(b,y-.892,.254,bay-1.37,.145,.37,pale)
    }
   }
  }
  for(const side of sides){
   for(const x of [u-side*(u-.43),u-side*(u-bay+.045)]){
    f.box(x,68.778,.193,.849,10.268,.629,cream)
    e.box(x,68.732,.405,.587,8.377,.335,0xd4c8b4)
    e.box(x,73.35,.318,1.106,.583,.81,pale)
    e.box(x,64.155,.32,1.07,.89,.74,sand)
   }
   f.box(u-side*(u-.32),59.757,.241,.85,6.214,.58,pale)
  }
  const y=68.918
  const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),f.yaw).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),pi*.5))
  const disc=(dia:number,depth:number,clr:number)=>m.put('disc',...f.at(u,y,depth),dia,.165,dia,clr,clr===0xc9d2c8?'dusk':'matte',tilt)
  // A 14-foot clear dial within a moulded copper surround.
  disc(6.52,.158,sand);disc(5.996,.24,patina);disc(5.26,.34,copper)
  disc(4.765,.44,0x344343);disc(4.27,.53,0xc9d2c8)
  const tick=(angle:number,r:number,depth:number)=>f.at(u+Math.sin(angle)*r,y+Math.cos(angle)*r,depth)
  for(let j=0;j<60;j++){
   const a=j*pi/30,major=j%5===0
   const kit=major?m:k
   kit.beam(tick(a,major?1.55:1.89,.656),tick(a,2.10,.656),major?.123:.051,iron,'metal','box')
  }
  f.hands(u,y,.72,2.135,0x182321)
  disc(.39,.787,0x243532)
 })
 // Hipped standing-seam roof and narrow glass lantern.
 const eave=rectangle(-623.08,-1394.55,21.03,20.05,1.866)
 border(m,eave,(f,i)=>{
  const a=dialLantern[(i+1)%4],b=dialLantern[i]
  const top:V=[a[0],81.98,a[1]],other:V=[b[0],81.98,b[1]]
  const normal:V=[-f.dz*.724,.69,f.dx*.724]
  s.face([f.at(0,75.12),f.at(f.l,75.12),other,top],[[0,0],[f.l,0],[f.l-6.5,9.32],[6.5,9.32]],normal,0x5b635e)
  for(let j=0;j<22;j++){
   const t=j/22
   k.beam(f.at(t*f.l,75.17),[mix(a[0],b[0],t),82.01,mix(a[1],b[1],t)],.073,copper,'metal','box')
  }
  m.beam(f.at(0,75.17),top,.184,copper,'metal','box')
  // Small copper eyebrows set into each pitched face.
  for(const a of [-.215,0,.215]){
   const u=f.l*(.5+a)
   f.box(u,77.49,-1.712,1.753,2.772,1.86,copper,'metal')
   s.panel(f,u,77.449,-.759,1.401,1.793,0x829699,3,2,2,i+6*a)
   f.box(u,78.88,-1.93,2.066,.197,2.83,patina,'metal')
  }
 })
 border(m,dialLantern,(f,i)=>{
  s.panel(f,f.l*.5,84.38,.091,f.l,5.27,0x90a19c,3,5,2,i*871)
  f.trim(82.077,.092,.35,.57,copper,'metal')
  f.trim(86.926,.102,.33,.59,copper,'metal')
  for(let j=0;j<=5;j++)f.box(f.l*j/5,84.426,.17,.132,5.048,.197,cap,'metal')
 })
 s.roof(dialLantern,87.113,cap)
 for(let j=0;j<3;j++){
  const x=-605.95-.225*j,z=-1380.31+j*5.963
  m.box(x,56.17,z,5.27,3.03,4.52,cap,-1.866*rad,'metal')
  k.pole(x,57.662,z,3.7,.29,coal,'metal','tube')
  k.pole(x,57.941,z,2.91,.102,iron,'metal','tube')
 }
}

// Narrow iron balconies with a staggered stair. Structural runs are projected
// on the foreground side of the recessed sash, keeping the sidewalk open.
function stairs(f:Front,mid:number,w:number,first:number,h:number,n:number,decorated:boolean){
 const k=f.kit
 const joint=(x:number,y:number,z:number,u:number,v:number,d:number,size=.048)=>{
  k.beam(f.at(x+mid,y,z),f.at(u+mid,v,d),size,iron,'metal','box')
 }
 const edge=1.46
 for(let j=0;j<n;j++){
  const y=first+h*j
  f.box(mid,y,.791,w,.14,1.367,iron,'metal')
  f.box(mid,y+.966,edge,w,.082,.076,iron,'metal')
  f.box(mid,y+.393,edge,w,.058,.064,iron,'metal')
  f.box(mid,y+.11,edge,w,.05,.065,iron,'metal')
  const count=Math.ceil(w/.184)
  for(let i=0;i<=count;i++){
   const u=(i/count-.5)*w
   f.box(mid+u,y+.485,edge,i%5===0?.06:.033,1,.051,iron,'metal')
   if(decorated&&i%4===1){
    joint(u-.15,y+.672,edge,u,y+.894,edge,.025)
    joint(u+.15,y+.672,edge,u,y+.894,edge,.025)
    joint(u-.15,y+.672,edge,u,y+.447,edge,.025)
    joint(u+.15,y+.672,edge,u,y+.447,edge,.025)
   }
  }
  for(const a of sides){
   const x=.5*a*w
   joint(x,y,.13,x,y+.956,.13)
   joint(x,y+.956,.13,x,y+.956,edge)
   joint(x-a*.17,y-1.093,.19,x-a*.17,y-.038,edge,.078)
   joint(x-a*1.015,y-.84,.19,x-a*1.015,y-.038,edge,.078)
   for(let u=.282;u<1.43;u+=.193)joint(x,y+.966,u,x,y+.035,u,.034)
  }
  if(j<n-1){
   const start=(j%2===0?-1:1)*(w*.5-.723)
   for(const side of [.294,.987])joint(start,y,side,-start,y+h,side,.112)
   joint(start,y+.76,.985,-start,y+h+.76,.985,.056)
   for(let r=0;r<19;r++){
    const q=r/19,x=start*(1-2*q)
    f.box(mid+x,y+h*q+.08,.65,.25,.079,.82,iron,'metal')
    if(r%2===0)joint(x,y+h*q,.98,x,y+h*q+.765,.98,.031)
   }
  }
 }
 for(const offset of [-.214,.214])joint(offset,first,1.51,offset,first-2.527,1.51,.053)
 for(let j=0;j<9;j++)joint(-.214,first-j*.31,1.51,.214,first-j*.31,1.51,.035)
}
function tie(f:Front,u:number,y:number){
 const k=f.kit
 f.box(u,y,.449,.146,.146,.061,iron,'metal')
 for(const side of sides)k.beam(f.at(u-.143,y+side*.142,.472),f.at(u+.143,y-side*.142,.472),.049,iron,'metal','box')
}
function mill(m:Kit,k:Kit,s:Shell,d:Shell,f:Front,i:number,gair:boolean,top:number){
 const washington=i===(gair?0:2),water=i===1
 const n=washington?gair?15:10:water?gair?8:6:Math.round(f.l/3.24)
 const lo=Math.min(f.h(0),f.h(f.l))-.71
 const wall=gair?0xa86249:0x894939,tint=gair?0x9fb7c2:0x91a7ac
 s.panel(f,f.l*.5,(lo+top)*.5,.051,f.l,top-lo,wall,1)
 if(!n||f.l<2.1)return
 const pitch=f.l/n,e=k.face(f.a,f.b),first=8.395,h=(top-first-.25)/5,rand=random(i*51+(gair?31889:71890))
 const street=washington||water
 if(street){
  f.trim(top-.34,.19,.464,.653,brickDark)
  f.trim(top+.091,.239,.412,.784,iron,'metal')
  e.trim(top+.364,.267,.156,.947,cap,'metal')
  e.trim(top-.24,.296,.18,.75,bronze,'metal')
 }
 const finish=(u:number,y:number,w:number)=>{
  e.box(u,y,.268,w,.201,.47,limestone)
  e.box(u,y-.128,.239,w-.11,.067,.45,0x736254)
 }
 for(let j=0;j<n;j++){
  const x=(j+.5)*pitch,bottom=f.h(x)
  const dock=washington&&j===(gair?4:0),entry=(water&&j===0)||dock
  for(let row=0;row<6;row++){
   const lobby=row===0,start=lobby?bottom:first+(row-1)*h
   const end=lobby?first:start+h
   const sill=lobby?entry?bottom+.075:bottom+.645:start+.659
   const rise=lobby?.51:.289
   const spring=end-(lobby?.924:row===5?1.046:.877)
   const center=(sill+spring)*.5,height=spring-sill
   const w=pitch*(lobby?gair?.732:.68:gair?.667:.633)
   const blind=(!gair&&water&&j===5)||(!gair&&i===0&&row<3)
   const seed=rand()*881
   if(height<.46)continue
   if(blind){
    s.panel(f,x,center,.093,w,height,brickDark,1)
    d.panel(f,x,center,.127,w-.167,height-.133,wall,1)
   }else{
    const tint2=entry&&lobby?0xb0bcb8:tint
    s.panel(f,x,center,.098,w+.178,height+.174,iron)
    s.panel(f,x,center,.149,w,height,tint2,3,lobby?3:2,lobby?3:2,seed)
    arch(s,f,x,spring,.13,w,rise,.255,gair?brick:brickRed,tint2,seed,lobby?3:2,1)
    if(street){
     for(const side of sides){
      const edge=x+side*(w*.5+.098)
      e.box(edge,center,.213,.122,height+.108,.189,gair?brick:brickRed)
      e.box(x+side*(w*.5-.018),center,.182,.082,height+.036,.103,iron,'metal')
      if(!gair&&row>0){
       e.box(edge,center+.754,.374,.191,.072,.186,iron,'metal')
       e.box(edge,center-.769,.374,.191,.072,.186,iron,'metal')
      }
     }
     e.box(x,center,.192,.063,height,.116,iron,'metal')
     e.box(x,center,.201,w,.062,.111,iron,'metal')
     e.box(x,spring-.035,.223,w+.06,.101,.166,iron,'metal')
    }
   }
   if(street){
    finish(x,sill-.104,w+.292)
    if(row>0){
     if(!gair||row%2===1){
      d.panel(e,x,start-.008,.113,pitch-.615,.419,brickDark,1)
      d.panel(e,x,start+.012,.157,pitch-.781,.306,gair?brick:brickRed,1)
      for(let q=-4;q<=4;q++)e.box(x+q*.19,start-.008,.189,.118,.364,.095,brickDark)
     }else{
      d.panel(e,x,start-.018,.12,pitch-.832,.453,brickDark,1)
      d.panel(e,x,start-.018,.16,pitch-1.02,.308,wall,1)
     }
     if(gair&&j!==0)tie(e,x-.5*pitch,spring-.062)
    }
    if(entry&&lobby){
     const height=Math.min(3.21,spring-bottom)
     e.box(x,bottom+height*.5,.249,w+.12,height,.17,iron,'metal')
     d.panel(e,x,bottom+height*.5,.343,w-.122,height-.128,0x829598,3,2,2,seed)
     e.box(x,bottom+height*.482,.391,.097,height,.13,iron,'metal')
     for(const side of sides)e.box(x+side*.162,bottom+1.26,.49,.051,1.2,.063,frost,'metal')
     if(dock){
      e.box(x,spring+.891,.988,pitch+.027,.168,2.066,iron,'metal')
      for(const side of sides)k.beam(e.at(x+side*.92,spring+1.81,.23),e.at(x+side*.92,spring+.97,1.82),.055,iron,'metal')
     }
    }
   }
  }
  if(street){
   const left=pitch*j
   f.box(left,(lo+top)*.5,.206,.385,top-lo,.43,gair?brick:brickRed)
   s.panel(f,left,(lo+top)*.5,.441,.393,top-lo,wall,1)
   if(!gair)e.box(left,first+3*h-.1,.244,.58,.237,.567,limestone)
   e.box(left,top-.33,.361,.19,.961,.629,iron,'metal')
   for(let t=-2;t<3;t++){
    e.box(x+t*pitch/5,top-.754,.245,.247,.324,.334,brickDark)
    e.box(x+t*pitch/5,top-.573,.316,.168,.385,.345,wall)
   }
  }
 }
 if(!gair&&street)stairs(e,water?pitch*2.78:pitch*5.357,water?4.76:5.81,first+.246,h,5,washington)
 if(gair&&washington){
  const x=pitch*5
  f.box(x,top+.663,.21,8.68,1.989,.717,iron,'metal')
  f.box(x,top+.706,.553,8.39,1.383,.192,0x4e514b,'metal')
  for(const a of sides)m.beam(f.at(x+a*4.72,top+1.48,.227),f.at(x,top+2.66,.227),.261,iron,'metal','box',.775)
  s.face([f.at(x-4.486,top+1.41,.42),f.at(x+4.486,top+1.41,.42),f.at(x,top+2.58,.42)],[[0,0],[9,0],[4.5,1]],[-f.dz,0,f.dx],0x565854)
  k.text(e,x,top+.776,.676,7.87,.765,'1864   ROBERT GAIR BUILDING   1888','#ded7c6',null,'700 116px Georgia',2)
 }
}
function washingtonSite(m:Kit,k:Kit,s:Shell,d:Shell,b:Block){
 const id=b[0],gair=id===robertGair,west=id===gairWest
 const p=points(b)
 if(id===hardie||gair){
  border(m,p,(f,i)=>mill(m,k,s,d,f,i,gair,b[3]))
  if(!gair){
   const stack=rectangle(-530.27,-1388.12,2.27,2.1,1.86)
   border(m,stack,f=>{
    s.panel(f,f.l*.5,34.17,.035,f.l,10.35,brick,1)
    f.trim(39.27,.051,.273,.337,brickDark)
    f.trim(39.67,.073,.59,.155,brickRed)
   })
   s.roof(stack,39.969,coal)
  }else{
   const roof=rectangle(-577.8,-1386.8,8.03,16.68,1.86)
   border(m,roof,f=>{
    s.panel(f,f.l*.5,32.8,.051,f.l,2.907,0x817975,5)
    f.trim(34.198,.134,.26,.313,cap)
   })
  }
 }else{
  border(m,p,(f,i)=>{
   const n=west?(i===10?10:i===9||i===11?6:0):(i===2?12:i===3?11:i===1?14:6)
   if(n===0)return
   const wash=west?i===10:i===2
   const top=b[3],cream=west?0xbcb1a1:0xc9b59b,gray=west?0x998b78:0xba9e81
   factory(m,k,s,d,f,n,10.1,top,west?9:8,cream,gray,i*73+8412,false,wash?west?4:3:-1)
   const e=k.face(f.a,f.b),pitch=f.l/n
   // Deep rustication on the reinforced concrete piers below the first belt.
   for(let j=0;j<=n;j++){
    const u=j===0?.201:j===n?f.l-.201:pitch*j
    for(let y=f.h(u);y<9.91;y+=.525)e.box(u,y,.464,.929,.041,.097,0x817668)
   }
   if(!west){
    f.trim(top+.841,-.027,1.337,.58,cream)
    f.trim(top+1.56,-.031,.163,.769,limestone)
   }
   if(!west&&wash){
    for(const center of [2.5,9.5]){
     const u=pitch*center,y=top+1.38
     f.box(u,y+.626,-.02,pitch+1.29,2.358,.717,cream)
     f.box(u,y+1.84,.105,pitch+1.74,.357,.878,limestone)
     for(const a of sides){
      f.box(u+a*2.035,y+.48,.299,.607,2.038,.647,gray)
      for(let j=-1;j<=1;j++)e.box(u+a*2.035+j*.179,y+.51,.631,.075,1.636,.079,cream)
      m.beam(f.at(u+a*3.57,y+1.976,.113),f.at(u,y+2.911,.113),.298,limestone,'matte','box',.792)
     }
     s.face([f.at(u-3.358,y+1.96,.31),f.at(u+3.358,y+1.96,.31),f.at(u,y+2.844,.31)],[[0,0],[6.716,0],[3.358,.884]],[-f.dz,0,f.dx],cream)
    }
    const x=pitch*3.5,lo=f.h(x)
    e.box(x,lo+4.103,.54,4.192,.757,.632,limestone)
    k.text(e,x,lo+4.103,.891,3.729,.474,'ROBERT GAIR COMPANY','#63574a',null,'600 118px Georgia',4)
   }
  })
  if(!west)for(const [x,z] of [[-518,-1308],[-519.45,-1313.7],[-517.98,-1319.27]]){
   m.pole(x,43.12,z,4.89,4.321,0x8f6c50,'matte','tube')
   m.pole(x,47.435,z,5.156,1.106,0x624f40,'matte','cone')
   for(let j=0;j<5;j++)k.pole(x,43.399+j*.871,z,4.956,.064,iron,'metal','tube')
   for(let j=0;j<4;j++){
    const offx=j%2===0?1.45:-1.45,offz=j<2?1.45:-1.45
    k.box(x+offx,42.626,z+offz,.196,1.172,.196,iron,0,'metal')
   }
  }
 }
}

// Empire Stores. The four shorter 1870 ranges are broken into three hoist
// openings and two smaller arches. The 1885 east ranges rise another floor.
function storeRow(m:Kit,k:Kit,s:Shell,d:Shell,f:Front,ranges:number,east:boolean,front:boolean,river:boolean,seed:number){
 const e=k.face(f.a,f.b),rand=random(seed)
 const lo=Math.min(f.h(0),f.h(f.l))-.39,top=east?20.98:16.88
 const floors=east?5:4,span=f.l/ranges,step=(top-.49-2.53)/floors
 const red=east?0x8d4f3d:0x924936,metal=0x494943
 s.panel(f,f.l*.5,(lo+top)*.5,.065,f.l,top-lo,red,1)
 f.trim(top-.269,.135,.48,.427,brickDark)
 f.trim(top-.076,.234,.199,.586,brick)
 f.trim(top+.046,.247,.083,.643,cap,'metal')
 if(f.l<2.4)return
 const low=top+.13
 rails(e,low,-.077,.998,iron,1.987)
 for(let a=0;a<ranges;a++){
  const pos=a*span
  if(a>0){
   f.box(pos,(lo+top)*.5,.167,.631,top-lo,.46,brickDark)
   s.panel(f,pos,(lo+top)*.5,.412,.647,top-lo,red,1)
   f.box(pos,top+.282,-.051,.716,.591,1.317,brick)
  }
  const n=front?5:Math.max(1,Math.round(span/3.77)),pitch=span/n
  if(river){
   e.box(pos+span*.5,top-.194,1.071,.167,.308,2.317,metal,'metal')
   k.beam(e.at(pos+span*.5,top-.312,1.84),e.at(pos+span*.5,top-1.521,.103),.097,iron,'metal','box')
  }
  for(let j=0;j<n;j++){
   const u=pos+(j+.5)*pitch
   const small=front&&(j===0||j===n-1)&&(!east||a%2===0)
   const width=pitch*(small?.34:front?.627:.592)
   const r=width*.492
   for(let row=0;row<floors;row++){
    const floor=2.53+row*step,ground=f.h(u)
    const sill=row===0?ground+(small?.782:.092):floor+(small?.861:.379)
    const spring=floor+step-r-.372
    const height=spring-sill
    if(height<.33)continue
    const center=sill+.5*height,key=rand()*431
    const glass=row===0?0x91a5ac:0x9caaad
    s.panel(f,u,center,.104,width+.18,height+.136,coal)
    s.panel(f,u,center,.157,width,height,glass,3,small?2:3,2,key)
    arch(s,f,u,spring,.134,width,r,.231,brick,glass,key,small?2:3,1)
    if(!front&&f.l<6)continue
    if(row===0||front){
     e.box(u,sill-.092,.165,width+.331,.167,.476,limestone)
     for(const a of sides)e.box(u+a*(width*.5+.051),center,.209,.109,height+.117,.314,brickDark)
     e.box(u,spring,.188,width,.102,.101,iron,'metal')
     e.box(u,center,.21,.077,height,.11,iron,'metal')
     if(!small&&row===0){
      for(const a of sides)e.box(u+a*.097,ground+1.152,.295,.044,.822,.05,cap,'metal')
      e.box(u,sill+.083,.224,width,.123,.099,iron,'metal')
     }
     // Open iron shutters. Leave alternate bays clear like the adaptive reuse.
     if(front&&(small||row===0&&j%2===0||row>0&&rand()>.67)){
      const w=Math.min(.54,.42*(pitch-width))
      for(const side of sides){
       const x=u+side*(width*.5+.093+w*.5)
       e.box(x,center+.108,.222,w,height+.304,.187,metal,'metal')
       d.panel(e,x,center+.114,.335,w-.073,height+.08,0x484a46,5)
       for(const off of [-.31,.31])e.box(x,center+.1+height*off,.358,w+.06,.078,.126,iron,'metal')
      }
     }
     if(front&&j>0)tie(e,u-pitch*.5,spring+r-.56)
    }
   }
   for(let j=-2;j<=2;j++)e.box(u+j*pitch/5,top-.631,.199,.247,.362,.285,brickDark)
  }
 }
}
function empireSite(m:Kit,k:Kit,s:Shell,d:Shell,p:Poly){
 border(m,p,(f,i)=>{
  const part=(a:number,b:number,ranges:number,east:boolean,front=false,river=false)=>{
   storeRow(m,k,s,d,m.face(f.xz(a),f.xz(b)),ranges,east,front,river,1867+i*31+a)
  }
  if(i===15){
   part(0,57.4,3,true,true,true)
   part(57.4,f.l,4,false,true,true)
  }else if(i===5){
   part(0,71.74,4,false,true)
   part(71.74,f.l,1,true,true)
  }else if(i===0||i===1||i===4)part(0,f.l,1,true)
  else if(i===8||i===10||i===12)part(0,f.l,1,false)
  else{
   const hi=i<=4?20.98:16.88
   s.panel(f,f.l*.5,hi*.5,.055,f.l,hi,brick,1)
   f.trim(hi-.101,.188,.241,.528,brickDark)
  }
 })
 const west=m.face(waterEast[0],waterEast[7])
 s.panel(west,west.l*.5,18.912,.072,west.l,4.194,brickDark,1)
 const additional=(q:Poly,y:number,top:number,seed:number)=>{
  border(m,q,(f,i)=>{
   const e=k.face(f.a,f.b),n=Math.ceil(f.l/1.53),h=top-y
   s.panel(f,f.l*.5,(top+y)*.5,.069,f.l,h,0x899ba0,3,n,1,i+seed)
   f.trim(y+.153,.16,.354,.48,iron,'metal')
   f.trim(top-.53,.167,1.082,.477,0x494a49,'metal')
   f.trim(top+.018,.2,.124,.559,0x726968,'metal')
   for(let j=0;j<=n;j++)e.box(j*f.l/n,(top+y)*.5,.169,.094,h,.287,iron,'metal')
  })
 }
 additional(westAddition,16.88,21.21,13)
 additional(eastAddition,20.98,26.1,46)
 additional(longAddition,21.21,26.22,97)
 // An extensive green roof and rectangular skylight visible in the city flight.
 const roof=rectangle(-695.49,-1412.98,42.7,16.37,2.7)
 s.roof(roof,26.164,0x777055)
 const sky=rectangle(-694.19,-1413.16,9.11,8.53,2.7)
 const axis=k.face(sky[0],sky[1])
 axis.box(axis.l*.5,26.347,4.27,9.22,.44,8.647,cap)
 axis.box(axis.l*.5,26.593,4.27,8.848,.109,8.421,0x9fb3af,'glass')
 for(let j=0;j<=6;j++)axis.box(j*axis.l/6,26.677,4.27,.109,.072,8.57,alloy,'metal')
 for(let j=0;j<=4;j++)axis.box(axis.l*.5,26.68,j*8.55/4,9.22,.07,.085,alloy,'metal')
 const terrace=m.face([-789.21,-1424.59],[-755.1,-1422.99])
 terrace.box(17.11,21.314,6.378,34.98,.213,12.61,0x928577)
 terrace.box(15.477,22.228,7.27,15.248,1.84,8.151,0x4e5554,'metal')
 terrace.box(15.477,23.194,7.27,15.394,.178,8.389,0x595e5a,'metal')
 const bar=k.face(terrace.a,terrace.b)
 for(let j=0;j<11;j++){
  const u=j<6?1.91+3.46*(j%2):26.95+3.68*(j%2)
  const t=j<6?2.197+Math.floor(j/2)*3.96:2.01+Math.floor((j-6)/2)*3.69
  bar.tube(u,21.415,t,.085,.793,iron,'metal','rod')
  bar.tube(u,22.192,t,1.309,.092,0xb6a589,'matte','tube')
  for(const a of sides){
   bar.box(u+.919*a,21.716,t,.55,.572,.522,0x96806b)
   bar.box(u+1.185*a,22.132,t,.106,.696,.567,bronze)
  }
 }
 // Current public entrance on the Water Street side.
 const south=k.face(p[6],p[5])
 const u=69.16
 south.box(u,6.494,.53,5.674,.52,1.147,iron,'metal')
 k.text(south,u,6.497,1.15,5.41,.463,'EMPIRE  STORES','#e2d8c1',null,'500 115px Arial',10)
}
