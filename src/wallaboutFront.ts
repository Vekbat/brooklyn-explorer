import * as T from 'three'
import type {Block} from './data'
import {type Front,Kit,type XZ,random} from './kit'

const aluminum=0x929796,seal=0x263136,piers=0xe2e0d4,panel=0xa5a7a5
// The city's stepped roof mesh and setbacks remain intact. Skin only the
// uninterrupted elevations. Keep the sign band clear of the upper lights.
export function front77(k:Kit,rows:Block[]){
 const b=rows.find(b=>b[0]===3335143&&b[9])
 if(!b)return
 const ring=b[7][0]
 const corners:XZ[]=[]
 for(let i=0;i<ring.length;i+=2)corners.push([ring[i],ring[i+1]])
 const [nw,ne,sw,se]=corners.sort((a,b)=>a[1]-b[1])
 if(corners.length!==4)return
 const front=k.face(sw,se),east=k.face(se,ne),west=k.face(nw,sw)
 const base=b[2],top=base+55.9,randomShade=random(3335143)
 function bays(f:Front,n:number,isFront:boolean){
  const w=f.l/n,band=base+8.3,end=isFront?top:base+51.8,count=isFront?14:13,pitch=(end-band)/count
  f.trim((base+end)*.5-.36,.063,end-base+.75,.16,piers)
  f.trim((band+end)/2,.165,end-band-.16,.095,panel)
  for(let i=0;i<=n;i++){
   const bw=i===0||i===n?.63:1.05
   f.box(i*w+(i===0?.29:i===n?-.29:0),(end+band)*.5,.215,bw,end-band,.21,piers)
  }
  for(let j=0;j<count;j++){
   const y=band+(j+.53)*pitch
   for(let i=0;i<n;i++){
    const u=(i+.5)*w
    const dark=randomShade()<.49
    f.box(u,y,.226,w-1.15,1.83,.032,dark?0x334851:0x41565d)
    if(randomShade()<.16)f.box(u,y,.248,w-1.37,1.55,.019,0x4e5d5e,'dusk')
   }
   for(const step of [-.31,.31,.86])f.trim(y+step,.261,.065,.044,aluminum)
  }
  for(let i=0;i<n;i++)for(const side of [-1,0,1])
   f.box((i+.5)*w+side*(w-1.15)/4,(end+band)*.5,.26,.075,end-band,.041,aluminum)
  // Glazed corners at street level with recessed silver mullions.
  for(let i=0;i<n;i++){
   const u=(i+.5)*w
   if(isFront?i>2&&i<6:i>2&&i<n-3)continue
   f.box(u,base+3.02,.183,w-.82,6.53,.19,seal)
   for(let j=-1;j<=1;j++){
    const span=(w-.94)/3,x=u+j*span
    f.box(x,base+3.13,.31,span-.094,6.03,.084,0x1f3541,'glass')
    f.box(x,base+2.38,.38,span,.081,.074,aluminum)
    f.box(x,base+.19,.38,span,.24,.08,aluminum)
    if(isFront&&i===7){
     f.box(x+span*.35,base+1.04,.45,.051,.65,.091,piers,'metal')
     f.box(x,base+1.57,.366,span,.044,.05,piers)
    }
   }
   f.box(u,base+6.28,.28,w-.81,.11,.58,seal)
   f.box(u,base+6.21,.53,w-1.24,.051,.041,0xe4dcc1,'dusk')
  }
 }
 bays(front,9,true)
 bays(east,17,false)
 bays(west,17,false)
 for(const [f,u] of [[east,15.2],[east,88.8],[west,15.2],[west,88.8]] as const){
  f.box(u,base+30,.32,5.9,44,.81,piers)
  for(let i=0;i<12;i++)f.box(u-.48,base+10.3+i*3.34,.745,.56,1.56,.042,0x526168)
 }
 // Cast lettering wraps to a projecting round number on the east return.
 k.text(front,front.l-15.7,base+7.28,.43,29.7,2.21,'BROOKLYN NAVY YARD','#414a51',null,'900 135px Arial',3)
 const disc=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-east.dz,0,east.dx))
 k.put('disc',...east.at(2.34,base+7.14,.45),2.98,.49,2.98,seal,'matte',disc)
 k.put('disc',...east.at(2.34,base+7.14,.715),2.79,.09,2.79,0xc3c7c5,'metal',disc)
 k.text(east,2.34,base+7.14,.79,1.98,1.98,'77','#303a42',null,'900 126px Arial')
 for(const u of [9,45.9])k.palette.lanterns.push(front.xz(u,1.65))
 for(const x of [20.9,33.5]){
  front.box(x,base+1.89,.194,2.58,4.07,.133,seal)
  for(const d of [-.59,.59])front.box(x+d,base+1.98,.277,1.08,3.83,.082,0x22343c,'glass')
  front.box(x,base+4.12,.69,3.39,.14,1.35,aluminum)
 }
 // Long steel and cedar ledges on the public forecourt.
 for(const u of [12,31]){
  front.box(u,base+.37,9,6.1,.43,.69,0x68574d)
  for(let j=-2;j<=2;j++)front.box(u,base+.62,9+j*.14,6.15,.058,.116,0xa37145)
  for(const s of [-1,1])front.box(u+s*2.7,base+.22,9,.21,.61,.76,seal)
 }
}

export const clymerBays=Array.from({length:9},(_,i)=>5+i*12.47)
export function industry(k:Kit,f:Front){
 const rand=random(1546)
 // Clymer rises almost five metres behind this row. Keep the cargo on
 // the level strip instead of parking trailers halfway into the bank.
 const enamel=[0x80513d,0x8f6149,0x405f70,0x7c8788,0x375367,0xbcb4a3,0x874d3c,0x406158]
 for(const [i,u] of clymerBays.entries()){
  const y=f.h(u,-1.6),color=enamel[Math.floor(rand()*enamel.length)]
  f.box(u,y+1.13,-2.5,12.18,3.02,2.46,color)
  for(const dy of [.17,2.53])f.box(u,y+dy,-1.23,12.16,.112,.12,seal)
  for(let j=0;j<38;j++)f.box(u-5.91+j*.32,y+1.33,-1.217,.122,2.22,.085,color)
  for(const s of [-1,1])f.box(u+s*5.98,y+1.33,-1.193,.13,2.36,.105,aluminum)
  if(i%2===0)f.box(u-4.79,y+1.91,-1.142,1.28,.42,.04,0xd1c4a0)
  // The rear of the row faces the footpath on the embankment.
  for(const dy of [.17,2.53])f.box(u,y+dy,-3.76,12.16,.112,.12,seal)
  for(let j=0;j<38;j++)f.box(u-5.91+j*.32,y+1.33,-3.78,.122,2.22,.085,color)
  for(const side of [-1,1])f.box(u+side*5.98,y+1.33,-3.8,.13,2.36,.105,aluminum)
  f.box(u+4.79,y+1.93,-3.84,.88,.54,.04,0xd1c4a0)
 }
}

// Rows of parked trailers on the March 2024 orthophoto west of Kent.
// Share the exact oriented footprints between the rendering and collisions.
export const kentTrailers=(()=>{
 const rand=random(492),rows:{a:XZ,b:XZ,tint:number}[]=[]
 const paint=[0xd2d1c5,0xcacbc8,0xb9bcb6,0xe1dcd3,0xb6b9b8,0xa35b3b,0x849096]
 for(let i=0;i<53;i++){
  const z=-1517-i*3.9
  if(i===6||i===33||i===34||rand()<.12)continue
  const x=1257+(z+1637)*.328-rand()*2.1
  const angle=.31+(rand()-.5)*.13,l=12.6+rand()*2.8
  rows.push({a:[x,z],b:[x-l*Math.cos(angle),z+l*Math.sin(angle)],tint:paint[Math.floor(rand()*paint.length)]})
 }
 return rows
})()

export function freightLot(k:Kit){
 for(const {a,b,tint} of kentTrailers){
  const f=k.face(a,b),y=f.h(f.l/2)
  f.box(f.l/2,y+2.46,0,f.l,2.73,2.53,tint)
  f.box(f.l/2,y+1,0,f.l,.24,2.55,seal)
  for(const h of [1.15,3.81])f.box(f.l/2,y+h,0,f.l+.05,.1,2.59,aluminum)
  // Paired rear axles, landing gear, door hardware and reflectors.
  for(const u of [1.12,2.27]){
   k.beam(f.at(u,y+.47,-1.24),f.at(u,y+.47,1.24),.96,0x282828,'matte')
  }
  for(const s of [-1,1]){
   // Visitors now see the tractor ends and both flanks from the yard.
   f.box(f.l-2,y+.43,s*.84,.2,1.27,.22,seal)
   f.box(f.l-2,y+.084,s*.84,.41,.13,.36,aluminum)
   f.box(f.l+.02,y+2.45,s*1.23,.081,2.62,.1,aluminum)
   f.box(f.l+.024,y+3.63,s*1.08,.049,.083,.19,0xce712c)
   for(let i=1;i<8;i++){
    const u=i*f.l/8
    f.box(u,y+2.46,s*1.268,.024,2.55,.018,aluminum)
    f.box(u,y+1.14,s*1.301,.43,.073,.022,0xb33420)
   }
   f.box(-.038,y+2.49,s*.58,.086,2.51,.055,aluminum)
   f.box(-.046,y+1.03,s*.92,.075,.123,.44,0xb33420)
  }
  f.box(-.03,y+2.49,0,.077,2.58,.037,seal)
  f.box(f.l+.031,y+1.65,-.46,.091,.31,.58,seal)
  for(const d of [-.64,-.41])f.box(f.l+.1,y+1.65,d,.074,.114,.126,d<-.5?0xa43024:0x3064a1)
  f.box(f.l+.03,y+3.12,.75,.047,.29,.52,0x365267)
  for(let j=0;j<4;j++)f.box(f.l+.06,y+3.12,.61+j*.092,.026,.144,.036,piers)
 }
}
