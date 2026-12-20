import type {Block} from '../data'
import {Skin} from '../northWilliamsburg/skin'
import {arch,circle,door,edges,iron,lathe,limestone,masonry,shell,type Site,type Add} from './common'

const brass=0xd7af50,copper=0x548e7f,buff=0xc19c69
// The high point in the returns is the cross, not the crown of the dome.
const bells=[
 [2501.65,-3166.05,5.78,41.68],[2491.52,-3164.95,2.12,29.31],
 [2502.82,-3155.52,2.12,29.31],[2511.35,-3167.61,2.12,29.31],[2500.75,-3176.4,2.12,29.31]
]
export function cathedralCaps(add:Add){
 for(const [x,z,r,h] of bells){
  add(circle(x,z,r*1.035),18.64,h-r*.64)
  add(circle(x,z,r*.185),h-r*.72,h)
 }
}
export function cathedral(s:Site,rows:Block[],rectory:Block){
 const {body:k,detail}=s
 const fs=shell(s,rows[0],buff,0x647169),close=edges(detail,rows[0])
 const rect=shell(s,rectory,0x9f6348,0x55524b)
 masonry(s,'Driggs · cathedral and rectory brickwork')
 const skin=new Skin()
 for(const [x,z,r,h] of bells){
  const big=r>3,foot=rows[0][3],spring=big?28.5:23.4,cap=h-r*.72
  const drum=r*.86,n=big?16:8
  lathe(skin,x,z,[[drum,foot-.04],[drum,spring-.54],[drum+.2,spring-.25],[drum+.2,spring],[0,spring]],buff,n)
  const shape:[number,number][]=[[.79,0],[.93,.135],[1,.32],[.961,.48],[.84,.62],[.61,.74],[.27,.85],[.08,.96],[0,1]]
  lathe(skin,x,z,shape.map(([w,t])=>[r*w,spring+(cap-spring)*t]),copper,24)
  for(let j=0;j<12;j++){
   const theta=j*Math.PI/6
   const pt=([w,t]:[number,number])=>[x+Math.cos(theta)*r*w,spring+(cap-spring)*t,z+Math.sin(theta)*r*w] as [number,number,number]
   for(let l=1;l<shape.length;l++)detail.beam(pt(shape[l-1]),pt(shape[l]),big?.093:.056,0x396c5f,'matte','box')
  }
  for(let i=0;i<n;i++){
   const a=Math.PI*2*i/n,b=Math.PI*2*(i+1)/n
   const f=k.face([x+drum*Math.cos(b),z+drum*Math.sin(b)],[x+drum*Math.cos(a),z+drum*Math.sin(a)])
   const bottom=big?23.44:19.44
   arch(s.arches,f,f.l/2,bottom,f.l*.48,spring-bottom-1.05,limestone,0x283630,.116)
   f.trim(spring-.62,.05,.145,.27,limestone)
   if(big)f.trim(bottom-.12,.07,.25,.36,limestone)
  }
  const cross=k.face([x,z],[x+.63,z-.78]),span=h-cap
  cross.box(0,cap+.47*span,0,r*.038,span*1.06,r*.038,brass,'metal')
  cross.box(0,cap+.64*span,0,.48*span,r*.046,r*.042,brass,'metal')
  cross.box(0,cap+.85*span,0,.23*span,r*.034,r*.036,brass,'metal')
  k.beam(cross.at(-.15*span,cap+.37*span,0),cross.at(.15*span,cap+.24*span,0),r*.043,brass,'metal','box')
  k.put('ball',x,cap,z,.16*r,.16*r,.16*r,brass,'metal')
 }
 skin.finish(k,'Transfiguration · five copper onion domes')
 for(const [i,f] of fs.entries()){
  if(f.l<3.6)continue
  const grade=f.h(f.l/2)
  f.trim(grade+1,.03,.66,.219,0xa18870)
  f.trim(18.32,.043,.42,.32,limestone)
  if(f.l<7){arch(s.arches,f,f.l/2,grade+3,1.34,6.8,limestone);continue}
  const n=i===21?3:5,pitch=f.l/n
  for(let j=0;j<n;j++){
   const u=(j+.5)*pitch
   if(i===21){
    arch(s.arches,f,u,grade-.17,pitch*.66,5.56,limestone,iron,.36)
    door(close[i],u,pitch*.57,0x653e2b)
   }else arch(s.arches,f,u,grade+1.35,pitch*.44,3.31,0xb18658)
   arch(s.arches,f,u,grade+6.11,pitch*.563,6.83,limestone,0x39555b,.226)
   close[i].box(u,grade+9.19,.116,.092,6.15,.103,0x746647)
   for(const v of [7.42,9.17,10.92])close[i].box(u,grade+v,.119,pitch*.56,.072,.11,0x746647)
   for(const d of [-1,1])f.box(u+d*pitch*.417,grade+7.15,.091,.22,13.78,.29,0xae8251)
  }
  f.trim(grade+5.81,.075,.23,.32,limestone)
 }
 for(const [i,f] of rect.entries()){
  const n=Math.round(f.l/3.45),pitch=f.l/n
  f.trim(rectory[3]-.3,.04,.44,.35,limestone)
  for(let j=0;j<n;j++)for(let l=0;l<3;l++){
   const u=(j+.5)*pitch,y=rectory[2]+2.14+3.62*l
   if(i===3&&j===1&&!l){
    arch(s.arches,f,u,f.h(u)-.12,2.04,3.7,limestone)
    door(f,u,1.94,0x5f3324)
   }else{
    f.box(u,y,.041,1.47,2.07,.11,0x283639,'glass')
    f.box(u,y-1.09,.093,1.79,.169,.21,limestone)
    f.box(u,y+.225,.109,1.47,.08,.064,limestone)
    f.box(u,y,.108,.084,2.07,.061,limestone)
   }
  }
 }
}
