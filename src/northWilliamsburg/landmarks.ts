import * as T from 'three'
import {type Block,type HeightField} from '../data'
import {Kit,type XZ,type V,type Front} from '../kit'
import {type Scene,type Add,batch,frame,rect,sides,steel,cream} from './layout'
import {Skin} from './skin'

const hotel=3329918,house=3061641,church=3071205
export const bins=new Set([hotel,house,church])
const wytheBase=(h:HeightField)=>h.at(2105,-3429)
const churchBase=(h:HeightField)=>h.at(3276,-1792)
const parkBase=(h:HeightField)=>h.at(1915,-3418)

// Retain ground footprints and row indices. Roof setbacks and spires get
// separate flight volumes in the same frame as the visible upper storeys.
export function adjust(rows:Block[],h:HeightField){
 for(const row of rows)if(row[9]){
  if(row[0]===church)row[3]=churchBase(h)+16.5
  if(row[0]===hotel)row[3]=wytheBase(h)+23.54
  if(row[0]===house)row[3]=parkBase(h)+6.6
 }
}
function shell(k:Kit,row:Block,wall:number,cap:number,elevation?:(x:number,z:number)=>number){
 const r=row[7][0],ring:XZ[]=[],skin=new Skin()
 for(let j=0;j<r.length;j+=2)ring.push([r[j],r[j+1]])
 const top=ring.map<V>(([x,z])=>[x,elevation?.(x,z)??row[3],z])
 const base=row[2]-3.4
 for(const [i,[x,z]] of ring.entries()){
  const j=(i+1)%ring.length
  skin.quad([x,base,z],[ring[j][0],base,ring[j][1]],top[j],top[i],wall)
 }
 for(const [i,j,l] of T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[]))
  skin.triangle(top[i],top[j],top[l],cap)
 skin.finish(k,'NYC footprint · '+row[0])
}
function gate(k:Kit,add?:Add,scene?:Scene){
 const f=frame(k,1834.8,-3331,.63,-.776),y=f.h(0)
 const rise=(u:number)=>y+6.02-.041*u*u
 for(const s of sides){
  add?.(rect(f,s*7.86,0,.89,.91),f.h(s*7.86)-.6,rise(7.86)+1.04,true)
  if(!scene)continue
  f.box(s*7.86,y+1.43,0,.56,4.61,.52,steel)
  f.box(s*7.86,y+.14,0,.86,1.11,.87,0x9b9385)
  for(const d of [-.28,.28])f.box(s*7.86,y+1.9,d,.67,3.18,.055,0x597775)
 }
 const petals=[0xe54e7e,0xfeaa3c,0xad5bc9,0xe96434,0x4eabb2,0xedbd43]
 for(let i=-8;i<8;i++){
  const a=i*.98,b=a+.98,mid=(a+b)/2
  add?.(rect(f,mid,0,1.08,1.07),Math.min(rise(a),rise(b))-.14,rise(mid)+1.34)
  if(!scene)continue
  for(const d of [-.22,.22])for(const dt of [0,.74])
   k.beam(f.at(a,rise(a)+dt,d),f.at(b,rise(b)+dt,d),.119,steel,'matte','box')
  for(const u of [a,b])f.box(u,rise(u)+.32,0,.082,.79,.5,steel)
  const h=rise(mid)+.62+(i%2)*.14
  for(let j=0;j<7;j++){
   const t=j*2*Math.PI/7+mid
   const quat=new T.Quaternion().setFromEuler(new T.Euler(0,f.yaw,t,'YXZ'))
   k.put('ball',...f.at(mid+.35*Math.cos(t),h+.35*Math.sin(t),.305),.64,.313,.167,petals[(i+12)%6],'matte',quat)
  }
  k.put('ball',...f.at(mid,h,.418),.382,.382,.18,0xf7c958)
 }
 if(scene){
  f.box(0,y+5.44,.051,5.56,.782,.27,steel)
  k.text(f,0,y+5.44,.21,5.27,.665,'PAY IT NO MIND','#f4dfb4',null,'bold 122px Arial',4)
  batch(scene.root,k,'Kent and N 8th · floral gateway',358)
 }
}

function fieldHouse(k:Kit,row:Block|undefined,add?:Add,scene?:Scene){
 const fine=scene?.kit()??k,f=fine.face([1900.63,-3399.31],[1930.66,-3436.21]),y=parkBase(k.terrain)
 add?.(rect(f,f.l/2,-4.14,f.l,8.38),y+5.9,y+10.67)
 if(!scene||!row)return
 const slope=(d:number)=>y+6.6+d*.133
 shell(k,row,0x887f70,0x76824f,(x,z)=>slope((z-f.a[1])*f.dx-(x-f.a[0])*f.dz))
 // Zinc piers and strip glazing face Kent. The array is open underneath.
 for(let i=0;i<16;i++){
  const u=(i+.5)*f.l/16
  f.box(u,y+2.37,.054,2.785,5.62,.146,0x2e535a,'glass')
  for(const d of [-.65,.65])f.box(u+d,y+2.41,.154,.048,5.54,.08,steel)
  f.box(u-1.4,y+2.58,.19,.19,6.73,.38,0x888c80)
  if(i%2===0){
   f.box(u,y+5.9,.35,1.81,.081,.34,0xffe3a7,'dusk')
   if(i!==0&&i!==14)for(const d of [-1,-7.4])f.box(u,y+7.92,d,.197,4.34,.21,steel)
   f.box(u,y+9.95,-4.14,.177,.28,8.27,steel)
  }
 }
 for(const h of [3.21,5.14,6.49])f.trim(y+h,.14,.202,.38,0x515753)
 // Recessed double doors and a park identifier mark the public bay.
 const door=7.5*f.l/16
 f.box(door,y+1.36,.21,2.94,3.44,.16,steel)
 for(const side of sides){
  f.box(door+side*.686,y+1.48,.311,1.26,2.92,.07,0x354c48,'glass')
  f.box(door+side*.148,y+1.19,.39,.055,.74,.08,cream)
 }
 f.box(door,y+3.904,.234,8.78,.985,.4,0x23473e)
 fine.text(f,door,y+3.904,.479,8.44,.79,'BUSHWICK INLET PARK','#f4f3e1',null,'bold 109px Arial',3)
 // The canopy, corner posts and pitched roof still read from the river.
 const mass=k.face(f.a,f.b)
 mass.box(f.l/2,y+10.17,-4.14,f.l,.21,8.22,0x455468)
 for(const u of [f.l/32,f.l*29/32])for(const d of [-1,-7.4])mass.box(u,y+7.92,d,.197,4.34,.21,steel)
 for(let i=0;i<28;i++)for(let j=0;j<5;j++)
  f.box((i+.5)*f.l/28,y+10.31,-.89-j*1.62,f.l/28-.052,.119,1.55,0x233954)
 // The switchback path follows the same pitched green roof at every turn.
 const line=[[1,-9],[38,-9],[5,-19],[42,-21],[8,-30],[40,-34],[10,-40]]
 for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[c,d]=line[i]
  const [x,z]=f.xz(a,b),[X,Z]=f.xz(c,d)
  const yaw=Math.atan2(z-Z,X-x),pitch=Math.atan2(slope(d)-slope(b),Math.hypot(X-x,Z-z))
  fine.put('box',...f.at((a+c)/2,slope((b+d)/2)+.079,(b+d)/2),Math.hypot(X-x,Z-z,slope(d)-slope(b)),.176,1.51,0xcfc6ad,'matte',new T.Quaternion().setFromEuler(new T.Euler(0,yaw,pitch,'YXZ')))
 }
 batch(scene.root,k,'Bushwick Inlet · field house and photovoltaic canopy')
 batch(scene.root,fine,'Bushwick Inlet · solar array, glazing and path',284)
}
function wythe(k:Kit,row:Block|undefined,add?:Add,scene?:Scene){
 const f=k.face([2106.66,-3428.77],[2124.38,-3450.59]),y=wytheBase(k.terrain)
 const annex=k.face([2086.77,-3442.37],[2103.73,-3428.6])
 add?.(rect(f,15,-12.71,25.6,14.52),y+23.4,y+34.67)
 add?.(rect(f,15,-10.59,25.6,10.29),y+34.53,y+38.36)
 add?.(rect(frame(k,2105.31,-3428.14,.997,-.065),0,0,1.76,.68),y+5.78,y+22.61)
 if(!scene||!row)return
 shell(k,row,0x945540,0x76685d)
 const fine=scene.kit(),facade=scene.kit(),upper=facade.face(f.a,f.b)
 for(const base of [f,annex,k.face([2105.88,-3465.91],[2086.77,-3442.37])]){
  const front=facade.face(base.a,base.b),face=fine.face(front.a,front.b),count=Math.round(face.l/3.39),step=face.l/count
  for(const h of [4.43,22.93,23.45])front.trim(y+h,.085,.177,.335,0x583a31)
  for(let i=0;i<count;i++){
   const u=step*(i+.5),w=step*.705
   front.box(u-step*.464,y+11.38,.072,.27,23.58,.223,0xa1664d)
   for(let j=0;j<6;j++){
    const h=y+(j?5.04+3.65*(j-1):.11),l=j?2.61:3.42
    front.box(u,h+l*.5,.078,w,l,.131,0x243139,'glass')
    face.box(u,h-.04,.13,w+.26,.133,.31,0xb5987a)
    for(const s of [-1,0,1])face.box(u+s*w*.25,h+l/2,.161,.046,l,.054,0x232628)
    for(const a of [.35,.7])face.box(u,h+l*a,.161,w,.051,.055,0x232628)
    for(let n=-3;n<=3;n++){
     const du=n*w/7
     face.box(u+du,h+l+.06+.174*(1-(du*2/w)**2),.121,w/7-.01,.23,.217,0xb26a4a)
    }
   }
   if(i%2===0)face.box(u,y+3.93,.23,.68,.087,.26,0xffde9c,'dusk')
  }
 }
 // The first-return raster resolves a rear terrace one level below
 // the main rooftop. Carry the gridded glass around the end returns.
 for(let i=0;i<4;i++){
  const center=i===3?-10.59:-12.71,depth=i===3?10.19:14.43
  const level=y+23.54+i*3.68
  f.box(15,level+1.83,center,25.39,3.62,depth,0x315768,'glass')
  for(const s of sides){
   for(let j=0;j<19;j++)upper.box(2.3+j*25.4/18,level+1.83,center+s*depth/2,.087,3.68,.142,steel)
   for(let j=0;j<10;j++)upper.box(15+s*12.73,level+1.83,center+(j/9-.5)*depth,.13,3.68,.122,steel)
  }
  f.box(15,level+3.65,center,25.61,.139,depth+.081,steel)
 }
 // Projecting split-face corner blade. The steel cradle reads from below.
 const blade=frame(fine,2105.31,-3428.14,.997,-.065)
 for(const h of [6.66,14.39,21.9])blade.box(0,y+h,-.85,.3,.22,1.64,steel)
 for(const s of sides)blade.box(s*.77,y+14.16,0,.101,16.28,.48,0x382f29)
 blade.box(0,y+14.16,0,1.47,16.28,.28,0x632e26)
 // Bent luminous tubing on stand-offs, in the existing matte draw.
 const letters=[
  [[-1,-1,-1,1],[1,-1,1,1],[-1,0,1,0]],
  [[-.58,1,.58,1],[.58,1,1,.71],[1,.71,1,-.71],[1,-.71,.58,-1],
   [.58,-1,-.58,-1],[-.58,-1,-1,-.71],[-1,-.71,-1,.71],[-1,.71,-.58,1]],
  [[-1,1,1,1],[0,1,0,-1]],
  [[-1,-1,-1,1],[-1,1,1,1],[-1,0,.82,0],[-1,-1,1,-1]],
  [[-1,1,-1,-1],[-1,-1,1,-1]]
 ]
 for(const [i,strokes] of letters.entries()){
  const h=y+20.56-i*3.19
  for(const [a,b,c,d] of strokes)
   fine.beam(blade.at(.46*a,h+b*1.015,.235),blade.at(.46*c,h+d*1.015,.235),.152,0xffcf90,'dusk','box')
  blade.box(0,h-1.467,.155,1.46,.058,.074,0xdd552b,'dusk')
 }
 batch(scene.root,k,'Wythe · cooperage and glass storeys')
 batch(scene.root,facade,'Wythe · windows and mullions',421)
 batch(scene.root,fine,'Wythe · brick arches and sign',191)
}

const stone=0x926751,trim=0xb18a6f,spire=0x8f4936
function lancet(f:Front,u:number,y:number,d:number,w:number,h:number,portal=false){
 const tint=portal?0x513129:0x232b32
 f.box(u,y+h*.5,d,w,h,.144,tint)
 for(let i=-4;i<=4;i++){
  const rise=w*.598*(1-(Math.abs(i)/5)**1.32)
  f.box(u+i*w/9,y+h+rise/2,d,w/9+.002,rise,.136,tint)
 }
 for(const s of sides){
  f.box(u+s*(w*.5+.08),y+h*.5,d+.04,.167,h+.07,.26,trim)
  for(let i=0;i<4;i++){
   const p=(j:number)=>f.at(u+s*(w*.5+.08)*j/4,y+h+w*.64*(1-(j/4)**1.32),d+.046)
   f.kit.beam(p(i),p(i+1),.175,trim,'matte','box')
  }
  if(portal)f.box(u+s*w*.226,y+h*.47,d+.093,w*.374,h*.76,.061,0x643927)
 }
 f.box(u,y+h*.5,d+.106,.075,h,.116,portal?steel:trim)
 if(!portal)for(let i=1;i<6;i++)f.box(u,y+i*h/6,d+.083,w,.065,.078,0x55493e)
}
function trinity(k:Kit,row:Block|undefined,add?:Add,scene?:Scene){
 const f=frame(k,3276.175,-1791.735,-24.49,3.49),y=churchBase(k.terrain)
 add?.(rect(f,0,-24,13.54,48.28),y+16.32,y+29.66)
 for(const side of sides){
  const u=side*9
  add?.(rect(f,u,-3.4,6.55,6.8),y+16.3,y+40.38)
  for(const edge of sides)for(const d of [-6.25,-.5])
   add?.(rect(f,u+edge*2.91,d,1.06,1.06),y+34.63,y+42.42)
  for(let i=0;i<6;i++){
   const w=6.18-i*.99
   add?.(rect(f,u,-3.4,w,w),y+40+i*3.8,y+43.85+i*3.8)
  }
 }
 if(!scene||!row)return
 shell(k,row,stone,0x7f998a)
 const fine=scene.kit(),front=fine.face(f.a,f.b)
 const skin=new Skin()
 f.box(0,y+19.812,-23.7,13.22,6.97,47.42,stone)
 for(const s of sides){
  const u=s*9
  skin.quad(f.at(0,y+29.51,0),f.at(0,y+29.51,-47.45),
            f.at(s*6.62,y+23.21,-47.45),f.at(s*6.62,y+23.21,0),0x535859)
  for(const d of [0,-47.45])skin.triangle(f.at(0,y+29.51,d),f.at(s*6.62,y+23.21,d),f.at(0,y+23.21,d),stone)
  fine.beam(f.at(0,y+29.51,.07),f.at(s*6.62,y+23.21,.07),.306,trim,'matte','box')
  f.box(u,y+28.23,-3.44,6.44,24.02,6.72,stone)
  for(const h of [6.88,16.43,23.31,27.11,34.74,36.28,39.17,40.12])front.box(u,y+h,-3.44,6.63,.33,6.86,trim)
  for(const edge of sides){
   const x=u+edge*2.91
   front.box(x,y+17.49,.11,.58,35.96,.68,trim)
   for(const d of [-6.25,-.5]){
    front.box(x,y+36.72,d,.744,4.08,.744,trim)
    front.tube(x,y+38.71,d,1.04,3.68,spire,'matte','cone')
   }
   lancet(front,u+edge*1.114,y+28.21,.13,1.51,4.52)
   lancet(front,u+edge*.977,y+18.12,.13,1.299,3.29)
   for(let i=0;i<7;i++)front.box(u+edge*1.114,y+28.56+i*.592,.253,1.44,.121,.188,0x594d43)
  }
  lancet(front,u,y+.27,.143,2.79,4.23,true)
  lancet(front,u,y+8.43,.143,2.72,5.11)
  // The March 2024 aerial distinguishes reddish spires, dark nave and
  // pale oxidized side roofs. The narrow ridges drop out before the cones.
  for(let i=0;i<8;i++){
   const p=(j:number)=>f.at(u+3.04*Math.cos(j*Math.PI/4),y+40.19,-3.4+3.04*Math.sin(j*Math.PI/4))
   const peak=f.at(u,y+60.12,-3.4)
   skin.triangle(p(i),p(i+1),peak,i%2?spire:0xa45c46)
   fine.beam(p(i),peak,.105,0xc78869,'matte','box')
  }
  f.box(u,y+61.12,-3.4,.135,2.56,.14,0xcda965)
  f.box(u,y+61.57,-3.4,1.523,.138,.146,0xcda965)
  const aisle=frame(fine,...f.xz(s*12.342,-7.21),s*f.dz,-s*f.dx)
  for(let j=0;j<7;j++){
   const a=s*(j+.5)*5.08
   lancet(aisle,a,y+4.5,.09,2.78,7.23)
   aisle.box(a+s*2.41,y+7.54,.057,.52,16.86,.514,trim)
  }
 }
 skin.finish(k,'Montrose · nave and spires')
 for(const s of sides)lancet(front,s*1.576,y+.18,.18,2.65,4.86,true)
 for(const r of [3.66,3.17]){
  const q=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,f.yaw,0,'YXZ'))
  fine.put('disc',...f.at(0,y+12.65,r>3.2?.119:.244),r*2,.226,r*2,r>3.2?trim:0x293441,'matte',q)
 }
 for(let i=0;i<16;i++){
  const point=(j:number,r:number):V=>f.at(r*Math.sin(j*Math.PI/8),y+12.65+r*Math.cos(j*Math.PI/8),.39)
  fine.beam(point(i,.46),point(i,3.23),.113,trim,'matte','box')
  fine.beam(point(i,1.93),point(i+1,1.93),.116,trim,'matte','box')
  fine.beam(point(i,.49),point(i+1,.49),.094,cream,'matte','box')
 }
 for(let i=-2;i<=2;i++)lancet(front,i*1.824,y+18.97,.147,1.09,3.06)
 for(const h of [7.03,17.07,23.18])front.box(0,y+h,.16,12.22,.277,.45,trim)
 batch(scene.root,k,'Most Holy Trinity · Montrose Avenue')
 batch(scene.root,fine,'Most Holy Trinity · portals and tracery',227)
}

export function landmarks(k:Kit,rows:Block[],add?:Add,scene?:Scene){
 gate(k,add,scene)
 const ground=(id:number)=>rows.find(b=>b[0]===id&&b[9])
 fieldHouse(scene?.kit()??k,ground(house),add,scene)
 wythe(scene?.kit()??k,ground(hotel),add,scene)
 trinity(scene?.kit()??k,ground(church),add,scene)
}
