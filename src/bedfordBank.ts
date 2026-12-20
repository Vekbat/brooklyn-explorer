/** 173–175 Broadway. The street wall follows OTI BIN 3063558. Z is south.
 * The LiDAR roof shelf, drum, dome and lantern are separate height controls. */
import * as T from 'three'
import {type Block,type HeightField,touch} from './data'
import {Kit,type Front,type Finishes,type XZ} from './kit'

const stone=0xcabca7,cream=0xe0d2bc,trim=0xb6a78f,shadow=0x72695b
const bronze=0x474537,gold=0xc3944b,green=0x344842,iron=0x232927,roof=0x655452
const sides=[-1,1],tau=Math.PI*2
const a:XZ=[1725.72,-2128.53],b:XZ=[1743.80,-2119.56]
const c=Math.cos(Math.atan2(8.97,18.08)),s=Math.sin(Math.atan2(8.97,18.08))
const plan=(x:number,d:number):XZ=>[a[0]+x*c-d*s,a[1]+x*s+d*c]
export const bankBase=(h:HeightField)=>h.at(...plan(10,3))
const big=plan(9.91,-13.35),small=plan(-9.62,-13.38)
export function bankSolids(height:HeightField){
 const g=bankBase(height),out:Block[]=[]
 const add=(bottom:number,top:number,ring:number[],ground=0)=>
  out.push([-72900-out.length,0,g+bottom,g+top,1,0,0,[ring],'',ground])
 function rect(x:number,X:number,d:number,D:number,h:number){
  add(-2,h,[...plan(x,d),...plan(X,d),...plan(X,D),...plan(x,D)],1)
 }
 rect(-18.92,-.04,-3.96,2.35,3.32)
 rect(-12.92,-6.23,-3.96,.36,4.82)
 rect(0,20.18,-.06,2.98,2.65)
 for(const x of [5.84,14.34])rect(x-.72,x+.72,.04,3.1,5.25)
 rect(20.15,20.95,-28.65,2.93,2)
 // The detailed collision layers from wburg_city remain in rows. Add the
 // ridges, upper dome and finial which the uniform roof height misses.
 for(const [p,r,lo,hi] of [
  [small,3.78,21.5,25.8],[big,9.87,21.5,29],[big,9.46,29,32.7],
  [big,8.04,32.7,35.08],[big,6.11,35.08,36.95],[big,4.42,36.95,37.72],
  [big,2.87,37.72,40.1],[big,2.27,40.1,46.32],[big,.86,46.32,49.92]
 ] as [XZ,number,number,number][]){
  const ring=[]
  for(let i=0;i<24;i++)ring.push(p[0]+r*Math.cos(i*tau/24),p[1]+r*Math.sin(i*tau/24))
  add(lo,hi,ring)
 }
 return out
}

// Beams in a vertical plane, depth parallel to its normal. Keep moulding
// thickness constant on arches and on both rakes of the pediment.
function mould(f:Front,x:number,y:number,X:number,Y:number,d:number,h:number,t:number,col:number){
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),f.yaw)
  .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.atan2(Y-y,X-x)))
 f.kit.put('box',...f.at((x+X)/2,(y+Y)/2,d),Math.hypot(X-x,Y-y)+.019,h,t,col,'matte',q)
}
function band(f:Front,x:number,y:number,d:number,r:number,t:number,col:number){
 const n=touch?20:30
 for(let i=0;i<n;i++){
  const a=i*Math.PI/n,b=(i+1)*Math.PI/n
  mould(f,x+r*Math.cos(a),y+r*Math.sin(a),x+r*Math.cos(b),y+r*Math.sin(b),d,t,.17,col)
 }
}
function arch(f:Front,x:number,y:number,r:number,d:number){
 // Shared pattern in all three heads. A dark recessed pane behind the
 // crossed lattice. Its bars are clipped to the curve, not a square sash.
 const n=touch?26:42
 for(let i=0;i<n;i++){
  const offset=-r+2*r*(i+.5)/n,h=Math.sqrt(r*r-offset*offset)
  f.box(x+offset,y+h/2,d,2*r/n+.004,h,.116,0x293536,'glass')
 }
 for(let slope of sides)for(let j=-6;j<=6;j++){
  const t=j*r*.199,q=Math.sqrt(Math.max(0,2*r*r-t*t))
  const low=Math.max(-t,(-t-q)/2),hi=(q-t)/2
  if(hi<=low)continue
  mould(f,x+slope*low,y+t+low,x+slope*hi,y+t+hi,d+.108,.063,.075,cream)
 }
 for(const i of sides){
  const X=x+i*r*.377,h=r*.93
  f.box(X,y+h*.5,d+.16,.202,h,.228,cream)
  f.box(X,y+.142,d+.216,.326,.24,.296,trim)
 }
 band(f,x,y,d+.19,r+.095,.258,shadow)
 band(f,x,y,d+.267,r+.24,.22,cream)
 band(f,x,y,d+.175,r+.435,.14,trim)
 f.box(x,y+r+.271,d+.329,.487,.692,.358,stone)
 f.box(x,y+r+.59,d+.37,.593,.108,.358,cream)
 f.box(x,y,d+.082,r*2+1.3,.211,.38,cream)
}
function portico(f:Front,x:number,g:number,main:boolean,door:boolean){
 const k=f.kit,r=main?3.56:3.22,x1=x-r-1.482,x2=x+r+1.482
 const span=x2-x1+1.84
 f.box(x,g+8.14,.116,span,17.6,.278,trim)
 f.box(x,g+7.82,.282,span-.467,16.67,.129,stone)
 arch(f,x,g+9.12,r,.406)
 for(const s of sides){
  for(const j of [-1,1]){
   const u=(s>0?x2:x1)+j*.51
   f.box(u,g+4.97,.469,.946,8.075,.81,stone)
   f.box(u,g+11.699,.452,.883,5.158,.735,trim)
   for(const dx of [-.315,-.16,0,.16,.315])f.box(u+dx,g+11.577,.826,.068,4.45,.085,cream)
   for(const [e,h,t,col] of [[1.43,.42,1.02,trim],[1.74,.168,1.088,cream],[8.39,.106,1.05,cream],
    [8.67,.412,.995,shadow],[8.952,.156,1.19,trim],[9.081,.112,1.28,cream],
    [13.894,.188,1.013,cream],[14.127,.268,1.105,trim],[14.384,.169,1.185,cream]]){
    f.box(u,g+e,.509,t,h,t,col)
   }
   for(const dx of [-.27,0,.27])k.put('ball',...f.at(u+dx,g+14.096,.993),.278,.272,.169,stone)
  }
  // Dark bronze detail and inset plaques on each side of the doors.
  const X=x+s*2.626
  f.box(X,g+4.687,.384,1.478,5.817,.166,cream)
  f.box(X,g+4.843,.491,1.16,5.315,.118,0xb99879)
  f.tube(x+s*1.675,g+1.74,.602,.345,5.981,cream,'matte','rod')
  f.box(x+s*1.675,g+7.759,.596,.572,.319,.554,trim)
  f.box(x+s*1.675,g+1.818,.59,.572,.302,.554,trim)
 }
 for(const [h,t,d,col] of [[7.996,.174,.737,cream],[8.223,.284,.656,trim],[8.469,.157,.764,cream]]){
  f.box(x,g+h,.385,r*2+.644,t,d,col)
 }
 f.box(x,g+4.684,.441,2.994,6.143,.167,bronze)
 f.box(x,g+6.926,.554,2.842,1.494,.09,0x313131,'glass')
 for(let j=0;j<13;j++)f.box(x-1.34+j*.224,g+6.926,.615,.037,1.517,.067,iron)
 for(let j=0;j<6;j++)f.box(x,g+6.25+j*.245,.609,2.812,.033,.073,bronze)
 for(const s of sides){
  const u=x+s*.666
  f.box(u,g+3.735,.558,1.312,3.93,.124,green,door?'metal':'glass')
  for(const h of [2.44,3.556,4.99]){
   f.box(u,g+h,.634,1.057,1.014,.07,iron)
   f.box(u,g+h,.687,.909,.897,.064,door?green:bronze)
  }
  if(door)f.box(x+s*.106,g+3.428,.758,.055,.687,.083,gold,'metal')
 }
 f.box(x,g+5.976,.651,3.109,.436,.302,cream)
 if(door)k.text(f,x,g+5.978,.816,.924,.371,main?'175':'173','#544635',null,'bold 130px Georgia',14)
 f.box(x,g+14.953,.524,span,1.152,1.11,trim)
 f.box(x,g+14.947,1.064,span-2.39,1.003,.094,cream)
 if(door)k.text(f,x,g+14.956,1.125,span-2.75,.82,'WILLIAMSBURGH SAVINGS BANK','#395c50',null,'bold 112px Georgia',8)
 for(const [h,t,d,col] of [[15.562,.126,1.08,cream],[15.744,.255,1.274,trim],[16.282,.177,1.395,stone],[16.565,.294,1.568,cream],[16.794,.154,1.64,trim]]){
  f.box(x,g+h,d*.5,span+.347,t,d,col)
 }
 for(let i=0;i<24;i++)f.box(x+span*((i+.5)/24-.5),g+16.009,1.174,.281,.34,.404,stone)
 if(main){
  // Horizontal courses and projecting rakes form the triangular pediment.
  const half=span/2+.21
  for(let i=0;i<20;i++)f.box(x,g+16.88+i*.15,.579,2*half*(1-i/20),.15,1.058,stone)
  for(const s of sides){
   const edge=x+s*half
   mould(f,x,g+19.726,edge,g+16.825,1.118,.181,.497,trim)
   mould(f,x,g+19.963,edge,g+17.062,1.239,.215,.657,cream)
   mould(f,x,g+20.118,edge,g+17.217,1.197,.099,.687,shadow)
   for(let j=0;j<14;j++)f.box(x+s*(j+.52)*half/14,g+19.335-j*.207,1.138,.231,.257,.281,cream)
  }
 }
}
function rail(f:Front,g:number,from:number,to:number,d:number){
 const n=Math.round((to-from)/1.26),seg=(to-from)/n
 for(const h of [.27,1.365,1.471])f.box((from+to)/2,g+h,d,to-from,.061,.084,iron,'metal')
 f.box((from+to)/2,g-.936,d,to-from,2.254,.28,trim)
 for(let i=0;i<=n;i++){
  const x=from+i*seg
  f.box(x,g+.901,d,.093,1.617,.109,iron,'metal')
  f.kit.put('ball',...f.at(x,g+1.749,d),.145,.154,.145,bronze)
  if(i===n)break
  for(let j=1;j<6;j++)f.box(x+j*seg/6,g+.835,d,.032,1.157,.043,iron,'metal')
  for(const s of sides)mould(f,x+seg*.5,g+.36,x+seg*(.5+.43*s),g+.854,d,.046,.06,bronze)
  for(const s of sides)mould(f,x+seg*.5,g+1.306,x+seg*(.5+.43*s),g+.854,d,.046,.06,bronze)
 }
}
function steps(f:Front,g:number,x:number,main:boolean){
 const edge=main?2.9:5.66
 for(let j=0;j<9;j++){
  const depth=edge-j*(edge-.94)/9,top=g+.191*(j+1),low=g-.78
  f.box(x,(top+low)/2,depth/2,8.04,top-low,depth,stone)
  f.box(x,top-.052,depth,8.044,.105,.075,cream)
 }
 if(!main){
  for(const u of [x-3.21,x+3.21]){
   f.kit.palette.lanterns.push(f.xz(u,2.67))
   f.tube(u,g,3.94,.134,4.65,green,'metal','rod')
   f.box(u,g+4.22,2.34,.093,.428,3.444,green,'metal')
  }
  f.box(x,g+4.61,2.203,6.684,.113,4.046,green,'metal')
  for(let i=-3;i<=3;i++)f.box(x+i*.907,g+4.716,2.204,.834,.112,3.888,0x4b6c71,'glass')
  return
 }
 for(const u of [x-4.25,x+4.25]){
  f.kit.palette.lanterns.push(f.xz(u,2.12))
  for(const [y,t,w,col] of [[.67,2.56,1.58,trim],[1.71,.364,1.714,cream],[2.065,.297,1.587,stone],[2.31,.162,1.714,cream]]){
   f.box(u,g+y,1.802,w,t,2.55,col)
  }
  f.tube(u,g+2.383,2.12,.808,.108,bronze,'metal','rod')
  f.tube(u,g+2.472,2.12,.416,.65,green,'metal','frustum')
  f.tube(u,g+3.1,2.12,.168,1.86,green,'metal','rod')
  for(const j of [-1,0,1]){
   const y=g+4.67-Math.abs(j)*.38,U=u+j*.45
   mould(f,u,g+3.7,U,y-.18,2.12,.089,.082,green)
   f.tube(U,y-.16,2.12,.177,.18,green,'metal','rod')
   f.kit.put('ball',...f.at(U,y+.153,2.12),.296,.432,.296,0xffdda4,'dusk')
   f.tube(U,y+.346,2.12,.161,.078,green,'metal','rod')
  }
 }
}
function cupolas(f:Front,g:number,details:Front){
 const k=f.kit
 for(const [x,d,r,h,base,count] of [[9.91,-13.35,9.244,9.16,28.66,16],[-9.62,-13.38,3.64,3.28,22.041,12]]){
  const y=g+base
  k.put('dome',...f.at(x,y,d),r*2,h*2,r*2,x>0?roof:0x454746,'metal')
  for(let j=0;j<count;j++){
   const theta=tau*j/count,cos=Math.cos(theta),sin=Math.sin(theta)
   const at=(q:number)=>f.at(x+cos*r*Math.cos(q),y+h*Math.sin(q),d+sin*r*Math.cos(q))
   const n=x>0?12:7
   for(let i=0;i<n;i++)details.kit.beam(at(i*1.47/n),at((i+1)*1.47/n),x>0?.134:.076,x>0?gold:trim,'metal','box')
  }
  if(x<0){
   f.tube(x,y-.507,d,7.43,.561,stone,'matte','disc')
   f.tube(x,y+h-.124,d,.376,.473,bronze,'metal','rod')
   continue
  }
  for(const [e,w,t,col] of [[21.15,18.81,7.53,stone],[22.59,19.153,.41,trim],[23.04,19.34,.18,cream],[27.37,19.154,.177,trim],[28.02,19.278,.26,trim],[28.27,19.64,.377,cream],[28.61,19.281,.128,gold]]){
   f.tube(x,g+e,d,w,t,col,'matte','disc')
  }
  for(let i=0;i<16;i++){
   const a=i*tau/16,dx=Math.cos(a),dz=Math.sin(a)
   const tangent=(u:number,v:number):XZ=>f.xz(x+dx*u+dz*v,d+dz*u-dx*v)
   const v=details.kit.face(tangent(0,0),tangent(1,0))
   // Disc axes turn towards the street to form the ring of clerestory oculi.
   const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),v.yaw)
    .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2))
   for(const [r,D,col] of [[2.53,9.391,trim],[2.337,9.465,cream],[1.994,9.522,green]]){
    details.kit.put('tube',...v.at(0,g+25.192,D),r*.872,.136,r,col,col===green?'glass':'matte',q)
   }
   v.box(1.84,g+25.487,9.231,.354,4.925,.398,cream)
   v.box(1.84,g+27.671,9.257,.535,.299,.525,trim)
  }
  for(const [e,w,h,col] of [[37.27,4.56,.487,bronze],[37.7,5.17,.286,gold],[37.96,5.49,.333,bronze],[38.28,4.9,.357,stone],[38.62,3.49,5.2,shadow],[43.68,4.21,.418,cream],[44.103,4.48,.144,gold]]){
   f.tube(x,g+e,d,w,h,col,'matte','tube')
  }
  for(let i=0;i<24;i++){
   const a=tau*i/24
   details.tube(x+Math.cos(a)*2.482,g+38.338,d+Math.sin(a)*2.482,.089,1.129,bronze,'metal','rod')
  }
  f.tube(x,g+39.422,d,5.116,.113,bronze,'metal','tube')
  for(let i=0;i<8;i++){
   const a=tau*i/8
   f.tube(x+Math.cos(a)*1.796,g+38.62,d+Math.sin(a)*1.796,.439,5.188,cream,'matte','rod')
  }
  k.put('dome',...f.at(x,g+44.236,d),4.278,4.143,4.278,trim,'metal')
  f.tube(x,g+46.221,d,.755,.561,gold,'metal','frustum')
  f.tube(x,g+46.752,d,.104,3.115,gold,'metal','rod')
  k.put('ball',...f.at(x,g+47.3,d),.649,.711,.649,gold,'metal')
  f.box(x,g+48.771,d,2.334,.096,.119,gold,'metal')
  f.box(x+.805,g+48.883,d,.746,.534,.091,gold,'metal')
 }
}

export function bank(materials:Finishes,height:HeightField){
 const k=new Kit(materials,height),detail=new Kit(materials,height),g=bankBase(height)
 const f=k.face(a,b),front=detail.face(a,b)
 const annex=detail.face(plan(-18.93,-3.94),plan(0,-3.94))
 const side=detail.face(plan(20.18,0),plan(20.18,-28.87))
 // Distinct rectangular wings with the small step at the back of the site.
 for(const [x,z,w,d] of [[10.09,-13.55,20.18,27.10],[10.615,-27.985,19.13,1.77],[-9.465,-15.52,18.93,23.16]]){
  f.box(x,g+6.814,z,w,19.628,d,stone)
  f.box(x,g+16.646,z,w+.014,.071,d+.016,0x9e9a8c)
 }
 // The high roof and its frieze are recessed behind the lower cornice.
 for(const [x,d,w,l] of [[10.09,-14.15,18.92,24.69],[-9.063,-15.5,19.39,20.49]]){
  f.box(x,g+19.176,d,w,5.16,l,stone)
  f.box(x,g+21.79,d,w+.35,.305,l+.35,cream)
  f.box(x,g+21.962,d,w-.116,.033,l-.116,0x908c80)
  for(const wall of [detail.face(plan(x-w/2,d+l/2),plan(x+w/2,d+l/2)),
    detail.face(plan(x+w/2,d+l/2),plan(x+w/2,d-l/2))]){
   for(const e of [17.1,20.918,21.192])wall.trim(g+e,.083,.134,.172,trim)
   wall.trim(g+21.454,.143,.21,.305,cream)
   for(const u of [.49,wall.l-.49])wall.box(u,g+19.086,.054,.774,4.442,.239,cream)
   for(const u of [2.25,wall.l*.5,wall.l-2.25]){
    const A=wall.at(u,g+19.338,.07)
    detail.beam(A,wall.at(u,g+19.338,.186),.998,trim,'matte','rod')
    detail.beam(A,wall.at(u,g+19.338,.252),.774,cream,'matte','rod')
   }
  }
 }
 for(const wall of [front,annex,side,detail.face(plan(-18.93,-27.1),plan(-18.93,-3.94)),
  detail.face(plan(20.18,-28.87),plan(1.05,-28.87)),detail.face(plan(1.05,-27.1),plan(-18.93,-27.1))]){
  for(const [e,t,d,col] of [[.715,1.459,.346,trim],[1.48,.178,.531,cream],[1.721,.204,.458,trim],[15.74,.2,.416,trim],[16.11,.326,.577,cream],[16.42,.251,.794,trim],[16.602,.146,.862,cream]]){
   wall.trim(g+e,d*.5,t,d,col)
  }
  if(wall===front||wall===side||wall===annex){
   // Slightly varied horizontal joints in the ashlar between the piers.
   for(let j=0;j<17;j++)wall.trim(g+1.865+j*.791,.009,.023,.027,0xa99883)
  }
  for(const u of [.463,wall.l-.463])for(let i=0;i<17;i++){
   wall.box(u,g+2.262+i*.791,.127,i%2?.82:1.109,.733,.341,i%2?stone:trim)
  }
  for(let j=0;j<wall.l/.513;j++)wall.box(.227+j*.513,g+15.935,.461,.251,.277,.281,shadow)
  if(wall===side)for(const u of [3.322,wall.l-3.322])for(const y of [5.41,11.932]){
   wall.box(u,g+y,.109,2.147,4.35,.263,trim)
   wall.box(u,g+y,.253,1.556,3.759,.168,iron,'glass')
   wall.box(u,g+y,.388,.108,3.81,.164,green)
   for(const h of [-1.986,1.986])wall.box(u,g+y+h,.249,2.319,.225,.542,cream)
  }
 }
 portico(front,10.09,g,true,true)
 portico(annex,9.465,g,false,true)
 portico(side,14.435,g,false,false)
 steps(front,g,10.09,true);steps(annex,g,9.465,false)
 rail(front,g,-18.87,-13.49,2.21);rail(front,g,-5.38,5.01,2.21)
 rail(front,g,15.188,20.89,2.21);rail(side,g,-2.21,28.79,.71)
 cupolas(f,g,front)
 const lod=new T.LOD()
 lod.position.set(big[0],g+18,big[1])
 const ornaments=detail.flush('175 Broadway · carved façades')
 ornaments.position.copy(lod.position).negate()
 lod.addLevel(ornaments,0);lod.addLevel(new T.Group(),touch?208:320,.08)
 k.group.add(lod)
 return k.flush('Williamsburgh Savings Bank')
}
