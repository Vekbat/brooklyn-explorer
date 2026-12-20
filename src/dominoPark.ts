import * as T from 'three'
import {type HeightField,type Block,touch} from './data'
import {Kit,type Finishes,random,type XZ} from './kit'
import {common} from './light'
import {type Tree} from './trees'
import {site,c,s,frame,columns,cranes,tanks,mast,nearby,obstruction,rectangle} from './dominoSite'

// North lawn and waterside planting beds. Rectangles ordered west, north,
// east, south. Keep views across the water plaza open from the esplanade.
const beds=[
 [-70,-205,-61,-175],[-53,-171,-47,-143],[-56,-135,-49,-96],[-56,-92,-49,-81],
 [-71,-104,-61,-96],[-70,-92,-61,-81],[-66,-66,-53,-54],
 [-69,-48,-63,-31],[-61,-48,-53,-31],[-69,-28,-53,-15],
 [-69,16,-53,27],[-69,30,-63,39],[-61,30,-52,39],
 [-71.8,56,-68.3,71],[-67,56,-53,71],[-71,77,-68,98],
 [-56,77,-53,99],[-71,132,-52,135],[-71,146,-52,149]
]
const lamps=[-203,-183,-163,-144,-126,-106,-86,-68,-52,-31,-13,14,29,43,55,73,99,126,144,163]
const seats=[-201,-196,-191,-186,-181,-165,-159,-153,-147,-132,-103,-94,-78,-71,-49,-33,-24,-18,19,26,36,66,83,91,110,120,141,155]
const loungers=(v:number)=>v< -175
const lampX=(v:number)=>v<0?-72.55:-72
const seatX=(v:number)=>v<0?-71.55:v===66?-67.65:-71.1
const promenade=-78.9
const fountain=[-56.2,0] as XZ
const markers=[[-50,162],[-49,-176]] as XZ[]
// Split the terraced ring so the south, west and north entrances stay open.
function terraces(place:(a:XZ,b:XZ,course:number)=>void){
 for(const [start,end] of [[-65,64],[100,159],[198,259]]){
  for(let i=0;i<3;i++){
   const q=(degrees:number):XZ=>{
    const a=degrees*Math.PI/180
    return [-9+Math.cos(a)*(16+i*.76),84+Math.sin(a)*(14.68+i*.76)]
   }
   const n=Math.ceil((end-start)/14)
   for(let j=0;j<n;j++)place(q(start+j*(end-start)/n),q(start+(j+1)*(end-start)/n),i)
  }
 }
}
export function dominoTrees():Tree[]{
 const out:Tree[]=[],rng=random(89137)
 for(const [u,a,x,b] of beds){
  const n=Math.max(1,Math.floor((x-u)/4.7)),m=Math.max(1,Math.floor((b-a)/5.5))
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const w=u+(i+.4+.2*rng())*(x-u)/n,v=a+(j+.4+.2*rng())*(b-a)/m
   if(v>54&&v<64||w< -59&&v< -177)continue
   out.push([...site(w,v),4+Math.floor(rng()*5),v< -175?1:0,0,48173+out.length*79])
  }
 }
 for(const x of [-31,-26])for(const v of [-29,-22,-16,19,26,33,63,69,99,105])
  out.push([...site(x,v),6,0,0,64723+out.length*97])
 return out
}
export function dominoSolids(height:HeightField):Block[]{
 const out:Block[]=[]
 function block(x:number,z:number,w:number,l:number,top:number,base=0){
  const h=height.at(...site(x,z))
  out.push(obstruction(-294000-out.length,base||h-.8,base?top:h+Math.max(1.87,top),rectangle(x-w/2,z-l/2,x+w/2,z+l/2),!base))
 }
 for(const v of seats)block(seatX(v),v,loungers(v)?2.02:.67,loungers(v)?1:3.48,.5)
 for(const v of lamps)block(lampX(v),v,.16,.16,3.8)
 for(const u of tanks)block(u,60.55,3.22,3.22,11.2)
 for(const v of columns)block(-56.72,v,.49,.52,11.65)
 block(-58,-140.5,3.1,133,8.92,7.2)
 block(-51.3,-192,8.5,28,8.95,7.2)
 for(const v of cranes){
  for(const a of [-1,1])for(const b of [-1,1])block(-52+3.25*a,v+2.47*b,.49,.49,10.1)
  block(-52,v,7.3,5.86,16.9,8.74)
  for(let j=0;j<5;j++)block(-53-j*2.25,v,2.44,3.7,19.3+j*2.3,15.7+j*2.3)
 }
 block(...fountain,6.1,23.9,1.55)
 block(-66.5,47.9,9.1,6,1.1)
 block(-63,-119,4.1,4.25,5.43);block(-65.2,-125.5,4.6,4.06,5.7)
 block(-64.2,-111.2,5.68,3.64,3.5)
 block(-62.3,87,11.2,.19,2.52)
 block(...mast,2.2,2.2,181,22)
 // Narrow local segments avoid an inflated invisible wall near the river.
 for(let v=-212;v<172;v+=8)block(promenade,v+4,.14,8,1.2)
 block(-63.6,169,30.6,.16,1.2);block(-58.8,-211,40.2,.16,1.2)
 for(const [u,a,x,b] of beds)block((x+u)/2,(a+b)/2,x-u,b-a,.47)
 for(const [x,v] of markers)block(x,v,.21,1.14,2.33)
 for(const x of [-67.9,-63.8])for(const v of [-78,-74,-70])block(x,v,1.19,2.54,2.5)
 block(-54.8,-73.18,10.94,7.18,14.02,7.01)
 for(let j=0;j<8;j++)block(mast[0]-5-3.6*j,mast[1],4.18,2.5,184+4.75*j,177+4.75*j)
 terraces(([x,z],[u,v])=>{
  const n=Math.hypot(u-x,v-z),dx=(v-z)*.37/n,dz=(x-u)*.37/n
  const y=height.at(...site((x+u)/2,(z+v)/2))
  out.push(obstruction(-294000-out.length,y-.6,y+1.93,
   [[x+dx,z+dz],[u+dx,v+dz],[u-dx,v-dz],[x-dx,z-dz]]))
 })
 return out
}

const paving=common+/*glsl*/`
 uniform sampler2D pave,grass;
 varying vec3 wp,wn;
 varying vec2 st;
 bool patchAt(vec4 p){return st.x>=p.x&&st.y>=p.y&&st.x<=p.z&&st.y<=p.w;}
 void main(){
  vec2 a=st;
  bool plaza=patchAt(vec4(-33.,56.,22.,112.));
  if(!plaza&&!patchAt(vec4(-79.04,-211.3,-49.6,169.))&&!patchAt(vec4(-50.,-210.,-42.,-182.)))discard;
  vec2 p=a/vec2(1.21,.62);
  p.x+=mod(floor(p.y),2.)*.5;
  float aa=max(.001,length(fwidth(st)));
  float close=1.-smoothstep(.02,.29,aa);
  vec2 g=min(fract(p),1.-fract(p))*vec2(1.21,.62);
  float line=1.-smoothstep(.002,.007+aa*.48,min(g.x,g.y));
  vec3 tint=texture2D(pave,st*.179).rgb;
  vec3 base=vec3(.664,.665,.649)+.23*(tint-.46)+.045*(hash(floor(p))-.5);
  base*=1.-.28*line*close;
  if(patchAt(vec4(-71.,-171.,-59.,-137.))||patchAt(vec4(-71.,-93.,-59.,-81.))||
     patchAt(vec4(-71.,102.,-52.,127.))||patchAt(vec4(-71.,151.,-52.,161.))){
   base=texture2D(grass,st*.25).rgb*mix(vec3(.68,.784,.564),vec3(.527,1.,.528),uSummer)+.06*valueNoise(st*.65);
  }
  if(patchAt(vec4(-67.9,76.,-55.5,98.))||patchAt(vec4(-71.,136.,-52.,145.)))
    base=vec3(.755,.655,.514)+.08*(valueNoise(st*38.)-.5);
  if(patchAt(vec4(-71.,-132.,-59.,-98.)))base=vec3(.241,.264,.253)+.031*valueNoise(st*22.);
  if(patchAt(vec4(-69.,-9.,-64.5,9.))){
    vec2 p=(st+vec2(68.95,9.))/vec2(1.1,.81818);
    float nozzle=1.-smoothstep(.044,.072+aa*.6,length(fract(p)-.5));
    base=vec3(.303,.34,.355)+.23*(tint-.46)-.24*nozzle*close;
  }
  if(plaza){
    float r=length((a-vec2(-9.,84.))*vec2(.988,1.092));
    if(r<15.)base=mix(vec3(.673,.831,.862),vec3(.391,.574,.338),uSummer)+.051*valueNoise(st*3.4);
    else if(r<15.44)base=vec3(.423,.341,.281);
  }
  if(a.x< -78.35)base*=.681;
  vec3 normal=normalize(wn);
  vec3 color=illuminate(base,wp,normal,.952,visibility(wp,normal))+pavementLight(wp,base);
  gl_FragColor=vec4(finish(color,wp),1.);
 }`
function landscape(k:Kit){
 // Same two-metre nodes and NE/SW split as the city's land tiles.
 const pos:number[]=[],uv:number[]=[],index:number[]=[],stride=146
 for(let z=-2840;z<=-2420;z+=2)for(let x=1160;x<=1450;x+=2){
  const i=pos.length/3
  const u=(x-1324.8)*c+(z+2602.75)*s,v=(z+2602.75)*c-(x-1324.8)*s
  pos.push(x,k.terrain.at(x,z)+.022,z);uv.push(u,v)
  if((u>=-83&&u<=-39&&v>=-215&&v<=172)||(u>=-37&&u<=26&&v>=52&&v<116))
   index.push(i,i+stride,i+1,i+1,i+stride,i+stride+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
 const mat=new T.ShaderMaterial({uniforms:k.palette.lights,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`varying vec3 wp,wn;varying vec2 st;
   void main(){wp=position;wn=normal;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:paving})
 const mesh=new T.Mesh(g,mat)
 mesh.name='Domino · lawns, water plaza and esplanade'
 k.group.add(mesh)
}

const teal=0x6dadad,aqua=0x86c9c7,iron=0x493731,black=0x242c2d,rust=0x914a31,wood=0xad7346,steel=0x879294
function artifactWalk(k:Kit){
 const f=frame(k),high=7.82
 // Patinated screw conveyors set among the planting beds.
 for(const x of [-59,-57.5,-56]){
  const z=-37,y=f.h(x,z)+1.22
  k.beam(f.at(x,y,z-4.2),f.at(x,y,z+4.2),.24,iron,'matte','box')
  for(const d of [-3.65,3.65])f.box(x,y-.38,z+d,.45,1.04,.23,0x79482e)
  for(let j=0;j<30;j++){
   const phase=j*Math.PI/4
   const a=x+.423*Math.cos(phase),b=y+.423*Math.sin(phase)
   k.beam(f.at(a,b,z-3.45+j*.229),f.at(2*x-a,2*y-b,z-3.23+j*.229),.139,rust,'matte','box')
  }
 }
 f.box(-58,high-.19,-140.5,3.06,.38,133,0x999b95)
 for(const x of [-59.5,-56.49]){
  f.box(x,high-.19,-140.5,.18,.5,133,teal)
  for(const y of [.15,.86,1.12])f.box(x,high+y,-140.5,.075,.069,133,iron)
  for(let v=-207;v< -74;v+=1.66)f.box(x,high+.57,v,.068,1.15,.07,iron)
 }
 for(const [i,v] of columns.entries()){
  f.box(-56.72,8.35,v,.43,12.2,.53,iron)
  f.box(-56.72,12.1,v,.8,.49,.64,rust)
  f.box(-56.72,14.21,v,.72,.24,.85,iron)
  f.box(-58,high-.57,v,3.79,.39,.29,teal)
  k.beam(f.at(-56.72,4.5,v),f.at(-59.3,high-.55,v),.185,teal,'matte','box')
  if(i%2===0)f.box(-57.95,high-.44,v,1.65,.09,.18,0xffdf93,'dusk')
 }
 f.box(-56.72,12,-138.5,.43,.55,134,iron)
 f.box(-56.72,14.36,-138.5,.142,.161,134,iron)
 f.box(-51.3,7.48,-192,8.5,.68,28,0x94b2ab)
 for(const v of cranes){
  const x=-52
  for(const a of [-1,1]){
   for(const b of [-1,1]){
    f.box(x+3.25*a,8.68,v+b*2.47,.49,11.98,.49,teal)
    k.beam(f.at(x+3.25*a,8.1,v+b*2.47),f.at(x-3.25*a,11.72,v+b*2.47),.214,aqua,'matte','box')
    k.beam(f.at(x+3.25*a,8.1,v+b*2.47),f.at(x+3.25*a,11.72,v-b*2.47),.207,teal,'matte','box')
   }
   for(const y of [8.55,11.8,14.65,15.92])f.box(x,y,v+a*2.8,7.61,.286,.28,aqua)
   for(let j=0;j<5;j++)f.box(x-2.53+j*1.27,13.46,v+a*2.63,.89,1.31,.08,0x294849)
   for(let j=0;j<3;j++)f.box(x+3.34*a,13.46,v+j*1.4-1.4,.08,1.28,.96,0x273f47)
  }
  // Stair stringer, landings and guardrails on the side of the cab.
  const outer=v+3.24
  for(const a of [0,.91])k.beam(f.at(x-3.35,8.05+a,outer),f.at(x+3.18,15.49+a,outer),.098,aqua,'matte','box')
  for(let j=0;j<17;j++){
   const u=x-3.35+j*.406,y=8.05+j*.465
   f.box(u,y,outer-.26,.42,.079,.78,teal)
   if(j%2===0)f.box(u,y+.48,outer,.058,.96,.058,aqua)
  }
  f.box(x,13.28,v,6.61,2.87,5.22,teal)
  f.box(x,14.8,v,7.45,.34,5.81,aqua)
  f.box(x+2.9,15.87,v,1.7,1.97,4.45,teal)
  const boom=(i:number,a:number,b:number)=>f.at(x-1.3-i*1.12+a*.78,16.29+i*1.14+a*.76,v+b*1.51)
  for(const b of [-1,1]){
   for(let i=0;i<10;i++){
    const side=i%2===0?1:-1
    k.beam(boom(i,side,b),boom(i+1,-side,b),.138,teal,'matte','box')
    k.beam(boom(i,-1,b),boom(i,1,b),.114,teal,'matte','box')
    k.beam(boom(i,1,b),boom(i+1,1,-b),.125,teal,'matte','box')
   }
   for(const a of [-1,1])k.beam(boom(0,a,b),boom(10,a,b),.264,aqua,'matte','box')
   k.beam(f.at(x+2.83,16.84,v+b*1.6),boom(9,-1,b),.057,0x425050,'matte','box')
   k.beam(boom(10,1,b),boom(10,-1,b),.23,teal,'matte','box')
  }
  k.beam(boom(10,1,1),boom(10,1,-1),.24,aqua,'matte','box')
  f.box(x-1.3,15.62,v,3.59,1.4,4.44,0x508989)
 }
 // Four preserved 36-foot collection vessels. Different plate courses and
 // old paint at the seams keep the tanks distinct from the playground silo.
 for(const x of tanks){
  const v=60.55,h=f.h(x,v)
  for(let j=0;j<5;j++){
   f.tube(x,h+j*2.18,v,3.38,.131,0x3e3631)
  }
  f.tube(x,h+10.89,v,3.47,.197,0x6b5444)
  f.tube(x,h+11.1,v,3.04,.074,0x2c3332)
  for(const a of [-1,1])f.box(x+a*.28,h+5.62,v-1.66,.062,11.16,.066,iron)
  for(let j=0;j<24;j++)f.box(x,h+.42+j*.456,v-1.68,.64,.047,.064,iron)
 }
}

function amenities(k:Kit){
 const f=frame(k),r=random(1157)
 for(const [x,v] of markers){
  const y=f.h(x,v),panel=k.face(site(x,v-1),site(x,v+1))
  panel.box(1,y+1.1,0,1.14,2.37,.21,0x253335)
  k.text(panel,1,y+2,.12,1.01,.28,'DOMINO PARK','#f6f2df',null,'400 110px Arial')
  panel.box(1,y+1.77,.115,1,.031,.029,0xa0dfcc)
  for(let j=0;j<5;j++)panel.box(.782,y+1.54-.169*j,.113,.49,.105,.025,j===2?0xb7bd71:0x578e79)
  panel.box(1.154,y+1.214,.113,.134,.822,.025,0xa6b8b0)
 }
 terraces((a,b,i)=>{
  const p=k.face(site(...a),site(...b)),h=p.h(p.l*.5)+.22+i*.227
  p.box(p.l*.5,h-.43,0,p.l+.14,.89,.792,0x8f857a)
  p.box(p.l*.5,h+.057,0,p.l+.11,.093,.728,wood)
 })
 for(const v of lamps){
  const x=lampX(v),h=f.h(x,v)
  f.tube(x,h-.18,v,.113,3.79,steel,'matte','rod')
  f.tube(x,h+3.29,v,.395,.342,0xffdfa1,'dusk','rod')
  for(const y of [3.27,3.57,3.66])f.tube(x,h+y,v,.736,.061,steel,'matte','rod')
  k.palette.lanterns.push(site(x,v))
 }
 for(const v of seats){
  const x=seatX(v),h=f.h(x,v)
  if(loungers(v)){
   f.box(x-.38,h+.41,v,1.41,.142,.87,wood)
   for(const a of [-1,1])f.box(x-.29+a*.43,h+.16,v,.099,.405,.81,black)
   k.beam(f.at(x+.31,h+.414,v),f.at(x+.876,h+1.02,v),.83,wood,'matte','box',.13)
  }else{
   for(const a of [-1,1])f.box(x,h+.17,v+1.31*a,.61,.51,.074,black)
   for(let i=0;i<4;i++)f.box(x-.222+i*.147,h+.47,v,.136,.104,3.5,i%2?0x9f6d47:0xb88256)
   if(v> -134)f.box(x+.26,h+.706,v,.069,.332,3.5,wood)
  }
 }
 for(const [left,north,right,south] of beds){
  const x=(left+right)/2,v=(north+south)/2,w=right-left,l=south-north,h=f.h(x,v)
  f.box(x,h+.066,v,w,.5,l,rust)
  f.box(x,h+.266,v,w-.129,.151,l-.127,0x554738)
  for(let i=0;i<Math.round(w*l/(touch?6.4:4.4));i++){
   const u=left+.44+r()*(w-.88),z=north+.5+r()*(l-1)
   k.put('hedge',...f.at(u,h+.46,z),1.6+r(),.48+r()*.68,1.66+r(),[0x636539,0x576437,0x8d774a,0x37492b][i%4],'foliage',r()*3)
  }
 }
 // Flared water-plaza bleachers and the guard around the Fog Bridge opening.
 const [x,v]=fountain
 for(let i=0;i<6;i++){
  const h=f.h(x,v)
  f.box(x-2.55+i,h+.09+i*.138,v,1,.24+i*.276,24-i*.66,0x998f81)
  f.box(x-2.55+i,h+.239+i*.276,v,1.01,.083,24-i*.66,0xb7aea1)
 }
 f.box(-66.5,3.26,47.9,9,.11,5.89,0x273838)
 for(const x of [-71,-62])for(const z of [45,50.8])f.box(x,3.76,z,.083,1.2,.083,steel)
 for(const y of [3.53,3.91,4.36]){
  for(const x of [-71,-62])f.box(x,y,47.9,.067,.053,5.91,steel)
  for(const z of [45,50.8])f.box(-66.5,y,z,9,.053,.067,steel)
 }
 // Industrial playground. Silo, cabin, enclosed slide and bright pipework.
 f.tube(-63,3.1,-119,4,5.3,teal)
 f.tube(-63,8.4,-119,4.2,.34,0x424848)
 f.tube(-63,8.74,-119,4.16,.81,steel,'metal','cone')
 f.box(-65.2,6.68,-125.5,4.6,4.81,4.06,wood)
 f.box(-65.2,9.18,-125.5,4.9,.213,4.31,iron)
 f.box(-63.8,5.97,-122,1.38,.28,4.69,0xd09139)
 f.box(-64.2,4.78,-111.2,5.68,3.42,3.64,0xd49c3a)
 for(let i=0;i<11;i++){
  f.box(-67.09,4.79,-112.88+i*.335,.14,3.56,.083,0x8c5126)
  f.box(-67.54,6.72,-127.35+i*.369,.12,4.76,.106,0xcc965e)
 }
 for(const z of [-126.29,-124.66])f.box(-67.67,7.23,z,.17,1.37,1.21,0x263233)
 for(const y of [4.76,5.57,6.42,8.1])f.tube(-63,y,-119,4.08,.113,0xf0ac44)
 for(const x of [-65.7,-62.7])f.box(x,4.88,-109.38,1.17,1.46,.158,black)
 f.box(-64.2,6.54,-111.2,5.8,.16,3.81,0xeab458)
 for(const a of [-1,1]){
  const p=[f.at(-63+.99*a,6.49,-117.4),f.at(-63+1.36*a,6.17,-116.1),f.at(-63+2.05*a,4,-114.3),f.at(-63+2.5*a,3.72,-113.4)]
  for(let i=1;i<p.length;i++)k.beam(p[i-1],p[i],.89,0xb8b5a8,'metal','tube')
 }
 const menu=k.face(site(-60.45,0),site(-60.45,1))
 f.box(-54.7,7.11,-73.18,11.35,.36,7.42,0x5e7574)
 for(const v of [-76.54,-69.89])f.box(-59.7,8.59,v,.22,10.73,.222,aqua)
 menu.box(-73.2,11.19,-.79,6.93,5.54,.21,0x283735)
 for(const [s,y] of [['TACO',12.45],['CINA',9.95]] as const)k.text(menu,-73.2,y,-.636,6.61,2.47,s,'#fff4d9',null,'bold 155px Arial')
 for(const x of [-67.9,-63.8])for(const v of [-78,-74,-70]){
  const h=f.h(x,v)
  f.tube(x,h,v,.127,2.48,iron,'matte','rod')
  f.tube(x,h+.71,v,1.11,.086,wood,'matte','rod')
  f.tube(x,h+2.48,v,2.76,.48,r()>.5?0xd47444:0xd49f51,'matte','cone')
  for(const a of [-1,1])f.box(x,h+.37,v+a,1,.14,.48,teal)
 }
 // Sand volleyball, bocce, the low perimeter of the south run.
 for(const x of [-67.9,-56.69])f.box(x,4.52,87,.122,2.72,.11,steel)
 for(let j=0;j<=8;j++)f.box(-62.3,4.49+j*.135,87,11.22,j===8?.085:.019,.034,0xe7e5d7)
 for(const z of [136,139,142,145,151,161])f.box(-61.5,f.h(-61.5,z)+.12,z,19.22,.243,.16,wood)
}

function railing(k:Kit){
 const f=frame(k)
 // Cap the DEM's staircase outside the safety rail. The walk surface stays
 // on the sampled land grid. Dark timber fenders meet the river below it.
 for(let j=0;j<76;j++){
  const v=-208.5+j*5,h=f.h(-77,v)
  f.box(-80.38,h-2.06,v,3.3,4.13,5.01,0x554f47)
  f.box(-80.38,h-.056,v,3.43,.39,5.02,0x9d958a)
  f.box(-82.11,h*.429,v,.294,h*1.09,.47,0x423d34)
 }
 for(const [a,b,x,z] of [[promenade,-211,promenade,169],[promenade,-211,-39,-211],[promenade,169,-48,169]]){
  const n=Math.ceil(Math.hypot(x-a,z-b)/2.65),du=(x-a)/n,dv=(z-b)/n
  for(let i=0;i<=n;i++){
   const u=a+du*i,v=b+dv*i,h=f.h(u,v)
   f.box(u,h+.48,v,.083,1.32,.09,steel)
   if(i===n)continue
   const next=f.h(u+du,v+dv)
   for(const y of touch?[.17,.65,1.11]:[.17,.49,.82,1.11])k.beam(f.at(u,h+y,v),f.at(u+du,next+y,v+dv),y>1?.077:.027,steel,'matte','box')
  }
 }
}

export function waterfront(root:T.Group,m:Finishes,h:HeightField){
 const plant=new Kit(m,h),machinery=new Kit(m,h),k=new Kit(m,h)
 landscape(plant);railing(plant);artifactWalk(machinery);amenities(k)
 nearby(root,plant.flush('Domino · quay'),-63,-21,546)
 nearby(root,machinery.flush('Domino · gantries, Artifact Walk and tanks'),-56,-74,856)
 nearby(root,k.flush('Domino · gardens, seating and play'),-61,-21,425)
}
