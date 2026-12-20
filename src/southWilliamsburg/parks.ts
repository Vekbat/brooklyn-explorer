import survey from '../../data/southWilliamsburg.json'
import {type Front,type XZ} from '../kit'
import {District,sides} from './core'
import {courts} from './courts'

const steel=0x304941,wood=0x997250,sand=0xc7af87,red=0xbd5538

function climbingFrame(city:District,f:Front,color:number){
 const k=f.kit,h=f.h(0)
 city.block(f,0,0,5.22,2.2,h-.37,h+4.2)
 city.block(f,4.14,0,3.06,1.08,h-.24,h+1.92)
 if(!city.draw)return
 for(const u of [-1.75,1.75]){
  const deck=h+(u<0?1.05:1.48)
  f.box(u,deck,0,1.76,.17,2.16,wood)
  for(const j of sides)for(const d of sides){
   f.box(u+j*.77,(h+deck)/2+1,d*.97,.112,deck-h+2.59,.11,steel)
   f.box(u+j*.77,deck+2.35,d*.97,.18,.145,.18,sand)
  }
  for(const side of sides){
   f.box(u,deck+.94,side*.964,1.64,.116,.14,color)
   for(let j=-3;j<=3;j++)f.box(u+j*.192,deck+.51,side*.97,.061,.9,.069,steel)
  }
  k.put('cone',...f.at(u,deck+2.46),3.04,1.1,3.04,color,'matte')
 }
 for(let i=0;i<8;i++){
  const u=i*.229-.8
  f.box(u,h+1.245+u*.23,0,.224,.124,1.97,wood)
  for(const side of sides)f.box(u,h+1.756+u*.23,side*.94,.046,1.04,.05,steel)
 }
 for(const d of [-.45,0,.45]){
  const a=f.at(2.59,h+1.46+(d?.139:0),d),b=f.at(5.63,f.h(5.63)+.25+(d?.139:0),d)
  k.beam(a,b,d?.18:.122,d?color:sand,'matte','box')
 }
 // Broad sloping chute between the two raised cheeks.
 for(let j=1;j<=6;j++){
  const d=j*.126-.441
  k.beam(f.at(2.59,h+1.46,d),f.at(5.63,f.h(5.63)+.25,d),.132,sand,'matte','box')
 }
 for(let j=0;j<5;j++)f.box(-2.63,h+.15+j*.2,0,.11,.08,1.32,sand)
}

function panel(city:District,f:Front,name:string){
 const h=f.h(0)
 city.block(f,0,0,3.08,.21,h-.25,h+2.03)
 if(!city.draw)return
 for(const side of sides)f.box(side*1.44,h+.88,0,.112,2.31,.12,steel)
 f.box(0,h+1.47,0,3.05,.86,.146,0x234b3e)
 f.box(0,h+1.92,0,3.1,.063,.177,sand)
 f.box(0,h+1.12,.08,2.79,.033,.027,0xd3b164)
 f.kit.text(f,0,h+1.505,.081,2.86,.344,name,'#fff6db',null,'600 105px Arial',0,96)
}

function beds(city:District,f:Front){
 for(const side of sides)for(let j=-1;j<=1;j++){
  // Leave the north side open around mapped garden trees.
  if(side<0&&j<=0)continue
  const u=j*6.72,d=side*4.2,h=f.h(u,d)
  city.block(f,u,d,5.57,2.61,h-.44,h+1.15)
  if(!city.draw)continue
  f.box(u,h-.03,d,5.57,.76,2.61,wood)
  f.box(u,h+.36,d,5.35,.1,2.4,0x4d4033)
  for(const q of sides){
   f.box(u,h+.42,d+q*1.26,5.74,.087,.154,sand)
   for(let i=-2;i<=2;i++){
    const x=u+i*1.04
    f.kit.put('hedge',...f.at(x,h+.62,d+.56*q),1.25,.71+.23*Math.cos(i+j),1.16,
     i%2?0x52633f:0x748156,'foliage',i*j)
   }
  }
 }
 // Two open ends on the central garden passage.
 for(const side of sides){
  const d=side*1.75
  for(const x of [-2,2]){
   const h=f.h(x,d)
   city.block(f,x,d,.21,.21,h-.15,h+2.94)
   if(city.draw)f.box(x,h+1.36,d,.18,3.06,.18,wood)
  }
  if(city.draw)f.box(0,f.h(0)+2.86,d,5.35,.21,.17,wood)
 }
 city.block(f,0,0,5.4,4.48,f.h(0)+2.71,f.h(0)+3.18,false)
 if(city.draw)for(let j=-5;j<=5;j++)f.box(.49*j,f.h(0)+3.028,0,.112,.13,4.44,sand)
}

export function parks(city:District){
 const make=(name:string,x:number,z:number)=>{
  const k=city.kit(),c=courts(city,k)
  const face=(a:number,b:number,u=.65,v=.76)=>k.face([a,b],[a+u,b+v])
  const playground=(a:number,b:number,color:number)=>{
   c.paint(face(a+1.5,b+1.8),8.36,12.51,3)
   climbingFrame(city,face(a,b),color)
  }
  return {...c,face,playground,done(){c.finish();city.add(k,name,[x,z],313)}}
 }
 const r=make('Roebling Playground',1802,-1712)
 r.handball(1782.59,-1699.78,21.15,true)
 r.playground(1820,-1727,0x426876)
 panel(city,r.face(1776.6,-1712.56,-.76,.65),'ROEBLING PLAYGROUND')
 r.done()
 const m=make('Middleton Playground',2330,-1076)
 m.handball(2300.46,-1078.81,12.46)
 m.handball(2329.38,-1045.39,11.98)
 m.basketball(2341,-1103.2,14.84,25.84)
 m.basketball(2359.38,-1081.6,14.89,25.87)
 m.playground(2331.3,-1074.94,red)
 panel(city,m.face(2365,-1069,.76,-.65),'MIDDLETON PLAYGROUND')
 m.done()
 const d=make('De Hostos Playground',2847,-1299)
 d.basketball(2819,-1299.4,11.94,22.04)
 d.tennis(2843.8,-1321.1,12.06)
 d.tennis(2852.4,-1311.2,13.57)
 d.tennis(2861,-1301.18,12.12)
 d.handball(2872.71,-1291.46,10.76)
 d.playground(2845,-1279,red)
 panel(city,d.face(2836,-1266),'DE HOSTOS PLAYGROUND')
 d.done()
 const g=make('Project Roots',2955,-1304)
 beds(city,g.face(2955,-1304))
 panel(city,g.face(2958.5,-1289.7,.76,-.65),'PROJECT ROOTS')
 g.done()
 const b=make('Bartlett Playground',3118,-1105)
 b.basketball(3093.1,-1095.4,15.63,24.16)
 b.playground(3128,-1117,0x377682)
 panel(city,b.face(3107,-1125,-.76,.65),'BARTLETT PLAYGROUND')
 b.done()
}

export function crossings(city:District){
 for(const [i,[a,b]] of survey.rails.entries()){
  const k=city.kit(),f=k.face(a as XZ,b as XZ),n=Math.ceil(f.l/2.14)
  // Low stone parapet with a wire safety screen. Follow the fitted deck
  // independently at the two abutments, keeping both sidewalks open.
  city.block(f,f.l/2,0,f.l,.37,Math.min(f.h(0),f.h(f.l))-.31,Math.max(f.h(0),f.h(f.l))+2.23)
  if(!city.draw)continue
  for(let j=0;j<=n;j++){
   const u=f.l*j/n,y=f.h(u)
   f.box(u,y+1.31,0,.087,1.86,.096,steel)
   if(j===n)continue
   const v=f.l*(j+1)/n,h=f.h(v)
   f.box((u+v)/2,(y+h)/2+.18,0,v-u+.01,.94,.34,0x91887b)
   f.box((u+v)/2,(y+h)/2+.655,0,v-u+.012,.093,.364,0xb9b1a0)
   for(const level of [.8,1.44,2.17])
    k.beam(f.at(u,y+level),f.at(v,h+level),.056,steel,'matte','box')
   for(let l=0;l<7;l++){
    const x=u+(v-u)*(l+.5)/7
    f.box(x,f.h(x)+1.48,0,.021,1.4,.021,steel)
   }
  }
  city.add(k,i<2?'Lee Avenue · BQE':'Division Avenue · BQE',f.xz(f.l/2),415)
 }
}
