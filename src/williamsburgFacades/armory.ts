import type {Block} from '../data'
import {Skin} from '../northWilliamsburg/skin'
import {type Site,type Add,arch,circle,door,edges,iron,lathe,limestone,masonry,shell} from './common'

const brick=0x924c38,cap=0x594337,green=0x3e594e
// Centres of the two Marcy turrets and the four corner towers on the
// rear drill shed. Elevations in metres from the half-metre return raster.
const towers=[
 [2496.5,-1361,2.48,26.3],[2530.5,-1320,2.48,26.3],
 [2623.9,-1472,2.91,24.6],[2661.1,-1428,2.91,24.6],
 [2555.5,-1414.4,3.02,24.6],[2592.6,-1370.4,3.05,24.6]
]
export function armoryCaps(add:Add){
 for(const [x,z,r,high] of towers)add(circle(x,z,r+.19),21.36,high)
 add([2509.74,-1341.35,2514.09,-1336.23,2517.25,-1338.92,2512.9,-1344.04],21.36,26.8)
}
export function armory(s:Site,rows:Block[]){
 const {body:k,detail}=s
 const [base,clerestory,roof]=rows
 const fs=shell(s,base,brick,0x534e44),close=edges(detail,base)
 shell(s,clerestory,0x5d665e,0x636a65)
 masonry(s,'47th Regiment · brick halls')
 // Ribbed monitor over the larger hall, with a shallow crown between
 // the eaves. The ridge coincides with the highest source tier.
 const f=edges(k,roof)[0],width=edges(k,roof)[1].l
 const y=roof[3],skin=new Skin()
 const rise=(d:number)=>y-1.8*Math.pow(2*d/width-1,2)
 for(let j=0;j<10;j++){
  const a=width*j/10,b=width*(j+1)/10
  const point=(u:number,d:number)=>f.at(u,rise(d),-d)
  skin.quad(point(0,a),point(f.l,a),point(f.l,b),point(0,b),j%2?0x747974:0x797e79)
  for(const u of [0,f.l])skin.quad(f.at(u,roof[2],-a),f.at(u,roof[2],-b),point(u,b),point(u,a),green)
  for(let i=0;i<=9;i++)k.beam(point(f.l*i/9,a),point(f.l*i/9,b),.094,0x4f5655,'matte','box')
 }
 for(const d of [0,width]){
  skin.quad(f.at(0,roof[2],-d),f.at(f.l,roof[2],-d),f.at(f.l,rise(d),-d),f.at(0,rise(d),-d),green)
  for(let i=0;i<16;i++){
   f.box((i+.5)*f.l/16,roof[2]+3.65,-d,f.l/16-.28,3.45,.24,0x25373c,'glass')
   f.box((i+.5)*f.l/16,roof[2]+3.65,-d,.09,3.45,.31,green)
  }
 }
 for(const [x,z,r,h] of towers){
  lathe(skin,x,z,[[r,base[3]-.28],[r,h-2.21],[r+.19,h-1.85],[r+.19,h-1.17],[0,h-1.17]],brick,20)
  for(const v of [h-2.25,h-1.21])k.pole(x,v,z,2*r+.44,.14,cap,'matte','tube')
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5,dx=Math.cos(a),dz=Math.sin(a)
   k.box(x+dx*(r-.07),h-.59,z+dz*(r-.07),r*.34,1.18,.46,brick,Math.PI/2-a)
   if(!(i%2))k.box(x+dx*r,h-3.42,z+dz*r,.31,1.55,.085,iron,Math.PI/2-a)
  }
 }
 skin.finish(k,'Marcy · ribbed roof and corner drums')
 for(const [i,f] of fs.entries()){
  if(f.l<6||i===37)continue
  const high=base[3],low=base[2],shed=f.l>30
  f.trim(high-.35,.062,.32,.25,cap)
  f.trim(low+1.05,.042,.26,.19,0x967f68)
  const bays=Math.max(2,Math.round(f.l/(shed?5.25:3.35))),pitch=f.l/bays
  for(let j=0;j<bays;j++){
   const u=(j+.5)*pitch,w=pitch*(shed?.49:.415)
   if(shed){
    f.box(u,low+8,.032,w,7.9,.098,0x26383a,'glass')
    f.box(u,low+7.2,.101,.113,7.11,.17,green)
    for(const v of [5,7.2,9.4])close[i].box(u,low+v,.118,w,.103,.15,green)
    arch(s.nearArches,close[i],u,low+10.85,w,2.22,0x76372b,0x29383a,.24)
   }else{
    for(let floor=0;floor<3;floor++){
     const y=low+3.1+floor*4.23
     f.box(u,y,.043,w,2.53,.1,0x263337,'glass')
     f.box(u,y-1.31,.083,w+.35,.17,.215,limestone)
     close[i].box(u,y+.25,.103,w,.083,.05,green)
     close[i].box(u,y,.103,.065,2.46,.05,green)
     close[i].box(u,y+1.32,.09,w+.28,.25,.14,0x723b32)
    }
   }
   if(j>0)f.box(j*pitch,low+7.55,.092,shed?.64:.37,13.32,.285,0x854131)
  }
 }
 const entry=fs[37],u=entry.l/2,grade=entry.h(u)
 entry.box(u,23.8,-2,entry.l,5,4,brick)
 for(let i=0;i<5;i++)entry.box((i+.5)*entry.l/5,26.48,-.18,.74,.76,.45,brick)
 arch(s.arches,entry,u,grade-.22,5.24,7.04,0xad886a,0x2e302c,.45)
 for(let i=-2;i<=2;i++){
  const opening=1.72+Math.sqrt(2.62**2-(i*.94)**2)
  entry.box(u+i*.94,grade+2.42+opening*.5,.116,.079,opening,.115,green)
 }
 for(const v of [2.5,4.23])entry.box(u,grade+v,.124,5.24,.132,.137,green)
 for(const sign of [-1,1]){
  entry.box(u+sign*2.15,grade+1.16,.113,.86,2.54,.088,green)
  for(const v of [.64,1.85])entry.box(u+sign*2.15,grade+v,.181,.72,1.04,.042,0x2c493d)
 }
 door(close[37],u,3.56,green)
 entry.box(u,grade+8.01,.064,5.85,.88,.195,0x6a4132)
 detail.text(close[37],u,grade+8.01,.173,5.34,.58,'47th REGIMENT','#e8d1a0',null,'bold 108px Georgia',4)
 for(let i=-1;i<=1;i++){
  arch(s.nearArches,close[37],u+i*1.71,grade+9.55,.94,3.05,cap)
  arch(s.nearArches,close[37],u+i*1.71,22.3,.94,2.55,cap)
 }
}
