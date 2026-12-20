/** Fleet Street public façade and sheltered entry at 7 DeKalb.
 * Approximate dimensions anchored to BIN 3397861 and the city address point.
 * Public visual reference linked in docs/SOURCES.md. No unit or interior geometry.
 */
import * as T from 'three'
import {FleetGlass} from './fleetglass'
import {Front,random,type V,type XZ} from './kit'
import {type HeightField,type Block} from './data'

// Metres along the City Point wall and out onto Fleet Street.
const address=19.53
const axisX=.5283520136334723,axisZ=-.8490254116865142
const at=(u:number,d:number):XZ=>[4.48+u*axisX-d*axisZ,69.12+u*axisZ+d*axisX]
const glassBays=[[address-9.72,address-3.675,3],[address+2.54,address+8.9,4]]
export function fleetSolids(terrain:HeightField):Block[]{
 const h=terrain.at(...at(address,1))-.025
 const out:Block[]=[]
 const add=(ring:number[],bottom:number,top:number,onGround=true)=>{
  out.push([3397861,5,h+bottom,h+top,1,0,0,[ring],'',onGround?1:0])
 }
 const volume=(a:number,b:number,inner:number,outer:number,lo:number,hi:number)=>{
  add([...at(a,inner),...at(b,inner),...at(b,outer),...at(a,outer)],lo,hi,lo<=0)
 }
 volume(29.25,47.411,-.13,.583,-.41,9.1)
 volume(address-10.1,address+9.8,-.125,.521,-.38,4.68)
 // Keep the eye outside the planting troughs without blocking the ray
 // over the suspended canopy. Flight can pass beneath or above that roof.
 for(const [a,b] of glassBays)volume(a,b,.41,1.074,-.33,1.75)
 const ring:number[]=[]
 for(let j=0;j<28;j++){
  const a=j*Math.PI/14
  ring.push(...at(address+.25+1.156*Math.cos(a),.555+1.156*Math.sin(a)))
 }
 add(ring,-.31,2.74)
 volume(address-2.15,address+9.06,.358,3.514,4.379,4.793)
 for(const [u,d] of treeSlots){
  // Negative IDs are transparent to building identification.
  const corners=[...at(u-.09,d-.09),...at(u+.09,d-.09),...at(u+.09,d+.09),...at(u-.09,d+.09)]
  out.push([-10980-out.length,0,h-.4,h+3.5,1,0,0,[corners],'',1])
 }
 return out
}

// Each clipped evergreen has a shaded core and its own small folded leaves.
// The shared fine mesh loads once and uses the same distance cut as other shrubs.
function boxwood(f:Front,h:number){
 const r=random(31438),verts:number[]=[]
 const triangle=(a:V,b:V,c:V)=>verts.push(...a,...b,...c,...b,...a,...c)
 for(let i=0;i<528;i++){
  const a=i*2.399963+(r()-.5)*.47,t=r()*1.53-.53
  const d=Math.sqrt(1-t*t),s=Math.sin(a),c=Math.cos(a)
  const main=(.88+r()*.16)*.5,bend=r()*.135+.016,width=r()*.031+.029
  const p=(l:number,w:number,m=0):V=>[s*(d*main+l)+c*w,t*main+Math.sin(l*8.)*bend+m,c*(d*main+l)-s*w]
  const tail=p(-.05,0),tip=p(.05+r()*.052,0,-.013),mid=p(.018,0,.014)
  for(const sign of [-1,1]){
   const edge=p(.022,width*sign)
   triangle(edge,tail,mid);triangle(edge,mid,tip)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(2*verts.length/3),2))
 geo.computeVertexNormals()
 const list:V[]=[]
 for(const [a,b] of glassBays){
  const number=Math.round((b-a)/.556)
  for(let i=0;i<number;i++){
   const u=a+(i+.5)*(b-a)/number
   list.push(f.at(u,h+.947+r()*.043,.659+r()*.044))
  }
 }
 const k=f.kit
 const mesh=new T.InstancedMesh(geo,k.palette.get('foliage'),list.length)
 const col=new T.Color()
 list.forEach((p,i)=>{
  const w=.616+r()*.067,t=.311+r()*.098,d=.51+r()*.063,yaw=r()*6.283
  k.put('ball',...p,w*.883,t*.814,d*.854,0x455325,'foliage',yaw)
  const m=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,t,d))
  m.setPosition(...p)
  mesh.setMatrixAt(i,m)
  mesh.setColorAt(i,col.setHex([0x769832,0x728f35,0x76983a,0x6b8c31,0x638638][i%5],T.NoColorSpace))
 })
 mesh.name='Boxwood on Fleet'
 mesh.computeBoundingSphere();k.palette.sprays.push(mesh)
 k.group.add(mesh)
}

// Thin separated strokes seen in the publicly photographed address lettering.
function lettering(f:Front,x:number,h:number){
 const k=f.kit
 const edge=(a:number,b:number,c:number,d:number)=>k.beam(f.at(x+a,h+b,.403),f.at(x+c,h+d,.403),.008,0x142b28,'matte','box',.009)
 const curve=(cx:number,cy:number,w:number,r:number)=>{
  for(let j=0;j<16;j++){
   const t=-Math.PI/2+j*Math.PI/16,t2=t+Math.PI/16
   edge(cx+w*Math.cos(t),cy+r*Math.sin(t),cx+w*Math.cos(t2),cy+r*Math.sin(t2))
  }
 }
 for(const a of [0,.308,.559,1.024,1.232])edge(a,0,a,.199)
 curve(.04,.1,.174,.1)
 for(const v of [0,.102,.199])edge(.338,v,v===.102?.433:.481,v)
 edge(.581,.032,.711,.199);edge(.656,.088,.735,0)
 edge(.735,0,.854,.195);edge(.854,.195,.963,0);edge(.776,.064,.928,.064)
 edge(1.059,0,1.181,0)
 for(const y of [0,.101,.199])edge(1.259,y,1.335,y)
 curve(1.335,.149,.085,.05);curve(1.335,.05,.087,.05)
 edge(.628,.399,.903,.399);edge(.903,.399,.721,.145)
}

function planter(f:Front,x:number,h:number,width:number){
 const r=random(Math.floor(x*641))
 f.box(x,h+.089,.63,width-.161,.443,.574,0x736956)
 f.box(x,h+.574,.656,width,.556,.776,0xb9b8b1)
 f.box(x,h+.85,.664,width+.042,.066,.81,0xcecec6)
 f.box(x,h+.882,.66,width-.15,.63*.052,.69,0x33291f)
 for(let i=1;i<Math.round(width/1.52);i++)f.box(x-width*.5+1.52*i,h+.565,1.049,.008,.567,.014,0x55504a)
 f.box(x,h+.311,.656,width+.008,.021,.786,0x908578,'metal')
 f.box(x,h+.225,.905,width-.174,.014,.049,0x50483d)
 for(let i=0;i<width*.96;i++){
  const v=x+(r()-.5)*(width-.08),n=.027+r()*.047
  f.box(v,h+.841,1.061,.025+r()*.057,n,.012,0xbdbcb1)
 }
}
function revolving(f:Front,x:number,y:number,glass:FleetGlass){
 const stainless=0x666865,iron=0x373736,k=f.kit,z=.555,radius=1.128
 f.tube(x,y+.032,z,2*radius,.05,0x25272a,'matte','disc')
 f.tube(x,y+2.503,z,2.339,.226,stainless,'metal','disc')
 f.tube(x,y+2.478,z,2.305,.025,iron,'metal','disc')
 f.tube(x,y+.061,z,.102,2.44,stainless,'metal','tube')
 const pt=(a:number,dy:number,r=radius)=>f.at(x+r*Math.cos(a),y+dy,z+r*Math.sin(a))
 for(const a of [.425,Math.PI/2+.425,Math.PI+.425,Math.PI*1.5+.425]){
  const b=pt(a,0,radius-.09),g=k.face(f.xz(x,z),[b[0],b[2]])
  glass.pane(g,.039,g.l-.039,y+.12,y+2.45,0,2)
  for(const h of [.14,2.435])g.trim(y+h,0,.071,.052,iron,'metal')
  g.box(g.l-.03,y+1.28,0,.06,2.39,.071,iron,'metal')
  g.trim(y+1.05,.066,.051,.037,stainless,'metal')
 }
 for(const dir of [0,Math.PI]){
  let last:V|undefined
  for(let j=0;j<=16;j++){
   const a=dir+(j/16-.5)*1.875
   const p=pt(a,0);{
    if(last){
     const v=k.face([last[0],last[2]],[p[0],p[2]])
     if(j!==0){
      glass.pane(v,0,v.l,y+.079,y+2.445,0,2,f.xz(x,z))
      v.trim(y+.154,0,.132,.052,stainless,'metal')
      v.trim(y+1.501,0,.013,.037,0x818884)
     }
    }
    if(j===0||j===16)k.beam(pt(a,.06),pt(a,2.48),.072,stainless,'metal','tube')
    last=p
   }
  }
 }
}
export function fleetEntry(f:Front){
 const k=f.kit,x=address,h=f.h(x,1)-.025
 const glass=new FleetGlass(f,x,h)
 const frame=0x393b3d,alum=0x888a87,light=0xb2b8b7
 // Entry glass and a band of satin-finish privacy panels on the public frontage.
 const left=x-10.1,right=x+9.8
 f.box((left+right)/2,h+2.347,.239,right-left,4.72,.2,0x24373c,'glass')
 for(const [u,w] of [[left+.16,.32],[x-2.877,1.58],[x+2.45,.189],[right-.47,.94]]){
  f.box(u,h+2.382,.44,w,4.79,.229,0x676b70,'metal')
  for(const k of [-1,1])f.box(u+k*(w*.5-.031),h+2.386,.571,.039,4.82,.038,frame,'metal')
 }
 for(const [a,b,n] of glassBays){
  const w=(b-a)/n
  for(let j=0;j<n;j++){
   const u=a+w*(j+.5)
   glass.pane(f,u-w/2+.026,u+w/2-.016,h+.643,h+4.45,.389,0)
   f.box(u,h+3.626,.411,w-.08,.071,.097,0x41474a,'metal')
   f.box(u,h+3.668,.456,w-.08,.011,.018,0xa1a8a8,'metal')
   f.box(a+w*j,h+2.316,.45,.08,4.56,.141,frame,'metal')
   f.box(a+w*j+.034,h+2.332,.527,.018,4.577,.018,light,'metal')
  }
  for(const [y,hei] of [[.65,.19],[4.37,.19]])f.box((a+b)/2,h+y,.416,b-a,hei,.093,frame,'metal')
  planter(f,(a+b)/2,h,b-a-.035)
 }
 boxwood(f,h)
 lettering(f,x-5.399,h+2.087)
 for(const sign of [-1,1]){
  const u=x-2.87+sign*.415
  f.box(u,h+2.38,.559,.768,4.768,.053,sign<0?0x85838a:0x716e6b,'metal')
  f.box(u+sign*.359,h+2.388,.589,.019,4.735,.016,0x979698,'metal')
 }
 f.box(x-2.88,h+2.388,.569,.096,4.735,.025,0x373838)
 // Pairs of vertical bolts, shallow reveals and door thresholds.
 glass.pane(f,x-2.043,x+2.433,h+.06,h+4.368,.385,1)
 // The ground shader follows the grade through this threshold.
 f.box(x,h+2.973,.368,4.621,.101,.192,alum,'metal')
 for(const u of [-2.002,-.842,1.343,2.354]){
  f.box(x+u,h+1.518,.434,.102,2.975,.11,alum,'metal')
  f.box(x+u,h+3.747,.397,.08,1.51,.08,frame,'metal')
 }
 for(const u of [-1.433,1.898]){
  f.box(x+u,h+1.033,.532,.752,.032,.036,alum,'metal')
  f.box(x+u,h+2.711,.46,.982,.067,.087,frame,'metal')
 }
 for(const u of [-.788,1.282]){
  f.box(x+u,h+1.51,.486,.141,2.968,.104,0x696765,'metal')
  f.box(x+u-.049,h+1.51,.544,.014,2.962,.013,light,'metal')
 }
 for(const u of [-1.91,2.21])f.box(x+u,h+1.16,.546,.047,.621,.093,0xa29887,'metal')
 revolving(f,x+.25,h,glass)
 glass.add()
 alongFleet(f)
 // Laminated translucent canopy with a dark, square-edged fascia and tie-rods.
 const a=x-2.08,b=right-.82,u=(a+b)/2,w=b-a,y=h+4.57
 f.box(u,y,1.95,w,.107,2.998,0xa5b1af,'glass')
 f.box(u,y-.081,1.983,w-.12,.034,2.94,0x778585)
 f.box(u,y-.213,.525,w,.08,.071,0x575553,'metal')
 for(const t of [.539,3.437]){
  f.box(u,y+.042,t,w+.16,.274,.134,frame,'metal')
  f.box(u,y+.16,t,w+.17,.037,.145,0x8c8e90,'metal')
  f.box(u,y-.127,t,w+.07,.056,.136,0x151818,'metal')
 }
 for(let j=0;j<=9;j++){
  const q=a+w*j/9
  f.box(q,y,1.947,.096,.298,3.032,frame,'metal')
  f.box(q,y-.157,1.947,.072,.016,2.99,alum,'metal')
  for(const e of [.654,1.183,2.729,3.273]){
   for(const side of [-1,1]){
    f.tube(q+side*.117,y-.196,e,.063,.036,0x63615a,'metal','tube')
    f.tube(q+side*.117,y-.204,e,.044,.017,0xb0aca1,'metal','rod')
   }
  }
  for(const e of [.668,3.202])f.box(q,y+.13,e,.156,.074,.12,alum,'metal')
  f.tube(q,y-.297,.549,.093,.054,0x62625f,'metal','tube')
  f.tube(q,y-.307,.549,.073,.012,0xc4af86,'lit','tube')
  if(j%3===0)k.beam(f.at(q,y+.14,3.429),f.at(q,y+1.55,.11),.043,light,'metal','rod')
  for(const d of [1.1,2.85])f.box(q,y-.157,d,.172,.066,.139,0x656667,'metal')
  if(j===9)continue
  const tone=[0x959c9b,0x808b8d,0xabb2ad,0x989f9d,0x8e999b,0x9eaaab,0xa3abaa,0x969f9c,0x929f9e][j]
  // Daylight diffuses through the panels. Only the recessed lamps emit.
  f.box(q+w/18,y-.124,1.972,w/9-.063,.052,2.886,tone)
  for(const d of [1.1,2.85]){
   f.box(q+w/18,y-.155,d,w/9-.059,.016,.145,0x7a8484,'metal')
   f.box(q+w/18,y-.167,d,w/9-.045,.014,.062,0x6a7070,'metal')
  }
 }
}

// The public entry photograph shows rectangular tree cuts and pale service
// bays farther along the frontage. Their spacing and winter form are estimates.
const treeSlots=[[21.86,4.31],[26.21,4.26]]
// Keep the space between the revolving door and the tree cuts open.
export function fleetApproach(x:number,z:number){
 if(x<11||x>24||z<45||z>66)return false
 const u=(x-4.48)*axisX+(z-69.12)*axisZ,d=-(x-4.48)*axisZ+(z-69.12)*axisX
 return (u>9.5&&u<25&&d>=0&&d<5.98)
}
export function fleetTrees():import('./trees').Tree[]{
 return treeSlots.map(([u,d],i)=>[...at(u,d),3.4+i*.5,0,1,6513+i*8])
}
function alongFleet(f:Front){
 // The zinc panels directly above the entrance return between the two frames.
 const h=f.h(27)
 for(let i=0;i<25;i++){
  const x=17.355+i*.478
  f.box(x,h+7.22,.297,.474,5.35,.16,0x858a8b,'metal')
  f.box(x-.221,h+7.196,.393,.024,5.384,.039,0xb9b8af,'metal')
 }
 // Pale ribs, recessed service doors, shallow reveals and louvres.
 const l=29.267,w=18.144,m=l+w/2,b=f.h(m,.42)
 f.box(m,b+2.351,.182,w,5.394,.268,0x837c72)
 for(let j=0;j<72;j++){
  const x=l+(j+.5)*w/72
  f.box(x,b+2.04,.328,.243,4.413,.061,[0xc9c3b8,0xcec7bc,0xc6bfb5,0xc9c6bc][j%4])
  f.box(x-.11,b+2.059,.365,.021,4.46,.028,0xa6a29b)
 }
 for(let j=0;j<6;j++){
  const x=l+3.024*(j+.5)
  f.box(x,b+6.418,.29,2.994,5.12,.177,0x585b5b,'metal')
  for(const side of [-1,1])f.box(x+side*1.493,b+6.418,.426,.048,5.141,.131,0xc6c6be,'metal')
 }
 for(let j=0;j<48;j++)f.box(m,b+3.965+j*.104,.467,w,.059,.163,0x92938d,'metal')
 f.box(m,b+3.839,.439,w,.148,.316,0x515658,'metal')
 f.box(m,b+4.018,.611,w,.033,.049,0xa3a59f,'metal')
 f.box(m,b+.18,.407,w,.421,.111,0xa4a197)
 for(const [x,span] of [[30.51,1.54],[33.285,1.36],[44.85,2.41]]){
  f.box(x,b+1.306,.459,span,2.812,.162,0x404041,'metal')
  for(const sign of [-1,1]){
   f.box(x+sign*span*.24,b+1.286,.548,span*.454,2.63,.037,0x777572,'metal')
   f.box(x+sign*.127,b+1.242,.609,.039,.254,.038,0xbdbdb6,'metal')
  }
  for(let j=0;j<7;j++)f.box(x,b+2.927+.072*j,.467,span-.087,.04,.068,0x857c71,'metal')
  f.box(x,b+2.785,.53,span+.21,.086,.321,0x383835,'metal')
 }
}
