/**
 * The Willoughby corridor and One Clinton. Local east/south controls in metres.
 * Heights are absolute NAVD88. Sources and confidence in docs/WILLOUGHBY.md.
 */
import * as T from 'three'
import {type HeightField, type Block, touch} from './data'
import {type XZ, Kit, Front, Finishes, random} from './kit'

const bridge=3397720,ava=3424451,house=3430308,maxwell=3427523,clinton=3421378
export const willoughbyBins=new Set([bridge,ava,house,maxwell,clinton])
type Poly=XZ[]
type Tier=[lo:number,top:number,floors:number,style:number,ring:Poly]
type Plan=(u:number,v:number)=>XZ
const frame=(x:number,z:number,slope:number):Plan=>{
 const a=Math.atan(slope),c=Math.cos(a),s=Math.sin(a)
 return (u,v)=>[x+u*c-v*s,z+u*s+v*c]
}
const B=frame(-235.99,-91.32,1.78/32.8),A=frame(-183.52,-118.06,.0465)
const H=frame(-342.65,-165.49,1.06/31.89),M=frame(-152.05,-155.56,1.04/24.27)
function rect(p:Plan,x:number,z:number,u:number,v:number):Poly{
 return [p(x,z),p(u,z),p(u,v),p(x,v)]
}
function xy(b:Block):Poly {
 const a=b[7][0],p:Poly=[]
 for(let i=0;i<a.length;i+=2)p.push([a[i],a[i+1]])
 return p
}
// The rooftop of 388 is a compact cross, with the two wings stepping back
// independently. The broad western end of this lot is a low recreation deck.
function cross(x:number,right:number,left:number,n:number,s:number):Poly{
 const z=8.16,t=27.87,e=30.18
 return [B(x,z),B(left,z),B(left,n),B(right,n),B(right,z),B(e,z),B(e,t),B(right,t),B(right,s),B(left,s),B(left,t),B(x,t)]
}
const core:Tier[]=[
 [26.36,30.42,1,4,[B(-33.23,7.12),B(-.23,7.12),B(-.23,25.41),B(-33.1,25.41)]],
 [26.36,98.09,21,4,cross(3.29,28.58,10.36,.15,38.24)],
 [98.09,158.17,18,4,cross(5.09,28.58,10.36,.15,38.24)],
 [158.17,172.19,4,4,cross(5.09,27.05,11.64,.15,34.36)],
 [172.19,183.10,3,4,cross(8.28,26.93,11.8,4.04,31.87)],
 [183.10,190.91,2,4,rect(B,10.28,8.16,30.18,27.87)],
 [190.91,194.43,1,14,rect(B,13.36,13.98,21.3,19.47)]
]
// Avalon and AVA share a single L-shaped footprint. Retain the measured
// western wing around 102 m and continue the main tower above it.
const avaUpper:Poly=[A(4.13,4.74),A(55.03,4.74),A(55.03,29.01),A(31.72,29.01),A(31.72,23.86),A(4.13,23.86)]
const avaCrown:Tier[]=[
 [177.72,192.11,5,11,[A(8,4.74),A(55.03,4.74),A(55.03,29.01),A(31.72,29.01),A(31.72,23.86),A(8,23.86)]],
 [192.11,194.65,1,4,rect(A,8,4.74,55.03,23.86)],
 [194.65,199.08,1,14,rect(A,15.54,10.47,40.67,23.64)],
 [199.08,205.12,1,14,rect(A,15.71,15.58,24.16,19.28)],
 [199.08,202.12,1,14,rect(A,25.75,11.05,40.4,23.51)]
]
// 55 Willoughby. A light metal transfer level marks the 18 ft cantilever
// over the east neighbor. Close the underside to keep the reveal visible.
const beforeTransfer:Poly=[H(2.29,-8.56),H(24.51,-8.56),H(24.51,.01),H(31.85,.01),H(31.85,14.96),H(2.29,14.96)]
const afterTransfer:Poly=[H(2.29,-8.56),H(24.51,-8.56),H(24.51,.01),H(37.34,.01),H(37.34,14.96),H(2.29,14.96)]
const h55:Tier[]=[
 [13.11,34.82,6,14,rect(H,.04,-8.56,24.51,0)],
 [34.82,52.49,5,4,beforeTransfer],
 [52.49,55.73,1,14,afterTransfer],
 [55.73,142.01,29,4,afterTransfer],
 [142.01,148.14,2,4,afterTransfer],
 [148.14,155.90,1,14,rect(H,13.85,-4.36,24.24,3.46)]
]
// The charcoal lower block and black window wall have different bay rhythms.
const glass111=rect(M,.18,.19,24.23,15.45)
const maxTiers:Tier[]=[
 [34.72,141.44,35,4,glass111],
 [141.44,146.86,1,14,rect(M,6.08,1.34,18.07,11.40)]
]
// Narrow northern nose, deep library base and a return along the south side
// below the projected upper storeys, following the angular Cadman frontage.
const cMain:Poly=[[-712.04,-563.04],[-706.64,-563.04],[-696.57,-520.08],[-706.3,-518.10],[-712.23,-525.20],[-725.62,-525.20]]
const cTop:Poly=[[-712.04,-563.04],[-706.64,-563.04],[-696.57,-520.08],[-706.3,-518.1],[-712.23,-525.2],[-728.05,-518.43]]
const library:Tier[]=[
 [42.29,116.82,23,7,cMain],
 [116.82,150.46,11,7,cTop],
 [150.46,153.64,1,14,[[-715.62,-547.89],[-706.02,-549.34],[-702.05,-533.26],[-712.89,-531.15]]]
]
const profiles=new Map<number,Tier[]>([[bridge,core],[ava,avaCrown],[house,h55],[maxwell,maxTiers],[clinton,library]])
export function adjustWilloughby(rows:Block[]):void{
 for(const [id,levels] of profiles){
  const blocks=rows.filter(row=>row[0]===id)
  const b=blocks.find(v=>v[9])
  if(!b||blocks.some(v=>!v[9]&&v[3]===levels.at(-1)![1]))continue
  if(id===ava){
   // Four already-segmented bases are reused in place. City array indices are
   // shared by the street and address files, so inserted tiers are append-only.
   const upper=blocks.find(v=>!v[9]&&v[2]===102.21)
   if(!upper)continue
   upper[1]=11;upper[3]=177.72;upper[4]=24;upper[7]=[avaUpper.flat()]
  }else{
   b[1]=id===bridge?11:id===clinton?7:4
   b[3]=levels[id===house?1:0][0];b[4]=id===bridge?2:id===clinton?4:id===maxwell?5:6
   b[6]=1
  }
  for(const [a,h,n,style,p] of levels){
   rows.push([id,style,a,h,n,b[5],0,[p.flat()],'',0])
  }
 }
}
export function willoughby(materials:Finishes,height:HeightField,rows:Block[]):T.Group{
 const g=new T.Group()
 g.name='Willoughby Street and One Clinton'
 const render=(id:number,name:string,x:number,z:number,build:(site:Site)=>void)=>{
  const base=rows.find(b=>b[0]===id&&b[9])
  if(!base||!rows.some(b=>b[0]===id&&!b[9]&&b[3]===profiles.get(id)!.at(-1)![1]))return
  const large=new Kit(materials,height),medium=new Kit(materials,height),fine=new Kit(materials,height)
  build({large,medium,fine,base,p:xy(base)})
  const level=(kit:Kit,height:number,dist:number,subtitle:string,shadows=false)=>{
   const batch=kit.flush(name+subtitle,shadows)
   const lod=new T.LOD();lod.position.set(x,height,z)
   batch.position.copy(lod.position).negate()
   lod.addLevel(batch,0)
   lod.addLevel(new T.Group(),dist*(touch?.736:1),.11)
   g.add(lod)
  }
  level(large,85,1550,'',true)
  level(medium,91,644,' · upper details')
  level(fine,25,249,' · entrances',true)
 }
 render(bridge,'388 Bridge',-219,-72,bridgeSite)
 render(ava,'Avalon and AVA',-155,-99,avaSite)
 render(house,'55 Willoughby',-324,-157,houseSite)
 render(maxwell,'111 Willoughby',-140,-147,maxwellSite)
 render(clinton,'One Clinton',-711,-536,clintonSite)
 return g
}

const coal=0x323337,iron=0x464849,aluminium=0xabb3b5,silver=0xd4d5d2,cement=0x888786,
 limestone=0xd7ccbe,bronze=0x675447,onyx=0x282829,pewter=0x737b7f,cloud=0xe3e2dc
type Site={large:Kit,medium:Kit,fine:Kit,base:Block,p:Poly}
function each(k:Kit,p:Poly,fn:(face:Front,i:number)=>void){
 for(let i=0;i<p.length;i++){
  const f=k.face(p[(i+1)%p.length],p[i])
  if(f.l>.02)fn(f,i)
 }
}
const center=(f:Front,x:number,z:number)=>f.dx*(x-f.a[0])+f.dz*(z-f.a[1])
function piece(k:Kit,p:Plan,u:number,v:number,width:number,d:number,lo:number,h:number,color:number){
 const f=k.face(p(u,v),p(u+1,v))
 f.box(width*.5,lo+h*.5,d*.5,width,h,d,color)
}
function fins(f:Front,lo:number,top:number,count:number,w:number,depth:number,color:number){
 for(let i=0;i<=count;i++)f.box(i*f.l/count,(lo+top)*.5,.031+depth*.5,w,top-lo,depth,color,'metal')
}
function coping(k:Kit,p:Poly,top:number,c=aluminium,h=.39){
 each(k,p,f=>f.trim(top+.5*h-.06,-.031,h,.26,c,'metal'))
}
function grid(f:Front,lo:number,top:number,n:number,color:number,h=.264,d=.112){
 for(let i=0;i<=n;i++)f.trim(lo+(top-lo)*i/n,.07,h,d,color,'metal')
}
function vents(k:Kit,p:Poly,lo:number,top:number,step=.365){
 each(k,p,f=>{
  f.trim((lo+top)*.5,.062,top-lo,.151,iron)
  for(let y=lo+.12;y<top;y+=step)f.trim(y,.163,.098,.106,pewter,'metal')
  fins(f,lo,top,Math.ceil(f.l/5),.105,.21,aluminium)
 })
}
function vessel(k:Kit,x:number,z:number,r:number,lo:number,h:number,staves:number){
 k.pole(x,lo,z,2*r,h,staves,'matte','tube')
 for(const u of [.15,.41,.76,.96])k.pole(x,lo+h*u,z,2*r+.075,.085,iron,'metal','tube')
 k.pole(x,lo+h,z,2*r+.14,.47,0x73665b,'matte','cone')
}
function vestibule(f:Front,x:number,label:string,w:number,material:number,lite=false){
 const k=f.kit,y=f.h(x),bay=w/4
 f.box(x,y+2.22,.096,w,4.61,.184,0x282622)
 for(let j=0;j<4;j++){
  const u=x+(-1.5+j)*bay
  f.box(u,y+1.467,.223,bay-.085,2.841,.048,j===1||j===2?0x76583a:0x424747,'glass')
  f.box(u,y+3.835,.22,bay-.085,1.36,.048,0x7f7766,'glass')
  if(j===1||j===2)f.box(u+(j===1?1:-1)*(bay*.5-.219),y+1.223,.282,.046,.817,.066,aluminium,'metal')
  f.box(u,y+.142,.269,bay-.072,.149,.057,iron,'metal')
 }
 for(let i=0;i<=4;i++)f.box(x-w/2+bay*i,y+2.243,.242,.069,4.57,.082,coal,'metal')
 for(const s of [-1,1]){
  f.box(x+(w*.5+.206)*s,y+2.54,.337,.438,5.37,.72,material,'metal')
  f.box(x+s*(w*.5-.233),y+2.883,1.1,.048,.034,2.17,0xf8e1b1,'lit')
  if(lite){
   const pos=x+s*(w*.5+.77)
   f.box(pos,y+.309,.746,1.28,.54,.769,0x565353)
   for(let j=-2;j<=2;j++)k.put('hedge',...f.at(pos+j*.196,y+.69,.706),.59,.448,.46,j%2===0?0x525c3a:0x646541,'foliage',j*.5)
  }
 }
 f.box(x,y+4.778,.318,w+1.06,.681,.71,material,'metal')
 f.box(x,y+3.052,1.09,w+.49,.204,2.18,material,'metal')
 f.box(x,y+2.924,1.151,w-.287,.06,1.861,0x927a56)
 for(let j=-2;j<=2;j++)f.box(x+j*.196*w,y+2.879,1.22,.05,.024,1.45,0xffebbf,'lit')
 if(label)k.text(f,x,y+3.572,.302,Math.min(1.05,.392*label.length),.503,label,lite?'#fff3d2':'#efede5',null,'500 123px Arial',9)
}
function deckPlanting(k:Kit,p:Plan,u:number,v:number,w:number,h:number){
 const f=k.face(p(u,v),p(u+1,v)),rng=random(Math.round(u*1000))
 f.box(w*.5,h+.217,0,w,.44,.87,cement)
 for(let j=.28;j<w;j+=.49)k.put('hedge',...f.at(j,h+.56,(rng()-.5)*.27),.72,.55+rng()*.47,.649,j%1>.5?0x565e42:0x4a5233,'foliage',j*1.67)
}
function turbine(f:Front,x:number,y:number){
 const k=f.kit
 f.tube(x,y,0,.149,5.164,aluminium,'metal','rod')
 for(let j=0;j<3;j++){
  const p=(u:number)=>{
   const d=1.041*Math.sin(u*Math.PI),a=j*2*Math.PI/3+u*2.74
   return f.at(x+d*Math.cos(a),y+1.14+u*3.984,d*Math.sin(a))
  }
  for(let i=0;i<9;i++)k.beam(p(i/9),p((i+1)/9),.115,aluminium,'metal','box',.238)
 }
}
function bridgeSite({large:m,medium:k,fine:d,p,base}:Site){
 // Diverging ends of the two wings. Punched metal belts distinguish mechanical floors.
 for(const [lo,top,n,,outline] of core.slice(1,6)){
  each(m,outline,(f,j)=>{
   if(f.l<2.45)return
   const pale=outline.length===4||j===3||j===6||j===9||j===11
   const swatch=pale?0xb2b9bb:0x50565c
   const w=pale?.268:.172
   f.trim(top-.122,.08,w,.184,swatch,'metal')
   for(const s of [0,f.l])f.box(s,(lo+top)*.5,.047,.173,top-lo,.238,pale?silver:pewter,'metal')
   if(lo===98.09||lo===158.17)f.trim(lo+1.25,.082,2.57,.19,0x263338,'glass')
  })
  each(k,outline,(f,j)=>{
   if(f.l<2.45)return
   const pale=outline.length===4||j===3||j===6||j===9||j===11
   for(let i=1;i<n;i++){
    const y=lo+(top-lo)*i/n
    if(pale||i%2===0)f.trim(y,.072,pale?.312:.202,.143,pale?aluminium:0x545a61,'metal')
   }
   if(pale)fins(f,lo,top,Math.max(3,Math.round(f.l/3.06)),.075,.116,0x9ca5a9)
  })
 }
 const roof=core[5][4]
 coping(m,roof,190.91,silver,.55)
 each(m,roof,(f,j)=>{
  if(j%2===0)return
  f.trim(188,-.181,8.26,.552,0x808c8f,'metal')
  f.box(f.l*.5,188,.179,13.58,4.19,.211,0x768085)
  for(let t=0;t<9;t++)f.box(f.l*.5,186.303+t*.416,.352,13.13,.132,.173,0x9eaaa9,'metal')
 })
 each(m,core[6][4],f=>f.trim(192.69,.064,3.59,.175,0x9b9f9d,'metal'))
 const wind=m.face(B(19.15,10.1),B(20.15,10.1))
 turbine(wind,0,190.91);turbine(m.face(B(19.15,25.93),B(20.15,25.93)),0,190.91)
 vessel(m,...B(25.85,20.74),2.12,190.91,3.03,0x9e8a73)
 piece(m,B,11.85,11.09,4.62,2.57,190.92,1.427,pewter)
 coping(m,p,base[3],silver,.36)
 coping(m,core[0][4],core[0][1],aluminium,.56)
 deckPlanting(k,B,-23.56,22.62,16.19,30.42)
 deckPlanting(k,B,-25.23,8.76,6.15,30.42)
 piece(m,B,-32.86,7.66,7.67,16.85,30.42,6.45,pewter)
 piece(m,B,-7.83,7.57,6.34,14.93,30.42,4.31,pewter)
 const f=d.face(p[1],p[0]),u=center(f,-205.65,-72.12),y=f.h(u)
 // High transparent sports frontage, a limestone portal and a white projecting canopy.
 f.trim(base[3]-.286,.094,.661,.41,silver,'metal')
 f.trim(y+4.992,.22,.465,.56,0xb4afa5,'metal')
 f.trim(y+4.57,.064,.643,.184,pewter,'metal')
 fins(f,y+4.72,base[3]-.37,26,.071,.162,aluminium)
 for(const s of [-1,1]){
  f.box(u+3.216*s,y+4.11,.414,.41,8.72,.901,0x8b827a)
  f.box(u+3.216*s,y+.39,.782,.51,.96,.39,coal)
 }
 f.box(u,y+8.327,.42,6.86,.438,.908,0x8b827a)
 f.box(u,y+5.512,.492,5.991,4.899,.114,0x819990,'glass')
 for(let j=0;j<4;j++)f.box(u-2.14+j*1.419,y+5.48,.586,.054,5.22,.089,aluminium,'metal')
 vestibule(f,u,'388',5.641,silver)
 f.box(u+2.403,y+6.992,.715,.67,2.39,.16,coal)
 for(let j=0;j<3;j++)d.text(f,u+2.403,y+7.51-j*.532,.806,.37,.515,'388'[j],'#f2f2e7')
}

function avaSite({large:m,medium:k,fine:d,p,base}:Site){
 // A black-glass core flanked by two unlike bands of cladding. The broad
 // north face has an irregular staggered patchwork rather than identical bays.
 const r=random(3424451),north=m.face(A(55.03,4.74),A(4.13,4.74)),lo=32.21,hi=194.65
 const center0=25.3
 north.box(center0+5.72,(hi+lo)*.5,.208,6.18,hi-lo,.52,0x313941,'metal')
 north.box(center0+5.25,hi-9.29,.208,17.76,18.58,.52,0x43474a,'metal')
 for(let i=0;i<=8;i++){
  const u=center0+2.7+i*.66
  north.box(u,(hi+lo)*.5,.545,.05,hi-lo,.16,0x696a6b,'metal')
 }
 const mosaic=k.face(A(55.03,4.74),A(4.13,4.74))
 for(let i=0;i<48;i++){
  const y=i<22?lo+(i+.5)*70/22:102.21+(i-21.5)*75.51/24
  const slots=2+Math.floor(3*r())
  for(let j=0;j<slots;j++){
   const a=3.04+Math.floor(r()*11)*1.538,w=Math.min(27.66-a,(.753+Math.floor(r()*2.4))*1.536)
   mosaic.box(a+w*.5,y,.168,w,1.81,.381,r()>.3?0x829098:0xc2c5c2,'metal')
  }
 }
 for(const end of [3.12,21.12,35.17,39.76,45.67]){
  const top=end>43?177.72:194.65
  north.box(end,(lo+top)*.5,.43,.224,top-lo,.31,silver,'metal')
 }
 const wing=m.face(A(55.03,29.01),A(55.03,4.74))
 for(let i=0;i<4;i++){
  const u=3.61+6.12*i
  wing.box(u,112.35,.061,1.016,160.19,.22,aluminium,'metal')
 }
 each(m,avaUpper,(f,j)=>{
  if(j===0)return
  for(let i=0;i<2;i++)f.box(i*f.l,106.47,.062,.365,142.26,.312,0x949ca3,'metal')
  f.trim(102.02,.11,1.48,.304,0x86929a,'metal')
 })
 each(k,avaUpper,(f,j)=>{
  if(j===0||j===3)return
  grid(f,102.21,177.72,24,j===5||j===1?0xc0c4c5:pewter,j===1?.37:.222)
 })
 // Distinct terraces over the bridge-side wing and the shorter east return.
 coping(m,avaCrown[0][4],192.11,pewter,.47)
 coping(m,avaCrown[1][4],194.65,aluminium,.61)
 vents(k,avaCrown[2][4],194.65,199.08)
 vents(k,avaCrown[3][4],199.08,205.12,.542)
 vessel(m,...A(27.66,12.94),2.77,202.12,3.38,0x99816b)
 vessel(m,...A(31.52,19.07),2.79,202.12,3.41,0x99816b)
 for(const v of [28,31.76,35.52]){
  const [x,z]=A(8.21,v)
  m.pole(x,102.22,z,4.22,1.64,iron,'metal','tube')
  m.pole(x,103.852,z,3.68,.16,onyx,'metal','tube')
  for(let i=0;i<3;i++)k.box(x,104.03,z,3.48,.093,.069,pewter,i*1.047,'metal')
 }
 each(d,p,(f,j)=>{
  if(![0,1,2].includes(j))return
  f.trim(base[3]-.421,.132,.85,.42,0x7f8180,'metal')
  f.trim(base[2]+4.93,.239,.317,.642,silver,'metal')
  fins(f,base[2],base[3]-.93,Math.round(f.l/3.05),.147,.285,0x636968)
  if(j===1)vestibule(f,center(f,-149.38,-114.57),'100',6.48,coal)
  if(j===2)vestibule(f,center(f,-124.78,-103.5),'214',6.68,aluminium)
 })
}
function houseSite({large:m,medium:k,fine:d,p,base}:Site){
 // East cantilever soffit, light frame and charcoal-clad fluted grid.
 piece(m,H,31.846,.015,5.493,14.937,52.353,.222,0x8f8983)
 piece(m,H,.24,15.031,31.46,4.734,34.83,.076,0x89827c)
 piece(m,H,2.31,-8.541,22.17,8.547,148.147,.067,0x8d8c86)
 piece(m,H,2.31,0,35.01,14.944,148.147,.068,0x8d8c86)
 const cap=h55[4][4],lo=55.73,top=142.01
 each(m,afterTransfer,(f,j)=>{
  const w=f.l
  f.trim(54.11,.192,3.228,.533,cloud,'metal')
  f.trim(52.49,.214,.296,.55,cement,'metal')
  f.trim(148.13,.136,.376,.42,cloud,'metal')
  f.trim(142.18,.161,.382,.41,cloud,'metal')
  const n=Math.max(2,Math.round(w/3.44))
  fins(f,142.13,148.02,n,.584,.297,silver)
  if(j===3||j===5){
   f.trim((top+lo)*.5,.164,top-lo,.417,0xb6b6b4)
   for(let i=0;i<=n*2;i++)f.box(i*w/(n*2),98.87,.372,.084,top-lo,.061,0x9b9c9b,'metal')
   for(const [y,h] of [[57.33,2.46],[98.14,2.65]])for(let c=0;c<n;c++)f.box((c+.62)*w/n,y,.423,.814,h,.077,0x26333a,'glass')
  }else{
   fins(f,lo,top,n,.811,.255,0x35373a)
   for(let i=0;i<29;i++)f.trim(lo+i*(top-lo)/29,.084,.298,.191,coal,'metal')
  }
 })
 each(k,cap,(f,j)=>{
  if(j===3||j===5||j===1)return
  const n=Math.max(2,Math.round(f.l/3.44))
  // Each beveled fin changes handedness with the storey.
  for(let i=0;i<29;i++)for(let a=0;a<=n;a++){
   const dir=i%2?1:-1,y=lo+(i+.5)*(top-lo)/29
   const u=f.l*a/n,xz=f.xz(u,.33)
   k.box(xz[0],y,xz[1],.723,(top-lo)/29-.024,.139,i%3?0x474a4f:0x505157,f.yaw+dir*.211,'metal')
  }
 })
 const shaft=h55[1][4]
 each(m,shaft,(f,j)=>{
  if(j===4){
   const band=9.31
   f.box(f.l-band*.5,40.22,.18,band,24.18,.513,0xc5c2b9,'metal')
   for(let a=0;a<4;a++)for(let i=0;i<7;i++)f.box(f.l-(a+.55)*band/4,30.58+i*3.10,.464,.873,2.323,.087,0x233039,'glass')
   for(let v=0;v<5;v++)f.box(v*3.811+1.12,43.655,.115,.739,17.67,.286,0x3e4144,'metal')
  }
  if(j===3)f.trim(43.655,.15,17.67,.409,0xaea9a8)
 })
 coping(m,cap,148.14,silver,.567)
 vents(k,h55[5][4],148.14,155.9,.42)
 for(let j=0;j<3;j++)piece(m,H,9.41+j*5.021,6.34,4.71,5.46,148.204,2.55,0x808586)
 const f=d.face(p[2],p[1]),y=base[2]
 for(let j=0;j<7;j++){
  const x=1.189+j*3.042
  f.box(x,y+13.432,.248,.631,16.1,.541,0x353639,'metal')
 }
 f.box(26.918,y+13.28,.162,9.869,16.283,.41,0xbdbcb6)
 for(let i=0;i<5;i++)for(let a=0;a<4;a++){
  const u=23.33+a*2.318
  f.box(u,19.4+i*3.172,.442,.85,2.34,.092,0x29323b,'glass')
  f.box(u,18.256+i*3.172,.55,1.11,.19,.35,0x555857,'metal')
 }
 f.trim(34.68,.185,.342,.581,cement)
 vestibule(f,25.145,'55',5.47,coal,true)
 deckPlanting(k,H,4.53,17.39,11.14,34.89)
}
function maxwellSite({large:m,medium:k,fine:d,p,base}:Site){
 const lo=maxTiers[0][0],top=maxTiers[0][1],floors=35,step=(top-lo)/floors
 each(m,glass111,(f,j)=>{
  const l=f.l
  if(j===1||j===3){
   const width=j===1?l-3.81:l-4.82
   f.box(l*.5,(lo+top)*.5,.076,width,top-lo,.265,0xd2d2ce)
   for(let i=1;i<floors;i+=2)f.box(l*.5,lo+step*i,.212,width,.052,.045,0xb6b5b4)
   for(let i=-1;i<2;i++)f.box(l*.5+i*width/4,(lo+top)*.5,.217,.057,top-lo,.036,0xbdbbb9)
   return
  }
  for(let i=0;i<=floors;i++){
   f.trim(lo+i*step,.049,.177,.18,coal,'metal')
   if(i%3!==0&&i!==floors)continue
   const sw=i%6===0?1:-1
   const offset=i===floors?0:sw*.893
   f.box(l*.5+offset,lo+i*step,.218,i===floors?l+.44:l-1.45,.612,.446,cloud,'metal')
   if(i<floors){
    const x=sw===1?l-.146:.146
    const e=f.kit.face(f.xz(x,-1.98),f.xz(x,.36))
    e.trim(lo+i*step,0,.61,.428,cloud,'metal')
   }
  }
 })
 each(k,glass111,(f,j)=>{
  if(j%2)return
  fins(f,lo,top,15,.091,.192,onyx)
  for(let i=0;i<floors;i++)for(const u of [2.41,7.92,17.98,22.74]){
   const a=lo+i*step
   f.box(u,a+step*.5,.111,.321,step-.148,.142,0x292e31,'metal')
  }
 })
 const cap=maxTiers[1][4]
 piece(m,M,.207,.223,23.925,15.178,141.444,.078,0x858681)
 piece(m,M,.207,15.488,23.925,2.861,lo+.011,.072,0x8c8982)
 coping(m,glass111,top,cloud,.516)
 vents(k,cap,141.44,146.86,.354)
 piece(m,M,18.45,6.62,4.667,5.28,141.56,2.74,0x9f9e9c)
 each(m,p,(f,j)=>{
  if(j===3)f.trim((lo+base[2])*.5,.112,lo-base[2],.303,cloud)
  f.trim(lo-.39,.134,.789,.38,0x404347,'metal')
 })
 const f=d.face(p[1],p[0])
 f.trim(lo-1.36,.183,1.231,.406,0x343539)
 grid(f,base[2]+5.2,lo-1.84,3,0x383a3c,.45,.53)
 fins(f,base[2]+4.71,lo-.871,10,.312,.38,iron)
 for(let i=0;i<10;i++)for(let j=0;j<3;j++){
  const w=f.l/10
  if((i+j)%4!==2)f.box(w*(i+.51),base[2]+7.03+j*4.562,.331,.319,3.978,.288,0xc8c7c1,'metal')
 }
 for(const u of [.38,f.l-.38])f.box(u,base[2]+9.91,.244,.79,20.33,.631,0x343436)
 vestibule(f,17.84,'111',4.56,coal)
}
function clintonSite({large:m,medium:k,fine:d,p,base}:Site){
 const baseTop=42.29
 // The pale, uninterrupted vertical piers frame dark horizontal spandrels.
 // Every third storey is picked out in limestone. The narrow tip has one
 // broad central light with a smaller, separately framed light on each side.
 for(const [lo,top,n,,poly] of library.slice(0,2)){
  each(m,poly,(f,j)=>{
   const w=f.l,bays=j===0?1:Math.max(3,Math.round(w/2.652)),major=j===1||j===5||j===0
   const tone=major?limestone:0x8a7f72
   if(j===0){
    for(let i=0;i<4;i++){
     const x=[.208,1.434,w-1.434,w-.208][i]
     f.box(x,(lo+top)*.5,.165,i===0||i===3?.611:.285,top-lo,.531,limestone)
    }
   }else{
    for(let i=0;i<=bays;i++){
     const u=w*i/bays
     f.box(u,(lo+top)*.5,.131,.714,top-lo,.53,tone)
    }
   }
   for(let i=0;i<=n;i++){
    const strong=(i+(lo<50?0:2))%3===0||i===n
    const y=lo+i*(top-lo)/n,c=strong?tone:major?0x61554c:0x776d66
    f.trim(y,strong?.166:.078,strong?.651:.757,strong?.474:.153,c)
   }
  })
  each(k,poly,(f,j)=>{
   if(j===0||j===3)return
   const count=Math.max(3,Math.round(f.l/2.652))
   for(let i=0;i<count;i++)for(const dir of [-1,1]){
    const u=(i+.5)*f.l/count+dir*(f.l/count-.72)*.5
    f.box(u,(lo+top)*.5,.17,.088,top-lo,.145,0x554539,'metal')
   }
  })
 }
 coping(m,cTop,150.46,limestone,.581)
 vents(k,library[2][4],150.46,153.64)
 for(const [x,z] of [[-719.88,-530.78],[-715.16,-530.25]])vessel(m,x,z,2.16,150.46,2.59,0x896f5d)
 // Street-level contrast on the Clinton and Cadman sides.
 each(m,p,(f,j)=>{
  const lo=base[2],h=baseTop-lo
  f.trim(baseTop-.36,.114,.942,.465,limestone)
  f.trim(lo+7.15,.091,.79,.406,limestone)
  const n=Math.max(3,Math.round(f.l/(j===0?3.21:3.571)))
  for(let i=0;i<=n;i++){
   const u=i*f.l/n
   f.box(u,lo+h*.5,.195,.771,h,.557,limestone)
   if(j===2)f.box(u+1.15,lo+3.57,.332,.083,7.14,.189,bronze,'metal')
  }
  for(const a of [10.35,13.57])f.trim(lo+a,.107,.592,.382,j===0?limestone:bronze)
 })
 const face=d.face(p[2],p[1]),entry=center(face,-711.27,-563.57)
 for(let i=0;i<5;i++)face.box(2.632+i*1.303,28.9,.45,.094,6.59,.215,bronze,'metal')
 vestibule(face,entry,'1',4.14,bronze,true)
 const lib=d.face(p[3],p[2]),lx=center(lib,-693,-507.36)
 // Tall bronze-framed library portals along Cadman Plaza West.
 for(let i=0;i<16;i++){
  const u=lx-8.28+i*1.262
  const y=lib.h(u)
  lib.box(u,y+3.175,.624,1.225,6.731,.135,0x686b65,'glass')
  lib.box(u-.624,y+3.187,.763,.093,6.789,.233,bronze,'metal')
 }
 lib.box(lx+1.08,base[2]+6.911,.784,20.36,.831,.62,limestone)
 const porch=d.face(lib.xz(lx-4.091,.735),lib.xz(lx+4.08,.735))
 vestibule(porch,4.02,'',6.394,bronze)
 // At the fourth floor the roof returns to a planted terrace.
 const garden=frame(-735.41,-498.84,-.216)
 deckPlanting(k,garden,1.17,1.18,17.26,baseTop)
 deckPlanting(k,garden,1.14,-2.14,16.54,baseTop)
 for(let i=0;i<6;i++)piece(k,garden,6.05+i*3.525,-7.85,2.671,1.976,baseTop+.052,.46,0xb7a693)
}
